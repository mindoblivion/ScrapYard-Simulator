/**
 * Yard Ledger keepsakes + Estate Crates (Dec 27, 2026).
 *
 * Every lot, car and machine occasionally turns up a keepsake, logged
 * forever in the Ledger modal's Keepsakes tab. Duplicates become Ledger
 * Stamps, and any missing piece can be bought outright with stamps, so
 * completion is guaranteed without luck. The Yard Office sells one sealed
 * Estate Crate a day (in-game cash only) for players who want to hunt
 * faster; crates are a printed cash sink, never a profit loop.
 *
 * Honesty rules, all printed in-game from the tables below (one exported
 * table drives both the rolls and the UI copy):
 *  - True odds per source; no modifier ever applies (not reputation,
 *    weather, crew, difficulty, specialization or the Owner Pass).
 *  - Pity: the 20th roll without a Rare-or-better is guaranteed
 *    Rare-or-better, with a live counter in the tab.
 *  - Machine finds cap at 3 rolls per shift, one per machine type.
 *  - Crate contents are pre-rolled when the day's offer is generated and
 *    stored in the save, so reloading cannot re-roll a crate.
 *
 * Pure: the store applies cash/items/toasts, this module decides numbers.
 * Keepsakes are ledger entries only — never material grades, never sold
 * at the scale, never in bins or market multipliers.
 */
import { MATERIAL_REGISTRY, type MetalGradeId } from './materials';
import { LOT_GRADES, type BulkLotPiece } from './yardOffice';

/* ------------------------------------------------------------------ */
/* Registry: 36 keepsakes, 6 sets                                      */
/* ------------------------------------------------------------------ */

export type KeepsakeRarity = 'common' | 'uncommon' | 'rare' | 'legend';
export type KeepsakeSetId =
  | 'gate_finds'
  | 'under_the_hood'
  | 'machine_shop'
  | 'estate_row'
  | 'county_line'
  | 'yard_legends';

export interface KeepsakeSetDef {
  id: KeepsakeSetId;
  name: string;
  /** Printed "Found in:" hint for missing pieces. */
  sourceHint: string;
  /** One-time completion reward (cash/XP go through difficulty). */
  rewardCash: number;
  rewardXp: number;
  rewardRep: number;
}

export const KEEPSAKE_SETS: KeepsakeSetDef[] = [
  { id: 'gate_finds', name: 'Gate Finds', sourceHint: 'customer lots', rewardCash: 250, rewardXp: 120, rewardRep: 3 },
  { id: 'under_the_hood', name: 'Under the Hood', sourceHint: 'dismantled cars and crushed shells', rewardCash: 250, rewardXp: 120, rewardRep: 3 },
  { id: 'machine_shop', name: 'Machine Shop', sourceHint: 'machine output you collect', rewardCash: 250, rewardXp: 120, rewardRep: 3 },
  { id: 'estate_row', name: 'Estate Row', sourceHint: 'estate crates and the auction lot', rewardCash: 250, rewardXp: 120, rewardRep: 3 },
  { id: 'county_line', name: 'County Line', sourceHint: 'anywhere in the yard', rewardCash: 250, rewardXp: 120, rewardRep: 3 },
  { id: 'yard_legends', name: 'Yard Legends', sourceHint: 'anywhere, Legend rarity only', rewardCash: 1000, rewardXp: 400, rewardRep: 10 },
];

export const FULL_LEDGER_REWARD = { cash: 2500, xp: 1000, rep: 25 } as const;
export const FULL_LEDGER_CLAIM_ID = 'full_ledger';
export const LEDGER_KEEPER_TITLE = 'Ledger Keeper';

export interface KeepsakeDef {
  id: string;
  set: KeepsakeSetId;
  rarity: KeepsakeRarity;
  name: string;
  flavour: string;
  /** Lucide icon key; the UI maps it to a component (no emoji). */
  icon: string;
}

const k = (
  id: string,
  set: KeepsakeSetId,
  rarity: KeepsakeRarity,
  name: string,
  flavour: string,
  icon: string
): KeepsakeDef => ({ id, set, rarity, name, flavour, icon });

export const KEEPSAKES: KeepsakeDef[] = [
  // Gate Finds — buying customer lots
  k('tin_lunch_pail', 'gate_finds', 'common', 'Tin Lunch Pail', 'Dented on every corner, still smells faintly of somebody\u2019s sandwiches.', 'briefcase'),
  k('bicycle_bell', 'gate_finds', 'common', 'Bicycle Bell', 'Rings bright and clear, like it never left the handlebars.', 'bell'),
  k('porcelain_door_knob', 'gate_finds', 'common', 'Porcelain Door Knob', 'Crazed white glaze over brass. The house is gone; the knob stayed.', 'circle-dot'),
  k('enamel_route_sign', 'gate_finds', 'uncommon', 'Enamel Route Sign', 'Blue enamel, white numbers, one bullet hole nobody talks about.', 'signpost'),
  k('cast_iron_skillet', 'gate_finds', 'uncommon', 'Cast-Iron Skillet', 'Seasoned by fifty years of somebody else\u2019s breakfasts.', 'cooking-pot'),
  k('copper_weather_vane', 'gate_finds', 'rare', 'Copper Weather Vane', 'Verdigris rooster, still turning to face whatever is coming.', 'wind'),
  // Under the Hood — dismantling cars / crushing shells
  k('bakelite_shift_knob', 'under_the_hood', 'common', 'Bakelite Shift Knob', 'Warm to the touch, worn smooth by a lifetime of gear changes.', 'circle'),
  k('chrome_hubcap', 'under_the_hood', 'common', 'Chrome Hubcap', 'Polished up, it throws the whole yard back at you.', 'disc'),
  k('tin_oil_can', 'under_the_hood', 'common', 'Tin Oil Can', 'The thumb pump still works. The oil in it is older than the yard.', 'droplet'),
  k('hood_ornament', 'under_the_hood', 'uncommon', 'Hood Ornament', 'A chrome jet that outlived the car it was flying on.', 'car'),
  k('bench_seat_belt_buckle', 'under_the_hood', 'uncommon', 'Bench-Seat Belt Buckle', 'Heavy steel buckle from when seats were couches and belts were optional.', 'square'),
  k('brass_radiator_cap', 'under_the_hood', 'rare', 'Brass Radiator Cap', 'Winged cap, machined brass, threads still true after ninety years.', 'gauge'),
  // Machine Shop — collecting machine output
  k('bent_baler_tooth', 'machine_shop', 'common', 'Bent Baler Tooth', 'Bent by something that did not want to be a bale.', 'cog'),
  k('copper_offcut_coil', 'machine_shop', 'common', 'Copper Offcut Coil', 'A perfect little spring of bare bright, fresh off the stripper.', 'cable'),
  k('stamped_ingot_tag', 'machine_shop', 'common', 'Stamped Ingot Tag', 'Heat number stamped by hand. Somebody was proud of that pour.', 'tag'),
  k('foundry_crucible_chip', 'machine_shop', 'uncommon', 'Foundry Crucible Chip', 'A shard of crucible wall with copper frozen in its pores.', 'flame'),
  k('stripper_blade_retired', 'machine_shop', 'uncommon', 'Stripper Blade, Retired', 'Worn to a mirror edge. It stripped its share and then some.', 'slice'),
  k('first_bale_wire_knot', 'machine_shop', 'rare', 'First Bale Wire Knot', 'The knot off the first bale this yard ever tied, kept for luck.', 'link'),
  // Estate Row — estate crates + bulk auction lot
  k('skeleton_key', 'estate_row', 'common', 'Skeleton Key', 'Opens nothing in the yard. Opens everything in the imagination.', 'key'),
  k('marbles_in_a_jar', 'estate_row', 'common', 'Marbles in a Jar', 'Cat\u2019s-eyes and aggies, rattling like a pocketful of summers.', 'circle-dot'),
  k('pocket_watch_stopped', 'estate_row', 'common', 'Pocket Watch (Stopped)', 'Stopped at 4:17. Nobody knows which day, or why it mattered.', 'watch'),
  k('silverplate_serving_spoon', 'estate_row', 'uncommon', 'Silverplate Serving Spoon', 'Monogrammed with initials that match nobody you will ever meet.', 'utensils'),
  k('railroad_spike_bent_double', 'estate_row', 'uncommon', 'Railroad Spike, Bent Double', 'Folded in half by force or by bet. Either way, respect.', 'hammer'),
  k('brass_gate_key_1911', 'estate_row', 'rare', 'Brass Gate Key, Stamped 1911', 'Stamped 1911, cut for a gate that stood where this yard stands.', 'key-round'),
  // County Line — found anywhere
  k('bottle_cap_crown', 'county_line', 'common', 'Bottle Cap, Crown', 'Crimped crown cap, paint mostly gone, opener marks on two sides.', 'circle'),
  k('horseshoe_thrown', 'county_line', 'common', 'Horseshoe, Thrown', 'Thrown clean off the hoof and landed points-up. Luck, allegedly.', 'magnet'),
  k('glass_insulator', 'county_line', 'common', 'Glass Insulator', 'Aqua glass off a telegraph pole, still holding a century of sky.', 'zap'),
  k('license_plate_63', 'county_line', 'uncommon', "License Plate, '63", 'Embossed steel, county code long retired, screws rusted in place.', 'rectangle-horizontal'),
  k('milk_bottle_embossed', 'county_line', 'uncommon', 'Milk Bottle, Embossed', 'Embossed dairy name, thick glass, deposit never claimed.', 'milk'),
  k('hand_painted_yard_sign', 'county_line', 'rare', 'Hand-Painted Yard Sign', 'Brush-lettered by the first owner: WE BUY ANYTHING. Mostly true.', 'paintbrush'),
  // Yard Legends — Legend rarity only, any source
  k('first_scale_ticket', 'yard_legends', 'legend', 'The First Scale Ticket', 'Ticket number one. The yard\u2019s whole history starts on this slip.', 'ticket'),
  k('golden_magnet', 'yard_legends', 'legend', 'Golden Magnet', 'It isn\u2019t gold; nobody tells it. It still finds every nail.', 'magnet'),
  k('barons_ledger_page', 'yard_legends', 'legend', 'The Baron\u2019s Ledger Page', 'A page of debts, all crossed out in the same careful hand.', 'book-open'),
  k('comet_hubcap', 'yard_legends', 'legend', 'Comet Hubcap', 'Finned chrome that looks fast standing still in the dirt.', 'sparkles'),
  k('widowmaker_wrench', 'yard_legends', 'legend', 'Widowmaker Wrench', 'Too big for every bolt here. Kept where everyone can see it.', 'wrench'),
  k('bell_that_rings_itself', 'yard_legends', 'legend', 'The Bell That Rings Itself', 'Heard twice on windless days. The crew pretends not to notice.', 'bell-ring'),
];

export const KEEPSAKE_BY_ID: Record<string, KeepsakeDef> = Object.fromEntries(
  KEEPSAKES.map((def) => [def.id, def])
);
export const TOTAL_KEEPSAKES = KEEPSAKES.length; // 36

export function keepsakesInSet(set: KeepsakeSetId): KeepsakeDef[] {
  return KEEPSAKES.filter((def) => def.set === set);
}
export function setDef(set: KeepsakeSetId): KeepsakeSetDef {
  return KEEPSAKE_SETS.find((s) => s.id === set) ?? KEEPSAKE_SETS[0];
}

/* ------------------------------------------------------------------ */
/* Printed odds: one table drives the rolls and the UI                 */
/* ------------------------------------------------------------------ */

export type LedgerSourceId =
  | 'customer'
  | 'car'
  | 'machine'
  | 'bulk'
  | 'threeStar'
  | 'curbCrate'
  | 'estateCrate'
  | 'executorCrate';

export interface SourceOdds {
  /** Chance the roll finds anything at all, in percent. */
  findChance: number;
  /** Absolute percent per rarity; sums to findChance. */
  common: number;
  uncommon: number;
  rare: number;
  legend: number;
}

export const LEDGER_ODDS: Record<LedgerSourceId, SourceOdds> = {
  customer: { findChance: 35, common: 22, uncommon: 9, rare: 3.5, legend: 0.5 },
  car: { findChance: 50, common: 28, uncommon: 15, rare: 6, legend: 1 },
  machine: { findChance: 15, common: 9, uncommon: 4.5, rare: 1.4, legend: 0.1 },
  bulk: { findChance: 100, common: 55, uncommon: 30, rare: 13, legend: 2 },
  threeStar: { findChance: 100, common: 50, uncommon: 35, rare: 13, legend: 2 },
  curbCrate: { findChance: 100, common: 60, uncommon: 28, rare: 10, legend: 2 },
  estateCrate: { findChance: 100, common: 48, uncommon: 34, rare: 15, legend: 3 },
  executorCrate: { findChance: 100, common: 40, uncommon: 36, rare: 19, legend: 5 },
};

export const LEDGER_SOURCE_ORDER: LedgerSourceId[] = [
  'customer',
  'car',
  'machine',
  'bulk',
  'threeStar',
  'curbCrate',
  'estateCrate',
  'executorCrate',
];

/** Set assignment, printed: home set / County Line / Estate Row shares. */
export const HOME_SET_PCT = 70;
export const COUNTY_LINE_PCT = 20;
export const ESTATE_ROW_PCT = 10;

export function homeSetForSource(source: LedgerSourceId): KeepsakeSetId | null {
  switch (source) {
    case 'customer':
      return 'gate_finds';
    case 'car':
      return 'under_the_hood';
    case 'machine':
      return 'machine_shop';
    case 'bulk':
    case 'curbCrate':
    case 'estateCrate':
    case 'executorCrate':
      return 'estate_row';
    case 'threeStar':
      return null; // any of the five source sets, evenly
  }
}

/** Rolls without a Rare-or-better before the next roll is guaranteed one. */
export const PITY_ROLLS = 20;
/** Machine-source rolls per shift, one per machine type. */
export const MACHINE_ROLL_CAP = 3;
export const MACHINE_TYPES = ['stripper', 'baler', 'foundry'] as const;
export type MachineRollType = (typeof MACHINE_TYPES)[number];

/** Duplicates convert to stamps; missing pieces buy outright with stamps. */
export const STAMP_VALUE: Record<KeepsakeRarity, number> = {
  common: 1,
  uncommon: 3,
  rare: 8,
  legend: 30,
};
export const STAMP_PRICE: Record<KeepsakeRarity, number> = {
  common: 5,
  uncommon: 15,
  rare: 40,
  legend: 120,
};

/** Printed percent: 35, 3.5, 0.5, 0.1 — never rounded away. */
export function formatOddsPct(pct: number): string {
  return `${Number.isFinite(pct) ? Math.round(pct * 10) / 10 : 0}%`;
}

/* ------------------------------------------------------------------ */
/* State + normalization (add-only save field, no schema bump)         */
/* ------------------------------------------------------------------ */

export type CrateTierId = 'curb' | 'estate' | 'executor';

export interface CrateOffer {
  id: string;
  day: number;
  tier: CrateTierId;
  price: number;
  pieces: BulkLotPiece[];
  totalWeightKg: number;
  /** Base-price resale estimate, before market multipliers. */
  estimatedResale: number;
  dirtyPieces: number;
  /** Pre-rolled keepsake ids, sealed when the offer was generated. */
  keepsakeIds: string[];
}

export interface YardLedgerState {
  /** keepsakeId -> count found (>= 1 means owned; count kept for flavour) */
  found: Record<string, number>;
  /** keepsakeId -> in-game day first found */
  foundDay: Record<string, number>;
  stamps: number;
  /** Rolls since the last Rare-or-better (pity counter, 0..19) */
  rollsSinceRare: number;
  /** Machine-source rolls used this shift, and which machine types rolled */
  machineRolls: { day: number; used: number; types: MachineRollType[] };
  /** Set ids (plus 'full_ledger') whose completion reward was paid */
  claimedSets: string[];
  /** Today's estate crate offer, pre-rolled; null once bought/expired */
  crateOffer: CrateOffer | null;
  /** Day the current/last crate offer belongs to (0 = none yet) */
  crateDay: number;
  totalRolls: number;
  totalFinds: number;
}

export function createInitialYardLedger(): YardLedgerState {
  return {
    found: {},
    foundDay: {},
    stamps: 0,
    rollsSinceRare: 0,
    machineRolls: { day: 0, used: 0, types: [] },
    claimedSets: [],
    crateOffer: null,
    crateDay: 0,
    totalRolls: 0,
    totalFinds: 0,
  };
}

const clampInt = (v: unknown, min: number, max: number, fallback = 0): number =>
  typeof v === 'number' && Number.isFinite(v)
    ? Math.max(min, Math.min(max, Math.floor(v)))
    : fallback;

export function ownedCount(state: YardLedgerState): number {
  return KEEPSAKES.filter((def) => (state.found[def.id] ?? 0) >= 1).length;
}
export function setOwnedCount(state: YardLedgerState, set: KeepsakeSetId): number {
  return keepsakesInSet(set).filter((def) => (state.found[def.id] ?? 0) >= 1).length;
}
export function isSetComplete(state: YardLedgerState, set: KeepsakeSetId): boolean {
  return setOwnedCount(state, set) >= keepsakesInSet(set).length;
}
export function isLedgerComplete(state: YardLedgerState): boolean {
  return ownedCount(state) >= TOTAL_KEEPSAKES;
}
/** Rolls until the pity guarantee lands (1..20), for the printed counter. */
export function pityWithin(state: YardLedgerState): number {
  return Math.max(1, PITY_ROLLS - clampInt(state.rollsSinceRare, 0, PITY_ROLLS - 1));
}
export function machineRollsLeft(state: YardLedgerState, day: number): number {
  if (state.machineRolls.day !== day) return MACHINE_ROLL_CAP;
  return Math.max(0, MACHINE_ROLL_CAP - clampInt(state.machineRolls.used, 0, MACHINE_ROLL_CAP));
}

function canonicalFound(found: Record<string, number>): Record<string, number> {
  const out: Record<string, number> = {};
  for (const def of KEEPSAKES) {
    const n = found[def.id];
    if (typeof n === 'number' && Number.isFinite(n) && n >= 1) {
      out[def.id] = Math.min(999, Math.floor(n));
    }
  }
  return out;
}

function canonicalClaimed(state: YardLedgerState, raw: unknown): string[] {
  const wanted = new Set(Array.isArray(raw) ? raw.filter((x) => typeof x === 'string') : []);
  const out: string[] = [];
  // A hand-edited save cannot claim a set it does not own; a complete but
  // unclaimed set stays unclaimed here and pays on the next store sync.
  for (const set of KEEPSAKE_SETS) {
    if (wanted.has(set.id) && isSetComplete(state, set.id)) out.push(set.id);
  }
  if (wanted.has(FULL_LEDGER_CLAIM_ID) && isLedgerComplete(state)) out.push(FULL_LEDGER_CLAIM_ID);
  return out;
}

/**
 * Validate a yard ledger from a save/import. Unknown keepsake ids are
 * dropped, every counter is clamped, claimed sets are intersected with
 * sets actually complete, and a corrupt crate offer is discarded (the
 * store regenerates the day's offer) — nothing here can mint cash, stamps
 * beyond the clamp, or a free Legend. A well-formed ledger round-trips
 * byte-identical: field order and record order are canonical.
 */
export function normalizeYardLedger(raw: unknown): YardLedgerState {
  const base = createInitialYardLedger();
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return base;
  const r = raw as Partial<YardLedgerState>;
  const found = canonicalFound(
    r.found && typeof r.found === 'object' && !Array.isArray(r.found)
      ? (r.found as Record<string, number>)
      : {}
  );
  const foundDay: Record<string, number> = {};
  const rawDays =
    r.foundDay && typeof r.foundDay === 'object' && !Array.isArray(r.foundDay)
      ? (r.foundDay as Record<string, unknown>)
      : {};
  for (const def of KEEPSAKES) {
    if (found[def.id] === undefined) continue;
    const day = clampInt(rawDays[def.id], 0, 1_000_000);
    if (day >= 1) foundDay[def.id] = day;
  }
  const rawMachine =
    r.machineRolls && typeof r.machineRolls === 'object' && !Array.isArray(r.machineRolls)
      ? (r.machineRolls as Partial<YardLedgerState['machineRolls']>)
      : {};
  const types = MACHINE_TYPES.filter(
    (t) => Array.isArray(rawMachine.types) && rawMachine.types.includes(t)
  );
  const used = Math.max(
    clampInt(rawMachine.used, 0, MACHINE_ROLL_CAP),
    Math.min(MACHINE_ROLL_CAP, types.length)
  );
  const crateOffer = normalizeCrateOffer(r.crateOffer);
  const state: YardLedgerState = {
    found,
    foundDay,
    stamps: clampInt(r.stamps, 0, 100_000),
    rollsSinceRare: clampInt(r.rollsSinceRare, 0, PITY_ROLLS - 1),
    machineRolls: {
      day: clampInt(rawMachine.day, 0, 1_000_000),
      used,
      types: [...types],
    },
    claimedSets: [],
    crateOffer,
    crateDay: crateOffer ? crateOffer.day : clampInt(r.crateDay, 0, 1_000_000),
    totalRolls: clampInt(r.totalRolls, 0, 1_000_000_000),
    totalFinds: clampInt(r.totalFinds, 0, 1_000_000_000),
  };
  state.claimedSets = canonicalClaimed(state, r.claimedSets);
  return state;
}

/* ------------------------------------------------------------------ */
/* Grants, rolls, pity, stamps                                         */
/* ------------------------------------------------------------------ */

export interface GrantResult {
  state: YardLedgerState;
  keepsake: KeepsakeDef;
  isNew: boolean;
  stampsGained: number;
}

/** Add one keepsake: new pieces log in the ledger, duplicates pay stamps. */
export function grantKeepsake(
  state: YardLedgerState,
  keepsakeId: string,
  day: number
): GrantResult | null {
  const def = KEEPSAKE_BY_ID[keepsakeId];
  if (!def) return null;
  const before = state.found[def.id] ?? 0;
  const isNew = before < 1;
  const stampsGained = isNew ? 0 : STAMP_VALUE[def.rarity];
  const found = canonicalFound({ ...state.found, [def.id]: before + 1 });
  const foundDay = { ...state.foundDay };
  if (isNew && Number.isFinite(day) && day >= 1) {
    foundDay[def.id] = Math.min(1_000_000, Math.floor(day));
  }
  return {
    state: {
      ...state,
      found,
      foundDay,
      stamps: Math.min(100_000, state.stamps + stampsGained),
      totalFinds: Math.min(1_000_000_000, state.totalFinds + 1),
    },
    keepsake: def,
    isNew,
    stampsGained,
  };
}

export interface RollResult {
  state: YardLedgerState;
  found: boolean;
  keepsake: KeepsakeDef | null;
  isNew: boolean;
  stampsGained: number;
  /** True when the pity guarantee (or a guaranteed roll) forced Rare+. */
  guaranteedRarePlus: boolean;
}

function pickRarity(
  odds: SourceOdds,
  rng: () => number,
  guaranteedRarePlus: boolean
): KeepsakeRarity | null {
  const roll = Math.max(0, Math.min(0.999999, rng())) * 100;
  if (guaranteedRarePlus) {
    // Renormalised Rare/Legend split from the same printed table.
    const total = odds.rare + odds.legend;
    return roll < (odds.rare / total) * 100 ? 'rare' : 'legend';
  }
  if (roll >= odds.findChance) return null;
  if (roll < odds.common) return 'common';
  if (roll < odds.common + odds.uncommon) return 'uncommon';
  if (roll < odds.common + odds.uncommon + odds.rare) return 'rare';
  return 'legend';
}

function pickSet(source: LedgerSourceId, rarity: KeepsakeRarity, rng: () => number): KeepsakeSetId {
  if (rarity === 'legend') return 'yard_legends';
  const home = homeSetForSource(source);
  const roll = Math.max(0, Math.min(0.999999, rng())) * 100;
  if (home === null) {
    // 3-star bell: any of the five source sets, evenly.
    const sourceSets = KEEPSAKE_SETS.slice(0, 5);
    return sourceSets[Math.min(4, Math.floor(roll / 20))].id;
  }
  if (roll < HOME_SET_PCT) return home;
  if (home === 'estate_row') {
    // Bulk lot / crates: Estate Row 70, County Line 20, another set 10.
    if (roll < HOME_SET_PCT + COUNTY_LINE_PCT) return 'county_line';
    const others = KEEPSAKE_SETS.slice(0, 5).filter(
      (s) => s.id !== 'estate_row' && s.id !== 'county_line'
    );
    return others[Math.min(others.length - 1, Math.floor(rng() * others.length))].id;
  }
  if (roll < HOME_SET_PCT + COUNTY_LINE_PCT) return 'county_line';
  return 'estate_row';
}

function pickPiece(
  state: YardLedgerState,
  set: KeepsakeSetId,
  rarity: KeepsakeRarity,
  rng: () => number
): KeepsakeDef {
  const inSlot = KEEPSAKES.filter((def) => def.set === set && def.rarity === rarity);
  const missingInSlot = inSlot.filter((def) => (state.found[def.id] ?? 0) < 1);
  if (missingInSlot.length === 0) {
    // Finished slot: finds spill into unfinished sets (printed). If every
    // piece of this rarity is owned, the find is a duplicate for stamps.
    const missingAnywhere = KEEPSAKES.filter(
      (def) => def.rarity === rarity && (state.found[def.id] ?? 0) < 1
    );
    if (missingAnywhere.length > 0) {
      return missingAnywhere[Math.min(missingAnywhere.length - 1, Math.floor(rng() * missingAnywhere.length))];
    }
  }
  // Uniform among the slot's pieces, owned or not — duplicates are the
  // stamps economy, and the printed odds stay the real odds.
  return inSlot[Math.min(inSlot.length - 1, Math.floor(rng() * inSlot.length))];
}

/**
 * One keepsake roll from a source. Pity: when the counter sits at 19 the
 * roll is the 20th without a Rare-or-better and is guaranteed one. The
 * counter resets on any Rare-or-better find and increments otherwise
 * (including no-find rolls).
 */
export function rollKeepsake(
  source: LedgerSourceId,
  state: YardLedgerState,
  rng: () => number,
  day: number,
  opts?: { guaranteedRarePlus?: boolean }
): RollResult {
  const odds = LEDGER_ODDS[source];
  const pity = state.rollsSinceRare >= PITY_ROLLS - 1;
  const guaranteedRarePlus = pity || opts?.guaranteedRarePlus === true;
  const rarity = pickRarity(odds, rng, guaranteedRarePlus);
  const counted: YardLedgerState = {
    ...state,
    totalRolls: Math.min(1_000_000_000, state.totalRolls + 1),
    rollsSinceRare:
      rarity === 'rare' || rarity === 'legend'
        ? 0
        : Math.min(PITY_ROLLS - 1, state.rollsSinceRare + 1),
  };
  if (!rarity) {
    return { state: counted, found: false, keepsake: null, isNew: false, stampsGained: 0, guaranteedRarePlus };
  }
  const set = pickSet(source, rarity, rng);
  const piece = pickPiece(counted, set, rarity, rng);
  const grant = grantKeepsake(counted, piece.id, day);
  if (!grant) {
    return { state: counted, found: false, keepsake: null, isNew: false, stampsGained: 0, guaranteedRarePlus };
  }
  return {
    state: grant.state,
    found: true,
    keepsake: grant.keepsake,
    isNew: grant.isNew,
    stampsGained: grant.stampsGained,
    guaranteedRarePlus,
  };
}

/** Machine rolls: at most one per machine type, at most 3 per shift. */
export function machineRollAvailable(
  state: YardLedgerState,
  day: number,
  type: MachineRollType
): boolean {
  if (state.machineRolls.day !== day) return true;
  return state.machineRolls.used < MACHINE_ROLL_CAP && !state.machineRolls.types.includes(type);
}

export function consumeMachineRoll(
  state: YardLedgerState,
  day: number,
  type: MachineRollType
): YardLedgerState {
  const sameDay = state.machineRolls.day === day;
  const types = sameDay ? [...state.machineRolls.types] : [];
  if (!types.includes(type)) types.push(type);
  return {
    ...state,
    machineRolls: {
      day,
      used: Math.min(MACHINE_ROLL_CAP, (sameDay ? state.machineRolls.used : 0) + 1),
      types: MACHINE_TYPES.filter((t) => types.includes(t)),
    },
  };
}

/** Buy a missing piece outright with stamps (the completion guarantee). */
export function buyKeepsakeWithStamps(
  state: YardLedgerState,
  keepsakeId: string,
  day: number
): GrantResult | null {
  const def = KEEPSAKE_BY_ID[keepsakeId];
  if (!def || (state.found[def.id] ?? 0) >= 1) return null;
  const price = STAMP_PRICE[def.rarity];
  if (state.stamps < price) return null;
  const grant = grantKeepsake({ ...state, stamps: state.stamps - price }, def.id, day);
  return grant;
}

/* ------------------------------------------------------------------ */
/* Set completion rewards (paid once, claim recorded with the payout)  */
/* ------------------------------------------------------------------ */

export interface LedgerReward {
  id: string;
  /** Set name, or the full-ledger title. */
  label: string;
  cash: number;
  xp: number;
  rep: number;
}

/** Rewards for sets complete but not yet claimed (never double-pays). */
export function claimableLedgerRewards(state: YardLedgerState): LedgerReward[] {
  const out: LedgerReward[] = [];
  for (const set of KEEPSAKE_SETS) {
    if (!state.claimedSets.includes(set.id) && isSetComplete(state, set.id)) {
      out.push({ id: set.id, label: set.name, cash: set.rewardCash, xp: set.rewardXp, rep: set.rewardRep });
    }
  }
  if (!state.claimedSets.includes(FULL_LEDGER_CLAIM_ID) && isLedgerComplete(state)) {
    out.push({
      id: FULL_LEDGER_CLAIM_ID,
      label: LEDGER_KEEPER_TITLE,
      cash: FULL_LEDGER_REWARD.cash,
      xp: FULL_LEDGER_REWARD.xp,
      rep: FULL_LEDGER_REWARD.rep,
    });
  }
  return out;
}

/** Mark every claimable reward claimed; the store pays the returned list. */
export function claimLedgerRewards(state: YardLedgerState): {
  state: YardLedgerState;
  rewards: LedgerReward[];
} {
  const rewards = claimableLedgerRewards(state);
  if (rewards.length === 0) return { state, rewards };
  const claimed = new Set([...state.claimedSets, ...rewards.map((r) => r.id)]);
  const claimedSets = [
    ...KEEPSAKE_SETS.filter((s) => claimed.has(s.id)).map((s) => s.id),
    ...(claimed.has(FULL_LEDGER_CLAIM_ID) ? [FULL_LEDGER_CLAIM_ID] : []),
  ];
  return { state: { ...state, claimedSets }, rewards };
}

/* ------------------------------------------------------------------ */
/* Estate Crates (Yard Office, one sealed offer per day)               */
/* ------------------------------------------------------------------ */

export interface CrateTierDef {
  id: CrateTierId;
  name: string;
  price: number;
  pieceCount: number;
  rolls: number;
  source: LedgerSourceId;
  /** Rolls in this crate guaranteed Rare-or-better (Executor's: 1 of 3). */
  guaranteedRarePlusRolls: number;
  /** Seeded estimated-resale target band, printed on the card exactly. */
  resaleBand: [number, number];
}

export const CRATE_TIERS: Record<CrateTierId, CrateTierDef> = {
  curb: {
    id: 'curb', name: 'Curb Crate', price: 180, pieceCount: 3, rolls: 1,
    source: 'curbCrate', guaranteedRarePlusRolls: 0, resaleBand: [95, 125],
  },
  estate: {
    id: 'estate', name: 'Estate Crate', price: 450, pieceCount: 5, rolls: 2,
    source: 'estateCrate', guaranteedRarePlusRolls: 0, resaleBand: [250, 320],
  },
  executor: {
    id: 'executor', name: "Executor's Crate", price: 950, pieceCount: 8, rolls: 3,
    source: 'executorCrate', guaranteedRarePlusRolls: 1, resaleBand: [520, 640],
  },
};
export const CRATE_TIER_ORDER: CrateTierId[] = ['curb', 'estate', 'executor'];

/** Which tiers may be offered: Curb day 2+, Estate day 5+/rep 15+, Executor's day 10+/rep 30+. */
export function eligibleCrateTiers(day: number, reputation: number): CrateTierId[] {
  const d = clampInt(day, 0, 1_000_000);
  const rep = Number.isFinite(reputation) ? reputation : 0;
  const out: CrateTierId[] = [];
  if (d >= 2) out.push('curb');
  if (d >= 5 || rep >= 15) out.push('estate');
  if (d >= 10 || rep >= 30) out.push('executor');
  // A high-reputation yard still needs day 2 before any crate is offered.
  return d >= 2 ? out : [];
}

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
/** Seeded RNG (bulk-lot precedent), exported for tests and crate sealing. */
export function ledgerRng(seed: number): () => number {
  return mulberry32(seed);
}

function pickCrateTier(day: number, reputation: number, rng: () => number): CrateTierId | null {
  const eligible = eligibleCrateTiers(day, reputation);
  if (eligible.length === 0) return null;
  // Weighted by progress so early yards mostly see the Curb Crate and
  // established yards see the bigger seals more often.
  const weights: Record<CrateTierId, number> =
    day >= 20
      ? { curb: 20, estate: 40, executor: 40 }
      : day >= 10
        ? { curb: 35, estate: 40, executor: 25 }
        : { curb: 60, estate: 30, executor: 10 };
  const total = eligible.reduce((a, t) => a + weights[t], 0);
  let roll = rng() * total;
  for (const tier of eligible) {
    roll -= weights[tier];
    if (roll < 0) return tier;
  }
  return eligible[eligible.length - 1];
}

function pieceResale(p: BulkLotPiece): number {
  return MATERIAL_REGISTRY[p.grade].basePricePerKg * p.weightKg * (1 - p.contaminationRate * 0.5);
}
function crateTotals(pieces: BulkLotPiece[]): { totalWeightKg: number; estimatedResale: number } {
  return {
    totalWeightKg: Math.round(pieces.reduce((a, p) => a + p.weightKg, 0) * 10) / 10,
    estimatedResale: Math.round(pieces.reduce((a, p) => a + pieceResale(p), 0) * 100) / 100,
  };
}

/**
 * The day's sealed crate: seeded by day, scrap from the bulk-lot grade
 * pool (same day gates), one piece contaminated, estimated resale scaled
 * into the tier's printed band (always well under the price — crates are
 * for keepsakes, not profit), keepsakes pre-rolled against the current
 * ledger so reloading cannot re-roll them.
 */
export function crateOfferForDay(
  day: number,
  reputation: number,
  ledger: YardLedgerState
): CrateOffer | null {
  const d = clampInt(day, 0, 1_000_000);
  if (d < 2) return null;
  const rng = mulberry32(d * 104729 + 7919);
  const tierId = pickCrateTier(d, reputation, rng);
  if (!tierId) return null;
  const tier = CRATE_TIERS[tierId];
  const pool = LOT_GRADES.filter((g) => d >= g.fromDay);
  // Bigger seals skew to denser value so piece weights stay yard-sane.
  const gradeWeight = (grade: MetalGradeId): number => {
    const base = MATERIAL_REGISTRY[grade].basePricePerKg;
    if (tierId === 'executor') return base >= 4 ? 3 : base >= 1.4 ? 2 : 1;
    if (tierId === 'estate') return base >= 4 ? 2 : 1;
    return 1;
  };
  const pieces: BulkLotPiece[] = [];
  for (let i = 0; i < tier.pieceCount; i += 1) {
    const totalWeight = pool.reduce((a, g) => a + gradeWeight(g.grade), 0);
    let roll = rng() * totalWeight;
    let chosen = pool[pool.length - 1];
    for (const g of pool) {
      roll -= gradeWeight(g.grade);
      if (roll < 0) {
        chosen = g;
        break;
      }
    }
    const weight =
      Math.round((chosen.weight[0] + rng() * (chosen.weight[1] - chosen.weight[0])) * 10) / 10;
    pieces.push({ grade: chosen.grade, weightKg: weight, contaminationRate: 0 });
  }
  // One dirty piece: the printed gamble, same as the bulk lot.
  const dirtyIdx = Math.floor(rng() * pieces.length);
  pieces[dirtyIdx] = {
    ...pieces[dirtyIdx],
    contaminationRate: Math.round((0.08 + rng() * 0.22) * 100) / 100,
  };
  // Scale weights so the seeded resale lands in the printed band.
  const target = tier.resaleBand[0] + rng() * (tier.resaleBand[1] - tier.resaleBand[0]);
  const rawResale = pieces.reduce((a, p) => a + pieceResale(p), 0);
  const scale = rawResale > 0 ? target / rawResale : 1;
  const scaled = pieces.map((p) => ({
    ...p,
    weightKg: Math.max(0.5, Math.min(150, Math.round(p.weightKg * scale * 10) / 10)),
  }));
  const totals = crateTotals(scaled);
  // Pre-roll the keepsakes against a simulated ledger (counters are not
  // committed until the crate is opened; the sealed ids never change).
  let sim = ledger;
  const keepsakeIds: string[] = [];
  for (let i = 0; i < tier.rolls; i += 1) {
    const result = rollKeepsake(tier.source, sim, rng, d, {
      guaranteedRarePlus: i < tier.guaranteedRarePlusRolls,
    });
    sim = result.state;
    if (result.keepsake) keepsakeIds.push(result.keepsake.id);
  }
  return {
    id: `crate_d${d}_${tierId}`,
    day: d,
    tier: tierId,
    price: tier.price,
    pieces: scaled,
    totalWeightKg: totals.totalWeightKg,
    estimatedResale: totals.estimatedResale,
    dirtyPieces: scaled.filter((p) => p.contaminationRate > 0).length,
    keepsakeIds,
  };
}

/**
 * Validate a crate offer from a save/import. Price must be the tier's
 * printed price, piece/roll counts must match the tier, grades and
 * keepsake ids must be real, totals are recomputed, and the resale must
 * stay a sink (<= 85% of price) — anything off-spec is discarded and the
 * store regenerates the day's offer. A corrupt crate cannot mint cash.
 */
export function normalizeCrateOffer(raw: unknown): CrateOffer | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const r = raw as Partial<CrateOffer>;
  if (typeof r.tier !== 'string' || !(r.tier in CRATE_TIERS)) return null;
  const tier = CRATE_TIERS[r.tier as CrateTierId];
  if (r.price !== tier.price) return null;
  if (!Array.isArray(r.pieces) || r.pieces.length !== tier.pieceCount) return null;
  const pieces: BulkLotPiece[] = [];
  for (const p of r.pieces) {
    if (!p || typeof p !== 'object') return null;
    const piece = p as Partial<BulkLotPiece>;
    if (typeof piece.grade !== 'string' || !(piece.grade in MATERIAL_REGISTRY)) return null;
    if (
      typeof piece.weightKg !== 'number' ||
      !Number.isFinite(piece.weightKg) ||
      piece.weightKg <= 0 ||
      piece.weightKg > 150
    ) {
      return null;
    }
    const contamination =
      typeof piece.contaminationRate === 'number' && Number.isFinite(piece.contaminationRate)
        ? Math.max(0, Math.min(1, piece.contaminationRate))
        : 0;
    const weightKg = Math.round(piece.weightKg * 10) / 10;
    if (weightKg <= 0) return null;
    pieces.push({
      grade: piece.grade as MetalGradeId,
      weightKg,
      contaminationRate: Math.round(contamination * 100) / 100,
    });
  }
  if (!Array.isArray(r.keepsakeIds) || r.keepsakeIds.length !== tier.rolls) return null;
  const keepsakeIds: string[] = [];
  for (const id of r.keepsakeIds) {
    if (typeof id !== 'string' || !KEEPSAKE_BY_ID[id]) return null;
    keepsakeIds.push(id);
  }
  const totals = crateTotals(pieces);
  if (totals.estimatedResale > tier.price * 0.85) return null;
  const day = clampInt(r.day, 0, 1_000_000);
  if (day < 2) return null;
  return {
    id: typeof r.id === 'string' && r.id ? r.id.slice(0, 64) : `crate_d${day}_${tier.id}`,
    day,
    tier: tier.id,
    price: tier.price,
    pieces,
    totalWeightKg: totals.totalWeightKg,
    estimatedResale: totals.estimatedResale,
    dirtyPieces: pieces.filter((p) => p.contaminationRate > 0).length,
    keepsakeIds,
  };
}

/**
 * Make sure today's crate offer exists. An offer (or a bought/expired
 * marker) for today stands; a stale or missing one is generated for the
 * day. Day 1 has no crate. Unpurchased offers expire at the bell: the
 * store clears the offer and stamps crateDay, so tomorrow regenerates.
 */
export function ensureCrateOffer(
  state: YardLedgerState,
  day: number,
  reputation: number
): YardLedgerState {
  const d = clampInt(day, 1, 1_000_000, 1);
  if (state.crateDay === d) return state;
  if (d < 2) return { ...state, crateOffer: null, crateDay: d };
  const offer = crateOfferForDay(d, reputation, state);
  return { ...state, crateOffer: offer, crateDay: d };
}

/**
 * Commit a opened crate's rolls to the counters: each sealed keepsake
 * counts as a roll, Rare-or-better resets pity, anything else increments
 * it (capped at the guarantee threshold). The pieces themselves are
 * granted separately with grantKeepsake.
 */
export function applyCrateRollCounters(
  state: YardLedgerState,
  keepsakeIds: string[]
): YardLedgerState {
  let rollsSinceRare = state.rollsSinceRare;
  for (const id of keepsakeIds) {
    const def = KEEPSAKE_BY_ID[id];
    if (!def) continue;
    rollsSinceRare =
      def.rarity === 'rare' || def.rarity === 'legend'
        ? 0
        : Math.min(PITY_ROLLS - 1, rollsSinceRare + 1);
  }
  return {
    ...state,
    rollsSinceRare,
    totalRolls: Math.min(1_000_000_000, state.totalRolls + keepsakeIds.length),
  };
}
