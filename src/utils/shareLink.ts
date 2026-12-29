import type { AppSettings, ShareSnapshot, Subscription } from '../types';
import { getTodayIso } from './dates';
import type { SubscriptionSummary } from './math';

function bytesToBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function base64UrlToBytes(b64url: string): Uint8Array {
  let b64 = b64url.replace(/-/g, '+').replace(/_/g, '/');
  while (b64.length % 4 !== 0) b64 += '=';
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

/**
 * Create a sanitized read-only share snapshot (never includes phone numbers).
 */
export function createShareSnapshot(
  sub: Subscription,
  summary: SubscriptionSummary,
  settings: Pick<AppSettings, 'defaultPaymentInfo'>
): ShareSnapshot {
  return {
    v: 1,
    name: sub.name,
    icon: sub.icon,
    color: sub.color,
    billingCycle: sub.billingCycle,
    nextBillingDate: sub.nextBillingDate,
    totalBdt: Math.round(summary.totalBdt),
    collectedBdt: Math.round(summary.collectedBdt),
    totalCollectibleBdt: Math.round(summary.totalCollectibleWithAdminBdt),
    paidCount: summary.paidCount,
    activeCount: summary.activeCount,
    feeLabel: summary.feeShortLabel || undefined,
    paymentInfo: settings.defaultPaymentInfo.trim() || undefined,
    generatedAt: getTodayIso(),
    members: summary.memberCalcs.map((calc) => ({
      name: calc.member.name,
      isAdmin: calc.member.isAdmin,
      isPaused: calc.member.isPaused,
      payableBdt: calc.payableBdt,
      paid: calc.effectivePaid,
      paymentMethod: calc.member.paymentMethod,
    })),
  };
}

export function encodeSharePayload(snapshot: ShareSnapshot): string {
  const json = JSON.stringify(snapshot);
  const bytes = new TextEncoder().encode(json);
  return bytesToBase64Url(bytes);
}

export function encodeShareLink(snapshot: ShareSnapshot): string {
  const payload = encodeSharePayload(snapshot);
  const base =
    typeof window !== 'undefined'
      ? `${window.location.origin}${window.location.pathname}`
      : '';
  return `${base}#view=${payload}`;
}

export function decodeShareHash(hash: string): ShareSnapshot | null {
  if (!hash || !hash.startsWith('#view=')) return null;
  try {
    const payload = hash.slice('#view='.length).trim();
    if (!payload) return null;
    const bytes = base64UrlToBytes(payload);
    const json = new TextDecoder().decode(bytes);
    const parsed = JSON.parse(json) as ShareSnapshot;
    if (
      !parsed ||
      parsed.v !== 1 ||
      typeof parsed.name !== 'string' ||
      !Array.isArray(parsed.members)
    ) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}
