import { useEffect, useMemo, useState } from 'react';
import { Plus, Trash2, X, Equal } from 'lucide-react';
import type {
  AccentColor,
  BillingCycle,
  Currency,
  FeePreset,
  Member,
  RoundingStep,
  SplitMethod,
  Subscription,
  SubscriptionIcon,
} from '../types';
import { computeNextDateForBillingDay, getTodayIso } from '../utils/dates';
import {
  FEE_PRESET_LIST,
  calculateSubscriptionSummary,
  formatBdt,
  formatUsd,
} from '../utils/math';
import { makeId } from '../utils/storage';
import { COLOR_OPTIONS, ICON_OPTIONS, IconBadge } from './IconBadge';

interface SubscriptionModalProps {
  open: boolean;
  editing: Subscription | null;
  usdToBdtRate: number;
  onSave: (sub: Subscription) => void;
  onClose: () => void;
}

function createEmptyDraft(todayIso: string): Subscription {
  const defaultDay = 15;
  return {
    id: makeId('sub'),
    name: '',
    icon: 'credit-card',
    color: 'emerald',
    billingCycle: 'monthly',
    billingDay: defaultDay,
    nextBillingDate: computeNextDateForBillingDay(defaultDay, todayIso),
    currency: 'BDT',
    price: 500,
    splitMethod: 'equal',
    feePreset: 'none',
    customFeePercent: 1.5,
    includeSendMoneyFee: false,
    roundingStep: 5,
    notes: '',
    createdAt: todayIso,
    history: [],
    members: [
      { id: makeId('m'), name: 'Me', isAdmin: true, isPaused: false, paid: true },
      { id: makeId('m'), name: '', phone: '', isAdmin: false, isPaused: false, paid: false },
    ],
  };
}

export function SubscriptionModal({
  open,
  editing,
  usdToBdtRate,
  onSave,
  onClose,
}: SubscriptionModalProps) {
  const [draft, setDraft] = useState<Subscription>(() => createEmptyDraft(getTodayIso()));
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setError('');
    if (editing) {
      setDraft(JSON.parse(JSON.stringify(editing)) as Subscription);
    } else {
      setDraft(createEmptyDraft(getTodayIso()));
    }
  }, [open, editing]);

  const previewSummary = useMemo(
    () => calculateSubscriptionSummary(draft, usdToBdtRate),
    [draft, usdToBdtRate]
  );

  if (!open) return null;

  function updateField<K extends keyof Subscription>(key: K, value: Subscription[K]) {
    setDraft((prev) => ({ ...prev, [key]: value }));
  }

  function handleBillingDayChange(val: number) {
    const day = Math.min(31, Math.max(1, Math.round(val || 1)));
    setDraft((prev) => ({
      ...prev,
      billingDay: day,
      nextBillingDate: editing ? prev.nextBillingDate : computeNextDateForBillingDay(day),
    }));
  }

  function updateMember(id: string, patch: Partial<Member>) {
    setDraft((prev) => ({
      ...prev,
      members: prev.members.map((m) => (m.id === id ? { ...m, ...patch } : m)),
    }));
  }

  function addMember() {
    setDraft((prev) => ({
      ...prev,
      members: [
        ...prev.members,
        { id: makeId('m'), name: '', phone: '', isAdmin: false, isPaused: false, paid: false },
      ],
    }));
  }

  function removeMember(id: string) {
    setDraft((prev) => ({
      ...prev,
      members: prev.members.filter((m) => m.id !== id),
    }));
  }

  function distributeEvenly() {
    const active = draft.members.filter((m) => !m.isPaused);
    if (active.length === 0) return;
    const perPerson = Math.round((draft.price / active.length) * 100) / 100;
    setDraft((prev) => ({
      ...prev,
      members: prev.members.map((m) =>
        m.isPaused ? m : { ...m, customAmount: perPerson }
      ),
    }));
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!draft.name.trim()) {
      setError('Please enter a subscription name.');
      return;
    }
    if (!Number.isFinite(draft.price) || draft.price <= 0) {
      setError('Price must be greater than 0.');
      return;
    }
    const cleanMembers = draft.members
      .map((m) => ({
        ...m,
        name: m.name.trim(),
        phone: m.phone?.trim() || undefined,
      }))
      .filter((m) => m.name.length > 0);

    if (cleanMembers.length === 0) {
      setError('Add at least one member.');
      return;
    }

    onSave({
      ...draft,
      name: draft.name.trim(),
      members: cleanMembers,
    });
  }

  const customSum = draft.members
    .filter((m) => !m.isPaused)
    .reduce((acc, m) => acc + (Number(m.customAmount) || 0), 0);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/65 backdrop-blur-xs sm:p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        className="w-full max-w-2xl max-h-[92vh] sm:max-h-[88vh] flex flex-col rounded-t-2xl sm:rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-zinc-200 dark:border-zinc-800 shrink-0">
          <div className="flex items-center gap-2.5">
            <IconBadge icon={draft.icon} color={draft.color} size="sm" />
            <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
              {editing ? `Edit ${editing.name}` : 'New Shared Subscription'}
            </h2>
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

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-5 space-y-5">
          {error && (
            <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2 text-xs text-rose-600 dark:text-rose-400">
              {error}
            </div>
          )}

          {/* Basic Info */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1.5">
                Subscription Name
              </label>
              <input
                type="text"
                placeholder="e.g., Netflix 4K, Spotify Family, Namecheap Domain"
                value={draft.name}
                onChange={(e) => updateField('name', e.target.value)}
                className="w-full rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 px-3.5 py-2 text-sm text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
              />
            </div>

            {/* Icon picker */}
            <div>
              <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1.5">
                Icon
              </label>
              <div className="flex flex-wrap gap-1.5">
                {ICON_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => updateField('icon', opt.id as SubscriptionIcon)}
                    title={opt.label}
                    className={`rounded-lg p-0.5 transition-all ${
                      draft.icon === opt.id
                        ? 'ring-2 ring-emerald-500 ring-offset-1 ring-offset-white dark:ring-offset-zinc-900'
                        : 'opacity-60 hover:opacity-100'
                    }`}
                  >
                    <IconBadge icon={opt.id} color={draft.color} size="sm" />
                  </button>
                ))}
              </div>
            </div>

            {/* Color picker */}
            <div>
              <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1.5">
                Accent Color
              </label>
              <div className="flex flex-wrap gap-2 pt-1">
                {COLOR_OPTIONS.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => updateField('color', c.id as AccentColor)}
                    title={c.label}
                    className={`h-6 w-6 rounded-full ${c.swatch} transition-transform ${
                      draft.color === c.id
                        ? 'scale-110 ring-2 ring-zinc-900 dark:ring-white ring-offset-2 ring-offset-white dark:ring-offset-zinc-900'
                        : 'opacity-70 hover:opacity-100'
                    }`}
                  />
                ))}
              </div>
            </div>
          </div>

          {/* Pricing & Billing */}
          <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-950/50 p-4 space-y-4">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {/* Currency */}
              <div>
                <label className="block text-[11px] font-medium text-zinc-500 dark:text-zinc-400 mb-1">
                  Currency
                </label>
                <div className="grid grid-cols-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 p-0.5">
                  {(['BDT', 'USD'] as Currency[]).map((cur) => (
                    <button
                      key={cur}
                      type="button"
                      onClick={() => updateField('currency', cur)}
                      className={`rounded-md py-1 text-xs font-medium transition-colors ${
                        draft.currency === cur
                          ? 'bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-950'
                          : 'text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100'
                      }`}
                    >
                      {cur === 'BDT' ? '৳ BDT' : '$ USD'}
                    </button>
                  ))}
                </div>
              </div>

              {/* Price */}
              <div>
                <label className="block text-[11px] font-medium text-zinc-500 dark:text-zinc-400 mb-1">
                  Total Price
                </label>
                <div className="relative">
                  <span className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-xs text-zinc-400">
                    {draft.currency === 'USD' ? '$' : '৳'}
                  </span>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={draft.price}
                    onChange={(e) => updateField('price', Number(e.target.value))}
                    className="w-full rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 pl-6 pr-2.5 py-1.5 text-xs font-medium text-zinc-900 dark:text-zinc-100 font-mono-num focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
                  />
                </div>
              </div>

              {/* Billing Cycle */}
              <div>
                <label className="block text-[11px] font-medium text-zinc-500 dark:text-zinc-400 mb-1">
                  Cycle
                </label>
                <select
                  value={draft.billingCycle}
                  onChange={(e) => updateField('billingCycle', e.target.value as BillingCycle)}
                  className="w-full rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-2.5 py-1.5 text-xs font-medium text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
                >
                  <option value="monthly">Monthly</option>
                  <option value="yearly">Yearly</option>
                </select>
              </div>

              {/* Billing Day */}
              <div>
                <label className="block text-[11px] font-medium text-zinc-500 dark:text-zinc-400 mb-1">
                  Billing Day (1–31)
                </label>
                <input
                  type="number"
                  min={1}
                  max={31}
                  value={draft.billingDay}
                  onChange={(e) => handleBillingDayChange(Number(e.target.value))}
                  className="w-full rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-2.5 py-1.5 text-xs font-medium text-zinc-900 dark:text-zinc-100 tabular-nums focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-medium text-zinc-500 dark:text-zinc-400 mb-1">
                  Next Billing Date
                </label>
                <input
                  type="date"
                  value={draft.nextBillingDate}
                  onChange={(e) => updateField('nextBillingDate', e.target.value)}
                  className="w-full rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-2.5 py-1.5 text-xs font-medium text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
                />
              </div>

              <div className="flex items-end">
                <div className="w-full rounded-lg border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-3 py-1.5 flex items-center justify-between text-xs">
                  <span className="text-zinc-500 dark:text-zinc-400">Converted Total</span>
                  <span className="font-semibold font-mono-num text-zinc-900 dark:text-zinc-100">
                    {formatBdt(previewSummary.totalBdt)}
                    {draft.currency === 'USD' && (
                      <span className="ml-1 font-normal text-zinc-400">
                        (@ ৳{usdToBdtRate})
                      </span>
                    )}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Fee & Split Math */}
          <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-950/50 p-4 space-y-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold text-zinc-800 dark:text-zinc-200">
                Split & bKash / Nagad Fee Math
              </span>
              <div className="inline-flex rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 p-0.5">
                {(['equal', 'custom'] as SplitMethod[]).map((method) => (
                  <button
                    key={method}
                    type="button"
                    onClick={() => updateField('splitMethod', method)}
                    className={`rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors ${
                      draft.splitMethod === method
                        ? 'bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-950'
                        : 'text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100'
                    }`}
                  >
                    {method === 'equal' ? 'Equal Split' : 'Custom Share'}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="sm:col-span-2">
                <label className="block text-[11px] font-medium text-zinc-500 dark:text-zinc-400 mb-1">
                  Mobile Banking Fee Add-On
                </label>
                <div className="flex items-center gap-2">
                  <select
                    value={draft.feePreset}
                    onChange={(e) => updateField('feePreset', e.target.value as FeePreset)}
                    className="flex-1 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-2.5 py-1.5 text-xs font-medium text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
                  >
                    {FEE_PRESET_LIST.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.label}
                      </option>
                    ))}
                  </select>
                  {draft.feePreset === 'custom' && (
                    <div className="relative w-20">
                      <input
                        type="number"
                        step="0.01"
                        min="0"
                        max="20"
                        value={draft.customFeePercent}
                        onChange={(e) => updateField('customFeePercent', Number(e.target.value))}
                        className="w-full rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 pl-2 pr-5 py-1.5 text-xs font-medium font-mono-num text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
                      />
                      <span className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 text-xs text-zinc-400">
                        %
                      </span>
                    </div>
                  )}
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-medium text-zinc-500 dark:text-zinc-400 mb-1">
                  Clean Rounding
                </label>
                <div className="grid grid-cols-3 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 p-0.5">
                  {([1, 5, 10] as RoundingStep[]).map((step) => (
                    <button
                      key={step}
                      type="button"
                      onClick={() => updateField('roundingStep', step)}
                      className={`rounded-md py-1 text-[11px] font-medium transition-colors tabular-nums ${
                        draft.roundingStep === step
                          ? 'bg-emerald-600 text-white'
                          : 'text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100'
                      }`}
                    >
                      ৳{step}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <label className="inline-flex items-center gap-2 cursor-pointer select-none text-xs text-zinc-700 dark:text-zinc-300">
              <input
                type="checkbox"
                checked={draft.includeSendMoneyFee}
                onChange={(e) => updateField('includeSendMoneyFee', e.target.checked)}
                className="h-3.5 w-3.5 rounded border-zinc-300 dark:border-zinc-600 accent-emerald-600"
              />
              <span>Add ৳5 send-money charge per non-admin member</span>
            </label>
          </div>

          {/* Members */}
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold text-zinc-800 dark:text-zinc-200">
                Members ({draft.members.length})
              </span>
              <div className="flex items-center gap-2">
                {draft.splitMethod === 'custom' && (
                  <button
                    type="button"
                    onClick={distributeEvenly}
                    className="inline-flex items-center gap-1 rounded-lg border border-zinc-200 dark:border-zinc-700 px-2 py-1 text-[11px] font-medium text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
                  >
                    <Equal className="h-3 w-3" />
                    Distribute Evenly
                  </button>
                )}
                <button
                  type="button"
                  onClick={addMember}
                  className="inline-flex items-center gap-1 rounded-lg bg-zinc-900 dark:bg-zinc-100 px-2.5 py-1 text-[11px] font-medium text-white dark:text-zinc-950 hover:bg-zinc-800 dark:hover:bg-white transition-colors"
                >
                  <Plus className="h-3 w-3" />
                  Add Member
                </button>
              </div>
            </div>

            {draft.splitMethod === 'custom' && (
              <div className="text-[11px] text-zinc-500 dark:text-zinc-400 tabular-nums">
                Sum of custom shares:{' '}
                <strong
                  className={
                    Math.abs(customSum - draft.price) < 0.05
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : 'text-amber-600 dark:text-amber-400'
                  }
                >
                  {draft.currency === 'USD' ? formatUsd(customSum) : formatBdt(customSum)}
                </strong>{' '}
                / {draft.currency === 'USD' ? formatUsd(draft.price) : formatBdt(draft.price)}
              </div>
            )}

            <div className="space-y-2">
              {draft.members.map((m, idx) => {
                const calc = previewSummary.memberCalcs[idx];
                return (
                  <div
                    key={m.id}
                    className={`rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-950/40 p-2.5 space-y-2 ${
                      m.isPaused ? 'opacity-60' : ''
                    }`}
                  >
                    <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
                      <input
                        type="text"
                        placeholder="Member name"
                        value={m.name}
                        onChange={(e) => updateMember(m.id, { name: e.target.value })}
                        className="sm:col-span-4 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-2.5 py-1.5 text-xs text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
                      />
                      <input
                        type="tel"
                        placeholder="WhatsApp (017...)"
                        value={m.phone ?? ''}
                        onChange={(e) => updateMember(m.id, { phone: e.target.value })}
                        className="sm:col-span-4 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-2.5 py-1.5 text-xs text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
                      />
                      {draft.splitMethod === 'custom' ? (
                        <div className="sm:col-span-2 relative">
                          <span className="pointer-events-none absolute left-2 top-1/2 -translate-y-1/2 text-[11px] text-zinc-400">
                            {draft.currency === 'USD' ? '$' : '৳'}
                          </span>
                          <input
                            type="number"
                            step="0.01"
                            min="0"
                            placeholder="Share"
                            value={m.customAmount ?? ''}
                            onChange={(e) =>
                              updateMember(m.id, {
                                customAmount: e.target.value === '' ? 0 : Number(e.target.value),
                              })
                            }
                            className="w-full rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 pl-5 pr-2 py-1.5 text-xs font-mono-num text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
                          />
                        </div>
                      ) : (
                        <div className="sm:col-span-2 text-right text-xs font-semibold font-mono-num text-zinc-700 dark:text-zinc-300 px-1">
                          {m.isPaused ? 'Paused' : formatBdt(calc?.payableBdt ?? 0)}
                        </div>
                      )}

                      <div className="sm:col-span-2 flex items-center justify-end gap-1">
                        {draft.splitMethod === 'custom' && (
                          <span className="text-[11px] font-mono-num text-emerald-600 dark:text-emerald-400 mr-1">
                            {m.isPaused ? '—' : formatBdt(calc?.payableBdt ?? 0)}
                          </span>
                        )}
                        <button
                          type="button"
                          onClick={() => removeMember(m.id)}
                          disabled={draft.members.length <= 1}
                          className="rounded-lg p-1.5 text-zinc-400 hover:text-rose-500 hover:bg-rose-500/10 disabled:opacity-30 transition-colors"
                          aria-label="Remove member"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-4 px-0.5 text-[11px] text-zinc-600 dark:text-zinc-400">
                      <label className="inline-flex items-center gap-1.5 cursor-pointer select-none">
                        <input
                          type="checkbox"
                          checked={m.isAdmin}
                          onChange={(e) =>
                            updateMember(m.id, {
                              isAdmin: e.target.checked,
                              paid: e.target.checked ? true : m.paid,
                            })
                          }
                          className="h-3.5 w-3.5 rounded accent-emerald-600"
                        />
                        <span>Me (Admin — auto-paid, no fee)</span>
                      </label>

                      {!m.isAdmin && (
                        <label className="inline-flex items-center gap-1.5 cursor-pointer select-none">
                          <input
                            type="checkbox"
                            checked={m.isPaused}
                            onChange={(e) => updateMember(m.id, { isPaused: e.target.checked })}
                            className="h-3.5 w-3.5 rounded accent-amber-500"
                          />
                          <span>Pause this cycle</span>
                        </label>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Footer Submit Buttons */}
          <div className="flex items-center justify-end gap-2 pt-2 border-t border-zinc-200 dark:border-zinc-800">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-zinc-200 dark:border-zinc-700 px-4 py-2 text-xs font-medium text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl bg-emerald-600 hover:bg-emerald-500 px-4 py-2 text-xs font-semibold text-white transition-colors"
            >
              {editing ? 'Save Changes' : 'Create Subscription'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
