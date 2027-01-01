/**
 * ZONED YARD LAYOUT - single source of truth for every world position in the
 * yard: stations, interaction pads, spawn points, NPC / forklift paths, solid
 * collision, ground zoning, signage and static dressing.
 *
 * Layout follows a real metal-recycling site plan:
 *   - Front gate on the South fence with a one-way, two-lane entrance: inbound
 *     lane crosses a truck weighbridge, outbound lane leaves on the other side.
 *     A separate pedestrian gate lets walk-in customers reach the scale house
 *     without crossing vehicle traffic.
 *   - Scale house / office + platform scale + customer drop-off pad right
 *     inside the entrance, staff parking beside the office.
 *   - A clockwise asphalt traffic loop (6 m wide aisles) around a central
 *     sorting floor (sorting bins, forklift & equipment parking, diesel tank).
 *   - West: covered non-ferrous shed near the office (wire stripper, copper /
 *     brass / aluminium gaylords) and the hydraulic baler zone behind it.
 *   - North (back fence): ferrous stockpiles - heavy melt and light iron - in
 *     concrete push-wall bays, roll-off containers alongside.
 *   - East: end-of-life vehicle chain - intake pad, ELV storage row, sealed
 *     depollution / dismantling bay (fluids, battery cage, parts rack), shell
 *     staging, vehicle crusher with crushed hulk stack.
 *   - North-East: foundry hot zone, barriered off and far from the diesel tank.
 *   - North-West: fire quarantine area.
 *
 * Coordinates: +X = East, -Z = North (back fence), +Z = South (front gate).
 * Yard boundary is unchanged: X [-29.5, 29.5], Z [-21.5, 19.5].
 */
import { getHostStore, type HostStore } from './platformBridge';

export type Vec3 = [number, number, number];

export interface Rect {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export interface YardAabbObstacle extends Rect {
  id: string;
}

const rect = (minX: number, maxX: number, minZ: number, maxZ: number): Rect => ({
  minX,
  maxX,
  minZ,
  maxZ,
});

const around = (x: number, z: number, hx: number, hz: number): Rect =>
  rect(x - hx, x + hx, z - hz, z + hz);

/* ------------------------------------------------------------------ */
/* Boundary & gates                                                    */
/* ------------------------------------------------------------------ */

export const YARD_EXTENTS = { minX: -29.5, maxX: 29.5, minZ: -21.5, maxZ: 19.5 };

/** Vehicle gate on the South fence (two lanes, 11.6 m clear opening). */
export const VEHICLE_GATE = { centerX: 4, halfWidth: 5.8 };
/** Pedestrian gate beside the scale house for walk-in customers. */
export const PEDESTRIAN_GATE = { centerX: -5, halfWidth: 0.8 };

/** Inbound (east) and outbound (west) entrance lanes, centre X. */
export const INBOUND_LANE_X = 7;
export const OUTBOUND_LANE_X = 1;

/* ------------------------------------------------------------------ */
/* Zone 1 - Entrance, scale house / office, platform scale, drop-off   */
/* ------------------------------------------------------------------ */

/** Office / scale house shed. Rotated so its doorway faces East (toward the scale). */
export const OFFICE_CENTER: Vec3 = [-13, 0, 15.5];
export const OFFICE_ROT_Y = Math.PI / 2;

export const PLAYER_SPAWN: Vec3 = [-7.5, 0, 11.8];

export const SCALE_CENTER: Vec3 = [-7.9, 0.24, 15.4];
/** Scale control stand sits beside the deck (same offset as the original layout). */
export const SCALE_STAND_POS: Vec3 = [SCALE_CENTER[0] + 1.75, 0, SCALE_CENTER[2] + 0.3];
/** Where the forklift sets a carried load down on the scale deck. */
export const SCALE_FORK_DROP_POS: Vec3 = [SCALE_CENTER[0], 0.36, SCALE_CENTER[2] + 1.0];

/** Customer drop-off (receiving) pad, on the pedestrian walkway from the gate. */
export const RECEIVING_PAD_CENTER: Vec3 = [-4.05, 0, 12.1];
export const CUSTOMER_WAIT_POS: Vec3 = [
  RECEIVING_PAD_CENTER[0] - 0.95,
  0,
  RECEIVING_PAD_CENTER[2] + 0.5,
];
/** Customers appear outside the pedestrian gate and walk straight in. */
export const CUSTOMER_SPAWN_POS: Vec3 = [PEDESTRIAN_GATE.centerX, 0, 24];
export const GATE_BELL_POS: Vec3 = [-3.55, 0, 18.3];

/** Truck weighbridge on the inbound lane (visual deck). */
export const WEIGHBRIDGE = around(INBOUND_LANE_X, 14.7, 1.6, 3.9);

export const STAFF_PARKING = rect(-28.8, -17.2, 12.2, 19.2);

/* ------------------------------------------------------------------ */
/* Zone 2 - Central sorting floor & equipment parking                  */
/* ------------------------------------------------------------------ */

export const SORTING_BINS_X = 5.8;
export const SORTING_BIN_ZS = [-4.6, -2.0, 0.6, 3.2] as const;

export const FORKLIFT_PARK_POS: Vec3 = [-6, 0, -1.5];
export const FORKLIFT_PARK_BAY = around(-6, -1.6, 1.6, 2.9);
export const DIESEL_TANK_POS: Vec3 = [-6.4, 0, 3.2];

/* ------------------------------------------------------------------ */
/* Zone 3 - Non-ferrous shed (West, near the office)                   */
/* ------------------------------------------------------------------ */

export const NONFERROUS_SHED = rect(-28.5, -17.5, -3.5, 9.5);
export const WIRE_STRIPPER_POS: Vec3 = [-24, 0, 3];

/* ------------------------------------------------------------------ */
/* Zone 4 - Baler zone + ferrous stockpiles (back / North)             */
/* ------------------------------------------------------------------ */

export const BALER_POS: Vec3 = [-21, 0, -10];
export const BALE_STORAGE_POS: Vec3 = [-21, 0, -6.4];
export const BALER_PAD = rect(-27, -16, -15, -5);

/**
 * Yard Owner Pass: tracked material-handler crane parked on the baler pad,
 * west of the baler. Upper works slew toward the baler door to feed it.
 */
export const MATERIAL_HANDLER_POS: Vec3 = [-24.9, 0, -12.7];
/** Magnet mode lifts loose steel within this radius (m) onto the scale deck. */
export const MATERIAL_HANDLER_REACH = 18;
/** Remote control pedestal the worker uses (beside the crane, facing the baler). */
export const MATERIAL_HANDLER_CONSOLE_POS: Vec3 = [-22.9, 0, -13.9];

/** Yard Owner Pass: auto-sort conveyor at the north end of the sorting bins. */
export const AUTO_SORT_CONVEYOR_POS: Vec3 = [5.6, 0, -7.0];

export const HEAVY_MELT_PILE = rect(-15.6, -3.3, -21.5, -15.2);
export const LIGHT_IRON_PILE = rect(-3.3, 9.2, -21.5, -15.2);

/* ------------------------------------------------------------------ */
/* Zone 5 - ELV chain (East)                                           */
/* ------------------------------------------------------------------ */

export const VEHICLE_INTAKE_POS: Vec3 = [16.5, 0, 12.8];
export const VEHICLE_SELLER_POS: Vec3 = [
  VEHICLE_INTAKE_POS[0] + 2.4,
  0,
  VEHICLE_INTAKE_POS[2] + 0.7,
];
export const VEHICLE_CALL_POST_POS: Vec3 = [14.75, 0, 10.9];

export const DISMANTLING_BAY_POS: Vec3 = [21.5, 0, 5];
export const PARTS_RACK_POS: Vec3 = [27.1, 0, 5];
export const FLUID_STATION_POS: Vec3 = [16.9, 0, 4.9];
export const BATTERY_CAGE_POS: Vec3 = [25.1, 0, 8.1];
export const SHELL_STAGING_POS: Vec3 = [16.6, 0, 0.4];

export const CRUSHER_POS: Vec3 = [23.5, 0, -3.5];
export const CRUSHER_LOAD_POS: Vec3 = [CRUSHER_POS[0], 0.34, CRUSHER_POS[2]];
export const CRUSHER_OUTPUT_POS: Vec3 = [CRUSHER_POS[0] - 3.5, 0, CRUSHER_POS[2] + 0.35];
/** Crushed hulk stack: North-East of the crusher, leaving its East loading platform clear. */
export const HULK_STACK_POS: Vec3 = [27.6, 0, -7.4];

/** ELV storage row along the East fence: cars parked nose-to-fence on blocks. */
export const ELV_ROW: Array<{ pos: Vec3; rotY: number; color: string }> = [
  { pos: [27.4, 0, 10.9], rotY: 0, color: '#8b2f27' },
  { pos: [27.4, 0, 13.45], rotY: 0, color: '#33506e' },
  { pos: [27.4, 0, 16.0], rotY: 0, color: '#b9b3a6' },
  { pos: [27.4, 0, 18.5], rotY: 0, color: '#4c5a3c' },
];

export const TIRE_BAY = rect(12.9, 15.0, 15.2, 19.2);

/* ------------------------------------------------------------------ */
/* Zone 6 - Foundry hot zone (North-East)                              */
/* ------------------------------------------------------------------ */

export const FOUNDRY_POS: Vec3 = [22.5, 0, -15.5];
export const FOUNDRY_CHARGE_PAD_POS: Vec3 = [FOUNDRY_POS[0] - 3.6, 0, FOUNDRY_POS[2]];
export const FOUNDRY_COOLING_RACK_POS: Vec3 = [FOUNDRY_POS[0], 0, FOUNDRY_POS[2] + 4.4];
export const FOUNDRY_RESIDUE_POS: Vec3 = [FOUNDRY_POS[0], 0, FOUNDRY_POS[2] - 3.4];
export const FOUNDRY_HOT_ZONE = rect(16.0, 29.2, -21.2, -9.6);

/* ------------------------------------------------------------------ */
/* Zone 7 - Fire quarantine (North-West corner)                        */
/* ------------------------------------------------------------------ */

export const FIRE_QUARANTINE = rect(-28.9, -23.2, -21.2, -16.6);

/* ------------------------------------------------------------------ */
/* Roll-off containers (2.5 x 6 m)                                     */
/* ------------------------------------------------------------------ */

export interface ContainerSpot {
  pos: Vec3;
  /** 0 = long axis along Z, PI/2 = long axis along X. */
  rotY: number;
  color: string;
  label: string;
}

export const ROLL_OFF_CONTAINERS: ContainerSpot[] = [
  { pos: [11.6, 0, 15.9], rotY: 0, color: '#2f5d8a', label: 'NON-METALLIC' },
  { pos: [11.0, 0, -17.6], rotY: 0, color: '#3f6b3a', label: 'SHRED' },
  { pos: [13.8, 0, -17.6], rotY: 0, color: '#8a5a24', label: 'LIGHT IRON' },
  { pos: [-27.4, 0, -10.0], rotY: 0, color: '#6b6f73', label: 'CANS' },
];
export const CONTAINER_HALF = { w: 1.25, l: 3.0 };

/* ------------------------------------------------------------------ */
/* Ground zoning: asphalt traffic loop, concrete pads, painted lines   */
/* ------------------------------------------------------------------ */

/** Clockwise traffic loop (6 m aisles) + entrance lanes, asphalt. */
export const ROAD_RECTS: Rect[] = [
  rect(-1.8, 9.8, 10.5, 19.5), // entrance lanes (in + out) through the vehicle gate
  rect(-15, 14, 4.5, 10.5), // south leg (westbound)
  rect(-15, -9, -6, 4.5), // west leg (northbound)
  rect(-15, 14, -12, -6), // north leg (eastbound)
  rect(8, 14, -6, 4.5), // east leg (southbound)
];

/** Concrete processing pads (sealed slabs under machines and the scale apron). */
export const CONCRETE_PADS: Rect[] = [
  rect(-10.6, -2.4, 13.4, 19.3), // scale house apron + pedestrian walkway
  rect(-28.5, -17.5, -3.5, 9.5), // non-ferrous shed floor
  BALER_PAD,
  rect(4.0, 7.9, -6.0, 4.5), // sorting-bin apron
  rect(18.6, 28.6, 2.6, 9.4), // depollution bay + battery / parts area
  rect(14.8, 26.0, -7.2, 2.6), // shell staging + crusher pad
  FOUNDRY_HOT_ZONE,
];

/** Ground-level accent hatches (fire quarantine red, hot zone handled by barriers). */
export const HATCH_ZONES: Array<{ rect: Rect; color: string }> = [
  { rect: FIRE_QUARANTINE, color: '#c2412d' },
  { rect: rect(15.2, 17.9, -2.0, 3.0), color: '#e0b324' }, // shell staging keep-clear
];

/** Painted one-way arrows: [x, z, headingY] (heading 0 = pointing North / -Z). */
export const ROAD_ARROWS: Array<[number, number, number]> = [
  [INBOUND_LANE_X, 9.6, 0],
  [OUTBOUND_LANE_X, 16.5, Math.PI],
  [-4, 7.5, Math.PI / 2], // south leg westbound
  [6, 7.5, Math.PI / 2],
  [-12, -1, 0], // west leg northbound
  [-5, -9, -Math.PI / 2], // north leg eastbound
  [6, -9, -Math.PI / 2],
  [11, -1, Math.PI], // east leg southbound
];

/* ------------------------------------------------------------------ */
/* Barriers & bollards between zones                                   */
/* ------------------------------------------------------------------ */

/** Jersey barrier runs: [x1, z1, x2, z2]; barriers are 2 m long, 0.6 m wide. */
export const JERSEY_RUNS: Array<[number, number, number, number]> = [
  // staff parking separated from the yard (opening at the east end)
  [-28.6, 11.4, -21.0, 11.4],
  // foundry hot zone: west face with a 4.4 m forklift opening at the charge pad
  [15.9, -21.0, 15.9, -17.8],
  [15.9, -13.2, 15.9, -9.8],
  // foundry hot zone: south face, open in front of the cooling rack
  [16.2, -9.4, 19.6, -9.4],
  [25.6, -9.4, 28.8, -9.4],
  // fire quarantine boundary
  [-23.0, -21.0, -23.0, -17.2],
];

export const BOLLARDS: Array<[number, number]> = [
  // pedestrian walkway / vehicle gate separation
  [-2.3, 11.2], [-2.3, 12.6], [-2.3, 14.0], [-2.3, 15.4], [-2.3, 16.8], [-2.3, 18.2],
  // diesel tank guard
  [DIESEL_TANK_POS[0] - 1.75, DIESEL_TANK_POS[2] - 0.95],
  [DIESEL_TANK_POS[0] + 1.75, DIESEL_TANK_POS[2] - 0.95],
  [DIESEL_TANK_POS[0] - 1.75, DIESEL_TANK_POS[2] + 0.95],
  [DIESEL_TANK_POS[0] + 1.75, DIESEL_TANK_POS[2] + 0.95],
  // weighbridge approach
  [WEIGHBRIDGE.minX - 0.45, WEIGHBRIDGE.minZ], [WEIGHBRIDGE.maxX + 0.45, WEIGHBRIDGE.minZ],
  [WEIGHBRIDGE.minX - 0.45, WEIGHBRIDGE.maxZ], [WEIGHBRIDGE.maxX + 0.45, WEIGHBRIDGE.maxZ],
  // scale house corner
  [-10.6, 13.0], [-10.6, 18.0],
];

/** Expand a jersey run into individual 2 m barrier blocks: [x, z, rotY]. */
export function jerseyBlocks(): Array<[number, number, number]> {
  const out: Array<[number, number, number]> = [];
  for (const [x1, z1, x2, z2] of JERSEY_RUNS) {
    const len = Math.hypot(x2 - x1, z2 - z1);
    const n = Math.max(1, Math.round(len / 2.05));
    const rotY = Math.atan2(x2 - x1, z2 - z1) + Math.PI / 2;
    for (let i = 0; i < n; i += 1) {
      const t = (i + 0.5) / n;
      out.push([x1 + (x2 - x1) * t, z1 + (z2 - z1) * t, rotY]);
    }
  }
  return out;
}

/* ------------------------------------------------------------------ */
/* Zone signs (upright boards)                                         */
/* ------------------------------------------------------------------ */

export interface ZoneSign {
  title: string;
  sub: string;
  color: string;
  pos: Vec3; // base of the sign (between the two posts)
  rotY: number; // board faces local +Z
}

export const ZONE_SIGNS: ZoneSign[] = [
  { title: 'SCALE HOUSE', sub: 'OFFICE · CUSTOMER DROP-OFF', color: '#22C55E', pos: [-8.6, 0, 11.9], rotY: Math.PI },
  { title: 'WEIGHBRIDGE', sub: 'INBOUND · STOP & WEIGH', color: '#F59E0B', pos: [10.3, 0, 10.9], rotY: Math.PI },
  { title: 'NON-FERROUS', sub: 'COPPER · BRASS · ALU · WIRE', color: '#38BDF8', pos: [-16.9, 0, 10.0], rotY: Math.PI / 2 },
  { title: 'BALER ZONE', sub: 'HB-40 · BALE STORAGE', color: '#A78BFA', pos: [-15.6, 0, -13.6], rotY: Math.PI / 2 },
  { title: 'HEAVY MELT', sub: 'FERROUS STOCKPILE', color: '#EF4444', pos: [-9.4, 0, -14.3], rotY: 0 },
  { title: 'LIGHT IRON', sub: 'FERROUS STOCKPILE', color: '#F97316', pos: [3.0, 0, -14.3], rotY: 0 },
  { title: 'SORTING FLOOR', sub: 'BINS · EQUIPMENT PARKING', color: '#FACC15', pos: [-1.2, 0, 4.0], rotY: 0 },
  { title: 'ELV DEPOLLUTION', sub: 'DISMANTLING BAY · FLUIDS', color: '#38BDF8', pos: [18.9, 0, 8.9], rotY: -Math.PI / 4 },
  { title: 'ELV STORAGE', sub: 'END-OF-LIFE VEHICLES', color: '#94A3B8', pos: [24.8, 0, 14.4], rotY: -Math.PI / 2 },
  { title: 'CAR CRUSHER', sub: 'SC-120 · HULK STACK', color: '#EF4444', pos: [20.4, 0, -7.0], rotY: -Math.PI / 4 },
  { title: 'FOUNDRY', sub: 'HOT ZONE · PPE REQUIRED', color: '#F97316', pos: [15.3, 0, -15.5], rotY: -Math.PI / 2 },
  { title: 'TIRE BAY', sub: 'TYRES · NON-METALLIC', color: '#64748B', pos: [13.0, 0, 13.6], rotY: Math.PI },
  { title: 'FIRE QUARANTINE', sub: 'HOT LOADS ONLY', color: '#EF4444', pos: [-22.6, 0, -16.0], rotY: Math.PI / 2 },
  { title: 'STAFF PARKING', sub: 'NO YARD TRAFFIC', color: '#94A3B8', pos: [-19.5, 0, 11.0], rotY: 0 },
];

/* ------------------------------------------------------------------ */
/* Floor stencils (existing painted zone labels, re-placed per zone)   */
/* ------------------------------------------------------------------ */

export const FLOOR_STENCILS: Array<{ label: string; color: string; pos: Vec3; rotY: number; w: number; d: number }> = [
  { label: 'SCALE #01', color: '#22C55E', pos: [SCALE_CENTER[0], 0.032, SCALE_CENTER[2] + 1.75], rotY: 0, w: 2.3, d: 0.72 },
  { label: 'RECEIVING', color: '#F59E0B', pos: [RECEIVING_PAD_CENTER[0], 0.025, RECEIVING_PAD_CENTER[2] + 2.0], rotY: 0, w: 2.2, d: 0.7 },
  { label: 'DISMANTLE BAY', color: '#38BDF8', pos: [DISMANTLING_BAY_POS[0], 0.025, DISMANTLING_BAY_POS[2] + 2.4], rotY: 0, w: 2.7, d: 0.75 },
  { label: 'CRUSHER SC-120', color: '#EF4444', pos: [CRUSHER_POS[0], 0.025, CRUSHER_POS[2] + 3.4], rotY: 0, w: 2.6, d: 0.72 },
  { label: 'FOUNDRY F-900', color: '#F97316', pos: [FOUNDRY_CHARGE_PAD_POS[0], 0.025, FOUNDRY_CHARGE_PAD_POS[2] + 3.1], rotY: 0, w: 2.4, d: 0.72 },
  { label: 'SORTING BINS', color: '#FACC15', pos: [SORTING_BINS_X - 2.1, 0.025, -0.7], rotY: -Math.PI / 2, w: 2.5, d: 0.7 },
  { label: 'WIRE STRIPPER', color: '#38BDF8', pos: [WIRE_STRIPPER_POS[0] + 2.8, 0.025, WIRE_STRIPPER_POS[2]], rotY: 0, w: 2.4, d: 0.7 },
  { label: 'BALER HB-40', color: '#A78BFA', pos: [BALER_POS[0], 0.025, BALER_POS[2] + 2.4], rotY: 0, w: 2.2, d: 0.7 },
  { label: 'VEHICLE INTAKE', color: '#F59E0B', pos: [VEHICLE_INTAKE_POS[0], 0.025, VEHICLE_INTAKE_POS[2] + 3.1], rotY: 0, w: 2.6, d: 0.72 },
];

/* ------------------------------------------------------------------ */
/* Solid collision                                                      */
/* ------------------------------------------------------------------ */

/** Office shed walls in the shed's local frame (door on local +Z). */
const OFFICE_LOCAL_WALLS: YardAabbObstacle[] = [
  { id: 'shed_back', minX: -2.4, maxX: 2.4, minZ: -2.25, maxZ: -1.95 },
  { id: 'shed_left', minX: -2.45, maxX: -2.15, minZ: -2.25, maxZ: 2.25 },
  { id: 'shed_right', minX: 2.15, maxX: 2.45, minZ: -2.25, maxZ: 2.25 },
  { id: 'shed_front_l', minX: -2.35, maxX: -0.7, minZ: 1.92, maxZ: 2.12 },
  { id: 'shed_front_r', minX: 0.7, maxX: 2.35, minZ: 1.92, maxZ: 2.12 },
];

/** Rotate a local AABB by a multiple of 90 degrees about Y and translate. */
function placeLocalBox(b: YardAabbObstacle, center: Vec3, rotY: number): YardAabbObstacle {
  const c = Math.round(Math.cos(rotY));
  const s = Math.round(Math.sin(rotY));
  const pts = [
    [b.minX, b.minZ],
    [b.maxX, b.minZ],
    [b.minX, b.maxZ],
    [b.maxX, b.maxZ],
  ].map(([x, z]) => [center[0] + x * c + z * s, center[2] - x * s + z * c]);
  const xs = pts.map((p) => p[0]);
  const zs = pts.map((p) => p[1]);
  return {
    id: b.id,
    minX: Math.min(...xs),
    maxX: Math.max(...xs),
    minZ: Math.min(...zs),
    maxZ: Math.max(...zs),
  };
}

/** Transform a point from the office shed's local frame to world space. */
export function officeLocalToWorld(x: number, z: number): [number, number] {
  const c = Math.cos(OFFICE_ROT_Y);
  const s = Math.sin(OFFICE_ROT_Y);
  return [OFFICE_CENTER[0] + x * c + z * s, OFFICE_CENTER[2] - x * s + z * c];
}

function buildObstacles(): YardAabbObstacle[] {
  const o: YardAabbObstacle[] = [];
  const add = (id: string, r: Rect) => o.push({ id, ...r });

  // Office / scale house walls (door gap stays open)
  OFFICE_LOCAL_WALLS.forEach((w) => o.push(placeLocalBox(w, OFFICE_CENTER, OFFICE_ROT_Y)));

  // Station machinery
  add('wire_stripper', around(WIRE_STRIPPER_POS[0], WIRE_STRIPPER_POS[2], 1.15, 1.55));
  add('hydraulic_baler', around(BALER_POS[0], BALER_POS[2], 1.15, 1.5));
  add('material_handler', around(MATERIAL_HANDLER_POS[0], MATERIAL_HANDLER_POS[2], 1.25, 1.65));
  add('material_handler_console', around(MATERIAL_HANDLER_CONSOLE_POS[0], MATERIAL_HANDLER_CONSOLE_POS[2], 0.25, 0.25));
  add('auto_sort_conveyor', around(AUTO_SORT_CONVEYOR_POS[0], AUTO_SORT_CONVEYOR_POS[2], 0.45, 1.3));
  add('vehicle_crusher', around(CRUSHER_POS[0], CRUSHER_POS[2], 1.65, 2.45));
  add('foundry_furnace', around(FOUNDRY_POS[0], FOUNDRY_POS[2], 1.2, 1.2));
  add('parts_rack', around(PARTS_RACK_POS[0], PARTS_RACK_POS[2], 0.9, 1.2));
  add('fluid_station', around(FLUID_STATION_POS[0], FLUID_STATION_POS[2], 0.7, 0.5));
  // Sorting bins back stop wall (open front toward -X)
  add(
    'sorting_bins_back',
    rect(
      SORTING_BINS_X + 1.35,
      SORTING_BINS_X + 1.75,
      SORTING_BIN_ZS[0] - 1.15,
      SORTING_BIN_ZS[SORTING_BIN_ZS.length - 1] + 1.15
    )
  );

  // Non-ferrous shed: back wall + side walls + front columns (open East face)
  const S = NONFERROUS_SHED;
  add('nf_shed_back', rect(S.minX - 0.15, S.minX + 0.15, S.minZ, S.maxZ));
  add('nf_shed_north', rect(S.minX, S.maxX, S.minZ - 0.15, S.minZ + 0.15));
  add('nf_shed_south', rect(S.minX, S.maxX, S.maxZ - 0.15, S.maxZ + 0.15));
  add('nf_shed_col_mid', around(S.maxX, (S.minZ + S.maxZ) / 2, 0.16, 0.16));
  // Gaylord row along the shed back wall
  add('nf_gaylords', rect(S.minX + 0.15, S.minX + 1.4, S.minZ + 0.6, S.maxZ - 0.6));

  // Ferrous stockpiles (heaps + push walls)
  add('heavy_melt_pile', HEAVY_MELT_PILE);
  add('light_iron_pile', LIGHT_IRON_PILE);

  // Roll-off containers
  ROLL_OFF_CONTAINERS.forEach((c, i) => {
    const alongX = Math.abs(Math.sin(c.rotY)) > 0.5;
    add(
      `container_${i}`,
      around(c.pos[0], c.pos[2], alongX ? CONTAINER_HALF.l : CONTAINER_HALF.w, alongX ? CONTAINER_HALF.w : CONTAINER_HALF.l)
    );
  });

  // ELV storage row, hulk stack, tire bay, battery cage, diesel tank
  ELV_ROW.forEach((c, i) => add(`elv_${i}`, around(c.pos[0], c.pos[2], 2.05, 0.95)));
  add('hulk_stack', around(HULK_STACK_POS[0], HULK_STACK_POS[2], 1.15, 2.0));
  add('tire_bay', TIRE_BAY);
  add('battery_cage', around(BATTERY_CAGE_POS[0], BATTERY_CAGE_POS[2], 0.75, 0.55));
  add('diesel_tank', around(DIESEL_TANK_POS[0], DIESEL_TANK_POS[2], 1.4, 0.65));

  // Jersey barriers & bollards
  jerseyBlocks().forEach(([x, z, rotY], i) => {
    // barrier long axis follows the run direction (local X of the block)
    const runAlongX = Math.abs(Math.cos(rotY)) > 0.5;
    add(`jersey_${i}`, around(x, z, runAlongX ? 1.0 : 0.3, runAlongX ? 0.3 : 1.0));
  });
  BOLLARDS.forEach(([x, z], i) => add(`bollard_${i}`, around(x, z, 0.12, 0.12)));

  return o;
}

export const YARD_OBSTACLES: YardAabbObstacle[] = buildObstacles();

export function yardObstaclesForStore(store: HostStore = getHostStore()): YardAabbObstacle[] {
  return store === 'amazon'
    ? YARD_OBSTACLES.filter((obstacle) => !obstacle.id.startsWith('material_handler'))
    : YARD_OBSTACLES;
}

/* ------------------------------------------------------------------ */
/* Operator access poses (where a worker stands to use each station)   */
/* Used by the reachability test and the Playwright smoke harness.     */
/* ------------------------------------------------------------------ */

export interface StationAccess {
  id: string;
  /** Where the worker stands. */
  stand: Vec3;
  /** World point of the station's main interactable (from the station's own mesh offsets). */
  target: Vec3;
  /** Close-button aria-label of the panel the interaction opens, if any. */
  opens?: string;
}

/** Rotate a station-local offset by the station's Y rotation and add its position. */
function stationPoint(base: Vec3, rotY: number, local: Vec3): Vec3 {
  const c = Math.cos(rotY);
  const s = Math.sin(rotY);
  return [
    base[0] + local[0] * c + local[2] * s,
    local[1],
    base[2] - local[0] * s + local[2] * c,
  ];
}

function officePoint(x: number, z: number, y: number): Vec3 {
  const [wx, wz] = officeLocalToWorld(x, z);
  return [wx, y, wz];
}

const STRIPPER_PANEL = stationPoint(WIRE_STRIPPER_POS, Math.PI / 2, [0.62, 1.28, 0.52]);
const BALER_PANEL = stationPoint(BALER_POS, Math.PI / 2, [0.98, 1.35, 0.47]);
const CRUSHER_PANEL = stationPoint(CRUSHER_POS, -Math.PI / 2, [2.25, 1.54, 1.17]);
const FOUNDRY_PANEL = stationPoint(FOUNDRY_POS, 0, [-1.45, 1.14, 1.31]);

export const STATION_ACCESS: StationAccess[] = [
  { id: 'scale', stand: [SCALE_STAND_POS[0] + 0.3, 0, SCALE_STAND_POS[2] + 1.3], target: stationPoint(SCALE_STAND_POS, -0.35, [-0.2, 1.1, 0.22]) },
  { id: 'gate_bell', stand: [GATE_BELL_POS[0], 0, GATE_BELL_POS[2] - 1.3], target: [GATE_BELL_POS[0], 1.28, GATE_BELL_POS[2] - 0.1] },
  { id: 'customer', stand: [CUSTOMER_WAIT_POS[0] - 1.6, 0, CUSTOMER_WAIT_POS[2] - 0.4], target: [CUSTOMER_WAIT_POS[0], 1.1, CUSTOMER_WAIT_POS[2]], opens: 'Inspect more in yard' },
  { id: 'wire_stripper', stand: [STRIPPER_PANEL[0] + 1.7, 0, STRIPPER_PANEL[2] + 0.3], target: STRIPPER_PANEL, opens: 'Close wire stripper panel' },
  { id: 'baler', stand: [BALER_PANEL[0] + 1.6, 0, BALER_PANEL[2] + 0.2], target: BALER_PANEL, opens: 'Close hydraulic baler panel' },
  { id: 'vehicle_call', stand: [VEHICLE_CALL_POST_POS[0] - 1.3, 0, VEHICLE_CALL_POST_POS[2]], target: [VEHICLE_CALL_POST_POS[0], 1.32, VEHICLE_CALL_POST_POS[2]], opens: 'Close vehicle inspection sheet' },
  { id: 'dismantling_bay', stand: [DISMANTLING_BAY_POS[0], 0, DISMANTLING_BAY_POS[2] + 2.6], target: [DISMANTLING_BAY_POS[0], 0.6, DISMANTLING_BAY_POS[2]] },
  { id: 'fluid_station', stand: [FLUID_STATION_POS[0] - 1.5, 0, FLUID_STATION_POS[2]], target: [FLUID_STATION_POS[0], 0.12, FLUID_STATION_POS[2]] },
  { id: 'parts_rack', stand: [PARTS_RACK_POS[0] - 1.6, 0, PARTS_RACK_POS[2]], target: [PARTS_RACK_POS[0], 0.6, PARTS_RACK_POS[2]] },
  { id: 'shell_staging', stand: [SHELL_STAGING_POS[0] - 1.9, 0, SHELL_STAGING_POS[2]], target: [SHELL_STAGING_POS[0], 0.4, SHELL_STAGING_POS[2]] },
  { id: 'crusher', stand: [CRUSHER_PANEL[0] - 1.2, 0, CRUSHER_PANEL[2] + 1.4], target: CRUSHER_PANEL, opens: 'Close vehicle crusher panel' },
  { id: 'crusher_output', stand: [CRUSHER_OUTPUT_POS[0] - 1.5, 0, CRUSHER_OUTPUT_POS[2]], target: [CRUSHER_OUTPUT_POS[0], 0.9, CRUSHER_OUTPUT_POS[2]] },
  { id: 'crusher_platform', stand: [CRUSHER_POS[0] + 3.0, 0, CRUSHER_POS[2] + 0.2], target: stationPoint(CRUSHER_POS, -Math.PI / 2, [0, 0.4, -1.8]) },
  { id: 'foundry', stand: [FOUNDRY_PANEL[0] - 1.3, 0, FOUNDRY_PANEL[2] + 1.1], target: FOUNDRY_PANEL, opens: 'Close foundry panel' },
  { id: 'foundry_charge', stand: [FOUNDRY_CHARGE_PAD_POS[0] - 1.6, 0, FOUNDRY_CHARGE_PAD_POS[2]], target: [FOUNDRY_CHARGE_PAD_POS[0], 0.3, FOUNDRY_CHARGE_PAD_POS[2]] },
  { id: 'foundry_cooling', stand: [FOUNDRY_COOLING_RACK_POS[0], 0, FOUNDRY_COOLING_RACK_POS[2] + 1.8], target: [FOUNDRY_COOLING_RACK_POS[0], 0.2, FOUNDRY_COOLING_RACK_POS[2]] },
  { id: 'sorting_bins', stand: [SORTING_BINS_X - 2.0, 0, SORTING_BIN_ZS[1]], target: [SORTING_BINS_X, 0.3, SORTING_BIN_ZS[1]] },
  { id: 'bale_storage', stand: [BALE_STORAGE_POS[0] + 2.0, 0, BALE_STORAGE_POS[2]], target: [BALE_STORAGE_POS[0], 0.25, BALE_STORAGE_POS[2]] },
  { id: 'forklift', stand: [FORKLIFT_PARK_POS[0] + 1.9, 0, FORKLIFT_PARK_POS[2] + 0.1], target: [FORKLIFT_PARK_POS[0], 0.92, FORKLIFT_PARK_POS[2] + 0.06] },
  { id: 'material_handler', stand: [MATERIAL_HANDLER_CONSOLE_POS[0] + 1.3, 0, MATERIAL_HANDLER_CONSOLE_POS[2] + 0.4], target: [MATERIAL_HANDLER_CONSOLE_POS[0], 1.05, MATERIAL_HANDLER_CONSOLE_POS[2]] },
  { id: 'office_desk', stand: officePoint(0, 1.3, 0), target: officePoint(0, -1.1, 0.85) },
];

export function stationAccessForStore(store: HostStore = getHostStore()): StationAccess[] {
  return store === 'amazon'
    ? STATION_ACCESS.filter((station) => station.id !== 'material_handler')
    : STATION_ACCESS;
}

/** Drop point used when the player, carrying scrap, aims at the scale controls: the deck centre. */
export function scaleDeckDropPoint(): Vec3 {
  return [SCALE_CENTER[0], 0.3, SCALE_CENTER[2]];
}
