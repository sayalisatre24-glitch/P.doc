import type { ReactNode } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  FolderOpen,
  Home,
  Layers,
  UploadCloud,
  User,
} from 'lucide-react';
import { useVault } from '../context/VaultContext';
import { BrandLogo } from './BrandLogo';
import { ThemeToggle } from './ThemeToggle';

interface AppShellProps {
  children: ReactNode;
  maxWidthClass?: string;
}

const navItems = [
  { label: 'Home', shortLabel: 'Home', to: '/dashboard', icon: Home },
  { label: 'Your Documents', shortLabel: 'Documents', to: '/documents', icon: FolderOpen },
  { label: 'Upload Documents', shortLabel: 'Upload', to: '/upload', icon: UploadCloud },
  { label: 'Merge PDFs', shortLabel: 'Merge', to: '/merge', icon: Layers },
  { label: 'Profile', shortLabel: 'Profile', to: '/settings', icon: User },
];

export function AppShell({ children, maxWidthClass = 'max-w-5xl' }: AppShellProps) {
  const location = useLocation();
  const { user } = useVault();

  const isNavActive = (to: string) => {
    if (to === '/documents') {
      return location.pathname === '/documents' || location.pathname.startsWith('/documents/');
    }
    return location.pathname === to;
  };

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface">
      {/* Mobile Header */}
      <header className="lg:hidden sticky top-0 z-30 h-14 px-gutter-md bg-light-surface-card dark:bg-dark-surface-card border-b border-light-border dark:border-dark-border flex items-center justify-between">
        <Link to="/" aria-label="P.doc Home">
          <BrandLogo size="sm" />
        </Link>
        <ThemeToggle compact />
      </header>

      {/* Desktop Left Sidebar */}
      <aside className="hidden lg:flex w-64 shrink-0 bg-light-surface-card dark:bg-dark-surface-card border-r border-light-border dark:border-dark-border flex-col justify-between sticky top-0 h-screen">
        <div className="p-gutter-lg flex flex-col gap-gutter-xl">
          <Link to="/" className="self-start">
            <BrandLogo />
          </Link>

          <nav className="flex flex-col gap-gutter-xs" aria-label="Main navigation">
            {navItems.map(({ label, to, icon: Icon }) => {
              const active = isNavActive(to);
              return (
                <Link
                  key={to}
                  to={to}
                  aria-current={active ? 'page' : undefined}
                  className={
                    active
                      ? 'flex items-center gap-gutter-md px-3 py-2.5 rounded bg-light-primary-container dark:bg-dark-primary-container text-light-on-primary-container dark:text-dark-on-primary-container font-label text-label-lg'
                      : 'flex items-center gap-gutter-md px-3 py-2.5 rounded text-light-on-surface-muted dark:text-dark-on-surface-muted hover:bg-light-surface-subtle dark:hover:bg-dark-surface-subtle hover:text-light-on-surface dark:hover:text-dark-on-surface font-label text-label-lg transition-colors duration-state-change'
                  }
                >
                  <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{label}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="p-gutter-lg border-t border-light-border dark:border-dark-border flex flex-col gap-gutter-md">
          <ThemeToggle />

          <Link
            to="/settings"
            className="flex items-center gap-gutter-md rounded-md -m-1.5 p-1.5 hover:bg-light-surface-subtle dark:hover:bg-dark-surface-subtle transition-colors duration-state-change"
          >
            <img
              src={user.avatarUrl}
              alt={user.fullName}
              className="w-9 h-9 rounded-full object-cover border border-light-border dark:border-dark-border shrink-0"
            />
            <div className="min-w-0 flex-1">
              <p className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface truncate">
                {user.fullName}
              </p>
              <p className="font-body text-body-sm text-light-on-surface-muted dark:text-dark-on-surface-muted truncate">
                {user.email}
              </p>
            </div>
          </Link>
        </div>
      </aside>

      {/* Main Content */}
      <main className={`flex-1 min-w-0 w-full p-gutter-md sm:p-gutter-xl lg:p-10 pb-24 lg:pb-16 ${maxWidthClass}`}>
        {children}
      </main>

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label="Mobile navigation"
        className="lg:hidden fixed bottom-0 inset-x-0 z-30 h-16 bg-light-surface-card dark:bg-dark-surface-card border-t border-light-border dark:border-dark-border grid grid-cols-5"
      >
        {navItems.map(({ shortLabel, to, icon: Icon }) => {
          const active = isNavActive(to);
          return (
            <Link
              key={to}
              to={to}
              aria-current={active ? 'page' : undefined}
              className={`flex flex-col items-center justify-center gap-1 transition-colors ${
                active
                  ? 'text-soft-blue dark:text-dark-accent'
                  : 'text-light-on-surface-muted dark:text-dark-on-surface-muted'
              }`}
            >
              <Icon className="w-5 h-5" aria-hidden="true" />
              <span className="font-label text-[11px] leading-none">{shortLabel}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
