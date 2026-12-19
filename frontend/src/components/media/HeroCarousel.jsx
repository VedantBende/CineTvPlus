import { useRef } from 'react';

const getBackdropSrcSet = (backdropPath) => {
  if (!backdropPath || typeof backdropPath !== 'string' || !backdropPath.startsWith('/')) return undefined;
  return `https://image.tmdb.org/t/p/w780${backdropPath} 780w, https://image.tmdb.org/t/p/w1280${backdropPath} 1280w`;
};

function HeroCarousel({
  items = [],
  currentIndex = 0,
  onPrev,
  onNext,
  onGoTo,
  onPlay,
  onSeeMore,
  isAnimeMode = false,
  kicker,
  providerBrand = null,
}) {
  const touchStartX = useRef(0);
  const touchEndX = useRef(0);

  const handleTouchStart = (e) => {
    touchStartX.current = e.touches[0].clientX;
  };

  const handleTouchMove = (e) => {
    touchEndX.current = e.touches[0].clientX;
  };

  const handleTouchEnd = () => {
    if (touchStartX.current - touchEndX.current > 75) onNext?.();
    if (touchStartX.current - touchEndX.current < -75) onPrev?.();
  };

  if (!items || items.length === 0) return null;

  return (
    <div className="relative w-full -mt-14 sm:-mt-16 md:-mt-[72px] bg-bone dark:bg-obsidian transition-colors duration-200">
      <section
        aria-roledescription="carousel"
        aria-label={kicker || 'Featured content'}
        className="group/hero relative w-full overflow-hidden bg-obsidian text-paper editorial-grid flex items-end min-h-[380px] sm:min-h-[440px] h-[min(520px,100dvh)] sm:h-[min(56.25vw,100dvh)]"
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
      >
        {/* Backdrop Slides (mount active & adjacent slides only to limit GPU blur layers) */}
        <div className="absolute inset-0">
          {items.map((item, index) => {
            const isActive = index === currentIndex;
            const isNear =
              isActive ||
              index === (currentIndex + 1) % items.length ||
              index === (currentIndex - 1 + items.length) % items.length;
            if (!isNear) return null;

            return (
              <div
                key={`bg-${item.tmdbId}`}
                aria-hidden="true"
                className={`absolute inset-0 transition-opacity duration-700 ease-in-out ${
                  isActive ? 'opacity-100 z-10' : 'opacity-0 z-0 pointer-events-none'
                }`}
              >
                <div className="absolute inset-0 bg-gradient-to-r from-obsidian/85 via-obsidian/35 md:via-obsidian/20 to-transparent z-10" />
                <div className="absolute bottom-0 left-0 right-0 h-28 sm:h-36 md:h-44 bg-gradient-to-t from-obsidian via-obsidian/80 to-transparent z-10" />

                {isAnimeMode ? (
                  <>
                    {(item.backdrop || item.url) && (
                      <img
                        src={item.backdrop || item.url}
                        alt=""
                        aria-hidden="true"
                        className="w-full h-full object-cover object-[center_20%] blur-[6px] opacity-65 scale-105"
                        loading={index === 0 ? 'eager' : 'lazy'}
                        fetchPriority={index === 0 ? 'high' : 'auto'}
                      />
                    )}
                    {item.url && (
                      <div className="absolute inset-0 pt-14 sm:pt-16 pb-6 md:pt-14 md:pb-6 md:inset-y-0 md:inset-x-auto md:right-0 md:w-1/2 flex items-center justify-center md:justify-end md:pr-8 lg:pr-16 xl:pr-24 z-0 pointer-events-none">
                        <div className="relative h-[88%] xs:h-[90%] max-w-[84%] md:max-w-none md:h-[78%] lg:h-[86%] aspect-[2/3] rounded-2xl overflow-hidden shadow-2xl transform rotate-3 transition-transform duration-500 ring-4 ring-white/15">
                          <img
                            src={item.url}
                            alt={isActive ? item.title : ''}
                            className="w-full h-full object-cover"
                            loading={index === 0 ? 'eager' : 'lazy'}
                            fetchPriority={index === 0 ? 'high' : 'auto'}
                          />
                        </div>
                      </div>
                    )}
                  </>
                ) : (
                  item.backdrop && (
                    <img
                      src={item.backdrop}
                      srcSet={getBackdropSrcSet(item.backdropPath)}
                      sizes="100vw"
                      alt={isActive ? item.title : ''}
                      className="w-full h-full object-cover object-[center_20%]"
                      loading={index === 0 ? 'eager' : 'lazy'}
                      fetchPriority={index === 0 ? 'high' : 'auto'}
                    />
                  )
                )}
              </div>
            );
          })}
        </div>

        <div className="absolute inset-0 editorial-grid opacity-35 pointer-events-none z-10" />

        {/* Desktop Arrows */}
        {items.length > 1 && (
          <>
            <div className="hidden lg:flex absolute left-0 top-16 md:top-[72px] bottom-0 w-20 xl:w-28 z-30 items-center justify-start opacity-0 hover:opacity-100 focus-within:opacity-100 transition-opacity duration-300">
              <button
                type="button"
                onClick={onPrev}
                className="ml-3 btn-liquid-overlay p-2.5 rounded-full hover:scale-110 cursor-pointer"
                aria-label="Previous slide"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={2.4} viewBox="0 0 24 24" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
                </svg>
              </button>
            </div>
            <div className="hidden lg:flex absolute right-0 top-16 md:top-[72px] bottom-0 w-20 xl:w-28 z-30 items-center justify-end opacity-0 hover:opacity-100 focus-within:opacity-100 transition-opacity duration-300">
              <button
                type="button"
                onClick={onNext}
                className="mr-3 btn-liquid-overlay p-2.5 rounded-full hover:scale-110 cursor-pointer"
                aria-label="Next slide"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={2.4} viewBox="0 0 24 24" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
                </svg>
              </button>
            </div>
          </>
        )}

        {/* Slide Content */}
        <div className="absolute bottom-0 left-0 right-0 pb-11 sm:pb-12 md:pb-14 z-20 pointer-events-none">
          <div className="container-custom">
            <div className={`pointer-events-auto relative ${isAnimeMode && items[currentIndex]?.url ? 'md:w-1/2 md:pr-8 lg:pr-12' : 'max-w-2xl'}`}>
              {providerBrand && (
                <div className="flex items-center gap-3 mb-3">
                  {providerBrand.logo && (
                    <div className="w-9 h-9 sm:w-10 sm:h-10 bg-paper/95 rounded-xl p-1.5 flex items-center justify-center border border-white/20 shrink-0">
                      <img src={providerBrand.logo} alt={providerBrand.name} className="max-w-full max-h-full object-contain" />
                    </div>
                  )}
                  <span className="font-mono text-xs uppercase tracking-[0.2em] text-paper/80 font-semibold truncate">
                    {providerBrand.name}
                  </span>
                </div>
              )}

              {items.map((item, index) => {
                const isActive = index === currentIndex;
                const HeadingTag = isActive ? 'h2' : 'p';
                return (
                  <div
                    key={`content-${item.tmdbId}`}
                    aria-hidden={!isActive}
                    inert={!isActive}
                    className={`transition-opacity duration-500 ${
                      isActive
                        ? 'opacity-100 relative z-10'
                        : 'opacity-0 absolute inset-0 z-0 pointer-events-none'
                    }`}
                  >
                    <div className="flex flex-wrap items-center gap-2 mb-2">
                      <span className="font-cursive text-xl sm:text-2xl text-amber-200/90 leading-none">
                        {kicker || (isAnimeMode ? 'Anime Spotlight' : 'Featured Selection')}
                      </span>
                      {item.rating && item.rating !== 'N/A' && (
                        <span className="inline-flex items-center gap-1 bg-terracotta text-paper font-mono text-[11px] font-bold px-2.5 py-0.5 rounded-full">
                          ★ {item.rating}
                        </span>
                      )}
                      {item.year && (
                        <span className="font-mono text-[11px] text-paper/90 bg-white/10 border border-white/15 px-2.5 py-0.5 rounded-full backdrop-blur-sm">
                          {item.year}
                        </span>
                      )}
                    </div>

                    {isActive ? (
                      <h1 className="font-display font-extrabold text-2xl sm:text-3xl lg:text-4xl xl:text-[44px] uppercase tracking-tight leading-[1.1] text-paper mb-2.5 line-clamp-2">
                        {item.title}
                      </h1>
                    ) : (
                      <HeadingTag className="font-display font-extrabold text-2xl sm:text-3xl lg:text-4xl xl:text-[44px] uppercase tracking-tight leading-[1.1] text-paper mb-2.5 line-clamp-2">
                        {item.title}
                      </HeadingTag>
                    )}

                    {item.overview && (
                      <p className="font-serif italic text-sm sm:text-base lg:text-lg text-paper/80 line-clamp-2 sm:line-clamp-3 leading-relaxed max-w-xl mb-4 sm:mb-5">
                        {item.overview}
                      </p>
                    )}

                    <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
                      <button
                        type="button"
                        onClick={() => onPlay?.(item)}
                        className="h-10 sm:h-11 px-5 sm:px-6 rounded-full btn-liquid-primary font-display font-bold text-xs sm:text-sm uppercase tracking-wider flex items-center gap-2 cursor-pointer"
                      >
                        <svg className="w-4 h-4 sm:w-5 sm:h-5" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                          <path d="M8 5v14l11-7z" />
                        </svg>
                        <span>Play Now</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onSeeMore?.(item)}
                        className="h-10 sm:h-11 px-4 sm:px-6 rounded-full btn-liquid-overlay font-mono text-xs sm:text-sm font-semibold flex items-center gap-2 cursor-pointer"
                      >
                        <span>Details</span>
                        <span aria-hidden="true">→</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Accessible Slide Indicators (>=24x24px clickable targets) */}
        {items.length > 1 && (
          <div className="absolute bottom-2 sm:bottom-3 left-1/2 -translate-x-1/2 z-30 flex items-center gap-0.5">
            {items.map((_, index) => (
              <button
                key={index}
                type="button"
                onClick={() => onGoTo?.(index)}
                className="min-w-[24px] min-h-[24px] flex items-center justify-center cursor-pointer"
                aria-label={`Go to slide ${index + 1}`}
                aria-current={index === currentIndex ? 'true' : undefined}
              >
                <span
                  className={`block h-1.5 rounded-full transition-all duration-200 ${
                    index === currentIndex ? 'w-6 bg-terracotta' : 'w-2 bg-white/40 hover:bg-white/70'
                  }`}
                />
              </button>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

export default HeroCarousel;
