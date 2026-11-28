import * as THREE from 'three';

/**
 * Procedural PBR texture library for the scrapyard.
 *
 * Everything is generated on a canvas at startup (no external assets), with
 * matching albedo / normal / roughness maps so metals, concrete and rust read
 * as real surfaces instead of flat colours. Textures tile seamlessly.
 */

export interface PBRSet {
  map: THREE.CanvasTexture;
  normalMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
}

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

function canvasOf(size: number, h = size): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = h;
  return c;
}

const setCache = new Map<string, PBRSet>();

function finishSet(
  key: string,
  albedo: HTMLCanvasElement,
  height: HTMLCanvasElement,
  rough: HTMLCanvasElement,
  repeatX: number,
  repeatY: number,
  normalStrength: number
): PBRSet {
  const existing = setCache.get(key);
  if (existing) return setFromCache(existing);
  const set: PBRSet = {
    map: texFrom(albedo, [repeatX, repeatY], true),
    normalMap: normalFromHeight(height, normalStrengthFor()),
    roughnessMap: texFrom(rough, [repeatX, repeatY], false),
  };
  // strength is folded in by regenerating the normal with the requested value
  set.normalMap = normalFromHeight(height, arguments[2] as number);
  set.normalMap.repeat.set(repeatX, repeatY);
  caches.set(key, set);
  return set;
}

/* ---------------------------- */
/* canvas helpers                                                        */
/* ------------------------------------------------------------------ */

function makeCanvas(size: number): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  return c;
}

function randGen(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/* ------------------------------------------------------------------ */
/* yard ground (dirt + cracked concrete + gravel)                      */
/* ------------------------------------------------------------------ */

let groundSet: PBRSet | null = null;

export function getGroundSet(rx = 4, ry = 3): PBRSet {
  if (groundSet && groundSet.map.repeat.x === rx && groundSet.map.repeat.y === ry) return groundSet;
  const size = 512;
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
      const patch = fbm(u, v, 4, 4, 11);
      const mid = fbm(u, v, 18, 3, 29);
      const grit = fbm(u, v, 96, 2, 47);
      const concrete = smoothstep(0.34, 0.68, patch);
      const dirtR = 76 + mid * 26 - grit * 10;
      const dirtG = 68 + mid * 22 - grit * 8;
      const dirtB = 56 + mid * 16 - grit * 8;
      const conR = 112 + mid * 26 - grit * 14;
      const conG = 109 + mid * 24 - grit * 14;
      const conB = 101 + mid * 20 - grit * 12;
      const i = (y * size + x) * 4;
      aImg.data[i] = dirtR + (conR - dirtR) * concrete;
      aImg.data[i + 1] = dirtG + (conG - dirtG) * concrete;
      aImg.data[i + 2] = dirtB + (conB - dirtB) * concrete;
      aImg.data[i + 3] = 255;
      const h = 118 + (mid - 0.5) * 46 + (grit - 0.5) * 26;
      hImg.data[i] = h;
      hImg.data[i + 1] = h;
      hImg.data[i + 2] = h;
      hImg.data[i + 3] = 255;
      const ro = 214 + (grit - 0.5) * 40 - concrete * 14;
      rImg.data[i] = ro;
      rImg.data[i + 1] = ro;
      rImg.data[i + 2] = ro;
      rImg.data[i + 3] = 255;
    }
  }
  actx.putImageData(aImg, 0, 0);
  hctx.putImageData(hImg, 0, 0);
  rctx.putImageData(rImg, 0, 0);

  const rnd = randReset(9182);

  // loose gravel / aggregate
  for (let s = 0; s < 1600; s += 1) {
    const x = rnd() * size;
    const y = rnd() * size;
    const r = 0.8 + rnd() * 2.2;
    const tone = 74 + rnd() * 60;
    actx.fillStyle = `rgba(${tone + 8}, ${tone + 5}, ${tone - 2}, ${0.5 + rnd() * 0.4})`;
    actx.beginPath();
    actx.ellipse(x, y, r, r * (0.6 + rnd() * 0.5), rnd() * Math.PI, 0, Math.PI * 2);
    actx.fill();
    actx.fillStyle = 'rgba(220, 214, 200, 0.16)';
    actx.fillRect(x - r * 0.4, y - r * 0.5, r * 0.7, r * 0.35);
    hctx.fillStyle = `rgb(${170 + rnd() * 50}, ${170 + rnd() * 50}, ${170 + rnd() * 50})`;
    hctx.beginPath();
    hctx.ellipse(x, y, r, r * 0.8, 0, 0, Math.PI * 2);
    hctx.fill();
    rctx.fillStyle = 'rgb(196, 196, 196)';
    rctx.beginPath();
    rctx.ellipse(x, y, r, r * 0.8, 0, 0, Math.PI * 2);
    rctx.fill();
  }

  // cracks
  for (let c = 0; c < 16; c += 1) {
    let x = rnd() * size;
    let y = rnd() * size;
    let angle = rnd() * Math.PI * 2;
    actx.strokeStyle = 'rgba(34, 31, 27, 0.75)';
    actx.lineWidth = 0.9 + rnd() * 1.4;
    hctx.strokeStyle = 'rgb(38, 38, 38)';
    hctx.lineWidth = 1.6 + rnd() * 1.6;
    rctx.strokeStyle = 'rgb(238, 238, 238)';
    rctx.lineWidth = 1.6;
    actx.beginPath();
    hctx.beginPath();
    rctx.beginPath();
    actx.moveTo(x, y);
    hctx.moveTo(x, y);
    rctx.moveTo(x, y);
    const steps = 8 + Math.floor(rnd() * 14);
    for (let s = 0; s < steps; s += 1) {
      angle += (rnd() - 0.5) * 1.1;
      x += Math.cos(angle) * (6 + rnd() * 14);
      y += Math.sin(angle) * (6 + rnd() * 14);
      actx.lineTo(x, y);
      hctx.lineTo(x, y);
      rctx.lineTo(x, y);
    }
    actx.stroke();
    hctx.stroke();
    rctx.stroke();
  }

  // oil / damp patches
  for (let o = 0; o < 10; o += 1) {
    const x = rnd() * size;
    const y = rnd() * size;
    const r = 18 + rnd() * 46;
    const g = actx.createRadialGradient(x, y, r * 0.1, x, y, r);
    g.addColorStop(0, 'rgba(26, 23, 20, 0.5)');
    g.addColorStop(0.6, 'rgba(30, 26, 22, 0.26)');
    g.addColorStop(1, 'rgba(30, 26, 22, 0)');
    actx.fillStyle = g;
    actx.beginPath();
    actx.arc(x, y, r, 0, Math.PI * 2);
    actx.fill();
    const rg = rctx.createRadialGradient(x, y, r * 0.1, x, y, r);
    rg.addColorStop(0, 'rgba(90, 90, 90, 0.85)');
    rg.addColorStop(1, 'rgba(90, 90, 90, 0)');
    rctx.fillStyle = rg;
    rctx.beginPath();
    rctx.arc(x, y, r, 0, Math.PI * 2);
    rctx.fill();
  }

  const map = texFrom(albedo, rx, ry, true);
  const normalMap = normalFromHeight(height, 2.6);
  normalMap.repeat.set(rx, ry);
  const roughnessMap = texFrom(rough, rx, ry, false);
  groundSet = { map, normalMap, roughnessMap };
  return groundSet;
}

/* ------------------------------------------------------------------ */
/* cracked concrete slabs / aprons                                     */
/* ------------------------------------------------------------------ */

const concreteCache = new Map<string, PBRSet>();

export function getConcreteSet(rx = 2, ry = 2): PBRSet {
  const key = `${rx}x${ry}`;
  const hit = concreteCache.get(key);
  if (hit) return hit;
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
      const n = fbm(u, v, 8, 4, 71);
      const grit = fbm(u, v, 64, 2, 19);
      const stain = smoothstep(0.58, 0.8, fbm(u, v, 3, 3, 33));
      const i = (y * size + x) * 4;
      const base = 122 + (n - 0.5) * 34 + (grit - 0.5) * 22;
      aImg.data[i] = base * (1 - stain * 0.28);
      aImg.data[i + 1] = base * 0.99 * (1 - stain * 0.29);
      aImg.data[i + 2] = base * 0.94 * (1 - stain * 0.26);
      aImg.data[i + 3] = 255;
      const h = 122 + (n - 0.5) * 30 + (grit - 0.5) * 20;
      hImg.data[i] = h;
      hImg.data[i + 1] = h;
      hImg.data[i + 2] = h;
      hImg.data[i + 3] = 255;
      const ro = 218 - stain * 30 + (grit - 0.5) * 20;
      rImg.data[i] = ro;
      rImg.data[i + 1] = ro;
      rImg.data[i + 2] = ro;
      rImg.data[i + 3] = 255;
    }
  }
  actx.putImageData(aImg, 0, 0);
  hctx.putImageData(hImg, 0, 0);
  rctx.putImageData(rImg, 0, 0);

  const rnd = randReset(5511);
  // aggregate specks
  for (let s = 0; s < 900; s += 1) {
    const x = rnd() * size;
    const y = rnd() * size;
    const r = 0.5 + rnd() * 1.3;
    const tone = 90 + rnd() * 60;
    actx.fillStyle = `rgba(${tone}, ${tone}, ${tone - 4}, 0.5)`;
    actx.fillRect(x, y, r, r);
  }
  // hairline cracks and expansion joints
  actx.strokeStyle = 'rgba(48, 46, 42, 0.55)';
  hctx.strokeStyle = 'rgb(56, 56, 56)';
  for (let c = 0; c < 5; c += 1) {
    let x = rnd() * size;
    let y = rnd() * size;
    let a = rnd() * Math.PI * 2;
    actx.beginPath();
    hctx.beginPath();
    actx.moveTo(x, y);
    hctx.moveTo(x, y);
    for (let s = 0; s < 12; s += 1) {
      a += (rnd() - 0.5) * 0.9;
      x += Math.cos(a) * 10;
      y += Math.sin(a) * 10;
      actx.lineTo(x, y);
      hctx.lineTo(x, y);
    }
    actx.lineWidth = 1;
    hctx.lineWidth = 2;
    actx.stroke();
    hctx.stroke();
  }
  actx.strokeStyle = 'rgba(40, 38, 35, 0.5)';
  actx.lineWidth = 1.5;
  actx.beginPath();
  actx.moveTo(0, size * 0.5);
  actx.lineTo(size, size * 0.5);
  actx.stroke();

  const set: PBRSet = {
    map: texFrom(albedo, rx, ry, true),
    normalMap: (() => {
      const t = normalFromHeight(height, 1.8);
      t.repeat.set(rx, ry);
      return t;
    })(),
    roughnessMap: texFrom(rough, rx, ry, false),
  };
  concreteCache.set(key, set);
  return set;
}

/* ------------------------------------------------------------------ */
/* corrugated rusty sheet metal                                        */
/* ------------------------------------------------------------------ */

const corrugatedCache = new Map<string, PBRSet>();

export function getCorrugatedSet(rx = 4, ry = 2): PBRSet {
  const key = `${rx}x${ry}`;
  const hit = corrugatedCache.get(key);
  if (hit) return hit;
  const size = 512;
  const ribs = 18;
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
      const rib = Math.sin((x / size) * Math.PI * 2 * ribs);
      const ribShade = 0.82 + rib * 0.2;
      const rustField = fbm(u, v, 4, 5, 101);
      const rustDetail = fbm(u, v, 22, 3, 17);
      const rust = smoothstep(0.5, 0.72, rustField + (rustDetail - 0.5) * 0.22);
      const grime = smoothstep(0.55, 1.0, v) * 0.5 + smoothstep(0.6, 0.95, rustDetail) * 0.1;
      const base = 108 * ribShade;
      const rustR = 122 + rustDetail * 26;
      const rustG = 68 + rustDetail * 18;
      const rustB = 40 + rustDetail * 12;
      const i = (y * size + x) * 4;
      aImg.data[i] = (base + (rustR - base) * rust) * (1 - grime * 0.42);
      aImg.data[i + 1] = (base + (rustG - base) * rust) * (1 - grime * 0.44);
      aImg.data[i + 2] = (base * 1.04 + (rustB - base * 1.04) * rust) * (1 - grime * 0.45);
      aImg.data[i + 3] = 255;
      const h = 128 + rib * 54 + (rust - 0.5) * 26 + (rustDetail - 0.5) * 16;
      hImg.data[i] = h;
      hImg.data[i + 1] = h;
      hImg.data[i + 2] = h;
      hImg.data[i + 3] = 255;
      const ro = 132 + rust * 82 + grime * 44 + (rustDetail - 0.5) * 18;
      rImg.data[i] = ro;
      rImg.data[i + 1] = ro;
      rImg.data[i + 2] = ro;
      rImg.data[i + 3] = 255;
    }
  }
  actx.putImageData(aImg, 0, 0);
  hctx.putImageData(hImg, 0, 0);
  rctx.putImageData(rImg, 0, 0);

  // rust run-off streaks
  const rnd = randReset(3021);
  for (let s = 0; s < 26; s += 1) {
    const x = rnd() * size;
    const y = rnd() * size * 0.6;
    const len = 40 + rnd() * 180;
    const g = actx.createLinearGradient(0, y, 0, y + len);
    g.addColorStop(0, `rgba(${110 + rnd() * 30}, ${62 + rnd() * 18}, ${34 + rnd() * 10}, 0.42)`);
    g.addColorStop(1, 'rgba(120, 66, 36, 0)');
    actx.fillStyle = g;
    actx.fillRect(x, y, 1 + rnd() * 3, len);
  }
  // seams + rivets
  for (let x = 0; x < size; x += size / ribs) {
    actx.fillStyle = 'rgba(20, 22, 24, 0.28)';
    actx.fillRect(x + 1, 0, 1.5, size);
    for (let y = 24; y < size; y += 72) {
      actx.fillStyle = 'rgba(196, 198, 200, 0.55)';
      actx.beginPath();
      actx.arc(x + 8, y, 2.4, 0, Math.PI * 2);
      actx.fill();
      actx.fillStyle = 'rgba(20, 22, 24, 0.45)';
      actx.beginPath();
      actx.arc(x + 8.6, y + 0.8, 2.4, 0, Math.PI * 2);
      actx.fill();
    }
  }
  // scratches
  actx.strokeStyle = 'rgba(200, 202, 204, 0.16)';
  for (let s = 0; s < 40; s += 1) {
    const x = rnd() * size;
    const y = rnd() * size;
    actx.lineWidth = 0.6;
    actx.beginPath();
    actx.moveTo(x, y);
    actx.lineTo(x + (rnd() - 0.5) * 40, y + (rnd() - 0.5) * 40);
    actx.stroke();
  }

  const set: PBRSet = {
    map: texFrom(albedo, rx, ry, true),
    normalMap: (() => {
      const t = normalFromHeight(height, 2.4);
      t.repeat.set(rx, ry);
      return t;
    })(),
    roughnessMap: texFrom(rough, rx, ry, false),
  };
  corrugatedCache.set(key, set);
  return set;
}

/* ------------------------------------------------------------------ */
/* painted / chipped industrial metal (multiplied by material colour)  */
/* ------------------------------------------------------------------ */

let paintedSet: PBRSet | null = null;

export function getPaintedMetalSet(rx = 2, ry = 2): PBRSet {
  if (paintedSet) return paintedSet;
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
      const wear = fbm(u, v, 6, 4, 211);
      const chip = smoothstep(0.62, 0.72, wear);
      const speck = fbm(u, v, 40, 2, 87);
      const grime = smoothstep(0.6, 1.0, v) * 0.4 + smoothstep(0.66, 0.8, speck) * 0.12;
      const i = (y * size + x) * 4;
      const paint = 232 - chip * 90 - grime * 80;
      aImg.data[i] = paint;
      aImg.data[i + 1] = paint * 0.99;
      aImg.data[i + 2] = paint * 0.96;
      aImg.data[i + 3] = 255;
      const h = 150 - chip * 44 + (speck - 0.5) * 18;
      hImg.data[i] = h;
      hImg.data[i + 1] = h;
      hImg.data[i + 2] = h;
      hImg.data[i + 3] = 255;
      const ro = 160 + chip * 70 + grime * 60;
      rImg.data[i] = ro;
      rImg.data[i + 1] = ro;
      rImg.data[i + 2] = ro;
      rImg.data[i + 3] = 255;
    }
  }
  actx.putImageData(aImg, 0, 0);
  hctx.putImageData(hImg, 0, 0);
  rctx.putImageData(rImg, 0, 0);

  const rnd = randReset(7771);
  for (let s = 0; s < 120; s += 1) {
    const x = rnd() * size;
    const y = rnd() * size;
    actx.strokeStyle = `rgba(210, 208, 202, ${0.1 + rnd() * 0.18})`;
    actx.lineWidth = 0.5;
    actx.beginPath();
    actx.moveTo(x, y);
    actx.lineTo(x + (rnd() - 0.5) * 26, y + (rnd() - 0.5) * 6);
    actx.stroke();
  }

  paintedSet = {
    map: texFrom(albedo, rx, ry, true),
    normalMap: (() => {
      const t = normalFromHeight(height, 1.5);
      t.repeat.set(rx, ry);
      return t;
    })(),
    roughnessMap: texFrom(rough, rx, ry, false),
  };
  return paintedSet;
}

/* ------------------------------------------------------------------ */
/* brushed steel / scratched plate                                     */
/* ------------------------------------------------------------------ */

let brushedSet: PBRSet | null = null;

export function getBrushedSteelSet(rx = 2, ry = 2): PBRSet {
  if (brushedSet) return brushedSet;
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
      const brush = fbm(u * 0.5, v, 128, 3, 411);
      const patch = fbm(u, v, 4, 4, 313);
      const stain = smoothstep(0.62, 0.8, patch);
      const i = (y * size + x) * 4;
      const base = 138 + (brush - 0.5) * 46 + (patch - 0.5) * 18;
      aImg.data[i] = base * (1 - stain * 0.22);
      aImg.data[i + 1] = base * 1.01 * (1 - stain * 0.2);
      aImg.data[i + 2] = base * 1.04 * (1 - stain * 0.18);
      aImg.data[i + 3] = 255;
      const h = 128 + (brush - 0.5) * 26 + (patch - 0.5) * 10;
      hImg.data[i] = h;
      hImg.data[i + 1] = h;
      hImg.data[i + 2] = h;
      hImg.data[i + 3] = 255;
      const ro = 120 + stain * 74 + (brush - 0.5) * 30;
      rImg.data[i] = ro;
      rImg.data[i + 1] = ro;
      rImg.data[i + 2] = ro;
      rImg.data[i + 3] = 255;
    }
  }
  actx.putImageData(aImg, 0, 0);
  hctx.putImageData(hImg, 0, 0);
  rctx.putImageData(rImg, 0, 0);

  const rnd = randReset(1984);
  for (let s = 0; s < 160; s += 1) {
    const x = rnd() * size;
    const y = rnd() * size;
    actx.strokeStyle = `rgba(228, 230, 232, ${0.08 + rnd() * 0.16})`;
    actx.lineWidth = 0.6;
    actx.beginPath();
    actx.moveTo(x, y);
    actx.lineTo(x + 6 + rnd() * 50, y + (rnd() - 0.5) * 2);
    actx.stroke();
  }
  // weld spots / rust freckles
  for (let s = 0; s < 70; s += 1) {
    const x = rnd() * size;
    const y = rnd() * size;
    const r = 0.6 + rnd() * 2.4;
    actx.fillStyle = `rgba(${110 + rnd() * 30}, ${62 + rnd() * 20}, ${34 + rnd() * 14}, ${0.3 + rnd() * 0.3})`;
    actx.beginPath();
    actx.arc(x, y, r, 0, Math.PI * 2);
    actx.fill();
  }

  brushedSet = {
    map: texFrom(albedo, rx, ry, true),
    normalMap: (() => {
      const t = normalFromHeight(height, 1.2);
      t.repeat.set(rx, ry);
      return t;
    })(),
    roughnessMap: texFrom(rough, rx, ry, false),
  };
  return brushedSet;
}

/* ------------------------------------------------------------------ */
/* heavily rusted plate / pipe                                         */
/* ------------------------------------------------------------------ */

let rustySet: PBRSet | null = null;

export function getRustySteelSet(rx = 1, ry = 1): PBRSet {
  if (rustySet) return rustySet;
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
      const rust = smoothstep(0.4, 0.66, fbm(u, v, 5, 5, 611) + (fbm(u, v, 24, 3, 91) - 0.5) * 0.3);
      const pit = smoothstep(0.72, 0.86, fbm(u, v, 48, 2, 133));
      const base = 104 + (fbm(u, v, 12, 3, 47) - 0.5) * 34;
      const i = (y * size + x) * 4;
      aImg.data[i] = base + (128 + rust * 34 - base) * rust - pit * 36;
      aImg.data[i + 1] = base * 0.98 + (72 + rust * 20 - base) * rust - pit * 34;
      aImg.data[i + 2] = base * 1.02 + (42 + rust * 14 - base) * rust - pit * 30;
      aImg.data[i + 3] = 255;
      const h = 128 + (rust - 0.5) * 34 - pit * 40;
      hImg.data[i] = h;
      hImg.data[i + 1] = h;
      hImg.data[i + 2] = h;
      hImg.data[i + 3] = 255;
      const ro = 130 + rust * 90 + pit * 30;
      rImg.data[i] = ro;
      rImg.data[i + 1] = ro;
      rImg.data[i + 2] = ro;
      rImg.data[i + 3] = 255;
    }
  }
  actx.putImageData(aImg, 0, 0);
  hctx.putImageData(hImg, 0, 0);
  rctx.putImageData(rImg, 0, 0);
  const rnd = randReset(4212);
  // scratches through the rust
  for (let s = 0; s < 90; s += 1) {
    const x = rnd() * size;
    const y = rnd() * size;
    actx.strokeStyle = `rgba(198, 202, 206, ${0.12 + rnd() * 0.2})`;
    actx.lineWidth = 0.7;
    actx.beginPath();
    actx.moveTo(x, y);
    actx.lineTo(x + (rnd() - 0.5) * 60, y + (rnd() - 0.5) * 60);
    actx.stroke();
  }
  rustySet = {
    map: texFrom(albedo, rx, ry, true),
    normalMap: (() => {
      const t = normalFromHeight(height, 2.2);
      t.repeat.set(rx, ry);
      return t;
    })(),
    roughnessMap: texFrom(rough, rx, ry, false),
  };
  return rustySet;
}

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
/* tire rubber with tread                                              */
/* ------------------------------------------------------------------ */

let tireSet: PBRSet | null = null;

export function getTireSet(rx = 3, ry = 1): PBRSet {
  if (tireSet) return tireSet;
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

  // base rubber
  const aImg = actx.createImageData(size, size);
  const hImg = hctx.createImageData(size, size);
  const rImg = rctx.createImageData(size, size);
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const n = fbm(x / size, y / size, 30, 3, 141);
      const i = (y * size + x) * 4;
      const base = 30 + (n - 0.5) * 16;
      aImg.data[i] = base;
      aImg.data[i + 1] = base;
      aImg.data[i + 2] = base * 1.05;
      aImg.data[i + 3] = 255;
      const h = 90 + (n - 0.5) * 20;
      hImg.data[i] = h;
      hImg.data[i + 1] = h;
      hImg.data[i + 2] = h;
      hImg.data[i + 3] = 255;
      const ro = 224 + (n - 0.5) * 20;
      rImg.data[i] = ro;
      rImg.data[i + 1] = ro;
      rImg.data[i + 2] = ro;
      rImg.data[i + 3] = 255;
    }
  }
  actx.putImageData(aImg, 0, 0);
  hctx.putImageData(hImg, 0, 0);
  rctx.putImageData(rImg, 0, 0);

  // tread lugs: two staggered rows, raised blocks
  const rows = 2;
  const cols = 8;
  for (let row = 0; row < rows; row += 1) {
    for (let col = 0; col < cols; col += 1) {
      const x = (col + (row % 2) * 0.5) * (size / cols);
      const y = row * (size / rows) + 12;
      const w = size / cols - 8;
      const h = size / rows - 30;
      actx.fillStyle = 'rgba(18, 18, 20, 0.9)';
      actx.fillRect(x + 2, y, w, h);
      actx.fillStyle = 'rgba(68, 68, 70, 0.35)';
      actx.fillRect(x + 2, y, w, 2);
      hctx.fillStyle = 'rgb(196, 196, 196)';
      hctx.fillRect(x + 2, y, w, h);
      rctx.fillStyle = 'rgb(206, 206, 206)';
      rctx.fillRect(x + 2, y, w, h);
      // worn edge
      actx.fillStyle = 'rgba(96, 92, 84, 0.22)';
      actx.fillRect(x + 2, y + h - 3, w, 3);
    }
  }
  // sidewall dust
  const dust = actx.createLinearGradient(0, 0, 0, size);
  dust.addColorStop(0, 'rgba(96, 88, 72, 0.16)');
  dust.addColorStop(1, 'rgba(96, 88, 72, 0.03)');
  actx.fillStyle = dust;
  actx.fillRect(0, 0, size, size);

  tireSet = {
    map: texFrom(albedo, rx, ry, true),
    normalMap: (() => {
      const t = normalFromHeight(height, 4.2);
      t.repeat.set(rx, ry);
      return t;
    })(),
    roughnessMap: texFrom(rough, rx, ry, false),
  };
  return tireSet;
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

let yardDecalTex: THREE.CanvasTexture | null = null;

/**
 * Non-repeating detail laid over the tiled yard ground: tyre tracks, oil,
 * puddles, worn yellow paint, rust stains, gravel piles and scattered debris.
 * Mapped 1:1 over the 36 x 28 m yard plane.
 */
export function getYardDecalTexture(): THREE.CanvasTexture {
  if (yardDecalTex) return yardDecalTex;
  const size = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, size, size);

  const X = (wx: number) => ((wx + 15.5) / 36) * size;
  const Y = (wz: number) => ((wz + 14) / 28) * size;
  const SX = (m: number) => (m / 36) * size;
  const SZ = (m: number) => (m / 28) * size;
  const rnd = randReset(60607);

  // damp / rust-stained patches
  for (let i = 0; i < 14; i += 1) {
    const wx = -14 + rnd() * 34;
    const wz = -13 + rnd() * 26;
    const rx = SX(0.6 + rnd() * 2.6);
    const rz = SZ(0.6 + rnd() * 2.2);
    const g = ctx.createRadialGradient(X(wx), Y(wz), 1, X(wx), Y(wz), Math.max(rx, rz));
    const rusty = i % 4 === 0;
    g.addColorStop(0, rusty ? 'rgba(96, 54, 30, 0.28)' : 'rgba(52, 44, 34, 0.3)');
    g.addColorStop(1, 'rgba(52, 44, 34, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(X(wx), Y(wz), rx, rz, rnd() * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }

  // tyre tracks: gate -> scale, scale -> crusher
  const drawTrack = (points: Array<[number, number]>) => {
    ctx.strokeStyle = 'rgba(30, 27, 24, 0.3)';
    ctx.lineWidth = SX(0.42);
    ctx.lineCap = 'round';
    ctx.beginPath();
    points.forEach(([wx, wz], idx) => {
      if (idx === 0) ctx.moveTo(X(wx), Y(wz));
      else ctx.lineTo(X(wx), Y(wz));
    });
    ctx.stroke();
    ctx.strokeStyle = 'rgba(24, 21, 19, 0.22)';
    ctx.lineWidth = SX(0.16);
    ctx.setLineDash([SX(0.14), SX(0.2)]);
    ctx.stroke();
    ctx.setLineDash([]);
  };
  drawTrack([
    [2.9, 9.4],
    [2.4, 5.2],
    [1.2, 1.2],
    [0.2, -1.4],
    [0.4, -3.4],
  ]);
  drawTrack([
    [3.9, 9.2],
    [3.6, 4.6],
    [4.4, 1.2],
    [5.6, 3.4],
    [7.0, 6.4],
  ]);
  drawTrack([
    [-2.2, 6.5],
    [-3.6, 3.4],
    [-3.2, 0.2],
    [-1.4, -2.2],
  ]);

  // oil spills
  const oilSpots: Array<[number, number, number, number]> = [
    [-6.9, 0.2, 1.9, 1.2],
    [-5.4, 1.4, 1.1, 0.8],
    [-6.6, 4.9, 1.6, 1.1],
    [7.2, 7.6, 2.2, 1.5],
    [1.9, -6.6, 1.7, 1.1],
    [0.4, -2.1, 0.8, 0.6],
    [6.1, 2.9, 1.2, 0.9],
    [10.8, 1.2, 1.5, 1.0],
    [13.4, 7.8, 1.8, 1.3],
    [-1.8, 3.2, 0.9, 0.7],
  ];
  for (const [wx, wz, rxM, rzM] of oilSpots) {
    const rx = SX(rxM);
    const rz = SZ(rzM);
    const g = ctx.createRadialGradient(X(wx), Y(wz), 1, X(wx), Y(wz), Math.max(rx, rz));
    g.addColorStop(0, 'rgba(14, 13, 12, 0.62)');
    g.addColorStop(0.55, 'rgba(20, 18, 16, 0.4)');
    g.addColorStop(1, 'rgba(20, 18, 16, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(X(wx), Y(wz), rx, rz, rnd() * Math.PI, 0, Math.PI * 2);
    ctx.fill();
    // rainbow sheen hint
    const sheen = ctx.createLinearGradient(X(wx - rxM), Y(wz - rzM), X(wx + rxM), Y(wz + rzM));
    sheen.addColorStop(0, 'rgba(80, 96, 88, 0.1)');
    sheen.addColorStop(0.5, 'rgba(52, 58, 78, 0.14)');
    sheen.addColorStop(1, 'rgba(84, 64, 52, 0.1)');
    ctx.fillStyle = sheen;
    ctx.beginPath();
    ctx.ellipse(X(wx), Y(wz), rx * 0.8, rz * 0.8, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // damp puddle basins (glossy meshes sit on top of these)
  const puddles: Array<[number, number, number, number]> = [
    [-3.6, 2.6, 1.7, 1.0],
    [4.9, -5.9, 1.3, 0.8],
    [-8.3, 4.1, 1.1, 0.7],
    [9.4, 5.4, 1.6, 0.9],
    [2.1, 6.4, 1.2, 0.7],
    [12.6, 2.9, 1.4, 0.8],
  ];
  for (const [wx, wz, rxM, rzM] of puddles) {
    const rx = SX(rxM);
    const rz = SZ(rzM);
    const g = ctx.createRadialGradient(X(wx), Y(wz), 1, X(wx), Y(wz), Math.max(rx, rz));
    g.addColorStop(0, 'rgba(24, 26, 26, 0.5)');
    g.addColorStop(0.7, 'rgba(28, 28, 26, 0.35)');
    g.addColorStop(1, 'rgba(30, 28, 26, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(X(wx), Y(wz), rx, rz, 0.2, 0, Math.PI * 2);
    ctx.fill();
  }

  // worn yellow paint: scale box + approach lane + bin apron
  const wornLine = (x1: number, z1: number, x2: number, z2: number, widthM = 0.1) => {
    const steps = Math.max(2, Math.floor(Math.hypot(x2 - x1, z2 - z1) / 0.35));
    for (let s = 0; s < steps; s += 1) {
      if (rnd() < 0.22) continue;
      const t0 = s / steps;
      const t1 = (s + 0.92) / steps;
      ctx.strokeStyle = `rgba(${186 + rnd() * 24}, ${150 + rnd() * 20}, ${48 + rnd() * 16}, ${0.2 + rnd() * 0.3})`;
      ctx.lineWidth = SX(widthM) * (0.75 + rnd() * 0.4);
      ctx.beginPath();
      ctx.moveTo(X(x1 + (x2 - x1) * t0), Y(z1 + (z2 - z1) * t0));
      ctx.lineTo(X(x1 + (x2 - x1) * t1), Y(z1 + (z2 - z1) * t1));
      ctx.stroke();
    }
  };
  wornLine(-3.0, -4.9, 3.0, -4.9);
  wornLine(3.0, -4.9, 3.0, -0.1);
  wornLine(3.0, -0.1, -3.0, -0.1);
  wornLine(-3.0, -0.1, -3.0, -4.9);
  wornLine(1.1, 9.2, 1.1, -0.4, 0.12);
  wornLine(4.0, 9.2, 4.0, -0.4, 0.12);
  wornLine(4.55, -5.9, 4.55, 5.9, 0.09);
  wornLine(7.85, -5.9, 7.85, 5.9, 0.09);
  wornLine(9.2, 9.2, 9.2, -6.2, 0.1);
  wornLine(9.2, -6.2, 14.2, -6.2, 0.1);

  // gravel piles and spilled aggregate
  const piles: Array<[number, number, number]> = [
    [14.2, 9.6, 1.5],
    [-8.9, 7.4, 1.1],
    [9.4, -8.2, 1.2],
    [13.1, -5.6, 0.9],
    [5.4, 9.4, 1.0],
  ];
  for (const [wx, wz, rM] of piles) {
    const cx = X(wx);
    const cy = Y(wz);
    const rr = SX(rM);
    ctx.fillStyle = 'rgba(34, 31, 27, 0.3)';
    ctx.beginPath();
    ctx.ellipse(cx, cy + rr * 0.18, rr * 1.15, rr * 0.7, 0, 0, Math.PI * 2);
    ctx.fill();
    for (let s = 0; s < 220; s += 1) {
      const a = rnd() * Math.PI * 2;
      const d = Math.sqrt(rnd()) * rr;
      const px = cx + Math.cos(a) * d;
      const py = cy + Math.sin(a) * d * 0.7;
      const tone = 70 + rnd() * 76;
      ctx.fillStyle = `rgba(${tone + 10}, ${tone + 6}, ${tone - 2}, ${0.55 + rnd() * 0.4})`;
      const s2 = 1 + rnd() * 2.6;
      ctx.fillRect(px, py, s2, s2);
    }
  }

  // scattered debris, screws and crushed cans
  for (let i = 0; i < 260; i += 1) {
    const wx = -14 + rnd() * 34;
    const wz = -13 + rnd() * 26;
    const px = X(wx);
    const py = Y(wz);
    const kind = rnd();
    if (kind < 0.55) {
      const tone = 52 + rnd() * 60;
      ctx.fillStyle = `rgba(${tone}, ${tone - 2}, ${tone - 4}, ${0.5 + rnd() * 0.4})`;
      ctx.fillRect(px, py, 1 + rnd() * 2.2, 1 + rnd() * 1.6);
    } else if (kind < 0.8) {
      ctx.strokeStyle = `rgba(${150 + rnd() * 40}, ${150 + rnd() * 40}, ${148 + rnd() * 36}, ${0.4 + rnd() * 0.3})`;
      ctx.lineWidth = 0.8;
      const a = rnd() * Math.PI;
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(px + Math.cos(a) * 4, py + Math.sin(a) * 2);
      ctx.stroke();
    } else {
      ctx.fillStyle = `rgba(${160 + rnd() * 50}, ${160 + rnd() * 50}, ${158 + rnd() * 44}, ${0.35 + rnd() * 0.3})`;
      ctx.beginPath();
      ctx.ellipse(px, py, 1.6 + rnd() * 2, 1 + rnd() * 1.4, rnd() * Math.PI, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // rust wash along the west fence and shed base
  for (let i = 0; i < 8; i += 1) {
    const wx = -9.4 + rnd() * 0.8;
    const wz = -8 + rnd() * 16;
    const g = ctx.createRadialGradient(X(wx), Y(wz), 1, X(wx), Y(wz), SX(1.6));
    g.addColorStop(0, 'rgba(102, 58, 32, 0.24)');
    g.addColorStop(1, 'rgba(102, 58, 32, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(X(wx), Y(wz), SX(1.6), SZ(1.1), 0, 0, Math.PI * 2);
    ctx.fill();
  }

  yardDecalTex = new THREE.CanvasTexture(canvas);
  yardDecalTex.colorSpace = THREE.SRGBColorSpace;
  yardDecalTex.anisotropy = 4;
  return yardDecalTex;
}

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
/* sky                                                                 */
/* ------------------------------------------------------------------ */

let skyTex: THREE.CanvasTexture | null = null;

export function getSkyTexture(): THREE.CanvasTexture {
  if (skyTex) return skyTex;
  const w = 1024;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  const img = ctx.createImageData(w, h);
  for (let y = 0; y < h; y += 1) {
    const v = y / h;
    for (let x = 0; x < w; x += 1) {
      const u = x / w;
      // vertical sky gradient (overcast late afternoon)
      let r: number;
      let g: number;
      let b: number;
      if (v < 0.55) {
        const t = v / 0.55;
        r = 96 + t * 92;
        g = 110 + t * 82;
        b = 128 + t * 56;
      } else if (v < 0.66) {
        const t = (v - 0.55) / 0.11;
        r = 188 + t * 28;
        g = 192 + t * 16;
        b = 184 - t * 6;
      } else {
        const t = Math.min(1, (v - 0.66) / 0.34);
        r = 176 - t * 74;
        g = 170 - t * 76;
        b = 156 - t * 78;
      }
      // cloud density: broad banks + fine detail
      const bank = fbm(u, v * 0.8, 4, 5, 1301);
      const detail = fbm(u, v, 16, 4, 1709);
      const band = smoothstep(0.03, 0.2, v) * (1 - smoothstep(0.52, 0.68, v));
      const density = smoothstep(0.47, 0.66, bank * 0.7 + detail * 0.42) * band;
      const brightness = 0.72 + detail * 0.5;
      const warm = smoothstep(0.35, 0.9, bank) * (1 - v * 0.6);
      const cloudR = 232 * brightness + warm * 22;
      const cloudG = 228 * brightness + warm * 10;
      const cloudB = 224 * brightness - warm * 4;
      r = r + (cloudR - r) * density * 0.92;
      g = g + (cloudG - g) * density * 0.92;
      b = b + (cloudB - b) * density * 0.92;
      // hazy horizon band
      const haze = smoothstep(0.5, 0.66, v) * (1 - smoothstep(0.66, 0.78, v));
      r = r + (214 - r) * haze * 0.5;
      g = g + (208 - g) * haze * 0.5;
      b = b + (196 - b) * haze * 0.5;
      const i = (y * w + x) * 4;
      img.data[i] = Math.max(0, Math.min(255, r));
      img.data[i + 1] = Math.max(0, Math.min(255, g));
      img.data[i + 2] = Math.max(0, Math.min(255, b));
      img.data[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  // soft sun glow low on the horizon
  const sunX = w * 0.62;
  const sunY = h * 0.46;
  const glow = ctx.createRadialGradient(sunX, sunY, 4, sunX, sunY, w * 0.22);
  glow.addColorStop(0, 'rgba(255, 226, 178, 0.55)');
  glow.addColorStop(0.35, 'rgba(255, 210, 160, 0.2)');
  glow.addColorStop(1, 'rgba(255, 205, 150, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, w, h);
  skyTex = new THREE.CanvasTexture(canvas);
  skyTex.mapping = THREE.EquirectangularReflectionMapping;
  skyTex.colorSpace = THREE.SRGBColorSpace;
  skyTex.anisotropy = 4;
  return skyTex;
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
