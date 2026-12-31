import { useEffect, useMemo, useRef } from 'react';
import { Briefcase, CalendarCheck, Crown, Lock, Star, Trophy, TrendingUp, X } from 'lucide-react';
import { useEntitlements } from '../sim/entitlements';
import {
  CAREER_BONUS_CAP,
  CAREER_BONUS_PER_LEVEL,
  CAREER_RANKS,
  getCareerProgress,
} from '../sim/career';
import { useGameStore } from '../sim/store';
import { AnimatedSheet } from './AnimatedSheet';
import { fmtKg } from './units';
import { tx, useT } from '../i18n/strings';

/**
 * Full career ladder screen. The HUD pill shows where you are; this sheet shows
 * where you are *going* — the whole rank ladder, the next promotion, and what
 * each step is worth.
 */
export function CareerSheet() {
  const t = useT();
  const open = useGameStore((s) => s.careerModalOpen);
  const setCareerModalOpen = useGameStore((s) => s.setCareerModalOpen);

  const xp = useGameStore((s) => s.xp);
  const reputation = useGameStore((s) => s.reputation);
  const totalKgSold = useGameStore((s) => s.totalKgSold);
  const totalSalesCount = useGameStore((s) => s.totalSalesCount);
  const dayNumber = useGameStore((s) => s.dayNumber);

  const career = useMemo(() => getCareerProgress(xp), [xp]);
  const ownsPass = useEntitlements((st) => st.ownsPass);
  const careerPassCardSeen = useGameStore((s) => s.careerPassCardSeen);
  const dailyJobs = useGameStore((s) => s.progression.dailyJobs);
  const jobs = dailyJobs.day === dayNumber ? dailyJobs.jobs : [];
  const achievementsCount = useGameStore((s) => s.progression.achievements.length);
  // The pass card shows on (at most) one visit to this sheet, then never again.
  const passHidden = useEntitlements((st) => Boolean(st.passHidden));
  const showPassCard = !ownsPass && !passHidden && !careerPassCardSeen;
  const shownRef = useRef(false);
  useEffect(() => {
    if (open && showPassCard) shownRef.current = true;
    if (!open && shownRef.current) {
      shownRef.current = false;
      useGameStore.getState().markCareerPassCardSeen();
    }
  }, [open, showPassCard]);

  const bonusPctLabel = `${(career.payoutBonusPct * 100).toFixed(1)}%`;
  const capPctLabel = `${(CAREER_BONUS_CAP * 100).toFixed(0)}%`;
  const levelPct = Math.round(career.levelProgressPct * 100);
  const nextRank = career.nextRank;

  return (
    <AnimatedSheet
      open={open}
      sheetClassName="negotiation-sheet career-sheet"
      renderContent={() => (
        <>
          <div className="modal-header">
            <div>
              <div className="customer-badge-row">
                <span className="career-status-pill">
                  <Briefcase size={12} /> {tx(career.rank.title).toUpperCase()}
                </span>
                <span className="patience-pill tabular">
                  {t('career.dayOnJob', { day: dayNumber })}
                </span>
              </div>
              <h2>{t('career.title')}</h2>
              <p className="modal-sub">{t('career.sub')}</p>
            </div>
            <button
              type="button"
              className="modal-close-btn"
              onClick={() => setCareerModalOpen(false)}
              aria-label={tx("Close career panel")}
            >
              <X size={20} />
            </button>
          </div>

          {/* Current level card */}
          <div className="career-hero">
            <div className="career-hero-rank">
              <span className="career-hero-badge">{career.rank.glyph}</span>
              <div>
                <div className="career-hero-title">
                  Level {career.level}
                  <span className="career-hero-rankname"> · {tx(career.rank.title)}</span>
                </div>
                <div className="career-hero-blurb">{tx(career.rank.blurb)}</div>
              </div>
            </div>

            <div className="career-hero-track">
              <div
                className="career-hero-fill"
                style={{ width: `${levelPct}%` }}
              />
            </div>
            <div className="career-hero-meta tabular">
              <span>
                {career.xpIntoLevel} / {career.xpForLevel} XP
              </span>
              <span>{career.xpToNextLevel} XP to Level {career.level + 1}</span>
            </div>
          </div>

          {/* KPI strip */}
          <div className="kpi-row career-kpi-row">
            <div className="kpi-box">
              <span>{t('career.payoutBonus')}</span>
              <strong className="tabular trend-up">+{bonusPctLabel}</strong>
            </div>
            <div className="kpi-box">
              <span>{t('career.totalXp')}</span>
              <strong className="tabular">{xp.toLocaleString()}</strong>
            </div>
            <div className="kpi-box">
              <span>{tx("SCALE SALES")}</span>
              <strong className="tabular">{totalSalesCount}</strong>
            </div>
            <div className="kpi-box">
              <span>{tx("METAL SOLD")}</span>
              <strong className="tabular">{fmtKg(totalKgSold, 0)}</strong>
            </div>
          </div>

          {/* Next promotion callout */}
          {nextRank ? (
            <div className="career-next-banner">
              <TrendingUp size={16} />
              <div>
                <strong>{tx("Next rank: {0} at Level {1}", [nextRank.title, nextRank.minLevel])}</strong>
                <span>
                  {career.levelsToNextRank === 1
                    ? tx("1 level to go · {0}", [nextRank.blurb])
                    : tx("{0} levels to go · {1}", [career.levelsToNextRank, nextRank.blurb])}
                </span>
              </div>
            </div>
          ) : (
            <div className="career-next-banner ceiling">
              <Trophy size={16} />
              <div>
                <strong>{tx("Top of the ladder — {0}", [career.rank.title])}</strong>
                <span>{tx("You run the whole metal chain. Rep {0}.", [reputation])}</span>
              </div>
            </div>
          )}

          {/* Full ladder */}
          <div className="career-ladder">
            {CAREER_RANKS.map((rank, index) => {
              const reached = career.level >= rank.minLevel;
              const current = index === career.rankIndex;
              return (
                <div
                  key={rank.id}
                  className={`career-rung${reached ? ' reached' : ''}${
                    current ? ' current' : ''
                  }`}
                >
                  <div className="career-rung-badge">
                    {reached ? rank.glyph : <Lock size={12} />}
                  </div>
                  <div className="career-rung-body">
                    <div className="career-rung-head">
                      <strong>{tx(rank.title)}</strong>
                      <span className="career-rung-lvl tabular">
                        LV {rank.minLevel}
                        {current && <span className="career-you">{tx(" · YOU")}</span>}
                      </span>
                    </div>
                    <small>{tx(rank.blurb)}</small>
                  </div>
                  {current && <Star size={14} className="career-rung-star" />}
                </div>
              );
            })}
          </div>

          <button
            type="button"
            className="career-jobs-link"
            onClick={() => {
              setCareerModalOpen(false);
              useGameStore.getState().setAchievementsOpen(true);
            }}
          >
            <CalendarCheck size={15} />
            <span>
              {tx("Today's jobs {0}/{1} · Achievements {2}", [jobs.filter((j) => j.completed).length, jobs.length, achievementsCount])}
            </span>
          </button>

          {showPassCard && (
            <div className="career-pass-card" data-testid="career-pass-card">
              <Crown size={18} />
              <div>
                <strong>{tx("Own the yard?")}</strong>
                <span>
                  {tx("The optional Yard Owner Pass adds a material-handler crane, owner gear, a second yard and helpers. The full career stays free.")}
                </span>
              </div>
              <button
                type="button"
                className="menu-btn"
                onClick={() => {
                  useGameStore.getState().markCareerPassCardSeen();
                  useGameStore.getState().setPassStoreOpen(true, 'career');
                }}
              >
                Take a look
              </button>
            </div>
          )}

          <div className="career-footnote">
            Bonus is {(CAREER_BONUS_PER_LEVEL * 100).toFixed(1)}% per level, capped
            at +{capPctLabel}. Rank is earned from XP alone — your save carries over
            automatically.
          </div>
        </>
      )}
    />
  );
}
