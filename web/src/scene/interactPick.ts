import type * as THREE from 'three';

/**
 * Finds the interaction tag for a raycast hit.
 *
 * Interaction tags (`userData.interact`) are often placed on a parent `<group>`
 * that wraps several meshes (e.g. the forklift operator seat: cushion +
 * backrest meshes inside a tagged group). The raycaster only ever returns the
 * leaf mesh, so checking `hit.object.userData` alone missed those targets and
 * pressing E on the seat did nothing. Walk up the parent chain (bounded, and
 * stopping at the scene root) and return the nearest tag.
 */
export function findInteractTag<T = unknown>(
  object: THREE.Object3D | null | undefined,
  maxDepth = 8
): T | null {
  let node: THREE.Object3D | null | undefined = object;
  for (let depth = 0; node && depth <= maxDepth; depth += 1) {
    if ((node as THREE.Scene).isScene) return null;
    const tag = (node.userData as { interact?: T } | undefined)?.interact;
    if (tag) return tag;
    node = node.parent;
  }
  return null;
}

/** Disable Three.js Raycaster traversal for purely decorative meshes. */
export const noRaycast = () => null;

/** Zero-allocation shallow equality check for InteractTarget objects. */
export function isSameInteractTarget(
  a: { kind: string; [key: string]: unknown } | null | undefined,
  b: { kind: string; [key: string]: unknown } | null | undefined
): boolean {
  if (a === b) return true;
  if (!a || !b) return false;
  if (a.kind !== b.kind) return false;
  const aKeys = Object.keys(a);
  const bKeys = Object.keys(b);
  if (aKeys.length !== bKeys.length) return false;
  for (let i = 0; i < aKeys.length; i += 1) {
    const k = aKeys[i];
    if (a[k] !== b[k]) return false;
  }
  return true;
}

