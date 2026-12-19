import { useEffect, useState, useCallback, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  fetchPopularTVShows, 
  fetchTrendingTVShows, 
  fetchTopRatedTVShows 
} from '../utils/tmdbApi';
import {
  fetchPopularAnime,
  fetchTopRatedAnime,
  fetchTrendingAnime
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

function TVShowsPage() {
  const navigate = useNavigate();
  const { isAnimeMode } = useTheme();

  // Read from / write to global cache
  const { 
    tvData, tvFetchedAt, 
    tvDataAnime, tvFetchedAtAnime,
    setTvData 
  } = useMediaStore();

  const activeData = isAnimeMode ? tvDataAnime : tvData;
  const activeFetchedAt = isAnimeMode ? tvFetchedAtAnime : tvFetchedAt;

  const [popularShows, setPopularShows] = useState(activeData?.popularShows || []);
  const [trendingShows, setTrendingShows] = useState(activeData?.trendingShows || []);
  const [topRatedShows, setTopRatedShows] = useState(activeData?.topRatedShows || []);
  const [heroShows, setHeroShows] = useState(activeData?.heroShows || []);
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
      setPopularShows(activeData.popularShows || []);
      setTrendingShows(activeData.trendingShows || []);
      setTopRatedShows(activeData.topRatedShows || []);
      setHeroShows(activeData.heroShows || []);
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
    const isCacheFresh = activeData && activeFetchedAt && (Date.now() - activeFetchedAt < CACHE_TTL) && activeData.heroShows?.length > 0;
    if (isCacheFresh) {
      setLoading(false);
      return;
    }

    loadInitialTVShows();
  }, [isAnimeMode]);

  // Fetch more data when page changes
  useEffect(() => {
    if (page > 1) {
      loadMoreTVShows(page);
    }
  }, [page]);

  // Auto-rotate hero carousel
  useEffect(() => {
    if (heroShows.length === 0) return;
    const interval = setInterval(() => {
      setCurrentHeroIndex((prev) => prev === heroShows.length - 1 ? 0 : prev + 1);
    }, 5000);
    return () => clearInterval(interval);
  }, [heroShows.length]);

  const loadInitialTVShows = async () => {
    try {
      setLoading(true);
      setError(null);

      let popular, trending, topRated;

      if (isAnimeMode) {
        [popular, trending, topRated] = await Promise.all([
          fetchPopularAnime(1, 'TV, TV_SHORT, ONA, OVA'),
          fetchTrendingAnime(1, 'TV, TV_SHORT, ONA, OVA'),
          fetchTopRatedAnime(1, 'TV, TV_SHORT, ONA, OVA')
        ]);
      } else {
        [popular, trending, topRated] = await Promise.all([
          fetchPopularTVShows(1),
          fetchTrendingTVShows('week', 1),
          fetchTopRatedTVShows(1)
        ]);
      }

      const heroes = trending.filter(s => s.backdrop).slice(0, 5);

      // Persist to global cache so data survives route changes
      setTvData({
        popularShows: popular,
        trendingShows: trending,
        topRatedShows: topRated,
        heroShows: heroes,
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

  const loadMoreTVShows = async (pageNum) => {
    try {
      setLoadingMore(true);
      const activeMode = currentModeRef.current;
      
      let popular, topRated;
      if (activeMode) {
        [popular, topRated] = await Promise.all([
          fetchPopularAnime(pageNum, 'TV, TV_SHORT, ONA, OVA'),
          fetchTopRatedAnime(pageNum, 'TV, TV_SHORT, ONA, OVA')
        ]);
      } else {
        [popular, topRated] = await Promise.all([
          fetchPopularTVShows(pageNum),
          fetchTopRatedTVShows(pageNum)
        ]);
      }

      if (activeMode !== currentModeRef.current) return;

      if (popular.length === 0 && topRated.length === 0) {
        setHasMore(false);
        return;
      }

      const newRows = [];
      
      if (popular.length > 0) {
        newRows.push({ title: `More Popular Series`, icon: 'whatshot', data: popular });
      }
      if (topRated.length > 0) {
        newRows.push({ title: `More Top Rated Series`, icon: 'star', data: topRated });
      }

      if (newRows.length === 0) {
        setHasMore(false);
        return;
      }

      setDynamicRows(prev => [...prev, ...newRows]);
      setHasMore(popular.length >= 20 || topRated.length >= 20);
    } catch (err) {
      console.error('Error loading more TV shows:', err);
      setHasMore(false);
    } finally {
      setLoadingMore(false);
    }
  };

  const goToSlide = useCallback((index) => setCurrentHeroIndex(index), []);
  const nextSlide = useCallback(() => {
    setCurrentHeroIndex((prev) => prev === heroShows.length - 1 ? 0 : prev + 1);
  }, [heroShows.length]);
  const prevSlide = useCallback(() => {
    setCurrentHeroIndex((prev) => prev === 0 ? heroShows.length - 1 : prev - 1);
  }, [heroShows.length]);

  if (loading) {
    return <PageSkeleton type="home" />;
  }

  if (error) {
    return (
      <div className="min-h-screen bg-bone dark:bg-obsidian transition-colors duration-200">
        <ErrorMessage message={error} onRetry={loadInitialTVShows} />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-bone dark:bg-obsidian transition-colors duration-200">
      <HeroCarousel
          items={heroShows}
          currentIndex={currentHeroIndex}
          onPrev={prevSlide}
          onNext={nextSlide}
          onGoTo={goToSlide}
          isAnimeMode={isAnimeMode}
          kicker={isAnimeMode ? 'Anime Series' : 'Featured Series'}
          onPlay={(show) => {
            const isEpisodic = show.media_type === 'tv' || show.type === 'tv' || show.media_type === 'anime' || show.type === 'anime' || isAnimeMode;
            navigate(`/watch?id=${show.tmdbId}&type=${isAnimeMode ? 'anime' : (show.media_type || 'tv')}${isEpisodic ? '&season=1&episode=1' : ''}`);
          }}
          onSeeMore={(show) => navigate(`/tv/${show.tmdbId}`)}
      />

      {/* Content Rows (Deduplicated) */}
      <div className="container-custom py-6 sm:py-8 lg:py-10 space-y-8 sm:space-y-10">
        <ContinueWatching filterType="tv" />

        {trendingShows.length > 0 && (
          <Top10Row items={trendingShows} type={isAnimeMode ? "anime" : "tv"} />
        )}

        {(() => {
          const shownIds = new Set(heroShows.map(s => s.tmdbId));
          const dedupe = (items) => {
            const filtered = items.filter(item => !shownIds.has(item.tmdbId));
            filtered.forEach(item => shownIds.add(item.tmdbId));
            return filtered;
          };

          const uniqueTrending = dedupe(trendingShows);
          const uniqueTopRated = dedupe(topRatedShows);
          const uniquePopular = dedupe(popularShows);

          return (
            <>
              {uniqueTrending.length > 0 && (
                <ContentRow title="Trending TV Shows" icon="trending_up">
                  {uniqueTrending.map((show) => (
                    <ContentRowItem key={show.tmdbId}>
                      <MovieCard title={show.title} poster={show.url} rating={show.rating} year={show.year} mediaId={show.mediaId} tmdbId={show.tmdbId} type={isAnimeMode ? "anime" : "tv"} format={show.format} />
                    </ContentRowItem>
                  ))}
                </ContentRow>
              )}

              {uniqueTopRated.length > 0 && (
                <ContentRow title="Top Rated Series" icon="star">
                  {uniqueTopRated.map((show) => (
                    <ContentRowItem key={show.tmdbId}>
                      <MovieCard title={show.title} poster={show.url} rating={show.rating} year={show.year} mediaId={show.mediaId} tmdbId={show.tmdbId} type={isAnimeMode ? "anime" : "tv"} format={show.format} />
                    </ContentRowItem>
                  ))}
                </ContentRow>
              )}

              {uniquePopular.length > 0 && (
                <ContentRow title="Popular TV Shows" icon="whatshot">
                  {uniquePopular.map((show) => (
                    <ContentRowItem key={show.tmdbId}>
                      <MovieCard title={show.title} poster={show.url} rating={show.rating} year={show.year} mediaId={show.mediaId} tmdbId={show.tmdbId} type={isAnimeMode ? "anime" : "tv"} format={show.format} />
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
                  type={isAnimeMode ? "anime" : "tv"} 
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

export default TVShowsPage;
