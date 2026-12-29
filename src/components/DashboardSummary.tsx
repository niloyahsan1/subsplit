import { CalendarClock, CheckCircle2, Wallet, AlertCircle, ArrowDownRight } from 'lucide-react';
import { formatShortDate } from '../utils/dates';
import { formatBdt, type DashboardStats, type SubscriptionStatus } from '../utils/math';
import { IconBadge } from './IconBadge';

function getStatusPill(status: SubscriptionStatus, daysLeft: number) {
  if (status === 'paid') {
    return {
      label: 'Paid',
      dot: 'bg-emerald-500',
      badge: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20',
    };
  }
  if (status === 'overdue') {
    return {
      label: `${Math.abs(daysLeft)}d overdue`,
      dot: 'bg-rose-500',
      badge: 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20',
    };
  }
  if (status === 'due-soon') {
    return {
      label: daysLeft === 0 ? 'Due today' : `In ${daysLeft}d`,
      dot: 'bg-amber-500',
      badge: 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20',
    };
  }
  return {
    label: `In ${daysLeft}d`,
    dot: 'bg-zinc-400 dark:bg-zinc-500',
    badge: 'bg-zinc-100 dark:bg-zinc-800/80 text-zinc-600 dark:text-zinc-400 border-zinc-200 dark:border-zinc-700/80',
  };
}

interface DashboardKpisProps {
  stats: DashboardStats;
}

export function DashboardKpis({ stats }: DashboardKpisProps) {
  const nextRenewal = stats.timeline[0];

  return (
    <section className="grid grid-cols-1 md:grid-cols-3 gap-3">
      {/* Monthly Burn */}
      <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800/90 bg-white dark:bg-zinc-900/70 p-3.5">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
            Total Monthly Burn
          </span>
          <Wallet className="h-4 w-4 text-zinc-400 dark:text-zinc-500" />
        </div>
        <div className="mt-1.5 flex items-baseline gap-1.5">
          <span className="text-2xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-50 font-mono-num">
            {formatBdt(stats.totalMonthlyBurn)}
          </span>
          <span className="text-xs text-zinc-400 dark:text-zinc-500">/mo</span>
        </div>
        <div className="mt-2 flex items-center gap-3 text-[11px] text-zinc-500 dark:text-zinc-400 tabular-nums">
          <span>
            Mine: <strong className="font-medium text-zinc-800 dark:text-zinc-200">{formatBdt(stats.myMonthlyShare)}</strong>
          </span>
          <span className="h-3 w-px bg-zinc-200 dark:bg-zinc-800" />
          <span>
            Others: <strong className="font-medium text-zinc-800 dark:text-zinc-200">{formatBdt(stats.othersMonthlyCollect)}</strong>
          </span>
        </div>
      </div>

      {/* Pending This Cycle */}
      <div
        className={`rounded-2xl border p-3.5 ${
          stats.pendingThisCycle === 0
            ? 'border-emerald-500/25 bg-emerald-500/[0.04] dark:bg-emerald-500/[0.05]'
            : stats.overdueCount > 0
              ? 'border-rose-500/25 bg-rose-500/[0.04] dark:bg-rose-500/[0.05]'
              : 'border-amber-500/25 bg-amber-500/[0.04] dark:bg-amber-500/[0.05]'
        }`}
      >
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
            Pending This Cycle
          </span>
          {stats.pendingThisCycle === 0 ? (
            <CheckCircle2 className="h-4 w-4 text-emerald-500" />
          ) : (
            <AlertCircle
              className={`h-4 w-4 ${stats.overdueCount > 0 ? 'text-rose-500' : 'text-amber-500'}`}
            />
          )}
        </div>
        <div className="mt-1.5 flex items-baseline gap-2">
          <span className="text-2xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-50 font-mono-num">
            {formatBdt(stats.pendingThisCycle)}
          </span>
        </div>
        <p className="mt-2 text-[11px] text-zinc-500 dark:text-zinc-400">
          {stats.pendingThisCycle === 0 ? (
            <span className="text-emerald-600 dark:text-emerald-400 font-medium">
              All members settled up
            </span>
          ) : (
            <span>
              From <strong className="font-medium text-zinc-800 dark:text-zinc-200">{stats.pendingMemberCount}</strong> unpaid{' '}
              {stats.pendingMemberCount === 1 ? 'member' : 'members'} across active plans
            </span>
          )}
        </p>
      </div>

      {/* Next Renewal */}
      <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800/90 bg-white dark:bg-zinc-900/70 p-3.5">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
            Next Renewal
          </span>
          <CalendarClock className="h-4 w-4 text-zinc-400 dark:text-zinc-500" />
        </div>
        {nextRenewal ? (
          <>
            <div className="mt-1.5 flex items-baseline justify-between gap-2">
              <span className="text-lg font-semibold tracking-tight text-zinc-900 dark:text-zinc-50 truncate">
                {nextRenewal.subscription.name}
              </span>
              <span
                className={`shrink-0 text-xs font-medium tabular-nums ${
                  nextRenewal.summary.daysLeft < 0
                    ? 'text-rose-500'
                    : nextRenewal.summary.daysLeft <= 5
                      ? 'text-amber-500'
                      : 'text-emerald-500'
                }`}
              >
                {nextRenewal.summary.daysLeft < 0
                  ? `${Math.abs(nextRenewal.summary.daysLeft)}d ago`
                  : nextRenewal.summary.daysLeft === 0
                    ? 'Today'
                    : `in ${nextRenewal.summary.daysLeft}d`}
              </span>
            </div>
            <div className="mt-2 flex items-center gap-2 text-[11px] text-zinc-500 dark:text-zinc-400">
              <span>{formatShortDate(nextRenewal.subscription.nextBillingDate)}</span>
              <span className="h-3 w-px bg-zinc-200 dark:bg-zinc-800" />
              <span>
                {stats.dueSoonCount > 0 ? `${stats.dueSoonCount} due soon` : `${stats.settledCount} settled`}
                {stats.overdueCount > 0 ? ` • ${stats.overdueCount} overdue` : ''}
              </span>
            </div>
          </>
        ) : (
          <p className="mt-3 text-xs text-zinc-400 dark:text-zinc-500">
            No subscriptions yet
          </p>
        )}
      </div>
    </section>
  );
}

interface UpcomingRenewalsPanelProps {
  stats: DashboardStats;
  onSelectSubscription: (id: string) => void;
}

export function UpcomingRenewalsPanel({
  stats,
  onSelectSubscription,
}: UpcomingRenewalsPanelProps) {
  if (stats.timeline.length === 0) return null;

  return (
    <aside className="rounded-2xl border border-zinc-200 dark:border-zinc-800/90 bg-white dark:bg-zinc-900/70 overflow-hidden">
      <div className="flex items-center justify-between px-4 py-2.5 border-b border-zinc-100 dark:border-zinc-800/80">
        <h2 className="text-xs font-semibold tracking-wide uppercase text-zinc-500 dark:text-zinc-400">
          Upcoming Renewals
        </h2>
        <span className="text-[11px] text-zinc-400 dark:text-zinc-500">
          By days left
        </span>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-1 gap-px bg-zinc-100 dark:bg-zinc-800/60">
        {stats.timeline.map(({ subscription, summary }) => {
          const pill = getStatusPill(summary.status, summary.daysLeft);
          return (
            <button
              key={subscription.id}
              type="button"
              onClick={() => onSelectSubscription(subscription.id)}
              className="group flex w-full items-center justify-between gap-2.5 bg-white dark:bg-zinc-900/95 px-3.5 py-2.5 text-left hover:bg-zinc-50 dark:hover:bg-zinc-800/60 transition-colors"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <IconBadge icon={subscription.icon} color={subscription.color} size="sm" />
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span className="text-xs font-medium text-zinc-900 dark:text-zinc-100 truncate">
                      {subscription.name}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 mt-0.5">
                    <span
                      className={`inline-flex items-center gap-1 rounded-full border px-1.5 py-px text-[10px] font-medium shrink-0 ${pill.badge}`}
                    >
                      <span className={`h-1.5 w-1.5 rounded-full ${pill.dot}`} />
                      {pill.label}
                    </span>
                    <span className="text-[10px] text-zinc-500 dark:text-zinc-400 truncate">
                      {formatShortDate(subscription.nextBillingDate)} • {summary.paidCount}/{summary.activeCount}
                    </span>
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <div className="text-right">
                  <div className="text-xs font-medium text-zinc-900 dark:text-zinc-100 font-mono-num">
                    {formatBdt(summary.totalBdt)}
                  </div>
                  {summary.pendingToCollectBdt > 0 ? (
                    <div className="text-[10px] text-amber-600 dark:text-amber-400 tabular-nums">
                      {formatBdt(summary.pendingToCollectBdt)} left
                    </div>
                  ) : (
                    <div className="text-[10px] text-emerald-600 dark:text-emerald-400">
                      Settled
                    </div>
                  )}
                </div>
                <ArrowDownRight className="h-3.5 w-3.5 text-zinc-300 dark:text-zinc-600 group-hover:text-zinc-500 dark:group-hover:text-zinc-400 transition-colors" />
              </div>
            </button>
          );
        })}
      </div>
    </aside>
  );
}

interface DashboardSummaryProps {
  stats: DashboardStats;
  onSelectSubscription: (id: string) => void;
}

export function DashboardSummary({ stats, onSelectSubscription }: DashboardSummaryProps) {
  return (
    <div className="space-y-4">
      <DashboardKpis stats={stats} />
      <UpcomingRenewalsPanel stats={stats} onSelectSubscription={onSelectSubscription} />
    </div>
  );
}
