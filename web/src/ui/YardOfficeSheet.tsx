import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  Building2,
  HandCoins,
  HardHat,
  Landmark,
  PackageOpen,
  Sparkles,
  Target,
  Wrench,
  X,
} from 'lucide-react';
import { PresenceLayer } from './PresenceLayer';
import { useModalFocus } from './useModalFocus';
import { AUTO_SORT_INTERVAL_SEC, useGameStore } from '../sim/store';
import { YARD_EXPANSIONS, expansionTotals, nextExpansion } from '../sim/yardExpansion';
import {
  CREW_SORT_INTERVAL_MULT,
  KEEPER_CONDITION_PER_SHIFT,
  MAX_YARD_HANDS,
  SCALE_RUNNER_INTERVAL_SEC,
  SCALE_RUNNER_MAX_ON_SCALE,
  YARD_HAND_NAMES,
  crewShiftWage,
  handWage,
  nextHireFee,
  normalizeCrew,
  type CrewAssignment,
} from '../sim/yardCrew';
import { LOAN_MAX, LOAN_MIN, maintenanceContractCost } from '../sim/yardOffice';
import { weatherDef } from '../sim/weather';
import {
  HOT_TESTS,
  haulerRoutesForDay,
  hotClueKey,
  hotLoadForDay,
  normalizeYardJobs,
  scaleTicketForDay,
} from '../sim/yardJobs';
import { localDateKey } from '../sim/yardRank';
import {
  canPrestige,
  legacySalePct,
  legacyStartCash,
  MAX_PRESTIGE_LEVEL,
  prestigeStarsRequired,
} from '../sim/prestige';
import {
  challengeIsOpen,
  challengeDateKey,
  challengeProgress,
  challengeStreakBonus,
  type ChallengeMetric,
} from '../sim/dailyChallenge';
import { txAuto, useT } from '../i18n/strings';
import { applyCost, applyPayout, awardXp, difficultyDef, formatMult } from '../sim/difficulty';import { YARD_NAME_MAX } from '../sim/yardIdentity';
import { guardSpend } from './spendConfirm';
import { getCareerProgress } from '../sim/career';
import { MATERIAL_REGISTRY } from '../sim/materials';
import {
  CRATE_TIERS,
  LEDGER_ODDS,
  formatOddsPct,
  isLedgerComplete,
} from '../sim/yardLedger';
import {
  OFFLINE_CAP_HOURS,
  OFFLINE_MIN_MINUTES,
  offlineRateBreakdown,
} from '../sim/offlineEarnings';

/**
 * Yard Office: the capital layer. One sheet for the yard's growth (expansions
 * earned through Yard Ranks), the hired hand, loans and maintenance, and the
 * day's bulk auction lot. Everything here is a decision that spends or
 * protects cash; none of it is premium.
 */
export function YardOfficeSheet() {
  const t = useT();
  const open = useGameStore((s) => s.yardOfficeOpen);
  const setOpen = useGameStore((s) => s.setYardOfficeOpen);
  const cash = useGameStore((s) => s.cash);
  const difficulty = useGameStore((s) => s.difficulty);
  const yardRank = useGameStore((s) => s.yardRank);
  const crew = useGameStore((s) => s.crew);
  const loan = useGameStore((s) => s.loan);
  const lot = useGameStore((s) => s.bulkLot);
  const weather = useGameStore((s) => s.weather);
  const wireStripper = useGameStore((s) => s.wireStripper);
  const baler = useGameStore((s) => s.hydraulicBaler);
  const crusher = useGameStore((s) => s.vehicleCrusher);
  const foundry = useGameStore((s) => s.foundry);
  const hireCrew = useGameStore((s) => s.hireCrew);
  const setHandAssignment = useGameStore((s) => s.setHandAssignment);
  const dismissYardHand = useGameStore((s) => s.dismissYardHand);
  const takeLoan = useGameStore((s) => s.takeLoan);
  const repayLoan = useGameStore((s) => s.repayLoan);
  const buyBulkLot = useGameStore((s) => s.buyBulkLot);
  const yardLedger = useGameStore((s) => s.yardLedger);
  const dayNumber = useGameStore((s) => s.dayNumber);
  const crateReveal = useGameStore((s) => s.crateReveal);
  const buyEstateCrate = useGameStore((s) => s.buyEstateCrate);
  const ensureEstateCrateOffer = useGameStore((s) => s.ensureEstateCrateOffer);
  const clearCrateReveal = useGameStore((s) => s.clearCrateReveal);
  const yardJobs = useGameStore((s) => s.yardJobs);
  const reputation = useGameStore((s) => s.reputation);
  const runHotTest = useGameStore((s) => s.runHotTest);
  const settleHotLoad = useGameStore((s) => s.settleHotLoad);
  const runHaulerRoute = useGameStore((s) => s.runHaulerRoute);
  const callScaleAudit = useGameStore((s) => s.callScaleAudit);
  useEffect(() => {
    if (open) ensureEstateCrateOffer();
  }, [open, ensureEstateCrateOffer]);
  const panelRef = useRef<HTMLDivElement | null>(null);
  useModalFocus(panelRef, open);
  const crateOffer = yardLedger.crateOffer;
  const crateTier = crateOffer ? CRATE_TIERS[crateOffer.tier] : null;
  const crateOdds = crateTier ? LEDGER_ODDS[crateTier.source] : null;
  const buyMaintenance = useGameStore((s) => s.buyMaintenanceContract);
  const challenge = useGameStore((s) => s.dailyChallenge);
  const challengeMeta = useGameStore((s) => s.dailyChallengeMeta);
  const dailyStats = useGameStore((s) => s.dailyStats);
  const prestige = useGameStore((s) => s.prestige);
  const xp = useGameStore((s) => s.xp);
  const upgrades = useGameStore((s) => s.upgrades);
  const prestigeReset = useGameStore((s) => s.prestigeReset);
  const yardName = useGameStore((s) => s.yardName);
  const setYardName = useGameStore((s) => s.setYardName);
  const [nameDraft, setNameDraft] = useState<string | null>(null);
  const [confirmPrestige, setConfirmPrestige] = useState(false);
  const prefersReducedMotion = useReducedMotion();

  const expansions = useMemo(() => expansionTotals(yardRank.totalStars), [yardRank.totalStars]);
  const next = useMemo(() => nextExpansion(yardRank.totalStars), [yardRank.totalStars]);
  const maintenance = applyCost(
    maintenanceContractCost([
      wireStripper.conditionPct,
      baler.conditionPct,
      crusher.conditionPct,
      foundry.conditionPct,
    ]),
    difficulty
  );
  const weatherInfo = weatherDef(weather);
  const shiftOpen = useGameStore((s) => s.shiftEndedDay === null);
  const today = challengeDateKey(challenge, localDateKey(new Date()), shiftOpen);
  const challengeOpen = challengeIsOpen(challenge, challengeMeta, today);
  const progress = challenge
    ? challengeProgress(challenge, {
        grossSales: dailyStats.grossSales,
        kgSold: dailyStats.kgSold,
        itemsSold: dailyStats.itemsSoldCount,
      })
    : 0;
  const goalKey = (m: ChallengeMetric) =>
    m === 'gross' ? 'office.challengeGross' : m === 'kg' ? 'office.challengeKg' : 'office.challengeItems';
  const boostKey = (b: string) =>
    b === 'copper'
      ? 'office.boostCopper'
      : b === 'aluminum'
        ? 'office.boostAluminum'
        : b === 'ferrous'
          ? 'office.boostFerrous'
          : 'office.boostNone';
  const legacyPct = Math.round(legacySalePct(prestige.level) * 100);
  const starsNeeded = prestigeStarsRequired(prestige.level);
  const readyToPrestige = canPrestige(prestige, yardRank.totalStars);

  const motionInitial = prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 24, scale: 0.985 };
  const motionAnimate = prefersReducedMotion ? { opacity: 1 } : { opacity: 1, y: 0, scale: 1 };
  const motionExit = prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 16, scale: 0.99 };

  return (
    <AnimatePresence>
      {open && (
        <PresenceLayer
          key="yard-office"
          className="modal-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          <motion.div
            ref={panelRef}
            tabIndex={-1}
            className="modal-card"
            role="dialog"
            aria-modal="true"
            aria-label={t('office.title')}
            data-testid="yard-office"
            initial={motionInitial}
            animate={motionAnimate}
            exit={motionExit}
            transition={{ type: 'spring', stiffness: 400, damping: 32 }}
          >
            <div className="modal-header">
              <div>
                <h2>{t('office.title')}</h2>
                <p className="modal-sub">{t('office.sub')}</p>
              </div>
              <button
                type="button"
                className="modal-close-btn"
                onClick={() => setOpen(false)}
                aria-label={t('office.closeAria')}
              >
                <X size={20} />
              </button>
            </div>

            <div className="kpi-row">
              <div className="kpi-box">
                <span>{t('office.cash')}</span>
                <strong className="tabular">${cash.toFixed(0)}</strong>
              </div>
              <div className="kpi-box">
                <span>{t('office.stars')}</span>
                <strong className="tabular">{yardRank.totalStars}★</strong>
              </div>
              <div className="kpi-box">
                <span>{t('office.weather')}</span>
                <strong>{txAuto(weatherInfo.label)}</strong>
              </div>
            </div>
            <p className="modal-sub" style={{ marginTop: 0 }}>
              {txAuto(weatherInfo.blurb)}
            </p>

            {/* Name Your Yard (Wave A identity) */}
            <div className="contract-card" data-testid="office-yard-name">
              <div className="contract-head">
                <div>
                  <strong>{t('office.yardName')}</strong>
                  <small>{t('office.yardNameSub')}</small>
                </div>
              </div>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <input
                  type="text"
                  value={nameDraft ?? yardName}
                  maxLength={YARD_NAME_MAX}
                  placeholder={t('office.yardNamePlaceholder')}
                  aria-label={t('office.yardName')}
                  data-testid="office-yard-name-input"
                  onChange={(e) => setNameDraft(e.target.value)}
                  style={{
                    flex: '1 1 180px',
                    minHeight: 44,
                    padding: '0 12px',
                    borderRadius: 10,
                    border: '1px solid var(--panel-border)',
                    background: '#11161b',
                    color: '#f8fafc',
                    fontSize: 15,
                  }}
                />
                <button
                  type="button"
                  className="menu-btn primary"
                  style={{ minHeight: 44, minWidth: 120, padding: '0 12px', fontSize: 12 }}
                  data-testid="office-yard-name-save"
                  onClick={() => {
                    setNameDraft(setYardName(nameDraft ?? yardName));
                  }}
                >
                  <span>{t('office.yardNameSave')}</span>
                </button>
                {yardName && (
                  <button
                    type="button"
                    className="menu-btn"
                    style={{ minHeight: 44, padding: '0 12px', fontSize: 12 }}
                    onClick={() => setNameDraft(setYardName(''))}
                  >
                    <span>{t('office.yardNameClear')}</span>
                  </button>
                )}
              </div>
            </div>

            {/* Gate & Scale: hot load, hauler route, scale audit */}
            {(() => {
              const jobs = normalizeYardJobs(yardJobs);
              const hot = hotLoadForDay(dayNumber, reputation);
              const testsRun = jobs.hotTestDay === dayNumber ? jobs.hotTestsRun : [];
              const routes = haulerRoutesForDay(dayNumber, reputation);
              const ticket = scaleTicketForDay(dayNumber, reputation);
              const fee = Math.round(hot.ask * 0.12);
              const fine = Math.round(hot.ask * 0.45);
              const btn = { flex: '1 1 30%', padding: '0 8px', fontSize: 12, minHeight: 44 } as const;
              return (
                <div className="contract-card" data-testid="office-gate-scale">
                  <div className="contract-head">
                    <div>
                      <strong>{t('jobs.title')}</strong>
                      <small>{t('jobs.sub')}</small>
                    </div>
                  </div>
                  <strong>{t('jobs.hot')}</strong>
                  {jobs.hotSettledDay === dayNumber ? (
                    <small style={{ display: 'block' }}>{t('jobs.hotDone', { caught: jobs.totals.hotCaught })}</small>
                  ) : (
                    <>
                      <small style={{ display: 'block' }}>{t('jobs.hotClaim', { kg: hot.claimKg, ask: hot.ask })}</small>
                      <small style={{ display: 'block' }}>{t('jobs.hotPayoffs', { ask: hot.ask, fine, fee })}</small>
                      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 8 }}>
                        {HOT_TESTS.map((test) => (
                          <button key={test.id} type="button" className="menu-btn" style={btn}
                            disabled={testsRun.includes(test.id) || cash < test.cost}
                            onClick={() => runHotTest(test.id)} data-testid={`office-hot-test-${test.id}`}>
                            <span>{t(`jobs.test.${test.id}` as never)}</span>
                          </button>
                        ))}
                      </div>
                      {testsRun.map((id) => (
                        <small key={id} style={{ display: 'block', color: '#fcd34d' }}>
                          {t(hotClueKey(id, hot.truth) as never)}
                        </small>
                      ))}
                      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 8 }}>
                        <button type="button" className="menu-btn primary" style={btn} disabled={cash < hot.ask}
                          onClick={() => settleHotLoad('accept')} data-testid="office-hot-accept">
                          <span>{t('jobs.accept', { ask: hot.ask })}</span>
                        </button>
                        <button type="button" className="menu-btn" style={btn} disabled={cash < fee}
                          onClick={() => settleHotLoad('quarantine')} data-testid="office-hot-quarantine">
                          <span>{t('jobs.quarantine', { fee })}</span>
                        </button>
                        <button type="button" className="menu-btn" style={btn}
                          onClick={() => settleHotLoad('reject')} data-testid="office-hot-reject">
                          <span>{t('jobs.reject')}</span>
                        </button>
                      </div>
                    </>
                  )}
                  <strong style={{ display: 'block', marginTop: 14 }}>{t('jobs.route')}</strong>
                  {jobs.routeSettledDay === dayNumber ? (
                    <small style={{ display: 'block' }}>{t('jobs.routeDone', { n: jobs.totals.routesRun })}</small>
                  ) : (
                    <>
                      <small style={{ display: 'block' }}>{t('jobs.routeBody')}</small>
                      {routes.map((r) => (
                        <div key={r.id} className="contract-meta tabular" style={{ alignItems: 'center', marginTop: 6 }}>
                          <span>
                            <strong>{t(`jobs.route.${r.id}` as never)}</strong>{' '}
                            <small>{t('jobs.routeLine', { pieces: r.pieces.length, kg: r.totalKg, est: r.estResale, fuel: r.fuel })}</small>
                          </span>
                          <button type="button" className="menu-btn" style={{ minWidth: 120, padding: '0 10px', fontSize: 12, minHeight: 44 }}
                            disabled={cash < r.fuel} onClick={() => runHaulerRoute(r.id)} data-testid={`office-route-${r.id}`}>
                            <span>{t('jobs.routeRun', { fuel: r.fuel })}</span>
                          </button>
                        </div>
                      ))}
                    </>
                  )}
                  <strong style={{ display: 'block', marginTop: 14 }}>{t('jobs.audit')}</strong>
                  {jobs.auditSettledDay === dayNumber ? (
                    <small style={{ display: 'block' }}>{t('jobs.auditDone', { won: jobs.totals.auditsWon, lost: jobs.totals.auditsLost })}</small>
                  ) : (
                    <>
                      <small style={{ display: 'block' }}>
                        {t('jobs.auditBody', { gross: ticket.grossKg, tare: ticket.tareKg, net: ticket.ticketNetKg, price: ticket.pricePerKg.toFixed(2), paid: ticket.paid, fee: ticket.reward })}
                      </small>
                      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 8 }}>
                        {(['correct', 'shorted', 'overpaid'] as const).map((call) => (
                          <button key={call} type="button" className="menu-btn" style={btn}
                            onClick={() => callScaleAudit(call)} data-testid={`office-audit-${call}`}>
                            <span>{t(`jobs.audit.${call}` as never)}</span>
                          </button>
                        ))}
                      </div>
                    </>
                  )}
                </div>
              );
            })()}

            {/* Yard expansions */}
            <div className="price-list">
              <div className="contract-card">
                <div className="contract-head">
                  <div>
                    <strong>
                      <Building2 size={15} /> {t('office.expansions')}
                    </strong>
                    <small>{t('office.expansionStage', { n: expansions.stage })}</small>
                  </div>
                  <span className="contract-badge">{`${expansions.stage}/6`}</span>
                </div>
                {YARD_EXPANSIONS.map((e) => {
                  const built = yardRank.totalStars >= e.stars;
                  return (
                    <div key={e.rankId} className="contract-meta tabular" style={{ alignItems: 'center' }}>
                      <span>
                        {built ? '✓ ' : '○ '}
                        {txAuto(e.title)}
                      </span>
                      <span style={{ color: built ? '#86efac' : '#cbd5e1' }}>
                        {built ? t('office.unlocked') : t('office.locked', { stars: e.stars })}
                      </span>
                    </div>
                  );
                })}
                {next && (
                  <small style={{ color: '#cbd5e1' }}>
                    {t('office.nextGoal', { title: txAuto(next.title), rank: txAuto(next.rankTitle) })}
                  </small>
                )}
              </div>

              {/* Yard Hands crew */}
              <div className="upgrade-card" data-testid="office-crew-card" style={{ display: 'block' }}>
                <div className="upgrade-info">
                  <strong>
                    <HardHat size={15} /> {t('office.crew')}
                  </strong>
                  <small>{t('office.handsIntro')}</small>
                  <small>{t('office.ownersTouch')}</small>
                  {(normalizeCrew(crew).hands ?? []).length > 0 && (
                    <small>
                      {t('office.crewWageTotal', {
                        count: (normalizeCrew(crew).hands ?? []).length,
                        wage: applyCost(crewShiftWage(normalizeCrew(crew)), difficulty),
                      })}
                    </small>
                  )}
                </div>
                {(normalizeCrew(crew).hands ?? []).map((hand, idx) => (
                  <div key={hand.id} style={{ display: 'grid', gap: 6, marginTop: 8 }}>
                    <div className="contract-meta tabular" style={{ alignItems: 'center' }}>
                      <span>
                        <strong>{hand.name}</strong>{' '}
                        <small>
                          {t('office.handWage', { wage: applyCost(handWage(idx), difficulty) })}
                        </small>
                      </span>
                      <button
                        type="button"
                        className="menu-btn"
                        style={{ minWidth: 76, padding: '0 10px', fontSize: 12 }}
                        onClick={() => dismissYardHand(hand.id)}
                        data-testid={`office-dismiss-${hand.id}`}
                      >
                        <span>{t('office.dismiss')}</span>
                      </button>
                    </div>
                    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                      {(
                        [
                          ['conveyor', t('office.handConveyor')],
                          ['scale', t('office.handScale')],
                          ['upkeep', t('office.handUpkeep')],
                        ] as Array<[CrewAssignment, string]>
                      ).map(([job, label]) => (
                        <button
                          key={job}
                          type="button"
                          className={`menu-btn ${hand.assignment === job ? 'primary' : ''}`}
                          style={{ flex: '1 1 30%', padding: '0 8px', fontSize: 12, minHeight: 40 }}
                          aria-pressed={hand.assignment === job}
                          onClick={() => setHandAssignment(hand.id, job)}
                          data-testid={`office-assign-${hand.id}-${job}`}
                        >
                          <span>{label}</span>
                        </button>
                      ))}
                    </div>
                    <small style={{ color: '#cbd5e1' }}>
                      {hand.assignment === 'conveyor'
                        ? t('office.handConveyorRate', {
                            sec: AUTO_SORT_INTERVAL_SEC * CREW_SORT_INTERVAL_MULT,
                          })
                        : hand.assignment === 'scale'
                          ? t('office.handScaleRate', {
                              sec: SCALE_RUNNER_INTERVAL_SEC,
                              max: SCALE_RUNNER_MAX_ON_SCALE,
                            })
                          : t('office.handUpkeepRate', { pct: KEEPER_CONDITION_PER_SHIFT })}
                    </small>
                  </div>
                ))}
                {nextHireFee(normalizeCrew(crew)) !== null ? (
                  <button
                    type="button"
                    className="menu-btn primary"
                    style={{ width: '100%', marginTop: 10, minHeight: 44, fontSize: 13 }}
                    disabled={
                      cash < applyCost(nextHireFee(normalizeCrew(crew)) ?? 0, difficulty)
                    }
                    onClick={() =>
                      guardSpend(applyCost(nextHireFee(normalizeCrew(crew)) ?? 0, difficulty), 'other', t('spend.item.hire'), () => hireCrew())
                    }
                    data-testid="office-crew"
                  >
                    <span>
                      {t('office.hireHand', {
                        name: YARD_HAND_NAMES[(normalizeCrew(crew).hands ?? []).length],
                        fee: applyCost(nextHireFee(normalizeCrew(crew)) ?? 0, difficulty),
                      })}{' '}
                      ·{' '}
                      {t('office.handWage', {
                        wage: applyCost(
                          handWage((normalizeCrew(crew).hands ?? []).length),
                          difficulty
                        ),
                      })}
                    </span>
                  </button>
                ) : (
                  <small style={{ display: 'block', marginTop: 10 }}>
                    {t('office.crewFull')} ({MAX_YARD_HANDS})
                  </small>
                )}
              </div>

              {/* Offline earnings: printed rate + cap, live from this yard */}
              <div className="upgrade-card">
                <div className="upgrade-info">
                  <strong>
                    <HandCoins size={15} /> {t('offline.officeTitle')}
                  </strong>
                  <small>
                    {t('offline.officeBody', {
                      rate: offlineRateBreakdown({
                        careerLevel: getCareerProgress(xp).level,
                        upgradeLevelsTotal: Object.values(upgrades).reduce(
                          (sum, lv) => sum + Math.max(0, Math.min(3, lv)),
                          0
                        ),
                        crewHired: crew.hired,
                        prestigeLevel: prestige.level,
                        difficulty,
                      }).total,
                      minutes: OFFLINE_MIN_MINUTES,
                      hours: OFFLINE_CAP_HOURS,
                    })}{' '}
                    {t('offline.difficultyLine', {
                      name: t(`difficulty.${difficulty}` as never),
                      mult: formatMult(difficultyDef(difficulty).payoutMult),
                    })}
                    .
                  </small>
                </div>
              </div>

              {/* Loan */}
              <div className="upgrade-card">
                <div className="upgrade-info">
                  <strong>
                    <Landmark size={15} /> {t('office.finance')}
                  </strong>
                  <small>
                    {loan
                      ? t('office.loanOwed', { owed: loan.owed, payment: loan.paymentPerShift })
                      : t('office.loanNone')}
                  </small>
                </div>
                {loan ? (
                  <button
                    type="button"
                    className="menu-btn primary"
                    style={{ minWidth: 120, padding: '0 12px', fontSize: 12 }}
                    disabled={cash < loan.owed}
                    onClick={repayLoan}
                    data-testid="office-repay"
                  >
                    <span>{t('office.repay', { owed: loan.owed })}</span>
                  </button>
                ) : (
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', justifyContent: 'flex-end' }}>
                    {[LOAN_MIN, 2500, LOAN_MAX].map((amount) => (
                      <button
                        key={amount}
                        type="button"
                        className="menu-btn"
                        style={{ minWidth: 86, padding: '0 10px', fontSize: 12 }}
                        onClick={() => takeLoan(amount)}
                        data-testid={`office-borrow-${amount}`}
                      >
                        <HandCoins size={14} />
                        <span>{t('office.borrow', { amount })}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Maintenance contract */}
              <div className="upgrade-card">
                <div className="upgrade-info">
                  <strong>
                    <Wrench size={15} /> {t('office.maintenance')}
                  </strong>
                  <small>
                    {maintenance > 0
                      ? t('office.maintenanceBody', { cost: maintenance })
                      : t('office.maintenanceNone')}
                  </small>
                </div>
                <button
                  type="button"
                  className="menu-btn"
                  style={{ minWidth: 120, padding: '0 12px', fontSize: 12 }}
                  disabled={maintenance <= 0 || cash < maintenance}
                  onClick={() => guardSpend(maintenance, 'other', t('spend.item.maintenance'), () => buyMaintenance())}
                  data-testid="office-maintenance"
                >
                  <span>${maintenance}</span>
                </button>
              </div>

              {/* Bulk auction lot */}
              <div className="upgrade-card">
                <div className="upgrade-info">
                  <strong>
                    <PackageOpen size={15} /> {t('office.auction')}
                  </strong>
                  <small>
                    {lot
                      ? t('office.auctionBody', {
                          title: txAuto(lot.title),
                          pieces: lot.pieces.length,
                          kg: Math.round(lot.totalWeightKg),
                        })
                      : t('office.lotSold')}
                  </small>
                  {lot && (
                    <small style={{ color: '#cbd5e1' }}>
                      {t('office.auctionEst', { value: lot.estimatedResale.toFixed(0) })}
                    </small>
                  )}
                </div>
                <button
                  type="button"
                  className="menu-btn primary"
                  style={{ minWidth: 120, padding: '0 12px', fontSize: 12 }}
                  disabled={!lot || cash < (lot?.price ?? 0)}
                  onClick={() => guardSpend(lot?.price ?? 0, 'other', t('spend.item.lot'), () => buyBulkLot())}
                  data-testid="office-buy-lot"
                >
                  <span>{lot ? t('office.buyLot', { price: lot.price }) : '—'}</span>
                </button>
              </div>


              {/* Estate crate: one sealed crate a day, keepsakes not profit */}
              <div className="upgrade-card" data-testid="office-estate-crate" style={{ display: 'block' }}>
                <div className="upgrade-info">
                  <strong>
                    <PackageOpen size={15} /> {t('crate.heading')}
                  </strong>
                  {isLedgerComplete(yardLedger) && <small>{t('crate.plaque')}</small>}
                  {crateReveal ? (
                    <div data-testid="crate-reveal">
                      <small style={{ display: 'block' }}>
                        <b>{t('crate.revealTitle', { name: txAuto(crateReveal.tierName) })}</b>
                      </small>
                      <small style={{ display: 'block' }}>{t('crate.revealScrap')}</small>
                      {crateReveal.pieces.map((piece, i) => (
                        <small key={i} className="tabular" style={{ display: 'block' }}>
                          {txAuto(MATERIAL_REGISTRY[piece.grade].name)} · {piece.weightKg} kg
                          {piece.contaminationRate > 0
                            ? ` · ${Math.round(piece.contaminationRate * 100)}%`
                            : ''}
                        </small>
                      ))}
                      {crateReveal.keepsakes.map((found) => (
                        <small key={found.id} style={{ display: 'block' }}>
                          <b>{txAuto(found.name)}</b> ({t(`keepsake.rarity.${found.rarity}` as never)})
                          {' · '}
                          {found.isNew
                            ? t('crate.new')
                            : t('crate.dupe', { stamps: found.stampsGained })}
                        </small>
                      ))}
                      <button
                        type="button"
                        className="menu-btn primary"
                        style={{ width: '100%', marginTop: 8, minHeight: 44, fontSize: 13 }}
                        onClick={clearCrateReveal}
                        data-testid="crate-reveal-done"
                      >
                        <span>{t('crate.done')}</span>
                      </button>
                    </div>
                  ) : crateOffer && crateTier && crateOdds ? (
                    <>
                      <small>
                        {t('crate.body', {
                          name: txAuto(crateTier.name),
                          pieces: crateOffer.pieces.length,
                          kg: Math.round(crateOffer.totalWeightKg),
                        })}
                      </small>
                      <small style={{ color: '#cbd5e1' }}>
                        {t('crate.est', {
                          value: crateOffer.estimatedResale.toFixed(0),
                          rolls: crateTier.rolls,
                        })}
                      </small>
                      <small style={{ color: '#cbd5e1' }}>
                        {t('crate.odds', {
                          common: formatOddsPct(crateOdds.common),
                          uncommon: formatOddsPct(crateOdds.uncommon),
                          rare: formatOddsPct(crateOdds.rare),
                          legend: formatOddsPct(crateOdds.legend),
                        })}
                        {crateTier.guaranteedRarePlusRolls > 0
                          ? ` ${t('crate.guaranteed')}`
                          : ''}
                      </small>
                      <small>{t('crate.notProfit')}</small>
                      <small>{t('crate.ownerPass')}</small>
                      <small>{t('crate.onePerDay')}</small>
                      <button
                        type="button"
                        className="menu-btn primary"
                        style={{ width: '100%', marginTop: 8, minHeight: 44, fontSize: 13 }}
                        disabled={cash < crateOffer.price}
                        onClick={() => guardSpend(crateOffer.price, 'other', t('spend.item.crate'), () => buyEstateCrate())}
                        data-testid="office-buy-crate"
                      >
                        <span>{t('crate.buy', { price: crateOffer.price })}</span>
                      </button>
                      {cash < crateOffer.price && (
                        <small style={{ display: 'block', marginTop: 4 }}>
                          {t('crate.needCash', {
                            price: crateOffer.price,
                            have: Math.floor(cash),
                          })}
                        </small>
                      )}
                    </>
                  ) : (
                    <small>{dayNumber < 2 ? t('crate.fromDay2') : t('crate.noneToday')}</small>
                  )}
                </div>
              </div>

              {/* Today's challenge */}
              <div className="upgrade-card" data-testid="office-challenge">
                <div className="upgrade-info">
                  <strong>
                    <Target size={15} /> {t('office.challenge')}
                  </strong>
                  {challenge ? (
                    <>
                      <small>
                        <b>{txAuto(challenge.title)}</b> · {txAuto(challenge.blurb)}
                      </small>
                      <small className="tabular">
                        {t(goalKey(challenge.metric), { target: challenge.target })} ·{' '}
                        {t('office.challengeProgress', { pct: Math.round(progress * 100) })}
                      </small>
                      <div className="progress-track" style={{ marginTop: 6 }}>
                        <div
                          className="progress-fill"
                          style={{ width: `${Math.round(progress * 100)}%` }}
                        />
                      </div>
                      <small style={{ color: '#cbd5e1' }}>
                        {t(boostKey(challenge.boost), { pct: challenge.boostPct })} ·{' '}
                        {t('office.challengeReward', {
                          cash: applyPayout(challenge.rewardCash + (challengeOpen ? challengeStreakBonus(challengeMeta, today) : 0), difficulty),
                          xp: awardXp(challenge.rewardXp, difficulty),
                        })}
                      </small>
                      <small style={{ color: '#cbd5e1' }}>
                        {challengeOpen
                          ? t('office.challengeOpen')
                          : t('office.challengeDone', { streak: challengeMeta.streak })}
                        {' · '}
                        {t('office.challengeStreak', {
                          streak: challengeMeta.streak,
                          best: challengeMeta.best,
                        })}
                      </small>
                    </>
                  ) : (
                    <small>{t('office.challengeOpen')}</small>
                  )}
                </div>
              </div>

              {/* Legacy (prestige) */}
              <div className="upgrade-card" data-testid="office-prestige">
                <div className="upgrade-info">
                  <strong>
                    <Sparkles size={15} /> {t('office.legacy')}
                  </strong>
                  <small>
                    {prestige.level > 0
                      ? t('office.legacyBody', { level: prestige.level, pct: legacyPct })
                      : t('office.legacyIntro')}
                  </small>
                  <small style={{ color: readyToPrestige ? '#86efac' : '#cbd5e1' }}>
                    {prestige.level >= MAX_PRESTIGE_LEVEL
                      ? t('office.legacyMax')
                      : readyToPrestige
                      ? t('office.legacyReady', {
                          pct: Math.round(legacySalePct(prestige.level + 1) * 100),
                          cash: legacyStartCash(prestige.level + 1),
                        })
                      : t('office.legacyNeed', { need: starsNeeded, stars: yardRank.totalStars })}
                  </small>
                </div>
                {confirmPrestige ? (
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', justifyContent: 'flex-end' }}>
                    <button
                      type="button"
                      className="menu-btn danger"
                      style={{ minWidth: 96, padding: '0 10px', fontSize: 12 }}
                      data-testid="office-prestige-yes"
                      onClick={async () => {
                        setConfirmPrestige(false);
                        const ok = await prestigeReset();
                        if (ok) setOpen(false);
                      }}
                    >
                      <span>{t('office.legacyConfirm')}</span>
                    </button>
                    <button
                      type="button"
                      className="menu-btn"
                      style={{ minWidth: 80, padding: '0 10px', fontSize: 12 }}
                      data-testid="office-prestige-cancel"
                      onClick={() => setConfirmPrestige(false)}
                    >
                      <span>{t('office.legacyKeep')}</span>
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    className={`menu-btn ${readyToPrestige ? 'primary' : ''}`}
                    style={{ minWidth: 120, padding: '0 12px', fontSize: 12, opacity: readyToPrestige ? 1 : 0.6 }}
                    disabled={!readyToPrestige}
                    onClick={() => setConfirmPrestige(true)}
                    data-testid="office-prestige-retire"
                  >
                    <span>{t('office.legacyRetire')}</span>
                  </button>
                )}
              </div>

              <small className="modal-sub" style={{ margin: '4px 0 0' }}>
                {t('office.specialisationNote')}
              </small>
            </div>
          </motion.div>
        </PresenceLayer>
      )}
    </AnimatePresence>
  );
}
