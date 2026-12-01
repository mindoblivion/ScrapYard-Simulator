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
