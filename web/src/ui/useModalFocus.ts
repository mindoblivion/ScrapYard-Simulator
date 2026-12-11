import { useEffect, type RefObject } from 'react';

/**
 * Focus management for modal layers (sheets, pause/EOD/ledger cards, exit
 * confirm): move focus into the layer when it opens, keep Tab inside the
 * top-most open layer, and hand focus back to whatever opened it on close.
 * Without this, keyboard / switch / screen-reader users tab straight through
 * an open sheet into the HUD behind it, and focus is lost to <body> on close.
 * A module-level stack makes stacked layers (settings over pause) trap only
 * in the layer on top.
 */
const stack: Array<RefObject<HTMLElement | null>> = [];

const FOCUSABLE =
  'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

export function useModalFocus(ref: RefObject<HTMLElement | null>, active: boolean) {
  useEffect(() => {
    if (!active) return undefined;
    const previouslyFocused =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    stack.push(ref);
    // Focus the panel itself (tabIndex={-1}), not a control, so opening a
    // sheet never pops a keyboard or pre-arms a destructive button.
    const panel = ref.current;
    if (panel && !panel.contains(document.activeElement)) {
      panel.focus({ preventScroll: true });
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Tab' || stack[stack.length - 1] !== ref) return;
      const root = ref.current;
      if (!root) return;
      const items = Array.from(root.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(
        (el) => el.offsetParent !== null || el === document.activeElement
      );
      if (items.length === 0) {
        e.preventDefault();
        root.focus({ preventScroll: true });
        return;
      }
      const first = items[0];
      const last = items[items.length - 1];
      const current = document.activeElement;
      if (e.shiftKey && (current === first || current === root || !root.contains(current))) {
        e.preventDefault();
        last.focus({ preventScroll: true });
      } else if (!e.shiftKey && (current === last || !root.contains(current))) {
        e.preventDefault();
        first.focus({ preventScroll: true });
      }
    };
    document.addEventListener('keydown', onKeyDown, true);
    return () => {
      document.removeEventListener('keydown', onKeyDown, true);
      const i = stack.indexOf(ref);
      if (i >= 0) stack.splice(i, 1);
      const top = stack[stack.length - 1]?.current;
      if (
        previouslyFocused &&
        previouslyFocused.isConnected &&
        (!top || top.contains(previouslyFocused))
      ) {
        previouslyFocused.focus({ preventScroll: true });
      }
    };
  }, [ref, active]);
}
