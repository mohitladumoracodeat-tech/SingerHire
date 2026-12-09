import { Check, Clock } from 'lucide-react';

export function StatusTimeline({ steps = [], className = '' }) {
  return (
    <ol className={`space-y-4 ${className}`}>
      {steps.map((step, index) => {
        const isLast = index === steps.length - 1;
        const isDone = step.status === 'done';
        const isCurrent = step.status === 'current';

        return (
          <li key={step.title || index} className="relative flex gap-3.5">
            {!isLast && (
              <span
                className={`absolute left-3.5 top-7 bottom-[-16px] w-0.5 ${
                  isDone ? 'bg-success' : 'bg-border'
                }`}
              />
            )}
            <div
              className={`relative z-10 flex h-7 w-7 shrink-0 items-center justify-center rounded-full border ${
                isDone
                  ? 'border-success bg-success text-white'
                  : isCurrent
                    ? 'border-primary bg-primary/10 text-primary'
                    : 'border-border bg-surface text-text-muted'
              }`}
            >
              {isDone ? (
                <Check className="h-3.5 w-3.5" />
              ) : (
                <Clock className="h-3.5 w-3.5" />
              )}
            </div>
            <div className="pb-1">
              <p className="text-sm font-medium text-text-main">{step.title}</p>
              {step.timestamp && (
                <p className="text-xs text-text-muted mt-0.5">
                  {step.timestamp}
                </p>
              )}
              {step.description && (
                <p className="text-xs text-text-muted mt-1">
                  {step.description}
                </p>
              )}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
