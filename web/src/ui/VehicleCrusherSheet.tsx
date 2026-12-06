import { tx, txAuto, useLang } from '../i18n/strings';
import { useState } from 'react';
import {
  AlertTriangle,
  ArrowDownToLine,
  ArrowUpFromLine,
  Car,
  ChevronDown,
  ChevronUp,
  DoorClosed,
  DoorOpen,
  Gauge,
  Lock,
  OctagonAlert,
  PackageCheck,
  Power,
  Scissors,
  Unlock,
  Wrench,
  X,
} from 'lucide-react';
import {
  CRUSHER_CONFIG,
  calculateCrusherOutcome,
  estimateCrushedShellValues,
  type CrusherProgram,
} from '../sim/vehicleCrusher';
import { useGameStore } from '../sim/store';
import { AnimatedSheet } from './AnimatedSheet';
import { fmtKg } from './units';
import { StatusCue } from './StatusCue';

export function VehicleCrusherSheet() {
  useLang();
  const [guideOpen, setGuideOpen] = useState(false);

  const open = useGameStore((s) => s.vehicleCrusherModalOpen ?? false);
  const crusher = useGameStore((s) => s.vehicleCrusher);
  const stagedShells = useGameStore((s) => s.stagedShells);
  const heldItemId = useGameStore((s) => s.heldItemId);
  const cash = useGameStore((s) => s.cash);
  const marketMultipliers = useGameStore((s) => s.marketMultipliers);

  const setVehicleCrusherModalOpen = useGameStore(
    (s) => s.setVehicleCrusherModalOpen
  );
  const startShellTransportToCrusher = useGameStore(
    (s) => s.startShellTransportToCrusher
  );
  const toggleCrusherPlatformLock = useGameStore(
    (s) => s.toggleCrusherPlatformLock
  );
  const toggleCrusherGuards = useGameStore((s) => s.toggleCrusherGuards);
  const toggleCrusherPower = useGameStore((s) => s.toggleCrusherPower);
  const setCrusherProgram = useGameStore((s) => s.setCrusherProgram);
  const startCrusherCycle = useGameStore((s) => s.startCrusherCycle);
  const retractCrusherPlaten = useGameStore((s) => s.retractCrusherPlaten);
  const toggleCrusherDischarge = useGameStore((s) => s.toggleCrusherDischarge);
  const collectCrushedShellOutput = useGameStore(
    (s) => s.collectCrushedShellOutput
  );
  const separateCrushedShellOutput = useGameStore(
    (s) => s.separateCrushedShellOutput
  );
  const triggerCrusherEStop = useGameStore((s) => s.triggerCrusherEStop);
  const resetCrusherEStop = useGameStore((s) => s.resetCrusherEStop);
  const clearCrusherFault = useGameStore((s) => s.clearCrusherFault);
  const serviceVehicleCrusher = useGameStore(
    (s) => s.serviceVehicleCrusher
  );

  const isCycling =
    crusher.cyclePhase === 'compressing' ||
    crusher.cyclePhase === 'retracting' ||
    crusher.cyclePhase === 'loading';
  const hasFault = crusher.faultState !== 'none';

  const activeShell = crusher.loadedShell ?? crusher.transportingShell;
  const preview = activeShell
    ? calculateCrusherOutcome(activeShell, crusher.program, crusher.conditionPct)
    : null;
  const valuation = preview
    ? estimateCrushedShellValues(preview, marketMultipliers)
    : null;

  const statusText = hasFault
    ? tx("FAULT: {0}", [crusher.faultState.toUpperCase()])
    : crusher.cyclePhase === 'compressing'
      ? tx("CRUSHING")
      : crusher.cyclePhase === 'retracting'
        ? tx("RETRACTING")
        : crusher.cyclePhase === 'loading'
          ? tx("TOWING SHELL")
          : crusher.uncollectedOutput
            ? tx("CUBE READY")
            : crusher.hydraulicPowerOn
              ? tx("HPU READY")
              : tx("STANDBY");

  const statusClass = hasFault
    ? 'status-estop'
    : isCycling || crusher.uncollectedOutput
      ? 'status-running'
      : '';

  return (
    <AnimatedSheet
      open={open}
      sheetClassName="negotiation-sheet baler-sheet vehicle-crusher-sheet"
      renderContent={() => (
        <>
        <div className="modal-header">
          <div>
            <div className="customer-badge-row">
              <span className={`stripper-status-pill ${statusClass}`}>{statusText}</span>
              <span className="patience-pill tabular">{tx("Seals")}{' '}{Math.round(crusher.conditionPct)}%
              </span>
              <span className="patience-pill tabular">{tx("Crushed")}{' '}{crusher.totalShellsCrushed} ({fmtKg(crusher.totalCrushedKg, 0)})
              </span>
            </div>
            <h2>{tx("INDUSTRIAL VEHICLE SHELL CRUSHER SC-120")}</h2>
            <p className="modal-sub">{tx("Load staged vehicle shells, engage safety interlocks, compress & recover sorted metals")}</p>
          </div>
          <button
            type="button"
            className="modal-close-btn"
            onClick={() => setVehicleCrusherModalOpen(false)}
            aria-label={tx("Close vehicle crusher panel")}
          >
            <X size={20} />
          </button>
        </div>

        {/* Fault & Safety Interlock Banner */}
        {hasFault && (
          <div className="warning-strip">
            <AlertTriangle size={18} />
            <div style={{ flex: 1 }}>
              <strong>{tx("SAFETY LOCKOUT:")}{' '}{crusher.faultState.toUpperCase()}</strong>
              <div>{(crusher.faultReason && txAuto(crusher.faultReason)) ?? tx("Resolve fault condition before operating crusher.")}</div>
            </div>
            {crusher.faultState === 'estop' && (
              <button
                type="button"
                className="step-btn"
                style={{ padding: '0 12px', borderColor: '#f87171' }}
                onClick={resetCrusherEStop}
              >{tx("RESET E-STOP")}</button>
            )}
            {crusher.faultState === 'platform_interlock' && (
              <button
                type="button"
                className="step-btn"
                style={{ padding: '0 12px', borderColor: '#fbbf24' }}
                onClick={clearCrusherFault}
              >{tx("ACK LOCK")}</button>
            )}
            {crusher.faultState === 'guard_interlock' && (
              <button
                type="button"
                className="step-btn"
                style={{ padding: '0 12px', borderColor: '#fbbf24' }}
                onClick={clearCrusherFault}
              >{tx("CLOSE GUARDS")}</button>
            )}
            {crusher.faultState === 'overpressure' && (
              <button
                type="button"
                className="step-btn"
                style={{ padding: '0 12px', borderColor: '#fbbf24' }}
                onClick={() => {
                  setCrusherProgram('standard_cube');
                  clearCrusherFault();
                }}
              >{tx("SWITCH TO STANDARD")}</button>
            )}
            {crusher.faultState === 'overload' && (
              <button
                type="button"
                className="step-btn"
                style={{ padding: '0 12px', borderColor: '#fbbf24' }}
                onClick={clearCrusherFault}
              >{tx("CLEAR OVR")}</button>
            )}
            {crusher.faultState === 'hydraulic_low' && (
              <button
                type="button"
                className="step-btn"
                style={{ padding: '0 12px', borderColor: '#38bdf8' }}
                disabled={cash < CRUSHER_CONFIG.serviceCost}
                onClick={() => serviceVehicleCrusher()}
              >{tx("SERVICE ($")}{CRUSHER_CONFIG.serviceCost})
              </button>
            )}
          </div>
        )}

        {/* Step 1: Shell Selection & Transport */}
        <div className="stripper-section">
          <div className="section-title-row">
            <span>{tx("1. STAGED VEHICLE SHELL INTAKE")}</span>
            <span className={activeShell ? 'clue-ok' : 'clue-muted'}>
              {activeShell ? `${activeShell.modelName} (${activeShell.vinShort})` : tx("Sled Empty")}
            </span>
          </div>
          {activeShell ? (
            <div className="loaded-wire-row">
              <div>
                <strong>
                  {activeShell.modelName} · {fmtKg(activeShell.shellRemainingWeightKg, 0)}
                </strong>
                <small>{tx("Steel:")}{' '}{activeShell.shellComposition.steelKg}{tx("kg · Al:")}{' '}{activeShell.shellComposition.aluminumKg}{tx("kg · Cu:")}{' '}{activeShell.shellComposition.copperKg}kg
                </small>
              </div>
              <span className="tabular" style={{ color: '#38bdf8' }}>
                {crusher.cyclePhase === 'loading'
                  ? tx("Towing ({0}%)", [Math.round(crusher.transportProgress * 100)])
                  : tx("Loaded on Sled")}
              </span>
            </div>
          ) : (
            <div>
              <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginBottom: 8 }}>{tx("Select a certified stripped vehicle shell staged on the North-West Crusher Pad:")}</div>
              {stagedShells.length === 0 ? (
                <div className="empty-log" style={{ padding: '10px 0' }}>{tx("No stripped shells staged yet. Complete dismantling & move shells to staging pad!")}</div>
              ) : (
                <div className="delivery-items-list" style={{ maxHeight: 120 }}>
                  {stagedShells.map((shell) => (
                    <div key={shell.id} className="dismantle-part-row">
                      <div>
                        <strong>
                          {shell.modelName} (#{shell.vinShort})
                        </strong>
                        <small>{tx("Remaining Weight:")}{' '}{fmtKg(shell.shellRemainingWeightKg, 0)} · {shell.overallConditionPct}{tx("% Cond")}</small>
                      </div>
                      <button
                        type="button"
                        className="menu-btn primary"
                        style={{ minHeight: 34, padding: '0 12px', fontSize: 11 }}
                        disabled={isCycling || Boolean(crusher.uncollectedOutput)}
                        onClick={() => startShellTransportToCrusher(shell.id)}
                      >
                        <Car size={14} />
                        <span>{tx("LOAD CRUSHER")}</span>
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Step 2: Platform Lock & Safety Side Guards */}
        <div className="stripper-section">
          <div className="section-title-row">
            <span>{tx("2. PLATFORM LOCK & SAFETY GUARDS")}</span>
            <span className={crusher.platformLocked && crusher.guardsClosed ? 'clue-ok' : 'clue-muted'}>{tx("Platform:")}{' '}{crusher.platformLocked ? tx("LOCKED") : tx("OPEN")}{' '}{tx("· Guards:")}{' '}{crusher.guardsClosed ? tx("CLOSED") : tx("OPEN")}
            </span>
          </div>
          <div className="baler-two-col">
            <button
              type="button"
              className={`menu-btn ${crusher.platformLocked ? 'accept-btn' : ''}`}
              disabled={isCycling || !activeShell}
              onClick={toggleCrusherPlatformLock}
            >
              {crusher.platformLocked ? <Unlock size={17} /> : <Lock size={17} />}
              <span>{crusher.platformLocked ? tx("UNLOCK SLED") : tx("LOCK PLATFORM")}</span>
            </button>
            <button
              type="button"
              className={`menu-btn ${crusher.guardsClosed ? 'accept-btn' : ''}`}
              disabled={isCycling}
              onClick={toggleCrusherGuards}
            >
              {crusher.guardsClosed ? <DoorOpen size={17} /> : <DoorClosed size={17} />}
              <span>{crusher.guardsClosed ? tx("OPEN GUARDS") : tx("CLOSE GUARDS")}</span>
            </button>
          </div>
        </div>

        {/* Step 3: HPU Power & Compression Program */}
        <div className="stripper-section">
          <div className="section-title-row">
            <span>{tx("3. HPU POWER & COMPRESSION PROGRAM")}</span>
            <span className="tabular" style={{ color: '#38bdf8' }}>
              <Gauge size={13} style={{ verticalAlign: 'middle', marginRight: 4 }} />
              {Math.round(crusher.currentPressurePsi)}{' '}{tx("PSI")}</span>
          </div>

          <div className="baler-power-row" style={{ marginBottom: 8 }}>
            <button
              type="button"
              className={`menu-btn ${crusher.hydraulicPowerOn ? 'accept-btn' : ''}`}
              style={{ minHeight: 42 }}
              disabled={isCycling || crusher.faultState === 'estop'}
              onClick={toggleCrusherPower}
            >
              <Power size={16} />
              <span>{crusher.hydraulicPowerOn ? tx("HPU: ONLINE") : tx("HPU: OFF")}</span>
            </button>
            <div className="speed-grid" style={{ flex: 1 }}>
              {(
                [
                  ['standard_cube', tx("Standard Cube")],
                  ['high_density_slab', tx("High Density")],
                  ['gentle_recovery', tx("Gentle Recovery")],
                ] as Array<[CrusherProgram, string]>
              ).map(([progKey, label]) => (
                <button
                  key={progKey}
                  type="button"
                  disabled={isCycling}
                  className={`blade-btn ${crusher.program === progKey ? 'active' : ''}`}
                  onClick={() => setCrusherProgram(progKey)}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {preview && valuation && (
            <div className="yield-preview-grid tabular" style={{ marginBottom: 0 }}>
              <div className="yield-box">
                <span>{tx("CUBE WT")}</span>
                <strong style={{ color: '#bae6fd' }}>{fmtKg(preview.crushedWeightKg, 0)}</strong>
              </div>
              <div className="yield-box">
                <span>{tx("PEAK PSI")}</span>
                <strong
                  style={{
                    color:
                      preview.peakExpectedPsi >= CRUSHER_CONFIG.overpressureTripPsi
                        ? '#f87171'
                        : '#4ade80',
                  }}
                >
                  {preview.peakExpectedPsi}
                </strong>
                <StatusCue level={preview.peakExpectedPsi >= CRUSHER_CONFIG.overpressureTripPsi ? 'danger' : 'ok'} />
              </div>
              <div className="yield-box">
                <span>{tx("EST VALUE")}</span>
                <strong style={{ color: '#4ade80' }}>${valuation.estimatedSeparatedValue.toFixed(0)}</strong>
              </div>
              <div className="yield-box">
                <span>{tx("ENERGY")}</span>
                <strong style={{ color: '#f87171' }}>-${preview.energyCost.toFixed(2)}</strong>
              </div>
            </div>
          )}
        </div>

        {/* Step 4: Ram Compression & E-Stop */}
        <div className="stripper-section">
          <div className="section-title-row">
            <span>{tx("4. VERTICAL HYDRAULIC COMPRESSION STROKE")}</span>
            <span className="tabular">{Math.round(crusher.crushProgress * 100)}%</span>
          </div>
          <div className="progress-track" style={{ marginTop: 0, marginBottom: 8 }}>
            <div
              className={`progress-fill ${hasFault ? 'danger' : ''}`}
              style={{ width: `${Math.round(crusher.crushProgress * 100)}%` }}
            />
          </div>
          <div className="baler-ram-row">
            <button
              type="button"
              className="menu-btn accept-btn"
              disabled={
                isCycling ||
                hasFault ||
                !crusher.hydraulicPowerOn ||
                Boolean(crusher.uncollectedOutput) ||
                !activeShell ||
                !crusher.platformLocked ||
                !crusher.guardsClosed ||
                crusher.crushProgress > 0.02
              }
              onClick={startCrusherCycle}
            >
              <ArrowDownToLine size={17} />
              <span>{tx("CRUSH SHELL")}</span>
            </button>
            <button
              type="button"
              className="menu-btn"
              disabled={isCycling || hasFault || !crusher.hydraulicPowerOn || crusher.crushProgress <= 0.01}
              onClick={retractCrusherPlaten}
            >
              <ArrowUpFromLine size={17} />
              <span>{tx("RETRACT")}</span>
            </button>
            <button
              type="button"
              className="menu-btn danger"
              style={{ background: crusher.faultState === 'estop' ? 'rgba(220,38,38,0.28)' : undefined }}
              onClick={crusher.faultState === 'estop' ? resetCrusherEStop : triggerCrusherEStop}
            >
              <OctagonAlert size={17} />
              <span>{crusher.faultState === 'estop' ? tx("RESET") : tx("E-STOP")}</span>
            </button>
          </div>
        </div>

        {/* Step 5: Output Collection & Separation Bench */}
        <div className="stripper-section">
          <div className="section-title-row">
            <span>{tx("5. OUTPUT COLLECTION & SEPARATION BENCH")}</span>
            <span className={crusher.uncollectedOutput ? 'clue-ok' : 'clue-muted'}>
              {crusher.uncollectedOutput
                ? `${fmtKg(crusher.uncollectedOutput.crushedWeightKg, 0)} ${crusher.uncollectedOutput.compressionLabel}`
                : tx("No Output Ready")}
            </span>
          </div>
          <div className="baler-two-col">
            <button
              type="button"
              className="menu-btn"
              disabled={
                isCycling ||
                crusher.faultState === 'estop' ||
                crusher.crushProgress > 0.05 ||
                (!crusher.uncollectedOutput && !crusher.dischargeOpen)
              }
              onClick={toggleCrusherDischarge}
            >
              <span>{crusher.dischargeOpen ? tx("CLOSE GATE") : tx("OPEN GATE")}</span>
            </button>
            <button
              type="button"
              className="menu-btn primary"
              disabled={!crusher.uncollectedOutput || !crusher.dischargeOpen || Boolean(heldItemId)}
              onClick={() => {
                if (collectCrushedShellOutput()) setVehicleCrusherModalOpen(false);
              }}
            >
              <PackageCheck size={17} />
              <span>{heldItemId ? tx("HANDS FULL") : tx("COLLECT CUBE")}</span>
            </button>
          </div>

          {crusher.uncollectedOutput && crusher.dischargeOpen && !heldItemId && (
            <button
              type="button"
              className="menu-btn"
              style={{ width: '100%', marginTop: 8, borderColor: '#38bdf8', color: '#bae6fd' }}
              onClick={() => {
                if (separateCrushedShellOutput()) setVehicleCrusherModalOpen(false);
              }}
            >
              <Scissors size={16} />
              <span>{tx("SEPARATE INTO SORTED METALS & ASR RESIDUE")}</span>
            </button>
          )}
        </div>

        {/* Maintenance & Guide Footer */}
        <div className="stripper-footer-row">
          <button
            type="button"
            className="step-btn"
            style={{ padding: '0 12px', display: 'inline-flex', alignItems: 'center', gap: 6 }}
            disabled={(crusher.conditionPct >= 95 && crusher.faultState !== 'hydraulic_low') || cash < CRUSHER_CONFIG.serviceCost}
            onClick={serviceVehicleCrusher}
          >
            <Wrench size={14} />
            <span>
              {crusher.conditionPct >= 95
                ? tx("Crusher Healthy")
                : tx("Service Seals (${0})", [CRUSHER_CONFIG.serviceCost])}
            </span>
          </button>

          <button
            type="button"
            className="step-btn"
            style={{ padding: '0 12px', display: 'inline-flex', alignItems: 'center', gap: 6 }}
            onClick={() => setGuideOpen((v) => !v)}
          >
            <span>{tx("Crusher Workflow")}</span>
            {guideOpen ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
          </button>
        </div>

        {guideOpen && (
          <div className="operator-guide-box">
            <div>{tx("1. Stage a fully stripped vehicle shell (fluids drained, parts removed) on the Crusher Pad.")}</div>
            <div>{tx("2. Load shell onto crusher sled, lock platform, and close safety side guards.")}</div>
            <div>{tx("3. Turn HPU ONLINE, select compression program, and press CRUSH SHELL.")}</div>
            <div>{tx("4. When ram finishes, retract platen, open discharge gate, and COLLECT CUBE or SEPARATE on bench!")}</div>
            <div>{tx("5. Weigh and sell recovered ferrous steel, aluminum, copper, and shred residue through scale.")}</div>
          </div>
        )}
        </>
      )}
    />
  );
}
