/**
 * Palette slots of the human kit. Every face of every part has its UV pointing
 * at one texel of a 64x1 palette texture, so a whole character is ONE material
 * and one tiny texture: recolouring is just rewriting 64 texels. The alpha
 * channel of each texel holds how much grime that slot picks up (cloth a lot,
 * skin a little, eyes none); the material's shader reads it.
 *
 * Slot ids must match blender/build_humans.py.
 */
import {
  effectiveOutfit,
  facialHairColorOf,
  type BodyType,
  type CharacterAppearance,
} from '../../sim/characterAppearance';
import { FEMALE_KIT_META, MALE_KIT_META, type HumanKitMeta } from './kitMeta';

export const PALETTE_SIZE = 64;
export const SLOT = {
  SKIN: 0,
  HAIR: 1,
  SCALP: 2,
  SHIRT: 3,
  VEST: 4,
  PANTS: 5,
  SHOES: 6,
  HEADWEAR: 7,
  GLOVES: 8,
  TOP_ACC: 9,
  SHOE_ACC: 10,
  PANTS_ACC: 11,
  SKIN_SHADE: 12,
  BROWS: 13,
  FACIAL: 14,
  STUBBLE: 15,
  VEST_STRIPE: 16,
  HEADWEAR_ACC: 17,
  EYEWEAR_FRAME: 18,
  LENS: 19,
  EARMUFF: 20,
  BELT: 21,
  BELT_ACC: 22,
  FIXED_BASE: 32,
} as const;

/** Grime pick-up per slot (0..1), stored in the texel alpha. */
const GRIME_WEIGHT: Record<number, number> = {
  [SLOT.SKIN]: 0.35,
  [SLOT.SKIN_SHADE]: 0.35,
  [SLOT.HAIR]: 0.25,
  [SLOT.SCALP]: 0.3,
  [SLOT.BROWS]: 0,
  [SLOT.FACIAL]: 0.2,
  [SLOT.STUBBLE]: 0.15,
  [SLOT.SHIRT]: 1,
  [SLOT.VEST]: 0.9,
  [SLOT.VEST_STRIPE]: 0.7,
  [SLOT.PANTS]: 1,
  [SLOT.SHOES]: 1,
  [SLOT.HEADWEAR]: 0.75,
  [SLOT.HEADWEAR_ACC]: 0.75,
  [SLOT.GLOVES]: 1,
  [SLOT.TOP_ACC]: 0.9,
  [SLOT.SHOE_ACC]: 1,
  [SLOT.PANTS_ACC]: 1,
  [SLOT.EYEWEAR_FRAME]: 0.4,
  [SLOT.LENS]: 0.3,
  [SLOT.EARMUFF]: 0.6,
  [SLOT.BELT]: 0.8,
  [SLOT.BELT_ACC]: 0.8,
};
const FIXED_GRIME = 0.4;

export function kitMeta(body: BodyType): HumanKitMeta {
  return body === 'female' ? FEMALE_KIT_META : MALE_KIT_META;
}

export function hexToRgb(hex: string): [number, number, number] {
  const n = parseInt(hex.replace('#', ''), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

type Rgb = [number, number, number];

function shade([r, g, b]: Rgb, k: number): Rgb {
  return [Math.round(r * k), Math.round(g * k), Math.round(b * k)];
}

function mix(a: Rgb, b: Rgb, t: number): Rgb {
  return [0, 1, 2].map((i) => Math.round(a[i] * (1 - t) + b[i] * t)) as Rgb;
}

const HEADWEAR_PART: Record<string, string> = {
  hard_hat: 'Hat_hard_hat',
  trucker_cap: 'Hat_trucker_cap',
  beanie: 'Hat_beanie',
  bandana: 'Hat_bandana',
  welding_cap: 'Hat_welding_cap',
  cowboy_hat: 'Hat_cowboy',
};

/**
 * Part node names (without LOD suffix) that make up this appearance.
 * Headwear presses the hairstyle down to the short scalp layer, so a hat never
 * has hair poking through it.
 */
export function partNamesFor(a: CharacterAppearance): string[] {
  const outfit = effectiveOutfit(a);
  const names = ['Head_Base', 'Scalp', `Body_${outfit.top}`, `Legs_${outfit.legs}`, `Feet_${a.feet}`];
  if (a.hair !== 'bald' && a.hair !== 'buzz' && a.headwear === 'none') names.push(`Hair_${a.hair}`);
  if (a.facialHair !== 'none') names.push(`Facial_${a.facialHair}`);
  if (a.headwear !== 'none') names.push(HEADWEAR_PART[a.headwear]);
  if (a.eyewear !== 'none') names.push(`Eyes_${a.eyewear}`);
  if (a.earmuffs) names.push('Ear_Muffs');
  if (a.vest && outfit.top !== 'Worker') names.push('Vest_HiVis');
  if (a.toolBelt) names.push('Belt_Tool');
  return names;
}

/**
 * RGBA bytes (sRGB colour, grime weight in alpha) of the palette for one
 * character. Pure, so it is unit tested and shared by the game and the
 * customizer preview.
 */
export function buildPaletteBytes(a: CharacterAppearance): Uint8Array {
  const meta = kitMeta(a.body);
  const outfit = effectiveOutfit(a);
  const data = new Uint8Array(PALETTE_SIZE * 4);
  const put = (slot: number, rgb: Rgb) => {
    data[slot * 4] = rgb[0];
    data[slot * 4 + 1] = rgb[1];
    data[slot * 4 + 2] = rgb[2];
    data[slot * 4 + 3] = Math.round(255 * (slot >= SLOT.FIXED_BASE ? FIXED_GRIME : GRIME_WEIGHT[slot] ?? 0.5));
  };
  for (let i = 0; i < PALETTE_SIZE; i++) put(i, [200, 200, 200]);

  const skin = hexToRgb(a.skinTone);
  const hair = hexToRgb(a.hairColor);
  const facial = hexToRgb(facialHairColorOf(a));
  const shirt = hexToRgb(outfit.shirtColor);
  const headwear = hexToRgb(a.headwearColor);
  put(SLOT.SKIN, skin);
  put(SLOT.SKIN_SHADE, shade(skin, 0.82));
  put(SLOT.HAIR, hair);
  put(SLOT.SCALP, a.hair === 'bald' ? shade(skin, 0.94) : hair);
  put(SLOT.BROWS, shade(hair, 0.8));
  put(SLOT.FACIAL, facial);
  put(SLOT.STUBBLE, mix(facial, skin, 0.45));
  put(SLOT.SHIRT, shirt);
  put(SLOT.VEST, a.vest ? hexToRgb(a.vestColor) : shirt);
  put(SLOT.VEST_STRIPE, a.vest ? [214, 219, 222] : shirt);
  put(SLOT.PANTS, hexToRgb(outfit.pantsColor));
  put(SLOT.SHOES, hexToRgb(a.shoesColor));
  put(SLOT.HEADWEAR, headwear);
  const acc: Record<string, Rgb> = {
    trucker_cap: [236, 232, 223],
    beanie: shade(headwear, 0.8),
    bandana: shade(headwear, 0.78),
    welding_cap: mix(headwear, [30, 30, 32], 0.6),
    cowboy_hat: [59, 42, 28],
  };
  put(SLOT.HEADWEAR_ACC, acc[a.headwear] ?? shade(headwear, 0.8));
  put(SLOT.GLOVES, a.gloves ? hexToRgb(a.gloveColor) : skin);
  put(SLOT.EYEWEAR_FRAME, [27, 28, 30]);
  put(SLOT.LENS, hexToRgb(a.lensColor));
  put(SLOT.EARMUFF, hexToRgb(a.earmuffColor));
  put(SLOT.BELT, [107, 74, 43]);
  put(SLOT.BELT_ACC, [138, 106, 69]);

  // Accent slots keep the chosen part's own colour (straps, soles, belts)
  const accent = (part: string, slot: number, fallback: Rgb) => {
    const c = meta.parts[part]?.defaults[String(slot)];
    put(slot, c ? hexToRgb(c) : fallback);
  };
  accent(`Body_${outfit.top}`, SLOT.TOP_ACC, shade(shirt, 0.7));
  accent(`Feet_${a.feet}`, SLOT.SHOE_ACC, shade(hexToRgb(a.shoesColor), 0.7));
  accent(`Legs_${outfit.legs}`, SLOT.PANTS_ACC, shade(hexToRgb(outfit.pantsColor), 0.75));

  meta.fixed.forEach((c, i) => {
    if (SLOT.FIXED_BASE + i < PALETTE_SIZE) put(SLOT.FIXED_BASE + i, hexToRgb(c));
  });
  return data;
}

/** Triangle count of an appearance (full or low-tier LOD). */
export function appearanceTris(a: CharacterAppearance, low: boolean): number {
  const meta = kitMeta(a.body);
  return partNamesFor(a).reduce((n, p) => n + (low ? meta.parts[p]?.trisLow ?? 0 : meta.parts[p]?.tris ?? 0), 0);
}

/**
 * Where the name patch sits, in the model's own space (+Z is the front,
 * +X the wearer's left): on the left chest, just proud of the top or vest.
 */
export function namePatchPlacement(a: CharacterAppearance): { position: [number, number, number]; tilt: number } {
  const top = effectiveOutfit(a).top;
  if (a.body === 'female') {
    const z = a.vest || top === 'Worker' ? 0.1789 : 0.1725;
    return { position: [0.072, 1.41, z + 0.006], tilt: -0.32 };
  }
  const front: Record<string, number> = { Worker: 0.1486, Casual_2: 0.1466, Casual_Hoodie: 0.1723, Farmer: 0.1526, Punk: 0.1507 };
  const z = Math.max(front[top] ?? 0.15, a.vest ? 0.1554 : 0);
  return { position: [0.08, 1.33, z + 0.006], tilt: -0.08 };
}
