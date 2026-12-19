import { SignUp } from '@clerk/clerk-react';
import { Link } from 'react-router-dom';
import { useTheme } from '../context/ThemeContext';
import ThemeToggle from '../components/common/ThemeToggle';
import { getClerkAuthAppearance } from '../utils/clerkAppearance';

function Register() {
  const { theme } = useTheme();
  const isDark = theme === 'dark';

  return (
    <div className="min-h-screen bg-bone dark:bg-obsidian text-ink dark:text-paper flex flex-col items-center justify-center px-3.5 sm:px-6 py-10 relative transition-colors duration-200">
      <div className="absolute top-4 right-4">
        <ThemeToggle compact />
      </div>

      <div className="max-w-md w-full flex flex-col items-center animate-card">
        {/* Editorial Header */}
        <div className="text-center mb-6">
          <Link to="/" className="inline-flex items-center gap-2.5 mb-4">
            <img
              src="/CineLogo.svg"
              alt="CineTv+"
              className="w-10 h-10 object-contain shrink-0"
            />
            <span className="font-display font-extrabold text-2xl uppercase tracking-tight">
              CineTv+
            </span>
          </Link>
          <h1 className="font-cursive text-2xl text-[#A83B24] dark:text-[#E56347] leading-none mb-1">
            Create Account
          </h1>
          <p className="font-serif italic text-sm sm:text-base text-ink/65 dark:text-white/65">
            Request membership for CineTv+ &amp; AniTv+
          </p>
        </div>

        {/* Clerk SignUp */}
        <div className="w-full flex justify-center">
          <SignUp
            routing="path"
            path="/register"
            signInUrl="/login"
            fallbackRedirectUrl="/"
            appearance={getClerkAuthAppearance(isDark)}
          />
        </div>

        <div className="text-center mt-5">
          <Link
            to="/"
            className="inline-flex items-center gap-2 font-mono text-xs text-ink/55 dark:text-white/55 hover:text-terracotta transition-colors"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
            </svg>
            <span>Back to Home</span>
          </Link>
        </div>
      </div>
    </div>
  );
}

export default Register;
