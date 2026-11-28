import { useState } from 'react';
import { CheckCircle2, Coins, ListChecks, Wrench, X } from 'lucide-react';
import { useGameStore } from '../sim/store';
import {
  UPGRADE_DEFS,
  contractProgress,
  emptyCounters,
  upgradeCost,
} from '../sim/progression';

export function ContractBoard() {
  const open = useGameStore((s) => s.contractBoardOpen);
  const setOpen = useGameStore((s) => s.setContractBoardOpen);
  const progression = useGameStore((s) => s.progression);
  const cash = useGameStore((s) => s.cash);
  const totalKgSold = useGameStore((s) => s.totalKgSold);
  const totalSalesCount = useGameStore((s) => s.totalSalesCount);
  const claimContract = useGameStore((s) => s.claimContract);
  const buyUpgrade = useGameStore((s) => s.buyUpgrade);

  const [tab, setTab] = useState<'jobs' | 'upgrades'>('jobs');

  if (!open) return null;

  const counters = {
    ...emptyCounters(),
    kgSold: totalKgSold,
    sales: totalSalesCount,
    ...progression.stats,
  };

  return (
    <div className="modal-backdrop">
      <div className="modal-card">
        <div className="modal-header">
          <div>
            <h2>YARD JOBS & MACHINE UPGRADES</h2>
            <p className="modal-sub">
              Complete jobs for cash & reputation, then reinvest in the yard.
            </p>
          </div>
          <button
            type="button"
            className="modal-close-btn"
            onClick={() => setOpen(false)}
            aria-label="Close jobs board"
          >
            <X size={20} />
          </button>
        </div>

        <div className="tab-row" style={{ gridTemplateColumns: 'repeat(2, 1fr)' }}>
          <button
            type="button"
            className={`tab-btn ${tab === 'jobs' ? 'active' : ''}`}
            onClick={() => setTab('jobs')}
          >
            <ListChecks size={14} /> Jobs
          </button>
          <button
            type="button"
            className={`tab-btn ${tab === 'upgrades' ? 'active' : ''}`}
            onClick={() => setTab('upgrades')}
          >
            <Wrench size={14} /> Upgrades
          </button>
        </div>

        {tab === 'jobs' ? (
          <div className="price-list">
            <div className="job-cycle-label">JOB SET #{progression.cycle}</div>
            {progression.contracts.map((contract) => {
              const done = contractProgress(contract, counters, progression.baseline);
              const complete = done >= contract.target;
              const pct = Math.min(100, (done / contract.target) * 100);
              return (
                <div
                  key={contract.id}
                  className={`job-card ${contract.claimed ? 'claimed' : ''}`}
                >
                  <div className="job-body">
                    <strong>{contract.title}</strong>
                    <div className="job-progress">
                      <div
                        className="job-progress-fill"
                        style={{ width: `${contract.claimed ? 100 : pct}%` }}
                      />
                    </div>
                    <small className="tabular">
                      {contract.claimed
                        ? 'Paid out'
                        : `${done.toFixed(done % 1 === 0 ? 0 : 1)} / ${contract.target}`}
                    </small>
                  </div>
                  <div className="job-reward">
                    <span className="tabular job-cash">
                      <Coins size={13} /> ${contract.rewardCash}
                    </span>
                    <span className="clue-muted">+{contract.rewardRep} REP</span>
                    <button
                      type="button"
                      className="menu-btn primary job-claim-btn"
                      disabled={contract.claimed || !complete}
                      onClick={() => claimContract(contract.id)}
                    >
                      {contract.claimed ? (
                        <CheckCircle2 size={16} />
                      ) : (
                        <span>{complete ? 'CLAIM' : 'OPEN'}</span>
                      )}
                    </button>
                  </div>
                </div>
              );
            })}
            <p className="controls-hint">
              Claim all three jobs to unlock the next, tougher set.
            </p>
          </div>
        ) : (
          <div className="price-list">
            {UPGRADE_DEFS.map((def) => {
              const level = progression.upgrades[def.id] ?? 0;
              const maxed = level >= def.maxLevel;
              const cost = upgradeCost(def, level);
              const affordable = cash >= cost;
              return (
                <div key={def.id} className="upgrade-row">
                  <div className="job-body">
                    <strong>{def.name}</strong>
                    <small>{def.description}</small>
                    <div className="level-pips" aria-label={`Level ${level} of ${def.maxLevel}`}>
                      {Array.from({ length: def.maxLevel }).map((_, i) => (
                        <span key={i} className={`level-pip ${i < level ? 'filled' : ''}`} />
                      ))}
                    </div>
                  </div>
                  <button
                    type="button"
                    className="menu-btn primary job-claim-btn"
                    disabled={maxed || !affordable}
                    onClick={() => buyUpgrade(def.id)}
                  >
                    {maxed ? 'MAX' : `$${cost}`}
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
