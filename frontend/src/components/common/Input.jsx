import { useState, forwardRef } from 'react';
import { Eye, EyeOff } from 'lucide-react';

export const Input = forwardRef(function Input(
  {
    label,
    id,
    type = 'text',
    placeholder,
    helperText,
    error,
    disabled = false,
    leftIcon: LeftIcon,
    className = '',
    ...props
  },
  ref
) {
  const [showPassword, setShowPassword] = useState(false);
  const isPassword = type === 'password';
  const inputType = isPassword && showPassword ? 'text' : type;

  return (
    <div className={`w-full ${className}`}>
      {label && (
        <label
          htmlFor={id}
          className="block text-sm font-medium text-text-main mb-1.5"
        >
          {label}
        </label>
      )}
      <div className="relative">
        {LeftIcon && (
          <LeftIcon className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-text-muted" />
        )}
        <input
          ref={ref}
          id={id}
          type={inputType}
          disabled={disabled}
          placeholder={placeholder}
          aria-invalid={Boolean(error)}
          className={`w-full h-10 rounded-xl border bg-surface text-sm text-text-main placeholder:text-text-muted/70 transition-colors focus:outline-none focus:ring-4 disabled:bg-slate-100 disabled:text-text-muted disabled:cursor-not-allowed ${
            LeftIcon ? 'pl-10' : 'pl-3.5'
          } ${isPassword ? 'pr-10' : 'pr-3.5'} ${
            error
              ? 'border-danger focus:border-danger focus:ring-danger/15'
              : 'border-border focus:border-primary focus:ring-primary/15'
          }`}
          {...props}
        />
        {isPassword && (
          <button
            type="button"
            tabIndex={-1}
            disabled={disabled}
            onClick={() => setShowPassword((prev) => !prev)}
            aria-label={showPassword ? 'Hide password' : 'Show password'}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-text-muted hover:text-text-main cursor-pointer disabled:cursor-not-allowed"
          >
            {showPassword ? (
              <EyeOff className="h-4 w-4" />
            ) : (
              <Eye className="h-4 w-4" />
            )}
          </button>
        )}
      </div>
      {error ? (
        <p className="mt-1.5 text-xs font-medium text-danger">{error}</p>
      ) : (
        helperText && (
          <p className="mt-1.5 text-xs text-text-muted">{helperText}</p>
        )
      )}
    </div>
  );
});
