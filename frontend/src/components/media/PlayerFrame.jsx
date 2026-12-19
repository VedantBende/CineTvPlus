import { useEffect, useRef, useState, useCallback } from 'react';
import axios from 'axios';
import { useAuth } from '@clerk/clerk-react';
import { useNavigate, useLocation } from 'react-router-dom';
import { updateProgress } from '../../utils/progressTracker';
import { apiClient, getAuthHeaders } from '../../utils/api';
import {
  getEmbedUrl,
  getSavedPlayer,
  savePlayer,
  getPlayerOrigin,
} from '../../utils/playerConfig';
import PlayerSelector from './PlayerSelector';
import ServerPickerModal from './ServerPickerModal';
import EpisodeSelector from './EpisodeSelector';

function PlayerFrame({
  tmdbId,
  mediaType,
  season = null,
  episode = null,
  seasons = null,
  autoplay = true,
  resumeTime = 0,
  trailerKey = null,
}) {
  const { getToken } = useAuth();
  const iframeRef = useRef(null);
  const navigate = useNavigate();
  const location = useLocation();
  const loadingTimeoutRef = useRef(null);
  const lastSavedSecRef = useRef(-1);
  const animateTimerRef = useRef(null);
  const prevPlayerRef = useRef(null);

  const [selectedPlayer, setSelectedPlayer] = useState(() => getSavedPlayer(tmdbId, mediaType));
  const [animateButtons, setAnimateButtons] = useState(false);

  // Anime Server states
  const [animeLang, setAnimeLang] = useState(() => localStorage.getItem('cinetv_anime_lang') || 'sub');
  const [animeOrigin, setAnimeOrigin] = useState('');
  const [animeEmbedUrl, setAnimeEmbedUrl] = useState(null);
  const [isResolvingAnime, setIsResolvingAnime] = useState(false);
  const [animeResolveError, setAnimeResolveError] = useState(null);

  // Loading & Timeout states
  const [isPlayerLoading, setIsPlayerLoading] = useState(true);
  const [playerTimeout, setPlayerTimeout] = useState(false);

  const isTVOrAnime = mediaType === 'tv' || mediaType === 'anime';
  const activeSeason = isTVOrAnime ? season || 1 : null;
  const activeEpisode = isTVOrAnime ? episode || 1 : null;
  const isAnimeServer = ['otaku1', 'otaku2', 'otaku3'].includes(selectedPlayer);

  // Reset media/server transient states cleanly on title/server change
  useEffect(() => {
    setSelectedPlayer(getSavedPlayer(tmdbId, mediaType));
    setAnimeEmbedUrl(null);
    setAnimeOrigin('');
    setAnimeResolveError(null);
    setPlayerTimeout(false);
    lastSavedSecRef.current = -1;
  }, [tmdbId, mediaType]);

  useEffect(() => {
    return () => {
      if (animateTimerRef.current) clearTimeout(animateTimerRef.current);
      if (loadingTimeoutRef.current) clearTimeout(loadingTimeoutRef.current);
    };
  }, []);

  const defaultEmbedUrl =
    selectedPlayer && !isAnimeServer
      ? getEmbedUrl(selectedPlayer, tmdbId, mediaType, activeSeason, activeEpisode, {
          autoplay,
          resumeTime,
        })
      : null;

  const embedUrl = isAnimeServer ? animeEmbedUrl : defaultEmbedUrl;

  // Handle iframe load timeout
  useEffect(() => {
    if (!selectedPlayer || !embedUrl) return undefined;

    setIsPlayerLoading(true);
    setPlayerTimeout(false);

    if (loadingTimeoutRef.current) {
      clearTimeout(loadingTimeoutRef.current);
    }

    loadingTimeoutRef.current = setTimeout(() => {
      setPlayerTimeout(true);
      setIsPlayerLoading(false);
    }, 15000);

    return () => {
      if (loadingTimeoutRef.current) {
        clearTimeout(loadingTimeoutRef.current);
      }
    };
  }, [embedUrl, selectedPlayer]);

  const handleIframeLoad = () => {
    setIsPlayerLoading(false);
    if (loadingTimeoutRef.current) {
      clearTimeout(loadingTimeoutRef.current);
    }
  };

  // Resolve Anime Server URL (authenticated!)
  useEffect(() => {
    if (!isAnimeServer) return undefined;

    const controller = new AbortController();
    setAnimeEmbedUrl(null);
    setAnimeOrigin('');
    setAnimeResolveError(null);
    setIsResolvingAnime(true);

    const resolveUrl = async () => {
      try {
        const headers = await getAuthHeaders(getToken);
        const res = await apiClient.get('/anime/embed', {
          headers,
          params: {
            otakuId: tmdbId,
            type: mediaType,
            season: activeSeason,
            episode: activeEpisode,
            lang: animeLang,
            server: selectedPlayer,
          },
          signal: controller.signal,
        });

        if (res.data?.success && res.data.url) {
          setAnimeEmbedUrl(res.data.url);
          setAnimeOrigin(res.data.origin || '');
        } else {
          setAnimeResolveError(res.data?.error || 'Failed to resolve anime source');
        }
      } catch (error) {
        if (!axios.isCancel(error)) {
          const msg =
            error.response?.data?.error || 'Failed to load anime server. Please try another server.';
          setAnimeResolveError(msg);
        }
      } finally {
        if (!controller.signal.aborted) {
          setIsResolvingAnime(false);
        }
      }
    };

    resolveUrl();
    return () => controller.abort();
  }, [isAnimeServer, selectedPlayer, tmdbId, mediaType, activeSeason, activeEpisode, animeLang, getToken]);

  const handleLanguageToggle = useCallback(
    (lang) => {
      if (animeLang === lang) return;
      setAnimeLang(lang);
      localStorage.setItem('cinetv_anime_lang', lang);
    },
    [animeLang]
  );

  const handlePlayerSelect = useCallback(
    (playerId) => {
      const isFirstSelection = selectedPlayer === null;
      prevPlayerRef.current = playerId;
      setSelectedPlayer(playerId);
      setPlayerTimeout(false);
      savePlayer(playerId, tmdbId, mediaType);

      if (isFirstSelection) {
        if (animateTimerRef.current) clearTimeout(animateTimerRef.current);
        animateTimerRef.current = setTimeout(() => setAnimateButtons(true), 100);
      }
    },
    [selectedPlayer, tmdbId, mediaType]
  );

  const handleEpisodeChange = useCallback(
    (newSeason, newEpisode) => {
      const params = new URLSearchParams(location.search);
      params.set('season', newSeason);
      params.set('episode', newEpisode);
      navigate(`?${params.toString()}`, { replace: true });
    },
    [location.search, navigate]
  );

  // Single origin-validated postMessage listener (fixes SEC-06 + duplicate FUNC-11 writes)
  useEffect(() => {
    const allowedOrigin = isAnimeServer ? animeOrigin : getPlayerOrigin(selectedPlayer);
    if (!allowedOrigin) return undefined;

    const handleMessage = (event) => {
      // Strictly reject messages from any origin other than the active player embed
      if (event.origin !== allowedOrigin) return;

      try {
        const message = event.data;
        if (!message || typeof message !== 'object') return;

        // Store stream metadata locally when emitted
        if (message.type === 'MEDIA_DATA') {
          const storageKey = isAnimeServer
            ? 'otakuProgress'
            : selectedPlayer === 'beta'
              ? 'gammaProgress'
              : 'deltaEpsilonProgress';

          try {
            const existing = JSON.parse(localStorage.getItem(storageKey) || '{}');
            const key =
              mediaType === 'tv' || mediaType === 'anime'
                ? `${mediaType}_${tmdbId}_s${activeSeason}_e${activeEpisode}`
                : `movie_${tmdbId}`;
            localStorage.setItem(
              storageKey,
              JSON.stringify({
                ...existing,
                [key]: {
                  ...message.data,
                  tmdbId,
                  mediaType,
                  season: activeSeason,
                  episode: activeEpisode,
                  server: selectedPlayer,
                  last_updated: new Date().toISOString(),
                },
              })
            );
          } catch {
            // Storage unavailable
          }
          return;
        }

        // Unwrap PLAYER_EVENT payloads cleanly
        const payload =
          message.type === 'PLAYER_EVENT' && message.data ? message.data : message;

        if (payload.event === 'timeupdate' && payload.currentTime && payload.duration) {
          const currentSeconds = Math.floor(Number(payload.currentTime));
          const duration = Number(payload.duration);

          if (
            !isAnimeServer &&
            Number.isFinite(currentSeconds) &&
            Number.isFinite(duration) &&
            duration > 0 &&
            currentSeconds > 0 &&
            currentSeconds % 10 === 0 &&
            lastSavedSecRef.current !== currentSeconds
          ) {
            lastSavedSecRef.current = currentSeconds;
            const progressData = {
              mediaId: String(tmdbId),
              tmdbId: String(tmdbId),
              mediaType,
              season: activeSeason,
              episode: activeEpisode,
              currentTime: Number(payload.currentTime),
              duration,
            };
            updateProgress(getToken, progressData).catch((err) => {
              console.error(`[${selectedPlayer}] Failed to save progress:`, err.message);
            });
          }
        }
      } catch {
        // Silently discard malformed messages
      }
    };

    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, [selectedPlayer, isAnimeServer, animeOrigin, tmdbId, mediaType, activeSeason, activeEpisode, getToken]);

  const openServerPicker = () => {
    prevPlayerRef.current = selectedPlayer;
    setSelectedPlayer(null);
  };

  const closeServerPicker = prevPlayerRef.current
    ? () => setSelectedPlayer(prevPlayerRef.current)
    : () => navigate(-1);

  if (!selectedPlayer) {
    return (
      <div>
        <div
          className="relative w-full overflow-hidden rounded-2xl bg-charcoal border border-white/10 editorial-grid"
          style={{ paddingBottom: '56.25%' }}
        >
          <div className="absolute inset-0 flex items-center justify-center">
            <p className="font-mono text-xs uppercase tracking-wider text-paper/75">
              Select a server to start watching
            </p>
          </div>
        </div>
        <ServerPickerModal onSelect={handlePlayerSelect} onClose={closeServerPicker} />
      </div>
    );
  }

  const iframeReferrer = isAnimeServer ? undefined : 'origin';
  const isSourceDisabled = !isAnimeServer && !defaultEmbedUrl;
  const trailerUrl =
    trailerKey && /^[\w-]{6,20}$/.test(trailerKey)
      ? `https://www.youtube-nocookie.com/embed/${trailerKey}`
      : null;

  return (
    <div>
      <div
        className="relative w-full overflow-hidden rounded-2xl sm:rounded-3xl bg-obsidian border border-ink/15 dark:border-white/10 shadow-xl"
        style={{ paddingBottom: '56.25%' }}
      >
        {isAnimeServer && isResolvingAnime ? (
          <div className="absolute inset-0 flex items-center justify-center bg-obsidian editorial-grid" role="status">
            <div className="text-center">
              <div className="animate-spin rounded-full h-10 w-10 border-2 border-terracotta border-t-transparent mx-auto mb-3" />
              <p className="font-mono text-xs uppercase tracking-wider text-paper/75">
                Resolving Anime Server...
              </p>
            </div>
          </div>
        ) : isAnimeServer && animeResolveError ? (
          <div className="absolute inset-0 flex items-center justify-center bg-obsidian editorial-grid p-6 text-center">
            <div className="max-w-sm space-y-3">
              <p className="text-paper/90 text-sm font-medium">{animeResolveError}</p>
              {trailerUrl && (
                <a
                  href={`https://www.youtube.com/watch?v=${trailerKey}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-9 px-5 items-center rounded-full btn-liquid-primary font-mono text-xs font-semibold"
                >
                  Watch Official Trailer
                </a>
              )}
            </div>
          </div>
        ) : isSourceDisabled ? (
          trailerUrl ? (
            <iframe
              src={trailerUrl}
              className="absolute top-0 left-0 w-full h-full border-0"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
              title="Official Trailer"
              sandbox="allow-scripts allow-same-origin allow-presentation"
            />
          ) : (
            <div className="absolute inset-0 flex items-center justify-center bg-obsidian editorial-grid p-6 text-center">
              <div className="max-w-sm space-y-2">
                <h3 className="font-display font-bold text-base uppercase text-paper">
                  Playback Disabled
                </h3>
                <p className="font-serif italic text-paper/75 text-sm">
                  External streaming sources are disabled or unconfigured for this environment.
                </p>
              </div>
            </div>
          )
        ) : playerTimeout ? (
          <div className="absolute inset-0 flex items-center justify-center bg-obsidian editorial-grid">
            <div className="text-center px-4 max-w-sm">
              <h3 className="font-display font-bold text-base uppercase text-paper mb-1.5">
                Server Timeout
              </h3>
              <p className="font-serif italic text-paper/75 text-sm mb-4">
                The server took too long to respond. Please try another server.
              </p>
              <button
                type="button"
                onClick={openServerPicker}
                className="px-5 py-2 btn-liquid-primary font-display font-bold text-xs uppercase tracking-wider rounded-full cursor-pointer"
              >
                Change Server
              </button>
            </div>
          </div>
        ) : (
          <>
            {isPlayerLoading && (
              <div className="absolute inset-0 flex items-center justify-center bg-obsidian/90 editorial-grid z-10" role="status">
                <div className="text-center">
                  <div className="animate-spin rounded-full h-10 w-10 border-2 border-terracotta border-t-transparent mx-auto mb-3" />
                  <p className="font-mono text-xs uppercase tracking-wider text-paper/75">
                    Loading Server...
                  </p>
                </div>
              </div>
            )}
            <iframe
              key={`${selectedPlayer}-${tmdbId}-${activeSeason}-${activeEpisode}-${animeLang}`}
              ref={iframeRef}
              src={embedUrl}
              className="absolute top-0 left-0 w-full h-full border-0"
              frameBorder="0"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen *"
              title="Video Player"
              referrerPolicy={iframeReferrer}
              loading="eager"
              onLoad={handleIframeLoad}
            />
          </>
        )}
      </div>

      {/* Controls */}
      <div className="flex flex-col md:flex-row items-center mt-3 sm:mt-4 gap-2.5 sm:gap-4 relative w-full">
        {isAnimeServer && (
          <div className="flex md:absolute md:left-1 liquid-glass-track rounded-full p-1 z-10">
            <button
              type="button"
              onClick={() => handleLanguageToggle('sub')}
              className={`px-3.5 py-1.5 rounded-full font-mono text-xs font-bold cursor-pointer ${
                animeLang === 'sub'
                  ? 'btn-liquid-primary'
                  : 'text-ink/70 dark:text-white/70 hover:text-ink dark:hover:text-white transition-colors'
              }`}
            >
              SUB
            </button>
            <button
              type="button"
              onClick={() => handleLanguageToggle('dub')}
              className={`px-3.5 py-1.5 rounded-full font-mono text-xs font-bold cursor-pointer ${
                animeLang === 'dub'
                  ? 'btn-liquid-sage'
                  : 'text-ink/70 dark:text-white/70 hover:text-ink dark:hover:text-white transition-colors'
              }`}
            >
              DUB
            </button>
          </div>
        )}

        <div className="flex-1 w-full flex justify-center">
          <PlayerSelector
            selectedPlayer={selectedPlayer}
            onSelect={handlePlayerSelect}
            animate={animateButtons}
          />
        </div>
      </div>

      {(mediaType === 'tv' || mediaType === 'anime') && seasons && seasons.length > 0 && (
        <EpisodeSelector
          seasons={seasons}
          currentSeason={activeSeason}
          currentEpisode={activeEpisode}
          onEpisodeChange={handleEpisodeChange}
        />
      )}
    </div>
  );
}

export default PlayerFrame;
