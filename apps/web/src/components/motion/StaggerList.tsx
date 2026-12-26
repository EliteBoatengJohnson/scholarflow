"use client";

import { motion, type HTMLMotionProps, type Variants } from "framer-motion";
import { CURATOR_EASE } from "./presets";

export interface StaggerListProps extends HTMLMotionProps<"div"> {
  children: React.ReactNode;
  staggerDelay?: number;
  initialDelay?: number;
}

export interface StaggerItemProps extends HTMLMotionProps<"div"> {
  children: React.ReactNode;
}

const itemVariants: Variants = {
  hidden: { opacity: 0, y: 10 },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.22,
      ease: CURATOR_EASE,
    },
  },
  exit: {
    opacity: 0,
    scale: 0.98,
    transition: {
      duration: 0.14,
      ease: CURATOR_EASE,
    },
  },
};

/**
 * Orchestrated stagger container for stat grids, student directories,
 * and dynamically filtered lists.
 */
export function StaggerList({
  children,
  staggerDelay = 0.04,
  initialDelay = 0.02,
  className,
  ...props
}: StaggerListProps) {
  const containerVariants: Variants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: staggerDelay,
        delayChildren: initialDelay,
      },
    },
  };

  return (
    <motion.div
      variants={containerVariants}
      initial="hidden"
      animate="visible"
      className={className}
      {...props}
    >
      {children}
    </motion.div>
  );
}

/**
 * Animated child item for use inside <StaggerList />.
 * Includes smooth `layout` transitions when lists filter or reorder.
 */
export function StaggerItem({
  children,
  className,
  ...props
}: StaggerItemProps) {
  return (
    <motion.div
      layout
      variants={itemVariants}
      className={className}
      {...props}
    >
      {children}
    </motion.div>
  );
}
