import { Loader2 } from 'lucide-react';

const VARIANT_CLASSES = {
  primary:
    'bg-primary text-white shadow-xs enabled:hover:bg-blue-700 enabled:hover:shadow-sm enabled:active:scale-[0.98] focus-visible:ring-primary/35',
  secondary:
    'bg-secondary text-white shadow-xs enabled:hover:bg-violet-700 enabled:hover:shadow-sm enabled:active:scale-[0.98] focus-visible:ring-secondary/35',
  outline:
    'border border-border bg-transparent text-text-main enabled:hover:bg-primary/5 enabled:hover:border-primary/60 enabled:hover:text-primary enabled:active:scale-[0.98] focus-visible:ring-primary/25',
  ghost:
    'bg-transparent text-text-secondary enabled:hover:bg-elevated enabled:hover:text-text-main enabled:active:scale-[0.98] focus-visible:ring-primary/25',
  danger:
    'bg-danger text-white shadow-xs enabled:hover:bg-red-700 enabled:hover:shadow-sm enabled:active:scale-[0.98] focus-visible:ring-danger/35',
};

const SIZE_CLASSES = {
  sm: 'h-8 px-3 text-xs gap-1.5 rounded-[10px]',
  md: 'h-10 px-4 text-sm gap-2 rounded-xl',
  lg: 'h-12 px-6 text-base gap-2.5 rounded-xl',
};

export function Button({
  children,
  variant = 'primary',
  size = 'md',
  type = 'button',
  loading = false,
  disabled = false,
  leftIcon: LeftIcon,
  rightIcon: RightIcon,
  className = '',
  onClick,
  ...props
}) {
  const isDisabled = disabled || loading;

  return (
    <button
      type={type}
      disabled={isDisabled}
      onClick={onClick}
      className={`inline-flex items-center justify-center font-medium transition-all duration-200 focus-visible:outline-none focus-visible:ring-4 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${VARIANT_CLASSES[variant] || VARIANT_CLASSES.primary} ${SIZE_CLASSES[size] || SIZE_CLASSES.md} ${className}`}
      {...props}
    >
      {loading ? (
        <Loader2 className="h-4 w-4 animate-spin shrink-0" />
      ) : (
        LeftIcon && <LeftIcon className="h-4 w-4 shrink-0" />
      )}
      <span>{children}</span>
      {!loading && RightIcon && <RightIcon className="h-4 w-4 shrink-0" />}
    </button>
  );
}
