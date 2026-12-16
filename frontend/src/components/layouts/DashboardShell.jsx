import { useEffect, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  Bell,
  ChevronLeft,
  ChevronRight,
  LogOut,
  Menu,
  Mic2,
  X,
} from 'lucide-react';
import { Avatar, Badge } from '../common';
import { useAuth } from '../../context/AuthContext';

export function DashboardShell({
  roleLabel = 'Dashboard',
  navItems = [],
  userName = 'Guest User',
  userSubtitle = '',
  statusBadge,
  headerExtra,
  showCollapsedTooltips = false,
  children,
}) {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const navigate = useNavigate();
  const { user, logout } = useAuth();

  const displayName = user?.name || userName;

  useEffect(() => {
    if (!mobileOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, [mobileOpen]);

  const handleLogout = async () => {
    await logout();
    setMobileOpen(false);
    setProfileOpen(false);
    navigate('/login');
  };

  const linkItems = navItems.filter((item) => item.action !== 'logout');
  const logoutItem = navItems.find((item) => item.action === 'logout');

  const renderNavLinks = (isMobile = false) => (
    <nav className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden [scrollbar-width:thin] space-y-1 px-3 py-4">
      {linkItems.map((item) => {
        const Icon = item.icon;
        return (
          <NavLink
            key={item.to}
            to={item.to}
            title={
              showCollapsedTooltips && collapsed && !isMobile
                ? item.label
                : undefined
            }
            onClick={() => isMobile && setMobileOpen(false)}
            className={({ isActive }) =>
              `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
                showCollapsedTooltips && collapsed && !isMobile
                  ? 'justify-center'
                  : ''
              } ${
                isActive
                  ? 'bg-primary-container text-primary font-semibold'
                  : 'text-text-muted hover:bg-slate-100 hover:text-text-main'
              }`
            }
          >
            {Icon && <Icon className="h-4 w-4 shrink-0" />}
            {(!collapsed || isMobile) && (
              <span className="truncate">{item.label}</span>
            )}
          </NavLink>
        );
      })}
    </nav>
  );

  const renderSidebarFooter = (isMobile = false) => {
    if (!logoutItem) return null;
    const Icon = logoutItem.icon;
    return (
      <div className="shrink-0 border-t border-border p-3 bg-surface">
        <button
          type="button"
          onClick={handleLogout}
          title={
            showCollapsedTooltips && collapsed && !isMobile
              ? logoutItem.label
              : undefined
          }
          className={`w-full flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-danger hover:bg-red-50 transition-colors cursor-pointer ${
            showCollapsedTooltips && collapsed && !isMobile
              ? 'justify-center'
              : ''
          }`}
        >
          {Icon && <Icon className="h-4 w-4 shrink-0" />}
          {(!collapsed || isMobile) && <span>{logoutItem.label}</span>}
        </button>
      </div>
    );
  };

  return (
    <div className="min-h-screen flex bg-background text-text-main">
      {/* Desktop Fixed Sidebar */}
      <aside
        className={`hidden lg:flex lg:fixed lg:inset-y-0 lg:left-0 z-30 h-[100dvh] overflow-hidden flex-col border-r border-border bg-surface transition-all duration-200 shrink-0 ${
          collapsed ? 'w-20' : 'w-64'
        }`}
      >
        <div className="h-16 shrink-0 flex items-center justify-between px-4 border-b border-border">
          <Link to="/" className="flex items-center gap-2.5 min-w-0">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary text-white">
              <Mic2 className="h-5 w-5" />
            </div>
            {!collapsed && (
              <span className="text-base font-bold tracking-tight text-text-main truncate">
                SingerHire
              </span>
            )}
          </Link>
          <button
            type="button"
            onClick={() => setCollapsed((prev) => !prev)}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="rounded-lg p-1.5 text-text-muted hover:bg-slate-100 hover:text-text-main cursor-pointer"
          >
            {collapsed ? (
              <ChevronRight className="h-4 w-4" />
            ) : (
              <ChevronLeft className="h-4 w-4" />
            )}
          </button>
        </div>

        {renderNavLinks(false)}
        {renderSidebarFooter(false)}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden bg-slate-900/40 backdrop-blur-[2px]"
          onClick={() => setMobileOpen(false)}
        >
          <aside
            className="fixed inset-y-0 left-0 h-[100dvh] overflow-hidden w-72 bg-surface border-r border-border shadow-xl flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="h-16 shrink-0 flex items-center justify-between px-4 border-b border-border">
              <Link
                to="/"
                onClick={() => setMobileOpen(false)}
                className="flex items-center gap-2.5"
              >
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-white">
                  <Mic2 className="h-5 w-5" />
                </div>
                <span className="text-base font-bold text-text-main">
                  SingerHire
                </span>
              </Link>
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                aria-label="Close navigation"
                className="rounded-lg p-1.5 text-text-muted hover:bg-slate-100 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            {renderNavLinks(true)}
            {renderSidebarFooter(true)}
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div
        className={`flex-1 flex flex-col min-w-0 transition-all duration-200 ${
          collapsed ? 'lg:pl-20' : 'lg:pl-64'
        }`}
      >
        <header className="sticky top-0 z-30 h-16 border-b border-border bg-surface/95 backdrop-blur-xs px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation"
              className="lg:hidden rounded-xl p-2 text-text-muted hover:bg-slate-100 hover:text-text-main cursor-pointer"
            >
              <Menu className="h-5 w-5" />
            </button>
            <h2 className="text-base sm:text-lg font-semibold text-text-main truncate">
              {roleLabel}
            </h2>
            {statusBadge && <Badge status={statusBadge} />}
          </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            {headerExtra}

            {/* Notifications */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setNotifOpen((prev) => !prev);
                  setProfileOpen(false);
                }}
                aria-label="Notifications"
                className="relative rounded-xl p-2 text-text-muted hover:bg-slate-100 hover:text-text-main cursor-pointer"
              >
                <Bell className="h-5 w-5" />
                <span className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-primary" />
              </button>
              {notifOpen && (
                <div className="absolute right-0 mt-2 w-72 rounded-2xl border border-border bg-surface shadow-lg p-3 z-40">
                  <p className="text-xs font-semibold text-text-main px-2 py-1">
                    Notifications
                  </p>
                  <div className="mt-1 space-y-1 text-xs text-text-muted">
                    <div className="rounded-xl p-2 hover:bg-elevated transition-colors">
                      Welcome to SingerHire! Your workspace is ready.
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Profile Menu */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setProfileOpen((prev) => !prev);
                  setNotifOpen(false);
                }}
                className="flex items-center gap-2.5 rounded-xl p-1 pr-2 hover:bg-slate-100 transition-colors cursor-pointer"
              >
                <Avatar name={displayName} size="sm" />
                <div className="hidden sm:block text-left">
                  <p className="text-xs font-semibold text-text-main leading-tight">
                    {displayName}
                  </p>
                  {userSubtitle && (
                    <p className="text-[11px] text-text-muted leading-tight">
                      {userSubtitle}
                    </p>
                  )}
                </div>
              </button>
              {profileOpen && (
                <div className="absolute right-0 mt-2 w-48 rounded-2xl border border-border bg-surface shadow-lg p-1.5 z-40">
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="w-full flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium text-danger hover:bg-red-50 transition-colors cursor-pointer"
                  >
                    <LogOut className="h-4 w-4" />
                    Logout
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
