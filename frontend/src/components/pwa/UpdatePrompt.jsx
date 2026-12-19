import React from 'react';
import { useRegisterSW } from 'virtual:pwa-register/react';

export default function UpdatePrompt() {
  const {
    needRefresh: [needRefresh, setNeedRefresh],
    updateServiceWorker,
  } = useRegisterSW({
    onRegisterError(error) {
      console.error('SW registration error', error);
    },
  });

  if (!needRefresh) return null;

  return (
    <div role="status" aria-live="polite" className="fixed bottom-4 right-4 left-4 sm:left-auto z-[9999] bg-paper dark:bg-charcoal border border-ink/15 dark:border-white/15 rounded-2xl p-4 shadow-2xl flex flex-col gap-3 sm:max-w-sm animate-card">
      <div className="flex items-start gap-3">
        <div className="w-8 h-8 rounded-xl bg-terracotta/15 text-terracotta flex items-center justify-center shrink-0">
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
        </div>
        <div>
          <h3 className="font-display font-bold text-sm uppercase tracking-wide text-ink dark:text-paper">Update Available</h3>
          <p className="mt-1 text-xs text-ink/70 dark:text-white/70">
            A new edition of CineTv+ is ready. Refresh to apply updates.
          </p>
        </div>
      </div>
      <div className="flex gap-2 justify-end">
        <button
          type="button"
          onClick={() => setNeedRefresh(false)}
          className="px-3.5 py-1.5 btn-liquid-glass rounded-full font-mono text-xs font-semibold cursor-pointer"
        >
          Dismiss
        </button>
        <button
          type="button"
          onClick={() => updateServiceWorker(true)}
          className="px-4 py-1.5 btn-liquid-primary rounded-full font-mono text-xs font-semibold cursor-pointer"
        >
          Refresh
        </button>
      </div>
    </div>
  );
}
