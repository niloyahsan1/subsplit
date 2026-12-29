export type Currency = 'BDT' | 'USD';
export type BillingCycle = 'monthly' | 'yearly';
export type SplitMethod = 'equal' | 'custom';
export type FeePreset = 'none' | 'bkash_185' | 'bkash_1395' | 'nagad_1299' | 'custom';
export type RoundingStep = 1 | 5 | 10;
export type PaymentMethodTag = 'bKash' | 'Nagad' | 'Cash' | 'Bank' | 'Other';
export type ReminderTone = 'friendly' | 'short' | 'formal';

export type SubscriptionIcon =
  | 'youtube'
  | 'sparkles'
  | 'bot'
  | 'music'
  | 'tv'
  | 'globe'
  | 'cloud'
  | 'gamepad'
  | 'shield'
  | 'credit-card';

export type AccentColor =
  | 'emerald'
  | 'indigo'
  | 'rose'
  | 'amber'
  | 'sky'
  | 'violet'
  | 'teal'
  | 'orange';

export interface Member {
  id: string;
  name: string;
  phone?: string;
  isAdmin: boolean;
  isPaused: boolean;
  customAmount?: number; // in subscription currency (BDT or USD)
  paid: boolean;
  paidAt?: string; // ISO YYYY-MM-DD
  paymentMethod?: PaymentMethodTag;
}

export interface ArchivedMemberSnapshot {
  name: string;
  isAdmin: boolean;
  isPaused: boolean;
  amountBdt: number;
  paid: boolean;
  paidAt?: string;
  paymentMethod?: PaymentMethodTag;
}

export interface CycleArchive {
  id: string;
  cycleDate: string; // ISO YYYY-MM-DD of the archived billing date
  archivedAt: string; // ISO timestamp
  currency: Currency;
  priceInCurrency: number;
  usdRateUsed: number;
  totalBdt: number;
  collectedBdt: number;
  paidCount: number;
  totalActiveCount: number;
  members: ArchivedMemberSnapshot[];
}

export interface Subscription {
  id: string;
  name: string;
  icon: SubscriptionIcon;
  color: AccentColor;
  billingCycle: BillingCycle;
  billingDay: number; // 1-31
  nextBillingDate: string; // ISO YYYY-MM-DD
  currency: Currency;
  price: number;
  splitMethod: SplitMethod;
  feePreset: FeePreset;
  customFeePercent: number;
  includeSendMoneyFee: boolean; // +৳5 per non-admin member
  roundingStep: RoundingStep;
  members: Member[];
  history: CycleArchive[];
  notes?: string;
  createdAt: string;
}

export interface AppSettings {
  usdToBdtRate: number;
  defaultPaymentInfo: string;
  reminderTone: ReminderTone;
  customTemplates: Record<ReminderTone, string>;
  theme: 'dark' | 'light';
}

export interface AppState {
  version: 1;
  settings: AppSettings;
  subscriptions: Subscription[];
}

export interface ShareMemberItem {
  name: string;
  isAdmin: boolean;
  isPaused: boolean;
  payableBdt: number;
  paid: boolean;
  paymentMethod?: PaymentMethodTag;
}

export interface ShareSnapshot {
  v: 1;
  name: string;
  icon: SubscriptionIcon;
  color: AccentColor;
  billingCycle: BillingCycle;
  nextBillingDate: string;
  totalBdt: number;
  collectedBdt: number;
  totalCollectibleBdt: number;
  paidCount: number;
  activeCount: number;
  feeLabel?: string;
  paymentInfo?: string;
  generatedAt: string;
  members: ShareMemberItem[];
}
