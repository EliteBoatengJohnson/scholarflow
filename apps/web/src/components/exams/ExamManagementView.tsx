"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  Archive,
  BarChart3,
  CalendarClock,
  CheckCircle2,
  FileSpreadsheet,
  Loader2,
  Mail,
  NotebookPen,
  Pencil,
  PlusCircle,
  TrendingUp,
  Upload,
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
import { CURATOR_EASE } from "@/components/motion/presets";
import {
  api,
  type Exam,
  type ExamGradeDistributionItem,
} from "@/lib/api";
import { cn, formatShortDate } from "@/lib/utils";

export interface ExamManagementViewProps {
  initialExams: Exam[];
  gradeDistribution: ExamGradeDistributionItem[];
}

const STATUS_FILTERS: { label: string; value: "ALL" | Exam["status"] }[] = [
  { label: "All", value: "ALL" },
  { label: "Scheduled", value: "SCHEDULED" },
  { label: "In Progress", value: "IN_PROGRESS" },
  { label: "Grading", value: "GRADING" },
  { label: "Published", value: "PUBLISHED" },
];

const EXAM_STATUS_BADGE: Record<Exam["status"], { label: string; cls: string }> =
  {
    SCHEDULED: {
      label: "Scheduled",
      cls: "bg-primary-fixed text-on-primary-fixed",
    },
    IN_PROGRESS: {
      label: "In Progress",
      cls: "bg-secondary-fixed text-on-secondary-fixed",
    },
    GRADING: {
      label: "Grading",
      cls: "bg-tertiary-fixed text-on-tertiary-fixed",
    },
    PUBLISHED: {
      label: "Published",
      cls: "bg-success-container text-on-success-container",
    },
  };

export function ExamManagementView({
  initialExams,
  gradeDistribution,
}: ExamManagementViewProps) {
  const { tenant, tenantHref } = useTenant();

  const [exams, setExams] = useState<Exam[]>(initialExams);
  const [isLoading, setIsLoading] = useState(false);

  // Filters
  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"ALL" | Exam["status"]>(
    "ALL"
  );
  const [pubSortByScore, setPubSortByScore] = useState(false);
  const [hoveredGrade, setHoveredGrade] = useState<string | null>(null);

  // Drawers
  const [scheduleOpen, setScheduleOpen] = useState(false);
  const [isScheduling, setIsScheduling] = useState(false);
  const [publishExamTarget, setPublishExamTarget] = useState<Exam | null>(null);
  const [publishAvgInput, setPublishAvgInput] = useState("84");
  const [isPublishing, setIsPublishing] = useState(false);

  // Schedule Exam Form
  const [title, setTitle] = useState("");
  const [subject, setSubject] = useState("Mathematics");
  const [gradeLevel, setGradeLevel] = useState("Grade 12");
  const [section, setSection] = useState("Grade 12–A");
  const [examDate, setExamDate] = useState("2027-01-24");
  const [startTime, setStartTime] = useState("09:00 AM - 12:00 PM");
  const [durationMinutes, setDurationMinutes] = useState("180");
  const [room, setRoom] = useState("Main Hall A");
  const [invigilatorName, setInvigilatorName] = useState("Dr. Evelyn Harper");
  const [category, setCategory] = useState<"MIDTERM" | "FINAL" | "UNIT_TEST">(
    "MIDTERM"
  );

  const isFirstMount = useRef(true);

  const fetchExams = useCallback(async () => {
    setIsLoading(true);
    try {
      const next = await api.exams.listExams(tenant.id, {
        search: debouncedSearch,
        status: statusFilter,
      });
      setExams(next);
    } finally {
      setIsLoading(false);
    }
  }, [tenant.id, debouncedSearch, statusFilter]);

  useEffect(() => {
    if (isFirstMount.current) {
      isFirstMount.current = false;
      return;
    }
    void fetchExams();
  }, [fetchExams]);

  const metrics = useMemo(() => {
    const upcomingCount = exams.filter((e) => e.status !== "PUBLISHED").length;
    const publishedExams = exams.filter((e) => e.status === "PUBLISHED");
    const publishedPct =
      exams.length > 0
        ? Math.round((publishedExams.length / exams.length) * 100)
        : 85;
    const avgPerformance =
      publishedExams.length > 0
        ? Math.round(
            publishedExams.reduce((s, e) => s + (e.averageScore ?? 80), 0) /
              publishedExams.length
          )
        : 78;

    return { upcomingCount, publishedPct, avgPerformance, publishedExams };
  }, [exams]);

  const liveSchedule = useMemo(() => {
    if (statusFilter !== "ALL") return exams;
    return exams.filter((e) => e.status !== "PUBLISHED");
  }, [exams, statusFilter]);

  const recentPublications = useMemo(() => {
    const list = [...metrics.publishedExams];
    if (pubSortByScore) {
      list.sort((a, b) => (b.averageScore ?? 0) - (a.averageScore ?? 0));
    }
    return list;
  }, [metrics.publishedExams, pubSortByScore]);

  const handleScheduleExam = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    setIsScheduling(true);
    try {
      await api.exams.scheduleExam(tenant.id, {
        title: title.trim(),
        subject,
        gradeLevel,
        section: section.trim() || `${gradeLevel}–A`,
        examDate,
        startTime,
        durationMinutes: Math.max(30, Number(durationMinutes) || 120),
        room: room.trim() || "Main Hall A",
        invigilatorName: invigilatorName.trim() || "Faculty Proctor",
        category,
      });
      setTitle("");
      setScheduleOpen(false);
      await fetchExams();
    } finally {
      setIsScheduling(false);
    }
  };

  const handlePublishResults = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!publishExamTarget) return;
    setIsPublishing(true);
    try {
      await api.exams.publishExamResults(
        tenant.id,
        publishExamTarget.id,
        Number(publishAvgInput) || 82
      );
      setPublishExamTarget(null);
      await fetchExams();
    } finally {
      setIsPublishing(false);
    }
  };

  const maxDistPct = Math.max(
    1,
    ...gradeDistribution.map((item) => item.percentage)
  );

  return (
    <PageTransition className="space-y-8 max-w-[1440px] mx-auto">
      {/* Header & Quick Actions (Matches Stitch #13) */}
      <FadeIn>
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div>
            <h1 className="text-3xl sm:text-4xl font-extrabold text-primary tracking-tight">
              Exam Management
            </h1>
            <p className="text-on-surface-variant font-medium mt-1">
              Orchestrate academic assessments and performance tracking for{" "}
              {tenant.shortName}.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Link
              href={tenantHref("gradebook")}
              className="inline-flex items-center gap-2 bg-surface-container-lowest text-primary font-bold px-5 py-3 rounded-pill shadow-ambient hover:bg-primary hover:text-on-primary transition-all text-sm"
            >
              <Upload className="w-4 h-4" />
              <span>Upload Results</span>
            </Link>
            <button
              type="button"
              onClick={() => setScheduleOpen(true)}
              className="inline-flex items-center gap-2 bg-secondary-container text-on-secondary-container font-bold px-6 py-3 rounded-pill shadow-md hover:brightness-105 active:scale-95 transition-all text-sm"
            >
              <PlusCircle className="w-4 h-4" />
              <span>Schedule New Exam</span>
            </button>
          </div>
        </div>
      </FadeIn>

      {/* 3-Column Summary Cards Grid */}
      <StaggerList className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <StaggerItem>
          <div className="bg-surface-container-lowest p-6 rounded-3xl shadow-ambient flex items-center gap-5 h-full">
            <div className="w-14 h-14 rounded-2xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
              <CalendarClock className="w-7 h-7" />
            </div>
            <div>
              <p className="text-[11px] font-extrabold uppercase tracking-wider text-on-surface-variant">
                Upcoming Exams
              </p>
              <div className="flex items-baseline gap-2.5 mt-1">
                <span className="text-3xl font-extrabold text-on-surface">
                  {metrics.upcomingCount}
                </span>
                <span className="text-xs font-bold text-secondary">
                  +2 from last week
                </span>
              </div>
            </div>
          </div>
        </StaggerItem>

        <StaggerItem>
          <div className="bg-surface-container-lowest p-6 rounded-3xl shadow-ambient flex items-center gap-5 h-full">
            <div className="w-14 h-14 rounded-2xl bg-secondary-fixed text-secondary flex items-center justify-center shrink-0">
              <CheckCircle2 className="w-7 h-7" />
            </div>
            <div>
              <p className="text-[11px] font-extrabold uppercase tracking-wider text-on-surface-variant">
                Result Status
              </p>
              <div className="flex items-baseline gap-2 mt-1">
                <span className="text-3xl font-extrabold text-on-surface">
                  {metrics.publishedPct}%
                </span>
                <span className="text-xs font-bold text-on-surface-variant">
                  Published
                </span>
              </div>
            </div>
          </div>
        </StaggerItem>

        <StaggerItem>
          <div className="bg-surface-container-lowest p-6 rounded-3xl shadow-ambient flex items-center gap-5 h-full">
            <div className="w-14 h-14 rounded-2xl bg-tertiary-fixed text-on-tertiary-fixed flex items-center justify-center shrink-0">
              <TrendingUp className="w-7 h-7" />
            </div>
            <div>
              <p className="text-[11px] font-extrabold uppercase tracking-wider text-on-surface-variant">
                Average Performance
              </p>
              <div className="flex items-baseline gap-2 mt-1">
                <span className="text-3xl font-extrabold text-on-surface">
                  {metrics.avgPerformance}%
                </span>
                <span className="text-xs font-bold text-primary">
                  Overall Avg
                </span>
              </div>
            </div>
          </div>
        </StaggerItem>
      </StaggerList>

      {/* Main 12-Col Bento: Live Schedule (8 cols) + Grade Dist & Quick Tools (4 cols) */}
      <div className="grid grid-cols-12 gap-6 sm:gap-8 items-start">
        <section className="col-span-12 lg:col-span-8 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 px-1">
            <div className="flex items-center gap-3 flex-wrap">
              <h2 className="text-xl font-extrabold text-primary tracking-tight">
                Live Exam Schedule
              </h2>
              <div className="flex items-center gap-1.5 flex-wrap">
                {STATUS_FILTERS.map((f) => (
                  <button
                    key={f.value}
                    type="button"
                    onClick={() => setStatusFilter(f.value)}
                    className={cn(
                      "px-3 py-1 rounded-pill text-[11px] font-bold transition-colors",
                      statusFilter === f.value
                        ? "bg-primary text-on-primary"
                        : "bg-surface-container-lowest text-on-surface-variant hover:bg-surface-container"
                    )}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>

            <SearchInput
              value={searchInput}
              onChange={setSearchInput}
              onDebouncedChange={setDebouncedSearch}
              delay={300}
              isLoading={isLoading}
              variant="pill"
              placeholder="Search exams or proctors..."
              className="sm:max-w-xs bg-surface-container-lowest shadow-ambient h-10"
            />
          </div>

          <div className="bg-surface-container-lowest rounded-3xl shadow-ambient overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-surface-container-low">
                    <th className="py-4 px-6 text-[10px] font-extrabold uppercase tracking-widest text-on-surface-variant">
                      Date & Time
                    </th>
                    <th className="py-4 px-5 text-[10px] font-extrabold uppercase tracking-widest text-on-surface-variant">
                      Subject
                    </th>
                    <th className="py-4 px-5 text-[10px] font-extrabold uppercase tracking-widest text-on-surface-variant">
                      Class / Section
                    </th>
                    <th className="py-4 px-5 text-[10px] font-extrabold uppercase tracking-widest text-on-surface-variant">
                      Invigilator
                    </th>
                    <th className="py-4 px-5 text-[10px] font-extrabold uppercase tracking-widest text-on-surface-variant">
                      Status
                    </th>
                    <th className="py-4 px-6 text-right text-[10px] font-extrabold uppercase tracking-widest text-on-surface-variant">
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
                  {liveSchedule.length === 0 ? (
                    <tr>
                      <td
                        colSpan={6}
                        className="py-12 px-6 text-center text-sm text-on-surface-variant"
                      >
                        No exams match the current filter.
                      </td>
                    </tr>
                  ) : (
                    liveSchedule.map((exam) => {
                      const badge = EXAM_STATUS_BADGE[exam.status];
                      return (
                        <tr
                          key={exam.id}
                          className="hover:bg-surface-container-low/55 transition-colors"
                        >
                          <td className="py-4 px-6">
                            <p className="text-sm font-extrabold text-on-surface whitespace-nowrap">
                              {formatShortDate(exam.examDate)}
                            </p>
                            <p className="text-xs text-on-surface-variant whitespace-nowrap mt-0.5">
                              {exam.startTime}
                            </p>
                          </td>

                          <td className="py-4 px-5">
                            <p className="text-sm font-extrabold text-primary">
                              {exam.title}
                            </p>
                            <p className="text-xs text-on-surface-variant">
                              {exam.room}
                            </p>
                          </td>

                          <td className="py-4 px-5">
                            <span className="inline-flex px-3 py-1 rounded-pill bg-surface-container text-xs font-bold text-on-surface whitespace-nowrap">
                              {exam.section ?? exam.gradeLevel}
                            </span>
                          </td>

                          <td className="py-4 px-5">
                            <div className="flex items-center gap-2.5 whitespace-nowrap">
                              <span className="w-7 h-7 rounded-full bg-primary-fixed text-on-primary-fixed flex items-center justify-center text-[10px] font-extrabold">
                                {exam.invigilatorInitials ?? "PR"}
                              </span>
                              <span className="text-xs font-semibold text-on-surface">
                                {exam.invigilatorName ?? "Assigned Proctor"}
                              </span>
                            </div>
                          </td>

                          <td className="py-4 px-5">
                            <span
                              className={cn(
                                "inline-flex px-2.5 py-1 rounded-pill text-[10px] font-extrabold uppercase tracking-wider whitespace-nowrap",
                                badge.cls
                              )}
                            >
                              {badge.label}
                            </span>
                          </td>

                          <td className="py-4 px-6 text-right">
                            <button
                              type="button"
                              title="Publish or edit results"
                              onClick={() => {
                                setPublishExamTarget(exam);
                                setPublishAvgInput(
                                  String(exam.averageScore ?? 84)
                                );
                              }}
                              className="p-2 rounded-full text-primary hover:bg-primary-fixed/60 transition-colors"
                            >
                              <Pencil className="w-4 h-4" />
                            </button>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </section>

        {/* Right Side Rail: Grade Distribution + Quick Tools (4 cols) */}
        <aside className="col-span-12 lg:col-span-4 space-y-6">
          <div className="bg-surface-container-lowest rounded-3xl p-6 sm:p-7 shadow-ambient space-y-5">
            <h2 className="text-lg font-extrabold text-primary">
              Grade Distribution
            </h2>

            <div className="h-44 flex items-end justify-between gap-3 pt-4 pb-1">
              {gradeDistribution.map((bar, idx) => {
                const heightPct = Math.max(
                  14,
                  Math.round((bar.percentage / maxDistPct) * 100)
                );
                const isPeak = bar.grade === "B";
                const isHovered = hoveredGrade === bar.grade;

                return (
                  <div
                    key={bar.grade}
                    onMouseEnter={() => setHoveredGrade(bar.grade)}
                    onMouseLeave={() => setHoveredGrade(null)}
                    className="relative flex-1 h-full flex flex-col items-center justify-end gap-2 cursor-pointer"
                  >
                    <div
                      className={cn(
                        "pointer-events-none absolute -top-2 px-2 py-0.5 rounded-md bg-inverse-surface text-inverse-on-surface text-[10px] font-bold whitespace-nowrap transition-opacity",
                        isHovered ? "opacity-100" : "opacity-0"
                      )}
                    >
                      {bar.percentage}% ({bar.count})
                    </div>
                    <div className="w-full flex-1 flex items-end justify-center">
                      <motion.div
                        initial={{ height: 0 }}
                        animate={{ height: `${heightPct}%` }}
                        transition={{
                          duration: 0.45,
                          delay: idx * 0.05,
                          ease: CURATOR_EASE,
                        }}
                        className={cn(
                          "w-full max-w-[34px] rounded-t-xl transition-colors",
                          bar.grade === "F"
                            ? "bg-error/75"
                            : isPeak
                              ? "bg-primary shadow-sm"
                              : "bg-primary/25 hover:bg-primary/50"
                        )}
                      />
                    </div>
                    <span className="text-xs font-extrabold text-on-surface">
                      {bar.grade}
                    </span>
                  </div>
                );
              })}
            </div>

            <div className="p-4 rounded-2xl bg-surface-container-low space-y-1">
              <p className="text-[10px] font-extrabold uppercase tracking-widest text-on-surface-variant">
                Observation
              </p>
              <p className="text-xs text-on-surface leading-relaxed">
                B Grade is the most frequent outcome (39%). 10% decrease in
                &apos;F&apos; results since Midterms.
              </p>
            </div>
          </div>

          <div className="bg-surface-container-lowest rounded-3xl p-6 sm:p-7 shadow-ambient space-y-4">
            <h2 className="text-lg font-extrabold text-primary">Quick Tools</h2>
            <div className="space-y-2.5">
              <Link
                href={tenantHref("gradebook")}
                className="flex items-center gap-3 px-4 py-3 rounded-2xl bg-surface-container-low hover:bg-primary-fixed/50 text-xs font-bold text-on-surface transition-colors"
              >
                <NotebookPen className="w-4 h-4 text-primary" />
                <span>Generate Report Cards (Gradebook)</span>
              </Link>
              <Link
                href={tenantHref("analytics/subjects")}
                className="flex items-center gap-3 px-4 py-3 rounded-2xl bg-surface-container-low hover:bg-primary-fixed/50 text-xs font-bold text-on-surface transition-colors"
              >
                <BarChart3 className="w-4 h-4 text-secondary" />
                <span>Inspect Subject Analytics</span>
              </Link>
              <button
                type="button"
                onClick={() => window.print()}
                className="w-full flex items-center gap-3 px-4 py-3 rounded-2xl bg-surface-container-low hover:bg-primary-fixed/50 text-xs font-bold text-on-surface transition-colors text-left"
              >
                <Archive className="w-4 h-4 text-tertiary" />
                <span>Print Exam Schedule & Archive</span>
              </button>
            </div>
          </div>
        </aside>
      </div>

      {/* Bottom 4-Column Recent Result Publications (Matches Stitch #13) */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 px-1">
          <h2 className="text-xl font-extrabold text-primary tracking-tight">
            Recent Result Publications
          </h2>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setPubSortByScore((prev) => !prev)}
              className={cn(
                "px-4 py-1.5 rounded-pill text-xs font-bold transition-colors",
                pubSortByScore
                  ? "bg-primary text-on-primary"
                  : "bg-surface-container-high text-on-surface-variant hover:bg-surface-variant"
              )}
            >
              {pubSortByScore ? "Sorted by Score ↓" : "Sort By Score"}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
          {recentPublications.map((pub) => (
            <Link
              key={pub.id}
              href={tenantHref("analytics/subjects")}
              className="bg-surface-container-lowest rounded-3xl p-6 shadow-ambient hover:-translate-y-1 transition-transform space-y-5 block"
            >
              <div className="flex items-center justify-between">
                <span
                  className={cn(
                    "px-2.5 py-1 rounded-pill text-[10px] font-extrabold uppercase tracking-wider",
                    pub.category === "FINAL"
                      ? "bg-secondary-fixed text-on-secondary-fixed"
                      : pub.category === "UNIT_TEST"
                        ? "bg-tertiary-fixed text-on-tertiary-fixed"
                        : "bg-primary-fixed text-on-primary-fixed"
                  )}
                >
                  {pub.category === "FINAL"
                    ? "Final Exam"
                    : pub.category === "UNIT_TEST"
                      ? "Unit Test"
                      : "Midterm"}
                </span>
                <FileSpreadsheet className="w-4 h-4 text-outline" />
              </div>

              <div>
                <h3 className="text-base font-extrabold text-on-surface">
                  {pub.title}
                </h3>
                <p className="text-xs text-on-surface-variant mt-0.5">
                  {pub.section ?? pub.gradeLevel}
                </p>
              </div>

              <div className="flex items-center justify-between pt-2">
                <span className="px-2.5 py-1 rounded-pill bg-surface-container-low text-[11px] font-bold text-on-surface-variant">
                  +{pub.participantCount ?? 28} scholars
                </span>
                <span className="text-sm font-extrabold text-primary">
                  {pub.averageScore ?? 82}% Avg
                </span>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Schedule New Exam SlideOver */}
      <SlideOver
        open={scheduleOpen}
        onClose={() => setScheduleOpen(false)}
        title="Schedule New Exam"
        description={`Add an assessment to ${tenant.shortName}'s exam timetable`}
      >
        <form onSubmit={handleScheduleExam} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-on-surface-variant mb-1.5">
              Exam Title *
            </label>
            <input
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., AP Calculus Midterm"
              className="w-full px-3.5 py-2.5 rounded-xl bg-surface-container text-sm font-medium text-on-surface outline-none focus:ring-2 focus:ring-primary/25"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-on-surface-variant mb-1.5">
                Subject
              </label>
              <select
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-surface-container text-sm font-bold text-on-surface outline-none"
              >
                <option value="Mathematics">Mathematics</option>
                <option value="Physics">Physics</option>
                <option value="Literature">Literature</option>
                <option value="Science">Science</option>
                <option value="Economics">Economics</option>
                <option value="History">History</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-on-surface-variant mb-1.5">
                Category
              </label>
              <select
                value={category}
                onChange={(e) =>
                  setCategory(e.target.value as "MIDTERM" | "FINAL" | "UNIT_TEST")
                }
                className="w-full px-3.5 py-2.5 rounded-xl bg-surface-container text-sm font-bold text-on-surface outline-none"
              >
                <option value="MIDTERM">Midterm</option>
                <option value="FINAL">Final Exam</option>
                <option value="UNIT_TEST">Unit Test</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-on-surface-variant mb-1.5">
                Grade Level
              </label>
              <select
                value={gradeLevel}
                onChange={(e) => setGradeLevel(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-surface-container text-sm font-bold text-on-surface outline-none"
              >
                <option value="Grade 10">Grade 10</option>
                <option value="Grade 11">Grade 11</option>
                <option value="Grade 12">Grade 12</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-on-surface-variant mb-1.5">
                Section Label
              </label>
              <input
                value={section}
                onChange={(e) => setSection(e.target.value)}
                placeholder="Grade 12–A"
                className="w-full px-3.5 py-2.5 rounded-xl bg-surface-container text-sm font-medium text-on-surface outline-none focus:ring-2 focus:ring-primary/25"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-on-surface-variant mb-1.5">
                Exam Date
              </label>
              <input
                type="date"
                required
                value={examDate}
                onChange={(e) => setExamDate(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-surface-container text-sm font-medium text-on-surface outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-on-surface-variant mb-1.5">
                Duration (min)
              </label>
              <input
                type="number"
                min={30}
                max={300}
                value={durationMinutes}
                onChange={(e) => setDurationMinutes(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-surface-container text-sm font-medium text-on-surface outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-on-surface-variant mb-1.5">
              Time Window
            </label>
            <input
              value={startTime}
              onChange={(e) => setStartTime(e.target.value)}
              placeholder="09:00 AM - 12:00 PM"
              className="w-full px-3.5 py-2.5 rounded-xl bg-surface-container text-sm font-medium text-on-surface outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-on-surface-variant mb-1.5">
                Room / Hall
              </label>
              <input
                value={room}
                onChange={(e) => setRoom(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-surface-container text-sm font-medium text-on-surface outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-on-surface-variant mb-1.5">
                Invigilator
              </label>
              <input
                value={invigilatorName}
                onChange={(e) => setInvigilatorName(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-surface-container text-sm font-medium text-on-surface outline-none"
              />
            </div>
          </div>

          <div className="pt-3 flex justify-end gap-3">
            <button
              type="button"
              onClick={() => setScheduleOpen(false)}
              className="px-4 py-2.5 rounded-pill bg-surface-container-high text-on-surface-variant text-sm font-bold"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isScheduling}
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-pill bg-primary hover:bg-primary-hover text-on-primary text-sm font-bold disabled:opacity-60"
            >
              {isScheduling && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>Schedule Exam</span>
            </button>
          </div>
        </form>
      </SlideOver>

      {/* Publish Exam Results SlideOver */}
      <SlideOver
        open={Boolean(publishExamTarget)}
        onClose={() => setPublishExamTarget(null)}
        title={`Publish Results: ${publishExamTarget?.title ?? ""}`}
        description={publishExamTarget?.section ?? publishExamTarget?.gradeLevel}
      >
        <form onSubmit={handlePublishResults} className="space-y-4">
          <p className="text-xs text-on-surface-variant leading-relaxed">
            Publishing locks this exam&apos;s aggregate average and moves it
            into Recent Result Publications for parent & student visibility.
          </p>
          <div>
            <label className="block text-xs font-bold text-on-surface-variant mb-1.5">
              Cohort Average Score (%)
            </label>
            <input
              type="number"
              min={0}
              max={100}
              required
              value={publishAvgInput}
              onChange={(e) => setPublishAvgInput(e.target.value)}
              className="w-full px-4 py-3 rounded-xl bg-surface-container text-lg font-extrabold text-primary outline-none focus:ring-2 focus:ring-primary/25"
            />
          </div>
          <div className="pt-3 flex justify-end gap-3">
            <button
              type="button"
              onClick={() => setPublishExamTarget(null)}
              className="px-4 py-2.5 rounded-pill bg-surface-container-high text-on-surface-variant text-sm font-bold"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isPublishing}
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-pill bg-primary hover:bg-primary-hover text-on-primary text-sm font-bold disabled:opacity-60"
            >
              {isPublishing ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Mail className="w-4 h-4" />
              )}
              <span>Publish Results</span>
            </button>
          </div>
        </form>
      </SlideOver>
    </PageTransition>
  );
}
