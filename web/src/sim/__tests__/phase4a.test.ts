import { beforeEach, describe, expect, it } from 'vitest';
import {
  FORKLIFT_CONFIG,
  FORKLIFT_PARK_POS,
  computeForkTipsPosition,
  computeForkliftCarriedLoadPosition,
  computeForkliftStability,
  createInitialForkliftState,
  scanForkliftPickupCandidates,
  updateForkliftKinematics,
  type ForkliftState,
} from '../forklift';
import {
  BALE_STORAGE_POS,
  createInitialHydraulicBalerState,
} from '../hydraulicBaler';
import {
  SCALE_ZONE,
  YARD_BOUNDS,
  useGameStore,
} from '../store';
import {
  SAVE_SCHEMA_VERSION,
  createSavePayload,
  migrateV6ToV7,
  validateSavePayload,
  type SaveDataV6,
  type ScrapItemState,
} from '../saveSystem';
import { createInitialWireStripperState } from '../wireStripper';
import { createInitialVehicleCrusherState } from '../vehicleCrusher';

describe('Phase 4A: Industrial Forklift Logistics & Kinematics', () => {
  beforeEach(() => {
    useGameStore.setState({
      cash: 1500,
      reputation: 60,
      xp: 400,
      dayNumber: 3,
      playerPosition: [-1.5, 0, 1.2],
      playerYaw: 0,
      cameraMode: 'fps',
      items: [],
      forklift: createInitialForkliftState(),
    });
  });

  describe('1. Initial State & Configuration', () => {
    it('initializes forklift with correct park position, fuel and capacity', () => {
      const fl = createInitialForkliftState();
      expect(fl.isMounted).toBe(false);
      expect(fl.position).toEqual(FORKLIFT_PARK_POS);
      expect(fl.fuelLiters).toBe(38.5);
      expect(fl.ratedCapacityKg).toBe(1600);
      expect(fl.engineRunning).toBe(false);
      expect(fl.parkingBrake).toBe(true);
      expect(fl.forkHeight).toBe(0.08);
      expect(fl.mastTilt).toBe(0.04);
      expect(fl.carriedLoad).toBeNull();
      expect(fl.stabilityScorePct).toBe(100);
      expect(fl.isTippedWarning).toBe(false);
    });

    it('computes carried cargo position from the rendered carriage transform', () => {
      const pos: [number, number, number] = [0, 0, 0];
      const cargo = computeForkliftCarriedLoadPosition(pos, 0, 0.12, 0);
      expect(cargo[0]).toBe(0);
      expect(cargo[1]).toBeCloseTo(0.71, 2);
      expect(cargo[2]).toBeCloseTo(-1.68, 2);

      const tiltedCargo = computeForkliftCarriedLoadPosition(pos, 0, 0.12, 0.18);
      expect(tiltedCargo[1]).toBeGreaterThan(cargo[1]);
      expect(tiltedCargo[2]).toBeGreaterThan(cargo[2]);
    });

    it('computes forward fork tips position accurately based on heading, height and tilt', () => {
      const pos: [number, number, number] = [0, 0, 0];
      const yaw = 0;
      const tips = computeForkTipsPosition(pos, yaw, 0.12, 0);

      expect(tips[0]).toBeCloseTo(0, 1);
      expect(tips[1]).toBe(0.12);
      expect(tips[2]).toBeCloseTo(-2.4, 1);

      const tiltedTips = computeForkTipsPosition(pos, yaw, 0.12, 0.18);
      expect(tiltedTips[1]).toBe(tips[1]);
      expect(tiltedTips[2]).toBeGreaterThan(tips[2]);
    });
  });

  describe('2. Mounting, Dismounting & Safety Interlocks', () => {
    it('fails to mount if player is too far from forklift cabin', () => {
      useGameStore.setState({
        playerPosition: [12, 0, 12],
      });

      const mounted = useGameStore.getState().mountForklift();
      expect(mounted).toBe(false);
      expect(useGameStore.getState().forklift.isMounted).toBe(false);
    });

    it('successfully mounts when player is near operator cabin', () => {
      useGameStore.setState({
        playerPosition: [FORKLIFT_PARK_POS[0] + 1.0, 0, FORKLIFT_PARK_POS[2]],
      });

      const mounted = useGameStore.getState().mountForklift();
      expect(mounted).toBe(true);
      expect(useGameStore.getState().forklift.isMounted).toBe(true);
    });

    it('fails to dismount while forklift is traveling at speed', () => {
      useGameStore.setState({
        playerPosition: [FORKLIFT_PARK_POS[0] + 1.0, 0, FORKLIFT_PARK_POS[2]],
        forklift: {
          ...createInitialForkliftState(),
          isMounted: true,
          speed: 2.5,
        },
      });

      const dismounted = useGameStore.getState().dismountForklift();
      expect(dismounted).toBe(false);
      expect(useGameStore.getState().forklift.isMounted).toBe(true);
    });

    it('dismounts safely when stopped and places worker next to vehicle', () => {
      useGameStore.setState({
        forklift: {
          ...createInitialForkliftState(),
          isMounted: true,
          position: [2.0, 0, 3.0],
          rotationY: 0,
          speed: 0,
        },
      });

      const dismounted = useGameStore.getState().dismountForklift();
      expect(dismounted).toBe(true);
      const state = useGameStore.getState();
      expect(state.forklift.isMounted).toBe(false);
      expect(state.forklift.parkingBrake).toBe(true);
      expect(state.playerPosition[0]).toBeLessThan(2.0);
    });
  });

  describe('3. Engine Ignition, Parking Brake & Refueling', () => {
    it('fails to start engine if diesel fuel is empty', () => {
      useGameStore.setState({
        forklift: {
          ...createInitialForkliftState(),
          fuelLiters: 0,
        },
      });

      const started = useGameStore.getState().toggleForkliftEngine();
      expect(started).toBe(false);
      expect(useGameStore.getState().forklift.engineRunning).toBe(false);
    });

    it('starts engine, releases parking brake, and burns fuel when running', () => {
      useGameStore.setState({
        forklift: {
          ...createInitialForkliftState(),
          isMounted: true,
          fuelLiters: 20.0,
        },
      });

      const started = useGameStore.getState().toggleForkliftEngine();
      expect(started).toBe(true);
      expect(useGameStore.getState().forklift.engineRunning).toBe(true);
      expect(useGameStore.getState().forklift.parkingBrake).toBe(false);

      for (let i = 0; i < 50; i++) {
        useGameStore.getState().tickForkliftDrive(0.1, {
          throttle: 1.0,
          steer: 0,
          brake: false,
          forkRaise: false,
          forkLower: false,
          tiltFwd: false,
          tiltBack: false,
        });
      }

      const fl = useGameStore.getState().forklift;
      expect(fl.speed).toBeGreaterThan(0);
      expect(fl.fuelLiters).toBeLessThan(20.0);
    });

    it('refuels forklift and deducts cash from player', () => {
      useGameStore.setState({
        cash: 200,
        forklift: {
          ...createInitialForkliftState(),
          fuelLiters: 20.0,
        },
      });

      const refueled = useGameStore.getState().refuelForklift();
      expect(refueled).toBe(true);
      const state = useGameStore.getState();
      expect(state.forklift.fuelLiters).toBe(FORKLIFT_CONFIG.fuelCapacityLiters);
      expect(state.cash).toBeLessThan(200);
    });
  });

  describe('4. Driving Kinematics, Reverse Beeper & Mast Hydraulics', () => {
    it('accelerates forward up to max speed when throttle is positive', () => {
      let fl = {
        ...createInitialForkliftState(),
        isMounted: true,
        engineRunning: true,
        parkingBrake: false,
      };

      for (let i = 0; i < 20; i++) {
        fl = updateForkliftKinematics(
          fl,
          {
            throttle: 1.0,
            steer: 0,
            brake: false,
            forkRaise: false,
            forkLower: false,
            tiltFwd: false,
            tiltBack: false,
          },
          0.1,
          YARD_BOUNDS
        );
      }

      expect(fl.speed).toBeGreaterThan(3.0);
      expect(fl.speed).toBeLessThanOrEqual(FORKLIFT_CONFIG.maxForwardSpeed);
      expect(fl.reverseBeepActive).toBe(false);
    });

    it('activates reverse beeper when moving in reverse', () => {
      let fl = {
        ...createInitialForkliftState(),
        isMounted: true,
        engineRunning: true,
        parkingBrake: false,
      };

      for (let i = 0; i < 15; i++) {
        fl = updateForkliftKinematics(
          fl,
          {
            throttle: -1.0,
            steer: 0,
            brake: false,
            forkRaise: false,
            forkLower: false,
            tiltFwd: false,
            tiltBack: false,
          },
          0.1,
          YARD_BOUNDS
        );
      }

      expect(fl.speed).toBeLessThan(-0.5);
      expect(fl.reverseBeepActive).toBe(true);
    });

    it('shuts off the reverse beeper when the engine stalls from an empty fuel tank', () => {
      const fl = updateForkliftKinematics(
        {
          ...createInitialForkliftState(),
          isMounted: true,
          engineRunning: true,
          parkingBrake: false,
          fuelLiters: 0.001,
          speed: -1,
          reverseBeepActive: true,
        },
        {
          throttle: -1,
          steer: 0,
          brake: false,
          forkRaise: false,
          forkLower: false,
          tiltFwd: false,
          tiltBack: false,
        },
        1,
        YARD_BOUNDS
      );

      expect(fl.engineRunning).toBe(false);
      expect(fl.speed).toBe(0);
      expect(fl.reverseBeepActive).toBe(false);
    });

    it('raises and lowers forks within safe mechanical limits', () => {
      let fl = {
        ...createInitialForkliftState(),
        isMounted: true,
        engineRunning: true,
        forkHeight: 0.1,
      };

      for (let i = 0; i < 30; i++) {
        fl = updateForkliftKinematics(
          fl,
          {
            throttle: 0,
            steer: 0,
            brake: false,
            forkRaise: true,
            forkLower: false,
            tiltFwd: false,
            tiltBack: false,
          },
          0.1,
          YARD_BOUNDS
        );
      }

      expect(fl.forkHeight).toBeGreaterThan(1.0);
      expect(fl.forkHeight).toBeLessThanOrEqual(FORKLIFT_CONFIG.forkMaxHeight);

      for (let i = 0; i < 40; i++) {
        fl = updateForkliftKinematics(
          fl,
          {
            throttle: 0,
            steer: 0,
            brake: false,
            forkRaise: false,
            forkLower: true,
            tiltFwd: false,
            tiltBack: false,
          },
          0.1,
          YARD_BOUNDS
        );
      }

      expect(fl.forkHeight).toBe(FORKLIFT_CONFIG.forkMinHeight);
    });

    it('tilts mast forward and backward within mechanical stops', () => {
      let fl = {
        ...createInitialForkliftState(),
        isMounted: true,
        engineRunning: true,
        mastTilt: 0,
      };

      fl = updateForkliftKinematics(
        fl,
        {
          throttle: 0,
          steer: 0,
          brake: false,
          forkRaise: false,
          forkLower: false,
          tiltFwd: false,
          tiltBack: true,
        },
        2.0,
        YARD_BOUNDS
      );

      expect(fl.mastTilt).toBe(FORKLIFT_CONFIG.mastMaxTilt);
    });
  });

  describe('5. Load Stability & Overload Warnings', () => {
    it('calculates 100% stability when unloaded and stationary', () => {
      const fl = createInitialForkliftState();
      const stability = computeForkliftStability(fl);
      expect(stability.stabilityScorePct).toBe(100);
      expect(stability.isTippedWarning).toBe(false);
    });

    it('triggers tipping warning when carrying a heavy load with mast elevated high', () => {
      const fl: ForkliftState = {
        ...createInitialForkliftState(),
        forkHeight: 2.2,
        speed: 4.0,
        steerAngle: 0.6,
        carriedLoad: {
          loadType: 'pallet_bales',
          itemIds: ['b1', 'b2', 'b3', 'b4', 'b5', 'b6'],
          label: 'Storage Pallet (6 Bales)',
          totalWeightKg: 1450,
          dimensionsCm: [180, 75, 150],
        },
      };

      const stability = computeForkliftStability(fl);
      expect(stability.stabilityScorePct).toBeLessThan(40);
      expect(stability.isTippedWarning).toBe(true);
    });
  });

  describe('6. Physical Pallet & Crushed Cube Pickup and Deposition onto Scale', () => {
    it('only offers crushed cubes from yard and crusher output zones', () => {
      const base: ScrapItemState = {
        id: 'cube-yard',
        grade: 'crushed_vehicle_shell',
        weightKg: 900,
        position: [0, 0.2, -2.4],
        rotationY: 0,
        zone: 'yard',
        owner: 'player',
        sortedBonus: false,
      };
      const stagedScaleCube: ScrapItemState = {
        ...base,
        id: 'cube-on-scale',
        zone: 'scale',
      };
      const forklift = {
        ...createInitialForkliftState(),
        position: [0, 0, 0] as [number, number, number],
        rotationY: 0,
        forkHeight: 0.12,
      };

      const candidates = scanForkliftPickupCandidates(forklift, [base, stagedScaleCube]);
      expect(candidates).toHaveLength(1);
      expect(candidates[0].items.map((item) => item.id)).toEqual(['cube-yard']);
    });

    it('selects a valid cube when a closer cube exceeds rated capacity', () => {
      const overweightCube: ScrapItemState = {
        id: 'near-overweight-cube',
        grade: 'crushed_vehicle_shell',
        weightKg: 1700,
        position: [0, 0.2, -2.4],
        rotationY: 0,
        zone: 'yard',
        owner: 'player',
        sortedBonus: false,
      };
      const validCube: ScrapItemState = {
        ...overweightCube,
        id: 'far-valid-cube',
        weightKg: 900,
        position: [0.5, 0.2, -2.4],
      };
      useGameStore.setState({
        items: [overweightCube, validCube],
        forklift: {
          ...createInitialForkliftState(),
          isMounted: true,
          position: [0, 0, 0],
          rotationY: 0,
          forkHeight: 0.12,
        },
      });

      expect(useGameStore.getState().pickUpNearbyLoadWithForklift()).toBe(true);
      expect(useGameStore.getState().forklift.carriedLoad?.itemIds).toEqual([
        'far-valid-cube',
      ]);
    });

    it('rejects a pallet above the forklift rated capacity', () => {
      const overweightPallet: ScrapItemState = {
        id: 'overweight-bale',
        grade: 'aluminum_bale',
        weightKg: 1700,
        position: [...BALE_STORAGE_POS],
        rotationY: 0,
        zone: 'bale_storage',
        owner: 'player',
        sortedBonus: true,
      };

      const forklift = {
        ...createInitialForkliftState(),
        isMounted: true,
        position: [BALE_STORAGE_POS[0] + 2.4, 0, BALE_STORAGE_POS[2]] as [number, number, number],
        rotationY: Math.PI / 2,
        forkHeight: 0.12,
      };

      const candidates = scanForkliftPickupCandidates(forklift, [overweightPallet]);
      expect(candidates).toHaveLength(1);
      expect(candidates[0].canPickUp).toBe(false);
      expect(candidates[0].rejectionReason).toContain('1600 kg');
    });

    it('detects and picks up aluminum bale pallet at storage', () => {
      const bales: ScrapItemState[] = [
        {
          id: 'bale-1',
          grade: 'aluminum_bale',
          weightKg: 180,
          position: [...BALE_STORAGE_POS],
          rotationY: 0,
          zone: 'bale_storage',
          owner: 'player',
          sortedBonus: true,
        },
        {
          id: 'bale-2',
          grade: 'aluminum_bale',
          weightKg: 180,
          position: [...BALE_STORAGE_POS],
          rotationY: 0,
          zone: 'bale_storage',
          owner: 'player',
          sortedBonus: true,
        },
      ];

      useGameStore.setState({
        items: bales,
        forklift: {
          ...createInitialForkliftState(),
          isMounted: true,
          position: [BALE_STORAGE_POS[0] + 2.4, 0, BALE_STORAGE_POS[2]],
          rotationY: Math.PI / 2,
          forkHeight: 0.12,
        },
      });

      const state = useGameStore.getState();
      const candidates = scanForkliftPickupCandidates(state.forklift, state.items);
      expect(candidates.length).toBeGreaterThan(0);
      expect(candidates[0].loadType).toBe('pallet_bales');
      expect(candidates[0].canPickUp).toBe(true);

      const pickedUp = state.pickUpNearbyLoadWithForklift();
      expect(pickedUp).toBe(true);

      const updated = useGameStore.getState();
      expect(updated.forklift.carriedLoad).not.toBeNull();
      expect(updated.forklift.carriedLoad?.totalWeightKg).toBe(360);
      expect(updated.items[0].zone).toBe('forklift_forks');
    });

    it('preserves the carried load when its item records are missing', () => {
      useGameStore.setState({
        items: [],
        forklift: {
          ...createInitialForkliftState(),
          isMounted: true,
          carriedLoad: {
            loadType: 'pallet_bales',
            itemIds: ['missing-bale'],
            label: 'Missing Bale',
            totalWeightKg: 200,
            dimensionsCm: [120, 60, 100],
          },
        },
      });

      const deposited = useGameStore.getState().depositCarriedLoadFromForklift();
      expect(deposited).toBe(false);
      expect(useGameStore.getState().forklift.carriedLoad?.itemIds).toEqual(['missing-bale']);
    });

    it('deposits carried load directly onto Platform Scale deck for weighing/selling', () => {
      const bales: ScrapItemState[] = [
        {
          id: 'bale-scale-1',
          grade: 'aluminum_bale',
          weightKg: 200,
          position: [0, 0.2, -2.5],
          rotationY: 0,
          zone: 'forklift_forks',
          owner: 'player',
          sortedBonus: true,
        },
      ];

      useGameStore.setState({
        items: bales,
        forklift: {
          ...createInitialForkliftState(),
          isMounted: true,
          // fork tips 2.4 m ahead land on the scale deck (same offset as the original layout)
          position: [SCALE_ZONE.center[0], 0, SCALE_ZONE.center[2] + 3.3],
          rotationY: 0,
          forkHeight: 0.24,
          carriedLoad: {
            loadType: 'pallet_bales',
            itemIds: ['bale-scale-1'],
            label: 'Pallet (1 Bale)',
            totalWeightKg: 200,
            dimensionsCm: [120, 60, 100],
          },
        },
      });

      const deposited = useGameStore.getState().depositCarriedLoadFromForklift();
      expect(deposited).toBe(true);

      const updated = useGameStore.getState();
      expect(updated.forklift.carriedLoad).toBeNull();
      const item = updated.items.find((i) => i.id === 'bale-scale-1');
      expect(item?.zone).toBe('scale');
    });

    it('cannot lift unpurchased customer delivery items', () => {
      const customerItem: ScrapItemState = {
        id: 'cust-bale',
        grade: 'aluminum_bale',
        weightKg: 150,
        position: [-6.4, 0, 7.8],
        rotationY: 0,
        zone: 'yard',
        owner: 'customer_offer',
        sortedBonus: false,
      };

      useGameStore.setState({
        items: [customerItem],
        forklift: {
          ...createInitialForkliftState(),
          isMounted: true,
          position: [-6.4, 0, 5.8],
          rotationY: Math.PI,
          forkHeight: 0.12,
        },
      });

      const pickedUp = useGameStore.getState().pickUpNearbyLoadWithForklift();
      expect(pickedUp).toBe(false);
      expect(useGameStore.getState().forklift.carriedLoad).toBeNull();
    });
  });

  describe('7. Camera Cycling & Service Maintenance', () => {
    it('cycles forklift camera modes through fps, tps, forks and overview', () => {
      useGameStore.setState({ cameraMode: 'fps' });
      useGameStore.getState().cycleForkliftCamera();
      expect(useGameStore.getState().cameraMode).toBe('tps');

      useGameStore.getState().cycleForkliftCamera();
      expect(useGameStore.getState().cameraMode).toBe('forks');

      useGameStore.getState().cycleForkliftCamera();
      expect(useGameStore.getState().cameraMode).toBe('overview');

      useGameStore.getState().cycleForkliftCamera();
      expect(useGameStore.getState().cameraMode).toBe('fps');
    });

    it('services forklift to restore 100% condition for $65', () => {
      useGameStore.setState({
        cash: 500,
        forklift: {
          ...createInitialForkliftState(),
          conditionPct: 62,
        },
      });

      const serviced = useGameStore.getState().serviceForklift();
      expect(serviced).toBe(true);
      const state = useGameStore.getState();
      expect(state.forklift.conditionPct).toBe(100);
      expect(state.cash).toBe(500 - FORKLIFT_CONFIG.serviceCostBase);
    });
  });

  describe('8. Save Schema v6 -> v7 Migration & Integrity', () => {
    it('losslessly migrates a v6 save payload into v7 format with default forklift state', () => {
      const oldV6Data: SaveDataV6 = {
        cash: 3200,
        reputation: 75,
        xp: 900,
        dayNumber: 5,
        totalKgSold: 6500,
        totalSalesCount: 22,
        playerPosition: [1, 0, 2],
        playerYaw: 0.5,
        playerPitch: -0.1,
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
          copper_ingot: 1.0,
          aluminum_ingot: 1.0,
          foundry_slag: 1.0,
          stainless_steel: 1.0,
          copper_radiator: 1.0,
        },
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
        settings: {
          soundEnabled: true,
          hapticsEnabled: true,
          lookSensitivity: 1.0,
          fpsCap: 60,
        },
      };

      const migratedV7 = migrateV6ToV7(oldV6Data);
      expect(migratedV7.cash).toBe(3200);
      expect(migratedV7.forklift).toBeDefined();
      expect(migratedV7.forklift.position).toEqual(FORKLIFT_PARK_POS);
      expect(migratedV7.forklift.ratedCapacityKg).toBe(1600);
    });

    it('generates a valid v7 save payload that passes checksum verification', () => {
      const state = useGameStore.getState();
      const payload = createSavePayload({
        cash: state.cash,
        reputation: state.reputation,
        xp: state.xp,
        dayNumber: state.dayNumber,
        totalKgSold: state.totalKgSold,
        totalSalesCount: state.totalSalesCount,
        playerPosition: state.playerPosition,
        playerYaw: state.playerYaw,
        playerPitch: state.playerPitch,
        cameraMode: state.cameraMode,
        equippedTool: state.equippedTool,
        heldItemId: state.heldItemId,
        marketMultipliers: state.marketMultipliers,
        items: state.items,
        activeCustomer: state.activeCustomer,
        purchaseHistory: state.purchaseHistory,
        wireStripper: state.wireStripper,
        hydraulicBaler: state.hydraulicBaler,
        activeVehicle: state.activeVehicle,
        dismantlingJob: state.dismantlingJob,
        stagedShells: state.stagedShells,
        vehicleHistory: state.vehicleHistory,
        vehicleCrusher: state.vehicleCrusher,
        forklift: state.forklift,
        foundry: state.foundry,
        upgrades: state.upgrades,
        contracts: state.contracts,
        shiftTimeRemainingSec: state.shiftTimeRemainingSec,
        dailyStats: state.dailyStats,
        marketForecast: state.marketForecast,
        shiftGuideDismissed: state.shiftGuideDismissed,
        settings: state.settings,
      });

      expect(payload.schemaVersion).toBe(SAVE_SCHEMA_VERSION);
      expect(payload.data.forklift).toBeDefined();
      const validated = validateSavePayload(payload);
      expect(validated).not.toBeNull();
      expect(validated?.data.cash).toBe(state.cash);
    });
  });
});
