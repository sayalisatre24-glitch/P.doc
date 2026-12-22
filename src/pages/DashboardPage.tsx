import { Link } from 'react-router-dom';
import { FolderOpen, UploadCloud } from 'lucide-react';
import { AppShell } from '../components/AppShell';
import { useVault } from '../context/VaultContext';

export function DashboardPage() {
  const { documents, isDocumentsLoading } = useVault();
  const isEmpty = !isDocumentsLoading && documents.length === 0;

  return (
    <AppShell maxWidthClass="max-w-3xl">
      <div className="flex flex-col gap-gutter-xl">
        {/* Welcome Message */}
        <section className="flex flex-col gap-gutter-xs">
          <h1 className="font-headline text-display-md-mobile sm:text-display-md text-light-on-surface dark:text-dark-on-surface">
            Welcome back! 👋
          </h1>
          <p className="font-body text-body-lg text-light-on-surface-muted dark:text-dark-on-surface-muted">
            Your personal documents are all in one place.
          </p>
        </section>

        {/* Total Documents Card */}
        <section className="bg-light-surface-card dark:bg-dark-surface-card border border-light-border dark:border-dark-border rounded-lg p-gutter-lg sm:p-gutter-xl shadow-sm flex items-center justify-between gap-gutter-md">
          <div className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-lg text-light-on-surface-muted dark:text-dark-on-surface-muted">
              Total Documents
            </span>
            <p className="font-headline text-display-lg-mobile sm:text-display-lg text-light-on-surface dark:text-dark-on-surface tabular-nums">
              {isDocumentsLoading ? '—' : documents.length}
            </p>
          </div>
          <div className="w-14 h-14 rounded-lg bg-light-accent-container dark:bg-dark-accent-container text-soft-blue dark:text-dark-accent flex items-center justify-center shrink-0">
            <FolderOpen className="w-7 h-7" aria-hidden="true" />
          </div>
        </section>

        {/* Quick Actions */}
        <section className="flex flex-col gap-gutter-sm">
          <h2 className="font-label text-label-md text-light-on-surface-muted dark:text-dark-on-surface-muted uppercase tracking-wider">
            Quick Actions
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
            <Link
              to="/upload"
              className="inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-3.5 rounded-lg bg-light-primary dark:bg-dark-accent text-light-on-primary dark:text-dark-on-accent font-label text-label-lg hover:opacity-95 transition-opacity"
            >
              <UploadCloud className="w-5 h-5" aria-hidden="true" />
              <span>Upload Document</span>
            </Link>
            <Link
              to="/documents"
              className="inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-3.5 rounded-lg bg-light-surface-card dark:bg-dark-surface-card text-light-on-surface dark:text-dark-on-surface border border-light-border dark:border-dark-border hover:border-light-accent dark:hover:border-dark-accent font-label text-label-lg transition-colors"
            >
              <FolderOpen className="w-5 h-5 text-soft-blue dark:text-dark-accent" aria-hidden="true" />
              <span>View Documents</span>
            </Link>
          </div>
        </section>

        {/* Empty State (shown only when document count is zero) */}
        {isEmpty && (
          <section className="bg-light-surface-card dark:bg-dark-surface-card border border-dashed border-light-border-strong dark:border-dark-border-strong rounded-lg p-gutter-lg sm:p-gutter-xl text-center flex flex-col items-center gap-gutter-xs">
            <p className="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface">
              Your document space is ready!
            </p>
            <p className="font-body text-body-md text-light-on-surface-muted dark:text-dark-on-surface-muted">
              Upload your first document to get started.
            </p>
          </section>
        )}
      </div>
    </AppShell>
  );
}
