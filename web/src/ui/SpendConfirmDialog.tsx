import { useEffect, useRef } from 'react';
import { AnimatePresence } from 'framer-motion';
import { ShoppingCart } from 'lucide-react';
import { PresenceLayer } from './PresenceLayer';
import { useModalFocus } from './useModalFocus';
import { useSpendConfirm } from './spendConfirm';
import { pushBackInterceptor } from './hostBack';
import { useT } from '../i18n/strings';

/** The "Buy this for $X?" prompt behind Settings > Gameplay > Confirm big purchases. */
export function SpendConfirmDialog() {
  const pending = useSpendConfirm((s) => s.pending);
  const confirm = useSpendConfirm((s) => s.confirm);
  const cancel = useSpendConfirm((s) => s.cancel);
  const t = useT();
  const cardRef = useRef<HTMLDivElement | null>(null);
  const open = Boolean(pending);
  useModalFocus(cardRef, open);
  // Android back / Esc cancels the purchase instead of closing the sheet behind it.
  useEffect(() => {
    if (!open) return undefined;
    return pushBackInterceptor(() => {
      useSpendConfirm.getState().cancel();
      return true;
    });
  }, [open]);
  return (
    <AnimatePresence>
      {pending && (
        <PresenceLayer
          key="spend-confirm"
          className="modal-backdrop exit-backdrop spend-confirm-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          data-testid="spend-confirm"
        >
          <div
            ref={cardRef}
            tabIndex={-1}
            className="modal-card exit-card"
            role="alertdialog"
            aria-modal="true"
            aria-label={t('spend.title')}
            aria-describedby="spend-confirm-sub"
          >
            <h2>{t('spend.title')}</h2>
            <p className="modal-sub" id="spend-confirm-sub">
              {t('spend.body', { item: pending.label, amount: `$${Math.round(pending.amount).toLocaleString('en-US')}` })}
            </p>
            <p className="setting-note">{t('spend.settingHint')}</p>
            <div className="exit-actions">
              <button type="button" className="menu-btn" data-testid="spend-cancel" onClick={cancel}>
                {t('data.cancel')}
              </button>
              <button type="button" className="menu-btn primary" data-testid="spend-yes" onClick={confirm}>
                <ShoppingCart size={16} />
                <span>{t('spend.buy')}</span>
              </button>
            </div>
          </div>
        </PresenceLayer>
      )}
    </AnimatePresence>
  );
}
