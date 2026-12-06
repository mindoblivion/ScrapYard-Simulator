import { useMemo } from 'react';
import { Target } from 'lucide-react';
import { getActiveObjective } from '../sim/objectives';
import { computeMetrics } from '../sim/progression';
import { useGameStore } from '../sim/store';
import { shiftQuotaTargets, shiftStars } from '../sim/yardRank';
import './juiceV1.css';

/**
 * Compact always-on HUD chip showing the current objective and its progress.
 * Self-contained (owns its own selectors) so the ~1/s metric churn re-renders
 * this small chip, not the whole TouchHud. Tapping opens the campaign sheet.
 */
export function ObjectiveTracker() {
  const setObjectivesOpen = useGameStore((s) => s.setObjectivesOpen);
  const claimed = useGameStore((s) => s.claimedObjectives);

  const totalKgSold = useGameStore((s) => s.totalKgSold);
  const totalSalesCount = useGameStore((s) => s.totalSalesCount);
  const lifetimeStats = useGameStore((s) => s.lifetimeStats);
  const xp = useGameStore((s) => s.xp);
  const cash = useGameStore((s) => s.cash);
  const dayNumber = useGameStore((s) => s.dayNumber);
  const wire = useGameStore((s) => s.wireStripper.totalProcessedKg);
  const bales = useGameStore((s) => s.hydraulicBaler.totalBalesProduced);
  const shells = useGameStore((s) => s.vehicleCrusher.totalShellsCrushed);
  const batches = useGameStore((s) => s.foundry.totalBatchesCompleted);
  const upgrades = useGameStore((s) => s.upgrades);
  const shiftGross = useGameStore((s) => s.dailyStats.grossSales);

  const active = useMemo(() => {
    const metrics = computeMetrics({
      totalKgSold,
      totalSalesCount,
      dayNumber,
      cash,
      xp,
      wireStripper: { totalProcessedKg: wire },
      hydraulicBaler: { totalBalesProduced: bales },
      vehicleCrusher: { totalShellsCrushed: shells },
      foundry: { totalBatchesCompleted: batches },
      upgrades: upgrades as unknown as Record<string, number>,
      lifetimeStats,
    });
    return getActiveObjective(metrics, claimed.map((c) => c.id));
  }, [
    totalKgSold,
    totalSalesCount,
    dayNumber,
    cash,
    xp,
    wire,
    bales,
    shells,
    batches,
    upgrades,
    lifetimeStats,
    claimed,
  ]);

  // Nothing left to chase: the chip would just be noise.
  if (!active) return null;

  const pct = Math.round(active.progress * 100);

  return (
    <button
      type="button"
      className={`objective-chip${active.done ? ' ready' : ''}`}
      onClick={() => setObjectivesOpen(true)}
      aria-label={`Current objective: ${active.def.title}. ${pct}% complete. Open campaign.`}
      data-testid="objective-chip"
    >
      <span className="objective-chip-icon">
        <Target size={13} />
      </span>
      <span className="objective-chip-body">
        <span className="objective-chip-title">{active.def.title}</span>
        <span className="objective-chip-track">
          <span
            className="objective-chip-fill"
            style={{ width: `${active.done ? 100 : pct}%` }}
          />
        </span>
        <QuotaLine gross={shiftGross} day={dayNumber} />
      </span>
      <span className="objective-chip-pct tabular">
        {active.done ? 'BANK' : `${pct}%`}
      </span>
    </button>
  );
}

/** One line under the objective: this shift's sales vs the next quota star. */
function QuotaLine({ gross, day }: { gross: number; day: number }) {
  const stars = shiftStars(gross, day);
  const targets = shiftQuotaTargets(day);
  const next = stars < 3 ? targets[stars as 0 | 1 | 2] : null;
  return (
    <span className="objective-chip-quota tabular" data-testid="quota-line">
      <span className="q-stars" aria-label={`${stars} of 3 quota stars this shift`}>
        {'★'.repeat(stars)}
        <span className="q-off">{'★'.repeat(3 - stars)}</span>
      </span>{' '}
      ${Math.floor(gross)}
      {next !== null ? ` / $${next}` : ' · max'}
    </span>
  );
}
