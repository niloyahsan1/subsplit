import { describe, expect, it } from 'vitest';
import {
  formatFirebaseError,
  normalizeSubscriptionDoc,
  stripUndefined,
} from '../firestore';

describe('firestore helpers', () => {
  it('strips undefined fields recursively while preserving falsy values', () => {
    const input = {
      name: 'ChatGPT',
      price: 0,
      paused: false,
      notes: '',
      optional: undefined,
      members: [
        { name: 'Me', paid: true, paidAt: undefined, phone: undefined },
        { name: 'Karim', paid: false, customAmount: 0, paymentMethod: 'bKash' },
      ],
    };

    expect(stripUndefined(input)).toEqual({
      name: 'ChatGPT',
      price: 0,
      paused: false,
      notes: '',
      members: [
        { name: 'Me', paid: true },
        { name: 'Karim', paid: false, customAmount: 0, paymentMethod: 'bKash' },
      ],
    });
  });

  it('normalizes incomplete Firestore subscription documents safely', () => {
    const normalized = normalizeSubscriptionDoc('doc_123', {
      name: 'Netflix',
      price: '1200',
      billingDay: 45,
    });

    expect(normalized.id).toBe('doc_123');
    expect(normalized.name).toBe('Netflix');
    expect(normalized.price).toBe(1200);
    expect(normalized.billingDay).toBe(31);
    expect(normalized.members).toEqual([]);
    expect(normalized.history).toEqual([]);
    expect(normalized.currency).toBe('BDT');
  });

  it('formats common Firebase error codes into friendly messages', () => {
    expect(formatFirebaseError({ code: 'auth/invalid-credential' }, 'fallback')).toBe(
      'Invalid email or password.'
    );
    expect(formatFirebaseError({ code: 'auth/weak-password' }, 'fallback')).toContain(
      'at least 6 characters'
    );
    expect(formatFirebaseError({ code: 'auth/network-request-failed' }, 'fallback')).toContain(
      'Network error'
    );
    expect(formatFirebaseError({ code: 'permission-denied' }, 'fallback')).toContain(
      'Permission denied'
    );
    expect(formatFirebaseError(new Error('Custom boom'), 'fallback')).toBe('Custom boom');
    expect(formatFirebaseError(null, 'fallback msg')).toBe('fallback msg');
  });
});
