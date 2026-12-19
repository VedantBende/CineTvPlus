import React, { useState, useEffect, useRef, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import MovieCard from './MovieCard';
import { fetchByProvider } from '../../utils/tmdbApi';
import { fetchAnimeByProvider } from '../../utils/otakuApi';
import { useTheme } from '../../context/ThemeContext';
import { PROVIDERS, ANIME_PROVIDERS } from '../../utils/providersData';
import { LiquidGlassPill } from '../ui/LiquidTabs';
import useLiquidPill from '../../hooks/useLiquidPill';

function ProvidersRow() {
  const { isAnimeMode } = useTheme();

  const visibleProviders = useMemo(
    () =>
      isAnimeMode
        ? PROVIDERS.filter((p) => ANIME_PROVIDERS.includes(p.id))
        : PROVIDERS.filter((p) => p.id !== 283 && p.id !== 430),
    [isAnimeMode]
  );

  const [mediaType, setMediaType] = useState('movie');
  const [activeProvider, setActiveProvider] = useState(visibleProviders[0]);
  const effectiveProvider = useMemo(
    () => visibleProviders.find((p) => p.id === activeProvider.id) || visibleProviders[0],
    [visibleProviders, activeProvider.id]
  );
  const [content, setContent] = useState([]);
  const { containerRef: typeTrackRef, setItemRef: setTypeRef, pillState: typePill } = useLiquidPill(mediaType);

  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const scrollRef = useRef(null);
  const rafRef = useRef(null);
  const scrollTimeoutRef = useRef(null);

  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);
  const [isScrolling, setIsScrolling] = useState(false);

  const checkScroll = () => {
    if (rafRef.current) return;
    rafRef.current = requestAnimationFrame(() => {
      rafRef.current = null;
      const el = scrollRef.current;
      if (el) {
        setCanScrollLeft(el.scrollLeft > 10);
        setCanScrollRight(el.scrollLeft < el.scrollWidth - el.clientWidth - 10);
      }
    });
  };

  useEffect(() => {
    const timer = setTimeout(checkScroll, 100);
    const el = scrollRef.current;
    if (el) {
      el.addEventListener('scroll', checkScroll, { passive: true });
      window.addEventListener('resize', checkScroll);
    }
    return () => {
      clearTimeout(timer);
      if (scrollTimeoutRef.current) clearTimeout(scrollTimeoutRef.current);
      if (rafRef.current) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      if (el) el.removeEventListener('scroll', checkScroll);
      window.removeEventListener('resize', checkScroll);
    };
  }, [content]);

  const scroll = (direction) => {
    const el = scrollRef.current;
    if (!el) return;

    setIsScrolling(true);
    if (scrollTimeoutRef.current) clearTimeout(scrollTimeoutRef.current);
    scrollTimeoutRef.current = setTimeout(() => setIsScrolling(false), 500);

    const scrollAmount = el.clientWidth * 0.75;
    el.scrollBy({
      left: direction === 'left' ? -scrollAmount : scrollAmount,
      behavior: 'smooth',
    });
  };

  useEffect(() => {
    let isMounted = true;
    const loadContent = async () => {
      setLoading(true);
      try {
        let data = [];
        if (isAnimeMode) {
          data = await fetchAnimeByProvider(effectiveProvider.otakuName || effectiveProvider.name, mediaType, 1);
        } else {
          data = await fetchByProvider(mediaType, effectiveProvider.id, 1);
        }
        if (isMounted) {
          setContent(data || []);
        }
      } catch (err) {
        console.error('Provider row load error:', err.message);
        if (isMounted) {
          setContent([]);
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };
    loadContent();
    return () => {
      isMounted = false;
    };
  }, [mediaType, effectiveProvider.id, effectiveProvider.name, effectiveProvider.otakuName, isAnimeMode]);

  return (
    <section className="bg-paper dark:bg-charcoal rounded-2xl sm:rounded-3xl p-4 sm:p-6 border border-ink/10 dark:border-white/10 space-y-5">
      {/* Header and Segmented Toggle */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-terracotta dark:text-[#E56347] font-bold">
            Curated Networks
          </p>
          <h2 className="font-display font-extrabold text-sm xs:text-lg sm:text-2xl uppercase tracking-tight text-ink dark:text-paper mt-0.5 whitespace-nowrap">
            Streaming Providers
          </h2>
        </div>

        {/* Segmented Control */}
        <div
          ref={typeTrackRef}
          className="grid grid-cols-2 gap-1 p-1 rounded-full liquid-glass-track w-full sm:w-auto sm:min-w-[240px]"
        >
          <LiquidGlassPill pillState={typePill} className="rounded-full" />
          <button
            ref={setTypeRef('movie')}
            type="button"
            onClick={() => setMediaType('movie')}
            className={`relative z-10 h-8 px-4 rounded-full text-xs font-mono font-semibold transition-colors duration-200 cursor-pointer ${
              mediaType === 'movie'
                ? 'text-paper dark:text-white'
                : 'text-ink/65 dark:text-white/65 hover:text-ink dark:hover:text-white'
            }`}
          >
            Movies
          </button>
          <button
            ref={setTypeRef('tv')}
            type="button"
            onClick={() => setMediaType('tv')}
            className={`relative z-10 h-8 px-4 rounded-full text-xs font-mono font-semibold transition-colors duration-200 cursor-pointer ${
              mediaType === 'tv'
                ? 'text-paper dark:text-white'
                : 'text-ink/65 dark:text-white/65 hover:text-ink dark:hover:text-white'
            }`}
          >
            TV Shows
          </button>
        </div>
      </div>

      {/* Provider Selector Strip */}
      <div className="flex md:grid md:grid-flow-col md:auto-cols-fr overflow-x-auto md:overflow-visible no-scrollbar gap-2.5 sm:gap-3 py-1 snap-x">
        {visibleProviders.map((provider) => {
          const isActive = activeProvider.id === provider.id;
          return (
            <button
              key={provider.id}
              type="button"
              onClick={() => setActiveProvider(provider)}
              className={`flex-shrink-0 md:flex-shrink snap-start flex flex-col items-center justify-center w-24 sm:w-28 md:w-full h-20 sm:h-[88px] px-2 rounded-[24px] btn-liquid-glass cursor-pointer ${
                isActive
                  ? '!border-terracotta/80 shadow-md'
                  : 'opacity-85 hover:opacity-100'
              }`}
            >
              <div className="w-14 h-8 flex items-center justify-center mb-1.5">
                <img
                  src={provider.logo}
                  alt={provider.name}
                  className={`max-w-full max-h-full object-contain ${
                    provider.invert ? 'dark:invert' : ''
                  }`}
                />
              </div>
              <span className={`font-mono text-[10px] font-semibold truncate max-w-[90%] ${isActive ? 'text-terracotta dark:text-[#E56347]' : 'text-ink/65 dark:text-white/60'}`}>
                {provider.name}
              </span>
            </button>
          );
        })}
      </div>

      {/* Active Provider Header + View All */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-1 border-t border-ink/8 dark:border-white/8">
        <div className="flex items-center gap-2.5">
          <h3 className="font-display font-bold text-base sm:text-lg uppercase tracking-tight text-ink dark:text-paper">
            {activeProvider.name}
          </h3>
          <span className="font-mono text-[10px] uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-bone dark:bg-obsidian border border-ink/10 dark:border-white/10 text-ink/70 dark:text-white/70">
            {mediaType === 'movie' ? 'Movies' : 'TV Shows'}
          </span>
        </div>

        <button
          type="button"
          onClick={() => navigate(`/provider/${activeProvider.id}`, { state: { provider: activeProvider, mediaType } })}
          className="px-3.5 py-1.5 rounded-full btn-liquid-glass font-mono text-xs font-semibold text-terracotta dark:text-[#E56347] flex items-center gap-1 cursor-pointer"
        >
          <span>View all</span>
          <span>↗</span>
        </button>
      </div>

      {/* Content Row */}
      <div className="relative group/row">
        {canScrollLeft && (
          <button
            type="button"
            onClick={() => scroll('left')}
            className="hidden lg:flex absolute left-0 top-0 bottom-0 z-30 w-10 items-center justify-center bg-gradient-to-r from-paper dark:from-charcoal to-transparent transition-opacity cursor-pointer"
            aria-label="Scroll left"
          >
            <div className="opacity-0 group-hover/row:opacity-100 transition-opacity duration-200 btn-liquid-glass p-2 rounded-full">
              <svg className="w-4 h-4 text-ink dark:text-paper" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.2} d="M15 19l-7-7 7-7" />
              </svg>
            </div>
          </button>
        )}

        <div
          ref={scrollRef}
          className={`flex overflow-x-auto no-scrollbar gap-2.5 sm:gap-3.5 snap-x py-1 ${isScrolling ? 'pointer-events-none' : ''}`}
        >
          {loading ? (
            [...Array(6)].map((_, i) => (
              <div key={i} className="flex-shrink-0 w-32 xs:w-36 sm:w-44 aspect-[2/3] bg-bone dark:bg-charcoalLight rounded-2xl animate-pulse" />
            ))
          ) : content.length > 0 ? (
            content.map((item) => (
              <div key={item.tmdbId} className="flex-shrink-0 snap-start w-32 xs:w-36 sm:w-44">
                <MovieCard
                  title={item.title}
                  poster={item.url}
                  rating={item.rating}
                  year={item.year}
                  mediaId={item.mediaId}
                  tmdbId={item.tmdbId}
                  type={mediaType}
                  navState={{ hideNavHighlight: true }}
                />
              </div>
            ))
          ) : (
            <div className="flex-1 py-10 flex flex-col items-center justify-center text-ink/55 dark:text-white/55 font-serif italic text-sm">
              <p>{isAnimeMode ? 'No Anime Content on this platform' : `No content found for ${activeProvider.name}`}</p>
            </div>
          )}
        </div>

        {canScrollRight && (
          <button
            type="button"
            onClick={() => scroll('right')}
            className="hidden lg:flex absolute right-0 top-0 bottom-0 z-30 w-10 items-center justify-center bg-gradient-to-l from-paper dark:from-charcoal to-transparent transition-opacity cursor-pointer"
            aria-label="Scroll right"
          >
            <div className="opacity-0 group-hover/row:opacity-100 transition-opacity duration-200 btn-liquid-glass p-2 rounded-full">
              <svg className="w-4 h-4 text-ink dark:text-paper" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.2} d="M9 5l7 7-7 7" />
              </svg>
            </div>
          </button>
        )}
      </div>
    </section>
  );
}

export default ProvidersRow;
