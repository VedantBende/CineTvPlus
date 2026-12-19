import { useRef, useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useTheme } from '../../context/ThemeContext';

function Top10Card({ item, index, type }) {
  const [imageError, setImageError] = useState(false);
  const mediaType = item.media_type || type || 'movie';
  const routeType = mediaType === 'anime' ? 'tv' : mediaType;

  return (
    <Link
      to={`/${routeType}/${item.tmdbId}`}
      aria-label={`#${index + 1} ${item.title || item.name}`}
      className="relative isolate flex-shrink-0 snap-start w-32 xs:w-36 sm:w-44 group block focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-terracotta rounded-2xl"
    >
      {/* Editorial Outlined Rank Number */}
      <div
        className="absolute -left-2 xs:-left-3 sm:-left-5 bottom-0 sm:-bottom-1 z-20 group-hover:z-0 font-display font-extrabold text-[72px] xs:text-[88px] sm:text-[116px] md:text-[136px] leading-none pointer-events-none select-none transition-all duration-300 ease-out group-hover:translate-x-2 sm:group-hover:translate-x-3 group-hover:-translate-y-1 group-hover:scale-95"
        style={{
          WebkitTextStroke: '1.75px #C84B31',
          color: 'transparent',
        }}
        aria-hidden="true"
      >
        <span className="text-transparent group-hover:text-terracotta/90 transition-colors duration-300 ease-out">
          {index + 1}
        </span>
      </div>

      {/* Poster Card */}
      <div className="relative z-10 group-hover:z-30 w-full aspect-[2/3] bg-paper dark:bg-charcoal rounded-2xl overflow-hidden border border-ink/12 dark:border-white/12 group-hover:border-terracotta group-hover:-translate-y-1 group-hover:shadow-xl transition-all duration-300 ease-out ml-5 xs:ml-7 sm:ml-10">
        {!imageError && (item.url || item.poster) ? (
          <img
            src={item.url || item.poster}
            alt={item.title || item.name}
            className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
            onError={() => setImageError(true)}
            loading="lazy"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center p-2 bg-bone dark:bg-charcoalLight">
            <span className="font-mono text-[11px] text-ink/60 dark:text-white/60 text-center">
              {item.title || item.name}
            </span>
          </div>
        )}

        {/* Hover Overlay */}
        <div className="absolute inset-0 bg-gradient-to-t from-obsidian/85 via-obsidian/30 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-200 pointer-events-none">
          <div className="absolute inset-0 flex items-center justify-center">
            <span className="w-10 h-10 rounded-full btn-liquid-primary flex items-center justify-center transform scale-95 group-hover:scale-100">
              <svg className="w-4 h-4 ml-0.5" fill="currentColor" viewBox="0 0 24 24">
                <path d="M8 5v14l11-7z" />
              </svg>
            </span>
          </div>
          <h3 className="absolute inset-x-0 bottom-0 p-3 text-center text-paper text-xs font-sans font-semibold line-clamp-2">
            {item.title || item.name}
          </h3>
        </div>
      </div>
    </Link>
  );
}

function Top10Row({ items, title = 'TOP 10', subtitle = 'CONTENT TODAY', type = 'movie' }) {
  const scrollRef = useRef(null);
  const rafRef = useRef(null);
  const scrollTimeoutRef = useRef(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);
  const [isScrolling, setIsScrolling] = useState(false);
  const { isAnimeMode } = useTheme();

  const top10Items = useMemo(() => {
    if (!items) return [];
    return items.slice(0, 10);
  }, [items]);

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
  }, [items]);

  const scroll = (direction) => {
    const el = scrollRef.current;
    if (!el) return;

    setIsScrolling(true);
    if (scrollTimeoutRef.current) clearTimeout(scrollTimeoutRef.current);
    scrollTimeoutRef.current = setTimeout(() => setIsScrolling(false), 500);

    const scrollAmount = el.clientWidth * 0.8;
    el.scrollBy({
      left: direction === 'left' ? -scrollAmount : scrollAmount,
      behavior: 'smooth',
    });
  };

  if (!top10Items.length) return null;

  const displaySubtitle = isAnimeMode ? 'CONTENT TODAY' : subtitle;

  return (
    <section className="space-y-4 sm:space-y-6 py-2">
      {/* Editorial Title Area */}
      <div className="flex items-end justify-between gap-3 px-0.5">
        <div>
          <p className="font-cursive text-xl sm:text-2xl text-terracotta dark:text-[#E56347] leading-none mb-1">
            {isAnimeMode ? "Anime Ranking" : "Editorial Chart"}
          </p>
          <div className="flex items-end gap-3">
            <h2
              className="text-transparent font-display font-extrabold text-4xl sm:text-5xl md:text-6xl tracking-tight leading-none"
              style={{ WebkitTextStroke: '1.25px #C84B31' }}
            >
              {title}
            </h2>
            <div className="flex flex-col font-mono text-ink/75 dark:text-paper/75 font-bold text-[10px] sm:text-xs tracking-[0.18em] leading-tight pb-1">
              <span>{displaySubtitle.split(' ')[0]}</span>
              <span>{displaySubtitle.split(' ').slice(1).join(' ')}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Scrollable Row */}
      <div className="group/row relative pt-2">
        {canScrollLeft && (
          <button
            type="button"
            onClick={() => scroll('left')}
            className="hidden lg:flex absolute left-0 top-0 bottom-0 z-30 w-10 items-center justify-center bg-gradient-to-r from-bone dark:from-obsidian to-transparent transition-opacity cursor-pointer"
            aria-label="Scroll left"
          >
            <div className="opacity-0 group-hover/row:opacity-100 transition-opacity duration-200 btn-liquid-glass p-2 rounded-full">
              <svg className="w-4 h-4 text-ink dark:text-paper" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.2} d="M15 19l-7-7 7-7" />
              </svg>
            </div>
          </button>
        )}

        {canScrollRight && (
          <button
            type="button"
            onClick={() => scroll('right')}
            className="hidden lg:flex absolute right-0 top-0 bottom-0 z-30 w-10 items-center justify-center bg-gradient-to-l from-bone dark:from-obsidian to-transparent transition-opacity cursor-pointer"
            aria-label="Scroll right"
          >
            <div className="opacity-0 group-hover/row:opacity-100 transition-opacity duration-200 btn-liquid-glass p-2 rounded-full">
              <svg className="w-4 h-4 text-ink dark:text-paper" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.2} d="M9 5l7 7-7 7" />
              </svg>
            </div>
          </button>
        )}

        <div
          ref={scrollRef}
          className={`flex gap-9 xs:gap-11 sm:gap-14 lg:gap-16 overflow-x-auto overflow-y-visible no-scrollbar snap-x py-4 -my-4 pl-4 xs:pl-5 sm:pl-7 pr-10 sm:pr-12 ${isScrolling ? 'pointer-events-none' : ''}`}
          style={{ scrollPaddingLeft: '1.75rem', scrollPaddingRight: '2.5rem' }}
        >
          {top10Items.map((item, index) => (
            <Top10Card key={item.tmdbId} item={item} index={index} type={type} />
          ))}
        </div>
      </div>
    </section>
  );
}

export default Top10Row;
