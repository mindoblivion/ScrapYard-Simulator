import { getCareerProgress } from './career';
import { ACHIEVEMENTS } from './progression';
import type { ProgressionState } from './progression';

/**
 * "Juice" events (cash pop-ups, level-up celebration, achievement / job cards)
 * derived from two consecutive store snapshots. Pure, so what fires is
 * unit-tested; the UI layer (ui/JuiceLayer.tsx) only renders and plays sounds.
 */
export type JuiceEvent =
  | { kind: 'cash'; amount: number }
  | { kind: 'levelup'; level: number; rank: string; rankedUp: boolean }
  | { kind: 'achievement'; title: string; xp: number }
  | { kind: 'job'; label: string; cash: number; xp: number };

export interface JuiceSnapshot {
  initialized: boolean;
  titleScreenOpen: boolean;
  saveSlot: number;
  playerTeleportSeq: number;
  cash: number;
  xp: number;
  dayNumber: number;
  progression: ProgressionState;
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
  if (prev.progression !== next.progression) {
    const had = new Set(prev.progression.achievements.map((x) => x.id));
    for (const u of next.progression.achievements) {
      if (had.has(u.id)) continue;
      const def = ACHIEVEMENTS.find((d) => d.id === u.id);
      if (def) out.push({ kind: 'achievement', title: def.title, xp: def.rewardXp });
    }
    if (prev.progression.dailyJobs.day === next.progression.dailyJobs.day) {
      const done = new Set(prev.progression.dailyJobs.jobs.filter((j) => j.completed).map((j) => j.id));
      for (const j of next.progression.dailyJobs.jobs) {
        if (j.completed && !done.has(j.id)) out.push({ kind: 'job', label: j.label, cash: j.rewardCash, xp: j.rewardXp });
      }
    }
  }
  return out;
}
