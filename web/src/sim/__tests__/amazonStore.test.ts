import { afterEach, describe, expect, it, vi } from 'vitest';
import { resolveBackAction, type BackNavState } from '../backNav';
import { purchaseYardOwnerPass, restoreYardOwnerPass, useEntitlements } from '../entitlements';
import { getHostStore, isAmazonStore } from '../platformBridge';
import { useGameStore, YARD_BOUNDS } from '../store';
import { equipmentVisible, EQUIPMENT_STATIONS } from '../equipmentModels';
import {
  MATERIAL_HANDLER_POS,
  stationAccessForStore,
  yardObstaclesForStore,
} from '../yardLayout';
import { resolveYardCircleCollision } from '../yardCollision';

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
    expect(resolveBackAction({ ...amazon, pauseMenuOpen: true, settingsOpen: true })).toBe('close_settings');
  });

  it('keeps the Play behaviour (back on pause resumes) when the flag is off', () => {
    expect(resolveBackAction({ ...closed, pauseMenuOpen: true })).toBe('close_pause');
  });
});

describe('Amazon free-store behavior', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('reads the native store, defaulting old Android hosts to play and browsers to web', () => {
    vi.stubGlobal('window', { AndroidBridge: { getPlatform: () => 'android', getStore: () => 'amazon' } });
    expect(getHostStore()).toBe('amazon');
    expect(isAmazonStore()).toBe(true);
    vi.stubGlobal('window', { AndroidBridge: { getPlatform: () => 'android' } });
    expect(getHostStore()).toBe('play');
    expect(isAmazonStore()).toBe(false);
    vi.stubGlobal('window', {});
    expect(getHostStore()).toBe('web');
  });

  it('does not expose purchase, restore, or pass-sheet actions on Amazon', () => {
    let purchaseCalls = 0;
    let restoreCalls = 0;
    vi.stubGlobal('window', {
      AndroidBridge: {
        getPlatform: () => 'android',
        getStore: () => 'amazon',
        billingPurchase: () => { purchaseCalls += 1; },
        billingRestore: () => { restoreCalls += 1; },
      },
    });
    useEntitlements.setState({ ownsPass: false, price: null, busy: false, pending: false });
    purchaseYardOwnerPass();
    restoreYardOwnerPass();
    useGameStore.getState().setPassStoreOpen(true, 'pause');
    expect(purchaseCalls).toBe(0);
    expect(restoreCalls).toBe(0);
    expect(useGameStore.getState().passStoreOpen).toBe(false);
  });

  it('removes crane access and collision but retains auto-sort access and the conveyor', () => {
    vi.stubGlobal('window', {
      AndroidBridge: { getPlatform: () => 'android', getStore: () => 'amazon' },
    });
    const obstacles = yardObstaclesForStore('amazon');
    expect(obstacles.some((obstacle) => obstacle.id === 'material_handler' || obstacle.id === 'material_handler_console')).toBe(false);
    expect(obstacles.some((obstacle) => obstacle.id === 'auto_sort_conveyor')).toBe(true);
    expect(stationAccessForStore('amazon').some((station) => station.id === 'material_handler')).toBe(false);
    expect(yardObstaclesForStore('play').some((obstacle) => obstacle.id === 'material_handler')).toBe(true);
    expect(resolveYardCircleCollision(
      MATERIAL_HANDLER_POS[0],
      MATERIAL_HANDLER_POS[2],
      0.25,
      YARD_BOUNDS
    )).toEqual([MATERIAL_HANDLER_POS[0], MATERIAL_HANDLER_POS[2]]);
    const crane = EQUIPMENT_STATIONS.find((station) => station.id === 'crane')!;
    const conveyor = EQUIPMENT_STATIONS.find((station) => station.id === 'conveyor')!;
    expect(equipmentVisible(crane, 0, 'high', 'amazon')).toBe(false);
    expect(equipmentVisible(conveyor, 0, 'high', 'amazon')).toBe(true);
  });
});
