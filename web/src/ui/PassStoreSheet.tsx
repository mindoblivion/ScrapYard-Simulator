import { Check, Crown, Loader2, RotateCcw, X } from 'lucide-react';
import { useGameStore } from '../sim/store';
import {
  isPassBuyDisabled,
  PASS_FEATURES,
  purchaseYardOwnerPass,
  restoreYardOwnerPass,
  useEntitlements,
} from '../sim/entitlements';
import { txAuto, useT, type StringKey } from '../i18n/strings';
import { AnimatedSheet } from './AnimatedSheet';

const PASS_FEAT_KEYS: Record<string, { title: StringKey; detail: StringKey }> = {
  handler: { title: 'pass.feat.handler.title', detail: 'pass.feat.handler.detail' },
  cosmetics: { title: 'pass.feat.cosmetics.title', detail: 'pass.feat.cosmetics.detail' },
  slot2: { title: 'pass.feat.slot2.title', detail: 'pass.feat.slot2.detail' },
  qol: { title: 'pass.feat.qol.title', detail: 'pass.feat.qol.detail' },
};

/**
 * Yard Owner Pass card. Only ever opened by the player (pause menu, the one-time
 * career card, or tapping an owner machine) — never pops up on its own.
 */
export function PassStoreSheet() {
  const t = useT();
  const open = useGameStore((s) => s.passStoreOpen);
  const source = useGameStore((s) => s.passStoreSource);
  const close = () => useGameStore.getState().setPassStoreOpen(false);
  const ent = useEntitlements();
  // Only the active store's localized price ever prints; there is no fallback price.
  const price = ent.price;
  // Labelled test grant only in Vite DEV builds (compiled out of shipments);
  // shipped code has no premium URL mock override.
  const devPurchase = import.meta.env.DEV;

  const buyDisabled = isPassBuyDisabled(ent, devPurchase);
  // Why the buy button is off, printed right under it (never a price we do
  // not have: only Google Play's localized price ever shows on the button).
  const buyReasonKey =
    buyDisabled && !ent.busy && !ent.pending
      ? ent.platform === 'web' && !devPurchase
        ? ('pass.msg.soldInApp' as const)
        : ent.platform === 'android' && !price
          ? ('pass.unavailable' as const)
          : null
      : null;

  const intro =
    source === 'slot'
      ? t('pass.introSlot')
      : source === 'handler'
        ? t('pass.introHandler')
        : t('pass.introDefault');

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
                  <Crown size={12} />{' '}
                  {ent.passHidden ? t('pass.comingSoon.badge') : ent.ownsPass ? t('pass.badgeActive') : t('pass.badgeOneTime')}
                </span>
                {!ent.passHidden && <span className="patience-pill">{t('pass.noAds')}</span>}
              </div>
              <h2>{t('pass.title')}</h2>
              <p className="modal-sub">{intro}</p>
            </div>
            <button
              type="button"
              className="modal-close-btn"
              onClick={close}
              aria-label={t('pass.closeAria')}
            >
              <X size={20} />
            </button>
          </div>

          {ent.passHidden ? (
            <>
              <p className="pass-message" role="status" data-testid="pass-coming-soon">
                {t('pass.comingSoon.body')}
              </p>
              <div className="pass-actions">
                <button type="button" className="menu-btn primary" data-testid="pass-coming-soon-close" onClick={close}>
                  <span>OK</span>
                </button>
              </div>
            </>
          ) : (
          <>
          <ul className="pass-features">
            {PASS_FEATURES.map((f) => {
              const keys = PASS_FEAT_KEYS[f.id];
              return (
                <li key={f.id}>
                  <span className="pass-check">
                    <Check size={14} />
                  </span>
                  <div>
                    <strong>{keys ? t(keys.title) : f.title}</strong>
                    <small>{keys ? t(keys.detail) : f.detail}</small>
                  </div>
                </li>
              );
            })}
          </ul>

          {(ent.messageKey || ent.message) && (
            <div className="pass-message" role="status">
              {ent.messageKey ? t(ent.messageKey) : txAuto(ent.message ?? '')}
            </div>
          )}

          {ent.ownsPass ? (
            <PassControls />
          ) : (
            <div className="pass-actions">
              <button
                type="button"
                className={`menu-btn primary pass-buy${buyDisabled ? ' is-disabled' : ''}`}
                data-testid="pass-buy"
                disabled={buyDisabled}
                aria-describedby={buyReasonKey ? 'pass-buy-reason' : undefined}
                onClick={() => purchaseYardOwnerPass()}
              >
                {ent.busy ? <Loader2 size={18} className="spin" /> : <Crown size={18} />}
                <span>
                  {ent.pending
                    ? t('pass.pending')
                    : price
                      ? t('pass.buyWithPrice', { price })
                      : t('pass.buy')}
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
                <span>{t('pass.restore')}</span>
              </button>
            </div>
          )}
          {buyReasonKey && !ent.ownsPass && (
            <p className="pass-buy-reason" id="pass-buy-reason" data-testid="pass-buy-reason" role="status">
              {t(buyReasonKey)}
            </p>
          )}
          <p className="pass-fairness" data-testid="pass-fairness">{t('pass.fairness')}</p>
          <p className="pass-fineprint">{t('pass.fineprint')}</p>
          </>
          )}
        </div>
      )}
    />
  );
}

/** Owner settings shown once the pass is active. */
export function PassControls() {
  const t = useT();
  const settings = useGameStore((s) => s.settings);
  const updateSettings = useGameStore((s) => s.updateSettings);
  const handlerMode = useGameStore((s) => s.handlerMode);
  const setHandlerMode = useGameStore((s) => s.setHandlerMode);
  return (
    <div className="settings-section pass-controls">
      <h3>{t('pass.ownerControls')}</h3>
      <label className="setting-row">
        <span>{t('pass.doubleSpeed')}</span>
        <input
          type="checkbox"
          checked={Boolean(settings.doubleSpeed)}
          onChange={(e) => updateSettings({ doubleSpeed: e.target.checked })}
        />
      </label>
      <label className="setting-row">
        <span>{t('pass.autoSort')}</span>
        <input
          type="checkbox"
          checked={Boolean(settings.autoSort)}
          onChange={(e) => updateSettings({ autoSort: e.target.checked })}
        />
      </label>
      <label className="setting-row">
        <span>{t('pass.craneHead')}</span>
        <select value={handlerMode} onChange={(e) => setHandlerMode(e.target.value as 'grapple' | 'magnet')}>
          <option value="grapple">{t('pass.craneGrapple')}</option>
          <option value="magnet">{t('pass.craneMagnet')}</option>
        </select>
      </label>
    </div>
  );
}
