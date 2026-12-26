"use client";

import { motion, type HTMLMotionProps } from "framer-motion";
import { STANDARD_TRANSITION } from "./presets";

export interface PageTransitionProps extends HTMLMotionProps<"div"> {
  children: React.ReactNode;
}

/**
 * Smooth route & view entrance wrapper with subtle editorial lift.
 */
export function PageTransition({
  children,
  className,
  ...props
}: PageTransitionProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -6 }}
      transition={STANDARD_TRANSITION}
      className={className}
      {...props}
    >
      {children}
    </motion.div>
  );
}
