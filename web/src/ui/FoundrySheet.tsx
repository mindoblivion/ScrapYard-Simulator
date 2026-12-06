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
} from '../sim/materials';
import { useGameStore } from '../sim/store';
import { AnimatedSheet } from './AnimatedSheet';
import { fmtKg } from './units';

export function FoundrySheet() {
  useLang();
  const [guideOpen, setGuideOpen] = useState(false);

  const open = useGameStore((s) => s.foundryModalOpen);
  const foundry = useGameStore((s) => s.foundry);
  const items = useGameStore((s) => s.items);
  const marketMultipliers = useGameStore((s) => s.marketMultipliers);
  const cash = useGameStore((s) => s.cash);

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

  const preview = useMemo(
    () =>
      calculateSmeltPreview(
        foundry.loadedItems,
        foundry.conditionPct,
        foundry.targetTempC
      ),
    [foundry.loadedItems, foundry.conditionPct, foundry.targetTempC]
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
      ? tx("HEATING")
      : foundry.cyclePhase === 'molten_ready'
        ? tx("MOLTEN READY")
        : foundry.cyclePhase === 'pouring'
          ? tx("POURING")
          : foundry.cyclePhase === 'cooling'
            ? tx("COOLING")
            : foundry.cyclePhase === 'ingots_ready'
              ? tx("INGOTS READY")
              : foundry.cyclePhase === 'charging'
                ? tx("CHARGING")
                : tx("STANDBY");

  const statusClass = hasFault
    ? 'status-estop'
    : foundry.cyclePhase !== 'idle'
      ? 'status-running'
      : '';

  const streamBadgeLabel = foundry.stream
    ? foundry.stream === 'copper'
      ? tx("COPPER STREAM (Cu)")
      : tx("ALUMINUM STREAM (Al)")
    : tx("CRUCIBLE EMPTY");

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
              <span className="patience-pill tabular">{tx("Lining")}{' '}{Math.round(foundry.conditionPct)}%
              </span>
              <span className="patience-pill tabular">{tx("Batches")}{' '}{foundry.totalBatchesCompleted}{' '}{tx("· Cu")}{' '}
                {foundry.totalCopperIngotsKg.toFixed(0)}{tx("kg · Al")}{' '}
                {foundry.totalAluminumIngotsKg.toFixed(0)}kg
              </span>
            </div>
            <h2>{tx("INDUSTRIAL SMELTING & CASTING FOUNDRY")}</h2>
            <p className="modal-sub">{tx("Smelt separated Copper or Aluminum scrap into graded ingots with strict non-ferrous purity & safety interlocks")}</p>
          </div>
          <button
            type="button"
            className="modal-close-btn"
            onClick={() => setFoundryModalOpen(false)}
            aria-label={tx("Close foundry panel")}
          >
            <X size={20} />
          </button>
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
              >{tx("RESET E-STOP")}</button>
            )}
            {foundry.faultState === 'hatch_interlock' && (
              <button
                type="button"
                className="step-btn"
                style={{ padding: '0 12px', borderColor: '#fbbf24' }}
                onClick={clearFoundryFault}
              >{tx("ACK INTERLOCK")}</button>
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
              >{tx("COOL & RESET TEMP")}</button>
            )}
            {foundry.faultState === 'heating_interrupted' && (
              <button
                type="button"
                className="step-btn"
                style={{ padding: '0 12px', borderColor: '#fbbf24' }}
                onClick={clearFoundryFault}
              >{tx("READY TO RESUME")}</button>
            )}
            {foundry.faultState === 'casting_unavailable' && (
              <button
                type="button"
                className="step-btn"
                style={{ padding: '0 12px', borderColor: '#38bdf8' }}
                onClick={clearFoundryFault}
              >{tx("ACK MOULDS")}</button>
            )}
            {foundry.faultState === 'cooling_incomplete' && (
              <button
                type="button"
                className="step-btn"
                style={{ padding: '0 12px', borderColor: '#fbbf24' }}
                onClick={clearFoundryFault}
              >{tx("WAIT FOR COOL")}</button>
            )}
            {foundry.faultState === 'low_utility' && (
              <button
                type="button"
                className="step-btn"
                style={{ padding: '0 12px', borderColor: '#fbbf24' }}
                onClick={clearFoundryFault}
              >{tx("ACK FUNDS")}</button>
            )}
            {foundry.faultState === 'wear_lockout' && (
              <button
                type="button"
                className="step-btn"
                style={{ padding: '0 12px', borderColor: '#38bdf8' }}
                disabled={cash < FOUNDRY_CONFIG.serviceCost}
                onClick={serviceFoundry}
              >{tx("SERVICE ($")}{FOUNDRY_CONFIG.serviceCost})
              </button>
            )}
          </div>
        )}

        {/* Step 1: Hatch, Lock & Feedstock Charging */}
        <div className="stripper-section">
          <div className="section-title-row">
            <span>{tx("1. HATCH, INTERLOCK & CRUCIBLE FEEDSTOCK (")}{loadedKg.toFixed(1)} /{' '}
              {FOUNDRY_CONFIG.maxCapacityKg}{' '}{tx("kg)")}</span>
            <span
              className={
                !foundry.hatchOpen && foundry.doorLocked ? 'clue-ok' : 'clue-muted'
              }
            >{tx("Hatch:")}{' '}{foundry.hatchOpen ? tx("OPEN") : tx("CLOSED")}{' '}{tx("· Lock:")}{' '}
              {foundry.doorLocked ? tx("LOCKED") : tx("UNLOCKED")}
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
                {foundry.hatchOpen ? tx("CLOSE HATCH") : tx("OPEN HATCH")}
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
                {foundry.doorLocked ? tx("UNLOCK INTERLOCK") : tx("LOCK INTERLOCK")}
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
                  <span>{tx("LOAD CHARGE PAD CONTAINER (")}{chargePadItems.length}{' '}{tx("pcs ·")}{' '}
                    {chargePadItems
                      .reduce((s, i) => s + i.weightKg, 0)
                      .toFixed(1)}{' '}{tx("kg)")}</span>
                </button>
              )}

              {yardCandidates.length === 0 ? (
                <div className="empty-log" style={{ padding: '8px 0' }}>{tx("No Bare Copper, Copper Pipe, or Aluminum scrap in yard. Strip wire or bale aluminum first!")}</div>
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
                          <span>{check.valid ? tx("CHARGE") : tx("LOCKED")}</span>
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
            <span>{tx("2. INDUCTION POWER & TEMPERATURE TARGET")}</span>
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
              <span>{foundry.powerOn ? tx("FURNACE: ON") : tx("FURNACE: OFF")}</span>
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
                <span>{tx("EST VALUE / COST")}</span>
                <strong style={{ color: '#4ade80' }}>
                  ${estimatedGrossValue.toFixed(0)} (-$
                  {(
                    preview?.totalOperatingCost ??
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
            <span>{tx("3. SMELT CYCLE, POURING & INGOT COLLECTION")}</span>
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
                <span>{tx("PAUSE HEAT")}</span>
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
                    ? tx("RESUME HEAT")
                    : tx("START SMELT")}
                </span>
              </button>
            )}

            <button
              type="button"
              className="menu-btn primary"
              disabled={foundry.cyclePhase !== 'molten_ready' || hasFault}
              onClick={startMoltenPour}
            >
              <span>{tx("POUR MOULDS")}</span>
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
              <span>{foundry.faultState === 'estop' ? tx("RESET") : tx("E-STOP")}</span>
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
                  ? tx("COOLING ({0}°C)", [Math.round(foundry.temperatureC)])
                  : foundry.activeBatchOutput
                    ? tx("COLLECT {0} INGOT(S)", [foundry.activeBatchOutput.ingotCount])
                    : tx("NO INGOTS READY")}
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
                  ? tx("COLLECT SLAG ({0})", [fmtKg(foundry.uncollectedResidueKg, 2)])
                  : tx("SLAG DRUM EMPTY")}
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
              cash < FOUNDRY_CONFIG.serviceCost
            }
            onClick={serviceFoundry}
          >
            <Wrench size={14} />
            <span>
              {foundry.conditionPct >= 95
                ? tx("Crucible Healthy")
                : tx("Service Lining (${0})", [FOUNDRY_CONFIG.serviceCost])}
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
            <span>{tx("Foundry Workflow")}</span>
            {guideOpen ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
          </button>
        </div>

        {guideOpen && (
          <div className="operator-guide-box">
            <div>{tx("1. Open charging hatch and load separated Copper (Bare Copper / Pipe) or Aluminum (Bale / Sheet / Cans). Never mix streams.")}</div>
            <div>{tx("2. Close charging hatch and engage mechanical safety interlock.")}</div>
            <div>{tx("3. Switch Furnace Power ON, verify Optimal temp preset, and press START SMELT.")}</div>
            <div>{tx("4. Once Molten Ready, press POUR MOULDS and wait for cooling to finish (<")}{FOUNDRY_CONFIG.safeHandlingTempC}°C).
            </div>
            <div>{tx("5. Collect Cast Ingots onto the Cooling Pallet (carry by hand or haul pallet by Forklift to Platform Scale to sell).")}</div>
          </div>
        )}
        </>
      )}
    />
  );
}
