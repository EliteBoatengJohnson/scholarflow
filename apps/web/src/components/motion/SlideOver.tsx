"use client";

import { useEffect } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";
import { FAST_TRANSITION, SNAPPY_SPRING } from "./presets";

export interface SlideOverProps {
  open: boolean;
  onClose: () => void;
  title?: string;
  description?: string;
  side?: "right" | "left" | "bottom";
  widthClassName?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
}

/**
 * Editorial drawer / slide-over overlay with glassmorphic backdrop
 * and snappy spring physics. Closes on backdrop click or Escape key.
 */
export function SlideOver({
  open,
  onClose,
  title,
  description,
  side = "right",
  widthClassName = "max-w-lg",
  children,
  footer,
}: SlideOverProps) {
  useEffect(() => {
    if (!open) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [open, onClose]);

  const panelVariants = {
    right: {
      initial: { x: "100%" },
      animate: { x: 0 },
      exit: { x: "100%" },
      positionClass: "inset-y-0 right-0 h-full w-full rounded-l-card-lg",
    },
    left: {
      initial: { x: "-100%" },
      animate: { x: 0 },
      exit: { x: "-100%" },
      positionClass: "inset-y-0 left-0 h-full w-full rounded-r-card-lg",
    },
    bottom: {
      initial: { y: "100%" },
      animate: { y: 0 },
      exit: { y: "100%" },
      positionClass: "inset-x-0 bottom-0 max-h-[90vh] w-full rounded-t-[2rem]",
    },
  }[side];

  return (
    <AnimatePresence>
      {open ? (
        <div
          className="fixed inset-0 z-50 overflow-hidden"
          role="dialog"
          aria-modal="true"
          aria-label={title ?? "Panel"}
        >
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={FAST_TRANSITION}
            onClick={onClose}
            className="fixed inset-0 bg-on-surface/25 backdrop-blur-sm"
          />

          {/* Sliding Panel */}
          <motion.div
            initial={panelVariants.initial}
            animate={panelVariants.animate}
            exit={panelVariants.exit}
            transition={SNAPPY_SPRING}
            className={cn(
              "fixed flex flex-col bg-surface-container-lowest shadow-floating",
              panelVariants.positionClass,
              side !== "bottom" && widthClassName
            )}
          >
            {(title || description) && (
              <div className="flex items-start justify-between gap-4 px-6 pt-6 pb-4 bg-surface-container-low/60">
                <div>
                  {title && (
                    <h2 className="text-lg font-bold text-on-surface tracking-tight">
                      {title}
                    </h2>
                  )}
                  {description && (
                    <p className="text-sm text-on-surface-variant mt-0.5">
                      {description}
                    </p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close panel"
                  className="p-2 rounded-full text-on-surface-variant hover:bg-surface-container hover:text-on-surface transition-colors active:scale-95"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            )}

            <div className="flex-1 overflow-y-auto px-6 py-5">{children}</div>

            {footer && (
              <div className="px-6 py-4 bg-surface-container-low/70 flex items-center justify-end gap-3">
                {footer}
              </div>
            )}
          </motion.div>
        </div>
      ) : null}
    </AnimatePresence>
  );
}
