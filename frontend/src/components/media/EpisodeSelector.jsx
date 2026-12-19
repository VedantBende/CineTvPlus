import { useEffect, useMemo, useRef, useState } from 'react';

function LiquidDropdown({ label, value, options, onChange }) {
  const [isOpen, setIsOpen] = useState(false);
  const [openUp, setOpenUp] = useState(true);
  const containerRef = useRef(null);
  const listRef = useRef(null);
  const activeOptionRef = useRef(null);

  const selectedOption = options.find((opt) => opt.value === value) || options[0];

  useEffect(() => {
    if (!isOpen) return undefined;

    const handleOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setIsOpen(false);
      }
    };

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  useEffect(() => {
    if (isOpen && activeOptionRef.current) {
      activeOptionRef.current.scrollIntoView({ block: 'nearest' });
    }
  }, [isOpen]);

  const handleToggle = () => {
    if (!isOpen && containerRef.current) {
      const rect = containerRef.current.getBoundingClientRect();
      const spaceBelow = window.innerHeight - rect.bottom;
      const spaceAbove = rect.top;
      setOpenUp(spaceBelow < 240 && spaceAbove > spaceBelow);
    }
    setIsOpen((prev) => !prev);
  };

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={handleToggle}
        aria-label={label}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        className={`btn-liquid-glass h-9 px-3.5 rounded-full font-mono text-xs sm:text-sm font-semibold inline-flex items-center justify-between gap-2.5 min-w-[126px] sm:min-w-[144px] cursor-pointer ${
          isOpen ? '!border-terracotta/70 dark:!border-terracotta/70' : ''
        }`}
      >
        <span className="truncate">{selectedOption?.label}</span>
        <svg
          className={`w-3.5 h-3.5 text-ink/60 dark:text-white/60 shrink-0 transition-transform duration-200 ${
            isOpen ? 'rotate-180' : ''
          }`}
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </button>

      {isOpen && (
        <div
          className={`absolute left-1/2 -translate-x-1/2 z-[120] ${
            openUp ? 'bottom-full mb-2' : 'top-full mt-2'
          }`}
        >
          <div
            ref={listRef}
            role="listbox"
            aria-label={label}
            className="min-w-[144px] w-max max-w-[min(220px,calc(100vw-2rem))] max-h-60 overflow-y-auto no-scrollbar rounded-2xl p-1.5 bg-paper/95 dark:bg-charcoal/95 backdrop-blur-xl border border-ink/12 dark:border-white/15 shadow-2xl space-y-0.5 animate-card"
          >
            {options.map((opt) => {
              const isSelected = opt.value === value;
              return (
                <button
                  key={opt.value}
                  ref={isSelected ? activeOptionRef : null}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  onClick={() => {
                    onChange(opt.value);
                    setIsOpen(false);
                  }}
                  className={`w-full text-left px-3 py-2 rounded-full font-mono text-xs sm:text-sm font-semibold flex items-center justify-between gap-3 transition-colors duration-150 cursor-pointer whitespace-nowrap ${
                    isSelected
                      ? 'liquid-glass-surface text-paper dark:text-white'
                      : 'text-ink/80 dark:text-white/80 hover:bg-ink/5 dark:hover:bg-white/10 hover:text-ink dark:hover:text-paper'
                  }`}
                >
                  <span>{opt.label}</span>
                  {isSelected && (
                    <svg className="w-3.5 h-3.5 shrink-0" fill="none" stroke="currentColor" strokeWidth={2.4} viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                    </svg>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

function EpisodeSelector({ seasons, currentSeason, currentEpisode, onEpisodeChange }) {
  const validSeasons = useMemo(() => {
    if (!seasons || !Array.isArray(seasons)) return [];
    return seasons
      .filter((s) => s.season_number > 0)
      .sort((a, b) => a.season_number - b.season_number);
  }, [seasons]);

  const episodeCount = useMemo(() => {
    const season = validSeasons.find((s) => s.season_number === currentSeason);
    return season?.episode_count || 1;
  }, [validSeasons, currentSeason]);

  const seasonOptions = useMemo(
    () =>
      validSeasons.map((s) => ({
        value: s.season_number,
        label: `Season ${s.season_number}`,
      })),
    [validSeasons]
  );

  const episodeOptions = useMemo(
    () =>
      Array.from({ length: episodeCount }, (_, i) => i + 1).map((ep) => ({
        value: ep,
        label: `Episode ${ep}`,
      })),
    [episodeCount]
  );

  if (validSeasons.length === 0) return null;

  return (
    <div className="flex items-center justify-center flex-wrap gap-2.5 mt-3 px-1 animate-card">
      <LiquidDropdown
        label="Select season"
        value={currentSeason}
        options={seasonOptions}
        onChange={(newSeason) => onEpisodeChange(newSeason, 1)}
      />

      <LiquidDropdown
        label="Select episode"
        value={currentEpisode}
        options={episodeOptions}
        onChange={(newEpisode) => onEpisodeChange(currentSeason, newEpisode)}
      />
    </div>
  );
}

export default EpisodeSelector;
