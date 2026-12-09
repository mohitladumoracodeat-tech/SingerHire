import { useRef, useState } from 'react';
import { Image as ImageIcon, Trash2, Upload } from 'lucide-react';
import { Button } from './Button';

const ACCEPTED_TYPES = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
const MAX_SIZE_BYTES = 2 * 1024 * 1024; // 2 MB

export function ImageUploadField({
  label,
  value = '',
  fileName = '',
  onChange,
  disabled = false,
  aspectClass = 'h-32 w-32',
  helperText = 'JPG, JPEG, PNG or WEBP (max 2 MB)',
}) {
  const inputRef = useRef(null);
  const [error, setError] = useState('');

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError('');

    if (!ACCEPTED_TYPES.includes(file.type)) {
      setError('Please select a JPG, JPEG, PNG, or WEBP image.');
      e.target.value = '';
      return;
    }

    if (file.size > MAX_SIZE_BYTES) {
      setError('Image size must be 2 MB or less.');
      e.target.value = '';
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      onChange?.({
        dataUrl: typeof reader.result === 'string' ? reader.result : '',
        fileName: file.name,
      });
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  return (
    <div className="space-y-2">
      {label && (
        <label className="block text-sm font-medium text-text-main">
          {label}
        </label>
      )}

      <div className="flex flex-col sm:flex-row sm:items-center gap-4 rounded-xl border border-border bg-background p-3.5">
        <div
          className={`${aspectClass} shrink-0 overflow-hidden rounded-xl border border-border bg-surface flex items-center justify-center`}
        >
          {value ? (
            <img
              src={value}
              alt={fileName || label || 'Uploaded preview'}
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="flex flex-col items-center gap-1 text-text-muted p-2 text-center">
              <ImageIcon className="h-6 w-6" />
              <span className="text-[11px]">No image</span>
            </div>
          )}
        </div>

        <div className="flex-1 min-w-0 space-y-2">
          <p className="text-xs font-medium text-text-main truncate">
            {fileName || (value ? 'Saved image' : 'No file selected')}
          </p>
          <p className="text-xs text-text-muted">{helperText}</p>

          <input
            ref={inputRef}
            type="file"
            accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
            disabled={disabled}
            onChange={handleFileChange}
            className="hidden"
          />

          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              leftIcon={Upload}
              disabled={disabled}
              onClick={() => inputRef.current?.click()}
            >
              {value ? 'Replace Image' : 'Choose Image'}
            </Button>
            {value && !disabled && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                leftIcon={Trash2}
                onClick={() => onChange?.({ dataUrl: '', fileName: '' })}
              >
                Remove
              </Button>
            )}
          </div>
        </div>
      </div>

      {error && <p className="text-xs font-medium text-danger">{error}</p>}
    </div>
  );
}
