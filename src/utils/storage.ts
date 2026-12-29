import type { AppState, CycleArchive, Subscription } from '../types';
import { addDaysIso, getTodayIso, parseIsoDate } from './dates';
import { calculateSubscriptionSummary } from './math';
import { DEFAULT_TEMPLATES } from './reminders';

export const STORAGE_KEY = 'subsplit_state_v1';
export const THEME_KEY = 'subsplit_theme';

export function makeId(prefix = 'id'): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}_${Math.random().toString(36).slice(2, 10)}`;
}

export function createSeedState(todayIso: string = getTodayIso()): AppState {
  const chatGptDate = addDaysIso(todayIso, 2);
  const youtubeDate = addDaysIso(todayIso, 9);
  const geminiDate = addDaysIso(todayIso, 18);

  const dayOf = (iso: string) => parseIsoDate(iso).getDate();

  const subscriptions: Subscription[] = [
    {
      id: 'sub_chatgpt',
      name: 'ChatGPT Go',
      icon: 'bot',
      color: 'emerald',
      billingCycle: 'monthly',
      billingDay: dayOf(chatGptDate),
      nextBillingDate: chatGptDate,
      currency: 'USD',
      price: 20,
      splitMethod: 'equal',
      feePreset: 'bkash_185',
      customFeePercent: 1.85,
      includeSendMoneyFee: false,
      roundingStep: 10,
      notes: 'Shared AI workspace plan',
      createdAt: todayIso,
      members: [
        {
          id: 'm_cgpt_1',
          name: 'Me',
          isAdmin: true,
          isPaused: false,
          paid: true,
        },
        {
          id: 'm_cgpt_2',
          name: 'Nadia',
          phone: '01711223344',
          isAdmin: false,
          isPaused: false,
          paid: true,
          paidAt: addDaysIso(todayIso, -2),
          paymentMethod: 'bKash',
        },
        {
          id: 'm_cgpt_3',
          name: 'Karim',
          phone: '01811223355',
          isAdmin: false,
          isPaused: false,
          paid: false,
        },
        {
          id: 'm_cgpt_4',
          name: 'Farhan',
          phone: '01911223366',
          isAdmin: false,
          isPaused: false,
          paid: false,
        },
      ],
      history: [
        {
          id: 'hist_cgpt_1',
          cycleDate: addDaysIso(chatGptDate, -30),
          archivedAt: new Date(parseIsoDate(addDaysIso(chatGptDate, -29)).getTime()).toISOString(),
          currency: 'USD',
          priceInCurrency: 20,
          usdRateUsed: 120,
          totalBdt: 2400,
          collectedBdt: 2430,
          paidCount: 4,
          totalActiveCount: 4,
          members: [
            { name: 'Me', isAdmin: true, isPaused: false, amountBdt: 600, paid: true },
            { name: 'Nadia', isAdmin: false, isPaused: false, amountBdt: 610, paid: true, paidAt: addDaysIso(chatGptDate, -32), paymentMethod: 'bKash' },
            { name: 'Karim', isAdmin: false, isPaused: false, amountBdt: 610, paid: true, paidAt: addDaysIso(chatGptDate, -31), paymentMethod: 'Nagad' },
            { name: 'Farhan', isAdmin: false, isPaused: false, amountBdt: 610, paid: true, paidAt: addDaysIso(chatGptDate, -30), paymentMethod: 'bKash' },
          ],
        },
      ],
    },
    {
      id: 'sub_youtube',
      name: 'YouTube Premium Family',
      icon: 'youtube',
      color: 'rose',
      billingCycle: 'monthly',
      billingDay: dayOf(youtubeDate),
      nextBillingDate: youtubeDate,
      currency: 'BDT',
      price: 750,
      splitMethod: 'equal',
      feePreset: 'nagad_1299',
      customFeePercent: 1.299,
      includeSendMoneyFee: false,
      roundingStep: 5,
      notes: 'Family plan — ad-free YouTube & Music',
      createdAt: todayIso,
      members: [
        {
          id: 'm_yt_1',
          name: 'Me',
          isAdmin: true,
          isPaused: false,
          paid: true,
        },
        {
          id: 'm_yt_2',
          name: 'Sarah',
          phone: '01755667788',
          isAdmin: false,
          isPaused: false,
          paid: true,
          paidAt: addDaysIso(todayIso, -1),
          paymentMethod: 'Nagad',
        },
        {
          id: 'm_yt_3',
          name: 'Tanvir',
          phone: '01611445566',
          isAdmin: false,
          isPaused: false,
          paid: true,
          paidAt: todayIso,
          paymentMethod: 'bKash',
        },
        {
          id: 'm_yt_4',
          name: 'Rafi',
          phone: '01522334455',
          isAdmin: false,
          isPaused: false,
          paid: false,
        },
        {
          id: 'm_yt_5',
          name: 'Maya',
          phone: '01844556677',
          isAdmin: false,
          isPaused: true,
          paid: false,
        },
      ],
      history: [
        {
          id: 'hist_yt_1',
          cycleDate: addDaysIso(youtubeDate, -30),
          archivedAt: new Date(parseIsoDate(addDaysIso(youtubeDate, -29)).getTime()).toISOString(),
          currency: 'BDT',
          priceInCurrency: 750,
          usdRateUsed: 122,
          totalBdt: 750,
          collectedBdt: 762,
          paidCount: 5,
          totalActiveCount: 5,
          members: [
            { name: 'Me', isAdmin: true, isPaused: false, amountBdt: 150, paid: true },
            { name: 'Sarah', isAdmin: false, isPaused: false, amountBdt: 155, paid: true, paidAt: addDaysIso(youtubeDate, -32), paymentMethod: 'Nagad' },
            { name: 'Tanvir', isAdmin: false, isPaused: false, amountBdt: 155, paid: true, paidAt: addDaysIso(youtubeDate, -31), paymentMethod: 'bKash' },
            { name: 'Rafi', isAdmin: false, isPaused: false, amountBdt: 155, paid: true, paidAt: addDaysIso(youtubeDate, -30), paymentMethod: 'Cash' },
            { name: 'Maya', isAdmin: false, isPaused: false, amountBdt: 155, paid: true, paidAt: addDaysIso(youtubeDate, -30), paymentMethod: 'Nagad' },
          ],
        },
      ],
    },
    {
      id: 'sub_gemini',
      name: 'Gemini AI Pro',
      icon: 'sparkles',
      color: 'indigo',
      billingCycle: 'monthly',
      billingDay: dayOf(geminiDate),
      nextBillingDate: geminiDate,
      currency: 'USD',
      price: 19.99,
      splitMethod: 'custom',
      feePreset: 'bkash_1395',
      customFeePercent: 1.395,
      includeSendMoneyFee: true,
      roundingStep: 10,
      notes: 'Custom split — I take double quota',
      createdAt: todayIso,
      members: [
        {
          id: 'm_gem_1',
          name: 'Me',
          isAdmin: true,
          isPaused: false,
          customAmount: 9.99,
          paid: true,
        },
        {
          id: 'm_gem_2',
          name: 'Zayed',
          phone: '01799887766',
          isAdmin: false,
          isPaused: false,
          customAmount: 5,
          paid: true,
          paidAt: addDaysIso(todayIso, -3),
          paymentMethod: 'bKash',
        },
        {
          id: 'm_gem_3',
          name: 'Tasnim',
          phone: '01899887755',
          isAdmin: false,
          isPaused: false,
          customAmount: 5,
          paid: true,
          paidAt: addDaysIso(todayIso, -1),
          paymentMethod: 'Bank',
        },
      ],
      history: [],
    },
  ];

  return {
    version: 1,
    settings: {
      usdToBdtRate: 122,
      defaultPaymentInfo: 'bKash/Nagad: 01700-000000 (Personal)',
      reminderTone: 'friendly',
      customTemplates: { ...DEFAULT_TEMPLATES },
      theme: 'dark',
    },
    subscriptions,
  };
}

export function archiveCurrentCycle(
  sub: Subscription,
  usdToBdtRate: number
): CycleArchive {
  const summary = calculateSubscriptionSummary(sub, usdToBdtRate);
  return {
    id: makeId('hist'),
    cycleDate: sub.nextBillingDate,
    archivedAt: new Date().toISOString(),
    currency: sub.currency,
    priceInCurrency: sub.price,
    usdRateUsed: usdToBdtRate,
    totalBdt: Math.round(summary.totalBdt),
    collectedBdt: Math.round(summary.collectedBdt),
    paidCount: summary.paidCount,
    totalActiveCount: summary.activeCount,
    members: summary.memberCalcs.map((c) => ({
      name: c.member.name,
      isAdmin: c.member.isAdmin,
      isPaused: c.member.isPaused,
      amountBdt: c.payableBdt,
      paid: c.effectivePaid,
      paidAt: c.member.paidAt,
      paymentMethod: c.member.paymentMethod,
    })),
  };
}

export function loadState(): AppState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createSeedState();
    const parsed = JSON.parse(raw) as AppState;
    if (
      !parsed ||
      parsed.version !== 1 ||
      !parsed.settings ||
      !Array.isArray(parsed.subscriptions)
    ) {
      return createSeedState();
    }
    return {
      version: 1,
      settings: {
        ...createSeedState().settings,
        ...parsed.settings,
        customTemplates: {
          ...DEFAULT_TEMPLATES,
          ...(parsed.settings.customTemplates ?? {}),
        },
      },
      subscriptions: parsed.subscriptions,
    };
  } catch {
    return createSeedState();
  }
}

export function saveState(state: AppState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    localStorage.setItem(THEME_KEY, state.settings.theme);
  } catch {
    // Ignore storage quota errors silently
  }
}

export function exportStateJson(state: AppState): void {
  const json = JSON.stringify(state, null, 2);
  const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `subsplit-backup-${getTodayIso()}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export function parseImportedJson(
  rawText: string
): { ok: true; state: AppState } | { ok: false; error: string } {
  try {
    const parsed = JSON.parse(rawText) as Partial<AppState>;
    if (!parsed || typeof parsed !== 'object') {
      return { ok: false, error: 'Backup file is not a valid JSON object.' };
    }
    if (!Array.isArray(parsed.subscriptions)) {
      return { ok: false, error: 'Missing subscriptions array in backup file.' };
    }
    const defaults = createSeedState().settings;
    const settings = {
      ...defaults,
      ...(parsed.settings ?? {}),
      usdToBdtRate:
        Number(parsed.settings?.usdToBdtRate) > 0
          ? Number(parsed.settings?.usdToBdtRate)
          : defaults.usdToBdtRate,
      customTemplates: {
        ...DEFAULT_TEMPLATES,
        ...(parsed.settings?.customTemplates ?? {}),
      },
    };
    const validSubs: Subscription[] = parsed.subscriptions
      .filter((s): s is Subscription => Boolean(s && typeof s.name === 'string' && Array.isArray(s.members)))
      .map((s) => ({
        ...s,
        id: s.id || makeId('sub'),
        history: Array.isArray(s.history) ? s.history : [],
        price: Number.isFinite(Number(s.price)) ? Number(s.price) : 0,
        billingDay: Math.min(31, Math.max(1, Number(s.billingDay) || 1)),
      }));

    return {
      ok: true,
      state: {
        version: 1,
        settings,
        subscriptions: validSubs,
      },
    };
  } catch {
    return { ok: false, error: 'Could not parse JSON. Please choose a valid SubSplit backup file.' };
  }
}
