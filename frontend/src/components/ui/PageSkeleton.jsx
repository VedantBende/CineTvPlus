import React from 'react';

export const CardSkeleton = () => (
  <div className="flex-none w-32 xs:w-36 sm:w-44 p-0.5">
    <div className="rounded-2xl bg-paper dark:bg-charcoal border border-ink/10 dark:border-white/10 overflow-hidden">
      <div className="w-full aspect-[2/3] bg-ink/10 dark:bg-charcoalLight animate-pulse" />
      <div className="p-2.5 sm:p-3 space-y-2">
        <div className="h-3.5 w-3/4 bg-ink/10 dark:bg-charcoalLight rounded animate-pulse" />
        <div className="flex justify-between">
          <div className="h-2.5 w-1/3 bg-ink/10 dark:bg-charcoalLight rounded animate-pulse" />
          <div className="h-2.5 w-1/4 bg-ink/10 dark:bg-charcoalLight rounded animate-pulse" />
        </div>
      </div>
    </div>
  </div>
);

export const GridCardSkeleton = () => (
  <div className="p-0.5 w-full">
    <div className="rounded-2xl bg-paper dark:bg-charcoal border border-ink/10 dark:border-white/10 overflow-hidden">
      <div className="w-full aspect-[2/3] bg-ink/10 dark:bg-charcoalLight animate-pulse" />
      <div className="p-2.5 sm:p-3 space-y-2">
        <div className="h-3.5 w-3/4 bg-ink/10 dark:bg-charcoalLight rounded animate-pulse" />
        <div className="flex justify-between">
          <div className="h-2.5 w-1/3 bg-ink/10 dark:bg-charcoalLight rounded animate-pulse" />
          <div className="h-2.5 w-1/4 bg-ink/10 dark:bg-charcoalLight rounded animate-pulse" />
        </div>
      </div>
    </div>
  </div>
);

const RowSkeleton = ({ titleWidth = 'w-48' }) => (
  <div className="w-full mb-6 space-y-3">
    <div className={`h-6 ${titleWidth} bg-ink/10 dark:bg-charcoalLight animate-pulse rounded-lg`} />
    <div className="relative">
      <div className="flex gap-2.5 sm:gap-3.5 overflow-hidden">
        {[...Array(10)].map((_, i) => (
          <CardSkeleton key={i} />
        ))}
      </div>
      <div className="pointer-events-none absolute top-0 bottom-0 right-0 w-10 fade-edge-right" />
    </div>
  </div>
);

const GridSkeleton = () => (
  <div className="w-full">
    <div className="grid grid-cols-[repeat(auto-fill,minmax(8rem,1fr))] xs:grid-cols-[repeat(auto-fill,minmax(9rem,1fr))] sm:grid-cols-[repeat(auto-fill,minmax(11rem,1fr))] gap-2.5 sm:gap-3.5 md:gap-4">
      {[...Array(12)].map((_, i) => (
        <GridCardSkeleton key={i} />
      ))}
    </div>
  </div>
);

function PageSkeleton({ type = 'home' }) {
  if (type === 'home') {
    return (
      <div className="min-h-screen bg-bone dark:bg-obsidian w-full overflow-hidden">
        {/* Full-Bleed Hero Skeleton */}
        <div className="-mt-14 sm:-mt-16 md:-mt-[72px] bg-bone dark:bg-obsidian">
          <div className="relative w-full h-[min(520px,100dvh)] sm:h-[min(56.25vw,100dvh)] bg-ink/10 dark:bg-charcoal flex items-end animate-pulse">
            <div className="w-full pb-11 sm:pb-12 md:pb-14">
              <div className="container-custom">
                <div className="max-w-xl space-y-3">
                  <div className="h-5 w-36 bg-ink/15 dark:bg-charcoalLight rounded-full" />
                  <div className="h-10 sm:h-12 w-3/4 bg-ink/15 dark:bg-charcoalLight rounded-xl" />
                  <div className="h-4 w-full bg-ink/15 dark:bg-charcoalLight rounded" />
                  <div className="h-4 w-4/5 bg-ink/15 dark:bg-charcoalLight rounded" />
                  <div className="flex gap-3 pt-2">
                    <div className="h-11 w-32 bg-terracotta/40 rounded-xl" />
                    <div className="h-11 w-28 bg-ink/15 dark:bg-charcoalLight rounded-xl" />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="container-custom py-6 sm:py-8 lg:py-10 space-y-8">
          <RowSkeleton titleWidth="w-48" />
          <RowSkeleton titleWidth="w-60" />
        </div>
      </div>
    );
  }

  if (type === 'cards') {
    return (
      <div className="w-full py-4 animate-pulse">
        <RowSkeleton titleWidth="w-48" />
      </div>
    );
  }

  if (type === 'grid') {
    return (
      <div className="min-h-screen bg-bone dark:bg-obsidian w-full overflow-hidden py-6 sm:py-8">
        <div className="container-custom">
          <GridSkeleton />
        </div>
      </div>
    );
  }

  if (type === 'gridCards') {
    return (
      <div className="w-full py-4 animate-pulse">
        <GridSkeleton />
      </div>
    );
  }

  if (type === 'details') {
    return (
      <div className="min-h-screen bg-bone dark:bg-obsidian w-full overflow-hidden animate-pulse">
        <div className="-mt-14 sm:-mt-16 md:-mt-[72px] bg-bone dark:bg-obsidian">
          <div className="relative w-full h-[60vh] sm:h-[65vh] md:h-[70vh] lg:h-[80vh] min-h-[420px] bg-ink/10 dark:bg-charcoal flex items-end">
            <div className="w-full pb-6 sm:pb-8 lg:pb-10">
              <div className="container-custom">
                <div className="h-10 w-2/3 bg-ink/15 dark:bg-charcoalLight rounded-xl mb-3" />
                <div className="flex gap-2 mb-4">
                  <div className="h-6 w-16 bg-ink/15 dark:bg-charcoalLight rounded-full" />
                  <div className="h-6 w-20 bg-ink/15 dark:bg-charcoalLight rounded-full" />
                </div>
                <div className="flex gap-3">
                  <div className="h-11 w-32 bg-terracotta/40 rounded-xl" />
                  <div className="h-11 w-36 bg-ink/15 dark:bg-charcoalLight rounded-xl" />
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="container-custom py-6 sm:py-8 lg:py-10">

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 space-y-6">
              <div className="h-32 bg-paper dark:bg-charcoal rounded-2xl border border-ink/10 dark:border-white/10" />
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {[...Array(6)].map((_, i) => (
                  <div key={i} className="h-20 bg-paper dark:bg-charcoal rounded-xl border border-ink/10 dark:border-white/10" />
                ))}
              </div>
            </div>
            <div className="space-y-4">
              <div className="aspect-[2/3] max-w-xs mx-auto bg-paper dark:bg-charcoal rounded-2xl border border-ink/10 dark:border-white/10" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (type === 'admin') {
    return (
      <div className="min-h-screen bg-bone dark:bg-obsidian py-6 sm:py-8">
        <div className="container-custom max-w-6xl space-y-6 animate-pulse">
          <div className="h-10 w-64 bg-ink/10 dark:bg-charcoalLight rounded-xl" />
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="h-24 bg-paper dark:bg-charcoal rounded-2xl border border-ink/10 dark:border-white/10" />
            ))}
          </div>
          <div className="h-16 bg-paper dark:bg-charcoal rounded-2xl border border-ink/10 dark:border-white/10" />
          <div className="h-80 bg-paper dark:bg-charcoal rounded-2xl border border-ink/10 dark:border-white/10" />
        </div>
      </div>
    );
  }

  return null;
}

export default PageSkeleton;
