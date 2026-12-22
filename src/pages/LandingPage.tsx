import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { BrandLogo } from '../components/BrandLogo';
import { ThemeToggle } from '../components/ThemeToggle';

export function LandingPage() {
  return (
    <div className="min-h-screen bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface flex flex-col">
      {/* Minimal Header */}
      <header className="bg-light-surface-card dark:bg-dark-surface-card border-b border-light-border dark:border-dark-border">
        <div className="max-w-5xl mx-auto px-gutter-md sm:px-gutter-xl h-16 flex items-center justify-between gap-gutter-md">
          <Link to="/" aria-label="P.doc Home">
            <BrandLogo />
          </Link>

          <div className="flex items-center gap-gutter-sm">
            <ThemeToggle compact />
            <Link
              to="/auth"
              className="inline-flex items-center px-gutter-md py-2 rounded bg-light-surface-card dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface border border-light-border dark:border-dark-border font-label text-label-md hover:bg-light-surface-subtle dark:hover:bg-dark-surface-subtle transition-colors"
            >
              Sign in
            </Link>
          </div>
        </div>
      </header>

      {/* Clean Centered Hero */}
      <main className="flex-1 flex items-center justify-center px-gutter-md sm:px-gutter-xl py-16 sm:py-24">
        <div className="w-full max-w-xl text-center flex flex-col items-center gap-gutter-lg">
          <BrandLogo size="lg" />

          <h1 className="font-display text-display-lg-mobile sm:text-display-lg text-light-on-surface dark:text-dark-on-surface text-balance">
            Your Documents, All in One Place.
          </h1>

          <p className="font-body text-body-lg text-light-on-surface-muted dark:text-dark-on-surface-muted max-w-md">
            Store, organize, preview, and download your personal PDFs and images in a simple, private space.
          </p>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-gutter-sm pt-gutter-xs w-full sm:w-auto">
            <Link
              to="/dashboard"
              className="inline-flex items-center justify-center gap-gutter-sm px-gutter-xl py-3 rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg hover:opacity-95 transition-opacity"
            >
              <span>Get Started</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </main>

      {/* Minimal Footer */}
      <footer className="border-t border-light-border dark:border-dark-border py-gutter-lg">
        <div className="max-w-5xl mx-auto px-gutter-md sm:px-gutter-xl flex items-center justify-between gap-gutter-md">
          <BrandLogo size="sm" />
          <p className="font-body text-body-sm text-light-on-surface-muted dark:text-dark-on-surface-muted">
            Personal document storage
          </p>
        </div>
      </footer>
    </div>
  );
}
