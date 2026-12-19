import { useLocation, useOutlet } from 'react-router-dom';
import { Suspense } from 'react';
import Navbar from '../components/common/Navbar';
import Footer from '../components/common/Footer';
import AccessBlocker from '../components/common/AccessBlocker';
import PageSkeleton from '../components/ui/PageSkeleton';

function MainLayout() {
  const location = useLocation();
  const currentOutlet = useOutlet();
  const isSettings = location.pathname.includes('/settings');

  return (
    <div className="min-h-screen w-full overflow-x-clip flex flex-col bg-bone dark:bg-obsidian text-ink dark:text-paper transition-colors duration-200">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[200] focus:px-4 focus:py-2 focus:rounded-full focus:bg-terracotta focus:text-paper focus:font-mono focus:text-xs focus:font-bold"
      >
        Skip to main content
      </a>
      <Navbar />
      <AccessBlocker>
        <main
          id="main-content"
          tabIndex={-1}
          className="flex-1 flex flex-col min-w-0 pt-14 sm:pt-16 md:pt-[72px] outline-none"
        >
          <Suspense fallback={<PageSkeleton type="home" />}>
            <div className="flex-1 flex flex-col" key={isSettings ? 'settings' : 'main'}>
              {currentOutlet}
            </div>
          </Suspense>
        </main>
      </AccessBlocker>
      <Footer />
    </div>
  );
}

export default MainLayout;
