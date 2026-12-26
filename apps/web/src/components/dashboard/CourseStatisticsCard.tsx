"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import type { CourseDistribution } from "@/lib/api";
import { CURATOR_EASE } from "@/components/motion/presets";
import { cn } from "@/lib/utils";

export interface CourseStatisticsCardProps {
  activePercent: number;
  distribution: CourseDistribution[];
}

const RADIUS = 80;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS; // ~502.65

export function CourseStatisticsCard({
  activePercent,
  distribution,
}: CourseStatisticsCardProps) {
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

  const primarySlice = distribution[0]?.percentage ?? 65;
  const secondarySlice = distribution[1]?.percentage ?? 25;

  const primaryLength = (primarySlice / 100) * CIRCUMFERENCE;
  const secondaryLength = (secondarySlice / 100) * CIRCUMFERENCE;

  const hoveredItem = hoveredIndex !== null ? distribution[hoveredIndex] : null;

  return (
    <section className="col-span-12 lg:col-span-4 bg-surface-container-lowest p-6 sm:p-8 rounded-3xl shadow-ambient flex flex-col justify-between">
      <div>
        <h3 className="text-xl font-bold text-on-surface tracking-tight">
          Course Statistics
        </h3>
        <p className="text-sm font-medium text-on-surface-variant mt-0.5">
          Enrolment distribution
        </p>
      </div>

      {/* Animated SVG Donut */}
      <div className="relative py-6 flex justify-center items-center">
        <svg
          className="w-48 h-48 -rotate-90"
          viewBox="0 0 192 192"
          aria-label="Course enrolment distribution chart"
        >
          {/* Base Track */}
          <circle
            cx="96"
            cy="96"
            r={RADIUS}
            fill="transparent"
            stroke="rgb(var(--color-surface-container-rgb))"
            strokeWidth="16"
          />

          {/* Primary (STEM) Arc */}
          <motion.circle
            cx="96"
            cy="96"
            r={RADIUS}
            fill="transparent"
            stroke="rgb(var(--color-primary-rgb))"
            strokeWidth={hoveredIndex === 0 ? 19 : 16}
            strokeLinecap="round"
            strokeDasharray={`${primaryLength} ${CIRCUMFERENCE}`}
            initial={{ strokeDashoffset: CIRCUMFERENCE }}
            animate={{ strokeDashoffset: 0 }}
            transition={{ duration: 0.7, ease: CURATOR_EASE }}
            className="transition-[stroke-width] duration-fast"
          />

          {/* Secondary (Humanities) Arc */}
          <motion.circle
            cx="96"
            cy="96"
            r={RADIUS}
            fill="transparent"
            stroke="rgb(var(--color-secondary-container-rgb))"
            strokeWidth={hoveredIndex === 1 ? 19 : 16}
            strokeLinecap="round"
            strokeDasharray={`${secondaryLength} ${CIRCUMFERENCE}`}
            initial={{ strokeDashoffset: CIRCUMFERENCE }}
            animate={{ strokeDashoffset: -primaryLength - 10 }}
            transition={{ duration: 0.75, delay: 0.1, ease: CURATOR_EASE }}
            className="transition-[stroke-width] duration-fast"
          />
        </svg>

        <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none">
          <span className="text-3xl font-extrabold text-on-surface tracking-tight">
            {hoveredItem ? `${hoveredItem.percentage}%` : `${activePercent}%`}
          </span>
          <span className="text-[10px] uppercase font-bold text-on-surface-variant tracking-widest mt-0.5 max-w-[96px] truncate">
            {hoveredItem ? hoveredItem.label : "Active"}
          </span>
        </div>
      </div>

      {/* Interactive Legend */}
      <div className="space-y-2">
        {distribution.map((item, idx) => {
          const dotClass =
            item.tone === "primary"
              ? "bg-primary"
              : item.tone === "secondary"
                ? "bg-secondary-container"
                : "bg-surface-container-highest";

          return (
            <div
              key={item.label}
              onMouseEnter={() => setHoveredIndex(idx)}
              onMouseLeave={() => setHoveredIndex(null)}
              className={cn(
                "flex items-center justify-between px-2.5 py-1.5 rounded-xl transition-colors cursor-default",
                hoveredIndex === idx && "bg-surface-container-low"
              )}
            >
              <div className="flex items-center gap-2.5">
                <span className={cn("w-3 h-3 rounded-full shrink-0", dotClass)} />
                <span className="text-sm font-semibold text-on-surface-variant">
                  {item.label}
                </span>
              </div>
              <span className="text-sm font-bold text-on-surface">
                {item.percentage}%
              </span>
            </div>
          );
        })}
      </div>
    </section>
  );
}
