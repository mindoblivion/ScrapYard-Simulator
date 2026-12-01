import type * as THREE from 'three';

/** World-space bounding radius below which a low-tier mesh casts no shadow. */
export const SHADOW_PRUNE_RADIUS = 0.4;

/**
 * True when a mesh is small enough that its shadow is not worth a shadow-pass
 * draw call on the low graphics tier. Uses the geometry bounding sphere scaled
 * by the mesh's largest world-scale axis. Instanced meshes are never pruned
 * (one draw covers many objects), and neither is anything under a group
 * tagged `userData.keepShadows` (moving actors built from many small boxes:
 * player avatar, customer, forklift), whose shadow reads as one shape.
 */
export function shouldPruneShadowCaster(
  mesh: THREE.Mesh,
  sphere: THREE.Sphere,
  scale: THREE.Vector3,
  radiusM: number = SHADOW_PRUNE_RADIUS
): boolean {
  if ((mesh as THREE.InstancedMesh).isInstancedMesh) return false;
  let node: THREE.Object3D | null = mesh;
  for (let depth = 0; node && depth < 16; depth += 1) {
    if (node.userData?.keepShadows) return false;
    node = node.parent;
  }
  const geom = mesh.geometry;
  if (!geom) return false;
  if (!geom.boundingSphere) geom.computeBoundingSphere();
  if (!geom.boundingSphere) return false;
  sphere.copy(geom.boundingSphere);
  mesh.getWorldScale(scale);
  const s = Math.max(Math.abs(scale.x), Math.abs(scale.y), Math.abs(scale.z));
  return sphere.radius * s < radiusM;
}
