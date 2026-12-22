import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';

type ToastVariant = 'success' | 'error' | 'info';

interface ToastState {
  id: number;
  message: string;
  variant: ToastVariant;
}

interface ToastContextValue {
  showToast: (message: string, variant?: ToastVariant) => void;
}

const ToastContext = createContext<ToastContextValue | undefined>(undefined);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<ToastState | null>(null);
  const timerRef = useRef<number | undefined>(undefined);

  const dismiss = useCallback(() => {
    setToast(null);
    if (timerRef.current) {
      window.clearTimeout(timerRef.current);
      timerRef.current = undefined;
    }
  }, []);

  const showToast = useCallback(
    (message: string, variant: ToastVariant = 'success') => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
      setToast({ id: Date.now(), message, variant });
      timerRef.current = window.setTimeout(() => {
        setToast(null);
        timerRef.current = undefined;
      }, 3000);
    },
    [],
  );

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
    };
  }, []);

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-6 right-6 z-50 max-w-sm px-gutter-md py-3 rounded-md bg-light-primary dark:bg-dark-surface-card text-light-on-primary dark:text-dark-on-surface border border-light-primary dark:border-dark-border shadow-md flex items-center gap-gutter-sm"
        >
          {toast.variant === 'error' ? (
            <AlertCircle className="w-4 h-4 text-error-container dark:text-error shrink-0" aria-hidden="true" />
          ) : toast.variant === 'info' ? (
            <Info className="w-4 h-4 text-light-accent dark:text-dark-accent shrink-0" aria-hidden="true" />
          ) : (
            <CheckCircle2 className="w-4 h-4 text-light-accent dark:text-dark-accent shrink-0" aria-hidden="true" />
          )}
          <span className="font-label text-label-md flex-1">{toast.message}</span>
          <button
            type="button"
            onClick={dismiss}
            aria-label="Dismiss notification"
            className="opacity-70 hover:opacity-100 transition-opacity"
          >
            <X className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>
      )}
    </ToastContext.Provider>
  );
}

export function useToast(): ToastContextValue {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used within ToastProvider');
  return ctx;
}
