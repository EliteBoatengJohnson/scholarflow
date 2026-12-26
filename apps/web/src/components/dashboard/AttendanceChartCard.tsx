"use client";

import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import type { DailyAttendancePoint, MonthlyAttendancePoint } from "@/lib/api";
import { CURATOR_EASE } from "@/components/motion/presets";
import { cn } from "@/lib/utils";

export interface AttendanceChartCardProps {
  monthlyData: MonthlyAttendancePoint[];
  dailyData: DailyAttendancePoint[];
}

type RangeMode = "monthly" | "daily";

interface ChartBarDatum {
  label: string;
  rate: number;
  presentCount: number;
  absentCount: number;
}

export function AttendanceChartCard({
  monthlyData,
  dailyData,
}: AttendanceChartCardProps) {
  const [mode, setMode] = useState<RangeMode>("monthly");
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

  const data = useMemo<ChartBarDatum[]>(() => {
    if (mode === "monthly") {
      return monthlyData.map((d) => ({
        label: d.month,
        rate: d.rate,
        presentCount: d.presentCount,
        absentCount: d.absentCount,
      }));
    }
    return dailyData.map((d) => ({
      label: d.day,
      rate: d.rate,
      presentCount: d.presentCount,
      absentCount: d.absentCount,
    }));
  }, [mode, monthlyData, dailyData]);

  const peakIndex = useMemo(() => {
    let bestIdx = 0;
    let bestVal = -1;
    data.forEach((item, idx) => {
      if (item.rate > bestVal) {
        bestVal = item.rate;
        bestIdx = idx;
      }
    });
    return bestIdx;
  }, [data]);

  const activePoint = hoveredIndex !== null ? data[hoveredIndex] : data[peakIndex];

  return (
    <section className="col-span-12 lg:col-span-8 bg-surface-container-lowest p-6 sm:p-8 rounded-3xl shadow-ambient flex flex-col justify-between space-y-6">
      {/* Header + Segmented Toggle */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h3 className="text-xl font-bold text-on-surface tracking-tight">
            {mode === "monthly" ? "Monthly Attendance" : "Daily Attendance"}
          </h3>
          <p className="text-sm font-medium text-on-surface-variant mt-0.5">
            {mode === "monthly"
              ? "Yearly comparative analysis"
              : "Current week daily attendance rate"}
          </p>
        </div>

        <div className="flex items-center gap-3">
          {activePoint && (
            <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-pill bg-surface-container-low text-xs font-semibold text-on-surface-variant">
              <span className="font-bold text-primary">{activePoint.label}:</span>
              <span className="font-extrabold text-on-surface">
                {activePoint.rate}%
              </span>
              <span className="text-[11px] text-outline">
                ({activePoint.presentCount.toLocaleString()} present)
              </span>
            </div>
          )}

          <div
            role="tablist"
            aria-label="Attendance timeframe"
            className="flex gap-2"
          >
            <button
              type="button"
              role="tab"
              aria-selected={mode === "daily"}
              onClick={() => {
                setMode("daily");
                setHoveredIndex(null);
              }}
              className={cn(
                "px-4 py-2 text-xs font-bold rounded-pill transition-all duration-fast active:scale-95",
                mode === "daily"
                  ? "bg-primary text-on-primary shadow-sm"
                  : "bg-surface-container-high text-on-surface-variant hover:bg-surface-variant"
              )}
            >
              Daily
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === "monthly"}
              onClick={() => {
                setMode("monthly");
                setHoveredIndex(null);
              }}
              className={cn(
                "px-4 py-2 text-xs font-bold rounded-pill transition-all duration-fast active:scale-95",
                mode === "monthly"
                  ? "bg-primary text-on-primary shadow-sm"
                  : "bg-surface-container-high text-on-surface-variant hover:bg-surface-variant"
              )}
            >
              Monthly
            </button>
          </div>
        </div>
      </div>

      {/* Animated Bar Chart */}
      <div className="h-64 flex items-end justify-between gap-2 sm:gap-4 pt-6 pb-2 border-b border-surface-container-highest">
        {data.map((bar, index) => {
          const isPeak = index === peakIndex;
          const isHovered = hoveredIndex === index;
          // Normalize heights visually so 60%-100% range has expressive proportions
          const heightPercent = Math.max(18, Math.min(100, bar.rate));

          return (
            <div
              key={`${mode}-${bar.label}`}
              onMouseEnter={() => setHoveredIndex(index)}
              onMouseLeave={() => setHoveredIndex(null)}
              className="relative flex-1 h-full flex flex-col items-center justify-end gap-2 group cursor-pointer"
            >
              {/* Floating Tooltip */}
              <div
                className={cn(
                  "pointer-events-none absolute -top-2 z-10 px-2.5 py-1 rounded-lg bg-inverse-surface text-inverse-on-surface text-[11px] font-bold shadow-md whitespace-nowrap transition-all duration-fast",
                  isHovered
                    ? "opacity-100 -translate-y-1"
                    : "opacity-0 translate-y-1"
                )}
              >
                {bar.rate}% • {bar.presentCount.toLocaleString()}
              </div>

              {/* Bar Track */}
              <div className="w-full flex-1 flex items-end justify-center">
                <motion.div
                  initial={{ height: 0, opacity: 0.4 }}
                  animate={{ height: `${heightPercent}%`, opacity: 1 }}
                  transition={{
                    duration: 0.45,
                    delay: index * 0.025,
                    ease: CURATOR_EASE,
                  }}
                  className={cn(
                    "w-full max-w-[38px] rounded-t-xl transition-colors duration-fast",
                    isPeak
                      ? "bg-primary shadow-md shadow-primary/20"
                      : isHovered
                        ? "bg-primary/50"
                        : "bg-primary/20 group-hover:bg-primary/45"
                  )}
                />
              </div>

              {/* Axis Label */}
              <span
                className={cn(
                  "text-[10px] sm:text-[11px] font-bold transition-colors",
                  isPeak || isHovered
                    ? "text-primary"
                    : "text-on-surface-variant"
                )}
              >
                {bar.label}
              </span>
            </div>
          );
        })}
      </div>
    </section>
  );
}
