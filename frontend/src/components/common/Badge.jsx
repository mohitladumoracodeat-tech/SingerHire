const STATUS_STYLES = {
  draft: 'bg-slate-100 text-slate-700 border-slate-200',
  pending: 'bg-amber-50 text-warning border-amber-200',
  accepted: 'bg-emerald-50 text-success border-emerald-200',
  approved: 'bg-emerald-50 text-success border-emerald-200',
  completed: 'bg-blue-50 text-primary border-blue-200',
  rejected: 'bg-red-50 text-danger border-red-200',
  cancelled: 'bg-slate-100 text-text-muted border-slate-200',
  'changes requested': 'bg-violet-50 text-secondary border-violet-200',
  suspended: 'bg-red-50 text-danger border-red-200',
};

export function Badge({ status, children, className = '' }) {
  const key = (status || (typeof children === 'string' ? children : 'draft'))
    .toLowerCase()
    .trim();

  const style = STATUS_STYLES[key] || STATUS_STYLES.draft;

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium capitalize ${style} ${className}`}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current" />
      {children || status}
    </span>
  );
}
