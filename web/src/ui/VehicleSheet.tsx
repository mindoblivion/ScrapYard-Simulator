import { tx, useLang } from '../i18n/strings';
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
  useLang();
  const open = useGameStore((s) => s.vehicleModalOpen);
  const vehicle = useGameStore((s) => s.activeVehicle);
  const dismantlingJob = useGameStore((s) => s.dismantlingJob);
  const cash = useGameStore((s) => s.cash);
  const marketMultipliers = useGameStore((s) => s.marketMultipliers);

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
                <span className="patience-pill tabular">{tx("PATIENCE")}{' '}{vehicle.seller.patience}/{vehicle.seller.maxRounds}
                </span>
                <span className="patience-pill tabular">{tx("INSPECTED")}{' '}{inspectedCount}/6
                </span>
              </div>
              <h2>
                {vehicle.modelName} · #{vehicle.vinShort}
              </h2>
              <p className="modal-sub">{tx("Seller:")}{' '}{vehicle.seller.name}{' '}{tx("· Claimed:")}{' '}{vehicle.seller.claimedConditionLabel}
              </p>
            </div>
            <button
              type="button"
              className="modal-close-btn"
              onClick={() => setVehicleModalOpen(false)}
              aria-label={tx("Close vehicle inspection sheet")}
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
              <span>{tx("6-ZONE VEHICLE INSPECTION")}</span>
              <button
                type="button"
                className="blade-btn"
                onClick={toggleVehicleHood}
              >
                {vehicle.hoodOpen ? tx("Close Hood") : tx("Pop Hood")}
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
              <span>{tx("PARTS EST.")}</span>
              <strong className="tabular">
                ${valuation.recoverableComponentValue.toFixed(0)}
              </strong>
            </div>
            <div className="yield-box">
              <span>{tx("METALS EST.")}</span>
              <strong className="tabular">
                ${valuation.recoverableMaterialValue.toFixed(0)}
              </strong>
            </div>
            <div className="yield-box">
              <span>{tx("DISMANTLE + FLUIDS")}</span>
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
              <span>{tx("NET EST. RECOVERY")}</span>
              <strong className="tabular trend-up">
                ${valuation.netEstimatedValue.toFixed(0)}
              </strong>
            </div>
          </div>

          <div className="valuation-banner">
            <div>
              <span className="stat-label">{tx("EST. PROFIT AT OFFER")}</span>
              <strong
                className={`tabular ${valuation.netEstimatedValue - offerInput >= 0 ? 'trend-up' : 'trend-down'}`}
              >
                {(valuation.netEstimatedValue - offerInput) >= 0 ? '+' : ''}$
                {(valuation.netEstimatedValue - offerInput).toFixed(2)}
              </strong>
            </div>
            <div className="ask-box">
              <span className="stat-label">
                {vehicle.seller.currentCounterPrice ? tx("COUNTEROFFER") : tx("ASKING PRICE")}
              </span>
              <strong className="tabular">${activeAsk.toFixed(2)}</strong>
            </div>
          </div>

          <div className="offer-controls">
            <div className="offer-header">
              <span>{tx("YOUR VEHICLE OFFER")}</span>
              <strong className="tabular">${offerInput.toFixed(2)}</strong>
            </div>
            <input
              type="range"
              min={minOffer}
              max={maxOffer}
              step={5}
              value={Math.min(maxOffer, Math.max(minOffer, offerInput))}
              onChange={(e) => setOfferInput(Number(e.target.value))}
            />
            <div className="stepper-row">
              <button type="button" className="step-btn" onClick={() => adjustOffer(-50)}>
                -$50
              </button>
              <button type="button" className="step-btn" onClick={() => adjustOffer(-10)}>
                -$10
              </button>
              <button type="button" className="step-btn" onClick={() => adjustOffer(10)}>
                +$10
              </button>
              <button type="button" className="step-btn" onClick={() => adjustOffer(50)}>
                +$50
              </button>
            </div>
          </div>

          <div className="negotiation-actions">
            <button
              type="button"
              className="menu-btn primary"
              onClick={() => submitVehicleOffer(offerInput)}
              disabled={cash < 20}
            >
              <span>{tx("Offer $")}{offerInput.toFixed(0)}</span>
            </button>
            <button
              type="button"
              className="menu-btn accept-btn"
              onClick={acceptVehicleAsking}
              disabled={!canAffordAsk}
            >
              <CheckCircle2 size={16} />
              <span>{tx("Buy $")}{activeAsk.toFixed(0)}</span>
            </button>
            <button
              type="button"
              className="menu-btn"
              onClick={() => setVehicleModalOpen(false)}
            >
              <Search size={16} />
              <span>{tx("Inspect in 3D")}</span>
            </button>
            <button
              type="button"
              className="menu-btn danger"
              onClick={declineVehicleSeller}
            >
              <span>{tx("Decline")}</span>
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
                  ? tx("IN DISMANTLING BAY")
                  : tx("ON INTAKE PAD")}
              </span>
              <span className="patience-pill tabular">{tx("PARTS")}{' '}{removedCount}/{presentCount}
              </span>
              <span className="patience-pill tabular">{tx("PAID $")}{vehicle.purchasePrice.toFixed(0)}
              </span>
            </div>
            <h2>
              {vehicle.modelName} · #{vehicle.vinShort}
            </h2>
            <p className="modal-sub">{tx("Overall Condition")}{' '}{vehicle.overallConditionPct}{tx("% · Est. Remaining Recovery $")}{valuation.netEstimatedValue.toFixed(0)}
            </p>
          </div>
          <button
            type="button"
            className="modal-close-btn"
            onClick={() => setVehicleModalOpen(false)}
            aria-label={tx("Close dismantling bay panel")}
          >
            <X size={20} />
          </button>
        </div>

        {vehicle.location !== 'dismantling_bay' ? (
          <div className="stripper-section">
            <div className="loaded-wire-row">
              <div>
                <strong>{tx("Vehicle Waiting on Intake Pad")}</strong>
                <small>{tx("Tow sedan into the Dismantling Bay to drain fluids & strip parts.")}</small>
              </div>
              <button
                type="button"
                className="menu-btn primary"
                style={{ padding: '0 14px' }}
                onClick={() => moveVehicleToDismantlingBay()}
              >
                <Truck size={16} />
                <span>{tx("Move to Bay")}</span>
              </button>
            </div>
          </div>
        ) : (
          <>
            {/* Fluid Recovery & Compliance */}
            <div className="stripper-section">
              <div className="section-title-row">
                <span>
                  <Droplets size={13} style={{ verticalAlign: 'middle', marginRight: 4 }} />{tx("FLUID RECOVERY STATION")}</span>
                <span className={fluidsReady ? 'clue-ok' : 'clue-warn'}>
                  {fluidsReady ? tx("DRAINED & SAFE") : tx("DRAINS REQUIRED BEFORE STAGE C")}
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
                    ? tx("Oil Drained (+${0} net)", [VEHICLE_ECONOMY.oilRecycleCredit - VEHICLE_ECONOMY.oilDrainDisposalFee])
                    : tx("Drain {0}L Oil (-${1} / +${2})", [vehicle.fluids.engineOilLiters, VEHICLE_ECONOMY.oilDrainDisposalFee, VEHICLE_ECONOMY.oilRecycleCredit])}
                </button>
                <button
                  type="button"
                  className={`blade-btn ${vehicle.fluids.coolantDrained ? 'active' : ''}`}
                  disabled={vehicle.fluids.coolantDrained}
                  onClick={() => drainVehicleFluid('coolant')}
                >
                  {vehicle.fluids.coolantDrained
                    ? tx("Coolant Recovered")
                    : tx("Drain {0}L Coolant (-${1})", [vehicle.fluids.coolantLiters, VEHICLE_ECONOMY.coolantDrainDisposalFee])}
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
                  <span>{tx("Allow risky Stage C / Shell strip without draining (-$")}{VEHICLE_ECONOMY.spillCleanupFine}{' '}{tx("spill fine & oil contamination)")}</span>
                </label>
              )}
            </div>

            {/* Active Dismantle Progress */}
            {dismantlingJob && (
              <div className="stripper-section">
                <div className="loaded-wire-row">
                  <strong>
                    <Wrench size={14} style={{ verticalAlign: 'middle', marginRight: 6 }} />{tx("Removing")}{' '}{dismantlingJob.label}...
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
                  ['A', tx("Stage A · Exterior")],
                  ['B', tx("Stage B · Drivetrain")],
                  ['C', tx("Stage C · Metals/Loom")],
                ] as Array<[VehicleDismantleStage, string]>
              ).map(([st, label]) => (
                <button
                  key={st}
                  type="button"
                  className={`tab-btn ${activeStage === st ? 'active' : ''}`}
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
                const disabled =
                  !comp.present || comp.removed || Boolean(dismantlingJob);
                return (
                  <div key={comp.id} className="dismantle-part-row">
                    <div>
                      <strong>{comp.label}</strong>
                      <small className="tabular">
                        {comp.present
                          ? tx("{0} · Cond {1}% · Est. ${2}{3}", [fmtKg(comp.weightKg, 1), comp.conditionPct, estVal.toFixed(2), comp.dismantleExpense > 0 ? ` · Cost $${comp.dismantleExpense}` : ''])
                          : tx("Missing from vehicle")}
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
                        ? tx("Missing")
                        : comp.removed
                          ? tx("Recovered")
                          : tx("Remove")}
                    </button>
                  </div>
                );
              })}
            </div>

            {/* Shell Weight, Composition & Crusher Staging */}
            <div className="stripper-section">
              <div className="section-title-row">
                <span>
                  <Car size={13} style={{ verticalAlign: 'middle', marginRight: 4 }} />{tx("REMAINING VEHICLE SHELL")}</span>
                <strong className="tabular">
                  {fmtKg(vehicle.shellRemainingWeightKg, 1)}
                </strong>
              </div>
              <div className="yield-preview-grid" style={{ marginBottom: 8 }}>
                <div className="yield-box">
                  <span>{tx("STEEL")}</span>
                  <strong className="tabular">
                    {fmtKg(vehicle.shellComposition.steelKg, 1)}
                  </strong>
                </div>
                <div className="yield-box">
                  <span>{tx("ALUMINUM")}</span>
                  <strong className="tabular">
                    {fmtKg(vehicle.shellComposition.aluminumKg, 1)}
                  </strong>
                </div>
                <div className="yield-box">
                  <span>{tx("COPPER")}</span>
                  <strong className="tabular">
                    {fmtKg(vehicle.shellComposition.copperKg, 1)}
                  </strong>
                </div>
                <div className="yield-box">
                  <span>{tx("NON-METAL")}</span>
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
                      ? tx("Shell Certified")
                      : remainingStageAB > 0
                        ? tx("Finish A/B ({0} left)", [remainingStageAB])
                        : tx("Finalize Stripped Shell")}
                  </span>
                </button>
                <button
                  type="button"
                  className="menu-btn accept-btn"
                  disabled={!vehicle.shellCompleted}
                  onClick={() => moveShellToStaging()}
                >
                  <Truck size={16} />
                  <span>{tx("Move Shell to Staging")}</span>
                </button>
              </div>
            </div>
          </>
        )}
    </>
        );
      }}
    />
  );
}
