import { useEffect, useState, useCallback } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { useAuth, useUser } from '@clerk/clerk-react';
import { getProgress } from '../utils/progressTracker';
import { addOrUpdateItem } from '../utils/continueWatchingStore';
import { fetchAnimeDetails } from '../utils/otakuApi';
import { API_URL, authFetch } from '../utils/api';
import { useTheme } from '../context/ThemeContext';
import useAccessibleDialog from '../hooks/useAccessibleDialog';
import usePageMeta from '../hooks/usePageMeta';
import PlayerFrame from '../components/media/PlayerFrame';

const POSTER_BASE = import.meta.env.VITE_TMDB_IMAGE_BASE_URL || 'https://image.tmdb.org/t/p/w500';
const BACKDROP_BASE = import.meta.env.VITE_TMDB_BACKDROP_BASE_URL || 'https://image.tmdb.org/t/p/w1280';

function WatchPage() {
  usePageMeta('Watch — CineTv+', { robots: 'noindex, nofollow' });

  const { getToken } = useAuth();
  const { isSignedIn } = useUser();
  const { isAnimeMode } = useTheme();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const tmdbId = searchParams.get('id');
  const mediaType = searchParams.get('type');
  const season = searchParams.get('season');
  const episode = searchParams.get('episode');
  const resume = searchParams.get('resume');

  const isValidParams =
    Boolean(tmdbId) &&
    /^\d+$/.test(tmdbId) &&
    ['movie', 'tv', 'anime'].includes(mediaType);

  const [resumeTime, setResumeTime] = useState(0);
  const [loading, setLoading] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showTips, setShowTips] = useState(() => !localStorage.getItem('helpfulTipsAccepted'));
  const [tvSeasons, setTvSeasons] = useState(null);
  const [isUnreleased, setIsUnreleased] = useState(false);
  const [trailerKey, setTrailerKey] = useState(null);

  const handleAcceptTips = useCallback(() => {
    localStorage.setItem('helpfulTipsAccepted', 'true');
    setShowTips(false);
  }, []);

  const tipsDialogRef = useAccessibleDialog(showTips && !isFullscreen, handleAcceptTips);

  useEffect(() => {
    let cancelled = false;
    window.scrollTo(0, 0);

    if (!isValidParams) {
      navigate('/', { replace: true });
      return undefined;
    }

    // Reset transient state cleanly when switching titles
    setIsUnreleased(false);
    setTvSeasons(null);
    setResumeTime(0);
    setTrailerKey(null);
    setLoading(Boolean(isSignedIn));

    // Fetch metadata ONCE (used for Continue Watching, seasons, trailer fallback)
    const loadMetadata = async () => {
      try {
        if (mediaType === 'anime') {
          const data = await fetchAnimeDetails(tmdbId);
          if (cancelled || !data) return;

          if (data.status === 'NOT_YET_RELEASED') {
            setIsUnreleased(true);
          }
          if (data.trailer) {
            setTrailerKey(data.trailer);
          }
          if (data.episodes && data.format !== 'MOVIE') {
            setTvSeasons([
              {
                season_number: data.currentSeason || 1,
                episode_count: data.episodes,
                name: `Season ${data.currentSeason || 1}`,
              },
            ]);
          }

          if (isSignedIn) {
            addOrUpdateItem(getToken, {
              tmdbId: String(tmdbId),
              type: mediaType,
              title: data.title || 'Unknown Anime',
              posterPath: data.url || null,
              backdropPath: data.backdrop || null,
              season,
              episode,
              isAnime: true,
              timestamp: Date.now(),
            });
          }
        } else {
          const safeType = mediaType === 'tv' ? 'tv' : 'movie';
          const res = await authFetch(
            `${API_URL}/tmdb/${safeType}/${tmdbId}?language=en-US`,
            {},
            getToken
          );
          if (cancelled || !res.ok) return;

          const data = await res.json();
          if (cancelled || !data) return;

          if (safeType === 'tv' && Array.isArray(data.seasons)) {
            setTvSeasons(data.seasons);
          }
          const trailer = data.videos?.results?.find((v) => v.type === 'Trailer' && v.site === 'YouTube');
          if (trailer?.key) {
            setTrailerKey(trailer.key);
          }

          if (isSignedIn) {
            addOrUpdateItem(getToken, {
              tmdbId: String(tmdbId),
              type: safeType,
              title: data.title || data.name || 'Unknown Title',
              posterPath: data.poster_path ? `${POSTER_BASE}${data.poster_path}` : null,
              backdropPath: data.backdrop_path ? `${BACKDROP_BASE}${data.backdrop_path}` : null,
              season,
              episode,
              isAnime: isAnimeMode,
            });
          }
        }
      } catch (err) {
        if (!cancelled) {
          console.error('Watch metadata tracking failed:', err.message);
        }
      }
    };

    const loadProgress = async () => {
      try {
        let timeToResume = 0;
        if (resume) {
          const parsed = parseFloat(resume);
          if (Number.isFinite(parsed) && parsed > 0) {
            timeToResume = parsed;
          }
        } else if (isSignedIn) {
          const progress = await getProgress(getToken, tmdbId, season, episode);
          if (progress) {
            const currentTime = parseFloat(progress.currentTime) || 0;
            const duration = parseFloat(progress.duration) || 0;
            if (currentTime > 10 && duration > 0 && (currentTime / duration) * 100 < 95) {
              timeToResume = currentTime;
            }
          }
        }
        if (!cancelled) setResumeTime(timeToResume);
      } catch {
        if (!cancelled) setResumeTime(0);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    loadMetadata();
    if (isSignedIn) {
      loadProgress();
    } else {
      setLoading(false);
    }

    return () => {
      cancelled = true;
    };
  }, [tmdbId, mediaType, season, episode, resume, isSignedIn, isAnimeMode, isValidParams, getToken, navigate]);

  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(
        Boolean(
          document.fullscreenElement ||
            document.webkitFullscreenElement ||
            document.mozFullScreenElement ||
            document.msFullscreenElement
        )
      );
    };

    document.addEventListener('fullscreenchange', handleFullscreenChange);
    document.addEventListener('webkitfullscreenchange', handleFullscreenChange);
    document.addEventListener('mozfullscreenchange', handleFullscreenChange);
    document.addEventListener('MSFullscreenChange', handleFullscreenChange);
    return () => {
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
      document.removeEventListener('webkitfullscreenchange', handleFullscreenChange);
      document.removeEventListener('mozfullscreenchange', handleFullscreenChange);
      document.removeEventListener('MSFullscreenChange', handleFullscreenChange);
    };
  }, []);

  const handleBack = () => {
    if (window.history.length > 1) navigate(-1);
    else navigate('/');
  };

  if (loading) {
    return (
      <div className="min-h-[75vh] bg-bone dark:bg-obsidian flex items-center justify-center" role="status">
        <div className="animate-spin rounded-full h-11 w-11 border-2 border-terracotta border-t-transparent" />
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col bg-bone dark:bg-obsidian safe-area-top safe-area-bottom py-4 sm:py-6 transition-colors duration-200">
      <div className="container-custom max-w-6xl my-auto space-y-2.5 sm:space-y-4">
        {!isFullscreen && (
          <div className="flex items-center justify-between gap-2.5">
            <button
              type="button"
              onClick={handleBack}
              className="inline-flex items-center gap-1.5 sm:gap-2 h-8 sm:h-9 px-3.5 sm:px-4 rounded-full btn-liquid-glass font-mono text-[11px] sm:text-xs font-semibold cursor-pointer"
              aria-label="Exit player"
            >
              <svg className="w-3.5 h-3.5 sm:w-4 sm:h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
              </svg>
              <span>Exit Player</span>
            </button>

            <h1 className="flex items-center gap-1.5 sm:gap-2 h-8 sm:h-9 px-3 sm:px-3.5 rounded-full bg-paper dark:bg-charcoal border border-ink/12 dark:border-white/12 font-mono text-[11px] sm:text-xs font-semibold text-ink dark:text-paper">
              <span className="w-1.5 h-1.5 sm:w-2 sm:h-2 rounded-full bg-terracotta shrink-0" />
              {(mediaType === 'tv' || mediaType === 'anime') && season && episode ? (
                <span>S{season} · E{episode}</span>
              ) : (
                <span>Now Playing</span>
              )}
            </h1>
          </div>
        )}

        <div className="w-full">
          {mediaType === 'anime' && !isAnimeMode ? (
            <div
              className="relative w-full overflow-hidden rounded-2xl bg-ink dark:bg-charcoal editorial-grid border border-ink/15 dark:border-white/10"
              style={{ paddingBottom: '56.25%' }}
            >
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center p-6">
                <h2 className="font-display font-extrabold text-lg sm:text-2xl uppercase text-paper mb-2">
                  AniTv+ Mode Required
                </h2>
                <p className="font-serif italic text-sm sm:text-base text-paper/75 max-w-md mx-auto">
                  Enable AniTv+ mode using the header toggle to view this title.
                </p>
              </div>
            </div>
          ) : isUnreleased ? (
            <div
              className="relative w-full overflow-hidden rounded-2xl bg-ink dark:bg-charcoal editorial-grid border border-ink/15 dark:border-white/10"
              style={{ paddingBottom: '56.25%' }}
            >
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center p-6">
                <h2 className="font-display font-extrabold text-xl sm:text-2xl uppercase text-paper mb-2">
                  Not Yet Released
                </h2>
                <p className="font-serif italic text-paper/75 max-w-md">
                  This media has not been released yet. Check back once it officially airs.
                </p>
                <button
                  type="button"
                  onClick={handleBack}
                  className="mt-5 px-6 py-2.5 btn-liquid-primary font-display font-bold text-xs uppercase tracking-wider rounded-full cursor-pointer"
                >
                  Go Back
                </button>
              </div>
            </div>
          ) : (
            <PlayerFrame
              tmdbId={tmdbId}
              mediaType={mediaType}
              season={season ? parseInt(season, 10) : null}
              episode={episode ? parseInt(episode, 10) : null}
              seasons={tvSeasons}
              resumeTime={resumeTime}
              autoplay={true}
              trailerKey={trailerKey}
            />
          )}
        </div>
      </div>

      {showTips && !isFullscreen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-obsidian/80 backdrop-blur-sm p-4 animate-fade-in">
          <div
            ref={tipsDialogRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="watch-tips-title"
            tabIndex={-1}
            className="bg-paper dark:bg-charcoal rounded-2xl sm:rounded-3xl shadow-2xl border border-ink/15 dark:border-white/15 max-w-md w-full overflow-hidden animate-card outline-none"
          >
            <div className="p-6">
              <div className="mb-4">
                <p className="font-mono text-[10px] uppercase tracking-wider text-[#A83B24] dark:text-[#E56347] font-bold">
                  Playback Guide
                </p>
                <h2 id="watch-tips-title" className="font-display font-extrabold text-lg uppercase text-ink dark:text-paper">
                  Before You Start
                </h2>
              </div>

              <div className="space-y-2.5 mb-6 text-sm text-ink/80 dark:text-white/80">
                <p className="flex items-start gap-2.5 p-2.5 rounded-xl bg-bone dark:bg-obsidian">
                  <span className="font-mono text-xs font-bold text-[#A83B24] dark:text-[#E56347] mt-0.5">01</span>
                  <span>Avoid clicking third-party pop-ups or ads</span>
                </p>
                <p className="flex items-start gap-2.5 p-2.5 rounded-xl bg-bone dark:bg-obsidian">
                  <span className="font-mono text-xs font-bold text-[#A83B24] dark:text-[#E56347] mt-0.5">02</span>
                  <span>If video does not load, switch servers below</span>
                </p>
                <p className="flex items-start gap-2.5 p-2.5 rounded-xl bg-bone dark:bg-obsidian">
                  <span className="font-mono text-xs font-bold text-[#A83B24] dark:text-[#E56347] mt-0.5">03</span>
                  <span>Use fullscreen for the best viewing experience</span>
                </p>
                <p className="flex items-start gap-2.5 p-2.5 rounded-xl bg-bone dark:bg-obsidian">
                  <span className="font-mono text-xs font-bold text-[#A83B24] dark:text-[#E56347] mt-0.5">04</span>
                  <span>Your progress is saved automatically</span>
                </p>
              </div>

              <button
                type="button"
                onClick={handleAcceptTips}
                className="w-full btn-liquid-primary font-display font-bold text-xs uppercase tracking-wider py-3 px-4 rounded-full cursor-pointer"
              >
                I Understand
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default WatchPage;
