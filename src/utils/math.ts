import type { FeePreset, Member, RoundingStep, Subscription } from '../types';
import { daysUntil, getTodayIso } from './dates';

export interface FeePresetMeta {
  id: FeePreset;
  label: string;
  shortLabel: string;
  percent: number;
}

export const FEE_PRESETS: Record<FeePreset, FeePresetMeta> = {
  none: { id: 'none', label: 'No fee (0%)', shortLabel: 'No fee', percent: 0 },
  bkash_185: { id: 'bkash_185', label: 'bKash Cash-Out (1.85%)', shortLabel: 'bKash 1.85%', percent: 1.85 },
  bkash_1395: { id: 'bkash_1395', label: 'bKash Priyo / App (1.395%)', shortLabel: 'bKash 1.395%', percent: 1.395 },
  nagad_1299: { id: 'nagad_1299', label: 'Nagad App (1.299%)', shortLabel: 'Nagad 1.299%', percent: 1.299 },
  custom: { id: 'custom', label: 'Custom %', shortLabel: 'Custom', percent: 0 },
};

export const FEE_PRESET_LIST: FeePresetMeta[] = [
  FEE_PRESETS.none,
  FEE_PRESETS.bkash_185,
  FEE_PRESETS.bkash_1395,
  FEE_PRESETS.nagad_1299,
  FEE_PRESETS.custom,
];

export const SEND_MONEY_FEE_BDT = 5;

export function getEffectiveFeePercent(sub: Pick<Subscription, 'feePreset' | 'customFeePercent'>): number {
  if (sub.feePreset === 'custom') {
    return Math.max(0, Number.isFinite(sub.customFeePercent) ? sub.customFeePercent : 0);
  }
  return FEE_PRESETS[sub.feePreset]?.percent ?? 0;
}

export function getFeeShortLabel(
  sub: Pick<Subscription, 'feePreset' | 'customFeePercent' | 'includeSendMoneyFee'>
): string {
  const pct = getEffectiveFeePercent(sub);
  if (pct <= 0 && !sub.includeSendMoneyFee) return '';

  let base = '';
  if (sub.feePreset === 'bkash_185') base = 'bKash 1.85%';
  else if (sub.feePreset === 'bkash_1395') base = 'bKash 1.395%';
  else if (sub.feePreset === 'nagad_1299') base = 'Nagad 1.299%';
  else if (pct > 0) base = `${pct}% fee`;

  if (sub.includeSendMoneyFee) {
    return base ? `${base} + ৳5` : '৳5 send fee';
  }
  return base;
}

export function getFeeNoteText(
  sub: Pick<Subscription, 'feePreset' | 'customFeePercent' | 'includeSendMoneyFee'>
): string {
  const pct = getEffectiveFeePercent(sub);
  if (pct <= 0 && !sub.includeSendMoneyFee) return '';

  if (sub.feePreset === 'bkash_185' || sub.feePreset === 'bkash_1395') {
    return sub.includeSendMoneyFee ? ' (incl. bKash charge & ৳5 send fee)' : ' (incl. bKash charge)';
  }
  if (sub.feePreset === 'nagad_1299') {
    return sub.includeSendMoneyFee ? ' (incl. Nagad charge & ৳5 send fee)' : ' (incl. Nagad charge)';
  }
  if (pct > 0) {
    return sub.includeSendMoneyFee ? ` (incl. ${pct}% & ৳5 fee)` : ` (incl. ${pct}% fee)`;
  }
  return ' (incl. ৳5 send fee)';
}

export function roundToStep(amount: number, step: RoundingStep): number {
  const safeStep = step === 5 || step === 10 ? step : 1;
  return Math.max(0, Math.round(amount / safeStep) * safeStep);
}

export interface MemberCalculation {
  member: Member;
  baseBdt: number;
  feeBdt: number;
  payableBdt: number;
  effectivePaid: boolean;
}

export type SubscriptionStatus = 'paid' | 'due-soon' | 'overdue' | 'upcoming';

export interface SubscriptionSummary {
  totalBdt: number;
  monthlyTotalBdt: number;
  myShareBdt: number;
  myMonthlyShareBdt: number;
  othersTotalBdt: number;
  othersMonthlyBdt: number;
  collectedBdt: number;
  totalCollectibleWithAdminBdt: number;
  pendingToCollectBdt: number;
  pendingNonAdminCount: number;
  paidCount: number;
  activeCount: number;
  pausedCount: number;
  feePercent: number;
  feeShortLabel: string;
  daysLeft: number;
  allPaid: boolean;
  status: SubscriptionStatus;
  memberCalcs: MemberCalculation[];
}

export function calculateSubscriptionSummary(
  sub: Subscription,
  usdToBdtRate: number,
  todayIso: string = getTodayIso()
): SubscriptionSummary {
  const safeRate = usdToBdtRate > 0 ? usdToBdtRate : 1;
  const rawPrice = Number.isFinite(sub.price) ? Math.max(0, sub.price) : 0;
  const totalBdt = sub.currency === 'USD' ? rawPrice * safeRate : rawPrice;
  const monthlyTotalBdt = sub.billingCycle === 'yearly' ? totalBdt / 12 : totalBdt;

  const activeMembers = sub.members.filter((m) => !m.isPaused);
  const pausedCount = sub.members.length - activeMembers.length;
  const activeCount = activeMembers.length;
  const equalBaseBdt = activeCount > 0 ? totalBdt / activeCount : 0;

  const feePercent = getEffectiveFeePercent(sub);
  const sendFee = sub.includeSendMoneyFee ? SEND_MONEY_FEE_BDT : 0;

  let myShareBdt = 0;
  let othersTotalBdt = 0;
  let collectedBdt = 0;
  let totalCollectibleWithAdminBdt = 0;
  let pendingToCollectBdt = 0;
  let pendingNonAdminCount = 0;
  let paidCount = 0;

  const memberCalcs: MemberCalculation[] = sub.members.map((member) => {
    if (member.isPaused) {
      return {
        member,
        baseBdt: 0,
        feeBdt: 0,
        payableBdt: 0,
        effectivePaid: false,
      };
    }

    const baseBdt =
      sub.splitMethod === 'custom'
        ? (sub.currency === 'USD'
            ? (Math.max(0, member.customAmount ?? 0)) * safeRate
            : Math.max(0, member.customAmount ?? 0))
        : equalBaseBdt;

    if (member.isAdmin) {
      const payableBdt = Math.round(baseBdt);
      myShareBdt += payableBdt;
      totalCollectibleWithAdminBdt += payableBdt;
      collectedBdt += payableBdt;
      paidCount += 1;
      return {
        member,
        baseBdt,
        feeBdt: 0,
        payableBdt,
        effectivePaid: true,
      };
    }

    const withFeeRaw = baseBdt * (1 + feePercent / 100) + sendFee;
    const payableBdt = roundToStep(withFeeRaw, sub.roundingStep);
    const feeBdt = Math.max(0, payableBdt - baseBdt);

    othersTotalBdt += payableBdt;
    totalCollectibleWithAdminBdt += payableBdt;

    if (member.paid) {
      collectedBdt += payableBdt;
      paidCount += 1;
    } else {
      pendingToCollectBdt += payableBdt;
      pendingNonAdminCount += 1;
    }

    return {
      member,
      baseBdt,
      feeBdt,
      payableBdt,
      effectivePaid: member.paid,
    };
  });

  const cycleDivisor = sub.billingCycle === 'yearly' ? 12 : 1;
  const myMonthlyShareBdt = myShareBdt / cycleDivisor;
  const othersMonthlyBdt = othersTotalBdt / cycleDivisor;
  const daysLeft = daysUntil(sub.nextBillingDate, todayIso);
  const allPaid = activeCount > 0 && pendingNonAdminCount === 0;

  let status: SubscriptionStatus;
  if (allPaid) {
    status = 'paid';
  } else if (daysLeft < 0) {
    status = 'overdue';
  } else if (daysLeft <= 5) {
    status = 'due-soon';
  } else {
    status = 'upcoming';
  }

  return {
    totalBdt,
    monthlyTotalBdt,
    myShareBdt,
    myMonthlyShareBdt,
    othersTotalBdt,
    othersMonthlyBdt,
    collectedBdt,
    totalCollectibleWithAdminBdt,
    pendingToCollectBdt,
    pendingNonAdminCount,
    paidCount,
    activeCount,
    pausedCount,
    feePercent,
    feeShortLabel: getFeeShortLabel(sub),
    daysLeft,
    allPaid,
    status,
    memberCalcs,
  };
}

export interface TimelineItem {
  subscription: Subscription;
  summary: SubscriptionSummary;
}

export interface DashboardStats {
  totalMonthlyBurn: number;
  myMonthlyShare: number;
  othersMonthlyCollect: number;
  pendingThisCycle: number;
  pendingMemberCount: number;
  dueSoonCount: number;
  overdueCount: number;
  settledCount: number;
  timeline: TimelineItem[];
}

export function calculateDashboardStats(
  subscriptions: Subscription[],
  usdToBdtRate: number,
  todayIso: string = getTodayIso()
): DashboardStats {
  let totalMonthlyBurn = 0;
  let myMonthlyShare = 0;
  let othersMonthlyCollect = 0;
  let pendingThisCycle = 0;
  let pendingMemberCount = 0;
  let dueSoonCount = 0;
  let overdueCount = 0;
  let settledCount = 0;

  const timeline: TimelineItem[] = subscriptions.map((subscription) => {
    const summary = calculateSubscriptionSummary(subscription, usdToBdtRate, todayIso);
    totalMonthlyBurn += summary.monthlyTotalBdt;
    myMonthlyShare += summary.myMonthlyShareBdt;
    othersMonthlyCollect += summary.othersMonthlyBdt;
    pendingThisCycle += summary.pendingToCollectBdt;
    pendingMemberCount += summary.pendingNonAdminCount;

    if (summary.status === 'overdue') overdueCount += 1;
    else if (summary.status === 'due-soon') dueSoonCount += 1;
    else if (summary.status === 'paid') settledCount += 1;

    return { subscription, summary };
  });

  timeline.sort((a, b) => a.summary.daysLeft - b.summary.daysLeft);

  return {
    totalMonthlyBurn: Math.round(totalMonthlyBurn),
    myMonthlyShare: Math.round(myMonthlyShare),
    othersMonthlyCollect: Math.round(othersMonthlyCollect),
    pendingThisCycle: Math.round(pendingThisCycle),
    pendingMemberCount,
    dueSoonCount,
    overdueCount,
    settledCount,
    timeline,
  };
}

export function formatBdt(amount: number): string {
  const rounded = Math.round(amount);
  return `৳${rounded.toLocaleString('en-US')}`;
}

export function formatUsd(amount: number): string {
  return `$${Number.isInteger(amount) ? amount : amount.toFixed(2)}`;
}
