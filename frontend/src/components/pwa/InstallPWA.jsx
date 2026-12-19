import React, { useEffect, useState } from 'react';

export default function InstallPWA({ variant = 'compact' }) {
  const [deferredPrompt, setDeferredPrompt] = useState(null);
  const [isInstallable, setIsInstallable] = useState(false);

  useEffect(() => {
    const handleBeforeInstallPrompt = (e) => {
      e.preventDefault();
      setDeferredPrompt(e);
      setIsInstallable(true);
    };

    const handleAppInstalled = () => {
      setIsInstallable(false);
      setDeferredPrompt(null);
      console.log('PWA was installed');
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, []);

  const handleInstallClick = async () => {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === 'accepted') {
      console.log('User accepted the install prompt');
    } else {
      console.log('User dismissed the install prompt');
    }
    setDeferredPrompt(null);
    setIsInstallable(false);
  };

  if (!isInstallable) return null;

  if (variant === 'sidebar') {
    return (
      <button
        type="button"
        onClick={handleInstallClick}
        className="w-full py-2.5 px-3.5 rounded-full btn-liquid-install flex items-center justify-between text-xs font-display font-bold uppercase tracking-wider cursor-pointer"
        title="Install CineTv+ App"
      >
        <span>Install App</span>
        <span>↓</span>
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={handleInstallClick}
      className="install-pill shrink-0 group h-8 sm:h-9 px-2 sm:px-2.5 rounded-full btn-liquid-install text-[11px] sm:text-xs font-mono font-bold inline-flex items-center justify-center cursor-pointer whitespace-nowrap"
      title="Install CineTv+ App"
      aria-label="Install CineTv+ App"
    >
      <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
      </svg>
      <span className="install-pill-label" aria-hidden="true">
        <span className="min-w-0 overflow-hidden whitespace-nowrap">Install</span>
      </span>
    </button>
  );
}
