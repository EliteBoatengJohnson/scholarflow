"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  ArrowLeft,
  Award,
  CalendarPlus,
  CheckCircle2,
  ChevronRight,
  Download,
  GraduationCap,
  Info,
  Loader2,
  Star,
  TrendingUp,
  Users,
} from "lucide-react";
import { useTenant } from "@/contexts/TenantProvider";
import {
  FadeIn,
  PageTransition,
  SlideOver,
  StaggerItem,
  StaggerList,
} from "@/components/motion";
import { CURATOR_EASE } from "@/components/motion/presets";
import { api, type FacultyPerformanceReport, type Teacher } from "@/lib/api";
import { cn } from "@/lib/utils";
import { PerformanceTierBadge } from "./TeacherStatusBadge";
import { TeacherQuickViewDrawer } from "./TeacherQuickViewDrawer";

export interface FacultyPerformanceViewProps {
  initialReport: FacultyPerformanceReport;
  departments: string[];
}

const TERMS = [
  "Term 2 — Spring 2026",
  "Term 1 — Autumn 2026",
  "Full Academic Year 2026",
];

const DONUT_RADIUS = 72;
const DONUT_CIRCUMFERENCE = 2 * Math.PI * DONUT_RADIUS;

function getInitials(firstName: string, lastName: string): string {
  return `${firstName[0] ?? ""}${lastName[0] ?? ""}`.toUpperCase();
}

export function FacultyPerformanceView({
  initialReport,
  departments,
}: FacultyPerformanceViewProps) {
  const { tenant, tenantHref } = useTenant();

  const [report, setReport] = useState<FacultyPerformanceReport>(initialReport);
  const [term, setTerm] = useState<string>(initialReport.term);
  const [department, setDepartment] = useState<string>(
    initialReport.department
  );
  const [isLoading, setIsLoading] = useState(false);

  const [hoveredFeedback, setHoveredFeedback] = useState<
    "positive" | "neutral" | "critical" | null
  >(null);
  const [hoveredDot, setHoveredDot] = useState<Teacher | null>(null);
  const [selectedTeacher, setSelectedTeacher] = useState<Teacher | null>(null);

  // Action drawers
  const [reviewOpen, setReviewOpen] = useState(false);
  const [reviewSaved, setReviewSaved] = useState(false);
  const [trainingOpen, setTrainingOpen] = useState(false);
  const [trainingSaved, setTrainingSaved] = useState(false);

  const isFirstMount = useRef(true);

  const loadReport = useCallback(async () => {
    setIsLoading(true);
    try {
      const next = await api.teachers.getPerformanceReport(tenant.id, {
        term,
        department,
      });
      setReport(next);
    } finally {
      setIsLoading(false);
    }
  }, [tenant.id, term, department]);

  useEffect(() => {
    if (isFirstMount.current) {
      isFirstMount.current = false;
      return;
    }
    void loadReport();
  }, [loadReport]);

  const handleDownloadCsv = () => {
    const headers = [
      "Faculty Member",
      "Role",
      "Department",
      "Feedback Rating",
      "Student Pass Rate %",
      "PD Completion %",
      "Tier",
    ];
    const rows = report.rankings.map((t) => [
      t.fullName,
      t.roleTitle,
      t.department,
      t.rating.toFixed(1),
      `${t.passRate}%`,
      `${t.pdCompletion}%`,
      t.performanceTier,
    ]);
    const csv = [headers, ...rows]
      .map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(","))
      .join("\n");

    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${tenant.slug}-faculty-performance.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  // Feedback Donut calculations
  const posLen =
    (report.feedbackBreakdown.positive / 100) * DONUT_CIRCUMFERENCE;
  const neuLen =
    (report.feedbackBreakdown.neutral / 100) * DONUT_CIRCUMFERENCE;
  const critLen =
    (report.feedbackBreakdown.critical / 100) * DONUT_CIRCUMFERENCE;

  const centerFeedbackValue =
    hoveredFeedback === "neutral"
      ? `${report.feedbackBreakdown.neutral}%`
      : hoveredFeedback === "critical"
        ? `${report.feedbackBreakdown.critical}%`
        : `${report.feedbackBreakdown.positive}%`;

  const centerFeedbackLabel =
    hoveredFeedback === "neutral"
      ? "Neutral"
      : hoveredFeedback === "critical"
        ? "Critical"
        : "Positive";

  return (
    <PageTransition className="space-y-8 max-w-[1440px] mx-auto">
      {/* Header & Interactive Term/Department Filters */}
      <FadeIn>
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div>
            <nav
              aria-label="Breadcrumb"
              className="flex items-center gap-2 text-xs font-bold text-on-surface-variant mb-2"
            >
              <Link
                href={tenantHref("teachers")}
                className="hover:text-primary transition-colors"
              >
                Faculty
              </Link>
              <ChevronRight className="w-3.5 h-3.5" />
              <span className="text-primary">Performance Report</span>
            </nav>

            <div className="flex items-center gap-3">
              <h1 className="text-3xl sm:text-4xl font-extrabold text-on-surface tracking-tight">
                Faculty Performance
              </h1>
              {isLoading && (
                <Loader2 className="w-5 h-5 text-primary animate-spin" />
              )}
            </div>
            <p className="text-on-surface-variant mt-1 font-medium">
              Instructional impact, student feedback, and professional
              development across {tenant.name}.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <select
              aria-label="Filter by academic term"
              value={term}
              onChange={(e) => setTerm(e.target.value)}
              className="px-4 py-2.5 rounded-pill bg-surface-container-lowest shadow-ambient text-xs font-bold text-on-surface outline-none focus:ring-2 focus:ring-primary/25 cursor-pointer"
            >
              {TERMS.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by department"
              value={department}
              onChange={(e) => setDepartment(e.target.value)}
              className="px-4 py-2.5 rounded-pill bg-surface-container-lowest shadow-ambient text-xs font-bold text-on-primary-fixed outline-none focus:ring-2 focus:ring-primary/25 cursor-pointer"
            >
              <option value="ALL">All Departments</option>
              {departments.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>

            <Link
              href={tenantHref("teachers")}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-pill bg-surface-container-low hover:bg-surface-container text-xs font-bold text-on-surface-variant transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Directory</span>
            </Link>
          </div>
        </div>
      </FadeIn>

      {/* 4-Column KPI Summary Grid (Matches Stitch #8 interactive hover cards) */}
      <StaggerList className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-6">
        <StaggerItem>
          <div className="bg-surface-container-lowest p-6 rounded-3xl shadow-ambient flex flex-col justify-between group hover:bg-primary transition-colors duration-300 h-full">
            <div className="flex justify-between items-start mb-5">
              <div className="w-11 h-11 rounded-2xl bg-primary-fixed group-hover:bg-primary-container flex items-center justify-center transition-colors">
                <Users className="w-5 h-5 text-primary group-hover:text-white transition-colors" />
              </div>
              <span className="text-xs font-bold text-secondary group-hover:text-secondary-fixed transition-colors">
                {report.facultyDeltaLabel}
              </span>
            </div>
            <div>
              <p className="text-sm font-medium text-on-surface-variant group-hover:text-primary-fixed transition-colors">
                Evaluated Faculty
              </p>
              <p className="text-3xl font-extrabold text-on-surface group-hover:text-white mt-1 transition-colors">
                {report.totalFaculty}
              </p>
            </div>
          </div>
        </StaggerItem>

        <StaggerItem>
          <div className="bg-surface-container-lowest p-6 rounded-3xl shadow-ambient flex flex-col justify-between group hover:bg-primary transition-colors duration-300 h-full">
            <div className="flex justify-between items-start mb-5">
              <div className="w-11 h-11 rounded-2xl bg-tertiary-fixed group-hover:bg-tertiary-container flex items-center justify-center transition-colors">
                <Star className="w-5 h-5 text-tertiary group-hover:text-white transition-colors" />
              </div>
              <div className="flex items-end gap-1 h-5">
                <span className="w-1 h-3 bg-secondary group-hover:bg-secondary-fixed rounded-full" />
                <span className="w-1 h-5 bg-secondary group-hover:bg-secondary-fixed rounded-full" />
                <span className="w-1 h-4 bg-secondary group-hover:bg-secondary-fixed rounded-full" />
              </div>
            </div>
            <div>
              <p className="text-sm font-medium text-on-surface-variant group-hover:text-primary-fixed transition-colors">
                Avg Feedback
              </p>
              <p className="text-3xl font-extrabold text-on-surface group-hover:text-white mt-1 transition-colors">
                {report.avgFeedback.toFixed(1)}
                <span className="text-lg font-medium opacity-60">/5.0</span>
              </p>
            </div>
          </div>
        </StaggerItem>

        <StaggerItem>
          <div className="bg-surface-container-lowest p-6 rounded-3xl shadow-ambient flex flex-col justify-between group hover:bg-primary transition-colors duration-300 h-full">
            <div className="flex justify-between items-start mb-5">
              <div className="w-11 h-11 rounded-2xl bg-secondary-fixed group-hover:bg-secondary-container flex items-center justify-center transition-colors">
                <TrendingUp className="w-5 h-5 text-secondary group-hover:text-white transition-colors" />
              </div>
              <Info className="w-4 h-4 text-outline group-hover:text-primary-fixed transition-colors" />
            </div>
            <div>
              <p className="text-sm font-medium text-on-surface-variant group-hover:text-primary-fixed transition-colors">
                Success Rate
              </p>
              <p className="text-3xl font-extrabold text-on-surface group-hover:text-white mt-1 transition-colors">
                {report.successRate}%
              </p>
            </div>
          </div>
        </StaggerItem>

        <StaggerItem>
          <div className="bg-surface-container-lowest p-6 rounded-3xl shadow-ambient flex flex-col justify-between group hover:bg-primary transition-colors duration-300 h-full">
            <div className="flex justify-between items-start mb-5">
              <div className="w-11 h-11 rounded-2xl bg-primary-fixed group-hover:bg-primary-container flex items-center justify-center transition-colors">
                <Award className="w-5 h-5 text-primary group-hover:text-white transition-colors" />
              </div>
              <span className="text-xs font-bold text-on-surface-variant group-hover:text-primary-fixed transition-colors">
                Target: {report.pdTarget}%
              </span>
            </div>
            <div>
              <p className="text-sm font-medium text-on-surface-variant group-hover:text-primary-fixed transition-colors">
                PD Completion
              </p>
              <p className="text-3xl font-extrabold text-on-surface group-hover:text-white mt-1 transition-colors">
                {report.pdCompletion}%
              </p>
            </div>
          </div>
        </StaggerItem>
      </StaggerList>

      {/* Row 1 Bento: Rankings Table (8 cols) + Student Feedback Donut (4 cols) */}
      <div className="grid grid-cols-12 gap-6 sm:gap-8">
        <section className="col-span-12 lg:col-span-8 space-y-4">
          <div className="flex items-center justify-between px-1">
            <h2 className="text-xl font-extrabold text-on-surface tracking-tight">
              Faculty Performance Ranking
            </h2>
            <button
              type="button"
              onClick={() => setDepartment("ALL")}
              className="text-xs font-bold text-primary hover:underline"
            >
              View All
            </button>
          </div>

          <div className="bg-surface-container-lowest rounded-3xl shadow-ambient overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-surface-container-low">
                    <th className="py-4 px-6 text-[10px] font-extrabold uppercase tracking-widest text-on-surface-variant">
                      Faculty Member
                    </th>
                    <th className="py-4 px-5 text-[10px] font-extrabold uppercase tracking-widest text-on-surface-variant">
                      Department
                    </th>
                    <th className="py-4 px-5 text-[10px] font-extrabold uppercase tracking-widest text-on-surface-variant">
                      Rating
                    </th>
                    <th className="py-4 px-5 text-[10px] font-extrabold uppercase tracking-widest text-on-surface-variant">
                      Pass Rate
                    </th>
                    <th className="py-4 px-6 text-right text-[10px] font-extrabold uppercase tracking-widest text-on-surface-variant">
                      Status
                    </th>
                  </tr>
                </thead>
                <tbody
                  className={cn(
                    "divide-y divide-surface-container-low",
                    isLoading && "opacity-60"
                  )}
                >
                  {report.rankings.length === 0 ? (
                    <tr>
                      <td
                        colSpan={5}
                        className="py-10 px-6 text-center text-sm text-on-surface-variant"
                      >
                        No faculty records in this department.
                      </td>
                    </tr>
                  ) : (
                    report.rankings.map((teacher) => (
                      <tr
                        key={teacher.id}
                        onClick={() => setSelectedTeacher(teacher)}
                        className="group hover:bg-surface-container-low/65 transition-colors cursor-pointer"
                      >
                        <td className="py-4 px-6">
                          <div className="flex items-center gap-3">
                            <div
                              className={cn(
                                "w-9 h-9 rounded-full flex items-center justify-center text-xs font-extrabold shrink-0",
                                teacher.performanceTier === "ACTION_NEEDED"
                                  ? "bg-error-container text-on-error-container"
                                  : teacher.performanceTier === "STABLE"
                                    ? "bg-secondary-fixed text-on-secondary-fixed"
                                    : "bg-primary-fixed text-on-primary-fixed"
                              )}
                            >
                              {getInitials(teacher.firstName, teacher.lastName)}
                            </div>
                            <div className="min-w-0">
                              <p className="text-sm font-bold text-on-surface group-hover:text-primary transition-colors truncate">
                                {teacher.fullName}
                              </p>
                              <p className="text-xs text-on-surface-variant truncate">
                                {teacher.roleTitle}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="py-4 px-5 text-sm font-medium text-on-surface-variant">
                          {teacher.department}
                        </td>
                        <td className="py-4 px-5 text-sm font-extrabold text-on-surface">
                          {teacher.rating.toFixed(1)}
                        </td>
                        <td className="py-4 px-5 text-sm font-extrabold text-on-surface">
                          {teacher.passRate}%
                        </td>
                        <td className="py-4 px-6 text-right">
                          <PerformanceTierBadge tier={teacher.performanceTier} />
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </section>

        {/* Student Feedback Donut (4 cols) */}
        <section className="col-span-12 lg:col-span-4 space-y-4">
          <h2 className="text-xl font-extrabold text-on-surface tracking-tight px-1">
            Student Feedback
          </h2>

          <div className="bg-surface-container-lowest rounded-3xl p-6 sm:p-8 shadow-ambient flex flex-col justify-between gap-6">
            <div className="relative flex items-center justify-center py-2">
              <svg
                className="w-44 h-44 -rotate-90"
                viewBox="0 0 180 180"
                aria-label="Student feedback sentiment distribution"
              >
                <circle
                  cx="90"
                  cy="90"
                  r={DONUT_RADIUS}
                  fill="transparent"
                  stroke="rgb(var(--color-surface-container-rgb))"
                  strokeWidth="16"
                />
                {/* Positive Arc */}
                <motion.circle
                  cx="90"
                  cy="90"
                  r={DONUT_RADIUS}
                  fill="transparent"
                  stroke="rgb(var(--color-primary-rgb))"
                  strokeWidth={hoveredFeedback === "positive" ? 19 : 16}
                  strokeLinecap="round"
                  strokeDasharray={`${posLen} ${DONUT_CIRCUMFERENCE}`}
                  initial={{ strokeDashoffset: DONUT_CIRCUMFERENCE }}
                  animate={{ strokeDashoffset: 0 }}
                  transition={{ duration: 0.65, ease: CURATOR_EASE }}
                />
                {/* Neutral Arc */}
                <motion.circle
                  cx="90"
                  cy="90"
                  r={DONUT_RADIUS}
                  fill="transparent"
                  stroke="rgb(var(--color-secondary-rgb))"
                  strokeWidth={hoveredFeedback === "neutral" ? 19 : 16}
                  strokeLinecap="round"
                  strokeDasharray={`${neuLen} ${DONUT_CIRCUMFERENCE}`}
                  initial={{ strokeDashoffset: DONUT_CIRCUMFERENCE }}
                  animate={{ strokeDashoffset: -posLen - 6 }}
                  transition={{ duration: 0.7, delay: 0.08, ease: CURATOR_EASE }}
                />
                {/* Critical Arc */}
                <motion.circle
                  cx="90"
                  cy="90"
                  r={DONUT_RADIUS}
                  fill="transparent"
                  stroke="rgb(var(--color-error-rgb))"
                  strokeWidth={hoveredFeedback === "critical" ? 19 : 16}
                  strokeLinecap="round"
                  strokeDasharray={`${Math.max(4, critLen - 12)} ${DONUT_CIRCUMFERENCE}`}
                  initial={{ strokeDashoffset: DONUT_CIRCUMFERENCE }}
                  animate={{ strokeDashoffset: -(posLen + neuLen) - 12 }}
                  transition={{ duration: 0.75, delay: 0.14, ease: CURATOR_EASE }}
                />
              </svg>

              <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                <span className="text-3xl font-extrabold text-on-surface">
                  {centerFeedbackValue}
                </span>
                <span className="text-[10px] font-bold uppercase tracking-widest text-on-surface-variant">
                  {centerFeedbackLabel}
                </span>
              </div>
            </div>

            <div className="space-y-2">
              {(
                [
                  {
                    key: "positive",
                    label: "Positive Feedback",
                    val: report.feedbackBreakdown.positive,
                    dot: "bg-primary",
                  },
                  {
                    key: "neutral",
                    label: "Neutral / Mixed",
                    val: report.feedbackBreakdown.neutral,
                    dot: "bg-secondary",
                  },
                  {
                    key: "critical",
                    label: "Critical / Negative",
                    val: report.feedbackBreakdown.critical,
                    dot: "bg-error",
                  },
                ] as const
              ).map((item) => (
                <div
                  key={item.key}
                  onMouseEnter={() => setHoveredFeedback(item.key)}
                  onMouseLeave={() => setHoveredFeedback(null)}
                  className={cn(
                    "flex items-center justify-between px-3 py-2 rounded-xl transition-colors cursor-default",
                    hoveredFeedback === item.key && "bg-surface-container-low"
                  )}
                >
                  <div className="flex items-center gap-2.5">
                    <span className={cn("w-2.5 h-2.5 rounded-full", item.dot)} />
                    <span className="text-sm font-medium text-on-surface-variant">
                      {item.label}
                    </span>
                  </div>
                  <span className="text-sm font-extrabold text-on-surface">
                    {item.val}%
                  </span>
                </div>
              ))}
            </div>
          </div>
        </section>
      </div>

      {/* Row 2 Bento: Professional Development Progress (6 cols) + Performance Correlation (6 cols) */}
      <div className="grid grid-cols-12 gap-6 sm:gap-8">
        {/* Professional Development Progress */}
        <section className="col-span-12 lg:col-span-6 space-y-4">
          <h2 className="text-xl font-extrabold text-on-surface tracking-tight px-1">
            Professional Development Progress
          </h2>

          <div className="bg-surface-container-lowest rounded-3xl p-6 sm:p-7 shadow-ambient space-y-4">
            {report.pdModules.map((mod) => (
              <div
                key={mod.id}
                className="p-4 sm:p-5 rounded-2xl bg-surface-container-low/75 space-y-3"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-sm font-bold text-on-surface">
                      {mod.title}
                    </p>
                    <p className="text-xs text-on-surface-variant mt-0.5">
                      {mod.subtitle}
                    </p>
                  </div>
                  <span
                    className={cn(
                      "text-sm font-extrabold shrink-0",
                      mod.tone === "secondary"
                        ? "text-secondary"
                        : mod.tone === "tertiary"
                          ? "text-tertiary"
                          : "text-primary"
                    )}
                  >
                    {mod.completionRate}%
                  </span>
                </div>

                <div className="w-full h-2 rounded-full bg-surface-container-highest overflow-hidden">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${mod.completionRate}%` }}
                    transition={{ duration: 0.6, ease: CURATOR_EASE }}
                    className={cn(
                      "h-full rounded-full",
                      mod.tone === "secondary"
                        ? "bg-secondary"
                        : mod.tone === "tertiary"
                          ? "bg-tertiary"
                          : "bg-primary"
                    )}
                  />
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Performance Correlation Scatter Plot */}
        <section className="col-span-12 lg:col-span-6 space-y-4">
          <div className="flex items-center justify-between px-1">
            <h2 className="text-xl font-extrabold text-on-surface tracking-tight">
              Performance Correlation
            </h2>
            {hoveredDot && (
              <span className="text-xs font-bold text-primary">
                {hoveredDot.fullName}: {hoveredDot.rating.toFixed(1)}★ /{" "}
                {hoveredDot.passRate}% pass
              </span>
            )}
          </div>

          <div className="bg-surface-container-lowest rounded-3xl p-6 sm:p-7 shadow-ambient flex flex-col justify-between h-[calc(100%-2.75rem)] min-h-[296px]">
            <svg
              viewBox="0 0 420 220"
              className="w-full h-56 overflow-visible"
              role="img"
              aria-label="Scatter plot correlating student pass rates with teacher feedback ratings"
            >
              {/* Subtle Horizontal Grid Lines */}
              {[3.0, 3.5, 4.0, 4.5, 5.0].map((val) => {
                const y = 185 - ((val - 3.0) / 2.0) * 155;
                return (
                  <g key={val}>
                    <line
                      x1="44"
                      y1={y}
                      x2="400"
                      y2={y}
                      stroke="rgb(var(--color-surface-container-rgb))"
                      strokeWidth="1"
                    />
                    <text
                      x="34"
                      y={y + 4}
                      textAnchor="end"
                      className="fill-on-surface-variant text-[10px] font-bold"
                    >
                      {val.toFixed(1)}
                    </text>
                  </g>
                );
              })}

              {/* X-Axis Labels (Pass Rate 50% - 100%) */}
              {[50, 65, 80, 95].map((pct) => {
                const x = 48 + ((pct - 50) / 50) * 345;
                return (
                  <text
                    key={pct}
                    x={x}
                    y="206"
                    textAnchor="middle"
                    className="fill-on-surface-variant text-[10px] font-bold"
                  >
                    {pct}%
                  </text>
                );
              })}

              {/* Scatter Points */}
              {report.rankings.map((t, idx) => {
                const clampedPass = Math.min(100, Math.max(50, t.passRate));
                const clampedRating = Math.min(5.0, Math.max(3.0, t.rating));
                const cx = 48 + ((clampedPass - 50) / 50) * 345;
                const cy = 185 - ((clampedRating - 3.0) / 2.0) * 155;
                const fill =
                  t.performanceTier === "ACTION_NEEDED"
                    ? "rgb(var(--color-error-rgb))"
                    : t.performanceTier === "STABLE"
                      ? "rgb(var(--color-secondary-rgb))"
                      : "rgb(var(--color-primary-rgb))";

                const isHovered = hoveredDot?.id === t.id;

                return (
                  <motion.g
                    key={t.id}
                    initial={{ opacity: 0, scale: 0 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{
                      duration: 0.35,
                      delay: idx * 0.04,
                      ease: CURATOR_EASE,
                    }}
                    onMouseEnter={() => setHoveredDot(t)}
                    onMouseLeave={() => setHoveredDot(null)}
                    onClick={() => setSelectedTeacher(t)}
                    className="cursor-pointer"
                  >
                    {isHovered && (
                      <circle cx={cx} cy={cy} r="13" fill={fill} opacity="0.18" />
                    )}
                    <circle
                      cx={cx}
                      cy={cy}
                      r={isHovered ? 8 : 6}
                      fill={fill}
                      stroke="#ffffff"
                      strokeWidth="2"
                    />
                  </motion.g>
                );
              })}
            </svg>

            <div className="flex items-center justify-between text-[10px] font-extrabold uppercase tracking-widest text-on-surface-variant pt-2">
              <span>Student Pass Rate →</span>
              <span>Y-Axis: Teacher Rating (3.0 – 5.0)</span>
            </div>
          </div>
        </section>
      </div>

      {/* Bottom Signature CTA Banner (Matches Stitch #8) */}
      <section className="bg-primary-gradient text-on-primary rounded-3xl p-8 sm:p-10 shadow-floating flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="space-y-2 max-w-xl">
          <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            Drive Faculty Excellence
          </h2>
          <p className="text-sm sm:text-base text-on-primary-container leading-relaxed">
            Generate comprehensive analytics reports, schedule 1-on-1 faculty
            reviews, or propose targeted professional development tracks directly
            from this dashboard.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={handleDownloadCsv}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-pill bg-surface-container-lowest text-primary font-bold text-sm hover:bg-surface-container-low active:scale-95 transition-all shadow-md"
          >
            <Download className="w-4 h-4" />
            <span>Download Full Faculty Report</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setReviewSaved(false);
              setReviewOpen(true);
            }}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-pill bg-secondary-container text-on-secondary-container font-bold text-sm hover:brightness-105 active:scale-95 transition-all shadow-md"
          >
            <CalendarPlus className="w-4 h-4" />
            <span>Schedule Staff Review</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setTrainingSaved(false);
              setTrainingOpen(true);
            }}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-pill bg-white/15 hover:bg-white/25 text-white font-bold text-sm active:scale-95 transition-all"
          >
            <GraduationCap className="w-4 h-4" />
            <span>Propose Training Program</span>
          </button>
        </div>
      </section>

      {/* Teacher Quick-View Drawer */}
      <TeacherQuickViewDrawer
        teacher={selectedTeacher}
        onClose={() => setSelectedTeacher(null)}
        showPerformanceLink={false}
      />

      {/* Schedule Staff Review Drawer */}
      <SlideOver
        open={reviewOpen}
        onClose={() => setReviewOpen(false)}
        title="Schedule Staff Review"
        description={`Book a faculty evaluation session at ${tenant.shortName}`}
      >
        {reviewSaved ? (
          <div className="py-12 text-center space-y-3">
            <CheckCircle2 className="w-12 h-12 mx-auto text-success" />
            <p className="text-base font-bold text-on-surface">
              Review Session Scheduled
            </p>
            <p className="text-xs text-on-surface-variant">
              Calendar invite queued for the selected faculty member.
            </p>
          </div>
        ) : (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              setReviewSaved(true);
            }}
            className="space-y-4"
          >
            <div>
              <label className="block text-xs font-bold text-on-surface-variant mb-1.5">
                Faculty Member
              </label>
              <select className="w-full px-3.5 py-2.5 rounded-xl bg-surface-container text-sm font-bold text-on-surface outline-none">
                {report.rankings.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.fullName} ({t.department})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-on-surface-variant mb-1.5">
                Review Date
              </label>
              <input
                type="date"
                required
                defaultValue="2027-01-15"
                className="w-full px-3.5 py-2.5 rounded-xl bg-surface-container text-sm font-medium text-on-surface outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-on-surface-variant mb-1.5">
                Focus Areas
              </label>
              <textarea
                rows={4}
                placeholder="Curriculum goals, student feedback review, PD targets..."
                className="w-full px-3.5 py-2.5 rounded-xl bg-surface-container text-sm font-medium text-on-surface outline-none resize-none"
              />
            </div>
            <div className="pt-2 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setReviewOpen(false)}
                className="px-4 py-2.5 rounded-pill bg-surface-container-high text-on-surface-variant text-sm font-bold"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-6 py-2.5 rounded-pill bg-primary hover:bg-primary-hover text-on-primary text-sm font-bold"
              >
                Confirm Schedule
              </button>
            </div>
          </form>
        )}
      </SlideOver>

      {/* Propose Training Program Drawer */}
      <SlideOver
        open={trainingOpen}
        onClose={() => setTrainingOpen(false)}
        title="Propose Training Program"
        description="Launch a new professional development workshop"
      >
        {trainingSaved ? (
          <div className="py-12 text-center space-y-3">
            <CheckCircle2 className="w-12 h-12 mx-auto text-success" />
            <p className="text-base font-bold text-on-surface">
              Training Proposal Submitted
            </p>
            <p className="text-xs text-on-surface-variant">
              Added to {tenant.shortName}&apos;s Term 2 PD curriculum queue.
            </p>
          </div>
        ) : (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              setTrainingSaved(true);
            }}
            className="space-y-4"
          >
            <div>
              <label className="block text-xs font-bold text-on-surface-variant mb-1.5">
                Workshop Title *
              </label>
              <input
                required
                placeholder="e.g., AI-Assisted Lab Instruction"
                className="w-full px-3.5 py-2.5 rounded-xl bg-surface-container text-sm font-medium text-on-surface outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-on-surface-variant mb-1.5">
                Target Department
              </label>
              <select className="w-full px-3.5 py-2.5 rounded-xl bg-surface-container text-sm font-bold text-on-surface outline-none">
                <option value="ALL">All Departments</option>
                {departments.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-on-surface-variant mb-1.5">
                Learning Objectives
              </label>
              <textarea
                rows={4}
                placeholder="Describe expected instructional outcomes..."
                className="w-full px-3.5 py-2.5 rounded-xl bg-surface-container text-sm font-medium text-on-surface outline-none resize-none"
              />
            </div>
            <div className="pt-2 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setTrainingOpen(false)}
                className="px-4 py-2.5 rounded-pill bg-surface-container-high text-on-surface-variant text-sm font-bold"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-6 py-2.5 rounded-pill bg-primary hover:bg-primary-hover text-on-primary text-sm font-bold"
              >
                Submit Proposal
              </button>
            </div>
          </form>
        )}
      </SlideOver>
    </PageTransition>
  );
}
