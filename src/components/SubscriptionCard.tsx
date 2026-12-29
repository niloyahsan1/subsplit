import { useState } from 'react';
import {
  CalendarPlus,
  Check,
  CheckCircle2,
  Copy,
  History,
  MessageCircle,
  MessageSquareText,
  PauseCircle,
  Pencil,
  PlayCircle,
  RotateCw,
  Share2,
  Trash2,
} from 'lucide-react';
import type { AppSettings, PaymentMethodTag, Subscription } from '../types';
import { formatShortDate, ordinal } from '../utils/dates';
import { formatBdt, formatUsd, type SubscriptionSummary } from '../utils/math';
import { buildIndividualReminder, buildWhatsAppUrl } from '../utils/reminders';
import { IconBadge } from './IconBadge';

const PAYMENT_METHODS: PaymentMethodTag[] = ['bKash', 'Nagad', 'Cash', 'Bank', 'Other'];

interface SubscriptionCardProps {
  subscription: Subscription;
  summary: SubscriptionSummary;
  settings: AppSettings;
  highlighted?: boolean;
  onTogglePaid: (subId: string, memberId: string) => void;
  onSetPaymentMethod: (subId: string, memberId: string, method: PaymentMethodTag) => void;
  onTogglePause: (subId: string, memberId: string) => void;
  onEdit: (sub: Subscription) => void;
  onDelete: (sub: Subscription) => void;
  onRollover: (sub: Subscription, summary: SubscriptionSummary) => void;
  onOpenBroadcast: (sub: Subscription, summary: SubscriptionSummary) => void;
  onDownloadIcs: (sub: Subscription, summary: SubscriptionSummary) => void;
  onOpenHistory: (sub: Subscription) => void;
  onShareLink: (sub: Subscription, summary: SubscriptionSummary) => void;
  onCopyText: (text: string, label: string) => void;
}

export function SubscriptionCard({
  subscription,
  summary,
  settings,
  highlighted = false,
  onTogglePaid,
  onSetPaymentMethod,
  onTogglePause,
  onEdit,
  onDelete,
  onRollover,
  onOpenBroadcast,
  onDownloadIcs,
  onOpenHistory,
  onShareLink,
  onCopyText,
}: SubscriptionCardProps) {
  const [methodMenuFor, setMethodMenuFor] = useState<string | null>(null);

  const progressPct =
    summary.totalCollectibleWithAdminBdt > 0
      ? Math.min(100, Math.round((summary.collectedBdt / summary.totalCollectibleWithAdminBdt) * 100))
      : 0;

  const statusConfig =
    summary.status === 'paid'
      ? {
        label: 'All Paid',
        className: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/25',
        bar: 'bg-emerald-500',
        border: 'border-emerald-500/25 dark:border-emerald-500/25',
      }
      : summary.status === 'overdue'
        ? {
          label: `${Math.abs(summary.daysLeft)}d overdue`,
          className: 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/25',
          bar: 'bg-rose-500',
          border: 'border-rose-500/30 dark:border-rose-500/30',
        }
        : summary.status === 'due-soon'
          ? {
            label: summary.daysLeft === 0 ? 'Due today' : `In ${summary.daysLeft}d`,
            className: 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/25',
            bar: 'bg-amber-500',
            border: 'border-amber-500/30 dark:border-amber-500/30',
          }
          : {
            label: `In ${summary.daysLeft}d`,
            className: 'bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300 border-zinc-200 dark:border-zinc-700',
            bar: 'bg-emerald-500/80',
            border: 'border-zinc-200 dark:border-zinc-800/90',
          };

  return (
    <article
      id={`sub-card-${subscription.id}`}
      className={`flex flex-col h-full rounded-2xl border bg-white dark:bg-zinc-900/75 transition-shadow overflow-hidden scroll-mt-20 ${
        statusConfig.border
      } ${highlighted ? 'highlight-pulse' : ''}`}
    >
      {/* Card Header */}
      <div className="p-3.5 sm:p-4 pb-3">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3 min-w-0">
            <IconBadge icon={subscription.icon} color={subscription.color} size="lg" />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-base font-semibold tracking-tight text-zinc-900 dark:text-zinc-100 truncate">
                  {subscription.name}
                </h3>
                <span
                  className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-medium ${statusConfig.className}`}
                >
                  {statusConfig.label}
                </span>
              </div>

              <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-zinc-500 dark:text-zinc-400">
                <span>
                  {subscription.billingCycle === 'yearly' ? 'Yearly' : `${ordinal(subscription.billingDay)} of month`}
                </span>
                <span className="text-zinc-300 dark:text-zinc-700">•</span>
                <span>Renews {formatShortDate(subscription.nextBillingDate)}</span>
                {summary.feeShortLabel && (
                  <>
                    <span className="text-zinc-300 dark:text-zinc-700">•</span>
                    <span className="text-zinc-600 dark:text-zinc-300 font-medium">
                      {summary.feeShortLabel}
                    </span>
                  </>
                )}
              </div>
            </div>
          </div>

          <div className="text-right shrink-0">
            <div className="text-lg font-semibold tracking-tight text-zinc-900 dark:text-zinc-50 font-mono-num">
              {formatBdt(summary.totalBdt)}
            </div>
            <div className="text-[11px] text-zinc-500 dark:text-zinc-400 tabular-nums">
              {subscription.currency === 'USD'
                ? `${formatUsd(subscription.price)} × ৳${settings.usdToBdtRate}`
                : subscription.billingCycle === 'yearly'
                  ? `${formatBdt(summary.monthlyTotalBdt)}/mo`
                  : `${subscription.splitMethod === 'custom' ? 'Custom split' : 'Equal split'}`}
            </div>
          </div>
        </div>

        {/* Progress Bar */}
        <div className="mt-4">
          <div className="flex items-center justify-between text-xs mb-1.5 gap-2">
            <span className="font-medium text-zinc-700 dark:text-zinc-300">
              {summary.paidCount} of {summary.activeCount} paid
              {summary.pausedCount > 0 && (
                <span className="ml-1.5 font-normal text-zinc-400 dark:text-zinc-500">
                  ({summary.pausedCount} paused)
                </span>
              )}
            </span>
            <span className="text-zinc-500 dark:text-zinc-400 tabular-nums">
              {formatBdt(summary.collectedBdt)} collected / {formatBdt(summary.totalCollectibleWithAdminBdt)} total
            </span>
          </div>
          <div className="h-1.5 w-full rounded-full bg-zinc-100 dark:bg-zinc-800 overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-300 ${statusConfig.bar}`}
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>
      </div>

      {/* Member Checklist */}
      <div className="flex-1 border-t border-zinc-100 dark:border-zinc-800/70 divide-y divide-zinc-100 dark:divide-zinc-800/60">
        {summary.memberCalcs.map(({ member, baseBdt, feeBdt, payableBdt, effectivePaid }) => {
          const isPaused = member.isPaused;
          const isAdmin = member.isAdmin;
          const nudgeMessage =
            !isAdmin && !isPaused && !effectivePaid
              ? buildIndividualReminder(subscription, member, payableBdt, settings)
              : '';
          const waUrl = nudgeMessage ? buildWhatsAppUrl(member.phone, nudgeMessage) : '';

          return (
            <div
              key={member.id}
              className={`flex flex-wrap sm:flex-nowrap items-center justify-between gap-2 px-3.5 sm:px-4 py-2 transition-colors ${
                isPaused
                  ? 'opacity-50 bg-zinc-50/50 dark:bg-zinc-950/30'
                  : 'hover:bg-zinc-50/70 dark:hover:bg-zinc-800/25'
              }`}
            >
              {/* Left: Toggle + Name + Badges */}
              <div className="flex items-center gap-2.5 min-w-0 flex-1">
                {isPaused ? (
                  <span
                    className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-zinc-400"
                    title="Paused for this cycle"
                  >
                    <PauseCircle className="h-4 w-4" />
                  </span>
                ) : isAdmin ? (
                  <span
                    className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
                    title="Admin slot (auto-paid)"
                  >
                    <CheckCircle2 className="h-4 w-4" />
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => onTogglePaid(subscription.id, member.id)}
                    aria-label={effectivePaid ? `Mark ${member.name} unpaid` : `Mark ${member.name} paid`}
                    className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-all ${effectivePaid
                      ? 'bg-emerald-500 border-emerald-500 text-white'
                      : 'border-zinc-300 dark:border-zinc-600 bg-white dark:bg-zinc-950 hover:border-emerald-500'
                      }`}
                  >
                    {effectivePaid && <Check className="h-3.5 w-3.5 stroke-[2.5]" />}
                  </button>
                )}

                <div className="min-w-0 flex flex-wrap items-center gap-x-2 gap-y-0.5">
                  <button
                    type="button"
                    disabled={isAdmin || isPaused}
                    onClick={() => !isAdmin && !isPaused && onTogglePaid(subscription.id, member.id)}
                    className={`text-sm font-medium truncate text-left ${isAdmin || isPaused
                      ? 'cursor-default text-zinc-800 dark:text-zinc-200'
                      : effectivePaid
                        ? 'text-zinc-500 dark:text-zinc-400'
                        : 'text-zinc-900 dark:text-zinc-100 hover:text-emerald-600 dark:hover:text-emerald-400'
                      }`}
                  >
                    {member.name}
                  </button>

                  {isAdmin && (
                    <span className="rounded bg-zinc-100 dark:bg-zinc-800 px-1.5 py-0.5 text-[10px] font-medium text-zinc-500 dark:text-zinc-400">
                      Me (Admin)
                    </span>
                  )}

                  {isPaused && (
                    <span className="rounded bg-zinc-200/70 dark:bg-zinc-800 px-1.5 py-0.5 text-[10px] font-medium text-zinc-500">
                      Paused
                    </span>
                  )}

                  {/* Payment method selector when paid */}
                  {!isAdmin && !isPaused && effectivePaid && (
                    <div className="relative">
                      <button
                        type="button"
                        onClick={() =>
                          setMethodMenuFor((cur) => (cur === member.id ? null : member.id))
                        }
                        className="rounded-md border border-emerald-500/20 bg-emerald-500/10 px-1.5 py-0.5 text-[10px] font-medium text-emerald-700 dark:text-emerald-400 hover:bg-emerald-500/20 transition-colors"
                        title="Change payment method"
                      >
                        {member.paymentMethod ?? 'Paid'}
                      </button>

                      {methodMenuFor === member.id && (
                        <div className="absolute left-0 top-full mt-1 z-20 flex items-center gap-0.5 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 p-1 shadow-lg">
                          {PAYMENT_METHODS.map((pm) => (
                            <button
                              key={pm}
                              type="button"
                              onClick={() => {
                                onSetPaymentMethod(subscription.id, member.id, pm);
                                setMethodMenuFor(null);
                              }}
                              className={`rounded px-1.5 py-0.5 text-[10px] font-medium whitespace-nowrap transition-colors ${member.paymentMethod === pm
                                ? 'bg-emerald-600 text-white'
                                : 'text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800'
                                }`}
                            >
                              {pm}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  )}

                  {!isAdmin && !isPaused && effectivePaid && member.paidAt && (
                    <span className="text-[10px] text-zinc-400 dark:text-zinc-500">
                      {formatShortDate(member.paidAt)}
                    </span>
                  )}
                </div>
              </div>

              {/* Right: Actions + Amount */}
              <div className="flex items-center gap-1.5 shrink-0 ml-auto">
                {/* Unpaid Nudge Controls */}
                {!isAdmin && !isPaused && !effectivePaid && (
                  <div className="flex items-center gap-1">
                    <a
                      href={waUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      title={`Send WhatsApp nudge to ${member.name}${member.phone ? ` (${member.phone})` : ''}`}
                      className="inline-flex items-center gap-1 rounded-md border border-emerald-500/25 bg-emerald-500/10 px-2 py-1 text-[11px] font-medium text-emerald-700 dark:text-emerald-400 hover:bg-emerald-500/20 transition-colors"
                    >
                      <MessageCircle className="h-3 w-3" />
                      <span>Nudge</span>
                    </a>
                    <button
                      type="button"
                      onClick={() => onCopyText(nudgeMessage, `Reminder for ${member.name}`)}
                      title={`Copy reminder for ${member.name}`}
                      className="inline-flex h-6.5 w-6.5 items-center justify-center rounded-md border border-zinc-200 dark:border-zinc-700 text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
                      aria-label={`Copy reminder for ${member.name}`}
                    >
                      <Copy className="h-3 w-3" />
                    </button>
                  </div>
                )}

                {/* Pause / Resume Toggle */}
                {!isAdmin && (
                  <button
                    type="button"
                    onClick={() => onTogglePause(subscription.id, member.id)}
                    title={isPaused ? `Resume ${member.name}` : `Pause ${member.name} for this cycle`}
                    className="inline-flex h-6.5 w-6.5 items-center justify-center rounded-md text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
                    aria-label={isPaused ? `Resume ${member.name}` : `Pause ${member.name}`}
                  >
                    {isPaused ? (
                      <PlayCircle className="h-3.5 w-3.5 text-emerald-500" />
                    ) : (
                      <PauseCircle className="h-3.5 w-3.5" />
                    )}
                  </button>
                )}

                {/* Share Amount */}
                <div
                  className="min-w-[60px] text-right"
                  title={
                    isPaused
                      ? 'Excluded from split while paused'
                      : isAdmin
                        ? `Admin base share: ${formatBdt(baseBdt)}`
                        : feeBdt > 0
                          ? `Base ${formatBdt(baseBdt)} + ~${formatBdt(feeBdt)} fee/rounding`
                          : `Share: ${formatBdt(payableBdt)}`
                  }
                >
                  <span
                    className={`text-sm font-semibold font-mono-num ${isPaused
                      ? 'text-zinc-400 line-through'
                      : effectivePaid
                        ? 'text-zinc-600 dark:text-zinc-400'
                        : 'text-zinc-900 dark:text-zinc-100'
                      }`}
                  >
                    {isPaused ? '—' : formatBdt(payableBdt)}
                  </span>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Footer Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-zinc-100 dark:border-zinc-800/80 bg-zinc-50/70 dark:bg-zinc-950/40 px-3.5 py-2">
        <div className="flex flex-wrap items-center gap-0.5">
          <button
            type="button"
            onClick={() => onOpenBroadcast(subscription, summary)}
            className="inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-[11px] font-medium text-zinc-700 dark:text-zinc-300 hover:bg-zinc-200/70 dark:hover:bg-zinc-800 transition-colors"
            title="Generate group status broadcast"
          >
            <MessageSquareText className="h-3.5 w-3.5 text-emerald-500" />
            <span>Broadcast</span>
          </button>

          <button
            type="button"
            onClick={() => onDownloadIcs(subscription, summary)}
            className="inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-[11px] font-medium text-zinc-700 dark:text-zinc-300 hover:bg-zinc-200/70 dark:hover:bg-zinc-800 transition-colors"
            title="Download recurring calendar alert (2 days before renewal)"
          >
            <CalendarPlus className="h-3.5 w-3.5 text-sky-500" />
            <span>.ics</span>
          </button>

          <button
            type="button"
            onClick={() => onOpenHistory(subscription)}
            className="inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-[11px] font-medium text-zinc-700 dark:text-zinc-300 hover:bg-zinc-200/70 dark:hover:bg-zinc-800 transition-colors"
            title="View payment history"
            aria-label="View payment history"
          >
            <History className="h-3.5 w-3.5 text-zinc-400" />
            {subscription.history.length > 0 && (
              <span className="tabular-nums text-[10px] text-zinc-500 dark:text-zinc-400">
                {subscription.history.length}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => onShareLink(subscription, summary)}
            className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-[11px] font-medium text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 hover:bg-zinc-200/70 dark:hover:bg-zinc-800 transition-colors"
            title="Copy read-only share link (#view=...)"
            aria-label="Copy share link"
          >
            <Share2 className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            onClick={() => onEdit(subscription)}
            className="inline-flex items-center justify-center rounded-lg p-1.5 text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 hover:bg-zinc-200/70 dark:hover:bg-zinc-800 transition-colors"
            title="Edit subscription"
            aria-label="Edit subscription"
          >
            <Pencil className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            onClick={() => onDelete(subscription)}
            className="inline-flex items-center justify-center rounded-lg p-1.5 text-zinc-400 hover:text-rose-500 hover:bg-rose-500/10 transition-colors"
            title="Delete subscription"
            aria-label="Delete subscription"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>

        <button
          type="button"
          onClick={() => onRollover(subscription, summary)}
          className="inline-flex items-center gap-1.5 rounded-lg bg-zinc-900 dark:bg-zinc-100 hover:bg-zinc-800 dark:hover:bg-white px-3 py-1.5 text-[11px] font-medium text-white dark:text-zinc-950 transition-colors shrink-0"
          title="Archive this cycle to History and advance to next billing date"
        >
          <RotateCw className="h-3 w-3" />
          <span>Next Cycle</span>
        </button>
      </div>
    </article>
  );
}
