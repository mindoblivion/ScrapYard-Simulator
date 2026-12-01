import {
  BALE_STORAGE_POS,
  CRUSHER_OUTPUT_POS,
  CRUSHER_POS,
  DISMANTLING_BAY_POS,
  FLUID_STATION_POS,
  FORKLIFT_PARK_POS,
  FOUNDRY_CHARGE_PAD_POS,
  INBOUND_LANE_X,
  OUTBOUND_LANE_X,
  SHELL_STAGING_POS,
  VEHICLE_INTAKE_POS,
} from '../sim/yardLayout';
import * as THREE from 'three';
import type { PBRSet } from './pbr';
import { texSize, type SkyPreset } from './quality';

/**
 * Photoreal-leaning procedural surface library.
 *
 * Every map is painted on the CPU once (no downloads), at a size capped by the
 * device quality tier, and cached. Each surface produces three textures:
 *   - albedo (sRGB)
 *   - tangent-space normal (from a painted height field)
 *   - ORM: R = baked cavity AO, G = roughness, B = metalness (glTF packing),
 *     shared by aoMap / roughnessMap / metalnessMap so a full PBR set costs
 *     three uploads instead of five.
 *
 * Asking for the same surface at a different UV repeat returns texture clones
 * that share the same image source, so three.js uploads ONE GPU texture per
 * surface no matter how many repeats are requested.
 *
 * Material colour still tints the albedo, so the albedo of tintable surfaces
 * (paint, steel, scrap detail) is kept high-key and near neutral.
 */

/* ------------------------------------------------------------------ */
/* noise                                                               */
/* ------------------------------------------------------------------ */

function hash2(x: number, y: number, seed: number): number {
  let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(seed, 1442695041);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}

function sstep(e0: number, e1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - e0) / (e1 - e0)));
  return t * t * (3 - 2 * t);
}

function clamp01(x: number): number {
  return x < 0 ? 0 : x > 1 ? 1 : x;
}

/** Tileable value noise; px/py are integer periods over the unit square. */
function vnoise(u: number, v: number, px: number, py: number, seed: number): number {
  const x = u * px;
  const y = v * py;
  const x0 = Math.floor(x);
  const y0 = Math.floor(y);
  const fx = x - x0;
  const fy = y - y0;
  const sx = fx * fx * (3 - 2 * fx);
  const sy = fy * fy * (3 - 2 * fy);
  const wx0 = ((x0 % px) + px) % px;
  const wx1 = (wx0 + 1) % px;
  const wy0 = ((y0 % py) + py) % py;
  const wy1 = (wy0 + 1) % py;
  const a = hash2(wx0, wy0, seed);
  const b = hash2(wx1, wy0, seed);
  const c = hash2(wx0, wy1, seed);
  const d = hash2(wx1, wy1, seed);
  const ab = a + (b - a) * sx;
  const cd = c + (d - c) * sx;
  return ab + (cd - ab) * sy;
}

function fbm(u: number, v: number, px: number, py: number, oct: number, seed: number): number {
  let amp = 0.5;
  let sum = 0;
  let norm = 0;
  let qx = px;
  let qy = py;
  for (let o = 0; o < oct; o += 1) {
    sum += vnoise(u, v, qx, qy, seed + o * 31) * amp;
    norm += amp;
    amp *= 0.5;
    qx *= 2;
    qy *= 2;
  }
  return sum / norm;
}

/** Non-tiling fbm for direction-space noise (sky clouds). */
function fbmFree(x: number, y: number, oct: number, seed: number): number {
  let amp = 0.5;
  let sum = 0;
  let norm = 0;
  let f = 1;
  for (let o = 0; o < oct; o += 1) {
    const X = x * f;
    const Y = y * f;
    const x0 = Math.floor(X);
    const y0 = Math.floor(Y);
    const fx = X - x0;
    const fy = Y - y0;
    const sx = fx * fx * (3 - 2 * fx);
    const sy = fy * fy * (3 - 2 * fy);
    const s = seed + o * 31;
    const a = hash2(x0, y0, s);
    const b = hash2(x0 + 1, y0, s);
    const c = hash2(x0, y0 + 1, s);
    const d = hash2(x0 + 1, y0 + 1, s);
    const ab = a + (b - a) * sx;
    const cd = c + (d - c) * sx;
    sum += (ab + (cd - ab) * sy) * amp;
    norm += amp;
    amp *= 0.5;
    f *= 2.03;
  }
  return sum / norm;
}

function rng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* ------------------------------------------------------------------ */
/* layered surface painter                                             */
/* ------------------------------------------------------------------ */

class Layers {
  readonly size: number;
  readonly n: number;
  /** albedo, sRGB-encoded 0..1 */
  readonly a: Float32Array;
  /** height 0..1 */
  readonly h: Float32Array;
  /** roughness 0..1 */
  readonly r: Float32Array;
  /** metalness 0..1 */
  readonly m: Float32Array;
  /** optional alpha (glass / overlay) */
  alpha: Float32Array | null = null;

  constructor(size: number) {
    this.size = size;
    this.n = size * size;
    this.a = new Float32Array(this.n * 3);
    this.h = new Float32Array(this.n);
    this.r = new Float32Array(this.n);
    this.m = new Float32Array(this.n);
  }

  idx(x: number, y: number): number {
    const s = this.size;
    const xi = ((Math.round(x) % s) + s) % s;
    const yi = ((Math.round(y) % s) + s) % s;
    return yi * s + xi;
  }

  /** Per-pixel fill; u,v in 0..1 (v = canvas row, 0 = top of the face). */
  fill(fn: (u: number, v: number, i: number) => void): void {
    const s = this.size;
    for (let y = 0; y < s; y += 1) {
      const v = (y + 0.5) / s;
      for (let x = 0; x < s; x += 1) {
        fn((x + 0.5) / s, v, y * s + x);
      }
    }
  }

  setA(i: number, r: number, g: number, b: number): void {
    this.a[i * 3] = r;
    this.a[i * 3 + 1] = g;
    this.a[i * 3 + 2] = b;
  }

  mixA(i: number, r: number, g: number, b: number, t: number): void {
    const k = i * 3;
    this.a[k] += (r - this.a[k]) * t;
    this.a[k + 1] += (g - this.a[k + 1]) * t;
    this.a[k + 2] += (b - this.a[k + 2]) * t;
  }

  /** Stamp a soft disc (wrapping); fn receives pixel index and falloff 0..1 (1 = centre). */
  disc(cx: number, cy: number, rad: number, fn: (i: number, f: number) => void): void {
    const r = Math.max(0.5, rad);
    const x0 = Math.floor(cx - r);
    const x1 = Math.ceil(cx + r);
    const y0 = Math.floor(cy - r);
    const y1 = Math.ceil(cy + r);
    for (let y = y0; y <= y1; y += 1) {
      for (let x = x0; x <= x1; x += 1) {
        const d = Math.hypot(x - cx, y - cy) / r;
        if (d >= 1) continue;
        fn(this.idx(x, y), 1 - d);
      }
    }
  }

  /** Stamp discs along a segment. */
  line(x0: number, y0: number, x1: number, y1: number, w: number, fn: (i: number, f: number) => void): void {
    const len = Math.hypot(x1 - x0, y1 - y0);
    const steps = Math.max(1, Math.ceil(len / Math.max(0.6, w * 0.45)));
    for (let s = 0; s <= steps; s += 1) {
      const t = s / steps;
      this.disc(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, w, fn);
    }
  }
}

interface BaseSet {
  map: THREE.CanvasTexture;
  normal: THREE.CanvasTexture;
  orm: THREE.CanvasTexture;
  bytes: number;
}

const baseCache = new Map<string, BaseSet>();
const repeatCache = new Map<string, PBRSet>();
let generatedBytes = 0;

function boxBlurWrap(src: Float32Array, size: number, rad: number): Float32Array {
  const tmp = new Float32Array(src.length);
  const out = new Float32Array(src.length);
  const win = rad * 2 + 1;
  for (let y = 0; y < size; y += 1) {
    let acc = 0;
    for (let k = -rad; k <= rad; k += 1) acc += src[y * size + (((k % size) + size) % size)];
    for (let x = 0; x < size; x += 1) {
      tmp[y * size + x] = acc / win;
      const add = (x + rad + 1) % size;
      const rem = (((x - rad) % size) + size) % size;
      acc += src[y * size + add] - src[y * size + rem];
    }
  }
  for (let x = 0; x < size; x += 1) {
    let acc = 0;
    for (let k = -rad; k <= rad; k += 1) acc += tmp[(((k % size) + size) % size) * size + x];
    for (let y = 0; y < size; y += 1) {
      out[y * size + x] = acc / win;
      const add = (y + rad + 1) % size;
      const rem = (((y - rad) % size) + size) % size;
      acc += tmp[add * size + x] - tmp[rem * size + x];
    }
  }
  return out;
}

function makeCanvas(size: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  return [c, c.getContext('2d')!];
}

function finishTexture(canvas: HTMLCanvasElement, srgb: boolean): THREE.CanvasTexture {
  const t = new THREE.CanvasTexture(canvas);
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  t.anisotropy = 4;
  t.generateMipmaps = true;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  return t;
}

/** Turn painted layers into GPU-ready textures. */
function bake(L: Layers, normalStrength: number, aoStrength: number): BaseSet {
  const s = L.size;
  const [ac, actx] = makeCanvas(s);
  const [nc, nctx] = makeCanvas(s);
  const [oc, octx] = makeCanvas(s);
  const aImg = actx.createImageData(s, s);
  const nImg = nctx.createImageData(s, s);
  const oImg = octx.createImageData(s, s);
  const blur = boxBlurWrap(L.h, s, Math.max(2, Math.round(s / 48)));
  const ns = normalStrength * (s / 256);
  for (let y = 0; y < s; y += 1) {
    for (let x = 0; x < s; x += 1) {
      const i = y * s + x;
      const p = i * 4;
      aImg.data[p] = clamp01(L.a[i * 3]) * 255;
      aImg.data[p + 1] = clamp01(L.a[i * 3 + 1]) * 255;
      aImg.data[p + 2] = clamp01(L.a[i * 3 + 2]) * 255;
      aImg.data[p + 3] = L.alpha ? clamp01(L.alpha[i]) * 255 : 255;
      const l = L.h[y * s + ((x - 1 + s) % s)];
      const r = L.h[y * s + ((x + 1) % s)];
      const u = L.h[((y - 1 + s) % s) * s + x];
      const d = L.h[((y + 1) % s) * s + x];
      // canvas row grows downward = -V in texture space, hence (u - d)
      let nx = (l - r) * ns;
      let ny = (d - u) * ns;
      let nz = 1;
      const inv = 1 / Math.hypot(nx, ny, nz);
      nx *= inv;
      ny *= inv;
      nz *= inv;
      nImg.data[p] = (nx * 0.5 + 0.5) * 255;
      nImg.data[p + 1] = (ny * 0.5 + 0.5) * 255;
      nImg.data[p + 2] = (nz * 0.5 + 0.5) * 255;
      nImg.data[p + 3] = 255;
      const cavity = clamp01(1 - Math.max(0, blur[i] - L.h[i]) * aoStrength);
      oImg.data[p] = (0.35 + 0.65 * cavity) * 255;
      oImg.data[p + 1] = clamp01(L.r[i]) * 255;
      oImg.data[p + 2] = clamp01(L.m[i]) * 255;
      oImg.data[p + 3] = 255;
    }
  }
  actx.putImageData(aImg, 0, 0);
  nctx.putImageData(nImg, 0, 0);
  octx.putImageData(oImg, 0, 0);
  const bytes = s * s * 4 * 3 * 1.33;
  generatedBytes += bytes;
  return {
    map: finishTexture(ac, true),
    normal: finishTexture(nc, false),
    orm: finishTexture(oc, false),
    bytes,
  };
}

function cloneRepeat(t: THREE.Texture, rx: number, ry: number): THREE.Texture {
  const c = t.clone(); // shares t.source -> one GPU upload
  c.repeat.set(rx, ry);
  c.needsUpdate = true;
  return c;
}

function surface(
  name: string,
  rx: number,
  ry: number,
  build: () => BaseSet
): PBRSet {
  const key = `${name}:${rx}x${ry}`;
  const hit = repeatCache.get(key);
  if (hit) return hit;
  let base = baseCache.get(name);
  if (!base) {
    base = build();
    baseCache.set(name, base);
  }
  const orm = cloneRepeat(base.orm, rx, ry);
  const set: PBRSet = {
    map: cloneRepeat(base.map, rx, ry),
    normalMap: cloneRepeat(base.normal, rx, ry),
    roughnessMap: orm,
    metalnessMap: orm,
    aoMap: orm,
  };
  repeatCache.set(key, set);
  return set;
}

/** Debug: how much procedural texture data has been generated (bytes, incl. mips). */
export function getTextureStats(): { surfaces: number; repeats: number; megabytes: number } {
  return {
    surfaces: baseCache.size,
    repeats: repeatCache.size,
    megabytes: Math.round((generatedBytes / 1048576) * 10) / 10,
  };
}

/* ------------------------------------------------------------------ */
/* shared weathering passes                                            */
/* ------------------------------------------------------------------ */

/** Thin bright scratches that expose bare metal. */
function scratches(L: Layers, count: number, seed: number, bright: number, metal: number): void {
  const rnd = rng(seed);
  const s = L.size;
  for (let k = 0; k < count; k += 1) {
    let x = rnd() * s;
    let y = rnd() * s;
    let ang = rnd() * Math.PI * 2;
    const segs = 2 + Math.floor(rnd() * 4);
    const w = 0.35 + rnd() * 0.5;
    for (let g = 0; g < segs; g += 1) {
      const len = (0.02 + rnd() * 0.07) * s;
      const nx = x + Math.cos(ang) * len;
      const ny = y + Math.sin(ang) * len;
      L.line(x, y, nx, ny, w, (i, f) => {
        L.mixA(i, bright, bright, bright * 0.98, 0.55 * f);
        L.h[i] -= 0.08 * f;
        L.r[i] = Math.min(L.r[i], 0.32 + (1 - f) * 0.2);
        L.m[i] = Math.max(L.m[i], metal * f);
      });
      x = nx;
      y = ny;
      ang += (rnd() - 0.5) * 0.5;
    }
  }
}

/** Rust drips running down (canvas +y) from a source mask. */
function rustStreaks(L: Layers, count: number, seed: number, strength: number): void {
  const rnd = rng(seed);
  const s = L.size;
  for (let k = 0; k < count; k += 1) {
    const x = rnd() * s;
    const y0 = rnd() * s;
    const len = (0.08 + rnd() * 0.35) * s;
    const w = 0.8 + rnd() * 2.2;
    const steps = Math.ceil(len);
    for (let t = 0; t < steps; t += 1) {
      const fade = 1 - t / steps;
      const wob = Math.sin(t * 0.09 + k) * 0.8;
      L.disc(x + wob, y0 + t, w * (0.6 + fade * 0.6), (i, f) => {
        const a = f * fade * strength;
        L.mixA(i, 0.42, 0.22, 0.11, a);
        L.r[i] += (0.82 - L.r[i]) * a;
        L.m[i] *= 1 - a * 0.7;
      });
    }
  }
}

/** Dark grime / grease gathering at the bottom of a face plus smudges. */
function grime(L: Layers, seed: number, bottom: number, smudges: number, greasy = false): void {
  L.fill((u, v, i) => {
    const n = fbm(u, v, 5, 5, 4, seed);
    const g = sstep(0.55, 1.0, v + (n - 0.5) * 0.35) * bottom;
    L.mixA(i, 0.16, 0.14, 0.11, g * 0.75);
    L.r[i] += (0.9 - L.r[i]) * g * 0.5;
    L.m[i] *= 1 - g * 0.6;
  });
  const rnd = rng(seed + 999);
  const s = L.size;
  for (let k = 0; k < smudges; k += 1) {
    const x = rnd() * s;
    const y = rnd() * s;
    const r = (0.02 + rnd() * 0.07) * s;
    L.disc(x, y, r, (i, f) => {
      const a = f * f * (0.35 + rnd() * 0.02);
      L.mixA(i, 0.1, 0.09, 0.08, a);
      if (greasy) {
        L.r[i] += (0.28 - L.r[i]) * a; // grease is glossy
      } else {
        L.r[i] += (0.95 - L.r[i]) * a;
      }
    });
  }
}

/* ------------------------------------------------------------------ */
/* worn paint with chipped edges                                       */
/* ------------------------------------------------------------------ */

export function getPaintedMetalSet(rx = 2, ry = 2): PBRSet {
  return surface('painted', rx, ry, () => {
    const L = new Layers(texSize(256));
    L.fill((u, v, i) => {
      const wear = fbm(u, v, 6, 6, 5, 211);
      const edge = fbm(u, v, 3, 3, 3, 77);
      // chips concentrate in bands (edges of panels map to borders of the face)
      const border = Math.max(sstep(0.86, 0.99, Math.abs(u - 0.5) * 2), sstep(0.86, 0.99, Math.abs(v - 0.5) * 2));
      const chipField = wear + border * 0.28 + (edge - 0.5) * 0.15;
      const chip = sstep(0.66, 0.7, chipField);
      const rustHalo = sstep(0.6, 0.66, chipField) * (1 - chip);
      const orange = fbm(u, v, 24, 24, 3, 409);
      const fade = 0.86 + (fbm(u, v, 2, 2, 3, 15) - 0.5) * 0.12;
      // paint (high-key, tinted by material colour), slight chalky fade
      let r = fade;
      let g = fade * 0.99;
      let b = fade * 0.97;
      // rust ring around chips
      r += (0.5 - r) * rustHalo * 0.8;
      g += (0.32 - g) * rustHalo * 0.8;
      b += (0.2 - b) * rustHalo * 0.8;
      // exposed metal / rust in chip
      const bare = orange > 0.55 ? 1 : 0;
      r += ((bare ? 0.34 : 0.4) - r) * chip;
      g += ((bare ? 0.33 : 0.24) - g) * chip;
      b += ((bare ? 0.32 : 0.14) - b) * chip;
      L.setA(i, r, g, b);
      L.h[i] = 0.6 - chip * 0.22 + (fbm(u, v, 48, 48, 2, 87) - 0.5) * 0.04;
      L.r[i] = 0.5 + (orange - 0.5) * 0.1 + chip * (bare ? -0.05 : 0.35) + rustHalo * 0.2;
      L.m[i] = chip * (bare ? 0.75 : 0.2);
    });
    scratches(L, 90, 7771, 0.62, 0.7);
    rustStreaks(L, 26, 3301, 0.35);
    grime(L, 515, 0.6, 14);
    return bake(L, 2.0, 5);
  });
}

/* ------------------------------------------------------------------ */
/* brushed / scratched steel with grease                               */
/* ------------------------------------------------------------------ */

export function getBrushedSteelSet(rx = 2, ry = 2): PBRSet {
  return surface('steel', rx, ry, () => {
    const L = new Layers(texSize(256));
    L.fill((u, v, i) => {
      const brush = vnoise(u, v, 2, 160, 401) * 0.6 + vnoise(u, v, 4, 320, 402) * 0.4;
      const cloud = fbm(u, v, 4, 4, 4, 404);
      const tone = 0.74 + (brush - 0.5) * 0.08 + (cloud - 0.5) * 0.1;
      L.setA(i, tone, tone * 1.0, tone * 1.01);
      L.h[i] = 0.5 + (brush - 0.5) * 0.08;
      L.r[i] = 0.42 + (cloud - 0.5) * 0.22 + (brush - 0.5) * 0.08;
      L.m[i] = 0.96;
      // tarnish / heat-tint patches
      const tarnish = sstep(0.62, 0.8, fbm(u, v, 3, 3, 4, 405));
      L.mixA(i, 0.52, 0.5, 0.46, tarnish * 0.5);
      L.r[i] += tarnish * 0.15;
    });
    scratches(L, 160, 9981, 0.95, 1);
    grime(L, 777, 0.5, 18, true);
    rustStreaks(L, 6, 812, 0.18);
    return bake(L, 1.4, 4);
  });
}

/* ------------------------------------------------------------------ */
/* rust gradients (heavy oxidised steel)                               */
/* ------------------------------------------------------------------ */

export function getRustySteelSet(rx = 1, ry = 1): PBRSet {
  return surface('rust', rx, ry, () => {
    const L = new Layers(texSize(256));
    L.fill((u, v, i) => {
      const big = fbm(u, v, 3, 3, 5, 601);
      const mid = fbm(u, v, 12, 12, 4, 602);
      const pit = fbm(u, v, 64, 64, 2, 603);
      const flake = sstep(0.55, 0.6, fbm(u, v, 9, 9, 4, 604));
      // gradient: bare steel -> brown oxide -> orange bloom -> dark scale
      const rust = sstep(0.32, 0.6, big + (v - 0.5) * 0.25);
      const bloom = sstep(0.55, 0.75, mid) * rust;
      const scale = sstep(0.62, 0.8, big) * (1 - bloom * 0.6);
      let r = 0.5;
      let g = 0.49;
      let b = 0.47; // steel
      r += (0.46 - r) * rust;
      g += (0.27 - g) * rust;
      b += (0.15 - b) * rust;
      r += (0.6 - r) * bloom * 0.6;
      g += (0.35 - g) * bloom * 0.6;
      b += (0.17 - b) * bloom * 0.6;
      r += (0.24 - r) * scale * 0.7;
      g += (0.14 - g) * scale * 0.7;
      b += (0.09 - b) * scale * 0.7;
      const grain = (pit - 0.5) * 0.12;
      L.setA(i, r + grain, g + grain * 0.8, b + grain * 0.6);
      L.h[i] = 0.5 + rust * (pit - 0.5) * 0.5 + flake * rust * 0.12 - (1 - rust) * 0.05;
      L.r[i] = 0.5 + rust * 0.42 + (pit - 0.5) * 0.08;
      L.m[i] = (1 - rust) * 0.92 + rust * 0.08;
    });
    rustStreaks(L, 40, 6061, 0.45);
    scratches(L, 30, 6062, 0.6, 0.85);
    return bake(L, 3.2, 7);
  });
}

/* ------------------------------------------------------------------ */
/* scrap detail (near-neutral multiplier for tinted scrap items)       */
/* ------------------------------------------------------------------ */

export function getScrapDetailSet(rx = 1, ry = 1): PBRSet {
  return surface('scrap', rx, ry, () => {
    const L = new Layers(texSize(256));
    L.fill((u, v, i) => {
      const dent = fbm(u, v, 5, 5, 4, 701);
      const n = fbm(u, v, 20, 20, 3, 702);
      const ox = sstep(0.66, 0.82, fbm(u, v, 4, 4, 5, 703));
      const t = 0.92 + (n - 0.5) * 0.12;
      L.setA(i, t, t, t * 0.99);
      // oxidation spots: warm-dark multiplier
      L.mixA(i, 0.62, 0.48, 0.38, ox * 0.6);
      L.h[i] = 0.5 + (dent - 0.5) * 0.7;
      L.r[i] = 0.9 + (n - 0.5) * 0.2 + ox * 0.1;
      L.m[i] = 1 - ox * 0.5;
    });
    scratches(L, 70, 7031, 1.0, 1);
    grime(L, 7032, 0.35, 10);
    return bake(L, 3.0, 5);
  });
}

/* ------------------------------------------------------------------ */
/* tyre rubber: tread, cracks, dust                                    */
/* ------------------------------------------------------------------ */

export function getTireSet(rx = 3, ry = 1): PBRSet {
  return surface('tire', rx, ry, () => {
    const L = new Layers(texSize(256));
    const blocks = 12;
    L.fill((u, v, i) => {
      // chevron tread blocks around the circumference (u), across width (v)
      const across = Math.abs(v - 0.5) * 2;
      const chevron = (u * blocks + across * 0.6) % 1;
      const groove = sstep(0.0, 0.08, chevron) * (1 - sstep(0.78, 0.86, chevron));
      const center = sstep(0.06, 0.1, Math.abs(v - 0.5));
      const tread = groove * center;
      const rub = fbm(u, v, 24, 8, 3, 801);
      const dust = sstep(0.45, 0.85, fbm(u, v, 6, 3, 4, 802)) * 0.55 + (1 - tread) * 0.25;
      let r = 0.09 + (rub - 0.5) * 0.03;
      let g = r;
      let b = r * 1.05;
      r += (0.42 - r) * dust * 0.55;
      g += (0.38 - g) * dust * 0.55;
      b += (0.33 - b) * dust * 0.55;
      L.setA(i, r, g, b);
      L.h[i] = 0.35 + tread * 0.45 + (rub - 0.5) * 0.05;
      L.r[i] = 0.82 + dust * 0.15 - tread * 0.08;
      L.m[i] = 0;
    });
    // weather cracks (ozone cracking) on sidewalls
    const rnd = rng(8803);
    const s = L.size;
    for (let k = 0; k < 140; k += 1) {
      const x = rnd() * s;
      const y = rnd() < 0.5 ? rnd() * s * 0.12 : s - rnd() * s * 0.12;
      const len = (0.01 + rnd() * 0.025) * s;
      const a = (rnd() - 0.5) * 0.6;
      L.line(x, y, x + Math.cos(a) * len, y + Math.sin(a) * len, 0.5, (i, f) => {
        L.mixA(i, 0.03, 0.03, 0.03, f * 0.8);
        L.h[i] -= 0.2 * f;
      });
    }
    return bake(L, 4.0, 6);
  });
}

/* ------------------------------------------------------------------ */
/* corrugated rusty sheet (fences, shed walls)                         */
/* ------------------------------------------------------------------ */

export function getCorrugatedSet(rx = 4, ry = 2): PBRSet {
  return surface('corrugated', rx, ry, () => {
    const L = new Layers(texSize(256));
    const ribs = 8;
    L.fill((u, v, i) => {
      const rib = Math.sin(u * Math.PI * 2 * ribs);
      const shade = rib * 0.5 + 0.5;
      const big = fbm(u, v, 3, 3, 5, 901);
      // rust heavier toward the bottom (canvas v -> 1) and in the rib valleys
      const rust = sstep(0.42, 0.66, big + (v - 0.5) * 0.45 + (1 - shade) * 0.08);
      const bloom = sstep(0.6, 0.8, fbm(u, v, 14, 14, 3, 902)) * rust;
      const galv = 0.6 + (fbm(u, v, 10, 10, 3, 903) - 0.5) * 0.12; // weathered galvanised zinc
      let r = galv * 0.98;
      let g = galv;
      let b = galv * 0.98;
      r += (0.44 - r) * rust;
      g += (0.26 - g) * rust;
      b += (0.15 - b) * rust;
      r += (0.62 - r) * bloom * 0.6;
      g += (0.34 - g) * bloom * 0.6;
      b += (0.14 - b) * bloom * 0.6;
      const ao = 0.82 + shade * 0.18;
      L.setA(i, r * ao, g * ao, b * ao);
      L.h[i] = 0.5 + rib * 0.42 + rust * (fbm(u, v, 48, 48, 2, 904) - 0.5) * 0.12;
      L.r[i] = 0.52 + rust * 0.38;
      L.m[i] = 0.7 * (1 - rust);
    });
    rustStreaks(L, 70, 9905, 0.5);
    // dirt splash along the bottom edge
    grime(L, 9906, 0.9, 6);
    return bake(L, 3.0, 3);
  });
}

/* ------------------------------------------------------------------ */
/* weathered concrete slab                                             */
/* ------------------------------------------------------------------ */

function cracks(L: Layers, count: number, seed: number, depth: number, tone: [number, number, number]): void {
  const rnd = rng(seed);
  const s = L.size;
  for (let c = 0; c < count; c += 1) {
    let x = rnd() * s;
    let y = rnd() * s;
    let ang = rnd() * Math.PI * 2;
    const steps = 6 + Math.floor(rnd() * 14);
    let w = 0.7 + rnd() * 0.9;
    for (let k = 0; k < steps; k += 1) {
      ang += (rnd() - 0.5) * 1.0;
      const len = (0.012 + rnd() * 0.03) * s;
      const nx = x + Math.cos(ang) * len;
      const ny = y + Math.sin(ang) * len;
      L.line(x, y, nx, ny, w, (i, f) => {
        L.mixA(i, tone[0], tone[1], tone[2], f * 0.85);
        L.h[i] -= depth * f;
        L.r[i] = Math.max(L.r[i], 0.95);
      });
      if (rnd() < 0.18) {
        // branch
        const ba = ang + (rnd() < 0.5 ? 1 : -1) * (0.6 + rnd() * 0.6);
        const bl = (0.01 + rnd() * 0.03) * s;
        L.line(nx, ny, nx + Math.cos(ba) * bl, ny + Math.sin(ba) * bl, w * 0.6, (i, f) => {
          L.mixA(i, tone[0], tone[1], tone[2], f * 0.7);
          L.h[i] -= depth * 0.6 * f;
        });
      }
      x = nx;
      y = ny;
      w *= 0.94;
    }
  }
}

function oilStains(L: Layers, count: number, seed: number, minR: number, maxR: number): void {
  const rnd = rng(seed);
  const s = L.size;
  for (let k = 0; k < count; k += 1) {
    const x = rnd() * s;
    const y = rnd() * s;
    const r = (minR + rnd() * (maxR - minR)) * s;
    const irregular = rnd() * 10;
    L.disc(x, y, r, (i, f) => {
      const px = i % s;
      const py = Math.floor(i / s);
      const wob = vnoise(px / s, py / s, 32, 32, Math.floor(irregular * 1000)) * 0.5;
      const a = sstep(0.0, 0.5, f - wob * 0.6) * 0.7;
      L.mixA(i, 0.07, 0.065, 0.06, a);
      L.r[i] += (0.3 - L.r[i]) * a; // oil sheen
    });
  }
}

export function getConcreteSet(rx = 2, ry = 2): PBRSet {
  return surface('concrete', rx, ry, () => {
    const L = new Layers(texSize(256));
    L.fill((u, v, i) => {
      const big = fbm(u, v, 3, 3, 5, 1001);
      const mid = fbm(u, v, 14, 14, 3, 1002);
      const agg = vnoise(u, v, 128, 128, 1003);
      const stain = sstep(0.6, 0.85, fbm(u, v, 4, 4, 4, 1004));
      const t = 0.62 + (big - 0.5) * 0.14 + (mid - 0.5) * 0.08 + (agg > 0.82 ? 0.08 : agg < 0.1 ? -0.07 : 0);
      L.setA(i, t, t * 0.985, t * 0.95);
      // water / rust stains
      L.mixA(i, 0.4, 0.34, 0.27, stain * 0.4);
      L.h[i] = 0.55 + (mid - 0.5) * 0.1 + (agg - 0.5) * 0.08;
      L.r[i] = 0.88 + (agg - 0.5) * 0.1 - stain * 0.05;
      L.m[i] = 0;
    });
    cracks(L, 8, 1005, 0.25, [0.2, 0.19, 0.17]);
    oilStains(L, 4, 1006, 0.04, 0.12);
    // tyre scuffs
    const rnd = rng(1007);
    const s = L.size;
    for (let k = 0; k < 6; k += 1) {
      const y = rnd() * s;
      const x = rnd() * s;
      L.line(x, y, x + s * (0.2 + rnd() * 0.3), y + (rnd() - 0.5) * s * 0.1, 2.5 * (s / 256), (i, f) => {
        L.mixA(i, 0.2, 0.2, 0.2, f * 0.25);
      });
    }
    return bake(L, 2.4, 6);
  });
}

/* ------------------------------------------------------------------ */
/* cracked asphalt                                                     */
/* ------------------------------------------------------------------ */

export function getAsphaltSet(rx = 2, ry = 2): PBRSet {
  return surface('asphalt', rx, ry, () => {
    const L = new Layers(texSize(256));
    L.fill((u, v, i) => {
      const big = fbm(u, v, 3, 3, 4, 1101);
      const agg = vnoise(u, v, 160, 160, 1102);
      const agg2 = vnoise(u, v, 90, 90, 1103);
      const patch = sstep(0.62, 0.64, fbm(u, v, 2, 2, 3, 1104)); // repair patch
      let t = 0.2 + (big - 0.5) * 0.06 + (agg > 0.8 ? 0.12 : 0) + (agg2 > 0.86 ? 0.08 : 0);
      t = t * (1 - patch) + (0.12 + (agg - 0.5) * 0.03) * patch;
      L.setA(i, t, t * 0.99, t * 0.97);
      L.h[i] = 0.5 + (agg - 0.5) * 0.18 + patch * 0.04;
      L.r[i] = 0.86 + (agg - 0.5) * 0.12 - patch * 0.12;
      L.m[i] = 0;
    });
    cracks(L, 14, 1105, 0.3, [0.05, 0.05, 0.05]);
    oilStains(L, 6, 1106, 0.03, 0.09);
    return bake(L, 3.0, 6);
  });
}

/* ------------------------------------------------------------------ */
/* yard ground: dirt + gravel + damp                                    */
/* ------------------------------------------------------------------ */

export function getGroundSet(rx = 4, ry = 3): PBRSet {
  return surface('ground', rx, ry, () => {
    const L = new Layers(texSize(512));
    L.fill((u, v, i) => {
      const patch = fbm(u, v, 3, 3, 5, 1201);
      const mid = fbm(u, v, 12, 12, 4, 1202);
      const fine = vnoise(u, v, 200, 200, 1203);
      const damp = sstep(0.6, 0.8, fbm(u, v, 4, 4, 4, 1204));
      const gravelBias = sstep(0.4, 0.6, patch);
      // packed dirt (warm brown) <-> grey gravel bed
      const dr = 0.53 + (mid - 0.5) * 0.1;
      const dg = 0.46 + (mid - 0.5) * 0.09;
      const db = 0.37 + (mid - 0.5) * 0.07;
      const gr = 0.57 + (mid - 0.5) * 0.08;
      const gg = 0.55 + (mid - 0.5) * 0.08;
      const gb = 0.51 + (mid - 0.5) * 0.07;
      const f = (fine - 0.5) * 0.08;
      let r = dr + (gr - dr) * gravelBias + f;
      let g = dg + (gg - dg) * gravelBias + f;
      let b = db + (gb - db) * gravelBias + f;
      const wet = damp * 0.45;
      r *= 1 - wet * 0.45;
      g *= 1 - wet * 0.45;
      b *= 1 - wet * 0.42;
      L.setA(i, r, g, b);
      L.h[i] = 0.45 + (mid - 0.5) * 0.25 + (fine - 0.5) * 0.08;
      L.r[i] = 0.94 - wet * 0.35;
      L.m[i] = 0;
    });
    // individual stones
    const rnd = rng(1205);
    const s = L.size;
    const stones = Math.round(1900 * (s / 512) * (s / 512));
    for (let k = 0; k < stones; k += 1) {
      const x = rnd() * s;
      const y = rnd() * s;
      const r = (0.9 + rnd() * 2.6) * (s / 512);
      const tone = 0.46 + rnd() * 0.26;
      const warm = 0.03 + rnd() * 0.05;
      L.disc(x, y, r, (i, f) => {
        const a = sstep(0.0, 0.35, f);
        L.mixA(i, tone + warm, tone + warm * 0.6, tone - warm * 0.2, a * 0.6);
        L.h[i] = Math.max(L.h[i], 0.5 + f * 0.3);
        L.r[i] += (0.84 - L.r[i]) * a;
      });
    }
    cracks(L, 3, 1206, 0.14, [0.26, 0.22, 0.18]);
    return bake(L, 3.0, 8);
  });
}

/* ------------------------------------------------------------------ */
/* dirty glass / polycarbonate                                          */
/* ------------------------------------------------------------------ */

export function getDirtyGlassSet(rx = 1, ry = 1): PBRSet {
  return surface('glass', rx, ry, () => {
    const L = new Layers(texSize(256));
    L.alpha = new Float32Array(L.n);
    L.fill((u, v, i) => {
      const film = fbm(u, v, 4, 4, 5, 1301);
      const bottom = sstep(0.55, 1.0, v + (film - 0.5) * 0.3);
      // wiper arc: cleaner region in the middle
      const arc = 1 - sstep(0.25, 0.45, Math.hypot(u - 0.5, (v - 0.95) * 0.9) - 0.15);
      const dirt = clamp01(film * 0.45 + bottom * 0.5 - arc * 0.25);
      L.setA(i, 0.62 - dirt * 0.25, 0.6 - dirt * 0.27, 0.56 - dirt * 0.3);
      L.alpha![i] = 0.18 + dirt * 0.6;
      L.h[i] = 0.5 + dirt * 0.05;
      L.r[i] = 0.08 + dirt * 0.7;
      L.m[i] = 0;
    });
    // water spots
    const rnd = rng(1302);
    const s = L.size;
    for (let k = 0; k < 160; k += 1) {
      L.disc(rnd() * s, rnd() * s, (0.6 + rnd() * 2.2) * (s / 256), (i, f) => {
        L.alpha![i] = Math.min(1, L.alpha![i] + f * 0.25);
        L.r[i] += (0.6 - L.r[i]) * f;
      });
    }
    return bake(L, 0.5, 0);
  });
}

/* ------------------------------------------------------------------ */
/* unique yard overlay: tyre tracks, oil, damp, macro colour variation */
/* ------------------------------------------------------------------ */

export interface YardOverlay {
  /** RGBA decal composited over the tiled ground (sRGB colour, alpha = blend) */
  decal: THREE.CanvasTexture;
  /** R = wetness (lowers roughness, darkens), G = track compaction */
  wet: THREE.CanvasTexture;
}

let yardOverlay: YardOverlay | null = null;

/**
 * Painted 1:1 over the 62 x 46 m yard plane centred at (0, -1). Tracks follow
 * the forklift / vehicle routes between stations, oil pools sit where machines
 * park, and broad tonal variation hides tiling of the ground set.
 */
const LAYOUT_FOR_TRACKS = {
  inX: INBOUND_LANE_X,
  outX: OUTBOUND_LANE_X,
  parkX: FORKLIFT_PARK_POS[0],
  parkZ: FORKLIFT_PARK_POS[2],
  baleX: BALE_STORAGE_POS[0],
  baleZ: BALE_STORAGE_POS[2],
  crushX: CRUSHER_POS[0],
  crushZ: CRUSHER_POS[2],
  crushOutX: CRUSHER_OUTPUT_POS[0],
  crushOutZ: CRUSHER_OUTPUT_POS[2],
  chargeX: FOUNDRY_CHARGE_PAD_POS[0],
  chargeZ: FOUNDRY_CHARGE_PAD_POS[2],
  intakeX: VEHICLE_INTAKE_POS[0],
  intakeZ: VEHICLE_INTAKE_POS[2],
  bayX: DISMANTLING_BAY_POS[0],
  bayZ: DISMANTLING_BAY_POS[2],
  fluidX: FLUID_STATION_POS[0],
  fluidZ: FLUID_STATION_POS[2],
  stageX: SHELL_STAGING_POS[0],
  stageZ: SHELL_STAGING_POS[2],
};

export function getYardOverlayTextures(): YardOverlay {
  if (yardOverlay) return yardOverlay;
  const size = texSize(1024) >= 1024 ? 1024 : 512;
  const W = size;
  const H = Math.round(size * (46 / 62));
  const toX = (wx: number) => ((wx + 31) / 62) * W;
  const toY = (wz: number) => ((wz + 24) / 46) * H;
  const m2px = W / 62;

  const dc = document.createElement('canvas');
  dc.width = W;
  dc.height = H;
  const dctx = dc.getContext('2d')!;
  const wc = document.createElement('canvas');
  wc.width = 256;
  wc.height = Math.round(256 * (46 / 62));
  const wctx = wc.getContext('2d')!;
  const wsx = wc.width / W;
  wctx.fillStyle = 'rgb(0,0,0)';
  wctx.fillRect(0, 0, wc.width, wc.height);

  // macro tonal variation (low frequency, breaks the tiled look)
  const img = dctx.createImageData(W, H);
  for (let y = 0; y < H; y += 1) {
    for (let x = 0; x < W; x += 1) {
      const n = fbmFree(x / W * 5, y / H * 4, 4, 1401);
      const n2 = fbmFree(x / W * 13, y / H * 10, 3, 1402);
      const p = (y * W + x) * 4;
      const dark = n < 0.5;
      img.data[p] = dark ? 44 : 150;
      img.data[p + 1] = dark ? 38 : 138;
      img.data[p + 2] = dark ? 31 : 118;
      img.data[p + 3] = Math.min(255, Math.abs(n - 0.5) * 2 * 80 + Math.abs(n2 - 0.5) * 30);
    }
  }
  dctx.putImageData(img, 0, 0);

  const rnd = rng(1403);
  type P = [number, number];
  const curve = (pts: P[], gauge: number, width: number, alpha: number) => {
    // two wheel ruts along a smoothed polyline
    const smooth: P[] = [];
    for (let i = 0; i < pts.length - 1; i += 1) {
      const p0 = pts[Math.max(0, i - 1)];
      const p1 = pts[i];
      const p2 = pts[i + 1];
      const p3 = pts[Math.min(pts.length - 1, i + 2)];
      for (let t = 0; t < 1; t += 0.05) {
        const t2 = t * t;
        const t3 = t2 * t;
        const f = (a: number, b: number, c: number, d: number) =>
          0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
        smooth.push([f(p0[0], p1[0], p2[0], p3[0]), f(p0[1], p1[1], p2[1], p3[1])]);
      }
    }
    smooth.push(pts[pts.length - 1]);
    for (const side of [-1, 1]) {
      for (let pass = 0; pass < 2; pass += 1) {
        dctx.beginPath();
        wctx.beginPath();
        smooth.forEach(([x, z], i) => {
          const nxt = smooth[Math.min(smooth.length - 1, i + 1)];
          const prv = smooth[Math.max(0, i - 1)];
          let dx = nxt[0] - prv[0];
          let dz = nxt[1] - prv[1];
          const l = Math.hypot(dx, dz) || 1;
          dx /= l;
          dz /= l;
          const jitter = (rnd() - 0.5) * 0.04;
          const ox = x + -dz * (gauge / 2 + jitter) * side;
          const oz = z + dx * (gauge / 2 + jitter) * side;
          if (i === 0) {
            dctx.moveTo(toX(ox), toY(oz));
            wctx.moveTo(toX(ox) * wsx, toY(oz) * wsx);
          } else {
            dctx.lineTo(toX(ox), toY(oz));
            wctx.lineTo(toX(ox) * wsx, toY(oz) * wsx);
          }
        });
        dctx.lineCap = 'round';
        dctx.lineJoin = 'round';
        if (pass === 0) {
          // compacted, darker rut
          dctx.strokeStyle = `rgba(48, 40, 32, ${alpha * 0.75})`;
          dctx.lineWidth = width * 1.3 * m2px;
          dctx.setLineDash([]);
        } else {
          // tread blocks
          dctx.strokeStyle = `rgba(30, 25, 20, ${alpha * 0.6})`;
          dctx.lineWidth = width * 0.7 * m2px;
          dctx.setLineDash([0.09 * m2px, 0.11 * m2px]);
        }
        dctx.stroke();
        if (pass === 0) {
          wctx.strokeStyle = 'rgba(0, 255, 0, 0.6)';
          wctx.lineWidth = Math.max(1, width * m2px * wsx);
          wctx.stroke();
        }
      }
    }
    dctx.setLineDash([]);
  };

  // Tyre tracks follow the zoned layout (sim/yardLayout.ts):
  // inbound lane over the weighbridge -> clockwise loop -> spurs into each zone
  const L = LAYOUT_FOR_TRACKS;
  curve([[L.inX, 21], [L.inX, 15], [L.inX - 0.4, 10.2], [L.inX - 3, 7.6], [-2, 7.4]], 1.6, 0.3, 0.42);
  curve([[2, 7.4], [L.outX + 0.4, 10.4], [L.outX, 15], [L.outX, 21]], 1.6, 0.3, 0.36);
  // the loop itself (westbound south leg, northbound west leg, eastbound north leg, southbound east leg)
  curve([[11, 7.5], [0, 7.7], [-10.5, 7.4], [-12.2, 4], [-12, -4], [-11.6, -8.6], [-6, -9.2], [4, -8.8], [10.6, -9], [11.2, -4], [11, 4], [10.4, 7.4]], 1.6, 0.3, 0.34);
  // forklift lanes from its bay: sorting floor, baler, stockpiles, crusher output, foundry
  curve([[L.parkX, L.parkZ], [L.parkX, -5.2], [-8, -8.6], [-15.6, -8.2], [L.baleX + 1.5, L.baleZ]], 1.0, 0.24, 0.3);
  curve([[-10, -9.6], [-9.5, -13.2]], 1.0, 0.24, 0.26);
  curve([[3, -9.4], [3, -13.4]], 1.0, 0.24, 0.26);
  curve([[11, -6], [14.6, -5], [L.crushOutX - 1.5, L.crushOutZ]], 1.0, 0.24, 0.3);
  curve([[11.4, -9.4], [14.2, -13.5], [L.chargeX - 2.2, L.chargeZ]], 1.0, 0.24, 0.3);
  // ELV chain: loop -> intake pad -> dismantling bay -> shell staging -> crusher
  curve([[11, 7.6], [14, 9.6], [L.intakeX, L.intakeZ - 1.8]], 1.6, 0.3, 0.34);
  curve([[L.intakeX + 0.5, L.intakeZ - 2], [19.5, 8.6], [L.bayX - 1, L.bayZ + 1.2]], 1.6, 0.3, 0.3);
  curve([[L.bayX - 2, L.bayZ], [L.stageX + 0.4, L.stageZ + 2.2], [L.stageX, L.stageZ - 0.6], [L.crushX - 2.2, L.crushZ]], 1.6, 0.28, 0.28);
  // staff parking access (faint)
  curve([[-15, 9], [-19, 10.6], [-21.5, 13.4]], 1.6, 0.28, 0.16);

  // oil pools where machines and vehicles park / drip
  const oil = (wx: number, wz: number, r: number, a = 0.6) => {
    const cx = toX(wx);
    const cy = toY(wz);
    for (let k = 0; k < 4; k += 1) {
      const ox = cx + (rnd() - 0.5) * r * m2px * 0.8;
      const oy = cy + (rnd() - 0.5) * r * m2px * 0.8;
      const rr = r * m2px * (0.4 + rnd() * 0.6);
      const g = dctx.createRadialGradient(ox, oy, rr * 0.05, ox, oy, rr);
      g.addColorStop(0, `rgba(10, 9, 8, ${a})`);
      g.addColorStop(0.55, `rgba(14, 12, 10, ${a * 0.6})`);
      g.addColorStop(1, 'rgba(14, 12, 10, 0)');
      dctx.fillStyle = g;
      dctx.beginPath();
      dctx.ellipse(ox, oy, rr, rr * (0.6 + rnd() * 0.4), rnd() * Math.PI, 0, Math.PI * 2);
      dctx.fill();
      const wg = wctx.createRadialGradient(ox * wsx, oy * wsx, 0, ox * wsx, oy * wsx, rr * wsx);
      wg.addColorStop(0, 'rgba(255, 0, 0, 0.85)');
      wg.addColorStop(1, 'rgba(255, 0, 0, 0)');
      wctx.globalCompositeOperation = 'lighter';
      wctx.fillStyle = wg;
      wctx.beginPath();
      wctx.arc(ox * wsx, oy * wsx, rr * wsx, 0, Math.PI * 2);
      wctx.fill();
      wctx.globalCompositeOperation = 'source-over';
    }
  };
  oil(L.parkX, L.parkZ, 1.1);
  oil(L.parkX + 0.6, L.parkZ - 0.8, 0.6, 0.45);
  oil(L.crushOutX, L.crushOutZ, 1.2);
  oil(L.bayX, L.bayZ, 1.3);
  oil(L.fluidX, L.fluidZ, 0.9, 0.7);
  oil(L.intakeX, L.intakeZ, 0.9);
  oil(L.chargeX, L.chargeZ, 0.7, 0.4);
  oil(L.baleX, L.baleZ, 0.6, 0.35);
  oil(L.inX, 14.7, 0.8, 0.3);

  // damp rims around the existing puddles (positions mirror YardProps)
  const puddles: Array<[number, number, number]> = [
    [-12.3, -2.0, 1.6],
    [2.0, -9.4, 1.4],
    [11.2, 1.4, 1.3],
    [-1.5, 7.8, 1.6],
    [-22.6, 15.8, 1.2],
  ];
  for (const [x, z, r] of puddles) {
    const cx = toX(x);
    const cy = toY(z);
    const g = dctx.createRadialGradient(cx, cy, 0, cx, cy, r * m2px * 1.5);
    g.addColorStop(0, 'rgba(30, 25, 20, 0.55)');
    g.addColorStop(1, 'rgba(30, 25, 20, 0)');
    dctx.fillStyle = g;
    dctx.fillRect(cx - r * m2px * 2, cy - r * m2px * 2, r * m2px * 4, r * m2px * 4);
    const wg = wctx.createRadialGradient(cx * wsx, cy * wsx, 0, cx * wsx, cy * wsx, r * m2px * 1.5 * wsx);
    wg.addColorStop(0, 'rgba(255, 0, 0, 0.7)');
    wg.addColorStop(1, 'rgba(255, 0, 0, 0)');
    wctx.globalCompositeOperation = 'lighter';
    wctx.fillStyle = wg;
    wctx.fillRect(0, 0, wc.width, wc.height);
    wctx.globalCompositeOperation = 'source-over';
  }

  // scattered debris specks: bolts, glass, rust flakes
  for (let k = 0; k < 900; k += 1) {
    const x = rnd() * W;
    const y = rnd() * H;
    const tone = rnd();
    dctx.fillStyle =
      tone < 0.4
        ? `rgba(110, 58, 30, ${0.3 + rnd() * 0.4})`
        : tone < 0.75
          ? `rgba(60, 60, 62, ${0.3 + rnd() * 0.4})`
          : `rgba(190, 190, 180, ${0.2 + rnd() * 0.3})`;
    const r = (0.02 + rnd() * 0.05) * m2px;
    dctx.fillRect(x, y, r * 1.6, r);
  }

  const decal = new THREE.CanvasTexture(dc);
  decal.colorSpace = THREE.SRGBColorSpace;
  decal.anisotropy = 4;
  const wet = new THREE.CanvasTexture(wc);
  wet.colorSpace = THREE.NoColorSpace;
  generatedBytes += (W * H + wc.width * wc.height) * 4 * 1.33;
  yardOverlay = { decal, wet };
  return yardOverlay;
}

/* ------------------------------------------------------------------ */
/* sky (equirectangular, matches three's PMREM / background mapping)    */
/* ------------------------------------------------------------------ */

const skyCache = new Map<string, THREE.CanvasTexture>();

export interface SkyPalette {
  /** horizon haze colour used for fog (sRGB hex) */
  haze: string;
}

export const SKY_PALETTES: Record<SkyPreset, SkyPalette> = {
  sunset: { haze: '#b9aa98' },
  overcast: { haze: '#a9adb0' },
};

/**
 * Analytic sky: Rayleigh-like zenith->horizon gradient, Mie forward-scatter
 * glow around the sun, sun disc, ground-bounce lower hemisphere, and fbm cloud
 * layer projected on a plane (lit from the sun side). `sunDir` is the world
 * direction toward the sun.
 */
export function getSkyTexture(
  preset: SkyPreset = 'sunset',
  sunDir: [number, number, number] = [0.6, 0.4, -0.4]
): THREE.CanvasTexture {
  const key = `${preset}:${sunDir.map((v) => v.toFixed(3)).join(',')}`;
  const hit = skyCache.get(key);
  if (hit) return hit;
  const w = texSize(512) >= 1024 ? 1024 : 512;
  const h = w / 2;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  const img = ctx.createImageData(w, h);
  const [sx, sy, sz] = sunDir;
  const over = preset === 'overcast';

  const zen = over ? [0.6, 0.63, 0.66] : [0.2, 0.36, 0.62];
  const hor = over ? [0.78, 0.79, 0.79] : [0.82, 0.75, 0.64];
  const sunCol = over ? [1.0, 0.97, 0.92] : [1.0, 0.82, 0.55];
  const ground = over ? [0.3, 0.3, 0.29] : [0.32, 0.27, 0.22];

  for (let y = 0; y < h; y += 1) {
    // canvas row 0 = top of texture = straight up (flipY)
    const lat = (0.5 - (y + 0.5) / h) * Math.PI;
    const cl = Math.cos(lat);
    const dy = Math.sin(lat);
    for (let x = 0; x < w; x += 1) {
      const phi = ((x + 0.5) / w - 0.5) * Math.PI * 2;
      const dx = Math.cos(phi) * cl;
      const dz = Math.sin(phi) * cl;
      const mu = dx * sx + dy * sy + dz * sz;
      let r: number;
      let g: number;
      let b: number;
      if (dy >= 0) {
        const t = Math.pow(1 - dy, over ? 2.2 : 4.5);
        r = zen[0] + (hor[0] - zen[0]) * t;
        g = zen[1] + (hor[1] - zen[1]) * t;
        b = zen[2] + (hor[2] - zen[2]) * t;
        // Mie glow + sun disc
        const m = Math.max(0, mu);
        const glow = (over ? 0.18 : 0.42) * Math.pow(m, 6) + (over ? 0.12 : 0.35) * Math.pow(m, 48);
        const disc = over ? 0 : sstep(0.9994, 0.9997, mu) * 1.2;
        r += sunCol[0] * (glow + disc);
        g += sunCol[1] * (glow + disc);
        b += sunCol[2] * (glow + disc);
        // clouds on a plane at height 1
        if (dy > 0.015) {
          const px = dx / (dy + 0.08);
          const pz = dz / (dy + 0.08);
          const n = fbmFree(px * 0.9 + 11, pz * 0.9 + 7, 5, 1501);
          const d2 = fbmFree(px * 3.1 - 3, pz * 3.1 + 5, 3, 1502);
          const cover = over ? 0.32 : 0.52;
          let dens = sstep(cover, cover + 0.22, n * 0.78 + d2 * 0.3);
          dens *= sstep(0.015, 0.12, dy); // fade at horizon
          const lit = 0.55 + 0.45 * Math.max(0, mu) + (d2 - 0.5) * 0.25;
          const cr = over ? 0.72 + (lit - 0.7) * 0.25 : 0.62 + lit * 0.36 * sunCol[0];
          const cg = over ? 0.73 + (lit - 0.7) * 0.25 : 0.6 + lit * 0.32 * sunCol[1];
          const cb = over ? 0.75 + (lit - 0.7) * 0.22 : 0.62 + lit * 0.24 * sunCol[2];
          const k = dens * (over ? 0.95 : 0.85);
          r += (cr - r) * k;
          g += (cg - g) * k;
          b += (cb - b) * k;
        }
      } else {
        // below the horizon: hazy ground bounce (what metals reflect downward)
        const t = Math.min(1, -dy * 4);
        r = hor[0] + (ground[0] - hor[0]) * t;
        g = hor[1] + (ground[1] - hor[1]) * t;
        b = hor[2] + (ground[2] - hor[2]) * t;
      }
      const p = (y * w + x) * 4;
      img.data[p] = clamp01(r) * 255;
      img.data[p + 1] = clamp01(g) * 255;
      img.data[p + 2] = clamp01(b) * 255;
      img.data[p + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.mapping = THREE.EquirectangularReflectionMapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  generatedBytes += w * h * 4;
  skyCache.set(key, tex);
  return tex;
}
