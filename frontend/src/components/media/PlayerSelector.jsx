import { PLAYER_LIST } from '../../utils/playerConfig';
import { useTheme } from '../../context/ThemeContext';
import { LiquidGlassPill } from '../ui/LiquidTabs';
import useLiquidPill from '../../hooks/useLiquidPill';

function PlayerSelector({ selectedPlayer, onSelect, animate = false }) {
  const { isAnimeMode } = useTheme();

  const availablePlayers = PLAYER_LIST.filter((player) => {
    const isOtakuServer = ['otaku1', 'otaku2', 'otaku3'].includes(player.id);
    if (isAnimeMode) return isOtakuServer;
    return !isOtakuServer;
  });

  const { containerRef, setItemRef, pillState } = useLiquidPill(selectedPlayer, [
    isAnimeMode,
    availablePlayers.length,
  ]);

  const mobileRowOne = availablePlayers.slice(0, 3);
  const mobileRowTwo = availablePlayers.slice(3);

  const renderMobileButton = (player) => {
    const isActive = selectedPlayer === player.id;
    return (
      <button
        key={player.id}
        type="button"
        onClick={() => onSelect(player.id)}
        className={`h-8 px-2 min-[360px]:px-2.5 xs:px-3.5 rounded-full font-mono text-[9.5px] min-[360px]:text-[10.5px] xs:text-xs font-semibold cursor-pointer inline-flex items-center justify-center gap-1 xs:gap-1.5 whitespace-nowrap shrink-0 ${
          isActive
            ? 'btn-liquid-primary'
            : 'btn-liquid-glass text-ink/80 dark:text-white/80'
        }`}
        title={`Switch to ${player.label}`}
        aria-label={`Switch to ${player.label}`}
        aria-pressed={isActive}
      >
        {isActive && (
          <span className="inline-block w-1.5 h-1.5 bg-emerald-300 rounded-full shrink-0" />
        )}
        <span>{player.label}</span>
      </button>
    );
  };

  return (
    <div
      className={`w-full flex flex-col sm:flex-row items-center justify-center gap-2 sm:gap-2.5 sm:mt-1 ${
        animate ? 'animate-card' : ''
      }`}
    >
      <span className="font-mono text-[10px] uppercase tracking-widest text-ink/50 dark:text-white/50 hidden md:inline shrink-0">
        Server
      </span>

      {/* Mobile: Separate Centered Pill Buttons (3 on row 1, 2 on row 2) */}
      <div className="sm:hidden flex flex-col items-center gap-2 w-full">
        <div className="flex items-center justify-center gap-1 min-[360px]:gap-1.5 xs:gap-2 w-full">
          {mobileRowOne.map(renderMobileButton)}
        </div>
        {mobileRowTwo.length > 0 && (
          <div className="flex items-center justify-center gap-1 min-[360px]:gap-1.5 xs:gap-2 w-full">
            {mobileRowTwo.map(renderMobileButton)}
          </div>
        )}
      </div>

      {/* Tablet / Desktop: Centered Liquid Glass Segmented Track */}
      <div
        ref={containerRef}
        className="hidden sm:inline-flex items-center justify-center gap-1 p-1 rounded-full liquid-glass-track"
      >
        <LiquidGlassPill pillState={pillState} className="rounded-full" />
        {availablePlayers.map((player) => {
          const isActive = selectedPlayer === player.id;

          return (
            <button
              key={player.id}
              ref={setItemRef(player.id)}
              type="button"
              onClick={() => onSelect(player.id)}
              className={`relative z-10 h-8 px-3.5 lg:px-4 rounded-full font-mono text-xs font-semibold transition-colors duration-200 cursor-pointer flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
                isActive
                  ? 'text-paper dark:text-white'
                  : 'text-ink/75 dark:text-white/75 hover:text-ink dark:hover:text-white'
              }`}
              title={`Switch to ${player.label}`}
              aria-label={`Switch to ${player.label}`}
              aria-pressed={isActive}
            >
              {isActive && (
                <span className="inline-block w-1.5 h-1.5 bg-emerald-300 rounded-full shrink-0" />
              )}
              <span>{player.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

export default PlayerSelector;
