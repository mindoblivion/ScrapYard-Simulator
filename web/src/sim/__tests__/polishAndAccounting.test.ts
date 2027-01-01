import { beforeEach, describe, expect, it, vi } from 'vitest';
import { inputState } from '../../input/inputState';
import { isSameInteractTarget } from '../../scene/interactPick';
import {
  computeForkTipsPosition,
  createInitialForkliftState,
  estimateForkliftLoadScaleValue,
  FORKLIFT_CONFIG,
  getForkliftLoadProfitSignals,
  getForkliftYardDispatchSummary,
} from '../forklift';
import type { ScrapItemState } from '../saveSystem';
import {
  MAX_QUEUED_TOASTS,
  advanceToastQueue,
  enqueueToastState,
  findContractOpportunityForGrade,
  getHotMarketGrades,
  getMarketTrendBadge,
  pickPriorityContract,
} from '../simulatorSystems';
import { translate } from '../../i18n/strings';
import { readSaveSlotSummary } from '../saveSystem';
import { SCALE_ZONE, useGameStore } from '../store';
import { DISMANTLING_BAY_POS, generateIncomingVehicle } from '../vehicles';
import {
  applyShiftStars,
  createInitialYardRank,
  normalizeYardRank,
} from '../yardRank';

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
    expect(store.purchaseUpgrade('stripper_motor')).toBe(true);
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
      Math.round(
        (after.dailyStats.grossSales -
          after.dailyStats.operatingExpenses -
          after.dailyStats.capitalInvestments) *
          100
      ) / 100;

    expect(after.dailyStats.operatingExpenses).toBeGreaterThan(0);
    expect(after.dailyStats.capitalInvestments).toBe(180);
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
    const previousStorage = (globalThis as { localStorage?: Storage }).localStorage;
    const resetStorage = new Map<string, string>();
    (globalThis as { localStorage?: unknown }).localStorage = {
      getItem: (key: string) => resetStorage.get(key) ?? null,
      setItem: (key: string, value: string) => { resetStorage.set(key, value); },
      removeItem: (key: string) => { resetStorage.delete(key); },
    };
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
      if (previousStorage === undefined) {
        delete (globalThis as { localStorage?: unknown }).localStorage;
      } else {
        (globalThis as { localStorage?: unknown }).localStorage = previousStorage;
      }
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

  it('produces accurate HOT, LOW, and normal market trend badges for appraisals', () => {
    const mults = {
      ...useGameStore.getState().marketMultipliers,
      copper_pipe: 1.22,
      ferrous_steel: 0.84,
      aluminum_can: 1.05,
    };
    expect(getMarketTrendBadge('copper_pipe', mults)).toEqual({
      status: 'hot',
      deltaPct: 22,
      label: 'HOT +22%',
    });
    expect(getMarketTrendBadge('ferrous_steel', mults)).toEqual({
      status: 'low',
      deltaPct: -16,
      label: 'LOW -16%',
    });
    expect(getMarketTrendBadge('aluminum_can', mults)).toEqual({
      status: 'normal',
      deltaPct: 5,
      label: null,
    });
  });

  it('estimates carried forklift scale value and summarizes ready yard loads', () => {
    const mults = {
      ...useGameStore.getState().marketMultipliers,
      copper_ingot: 1.2,
    };
    const ingot1: ScrapItemState = {
      ...makeTestScrap('ing_1', 'copper_ingot', 25),
      zone: 'forklift_forks',
      ingotMeta: { stream: 'copper', purityPct: 99.1, qualityGrade: 'Grade A Refined' } as never,
    };
    const baleStored: ScrapItemState = {
      ...makeTestScrap('bal_1', 'aluminum_bale', 140),
      zone: 'bale_storage',
    };
    const cubeReady: ScrapItemState = {
      ...makeTestScrap('cub_1', 'crushed_vehicle_shell', 650),
      zone: 'yard',
    };

    const loadVal = estimateForkliftLoadScaleValue(
      {
        loadType: 'ingot_pallet',
        itemIds: ['ing_1'],
        label: '1 Copper Ingot',
        totalWeightKg: 25,
        dimensionsCm: [80, 40, 60],
      },
      [ingot1, baleStored, cubeReady],
      mults
    );
    expect(loadVal).toBeGreaterThan(300);

    const notices = getForkliftYardDispatchSummary({
      items: [baleStored, cubeReady],
      foundry: {
        cyclePhase: 'ingots_ready',
        activeBatchOutput: { ingotCount: 2, stream: 'copper' },
      },
      hydraulicBaler: { uncollectedBale: null },
      vehicleCrusher: { uncollectedOutput: null },
    });
    expect(notices.map((n) => n.key)).toEqual(['foundry_ingots', 'bale_pallet', 'cubes']);
  });

  it('picks priority active mill contract and localizes HUD and EOD keys cleanly', () => {
    const picked = pickPriorityContract([
      {
        id: 'done',
        buyerName: 'Mill A',
        title: 'Done',
        targetGrade: 'ferrous_steel',
        targetKg: 100,
        deliveredKg: 100,
        bonusPct: 20,
        repReward: 4,
        daysLeft: 1,
        completed: true,
      },
      {
        id: 'idle_urgent',
        buyerName: 'Mill B',
        title: 'Urgent Copper',
        targetGrade: 'copper_ingot',
        targetKg: 50,
        deliveredKg: 0,
        bonusPct: 25,
        repReward: 6,
        daysLeft: 1,
        completed: false,
      },
      {
        id: 'in_progress',
        buyerName: 'Mill C',
        title: 'Aluminum Order',
        targetGrade: 'aluminum_bale',
        targetKg: 80,
        deliveredKg: 40,
        bonusPct: 20,
        repReward: 5,
        daysLeft: 2,
        completed: false,
      },
    ]);
    expect(picked?.id).toBe('in_progress');
    expect(translate('es', 'hud.endShift')).toBe('FIN TURNO');
    expect(translate('es', 'eod.title', { day: 3 })).toBe('INFORME DEL DÍA 3');
    expect(translate('es', 'ledger.tab.orders', { count: 2 })).toBe('Pedidos (2)');
    expect(translate('es', 'forklift.title')).toBe('MONTACARGAS DIÉSEL YARDHAND 16');
    expect(translate('es', 'career.title')).toBe('ESCALA PROFESIONAL');
    expect(translate('es', 'objectives.badge')).toBe('CAMPAÑA');
  });

  it('computes forklift carried-load hot-surge and mill contract signals', () => {
    const mults = {
      ...useGameStore.getState().marketMultipliers,
      aluminum_bale: 1.24,
    };
    const bale: ScrapItemState = {
      ...makeTestScrap('bal_hot', 'aluminum_bale', 150),
      zone: 'forklift_forks',
    };
    const signals = getForkliftLoadProfitSignals(
      {
        loadType: 'pallet_bales',
        itemIds: ['bal_hot'],
        label: '1 Aluminum Bale',
        totalWeightKg: 150,
        dimensionsCm: [100, 80, 90],
      },
      [bale],
      mults,
      [
        {
          id: 'c_bale',
          buyerName: 'Mill Al',
          title: 'Mill Aluminum Run',
          targetGrade: 'aluminum_bale',
          targetKg: 200,
          deliveredKg: 40,
          bonusPct: 25,
          repReward: 6,
          daysLeft: 2,
          completed: false,
        },
      ]
    );
    expect(signals.scaleValue).toBeGreaterThan(200);
    expect(signals.hotLabel).toBe('HOT +24%');
    expect(signals.matchingContract).toEqual({
      title: 'Mill Aluminum Run',
      bonusPct: 25,
    });

    const taggedDispatch = getForkliftYardDispatchSummary({
      items: [{ ...bale, zone: 'bale_storage' }],
      marketMultipliers: mults,
      contracts: [
        {
          id: 'c_bale',
          buyerName: 'Mill Al',
          title: 'Mill Aluminum Run',
          targetGrade: 'aluminum_bale',
          targetKg: 200,
          deliveredKg: 40,
          bonusPct: 25,
          repReward: 6,
          daysLeft: 2,
          completed: false,
        },
      ],
    });
    expect(taggedDispatch[0].urgentTag).toBe('Order +25%');
  });

  it('matches direct and processed mill contract opportunities and localizes customer/help strings', () => {
    const contracts = [
      {
        id: 'ctr_done',
        buyerName: 'Done Mill',
        title: 'Already Done',
        targetGrade: 'bare_bright_copper' as const,
        targetKg: 10,
        deliveredKg: 10,
        bonusPct: 40,
        repReward: 10,
        daysLeft: 2,
        completed: true,
      },
      {
        id: 'ctr_ingot',
        buyerName: 'Smelter Co.',
        title: 'Copper Ingot Order',
        targetGrade: 'copper_ingot' as const,
        targetKg: 15,
        deliveredKg: 0,
        bonusPct: 34,
        repReward: 14,
        daysLeft: 3,
        completed: false,
      },
      {
        id: 'ctr_steel',
        buyerName: 'Midwest Steel',
        title: 'Steel Mill Run',
        targetGrade: 'ferrous_steel' as const,
        targetKg: 200,
        deliveredKg: 40,
        bonusPct: 22,
        repReward: 8,
        daysLeft: 2,
        completed: false,
      },
    ];

    expect(findContractOpportunityForGrade('copper_ingot', contracts)).toEqual({
      contract: contracts[1],
      viaProcessing: false,
    });
    expect(findContractOpportunityForGrade('copper_pipe', contracts)).toEqual({
      contract: contracts[1],
      viaProcessing: true,
    });
    expect(findContractOpportunityForGrade('crushed_vehicle_shell', contracts)).toEqual({
      contract: contracts[2],
      viaProcessing: true,
    });
    expect(findContractOpportunityForGrade('brass_valve', contracts)).toBeNull();

    expect(translate('es', 'cust.askingPrice')).toBe('PRECIO PEDIDO');
    expect(translate('es', 'cust.offerBtn', { amount: '45.00' })).toBe('Ofrecer $45.00');
    expect(translate('es', 'help.title')).toBe('CONTROLES Y AYUDA');
    expect(translate('es', 'order.processBadge', { bonus: 34 })).toBe('Refinar -> Pedido +34%');
  });

  it('celebrates hot-demand scale sales with reward toast kind', () => {
    const hotCu = {
      ...makeTestScrap('cu_hot', 'bare_bright_copper', 12),
      zone: 'scale' as const,
    };
    useGameStore.setState((s) => ({
      items: [hotCu],
      contracts: [],
      marketMultipliers: { ...s.marketMultipliers, bare_bright_copper: 1.28 },
      toastMessage: null,
      toastQueue: [],
    }));

    useGameStore.getState().sellScaleLoad();
    const after = useGameStore.getState();
    expect(after.toastKind).toBe('reward');
    expect(after.toastMessage).toContain('HOT DEMAND');
  });

  it('localizes machine stations, vehicles, deal margin, and links EOD forecasts to active mill contracts', () => {
    // Machine & vehicle Spanish translations
    expect(translate('es', 'strip.title')).toBe('PELACABLES DE BANCO M-200');
    expect(translate('es', 'baler.title')).toBe('PRENSA EMPACADORA HB-40');
    expect(translate('es', 'crusher.title')).toBe('PRENSA DE CARROCERÍAS SC-120');
    expect(translate('es', 'foundry.title')).toBe('HORNO DE FUNDICIÓN Y COLADA F-900');
    expect(translate('es', 'veh.shellTitle')).toBe('CARROCERÍA RESTANTE');
    expect(translate('es', 'mach.serviceSeals', { cost: 25 })).toBe('Servicio sellos ($25)');
    expect(translate('es', 'cust.estMargin')).toBe('MARGEN EST. CON OFERTA');
    expect(translate('es', 'eod.contractOverlap', { bonus: 30 })).toBe('Pedido activo (+30%)');

    // EOD forecast linkage checks both direct contract match and processed feedstock match
    const contracts = [
      {
        id: 'ctr_cu_ingot',
        buyerName: 'Phoenix Mill',
        title: 'Refined Copper Ingots',
        targetGrade: 'copper_ingot' as const,
        targetKg: 20,
        deliveredKg: 0,
        bonusPct: 30,
        repReward: 10,
        daysLeft: 2,
        completed: false,
      },
    ];
    expect(findContractOpportunityForGrade('bare_bright_copper', contracts)).toEqual({
      contract: contracts[0],
      viaProcessing: true,
    });
    expect(findContractOpportunityForGrade('copper_ingot', contracts)).toEqual({
      contract: contracts[0],
      viaProcessing: false,
    });
  });

  it('tracks profitable shift streak, best-shift record, save-slot summary, and Priority List 9 translations', async () => {
    // Unit-level streak & record tracking
    let rank = createInitialYardRank();
    const s1 = applyShiftStars(rank, 2, 185.5);
    expect(s1.isNewBestProfit).toBe(true);
    expect(s1.state.profitableStreak).toBe(1);
    expect(s1.state.bestShiftProfit).toBe(185.5);

    const s2 = applyShiftStars(s1.state, 3, 120);
    expect(s2.isNewBestProfit).toBe(false);
    expect(s2.state.profitableStreak).toBe(2);
    expect(s2.state.bestShiftProfit).toBe(185.5);

    const s3 = applyShiftStars(s2.state, 0, -40);
    expect(s3.isNewBestProfit).toBe(false);
    expect(s3.state.profitableStreak).toBe(0);
    expect(s3.state.bestShiftProfit).toBe(185.5);

    const norm = normalizeYardRank({
      totalStars: 5,
      claimed: ['backlot'],
      lastShiftStars: 2,
      bestShiftStars: 3,
      profitableStreak: 4,
      bestShiftProfit: 412.75,
    });
    expect(norm.profitableStreak).toBe(4);
    expect(norm.bestShiftProfit).toBe(412.75);

    // Live store endCurrentShift + save slot summary round-trip
    useGameStore.setState((st) => ({
      dailyStats: { ...st.dailyStats, grossSales: 620, operatingExpenses: 40 },
    }));
    useGameStore.getState().endCurrentShift();
    const eod = useGameStore.getState().endOfDaySummary!;
    expect(eod.isNewBestProfit).toBe(true);
    expect(eod.profitableStreak).toBe(1);
    expect(eod.bestShiftProfit).toBeGreaterThan(500);

    const storeMap = new Map<string, string>();
    vi.stubGlobal('localStorage', {
      getItem: (k: string) => storeMap.get(k) ?? null,
      setItem: (k: string, v: string) => {
        storeMap.set(k, v);
      },
      removeItem: (k: string) => {
        storeMap.delete(k);
      },
      clear: () => storeMap.clear(),
    });
    try {
      useGameStore.setState({ initialized: true });
      await useGameStore.getState().persistNow();
      const slotMeta = await readSaveSlotSummary(useGameStore.getState().saveSlot);
      expect(slotMeta.exists).toBe(true);
      expect(slotMeta.profitableStreak).toBe(1);
      expect(slotMeta.bestShiftProfit).toBe(eod.bestShiftProfit);
    } finally {
      vi.unstubAllGlobals();
    }

    // Priority List 9 Spanish translations
    expect(translate('es', 'pass.title')).toBe('PASE DE DUEÑO');
    expect(translate('es', 'eod.profitStreak', { count: 3 })).toBe('RACHA RENTABLE: 3');
    expect(translate('es', 'eod.newRecord')).toBe('NUEVO RÉCORD');
    expect(translate('es', 'ledger.filterPriority', { count: 4 })).toBe('Alza y Pedidos (4)');
    expect(translate('es', 'title.slotStreak', { streak: 3, best: '$450' })).toBe(
      'Racha 3d · Récord $450'
    );
    expect(translate('es', 'foundry.guide1')).toContain('No mezcles metales');
    expect(translate('es', 'baler.ackInterlock')).toBe('CONFIRMAR BLOQUEO');
    expect(translate('es', 'crusher.guide1')).toContain('chasis');
    expect(translate('es', 'veh.drainOil', { liters: 5, fee: 8, credit: 14 })).toContain('5L');
  });
});

