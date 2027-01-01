import { useState } from 'react';
import { LogOut, Moon, Plus, Settings, Sun } from 'lucide-react';

interface HeaderUser {
  displayName: string | null;
  email: string | null;
  photoURL: string | null;
}

interface HeaderProps {
  theme: 'dark' | 'light';
  user: HeaderUser | null;
  signingOut?: boolean;
  onToggleTheme: () => void;
  onOpenSettings: () => void;
  onNewSubscription: () => void;
  onSignOut: () => void;
}

function getInitials(user: HeaderUser): string {
  const source = user.displayName || user.email || '?';
  const parts = source.trim().split(/\s+/);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return source.slice(0, 2).toUpperCase();
}

export function Header({
  theme,
  user,
  signingOut = false,
  onToggleTheme,
  onOpenSettings,
  onNewSubscription,
  onSignOut,
}: HeaderProps) {
  const [avatarFailed, setAvatarFailed] = useState(false);

  return (
    <header className="sticky top-0 z-30 border-b border-zinc-200/80 dark:border-zinc-800/80 bg-zinc-50/85 dark:bg-zinc-950/85 backdrop-blur-md">
      <div className="mx-auto flex h-14 max-w-[1440px] items-center justify-between gap-2 px-4 sm:px-6 lg:px-8">
        {/* Brand */}
        <div className="flex items-center gap-2.5 min-w-0">
          <img
            src="/icon.svg"
            alt="SubSplit"
            className="h-7 w-7 rounded-lg shrink-0"
          />
          <div className="flex items-baseline gap-2 min-w-0">
            <span className="text-sm font-semibold tracking-tight text-zinc-900 dark:text-zinc-100">
              SubSplit
            </span>
            <span className="hidden md:inline text-xs text-zinc-400 dark:text-zinc-500">
              Shared subscriptions
            </span>
          </div>
        </div>

        {/* Actions */}
        <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
          {user && (
            <div className="flex items-center gap-2 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 pl-1.5 pr-1.5 sm:pr-2.5 py-1 max-w-[200px]">
              {user.photoURL && !avatarFailed ? (
                <img
                  src={user.photoURL}
                  alt={user.displayName || user.email || 'Account avatar'}
                  referrerPolicy="no-referrer"
                  onError={() => setAvatarFailed(true)}
                  className="h-6 w-6 rounded-full object-cover shrink-0"
                />
              ) : (
                <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-emerald-600/15 text-[10px] font-semibold text-emerald-700 dark:text-emerald-300 shrink-0">
                  {getInitials(user)}
                </span>
              )}
              <span className="hidden sm:inline truncate text-xs font-medium text-zinc-700 dark:text-zinc-200">
                {user.displayName || user.email}
              </span>
            </div>
          )}

          <button
            type="button"
            onClick={onToggleTheme}
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 hover:border-zinc-300 dark:hover:border-zinc-700 transition-colors"
            title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            aria-label="Toggle theme"
          >
            {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>

          <button
            type="button"
            onClick={onOpenSettings}
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 hover:border-zinc-300 dark:hover:border-zinc-700 transition-colors"
            title="Settings & Backup"
            aria-label="Settings"
          >
            <Settings className="h-4 w-4" />
          </button>

          {user && (
            <button
              type="button"
              onClick={onSignOut}
              disabled={signingOut}
              className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-2 sm:px-2.5 text-xs font-medium text-zinc-600 dark:text-zinc-300 hover:text-rose-600 dark:hover:text-rose-400 hover:border-rose-300 dark:hover:border-rose-500/40 disabled:opacity-60 transition-colors"
              title="Sign Out"
              aria-label="Sign out"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">{signingOut ? 'Signing out…' : 'Sign Out'}</span>
            </button>
          )}

          <button
            type="button"
            onClick={onNewSubscription}
            className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg bg-zinc-900 dark:bg-zinc-100 px-2.5 sm:px-3 text-xs font-medium text-white dark:text-zinc-950 hover:bg-zinc-800 dark:hover:bg-white transition-colors"
          >
            <Plus className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">New Plan</span>
          </button>
        </div>
      </div>
    </header>
  );
}
