import { useGameStore } from '../sim/store';
import { formatWeight } from '../sim/settingsModel';

/**
 * Weight label in the player's unit (Settings > Gameplay > Units). Reads the
 * store directly so it can be used inside template strings anywhere in the UI;
 * the HUD re-renders on its own cadence, and the settings change re-renders the
 * sheets that are open.
 */
export function fmtKg(kg: number, digits = 1): string {
  return formatWeight(kg, useGameStore.getState().settings.units, digits);
}
