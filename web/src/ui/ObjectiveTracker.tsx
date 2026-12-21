import { useMemo } from 'react';
import { Target } from 'lucide-react';
import { MATERIAL_REGISTRY } from '../sim/materials';
import { getActiveObjective, objectiveAmountLabel } from '../sim/objectives';
import { computeMetrics } from '../sim/progression';
import { hudUnlocks } from '../sim/hudUnlocks';
import { pickPriorityContract, type MillContract } from '../sim/simulatorSystems';
import { useGameStore } from '../sim/store';
import { shiftQuotaTargets, shiftStars } from '../sim/yardRank';
import { fmtKg } from './units';
import { tx, useLang } from '../i18n/strings';
import './juiceV1.css';

/**
 * Compact always-on HUD chip showing the current objective and its progress.
 * Self-contained (owns its own selectors) so the ~1/s metric churn re-renders
 * this small chip, not the whole TouchHud. Tapping opens the campaign sheet.
 */
export function ObjectiveTracker() {
  useLang();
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
  const contracts = useGameStore((s) => s.contracts);
  const priorityContract = useMemo(() => pickPriorityContract(contracts), [contracts]);

  const metrics = useMemo(
    () =>
      computeMetrics({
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
      }),
    [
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
    ]
  );

  // Day one shows the objective alone; quota stars and mill orders arrive
  // with the second shift (see sim/hudUnlocks.ts).
  const unlocks = useMemo(() => hudUnlocks(metrics), [metrics]);

  const active = useMemo(() => getActiveObjective(metrics, claimed.map((c) => c.id)), [
    metrics,
    claimed,
  ]);
  // Campaign finished: the chip stays as the shift-quota / contract
  // readout (it used to vanish with the last objective, taking the
  // quota stars with it and leaving the endgame with no next step).

  const pct = active ? Math.round(active.progress * 100) : 0;

  return (
    <button
      type="button"
      className={`objective-chip${active?.done ? ' ready' : ''}`}
      onClick={() => setObjectivesOpen(true)}
      aria-label={
        active
          ? tx("Current objective: {0}. {1}% complete. Open campaign.", [active.def.title, pct])
          : tx("Open campaign and contracts.")
      }
      data-testid="objective-chip"
    >
      <span className="objective-chip-icon">
        <Target size={13} />
      </span>
      <span className="objective-chip-body">
        {active ? (
          <>
            <span className="objective-chip-title">{tx(active.def.title)}</span>
            <span className="objective-chip-quota tabular" data-testid="objective-amount">
              {objectiveAmountLabel(active.def, active.have, fmtKg)}
            </span>
            <span className="objective-chip-track">
              <span
                className="objective-chip-fill"
                style={{ width: `${active.done ? 100 : pct}%` }}
              />
            </span>
          </>
        ) : (
          <span className="objective-chip-title">{tx("Campaign complete")}</span>
        )}
        {unlocks.quota && <QuotaLine gross={shiftGross} day={dayNumber} />}
        {unlocks.contracts && priorityContract && <ContractLine contract={priorityContract} />}
      </span>
      {active && (
        <span className="objective-chip-pct tabular">
          {active.done ? tx("BANK") : `${pct}%`}
        </span>
      )}
    </button>
  );
}

/** One line under the objective: this shift's sales vs the next quota star. */
function QuotaLine({ gross, day }: { gross: number; day: number }) {
  useLang();
  const recentGross = useGameStore((s) => s.yardRank.recentGross ?? []);
  const stars = shiftStars(gross, day, recentGross);
  const targets = shiftQuotaTargets(day, recentGross);
  const next = stars < 3 ? targets[stars as 0 | 1 | 2] : null;
  return (
    <span className="objective-chip-quota tabular" data-testid="quota-line">
      <span className="q-stars" aria-label={tx("{0} of 3 quota stars this shift", [stars])}>
        {'★'.repeat(stars)}
        <span className="q-off">{'★'.repeat(3 - stars)}</span>
      </span>{' '}
      ${Math.floor(gross)}
      {next !== null ? ` / $${next}` : tx(" · max")}
    </span>
  );
}

function ContractLine({ contract }: { contract: MillContract }) {
  useLang();
  const mat = MATERIAL_REGISTRY[contract.targetGrade]?.shortLabel ?? contract.targetGrade;
  return (
    <span
      className={`objective-chip-contract tabular${contract.daysLeft <= 1 ? ' urgent' : ''}`}
      data-testid="contract-line"
    >
      {tx("Order: {0}/{1} {2} (+{3}% · {4}d)", [
        fmtKg(contract.deliveredKg, 0),
        fmtKg(contract.targetKg, 0),
        mat,
        contract.bonusPct,
        contract.daysLeft,
      ])}
    </span>
  );
}
