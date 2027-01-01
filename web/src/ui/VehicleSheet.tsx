import { tx, txAuto, useLang } from '../i18n/strings';
import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Car,
  CheckCircle2,
  Droplets,
  Search,
  ShieldAlert,
  Truck,
  Wrench,
  X,
} from 'lucide-react';
import { useGameStore } from '../sim/store';
import { guardSpend } from './spendConfirm';
import { applyCost } from '../sim/difficulty';
import { MATERIAL_REGISTRY, type MetalGradeId } from '../sim/materials';
import {
  findContractOpportunityForGrade,
  getMarketTrendBadge,
} from '../sim/simulatorSystems';
import { useT } from '../i18n/strings';
import {
  VEHICLE_ECONOMY,
  computeVehicleValuationSummary,
  estimateComponentValue,
  type VehicleDismantleStage,
  type VehicleInspectionZoneId,
} from '../sim/vehicles';
import { AnimatedSheet } from './AnimatedSheet';
import { fmtKg } from './units';

const ZONE_ORDER: VehicleInspectionZoneId[] = [
  'exterior',
  'damage',
  'wheels',
  'engine',
  'interior',
  'completeness',
];

export function VehicleSheet() {
  const t = useT();
  useLang();
  const open = useGameStore((s) => s.vehicleModalOpen);
  const vehicle = useGameStore((s) => s.activeVehicle);
  const dismantlingJob = useGameStore((s) => s.dismantlingJob);
  const cash = useGameStore((s) => s.cash);
  const difficulty = useGameStore((s) => s.difficulty);
  const marketMultipliers = useGameStore((s) => s.marketMultipliers);
  const contracts = useGameStore((s) => s.contracts);

  const setVehicleModalOpen = useGameStore((s) => s.setVehicleModalOpen);
  const inspectVehicleZone = useGameStore((s) => s.inspectVehicleZone);
  const toggleVehicleHood = useGameStore((s) => s.toggleVehicleHood);
  const submitVehicleOffer = useGameStore((s) => s.submitVehicleOffer);
  const acceptVehicleAsking = useGameStore((s) => s.acceptVehicleAsking);
  const declineVehicleSeller = useGameStore((s) => s.declineVehicleSeller);
  const moveVehicleToDismantlingBay = useGameStore((s) => s.moveVehicleToDismantlingBay);
  const drainVehicleFluid = useGameStore((s) => s.drainVehicleFluid);
  const startDismantleComponent = useGameStore((s) => s.startDismantleComponent);
  const completeVehicleShell = useGameStore((s) => s.completeVehicleShell);
  const moveShellToStaging = useGameStore((s) => s.moveShellToStaging);

  const [activeStage, setActiveStage] = useState<VehicleDismantleStage>('A');
  const [allowSpillBypass, setAllowSpillBypass] = useState(false);

  const activeAsk = vehicle
    ? (vehicle.seller.currentCounterPrice ?? vehicle.seller.askingPrice)
    : 0;
  const [offerInput, setOfferInput] = useState<number>(activeAsk);

  useEffect(() => {
    if (vehicle && vehicle.owner === 'seller_offer') {
      const targetAsk = vehicle.seller.currentCounterPrice ?? vehicle.seller.askingPrice;
      const suggested = Math.max(20, Math.round(targetAsk * 0.82 * 100) / 100);
      setOfferInput(Math.min(cash, suggested));
    }
    setAllowSpillBypass(false);
  }, [
    vehicle?.id,
    vehicle?.owner,
    vehicle?.seller.currentCounterPrice,
    vehicle?.seller.askingPrice,
    cash,
    vehicle,
  ]);

  const valuation = useMemo(() => {
    if (!vehicle) return null;
    return computeVehicleValuationSummary(
      vehicle,
      marketMultipliers,
      vehicle.owner === 'seller_offer'
    );
  }, [vehicle, marketMultipliers]);

  return (
    <AnimatedSheet
      open={Boolean(open && vehicle && valuation)}
      sheetClassName="negotiation-sheet vehicle-sheet"
      renderContent={() => {
        if (!vehicle || !valuation) return null;

        if (vehicle.owner === 'seller_offer') {
          const inspectedCount = ZONE_ORDER.filter(
            (z) => vehicle.inspection[z].inspected
          ).length;
          const revealedDefects = ZONE_ORDER.map((z) => vehicle.inspection[z].hiddenDefectFound)
            .filter((d): d is string => Boolean(d));
          const canAffordAsk = cash >= activeAsk;
          const minOffer = Math.max(20, (vehicle.seller.lastPlayerOffer ?? 0) + 1);
          const maxOffer = Math.max(minOffer, Math.floor(Math.min(cash, activeAsk * 1.1)));

          const adjustOffer = (delta: number) => {
            const next = Math.max(
              20,
              Math.min(cash, Math.round((offerInput + delta) * 100) / 100)
            );
            setOfferInput(next);
          };

          return (
            <>
          <div className="modal-header">
            <div>
              <div className="customer-badge-row">
                <span
                  className="personality-pill"
                  style={{ backgroundColor: vehicle.seller.jacketColor }}
                >
                  {vehicle.seller.personalityLabel}
                </span>
                <span className="patience-pill tabular">
                  {t('cust.patience', { p: vehicle.seller.patience, max: vehicle.seller.maxRounds })}
                </span>
                <span className="patience-pill tabular">
                  {t('veh.inspected', { done: inspectedCount })}
                </span>
              </div>
              <h2>
                {vehicle.modelName} · #{vehicle.vinShort}
              </h2>
              <p className="modal-sub">
                {vehicle.seller.name} · {txAuto(vehicle.seller.claimedConditionLabel)}
              </p>
            </div>
            <button
              type="button"
              className="modal-close-btn"
              onClick={() => setVehicleModalOpen(false)}
              aria-label={t('veh.closeAria')}
            >
              <X size={20} />
            </button>
          </div>

          <div className="dialogue-box">{vehicle.seller.dialogue}</div>

          {vehicle.seller.knownDefects.length > 0 && (
            <div className="warning-strip">
              <AlertTriangle size={15} />
              <span>{tx("Seller notes:")}{' '}{vehicle.seller.knownDefects.join(' · ')}</span>
            </div>
          )}

          {revealedDefects.length > 0 && (
            <div className="warning-strip">
              <ShieldAlert size={15} />
              <span>{tx("INSPECTION ALERT:")}{' '}{revealedDefects.join(' · ')}</span>
            </div>
          )}

          <div className="stripper-section">
            <div className="section-title-row">
              <span>{t('veh.zonesTitle')}</span>
              <button
                type="button"
                className="blade-btn"
                onClick={toggleVehicleHood}
              >
                {vehicle.hoodOpen ? t('veh.closeHood') : t('veh.openHood')}
              </button>
            </div>
            <div className="inspect-zones-grid">
              {ZONE_ORDER.map((z) => {
                const rec = vehicle.inspection[z];
                return (
                  <button
                    key={z}
                    type="button"
                    className={`inspect-zone-card ${rec.inspected ? 'checked' : ''} ${rec.hiddenDefectFound && rec.inspected ? 'has-defect' : ''}`}
                    onClick={() => inspectVehicleZone(z)}
                  >
                    <div className="inspect-zone-top">
                      <strong>{rec.label}</strong>
                      <span className="tabular">
                        {rec.inspected ? `${rec.conditionPct}%` : tx("Inspect")}
                      </span>
                    </div>
                    <small>
                      {rec.inspected
                        ? rec.hiddenDefectFound
                          ? tx("DEFECT: {0}", [rec.hiddenDefectFound])
                          : rec.summary
                        : tx("Tap to inspect zone & update valuation")}
                    </small>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="yield-preview-grid">
            <div className="yield-box">
              <span>{t('veh.partsEst')}</span>
              <strong className="tabular">
                ${valuation.recoverableComponentValue.toFixed(0)}
              </strong>
            </div>
            <div className="yield-box">
              <span>{t('veh.metalsEst')}</span>
              <strong className="tabular">
                ${valuation.recoverableMaterialValue.toFixed(0)}
              </strong>
            </div>
            <div className="yield-box">
              <span>{t('veh.shellEst')}</span>
              <strong className="tabular">
                ${valuation.recoverableShellValue.toFixed(0)}
              </strong>
            </div>
            <div className="yield-box">
              <span>{t('veh.crusherCost')}</span>
              <strong className="tabular">
                -${valuation.estimatedCrushingExpense.toFixed(0)}
              </strong>
            </div>
            <div className="yield-box">
              <span>{t('veh.dismantleFluids')}</span>
              <strong className="tabular">
                {(valuation.estimatedFluidNet - valuation.estimatedDismantleExpense) >= 0
                  ? '+'
                  : ''}
                $
                {(
                  valuation.estimatedFluidNet - valuation.estimatedDismantleExpense
                ).toFixed(0)}
              </strong>
            </div>
            <div className="yield-box">
              <span>{t('veh.netRecovery')}</span>
              <strong className="tabular trend-up">
                ${valuation.netEstimatedValue.toFixed(0)}
              </strong>
            </div>
          </div>

          {(() => {
            const vehicleGrades: MetalGradeId[] = [
              'catalytic_converter',
              'copper_radiator',
              'insulated_copper_wire',
              'aluminum_sheet',
              'crushed_vehicle_shell',
            ];
            const surges = vehicleGrades
              .map((g) => ({ grade: g, badge: getMarketTrendBadge(g, marketMultipliers) }))
              .filter((x) => x.badge.status === 'hot' && x.badge.label);
            const contractMap = new Map<string, { id: string; gradeLabel: string; bonusPct: number; viaProcessing: boolean }>();
            for (const g of vehicleGrades) {
              const opp = findContractOpportunityForGrade(g, contracts);
              if (opp && !contractMap.has(opp.contract.id)) {
                contractMap.set(opp.contract.id, {
                  id: opp.contract.id,
                  gradeLabel: MATERIAL_REGISTRY[opp.contract.targetGrade].shortLabel,
                  bonusPct: opp.contract.bonusPct,
                  viaProcessing: opp.viaProcessing,
                });
              }
            }
            const contractChips = Array.from(contractMap.values());
            if (surges.length === 0 && contractChips.length === 0) return null;
            return (
              <div className="hot-surge-chips" style={{ marginBottom: 10 }}>
                {surges.slice(0, 3).map((x) => (
                  <span key={x.grade} className="hot-chip tabular">
                    {MATERIAL_REGISTRY[x.grade].shortLabel}{' '}
                    <strong className="trend-up">+{x.badge.deltaPct}%</strong>
                  </span>
                ))}
                {contractChips.slice(0, 2).map((c) => (
                  <span key={c.id} className="trend-badge hot" style={{ marginLeft: 0 }}>
                    {c.gradeLabel} ·{' '}
                    {t(c.viaProcessing ? 'order.processBadge' : 'order.badge', {
                      bonus: c.bonusPct,
                    })}
                  </span>
                ))}
              </div>
            );
          })()}

          <div className="valuation-banner">
            <div>
              <span className="stat-label">{t('veh.profitAtOffer')}</span>
              <strong
                className={`tabular ${valuation.netEstimatedValue - offerInput >= 0 ? 'trend-up' : 'trend-down'}`}
              >
                {(valuation.netEstimatedValue - offerInput) >= 0 ? '+' : ''}$
                {(valuation.netEstimatedValue - offerInput).toFixed(2)}
              </strong>
            </div>
            <div className="ask-box">
              <span className="stat-label">
                {vehicle.seller.currentCounterPrice ? t('cust.counteroffer') : t('cust.askingPrice')}
              </span>
              <strong className="tabular">${activeAsk.toFixed(2)}</strong>
            </div>
          </div>

          <div className="offer-controls">
            <div className="offer-header">
              <span>{t('veh.yourOffer')}</span>
              <strong className="tabular">${offerInput.toFixed(2)}</strong>
            </div>
            <input
              type="range"
              min={minOffer}
              max={maxOffer}
              step={5}
              value={Math.min(maxOffer, Math.max(minOffer, offerInput))}
              onChange={(e) => setOfferInput(Number(e.target.value))}
              aria-label={t('veh.yourOffer')}
            />
            <div className="stepper-row">
              <button type="button" className="step-btn" aria-label={t('cust.adjustOffer', { amount: '-$50' })} onClick={() => adjustOffer(-50)}>
                -$50
              </button>
              <button type="button" className="step-btn" aria-label={t('cust.adjustOffer', { amount: '-$10' })} onClick={() => adjustOffer(-10)}>
                -$10
              </button>
              <button type="button" className="step-btn" aria-label={t('cust.adjustOffer', { amount: '+$10' })} onClick={() => adjustOffer(10)}>
                +$10
              </button>
              <button type="button" className="step-btn" aria-label={t('cust.adjustOffer', { amount: '+$50' })} onClick={() => adjustOffer(50)}>
                +$50
              </button>
            </div>
          </div>

          <div className="negotiation-actions">
            <button
              type="button"
              className="menu-btn primary"
              onClick={() => guardSpend(offerInput, 'other', t('spend.item.vehicleOffer'), () => submitVehicleOffer(offerInput))}
              disabled={cash < 20}
            >
              <span>{t('cust.offerBtn', { amount: offerInput.toFixed(0) })}</span>
            </button>
            <button
              type="button"
              className="menu-btn accept-btn"
              onClick={() => guardSpend(activeAsk, 'vehicle', t('spend.item.vehicle'), () => acceptVehicleAsking())}
              disabled={!canAffordAsk}
            >
              <CheckCircle2 size={16} />
              <span>{t('cust.buyBtn', { amount: activeAsk.toFixed(0) })}</span>
            </button>
            <button
              type="button"
              className="menu-btn"
              onClick={() => setVehicleModalOpen(false)}
            >
              <Search size={16} />
              <span>{t('veh.inspect3d')}</span>
            </button>
            <button
              type="button"
              className="menu-btn danger"
              onClick={declineVehicleSeller}
            >
              <span>{t('cust.decline')}</span>
            </button>
          </div>
            </>
          );
        }

  // PLAYER-OWNED VEHICLE DISMANTLING SHEET
  const stageComponents = vehicle.components.filter((c) => c.stage === activeStage);
  const removedCount = vehicle.components.filter((c) => c.removed).length;
  const presentCount = vehicle.components.filter((c) => c.present).length;
  const fluidsReady = vehicle.fluids.oilDrained && vehicle.fluids.coolantDrained;
  const remainingStageAB = vehicle.components.filter(
    (c) => c.present && !c.removed && (c.stage === 'A' || c.stage === 'B')
  ).length;

  return (
    <>
        <div className="modal-header">
          <div>
            <div className="customer-badge-row">
              <span className="stripper-status-pill status-running">
                {vehicle.location === 'dismantling_bay'
                  ? t('veh.inBay')
                  : t('veh.onPad')}
              </span>
              <span className="patience-pill tabular">
                {removedCount}/{presentCount}
              </span>
              <span className="patience-pill tabular">
                ${vehicle.purchasePrice.toFixed(0)}
              </span>
            </div>
            <h2>
              {vehicle.modelName} · #{vehicle.vinShort}
            </h2>
            <p className="modal-sub">
              {vehicle.overallConditionPct}% · ${valuation.netEstimatedValue.toFixed(0)}
            </p>
          </div>
          <button
            type="button"
            className="modal-close-btn"
            onClick={() => setVehicleModalOpen(false)}
            aria-label={t('veh.closeAria')}
          >
            <X size={20} />
          </button>
        </div>

        {vehicle.location !== 'dismantling_bay' ? (
          <div className="stripper-section">
            <div className="loaded-wire-row">
              <div>
                <strong>{t('veh.onPad')}</strong>
                <small>{t('veh.padHint')}</small>
              </div>
              <button
                type="button"
                className="menu-btn primary"
                style={{ padding: '0 14px' }}
                onClick={() => moveVehicleToDismantlingBay()}
              >
                <Truck size={16} />
                <span>{t('veh.moveToBay')}</span>
              </button>
            </div>
          </div>
        ) : (
          <>
            {/* Fluid Recovery & Compliance */}
            <div className="stripper-section">
              <div className="section-title-row">
                <span>
                  <Droplets size={13} style={{ verticalAlign: 'middle', marginRight: 4 }} />
                  {t('veh.fluidsTitle')}
                </span>
                <span className={fluidsReady ? 'clue-ok' : 'clue-warn'}>
                  {fluidsReady ? t('veh.fluidsReady') : t('veh.fluidsRequired')}
                </span>
              </div>
              <div className="catch-trays-grid" style={{ marginBottom: 4 }}>
                <button
                  type="button"
                  className={`blade-btn ${vehicle.fluids.oilDrained ? 'active' : ''}`}
                  disabled={vehicle.fluids.oilDrained}
                  onClick={() => drainVehicleFluid('oil')}
                >
                  {vehicle.fluids.oilDrained
                    ? t('veh.oilDrained', {
                        net: VEHICLE_ECONOMY.oilRecycleCredit - applyCost(VEHICLE_ECONOMY.oilDrainDisposalFee, difficulty),
                      })
                    : t('veh.drainOil', {
                        liters: vehicle.fluids.engineOilLiters,
                        fee: applyCost(VEHICLE_ECONOMY.oilDrainDisposalFee, difficulty),
                        credit: VEHICLE_ECONOMY.oilRecycleCredit,
                      })}
                </button>
                <button
                  type="button"
                  className={`blade-btn ${vehicle.fluids.coolantDrained ? 'active' : ''}`}
                  disabled={vehicle.fluids.coolantDrained}
                  onClick={() => drainVehicleFluid('coolant')}
                >
                  {vehicle.fluids.coolantDrained
                    ? t('veh.coolantDrained')
                    : t('veh.drainCoolant', {
                        liters: vehicle.fluids.coolantLiters,
                        fee: applyCost(VEHICLE_ECONOMY.coolantDrainDisposalFee, difficulty),
                      })}
                </button>
              </div>
              {!fluidsReady && (
                <label
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8,
                    fontSize: 11,
                    color: '#fca5a5',
                    marginTop: 6,
                    cursor: 'pointer',
                  }}
                >
                  <input
                    type="checkbox"
                    checked={allowSpillBypass}
                    onChange={(e) => setAllowSpillBypass(e.target.checked)}
                  />
                  <span>{t('veh.riskyBypass', { fine: VEHICLE_ECONOMY.spillCleanupFine })}</span>
                </label>
              )}
            </div>

            {/* Active Dismantle Progress */}
            {dismantlingJob && (
              <div className="stripper-section">
                <div className="loaded-wire-row">
                  <strong>
                    <Wrench size={14} style={{ verticalAlign: 'middle', marginRight: 6 }} />
                    {t('veh.removing', { label: dismantlingJob.label })}
                  </strong>
                  <span className="tabular">
                    {Math.round(dismantlingJob.progress * 100)}%
                  </span>
                </div>
                <div className="progress-track">
                  <div
                    className="progress-fill"
                    style={{ width: `${Math.round(dismantlingJob.progress * 100)}%` }}
                  />
                </div>
              </div>
            )}

            {/* Stage Selector Tabs */}
            <div className="stage-chip-row">
              {(
                [
                  ['A', t('veh.stageA')],
                  ['B', t('veh.stageB')],
                  ['C', t('veh.stageC')],
                ] as Array<[VehicleDismantleStage, string]>
              ).map(([st, label]) => (
                <button
                  key={st}
                  type="button"
                  className={`tab-btn ${activeStage === st ? 'active' : ''}`} aria-pressed={activeStage === st}
                  onClick={() => setActiveStage(st)}
                >
                  {label}
                </button>
              ))}
            </div>

            {/* Components List for Active Stage */}
            <div className="delivery-items-list" style={{ maxHeight: '190px' }}>
              {stageComponents.map((comp) => {
                const estVal = estimateComponentValue(comp, marketMultipliers);
                const trend = getMarketTrendBadge(comp.outputGrade, marketMultipliers);
                const contractOpp = comp.present
                  ? findContractOpportunityForGrade(comp.outputGrade, contracts)
                  : null;
                const disabled =
                  !comp.present || comp.removed || Boolean(dismantlingJob);
                return (
                  <div key={comp.id} className="dismantle-part-row">
                    <div>
                      <strong>
                        {comp.label}
                        {comp.present && trend.label && (
                          <span className={`trend-badge ${trend.status}`}>{trend.label}</span>
                        )}
                        {contractOpp && (
                          <span className="trend-badge hot">
                            {t(contractOpp.viaProcessing ? 'order.processBadge' : 'order.badge', {
                              bonus: contractOpp.contract.bonusPct,
                            })}
                          </span>
                        )}
                      </strong>
                      <small className="tabular">
                        {comp.present
                          ? `${fmtKg(comp.weightKg, 1)} · Cond ${comp.conditionPct}% · Est. $${estVal.toFixed(2)}${comp.dismantleExpense > 0 ? ` · Cost $${applyCost(comp.dismantleExpense, difficulty)}` : ''}`
                          : t('veh.missingFromVeh')}
                      </small>
                    </div>
                    <button
                      type="button"
                      className={`blade-btn ${comp.removed ? 'active' : ''}`}
                      disabled={disabled}
                      onClick={() =>
                        startDismantleComponent(comp.id, allowSpillBypass)
                      }
                    >
                      {!comp.present
                        ? t('veh.missingBtn')
                        : comp.removed
                          ? t('veh.recoveredBtn')
                          : t('veh.removeBtn')}
                    </button>
                  </div>
                );
              })}
            </div>

            {/* Shell Weight, Composition & Crusher Staging */}
            {(() => {
              const shellContract = findContractOpportunityForGrade('crushed_vehicle_shell', contracts);
              return (
            <div className="stripper-section">
              <div className="section-title-row">
                <span>
                  <Car size={13} style={{ verticalAlign: 'middle', marginRight: 4 }} />
                  {t('veh.shellTitle')}
                  {shellContract && (
                    <span className="trend-badge hot">
                      {t(shellContract.viaProcessing ? 'order.processBadge' : 'order.badge', {
                        bonus: shellContract.contract.bonusPct,
                      })}
                    </span>
                  )}
                </span>
                <strong className="tabular">
                  {fmtKg(vehicle.shellRemainingWeightKg, 1)}
                </strong>
              </div>
              <div className="yield-preview-grid" style={{ marginBottom: 8 }}>
                <div className="yield-box">
                  <span>{t('veh.steel')}</span>
                  <strong className="tabular">
                    {fmtKg(vehicle.shellComposition.steelKg, 1)}
                  </strong>
                </div>
                <div className="yield-box">
                  <span>{t('veh.aluminum')}</span>
                  <strong className="tabular">
                    {fmtKg(vehicle.shellComposition.aluminumKg, 1)}
                  </strong>
                </div>
                <div className="yield-box">
                  <span>{t('veh.copper')}</span>
                  <strong className="tabular">
                    {fmtKg(vehicle.shellComposition.copperKg, 1)}
                  </strong>
                </div>
                <div className="yield-box">
                  <span>{t('veh.nonMetal')}</span>
                  <strong className="tabular">
                    {fmtKg(vehicle.shellComposition.nonMetallicKg, 1)}
                  </strong>
                </div>
              </div>
              <div className="negotiation-actions">
                <button
                  type="button"
                  className="menu-btn primary"
                  disabled={vehicle.shellCompleted || remainingStageAB > 0}
                  onClick={() => completeVehicleShell(allowSpillBypass)}
                >
                  <span>
                    {vehicle.shellCompleted
                      ? t('veh.shellCertified')
                      : remainingStageAB > 0
                        ? t('veh.finishAB', { left: remainingStageAB })
                        : t('veh.finalizeShell')}
                  </span>
                </button>
                <button
                  type="button"
                  className="menu-btn accept-btn"
                  disabled={!vehicle.shellCompleted}
                  onClick={() => moveShellToStaging()}
                >
                  <Truck size={16} />
                  <span>{t('veh.moveShellBtn')}</span>
                </button>
              </div>
            </div>
              );
            })()}
          </>
        )}
    </>
        );
      }}
    />
  );
}
