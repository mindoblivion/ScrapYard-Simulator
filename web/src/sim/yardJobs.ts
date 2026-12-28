/**
 * Gate & Scale — three daily decision systems built on the yard identity
 * ("Sellers lie; test the metal, run the machines yourself, sell at the
 * scale"):
 *
 * 1. Hot Load Inspection — a seller claims clean copper. Run up to three
 *    printed-cost tests (magnet / spark / core drill); each clue is a true
 *    fact about the sealed truth. Then Accept, Quarantine or Reject against
 *    a payoff table printed before you commit.
 * 2. Hauler Route — pick one of three printed routes a day. Fuel, pieces,
 *    kg and estimated resale are exact and sealed before you choose; the
 *    load lands in the yard for you to work yourself.
 * 3. Scale Ticket Audit — a buyer's ticket (gross − tare = net, paid at a
 *    printed $/kg). Call it Correct, Shorted or Overpaid. Right calls
 *    recover the exact difference; wrong calls cost a little reputation.
 *
 * Everything is deterministic per dayNumber (seeded), so reloading can
 * never reroll an offer, a truth or a ticket. Only completion markers and
 * lifetime totals persist; offers are re-derived. Absent in old saves ->
 * fresh state, no back-pay. No schema bump.
 */
import type { MetalGradeId } from './materials';
import { MATERIAL_REGISTRY } from './materials';

export interface YardJobsState {
  /** Day the hot-load tests were run on (tests reset daily). */
  hotTestDay: number;
  /** Test ids already run today (each test once, cost paid). */
  hotTestsRun: HotTestId[];
  /** Day each system was settled (0 = never). One settle per day each. */
  hotSettledDay: number;
  routeSettledDay: number;
  auditSettledDay: number;
  /** Lifetime totals (kept across prestige, like the Ledger). */
  totals: { hotCaught: number; hotAccepted: number; routesRun: number; auditsWon: number; auditsLost: number };
}

export type HotTestId = 'magnet' | 'spark' | 'drill';
export type HotTruth = 'clean' | 'iron_core' | 'oily';
export type HotDecision = 'accept' | 'quarantine' | 'reject';
export type AuditCall = 'correct' | 'shorted' | 'overpaid';

export const HOT_TESTS: Array<{ id: HotTestId; cost: number }> = [
  { id: 'magnet', cost: 0 },
  { id: 'spark', cost: 10 },
  { id: 'drill', cost: 25 },
];

export function createInitialYardJobs(): YardJobsState {
  return {
    hotTestDay: 0,
    hotTestsRun: [],
    hotSettledDay: 0,
    routeSettledDay: 0,
    auditSettledDay: 0,
    totals: { hotCaught: 0, hotAccepted: 0, routesRun: 0, auditsWon: 0, auditsLost: 0 },
  };
}

const dayInt = (v: unknown): number =>
  typeof v === 'number' && Number.isFinite(v) ? Math.min(1_000_000, Math.max(0, Math.floor(v))) : 0;
const count = (v: unknown): number =>
  typeof v === 'number' && Number.isFinite(v) ? Math.min(1e9, Math.max(0, Math.floor(v))) : 0;

export function normalizeYardJobs(raw: unknown): YardJobsState {
  const base = createInitialYardJobs();
  if (!raw || typeof raw !== 'object') return base;
  const r = raw as Record<string, unknown>;
  const t = (r.totals && typeof r.totals === 'object' ? r.totals : {}) as Record<string, unknown>;
  const tests = Array.isArray(r.hotTestsRun)
    ? [...new Set(r.hotTestsRun.filter((x): x is HotTestId => x === 'magnet' || x === 'spark' || x === 'drill'))]
    : [];
  return {
    hotTestDay: dayInt(r.hotTestDay),
    hotTestsRun: tests,
    hotSettledDay: dayInt(r.hotSettledDay),
    routeSettledDay: dayInt(r.routeSettledDay),
    auditSettledDay: dayInt(r.auditSettledDay),
    totals: {
      hotCaught: count(t.hotCaught),
      hotAccepted: count(t.hotAccepted),
      routesRun: count(t.routesRun),
      auditsWon: count(t.auditsWon),
      auditsLost: count(t.auditsLost),
    },
  };
}

/** Deterministic per-day RNG (mulberry32 over a day+salt hash). */
function rngFor(day: number, salt: number): () => number {
  let a = (Math.imul(day + 1, 0x9e3779b1) ^ Math.imul(salt + 7, 0x85ebca6b)) >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let x = a;
    x = Math.imul(x ^ (x >>> 15), x | 1);
    x ^= x + Math.imul(x ^ (x >>> 7), x | 61);
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}
const pick = <T,>(rnd: () => number, xs: readonly T[]): T => xs[Math.floor(rnd() * xs.length) % xs.length];

/* ---------------- 1. Hot Load Inspection ---------------- */

export interface HotLoadOffer {
  day: number;
  truth: HotTruth;
  /** What the seller claims, and asks, for the load. */
  claimKg: number;
  ask: number;
  /** Pieces that land in the yard if accepted (grade/contamination = truth). */
  pieces: Array<{ grade: MetalGradeId; weightKg: number; contaminationRate: number }>;
  /** Printed payoff table (cash deltas, before test costs already paid). */
  payoffs: Record<HotDecision, Record<HotTruth, { cash: number; rep: number; xp: number }>>;
}

export function hotLoadForDay(day: number, reputation: number): HotLoadOffer {
  const rnd = rngFor(day, 11);
  const truth = pick(rnd, ['clean', 'clean', 'iron_core', 'oily'] as const); // 50% honest
  const claimKg = 24 + Math.floor(rnd() * 25); // 24–48 kg claimed copper
  const scale = 1 + Math.min(1, Math.max(0, reputation) / 400);
  const ask = Math.round(claimKg * 5.2 * scale);
  const pieceCount = 4;
  const per = Math.round((claimKg / pieceCount) * 10) / 10;
  const pieces = Array.from({ length: pieceCount }, () => ({
    grade: (truth === 'iron_core' ? 'copper_pipe' : 'bare_bright_copper') as MetalGradeId,
    weightKg: per,
    contaminationRate: truth === 'oily' ? 0.35 : truth === 'iron_core' ? 0.2 : 0,
  }));
  const fine = Math.round(ask * 0.45);
  const quarantineFee = Math.round(ask * 0.12);
  return {
    day,
    truth,
    claimKg,
    ask,
    pieces,
    payoffs: {
      // Accept: pay the ask, keep the pieces. Dirty loads also draw the
      // printed hazmat fine and a reputation hit when the mill finds out.
      accept: {
        clean: { cash: -ask, rep: 2, xp: 30 },
        iron_core: { cash: -ask - fine, rep: -3, xp: 15 },
        oily: { cash: -ask - fine, rep: -3, xp: 15 },
      },
      // Quarantine: pay the printed holding fee, seller takes the load
      // back after inspection. Safe either way, small rep for diligence.
      quarantine: {
        clean: { cash: -quarantineFee, rep: 1, xp: 20 },
        iron_core: { cash: -quarantineFee, rep: 3, xp: 35 },
        oily: { cash: -quarantineFee, rep: 3, xp: 35 },
      },
      // Reject: free. Turning away a clean load costs goodwill; catching a
      // dirty one earns it.
      reject: {
        clean: { cash: 0, rep: -2, xp: 10 },
        iron_core: { cash: 0, rep: 4, xp: 40 },
        oily: { cash: 0, rep: 4, xp: 40 },
      },
    },
  };
}

/** Clue key suffix per test+truth; every clue is a true fact. */
export function hotClueKey(test: HotTestId, truth: HotTruth): string {
  return `jobs.clue.${test}.${truth}`;
}

/* ---------------- 2. Hauler Route ---------------- */

export interface HaulerRoute {
  id: 'farm' | 'mill' | 'county';
  fuel: number;
  pieces: Array<{ grade: MetalGradeId; weightKg: number; contaminationRate: number }>;
  totalKg: number;
  estResale: number;
}

const ROUTE_GRADES: Record<HaulerRoute['id'], MetalGradeId[]> = {
  farm: ['ferrous_steel', 'ferrous_steel', 'aluminum_sheet', 'engine_block'],
  mill: ['copper_pipe', 'brass_valve', 'stainless_steel', 'ferrous_steel'],
  county: ['aluminum_can', 'insulated_copper_wire', 'auto_battery', 'aluminum_sheet'],
};

export function haulerRoutesForDay(day: number, reputation: number): HaulerRoute[] {
  const scale = 1 + Math.min(1, Math.max(0, reputation) / 400);
  return (['farm', 'mill', 'county'] as const).map((id, i) => {
    const rnd = rngFor(day, 21 + i);
    const n = 4 + Math.floor(rnd() * 3); // 4–6 pieces, sealed
    const pieces = Array.from({ length: n }, () => {
      const grade = pick(rnd, ROUTE_GRADES[id]);
      return {
        grade,
        weightKg: Math.round((12 + rnd() * 30) * 10) / 10,
        contaminationRate: rnd() < 0.25 ? 0.1 : 0,
      };
    });
    const estResale = Math.round(
      pieces.reduce((sum, p) => sum + p.weightKg * MATERIAL_REGISTRY[p.grade].basePricePerKg * (1 - p.contaminationRate), 0)
    );
    return {
      id,
      fuel: Math.round((id === 'farm' ? 35 : id === 'mill' ? 70 : 50) * scale),
      pieces,
      totalKg: Math.round(pieces.reduce((s, p) => s + p.weightKg, 0)),
      estResale,
    };
  });
}

/* ---------------- 3. Scale Ticket Audit ---------------- */

export interface ScaleTicket {
  day: number;
  grossKg: number;
  tareKg: number;
  /** Net printed on the ticket (may be wrong). */
  ticketNetKg: number;
  pricePerKg: number;
  /** Cash actually paid on the ticket. */
  paid: number;
  /** Truth: what the net should have been, and the exact cash difference. */
  trueNetKg: number;
  /** paid − owed: negative = you were shorted, positive = overpaid. */
  diff: number;
  answer: AuditCall;
  /** Reward for a right call: recover |diff| when shorted, else a printed fee. */
  reward: number;
}

export function scaleTicketForDay(day: number, reputation: number): ScaleTicket {
  const rnd = rngFor(day, 31);
  const tareKg = 1800 + Math.floor(rnd() * 900);
  const trueNetKg = 220 + Math.floor(rnd() * 480);
  const grossKg = tareKg + trueNetKg;
  const pricePerKg = Math.round((1.6 + rnd() * 2.4) * 100) / 100;
  const kind = pick(rnd, ['correct', 'shorted', 'shorted', 'overpaid'] as const);
  const errorKg = kind === 'correct' ? 0 : 18 + Math.floor(rnd() * 60);
  const ticketNetKg = kind === 'shorted' ? trueNetKg - errorKg : trueNetKg + errorKg;
  const paid = Math.round(ticketNetKg * pricePerKg);
  const owed = Math.round(trueNetKg * pricePerKg);
  const diff = paid - owed;
  const scale = 1 + Math.min(1, Math.max(0, reputation) / 400);
  return {
    day,
    grossKg,
    tareKg,
    ticketNetKg,
    pricePerKg,
    paid,
    trueNetKg,
    diff,
    answer: kind,
    reward: kind === 'shorted' ? -diff : Math.round(40 * scale),
  };
}
