/**
 * Loading a save made before the zoned yard layout.
 *
 * Saves store world positions (player, forklift, items on pads / racks /
 * pallets, staged vehicles, the walking customer and each station's own
 * position field). Those positions describe WHERE things are, not progress,
 * so on load they are re-anchored to the current layout. Nothing else in the
 * save is touched: cash, inventory, weights, machine states, contracts, etc.
 * are passed through unchanged.
 *
 * The pass is idempotent: an item is only moved when it still sits on a
 * pre-layout anchor, and a save written after the move no longer matches any
 * of them.
 */
import type { SaveDataV9, ScrapItemState } from './saveSystem';
import { resolveYardCircleCollision } from './yardCollision';
import {
  BALE_STORAGE_POS,
  BALER_POS,
  CRUSHER_OUTPUT_POS,
  CRUSHER_POS,
  CUSTOMER_SPAWN_POS,
  CUSTOMER_WAIT_POS,
  DISMANTLING_BAY_POS,
  FORKLIFT_PARK_POS,
  FOUNDRY_CHARGE_PAD_POS,
  FOUNDRY_COOLING_RACK_POS,
  FOUNDRY_RESIDUE_POS,
  PARTS_RACK_POS,
  PLAYER_SPAWN,
  RECEIVING_PAD_CENTER,
  SCALE_CENTER,
  SHELL_STAGING_POS,
  SORTING_BINS_X,
  SORTING_BIN_ZS,
  VEHICLE_INTAKE_POS,
  WIRE_STRIPPER_POS,
  YARD_EXTENTS,
  type Vec3,
} from './yardLayout';

/** Anchor positions of the previous (pre-zoning) yard layout. */
export const LEGACY_ANCHORS = {
  scale: [0, -3.5],
  receiving: [2, 14],
  partsRack: [2.6, -14],
  crusherOutput: [18.5, 5.35],
  foundryCharge: [18.4, -13],
  foundryCooling: [22, -8.6],
  foundryResidue: [22, -16.4],
  baleStorage: [-21, -6.4],
  wireStripper: [-24, -4],
  baler: [-21, -10],
  forkliftPark: [-4, 9],
  bins: [-6.6, -2.2, 2.2, 6.6].map((z) => [16, z] as const),
} as const;

const NEW_BINS: Array<[number, number]> = SORTING_BIN_ZS.map((z) => [SORTING_BINS_X, z]);

interface Anchor {
  from: readonly [number, number];
  to: Vec3;
  radius: number;
}

const ZONE_ANCHORS: Partial<Record<ScrapItemState['zone'], Anchor[]>> = {
  scale: [{ from: LEGACY_ANCHORS.scale, to: SCALE_CENTER, radius: 2.0 }],
  receiving: [{ from: LEGACY_ANCHORS.receiving, to: RECEIVING_PAD_CENTER, radius: 2.0 }],
  parts_rack: [{ from: LEGACY_ANCHORS.partsRack, to: PARTS_RACK_POS, radius: 2.0 }],
  crusher_output: [{ from: LEGACY_ANCHORS.crusherOutput, to: CRUSHER_OUTPUT_POS, radius: 2.0 }],
  foundry_charge: [{ from: LEGACY_ANCHORS.foundryCharge, to: FOUNDRY_CHARGE_PAD_POS, radius: 2.0 }],
  foundry_ingot_pallet: [{ from: LEGACY_ANCHORS.foundryCooling, to: FOUNDRY_COOLING_RACK_POS, radius: 2.0 }],
  bale_storage: [{ from: LEGACY_ANCHORS.baleStorage, to: BALE_STORAGE_POS, radius: 2.0 }],
  bin: LEGACY_ANCHORS.bins.map((from, i) => ({
    from,
    to: [NEW_BINS[i][0], 0, NEW_BINS[i][1]] as Vec3,
    radius: 1.4,
  })),
};

/** Yard-zone items left right next to a station that moved (its outputs) travel with it. */
const YARD_ANCHORS: Anchor[] = [
  { from: LEGACY_ANCHORS.wireStripper, to: WIRE_STRIPPER_POS, radius: 3.0 },
  { from: LEGACY_ANCHORS.foundryResidue, to: FOUNDRY_RESIDUE_POS, radius: 1.6 },
];

function moveByAnchor(p: Vec3, anchors: Anchor[] | undefined): Vec3 | null {
  if (!anchors) return null;
  for (const a of anchors) {
    const dx = p[0] - a.from[0];
    const dz = p[2] - a.from[1];
    if (Math.hypot(dx, dz) <= a.radius) {
      if (a.from[0] === a.to[0] && a.from[1] === a.to[2]) return null;
      return [round2(a.to[0] + dx), p[1], round2(a.to[2] + dz)];
    }
  }
  return null;
}

function round2(v: number): number {
  return Math.round(v * 100) / 100;
}

function pushOutOfSolids(p: Vec3, radius: number): Vec3 {
  const [x, z] = resolveYardCircleCollision(p[0], p[2], radius, YARD_EXTENTS);
  if (Math.abs(x - p[0]) < 1e-4 && Math.abs(z - p[2]) < 1e-4) return p;
  return [round2(x), p[1], round2(z)];
}

/** Inside a solid even after resolving (e.g. deep in a stockpile)? */
function isClear(p: Vec3, radius: number): boolean {
  const [x, z] = resolveYardCircleCollision(p[0], p[2], radius, YARD_EXTENTS);
  const [x2, z2] = resolveYardCircleCollision(x, z, radius, YARD_EXTENTS);
  return Math.abs(x2 - x) < 1e-3 && Math.abs(z2 - z) < 1e-3;
}

export function relayoutItem(item: ScrapItemState): ScrapItemState {
  if (item.zone === 'forklift_forks') return item;
  const anchored = moveByAnchor(item.position, ZONE_ANCHORS[item.zone]);
  if (anchored) return { ...item, position: anchored };
  if (item.zone === 'yard') {
    const moved = moveByAnchor(item.position, YARD_ANCHORS) ?? item.position;
    const pushed = pushOutOfSolids(moved, 0.25);
    return pushed === item.position ? item : { ...item, position: pushed };
  }
  return item;
}

export function relayoutSavedState(d: SaveDataV9): SaveDataV9 {
  const out: SaveDataV9 = { ...d };

  // Fixed station positions always follow the layout
  if (d.wireStripper) out.wireStripper = { ...d.wireStripper, position: [...WIRE_STRIPPER_POS] };
  if (d.hydraulicBaler) out.hydraulicBaler = { ...d.hydraulicBaler, position: [...BALER_POS] };
  if (d.vehicleCrusher) out.vehicleCrusher = { ...d.vehicleCrusher, position: [...CRUSHER_POS] };

  out.items = (d.items ?? []).map(relayoutItem);

  // Vehicles sit on their pads
  if (d.activeVehicle) {
    const v = d.activeVehicle;
    const pos: Vec3 =
      v.location === 'dismantling_bay'
        ? [...DISMANTLING_BAY_POS]
        : v.location === 'intake_pad'
          ? [...VEHICLE_INTAKE_POS]
          : [...v.position];
    out.activeVehicle = { ...v, position: pos };
  }
  if (d.stagedShells) {
    out.stagedShells = d.stagedShells.map((s, i) => ({
      ...s,
      position: [SHELL_STAGING_POS[0], 0, SHELL_STAGING_POS[2] + (i % 2) * 0.6],
    }));
  }

  // Walk-in customer: waiting customers stand at the drop-off, walkers restart from the gate
  if (d.activeCustomer) {
    const c = d.activeCustomer;
    out.activeCustomer = {
      ...c,
      position: c.status === 'waiting' ? [...CUSTOMER_WAIT_POS] : [...CUSTOMER_SPAWN_POS],
    };
  }

  // Player and forklift: keep where they were unless now inside something solid
  if (d.playerPosition) {
    out.playerPosition = isClear(d.playerPosition, 0.42)
      ? pushOutOfSolids(d.playerPosition, 0.42)
      : [...PLAYER_SPAWN];
  }
  if (d.forklift && !d.forklift.carriedLoad) {
    const fp = d.forklift.position;
    const atOldPark =
      Math.hypot(fp[0] - LEGACY_ANCHORS.forkliftPark[0], fp[2] - LEGACY_ANCHORS.forkliftPark[1]) < 0.6;
    if (atOldPark) {
      out.forklift = { ...d.forklift, position: [...FORKLIFT_PARK_POS], rotationY: 0 };
      return out;
    }
    out.forklift = {
      ...d.forklift,
      position: isClear(fp, 0.95) ? pushOutOfSolids(fp, 0.95) : [...FORKLIFT_PARK_POS],
    };
  } else if (d.forklift) {
    out.forklift = { ...d.forklift, position: pushOutOfSolids(d.forklift.position, 0.95) };
  }

  return out;
}
