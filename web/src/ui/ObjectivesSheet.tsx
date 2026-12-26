import { useMemo } from 'react';
import { ChevronRight, Lock, Target, Trophy, X } from 'lucide-react';
import { CAMPAIGN_COMPLETE_NEXT, getActiveObjective, getNextObjective, getObjectiveChain, objectiveAmountLabel } from '../sim/objectives';
import { fmtKg } from './units';
import { computeMetrics } from '../sim/progression';
import { useGameStore } from '../sim/store';
import { applyPayout, awardXp } from '../sim/difficulty';
import { AnimatedSheet } from './AnimatedSheet';
import { tx, useT } from '../i18n/strings';

/**
 * The campaign spine: one chapter at a time, one target at a time.
 *
 * Unlike daily jobs (which rotate and are optional), this is the through-line a
 * new player follows. It always highlights exactly one active objective and
 * shows the rest of the chapter greyed out ahead of it.
 */
export function ObjectivesSheet() {
  const t = useT();
  const open = useGameStore((s) => s.objectivesOpen);
  const setObjectivesOpen = useGameStore((s) => s.setObjectivesOpen);
  const setCareerModalOpen = useGameStore((s) => s.setCareerModalOpen);

  // Metrics inputs — same selectors the achievements sheet uses.
  const totalKgSold = useGameStore((s) => s.totalKgSold);
  const totalSalesCount = useGameStore((s) => s.totalSalesCount);
  const lifetimeStats = useGameStore((s) => s.lifetimeStats);
  const xp = useGameStore((s) => s.xp);
  const cash = useGameStore((s) => s.cash);
  const difficulty = useGameStore((s) => s.difficulty);
  const dayNumber = useGameStore((s) => s.dayNumber);
  const wire = useGameStore((s) => s.wireStripper.totalProcessedKg);
  const bales = useGameStore((s) => s.hydraulicBaler.totalBalesProduced);
  const shells = useGameStore((s) => s.vehicleCrusher.totalShellsCrushed);
  const batches = useGameStore((s) => s.foundry.totalBatchesCompleted);
  const upgrades = useGameStore((s) => s.upgrades);
  const claimed = useGameStore((s) => s.claimedObjectives);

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
    [totalKgSold, totalSalesCount, dayNumber, cash, xp, wire, bales, shells, batches, upgrades, lifetimeStats]
  );

  const claimedIds = useMemo(() => claimed.map((c) => c.id), [claimed]);
  const chain = useMemo(() => getObjectiveChain(metrics, claimedIds), [metrics, claimedIds]);
  const active = useMemo(() => getActiveObjective(metrics, claimedIds), [metrics, claimedIds]);
  const next = useMemo(() => getNextObjective(metrics, claimedIds), [metrics, claimedIds]);

  const doneCount = chain.filter((o) => o.claimed).length;

  // Group by chapter, preserving author order.
  const chapters = useMemo(() => {
    const map = new Map<number, typeof chain>();
    for (const view of chain) {
      const list = map.get(view.def.chapter) ?? [];
      list.push(view);
      map.set(view.def.chapter, list);
    }
    return [...map.entries()].sort((a, b) => a[0] - b[0]);
  }, [chain]);

  const activeChapter = active?.def.chapter ?? null;

  return (
    <AnimatedSheet
      open={open}
      topLayer
      sheetClassName="negotiation-sheet objectives-sheet"
      renderContent={() => (
        <div data-testid="objectives-sheet">
          <div className="modal-header">
            <div>
              <div className="customer-badge-row">
                <span className="career-status-pill">
                  <Target size={12} /> {t('objectives.badge')}
                </span>
                <span className="patience-pill tabular">
                  {t('objectives.completeCount', { done: doneCount, total: chain.length })}
                </span>
              </div>
              <h2>{t('objectives.title')}</h2>
              <p className="modal-sub">{t('objectives.sub')}</p>
            </div>
            <button
              type="button"
              className="modal-close-btn"
              onClick={() => setObjectivesOpen(false)}
              aria-label={tx("Close objectives")}
            >
              <X size={20} />
            </button>
          </div>

          {active ? (
            <div className="objective-active" data-testid="objective-active">
              <div className="objective-active-top">
                <span className="objective-active-tag">NOW · {active.def.chapterTitle}</span>
                <span className="objective-active-reward tabular">
                  +${applyPayout(active.def.rewardCash, difficulty)} · +{awardXp(active.def.rewardXp, difficulty)} XP
                </span>
              </div>
              <strong className="objective-active-title">{tx(active.def.title)}</strong>
              <span className="objective-active-desc">{tx(active.def.description)}</span>
              <div className="contract-bar" style={{ marginTop: 8 }}>
                <div
                  className="contract-bar-fill"
                  style={{ width: `${Math.round(active.progress * 100)}%` }}
                />
              </div>
              <span className="objective-active-pct tabular">
                {active.done
                  ? tx("Ready to bank — keep playing")
                  : `${objectiveAmountLabel(active.def, active.have, fmtKg)} · ${Math.round(active.progress * 100)}%`}
              </span>
              {next && (
                <span className="objective-active-desc" data-testid="objective-then">
                  {tx("Then: {0}", [tx(next.def.title)])}
                </span>
              )}
            </div>
          ) : (
            <div className="objective-active complete">
              <Trophy size={18} />
              <div>
                <strong>{tx("Campaign complete")}</strong>
                <span>{tx("Every objective banked. The yard is yours.")}</span>
              <span>{tx(CAMPAIGN_COMPLETE_NEXT)}</span>
              </div>
            </div>
          )}

          <div className="objective-chapters">
            {chapters.map(([chapter, views]) => {
              const chapterDone = views.every((v) => v.claimed);
              const isActiveChapter = chapter === activeChapter;
              return (
                <div
                  key={chapter}
                  className={`objective-chapter${chapterDone ? ' done' : ''}${
                    isActiveChapter ? ' active' : ''
                  }`}
                >
                  <div className="objective-chapter-head">
                    <span className="objective-chapter-num tabular">
                      {chapterDone ? <Trophy size={12} /> : `CH ${chapter}`}
                    </span>
                    <strong>{views[0].def.chapterTitle}</strong>
                  </div>
                  <div className="objective-rungs">
                    {views.map((v) => {
                      const isActive = active?.def.id === v.def.id;
                      return (
                        <div
                          key={v.def.id}
                          className={`objective-rung${v.claimed ? ' claimed' : ''}${
                            isActive ? ' current' : ''
                          }${!v.claimed && !isActive ? ' locked' : ''}`}
                        >
                          <span className="objective-rung-mark">
                            {v.claimed ? (
                              <Trophy size={12} />
                            ) : v.done ? (
                              <ChevronRight size={12} />
                            ) : (
                              <Lock size={11} />
                            )}
                          </span>
                          <div className="objective-rung-body">
                            <span className="objective-rung-title">{tx(v.def.title)}</span>
                            {isActive && !v.done && (
                              <div className="contract-bar" style={{ marginTop: 5 }}>
                                <div
                                  className="contract-bar-fill"
                                  style={{ width: `${Math.round(v.progress * 100)}%` }}
                                />
                              </div>
                            )}
                          </div>
                          <span className="objective-rung-reward tabular">
                            +${applyPayout(v.def.rewardCash, difficulty)}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>

          <button
            type="button"
            className="career-jobs-link"
            onClick={() => {
              setObjectivesOpen(false);
              setCareerModalOpen(true);
            }}
          >
            <Trophy size={15} />
            <span>{tx("View career rank & payout bonus")}</span>
          </button>
        </div>
      )}
    />
  );
}
