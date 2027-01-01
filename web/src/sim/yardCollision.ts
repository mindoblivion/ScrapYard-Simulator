import { YARD_OBSTACLES, yardObstaclesForStore, type YardAabbObstacle } from './yardLayout';

// Solid equipment, shed walls, stockpiles, containers, barriers and bollards are
// all generated from the zoned yard layout (sim/yardLayout.ts) so collision
// always matches what is rendered.
export { YARD_OBSTACLES };
export type { YardAabbObstacle };

export function resolveYardCircleCollision(
  x: number,
  z: number,
  radius: number,
  bounds: { minX: number; maxX: number; minZ: number; maxZ: number },
  obstacles?: YardAabbObstacle[]
): [number, number] {
  const activeObstacles = obstacles ?? yardObstaclesForStore();
  let cx = Math.max(bounds.minX + radius, Math.min(bounds.maxX - radius, x));
  let cz = Math.max(bounds.minZ + radius, Math.min(bounds.maxZ - radius, z));

  for (let pass = 0; pass < 2; pass += 1) {
    for (const box of activeObstacles) {
      const closestX = Math.max(box.minX, Math.min(cx, box.maxX));
      const closestZ = Math.max(box.minZ, Math.min(cz, box.maxZ));
      const dx = cx - closestX;
      const dz = cz - closestZ;
      const distSq = dx * dx + dz * dz;

      if (distSq < radius * radius) {
        if (distSq > 0.00001) {
          const dist = Math.sqrt(distSq);
          const overlap = radius - dist;
          cx += (dx / dist) * overlap;
          cz += (dz / dist) * overlap;
        } else {
          // Inside AABB center fallback: push out along shallowest axis
          const penLeft = Math.abs(cx - box.minX);
          const penRight = Math.abs(box.maxX - cx);
          const penTop = Math.abs(cz - box.minZ);
          const penBottom = Math.abs(box.maxZ - cz);
          const minPen = Math.min(penLeft, penRight, penTop, penBottom);
          if (minPen === penLeft) cx = box.minX - radius;
          else if (minPen === penRight) cx = box.maxX + radius;
          else if (minPen === penTop) cz = box.minZ - radius;
          else cz = box.maxZ + radius;
        }
      }
    }
    cx = Math.max(bounds.minX + radius, Math.min(bounds.maxX - radius, cx));
    cz = Math.max(bounds.minZ + radius, Math.min(bounds.maxZ - radius, cz));
  }

  return [cx, cz];
}
