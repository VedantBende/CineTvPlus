import { useNavigate, Link } from 'react-router-dom';
import { useUser } from '@clerk/clerk-react';
import { useEffect } from 'react';
import ThemeToggle from '../components/common/ThemeToggle';

const AccessGate = () => {
  const navigate = useNavigate();
  const { isSignedIn, isLoaded } = useUser();

  useEffect(() => {
    if (isLoaded && isSignedIn) {
      navigate('/', { replace: true });
    }
  }, [isLoaded, isSignedIn, navigate]);

  const handleAction = (path) => {
    localStorage.setItem('hasVisited', 'true');
    navigate(path);
  };

  return (
    <div className="min-h-screen bg-bone dark:bg-obsidian text-ink dark:text-paper flex flex-col items-center justify-center px-4 py-10 relative overflow-hidden transition-colors duration-200">
      <div className="absolute top-4 right-4 z-20">
        <ThemeToggle compact />
      </div>

      <div className="max-w-xl w-full z-10 flex flex-col items-center text-center animate-card space-y-6">
        {/* Editorial Brand Lockup */}
        <div className="flex items-center gap-3">
          <img
            src="/CineLogo.svg"
            alt="CineTv+"
            className="w-12 h-12 object-contain shrink-0"
          />
          <div className="text-left">
            <span className="font-display font-extrabold text-2xl sm:text-3xl uppercase tracking-tight block">
              CineTv+
            </span>
            <p className="font-serif italic text-xs sm:text-sm text-ink/60 dark:text-white/60">
              Cinema, Series & AniTv+ Archive
            </p>
          </div>
        </div>

        {/* Main Gate Card */}
        <div className="w-full bg-paper dark:bg-charcoal border border-ink/12 dark:border-white/12 p-6 sm:p-9 rounded-2xl sm:rounded-3xl text-left space-y-5">
          <div>
            <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-terracotta dark:text-[#E56347] font-bold">
              Controlled Access
            </span>
            <h1 className="font-display font-extrabold text-2xl sm:text-3xl uppercase tracking-tight mt-1">
              Welcome to CineTv+
            </h1>
          </div>

          <p className="font-serif italic text-base text-ink/80 dark:text-white/80 pl-3.5 border-l-2 border-terracotta">
            This platform is a controlled-access editorial streaming demo.
          </p>

          <p className="text-sm text-ink/75 dark:text-white/75 leading-relaxed">
            To explore CineTv+ and AniTv+, create an account and request access from the administrator.
          </p>

          <div className="bg-bone dark:bg-obsidian p-4 sm:p-5 rounded-2xl border border-ink/10 dark:border-white/10 space-y-2.5">
            <h2 className="font-mono text-xs uppercase tracking-wider font-bold text-ink dark:text-paper">
              After signing up
            </h2>
            <ul className="space-y-2 text-xs sm:text-sm text-ink/75 dark:text-white/75">
              <li className="flex items-start gap-2.5">
                <span className="font-mono font-bold text-terracotta">01</span>
                <span>Your request will be reviewed</span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="font-mono font-bold text-terracotta">02</span>
                <span>Access is granted after approval</span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="font-mono font-bold text-terracotta">03</span>
                <span>Access can be revoked at any time</span>
              </li>
            </ul>
          </div>

          <div className="pt-2 flex flex-col sm:flex-row gap-3">
            <button
              type="button"
              onClick={() => handleAction('/login')}
              className="flex-1 py-3 px-6 rounded-full btn-liquid-glass font-display font-bold text-xs uppercase tracking-wider cursor-pointer"
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => handleAction('/register')}
              className="flex-1 py-3 px-6 rounded-full btn-liquid-primary font-display font-bold text-xs uppercase tracking-wider cursor-pointer"
            >
              Sign Up
            </button>
          </div>
          <p className="text-center font-mono text-[11px] text-ink/55 dark:text-white/55">
            <Link to="/privacy" className="underline hover:text-[#A83B24] dark:hover:text-[#E56347]">
              Privacy &amp; Data Notice
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
};

export default AccessGate;
