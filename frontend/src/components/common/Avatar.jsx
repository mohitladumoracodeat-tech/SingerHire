const SIZE_CLASSES = {
  sm: 'h-8 w-8 text-xs',
  md: 'h-10 w-10 text-sm',
  lg: 'h-14 w-14 text-base',
  xl: 'h-20 w-20 text-xl',
};

export function Avatar({
  src,
  alt = '',
  name = '',
  size = 'md',
  className = '',
}) {
  const initials = name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('');

  if (src) {
    return (
      <img
        src={src}
        alt={alt || name}
        className={`rounded-full object-cover border border-border shrink-0 ${SIZE_CLASSES[size] || SIZE_CLASSES.md} ${className}`}
      />
    );
  }

  return (
    <div
      aria-label={name || alt}
      className={`inline-flex items-center justify-center rounded-full bg-primary/10 text-primary font-semibold border border-primary/20 shrink-0 ${SIZE_CLASSES[size] || SIZE_CLASSES.md} ${className}`}
    >
      {initials || '?'}
    </div>
  );
}
