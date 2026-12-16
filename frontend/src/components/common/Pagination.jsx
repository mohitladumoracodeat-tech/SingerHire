import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from './Button';

export function Pagination({
  currentPage = 1,
  totalPages = 1,
  totalItems,
  pageSize,
  onPageChange,
  className = '',
}) {
  if (totalPages <= 1) return null;

  const pages = Array.from({ length: totalPages }, (_, i) => i + 1);
  const hasRange = typeof totalItems === 'number' && typeof pageSize === 'number' && totalItems > 0;
  const start = hasRange ? (currentPage - 1) * pageSize + 1 : 0;
  const end = hasRange ? Math.min(currentPage * pageSize, totalItems) : 0;

  return (
    <div
      className={`flex flex-wrap items-center justify-between gap-3 ${className}`}
    >
      <p className="text-xs font-medium text-text-muted">
        {hasRange
          ? `Showing ${start}–${end} of ${totalItems} • Page ${currentPage} of ${totalPages}`
          : `Page ${currentPage} of ${totalPages}`}
      </p>
      <div className="flex items-center gap-1.5">
        <Button
          variant="outline"
          size="sm"
          disabled={currentPage <= 1}
          onClick={() => onPageChange?.(currentPage - 1)}
          leftIcon={ChevronLeft}
        >
          Prev
        </Button>
        {pages.map((page) => (
          <button
            key={page}
            type="button"
            onClick={() => onPageChange?.(page)}
            className={`h-8 min-w-8 rounded-[10px] px-2.5 text-xs font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/25 cursor-pointer ${
              page === currentPage
                ? 'bg-primary text-white shadow-xs'
                : 'border border-border bg-surface text-text-secondary hover:bg-elevated hover:text-text-main'
            }`}
          >
            {page}
          </button>
        ))}
        <Button
          variant="outline"
          size="sm"
          disabled={currentPage >= totalPages}
          onClick={() => onPageChange?.(currentPage + 1)}
          rightIcon={ChevronRight}
        >
          Next
        </Button>
      </div>
    </div>
  );
}
