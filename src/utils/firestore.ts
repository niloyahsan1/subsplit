import {
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  setDoc,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import { db } from '../firebase';
import type { AppSettings, AppState, Subscription } from '../types';
import { getTodayIso } from './dates';
import { DEFAULT_TEMPLATES } from './reminders';
import { createDefaultSettings } from './storage';

/**
 * Recursively removes object keys whose value is `undefined`.
 * Firestore rejects documents containing explicit `undefined` fields.
 */
export function stripUndefined<T>(value: T): T {
  if (Array.isArray(value)) {
    return value.map((item) => stripUndefined(item)) as unknown as T;
  }
  if (value !== null && typeof value === 'object') {
    const cleaned: Record<string, unknown> = {};
    for (const [key, val] of Object.entries(value as Record<string, unknown>)) {
      if (val !== undefined) {
        cleaned[key] = stripUndefined(val);
      }
    }
    return cleaned as T;
  }
  return value;
}

export function normalizeSubscriptionDoc(
  id: string,
  data: Record<string, unknown>
): Subscription {
  const today = getTodayIso();
  const rawPrice = Number(data.price);
  const rawBillingDay = Number(data.billingDay);

  return {
    ...(data as unknown as Subscription),
    id: typeof data.id === 'string' && data.id.trim() ? data.id : id,
    name: typeof data.name === 'string' ? data.name : 'Untitled Plan',
    icon: (data.icon as Subscription['icon']) || 'credit-card',
    color: (data.color as Subscription['color']) || 'emerald',
    billingCycle: data.billingCycle === 'yearly' ? 'yearly' : 'monthly',
    billingDay: Number.isFinite(rawBillingDay)
      ? Math.min(31, Math.max(1, Math.round(rawBillingDay)))
      : 1,
    nextBillingDate:
      typeof data.nextBillingDate === 'string' && data.nextBillingDate
        ? data.nextBillingDate
        : today,
    currency: data.currency === 'USD' ? 'USD' : 'BDT',
    price: Number.isFinite(rawPrice) ? rawPrice : 0,
    splitMethod: data.splitMethod === 'custom' ? 'custom' : 'equal',
    feePreset: (data.feePreset as Subscription['feePreset']) || 'none',
    customFeePercent: Number.isFinite(Number(data.customFeePercent))
      ? Number(data.customFeePercent)
      : 0,
    includeSendMoneyFee: Boolean(data.includeSendMoneyFee),
    roundingStep:
      data.roundingStep === 5 || data.roundingStep === 10 ? data.roundingStep : 1,
    members: Array.isArray(data.members) ? data.members : [],
    history: Array.isArray(data.history) ? data.history : [],
    createdAt: typeof data.createdAt === 'string' && data.createdAt ? data.createdAt : today,
  };
}

function getDbOrThrow() {
  if (!db) {
    throw new Error('Firebase is not configured. Add your VITE_FIREBASE_* variables to .env.local.');
  }
  return db;
}

export function subscribeToUserSubscriptions(
  uid: string,
  onData: (subs: Subscription[]) => void,
  onError: (error: Error) => void
): Unsubscribe {
  const firestore = getDbOrThrow();
  const subsRef = collection(firestore, 'users', uid, 'subscriptions');
  return onSnapshot(
    subsRef,
    (snapshot) => {
      const subs = snapshot.docs.map((d) =>
        normalizeSubscriptionDoc(d.id, d.data() as Record<string, unknown>)
      );
      onData(subs);
    },
    (error) => {
      onError(error);
    }
  );
}

export function subscribeToUserSettings(
  uid: string,
  onData: (settings: AppSettings) => void,
  onError: (error: Error) => void
): Unsubscribe {
  const firestore = getDbOrThrow();
  const userRef = doc(firestore, 'users', uid);
  return onSnapshot(
    userRef,
    (snapshot) => {
      const defaults = createDefaultSettings();
      const rawSettings = (snapshot.data()?.settings ?? {}) as Partial<AppSettings>;
      const merged: AppSettings = {
        ...defaults,
        ...rawSettings,
        usdToBdtRate:
          Number(rawSettings.usdToBdtRate) > 0
            ? Number(rawSettings.usdToBdtRate)
            : defaults.usdToBdtRate,
        customTemplates: {
          ...DEFAULT_TEMPLATES,
          ...(rawSettings.customTemplates ?? {}),
        },
      };
      onData(merged);
    },
    (error) => {
      onError(error);
    }
  );
}

export async function saveSubscriptionDoc(uid: string, sub: Subscription): Promise<void> {
  const firestore = getDbOrThrow();
  const subRef = doc(firestore, 'users', uid, 'subscriptions', sub.id);
  await setDoc(subRef, stripUndefined(sub));
}

export async function deleteSubscriptionDoc(uid: string, subId: string): Promise<void> {
  const firestore = getDbOrThrow();
  const subRef = doc(firestore, 'users', uid, 'subscriptions', subId);
  await deleteDoc(subRef);
}

export async function saveUserSettings(uid: string, settings: AppSettings): Promise<void> {
  const firestore = getDbOrThrow();
  const userRef = doc(firestore, 'users', uid);
  await setDoc(userRef, { settings: stripUndefined(settings) }, { merge: true });
}

export async function replaceAllUserData(
  uid: string,
  nextState: AppState,
  existingSubIds: string[]
): Promise<void> {
  const firestore = getDbOrThrow();
  const batch = writeBatch(firestore);
  const nextIds = new Set(nextState.subscriptions.map((s) => s.id));

  for (const oldId of existingSubIds) {
    if (!nextIds.has(oldId)) {
      batch.delete(doc(firestore, 'users', uid, 'subscriptions', oldId));
    }
  }

  for (const sub of nextState.subscriptions) {
    batch.set(doc(firestore, 'users', uid, 'subscriptions', sub.id), stripUndefined(sub));
  }

  batch.set(
    doc(firestore, 'users', uid),
    { settings: stripUndefined(nextState.settings) },
    { merge: true }
  );

  await batch.commit();
}

export async function clearAllUserHistory(
  uid: string,
  subscriptions: Subscription[]
): Promise<void> {
  const firestore = getDbOrThrow();
  const withHistory = subscriptions.filter((s) => s.history.length > 0);
  if (withHistory.length === 0) return;

  const batch = writeBatch(firestore);
  for (const sub of withHistory) {
    batch.update(doc(firestore, 'users', uid, 'subscriptions', sub.id), { history: [] });
  }
  await batch.commit();
}

export function formatFirebaseError(error: unknown, fallback: string): string {
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code: unknown }).code)
      : '';

  switch (code) {
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Invalid email or password.';
    case 'auth/invalid-email':
      return 'Please enter a valid email address.';
    case 'auth/email-already-in-use':
      return 'An account with this email already exists. Try signing in instead.';
    case 'auth/weak-password':
      return 'Password must be at least 6 characters.';
    case 'auth/too-many-requests':
      return 'Too many attempts. Please wait a moment and try again.';
    case 'auth/operation-not-allowed':
      return 'Email/Password sign-in is not enabled in Firebase Authentication.';
    case 'auth/network-request-failed':
      return 'Network error. Please check your internet connection and try again.';
    case 'permission-denied':
    case 'firestore/permission-denied':
      return 'Permission denied by Firestore rules. Verify your account rules for users/{uid}.';
    case 'unavailable':
    case 'firestore/unavailable':
      return 'Firestore is temporarily unavailable. Check your connection and retry.';
    default:
      if (error instanceof Error && error.message.trim()) {
        return error.message;
      }
      return fallback;
  }
}
