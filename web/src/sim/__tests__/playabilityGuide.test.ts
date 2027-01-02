import { beforeEach, describe, expect, it } from 'vitest';
import {
  GUIDE_FLAGS,
  GUIDE_STEP_REWARDS,
  backfillGuideFlags,
  computeShiftChecklist,
  type GuideFlag,
} from '../simulatorSystems';
import { forkliftNextActionHint } from '../forklift';
import { CONTROL_SECTIONS, QUICK_TIPS, STATION_HELP } from '../helpContent';
import {
  guideProgressFromSave,
  guideStepsFromState,
  isGameplayBlocked,
  useGameStore,
} from '../store';
import { CUSTOMER_SPAWN_POS, CUSTOMER_WAIT_POS, PLAYER_SPAWN } from '../yardLayout';
import { createSavePayload, validateSavePayload } from '../saveSystem';

const base = {
  totalSalesCount: 0,
  items: [],
  purchaseHistoryCount: 0,
  wireStripperStrippedKg: 0,
  hydraulicBalerTotalBales: 0,
  vehicleHistoryCount: 0,
  foundryIngotsProduced: 0,
};

const ORDER = [
  'move_look',
  'grab',
  'sort_bin',
  'sell_scale',
  'customer_buy',
  'forklift_drive',
  'strip_wire',
  'bale_or_car',
  'foundry_ingot',
  'upgrade',
  'end_shift',
];

describe('first-shift guide covers every core mechanic', () => {
  it('lists the steps in teaching order, starting with walking', () => {
    const steps = computeShiftChecklist(base);
    expect(steps.map((s) => s.id)).toEqual(ORDER);
    expect(steps.find((s) => !s.done)?.id).toBe('move_look');
  });

  it('every step explains itself for touch and for keys, and pays a reward', () => {
    for (const st of computeShiftChecklist(base)) {
      expect(st.label.length).toBeGreaterThan(8);
      expect(st.hintTouch.length).toBeGreaterThan(20);
      expect(st.hintKeys.length).toBeGreaterThan(20);
      expect(st.hintTouch).not.toEqual(st.hintKeys);
      expect(GUIDE_STEP_REWARDS[st.id]).toBeDefined();
    }
  });

  it('only menu steps have no world waypoint', () => {
    const noWaypoint = computeShiftChecklist(base)
      .filter((s) => s.waypoint === null)
      .map((s) => s.id);
    expect(noWaypoint).toEqual(['upgrade', 'end_shift']);
  });

  it('advances step by step as flags are earned', () => {
    const flags: GuideFlag[] = [];
    const active = () => computeShiftChecklist({ ...base, guideFlags: flags }).find((s) => !s.done)?.id;
    expect(active()).toBe('move_look');
    flags.push('moved');
    expect(active()).toBe('grab');
    flags.push('grabbed');
    expect(active()).toBe('sort_bin');
  });

  it('later progress marks the basics done (a skipped basic never blocks)', () => {
    const steps = computeShiftChecklist({ ...base, totalSalesCount: 1 });
    const done = (id: string) => steps.find((s) => s.id === id)?.done;
    expect(done('move_look')).toBe(true);
    expect(done('grab')).toBe(true);
    expect(done('sort_bin')).toBe(true);
    expect(done('sell_scale')).toBe(true);
    expect(steps.find((s) => !s.done)?.id).toBe('customer_buy');
  });

  it('the forklift beacon follows the forklift', () => {
    const st = computeShiftChecklist({ ...base, forkliftPosition: [3, 0, 7] }).find(
      (s) => s.id === 'forklift_drive'
    );
    expect(st?.waypoint?.[0]).toBe(3);
    expect(st?.waypoint?.[2]).toBe(7);
  });

  it('the grab beacon points at loose scrap the player owns', () => {
    const items = [
      { id: 'c', owner: 'customer_offer', zone: 'yard', position: [9, 0, 9] },
      { id: 'p', owner: 'player', zone: 'yard', position: [1, 0, 2] },
    ] as unknown as Parameters<typeof computeShiftChecklist>[0]['items'];
    const st = computeShiftChecklist({ ...base, items }).find((s) => s.id === 'grab');
    expect(st?.waypoint).toEqual([1, 0.3, 2]);
  });
});

describe('guide flag migration for old saves', () => {
  it('keeps known flags, drops unknown ones and duplicates', () => {
    expect(backfillGuideFlags(['moved', 'moved', 'nonsense', 'grabbed'], {
      totalSalesCount: 0, purchaseHistoryCount: 0, dayNumber: 1, upgradeLevels: 0, forkliftHours: 0,
    })).toEqual(['moved', 'grabbed']);
  });

  it('a fresh save gets no flags', () => {
    expect(backfillGuideFlags(undefined, {
      totalSalesCount: 0, purchaseHistoryCount: 0, dayNumber: 1, upgradeLevels: 0, forkliftHours: 0,
    })).toEqual([]);
  });

  it('a veteran save gets every flag its progress proves', () => {
    const flags = backfillGuideFlags(undefined, {
      totalSalesCount: 12, purchaseHistoryCount: 3, dayNumber: 4, upgradeLevels: 2, forkliftHours: 1.2,
    });
    expect([...flags].sort()).toEqual([...GUIDE_FLAGS].sort());
  });

  it('loading an old save never pays retroactive guide rewards', () => {
    const d = {
      totalSalesCount: 5,
      items: [],
      purchaseHistory: [{}],
      wireStripper: { totalProcessedKg: 0 },
      hydraulicBaler: { totalBalesProduced: 0 },
      vehicleHistory: [],
      foundry: { totalBatchesCompleted: 0 },
      guideRewardsClaimed: ['sort_bin', 'sell_scale', 'customer_buy'],
      dayNumber: 3,
      upgrades: { stripper_motor: 1 },
      forklift: { position: [0, 0, 0] as [number, number, number], operatingHours: 0.5 },
    };
    const { guideFlags, guideRewardsClaimed } = guideProgressFromSave(d);
    const doneIds = guideStepsFromState({ ...d, guideFlags })
      .filter((s) => s.done)
      .map((s) => s.id);
    for (const id of doneIds) expect(guideRewardsClaimed).toContain(id);
  });
});

describe('store: onboarding hooks, help, teleport', () => {
  beforeEach(async () => {
    await useGameStore.getState().resetNewGame();
    useGameStore.setState({ initialized: true, titleScreenOpen: false });
  });

  it('a new game starts with no guide flags and the help sheet closed', () => {
    const s = useGameStore.getState();
    expect(s.guideFlags).toEqual([]);
    expect(s.helpOpen).toBe(false);
  });

  it('picking up scrap marks the grab step', () => {
    const s = useGameStore.getState();
    const item = s.items.find((i) => i.owner !== 'customer_offer');
    expect(item).toBeDefined();
    s.pickupScrap(item!.id);
    expect(useGameStore.getState().guideFlags).toContain('grabbed');
  });

  it('buying an upgrade and ending the shift mark their steps', () => {
    useGameStore.setState({ cash: 99999 });
    const ok = useGameStore.getState().purchaseUpgrade('stripper_motor');
    expect(ok).toBe(true);
    expect(useGameStore.getState().guideFlags).toContain('upgrade_bought');
    useGameStore.getState().endCurrentShift();
    expect(useGameStore.getState().guideFlags).toContain('shift_ended');
  });

  it('flags pay their step reward exactly once', () => {
    const cash0 = useGameStore.getState().cash;
    useGameStore.getState().markGuideFlag('moved');
    useGameStore.getState().markGuideFlag('moved');
    expect(useGameStore.getState().guideRewardsClaimed).toContain('move_look');
    expect(useGameStore.getState().cash).toBeCloseTo(cash0 + GUIDE_STEP_REWARDS.move_look.cash, 2);
  });

  it('help opens over the pause menu and blocks gameplay; so does the career sheet', () => {
    const s = useGameStore.getState();
    s.setPauseMenuOpen(true);
    s.setHelpOpen(true);
    let now = useGameStore.getState();
    expect(now.pauseMenuOpen).toBe(false);
    expect(isGameplayBlocked(now)).toBe(true);
    now.setHelpOpen(false);
    expect(isGameplayBlocked(useGameStore.getState())).toBe(false);
    useGameStore.getState().setCareerModalOpen(true);
    now = useGameStore.getState();
    expect(isGameplayBlocked(now)).toBe(true);
  });

  it('teleport bumps the sequence the player rig listens to; Return to Office goes to spawn', () => {
    const seq0 = useGameStore.getState().playerTeleportSeq;
    useGameStore.getState().teleportPlayer([5, 0, 5], 1.2);
    expect(useGameStore.getState().playerTeleportSeq).toBe(seq0 + 1);
    expect(useGameStore.getState().playerPosition).toEqual([5, 0, 5]);
    useGameStore.getState().returnToOffice();
    expect(useGameStore.getState().playerPosition).toEqual([PLAYER_SPAWN[0], 0, PLAYER_SPAWN[2]]);
    expect(useGameStore.getState().playerTeleportSeq).toBe(seq0 + 2);
  });

  it('guide flags survive a save round trip', () => {
    useGameStore.getState().markGuideFlag('forklift_drove');
    const s = useGameStore.getState();
    const payload = createSavePayload({
      ...(s as unknown as Parameters<typeof createSavePayload>[0]),
      guideFlags: s.guideFlags,
    });
    const v = validateSavePayload(JSON.parse(JSON.stringify(payload)));
    expect(v).not.toBeNull();
    expect(v?.data.guideFlags).toContain('forklift_drove');
  });

  it('a customer reaches the pad in time even at 4 fps', () => {
    useGameStore.setState({
      activeCustomer: {
        ...(useGameStore.getState().activeCustomer ?? {}),
        id: 'test',
        status: 'arriving',
        position: [...CUSTOMER_SPAWN_POS],
      } as never,
    });
    const dist = Math.hypot(
      CUSTOMER_WAIT_POS[0] - CUSTOMER_SPAWN_POS[0],
      CUSTOMER_WAIT_POS[2] - CUSTOMER_SPAWN_POS[2]
    );
    // 4 fps = 0.25 s frames; the NPC clamps dt to 0.25 s, walking 2.3 m/s
    const frames = Math.ceil(dist / (2.3 * 0.25)) + 2;
    for (let i = 0; i < frames; i++) useGameStore.getState().tickCustomerWalk(0.25);
    expect(useGameStore.getState().activeCustomer?.status).toBe('waiting');
  });
});

describe('forklift cab tells you the next action', () => {
  it('engine, then brake, then drive', () => {
    expect(forkliftNextActionHint({ engineRunning: false, parkingBrake: true, fuelLiters: 30 })).toMatch(/START ENGINE/);
    expect(forkliftNextActionHint({ engineRunning: true, parkingBrake: true, fuelLiters: 30 })).toMatch(/RELEASE BRAKE/);
    expect(forkliftNextActionHint({ engineRunning: true, parkingBrake: false, fuelLiters: 30 })).toMatch(/FWD/);
    expect(forkliftNextActionHint({ engineRunning: false, parkingBrake: true, fuelLiters: 0 })).toMatch(/REFUEL/);
  });
});

describe('controls & help content', () => {
  it('every control row covers touch and keys', () => {
    expect(CONTROL_SECTIONS.map((s) => s.id)).toEqual(['basics', 'tools', 'forklift', 'menus', 'controller']);
    for (const sec of CONTROL_SECTIONS) {
      expect(sec.rows.length).toBeGreaterThan(2);
      for (const r of sec.rows) {
        expect(r.touch.trim()).not.toBe('');
        expect(r.keys.trim()).not.toBe('');
      }
    }
  });

  it('lists the forklift engine key the cab actually uses', () => {
    const engine = CONTROL_SECTIONS.find((s) => s.id === 'forklift')?.rows.find((r) => /engine/i.test(r.action));
    expect(engine?.keys).toBe('I');
  });

  it('describes every station and has tips', () => {
    expect(STATION_HELP.length).toBeGreaterThanOrEqual(8);
    for (const st of STATION_HELP) {
      expect(st.where && st.takes && st.gives).toBeTruthy();
    }
    expect(QUICK_TIPS.length).toBeGreaterThanOrEqual(4);
  });
});

describe('scale placement and stylesheet health', () => {
  it('carrying scrap to the scale panel drops it on the deck', async () => {
    const { scaleDeckDropPoint } = await import('../yardLayout');
    const { isPointInsideScale } = await import('../store');
    const p = scaleDeckDropPoint();
    expect(isPointInsideScale(p[0], p[2])).toBe(true);
  });

  it('styles.css has balanced braces (an unclosed rule silently drops every later style)', async () => {
    const raw = (await import('../../styles.css?raw')).default as string;
    const css = raw.replace(/\/\*[\s\S]*?\*\//g, '');
    let depth = 0;
    for (const ch of css) {
      if (ch === '{') depth++;
      else if (ch === '}') depth--;
      expect(depth).toBeGreaterThanOrEqual(0);
    }
    expect(depth).toBe(0);
  });
});

describe('END SHIFT two-tap confirm', () => {
  it('arms on the first tap while time remains, ends on a quick second tap', async () => {
    const { endShiftTapDecision, END_SHIFT_CONFIRM_MS } = await import('../simulatorSystems');
    expect(endShiftTapDecision(null, 1000, 120)).toBe('arm');
    expect(endShiftTapDecision(1000, 1000 + END_SHIFT_CONFIRM_MS - 1, 120)).toBe('end');
    expect(endShiftTapDecision(1000, 1000 + END_SHIFT_CONFIRM_MS + 1, 120)).toBe('arm');
  });
  it('ends on one tap once the clock has run out', async () => {
    const { endShiftTapDecision } = await import('../simulatorSystems');
    expect(endShiftTapDecision(null, 0, 0)).toBe('end');
  });
});

describe('calendar only moves on END SHIFT', () => {
  beforeEach(async () => {
    await useGameStore.getState().resetNewGame();
  });
  it('calling a customer at the gate keeps the same day', () => {
    const day = useGameStore.getState().dayNumber;
    useGameStore.getState().spawnGateDropoff('regular');
    expect(useGameStore.getState().activeCustomer).not.toBeNull();
    expect(useGameStore.getState().dayNumber).toBe(day);
  });
  it('ending the shift and starting the next advances exactly one day', () => {
    const day = useGameStore.getState().dayNumber;
    useGameStore.getState().endCurrentShift();
    useGameStore.getState().startNextShift();
    expect(useGameStore.getState().dayNumber).toBe(day + 1);
  });
});
