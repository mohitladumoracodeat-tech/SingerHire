export function SectionHeader({
  title,
  description,
  action,
  className = '',
}) {
  return (
    <div
      className={`flex flex-col sm:flex-row sm:items-end justify-between gap-2 mb-4 ${className}`}
    >
      <div>
        <h2 className="text-lg font-semibold text-text-main">{title}</h2>
        {description && (
          <p className="text-sm text-text-muted mt-0.5">{description}</p>
        )}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}
