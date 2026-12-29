import type { Subscription } from '../types';
import { addDaysIso, formatShortDate } from './dates';
import { formatBdt, type SubscriptionSummary } from './math';

function toIcsDate(iso: string): string {
  return iso.slice(0, 10).replace(/-/g, '');
}

function escapeIcsText(text: string): string {
  return text
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .replace(/\r?\n/g, '\\n');
}

function slugify(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'subscription';
}

/**
 * Generates an RFC 5545 compliant recurring .ics reminder placed 2 days
 * before the subscription's nextBillingDate.
 */
export function generateSubscriptionIcs(
  sub: Subscription,
  summary: SubscriptionSummary
): string {
  const reminderDateIso = addDaysIso(sub.nextBillingDate, -2);
  const reminderEndIso = addDaysIso(reminderDateIso, 1);
  const freq = sub.billingCycle === 'yearly' ? 'YEARLY' : 'MONTHLY';

  const now = new Date();
  const dtStamp = now.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
  const uid = `subsplit-${sub.id}-${toIcsDate(sub.nextBillingDate)}@subsplit.local`;

  const memberLines = summary.memberCalcs
    .filter((c) => !c.member.isPaused)
    .map((c) => {
      const role = c.member.isAdmin ? ' (Admin)' : '';
      return `- ${c.member.name}${role}: ${formatBdt(c.payableBdt)}`;
    })
    .join('\n');

  const description = [
    `${sub.name} renews on ${formatShortDate(sub.nextBillingDate)} (in 2 days).`,
    `Total: ${formatBdt(summary.totalBdt)}${summary.feeShortLabel ? ` (${summary.feeShortLabel} applied to members)` : ''}`,
    `Pending to collect: ${formatBdt(summary.pendingToCollectBdt)}`,
    '',
    'Shares:',
    memberLines,
  ].join('\n');

  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//SubSplit//Subscription Renewal Tracker//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${uid}`,
    `DTSTAMP:${dtStamp}`,
    `DTSTART;VALUE=DATE:${toIcsDate(reminderDateIso)}`,
    `DTEND;VALUE=DATE:${toIcsDate(reminderEndIso)}`,
    `RRULE:FREQ=${freq}`,
    `SUMMARY:${escapeIcsText(`SubSplit: ${sub.name} renews in 2 days`)}`,
    `DESCRIPTION:${escapeIcsText(description)}`,
    'BEGIN:VALARM',
    'ACTION:DISPLAY',
    `DESCRIPTION:${escapeIcsText(`Collect shares for ${sub.name} (${formatBdt(summary.totalBdt)})`)}`,
    'TRIGGER:PT9H',
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
  ];

  return lines.join('\r\n') + '\r\n';
}

export function downloadIcsFile(
  sub: Subscription,
  summary: SubscriptionSummary
): void {
  const ics = generateSubscriptionIcs(sub, summary);
  const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `subsplit-${slugify(sub.name)}.ics`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
