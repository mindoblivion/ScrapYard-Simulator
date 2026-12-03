import { Crown, Lock, X } from 'lucide-react';
import { useGameStore } from '../sim/store';
import { useEntitlements } from '../sim/entitlements';
import type { GfxSetting } from '../sim/saveSystem';
import { AnimatedSheet } from './AnimatedSheet';
import { PassControls } from './PassStoreSheet';

/** Settings: audio, graphics, controls, guide. Reachable from the title and pause menus. */
export function SettingsSheet() {
  const open = useGameStore((s) => s.settingsOpen);
  const settings = useGameStore((s) => s.settings);
  const updateSettings = useGameStore((s) => s.updateSettings);
  const shiftGuideDismissed = useGameStore((s) => s.shiftGuideDismissed);
  const dismissShiftGuide = useGameStore((s) => s.dismissShiftGuide);
  const inGame = useGameStore((s) => s.initialized && !s.titleScreenOpen);
  const ownsPass = useEntitlements((s) => s.ownsPass);
  const close = () => useGameStore.getState().setSettingsOpen(false);
  const pct = (v: number | undefined) => `${Math.round((v ?? 0) * 100)}%`;

  return (
    <AnimatedSheet
      open={open}
      topLayer
      sheetClassName="negotiation-sheet settings-sheet"
      renderContent={() => (
        <div data-testid="settings-sheet">
          <div className="modal-header">
            <div>
              <h2>SETTINGS</h2>
              <p className="modal-sub">Saved with your yard.</p>
            </div>
            <button type="button" className="modal-close-btn" onClick={close} aria-label="Close settings">
              <X size={20} />
            </button>
          </div>

          <div className="settings-grid">
          <div className="settings-section">
            <h3>AUDIO</h3>
            <label className="setting-row">
              <span>Sound</span>
              <input
                type="checkbox"
                checked={settings.soundEnabled}
                onChange={(e) => updateSettings({ soundEnabled: e.target.checked })}
              />
            </label>
            <label className="setting-row">
              <span>Music ({pct(settings.musicVolume)})</span>
              <input
                type="range"
                aria-label="Music volume"
                min={0}
                max={1}
                step={0.05}
                value={settings.musicVolume ?? 0.45}
                onChange={(e) => updateSettings({ musicVolume: Number(e.target.value) })}
              />
            </label>
            <label className="setting-row">
              <span>Sound effects ({pct(settings.sfxVolume)})</span>
              <input
                type="range"
                aria-label="Sound effects volume"
                min={0}
                max={1}
                step={0.05}
                value={settings.sfxVolume ?? 0.85}
                onChange={(e) => updateSettings({ sfxVolume: Number(e.target.value) })}
              />
            </label>
          </div>

          <div className="settings-section">
            <h3>GRAPHICS</h3>
            <label className="setting-row">
              <span>Graphics quality</span>
              <select
                aria-label="Graphics quality"
                value={settings.gfxTier ?? 'auto'}
                onChange={(e) => updateSettings({ gfxTier: e.target.value as GfxSetting })}
              >
                <option value="auto">Auto (recommended)</option>
                <option value="low">Low (older phones)</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
              </select>
            </label>
            <label className="setting-row">
              <span>Frame rate cap</span>
              <select
                value={settings.fpsCap}
                onChange={(e) => updateSettings({ fpsCap: Number(e.target.value) as 30 | 60 })}
              >
                <option value={60}>60 FPS (smooth)</option>
                <option value={30}>30 FPS (battery saver)</option>
              </select>
            </label>
            <p className="setting-note">Texture detail follows the quality setting the next time the yard loads.</p>
          </div>

          <div className="settings-section">
            <h3>CONTROLS</h3>
            <label className="setting-row">
              <span>Haptics</span>
              <input
                type="checkbox"
                checked={settings.hapticsEnabled}
                onChange={(e) => updateSettings({ hapticsEnabled: e.target.checked })}
              />
            </label>
            <label className="setting-row">
              <span>Look sensitivity ({settings.lookSensitivity.toFixed(1)}x)</span>
              <input
                type="range"
                min={0.5}
                max={2.0}
                step={0.1}
                value={settings.lookSensitivity}
                onChange={(e) => updateSettings({ lookSensitivity: Number(e.target.value) })}
              />
            </label>
            <label className="setting-row">
              <span>Invert look Y-axis</span>
              <input
                type="checkbox"
                checked={Boolean(settings.invertY)}
                onChange={(e) => updateSettings({ invertY: e.target.checked })}
              />
            </label>
            <label className="setting-row">
              <span>Left-handed controls</span>
              <input
                type="checkbox"
                checked={Boolean(settings.leftHandedHud)}
                onChange={(e) => updateSettings({ leftHandedHud: e.target.checked })}
              />
            </label>
            {inGame && (
              <label className="setting-row">
                <span>Show shift guide</span>
                <input type="checkbox" checked={!shiftGuideDismissed} onChange={() => dismissShiftGuide()} />
              </label>
            )}
          </div>

          {ownsPass ? (
            <PassControls />
          ) : (
            <div className="settings-section">
              <h3>
                <Crown size={12} /> OWNER HELPERS
              </h3>
              <button
                type="button"
                className="setting-row locked-row"
                onClick={() => useGameStore.getState().setPassStoreOpen(true, 'pause')}
              >
                <span>2x shift speed · Auto-sort conveyor</span>
                <span className="locked-chip">
                  <Lock size={12} /> Yard Owner Pass
                </span>
              </button>
            </div>
          )}

          </div>

          <div className="settings-section about-section">
            <h3>ABOUT & PRIVACY</h3>
            <p className="setting-note">
              Scrap Yard Simulator collects no personal data and has no ads or analytics. Your yards are saved only on
              this device. Purchases are handled by Google Play. Questions: mindoblivion101@gmail.com
            </p>
          </div>
        </div>
      )}
    />
  );
}
