"use client";

import { motion, type HTMLMotionProps } from "framer-motion";
import { CURATOR_EASE } from "./presets";

export interface FadeInProps extends HTMLMotionProps<"div"> {
  children: React.ReactNode;
  direction?: "up" | "down" | "left" | "right" | "none";
  distance?: number;
  delay?: number;
  duration?: number;
}

export function FadeIn({
  children,
  direction = "up",
  distance = 12,
  delay = 0,
  duration = 0.24,
  className,
  ...props
}: FadeInProps) {
  const offsets: Record<NonNullable<FadeInProps["direction"]>, { x: number; y: number }> = {
    up: { x: 0, y: distance },
    down: { x: 0, y: -distance },
    left: { x: distance, y: 0 },
    right: { x: -distance, y: 0 },
    none: { x: 0, y: 0 },
  };

  const { x, y } = offsets[direction];

  return (
    <motion.div
      initial={{ opacity: 0, x, y }}
      animate={{ opacity: 1, x: 0, y: 0 }}
      exit={{ opacity: 0, x: x * 0.5, y: y * 0.5 }}
      transition={{ duration, delay, ease: CURATOR_EASE }}
      className={className}
      {...props}
    >
      {children}
    </motion.div>
  );
}
