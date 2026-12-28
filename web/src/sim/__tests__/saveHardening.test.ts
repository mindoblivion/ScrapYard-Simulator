import { afterEach, describe, expect, it } from 'vitest';
import {
  clearSaveSlot,
  computeSaveChecksum,
  createSavePayload,
  loadLatestSave,
  nextSaveRotationIndex,
  pickNewestValidSave,
  saveToStorage,
  validateSavePayload,
  type SaveDataV11,
  type ScrapItemState,
  type SavePayload,
} from '../saveSystem';
import { buildSaveData, stateFromSaveData, useGameStore } from '../store';
import { applyBillingUpdate, type EntitlementState } from '../entitlements';
import { normalizeDailyStreak } from '../yardRank';
import { generateIncomingVehicle } from '../vehicles';

function baseData(patch: Partial<SaveDataV11> = {}): SaveDataV11 {
  return { ...buildSaveData(useGameStore.getState()), ...patch };
}
function payloadAt(iso: string, cash: number): SavePayload {
  return { ...createSavePayload(baseData({ cash })), savedAtIso: iso };
}
function crafted(data: unknown, schemaVersion = 11): SavePayload {
  return {
    schemaVersion,
    savedAtIso: '2026-12-01T10:00:00.000Z',
    checksum: computeSaveChecksum(data),
    data: data as SaveDataV11,
  };
}

describe('nested machine save sanitizing', () => {
  it('drops malformed baler and foundry feedstock and resets invalid wire work', () => {
    const data = baseData();
    data.wireStripper = {
      ...data.wireStripper,
      status: 'running',
      progress: 0.7,
      loadedWire: {
        itemId: 'wire-bad',
        wireCondition: 'unknown',
        weightKg: 4,
        contaminationRate: 0.1,
        contaminationType: 'none',
      },
    } as never;
    data.hydraulicBaler = {
      ...data.hydraulicBaler,
      loadedItems: [
        { itemId: 'baler-bad', grade: 'not-a-grade', weightKg: 4, contaminationRate: 0, contaminationType: 'none', inputValueAtLoad: 2 },
        { itemId: 'baler-good', grade: 'aluminum_can', weightKg: 3, contaminationRate: 0.1, contaminationType: 'oil_grease', inputValueAtLoad: 25 },
      ],
    } as never;
    data.foundry = {
      ...data.foundry,
      loadedItems: [
        { itemId: 'foundry-bad', grade: 'ferrous_steel', weightKg: 5, contaminationRate: 0, contaminationType: 'none', label: 'Invalid feed' },
        { itemId: 'foundry-good', grade: 'copper_pipe', weightKg: 6, contaminationRate: 0.05, contaminationType: 'none', label: 'Copper pipe' },
      ],
    } as never;

    const repaired = validateSavePayload(crafted(data));
    expect(repaired).not.toBeNull();
    expect(repaired?.data.wireStripper.loadedWire).toBeNull();
    expect(repaired?.data.wireStripper.status).toBe('idle');
    expect(repaired?.data.wireStripper.progress).toBe(0);
    expect(repaired?.data.hydraulicBaler.loadedItems.map((item) => item.itemId)).toEqual(['baler-good']);
    expect(repaired?.data.foundry.loadedItems.map((item) => item.itemId)).toEqual(['foundry-good']);
  });
});


  it('preserves wire-stripper vehicle provenance through a save/load repair pass', () => {
    const data = baseData();
    data.wireStripper = {
      ...data.wireStripper,
      loadedWire: {
        itemId: 'loaded-vehicle-wire',
        sourceVehicleId: 'vehicle-save-provenance',
        wireCondition: 'clean_wire',
        weightKg: 4,
        contaminationRate: 0,
        contaminationType: 'none',
      },
      uncollectedCopperKg: 1.23,
      uncollectedCopperSourceVehicleId: 'vehicle-copper-tray',
      uncollectedInsulationKg: 0.45,
      uncollectedInsulationSourceVehicleId: 'vehicle-insulation-tray',
    };

    const repaired = validateSavePayload(crafted(data));
    expect(repaired).not.toBeNull();
    expect(repaired?.data.wireStripper.loadedWire?.sourceVehicleId).toBe('vehicle-save-provenance');
    expect(repaired?.data.wireStripper.uncollectedCopperSourceVehicleId).toBe('vehicle-copper-tray');
    expect(repaired?.data.wireStripper.uncollectedInsulationSourceVehicleId).toBe('vehicle-insulation-tray');
  });

  it('repairs nested forklift, crusher, baler and foundry state', () => {
    const data = baseData();
    const validBale = {
      baleId: 'bale-valid',
      materialType: 'aluminum',
      composition: [{ grade: 'aluminum_can', weightKg: 12, ratio: 1 }],
      totalWeightKg: 12,
      dimensionsCm: [80, 60, 60],
      compressionQuality: 'Mill Grade A',
      compressionQualityPct: 96,
      producedDay: 2,
      estimatedResaleValue: 48,
      powerCostPaid: 1,
    };
    const baleItem: ScrapItemState = {
      id: 'forklift-bale',
      grade: 'aluminum_bale',
      weightKg: 12,
      position: [0, 0, 0],
      rotationY: 0,
      zone: 'forklift_forks',
      sortedBonus: false,
      baleMeta: validBale as never,
    };
    const orphanItem: ScrapItemState = {
      id: 'forklift-orphan',
      grade: 'copper_pipe',
      weightKg: 3,
      position: [1, 0, 0],
      rotationY: 0,
      zone: 'forklift_forks',
      sortedBonus: false,
    };
    data.items = [baleItem, orphanItem];
    data.forklift = {
      ...data.forklift,
      position: [2, 0, 3],
      carriedLoad: {
        loadType: 'pallet_bales',
        itemIds: ['missing-item', 'forklift-bale', 'forklift-orphan'],
        label: 'Corrupt load',
        totalWeightKg: 99999,
        dimensionsCm: [80, 60, 60],
        baleCount: 999,
      },
    } as never;
    data.hydraulicBaler = {
      ...data.hydraulicBaler,
      uncollectedBale: {
        baleId: 'bad-bale',
        materialType: 'aluminum',
        composition: [{ grade: 'unobtainium', weightKg: 18, ratio: 1 }],
        totalWeightKg: 18,
        dimensionsCm: [80, 60, 60],
        compressionQuality: 'Mill Grade A',
        compressionQualityPct: 100,
        producedDay: 2,
        estimatedResaleValue: 999,
        powerCostPaid: 2,
      },
    } as never;
    data.foundry = {
      ...data.foundry,
      cyclePhase: 'ingots_ready',
      activeBatchOutput: {
        batchId: 'bad-batch',
        stream: 'steel',
        ingotCount: 99,
        ingotWeightEachKg: [0, Number.NaN],
        totalIngotsKg: Number.POSITIVE_INFINITY,
      },
    } as never;
    data.vehicleCrusher = {
      ...data.vehicleCrusher,
      cyclePhase: 'compressing',
      loadedShell: {
        id: 42,
        modelName: 'Broken shell',
        position: [0, 0, 0],
        seller: null,
        inspection: null,
        components: null,
        fluids: null,
        shellComposition: null,
      },
      uncollectedOutput: {
        crushedId: 'bad-crush',
        vehicleId: 'bad-vehicle',
        recoveredBreakdown: {},
        dimensionsCm: [0, 0, 0],
        outputItems: [{ grade: 'unobtainium', weightKg: 999, label: 'Bad' }],
      },
    } as never;

    const repaired = validateSavePayload(crafted(data));
    expect(repaired).not.toBeNull();
    expect(repaired!.data.forklift.carriedLoad).toMatchObject({
      loadType: 'pallet_bales',
      itemIds: ['forklift-bale'],
      totalWeightKg: 12,
      baleCount: 1,
    });
    expect(repaired!.data.items.find((item) => item.id === 'forklift-orphan')?.zone).toBe('yard');
    expect(repaired!.data.hydraulicBaler.uncollectedBale).toBeNull();
    expect(repaired!.data.foundry.activeBatchOutput).toBeNull();
    expect(repaired!.data.foundry.cyclePhase).toBe('idle');
    expect(repaired!.data.vehicleCrusher.loadedShell).toBeNull();
    expect(repaired!.data.vehicleCrusher.uncollectedOutput).toBeNull();
    expect(repaired!.data.vehicleCrusher.cyclePhase).toBe('idle');
  });

  it('preserves valid nested foundry, baler and crusher output metadata', () => {
    const data = baseData();
    data.hydraulicBaler = {
      ...data.hydraulicBaler,
      uncollectedBale: {
        baleId: 'bale-valid',
        materialType: 'aluminum',
        composition: [{ grade: 'aluminum_can', weightKg: 12, ratio: 1 }],
        totalWeightKg: 12,
        dimensionsCm: [80, 60, 60],
        compressionQuality: 'Mill Grade A',
        compressionQualityPct: 96,
        producedDay: 2,
        estimatedResaleValue: 48,
        powerCostPaid: 1,
      },
    };
    data.foundry = {
      ...data.foundry,
      cyclePhase: 'ingots_ready',
      activeBatchOutput: {
        batchId: 'batch-valid',
        stream: 'copper',
        ingotCount: 2,
        ingotWeightEachKg: [1.2, 1.2],
        totalIngotsKg: 2.4,
        recoverableResidueKg: 0.2,
        accountedProcessLossKg: 0.1,
        originalFeedstockKg: 2.7,
        purityPct: 99,
        qualityGrade: 'High-Purity Mill Grade',
        recoveryYieldPct: 90,
        sourceMaterialLabel: 'Copper pipe',
        productionCostPaid: 3,
      },
    };
    data.vehicleCrusher = {
      ...data.vehicleCrusher,
      uncollectedOutput: {
        crushedId: 'crush-valid',
        vehicleId: 'vehicle-valid',
        modelName: '1998 Crestline LX',
        vinShort: 'ABC123',
        paintColor: '#777777',
        program: 'standard_cube',
        originalShellWeightKg: 800,
        crushedWeightKg: 780,
        dimensionsCm: [120, 80, 60],
        compressionQualityPct: 95,
        compressionLabel: 'Standard Car Cube',
        energyCostPaid: 12,
        residueDisposalFeePaid: 2,
        contaminationRate: 0.1,
        contaminationType: 'none',
        recoveredBreakdown: {
          steelKg: 600,
          aluminumKg: 100,
          copperKg: 20,
          residueKg: 40,
          processLossKg: 20,
        },
        outputItems: [{
          grade: 'ferrous_steel',
          label: 'Steel',
          weightKg: 600,
          contaminationRate: 0.1,
          contaminationType: 'none',
          partConditionPct: 90,
        }],
        producedDay: 1,
        estimatedCubeValue: 100,
        estimatedSeparatedValue: 120,
      },
    };

    const repaired = validateSavePayload(crafted(data));
    expect(repaired).not.toBeNull();
    expect(repaired!.data.hydraulicBaler.uncollectedBale?.totalWeightKg).toBe(12);
    expect(repaired!.data.foundry.activeBatchOutput).toMatchObject({
      batchId: 'batch-valid',
      stream: 'copper',
      ingotCount: 2,
      totalIngotsKg: 2.4,
    });
    expect(repaired!.data.vehicleCrusher.uncollectedOutput).toMatchObject({
      crushedId: 'crush-valid',
      crushedWeightKg: 780,
      outputItems: [{ grade: 'ferrous_steel', weightKg: 600 }],
    });
  });

describe('save sanitizing (checksum-valid but malformed)', () => {
  it('repairs malformed customer delivery, purchase ledger and contract records', () => {
    const data = baseData();
    data.activeCustomer = {
      id: 'customer-corrupt', name: {}, personality: 'unknown', personalityLabel: {},
      jacketColor: { color: 'red' }, deliveryLabel: {}, urgency: 9, patience: -1,
      maxRounds: 0, round: 100, status: 'teleporting', position: [Number.NaN, 0, 0],
      rotationY: Number.NaN, claimedSummary: {}, claimedWeightKg: -5, askingPrice: -10,
      currentCounterPrice: {}, lastPlayerOffer: -1, minAcceptablePrice: -1,
      estimatedTrueResale: -20, dialogue: {},
      items: [{ itemId: 'bad', claimedGrade: 'invalid', trueGrade: 'invalid', weightKg: 5 }],
    } as never;
    data.purchaseHistory = [
      { id: 'bad-ledger', primaryGrade: 'invalid', personality: 'unknown', outcome: 'purchased' },
      {
        id: 'good-ledger', dayNumber: -2, customerName: {}, personality: 'regular',
        deliveryLabel: {}, totalWeightKg: 20, primaryGrade: 'ferrous_steel',
        avgContaminationPct: 500, askingPrice: -10, finalPrice: 50,
        estimatedResaleValue: 75, projectedProfit: Number.POSITIVE_INFINITY, outcome: 'purchased',
      },
    ] as never;
    data.contracts = [{
      id: 'contract-corrupt', buyerName: {}, title: {}, targetGrade: 'ferrous_steel',
      targetKg: -100, deliveredKg: Number.NaN, bonusPct: 500, repReward: -5,
      daysLeft: 9999, completed: 'yes',
    }] as never;
    data.marketForecast = [{ grade: 'ferrous_steel', deltaPct: 900, headline: {} }] as never;
    data.dismantlingJob = {
      vehicleId: 'missing-vehicle', componentId: 'engine', label: {},
      progress: 900, durationSec: -10,
    } as never;

    const repaired = validateSavePayload(crafted(data));
    expect(repaired).not.toBeNull();
    expect(repaired!.data.activeCustomer).toBeNull();
    expect(repaired!.data.purchaseHistory).toHaveLength(1);
    expect(repaired!.data.purchaseHistory[0]).toMatchObject({
      id: 'good-ledger', dayNumber: 1, customerName: 'Customer',
      avgContaminationPct: 100, askingPrice: 0, projectedProfit: 0,
    });
    expect(repaired!.data.contracts[0]).toMatchObject({
      buyerName: 'Mill buyer', title: 'Material supply contract', targetKg: 1,
      deliveredKg: 0, bonusPct: 100, repReward: 0, daysLeft: 365, completed: false,
    });
    expect(repaired!.data.marketForecast[0]).toMatchObject({ deltaPct: 100, headline: '' });
    expect(repaired!.data.dismantlingJob).toBeNull();
  });

  it('keeps a valid dismantling job attached to its sanitized active vehicle', () => {
    const data = baseData();
    const vehicle = generateIncomingVehicle(1, 10, data.marketMultipliers, { seed: 42 });
    const component = vehicle.components.find((entry) => entry.present && !entry.removed)!;
    data.activeVehicle = vehicle;
    data.dismantlingJob = {
      vehicleId: vehicle.id,
      componentId: component.id,
      label: {},
      progress: 900,
      durationSec: -10,
    } as never;
    const repaired = validateSavePayload(crafted(data));
    expect(repaired).not.toBeNull();
    expect(repaired!.data.dismantlingJob).toMatchObject({
      vehicleId: vehicle.id,
      componentId: component.id,
      label: component.label,
      progress: 1,
      durationSec: 0.1,
    });
  });

  it('preserves a valid customer and sanitizes its delivery item fields', () => {
    const data = baseData();
    data.activeCustomer = {
      id: 'customer-valid', name: 'Alex', personality: 'regular',
      personalityLabel: 'Regular Seller', jacketColor: '#3B6E8C',
      deliveryLabel: 'Mixed metals', urgency: 0.5, patience: 0.7,
      maxRounds: 3, round: 1, status: 'waiting', position: [1, 0, 2],
      rotationY: 0.2, claimedSummary: 'Steel and copper', claimedWeightKg: 10,
      askingPrice: 25, currentCounterPrice: null, lastPlayerOffer: null,
      minAcceptablePrice: 15, estimatedTrueResale: 40, dialogue: 'Ready to negotiate.',
      items: [{
        itemId: 'customer-delivery-item', claimedGrade: 'ferrous_steel',
        trueGrade: 'ferrous_steel', weightKg: 10, contaminationRate: 0.2,
        contaminationType: 'none', magnetChecked: false, visualChecked: false,
        magnetResult: null, visualFinding: null,
      }],
    } as never;
    const repaired = validateSavePayload(crafted(data));
    expect(repaired).not.toBeNull();
    expect(repaired!.data.activeCustomer).toMatchObject({
      id: 'customer-valid', name: 'Alex', status: 'waiting',
      jacketColor: '#3B6E8C',
      items: [{ itemId: 'customer-delivery-item', claimedGrade: 'ferrous_steel', weightKg: 10 }],
    });
  });

  it('drops duplicate restored record IDs and forecast grades', () => {
    const data = baseData();
    data.purchaseHistory = [
      { id: 'duplicate-purchase', primaryGrade: 'ferrous_steel', personality: 'regular', outcome: 'purchased' },
      { id: 'duplicate-purchase', primaryGrade: 'copper_pipe', personality: 'regular', outcome: 'rejected' },
      { id: 'unique-purchase', primaryGrade: 'copper_pipe', personality: 'regular', outcome: 'purchased' },
    ] as never;
    data.contracts = [
      { id: 'duplicate-contract', targetGrade: 'ferrous_steel' },
      { id: 'duplicate-contract', targetGrade: 'copper_pipe' },
      { id: 'unique-contract', targetGrade: 'copper_pipe' },
    ] as never;
    data.marketForecast = [
      { grade: 'ferrous_steel', deltaPct: 5, headline: 'First' },
      { grade: 'ferrous_steel', deltaPct: -5, headline: 'Duplicate' },
      { grade: 'copper_pipe', deltaPct: 2, headline: 'Copper' },
    ] as never;

    const repaired = validateSavePayload(crafted(data));
    expect(repaired).not.toBeNull();
    expect(repaired!.data.purchaseHistory.map((entry) => entry.id)).toEqual([
      'duplicate-purchase', 'unique-purchase',
    ]);
    expect(repaired!.data.contracts.map((entry) => entry.id)).toEqual([
      'duplicate-contract', 'unique-contract',
    ]);
    expect(repaired!.data.marketForecast.map((entry) => entry.grade)).toEqual([
      'ferrous_steel', 'copper_pipe',
    ]);
  });

  it('deduplicates vehicle history IDs and bounds guide string lists', () => {
    const data = baseData({
      vehicleHistory: [
        { id: 'duplicate-history', vehicleId: 'vehicle-a' },
        { id: 'duplicate-history', vehicleId: 'vehicle-b' },
        { id: 'unique-history', vehicleId: 'vehicle-c' },
      ] as never,
      guideFlags: ['arrived', 'arrived', '', 42, ...Array.from({ length: 205 }, (_, i) => `flag-${i}`)] as never,
      guideRewardsClaimed: ['reward-a', 'reward-a', ...Array.from({ length: 205 }, (_, i) => `reward-${i}`)] as never,
      endOfDaySummary: {
        dayCompleted: 1,
        forecast: [
          { grade: 'ferrous_steel', deltaPct: 5, headline: 'First' },
          { grade: 'ferrous_steel', deltaPct: -5, headline: 'Duplicate' },
          { grade: 'copper_pipe', deltaPct: 2, headline: 'Copper' },
        ],
      } as never,
      shiftEndedDay: 1,
    });
    const repaired = validateSavePayload(crafted(data));
    expect(repaired).not.toBeNull();
    expect(repaired!.data.vehicleHistory.map((entry) => entry.id)).toEqual([
      'duplicate-history', 'unique-history',
    ]);
    expect(repaired!.data.guideFlags).toHaveLength(200);
    expect(repaired!.data.guideFlags?.slice(0, 2)).toEqual(['arrived', 'flag-0']);
    expect(repaired!.data.guideRewardsClaimed).toHaveLength(200);
    expect(repaired!.data.endOfDaySummary?.forecast.map((entry) => entry.grade)).toEqual([
      'ferrous_steel', 'copper_pipe',
    ]);
  });

  it('deduplicates staged shell IDs used as React list keys', () => {
    const shell = generateIncomingVehicle(1, 10, baseData().marketMultipliers, { seed: 17 });
    const data = baseData({
      stagedShells: [
        shell,
        { ...shell, modelName: 'Duplicate shell record' },
        { ...shell, id: 'unique-staged-shell' },
      ] as never,
    });
    const repaired = validateSavePayload(crafted(data));
    expect(repaired?.data.stagedShells.map((entry) => entry.id)).toEqual([
      shell.id, 'unique-staged-shell',
    ]);
  });

  it('deduplicates machine load item references and vehicle component IDs', () => {
    const data = baseData();
    const vehicle = generateIncomingVehicle(1, 10, data.marketMultipliers, { seed: 29 });
    const firstComponent = vehicle.components[0];
    data.activeVehicle = {
      ...vehicle,
      components: [
        firstComponent,
        { ...firstComponent, label: 'Duplicate component' },
        { ...vehicle.components[1], id: vehicle.components[1].id },
      ],
    } as never;
    data.hydraulicBaler = {
      ...data.hydraulicBaler,
      loadedItems: [
        { itemId: 'same-scrap', grade: 'aluminum_can', weightKg: 2, contaminationRate: 0, contaminationType: 'none', inputValueAtLoad: 4 },
        { itemId: 'same-scrap', grade: 'aluminum_sheet', weightKg: 3, contaminationRate: 0, contaminationType: 'none', inputValueAtLoad: 6 },
        { itemId: 'other-scrap', grade: 'aluminum_sheet', weightKg: 1, contaminationRate: 0, contaminationType: 'none', inputValueAtLoad: 2 },
      ],
    } as never;
    data.foundry = {
      ...data.foundry,
      loadedItems: [
        { itemId: 'same-feedstock', grade: 'copper_pipe', weightKg: 2, contaminationRate: 0, contaminationType: 'none', label: 'Copper pipe' },
        { itemId: 'same-feedstock', grade: 'bare_bright_copper', weightKg: 3, contaminationRate: 0, contaminationType: 'none', label: 'Bright copper' },
        { itemId: 'other-feedstock', grade: 'copper_pipe', weightKg: 1, contaminationRate: 0, contaminationType: 'none', label: 'Copper pipe' },
      ],
    } as never;

    const repaired = validateSavePayload(crafted(data));
    expect(repaired).not.toBeNull();
    expect(repaired!.data.activeVehicle!.components.map((component) => component.id)).toEqual([
      firstComponent.id, vehicle.components[1].id,
    ]);
    expect(repaired!.data.hydraulicBaler.loadedItems.map((item) => item.itemId)).toEqual([
      'same-scrap', 'other-scrap',
    ]);
    expect(repaired!.data.foundry.loadedItems.map((item) => item.itemId)).toEqual([
      'same-feedstock', 'other-feedstock',
    ]);
  });

  it('does not restore the same scrap ID into multiple processing machines', () => {
    const data = baseData();
    data.wireStripper = {
      ...data.wireStripper,
      loadedWire: {
        itemId: 'shared-machine-item',
        wireCondition: 'clean_wire',
        weightKg: 2,
        contaminationRate: 0,
        contaminationType: 'none',
      },
    } as never;
    data.hydraulicBaler = {
      ...data.hydraulicBaler,
      loadedItems: [
        { itemId: 'shared-machine-item', grade: 'aluminum_can', weightKg: 2, contaminationRate: 0, contaminationType: 'none', inputValueAtLoad: 4 },
        { itemId: 'baler-only', grade: 'aluminum_sheet', weightKg: 1, contaminationRate: 0, contaminationType: 'none', inputValueAtLoad: 2 },
      ],
    } as never;
    data.foundry = {
      ...data.foundry,
      loadedItems: [
        { itemId: 'shared-machine-item', grade: 'copper_pipe', weightKg: 2, contaminationRate: 0, contaminationType: 'none', label: 'Copper pipe' },
        { itemId: 'foundry-only', grade: 'copper_pipe', weightKg: 1, contaminationRate: 0, contaminationType: 'none', label: 'Copper pipe' },
      ],
    } as never;

    const repaired = validateSavePayload(crafted(data));
    expect(repaired).not.toBeNull();
    expect(repaired!.data.wireStripper.loadedWire?.itemId).toBe('shared-machine-item');
    expect(repaired!.data.hydraulicBaler.loadedItems.map((entry) => entry.itemId)).toEqual(['baler-only']);
    expect(repaired!.data.foundry.loadedItems.map((entry) => entry.itemId)).toEqual(['foundry-only']);
  });

  it('sanitizes nested metadata on restored scrap items', () => {
    const data = baseData();
    const baseItem = data.items[0];
    data.items = [
      {
        ...baseItem,
        id: 'bad-bale-meta',
        grade: 'aluminum_bale',
        baleMeta: {
          baleId: 'bale-bad',
          materialType: 'aluminum',
          composition: [{ grade: 'aluminum_can', weightKg: 12, ratio: 1 }],
          totalWeightKg: 12,
          dimensionsCm: [0, -2, 'bad'],
          compressionQuality: 'not-a-quality',
          compressionQualityPct: 900,
          producedDay: -5,
          estimatedResaleValue: -1,
          powerCostPaid: -2,
        },
        partMeta: { vehicleId: 42, componentId: 'unknown', conditionPct: 500, label: 9 },
      } as never,
      {
        ...baseItem,
        id: 'bad-ingot-meta',
        grade: 'copper_ingot',
        weightKg: 7,
        ingotMeta: {
          batchId: 'batch-bad',
          stream: 'aluminum',
          totalBatchFeedstockKg: -10,
          ingotWeightKg: 999,
          ingotIndex: 99,
          ingotCount: 99,
          purityPct: 900,
          qualityGrade: 'made-up',
          recoveryYieldPct: -4,
          sourceMaterialLabel: 'x'.repeat(500),
          productionCostPaid: -50,
          producedDay: -3,
          contaminationRate: 9,
        },
      } as never,
      {
        ...baseItem,
        id: 'bad-crushed-meta',
        grade: 'crushed_vehicle_shell',
        crushedShellMeta: { vehicleId: 'vehicle-1', crushedWeightKg: -50, dimensionsCm: [1, 1, 1] },
      } as never,
    ];
    const repaired = validateSavePayload(crafted(data));
    expect(repaired).not.toBeNull();
    const bale = repaired!.data.items.find((item) => item.id === 'bad-bale-meta')!;
    expect(bale.baleMeta).toBeUndefined();
    expect(bale.partMeta).toBeUndefined();
    const ingot = repaired!.data.items.find((item) => item.id === 'bad-ingot-meta')!;
    expect(ingot.ingotMeta).toBeUndefined();
    const shell = repaired!.data.items.find((item) => item.id === 'bad-crushed-meta')!;
    expect(shell.crushedShellMeta).toBeUndefined();
  });

  it('preserves valid nested item metadata and clamps unsafe numeric values', () => {
    const data = baseData();
    const baseItem = data.items[0];
    data.items = [
      {
        ...baseItem,
        id: 'valid-bale-meta',
        grade: 'aluminum_bale',
        weightKg: 12,
        baleMeta: {
          baleId: 'bale-valid',
          materialType: 'aluminum',
          composition: [{ grade: 'aluminum_can', weightKg: 12, ratio: 1 }],
          totalWeightKg: 12,
          dimensionsCm: [60, 40, 40],
          compressionQuality: 'Mill Grade A',
          compressionQualityPct: 95,
          producedDay: 2,
          estimatedResaleValue: 24,
          powerCostPaid: 3,
        },
      } as never,
      {
        ...baseItem,
        id: 'valid-ingot-meta',
        grade: 'copper_ingot',
        weightKg: 7,
        ingotMeta: {
          batchId: 'batch-valid',
          stream: 'copper',
          totalBatchFeedstockKg: 10,
          ingotWeightKg: 7,
          ingotIndex: 1,
          ingotCount: 2,
          purityPct: 96,
          qualityGrade: 'Industrial Grade A',
          recoveryYieldPct: 80,
          sourceMaterialLabel: 'Copper feedstock',
          productionCostPaid: 4,
          producedDay: 2,
          contaminationRate: 0.02,
        },
      } as never,
    ];
    const repaired = validateSavePayload(crafted(data));
    expect(repaired).not.toBeNull();
    expect(repaired!.data.items.find((item) => item.id === 'valid-bale-meta')?.baleMeta?.dimensionsCm).toEqual([60, 40, 40]);
    expect(repaired!.data.items.find((item) => item.id === 'valid-ingot-meta')?.ingotMeta).toMatchObject({
      stream: 'copper',
      ingotWeightKg: 7,
      purityPct: 96,
      qualityGrade: 'Industrial Grade A',
    });
  });

  it('returns a well-formed save untouched (same data, same checksum)', () => {
    const data = baseData({ cash: 4321 });
    data.foundry = { ...data.foundry, stream: 'copper' };
    const p = createSavePayload(data);
    const roundTripped = validateSavePayload(JSON.parse(JSON.stringify(p)));
    expect(roundTripped?.checksum).toBe(p.checksum);
    expect(roundTripped?.data).toEqual(p.data);
    // In-memory (IndexedDB-style) copy: identical object back.
    expect(validateSavePayload(p)?.data).toBe(p.data);
    expect(validateSavePayload(p)?.data.foundry.stream).toBe('copper');
  });

  it('repairs NaN/Infinity fields instead of poisoning the yard', () => {
    const good: ScrapItemState = {
      id: 'item-good', grade: 'ferrous_steel', weightKg: 10,
      position: [0, 0, 0], rotationY: 0, zone: 'yard', sortedBonus: false,
    };
    const data = baseData({
      xp: Number.POSITIVE_INFINITY,
      dayNumber: Number.NaN,
      heldItemId: 'item-gone',
      marketMultipliers: { ferrous_steel: null } as never,
      items: [
        good,
        { ...good }, // duplicate id
        { ...good, id: 'item-nan', weightKg: Number.NaN },
        { ...good, id: 'item-grade', grade: 'unobtainium' as never },
        null as never,
      ],
    });
    const v = validateSavePayload(crafted(data));
    expect(v).not.toBeNull();
    expect(v!.data.xp).toBe(0);
    expect(v!.data.dayNumber).toBe(1);
    expect(v!.data.heldItemId).toBeNull();
    expect(v!.data.marketMultipliers.ferrous_steel).toBe(1);
    expect(v!.data.marketMultipliers.copper_pipe).toBe(1);
    expect(v!.data.items.map((i) => i.id)).toEqual(['item-good']);
    // The repaired payload is self-consistent for the next save/load cycle.
    expect(validateSavePayload(JSON.parse(JSON.stringify(v)))?.data).toEqual(v!.data);
  });

  it('repairs unsupported crusher controls and out-of-range machine counters', () => {
    const data = baseData({
      vehicleCrusher: {
        ...buildSaveData(useGameStore.getState()).vehicleCrusher,
        program: 'unknown_program',
        cyclePhase: 'jammed_forever',
        faultState: 'imaginary_fault',
        conditionPct: 240,
        crushProgress: 9,
        transportProgress: -3,
        currentPressurePsi: Number.NaN,
        totalShellsCrushed: -4,
        totalCrushedKg: Number.POSITIVE_INFINITY,
      } as never,
    });
    const repaired = validateSavePayload(crafted(data));
    expect(repaired).not.toBeNull();
    expect(repaired!.data.vehicleCrusher).toMatchObject({
      program: 'standard_cube',
      cyclePhase: 'idle',
      faultState: 'none',
      conditionPct: 100,
      crushProgress: 1,
      transportProgress: 0,
      currentPressurePsi: 0,
      totalShellsCrushed: 0,
      totalCrushedKg: 0,
    });
  });

  it('repairs malformed vehicle transaction amounts and enum fields', () => {
    const data = baseData({
      vehicleHistory: [{
        id: 'history-corrupt',
        vehicleId: 'vehicle-corrupt',
        dayNumber: Number.NaN,
        modelName: 42,
        sellerName: null,
        personality: 'unknown_personality',
        overallConditionPct: 240,
        purchasePrice: Number.POSITIVE_INFINITY,
        estimatedRecoveryValue: -500,
        dismantlingExpenses: Number.NaN,
        disposalExpenses: -8,
        recoveredPartsCount: -3,
        revenueFromSoldParts: Number.POSITIVE_INFINITY,
        projectedProfit: Number.NaN,
        realizedProfit: Number.NaN,
        outcome: 'unknown_outcome',
        shellCompleted: 'yes',
        crushingExpenses: -12,
        crushedCompleted: 'yes',
        shellRecoveredKg: Number.POSITIVE_INFINITY,
      }] as never,
    });
    const repaired = validateSavePayload(crafted(data));
    expect(repaired?.data.vehicleHistory[0]).toMatchObject({
      id: 'history-corrupt',
      vehicleId: 'vehicle-corrupt',
      dayNumber: 1,
      modelName: 'Unknown vehicle',
      sellerName: 'Unknown seller',
      personality: 'regular_owner',
      overallConditionPct: 100,
      purchasePrice: 0,
      estimatedRecoveryValue: 0,
      dismantlingExpenses: 0,
      disposalExpenses: 0,
      recoveredPartsCount: 0,
      revenueFromSoldParts: 0,
      projectedProfit: 0,
      realizedProfit: 0,
      outcome: 'purchased',
      shellCompleted: false,
      crushingExpenses: 0,
      crushedCompleted: false,
      shellRecoveredKg: 0,
    });
  });

  it('rejects non-finite cash so the backup copy wins', () => {
    const data = baseData({ cash: Number.POSITIVE_INFINITY });
    expect(validateSavePayload(crafted(data))).toBeNull();
  });

  it('migrates a partial v8 save missing settings and market multipliers', () => {
    const v8 = {
      cash: 777, reputation: 12, xp: 40, dayNumber: 3,
      totalKgSold: 0, totalSalesCount: 0,
      playerPosition: [0, 0, 0], playerYaw: 0, playerPitch: 0,
      cameraMode: 'fps', equippedTool: 'hands', heldItemId: null,
      items: [], activeCustomer: null, purchaseHistory: [],
      // settings and marketMultipliers absent (partial/hand-built save)
    };
    const v = validateSavePayload(crafted(v8, 8));
    expect(v?.schemaVersion).toBe(11);
    expect(v?.data.cash).toBe(777);
    expect(v?.data.marketMultipliers.ferrous_steel).toBe(1);
    expect(v?.data.settings).toBeTypeOf('object');
    expect(v?.data.wireStripper.status).toBe('idle');
  });
});

describe('vehicle save round trips', () => {
  it('preserves vehicle ownership, staged shells, crusher output and profit history', () => {
    const data = baseData({
      activeVehicle: { id: 'vehicle-active-sentinel', modelName: 'Active test vehicle', position: [0, 0, 0] } as never,
      stagedShells: [{ id: 'vehicle-staged-sentinel', modelName: 'Staged test shell', position: [1, 0, 1] }] as never,
      vehicleHistory: [{
        id: 'history-roundtrip-sentinel',
        vehicleId: 'vehicle-history-sentinel',
        purchasePrice: 1250,
        revenueFromSoldParts: 840,
        dismantlingExpenses: 115,
        disposalExpenses: 22,
        crushingExpenses: 18.5,
        realizedProfit: -565.5,
        crushedCompleted: true,
        shellRecoveredKg: 612.4,
      }] as never,
      vehicleCrusher: {
        ...buildSaveData(useGameStore.getState()).vehicleCrusher,
        cyclePhase: 'idle',
        loadedShell: { id: 'vehicle-loaded-sentinel' },
        uncollectedOutput: {
          vehicleId: 'vehicle-output-sentinel',
          crushedWeightKg: 612.4,
          compressionLabel: 'Standard Car Cube',
        },
        totalShellsCrushed: 7,
        totalCrushedKg: 4286.8,
        totalEnergyCostPaid: 137.18,
        totalDisposalCostPaid: 38.42,
      } as never,
    });
    const serialized = JSON.parse(JSON.stringify(data)) as SaveDataV11;
    const validated = validateSavePayload(crafted(serialized));
    expect(validated).not.toBeNull();
    const restored = stateFromSaveData(validated!.data);

    expect(restored.activeVehicle?.id).toBe('vehicle-active-sentinel');
    expect(restored.stagedShells?.[0]?.id).toBe('vehicle-staged-sentinel');
    expect(restored.vehicleHistory?.[0]).toMatchObject({
      vehicleId: 'vehicle-history-sentinel',
      purchasePrice: 1250,
      revenueFromSoldParts: 840,
      crushingExpenses: 18.5,
      realizedProfit: -565.5,
      shellRecoveredKg: 612.4,
    });
    expect(restored.vehicleCrusher).toMatchObject({
      cyclePhase: 'idle',
      loadedShell: { id: 'vehicle-loaded-sentinel' },
      uncollectedOutput: {
        vehicleId: 'vehicle-output-sentinel',
        crushedWeightKg: 612.4,
      },
      totalShellsCrushed: 7,
      totalCrushedKg: 4286.8,
      totalEnergyCostPaid: 137.18,
      totalDisposalCostPaid: 38.42,
    });
  });
});

describe('end-of-day report save sanitizing', () => {
  it('repairs malformed report numbers and forecast entries before hydration', () => {
    const data = baseData({
      shiftEndedDay: 1,
      endOfDaySummary: {
        dayCompleted: 1,
        grossSales: Number.NaN,
        scrapPurchases: 20,
        vehiclePurchases: 0,
        operatingExpenses: 5,
        upkeepCharged: 2,
        netProfit: Number.POSITIVE_INFINITY,
        kgSold: 12,
        contractsCompleted: 1,
        forecast: [
          { grade: 'copper_pipe', deltaPct: Number.NaN, headline: 'Copper' },
          { grade: 'not_a_grade', deltaPct: 10, headline: 'Invalid' },
          null,
        ],
        stars: 99,
        quotaTargets: [10, Number.NaN, 30],
        newYardRanks: [{ title: 'Neighborhood Yard', rewardCash: Number.POSITIVE_INFINITY }, null],
      } as never,
    });
    const repaired = validateSavePayload(crafted(data));
    expect(repaired).not.toBeNull();
    const summary = repaired!.data.endOfDaySummary!;
    expect(summary.grossSales).toBe(0);
    expect(summary.netProfit).toBe(0);
    expect(summary.stars).toBe(3);
    expect(summary.quotaTargets).toEqual([10, 0, 30]);
    expect(summary.forecast).toEqual([{ grade: 'copper_pipe', deltaPct: 0, headline: 'Copper' }]);
    expect(summary.newYardRanks).toEqual([{ title: 'Neighborhood Yard', rewardCash: 0 }]);
  });

  it('drops a non-object end-of-day report instead of restoring it', () => {
    const data = baseData({ endOfDaySummary: 'broken' as never });
    const repaired = validateSavePayload(crafted(data));
    expect(repaired?.data.endOfDaySummary).toBeNull();
  });
});

describe('clock handling when picking the newest copy', () => {
  const now = Date.parse('2026-12-11T12:00:00.000Z');

  it('a future-dated copy does not beat a normally-dated newer save', () => {
    const future = payloadAt('2027-12-11T12:00:00.000Z', 999);
    const real = payloadAt('2026-12-11T11:00:00.000Z', 200);
    const pick = pickNewestValidSave([future, JSON.stringify(real), null, null], now);
    expect(pick.payload?.data.cash).toBe(200);
  });

  it('a future-dated copy still loads when it is the only readable one', () => {
    const future = payloadAt('2027-12-11T12:00:00.000Z', 999);
    const pick = pickNewestValidSave([future, null, null, null], now);
    expect(pick.payload?.data.cash).toBe(999);
  });

  it('small clock skew is still trusted', () => {
    const skewed = payloadAt('2026-12-11T12:00:30.000Z', 300);
    const older = payloadAt('2026-12-11T11:00:00.000Z', 200);
    const pick = pickNewestValidSave([older, JSON.stringify(skewed), null, null], now);
    expect(pick.payload?.data.cash).toBe(300);
  });

  it('reports backup use only when a backup copy was picked', () => {
    const latest = payloadAt('2026-12-11T11:00:00.000Z', 200);
    const backup = payloadAt('2026-12-11T10:00:00.000Z', 100);
    expect(pickNewestValidSave([latest, '{corrupt', backup, null], now).usedBackup).toBe(false);
    expect(pickNewestValidSave(['{corrupt', null, backup, null], now).usedBackup).toBe(true);
  });
});

describe('IndexedDB rotation selection', () => {
  it('alternates away from the newest valid copy when the active marker is blocked', () => {
    const older = payloadAt('2026-12-11T10:00:00.000Z', 100);
    const newer = payloadAt('2026-12-11T11:00:00.000Z', 200);
    expect(nextSaveRotationIndex([older, newer], null)).toBe(0);
    expect(nextSaveRotationIndex([newer, older], null)).toBe(1);
  });

  it('uses the durable copy timestamps instead of a stale marker', () => {
    const older = payloadAt('2026-12-11T10:00:00.000Z', 100);
    const newer = payloadAt('2026-12-11T11:00:00.000Z', 200);
    expect(nextSaveRotationIndex([newer, older], '0')).toBe(1);
    expect(nextSaveRotationIndex([older, newer], '1')).toBe(0);
  });

  it('preserves the marked active copy when both durable timestamps are equal', () => {
    const sameA = payloadAt('2026-12-11T11:00:00.000Z', 100);
    const sameB = payloadAt('2026-12-11T11:00:00.000Z', 200);
    expect(nextSaveRotationIndex([sameA, sameB], '0')).toBe(1);
    expect(nextSaveRotationIndex([sameA, sameB], '1')).toBe(0);
  });

  it('uses the first valid slot deterministically when equal timestamps have no marker', () => {
    const sameA = payloadAt('2026-12-11T11:00:00.000Z', 100);
    const sameB = payloadAt('2026-12-11T11:00:00.000Z', 200);
    expect(nextSaveRotationIndex([sameA, sameB], null)).toBe(1);
  });

  it('uses the marker only when neither IndexedDB slot contains a valid save', () => {
    expect(nextSaveRotationIndex([null, '{corrupt'], '0')).toBe(1);
    expect(nextSaveRotationIndex([null, null], null)).toBe(0);
  });
});

describe('storage write ordering', () => {
  const store = new Map<string, string>();
  const fakeLocalStorage = {
    getItem: (k: string) => (store.has(k) ? store.get(k)! : null),
    setItem: (k: string, v: string) => void store.set(k, v),
    removeItem: (k: string) => void store.delete(k),
  };
  afterEach(() => {
    store.clear();
    delete (globalThis as { localStorage?: unknown }).localStorage;
    delete (globalThis as { indexedDB?: unknown }).indexedDB;
  });

  it('concurrent save/clear/save land in call order', async () => {
    (globalThis as { localStorage?: unknown }).localStorage = fakeLocalStorage;
    const a = saveToStorage(payloadAt('2026-12-11T10:00:00.000Z', 111), 1);
    const b = clearSaveSlot(1);
    const c = saveToStorage(payloadAt('2026-12-11T11:00:00.000Z', 222), 1);
    await Promise.all([a, b, c]);
    expect((await loadLatestSave(1))?.data.cash).toBe(222);
    // An erase queued after a save is not undone by that save landing late.
    const d = saveToStorage(payloadAt('2026-12-11T12:00:00.000Z', 333), 1);
    const e = clearSaveSlot(1);
    await Promise.all([d, e]);
    expect(await loadLatestSave(1)).toBeNull();
  });

  it('explicit reset erases the stored backups, not just the newest copy', async () => {
    (globalThis as { localStorage?: unknown }).localStorage = fakeLocalStorage;
    await saveToStorage(payloadAt('2026-12-11T10:00:00.000Z', 5555), 1);
    await saveToStorage(payloadAt('2026-12-11T11:00:00.000Z', 6666), 1);
    expect(store.has('scrapyard_sim_fallback_v1_prev')).toBe(true);
    useGameStore.setState({ saveSlot: 1 });
    await useGameStore.getState().resetNewGame();
    expect(store.has('scrapyard_sim_fallback_v1_prev')).toBe(false);
    expect((await loadLatestSave(1))?.data.cash).toBe(1200);
  });

  it('loads IndexedDB saves when localStorage access is blocked', async () => {
    const saved = payloadAt('2026-12-11T12:00:00.000Z', 909);
    const values = new Map<string, unknown>([['autosave_a', saved]]);
    const fakeDb = {
      transaction: () => ({
        objectStore: () => ({
          get: (key: string) => {
            const request: { result?: unknown; onsuccess?: () => void; onerror?: () => void } = {};
            queueMicrotask(() => {
              request.result = values.get(key);
              request.onsuccess?.();
            });
            return request;
          },
        }),
      }),
      close: () => undefined,
    };
    (globalThis as { indexedDB?: unknown }).indexedDB = {
      open: () => {
        const request: { result?: unknown; onsuccess?: () => void; onerror?: () => void } = {
          result: fakeDb,
        };
        queueMicrotask(() => request.onsuccess?.());
        return request;
      },
    };
    (globalThis as { localStorage?: unknown }).localStorage = {
      getItem: () => { throw new Error('localStorage blocked'); },
      setItem: () => { throw new Error('localStorage blocked'); },
      removeItem: () => { throw new Error('localStorage blocked'); },
    };
    expect((await loadLatestSave(1))?.data.cash).toBe(909);
  });

  it('falls back to localStorage when an IndexedDB write transaction aborts', async () => {
    (globalThis as { localStorage?: unknown }).localStorage = fakeLocalStorage;
    const request: Record<string, unknown> = {};
    const db = {
      objectStoreNames: { contains: () => true },
      close: () => undefined,
      transaction: () => {
        const tx: Record<string, unknown> = {
          objectStore: () => ({ put: () => undefined }),
        };
        queueMicrotask(() => (tx.onabort as (() => void) | undefined)?.());
        return tx;
      },
    };
    (globalThis as { indexedDB?: unknown }).indexedDB = {
      open: () => {
        request.result = db;
        queueMicrotask(() => (request.onsuccess as (() => void) | undefined)?.());
        return request;
      },
    } as unknown as IDBFactory;

    expect(await saveToStorage(payloadAt('2026-12-11T12:00:00.000Z', 888), 1)).toBe(true);
    expect((await loadLatestSave(1))?.data.cash).toBe(888);
  });

  it('keeps save slots isolated when saving and clearing one slot', async () => {
    delete (globalThis as { indexedDB?: IDBFactory }).indexedDB;
    (globalThis as { localStorage?: unknown }).localStorage = fakeLocalStorage;
    expect(await saveToStorage(payloadAt('2026-12-11T10:00:00.000Z', 111), 1)).toBe(true);
    expect(await saveToStorage(payloadAt('2026-12-11T11:00:00.000Z', 222), 2)).toBe(true);

    expect((await loadLatestSave(1))?.data.cash).toBe(111);
    expect((await loadLatestSave(2))?.data.cash).toBe(222);
    expect(store.has('scrapyard_sim_fallback_v1')).toBe(true);
    expect(store.has('scrapyard_sim_fallback_v1_slot2')).toBe(true);

    expect(await clearSaveSlot(1)).toBe(true);
    expect(await loadLatestSave(1)).toBeNull();
    expect((await loadLatestSave(2))?.data.cash).toBe(222);
    expect(store.has('scrapyard_sim_fallback_v1_slot2')).toBe(true);
  });

  it('fresh-yard reset erases only the selected slot and preserves the other yard', async () => {
    delete (globalThis as { indexedDB?: IDBFactory }).indexedDB;
    (globalThis as { localStorage?: unknown }).localStorage = fakeLocalStorage;
    await saveToStorage(payloadAt('2026-12-11T10:00:00.000Z', 111), 1);
    await saveToStorage(payloadAt('2026-12-11T11:00:00.000Z', 222), 2);

    useGameStore.setState({ saveSlot: 2 });
    expect(await useGameStore.getState().resetNewGame()).toBe(true);

    expect((await loadLatestSave(1))?.data.cash).toBe(111);
    expect((await loadLatestSave(2))?.data.cash).toBe(1200);
    expect(useGameStore.getState().saveSlot).toBe(2);
    expect(useGameStore.getState().xp).toBe(0);
    expect(useGameStore.getState().equippedTool).toBe('hands');
  });

  it('reports a failed save when both durable storage paths fail', async () => {
    delete (globalThis as { indexedDB?: IDBFactory }).indexedDB;
    (globalThis as { localStorage?: unknown }).localStorage = {
      getItem: () => null,
      setItem: () => { throw new Error('storage blocked'); },
      removeItem: () => { throw new Error('storage blocked'); },
    };
    expect(await saveToStorage(payloadAt('2026-12-11T12:00:00.000Z', 777), 1)).toBe(false);
  });

  it('reports slot deletion failure when storage refuses removal', async () => {
    delete (globalThis as { indexedDB?: IDBFactory }).indexedDB;
    (globalThis as { localStorage?: unknown }).localStorage = {
      getItem: () => 'still-present',
      setItem: () => undefined,
      removeItem: () => { throw new Error('storage blocked'); },
    };
    expect(await clearSaveSlot(1)).toBe(false);
  });
});

describe('entitlement + streak guards', () => {
  const owned: EntitlementState = {
    ownsPass: true, pending: false, storeAvailable: true, price: '$4.99',
    source: 'play', platform: 'android', busy: false, message: null, messageKey: null,
  };

  it('a billing update for another product cannot revoke the pass', () => {
    const next = applyBillingUpdate(owned, {
      event: 'restore', productId: 'some_other_product',
      owned: false, pending: false, available: true,
    });
    expect(next.ownsPass).toBe(true);
  });

  it('impossible streak dates are discarded', () => {
    expect(normalizeDailyStreak({ lastClaimDate: '2026-02-31', streak: 3, best: 3 }).lastClaimDate).toBeNull();
    expect(normalizeDailyStreak({ lastClaimDate: '2026-02-28', streak: 3, best: 3 }).lastClaimDate).toBe('2026-02-28');
  });
});
