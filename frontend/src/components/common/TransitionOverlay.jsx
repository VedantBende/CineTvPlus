import { useEffect, useRef, useState, useCallback } from 'react';
import { useTheme } from '../../context/ThemeContext';

const VIDEOS = {
  desktop: {
    toAnime: import.meta.env.VITE_TRANSITION_VIDEO_DESKTOP_TO_ANIME,
    toStandard: import.meta.env.VITE_TRANSITION_VIDEO_DESKTOP_TO_STANDARD,
  },
  mobile: {
    toAnime: import.meta.env.VITE_TRANSITION_VIDEO_MOBILE_TO_ANIME,
    toStandard: import.meta.env.VITE_TRANSITION_VIDEO_MOBILE_TO_STANDARD,
  },
};

function isValidVideoSrc(src) {
  return typeof src === 'string' && src.trim() && src !== 'your_link' && /^https?:\/\//i.test(src);
}

function VideoLayer({ src, executeModeSwap, endVideoTransition }) {
  const videoRef = useRef(null);
  const swappedRef = useRef(false);
  const finishedRef = useRef(false);
  const fadeTimerRef = useRef(null);
  const [isFadingOut, setIsFadingOut] = useState(false);

  const safeSwap = useCallback(() => {
    if (swappedRef.current) return;
    swappedRef.current = true;
    executeModeSwap();
  }, [executeModeSwap]);

  const finishTransition = useCallback(() => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    safeSwap();
    setIsFadingOut(true);
    fadeTimerRef.current = setTimeout(() => {
      endVideoTransition();
    }, 350);
  }, [safeSwap, endVideoTransition]);

  useEffect(() => {
    // Complete transition asynchronously if video URL is missing/placeholder
    if (!isValidVideoSrc(src)) {
      const immediateTimer = setTimeout(() => {
        finishTransition();
      }, 0);
      return () => clearTimeout(immediateTimer);
    }

    // Attempt play; if browser blocks unmuted autoplay, gracefully fall back to muted play
    const el = videoRef.current;
    if (el && typeof el.play === 'function') {
      const playPromise = el.play();
      if (playPromise && typeof playPromise.catch === 'function') {
        playPromise.catch(() => {
          el.muted = true;
          el.play().catch(() => {
            finishTransition();
          });
        });
      }
    }

    // Safety ceiling so overlay can never lock the UI indefinitely
    const safetyTimer = setTimeout(() => {
      finishTransition();
    }, 6000);

    return () => {
      clearTimeout(safetyTimer);
      if (fadeTimerRef.current) clearTimeout(fadeTimerRef.current);
    };
  }, [src, finishTransition]);

  const handleTimeUpdate = () => {
    if (!videoRef.current || swappedRef.current) return;
    const { currentTime, duration } = videoRef.current;
    if (duration > 0 && currentTime >= 0.1) {
      safeSwap();
    }
  };

  return (
    <div
      className={`fixed inset-0 z-[9999] flex items-center justify-center bg-black/70 backdrop-blur-2xl transition-opacity duration-300 ease-in-out ${
        isFadingOut ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
      aria-hidden="true"
    >
      {isValidVideoSrc(src) && (
        <video
          ref={videoRef}
          src={src}
          playsInline
          autoPlay
          muted={false}
          onTimeUpdate={handleTimeUpdate}
          onEnded={finishTransition}
          onError={finishTransition}
          className="w-full h-full object-cover pointer-events-none mix-blend-screen"
        />
      )}
    </div>
  );
}

const TransitionOverlay = () => {
  const { transitionVideo, isVideoPlaying, executeModeSwap, endVideoTransition } = useTheme();
  const [isMobile, setIsMobile] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth < 768 : false
  );

  useEffect(() => {
    const checkMobile = () => setIsMobile(window.innerWidth < 768);
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  if (!isVideoPlaying || !transitionVideo) return null;

  const src = isMobile ? VIDEOS.mobile[transitionVideo] : VIDEOS.desktop[transitionVideo];

  return (
    <VideoLayer
      key={`${transitionVideo}-${isMobile ? 'mobile' : 'desktop'}`}
      src={src}
      executeModeSwap={executeModeSwap}
      endVideoTransition={endVideoTransition}
    />
  );
};

export default TransitionOverlay;
