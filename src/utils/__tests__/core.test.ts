import { describe, expect, it } from 'vitest';
import { advanceBillingDate, daysUntil } from '../dates';
import { calculateDashboardStats, calculateSubscriptionSummary, roundToStep } from '../math';
import {
  DEFAULT_TEMPLATES,
  buildGroupBroadcast,
  buildIndividualReminder,
  normalizeWhatsAppPhone,
} from '../reminders';
import { generateSubscriptionIcs } from '../ics';
import { createShareSnapshot, decodeShareHash, encodeSharePayload } from '../shareLink';
import { archiveCurrentCycle, createSeedState, parseImportedJson } from '../storage';
import type { Subscription } from '../../types';

describe('dates', () => {
  it('handles short months and snaps back to billingDay=31', () => {
    expect(advanceBillingDate('2026-01-31', 31, 'monthly')).toBe('2026-02-28');
    expect(advanceBillingDate('2026-02-28', 31, 'monthly')).toBe('2026-03-31');
    expect(advanceBillingDate('2028-01-31', 31, 'monthly')).toBe('2028-02-29'); // leap year
    expect(advanceBillingDate('2026-12-31', 31, 'monthly')).toBe('2027-01-31');
  });

  it('handles yearly rollover including leap day clamping', () => {
    expect(advanceBillingDate('2028-02-29', 29, 'yearly')).toBe('2029-02-28');
    expect(advanceBillingDate('2026-05-15', 15, 'yearly')).toBe('2027-05-15');
  });

  it('calculates day differences accurately without UTC drift', () => {
    expect(daysUntil('2026-12-31', '2026-12-29')).toBe(2);
    expect(daysUntil('2026-12-27', '2026-12-29')).toBe(-2);
  });
});

describe('math & splits', () => {
  const baseSub: Subscription = {
    id: 'test_1',
    name: 'Test Sub',
    icon: 'bot',
    color: 'emerald',
    billingCycle: 'monthly',
    billingDay: 5,
    nextBillingDate: '2026-12-31',
    currency: 'USD',
    price: 20,
    splitMethod: 'equal',
    feePreset: 'bkash_185',
    customFeePercent: 1.85,
    includeSendMoneyFee: false,
    roundingStep: 10,
    members: [
      { id: '1', name: 'Me', isAdmin: true, isPaused: false, paid: false },
      { id: '2', name: 'A', isAdmin: false, isPaused: false, paid: true, paymentMethod: 'bKash' },
      { id: '3', name: 'B', isAdmin: false, isPaused: false, paid: false },
      { id: '4', name: 'C', isAdmin: false, isPaused: true, paid: false },
    ],
    history: [],
    createdAt: '2026-12-01',
  };

  it('rounds amounts to nearest step', () => {
    expect(roundToStep(152, 5)).toBe(150);
    expect(roundToStep(153, 5)).toBe(155);
    expect(roundToStep(614, 10)).toBe(610);
    expect(roundToStep(616, 10)).toBe(620);
  });

  it('excludes paused members from split and admin from fees & pending', () => {
    // 20 * 120 = 2400 BDT over 3 active members => 800 base each
    const summary = calculateSubscriptionSummary(baseSub, 120, '2026-12-29');
    expect(summary.totalBdt).toBe(2400);
    expect(summary.activeCount).toBe(3);
    expect(summary.pausedCount).toBe(1);

    const adminCalc = summary.memberCalcs[0];
    expect(adminCalc.payableBdt).toBe(800);
    expect(adminCalc.feeBdt).toBe(0);
    expect(adminCalc.effectivePaid).toBe(true);

    // 800 * 1.0185 = 814.8 -> nearest 10 = 810
    const memberACalc = summary.memberCalcs[1];
    expect(memberACalc.payableBdt).toBe(810);

    const memberBCalc = summary.memberCalcs[2];
    expect(memberBCalc.payableBdt).toBe(810);

    const pausedCalc = summary.memberCalcs[3];
    expect(pausedCalc.payableBdt).toBe(0);

    expect(summary.pendingToCollectBdt).toBe(810);
    expect(summary.pendingNonAdminCount).toBe(1);
    expect(summary.paidCount).toBe(2);
    expect(summary.status).toBe('due-soon');
  });

  it('supports Nagad 1.299%, bKash Priyo 1.395%, and +৳5 send money', () => {
    const nagadSub: Subscription = {
      ...baseSub,
      currency: 'BDT',
      price: 1000,
      feePreset: 'nagad_1299',
      includeSendMoneyFee: true,
      roundingStep: 5,
      members: [
        { id: '1', name: 'Me', isAdmin: true, isPaused: false, paid: true },
        { id: '2', name: 'Karim', isAdmin: false, isPaused: false, paid: false },
      ],
    };
    const s = calculateSubscriptionSummary(nagadSub, 122, '2026-12-29');
    // base 500 -> 500 * 1.01299 + 5 = 511.495 -> nearest 5 = 510
    expect(s.memberCalcs[1].payableBdt).toBe(510);

    const priyoSub: Subscription = { ...nagadSub, feePreset: 'bkash_1395' };
    const s2 = calculateSubscriptionSummary(priyoSub, 122, '2026-12-29');
    // base 500 -> 500 * 1.01395 + 5 = 511.975 -> nearest 5 = 510
    expect(s2.memberCalcs[1].payableBdt).toBe(510);
  });

  it('updates active USD totals on rate change without changing archived history', () => {
    const state = createSeedState('2026-12-29');
    const chatGpt = state.subscriptions.find((s) => s.id === 'sub_chatgpt')!;
    const archive = archiveCurrentCycle(chatGpt, 122);
    expect(archive.usdRateUsed).toBe(122);
    expect(archive.totalBdt).toBe(2440);

    const statsAfterRateJump = calculateDashboardStats(state.subscriptions, 130, '2026-12-29');
    const chatGptAfter = statsAfterRateJump.timeline.find(
      (i) => i.subscription.id === 'sub_chatgpt'
    )!;
    expect(chatGptAfter.summary.totalBdt).toBe(2600);
    // Archived snapshot stays frozen
    expect(archive.totalBdt).toBe(2440);
  });
});

describe('reminders', () => {
  it('normalizes Bangladeshi local numbers for WhatsApp', () => {
    expect(normalizeWhatsAppPhone('01711-223344')).toBe('8801711223344');
    expect(normalizeWhatsAppPhone('+880 1811 223355')).toBe('8801811223355');
    expect(normalizeWhatsAppPhone('')).toBe('');
  });

  it('interpolates individual reminders and group broadcasts', () => {
    const state = createSeedState('2026-12-29');
    const sub = state.subscriptions[0];
    const summary = calculateSubscriptionSummary(sub, 122, '2026-12-29');
    const member = sub.members[2];

    const msg = buildIndividualReminder(sub, member, 620, {
      reminderTone: 'friendly',
      customTemplates: DEFAULT_TEMPLATES,
      defaultPaymentInfo: 'bKash 01700-000000',
    });
    expect(msg).toContain('Karim');
    expect(msg).toContain('ChatGPT Go');
    expect(msg).toContain('৳620');
    expect(msg).toContain('bKash charge');
    expect(msg).toContain('bKash 01700-000000');

    const broadcast = buildGroupBroadcast(sub, summary, state.settings);
    expect(broadcast).toContain('✅');
    expect(broadcast).toContain('⏳');
  });
});

describe('ics export', () => {
  it('creates RFC 5545 recurring reminder 2 days before billing date with CRLF', () => {
    const state = createSeedState('2026-12-29');
    const sub = state.subscriptions[0]; // renews 2026-12-31
    const summary = calculateSubscriptionSummary(sub, 122, '2026-12-29');
    const ics = generateSubscriptionIcs(sub, summary);

    expect(ics).toContain('\r\n');
    expect(ics).toContain('DTSTART;VALUE=DATE:20261229');
    expect(ics).toContain('RRULE:FREQ=MONTHLY');
    expect(ics).toContain('BEGIN:VALARM');
    expect(ics).toContain('END:VCALENDAR');
  });
});

describe('share link & backup', () => {
  it('encodes/decodes Unicode share snapshot and strips phone numbers', () => {
    const state = createSeedState('2026-12-29');
    const sub = state.subscriptions[0];
    const summary = calculateSubscriptionSummary(sub, 122, '2026-12-29');
    const snapshot = createShareSnapshot(sub, summary, state.settings);

    const payload = encodeSharePayload(snapshot);
    const decoded = decodeShareHash(`#view=${payload}`);
    expect(decoded).not.toBeNull();
    expect(decoded?.name).toBe(sub.name);
    expect(decoded?.feeLabel).toContain('bKash');
    expect(JSON.stringify(decoded)).not.toContain('01711223344');
    expect(JSON.stringify(decoded)).not.toContain('01811223355');
  });

  it('validates imported JSON backups cleanly', () => {
    const state = createSeedState('2026-12-29');
    const ok = parseImportedJson(JSON.stringify(state));
    expect(ok.ok).toBe(true);
    if (ok.ok) {
      expect(ok.state.subscriptions.length).toBe(3);
    }
    const bad = parseImportedJson('{not json');
    expect(bad.ok).toBe(false);
  });
});
