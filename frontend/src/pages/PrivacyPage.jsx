import { Link } from 'react-router-dom';
import ThemeToggle from '../components/common/ThemeToggle';
import usePageMeta from '../hooks/usePageMeta';

export default function PrivacyPage() {
  usePageMeta('Privacy Notice — CineTv+', {
    description: 'Privacy and data handling notice for the CineTv+ personal learning project.',
  });

  return (
    <div className="min-h-screen bg-bone dark:bg-obsidian text-ink dark:text-paper px-4 py-10 sm:py-16">
      <div className="max-w-2xl mx-auto space-y-6">
        <div className="flex items-center justify-between gap-4">
          <Link to="/" className="inline-flex items-center gap-2.5">
            <img src="/CineLogo.svg" alt="CineTv+" className="w-9 h-9 object-contain" />
            <span className="font-display font-extrabold text-xl uppercase tracking-tight">CineTv+</span>
          </Link>
          <ThemeToggle compact />
        </div>

        <article className="bg-paper dark:bg-charcoal border border-ink/12 dark:border-white/12 rounded-3xl p-6 sm:p-9 space-y-6">
          <header className="space-y-2 border-b border-ink/10 dark:border-white/10 pb-5">
            <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-[#A83B24] dark:text-[#E56347] font-bold">
              Personal Learning Project
            </p>
            <h1 className="font-display font-extrabold text-2xl sm:text-3xl uppercase tracking-tight">
              Privacy &amp; Data Notice
            </h1>
            <p className="font-serif italic text-base text-ink/70 dark:text-white/70">
              How CineTv+ handles account information and personal catalog data.
            </p>
          </header>

          <section className="space-y-2 text-sm leading-relaxed text-ink/80 dark:text-white/80">
            <h2 className="font-display font-bold text-base uppercase tracking-wide text-ink dark:text-paper">
              1. Data Stored
            </h2>
            <p>
              When you sign in via Clerk, CineTv+ stores your Clerk user identifier, verified email
              address, display name, access approval status, last login timestamp, saved watchlist
              items, continue-watching entries, and playback progress timestamps in MongoDB Atlas.
            </p>
          </section>

          <section className="space-y-2 text-sm leading-relaxed text-ink/80 dark:text-white/80">
            <h2 className="font-display font-bold text-base uppercase tracking-wide text-ink dark:text-paper">
              2. Browser Storage
            </h2>
            <p>
              The app uses browser <code className="font-mono text-xs">localStorage</code> strictly
              for theme preference, CineTv+/AniTv+ mode, selected server preference, onboarding
              acknowledgement, and short-term profile sync caching. No advertising trackers are used.
            </p>
          </section>

          <section className="space-y-2 text-sm leading-relaxed text-ink/80 dark:text-white/80">
            <h2 className="font-display font-bold text-base uppercase tracking-wide text-ink dark:text-paper">
              3. Third-Party Services &amp; Attribution
            </h2>
            <p>
              Authentication is processed by Clerk, notifications are dispatched via Google Gmail
              API, and metadata is retrieved from TMDB and AniList. This product uses the TMDB API
              but is not endorsed or certified by TMDB.
            </p>
          </section>

          <section className="space-y-2 text-sm leading-relaxed text-ink/80 dark:text-white/80">
            <h2 className="font-display font-bold text-base uppercase tracking-wide text-ink dark:text-paper">
              4. Deleting Your Account &amp; Data
            </h2>
            <p>
              Approved users can permanently delete their account and all associated MongoDB records
              (watchlist, continue watching, and watch history) anytime from{' '}
              <Link to="/settings" className="underline text-[#A83B24] dark:text-[#E56347]">
                Settings
              </Link>
              . Pending, rejected, or revoked users can delete their request directly from the
              access screen or contact{' '}
              <a
                href="mailto:vedantbende.dev@gmail.com"
                className="underline text-[#A83B24] dark:text-[#E56347]"
              >
                vedantbende.dev@gmail.com
              </a>
              .
            </p>
          </section>

          <div className="pt-2">
            <Link
              to="/welcome"
              className="inline-flex items-center gap-2 font-mono text-xs font-semibold text-ink/70 dark:text-white/70 hover:text-[#A83B24] dark:hover:text-[#E56347]"
            >
              <span>← Back to CineTv+</span>
            </Link>
          </div>
        </article>
      </div>
    </div>
  );
}
