import { useEffect, useState, useCallback, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  fetchTrendingMovies, 
  fetchTrendingTVShows,
  fetchPopularMovies,
  fetchPopularTVShows,
  fetchNowPlayingMovies,
  fetchTopRatedMovies,
  fetchTopRatedTVShows,
  fetchTrendingAll
} from '../utils/tmdbApi';
import {
  fetchTrendingAnime,
  fetchPopularAnime,
  fetchTopRatedAnime
} from '../utils/otakuApi';
import MovieCard from '../components/media/MovieCard';
import ContentRow, { ContentRowItem } from '../components/media/ContentRow';
import Top10Row from '../components/media/Top10Row';
import ProvidersRow from '../components/media/ProvidersRow';
import ContinueWatching from '../components/media/ContinueWatching';
import HeroCarousel from '../components/media/HeroCarousel';
import PageSkeleton from '../components/ui/PageSkeleton';
import ErrorMessage from '../components/ui/ErrorMessage';
import OfflineCard from '../components/ui/OfflineCard';
import useNetworkStatus from '../hooks/useNetworkStatus';
import useMediaStore, { CACHE_TTL } from '../store/mediaStore';
import { useTheme } from '../context/ThemeContext';

function HomePage() {
  const navigate = useNavigate();
  const { isAnimeMode } = useTheme();
  const isOnline = useNetworkStatus();

  // Read from / write to global cache
  const { 
    homeData, homeFetchedAt, 
    homeDataAnime, homeFetchedAtAnime,
    setHomeData 
  } = useMediaStore();
  
  const activeData = isAnimeMode ? homeDataAnime : homeData;
  const activeFetchedAt = isAnimeMode ? homeFetchedAtAnime : homeFetchedAt;
  
  const [trendingMovies, setTrendingMovies] = useState(activeData?.trendingMovies || []);
  const [trendingTV, setTrendingTV] = useState(activeData?.trendingTV || []);
  const [popularMovies, setPopularMovies] = useState(activeData?.popularMovies || []);
  const [nowPlayingMovies, setNowPlayingMovies] = useState(activeData?.nowPlayingMovies || []);
  const [topRatedMovies, setTopRatedMovies] = useState(activeData?.topRatedMovies || []);
  const [heroMovies, setHeroMovies] = useState(activeData?.heroMovies || []);
  const [top10Mixed, setTop10Mixed] = useState(activeData?.top10Mixed || []);
  const [currentHeroIndex, setCurrentHeroIndex] = useState(0);
  
  const [loading, setLoading] = useState(!activeData);
  const [error, setError] = useState(null);

  // Pagination state for vertical infinite scroll
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [dynamicRows, setDynamicRows] = useState([]);

  const isContentEmpty =
    trendingMovies.length === 0 &&
    trendingTV.length === 0 &&
    popularMovies.length === 0 &&
    nowPlayingMovies.length === 0 &&
    topRatedMovies.length === 0;

  // Infinite Scroll Observer setup
  const observer = useRef();
  const lastElementRef = useCallback(node => {
    if (loading || loadingMore) return;
    if (observer.current) observer.current.disconnect();
    
    observer.current = new IntersectionObserver(entries => {
      if (entries[0].isIntersecting && hasMore && !isContentEmpty) {
        setPage(prevPage => prevPage + 1);
      }
    });

    if (node) observer.current.observe(node);
  }, [loading, loadingMore, hasMore, isContentEmpty]);

  // Sync local state when active cache changes (e.g., when toggling Anime Mode)
  useEffect(() => {
    if (activeData) {
      setTrendingMovies(activeData.trendingMovies || []);
      setTrendingTV(activeData.trendingTV || []);
      setPopularMovies(activeData.popularMovies || []);
      setNowPlayingMovies(activeData.nowPlayingMovies || []);
      setTopRatedMovies(activeData.topRatedMovies || []);
      setHeroMovies(activeData.heroMovies || []);
      setTop10Mixed(activeData.top10Mixed || []);
      setCurrentHeroIndex(0);
      setLoading(false);
    }
  }, [activeData]);

  useEffect(() => {
    window.scrollTo(0, 0);

    // Reset state on mode toggle
    setDynamicRows([]);
    setPage(1);
    setHasMore(true);
    setCurrentHeroIndex(0);

    // Skip fetch if cache is fresh (within TTL) for current mode
    const isCacheFresh = activeData && activeFetchedAt && (Date.now() - activeFetchedAt < CACHE_TTL) && activeData.heroMovies?.length > 0;
    
    if (isCacheFresh) {
      setLoading(false);
      return;
    }

    loadInitialContent();
  }, [isAnimeMode]);

  // Fetch more data when page changes
  useEffect(() => {
    if (page > 1) {
      loadMoreContent(page);
    }
  }, [page]);

  // Auto-rotate hero carousel
  useEffect(() => {
    if (heroMovies.length === 0) return;
    const interval = setInterval(() => {
      setCurrentHeroIndex((prevIndex) => 
        prevIndex === heroMovies.length - 1 ? 0 : prevIndex + 1
      );
    }, 5000);
    return () => clearInterval(interval);
  }, [heroMovies.length]);

  const loadInitialContent = async () => {
    try {
      const hasCached = Boolean(activeData && (activeData.heroMovies?.length > 0 || activeData.trendingMovies?.length > 0 || activeData.trendingTV?.length > 0));
      if (!hasCached) {
        setLoading(true);
      }
      setError(null);

      // Avoid waiting on hanging requests if offline with no cache
      if (typeof navigator !== 'undefined' && !navigator.onLine) {
        setLoading(false);
        return;
      }

      let trending, trendingShows, popularMoviesData, nowPlaying, topRatedMoviesData, mixedTop10, popularShows, topRatedShows;

      if (isAnimeMode) {
        const [trendingAnime, popularAnime, topRatedAnime] = await Promise.all([
          fetchTrendingAnime(1),
          fetchPopularAnime(1),
          fetchTopRatedAnime(1)
        ]);
        trending = [];
        trendingShows = trendingAnime;
        popularMoviesData = [];
        nowPlaying = [];
        topRatedMoviesData = [];
        mixedTop10 = trendingAnime; // use trending as mixed top 10
        popularShows = popularAnime;
        topRatedShows = topRatedAnime;
      } else {
        [trending, trendingShows, popularMoviesData, nowPlaying, topRatedMoviesData, mixedTop10, popularShows, topRatedShows] = await Promise.all([
          fetchTrendingMovies('day', 1),
          fetchTrendingTVShows('day', 1),
          fetchPopularMovies(1),
          fetchNowPlayingMovies(1),
          fetchTopRatedMovies(1),
          fetchTrendingAll('day', 1),
          fetchPopularTVShows(1),
          fetchTopRatedTVShows(1)
        ]);
      }

      let finalTrending = trending;
      let finalPopular = popularMoviesData;
      let finalTopRated = topRatedMoviesData;

      {
        const trMovies = trending.map(m => ({ ...m, media_type: 'movie' }));
        const trShows = trendingShows.map(s => ({ ...s, media_type: 'tv' }));
        finalTrending = [];
        let trTvIdx = 0; let trMovIdx = 0;
        while (trTvIdx < trShows.length || trMovIdx < trMovies.length) {
          for (let k = 0; k < 19 && trTvIdx < trShows.length; k++) finalTrending.push(trShows[trTvIdx++]);
          if (trMovIdx < trMovies.length) finalTrending.push(trMovies[trMovIdx++]);
        }

        const pMovies = popularMoviesData.map(m => ({ ...m, media_type: 'movie' }));
        const pShows = popularShows.map(s => ({ ...s, media_type: 'tv' }));
        finalPopular = [];
        let pTvIdx = 0; let pMovIdx = 0;
        while (pTvIdx < pShows.length || pMovIdx < pMovies.length) {
          for (let k = 0; k < 3 && pTvIdx < pShows.length; k++) finalPopular.push(pShows[pTvIdx++]);
          if (pMovIdx < pMovies.length) finalPopular.push(pMovies[pMovIdx++]);
        }

        const tMovies = topRatedMoviesData.map(m => ({ ...m, media_type: 'movie' }));
        const tShows = topRatedShows.map(s => ({ ...s, media_type: 'tv' }));
        finalTopRated = [];
        let tTvIdx = 0; let tMovIdx = 0;
        while (tTvIdx < tShows.length || tMovIdx < tMovies.length) {
          for (let k = 0; k < 3 && tTvIdx < tShows.length; k++) finalTopRated.push(tShows[tTvIdx++]);
          if (tMovIdx < tMovies.length) finalTopRated.push(tMovies[tMovIdx++]);
        }
      }

        // Set hero movies (top 5 mixed content with backdrops)
        const heroMoviesData = mixedTop10
          .filter(movie => isAnimeMode ? movie.hasBannerImage : movie.backdrop)
          .slice(0, 5);

      // Only persist non-empty results so an offline/failed refresh never wipes cached content
      const hasAnyContent =
        heroMoviesData.length > 0 ||
        finalTrending.length > 0 ||
        trendingShows.length > 0 ||
        finalPopular.length > 0 ||
        nowPlaying.length > 0 ||
        finalTopRated.length > 0;

      if (hasAnyContent) {
        setHomeData({
          trendingMovies: finalTrending,
          trendingTV: trendingShows,
          popularMovies: finalPopular,
          nowPlayingMovies: nowPlaying,
          topRatedMovies: finalTopRated,
          heroMovies: heroMoviesData,
          top10Mixed: mixedTop10
        }, isAnimeMode);
      }

      // If cache was preserved or nothing returned, ensure loading stops cleanly
    } catch (err) {
      console.error('Error loading content:', err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const currentModeRef = useRef(isAnimeMode);
  const loadInitialContentRef = useRef(null);
  const activeDataRef = useRef(activeData);
  const wasOfflineRef = useRef(!isOnline);

  useEffect(() => {
    currentModeRef.current = isAnimeMode;
    activeDataRef.current = activeData;
    loadInitialContentRef.current = loadInitialContent;
  });

  // Automatically recover when internet reconnects after being offline
  useEffect(() => {
    if (!isOnline) {
      wasOfflineRef.current = true;
      return;
    }
    if (wasOfflineRef.current) {
      wasOfflineRef.current = false;
      if (isContentEmpty || error || !activeDataRef.current) {
        loadInitialContentRef.current?.();
      }
    }
  }, [isOnline, isContentEmpty, error]);

  const loadMoreContent = async (pageNum) => {
    try {
      setLoadingMore(true);
      const activeMode = currentModeRef.current;
      
      let popularMoviesData, topRatedMoviesData, trendingTv, popularShows, topRatedShows;
      
      if (activeMode) {
        const [popularAnime, topRatedAnime, trendingAnime] = await Promise.all([
          fetchPopularAnime(pageNum),
          fetchTopRatedAnime(pageNum),
          fetchTrendingAnime(pageNum)
        ]);
        popularMoviesData = [];
        topRatedMoviesData = [];
        trendingTv = trendingAnime;
        popularShows = popularAnime;
        topRatedShows = topRatedAnime;
      } else {
        [popularMoviesData, topRatedMoviesData, trendingTv, popularShows, topRatedShows] = await Promise.all([
          fetchPopularMovies(pageNum),
          fetchTopRatedMovies(pageNum),
          fetchTrendingTVShows('week', pageNum),
          fetchPopularTVShows(pageNum),
          fetchTopRatedTVShows(pageNum)
        ]);
      }

      if (activeMode !== currentModeRef.current) return;

      // If we stop getting results, halt infinite scroll
      if (popularMoviesData.length === 0 && topRatedMoviesData.length === 0 && trendingTv.length === 0 && popularShows.length === 0 && topRatedShows.length === 0) {
        setHasMore(false);
        return;
      }

      let finalPopular = popularMoviesData;
      let finalTopRated = topRatedMoviesData;

      {
        const pMovies = popularMoviesData.map(m => ({ ...m, media_type: 'movie' }));
        const pShows = popularShows.map(s => ({ ...s, media_type: 'tv' }));
        finalPopular = [];
        let pTvIdx = 0; let pMovIdx = 0;
        while (pTvIdx < pShows.length || pMovIdx < pMovies.length) {
          for (let k = 0; k < 3 && pTvIdx < pShows.length; k++) finalPopular.push(pShows[pTvIdx++]);
          if (pMovIdx < pMovies.length) finalPopular.push(pMovies[pMovIdx++]);
        }

        const tMovies = topRatedMoviesData.map(m => ({ ...m, media_type: 'movie' }));
        const tShows = topRatedShows.map(s => ({ ...s, media_type: 'tv' }));
        finalTopRated = [];
        let tTvIdx = 0; let tMovIdx = 0;
        while (tTvIdx < tShows.length || tMovIdx < tMovies.length) {
          for (let k = 0; k < 3 && tTvIdx < tShows.length; k++) finalTopRated.push(tShows[tTvIdx++]);
          if (tMovIdx < tMovies.length) finalTopRated.push(tMovies[tMovIdx++]);
        }
      }

      const newRows = [];
      
      if (finalPopular.length > 0) {
        newRows.push({ title: `More Popular Picks`, icon: 'thumb_up', data: finalPopular, type: 'mixed' });
      }
      if (finalTopRated.length > 0) {
        newRows.push({ title: `More Critically Acclaimed`, icon: 'star', data: finalTopRated, type: 'mixed' });
      }
      if (trendingTv.length > 0 && !activeMode) {
        newRows.push({ title: `More Trending TV Shows`, icon: 'trending_up', data: trendingTv, type: 'tv' });
      }

      if (newRows.length === 0) {
        setHasMore(false);
        return;
      }

      setDynamicRows(prev => [...prev, ...newRows]);
      
      // Assume we have more if we got a full page of results
      setHasMore(
        popularMoviesData.length >= 20 || 
        topRatedMoviesData.length >= 20 ||
        (activeMode && popularShows.length >= 20) ||
        (activeMode && topRatedShows.length >= 20)
      );
    } catch (err) {
      console.error('Error loading more content:', err);
      setHasMore(false);
    } finally {
      setLoadingMore(false);
    }
  };

  const goToSlide = useCallback((index) => {
    setCurrentHeroIndex(index);
  }, []);

  const nextSlide = useCallback(() => {
    setCurrentHeroIndex((prevIndex) => 
      prevIndex === heroMovies.length - 1 ? 0 : prevIndex + 1
    );
  }, [heroMovies.length]);

  const prevSlide = useCallback(() => {
    setCurrentHeroIndex((prevIndex) => 
      prevIndex === 0 ? heroMovies.length - 1 : prevIndex - 1
    );
  }, [heroMovies.length]);

  if (loading) {
    return <PageSkeleton type="home" />;
  }

  if (error) {
    if (!isOnline) {
      return (
        <OfflineCard
          message="Your internet connection dropped before content could load. It will reload automatically when you are back online."
          onRetry={loadInitialContent}
        />
      );
    }
    return (
      <div className="min-h-screen bg-bone dark:bg-obsidian transition-colors duration-200">
        <ErrorMessage message={error} onRetry={loadInitialContent} />
      </div>
    );
  }

  // Only deduplicate against the hero movies so the same movie isn't huge at the top AND in the first row.
  // We allow duplicates between rows (e.g. a movie can be both Trending and Now Playing).
  const heroIds = new Set(heroMovies.map(m => m.tmdbId));
  const filterFromHero = (items) => items.filter(item => !heroIds.has(item.tmdbId));

  const uniqueNowPlaying = filterFromHero(nowPlayingMovies);
  const uniqueTopRated = filterFromHero(topRatedMovies);
  const uniqueTrending = filterFromHero(trendingMovies);
  const uniquePopular = filterFromHero(popularMovies);
  const uniqueTrendingTV = filterFromHero(trendingTV);

  // If everything is empty, distinguish offline state from an upstream/DNS issue
  if (isContentEmpty && !loading) {
     if (!isOnline) {
       return (
         <OfflineCard
           message="No cached content is available offline. Your home screen will load automatically as soon as your internet returns."
           onRetry={loadInitialContent}
         />
       );
     }
     return (
        <div className="min-h-screen bg-bone dark:bg-obsidian flex flex-col items-center justify-center text-ink dark:text-paper px-4 text-center transition-colors duration-200">
            <div className="bg-paper dark:bg-charcoal border border-ink/10 dark:border-white/10 p-6 sm:p-8 rounded-2xl max-w-lg w-full animate-card">
                <div className="bg-ochre/15 border border-ochre/25 p-3.5 rounded-xl w-14 h-14 flex items-center justify-center mx-auto mb-5 text-ochre">
                    <svg className="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"></path></svg>
                </div>
                <h2 className="font-display font-extrabold text-xl uppercase mb-2">Content Unavailable</h2>
                <p className="font-serif italic text-base text-ink/70 dark:text-white/70 mb-5">We are having trouble connecting to the movie database. This is usually due to a regional DNS block.</p>
                
                <div className="bg-bone dark:bg-obsidian p-4 rounded-xl text-left mb-6 border border-ink/10 dark:border-white/10">
                    <p className="font-mono text-[11px] uppercase tracking-wider text-ink dark:text-paper mb-1.5 font-bold">Immediate Fix</p>
                    <p className="text-ink/70 dark:text-white/70 text-xs leading-relaxed">
                        Change your device's DNS to <span className="font-mono text-terracotta font-bold">8.8.8.8</span> (Google DNS). 
                        Our backend proxy is active, but your network provider is still blocking the upstream connection.
                    </p>
                </div>
                
                <button 
                    onClick={loadInitialContent}
                    className="w-full btn-liquid-primary font-display font-bold text-xs uppercase tracking-wider py-3 px-6 rounded-full cursor-pointer"
                >
                    Retry Connection
                </button>
            </div>
        </div>
     );
  }

  return (
    <div className="min-h-screen bg-bone dark:bg-obsidian transition-colors duration-200">
      {/* Editorial Hero Carousel */}
      <HeroCarousel
          items={heroMovies}
          currentIndex={currentHeroIndex}
          onPrev={prevSlide}
          onNext={nextSlide}
          onGoTo={goToSlide}
          isAnimeMode={isAnimeMode}
          kicker={isAnimeMode ? 'AniTv+ Spotlight' : 'Featured Selection'}
          onPlay={(movie) => {
            const isEpisodic = movie.media_type === 'tv' || movie.type === 'tv' || movie.media_type === 'anime' || movie.type === 'anime';
            navigate(`/watch?id=${movie.tmdbId}&type=${movie.media_type || 'movie'}${isEpisodic ? '&season=1&episode=1' : ''}`);
          }}
          onSeeMore={(movie) =>
            navigate(`/${movie.media_type === 'anime' ? 'tv' : (movie.media_type || 'movie')}/${movie.tmdbId}`, {
              state: { isAnimeMovie: movie.media_type === 'anime' && movie.format === 'MOVIE' },
            })
          }
      />

      {/* Content Sections */}
      <div className="container-custom py-6 sm:py-8 lg:py-10 space-y-8 sm:space-y-10">
        {/* Continue Watching */}
        <ContinueWatching />

        {top10Mixed.length > 0 && (
          <Top10Row items={top10Mixed} />
        )}

        <ProvidersRow />

        {uniqueTrending.length > 0 && (
          <ContentRow title="Trending Now" icon="local_fire_department">
            {uniqueTrending.map((movie) => (
              <ContentRowItem key={movie.tmdbId}>
                <MovieCard title={movie.title} poster={movie.url} rating={movie.rating} year={movie.year} mediaId={movie.mediaId} tmdbId={movie.tmdbId} type={isAnimeMode ? "anime" : (movie.media_type || "movie")} format={movie.format} />
              </ContentRowItem>
            ))}
          </ContentRow>
        )}

        {uniquePopular.length > 0 && (
          <ContentRow title="Top Picks for You" icon="thumb_up">
            {uniquePopular.map((movie) => (
              <ContentRowItem key={movie.tmdbId}>
                <MovieCard title={movie.title} poster={movie.url} rating={movie.rating} year={movie.year} mediaId={movie.mediaId} tmdbId={movie.tmdbId} type={isAnimeMode ? "anime" : (movie.media_type || "movie")} format={movie.format} />
              </ContentRowItem>
            ))}
          </ContentRow>
        )}

        {uniqueTrendingTV.length > 0 && (
          <ContentRow title="Trending TV Shows" icon="trending_up">
            {uniqueTrendingTV.map((show) => (
              <ContentRowItem key={show.tmdbId}>
                <MovieCard title={show.title} poster={show.url} rating={show.rating} year={show.year} mediaId={show.mediaId} tmdbId={show.tmdbId} type={isAnimeMode ? "anime" : "tv"} format={show.format} />
              </ContentRowItem>
            ))}
          </ContentRow>
        )}

        {uniqueNowPlaying.length > 0 && (
          <ContentRow title="Now Playing in Theaters" icon="theaters">
            {uniqueNowPlaying.map((movie) => (
              <ContentRowItem key={movie.tmdbId}>
                <MovieCard title={movie.title} poster={movie.url} rating={movie.rating} year={movie.year} mediaId={movie.mediaId} tmdbId={movie.tmdbId} type={isAnimeMode ? "anime" : "movie"} format={movie.format} />
              </ContentRowItem>
            ))}
          </ContentRow>
        )}

        {uniqueTopRated.length > 0 && (
          <ContentRow title="Critically Acclaimed" icon="star">
            {uniqueTopRated.map((movie) => (
              <ContentRowItem key={movie.tmdbId}>
                <MovieCard title={movie.title} poster={movie.url} rating={movie.rating} year={movie.year} mediaId={movie.mediaId} tmdbId={movie.tmdbId} type={isAnimeMode ? "anime" : (movie.media_type || "movie")} format={movie.format} />
              </ContentRowItem>
            ))}
          </ContentRow>
        )}

        {/* Dynamically Loaded Rows via Infinite Scroll */}
        {dynamicRows.map((row, index) => (
          <ContentRow key={`dynamic-row-${index}`} title={row.title} icon={row.icon}>
            {row.data.map((item) => (
              <ContentRowItem key={`dynamic-${item.tmdbId}-${index}`}>
                <MovieCard 
                  title={item.title} 
                  poster={item.url} 
                  rating={item.rating} 
                  year={item.year} 
                  mediaId={item.mediaId} 
                  tmdbId={item.tmdbId} 
                  type={isAnimeMode ? 'anime' : (row.type === 'mixed' ? (item.media_type || 'movie') : row.type)}
                  format={item.format}
                />
              </ContentRowItem>
            ))}
          </ContentRow>
        ))}

        {/* Infinite Scroll Target */}
        {hasMore && (
          <div ref={lastElementRef} className="w-full flex justify-center py-6 mt-4">
            {loadingMore && <PageSkeleton type="cards" />}
          </div>
        )}
      </div>
    </div>
  );
}

export default HomePage;
