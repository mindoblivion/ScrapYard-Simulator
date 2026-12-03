import { Check, Crown, Loader2, RotateCcw, X } from 'lucide-react';
import { useGameStore } from '../sim/store';
import {
  PASS_FALLBACK_PRICE,
  PASS_FEATURES,
  purchaseYardOwnerPass,
  restoreYardOwnerPass,
  useEntitlements,
} from '../sim/entitlements';
import { AnimatedSheet } from './AnimatedSheet';

/**
 * Yard Owner Pass card. Only ever opened by the player (pause menu, the one-time
 * career card, or tapping an owner machine) — never pops up on its own.
 */
export function PassStoreSheet() {
  const open = useGameStore((s) => s.passStoreOpen);
  const source = useGameStore((s) => s.passStoreSource);
  const close = () => useGameStore.getState().setPassStoreOpen(false);
  const ent = useEntitlements();
  const price = ent.price ?? (ent.platform === 'android' ? null : PASS_FALLBACK_PRICE);

  const intro =
    source === 'slot'
      ? 'The second save slot comes with the Yard Owner Pass.'
      : source === 'handler'
        ? "That machine is owner's equipment, part of the Yard Owner Pass."
        : 'A one-time upgrade for players who want more from their yard. Everything in the base game stays free to finish.';

  return (
    <AnimatedSheet
      open={open}
      topLayer
      sheetClassName="negotiation-sheet pass-sheet"
      renderContent={() => (
        <div data-testid="pass-store">
          <div className="modal-header">
            <div>
              <div className="customer-badge-row">
                <span className="pass-pill">
                  <Crown size={12} /> {ent.ownsPass ? 'ACTIVE' : 'ONE-TIME PURCHASE'}
                </span>
                <span className="patience-pill">No ads · No subscriptions</span>
              </div>
              <h2>YARD OWNER PASS</h2>
              <p className="modal-sub">{intro}</p>
            </div>
            <button type="button" className="modal-close-btn" onClick={close} aria-label="Close Yard Owner Pass">
              <X size={20} />
            </button>
          </div>

          <ul className="pass-features">
            {PASS_FEATURES.map((f) => (
              <li key={f.id}>
                <span className="pass-check">
                  <Check size={14} />
                </span>
                <div>
                  <strong>{f.title}</strong>
                  <small>{f.detail}</small>
                </div>
              </li>
            ))}
          </ul>

          {ent.message && (
            <div className="pass-message" role="status">
              {ent.message}
            </div>
          )}

          {ent.ownsPass ? (
            <PassControls />
          ) : (
            <div className="pass-actions">
              <button
                type="button"
                className="menu-btn primary pass-buy"
                data-testid="pass-buy"
                disabled={ent.busy || ent.pending}
                onClick={() => purchaseYardOwnerPass()}
              >
                {ent.busy ? <Loader2 size={18} className="spin" /> : <Crown size={18} />}
                <span>
                  {ent.pending
                    ? 'Payment pending…'
                    : price
                      ? `Get the pass · ${price}`
                      : 'Get the pass'}
                </span>
              </button>
              <button
                type="button"
                className="menu-btn"
                data-testid="pass-restore"
                disabled={ent.busy}
                onClick={() => restoreYardOwnerPass()}
              >
                <RotateCcw size={16} />
                <span>Restore Purchases</span>
              </button>
            </div>
          )}
          <p className="pass-fineprint">
            Processed by Google Play. One payment unlocks the pass on every device signed in to the same
            Google account. Restore Purchases re-checks your Google Play purchases.
          </p>
        </div>
      )}
    />
  );
}

/** Owner settings shown once the pass is active. */
export function PassControls() {
  const settings = useGameStore((s) => s.settings);
  const updateSettings = useGameStore((s) => s.updateSettings);
  const handlerMode = useGameStore((s) => s.handlerMode);
  const setHandlerMode = useGameStore((s) => s.setHandlerMode);
  return (
    <div className="settings-section pass-controls">
      <h3>OWNER CONTROLS</h3>
      <label className="setting-row">
        <span>2x shift speed (machines, customers & clock)</span>
        <input
          type="checkbox"
          checked={Boolean(settings.doubleSpeed)}
          onChange={(e) => updateSettings({ doubleSpeed: e.target.checked })}
        />
      </label>
      <label className="setting-row">
        <span>Auto-sort conveyor</span>
        <input
          type="checkbox"
          checked={Boolean(settings.autoSort)}
          onChange={(e) => updateSettings({ autoSort: e.target.checked })}
        />
      </label>
      <label className="setting-row">
        <span>Crane head</span>
        <select value={handlerMode} onChange={(e) => setHandlerMode(e.target.value as 'grapple' | 'magnet')}>
          <option value="grapple">Grapple: aluminum to baler</option>
          <option value="magnet">Magnet: steel to scale</option>
        </select>
      </label>
    </div>
  );
}
