import { useMemo } from 'react';
import {
  ArrowRight,
  BadgeCheck,
  CircleDollarSign,
  Lock,
  Sparkles,
  Users,
  X,
} from 'lucide-react';
import {
  GOAL_LADDER,
  UPGRADE_TRACKS,
  YARD_RANKS,
  formatGoalProgress,
  getContractProgress,
  getGoalProgress,
  getNextGoal,
  getUnlockingGoal,
  getUpgradeCost,
  getUpgradeEffects,
  getYardLevel,
  isContractComplete,
  isGoalComplete,
  isTrackUnlocked,
  type CareerTab,
} from '../sim/progression';
import { CREW_ROLES, getCrewEffects, getHireCost } from '../sim/crew';
import { useGameStore } from '../sim/store';

function formatMoney(value: number): string {
  return `$${Math.round(value).toLocaleString('en-US')}`;
}

export function ContractsSheet() {
  const tab = useGameStore((s) => s.careerTab);
  const setTab = useGameStore((s) => s.setCareerTab);

  const open = useGameStore((s) => s.contractsModalOpen);
  const setOpen = useGameStore((s) => s.setContractsModalOpen);
  const progression = useGameStore((s) => s.progression);
  const crew = useGameStore((s) => s.crew);
  const cash = useGameStore((s) => s.cash);
  const xp = useGameStore((s) => s.xp);
  const reputation = useGameStore((s) => s.reputation);
  const dayNumber = useGameStore((s) => s.dayNumber);
  const claimContract = useGameStore((s) => s.claimContract);
  const claimGoal = useGameStore((s) => s.claimGoal);
  const hireCrew = useGameStore((s) => s.hireCrew);
  const refreshContracts = useGameStore((s) => s.refreshContracts);
  const buyUpgrade = useGameStore((s) => s.buyUpgrade);

  const levelInfo = useMemo(() => getYardLevel(xp), [xp]);
  const effects = useMemo(() => getUpgradeEffects(progression.upgrades), [progression.upgrades]);
  const crewEffects = useMemo(() => getCrewEffects(crew), [crew]);
  const readyCount = progression.contracts.filter(
    (contract) => !contract.claimed && isContractComplete(contract, progression.stats)
  ).length;
  const allClaimed =
    progression.contracts.length > 0 && progression.contracts.every((c) => c.claimed);
  const nextGoal = getNextGoal(progression.claimedGoals);
  const goalsReady = nextGoal
    ? isGoalComplete(nextGoal, progression.stats, xp)
    : false;
  const claimedGoalCount = progression.claimedGoals.length;

  if (!open) return null;

  const tabs: Array<{ id: CareerTab; label: string }> = [
    { id: 'goals', label: goalsReady ? 'Goals (1)' : 'Goals' },
    { id: 'contracts', label: readyCount > 0 ? `Contracts (${readyCount})` : 'Contracts' },
    { id: 'upgrades', label: 'Upgrades' },
    { id: 'crew', label: 'Crew' },
    { id: 'career', label: 'Career' },
  ];

  return (
    <div className="modal-backdrop">
      <div className="modal-card career-card">
        <div className="modal-header">
          <div>
            <h2>YARD GOALS, UPGRADES & CREW</h2>
            <p className="modal-sub">Stage 6 · Phase 6A–6C — Career spine, equipment & staff</p>
          </div>
          <button
            type="button"
            className="modal-close-btn"
            onClick={() => setOpen(false)}
            aria-label="Close career board"
          >
            <X size={20} />
          </button>
        </div>

        <div className="career-rank-strip">
          <div className="career-level-badge">
            <span>LEVEL</span>
            <strong>{levelInfo.level}</strong>
          </div>
          <div className="career-rank-main">
            <div className="career-rank-title">
              <strong>{levelInfo.title}</strong>
              <span className="tabular">
                {levelInfo.isMax
                  ? 'MAX RANK'
                  : `${levelInfo.xpIntoLevel} XP · ${levelInfo.xpForNext} to ${levelInfo.nextTitle}`}
              </span>
            </div>
            <div className="career-progress-track">
              <div
                className="career-progress-fill"
                style={{ width: `${levelInfo.progressPct}%` }}
              />
            </div>
          </div>
          <div className="career-level-badge alt">
            <span>REP</span>
            <strong>{reputation}</strong>
          </div>
        </div>

        <div className="tab-row career-tabs">
          {tabs.map((entry) => (
            <button
              key={entry.id}
              type="button"
              className={`tab-btn ${tab === entry.id ? 'active' : ''}`}
              onClick={() => setTab(entry.id)}
            >
              {entry.label}
            </button>
          ))}
        </div>

        {tab === 'goals' && (
          <div className="career-panel">
            <div className="career-panel-head">
              <span>
                Career spine · {claimedGoalCount}/{GOAL_LADDER.length} goals paid
              </span>
              {nextGoal && (
                <span className="career-effect-summary">
                  Next: {nextGoal.title} ·{' '}
                  {formatGoalProgress(
                    nextGoal,
                    getGoalProgress(nextGoal, progression.stats, xp)
                  )}
                </span>
              )}
            </div>

            <div className="goal-list">
              {GOAL_LADDER.map((goal) => {
                const claimed = progression.claimedGoals.includes(goal.id);
                const complete = isGoalComplete(goal, progression.stats, xp);
                const progress = getGoalProgress(goal, progression.stats, xp);
                const pct = Math.min(100, Math.round((progress / goal.target) * 100));
                const isNext = nextGoal?.id === goal.id;
                const unlocking = goal.unlockTrack
                  ? UPGRADE_TRACKS.find((t) => t.id === goal.unlockTrack)
                  : null;
                return (
                  <div
                    key={goal.id}
                    className={`goal-card ${claimed ? 'claimed' : complete ? 'ready' : ''} ${
                      isNext ? 'next' : ''
                    }`}
                  >
                    <div className="contract-head">
                      <div>
                        <strong>{goal.title}</strong>
                        <p>{goal.detail}</p>
                      </div>
                      {claimed ? (
                        <span className="contract-status claimed">
                          <BadgeCheck size={14} /> PAID
                        </span>
                      ) : complete ? (
                        <span className="contract-status ready">READY</span>
                      ) : isNext ? (
                        <span className="contract-status">UP NEXT</span>
                      ) : (
                        <span className="contract-status locked">LATER</span>
                      )}
                    </div>

                    <div className="career-progress-track slim">
                      <div className="career-progress-fill" style={{ width: `${pct}%` }} />
                    </div>
                    <div className="contract-progress-row tabular">
                      <span>{formatGoalProgress(goal, progress)}</span>
                      <span>{pct}%</span>
                    </div>

                    {unlocking && (
                      <div className="goal-unlock-chip">
                        <Lock size={12} /> Unlocks {unlocking.name}
                      </div>
                    )}

                    <div className="contract-rewards">
                      <span className="reward-cash">+{formatMoney(goal.rewardCash)}</span>
                      <span>+{goal.rewardXp} XP</span>
                      <span>+{goal.rewardRep} REP</span>
                      <button
                        type="button"
                        className="career-claim-btn"
                        disabled={!complete || claimed}
                        onClick={() => claimGoal(goal.id)}
                      >
                        {claimed ? 'Claimed' : 'Claim'}
                        {!claimed && <ArrowRight size={14} />}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {tab === 'contracts' && (
          <div className="career-panel">
            <div className="career-panel-head">
              <span>
                Board posted day {progression.contractBoardDay} · {progression.contracts.length}{' '}
                jobs
              </span>
              {allClaimed && (
                <button
                  type="button"
                  className="career-mini-btn"
                  onClick={() => refreshContracts()}
                >
                  <Sparkles size={14} />
                  New Board
                </button>
              )}
            </div>

            <div className="contract-list">
              {progression.contracts.map((contract) => {
                const progress = getContractProgress(contract, progression.stats);
                const complete = isContractComplete(contract, progression.stats);
                const pct = Math.min(100, Math.round((progress / contract.target) * 100));
                return (
                  <div
                    key={contract.id}
                    className={`contract-card ${contract.claimed ? 'claimed' : complete ? 'ready' : ''}`}
                  >
                    <div className="contract-head">
                      <div>
                        <strong>{contract.title}</strong>
                        <p>{contract.detail}</p>
                      </div>
                      {contract.claimed ? (
                        <span className="contract-status claimed">
                          <BadgeCheck size={14} /> PAID
                        </span>
                      ) : complete ? (
                        <span className="contract-status ready">READY</span>
                      ) : (
                        <span className="contract-status">OPEN</span>
                      )}
                    </div>

                    <div className="career-progress-track slim">
                      <div
                        className="career-progress-fill"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <div className="contract-progress-row tabular">
                      <span>
                        {progress.toFixed(1)} / {contract.target}
                      </span>
                      <span>{pct}%</span>
                    </div>

                    <div className="contract-rewards">
                      <span className="reward-cash">+{formatMoney(contract.rewardCash)}</span>
                      <span>+{contract.rewardXp} XP</span>
                      <span>+{contract.rewardRep} REP</span>
                      <button
                        type="button"
                        className="career-claim-btn"
                        disabled={!complete || contract.claimed}
                        onClick={() => claimContract(contract.id)}
                      >
                        {contract.claimed ? 'Claimed' : 'Claim'}
                        {!contract.claimed && <ArrowRight size={14} />}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {tab === 'upgrades' && (
          <div className="career-panel">
            <div className="career-panel-head">
              <span>Balance {formatMoney(cash)}</span>
              <span className="career-effect-summary">
                Sales +{Math.round((effects.saleMultiplier - 1) * 100)}% · Wire +
                {Math.round((effects.stripperYieldMultiplier - 1) * 100)}% · Bales +
                {effects.balerQualityBonusPct} · Crush +
                {effects.crusherRecoveryBonusPct.toFixed(1)}% · Purity +
                {effects.foundryPurityBonusPct}%
              </span>
            </div>

            <div className="upgrade-list">
              {UPGRADE_TRACKS.map((track) => {
                const tier = progression.upgrades[track.id];
                const maxed = tier >= track.maxTier;
                const cost = getUpgradeCost(track.id, tier);
                const unlocked = isTrackUnlocked(track.id, progression.claimedGoals);
                const gateGoal = unlocked ? null : getUnlockingGoal(track.id);
                return (
                  <div
                    key={track.id}
                    className={`upgrade-card ${maxed ? 'maxed' : ''} ${
                      unlocked ? '' : 'locked'
                    }`}
                  >
                    <div className="upgrade-head">
                      <div>
                        <strong>{track.name}</strong>
                        <p>{track.description}</p>
                      </div>
                      <span className="upgrade-tier tabular">
                        {tier}/{track.maxTier}
                      </span>
                    </div>

                    <div className="upgrade-pips">
                      {Array.from({ length: track.maxTier }).map((_, index) => (
                        <span
                          key={index}
                          className={`upgrade-pip ${index < tier ? 'filled' : ''}`}
                        />
                      ))}
                    </div>

                    <div className="upgrade-effect-row">
                      <span>Now: {track.effectLabel(tier)}</span>
                      {!maxed && <span>Next: {track.effectLabel(tier + 1)}</span>}
                    </div>

                    {!unlocked && (
                      <div className="goal-unlock-chip">
                        <Lock size={12} /> Complete “{gateGoal?.title ?? 'yard goal'}” to unlock
                      </div>
                    )}

                    <button
                      type="button"
                      className="career-claim-btn upgrade-buy-btn"
                      disabled={maxed || !unlocked || cash < cost}
                      onClick={() => buyUpgrade(track.id)}
                    >
                      {maxed ? (
                        <>
                          <Lock size={14} /> MAX TIER
                        </>
                      ) : !unlocked ? (
                        <>
                          <Lock size={14} /> LOCKED
                        </>
                      ) : (
                        <>UPGRADE · {formatMoney(cost)}</>
                      )}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {tab === 'crew' && (
          <div className="career-panel">
            <div className="career-panel-head">
              <span>
                <Users size={13} /> {crewEffects.totalHands} hands on staff · {formatMoney(cash)}
              </span>
              <span className="career-effect-summary">
                +{crewEffects.scalePayoutBonusPct}% scale ·{' '}
                {Math.round((1 - crewEffects.serviceCostMultiplier) * 100)}% cheaper service · +
                {crewEffects.deliveryItemBonus} lot piece
                {crewEffects.deliveryItemBonus === 1 ? '' : 's'}
              </span>
            </div>

            <div className="crew-list">
              {CREW_ROLES.map((role) => {
                const hands = crew.hands[role.id] ?? 0;
                const full = hands >= role.maxHands;
                const cost = getHireCost(role.id, hands);
                return (
                  <div key={role.id} className={`upgrade-card crew-card ${full ? 'maxed' : ''}`}>
                    <div className="upgrade-head">
                      <div>
                        <strong>{role.name}</strong>
                        <p>{role.description}</p>
                      </div>
                      <span className="upgrade-tier tabular">
                        {hands}/{role.maxHands}
                      </span>
                    </div>

                    <div className="upgrade-pips">
                      {Array.from({ length: role.maxHands }).map((_, index) => (
                        <span
                          key={index}
                          className={`upgrade-pip ${index < hands ? 'filled' : ''}`}
                        />
                      ))}
                    </div>

                    <div className="upgrade-effect-row">
                      <span>Now: {role.effectLabel(hands)}</span>
                      {!full && <span>Next: {role.effectLabel(hands + 1)}</span>}
                    </div>

                    <button
                      type="button"
                      className="career-claim-btn upgrade-buy-btn"
                      disabled={full || cash < cost}
                      onClick={() => hireCrew(role.id)}
                    >
                      {full ? (
                        <>
                          <CircleDollarSign size={14} /> FULLY STAFFED
                        </>
                      ) : (
                        <>HIRE · {formatMoney(cost)}</>
                      )}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {tab === 'career' && (
          <div className="career-panel">
            <div className="career-stat-grid">
              <div>
                <span>LIFETIME EARNINGS</span>
                <strong>{formatMoney(progression.stats.earnings)}</strong>
              </div>
              <div>
                <span>SCRAP SOLD</span>
                <strong>{progression.stats.kgSold.toFixed(1)} kg</strong>
              </div>
              <div>
                <span>PIECES SOLD</span>
                <strong>{progression.stats.piecesSold}</strong>
              </div>
              <div>
                <span>DELIVERIES BOUGHT</span>
                <strong>{progression.stats.deliveriesPurchased}</strong>
              </div>
              <div>
                <span>VEHICLES BOUGHT</span>
                <strong>{progression.stats.vehiclesAcquired}</strong>
              </div>
              <div>
                <span>PARTS PULLED</span>
                <strong>{progression.stats.partsDismantled}</strong>
              </div>
              <div>
                <span>SHELLS CRUSHED</span>
                <strong>{progression.stats.shellsCrushed}</strong>
              </div>
              <div>
                <span>INGOTS CAST</span>
                <strong>{progression.stats.ingotsCast}</strong>
              </div>
              <div>
                <span>CONTRACTS PAID</span>
                <strong>{progression.stats.contractsCompleted}</strong>
              </div>
              <div>
                <span>GOALS PAID</span>
                <strong>
                  {progression.stats.goalsCompleted}/{GOAL_LADDER.length}
                </strong>
              </div>
              <div>
                <span>CREW HANDS</span>
                <strong>{crewEffects.totalHands}</strong>
              </div>
              <div>
                <span>YARD DAY</span>
                <strong>{dayNumber}</strong>
              </div>
            </div>

            <h3 className="career-section-title">YARD RANK LADDER</h3>
            <div className="rank-ladder">
              {YARD_RANKS.map((rank) => {
                const achieved = xp >= rank.xpRequired;
                const current = rank.level === levelInfo.level;
                return (
                  <div
                    key={rank.level}
                    className={`rank-row ${current ? 'current' : ''} ${achieved ? 'achieved' : ''}`}
                  >
                    <span className="rank-level">LVL {rank.level}</span>
                    <strong>{rank.title}</strong>
                    <span className="tabular">
                      {achieved ? 'UNLOCKED' : `${rank.xpRequired} XP`}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
