import { Link } from 'react-router-dom';
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';

interface StatusBannerProps {
  variant: 'success' | 'error' | 'info';
  message: string;
  actionLabel?: string;
  actionTo?: string;
  onDismiss?: () => void;
  className?: string;
}

export function StatusBanner({
  variant,
  message,
  actionLabel,
  actionTo,
  onDismiss,
  className = '',
}: StatusBannerProps) {
  const styles =
    variant === 'success'
      ? 'bg-success-container text-on-success-container'
      : variant === 'error'
        ? 'bg-error-container text-on-error-container'
        : 'bg-light-accent-container dark:bg-dark-accent-container text-light-on-accent-container dark:text-dark-on-accent-container';

  const Icon =
    variant === 'success' ? CheckCircle2 : variant === 'error' ? AlertCircle : Info;

  return (
    <div
      role={variant === 'error' ? 'alert' : 'status'}
      className={`p-gutter-md rounded-md flex items-center justify-between gap-gutter-md ${styles} ${className}`}
    >
      <div className="flex items-center gap-gutter-sm min-w-0">
        <Icon className="w-5 h-5 shrink-0" aria-hidden="true" />
        <p className="font-body text-body-md">{message}</p>
      </div>
      <div className="flex items-center gap-gutter-sm shrink-0">
        {actionLabel && actionTo && (
          <Link to={actionTo} className="font-label text-label-md underline">
            {actionLabel}
          </Link>
        )}
        {onDismiss && (
          <button
            type="button"
            onClick={onDismiss}
            aria-label="Dismiss message"
            className="opacity-70 hover:opacity-100 transition-opacity"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        )}
      </div>
    </div>
  );
}
