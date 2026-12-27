/**
 * Lane A hardening: deterministic seeded fuzz / property tests for the
 * corrupt-save sanitizer, economy invariants and prestige reset/keep.
 *
 * Every generator is mulberry32 with a fixed seed, so a failure reproduces
 * byte-for-byte. Invariants asserted throughout:
 *  - no NaN/Infinity ever survives a load or a payout/cost calculation;
 *  - payouts and costs are finite and never negative (no cash mint, no
 *    negative-cost refund);
 *  - difficulty multipliers are exactly the printed table;
 *  - prestige resets the run and keeps exactly the documented identity.
 */
import { beforeAll, beforeEach, describe, expect, it } from 'vitest';
import {
  computeSaveChecksum,
  createSavePayload,
  sanitizeSaveData,
  validateSavePayload,
  type SaveDataV11,
  type SavePayload,
} from '../saveSystem';
import {
  buildSaveData,
  calculateScaleSummary,
  estimateScalePayout,
  stateFromSaveData,
  useGameStore,
  SCALE_ZONE,
} from '../store';
import {
  DIFFICULTIES,
  applyCost,
  applyPayout,
  awardXp,
  difficultyDef,
  difficultyLine,
  difficultyPayoutBonus,
  formatMult,
  normalizeDifficulty,
  type DifficultyId,
} from '../difficulty';
import {
  MAX_PRESTIGE_LEVEL,
  applyPrestige,
  canPrestige,
  createInitialPrestige,
  legacySalePct,
  legacyStartCash,
  normalizePrestige,
  prestigeStarsRequired,
} from '../prestige';
import {
  MATERIAL_REGISTRY,
  computeEffectiveItemResaleValue,
  computeMaterialSpotPrice,
  type MetalGradeId,
} from '../materials';
import {
  UPGRADE_SPECS,
  applySaleToContracts,
  effectiveContractBonusPct,
  getUpgradeCost,
  GUIDE_STEP_REWARDS,
  settleExpiredContracts,
  type MillContract,
} from '../simulatorSystems';
import {
  LOAN_MAX,
  bulkLotForDay,
  createLoan,
  loanPaymentDue,
  applyLoanPayment,
  maintenanceContractCost,
  normalizeBulkLot,
  normalizeLoan,
} from '../yardOffice';
import { crewSortInterval, crewShiftWage, normalizeCrew } from '../yardCrew';
import {
  applyShiftStars,
  claimDailyBonus,
  dailyBonusFor,
  normalizeDailyStreak,
  normalizeYardRank,
  shiftQuotaTargets,
  shiftStarBonus,
  shiftStars,
  yardRankFor,
} from '../yardRank';
import {
  challengeBoostPctFor,
  claimDailyChallenge,
  dailyChallengeFor,
  normalizeChallengeMeta,
  normalizeDailyChallenge,
  type DailyChallengeDef,
} from '../dailyChallenge';
import { getCareerProgress, xpForLevel, xpToReachLevel } from '../career';
import {
  addSoldKg,
  bumpLifetime,
  createInitialLifetimeStats,
  normalizeLifetimeStats,
  normalizeProgression,
  syncProgression,
  type ProgressMetrics,
} from '../progression';
import { normalizeClaimedObjectives, syncObjectives, OBJECTIVES } from '../objectives';
import { PASS_PRODUCT_ID } from '../entitlements';
import entitlementsSrc from '../entitlements.ts?raw';
import machineModelsSrc from '../../scene/MachineModels.tsx?raw';

/* ------------------------------------------------------------------ */
/* Deterministic generators                                            */
/* ------------------------------------------------------------------ */

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), a | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
type Rnd = () => number;
const pick = <T,>(rnd: Rnd, xs: readonly T[]): T => xs[Math.floor(rnd() * xs.length)];
const int = (rnd: Rnd, lo: number, hi: number) => lo + Math.floor(rnd() * (hi - lo + 1));

/** Numbers a corrupt/hand-edited save or a poisoned ledger can carry. */
const JUNK_NUMBERS = [
  NaN, Infinity, -Infinity, 0, -0, -1, -0.01, 1e308, -1e308, 1e12 + 1,
  Number.MAX_SAFE_INTEGER, 1e-9, 0.004, 2.5, -99999, 1e9 + 7,
] as const;
const junkNumber = (rnd: Rnd): number =>
  rnd() < 0.55 ? pick(rnd, JUNK_NUMBERS) : (rnd() - 0.35) * 10 ** int(rnd, -2, 13);
const saneAmount = (rnd: Rnd): number => Math.round(rnd() * 200000) / 100;
const junkValue = (rnd: Rnd): unknown =>
  pick(rnd, [
    ...JUNK_NUMBERS, 'x', '', '999999', null, true, false, [], [1, 'a', NaN],
    {}, { nested: Infinity }, undefined,
  ] as unknown[]);

const finite = (n: unknown): n is number => typeof n === 'number' && Number.isFinite(n);
function expectFiniteNonNeg(n: number, cap = Number.MAX_SAFE_INTEGER) {
  // Throwing directly (not expect()) keeps thousands of fuzz iterations fast.
  if (!finite(n) || n < 0 || n > cap) {
    throw new Error(`expected finite 0..${cap}, got ${n}`);
  }
}
function deepNumbersFinite(value: unknown, path = 'data'): void {
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) throw new Error(`${path} = ${value} is not finite`);
    return;
  }
  if (Array.isArray(value)) value.forEach((v, i) => deepNumbersFinite(v, `${path}[${i}]`));
  else if (value && typeof value === 'object') {
    for (const [k, v] of Object.entries(value)) deepNumbersFinite(v, `${path}.${k}`);
  }
}

const GRADES = Object.keys(MATERIAL_REGISTRY) as MetalGradeId[];
const DIFF_IDS: DifficultyId[] = ['relaxed', 'standard', 'hard', 'baron'];

/* ------------------------------------------------------------------ */
/* Truthful constants that must not drift                              */
/* ------------------------------------------------------------------ */

describe('lane A: preserved truthful constants', () => {
  it('GLB machines are enabled with procedural fallback; the Yard Owner Pass stays yard_owner_pass $4.99', () => {
    expect(machineModelsSrc).toContain('export const GLB_MACHINES_ENABLED = true;');
    expect(PASS_PRODUCT_ID).toBe('yard_owner_pass');
    expect(entitlementsSrc).not.toContain('PASS_FALLBACK_PRICE'); // Play localized price only
  });
});

/* ------------------------------------------------------------------ */
/* Difficulty: exact printed multipliers, finite money                 */
/* ------------------------------------------------------------------ */

describe('lane A fuzz: difficulty multipliers are exact and money stays finite', () => {
  it('the table is exactly the printed payout/cost/XP multipliers', () => {
    expect(DIFFICULTIES.map((d) => [d.id, d.payoutMult, d.costMult, d.xpMult])).toEqual([
      ['relaxed', 1.2, 0.85, 1.1],
      ['standard', 1, 1, 1],
      ['hard', 0.9, 1.2, 1.3],
      ['baron', 0.8, 1.4, 1.6],
    ]);
    expect(difficultyLine('relaxed')).toBe('Payout ×1.20 · Costs ×0.85 · XP ×1.10');
    expect(difficultyLine('standard')).toBe('Payout ×1.00 · Costs ×1.00 · XP ×1.00');
    expect(difficultyLine('hard')).toBe('Payout ×0.90 · Costs ×1.20 · XP ×1.30');
    expect(difficultyLine('baron')).toBe('Payout ×0.80 · Costs ×1.40 · XP ×1.60');
    expect(formatMult(NaN)).toBe('×1.00');
    expect(formatMult(Infinity)).toBe('×1.00');
  });

  it('applyPayout/applyCost/awardXp/difficultyPayoutBonus never mint or overflow', () => {
    const rnd = mulberry32(0xa11ce);
    for (let i = 0; i < 500; i += 1) {
      const id = pick(rnd, DIFF_IDS);
      const def = difficultyDef(id);
      const amount = junkNumber(rnd);
      const payout = applyPayout(amount, id);
      const cost = applyCost(amount, id);
      const xp = awardXp(amount, id);
      const bonus = difficultyPayoutBonus(amount, id);
      expectFiniteNonNeg(payout, 1e12);
      expectFiniteNonNeg(cost, 1e12);
      expectFiniteNonNeg(xp, 1e9);
      expect(finite(bonus)).toBe(true);
      expect(Math.abs(bonus)).toBeLessThanOrEqual(1e12);
      if (!finite(amount) || amount <= 0) {
        expect(payout).toBe(0);
        expect(cost).toBe(0);
        expect(xp).toBe(0);
        expect(bonus).toBe(0);
      } else if (amount >= 0.01 && amount <= 1e6) {
        // Exact printed multiplier, rounded to cents / whole XP.
        expect(payout).toBe(Math.round(amount * def.payoutMult * 100) / 100);
        expect(cost).toBe(Math.max(0.01, Math.round(amount * def.costMult * 100) / 100));
        expect(xp).toBe(Math.max(1, Math.round(amount * def.xpMult)));
        expect(bonus).toBeCloseTo(amount * (def.payoutMult - 1), 9);
      }
      // A real (positive) cost never rounds down to free.
      if (finite(amount) && amount > 0) expect(cost).toBeGreaterThanOrEqual(0.01);
    }
    // Unknown tiers from a hand-edited save fall back to Standard, exactly.
    for (const raw of ['BARON', 'easy', '', null, undefined, 3, {}, ['baron']]) {
      expect(normalizeDifficulty(raw)).toBe('standard');
      expect(difficultyDef(raw as never).id).toBe('standard');
    }
  });
});

/* ------------------------------------------------------------------ */
/* Resale value / scale payout stack                                   */
/* ------------------------------------------------------------------ */

describe('lane A fuzz: resale value and the scale payout stack', () => {
  it('spot price and resale value are finite, non-negative and monotone in weight', () => {
    const rnd = mulberry32(0xb00b5);
    for (let i = 0; i < 400; i += 1) {
      const grade = pick(rnd, GRADES);
      const mults = Object.fromEntries(
        GRADES.map((g) => [g, junkNumber(rnd)])
      ) as Record<MetalGradeId, number>;
      const spot = computeMaterialSpotPrice(grade, mults);
      expectFiniteNonNeg(spot, 1e7);
      const value = computeEffectiveItemResaleValue(grade, junkNumber(rnd), mults, {
        sortedBonus: rnd() < 0.5,
        contaminationRate: junkNumber(rnd),
        contaminationType: pick(rnd, ['none', 'oil_grease', 'iron_core', 'insulation_coat'] as const),
        compressionQualityPct: junkNumber(rnd),
        partConditionPct: junkNumber(rnd),
        ingotPurityPct: junkNumber(rnd),
        wireCondition: pick(rnd, ['clean_wire', 'mixed_wire', 'heavy_insulated', 'damaged_contaminated'] as const),
      });
      expectFiniteNonNeg(value, 1e12);
      // Sane inputs: heavier never pays less, clean never pays less than dirty.
      const clean = { [grade]: 1 } as Record<MetalGradeId, number>;
      const w = saneAmount(rnd) / 10 + 0.1;
      const light = computeEffectiveItemResaleValue(grade, w, clean, {});
      const heavy = computeEffectiveItemResaleValue(grade, w * 2, clean, {});
      expect(heavy).toBeGreaterThanOrEqual(light);
      expect(computeEffectiveItemResaleValue(grade, w, clean, { contaminationRate: 0 }))
        .toBeGreaterThanOrEqual(
          computeEffectiveItemResaleValue(grade, w, clean, { contaminationRate: 0.5 })
        );
      expect(computeEffectiveItemResaleValue(grade, 0, clean, {})).toBe(0);
      expect(computeEffectiveItemResaleValue(grade, -5, clean, {})).toBe(0);
    }
  });

  it('calculateScaleSummary + estimateScalePayout stay finite/non-negative; customer scrap pays $0', () => {
    const rnd = mulberry32(0x5ca1e);
    for (let i = 0; i < 400; i += 1) {
      const items = Array.from({ length: int(rnd, 0, 8) }, (_, k) => ({
        id: `fuzz-${k}`,
        grade: pick(rnd, GRADES),
        weightKg: junkNumber(rnd),
        position: [0, 0, 0] as [number, number, number],
        rotationY: 0,
        zone: pick(rnd, ['scale', 'yard', 'bin'] as const),
        sortedBonus: rnd() < 0.5,
        owner: pick(rnd, ['player', 'customer_offer'] as const),
        contaminationRate: junkNumber(rnd),
      }));
      const mults = Object.fromEntries(
        GRADES.map((g) => [g, junkNumber(rnd)])
      ) as Record<MetalGradeId, number>;
      const summary = calculateScaleSummary(items as never, mults);
      expectFiniteNonNeg(summary.estimatedValue, 1e13);
      expect(finite(summary.totalWeightKg)).toBe(true);
      expect(finite(summary.playerWeightKg)).toBe(true);
      const estimate = estimateScalePayout({
        items: items as never,
        marketMultipliers: mults,
        contracts: [],
        marketingLevel: junkNumber(rnd),
        totalStars: junkNumber(rnd),
        prestigeLevel: junkNumber(rnd),
        xp: junkNumber(rnd),
        dailyChallenge: null,
        dailyChallengeMeta: { completedDate: null, streak: 0, best: 0, totalCompleted: 0 },
        difficulty: pick(rnd, DIFF_IDS),
      });
      expectFiniteNonNeg(estimate, 1e13);
      // Only a customer's unbought lot on the deck: no payout at all.
      const customerOnly = items.map((it) => ({ ...it, zone: 'scale' as const, owner: 'customer_offer' as const }));
      expect(calculateScaleSummary(customerOnly as never, mults).estimatedValue).toBe(0);
      expect(estimateScalePayout({
        items: customerOnly as never, marketMultipliers: mults, contracts: [],
        marketingLevel: 0, totalStars: 0, prestigeLevel: 0, xp: 0,
        dailyChallenge: null,
        dailyChallengeMeta: { completedDate: null, streak: 0, best: 0, totalCompleted: 0 },
      })).toBe(0);
    }
  });

  it('contract bonuses (completion + expiry) never mint or go NaN', () => {
    const rnd = mulberry32(0xc047ac7);
    for (let i = 0; i < 400; i += 1) {
      const contracts: MillContract[] = Array.from({ length: int(rnd, 0, 5) }, (_, k) => ({
        id: `c${k}`, buyerName: 'Mill', title: 'Order',
        targetGrade: pick(rnd, GRADES),
        targetKg: junkNumber(rnd), deliveredKg: junkNumber(rnd),
        bonusPct: junkNumber(rnd), repReward: junkNumber(rnd),
        daysLeft: int(rnd, -2, 5), completed: rnd() < 0.3,
      }));
      const sold = Array.from({ length: int(rnd, 0, 5) }, (_, k) => ({
        id: `s${k}`, grade: pick(rnd, GRADES), weightKg: junkNumber(rnd),
        position: [0, 0, 0], rotationY: 0, zone: 'scale', sortedBonus: false,
      }));
      const mults = Object.fromEntries(
        GRADES.map((g) => [g, junkNumber(rnd)])
      ) as Record<MetalGradeId, number>;
      const marketing = junkNumber(rnd);
      const extra = junkNumber(rnd);
      const done = applySaleToContracts(contracts, sold as never, mults, marketing, extra);
      expectFiniteNonNeg(done.bonusCash, 1e12);
      expectFiniteNonNeg(done.bonusRep, 1e6);
      const expired = settleExpiredContracts(contracts, mults, marketing, extra);
      expectFiniteNonNeg(expired.bonusCash, 1e12);
      expectFiniteNonNeg(effectiveContractBonusPct(junkNumber(rnd), marketing, extra), 10000);
      for (const spec of UPGRADE_SPECS) {
        expectFiniteNonNeg(getUpgradeCost(spec, junkNumber(rnd)), 1e9);
      }
    }
  });
});

/* ------------------------------------------------------------------ */
/* Loan / bulk lot / maintenance / crew                                */
/* ------------------------------------------------------------------ */

describe('lane A fuzz: loan, bulk lot, maintenance, crew', () => {
  it('loans only exist inside the printed terms and always amortise to zero', () => {
    const rnd = mulberry32(0x10a4);
    for (let i = 0; i < 500; i += 1) {
      const amount = junkNumber(rnd);
      const loan = createLoan(amount);
      if (loan) {
        expect(loan.principal).toBeGreaterThanOrEqual(1000);
        expect(loan.principal).toBeLessThanOrEqual(LOAN_MAX);
        expect(loan.owed).toBe(Math.round(loan.principal * 1.12));
        expect(loan.paymentPerShift).toBeGreaterThan(0);
      } else {
        expect(!finite(amount) || Math.round(amount) < 1000 || Math.round(amount) > LOAN_MAX).toBe(true);
      }
      const restored = normalizeLoan({
        principal: junkNumber(rnd), owed: junkNumber(rnd), paymentPerShift: junkNumber(rnd),
      });
      if (restored) {
        expect(restored.principal).toBeLessThanOrEqual(LOAN_MAX);
        expect(restored.owed).toBeGreaterThan(0);
        expect(restored.owed).toBeLessThanOrEqual(Math.ceil(LOAN_MAX * 1.12));
        expect(restored.paymentPerShift).toBeGreaterThanOrEqual(5);
        expect(loanPaymentDue(restored)).toBeLessThanOrEqual(restored.owed);
        // Payments strictly shrink the debt; the $5 minimum payment bounds
        // the term, so it always terminates.
        expect(loanPaymentDue(restored)).toBeGreaterThanOrEqual(Math.min(5, restored.owed));
        let cur: typeof restored | null = restored;
        for (let steps = 0; cur && steps < 25; steps += 1) {
          const next = applyLoanPayment(cur);
          if (next) expect(next.owed).toBeLessThan(cur.owed);
          cur = next;
        }
      }
    }
    expect(normalizeLoan(null)).toBeNull();
    expect(normalizeLoan({ principal: 4000, owed: 1e308, paymentPerShift: 1e308 })!.owed)
      .toBeLessThanOrEqual(Math.ceil(LOAN_MAX * 1.12));
  });

  it('bulk lots recompute totals and can never be free or negative', () => {
    const rnd = mulberry32(0xb017);
    for (let i = 0; i < 400; i += 1) {
      const day = junkNumber(rnd);
      const lot = bulkLotForDay(day, junkNumber(rnd));
      expect(lot.price).toBeGreaterThan(0);
      expectFiniteNonNeg(lot.estimatedResale, 1e9);
      expect(lot.day).toBeGreaterThanOrEqual(1);
      expect(lot.day).toBeLessThanOrEqual(1_000_000);
      expect(lot.pieces.every((p) => p.weightKg > 0 && p.contaminationRate >= 0)).toBe(true);
      expect(bulkLotForDay(day, 10)).toEqual(bulkLotForDay(day, 10)); // seeded, deterministic

      const restored = normalizeBulkLot({
        id: 'x', day: junkNumber(rnd), title: 't', price: junkNumber(rnd),
        pieces: Array.from({ length: int(rnd, 0, 6) }, () => ({
          grade: pick(rnd, [...GRADES, 'nope' as MetalGradeId]),
          weightKg: junkNumber(rnd), contaminationRate: junkNumber(rnd),
        })),
        totalWeightKg: 1e308, estimatedResale: 1e308, dirtyPieces: 99,
      });
      if (restored) {
        expect(restored.price).toBeGreaterThan(0);
        expect(restored.price).toBeLessThanOrEqual(100000);
        expect(restored.day).toBeLessThanOrEqual(1_000_000);
        expect(restored.pieces.every((p) => p.weightKg > 0)).toBe(true);
        const recomputed = Math.round(restored.pieces.reduce((a, p) => a + p.weightKg, 0) * 10) / 10;
        expect(restored.totalWeightKg).toBe(recomputed);
        expectFiniteNonNeg(restored.estimatedResale, 1e9);
      }
    }
    // A piece that rounds to 0.0 kg must not survive as a free lot filler.
    expect(normalizeBulkLot({
      price: 100, pieces: [{ grade: 'ferrous_steel', weightKg: 0.04, contaminationRate: 0 }],
    })).toBeNull();
  });

  it('maintenance cost and crew maths stay finite and non-negative', () => {
    const rnd = mulberry32(0x9a17);
    for (let i = 0; i < 500; i += 1) {
      const conditions = Array.from({ length: int(rnd, 0, 6) }, () => junkNumber(rnd));
      expectFiniteNonNeg(maintenanceContractCost(conditions), 1e6);
      expectFiniteNonNeg(crewSortInterval(junkNumber(rnd), { hired: rnd() < 0.5, hiredDay: null }), 1e9);
      const crew = normalizeCrew({ hired: junkValue(rnd), hiredDay: junkNumber(rnd) });
      expect(typeof crew.hired).toBe('boolean');
      expect(crew.hiredDay === null || (crew.hiredDay >= 1 && crew.hiredDay <= 1_000_000)).toBe(true);
      expect(crewShiftWage(crew)).toBe(crew.hired ? 55 : 0);
    }
    expect(maintenanceContractCost([100, 100])).toBe(0);
    expect(maintenanceContractCost([0])).toBe(400);
    expect(maintenanceContractCost([NaN])).toBe(0);
  });
});

/* ------------------------------------------------------------------ */
/* Career / yard rank / daily bonus / challenge                        */
/* ------------------------------------------------------------------ */

describe('lane A fuzz: career, yard rank, daily bonus, challenge', () => {
  it('career progress is bounded for any XP total', () => {
    const rnd = mulberry32(0xca2ee2);
    for (let i = 0; i < 500; i += 1) {
      const p = getCareerProgress(junkNumber(rnd));
      expect(p.level).toBeGreaterThanOrEqual(1);
      expect(p.level).toBeLessThanOrEqual(500);
      expectFiniteNonNeg(p.xpIntoLevel, 1e9);
      expectFiniteNonNeg(p.xpToNextLevel, 1e9);
      expect(p.levelProgressPct).toBeGreaterThanOrEqual(0);
      expect(p.levelProgressPct).toBeLessThanOrEqual(1);
      expect(p.payoutBonusPct).toBeGreaterThanOrEqual(0);
      expect(p.payoutBonusPct).toBeLessThanOrEqual(0.24);
      expectFiniteNonNeg(xpForLevel(junkNumber(rnd)), 1e7);
      expectFiniteNonNeg(xpToReachLevel(junkNumber(rnd)), 1e9);
    }
    expect(getCareerProgress(0).level).toBe(1);
    expect(getCareerProgress(Infinity).xpIntoLevel).toBeLessThanOrEqual(1e9);
  });

  it('quota stars, star bonus and rank steps never pay twice or go NaN', () => {
    const rnd = mulberry32(0x57a25);
    for (let i = 0; i < 500; i += 1) {
      const targets = shiftQuotaTargets(junkNumber(rnd),
        Array.from({ length: int(rnd, 0, 6) }, () => junkNumber(rnd)));
      expect(targets[0]).toBeGreaterThan(0);
      expect(targets[1]).toBe(targets[0] * 3);
      expect(targets[2]).toBe(targets[0] * 6);
      const stars = shiftStars(junkNumber(rnd), junkNumber(rnd), []);
      expect([0, 1, 2, 3]).toContain(stars);
      const bonus = shiftStarBonus(junkNumber(rnd), junkNumber(rnd));
      expectFiniteNonNeg(bonus.cash, 10000);
      expectFiniteNonNeg(bonus.xp, 1000);

      const state = normalizeYardRank({
        totalStars: junkNumber(rnd), claimed: junkValue(rnd),
        lastShiftStars: junkNumber(rnd), bestShiftStars: junkNumber(rnd),
        profitableStreak: junkNumber(rnd), bestShiftProfit: junkNumber(rnd),
        recentGross: Array.from({ length: 8 }, () => junkNumber(rnd)),
      });
      expect(state.totalStars).toBeLessThanOrEqual(1_000_000);
      expect(state.profitableStreak!).toBeLessThanOrEqual(1_000_000);
      expectFiniteNonNeg(state.bestShiftProfit!, 1e12);
      expect(state.recentGross!.every((g) => finite(g) && g >= 0 && g <= 1e12)).toBe(true);
      expect(state.claimed).toContain('backlot');
      expect(new Set(state.claimed).size).toBe(state.claimed.length);

      const step = applyShiftStars(state, junkNumber(rnd), junkNumber(rnd), junkNumber(rnd));
      expect(step.state.totalStars).toBeGreaterThanOrEqual(state.totalStars);
      expect(step.state.totalStars - state.totalStars).toBeLessThanOrEqual(3);
      expectFiniteNonNeg(step.state.bestShiftProfit!, 1e12);
      expect(step.state.recentGross!.every((g) => finite(g) && g >= 0 && g <= 1e12)).toBe(true);
      // A rank reward is paid once: re-applying cannot re-list it.
      const again = applyShiftStars(step.state, 0, 0, 0);
      expect(again.newRanks).toEqual([]);
      expect(yardRankFor(junkNumber(rnd)).rank).toBeDefined();
    }
    expect(shiftStarBonus(NaN, NaN)).toEqual({ cash: 0, xp: 0 });
    expect(shiftQuotaTargets(NaN)).toEqual(shiftQuotaTargets(1));
  });

  it('daily bonus and daily challenge pay bounded cash, once per day', () => {
    const rnd = mulberry32(0xda117);
    for (let i = 0; i < 400; i += 1) {
      const streakState = normalizeDailyStreak({
        lastClaimDate: pick(rnd, ['2026-12-25', '2026-02-31', 'junk', null, 42]),
        streak: junkNumber(rnd), best: junkNumber(rnd),
      });
      expect(streakState.streak).toBeLessThanOrEqual(1_000_000);
      expect(streakState.best).toBeLessThanOrEqual(1_000_000);
      expect(streakState.best).toBeGreaterThanOrEqual(streakState.streak);
      const bonus = dailyBonusFor(junkNumber(rnd));
      expectFiniteNonNeg(bonus.cash, 300);
      expectFiniteNonNeg(bonus.xp, 100);
      const claimed = claimDailyBonus(streakState, new Date(2026, 11, 26, 12));
      if (claimed) {
        expectFiniteNonNeg(claimed.cash, 300);
        expect(claimDailyBonus(claimed.state, new Date(2026, 11, 26, 18))).toBeNull();
      }

      const meta = normalizeChallengeMeta({
        completedDate: pick(rnd, ['2026-12-25', '2026-02-31', 'junk', null]),
        streak: junkNumber(rnd), best: junkNumber(rnd), totalCompleted: junkNumber(rnd),
      });
      expect(meta.streak).toBeLessThanOrEqual(1_000_000);
      expect(meta.totalCompleted).toBeLessThanOrEqual(1_000_000);
      const def: DailyChallengeDef = {
        ...dailyChallengeFor('2026-12-26', int(rnd, 1, 40)),
        target: Math.abs(junkNumber(rnd)) + 1,
        boostPct: junkNumber(rnd),
        rewardCash: junkNumber(rnd),
        rewardXp: junkNumber(rnd),
      };
      const boost = challengeBoostPctFor(def, pick(rnd, GRADES));
      expectFiniteNonNeg(boost, 0.25);
      const paid = claimDailyChallenge(def, meta,
        { grossSales: 1e12, kgSold: 1e12, itemsSold: 1e12 }, '2026-12-26');
      if (paid) {
        expectFiniteNonNeg(paid.cash, 100000 + 175);
        expectFiniteNonNeg(paid.xp, 10000);
        expect(claimDailyChallenge(def, paid.meta,
          { grossSales: 1e12, kgSold: 1e12, itemsSold: 1e12 }, '2026-12-26')).toBeNull();
      }
      const restored = normalizeDailyChallenge(
        { ...def, date: '2026-12-26' }, '2026-12-26', 5);
      expect(restored.rewardCash).toBeGreaterThanOrEqual(0);
      expect(restored.rewardCash).toBeLessThanOrEqual(100000);
      expect(restored.boostPct).toBeGreaterThanOrEqual(0);
      expect(restored.boostPct).toBeLessThanOrEqual(25);
    }
  });
});

/* ------------------------------------------------------------------ */
/* Progression / objectives: rewards pay once                          */
/* ------------------------------------------------------------------ */

const saneMetrics = (rnd: Rnd): ProgressMetrics => ({
  kgSold: saneAmount(rnd), salesCount: int(rnd, 0, 500), copperKgSold: saneAmount(rnd),
  aluminumKgSold: saneAmount(rnd), ferrousKgSold: saneAmount(rnd),
  wireStrippedKg: saneAmount(rnd), balesMade: int(rnd, 0, 100),
  shellsCrushed: int(rnd, 0, 100), foundryBatches: int(rnd, 0, 100),
  lotsBought: int(rnd, 0, 200), carsBought: int(rnd, 0, 100),
  partsPulled: int(rnd, 0, 500), millContractsDone: int(rnd, 0, 100),
  dailyJobsDone: int(rnd, 0, 100), dayNumber: int(rnd, 1, 60),
  cash: saneAmount(rnd), careerLevel: int(rnd, 1, 40), upgradeLevels: int(rnd, 0, 30),
});

describe('lane A fuzz: progression and objective rewards pay exactly once', () => {
  it('normalizeProgression caps jobs/rewards and dedupes achievements', () => {
    const rnd = mulberry32(0x9206);
    for (let i = 0; i < 400; i += 1) {
      const metrics = saneMetrics(rnd);
      const jobs = Array.from({ length: int(rnd, 0, 12) }, (_, k) => ({
        id: `j${k}`, kind: 'sales', metric: 'salesCount', label: 'Sell', hint: 'hint',
        target: Math.abs(junkNumber(rnd)) + 0.1, baseline: Math.abs(junkNumber(rnd)),
        rewardCash: Math.abs(junkNumber(rnd)), rewardXp: Math.abs(junkNumber(rnd)),
        completed: rnd() < 0.5,
      }));
      const prog = normalizeProgression({
        dailyJobs: { day: metrics.dayNumber, jobs },
        achievements: [
          { id: 'first_sale', day: junkNumber(rnd) },
          { id: 'first_sale', day: 2 },
          { id: 'not-real', day: 1 },
          { id: 'first_sale', day: NaN },
        ],
      }, metrics);
      expect(prog.dailyJobs.jobs.length).toBeLessThanOrEqual(3);
      for (const j of prog.dailyJobs.jobs) {
        expectFiniteNonNeg(j.rewardCash, 1000);
        expectFiniteNonNeg(j.rewardXp, 500);
        expect(j.target).toBeGreaterThan(0);
      }
      const ids = prog.achievements.map((a) => a.id);
      expect(new Set(ids).size).toBe(ids.length);
      expect(prog.achievements.every((a) => finite(a.day) && a.day >= 0 && a.day <= 1_000_000)).toBe(true);
      // Sync pays a bounded amount, and an immediate re-sync pays nothing.
      const first = syncProgression(prog, metrics);
      expectFiniteNonNeg(first.cashReward, 3 * 1000);
      expectFiniteNonNeg(first.xpReward, 3 * 500 + 10000);
      const second = syncProgression(first.progression, metrics);
      expect(second.cashReward).toBe(0);
      expect(second.xpReward).toBe(0);
    }
  });

  it('lifetime counters and claimed objectives stay bounded and deduped', () => {
    const rnd = mulberry32(0x11fe);
    for (let i = 0; i < 500; i += 1) {
      const life = normalizeLifetimeStats({
        kgSoldByFamily: { copper: junkNumber(rnd), aluminum: junkNumber(rnd) },
        lotsBought: junkNumber(rnd), carsBought: junkNumber(rnd),
        partsPulled: junkNumber(rnd), millContractsDone: junkNumber(rnd),
        dailyJobsDone: junkNumber(rnd), handlerCycles: junkNumber(rnd),
      });
      deepNumbersFinite(life);
      for (const v of Object.values(life.kgSoldByFamily)) expectFiniteNonNeg(v, 1e9);
      expectFiniteNonNeg(life.lotsBought, 1e9);
      const added = addSoldKg(createInitialLifetimeStats(),
        [{ grade: pick(rnd, GRADES), weightKg: junkNumber(rnd) }]);
      deepNumbersFinite(added);
      for (const v of Object.values(added.kgSoldByFamily)) expectFiniteNonNeg(v, 1e9);
      const bumped = bumpLifetime(life, { lotsBought: junkNumber(rnd) });
      expectFiniteNonNeg(bumped.lotsBought, 1e9 + 1e9);

      const claimed = normalizeClaimedObjectives([
        ...OBJECTIVES.slice(0, 3).map((o) => ({ id: o.id, day: junkNumber(rnd) })),
        { id: OBJECTIVES[0].id, day: 1 }, { id: 'nope', day: 1 }, 'junk', null,
      ]);
      expect(new Set(claimed.map((c) => c.id)).size).toBe(claimed.length);
      expect(claimed.every((c) => c.day >= 0 && c.day <= 1_000_000)).toBe(true);
      const metrics = saneMetrics(rnd);
      const first = syncObjectives(metrics, claimed);
      expectFiniteNonNeg(first.cashReward, 100000);
      const second = syncObjectives(metrics, first.claimed);
      expect(second.cashReward).toBe(0);
      expect(second.xpReward).toBe(0);
    }
  });
});

/* ------------------------------------------------------------------ */
/* Prestige (pure)                                                     */
/* ------------------------------------------------------------------ */

describe('lane A fuzz: prestige thresholds, caps and banking', () => {
  it('normalize/apply/canPrestige never exceed the legacy cap or go NaN', () => {
    const rnd = mulberry32(0x12e5716e);
    for (let i = 0; i < 400; i += 1) {
      const state = normalizePrestige({
        level: junkNumber(rnd), legacyStars: junkNumber(rnd),
        runs: junkNumber(rnd), lastPrestigeDay: junkNumber(rnd),
      });
      expect(state.level).toBeGreaterThanOrEqual(0);
      expect(state.level).toBeLessThanOrEqual(MAX_PRESTIGE_LEVEL);
      expect(state.runs).toBeLessThanOrEqual(MAX_PRESTIGE_LEVEL);
      expectFiniteNonNeg(state.legacyStars, 10_000_000);
      expect(state.lastPrestigeDay === null ||
        (state.lastPrestigeDay >= 1 && state.lastPrestigeDay <= 1_000_000)).toBe(true);

      const required = prestigeStarsRequired(junkNumber(rnd));
      expect(required).toBeGreaterThanOrEqual(15);
      expect(required).toBeLessThanOrEqual(15 + MAX_PRESTIGE_LEVEL * 5);
      expect(legacySalePct(junkNumber(rnd))).toBeGreaterThanOrEqual(0);
      expect(legacySalePct(junkNumber(rnd))).toBeLessThanOrEqual(3);
      expect(legacyStartCash(junkNumber(rnd))).toBeGreaterThanOrEqual(1200);
      expect(legacyStartCash(junkNumber(rnd))).toBeLessThanOrEqual(1200 + MAX_PRESTIGE_LEVEL * 400);

      const stars = junkNumber(rnd);
      expect(canPrestige(state, stars)).toBe(
        state.level < MAX_PRESTIGE_LEVEL && finite(stars) && Math.floor(stars) >= prestigeStarsRequired(state.level));
      const next = applyPrestige(state, stars, junkNumber(rnd));
      expect(next.level).toBe(Math.min(MAX_PRESTIGE_LEVEL, state.level + 1));
      expect(next.runs).toBe(Math.min(MAX_PRESTIGE_LEVEL, state.runs + 1));
      expect(next.legacyStars).toBeGreaterThanOrEqual(state.legacyStars);
      expectFiniteNonNeg(next.legacyStars, 10_000_000);
      expect(next.lastPrestigeDay!).toBeGreaterThanOrEqual(1);
      expect(next.lastPrestigeDay!).toBeLessThanOrEqual(1_000_000);
      // The applied state is already normalized (reload cannot change it).
      expect(normalizePrestige(next)).toEqual(next);
    }
    // Exact ladder.
    expect(prestigeStarsRequired(0)).toBe(15);
    expect(prestigeStarsRequired(MAX_PRESTIGE_LEVEL)).toBe(265);
    expect(legacySalePct(1)).toBeCloseTo(0.06, 10);
    expect(legacyStartCash(1)).toBe(1600);
    expect(canPrestige(createInitialPrestige(), Infinity)).toBe(false);
    expect(canPrestige(createInitialPrestige(), NaN)).toBe(false);
  });
});

/* ------------------------------------------------------------------ */
/* Corrupt-save sanitizer fuzz                                         */
/* ------------------------------------------------------------------ */

function leafPaths(value: unknown, path: (string | number)[] = [], out: (string | number)[][] = []) {
  if (Array.isArray(value)) value.forEach((v, i) => leafPaths(v, [...path, i], out));
  else if (value && typeof value === 'object') {
    for (const [k, v] of Object.entries(value)) leafPaths(v, [...path, k], out);
  } else if (path.length > 0) out.push(path);
  return out;
}
function setPath(root: Record<string, unknown>, path: (string | number)[], value: unknown) {
  let cur: Record<string, unknown> = root;
  for (const key of path.slice(0, -1)) {
    const next = cur[key as never] as Record<string, unknown>;
    if (!next || typeof next !== 'object') return; // parent already replaced by junk
    cur = next;
  }
  cur[path[path.length - 1] as never] = value as never;
}
const crafted = (data: unknown): SavePayload => ({
  schemaVersion: 11,
  savedAtIso: '2026-12-26T00:00:00.000Z',
  checksum: computeSaveChecksum(data),
  data: data as SaveDataV11,
});

describe('lane A fuzz: corrupt-save sanitizer', () => {
  let base: SaveDataV11;
  beforeAll(async () => {
    await useGameStore.getState().resetNewGame({ eraseStored: false });
    useGameStore.setState({ initialized: true });
    base = buildSaveData(useGameStore.getState());
  });

  it('a well-formed save round-trips unchanged (same reference, same checksum)', () => {
    const payload = createSavePayload(structuredClone(base));
    const validated = validateSavePayload(structuredClone(payload));
    expect(validated).not.toBeNull();
    expect(validated!.data).toEqual(base);
    expect(validated!.checksum).toBe(payload.checksum);
    expect(sanitizeSaveData(structuredClone(base))).toEqual(base);
  });

  it('seeded mutations (NaN/Infinity/negative/huge/wrong types) load bounded or not at all', () => {
    const rnd = mulberry32(0x5a7e);
    const paths = leafPaths(base);
    let loaded = 0;
    let rejected = 0;
    for (let i = 0; i < 300; i += 1) {
      const data = structuredClone(base) as unknown as Record<string, unknown>;
      const mutations = int(rnd, 1, 6);
      for (let m = 0; m < mutations; m += 1) {
        if (rnd() < 0.12) {
          // Whole-subtree replacement.
          const key = pick(rnd, Object.keys(data));
          data[key] = junkValue(rnd);
        } else {
          setPath(data, pick(rnd, paths), junkValue(rnd));
        }
      }
      const validated = validateSavePayload(crafted(data));
      if (!validated) { rejected += 1; continue; }
      loaded += 1;
      const d = validated.data;
      deepNumbersFinite(d);
      expect(Math.abs(d.cash)).toBeLessThanOrEqual(1e12);
      expectFiniteNonNeg(d.xp, 1e9);
      expectFiniteNonNeg(d.reputation, 1e6);
      expect(d.dayNumber).toBeGreaterThanOrEqual(1);
      expect(d.dayNumber).toBeLessThanOrEqual(1_000_000);
      expectFiniteNonNeg(d.totalKgSold, 1e12);
      expectFiniteNonNeg(d.totalSalesCount, 1e9);
      if (d.shiftStartXp !== undefined) expectFiniteNonNeg(d.shiftStartXp, 1e9);
      expect(DIFF_IDS).toContain(d.difficulty);
      for (const item of d.items) {
        expect(item.weightKg).toBeGreaterThan(0);
        expect(item.weightKg).toBeLessThanOrEqual(100_000);
        if (item.contaminationRate !== undefined) {
          expect(item.contaminationRate).toBeGreaterThanOrEqual(0);
          expect(item.contaminationRate).toBeLessThanOrEqual(1);
        }
      }
      for (const v of Object.values(d.upgrades)) {
        expect(v).toBeGreaterThanOrEqual(0);
        expect(v).toBeLessThanOrEqual(99);
      }
      for (const v of Object.values(d.marketMultipliers)) {
        expect(v).toBeGreaterThanOrEqual(0.1);
        expect(v).toBeLessThanOrEqual(10);
      }
      // Machine ledgers that feed collect/sell paths.
      expect(d.wireStripper.conditionPct).toBeGreaterThanOrEqual(0);
      expect(d.wireStripper.conditionPct).toBeLessThanOrEqual(100);
      expect(d.wireStripper.progress).toBeGreaterThanOrEqual(0);
      expect(d.wireStripper.progress).toBeLessThanOrEqual(1);
      expectFiniteNonNeg(d.wireStripper.uncollectedCopperKg, 100_000);
      expectFiniteNonNeg(d.wireStripper.uncollectedInsulationKg, 100_000);
      expectFiniteNonNeg(d.wireStripper.totalProcessedKg, 1e9);
      expectFiniteNonNeg(d.wireStripper.totalPowerCostPaid, 1e12);
      for (const machine of [d.hydraulicBaler, d.vehicleCrusher, d.foundry, d.forklift]) {
        expect(machine.conditionPct).toBeGreaterThanOrEqual(0);
        expect(machine.conditionPct).toBeLessThanOrEqual(100);
      }
      expectFiniteNonNeg(d.vehicleCrusher.currentPressurePsi, 10000);
      expectFiniteNonNeg(d.vehicleCrusher.totalShellsCrushed, 1e9);
      expectFiniteNonNeg(d.vehicleCrusher.totalCrushedKg, 1e9);
      expectFiniteNonNeg(d.vehicleCrusher.totalEnergyCostPaid, 1e12);
      for (const v of Object.values(d.dailyStats)) expectFiniteNonNeg(v, 1e12);
      for (const c of d.contracts) {
        expect(c.bonusPct).toBeGreaterThanOrEqual(0);
        expect(c.bonusPct).toBeLessThanOrEqual(100);
        expectFiniteNonNeg(c.repReward, 1000);
        expect(c.targetKg).toBeGreaterThanOrEqual(1);
        expect(c.targetKg).toBeLessThanOrEqual(100_000);
      }
      if (d.endOfDaySummary) {
        deepNumbersFinite(d.endOfDaySummary);
        expect(Math.abs(d.endOfDaySummary.netProfit)).toBeLessThanOrEqual(1e12);
        expect(Math.abs(d.endOfDaySummary.grossSales)).toBeLessThanOrEqual(1e12);
        if (d.endOfDaySummary.stars !== undefined) {
          expect(d.endOfDaySummary.stars).toBeGreaterThanOrEqual(0);
          expect(d.endOfDaySummary.stars).toBeLessThanOrEqual(3);
        }
      }
      // Sanitizing is idempotent and the checksum covers the repaired data
      // (checked on a stride; it is the expensive part of the loop).
      if (i % 10 === 0) {
        expect(sanitizeSaveData(structuredClone(d))).toEqual(d);
        expect(validated.checksum).toBe(computeSaveChecksum(d));
        expect(validateSavePayload(createSavePayload(structuredClone(d)))!.data).toEqual(d);
      }

      // The live state built from it is bounded too (second defence layer).
      const s = stateFromSaveData(structuredClone(d));
      expectFiniteNonNeg(s.cash!, 1e12);
      expectFiniteNonNeg(s.xp!, 1e9);
      expectFiniteNonNeg(s.reputation!, 1e6);
      expect(s.dayNumber!).toBeLessThanOrEqual(1_000_000);
      expect(s.prestige!.level).toBeLessThanOrEqual(MAX_PRESTIGE_LEVEL);
      expectFiniteNonNeg(s.prestige!.legacyStars, 10_000_000);
      expect(s.yardRank!.totalStars).toBeLessThanOrEqual(1_000_000);
      expectFiniteNonNeg(s.yardRank!.bestShiftProfit!, 1e12);
      if (s.loan) {
        expect(s.loan.owed).toBeLessThanOrEqual(Math.ceil(LOAN_MAX * 1.12));
        expect(s.loan.principal).toBeLessThanOrEqual(LOAN_MAX);
      }
      expect(s.bulkLot!.price).toBeGreaterThan(0);
      expect(s.bulkLot!.pieces.every((p) => p.weightKg > 0)).toBe(true);
      expect(s.dailyStreak!.streak).toBeLessThanOrEqual(1_000_000);
      expect(s.dailyChallengeMeta!.totalCompleted).toBeLessThanOrEqual(1_000_000);
      expect(s.progression!.dailyJobs.jobs.length).toBeLessThanOrEqual(3);
      for (const v of Object.values(s.lifetimeStats!.kgSoldByFamily)) {
        expectFiniteNonNeg(v, 1e9);
      }
      expect(s.shiftTimeRemainingSec!).toBeGreaterThanOrEqual(0);
      expect(s.shiftTimeRemainingSec!).toBeLessThanOrEqual(240);
      for (const spec of UPGRADE_SPECS) {
        expect(s.upgrades![spec.id]).toBeLessThanOrEqual(spec.maxLevel);
      }
    }
    // The fuzzer must actually exercise both paths, not vacuously pass.
    expect(loaded).toBeGreaterThan(150);
    expect(rejected).toBeGreaterThan(0);
  });

  it('targeted corruptions: wire tray, loan, prestige and ledger cannot mint', () => {
    const data = structuredClone(base);
    data.wireStripper = {
      ...data.wireStripper, conditionPct: -500, progress: 99,
      uncollectedCopperKg: 1e308, uncollectedInsulationKg: -10,
      totalProcessedKg: Infinity, totalPowerCostPaid: -5,
    };
    data.reputation = 1e308;
    data.dayNumber = 1e308;
    data.dailyStats = { ...data.dailyStats, grossSales: 1e308 };
    data.loan = { principal: 1e308, owed: 1e308, paymentPerShift: 1e308 };
    data.prestige = { level: 9999, legacyStars: 1e308, runs: 9999, lastPrestigeDay: 1e308 };
    data.yardRank = {
      totalStars: 1e308, claimed: [], lastShiftStars: 99, bestShiftStars: 99,
      profitableStreak: 1e308, bestShiftProfit: 1e308, recentGross: [1e308, -5, NaN],
    };
    const validated = validateSavePayload(crafted(data))!;
    expect(validated.data.wireStripper.uncollectedCopperKg).toBeLessThanOrEqual(100_000);
    expect(validated.data.wireStripper.conditionPct).toBe(0);
    const s = stateFromSaveData(validated.data);
    expect(s.reputation!).toBeLessThanOrEqual(1e6);
    expect(s.loan!.owed).toBeLessThanOrEqual(Math.ceil(LOAN_MAX * 1.12));
    expect(s.prestige!.level).toBe(MAX_PRESTIGE_LEVEL);
    expect(s.yardRank!.totalStars).toBeLessThanOrEqual(1_000_000);
    expectFiniteNonNeg(s.yardRank!.bestShiftProfit!, 1e12);
  });

  it('non-finite or wrong-typed cash rejects the save instead of poisoning it', () => {
    for (const cash of [NaN, Infinity, -Infinity, '9999', null, {}, []]) {
      const data = { ...structuredClone(base), cash } as unknown;
      expect(validateSavePayload(crafted(data))).toBeNull();
      expect(sanitizeSaveData(data as SaveDataV11)).toBeNull();
    }
    // Negative cash is clamped to a playable yard on load, never a debt spiral.
    const broke = validateSavePayload(crafted({ ...structuredClone(base), cash: -500 }))!;
    expect(stateFromSaveData(broke.data).cash).toBe(0);
  });
});

/* ------------------------------------------------------------------ */
/* Store level: no mint, prestige reset/keep                           */
/* ------------------------------------------------------------------ */

describe('lane A fuzz: store economy and prestige reset/keep', () => {
  beforeEach(async () => {
    await useGameStore.getState().resetNewGame({ eraseStored: false });
    useGameStore.setState({ initialized: true, titleScreenOpen: false });
  });

  it('empty/customer-only scale, unaffordable upgrades and early prestige mint nothing', async () => {
    const rnd = mulberry32(0x5702e);
    for (let i = 0; i < 60; i += 1) {
      const cash = Math.round(rnd() * 5000 * 100) / 100;
      useGameStore.setState({
        cash, items: [], contracts: [], dailyChallenge: null,
        prestige: createInitialPrestige(),
        yardRank: { ...useGameStore.getState().yardRank, totalStars: int(rnd, 0, 14) },
      });
      useGameStore.getState().sellScaleLoad();
      expect(useGameStore.getState().cash).toBe(cash);
      // Customer's unbought lot on the deck cannot be sold for cash.
      useGameStore.setState({
        items: [{
          id: `cust-${i}`, grade: 'copper_pipe', weightKg: 50,
          position: [SCALE_ZONE.center[0], 0.4, SCALE_ZONE.center[2]],
          rotationY: 0, zone: 'scale', sortedBonus: false, owner: 'customer_offer',
        }] as never,
      });
      useGameStore.getState().sellScaleLoad();
      expect(useGameStore.getState().cash).toBe(cash);
      expect(useGameStore.getState().items).toHaveLength(1);
      // Unaffordable upgrade: cash and level unchanged.
      useGameStore.setState({ cash: 0 });
      const spec = pick(rnd, UPGRADE_SPECS);
      const levelBefore = useGameStore.getState().upgrades[spec.id] ?? 0;
      expect(useGameStore.getState().purchaseUpgrade(spec.id)).toBe(false);
      expect(useGameStore.getState().cash).toBe(0);
      expect(useGameStore.getState().upgrades[spec.id] ?? 0).toBe(levelBefore);
      // Prestige below the star gate: nothing changes.
      useGameStore.setState({ cash });
      expect(await useGameStore.getState().prestigeReset()).toBe(false);
      expect(useGameStore.getState().cash).toBe(cash);
      expect(useGameStore.getState().prestige.level).toBe(0);
    }
  });

  it('a scale sale pays the printed estimate exactly, once, and removes the scrap', () => {
    const rnd = mulberry32(0x5a1e5);
    for (let i = 0; i < 80; i += 1) {
      const difficulty = pick(rnd, DIFF_IDS);
      const grade = pick(rnd, GRADES);
      const weightKg = Math.round((1 + rnd() * 200) * 10) / 10;
      const prestigeLevel = int(rnd, 0, 5);
      const xp = int(rnd, 0, 5000);
      const item = {
        id: `sale-${i}`, grade, weightKg,
        position: [SCALE_ZONE.center[0], 0.4, SCALE_ZONE.center[2]] as [number, number, number],
        rotationY: 0, zone: 'scale' as const, sortedBonus: false,
        owner: 'player' as const, contaminationRate: 0,
      };
      useGameStore.setState({
        cash: 1000, xp, items: [item] as never, contracts: [],
        dailyChallenge: null, difficulty,
        // Guide milestones are a separate one-time payout; pre-claim them so
        // the cash delta is exactly the scale payout.
        guideRewardsClaimed: Object.keys(GUIDE_STEP_REWARDS),
        prestige: { level: prestigeLevel, legacyStars: 0, runs: prestigeLevel, lastPrestigeDay: null },
        yardRank: { ...useGameStore.getState().yardRank, totalStars: int(rnd, 0, 70) },
      });
      const s0 = useGameStore.getState();
      const estimate = estimateScalePayout({
        items: s0.items, marketMultipliers: s0.marketMultipliers, contracts: [],
        marketingLevel: s0.upgrades.yard_marketing ?? 0,
        totalStars: s0.yardRank.totalStars, prestigeLevel, xp,
        dailyChallenge: null, dailyChallengeMeta: s0.dailyChallengeMeta, difficulty,
      });
      s0.sellScaleLoad();
      const s1 = useGameStore.getState();
      expect(s1.lastSaleReceipt!.payout).toBe(estimate);
      expect(s1.cash).toBe(Math.round((1000 + estimate) * 100) / 100);
      expect(s1.items.find((it) => it.id === item.id)).toBeUndefined();
      // Selling again (empty deck) pays nothing more.
      s1.sellScaleLoad();
      expect(useGameStore.getState().cash).toBe(s1.cash);
    }
  });

  it('prestige resets the run and keeps identity, lifetime counters and claims', async () => {
    const rnd = mulberry32(0x12e57);
    for (let i = 0; i < 25; i += 1) {
      await useGameStore.getState().resetNewGame({ eraseStored: false });
      const level = int(rnd, 0, 4);
      const stars = prestigeStarsRequired(level) + int(rnd, 0, 30);
      const difficulty = pick(rnd, DIFF_IDS);
      const lifetime = {
        ...createInitialLifetimeStats(),
        lotsBought: int(rnd, 0, 90), carsBought: int(rnd, 0, 40),
      };
      const achievements = [{ id: 'first_sale', day: 3 }] as never;
      const claimed = OBJECTIVES.slice(0, 6).map((o) => ({ id: o.id, day: 2 }));
      const streak = { lastClaimDate: '2026-12-25', streak: 3, best: 5 };
      const meta = { completedDate: null, streak: 2, best: 4, totalCompleted: 9 };
      useGameStore.setState({
        initialized: true,
        cash: 99999, xp: 12345, dayNumber: int(rnd, 5, 90),
        totalKgSold: 5000, totalSalesCount: 200,
        prestige: { level, legacyStars: level * 20, runs: level, lastPrestigeDay: 4 },
        yardRank: { ...useGameStore.getState().yardRank, totalStars: stars },
        specialization: 'auto_salvage' as never,
        difficulty, yardName: 'Fuzz Yard',
        lifetimeStats: lifetime,
        progression: { ...useGameStore.getState().progression, achievements },
        claimedObjectives: claimed,
        dailyStreak: streak, dailyChallengeMeta: meta,
        loan: createLoan(2000),
        crew: { hired: true, hiredDay: 3 },
      });
      expect(await useGameStore.getState().prestigeReset()).toBe(true); // hard stop at cap
      const s = useGameStore.getState();
      // Kept.
      expect(s.prestige.level).toBe(level + 1);
      expect(s.prestige.legacyStars).toBe(level * 20 + stars);
      expect(s.prestige.runs).toBe(level + 1);
      expect(s.specialization).toBe('auto_salvage');
      expect(s.difficulty).toBe(difficulty);
      expect(s.yardName).toBe('Fuzz Yard');
      expect(s.lifetimeStats).toEqual(lifetime);
      expect(s.progression.achievements).toEqual(achievements);
      expect(s.dailyStreak).toEqual(streak);
      expect(s.dailyChallengeMeta).toEqual(meta);
      // Only lifetime-metric objective claims survive (they must not re-pay).
      for (const c of s.claimedObjectives) {
        expect(claimed.map((x) => x.id)).toContain(c.id);
      }
      // Reset.
      expect(s.cash).toBe(legacyStartCash(level + 1));
      expect(s.xp).toBe(0);
      expect(s.dayNumber).toBe(1);
      expect(s.yardRank.totalStars).toBe(0);
      expect(s.totalKgSold).toBe(0);
      expect(s.totalSalesCount).toBe(0);
      expect(s.loan).toBeNull();
      expect(s.crew.hired).toBe(false);
      for (const spec of UPGRADE_SPECS) expect(s.upgrades[spec.id] ?? 0).toBe(0);
      // The fresh yard saves and reloads with the legacy intact.
      const roundTrip = validateSavePayload(
        createSavePayload(buildSaveData(s)))!;
      expect(stateFromSaveData(roundTrip.data).prestige).toEqual(s.prestige);
    }
  });

  it('prestige at the legacy cap stays at the cap (no level 51 on reload)', async () => {
    useGameStore.setState({
      prestige: { level: MAX_PRESTIGE_LEVEL, legacyStars: 9000, runs: MAX_PRESTIGE_LEVEL, lastPrestigeDay: 9 },
      yardRank: { ...useGameStore.getState().yardRank, totalStars: 1000 },
    });
    expect(await useGameStore.getState().prestigeReset()).toBe(false); // hard stop at cap
    const s = useGameStore.getState();
    expect(s.prestige.level).toBe(MAX_PRESTIGE_LEVEL);
    expect(s.prestige.runs).toBe(MAX_PRESTIGE_LEVEL);
    // yard not reset at cap
    const roundTrip = validateSavePayload(createSavePayload(buildSaveData(s)))!;
    expect(stateFromSaveData(roundTrip.data).prestige).toEqual(s.prestige);
  });
});
