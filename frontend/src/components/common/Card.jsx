export function Card({
  title,
  subtitle,
  icon: Icon,
  headerAction,
  footer,
  hoverable = false,
  padding = 'md',
  children,
  className = '',
}) {
  const padClasses = {
    none: '',
    sm: 'p-4',
    md: 'p-6',
    lg: 'p-8',
  };

  return (
    <div
      className={`rounded-2xl border border-border bg-surface shadow-xs transition-all duration-150 ${
        hoverable ? 'hover:shadow-md hover:border-slate-300' : ''
      } ${className}`}
    >
      {(title || subtitle || Icon || headerAction) && (
        <div className="flex items-start justify-between gap-4 border-b border-border px-6 py-4">
          <div className="flex items-center gap-3 min-w-0">
            {Icon && (
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <Icon className="h-5 w-5" />
              </div>
            )}
            <div className="min-w-0">
              {title && (
                <h3 className="text-sm sm:text-base font-semibold text-text-main leading-snug">
                  {title}
                </h3>
              )}
              {subtitle && (
                <p className="text-xs text-text-muted mt-0.5 leading-snug">
                  {subtitle}
                </p>
              )}
            </div>
          </div>
          {headerAction && <div className="shrink-0">{headerAction}</div>}
        </div>
      )}
      <div className={padClasses[padding] || padClasses.md}>{children}</div>
      {footer && (
        <div className="border-t border-border bg-slate-50/60 px-6 py-3.5 rounded-b-2xl">
          {footer}
        </div>
      )}
    </div>
  );
}
