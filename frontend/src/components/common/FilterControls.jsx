import { RotateCcw } from 'lucide-react';
import { Button } from './Button';

export function FilterControls({
  children,
  onReset,
  hasActiveFilters = false,
  className = '',
}) {
  return (
    <div
      className={`flex flex-wrap items-center gap-3 rounded-2xl border border-border bg-surface p-4 ${className}`}
    >
      <div className="flex flex-1 flex-wrap items-center gap-3 min-w-0">
        {children}
      </div>
      {onReset && hasActiveFilters && (
        <Button
          variant="ghost"
          size="sm"
          leftIcon={RotateCcw}
          onClick={onReset}
        >
          Reset
        </Button>
      )}
    </div>
  );
}
