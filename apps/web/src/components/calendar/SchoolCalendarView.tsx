"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  BellRing,
  Calendar as CalendarIcon,
  CalendarPlus,
  ChevronLeft,
  ChevronRight,
  Clock,
  Download,
  Loader2,
  MapPin,
  Pencil,
  Printer,
  RefreshCw,
  Trash2,
  Users,
} from "lucide-react";
import { useTenant } from "@/contexts/TenantProvider";
import { SearchInput } from "@/components/ui/SearchInput";
import {
  FadeIn,
  PageTransition,
  SlideOver,
  StaggerItem,
  StaggerList,
} from "@/components/motion";
import { api, type SchoolEvent } from "@/lib/api";
import { cn, formatShortDate } from "@/lib/utils";

export interface SchoolCalendarViewProps {
  initialEvents: SchoolEvent[];
}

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

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

const CATEGORIES: {
  label: string;
  value: string;
  dotClass: string;
  pillClass: string;
}[] = [
  {
    label: "All",
    value: "ALL",
    dotClass: "bg-on-surface",
    pillClass: "bg-surface-container text-on-surface",
  },
  {
    label: "Academic",
    value: "Academic",
    dotClass: "bg-primary",
    pillClass: "bg-primary-fixed text-on-primary-fixed",
  },
  {
    label: "Extracurricular",
    value: "Extracurricular",
    dotClass: "bg-secondary-container",
    pillClass: "bg-secondary-fixed text-on-secondary-fixed",
  },
  {
    label: "Holiday",
    value: "Holiday",
    dotClass: "bg-tertiary",
    pillClass: "bg-tertiary-fixed text-on-tertiary-fixed",
  },
  {
    label: "Admin",
    value: "Admin",
    dotClass: "bg-error",
    pillClass: "bg-error-container text-on-error-container",
  },
];

function getCategoryPillClass(cat: SchoolEvent["category"]): string {
  const found = CATEGORIES.find((c) => c.value === cat);
  return found?.pillClass ?? "bg-primary-fixed text-on-primary-fixed";
}

function toIsoDate(year: number, monthIndex: number, day: number): string {
  return `${year}-${String(monthIndex + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

export function SchoolCalendarView({ initialEvents }: SchoolCalendarViewProps) {
  const { tenant, tenantHref } = useTenant();

  const [events, setEvents] = useState<SchoolEvent[]>(initialEvents);
  const [isLoading, setIsLoading] = useState(false);

  // View & Filter state
  const [viewMode, setViewMode] = useState<"month" | "week">("month");
  const [viewYear, setViewYear] = useState(2026);
  const [viewMonth, setViewMonth] = useState(11); // Dec 2026
  const [categoryFilter, setCategoryFilter] = useState("ALL");
  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");

  // Active selection + Drawers
  const [activeEvent, setActiveEvent] = useState<SchoolEvent | null>(
    initialEvents.find((e) => e.isHighlight) ?? initialEvents[0] ?? null
  );
  const [detailEvent, setDetailEvent] = useState<SchoolEvent | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [isCreating, setIsCreating] = useState(false);

  // Create Event Form
  const [newTitle, setNewTitle] = useState("");
  const [newDate, setNewDate] = useState("2026-12-18");
  const [newStartTime, setNewStartTime] = useState("10:00 AM");
  const [newEndTime, setNewEndTime] = useState("12:00 PM");
  const [newLocation, setNewLocation] = useState("Main Auditorium");
  const [newAudience, setNewAudience] = useState("Grades 9 to 12");
  const [newCategory, setNewCategory] =
    useState<SchoolEvent["category"]>("Academic");
  const [newDescription, setNewDescription] = useState("");

  const isFirstMount = useRef(true);

  const fetchEvents = useCallback(async () => {
    setIsLoading(true);
    try {
      const next = await api.events.listEvents(tenant.id, {
        category: categoryFilter,
        search: debouncedSearch,
      });
      setEvents(next);
    } finally {
      setIsLoading(false);
    }
  }, [tenant.id, categoryFilter, debouncedSearch]);

  useEffect(() => {
    if (isFirstMount.current) {
      isFirstMount.current = false;
      return;
    }
    void fetchEvents();
  }, [fetchEvents]);

  const eventsByDate = useMemo(() => {
    const map = new Map<string, SchoolEvent[]>();
    events.forEach((evt) => {
      const arr = map.get(evt.date) ?? [];
      arr.push(evt);
      map.set(evt.date, arr);
    });
    return map;
  }, [events]);

  const monthCells = useMemo(() => {
    const firstDow = new Date(viewYear, viewMonth, 1).getDay();
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const daysInPrev = new Date(viewYear, viewMonth, 0).getDate();

    const cells: { day: number; iso: string; inMonth: boolean }[] = [];

    for (let i = firstDow - 1; i >= 0; i--) {
      const d = daysInPrev - i;
      const prev = new Date(viewYear, viewMonth - 1, d);
      cells.push({
        day: d,
        iso: toIsoDate(prev.getFullYear(), prev.getMonth(), prev.getDate()),
        inMonth: false,
      });
    }

    for (let d = 1; d <= daysInMonth; d++) {
      cells.push({
        day: d,
        iso: toIsoDate(viewYear, viewMonth, d),
        inMonth: true,
      });
    }

    const rem = cells.length % 7;
    if (rem !== 0) {
      for (let d = 1; d <= 7 - rem; d++) {
        const next = new Date(viewYear, viewMonth + 1, d);
        cells.push({
          day: d,
          iso: toIsoDate(next.getFullYear(), next.getMonth(), next.getDate()),
          inMonth: false,
        });
      }
    }
    return cells;
  }, [viewYear, viewMonth]);

  // 7-day week slice anchored around the active event's date (or mid-month)
  const weekCells = useMemo(() => {
    const anchorIso = activeEvent?.date ?? toIsoDate(viewYear, viewMonth, 9);
    const anchor = new Date(`${anchorIso}T00:00:00`);
    const sunday = new Date(anchor);
    sunday.setDate(anchor.getDate() - anchor.getDay());

    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(sunday);
      d.setDate(sunday.getDate() + i);
      return {
        weekday: WEEKDAYS[i],
        day: d.getDate(),
        monthShort: MONTH_NAMES[d.getMonth()].slice(0, 3),
        iso: toIsoDate(d.getFullYear(), d.getMonth(), d.getDate()),
      };
    });
  }, [activeEvent, viewYear, viewMonth]);

  const monthEventsCount = useMemo(() => {
    const prefix = `${viewYear}-${String(viewMonth + 1).padStart(2, "0")}`;
    return events.filter((e) => e.date.startsWith(prefix)).length;
  }, [events, viewYear, viewMonth]);

  const nextHoliday = useMemo(
    () => events.find((e) => e.category === "Holiday") ?? null,
    [events]
  );

  const handleDownloadIcs = () => {
    const lines = [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      `PRODID:-//ScholarFlow//${tenant.shortName}//EN`,
    ];
    events.forEach((evt) => {
      const ymd = evt.date.replace(/-/g, "");
      lines.push(
        "BEGIN:VEVENT",
        `UID:${evt.id}@scholarflow.edu`,
        `DTSTART;VALUE=DATE:${ymd}`,
        `SUMMARY:${evt.title}`,
        `LOCATION:${evt.location}`,
        `DESCRIPTION:${evt.description.replace(/\n/g, " ")}`,
        "END:VEVENT"
      );
    });
    lines.push("END:VCALENDAR");

    const blob = new Blob([lines.join("\r\n")], {
      type: "text/calendar;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${tenant.slug}-school-calendar.ics`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleCreateEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    setIsCreating(true);
    try {
      const created = await api.events.createEvent(tenant.id, {
        title: newTitle.trim(),
        date: newDate,
        startTime: newStartTime,
        endTime: newEndTime,
        location: newLocation.trim() || "Main Campus",
        audience: newAudience.trim() || "All Students & Faculty",
        category: newCategory,
        description:
          newDescription.trim() || "Institutional campus event scheduled via ScholarFlow.",
      });
      setNewTitle("");
      setNewDescription("");
      setCreateOpen(false);
      setActiveEvent(created);

      const parsed = new Date(`${created.date}T00:00:00`);
      if (!Number.isNaN(parsed.getTime())) {
        setViewYear(parsed.getFullYear());
        setViewMonth(parsed.getMonth());
      }
      await fetchEvents();
    } finally {
      setIsCreating(false);
    }
  };

  const handleDeleteEvent = async (eventId: string) => {
    await api.events.deleteEvent(tenant.id, eventId);
    if (detailEvent?.id === eventId) setDetailEvent(null);
    if (activeEvent?.id === eventId) setActiveEvent(null);
    await fetchEvents();
  };

  const navigateMonth = (delta: number) => {
    const next = new Date(viewYear, viewMonth + delta, 1);
    setViewYear(next.getFullYear());
    setViewMonth(next.getMonth());
  };

  return (
    <PageTransition className="space-y-8 max-w-[1440px] mx-auto">
      {/* Header */}
      <FadeIn>
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5">
          <div>
            <h1 className="text-3xl sm:text-4xl font-extrabold text-primary tracking-tight">
              School Calendar & Events
            </h1>
            <p className="text-on-surface-variant font-medium mt-1">
              Manage institutional scheduling, exams, holidays, and special
              occurrences at {tenant.shortName}.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <SearchInput
              value={searchInput}
              onChange={setSearchInput}
              onDebouncedChange={setDebouncedSearch}
              delay={300}
              isLoading={isLoading}
              variant="pill"
              placeholder="Search events or locations..."
              className="w-full sm:w-64 bg-surface-container-lowest shadow-ambient h-10"
            />
            <Link
              href={tenantHref("notifications")}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-pill bg-surface-container-lowest hover:bg-surface-container-low text-xs font-bold text-primary shadow-ambient transition-colors"
            >
              <BellRing className="w-4 h-4" />
              <span>Alert Templates</span>
            </Link>
            <button
              type="button"
              onClick={() => setCreateOpen(true)}
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-pill bg-primary hover:bg-primary-hover text-on-primary text-sm font-bold shadow-lg shadow-primary/20 active:scale-95 transition-all"
            >
              <CalendarPlus className="w-4 h-4" />
              <span>Create Event</span>
            </button>
          </div>
        </div>
      </FadeIn>

      {/* Top Bento Metrics & Quick Export Tiles (Matches Stitch #18) */}
      <div className="grid grid-cols-12 gap-5">
        <StaggerList className="col-span-12 lg:col-span-8 grid grid-cols-1 sm:grid-cols-3 gap-5">
          <StaggerItem>
            <div className="bg-surface-container-lowest p-6 rounded-3xl shadow-ambient border-l-4 border-primary h-full flex flex-col justify-between">
              <span className="text-[11px] font-extrabold uppercase tracking-wider text-on-surface-variant">
                Events This Month
              </span>
              <div className="mt-4 flex items-end justify-between">
                <span className="text-4xl font-black text-primary">
                  {monthEventsCount}
                </span>
                <div className="p-2 rounded-xl bg-primary/10 text-primary">
                  <CalendarIcon className="w-5 h-5" />
                </div>
              </div>
            </div>
          </StaggerItem>

          <StaggerItem>
            <div className="bg-surface-container-lowest p-6 rounded-3xl shadow-ambient border-l-4 border-secondary-container h-full flex flex-col justify-between">
              <span className="text-[11px] font-extrabold uppercase tracking-wider text-on-surface-variant">
                Next Holiday
              </span>
              <div className="mt-4">
                <p className="text-lg font-extrabold text-on-surface truncate">
                  {nextHoliday?.title ?? "Mid-Term Break"}
                </p>
                <p className="text-xs font-bold text-secondary mt-0.5">
                  {nextHoliday ? formatShortDate(nextHoliday.date) : "Scheduled"}
                </p>
              </div>
            </div>
          </StaggerItem>

          <StaggerItem>
            <div className="bg-surface-container-lowest p-6 rounded-3xl shadow-ambient border-l-4 border-tertiary h-full flex flex-col justify-between">
              <span className="text-[11px] font-extrabold uppercase tracking-wider text-on-surface-variant">
                Working Days
              </span>
              <div className="mt-4 flex items-end justify-between">
                <span className="text-4xl font-black text-tertiary">22</span>
                <span className="text-xs font-semibold text-on-surface-variant mb-1">
                  Total {MONTH_NAMES[viewMonth].slice(0, 3)}
                </span>
              </div>
            </div>
          </StaggerItem>
        </StaggerList>

        <div className="col-span-12 lg:col-span-4 grid grid-cols-2 gap-4">
          <button
            type="button"
            onClick={() => window.print()}
            className="bg-surface-container hover:bg-surface-container-high rounded-3xl p-5 flex flex-col items-center justify-center gap-2 transition-colors"
          >
            <Printer className="w-5 h-5 text-on-surface" />
            <span className="text-xs font-bold text-on-surface">
              Export PDF
            </span>
          </button>
          <button
            type="button"
            onClick={handleDownloadIcs}
            className="bg-surface-container hover:bg-surface-container-high rounded-3xl p-5 flex flex-col items-center justify-center gap-2 transition-colors"
          >
            <RefreshCw className="w-5 h-5 text-on-surface" />
            <span className="text-xs font-bold text-on-surface">
              Sync (.ics)
            </span>
          </button>
        </div>
      </div>

      {/* Main Calendar (8 cols) + Active Selection & Upcoming (4 cols) */}
      <div className="grid grid-cols-12 gap-6 sm:gap-8 items-start">
        <section className="col-span-12 lg:col-span-8 bg-surface-container-lowest rounded-3xl p-6 sm:p-8 shadow-ambient space-y-6">
          {/* Calendar Toolbar */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <h2 className="text-xl font-extrabold text-on-surface tracking-tight">
                {MONTH_NAMES[viewMonth]} {viewYear}
              </h2>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => navigateMonth(-1)}
                  aria-label="Previous month"
                  className="p-1.5 rounded-full hover:bg-surface-container text-on-surface-variant transition-colors"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => navigateMonth(1)}
                  aria-label="Next month"
                  className="p-1.5 rounded-full hover:bg-surface-container text-on-surface-variant transition-colors"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Month / Week Toggle */}
            <div className="inline-flex items-center p-1 rounded-pill bg-surface-container self-start sm:self-auto">
              {(["month", "week"] as const).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setViewMode(mode)}
                  className={cn(
                    "px-4 py-1.5 rounded-pill text-xs font-bold capitalize transition-all",
                    viewMode === mode
                      ? "bg-surface-container-lowest text-primary shadow-sm"
                      : "text-on-surface-variant hover:text-on-surface"
                  )}
                >
                  {mode}
                </button>
              ))}
            </div>
          </div>

          {/* Month Grid OR Week View */}
          {viewMode === "month" ? (
            <div className="grid grid-cols-7 gap-px bg-surface-container-low rounded-2xl overflow-hidden ghost-border">
              {WEEKDAYS.map((day) => (
                <div
                  key={day}
                  className="bg-surface-container-lowest py-2.5 text-center text-[10px] font-extrabold uppercase tracking-widest text-on-surface-variant"
                >
                  {day}
                </div>
              ))}

              {monthCells.map((cell) => {
                const dayEvents = eventsByDate.get(cell.iso) ?? [];
                const isSelectedDay = activeEvent?.date === cell.iso;

                return (
                  <div
                    key={cell.iso}
                    className={cn(
                      "min-h-[92px] p-2 bg-surface-container-lowest flex flex-col gap-1 transition-colors",
                      !cell.inMonth && "bg-surface-container-low/40 opacity-55",
                      isSelectedDay && "ring-2 ring-inset ring-primary bg-primary-fixed/15"
                    )}
                  >
                    <span
                      className={cn(
                        "text-xs font-extrabold",
                        isSelectedDay ? "text-primary" : "text-on-surface"
                      )}
                    >
                      {cell.day}
                    </span>

                    <div className="space-y-1">
                      {dayEvents.slice(0, 2).map((evt) => (
                        <button
                          key={evt.id}
                          type="button"
                          onClick={() => {
                            setActiveEvent(evt);
                            setDetailEvent(evt);
                          }}
                          className={cn(
                            "w-full text-left px-2 py-1 rounded-lg text-[10px] font-bold truncate transition-transform active:scale-95",
                            getCategoryPillClass(evt.category)
                          )}
                        >
                          {evt.title}
                        </button>
                      ))}
                      {dayEvents.length > 2 && (
                        <span className="text-[10px] font-bold text-primary px-1">
                          +{dayEvents.length - 2} more
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-7 gap-3">
              {weekCells.map((cell) => {
                const dayEvents = eventsByDate.get(cell.iso) ?? [];
                return (
                  <div
                    key={cell.iso}
                    className="rounded-2xl bg-surface-container-low/65 p-3 min-h-[220px] flex flex-col gap-2.5"
                  >
                    <div className="text-center pb-2 border-b border-surface-container">
                      <p className="text-[10px] font-extrabold uppercase text-on-surface-variant">
                        {cell.weekday}
                      </p>
                      <p className="text-base font-extrabold text-on-surface">
                        {cell.monthShort} {cell.day}
                      </p>
                    </div>

                    {dayEvents.length === 0 ? (
                      <p className="text-[11px] text-text-muted text-center mt-4">
                        No events
                      </p>
                    ) : (
                      dayEvents.map((evt) => (
                        <button
                          key={evt.id}
                          type="button"
                          onClick={() => {
                            setActiveEvent(evt);
                            setDetailEvent(evt);
                          }}
                          className={cn(
                            "w-full text-left p-2.5 rounded-xl space-y-1 transition-transform hover:scale-[1.02]",
                            getCategoryPillClass(evt.category)
                          )}
                        >
                          <p className="text-xs font-extrabold leading-tight">
                            {evt.title}
                          </p>
                          <p className="text-[10px] opacity-80">
                            {evt.startTime}
                          </p>
                        </button>
                      ))
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {/* Category Filter Legend */}
          <div className="flex flex-wrap items-center gap-3 pt-2">
            {CATEGORIES.map((cat) => {
              const active = categoryFilter === cat.value;
              return (
                <button
                  key={cat.value}
                  type="button"
                  onClick={() => setCategoryFilter(cat.value)}
                  className={cn(
                    "inline-flex items-center gap-2 px-3 py-1.5 rounded-pill text-[11px] font-extrabold uppercase tracking-wider transition-all",
                    active
                      ? "bg-primary text-on-primary shadow-sm"
                      : "bg-surface-container-low text-on-surface-variant hover:bg-surface-container"
                  )}
                >
                  <span
                    className={cn(
                      "w-2.5 h-2.5 rounded-full",
                      active ? "bg-white" : cat.dotClass
                    )}
                  />
                  <span>{cat.label}</span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Right Side Rail: Active Selection Indigo Card + Upcoming Events (4 cols) */}
        <aside className="col-span-12 lg:col-span-4 space-y-6">
          {/* Signature Solid Indigo Active Selection Card (Matches Stitch #18) */}
          <div className="bg-primary-gradient text-on-primary rounded-3xl p-7 shadow-floating space-y-5">
            <div className="flex items-center justify-between">
              <span className="px-3 py-1 rounded-pill bg-white/15 text-[10px] font-extrabold uppercase tracking-widest">
                Active Selection
              </span>
              {activeEvent && (
                <button
                  type="button"
                  onClick={() => setDetailEvent(activeEvent)}
                  aria-label="Inspect event details"
                  className="p-2 rounded-full hover:bg-white/15 transition-colors"
                >
                  <Pencil className="w-4 h-4" />
                </button>
              )}
            </div>

            {activeEvent ? (
              <>
                <div>
                  <h3 className="text-2xl font-extrabold tracking-tight">
                    {activeEvent.title}
                  </h3>
                  <p className="text-xs text-primary-fixed mt-1">
                    {activeEvent.location}
                  </p>
                </div>

                <div className="space-y-2 text-xs font-semibold text-primary-fixed">
                  <div className="flex items-center gap-2.5">
                    <Clock className="w-4 h-4 shrink-0" />
                    <span>
                      {formatShortDate(activeEvent.date)} •{" "}
                      {activeEvent.startTime}
                      {activeEvent.endTime &&
                      activeEvent.endTime !== activeEvent.startTime
                        ? ` – ${activeEvent.endTime}`
                        : ""}
                    </span>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <Users className="w-4 h-4 shrink-0" />
                    <span>{activeEvent.audience ?? "School-Wide"}</span>
                  </div>
                </div>

                <p className="text-xs italic text-primary-fixed/90 leading-relaxed pt-2 border-t border-white/15">
                  &ldquo;{activeEvent.description}&rdquo;
                </p>
              </>
            ) : (
              <p className="text-sm text-primary-fixed">
                Select any event on the calendar to inspect its details.
              </p>
            )}
          </div>

          {/* Upcoming List */}
          <div className="bg-surface-container-lowest rounded-3xl p-6 shadow-ambient space-y-5">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-extrabold text-on-surface">
                Upcoming
              </h3>
              <button
                type="button"
                onClick={() => setCategoryFilter("ALL")}
                className="text-xs font-bold text-primary hover:underline"
              >
                View All
              </button>
            </div>

            <div className="space-y-4">
              {events.slice(0, 4).map((evt) => {
                const parsed = new Date(`${evt.date}T00:00:00`);
                const mon = Number.isNaN(parsed.getTime())
                  ? "DEC"
                  : MONTH_NAMES[parsed.getMonth()].slice(0, 3).toUpperCase();
                const day = Number.isNaN(parsed.getTime())
                  ? "01"
                  : String(parsed.getDate()).padStart(2, "0");

                return (
                  <button
                    key={evt.id}
                    type="button"
                    onClick={() => {
                      setActiveEvent(evt);
                      setDetailEvent(evt);
                    }}
                    className="w-full text-left flex items-center gap-3.5 group"
                  >
                    <div className="w-11 h-11 rounded-full bg-surface-container flex flex-col items-center justify-center shrink-0 leading-none">
                      <span className="text-[9px] font-bold text-on-surface-variant">
                        {mon}
                      </span>
                      <span className="text-sm font-extrabold text-on-surface mt-0.5">
                        {day}
                      </span>
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-bold text-on-surface group-hover:text-primary transition-colors truncate">
                        {evt.title}
                      </p>
                      <p className="text-xs text-on-surface-variant truncate">
                        {evt.location} • {evt.startTime}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={handleDownloadIcs}
              className="w-full py-2.5 rounded-pill bg-surface-container-low hover:bg-surface-container text-xs font-bold text-on-surface flex items-center justify-center gap-2 transition-colors"
            >
              <Download className="w-3.5 h-3.5 text-primary" />
              <span>Add to Outlook / Google (.ics)</span>
            </button>
          </div>
        </aside>
      </div>

      {/* Event Detail SlideOver */}
      <SlideOver
        open={Boolean(detailEvent)}
        onClose={() => setDetailEvent(null)}
        title={detailEvent?.title}
        description={
          detailEvent
            ? `${detailEvent.category} • ${formatShortDate(detailEvent.date)}`
            : undefined
        }
        footer={
          detailEvent ? (
            <div className="w-full flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => void handleDeleteEvent(detailEvent.id)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-pill bg-error-container text-on-error-container text-xs font-bold hover:brightness-95"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Remove</span>
              </button>

              <Link
                href={tenantHref("notifications")}
                onClick={() => setDetailEvent(null)}
                className="inline-flex items-center gap-1.5 px-5 py-2 rounded-pill bg-primary text-on-primary text-xs font-bold"
              >
                <BellRing className="w-3.5 h-3.5" />
                <span>Send Event Alert</span>
              </Link>
            </div>
          ) : undefined
        }
      >
        {detailEvent && (
          <div className="space-y-5">
            <div className="p-4 rounded-2xl bg-surface-container-low space-y-3 text-sm">
              <div className="flex items-center gap-3">
                <Clock className="w-4 h-4 text-primary shrink-0" />
                <span className="font-semibold text-on-surface">
                  {detailEvent.startTime}
                  {detailEvent.endTime &&
                  detailEvent.endTime !== detailEvent.startTime
                    ? ` – ${detailEvent.endTime}`
                    : ""}
                </span>
              </div>
              <div className="flex items-center gap-3">
                <MapPin className="w-4 h-4 text-secondary shrink-0" />
                <span className="font-semibold text-on-surface">
                  {detailEvent.location}
                </span>
              </div>
              <div className="flex items-center gap-3">
                <Users className="w-4 h-4 text-tertiary shrink-0" />
                <span className="font-semibold text-on-surface">
                  {detailEvent.audience ?? "All Students & Faculty"}
                </span>
              </div>
            </div>

            <div className="space-y-1.5">
              <p className="text-[10px] font-extrabold uppercase tracking-widest text-on-surface-variant">
                Event Brief
              </p>
              <p className="text-sm text-on-surface leading-relaxed">
                {detailEvent.description}
              </p>
            </div>
          </div>
        )}
      </SlideOver>

      {/* Create Event Modal / SlideOver */}
      <SlideOver
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Create Campus Event"
        description={`Add a scheduled event to ${tenant.shortName}'s calendar`}
      >
        <form onSubmit={handleCreateEvent} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-on-surface-variant mb-1.5">
              Event Title *
            </label>
            <input
              required
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="e.g., Winter Robotics Showcase"
              className="w-full px-3.5 py-2.5 rounded-xl bg-surface-container text-sm font-medium text-on-surface outline-none focus:ring-2 focus:ring-primary/25"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-on-surface-variant mb-1.5">
                Date *
              </label>
              <input
                type="date"
                required
                value={newDate}
                onChange={(e) => setNewDate(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-surface-container text-sm font-medium text-on-surface outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-on-surface-variant mb-1.5">
                Category
              </label>
              <select
                value={newCategory}
                onChange={(e) =>
                  setNewCategory(e.target.value as SchoolEvent["category"])
                }
                className="w-full px-3.5 py-2.5 rounded-xl bg-surface-container text-sm font-bold text-on-surface outline-none"
              >
                <option value="Academic">Academic</option>
                <option value="Extracurricular">Extracurricular</option>
                <option value="Holiday">Holiday</option>
                <option value="Admin">Admin</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-on-surface-variant mb-1.5">
                Start Time
              </label>
              <input
                value={newStartTime}
                onChange={(e) => setNewStartTime(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-surface-container text-sm font-medium text-on-surface outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-on-surface-variant mb-1.5">
                End Time
              </label>
              <input
                value={newEndTime}
                onChange={(e) => setNewEndTime(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-surface-container text-sm font-medium text-on-surface outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-on-surface-variant mb-1.5">
                Location
              </label>
              <input
                value={newLocation}
                onChange={(e) => setNewLocation(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-surface-container text-sm font-medium text-on-surface outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-on-surface-variant mb-1.5">
                Audience
              </label>
              <input
                value={newAudience}
                onChange={(e) => setNewAudience(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-surface-container text-sm font-medium text-on-surface outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-on-surface-variant mb-1.5">
              Description
            </label>
            <textarea
              rows={3}
              value={newDescription}
              onChange={(e) => setNewDescription(e.target.value)}
              placeholder="Include room notes, attendance requirements, or RSVP instructions..."
              className="w-full px-3.5 py-2.5 rounded-xl bg-surface-container text-sm font-medium text-on-surface outline-none resize-none"
            />
          </div>

          <div className="pt-2 flex justify-end gap-3">
            <button
              type="button"
              onClick={() => setCreateOpen(false)}
              className="px-4 py-2.5 rounded-pill bg-surface-container-high text-on-surface-variant text-sm font-bold"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isCreating}
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-pill bg-primary hover:bg-primary-hover text-on-primary text-sm font-bold disabled:opacity-60"
            >
              {isCreating && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>Save Event</span>
            </button>
          </div>
        </form>
      </SlideOver>
    </PageTransition>
  );
}
