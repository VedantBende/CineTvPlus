import { useState, useEffect, useRef, useCallback } from 'react';
import { useParams, useLocation, useNavigate } from 'react-router-dom';
import { fetchByProvider } from '../utils/tmdbApi';
import { fetchAnimeByProvider } from '../utils/otakuApi';
import MovieCard from '../components/media/MovieCard';
import HeroCarousel from '../components/media/HeroCarousel';
import PageSkeleton, { GridCardSkeleton } from '../components/ui/PageSkeleton';
import ErrorMessage from '../components/ui/ErrorMessage';
import { PROVIDERS } from '../utils/providersData';
import useMediaStore, { CACHE_TTL } from '../store/mediaStore';
import { useTheme } from '../context/ThemeContext';
import { LiquidGlassPill } from '../components/ui/LiquidTabs';
import useLiquidPill from '../hooks/useLiquidPill';

function ProviderPage() {
  const { id } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const { isAnimeMode } = useTheme();

  // Try to get provider and initial mediaType from router state, otherwise fallback
  const stateProvider = location.state?.provider;
  const initialMediaType = location.state?.mediaType || 'movie';
  
  const provider = stateProvider || PROVIDERS.find(p => p.id === parseInt(id)) || {
    id: parseInt(id),
    name: 'Streaming Provider',
    logo: ''
  };

  const [mediaType, setMediaType] = useState(initialMediaType);
  const { containerRef: typeTrackRef, setItemRef: setTypeRef, pillState: typePill } = useLiquidPill(mediaType);

  // Cache
  const { providerCache, providerCacheFetchedAt, setProviderData } = useMediaStore();
  const cacheKey = isAnimeMode ? `${provider.id}_${mediaType}_anime` : `${provider.id}_${mediaType}`;
  const cachedData = providerCache[cacheKey];

  // Data state — initialise from cache if available
  const [heroMovies, setHeroMovies] = useState(cachedData?.heroMovies || []);
  const [gridContent, setGridContent] = useState(cachedData?.gridContent || []);
  const [loading, setLoading] = useState(!cachedData);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState(null);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);

  // Hero carousel state
  const [currentHeroIndex, setCurrentHeroIndex] = useState(0);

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

  // Sync local state when cacheKey changes
  useEffect(() => {
    if (cachedData) {
      setHeroMovies(cachedData.heroMovies || []);
      setGridContent(cachedData.gridContent || []);
      setLoading(false);
      setPage(1);
      setHasMore(true);
    }
  }, [cachedData]);

  // Initial fetch when provider, mediaType, or isAnimeMode changes
  useEffect(() => {
    window.scrollTo(0, 0);

    const fetchedAt = providerCacheFetchedAt[cacheKey];
    const isCacheFresh = providerCache[cacheKey] && fetchedAt && (Date.now() - fetchedAt < CACHE_TTL);

    if (isCacheFresh) {
      setLoading(false);
      setPage(1);
      setHasMore(true);
      return;
    }

    setHeroMovies([]);
    setGridContent([]);
    setPage(1);
    setHasMore(true);
    loadInitialData();
  }, [provider.id, mediaType, isAnimeMode]);

  // Fetch more data when page changes > 1
  useEffect(() => {
    if (page > 1) {
      loadMoreData(page);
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

  const loadInitialData = async () => {
    try {
      setLoading(true);
      setError(null);

      let results = [];
      if (isAnimeMode) {
        results = await fetchAnimeByProvider(provider.otakuName || provider.name, mediaType, 1);
      } else {
        results = await fetchByProvider(mediaType, provider.id, 1);
      }
      
      if (results.length === 0) {
        setHeroMovies([]);
        setGridContent([]);
        setProviderData(cacheKey, { heroMovies: [], gridContent: [] });
        setHasMore(false);
        return;
      }

      // Slicing first 10 for Hero Carousel, the rest for the grid
      const heroes = results.slice(0, 10).filter(m => m.backdrop);
      
      let finalHeroes, finalGrid;
      // If we don't have backdrops, we fallback to just showing them in the grid
      if (heroes.length > 0) {
        finalHeroes = heroes;
        const heroIds = new Set(heroes.map(h => h.tmdbId));
        finalGrid = results.filter(r => !heroIds.has(r.tmdbId));
      } else {
        finalHeroes = [];
        finalGrid = results;
      }

      // Persist to store cache
      // This will trigger a re-render and the useEffect will sync the local state
      setProviderData(cacheKey, { heroMovies: finalHeroes, gridContent: finalGrid });

      setHasMore(results.length >= 20);
    } catch (err) {
      setError(err.message || 'Failed to load content');
    } finally {
      setLoading(false);
    }
  };

  const currentModeRef = useRef(isAnimeMode);
  useEffect(() => {
    currentModeRef.current = isAnimeMode;
  }, [isAnimeMode]);

  const loadMoreData = async (pageNum) => {
    try {
      setLoadingMore(true);
      const activeMode = currentModeRef.current;
      let results = [];
      if (activeMode) {
        results = await fetchAnimeByProvider(provider.otakuName || provider.name, mediaType, pageNum);
      } else {
        results = await fetchByProvider(mediaType, provider.id, pageNum);
      }

      if (activeMode !== currentModeRef.current) return;

      if (results.length === 0) {
        setHeroMovies([]);
        setGridContent([]);
        setProviderData(cacheKey, { heroMovies: [], gridContent: [] });
        setHasMore(false);
        return;
      }

      setGridContent(prev => {
        const existingIds = new Set(prev.map(r => r.tmdbId));
        const freshResults = results.filter(r => !existingIds.has(r.tmdbId));
        
        if (freshResults.length === 0) {
          setHasMore(false);
          return prev;
        }
        
        return [...prev, ...freshResults];
      });
      
      setHasMore(results.length >= 20);
    } catch (err) {
      console.error('Error loading more:', err);
      setHasMore(false);
    } finally {
      setLoadingMore(false);
    }
  };

  // Carousel Controls
  const goToSlide = useCallback((index) => setCurrentHeroIndex(index), []);
  const nextSlide = useCallback(() => {
    setCurrentHeroIndex((prev) => prev === heroMovies.length - 1 ? 0 : prev + 1);
  }, [heroMovies.length]);
  const prevSlide = useCallback(() => {
    setCurrentHeroIndex((prev) => prev === 0 ? heroMovies.length - 1 : prev - 1);
  }, [heroMovies.length]);

  if (loading && page === 1) {
    return <PageSkeleton type="home" />;
  }

  if (error) {
    return (
      <div className="min-h-screen bg-bone dark:bg-obsidian transition-colors duration-200">
        <ErrorMessage message={error} onRetry={loadInitialData} />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-bone dark:bg-obsidian transition-colors duration-200">
      {/* Hero Carousel */}
      {heroMovies.length > 0 && (
        <HeroCarousel
            items={heroMovies}
            currentIndex={currentHeroIndex}
            onPrev={prevSlide}
            onNext={nextSlide}
            onGoTo={goToSlide}
            isAnimeMode={isAnimeMode}
            providerBrand={provider}
            kicker={mediaType === 'movie' ? 'Network Films' : 'Network Series'}
            onPlay={(movie) => {
              const isEpisodic = mediaType === 'tv' || movie.media_type === 'tv' || movie.type === 'tv' || mediaType === 'anime' || movie.media_type === 'anime' || movie.type === 'anime' || isAnimeMode;
              navigate(`/watch?id=${movie.tmdbId}&type=${isAnimeMode ? 'anime' : (mediaType || movie.media_type || 'movie')}${isEpisodic ? '&season=1&episode=1' : ''}`, { state: { hideNavHighlight: true } });
            }}
            onSeeMore={(movie) =>
              navigate(`/${isAnimeMode ? 'tv' : mediaType}/${movie.tmdbId}`, {
                state: { hideNavHighlight: true, isAnimeMovie: isAnimeMode && movie.format === 'MOVIE' },
              })
            }
        />
      )}

      {/* Content Grid */}
      <div className="container-custom py-6 sm:py-8 lg:py-10">
        <div className="space-y-6">
          {/* Section Header with Toggle */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-2.5">
              <span className="w-1 h-6 bg-terracotta rounded-full" />
              <h2 className="font-display font-extrabold text-xl sm:text-2xl uppercase tracking-tight text-ink dark:text-paper">
                More from {provider.name}
              </h2>
            </div>

            {/* Segmented Toggle */}
            <div
              ref={typeTrackRef}
              className="grid grid-cols-2 gap-1 p-1 rounded-full liquid-glass-track w-full sm:w-auto sm:min-w-[240px]"
            >
              <LiquidGlassPill pillState={typePill} className="rounded-full" />
              <button
                ref={setTypeRef('movie')}
                type="button"
                onClick={() => setMediaType('movie')}
                className={`relative z-10 h-8 px-4 rounded-full text-xs font-mono font-semibold transition-colors duration-200 cursor-pointer ${
                  mediaType === 'movie'
                    ? 'text-paper dark:text-white'
                    : 'text-ink/65 dark:text-white/65 hover:text-ink dark:hover:text-white'
                }`}
              >
                Movies
              </button>
              <button
                ref={setTypeRef('tv')}
                type="button"
                onClick={() => setMediaType('tv')}
                className={`relative z-10 h-8 px-4 rounded-full text-xs font-mono font-semibold transition-colors duration-200 cursor-pointer ${
                  mediaType === 'tv'
                    ? 'text-paper dark:text-white'
                    : 'text-ink/65 dark:text-white/65 hover:text-ink dark:hover:text-white'
                }`}
              >
                TV Shows
              </button>
            </div>
          </div>

          {gridContent.length > 0 ? (
            <>
              <div className="grid grid-cols-[repeat(auto-fill,minmax(8rem,1fr))] xs:grid-cols-[repeat(auto-fill,minmax(9rem,1fr))] sm:grid-cols-[repeat(auto-fill,minmax(11rem,1fr))] gap-2.5 sm:gap-3.5 md:gap-4">
                {gridContent.map((item) => (
                  <MovieCard
                    key={`grid-${item.tmdbId}`}
                    title={item.title}
                    poster={item.url}
                    rating={item.rating}
                    year={item.year}
                    mediaId={item.mediaId}
                    tmdbId={item.tmdbId}
                    type={mediaType}
                    navState={{ hideNavHighlight: true }}
                  />
                ))}
                {loadingMore && (
                  <>
                    <GridCardSkeleton />
                    <GridCardSkeleton />
                    <GridCardSkeleton />
                    <GridCardSkeleton />
                    <GridCardSkeleton />
                    <GridCardSkeleton />
                  </>
                )}
              </div>

              {hasMore ? (
                <div ref={lastElementRef} className="w-full h-10 mt-4"></div>
              ) : (
                <div className="w-full text-center font-mono text-xs uppercase tracking-wider text-ink/45 dark:text-white/45 py-8">
                  End of catalog
                </div>
              )}
            </>
          ) : (
            <div className="bg-paper dark:bg-charcoal border border-dashed border-ink/15 dark:border-white/15 rounded-2xl text-center py-16">
              <p className="font-serif italic text-base text-ink/65 dark:text-white/65">No additional content found.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default ProviderPage;
