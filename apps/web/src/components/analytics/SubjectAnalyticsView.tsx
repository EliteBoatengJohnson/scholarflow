"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  AlertTriangle,
  ArrowRight,
  Award,
  BookOpen,
  Calendar,
  CalendarPlus,
  CheckCircle2,
  Download,
  Loader2,
  RefreshCw,
  Star,
  TrendingUp,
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
import { api, type SubjectAnalyticsData } from "@/lib/api";
import { cn } from "@/lib/utils";

export interface SubjectAnalyticsViewProps {
  initialData: SubjectAnalyticsData;
  subjects: string[];
}

const TERMS = ["Term 2, 2026", "Term 1, 2026", "Annual 2025"];

export function SubjectAnalyticsView({
  initialData,
  subjects,
}: SubjectAnalyticsViewProps) {
  const { tenant, tenantHref } = useTenant();

  const [data, setData] = useState<SubjectAnalyticsData>(initialData);
  const [subject, setSubject] = useState(initialData.subject);
  const [term, setTerm] = useState(initialData.term);
  const [isSyncing, setIsSyncing] = useState(false);
  const [hoveredGrade, setHoveredGrade] = useState<string | null>(null);

  const [meetingOpen, setMeetingOpen] = useState(false);
  const [meetingScheduled, setMeetingScheduled] = useState(false);

  const isFirstMount = useRef(true);

  const syncData = useCallback(async () => {
    setIsSyncing(true);
    try {
      const next = await api.gradebook.getSubjectAnalytics(tenant.id, {
        subject,
        term,
      });
      setData(next);
    } finally {
      setIsSyncing(false);
    }
  }, [tenant.id, subject, term]);

  useEffect(() => {
    if (isFirstMount.current) {
      isFirstMount.current = false;
      return;
    }
    void syncData();
  }, [syncData]);

  const handleExportReport = () => {
    const headers = ["Grade", `${data.subject} Avg %`, "School Avg %"];
    const rows = data.gradeWiseScores.map((r) => [
      r.grade,
      `${r.subjectAvg}%`,
      `${r.schoolAvg}%`,
    ]);
    const csv = [headers, ...rows].map((r) => r.join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${tenant.slug}-${data.subject.toLowerCase().replace(/\s+/g, "-")}-analytics.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <PageTransition className="space-y-8 max-w-[1440px] mx-auto">
      {/* Header & Subject / Term Selectors (Matches Stitch #15) */}
      <FadeIn>
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div>
            <nav
              aria-label="Breadcrumb"
              className="flex items-center gap-2 text-xs font-bold mb-2"
            >
              <span className="text-on-surface-variant">Analytics</span>
              <span className="text-outline">/</span>
              <span className="text-primary">Subject Performance</span>
            </nav>
            <h1 className="text-3xl sm:text-4xl font-extrabold text-on-primary-fixed tracking-tight">
              {data.subject}{" "}
              <span className="text-outline/50 font-light">Analysis</span>
            </h1>
            <p className="text-on-surface-variant mt-1.5 max-w-xl font-medium">
              In-depth performance breakdown for {tenant.name} across all grade
              levels.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2 bg-surface-container-lowest shadow-ambient px-4 py-2.5 rounded-2xl">
              <BookOpen className="w-4 h-4 text-primary shrink-0" />
              <select
                aria-label="Select subject"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                className="bg-transparent text-sm font-bold text-on-surface outline-none cursor-pointer"
              >
                {subjects.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center gap-2 bg-surface-container-lowest shadow-ambient px-4 py-2.5 rounded-2xl">
              <Calendar className="w-4 h-4 text-primary shrink-0" />
              <select
                aria-label="Select term"
                value={term}
                onChange={(e) => setTerm(e.target.value)}
                className="bg-transparent text-sm font-bold text-on-surface outline-none cursor-pointer"
              >
                {TERMS.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={() => void syncData()}
              disabled={isSyncing}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-pill bg-primary hover:bg-primary-hover text-on-primary text-sm font-bold shadow-md active:scale-95 transition-all"
            >
              {isSyncing ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <RefreshCw className="w-4 h-4" />
              )}
              <span>Sync Data</span>
            </button>
          </div>
        </div>
      </FadeIn>

      {/* 4-Column KPI Grid */}
      <StaggerList className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-6">
        <StaggerItem>
          <div className="bg-surface-container-lowest p-6 rounded-3xl shadow-ambient h-full flex flex-col justify-between">
            <div className="flex items-start justify-between mb-4">
              <div className="w-10 h-10 rounded-xl bg-primary-fixed text-primary flex items-center justify-center">
                <TrendingUp className="w-5 h-5" />
              </div>
              <span className="text-xs font-bold text-on-success-container bg-success-container px-2.5 py-1 rounded-pill">
                {data.averageDelta}
              </span>
            </div>
            <div>
              <p className="text-[11px] font-extrabold uppercase tracking-wider text-on-surface-variant">
                Average Score
              </p>
              <p className="text-3xl font-extrabold text-on-primary-fixed mt-1">
                {data.averageScore}%
              </p>
              <div className="w-full h-1.5 rounded-full bg-surface-container mt-4 overflow-hidden">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${data.averageScore}%` }}
                  transition={{ duration: 0.55, ease: CURATOR_EASE }}
                  className="h-full rounded-full bg-primary"
                />
              </div>
            </div>
          </div>
        </StaggerItem>

        <StaggerItem>
          <div className="bg-surface-container-lowest p-6 rounded-3xl shadow-ambient h-full flex flex-col justify-between">
            <div className="flex items-start justify-between mb-4">
              <div className="w-10 h-10 rounded-xl bg-success-container text-on-success-container flex items-center justify-center">
                <CheckCircle2 className="w-5 h-5" />
              </div>
              <span className="text-xs font-bold text-on-success-container bg-success-container px-2.5 py-1 rounded-pill">
                Stable
              </span>
            </div>
            <div>
              <p className="text-[11px] font-extrabold uppercase tracking-wider text-on-surface-variant">
                Pass Rate
              </p>
              <p className="text-3xl font-extrabold text-on-primary-fixed mt-1">
                {data.passRate}%
              </p>
              <p className="text-[10px] font-bold uppercase tracking-wider text-on-surface-variant mt-4">
                Threshold: {data.passThreshold}% passing grade
              </p>
            </div>
          </div>
        </StaggerItem>

        <StaggerItem>
          <div className="bg-surface-container-lowest p-6 rounded-3xl shadow-ambient h-full flex flex-col justify-between">
            <div className="w-10 h-10 rounded-xl bg-secondary-fixed text-secondary flex items-center justify-center mb-4">
              <Award className="w-5 h-5" />
            </div>
            <div>
              <p className="text-[11px] font-extrabold uppercase tracking-wider text-on-surface-variant">
                Top Grade
              </p>
              <p className="text-3xl font-extrabold text-on-primary-fixed mt-1">
                {data.topGrade}
              </p>
              <p className="text-xs font-bold text-secondary mt-3">
                Avg: {data.topGradeAvg}% • {data.topGradeStudents} Students
              </p>
            </div>
          </div>
        </StaggerItem>

        <StaggerItem>
          <div className="bg-surface-container-lowest p-6 rounded-3xl shadow-ambient h-full flex flex-col justify-between">
            <div className="flex items-start justify-between mb-4">
              <div className="w-10 h-10 rounded-xl bg-error-container text-error flex items-center justify-center">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <span className="text-[11px] font-bold text-on-error-container bg-error-container px-2.5 py-1 rounded-pill">
                Action Required
              </span>
            </div>
            <div>
              <p className="text-[11px] font-extrabold uppercase tracking-wider text-on-surface-variant">
                At-Risk Students
              </p>
              <p className="text-3xl font-extrabold text-on-primary-fixed mt-1">
                {data.atRiskCount}
              </p>
              <Link
                href={tenantHref("gradebook")}
                className="inline-block text-[11px] font-extrabold uppercase tracking-wider text-primary underline mt-3"
              >
                View Roster
              </Link>
            </div>
          </div>
        </StaggerItem>
      </StaggerList>

      {/* Row 1 Bento: Grade-wise Performance (8 cols) + Historical Trend Dark Card (4 cols) */}
      <div className="grid grid-cols-12 gap-6 sm:gap-8">
        <section className="col-span-12 lg:col-span-8 bg-surface-container-lowest rounded-3xl p-6 sm:p-8 shadow-ambient space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <h2 className="text-xl font-extrabold text-on-primary-fixed tracking-tight">
                Grade-wise Performance
              </h2>
              <p className="text-sm text-on-surface-variant mt-0.5">
                Comparative average scores across middle and high school grades
              </p>
            </div>
            <div className="flex items-center gap-4 text-[11px] font-bold uppercase tracking-wider">
              <span className="inline-flex items-center gap-1.5 text-on-surface">
                <span className="w-2.5 h-2.5 rounded-full bg-primary" />
                {data.subject}
              </span>
              <span className="inline-flex items-center gap-1.5 text-on-surface-variant">
                <span className="w-2.5 h-2.5 rounded-full bg-surface-container-highest" />
                School Avg
              </span>
            </div>
          </div>

          {/* Capsule Comparison Bars (Matches Stitch #15) */}
          <div className="h-64 flex items-end justify-between gap-4 sm:gap-6 pt-6 pb-2">
            {data.gradeWiseScores.map((item, idx) => {
              const isHovered = hoveredGrade === item.grade;
              return (
                <div
                  key={item.grade}
                  onMouseEnter={() => setHoveredGrade(item.grade)}
                  onMouseLeave={() => setHoveredGrade(null)}
                  className="relative flex-1 h-full flex flex-col items-center justify-end gap-2 cursor-pointer"
                >
                  <div
                    className={cn(
                      "pointer-events-none absolute -top-2 z-10 px-2.5 py-1 rounded-lg bg-inverse-surface text-inverse-on-surface text-[11px] font-bold shadow-md whitespace-nowrap transition-all",
                      isHovered
                        ? "opacity-100 -translate-y-1"
                        : "opacity-0 translate-y-1"
                    )}
                  >
                    {item.grade}: {item.subjectAvg}% (School {item.schoolAvg}%)
                  </div>

                  {/* Outer Capsule (School Avg Track) + Inner Indigo Capsule (Subject Avg) */}
                  <div className="relative w-full max-w-[44px] flex-1 rounded-full bg-surface-container flex items-end overflow-hidden p-1">
                    <motion.div
                      initial={{ height: 0 }}
                      animate={{ height: `${item.subjectAvg}%` }}
                      transition={{
                        duration: 0.5,
                        delay: idx * 0.05,
                        ease: CURATOR_EASE,
                      }}
                      className={cn(
                        "w-full rounded-full transition-colors",
                        isHovered ? "bg-primary-hover" : "bg-primary"
                      )}
                    />
                  </div>

                  <span
                    className={cn(
                      "text-xs font-extrabold",
                      isHovered ? "text-primary" : "text-on-surface-variant"
                    )}
                  >
                    {item.grade}
                  </span>
                </div>
              );
            })}
          </div>
        </section>

        {/* Historical Trend Dark Indigo Card (Matches Stitch #15) */}
        <section className="col-span-12 lg:col-span-4 bg-on-primary-fixed text-white rounded-3xl p-6 sm:p-8 shadow-floating flex flex-col justify-between gap-6">
          <div className="space-y-6">
            <div>
              <h2 className="text-xl font-extrabold tracking-tight">
                Historical Trend
              </h2>
              <p className="text-xs text-primary-fixed-dim mt-1">
                3-Year Performance Arc
              </p>
            </div>

            <div className="space-y-4">
              {data.historicalTrend.map((pt, idx) => (
                <div key={pt.year} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs font-bold">
                    <span className="text-primary-fixed">{pt.year}</span>
                    <span>{pt.score}%</span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-white/15 overflow-hidden">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${pt.score}%` }}
                      transition={{
                        duration: 0.55,
                        delay: idx * 0.08,
                        ease: CURATOR_EASE,
                      }}
                      className={cn(
                        "h-full rounded-full",
                        idx === 0
                          ? "bg-secondary-container"
                          : idx === 1
                            ? "bg-tertiary-fixed-dim"
                            : "bg-primary-fixed-dim"
                      )}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-white/10 space-y-1.5">
            <div className="flex items-center gap-2 text-[10px] font-extrabold uppercase tracking-widest text-secondary-container">
              <TrendingUp className="w-3.5 h-3.5" />
              <span>Growth Insight</span>
            </div>
            <p className="text-xs text-primary-fixed leading-relaxed">
              {data.growthInsight}
            </p>
          </div>
        </section>
      </div>

      {/* Row 2 Bento: Teacher Impact Index (7 cols) + Learning Gap Analysis (5 cols) */}
      <div className="grid grid-cols-12 gap-6 sm:gap-8 items-start">
        <section className="col-span-12 lg:col-span-7 bg-surface-container-lowest rounded-3xl p-6 sm:p-8 shadow-ambient space-y-5">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-extrabold text-on-primary-fixed">
              Teacher Impact Index
            </h2>
            <Link
              href={tenantHref("teachers/performance")}
              className="inline-flex items-center gap-1 text-xs font-bold text-primary hover:underline"
            >
              <span>View Full Staffing</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-surface-container-low">
                  <th className="py-3.5 px-4 text-[10px] font-extrabold uppercase tracking-widest text-on-surface-variant rounded-l-xl">
                    Teacher Name
                  </th>
                  <th className="py-3.5 px-4 text-[10px] font-extrabold uppercase tracking-widest text-on-surface-variant">
                    Students
                  </th>
                  <th className="py-3.5 px-4 text-[10px] font-extrabold uppercase tracking-widest text-on-surface-variant">
                    Avg Score
                  </th>
                  <th className="py-3.5 px-4 text-right text-[10px] font-extrabold uppercase tracking-widest text-on-surface-variant rounded-r-xl">
                    Perf. Index
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-surface-container-low">
                {data.teacherImpact.map((t) => (
                  <tr key={t.teacherName}>
                    <td className="py-4 px-4">
                      <div className="flex items-center gap-3">
                        <span className="w-9 h-9 rounded-full bg-primary-fixed text-on-primary-fixed flex items-center justify-center text-xs font-extrabold shrink-0">
                          {t.initials}
                        </span>
                        <span className="text-sm font-bold text-on-surface">
                          {t.teacherName}
                        </span>
                      </div>
                    </td>
                    <td className="py-4 px-4 text-sm font-semibold text-on-surface-variant">
                      {t.students}
                    </td>
                    <td className="py-4 px-4 text-sm font-extrabold text-primary">
                      {t.avgScore}%
                    </td>
                    <td className="py-4 px-4 text-right">
                      <div className="inline-flex items-center gap-0.5">
                        {Array.from({ length: 5 }, (_, i) => (
                          <Star
                            key={i}
                            className={cn(
                              "w-3.5 h-3.5",
                              i < t.stars
                                ? "text-secondary fill-secondary"
                                : "text-surface-container-highest"
                            )}
                          />
                        ))}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Learning Gap Analysis + Action Buttons */}
        <section className="col-span-12 lg:col-span-5 space-y-5">
          <div className="bg-surface-container-lowest rounded-3xl p-6 sm:p-8 shadow-ambient space-y-4">
            <h2 className="text-xl font-extrabold text-on-primary-fixed">
              Learning Gap Analysis
            </h2>

            <div className="space-y-3">
              {data.learningGaps.map((gap) => (
                <div
                  key={gap.id}
                  className={cn(
                    "p-4 rounded-2xl space-y-2",
                    gap.severity === "CRITICALLY_LOW"
                      ? "bg-tertiary-fixed/40"
                      : "bg-surface-container-low"
                  )}
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-extrabold text-on-surface">
                      {gap.topic}
                    </p>
                    <span
                      className={cn(
                        "text-[11px] font-extrabold shrink-0",
                        gap.severity === "CRITICALLY_LOW"
                          ? "text-secondary"
                          : "text-on-surface-variant"
                      )}
                    >
                      {gap.severity === "CRITICALLY_LOW"
                        ? "Critically Low"
                        : "Moderate"}
                    </span>
                  </div>
                  <p className="text-xs text-on-surface-variant leading-relaxed">
                    {gap.detail}
                  </p>
                  {gap.actions && gap.actions.length > 0 && (
                    <div className="flex flex-wrap gap-2 pt-1">
                      {gap.actions.map((act) => (
                        <span
                          key={act}
                          className="px-2.5 py-1 rounded-pill bg-surface-container-lowest text-[10px] font-bold text-primary shadow-sm"
                        >
                          {act}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Bottom 2-Button Action Row (Matches Stitch #15) */}
          <div className="grid grid-cols-2 gap-4">
            <button
              type="button"
              onClick={handleExportReport}
              className="py-4 px-4 rounded-2xl bg-surface-container-lowest hover:bg-surface-container-low shadow-ambient flex items-center justify-center gap-2 text-xs sm:text-sm font-bold text-on-primary-fixed transition-colors"
            >
              <Download className="w-4 h-4 text-primary" />
              <span>Export Full Report</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setMeetingScheduled(false);
                setMeetingOpen(true);
              }}
              className="py-4 px-4 rounded-2xl bg-secondary-container text-on-secondary-container shadow-md hover:brightness-105 active:scale-95 transition-all flex items-center justify-center gap-2 text-xs sm:text-sm font-bold"
            >
              <CalendarPlus className="w-4 h-4" />
              <span>Schedule Dept. Meeting</span>
            </button>
          </div>
        </section>
      </div>

      {/* Schedule Dept Meeting SlideOver */}
      <SlideOver
        open={meetingOpen}
        onClose={() => setMeetingOpen(false)}
        title={`Schedule ${data.subject} Dept. Meeting`}
        description={`Review learning gaps and term targets at ${tenant.shortName}`}
      >
        {meetingScheduled ? (
          <div className="py-12 text-center space-y-3">
            <CheckCircle2 className="w-12 h-12 mx-auto text-success" />
            <p className="text-base font-bold text-on-surface">
              Department Meeting Scheduled
            </p>
            <p className="text-xs text-on-surface-variant">
              Agenda and gap-analysis summary sent to {data.subject} faculty.
            </p>
          </div>
        ) : (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              setMeetingScheduled(true);
            }}
            className="space-y-4"
          >
            <div>
              <label className="block text-xs font-bold text-on-surface-variant mb-1.5">
                Meeting Date
              </label>
              <input
                type="date"
                required
                defaultValue="2027-01-16"
                className="w-full px-3.5 py-2.5 rounded-xl bg-surface-container text-sm font-medium text-on-surface outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-on-surface-variant mb-1.5">
                Agenda Notes
              </label>
              <textarea
                rows={4}
                defaultValue={`Review ${data.learningGaps[0]?.topic ?? "core"} remediation strategies and Q2 syllabus alignment.`}
                className="w-full px-3.5 py-2.5 rounded-xl bg-surface-container text-sm font-medium text-on-surface outline-none resize-none"
              />
            </div>
            <div className="pt-2 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setMeetingOpen(false)}
                className="px-4 py-2.5 rounded-pill bg-surface-container-high text-on-surface-variant text-sm font-bold"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-6 py-2.5 rounded-pill bg-primary hover:bg-primary-hover text-on-primary text-sm font-bold"
              >
                Confirm Meeting
              </button>
            </div>
          </form>
        )}
      </SlideOver>
    </PageTransition>
  );
}
