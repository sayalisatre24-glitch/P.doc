import { useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowLeft, Eye, EyeOff } from 'lucide-react';
import { BrandLogo } from '../components/BrandLogo';
import { StatusBanner } from '../components/StatusBanner';
import { ThemeToggle } from '../components/ThemeToggle';
import { useToast } from '../context/ToastContext';
import { useVault } from '../context/VaultContext';

type AuthMode = 'login' | 'signup' | 'forgot';

export function AuthPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const location = useLocation();
  const navigate = useNavigate();

  const initialMode: AuthMode =
    searchParams.get('mode') === 'signup' ? 'signup' : 'login';

  const [mode, setMode] = useState<AuthMode>(initialMode);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const { signIn, signUp, resetPassword } = useVault();
  const { showToast } = useToast();

  const redirectTo =
    (location.state as { from?: string } | null)?.from || '/dashboard';

  const switchMode = (nextMode: AuthMode) => {
    setMode(nextMode);
    setError(null);
    setSuccess(null);
    if (nextMode === 'signup') {
      setSearchParams({ mode: 'signup' });
    } else {
      setSearchParams({});
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      setError('Please enter your email address.');
      return;
    }

    if (mode === 'forgot') {
      setSubmitting(true);
      try {
        await resetPassword(trimmedEmail);
        setSuccess(
          'If an account exists for this email, a password reset link has been sent.',
        );
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unable to send reset email.');
      } finally {
        setSubmitting(false);
      }
      return;
    }

    if (!password) {
      setError('Please enter your password.');
      return;
    }

    if (mode === 'signup') {
      if (password.length < 6) {
        setError('Password must be at least 6 characters.');
        return;
      }
      if (password !== confirmPassword) {
        setError('Passwords do not match.');
        return;
      }
    }

    setSubmitting(true);
    try {
      if (mode === 'signup') {
        await signUp(trimmedEmail, password);
        showToast('Account created');
        navigate(redirectTo, { replace: true });
      } else {
        await signIn(trimmedEmail, password);
        showToast('Signed in to P.doc');
        navigate(redirectTo, { replace: true });
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Authentication failed. Please try again.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface flex flex-col">
      {/* Minimal Header */}
      <header className="h-16 px-gutter-md sm:px-gutter-xl border-b border-light-border dark:border-dark-border bg-light-surface-card dark:bg-dark-surface-card flex items-center justify-between">
        <Link
          to="/"
          className="inline-flex items-center gap-gutter-xs font-label text-label-md text-light-on-surface-muted dark:text-dark-on-surface-muted hover:text-light-on-surface dark:hover:text-dark-on-surface transition-colors"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>Back to home</span>
        </Link>
        <ThemeToggle compact />
      </header>

      {/* Centered Minimal Auth Card */}
      <main className="flex-1 flex items-center justify-center p-gutter-md sm:p-gutter-xl">
        <div className="w-full max-w-sm flex flex-col gap-gutter-lg">
          <div className="flex flex-col items-center text-center gap-gutter-sm">
            <Link to="/" aria-label="P.doc Home">
              <BrandLogo size="lg" />
            </Link>
            <h1 className="font-headline text-headline-lg text-light-on-surface dark:text-dark-on-surface mt-1">
              {mode === 'login'
                ? 'Login'
                : mode === 'signup'
                  ? 'Create account'
                  : 'Reset password'}
            </h1>
            <p className="font-body text-body-sm text-light-on-surface-muted dark:text-dark-on-surface-muted">
              {mode === 'login'
                ? 'Sign in with your email and password.'
                : mode === 'signup'
                  ? 'Register using your email and password.'
                  : 'Enter your email address to receive a reset link.'}
            </p>
          </div>

          {mode !== 'forgot' && (
            <div className="grid grid-cols-2 p-1 rounded-md bg-light-surface-subtle dark:bg-dark-surface-subtle border border-light-border dark:border-dark-border">
              <button
                type="button"
                onClick={() => switchMode('login')}
                className={
                  mode === 'login'
                    ? 'py-2 rounded bg-light-surface-card dark:bg-dark-surface-card text-light-on-surface dark:text-dark-on-surface font-label text-label-md shadow-sm'
                    : 'py-2 rounded text-light-on-surface-muted dark:text-dark-on-surface-muted font-label text-label-md hover:text-light-on-surface dark:hover:text-dark-on-surface'
                }
              >
                Login
              </button>
              <button
                type="button"
                onClick={() => switchMode('signup')}
                className={
                  mode === 'signup'
                    ? 'py-2 rounded bg-light-surface-card dark:bg-dark-surface-card text-light-on-surface dark:text-dark-on-surface font-label text-label-md shadow-sm'
                    : 'py-2 rounded text-light-on-surface-muted dark:text-dark-on-surface-muted font-label text-label-md hover:text-light-on-surface dark:hover:text-dark-on-surface'
                }
              >
                Sign up
              </button>
            </div>
          )}

          {error && (
            <StatusBanner variant="error" message={error} onDismiss={() => setError(null)} />
          )}
          {success && (
            <StatusBanner variant="success" message={success} onDismiss={() => setSuccess(null)} />
          )}

          <form
            onSubmit={handleSubmit}
            className="bg-light-surface-card dark:bg-dark-surface-card border border-light-border dark:border-dark-border rounded-lg p-gutter-lg shadow-sm flex flex-col gap-gutter-md"
          >
            <label className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
                Email address
              </span>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                autoComplete="email"
                required
                className="w-full px-gutter-md py-2.5 rounded bg-light-surface-card dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface border border-light-border dark:border-dark-border font-body text-body-md focus:border-light-accent focus:ring-2 focus:ring-light-accent/20 focus:outline-none"
              />
            </label>

            {mode !== 'forgot' && (
              <label className="flex flex-col gap-gutter-xs">
                <div className="flex items-center justify-between">
                  <span className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
                    Password
                  </span>
                  {mode === 'login' && (
                    <button
                      type="button"
                      onClick={() => switchMode('forgot')}
                      className="font-label text-label-sm text-light-accent dark:text-dark-accent hover:underline"
                    >
                      Forgot password?
                    </button>
                  )}
                </div>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={
                      mode === 'signup' ? 'At least 6 characters' : 'Enter password'
                    }
                    autoComplete={
                      mode === 'signup' ? 'new-password' : 'current-password'
                    }
                    required
                    className="w-full pl-gutter-md pr-10 py-2.5 rounded bg-light-surface-card dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface border border-light-border dark:border-dark-border font-body text-body-md focus:border-light-accent focus:ring-2 focus:ring-light-accent/20 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-light-on-surface-muted dark:text-dark-on-surface-muted hover:text-light-on-surface dark:hover:text-dark-on-surface"
                  >
                    {showPassword ? (
                      <EyeOff className="w-4 h-4" aria-hidden="true" />
                    ) : (
                      <Eye className="w-4 h-4" aria-hidden="true" />
                    )}
                  </button>
                </div>
              </label>
            )}

            {mode === 'signup' && (
              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
                  Confirm password
                </span>
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter password"
                  autoComplete="new-password"
                  required
                  className="w-full px-gutter-md py-2.5 rounded bg-light-surface-card dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface border border-light-border dark:border-dark-border font-body text-body-md focus:border-light-accent focus:ring-2 focus:ring-light-accent/20 focus:outline-none"
                />
              </label>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-2.5 mt-1 rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg hover:opacity-95 transition-opacity disabled:opacity-60"
            >
              {submitting
                ? 'Please wait...'
                : mode === 'login'
                  ? 'Login'
                  : mode === 'signup'
                    ? 'Create account'
                    : 'Send reset link'}
            </button>

            {mode === 'forgot' && (
              <button
                type="button"
                onClick={() => switchMode('login')}
                className="font-label text-label-md text-light-accent dark:text-dark-accent hover:underline text-center"
              >
                Back to login
              </button>
            )}
          </form>
        </div>
      </main>
    </div>
  );
}
