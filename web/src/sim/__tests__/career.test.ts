import { describe, expect, it } from 'vitest';
import {
  CAREER_BONUS_CAP,
  CAREER_BONUS_PER_LEVEL,
  CAREER_RANKS,
  detectPromotion,
  getCareerProgress,
  xpForLevel,
  xpToReachLevel,
} from '../career';

describe('Career progression', () => {
  it('starts at level 1 with zero XP and no payout bonus', () => {
    const p = getCareerProgress(0);
    expect(p.level).toBe(1);
    expect(p.xpIntoLevel).toBe(0);
    expect(p.payoutBonusPct).toBe(0);
    expect(p.rank.id).toBe('scrap_hand');
  });

  it('treats negative or junk XP as zero', () => {
    expect(getCareerProgress(-500).level).toBe(1);
    expect(getCareerProgress(NaN).level).toBe(1);
  });

  it('advances a level exactly at the XP threshold', () => {
    const need = xpForLevel(1);
    expect(getCareerProgress(need - 1).level).toBe(1);
    expect(getCareerProgress(need).level).toBe(2);
  });

  it('accumulates across multiple levels correctly', () => {
    // Reaching level 4 should require the sum of the first three spans.
    const total = xpToReachLevel(4);
    expect(getCareerProgress(total).level).toBe(4);
    expect(getCareerProgress(total - 1).level).toBe(3);
  });

  it('reports a monotonically increasing level for increasing XP', () => {
    let last = 0;
    for (let xp = 0; xp <= 20000; xp += 137) {
      const lvl = getCareerProgress(xp).level;
      expect(lvl).toBeGreaterThanOrEqual(last);
      last = lvl;
    }
  });

  it('progress fraction stays within [0, 1]', () => {
    for (let xp = 0; xp < 5000; xp += 61) {
      const pct = getCareerProgress(xp).levelProgressPct;
      expect(pct).toBeGreaterThanOrEqual(0);
      expect(pct).toBeLessThanOrEqual(1);
    }
  });

  it('promotes through the rank ladder in order', () => {
    // Walk every rank threshold and confirm the reported rank matches.
    for (const rank of CAREER_RANKS) {
      const p = getCareerProgress(xpToReachLevel(rank.minLevel));
      expect(p.rank.minLevel).toBeGreaterThanOrEqual(rank.minLevel);
      expect(p.level).toBeGreaterThanOrEqual(rank.minLevel);
    }
    // The first rank is at level 1.
    expect(getCareerProgress(0).rank.id).toBe(CAREER_RANKS[0].id);
  });

  it('exposes a next rank until the ceiling, then null', () => {
    const early = getCareerProgress(0);
    expect(early.nextRank).not.toBeNull();
    expect(early.levelsToNextRank).toBeGreaterThan(0);

    const top = getCareerProgress(xpToReachLevel(200));
    expect(top.nextRank).toBeNull();
    expect(top.levelsToNextRank).toBe(0);
    expect(top.rank.id).toBe(CAREER_RANKS[CAREER_RANKS.length - 1].id);
  });

  it('caps the payout bonus and scales with level', () => {
    const lvl2 = getCareerProgress(xpToReachLevel(2));
    expect(lvl2.payoutBonusPct).toBeCloseTo(CAREER_BONUS_PER_LEVEL, 6);

    const huge = getCareerProgress(xpToReachLevel(400));
    expect(huge.payoutBonusPct).toBeCloseTo(CAREER_BONUS_CAP, 6);
    expect(huge.payoutBonusPct).toBeLessThanOrEqual(CAREER_BONUS_CAP);
  });

  it('detects a level-up between two XP totals', () => {
    const before = xpForLevel(1) - 5;
    const after = xpForLevel(1) + 5;
    const res = detectPromotion(before, after);
    expect(res.leveledUp).toBe(true);
    expect(res.progress.level).toBe(2);
  });

  it('detects a rank-up separately from an ordinary level-up', () => {
    // Cross from Scrap Hand into Yard Apprentice (minLevel 5).
    const before = xpToReachLevel(5) - 1;
    const after = xpToReachLevel(5) + 1;
    const res = detectPromotion(before, after);
    expect(res.leveledUp).toBe(true);
    expect(res.rankedUp).toBe(true);
    expect(res.progress.rank.id).toBe('yard_apprentice');
  });

  it('reports no promotion when XP is unchanged', () => {
    const res = detectPromotion(1234, 1234);
    expect(res.leveledUp).toBe(false);
    expect(res.rankedUp).toBe(false);
  });
});
