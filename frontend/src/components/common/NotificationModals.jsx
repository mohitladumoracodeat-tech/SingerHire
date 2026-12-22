import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowUpRight,
  Bell,
  CalendarCheck,
  CheckCheck,
  CreditCard,
  HelpCircle,
  Loader2,
  RefreshCw,
  ShieldCheck,
  X,
} from 'lucide-react';
import { Badge } from './Badge';
import { Button } from './Button';

export function formatNotificationDate(raw) {
  if (!raw) return '';
  const d = new Date(raw);
  if (Number.isNaN(d.getTime())) return String(raw);
  return d.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function getNotificationMeta(type = '') {
  const t = String(type).toLowerCase();
  if (t.includes('payment')) {
    return { label: 'Payment', icon: CreditCard, tint: 'bg-emerald-50 text-emerald-700' };
  }
  if (t.includes('booking') || t.includes('hiring')) {
    return { label: 'Booking', icon: CalendarCheck, tint: 'bg-primary-container text-primary' };
  }
  if (t.includes('support')) {
    return { label: 'Support', icon: HelpCircle, tint: 'bg-amber-50 text-amber-700' };
  }
  if (t.includes('approval') || t.includes('admin') || t.includes('security')) {
    return { label: 'Account', icon: ShieldCheck, tint: 'bg-secondary-container text-secondary' };
  }
  return { label: 'System', icon: Bell, tint: 'bg-slate-100 text-slate-700' };
}

export function NotificationDetailModal({
  notification,
  onClose,
  onNavigate,
  isMarkingRead = false,
  markError = '',
}) {
  useEffect(() => {
    if (!notification) return;
    const handleKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener('keydown', handleKey);
    };
  }, [notification, onClose]);

  if (!notification) return null;

  const isRead = Boolean(notification.is_read || notification.isRead);
  const meta = getNotificationMeta(notification.type);
  const Icon = meta.icon;

  return createPortal(
    <div
      className="fixed inset-0 z-[10000] flex items-center justify-center bg-slate-900/55 backdrop-blur-[3px] p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="notif-detail-title"
    >
      <div
        className="w-full max-w-lg max-h-[85vh] flex flex-col rounded-2xl border border-border bg-surface shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 px-5 py-4 border-b border-border bg-background/60">
          <div className="flex items-start gap-3 min-w-0">
            <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${meta.tint}`}>
              <Icon className="h-5 w-5" />
            </span>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[11px] font-semibold uppercase tracking-wide text-text-muted">
                  {meta.label}
                </span>
                <Badge variant={isRead ? 'neutral' : 'primary'}>
                  {isRead ? 'Read' : isMarkingRead ? 'Marking read...' : 'Unread'}
                </Badge>
              </div>
              <h3
                id="notif-detail-title"
                className="mt-1 text-base font-bold text-text-main break-words"
              >
                {notification.title}
              </h3>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close notification details"
            className="rounded-lg p-1.5 text-text-muted hover:bg-slate-100 hover:text-text-main cursor-pointer shrink-0"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
          <p className="text-sm leading-relaxed text-text-secondary whitespace-pre-wrap break-words">
            {notification.message}
          </p>

          <div className="rounded-xl border border-border bg-background px-3.5 py-2.5 text-xs text-text-muted flex flex-wrap items-center justify-between gap-2">
            <span>Received: {formatNotificationDate(notification.createdAt || notification.created_at)}</span>
            {notification.type && (
              <span className="font-mono text-[11px] text-text-secondary">{notification.type}</span>
            )}
          </div>

          {markError && (
            <div
              role="alert"
              className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs text-rose-700"
            >
              {markError}
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2.5 px-5 py-3.5 border-t border-border bg-background/40">
          {notification.link && (
            <Button
              variant="primary"
              size="sm"
              rightIcon={ArrowUpRight}
              onClick={() => onNavigate?.(notification.link)}
            >
              Open Related Page
            </Button>
          )}
          <Button variant="outline" size="sm" onClick={onClose}>
            Close
          </Button>
        </div>
      </div>
    </div>,
    document.body
  );
}

export function AllNotificationsModal({
  isOpen,
  onClose,
  notifications = [],
  loading = false,
  error = '',
  onRefresh,
  onMarkAllRead,
  onSelectNotification,
  markingAll = false,
}) {
  const [filter, setFilter] = useState('all'); // all | unread | read

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener('keydown', handleKey);
    };
  }, [isOpen, onClose]);

  const unreadCount = useMemo(
    () => notifications.filter((n) => !n.is_read && !n.isRead).length,
    [notifications]
  );

  const filtered = useMemo(() => {
    if (filter === 'unread') {
      return notifications.filter((n) => !n.is_read && !n.isRead);
    }
    if (filter === 'read') {
      return notifications.filter((n) => Boolean(n.is_read || n.isRead));
    }
    return notifications;
  }, [notifications, filter]);

  if (!isOpen) return null;

  return createPortal(
    <div
      className="fixed inset-0 z-[9999] flex items-center justify-center bg-slate-900/55 backdrop-blur-[3px] p-3 sm:p-6"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="all-notif-title"
    >
      <div
        className="w-full max-w-[900px] max-h-[90vh] sm:max-h-[85vh] flex flex-col rounded-2xl border border-border bg-surface shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="shrink-0 flex items-center justify-between gap-3 px-5 py-4 border-b border-border bg-background/60">
          <div>
            <h2 id="all-notif-title" className="text-lg font-bold text-text-main">
              All Notifications
            </h2>
            <p className="text-xs text-text-muted mt-0.5 tabular-nums">
              {notifications.length} total • {unreadCount} unread
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close all notifications"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-border bg-surface text-text-secondary hover:bg-slate-100 hover:text-text-main focus:outline-none focus:ring-2 focus:ring-primary/40 transition-colors cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Filters & Actions */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3 border-b border-border bg-surface">
          <div className="flex items-center gap-1.5" role="tablist" aria-label="Notification filters">
            {[
              { id: 'all', label: `All (${notifications.length})` },
              { id: 'unread', label: `Unread (${unreadCount})` },
              { id: 'read', label: `Read (${notifications.length - unreadCount})` },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={filter === tab.id}
                onClick={() => setFilter(tab.id)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                  filter === tab.id
                    ? 'bg-primary text-white shadow-xs'
                    : 'border border-border bg-background text-text-secondary hover:bg-elevated'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              leftIcon={RefreshCw}
              disabled={loading}
              onClick={onRefresh}
            >
              Refresh
            </Button>
            {unreadCount > 0 && (
              <Button
                variant="primary"
                size="sm"
                leftIcon={CheckCheck}
                disabled={markingAll}
                onClick={onMarkAllRead}
              >
                {markingAll ? 'Marking...' : 'Mark all as read'}
              </Button>
            )}
          </div>
        </div>

        {/* List */}
        <div className="flex-1 overflow-y-auto p-4 space-y-2">
          {loading ? (
            <div className="py-16 flex flex-col items-center justify-center gap-2 text-sm text-text-muted">
              <Loader2 className="h-6 w-6 animate-spin text-primary" />
              <span>Loading notifications...</span>
            </div>
          ) : error ? (
            <div className="py-12 px-4 text-center space-y-3">
              <p className="text-sm text-rose-700">{error}</p>
              <Button variant="outline" size="sm" onClick={onRefresh}>
                Try Again
              </Button>
            </div>
          ) : filtered.length === 0 ? (
            <div className="py-16 text-center space-y-2">
              <Bell className="mx-auto h-9 w-9 text-slate-300" />
              <p className="text-sm font-semibold text-text-main">
                {filter === 'unread'
                  ? 'No unread notifications'
                  : filter === 'read'
                    ? 'No read notifications yet'
                    : 'No notifications yet'}
              </p>
              <p className="text-xs text-text-muted">
                Updates about bookings, payments, approvals, and support will appear here.
              </p>
            </div>
          ) : (
            filtered.map((n) => {
              const isRead = Boolean(n.is_read || n.isRead);
              const meta = getNotificationMeta(n.type);
              const Icon = meta.icon;
              return (
                <button
                  key={n.id}
                  type="button"
                  onClick={() => onSelectNotification(n)}
                  className={`w-full text-left flex items-start gap-3 rounded-xl border p-3.5 transition-colors cursor-pointer ${
                    isRead
                      ? 'border-border bg-surface hover:bg-slate-50'
                      : 'border-primary/25 bg-primary-container/35 hover:bg-primary-container/60'
                  }`}
                >
                  <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${meta.tint}`}>
                    <Icon className="h-4 w-4" />
                  </span>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <p
                        className={`text-sm truncate ${
                          isRead ? 'font-normal text-text-main' : 'font-semibold text-text-main'
                        }`}
                      >
                        {n.title}
                      </p>
                      <div className="flex items-center gap-1.5 shrink-0">
                        {!isRead && (
                          <span
                            className="h-2.5 w-2.5 rounded-full bg-primary"
                            aria-label="Unread"
                          />
                        )}
                        <span className="text-[11px] text-text-muted whitespace-nowrap">
                          {formatNotificationDate(n.createdAt || n.created_at)}
                        </span>
                      </div>
                    </div>
                    <p className="text-xs text-text-muted mt-1 line-clamp-2 break-words">
                      {n.message}
                    </p>
                  </div>
                </button>
              );
            })
          )}
        </div>
      </div>
    </div>,
    document.body
  );
}
