import * as THREE from 'three';

/**
 * Procedural PBR texture library for the scrapyard.
 *
 * Everything is generated on a canvas at startup (no external assets), with
 * matching albedo / normal / roughness maps so metals, concrete and rust read
 * as real surfaces instead of flat colours. Textures tile seamlessly.
 */

export interface PBRSet {
  map: THREE.Texture;
  normalMap: THREE.Texture;
  roughnessMap: THREE.Texture;
  /** ORM packed texture (B = metalness) - undefined for legacy sets */
  metalnessMap?: THREE.Texture;
  /** ORM packed texture (R = baked cavity AO) - undefined for legacy sets */
  aoMap?: THREE.Texture;
}

/*
 * The photoreal surface library (worn paint, scratched steel, rust, rubber,
 * corrugated sheet, concrete, asphalt, yard ground, dirty glass, sky) lives in
 * ./surfaces and is re-exported here so existing imports keep working.
 */
export {
  getGroundSet,
  getConcreteSet,
  getAsphaltSet,
  getCorrugatedSet,
  getPaintedMetalSet,
  getBrushedSteelSet,
  getRustySteelSet,
  getTireSet,
  getScrapDetailSet,
  getDirtyGlassSet,
  getYardOverlayTextures,
  getSkyTexture,
  getTextureStats,
} from './surfaces';

/* ------------------------------------------------------------------ */
/* noise helpers                                                       */
/* ------------------------------------------------------------------ */

function hash2(x: number, y: number, seed: number): number {
  let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(seed, 1442695041);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

function valueNoise(x: number, y: number, period: number, seed: number): number {
  const x0 = Math.floor(x);
  const y0 = Math.floor(y);
  const fx = x - x0;
  const fy = y - y0;
  const sx = fx * fx * (3 - 2 * fx);
  const sy = fy * fy * (3 - 2 * fy);
  const wrap = (v: number) => ((v % period) + period) % period;
  const x0w = wrap(x0);
  const x1w = wrap(x0 + 1);
  const y0w = wrap(y0);
  const y1w = wrap(y0 + 1);
  const v00 = hash2(x0w, y0w, seed);
  const v10 = hash2(x1w, y0w, seed);
  const v01 = hash2(x0w, y1w, seed);
  const v11 = hash2(x1w, y1w, seed);
  const a = v00 + (v10 - v00) * sx;
  const b = v01 + (v11 - v01) * sx;
  return a + (b - a) * sy;
}

/* ------------------------------------------------------------------ */
/* normal map helper                                                   */
/* ------------------------------------------------------------------ */

/** Convert a grayscale height canvas into a tangent-space normal map. */
function normalFromHeight(height: HTMLCanvasElement, strength: number): THREE.CanvasTexture {
  const size = height.width;
  const hctx = height.getContext('2d')!;
  const src = hctx.getImageData(0, 0, size, size).data;
  const out = document.createElement('canvas');
  out.width = size;
  out.height = size;
  const octx = out.getContext('2d')!;
  const img = octx.createImageData(size, size);
  const at = (x: number, y: number) => {
    const px = ((x % size) + size) % size;
    const py = ((y % size) + size) % size;
    return src[(py * size + px) * 4] / 255;
  };
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const l = at(x - 1, y);
      const r = at(x + 1, y);
      const u = at(x, y - 1);
      const d = at(x, y + 1);
      const nx = (l - r) * strength;
      const ny = (d - u) * strength;
      const nz = 1;
      const len = Math.hypot(nx, ny, nz) || 1;
      const i = (y * size + x) * 4;
      img.data[i] = Math.round((nx / len) * 127.5 + 127.5);
      img.data[i + 1] = Math.round((ny / len) * 127.5 + 127.5);
      img.data[i + 2] = Math.round((nz / len) * 127.5 + 127.5);
      img.data[i + 3] = 255;
    }
  }
  octx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(out);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.NoColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/* ---------------------------- */
/* canvas helpers                                                        */
/* ------------------------------------------------------------------ */

/* ------------------------------------------------------------------ */
/* heat-tempered furnace steel                                         */
/* ------------------------------------------------------------------ */

let heatSet: PBRSet | null = null;

export function getHeatSteelSet(rx = 2, ry = 1): PBRSet {
  if (heatSet) return heatSet;
  const size = 256;
  const albedo = document.createElement('canvas');
  albedo.width = size;
  albedo.height = size;
  const actx = albedo.getContext('2d')!;
  const height = document.createElement('canvas');
  height.width = size;
  height.height = size;
  const hctx = height.getContext('2d')!;
  const rough = document.createElement('canvas');
  rough.width = size;
  rough.height = size;
  const rctx = rough.getContext('2d')!;
  const aImg = actx.createImageData(size, size);
  const hImg = hctx.createImageData(size, size);
  const rImg = rctx.createImageData(size, size);
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const u = x / size;
      const v = y / size;
      const heat = smoothstep(0.25, 0.95, v) * (0.55 + fbm(u, v, 6, 4, 811) * 0.6);
      const grime = smoothstep(0.55, 0.9, fbm(u, v, 10, 3, 71));
      const i = (y * size + x) * 4;
      const base = 62 + (fbm(u, v, 18, 3, 37) - 0.5) * 26;
      // temper colours: straw -> bronze -> blue/violet
      const temperR = 92 + 60 * Math.sin(heat * Math.PI * 0.9);
      const temperG = 70 + 30 * Math.sin(heat * Math.PI * 1.4 + 0.6);
      const temperB = 96 + 70 * Math.cos(heat * Math.PI * 0.8);
      aImg.data[i] = base + (temperR - base) * heat * 0.75 - grime * 18;
      aImg.data[i + 1] = base + (temperG - base) * heat * 0.7 - grime * 18;
      aImg.data[i + 2] = base * 1.1 + (temperB - base) * heat * 0.7 - grime * 16;
      aImg.data[i + 3] = 255;
      const h = 128 + (fbm(u, v, 32, 2, 53) - 0.5) * 26;
      hImg.data[i] = h;
      hImg.data[i + 1] = h;
      hImg.data[i + 2] = h;
      hImg.data[i + 3] = 255;
      const ro = 140 + heat * 40 + grime * 50;
      rImg.data[i] = ro;
      rImg.data[i + 1] = ro;
      rImg.data[i + 2] = ro;
      rImg.data[i + 3] = 255;
    }
  }
  actx.putImageData(aImg, 0, 0);
  hctx.putImageData(hImg, 0, 0);
  rctx.putImageData(rImg, 0, 0);
  const rnd = randReset(6650);
  for (let s = 0; s < 120; s += 1) {
    const x = rnd() * size;
    const y = rnd() * size;
    actx.strokeStyle = `rgba(190, 186, 180, ${0.06 + rnd() * 0.12})`;
    actx.lineWidth = 0.6;
    actx.beginPath();
    actx.moveTo(x, y);
    actx.lineTo(x + (rnd() - 0.5) * 40, y + (rnd() - 0.5) * 20);
    actx.stroke();
  }
  heatSet = {
    map: texFrom(albedo, rx, ry, true),
    normalMap: (() => {
      const t = normalFromHeight(height, 1.6);
      t.repeat.set(rx, ry);
      return t;
    })(),
    roughnessMap: texFrom(rough, rx, ry, false),
  };
  return heatSet;
}

/* ------------------------------------------------------------------ */
/* weathered wood                                                      */
/* ------------------------------------------------------------------ */

let woodSet: PBRSet | null = null;

export function getWoodSet(rx = 1, ry = 1): PBRSet {
  if (woodSet) return woodSet;
  const size = 256;
  const albedo = document.createElement('canvas');
  albedo.width = size;
  albedo.height = size;
  const actx = albedo.getContext('2d')!;
  const height = document.createElement('canvas');
  height.width = size;
  height.height = size;
  const hctx = height.getContext('2d')!;
  const rough = document.createElement('canvas');
  rough.width = size;
  rough.height = size;
  const rctx = rough.getContext('2d')!;
  const aImg = actx.createImageData(size, size);
  const hImg = hctx.createImageData(size, size);
  const rImg = rctx.createImageData(size, size);
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const u = x / size;
      const v = y / size;
      const plank = Math.floor(v * 5);
      const plankTone = 0.82 + hash2(plank, 3, 51) * 0.3;
      const grain = fbm(u * 0.35, v * 5.2, 40, 4, 921 + plank);
      const weather = smoothstep(0.5, 0.85, fbm(u, v, 5, 4, 33));
      const i = (y * size + x) * 4;
      const base = (96 + (grain - 0.5) * 48) * plankTone;
      aImg.data[i] = base * (1 - weather * 0.18);
      aImg.data[i + 1] = base * 0.84 * (1 - weather * 0.2);
      aImg.data[i + 2] = base * 0.68 * (1 - weather * 0.22);
      aImg.data[i + 3] = 255;
      const h = 128 + (grain - 0.5) * 34;
      hImg.data[i] = h;
      hImg.data[i + 1] = h;
      hImg.data[i + 2] = h;
      hImg.data[i + 3] = 255;
      const ro = 220 + (grain - 0.5) * 24;
      rImg.data[i] = ro;
      rImg.data[i + 1] = ro;
      rImg.data[i + 2] = ro;
      rImg.data[i + 3] = 255;
    }
  }
  actx.putImageData(aImg, 0, 0);
  hctx.putImageData(hImg, 0, 0);
  rctx.putImageData(rImg, 0, 0);
  // plank gaps
  for (let p = 0; p < 5; p += 1) {
    const y = (p / 5) * size;
    actx.fillStyle = 'rgba(24, 20, 16, 0.85)';
    actx.fillRect(0, y, size, 2);
    hctx.fillStyle = 'rgb(36, 36, 36)';
    hctx.fillRect(0, y, size, 3);
  }
  // knots + nail heads
  const rnd = randReset(2244);
  for (let k = 0; k < 6; k += 1) {
    const x = rnd() * size;
    const y = rnd() * size;
    const r = 2 + rnd() * 5;
    const g = actx.createRadialGradient(x, y, 0.5, x, y, r);
    g.addColorStop(0, 'rgba(38, 28, 20, 0.9)');
    g.addColorStop(1, 'rgba(60, 46, 34, 0)');
    actx.fillStyle = g;
    actx.beginPath();
    actx.arc(x, y, r, 0, Math.PI * 2);
    actx.fill();
  }
  for (let n = 0; n < 20; n += 1) {
    const x = rnd() * size;
    const y = Math.floor(rnd() * 5) * (size / 5) + size / 10;
    actx.fillStyle = 'rgba(28, 26, 24, 0.9)';
    actx.beginPath();
    actx.arc(x, y, 1.8, 0, Math.PI * 2);
    actx.fill();
    actx.fillStyle = 'rgba(160, 160, 158, 0.5)';
    actx.beginPath();
    actx.arc(x - 0.5, y - 0.5, 0.9, 0, Math.PI * 2);
    actx.fill();
  }
  woodSet = {
    map: texFrom(albedo, rx, ry, true),
    normalMap: (() => {
      const t = normalFromHeight(height, 1.6);
      t.repeat.set(rx, ry);
      return t;
    })(),
    roughnessMap: texFrom(rough, rx, ry, false),
  };
  return woodSet;
}

/* ------------------------------------------------------------------ */
/* single-channel helpers                                              */
/* ------------------------------------------------------------------ */

function texFrom(canvas: HTMLCanvasElement, rx: number, ry: number, srgb: boolean): THREE.CanvasTexture {
  const t = new THREE.CanvasTexture(canvas);
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(rx, ry);
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  t.anisotropy = 4;
  return t;
}

/* ------------------------------------------------------------------ */
/* non-PBR detail textures                                             */
/* ------------------------------------------------------------------ */

let chainLinkTex: THREE.CanvasTexture | null = null;

export function getChainLinkTexture(): THREE.CanvasTexture {
  if (chainLinkTex) return chainLinkTex;
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, size, size);
  ctx.strokeStyle = 'rgba(150, 156, 160, 0.95)';
  ctx.lineWidth = 3;
  for (let i = -size; i <= size * 2; i += 16) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + size, size);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(i, size);
    ctx.lineTo(i + size, 0);
    ctx.stroke();
  }
  // rust tint on some strands
  ctx.strokeStyle = 'rgba(122, 74, 44, 0.5)';
  ctx.lineWidth = 1.4;
  for (let i = -size; i <= size * 2; i += 48) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + size, size);
    ctx.stroke();
  }
  chainLinkTex = new THREE.CanvasTexture(canvas);
  chainLinkTex.wrapS = THREE.RepeatWrapping;
  chainLinkTex.wrapT = THREE.RepeatWrapping;
  chainLinkTex.colorSpace = THREE.SRGBColorSpace;
  chainLinkTex.anisotropy = 4;
  return chainLinkTex;
}

let barbedTex: THREE.CanvasTexture | null = null;

export function getBarbedWireTexture(): THREE.CanvasTexture {
  if (barbedTex) return barbedTex;
  const w = 128;
  const h = 64;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, w, h);
  ctx.strokeStyle = 'rgba(120, 124, 128, 0.95)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, h / 2);
  ctx.lineTo(w, h / 2);
  ctx.stroke();
  // barbs
  ctx.strokeStyle = 'rgba(140, 144, 148, 0.9)';
  ctx.lineWidth = 1.6;
  for (let i = 8; i < w; i += 32) {
    ctx.beginPath();
    ctx.moveTo(i - 6, h / 2 - 8);
    ctx.lineTo(i + 6, h / 2 + 8);
    ctx.moveTo(i + 6, h / 2 - 8);
    ctx.lineTo(i - 6, h / 2 + 8);
    ctx.stroke();
  }
  barbedTex = new THREE.CanvasTexture(canvas);
  barbedTex.wrapS = THREE.RepeatWrapping;
  barbedTex.wrapT = THREE.RepeatWrapping;
  barbedTex.colorSpace = THREE.SRGBColorSpace;
  barbedTex.anisotropy = 4;
  return barbedTex;
}

let contactShadowTex: THREE.CanvasTexture | null = null;

export function getContactShadowTexture(): THREE.CanvasTexture {
  if (contactShadowTex) return contactShadowTex;
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const g = ctx.createRadialGradient(size / 2, size / 2, 2, size / 2, size / 2, size / 2);
  g.addColorStop(0, 'rgba(0, 0, 0, 0.72)');
  g.addColorStop(0.55, 'rgba(0, 0, 0, 0.34)');
  g.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  contactShadowTex = new THREE.CanvasTexture(canvas);
  contactShadowTex.colorSpace = THREE.SRGBColorSpace;
  return contactShadowTex;
}

let puddleTex: THREE.CanvasTexture | null = null;

export function getPuddleTexture(): THREE.CanvasTexture {
  if (puddleTex) return puddleTex;
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const g = ctx.createRadialGradient(size / 2, size / 2, 4, size / 2, size / 2, size / 2);
  g.addColorStop(0, 'rgba(255, 255, 255, 0.92)');
  g.addColorStop(0.62, 'rgba(255, 255, 255, 0.7)');
  g.addColorStop(0.9, 'rgba(255, 255, 255, 0.25)');
  g.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.ellipse(size / 2, size / 2, size * 0.46, size * 0.34, 0.3, 0, Math.PI * 2);
  ctx.fill();
  puddleTex = new THREE.CanvasTexture(canvas);
  puddleTex.colorSpace = THREE.SRGBColorSpace;
  return puddleTex;
}

/* ------------------------------------------------------------------ */
/* deterministic RNG helper (used by texture painters)                 */
/* ------------------------------------------------------------------ */

function randReset(seed: number): () => number {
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
/* fbm                                                                 */
/* ------------------------------------------------------------------ */

function fbm(u: number, v: number, basePeriod: number, octaves: number, seed: number): number {
  let amp = 0.5;
  let sum = 0;
  let norm = 0;
  let period = basePeriod;
  for (let o = 0; o < octaves; o += 1) {
    sum += valueNoise(u * period, v * period, period, seed + o * 17) * amp;
    norm += amp;
    amp *= 0.5;
    period *= 2;
  }
  return sum / norm;
}
