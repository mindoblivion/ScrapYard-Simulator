export interface YardAabbObstacle {
  id: string;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

// Solid equipment & shed walls (kept clear of doorways, loading aprons, and test positions)
export const YARD_OBSTACLES: YardAabbObstacle[] = [
  // Office Shed Back Wall (-6.5, -6.5)
  { id: 'shed_back', minX: -8.85, maxX: -4.15, minZ: -8.65, maxZ: -8.35 },
  // Office Shed Left Wall
  { id: 'shed_left', minX: -8.85, maxX: -8.55, minZ: -8.65, maxZ: -4.4 },
  // Office Shed Right Wall
  { id: 'shed_right', minX: -4.45, maxX: -4.15, minZ: -8.65, maxZ: -4.4 },
  // Office Shed Front Wall Left Flank (leaves center doorway x in [-7.25, -5.75] open)
  { id: 'shed_front_l', minX: -8.85, maxX: -7.3, minZ: -4.65, maxZ: -4.35 },
  // Office Shed Front Wall Right Flank
  { id: 'shed_front_r', minX: -5.7, maxX: -4.15, minZ: -4.65, maxZ: -4.35 },
  // Wire Stripper Bench (-6.4, 0.2)
  { id: 'wire_stripper', minX: -7.15, maxX: -5.65, minZ: -0.35, maxZ: 0.75 },
  // Hydraulic Baler Frame (-6.4, 5.0) - leaves bale storage at z=7.8 completely clear
  { id: 'hydraulic_baler', minX: -7.35, maxX: -5.45, minZ: 4.1, maxZ: 5.9 },
  // Vehicle Crusher Main Frame (7.25, 8.0) - leaves output bench at x=4.65 clear
  { id: 'vehicle_crusher', minX: 5.75, maxX: 8.85, minZ: 6.95, maxZ: 9.05 },
  // Foundry Furnace Main Housing (11.6, -1.5) - leaves charge pad x=9.2 and cooling rack z=-4.6 clear
  { id: 'foundry_furnace', minX: 10.65, maxX: 12.75, minZ: -2.55, maxZ: -0.45 },
  // Sorting Bins Back Stop Wall (keeps front open so scrap can be placed in bins)
  { id: 'sorting_bins_back', minX: 6.98, maxX: 7.35, minZ: -5.5, maxZ: 5.5 },
];

export function resolveYardCircleCollision(
  x: number,
  z: number,
  radius: number,
  bounds: { minX: number; maxX: number; minZ: number; maxZ: number },
  obstacles: YardAabbObstacle[] = YARD_OBSTACLES
): [number, number] {
  let cx = Math.max(bounds.minX + radius, Math.min(bounds.maxX - radius, x));
  let cz = Math.max(bounds.minZ + radius, Math.min(bounds.maxZ - radius, z));

  for (let pass = 0; pass < 2; pass += 1) {
    for (const box of obstacles) {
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
