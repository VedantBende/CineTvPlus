import { Link, useNavigate, useLocation } from 'react-router-dom';
import { UserButton, useUser } from '@clerk/clerk-react';
import { useState, useEffect, useRef, useCallback } from 'react';
import ThemeToggle from './ThemeToggle';
import AnimeToggle from './AnimeToggle';
import InstallPWA from '../pwa/InstallPWA';
import { useTheme } from '../../context/ThemeContext';
import useAuthStore from '../../store/authStore';
import { LiquidGlassPill } from '../ui/LiquidTabs';
import useLiquidPill from '../../hooks/useLiquidPill';

function Navbar() {
  const { isAnimeMode, theme } = useTheme();
  const isDark = theme === 'dark';
  const { isSignedIn } = useUser();
  const mongoUser = useAuthStore((state) => state.user);
  const navigate = useNavigate();
  const location = useLocation();

  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isSearchAnimating, setIsSearchAnimating] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [isScrolled, setIsScrolled] = useState(() =>
    typeof window !== 'undefined' ? window.scrollY > 16 : false
  );
  const searchInputRef = useRef(null);
  const searchWrapperRef = useRef(null);
  const mobileToggleBtnRef = useRef(null);
  const searchAnimTimerRef = useRef(null);
  const searchFocusTimerRef = useRef(null);

  const updateSearchOpen = useCallback((nextOpen) => {
    setIsSearchAnimating(true);
    if (searchAnimTimerRef.current) clearTimeout(searchAnimTimerRef.current);
    searchAnimTimerRef.current = setTimeout(() => {
      setIsSearchAnimating(false);
      searchAnimTimerRef.current = null;
    }, 400);
    setIsSearchOpen(nextOpen);
  }, []);

  useEffect(() => {
    return () => {
      if (searchAnimTimerRef.current) clearTimeout(searchAnimTimerRef.current);
      if (searchFocusTimerRef.current) clearTimeout(searchFocusTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (!isSearchOpen) return undefined;
    const handleOutsideClick = (e) => {
      if (mobileToggleBtnRef.current && mobileToggleBtnRef.current.contains(e.target)) {
        return;
      }
      if (searchWrapperRef.current && !searchWrapperRef.current.contains(e.target)) {
        updateSearchOpen(false);
        setSearchQuery('');
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, [isSearchOpen, updateSearchOpen]);

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 16);
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Check if a path is the active route (preserves AniTv+ movie highlight logic)
  const isActive = (path) => {
    if (location.state?.hideNavHighlight && path !== '/') return false;

    if (location.state?.isAnimeMovie) {
      if (path === '/movies') return true;
      if (path === '/tv') return false;
    }

    if (path === '/') return location.pathname === '/';
    if (path === '/movies') return location.pathname.startsWith('/movie');
    return location.pathname.startsWith(path);
  };

  // Close mobile menu when resizing to desktop
  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth >= 768) {
        setIsMobileMenuOpen(false);
      }
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Prevent body scroll when mobile menu is open
  useEffect(() => {
    if (isMobileMenuOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }
    return () => {
      document.body.style.overflow = 'unset';
    };
  }, [isMobileMenuOpen]);

  const handleSearch = (e) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      navigate(`/search?q=${encodeURIComponent(searchQuery.trim())}`);
      setSearchQuery('');
      updateSearchOpen(false);
      setIsMobileMenuOpen(false);
    }
  };

  const closeMobileMenu = () => {
    setIsMobileMenuOpen(false);
  };

  const handleSettingsToggle = () => {
    const isSettingsOpen = location.pathname.includes('/settings');
    if (isSettingsOpen) {
      window.dispatchEvent(new Event('trigger-settings-close'));
    } else {
      navigate('/settings' + location.search);
    }
    closeMobileMenu();
  };

  const userButtonAppearance = {
    variables: {
      colorPrimary: '#C84B31',
      colorBackground: isDark ? '#1B1A18' : '#FFFDF8',
      colorInputBackground: isDark ? '#111110' : '#F5F2EB',
      colorInputText: isDark ? '#FFFDF8' : '#181715',
      colorText: isDark ? '#FFFDF8' : '#181715',
      colorTextSecondary: isDark ? 'rgba(255,253,248,0.68)' : 'rgba(24,23,21,0.68)',
      colorNeutral: isDark ? '#FFFDF8' : '#181715',
    },
    elements: {
      userButtonPopoverCard: isDark
        ? '!bg-charcoal !text-paper border border-white/15 shadow-2xl'
        : '!bg-paper !text-ink border border-ink/10 shadow-xl',
      userButtonPopoverActionButton: isDark
        ? '!text-paper/85 hover:!text-paper hover:!bg-white/10'
        : '!text-ink/85 hover:!text-ink hover:!bg-ink/5',
      userButtonPopoverActionButtonText: isDark ? '!text-paper/85' : '!text-ink/85',
      userButtonPopoverActionButtonIcon: isDark ? '!text-paper/75' : '!text-ink/75',
      userButtonPopoverActionButtonIconBox: isDark ? '!text-paper/75' : '!text-ink/75',
      userPreviewMainIdentifier: isDark ? '!text-paper' : '!text-ink',
      userPreviewSecondaryIdentifier: isDark ? '!text-white/65' : '!text-ink/65',
      userButtonPopoverFooter: isDark
        ? '!bg-obsidian/80 border-t border-white/10 !text-white/55'
        : '!bg-bone/80 border-t border-ink/10 !text-ink/55',
    },
  };

  const navLinks = [
    {
      path: '/',
      label: 'Home',
      icon: (
        <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
        </svg>
      ),
    },
    {
      path: '/movies',
      label: 'Movies',
      icon: (
        <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" d="M7 4v16M17 4v16M3 8h4m10 0h4M3 12h18M3 16h4m10 0h4M4 20h16a1 1 0 001-1V5a1 1 0 00-1-1H4a1 1 0 00-1 1v14a1 1 0 001 1z" />
        </svg>
      ),
    },
    {
      path: '/tv',
      label: 'TV Shows',
      icon: (
        <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
        </svg>
      ),
    },
    ...(isSignedIn
      ? [
          {
            path: '/favorites',
            label: 'My List',
            icon: (
              <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
              </svg>
            ),
          },
        ]
      : []),
  ];

  const activeNavPath = navLinks.find((item) => isActive(item.path))?.path || null;
  const { containerRef: navTrackRef, setItemRef: setNavRef, pillState: navPill } = useLiquidPill(
    activeNavPath,
    [isAnimeMode, isSignedIn, navLinks.length]
  );

  return (
    <nav
      className={`fixed top-0 left-0 right-0 w-full z-50 border-b-0 bg-no-repeat transition-colors duration-200 ${
        isScrolled || isMobileMenuOpen
          ? 'bg-paper/95 dark:bg-obsidian/95 backdrop-blur-md shadow-sm'
          : 'bg-gradient-to-b from-bone/80 via-bone/40 to-transparent dark:from-obsidian/70 dark:via-obsidian/25 dark:to-transparent'
      }`}
    >
      <div className="container-custom relative">
        <div className="flex items-center justify-between h-14 sm:h-16 md:h-[72px] gap-2 sm:gap-3 relative">
          {/* Logo - Left */}
          <Link
            to="/"
            className="flex items-center gap-1.5 sm:gap-2.5 min-w-0 shrink-0 group"
            onClick={closeMobileMenu}
          >
            <img
              src="/CineLogo.svg"
              alt={isAnimeMode ? 'AniTv+' : 'CineTv+'}
              className="w-7 h-7 sm:w-9 sm:h-9 object-contain shrink-0 transition-transform group-hover:scale-[1.03]"
            />
            <div className="flex items-baseline min-w-0">
              <span className="font-display font-extrabold text-sm xs:text-base sm:text-xl md:text-2xl tracking-tight uppercase text-ink dark:text-paper truncate">
                {isAnimeMode ? 'AniTv+' : 'CineTv+'}
              </span>
            </div>
          </Link>

          {/* Desktop Navigation - Center (Liquid Glass Segmented Track) */}
          <div
            ref={navTrackRef}
            className="hidden md:flex xl:absolute xl:left-1/2 xl:top-1/2 xl:-translate-x-1/2 xl:-translate-y-1/2 items-center justify-center gap-1 p-1 rounded-full liquid-glass-track"
          >
            <LiquidGlassPill pillState={navPill} className="rounded-full" />
            {navLinks.map((item) => {
              const active = isActive(item.path);
              return (
                <Link
                  key={item.path}
                  ref={setNavRef(item.path)}
                  to={item.path}
                  className={`relative z-10 flex items-center gap-1.5 h-8 px-3 lg:px-3.5 rounded-full text-xs lg:text-sm font-semibold transition-colors duration-300 whitespace-nowrap ${
                    active
                      ? 'text-paper dark:text-white'
                      : 'text-ink/70 dark:text-white/70 hover:text-ink dark:hover:text-white'
                  }`}
                >
                  {item.icon}
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </div>

          {/* Right Side - Responsive Uniform Controls */}
          <div className="flex items-center justify-end gap-1.5 sm:gap-2 min-w-0 shrink-0">
            <div
              className={`grid transition-[grid-template-columns,margin] duration-[380ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${
                isSearchOpen
                  ? 'grid-cols-[0fr] -mr-1.5 sm:-mr-2 pointer-events-none'
                  : 'grid-cols-[1fr] pointer-events-auto'
              }`}
              aria-hidden={isSearchOpen}
              inert={isSearchOpen}
            >
              <div
                className={`min-w-0 flex items-center gap-1.5 sm:gap-2 ${
                  isSearchOpen || isSearchAnimating ? 'overflow-hidden' : 'overflow-visible'
                }`}
              >
                <div className="shrink-0">
                  <AnimeToggle variant="pill" />
                </div>

                <InstallPWA variant="compact" />

                <div className="hidden xs:flex items-center shrink-0">
                  <ThemeToggle compact />
                </div>
              </div>
            </div>

            {/* Unified Morphing Expandable Search + External Close */}
            <div ref={searchWrapperRef} className="flex items-center shrink-0">
              <form
                onSubmit={(e) => {
                  if (!isSearchOpen) {
                    e.preventDefault();
                    setIsMobileMenuOpen(false);
                    updateSearchOpen(true);
                    if (searchFocusTimerRef.current) clearTimeout(searchFocusTimerRef.current);
                    searchFocusTimerRef.current = setTimeout(
                      () => searchInputRef.current?.focus({ preventScroll: true }),
                      180
                    );
                    return;
                  }
                  handleSearch(e);
                }}
                className={`search-capsule relative flex items-center justify-end h-8 sm:h-9 shrink-0 overflow-hidden rounded-full transition-[width,padding,border-color,background,box-shadow] duration-[380ms] ease-[cubic-bezier(0.22,1,0.36,1)] will-change-[width] ${
                  isSearchOpen
                    ? 'w-[min(190px,calc(100vw-176px))] xs:w-[215px] sm:w-[235px] xl:w-[245px] p-[3px]'
                    : 'w-8 sm:w-9 p-0'
                }`}
              >
                <input
                  id="global-search-input"
                  name="searchQuery"
                  ref={searchInputRef}
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Escape') {
                      updateSearchOpen(false);
                      setSearchQuery('');
                    }
                  }}
                  placeholder={isAnimeMode ? 'Search anime...' : 'Search...'}
                  aria-label={isAnimeMode ? 'Search anime' : 'Search movies and TV shows'}
                  className={`flex-1 h-full min-w-0 bg-transparent text-ink dark:text-paper placeholder-ink/45 dark:placeholder-white/40 text-xs sm:text-sm focus:outline-none focus-visible:outline-none transition-[opacity,padding] duration-200 ${
                    isSearchOpen
                      ? 'px-2 sm:px-2.5 opacity-100 delay-100 pointer-events-auto'
                      : 'px-0 opacity-0 pointer-events-none'
                  }`}
                  tabIndex={isSearchOpen ? 0 : -1}
                />

                <button
                  type="submit"
                  className={`h-full shrink-0 flex items-center justify-center cursor-pointer transition-[width,border-radius,color,background,box-shadow] duration-[380ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${
                    isSearchOpen
                      ? 'w-7 sm:w-8 rounded-full liquid-glass-surface !backdrop-blur-none text-paper dark:text-white hover:brightness-110'
                      : `w-full rounded-full ${
                          location.pathname.startsWith('/search')
                            ? 'liquid-glass-surface !backdrop-blur-none text-paper dark:text-white'
                            : 'text-ink dark:text-paper hover:text-terracotta dark:hover:text-[#E56347]'
                        }`
                  }`}
                  aria-label={isSearchOpen ? 'Submit search' : 'Search'}
                >
                  <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                  </svg>
                </button>
              </form>

              <div
                className={`hidden md:grid transition-[grid-template-columns,margin] duration-[380ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${
                  isSearchOpen
                    ? 'grid-cols-[1fr] ml-2 pointer-events-auto'
                    : 'grid-cols-[0fr] ml-0 pointer-events-none'
                }`}
                aria-hidden={!isSearchOpen}
              >
                <div
                  className={`min-w-0 py-1 -my-1 ${
                    !isSearchOpen || isSearchAnimating ? 'overflow-hidden' : 'overflow-visible'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => {
                      updateSearchOpen(false);
                      setSearchQuery('');
                    }}
                    className="w-9 h-9 rounded-full btn-liquid-glass flex items-center justify-center shrink-0 cursor-pointer"
                    tabIndex={isSearchOpen ? 0 : -1}
                    aria-label="Close search"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                </div>
              </div>
            </div>

            {/* Desktop User / Settings / Admin Section */}
            {isSignedIn ? (
              <div className="hidden md:flex items-center gap-2">
                {mongoUser?.role === 'admin' && (
                  <Link
                    to="/admin"
                    className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 ${
                      location.pathname.startsWith('/admin')
                        ? 'btn-liquid-primary'
                        : 'btn-liquid-glass'
                    }`}
                    aria-label="Admin Dashboard"
                    title="Admin Dashboard"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                    </svg>
                  </Link>
                )}
                <button
                  type="button"
                  onClick={handleSettingsToggle}
                  className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 cursor-pointer ${
                    location.pathname.includes('/settings')
                      ? 'btn-liquid-primary'
                      : 'btn-liquid-glass'
                  }`}
                  aria-label="Settings"
                  title="Settings"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                    <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                  </svg>
                </button>
                <div
                  className="clerk-glass-user relative w-9 h-9 rounded-full btn-liquid-glass flex items-center justify-center shrink-0 overflow-hidden cursor-pointer"
                  title="Account"
                >
                  <svg className="w-4 h-4 pointer-events-none" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                  </svg>
                  <div className="absolute inset-0">
                    <UserButton appearance={userButtonAppearance} />
                  </div>
                </div>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => navigate('/login')}
                className="hidden md:flex items-center justify-center h-9 px-4 rounded-full btn-liquid-primary font-mono text-xs font-bold shrink-0 whitespace-nowrap cursor-pointer"
              >
                Sign In
              </button>
            )}

            {/* Mobile Menu / Search Close Toggle */}
            <button
              ref={mobileToggleBtnRef}
              type="button"
              onClick={() => {
                if (isSearchOpen) {
                  updateSearchOpen(false);
                  setSearchQuery('');
                } else {
                  setIsMobileMenuOpen(!isMobileMenuOpen);
                }
              }}
              className="md:hidden w-8 h-8 sm:w-9 sm:h-9 rounded-full btn-liquid-glass flex items-center justify-center relative overflow-hidden shrink-0 cursor-pointer"
              aria-expanded={isMobileMenuOpen}
              aria-controls="mobile-nav-menu"
              aria-label={isSearchOpen ? 'Close search' : isMobileMenuOpen ? 'Close menu' : 'Toggle menu'}
            >
              <div className="relative w-5 h-5">
                <div className={`absolute inset-0 transition-all duration-200 ${isMobileMenuOpen || isSearchOpen ? 'opacity-0 scale-90 rotate-90' : 'opacity-100 scale-100 rotate-0'}`}>
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
                  </svg>
                </div>
                <div className={`absolute inset-0 transition-all duration-200 ${isMobileMenuOpen || isSearchOpen ? 'opacity-100 scale-100 rotate-0' : 'opacity-0 scale-90 -rotate-90'}`}>
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </div>
              </div>
            </button>
          </div>
        </div>

        {/* Mobile Menu Dropdown */}
        <div
          id="mobile-nav-menu"
          className={`md:hidden overflow-hidden transition-all duration-200 ease-in-out rounded-b-2xl ${
            isMobileMenuOpen
              ? 'max-h-[85vh] opacity-100 border-t border-ink/10 dark:border-white/10 bg-paper/95 dark:bg-obsidian/95 backdrop-blur-md px-2 pb-3 pointer-events-auto visible shadow-lg'
              : 'max-h-0 opacity-0 border-t-0 pointer-events-none invisible'
          }`}
        >
          <div className="pt-2 space-y-1 max-h-[calc(100vh-4rem)] overflow-y-auto">
            {navLinks.map((item) => {
              const active = isActive(item.path);
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  onClick={closeMobileMenu}
                  className={`flex items-center gap-2.5 py-2.5 px-3.5 rounded-full text-sm transition-colors ${
                    active
                      ? 'bg-ink text-paper dark:bg-terracotta dark:text-white font-semibold'
                      : 'text-ink/80 dark:text-white/80 hover:bg-bone dark:hover:bg-charcoal font-medium'
                  }`}
                >
                  {item.icon}
                  <span>{item.label}</span>
                </Link>
              );
            })}

            {isSignedIn ? (
              <>
                {mongoUser?.role === 'admin' && (
                  <Link
                    to="/admin"
                    onClick={closeMobileMenu}
                    className={`flex items-center gap-2.5 py-2.5 px-3.5 rounded-full text-sm transition-colors ${
                      location.pathname.startsWith('/admin')
                        ? 'bg-ink text-paper dark:bg-terracotta dark:text-white font-semibold'
                        : 'text-ink/80 dark:text-white/80 hover:bg-bone dark:hover:bg-charcoal font-medium'
                    }`}
                  >
                    <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                    </svg>
                    <span>Admin Panel</span>
                  </Link>
                )}

                <button
                  type="button"
                  onClick={handleSettingsToggle}
                  className={`w-full flex items-center gap-2.5 py-2.5 px-3.5 rounded-full text-sm text-left transition-colors cursor-pointer ${
                    location.pathname.includes('/settings')
                      ? 'bg-ink text-paper dark:bg-terracotta dark:text-white font-semibold'
                      : 'text-ink/80 dark:text-white/80 hover:bg-bone dark:hover:bg-charcoal font-medium'
                  }`}
                >
                  <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                    <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                  </svg>
                  <span>Settings</span>
                </button>

                <div className="border-t border-ink/10 dark:border-white/10 my-2 pt-2 px-3.5 flex items-center justify-between">
                  <span className="font-mono text-xs text-ink/60 dark:text-white/60 uppercase">Account</span>
                  <div
                    className="clerk-glass-user relative w-8 h-8 rounded-full btn-liquid-glass flex items-center justify-center shrink-0 overflow-hidden cursor-pointer"
                    title="Account"
                  >
                    <svg className="w-4 h-4 pointer-events-none" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                    </svg>
                    <div className="absolute inset-0">
                      <UserButton appearance={userButtonAppearance} />
                    </div>
                  </div>
                </div>
              </>
            ) : (
              <div className="border-t border-ink/10 dark:border-white/10 mt-2 pt-3 px-1">
                <button
                  type="button"
                  onClick={() => {
                    navigate('/login');
                    closeMobileMenu();
                  }}
                  className="w-full btn-liquid-primary py-2.5 px-4 rounded-full font-display font-bold text-xs uppercase tracking-wider cursor-pointer"
                >
                  Sign In
                </button>
              </div>
            )}

            {/* Theme Control on very small screens (< xs) */}
            <div className="xs:hidden border-t border-ink/10 dark:border-white/10 mt-2 pt-2.5 px-3.5">
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs text-ink/60 dark:text-white/60 uppercase">Theme</span>
                <ThemeToggle compact />
              </div>
            </div>
          </div>
        </div>
      </div>
    </nav>
  );
}

export default Navbar;
