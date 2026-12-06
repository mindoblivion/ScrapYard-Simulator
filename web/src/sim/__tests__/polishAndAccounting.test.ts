import { beforeEach, describe, expect, it, vi } from 'vitest';
import { inputState } from '../../input/inputState';
import { isSameInteractTarget } from '../../scene/interactPick';
import {
  computeForkTipsPosition,
  createInitialForkliftState,
  FORKLIFT_CONFIG,
} from '../forklift';
import type { ScrapItemState } from '../saveSystem';
import {
  MAX_QUEUED_TOASTS,
  advanceToastQueue,
  enqueueToastState,
  getHotMarketGrades,
} from '../simulatorSystems';
import { SCALE_ZONE, useGameStore } from '../store';
import { DISMANTLING_BAY_POS, generateIncomingVehicle } from '../vehicles';

function makeTestScrap(
  id: string,
  grade: ScrapItemState['grade'],
  weightKg = 140
): ScrapItemState {
  return {
    id,
    grade,
    weightKg,
    position: [0, 0.2, 0],
    rotationY: 0,
    zone: 'yard',
    sortedBonus: false,
    contaminationRate: 0,
    owner: 'player',
  };
}

describe('Priority Polish & Accounting Regressions', () => {
  beforeEach(async () => {
    await useGameStore.getState().resetNewGame();
  });

  it('tracks operating expenses and oil recycle credit accurately across machine servicing, refueling, and fluid recovery', () => {
    const startMults = useGameStore.getState().marketMultipliers;
    const vehicle = generateIncomingVehicle(2, 10, startMults, { seed: 42 });
    const ownedInBay = {
      ...vehicle,
      owner: 'player' as const,
      location: 'dismantling_bay' as const,
      position: [...DISMANTLING_BAY_POS] as [number, number, number],
      fluids: {
        ...vehicle.fluids,
        oilDrained: false,
        coolantDrained: false,
      },
    };

    const startCash = 2500;
    useGameStore.setState((s) => ({
      cash: startCash,
      forklift: {
        ...s.forklift,
        fuelLiters: 15,
        conditionPct: 72,
      },
      wireStripper: { ...s.wireStripper, conditionPct: 68 },
      hydraulicBaler: { ...s.hydraulicBaler, conditionPct: 65 },
      vehicleCrusher: { ...s.vehicleCrusher, conditionPct: 70 },
      foundry: { ...s.foundry, conditionPct: 60 },
      activeVehicle: ownedInBay,
      vehicleHistory: [
        {
          id: `vrec_${ownedInBay.id}`,
          vehicleId: ownedInBay.id,
          dayNumber: 2,
          modelName: ownedInBay.modelName,
          sellerName: ownedInBay.seller.name,
          personality: ownedInBay.seller.personality,
          overallConditionPct: ownedInBay.overallConditionPct,
          purchasePrice: 400,
          estimatedRecoveryValue: 900,
          dismantlingExpenses: 0,
          disposalExpenses: 0,
          crushingExpenses: 0,
          recoveredPartsCount: 0,
          revenueFromSoldParts: 0,
          projectedProfit: 500,
          realizedProfit: -400,
          outcome: 'purchased' as const,
          shellCompleted: false,
        },
      ],
    }));

    const store = useGameStore.getState();
    expect(store.refuelForklift()).toBe(true);
    expect(store.serviceForklift()).toBe(true);
    expect(store.serviceWireStripper()).toBe(true);
    expect(store.serviceHydraulicBaler()).toBe(true);
    expect(store.serviceVehicleCrusher()).toBe(true);
    expect(store.serviceFoundry()).toBe(true);
    expect(store.drainVehicleFluid('oil')).toBe(true);

    const after = useGameStore.getState();
    const cashNetDelta = Math.round((after.cash - startCash) * 100) / 100;
    const ledgerNetDelta =
      Math.round((after.dailyStats.grossSales - after.dailyStats.operatingExpenses) * 100) / 100;

    expect(after.dailyStats.operatingExpenses).toBeGreaterThan(0);
    expect(after.dailyStats.grossSales).toBeGreaterThan(0);
    expect(cashNetDelta).toBeCloseTo(ledgerNetDelta, 2);

    const vrec = after.vehicleHistory.find((v) => v.vehicleId === ownedInBay.id)!;
    expect(vrec.disposalExpenses).toBeGreaterThan(0);
    expect(vrec.revenueFromSoldParts).toBeGreaterThan(0);
    expect(vrec.realizedProfit).toBeCloseTo(
      vrec.revenueFromSoldParts -
        vrec.purchasePrice -
        vrec.dismantlingExpenses -
        vrec.disposalExpenses -
        (vrec.crushingExpenses ?? 0),
      2
    );
  });

  it('spreads sequentially hand-dropped items near Scale center onto distinct grid slots', () => {
    const items = [
      makeTestScrap('s_1', 'copper_pipe', 12),
      makeTestScrap('s_2', 'aluminum_sheet', 15),
      makeTestScrap('s_3', 'ferrous_steel', 18),
      makeTestScrap('s_4', 'brass_valve', 9),
    ];
    useGameStore.setState({ items });

    const dropPoint: [number, number, number] = [SCALE_ZONE.center[0], 0.24, SCALE_ZONE.center[2]];
    for (const item of items) {
      useGameStore.getState().pickupScrap(item.id);
      useGameStore.getState().placeHeldScrap(dropPoint);
    }

    const onScale = useGameStore
      .getState()
      .items.filter((i) => i.zone === 'scale');
    expect(onScale).toHaveLength(4);

    const coords = new Set(onScale.map((i) => `${i.position[0].toFixed(2)},${i.position[2].toFixed(2)}`));
    expect(coords.size).toBe(4);
  });

  it('spreads multi-item forklift pallet loads across distinct grid positions when deposited onto Platform Scale', () => {
    const bales = [
      makeTestScrap('bale_1', 'aluminum_bale', 180),
      makeTestScrap('bale_2', 'aluminum_bale', 185),
      makeTestScrap('bale_3', 'aluminum_bale', 190),
    ];

    // Position forklift so computeForkTipsPosition lands squarely on SCALE_ZONE.center
    const fl = {
      ...createInitialForkliftState(),
      isMounted: true,
      rotationY: 0,
      forkHeight: 0.2,
      mastTilt: 0,
      position: [SCALE_ZONE.center[0], 0, SCALE_ZONE.center[2] + 2.4] as [
        number,
        number,
        number,
      ],
      carriedLoad: {
        id: 'load_bales_1',
        loadType: 'pallet_bales' as const,
        label: '3 Aluminum Bales Pallet',
        totalWeightKg: 555,
        itemIds: bales.map((b) => b.id),
        loadHeightOffset: 0.45,
        tipRadiusM: 0.7,
        dimensionsCm: [120, 90, 100] as [number, number, number],
        primaryGrade: 'aluminum_bale' as const,
      },
    };

    const tips = computeForkTipsPosition(fl.position, fl.rotationY, fl.forkHeight, fl.mastTilt);
    expect(Math.abs(tips[0] - SCALE_ZONE.center[0])).toBeLessThanOrEqual(SCALE_ZONE.halfW);
    expect(Math.abs(tips[2] - SCALE_ZONE.center[2])).toBeLessThanOrEqual(SCALE_ZONE.halfD);

    useGameStore.setState({ items: bales, forklift: fl });
    const deposited = useGameStore.getState().depositCarriedLoadFromForklift();
    expect(deposited).toBe(true);

    const placed = useGameStore.getState().items.filter((i) => i.zone === 'scale');
    expect(placed).toHaveLength(3);

    const uniqueXZ = new Set(placed.map((i) => `${i.position[0].toFixed(2)},${i.position[2].toFixed(2)}`));
    expect(uniqueXZ.size).toBe(3);
  });

  it('resets latched forklift touch/pedal inputs when dismounting', () => {
    const fl = {
      ...createInitialForkliftState(),
      isMounted: true,
      speed: 0,
      fuelLiters: FORKLIFT_CONFIG.fuelCapacityLiters,
    };
    useGameStore.setState({ forklift: fl });

    inputState.moveX = 0.8;
    inputState.moveY = 1.0;
    inputState.forkRaise = true;
    inputState.forkLower = true;
    inputState.mastTiltFwd = true;
    inputState.mastTiltBack = true;
    inputState.brake = true;

    const ok = useGameStore.getState().dismountForklift();
    expect(ok).toBe(true);
    expect(inputState.moveX).toBe(0);
    expect(inputState.moveY).toBe(0);
    expect(inputState.forkRaise).toBe(false);
    expect(inputState.forkLower).toBe(false);
    expect(inputState.mastTiltFwd).toBe(false);
    expect(inputState.mastTiltBack).toBe(false);
    expect(inputState.brake).toBe(false);
  });

  it('compares InteractTarget references accurately via isSameInteractTarget', () => {
    expect(isSameInteractTarget(null, null)).toBe(true);
    expect(isSameInteractTarget(undefined, undefined)).toBe(true);
    expect(isSameInteractTarget(undefined, null)).toBe(false);
    expect(isSameInteractTarget({ kind: 'scale_sell' }, null)).toBe(false);
    expect(isSameInteractTarget({ kind: 'scale_sell' }, { kind: 'scale_sell' })).toBe(true);
    expect(
      isSameInteractTarget(
        { kind: 'scrap', itemId: 'item_1' },
        { kind: 'scrap', itemId: 'item_1' }
      )
    ).toBe(true);
    expect(
      isSameInteractTarget(
        { kind: 'scrap', itemId: 'item_1' },
        { kind: 'scrap', itemId: 'item_2' }
      )
    ).toBe(false);
    expect(
      isSameInteractTarget(
        { kind: 'vehicle_part', vehicleId: 'veh_1', componentId: 'battery' },
        { kind: 'vehicle_part', vehicleId: 'veh_1', componentId: 'radiator' }
      )
    ).toBe(false);
  });

  it('queues reward toasts FIFO without clobbering, deduplicates, and caps pending banners', () => {
    const r1 = enqueueToastState(null, [], { message: 'Sold +$120', kind: 'reward' });
    expect(r1.active.message).toBe('Sold +$120');
    expect(r1.queue).toHaveLength(0);

    // Identical reward is deduplicated
    const rDup = enqueueToastState(r1.active, r1.queue, { message: 'Sold +$120', kind: 'reward' });
    expect(rDup.queue).toHaveLength(0);

    // Rapid rewards queue behind active and cap at MAX_QUEUED_TOASTS
    let cur = r1.active;
    let q = r1.queue;
    for (let i = 1; i <= 5; i += 1) {
      const res = enqueueToastState(cur, q, { message: `Reward ${i}`, kind: 'reward' });
      cur = res.active;
      q = res.queue;
    }
    expect(q).toHaveLength(MAX_QUEUED_TOASTS);
    expect(q.map((x) => x.message)).toEqual(['Reward 3', 'Reward 4', 'Reward 5']);

    // Normal info toast replaces active immediately while preserving queued rewards
    const infoOverride = enqueueToastState(cur, q, { message: 'Hatch opened', kind: 'info' });
    expect(infoOverride.active).toEqual({ message: 'Hatch opened', kind: 'info' });
    expect(infoOverride.queue.map((x) => x.message)).toEqual(['Reward 3', 'Reward 4', 'Reward 5']);

    const adv = advanceToastQueue(infoOverride.queue);
    expect(adv.active).toEqual({ message: 'Reward 3', kind: 'reward' });
    expect(adv.queue.map((x) => x.message)).toEqual(['Reward 4', 'Reward 5']);
  });

  it('plays queued reward toasts sequentially in the live store and clears on reset', async () => {
    useGameStore.setState({ toastMessage: null, toastKind: 'info', toastQueue: [] });
    vi.useFakeTimers();
    try {
      const store = useGameStore.getState();
      store.showToast('First reward +$50', 'reward');
      store.showToast('Second reward +25 XP', 'reward');

      expect(useGameStore.getState().toastMessage).toBe('First reward +$50');
      expect(useGameStore.getState().toastKind).toBe('reward');
      expect(useGameStore.getState().toastQueue).toHaveLength(1);

      vi.advanceTimersByTime(2750);
      expect(useGameStore.getState().toastMessage).toBe('Second reward +25 XP');
      expect(useGameStore.getState().toastQueue).toHaveLength(0);

      vi.advanceTimersByTime(2750);
      expect(useGameStore.getState().toastMessage).toBeNull();

      store.showToast('Pending toast', 'reward');
      await store.resetNewGame();
      expect(useGameStore.getState().toastMessage).toBe('Started fresh Stage 1 yard');
      expect(useGameStore.getState().toastQueue).toEqual([]);
    } finally {
      vi.useRealTimers();
    }
  });

  it('identifies and sorts hot market surge grades cleanly', () => {
    const mults = {
      ...useGameStore.getState().marketMultipliers,
      copper_ingot: 1.34,
      bare_bright_copper: 1.18,
      aluminum_bale: 1.11,
      ferrous_steel: 0.85,
    };

    const hot = getHotMarketGrades(mults);
    expect(hot.map((h) => h.grade)).toEqual(['copper_ingot', 'bare_bright_copper']);
    expect(hot[0].deltaPct).toBe(34);
    expect(hot[1].deltaPct).toBe(18);
  });

  it('records shift XP earned and daily jobs count on End-of-Day report and resets shiftStartXp', () => {
    const startState = useGameStore.getState();
    const updatedJobs = startState.progression.dailyJobs.jobs.map((j, idx) =>
      idx === 0 ? { ...j, completed: true } : j
    );
    useGameStore.setState({
      xp: 175,
      shiftStartXp: 50,
      progression: {
        ...startState.progression,
        dailyJobs: {
          day: startState.dayNumber,
          jobs: updatedJobs,
        },
      },
    });

    useGameStore.getState().endCurrentShift();
    const summary = useGameStore.getState().endOfDaySummary!;
    expect(summary.xpEarnedShift).toBe(125);
    expect(summary.dailyJobsCompleted).toBe(1);
    expect(summary.dailyJobsTotal).toBe(updatedJobs.length);

    useGameStore.getState().startNextShift();
    expect(useGameStore.getState().shiftStartXp).toBe(175);
    expect(useGameStore.getState().endOfDayModalOpen).toBe(false);
  });
});
