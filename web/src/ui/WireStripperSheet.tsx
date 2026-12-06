import { tx, txAuto, useLang } from '../i18n/strings';
import { useState } from 'react';
import {
  AlertTriangle,
  ChevronDown,
  ChevronUp,
  OctagonAlert,
  Play,
  Recycle,
  ShieldAlert,
  Square,
  Wrench,
  X,
  Zap,
} from 'lucide-react';
import {
  WIRE_CONDITION_SPECS,
  calculateStrippingOutcome,
} from '../sim/wireStripper';
import { useGameStore } from '../sim/store';
import { AnimatedSheet } from './AnimatedSheet';
import { fmtKg } from './units';

const BLADE_OPTIONS: Array<{ value: 1 | 2 | 3 | 4 | 5; label: string }> = [
  { value: 1, label: '1 · Ultra Tight' },
  { value: 2, label: '2 · Fine #12' },
  { value: 3, label: '3 · Standard' },
  { value: 4, label: '4 · Heavy' },
  { value: 5, label: '5 · Wide Jacket' },
];

const SPEED_OPTIONS: Array<{ value: 1 | 2 | 3; label: string }> = [
  { value: 1, label: '1 · Slow' },
  { value: 2, label: '2 · Normal' },
  { value: 3, label: '3 · Fast' },
];

export function WireStripperSheet() {
  useLang();
  const [guideOpen, setGuideOpen] = useState(false);

  const open = useGameStore((s) => s.stripperModalOpen);
  const ws = useGameStore((s) => s.wireStripper);
  const heldItemId = useGameStore((s) => s.heldItemId);
  const items = useGameStore((s) => s.items);
  const cash = useGameStore((s) => s.cash);

  const setStripperModalOpen = useGameStore((s) => s.setStripperModalOpen);
  const loadWireIntoStripper = useGameStore((s) => s.loadWireIntoStripper);
  const unloadWireFromStripper = useGameStore((s) => s.unloadWireFromStripper);
  const setStripperBlade = useGameStore((s) => s.setStripperBlade);
  const setStripperSpeed = useGameStore((s) => s.setStripperSpeed);
  const startWireStripper = useGameStore((s) => s.startWireStripper);
  const stopWireStripper = useGameStore((s) => s.stopWireStripper);
  const triggerWireStripperEStop = useGameStore((s) => s.triggerWireStripperEStop);
  const resetWireStripperEStop = useGameStore((s) => s.resetWireStripperEStop);
  const clearWireStripperJam = useGameStore((s) => s.clearWireStripperJam);
  const collectStrippedCopper = useGameStore((s) => s.collectStrippedCopper);
  const collectStrippedInsulation = useGameStore((s) => s.collectStrippedInsulation);
  const serviceWireStripper = useGameStore((s) => s.serviceWireStripper);

  const heldItem = heldItemId ? items.find((i) => i.id === heldItemId) : null;
  const loaded = ws.loadedWire;
  const wireSpec = loaded ? WIRE_CONDITION_SPECS[loaded.wireCondition] : null;
  const preview = loaded
    ? calculateStrippingOutcome(loaded, ws.bladeSetting, ws.feedSpeed, ws.conditionPct)
    : null;

  const isRunning = ws.status === 'running';
  const isJammed = ws.status === 'jammed';
  const isEStop = ws.status === 'estop';
  const statusLabel =
    ws.status === 'running'
      ? tx("STRIPPING")
      : ws.status === 'jammed'
        ? tx("JAMMED")
        : ws.status === 'estop'
          ? tx("E-STOP ENGAGED")
          : tx("STANDBY");

  return (
    <AnimatedSheet
      open={open}
      sheetClassName="negotiation-sheet stripper-sheet"
      renderContent={() => (
        <>
        <div className="modal-header">
          <div>
            <div className="customer-badge-row">
              <span className={`stripper-status-pill status-${ws.status}`}>
                {statusLabel}
              </span>
              <span className="patience-pill tabular">{tx("Condition")}{' '}{Math.round(ws.conditionPct)}%
              </span>
              <span className="patience-pill tabular">{tx("Processed")}{' '}{fmtKg(ws.totalProcessedKg, 1)}
              </span>
            </div>
            <h2>{tx("BENCHTOP WIRE STRIPPER M-200")}</h2>
            <p className="modal-sub">{tx("Recover #1 Bare Bright Copper & separate PVC insulation waste")}</p>
          </div>
          <button
            type="button"
            className="modal-close-btn"
            onClick={() => setStripperModalOpen(false)}
            aria-label={tx("Close wire stripper panel")}
          >
            <X size={20} />
          </button>
        </div>

        {/* Emergency Stop Alert */}
        {isEStop && (
          <div className="warning-strip">
            <OctagonAlert size={18} />
            <div style={{ flex: 1 }}>
              <strong>{tx("EMERGENCY STOP ENGAGED")}</strong>
              <div>{tx("Motor locked out. Release E-Stop before resuming operation.")}</div>
            </div>
            <button
              type="button"
              className="step-btn"
              style={{ padding: '0 12px', borderColor: '#f87171' }}
              onClick={resetWireStripperEStop}
            >{tx("RESET E-STOP")}</button>
          </div>
        )}

        {/* Jam Recovery Banner */}
        {isJammed && (
          <div className="warning-strip">
            <AlertTriangle size={18} />
            <div style={{ flex: 1 }}>
              <strong>{tx("ROLLER JAM DETECTED")}</strong>
              <div>{(ws.jamReason && txAuto(ws.jamReason)) ?? tx("Material bound in feed rollers.")}</div>
            </div>
            <button
              type="button"
              className="step-btn"
              style={{ padding: '0 12px', borderColor: '#fbbf24' }}
              onClick={clearWireStripperJam}
            >{tx("CLEAR JAM")}</button>
          </div>
        )}

        {/* Feed Chute / Loaded Wire Box */}
        <div className="stripper-section">
          <div className="section-title-row">
            <span>{tx("INTAKE FEED CHUTE")}</span>
            {loaded && (
              <span className="tabular" style={{ color: '#fbbf24' }}>
                {fmtKg(loaded.weightKg, 1)} · {Math.round(ws.progress * 100)}%
              </span>
            )}
          </div>

          {loaded && wireSpec ? (
            <>
              <div className="loaded-wire-row">
                <div>
                  <strong>{wireSpec.label}</strong>
                  <small>{wireSpec.shortHint}</small>
                </div>
                {!isRunning && ws.progress <= 0.05 && (
                  <button
                    type="button"
                    className="step-btn"
                    style={{ padding: '0 12px' }}
                    onClick={unloadWireFromStripper}
                  >{tx("Unload Spool")}</button>
                )}
              </div>
              <div className="progress-track">
                <div
                  className={`progress-fill ${isJammed || isEStop ? 'danger' : ''}`}
                  style={{ width: `${Math.round(ws.progress * 100)}%` }}
                />
              </div>
            </>
          ) : (
            <div className="empty-chute-row">
              <span>
                {heldItem
                  ? tx("Holding {0} item — load into chute if insulated copper wire.", [fmtKg(heldItem.weightKg, 1)])
                  : tx("Chute empty. Carry insulated copper wire to the intake chute.")}
              </span>
              {heldItem && (
                <button
                  type="button"
                  className="menu-btn primary"
                  style={{ minHeight: 42, padding: '0 14px' }}
                  onClick={() => loadWireIntoStripper()}
                >{tx("LOAD WIRE")}</button>
              )}
            </div>
          )}
        </div>

        {/* Mechanical Settings: Blade Gap & Feed Speed */}
        <div className="stripper-section">
          <div className="section-title-row">
            <span>{tx("BLADE GAP ADJUSTMENT WHEEL")}</span>
            {preview && (
              <span
                className={
                  preview.bladeEfficiencyPct >= 95 ? 'clue-ok tabular' : 'clue-warn tabular'
                }
              >{tx("Efficiency")}{' '}{preview.bladeEfficiencyPct}%
              </span>
            )}
          </div>
          <div className="blade-grid">
            {BLADE_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                type="button"
                disabled={isRunning}
                className={`blade-btn ${ws.bladeSetting === opt.value ? 'active' : ''}`}
                onClick={() => setStripperBlade(opt.value)}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <div className="section-title-row" style={{ marginTop: 10 }}>
            <span>{tx("FEED MOTOR SPEED")}</span>
            {preview && (
              <span className="clue-muted tabular">{tx("Est.")}{' '}{preview.durationSec.toFixed(1)}{tx("s · Power -$")}{preview.powerCost.toFixed(2)}
              </span>
            )}
          </div>
          <div className="speed-grid">
            {SPEED_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                type="button"
                disabled={isRunning}
                className={`blade-btn ${ws.feedSpeed === opt.value ? 'active' : ''}`}
                onClick={() => setStripperSpeed(opt.value)}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {preview && preview.willJamAtProgress !== null && ws.jamClearedCount === 0 && (
            <div className="jam-risk-hint">
              <ShieldAlert size={14} />
              <span>{tx("Risk:")}{' '}{preview.jamReason && txAuto(preview.jamReason)}</span>
            </div>
          )}
        </div>

        {/* Predicted Yield Breakdown */}
        {preview && (
          <div className="yield-preview-grid tabular">
            <div className="yield-box">
              <span>{tx("BARE COPPER")}</span>
              <strong style={{ color: '#fb923c' }}>{fmtKg(preview.copperKg, 2)}</strong>
            </div>
            <div className="yield-box">
              <span>{tx("PVC WASTE")}</span>
              <strong>{fmtKg(preview.insulationKg, 2)}</strong>
            </div>
            <div className="yield-box">
              <span>{tx("SCRAP LOSS")}</span>
              <strong className="clue-muted">{fmtKg(preview.lossKg, 2)}</strong>
            </div>
            <div className="yield-box">
              <span>{tx("POWER COST")}</span>
              <strong style={{ color: '#f87171' }}>-${preview.powerCost.toFixed(2)}</strong>
            </div>
          </div>
        )}

        {/* Machine Run / Stop / Emergency Stop Controls */}
        <div className="stripper-run-row">
          {isRunning ? (
            <button
              type="button"
              className="menu-btn"
              style={{ borderColor: '#f59e0b', color: '#fde68a' }}
              onClick={stopWireStripper}
            >
              <Square size={18} />
              <span>{tx("PAUSE / STOP")}</span>
            </button>
          ) : (
            <button
              type="button"
              className="menu-btn accept-btn"
              disabled={!loaded || isEStop || isJammed}
              onClick={() => startWireStripper()}
            >
              <Play size={18} />
              <span>{tx("START STRIPPER")}</span>
            </button>
          )}

          <button
            type="button"
            className="menu-btn danger"
            style={{ background: isEStop ? 'rgba(220,38,38,0.28)' : undefined }}
            onClick={isEStop ? resetWireStripperEStop : triggerWireStripperEStop}
          >
            <OctagonAlert size={18} />
            <span>{isEStop ? tx("RESET E-STOP") : tx("E-STOP")}</span>
          </button>
        </div>

        {/* Separate Output Collection Trays */}
        <div className="catch-trays-grid">
          <div className="catch-card">
            <div className="catch-header">
              <span>{tx("BARE COPPER TRAY")}</span>
              <strong className="tabular" style={{ color: '#fb923c' }}>
                {fmtKg(ws.uncollectedCopperKg, 2)}
              </strong>
            </div>
            <button
              type="button"
              className="menu-btn primary"
              style={{ minHeight: 42, width: '100%' }}
              disabled={ws.uncollectedCopperKg <= 0.05 || Boolean(heldItemId)}
              onClick={() => {
                if (collectStrippedCopper()) setStripperModalOpen(false);
              }}
            >
              <Zap size={16} />
              <span>{heldItemId ? tx("HANDS FULL") : tx("COLLECT COPPER")}</span>
            </button>
          </div>

          <div className="catch-card">
            <div className="catch-header">
              <span>{tx("PVC INSULATION BIN")}</span>
              <strong className="tabular">{fmtKg(ws.uncollectedInsulationKg, 2)}</strong>
            </div>
            <button
              type="button"
              className="menu-btn"
              style={{ minHeight: 42, width: '100%' }}
              disabled={ws.uncollectedInsulationKg <= 0.05 || Boolean(heldItemId)}
              onClick={() => {
                if (collectStrippedInsulation()) setStripperModalOpen(false);
              }}
            >
              <Recycle size={16} />
              <span>{heldItemId ? tx("HANDS FULL") : tx("COLLECT WASTE")}</span>
            </button>
          </div>
        </div>

        {/* Maintenance & Collapsible Guide */}
        <div className="stripper-footer-row">
          <button
            type="button"
            className="step-btn"
            style={{ padding: '0 12px', display: 'inline-flex', alignItems: 'center', gap: 6 }}
            disabled={ws.conditionPct >= 95 || cash < 20}
            onClick={() => serviceWireStripper()}
          >
            <Wrench size={14} />
            <span>
              {ws.conditionPct >= 95 ? tx("Blades Sharp") : tx("Service Blades ($20)")}
            </span>
          </button>

          <button
            type="button"
            className="step-btn"
            style={{ padding: '0 12px', display: 'inline-flex', alignItems: 'center', gap: 6 }}
            onClick={() => setGuideOpen((v) => !v)}
          >
            <span>{tx("Operator Guide")}</span>
            {guideOpen ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
          </button>
        </div>

        {guideOpen && (
          <div className="operator-guide-box">
            <div>{tx("1. Use Magnet first — steel-core cable shatters stripper blades.")}</div>
            <div>{tx("2. Match Blade Gap: Clean #12 → Gap 2 · Mixed → Gap 3 · Heavy → Gap 4.")}</div>
            <div>{tx("3. Slow Feed (1) prevents snags on damaged/tangled wire & cuts power cost.")}</div>
            <div>{tx("4. Sort Bare Bright Copper into the Copper Bin for +15% clean metal bonus!")}</div>
          </div>
        )}
        </>
      )}
    />
  );
}
