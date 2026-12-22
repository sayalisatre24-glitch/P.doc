import { useEffect } from 'react';
import { AlertTriangle, X } from 'lucide-react';

interface ConfirmModalProps {
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  destructive?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmModal({
  open,
  title,
  description,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  destructive = false,
  onConfirm,
  onCancel,
}: ConfirmModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCancel();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onCancel]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-gutter-md bg-light-on-surface/50 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-modal-title"
    >
      <div className="w-full max-w-md rounded-lg bg-light-surface-card dark:bg-dark-surface-card border border-light-border dark:border-dark-border p-gutter-lg shadow-xl flex flex-col gap-gutter-md">
        <div className="flex items-start justify-between gap-gutter-md">
          <div className="flex items-center gap-gutter-sm">
            {destructive && (
              <div className="w-9 h-9 rounded-full bg-error-container text-on-error-container flex items-center justify-center shrink-0">
                <AlertTriangle className="w-4 h-4" aria-hidden="true" />
              </div>
            )}
            <h2
              id="confirm-modal-title"
              className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface"
            >
              {title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onCancel}
            aria-label="Close modal"
            className="text-light-on-surface-muted dark:text-dark-on-surface-muted hover:text-light-on-surface dark:hover:text-dark-on-surface"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <p className="font-body text-body-md text-light-on-surface-muted dark:text-dark-on-surface-muted">
          {description}
        </p>

        <div className="flex items-center justify-end gap-gutter-sm pt-gutter-sm border-t border-light-border dark:border-dark-border">
          <button
            type="button"
            onClick={onCancel}
            className="px-gutter-md py-2 rounded bg-light-surface-card dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface border border-light-border dark:border-dark-border font-label text-label-md hover:bg-light-surface-subtle dark:hover:bg-dark-surface-subtle transition-colors"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className={
              destructive
                ? 'px-gutter-md py-2 rounded bg-error text-on-error font-label text-label-md hover:opacity-95 transition-opacity'
                : 'px-gutter-md py-2 rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-md hover:opacity-95 transition-opacity'
            }
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
