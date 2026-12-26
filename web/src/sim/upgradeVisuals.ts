/**
 * Visible equipment upgrades (Walter, Dec 26): every paid upgrade level
 * bolts a real, recognizable piece of scrapyard equipment onto its
 * station — rusty bolt-ons first, painted industrial kit at max level.
 *
 * Honest-state rules:
 * - Visuals follow the EXISTING printed upgrade tracks/levels/costs
 *   (simulatorSystems UPGRADE_SPECS). No new purchasable track, no
 *   hidden benefit: the label below is exactly what appears in the yard.
 * - The shipped visual path is procedural stations; GLB_MACHINES_ENABLED
 *   stays false. These are original procedural attachments on that path,
 *   not a GLB swap and not Blender variants.
 * - Shear/shredder/magnet-crane/conveyor dressing is part of the station
 *   it is bolted to (dismantling bay, crusher line, material handler,
 *   sorting conveyor). It adds no fake interactable verb.
 */
import type { UpgradeId, UpgradeLevels } from './simulatorSystems';

export type UpgradeVisualTier = 0 | 1 | 2 | 3;

/** Clamp any stored/imported level to the visual tiers that exist. */
export function upgradeVisualTier(level: unknown): UpgradeVisualTier {
  const n = typeof level === 'number' && Number.isFinite(level) ? Math.floor(level) : 0;
  return Math.max(0, Math.min(3, n)) as UpgradeVisualTier;
}

/**
 * What the player sees appear at each level, per track. Index = level-1.
 * Printed in the Ledger upgrade card (next level) so cost, benefit, and
 * the physical change are all on the card before buying.
 */
export const UPGRADE_VISUAL_LABELS: Record<UpgradeId, [string, string, string]> = {
  stripper_motor: [
    'Rusty spare motor + belt guard bolted on',
    'Painted dual-roller drive + feed chute',
    'Industrial stripper line: hopper, beacon, cable spool',
  ],
  baler_hydraulics: [
    'Rusty hydraulic power pack + hoses',
    'Painted high-flow manifold + pressure gauge',
    'Industrial baler kit: cooler fan, ram plate, beacon',
  ],
  dismantle_impact: [
    'Tool chest + cordless impact rack',
    'Mobile scrap shear on a swing arm',
    'Industrial shear + shredder hopper by the bay',
  ],
  forklift_turbo: [
    'New exhaust stack + counterweight stripe',
    'Overhead-guard work lights + bigger air filter',
    'Industrial forklift kit: beacon, side-shift plate, fresh paint band',
  ],
  foundry_coils: [
    'Rusty spare coil ring + cable drum',
    'Painted induction coil stack + control cabinet',
    'Industrial furnace kit: chimney, coil bus bars, beacon',
  ],
  yard_marketing: [
    'Scale-house sign board + price post',
    'Lit scale canopy + magnet-crane paint band',
    'Industrial scale kit: digital display post, conveyor side rails',
  ],
};

/** Label for the next level the player would buy, or null when maxed. */
export function nextUpgradeVisualLabel(id: UpgradeId, level: number): string | null {
  const tier = upgradeVisualTier(level);
  return tier >= 3 ? null : ((UPGRADE_VISUAL_LABELS[id] as readonly string[])[tier] ?? null);
}

/** Label for the highest tier already installed, or null at level 0. */
export function installedUpgradeVisualLabel(id: UpgradeId, level: number): string | null {
  const tier = upgradeVisualTier(level);
  return tier === 0 ? null : ((UPGRADE_VISUAL_LABELS[id] as readonly string[])[tier - 1] ?? null);
}

/** Total attachment groups visible yard-wide (mobile draw-call budget check). */
export function visibleUpgradeVisualCount(levels: Partial<UpgradeLevels>): number {
  return (Object.keys(UPGRADE_VISUAL_LABELS) as UpgradeId[]).reduce(
    (sum, id) => sum + upgradeVisualTier(levels[id]),
    0
  );
}
