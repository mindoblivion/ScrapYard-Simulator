import type { CustomerPersonality } from './customers';

/**
 * Customer memory: sellers keep a persistent loyalty score and a short deal
 * history across shifts and saves. Repeat sellers are picked more often at the
 * gate, charge a little less when they trust the yard (and a little more when
 * they don't), and stay at the pad for one extra round once they are loyal.
 *
 * Pure module: no store/save imports, so it is unit-tested on its own.
 */

export type CustomerOutcome = 'purchased' | 'rejected';

export interface CustomerInteraction {
  dayNumber: number;
  outcome: CustomerOutcome;
  finalPrice: number;
  weightKg: number;
  loyaltyDelta: number;
}

export interface CustomerMemoryEntry {
  key: string;
  name: string;
  personality: CustomerPersonality;
  /** 0-100. A seller the yard has never met starts neutral at 50. */
  loyalty: number;
  visits: number;
  purchases: number;
  rejections: number;
  totalPaid: number;
  lastDayNumber: number;
  lastOutcome: CustomerOutcome;
  /** Newest first, capped. */
  history: CustomerInteraction[];
}

export type CustomerMemoryMap = Record<string, CustomerMemoryEntry>;

export const NEUTRAL_LOYALTY = 50;
export const MAX_LOYALTY = 100;
export const MIN_LOYALTY = 0;
/** How many past deals a seller remembers. */
export const HISTORY_LIMIT = 6;
/** How many sellers the yard keeps memory of. */
export const MEMORY_LIMIT = 60;

const RETURNING_PICK_WEIGHT = 3;

const PERSONALITIES: readonly CustomerPersonality[] = [
  'regular',
  'bargain_hunter',
  'urgent_seller',
  'commercial_supplier',
  'unreliable_seller',
];

function clampLoyalty(value: number): number {
  return Math.max(MIN_LOYALTY, Math.min(MAX_LOYALTY, Math.round(value)));
}

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

function round1(value: number): number {
  return Math.round(value * 10) / 10;
}

/** Stable identity for a seller: names are unique per personality. */
export function customerKey(name: string): string {
  return name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 80);
}

export function getCustomerMemory(
  memory: CustomerMemoryMap,
  name: string
): CustomerMemoryEntry | null {
  return memory[customerKey(name)] ?? null;
}

export function isCustomerPersonality(value: unknown): value is CustomerPersonality {
  return PERSONALITIES.includes(value as CustomerPersonality);
}

/**
 * Loyalty change for one deal. Paying close to the load's real value pleases
 * a seller; a lowball still counts as a sale but earns less goodwill, and a
 * walk-away costs loyalty.
 */
export function loyaltyDeltaForOutcome(
  outcome: CustomerOutcome,
  finalPrice: number,
  fairValue: number
): number {
  if (outcome === 'rejected') return -6;
  const ratio = fairValue > 0 ? finalPrice / fairValue : 1;
  if (ratio >= 0.95) return 10;
  if (ratio < 0.7) return 5;
  return 8;
}

/**
 * How much a seller shaves off (or adds to) their ask because of loyalty.
 * Positive = discount for the yard, negative = surcharge from a burned seller.
 */
export function loyaltyAskDiscount(loyalty: number): number {
  const clamped = Math.max(MIN_LOYALTY, Math.min(MAX_LOYALTY, loyalty));
  if (clamped >= NEUTRAL_LOYALTY) {
    return (
      Math.round(
        ((clamped - NEUTRAL_LOYALTY) / (MAX_LOYALTY - NEUTRAL_LOYALTY)) * 0.05 * 1000
      ) / 1000
    );
  }
  return -(
    Math.round(((NEUTRAL_LOYALTY - clamped) / NEUTRAL_LOYALTY) * 0.03 * 1000) / 1000
  );
}

/** Loyal sellers give the negotiation one extra round. */
export function loyaltyExtraRounds(loyalty: number): number {
  return loyalty >= 75 ? 1 : 0;
}

export type LoyaltyBand = 'new' | 'warm' | 'loyal' | 'trusted';

export function loyaltyBand(loyalty: number, visits: number): LoyaltyBand {
  if (visits <= 0) return 'new';
  if (loyalty >= 85) return 'trusted';
  if (loyalty >= 65) return 'loyal';
  return 'warm';
}

/**
 * Pick a name from a personality's roster, favouring sellers the yard already
 * knows so repeat faces actually recur. `random` is injectable for tests.
 */
export function pickCustomerName(
  names: readonly string[],
  memory: CustomerMemoryMap,
  random: () => number = Math.random
): string {
  if (names.length === 0) return '';
  const weights = names.map((name) =>
    (getCustomerMemory(memory, name)?.visits ?? 0) > 0 ? RETURNING_PICK_WEIGHT : 1
  );
  const total = weights.reduce((acc, w) => acc + w, 0);
  let roll = random() * total;
  for (let i = 0; i < names.length; i += 1) {
    roll -= weights[i];
    if (roll < 0) return names[i];
  }
  return names[names.length - 1];
}

export interface CustomerDealInput {
  name: string;
  personality: CustomerPersonality;
  weightKg: number;
  /** What the load is really worth (drives the fair-deal bonus). */
  fairValue: number;
}

/** Fold one finished negotiation into the seller's memory. */
export function applyCustomerOutcome(
  memory: CustomerMemoryMap,
  deal: CustomerDealInput,
  outcome: CustomerOutcome,
  finalPrice: number,
  dayNumber: number
): CustomerMemoryMap {
  const key = customerKey(deal.name);
  if (!key) return memory;
  const prev = memory[key];
  const delta = loyaltyDeltaForOutcome(outcome, finalPrice, deal.fairValue);
  const paid = outcome === 'purchased' ? Math.max(0, finalPrice) : 0;
  const entry: CustomerMemoryEntry = {
    key,
    name: deal.name,
    personality: deal.personality,
    loyalty: clampLoyalty((prev?.loyalty ?? NEUTRAL_LOYALTY) + delta),
    visits: (prev?.visits ?? 0) + 1,
    purchases: (prev?.purchases ?? 0) + (outcome === 'purchased' ? 1 : 0),
    rejections: (prev?.rejections ?? 0) + (outcome === 'rejected' ? 1 : 0),
    totalPaid: round2((prev?.totalPaid ?? 0) + paid),
    lastDayNumber: Math.max(1, Math.floor(dayNumber)),
    lastOutcome: outcome,
    history: [
      {
        dayNumber: Math.max(1, Math.floor(dayNumber)),
        outcome,
        finalPrice: round2(paid),
        weightKg: round1(Math.max(0, deal.weightKg)),
        loyaltyDelta: delta,
      },
      ...(prev?.history ?? []),
    ].slice(0, HISTORY_LIMIT),
  };
  return { ...memory, [key]: entry };
}

function boundedNumber(value: unknown, min: number, max: number, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value)
    ? Math.max(min, Math.min(max, value))
    : fallback;
}

function sanitizeHistory(raw: unknown): CustomerInteraction[] {
  if (!Array.isArray(raw)) return [];
  const out: CustomerInteraction[] = [];
  for (const item of raw) {
    if (out.length >= HISTORY_LIMIT) break;
    if (!item || typeof item !== 'object' || Array.isArray(item)) continue;
    const entry = item as Record<string, unknown>;
    if (entry.outcome !== 'purchased' && entry.outcome !== 'rejected') continue;
    out.push({
      dayNumber: Math.max(1, Math.floor(boundedNumber(entry.dayNumber, 1, 1e9, 1))),
      outcome: entry.outcome,
      finalPrice: boundedNumber(entry.finalPrice, 0, 1e12, 0),
      weightKg: boundedNumber(entry.weightKg, 0, 100_000, 0),
      loyaltyDelta: boundedNumber(entry.loyaltyDelta, -100, 100, 0),
    });
  }
  return out;
}

/** Repair a loaded memory map: drop junk sellers and clamp every number. */
export function sanitizeCustomerMemory(raw: unknown): CustomerMemoryMap {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const out: CustomerMemoryMap = {};
  let count = 0;
  for (const value of Object.values(raw as Record<string, unknown>)) {
    if (count >= MEMORY_LIMIT) break;
    if (!value || typeof value !== 'object' || Array.isArray(value)) continue;
    const entry = value as Record<string, unknown>;
    if (typeof entry.name !== 'string' || !entry.name.trim()) continue;
    if (!isCustomerPersonality(entry.personality)) continue;
    const key = customerKey(entry.name);
    if (!key || out[key]) continue;
    const history = sanitizeHistory(entry.history);
    const visits = Math.floor(boundedNumber(entry.visits, 0, 100_000, history.length));
    out[key] = {
      key,
      name: entry.name.trim().slice(0, 80),
      personality: entry.personality,
      loyalty: clampLoyalty(boundedNumber(entry.loyalty, MIN_LOYALTY, MAX_LOYALTY, NEUTRAL_LOYALTY)),
      visits,
      purchases: Math.floor(boundedNumber(entry.purchases, 0, visits, 0)),
      rejections: Math.floor(boundedNumber(entry.rejections, 0, visits, 0)),
      totalPaid: boundedNumber(entry.totalPaid, 0, 1e12, 0),
      lastDayNumber: Math.max(1, Math.floor(boundedNumber(entry.lastDayNumber, 1, 1e9, 1))),
      lastOutcome: entry.lastOutcome === 'rejected' ? 'rejected' : 'purchased',
      history,
    };
    count += 1;
  }
  return out;
}
