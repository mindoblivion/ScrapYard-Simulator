import { tx, useLang } from '../i18n/strings';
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
import { getMarketTrendBadge } from '../sim/simulatorSystems';
import { useGameStore } from '../sim/store';
import { applyCost } from '../sim/difficulty';
import { useT } from '../i18n/strings';
import { AnimatedSheet } from './AnimatedSheet';
import { fmtKg } from './units';
import { StatusCue } from './StatusCue';

export function VehicleCrusherSheet() {
  const t = useT();
  useLang();
  const [guideOpen, setGuideOpen] = useState(false);

  const open = useGameStore((s) => s.vehicleCrusherModalOpen ?? false);
  const crusher = useGameStore((s) => s.vehicleCrusher);
  const stagedShells = useGameStore((s) => s.stagedShells);
  const heldItemId = useGameStore((s) => s.heldItemId);
  const cash = useGameStore((s) => s.cash);
  const difficulty = useGameStore((s) => s.difficulty);
  const marketMultipliers = useGameStore((s) => s.marketMultipliers);
  const contracts = useGameStore((s) => s.contracts);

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
  const cubeTrend = getMarketTrendBadge('crushed_vehicle_shell', marketMultipliers);
  const steelTrend = getMarketTrendBadge('ferrous_steel', marketMultipliers);
  const activeCrusherContract = contracts.find(
    (c) =>
      !c.completed &&
      (c.targetGrade === 'crushed_vehicle_shell' || c.targetGrade === 'ferrous_steel')
  );

  const statusText = hasFault
    ? tx("FAULT: {0}", [crusher.faultState.toUpperCase()])
    : crusher.cyclePhase === 'compressing'
      ? t('crusher.statusCrushing')
      : crusher.cyclePhase === 'retracting'
        ? t('baler.statusRetracting')
        : crusher.cyclePhase === 'loading'
          ? t('crusher.statusTowing')
          : crusher.uncollectedOutput
            ? t('crusher.statusCubeReady')
            : crusher.hydraulicPowerOn
              ? t('mach.hpuReady')
              : t('mach.standby');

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
              <span className="patience-pill tabular">
                {t('mach.sealsPct', { pct: Math.round(crusher.conditionPct) })}
              </span>
              <span className="patience-pill tabular">
                {crusher.totalShellsCrushed} ({fmtKg(crusher.totalCrushedKg, 0)})
              </span>
              {cubeTrend.label && (
                <span className={`trend-badge ${cubeTrend.status}`} style={{ marginLeft: 0 }}>
                  Cube {cubeTrend.label}
                </span>
              )}
              {!cubeTrend.label && steelTrend.label && (
                <span className={`trend-badge ${steelTrend.status}`} style={{ marginLeft: 0 }}>
                  Steel {steelTrend.label}
                </span>
              )}
              {activeCrusherContract && (
                <span className="trend-badge hot" style={{ marginLeft: 0 }}>
                  {t('order.badge', { bonus: activeCrusherContract.bonusPct })}
                </span>
              )}
            </div>
            <h2>{t('crusher.title')}</h2>
            <p className="modal-sub">
              {t('crusher.sub')}
            </p>
          </div>
          <button
            type="button"
            className="modal-close-btn"
            onClick={() => setVehicleCrusherModalOpen(false)}
            aria-label={t('crusher.closeAria')}
          >
            <X size={20} />
          </button>
        </div>

        {/* Fault & Safety Interlock Banner */}
        {hasFault && (
          <div className="warning-strip">
            <AlertTriangle size={18} />
            <div style={{ flex: 1 }}>
              <strong>{t('mach.safetyLockout', { fault: crusher.faultState.toUpperCase() })}</strong>
              <div>{crusher.faultReason ?? 'Resolve fault condition before operating crusher.'}</div>
            </div>
            {crusher.faultState === 'estop' && (
              <button
                type="button"
                className="step-btn"
                style={{ padding: '0 12px', borderColor: '#f87171' }}
                onClick={resetCrusherEStop}
              >
                {t('mach.resetEStop')}
              </button>
            )}
            {crusher.faultState === 'platform_interlock' && (
              <button
                type="button"
                className="step-btn"
                style={{ padding: '0 12px', borderColor: '#fbbf24' }}
                onClick={clearCrusherFault}
              >
                {t('crusher.ackLock')}
              </button>
            )}
            {crusher.faultState === 'guard_interlock' && (
              <button
                type="button"
                className="step-btn"
                style={{ padding: '0 12px', borderColor: '#fbbf24' }}
                onClick={clearCrusherFault}
              >
                {t('crusher.closeGuards')}
              </button>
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
              >
                {t('crusher.switchStd')}
              </button>
            )}
            {crusher.faultState === 'overload' && (
              <button
                type="button"
                className="step-btn"
                style={{ padding: '0 12px', borderColor: '#fbbf24' }}
                onClick={clearCrusherFault}
              >
                {t('crusher.clearOvr')}
              </button>
            )}
            {crusher.faultState === 'hydraulic_low' && (
              <button
                type="button"
                className="step-btn"
                style={{ padding: '0 12px', borderColor: '#38bdf8' }}
                disabled={cash < applyCost(CRUSHER_CONFIG.serviceCost, difficulty)}
                onClick={() => serviceVehicleCrusher()}
              >
                {t('mach.serviceBtn', { cost: applyCost(CRUSHER_CONFIG.serviceCost, difficulty) })}
              </button>
            )}
          </div>
        )}

        {/* Step 1: Shell Selection & Transport */}
        <div className="stripper-section">
          <div className="section-title-row">
            <span>{t('crusher.step1')}</span>
            <span className={activeShell ? 'clue-ok' : 'clue-muted'}>
              {activeShell ? `${activeShell.modelName} (${activeShell.vinShort})` : t('crusher.sledEmpty')}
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
                  ? `Towing (${Math.round(crusher.transportProgress * 100)}%)`
                  : t('crusher.loadedOnSled')}
              </span>
            </div>
          ) : (
            <div>
              <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginBottom: 8 }}>
                {t('crusher.selectShellHint')}
              </div>
              {stagedShells.length === 0 ? (
                <div className="empty-log" style={{ padding: '10px 0' }}>
                  {t('crusher.emptyShellsHint')}
                </div>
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
                        <span>{t('crusher.loadBtn')}</span>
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
            <span>{t('crusher.step2')}</span>
            <span className={crusher.platformLocked && crusher.guardsClosed ? 'clue-ok' : 'clue-muted'}>
              {crusher.platformLocked ? t('mach.locked') : t('mach.open')} ·{' '}
              {crusher.guardsClosed ? t('mach.closed') : t('mach.open')}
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
              <span>{crusher.platformLocked ? t('crusher.unlockSled') : t('crusher.lockPlatform')}</span>
            </button>
            <button
              type="button"
              className={`menu-btn ${crusher.guardsClosed ? 'accept-btn' : ''}`}
              disabled={isCycling}
              onClick={toggleCrusherGuards}
            >
              {crusher.guardsClosed ? <DoorOpen size={17} /> : <DoorClosed size={17} />}
              <span>{crusher.guardsClosed ? t('crusher.openGuards') : t('crusher.closeGuards')}</span>
            </button>
          </div>
        </div>

        {/* Step 3: HPU Power & Compression Program */}
        <div className="stripper-section">
          <div className="section-title-row">
            <span>{t('crusher.step3')}</span>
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
              <span>{crusher.hydraulicPowerOn ? t('mach.hpuOnline') : t('mach.hpuOff')}</span>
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
                <span>
                  EST VALUE
                  {cubeTrend.label && (
                    <span className={`trend-badge ${cubeTrend.status}`}>{cubeTrend.label}</span>
                  )}
                </span>
                <strong style={{ color: '#4ade80' }}>${valuation.estimatedSeparatedValue.toFixed(0)}</strong>
              </div>
              <div className="yield-box">
                <span>{t('mach.energy')}</span>
                <strong style={{ color: '#f87171' }}>-${applyCost(preview.energyCost, difficulty).toFixed(2)}</strong>
              </div>
            </div>
          )}
        </div>

        {/* Step 4: Ram Compression & E-Stop */}
        <div className="stripper-section">
          <div className="section-title-row">
            <span>{t('crusher.step4')}</span>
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
              <span>{t('crusher.crushBtn')}</span>
            </button>
            <button
              type="button"
              className="menu-btn"
              disabled={isCycling || hasFault || !crusher.hydraulicPowerOn || crusher.crushProgress <= 0.01}
              onClick={retractCrusherPlaten}
            >
              <ArrowUpFromLine size={17} />
              <span>{t('mach.retract')}</span>
            </button>
            <button
              type="button"
              className="menu-btn danger"
              style={{ background: crusher.faultState === 'estop' ? 'rgba(220,38,38,0.28)' : undefined }}
              onClick={crusher.faultState === 'estop' ? resetCrusherEStop : triggerCrusherEStop}
            >
              <OctagonAlert size={17} />
              <span>{crusher.faultState === 'estop' ? t('mach.reset') : t('mach.eStop')}</span>
            </button>
          </div>
        </div>

        {/* Step 5: Output Collection & Separation Bench */}
        <div className="stripper-section">
          <div className="section-title-row">
            <span>{t('crusher.step5')}</span>
            <span className={crusher.uncollectedOutput ? 'clue-ok' : 'clue-muted'}>
              {crusher.uncollectedOutput
                ? `${fmtKg(crusher.uncollectedOutput.crushedWeightKg, 0)} ${crusher.uncollectedOutput.compressionLabel}`
                : '—'}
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
              <span>{crusher.dischargeOpen ? t('crusher.closeGate') : t('crusher.openGate')}</span>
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
              <span>{heldItemId ? t('mach.handsFull') : t('crusher.collectCube')}</span>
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
              <span>{t('crusher.separateBtn')}</span>
            </button>
          )}
        </div>

        {/* Maintenance & Guide Footer */}
        <div className="stripper-footer-row">
          <button
            type="button"
            className="step-btn"
            style={{ padding: '0 12px', display: 'inline-flex', alignItems: 'center', gap: 6 }}
            disabled={(crusher.conditionPct >= 95 && crusher.faultState !== 'hydraulic_low') || cash < applyCost(CRUSHER_CONFIG.serviceCost, difficulty)}
            onClick={serviceVehicleCrusher}
          >
            <Wrench size={14} />
            <span>
              {crusher.conditionPct >= 95
                ? t('crusher.healthy')
                : t('mach.serviceSeals', { cost: applyCost(CRUSHER_CONFIG.serviceCost, difficulty) })}
            </span>
          </button>

          <button
            type="button"
            className="step-btn"
            style={{ padding: '0 12px', display: 'inline-flex', alignItems: 'center', gap: 6 }}
            onClick={() => setGuideOpen((v) => !v)}
          >
            <span>{t('crusher.guideBtn')}</span>
            {guideOpen ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
          </button>
        </div>

        {guideOpen && (
          <div className="operator-guide-box">
            <div>{t('crusher.guide1')}</div>
            <div>{t('crusher.guide2')}</div>
            <div>{t('crusher.guide3')}</div>
            <div>{t('crusher.guide4')}</div>
            <div>{t('crusher.guide5')}</div>
          </div>
        )}
        </>
      )}
    />
  );
}
