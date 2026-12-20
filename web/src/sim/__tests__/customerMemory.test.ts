import { describe, expect, it } from 'vitest';
import {
  HISTORY_LIMIT,
  NEUTRAL_LOYALTY,
  applyCustomerOutcome,
  customerKey,
  getCustomerMemory,
  loyaltyAskDiscount,
  loyaltyDeltaForOutcome,
  loyaltyExtraRounds,
  pickCustomerName,
  sanitizeCustomerMemory,
  type CustomerMemoryMap,
} from '../customerMemory';

const deal = {
  name: 'Dan Mercer',
  personality: 'regular' as const,
  weightKg: 42.5,
  fairValue: 100,
};

describe('customer memory', () => {
  it('keys sellers by name so the same face keeps one record', () => {
    expect(customerKey('Dan Mercer')).toBe('dan_mercer');
    expect(customerKey('Metro Plumbing Co.')).toBe('metro_plumbing_co');
    expect(customerKey('  Dan   Mercer ')).toBe(customerKey('Dan Mercer'));
  });

  it('records a first purchase with visits, spend and loyalty above neutral', () => {
    const memory = applyCustomerOutcome({}, deal, 'purchased', 100, 3);
    const entry = getCustomerMemory(memory, 'Dan Mercer');
    expect(entry).not.toBeNull();
    expect(entry!.visits).toBe(1);
    expect(entry!.purchases).toBe(1);
    expect(entry!.rejections).toBe(0);
    expect(entry!.totalPaid).toBe(100);
    expect(entry!.loyalty).toBeGreaterThan(NEUTRAL_LOYALTY);
    expect(entry!.history).toHaveLength(1);
    expect(entry!.history[0]).toMatchObject({ dayNumber: 3, outcome: 'purchased', finalPrice: 100 });
  });

  it('pays more goodwill for a fair price than for a lowball', () => {
    expect(loyaltyDeltaForOutcome('purchased', 100, 100)).toBe(10);
    expect(loyaltyDeltaForOutcome('purchased', 80, 100)).toBe(8);
    expect(loyaltyDeltaForOutcome('purchased', 40, 100)).toBe(5);
    expect(loyaltyDeltaForOutcome('rejected', 0, 100)).toBe(-6);
  });

  it('loses loyalty on a walk-away and never leaves 0-100', () => {
    let memory: CustomerMemoryMap = {};
    for (let i = 0; i < 12; i += 1) {
      memory = applyCustomerOutcome(memory, deal, 'rejected', 0, i + 1);
    }
    expect(getCustomerMemory(memory, deal.name)!.loyalty).toBe(0);

    for (let i = 0; i < 12; i += 1) {
      memory = applyCustomerOutcome(memory, deal, 'purchased', 100, i + 20);
    }
    expect(getCustomerMemory(memory, deal.name)!.loyalty).toBe(100);
  });

  it('keeps the newest deals first and caps the history', () => {
    let memory: CustomerMemoryMap = {};
    for (let day = 1; day <= HISTORY_LIMIT + 3; day += 1) {
      memory = applyCustomerOutcome(memory, deal, 'purchased', 100, day);
    }
    const entry = getCustomerMemory(memory, deal.name)!;
    expect(entry.history).toHaveLength(HISTORY_LIMIT);
    expect(entry.history[0].dayNumber).toBe(HISTORY_LIMIT + 3);
    expect(entry.visits).toBe(HISTORY_LIMIT + 3);
  });

  it('turns loyalty into a small ask discount, a surcharge when burned, and an extra round', () => {
    expect(loyaltyAskDiscount(100)).toBe(0.05);
    expect(loyaltyAskDiscount(NEUTRAL_LOYALTY)).toBe(0);
    expect(loyaltyAskDiscount(0)).toBe(-0.03);
    expect(loyaltyExtraRounds(74)).toBe(0);
    expect(loyaltyExtraRounds(75)).toBe(1);
  });

  it('prefers a returning seller when picking from a roster', () => {
    const roster = ['Dan Mercer', 'Elena Morales', 'Greg Vance'];
    let memory: CustomerMemoryMap = {};
    memory = applyCustomerOutcome(memory, { ...deal, name: 'Elena Morales' }, 'purchased', 100, 1);
    // Weights are 1 + 3 + 1 = 5, so 0.6 of the range lands on the returning seller.
    expect(pickCustomerName(roster, memory, () => 0.6)).toBe('Elena Morales');
    expect(pickCustomerName(roster, {}, () => 0)).toBe('Dan Mercer');
  });

  it('repairs a loaded memory map instead of trusting it', () => {
    const clean = sanitizeCustomerMemory({
      dan_mercer: {
        name: 'Dan Mercer',
        personality: 'regular',
        loyalty: 999,
        visits: 4,
        purchases: 99,
        rejections: -2,
        totalPaid: 250,
        lastDayNumber: 5,
        lastOutcome: 'weird',
        history: [
          { dayNumber: 5, outcome: 'purchased', finalPrice: 90, weightKg: 20, loyaltyDelta: 8 },
          { dayNumber: 4, outcome: 'exploded' },
        ],
      },
      bad_entry: { name: '', personality: 'regular' },
      wrong_personality: { name: 'Ghost Seller', personality: 'wizard' },
    });
    expect(Object.keys(clean)).toEqual(['dan_mercer']);
    const entry = clean.dan_mercer;
    expect(entry.loyalty).toBe(100);
    expect(entry.purchases).toBe(4);
    expect(entry.rejections).toBe(0);
    expect(entry.lastOutcome).toBe('purchased');
    expect(entry.history).toHaveLength(1);
    expect(sanitizeCustomerMemory(null)).toEqual({});
    expect(sanitizeCustomerMemory([1, 2, 3])).toEqual({});
  });
});
