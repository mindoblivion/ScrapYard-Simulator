/**
 * Blender equipment wiring (Walter approved Dec 26, 2026: "looks damn
 * good" -> wire them in). Pure config + maths so the scale pass is
 * unit-testable without WebGL.
 *
 * Scale pass: each GLB is auto-fitted at load time to its station's
 * target footprint (uniform scale, centred on the station, grounded at
 * y=0). Targets come from the station pads/obstacles in yardLayout.ts,
 * widened where the real machine legitimately overhangs its collision
 * box (crane boom, baler hopper). No hand-tuned per-model scale can
 * drift out of date when a model is re-exported.
 *
 * Tier variants: machines with rusty/industrial exports swap file with
 * the paid upgrade tier (level 0-1 rusty, 2 painted base, 3 industrial)
 * so buying an upgrade visibly changes the machine itself.
 */
import { upgradeVisualTier, type UpgradeVisualTier } from './upgradeVisuals';
import type { UpgradeId } from './simulatorSystems';
import { getHostStore, type HostStore } from './platformBridge';

export type EquipmentStationId =
  | 'stripper'
  | 'baler'
  | 'crane'
  | 'crusher'
  | 'foundry'
  | 'forklift'
  | 'conveyor'
  | 'weighbridge'
  | 'shear';

export interface EquipmentStation {
  id: EquipmentStationId;
  /** Upgrade track whose tier picks the variant file, if any. */
  upgradeId?: UpgradeId;
  /** File per visual tier 0..3 (under models/blender-equipment/). */
  files: [string, string, string, string];
  /** Target footprint [widthX, depthZ] in metres after rotation. */
  footprint: [number, number];
  rotationY: number;
  /** Dressing only: procedural station stays visible underneath. */
  dressing?: boolean;
  /** Skip on low gfx tier (mobile perf). Core stations always load. */
  skipOnLow?: boolean;
  /** Minimum upgrade tier before the model appears (earned dressing). */
  minTier?: UpgradeVisualTier;
}

const tiered = (base: string): [string, string, string, string] => [
  `${base}_t1_rusty`,
  `${base}_t1_rusty`,
  base,
  `${base}_t3_industrial`,
];
const single = (base: string): [string, string, string, string] => [base, base, base, base];

export const EQUIPMENT_STATIONS: EquipmentStation[] = [
  // Obstacle half-extents 1.15 x 1.55; spool/coil overhang allowed.
  { id: 'stripper', upgradeId: 'stripper_motor', files: single('wire_stripper'), footprint: [2.7, 3.5], rotationY: Math.PI / 2 },
  // Baler pad is 11 x 10 m; hopper + power pack need room to read.
  { id: 'baler', upgradeId: 'baler_hydraulics', files: tiered('baler'), footprint: [4.6, 5.6], rotationY: Math.PI / 2 },
  // Tracked magnet crane; boom/magnet overhang the 2.5 x 3.3 obstacle.
  { id: 'crane', upgradeId: 'yard_marketing', files: tiered('magnet_crane'), footprint: [3.4, 6.4], rotationY: -Math.PI / 2 },
  { id: 'crusher', files: single('vehicle_crusher'), footprint: [5.2, 6.4], rotationY: -Math.PI / 2 },
  { id: 'foundry', upgradeId: 'foundry_coils', files: tiered('furnace_foundry'), footprint: [4.2, 4.2], rotationY: 0 },
  // Follows the driven forklift; footprint is width x length.
  { id: 'forklift', upgradeId: 'forklift_turbo', files: tiered('forklift'), footprint: [1.5, 3.6], rotationY: 0 },
  // Auto-sort conveyor dressing (procedural interact mesh stays).
  { id: 'conveyor', files: single('conveyor'), footprint: [2.2, 5.4], rotationY: 0, dressing: true, skipOnLow: true },
  // Truck weighbridge deck dressing over the painted deck.
  { id: 'weighbridge', files: single('scale_weighbridge'), footprint: [3.4, 8.2], rotationY: 0, dressing: true, skipOnLow: true },
  // Earned dressing: the dismantle upgrade's shear, then shredder at max.
  {
    id: 'shear',
    upgradeId: 'dismantle_impact',
    files: ['shear', 'shear', 'shear', 'shredder'],
    footprint: [3.4, 4.4],
    rotationY: Math.PI / 2,
    dressing: true,
    skipOnLow: true,
    minTier: 2,
  },
];

export function equipmentFileFor(station: EquipmentStation, level: unknown): string {
  return station.files[upgradeVisualTier(level)];
}

export function equipmentVisible(
  station: EquipmentStation,
  level: unknown,
  gfxTier: string,
  store: HostStore = getHostStore()
): boolean {
  if (station.id === 'crane' && store === 'amazon') return false;
  if (station.skipOnLow && gfxTier === 'low') return false;
  if (station.minTier !== undefined && upgradeVisualTier(level) < station.minTier) return false;
  return true;
}

/**
 * Uniform scale fitting a model's rotated XZ bounds into the target
 * footprint. Returns null for degenerate bounds (caller keeps the
 * procedural station — the fallback path).
 */
export function equipmentFitScale(
  sizeX: number,
  sizeZ: number,
  footprint: [number, number]
): number | null {
  if (![sizeX, sizeZ, footprint[0], footprint[1]].every((n) => Number.isFinite(n) && n > 0)) {
    return null;
  }
  const scale = Math.min(footprint[0] / sizeX, footprint[1] / sizeZ);
  // Sanity clamp: a re-export at cm scale must not fill the yard, and a
  // tiny export must not become a monument.
  return Math.max(0.05, Math.min(2.5, scale));
}

/** Total distinct GLB files the wiring can request (payload audit). */
export function equipmentFileCount(): number {
  return new Set(EQUIPMENT_STATIONS.flatMap((s) => s.files)).size;
}
