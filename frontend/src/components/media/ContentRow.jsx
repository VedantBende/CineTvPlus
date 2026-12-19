import { Children, useRef, useState, useEffect } from 'react';

function ContentRow({ title, children, className = '' }) {
  const scrollRef = useRef(null);
  const rafRef = useRef(null);
  const scrollTimeoutRef = useRef(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);
  const [isScrolling, setIsScrolling] = useState(false);
  const childCount = Children.count(children);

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
  }, [childCount]);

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

  return (
    <section className={`space-y-3 sm:space-y-4 ${className}`}>
      {/* Editorial Section Header */}
      <div className="flex items-center justify-between gap-3 px-0.5">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="w-1 h-5 sm:h-6 bg-terracotta rounded-full shrink-0" />
          <h2 className="font-display font-extrabold text-base xs:text-lg sm:text-xl md:text-2xl uppercase tracking-tight text-ink dark:text-paper truncate">
            {title}
          </h2>
        </div>
      </div>

      {/* Scrollable Row */}
      <div className="group/row relative">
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
          className={`flex gap-2.5 sm:gap-3.5 overflow-x-auto overflow-y-visible no-scrollbar snap-x py-2 -my-2 ${isScrolling ? 'pointer-events-none' : ''}`}
          style={{ scrollPaddingLeft: '4px', scrollPaddingRight: '4px' }}
        >
          {children}
        </div>
      </div>
    </section>
  );
}

// Wrapper for individual items in the row
export function ContentRowItem({ children, className = '' }) {
  return (
    <div className={`flex-shrink-0 snap-start w-32 xs:w-36 sm:w-44 ${className}`}>
      {children}
    </div>
  );
}

export default ContentRow;
