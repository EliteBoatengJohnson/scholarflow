"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  ArrowLeft,
  BarChart2,
  BarChart3,
  CheckCircle2,
  ChevronRight,
  Clock,
  Download,
  Filter,
  Loader2,
  Mail,
  Send,
  TrendingDown,
  UserX,
} from "lucide-react";
import { useTenant } from "@/contexts/TenantProvider";
import { SearchInput } from "@/components/ui/SearchInput";
import { StudentAvatar } from "@/components/students/StudentAvatar";
import {
  FadeIn,
  PageTransition,
  SlideOver,
  StaggerItem,
  StaggerList,
} from "@/components/motion";
import { CURATOR_EASE } from "@/components/motion/presets";
import {
  api,
  type AttendanceReportData,
  type AttendanceStanding,
  type SchoolClass,
} from "@/lib/api";
import { cn } from "@/lib/utils";

export interface AttendanceReportViewProps {
  initialReport: AttendanceReportData;
  classes: SchoolClass[];
}

const DATE_RANGES = [
  "This Month (Dec 1 – Dec 31)",
  "Term 2 (Oct 1 – Dec 31)",
  "Full Academic Year (2026/27)",
];

const STANDING_BADGE: Record<
  AttendanceStanding,
  { label: string; classes: string }
> = {
  EXCEPTIONAL: {
    label: "Exceptional",
    classes: "bg-success-container text-on-success-container",
  },
  ON_TRACK: {
    label: "On Track",
    classes: "bg-primary-fixed text-on-primary-fixed",
  },
  IMPROVING: {
    label: "Improving",
    classes: "bg-tertiary-fixed text-on-tertiary-fixed",
  },
  AT_RISK: {
    label: "At Risk",
    classes: "bg-error-container text-on-error-container",
  },
};

export function AttendanceReportView({
  initialReport,
  classes,
}: AttendanceReportViewProps) {
  const { tenant, tenantHref } = useTenant();

  const [report, setReport] = useState<AttendanceReportData>(initialReport);
  const [isLoading, setIsLoading] = useState(false);

  // Filter controls
  const [classId, setClassId] = useState<string>(initialReport.classId);
  const [dateRange, setDateRange] = useState<string>(initialReport.dateRange);
  const [standing, setStanding] = useState<"ALL" | AttendanceStanding>("ALL");
  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");

  // Hover & Drawers
  const [hoveredMonth, setHoveredMonth] = useState<number | null>(null);
  const [gradeReportOpen, setGradeReportOpen] = useState(false);
  const [notifyOpen, setNotifyOpen] = useState(false);
  const [notifiedSent, setNotifiedSent] = useState(false);

  const isFirstMount = useRef(true);

  const fetchReport = useCallback(async () => {
    setIsLoading(true);
    try {
      const next = await api.attendance.getAttendanceReport(tenant.id, {
        classId,
        dateRange,
        standing,
        search: debouncedSearch,
      });
      setReport(next);
    } finally {
      setIsLoading(false);
    }
  }, [tenant.id, classId, dateRange, standing, debouncedSearch]);

  useEffect(() => {
    if (isFirstMount.current) {
      isFirstMount.current = false;
      return;
    }
    void fetchReport();
  }, [fetchReport]);

  const handleExportCsv = () => {
    const headers = [
      "Student Name",
      "Admission ID",
      "Grade",
      "Class",
      "Total Days",
      "Present",
      "Absent",
      "Late",
      "Rate %",
      "Status",
    ];
    const rows = report.studentBreakdown.map((r) => [
      r.studentName,
      r.admissionNumber,
      r.gradeLevel,
      r.className,
      r.totalDays,
      r.presentDays,
      r.absentDays,
      r.lateDays,
      `${r.rate}%`,
      r.standing,
    ]);
    const csv = [headers, ...rows]
      .map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(","))
      .join("\n");

    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${tenant.slug}-attendance-report.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const atRiskStudents = useMemo(
    () => report.studentBreakdown.filter((s) => s.standing === "AT_RISK" || s.absentDays >= 2),
    [report.studentBreakdown]
  );

  const gradeSummary = useMemo(() => {
    const map = new Map<string, { count: number; totalRate: number; absences: number }>();
    report.studentBreakdown.forEach((s) => {
      const cur = map.get(s.gradeLevel) ?? { count: 0, totalRate: 0, absences: 0 };
      cur.count += 1;
      cur.totalRate += s.rate;
      cur.absences += s.absentDays;
      map.set(s.gradeLevel, cur);
    });
    return Array.from(map.entries()).map(([grade, stats]) => ({
      grade,
      count: stats.count,
      avgRate: Number((stats.totalRate / Math.max(1, stats.count)).toFixed(1)),
      absences: stats.absences,
    }));
  }, [report.studentBreakdown]);

  return (
    <PageTransition className="space-y-8 max-w-[1440px] mx-auto">
      {/* Header */}
      <FadeIn>
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-5">
          <div>
            <nav
              aria-label="Breadcrumb"
              className="flex items-center gap-2 text-xs font-bold text-on-surface-variant mb-2"
            >
              <Link
                href={tenantHref("attendance")}
                className="hover:text-primary transition-colors"
              >
                Attendance
              </Link>
              <ChevronRight className="w-3.5 h-3.5" />
              <span className="text-primary">Reports</span>
            </nav>

            <div className="flex items-center gap-3">
              <h1 className="text-3xl sm:text-4xl font-extrabold text-primary tracking-tight">
                Attendance Reports
              </h1>
              {isLoading && (
                <Loader2 className="w-5 h-5 text-primary animate-spin" />
              )}
            </div>
            <p className="text-on-surface-variant mt-1 font-medium">
              Longitudinal attendance rates, absentee alerts, and exportable
              summaries for {tenant.name}.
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
              placeholder="Search student records..."
              className="w-full sm:w-64 bg-surface-container-lowest shadow-ambient h-10"
            />
            <Link
              href={tenantHref("attendance")}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-pill bg-surface-container-lowest hover:bg-surface-container-low text-xs font-bold text-on-surface shadow-ambient transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Daily Roll Call</span>
            </Link>
          </div>
        </div>
      </FadeIn>

      {/* 4-Column Summary Stats Grid (Matches Stitch #10 with vibrant orange card) */}
      <StaggerList className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-6">
        <StaggerItem>
          <div className="bg-surface-container-lowest p-6 rounded-3xl shadow-ambient flex flex-col justify-between group hover:bg-primary transition-colors duration-300 h-full">
            <div className="flex justify-between items-start">
              <span className="w-11 h-11 rounded-2xl bg-primary-fixed text-primary group-hover:bg-primary-container group-hover:text-on-primary-container flex items-center justify-center transition-colors">
                <BarChart3 className="w-5 h-5" />
              </span>
              <span className="text-xs font-bold text-secondary group-hover:text-secondary-fixed transition-colors">
                {report.rateDeltaLabel}
              </span>
            </div>
            <div className="mt-5">
              <p className="text-sm font-medium text-on-surface-variant group-hover:text-on-primary-container">
                Overall Rate
              </p>
              <p className="text-3xl font-extrabold text-on-surface group-hover:text-on-primary mt-1">
                {report.overallRate}%
              </p>
            </div>
          </div>
        </StaggerItem>

        <StaggerItem>
          <div className="bg-surface-container-lowest p-6 rounded-3xl shadow-ambient flex flex-col justify-between h-full">
            <span className="w-11 h-11 rounded-2xl bg-error-container text-error flex items-center justify-center">
              <UserX className="w-5 h-5" />
            </span>
            <div className="mt-5">
              <p className="text-sm font-medium text-on-surface-variant">
                Total Absences
              </p>
              <p className="text-3xl font-extrabold text-on-surface mt-1">
                {report.totalAbsences}
              </p>
              <p className="text-[11px] italic text-on-surface-variant mt-1">
                Records for selected period
              </p>
            </div>
          </div>
        </StaggerItem>

        <StaggerItem>
          <div className="bg-surface-container-lowest p-6 rounded-3xl shadow-ambient flex flex-col justify-between h-full">
            <span className="w-11 h-11 rounded-2xl bg-tertiary-fixed text-on-tertiary-fixed flex items-center justify-center">
              <Clock className="w-5 h-5" />
            </span>
            <div className="mt-5">
              <p className="text-sm font-medium text-on-surface-variant">
                Late Arrivals
              </p>
              <p className="text-3xl font-extrabold text-on-surface mt-1">
                {report.lateArrivals}
              </p>
              <p className="text-[11px] italic text-on-surface-variant mt-1">
                Logged tardy check-ins
              </p>
            </div>
          </div>
        </StaggerItem>

        <StaggerItem>
          <div className="bg-secondary-container text-on-secondary-container p-6 rounded-3xl shadow-floating flex flex-col justify-between h-full">
            <span className="w-11 h-11 rounded-2xl bg-white/25 text-on-secondary-container flex items-center justify-center">
              <TrendingDown className="w-5 h-5" />
            </span>
            <div className="mt-5">
              <p className="text-sm font-bold opacity-85">Most Absent Grade</p>
              <p className="text-3xl font-extrabold mt-1">
                {report.mostAbsentGrade}
              </p>
              <p className="text-[10px] font-extrabold uppercase tracking-widest mt-1 opacity-80">
                Needs Attention
              </p>
            </div>
          </div>
        </StaggerItem>
      </StaggerList>

      {/* Main 12-Col Bento Grid (Left Filter Rail + Right Trend & Table) */}
      <div className="grid grid-cols-12 gap-6 sm:gap-8 items-start">
        {/* Left Filter & Quick Reports Rail (3 cols) */}
        <aside className="col-span-12 lg:col-span-3 space-y-6">
          <div className="bg-surface-container-lowest rounded-3xl p-6 shadow-ambient space-y-5">
            <h2 className="text-xs font-extrabold uppercase tracking-widest text-primary">
              Filter Records
            </h2>

            <div className="space-y-4">
              <div>
                <label className="block text-[10px] font-extrabold uppercase tracking-widest text-on-surface-variant mb-1.5">
                  Class / Grade
                </label>
                <select
                  value={classId}
                  onChange={(e) => setClassId(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-2xl bg-surface-container text-xs font-bold text-on-surface outline-none cursor-pointer"
                >
                  <option value="ALL">All Classes</option>
                  {classes.map((cls) => (
                    <option key={cls.id} value={cls.id}>
                      {cls.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[10px] font-extrabold uppercase tracking-widest text-on-surface-variant mb-1.5">
                  Date Range
                </label>
                <select
                  value={dateRange}
                  onChange={(e) => setDateRange(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-2xl bg-surface-container text-xs font-bold text-on-surface outline-none cursor-pointer"
                >
                  {DATE_RANGES.map((dr) => (
                    <option key={dr} value={dr}>
                      {dr}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[10px] font-extrabold uppercase tracking-widest text-on-surface-variant mb-1.5">
                  Status Tier
                </label>
                <select
                  value={standing}
                  onChange={(e) =>
                    setStanding(e.target.value as "ALL" | AttendanceStanding)
                  }
                  className="w-full px-3.5 py-2.5 rounded-2xl bg-surface-container text-xs font-bold text-on-surface outline-none cursor-pointer"
                >
                  <option value="ALL">All Students</option>
                  <option value="EXCEPTIONAL">Exceptional (97%+)</option>
                  <option value="ON_TRACK">On Track</option>
                  <option value="IMPROVING">Improving</option>
                  <option value="AT_RISK">At Risk (&lt;90%)</option>
                </select>
              </div>
            </div>

            <button
              type="button"
              onClick={() => void fetchReport()}
              className="w-full inline-flex items-center justify-center gap-2 py-3 rounded-pill bg-primary hover:bg-primary-hover text-on-primary text-xs font-bold shadow-md shadow-primary/20 active:scale-95 transition-all"
            >
              <Filter className="w-3.5 h-3.5" />
              <span>Apply Filters</span>
            </button>
          </div>

          {/* Quick Reports Card */}
          <div className="bg-primary-fixed/35 rounded-3xl p-6 space-y-4">
            <h2 className="text-xs font-extrabold uppercase tracking-widest text-primary">
              Quick Reports
            </h2>

            <div className="space-y-2">
              <button
                type="button"
                onClick={() => setGradeReportOpen(true)}
                className="w-full flex items-center gap-3 px-3.5 py-3 rounded-2xl hover:bg-surface-container-lowest/80 text-left text-sm font-bold text-on-surface transition-colors"
              >
                <BarChart2 className="w-4 h-4 text-primary shrink-0" />
                <span>Grade-wise Report</span>
              </button>

              <button
                type="button"
                onClick={handleExportCsv}
                className="w-full flex items-center gap-3 px-3.5 py-3 rounded-2xl hover:bg-surface-container-lowest/80 text-left text-sm font-bold text-on-surface transition-colors"
              >
                <Download className="w-4 h-4 text-primary shrink-0" />
                <span>Export Monthly Summary</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setNotifiedSent(false);
                  setNotifyOpen(true);
                }}
                className="w-full flex items-center gap-3 px-3.5 py-3 rounded-2xl hover:bg-surface-container-lowest/80 text-left text-sm font-bold text-error transition-colors"
              >
                <Mail className="w-4 h-4 text-error shrink-0" />
                <span>Notify Absentees ({atRiskStudents.length})</span>
              </button>
            </div>
          </div>
        </aside>

        {/* Right Main Column (9 cols) */}
        <div className="col-span-12 lg:col-span-9 space-y-7">
          {/* Monthly Attendance Trend Grouped Bar Chart */}
          <section className="bg-surface-container-lowest rounded-3xl p-6 sm:p-8 shadow-ambient space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div>
                <h2 className="text-xl font-extrabold text-on-surface tracking-tight">
                  Monthly Attendance Trend
                </h2>
                <p className="text-sm text-on-surface-variant mt-0.5">
                  Percentage of student body present ({dateRange})
                </p>
              </div>

              <div className="flex items-center gap-4 text-xs font-bold">
                <span className="inline-flex items-center gap-1.5 text-on-surface">
                  <span className="w-2.5 h-2.5 rounded-full bg-primary" />
                  This Year
                </span>
                <span className="inline-flex items-center gap-1.5 text-on-surface-variant">
                  <span className="w-2.5 h-2.5 rounded-full bg-surface-container-highest" />
                  Last Year
                </span>
              </div>
            </div>

            <div className="h-56 flex items-end justify-between gap-4 sm:gap-6 pt-6 pb-2 border-b border-surface-container-highest">
              {report.monthlyComparison.map((pt, idx) => {
                const isHovered = hoveredMonth === idx;
                return (
                  <div
                    key={pt.month}
                    onMouseEnter={() => setHoveredMonth(idx)}
                    onMouseLeave={() => setHoveredMonth(null)}
                    className="relative flex-1 h-full flex flex-col items-center justify-end gap-2 cursor-pointer"
                  >
                    {/* Hover Tooltip */}
                    <div
                      className={cn(
                        "pointer-events-none absolute -top-2 z-10 px-2.5 py-1 rounded-lg bg-inverse-surface text-inverse-on-surface text-[11px] font-bold shadow-md whitespace-nowrap transition-all duration-fast",
                        isHovered
                          ? "opacity-100 -translate-y-1"
                          : "opacity-0 translate-y-1"
                      )}
                    >
                      {pt.month}: {pt.thisYear}% vs {pt.lastYear}%
                    </div>

                    {/* Paired Bars */}
                    <div className="w-full flex-1 flex items-end justify-center gap-1.5 sm:gap-2">
                      <motion.div
                        initial={{ height: 0 }}
                        animate={{ height: `${pt.lastYear}%` }}
                        transition={{
                          duration: 0.45,
                          delay: idx * 0.04,
                          ease: CURATOR_EASE,
                        }}
                        className="w-3.5 sm:w-5 rounded-t-lg bg-surface-container-highest"
                      />
                      <motion.div
                        initial={{ height: 0 }}
                        animate={{ height: `${pt.thisYear}%` }}
                        transition={{
                          duration: 0.5,
                          delay: idx * 0.04 + 0.05,
                          ease: CURATOR_EASE,
                        }}
                        className={cn(
                          "w-3.5 sm:w-5 rounded-t-lg transition-colors",
                          isHovered ? "bg-primary-hover" : "bg-primary"
                        )}
                      />
                    </div>

                    <span
                      className={cn(
                        "text-[11px] font-bold uppercase",
                        isHovered ? "text-primary" : "text-on-surface-variant"
                      )}
                    >
                      {pt.month}
                    </span>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Student Breakdown Table */}
          <section className="bg-surface-container-lowest rounded-3xl shadow-ambient overflow-hidden">
            <div className="px-6 py-5 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <h2 className="text-xs font-extrabold uppercase tracking-widest text-on-surface">
                  Student Breakdown
                </h2>
                <span className="px-3 py-1 rounded-pill bg-surface-container-low text-xs font-bold text-on-surface-variant">
                  Showing {report.studentBreakdown.length} students
                </span>
              </div>

              <button
                type="button"
                onClick={handleExportCsv}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-pill bg-surface-container-low hover:bg-primary hover:text-on-primary text-xs font-bold text-on-surface-variant transition-colors"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Export CSV</span>
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-surface-container-low">
                    <th className="py-3.5 px-6 text-[10px] font-extrabold uppercase tracking-widest text-on-surface-variant">
                      Student Name
                    </th>
                    <th className="py-3.5 px-4 text-[10px] font-extrabold uppercase tracking-widest text-on-surface-variant">
                      Grade
                    </th>
                    <th className="py-3.5 px-4 text-center text-[10px] font-extrabold uppercase tracking-widest text-on-surface-variant">
                      Total Days
                    </th>
                    <th className="py-3.5 px-4 text-center text-[10px] font-extrabold uppercase tracking-widest text-on-surface-variant">
                      Present
                    </th>
                    <th className="py-3.5 px-4 text-center text-[10px] font-extrabold uppercase tracking-widest text-on-surface-variant">
                      Absent
                    </th>
                    <th className="py-3.5 px-4 text-[10px] font-extrabold uppercase tracking-widest text-on-surface-variant">
                      Status
                    </th>
                    <th className="py-3.5 px-6 text-right text-[10px] font-extrabold uppercase tracking-widest text-on-surface-variant">
                      Action
                    </th>
                  </tr>
                </thead>
                <tbody
                  className={cn(
                    "divide-y divide-surface-container-low",
                    isLoading && "opacity-60"
                  )}
                >
                  {report.studentBreakdown.length === 0 ? (
                    <tr>
                      <td
                        colSpan={7}
                        className="py-10 px-6 text-center text-sm text-on-surface-variant"
                      >
                        No attendance records match the current filters.
                      </td>
                    </tr>
                  ) : (
                    report.studentBreakdown.map((row) => {
                      const badge = STANDING_BADGE[row.standing];
                      return (
                        <tr
                          key={row.studentId}
                          className="hover:bg-surface-container-low/55 transition-colors"
                        >
                          <td className="py-4 px-6">
                            <Link
                              href={tenantHref(`students/${row.studentId}`)}
                              className="flex items-center gap-3 group"
                            >
                              <StudentAvatar name={row.studentName} size="sm" />
                              <div>
                                <p className="text-sm font-bold text-on-surface group-hover:text-primary transition-colors">
                                  {row.studentName}
                                </p>
                                <p className="text-[11px] font-mono text-on-surface-variant">
                                  {row.admissionNumber}
                                </p>
                              </div>
                            </Link>
                          </td>

                          <td className="py-4 px-4 text-xs font-bold text-on-surface-variant whitespace-nowrap">
                            {row.gradeLevel}
                          </td>

                          <td className="py-4 px-4 text-center text-sm font-semibold text-on-surface">
                            {row.totalDays}
                          </td>

                          <td className="py-4 px-4 text-center text-sm font-bold text-on-surface">
                            {row.presentDays}
                          </td>

                          <td className="py-4 px-4 text-center text-sm font-extrabold text-error">
                            {row.absentDays}
                          </td>

                          <td className="py-4 px-4">
                            <span
                              className={cn(
                                "inline-flex px-3 py-1 rounded-pill text-[10px] font-extrabold uppercase tracking-wider whitespace-nowrap",
                                badge.classes
                              )}
                            >
                              {badge.label}
                            </span>
                          </td>

                          <td className="py-4 px-6 text-right">
                            <Link
                              href={tenantHref(`students/${row.studentId}`)}
                              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-pill bg-surface-container-low hover:bg-primary hover:text-on-primary text-xs font-bold text-on-surface-variant transition-colors"
                            >
                              <span>Profile</span>
                              <ChevronRight className="w-3.5 h-3.5" />
                            </Link>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      </div>

      {/* Grade-wise Breakdown SlideOver */}
      <SlideOver
        open={gradeReportOpen}
        onClose={() => setGradeReportOpen(false)}
        title="Grade-wise Attendance Summary"
        description={`${tenant.shortName} • ${dateRange}`}
      >
        <div className="space-y-4">
          {gradeSummary.map((item) => (
            <div
              key={item.grade}
              className="p-4 rounded-2xl bg-surface-container-low space-y-2.5"
            >
              <div className="flex items-center justify-between">
                <p className="text-sm font-bold text-on-surface">
                  {item.grade} ({item.count} scholars)
                </p>
                <span className="text-sm font-extrabold text-primary">
                  {item.avgRate}%
                </span>
              </div>
              <div className="w-full h-2 rounded-full bg-surface-container-highest overflow-hidden">
                <div
                  style={{ width: `${item.avgRate}%` }}
                  className="h-full rounded-full bg-primary"
                />
              </div>
              <p className="text-xs text-on-surface-variant">
                Total logged absences: <strong>{item.absences}</strong>
              </p>
            </div>
          ))}
        </div>
      </SlideOver>

      {/* Notify Absentees SlideOver */}
      <SlideOver
        open={notifyOpen}
        onClose={() => setNotifyOpen(false)}
        title="Notify Absentee Guardians"
        description={`Send attendance alerts to ${atRiskStudents.length} guardian(s)`}
      >
        {notifiedSent ? (
          <div className="py-12 text-center space-y-3">
            <CheckCircle2 className="w-12 h-12 mx-auto text-success" />
            <p className="text-base font-bold text-on-surface">
              Guardian Alerts Dispatched
            </p>
            <p className="text-xs text-on-surface-variant">
              Attendance summaries queued for {atRiskStudents.length} parent
              contacts.
            </p>
          </div>
        ) : (
          <div className="space-y-5">
            <div className="space-y-2.5">
              {atRiskStudents.length === 0 ? (
                <p className="text-sm text-on-surface-variant">
                  No at-risk absentee scholars in the current filter.
                </p>
              ) : (
                atRiskStudents.map((s) => (
                  <div
                    key={s.studentId}
                    className="p-3.5 rounded-2xl bg-surface-container-low flex items-center justify-between gap-3"
                  >
                    <div>
                      <p className="text-sm font-bold text-on-surface">
                        {s.studentName}
                      </p>
                      <p className="text-xs text-on-surface-variant">
                        Guardian: {s.guardianName} ({s.guardianEmail})
                      </p>
                    </div>
                    <span className="px-2.5 py-1 rounded-pill bg-error-container text-on-error-container text-xs font-bold shrink-0">
                      {s.absentDays} absent
                    </span>
                  </div>
                ))
              )}
            </div>

            {atRiskStudents.length > 0 && (
              <button
                type="button"
                onClick={() => setNotifiedSent(true)}
                className="w-full inline-flex items-center justify-center gap-2 py-3 rounded-pill bg-primary hover:bg-primary-hover text-on-primary text-sm font-bold shadow-md"
              >
                <Send className="w-4 h-4" />
                <span>Send Notifications Now</span>
              </button>
            )}
          </div>
        )}
      </SlideOver>
    </PageTransition>
  );
}
