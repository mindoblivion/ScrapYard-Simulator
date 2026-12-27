import { useMemo } from 'react';
import { Target } from 'lucide-react';
import { MATERIAL_REGISTRY } from '../sim/materials';
import { getGoalBanner, objectiveAmountLabel } from '../sim/objectives';
import { useShiftGuide } from './useShiftGuide';
import { useInputMode } from './inputMode';
import { computeMetrics } from '../sim/progression';
import { hudUnlocks } from '../sim/hudUnlocks';
import { pickPriorityContract, type MillContract } from '../sim/simulatorSystems';
import { useGameStore } from '../sim/store';
import { shiftQuotaTargets, shiftStars } from '../sim/yardRank';
import { fmtKg } from './units';
import { tx, useLang } from '../i18n/strings';
import './juiceV1.css';

/**
 * Goal banner: compact always-on HUD chip showing the current aim and the
 * one next step toward it (see getGoalBanner in sim/objectives.ts). It stays
 * visible even if the guide card is dismissed or hints are off, so a player
 * on a phone always knows what to do next. Self-contained (owns its own
 * selectors) so the ~1/s metric churn re-renders this small chip, not the
 * whole TouchHud. Tapping opens the campaign sheet.
 */
/**
 * While the shift-guide card is on screen it already prints STEP x OF y, the
 * step label and its hint — exactly what this chip's AIM/NEXT/Then lines
 * repeat during the first shift. In that state the chip goes compact: only
 * the longer-term campaign aim (which the card does not show), no duplicate
 * step guidance eating the mobile HUD. Dismiss the card (or turn hints off)
 * and the full AIM/NEXT chip returns, so direction is never lost.
 */
export function trackerCompact(phase: string, guideCardVisible: boolean): boolean {
  return guideCardVisible && phase === 'first-shift';
}

export function ObjectiveTracker({ guideCardVisible = false }: { guideCardVisible?: boolean }) {
  useLang();
  const setObjectivesOpen = useGameStore((s) => s.setObjectivesOpen);
  const claimed = useGameStore((s) => s.claimedObjectives);
  const guide = useShiftGuide();
  const inputMode = useInputMode();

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

  const banner = useMemo(
    () =>
      getGoalBanner({
        metrics,
        claimedIds: claimed.map((c) => c.id),
        guideStep: guide.active,
        guideThenLabel: guide.steps[guide.activeIndex + 1]?.label ?? null,
      }),
    [metrics, claimed, guide]
  );
  const active = banner.active;
  const nextStep = inputMode === 'touch' ? banner.nextStepTouch : banner.nextStepKeys;
  const compact = trackerCompact(banner.phase, guideCardVisible);
  // Compact chip shows the campaign aim the guide card does not; with no
  // campaign objective left the card alone is the direction, so hide.
  if (compact && !active) return null;
  const aimText = compact && active ? active.def.title : banner.aim;
  // Campaign finished: the banner stays as the Legacy aim plus the
  // shift-quota / contract readout (it used to vanish with the last
  // objective, taking the quota stars with it).

  const pct = active ? Math.round(active.progress * 100) : 0;

  return (
    <button
      type="button"
      className={`objective-chip${active?.done ? ' ready' : ''}${compact ? ' compact' : ''}`}
      onClick={() => setObjectivesOpen(true)}
      aria-label={
        compact
          ? tx("Aim: {0}. Open campaign.", [tx(aimText)])
          : tx("Aim: {0}. Next: {1}. Open campaign.", [tx(banner.aim), tx(nextStep)])
      }
      data-testid="objective-chip"
    >
      <span className="objective-chip-icon">
        <Target size={13} />
      </span>
      <span className="objective-chip-body">
        <span className="goal-banner-aim" data-testid="goal-aim">
          <span className="goal-banner-tag">{tx("AIM")}</span>
          <span className="objective-chip-title">{tx(aimText)}</span>
        </span>
        {!compact && (
          <span className="goal-banner-next" data-testid="goal-next">
            <span className="goal-banner-tag">{tx("NEXT")}</span>
            <span className="goal-banner-next-text">{tx(nextStep)}</span>
          </span>
        )}
        {banner.phase === 'first-shift' && !compact ? (
          <span className="objective-chip-quota tabular" data-testid="goal-step-count">
            {tx("Step {0} of {1}", [guide.activeIndex + 1, guide.steps.length])}
          </span>
        ) : active ? (
          <>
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
        ) : null}
        {!compact && banner.thenTitle && (
          <span className="goal-banner-then" data-testid="goal-then">
            {tx("Then: {0}", [tx(banner.thenTitle)])}
          </span>
        )}
        {unlocks.quota && <QuotaLine gross={shiftGross} day={dayNumber} />}
        {unlocks.contracts && priorityContract && <ContractLine contract={priorityContract} />}
      </span>
      {banner.phase === 'campaign' && active && (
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
