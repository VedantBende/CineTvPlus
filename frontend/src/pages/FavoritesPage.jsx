import { useEffect, useState, useCallback } from 'react';
import { useAuth, useUser } from '@clerk/clerk-react';
import { useNavigate } from 'react-router-dom';
import MovieCard from '../components/media/MovieCard';
import ErrorMessage from '../components/ui/ErrorMessage';
import { apiClient } from '../utils/api';
import { useTheme } from '../context/ThemeContext';
import { LiquidGlassPill } from '../components/ui/LiquidTabs';
import useLiquidPill from '../hooks/useLiquidPill';
import usePageMeta from '../hooks/usePageMeta';

function FavoritesPage() {
  usePageMeta('My List - CineTv+', { robots: 'noindex, nofollow' });
  const { getToken } = useAuth();
  const { isSignedIn } = useUser();
  const navigate = useNavigate();
  const { isAnimeMode } = useTheme();

  const [watchlist, setWatchlist] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [activeFilter, setActiveFilter] = useState('all');
  const { containerRef: filterTrackRef, setItemRef: setFilterRef, pillState: filterPill } = useLiquidPill(
    activeFilter,
    [loading, watchlist.length]
  );

  const loadWatchlist = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const token = await getToken();
      const response = await apiClient.get(`/favorites?anime=${isAnimeMode}`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      setWatchlist(response.data.favorites || []);
    } catch (err) {
      console.error('Error loading watchlist:', err);
      setError(err.response?.data?.error || 'Unable to load your list. Please try again.');
    } finally {
      setLoading(false);
    }
  }, [getToken, isAnimeMode]);

  useEffect(() => {
    if (!isSignedIn) {
      navigate('/login');
      return;
    }
    loadWatchlist();
  }, [isSignedIn, navigate, loadWatchlist]);

  const handleRemoveFavorite = async (mediaId) => {
    try {
      setWatchlist((prev) => prev.filter((item) => item.mediaId !== mediaId));

      const token = await getToken();
      await apiClient.delete(`/favorites/remove/${encodeURIComponent(mediaId)}?anime=${isAnimeMode}`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
    } catch (err) {
      console.error('Error removing favorite:', err);
      loadWatchlist();
    }
  };

  const filters = [
    { key: 'all', label: 'All' },
    { key: 'movie', label: 'Movies' },
    { key: 'tv', label: 'TV Shows' },
  ];

  const filteredWatchlist =
    activeFilter === 'all'
      ? watchlist
      : watchlist.filter((item) => (item.mediaType || item.type) === activeFilter);

  if (error) {
    return (
      <div className="min-h-screen bg-bone dark:bg-obsidian transition-colors duration-200">
        <ErrorMessage message={error} onRetry={loadWatchlist} />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-bone dark:bg-obsidian transition-colors duration-200">
      <div className="container-custom py-5 sm:py-7 lg:py-8 space-y-6 sm:space-y-8">
        {/* Editorial Header & Filter Row */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <p className="font-cursive text-2xl text-terracotta dark:text-[#E56347] leading-none mb-1">
              Personal Archive
            </p>
            <div className="flex items-center gap-3">
              <h1 className="font-display font-extrabold text-2xl sm:text-3xl uppercase tracking-tight text-ink dark:text-paper">
                My List
              </h1>
              {!loading && (
                <span className="font-mono text-xs px-2.5 py-0.5 rounded-full bg-paper dark:bg-charcoal border border-ink/10 dark:border-white/10 text-ink/70 dark:text-white/70">
                  {watchlist.length} {watchlist.length === 1 ? 'item' : 'items'}
                </span>
              )}
            </div>
          </div>

          {/* Segmented Filter Tabs */}
          <div
            ref={filterTrackRef}
            className="flex gap-1 p-1 rounded-full liquid-glass-track overflow-x-auto no-scrollbar w-full sm:w-auto"
          >
            <LiquidGlassPill pillState={filterPill} className="rounded-full" />
            {filters.map((filter) => {
              const count =
                filter.key === 'all'
                  ? watchlist.length
                  : watchlist.filter((i) => (i.mediaType || i.type) === filter.key).length;

              return (
                <button
                  key={filter.key}
                  ref={setFilterRef(filter.key)}
                  type="button"
                  onClick={() => setActiveFilter(filter.key)}
                  className={`relative z-10 flex-1 sm:flex-initial h-8 px-3.5 rounded-full font-mono text-xs font-semibold transition-colors duration-200 whitespace-nowrap cursor-pointer ${
                    activeFilter === filter.key
                      ? 'text-paper dark:text-white'
                      : 'text-ink/65 dark:text-white/65 hover:text-ink dark:hover:text-white'
                  }`}
                >
                  {filter.label}
                  {!loading && filter.key !== 'all' && (
                    <span className="ml-1 opacity-70">({count})</span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Loading State, Empty State, or Grid */}
        {loading ? (
          <div className="bg-paper/60 dark:bg-charcoal/60 border border-ink/10 dark:border-white/10 rounded-2xl sm:rounded-3xl py-16 sm:py-20 px-4 flex flex-col items-center justify-center gap-3 animate-fade-in">
            <div className="w-7 h-7 border-2 border-ink/15 dark:border-white/15 border-t-terracotta rounded-full animate-spin" />
            <p className="font-mono text-xs uppercase tracking-wider text-ink/55 dark:text-white/55">
              Loading your list...
            </p>
          </div>
        ) : filteredWatchlist.length === 0 ? (
          <div className="bg-paper dark:bg-charcoal border border-dashed border-ink/15 dark:border-white/15 rounded-2xl sm:rounded-3xl text-center py-14 sm:py-20 px-4 animate-card">
            <p className="font-cursive text-3xl text-terracotta leading-none mb-2">Blank Shelf</p>
            <h2 className="font-display font-bold text-xl uppercase text-ink dark:text-paper mb-2">
              {activeFilter === 'all'
                ? 'Your list is empty'
                : `No ${activeFilter === 'movie' ? 'movies' : 'TV shows'} saved`}
            </h2>
            <p className="font-serif italic text-base text-ink/65 dark:text-white/65 mb-6 max-w-md mx-auto">
              Bookmark films and series across {isAnimeMode ? 'AniTv+' : 'CineTv+'} to build your personal watchlist.
            </p>
            <div className="flex flex-wrap justify-center gap-2.5">
              <button
                type="button"
                onClick={() => navigate('/')}
                className="btn-liquid-primary px-6 py-2.5 rounded-full font-display font-bold text-xs uppercase tracking-wider cursor-pointer"
              >
                Browse Catalog
              </button>
              <button
                type="button"
                onClick={() => navigate('/movies')}
                className="btn-liquid-glass px-4 py-2.5 rounded-full font-mono text-xs font-semibold cursor-pointer"
              >
                Movies
              </button>
              <button
                type="button"
                onClick={() => navigate('/tv')}
                className="btn-liquid-glass px-4 py-2.5 rounded-full font-mono text-xs font-semibold cursor-pointer"
              >
                TV Shows
              </button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-[repeat(auto-fill,minmax(8rem,1fr))] xs:grid-cols-[repeat(auto-fill,minmax(9rem,1fr))] sm:grid-cols-[repeat(auto-fill,minmax(11rem,1fr))] gap-2.5 sm:gap-3.5 md:gap-4">
            {filteredWatchlist.map((item) => (
              <MovieCard
                key={item.mediaId}
                title={item.title}
                poster={item.posterPath || item.poster}
                rating={item.rating}
                year={item.year}
                mediaId={item.mediaId}
                tmdbId={item.mediaId}
                type={item.mediaType || item.type}
                onRemove={handleRemoveFavorite}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default FavoritesPage;
