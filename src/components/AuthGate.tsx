import { useState } from 'react';
import { AlertTriangle, CheckCircle2, Eye, EyeOff, Loader2, Moon, Sun } from 'lucide-react';

export type AuthMode = 'signin' | 'signup';

interface AuthGateProps {
  theme: 'dark' | 'light';
  onToggleTheme: () => void;
  isConfigured: boolean;
  missingEnvVars: string[];
  submitting: boolean;
  error: string;
  onClearError: () => void;
  onSubmit: (mode: AuthMode, email: string, password: string) => Promise<void>;
  onResetPassword: (email: string) => Promise<boolean>;
}

export function AuthGate({
  theme,
  onToggleTheme,
  isConfigured,
  missingEnvVars,
  submitting,
  error,
  onClearError,
  onSubmit,
  onResetPassword,
}: AuthGateProps) {
  const [mode, setMode] = useState<AuthMode>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [resetSent, setResetSent] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [localError, setLocalError] = useState('');

  const displayError = localError || error;

  function switchMode(next: AuthMode) {
    setMode(next);
    setLocalError('');
    setResetSent(false);
    onClearError();
  }

  async function handleFormSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLocalError('');
    setResetSent(false);
    onClearError();

    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      setLocalError('Please enter your email address.');
      return;
    }
    if (password.length < 6) {
      setLocalError('Password must be at least 6 characters.');
      return;
    }

    await onSubmit(mode, trimmedEmail, password);
  }

  async function handleForgotPassword() {
    setLocalError('');
    setResetSent(false);
    onClearError();

    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      setLocalError('Enter your email above first to reset your password.');
      return;
    }

    setResetting(true);
    try {
      const ok = await onResetPassword(trimmedEmail);
      if (ok) {
        setResetSent(true);
      }
    } finally {
      setResetting(false);
    }
  }

  return (
    <div className="min-h-screen flex flex-col bg-zinc-50 dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100">
      <div className="flex justify-end p-4 sm:p-6">
        <button
          type="button"
          onClick={onToggleTheme}
          className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 hover:border-zinc-300 dark:hover:border-zinc-700 transition-colors"
          title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
          aria-label="Toggle theme"
        >
          {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
        </button>
      </div>

      <main className="flex flex-1 items-center justify-center px-4 pb-16">
        <div className="w-full max-w-sm rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6 sm:p-7 shadow-xl shadow-black/5 dark:shadow-black/30">
          <div className="flex flex-col items-center text-center">
            <img
              src="/icon.svg"
              alt="SubSplit"
              className="h-12 w-12 rounded-2xl shadow-sm"
            />
            <h1 className="mt-4 text-lg font-semibold tracking-tight text-zinc-900 dark:text-zinc-100">
              SubSplit
            </h1>
            <p className="mt-1 text-xs leading-relaxed text-zinc-500 dark:text-zinc-400">
              Real-time cross-device sync for shared subscriptions, member splits, and renewals.
            </p>
          </div>

          {!isConfigured ? (
            <div className="mt-6 rounded-xl border border-amber-500/30 bg-amber-500/10 p-3.5 text-left space-y-2">
              <div className="flex items-start gap-2 text-amber-700 dark:text-amber-300">
                <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
                <span className="text-xs font-semibold">Firebase setup required</span>
              </div>
              <p className="text-[11px] leading-relaxed text-amber-800/90 dark:text-amber-200/90">
                Copy <code>.env.example</code> to <code>.env.local</code> and add the missing keys,
                then restart the dev server:
              </p>
              <ul className="space-y-0.5 pl-4 list-disc text-[10px] font-mono text-amber-800 dark:text-amber-200">
                {missingEnvVars.map((name) => (
                  <li key={name}>{name}</li>
                ))}
              </ul>
            </div>
          ) : (
            <div className="mt-6 space-y-4">
              {/* Mode Toggle */}
              <div className="grid grid-cols-2 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 p-1">
                <button
                  type="button"
                  onClick={() => switchMode('signin')}
                  disabled={submitting}
                  className={`rounded-lg py-1.5 text-xs font-medium transition-colors ${
                    mode === 'signin'
                      ? 'bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 shadow-xs'
                      : 'text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'
                  }`}
                >
                  Sign In
                </button>
                <button
                  type="button"
                  onClick={() => switchMode('signup')}
                  disabled={submitting}
                  className={`rounded-lg py-1.5 text-xs font-medium transition-colors ${
                    mode === 'signup'
                      ? 'bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 shadow-xs'
                      : 'text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'
                  }`}
                >
                  Create Account
                </button>
              </div>

              {displayError && (
                <div
                  role="alert"
                  className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-xs leading-relaxed text-rose-600 dark:text-rose-400"
                >
                  {displayError}
                </div>
              )}

              {resetSent && (
                <div
                  role="status"
                  className="flex items-start gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-2.5 text-xs leading-relaxed text-emerald-700 dark:text-emerald-300"
                >
                  <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
                  <span>Password reset link sent. Check your inbox (and spam folder).</span>
                </div>
              )}

              <form onSubmit={handleFormSubmit} className="space-y-3" noValidate>
                <div>
                  <label
                    htmlFor="auth-email"
                    className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1"
                  >
                    Email
                  </label>
                  <input
                    id="auth-email"
                    type="email"
                    autoComplete="email"
                    required
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      if (localError) setLocalError('');
                    }}
                    placeholder="you@example.com"
                    className="w-full rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 px-3.5 py-2.5 text-sm text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 dark:placeholder:text-zinc-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label
                      htmlFor="auth-password"
                      className="block text-xs font-medium text-zinc-600 dark:text-zinc-400"
                    >
                      Password
                    </label>
                    {mode === 'signin' && (
                      <button
                        type="button"
                        onClick={() => void handleForgotPassword()}
                        disabled={submitting || resetting}
                        className="text-[11px] font-medium text-emerald-600 dark:text-emerald-400 hover:underline disabled:opacity-50"
                      >
                        {resetting ? 'Sending…' : 'Forgot password?'}
                      </button>
                    )}
                  </div>
                  <div className="relative">
                    <input
                      id="auth-password"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete={mode === 'signin' ? 'current-password' : 'new-password'}
                      required
                      minLength={6}
                      value={password}
                      onChange={(e) => {
                        setPassword(e.target.value);
                        if (localError) setLocalError('');
                      }}
                      placeholder={mode === 'signin' ? 'Enter your password' : 'At least 6 characters'}
                      className="w-full rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 pl-3.5 pr-10 py-2.5 text-sm text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 dark:placeholder:text-zinc-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-lg p-1 text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 transition-colors"
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-60 disabled:cursor-not-allowed transition-colors mt-1"
                >
                  {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                  <span>
                    {submitting
                      ? mode === 'signin'
                        ? 'Signing in…'
                        : 'Creating account…'
                      : mode === 'signin'
                        ? 'Sign In'
                        : 'Create Account'}
                  </span>
                </button>
              </form>

              <p className="text-center text-[11px] text-zinc-400 dark:text-zinc-500">
                Your subscriptions are stored privately under your account.
              </p>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
