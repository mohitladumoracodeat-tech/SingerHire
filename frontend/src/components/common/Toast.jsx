import {
  CheckCircle2,
  AlertCircle,
  AlertTriangle,
  Info,
  X,
} from 'lucide-react';

const TYPE_CONFIG = {
  success: {
    icon: CheckCircle2,
    classes: 'border-emerald-200 bg-emerald-50 text-success',
  },
  error: {
    icon: AlertCircle,
    classes: 'border-red-200 bg-red-50 text-danger',
  },
  warning: {
    icon: AlertTriangle,
    classes: 'border-amber-200 bg-amber-50 text-warning',
  },
  info: {
    icon: Info,
    classes: 'border-blue-200 bg-blue-50 text-primary',
  },
};

export function Toast({
  type = 'info',
  title,
  message,
  onClose,
  className = '',
}) {
  const cfg = TYPE_CONFIG[type] || TYPE_CONFIG.info;
  const Icon = cfg.icon;

  return (
    <div
      role="alert"
      className={`flex items-start gap-3 rounded-xl border p-4 shadow-sm ${cfg.classes} ${className}`}
    >
      <Icon className="h-5 w-5 shrink-0 mt-0.5" />
      <div className="flex-1 min-w-0">
        {title && <p className="text-sm font-semibold text-text-main">{title}</p>}
        {message && <p className="text-sm text-text-muted mt-0.5">{message}</p>}
      </div>
      {onClose && (
        <button
          type="button"
          onClick={onClose}
          aria-label="Dismiss notification"
          className="rounded-lg p-1 text-text-muted hover:text-text-main cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>
      )}
    </div>
  );
}
