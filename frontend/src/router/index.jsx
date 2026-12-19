import { createBrowserRouter } from 'react-router-dom';
import { lazy } from 'react';

// Static Layouts & Gates
import MainLayout from '../layouts/MainLayout';
import AccessGate from '../pages/AccessGate';
import PublicGate from '../components/common/PublicGate';
import SuspenseLayout from '../components/common/SuspenseLayout';
import ErrorMessage from '../components/ui/ErrorMessage';

// Lazy-loaded Pages
const HomePage = lazy(() => import('../pages/HomePage'));
const MoviesPage = lazy(() => import('../pages/MoviesPage'));
const TVShowsPage = lazy(() => import('../pages/TVShowsPage'));
const SearchPage = lazy(() => import('../pages/SearchPage'));
const MovieDetails = lazy(() => import('../pages/MovieDetails'));
const TVDetails = lazy(() => import('../pages/TVDetails'));
const WatchPage = lazy(() => import('../pages/WatchPage'));
const Login = lazy(() => import('../pages/Login'));
const Register = lazy(() => import('../pages/Register'));
const FavoritesPage = lazy(() => import('../pages/FavoritesPage'));
const SettingsPage = lazy(() => import('../pages/SettingsPage'));
const AdminPage = lazy(() => import('../pages/AdminPage'));
const ProviderPage = lazy(() => import('../pages/ProviderPage'));
const PrivacyPage = lazy(() => import('../pages/PrivacyPage'));
const NotFoundPage = lazy(() => import('../pages/NotFoundPage'));

const routeErrorElement = (
  <div className="min-h-screen bg-bone dark:bg-obsidian text-ink dark:text-paper flex items-center justify-center px-4">
    <ErrorMessage
      message="Something went wrong loading this page. Please reload to try again."
      onRetry={() => window.location.reload()}
    />
  </div>
);

const router = createBrowserRouter([
  {
    path: '/welcome',
    element: (
      <SuspenseLayout>
        <AccessGate />
      </SuspenseLayout>
    ),
    errorElement: routeErrorElement,
  },
  {
    path: '/privacy',
    element: (
      <SuspenseLayout>
        <PrivacyPage />
      </SuspenseLayout>
    ),
    errorElement: routeErrorElement,
  },
  {
    path: '/',
    element: <MainLayout />,
    errorElement: routeErrorElement,
    children: [
      { index: true, element: <HomePage /> },
      { path: 'movies', element: <MoviesPage /> },
      { path: 'tv', element: <TVShowsPage /> },
      { path: 'search', element: <SearchPage /> },
      { path: 'movie/:id', element: <MovieDetails /> },
      { path: 'tv/:id', element: <TVDetails /> },
      { path: 'watch', element: <WatchPage /> },
      { path: 'favorites', element: <FavoritesPage /> },
      { path: 'settings', element: <SettingsPage /> },
      { path: 'admin', element: <AdminPage /> },
      { path: 'provider/:id', element: <ProviderPage /> },
    ],
  },
  {
    path: '/login',
    element: (
      <PublicGate>
        <SuspenseLayout>
          <Login />
        </SuspenseLayout>
      </PublicGate>
    ),
    errorElement: routeErrorElement,
    children: [
      {
        path: '*',
        element: (
          <PublicGate>
            <SuspenseLayout>
              <Login />
            </SuspenseLayout>
          </PublicGate>
        ),
      },
    ],
  },
  {
    path: '/register',
    element: (
      <PublicGate>
        <SuspenseLayout>
          <Register />
        </SuspenseLayout>
      </PublicGate>
    ),
    errorElement: routeErrorElement,
    children: [
      {
        path: '*',
        element: (
          <PublicGate>
            <SuspenseLayout>
              <Register />
            </SuspenseLayout>
          </PublicGate>
        ),
      },
    ],
  },
  {
    path: '*',
    element: (
      <SuspenseLayout>
        <NotFoundPage />
      </SuspenseLayout>
    ),
  },
]);

export default router;
