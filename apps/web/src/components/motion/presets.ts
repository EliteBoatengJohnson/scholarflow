import type { Transition } from "framer-motion";

/**
 * Motion physics aligned with ScholarFlow DESIGN.md ("The Academic Curator").
 */
export const CURATOR_EASE = [0.22, 1, 0.36, 1] as const;

export const FAST_TRANSITION: Transition = {
  duration: 0.15,
  ease: CURATOR_EASE,
};

export const STANDARD_TRANSITION: Transition = {
  duration: 0.24,
  ease: CURATOR_EASE,
};

export const SNAPPY_SPRING: Transition = {
  type: "spring",
  stiffness: 380,
  damping: 32,
  mass: 0.8,
};

export const GENTLE_SPRING: Transition = {
  type: "spring",
  stiffness: 260,
  damping: 26,
  mass: 0.9,
};
