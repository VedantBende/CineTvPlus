import { useEffect, useState, useCallback, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  fetchPopularMovies, 
  fetchTopRatedMovies, 
  fetchNowPlayingMovies,
  fetchTrendingMovies,
  fetchUpcomingMovies
} from '../utils/tmdbApi';
import {
  fetchPopularAnime,
  fetchTopRatedAnime,
  fetchNowPlayingAnime,
  fetchTrendingAnime,
  fetchUpcomingAnime
} from '../utils/otakuApi';
import MovieCard from '../components/media/MovieCard';
import ContentRow, { ContentRowItem } from '../components/media/ContentRow';
import Top10Row from '../components/media/Top10Row';
import ContinueWatching from '../components/media/ContinueWatching';
import HeroCarousel from '../components/media/HeroCarousel';

import PageSkeleton from '../components/ui/PageSkeleton';
import ErrorMessage from '../components/ui/ErrorMessage';
import useMediaStore, { CACHE_TTL } from '../store/mediaStore';
import { useTheme } from '../context/ThemeContext';

function MoviesPage() {
  const navigate = useNavigate();
  const { isAnimeMode } = useTheme();

  // Read from / write to global cache
  const { 
    moviesData, moviesFetchedAt, 
    moviesDataAnime, moviesFetchedAtAnime,
    setMoviesData 
  } = useMediaStore();

  const activeData = isAnimeMode ? moviesDataAnime : moviesData;
  const activeFetchedAt = isAnimeMode ? moviesFetchedAtAnime : moviesFetchedAt;

  const [popularMovies, setPopularMovies] = useState(activeData?.popularMovies || []);
  const [topRatedMovies, setTopRatedMovies] = useState(activeData?.topRatedMovies || []);
  const [nowPlayingMovies, setNowPlayingMovies] = useState(activeData?.nowPlayingMovies || []);
  const [trendingMovies, setTrendingMovies] = useState(activeData?.trendingMovies || []);
  const [upcomingMovies, setUpcomingMovies] = useState(activeData?.upcomingMovies || []);
  const [heroMovies, setHeroMovies] = useState(activeData?.heroMovies || []);
  const [currentHeroIndex, setCurrentHeroIndex] = useState(0);
  const [loading, setLoading] = useState(!activeData);
  const [error, setError] = useState(null);

  // Pagination state for vertical infinite scroll
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [dynamicRows, setDynamicRows] = useState([]);

  // Infinite Scroll Observer setup
  const observer = useRef();
  const lastElementRef = useCallback(node => {
    if (loading || loadingMore) return;
    if (observer.current) observer.current.disconnect();
    
    observer.current = new IntersectionObserver(entries => {
      if (entries[0].isIntersecting && hasMore) {
        setPage(prevPage => prevPage + 1);
      }
    });

    if (node) observer.current.observe(node);
  }, [loading, loadingMore, hasMore]);

  // Sync local state when active cache changes
  useEffect(() => {
    if (activeData) {
      setPopularMovies(activeData.popularMovies || []);
      setTopRatedMovies(activeData.topRatedMovies || []);
      setNowPlayingMovies(activeData.nowPlayingMovies || []);
      setTrendingMovies(activeData.trendingMovies || []);
      setUpcomingMovies(activeData.upcomingMovies || []);
      setHeroMovies(activeData.heroMovies || []);
      setLoading(false);
    }
  }, [activeData]);

  useEffect(() => {
    window.scrollTo(0, 0);

    // Reset infinite scroll state on mode toggle
    setDynamicRows([]);
    setPage(1);
    setHasMore(true);

    // Skip fetch if cache is fresh (within TTL) for current mode
    const isCacheFresh = activeData && activeFetchedAt && (Date.now() - activeFetchedAt < CACHE_TTL) && activeData.heroMovies?.length > 0;
    if (isCacheFresh) {
      setLoading(false);
      return;
    }

    loadInitialMovies();
  }, [isAnimeMode]);

  // Fetch more data when page changes
  useEffect(() => {
    if (page > 1) {
      loadMoreMovies(page);
    }
  }, [page]);

  // Auto-rotate hero carousel
  useEffect(() => {
    if (heroMovies.length === 0) return;
    const interval = setInterval(() => {
      setCurrentHeroIndex((prev) => prev === heroMovies.length - 1 ? 0 : prev + 1);
    }, 5000);
    return () => clearInterval(interval);
  }, [heroMovies.length]);

  const loadInitialMovies = async () => {
    try {
      setLoading(true);
      setError(null);

      let popular, topRated, nowPlaying, trending, upcoming;

      if (isAnimeMode) {
        [popular, topRated, nowPlaying, trending, upcoming] = await Promise.all([
          fetchPopularAnime(1, 'MOVIE'),
          fetchTopRatedAnime(1, 'MOVIE'),
          fetchNowPlayingAnime(1, 'MOVIE'),
          fetchTrendingAnime(1, 'MOVIE'),
          fetchUpcomingAnime(1, 'MOVIE')
        ]);
      } else {
        [popular, topRated, nowPlaying, trending, upcoming] = await Promise.all([
          fetchPopularMovies(1),
          fetchTopRatedMovies(1),
          fetchNowPlayingMovies(1),
          fetchTrendingMovies('week', 1),
          fetchUpcomingMovies(1)
        ]);
      }

      const heroes = trending.filter(m => m.backdrop).slice(0, 5);

      // Persist to global cache so data survives route changes
      setMoviesData({
        popularMovies: popular,
        topRatedMovies: topRated,
        nowPlayingMovies: nowPlaying,
        trendingMovies: trending,
        upcomingMovies: upcoming,
        heroMovies: heroes,
      }, isAnimeMode);
      
      // We don't call setLoading(false) here, the useEffect([activeData]) will do it.
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const currentModeRef = useRef(isAnimeMode);
  useEffect(() => {
    currentModeRef.current = isAnimeMode;
  }, [isAnimeMode]);

  const loadMoreMovies = async (pageNum) => {
    try {
      setLoadingMore(true);
      const activeMode = currentModeRef.current;
      
      let popular, topRated, upcoming;
      if (activeMode) {
        [popular, topRated, upcoming] = await Promise.all([
          fetchPopularAnime(pageNum, 'MOVIE'),
          fetchTopRatedAnime(pageNum, 'MOVIE'),
          fetchUpcomingAnime(pageNum, 'MOVIE')
        ]);
      } else {
        [popular, topRated, upcoming] = await Promise.all([
          fetchPopularMovies(pageNum),
          fetchTopRatedMovies(pageNum),
          fetchUpcomingMovies(pageNum)
        ]);
      }

      if (activeMode !== currentModeRef.current) return;

      if (popular.length === 0 && topRated.length === 0 && upcoming.length === 0) {
        setHasMore(false);
        return;
      }

      const newRows = [];
      
      if (popular.length > 0) {
        newRows.push({ title: `More Popular Movies`, icon: 'whatshot', data: popular });
      }
      if (topRated.length > 0) {
        newRows.push({ title: `More Highly Rated Movies`, icon: 'star', data: topRated });
      }
      if (upcoming.length > 0) {
        newRows.push({ title: `More Upcoming Releases`, icon: 'upcoming', data: upcoming });
      }

      if (newRows.length === 0) {
        setHasMore(false);
        return;
      }

      setDynamicRows(prev => [...prev, ...newRows]);
      setHasMore(popular.length >= 20 || topRated.length >= 20);
    } catch (err) {
      console.error('Error loading more movies:', err);
      setHasMore(false);
    } finally {
      setLoadingMore(false);
    }
  };

  const goToSlide = useCallback((index) => setCurrentHeroIndex(index), []);
  const nextSlide = useCallback(() => {
    setCurrentHeroIndex((prev) => prev === heroMovies.length - 1 ? 0 : prev + 1);
  }, [heroMovies.length]);
  const prevSlide = useCallback(() => {
    setCurrentHeroIndex((prev) => prev === 0 ? heroMovies.length - 1 : prev - 1);
  }, [heroMovies.length]);

  if (loading) {
    return <PageSkeleton type="home" />;
  }

  if (error) {
    return (
      <div className="min-h-screen bg-bone dark:bg-obsidian transition-colors duration-200">
        <ErrorMessage message={error} onRetry={loadInitialMovies} />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-bone dark:bg-obsidian transition-colors duration-200">
      <HeroCarousel
          items={heroMovies}
          currentIndex={currentHeroIndex}
          onPrev={prevSlide}
          onNext={nextSlide}
          onGoTo={goToSlide}
          isAnimeMode={isAnimeMode}
          kicker={isAnimeMode ? 'Anime Cinema' : 'Featured Films'}
          onPlay={(movie) => {
            const isEpisodic = movie.media_type === 'tv' || movie.type === 'tv' || movie.media_type === 'anime' || movie.type === 'anime' || isAnimeMode;
            navigate(`/watch?id=${movie.tmdbId}&type=${isAnimeMode ? 'anime' : (movie.media_type || 'movie')}${isEpisodic ? '&season=1&episode=1' : ''}`);
          }}
          onSeeMore={(movie) =>
            navigate(`/${isAnimeMode ? 'tv' : 'movie'}/${movie.tmdbId}`, {
              state: { isAnimeMovie: isAnimeMode && movie.format === 'MOVIE' },
            })
          }
      />

      {/* Content Rows (Deduplicated) */}
      <div className="container-custom py-6 sm:py-8 lg:py-10 space-y-8 sm:space-y-10">
        <ContinueWatching filterType="movie" />

        {trendingMovies.length > 0 && (
          <Top10Row items={trendingMovies} type={isAnimeMode ? "anime" : "movie"} />
        )}

        {(() => {
          const shownIds = new Set(heroMovies.map(m => m.tmdbId));
          const dedupe = (items) => {
            const filtered = items.filter(item => !shownIds.has(item.tmdbId));
            filtered.forEach(item => shownIds.add(item.tmdbId));
            return filtered;
          };

          const uniqueTrending = dedupe(trendingMovies);
          const uniquePopular = dedupe(popularMovies);
          const uniqueNowPlaying = dedupe(nowPlayingMovies);
          const uniqueTopRated = dedupe(topRatedMovies);
          const uniqueUpcoming = dedupe(upcomingMovies);

          return (
            <>
              {uniqueTrending.length > 0 && (
                <ContentRow title="Trending Now" icon="trending_up">
                  {uniqueTrending.map((movie) => (
                    <ContentRowItem key={movie.tmdbId}>
                      <MovieCard title={movie.title} poster={movie.url} rating={movie.rating} year={movie.year} mediaId={movie.mediaId} tmdbId={movie.tmdbId} type={isAnimeMode ? "anime" : "movie"} format={movie.format} />
                    </ContentRowItem>
                  ))}
                </ContentRow>
              )}

              {uniquePopular.length > 0 && (
                <ContentRow title="Top Picks for You" icon="thumb_up">
                  {uniquePopular.map((movie) => (
                    <ContentRowItem key={movie.tmdbId}>
                      <MovieCard title={movie.title} poster={movie.url} rating={movie.rating} year={movie.year} mediaId={movie.mediaId} tmdbId={movie.tmdbId} type={isAnimeMode ? "anime" : "movie"} format={movie.format} />
                    </ContentRowItem>
                  ))}
                </ContentRow>
              )}

              {uniqueNowPlaying.length > 0 && (
                <ContentRow title="Now Playing" icon="theaters">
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
                      <MovieCard title={movie.title} poster={movie.url} rating={movie.rating} year={movie.year} mediaId={movie.mediaId} tmdbId={movie.tmdbId} type={isAnimeMode ? "anime" : "movie"} format={movie.format} />
                    </ContentRowItem>
                  ))}
                </ContentRow>
              )}

              {uniqueUpcoming.length > 0 && (
                <ContentRow title="Coming Soon" icon="upcoming">
                  {uniqueUpcoming.map((movie) => (
                    <ContentRowItem key={movie.tmdbId}>
                      <MovieCard title={movie.title} poster={movie.url} rating={movie.rating} year={movie.year} mediaId={movie.mediaId} tmdbId={movie.tmdbId} type={isAnimeMode ? "anime" : "movie"} format={movie.format} />
                    </ContentRowItem>
                  ))}
                </ContentRow>
              )}
            </>
          );
        })()}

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
                  type={isAnimeMode ? "anime" : "movie"} 
                  format={item.format}
                />
              </ContentRowItem>
            ))}
          </ContentRow>
        ))}

        {hasMore && (
          <div ref={lastElementRef} className="w-full flex justify-center py-6 mt-4">
            {loadingMore && <PageSkeleton type="cards" />}
          </div>
        )}
      </div>
    </div>
  );
}

export default MoviesPage;
