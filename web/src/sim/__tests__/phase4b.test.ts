import { beforeEach, describe, expect, it } from 'vitest';
import {
  FOUNDRY_CHARGE_PAD_POS,
  FOUNDRY_CONFIG,
  FOUNDRY_COOLING_RACK_POS,
  calculateSmeltPreview,
  createInitialFoundryState,
  validateFoundryFeedstock,
} from '../foundry';
import {
  MATERIAL_REGISTRY,
  computeEffectiveItemResaleValue,
} from '../materials';
import {
  SAVE_SCHEMA_VERSION,
  computeSaveChecksum,
  createSavePayload,
  migrateV7ToV8,
  validateSavePayload,
  type SaveDataV7,
  type ScrapItemState,
} from '../saveSystem';
import { createInitialForkliftState } from '../forklift';
import { createInitialVehicleCrusherState } from '../vehicleCrusher';
import { createInitialHydraulicBalerState } from '../hydraulicBaler';
import { createInitialWireStripperState } from '../wireStripper';
import { SCALE_ZONE, useGameStore } from '../store';

function makeYardItem(
  overrides: Partial<ScrapItemState> & Pick<ScrapItemState, 'id' | 'grade' | 'weightKg'>
): ScrapItemState {
  return {
    position: [2, 0.16, 2],
    rotationY: 0,
    zone: 'yard',
    sortedBonus: false,
    owner: 'player',
    contaminationRate: 0,
    contaminationType: 'none',
    ...overrides,
  };
}

describe('Phase 4B — Copper & Aluminum Foundry, Smelting, Casting & Logistics', () => {
  beforeEach(() => {
    useGameStore.setState({
      cash: 1500,
      reputation: 60,
      xp: 300,
      dayNumber: 4,
      totalKgSold: 0,
      totalSalesCount: 0,
      heldItemId: null,
      equippedTool: 'hands',
      marketMultipliers: {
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
      },
      items: [],
      activeCustomer: null,
      purchaseHistory: [],
      foundry: createInitialFoundryState(),
      foundryModalOpen: false,
      forklift: createInitialForkliftState(),
      vehicleCrusher: createInitialVehicleCrusherState(),
      hydraulicBaler: createInitialHydraulicBalerState(),
      wireStripper: createInitialWireStripperState(),
    });
  });

  describe('1. Stream Separation & Input Validation', () => {
    it('accepts bare copper / copper pipe on copper stream and aluminum cans/sheet/bales on aluminum stream', () => {
      const foundry = createInitialFoundryState();
      const bareCu = makeYardItem({ id: 'cu_1', grade: 'bare_bright_copper', weightKg: 14 });
      const pipeCu = makeYardItem({ id: 'cu_2', grade: 'copper_pipe', weightKg: 8 });
      const alBale = makeYardItem({ id: 'al_1', grade: 'aluminum_bale', weightKg: 25 });
      const alCan = makeYardItem({ id: 'al_2', grade: 'aluminum_can', weightKg: 4 });

      expect(validateFoundryFeedstock(bareCu, foundry)).toEqual({ valid: true, stream: 'copper' });
      expect(validateFoundryFeedstock(pipeCu, foundry)).toEqual({ valid: true, stream: 'copper' });
      expect(validateFoundryFeedstock(alBale, foundry)).toEqual({ valid: true, stream: 'aluminum' });
      expect(validateFoundryFeedstock(alCan, foundry)).toEqual({ valid: true, stream: 'aluminum' });
    });

    it('rejects mixing copper & aluminum, unstripped insulated wire, iron-core contaminants, steel, and customer_offer items', () => {
      const bareCu = makeYardItem({ id: 'cu_1', grade: 'bare_bright_copper', weightKg: 15 });
      const alSheet = makeYardItem({ id: 'al_1', grade: 'aluminum_sheet', weightKg: 12 });
      const insWire = makeYardItem({ id: 'wire_1', grade: 'insulated_copper_wire', weightKg: 6 });
      const ironCoreCu = makeYardItem({
        id: 'cu_bad',
        grade: 'copper_pipe',
        weightKg: 6,
        contaminationRate: 0.25,
        contaminationType: 'iron_core',
      });
      const steel = makeYardItem({ id: 'fe_1', grade: 'ferrous_steel', weightKg: 10 });
      const customerCu = makeYardItem({
        id: 'cust_cu',
        grade: 'copper_pipe',
        weightKg: 5,
        owner: 'customer_offer',
      });

      const emptyFoundry = createInitialFoundryState();
      expect(validateFoundryFeedstock(insWire, emptyFoundry).valid).toBe(false);
      expect(validateFoundryFeedstock(ironCoreCu, emptyFoundry).valid).toBe(false);
      expect(validateFoundryFeedstock(steel, emptyFoundry).valid).toBe(false);
      expect(validateFoundryFeedstock(customerCu, emptyFoundry).valid).toBe(false);

      useGameStore.setState({ items: [bareCu, alSheet, insWire, ironCoreCu, customerCu] });
      expect(useGameStore.getState().loadFeedstockIntoFoundry('cu_1')).toBe(true);
      expect(useGameStore.getState().foundry.stream).toBe('copper');

      // Cross-stream aluminum item must be rejected while furnace holds copper
      expect(useGameStore.getState().loadFeedstockIntoFoundry('al_1')).toBe(false);
      expect(useGameStore.getState().foundry.loadedItems).toHaveLength(1);
    });
  });

  describe('2. Atomic Input Reservation & Unloading', () => {
    it('removes charged feedstock from yard inventory immediately so it cannot be sold twice on Scale', () => {
      const cu1 = makeYardItem({
        id: 'cu_res_1',
        grade: 'bare_bright_copper',
        weightKg: 18,
        zone: 'scale',
        position: [0, 0.36, -2.5],
      });
      useGameStore.setState({ items: [cu1] });

      const loaded = useGameStore.getState().loadFeedstockIntoFoundry('cu_res_1');
      expect(loaded).toBe(true);
      expect(useGameStore.getState().items).toHaveLength(0);
      expect(useGameStore.getState().foundry.loadedItems).toHaveLength(1);

      // Unloading before heating restores item safely to Charge Pad
      useGameStore.getState().unloadLastFoundryItem();
      const restored = useGameStore.getState().items.find((i) => i.id === 'cu_res_1');
      expect(restored).toBeDefined();
      expect(restored?.zone).toBe('foundry_charge');
      expect(useGameStore.getState().foundry.stream).toBeNull();
    });
  });

  describe('3. Strict Mass Conservation & Quality/Contamination Math', () => {
    it('satisfies finishedIngotsKg + recoverableResidueKg + accountedProcessLossKg === originalFeedstockKg', () => {
      const cleanPreview = calculateSmeltPreview(
        [
          {
            itemId: 'a',
            grade: 'bare_bright_copper',
            weightKg: 42.37,
            contaminationRate: 0,
            contaminationType: 'none',
            label: 'Bare Copper',
          },
        ],
        100,
        FOUNDRY_CONFIG.copper.optimalTempC
      )!;
      expect(cleanPreview).not.toBeNull();
      expect(
        Math.round(
          (cleanPreview.finishedIngotsKg +
            cleanPreview.recoverableResidueKg +
            cleanPreview.accountedProcessLossKg) *
            100
        ) / 100
      ).toBeCloseTo(cleanPreview.originalFeedstockKg, 2);

      const dirtyPreview = calculateSmeltPreview(
        [
          {
            itemId: 'b',
            grade: 'aluminum_can',
            weightKg: 35.8,
            contaminationRate: 0.3,
            contaminationType: 'oil_grease',
            label: 'Oily Aluminum',
          },
        ],
        65,
        FOUNDRY_CONFIG.aluminum.optimalTempC
      )!;
      expect(
        Math.round(
          (dirtyPreview.finishedIngotsKg +
            dirtyPreview.recoverableResidueKg +
            dirtyPreview.accountedProcessLossKg) *
            100
        ) / 100
      ).toBeCloseTo(dirtyPreview.originalFeedstockKg, 2);
    });

    it('reduces purity, yield, and Platform Scale resale value when feedstock is contaminated or refractory worn', () => {
      const mults = useGameStore.getState().marketMultipliers;
      const cleanOutcome = calculateSmeltPreview(
        [
          {
            itemId: 'c1',
            grade: 'bare_bright_copper',
            weightKg: 25,
            contaminationRate: 0,
            contaminationType: 'none',
            label: 'Clean Bare Cu',
          },
        ],
        100,
        FOUNDRY_CONFIG.copper.optimalTempC
      )!;
      const dirtyOutcome = calculateSmeltPreview(
        [
          {
            itemId: 'c2',
            grade: 'copper_pipe',
            weightKg: 25,
            contaminationRate: 0.35,
            contaminationType: 'oil_grease',
            label: 'Dirty Cu Pipe',
          },
        ],
        55,
        FOUNDRY_CONFIG.copper.optimalTempC
      )!;

      expect(cleanOutcome.purityPct).toBeGreaterThan(98);
      expect(cleanOutcome.qualityGrade).toBe('High-Purity Mill Grade');
      expect(dirtyOutcome.purityPct).toBeLessThan(cleanOutcome.purityPct);
      expect(dirtyOutcome.finishedIngotsKg).toBeLessThan(cleanOutcome.finishedIngotsKg);
      expect(dirtyOutcome.recoverableResidueKg).toBeGreaterThan(cleanOutcome.recoverableResidueKg);

      const cleanValue = computeEffectiveItemResaleValue(
        'copper_ingot',
        cleanOutcome.finishedIngotsKg,
        mults,
        { ingotPurityPct: cleanOutcome.purityPct }
      );
      const dirtyValue = computeEffectiveItemResaleValue(
        'copper_ingot',
        dirtyOutcome.finishedIngotsKg,
        mults,
        { ingotPurityPct: dirtyOutcome.purityPct }
      );
      expect(cleanValue).toBeGreaterThan(dirtyValue);
    });
  });

  describe('4. Safety Interlocks, Faults & Recovery Without Material Loss', () => {
    it('enforces hatch interlock, E-stop safety, overtemp trip, and wear lockout cleanly', () => {
      const cu = makeYardItem({ id: 'cu_f', grade: 'bare_bright_copper', weightKg: 20 });
      useGameStore.setState({ items: [cu] });
      expect(useGameStore.getState().loadFeedstockIntoFoundry('cu_f')).toBe(true);

      // Cannot heat while hatch is open
      useGameStore.getState().toggleFoundryPower();
      expect(useGameStore.getState().startFoundryHeating()).toBe(false);
      expect(useGameStore.getState().foundry.faultState).toBe('hatch_interlock');

      // Close hatch & lock safety interlock -> heating starts
      expect(useGameStore.getState().toggleFoundryHatch()).toBe(true);
      expect(useGameStore.getState().toggleFoundryLock()).toBe(true);
      expect(useGameStore.getState().startFoundryHeating()).toBe(true);
      const cashAfterIgnition = useGameStore.getState().cash;

      // E-Stop mid-heat preserves loaded feedstock and resets safely without double-charging
      useGameStore.getState().triggerFoundryEStop();
      expect(useGameStore.getState().foundry.faultState).toBe('estop');
      expect(useGameStore.getState().foundry.loadedItems).toHaveLength(1);

      useGameStore.getState().resetFoundryEStop();
      useGameStore.getState().toggleFoundryPower();
      expect(useGameStore.getState().startFoundryHeating()).toBe(true);
      expect(useGameStore.getState().cash).toBe(cashAfterIgnition);

      // Overtemp trip triggers if targetTempC >= overtempTripC
      useGameStore.getState().setFoundryTargetTemp(FOUNDRY_CONFIG.copper.highTempC);
      for (let i = 0; i < 40; i += 1) {
        useGameStore.getState().tickFoundry(0.25);
      }
      expect(useGameStore.getState().foundry.faultState).toBe('overtemp');
      expect(useGameStore.getState().foundry.loadedItems).toHaveLength(1);

      // Clear overtemp resets targetTemp to optimal and allows resuming
      useGameStore.getState().clearFoundryFault();
      expect(useGameStore.getState().foundry.faultState).toBe('none');
      expect(useGameStore.getState().foundry.targetTempC).toBeLessThanOrEqual(
        FOUNDRY_CONFIG.copper.optimalTempC
      );
    });

    it('rejects premature cooling collection and wear lockout until resolved', () => {
      const al = makeYardItem({ id: 'al_cool', grade: 'aluminum_bale', weightKg: 28 });
      useGameStore.setState({
        items: [al],
        foundry: { ...createInitialFoundryState(), conditionPct: 12 },
      });
      useGameStore.getState().loadFeedstockIntoFoundry('al_cool');
      useGameStore.getState().toggleFoundryHatch();
      useGameStore.getState().toggleFoundryLock();
      useGameStore.getState().toggleFoundryPower();
      expect(useGameStore.getState().startFoundryHeating()).toBe(false);
      expect(useGameStore.getState().foundry.faultState).toBe('wear_lockout');

      // Service furnace restores 100% refractory condition
      expect(useGameStore.getState().serviceFoundry()).toBe(true);
      expect(useGameStore.getState().foundry.conditionPct).toBe(100);
      expect(useGameStore.getState().startFoundryHeating()).toBe(true);

      // Heat to molten_ready, pour, enter cooling
      for (let i = 0; i < 50; i += 1) {
        useGameStore.getState().tickFoundry(0.2);
      }
      expect(useGameStore.getState().foundry.cyclePhase).toBe('molten_ready');
      expect(useGameStore.getState().startMoltenPour()).toBe(true);
      for (let i = 0; i < 20; i += 1) {
        useGameStore.getState().tickFoundry(0.2);
      }
      expect(useGameStore.getState().foundry.cyclePhase).toBe('cooling');

      // Trying to collect while still cooling triggers cooling_incomplete warning without losing ingots
      expect(useGameStore.getState().collectFoundryIngots()).toBe(false);
      expect(useGameStore.getState().foundry.faultState).toBe('cooling_incomplete');
      expect(useGameStore.getState().foundry.activeBatchOutput).not.toBeNull();

      // Finish cooling -> ingots_ready
      for (let i = 0; i < 30; i += 1) {
        useGameStore.getState().tickFoundry(0.2);
      }
      expect(useGameStore.getState().foundry.cyclePhase).toBe('ingots_ready');
      expect(useGameStore.getState().foundry.faultState).toBe('none');
    });
  });

  describe('5. End-to-End Smelting, Casting, Slag Recovery & Profitable Scale Sale', () => {
    it('smelts bare copper into high-purity copper ingots, collects slag, and sells profitably on Platform Scale', () => {
      const cu1 = makeYardItem({ id: 'cu_a', grade: 'bare_bright_copper', weightKg: 20 });
      const cu2 = makeYardItem({ id: 'cu_b', grade: 'bare_bright_copper', weightKg: 16 });
      const rawValue = computeEffectiveItemResaleValue(
        'bare_bright_copper',
        36,
        useGameStore.getState().marketMultipliers
      );

      useGameStore.setState({ cash: 500, items: [cu1, cu2] });
      expect(useGameStore.getState().loadFeedstockIntoFoundry('cu_a')).toBe(true);
      expect(useGameStore.getState().loadFeedstockIntoFoundry('cu_b')).toBe(true);

      useGameStore.getState().toggleFoundryHatch();
      useGameStore.getState().toggleFoundryLock();
      useGameStore.getState().toggleFoundryPower();
      expect(useGameStore.getState().startFoundryHeating()).toBe(true);

      const opCostPaid = useGameStore.getState().foundry.currentBatchCostPaid;
      expect(opCostPaid).toBeGreaterThan(0);

      for (let i = 0; i < 60; i += 1) {
        useGameStore.getState().tickFoundry(0.2);
      }
      expect(useGameStore.getState().foundry.cyclePhase).toBe('molten_ready');
      expect(useGameStore.getState().startMoltenPour()).toBe(true);

      for (let i = 0; i < 60; i += 1) {
        useGameStore.getState().tickFoundry(0.2);
      }
      expect(useGameStore.getState().foundry.cyclePhase).toBe('ingots_ready');
      expect(useGameStore.getState().collectFoundryIngots()).toBe(true);

      const ingots = useGameStore
        .getState()
        .items.filter((i) => i.grade === 'copper_ingot');
      expect(ingots.length).toBeGreaterThanOrEqual(1);
      expect(ingots[0].zone).toBe('foundry_ingot_pallet');
      expect(ingots[0].ingotMeta?.purityPct).toBeGreaterThan(98);

      // Collect slag byproduct too
      expect(useGameStore.getState().collectFoundryResidue()).toBe(true);
      const slag = useGameStore.getState().items.find((i) => i.grade === 'foundry_slag');
      expect(slag).toBeDefined();

      // Move ingots & slag onto Platform Scale & sell
      useGameStore.setState({
        heldItemId: null,
        items: useGameStore.getState().items.map((item) => ({
          ...item,
          zone: 'scale',
          position: [SCALE_ZONE.center[0], 0.36, SCALE_ZONE.center[2]],
        })),
      });

      useGameStore.getState().sellScaleLoad();
      const receipt = useGameStore.getState().lastSaleReceipt;
      expect(receipt).not.toBeNull();
      expect(receipt!.payout).toBeGreaterThan(rawValue + opCostPaid);
      expect(useGameStore.getState().cash).toBeGreaterThan(500);
    });
  });

  describe('6. Forklift Logistics Integration (Ingot Pallets & Charge Pad)', () => {
    it('lays returned ingots out by their pallet order, independent of other yard items', () => {
      const filler = makeYardItem({
        id: 'unrelated-yard-item',
        grade: 'aluminum_can',
        weightKg: 2,
      });
      const ingotA = makeYardItem({
        id: 'returned-ingot-a',
        grade: 'aluminum_ingot',
        weightKg: 18,
        zone: 'forklift_forks',
      });
      const ingotB = makeYardItem({
        id: 'returned-ingot-b',
        grade: 'aluminum_ingot',
        weightKg: 17,
        zone: 'forklift_forks',
      });
      useGameStore.setState({
        items: [filler, ingotA, ingotB],
        forklift: {
          ...createInitialForkliftState(),
          position: [FOUNDRY_COOLING_RACK_POS[0], 0, FOUNDRY_COOLING_RACK_POS[2] + 2.4],
          rotationY: 0,
          carriedLoad: {
            loadType: 'ingot_pallet',
            itemIds: [ingotA.id, ingotB.id],
            label: 'Returned ingot pallet',
            totalWeightKg: 35,
            dimensionsCm: [120, 60, 100],
            ingotStream: 'aluminum',
            ingotCount: 2,
          },
        },
      });

      expect(useGameStore.getState().depositCarriedLoadFromForklift()).toBe(true);
      const returned = useGameStore
        .getState()
        .items.filter((item) => item.zone === 'foundry_ingot_pallet')
        .sort((a, b) => a.id.localeCompare(b.id));

      expect(returned[0].position).toEqual([
        FOUNDRY_COOLING_RACK_POS[0] - 0.32,
        0.24,
        FOUNDRY_COOLING_RACK_POS[2] - 0.16,
      ]);
      expect(returned[1].position).toEqual([
        FOUNDRY_COOLING_RACK_POS[0],
        0.24,
        FOUNDRY_COOLING_RACK_POS[2] - 0.16,
      ]);
    });

    it('picks up an ingot pallet from Foundry Cooling Rack and deposits it onto Platform Scale', () => {
      const ingotA = makeYardItem({
        id: 'ing_fk_1',
        grade: 'aluminum_ingot',
        weightKg: 18,
        zone: 'foundry_ingot_pallet',
        position: [...FOUNDRY_COOLING_RACK_POS],
        ingotMeta: {
          batchId: 'B4-1',
          stream: 'aluminum',
          totalBatchFeedstockKg: 38,
          ingotWeightKg: 18,
          ingotIndex: 1,
          ingotCount: 2,
          purityPct: 97.2,
          qualityGrade: 'Industrial Grade A',
          recoveryYieldPct: 93,
          sourceMaterialLabel: 'AL. BALE',
          productionCostPaid: 11.36,
          producedDay: 4,
          contaminationRate: 0,
        },
      });
      const ingotB = makeYardItem({
        id: 'ing_fk_2',
        grade: 'aluminum_ingot',
        weightKg: 17.5,
        zone: 'foundry_ingot_pallet',
        position: [FOUNDRY_COOLING_RACK_POS[0] + 0.35, 0.24, FOUNDRY_COOLING_RACK_POS[2]],
        ingotMeta: {
          batchId: 'B4-1',
          stream: 'aluminum',
          totalBatchFeedstockKg: 38,
          ingotWeightKg: 17.5,
          ingotIndex: 2,
          ingotCount: 2,
          purityPct: 97.2,
          qualityGrade: 'Industrial Grade A',
          recoveryYieldPct: 93,
          sourceMaterialLabel: 'AL. BALE',
          productionCostPaid: 11.36,
          producedDay: 4,
          contaminationRate: 0,
        },
      });

      // Position forklift so fork tips (-sin(yaw)*2.4, -cos(yaw)*2.4) align with FOUNDRY_COOLING_RACK_POS
      useGameStore.setState({
        items: [ingotA, ingotB],
        forklift: {
          ...createInitialForkliftState(),
          isMounted: true,
          engineRunning: true,
          parkingBrake: false,
          position: [FOUNDRY_COOLING_RACK_POS[0], 0, FOUNDRY_COOLING_RACK_POS[2] + 2.4],
          rotationY: 0,
          forkHeight: 0.14,
        },
      });

      expect(useGameStore.getState().pickUpNearbyLoadWithForklift()).toBe(true);
      const carried = useGameStore.getState().forklift.carriedLoad;
      expect(carried?.loadType).toBe('ingot_pallet');
      expect(carried?.itemIds).toEqual(['ing_fk_1', 'ing_fk_2']);

      // Drive/position forks over Scale Deck and deposit
      useGameStore.setState({
        forklift: {
          ...useGameStore.getState().forklift,
          position: [SCALE_ZONE.center[0], 0, SCALE_ZONE.center[2] + 2.4],
          rotationY: 0,
        },
      });
      expect(useGameStore.getState().depositCarriedLoadFromForklift()).toBe(true);
      const scaled = useGameStore.getState().items.filter((i) => i.zone === 'scale');
      expect(scaled).toHaveLength(2);
    });

    it('keeps finished ingot pallets on the forks when positioned over the charge pad', () => {
      const ingot = makeYardItem({
        id: 'finished-ingot',
        grade: 'aluminum_ingot',
        weightKg: 18,
        zone: 'forklift_forks',
      });
      useGameStore.setState({
        items: [ingot],
        forklift: {
          ...createInitialForkliftState(),
          position: [
            FOUNDRY_CHARGE_PAD_POS[0],
            0,
            FOUNDRY_CHARGE_PAD_POS[2] + 2.4,
          ],
          rotationY: 0,
          forkHeight: 0.14,
          carriedLoad: {
            loadType: 'ingot_pallet',
            itemIds: ['finished-ingot'],
            label: 'Finished Aluminum Ingot',
            totalWeightKg: 18,
            dimensionsCm: [120, 48, 100],
            ingotStream: 'aluminum',
            ingotCount: 1,
          },
        },
      });

      expect(useGameStore.getState().depositCarriedLoadFromForklift()).toBe(false);
      const after = useGameStore.getState();
      expect(after.forklift.carriedLoad?.itemIds).toEqual(['finished-ingot']);
      expect(after.items[0].zone).toBe('forklift_forks');
    });

    it('loads feedstock container staged by forklift onto Foundry Charge Pad directly into crucible', () => {
      const stagedCan = makeYardItem({
        id: 'pad_al_1',
        grade: 'aluminum_can',
        weightKg: 14,
        zone: 'foundry_charge',
        position: [...FOUNDRY_CHARGE_PAD_POS],
      });
      useGameStore.setState({ items: [stagedCan] });
      expect(useGameStore.getState().loadChargePadContainerIntoFoundry()).toBe(true);
      expect(useGameStore.getState().items).toHaveLength(0);
      expect(useGameStore.getState().foundry.stream).toBe('aluminum');
      expect(useGameStore.getState().foundry.loadedItems[0].itemId).toBe('pad_al_1');
    });
  });

  describe('7. Save Schema v8 Persistence & v7 -> v8 Migration', () => {
    it('migrates v7 saves into v8 with default foundry state and new metal grade multipliers', () => {
      const v7Data: SaveDataV7 = {
        cash: 2450,
        reputation: 70,
        xp: 550,
        dayNumber: 6,
        totalKgSold: 1850,
        totalSalesCount: 19,
        playerPosition: [2, 0, -1],
        playerYaw: 0.4,
        playerPitch: 0,
        cameraMode: 'fps',
        equippedTool: 'hands',
        heldItemId: null,
        marketMultipliers: {
          aluminum_can: 1.0,
          aluminum_sheet: 1.0,
          aluminum_bale: 1.0,
          copper_pipe: 1.0,
          ferrous_steel: 1.0,
          brass_valve: 1.0,
          insulated_copper_wire: 1.0,
          bare_bright_copper: 1.0,
          insulation_waste: 1.0,
          auto_battery: 1.0,
          catalytic_converter: 1.0,
          engine_block: 1.0,
          transmission_unit: 1.0,
          alternator_starter: 1.0,
          wheel_tire: 1.0,
          crushed_vehicle_shell: 1.0,
          shred_residue: 1.0,
        } as unknown as SaveDataV7['marketMultipliers'],
        items: [],
        activeCustomer: null,
        purchaseHistory: [],
        wireStripper: createInitialWireStripperState(),
        hydraulicBaler: createInitialHydraulicBalerState(),
        activeVehicle: null,
        dismantlingJob: null,
        stagedShells: [],
        vehicleHistory: [],
        vehicleCrusher: createInitialVehicleCrusherState(),
        forklift: createInitialForkliftState(),
        settings: {
          soundEnabled: true,
          hapticsEnabled: true,
          lookSensitivity: 1,
          fpsCap: 60,
        },
      };

      const rawV7 = {
        schemaVersion: 7,
        savedAtIso: new Date().toISOString(),
        checksum: computeSaveChecksum(v7Data),
        data: v7Data,
      };
      const migrated = validateSavePayload(rawV7);
      expect(migrated).not.toBeNull();
      expect(migrated!.schemaVersion).toBe(SAVE_SCHEMA_VERSION);
      expect(migrated!.data.foundry.conditionPct).toBe(100);
      expect(migrated!.data.marketMultipliers.copper_ingot).toBe(1);
      expect(migrated!.data.marketMultipliers.aluminum_ingot).toBe(1);
      expect(migrated!.data.marketMultipliers.foundry_slag).toBe(1);

      const directV8 = migrateV7ToV8(v7Data);
      expect(directV8.foundry.cyclePhase).toBe('idle');
    });

    it('preserves mid-batch foundry state & ingot metadata across v8 save checksum round-trip', () => {
      const s = useGameStore.getState();
      const customFoundry = {
        ...createInitialFoundryState(),
        stream: 'copper' as const,
        hatchOpen: false,
        doorLocked: true,
        powerOn: true,
        cyclePhase: 'heating' as const,
        temperatureC: 940,
        loadedItems: [
          {
            itemId: 'cu_mid',
            grade: 'bare_bright_copper' as const,
            weightKg: 22,
            contaminationRate: 0,
            contaminationType: 'none' as const,
            label: MATERIAL_REGISTRY.bare_bright_copper.name,
          },
        ],
      };

      const payload = createSavePayload({
        cash: s.cash,
        reputation: s.reputation,
        xp: s.xp,
        dayNumber: s.dayNumber,
        totalKgSold: s.totalKgSold,
        totalSalesCount: s.totalSalesCount,
        playerPosition: s.playerPosition,
        playerYaw: s.playerYaw,
        playerPitch: s.playerPitch,
        cameraMode: s.cameraMode,
        equippedTool: s.equippedTool,
        heldItemId: s.heldItemId,
        marketMultipliers: s.marketMultipliers,
        items: s.items,
        activeCustomer: s.activeCustomer,
        purchaseHistory: s.purchaseHistory,
        wireStripper: s.wireStripper,
        hydraulicBaler: s.hydraulicBaler,
        activeVehicle: s.activeVehicle,
        dismantlingJob: s.dismantlingJob,
        stagedShells: s.stagedShells,
        vehicleHistory: s.vehicleHistory,
        vehicleCrusher: s.vehicleCrusher,
        forklift: s.forklift,
        foundry: customFoundry,
        upgrades: s.upgrades,
        contracts: s.contracts,
        shiftTimeRemainingSec: s.shiftTimeRemainingSec,
        dailyStats: s.dailyStats,
        marketForecast: s.marketForecast,
        shiftGuideDismissed: s.shiftGuideDismissed,
        settings: s.settings,
      });

      expect(payload.schemaVersion).toBe(SAVE_SCHEMA_VERSION);
      const valid = validateSavePayload(payload);
      expect(valid).not.toBeNull();
      expect(valid!.data.foundry.stream).toBe('copper');
      expect(valid!.data.foundry.temperatureC).toBe(940);
      expect(valid!.data.foundry.loadedItems[0].itemId).toBe('cu_mid');
    });
  });
});
