import { ArrowLeft, CheckCircle2, Clock, PauseCircle, ShieldCheck } from 'lucide-react';
import type { ShareSnapshot } from '../types';
import { formatDateWithYear } from '../utils/dates';
import { formatBdt } from '../utils/math';
import { IconBadge } from './IconBadge';

interface ReadOnlyShareViewProps {
  snapshot: ShareSnapshot;
  onExit: () => void;
}

export function ReadOnlyShareView({ snapshot, onExit }: ReadOnlyShareViewProps) {
  const progress =
    snapshot.totalCollectibleBdt > 0
      ? Math.min(100, Math.round((snapshot.collectedBdt / snapshot.totalCollectibleBdt) * 100))
      : 0;
  const allPaid = snapshot.activeCount > 0 && snapshot.paidCount >= snapshot.activeCount;

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950 px-4 py-10 flex flex-col items-center">
      <div className="w-full max-w-md space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <img src="/icon.svg" alt="SubSplit" className="h-6 w-6 rounded-md" />
            <span className="text-xs font-semibold text-zinc-800 dark:text-zinc-200">
              SubSplit
            </span>
            <span className="rounded-full border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-2 py-0.5 text-[10px] font-medium text-zinc-500 dark:text-zinc-400">
              Read-only snapshot
            </span>
          </div>
          <button
            type="button"
            onClick={onExit}
            className="inline-flex items-center gap-1 text-xs font-medium text-emerald-600 dark:text-emerald-400 hover:underline"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Open tracker
          </button>
        </div>

        <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5 shadow-lg shadow-black/5 dark:shadow-black/30 space-y-5">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <IconBadge icon={snapshot.icon} color={snapshot.color} size="lg" />
              <div className="min-w-0">
                <h1 className="text-base font-semibold text-zinc-900 dark:text-zinc-100 truncate">
                  {snapshot.name}
                </h1>
                <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                  Renews {formatDateWithYear(snapshot.nextBillingDate)} •{' '}
                  {snapshot.billingCycle === 'yearly' ? 'Yearly' : 'Monthly'}
                </p>
              </div>
            </div>
            <div className="text-right shrink-0">
              <div className="text-base font-semibold text-zinc-900 dark:text-zinc-100 font-mono-num">
                {formatBdt(snapshot.totalBdt)}
              </div>
              {snapshot.feeLabel && (
                <div className="text-[10px] text-zinc-400 dark:text-zinc-500">
                  {snapshot.feeLabel}
                </div>
              )}
            </div>
          </div>

          {/* Progress */}
          <div>
            <div className="flex items-center justify-between text-xs mb-1.5">
              <span className={allPaid ? 'text-emerald-600 dark:text-emerald-400 font-medium' : 'text-zinc-600 dark:text-zinc-300'}>
                {snapshot.paidCount} of {snapshot.activeCount} paid
              </span>
              <span className="text-zinc-500 dark:text-zinc-400 tabular-nums">
                {formatBdt(snapshot.collectedBdt)} / {formatBdt(snapshot.totalCollectibleBdt)}
              </span>
            </div>
            <div className="h-2 w-full rounded-full bg-zinc-100 dark:bg-zinc-800 overflow-hidden">
              <div
                className={`h-full rounded-full transition-all ${allPaid ? 'bg-emerald-500' : 'bg-amber-500'}`}
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>

          {/* Members */}
          <div className="divide-y divide-zinc-100 dark:divide-zinc-800/70 rounded-xl border border-zinc-200/80 dark:border-zinc-800 overflow-hidden">
            {snapshot.members.map((m, idx) => (
              <div
                key={`${m.name}-${idx}`}
                className={`flex items-center justify-between px-3.5 py-2.5 text-xs ${
                  m.isPaused ? 'opacity-50' : ''
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  {m.isPaused ? (
                    <PauseCircle className="h-4 w-4 text-zinc-400 shrink-0" />
                  ) : m.paid ? (
                    <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0" />
                  ) : (
                    <Clock className="h-4 w-4 text-amber-500 shrink-0" />
                  )}
                  <span className="font-medium text-zinc-900 dark:text-zinc-100 truncate">
                    {m.name}
                  </span>
                  {m.isAdmin && (
                    <span className="rounded bg-zinc-100 dark:bg-zinc-800 px-1.5 py-0.5 text-[10px] text-zinc-500 dark:text-zinc-400">
                      Admin
                    </span>
                  )}
                  {m.isPaused && (
                    <span className="rounded bg-zinc-100 dark:bg-zinc-800 px-1.5 py-0.5 text-[10px] text-zinc-500">
                      Paused
                    </span>
                  )}
                  {!m.isAdmin && !m.isPaused && m.paid && m.paymentMethod && (
                    <span className="rounded bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 px-1.5 py-0.5 text-[10px]">
                      {m.paymentMethod}
                    </span>
                  )}
                </div>
                <span className="font-mono-num font-medium text-zinc-800 dark:text-zinc-200">
                  {m.isPaused ? '—' : formatBdt(m.payableBdt)}
                </span>
              </div>
            ))}
          </div>

          {snapshot.paymentInfo && (
            <div className="rounded-xl border border-zinc-200/80 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950/60 p-3">
              <div className="text-[10px] font-medium uppercase tracking-wide text-zinc-400">
                Payment Details
              </div>
              <div className="mt-1 text-xs font-medium text-zinc-800 dark:text-zinc-200">
                {snapshot.paymentInfo}
              </div>
            </div>
          )}

          <div className="flex items-center justify-center gap-1.5 text-[10px] text-zinc-400 dark:text-zinc-500">
            <ShieldCheck className="h-3.5 w-3.5" />
            <span>Phone numbers are never included in share links. Generated {formatDateWithYear(snapshot.generatedAt)}.</span>
          </div>
        </div>
      </div>
    </div>
  );
}
