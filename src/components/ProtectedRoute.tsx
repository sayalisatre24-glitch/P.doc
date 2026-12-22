import { Navigate, useLocation } from 'react-router-dom';
import type { ReactNode } from 'react';
import { useVault } from '../context/VaultContext';

export function ProtectedRoute({ children }: { children: ReactNode }) {
  const { isAuthenticated, isAuthReady } = useVault();
  const location = useLocation();

  if (!isAuthReady) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-light-surface dark:bg-dark-surface text-light-on-surface-muted dark:text-dark-on-surface-muted font-body text-body-md">
        Loading your P.doc session...
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/auth" state={{ from: location.pathname + location.search }} replace />;
  }

  return <>{children}</>;
}
