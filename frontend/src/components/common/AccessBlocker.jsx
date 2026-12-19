import { useUser, useAuth, SignOutButton } from '@clerk/clerk-react';
import { Navigate, Link } from 'react-router-dom';
import { useState, useEffect, useRef } from 'react';
import useAuthStore from '../../store/authStore';
import { deleteUserDB } from '../../utils/api';
import useNetworkStatus from '../../hooks/useNetworkStatus';
import PageSkeleton from '../ui/PageSkeleton';
import OfflineCard from '../ui/OfflineCard';

const AccessBlocker = ({ children }) => {
  const { isLoaded, isSignedIn } = useUser();
  const { getToken, signOut } = useAuth();
  const isOnline = useNetworkStatus();
  const mongoUser = useAuthStore((s) => s.user);
  const isSyncing = useAuthStore((s) => s.isSyncing);
  const syncError = useAuthStore((s) => s.syncError);
  const clearUser = useAuthStore((s) => s.clearUser);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState(null);
  const [clerkTimedOut, setClerkTimedOut] = useState(false);
  const wentOfflineWhileLoadingRef = useRef(false);

  // If Clerk failed to initialize while offline, auto-reload once connection returns
  useEffect(() => {
    if (!isLoaded && !isOnline) {
      wentOfflineWhileLoadingRef.current = true;
    }
    if (!isLoaded && isOnline && wentOfflineWhileLoadingRef.current) {
      const timer = setTimeout(() => window.location.reload(), 600);
      return () => clearTimeout(timer);
    }
    return undefined;
  }, [isLoaded, isOnline]);

  // Safety net if navigator.onLine is stale (flaky Wi-Fi / captive portal) and Clerk stalls
  useEffect(() => {
    if (isLoaded) return undefined;
    const timer = setTimeout(() => setClerkTimedOut(true), 12000);
    return () => clearTimeout(timer);
  }, [isLoaded]);

  if (!isLoaded) {
    if (!isOnline) {
      return <OfflineCard onRetry={() => window.location.reload()} />;
    }
    if (clerkTimedOut) {
      return (
        <OfflineCard
          title="Connection Taking Longer"
          message="We are having trouble reaching the authentication service. Check your internet connection or try again."
          onRetry={() => window.location.reload()}
        />
      );
    }
    return <PageSkeleton type="home" />;
  }

  if (!isSignedIn) {
    return <Navigate to="/welcome" replace />;
  }

  const handleWithdrawAccount = async () => {
    setDeleteError(null);
    setIsDeleting(true);
    try {
      await deleteUserDB(getToken);
      clearUser();
      await signOut();
    } catch (err) {
      setDeleteError(err.message || 'Unable to delete account right now.');
      setIsDeleting(false);
    }
  };

  // Syncing state
  if (isSyncing) {
    const canBypassLoader =
      mongoUser && (mongoUser.status === 'approved' || mongoUser.role === 'admin');

    if (!canBypassLoader) {
      return (
        <div className="flex flex-col items-center justify-center min-h-[70vh] px-4 text-center" role="status" aria-live="polite">
          <div className="w-11 h-11 border-4 border-terracotta border-t-transparent rounded-full animate-spin mb-5" />
          <h1 className="font-display font-bold text-lg uppercase tracking-wide text-ink dark:text-paper">
            Syncing Profile
          </h1>
          <p className="font-serif italic text-sm text-ink/65 dark:text-white/65 mt-1">
            Connecting with CineTv+ servers...
          </p>
        </div>
      );
    }
  }

  // Sync error
  if (!mongoUser && syncError) {
    if (!isOnline) {
      return (
        <OfflineCard
          message="We couldn't sync your profile because you're offline. We will reconnect automatically once your internet is back."
          onRetry={() => window.location.reload()}
        />
      );
    }
    return (
      <div className="flex flex-col items-center justify-center min-h-[70vh] px-4 text-center" role="alert">
        <div className="bg-paper dark:bg-charcoal border border-ink/10 dark:border-white/10 p-6 sm:p-8 rounded-2xl max-w-md w-full animate-card">
          <div className="bg-terracotta/15 border border-terracotta/30 p-3.5 rounded-xl w-14 h-14 flex items-center justify-center mx-auto mb-5">
            <svg className="w-7 h-7 text-[#A83B24] dark:text-[#E56347]" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
          </div>
          <h1 className="font-display font-extrabold text-xl uppercase tracking-tight text-ink dark:text-paper mb-2">
            Sync Failed
          </h1>
          <p className="text-ink/70 dark:text-white/70 mb-6 text-sm">
            We are having trouble connecting to the servers. Please try again.
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="w-full btn-liquid-primary font-display font-bold text-xs uppercase tracking-wider py-3 px-6 rounded-full mb-3 cursor-pointer"
          >
            Retry Connection
          </button>
          <p className="font-mono text-[11px] text-ink/55 dark:text-white/55">
            If this continues, please try again later.
          </p>
        </div>
      </div>
    );
  }

  if (!mongoUser) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[70vh] px-4" role="status" aria-live="polite">
        <p className="font-mono text-xs uppercase tracking-widest text-ink/65 dark:text-white/65">
          Initializing...
        </p>
      </div>
    );
  }

  // Admins always have access
  if (mongoUser.role === 'admin') {
    return children;
  }

  // Pure derived expiry state (never mutate Zustand objects during render)
  const isClientExpired =
    mongoUser.status === 'approved' &&
    !mongoUser.isPermanent &&
    Boolean(mongoUser.expiresAt) &&
    new Date(mongoUser.expiresAt) < new Date();

  const effectiveStatus = isClientExpired ? 'revoked' : mongoUser.status;
  const effectiveReason = isClientExpired ? 'auto-expired' : mongoUser.revokedReason;

  // Fail-closed: only explicitly approved users pass
  if (effectiveStatus === 'approved') {
    return children;
  }

  const renderBlockedCard = ({ badge, badgeClass, title, titleClass, body, subtext, iconPath }) => (
    <div className="flex flex-col items-center justify-center min-h-[65vh] px-4 text-center">
      <div className="bg-paper dark:bg-charcoal border border-ink/10 dark:border-white/10 p-6 sm:p-8 rounded-2xl max-w-md w-full animate-card space-y-4">
        <div className={`w-14 h-14 rounded-xl flex items-center justify-center mx-auto ${badgeClass}`}>
          <svg className="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d={iconPath} />
          </svg>
        </div>
        {badge && (
          <span className={`inline-block font-mono text-[10px] uppercase tracking-widest px-2.5 py-0.5 rounded-full ${badgeClass}`}>
            {badge}
          </span>
        )}
        <h1 className={`font-display font-extrabold text-xl uppercase ${titleClass}`}>{title}</h1>
        <p className="font-serif italic text-base text-ink/75 dark:text-white/75">{body}</p>
        {subtext && (
          <p className="font-serif italic text-xs text-ink/60 dark:text-white/60">{subtext}</p>
        )}
        {deleteError && (
          <p className="text-xs font-mono text-[#A83B24] dark:text-[#E56347]" role="alert">
            {deleteError}
          </p>
        )}
        <div className="flex flex-col sm:flex-row items-center justify-center gap-2.5 pt-2">
          <SignOutButton>
            <button
              type="button"
              className="w-full sm:w-auto px-6 py-2.5 rounded-full btn-liquid-primary font-display font-bold text-xs uppercase tracking-wider cursor-pointer"
            >
              Sign Out
            </button>
          </SignOutButton>
          <button
            type="button"
            disabled={isDeleting}
            onClick={handleWithdrawAccount}
            className="w-full sm:w-auto px-5 py-2.5 rounded-full btn-liquid-glass font-mono text-xs font-semibold text-[#A83B24] dark:text-[#E56347] cursor-pointer disabled:opacity-50"
          >
            {isDeleting ? 'Deleting...' : 'Delete Account'}
          </button>
        </div>
        <p className="pt-1 font-mono text-[11px] text-ink/55 dark:text-white/55">
          <Link to="/privacy" className="underline hover:text-[#A83B24] dark:hover:text-[#E56347]">
            Privacy &amp; Data Notice
          </Link>
        </p>
      </div>
    </div>
  );

  if (effectiveStatus === 'pending') {
    return renderBlockedCard({
      badge: 'Pending Review',
      badgeClass: 'bg-ochre/15 text-[#8C5A1E] dark:text-[#E0A35C] border border-ochre/30',
      title: 'Approval Pending',
      titleClass: 'text-ink dark:text-paper',
      body: 'Your account is currently awaiting administrator approval. You will gain access once approved.',
      iconPath: 'M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z',
    });
  }

  if (effectiveStatus === 'rejected') {
    return renderBlockedCard({
      badgeClass: 'bg-terracotta/15 text-[#A83B24] dark:text-[#E56347] border border-terracotta/30',
      title: 'Access Denied',
      titleClass: 'text-ink dark:text-paper',
      body: 'Your account request has been rejected.',
      iconPath: 'M10 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2m7-2a9 9 0 11-18 0 9 9 0 0118 0z',
    });
  }

  if (effectiveStatus === 'revoked') {
    return renderBlockedCard({
      badgeClass: 'bg-ochre/15 text-[#8C5A1E] dark:text-[#E0A35C] border border-ochre/30',
      title: effectiveReason === 'auto-expired' ? 'Access Expired' : 'Access Revoked',
      titleClass: 'text-[#8C5A1E] dark:text-[#E0A35C]',
      body:
        effectiveReason === 'auto-expired'
          ? 'Your temporary access duration has ended.'
          : 'Your account access has been revoked by an administrator.',
      subtext: 'Contact the administrator if you believe this is an error or to request an extension.',
      iconPath: 'M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z',
    });
  }

  // Fail-closed fallback for any unexpected/unknown account status
  return renderBlockedCard({
    badgeClass: 'bg-terracotta/15 text-[#A83B24] dark:text-[#E56347] border border-terracotta/30',
    title: 'Access Restricted',
    titleClass: 'text-ink dark:text-paper',
    body: 'Your account status could not be verified for access.',
    subtext: 'Please sign out and sign back in, or contact the administrator.',
    iconPath: 'M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z',
  });
};

export default AccessBlocker;
