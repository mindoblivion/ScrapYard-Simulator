import { create } from 'zustand';
import { useGameStore } from '../sim/store';
import { needsSpendConfirm, type SpendKind } from '../sim/settingsModel';

/**
 * "Confirm big purchases" (Settings > Gameplay). Purchase buttons call
 * guardSpend(): small buys run at once; big ones (>= BIG_SPEND_THRESHOLD, or
 * any vehicle / machine purchase) open SpendConfirmDialog and run only on Buy.
 */
export interface PendingSpend {
  amount: number;
  /** Already-localized name of what is being bought. */
  label: string;
  run: () => void;
}

interface SpendConfirmState {
  pending: PendingSpend | null;
  ask: (p: PendingSpend) => void;
  confirm: () => void;
  cancel: () => void;
}

export const useSpendConfirm = create<SpendConfirmState>((set, get) => ({
  pending: null,
  ask: (p) => set({ pending: p }),
  confirm: () => {
    const p = get().pending;
    set({ pending: null });
    p?.run();
  },
  cancel: () => set({ pending: null }),
}));

/** Run `run` now, or ask first when the purchase is big and the setting is on. */
export function guardSpend(amount: number, kind: SpendKind, label: string, run: () => void): void {
  if (!needsSpendConfirm(amount, kind, useGameStore.getState().settings)) {
    run();
    return;
  }
  useSpendConfirm.getState().ask({ amount, label, run });
}
