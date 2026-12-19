import { ClerkProvider, useUser, useAuth } from '@clerk/clerk-react';
import { RouterProvider } from 'react-router-dom';
import { ThemeProvider } from './context/ThemeContext';
import router from './router';
import { useEffect, useRef, useState } from 'react';
import useAuthStore from './store/authStore';
import { apiClient, setAuthTokenProvider } from './utils/api';
import UpdatePrompt from './components/pwa/UpdatePrompt';
import OfflineIndicator from './components/pwa/OfflineIndicator';
import TransitionOverlay from './components/common/TransitionOverlay';
import ErrorBoundary from './components/ui/ErrorBoundary';

const clerkPubKey = import.meta.env.VITE_CLERK_PUBLISHABLE_KEY;

// Synchronizes Clerk auth session with backend MongoDB user & registers token bridge
function UserSync() {
  const { isSignedIn, isLoaded } = useUser();
  const { getToken } = useAuth();
  const setMongoUser = useAuthStore((s) => s.setUser);
  const clearUser = useAuthStore((s) => s.clearUser);
  const setSyncing = useAuthStore((s) => s.setSyncing);
  const setSyncError = useAuthStore((s) => s.setSyncError);
  const hasSynced = useRef(false);
  const [retryNonce, setRetryNonce] = useState(0);

  // Register token getter for shared API helpers (tmdbApi, WatchPage, PlayerFrame)
  useEffect(() => {
    setAuthTokenProvider(isSignedIn ? getToken : null);
    return () => setAuthTokenProvider(null);
  }, [isSignedIn, getToken]);

  // Retry failed user sync automatically when internet connectivity returns
  useEffect(() => {
    const handleOnline = () => {
      if (isLoaded && isSignedIn && !hasSynced.current) {
        setRetryNonce((n) => n + 1);
      }
    };
    window.addEventListener('online', handleOnline);
    return () => window.removeEventListener('online', handleOnline);
  }, [isLoaded, isSignedIn]);

  // Clear local cached user profile and reset sync ref whenever signed out
  useEffect(() => {
    if (isLoaded && !isSignedIn) {
      hasSynced.current = false;
      clearUser();
    }
  }, [isLoaded, isSignedIn, clearUser]);

  // Sync user with backend once per signed-in session
  useEffect(() => {
    let isMounted = true;

    const syncUser = async () => {
      if (!isLoaded || !isSignedIn || hasSynced.current) return;

      hasSynced.current = true;
      setSyncing(true);

      try {
        const token = await getToken();
        if (!token) {
          throw new Error('Unable to obtain authentication token');
        }

        // Backend derives verified email & name directly from Clerk claims
        const response = await apiClient.post(
          '/auth/sync',
          {},
          {
            headers: { Authorization: `Bearer ${token}` },
            timeout: 15000,
          }
        );

        if (isMounted) {
          setMongoUser(response.data.user);
        }
      } catch (error) {
        if (isMounted) {
          const backendError = error.response?.data;
          const errMsg =
            backendError?.message || backendError?.error || error.message || 'Sync failed';
          console.error('Failed to sync user:', errMsg);
          hasSynced.current = false;
          setSyncError(errMsg);
        }
      } finally {
        if (isMounted) {
          setSyncing(false);
        }
      }
    };

    syncUser();

    return () => {
      isMounted = false;
    };
  }, [isSignedIn, isLoaded, getToken, setMongoUser, setSyncing, setSyncError, retryNonce]);

  return null;
}

function App() {
  return (
    <ErrorBoundary>
      <ClerkProvider publishableKey={clerkPubKey} afterSignOutUrl="/welcome">
        <ThemeProvider>
          <TransitionOverlay />
          <OfflineIndicator />
          <UpdatePrompt />
          <UserSync />
          <RouterProvider router={router} />
        </ThemeProvider>
      </ClerkProvider>
    </ErrorBoundary>
  );
}

export default App;
