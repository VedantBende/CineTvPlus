import { Link } from 'react-router-dom';
import usePageMeta from '../hooks/usePageMeta';

export default function NotFoundPage() {
  usePageMeta('Page Not Found — CineTv+', { robots: 'noindex, nofollow' });

  return (
    <div className="min-h-screen bg-bone dark:bg-obsidian text-ink dark:text-paper flex items-center justify-center px-4 py-16">
      <div className="max-w-md w-full bg-paper dark:bg-charcoal border border-ink/12 dark:border-white/12 rounded-3xl p-8 text-center space-y-5 animate-card">
        <p className="font-mono text-xs uppercase tracking-[0.25em] text-[#A83B24] dark:text-[#E56347] font-bold">
          Error 404
        </p>
        <h1 className="font-display font-extrabold text-3xl uppercase tracking-tight">
          Page Not Found
        </h1>
        <p className="font-serif italic text-base text-ink/70 dark:text-white/70">
          The page you requested does not exist or may have been moved.
        </p>
        <Link
          to="/"
          className="inline-flex items-center justify-center h-11 px-7 rounded-full btn-liquid-primary font-display font-bold text-xs uppercase tracking-wider"
        >
          Back to Home
        </Link>
      </div>
    </div>
  );
}
