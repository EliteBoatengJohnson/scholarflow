"use client";

import { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import type { SchoolEvent } from "@/lib/api";
import { cn } from "@/lib/utils";

export interface DashboardCalendarCardProps {
  events: SchoolEvent[];
}

const WEEKDAYS = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];

const MONTH_NAMES = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

function formatIso(year: number, monthIndex: number, day: number): string {
  const m = String(monthIndex + 1).padStart(2, "0");
  const d = String(day).padStart(2, "0");
  return `${year}-${m}-${d}`;
}

export function DashboardCalendarCard({ events }: DashboardCalendarCardProps) {
  // Default to the month of the highlighted/first event, or Dec 2026
  const initialDate = useMemo(() => {
    const firstHighlight = events.find((e) => e.isHighlight) ?? events[0];
    if (firstHighlight) {
      const parsed = new Date(`${firstHighlight.date}T00:00:00`);
      if (!Number.isNaN(parsed.getTime())) return parsed;
    }
    return new Date(2026, 11, 25);
  }, [events]);

  const [viewYear, setViewYear] = useState(initialDate.getFullYear());
  const [viewMonth, setViewMonth] = useState(initialDate.getMonth());
  const [selectedIso, setSelectedIso] = useState(
    formatIso(
      initialDate.getFullYear(),
      initialDate.getMonth(),
      initialDate.getDate()
    )
  );

  const eventMap = useMemo(() => {
    const map = new Map<string, SchoolEvent[]>();
    events.forEach((evt) => {
      const existing = map.get(evt.date) ?? [];
      existing.push(evt);
      map.set(evt.date, existing);
    });
    return map;
  }, [events]);

  const calendarCells = useMemo(() => {
    const firstDayOfWeek = new Date(viewYear, viewMonth, 1).getDay();
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const daysInPrevMonth = new Date(viewYear, viewMonth, 0).getDate();

    const cells: {
      day: number;
      iso: string;
      inCurrentMonth: boolean;
    }[] = [];

    // Leading days from previous month
    for (let i = firstDayOfWeek - 1; i >= 0; i--) {
      const d = daysInPrevMonth - i;
      const prevDate = new Date(viewYear, viewMonth - 1, d);
      cells.push({
        day: d,
        iso: formatIso(
          prevDate.getFullYear(),
          prevDate.getMonth(),
          prevDate.getDate()
        ),
        inCurrentMonth: false,
      });
    }

    // Current month days
    for (let d = 1; d <= daysInMonth; d++) {
      cells.push({
        day: d,
        iso: formatIso(viewYear, viewMonth, d),
        inCurrentMonth: true,
      });
    }

    // Trailing days to complete the week row
    const remainder = cells.length % 7;
    if (remainder !== 0) {
      const needed = 7 - remainder;
      for (let d = 1; d <= needed; d++) {
        const nextDate = new Date(viewYear, viewMonth + 1, d);
        cells.push({
          day: d,
          iso: formatIso(
            nextDate.getFullYear(),
            nextDate.getMonth(),
            nextDate.getDate()
          ),
          inCurrentMonth: false,
        });
      }
    }

    return cells;
  }, [viewYear, viewMonth]);

  const goPrevMonth = () => {
    if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear((y) => y - 1);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const goNextMonth = () => {
    if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear((y) => y + 1);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const selectedDayEvents = eventMap.get(selectedIso);
  const highlightEvent =
    selectedDayEvents?.[0] ??
    events.find((e) => e.isHighlight) ??
    events[0] ??
    null;

  const highlightDateLabel = highlightEvent
    ? new Intl.DateTimeFormat("en-US", {
        day: "numeric",
        month: "short",
      }).format(new Date(`${highlightEvent.date}T00:00:00`))
    : null;

  return (
    <section className="col-span-12 lg:col-span-4 bg-surface-container-lowest p-6 sm:p-8 rounded-3xl shadow-ambient flex flex-col justify-between gap-6">
      <div className="space-y-6">
        {/* Month Header */}
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-bold text-on-surface tracking-tight">
            {MONTH_NAMES[viewMonth]} {viewYear}
          </h3>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={goPrevMonth}
              aria-label="Previous month"
              className="p-1.5 rounded-lg text-on-surface-variant hover:bg-surface-container hover:text-on-surface transition-colors active:scale-95"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={goNextMonth}
              aria-label="Next month"
              className="p-1.5 rounded-lg text-on-surface-variant hover:bg-surface-container hover:text-on-surface transition-colors active:scale-95"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Calendar Grid */}
        <div className="grid grid-cols-7 gap-y-2.5 text-center">
          {WEEKDAYS.map((day) => (
            <span
              key={day}
              className="text-[10px] font-bold text-on-surface-variant uppercase tracking-wider pb-1"
            >
              {day}
            </span>
          ))}

          {calendarCells.map((cell) => {
            const isSelected = cell.iso === selectedIso;
            const hasEvents = eventMap.has(cell.iso);

            return (
              <div
                key={cell.iso}
                className="relative flex flex-col items-center justify-center"
              >
                <button
                  type="button"
                  onClick={() => setSelectedIso(cell.iso)}
                  className={cn(
                    "w-8 h-8 rounded-full text-sm flex items-center justify-center transition-all duration-fast",
                    isSelected
                      ? "bg-primary text-on-primary font-bold shadow-md shadow-primary/30 scale-105"
                      : cell.inCurrentMonth
                        ? "font-bold text-on-surface hover:bg-surface-container-low"
                        : "font-medium text-text-muted/70 hover:bg-surface-container-low/50"
                  )}
                >
                  {cell.day}
                </button>
                {hasEvents && !isSelected && (
                  <span className="absolute -bottom-0.5 w-1.5 h-1.5 rounded-full bg-secondary-container" />
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Today's Highlight */}
      <div className="p-4 bg-tertiary-fixed/40 rounded-2xl space-y-1.5">
        <p className="text-[10px] font-bold text-on-tertiary-fixed-variant uppercase tracking-wider">
          {selectedDayEvents ? "Selected Date Event" : "Today's Highlight"}
        </p>
        {highlightEvent ? (
          <>
            <p className="text-sm font-bold text-on-tertiary-fixed">
              {highlightDateLabel}: {highlightEvent.title}
            </p>
            <p className="text-xs text-on-tertiary-fixed-variant">
              {highlightEvent.startTime} • {highlightEvent.location}
            </p>
          </>
        ) : (
          <p className="text-sm font-bold text-on-tertiary-fixed">
            No scheduled campus events
          </p>
        )}
      </div>
    </section>
  );
}
