import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { Menu, Mic2, User, X } from 'lucide-react';
import { Button } from '../common';
import { useAuth } from '../../context/AuthContext';
import { getDashboardPathByRole } from '../../utils/auth';

const CURRENT_YEAR = new Date().getFullYear();

const AUTH_ROUTES = ['/login', '/register', '/register/singer', '/forgot-password'];
const NO_NAVBAR_ROUTES = ['/login', '/register', '/register/singer'];

const NAV_LINKS = [
  { to: '/', label: 'Home' },
  { to: '/explore-singers', label: 'Explore Singers' },
  { to: '/how-it-works', label: 'How It Works' },
  { to: '/about', label: 'About Us' },
  { to: '/contact', label: 'Contact' },
];

export function PublicLayout({ children }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolledState, setScrolledState] = useState(false);
  const { pathname } = useLocation();
  const { user, isAuthenticated } = useAuth();
  const isHome = pathname === '/';
  const isAuthPage = AUTH_ROUTES.some(
    (route) => pathname === route || pathname.startsWith(`${route}/`)
  );
  const hideNavbar = NO_NAVBAR_ROUTES.some(
    (route) => pathname === route || pathname.startsWith(`${route}/`)
  );
  const isScrolled = !hideNavbar && scrolledState;
  const profilePath = getDashboardPathByRole(user?.role);

  useEffect(() => {
    if (hideNavbar) return;

    const handleScroll = () => {
      setScrolledState(window.scrollY > 24);
    };

    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, [hideNavbar]);

  return (
    <div className="min-h-screen flex flex-col bg-background text-text-main">
      {/* Header */}
      {!hideNavbar && (
        <header
          className={`z-40 transition-[background-color,box-shadow] duration-500 ease-out ${
            isScrolled
              ? `${
                  isHome ? 'fixed top-0 left-0 right-0' : 'sticky top-0'
                } pointer-events-none bg-transparent shadow-none px-3`
              : isHome
                ? 'fixed top-0 left-0 right-0 bg-white/85 backdrop-blur-md shadow-[0_1px_0_0_rgba(226,232,240,0.75)]'
                : 'sticky top-0 bg-surface/95 backdrop-blur-xs shadow-[0_1px_0_0_rgba(226,232,240,0.9)]'
          }`}
        >
          <div
            className={`mx-auto w-full h-16 flex items-center transition-[max-width,background-color,box-shadow,border-radius,padding] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
              isScrolled
                ? 'pointer-events-auto max-w-[600px] bg-white/95 backdrop-blur-md rounded-b-2xl shadow-[0_8px_24px_rgba(15,23,42,0.06)] px-2 sm:px-5 justify-center gap-0'
                : 'max-w-7xl px-3 sm:px-6 lg:px-8 justify-between gap-4'
            }`}
          >
            <div
              className={`shrink-0 overflow-hidden transition-[max-width,opacity] duration-300 ease-out ${
                isScrolled
                  ? 'max-w-0 opacity-0 pointer-events-none'
                  : 'max-w-[200px] opacity-100'
              }`}
            >
              <Link to="/" className="flex items-center gap-2.5 whitespace-nowrap">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-white">
                  <Mic2 className="h-5 w-5" />
                </div>
                <span className="text-lg font-bold tracking-tight text-text-main">
                  SingerHire
                </span>
              </Link>
            </div>

            {/* Navigation Links: Always visible when scrolled (only these 5 links), desktop-only (lg+) at top */}
            <nav
              aria-label="Primary navigation"
              className={
                isScrolled
                  ? 'flex flex-wrap sm:flex-nowrap items-center justify-center gap-0.5 sm:gap-1.5 max-w-full'
                  : 'hidden lg:flex items-center gap-1'
              }
            >
              {NAV_LINKS.map((link) => (
                <NavLink
                  key={link.to}
                  to={link.to}
                  end={link.to === '/'}
                  className={({ isActive }) =>
                    `whitespace-nowrap rounded-xl font-medium transition-colors duration-200 ${
                      isScrolled
                        ? 'px-2 sm:px-3.5 py-1.5 sm:py-2 text-[11px] sm:text-sm'
                        : 'px-3.5 py-2 text-sm'
                    } ${
                      isActive
                        ? 'bg-primary/10 text-primary'
                        : 'text-text-secondary hover:text-text-main hover:bg-elevated'
                    }`
                  }
                >
                  {link.label}
                </NavLink>
              ))}
            </nav>

            {/* Desktop Auth Actions (smoothly collapsed when scrolled) */}
            <div
              className={`hidden lg:flex items-center gap-2.5 shrink-0 overflow-hidden transition-[max-width,opacity] duration-300 ease-out ${
                isScrolled
                  ? 'max-w-0 opacity-0 pointer-events-none'
                  : 'max-w-[220px] opacity-100'
              }`}
            >
              {isAuthenticated && user ? (
                <Link to={profilePath}>
                  <Button variant="primary" size="sm" leftIcon={User}>
                    Profile
                  </Button>
                </Link>
              ) : (
                !isAuthPage && (
                  <>
                    <Link to="/login">
                      <Button variant="ghost" size="sm">
                        Login
                      </Button>
                    </Link>
                    <Link to="/register">
                      <Button variant="primary" size="sm">
                        Register
                      </Button>
                    </Link>
                  </>
                )
              )}
            </div>

            {/* Mobile Menu Button (hidden when scrolled) */}
            {!isScrolled && (
              <button
                type="button"
                onClick={() => setMobileOpen((prev) => !prev)}
                aria-label="Toggle menu"
                className="lg:hidden rounded-xl p-2 text-text-muted hover:bg-elevated hover:text-text-main transition-colors cursor-pointer"
              >
                {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
              </button>
            )}
          </div>

          {/* Mobile Navigation Drawer (only when not scrolled) */}
          {!isScrolled && mobileOpen && (
            <div className="lg:hidden border-t border-border bg-surface px-4 py-4 space-y-2">
              {NAV_LINKS.map((link) => (
                <NavLink
                  key={link.to}
                  to={link.to}
                  end={link.to === '/'}
                  onClick={() => setMobileOpen(false)}
                  className={({ isActive }) =>
                    `block px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                      isActive
                        ? 'bg-primary/10 text-primary'
                        : 'text-text-secondary hover:bg-elevated hover:text-text-main'
                    }`
                  }
                >
                  {link.label}
                </NavLink>
              ))}
              {isAuthenticated && user ? (
                <div className="pt-3 border-t border-border">
                  <Link to={profilePath} onClick={() => setMobileOpen(false)}>
                    <Button variant="primary" size="sm" leftIcon={User} className="w-full">
                      Profile
                    </Button>
                  </Link>
                </div>
              ) : (
                !isAuthPage && (
                  <div className="pt-3 border-t border-border flex items-center gap-2">
                    <Link to="/login" className="flex-1" onClick={() => setMobileOpen(false)}>
                      <Button variant="outline" size="sm" className="w-full">
                        Login
                      </Button>
                    </Link>
                    <Link to="/register" className="flex-1" onClick={() => setMobileOpen(false)}>
                      <Button variant="primary" size="sm" className="w-full">
                        Register
                      </Button>
                    </Link>
                  </div>
                )
              )}
            </div>
          )}
        </header>
      )}

      {/* Main Content */}
      <main className="flex-1">{children || <Outlet />}</main>

      {/* Footer */}
      {!isAuthPage && <footer className="border-t border-border bg-surface mt-4">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-5 sm:py-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 sm:gap-6">
            <div className="space-y-2">
              <div className="flex items-center gap-2.5">
                <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-primary text-white">
                  <Mic2 className="h-4 w-4" />
                </div>
                <span className="text-base font-bold text-text-main">
                  SingerHire
                </span>
              </div>
              <p className="text-sm text-text-muted leading-relaxed">
                Discover, audition, and hire verified live singers for weddings,
                corporate events, concerts, and private celebrations.
              </p>
            </div>

            <div>
              <h4 className="text-sm font-semibold text-text-main mb-2">
                Quick Links
              </h4>
              <ul className="space-y-2 text-sm text-text-muted">
                <li><Link to="/" className="hover:text-primary">Home</Link></li>
                <li><Link to="/explore-singers" className="hover:text-primary">Explore Singers</Link></li>
                <li><Link to="/how-it-works" className="hover:text-primary">How It Works</Link></li>
                <li><Link to="/about" className="hover:text-primary">About Us</Link></li>
                <li><Link to="/contact" className="hover:text-primary">Contact</Link></li>
              </ul>
            </div>

            <div>
              <h4 className="text-sm font-semibold text-text-main mb-3">
                Explore Categories
              </h4>
              <ul className="space-y-2 text-sm text-text-muted">
                <li><Link to="/explore-singers" className="hover:text-primary">Bollywood &amp; Playback</Link></li>
                <li><Link to="/explore-singers" className="hover:text-primary">Sufi &amp; Ghazal</Link></li>
                <li><Link to="/explore-singers" className="hover:text-primary">Classical Vocalists</Link></li>
                <li><Link to="/explore-singers" className="hover:text-primary">Indie Pop &amp; Acoustic</Link></li>
              </ul>
            </div>

            <div>
              <h4 className="text-sm font-semibold text-text-main mb-3">
                Contact Us
              </h4>
              <ul className="space-y-2 text-sm text-text-muted">
                <li>hello@singerhire.com</li>
                <li>+91 98765 43210</li>
                <li>Mumbai, Maharashtra, India</li>
              </ul>
              <div className="mt-4 flex items-center gap-3 text-xs font-medium text-text-muted">
                <a href="#instagram" className="hover:text-primary">Instagram</a>
                <span>•</span>
                <a href="#youtube" className="hover:text-primary">YouTube</a>
                <span>•</span>
                <a href="#linkedin" className="hover:text-primary">LinkedIn</a>
              </div>
            </div>
          </div>

          <div className="mt-5 pt-4 border-t border-border flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-text-muted">
            <p>© {CURRENT_YEAR} SingerHire. All rights reserved.</p>
            <div className="flex items-center gap-4">
              <Link to="/terms" className="hover:text-text-main">Terms of Service</Link>
              <Link to="/privacy" className="hover:text-text-main">Privacy Policy</Link>
            </div>
          </div>
        </div>
      </footer>}
    </div>
  );
}
