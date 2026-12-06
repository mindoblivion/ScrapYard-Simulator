import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { SCALE_ZONE, useGameStore } from '../store';
import { getCareerProgress } from '../career';
import { UPGRADE_SPECS, getUpgradeCost } from '../simulatorSystems';

/**
 * Economy pacing simulation: an "average player" plays the first 10 shifts
 * through the real store actions (no 3D). Per 4-minute shift they handle
 * DEALS_PER_SHIFT customer deliveries (buy at the asking price, carry the lot
 * to the scale, sell), sell any loose starter scrap, and buy the cheapest
 * affordable upgrade at the end of the shift. We record, per shift, the cash,
 * career level and every "new goal" the player hit: level ups, rank ups,
 * achievements, daily jobs and upgrades. The test fails if any shift has no
 * new goal (a dead stretch) or the gap to the next level grows past ~2 shifts
 * of income (a grind wall). The curve is written to tools/economy_curve.json.
 */
const SHIFTS = 10;
const DEALS_PER_SHIFT = 4;

interface ShiftRow {
  shift: number;
  cash: number;
  /** Cash plus everything spent on upgrades so far (upgrades are kept value, not lost money). */
  netWorth: number;
  level: number;
  rank: string;
  xp: number;
  levelUps: number;
  achievements: string[];
  jobsDone: number;
  upgrades: string[];
  goals: number;
  shiftXp: number;
  xpToNext: number;
}

function sellEverythingLoose() {
  const st = useGameStore.getState();
  const loose = st.items.filter((i) => i.zone === 'yard' && i.owner !== 'customer_offer');
  for (const it of loose) {
    useGameStore.getState().pickupScrap(it.id);
    useGameStore.getState().placeHeldScrap([SCALE_ZONE.center[0], 0.24, SCALE_ZONE.center[2]]);
  }
  if (loose.length) useGameStore.getState().sellScaleLoad();
}

function doDeal(): boolean {
  useGameStore.getState().spawnGateDropoff();
  for (let i = 0; i < 400 && useGameStore.getState().activeCustomer?.status !== 'waiting'; i += 1) {
    useGameStore.getState().tickCustomerWalk(0.25);
  }
  if (!useGameStore.getState().activeCustomer) return false;
  useGameStore.getState().acceptCustomerAsking();
  sellEverythingLoose();
  // The seller walks back out before the next one can be called.
  for (let i = 0; i < 400 && useGameStore.getState().activeCustomer; i += 1) {
    useGameStore.getState().tickCustomerWalk(0.25);
  }
  return true;
}

export function simulateEconomy(): ShiftRow[] {
  const rows: ShiftRow[] = [];
  let upgradeSpend = 0;
  for (let shift = 1; shift <= SHIFTS; shift += 1) {
    const s0 = useGameStore.getState();
    const lvl0 = getCareerProgress(s0.xp);
    const ach0 = new Set(s0.progression.achievements.map((a) => a.id));
    const xp0 = s0.xp;
    let jobsDone = 0;
    const doneJobs = new Set<string>();
    const tick = () => {
      useGameStore.getState().syncProgression();
      const after = useGameStore.getState();
      for (const j of after.progression.dailyJobs.jobs) if (j.completed && !doneJobs.has(j.id)) doneJobs.add(j.id);
    };
    if (shift === 1) {
      sellEverythingLoose();
      tick();
    }
    for (let d = 0; d < DEALS_PER_SHIFT; d += 1) {
      doDeal();
      tick();
    }
    jobsDone = doneJobs.size;
    // End of shift: buy the cheapest affordable upgrade (an average player spends).
    const upgrades: string[] = [];
    const st = useGameStore.getState();
    const options = UPGRADE_SPECS.map((u) => ({ u, lvl: st.upgrades[u.id] ?? 0 }))
      .filter(({ u, lvl }) => lvl < u.maxLevel)
      .map(({ u, lvl }) => ({ u, cost: getUpgradeCost(u, lvl) }))
      .sort((a, b) => a.cost - b.cost);
    const pick = options.find((o) => o.cost <= st.cash - 600); // keeps a buying float
    if (pick && useGameStore.getState().purchaseUpgrade(pick.u.id)) {
      upgrades.push(pick.u.id);
      upgradeSpend += pick.cost;
    }
    tick();
    const s1 = useGameStore.getState();
    const lvl1 = getCareerProgress(s1.xp);
    const achievements = s1.progression.achievements.filter((a) => !ach0.has(a.id)).map((a) => a.id);
    const row: ShiftRow = {
      shift,
      cash: Math.round(s1.cash),
      netWorth: Math.round(s1.cash + upgradeSpend),
      level: lvl1.level,
      rank: lvl1.rank.title,
      xp: s1.xp,
      levelUps: lvl1.level - lvl0.level,
      achievements,
      jobsDone,
      upgrades,
      goals: lvl1.level - lvl0.level + (lvl1.rank.title !== lvl0.rank.title ? 1 : 0) + achievements.length + jobsDone + upgrades.length,
      shiftXp: s1.xp - xp0,
      xpToNext: lvl1.xpToNextLevel,
    };
    rows.push(row);
    useGameStore.getState().endCurrentShift();
    useGameStore.getState().startNextShift();
  }
  return rows;
}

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
