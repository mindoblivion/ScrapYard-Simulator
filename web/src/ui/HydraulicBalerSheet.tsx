import { tx, txAuto, useLang } from '../i18n/strings';
import { useState } from 'react';
import {
  AlertTriangle,
  ArrowDownToLine,
  ArrowUpFromLine,
  ChevronDown,
  ChevronUp,
  DoorClosed,
  DoorOpen,
  Gauge,
  Lock,
  OctagonAlert,
  PackageCheck,
  Power,
  Unlock,
  Wrench,
  X,
} from 'lucide-react';
import {
  BALER_CONFIG,
  calculateBalerCompressionOutcome,
  getBalerLoadSummary,
} from '../sim/hydraulicBaler';
import { useGameStore } from '../sim/store';
import { AnimatedSheet } from './AnimatedSheet';
import { fmtKg } from './units';
import { StatusCue } from './StatusCue';

const PRESSURE_OPTIONS: Array<{ psi: 1800 | 2400 | 3000; label: string }> = [
  { psi: 1800, label: '1800 PSI · Light' },
  { psi: 2400, label: '2400 PSI · Mill' },
  { psi: 3000, label: '3000 PSI · Max' },
];

export function HydraulicBalerSheet() {
  useLang();
  const [guideOpen, setGuideOpen] = useState(false);

  const open = useGameStore((s) => s.balerModalOpen);
  const hb = useGameStore((s) => s.hydraulicBaler);
  const heldItemId = useGameStore((s) => s.heldItemId);
  const items = useGameStore((s) => s.items);
  const cash = useGameStore((s) => s.cash);

  const setBalerModalOpen = useGameStore((s) => s.setBalerModalOpen);
  const toggleBalerDoor = useGameStore((s) => s.toggleBalerDoor);
  const toggleBalerDoorLock = useGameStore((s) => s.toggleBalerDoorLock);
  const loadScrapIntoBaler = useGameStore((s) => s.loadScrapIntoBaler);
  const unloadLastBalerItem = useGameStore((s) => s.unloadLastBalerItem);
  const toggleBalerPower = useGameStore((s) => s.toggleBalerPower);
  const setBalerTargetPressure = useGameStore((s) => s.setBalerTargetPressure);
  const startBalerCompression = useGameStore((s) => s.startBalerCompression);
  const retractBalerRam = useGameStore((s) => s.retractBalerRam);
  const toggleBalerDischarge = useGameStore((s) => s.toggleBalerDischarge);
  const collectBalerBale = useGameStore((s) => s.collectBalerBale);
  const triggerBalerEStop = useGameStore((s) => s.triggerBalerEStop);
  const resetBalerEStop = useGameStore((s) => s.resetBalerEStop);
  const clearBalerInterlock = useGameStore((s) => s.clearBalerInterlock);
  const bleedBalerPressure = useGameStore((s) => s.bleedBalerPressure);
  const clearBalerJam = useGameStore((s) => s.clearBalerJam);
  const serviceHydraulicBaler = useGameStore((s) => s.serviceHydraulicBaler);

  const heldItem = heldItemId ? items.find((i) => i.id === heldItemId) : null;
  const loadSummary = getBalerLoadSummary(hb.loadedItems);
  const isCycling = hb.ramPhase === 'extending' || hb.ramPhase === 'retracting';
  const hasFault = hb.faultState !== 'none';

  const preview =
    hb.loadedItems.length > 0
      ? calculateBalerCompressionOutcome(
          hb.loadedItems,
          hb.targetPressurePsi,
          hb.conditionPct,
          hb.jamClearedCount
        )
      : null;

  const statusText = hasFault
    ? tx("FAULT: {0}", [hb.faultState.toUpperCase()])
    : hb.ramPhase === 'extending'
      ? tx("COMPRESSING")
      : hb.ramPhase === 'retracting'
        ? tx("RETRACTING")
        : hb.uncollectedBale
          ? tx("BALE READY")
          : hb.hydraulicPowerOn
            ? tx("HPU READY")
            : tx("STANDBY");

  const statusClass = hasFault
    ? 'status-estop'
    : isCycling
      ? 'status-running'
      : hb.uncollectedBale
        ? 'status-running'
        : '';

  return (
    <AnimatedSheet
      open={open}
      sheetClassName="negotiation-sheet baler-sheet"
      renderContent={() => (
        <>
        <div className="modal-header">
          <div>
            <div className="customer-badge-row">
              <span className={`stripper-status-pill ${statusClass}`}>{statusText}</span>
              <span className="patience-pill tabular">{tx("Seals")}{' '}{Math.round(hb.conditionPct)}%
              </span>
              <span className="patience-pill tabular">{tx("Bales")}{' '}{hb.totalBalesProduced} ({fmtKg(hb.totalBaledKg, 1)})
              </span>
            </div>
            <h2>{tx("HYDRAULIC SCRAP BALER HB-40")}</h2>
            <p className="modal-sub">{tx("Load aluminum cans/sheet, lock chamber, pressurize HPU, compress & discharge bale")}</p>
          </div>
          <button
            type="button"
            className="modal-close-btn"
            onClick={() => setBalerModalOpen(false)}
            aria-label={tx("Close hydraulic baler panel")}
          >
            <X size={20} />
          </button>
        </div>

        {/* Fault & Safety Interlock Recovery Banner */}
        {hasFault && (
          <div className="warning-strip">
            <AlertTriangle size={18} />
            <div style={{ flex: 1 }}>
              <strong>{tx("SAFETY LOCKOUT:")}{' '}{hb.faultState.toUpperCase()}</strong>
              <div>{(hb.faultReason && txAuto(hb.faultReason)) ?? tx("Resolve fault condition before operating baler.")}</div>
            </div>
            {hb.faultState === 'estop' && (
              <button
                type="button"
                className="step-btn"
                style={{ padding: '0 12px', borderColor: '#f87171' }}
                onClick={resetBalerEStop}
              >{tx("RESET E-STOP")}</button>
            )}
            {hb.faultState === 'door_interlock' && (
              <button
                type="button"
                className="step-btn"
                style={{ padding: '0 12px', borderColor: '#fbbf24' }}
                onClick={clearBalerInterlock}
              >{tx("ACK INTERLOCK")}</button>
            )}
            {hb.faultState === 'overpressure' && (
              <button
                type="button"
                className="step-btn"
                style={{ padding: '0 12px', borderColor: '#fbbf24' }}
                onClick={bleedBalerPressure}
              >{tx("BLEED VALVE")}</button>
            )}
            {hb.faultState === 'jam' && (
              <button
                type="button"
                className="step-btn"
                style={{ padding: '0 12px', borderColor: '#fbbf24' }}
                onClick={clearBalerJam}
              >{tx("CLEAR JAM")}</button>
            )}
            {hb.faultState === 'hydraulic_low' && (
              <button
                type="button"
                className="step-btn"
                style={{ padding: '0 12px', borderColor: '#38bdf8' }}
                disabled={cash < BALER_CONFIG.serviceCost}
                onClick={() => serviceHydraulicBaler()}
              >{tx("SERVICE ($")}{BALER_CONFIG.serviceCost})
              </button>
            )}
          </div>
        )}

        {/* Step 1: Door & Mechanical Interlock */}
        <div className="stripper-section">
          <div className="section-title-row">
            <span>{tx("1. CHAMBER DOOR & SAFETY LATCH")}</span>
            <span className={hb.doorLocked ? 'clue-ok' : 'clue-muted'}>
              {hb.doorState.toUpperCase()} · {hb.doorLocked ? tx("LOCKED") : tx("UNLOCKED")}
            </span>
          </div>
          <div className="baler-two-col">
            <button
              type="button"
              className="menu-btn"
              disabled={isCycling || hb.doorLocked || hb.ramPosition > 0.05}
              onClick={() => toggleBalerDoor()}
            >
              {hb.doorState === 'open' ? <DoorClosed size={17} /> : <DoorOpen size={17} />}
              <span>{hb.doorState === 'open' ? tx("CLOSE DOOR") : tx("OPEN DOOR")}</span>
            </button>
            <button
              type="button"
              className={`menu-btn ${hb.doorLocked ? 'accept-btn' : ''}`}
              disabled={isCycling || (!hb.doorLocked && hb.doorState !== 'closed')}
              onClick={() => toggleBalerDoorLock()}
            >
              {hb.doorLocked ? <Unlock size={17} /> : <Lock size={17} />}
              <span>{hb.doorLocked ? tx("UNLOCK LATCH") : tx("ENGAGE LOCK")}</span>
            </button>
          </div>
        </div>

        {/* Step 2: Loading Chamber */}
        <div className="stripper-section">
          <div className="section-title-row">
            <span>{tx("2. LOADING CHAMBER")}</span>
            <span className="tabular" style={{ color: '#38bdf8' }}>
              {loadSummary.totalWeightKg.toFixed(1)} / {fmtKg(BALER_CONFIG.maxCapacityKg, 0)} ·{' '}
              {loadSummary.itemCount}/{BALER_CONFIG.maxItemCount} pcs
            </span>
          </div>
          <div className="progress-track" style={{ marginTop: 0, marginBottom: 8 }}>
            <div
              className="progress-fill"
              style={{
                width: `${Math.round(loadSummary.fillRatio * 100)}%`,
                background: 'linear-gradient(90deg, #0284c7, #38bdf8)',
              }}
            />
          </div>
          <div className="empty-chute-row">
            <span>
              {hb.loadedItems.length > 0
                ? tx("Cans: {0} · Sheet: {1}", [fmtKg(loadSummary.canKg, 1), fmtKg(loadSummary.sheetKg, 1)])
                : tx("Open door & load Aluminum Cans or Aluminum Sheet.")}
            </span>
            <div style={{ display: 'flex', gap: 6 }}>
              {hb.loadedItems.length > 0 && hb.doorState === 'open' && hb.ramPosition <= 0.05 && (
                <button
                  type="button"
                  className="step-btn"
                  style={{ padding: '0 10px' }}
                  onClick={unloadLastBalerItem}
                >{tx("Unload Last")}</button>
              )}
              {heldItem && (
                <button
                  type="button"
                  className="menu-btn primary"
                  style={{ minHeight: 40, padding: '0 12px' }}
                  onClick={() => loadScrapIntoBaler()}
                >{tx("LOAD SCRAP")}</button>
              )}
            </div>
          </div>
        </div>

        {/* Step 3: Hydraulic Power & Pressure */}
        <div className="stripper-section">
          <div className="section-title-row">
            <span>{tx("3. HYDRAULIC POWER & PRESSURE")}</span>
            <span className="tabular" style={{ color: hb.currentPressurePsi >= 2900 ? '#f87171' : '#4ade80' }}>
              <Gauge size={13} style={{ verticalAlign: 'middle', marginRight: 4 }} />
              {Math.round(hb.currentPressurePsi)}{' '}{tx("PSI")}{' '}
              <StatusCue level={hb.currentPressurePsi >= 2900 ? 'warn' : 'ok'} />
            </span>
          </div>

          <div className="baler-power-row">
            <button
              type="button"
              className={`menu-btn ${hb.hydraulicPowerOn ? 'accept-btn' : ''}`}
              style={{ minHeight: 42 }}
              disabled={isCycling || hb.faultState === 'estop'}
              onClick={() => toggleBalerPower()}
            >
              <Power size={16} />
              <span>{hb.hydraulicPowerOn ? tx("HPU: ONLINE") : tx("HPU: OFF")}</span>
            </button>
            <div className="speed-grid" style={{ flex: 1 }}>
              {PRESSURE_OPTIONS.map((opt) => (
                <button
                  key={opt.psi}
                  type="button"
                  disabled={isCycling}
                  className={`blade-btn ${hb.targetPressurePsi === opt.psi ? 'active' : ''}`}
                  onClick={() => setBalerTargetPressure(opt.psi)}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {preview && (
            <div className="yield-preview-grid tabular" style={{ marginTop: 8, marginBottom: 0 }}>
              <div className="yield-box">
                <span>{tx("BALE WT")}</span>
                <strong style={{ color: '#bae6fd' }}>{fmtKg(preview.finishedWeightKg, 1)}</strong>
              </div>
              <div className="yield-box">
                <span>{tx("GRADE")}</span>
                <strong>{preview.compressionQuality.split(' ')[0]}</strong>
              </div>
              <div className="yield-box">
                <span>{tx("PEAK PSI")}</span>
                <strong
                  style={{
                    color:
                      preview.peakExpectedPsi >= BALER_CONFIG.overpressureTripPsi
                        ? '#f87171'
                        : '#4ade80',
                  }}
                >
                  {preview.peakExpectedPsi}
                </strong>
                <StatusCue level={preview.peakExpectedPsi >= BALER_CONFIG.overpressureTripPsi ? 'danger' : 'ok'} />
              </div>
              <div className="yield-box">
                <span>{tx("ENERGY")}</span>
                <strong style={{ color: '#f87171' }}>-${preview.powerCost.toFixed(2)}</strong>
              </div>
            </div>
          )}
        </div>

        {/* Step 4: Ram Stroke & E-Stop */}
        <div className="stripper-section">
          <div className="section-title-row">
            <span>{tx("4. COMPRESSION RAM STROKE")}</span>
            <span className="tabular">{Math.round(hb.ramPosition * 100)}%</span>
          </div>
          <div className="progress-track" style={{ marginTop: 0, marginBottom: 8 }}>
            <div
              className={`progress-fill ${hasFault ? 'danger' : ''}`}
              style={{ width: `${Math.round(hb.ramPosition * 100)}%` }}
            />
          </div>
          <div className="baler-ram-row">
            <button
              type="button"
              className="menu-btn accept-btn"
              disabled={
                isCycling ||
                hasFault ||
                !hb.hydraulicPowerOn ||
                Boolean(hb.uncollectedBale) ||
                hb.ramPhase !== 'retracted' ||
                loadSummary.totalWeightKg < BALER_CONFIG.minBaleWeightKg
              }
              onClick={() => startBalerCompression()}
            >
              <ArrowDownToLine size={17} />
              <span>{tx("COMPRESS")}</span>
            </button>
            <button
              type="button"
              className="menu-btn"
              disabled={isCycling || hasFault || !hb.hydraulicPowerOn || hb.ramPosition <= 0.01}
              onClick={() => retractBalerRam()}
            >
              <ArrowUpFromLine size={17} />
              <span>{tx("RETRACT")}</span>
            </button>
            <button
              type="button"
              className="menu-btn danger"
              style={{ background: hb.faultState === 'estop' ? 'rgba(220,38,38,0.28)' : undefined }}
              onClick={hb.faultState === 'estop' ? resetBalerEStop : triggerBalerEStop}
            >
              <OctagonAlert size={17} />
              <span>{hb.faultState === 'estop' ? tx("RESET") : tx("E-STOP")}</span>
            </button>
          </div>
        </div>

        {/* Step 5: Finished Bale Discharge & Collection */}
        <div className="stripper-section">
          <div className="section-title-row">
            <span>{tx("5. BALE DISCHARGE CHUTE")}</span>
            <span className={hb.uncollectedBale ? 'clue-ok' : 'clue-muted'}>
              {hb.uncollectedBale
                ? `${fmtKg(hb.uncollectedBale.totalWeightKg, 1)} ${hb.uncollectedBale.compressionQuality}`
                : tx("No Bale Ready")}
            </span>
          </div>
          <div className="baler-two-col">
            <button
              type="button"
              className="menu-btn"
              disabled={
                isCycling ||
                hb.faultState === 'estop' ||
                hb.doorLocked ||
                hb.ramPosition > 0.05 ||
                (!hb.uncollectedBale && !hb.dischargeOpen)
              }
              onClick={() => toggleBalerDischarge()}
            >
              <span>{hb.dischargeOpen ? tx("CLOSE DISCHARGE") : tx("OPEN DISCHARGE")}</span>
            </button>
            <button
              type="button"
              className="menu-btn primary"
              disabled={!hb.uncollectedBale || !hb.dischargeOpen || Boolean(heldItemId)}
              onClick={() => {
                if (collectBalerBale()) setBalerModalOpen(false);
              }}
            >
              <PackageCheck size={17} />
              <span>{heldItemId ? tx("HANDS FULL") : tx("COLLECT BALE")}</span>
            </button>
          </div>
        </div>

        {/* Maintenance & Collapsible Guide */}
        <div className="stripper-footer-row">
          <button
            type="button"
            className="step-btn"
            style={{ padding: '0 12px', display: 'inline-flex', alignItems: 'center', gap: 6 }}
            disabled={(hb.conditionPct >= 95 && hb.faultState !== 'hydraulic_low') || cash < BALER_CONFIG.serviceCost}
            onClick={() => serviceHydraulicBaler()}
          >
            <Wrench size={14} />
            <span>
              {hb.conditionPct >= 95
                ? tx("Hydraulics Healthy")
                : tx("Service Seals (${0})", [BALER_CONFIG.serviceCost])}
            </span>
          </button>

          <button
            type="button"
            className="step-btn"
            style={{ padding: '0 12px', display: 'inline-flex', alignItems: 'center', gap: 6 }}
            onClick={() => setGuideOpen((v) => !v)}
          >
            <span>{tx("Operating Sequence")}</span>
            {guideOpen ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
          </button>
        </div>

        {guideOpen && (
          <div className="operator-guide-box">
            <div>{tx("1. Open loading door and load clean Aluminum Cans or Aluminum Sheet (1.5–18 kg).")}</div>
            <div>{tx("2. Close loading door, engage Mechanical Lock Latch, and power HPU ON.")}</div>
            <div>{tx("3. Select 2400 PSI (or 3000 PSI on lighter loads) and press COMPRESS.")}</div>
            <div>{tx("4. When ram reaches 100%, press RETRACT, unlock latch, OPEN DISCHARGE, and COLLECT BALE.")}</div>
            <div>{tx("5. Stack finished bales on the South Storage Pallet or drop on the Platform Scale to sell!")}</div>
          </div>
        )}
        </>
      )}
    />
  );
}
