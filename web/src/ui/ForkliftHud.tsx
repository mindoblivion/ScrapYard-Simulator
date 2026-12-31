import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  Camera,
  Disc,
  Fuel,
  Gauge,
  LogOut,
  Package,
  Power,
  Volume2,
  Wrench,
  CircleHelp,
} from 'lucide-react';
import {
  applyHeldPointers,
  type HeldFlagKey,
  type HeldPointerControl,
} from '../input/inputState';
import {
  FORKLIFT_CONFIG,
  computeForkTipsPosition,
  forkliftNextActionHint,
  getForkliftLoadProfitSignals,
  getForkliftYardDispatchSummary,
  scanForkliftPickupCandidates,
} from '../sim/forklift';
import {
  isPointInsideFoundryChargePad,
  isPointInsideFoundryCoolingRack,
} from '../sim/foundry';
import { isPointInsideScale, useGameStore } from '../sim/store';
import { applyCost } from '../sim/difficulty';
import { fmtKg } from './units';
import { tx, txAuto, useLang, useT } from '../i18n/strings';
import { cameraModeLabel } from './cameraLabel';

/**
 * Read a store value at most every `ms` milliseconds. The forklift object and
 * the carried items change every frame while driving; re-rendering this whole
 * panel at frame rate cost low-end phones several ms a frame.
 */
function useThrottledStore<T>(select: (s: ReturnType<typeof useGameStore.getState>) => T, ms = 100): T {
  const [value, setValue] = useState(() => select(useGameStore.getState()));
  const selectRef = useRef(select);
  selectRef.current = select;
  useEffect(() => {
    const id = window.setInterval(() => {
      const next = selectRef.current(useGameStore.getState());
      setValue((prev: T) => (Object.is(prev, next) ? prev : next));
    }, ms);
    return () => window.clearInterval(id);
  }, [ms]);
  return value;
}

/** Pointer id for the tap-mode fork/mast latch (real pointer ids are >= 0). */
const HYDRO_LATCH_ID = -7001;

export function ForkliftHud() {
  useLang();
  const t = useT();
  const throttled = useThrottledStore((s) => s.forklift);
  const difficulty = useGameStore((s) => s.difficulty);
  const engineRunning = useGameStore((s) => s.forklift.engineRunning);
  const parkingBrake = useGameStore((s) => s.forklift.parkingBrake);
  const carriedLoad = useGameStore((s) => s.forklift.carriedLoad);
  const isMounted = useGameStore((s) => s.forklift.isMounted);
  const forklift = { ...throttled, engineRunning, parkingBrake, carriedLoad, isMounted };
  const items = useThrottledStore((s) => s.items);
  const marketMultipliers = useGameStore((s) => s.marketMultipliers);
  const contracts = useGameStore((s) => s.contracts);
  const foundryReady = useThrottledStore((s) => ({
    cyclePhase: s.foundry.cyclePhase,
    activeBatchOutput: s.foundry.activeBatchOutput,
  }));
  const balerReady = useThrottledStore((s) => s.hydraulicBaler.uncollectedBale);
  const crusherReady = useThrottledStore((s) => s.vehicleCrusher.uncollectedOutput);
  const cameraMode = useGameStore((s) => s.cameraMode);
  const leftHandedHud = useGameStore((s) => Boolean(s.settings.leftHandedHud));
  // Settings > Controls > Fork & mast buttons: 'hold' (press and hold) or 'tap' (tap to start, tap to stop).
  const hydraulicsTap = useGameStore((s) => s.settings.hydraulicsInput === 'tap');
  const [latched, setLatched] = useState<HeldFlagKey | null>(null);

  // Every touch pointer currently holding a drive/hydraulic button, by
  // pointerId, so multi-touch presses compose instead of overwriting and
  // releasing one button never cancels another still held.
  const heldPointersRef = useRef(new Map<number, HeldPointerControl>());
  useEffect(() => {
    const clear = () => {
      heldPointersRef.current.clear();
      applyHeldPointers(heldPointersRef.current);
      setLatched(null);
    };
    const onVisibility = () => {
      if (document.visibilityState === 'hidden') clear();
    };
    // Alt-tab/app-switch can swallow the pointerup; don't leave the truck
    // driving or the forks moving when the player comes back.
    window.addEventListener('blur', clear);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.removeEventListener('blur', clear);
      document.removeEventListener('visibilitychange', onVisibility);
      clear();
    };
  }, []);

  // Drop a tap-mode latch when the player leaves the truck or switches back to hold.
  useEffect(() => {
    if (isMounted && hydraulicsTap) return;
    if (heldPointersRef.current.delete(HYDRO_LATCH_ID)) applyHeldPointers(heldPointersRef.current);
    setLatched(null);
  }, [isMounted, hydraulicsTap]);

  const toggleForkliftEngine = useGameStore((s) => s.toggleForkliftEngine);
  const toggleForkliftParkingBrake = useGameStore((s) => s.toggleForkliftParkingBrake);
  const honkForkliftHorn = useGameStore((s) => s.honkForkliftHorn);
  const pickUpNearbyLoadWithForklift = useGameStore((s) => s.pickUpNearbyLoadWithForklift);
  const depositCarriedLoadFromForklift = useGameStore((s) => s.depositCarriedLoadFromForklift);
  const refuelForklift = useGameStore((s) => s.refuelForklift);
  const serviceForklift = useGameStore((s) => s.serviceForklift);
  const cycleForkliftCamera = useGameStore((s) => s.cycleForkliftCamera);
  const dismountForklift = useGameStore((s) => s.dismountForklift);
  const setHelpOpen = useGameStore((s) => s.setHelpOpen);

  const loadSignals = useMemo(
    () => getForkliftLoadProfitSignals(carriedLoad, items, marketMultipliers, contracts),
    [carriedLoad, items, marketMultipliers, contracts]
  );
  const carriedScaleValue = loadSignals.scaleValue;

  const dispatchNotices = useMemo(() => {
    if (!isMounted || carriedLoad) return [];
    return getForkliftYardDispatchSummary({
      items,
      foundry: foundryReady,
      hydraulicBaler: { uncollectedBale: balerReady },
      vehicleCrusher: { uncollectedOutput: crusherReady },
      marketMultipliers,
      contracts,
    });
  }, [isMounted, carriedLoad, items, foundryReady, balerReady, crusherReady, marketMultipliers, contracts]);

  // Scan for pickup candidates when forks are empty
  const candidates = useMemo(() => {
    if (forklift.carriedLoad) return [];
    return scanForkliftPickupCandidates(forklift, items);
  }, [throttled, carriedLoad, items]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!forklift.isMounted) return null;

  const bestCandidate = candidates.length > 0 ? candidates[0] : null;

  // Check where fork tips are positioned for precise drop feedback
  const [forkTipsX, , forkTipsZ] = computeForkTipsPosition(
    forklift.position,
    forklift.rotationY,
    forklift.forkHeight,
    forklift.mastTilt
  );
  const isOverScale = isPointInsideScale(forkTipsX, forkTipsZ);
  const isOverFoundryCharge = isPointInsideFoundryChargePad(forkTipsX, forkTipsZ);
  const isOverFoundryCooling =
    isPointInsideFoundryCoolingRack(forkTipsX, forkTipsZ) &&
    forklift.carriedLoad?.loadType === 'ingot_pallet';

  // Speed in km/h
  const speedKmh = Math.abs(forklift.speed * 3.6);
  const gearLabel =
    forklift.speed > 0.1 ? 'FWD' : forklift.speed < -0.1 ? 'REV' : 'NEU';

  const loadKg = forklift.carriedLoad?.totalWeightKg ?? 0;
  const loadPct = Math.min(100, Math.round((loadKg / FORKLIFT_CONFIG.ratedCapacityKg) * 100));

  // Pointer event helpers for mobile buttons. Each press is recorded
  // under its pointerId and the axes/flags recomputed from all pointers
  // still down: FWD+REV cancel only while both are held, and releasing
  // one restores the other instead of zeroing the axis.
  const pressPointer = (e: React.PointerEvent, control: HeldPointerControl) => {
    e.stopPropagation();
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Pointer already gone; the press/release pair still balances via
      // the map delete below.
    }
    heldPointersRef.current.set(e.pointerId, control);
    applyHeldPointers(heldPointersRef.current);
  };
  const releasePointer = (e: React.PointerEvent) => {
    e.stopPropagation();
    if (heldPointersRef.current.delete(e.pointerId)) {
      applyHeldPointers(heldPointersRef.current);
    }
  };
  const bindHeld = (control: HeldPointerControl) => ({
    onPointerDown: (e: React.PointerEvent) => pressPointer(e, control),
    onPointerUp: releasePointer,
    onPointerCancel: releasePointer,
    onLostPointerCapture: releasePointer,
  });
  const bindInput = (key: HeldFlagKey) => bindHeld({ kind: 'flag', key });
  /** Fork / mast button: hold-to-move, or (tap mode) one tap latches the motion
   *  until the same button is tapped again or another fork/mast button is tapped.
   *  The latch is a synthetic pointer id in the same held-pointer map, so it
   *  composes with the drive buttons and is cleared by blur / backgrounding. */
  const bindHydro = (key: HeldFlagKey) => {
    if (!hydraulicsTap) return { ...bindInput(key), 'data-latched': undefined as undefined | 'true' };
    return {
      onPointerDown: (e: React.PointerEvent) => {
        e.stopPropagation();
        const map = heldPointersRef.current;
        map.delete(HYDRO_LATCH_ID);
        const next = latched === key ? null : key;
        if (next) map.set(HYDRO_LATCH_ID, { kind: 'flag', key: next });
        applyHeldPointers(map);
        setLatched(next);
      },
      'data-latched': latched === key ? ('true' as const) : undefined,
    };
  };
  const bindAxis = (axis: 'moveX' | 'moveY', value: number) =>
    bindHeld({ kind: 'axis', axis, value });

  return (
    <div
      className={`forklift-hud-overlay ${leftHandedHud ? 'left-handed' : ''}`}
      data-testid="forklift-hud"
    >
      {/* ============================================================ */}
      {/* 1. TOP TELEMETRY STRIP                                       */}
      {/* ============================================================ */}
      <div className="forklift-top-strip">
        <div className="forklift-badge">
          <span className="forklift-badge-title">{t('forklift.title')}</span>
          <span className={`forklift-badge-tag ${forklift.engineRunning ? 'engine-on' : 'engine-off'}`}>
            {forklift.engineRunning ? t('forklift.engineOn') : t('forklift.engineOff')}
          </span>
          {forklift.parkingBrake && (
            <span className="forklift-badge-tag brake-on">{t('forklift.parkBrake')}</span>
          )}
        </div>

        <div className="forklift-telemetry-row">
          {/* Speedometer */}
          <div className="forklift-gauge-card">
            <Gauge size={16} className="forklift-gauge-icon" />
            <div className="forklift-gauge-body">
              <div className="forklift-gauge-val">
                {speedKmh.toFixed(1)} <span className="forklift-gauge-unit">km/h</span>
              </div>
              <div className="forklift-gauge-sub">{tx(gearLabel)} ({forklift.speed.toFixed(1)} m/s)</div>
            </div>
          </div>

          {/* Load Weight Gauge */}
          <div className="forklift-gauge-card">
            <Package size={16} className="forklift-gauge-icon" />
            <div className="forklift-gauge-body">
              <div className="forklift-gauge-val">
                {loadKg > 0 ? `${fmtKg(loadKg, 0)}` : tx("EMPTY")}
              </div>
              <div className="forklift-gauge-sub">
                {tx("{0}% of 1,600 kg rated", [loadPct])}
              </div>
            </div>
          </div>

          {/* Stability Score Meter */}
          <div
            className={`forklift-gauge-card ${
              forklift.isTippedWarning ? 'stability-danger' : ''
            }`}
          >
            <AlertTriangle
              size={16}
              className={`forklift-gauge-icon ${
                forklift.isTippedWarning ? 'icon-danger' : ''
              }`}
            />
            <div className="forklift-gauge-body">
              <div className="forklift-gauge-val">
                {tx("{0}% STABLE", [forklift.stabilityScorePct])}
              </div>
              <div className="forklift-gauge-sub">
                {forklift.isTippedWarning ? tx("TIPPING WARNING!") : tx("CG within safety zone")}
              </div>
            </div>
          </div>

          {/* Diesel Fuel Meter */}
          <div className="forklift-gauge-card">
            <Fuel size={16} className="forklift-gauge-icon" />
            <div className="forklift-gauge-body">
              <div className="forklift-gauge-val">
                {forklift.fuelLiters.toFixed(1)} L
              </div>
              <div className="forklift-gauge-sub">
                {Math.round((forklift.fuelLiters / FORKLIFT_CONFIG.fuelCapacityLiters) * 100)}% {tx("Diesel")}
              </div>
            </div>
          </div>
        </div>

        {/* Top Right Actions: Camera View & Dismount */}
        <div className="forklift-top-actions">
          <button
            type="button"
            className="forklift-btn-pill"
            onClick={() => setHelpOpen(true)}
            aria-label={tx("Open controls and help")}
          >
            <CircleHelp size={15} />
            <span>{t('forklift.help')}</span>
          </button>
          <button
            type="button"
            className="forklift-btn-pill"
            onClick={cycleForkliftCamera}
            title={tx("Camera view: {0}. Activate to switch.", [tx(cameraModeLabel(cameraMode))])}
            aria-label={tx("Camera view: {0}. Activate to switch.", [tx(cameraModeLabel(cameraMode))])}
          >
            <Camera size={15} />
            <span>{tx(cameraModeLabel(cameraMode))}</span>
          </button>
          <button
            type="button"
            className="forklift-btn-pill btn-dismount"
            onClick={dismountForklift}
            title={tx("Dismount Forklift")}
          >
            <LogOut size={15} />
            <span>{t('forklift.exitCab')}</span>
          </button>
        </div>
      </div>

      {/* ============================================================ */}
      {/* 2. CENTER LOAD STATUS & PROMPT CARD                          */}
      {/* ============================================================ */}
      <div className="forklift-center-card">
        {forklift.carriedLoad ? (
          <div className="forklift-load-status active-load">
            <div className="forklift-load-header">
              <Package size={18} className="load-icon" />
              <div className="load-title-box">
                <span className="load-title">
                  {txAuto(forklift.carriedLoad.label)}
                  {loadSignals.hotLabel && (
                    <span className="trend-badge hot">{txAuto(loadSignals.hotLabel)}</span>
                  )}
                  {loadSignals.matchingContract && (
                    <span className="trend-badge hot">
                      {tx("Order +{0}%", [loadSignals.matchingContract.bonusPct])}
                    </span>
                  )}
                </span>
                <span className="load-details tabular">
                  {tx("Total Weight: {0}", [fmtKg(forklift.carriedLoad.totalWeightKg, 0)])}
                  {carriedScaleValue > 0 ? tx(" · Est. ${0}", [carriedScaleValue.toFixed(2)]) : ''}
                  {isOverScale
                    ? tx(" · ON PLATFORM SCALE DECK!")
                    : isOverFoundryCharge
                      ? tx(" · OVER FOUNDRY CHARGING PAD!")
                      : isOverFoundryCooling
                        ? tx(" · OVER FOUNDRY COOLING PALLET!")
                        : ''}
                </span>
              </div>
            </div>
            <button
              type="button"
              className={`forklift-primary-action-btn ${
                isOverScale || isOverFoundryCharge || isOverFoundryCooling
                  ? 'btn-deposit-scale'
                  : 'btn-deposit-ground'
              }`}
              onClick={depositCarriedLoadFromForklift}
            >
              <ArrowDown size={18} />
              <span>
                {isOverScale
                  ? tx("DEPOSIT ONTO SCALE (+${0}) [E]", [carriedScaleValue.toFixed(2)])
                  : isOverFoundryCharge
                    ? tx("STAGE ONTO FOUNDRY CHARGE PAD [E]")
                    : isOverFoundryCooling
                      ? tx("RETURN TO FOUNDRY COOLING PALLET [E]")
                      : tx("DEPOSIT LOAD ONTO GROUND [E]")}
              </span>
            </button>
          </div>
        ) : bestCandidate ? (
          <div className="forklift-load-status candidate-load">
            <div className="forklift-load-header">
              <Package size={18} className="load-icon" />
              <div className="load-title-box">
                <span className="load-title">{tx("Target: {0}", [txAuto(bestCandidate.label)])}</span>
                <span className="load-details">
                  {tx("Dist: {0}m · Height: {1}m", [bestCandidate.distanceToForks.toFixed(2), bestCandidate.heightDelta.toFixed(2)])}
                  {bestCandidate.rejectionReason && ` (${txAuto(bestCandidate.rejectionReason)})`}
                </span>
              </div>
            </div>
            <button
              type="button"
              className={`forklift-primary-action-btn ${bestCandidate.canPickUp ? 'btn-pickup-ready' : 'btn-pickup-disabled'}`}
              disabled={!bestCandidate.canPickUp}
              onClick={pickUpNearbyLoadWithForklift}
            >
              <ArrowUp size={18} />
              <span>
                {bestCandidate.canPickUp
                  ? tx("PICK UP {0} [E]", [txAuto(bestCandidate.label).toUpperCase()])
                  : (bestCandidate.rejectionReason ? txAuto(bestCandidate.rejectionReason) : tx("ALIGN FORKS TO PICK UP"))}
              </span>
            </button>
          </div>
        ) : (
          <div className="forklift-load-status idle-load">
            <span className="idle-hint" data-testid="forklift-next-hint">
              {txAuto(forkliftNextActionHint(forklift))}
            </span>
            {dispatchNotices.length > 0 && (
              <div className="forklift-dispatch-strip" data-testid="forklift-dispatch-strip">
                {dispatchNotices.map((n) => (
                  <span key={n.key} className="forklift-dispatch-chip tabular">
                    <Package size={12} />
                    <span>
                      {txAuto(n.label)} · {txAuto(n.zoneHint)}
                      {n.urgentTag ? ` · ${txAuto(n.urgentTag)}` : ''}
                    </span>
                  </span>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* ============================================================ */}
      {/* 3. BOTTOM CONTROLS CLUSTER                                   */}
      {/* ============================================================ */}
      <div className="forklift-bottom-controls">
        {/* --- LEFT: DRIVE & STEER CONTROLS --- */}
        <div className="forklift-control-group drive-cluster">
          <div className="cluster-header">{t('forklift.driveCluster')}</div>
          <div className="drive-pad-grid">
            <div className="grid-cell" />
            <button
              type="button"
              className="forklift-touch-btn btn-forward"
              {...bindAxis('moveY', 1)}
            >
              <span>{tx("FWD")}</span>
              <span className="key-hint">[W]</span>
            </button>
            <div className="grid-cell" />

            <button
              type="button"
              className="forklift-touch-btn btn-steer"
              {...bindAxis('moveX', -1)}
            >
              <span>{tx("LEFT")}</span>
              <span className="key-hint">[A]</span>
            </button>
            <button
              type="button"
              className="forklift-touch-btn btn-brake"
              {...bindInput('brake')}
            >
              <span>{tx("BRAKE")}</span>
              <span className="key-hint">{tx("[SPACE]")}</span>
            </button>
            <button
              type="button"
              className="forklift-touch-btn btn-steer"
              {...bindAxis('moveX', 1)}
            >
              <span>{tx("RIGHT")}</span>
              <span className="key-hint">[D]</span>
            </button>

            <div className="grid-cell" />
            <button
              type="button"
              className="forklift-touch-btn btn-reverse"
              {...bindAxis('moveY', -1)}
            >
              <span>{tx("REV")}</span>
              <span className="key-hint">[S]</span>
            </button>
            <div className="grid-cell" />
          </div>
        </div>

        {/* --- CENTER: VEHICLE TOGGLES & GAUGES --- */}
        <div className="forklift-control-group center-cluster">
          <div className="center-readouts">
            <div className="readout-item">
              <span className="readout-label">{tx("FORK HEIGHT")}</span>
              <span className="readout-val">{forklift.forkHeight.toFixed(2)} m</span>
            </div>
            <div className="readout-item">
              <span className="readout-label">{tx("MAST TILT")}</span>
              <span className="readout-val">
                {((forklift.mastTilt * 180) / Math.PI).toFixed(1)}°
              </span>
            </div>
            <div className="readout-item">
              <span className="readout-label">{tx("HOURS")}</span>
              <span className="readout-val">{forklift.operatingHours.toFixed(1)} h</span>
            </div>
          </div>

          <div className="center-buttons-row">
            <button
              type="button"
              className={`forklift-sys-btn ${forklift.engineRunning ? 'engine-active' : 'cta-pulse'}`}
              onClick={toggleForkliftEngine}
            >
              <Power size={18} />
              <span>{forklift.engineRunning ? t('forklift.stopEngine') : t('forklift.startEngine')}</span>
            </button>

            <button
              type="button"
              className={`forklift-sys-btn ${forklift.parkingBrake ? `brake-engaged${forklift.engineRunning ? ' cta-pulse' : ''}` : ''}`}
              onClick={toggleForkliftParkingBrake}
            >
              <Disc size={18} />
              <span>{forklift.parkingBrake ? t('forklift.releaseBrake') : t('forklift.setBrake')}</span>
            </button>

            <button
              type="button"
              className="forklift-sys-btn btn-horn"
              onClick={honkForkliftHorn}
            >
              <Volume2 size={18} />
              <span>{t('forklift.horn')}</span>
            </button>

            {forklift.fuelLiters < 40 && (
              <button
                type="button"
                className="forklift-sys-btn btn-refuel"
                onClick={refuelForklift}
              >
                <Fuel size={18} />
                <span>{t('forklift.refuel')}</span>
              </button>
            )}

            {forklift.conditionPct < 85 && (
              <button
                type="button"
                className="forklift-sys-btn btn-service"
                onClick={serviceForklift}
              >
                <Wrench size={18} />
                <span>{tx("SERVICE (${0})", [applyCost(FORKLIFT_CONFIG.serviceCostBase, difficulty)])}</span>
              </button>
            )}
          </div>
        </div>

        {/* --- RIGHT: HYDRAULIC MAST CONTROLS --- */}
        <div className="forklift-control-group hydraulic-cluster">
          <div className="cluster-header">{t('forklift.mastCluster')}</div>
          <div className="hydraulic-levers-grid">
            <div className="lever-col">
              <span className="lever-title">{tx("LIFT")}</span>
              <button
                type="button"
                className={`forklift-touch-btn btn-hydro ${latched === 'forkRaise' ? 'latched' : ''}`}
                {...bindHydro('forkRaise')}
              >
                <ArrowUp size={20} />
                <span>{tx("RAISE [R]")}</span>
              </button>
              <button
                type="button"
                className={`forklift-touch-btn btn-hydro ${latched === 'forkLower' ? 'latched' : ''}`}
                {...bindHydro('forkLower')}
              >
                <ArrowDown size={20} />
                <span>{tx("LOWER [F]")}</span>
              </button>
            </div>

            <div className="lever-col">
              <span className="lever-title">{tx("TILT")}</span>
              <button
                type="button"
                className={`forklift-touch-btn btn-hydro ${latched === 'mastTiltBack' ? 'latched' : ''}`}
                {...bindHydro('mastTiltBack')}
              >
                <span>{tx("BACK [T]")}</span>
              </button>
              <button
                type="button"
                className={`forklift-touch-btn btn-hydro ${latched === 'mastTiltFwd' ? 'latched' : ''}`}
                {...bindHydro('mastTiltFwd')}
              >
                <span>{tx("FWD [G]")}</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
