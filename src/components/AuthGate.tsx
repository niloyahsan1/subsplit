import { AlertTriangle, Loader2, Moon, Sun } from 'lucide-react';

interface AuthGateProps {
  theme: 'dark' | 'light';
  onToggleTheme: () => void;
  isConfigured: boolean;
  missingEnvVars: string[];
  signingIn: boolean;
  error: string;
  onSignIn: () => void;
}

export function AuthGate({
  theme,
  onToggleTheme,
  isConfigured,
  missingEnvVars,
  signingIn,
  error,
  onSignIn,
}: AuthGateProps) {
  return (
    <div className="min-h-screen flex flex-col bg-zinc-50 dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100">
      <div className="flex justify-end p-4 sm:p-6">
        <button
          type="button"
          onClick={onToggleTheme}
          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 hover:border-zinc-300 dark:hover:border-zinc-700 transition-colors"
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
            <div className="mt-6 space-y-3">
              {error && (
                <div
                  role="alert"
                  className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-xs leading-relaxed text-rose-600 dark:text-rose-400"
                >
                  {error}
                </div>
              )}

              <button
                type="button"
                onClick={onSignIn}
                disabled={signingIn}
                className="w-full inline-flex items-center justify-center gap-2.5 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-900 dark:bg-zinc-100 px-4 py-2.5 text-sm font-medium text-white dark:text-zinc-950 hover:bg-zinc-800 dark:hover:bg-white disabled:opacity-60 disabled:cursor-not-allowed transition-colors"
              >
                {signingIn ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                    <path
                      fill="#4285F4"
                      d="M23.52 12.27c0-.85-.08-1.68-.22-2.48H12v4.69h6.46a5.52 5.52 0 0 1-2.4 3.62v3.01h3.88c2.27-2.09 3.58-5.17 3.58-8.84Z"
                    />
                    <path
                      fill="#34A853"
                      d="M12 24c3.24 0 5.95-1.07 7.94-2.9l-3.88-3.01c-1.07.72-2.45 1.15-4.06 1.15-3.12 0-5.77-2.11-6.72-4.95H1.27v3.1A12 12 0 0 0 12 24Z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M5.28 14.29a7.2 7.2 0 0 1 0-4.58v-3.1H1.27a12 12 0 0 0 0 10.78l4.01-3.1Z"
                    />
                    <path
                      fill="#EA4335"
                      d="M12 4.76c1.76 0 3.34.61 4.58 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.27 6.61l4.01 3.1c.95-2.84 3.6-4.95 6.72-4.95Z"
                    />
                  </svg>
                )}
                <span>{signingIn ? 'Signing in…' : 'Sign in with Google'}</span>
              </button>

              <p className="text-center text-[11px] text-zinc-400 dark:text-zinc-500">
                Your subscriptions are stored privately under your Google account.
              </p>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
