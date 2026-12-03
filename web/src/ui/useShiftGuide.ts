import { useMemo } from 'react';
import { computeShiftChecklist, type ShiftChecklistStep } from '../sim/simulatorSystems';
import { useGameStore } from '../sim/store';

export interface ShiftGuideView {
  steps: ShiftChecklistStep[];
  active: ShiftChecklistStep | null;
  activeIndex: number;
  doneCount: number;
}

/**
 * The shift guide's checklist from live state. Shared by the HUD card, the
 * help sheet and the 3D objective beacon so they always agree. The forklift
 * position is read rounded to 1 m so driving does not re-render every frame.
 */
export function useShiftGuide(): ShiftGuideView {
  const totalSalesCount = useGameStore((s) => s.totalSalesCount);
  const items = useGameStore((s) => s.items);
  const purchaseHistoryCount = useGameStore((s) => s.purchaseHistory.length);
  const stripped = useGameStore((s) => s.wireStripper.totalProcessedKg);
  const bales = useGameStore((s) => s.hydraulicBaler.totalBalesProduced);
  const vehicles = useGameStore((s) => s.vehicleHistory.length);
  const ingots = useGameStore((s) => s.foundry.totalBatchesCompleted);
  const guideFlags = useGameStore((s) => s.guideFlags);
  const fx = useGameStore((s) => Math.round(s.forklift.position[0]));
  const fz = useGameStore((s) => Math.round(s.forklift.position[2]));

  return useMemo(() => {
    const steps = computeShiftChecklist({
      totalSalesCount,
      items,
      purchaseHistoryCount,
      wireStripperStrippedKg: stripped,
      hydraulicBalerTotalBales: bales,
      vehicleHistoryCount: vehicles,
      foundryIngotsProduced: ingots,
      guideFlags,
      forkliftPosition: [fx, 0, fz],
    });
    const activeIndex = steps.findIndex((st) => !st.done);
    return {
      steps,
      active: activeIndex >= 0 ? steps[activeIndex] : null,
      activeIndex,
      doneCount: steps.filter((st) => st.done).length,
    };
  }, [totalSalesCount, items, purchaseHistoryCount, stripped, bales, vehicles, ingots, guideFlags, fx, fz]);
}
