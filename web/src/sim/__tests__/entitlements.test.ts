import { describe, expect, it } from 'vitest';
import { applyBillingUpdate, PASS_PRODUCT_ID, type EntitlementState } from '../entitlements';

function state(overrides: Partial<EntitlementState> = {}): EntitlementState {
  return {
    ownsPass: false, pending: false, storeAvailable: true, price: '$4.99',
    source: 'none', platform: 'android', busy: false,
    message: null, messageKey: null, ...overrides,
  };
}

describe('Yard Owner Pass billing reducer', () => {
  it('does not grant ownership for a pending payment', () => {
    const next = applyBillingUpdate(state({ busy: true }), {
      event: 'purchase', productId: PASS_PRODUCT_ID, owned: false,
      pending: true, available: true, price: '$4.99',
    });
    expect(next.ownsPass).toBe(false);
    expect(next.pending).toBe(true);
    expect(next.busy).toBe(false);
    expect(next.messageKey).toBe('pass.msg.pending');
  });

  it('grants ownership only after Play confirms a purchased pass', () => {
    const next = applyBillingUpdate(state({ busy: true }), {
      event: 'purchase', productId: PASS_PRODUCT_ID, owned: true,
      pending: false, available: true, price: '$4.99',
    });
    expect(next.ownsPass).toBe(true);
    expect(next.source).toBe('play');
    expect(next.pending).toBe(false);
    expect(next.messageKey).toBe('pass.msg.thanks');
  });

  it('records Amazon as the entitlement source when Amazon confirms a purchase', () => {
    const next = applyBillingUpdate(state({ busy: true }), {
      event: 'purchase', store: 'amazon', productId: PASS_PRODUCT_ID, owned: true,
      pending: false, available: true, price: '$4.99',
    });
    expect(next.ownsPass).toBe(true);
    expect(next.source).toBe('amazon');
  });

  it('revokes Amazon cached ownership after an authoritative restore confirms no purchase', () => {
    const next = applyBillingUpdate(state({ ownsPass: true, source: 'cache', busy: true }), {
      event: 'restore', store: 'amazon', productId: PASS_PRODUCT_ID, owned: false,
      pending: false, available: true, authoritative: true, price: '$4.99',
    });
    expect(next.ownsPass).toBe(false);
    expect(next.source).toBe('none');
  });

  it('revokes cached ownership after an authoritative restore confirms no purchase', () => {
    const next = applyBillingUpdate(state({ ownsPass: true, source: 'cache', busy: true }), {
      event: 'restore', productId: PASS_PRODUCT_ID, owned: false,
      pending: false, available: true, authoritative: true, price: '$4.99',
    });
    expect(next.ownsPass).toBe(false);
    expect(next.source).toBe('none');
    expect(next.messageKey).toBe('pass.msg.notFound');
  });

  it('does not revoke cached ownership when Play is unavailable', () => {
    const next = applyBillingUpdate(state({ ownsPass: true, source: 'cache' }), {
      event: 'restore', productId: PASS_PRODUCT_ID, owned: false,
      pending: false, available: false, authoritative: true, price: null,
    });
    expect(next.ownsPass).toBe(true);
    expect(next.source).toBe('cache');
    expect(next.price).toBeNull();
  });

  it('preserves cached ownership when a Play restore query fails', () => {
    const next = applyBillingUpdate(state({ ownsPass: true, source: 'cache', busy: true }), {
      event: 'restore_error', productId: PASS_PRODUCT_ID, owned: false,
      pending: false, available: true, authoritative: false, price: null,
    });
    expect(next.ownsPass).toBe(true);
    expect(next.source).toBe('cache');
    expect(next.price).toBeNull();
    expect(next.messageKey).toBe('pass.msg.storeError');
  });

  it('ignores billing updates for unrelated products', () => {
    const previous = state({ ownsPass: true, source: 'play', price: '$4.99' });
    const next = applyBillingUpdate(previous, {
      event: 'restore', productId: 'unrelated_product', owned: false,
      pending: false, available: true, price: '$0.99',
    });
    expect(next).toBe(previous);
  });

  it('clears stale localized prices when Play explicitly returns null', () => {
    const next = applyBillingUpdate(state(), {
      event: 'product', productId: PASS_PRODUCT_ID, owned: false,
      pending: false, available: true, price: null,
    });
    expect(next.price).toBeNull();
  });

  it('does not revoke ownership on a non-authoritative purchase-flow update', () => {
    const next = applyBillingUpdate(state({ ownsPass: true, source: 'play' }), {
      event: 'purchase', productId: PASS_PRODUCT_ID, owned: false,
      pending: false, available: true, authoritative: false, price: '$4.99',
    });
    expect(next.ownsPass).toBe(true);
    expect(next.source).toBe('play');
  });
});
