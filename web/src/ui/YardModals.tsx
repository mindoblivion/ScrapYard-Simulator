import { useEffect, useMemo, useRef, useState } from 'react';
import { ShiftQuotaPanel } from './ShiftQuotaPanel';
import { guardSpend } from './spendConfirm';
import {
  ArrowUpCircle,
  Bell,
  BellRing,
  BookOpen,
  Briefcase,
  Cable,
  Car,
  Circle,
  CircleDot,
  Cog,
  CookingPot,
  Disc,
  Droplet,
  Gauge,
  Hammer,
  Key,
  KeyRound,
  Link,
  Magnet,
  Milk,
  Paintbrush,
  RectangleHorizontal,
  Signpost,
  Slice,
  Sparkles,
  Square,
  Stamp,
  Tag,
  Ticket,
  Utensils,
  Watch,
  Wind,
  Zap,
  type LucideIcon,
  CircleHelp,
  Crown,
  Flame,
  LogOut,
  Settings,
  Trophy,
  Building2,
  Home,
  ListChecks,
  FileCheck2,
  RefreshCw,
  RotateCcw,
  Save,
  Sun,
  TrendingUp,
  Play,
  UserRound,
  Wrench,
  X,
} from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { PresenceLayer } from './PresenceLayer';
import { useModalFocus } from './useModalFocus';
import {
  MATERIAL_LIST,
  MATERIAL_REGISTRY,
  computeMaterialSpotPrice,
} from '../sim/materials';
import {
  UPGRADE_SPECS,
  findContractOpportunityForGrade,
  getHotMarketGrades,
  getUpgradeCost,
} from '../sim/simulatorSystems';
import { SPECIALIZATIONS, type SpecializationId } from '../sim/specializations';
import { YardOfficeSheet } from './YardOfficeSheet';
import { useGameStore } from '../sim/store';
import { applyCost } from '../sim/difficulty';
import { useEntitlements } from '../sim/entitlements';
import { fmtKg } from './units';
import { tx, txAuto, useT } from '../i18n/strings';
import {
  installedUpgradeVisualLabel,
  nextUpgradeVisualLabel,
} from '../sim/upgradeVisuals';
import { computeDayCard } from '../sim/dayCard';
import {
  COUNTY_LINE_PCT,
  ESTATE_ROW_PCT,
  HOME_SET_PCT,
  KEEPSAKE_SETS,
  LEDGER_ODDS,
  LEDGER_SOURCE_ORDER,
  PITY_ROLLS,
  STAMP_PRICE,
  STAMP_VALUE,
  formatOddsPct,
  isLedgerComplete,
  keepsakesInSet,
  machineRollsLeft,
  ownedCount,
  pityWithin,
  setOwnedCount,
} from '../sim/yardLedger';

const KEEPSAKE_ICONS: Record<string, LucideIcon> = {
  briefcase: Briefcase,
  bell: Bell,
  'bell-ring': BellRing,
  'book-open': BookOpen,
  cable: Cable,
  car: Car,
  circle: Circle,
  'circle-dot': CircleDot,
  cog: Cog,
  'cooking-pot': CookingPot,
  disc: Disc,
  droplet: Droplet,
  flame: Flame,
  gauge: Gauge,
  hammer: Hammer,
  key: Key,
  'key-round': KeyRound,
  link: Link,
  magnet: Magnet,
  milk: Milk,
  paintbrush: Paintbrush,
  'rectangle-horizontal': RectangleHorizontal,
  signpost: Signpost,
  slice: Slice,
  sparkles: Sparkles,
  square: Square,
  stamp: Stamp,
  tag: Tag,
  ticket: Ticket,
  utensils: Utensils,
  watch: Watch,
  wind: Wind,
  wrench: Wrench,
  zap: Zap,
};

export function YardModals() {
  const [ledgerTab, setLedgerTab] = useState<
    'prices' | 'contracts' | 'upgrades' | 'purchases' | 'vehicles' | 'keepsakes'
  >('prices');
  const [priceFilter, setPriceFilter] = useState<'all' | 'priority'>('all');
  const prefersReducedMotion = useReducedMotion();

  const pauseMenuOpen = useGameStore((s) => s.pauseMenuOpen);
  const ledgerModalOpen = useGameStore((s) => s.ledgerModalOpen);
  const endOfDayModalOpen = useGameStore((s) => s.endOfDayModalOpen);
  const endOfDaySummary = useGameStore((s) => s.endOfDaySummary);

  const setPauseMenuOpen = useGameStore((s) => s.setPauseMenuOpen);
  const setCustomizerOpen = useGameStore((s) => s.setCustomizerOpen);
  const setLedgerModalOpen = useGameStore((s) => s.setLedgerModalOpen);
  const setEndOfDayModalOpen = useGameStore((s) => s.setEndOfDayModalOpen);

  const cash = useGameStore((s) => s.cash);
  const difficulty = useGameStore((s) => s.difficulty);
  const totalKgSold = useGameStore((s) => s.totalKgSold);
  const totalSalesCount = useGameStore((s) => s.totalSalesCount);
  const items = useGameStore((s) => s.items);
  const purchaseHistory = useGameStore((s) => s.purchaseHistory);
  const vehicleHistory = useGameStore((s) => s.vehicleHistory);
  const marketMultipliers = useGameStore((s) => s.marketMultipliers);
  const marketForecast = useGameStore((s) => s.marketForecast);
  const contracts = useGameStore((s) => s.contracts);
  const upgrades = useGameStore((s) => s.upgrades);
  const specialization = useGameStore((s) => s.specialization);
  const chooseSpecialization = useGameStore((s) => s.chooseSpecialization);
  const setYardOfficeOpen = useGameStore((s) => s.setYardOfficeOpen);
  const saveSlot = useGameStore((s) => s.saveSlot);
  const yardName = useGameStore((s) => s.yardName);
  const settingsReduceMotion = useGameStore((s) => Boolean(s.settings.reduceMotion));

  const persistNow = useGameStore((s) => s.persistNow);
  const resetNewGame = useGameStore((s) => s.resetNewGame);
  const showToast = useGameStore((s) => s.showToast);
  const purchaseUpgrade = useGameStore((s) => s.purchaseUpgrade);
  const refreshContracts = useGameStore((s) => s.refreshContracts);
  const startNextShift = useGameStore((s) => s.startNextShift);
  const resetForkliftPosition = useGameStore((s) => s.resetForkliftPosition);
  const setHelpOpen = useGameStore((s) => s.setHelpOpen);
  const dismissShiftGuide = useGameStore((s) => s.dismissShiftGuide);
  const shiftGuideDismissed = useGameStore((s) => s.shiftGuideDismissed);
  const returnToOffice = useGameStore((s) => s.returnToOffice);
  const returnToTitle = useGameStore((s) => s.returnToTitle);
  const setAchievementsOpen = useGameStore((s) => s.setAchievementsOpen);
  const setSettingsOpen = useGameStore((s) => s.setSettingsOpen);
  const setPassStoreOpen = useGameStore((s) => s.setPassStoreOpen);
  const ownsPass = useEntitlements((s) => s.ownsPass);
  const passHidden = useEntitlements((s) => Boolean(s.passHidden));
  const dailyJobs = useGameStore((s) => s.progression.dailyJobs.jobs);
  const yardLedger = useGameStore((s) => s.yardLedger);
  const dayNumber = useGameStore((s) => s.dayNumber);
  const buyKeepsakeWithStamps = useGameStore((s) => s.buyKeepsakeWithStamps);
  const dailyJobsDone = dailyJobs.filter((j) => j.completed).length;
  const hotGrades = useMemo(() => getHotMarketGrades(marketMultipliers), [marketMultipliers]);
  const sortedMaterials = useMemo(
    () =>
      [...MATERIAL_LIST].sort(
        (a, b) => (marketMultipliers[b.id] ?? 1) - (marketMultipliers[a.id] ?? 1)
      ),
    [marketMultipliers]
  );
  const priorityMaterials = useMemo(
    () =>
      sortedMaterials.filter((mat) => {
        const pct = Math.round(((marketMultipliers[mat.id] ?? 1) - 1) * 100);
        return pct >= 12 || Boolean(findContractOpportunityForGrade(mat.id, contracts));
      }),
    [sortedMaterials, marketMultipliers, contracts]
  );
  const visibleMaterials = priceFilter === 'priority' ? priorityMaterials : sortedMaterials;
  const [confirmNewYard, setConfirmNewYard] = useState(false);
  // Specialisation is permanent and locks the other two lines, so its buy
  // button is two-step: first tap arms it (warning + price + effect shown),
  // second tap on the same button confirms. Cancel, arming another line,
  // switching tab, closing the ledger or choosing one all disarm it.
  const [armedSpec, setArmedSpec] = useState<SpecializationId | null>(null);
  const t = useT();
  useEffect(() => {
    if (!pauseMenuOpen) setConfirmNewYard(false);
  }, [pauseMenuOpen]);
  useEffect(() => {
    if (!ledgerModalOpen || ledgerTab !== 'upgrades' || specialization) {
      setArmedSpec(null);
    }
  }, [ledgerModalOpen, ledgerTab, specialization]);

  // Focus traps for the three modal cards below (pause / ledger / EOD),
  // matching AnimatedSheet and ExitConfirm: Tab stays in the top-most
  // layer and focus returns to the opener on close.
  const eodCardRef = useRef<HTMLDivElement | null>(null);
  const ledgerCardRef = useRef<HTMLDivElement | null>(null);
  const pauseCardRef = useRef<HTMLDivElement | null>(null);
  useModalFocus(eodCardRef, endOfDayModalOpen && Boolean(endOfDaySummary));
  useModalFocus(ledgerCardRef, ledgerModalOpen);
  useModalFocus(pauseCardRef, pauseMenuOpen);

  const motionInitial = prefersReducedMotion
    ? { opacity: 0 }
    : { opacity: 0, y: 24, scale: 0.985 };
  const motionAnimate = prefersReducedMotion
    ? { opacity: 1 }
    : { opacity: 1, y: 0, scale: 1 };
  const motionExit = prefersReducedMotion
    ? { opacity: 0 }
    : { opacity: 0, y: 16, scale: 0.99 };

  // Closing the Gate card: stored on new reports; older saved reports
  // derive income/costs/net/stamp from their own printed rows (best
  // sale/machine simply absent — never invented after the fact).
  const dayCard = endOfDaySummary
    ? (endOfDaySummary.dayCard ??
      computeDayCard({
        grossSales: endOfDaySummary.grossSales,
        shiftBonusCash: endOfDaySummary.shiftBonusCash,
        challengeCash: endOfDaySummary.challengeCash,
        scrapPurchases: endOfDaySummary.scrapPurchases,
        vehiclePurchases: endOfDaySummary.vehiclePurchases,
        operatingExpenses: endOfDaySummary.operatingExpenses,
        capitalInvestments: endOfDaySummary.capitalInvestments,
        upkeepCharged: endOfDaySummary.upkeepCharged,
        crewWage: endOfDaySummary.crewWage,
        loanPayment: endOfDaySummary.loanPayment,
      }))
    : null;
  const stampReducedMotion = prefersReducedMotion || settingsReduceMotion;

  return (
    <>
    <AnimatePresence>
      {endOfDayModalOpen && endOfDaySummary && (
        <PresenceLayer
          key="eod-modal"
          className="modal-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          <motion.div
            ref={eodCardRef}
            tabIndex={-1}
            className="modal-card"
            role="dialog"
            aria-modal="true"
            aria-label={t('eod.title', { day: endOfDaySummary.dayCompleted })}
            initial={motionInitial}
            animate={motionAnimate}
            exit={motionExit}
            transition={{ type: 'spring', stiffness: 400, damping: 32 }}
          >
            <div className="modal-header">
              <div>
                <h2>{t('eod.title', { day: endOfDaySummary.dayCompleted })}</h2>
                <p className="modal-sub">
                  {endOfDaySummary.yardName
                    ? t('eod.yardLine', {
                        name: endOfDaySummary.yardName,
                        rank: txAuto(endOfDaySummary.yardRankTitle ?? ''),
                      })
                    : t('eod.sub')}
                </p>
                {!yardName && <p className="modal-sub">{t('eod.nameHint')}</p>}
                {endOfDaySummary.ledgerKeeper && (
                  <p className="modal-sub" data-testid="eod-ledger-keeper">
                    {t('eod.ledgerKeeper')}
                  </p>
                )}
                {dayCard && (
                  <motion.span
                    className={`eod-stamp eod-stamp-${dayCard.stamp}`}
                    data-testid="eod-daycard-stamp"
                    aria-hidden="true"
                    initial={
                      stampReducedMotion
                        ? { opacity: 0 }
                        : { opacity: 0, scale: 2.1, rotate: -20 }
                    }
                    animate={
                      stampReducedMotion
                        ? { opacity: 1, rotate: -6 }
                        : { opacity: 1, scale: 1, rotate: -6 }
                    }
                    transition={
                      stampReducedMotion
                        ? { duration: 0.01 }
                        : { type: 'spring', stiffness: 420, damping: 19, delay: 0.28 }
                    }
                  >
                    {t(`eod.stamp.${dayCard.stamp}` as never)}
                  </motion.span>
                )}
              </div>
              <button
                type="button"
                className="modal-close-btn"
                onClick={() => setEndOfDayModalOpen(false)}
                aria-label={t('eod.closeAria')}
              >
                <X size={20} />
              </button>
            </div>

            <ShiftQuotaPanel summary={endOfDaySummary} />

            <div className="eod-ledger-rows">
              <div className="eod-row">
                <span>{t('eod.grossSales')}</span>
                <strong className="trend-up tabular">+${endOfDaySummary.grossSales.toFixed(2)}</strong>
              </div>
              <div className="eod-row">
                <span>{t('eod.scrapPurchases')}</span>
                <strong className="trend-down tabular">-${endOfDaySummary.scrapPurchases.toFixed(2)}</strong>
              </div>
              <div className="eod-row">
                <span>{t('eod.vehiclePurchases')}</span>
                <strong className="trend-down tabular">-${endOfDaySummary.vehiclePurchases.toFixed(2)}</strong>
              </div>
              <div className="eod-row">
                <span>{t('eod.operatingExpenses')}</span>
                <strong className="trend-down tabular">-${endOfDaySummary.operatingExpenses.toFixed(2)}</strong>
              </div>
              {(endOfDaySummary.capitalInvestments ?? 0) > 0 && (
                <div className="eod-row">
                  <span>{t('eod.capitalInvestments')}</span>
                  <strong className="trend-down tabular">-${(endOfDaySummary.capitalInvestments ?? 0).toFixed(2)}</strong>
                </div>
              )}
              <div className="eod-row">
                <span>{t('eod.upkeepCharged')}</span>
                <strong className="trend-down tabular">-${endOfDaySummary.upkeepCharged.toFixed(2)}</strong>
              </div>
              {(endOfDaySummary.crewWage ?? 0) > 0 && (
                <div className="eod-row">
                  <span>{t('eod.crewWage')}</span>
                  <strong className="trend-down tabular">
                    -${(endOfDaySummary.crewWage ?? 0).toFixed(2)}
                  </strong>
                </div>
              )}
              {(endOfDaySummary.loanPayment ?? 0) > 0 && (
                <div className="eod-row">
                  <span>{t('eod.loanPayment')}</span>
                  <strong className="trend-down tabular">
                    -${(endOfDaySummary.loanPayment ?? 0).toFixed(2)}
                  </strong>
                </div>
              )}
              <div className="eod-row total">
                <span>{t('eod.netProfit')}</span>
                <strong className={`tabular ${endOfDaySummary.netProfit >= 0 ? 'trend-up' : 'trend-down'}`}>
                  {endOfDaySummary.netProfit >= 0 ? '+' : ''}${endOfDaySummary.netProfit.toFixed(2)}
                </strong>
              </div>
            </div>

            {dayCard && (
              <div className="forecast-banner eod-daycard" data-testid="eod-daycard">
                <div className="forecast-title">{t('eod.dayCardTitle')}</div>
                <div className="eod-row">
                  <span>{t('eod.dayCardIncome')}</span>
                  <strong className="trend-up tabular">+${dayCard.income.toFixed(2)}</strong>
                </div>
                <div className="eod-row">
                  <span>{t('eod.dayCardCosts')}</span>
                  <strong className="trend-down tabular">-${dayCard.costs.toFixed(2)}</strong>
                </div>
                <div className="eod-row total">
                  <span>{t('eod.dayCardNet')}</span>
                  <strong className={`tabular ${dayCard.net >= 0 ? 'trend-up' : 'trend-down'}`}>
                    {dayCard.net >= 0 ? '+' : ''}${dayCard.net.toFixed(2)}
                  </strong>
                </div>
                <div className="eod-row">
                  <span>
                    {t('eod.bestSale')}
                    {dayCard.bestSale
                      ? ` · ${t('eod.bestSaleDetail', {
                          count: dayCard.bestSale.itemCount,
                          kg: dayCard.bestSale.weightKg.toFixed(1),
                        })}`
                      : ` · ${t('eod.bestSaleNone')}`}
                  </span>
                  {dayCard.bestSale && (
                    <strong className="trend-up tabular">
                      +${dayCard.bestSale.payout.toFixed(2)}
                    </strong>
                  )}
                </div>
                <div className="eod-row">
                  <span>
                    {t('eod.bestMachine')}
                    {dayCard.bestMachine
                      ? `: ${t(`eod.machine.${dayCard.bestMachine.id}` as never)} · ${t(
                          'eod.bestMachineDetail',
                          {
                            cycles: dayCard.bestMachine.cycles,
                            kg: dayCard.bestMachine.kg.toFixed(1),
                          }
                        )}`
                      : ` · ${t('eod.bestMachineNone')}`}
                  </span>
                </div>
                {dayCard.partialTracking && (
                  <p className="eod-daycard-note">{t('eod.dayCardPartial')}</p>
                )}
              </div>
            )}

            <div className="kpi-row">
              <div className="kpi-box">
                <span>{t('eod.weightSold')}</span>
                <strong className="tabular">{fmtKg(endOfDaySummary.kgSold, 1)}</strong>
              </div>
              <div className="kpi-box">
                <span>{t('eod.contracts')}</span>
                <strong className="tabular">{endOfDaySummary.contractsCompleted}</strong>
              </div>
              <div className="kpi-box">
                <span>{t('eod.dailyJobs')}</span>
                <strong className="tabular">
                  {endOfDaySummary.dailyJobsCompleted ?? dailyJobsDone}/
                  {endOfDaySummary.dailyJobsTotal ?? dailyJobs.length}
                </strong>
              </div>
              <div className="kpi-box">
                <span>{t('eod.shiftXp')}</span>
                <strong className="tabular trend-up">
                  +{endOfDaySummary.xpEarnedShift ?? 0}
                </strong>
              </div>
            </div>

            {((endOfDaySummary.profitableStreak ?? 0) > 0 ||
              (endOfDaySummary.bestShiftProfit ?? 0) > 0) && (
              <div
                className="hot-surge-chips"
                data-testid="eod-records"
                style={{ marginBottom: 10, justifyContent: 'center' }}
              >
                {(endOfDaySummary.profitableStreak ?? 0) > 0 && (
                  <span className="hot-chip tabular">
                    {t('eod.profitStreak', {
                      count: endOfDaySummary.profitableStreak ?? 0,
                    })}
                  </span>
                )}
                {(endOfDaySummary.bestShiftProfit ?? 0) > 0 && (
                  <span className="hot-chip tabular">
                    {t('eod.bestShift', {
                      amount: Math.round(endOfDaySummary.bestShiftProfit ?? 0).toLocaleString(),
                    })}
                    {endOfDaySummary.isNewBestProfit && (
                      <span className="trend-badge hot">{t('eod.newRecord')}</span>
                    )}
                  </span>
                )}
              </div>
            )}

            {(endOfDaySummary.challengeCash ?? 0) > 0 && (
              <div className="eod-row" data-testid="eod-challenge">
                <span>
                  {t('eod.challenge', { title: endOfDaySummary.challengeTitle ?? '' })}
                  {(endOfDaySummary.challengeStreak ?? 0) > 0
                    ? ` · ${t('eod.challengeStreak', { streak: endOfDaySummary.challengeStreak ?? 0 })}`
                    : ''}
                </span>
                <strong className="trend-up tabular">
                  +${(endOfDaySummary.challengeCash ?? 0).toFixed(2)}
                </strong>
              </div>
            )}

            {endOfDaySummary.bottleneck && (
              <div
                className="forecast-banner"
                data-testid="eod-bottleneck"
                style={{ marginBottom: 10 }}
              >
                <div className="forecast-title">{t('eod.bottleneckTitle')}</div>
                <div className="forecast-item">
                  <span>
                    {t('eod.bottleneckSold', {
                      kg: endOfDaySummary.bottleneck.kgSold.toFixed(1),
                      rate: endOfDaySummary.bottleneck.kgPerShiftMinute.toFixed(1),
                    })}
                  </span>
                </div>
                <div className="forecast-item">
                  <span>
                    {t('eod.bottleneckPileup', {
                      kg: endOfDaySummary.bottleneck.pileupKg.toFixed(1),
                      pieces: endOfDaySummary.bottleneck.pileupPieces,
                    })}
                  </span>
                </div>
                {(
                  [
                    ['loose', endOfDaySummary.bottleneck.stages.loose],
                    ['sorted', endOfDaySummary.bottleneck.stages.sorted],
                    ['finished', endOfDaySummary.bottleneck.stages.finished],
                    ['onScale', endOfDaySummary.bottleneck.stages.onScale],
                    ['gate', endOfDaySummary.bottleneck.stages.gateWaiting],
                  ] as const
                )
                  .filter(([, kg]) => kg > 0)
                  .map(([stage, kg]) => (
                    <div key={stage} className="forecast-item">
                      <span>{t(`eod.stage.${stage}` as never)}</span>
                      <strong className="tabular">{fmtKg(kg, 1)}</strong>
                    </div>
                  ))}
                <p style={{ margin: '4px 0 0', fontSize: 'calc(12px * var(--text-scale, 1))', color: '#e2e8f0' }}>
                  {t(`eod.fix.${endOfDaySummary.bottleneck.kind}` as never, {
                    kg: endOfDaySummary.bottleneck.chokeKg.toFixed(1),
                  })}
                </p>
              </div>
            )}

            <div className="forecast-banner">
              <div className="forecast-title">
                <TrendingUp size={15} /> {t('eod.forecastTitle')}
              </div>
              {endOfDaySummary.forecast.map((f) => {
                const opp = findContractOpportunityForGrade(f.grade, contracts);
                return (
                  <div key={f.grade} className="forecast-item">
                    <span>
                      {MATERIAL_REGISTRY[f.grade].name}
                      {opp && (
                        <span className="trend-badge hot">
                          {t('eod.contractOverlap', { bonus: opp.contract.bonusPct })}
                        </span>
                      )}
                    </span>
                    <strong className={f.deltaPct >= 0 ? 'trend-up' : 'trend-down'}>
                      {f.deltaPct >= 0 ? `+${f.deltaPct}%` : `${f.deltaPct}%`}
                    </strong>
                  </div>
                );
              })}
            </div>

            <button
              type="button"
              className="menu-btn primary"
              style={{ width: '100%', marginTop: 12 }}
              onClick={startNextShift}
            >
              <Sun size={18} />
              <span>{t('eod.startNext', { day: endOfDaySummary.dayCompleted + 1 })}</span>
            </button>
          </motion.div>
        </PresenceLayer>
      )}

      {ledgerModalOpen && (
        <PresenceLayer
          key="ledger-modal"
          className="modal-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          <motion.div
            ref={ledgerCardRef}
            tabIndex={-1}
            className="modal-card"
            role="dialog"
            aria-modal="true"
            aria-label={t('ledger.title')}
            initial={motionInitial}
            animate={motionAnimate}
            exit={motionExit}
            transition={{ type: 'spring', stiffness: 400, damping: 32 }}
          >
            <div className="modal-header">
              <div>
                <h2>{t('ledger.title')}</h2>
                <p className="modal-sub">{t('ledger.sub')}</p>
              </div>
              <button
                type="button"
                className="modal-close-btn"
                onClick={() => setLedgerModalOpen(false)}
                aria-label={t('ledger.closeAria')}
              >
                <X size={20} />
              </button>
            </div>

            <div className="kpi-row">
              <div className="kpi-box">
                <span>{t('ledger.balance')}</span>
                <strong className="tabular">${cash.toFixed(2)}</strong>
              </div>
              <div className="kpi-box">
                <span>{t('ledger.weightSold')}</span>
                <strong className="tabular">{fmtKg(totalKgSold, 1)}</strong>
              </div>
              <div className="kpi-box">
                <span>{t('ledger.yardPieces')}</span>
                <strong className="tabular">{items.length}</strong>
              </div>
              <div className="kpi-box">
                <span>{t('ledger.dealsLogged')}</span>
                <strong className="tabular">
                  {totalSalesCount}S / {purchaseHistory.length}B
                </strong>
              </div>
            </div>

            <div className="tab-row ledger-tabs-wrap">
              <button
                type="button"
                className={`tab-btn ${ledgerTab === 'prices' ? 'active' : ''}`} aria-pressed={ledgerTab === 'prices'}
                onClick={() => setLedgerTab('prices')}
              >
                {t('ledger.tab.prices')}
              </button>
              <button
                type="button"
                className={`tab-btn ${ledgerTab === 'contracts' ? 'active' : ''}`} aria-pressed={ledgerTab === 'contracts'}
                onClick={() => setLedgerTab('contracts')}
              >
                {t('ledger.tab.orders', { count: contracts.filter((c) => !c.completed).length })}
              </button>
              <button
                type="button"
                className={`tab-btn ${ledgerTab === 'upgrades' ? 'active' : ''}`} aria-pressed={ledgerTab === 'upgrades'}
                onClick={() => setLedgerTab('upgrades')}
              >
                {t('ledger.tab.upgrades')}
              </button>
              <button
                type="button"
                className={`tab-btn ${ledgerTab === 'purchases' ? 'active' : ''}`} aria-pressed={ledgerTab === 'purchases'}
                onClick={() => setLedgerTab('purchases')}
              >
                {t('ledger.tab.lots', { count: purchaseHistory.length })}
              </button>
              <button
                type="button"
                className={`tab-btn ${ledgerTab === 'vehicles' ? 'active' : ''}`} aria-pressed={ledgerTab === 'vehicles'}
                onClick={() => setLedgerTab('vehicles')}
              >
                {t('ledger.tab.cars', { count: vehicleHistory.length })}
              </button>
              <button
                type="button"
                className={`tab-btn ${ledgerTab === 'keepsakes' ? 'active' : ''}`} aria-pressed={ledgerTab === 'keepsakes'}
                onClick={() => setLedgerTab('keepsakes')}
                data-testid="ledger-tab-keepsakes"
              >
                {t('ledger.tab.keepsakes', { count: ownedCount(yardLedger) })}
              </button>
            </div>

            {ledgerTab === 'prices' && (
              <>
                {hotGrades.length > 0 && (
                  <div className="hot-surge-banner">
                    <div className="hot-surge-title">
                      <Flame size={14} /> {t('ledger.hotDemand')}
                    </div>
                    <div className="hot-surge-chips">
                      {hotGrades.slice(0, 4).map((h) => (
                        <span key={h.grade} className="hot-chip tabular">
                          {MATERIAL_REGISTRY[h.grade].shortLabel}{' '}
                          <strong className="trend-up">+{h.deltaPct}%</strong>
                        </span>
                      ))}
                    </div>
                  </div>
                )}
                {marketForecast.length > 0 && (
                  <div className="forecast-banner" style={{ marginBottom: 10 }}>
                    <div className="forecast-title">
                      <TrendingUp size={14} /> {t('ledger.tomorrowForecast')}
                    </div>
                    {marketForecast.map((f) => (
                      <div key={f.grade} className="forecast-item">
                        <span>{f.headline}</span>
                      </div>
                    ))}
                  </div>
                )}
                <div className="stage-chip-row" style={{ marginBottom: 8 }}>
                  <button
                    type="button"
                    data-testid="price-filter-all"
                    className={`tab-btn ${priceFilter === 'all' ? 'active' : ''}`} aria-pressed={priceFilter === 'all'}
                    onClick={() => setPriceFilter('all')}
                  >
                    {t('ledger.filterAll')}
                  </button>
                  <button
                    type="button"
                    data-testid="price-filter-priority"
                    className={`tab-btn ${priceFilter === 'priority' ? 'active' : ''}`} aria-pressed={priceFilter === 'priority'}
                    onClick={() => setPriceFilter('priority')}
                  >
                    {t('ledger.filterPriority', { count: priorityMaterials.length })}
                  </button>
                </div>
                <div className="price-list">
                  {visibleMaterials.length === 0 ? (
                    <div className="empty-log">{t('ledger.filterEmpty')}</div>
                  ) : (
                    visibleMaterials.map((mat) => {
                      const spot = computeMaterialSpotPrice(mat.id, marketMultipliers);
                      const pct = Math.round(((marketMultipliers[mat.id] ?? 1) - 1) * 100);
                      const opp = findContractOpportunityForGrade(mat.id, contracts);
                      return (
                        <div key={mat.id} className="price-row">
                          <div className="price-name">
                            <span
                              className="swatch"
                              style={{ backgroundColor: mat.colorHex }}
                            />
                            <div>
                              <strong>
                                {mat.name}
                                {pct >= 12 && <span className="hot-inline-tag">{t('ledger.hotTag')}</span>}
                                {opp && (
                                  <span className="trend-badge hot">
                                    {t(opp.viaProcessing ? 'order.processBadge' : 'order.badge', {
                                      bonus: opp.contract.bonusPct,
                                    })}
                                  </span>
                                )}
                              </strong>
                              <small>
                                {mat.category === 'non_ferrous'
                                  ? t('ledger.catNonFerrous')
                                  : mat.category === 'waste'
                                    ? t('ledger.catWaste')
                                    : t('ledger.catFerrous')}
                              </small>
                            </div>
                          </div>
                          <div className="price-val tabular">
                            <strong>${spot.toFixed(2)}/kg</strong>
                            <span className={pct >= 0 ? 'trend-up' : 'trend-down'}>
                              {pct >= 0 ? `+${pct}%` : `${pct}%`}
                            </span>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </>
            )}

            {ledgerTab === 'contracts' && (
              <div className="price-list">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                  <small className="modal-sub" style={{ margin: 0 }}>
                    {t('ledger.ordersHint')}
                  </small>
                  <button
                    type="button"
                    className="secondary-action-btn"
                    style={{ minHeight: 38, fontSize: 11, display: 'inline-flex', alignItems: 'center', gap: 5 }}
                    onClick={refreshContracts}
                  >
                    <RefreshCw size={13} /> {t('ledger.refresh', { fee: applyCost(25, difficulty) })}
                  </button>
                </div>
                {contracts.map((c) => {
                  const pct = Math.min(100, Math.round((c.deliveredKg / c.targetKg) * 100));
                  return (
                    <div key={c.id} className="contract-card">
                      <div className="contract-head">
                        <div>
                          <strong>{c.title}</strong>
                          <small>{c.buyerName}</small>
                        </div>
                        <span className={`contract-badge ${c.completed ? 'done' : ''}`}>
                          {c.completed
                            ? t('ledger.completed')
                            : t('ledger.bonusDays', { bonus: c.bonusPct, days: c.daysLeft })}
                        </span>
                      </div>
                      <div className="contract-meta tabular">
                        <span>{MATERIAL_REGISTRY[c.targetGrade].name}</span>
                        <span>
                          {fmtKg(c.deliveredKg, 1)} / {fmtKg(c.targetKg, 0)} ({pct}%)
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

            {ledgerTab === 'upgrades' && (
              <div className="price-list">
                {UPGRADE_SPECS.map((spec) => {
                  const lv = upgrades[spec.id] ?? 0;
                  const maxed = lv >= spec.maxLevel;
                  const cost = applyCost(getUpgradeCost(spec, lv), difficulty);
                  return (
                    <div key={spec.id} className="upgrade-card">
                      <div className="upgrade-info">
                        <strong>
                          {spec.name} <span className="upgrade-lv">Lv {lv}/{spec.maxLevel}</span>
                        </strong>
                        <small>{spec.stationLabel} · {spec.effectPerLevelLabel}</small>
                        <small style={{ color: '#cbd5e1' }}>{spec.description}</small>
                        {installedUpgradeVisualLabel(spec.id, lv) && (
                          <small style={{ color: '#86efac' }}>
                            {t('ledger.visualInstalled', {
                              what: txAuto(installedUpgradeVisualLabel(spec.id, lv) ?? ''),
                            })}
                          </small>
                        )}
                        {nextUpgradeVisualLabel(spec.id, lv) && (
                          <small style={{ color: '#fbbf24' }}>
                            {t('ledger.visualNext', {
                              what: txAuto(nextUpgradeVisualLabel(spec.id, lv) ?? ''),
                            })}
                          </small>
                        )}
                      </div>
                      <button
                        type="button"
                        className={`menu-btn ${maxed ? '' : 'primary'}`}
                        style={{ minWidth: 108, padding: '0 12px', fontSize: 12 }}
                        disabled={maxed || cash < cost}
                        onClick={() => guardSpend(cost, 'machine', spec.name, () => purchaseUpgrade(spec.id))}
                      >
                        <ArrowUpCircle size={15} />
                        <span>{maxed ? t('ledger.maxed') : `$${cost}`}</span>
                      </button>
                    </div>
                  );
                })}

                <div className="contract-card" data-testid="specialisations">
                  <div className="contract-head">
                    <div>
                      <strong>{t('ledger.specTitle')}</strong>
                      <small>{t('ledger.specSub')}</small>
                    </div>
                  </div>
                  {SPECIALIZATIONS.map((spec) => {
                    const chosen = specialization === spec.id;
                    const armed = armedSpec === spec.id;
                    const price = applyCost(spec.cost, difficulty);
                    const level = upgrades[spec.requiresUpgrade] ?? 0;
                    const ready = level >= spec.requiredLevel;
                    const requires = UPGRADE_SPECS.find((u) => u.id === spec.requiresUpgrade);
                    return (
                      <div key={spec.id}>
                        <div className="upgrade-card" style={{ marginTop: 6 }}>
                          <div className="upgrade-info">
                            <strong>
                              {txAuto(spec.name)}
                              {chosen && <span className="upgrade-lv"> · {t('ledger.specChosen')}</span>}
                            </strong>
                            <small>{txAuto(spec.blurb)}</small>
                            {!chosen && !ready && (
                              <small style={{ color: '#cbd5e1' }}>
                                {t('ledger.specNeeds', {
                                  name: requires?.name ?? spec.requiresUpgrade,
                                  level: spec.requiredLevel,
                                })}
                              </small>
                            )}
                          </div>
                          <button
                            type="button"
                            className={`menu-btn ${chosen ? '' : armed ? 'danger' : 'primary'}`}
                            style={{ minWidth: 108, padding: '0 12px', fontSize: 12 }}
                            data-testid={`spec-buy-${spec.id}`}
                            aria-pressed={armed}
                            disabled={Boolean(specialization) || !ready || cash < price}
                            onClick={() => {
                              if (!armed) {
                                setArmedSpec(spec.id);
                                return;
                              }
                              setArmedSpec(null);
                              chooseSpecialization(spec.id);
                            }}
                          >
                            <span>
                              {chosen
                                ? t('ledger.specChosen')
                                : armed
                                  ? t('ledger.specConfirm', { price })
                                  : `$${price}`}
                            </span>
                          </button>
                        </div>
                        {armed && !chosen && (
                          <div
                            className="confirm-row"
                            role="alert"
                            data-testid={`spec-confirm-${spec.id}`}
                            style={{ flexWrap: 'wrap', marginTop: 6 }}
                          >
                            <span style={{ flex: '1 1 180px' }}>
                              {t('ledger.specArmWarning', {
                                name: txAuto(spec.name),
                                price,
                                effect: txAuto(spec.blurb),
                              })}
                            </span>
                            <button
                              type="button"
                              className="menu-btn"
                              data-testid={`spec-cancel-${spec.id}`}
                              onClick={() => setArmedSpec(null)}
                            >
                              <span>{t('data.cancel')}</span>
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {ledgerTab === 'purchases' && (
              <div className="price-list">
                {purchaseHistory.length === 0 ? (
                  <div className="empty-log">{t('ledger.emptyLots')}</div>
                ) : (
                  purchaseHistory.map((rec) => (
                    <div key={rec.id} className="purchase-row">
                      <div>
                        <strong>
                          {tx("Day {0} · {1}", [rec.dayNumber, rec.customerName])}
                        </strong>
                        <small>
                          {txAuto(MATERIAL_REGISTRY[rec.primaryGrade].shortLabel)} ·{' '}
                          {fmtKg(rec.totalWeightKg, 1)} · {tx("{0}% contam", [rec.avgContaminationPct])}
                        </small>
                        <small>
                          {tx("Ask ${0} →", [rec.askingPrice.toFixed(2)])}{' '}
                          {rec.outcome === 'purchased'
                            ? tx("Paid ${0} (Est. Resale ${1})", [rec.finalPrice.toFixed(2), rec.estimatedResaleValue.toFixed(2)])
                            : t('ledger.declined')}
                        </small>
                      </div>
                      <div className="price-val tabular">
                        {rec.outcome === 'purchased' ? (
                          <strong
                            className={
                              rec.projectedProfit >= 0 ? 'trend-up' : 'trend-down'
                            }
                          >
                            {rec.projectedProfit >= 0 ? '+' : ''}$
                            {rec.projectedProfit.toFixed(2)}
                          </strong>
                        ) : (
                          <span className="clue-muted">{t('ledger.pass')}</span>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}

{ledgerTab === 'keepsakes' && (
              <div className="price-list" data-testid="keepsakes-panel">
                <div className="keepsake-head">
                  <span className="contract-badge" data-testid="keepsake-stamps">
                    <Stamp size={12} /> {t('keepsake.stamps', { count: yardLedger.stamps })}
                  </span>
                  <small>{t('keepsake.pity', { n: pityWithin(yardLedger) })}</small>
                  <small>
                    {t('keepsake.machineLeft', {
                      left: machineRollsLeft(yardLedger, dayNumber),
                    })}
                  </small>
                </div>
                <small className="modal-sub" style={{ margin: 0 }}>
                  {t('keepsake.intro')}
                </small>
                {isLedgerComplete(yardLedger) && (
                  <div className="contract-badge done" data-testid="keepsake-full-title">
                    {t('keepsake.fullTitle')}
                  </div>
                )}
                <details className="keepsake-odds" data-testid="keepsake-odds">
                  <summary>{t('keepsake.oddsTitle')}</summary>
                  {LEDGER_SOURCE_ORDER.map((source) => {
                    const o = LEDGER_ODDS[source];
                    return (
                      <div key={source} className="keepsake-odds-row tabular">
                        <span>{t(`keepsake.odds.${source}` as never)}</span>
                        <span>
                          {t('keepsake.oddsLine', {
                            find: formatOddsPct(o.findChance),
                            common: formatOddsPct(o.common),
                            uncommon: formatOddsPct(o.uncommon),
                            rare: formatOddsPct(o.rare),
                            legend: formatOddsPct(o.legend),
                          })}
                        </span>
                      </div>
                    );
                  })}
                  <small>
                    {t('keepsake.assignment', {
                      home: formatOddsPct(HOME_SET_PCT),
                      county: formatOddsPct(COUNTY_LINE_PCT),
                      estate: formatOddsPct(ESTATE_ROW_PCT),
                    })}
                  </small>
                  <small>{t('keepsake.spill')}</small>
                  <small>{t('keepsake.pityRule', { n: PITY_ROLLS })}</small>
                  <small>
                    {t('keepsake.stampRule', {
                      c: STAMP_VALUE.common,
                      u: STAMP_VALUE.uncommon,
                      r: STAMP_VALUE.rare,
                      l: STAMP_VALUE.legend,
                      pc: STAMP_PRICE.common,
                      pu: STAMP_PRICE.uncommon,
                      pr: STAMP_PRICE.rare,
                      pl: STAMP_PRICE.legend,
                    })}
                  </small>
                  <small>{t('keepsake.noModifiers')}</small>
                </details>
                {KEEPSAKE_SETS.map((set) => {
                  const owned = setOwnedCount(yardLedger, set.id);
                  const paid = yardLedger.claimedSets.includes(set.id);
                  return (
                    <div key={set.id} className="contract-card" data-testid={`keepsake-set-${set.id}`}>
                      <div className="contract-head">
                        <div>
                          <strong>{txAuto(set.name)}</strong>
                          <small>
                            {paid
                              ? t('keepsake.setPaid')
                              : t('keepsake.setReward', {
                                  cash: set.rewardCash,
                                  xp: set.rewardXp,
                                  rep: set.rewardRep,
                                })}
                          </small>
                        </div>
                        <span className={`contract-badge ${owned >= 6 ? 'done' : ''}`}>
                          {owned}/6
                        </span>
                      </div>
                      <div className="contract-bar">
                        <div
                          className="contract-bar-fill"
                          style={{ width: `${(owned / 6) * 100}%` }}
                        />
                      </div>
                      <div className="keepsake-grid" data-testid="keepsake-grid">
                        {keepsakesInSet(set.id).map((def) => {
                          const count = yardLedger.found[def.id] ?? 0;
                          const have = count >= 1;
                          const Icon = KEEPSAKE_ICONS[def.icon] ?? Stamp;
                          const price = STAMP_PRICE[def.rarity];
                          return (
                            <div
                              key={def.id}
                              className={`keepsake-card rarity-${def.rarity} ${have ? '' : 'missing'}`}
                              data-testid={`keepsake-card-${def.id}`}
                            >
                              <span className="keepsake-medallion" aria-hidden="true">
                                <Icon size={20} />
                              </span>
                              <small className="keepsake-rarity">
                                {t(`keepsake.rarity.${def.rarity}` as never)}
                              </small>
                              <strong>{txAuto(def.name)}</strong>
                              {have ? (
                                <>
                                  <small>{txAuto(def.flavour)}</small>
                                  <small>
                                    {yardLedger.foundDay[def.id]
                                      ? t('keepsake.foundDay', {
                                          day: yardLedger.foundDay[def.id],
                                          count,
                                        })
                                      : t('keepsake.foundCount', { count })}
                                  </small>
                                </>
                              ) : (
                                <>
                                  <small>
                                    {t('keepsake.foundIn', { where: txAuto(set.sourceHint) })}
                                  </small>
                                  <button
                                    type="button"
                                    className="menu-btn primary keepsake-buy"
                                    disabled={yardLedger.stamps < price}
                                    onClick={() => buyKeepsakeWithStamps(def.id)}
                                    data-testid={`keepsake-buy-${def.id}`}
                                    aria-label={`${t('keepsake.buyStamps', { price })}: ${txAuto(def.name)}`}
                                  >
                                    <span>{t('keepsake.buyStamps', { price })}</span>
                                  </button>
                                  {yardLedger.stamps < price && (
                                    <small>
                                      {t('keepsake.needStamps', {
                                        price,
                                        have: yardLedger.stamps,
                                      })}
                                    </small>
                                  )}
                                </>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

                        {ledgerTab === 'vehicles' && (
              <div className="price-list">
                {vehicleHistory.length === 0 ? (
                  <div className="empty-log">{t('ledger.emptyCars')}</div>
                ) : (
                  vehicleHistory.map((vrec) => (
                    <div key={vrec.id} className="purchase-row">
                      <div>
                        <strong>
                          {tx("Day {0} · {1} ({2}%)", [vrec.dayNumber, vrec.modelName, vrec.overallConditionPct])}
                        </strong>
                        <small>
                          {vrec.sellerName} · {tx("{0} parts", [vrec.recoveredPartsCount])} ·{' '}
                          {vrec.shellCompleted ? tx("Shell Staged") : tx("Active Bay")}
                        </small>
                        <small>
                          {vrec.outcome === 'purchased'
                            ? tx("Paid ${0} + Exp ${1} · Rev ${2} (Est. ${3})", [vrec.purchasePrice.toFixed(0), (vrec.dismantlingExpenses + vrec.disposalExpenses).toFixed(0), vrec.revenueFromSoldParts.toFixed(0), vrec.estimatedRecoveryValue.toFixed(0)])
                            : tx("Rejected (Est. Value ${0})", [vrec.estimatedRecoveryValue.toFixed(0)])}
                        </small>
                      </div>
                      <div className="price-val tabular">
                        {vrec.outcome === 'purchased' ? (
                          <strong
                            className={
                              vrec.realizedProfit >= 0 ? 'trend-up' : 'trend-down'
                            }
                          >
                            {vrec.realizedProfit >= 0 ? '+' : ''}$
                            {vrec.realizedProfit.toFixed(2)}
                          </strong>
                        ) : (
                          <span className="clue-muted">{t('ledger.pass')}</span>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}
          </motion.div>
        </PresenceLayer>
      )}

      {pauseMenuOpen && (
        <PresenceLayer
          key="pause-modal"
          className="modal-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          <motion.div
            ref={pauseCardRef}
            tabIndex={-1}
            className="modal-card pause-card"
            role="dialog"
            aria-modal="true"
            aria-label={t('pause.title')}
            data-testid="pause-menu"
            initial={motionInitial}
            animate={motionAnimate}
            exit={motionExit}
            transition={{ type: 'spring', stiffness: 400, damping: 32 }}
          >
            <div className="modal-header">
              <div>
                <h2>{t('pause.title')}</h2>
                <p className="modal-sub">{t('pause.sub')}</p>
              </div>
              <button
                type="button"
                className="modal-close-btn"
                onClick={() => setPauseMenuOpen(false)}
                aria-label={t('pause.resume')}
              >
                <X size={20} />
              </button>
            </div>

            <div className="menu-actions-grid">
              <button
                type="button"
                className="menu-btn primary"
                data-testid="pause-resume"
                onClick={() => setPauseMenuOpen(false)}
              >
                <Play size={18} />
                <span>{t('pause.resume')}</span>
              </button>
              <button
                type="button"
                className="menu-btn"
                data-testid="pause-settings"
                onClick={() => setSettingsOpen(true)}
              >
                <Settings size={18} />
                <span>{t('pause.settings')}</span>
              </button>
              <button
                type="button"
                className="menu-btn"
                data-testid="pause-help"
                onClick={() => setHelpOpen(true)}
              >
                <CircleHelp size={18} />
                <span>{t('pause.help')}</span>
              </button>
              <button
                type="button"
                className="menu-btn"
                data-testid="pause-achievements"
                onClick={() => {
                  setPauseMenuOpen(false);
                  setAchievementsOpen(true);
                }}
              >
                <Trophy size={18} />
                <span>
                  {t('pause.achievements')}
                  {dailyJobs.length > 0 ? ` (${dailyJobsDone}/${dailyJobs.length})` : ''}
                </span>
              </button>
              <button
                type="button"
                className="menu-btn"
                data-testid="pause-customize"
                onClick={() => setCustomizerOpen(true)}
              >
                <UserRound size={18} />
                <span>{t('pause.customize')}</span>
              </button>
              <button
                type="button"
                className="menu-btn"
                data-testid="pause-office"
                onClick={() => {
                  setPauseMenuOpen(false);
                  setYardOfficeOpen(true);
                }}
              >
                <Building2 size={18} />
                <span>{t('pause.office')}</span>
              </button>
              {!passHidden && (
                <button
                  type="button"
                  className="menu-btn pass-menu-btn"
                  data-testid="pause-pass"
                  onClick={() => setPassStoreOpen(true, 'pause')}
                >
                  <Crown size={18} />
                  <span>{ownsPass ? t('pause.passActive') : t('pause.pass')}</span>
                </button>
              )}
              <button
                type="button"
                className="menu-btn"
                data-testid="pause-save"
                onClick={async () => {
                  await persistNow();
                  showToast(t('pause.saved'));
                }}
              >
                <Save size={18} />
                <span>{t('pause.save')}</span>
              </button>
              <button
                type="button"
                className="menu-btn"
                data-testid="pause-main-menu"
                onClick={() => void returnToTitle()}
              >
                <LogOut size={18} />
                <span>{t('pause.mainMenu')}</span>
              </button>
              {confirmNewYard ? (
                <div className="confirm-row" role="alert" data-testid="pause-new-yard-confirm">
                  <span>{t('pause.newYardConfirm')}</span>
                  <button
                    type="button"
                    className="menu-btn danger"
                    data-testid="pause-new-yard-yes"
                    onClick={() => {
                      setConfirmNewYard(false);
                      void resetNewGame();
                    }}
                  >
                    <RotateCcw size={18} />
                    <span>{t('pause.erase')}</span>
                  </button>
                  <button
                    type="button"
                    className="menu-btn"
                    data-testid="pause-new-yard-cancel"
                    onClick={() => setConfirmNewYard(false)}
                  >
                    <span>{t('pause.keepPlaying')}</span>
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  className="menu-btn danger"
                  data-testid="pause-new-yard"
                  onClick={() => setConfirmNewYard(true)}
                >
                  <RotateCcw size={18} />
                  <span>{t('pause.newYard')}</span>
                </button>
              )}
            </div>

            <div className="pause-secondary">
              {endOfDaySummary && (
                <button
                  type="button"
                  className="menu-btn small"
                  data-testid="pause-daycard"
                  onClick={() => {
                    setPauseMenuOpen(false);
                    setEndOfDayModalOpen(true);
                  }}
                >
                  <FileCheck2 size={15} />
                  <span>{t('pause.dayCard', { day: endOfDaySummary.dayCompleted })}</span>
                </button>
              )}
              <button
                type="button"
                className="menu-btn small"
                onClick={() => {
                  setPauseMenuOpen(false);
                  setLedgerModalOpen(true);
                  setLedgerTab('contracts');
                }}
              >
                <FileCheck2 size={15} />
                <span>{t('pause.contracts')}</span>
              </button>
              <button type="button" className="menu-btn small" onClick={resetForkliftPosition}>
                <Wrench size={15} />
                <span>{t('pause.resetForklift')}</span>
              </button>
              <button type="button" className="menu-btn small" onClick={returnToOffice}>
                <Home size={15} />
                <span>{t('pause.stuck')}</span>
              </button>
              <button type="button" className="menu-btn small" onClick={() => dismissShiftGuide()}>
                <ListChecks size={15} />
                <span>{shiftGuideDismissed ? t('pause.guideShow') : t('pause.guideHide')}</span>
              </button>
            </div>

            <div className="controls-hint">{t('pause.hint', { slot: saveSlot })}</div>
          </motion.div>
        </PresenceLayer>
      )}
    </AnimatePresence>
    <YardOfficeSheet />
    </>
  );
}
