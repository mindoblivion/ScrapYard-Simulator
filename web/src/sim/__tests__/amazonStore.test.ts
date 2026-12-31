import { afterEach, describe, expect, it, vi } from 'vitest';
import { resolveBackAction, type BackNavState } from '../backNav';
import { applyBillingUpdate, isPassHiddenForStore, PASS_PRODUCT_ID, type EntitlementState } from '../entitlements';
import { getHostStore } from '../platformBridge';

const closed: BackNavState = {
  exitConfirmOpen: false, passStoreOpen: false, settingsOpen: false, achievementsOpen: false,
  helpOpen: false, titleScreenOpen: false, initialized: true, forklift: { isMounted: false },
  customizerOpen: false, foundryModalOpen: false, careerModalOpen: false, vehicleCrusherModalOpen: false,
  vehicleModalOpen: false, balerModalOpen: false, stripperModalOpen: false, negotiationModalOpen: false,
  endOfDayModalOpen: false, ledgerModalOpen: false, pauseMenuOpen: false,
};

describe('Amazon Fire back button (Appstore test 2.6 / 4.5)', () => {
  it('walks yard -> pause -> title -> exit dialog without a pause/resume loop', () => {
    const amazon = { ...closed, pauseBackToTitle: true };
    expect(resolveBackAction(amazon)).toBe('open_pause');
    expect(resolveBackAction({ ...amazon, pauseMenuOpen: true })).toBe('return_to_title');
    expect(resolveBackAction({ ...amazon, initialized: false, titleScreenOpen: true })).toBe('ask_exit');
    expect(resolveBackAction({ ...amazon, titleScreenOpen: true, exitConfirmOpen: true })).toBe('close_exit_confirm');
    // Sheets above the pause menu still close first.
    expect(resolveBackAction({ ...amazon, pauseMenuOpen: true, settingsOpen: true })).toBe('close_settings');
  });

  it('keeps the Play behaviour (back on pause resumes) when the flag is off', () => {
    expect(resolveBackAction({ ...closed, pauseMenuOpen: true })).toBe('close_pause');
  });
});

describe('store detection and hidden pass', () => {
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

  it('hides the pass only on the amazon store', () => {
    expect(isPassHiddenForStore('amazon')).toBe(true);
    expect(isPassHiddenForStore('play')).toBe(false);
    expect(isPassHiddenForStore('web')).toBe(false);
  });

  it('the amazon native "unavailable" state never grants ownership or a price', () => {
    const prev: EntitlementState = {
      ownsPass: false, pending: false, storeAvailable: false, price: null, source: 'none',
      platform: 'android', store: 'amazon', passHidden: true, busy: false, message: null, messageKey: null,
    };
    const next = applyBillingUpdate(prev, {
      event: 'unavailable', productId: PASS_PRODUCT_ID, owned: false, pending: false, available: false, price: null,
    });
    expect(next.ownsPass).toBe(false);
    expect(next.price).toBeNull();
    expect(next.passHidden).toBe(true);
  });
});
