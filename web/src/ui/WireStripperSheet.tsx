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
import { computeEffectiveItemResaleValue } from '../sim/materials';
import { getMarketTrendBadge } from '../sim/simulatorSystems';
import { useGameStore } from '../sim/store';
import { applyCost } from '../sim/difficulty';
import { useT } from '../i18n/strings';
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
  const t = useT();
  useLang();
  const [guideOpen, setGuideOpen] = useState(false);

  const open = useGameStore((s) => s.stripperModalOpen);
  const ws = useGameStore((s) => s.wireStripper);
  const heldItemId = useGameStore((s) => s.heldItemId);
  const items = useGameStore((s) => s.items);
  const marketMultipliers = useGameStore((s) => s.marketMultipliers);
  const cash = useGameStore((s) => s.cash);
  const difficulty = useGameStore((s) => s.difficulty);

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

  const copperTrend = getMarketTrendBadge('bare_bright_copper', marketMultipliers);
  const previewCopperValue = preview
    ? computeEffectiveItemResaleValue('bare_bright_copper', preview.copperKg, marketMultipliers)
    : 0;
  const trayCopperValue =
    ws.uncollectedCopperKg > 0.05
      ? computeEffectiveItemResaleValue('bare_bright_copper', ws.uncollectedCopperKg, marketMultipliers)
      : 0;

  const isRunning = ws.status === 'running';
  const isJammed = ws.status === 'jammed';
  const isEStop = ws.status === 'estop';
  const statusLabel =
    ws.status === 'running'
      ? t('strip.statusRunning')
      : ws.status === 'jammed'
        ? t('strip.statusJammed')
        : ws.status === 'estop'
          ? t('strip.statusEstop')
          : t('mach.standby');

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
              <span className="patience-pill tabular">
                {t('strip.condPct', { pct: Math.round(ws.conditionPct) })}
              </span>
              <span className="patience-pill tabular">
                {t('strip.processed', { weight: fmtKg(ws.totalProcessedKg, 1) })}
              </span>
              {copperTrend.label && (
                <span className={`trend-badge ${copperTrend.status}`} style={{ marginLeft: 0 }}>
                  Bare Cu {copperTrend.label}
                </span>
              )}
            </div>
            <h2>{t('strip.title')}</h2>
            <p className="modal-sub">
              {t('strip.sub')}
            </p>
          </div>
          <button
            type="button"
            className="modal-close-btn"
            onClick={() => setStripperModalOpen(false)}
            aria-label={t('strip.closeAria')}
          >
            <X size={20} />
          </button>
        </div>

        {/* Emergency Stop Alert */}
        {isEStop && (
          <div className="warning-strip">
            <OctagonAlert size={18} />
            <div style={{ flex: 1 }}>
              <strong>{t('strip.statusEstop')}</strong>
              <div>{t('strip.estopDesc')}</div>
            </div>
            <button
              type="button"
              className="step-btn"
              style={{ padding: '0 12px', borderColor: '#f87171' }}
              onClick={resetWireStripperEStop}
            >
              {t('mach.resetEStop')}
            </button>
          </div>
        )}

        {/* Jam Recovery Banner */}
        {isJammed && (
          <div className="warning-strip">
            <AlertTriangle size={18} />
            <div style={{ flex: 1 }}>
              <strong>{t('strip.statusJammed')}</strong>
              <div>{ws.jamReason ?? 'Material bound in feed rollers.'}</div>
            </div>
            <button
              type="button"
              className="step-btn"
              style={{ padding: '0 12px', borderColor: '#fbbf24' }}
              onClick={clearWireStripperJam}
            >
              {t('mach.clearJam')}
            </button>
          </div>
        )}

        {/* Feed Chute / Loaded Wire Box */}
        <div className="stripper-section">
          <div className="section-title-row">
            <span>{t('strip.intakeTitle')}</span>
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
                  >
                    {t('strip.unload')}
                  </button>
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
                  ? t('strip.chuteHolding', { weight: fmtKg(heldItem.weightKg, 1) })
                  : t('strip.chuteEmpty')}
              </span>
              {heldItem && (
                <button
                  type="button"
                  className="menu-btn primary"
                  style={{ minHeight: 42, padding: '0 14px' }}
                  onClick={() => loadWireIntoStripper()}
                >
                  {t('strip.loadBtn')}
                </button>
              )}
            </div>
          )}
        </div>

        {/* Mechanical Settings: Blade Gap & Feed Speed */}
        <div className="stripper-section">
          <div className="section-title-row">
            <span>{t('strip.bladeTitle')}</span>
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
            <span>{t('strip.speedTitle')}</span>
            {preview && (
              <span className="clue-muted tabular">{tx("Est.")}{' '}{preview.durationSec.toFixed(1)}{tx("s · Power -$")}{applyCost(preview.powerCost, difficulty).toFixed(2)}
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
              <span>{t('strip.bareCopper')}</span>
              <strong style={{ color: '#fb923c' }}>
                {fmtKg(preview.copperKg, 2)} (${previewCopperValue.toFixed(2)})
              </strong>
            </div>
            <div className="yield-box">
              <span>{t('strip.pvcWaste')}</span>
              <strong>{fmtKg(preview.insulationKg, 2)}</strong>
            </div>
            <div className="yield-box">
              <span>{t('strip.scrapLoss')}</span>
              <strong className="clue-muted">{fmtKg(preview.lossKg, 2)}</strong>
            </div>
            <div className="yield-box">
              <span>{t('strip.powerCost')}</span>
              <strong style={{ color: '#f87171' }}>-${applyCost(preview.powerCost, difficulty).toFixed(2)}</strong>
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
              <span>{t('strip.pauseStop')}</span>
            </button>
          ) : (
            <button
              type="button"
              className="menu-btn accept-btn"
              disabled={!loaded || isEStop || isJammed}
              onClick={() => startWireStripper()}
            >
              <Play size={18} />
              <span>{t('strip.startBtn')}</span>
            </button>
          )}

          <button
            type="button"
            className="menu-btn danger"
            style={{ background: isEStop ? 'rgba(220,38,38,0.28)' : undefined }}
            onClick={isEStop ? resetWireStripperEStop : triggerWireStripperEStop}
          >
            <OctagonAlert size={18} />
            <span>{isEStop ? t('mach.resetEStop') : t('mach.eStop')}</span>
          </button>
        </div>

        {/* Separate Output Collection Trays */}
        <div className="catch-trays-grid">
          <div className="catch-card">
            <div className="catch-header">
              <span>{t('strip.copperTray')}</span>
              <strong className="tabular" style={{ color: '#fb923c' }}>
                {fmtKg(ws.uncollectedCopperKg, 2)}
                {trayCopperValue > 0 ? ` ($${trayCopperValue.toFixed(2)})` : ''}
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
              <span>{heldItemId ? t('mach.handsFull') : t('strip.collectCopper')}</span>
            </button>
          </div>

          <div className="catch-card">
            <div className="catch-header">
              <span>{t('strip.wasteBin')}</span>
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
              <span>{heldItemId ? t('mach.handsFull') : t('strip.collectWaste')}</span>
            </button>
          </div>
        </div>

        {/* Maintenance & Collapsible Guide */}
        <div className="stripper-footer-row">
          <button
            type="button"
            className="step-btn"
            style={{ padding: '0 12px', display: 'inline-flex', alignItems: 'center', gap: 6 }}
            disabled={ws.conditionPct >= 95 || cash < applyCost(20, difficulty)}
            onClick={() => serviceWireStripper()}
          >
            <Wrench size={14} />
            <span>
              {ws.conditionPct >= 95 ? t('strip.bladesSharp') : t('strip.serviceBlades')}
            </span>
          </button>

          <button
            type="button"
            className="step-btn"
            style={{ padding: '0 12px', display: 'inline-flex', alignItems: 'center', gap: 6 }}
            onClick={() => setGuideOpen((v) => !v)}
          >
            <span>{t('strip.guideBtn')}</span>
            {guideOpen ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
          </button>
        </div>

        {guideOpen && (
          <div className="operator-guide-box">
            <div>{t('strip.guide1')}</div>
            <div>{t('strip.guide2')}</div>
            <div>{t('strip.guide3')}</div>
            <div>{t('strip.guide4')}</div>
          </div>
        )}
        </>
      )}
    />
  );
}
