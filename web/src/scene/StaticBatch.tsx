import { useEffect, useRef, type ReactNode } from 'react';
import { useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { SHADOW_PRUNE_RADIUS, shouldPruneShadowCaster } from './shadowPrune';

/**
 * Draw-call batching for static decor (pallets, barrels, fence posts, trees…).
 *
 * After its children mount, every plain mesh under the group is merged into a
 * few big meshes: one per (material look × shadow flags × 16 m map cell). The
 * merged meshes reuse the first original material of each look, so pixels are
 * the same; only the number of draw calls drops. The 16 m cells keep frustum
 * culling useful.
 *
 * The originals stay in the scene with `visible = false`. three.js raycasting
 * ignores `visible`, so crosshair picking, drop surfaces and anything that
 * reads the meshes behave exactly as before; the merged copies never raycast.
 *
 * Skipped (left drawing on their own): instanced / skinned meshes, multi-
 * material meshes, transparent or custom-shader materials, morph targets, and
 * anything under a node tagged `userData.interact` or `userData.noBatch`.
 *
 * The batch rebuilds when the set of meshes under the group changes (checked
 * every 2 s, a cheap uuid walk) or when `rebuildKey` changes.
 */
const CELL = 16;

function materialKey(m: THREE.Material): string | null {
  if ((m as THREE.ShaderMaterial).isShaderMaterial) return null;
  if (m.transparent || m.alphaTest > 0) return null;
  if (m.onBeforeCompile !== THREE.Material.prototype.onBeforeCompile) return null;
  const a = m as THREE.MeshStandardMaterial & THREE.MeshPhysicalMaterial;
  const parts: unknown[] = [m.type, m.side, m.depthWrite, m.depthTest, m.vertexColors, m.polygonOffset, m.toneMapped];
  // Base colour is NOT part of the key: it is baked into vertex colours so
  // props that differ only in tint (tree tones, paint colours) share a draw.
  for (const k of [
    'emissive',
    'specular',
    'sheenColor',
  ] as const) {
    const c = (a as unknown as Record<string, THREE.Color | undefined>)[k];
    parts.push(c ? c.getHexString() : '-');
  }
  for (const k of [
    'roughness',
    'metalness',
    'emissiveIntensity',
    'envMapIntensity',
    'aoMapIntensity',
    'normalScale',
    'bumpScale',
    'flatShading',
    'wireframe',
    'clearcoat',
    'clearcoatRoughness',
    'opacity',
    'fog',
  ] as const) {
    const v = (a as unknown as Record<string, unknown>)[k];
    parts.push(v instanceof THREE.Vector2 ? `${v.x},${v.y}` : v);
  }
  for (const k of [
    'map',
    'normalMap',
    'roughnessMap',
    'metalnessMap',
    'aoMap',
    'emissiveMap',
    'bumpMap',
    'alphaMap',
    'envMap',
    'lightMap',
    'displacementMap',
  ] as const) {
    const t = (a as unknown as Record<string, THREE.Texture | null | undefined>)[k];
    parts.push(t ? t.uuid : '-');
  }
  return parts.join('|');
}

function blocked(o: THREE.Object3D, root: THREE.Object3D): boolean {
  let n: THREE.Object3D | null = o;
  while (n && n !== root) {
    if (n.userData?.interact || n.userData?.noBatch) return true;
    n = n.parent;
  }
  return false;
}

interface Part {
  geo: THREE.BufferGeometry;
  matrix: THREE.Matrix4;
  mesh: THREE.Mesh;
  /** Material base colour (linear) baked into the vertex colours. */
  tint: THREE.Color;
  /** Multiply by the geometry's own colour attribute (material had vertexColors on). */
  useAttr: boolean;
}
interface Bucket {
  material: THREE.Material;
  castShadow: boolean;
  receiveShadow: boolean;
  parts: Part[];
}

/** Merge geometry parts (already in group space) into one indexed position/normal/uv(/color) geometry. */
function mergeParts(parts: Part[]): THREE.BufferGeometry {
  let vCount = 0;
  let iCount = 0;
  for (const p of parts) {
    const n = p.geo.attributes.position.count;
    vCount += n;
    iCount += p.geo.index ? p.geo.index.count : n;
  }
  const pos = new Float32Array(vCount * 3);
  const nor = new Float32Array(vCount * 3);
  const uv = new Float32Array(vCount * 2);
  const col = new Float32Array(vCount * 3);
  const idx = vCount > 65535 ? new Uint32Array(iCount) : new Uint16Array(iCount);
  const v = new THREE.Vector3();
  const nm = new THREE.Matrix3();
  let vo = 0;
  let io = 0;
  for (const p of parts) {
    const g = p.geo;
    const P = g.attributes.position as THREE.BufferAttribute;
    const N = g.attributes.normal as THREE.BufferAttribute | undefined;
    const U = g.attributes.uv as THREE.BufferAttribute | undefined;
    const C = g.attributes.color as THREE.BufferAttribute | undefined;
    nm.getNormalMatrix(p.matrix);
    const flip = p.matrix.determinant() < 0;
    const n = P.count;
    for (let i = 0; i < n; i += 1) {
      v.fromBufferAttribute(P, i).applyMatrix4(p.matrix);
      pos[(vo + i) * 3] = v.x;
      pos[(vo + i) * 3 + 1] = v.y;
      pos[(vo + i) * 3 + 2] = v.z;
      if (N) {
        v.fromBufferAttribute(N, i).applyMatrix3(nm).normalize();
        nor[(vo + i) * 3] = v.x;
        nor[(vo + i) * 3 + 1] = v.y;
        nor[(vo + i) * 3 + 2] = v.z;
      }
      if (U) {
        uv[(vo + i) * 2] = U.getX(i);
        uv[(vo + i) * 2 + 1] = U.getY(i);
      }
      const useC = p.useAttr && C;
      col[(vo + i) * 3] = p.tint.r * (useC ? C.getX(i) : 1);
      col[(vo + i) * 3 + 1] = p.tint.g * (useC ? C.getY(i) : 1);
      col[(vo + i) * 3 + 2] = p.tint.b * (useC ? C.getZ(i) : 1);
    }
    if (g.index) {
      const I = g.index;
      for (let k = 0; k < I.count; k += 3) {
        const a = I.getX(k) + vo;
        const b = I.getX(k + 1) + vo;
        const c = I.getX(k + 2) + vo;
        idx[io++] = a;
        idx[io++] = flip ? c : b;
        idx[io++] = flip ? b : c;
      }
    } else {
      for (let k = 0; k < n; k += 3) {
        idx[io++] = vo + k;
        idx[io++] = vo + (flip ? k + 2 : k + 1);
        idx[io++] = vo + (flip ? k + 1 : k + 2);
      }
    }
    vo += n;
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  out.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  out.setAttribute('color', new THREE.BufferAttribute(col, 3));
  out.setIndex(new THREE.BufferAttribute(idx, 1));
  out.computeBoundingSphere();
  out.computeBoundingBox();
  return out;
}

const noRaycast = () => undefined;

/** Pure batching pass over `root` (exported for tests). Returns the merged meshes and the hidden originals. */
export function buildStaticBatch(
  root: THREE.Object3D,
  opts: { pruneSmallShadows: boolean }
): { merged: THREE.Mesh[]; hidden: THREE.Mesh[] } {
  root.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(root.matrixWorld).invert();
  const buckets = new Map<string, Bucket>();
  const sphere = new THREE.Sphere();
  const scale = new THREE.Vector3();
  const center = new THREE.Vector3();
  root.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh || m.userData.__batched) return;
    if ((m as THREE.InstancedMesh).isInstancedMesh || (m as THREE.SkinnedMesh).isSkinnedMesh) return;
    if (!m.visible || Array.isArray(m.material) || !m.material) return;
    const g = m.geometry;
    if (!g || !g.attributes.position || Object.keys(g.morphAttributes).length) return;
    if ((g.attributes.position as THREE.BufferAttribute).itemSize !== 3) return;
    // An ancestor that is hidden means the mesh is not drawn now; leave it alone.
    let a: THREE.Object3D | null = m.parent;
    while (a && a !== root) {
      if (!a.visible) return;
      a = a.parent;
    }
    if (blocked(m, root)) return;
    const mk = materialKey(m.material);
    if (!mk) return;
    const useAttr = Boolean(m.material.vertexColors && g.attributes.color && g.attributes.color.itemSize >= 3);
    if (m.material.vertexColors && !useAttr) return;
    const base = (m.material as THREE.MeshStandardMaterial).color;
    if (!base) return;
    const cast = m.castShadow && !(opts.pruneSmallShadows && shouldPruneShadowCaster(m, sphere, scale, SHADOW_PRUNE_RADIUS));
    if (!g.boundingSphere) g.computeBoundingSphere();
    center.copy(g.boundingSphere!.center).applyMatrix4(m.matrixWorld);
    const cell = `${Math.floor(center.x / CELL)},${Math.floor(center.z / CELL)}`;
    const key = `${mk}#${cast ? 1 : 0}${m.receiveShadow ? 1 : 0}@${cell}`;
    let b = buckets.get(key);
    if (!b) {
      b = { material: m.material, castShadow: cast, receiveShadow: m.receiveShadow, parts: [] };
      buckets.set(key, b);
    }
    b.parts.push({ geo: g, matrix: new THREE.Matrix4().multiplyMatrices(inv, m.matrixWorld), mesh: m, tint: base.clone(), useAttr });
  });
  const merged: THREE.Mesh[] = [];
  const keep: THREE.Mesh[] = [];
  for (const b of buckets.values()) {
    if (b.parts.length < 2) continue; // nothing to gain; leave the original drawing
    const mat = b.material.clone() as THREE.MeshStandardMaterial;
    mat.color.setRGB(1, 1, 1);
    mat.vertexColors = true;
    const mesh = new THREE.Mesh(mergeParts(b.parts), mat);
    mesh.castShadow = b.castShadow;
    mesh.receiveShadow = b.receiveShadow;
    mesh.raycast = noRaycast;
    mesh.matrixAutoUpdate = false;
    mesh.userData.__batched = true;
    mesh.name = 'static_batch';
    merged.push(mesh);
    for (const p of b.parts) keep.push(p.mesh);
  }
  return { merged, hidden: keep };
}

export function StaticBatch({
  children,
  enabled = true,
  rebuildKey,
  name,
}: {
  children: ReactNode;
  enabled?: boolean;
  rebuildKey?: string | number;
  name?: string;
}) {
  const ref = useRef<THREE.Group>(null);
  const invalidate = useThree((s) => s.invalidate);
  useEffect(() => {
    const root = ref.current;
    if (!root || !enabled) return undefined;
    let merged: THREE.Mesh[] = [];
    let hidden: THREE.Mesh[] = [];
    let signature = '';
    const sig = () => {
      const ids: string[] = [];
      root.traverse((o) => {
        if ((o as THREE.Mesh).isMesh && !o.userData.__batched) ids.push(o.uuid);
      });
      return ids.join(',');
    };
    const undo = () => {
      for (const m of merged) {
        root.remove(m);
        m.geometry.dispose();
        (m.material as THREE.Material).dispose();
      }
      for (const h of hidden) h.visible = true;
      merged = [];
      hidden = [];
    };
    const build = () => {
      undo();
      signature = sig();
      const prune = rebuildKey === 'low' || (typeof rebuildKey === 'string' && rebuildKey.startsWith('low'));
      const r = buildStaticBatch(root, { pruneSmallShadows: prune });
      merged = r.merged;
      hidden = r.hidden;
      for (const h of hidden) h.visible = false;
      for (const m of merged) {
        root.add(m);
        m.updateMatrix();
        m.updateMatrixWorld(true);
      }
      invalidate();
    };
    // Two frames after mount so child meshes, materials and textures exist.
    let raf = requestAnimationFrame(() => {
      raf = requestAnimationFrame(build);
    });
    const id = window.setInterval(() => {
      if (sig() !== signature) build();
    }, 2000);
    return () => {
      cancelAnimationFrame(raf);
      window.clearInterval(id);
      undo();
    };
  }, [enabled, rebuildKey, invalidate]);
  return (
    <group ref={ref} name={name}>
      {children}
    </group>
  );
}
