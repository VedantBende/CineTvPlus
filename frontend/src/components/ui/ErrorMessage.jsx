function ErrorMessage({ message, onRetry }) {
  const isMaintenance =
    message?.toLowerCase().includes('maintainance') ||
    message?.toLowerCase().includes('maintenance');

  return (
    <div role="alert" className="flex flex-col items-center justify-center py-16 px-4">
      <div className="bg-paper dark:bg-charcoal border border-ink/12 dark:border-white/12 rounded-2xl p-6 sm:p-8 max-w-md w-full animate-card">
        <div className="flex items-start gap-3.5">
          <div
            className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
              isMaintenance
                ? 'bg-ochre/15 text-ochre border border-ochre/25'
                : 'bg-terracotta/15 text-terracotta border border-terracotta/25'
            }`}
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d={
                  isMaintenance
                    ? 'M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z'
                    : 'M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z'
                }
              />
            </svg>
          </div>
          <div className="flex-1 min-w-0">
            <span className="font-mono text-[10px] uppercase tracking-wider text-ink/50 dark:text-white/50">
              {isMaintenance ? 'Service Notice' : 'Request Error'}
            </span>
            <h3 className="font-display font-bold text-base uppercase text-ink dark:text-paper mt-0.5">
              {isMaintenance ? 'Temporarily Unavailable' : 'Something Went Wrong'}
            </h3>
            <p className="font-serif italic text-sm text-ink/70 dark:text-white/70 mt-1.5 leading-relaxed">
              {message || 'Unable to load this section. Please try again.'}
            </p>
          </div>
        </div>

        {onRetry && (
          <button
            type="button"
            onClick={onRetry}
            className="mt-5 w-full py-2.5 px-4 rounded-full btn-liquid-primary font-display font-bold text-xs uppercase tracking-wider cursor-pointer"
          >
            {isMaintenance ? 'Refresh' : 'Try Again'}
          </button>
        )}
      </div>
    </div>
  );
}

export default ErrorMessage;
