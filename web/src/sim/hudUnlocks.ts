/**
 * Progressive HUD unlocks: day one should teach, not overwhelm.
 *
 * A brand-new yard used to open with cash, reputation, the career ladder, the
 * shift clock, quota stars, the campaign chip, a mill order and the market
 * ledger all on screen before the player had sold a single kilogram. Each
 * readout now appears only once the thing it reports can actually change,
 * keyed to the first verb that moves it:
 *
 *  - career chip + market ledger: the first scale sale (XP, prices and mill
 *    orders only become meaningful once you sell).
 *  - reputation, quota stars and the mill-order line: the second shift (they
 *    only move at a shift bell, and orders need sorted stock to fill).
 *
 * Pure and derived from monotonic metrics, so a save that predates this has
 * everything unlocked with no migration and no extra persisted state.
 */
import type { ProgressMetrics } from './progression';

export interface HudUnlocks {
  /** Career level / rank chip in the top bar. */
  career: boolean;
  /** Reputation chip in the top bar. */
  reputation: boolean;
  /** Market ledger button (prices, forecast, mill orders). */
  ledger: boolean;
  /** Quota stars and this shift's sales line under the objective chip. */
  quota: boolean;
  /** Active mill order line under the objective chip. */
  contracts: boolean;
}

type HudUnlockInput = Pick<ProgressMetrics, 'salesCount' | 'dayNumber'>;

export function hudUnlocks(m: HudUnlockInput): HudUnlocks {
  const hasSold = m.salesCount >= 1;
  const shiftDone = m.dayNumber >= 2;
  return {
    career: hasSold,
    ledger: hasSold,
    reputation: shiftDone,
    quota: shiftDone,
    contracts: shiftDone,
  };
}
