import { useState } from 'react';
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  History,
  PauseCircle,
  Trash2,
  X,
} from 'lucide-react';
import type { CycleArchive, Subscription } from '../types';
import { formatDateWithYear, formatShortDate } from '../utils/dates';
import { formatBdt } from '../utils/math';
import { IconBadge } from './IconBadge';

function ArchiveRow({ archive }: { archive: CycleArchive }) {
  const [expanded, setExpanded] = useState(false);

  return (
    <div className="rounded-xl border border-zinc-200/80 dark:border-zinc-800 bg-zinc-50/60 dark:bg-zinc-950/50 overflow-hidden">
      <button
        type="button"
        onClick={() => setExpanded((v) => !v)}
        className="flex w-full items-center justify-between gap-3 px-3.5 py-2.5 text-left hover:bg-zinc-100/70 dark:hover:bg-zinc-800/40 transition-colors"
      >
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold text-zinc-900 dark:text-zinc-100">
              Cycle: {formatDateWithYear(archive.cycleDate)}
            </span>
            <span className="rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 px-1.5 py-0.5 text-[10px] font-medium">
              {archive.paidCount}/{archive.totalActiveCount} paid
            </span>
          </div>
          <p className="mt-0.5 text-[11px] text-zinc-500 dark:text-zinc-400 tabular-nums">
            Total {formatBdt(archive.totalBdt)} • Collected {formatBdt(archive.collectedBdt)}
          </p>
        </div>
        {expanded ? (
          <ChevronUp className="h-4 w-4 text-zinc-400 shrink-0" />
        ) : (
          <ChevronDown className="h-4 w-4 text-zinc-400 shrink-0" />
        )}
      </button>

      {expanded && (
        <div className="border-t border-zinc-200/70 dark:border-zinc-800/80 divide-y divide-zinc-100 dark:divide-zinc-800/60 px-3.5 py-1">
          {archive.members.map((m, idx) => (
            <div
              key={`${m.name}-${idx}`}
              className={`flex items-center justify-between py-2 text-xs ${m.isPaused ? 'opacity-50' : ''}`}
            >
              <div className="flex items-center gap-2 min-w-0">
                {m.isPaused ? (
                  <PauseCircle className="h-3.5 w-3.5 text-zinc-400 shrink-0" />
                ) : m.paid ? (
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500 shrink-0" />
                ) : (
                  <Clock className="h-3.5 w-3.5 text-amber-500 shrink-0" />
                )}
                <span className="font-medium text-zinc-800 dark:text-zinc-200 truncate">
                  {m.name}
                </span>
                {m.isAdmin && (
                  <span className="text-[10px] text-zinc-400">Admin</span>
                )}
                {!m.isAdmin && m.paymentMethod && (
                  <span className="rounded bg-zinc-200/60 dark:bg-zinc-800 px-1.5 py-0.5 text-[10px] text-zinc-600 dark:text-zinc-400">
                    {m.paymentMethod}
                  </span>
                )}
                {!m.isAdmin && m.paidAt && (
                  <span className="text-[10px] text-zinc-400">
                    {formatShortDate(m.paidAt)}
                  </span>
                )}
              </div>
              <span className="font-mono-num text-zinc-700 dark:text-zinc-300">
                {m.isPaused ? '—' : formatBdt(m.amountBdt)}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

interface HistoryViewProps {
  subscriptions: Subscription[];
  onDeleteArchive?: (subId: string, archiveId: string) => void;
  onClearAllHistory?: () => void;
}

export function HistoryView({
  subscriptions,
  onDeleteArchive,
  onClearAllHistory,
}: HistoryViewProps) {
  const entries = subscriptions
    .flatMap((sub) => sub.history.map((archive) => ({ sub, archive })))
    .sort((a, b) => b.archive.cycleDate.localeCompare(a.archive.cycleDate));

  if (entries.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-zinc-300 dark:border-zinc-800 p-10 text-center">
        <History className="mx-auto h-7 w-7 text-zinc-400 mb-2" />
        <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
          No archived cycles yet
        </h3>
        <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400 max-w-sm mx-auto">
          Fresh start from January 2027. When a subscription renews, click <strong>Next Cycle</strong> to archive who paid and reset toggles cleanly.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {onClearAllHistory && (
        <div className="flex justify-end">
          <button
            type="button"
            onClick={onClearAllHistory}
            className="inline-flex items-center gap-1.5 rounded-lg border border-rose-500/25 bg-rose-500/10 px-2.5 py-1.5 text-[11px] font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-500/20 transition-colors"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Clear History
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 items-start">
        {entries.map(({ sub, archive }) => (
          <div
            key={archive.id}
            className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/70 p-4 space-y-2.5"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <IconBadge icon={sub.icon} color={sub.color} size="sm" />
                <span className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 truncate">
                  {sub.name}
                </span>
              </div>
              {onDeleteArchive && (
                <button
                  type="button"
                  onClick={() => onDeleteArchive(sub.id, archive.id)}
                  className="rounded-lg p-1.5 text-zinc-400 hover:text-rose-500 hover:bg-rose-500/10 transition-colors shrink-0"
                  title="Delete archived cycle"
                  aria-label="Delete archived cycle"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
            <ArchiveRow archive={archive} />
          </div>
        ))}
      </div>
    </div>
  );
}

interface HistoryModalProps {
  subscription: Subscription | null;
  onClose: () => void;
}

export function HistoryModal({ subscription, onClose }: HistoryModalProps) {
  if (!subscription) return null;

  const sorted = [...subscription.history].sort((a, b) =>
    b.cycleDate.localeCompare(a.cycleDate)
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        className="w-full max-w-lg max-h-[85vh] flex flex-col rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-zinc-200 dark:border-zinc-800">
          <div className="flex items-center gap-2.5">
            <IconBadge icon={subscription.icon} color={subscription.color} size="sm" />
            <div>
              <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                {subscription.name} — History
              </h3>
              <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                {sorted.length} archived {sorted.length === 1 ? 'cycle' : 'cycles'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200"
            aria-label="Close"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto space-y-2.5">
          {sorted.length === 0 ? (
            <div className="py-8 text-center text-xs text-zinc-500 dark:text-zinc-400">
              No archived cycles for this subscription yet. Use <strong>Next Cycle</strong> to archive this month.
            </div>
          ) : (
            sorted.map((archive) => <ArchiveRow key={archive.id} archive={archive} />)
          )}
        </div>
      </div>
    </div>
  );
}
