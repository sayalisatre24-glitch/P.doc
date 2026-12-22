import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  CheckCircle2,
  KeyRound,
  Lock,
  LogOut,
  Moon,
  ShieldCheck,
  Sun,
  User,
} from 'lucide-react';
import { AppShell } from '../components/AppShell';
import { StatusBanner } from '../components/StatusBanner';
import { useTheme } from '../context/ThemeContext';
import { useToast } from '../context/ToastContext';
import { useVault } from '../context/VaultContext';
import { formatDate } from '../services/vaultService';

export function SettingsPage() {
  const { user, updateProfile, signOut } = useVault();
  const { theme, setTheme } = useTheme();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState(user.fullName);
  const [email, setEmail] = useState(user.email);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [profileSaved, setProfileSaved] = useState(false);

  const handleSaveProfile = (e: FormEvent) => {
    e.preventDefault();
    if (!fullName.trim() || !email.trim()) return;
    updateProfile({ fullName: fullName.trim(), email: email.trim() });
    setProfileSaved(true);
    showToast('Profile settings saved');
  };

  const handlePasswordSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (newPassword.length < 8) {
      showToast('New password must be at least 8 characters', 'error');
      return;
    }
    setCurrentPassword('');
    setNewPassword('');
    showToast('Password updated for your vault');
  };

  const handleSignOut = async () => {
    await signOut();
    showToast('Signed out safely', 'info');
    navigate('/auth');
  };

  return (
    <AppShell maxWidthClass="max-w-4xl">
      <div className="flex flex-col gap-gutter-xl">
        <div className="flex flex-col gap-gutter-xs">
          <h1 className="font-headline text-headline-lg text-light-on-surface dark:text-dark-on-surface">
            Profile
          </h1>
          <p className="font-body text-body-md text-light-on-surface-muted dark:text-dark-on-surface-muted">
            Manage your P.doc profile, appearance, and account preferences.
          </p>
        </div>

        {profileSaved && (
          <StatusBanner
            variant="success"
            message="Your profile details have been updated."
            onDismiss={() => setProfileSaved(false)}
          />
        )}

        {/* Profile Card */}
        <section className="bg-light-surface-card dark:bg-dark-surface-card border border-light-border dark:border-dark-border rounded-lg p-gutter-lg sm:p-gutter-xl shadow-sm flex flex-col gap-gutter-lg">
          <div className="flex items-center gap-gutter-sm">
            <User className="w-5 h-5 text-light-accent dark:text-dark-accent" aria-hidden="true" />
            <h2 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">
              Profile Information
            </h2>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center gap-gutter-md">
            <img
              src={user.avatarUrl}
              alt={user.fullName}
              className="w-16 h-16 rounded-full object-cover border border-light-border dark:border-dark-border shrink-0"
            />
            <div className="flex flex-col gap-0.5">
              <p className="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface">
                {user.fullName}
              </p>
              <p className="font-body text-body-sm text-light-on-surface-muted dark:text-dark-on-surface-muted">
                Member since {formatDate(user.memberSince)} · {user.encryptionAlgorithm}
              </p>
            </div>
          </div>

          <form onSubmit={handleSaveProfile} className="flex flex-col gap-gutter-md">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
                  Full name
                </span>
                <input
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  required
                  className="w-full px-gutter-md py-2.5 rounded bg-light-surface-card dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface border border-light-border dark:border-dark-border font-body text-body-md focus:border-light-accent focus:ring-2 focus:ring-light-accent/20 focus:outline-none"
                />
              </label>

              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
                  Email address
                </span>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  className="w-full px-gutter-md py-2.5 rounded bg-light-surface-card dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface border border-light-border dark:border-dark-border font-body text-body-md focus:border-light-accent focus:ring-2 focus:ring-light-accent/20 focus:outline-none"
                />
              </label>
            </div>

            <div className="flex justify-end pt-gutter-xs">
              <button
                type="submit"
                className="inline-flex items-center gap-gutter-xs px-gutter-lg py-2.5 rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-md hover:opacity-95 transition-opacity"
              >
                <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                <span>Save Changes</span>
              </button>
            </div>
          </form>
        </section>

        {/* Appearance Card */}
        <section className="bg-light-surface-card dark:bg-dark-surface-card border border-light-border dark:border-dark-border rounded-lg p-gutter-lg sm:p-gutter-xl shadow-sm flex flex-col gap-gutter-md">
          <h2 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">
            Appearance
          </h2>
          <p className="font-body text-body-md text-light-on-surface-muted dark:text-dark-on-surface-muted">
            Choose how P.doc looks across all pages on this device.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
            <button
              type="button"
              onClick={() => setTheme('light')}
              className={`p-gutter-md rounded-md border flex items-center gap-gutter-md text-left transition-colors ${
                theme === 'light'
                  ? 'border-light-accent bg-light-accent-container text-light-on-accent-container'
                  : 'border-light-border dark:border-dark-border bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface'
              }`}
            >
              <Sun className="w-5 h-5 shrink-0" aria-hidden="true" />
              <div>
                <p className="font-title text-title-md">Light Mode</p>
                <p className="font-body text-body-sm opacity-80">Bright off-white canvas</p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setTheme('dark')}
              className={`p-gutter-md rounded-md border flex items-center gap-gutter-md text-left transition-colors ${
                theme === 'dark'
                  ? 'border-dark-accent bg-dark-accent-container text-dark-on-accent-container'
                  : 'border-light-border dark:border-dark-border bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface'
              }`}
            >
              <Moon className="w-5 h-5 shrink-0" aria-hidden="true" />
              <div>
                <p className="font-title text-title-md">Dark Mode</p>
                <p className="font-body text-body-sm opacity-80">Deep navy low-glare canvas</p>
              </div>
            </button>
          </div>
        </section>

        {/* Security & Encryption Card */}
        <section className="bg-light-surface-card dark:bg-dark-surface-card border border-light-border dark:border-dark-border rounded-lg p-gutter-lg sm:p-gutter-xl shadow-sm flex flex-col gap-gutter-lg">
          <div className="flex items-center gap-gutter-sm">
            <ShieldCheck className="w-5 h-5 text-light-accent dark:text-dark-accent" aria-hidden="true" />
            <h2 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">
              Security & Encryption
            </h2>
          </div>

          <div className="divide-y divide-light-border dark:divide-dark-border">
            <div className="py-gutter-md flex items-center justify-between gap-gutter-md">
              <div>
                <p className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                  Two-factor authentication
                </p>
                <p className="font-body text-body-sm text-light-on-surface-muted dark:text-dark-on-surface-muted">
                  Require a verification step when unlocking your vault on new devices.
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={user.twoFactorEnabled}
                onClick={() => {
                  const next = !user.twoFactorEnabled;
                  updateProfile({ twoFactorEnabled: next });
                  showToast(`Two-factor authentication ${next ? 'enabled' : 'disabled'}`);
                }}
                className={`relative inline-flex h-6 w-11 shrink-0 rounded-full transition-colors ${
                  user.twoFactorEnabled
                    ? 'bg-light-primary dark:bg-dark-accent'
                    : 'bg-light-border-strong dark:bg-dark-border-strong'
                }`}
              >
                <span
                  className={`inline-block h-5 w-5 rounded-full bg-white shadow transform transition-transform mt-0.5 ${
                    user.twoFactorEnabled ? 'translate-x-5' : 'translate-x-0.5'
                  }`}
                />
              </button>
            </div>

            <div className="py-gutter-md flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-md">
              <div>
                <p className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                  Auto-lock timeout
                </p>
                <p className="font-body text-body-sm text-light-on-surface-muted dark:text-dark-on-surface-muted">
                  Lock session automatically after inactivity.
                </p>
              </div>
              <select
                value={user.autoLockMinutes}
                onChange={(e) => {
                  updateProfile({ autoLockMinutes: Number(e.target.value) });
                  showToast('Auto-lock timer updated');
                }}
                className="px-gutter-md py-2 rounded bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border font-body text-body-md"
              >
                <option value={5}>5 minutes</option>
                <option value={15}>15 minutes</option>
                <option value={30}>30 minutes</option>
                <option value={60}>1 hour</option>
              </select>
            </div>
          </div>

          <form
            onSubmit={handlePasswordSubmit}
            className="pt-gutter-md border-t border-light-border dark:border-dark-border flex flex-col gap-gutter-md"
          >
            <div className="flex items-center gap-gutter-xs">
              <KeyRound className="w-4 h-4 text-light-on-surface-muted dark:text-dark-on-surface-muted" aria-hidden="true" />
              <h3 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                Change Password
              </h3>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
              <input
                type="password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                placeholder="Current password"
                className="w-full px-gutter-md py-2.5 rounded bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border font-body text-body-md focus:border-light-accent focus:ring-2 focus:ring-light-accent/20 focus:outline-none"
              />
              <input
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="New password (min 8 chars)"
                className="w-full px-gutter-md py-2.5 rounded bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border font-body text-body-md focus:border-light-accent focus:ring-2 focus:ring-light-accent/20 focus:outline-none"
              />
            </div>
            <div className="flex justify-end">
              <button
                type="submit"
                className="inline-flex items-center gap-gutter-xs px-gutter-md py-2 rounded bg-light-surface-card dark:bg-dark-surface border border-light-border dark:border-dark-border text-light-on-surface dark:text-dark-on-surface font-label text-label-md hover:bg-light-surface-subtle dark:hover:bg-dark-surface-subtle transition-colors"
              >
                <Lock className="w-4 h-4" aria-hidden="true" />
                <span>Update Password</span>
              </button>
            </div>
          </form>
        </section>

        {/* Sign Out */}
        <section className="bg-light-surface-card dark:bg-dark-surface-card border border-light-border dark:border-dark-border rounded-lg p-gutter-lg shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-md">
          <div>
            <h2 className="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface">
              Lock & Sign Out
            </h2>
            <p className="font-body text-body-sm text-light-on-surface-muted dark:text-dark-on-surface-muted">
              Sign out of P.doc on this browser and return to the login screen.
            </p>
          </div>
          <button
            type="button"
            onClick={handleSignOut}
            className="inline-flex items-center justify-center gap-gutter-xs px-gutter-lg py-2.5 rounded border border-error/30 text-error hover:bg-error-container/50 font-label text-label-md transition-colors self-start sm:self-auto"
          >
            <LogOut className="w-4 h-4" aria-hidden="true" />
            <span>Sign Out</span>
          </button>
        </section>
      </div>
    </AppShell>
  );
}
