import { beforeEach, describe, expect, it } from 'vitest';
import {
  applyBillingUpdate,
  isPassBuyDisabled,
  PASS_PRODUCT_ID,
  type EntitlementState,
} from '../entitlements';
import {
  applyPrestige,
  canPrestige,
  createInitialPrestige,
  MAX_PRESTIGE_LEVEL,
} from '../prestige';
import { useGameStore } from '../store';

function ent(overrides: Partial<EntitlementState> = {}): EntitlementState {
  return {
    ownsPass: false, pending: false, storeAvailable: true, price: null,
    source: 'none', platform: 'android', mock: null, busy: false,
    message: null, messageKey: null, ...overrides,
  };
}

describe('IAP: Play localized price only, no fake price', () => {
  it('buy is disabled until Play returns a price, on every platform', () => {
    expect(isPassBuyDisabled(ent({ price: null }))).toBe(true);
    expect(isPassBuyDisabled(ent({ platform: 'web', price: null }))).toBe(true);
    // A Play-returned localized price (any currency) enables it.
    expect(isPassBuyDisabled(ent({ price: '€4,99' }))).toBe(false);
    expect(isPassBuyDisabled(ent({ price: '$4.99', pending: true }))).toBe(true);
    expect(isPassBuyDisabled(ent({ price: '$4.99', busy: true }))).toBe(true);
    // Only the explicit browser mock/dev grant may proceed priceless.
    expect(isPassBuyDisabled(ent({ platform: 'web', price: null }), true)).toBe(false);
  });

  it('a store-unavailable update clears a stale price instead of leaving it enabled', () => {
    const priced = ent({ price: '$4.99' });
    const gone = applyBillingUpdate(priced, {
      event: 'unavailable', productId: PASS_PRODUCT_ID, owned: false,
      pending: false, available: false, price: '$4.99',
    });
    expect(gone.price).toBeNull();
    expect(gone.storeAvailable).toBe(false);
    expect(isPassBuyDisabled(gone)).toBe(true);
  });

  it('a blank price from Play is treated as no price', () => {
    const next = applyBillingUpdate(ent({ price: '$4.99' }), {
      event: 'product', productId: PASS_PRODUCT_ID, owned: false,
      pending: false, available: true, price: '  ',
    });
    expect(next.price).toBeNull();
  });

  it('purchase grants, pending does not, authoritative restore revokes (refund)', () => {
    const bought = applyBillingUpdate(ent({ busy: true }), {
      event: 'purchase', productId: PASS_PRODUCT_ID, owned: true,
      pending: false, available: true, price: '$4.99',
    });
    expect(bought.ownsPass).toBe(true);
    const refunded = applyBillingUpdate(bought, {
      event: 'restore', productId: PASS_PRODUCT_ID, owned: false,
      pending: false, available: true, authoritative: true, price: '$4.99',
    });
    expect(refunded.ownsPass).toBe(false);
    expect(refunded.source).toBe('none');
  });
});

describe('prestige invariants', () => {
  it('at the legacy cap another retirement is refused, not a no-gain reset', () => {
    const maxed = { level: MAX_PRESTIGE_LEVEL, legacyStars: 999, runs: MAX_PRESTIGE_LEVEL, lastPrestigeDay: 9 };
    expect(canPrestige(maxed, 100000)).toBe(false);
    const applied = applyPrestige(maxed, 300, 10);
    expect(applied.level).toBe(MAX_PRESTIGE_LEVEL);
    expect(applied.runs).toBe(MAX_PRESTIGE_LEVEL);
  });

  describe('store flow', () => {
    beforeEach(async () => {
      await useGameStore.getState().resetNewGame({ eraseStored: false });
      useGameStore.setState({ initialized: true, titleScreenOpen: false, prestige: createInitialPrestige() });
    });

    it('a maxed yard keeps its cash/run when prestige is attempted', async () => {
      const s = useGameStore.getState();
      useGameStore.setState({
        cash: 7777,
        prestige: { level: MAX_PRESTIGE_LEVEL, legacyStars: 999, runs: MAX_PRESTIGE_LEVEL, lastPrestigeDay: 9 },
        yardRank: { ...s.yardRank, totalStars: 100000 },
      });
      expect(await useGameStore.getState().prestigeReset()).toBe(false);
      expect(useGameStore.getState().cash).toBe(7777);
      expect(useGameStore.getState().prestige.level).toBe(MAX_PRESTIGE_LEVEL);
    });

    it('concurrent prestige calls retire the yard exactly once', async () => {
      const s = useGameStore.getState();
      useGameStore.setState({ yardRank: { ...s.yardRank, totalStars: 20 } });
      const results = await Promise.all([
        useGameStore.getState().prestigeReset(),
        useGameStore.getState().prestigeReset(),
      ]);
      expect(results.filter(Boolean)).toHaveLength(1);
      expect(useGameStore.getState().prestige.level).toBe(1);
      expect(useGameStore.getState().prestige.runs).toBe(1);
      expect(useGameStore.getState().prestige.legacyStars).toBe(20);
    });
  });
});
