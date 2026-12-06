import type { ReactNode } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { PresenceLayer } from './PresenceLayer';

interface AnimatedSheetProps {
  open: boolean;
  sheetClassName: string;
  renderContent: () => ReactNode;
  /** Overlay sheets (settings, pass, jobs) sit above menus and the customizer. */
  topLayer?: boolean;
}

export function AnimatedSheet({
  open,
  sheetClassName,
  renderContent,
  topLayer,
}: AnimatedSheetProps) {
  const prefersReducedMotion = useReducedMotion();

  return (
    <AnimatePresence>
      {open && (
        <PresenceLayer
          key="sheet-backdrop"
          className={topLayer ? 'sheet-backdrop top-layer' : 'sheet-backdrop'}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16, ease: 'easeOut' }}
        >
          <motion.div
            key="sheet-panel"
            className={sheetClassName}
            style={{ willChange: 'transform, opacity' }}
            initial={
              prefersReducedMotion
                ? { opacity: 0 }
                : { opacity: 0, y: 28, scale: 0.985 }
            }
            animate={
              prefersReducedMotion
                ? { opacity: 1 }
                : { opacity: 1, y: 0, scale: 1 }
            }
            exit={
              prefersReducedMotion
                ? { opacity: 0 }
                : { opacity: 0, y: 18, scale: 0.99 }
            }
            transition={{
              type: 'spring',
              stiffness: 420,
              damping: 34,
              mass: 0.85,
            }}
          >
            {renderContent()}
          </motion.div>
        </PresenceLayer>
      )}
    </AnimatePresence>
  );
}
