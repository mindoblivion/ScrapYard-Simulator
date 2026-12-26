import { tx, txAuto, useLang } from '../i18n/strings';
import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ChevronDown,
  ChevronUp,
  DoorClosed,
  DoorOpen,
  Flame,
  Lock,
  OctagonAlert,
  PackageCheck,
  PauseCircle,
  Power,
  Trash2,
  Unlock,
  Wrench,
  X,
} from 'lucide-react';
import {
  ALUMINUM_STREAM_GRADES,
  COPPER_STREAM_GRADES,
  FOUNDRY_CONFIG,
  calculateSmeltPreview,
  getStreamForGrade,
  validateFoundryFeedstock,
} from '../sim/foundry';
import {
  MATERIAL_REGISTRY,
  computeEffectiveItemResaleValue,
  computeMaterialSpotPrice,
} from '../sim/materials';
import { getMarketTrendBadge } from '../sim/simulatorSystems';
import { useGameStore } from '../sim/store';
import { applyCost } from '../sim/difficulty';
import { useT } from '../i18n/strings';
import { AnimatedSheet } from './AnimatedSheet';
import { fmtKg } from './units';

export function FoundrySheet() {
  const t = useT();
  useLang();
  const [guideOpen, setGuideOpen] = useState(false);

  const open = useGameStore((s) => s.foundryModalOpen);
  const foundry = useGameStore((s) => s.foundry);
  const items = useGameStore((s) => s.items);
  const marketMultipliers = useGameStore((s) => s.marketMultipliers);
  const cash = useGameStore((s) => s.cash);
  const difficulty = useGameStore((s) => s.difficulty);
  const foundryCoilLevel = useGameStore((s) => s.upgrades.foundry_coils ?? 0);

  const setFoundryModalOpen = useGameStore((s) => s.setFoundryModalOpen);
  const toggleFoundryHatch = useGameStore((s) => s.toggleFoundryHatch);
  const toggleFoundryLock = useGameStore((s) => s.toggleFoundryLock);
  const loadFeedstockIntoFoundry = useGameStore((s) => s.loadFeedstockIntoFoundry);
  const loadChargePadContainerIntoFoundry = useGameStore(
    (s) => s.loadChargePadContainerIntoFoundry
  );
  const unloadLastFoundryItem = useGameStore((s) => s.unloadLastFoundryItem);
  const toggleFoundryPower = useGameStore((s) => s.toggleFoundryPower);
  const setFoundryTargetTemp = useGameStore((s) => s.setFoundryTargetTemp);
  const startFoundryHeating = useGameStore((s) => s.startFoundryHeating);
  const interruptFoundryHeating = useGameStore((s) => s.interruptFoundryHeating);
  const startMoltenPour = useGameStore((s) => s.startMoltenPour);
  const collectFoundryIngots = useGameStore((s) => s.collectFoundryIngots);
  const collectFoundryResidue = useGameStore((s) => s.collectFoundryResidue);
  const triggerFoundryEStop = useGameStore((s) => s.triggerFoundryEStop);
  const resetFoundryEStop = useGameStore((s) => s.resetFoundryEStop);
  const clearFoundryFault = useGameStore((s) => s.clearFoundryFault);
  const serviceFoundry = useGameStore((s) => s.serviceFoundry);

  const chargePadItems = useMemo(
    () =>
      items.filter(
        (i) => i.zone === 'foundry_charge' && i.owner !== 'customer_offer'
      ),
    [items]
  );

  const yardCandidates = useMemo(() => {
    const filtered = items.filter(
      (i) =>
        i.owner !== 'customer_offer' &&
        (COPPER_STREAM_GRADES.includes(i.grade) ||
          ALUMINUM_STREAM_GRADES.includes(i.grade))
    );
    return filtered.sort((a, b) => {
      const aPad = a.zone === 'foundry_charge' ? 1 : 0;
      const bPad = b.zone === 'foundry_charge' ? 1 : 0;
      if (aPad !== bPad) return bPad - aPad;
      const aValid = validateFoundryFeedstock(a, foundry).valid ? 1 : 0;
      const bValid = validateFoundryFeedstock(b, foundry).valid ? 1 : 0;
      if (aValid !== bValid) return bValid - aValid;
      return 0;
    });
  }, [items, foundry]);

  // Match production: foundry coils improve the effective batch recovery condition.
  const previewConditionPct = Math.min(100, foundry.conditionPct + foundryCoilLevel * 6);
  const preview = useMemo(
    () =>
      calculateSmeltPreview(
        foundry.loadedItems,
        previewConditionPct,
        foundry.targetTempC
      ),
    [foundry.loadedItems, previewConditionPct, foundry.targetTempC]
  );

  const hasFault = foundry.faultState !== 'none';
  const isBusyCycling =
    foundry.cyclePhase === 'heating' ||
    foundry.cyclePhase === 'pouring' ||
    foundry.cyclePhase === 'cooling';
  const canEditCharge =
    foundry.cyclePhase === 'idle' || foundry.cyclePhase === 'charging';

  const activeStream = foundry.stream ?? 'copper';
  const streamCfg = FOUNDRY_CONFIG[activeStream];

  const loadedKg = foundry.loadedItems.reduce((acc, i) => acc + i.weightKg, 0);

  const estimatedGrossValue = preview
    ? computeEffectiveItemResaleValue(
        preview.stream === 'copper' ? 'copper_ingot' : 'aluminum_ingot',
        preview.finishedIngotsKg,
        marketMultipliers,
        { ingotPurityPct: preview.purityPct }
      )
    : foundry.activeBatchOutput
      ? computeEffectiveItemResaleValue(
          foundry.activeBatchOutput.stream === 'copper'
            ? 'copper_ingot'
            : 'aluminum_ingot',
          foundry.activeBatchOutput.totalIngotsKg,
          marketMultipliers,
          { ingotPurityPct: foundry.activeBatchOutput.purityPct }
        )
      : 0;

  const statusText = hasFault
    ? tx("FAULT: {0}", [foundry.faultState.toUpperCase()])
    : foundry.cyclePhase === 'heating'
      ? t('foundry.statusHeating')
      : foundry.cyclePhase === 'molten_ready'
        ? t('foundry.statusMolten')
        : foundry.cyclePhase === 'pouring'
          ? t('foundry.statusPouring')
          : foundry.cyclePhase === 'cooling'
            ? t('foundry.statusCooling')
            : foundry.cyclePhase === 'ingots_ready'
              ? t('foundry.statusIngots')
              : foundry.cyclePhase === 'charging'
                ? t('foundry.statusCharging')
                : t('mach.standby');

  const statusClass = hasFault
    ? 'status-estop'
    : foundry.cyclePhase !== 'idle'
      ? 'status-running'
      : '';

  const streamBadgeLabel = foundry.stream
    ? foundry.stream === 'copper'
      ? t('foundry.streamCu')
      : t('foundry.streamAl')
    : t('foundry.streamEmpty');

  const copperIngotSpot = computeMaterialSpotPrice('copper_ingot', marketMultipliers);
  const aluminumIngotSpot = computeMaterialSpotPrice('aluminum_ingot', marketMultipliers);
  const copperIngotTrend = getMarketTrendBadge('copper_ingot', marketMultipliers);
  const aluminumIngotTrend = getMarketTrendBadge('aluminum_ingot', marketMultipliers);
  const activeIngotTrend =
    (preview?.stream ?? foundry.activeBatchOutput?.stream) === 'aluminum'
      ? aluminumIngotTrend
      : copperIngotTrend;

  return (
    <AnimatedSheet
      open={open}
      sheetClassName="negotiation-sheet baler-sheet foundry-sheet"
      renderContent={() => (
        <>
        <div className="modal-header">
          <div>
            <div className="customer-badge-row">
              <span className={`stripper-status-pill ${statusClass}`}>
                {statusText}
              </span>
              <span className="patience-pill tabular">{streamBadgeLabel}</span>
              <span className="patience-pill tabular">
                {Math.round(foundry.conditionPct)}%
              </span>
              <span className="patience-pill tabular">
                {foundry.totalBatchesCompleted} · Cu{' '}
                {foundry.totalCopperIngotsKg.toFixed(0)}kg · Al{' '}
                {foundry.totalAluminumIngotsKg.toFixed(0)}kg
              </span>
            </div>
            <h2>{t('foundry.title')}</h2>
            <p className="modal-sub">
              {t('foundry.sub')}
            </p>
          </div>
          <button
            type="button"
            className="modal-close-btn"
            onClick={() => setFoundryModalOpen(false)}
            aria-label={t('foundry.closeAria')}
          >
            <X size={20} />
          </button>
        </div>

        <div className="hot-surge-chips" style={{ marginBottom: 10 }}>
          <span className="hot-chip tabular">
            Cu Ingot ${copperIngotSpot.toFixed(2)}/kg
            {copperIngotTrend.label && (
              <span className={`trend-badge ${copperIngotTrend.status}`}>
                {copperIngotTrend.label}
              </span>
            )}
          </span>
          <span className="hot-chip tabular">
            Al Ingot ${aluminumIngotSpot.toFixed(2)}/kg
            {aluminumIngotTrend.label && (
              <span className={`trend-badge ${aluminumIngotTrend.status}`}>
                {aluminumIngotTrend.label}
              </span>
            )}
          </span>
        </div>

        {hasFault && (
          <div className="warning-strip">
            <AlertTriangle size={18} />
            <div style={{ flex: 1 }}>
              <strong>{tx("FOUNDRY FAULT:")}{' '}{foundry.faultState.toUpperCase()}</strong>
              <div>
                {(foundry.faultReason && txAuto(foundry.faultReason)) ??
                  tx("Resolve fault condition before operating foundry.")}
              </div>
            </div>
            {foundry.faultState === 'estop' && (
              <button
                type="button"
                className="step-btn"
                style={{ padding: '0 12px', borderColor: '#f87171' }}
                onClick={resetFoundryEStop}
              >
                {t('mach.resetEStop')}
              </button>
            )}
            {foundry.faultState === 'hatch_interlock' && (
              <button
                type="button"
                className="step-btn"
                style={{ padding: '0 12px', borderColor: '#fbbf24' }}
                onClick={clearFoundryFault}
              >
                {t('baler.ackInterlock')}
              </button>
            )}
            {foundry.faultState === 'overtemp' && (
              <button
                type="button"
                className="step-btn"
                style={{ padding: '0 12px', borderColor: '#fbbf24' }}
                onClick={() => {
                  setFoundryTargetTemp(streamCfg.optimalTempC);
                  clearFoundryFault();
                }}
              >
                {t('foundry.coolReset')}
              </button>
            )}
            {foundry.faultState === 'heating_interrupted' && (
              <button
                type="button"
                className="step-btn"
                style={{ padding: '0 12px', borderColor: '#fbbf24' }}
                onClick={clearFoundryFault}
              >
                {t('foundry.readyResume')}
              </button>
            )}
            {foundry.faultState === 'casting_unavailable' && (
              <button
                type="button"
                className="step-btn"
                style={{ padding: '0 12px', borderColor: '#38bdf8' }}
                onClick={clearFoundryFault}
              >
                {t('foundry.ackMoulds')}
              </button>
            )}
            {foundry.faultState === 'cooling_incomplete' && (
              <button
                type="button"
                className="step-btn"
                style={{ padding: '0 12px', borderColor: '#fbbf24' }}
                onClick={clearFoundryFault}
              >
                {t('foundry.waitCool')}
              </button>
            )}
            {foundry.faultState === 'low_utility' && (
              <button
                type="button"
                className="step-btn"
                style={{ padding: '0 12px', borderColor: '#fbbf24' }}
                onClick={clearFoundryFault}
              >
                {t('foundry.ackFunds')}
              </button>
            )}
            {foundry.faultState === 'wear_lockout' && (
              <button
                type="button"
                className="step-btn"
                style={{ padding: '0 12px', borderColor: '#38bdf8' }}
                disabled={cash < applyCost(FOUNDRY_CONFIG.serviceCost, difficulty)}
                onClick={serviceFoundry}
              >
                {t('mach.serviceBtn', { cost: applyCost(FOUNDRY_CONFIG.serviceCost, difficulty) })}
              </button>
            )}
          </div>
        )}

        {/* Step 1: Hatch, Lock & Feedstock Charging */}
        <div className="stripper-section">
          <div className="section-title-row">
            <span>
              {t('foundry.step1', {
                loaded: loadedKg.toFixed(1),
                max: FOUNDRY_CONFIG.maxCapacityKg,
              })}
            </span>
            <span
              className={
                !foundry.hatchOpen && foundry.doorLocked ? 'clue-ok' : 'clue-muted'
              }
            >
              {foundry.hatchOpen ? t('mach.open') : t('mach.closed')} ·{' '}
              {foundry.doorLocked ? t('mach.locked') : t('mach.unlocked')}
            </span>
          </div>

          <div className="baler-two-col" style={{ marginBottom: 8 }}>
            <button
              type="button"
              className={`menu-btn ${!foundry.hatchOpen ? 'accept-btn' : ''}`}
              disabled={foundry.doorLocked || !canEditCharge}
              onClick={toggleFoundryHatch}
            >
              {foundry.hatchOpen ? (
                <DoorClosed size={17} />
              ) : (
                <DoorOpen size={17} />
              )}
              <span>
                {foundry.hatchOpen ? t('foundry.closeHatch') : t('foundry.openHatch')}
              </span>
            </button>
            <button
              type="button"
              className={`menu-btn ${foundry.doorLocked ? 'accept-btn' : ''}`}
              disabled={
                (foundry.hatchOpen && !foundry.doorLocked) ||
                foundry.cyclePhase === 'heating' ||
                foundry.cyclePhase === 'pouring'
              }
              onClick={toggleFoundryLock}
            >
              {foundry.doorLocked ? (
                <Unlock size={17} />
              ) : (
                <Lock size={17} />
              )}
              <span>
                {foundry.doorLocked ? t('foundry.unlockInterlock') : t('foundry.lockInterlock')}
              </span>
            </button>
          </div>

          {foundry.loadedItems.length > 0 && (
            <div className="loaded-wire-row" style={{ marginBottom: 8 }}>
              <div>
                <strong>
                  {foundry.loadedItems.length}{' '}{tx("lot(s) charged ·")}{' '}
                  {fmtKg(loadedKg, 1)} ({foundry.stream?.toUpperCase()})
                </strong>
                <small>
                  {foundry.loadedItems
                    .slice(0, 3)
                    .map((i) => tx("{0} ({1}kg)", [i.label, i.weightKg.toFixed(1)]))
                    .join(' · ')}
                  {foundry.loadedItems.length > 3
                    ? tx(" +{0} more", [foundry.loadedItems.length - 3])
                    : ''}
                </small>
              </div>
              {canEditCharge && foundry.hatchOpen && !foundry.doorLocked && (
                <button
                  type="button"
                  className="step-btn"
                  style={{ padding: '0 10px' }}
                  onClick={unloadLastFoundryItem}
                >{tx("UNLOAD LAST")}</button>
              )}
            </div>
          )}

          {canEditCharge && (
            <>
              {chargePadItems.length > 0 && (
                <button
                  type="button"
                  className="menu-btn primary"
                  style={{ width: '100%', marginBottom: 8, minHeight: 38 }}
                  disabled={!foundry.hatchOpen || foundry.doorLocked}
                  onClick={loadChargePadContainerIntoFoundry}
                >
                  <span>
                    {t('foundry.loadPadBtn', {
                      count: chargePadItems.length,
                      weight: fmtKg(
                        chargePadItems.reduce((s, i) => s + i.weightKg, 0),
                        1
                      ),
                    })}
                  </span>
                </button>
              )}

              {yardCandidates.length === 0 ? (
                <div className="empty-log" style={{ padding: '8px 0' }}>
                  {t('foundry.emptyCandidatesHint')}
                </div>
              ) : (
                <div className="delivery-items-list" style={{ maxHeight: 140 }}>
                  {yardCandidates.slice(0, 24).map((item) => {
                    const check = validateFoundryFeedstock(item, foundry);
                    const itemStream = getStreamForGrade(item.grade);
                    const contamPct = Math.round(
                      (item.contaminationRate ?? 0) * 100
                    );
                    return (
                      <div key={item.id} className="dismantle-part-row">
                        <div>
                          <strong>
                            {MATERIAL_REGISTRY[item.grade].shortLabel} ·{' '}
                            {fmtKg(item.weightKg, 1)}
                          </strong>
                          <small>
                            {itemStream === 'copper' ? tx("Cu Stream") : tx("Al Stream")}
                            {(itemStream === 'copper'
                              ? copperIngotTrend.status === 'hot'
                              : aluminumIngotTrend.status === 'hot') && (
                              <span className="hot-inline-tag">{tx("INGOT HOT")}</span>
                            )}
                            {contamPct > 0 ? tx(" · {0}% contam", [contamPct]) : tx(" · Clean")}
                            {item.zone === 'foundry_charge' ? tx(" · On Charge Pad") : ''}
                          </small>
                        </div>
                        <button
                          type="button"
                          className="menu-btn primary"
                          style={{
                            minHeight: 32,
                            padding: '0 10px',
                            fontSize: 11,
                          }}
                          disabled={!check.valid}
                          title={check.reason}
                          onClick={() => loadFeedstockIntoFoundry(item.id)}
                        >
                          <span>{check.valid ? t('foundry.chargeBtn') : t('foundry.lockedBtn')}</span>
                        </button>
                      </div>
                    );
                  })}
                  {yardCandidates.length > 24 && (
                    <div style={{ fontSize: 11, color: 'var(--text-muted)', textAlign: 'center', padding: '4px 0' }}>
                      +{yardCandidates.length - 24}{' '}{tx("more items in yard (move priority scrap to Charge Pad)")}</div>
                  )}
                </div>
              )}
            </>
          )}
        </div>

        {/* Step 2: Furnace Power, Target Temp & Conservation Preview */}
        <div className="stripper-section">
          <div className="section-title-row">
            <span>{t('foundry.step2')}</span>
            <span className="tabular" style={{ color: '#fb923c' }}>
              <Flame
                size={13}
                style={{ verticalAlign: 'middle', marginRight: 4 }}
              />
              {Math.round(foundry.temperatureC)}°C /{' '}
              {Math.round(foundry.targetTempC)}{tx("°C (Melt")}{' '}{streamCfg.meltTempC}°C)
            </span>
          </div>

          <div className="baler-power-row" style={{ marginBottom: 8 }}>
            <button
              type="button"
              className={`menu-btn ${foundry.powerOn ? 'accept-btn' : ''}`}
              style={{ minHeight: 42 }}
              disabled={foundry.faultState === 'estop' || foundry.cyclePhase === 'pouring' || foundry.cyclePhase === 'cooling'}
              onClick={toggleFoundryPower}
            >
              <Power size={16} />
              <span>{foundry.powerOn ? t('foundry.powerOn') : t('foundry.powerOff')}</span>
            </button>
            <div className="speed-grid" style={{ flex: 1 }}>
              {(
                [
                  [streamCfg.economyTempC, tx("Eco {0}°C", [streamCfg.economyTempC])],
                  [streamCfg.optimalTempC, tx("Opt {0}°C", [streamCfg.optimalTempC])],
                  [streamCfg.highTempC, tx("Max {0}°C", [streamCfg.highTempC])],
                ] as Array<[number, string]>
              ).map(([tempVal, label]) => (
                <button
                  key={label}
                  type="button"
                  className={`blade-btn ${Math.abs(foundry.targetTempC - tempVal) <= 5 ? 'active' : ''}`}
                  disabled={foundry.cyclePhase === 'pouring' || foundry.cyclePhase === 'cooling'}
                  onClick={() => setFoundryTargetTemp(tempVal)}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {(preview || foundry.activeBatchOutput) && (
            <div className="yield-preview-grid tabular" style={{ marginBottom: 0 }}>
              <div className="yield-box">
                <span>{tx("INGOT OUTPUT")}</span>
                <strong style={{ color: '#fdba74' }}>
                  {(
                    preview?.finishedIngotsKg ??
                    foundry.activeBatchOutput?.totalIngotsKg ??
                    0
                  ).toFixed(2)}{' '}{tx("kg (")}{preview?.ingotCount ??
                    foundry.activeBatchOutput?.ingotCount ??
                    0}
                  x)
                </strong>
              </div>
              <div className="yield-box">
                <span>{tx("PURITY / GRADE")}</span>
                <strong style={{ color: '#4ade80' }}>
                  {(
                    preview?.purityPct ??
                    foundry.activeBatchOutput?.purityPct ??
                    0
                  ).toFixed(1)}
                  %
                </strong>
              </div>
              <div className="yield-box">
                <span>{tx("SLAG / LOSS")}</span>
                <strong style={{ color: '#cbd5e1' }}>
                  {(
                    preview?.recoverableResidueKg ??
                    foundry.activeBatchOutput?.recoverableResidueKg ??
                    0
                  ).toFixed(2)}{tx("kg /")}{' '}
                  {(
                    preview?.accountedProcessLossKg ??
                    foundry.activeBatchOutput?.accountedProcessLossKg ??
                    0
                  ).toFixed(2)}
                  kg
                </strong>
              </div>
              <div className="yield-box">
                <span>
                  {tx("EST VALUE / COST")}
                  {activeIngotTrend.label && (
                    <span className={`trend-badge ${activeIngotTrend.status}`}>
                      {txAuto(activeIngotTrend.label)}
                    </span>
                  )}
                </span>
                <strong style={{ color: '#4ade80' }}>
                  ${estimatedGrossValue.toFixed(0)} (-$
                  {(
                    (preview ? applyCost(preview.totalOperatingCost, difficulty) : undefined) ??
                    foundry.activeBatchOutput?.productionCostPaid ??
                    0
                  ).toFixed(2)}
                  )
                </strong>
              </div>
            </div>
          )}
        </div>

        {/* Step 3: Smelting, Molten Pour, Cooling & Collection */}
        <div className="stripper-section">
          <div className="section-title-row">
            <span>{t('foundry.step3')}</span>
            <span className="tabular">
              {foundry.cyclePhase === 'molten_ready'
                ? tx("100% MOLTEN")
                : `${Math.round(foundry.phaseProgress * 100)}%`}
            </span>
          </div>
          <div className="progress-track" style={{ marginTop: 0, marginBottom: 8 }}>
            <div
              className={`progress-fill ${hasFault ? 'danger' : ''}`}
              style={{
                width: `${
                  foundry.cyclePhase === 'molten_ready' ||
                  foundry.cyclePhase === 'ingots_ready'
                    ? 100
                    : Math.round(foundry.phaseProgress * 100)
                }%`,
              }}
            />
          </div>

          <div className="baler-ram-row" style={{ marginBottom: 8 }}>
            {foundry.cyclePhase === 'heating' ? (
              <button
                type="button"
                className="menu-btn"
                onClick={interruptFoundryHeating}
              >
                <PauseCircle size={17} />
                <span>{t('foundry.pauseHeat')}</span>
              </button>
            ) : (
              <button
                type="button"
                className="menu-btn accept-btn"
                disabled={
                  foundry.loadedItems.length === 0 ||
                  !foundry.powerOn ||
                  foundry.hatchOpen ||
                  !foundry.doorLocked ||
                  (hasFault && foundry.faultState !== 'heating_interrupted') ||
                  foundry.cyclePhase === 'molten_ready' ||
                  foundry.cyclePhase === 'pouring' ||
                  foundry.cyclePhase === 'cooling' ||
                  foundry.cyclePhase === 'ingots_ready'
                }
                onClick={startFoundryHeating}
              >
                <Flame size={17} />
                <span>
                  {foundry.faultState === 'heating_interrupted'
                    ? t('foundry.resumeHeat')
                    : t('foundry.startSmelt')}
                </span>
              </button>
            )}

            <button
              type="button"
              className="menu-btn primary"
              disabled={foundry.cyclePhase !== 'molten_ready' || hasFault}
              onClick={startMoltenPour}
            >
              <span>{t('foundry.pourMoulds')}</span>
            </button>

            <button
              type="button"
              className="menu-btn danger"
              style={{
                background:
                  foundry.faultState === 'estop'
                    ? 'rgba(220,38,38,0.28)'
                    : undefined,
              }}
              onClick={
                foundry.faultState === 'estop'
                  ? resetFoundryEStop
                  : triggerFoundryEStop
              }
            >
              <OctagonAlert size={17} />
              <span>{foundry.faultState === 'estop' ? t('mach.reset') : t('mach.eStop')}</span>
            </button>
          </div>

          <div className="baler-two-col">
            <button
              type="button"
              className="menu-btn primary"
              disabled={
                foundry.cyclePhase !== 'ingots_ready' &&
                foundry.cyclePhase !== 'cooling'
              }
              onClick={() => {
                if (collectFoundryIngots()) {
                  setFoundryModalOpen(false);
                }
              }}
            >
              <PackageCheck size={17} />
              <span>
                {foundry.cyclePhase === 'cooling'
                  ? t('foundry.coolingTemp', { temp: Math.round(foundry.temperatureC) })
                  : foundry.activeBatchOutput
                    ? t('foundry.collectIngots', { count: foundry.activeBatchOutput.ingotCount })
                    : t('foundry.noIngots')}
              </span>
            </button>

            <button
              type="button"
              className="menu-btn"
              disabled={foundry.uncollectedResidueKg < 0.05 || isBusyCycling}
              onClick={collectFoundryResidue}
            >
              <Trash2 size={17} />
              <span>
                {foundry.uncollectedResidueKg >= 0.05
                  ? t('foundry.collectSlag', { weight: fmtKg(foundry.uncollectedResidueKg, 2) })
                  : t('foundry.slagEmpty')}
              </span>
            </button>
          </div>
        </div>

        <div className="stripper-footer-row">
          <button
            type="button"
            className="step-btn"
            style={{
              padding: '0 12px',
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
            }}
            disabled={
              (foundry.conditionPct >= 95 &&
                foundry.faultState !== 'wear_lockout') ||
              cash < applyCost(FOUNDRY_CONFIG.serviceCost, difficulty)
            }
            onClick={serviceFoundry}
          >
            <Wrench size={14} />
            <span>
              {foundry.conditionPct >= 95
                ? t('foundry.healthy')
                : t('foundry.serviceLining', { cost: applyCost(FOUNDRY_CONFIG.serviceCost, difficulty) })}
            </span>
          </button>

          <button
            type="button"
            className="step-btn"
            style={{
              padding: '0 12px',
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
            }}
            onClick={() => setGuideOpen((v) => !v)}
          >
            <span>{t('foundry.guideBtn')}</span>
            {guideOpen ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
          </button>
        </div>

        {guideOpen && (
          <div className="operator-guide-box">
            <div>{t('foundry.guide1')}</div>
            <div>{t('foundry.guide2')}</div>
            <div>{t('foundry.guide3')}</div>
            <div>{t('foundry.guide4', { temp: FOUNDRY_CONFIG.safeHandlingTempC })}</div>
            <div>{t('foundry.guide5')}</div>
          </div>
        )}
        </>
      )}
    />
  );
}
