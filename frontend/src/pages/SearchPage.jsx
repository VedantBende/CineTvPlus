import { useState, useEffect, useRef, useCallback } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { searchMulti } from '../utils/tmdbApi';
import { searchAnime } from '../utils/otakuApi';
import { useTheme } from '../context/ThemeContext';
import MovieCard from '../components/media/MovieCard';
import PageSkeleton, { GridCardSkeleton } from '../components/ui/PageSkeleton';
import ErrorMessage from '../components/ui/ErrorMessage';
import usePageMeta from '../hooks/usePageMeta';

function SearchPage() {
  usePageMeta('Search — CineTv+', { robots: 'noindex, nofollow' });
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const query = searchParams.get('q');
  const { isAnimeMode } = useTheme();

  const [localQuery, setLocalQuery] = useState(query || '');
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const reqIdRef = useRef(0);

  useEffect(() => {
    setLocalQuery(query || '');
  }, [query]);

  const observer = useRef();
  const lastElementRef = useCallback(
    (node) => {
      if (loading) return;
      if (observer.current) observer.current.disconnect();

      observer.current = new IntersectionObserver((entries) => {
        if (entries[0].isIntersecting && hasMore) {
          setPage((prevPage) => prevPage + 1);
        }
      });

      if (node) observer.current.observe(node);
    },
    [loading, hasMore]
  );

  const performSearch = useCallback(
    async (searchQuery, pageNum) => {
      const reqId = ++reqIdRef.current;
      try {
        setLoading(true);
        setError(null);
        const data = isAnimeMode
          ? await searchAnime(searchQuery, pageNum)
          : await searchMulti(searchQuery, pageNum);

        if (reqId !== reqIdRef.current) return;

        if (pageNum === 1) {
          setResults(data.results || []);
        } else {
          setResults((prev) => {
            const existingKeys = new Set(prev.map((r) => `${r.tmdbId}-${r.type || 'anime'}`));
            const freshResults = (data.results || []).filter(
              (r) => !existingKeys.has(`${r.tmdbId}-${r.type || 'anime'}`)
            );
            if (freshResults.length === 0) {
              setHasMore(false);
              return prev;
            }
            return [...prev, ...freshResults];
          });
        }

        setHasMore((data.page || 1) < (data.totalPages || 1));
      } catch (err) {
        if (reqId !== reqIdRef.current) return;
        console.error('Search failed:', err);
        setError(err.message || 'Search failed. Please try again.');
        if (pageNum === 1) setResults([]);
      } finally {
        if (reqId === reqIdRef.current) {
          setLoading(false);
        }
      }
    },
    [isAnimeMode]
  );

  useEffect(() => {
    setResults([]);
    setPage(1);
    setHasMore(true);
    setError(null);
    if (query && query.trim()) {
      performSearch(query, 1);
    }
  }, [query, isAnimeMode, performSearch]);

  useEffect(() => {
    if (page > 1 && query && query.trim()) {
      performSearch(query, page);
    }
  }, [page, query, performSearch]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    if (localQuery.trim()) {
      navigate(`/search?q=${encodeURIComponent(localQuery.trim())}`);
    }
  };

  return (
    <div className="min-h-screen bg-bone dark:bg-obsidian transition-colors duration-200">
      <div className="container-custom py-5 sm:py-7 lg:py-8 space-y-6 sm:space-y-8">
        {/* Editorial Search Header */}
        <div className="bg-paper dark:bg-charcoal rounded-2xl p-5 sm:p-6 border border-ink/10 dark:border-white/10 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
            <div>
              <p className="font-cursive text-2xl text-terracotta dark:text-[#E56347] leading-none mb-1">
                {isAnimeMode ? 'Anime Archive' : 'Catalog Index'}
              </p>
              <h1 className="font-display font-extrabold text-2xl sm:text-3xl uppercase tracking-tight text-ink dark:text-paper">
                {query ? 'Search Results' : 'Explore Search'}
              </h1>
              {query && (
                <div className="flex flex-wrap items-center gap-2.5 mt-2">
                  <p className="font-serif italic text-base text-ink/70 dark:text-white/70">
                    Matches for <span className="text-terracotta dark:text-[#E56347] font-semibold">"{query}"</span>
                  </p>
                  {results.length > 0 && (
                    <span className="font-mono text-[11px] uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-bone dark:bg-obsidian border border-ink/10 dark:border-white/10 text-ink/75 dark:text-white/75">
                      {results.length} {results.length === 1 ? 'Result' : 'Results'}
                    </span>
                  )}
                </div>
              )}
            </div>

            <form onSubmit={handleSearchSubmit} className="flex items-center gap-2 w-full sm:w-80">
              <input
                type="text"
                value={localQuery}
                onChange={(e) => setLocalQuery(e.target.value)}
                placeholder={isAnimeMode ? 'Search anime...' : 'Search movies or shows...'}
                aria-label={isAnimeMode ? 'Search anime' : 'Search movies or TV shows'}
                className="flex-1 min-w-0 h-10 rounded-full bg-bone dark:bg-obsidian border border-ink/15 dark:border-white/15 px-4 text-sm text-ink dark:text-paper placeholder-ink/45 dark:placeholder-white/40 focus:border-terracotta"
              />
              <button
                type="submit"
                className="h-10 px-5 rounded-full btn-liquid-primary font-display font-bold text-xs uppercase tracking-wider cursor-pointer shrink-0"
              >
                Search
              </button>
            </form>
          </div>
        </div>

        {/* Results / States */}
        {loading && page === 1 ? (
          <PageSkeleton type="grid" />
        ) : error ? (
          <ErrorMessage
            message={error}
            onRetry={() => query && performSearch(query, 1)}
          />
        ) : results.length > 0 ? (
          <>
            <div className="grid grid-cols-[repeat(auto-fill,minmax(8rem,1fr))] xs:grid-cols-[repeat(auto-fill,minmax(9rem,1fr))] sm:grid-cols-[repeat(auto-fill,minmax(11rem,1fr))] gap-2.5 sm:gap-3.5 md:gap-4">
              {results.map((item) => (
                <MovieCard
                  key={`${item.tmdbId}-${item.type || 'anime'}`}
                  title={item.title}
                  poster={item.url}
                  rating={item.rating}
                  year={item.year}
                  mediaId={item.mediaId}
                  tmdbId={item.tmdbId}
                  type={isAnimeMode ? 'anime' : item.type}
                  format={item.format}
                />
              ))}
              {loading && (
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
              <div ref={lastElementRef} className="w-full h-10 mt-4" />
            ) : (
              <div className="w-full text-center font-mono text-xs uppercase tracking-wider text-ink/45 dark:text-white/45 py-8">
                End of results
              </div>
            )}
          </>
        ) : query ? (
          <div className="bg-paper dark:bg-charcoal border border-dashed border-ink/15 dark:border-white/15 rounded-2xl text-center py-16 px-4 animate-card">
            <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-bone dark:bg-obsidian border border-ink/10 dark:border-white/10 flex items-center justify-center">
              <svg className="w-8 h-8 text-ink/40 dark:text-white/40" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.6} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
            </div>
            <h2 className="font-display font-bold text-xl uppercase text-ink dark:text-paper mb-1.5">No Results Found</h2>
            <p className="font-serif italic text-base text-ink/65 dark:text-white/65">
              Try searching with different keywords or switch between CineTv+ and AniTv+ mode.
            </p>
          </div>
        ) : (
          <div className="bg-paper dark:bg-charcoal border border-dashed border-ink/15 dark:border-white/15 rounded-2xl text-center py-16 px-4 animate-card">
            <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-bone dark:bg-obsidian border border-ink/10 dark:border-white/10 flex items-center justify-center">
              <svg className="w-8 h-8 text-terracotta" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.6} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
            </div>
            <h2 className="font-display font-bold text-xl uppercase text-ink dark:text-paper mb-1.5">Start Searching</h2>
            <p className="font-serif italic text-base text-ink/65 dark:text-white/65">
              Enter a movie, TV series, or anime title above.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

export default SearchPage;
