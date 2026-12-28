import { tx, txAuto, useLang } from '../i18n/strings';
import { useMemo, useState } from 'react';
import { CalendarCheck, Lock, Trophy, X } from 'lucide-react';
import { useGameStore } from '../sim/store';
import { applyPayout, awardXp } from '../sim/difficulty';
import {
  ACHIEVEMENTS,
  achievementProgress,
  computeMetrics,
  dailyJobProgress,
} from '../sim/progression';
import { AnimatedSheet } from './AnimatedSheet';
import { useT } from '../i18n/strings';

/** Daily jobs (3 per in-game day) + achievements, opened from the pause menu. */
export function AchievementsSheet() {
  const t = useT();
  useLang();
  const open = useGameStore((s) => s.achievementsOpen);
  const [tab, setTab] = useState<'daily' | 'achievements'>('daily');
  const progression = useGameStore((s) => s.progression);
  // Re-render on the values metrics read
  const totalKgSold = useGameStore((s) => s.totalKgSold);
  const totalSalesCount = useGameStore((s) => s.totalSalesCount);
  const lifetimeStats = useGameStore((s) => s.lifetimeStats);
  const yardLedger = useGameStore((s) => s.yardLedger);
  const xp = useGameStore((s) => s.xp);
  const cash = useGameStore((s) => s.cash);
  const difficulty = useGameStore((s) => s.difficulty);
  const dayNumber = useGameStore((s) => s.dayNumber);
  const wire = useGameStore((s) => s.wireStripper.totalProcessedKg);
  const bales = useGameStore((s) => s.hydraulicBaler.totalBalesProduced);
  const shells = useGameStore((s) => s.vehicleCrusher.totalShellsCrushed);
  const batches = useGameStore((s) => s.foundry.totalBatchesCompleted);
  const upgrades = useGameStore((s) => s.upgrades);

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
        yardLedger,
      }),
    [totalKgSold, totalSalesCount, dayNumber, cash, xp, wire, bales, shells, batches, upgrades, lifetimeStats, yardLedger]
  );
  const unlocked = new Map(progression.achievements.map((a) => [a.id, a.day]));
  const close = () => useGameStore.getState().setAchievementsOpen(false);
  const jobs = progression.dailyJobs.day === dayNumber ? progression.dailyJobs.jobs : [];

  return (
    <AnimatedSheet
      open={open}
      topLayer
      sheetClassName="negotiation-sheet achievements-sheet"
      renderContent={() => (
        <div data-testid="achievements-sheet">
          <div className="modal-header">
            <div>
              <h2>{t('achievements.title')}</h2>
              <p className="modal-sub">{t('achievements.sub')}</p>
            </div>
            <button type="button" className="modal-close-btn" onClick={close} aria-label={tx("Close jobs and achievements")}>
              <X size={20} />
            </button>
          </div>
          <div className="tab-row">
            <button type="button" className={`tab-btn ${tab === 'daily' ? 'active' : ''}`} aria-pressed={tab === 'daily'} onClick={() => setTab('daily')}>
              <CalendarCheck size={13} />{' '}
              {t('achievements.dayJobs', {
                day: dayNumber,
                done: jobs.filter((j) => j.completed).length,
                total: jobs.length,
              })}
            </button>
            <button
              type="button"
              className={`tab-btn ${tab === 'achievements' ? 'active' : ''}`} aria-pressed={tab === 'achievements'}
              onClick={() => setTab('achievements')}
            >
              <Trophy size={13} />{' '}
              {t('achievements.achievementsTab', {
                done: unlocked.size,
                total: ACHIEVEMENTS.length,
              })}
            </button>
          </div>

          {tab === 'daily' && (
            <div className="price-list" data-testid="daily-jobs">
              {jobs.length === 0 && <div className="empty-log">{tx("New jobs arrive with the next shift.")}</div>}
              {jobs.map((j) => {
                const done = j.completed;
                const prog = done ? j.target : dailyJobProgress(j, metrics);
                const pct = Math.round((prog / j.target) * 100);
                return (
                  <div key={j.id} className={`contract-card ${done ? 'job-done' : ''}`}>
                    <div className="contract-head">
                      <div>
                        <strong>{txAuto(j.label)}</strong>
                        <small>{tx(j.hint)}</small>
                      </div>
                      <span className={`contract-badge ${done ? 'done' : ''}`}>
                        {done ? t('achievements.paid') : `+$${applyPayout(j.rewardCash, difficulty)} · +${awardXp(j.rewardXp, difficulty)} XP`}
                      </span>
                    </div>
                    <div className="contract-meta tabular">
                      <span>{done ? t('achievements.done') : t('achievements.inProgress')}</span>
                      <span>
                        {Number.isInteger(prog) ? prog : prog.toFixed(1)} / {j.target}
                      </span>
                    </div>
                    <div className="contract-bar">
                      <div className="contract-bar-fill" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {tab === 'achievements' && (
            <div className="achievement-grid" data-testid="achievement-list">
              {ACHIEVEMENTS.map((a) => {
                const got = unlocked.has(a.id);
                const pct = got ? 100 : Math.round(achievementProgress(a, metrics) * 100);
                return (
                  <div key={a.id} className={`achievement-card ${got ? 'got' : ''}`}>
                    <span className="achievement-icon">{got ? <Trophy size={16} /> : <Lock size={14} />}</span>
                    <div>
                      <strong>{tx(a.title)}</strong>
                      <small>{tx(a.description)}</small>
                      {!got && (
                        <div className="contract-bar" style={{ marginTop: 5 }}>
                          <div className="contract-bar-fill" style={{ width: `${pct}%` }} />
                        </div>
                      )}
                    </div>
                    <span className="achievement-xp">{got ? tx("EARNED") : tx("+{0} XP", [awardXp(a.rewardXp, difficulty)])}</span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    />
  );
}
