/**
 * Cosmetic character appearance (player customizer + random NPC looks).
 *
 * Pure data + logic, no three.js: the scene layer (src/scene/humans) turns an
 * appearance into a skinned model. The male and female kits share one 62-bone
 * rig and the same clip set. Hair, facial hair and every piece of gear are
 * separate parts built for BOTH bodies, so they are shared ids; only the
 * clothes (top / legs / feet) follow each body's own catalogue, matched by
 * index so switching body keeps the same "slot" of outfit.
 *
 * Nothing here affects gameplay. The only locked items are the Yard Owner
 * Pass "owner's wardrobe" colours below (pure cosmetics).
 */

export type BodyType = 'male' | 'female';

export type HairStyle = 'bald' | 'buzz' | 'slick' | 'curly' | 'long' | 'ponytail' | 'bob' | 'mohawk';
export type FacialHairStyle = 'none' | 'stubble' | 'mustache' | 'goatee' | 'short_beard' | 'full_beard';
export type HeadwearStyle =
  | 'none'
  | 'hard_hat'
  | 'trucker_cap'
  | 'beanie'
  | 'bandana'
  | 'welding_cap'
  | 'cowboy_hat';
export type EyewearStyle = 'none' | 'safety_glasses' | 'welding_goggles';
export type GrimeLevel = 0 | 1 | 2 | 3;

export interface CharacterAppearance {
  body: BodyType;
  hair: HairStyle;
  hairColor: string;
  facialHair: FacialHairStyle;
  /** When true the facial hair uses hairColor. */
  facialHairMatchesHair: boolean;
  facialHairColor: string;
  skinTone: string;
  /** Torso outfit id of this body's catalogue */
  top: string;
  /** Legs outfit id */
  legs: string;
  /** Footwear outfit id */
  feet: string;
  shirtColor: string;
  pantsColor: string;
  shoesColor: string;
  /** One-colour coveralls: work shirt + work pants in coverallColor. */
  coveralls: boolean;
  coverallColor: string;
  vest: boolean;
  vestColor: string;
  headwear: HeadwearStyle;
  headwearColor: string;
  eyewear: EyewearStyle;
  lensColor: string;
  earmuffs: boolean;
  earmuffColor: string;
  gloves: boolean;
  gloveColor: string;
  toolBelt: boolean;
  /** Dirt on clothes and skin, 0 (clean) to 3 (filthy). */
  grime: GrimeLevel;
  namePatch: boolean;
  nameText: string;
}

export interface StyleOption<T extends string = string> {
  id: T;
  label: string;
}

export const HAIR_STYLES: StyleOption<HairStyle>[] = [
  { id: 'bald', label: 'Bald' },
  { id: 'buzz', label: 'Buzz cut' },
  { id: 'slick', label: 'Slicked back' },
  { id: 'curly', label: 'Curly' },
  { id: 'long', label: 'Long' },
  { id: 'ponytail', label: 'Ponytail' },
  { id: 'bob', label: 'Bob' },
  { id: 'mohawk', label: 'Mohawk' },
];

export const FACIAL_HAIR_STYLES: StyleOption<FacialHairStyle>[] = [
  { id: 'none', label: 'Clean shaven' },
  { id: 'stubble', label: 'Stubble' },
  { id: 'mustache', label: 'Mustache' },
  { id: 'goatee', label: 'Goatee' },
  { id: 'short_beard', label: 'Short beard' },
  { id: 'full_beard', label: 'Full beard' },
];

export const HEADWEAR_STYLES: StyleOption<HeadwearStyle>[] = [
  { id: 'none', label: 'None' },
  { id: 'hard_hat', label: 'Hard hat' },
  { id: 'trucker_cap', label: 'Trucker cap' },
  { id: 'beanie', label: 'Beanie' },
  { id: 'bandana', label: 'Bandana' },
  { id: 'welding_cap', label: 'Welding cap' },
  { id: 'cowboy_hat', label: 'Cowboy hat' },
];

export const EYEWEAR_STYLES: StyleOption<EyewearStyle>[] = [
  { id: 'none', label: 'None' },
  { id: 'safety_glasses', label: 'Safety glasses' },
  { id: 'welding_goggles', label: 'Welding goggles (up)' },
];

/** Clothing catalogue per body type, in matching order (index i is the "same" slot). */
export const STYLE_OPTIONS: Record<
  BodyType,
  { top: StyleOption[]; legs: StyleOption[]; feet: StyleOption[] }
> = {
  male: {
    top: [
      { id: 'Worker', label: 'Work shirt' },
      { id: 'Casual_2', label: 'T-shirt' },
      { id: 'Casual_Hoodie', label: 'Hoodie' },
      { id: 'Punk', label: 'Sleeveless' },
      { id: 'Farmer', label: 'Bib overalls' },
    ],
    legs: [
      { id: 'Worker', label: 'Cargo work pants' },
      { id: 'Casual_2', label: 'Jeans' },
      { id: 'Casual_Hoodie', label: 'Shorts' },
      { id: 'Punk', label: 'Ripped jeans' },
      { id: 'Farmer', label: 'Work jeans' },
    ],
    feet: [
      { id: 'Worker', label: 'Steel-toe boots' },
      { id: 'Casual_2', label: 'Sneakers' },
      { id: 'Casual_Hoodie', label: 'High-tops' },
      { id: 'Punk', label: 'Black boots' },
      { id: 'Farmer', label: 'Leather boots' },
    ],
  },
  female: {
    top: [
      { id: 'Worker', label: 'Work shirt' },
      { id: 'Casual', label: 'T-shirt' },
      { id: 'Adventurer', label: 'Field shirt' },
      { id: 'Punk', label: 'Crop top' },
      { id: 'Suit', label: 'Blazer' },
    ],
    legs: [
      { id: 'Worker', label: 'Cargo work pants' },
      { id: 'Casual', label: 'Slim pants' },
      { id: 'Adventurer', label: 'Shorts' },
      { id: 'Punk', label: 'Ripped jeans' },
      { id: 'Suit', label: 'Trousers' },
    ],
    feet: [
      { id: 'Worker', label: 'Steel-toe boots' },
      { id: 'Casual', label: 'Flats' },
      { id: 'Adventurer', label: 'Tall boots' },
      { id: 'Punk', label: 'Platform boots' },
      { id: 'Suit', label: 'Loafers' },
    ],
  },
};

export const SKIN_TONES = ['#f1c9a5', '#e0ac69', '#cead86', '#c68642', '#8d5524', '#5c3a1e'];
/** Natural shades first, then a few dyed ones. */
export const NATURAL_HAIR_COLORS = [
  '#1c1410', '#3e2a1c', '#6b4423', '#8a4b2a', '#b5652e', '#a67b4d', '#d9b46a', '#e8d8a8', '#8a8a8a', '#d6d6d6',
];
export const DYED_HAIR_COLORS = ['#c0262d', '#2f5fd0', '#2f9e55', '#e05aa6', '#6d3bb5'];
export const HAIR_COLORS = [...NATURAL_HAIR_COLORS, ...DYED_HAIR_COLORS];
export const CLOTH_COLORS = [
  '#e9e5dc', '#9a9384', '#3d3f42', '#1f2329', '#2e4761', '#3b6e8c', '#2f5d3a',
  '#6b5a3a', '#7a2f2a', '#991b1b', '#d97706', '#7c3aed', '#0f766e',
];
export const COVERALL_COLORS = ['#2e4761', '#1f2329', '#6b5a3a', '#e05a1a', '#3d3f42', '#2f5d3a', '#9a9384', '#e9e5dc'];
export const VEST_COLORS = ['#f97316', '#e8ff3a', '#facc15', '#22c55e', '#3b82f6', '#ef4444'];
export const HEADWEAR_COLORS = [
  '#facc15', '#f8fafc', '#f97316', '#3b82f6', '#16a34a', '#dc2626',
  '#1f2329', '#6b5a3a', '#2e4761', '#7a2f2a', '#c2a067', '#3d3f42',
];
/** Clear, amber, smoke, blue mirror */
export const LENS_COLORS = ['#c9dbe6', '#e0a530', '#4a5560', '#3a7bd5'];
export const EARMUFF_COLORS = ['#dc2626', '#facc15', '#f97316', '#3b82f6', '#16a34a', '#1f2329'];
export const GLOVE_COLORS = ['#c2a067', '#3f3f3f', '#e8ff3a', '#f97316', '#1f2937', '#dc2626', '#f8fafc'];
export const BOOT_COLORS = ['#3d3f42', '#1f2329', '#6b4423', '#a67b4d', '#7a2f2a', '#c2a067'];

/* ---- Yard Owner Pass cosmetics (owner's wardrobe) ---- */
export const OWNER_GOLD = '#d4a72c';
export const OWNER_VEST_BLACK = '#20242b';
export const OWNER_GLOVE_GOLD = '#c99a2e';
export const OWNER_COVERALL_OXBLOOD = '#5b1f2a';
export const PREMIUM_HEADWEAR_COLORS = [OWNER_GOLD];
export const PREMIUM_VEST_COLORS = [OWNER_VEST_BLACK];
export const PREMIUM_GLOVE_COLORS = [OWNER_GLOVE_GOLD];
export const PREMIUM_COVERALL_COLORS = [OWNER_COVERALL_OXBLOOD];

/** One tap "Owner's set": gold hard hat, black owner's vest, gold-trim gloves, name patch. */
export function applyOwnerSet(a: CharacterAppearance): CharacterAppearance {
  return {
    ...a,
    headwear: 'hard_hat',
    headwearColor: OWNER_GOLD,
    vest: true,
    vestColor: OWNER_VEST_BLACK,
    gloves: true,
    gloveColor: OWNER_GLOVE_GOLD,
    namePatch: true,
    nameText: a.nameText || 'OWNER',
  };
}

export function usesPremiumCosmetics(a: CharacterAppearance): boolean {
  return (
    PREMIUM_HEADWEAR_COLORS.includes(a.headwearColor) ||
    PREMIUM_VEST_COLORS.includes(a.vestColor) ||
    PREMIUM_GLOVE_COLORS.includes(a.gloveColor) ||
    PREMIUM_COVERALL_COLORS.includes(a.coverallColor)
  );
}

/** Without the pass, owner colours fall back to the defaults (e.g. after a refund). */
export function stripPremiumCosmetics(a: CharacterAppearance): CharacterAppearance {
  if (!usesPremiumCosmetics(a)) return a;
  const d = DEFAULT_PLAYER_APPEARANCE;
  return {
    ...a,
    headwearColor: PREMIUM_HEADWEAR_COLORS.includes(a.headwearColor) ? d.headwearColor : a.headwearColor,
    vestColor: PREMIUM_VEST_COLORS.includes(a.vestColor) ? d.vestColor : a.vestColor,
    gloveColor: PREMIUM_GLOVE_COLORS.includes(a.gloveColor) ? d.gloveColor : a.gloveColor,
    coverallColor: PREMIUM_COVERALL_COLORS.includes(a.coverallColor) ? d.coverallColor : a.coverallColor,
  };
}

export const NAME_MAX = 10;

export const DEFAULT_PLAYER_APPEARANCE: CharacterAppearance = {
  body: 'male',
  hair: 'buzz',
  hairColor: '#6b4423',
  facialHair: 'mustache',
  facialHairMatchesHair: true,
  facialHairColor: '#6b4423',
  skinTone: '#cead86',
  top: 'Worker',
  legs: 'Worker',
  feet: 'Worker',
  shirtColor: '#9a9384',
  pantsColor: '#2e4761',
  shoesColor: '#3d3f42',
  coveralls: false,
  coverallColor: '#2e4761',
  vest: true,
  vestColor: '#f97316',
  headwear: 'hard_hat',
  headwearColor: '#facc15',
  eyewear: 'none',
  lensColor: '#c9dbe6',
  earmuffs: false,
  earmuffColor: '#dc2626',
  gloves: true,
  gloveColor: '#c2a067',
  toolBelt: false,
  grime: 1,
  namePatch: false,
  nameText: '',
};

const HEX = /^#[0-9a-f]{6}$/i;

/** Old (v1, per-body head part) hair ids -> shared hairstyles (+ facial hair). */
const LEGACY_HAIR: Record<string, { hair: HairStyle; facial?: FacialHairStyle; hat?: HeadwearStyle }> = {
  Worker: { hair: 'buzz', facial: 'mustache' }, // male worker; female worker handled below
  Casual_2: { hair: 'curly' },
  Casual_Hoodie: { hair: 'long' },
  Punk: { hair: 'mohawk' },
  Farmer: { hair: 'buzz', hat: 'cowboy_hat' },
  Casual: { hair: 'bob' },
  Adventurer: { hair: 'buzz' },
  Suit: { hair: 'bob' },
};

function oneOf<T extends string>(list: StyleOption<T>[], v: unknown): T | undefined {
  return typeof v === 'string' && list.some((o) => o.id === v) ? (v as T) : undefined;
}

function styleIndex(slot: 'top' | 'legs' | 'feet', id: unknown): number {
  for (const b of ['male', 'female'] as BodyType[]) {
    const i = STYLE_OPTIONS[b][slot].findIndex((o) => o.id === id);
    if (i >= 0) return i;
  }
  return -1;
}

function clothing(body: BodyType, slot: 'top' | 'legs' | 'feet', wanted: unknown, fallback: string): string {
  const list = STYLE_OPTIONS[body][slot];
  if (typeof wanted === 'string' && list.some((o) => o.id === wanted)) return wanted;
  const i = styleIndex(slot, wanted);
  if (i >= 0) return list[Math.min(i, list.length - 1)].id;
  const fi = styleIndex(slot, fallback);
  return list[Math.max(0, Math.min(fi, list.length - 1))].id;
}

export function sanitizeName(v: unknown): string {
  if (typeof v !== 'string') return '';
  return v
    .toUpperCase()
    .replace(/[^A-Z0-9 .'-]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, NAME_MAX);
}

/**
 * Coerce anything (old save, partial object, v1 appearance with per-body head
 * ids and hardHat booleans) into a valid appearance. Missing fields fall back
 * to the default; v1 fields are migrated (hardHat -> headwear, worker top ->
 * hi-vis vest, old head ids -> hairstyle + facial hair).
 */
export function normalizeAppearance(raw: unknown): CharacterAppearance {
  const d = DEFAULT_PLAYER_APPEARANCE;
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const isLegacy = typeof r.hardHat === 'boolean' || (typeof r.hair === 'string' && r.hair in LEGACY_HAIR && !oneOf(HAIR_STYLES, r.hair));
  const body: BodyType = r.body === 'female' || r.body === 'male' ? r.body : d.body;
  const col = (v: unknown, fb: string) => (typeof v === 'string' && HEX.test(v) ? v.toLowerCase() : fb);
  const bool = (v: unknown, fb: boolean) => (typeof v === 'boolean' ? v : fb);

  let hair = oneOf(HAIR_STYLES, r.hair);
  let facialHair = oneOf(FACIAL_HAIR_STYLES, r.facialHair);
  let headwear = oneOf(HEADWEAR_STYLES, r.headwear);
  if (!hair && typeof r.hair === 'string' && LEGACY_HAIR[r.hair]) {
    const legacy = LEGACY_HAIR[r.hair];
    hair = r.hair === 'Worker' && body === 'female' ? 'ponytail' : legacy.hair;
    if (!facialHair && body === 'male' && legacy.facial) facialHair = legacy.facial;
    if (!headwear && legacy.hat) headwear = legacy.hat;
  }
  if (!headwear && typeof r.hardHat === 'boolean') headwear = r.hardHat ? 'hard_hat' : 'none';

  const hairColor = col(r.hairColor, d.hairColor);
  const top = clothing(body, 'top', r.top, d.top);
  // v1 had the hi-vis vest baked into the worker top
  const vest = typeof r.vest === 'boolean' ? r.vest : isLegacy ? r.top === 'Worker' : d.vest;
  const grimeN = typeof r.grime === 'number' ? Math.round(r.grime) : isLegacy ? 0 : d.grime;

  return {
    body,
    hair: hair ?? d.hair,
    hairColor,
    facialHair: facialHair ?? (isLegacy ? 'none' : d.facialHair),
    facialHairMatchesHair: bool(r.facialHairMatchesHair, true),
    facialHairColor: col(r.facialHairColor, hairColor),
    skinTone: col(r.skinTone, d.skinTone),
    top,
    legs: clothing(body, 'legs', r.legs, d.legs),
    feet: clothing(body, 'feet', r.feet, d.feet),
    shirtColor: col(r.shirtColor, d.shirtColor),
    pantsColor: col(r.pantsColor, d.pantsColor),
    shoesColor: col(r.shoesColor, d.shoesColor),
    coveralls: bool(r.coveralls, d.coveralls),
    coverallColor: col(r.coverallColor, d.coverallColor),
    vest,
    vestColor: col(r.vestColor, d.vestColor),
    headwear: headwear ?? d.headwear,
    headwearColor: col(r.headwearColor ?? r.hardHatColor, d.headwearColor),
    eyewear: oneOf(EYEWEAR_STYLES, r.eyewear) ?? d.eyewear,
    lensColor: col(r.lensColor, d.lensColor),
    earmuffs: bool(r.earmuffs, d.earmuffs),
    earmuffColor: col(r.earmuffColor, d.earmuffColor),
    gloves: bool(r.gloves, d.gloves),
    gloveColor: col(r.gloveColor, d.gloveColor),
    toolBelt: bool(r.toolBelt, d.toolBelt),
    grime: Math.max(0, Math.min(3, Number.isFinite(grimeN) ? grimeN : d.grime)) as GrimeLevel,
    namePatch: bool(r.namePatch, d.namePatch),
    nameText: sanitizeName(r.nameText),
  };
}

/** Switch body type keeping every option (clothes map by catalogue index). */
export function withBody(a: CharacterAppearance, body: BodyType): CharacterAppearance {
  if (a.body === body) return a;
  const from = STYLE_OPTIONS[a.body];
  const to = STYLE_OPTIONS[body];
  const map = (slot: 'top' | 'legs' | 'feet') => {
    const i = Math.max(0, from[slot].findIndex((o) => o.id === a[slot]));
    return to[slot][Math.min(i, to[slot].length - 1)].id;
  };
  return { ...a, body, top: map('top'), legs: map('legs'), feet: map('feet') };
}

/** The clothes actually worn (coveralls override the top / legs and their colours). */
export function effectiveOutfit(a: CharacterAppearance): {
  top: string;
  legs: string;
  shirtColor: string;
  pantsColor: string;
} {
  if (!a.coveralls) return { top: a.top, legs: a.legs, shirtColor: a.shirtColor, pantsColor: a.pantsColor };
  return {
    top: STYLE_OPTIONS[a.body].top[0].id,
    legs: STYLE_OPTIONS[a.body].legs[0].id,
    shirtColor: a.coverallColor,
    pantsColor: a.coverallColor,
  };
}

/** Facial hair colour after the "match hair" toggle. */
export function facialHairColorOf(a: CharacterAppearance): string {
  return a.facialHairMatchesHair ? a.hairColor : a.facialHairColor;
}

/** Small deterministic PRNG (mulberry32) so a customer looks the same after reload. */
export function seededRandom(seed: string | number): () => number {
  let h = 2166136261 >>> 0;
  const s = String(seed);
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  let t = h >>> 0;
  return () => {
    t = (t + 0x6d2b79f5) >>> 0;
    let x = t;
    x = Math.imul(x ^ (x >>> 15), x | 1);
    x ^= x + Math.imul(x ^ (x >>> 7), x | 61);
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}

function pick<T>(rng: () => number, list: readonly T[]): T {
  return list[Math.floor(rng() * list.length) % list.length];
}

function weighted<T>(rng: () => number, entries: [T, number][]): T {
  const total = entries.reduce((n, e) => n + e[1], 0);
  let x = rng() * total;
  for (const [v, w] of entries) {
    x -= w;
    if (x < 0) return v;
  }
  return entries[entries.length - 1][0];
}

const PPE_HEADWEAR: HeadwearStyle[] = ['hard_hat'];

/**
 * A random civilian look from the same parts as the player. Most customers
 * wear no PPE (no hard hat / vest / safety eyewear / earmuffs / gloves) so the
 * player stays readable as the worker; about one in ten is a tradesperson who
 * still has a vest or safety glasses on. `jacketColor` (personality colour
 * code) tints the top so the existing colour hint survives.
 */
export function randomCustomerAppearance(
  rng: () => number = Math.random,
  jacketColor?: string
): CharacterAppearance {
  const body: BodyType = rng() < 0.5 ? 'male' : 'female';
  const opts = STYLE_OPTIONS[body];
  const civilianTops = opts.top.filter((o) => o.id !== 'Worker');
  const tradie = rng() < 0.1;
  const hairColor = rng() < 0.9 ? pick(rng, NATURAL_HAIR_COLORS) : pick(rng, DYED_HAIR_COLORS);
  const facialHair: FacialHairStyle =
    body === 'male'
      ? weighted(rng, [['none', 4], ['stubble', 3], ['mustache', 1], ['goatee', 1], ['short_beard', 2], ['full_beard', 1]])
      : 'none';
  const headwear: HeadwearStyle = weighted(rng, [
    ['none', 9],
    ['trucker_cap', 4],
    ['beanie', 2],
    ['bandana', 1],
    ['cowboy_hat', 1],
  ]);
  return normalizeAppearance({
    body,
    hair: pick(rng, HAIR_STYLES).id,
    hairColor,
    facialHair,
    facialHairMatchesHair: true,
    skinTone: pick(rng, SKIN_TONES),
    top: pick(rng, civilianTops).id,
    legs: pick(rng, opts.legs).id,
    feet: pick(rng, opts.feet).id,
    shirtColor: jacketColor && HEX.test(jacketColor) ? jacketColor : pick(rng, CLOTH_COLORS),
    pantsColor: pick(rng, CLOTH_COLORS),
    shoesColor: pick(rng, BOOT_COLORS),
    coveralls: false,
    vest: tradie && rng() < 0.6,
    vestColor: pick(rng, VEST_COLORS),
    headwear,
    headwearColor: pick(rng, HEADWEAR_COLORS),
    eyewear: tradie && rng() < 0.5 ? 'safety_glasses' : 'none',
    lensColor: pick(rng, LENS_COLORS),
    earmuffs: false,
    gloves: false,
    toolBelt: false,
    grime: weighted<GrimeLevel>(rng, [[0, 5], [1, 3], [2, 1]]),
    namePatch: false,
    nameText: '',
  });
}

/**
 * A yard worker: same parts, always in PPE (hard hat, hi-vis vest, gloves,
 * steel-toe boots; often eye or ear protection, a tool belt and some grime).
 */
export function randomYardWorkerAppearance(rng: () => number = Math.random): CharacterAppearance {
  const body: BodyType = rng() < 0.5 ? 'male' : 'female';
  const base = randomCustomerAppearance(rng);
  return normalizeAppearance({
    ...base,
    body,
    top: 'Worker',
    legs: 'Worker',
    feet: 'Worker',
    shirtColor: pick(rng, CLOTH_COLORS),
    coveralls: rng() < 0.35,
    coverallColor: pick(rng, COVERALL_COLORS),
    vest: true,
    vestColor: pick(rng, VEST_COLORS),
    headwear: pick(rng, PPE_HEADWEAR),
    headwearColor: pick(rng, HEADWEAR_COLORS.slice(0, 6)),
    eyewear: rng() < 0.5 ? 'safety_glasses' : 'none',
    earmuffs: rng() < 0.3,
    earmuffColor: pick(rng, EARMUFF_COLORS),
    gloves: true,
    gloveColor: pick(rng, GLOVE_COLORS),
    toolBelt: rng() < 0.5,
    shoesColor: pick(rng, BOOT_COLORS),
    facialHair: body === 'male' ? base.facialHair : 'none',
    grime: weighted<GrimeLevel>(rng, [[1, 2], [2, 3], [3, 2]]),
  });
}

/** Stable look for an NPC that has no stored appearance (old saves, sellers). */
export function appearanceForNpc(id: string, jacketColor?: string): CharacterAppearance {
  return randomCustomerAppearance(seededRandom(id), jacketColor);
}

/** True when the look wears any safety gear. */
export function wearsPpe(a: CharacterAppearance): boolean {
  return (
    a.vest ||
    a.gloves ||
    a.earmuffs ||
    a.eyewear !== 'none' ||
    (PPE_HEADWEAR as string[]).includes(a.headwear)
  );
}

// ---------------------------------------------------------------------------
// Animation state selection (pure, unit-tested)
// ---------------------------------------------------------------------------

export type HumanClip =
  | 'Idle'
  | 'Walk'
  | 'Run'
  | 'Interact'
  | 'Wave'
  | 'Talk'
  | 'Sit'
  | 'CarryIdle'
  | 'CarryWalk';

export const ONE_SHOT_CLIPS: ReadonlySet<HumanClip> = new Set(['Interact', 'Wave']);

export type CustomerStatusLike = 'arriving' | 'waiting' | 'leaving_sold' | 'leaving_rejected';

export function selectCustomerClip(status: CustomerStatusLike, negotiating: boolean): HumanClip {
  if (status === 'arriving' || status === 'leaving_sold' || status === 'leaving_rejected') return 'Walk';
  if (negotiating) return 'Talk';
  return 'Idle';
}

export interface PlayerAnimInput {
  mounted: boolean;
  /** horizontal speed, m/s */
  speed: number;
  sprinting: boolean;
  carrying: boolean;
}

export const WALK_SPEED_THRESHOLD = 0.25;

export function selectPlayerClip(p: PlayerAnimInput): HumanClip {
  if (p.mounted) return 'Sit';
  const moving = p.speed > WALK_SPEED_THRESHOLD;
  if (p.carrying) return moving ? 'CarryWalk' : 'CarryIdle';
  if (!moving) return 'Idle';
  return p.sprinting && p.speed > 4.6 ? 'Run' : 'Walk';
}

/** Clip playback rate so feet roughly match ground speed. */
export function locomotionTimeScale(clip: HumanClip, speed: number): number {
  if (clip === 'Walk' || clip === 'CarryWalk') return Math.min(1.6, Math.max(0.6, speed / 2.6));
  if (clip === 'Run') return Math.min(1.4, Math.max(0.8, speed / 5.4));
  return 1;
}
