import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useTheme } from '../../context/ThemeContext';

function MovieCard({ title, poster, rating, year, mediaId, tmdbId, type = 'movie', format, onRemove, navState }) {
  const [imageError, setImageError] = useState(false);
  const { isAnimeMode } = useTheme();

  const id = tmdbId || mediaId;
  const route = type === 'movie' && !isAnimeMode ? `/movie/${id}` : `/tv/${id}`;
  const linkState = { ...navState, isAnimeMovie: isAnimeMode && format === 'MOVIE' };

  const displayType =
    type === 'anime'
      ? format
        ? format === 'MOVIE'
          ? 'Movie'
          : format === 'TV'
            ? 'TV Show'
            : format.replace('_', ' ')
        : 'Anime'
      : type === 'tv'
        ? 'TV Show'
        : 'Movie';

  return (
    <div className="p-0.5">
      <article className="group relative rounded-2xl overflow-hidden bg-paper dark:bg-charcoal border border-ink/10 dark:border-white/10 hover:border-terracotta/75 dark:hover:border-terracotta/75 transition-all duration-200 animate-card">
        <Link
          to={route}
          state={linkState}
          aria-label={`View details for ${title}`}
          className="block focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-terracotta rounded-2xl"
        >
          {/* Poster Image */}
          <div className="relative aspect-[2/3] bg-bone dark:bg-charcoalLight overflow-hidden">
            {!imageError && poster ? (
              <img
                src={poster}
                alt={title}
                className="w-full h-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.03]"
                onError={() => setImageError(true)}
                loading="lazy"
              />
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center p-3 text-center bg-bone dark:bg-charcoalLight">
                <svg
                  className="w-10 h-10 text-ink/25 dark:text-white/25 mb-2"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={1.6}
                    d="M7 4v16M17 4v16M3 8h4m10 0h4M3 12h18M3 16h4m10 0h4M4 20h16a1 1 0 001-1V5a1 1 0 00-1-1H4a1 1 0 00-1 1v14a1 1 0 001 1z"
                  />
                </svg>
                <span className="font-mono text-[10px] text-ink/55 dark:text-white/55 line-clamp-2">
                  {title}
                </span>
              </div>
            )}

            {/* Rating Badge */}
            {rating && rating !== 'N/A' && (
              <div
                className={`absolute top-2 right-2 z-10 flex items-center gap-1 bg-ink/85 dark:bg-obsidian/85 border border-white/15 backdrop-blur-sm px-2 py-0.5 rounded-full font-mono text-[10px] font-bold text-paper transition-opacity duration-200 ${
                  onRemove ? '[@media(hover:hover)]:group-hover:opacity-0' : ''
                }`}
              >
                <svg className="w-2.5 h-2.5 text-[#E56347]" fill="currentColor" viewBox="0 0 20 20" aria-hidden="true">
                  <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                </svg>
                <span>{rating}</span>
              </div>
            )}

            {/* Centered Hover Play Action */}
            <div className="absolute inset-0 bg-obsidian/35 opacity-0 group-hover:opacity-100 transition-opacity duration-200 flex items-center justify-center pointer-events-none">
              <span className="w-10 h-10 rounded-full btn-liquid-primary flex items-center justify-center transform scale-95 group-hover:scale-100">
                <svg className="w-4 h-4 ml-0.5" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M8 5v14l11-7z" />
                </svg>
              </span>
            </div>
          </div>

          {/* Card Metadata */}
          <div className="p-2.5 sm:p-3 space-y-1">
            <h3 className="font-sans font-semibold text-xs sm:text-sm text-ink dark:text-paper truncate">
              {title}
            </h3>
            <div className="flex items-center justify-between gap-2 font-mono text-[10px] uppercase tracking-wider text-ink/60 dark:text-white/60">
              <span>{displayType}</span>
              {year && <span>{year}</span>}
            </div>
          </div>
        </Link>

        {/* Remove button placed as sibling (valid HTML, visible on all touchscreens) */}
        {onRemove && (
          <button
            type="button"
            onClick={() => onRemove(id)}
            className="absolute top-2 right-2 z-20 btn-liquid-overlay hover:!bg-terracotta rounded-full p-1.5 opacity-95 [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-hover:opacity-100 focus-visible:opacity-100 cursor-pointer"
            aria-label={`Remove ${title} from list`}
          >
            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        )}
      </article>
    </div>
  );
}

export default MovieCard;
