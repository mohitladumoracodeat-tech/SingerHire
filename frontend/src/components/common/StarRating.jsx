import { Star } from 'lucide-react';

export function StarRating({
  rating = 0,
  max = 5,
  reviewCount,
  interactive = false,
  onChange,
  size = 'sm',
  className = '',
}) {
  const iconSize = size === 'lg' ? 'h-5 w-5' : 'h-4 w-4';
  const hasNoReviews = !interactive && typeof reviewCount === 'number' && reviewCount === 0;

  if (hasNoReviews) {
    return (
      <div className={`inline-flex items-center gap-1.5 ${className}`}>
        <Star className={`${iconSize} fill-slate-200 text-slate-300`} />
        <span className="text-xs text-text-muted">No reviews yet</span>
      </div>
    );
  }

  return (
    <div className={`inline-flex items-center gap-1.5 ${className}`}>
      <div className="flex items-center gap-0.5">
        {Array.from({ length: max }, (_, i) => {
          const starValue = i + 1;
          const filled = starValue <= Math.round(rating);
          return (
            <button
              key={starValue}
              type="button"
              disabled={!interactive}
              onClick={() => interactive && onChange?.(starValue)}
              aria-label={`Rate ${starValue} out of ${max}`}
              className={`${
                interactive ? 'cursor-pointer hover:scale-110 transition-transform' : 'cursor-default'
              }`}
            >
              <Star
                className={`${iconSize} ${
                  filled
                    ? 'fill-amber-400 text-amber-400'
                    : 'fill-slate-200 text-slate-300'
                }`}
              />
            </button>
          );
        })}
      </div>
      {rating > 0 && (
        <span className="text-xs font-semibold text-text-main">
          {Number(rating).toFixed(1)}
        </span>
      )}
      {typeof reviewCount === 'number' && (
        <span className="text-xs text-text-muted">
          ({reviewCount} {reviewCount === 1 ? 'Review' : 'Reviews'})
        </span>
      )}
    </div>
  );
}
