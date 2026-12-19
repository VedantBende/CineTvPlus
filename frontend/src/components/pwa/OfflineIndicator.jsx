import React, { useState, useEffect, useRef } from 'react';

export default function OfflineIndicator() {
  const [isOffline, setIsOffline] = useState(!navigator.onLine);
  const [showBackOnline, setShowBackOnline] = useState(false);
  const backOnlineTimerRef = useRef(null);

  useEffect(() => {
    const handleOnline = () => {
      setIsOffline(false);
      setShowBackOnline(true);
      if (backOnlineTimerRef.current) clearTimeout(backOnlineTimerRef.current);
      backOnlineTimerRef.current = setTimeout(() => setShowBackOnline(false), 2800);
    };
    const handleOffline = () => {
      setIsOffline(true);
      setShowBackOnline(false);
      if (backOnlineTimerRef.current) clearTimeout(backOnlineTimerRef.current);
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      if (backOnlineTimerRef.current) clearTimeout(backOnlineTimerRef.current);
    };
  }, []);

  if (!isOffline && !showBackOnline) return null;

  if (showBackOnline && !isOffline) {
    return (
      <div role="status" aria-live="polite" className="fixed top-16 sm:top-[68px] md:top-[76px] left-3.5 right-3.5 sm:left-auto sm:right-5 z-[110] sm:max-w-sm bg-ink dark:bg-paper text-paper dark:text-ink px-4 py-2.5 rounded-xl border border-sage/60 shadow-xl flex items-center gap-2.5 text-xs font-mono font-semibold animate-card">
        <span className="w-2 h-2 rounded-full bg-sage shrink-0" />
        <span>Back online — syncing latest content.</span>
      </div>
    );
  }

  return (
    <div role="status" aria-live="polite" className="fixed top-16 sm:top-[68px] md:top-[76px] left-3.5 right-3.5 sm:left-auto sm:right-5 z-[110] sm:max-w-sm bg-ink dark:bg-paper text-paper dark:text-ink px-4 py-2.5 rounded-xl border border-terracotta/50 shadow-xl flex items-center gap-2.5 text-xs font-mono font-semibold animate-card">
      <span className="w-2 h-2 rounded-full bg-terracotta shrink-0 animate-pulse" />
      <span>Offline mode — cached pages available, live streams paused.</span>
    </div>
  );
}
