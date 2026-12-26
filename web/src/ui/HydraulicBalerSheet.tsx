import { tx, useLang } from '../i18n/strings';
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
import { computeEffectiveItemResaleValue } from '../sim/materials';
import { getMarketTrendBadge } from '../sim/simulatorSystems';
import { useGameStore } from '../sim/store';
import { applyCost } from '../sim/difficulty';
import { useT } from '../i18n/strings';
import { AnimatedSheet } from './AnimatedSheet';
import { fmtKg } from './units';
import { StatusCue } from './StatusCue';

const PRESSURE_OPTIONS: Array<{ psi: 1800 | 2400 | 3000; label: string }> = [
  { psi: 1800, label: '1800 PSI · Light' },
  { psi: 2400, label: '2400 PSI · Mill' },
  { psi: 3000, label: '3000 PSI · Max' },
];

export function HydraulicBalerSheet() {
  const t = useT();
  useLang();
  const [guideOpen, setGuideOpen] = useState(false);

  const open = useGameStore((s) => s.balerModalOpen);
  const hb = useGameStore((s) => s.hydraulicBaler);
  const heldItemId = useGameStore((s) => s.heldItemId);
  const items = useGameStore((s) => s.items);
  const marketMultipliers = useGameStore((s) => s.marketMultipliers);
  const contracts = useGameStore((s) => s.contracts);
  const cash = useGameStore((s) => s.cash);
  const difficulty = useGameStore((s) => s.difficulty);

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

  const baleTrend = getMarketTrendBadge('aluminum_bale', marketMultipliers);
  const activeBaleContract = contracts.find(
    (c) => !c.completed && c.targetGrade === 'aluminum_bale'
  );
  const previewBaleValue = preview
    ? computeEffectiveItemResaleValue('aluminum_bale', preview.finishedWeightKg, marketMultipliers)
    : 0;

  const statusText = hasFault
    ? tx("FAULT: {0}", [hb.faultState.toUpperCase()])
    : hb.ramPhase === 'extending'
      ? t('baler.statusCompressing')
      : hb.ramPhase === 'retracting'
        ? t('baler.statusRetracting')
        : hb.uncollectedBale
          ? t('baler.statusReady')
          : hb.hydraulicPowerOn
            ? t('mach.hpuReady')
            : t('mach.standby');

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
              <span className="patience-pill tabular">
                {t('mach.sealsPct', { pct: Math.round(hb.conditionPct) })}
              </span>
              <span className="patience-pill tabular">
                {hb.totalBalesProduced} ({fmtKg(hb.totalBaledKg, 1)})
              </span>
              {baleTrend.label && (
                <span className={`trend-badge ${baleTrend.status}`} style={{ marginLeft: 0 }}>
                  Al Bale {baleTrend.label}
                </span>
              )}
              {activeBaleContract && (
                <span className="trend-badge hot" style={{ marginLeft: 0 }}>
                  {t('order.badge', { bonus: activeBaleContract.bonusPct })}
                </span>
              )}
            </div>
            <h2>{t('baler.title')}</h2>
            <p className="modal-sub">
              {t('baler.sub')}
            </p>
          </div>
          <button
            type="button"
            className="modal-close-btn"
            onClick={() => setBalerModalOpen(false)}
            aria-label={t('baler.closeAria')}
          >
            <X size={20} />
          </button>
        </div>

        {/* Fault & Safety Interlock Recovery Banner */}
        {hasFault && (
          <div className="warning-strip">
            <AlertTriangle size={18} />
            <div style={{ flex: 1 }}>
              <strong>{t('mach.safetyLockout', { fault: hb.faultState.toUpperCase() })}</strong>
              <div>{hb.faultReason ?? 'Resolve fault condition before operating baler.'}</div>
            </div>
            {hb.faultState === 'estop' && (
              <button
                type="button"
                className="step-btn"
                style={{ padding: '0 12px', borderColor: '#f87171' }}
                onClick={resetBalerEStop}
              >
                {t('mach.resetEStop')}
              </button>
            )}
            {hb.faultState === 'door_interlock' && (
              <button
                type="button"
                className="step-btn"
                style={{ padding: '0 12px', borderColor: '#fbbf24' }}
                onClick={clearBalerInterlock}
              >
                {t('baler.ackInterlock')}
              </button>
            )}
            {hb.faultState === 'overpressure' && (
              <button
                type="button"
                className="step-btn"
                style={{ padding: '0 12px', borderColor: '#fbbf24' }}
                onClick={bleedBalerPressure}
              >
                {t('baler.bleedValve')}
              </button>
            )}
            {hb.faultState === 'jam' && (
              <button
                type="button"
                className="step-btn"
                style={{ padding: '0 12px', borderColor: '#fbbf24' }}
                onClick={clearBalerJam}
              >
                {t('mach.clearJam')}
              </button>
            )}
            {hb.faultState === 'hydraulic_low' && (
              <button
                type="button"
                className="step-btn"
                style={{ padding: '0 12px', borderColor: '#38bdf8' }}
                disabled={cash < applyCost(BALER_CONFIG.serviceCost, difficulty)}
                onClick={() => serviceHydraulicBaler()}
              >
                {t('mach.serviceBtn', { cost: applyCost(BALER_CONFIG.serviceCost, difficulty) })}
              </button>
            )}
          </div>
        )}

        {/* Step 1: Door & Mechanical Interlock */}
        <div className="stripper-section">
          <div className="section-title-row">
            <span>{t('baler.step1')}</span>
            <span className={hb.doorLocked ? 'clue-ok' : 'clue-muted'}>
              {hb.doorState === 'open' ? t('mach.open') : t('mach.closed')} ·{' '}
              {hb.doorLocked ? t('mach.locked') : t('mach.unlocked')}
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
              <span>{hb.doorState === 'open' ? t('baler.closeDoor') : t('baler.openDoor')}</span>
            </button>
            <button
              type="button"
              className={`menu-btn ${hb.doorLocked ? 'accept-btn' : ''}`}
              disabled={isCycling || (!hb.doorLocked && hb.doorState !== 'closed')}
              onClick={() => toggleBalerDoorLock()}
            >
              {hb.doorLocked ? <Unlock size={17} /> : <Lock size={17} />}
              <span>{hb.doorLocked ? t('baler.unlockLatch') : t('baler.engageLock')}</span>
            </button>
          </div>
        </div>

        {/* Step 2: Loading Chamber */}
        <div className="stripper-section">
          <div className="section-title-row">
            <span>{t('baler.step2')}</span>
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
                ? `Cans: ${fmtKg(loadSummary.canKg, 1)} · Sheet: ${fmtKg(loadSummary.sheetKg, 1)}`
                : t('baler.emptyHint')}
            </span>
            <div style={{ display: 'flex', gap: 6 }}>
              {hb.loadedItems.length > 0 && hb.doorState === 'open' && hb.ramPosition <= 0.05 && (
                <button
                  type="button"
                  className="step-btn"
                  style={{ padding: '0 10px' }}
                  onClick={unloadLastBalerItem}
                >
                  {t('baler.unloadLast')}
                </button>
              )}
              {heldItem && (
                <button
                  type="button"
                  className="menu-btn primary"
                  style={{ minHeight: 40, padding: '0 12px' }}
                  onClick={() => loadScrapIntoBaler()}
                >
                  {t('baler.loadScrap')}
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Step 3: Hydraulic Power & Pressure */}
        <div className="stripper-section">
          <div className="section-title-row">
            <span>{t('baler.step3')}</span>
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
              <span>{hb.hydraulicPowerOn ? t('mach.hpuOnline') : t('mach.hpuOff')}</span>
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
                <span>{tx("BALE WT / EST")}</span>
                <strong style={{ color: '#bae6fd' }}>
                  {fmtKg(preview.finishedWeightKg, 1)} (${previewBaleValue.toFixed(0)})
                </strong>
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
                <span>{t('mach.energy')}</span>
                <strong style={{ color: '#f87171' }}>-${applyCost(preview.powerCost, difficulty).toFixed(2)}</strong>
              </div>
            </div>
          )}
        </div>

        {/* Step 4: Ram Stroke & E-Stop */}
        <div className="stripper-section">
          <div className="section-title-row">
            <span>{t('baler.step4')}</span>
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
              <span>{t('baler.compress')}</span>
            </button>
            <button
              type="button"
              className="menu-btn"
              disabled={isCycling || hasFault || !hb.hydraulicPowerOn || hb.ramPosition <= 0.01}
              onClick={() => retractBalerRam()}
            >
              <ArrowUpFromLine size={17} />
              <span>{t('mach.retract')}</span>
            </button>
            <button
              type="button"
              className="menu-btn danger"
              style={{ background: hb.faultState === 'estop' ? 'rgba(220,38,38,0.28)' : undefined }}
              onClick={hb.faultState === 'estop' ? resetBalerEStop : triggerBalerEStop}
            >
              <OctagonAlert size={17} />
              <span>{hb.faultState === 'estop' ? t('mach.reset') : t('mach.eStop')}</span>
            </button>
          </div>
        </div>

        {/* Step 5: Finished Bale Discharge & Collection */}
        <div className="stripper-section">
          <div className="section-title-row">
            <span>{t('baler.step5')}</span>
            <span className={hb.uncollectedBale ? 'clue-ok' : 'clue-muted'}>
              {hb.uncollectedBale
                ? `${fmtKg(hb.uncollectedBale.totalWeightKg, 1)} ${hb.uncollectedBale.compressionQuality}`
                : '—'}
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
              <span>{hb.dischargeOpen ? t('baler.closeDischarge') : t('baler.openDischarge')}</span>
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
              <span>{heldItemId ? t('mach.handsFull') : t('baler.collectBale')}</span>
            </button>
          </div>
        </div>

        {/* Maintenance & Collapsible Guide */}
        <div className="stripper-footer-row">
          <button
            type="button"
            className="step-btn"
            style={{ padding: '0 12px', display: 'inline-flex', alignItems: 'center', gap: 6 }}
            disabled={(hb.conditionPct >= 95 && hb.faultState !== 'hydraulic_low') || cash < applyCost(BALER_CONFIG.serviceCost, difficulty)}
            onClick={() => serviceHydraulicBaler()}
          >
            <Wrench size={14} />
            <span>
              {hb.conditionPct >= 95
                ? t('baler.healthy')
                : t('mach.serviceSeals', { cost: applyCost(BALER_CONFIG.serviceCost, difficulty) })}
            </span>
          </button>

          <button
            type="button"
            className="step-btn"
            style={{ padding: '0 12px', display: 'inline-flex', alignItems: 'center', gap: 6 }}
            onClick={() => setGuideOpen((v) => !v)}
          >
            <span>{t('baler.guideBtn')}</span>
            {guideOpen ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
          </button>
        </div>

        {guideOpen && (
          <div className="operator-guide-box">
            <div>{t('baler.guide1')}</div>
            <div>{t('baler.guide2')}</div>
            <div>{t('baler.guide3')}</div>
            <div>{t('baler.guide4')}</div>
            <div>{t('baler.guide5')}</div>
          </div>
        )}
        </>
      )}
    />
  );
}
