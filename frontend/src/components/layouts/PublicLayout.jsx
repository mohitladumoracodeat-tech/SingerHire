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
  const profileLabel =
    user?.role === 'admin'
      ? 'Admin'
      : user?.role === 'singer'
        ? 'Singer'
        : 'User';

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
    <div className="min-h-screen flex flex-col bg-background text-text-main overflow-x-hidden">
      {/* Header — permanently fixed Dynamic Island */}
      {!hideNavbar && (
        <header className="fixed top-3 left-1/2 -translate-x-1/2 z-40 w-[calc(100%-1.5rem)] sm:w-[calc(100%-3rem)] pointer-events-none flex flex-col items-center">
          <div
            className={`pointer-events-auto w-full h-14 flex items-center bg-white/95 backdrop-blur-xl rounded-full ring-1 ring-slate-200/80 shadow-[0_12px_32px_rgba(15,23,42,0.10),0_2px_8px_rgba(37,99,235,0.06)] transition-[max-width,padding,background-color,box-shadow] duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] ${
              isScrolled
                ? 'max-w-[340px] sm:max-w-[540px] px-2 sm:px-3 justify-center'
                : 'max-w-7xl px-2 sm:px-4 justify-between'
            }`}
          >
            <div
              className={`shrink-0 overflow-hidden transition-[max-width,opacity] duration-300 ease-out ${
                isScrolled
                  ? 'max-w-0 opacity-0 pointer-events-none'
                  : 'max-w-[200px] lg:w-[190px] opacity-100'
              }`}
            >
              <Link to="/" className="flex items-center gap-2.5 whitespace-nowrap">
                <div className="flex h-9 w-9 items-center justify-center rounded-full bg-primary text-white">
                  <Mic2 className="h-5 w-5" />
                </div>
                <span className="text-lg font-bold tracking-tight text-text-main">
                  SingerHire
                </span>
              </Link>
            </div>

            {/* Navigation Links: Fixed height & vertical alignment in both states */}
            <nav
              aria-label="Primary navigation"
              className={
                isScrolled
                  ? 'flex items-center justify-center gap-0.5 sm:gap-1.5'
                  : 'hidden lg:flex items-center justify-center gap-1.5'
              }
            >
              {NAV_LINKS.map((link) => (
                <NavLink
                  key={link.to}
                  to={link.to}
                  end={link.to === '/'}
                  className={({ isActive }) =>
                    `inline-flex items-center whitespace-nowrap rounded-full py-2 leading-none font-medium transition-colors duration-200 ${
                      isScrolled
                        ? 'px-1.5 sm:px-3.5 text-[10px] sm:text-sm'
                        : 'px-3.5 text-sm'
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

            {/* Desktop Auth Actions (smoothly collapsed into Dynamic Island when scrolled) */}
            <div
              className={`hidden lg:flex items-center justify-end gap-2.5 shrink-0 overflow-hidden transition-[max-width,opacity] duration-300 ease-out ${
                isScrolled
                  ? 'max-w-0 opacity-0 pointer-events-none'
                  : 'max-w-[200px] lg:w-[190px] opacity-100'
              }`}
            >
              {isAuthenticated && user ? (
                <Link to={profilePath}>
                  <Button variant="primary" size="sm" leftIcon={User} className="rounded-full">
                    {profileLabel}
                  </Button>
                </Link>
              ) : (
                !isAuthPage && (
                  <>
                    <Link to="/login">
                      <Button variant="ghost" size="sm" className="rounded-full">
                        Login
                      </Button>
                    </Link>
                    <Link to="/register">
                      <Button variant="primary" size="sm" className="rounded-full">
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
                className="lg:hidden rounded-full p-2 text-text-muted hover:bg-elevated hover:text-text-main transition-colors cursor-pointer"
              >
                {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
              </button>
            )}
          </div>

          {/* Mobile Navigation Drawer (only when not scrolled) */}
          {!isScrolled && mobileOpen && (
            <div className="lg:hidden pointer-events-auto mt-2 w-full max-w-7xl rounded-3xl bg-white/95 backdrop-blur-xl ring-1 ring-slate-200/80 shadow-xl px-4 py-4 space-y-2">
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
                      {profileLabel}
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
      <main className={`flex-1 ${!hideNavbar && !isHome ? 'pt-[76px]' : ''}`}>
        {children || <Outlet />}
      </main>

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
