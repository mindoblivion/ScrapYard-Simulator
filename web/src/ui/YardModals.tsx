import { useEffect, useState } from 'react';
import {
  ArrowUpCircle,
  CircleHelp,
  Download,
  Home,
  ListChecks,
  FileCheck2,
  RefreshCw,
  RotateCcw,
  Save,
  Sun,
  TrendingUp,
  Upload,
  UserRound,
  Wrench,
  X,
} from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  MATERIAL_LIST,
  MATERIAL_REGISTRY,
  computeMaterialSpotPrice,
} from '../sim/materials';
import {
  UPGRADE_SPECS,
  getUpgradeCost,
} from '../sim/simulatorSystems';
import { useGameStore } from '../sim/store';

export function YardModals() {
  const [ledgerTab, setLedgerTab] = useState<
    'prices' | 'contracts' | 'upgrades' | 'purchases' | 'vehicles'
  >('prices');
  const prefersReducedMotion = useReducedMotion();

  const pauseMenuOpen = useGameStore((s) => s.pauseMenuOpen);
  const ledgerModalOpen = useGameStore((s) => s.ledgerModalOpen);
  const endOfDayModalOpen = useGameStore((s) => s.endOfDayModalOpen);
  const endOfDaySummary = useGameStore((s) => s.endOfDaySummary);

  const setPauseMenuOpen = useGameStore((s) => s.setPauseMenuOpen);
  const setCustomizerOpen = useGameStore((s) => s.setCustomizerOpen);
  const setLedgerModalOpen = useGameStore((s) => s.setLedgerModalOpen);
  const setEndOfDayModalOpen = useGameStore((s) => s.setEndOfDayModalOpen);

  const cash = useGameStore((s) => s.cash);
  const totalKgSold = useGameStore((s) => s.totalKgSold);
  const totalSalesCount = useGameStore((s) => s.totalSalesCount);
  const items = useGameStore((s) => s.items);
  const purchaseHistory = useGameStore((s) => s.purchaseHistory);
  const vehicleHistory = useGameStore((s) => s.vehicleHistory);
  const marketMultipliers = useGameStore((s) => s.marketMultipliers);
  const marketForecast = useGameStore((s) => s.marketForecast);
  const contracts = useGameStore((s) => s.contracts);
  const upgrades = useGameStore((s) => s.upgrades);
  const settings = useGameStore((s) => s.settings);

  const persistNow = useGameStore((s) => s.persistNow);
  const exportSave = useGameStore((s) => s.exportSave);
  const importSave = useGameStore((s) => s.importSave);
  const resetNewGame = useGameStore((s) => s.resetNewGame);
  const updateSettings = useGameStore((s) => s.updateSettings);
  const showToast = useGameStore((s) => s.showToast);
  const purchaseUpgrade = useGameStore((s) => s.purchaseUpgrade);
  const refreshContracts = useGameStore((s) => s.refreshContracts);
  const startNextShift = useGameStore((s) => s.startNextShift);
  const resetForkliftPosition = useGameStore((s) => s.resetForkliftPosition);
  const setHelpOpen = useGameStore((s) => s.setHelpOpen);
  const dismissShiftGuide = useGameStore((s) => s.dismissShiftGuide);
  const shiftGuideDismissed = useGameStore((s) => s.shiftGuideDismissed);
  const returnToOffice = useGameStore((s) => s.returnToOffice);
  const [confirmNewYard, setConfirmNewYard] = useState(false);
  useEffect(() => {
    if (!pauseMenuOpen) setConfirmNewYard(false);
  }, [pauseMenuOpen]);

  const motionInitial = prefersReducedMotion
    ? { opacity: 0 }
    : { opacity: 0, y: 24, scale: 0.985 };
  const motionAnimate = prefersReducedMotion
    ? { opacity: 1 }
    : { opacity: 1, y: 0, scale: 1 };
  const motionExit = prefersReducedMotion
    ? { opacity: 0 }
    : { opacity: 0, y: 16, scale: 0.99 };

  return (
    <AnimatePresence>
      {endOfDayModalOpen && endOfDaySummary && (
        <motion.div
          key="eod-modal"
          className="modal-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          <motion.div
            className="modal-card"
            initial={motionInitial}
            animate={motionAnimate}
            exit={motionExit}
            transition={{ type: 'spring', stiffness: 400, damping: 32 }}
          >
            <div className="modal-header">
              <div>
                <h2>END OF DAY {endOfDaySummary.dayCompleted} SHIFT REPORT</h2>
                <p className="modal-sub">
                  Daily yard accounting, upkeep settlement & tomorrow&apos;s market bulletin
                </p>
              </div>
              <button
                type="button"
                className="modal-close-btn"
                onClick={() => setEndOfDayModalOpen(false)}
                aria-label="Close shift report"
              >
                <X size={20} />
              </button>
            </div>

            <div className="eod-ledger-rows">
              <div className="eod-row">
                <span>Gross Metal & Parts Sales</span>
                <strong className="trend-up tabular">+${endOfDaySummary.grossSales.toFixed(2)}</strong>
              </div>
              <div className="eod-row">
                <span>Scrap Deliveries Purchased</span>
                <strong className="trend-down tabular">-${endOfDaySummary.scrapPurchases.toFixed(2)}</strong>
              </div>
              <div className="eod-row">
                <span>Salvage Vehicles Purchased</span>
                <strong className="trend-down tabular">-${endOfDaySummary.vehiclePurchases.toFixed(2)}</strong>
              </div>
              <div className="eod-row">
                <span>Power, Fuel & Upgrades</span>
                <strong className="trend-down tabular">-${endOfDaySummary.operatingExpenses.toFixed(2)}</strong>
              </div>
              <div className="eod-row">
                <span>Daily Yard Lease & Utilities</span>
                <strong className="trend-down tabular">-${endOfDaySummary.upkeepCharged.toFixed(2)}</strong>
              </div>
              <div className="eod-row total">
                <span>SHIFT NET PROFIT</span>
                <strong className={`tabular ${endOfDaySummary.netProfit >= 0 ? 'trend-up' : 'trend-down'}`}>
                  {endOfDaySummary.netProfit >= 0 ? '+' : ''}${endOfDaySummary.netProfit.toFixed(2)}
                </strong>
              </div>
            </div>

            <div className="kpi-row">
              <div className="kpi-box">
                <span>WEIGHT SOLD</span>
                <strong className="tabular">{endOfDaySummary.kgSold.toFixed(1)} kg</strong>
              </div>
              <div className="kpi-box">
                <span>CONTRACTS</span>
                <strong className="tabular">{endOfDaySummary.contractsCompleted}</strong>
              </div>
            </div>

            <div className="forecast-banner">
              <div className="forecast-title">
                <TrendingUp size={15} /> TOMORROW&apos;S SPOT PRICE FORECAST
              </div>
              {endOfDaySummary.forecast.map((f) => (
                <div key={f.grade} className="forecast-item">
                  <span>{MATERIAL_REGISTRY[f.grade].name}</span>
                  <strong className={f.deltaPct >= 0 ? 'trend-up' : 'trend-down'}>
                    {f.deltaPct >= 0 ? `+${f.deltaPct}%` : `${f.deltaPct}%`}
                  </strong>
                </div>
              ))}
            </div>

            <button
              type="button"
              className="menu-btn primary"
              style={{ width: '100%', marginTop: 12 }}
              onClick={startNextShift}
            >
              <Sun size={18} />
              <span>START DAY {endOfDaySummary.dayCompleted + 1} SHIFT</span>
            </button>
          </motion.div>
        </motion.div>
      )}

      {ledgerModalOpen && (
        <motion.div
          key="ledger-modal"
          className="modal-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          <motion.div
            className="modal-card"
            initial={motionInitial}
            animate={motionAnimate}
            exit={motionExit}
            transition={{ type: 'spring', stiffness: 400, damping: 32 }}
          >
            <div className="modal-header">
              <div>
                <h2>YARD LEDGER, CONTRACTS & UPGRADES</h2>
                <p className="modal-sub">
                  Track spot prices, fulfill mill contracts, and upgrade machinery!
                </p>
              </div>
              <button
                type="button"
                className="modal-close-btn"
                onClick={() => setLedgerModalOpen(false)}
                aria-label="Close ledger"
              >
                <X size={20} />
              </button>
            </div>

            <div className="kpi-row">
              <div className="kpi-box">
                <span>BALANCE</span>
                <strong className="tabular">${cash.toFixed(2)}</strong>
              </div>
              <div className="kpi-box">
                <span>WEIGHT SOLD</span>
                <strong className="tabular">{totalKgSold.toFixed(1)} kg</strong>
              </div>
              <div className="kpi-box">
                <span>YARD PIECES</span>
                <strong className="tabular">{items.length}</strong>
              </div>
              <div className="kpi-box">
                <span>DEALS LOGGED</span>
                <strong className="tabular">
                  {totalSalesCount}S / {purchaseHistory.length}B
                </strong>
              </div>
            </div>

            <div className="tab-row ledger-tabs-wrap">
              <button
                type="button"
                className={`tab-btn ${ledgerTab === 'prices' ? 'active' : ''}`}
                onClick={() => setLedgerTab('prices')}
              >
                Prices
              </button>
              <button
                type="button"
                className={`tab-btn ${ledgerTab === 'contracts' ? 'active' : ''}`}
                onClick={() => setLedgerTab('contracts')}
              >
                Orders ({contracts.filter((c) => !c.completed).length})
              </button>
              <button
                type="button"
                className={`tab-btn ${ledgerTab === 'upgrades' ? 'active' : ''}`}
                onClick={() => setLedgerTab('upgrades')}
              >
                Upgrades
              </button>
              <button
                type="button"
                className={`tab-btn ${ledgerTab === 'purchases' ? 'active' : ''}`}
                onClick={() => setLedgerTab('purchases')}
              >
                Lots ({purchaseHistory.length})
              </button>
              <button
                type="button"
                className={`tab-btn ${ledgerTab === 'vehicles' ? 'active' : ''}`}
                onClick={() => setLedgerTab('vehicles')}
              >
                Cars ({vehicleHistory.length})
              </button>
            </div>

            {ledgerTab === 'prices' && (
              <>
                {marketForecast.length > 0 && (
                  <div className="forecast-banner" style={{ marginBottom: 10 }}>
                    <div className="forecast-title">
                      <TrendingUp size={14} /> TOMORROW&apos;S FORECAST
                    </div>
                    {marketForecast.map((f) => (
                      <div key={f.grade} className="forecast-item">
                        <span>{f.headline}</span>
                      </div>
                    ))}
                  </div>
                )}
                <div className="price-list">
                  {MATERIAL_LIST.map((mat) => {
                    const spot = computeMaterialSpotPrice(mat.id, marketMultipliers);
                    const pct = Math.round((marketMultipliers[mat.id] - 1) * 100);
                    return (
                      <div key={mat.id} className="price-row">
                        <div className="price-name">
                          <span
                            className="swatch"
                            style={{ backgroundColor: mat.colorHex }}
                          />
                          <div>
                            <strong>{mat.name}</strong>
                            <small>
                              {mat.category === 'non_ferrous'
                                ? 'Non-Ferrous'
                                : mat.category === 'waste'
                                  ? 'Waste / Byproduct'
                                  : 'Ferrous'}
                            </small>
                          </div>
                        </div>
                        <div className="price-val tabular">
                          <strong>${spot.toFixed(2)}/kg</strong>
                          <span className={pct >= 0 ? 'trend-up' : 'trend-down'}>
                            {pct >= 0 ? `+${pct}%` : `${pct}%`}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </>
            )}

            {ledgerTab === 'contracts' && (
              <div className="price-list">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                  <small className="modal-sub" style={{ margin: 0 }}>
                    Sell matching material on Platform Scale to fulfill orders automatically.
                  </small>
                  <button
                    type="button"
                    className="secondary-action-btn"
                    style={{ minHeight: 38, fontSize: 11, display: 'inline-flex', alignItems: 'center', gap: 5 }}
                    onClick={refreshContracts}
                  >
                    <RefreshCw size={13} /> Refresh ($25)
                  </button>
                </div>
                {contracts.map((c) => {
                  const pct = Math.min(100, Math.round((c.deliveredKg / c.targetKg) * 100));
                  return (
                    <div key={c.id} className="contract-card">
                      <div className="contract-head">
                        <div>
                          <strong>{c.title}</strong>
                          <small>{c.buyerName}</small>
                        </div>
                        <span className={`contract-badge ${c.completed ? 'done' : ''}`}>
                          {c.completed ? 'COMPLETED' : `+${c.bonusPct}% BONUS · ${c.daysLeft}d`}
                        </span>
                      </div>
                      <div className="contract-meta tabular">
                        <span>{MATERIAL_REGISTRY[c.targetGrade].name}</span>
                        <span>
                          {c.deliveredKg.toFixed(1)} / {c.targetKg} kg ({pct}%)
                        </span>
                      </div>
                      <div className="contract-bar">
                        <div className="contract-bar-fill" style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {ledgerTab === 'upgrades' && (
              <div className="price-list">
                {UPGRADE_SPECS.map((spec) => {
                  const lv = upgrades[spec.id] ?? 0;
                  const maxed = lv >= spec.maxLevel;
                  const cost = getUpgradeCost(spec, lv);
                  return (
                    <div key={spec.id} className="upgrade-card">
                      <div className="upgrade-info">
                        <strong>
                          {spec.name} <span className="upgrade-lv">Lv {lv}/{spec.maxLevel}</span>
                        </strong>
                        <small>{spec.stationLabel} · {spec.effectPerLevelLabel}</small>
                        <small style={{ color: '#cbd5e1' }}>{spec.description}</small>
                      </div>
                      <button
                        type="button"
                        className={`menu-btn ${maxed ? '' : 'primary'}`}
                        style={{ minWidth: 108, padding: '0 12px', fontSize: 12 }}
                        disabled={maxed || cash < cost}
                        onClick={() => purchaseUpgrade(spec.id)}
                      >
                        <ArrowUpCircle size={15} />
                        <span>{maxed ? 'MAXED' : `$${cost}`}</span>
                      </button>
                    </div>
                  );
                })}
              </div>
            )}

            {ledgerTab === 'purchases' && (
              <div className="price-list">
                {purchaseHistory.length === 0 ? (
                  <div className="empty-log">
                    No customer deliveries processed yet. Ring the Gate Bell to call a delivery!
                  </div>
                ) : (
                  purchaseHistory.map((rec) => (
                    <div key={rec.id} className="purchase-row">
                      <div>
                        <strong>
                          Day {rec.dayNumber} · {rec.customerName}
                        </strong>
                        <small>
                          {MATERIAL_REGISTRY[rec.primaryGrade].shortLabel} ·{' '}
                          {rec.totalWeightKg.toFixed(1)} kg · {rec.avgContaminationPct}% contam
                        </small>
                        <small>
                          Ask ${rec.askingPrice.toFixed(2)} →{' '}
                          {rec.outcome === 'purchased'
                            ? `Paid $${rec.finalPrice.toFixed(2)} (Est. Resale $${rec.estimatedResaleValue.toFixed(2)})`
                            : 'Declined'}
                        </small>
                      </div>
                      <div className="price-val tabular">
                        {rec.outcome === 'purchased' ? (
                          <strong
                            className={
                              rec.projectedProfit >= 0 ? 'trend-up' : 'trend-down'
                            }
                          >
                            {rec.projectedProfit >= 0 ? '+' : ''}$
                            {rec.projectedProfit.toFixed(2)}
                          </strong>
                        ) : (
                          <span className="clue-muted">PASS</span>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}

            {ledgerTab === 'vehicles' && (
              <div className="price-list">
                {vehicleHistory.length === 0 ? (
                  <div className="empty-log">
                    No vehicles acquired yet. Tap the blue Vehicle Intake Call Post!
                  </div>
                ) : (
                  vehicleHistory.map((vrec) => (
                    <div key={vrec.id} className="purchase-row">
                      <div>
                        <strong>
                          Day {vrec.dayNumber} · {vrec.modelName} ({vrec.overallConditionPct}%)
                        </strong>
                        <small>
                          {vrec.sellerName} · {vrec.recoveredPartsCount} parts ·{' '}
                          {vrec.shellCompleted ? 'Shell Staged' : 'Active Bay'}
                        </small>
                        <small>
                          {vrec.outcome === 'purchased'
                            ? `Paid $${vrec.purchasePrice.toFixed(0)} + Exp $${(vrec.dismantlingExpenses + vrec.disposalExpenses).toFixed(0)} · Rev $${vrec.revenueFromSoldParts.toFixed(0)} (Est. $${vrec.estimatedRecoveryValue.toFixed(0)})`
                            : `Rejected (Est. Value $${vrec.estimatedRecoveryValue.toFixed(0)})`}
                        </small>
                      </div>
                      <div className="price-val tabular">
                        {vrec.outcome === 'purchased' ? (
                          <strong
                            className={
                              vrec.realizedProfit >= 0 ? 'trend-up' : 'trend-down'
                            }
                          >
                            {vrec.realizedProfit >= 0 ? '+' : ''}$
                            {vrec.realizedProfit.toFixed(2)}
                          </strong>
                        ) : (
                          <span className="clue-muted">PASS</span>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}
          </motion.div>
        </motion.div>
      )}

      {pauseMenuOpen && (
        <motion.div
          key="pause-modal"
          className="modal-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          <motion.div
            className="modal-card"
            initial={motionInitial}
            animate={motionAnimate}
            exit={motionExit}
            transition={{ type: 'spring', stiffness: 400, damping: 32 }}
          >
            <div className="modal-header">
              <div>
                <h2>SCRAP YARD MENU & SAVES</h2>
                <p className="modal-sub">Scrap Yard Simulator · Industrial Edition</p>
              </div>
              <button
                type="button"
                className="modal-close-btn"
                onClick={() => setPauseMenuOpen(false)}
                aria-label="Resume game"
              >
                <X size={20} />
              </button>
            </div>

            <div className="menu-actions-grid">
              <button
                type="button"
                className="menu-btn primary"
                onClick={async () => {
                  await persistNow();
                  showToast('Saved progress to device');
                }}
              >
                <Save size={18} />
                <span>Save Now</span>
              </button>
              <button
                type="button"
                className="menu-btn"
                onClick={() => void exportSave()}
              >
                <Download size={18} />
                <span>Export JSON</span>
              </button>
              <button
                type="button"
                className="menu-btn"
                onClick={() => void importSave()}
              >
                <Upload size={18} />
                <span>Import JSON</span>
              </button>
              <button
                type="button"
                className="menu-btn"
                onClick={resetForkliftPosition}
              >
                <Wrench size={18} />
                <span>Reset Forklift</span>
              </button>
              <button
                type="button"
                className="menu-btn"
                onClick={() => {
                  setPauseMenuOpen(false);
                  setLedgerModalOpen(true);
                  setLedgerTab('contracts');
                }}
              >
                <FileCheck2 size={18} />
                <span>Contracts & Upgrades</span>
              </button>
              <button
                type="button"
                className="menu-btn"
                onClick={() => setCustomizerOpen(true)}
              >
                <UserRound size={18} />
                <span>Customize Worker</span>
              </button>
              <button
                type="button"
                className="menu-btn primary"
                onClick={() => setHelpOpen(true)}
              >
                <CircleHelp size={18} />
                <span>Controls & Help</span>
              </button>
              <button
                type="button"
                className="menu-btn"
                onClick={() => dismissShiftGuide()}
              >
                <ListChecks size={18} />
                <span>{shiftGuideDismissed ? 'Show Shift Guide' : 'Hide Shift Guide'}</span>
              </button>
              <button
                type="button"
                className="menu-btn"
                onClick={returnToOffice}
              >
                <Home size={18} />
                <span>Stuck? Return to Office</span>
              </button>
              {confirmNewYard ? (
                <div className="confirm-row" role="alert">
                  <span>Erase this yard and start over? This cannot be undone.</span>
                  <button
                    type="button"
                    className="menu-btn danger"
                    onClick={() => {
                      setConfirmNewYard(false);
                      void resetNewGame();
                    }}
                  >
                    <RotateCcw size={18} />
                    <span>Yes, erase</span>
                  </button>
                  <button type="button" className="menu-btn" onClick={() => setConfirmNewYard(false)}>
                    <span>Keep playing</span>
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  className="menu-btn danger"
                  onClick={() => setConfirmNewYard(true)}
                >
                  <RotateCcw size={18} />
                  <span>New Yard</span>
                </button>
              )}
            </div>

            <div className="settings-section">
              <h3>DEVICE & CONTROLS</h3>

              <label className="setting-row">
                <span>Frame Rate Cap</span>
                <select
                  value={settings.fpsCap}
                  onChange={(e) =>
                    updateSettings({ fpsCap: Number(e.target.value) as 30 | 60 })
                  }
                >
                  <option value={60}>60 FPS (Smooth)</option>
                  <option value={30}>30 FPS (Battery Saver)</option>
                </select>
              </label>

              <label className="setting-row">
                <span>Look Sensitivity ({settings.lookSensitivity.toFixed(1)}x)</span>
                <input
                  type="range"
                  min={0.5}
                  max={2.0}
                  step={0.1}
                  value={settings.lookSensitivity}
                  onChange={(e) =>
                    updateSettings({ lookSensitivity: Number(e.target.value) })
                  }
                />
              </label>

              <label className="setting-row">
                <span>Invert Look Y-Axis</span>
                <input
                  type="checkbox"
                  checked={Boolean(settings.invertY)}
                  onChange={(e) => updateSettings({ invertY: e.target.checked })}
                />
              </label>

              <label className="setting-row">
                <span>Left-Handed Controls</span>
                <input
                  type="checkbox"
                  checked={Boolean(settings.leftHandedHud)}
                  onChange={(e) => updateSettings({ leftHandedHud: e.target.checked })}
                />
              </label>

              <label className="setting-row">
                <span>Industrial Sound FX</span>
                <input
                  type="checkbox"
                  checked={settings.soundEnabled}
                  onChange={(e) => updateSettings({ soundEnabled: e.target.checked })}
                />
              </label>

              <label className="setting-row">
                <span>Touch Haptics</span>
                <input
                  type="checkbox"
                  checked={settings.hapticsEnabled}
                  onChange={(e) =>
                    updateSettings({ hapticsEnabled: e.target.checked })
                  }
                />
              </label>
            </div>

            <div className="controls-hint">
              Touch: Left Stick Move · Drag Right Look · Tap Action · Forklift: Pedals + Lever
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
