import { SCALE_ZONE, useGameStore } from './store';
import { getCareerProgress } from './career';
import { UPGRADE_SPECS, getUpgradeCost } from './simulatorSystems';
import { yardRankFor } from './yardRank';
import { applyCost, normalizeDifficulty, type DifficultyId } from './difficulty';

/**
 * Economy pacing simulation: an "average player" plays the first shifts
 * through the real store actions (no 3D). Per 4-minute shift they handle
 * DEALS_PER_SHIFT customer deliveries (buy at the asking price, carry the lot
 * to the scale, sell), sell any loose starter scrap, and buy the cheapest
 * affordable upgrade at the end of the shift. Rows record cash, career level
 * and every "new goal" hit (level ups, rank ups, achievements, daily jobs,
 * upgrades, quota stars and Yard Rank ups). Used by economy.test.ts and the
 * balance report (tools/economy_curve.json).
 */
export const SHIFTS = 10;
const DEALS_PER_SHIFT = 4;

export interface ShiftRow {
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
  /** Gross sales this shift and the quota stars they earned (v1 content). */
  gross: number;
  stars: number;
  yardRank: string;
  totalStars: number;
  yardRankUps: string[];
  /** Rough wall-clock minutes played at the end of this shift (4-min shifts + ~1 min of menus). */
  minutes: number;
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

const G = () => useGameStore.getState();
const SCALE_PT: [number, number, number] = [SCALE_ZONE.center[0], 0.24, SCALE_ZONE.center[2]];
function toScale() {
  if (G().heldItemId) G().placeHeldScrap(SCALE_PT);
}
function spin(fn: (dt: number) => void, done: () => boolean, dt = 0.25, max = 2000): number {
  let i = 0;
  for (; i < max && !done(); i += 1) fn(dt);
  return i * dt;
}

/** Operator: strip every insulated wire lot before selling it. Returns sim seconds. */
function stripAllWire(): number {
  let t = 0;
  for (const w of G().items.filter((i) => i.grade === 'insulated_copper_wire' && i.zone === 'yard' && i.owner !== 'customer_offer')) {
    toScale();
    G().pickupScrap(w.id);
    if (!G().loadWireIntoStripper(w.id)) { toScale(); continue; }
    G().startWireStripper();
    for (let k = 0; k < 4 && G().wireStripper.loadedWire; k += 1) {
      t += spin((dt) => G().tickWireStripper(dt), () => !G().wireStripper.loadedWire || G().wireStripper.status === 'jammed');
      if (G().wireStripper.status === 'jammed') { G().clearWireStripperJam(); G().startWireStripper(); t += 4; }
    }
    if (G().wireStripper.uncollectedCopperKg > 0.05) { G().collectStrippedCopper(); toScale(); }
    if (G().wireStripper.uncollectedInsulationKg > 0.05) { G().collectStrippedInsulation(); toScale(); }
    if (G().wireStripper.conditionPct < 60) G().serviceWireStripper();
    t += 12; // walking + taps
  }
  return t;
}

/** Operator: bale loose aluminum once there are 3+ pieces. Returns sim seconds. */
function baleAluminum(): number {
  const alu = G().items.filter((i) => (i.grade === 'aluminum_can' || i.grade === 'aluminum_sheet') && i.zone === 'yard' && i.owner !== 'customer_offer');
  if (alu.length < 3) return 0;
  let t = 0;
  const hb = () => G().hydraulicBaler;
  const tickB = (dt: number) => G().tickHydraulicBaler(dt);
  if (hb().doorLocked) G().toggleBalerDoorLock();
  if (hb().doorState !== 'open') { G().toggleBalerDoor(); t += spin(tickB, () => hb().doorState === 'open', 0.2, 100); }
  for (const a of alu) { toScale(); G().pickupScrap(a.id); G().loadScrapIntoBaler(a.id); }
  toScale();
  if (hb().loadedItems.length === 0) return t;
  G().toggleBalerDoor(); t += spin(tickB, () => hb().doorState === 'closed', 0.2, 100);
  G().toggleBalerDoorLock();
  if (!hb().hydraulicPowerOn) G().toggleBalerPower();
  G().startBalerCompression();
  t += spin(tickB, () => !!hb().uncollectedBale && hb().ramPhase !== 'extending');
  G().retractBalerRam(); t += spin(tickB, () => hb().ramPosition <= 0.05);
  if (hb().doorLocked) G().toggleBalerDoorLock();
  G().toggleBalerDischarge(); t += spin(tickB, () => false, 0.25, 8);
  if (G().collectBalerBale()) toScale();
  if (hb().dischargeOpen) G().toggleBalerDischarge();
  if (hb().conditionPct < 60) G().serviceHydraulicBaler();
  return t + 30;
}

/** Operator: buy one salvage car, part it out, crush the shell. Returns sim seconds (0 if skipped). */
function doCar(): number {
  if (G().activeVehicle || G().cash < 900) return 0;
  if (!G().callVehicleSeller()) return 0;
  const v = G().activeVehicle;
  if (!v) return 0;
  G().acceptVehicleAsking();
  if (G().activeVehicle?.owner !== 'player') { G().declineVehicleSeller(); return 10; }
  let t = 40;
  G().moveVehicleToDismantlingBay();
  G().drainVehicleFluid('oil');
  G().drainVehicleFluid('coolant');
  for (const c of G().activeVehicle!.components.filter((x) => x.present && !x.removed && x.id !== 'steel_body')) {
    toScale();
    if (!G().startDismantleComponent(c.id)) continue;
    t += spin((dt) => G().tickDismantlingJob(dt), () => !G().dismantlingJob) + 6;
    toScale();
  }
  G().completeVehicleShell();
  G().moveShellToStaging();
  const shell = G().stagedShells[0];
  if (shell) {
    const vc = () => G().vehicleCrusher;
    const tickC = (dt: number) => G().tickVehicleCrusher(dt);
    G().startShellTransportToCrusher(shell.id);
    t += spin(tickC, () => !!vc().loadedShell, 0.2, 200);
    if (!vc().platformLocked) G().toggleCrusherPlatformLock();
    if (!vc().guardsClosed) G().toggleCrusherGuards();
    if (!vc().hydraulicPowerOn) G().toggleCrusherPower();
    G().startCrusherCycle();
    t += spin(tickC, () => !!vc().uncollectedOutput || vc().faultState !== 'none', 0.2);
    if (vc().crushProgress > 0.05) { G().retractCrusherPlaten(); t += spin(tickC, () => vc().crushProgress <= 0.02, 0.2); }
    if (!vc().dischargeOpen) G().toggleCrusherDischarge();
    toScale();
    if (G().collectCrushedShellOutput()) toScale();
    if (vc().dischargeOpen) G().toggleCrusherDischarge();
    if (vc().conditionPct < 60) G().serviceVehicleCrusher();
    t += 40;
  }
  if (G().items.some((i) => i.zone === 'scale')) G().sellScaleLoad();
  return t;
}

export type SimProfile = 'trader' | 'operator';

function doDeal(profile: SimProfile = 'trader'): boolean {
  useGameStore.getState().spawnGateDropoff();
  for (let i = 0; i < 400 && useGameStore.getState().activeCustomer?.status !== 'waiting'; i += 1) {
    useGameStore.getState().tickCustomerWalk(0.25);
  }
  if (!useGameStore.getState().activeCustomer) return false;
  useGameStore.getState().acceptCustomerAsking();
  if (profile === 'operator') {
    stripAllWire();
    baleAluminum();
  }
  sellEverythingLoose();
  if (G().items.some((i) => i.zone === 'scale')) G().sellScaleLoad();
  // The seller walks back out before the next one can be called.
  for (let i = 0; i < 400 && useGameStore.getState().activeCustomer; i += 1) {
    useGameStore.getState().tickCustomerWalk(0.25);
  }
  return true;
}

export function simulateEconomy(
  shifts = SHIFTS,
  profile: SimProfile = 'trader',
  difficulty: DifficultyId = 'standard'
): ShiftRow[] {
  // The tier is locked per yard; the sim plays the yard it is given at that tier.
  useGameStore.setState({ difficulty: normalizeDifficulty(difficulty) });
  const rows: ShiftRow[] = [];
  let upgradeSpend = 0;
  for (let shift = 1; shift <= shifts; shift += 1) {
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
    // Operator: 3 deals through the machines plus a salvage car from shift 2
    // (~4 min of play: deals ~35 s each, a car ~2 min); trader: 4 plain deals.
    const deals = profile === 'operator' ? 3 : DEALS_PER_SHIFT;
    for (let d = 0; d < deals; d += 1) {
      doDeal(profile);
      tick();
    }
    if (profile === 'operator' && shift >= 2) {
      doCar();
      tick();
    }
    jobsDone = doneJobs.size;
    // End of shift: buy the cheapest affordable upgrade (an average player spends).
    const upgrades: string[] = [];
    const st = useGameStore.getState();
    const options = UPGRADE_SPECS.map((u) => ({ u, lvl: st.upgrades[u.id] ?? 0 }))
      .filter(({ u, lvl }) => lvl < u.maxLevel)
      .map(({ u, lvl }) => ({ u, cost: applyCost(getUpgradeCost(u, lvl), difficulty) }))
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
      gross: 0,
      stars: 0,
      yardRank: '',
      totalStars: 0,
      yardRankUps: [],
      minutes: 0,
    };
    const gross = Math.round(s1.dailyStats.grossSales);
    const rank0 = yardRankFor(s1.yardRank.totalStars).rank.title;
    useGameStore.getState().endCurrentShift();
    const eod = useGameStore.getState().endOfDaySummary!;
    const s2 = useGameStore.getState();
    row.gross = gross;
    row.stars = eod.stars ?? 0;
    row.totalStars = s2.yardRank.totalStars;
    row.yardRank = yardRankFor(s2.yardRank.totalStars).rank.title;
    row.yardRankUps = (eod.newYardRanks ?? []).map((r) => r.title);
    row.goals += row.stars > 0 ? 1 : 0;
    row.goals += row.yardRank !== rank0 ? 1 : 0;
    row.cash = Math.round(s2.cash);
    row.netWorth = Math.round(s2.cash + upgradeSpend);
    row.minutes = shift * 5;
    rows.push(row);
    useGameStore.getState().startNextShift();
  }
  return rows;
}

