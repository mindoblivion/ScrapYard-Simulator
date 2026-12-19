import { describe, expect, it } from 'vitest';
import { hudUnlocks } from '../hudUnlocks';

describe('progressive HUD unlocks', () => {
  it('opens day one with only the core readouts', () => {
    expect(hudUnlocks({ salesCount: 0, dayNumber: 1 })).toEqual({
      career: false,
      ledger: false,
      reputation: false,
      quota: false,
      contracts: false,
    });
  });

  it('reveals the career chip and market ledger after the first sale', () => {
    expect(hudUnlocks({ salesCount: 1, dayNumber: 1 })).toEqual({
      career: true,
      ledger: true,
      reputation: false,
      quota: false,
      contracts: false,
    });
  });

  it('reveals reputation, quota stars and mill orders from the second shift', () => {
    expect(hudUnlocks({ salesCount: 0, dayNumber: 2 })).toEqual({
      career: false,
      ledger: false,
      reputation: true,
      quota: true,
      contracts: true,
    });
  });

  it('leaves an established save fully unlocked', () => {
    const all = hudUnlocks({ salesCount: 40, dayNumber: 9 });
    expect(Object.values(all).every(Boolean)).toBe(true);
  });
});
