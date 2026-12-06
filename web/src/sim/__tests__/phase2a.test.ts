import { beforeEach, describe, expect, it } from 'vitest';
import {
  SCALE_ZONE,
  calculateScaleSummary,
  useGameStore,
} from '../store';
import {
  computeEffectiveItemResaleValue,
  isItemMagnetic,
} from '../materials';
import {
  evaluateCustomerOffer,
  generateCustomerDelivery,
} from '../customers';
import {
  SAVE_SCHEMA_VERSION,
  computeSaveChecksum,
  validateSavePayload,
  type SaveDataV1,
} from '../saveSystem';

describe('Phase 2A: Customer Deliveries, Inspection & Purchasing', () => {
  beforeEach(async () => {
    await useGameStore.getState().resetNewGame();
  });

  it('spawns customer deliveries across personalities with unloaded items', () => {
    useGameStore.getState().spawnGateDropoff('regular');
    const state = useGameStore.getState();
    expect(state.activeCustomer).not.toBeNull();
    expect(state.activeCustomer?.personality).toBe('regular');
    expect(state.activeCustomer?.status).toBe('arriving');

    const deliveryItems = state.items.filter(
      (i) => i.deliveryLotId === state.activeCustomer?.id
    );
    expect(deliveryItems.length).toBeGreaterThanOrEqual(3);
    expect(deliveryItems.every((i) => i.owner === 'customer_offer')).toBe(true);
  });

  it('correctly distinguishes ferrous vs non-ferrous and hidden iron-core with magnet', () => {
    expect(isItemMagnetic('ferrous_steel', 'none')).toBe(true);
    expect(isItemMagnetic('copper_pipe', 'none')).toBe(false);
    expect(isItemMagnetic('brass_valve', 'none')).toBe(false);
    expect(isItemMagnetic('aluminum_can', 'none')).toBe(false);
    // Shady hauler hidden iron-core inside copper pipe must snap magnet!
    expect(isItemMagnetic('copper_pipe', 'iron_core')).toBe(true);
  });

  it('reduces material resale value when contaminated or iron-cored', () => {
    const mults = {
      aluminum_can: 1,
      aluminum_sheet: 1,
      aluminum_bale: 1,
      copper_pipe: 1,
      ferrous_steel: 1,
      brass_valve: 1,
      insulated_copper_wire: 1,
      bare_bright_copper: 1,
      insulation_waste: 1,
      auto_battery: 1,
      catalytic_converter: 1,
      engine_block: 1,
      transmission_unit: 1,
      alternator_starter: 1,
      wheel_tire: 1,
      crushed_vehicle_shell: 1,
      shred_residue: 1,
      copper_ingot: 1,
      aluminum_ingot: 1,
      foundry_slag: 1,
      stainless_steel: 1,
      copper_radiator: 1,
    };
    const cleanVal = computeEffectiveItemResaleValue('copper_pipe', 4.0, mults, {
      contaminationRate: 0,
      contaminationType: 'none',
    });
    const oilyVal = computeEffectiveItemResaleValue('copper_pipe', 4.0, mults, {
      contaminationRate: 0.25,
      contaminationType: 'oil_grease',
    });
    const ironCoreVal = computeEffectiveItemResaleValue('copper_pipe', 4.0, mults, {
      contaminationRate: 0.2,
      contaminationType: 'iron_core',
    });

    expect(oilyVal).toBeCloseTo(cleanVal * 0.75, 2);
    expect(ironCoreVal).toBeLessThan(oilyVal);
  });

  it('supports magnet & visual inspection on active delivery items', () => {
    useGameStore.getState().spawnGateDropoff('unreliable_seller');
    const customer = useGameStore.getState().activeCustomer!;
    const firstId = customer.items[0].itemId;

    const magRes = useGameStore.getState().inspectWithMagnet(firstId);
    const visRes = useGameStore.getState().inspectVisual(firstId);
    expect(magRes).not.toBeNull();
    expect(visRes).not.toBeNull();

    const updatedSpec = useGameStore
      .getState()
      .activeCustomer?.items.find((i) => i.itemId === firstId);
    expect(updatedSpec?.magnetChecked).toBe(true);
    expect(updatedSpec?.visualChecked).toBe(true);
  });

  it('handles customer asking prices, counteroffers, and anti-exploit guards', () => {
    const { customer } = generateCustomerDelivery(
      2,
      10,
      useGameStore.getState().marketMultipliers,
      'bargain_hunter'
    );

    // Reject zero / negative offers
    const zeroEval = evaluateCustomerOffer(customer, 0);
    expect(zeroEval.outcome).toBe('rejected');

    // Reject insulting lowball (< 55% of min)
    const insultEval = evaluateCustomerOffer(
      customer,
      customer.minAcceptablePrice * 0.3
    );
    expect(insultEval.outcome).toBe('rejected');

    // Counter reasonable low offer
    const midLow = Math.round(customer.minAcceptablePrice * 0.8 * 100) / 100;
    const counterEval = evaluateCustomerOffer(customer, midLow);
    expect(counterEval.outcome).toBe('counter');
    expect(counterEval.counterPrice).toBeGreaterThanOrEqual(
      customer.minAcceptablePrice
    );

    // Anti-exploit: dropping offer below lastPlayerOffer causes rejection
    const lowered = evaluateCustomerOffer(
      { ...customer, lastPlayerOffer: midLow },
      midLow - 2
    );
    expect(lowered.outcome).toBe('rejected');

    // Accept valid offer >= minAcceptablePrice
    const goodEval = evaluateCustomerOffer(customer, customer.askingPrice);
    expect(goodEval.outcome).toBe('accepted');
    expect(goodEval.finalPrice).toBe(customer.askingPrice);
  });

  it('prevents selling unpurchased customer scrap on scale, then completes purchase into yard inventory & ledger', () => {
    const startCash = useGameStore.getState().cash;
    useGameStore.getState().spawnGateDropoff('urgent_seller');
    const customer = useGameStore.getState().activeCustomer!;
    const itemId = customer.items[0].itemId;

    // Move customer item onto scale to verify weight before buying
    useGameStore.getState().pickupScrap(itemId);
    useGameStore
      .getState()
      .placeHeldScrap([SCALE_ZONE.center[0], 0.24, SCALE_ZONE.center[2]]);

    const scaleSummary = calculateScaleSummary(
      useGameStore.getState().items,
      useGameStore.getState().marketMultipliers
    );
    expect(scaleSummary.customerCheckCount).toBe(1);
    expect(scaleSummary.playerCount).toBe(0);

    // Attempt to sell unbought delivery on scale must NOT pay cash
    useGameStore.getState().sellScaleLoad();
    expect(useGameStore.getState().cash).toBe(startCash);

    // Complete purchase at asking price
    useGameStore.getState().acceptCustomerAsking();
    const afterBuy = useGameStore.getState();
    expect(afterBuy.cash).toBeCloseTo(startCash - customer.askingPrice, 2);
    expect(afterBuy.activeCustomer?.status).toBe('leaving_sold');
    expect(afterBuy.purchaseHistory.length).toBe(1);
    expect(afterBuy.purchaseHistory[0].outcome).toBe('purchased');

    const boughtItem = afterBuy.items.find((i) => i.id === itemId);
    expect(boughtItem?.owner).toBe('player');

    // Now selling on scale succeeds!
    useGameStore.getState().sellScaleLoad();
    expect(useGameStore.getState().cash).toBeGreaterThan(
      startCash - customer.askingPrice
    );
  });

  it('removes unpurchased delivery items and logs rejection when declined', () => {
    const startCash = useGameStore.getState().cash;
    useGameStore.getState().spawnGateDropoff('regular');
    const customer = useGameStore.getState().activeCustomer!;
    const firstId = customer.items[0].itemId;

    // Hold one of the customer's items when declining
    useGameStore.getState().pickupScrap(firstId);
    useGameStore.getState().declineCustomer();

    const after = useGameStore.getState();
    expect(after.cash).toBe(startCash);
    expect(after.heldItemId).toBeNull();
    expect(after.items.some((i) => i.deliveryLotId === customer.id)).toBe(false);
    expect(after.purchaseHistory[0].outcome).toBe('rejected');
  });

  it('migrates Milestone 1 (schemaVersion 1) saves losslessly to schemaVersion 2', () => {
    const v1Data: SaveDataV1 = {
      cash: 2450.5,
      reputation: 24,
      xp: 180,
      dayNumber: 4,
      totalKgSold: 85.2,
      totalSalesCount: 7,
      playerPosition: [1.5, 0, 2.2],
      playerYaw: 0.5,
      playerPitch: -0.1,
      cameraMode: 'tps',
      heldItemId: null,
      marketMultipliers: {
        aluminum_can: 1.1,
        copper_pipe: 1.2,
        ferrous_steel: 0.95,
        brass_valve: 1.05,
      },
      items: [
        {
          id: 'legacy_copper_1',
          grade: 'copper_pipe',
          weightKg: 3.4,
          position: [0, 0.36, -2.5],
          rotationY: 0.4,
          zone: 'scale',
          sortedBonus: true,
        },
      ],
      settings: {
        fpsCap: 60,
        soundEnabled: true,
        hapticsEnabled: true,
        lookSensitivity: 1.2,
      },
    };

    const v1Payload = {
      schemaVersion: 1,
      savedAtIso: '2026-11-22T12:00:00.000Z',
      checksum: computeSaveChecksum(v1Data),
      data: v1Data,
    };

    const migrated = validateSavePayload(v1Payload);
    expect(migrated).not.toBeNull();
    expect(migrated?.schemaVersion).toBe(SAVE_SCHEMA_VERSION);
    expect(migrated?.data.cash).toBe(2450.5);
    expect(migrated?.data.cameraMode).toBe('tps');
    expect(migrated?.data.equippedTool).toBe('hands');
    expect(migrated?.data.purchaseHistory).toEqual([]);
    expect(migrated?.data.items[0].owner).toBe('player');
    expect(migrated?.data.items[0].sortedBonus).toBe(true);
  });
});
