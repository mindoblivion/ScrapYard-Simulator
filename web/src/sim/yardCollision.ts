export interface YardAabbObstacle {
  id: string;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

// Solid equipment & shed walls for the expanded yard.
// Positions mirror the sim zone constants: shed (-12,15), stripper (-24,-4),
// baler (-21,-10), crusher (22,5), foundry furnace (22,-13), parts rack (2.6,-14).
export const YARD_OBSTACLES: YardAabbObstacle[] = [
  // Yard Office Shed at (-12, 15) - back/left/right walls + front flanks around doorway
  { id: 'shed_back', minX: -14.4, maxX: -9.6, minZ: 12.75, maxZ: 13.05 },
  { id: 'shed_left', minX: -14.45, maxX: -14.15, minZ: 12.75, maxZ: 17.25 },
  { id: 'shed_right', minX: -9.85, maxX: -9.55, minZ: 12.75, maxZ: 17.25 },
  { id: 'shed_front_l', minX: -14.35, maxX: -12.7, minZ: 16.92, maxZ: 17.12 },
  { id: 'shed_front_r', minX: -11.3, maxX: -9.65, minZ: 16.92, maxZ: 17.12 },
  // Wire Stripper Bench (-24, -4) - rotated 90deg => 2.0 deep in X, 2.8 wide in Z
  { id: 'wire_stripper', minX: -25.15, maxX: -22.85, minZ: -5.55, maxZ: -2.45 },
  // Hydraulic Baler Frame (-21, -10) - leaves bale storage at z=-6.4 clear
  { id: 'hydraulic_baler', minX: -22.15, maxX: -19.85, minZ: -11.5, maxZ: -8.5 },
  // Vehicle Crusher Main Frame (22, 5) - leaves output bench at x=18.5 clear
  { id: 'vehicle_crusher', minX: 20.35, maxX: 23.65, minZ: 2.55, maxZ: 7.45 },
  // Foundry Furnace Main Housing (22, -13) - leaves charge pad x=18.4 & cooling rack z=-8.6 clear
  { id: 'foundry_furnace', minX: 20.8, maxX: 23.2, minZ: -14.2, maxZ: -11.8 },
  // Two-tier Parts Rack (2.6, -14)
  { id: 'parts_rack', minX: 1.7, maxX: 3.5, minZ: -15.2, maxZ: -12.8 },
  // Fluid recovery caddy (2.6, -9.4)
  { id: 'fluid_station', minX: 1.9, maxX: 3.3, minZ: -9.9, maxZ: -8.9 },
  // Sorting Bins Back Stop Wall (open front toward -X so scrap can be placed in bins)
  { id: 'sorting_bins_back', minX: 17.35, maxX: 17.75, minZ: -7.75, maxZ: 7.75 },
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
