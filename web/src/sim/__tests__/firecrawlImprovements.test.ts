import { beforeEach, describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { findInteractTag } from '../../scene/interactPick';
import { shouldPruneShadowCaster } from '../../scene/shadowPrune';
import {
  ICW_COPPER_RECOVERY,
  MATERIAL_REGISTRY,
  computeEffectiveItemResaleValue,
  icwGradeLabel,
  icwRecoveryMultiplier,
} from '../materials';
import {
  GUIDE_STEP_REWARDS,
  backfillGuideRewardsClaimed,
  computeGuideRewardPayout,
  computeWaypointBearing,
} from '../simulatorSystems';
import { WIRE_CONDITION_SPECS } from '../wireStripper';
import { guideStepsFromState, useGameStore } from '../store';
import { createSavePayload, validateSavePayload } from '../saveSystem';

const ONES = Object.fromEntries(
  Object.keys(MATERIAL_REGISTRY).map((k) => [k, 1])
) as Record<keyof typeof MATERIAL_REGISTRY, number>;

describe('interaction tag lookup (forklift seat fix)', () => {
  it('finds a tag on a parent group when the hit mesh has none', () => {
    const scene = new THREE.Scene();
    const forklift = new THREE.Group();
    const seat = new THREE.Group();
    seat.userData = { interact: { kind: 'forklift_seat' } };
    const cushion = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.12, 0.44));
    seat.add(cushion);
    forklift.add(seat);
    scene.add(forklift);
    expect(findInteractTag(cushion)).toEqual({ kind: 'forklift_seat' });
  });

  it('prefers the nearest tag (mesh tag wins over parent tag)', () => {
    const parent = new THREE.Group();
    parent.userData = { interact: { kind: 'baler_panel' } };
    const child = new THREE.Mesh();
    child.userData = { interact: { kind: 'baler_chamber' } };
    parent.add(child);
    expect(findInteractTag(child)).toEqual({ kind: 'baler_chamber' });
  });

  it('returns null for untagged hierarchies and stops at the scene', () => {
    const scene = new THREE.Scene();
    scene.userData = { interact: { kind: 'should_not_be_used' } };
    const g = new THREE.Group();
    const m = new THREE.Mesh();
    g.add(m);
    scene.add(g);
    expect(findInteractTag(m)).toBeNull();
    expect(findInteractTag(null)).toBeNull();
  });
});

describe('low-tier shadow caster pruning', () => {
  const sphere = new THREE.Sphere();
  const scale = new THREE.Vector3();

  it('prunes small props but keeps large casters', () => {
    const bolt = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 0.1));
    const shed = new THREE.Mesh(new THREE.BoxGeometry(7, 3, 6));
    bolt.updateMatrixWorld();
    shed.updateMatrixWorld();
    expect(shouldPruneShadowCaster(bolt, sphere, scale, 0.4)).toBe(true);
    expect(shouldPruneShadowCaster(shed, sphere, scale, 0.4)).toBe(false);
  });

  it('accounts for world scale and never prunes keepShadows actors', () => {
    const g = new THREE.Group();
    g.scale.setScalar(10);
    const small = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 0.1));
    g.add(small);
    g.updateMatrixWorld();
    expect(shouldPruneShadowCaster(small, sphere, scale, 0.4)).toBe(false);

    const actor = new THREE.Group();
    actor.userData = { keepShadows: true };
    const boot = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.2, 0.24));
    actor.add(boot);
    actor.updateMatrixWorld();
    expect(shouldPruneShadowCaster(boot, sphere, scale, 0.4)).toBe(false);
  });
});

describe('insulated copper wire graded by copper recovery', () => {
  it('matches the wire stripper copper ratios', () => {
    for (const [cond, spec] of Object.entries(WIRE_CONDITION_SPECS)) {
      expect(ICW_COPPER_RECOVERY[cond as keyof typeof ICW_COPPER_RECOVERY]).toBe(
        spec.baseCopperRatio
      );
    }
  });

  it('prices higher-recovery wire higher and keeps mixed/ungraded at base', () => {
    const v = (wireCondition?: keyof typeof ICW_COPPER_RECOVERY) =>
      computeEffectiveItemResaleValue('insulated_copper_wire', 10, ONES, { wireCondition });
    const base = Math.round(10 * MATERIAL_REGISTRY.insulated_copper_wire.basePricePerKg * 100) / 100;
    expect(v()).toBe(base);
    expect(v('mixed_wire')).toBe(base);
    expect(v('clean_wire')).toBeGreaterThan(v('mixed_wire'));
    expect(v('mixed_wire')).toBeGreaterThan(v('heavy_insulated'));
    expect(v('heavy_insulated')).toBeGreaterThan(v('damaged_contaminated'));
    expect(icwRecoveryMultiplier('clean_wire')).toBeCloseTo(0.72 / 0.64, 5);
  });

  it('does not affect other grades and labels grades yard-style', () => {
    const a = computeEffectiveItemResaleValue('copper_pipe', 5, ONES);
    const b = computeEffectiveItemResaleValue('copper_pipe', 5, ONES, {
      wireCondition: 'clean_wire',
    });
    expect(a).toBe(b);
    expect(icwGradeLabel('clean_wire')).toBe('#1 ICW ~72% Cu');
  });
});

describe('shift guide milestone rewards', () => {
  const steps = (doneIds: string[]) =>
    Object.keys(GUIDE_STEP_REWARDS).map((id) => ({ id, done: doneIds.includes(id) }));

  it('pays each done step once', () => {
    const first = computeGuideRewardPayout(steps(['sort_bin', 'sell_scale']), []);
    expect(first.newlyClaimed).toEqual(['sort_bin', 'sell_scale']);
    expect(first.cash).toBe(65);
    expect(first.xp).toBe(25);
    const again = computeGuideRewardPayout(steps(['sort_bin', 'sell_scale']), first.newlyClaimed);
    expect(again.newlyClaimed).toEqual([]);
    expect(again.cash).toBe(0);
  });

  it('total guide payout stays modest (about one early upgrade)', () => {
    const all = computeGuideRewardPayout(steps(Object.keys(GUIDE_STEP_REWARDS)), []);
    // 350 for the original six steps + 50 for the onboarding basics (walk, grab, forklift)
    expect(all.cash).toBe(400);
  });

  it('backfills old saves as already claimed (no retroactive lump sum)', () => {
    expect(backfillGuideRewardsClaimed(undefined, steps(['sort_bin']))).toEqual(['sort_bin']);
    expect(backfillGuideRewardsClaimed(['sell_scale'], steps(['sort_bin']))).toEqual([
      'sell_scale',
    ]);
  });
});

describe('guide waypoint bearing', () => {
  it('reads straight ahead, right, left and behind correctly', () => {
    // yaw 0 faces -Z
    const ahead = computeWaypointBearing([0, 0, 0], 0, [0, 0, -10]);
    expect(ahead.distanceM).toBeCloseTo(10, 5);
    expect(ahead.relativeRad).toBeCloseTo(0, 5);
    expect(computeWaypointBearing([0, 0, 0], 0, [10, 0, 0]).relativeRad).toBeCloseTo(
      Math.PI / 2,
      5
    );
    expect(computeWaypointBearing([0, 0, 0], 0, [-10, 0, 0]).relativeRad).toBeCloseTo(
      -Math.PI / 2,
      5
    );
    expect(Math.abs(computeWaypointBearing([0, 0, 0], 0, [0, 0, 10]).relativeRad)).toBeCloseTo(
      Math.PI,
      5
    );
    // turned left 90deg (yaw +PI/2 faces -X): a target at -X is now ahead
    expect(
      computeWaypointBearing([0, 0, 0], Math.PI / 2, [-10, 0, 0]).relativeRad
    ).toBeCloseTo(0, 5);
  });
});

describe('store integration: guide rewards + save compatibility', () => {
  beforeEach(async () => {
    await useGameStore.getState().resetNewGame();
    useGameStore.setState({ initialized: true, guideRewardsClaimed: [] });
  });

  it('pays the sell-scale milestone once when the first sale happens', () => {
    const s0 = useGameStore.getState();
    const cash0 = s0.cash;
    useGameStore.setState({ totalSalesCount: 1 });
    const s1 = useGameStore.getState();
    // sale counts as both "sorted" (legacy rule) and "sold"
    expect(s1.guideRewardsClaimed).toEqual(expect.arrayContaining(['sell_scale']));
    const expected = s1.guideRewardsClaimed.reduce(
      (sum, id) => sum + GUIDE_STEP_REWARDS[id].cash,
      0
    );
    expect(s1.cash).toBeCloseTo(cash0 + expected, 2);
    useGameStore.setState({ totalSalesCount: 2 });
    expect(useGameStore.getState().cash).toBeCloseTo(s1.cash, 2);
  });

  it('round-trips guideRewardsClaimed and accepts v9 saves without it', () => {
    const s = useGameStore.getState();
    const data = {
      cash: s.cash,
      reputation: s.reputation,
      xp: s.xp,
      dayNumber: s.dayNumber,
      totalKgSold: s.totalKgSold,
      totalSalesCount: 3,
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
      foundry: s.foundry,
      upgrades: s.upgrades,
      contracts: s.contracts,
      shiftTimeRemainingSec: s.shiftTimeRemainingSec,
      dailyStats: s.dailyStats,
      marketForecast: s.marketForecast,
      shiftGuideDismissed: s.shiftGuideDismissed,
      settings: s.settings,
    };
    const legacy = validateSavePayload(JSON.parse(JSON.stringify(createSavePayload(data))));
    expect(legacy).not.toBeNull();
    expect(legacy!.data.guideRewardsClaimed).toBeUndefined();
    const backfilled = backfillGuideRewardsClaimed(
      legacy!.data.guideRewardsClaimed,
      guideStepsFromState(legacy!.data)
    );
    expect(backfilled).toContain('sell_scale');

    const withClaims = validateSavePayload(
      JSON.parse(JSON.stringify(createSavePayload({ ...data, guideRewardsClaimed: ['sort_bin'] })))
    );
    expect(withClaims!.data.guideRewardsClaimed).toEqual(['sort_bin']);
  });
});
