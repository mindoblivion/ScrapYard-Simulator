import { useMemo, useState } from 'react';
import { ArrowRight, BadgeCheck, Lock, Sparkles, X } from 'lucide-react';
import {
  UPGRADE_TRACKS,
  YARD_RANKS,
  getContractProgress,
  getUpgradeCost,
  getUpgradeEffects,
  getYardLevel,
  isContractComplete,
} from '../sim/progression';
import { useGameStore } from '../sim/store';

type CareerTab = 'contracts' | 'upgrades' | 'career';

function formatMoney(value: number): string {
  return `$${Math.round(value).toLocaleString('en-US')}`;
}

export function ContractsSheet() {
  const [tab, setTab] = useState<CareerTab>('contracts');

  const open = useGameStore((s) => s.contractsModalOpen);
  const setOpen = useGameStore((s) => s.setContractsModalOpen);
  const progression = useGameStore((s) => s.progression);
  const cash = useGameStore((s) => s.cash);
  const xp = useGameStore((s) => s.xp);
  const reputation = useGameStore((s) => s.reputation);
  const claimContract = useGameStore((s) => s.claimContract);
  const refreshContracts = useGameStore((s) => s.refreshContracts);
  const buyUpgrade = useGameStore((s) => s.buyUpgrade);

  const levelInfo = useMemo(() => getYardLevel(xp), [xp]);
  const effects = useMemo(() => getUpgradeEffects(progression.upgrades), [progression.upgrades]);
  const readyCount = progression.contracts.filter(
    (contract) => !contract.claimed && isContractComplete(contract, progression.stats)
  ).length;
  const allClaimed =
    progression.contracts.length > 0 && progression.contracts.every((c) => c.claimed);

  if (!open) return null;

  return (
    <div className="modal-backdrop">
      <div className="modal-card career-card">
        <div className="modal-header">
          <div>
            <h2>CAREER BOARD & YARD UPGRADES</h2>
            <p className="modal-sub">Stage 5 · Phase 5A — Contracts, ranks & equipment</p>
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
          <button
            type="button"
            className={`tab-btn ${tab === 'contracts' ? 'active' : ''}`}
            onClick={() => setTab('contracts')}
          >
            Contracts {readyCount > 0 ? `(${readyCount})` : ''}
          </button>
          <button
            type="button"
            className={`tab-btn ${tab === 'upgrades' ? 'active' : ''}`}
            onClick={() => setTab('upgrades')}
          >
            Upgrades
          </button>
          <button
            type="button"
            className={`tab-btn ${tab === 'career' ? 'active' : ''}`}
            onClick={() => setTab('career')}
          >
            Career
          </button>
        </div>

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
                {Math.round((effects.stripperYieldMultiplier - 1) * 100)}% · Purity +
                {effects.foundryPurityBonusPct}%
              </span>
            </div>

            <div className="upgrade-list">
              {UPGRADE_TRACKS.map((track) => {
                const tier = progression.upgrades[track.id];
                const maxed = tier >= track.maxTier;
                const cost = getUpgradeCost(track.id, tier);
                return (
                  <div key={track.id} className={`upgrade-card ${maxed ? 'maxed' : ''}`}>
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

                    <button
                      type="button"
                      className="career-claim-btn upgrade-buy-btn"
                      disabled={maxed || cash < cost}
                      onClick={() => buyUpgrade(track.id)}
                    >
                      {maxed ? (
                        <>
                          <Lock size={14} /> MAX TIER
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
