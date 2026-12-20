import { useMemo } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { Building2, HandCoins, HardHat, Landmark, PackageOpen, Wrench, X } from 'lucide-react';
import { PresenceLayer } from './PresenceLayer';
import { useGameStore } from '../sim/store';
import { YARD_EXPANSIONS, expansionTotals, nextExpansion } from '../sim/yardExpansion';
import { CREW_DAILY_WAGE, CREW_HIRE_FEE } from '../sim/yardCrew';
import { LOAN_MAX, LOAN_MIN, maintenanceContractCost } from '../sim/yardOffice';
import { weatherDef } from '../sim/weather';
import { txAuto, useT } from '../i18n/strings';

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
  const dismissCrew = useGameStore((s) => s.dismissCrew);
  const takeLoan = useGameStore((s) => s.takeLoan);
  const repayLoan = useGameStore((s) => s.repayLoan);
  const buyBulkLot = useGameStore((s) => s.buyBulkLot);
  const buyMaintenance = useGameStore((s) => s.buyMaintenanceContract);
  const prefersReducedMotion = useReducedMotion();

  const expansions = useMemo(() => expansionTotals(yardRank.totalStars), [yardRank.totalStars]);
  const next = useMemo(() => nextExpansion(yardRank.totalStars), [yardRank.totalStars]);
  const maintenance = maintenanceContractCost([
    wireStripper.conditionPct,
    baler.conditionPct,
    crusher.conditionPct,
    foundry.conditionPct,
  ]);
  const weatherInfo = weatherDef(weather);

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

              {/* Crew */}
              <div className="upgrade-card">
                <div className="upgrade-info">
                  <strong>
                    <HardHat size={15} /> {t('office.crew')}
                  </strong>
                  <small>
                    {crew.hired
                      ? t('office.crewHired', { wage: CREW_DAILY_WAGE })
                      : t('office.crewIdle')}
                  </small>
                </div>
                <button
                  type="button"
                  className={`menu-btn ${crew.hired ? '' : 'primary'}`}
                  style={{ minWidth: 120, padding: '0 12px', fontSize: 12 }}
                  disabled={!crew.hired && cash < CREW_HIRE_FEE}
                  onClick={() => (crew.hired ? dismissCrew() : hireCrew())}
                  data-testid="office-crew"
                >
                  <span>
                    {crew.hired ? t('office.dismiss') : t('office.hire', { fee: CREW_HIRE_FEE })}
                  </span>
                </button>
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
                  onClick={buyMaintenance}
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
                  onClick={buyBulkLot}
                  data-testid="office-buy-lot"
                >
                  <span>{lot ? t('office.buyLot', { price: lot.price }) : '—'}</span>
                </button>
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
