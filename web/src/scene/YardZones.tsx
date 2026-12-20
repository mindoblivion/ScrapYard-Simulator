import { useEffect, useLayoutEffect, useMemo, useRef, type RefObject } from 'react';
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { useGameStore } from '../sim/store';
import {
  BATTERY_CAGE_POS,
  BOLLARDS,
  CONCRETE_PADS,
  CONTAINER_HALF,
  DIESEL_TANK_POS,
  ELV_ROW,
  FIRE_QUARANTINE,
  FORKLIFT_PARK_BAY,
  HATCH_ZONES,
  HEAVY_MELT_PILE,
  HULK_STACK_POS,
  LIGHT_IRON_PILE,
  NONFERROUS_SHED,
  PEDESTRIAN_GATE,
  ROAD_ARROWS,
  ROAD_RECTS,
  ROLL_OFF_CONTAINERS,
  STAFF_PARKING,
  VEHICLE_GATE,
  WEIGHBRIDGE,
  ZONE_SIGNS,
  jerseyBlocks,
  type Rect,
} from '../sim/yardLayout';
import {
  getAsphaltSet,
  getBrushedSteelSet,
  getChainLinkTexture,
  getConcreteSet,
  getCorrugatedSet,
  getPaintedMetalSet,
  getRustySteelSet,
  getScrapDetailSet,
  getWoodSet,
  type PBRSet,
} from './pbr';
import { getHazardStripeTexture } from './textures';
import { useGfxTier } from './quality';

/**
 * Zoned scrapyard dressing generated from sim/yardLayout.ts.
 *
 * Everything here is visual only (collision for the solid parts lives in the
 * same layout file). Repeated props are instanced or merged into one geometry
 * per material so the whole zoning pass costs roughly two dozen draw calls,
 * and none of it takes part in the interaction raycast.
 */

const noRaycast = () => null;
/** Dusty, sun-bleached yard asphalt (linear multiplier > 1 lifts the dark base set). */
const ASPHALT_TINT = new THREE.Color(1.75, 1.7, 1.62);

/* ------------------------------------------------------------------ */
/* geometry helpers                                                    */
/* ------------------------------------------------------------------ */

/** Horizontal quads for a set of rects with world-space UVs (u = x / tile). */
function rectsGeometry(rects: Rect[], y: number, tile: number): THREE.BufferGeometry {
  const pos: number[] = [];
  const uv: number[] = [];
  const nrm: number[] = [];
  const idx: number[] = [];
  rects.forEach((r, i) => {
    const corners: Array<[number, number]> = [
      [r.minX, r.maxZ],
      [r.maxX, r.maxZ],
      [r.maxX, r.minZ],
      [r.minX, r.minZ],
    ];
    corners.forEach(([x, z]) => {
      pos.push(x, y, z);
      uv.push(x / tile, -z / tile);
      nrm.push(0, 1, 0);
    });
    const b = i * 4;
    idx.push(b, b + 1, b + 2, b, b + 2, b + 3);
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3));
  g.setIndex(idx);
  return g;
}

/** Painted ground markings: coloured flat quads / triangles in one geometry. */
class PaintBuilder {
  pos: number[] = [];
  col: number[] = [];
  y: number;
  constructor(y: number) {
    this.y = y;
  }
  private wear = rng(4242);
  private push(x: number, z: number, c: THREE.Color) {
    this.pos.push(x, this.y, z);
    this.col.push(c.r * this.fade, c.g * this.fade, c.b * this.fade);
  }
  /** per-primitive wear: worn, dusty paint rather than fresh markings */
  private fade = 1;
  tri(a: [number, number], b: [number, number], c: [number, number], color: THREE.Color) {
    // wind counter-clockwise seen from above (+Y)
    const cross = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
    if (cross > 0) {
      this.push(a[0], a[1], color);
      this.push(c[0], c[1], color);
      this.push(b[0], b[1], color);
    } else {
      this.push(a[0], a[1], color);
      this.push(b[0], b[1], color);
      this.push(c[0], c[1], color);
    }
  }
  /** Thick line segment. */
  seg(x1: number, z1: number, x2: number, z2: number, w: number, color: THREE.Color) {
    this.fade = 0.62 + this.wear() * 0.3;
    const dx = x2 - x1;
    const dz = z2 - z1;
    const l = Math.hypot(dx, dz) || 1;
    const nx = (-dz / l) * (w / 2);
    const nz = (dx / l) * (w / 2);
    const a: [number, number] = [x1 + nx, z1 + nz];
    const b: [number, number] = [x2 + nx, z2 + nz];
    const c: [number, number] = [x2 - nx, z2 - nz];
    const d: [number, number] = [x1 - nx, z1 - nz];
    this.tri(a, b, c, color);
    this.tri(a, c, d, color);
  }
  dashed(x1: number, z1: number, x2: number, z2: number, w: number, dash: number, gap: number, color: THREE.Color) {
    const l = Math.hypot(x2 - x1, z2 - z1);
    for (let t = 0; t < l; t += dash + gap) {
      const t2 = Math.min(l, t + dash);
      this.seg(
        x1 + ((x2 - x1) * t) / l,
        z1 + ((z2 - z1) * t) / l,
        x1 + ((x2 - x1) * t2) / l,
        z1 + ((z2 - z1) * t2) / l,
        w,
        color
      );
    }
  }
  outline(r: Rect, w: number, color: THREE.Color) {
    this.seg(r.minX, r.minZ, r.maxX, r.minZ, w, color);
    this.seg(r.maxX, r.minZ, r.maxX, r.maxZ, w, color);
    this.seg(r.maxX, r.maxZ, r.minX, r.maxZ, w, color);
    this.seg(r.minX, r.maxZ, r.minX, r.minZ, w, color);
  }
  /** 45-degree hatch stripes clipped to a rect. */
  hatch(r: Rect, spacing: number, w: number, color: THREE.Color) {
    const W = r.maxX - r.minX;
    const H = r.maxZ - r.minZ;
    for (let k = -H; k < W; k += spacing) {
      // line x = r.minX + k + t, z = r.minZ + t, clip t to the rect
      const t0 = Math.max(0, -k);
      const t1 = Math.min(H, W - k);
      if (t1 - t0 < 0.05) continue;
      this.seg(r.minX + k + t0, r.minZ + t0, r.minX + k + t1, r.minZ + t1, w, color);
    }
    this.outline(r, w * 1.4, color);
  }
  arrow(x: number, z: number, heading: number, color: THREE.Color) {
    this.fade = 0.62 + this.wear() * 0.3;
    const fx = -Math.sin(heading);
    const fz = -Math.cos(heading);
    const lx = -fz;
    const lz = fx;
    const P = (f: number, l: number): [number, number] => [x + fx * f + lx * l, z + fz * f + lz * l];
    // shaft
    this.tri(P(-1.3, -0.18), P(0.3, -0.18), P(0.3, 0.18), color);
    this.tri(P(-1.3, -0.18), P(0.3, 0.18), P(-1.3, 0.18), color);
    // head
    this.tri(P(0.3, -0.6), P(1.3, 0), P(0.3, 0.6), color);
  }
  build(): THREE.BufferGeometry {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    g.computeVertexNormals();
    return g;
  }
}

function pbrProps(set: PBRSet) {
  return {
    map: set.map,
    normalMap: set.normalMap,
    roughnessMap: set.roughnessMap,
    metalnessMap: set.metalnessMap,
    aoMap: set.aoMap,
  };
}

/** Deterministic PRNG. */
function rng(seed: number) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function useInstances(
  ref: RefObject<THREE.InstancedMesh | null>,
  items: Array<{ p: [number, number, number]; r?: [number, number, number]; s?: [number, number, number]; c?: string }>
) {
  useLayoutEffect(() => {
    const m = ref.current;
    if (!m) return;
    const d = new THREE.Object3D();
    const col = new THREE.Color();
    items.forEach((it, i) => {
      d.position.set(...it.p);
      d.rotation.set(...(it.r ?? [0, 0, 0]));
      d.scale.set(...(it.s ?? [1, 1, 1]));
      d.updateMatrix();
      m.setMatrixAt(i, d.matrix);
      if (it.c) m.setColorAt(i, col.set(it.c));
    });
    m.instanceMatrix.needsUpdate = true;
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
    m.computeBoundingSphere();
  }, [ref, items]);
}

/* ------------------------------------------------------------------ */
/* 1. Ground zoning: asphalt loop, concrete pads, paint                */
/* ------------------------------------------------------------------ */

function ZoneGround() {
  const asphalt = useMemo(() => getAsphaltSet(1, 1), []);
  const concrete = useMemo(() => getConcreteSet(1, 1), []);
  const roadGeo = useMemo(() => rectsGeometry(ROAD_RECTS, 0.006, 6), []);
  const padGeo = useMemo(() => rectsGeometry(CONCRETE_PADS, 0.011, 2.2), []);
  const paintGeo = useMemo(() => {
    const p = new PaintBuilder(0.017);
    const white = new THREE.Color('#cfcabd');
    const yellow = new THREE.Color('#c99f2a');
    const red = new THREE.Color('#a8402e');
    // road edge lines around the loop (outer + island), gaps where the entrance joins
    const outer: Rect = { minX: -15, maxX: 14, minZ: -12, maxZ: 10.5 };
    const island: Rect = { minX: -9, maxX: 8, minZ: -6, maxZ: 4.5 };
    p.seg(outer.minX + 0.2, outer.minZ + 0.2, outer.maxX - 0.2, outer.minZ + 0.2, 0.12, white);
    p.seg(outer.maxX - 0.2, outer.minZ + 0.2, outer.maxX - 0.2, outer.maxZ - 0.2, 0.12, white);
    p.seg(outer.minX + 0.2, outer.minZ + 0.2, outer.minX + 0.2, outer.maxZ - 0.2, 0.12, white);
    p.seg(outer.minX + 0.2, outer.maxZ - 0.2, -1.8, outer.maxZ - 0.2, 0.12, white);
    p.seg(9.8, outer.maxZ - 0.2, outer.maxX - 0.2, outer.maxZ - 0.2, 0.12, white);
    p.outline({ minX: island.minX - 0.2, maxX: island.maxX + 0.2, minZ: island.minZ - 0.2, maxZ: island.maxZ + 0.2 }, 0.12, white);
    // centre dashes on the loop
    p.dashed(-12, 7.5, 11, 7.5, 0.12, 1.5, 1.5, white);
    p.dashed(-12, -9, 11, -9, 0.12, 1.5, 1.5, white);
    p.dashed(-12, -9, -12, 7.5, 0.12, 1.5, 1.5, white);
    p.dashed(11, -9, 11, 7.5, 0.12, 1.5, 1.5, white);
    // entrance: solid yellow divider between inbound and outbound lanes
    p.seg(VEHICLE_GATE.centerX, 10.6, VEHICLE_GATE.centerX, 19.4, 0.16, yellow);
    // stop bar before the weighbridge + exit stop bar at the gate
    p.seg(WEIGHBRIDGE.minX - 0.6, WEIGHBRIDGE.minZ - 0.6, WEIGHBRIDGE.maxX + 0.6, WEIGHBRIDGE.minZ - 0.6, 0.3, white);
    p.seg(-1.6, 18.6, VEHICLE_GATE.centerX - 0.2, 18.6, 0.3, white);
    // pedestrian walkway (gate -> drop-off) edge lines + zebra across the south leg
    p.seg(PEDESTRIAN_GATE.centerX - 1.0, 19.4, PEDESTRIAN_GATE.centerX - 1.0, 13.4, 0.12, yellow);
    for (let x = -8.4; x <= -5.2; x += 0.8) p.seg(x, 4.7, x, 10.3, 0.4, white);
    // one-way arrows
    ROAD_ARROWS.forEach(([x, z, h]) => p.arrow(x, z, h, white));
    // staff parking bays (nose to the South fence) + wheel stops handled by kerbs
    for (let x = STAFF_PARKING.minX; x <= STAFF_PARKING.maxX + 0.01; x += (STAFF_PARKING.maxX - STAFF_PARKING.minX) / 4) {
      p.seg(x, STAFF_PARKING.minZ + 1.6, x, STAFF_PARKING.maxZ, 0.12, white);
    }
    // forklift / equipment parking bay
    p.outline(FORKLIFT_PARK_BAY, 0.14, yellow);
    p.seg(FORKLIFT_PARK_BAY.minX, FORKLIFT_PARK_BAY.maxZ + 0.6, FORKLIFT_PARK_BAY.maxX, FORKLIFT_PARK_BAY.maxZ + 0.6, 0.12, yellow);
    // processing-zone boundaries (yellow walkway lines around pads)
    p.outline({ minX: 18.6, maxX: 28.6, minZ: 2.6, maxZ: 9.4 }, 0.12, yellow);
    p.outline({ minX: -27, maxX: -16, minZ: -15, maxZ: -5 }, 0.12, yellow);
    // hatched zones (fire quarantine, shell staging keep-clear)
    HATCH_ZONES.forEach((h) => p.hatch(h.rect, 0.9, 0.18, new THREE.Color(h.color)));
    // red hot-zone border
    p.outline({ minX: 16.2, maxX: 29.0, minZ: -21.0, maxZ: -9.8 }, 0.22, red);
    return p.build();
  }, []);

  useEffect(
    () => () => {
      roadGeo.dispose();
      padGeo.dispose();
      paintGeo.dispose();
    },
    [roadGeo, padGeo, paintGeo]
  );

  return (
    <group name="zone_ground">
      <mesh geometry={roadGeo} receiveShadow raycast={noRaycast}>
        <meshStandardMaterial
          {...pbrProps(asphalt)}
          color={ASPHALT_TINT}
          roughness={1}
          metalness={0}
          polygonOffset
          polygonOffsetFactor={-1}
          polygonOffsetUnits={-1}
        />
      </mesh>
      <mesh geometry={padGeo} receiveShadow raycast={noRaycast}>
        <meshStandardMaterial
          {...pbrProps(concrete)}
          color="#c9c5bd"
          roughness={1}
          metalness={0}
          polygonOffset
          polygonOffsetFactor={-2}
          polygonOffsetUnits={-2}
        />
      </mesh>
      <mesh geometry={paintGeo} receiveShadow raycast={noRaycast}>
        <meshStandardMaterial
          vertexColors
          roughness={0.78}
          metalness={0}
          polygonOffset
          polygonOffsetFactor={-4}
          polygonOffsetUnits={-4}
        />
      </mesh>
    </group>
  );
}

/* ------------------------------------------------------------------ */
/* 2. Truck weighbridge on the inbound lane                            */
/* ------------------------------------------------------------------ */

function Weighbridge() {
  const steel = useMemo(() => getBrushedSteelSet(2, 5), []);
  const hazard = useMemo(() => getHazardStripeTexture(), []);
  const w = WEIGHBRIDGE.maxX - WEIGHBRIDGE.minX;
  const d = WEIGHBRIDGE.maxZ - WEIGHBRIDGE.minZ;
  const cx = (WEIGHBRIDGE.minX + WEIGHBRIDGE.maxX) / 2;
  const cz = (WEIGHBRIDGE.minZ + WEIGHBRIDGE.maxZ) / 2;
  const edgeGeo = useMemo(() => {
    const a = new THREE.BoxGeometry(w + 0.3, 0.07, 0.3);
    a.translate(0, 0.035, -d / 2 - 0.15);
    const b = new THREE.BoxGeometry(w + 0.3, 0.07, 0.3);
    b.translate(0, 0.035, d / 2 + 0.15);
    const c = new THREE.BoxGeometry(0.15, 0.1, d);
    c.translate(-w / 2 - 0.075, 0.05, 0);
    const e = new THREE.BoxGeometry(0.15, 0.1, d);
    e.translate(w / 2 + 0.075, 0.05, 0);
    return mergeGeometries([a, b, c, e])!;
  }, [w, d]);
  return (
    <group name="truck_weighbridge" position={[cx, 0, cz]}>
      <mesh position={[0, 0.045, 0]} receiveShadow raycast={noRaycast}>
        <boxGeometry args={[w, 0.09, d]} />
        <meshStandardMaterial {...pbrProps(steel)} color="#9a9ea2" metalness={0.55} roughness={1} />
      </mesh>
      <mesh geometry={edgeGeo} receiveShadow castShadow raycast={noRaycast}>
        <meshStandardMaterial map={hazard} roughness={0.6} />
      </mesh>
    </group>
  );
}

/* ------------------------------------------------------------------ */
/* 3. Non-ferrous shed (open East face, roof hidden in overview)       */
/* ------------------------------------------------------------------ */

function NonFerrousShed({ lowTier }: { lowTier: boolean }) {
  const cameraMode = useGameStore((s) => s.cameraMode);
  const S = NONFERROUS_SHED;
  const W = S.maxX - S.minX;
  const D = S.maxZ - S.minZ;
  const H = 4.2;
  const back = useMemo(() => getCorrugatedSet(Math.round(D / 0.8), 2), [D]);
  const side = useMemo(() => getCorrugatedSet(Math.round(W / 0.8), 2), [W]);
  const roofSet = useMemo(() => getRustySteelSet(3, 3), []);
  const cardboard = useMemo(() => getWoodSet(1, 1), []);
  const colRef = useRef<THREE.InstancedMesh>(null);
  const boxRef = useRef<THREE.InstancedMesh>(null);
  const fillRef = useRef<THREE.InstancedMesh>(null);
  const cols = useMemo(
    () => [S.minZ, (S.minZ + S.maxZ) / 2, S.maxZ].map((z) => ({ p: [S.maxX, H / 2, z] as [number, number, number] })),
    [S]
  );
  // gaylord boxes of sorted non-ferrous along the back wall
  const fillColors = ['#b8692f', '#c8a24a', '#c9ced3', '#b35b2a', '#1d1f22', '#d6b25a', '#a9b0b6', '#9c4a24'];
  const boxes = useMemo(() => {
    const out: Array<{ p: [number, number, number]; r: [number, number, number]; c?: string }> = [];
    const n = 8;
    for (let i = 0; i < n; i += 1) {
      const z = S.minZ + 1.15 + i * ((D - 2.3) / (n - 1));
      out.push({ p: [S.minX + 0.78, 0.5, z], r: [0, (i % 3) * 0.04, 0] });
    }
    return out;
  }, [S, D]);
  const fills = useMemo(
    () => boxes.map((b, i) => ({ p: [b.p[0], 0.92, b.p[2]] as [number, number, number], r: b.r, c: fillColors[i % fillColors.length] })),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [boxes]
  );
  useInstances(colRef, cols);
  useInstances(boxRef, boxes);
  useInstances(fillRef, fills);

  const wallMat = (set: PBRSet) => (
    <meshStandardMaterial {...pbrProps(set)} color="#b9c0c4" metalness={1} roughness={1} side={THREE.DoubleSide} />
  );

  return (
    <group name="nonferrous_shed">
      {/* back wall (fence side) */}
      <mesh position={[S.minX, H / 2, (S.minZ + S.maxZ) / 2]} castShadow receiveShadow raycast={noRaycast}>
        <boxGeometry args={[0.14, H, D]} />
        {wallMat(back)}
      </mesh>
      {/* side walls */}
      <mesh position={[(S.minX + S.maxX) / 2, H / 2, S.minZ]} castShadow receiveShadow raycast={noRaycast}>
        <boxGeometry args={[W, H, 0.14]} />
        {wallMat(side)}
      </mesh>
      <mesh position={[(S.minX + S.maxX) / 2, H / 2, S.maxZ]} castShadow receiveShadow raycast={noRaycast}>
        <boxGeometry args={[W, H, 0.14]} />
        {wallMat(side)}
      </mesh>
      {/* front columns */}
      <instancedMesh ref={colRef} args={[undefined, undefined, cols.length]} castShadow raycast={noRaycast}>
        <boxGeometry args={[0.26, H, 0.26]} />
        <meshStandardMaterial color="#4a5560" metalness={0.7} roughness={0.55} />
      </instancedMesh>
      {/* mono-pitch roof (cut away in the overhead view so the shed floor stays readable) */}
      <mesh
        visible={cameraMode !== 'overview'}
        position={[(S.minX + S.maxX) / 2, H + 0.12, (S.minZ + S.maxZ) / 2]}
        rotation={[0, 0, -0.06]}
        receiveShadow
        raycast={noRaycast}
      >
        <boxGeometry args={[W + 0.8, 0.1, D + 0.6]} />
        <meshStandardMaterial {...pbrProps(roofSet)} color="#9aa1a6" metalness={1} roughness={1} side={THREE.DoubleSide} />
      </mesh>
      {/* fluorescent tubes under the roof (unlit emissive strips, no extra light cost) */}
      {cameraMode !== 'overview' && !lowTier && (
        <mesh position={[(S.minX + S.maxX) / 2, H - 0.05, (S.minZ + S.maxZ) / 2]} raycast={noRaycast}>
          <boxGeometry args={[W - 2, 0.04, 0.12]} />
          <meshBasicMaterial color="#eaf3ff" toneMapped={false} />
        </mesh>
      )}
      {/* gaylords */}
      <instancedMesh ref={boxRef} args={[undefined, undefined, boxes.length]} castShadow={!lowTier} receiveShadow raycast={noRaycast}>
        <boxGeometry args={[1.05, 1.0, 1.05]} />
        <meshStandardMaterial {...pbrProps(cardboard)} color="#e2c08c" roughness={1} metalness={0} />
      </instancedMesh>
      <instancedMesh ref={fillRef} args={[undefined, undefined, fills.length]} raycast={noRaycast}>
        <boxGeometry args={[0.92, 0.12, 0.92]} />
        <meshStandardMaterial color="#ffffff" roughness={0.45} metalness={0.85} />
      </instancedMesh>
    </group>
  );
}

/* ------------------------------------------------------------------ */
/* 4. Ferrous stockpiles: heaps, scrap chunks, push-wall blocks        */
/* ------------------------------------------------------------------ */

function heapGeometry(r: Rect, peak: number, seed: number): THREE.BufferGeometry {
  // pile banked against the back fence (minZ), toe at maxZ
  const nx = 28;
  const nz = 16;
  const rnd = rng(seed);
  const bumps = Array.from({ length: 22 }, () => [rnd(), rnd(), 0.15 + rnd() * 0.35, rnd() * 0.5]);
  const g = new THREE.PlaneGeometry(1, 1, nx, nz);
  g.rotateX(-Math.PI / 2);
  const p = g.attributes.position as THREE.BufferAttribute;
  const uv = g.attributes.uv as THREE.BufferAttribute;
  const w = r.maxX - r.minX - 0.6;
  const d = r.maxZ - r.minZ - 0.5;
  for (let i = 0; i < p.count; i += 1) {
    const u = p.getX(i) + 0.5; // 0..1 across X
    const v = p.getZ(i) + 0.5; // 0..1 from back(0) to toe(1)
    const edgeX = Math.min(u, 1 - u) * 2; // 0 at the side walls
    const prof = Math.pow(Math.max(0, 1 - v), 0.85) * Math.min(1, edgeX * 3.5 + 0.35);
    let h = peak * prof;
    for (const [bu, bv, br, ba] of bumps) {
      const dd = Math.hypot((u - bu) * 2.2, v - bv) / br;
      if (dd < 1) h += peak * ba * 0.25 * (1 - dd * dd) * prof;
    }
    h += (rnd() - 0.5) * 0.12 * prof;
    const x = r.minX + 0.3 + u * w;
    const z = r.minZ + 0.25 + v * d;
    p.setXYZ(i, x, Math.max(0, h) + 0.02, z);
    uv.setXY(i, x / 2.2, z / 2.2);
  }
  g.computeVertexNormals();
  return g;
}

function FerrousStockpiles({ lowTier }: { lowTier: boolean }) {
  const rusty = useMemo(() => getRustySteelSet(1, 1), []);
  const scrap = useMemo(() => getScrapDetailSet(1, 1), []);
  const concrete = useMemo(() => getConcreteSet(1, 0.5), []);
  const heapGeo = useMemo(() => {
    const a = heapGeometry(HEAVY_MELT_PILE, 3.2, 11);
    const b = heapGeometry(LIGHT_IRON_PILE, 2.5, 23);
    const m = mergeGeometries([a, b])!;
    a.dispose();
    b.dispose();
    return m;
  }, []);
  useEffect(() => () => heapGeo.dispose(), [heapGeo]);

  // scrap chunks lying on the heap surfaces (sampled from the heap profile)
  const chunks = useMemo(() => {
    const out: Array<{ p: [number, number, number]; r: [number, number, number]; s: [number, number, number]; c: string }> = [];
    const paints = ['#7a4a2c', '#5d4636', '#8a3b2a', '#3d4b5a', '#6b6f73', '#9a8a6a', '#4f3a2a', '#a35a2c'];
    const piles: Array<[Rect, number, number]> = [
      [HEAVY_MELT_PILE, 3.2, 31],
      [LIGHT_IRON_PILE, 2.5, 37],
    ];
    const count = lowTier ? 45 : 90;
    piles.forEach(([r, peak, seed]) => {
      const rnd = rng(seed);
      for (let i = 0; i < count; i += 1) {
        const u = 0.06 + rnd() * 0.88;
        const v = rnd() * 0.95;
        const edgeX = Math.min(u, 1 - u) * 2;
        const h = peak * Math.pow(1 - v, 0.85) * Math.min(1, edgeX * 3.5 + 0.35);
        const x = r.minX + 0.3 + u * (r.maxX - r.minX - 0.6);
        const z = r.minZ + 0.25 + v * (r.maxZ - r.minZ - 0.5);
        const heavy = seed === 31;
        const sx = heavy ? 0.5 + rnd() * 1.1 : 0.3 + rnd() * 0.9;
        out.push({
          p: [x, Math.max(0.08, h - 0.05), z],
          r: [(rnd() - 0.5) * 1.6, rnd() * Math.PI, (rnd() - 0.5) * 1.6],
          s: [sx, heavy ? 0.12 + rnd() * 0.3 : 0.03 + rnd() * 0.08, 0.3 + rnd() * 0.6],
          c: paints[Math.floor(rnd() * paints.length)],
        });
      }
    });
    return out;
  }, [lowTier]);

  // concrete push-wall blocks (1.6 x 0.8 x 0.8), two high, along the back fence and dividers
  const blocks = useMemo(() => {
    const out: Array<{ p: [number, number, number]; r: [number, number, number] }> = [];
    const z0 = -21.0;
    for (let x = HEAVY_MELT_PILE.minX + 0.4; x < LIGHT_IRON_PILE.maxX - 0.4; x += 1.62) {
      for (let k = 0; k < 2; k += 1) out.push({ p: [x + (k ? 0.8 : 0) - (k ? 0.4 : 0), 0.4 + k * 0.8, z0], r: [0, 0, 0] });
    }
    for (const x of [HEAVY_MELT_PILE.minX + 0.4, HEAVY_MELT_PILE.maxX, LIGHT_IRON_PILE.maxX - 0.4]) {
      for (let z = -19.8; z <= -15.9; z += 1.62) {
        for (let k = 0; k < 2; k += 1) out.push({ p: [x, 0.4 + k * 0.8, z], r: [0, Math.PI / 2, 0] });
      }
    }
    return out;
  }, []);

  const chunkRef = useRef<THREE.InstancedMesh>(null);
  const blockRef = useRef<THREE.InstancedMesh>(null);
  useInstances(chunkRef, chunks);
  useInstances(blockRef, blocks);

  return (
    <group name="ferrous_stockpiles">
      <mesh geometry={heapGeo} castShadow receiveShadow raycast={noRaycast}>
        <meshStandardMaterial {...pbrProps(rusty)} color="#b9aa9a" metalness={0.75} roughness={1} />
      </mesh>
      <instancedMesh ref={chunkRef} args={[undefined, undefined, chunks.length]} castShadow={!lowTier} receiveShadow raycast={noRaycast}>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial {...pbrProps(scrap)} color="#ffffff" metalness={0.8} roughness={1} />
      </instancedMesh>
      <instancedMesh ref={blockRef} args={[undefined, undefined, blocks.length]} castShadow receiveShadow raycast={noRaycast}>
        <boxGeometry args={[1.58, 0.78, 0.78]} />
        <meshStandardMaterial {...pbrProps(concrete)} color="#aaa69e" roughness={1} metalness={0} />
      </instancedMesh>
    </group>
  );
}

/* ------------------------------------------------------------------ */
/* 5. Roll-off containers                                              */
/* ------------------------------------------------------------------ */

function containerGeometry(): THREE.BufferGeometry {
  const w = CONTAINER_HALF.w * 2;
  const l = CONTAINER_HALF.l * 2;
  const parts: THREE.BufferGeometry[] = [];
  const box = (sx: number, sy: number, sz: number, x: number, y: number, z: number) => {
    const b = new THREE.BoxGeometry(sx, sy, sz);
    b.translate(x, y, z);
    parts.push(b);
  };
  box(w, 0.12, l, 0, 0.22, 0); // floor
  box(0.08, 1.35, l, -w / 2 + 0.04, 0.95, 0); // side walls
  box(0.08, 1.35, l, w / 2 - 0.04, 0.95, 0);
  box(w, 1.35, 0.08, 0, 0.95, -l / 2 + 0.04); // ends
  box(w, 1.1, 0.08, 0, 0.83, l / 2 - 0.04);
  box(0.16, 0.16, l + 0.3, -w / 2 + 0.3, 0.08, 0); // skid rails
  box(0.16, 0.16, l + 0.3, w / 2 - 0.3, 0.08, 0);
  for (let i = -2; i <= 2; i += 1) {
    box(0.1, 1.35, 0.1, -w / 2 - 0.02, 0.95, (i * l) / 5); // side stiffeners
    box(0.1, 1.35, 0.1, w / 2 + 0.02, 0.95, (i * l) / 5);
  }
  const m = mergeGeometries(parts)!;
  parts.forEach((p) => p.dispose());
  return m;
}

function RollOffContainers({ lowTier }: { lowTier: boolean }) {
  const paint = useMemo(() => getPaintedMetalSet(2, 2), []);
  const rusty = useMemo(() => getRustySteelSet(2, 3), []);
  const geo = useMemo(() => containerGeometry(), []);
  useEffect(() => () => geo.dispose(), [geo]);
  const shells = useMemo(
    () => ROLL_OFF_CONTAINERS.map((c) => ({ p: c.pos, r: [0, c.rotY, 0] as [number, number, number], c: c.color })),
    []
  );
  const fills = useMemo(
    () =>
      ROLL_OFF_CONTAINERS.map((c, i) => ({
        p: [c.pos[0], 1.05 + (i % 2) * 0.2, c.pos[2]] as [number, number, number],
        r: [0.04 * (i % 3), c.rotY, -0.03 * (i % 2)] as [number, number, number],
        c: c.label === 'NON-METALLIC' ? '#5a4a3a' : c.label === 'CANS' ? '#c3c8cc' : '#9b6a4a',
      })),
    []
  );
  const shellRef = useRef<THREE.InstancedMesh>(null);
  const fillRef = useRef<THREE.InstancedMesh>(null);
  useInstances(shellRef, shells);
  useInstances(fillRef, fills);
  return (
    <group name="roll_off_containers">
      <instancedMesh ref={shellRef} args={[geo, undefined, shells.length]} castShadow receiveShadow raycast={noRaycast}>
        <meshStandardMaterial {...pbrProps(paint)} color="#ffffff" metalness={1} roughness={1} />
      </instancedMesh>
      {!lowTier && (
        <instancedMesh ref={fillRef} args={[undefined, undefined, fills.length]} receiveShadow raycast={noRaycast}>
          <boxGeometry args={[CONTAINER_HALF.w * 2 - 0.2, 0.25, CONTAINER_HALF.l * 2 - 0.3]} />
          <meshStandardMaterial {...pbrProps(rusty)} color="#ffffff" metalness={0.7} roughness={1} />
        </instancedMesh>
      )}
    </group>
  );
}

/* ------------------------------------------------------------------ */
/* 6. ELV storage row + crushed hulk stack                             */
/* ------------------------------------------------------------------ */

function hulkCarGeometry(): THREE.BufferGeometry {
  // A stripped end-of-life car on blocks, length along local X (nose +X).
  const parts: THREE.BufferGeometry[] = [];
  const tint = (g: THREE.BufferGeometry, c: number) => {
    const n = g.attributes.position.count;
    const arr = new Float32Array(n * 3).fill(c);
    g.setAttribute('color', new THREE.BufferAttribute(arr, 3));
    return g;
  };
  const box = (sx: number, sy: number, sz: number, x: number, y: number, z: number, c = 1, rz = 0) => {
    const b = new THREE.BoxGeometry(sx, sy, sz);
    if (rz) b.rotateZ(rz);
    b.translate(x, y, z);
    parts.push(tint(b, c));
  };
  box(4.0, 0.62, 1.72, 0, 0.78, 0); // body
  box(1.05, 0.22, 1.62, 1.45, 1.15, 0, 1, -0.12); // hood
  box(2.0, 0.08, 1.5, -0.35, 1.62, 0); // roof
  box(1.9, 0.5, 1.44, -0.35, 1.34, 0, 0.18); // glass band (dark)
  box(0.5, 0.5, 1.46, 0.78, 1.3, 0, 0.18, 0.55); // windscreen
  for (const sx of [-1.35, 1.25]) {
    for (const sz of [-0.62, 0.62]) {
      box(0.32, 0.47, 0.32, sx, 0.235, sz, 0.55); // timber blocks
      box(0.62, 0.16, 0.3, sx, 0.56, sz * 1.22, 0.08); // empty wheel arches
    }
  }
  const m = mergeGeometries(parts)!;
  parts.forEach((p) => p.dispose());
  return m;
}

function ElvStorage({ lowTier }: { lowTier: boolean }) {
  const paint = useMemo(() => getPaintedMetalSet(2, 1), []);
  const rusty = useMemo(() => getRustySteelSet(1, 1), []);
  const carGeo = useMemo(() => hulkCarGeometry(), []);
  useEffect(() => () => carGeo.dispose(), [carGeo]);
  const cars = useMemo(
    () => ELV_ROW.map((c) => ({ p: c.pos, r: [0, c.rotY, 0] as [number, number, number], c: c.color })),
    []
  );
  // crushed hulks (2.1 x 0.5 x 1.4 m), 2 columns x 4 high
  const hulks = useMemo(() => {
    const out: Array<{ p: [number, number, number]; r: [number, number, number]; s: [number, number, number]; c: string }> = [];
    const cols = ['#7b3a2c', '#3f566e', '#8f8a80', '#5b6a45', '#6b4a3a', '#2f3a44', '#9a6a3a', '#5c5c60'];
    let n = 0;
    for (const dz of [-0.95, 0.95]) {
      for (let k = 0; k < 4; k += 1) {
        out.push({
          p: [HULK_STACK_POS[0] + ((n * 37) % 7) * 0.02 - 0.06, 0.25 + k * 0.5, HULK_STACK_POS[2] + dz + ((n * 13) % 5) * 0.02],
          r: [0, Math.PI / 2 + (((n * 17) % 9) - 4) * 0.015, 0],
          s: [2.0, 0.48, 1.35],
          c: cols[n % cols.length],
        });
        n += 1;
      }
    }
    return out;
  }, []);
  const carRef = useRef<THREE.InstancedMesh>(null);
  const hulkRef = useRef<THREE.InstancedMesh>(null);
  useInstances(carRef, cars);
  useInstances(hulkRef, hulks);
  return (
    <group name="elv_storage">
      <instancedMesh ref={carRef} args={[carGeo, undefined, cars.length]} castShadow receiveShadow raycast={noRaycast}>
        <meshStandardMaterial {...pbrProps(paint)} vertexColors color="#ffffff" metalness={1} roughness={1} />
      </instancedMesh>
      <instancedMesh ref={hulkRef} args={[undefined, undefined, hulks.length]} castShadow={!lowTier} receiveShadow raycast={noRaycast}>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial {...pbrProps(rusty)} color="#ffffff" metalness={0.8} roughness={1} />
      </instancedMesh>
    </group>
  );
}

/* ------------------------------------------------------------------ */
/* 7. Depollution extras: battery cage                                 */
/* ------------------------------------------------------------------ */

function BatteryCage() {
  const chain = useMemo(() => {
    const t = getChainLinkTexture().clone();
    t.repeat.set(3, 2);
    t.needsUpdate = true;
    return t;
  }, []);
  const battRef = useRef<THREE.InstancedMesh>(null);
  const batts = useMemo(() => {
    const out: Array<{ p: [number, number, number]; c: string }> = [];
    for (let i = 0; i < 6; i += 1) {
      out.push({
        p: [BATTERY_CAGE_POS[0] - 0.42 + (i % 3) * 0.42, 0.24 + Math.floor(i / 3) * 0.32, BATTERY_CAGE_POS[2] + ((i % 2) - 0.5) * 0.25],
        c: i % 2 ? '#1e293b' : '#334155',
      });
    }
    return out;
  }, []);
  useInstances(battRef, batts);
  return (
    <group name="battery_cage">
      <mesh position={[BATTERY_CAGE_POS[0], 0.55, BATTERY_CAGE_POS[2]]} raycast={noRaycast}>
        <boxGeometry args={[1.5, 1.1, 1.1]} />
        <meshStandardMaterial map={chain} alphaTest={0.4} transparent={false} color="#e5c23a" metalness={0.6} roughness={0.5} side={THREE.DoubleSide} />
      </mesh>
      <instancedMesh ref={battRef} args={[undefined, undefined, batts.length]} raycast={noRaycast}>
        <boxGeometry args={[0.34, 0.26, 0.2]} />
        <meshStandardMaterial color="#ffffff" roughness={0.6} />
      </instancedMesh>
    </group>
  );
}

/* ------------------------------------------------------------------ */
/* 8. Diesel tank (bunded) at the equipment parking                    */
/* ------------------------------------------------------------------ */

function DieselTank() {
  const paint = useMemo(() => getPaintedMetalSet(2, 1), []);
  const fuelHovered = useGameStore((s) => s.hoveredTarget?.kind === 'forklift_fuel');
  return (
    <group name="diesel_tank" position={DIESEL_TANK_POS}>
      <mesh position={[0, 0.18, 0]} castShadow receiveShadow raycast={noRaycast}>
        <boxGeometry args={[2.8, 0.36, 1.25]} />
        <meshStandardMaterial {...pbrProps(paint)} color="#d8b23a" metalness={1} roughness={1} />
      </mesh>
      <mesh position={[0, 0.95, 0]} rotation={[0, 0, Math.PI / 2]} castShadow receiveShadow raycast={noRaycast}>
        <cylinderGeometry args={[0.52, 0.52, 2.5, 16]} />
        <meshStandardMaterial {...pbrProps(paint)} color="#3f6b3a" metalness={1} roughness={1} />
      </mesh>
      {/* Interactive Fuel Pump & Nozzle Assembly */}
      <group
        position={[1.18, 0.85, 0.56]}
        userData={{ interact: { kind: 'forklift_fuel' } }}
      >
        <mesh castShadow>
          <boxGeometry args={[0.32, 0.98, 0.24]} />
          <meshStandardMaterial
            color="#b91c1c"
            roughness={0.42}
            metalness={0.55}
            emissive={fuelHovered ? '#f59e0b' : '#000000'}
            emissiveIntensity={fuelHovered ? 0.45 : 0}
          />
        </mesh>
        <mesh position={[0, 0.22, 0.13]} raycast={noRaycast}>
          <boxGeometry args={[0.2, 0.14, 0.02]} />
          <meshStandardMaterial color="#0f172a" emissive="#22c55e" emissiveIntensity={0.35} roughness={0.25} />
        </mesh>
        <mesh position={[0.2, 0.04, 0.06]} rotation={[0, 0, -0.35]}>
          <cylinderGeometry args={[0.024, 0.024, 0.32, 8]} />
          <meshStandardMaterial color="#e2e8f0" metalness={0.75} roughness={0.3} />
        </mesh>
      </group>
    </group>
  );
}

/* ------------------------------------------------------------------ */
/* 9. Jersey barriers + bollards                                       */
/* ------------------------------------------------------------------ */

function jerseyGeometry(): THREE.BufferGeometry {
  const s = new THREE.Shape();
  s.moveTo(-0.3, 0);
  s.lineTo(0.3, 0);
  s.lineTo(0.3, 0.08);
  s.lineTo(0.16, 0.3);
  s.lineTo(0.08, 0.81);
  s.lineTo(-0.08, 0.81);
  s.lineTo(-0.16, 0.3);
  s.lineTo(-0.3, 0.08);
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: 1.98, bevelEnabled: false });
  g.translate(0, 0, -0.99);
  g.rotateY(Math.PI / 2); // extrusion along local X
  // world-ish UVs from position so the concrete texture is not stretched
  const p = g.attributes.position as THREE.BufferAttribute;
  const uv = g.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i += 1) uv.setXY(i, p.getX(i) / 2 + p.getZ(i) / 2, p.getY(i) / 2);
  g.computeVertexNormals();
  return g;
}

function Barriers({ lowTier }: { lowTier: boolean }) {
  const concrete = useMemo(() => getConcreteSet(1, 1), []);
  const geo = useMemo(() => jerseyGeometry(), []);
  useEffect(() => () => geo.dispose(), [geo]);
  const blocks = useMemo(
    () => jerseyBlocks().map(([x, z, r]) => ({ p: [x, 0, z] as [number, number, number], r: [0, r, 0] as [number, number, number] })),
    []
  );
  const bollards = useMemo(() => BOLLARDS.map(([x, z]) => ({ p: [x, 0.5, z] as [number, number, number] })), []);
  const jRef = useRef<THREE.InstancedMesh>(null);
  const bRef = useRef<THREE.InstancedMesh>(null);
  useInstances(jRef, blocks);
  useInstances(bRef, bollards);
  return (
    <group name="barriers">
      <instancedMesh ref={jRef} args={[geo, undefined, blocks.length]} castShadow receiveShadow raycast={noRaycast}>
        <meshStandardMaterial {...pbrProps(concrete)} color="#bdb9b0" roughness={1} metalness={0} />
      </instancedMesh>
      <instancedMesh ref={bRef} args={[undefined, undefined, bollards.length]} castShadow={!lowTier} raycast={noRaycast}>
        <cylinderGeometry args={[0.1, 0.1, 1.0, 10]} />
        <meshStandardMaterial color="#e3b622" roughness={0.55} metalness={0.3} />
      </instancedMesh>
    </group>
  );
}

/* ------------------------------------------------------------------ */
/* 10. Zone signs: one atlas texture, one board mesh, instanced posts  */
/* ------------------------------------------------------------------ */

const SIGN_W = 2.3;
const SIGN_H = 0.575;
const SIGN_Y = 2.05;

let signAtlas: THREE.CanvasTexture | null = null;
function getSignAtlas(): THREE.CanvasTexture {
  if (signAtlas) return signAtlas;
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 1024;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#20252b';
  ctx.fillRect(0, 0, 1024, 1024);
  ZONE_SIGNS.forEach((s, i) => {
    const x0 = (i % 2) * 512;
    const y0 = Math.floor(i / 2) * 128;
    ctx.fillStyle = '#f3f1ea';
    ctx.fillRect(x0 + 4, y0 + 4, 504, 120);
    ctx.fillStyle = s.color;
    ctx.fillRect(x0 + 4, y0 + 4, 26, 120);
    ctx.fillRect(x0 + 4, y0 + 110, 504, 14);
    ctx.fillStyle = '#15191e';
    ctx.font = 'bold 54px "DejaVu Sans", Arial, sans-serif';
    ctx.textBaseline = 'alphabetic';
    ctx.textAlign = 'left';
    let size = 54;
    while (ctx.measureText(s.title).width > 450 && size > 30) {
      size -= 2;
      ctx.font = `bold ${size}px "DejaVu Sans", Arial, sans-serif`;
    }
    ctx.fillText(s.title, x0 + 44, y0 + 62);
    ctx.font = 'bold 24px "DejaVu Sans", Arial, sans-serif';
    ctx.fillStyle = '#3a4048';
    ctx.fillText(s.sub, x0 + 46, y0 + 98);
  });
  // grime: subtle speckle so boards read as weathered painted steel
  const img = ctx.getImageData(0, 0, 1024, 1024);
  const rnd = rng(77);
  for (let k = 0; k < img.data.length; k += 4) {
    const n = (rnd() - 0.5) * 18;
    img.data[k] += n;
    img.data[k + 1] += n;
    img.data[k + 2] += n * 0.8;
  }
  ctx.putImageData(img, 0, 0);
  signAtlas = new THREE.CanvasTexture(c);
  signAtlas.colorSpace = THREE.SRGBColorSpace;
  signAtlas.anisotropy = 8;
  return signAtlas;
}

function ZoneSignBoards({ lowTier }: { lowTier: boolean }) {
  const atlas = useMemo(() => getSignAtlas(), []);
  const { front, back } = useMemo(() => {
    const fronts: THREE.BufferGeometry[] = [];
    const backs: THREE.BufferGeometry[] = [];
    ZONE_SIGNS.forEach((s, i) => {
      const f = new THREE.PlaneGeometry(SIGN_W, SIGN_H);
      const u0 = (i % 2) * 0.5;
      const v1 = 1 - Math.floor(i / 2) * 0.125;
      const v0 = v1 - 0.125;
      const uv = f.attributes.uv as THREE.BufferAttribute;
      for (let k = 0; k < uv.count; k += 1) {
        uv.setXY(k, u0 + uv.getX(k) * 0.5, v0 + uv.getY(k) * 0.125);
      }
      f.translate(0, 0, 0.026);
      const b = new THREE.BoxGeometry(SIGN_W + 0.08, SIGN_H + 0.08, 0.05);
      for (const g of [f, b]) {
        g.rotateY(s.rotY);
        g.translate(s.pos[0], SIGN_Y, s.pos[2]);
      }
      fronts.push(f);
      backs.push(b);
    });
    const front = mergeGeometries(fronts)!;
    const back = mergeGeometries(backs)!;
    fronts.forEach((g) => g.dispose());
    backs.forEach((g) => g.dispose());
    return { front, back };
  }, []);
  useEffect(
    () => () => {
      front.dispose();
      back.dispose();
    },
    [front, back]
  );
  const posts = useMemo(() => {
    const out: Array<{ p: [number, number, number] }> = [];
    ZONE_SIGNS.forEach((s) => {
      for (const side of [-1, 1]) {
        const dx = Math.cos(s.rotY) * side * (SIGN_W / 2 - 0.25);
        const dz = -Math.sin(s.rotY) * side * (SIGN_W / 2 - 0.25);
        out.push({ p: [s.pos[0] + dx, (SIGN_Y + 0.25) / 2, s.pos[2] + dz] });
      }
    });
    return out;
  }, []);
  const postRef = useRef<THREE.InstancedMesh>(null);
  useInstances(postRef, posts);
  return (
    <group name="zone_signs">
      <mesh geometry={front} raycast={noRaycast}>
        <meshStandardMaterial map={atlas} roughness={0.7} metalness={0.05} />
      </mesh>
      <mesh geometry={back} castShadow={!lowTier} raycast={noRaycast}>
        <meshStandardMaterial color="#4a5058" roughness={0.6} metalness={0.6} />
      </mesh>
      <instancedMesh ref={postRef} args={[undefined, undefined, posts.length]} castShadow={!lowTier} raycast={noRaycast}>
        <cylinderGeometry args={[0.045, 0.045, SIGN_Y + 0.25, 8]} />
        <meshStandardMaterial color="#5b6168" roughness={0.5} metalness={0.7} />
      </instancedMesh>
    </group>
  );
}

/* ------------------------------------------------------------------ */
/* 11. Fire quarantine dressing                                        */
/* ------------------------------------------------------------------ */

function FireQuarantine() {
  const cx = (FIRE_QUARANTINE.minX + FIRE_QUARANTINE.maxX) / 2;
  return (
    <group name="fire_quarantine">
      {/* extinguisher cabinet on a post */}
      <mesh position={[FIRE_QUARANTINE.maxX + 0.5, 0.75, FIRE_QUARANTINE.maxZ - 0.3]} castShadow raycast={noRaycast}>
        <boxGeometry args={[0.36, 0.8, 0.26]} />
        <meshStandardMaterial color="#c0262d" roughness={0.45} metalness={0.3} />
      </mesh>
      {/* sand bunker */}
      <mesh position={[cx - 1.4, 0.3, FIRE_QUARANTINE.minZ + 0.9]} castShadow receiveShadow raycast={noRaycast}>
        <boxGeometry args={[1.6, 0.6, 1.1]} />
        <meshStandardMaterial color="#8c2a22" roughness={0.6} metalness={0.4} />
      </mesh>
    </group>
  );
}

/* ------------------------------------------------------------------ */

export function YardZones() {
  const tier = useGfxTier();
  const lowTier = tier === 'low';
  return (
    <group name="yard_zones">
      <ZoneGround />
      <Weighbridge />
      <NonFerrousShed lowTier={lowTier} />
      <FerrousStockpiles lowTier={lowTier} />
      <RollOffContainers lowTier={lowTier} />
      <ElvStorage lowTier={lowTier} />
      <BatteryCage />
      <DieselTank />
      <Barriers lowTier={lowTier} />
      <ZoneSignBoards lowTier={lowTier} />
      <FireQuarantine />
    </group>
  );
}
