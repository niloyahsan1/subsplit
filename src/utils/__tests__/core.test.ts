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
import {
  HISTORY_START_DATE,
  archiveCurrentCycle,
  createSeedState,
  parseImportedJson,
  pruneHistoryBefore,
} from '../storage';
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
    currency: 'BDT',
    price: 2400,
    splitMethod: 'equal',
    feePreset: 'none',
    customFeePercent: 0,
    includeSendMoneyFee: false,
    roundingStep: 1,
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

  it('excludes paused members from split and admin from pending without adding fees', () => {
    // 2400 BDT over 3 active members => 800 each directly (no automatic fee)
    const summary = calculateSubscriptionSummary(baseSub, 122, '2026-12-29');
    expect(summary.totalBdt).toBe(2400);
    expect(summary.activeCount).toBe(3);
    expect(summary.pausedCount).toBe(1);

    const adminCalc = summary.memberCalcs[0];
    expect(adminCalc.payableBdt).toBe(800);
    expect(adminCalc.feeBdt).toBe(0);
    expect(adminCalc.effectivePaid).toBe(true);

    expect(summary.memberCalcs[1].payableBdt).toBe(800);
    expect(summary.memberCalcs[2].payableBdt).toBe(800);
    expect(summary.memberCalcs[3].payableBdt).toBe(0);

    expect(summary.feeShortLabel).toBe('');
    expect(summary.pendingToCollectBdt).toBe(800);
    expect(summary.pendingNonAdminCount).toBe(1);
    expect(summary.paidCount).toBe(2);
    expect(summary.status).toBe('due-soon');
  });

  it('supports custom BDT shares without automatic mobile banking fees', () => {
    const customSub: Subscription = {
      ...baseSub,
      price: 1000,
      splitMethod: 'custom',
      feePreset: 'nagad_1299',
      includeSendMoneyFee: true,
      members: [
        { id: '1', name: 'Me', isAdmin: true, isPaused: false, customAmount: 400, paid: true },
        { id: '2', name: 'Karim', isAdmin: false, isPaused: false, customAmount: 600, paid: false },
      ],
    };
    const s = calculateSubscriptionSummary(customSub, 122, '2026-12-29');
    expect(s.memberCalcs[0].payableBdt).toBe(400);
    expect(s.memberCalcs[1].payableBdt).toBe(600);
    expect(s.memberCalcs[1].feeBdt).toBe(0);
  });

  it('keeps archived history BDT amounts frozen when legacy USD rate changes', () => {
    const legacyUsdSub: Subscription = { ...baseSub, currency: 'USD', price: 20 };
    const archive = archiveCurrentCycle(legacyUsdSub, 122);
    expect(archive.usdRateUsed).toBe(122);
    expect(archive.totalBdt).toBe(2440);

    const statsAfterRateJump = calculateDashboardStats([legacyUsdSub], 130, '2026-12-29');
    expect(statsAfterRateJump.timeline[0].summary.totalBdt).toBe(2600);
    expect(archive.totalBdt).toBe(2440);
  });
});

describe('reminders', () => {
  it('normalizes Bangladeshi local numbers for WhatsApp', () => {
    expect(normalizeWhatsAppPhone('01711-223344')).toBe('8801711223344');
    expect(normalizeWhatsAppPhone('+880 1811 223355')).toBe('8801811223355');
    expect(normalizeWhatsAppPhone('')).toBe('');
  });

  it('interpolates individual reminders without auto fee notes', () => {
    const state = createSeedState('2026-12-29');
    const sub = state.subscriptions[0];
    const summary = calculateSubscriptionSummary(sub, 122, '2026-12-29');
    const member = sub.members[2];

    const msg = buildIndividualReminder(sub, member, 610, {
      reminderTone: 'friendly',
      customTemplates: DEFAULT_TEMPLATES,
      defaultPaymentInfo: 'bKash 01700-000000',
    });
    expect(msg).toContain('Karim');
    expect(msg).toContain('ChatGPT Go');
    expect(msg).toContain('৳610');
    expect(msg).not.toContain('bKash charge');
    expect(msg).toContain('bKash 01700-000000');

    const broadcast = buildGroupBroadcast(sub, summary, state.settings);
    expect(broadcast).toContain('✅');
    expect(broadcast).toContain('⏳');
  });
});

describe('ics export', () => {
  it('starts fresh from January 2027 with no older history', () => {
    const state = createSeedState('2026-12-29');
    for (const sub of state.subscriptions) {
      expect(sub.history).toEqual([]);
      expect(sub.nextBillingDate >= HISTORY_START_DATE).toBe(true);
    }

    const withOldAndNew = [
      {
        ...state.subscriptions[0],
        history: [
          {
            id: 'old_2026',
            cycleDate: '2026-12-31',
            archivedAt: '2026-12-31T00:00:00.000Z',
            currency: 'BDT' as const,
            priceInCurrency: 2440,
            usdRateUsed: 122,
            totalBdt: 2440,
            collectedBdt: 2440,
            paidCount: 4,
            totalActiveCount: 4,
            members: [],
          },
          {
            id: 'new_2027',
            cycleDate: '2027-01-05',
            archivedAt: '2027-01-05T00:00:00.000Z',
            currency: 'BDT' as const,
            priceInCurrency: 2440,
            usdRateUsed: 122,
            totalBdt: 2440,
            collectedBdt: 2440,
            paidCount: 4,
            totalActiveCount: 4,
            members: [],
          },
        ],
      },
    ];
    const pruned = pruneHistoryBefore(withOldAndNew, HISTORY_START_DATE);
    expect(pruned[0].history.map((h) => h.id)).toEqual(['new_2027']);
  });

  it('creates RFC 5545 recurring reminder 2 days before billing date with CRLF', () => {
    const state = createSeedState('2026-12-29');
    const sub = state.subscriptions[0]; // renews 2027-01-05
    const summary = calculateSubscriptionSummary(sub, 122, '2026-12-29');
    const ics = generateSubscriptionIcs(sub, summary);

    expect(ics).toContain('\r\n');
    expect(ics).toContain('DTSTART;VALUE=DATE:20270103');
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
    expect(decoded?.feeLabel).toBeUndefined();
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
