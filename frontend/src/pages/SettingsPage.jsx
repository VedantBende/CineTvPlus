import { useUser, useAuth } from '@clerk/clerk-react';
import { useNavigate } from 'react-router-dom';
import { useTheme } from '../context/ThemeContext';
import { useEffect, useState, useRef, useCallback } from 'react';
import { clearHistory } from '../utils/continueWatchingStore';
import { deleteUserDB } from '../utils/api';
import { LiquidGlassPill } from '../components/ui/LiquidTabs';
import useLiquidPill from '../hooks/useLiquidPill';
import usePageMeta from '../hooks/usePageMeta';

function SettingsPage() {
  usePageMeta('Settings — CineTv+', { robots: 'noindex, nofollow' });
  const { user, isSignedIn } = useUser();
  const { getToken, signOut } = useAuth();
  const navigate = useNavigate();
  const { theme, toggleTheme, isAnimeMode } = useTheme();
  const { containerRef: themeTrackRef, setItemRef: setThemeRef, pillState: themePill } = useLiquidPill(theme);

  const [isExiting, setIsExiting] = useState(false);
  const exitDestinationRef = useRef(null);
  const exitTimerRef = useRef(null);

  const finishExit = useCallback(() => {
    if (exitTimerRef.current) {
      clearTimeout(exitTimerRef.current);
      exitTimerRef.current = null;
    }
    const destination = exitDestinationRef.current;
    if (destination === null) return;
    exitDestinationRef.current = null;
    navigate(destination);
  }, [navigate]);

  const startExit = useCallback((destination) => {
    if (exitDestinationRef.current !== null) return;
    exitDestinationRef.current = destination;
    setIsExiting(true);
    exitTimerRef.current = setTimeout(finishExit, 300);
  }, [finishExit]);

  // Modal & feedback states
  const [showHistoryModal, setShowHistoryModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleteConfirmation, setDeleteConfirmation] = useState('');
  const [isDeleting, setIsDeleting] = useState(false);
  const [isClearing, setIsClearing] = useState(false);
  const [actionError, setActionError] = useState(null);

  useEffect(() => {
    const handleSettingsClose = () => {
      startExit(window.history.length > 1 ? -1 : '/');
    };

    window.addEventListener('trigger-settings-close', handleSettingsClose);
    return () => {
      window.removeEventListener('trigger-settings-close', handleSettingsClose);
      if (exitTimerRef.current) {
        clearTimeout(exitTimerRef.current);
      }
    };
  }, [startExit]);

  const handleBackToHomeClick = () => {
    startExit('/');
  };

  useEffect(() => {
    if (!isSignedIn) {
      navigate('/login');
    }
  }, [isSignedIn, navigate]);



  const handleClearHistory = async () => {
    setIsClearing(true);
    setActionError(null);
    try {
      await clearHistory(getToken, isAnimeMode);
      setShowHistoryModal(false);
    } catch (error) {
      console.error('Failed to clear history:', error);
      setActionError('Failed to clear history. Please try again.');
    } finally {
      setIsClearing(false);
    }
  };

  const handleDeleteAccount = async () => {
    if (deleteConfirmation !== 'DELETE') return;
    setIsDeleting(true);
    setActionError(null);
    try {
      await deleteUserDB(getToken);
      await signOut();
      navigate('/');
    } catch (error) {
      console.error('Failed to delete account:', error);
      setActionError(error.message || 'Failed to delete account. Please try again.');
      setIsDeleting(false);
    }
  };

  if (!isSignedIn) {
    return null;
  }

  return (
    <div className="min-h-screen bg-bone dark:bg-obsidian transition-colors duration-200 relative">
      <div
        onAnimationEnd={(e) => {
          if (isExiting && e.target === e.currentTarget && e.animationName === 'cardOut') {
            finishExit();
          }
        }}
        className={`container-custom py-5 sm:py-7 lg:py-8 max-w-3xl space-y-6 ${
          isExiting ? 'animate-card-out pointer-events-none' : 'animate-card'
        }`}
      >

        {/* Editorial Page Header */}
        <div>
          <p className="font-cursive text-2xl text-terracotta dark:text-[#E56347] leading-none mb-1">
            Preferences
          </p>
          <h1 className="font-display font-extrabold text-2xl sm:text-3xl uppercase tracking-tight text-ink dark:text-paper">
            Settings
          </h1>
        </div>

        {/* Account Info */}
        <div className="bg-paper dark:bg-charcoal border border-ink/10 dark:border-white/10 rounded-2xl p-5 sm:p-6">
          <h2 className="font-display font-bold text-sm uppercase tracking-wider text-ink dark:text-paper mb-4 flex items-center gap-2">
            <span className="w-1.5 h-4 bg-terracotta rounded-full" />
            Account
          </h2>
          <div className="flex flex-col divide-y divide-ink/8 dark:divide-white/8">
            <div className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-1.5">
              <span className="font-mono text-xs uppercase tracking-wider text-ink/55 dark:text-white/55">Email</span>
              <span className="font-mono text-xs sm:text-sm font-semibold text-ink dark:text-paper break-all">
                {user?.primaryEmailAddress?.emailAddress}
              </span>
            </div>
            <div className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-1.5">
              <span className="font-mono text-xs uppercase tracking-wider text-ink/55 dark:text-white/55">Member Since</span>
              <span className="font-mono text-xs sm:text-sm font-semibold text-ink dark:text-paper">
                {user?.createdAt && !Number.isNaN(new Date(user.createdAt).getTime())
                  ? new Date(user.createdAt).toLocaleDateString()
                  : 'Unavailable'}
              </span>
            </div>
          </div>
        </div>

        {/* Appearance */}
        {actionError && (
          <div role="alert" className="bg-terracotta/15 border border-terracotta/30 rounded-2xl px-4 py-3 text-xs font-mono text-[#A83B24] dark:text-[#E56347]">
            {actionError}
          </div>
        )}
        <div className="bg-paper dark:bg-charcoal border border-ink/10 dark:border-white/10 rounded-2xl p-5 sm:p-6">
          <h2 className="font-display font-bold text-sm uppercase tracking-wider text-ink dark:text-paper mb-4 flex items-center gap-2">
            <span className="w-1.5 h-4 bg-sage rounded-full" />
            Appearance
          </h2>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h3 className="font-sans font-semibold text-sm text-ink dark:text-paper">Theme Mode</h3>
              <p className="font-serif italic text-sm text-ink/65 dark:text-white/60 mt-0.5">
                Switch between Bone Light and Obsidian Dark editorial palettes
              </p>
            </div>
            <div
              ref={themeTrackRef}
              className="grid grid-cols-2 gap-1 p-1 rounded-full liquid-glass-track w-full sm:w-48"
            >
              <LiquidGlassPill pillState={themePill} className="rounded-full" />
              <button
                ref={setThemeRef('light')}
                type="button"
                onClick={() => theme === 'dark' && toggleTheme()}
                className={`relative z-10 h-8 px-4 rounded-full font-mono text-xs font-semibold transition-colors duration-200 cursor-pointer ${
                  theme === 'light'
                    ? 'text-paper'
                    : 'text-ink/60 dark:text-white/60 hover:text-ink dark:hover:text-white'
                }`}
              >
                Light
              </button>
              <button
                ref={setThemeRef('dark')}
                type="button"
                onClick={() => theme === 'light' && toggleTheme()}
                className={`relative z-10 h-8 px-4 rounded-full font-mono text-xs font-semibold transition-colors duration-200 cursor-pointer ${
                  theme === 'dark'
                    ? 'text-white'
                    : 'text-ink/60 dark:text-white/60 hover:text-ink dark:hover:text-white'
                }`}
              >
                Dark
              </button>
            </div>
          </div>
        </div>

        {/* Privacy & Data Management */}
        <div className="bg-paper dark:bg-charcoal border border-terracotta/25 rounded-2xl p-5 sm:p-6">
          <h2 className="font-display font-bold text-sm uppercase tracking-wider text-terracotta dark:text-[#E56347] mb-4 flex items-center gap-2">
            <span className="w-1.5 h-4 bg-terracotta rounded-full" />
            Privacy & Data
          </h2>

          <div className="flex flex-col divide-y divide-ink/8 dark:divide-white/8">
            <div className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h3 className="font-sans font-semibold text-sm text-ink dark:text-paper">Clear Watch History</h3>
                <p className="font-serif italic text-sm text-ink/65 dark:text-white/60 mt-0.5">
                  Reset your "Continue Watching" progress permanently.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowHistoryModal(true)}
                className="btn-liquid-glass px-4 py-2 rounded-full font-mono text-xs font-semibold whitespace-nowrap cursor-pointer"
              >
                Clear History
              </button>
            </div>

            <div className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h3 className="font-sans font-semibold text-sm text-terracotta dark:text-[#E56347]">Delete Account</h3>
                <p className="font-serif italic text-sm text-ink/65 dark:text-white/60 mt-0.5">
                  Permanently delete your account and all associated data.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowDeleteModal(true)}
                className="btn-liquid-danger px-4 py-2 rounded-full font-mono text-xs font-semibold whitespace-nowrap cursor-pointer"
              >
                Delete Account
              </button>
            </div>
          </div>
        </div>

        {/* Back to Home */}
        <div className="pt-2 flex justify-center">
          <button
            type="button"
            onClick={handleBackToHomeClick}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full btn-liquid-glass font-mono text-xs font-semibold cursor-pointer"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
            </svg>
            <span>Back to Home</span>
          </button>
        </div>
      </div>

      {/* MODALS */}
      {showHistoryModal && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center bg-obsidian/75 backdrop-blur-sm p-4 animate-fade-in">
          <div className="bg-paper dark:bg-charcoal border border-ink/15 dark:border-white/15 rounded-2xl p-6 max-w-sm w-full shadow-2xl animate-card space-y-4">
            <div>
              <h3 className="font-display font-bold text-base uppercase text-ink dark:text-paper mb-1.5">Clear Watch History?</h3>
              <p className="text-ink/70 dark:text-white/70 text-sm leading-relaxed">
                Are you sure you want to clear all your watch history? Your "Continue Watching" list will be emptied.
              </p>
            </div>
            <div className="flex gap-2 justify-end">
              <button
                type="button"
                onClick={() => setShowHistoryModal(false)}
                className="px-4 py-2 rounded-full btn-liquid-glass font-mono text-xs font-semibold cursor-pointer"
                disabled={isClearing}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleClearHistory}
                className="px-4 py-2 rounded-full btn-liquid-primary font-mono text-xs font-semibold flex items-center justify-center min-w-[80px] cursor-pointer"
                disabled={isClearing}
              >
                {isClearing ? (
                  <div className="w-4 h-4 border-2 border-paper/30 border-t-paper rounded-full animate-spin" />
                ) : (
                  'Clear'
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {showDeleteModal && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center bg-obsidian/75 backdrop-blur-sm p-4 animate-fade-in">
          <div className="bg-paper dark:bg-charcoal border border-rose-500/35 rounded-2xl p-6 max-w-sm w-full shadow-2xl animate-card space-y-4">
            <div>
              <h3 className="font-display font-bold text-base uppercase text-rose-600 dark:text-rose-400 mb-1.5">Delete Account</h3>
              <p className="text-ink/70 dark:text-white/70 text-sm mb-3 leading-relaxed">
                This action is permanent. All your data, favorites, and history will be wiped.
              </p>
              <p className="font-mono text-xs text-ink/70 dark:text-white/70 mb-2">
                Type <strong className="text-ink dark:text-paper">DELETE</strong> to confirm:
              </p>
              <input
                type="text"
                value={deleteConfirmation}
                onChange={(e) => {
                  const val = e.target.value;
                  if (/[a-z]/.test(val)) return;
                  setDeleteConfirmation(val);
                }}
                placeholder="DELETE"
                className="w-full bg-bone dark:bg-obsidian border border-ink/15 dark:border-white/15 rounded-xl px-3 py-2 font-mono text-sm text-ink dark:text-paper focus:border-terracotta"
              />
            </div>
            <div className="flex gap-2 justify-end">
              <button
                type="button"
                onClick={() => {
                  setShowDeleteModal(false);
                  setDeleteConfirmation('');
                }}
                className="px-4 py-2 rounded-full btn-liquid-glass font-mono text-xs font-semibold cursor-pointer"
                disabled={isDeleting}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDeleteAccount}
                disabled={deleteConfirmation !== 'DELETE' || isDeleting}
                className="px-4 py-2 rounded-full btn-liquid-danger font-mono text-xs font-semibold flex items-center justify-center min-w-[80px] disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
              >
                {isDeleting ? (
                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                ) : (
                  'Delete'
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default SettingsPage;
