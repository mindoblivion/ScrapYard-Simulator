/**
 * Loads the human kit GLBs (one per body type) once and builds characters
 * from them: clone the rig, keep only the parts of an appearance (low-tier
 * LODs when asked), share one skeleton, merge the parts into ONE skinned mesh
 * with one palette material (one draw call per character), and attach the
 * name patch to the chest bone.
 */
import * as THREE from 'three';
import { GLTFLoader, type GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import * as SkeletonUtils from 'three/examples/jsm/utils/SkeletonUtils.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { BodyType, CharacterAppearance } from '../../sim/characterAppearance';
import { PALETTE_SIZE, buildPaletteBytes, namePatchPlacement, partNamesFor } from './palette';

const cache = new Map<BodyType, Promise<GLTF>>();

export function humanKitUrl(body: BodyType): string {
  const base = (import.meta as ImportMeta & { env?: { BASE_URL?: string } }).env?.BASE_URL ?? './';
  return `${base}models/humans/human_${body}.glb`;
}

export function loadHumanKit(body: BodyType): Promise<GLTF> {
  let p = cache.get(body);
  if (!p) {
    const loader = new GLTFLoader();
    loader.setMeshoptDecoder(MeshoptDecoder);
    p = loader.loadAsync(humanKitUrl(body));
    p.catch(() => cache.delete(body));
    cache.set(body, p);
  }
  return p;
}

/** Start both downloads early (e.g. when the yard mounts). */
export function preloadHumanKits(): void {
  void loadHumanKit('male').catch(() => undefined);
  void loadHumanKit('female').catch(() => undefined);
}

export function createPaletteTexture(a: CharacterAppearance): THREE.DataTexture {
  const tex = new THREE.DataTexture(buildPaletteBytes(a), PALETTE_SIZE, 1, THREE.RGBAFormat);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  return tex;
}

export function updatePaletteTexture(tex: THREE.DataTexture, a: CharacterAppearance): void {
  (tex.image.data as Uint8Array).set(buildPaletteBytes(a));
  tex.needsUpdate = true;
}

const GRIME_NOISE = /* glsl */ `
varying vec3 vGrimePos;
uniform float uGrime;
float gHash(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float gNoise(vec3 x) {
  vec3 i = floor(x); vec3 f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(gHash(i), gHash(i + vec3(1,0,0)), f.x), mix(gHash(i + vec3(0,1,0)), gHash(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(gHash(i + vec3(0,0,1)), gHash(i + vec3(1,0,1)), f.x), mix(gHash(i + vec3(0,1,1)), gHash(i + vec3(1,1,1)), f.x), f.y), f.z);
}
`;

export interface GrimeUniforms {
  uGrime: { value: number };
  uGrimeMin: { value: number };
  uGrimeInvH: { value: number };
}

/**
 * The palette material. Grime (0..3) darkens and browns cloth in noisy
 * patches, more towards the boots; how much each slot takes comes from the
 * palette texel's alpha (cloth 1, skin 0.35, eyes 0).
 */
export function createHumanMaterial(tex: THREE.Texture, grime: number): {
  material: THREE.MeshStandardMaterial;
  uniforms: GrimeUniforms;
} {
  const uniforms: GrimeUniforms = {
    uGrime: { value: grime },
    uGrimeMin: { value: 0 },
    uGrimeInvH: { value: 1 },
  };
  const material = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.85, metalness: 0 });
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vGrimePos;\nuniform float uGrimeMin;\nuniform float uGrimeInvH;')
      .replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nvGrimePos = vec3(position.x * uGrimeInvH, (position.y - uGrimeMin) * uGrimeInvH, position.z * uGrimeInvH);'
      );
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\n' + GRIME_NOISE)
      .replace(
        '#include <map_fragment>',
        `#include <map_fragment>
        float gw = diffuseColor.a;
        diffuseColor.a = 1.0;
        if (uGrime > 0.0) {
          float n = gNoise(vGrimePos * 14.0) * 0.6 + gNoise(vGrimePos * 37.0) * 0.4;
          float low = clamp(1.0 - vGrimePos.y * 1.9, 0.0, 1.0);
          float m = smoothstep(0.78 - 0.13 * uGrime, 0.98, n + low * 0.45) * gw;
          diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.42, 0.34, 0.26), clamp(m * (0.35 + 0.22 * uGrime), 0.0, 1.0));
          diffuseColor.rgb *= mix(vec3(1.0), vec3(0.86, 0.82, 0.76), gw * uGrime * 0.11);
        }`
      );
  };
  material.customProgramCacheKey = () => 'human-palette-grime';
  return { material, uniforms };
}

function drawNamePatch(text: string): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = 160;
  c.height = 64;
  const g = c.getContext('2d');
  if (!g) return null;
  g.fillStyle = '#eeeae0';
  g.beginPath();
  g.roundRect(2, 2, 156, 60, 26);
  g.fill();
  g.lineWidth = 5;
  g.strokeStyle = '#1f3a66';
  g.stroke();
  g.fillStyle = '#1f3a66';
  g.font = 'bold 30px "Arial Narrow", Arial, sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  const t = text.trim();
  g.fillText(t, 80, 34, 140);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 2;
  return tex;
}

export interface BuiltHuman {
  root: THREE.Object3D;
  mesh: THREE.SkinnedMesh | null;
  meshes: THREE.SkinnedMesh[];
  bones: Map<string, THREE.Bone>;
  dispose: () => void;
}

/**
 * Build a character from a loaded kit. `material` is the caller's palette
 * material (shared by every part).
 */
/**
 * The kit's beards read oversized next to the head. Shrink them toward the
 * point where they meet the face (top of the beard, its back plane): shorter
 * (y), less forward bulk (z), slightly narrower (x). The jaw-line edge stays
 * on the skin, so nothing floats.
 */
export const BEARD_SCALE = { x: 0.94, y: 0.84, z: 0.86 } as const;
export function shrinkBeard(g: THREE.BufferGeometry): void {
  g.computeBoundingBox();
  const bb = g.boundingBox;
  if (!bb) return;
  const pos = g.attributes.position as THREE.BufferAttribute;
  const cx = (bb.min.x + bb.max.x) / 2;
  const ay = bb.max.y;
  // the face side of the beard: the half of the box nearer the head (smaller |z| from the head origin)
  const az = Math.abs(bb.min.z) < Math.abs(bb.max.z) ? bb.min.z : bb.max.z;
  for (let i = 0; i < pos.count; i += 1) {
    pos.setXYZ(
      i,
      cx + (pos.getX(i) - cx) * BEARD_SCALE.x,
      ay + (pos.getY(i) - ay) * BEARD_SCALE.y,
      az + (pos.getZ(i) - az) * BEARD_SCALE.z
    );
  }
  pos.needsUpdate = true;
  g.computeBoundingBox();
}

export function buildHuman(
  gltf: GLTF,
  a: CharacterAppearance,
  lowTier: boolean,
  material: THREE.Material,
  grimeUniforms?: GrimeUniforms
): BuiltHuman {
  const root = SkeletonUtils.clone(gltf.scene);
  const want = new Set(partNamesFor(a));
  const kept: THREE.SkinnedMesh[] = [];
  const drop: THREE.Object3D[] = [];
  const byName = new Map<string, THREE.SkinnedMesh>();
  root.traverse((o) => {
    if ((o as THREE.SkinnedMesh).isSkinnedMesh) byName.set(o.name, o as THREE.SkinnedMesh);
  });
  for (const [name, m] of byName) {
    const baseName = name.replace(/_lod1$/, '');
    const isLod = baseName !== name;
    let keep = false;
    if (want.has(baseName)) {
      const hasLod = byName.has(`${baseName}_lod1`);
      keep = lowTier && hasLod ? isLod : !isLod;
    }
    if (keep) kept.push(m);
    else drop.push(m);
  }
  for (const o of drop) o.removeFromParent();

  const bones = new Map<string, THREE.Bone>();
  root.traverse((o) => {
    if ((o as THREE.Bone).isBone) bones.set(o.name, o as THREE.Bone);
  });

  // one skeleton for every part (same skin in the GLB)
  const skeleton = kept[0]?.skeleton;
  let merged: THREE.SkinnedMesh | null = null;
  if (skeleton && kept.length > 1) {
    const sameRig = kept.every(
      (m) => m.skeleton.bones.length === skeleton.bones.length && m.skeleton.bones.every((b, i) => b.name === skeleton.bones[i].name)
    );
    if (sameRig) {
      const geos = kept.map((m) => {
        const g = m.geometry.clone();
        // bring each part into the first part's bind space (all identity in practice)
        if (!m.bindMatrix.equals(kept[0].bindMatrix)) {
          g.applyMatrix4(kept[0].bindMatrixInverse.clone().multiply(m.bindMatrix));
        }
        for (const key of Object.keys(g.attributes)) {
          if (!['position', 'normal', 'uv', 'skinIndex', 'skinWeight'].includes(key)) g.deleteAttribute(key);
        }
        if (m.name.startsWith('Facial_')) shrinkBeard(g);
        return g;
      });
      const mergedGeo = mergeGeometries(geos, false);
      geos.forEach((g) => g.dispose());
      if (mergedGeo) {
        merged = new THREE.SkinnedMesh(mergedGeo, material);
        merged.name = 'human_merged';
        kept[0].parent?.add(merged);
        merged.position.copy(kept[0].position);
        merged.quaternion.copy(kept[0].quaternion);
        merged.scale.copy(kept[0].scale);
        merged.bind(skeleton, kept[0].bindMatrix);
        for (const m of kept) m.removeFromParent();
      }
    }
  }
  const meshes = merged ? [merged] : kept;
  let minY = Infinity;
  let maxY = -Infinity;
  for (const m of meshes) {
    m.material = material;
    if (!merged && skeleton && m.skeleton !== skeleton) m.bind(skeleton, m.bindMatrix);
    m.castShadow = true;
    m.receiveShadow = true;
    // Fixed sphere covering every pose (incl. Sit offset and raised arms) so the
    // skinned mesh is culled from the camera and shadow passes without per-frame skinning on CPU.
    m.raycast = () => undefined; // hitboxes stay the invisible boxes
    m.geometry.computeBoundingBox();
    const bb = m.geometry.boundingBox;
    if (bb && m instanceof THREE.SkinnedMesh) {
      // bind-pose box in the mesh's own space, radius = full diagonal so any clip stays inside
      const size = bb.getSize(new THREE.Vector3());
      m.boundingSphere = new THREE.Sphere(bb.getCenter(new THREE.Vector3()), size.length());
      m.frustumCulled = true;
    } else {
      m.frustumCulled = false;
    }
    if (bb) {
      minY = Math.min(minY, bb.min.y);
      maxY = Math.max(maxY, bb.max.y);
    }
  }
  if (grimeUniforms && Number.isFinite(minY) && maxY > minY) {
    grimeUniforms.uGrimeMin.value = minY;
    grimeUniforms.uGrimeInvH.value = 1 / (maxY - minY);
  }

  // name patch on the chest bone
  const disposables: { dispose: () => void }[] = [];
  if (a.namePatch) {
    const chest = bones.get('Chest');
    const tex = drawNamePatch(a.nameText);
    if (chest && tex) {
      root.updateMatrixWorld(true);
      const place = namePatchPlacement(a);
      const geo = new THREE.PlaneGeometry(0.085, 0.034);
      const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.9, polygonOffset: true, polygonOffsetFactor: -2 });
      const patch = new THREE.Mesh(geo, mat);
      patch.name = 'name_patch';
      patch.raycast = () => undefined;
      const world = new THREE.Matrix4().compose(
        new THREE.Vector3(...place.position),
        new THREE.Quaternion().setFromEuler(new THREE.Euler(place.tilt, 0, 0)),
        new THREE.Vector3(1, 1, 1)
      );
      const local = chest.matrixWorld.clone().invert().multiply(world);
      local.decompose(patch.position, patch.quaternion, patch.scale);
      chest.add(patch);
      disposables.push(geo, mat, tex);
    }
  }

  return {
    root,
    mesh: merged,
    meshes,
    bones,
    dispose: () => {
      if (merged) merged.geometry.dispose();
      disposables.forEach((d) => d.dispose());
    },
  };
}
