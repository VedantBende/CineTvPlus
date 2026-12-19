import React from 'react';

export default function OfflineCard({
  title = "You're Offline",
  message = 'Your internet connection dropped while loading CineTv+. We will reconnect automatically as soon as you are back online.',
  buttonLabel = 'Retry Connection',
  onRetry,
  fullScreen = false,
}) {
  return (
    <div
      role="status"
      aria-live="polite"
      className={`${
        fullScreen ? 'min-h-screen' : 'min-h-[70vh]'
      } bg-bone dark:bg-obsidian flex flex-col items-center justify-center text-ink dark:text-paper px-4 text-center transition-colors duration-200`}
    >
      <div className="bg-paper dark:bg-charcoal border border-ink/10 dark:border-white/10 p-6 sm:p-8 rounded-2xl max-w-md w-full animate-card">
        <div className="bg-terracotta/15 border border-terracotta/30 p-3.5 rounded-xl w-14 h-14 flex items-center justify-center mx-auto mb-5 text-[#A83B24] dark:text-[#E56347]">
          <svg className="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="2"
              d="M18.364 5.636a9 9 0 010 12.728M5.636 5.636a9 9 0 000 12.728M8.464 8.464a5 5 0 010 7.072M15.536 8.464a5 5 0 010 7.072M12 12h.01"
            />
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 3l18 18" />
          </svg>
        </div>

        <h1 className="font-display font-extrabold text-xl uppercase tracking-tight mb-2">
          {title}
        </h1>
        <p className="font-serif italic text-base text-ink/70 dark:text-white/70 mb-5">
          {message}
        </p>

        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-bone dark:bg-obsidian border border-ink/10 dark:border-white/10 font-mono text-[11px] uppercase tracking-wider text-ink/65 dark:text-white/65 mb-5">
          <span className="w-2 h-2 rounded-full bg-terracotta animate-pulse" />
          <span>Waiting for connection...</span>
        </div>

        <button
          type="button"
          onClick={onRetry}
          className="w-full btn-liquid-primary font-display font-bold text-xs uppercase tracking-wider py-3 px-6 rounded-full cursor-pointer"
        >
          {buttonLabel}
        </button>
      </div>
    </div>
  );
}
