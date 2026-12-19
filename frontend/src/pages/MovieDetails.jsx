import { useEffect, useState, useRef, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { fetchMovieDetails } from '../utils/tmdbApi';
import { formatRating } from '../utils/formatters';
import MovieCard from '../components/media/MovieCard';
import PageSkeleton from '../components/ui/PageSkeleton';
import ErrorMessage from '../components/ui/ErrorMessage';
import axios from 'axios';
import { useTheme } from '../context/ThemeContext';
import { useAuth, useUser } from '@clerk/clerk-react';

const API_URL = import.meta.env.VITE_API_URL;
const TMDB_IMAGE_BASE = import.meta.env.VITE_TMDB_CAST_IMAGE_BASE_URL || 'https://image.tmdb.org/t/p/w185';

function MovieDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { getToken } = useAuth();
  const { isSignedIn } = useUser();
  
  const { isAnimeMode } = useTheme();
  
  const [movie, setMovie] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [isInWatchlist, setIsInWatchlist] = useState(false);
  const [watchlistLoading, setWatchlistLoading] = useState(false);
  const [toast, setToast] = useState(null);
  const loaderTimerRef = useRef(null);



  const toastTimerRef = useRef(null);

  const showToast = (message, type = 'error') => {
    setToast({ message, type });
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToast(null), 3000);
  };

  useEffect(() => {
    const loaderTimer = loaderTimerRef.current;
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
      if (loaderTimer) clearTimeout(loaderTimer);
    };
  }, []);



  useEffect(() => {
    window.scrollTo(0, 0);
    loadMovieDetails();
  }, [id]);



  useEffect(() => {
    if (isSignedIn && id) {
      checkWatchlist();
    }
  }, [isSignedIn, id]);



  const loadMovieDetails = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const movieData = await fetchMovieDetails(id);
      if (!movieData) {
        throw new Error('Movie not found');
      }
      setMovie(movieData);
    } catch (err) {
      setError(err.message);
    } finally {
      clearTimeout(loaderTimerRef.current);
      setLoading(false);
    }
  }, [id]);



  const checkWatchlist = async () => {
    try {
      const token = await getToken();
      const response = await axios.get(`${API_URL}/favorites/check/${id}?anime=${isAnimeMode}`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      setIsInWatchlist(response.data.isFavorite);
    } catch (error) {
      console.error('Failed to check watchlist:', error);
    }
  };



  const toggleWatchlist = async () => {
    if (!isSignedIn) {
      navigate('/login');
      return;
    }



    setWatchlistLoading(true);
    
    try {
      const token = await getToken();
      
      if (!token) {
        showToast('Authentication failed. Please sign in again.');
        navigate('/login');
        return;
      }



      const config = {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      };



      if (isInWatchlist) {
        await axios.delete(`${API_URL}/favorites/remove/${id}?anime=${isAnimeMode}`, config);
        setIsInWatchlist(false);
      } else {
        await axios.post(`${API_URL}/favorites/add`, {
          mediaId: id,
          title: movie.title,
          posterPath: movie.url,
          rating: movie.rating,
          year: movie.year,
          mediaType: 'movie',
          isAnime: isAnimeMode
        }, config);
        setIsInWatchlist(true);
      }
    } catch (error) {
      console.error('Watchlist error:', error);
      const errorMsg = error.response?.data?.error || 'Failed to update My List. Please try again.';
      showToast(errorMsg);
    } finally {
      setWatchlistLoading(false);
    }
  };



  const handleWatch = () => {
    navigate(`/watch?id=${id}&type=movie`);
  };



  if (loading) {
    return <PageSkeleton type="details" />;
  }



  if (error || !movie) {
    return (
      <div className="min-h-screen bg-bone dark:bg-obsidian transition-colors duration-200">
        <ErrorMessage message={error || 'Movie not found'} onRetry={loadMovieDetails} />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-bone dark:bg-obsidian transition-colors duration-200">
      {toast && (
        <div className={`fixed top-4 right-4 left-4 sm:left-auto z-50 sm:max-w-xs px-4 py-3 rounded-xl shadow-2xl border text-xs font-mono font-semibold flex items-center gap-2.5 ${
          toast.type === 'error'
            ? 'bg-ink dark:bg-paper text-paper dark:text-ink border-terracotta/50'
            : 'bg-ink dark:bg-paper text-paper dark:text-ink border-sage/50'
        }`}>
          <span className={`w-2 h-2 rounded-full shrink-0 ${toast.type === 'error' ? 'bg-terracotta' : 'bg-emerald-400'}`} />
          <span>{toast.message}</span>
        </div>
      )}

      {/* Full-Bleed Editorial Hero Backdrop */}
      <div className="-mt-14 sm:-mt-16 md:-mt-[72px] bg-bone dark:bg-obsidian transition-colors duration-200">
        <section className="relative w-full h-[60vh] sm:h-[65vh] md:h-[70vh] lg:h-[80vh] min-h-[420px] overflow-hidden bg-obsidian text-paper editorial-grid flex items-end">
          <div className="absolute inset-0 bg-gradient-to-r from-obsidian/95 via-obsidian/70 to-obsidian/20 z-10" />
          <div className="absolute bottom-0 left-0 right-0 h-32 sm:h-40 bg-gradient-to-t from-obsidian via-obsidian/80 to-transparent z-10" />

          {movie.backdrop && (
            <img
              src={movie.backdrop}
              alt={movie.title}
              className="absolute inset-0 w-full h-full object-cover object-top sm:object-center opacity-80"
            />
          )}

          <div className="absolute inset-0 editorial-grid opacity-30 pointer-events-none z-10" />

          <div className="relative z-20 w-full pb-6 sm:pb-8 lg:pb-10 pt-20 sm:pt-24">
            <div className="container-custom">
            <p className="font-cursive text-xl sm:text-2xl text-amber-200/90 leading-none mb-1.5">
              Cinema Feature
            </p>
            <h1 className="font-display font-extrabold text-2xl sm:text-4xl lg:text-5xl uppercase tracking-tight text-paper mb-3 leading-tight">
              {movie.title}{' '}
              {movie.year && (
                <span className="font-mono text-lg sm:text-2xl text-paper/65 font-semibold">({movie.year})</span>
              )}
            </h1>

            <div className="flex flex-wrap items-center gap-2 mb-5">
              {movie.rating && (
                <span className="inline-flex items-center gap-1 bg-terracotta text-paper px-2.5 py-1 rounded-full font-mono text-xs font-bold">
                  ★ {formatRating(movie.rating)}
                </span>
              )}
              {movie.runtime && (
                <span className="font-mono text-xs text-paper/90 bg-white/10 border border-white/15 px-3 py-1 rounded-full backdrop-blur-sm">
                  {movie.runtime} min
                </span>
              )}
              <span className="font-mono text-xs text-paper/90 bg-white/10 border border-white/15 px-3 py-1 rounded-full backdrop-blur-sm">
                Movie
              </span>
              {movie.genres && movie.genres.length > 0 && (
                <span className="font-mono text-xs text-paper/90 bg-white/10 border border-white/15 px-3 py-1 rounded-full backdrop-blur-sm line-clamp-1">
                  {movie.genres.slice(0, 3).map(g => g.name).join(' · ')}
                </span>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
              <button
                type="button"
                onClick={handleWatch}
                className="h-10 sm:h-11 btn-liquid-primary font-display font-bold text-xs sm:text-sm uppercase tracking-wider px-5 sm:px-6 rounded-full flex items-center gap-2 cursor-pointer"
              >
                <svg className="w-4 h-4 sm:w-5 sm:h-5" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M8 5v14l11-7z" />
                </svg>
                <span>Play Now</span>
              </button>

              {isSignedIn && (
                <button
                  type="button"
                  onClick={toggleWatchlist}
                  disabled={watchlistLoading}
                  className={`h-10 sm:h-11 px-4 sm:px-6 rounded-full font-mono text-xs sm:text-sm font-semibold flex items-center gap-2 disabled:opacity-50 cursor-pointer ${
                    isInWatchlist
                      ? 'btn-liquid-sage'
                      : 'btn-liquid-overlay'
                  }`}
                >
                  <svg className="w-4 h-4" fill={isInWatchlist ? 'currentColor' : 'none'} stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.5L5 21V5z" />
                  </svg>
                  <span className="hidden xs:inline">{isInWatchlist ? 'In My List' : 'Add to My List'}</span>
                  <span className="xs:hidden">{isInWatchlist ? 'Saved' : 'Save'}</span>
                </button>
              )}

              {movie.trailer && (
                <a
                  href={`https://www.youtube.com/watch?v=${movie.trailer}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="h-10 sm:h-11 btn-liquid-overlay px-4 sm:px-6 rounded-full font-mono text-xs sm:text-sm font-semibold flex items-center gap-2"
                >
                  <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M10 15l5.19-3L10 9v6m11.56-7.83c.13.47.22 1.1.28 1.9.07.8.1 1.49.1 2.09L22 12c0 2.19-.16 3.8-.44 4.83-.25.9-.83 1.48-1.73 1.73-.47.13-1.33.22-2.65.28-1.3.07-2.49.1-3.59.1L12 19c-4.19 0-6.8-.16-7.83-.44-.9-.25-1.48-.83-1.73-1.73-.13-.47-.22-1.1-.28-1.9-.07-.8-.1-1.49-.1-2.09L2 12c0-2.19.16-3.8.44-4.83.25-.9.83-1.48 1.73-1.73.47-.13 1.33-.22 2.65-.28 1.3-.07 2.49-.1 3.59-.1L12 5c4.19 0 6.8.16 7.83.44.9.25 1.48.83 1.73 1.73z" />
                  </svg>
                  <span>Trailer</span>
                </a>
              )}
            </div>
            </div>
          </div>
        </section>
      </div>

      <div className="container-custom py-6 sm:py-8 lg:py-10 space-y-6 sm:space-y-8">
        {/* Details Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 lg:gap-8">
          {/* Main Column */}
          <div className="lg:col-span-2 order-2 lg:order-1 space-y-6">
            {/* Overview */}
            <div className="bg-paper dark:bg-charcoal rounded-2xl p-5 sm:p-6 border border-ink/10 dark:border-white/10">
              <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-terracotta dark:text-[#E56347] font-bold mb-1">
                Editorial Synopsis
              </p>
              <h2 className="font-display font-bold text-lg sm:text-xl uppercase text-ink dark:text-paper mb-3">
                Overview
              </h2>
              <p className="font-serif italic text-base sm:text-lg text-ink/80 dark:text-white/80 leading-relaxed pl-3 border-l-2 border-terracotta">
                {movie.overview || 'No overview available.'}
              </p>
            </div>

            {/* Cast */}
            {movie.cast && movie.cast.length > 0 && (
              <div className="bg-paper dark:bg-charcoal rounded-2xl p-5 sm:p-6 border border-ink/10 dark:border-white/10">
                <h3 className="font-display font-bold text-base sm:text-lg uppercase text-ink dark:text-paper mb-4">
                  Cast
                </h3>
                <div className="grid grid-cols-4 xs:grid-cols-5 sm:grid-cols-6 md:grid-cols-7 lg:grid-cols-8 gap-2.5 sm:gap-3">
                  {movie.cast.map((member, index) => (
                    <div key={index} className="flex flex-col items-center text-center group">
                      <div className="w-full aspect-square rounded-xl sm:rounded-2xl overflow-hidden bg-bone dark:bg-charcoalLight border border-ink/10 dark:border-white/10 group-hover:border-terracotta mb-1.5 transition-colors">
                        {member.profile_path ? (
                          <img
                            src={member.profile_path.startsWith('http') ? member.profile_path : `${TMDB_IMAGE_BASE}${member.profile_path}`}
                            alt={member.name}
                            className="w-full h-full object-cover"
                            loading="lazy"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center">
                            <svg className="w-7 h-7 text-ink/25 dark:text-white/25" fill="currentColor" viewBox="0 0 20 20">
                              <path fillRule="evenodd" d="M10 9a3 3 0 100-6 3 3 0 000 6zm-7 9a7 7 0 1114 0H3z" clipRule="evenodd" />
                            </svg>
                          </div>
                        )}
                      </div>
                      <p className="font-sans text-[11px] sm:text-xs leading-tight font-medium text-ink/80 dark:text-white/80 line-clamp-2">
                        {member.name}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Director */}
            {movie.director && (
              <div className="bg-paper dark:bg-charcoal rounded-2xl p-5 sm:p-6 border border-ink/10 dark:border-white/10">
                <h3 className="font-display font-bold text-base sm:text-lg uppercase text-ink dark:text-paper mb-3">
                  Director
                </h3>
                <div className="flex items-center gap-4">
                  <div className="w-16 h-16 rounded-2xl overflow-hidden bg-bone dark:bg-charcoalLight border border-ink/10 dark:border-white/10 shrink-0">
                    {movie.director.profile_path ? (
                      <img
                        src={movie.director.profile_path.startsWith('http') ? movie.director.profile_path : `${TMDB_IMAGE_BASE}${movie.director.profile_path}`}
                        alt={movie.director.name}
                        className="w-full h-full object-cover"
                        loading="lazy"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center">
                        <svg className="w-8 h-8 text-ink/25 dark:text-white/25" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M10 9a3 3 0 100-6 3 3 0 000 6zm-7 9a7 7 0 1114 0H3z" clipRule="evenodd" />
                        </svg>
                      </div>
                    )}
                  </div>
                  <div>
                    <p className="font-mono text-[10px] uppercase tracking-wider text-ink/50 dark:text-white/50">Directed By</p>
                    <p className="font-sans font-semibold text-base text-ink dark:text-paper">{movie.director.name}</p>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Sidebar Column */}
          <div className="order-1 lg:order-2 space-y-5">
            {movie.url && (
              <div className="rounded-2xl overflow-hidden border border-ink/10 dark:border-white/10 bg-paper dark:bg-charcoal max-w-xs mx-auto lg:max-w-full">
                <img
                  src={movie.url}
                  alt={movie.title}
                  className="w-full h-auto object-cover"
                />
              </div>
            )}

            <div className="bg-paper dark:bg-charcoal rounded-2xl p-5 border border-ink/10 dark:border-white/10">
              <h3 className="font-display font-bold text-sm uppercase tracking-wider text-ink dark:text-paper mb-3 flex items-center gap-2">
                <span className="w-1.5 h-4 bg-terracotta rounded-full" />
                Technical Details
              </h3>
              <div className="flex flex-col divide-y divide-ink/8 dark:divide-white/8 font-mono text-xs">
                {movie.year && (
                  <div className="py-3 flex items-center justify-between">
                    <span className="text-ink/55 dark:text-white/55 uppercase">Release Year</span>
                    <span className="text-ink dark:text-paper font-bold">{movie.year}</span>
                  </div>
                )}
                {movie.runtime && (
                  <div className="py-3 flex items-center justify-between">
                    <span className="text-ink/55 dark:text-white/55 uppercase">Runtime</span>
                    <span className="text-ink dark:text-paper font-bold">{movie.runtime} min</span>
                  </div>
                )}
                {movie.rating && (
                  <div className="py-3 flex items-center justify-between">
                    <span className="text-ink/55 dark:text-white/55 uppercase">Rating</span>
                    <span className="text-terracotta dark:text-[#E56347] font-bold">{movie.rating} / 10</span>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}



export default MovieDetails;
