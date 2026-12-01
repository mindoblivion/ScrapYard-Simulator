import { describe, expect, it } from 'vitest';
import { YARD_BOUNDS, SCALE_ZONE, SORTING_BINS } from '../store';
import { resolveYardCircleCollision, YARD_OBSTACLES } from '../yardCollision';
import {
  BALE_STORAGE_POS,
  CRUSHER_OUTPUT_POS,
  CUSTOMER_SPAWN_POS,
  CUSTOMER_WAIT_POS,
  FOUNDRY_CHARGE_PAD_POS,
  FOUNDRY_COOLING_RACK_POS,
  FORKLIFT_PARK_POS,
  PARTS_RACK_POS,
  PLAYER_SPAWN,
  RECEIVING_PAD_CENTER,
  ROAD_RECTS,
  SHELL_STAGING_POS,
  STATION_ACCESS,
  VEHICLE_INTAKE_POS,
  WIRE_STRIPPER_POS,
} from '../yardLayout';
import { relayoutSavedState } from '../layoutMigration';
import { useGameStore } from '../store';

const PLAYER_R = 0.42;
const FORKLIFT_R = 0.95;
const STEP = 0.25;

/** Flood-fill the walkable grid from a start point using the real collision resolver. */
function floodFill(start: [number, number], radius: number) {
  const nx = Math.round((YARD_BOUNDS.maxX - YARD_BOUNDS.minX) / STEP) + 1;
  const nz = Math.round((YARD_BOUNDS.maxZ - YARD_BOUNDS.minZ) / STEP) + 1;
  const free = new Uint8Array(nx * nz);
  const seen = new Uint8Array(nx * nz);
  const toW = (i: number, k: number): [number, number] => [YARD_BOUNDS.minX + i * STEP, YARD_BOUNDS.minZ + k * STEP];
  for (let i = 0; i < nx; i += 1) {
    for (let k = 0; k < nz; k += 1) {
      const [x, z] = toW(i, k);
      const [rx, rz] = resolveYardCircleCollision(x, z, radius, YARD_BOUNDS);
      free[i * nz + k] = Math.abs(rx - x) < 1e-6 && Math.abs(rz - z) < 1e-6 ? 1 : 0;
    }
  }
  const si = Math.round((start[0] - YARD_BOUNDS.minX) / STEP);
  const sk = Math.round((start[1] - YARD_BOUNDS.minZ) / STEP);
  const queue: number[] = [si * nz + sk];
  seen[si * nz + sk] = 1;
  while (queue.length) {
    const c = queue.pop()!;
    const i = Math.floor(c / nz);
    const k = c % nz;
    for (const [di, dk] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const ni = i + di;
      const nk = k + dk;
      if (ni < 0 || nk < 0 || ni >= nx || nk >= nz) continue;
      const n = ni * nz + nk;
      if (seen[n] || !free[n]) continue;
      seen[n] = 1;
      queue.push(n);
    }
  }
  const reachable = (x: number, z: number) => {
    const i = Math.round((x - YARD_BOUNDS.minX) / STEP);
    const k = Math.round((z - YARD_BOUNDS.minZ) / STEP);
    // allow the nearest grid cell within one step
    for (let di = -1; di <= 1; di += 1)
      for (let dk = -1; dk <= 1; dk += 1) {
        const n = (i + di) * nz + (k + dk);
        if (seen[n]) return true;
      }
    return false;
  };
  let freeCount = 0;
  let seenCount = 0;
  for (let n = 0; n < free.length; n += 1) {
    freeCount += free[n];
    seenCount += seen[n];
  }
  return { reachable, freeCount, seenCount };
}

describe('Zoned yard layout', () => {
  it('worker spawn is clear of every solid', () => {
    const [x, z] = resolveYardCircleCollision(PLAYER_SPAWN[0], PLAYER_SPAWN[2], PLAYER_R, YARD_BOUNDS);
    expect(x).toBeCloseTo(PLAYER_SPAWN[0], 4);
    expect(z).toBeCloseTo(PLAYER_SPAWN[2], 4);
  });

  it('every station operator spot is reachable on foot from spawn and within reach of its controls', () => {
    const grid = floodFill([PLAYER_SPAWN[0], PLAYER_SPAWN[2]], PLAYER_R);
    // nearly all free ground is one connected walkable area (no sealed pockets)
    expect(grid.seenCount / grid.freeCount).toBeGreaterThan(0.97);
    expect(grid.seenCount).toBeGreaterThan(20000);
    // sanity: the inside of solid machinery is not walkable
    expect(grid.reachable(23.5, -3.5)).toBe(false);
    expect(grid.reachable(-9.5, -19)).toBe(false);
    for (const st of STATION_ACCESS) {
      expect({ id: st.id, ok: grid.reachable(st.stand[0], st.stand[2]) }).toEqual({ id: st.id, ok: true });
      const reach = Math.hypot(st.stand[0] - st.target[0], 1.65 - st.target[1], st.stand[2] - st.target[2]);
      expect({ id: st.id, inReach: reach < 4.0 }).toEqual({ id: st.id, inReach: true });
    }
  });

  it('forklift can drive from its parking bay to every pad it serves', () => {
    const grid = floodFill([FORKLIFT_PARK_POS[0], FORKLIFT_PARK_POS[2]], FORKLIFT_R);
    // fork tips reach 2.4 m ahead: a forklift centre ~2.4 m from each pad must be reachable
    const pads: Array<[string, number, number]> = [
      ['scale', SCALE_ZONE.center[0], SCALE_ZONE.center[2]],
      ['bale_storage', BALE_STORAGE_POS[0], BALE_STORAGE_POS[2]],
      ['foundry_charge', FOUNDRY_CHARGE_PAD_POS[0], FOUNDRY_CHARGE_PAD_POS[2]],
      ['foundry_cooling', FOUNDRY_COOLING_RACK_POS[0], FOUNDRY_COOLING_RACK_POS[2]],
      ['crusher_output', CRUSHER_OUTPUT_POS[0], CRUSHER_OUTPUT_POS[2]],
    ];
    for (const [id, px, pz] of pads) {
      let ok = false;
      for (let a = 0; a < 16 && !ok; a += 1) {
        const ang = (a / 16) * Math.PI * 2;
        ok = grid.reachable(px + Math.cos(ang) * 2.4, pz + Math.sin(ang) * 2.4);
      }
      expect({ id, ok }).toEqual({ id, ok: true });
    }
  });

  it('no solid sits on an interaction pad, drop zone, spawn or the customer walk', () => {
    const keepClear: Array<[string, number, number, number]> = [
      ['scale', SCALE_ZONE.center[0], SCALE_ZONE.center[2], 1.1],
      ['receiving', RECEIVING_PAD_CENTER[0], RECEIVING_PAD_CENTER[2], 1.1],
      ['customer_wait', CUSTOMER_WAIT_POS[0], CUSTOMER_WAIT_POS[2], 0.4],
      ['bale_storage', BALE_STORAGE_POS[0], BALE_STORAGE_POS[2], 0.7],
      ['foundry_charge', FOUNDRY_CHARGE_PAD_POS[0], FOUNDRY_CHARGE_PAD_POS[2], 0.9],
      ['foundry_cooling', FOUNDRY_COOLING_RACK_POS[0], FOUNDRY_COOLING_RACK_POS[2], 0.6],
      ['crusher_output', CRUSHER_OUTPUT_POS[0], CRUSHER_OUTPUT_POS[2], 0.6],
      ['shell_staging', SHELL_STAGING_POS[0], SHELL_STAGING_POS[2], 1.0],
      ['vehicle_intake', VEHICLE_INTAKE_POS[0], VEHICLE_INTAKE_POS[2], 1.2],
      ['forklift_park', FORKLIFT_PARK_POS[0], FORKLIFT_PARK_POS[2], 1.0],
      ...SORTING_BINS.map((b) => [b.label, b.center[0], b.center[2], 0.9] as [string, number, number, number]),
    ];
    for (const [id, x, z, r] of keepClear) {
      const hit = YARD_OBSTACLES.find(
        (o) => x + r > o.minX && x - r < o.maxX && z + r > o.minZ && z - r < o.maxZ
      );
      expect({ id, hit: hit?.id ?? null }).toEqual({ id, hit: null });
    }
    // customer walks a straight line from outside the pedestrian gate to the drop-off
    for (let t = 0; t <= 1; t += 0.02) {
      const x = CUSTOMER_SPAWN_POS[0] + (CUSTOMER_WAIT_POS[0] - CUSTOMER_SPAWN_POS[0]) * t;
      const z = CUSTOMER_SPAWN_POS[2] + (CUSTOMER_WAIT_POS[2] - CUSTOMER_SPAWN_POS[2]) * t;
      if (z > YARD_BOUNDS.maxZ) continue;
      const hit = YARD_OBSTACLES.find((o) => x + 0.3 > o.minX && x - 0.3 < o.maxX && z + 0.3 > o.minZ && z - 0.3 < o.maxZ);
      expect(hit?.id ?? null).toBeNull();
    }
  });

  it('a walk-in customer rung in at the gate bell walks through the pedestrian gate to the drop-off', () => {
    useGameStore.setState({ activeCustomer: null });
    useGameStore.getState().spawnGateDropoff();
    const c0 = useGameStore.getState().activeCustomer;
    expect(c0?.status).toBe('arriving');
    expect(c0?.position).toEqual(CUSTOMER_SPAWN_POS);
    for (let i = 0; i < 600 && useGameStore.getState().activeCustomer?.status === 'arriving'; i += 1) {
      useGameStore.getState().tickCustomerWalk(0.05);
    }
    const c1 = useGameStore.getState().activeCustomer;
    expect(c1?.status).toBe('waiting');
    expect(c1?.position).toEqual(CUSTOMER_WAIT_POS);
    useGameStore.setState({ activeCustomer: null });
  });

  it('forklift drives off its parking bay onto the loop without snagging', () => {
    const fl = useGameStore.getState().forklift;
    useGameStore.setState({
      forklift: { ...fl, position: [...FORKLIFT_PARK_POS], rotationY: 0, isMounted: true, engineRunning: true, parkingBrake: false, speed: 0, carriedLoad: null },
    });
    const inputs = { throttle: 1, steer: 0, brake: false, forkRaise: false, forkLower: false, tiltFwd: false, tiltBack: false };
    for (let i = 0; i < 80; i += 1) useGameStore.getState().tickForkliftDrive(0.05, inputs);
    const p = useGameStore.getState().forklift.position;
    // heads North (forks first) out of the bay toward the north leg of the loop
    expect(FORKLIFT_PARK_POS[2] - p[2]).toBeGreaterThan(3);
    expect(Math.abs(p[0] - FORKLIFT_PARK_POS[0])).toBeLessThan(0.5);
  });

  it('traffic loop aisles are at least 6 m wide', () => {
    for (const r of ROAD_RECTS) {
      expect(Math.min(r.maxX - r.minX, r.maxZ - r.minZ)).toBeGreaterThanOrEqual(6);
    }
  });

  it('re-anchors pre-layout save positions without touching progress', () => {
    const base = useGameStore.getState();
    const legacy = {
      ...base,
      playerPosition: [-3.5, 0, 11.5] as [number, number, number],
      wireStripper: { ...base.wireStripper, position: [-24, 0, -4] as [number, number, number] },
      items: [
        { id: 'a', grade: 'copper_pipe' as const, weightKg: 3, position: [0.3, 0.36, -3.2] as [number, number, number], rotationY: 0, zone: 'scale' as const, sortedBonus: false },
        { id: 'b', grade: 'aluminum_bale' as const, weightKg: 40, position: [2.6, 0.42, -14.2] as [number, number, number], rotationY: 0, zone: 'parts_rack' as const, sortedBonus: false },
      ],
      cash: 4321,
    };
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const out = relayoutSavedState(legacy as any);
    expect(out.cash).toBe(4321);
    expect(out.wireStripper.position).toEqual(WIRE_STRIPPER_POS);
    expect(out.items[0].position[0]).toBeCloseTo(SCALE_ZONE.center[0] + 0.3, 2);
    expect(out.items[0].position[2]).toBeCloseTo(SCALE_ZONE.center[2] + 0.3, 2);
    expect(out.items[1].position[0]).toBeCloseTo(PARTS_RACK_POS[0], 2);
    // idempotent
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const again = relayoutSavedState(out as any);
    expect(again.items).toEqual(out.items);
  });
});
