import { Link } from 'react-router-dom';
import { useTheme } from '../../context/ThemeContext';

function Footer() {
  const { isAnimeMode } = useTheme();

  return (
    <footer className="mt-auto border-t border-ink/10 dark:border-white/10 bg-paper/70 dark:bg-charcoal/50 transition-colors duration-200">
      <div className="container-custom py-8 sm:py-10">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-5">
          <div className="space-y-2 max-w-2xl">
            <Link to="/" className="inline-flex items-center gap-2">
              <img
                src="/CineLogo.svg"
                alt={isAnimeMode ? 'AniTv+' : 'CineTv+'}
                className="w-7 h-7 object-contain shrink-0"
              />
              <span className="font-display font-extrabold text-lg uppercase tracking-tight text-ink dark:text-paper">
                {isAnimeMode ? 'AniTv+' : 'CineTv+'}
              </span>
            </Link>
            <p className="font-serif italic text-sm text-ink/65 dark:text-white/65 leading-relaxed">
              This site does not store any files on our server; we only link to media hosted on third-party services.
            </p>
            <p className="font-mono text-[11px] text-ink/55 dark:text-white/55">
              This product uses the TMDB API but is not endorsed or certified by TMDB. Anime metadata powered by AniList.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-4 font-mono text-xs text-ink/60 dark:text-white/60 shrink-0">
            <Link
              to="/privacy"
              className="hover:text-[#A83B24] dark:hover:text-[#E56347] underline-offset-4 hover:underline"
            >
              Privacy &amp; Data Notice
            </Link>
            <span>vedantbende.dev@gmail.com</span>
          </div>
        </div>
      </div>
    </footer>
  );
}

export default Footer;
