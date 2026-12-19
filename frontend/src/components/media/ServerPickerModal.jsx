import { useEffect, useRef } from 'react';
import { PLAYER_LIST } from '../../utils/playerConfig';
import { useTheme } from '../../context/ThemeContext';
import useAccessibleDialog from '../../hooks/useAccessibleDialog';
import { useState } from 'react';

function ServerPickerModal({ onSelect, onClose }) {
  const [isVisible, setIsVisible] = useState(false);
  const [selectedId, setSelectedId] = useState(null);
  const selectTimerRef = useRef(null);
  const { isAnimeMode } = useTheme();
  const dialogRef = useAccessibleDialog(true, onClose);

  const availablePlayers = PLAYER_LIST.filter((player) => {
    const isOtakuServer = ['otaku1', 'otaku2', 'otaku3'].includes(player.id);
    if (isAnimeMode) return isOtakuServer;
    return !isOtakuServer;
  });

  useEffect(() => {
    const raf = requestAnimationFrame(() => setIsVisible(true));
    return () => {
      cancelAnimationFrame(raf);
      if (selectTimerRef.current) clearTimeout(selectTimerRef.current);
    };
  }, []);

  const handleSelect = (playerId) => {
    setSelectedId(playerId);
    if (selectTimerRef.current) clearTimeout(selectTimerRef.current);
    selectTimerRef.current = setTimeout(() => {
      onSelect(playerId);
    }, 220);
  };

  return (
    <div
      className={`fixed inset-0 z-[100] flex items-center justify-center p-4 bg-obsidian/80 backdrop-blur-sm transition-opacity duration-200 ${
        isVisible ? 'opacity-100' : 'opacity-0'
      }`}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="server-picker-title"
        tabIndex={-1}
        className="relative w-full max-w-md bg-paper dark:bg-charcoal border border-ink/15 dark:border-white/15 rounded-2xl sm:rounded-3xl p-5 sm:p-7 shadow-2xl animate-card outline-none"
      >
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Close server picker"
            className="absolute top-4 right-4 w-8 h-8 rounded-full btn-liquid-glass flex items-center justify-center cursor-pointer"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        )}

        <div className="text-center mb-5 sm:mb-6">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-terracotta/15 border border-terracotta/30 text-[#A83B24] dark:text-[#E56347] mb-3.5">
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.7} d="M5.25 14.25h13.5m-13.5 0a3 3 0 01-3-3m3 3a3 3 0 100 6h13.5a3 3 0 100-6m-16.5-3a3 3 0 013-3h13.5a3 3 0 013 3m-19.5 0a4.5 4.5 0 01.9-2.7L5.737 5.1a3.375 3.375 0 012.7-1.35h7.126c1.062 0 2.062.5 2.7 1.35l2.587 3.45a4.5 4.5 0 01.9 2.7" />
            </svg>
          </div>

          <h2 id="server-picker-title" className="font-display font-extrabold text-xl uppercase tracking-tight text-ink dark:text-paper">
            Select Streaming Server
          </h2>
          <p className="font-serif italic text-sm text-ink/65 dark:text-white/65 mt-1">
            Choose your preferred source to begin playback
          </p>
        </div>

        <div className="space-y-2.5">
          {availablePlayers.map((player) => {
            const isSelected = selectedId === player.id;

            return (
              <button
                key={player.id}
                type="button"
                onClick={() => handleSelect(player.id)}
                disabled={selectedId !== null}
                className={`w-full rounded-[24px] p-3.5 text-left transition-all duration-200 cursor-pointer ${
                  isSelected
                    ? 'btn-liquid-primary'
                    : selectedId !== null
                      ? 'btn-liquid-glass opacity-40 cursor-not-allowed'
                      : 'btn-liquid-glass'
                }`}
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 transition-colors ${
                        isSelected
                          ? 'bg-terracotta text-paper'
                          : 'bg-paper dark:bg-charcoal border border-ink/10 dark:border-white/10 text-ink/65 dark:text-white/65'
                      }`}
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 12h14M12 5l7 7-7 7" />
                      </svg>
                    </div>
                    <div className="min-w-0">
                      <h3 className={`font-display font-bold text-sm uppercase tracking-wide ${isSelected ? 'text-paper' : 'text-ink dark:text-paper'}`}>
                        {player.label}
                      </h3>
                      <p className={`font-mono text-[11px] truncate ${isSelected ? 'text-paper/85' : 'text-ink/60 dark:text-white/60'}`}>
                        {player.description}
                      </p>
                    </div>
                  </div>

                  <div
                    className={`w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 ${
                      isSelected ? 'border-paper bg-paper' : 'border-ink/25 dark:border-white/25'
                    }`}
                  >
                    {isSelected && <span className="w-2 h-2 rounded-full bg-terracotta" />}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export default ServerPickerModal;
