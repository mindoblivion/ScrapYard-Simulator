import { afterEach, describe, expect, it, vi } from 'vitest';
import { resolveBackAction, type BackNavState } from '../backNav';
import { applyBillingUpdate, isPassHiddenForStore, PASS_PRODUCT_ID, type EntitlementState } from '../entitlements';
import { getHostStore, isHostPassSold } from '../platformBridge';

const closed: BackNavState = {
  exitConfirmOpen: false, passStoreOpen: false, settingsOpen: false, achievementsOpen: false,
  helpOpen: false, titleScreenOpen: false, initialized: true, forklift: { isMounted: false },
  customizerOpen: false, foundryModalOpen: false, careerModalOpen: false, vehicleCrusherModalOpen: false,
  vehicleModalOpen: false, balerModalOpen: false, stripperModalOpen: false, negotiationModalOpen: false,
  endOfDayModalOpen: false, ledgerModalOpen: false, pauseMenuOpen: false,
};

function entitlement(overrides: Partial<EntitlementState> = {}): EntitlementState {
  return {
    ownsPass: false, pending: false, storeAvailable: true, price: "$4.99",
    source: "none", platform: "android", busy: false, message: null, messageKey: null,
    ...overrides,
  };
}

describe('Amazon Fire back button (Appstore test 2.6 / 4.5)', () => {
  it('walks yard -> pause -> title -> exit dialog without a pause/resume loop', () => {
    const amazon = { ...closed, pauseBackToTitle: true };
    expect(resolveBackAction(amazon)).toBe('open_pause');
    expect(resolveBackAction({ ...amazon, pauseMenuOpen: true })).toBe('return_to_title');
    expect(resolveBackAction({ ...amazon, initialized: false, titleScreenOpen: true })).toBe('ask_exit');
    expect(resolveBackAction({ ...amazon, titleScreenOpen: true, exitConfirmOpen: true })).toBe('close_exit_confirm');
    expect(resolveBackAction({ ...amazon, pauseMenuOpen: true, settingsOpen: true })).toBe('close_settings');
  });

  it('keeps the Play behaviour (back on pause resumes) when the flag is off', () => {
    expect(resolveBackAction({ ...closed, pauseMenuOpen: true })).toBe('close_pause');
  });
});

describe('store detection and Amazon IAP entitlement', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('reads the native store, defaulting old Android hosts to play and browsers to web', () => {
    vi.stubGlobal('window', { AndroidBridge: { getPlatform: () => 'android', getStore: () => 'amazon' } });
    expect(getHostStore()).toBe('amazon');
    vi.stubGlobal('window', { AndroidBridge: { getPlatform: () => 'android' } });
    expect(getHostStore()).toBe('play');
    vi.stubGlobal('window', {});
    expect(getHostStore()).toBe('web');
  });

  it('grants the Amazon pass only after a verified native purchase update', () => {
    const next = applyBillingUpdate(entitlement({ busy: true }), {
      event: 'purchase', store: 'amazon', productId: PASS_PRODUCT_ID,
      owned: true, pending: false, available: true, price: "$4.99",
    });
    expect(next.ownsPass).toBe(true);
    expect(next.source).toBe('amazon');
  });

  it('does not unlock a pending Amazon purchase', () => {
    const next = applyBillingUpdate(entitlement({ busy: true }), {
      event: 'purchase', store: 'amazon', productId: PASS_PRODUCT_ID,
      owned: false, pending: true, available: true, price: "$4.99",
    });
    expect(next.ownsPass).toBe(false);
    expect(next.pending).toBe(true);
    expect(next.messageKey).toBe('pass.msg.pending');
  });

  it('revokes Amazon ownership after an authoritative RVS restore finds only canceled receipts', () => {
    const next = applyBillingUpdate(entitlement({ ownsPass: true, source: 'amazon', busy: true }), {
      event: 'restore', store: 'amazon', productId: PASS_PRODUCT_ID,
      owned: false, pending: false, available: true, authoritative: true, price: "$4.99",
    });
    expect(next.ownsPass).toBe(false);
    expect(next.source).toBe('none');
  });
});

describe('Amazon IAP build switch (AMAZON_IAP_ENABLED)', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('hides the pass on an Amazon host unless native says the pass is sold', () => {
    vi.stubGlobal('window', { AndroidBridge: { getPlatform: () => 'android', getStore: () => 'amazon' } });
    expect(isHostPassSold()).toBe(false);
    expect(isPassHiddenForStore('amazon', isHostPassSold())).toBe(true);
    vi.stubGlobal('window', { AndroidBridge: { getPlatform: () => 'android', getStore: () => 'amazon', isPassSold: () => false } });
    expect(isPassHiddenForStore('amazon', isHostPassSold())).toBe(true);
    vi.stubGlobal('window', { AndroidBridge: { getPlatform: () => 'android', getStore: () => 'amazon', isPassSold: () => true } });
    expect(isPassHiddenForStore('amazon', isHostPassSold())).toBe(false);
  });

  it('never hides the pass on Play or in the browser', () => {
    vi.stubGlobal('window', { AndroidBridge: { getPlatform: () => 'android', getStore: () => 'play' } });
    expect(isPassHiddenForStore('play', isHostPassSold())).toBe(false);
    vi.stubGlobal('window', {});
    expect(isPassHiddenForStore('web', isHostPassSold())).toBe(false);
  });
});
