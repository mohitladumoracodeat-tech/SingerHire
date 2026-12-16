import { useState, useRef, useEffect } from 'react';
import { ChevronDown, X, Check, Search } from 'lucide-react';

export function Select({
  label,
  options = [],
  value,
  onChange,
  multiple = false,
  searchable = true,
  placeholder = 'Select an option...',
  error,
  helperText,
  disabled = false,
  className = '',
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const containerRef = useRef(null);

  useEffect(() => {
    function handleClickOutside(e) {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const filtered = options.filter((opt) =>
    opt.label.toLowerCase().includes(query.toLowerCase())
  );

  const selectedValues = multiple
    ? Array.isArray(value)
      ? value
      : []
    : value !== undefined && value !== null && value !== ''
      ? [value]
      : [];

  const toggleOption = (optValue) => {
    if (disabled) return;
    if (multiple) {
      const next = selectedValues.includes(optValue)
        ? selectedValues.filter((v) => v !== optValue)
        : [...selectedValues, optValue];
      onChange?.(next);
    } else {
      onChange?.(optValue);
      setOpen(false);
      setQuery('');
    }
  };

  const handleClear = (e) => {
    e.stopPropagation();
    onChange?.(multiple ? [] : '');
  };

  const getLabel = (val) =>
    options.find((o) => o.value === val)?.label ?? val;

  return (
    <div ref={containerRef} className={`relative w-full ${className}`}>
      {label && (
        <label className="block text-sm font-medium text-text-main mb-1.5">
          {label}
        </label>
      )}
      <div
        role="button"
        tabIndex={disabled ? -1 : 0}
        onClick={() => !disabled && setOpen((prev) => !prev)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            if (!disabled) setOpen((prev) => !prev);
          }
        }}
        className={`min-h-10 w-full rounded-xl border bg-surface px-3 py-1.5 flex items-center justify-between gap-2 text-sm transition-colors ${
          disabled
            ? 'bg-slate-100 text-text-muted cursor-not-allowed'
            : 'cursor-pointer'
        } ${
          error
            ? 'border-danger focus:ring-danger/15'
            : open
              ? 'border-primary ring-4 ring-primary/15'
              : 'border-border hover:border-slate-300'
        }`}
      >
        <div className="flex flex-wrap items-center gap-1.5 flex-1 min-w-0">
          {selectedValues.length === 0 ? (
            <span className="text-text-muted/70 truncate">{placeholder}</span>
          ) : multiple ? (
            selectedValues.map((val) => (
              <span
                key={val}
                className="inline-flex items-center gap-1 rounded-lg bg-primary/10 text-primary px-2 py-0.5 text-xs font-medium"
              >
                {getLabel(val)}
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    toggleOption(val);
                  }}
                  className="hover:text-blue-800 cursor-pointer"
                  aria-label={`Remove ${getLabel(val)}`}
                >
                  <X className="h-3 w-3" />
                </button>
              </span>
            ))
          ) : (
            <span className="text-text-main truncate">
              {getLabel(selectedValues[0])}
            </span>
          )}
        </div>
        <div className="flex items-center gap-1 shrink-0">
          {selectedValues.length > 0 && !disabled && (
            <button
              type="button"
              onClick={handleClear}
              aria-label="Clear selection"
              className="p-0.5 text-text-muted hover:text-text-main cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
          <ChevronDown
            className={`h-4 w-4 text-text-muted transition-transform ${
              open ? 'rotate-180' : ''
            }`}
          />
        </div>
      </div>

      {open && (
        <div className="absolute z-40 mt-1.5 w-full rounded-2xl border border-border bg-surface shadow-lg overflow-hidden">
          {searchable && (
            <div className="p-2 border-b border-border flex items-center gap-2">
              <Search className="h-4 w-4 text-text-muted shrink-0" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search options..."
                className="w-full text-sm text-text-main placeholder:text-text-muted/70 focus:outline-none bg-transparent"
              />
            </div>
          )}
          <ul className="max-h-56 overflow-y-auto py-1">
            {filtered.length === 0 ? (
              <li className="px-3 py-2 text-xs text-text-muted text-center">
                No matching options
              </li>
            ) : (
              filtered.map((opt) => {
                const isSelected = selectedValues.includes(opt.value);
                return (
                  <li
                    key={opt.value}
                    onClick={() => toggleOption(opt.value)}
                    className={`px-3 py-2 text-sm flex items-center justify-between cursor-pointer transition-colors ${
                      isSelected
                        ? 'bg-primary/10 text-primary font-medium'
                        : 'text-text-main hover:bg-slate-50'
                    }`}
                  >
                    <span>{opt.label}</span>
                    {isSelected && <Check className="h-4 w-4 text-primary" />}
                  </li>
                );
              })
            )}
          </ul>
        </div>
      )}

      {error ? (
        <p className="mt-1.5 text-xs font-medium text-danger">{error}</p>
      ) : (
        helperText && (
          <p className="mt-1.5 text-xs text-text-muted">{helperText}</p>
        )
      )}
    </div>
  );
}
