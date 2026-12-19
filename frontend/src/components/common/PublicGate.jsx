import { useEffect, useRef, useState } from 'react';
import { useUser } from '@clerk/clerk-react';
import { Navigate } from 'react-router-dom';
import useNetworkStatus from '../../hooks/useNetworkStatus';
import PageSkeleton from '../ui/PageSkeleton';
import OfflineCard from '../ui/OfflineCard';

const PublicGate = ({ children }) => {
  const { isLoaded, isSignedIn } = useUser();
  const isOnline = useNetworkStatus();
  const [clerkTimedOut, setClerkTimedOut] = useState(false);
  const wentOfflineWhileLoadingRef = useRef(false);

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

  useEffect(() => {
    if (isLoaded) return undefined;
    const timer = setTimeout(() => setClerkTimedOut(true), 12000);
    return () => clearTimeout(timer);
  }, [isLoaded]);

  if (!isLoaded) {
    if (!isOnline) {
      return <OfflineCard fullScreen onRetry={() => window.location.reload()} />;
    }
    if (clerkTimedOut) {
      return (
        <OfflineCard
          fullScreen
          title="Connection Taking Longer"
          message="We are having trouble reaching the authentication service. Check your internet connection or try again."
          onRetry={() => window.location.reload()}
        />
      );
    }
    return <PageSkeleton type="home" />;
  }

  // If already signed in, route straight into the catalog
  if (isSignedIn) {
    return <Navigate to="/" replace />;
  }

  // Allow direct navigation to /login and /register without forcing /welcome detour
  return children;
};

export default PublicGate;
