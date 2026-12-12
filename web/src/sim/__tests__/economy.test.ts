import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { useGameStore } from '../store';
import { simulateEconomy, type ShiftRow } from '../economySim';

/** Pacing checks on the simulated first 10 shifts (see sim/economySim.ts). */
describe('economy pacing (first 10 shifts, average player)', () => {
  let rows: ShiftRow[] = [];
  beforeAll(async () => {
    // Deterministic deals: a seeded Math.random so the pacing check is not flaky.
    let seed = 20261203;
    vi.spyOn(Math, 'random').mockImplementation(() => {
      seed = (seed + 0x6d2b79f5) >>> 0;
      let t = seed;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    });
    await useGameStore.getState().resetNewGame();
    useGameStore.setState({ initialized: true, titleScreenOpen: false });
    rows = simulateEconomy();
    // Written for the balance report (README "Economy"); node's fs is loaded lazily so tsc needs no node types.
    try {
      const fs = (await import(/* @vite-ignore */ 'node:' + 'fs')) as unknown as {
        writeFileSync: (p: URL, d: string) => void;
      };
      fs.writeFileSync(new URL('../../../tools/economy_curve.json', import.meta.url), JSON.stringify(rows, null, 1));
    } catch {
      // not running under node: the assertions still run
    }
  });

  afterAll(() => {
    vi.restoreAllMocks();
  });

  it('every shift unlocks something new (no dead stretches)', () => {
    for (const r of rows) expect(r.goals, `shift ${r.shift}`).toBeGreaterThanOrEqual(1);
  });

  it('no grind wall: the next level is never more than ~2 shifts of XP away', () => {
    const avgXp = rows.reduce((a, r) => a + r.shiftXp, 0) / rows.length;
    for (const r of rows) expect(r.xpToNext, `shift ${r.shift}`).toBeLessThanOrEqual(avgXp * 2.2);
  });

  it('net worth trends up and an upgrade is affordable within the first 3 shifts', () => {
    // The simulated player spends on upgrades, so judge growth by net worth (cash + upgrade spend).
    expect(rows[rows.length - 1].netWorth).toBeGreaterThan(rows[0].netWorth);
    // Spending never leaves the player broke: cash stays above the buying float.
    for (const r of rows) expect(r.cash, `shift ${r.shift}`).toBeGreaterThan(0);
    expect(rows.slice(0, 3).some((r) => r.upgrades.length > 0)).toBe(true);
  });
});

/**
 * The same seed played by an "operator" who runs the wire stripper and baler on
 * every lot and parts out + crushes a salvage car each shift from shift 2. Checks
 * the v1 mid-game goals: the quota is reachable, 3 stars is possible, and the
 * Yard Rank ladder moves inside the first ~30 minutes (6 shifts).
 */
describe('economy pacing (operator: machines + salvage cars)', () => {
  let rows: ShiftRow[] = [];
  let trader: ShiftRow[] = [];
  beforeAll(async () => {
    const seeded = () => {
      let seed = 20261203;
      vi.spyOn(Math, 'random').mockImplementation(() => {
        seed = (seed + 0x6d2b79f5) >>> 0;
        let t = seed;
        t = Math.imul(t ^ (t >>> 15), t | 1);
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
      });
    };
    seeded();
    await useGameStore.getState().resetNewGame();
    useGameStore.setState({ initialized: true, titleScreenOpen: false });
    trader = simulateEconomy(10, 'trader');
    vi.restoreAllMocks();
    seeded();
    await useGameStore.getState().resetNewGame();
    useGameStore.setState({ initialized: true, titleScreenOpen: false });
    rows = simulateEconomy(10, 'operator');
    try {
      const fs = (await import(/* @vite-ignore */ 'node:' + 'fs')) as unknown as {
        writeFileSync: (p: URL, d: string) => void;
      };
      fs.writeFileSync(new URL('../../../tools/economy_curve_operator.json', import.meta.url), JSON.stringify(rows, null, 1));
    } catch {
      // not under node
    }
  });

  afterAll(() => {
    vi.restoreAllMocks();
  });

  it('the first shift earns a quota star even for a plain trader', () => {
    expect(trader[0].stars).toBeGreaterThanOrEqual(1);
  });

  it('an operator earns at least one star every shift and 3 stars is reachable', () => {
    for (const r of rows) expect(r.stars, `shift ${r.shift}`).toBeGreaterThanOrEqual(1);
    expect(rows.some((r) => r.stars === 3)).toBe(true);
    expect(rows.filter((r) => r.stars === 3).length).toBeLessThanOrEqual(5); // larger pickup/van shells now complete their salvage cycle
  });

  it('the Yard Rank ladder moves within the first ~30 minutes', () => {
    const firstUp = rows.find((r) => r.yardRankUps.length > 0);
    expect(firstUp).toBeTruthy();
    expect(firstUp!.minutes).toBeLessThanOrEqual(30);
  });

  it('machines and cars pay: operator out-earns the trader every shift from shift 2', () => {
    for (let i = 1; i < rows.length; i += 1) expect(rows[i].gross, `shift ${i + 1}`).toBeGreaterThan(trader[i].gross);
    for (const r of rows) expect(r.goals, `shift ${r.shift}`).toBeGreaterThanOrEqual(2);
  });
});
