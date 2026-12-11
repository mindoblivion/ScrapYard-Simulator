import { motion, useIsPresent, type HTMLMotionProps } from 'framer-motion';

/**
 * A full-screen backdrop (modal, sheet, exit confirm) that stops catching taps
 * the moment it starts to close. AnimatePresence keeps a closing layer in the
 * DOM until its exit animation settles, which on a slow phone can take well
 * over a second; at opacity 0 it is invisible but still sits on top of the
 * HUD and swallows the next tap (END SHIFT, the pause button, …).
 * `data-exiting` turns pointer events off for the layer and everything in it
 * (see `[data-exiting]` in styles.css).
 */
export function PresenceLayer({ style, ...props }: HTMLMotionProps<'div'>) {
  const isPresent = useIsPresent();
  return (
    <motion.div
      {...props}
      aria-hidden={isPresent ? undefined : true}
      data-exiting={isPresent ? undefined : 'true'}
      style={isPresent ? style : { ...style, pointerEvents: 'none' }}
    />
  );
}
