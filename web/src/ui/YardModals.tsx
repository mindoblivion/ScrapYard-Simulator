import { useState } from 'react';
import { ClipboardCheck, Download, RotateCcw, Save, Trophy, Upload, X } from 'lucide-react';
import {
  MATERIAL_LIST,
  MATERIAL_REGISTRY,
  computeMaterialSpotPrice,
} from '../sim/materials';
import type { GraphicsQuality } from '../sim/quality';
import { useGameStore } from '../sim/store';

export function YardModals() {
  const [ledgerTab, setLedgerTab] = useState<'prices' | 'purchases' | 'vehicles'>('prices');

  const pauseMenuOpen = useGameStore((s) => s.pauseMenuOpen);
  const ledgerModalOpen = useGameStore((s) => s.ledgerModalOpen);
  const setPauseMenuOpen = useGameStore((s) => s.setPauseMenuOpen);
  const setLedgerModalOpen = useGameStore((s) => s.setLedgerModalOpen);
  const setContractsModalOpen = useGameStore((s) => s.setContractsModalOpen);
  const setPlayGamesModalOpen = useGameStore((s) => s.setPlayGamesModalOpen);

  const cash = useGameStore((s) => s.cash);
  const totalKgSold = useGameStore((s) => s.totalKgSold);
  const totalSalesCount = useGameStore((s) => s.totalSalesCount);
  const items = useGameStore((s) => s.items);
  const purchaseHistory = useGameStore((s) => s.purchaseHistory);
  const vehicleHistory = useGameStore((s) => s.vehicleHistory);
  const marketMultipliers = useGameStore((s) => s.marketMultipliers);
  const settings = useGameStore((s) => s.settings);

  const persistNow = useGameStore((s) => s.persistNow);
  const exportSave = useGameStore((s) => s.exportSave);
  const importSave = useGameStore((s) => s.importSave);
  const resetNewGame = useGameStore((s) => s.resetNewGame);
  const updateSettings = useGameStore((s) => s.updateSettings);
  const showToast = useGameStore((s) => s.showToast);

  if (ledgerModalOpen) {
    return (
      <div className="modal-backdrop">
        <div className="modal-card">
          <div className="modal-header">
            <div>
              <h2>YARD LEDGER & SPOT PRICES</h2>
              <p className="modal-sub">
                Inspect incoming deliveries with your Magnet & Scale before buying!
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

          <div className="tab-row" style={{ gridTemplateColumns: 'repeat(3, 1fr)' }}>
            <button
              type="button"
              className={`tab-btn ${ledgerTab === 'prices' ? 'active' : ''}`}
              onClick={() => setLedgerTab('prices')}
            >
              Spot Prices
            </button>
            <button
              type="button"
              className={`tab-btn ${ledgerTab === 'purchases' ? 'active' : ''}`}
              onClick={() => setLedgerTab('purchases')}
            >
              Deliveries ({purchaseHistory.length})
            </button>
            <button
              type="button"
              className={`tab-btn ${ledgerTab === 'vehicles' ? 'active' : ''}`}
              onClick={() => setLedgerTab('vehicles')}
            >
              Vehicles ({vehicleHistory.length})
            </button>
          </div>

          {ledgerTab === 'prices' ? (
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
          ) : ledgerTab === 'purchases' ? (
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
          ) : (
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
        </div>
      </div>
    );
  }

  if (pauseMenuOpen) {
    return (
      <div className="modal-backdrop">
        <div className="modal-card">
          <div className="modal-header">
            <div>
              <h2>SCRAP YARD MENU & SAVES</h2>
              <p className="modal-sub">
                Yard progress, saves and device settings
              </p>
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
              className="menu-btn"
              onClick={() => setContractsModalOpen(true)}
            >
              <ClipboardCheck size={18} />
              <span>Contracts</span>
            </button>
            <button
              type="button"
              className="menu-btn"
              onClick={() => setPlayGamesModalOpen(true)}
            >
              <Trophy size={18} />
              <span>Play Games</span>
            </button>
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
              className="menu-btn danger"
              onClick={() => void resetNewGame()}
            >
              <RotateCcw size={18} />
              <span>New Yard</span>
            </button>
          </div>

          <div className="settings-section">
            <h3>DEVICE & CONTROLS</h3>

            <label className="setting-row">
              <span>Graphics Quality</span>
              <select
                value={settings.graphicsQuality ?? 'auto'}
                onChange={(e) =>
                  updateSettings({
                    graphicsQuality: e.target.value as GraphicsQuality,
                  })
                }
              >
                <option value="auto">Auto — recommended</option>
                <option value="high">High — all effects</option>
                <option value="medium">Medium — balanced</option>
                <option value="low">Low — fastest</option>
              </select>
            </label>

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
            Desktop: WASD Move · E Grab/Magnet/Talk · V Inspect · 1/2 Tool · C Camera
          </div>
        </div>
      </div>
    );
  }

  return null;
}
