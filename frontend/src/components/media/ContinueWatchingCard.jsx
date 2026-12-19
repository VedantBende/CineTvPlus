import { useState } from 'react';

function ContinueWatchingCard({ title, poster, backdrop, season, episode, mediaId, type = 'movie', onRemove, onClick }) {
  const [imageError, setImageError] = useState(false);

  const subtitle =
    (type === 'tv' || type === 'anime') && season && episode
      ? `S${season} · E${episode}`
      : 'Resume Movie';

  return (
    <div className="p-0.5">
      <div className="group relative aspect-video rounded-[24px] sm:rounded-[28px] overflow-hidden bg-bone dark:bg-charcoalLight border border-ink/10 dark:border-white/10 hover:border-terracotta/75 transition-all duration-200 animate-card">
        <button
          type="button"
          onClick={() => onClick?.()}
          aria-label={`Resume ${title} (${subtitle})`}
          className="relative w-full h-full block text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-terracotta"
        >
          {!imageError && (backdrop || poster) ? (
            <img
              src={backdrop || poster}
              alt={title}
              className={`w-full h-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.03] ${
                backdrop ? 'object-center' : 'object-[center_25%]'
              }`}
              onError={() => setImageError(true)}
              loading="lazy"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center">
              <svg className="w-10 h-10 text-ink/25 dark:text-white/25" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M7 4v16M17 4v16M3 8h4m10 0h4M3 12h18M3 16h4m10 0h4M4 20h16a1 1 0 001-1V5a1 1 0 00-1-1H4a1 1 0 00-1 1v14a1 1 0 001 1z" />
              </svg>
            </div>
          )}

          <div className="absolute inset-0 bg-gradient-to-t from-obsidian/90 via-obsidian/25 to-obsidian/20 pointer-events-none" />

          <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-200 pointer-events-none z-10">
            <div className="btn-liquid-primary rounded-full w-10 h-10 sm:w-11 sm:h-11 flex items-center justify-center">
              <svg className="w-5 h-5 ml-0.5" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                <path d="M8 5v14l11-7z" />
              </svg>
            </div>
          </div>

          <div className="absolute inset-x-0 bottom-0 z-10 px-3.5 pb-2.5 sm:px-4 sm:pb-3 pointer-events-none">
            <h3 className="font-sans font-semibold text-xs sm:text-sm text-paper truncate drop-shadow-sm">
              {title}
            </h3>
            <div className="flex items-center justify-between gap-2 mt-1">
              <span className="inline-block font-mono text-[10px] uppercase tracking-wider px-2 py-0.5 rounded-full bg-terracotta text-paper font-semibold truncate">
                {subtitle}
              </span>
            </div>
          </div>
        </button>

        {/* Sibling remove button (visible on all touchscreens >=640px) */}
        <button
          type="button"
          onClick={() => onRemove?.(mediaId)}
          className="absolute top-2.5 right-2.5 sm:top-3 sm:right-3 z-20 btn-liquid-overlay hover:!bg-terracotta rounded-full p-1.5 opacity-95 [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-hover:opacity-100 focus-visible:opacity-100 cursor-pointer"
          title="Remove from continue watching"
          aria-label={`Remove ${title} from continue watching`}
        >
          <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      </div>
    </div>
  );
}

export default ContinueWatchingCard;
