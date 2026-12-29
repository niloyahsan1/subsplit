import { useEffect, useRef, useState } from 'react';
import { Moon, Plus, Settings, Sun, ArrowLeftRight } from 'lucide-react';

interface HeaderProps {
  usdToBdtRate: number;
  theme: 'dark' | 'light';
  onUpdateUsdRate: (rate: number) => void;
  onToggleTheme: () => void;
  onOpenSettings: () => void;
  onNewSubscription: () => void;
}

export function Header({
  usdToBdtRate,
  theme,
  onUpdateUsdRate,
  onToggleTheme,
  onOpenSettings,
  onNewSubscription,
}: HeaderProps) {
  const [rateOpen, setRateOpen] = useState(false);
  const [rateInput, setRateInput] = useState(String(usdToBdtRate));
  const popoverRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setRateInput(String(usdToBdtRate));
  }, [usdToBdtRate]);

  useEffect(() => {
    if (!rateOpen) return;
    function handleClickOutside(e: MouseEvent) {
      if (popoverRef.current && !popoverRef.current.contains(e.target as Node)) {
        setRateOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [rateOpen]);

  function commitRate(e: React.FormEvent) {
    e.preventDefault();
    const parsed = Number(rateInput);
    if (Number.isFinite(parsed) && parsed > 0 && parsed <= 1000) {
      onUpdateUsdRate(Math.round(parsed * 100) / 100);
      setRateOpen(false);
    }
  }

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
            <span className="hidden sm:inline text-xs text-zinc-400 dark:text-zinc-500">
              Shared subscriptions
            </span>
          </div>
        </div>

        {/* Actions */}
        <div className="flex items-center gap-1.5 sm:gap-2">
          {/* Inline USD Rate Pill */}
          <div className="relative" ref={popoverRef}>
            <button
              type="button"
              onClick={() => setRateOpen((v) => !v)}
              title="Edit USD to BDT exchange rate"
              className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-2.5 py-1.5 text-xs font-medium text-zinc-700 dark:text-zinc-300 hover:border-zinc-300 dark:hover:border-zinc-700 transition-colors tabular-nums"
            >
              <ArrowLeftRight className="h-3 w-3 text-emerald-500" />
              <span>$1 = ৳{usdToBdtRate}</span>
            </button>

            {rateOpen && (
              <form
                onSubmit={commitRate}
                className="absolute right-0 mt-2 w-56 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-3 shadow-xl shadow-black/15 dark:shadow-black/50"
              >
                <label className="block text-[11px] font-medium text-zinc-500 dark:text-zinc-400 mb-1.5">
                  USD → BDT Exchange Rate
                </label>
                <div className="flex items-center gap-1.5">
                  <div className="relative flex-1">
                    <span className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-xs text-zinc-400">
                      ৳
                    </span>
                    <input
                      type="number"
                      step="0.1"
                      min="1"
                      max="1000"
                      value={rateInput}
                      onChange={(e) => setRateInput(e.target.value)}
                      autoFocus
                      className="w-full rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 pl-6 pr-2 py-1.5 text-xs font-medium text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-emerald-500/40 tabular-nums"
                    />
                  </div>
                  <button
                    type="submit"
                    className="rounded-lg bg-emerald-600 hover:bg-emerald-500 px-2.5 py-1.5 text-xs font-medium text-white transition-colors"
                  >
                    Save
                  </button>
                </div>
                <p className="mt-1.5 text-[10px] text-zinc-400 dark:text-zinc-500">
                  Updates all active USD plans live without altering archived history.
                </p>
              </form>
            )}
          </div>

          <button
            type="button"
            onClick={onToggleTheme}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 hover:border-zinc-300 dark:hover:border-zinc-700 transition-colors"
            title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            aria-label="Toggle theme"
          >
            {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>

          <button
            type="button"
            onClick={onOpenSettings}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 hover:border-zinc-300 dark:hover:border-zinc-700 transition-colors"
            title="Settings & Backup"
            aria-label="Settings"
          >
            <Settings className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={onNewSubscription}
            className="inline-flex items-center gap-1.5 rounded-lg bg-zinc-900 dark:bg-zinc-100 px-2.5 sm:px-3 py-1.5 text-xs font-medium text-white dark:text-zinc-950 hover:bg-zinc-800 dark:hover:bg-white transition-colors"
          >
            <Plus className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">New Plan</span>
          </button>
        </div>
      </div>
    </header>
  );
}
