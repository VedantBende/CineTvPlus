import { useTheme } from '../../context/ThemeContext';

const AnimeToggle = ({ variant = 'pill' }) => {
  const { isAnimeMode, toggleAnimeMode } = useTheme();

  if (variant === 'sidebar') {
    return (
      <button
        type="button"
        onClick={toggleAnimeMode}
        className={`w-full py-2.5 px-3.5 rounded-full flex items-center justify-between text-xs font-mono font-semibold cursor-pointer ${
          isAnimeMode ? 'btn-liquid-primary' : 'btn-liquid-glass'
        }`}
        aria-label="Toggle Anime Mode"
        title={isAnimeMode ? 'Switch to CineTv+' : 'Switch to AniTv+'}
      >
        <span className="flex items-center gap-2">
          <span className={`w-2 h-2 rounded-full ${isAnimeMode ? 'bg-terracotta animate-pulse' : 'bg-sage'}`} />
          <span>{isAnimeMode ? 'AniTv+ Active' : 'Switch to AniTv+'}</span>
        </span>
        <span className="text-[10px] uppercase tracking-wider opacity-75">
          {isAnimeMode ? 'CINE ↗' : 'ANIME ↗'}
        </span>
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={toggleAnimeMode}
      className={`h-8 sm:h-9 px-2.5 sm:px-3.5 rounded-full text-[11px] sm:text-xs font-mono font-bold flex items-center gap-1 sm:gap-1.5 cursor-pointer whitespace-nowrap ${
        isAnimeMode ? 'btn-liquid-primary' : 'btn-liquid-glass'
      }`}
      aria-label="Toggle Anime Mode"
      title={isAnimeMode ? 'Disable AniTv+' : 'Enable AniTv+'}
    >
      <span>AniTv+</span>
      <svg
        className={`w-3.5 h-3.5 transition-transform duration-200 ${isAnimeMode ? 'rotate-180' : ''}`}
        fill="none"
        stroke="currentColor"
        strokeWidth={2.2}
        viewBox="0 0 24 24"
      >
        <path strokeLinecap="round" strokeLinejoin="round" d="M13 10V3L4 14h7v7l9-11h-7z" />
      </svg>
    </button>
  );
};

export default AnimeToggle;
