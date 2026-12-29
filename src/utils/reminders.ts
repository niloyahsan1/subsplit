import type { AppSettings, Member, ReminderTone, Subscription } from '../types';
import { formatShortDate } from './dates';
import { formatBdt, getFeeNoteText, type SubscriptionSummary } from './math';

export const DEFAULT_TEMPLATES: Record<ReminderTone, string> = {
  friendly:
    "Hey {name}! Just a quick reminder that the {subName} cycle renews on {date}. Your share is {amount}{feeNote}. You can send it to {paymentInfo} whenever you're free. Thanks!",
  short:
    '{name}, friendly reminder: {subName} ({date}) share is {amount}{feeNote}. Send to: {paymentInfo}. Thanks!',
  formal:
    'Hello {name}, this is a reminder that our shared {subName} subscription renews on {date}. Your payable share is {amount}{feeNote}. Please transfer to {paymentInfo} at your convenience. Thank you.',
};

/**
 * Normalize a phone number for WhatsApp wa.me links.
 * Converts local Bangladeshi 01XXXXXXXXX (11 digits) to 8801XXXXXXXXX.
 */
export function normalizeWhatsAppPhone(phone?: string): string {
  if (!phone) return '';
  const digits = phone.replace(/\D/g, '');
  if (!digits) return '';
  if (digits.length === 11 && digits.startsWith('01')) {
    return `88${digits}`;
  }
  return digits;
}

export function buildIndividualReminder(
  sub: Subscription,
  member: Member,
  payableBdt: number,
  settings: Pick<AppSettings, 'reminderTone' | 'customTemplates' | 'defaultPaymentInfo'>
): string {
  const template =
    settings.customTemplates[settings.reminderTone]?.trim() ||
    DEFAULT_TEMPLATES[settings.reminderTone];

  const paymentInfo = settings.defaultPaymentInfo.trim() || 'my bKash/Nagad';
  const feeNote = getFeeNoteText(sub);
  const dateLabel = formatShortDate(sub.nextBillingDate);

  return template
    .replaceAll('{name}', member.name)
    .replaceAll('{subName}', sub.name)
    .replaceAll('{date}', dateLabel)
    .replaceAll('{amount}', formatBdt(payableBdt))
    .replaceAll('{feeNote}', feeNote)
    .replaceAll('{paymentInfo}', paymentInfo);
}

export function buildWhatsAppUrl(phone: string | undefined, message: string): string {
  const normalized = normalizeWhatsAppPhone(phone);
  const encoded = encodeURIComponent(message);
  return normalized ? `https://wa.me/${normalized}?text=${encoded}` : `https://wa.me/?text=${encoded}`;
}

export function buildGroupBroadcast(
  sub: Subscription,
  summary: SubscriptionSummary,
  settings: Pick<AppSettings, 'defaultPaymentInfo'>
): string {
  const dateLabel = formatShortDate(sub.nextBillingDate);
  const feeNote = getFeeNoteText(sub);
  const paymentInfo = settings.defaultPaymentInfo.trim() || 'my bKash/Nagad';

  const paidLines: string[] = [];
  const pendingLines: string[] = [];
  const pausedLines: string[] = [];

  for (const calc of summary.memberCalcs) {
    if (calc.member.isPaused) {
      pausedLines.push(`⏸️ ${calc.member.name} (paused)`);
      continue;
    }
    const label = calc.member.isAdmin ? `${calc.member.name} (Admin)` : calc.member.name;
    const methodSuffix =
      !calc.member.isAdmin && calc.member.paymentMethod ? ` • ${calc.member.paymentMethod}` : '';

    if (calc.effectivePaid) {
      paidLines.push(`✅ ${label} — ${formatBdt(calc.payableBdt)}${methodSuffix}`);
    } else {
      pendingLines.push(`⏳ ${label} — ${formatBdt(calc.payableBdt)}`);
    }
  }

  const parts: string[] = [
    `*${sub.name}* — Renewal: ${dateLabel}`,
    `Progress: ${summary.paidCount}/${summary.activeCount} paid (${formatBdt(summary.collectedBdt)} / ${formatBdt(summary.totalCollectibleWithAdminBdt)})${feeNote}`,
  ];

  if (paidLines.length > 0) {
    parts.push('', '*Paid:*', ...paidLines);
  }
  if (pendingLines.length > 0) {
    parts.push('', '*Pending:*', ...pendingLines);
  }
  if (pausedLines.length > 0) {
    parts.push('', ...pausedLines);
  }
  if (pendingLines.length > 0) {
    parts.push('', `Send to: ${paymentInfo}`);
  }

  return parts.join('\n');
}
