import type { BillingCycle } from '../types';

const MONTH_NAMES_SHORT = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
];

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

export function toIsoDate(d: Date): string {
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}

/**
 * Parse YYYY-MM-DD as a pure local calendar date (never UTC shift).
 */
export function parseIsoDate(iso: string): Date {
  const parts = iso.slice(0, 10).split('-').map(Number);
  const year = parts[0] || 2026;
  const month = (parts[1] || 1) - 1;
  const day = parts[2] || 1;
  return new Date(year, month, day);
}

export function getTodayIso(): string {
  return toIsoDate(new Date());
}

export function addDaysIso(iso: string, days: number): string {
  const d = parseIsoDate(iso);
  d.setDate(d.getDate() + days);
  return toIsoDate(d);
}

export function daysUntil(targetIso: string, todayIso: string = getTodayIso()): number {
  const target = parseIsoDate(targetIso);
  const today = parseIsoDate(todayIso);
  const utcTarget = Date.UTC(target.getFullYear(), target.getMonth(), target.getDate());
  const utcToday = Date.UTC(today.getFullYear(), today.getMonth(), today.getDate());
  return Math.round((utcTarget - utcToday) / 86_400_000);
}

export function daysInMonth(year: number, month1To12: number): number {
  return new Date(year, month1To12, 0).getDate();
}

/**
 * Advance a billing date by +1 month or +1 year, clamping the day to the
 * last day of shorter months (e.g., Jan 31 -> Feb 28 -> Mar 31, leap Feb 29).
 */
export function advanceBillingDate(
  currentIso: string,
  billingDay: number,
  cycle: BillingCycle
): string {
  const d = parseIsoDate(currentIso);
  const safeBillingDay = Math.min(31, Math.max(1, Math.round(billingDay)));
  let nextYear = d.getFullYear();
  let nextMonth1To12 = d.getMonth() + 1;

  if (cycle === 'yearly') {
    nextYear += 1;
  } else {
    nextMonth1To12 += 1;
    if (nextMonth1To12 > 12) {
      nextMonth1To12 = 1;
      nextYear += 1;
    }
  }

  const maxDay = daysInMonth(nextYear, nextMonth1To12);
  const clampedDay = Math.min(safeBillingDay, maxDay);
  return `${nextYear}-${pad2(nextMonth1To12)}-${pad2(clampedDay)}`;
}

/**
 * Compute the next occurrence of billingDay on or after todayIso.
 */
export function computeNextDateForBillingDay(
  billingDay: number,
  todayIso: string = getTodayIso()
): string {
  const safeDay = Math.min(31, Math.max(1, Math.round(billingDay)));
  const today = parseIsoDate(todayIso);
  const year = today.getFullYear();
  const month1To12 = today.getMonth() + 1;
  const maxDayThisMonth = daysInMonth(year, month1To12);
  const candidateDay = Math.min(safeDay, maxDayThisMonth);
  const candidateIso = `${year}-${pad2(month1To12)}-${pad2(candidateDay)}`;

  if (daysUntil(candidateIso, todayIso) >= 0) {
    return candidateIso;
  }

  return advanceBillingDate(candidateIso, safeDay, 'monthly');
}

export function formatShortDate(iso: string, todayIso: string = getTodayIso()): string {
  const d = parseIsoDate(iso);
  const today = parseIsoDate(todayIso);
  const label = `${d.getDate()} ${MONTH_NAMES_SHORT[d.getMonth()]}`;
  return d.getFullYear() !== today.getFullYear() ? `${label} ${d.getFullYear()}` : label;
}

export function formatDateWithYear(iso: string): string {
  const d = parseIsoDate(iso);
  return `${d.getDate()} ${MONTH_NAMES_SHORT[d.getMonth()]} ${d.getFullYear()}`;
}

export function ordinal(day: number): string {
  const n = Math.min(31, Math.max(1, Math.round(day)));
  if (n >= 11 && n <= 13) return `${n}th`;
  switch (n % 10) {
    case 1: return `${n}st`;
    case 2: return `${n}nd`;
    case 3: return `${n}rd`;
    default: return `${n}th`;
  }
}
