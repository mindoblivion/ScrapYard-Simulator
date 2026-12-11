import { AnimatePresence } from 'framer-motion';
import { PresenceLayer } from './PresenceLayer';
import { LogOut } from 'lucide-react';
import { useGameStore } from '../sim/store';
import { getPlatformBridge } from '../sim/platformBridge';
import { tx, useLang } from '../i18n/strings';
import { useRef } from 'react';
import { useModalFocus } from './useModalFocus';

/** "Leave the yard?" after hardware back on the pause menu / title screen. */
export function ExitConfirm() {
  const open = useGameStore((s) => s.exitConfirmOpen);
  const setOpen = useGameStore((s) => s.setExitConfirmOpen);
  useLang();
  const cardRef = useRef<HTMLDivElement | null>(null);
  useModalFocus(cardRef, open);
  return (
    <AnimatePresence>
      {open && (
        <PresenceLayer
          key="exit-confirm"
          className="modal-backdrop exit-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          data-testid="exit-confirm"
        >
          <div ref={cardRef} tabIndex={-1} className="modal-card exit-card" role="alertdialog" aria-modal="true" aria-label={tx("Exit the game?")} aria-describedby="exit-confirm-sub">
            <h2>{tx("Leave the yard?")}</h2>
            <p className="modal-sub" id="exit-confirm-sub">{tx("Your progress is saved on this device.")}</p>
            <div className="exit-actions">
              <button type="button" className="menu-btn" onClick={() => setOpen(false)}>
                {tx("Keep playing")}
              </button>
              <button
                type="button"
                className="menu-btn danger"
                data-testid="exit-confirm-yes"
                onClick={async () => {
                  const s = useGameStore.getState();
                  if (s.initialized) await s.persistNow();
                  setOpen(false);
                  getPlatformBridge().exitApp();
                }}
              >
                <LogOut size={16} />
                <span>{tx("Exit game")}</span>
              </button>
            </div>
          </div>
        </PresenceLayer>
      )}
    </AnimatePresence>
  );
}
