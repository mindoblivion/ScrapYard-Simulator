import { getCareerProgress } from './career';
import { ACHIEVEMENTS } from './progression';
import type { ProgressionState } from './progression';
import { BIG_SALE_TIERS, bigSaleTier } from './yardRank';
import { applyPayout, awardXp, normalizeDifficulty, type DifficultyId } from './difficulty';

/**
 * "Juice" events (cash pop-ups, level-up celebration, achievement / job cards)
 * derived from two consecutive store snapshots. Pure, so what fires is
 * unit-tested; the UI layer (ui/JuiceLayer.tsx) only renders and plays sounds.
 */
export type JuiceEvent =
  | { kind: 'cash'; amount: number }
  | { kind: 'levelup'; level: number; rank: string; rankedUp: boolean }
  | { kind: 'achievement'; title: string; xp: number }
  | { kind: 'job'; label: string; cash: number; xp: number }
  | { kind: 'bigsale'; tier: 1 | 2 | 3; label: string; amount: number; kg: number }
  | { kind: 'daily'; streak: number; cash: number; xp: number };

export interface JuiceSnapshot {
  initialized: boolean;
  titleScreenOpen: boolean;
  saveSlot: number;
  playerTeleportSeq: number;
  cash: number;
  xp: number;
  dayNumber: number;
  progression: ProgressionState;
  /** Optional so older callers/tests that build snapshots by hand still type-check. */
  lastSaleReceipt?: { id: number; payout: number; weightKg: number } | null;
  dailyBonusClaim?: { seq: number; streak: number; cash: number; xp: number } | null;
  /** Per-yard difficulty, so printed job/achievement rewards match the payout. */
  difficulty?: DifficultyId;
}

export function diffJuice(prev: JuiceSnapshot, next: JuiceSnapshot): JuiceEvent[] {
  // Loading a yard, switching slot or leaving the title screen is not "earning".
  if (!prev.initialized || !next.initialized || prev.titleScreenOpen || next.titleScreenOpen) return [];
  if (prev.saveSlot !== next.saveSlot || prev.playerTeleportSeq !== next.playerTeleportSeq) return [];
  const out: JuiceEvent[] = [];
  const dCash = Math.round((next.cash - prev.cash) * 100) / 100;
  if (dCash >= 0.5) out.push({ kind: 'cash', amount: dCash });
  const a = getCareerProgress(prev.xp);
  const b = getCareerProgress(next.xp);
  if (b.level > a.level) out.push({ kind: 'levelup', level: b.level, rank: b.rank.title, rankedUp: b.rank.title !== a.rank.title });
  const sale = next.lastSaleReceipt;
  if (sale && sale.id !== prev.lastSaleReceipt?.id) {
    const tier = bigSaleTier(sale.payout);
    if (tier !== 0)
      out.push({ kind: 'bigsale', tier, label: BIG_SALE_TIERS[tier - 1].label, amount: sale.payout, kg: sale.weightKg });
  }
  const daily = next.dailyBonusClaim;
  if (daily && daily.seq !== prev.dailyBonusClaim?.seq) {
    out.push({ kind: 'daily', streak: daily.streak, cash: daily.cash, xp: daily.xp });
  }
  if (prev.progression !== next.progression) {
    const had = new Set(prev.progression.achievements.map((x) => x.id));
    for (const u of next.progression.achievements) {
      if (had.has(u.id)) continue;
      const def = ACHIEVEMENTS.find((d) => d.id === u.id);
      if (def) out.push({ kind: 'achievement', title: def.title, xp: awardXp(def.rewardXp, normalizeDifficulty(next.difficulty)) });
    }
    if (prev.progression.dailyJobs.day === next.progression.dailyJobs.day) {
      const done = new Set(prev.progression.dailyJobs.jobs.filter((j) => j.completed).map((j) => j.id));
      for (const j of next.progression.dailyJobs.jobs) {
        if (j.completed && !done.has(j.id)) out.push({ kind: 'job', label: j.label, cash: applyPayout(j.rewardCash, normalizeDifficulty(next.difficulty)), xp: awardXp(j.rewardXp, normalizeDifficulty(next.difficulty)) });
      }
    }
  }
  return out;
}
