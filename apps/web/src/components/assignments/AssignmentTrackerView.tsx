"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { motion } from "framer-motion";
import {
  ArrowDown,
  ArrowRight,
  ArrowUp,
  CheckCircle2,
  ClipboardCheck,
  Download,
  Loader2,
  Minus,
  Plus,
  TrendingUp,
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
import { CURATOR_EASE, SNAPPY_SPRING } from "@/components/motion/presets";
import {
  api,
  type Assignment,
  type AssignmentAnalytics,
  type AssignmentStatus,
  type AssignmentSubmission,
} from "@/lib/api";
import { cn, formatShortDate } from "@/lib/utils";

export interface AssignmentTrackerViewProps {
  initialAssignments: Assignment[];
  analytics: AssignmentAnalytics;
}

const STATUS_TABS: { label: string; value: "ALL" | AssignmentStatus }[] = [
  { label: "All", value: "ALL" },
  { label: "Pending", value: "PENDING" },
  { label: "Submitted", value: "SUBMITTED" },
  { label: "Graded", value: "GRADED" },
];

export function AssignmentTrackerView({
  initialAssignments,
  analytics,
}: AssignmentTrackerViewProps) {
  const { tenant } = useTenant();

  const [assignments, setAssignments] =
    useState<Assignment[]>(initialAssignments);
  const [isLoading, setIsLoading] = useState(false);

  // Filters
  const [statusTab, setStatusTab] = useState<"ALL" | AssignmentStatus>("ALL");
  const [gradeFilter, setGradeFilter] = useState("ALL");
  const [subjectFilter, setSubjectFilter] = useState("ALL");
  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [hoveredDay, setHoveredDay] = useState<number | null>(null);

  // Grading SlideOver state
  const [gradingAssignment, setGradingAssignment] = useState<Assignment | null>(
    null
  );
  const [selectedSubId, setSelectedSubId] = useState<string | null>(null);
  const [scoreInput, setScoreInput] = useState("90");
  const [feedbackInput, setFeedbackInput] = useState("");
  const [isSavingGrade, setIsSavingGrade] = useState(false);

  // New Assignment SlideOver
  const [createOpen, setCreateOpen] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [newSubject, setNewSubject] = useState("Mathematics");
  const [newGrade, setNewGrade] = useState("Grade 11");
  const [newDueDate, setNewDueDate] = useState("2027-01-12");
  const [isCreating, setIsCreating] = useState(false);

  const isFirstMount = useRef(true);

  const fetchAssignments = useCallback(async () => {
    setIsLoading(true);
    try {
      const next = await api.classes.listAssignments(tenant.id, {
        search: debouncedSearch,
        status: statusTab,
        gradeLevel: gradeFilter,
        subject: subjectFilter,
      });
      setAssignments(next);
    } finally {
      setIsLoading(false);
    }
  }, [tenant.id, debouncedSearch, statusTab, gradeFilter, subjectFilter]);

  useEffect(() => {
    if (isFirstMount.current) {
      isFirstMount.current = false;
      return;
    }
    void fetchAssignments();
  }, [fetchAssignments]);

  const kpis = useMemo(() => {
    const totalSubmitted = assignments.reduce(
      (s, a) => s + a.submittedCount,
      0
    );
    const totalExpected = assignments.reduce((s, a) => s + a.totalStudents, 0);
    const totalGraded = assignments.reduce((s, a) => s + a.gradedCount, 0);
    const pendingSubmissions = Math.max(0, totalExpected - totalSubmitted);
    const gradingPct =
      totalSubmitted > 0 ? Math.round((totalGraded / totalSubmitted) * 100) : 0;
    const completionRate =
      totalExpected > 0
        ? Number(((totalSubmitted / totalExpected) * 100).toFixed(1))
        : 92.4;

    return {
      activeCount: assignments.length,
      pendingSubmissions,
      gradingPct,
      completionRate,
    };
  }, [assignments]);

  const openGradingDrawer = (asg: Assignment) => {
    setGradingAssignment(asg);
    const firstTarget =
      asg.submissions.find((s) => s.status !== "GRADED") ??
      asg.submissions[0] ??
      null;
    if (firstTarget) {
      selectSubmission(firstTarget);
    } else {
      setSelectedSubId(null);
    }
  };

  const selectSubmission = (sub: AssignmentSubmission) => {
    setSelectedSubId(sub.id);
    setScoreInput(sub.score !== undefined ? String(sub.score) : "90");
    setFeedbackInput(sub.feedback ?? "");
  };

  const handleSaveGrade = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!gradingAssignment || !selectedSubId) return;
    setIsSavingGrade(true);
    try {
      const updated = await api.classes.gradeSubmission(
        tenant.id,
        gradingAssignment.id,
        selectedSubId,
        {
          score: Math.min(100, Math.max(0, Number(scoreInput) || 0)),
          feedback: feedbackInput.trim() || "Well-structured submission.",
        }
      );
      if (updated) {
        setGradingAssignment(updated);
        setAssignments((prev) =>
          prev.map((a) => (a.id === updated.id ? updated : a))
        );
      }
    } finally {
      setIsSavingGrade(false);
    }
  };

  const handleCreateAssignment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    setIsCreating(true);
    try {
      await api.classes.createAssignment(tenant.id, {
        title: newTitle.trim(),
        subject: newSubject,
        gradeLevel: newGrade,
        dueDate: newDueDate,
      });
      setNewTitle("");
      setCreateOpen(false);
      await fetchAssignments();
    } finally {
      setIsCreating(false);
    }
  };

  const handleExportBatch = () => {
    const headers = [
      "Code",
      "Assignment",
      "Subject",
      "Grade",
      "Due Date",
      "Submitted",
      "Total",
      "Graded",
      "Status",
    ];
    const rows = assignments.map((a) => [
      a.code,
      a.title,
      a.subject,
      a.gradeLevel,
      a.dueDate,
      a.submittedCount,
      a.totalStudents,
      a.gradedCount,
      a.status,
    ]);
    const csv = [headers, ...rows]
      .map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(","))
      .join("\n");

    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${tenant.slug}-assignments-report.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const recentlyGraded = useMemo(
    () => assignments.filter((a) => a.status === "GRADED").slice(0, 3),
    [assignments]
  );

  const maxWeeklyCount = Math.max(
    1,
    ...analytics.weeklySubmissions.map((d) => d.count)
  );

  return (
    <PageTransition className="space-y-8 max-w-[1440px] mx-auto">
      {/* Header (Matches Stitch #12) */}
      <FadeIn>
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-5">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-3xl sm:text-4xl font-extrabold text-on-primary-fixed tracking-tight">
              Assignment Tracker
            </h1>
            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-pill bg-surface-container-high text-[11px] font-bold text-on-surface-variant uppercase tracking-wider">
              <span className="w-2 h-2 rounded-full bg-success animate-pulse" />
              System Active
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <SearchInput
              value={searchInput}
              onChange={setSearchInput}
              onDebouncedChange={setDebouncedSearch}
              delay={300}
              isLoading={isLoading}
              variant="pill"
              placeholder="Search assignments, codes, or subjects..."
              className="w-full sm:w-72 bg-surface-container-lowest shadow-ambient h-10"
            />
            <button
              type="button"
              onClick={() => setCreateOpen(true)}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-pill bg-secondary-container text-on-secondary-container font-bold text-sm shadow-md hover:brightness-105 active:scale-95 transition-all"
            >
              <Plus className="w-4 h-4" />
              <span>New Assignment</span>
            </button>
          </div>
        </div>
      </FadeIn>

      {/* 4-Column KPI Stat Grid */}
      <StaggerList className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-6">
        <StaggerItem>
          <div className="bg-surface-container-lowest p-6 rounded-3xl shadow-ambient h-full">
            <p className="text-sm font-medium text-on-surface-variant">
              Active Assignments
            </p>
            <div className="mt-2 flex items-baseline gap-2.5">
              <span className="text-3xl font-extrabold text-primary">
                {kpis.activeCount}
              </span>
              <span className="text-xs font-bold text-on-success-container bg-success-container px-2.5 py-0.5 rounded-pill">
                +3 this week
              </span>
            </div>
          </div>
        </StaggerItem>

        <StaggerItem>
          <div className="bg-surface-container-lowest p-6 rounded-3xl shadow-ambient h-full">
            <p className="text-sm font-medium text-on-surface-variant">
              Pending Submissions
            </p>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="text-3xl font-extrabold text-secondary">
                {kpis.pendingSubmissions}
              </span>
              <span className="text-xs font-semibold text-on-surface-variant">
                Across active classes
              </span>
            </div>
          </div>
        </StaggerItem>

        <StaggerItem>
          <div className="bg-surface-container-lowest p-6 rounded-3xl shadow-ambient h-full">
            <p className="text-sm font-medium text-on-surface-variant">
              Grading Progress
            </p>
            <div className="mt-2 flex items-center gap-4">
              <span className="text-3xl font-extrabold text-primary">
                {kpis.gradingPct}%
              </span>
              <div className="flex-1 h-2 rounded-full bg-surface-container overflow-hidden">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${kpis.gradingPct}%` }}
                  transition={{ duration: 0.55, ease: CURATOR_EASE }}
                  className="h-full rounded-full bg-primary"
                />
              </div>
            </div>
          </div>
        </StaggerItem>

        <StaggerItem>
          <div className="bg-surface-container-lowest p-6 rounded-3xl shadow-ambient h-full">
            <p className="text-sm font-medium text-on-surface-variant">
              Avg. Completion Rate
            </p>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="text-3xl font-extrabold text-on-surface">
                {kpis.completionRate}%
              </span>
              <TrendingUp className="w-4 h-4 text-success" />
            </div>
          </div>
        </StaggerItem>
      </StaggerList>

      {/* Filter Bar: Status Tabs + Dropdowns + Batch Report */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          {/* Status Filter Tabs (All, Pending, Submitted, Graded) */}
          <div
            role="tablist"
            aria-label="Filter assignments by status"
            className="inline-flex items-center p-1 rounded-pill bg-surface-container-lowest shadow-ambient"
          >
            {STATUS_TABS.map((tab) => {
              const active = statusTab === tab.value;
              return (
                <button
                  key={tab.value}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setStatusTab(tab.value)}
                  className={cn(
                    "relative px-4 py-1.5 rounded-pill text-xs font-bold transition-colors",
                    active
                      ? "text-on-primary"
                      : "text-on-surface-variant hover:text-primary"
                  )}
                >
                  {active && (
                    <motion.span
                      layoutId="assignment-status-tab"
                      transition={SNAPPY_SPRING}
                      className="absolute inset-0 rounded-pill bg-primary"
                    />
                  )}
                  <span className="relative z-10">{tab.label}</span>
                </button>
              );
            })}
          </div>

          <select
            aria-label="Filter by grade"
            value={gradeFilter}
            onChange={(e) => setGradeFilter(e.target.value)}
            className="px-4 py-2 rounded-pill bg-surface-container-lowest shadow-ambient text-xs font-bold text-on-surface outline-none cursor-pointer"
          >
            <option value="ALL">All Grades</option>
            <option value="Grade 10">Grade 10</option>
            <option value="Grade 11">Grade 11</option>
            <option value="Grade 12">Grade 12</option>
          </select>

          <select
            aria-label="Filter by subject"
            value={subjectFilter}
            onChange={(e) => setSubjectFilter(e.target.value)}
            className="px-4 py-2 rounded-pill bg-surface-container-lowest shadow-ambient text-xs font-bold text-on-surface outline-none cursor-pointer"
          >
            <option value="ALL">All Subjects</option>
            <option value="History">History</option>
            <option value="Mathematics">Mathematics</option>
            <option value="Literature">Literature</option>
            <option value="Science">Science</option>
            <option value="Computer Science">Computer Science</option>
            <option value="Economics">Economics</option>
          </select>
        </div>

        <button
          type="button"
          onClick={handleExportBatch}
          className="inline-flex items-center gap-2 text-xs font-extrabold text-primary hover:underline self-start lg:self-auto"
        >
          <Download className="w-4 h-4" />
          <span>Generate Batch Report</span>
        </button>
      </div>

      {/* Assignments Table */}
      <section className="bg-surface-container-lowest rounded-3xl shadow-ambient overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-surface-container-low">
                <th className="py-4 px-6 text-[10px] font-extrabold uppercase tracking-widest text-on-surface-variant">
                  Assignment Name
                </th>
                <th className="py-4 px-5 text-[10px] font-extrabold uppercase tracking-widest text-on-surface-variant">
                  Subject
                </th>
                <th className="py-4 px-5 text-[10px] font-extrabold uppercase tracking-widest text-on-surface-variant">
                  Due Date
                </th>
                <th className="py-4 px-5 text-[10px] font-extrabold uppercase tracking-widest text-on-surface-variant">
                  Submission Status
                </th>
                <th className="py-4 px-5 text-[10px] font-extrabold uppercase tracking-widest text-on-surface-variant">
                  Grading Status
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
              {assignments.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="py-12 px-6 text-center text-sm text-on-surface-variant"
                  >
                    No assignments match your current filters.
                  </td>
                </tr>
              ) : (
                assignments.map((asg) => {
                  const subPct =
                    asg.totalStudents > 0
                      ? Math.round((asg.submittedCount / asg.totalStudents) * 100)
                      : 0;
                  const isFullyGraded = asg.status === "GRADED";

                  return (
                    <tr
                      key={asg.id}
                      onClick={() => openGradingDrawer(asg)}
                      className="group hover:bg-surface-container-low/55 transition-colors cursor-pointer"
                    >
                      <td className="py-4 px-6">
                        <p className="text-sm font-bold text-on-surface group-hover:text-primary transition-colors">
                          {asg.title}
                        </p>
                        <p className="text-[11px] font-mono text-on-surface-variant">
                          {asg.code} • {asg.gradeLevel}
                        </p>
                      </td>

                      <td className="py-4 px-5 text-sm font-medium text-on-surface-variant">
                        {asg.subject}
                      </td>

                      <td className="py-4 px-5 text-xs font-semibold text-on-surface-variant whitespace-nowrap">
                        {formatShortDate(asg.dueDate)}
                      </td>

                      <td className="py-4 px-5 min-w-[190px]">
                        <div className="flex items-center gap-3">
                          <span
                            className={cn(
                              "text-xs font-extrabold whitespace-nowrap",
                              isFullyGraded ? "text-success" : "text-primary"
                            )}
                          >
                            {asg.submittedCount}/{asg.totalStudents}
                          </span>
                          <div className="flex-1 h-2 rounded-full bg-surface-container overflow-hidden">
                            <motion.div
                              initial={{ width: 0 }}
                              animate={{ width: `${subPct}%` }}
                              transition={{ duration: 0.5, ease: CURATOR_EASE }}
                              className={cn(
                                "h-full rounded-full",
                                isFullyGraded ? "bg-success" : "bg-primary"
                              )}
                            />
                          </div>
                        </div>
                      </td>

                      <td className="py-4 px-5 whitespace-nowrap">
                        <div className="inline-flex items-center gap-2 text-xs font-bold">
                          <span
                            className={cn(
                              "w-2 h-2 rounded-full",
                              isFullyGraded
                                ? "bg-success"
                                : asg.gradedCount > 0
                                  ? "bg-secondary-container"
                                  : "bg-surface-container-highest"
                            )}
                          />
                          <span
                            className={
                              isFullyGraded
                                ? "text-on-success-container"
                                : asg.gradedCount > 0
                                  ? "text-secondary"
                                  : "text-on-surface-variant"
                            }
                          >
                            {asg.gradedCount}/{asg.submittedCount} graded
                          </span>
                        </div>
                      </td>

                      <td className="py-4 px-6 text-right">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            openGradingDrawer(asg);
                          }}
                          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-pill bg-surface-container-low group-hover:bg-primary group-hover:text-on-primary text-xs font-bold text-on-surface-variant transition-colors"
                        >
                          <ClipboardCheck className="w-3.5 h-3.5" />
                          <span>Grade</span>
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Row 2 Bento: Submission Distribution Chart (8 cols) + Top Classes (4 cols) */}
      <div className="grid grid-cols-12 gap-6 sm:gap-8">
        <section className="col-span-12 lg:col-span-8 bg-surface-container-lowest rounded-3xl p-6 sm:p-8 shadow-ambient space-y-6">
          <div className="flex items-end justify-between gap-4">
            <div>
              <h2 className="text-xl font-extrabold text-on-surface tracking-tight">
                Submission Distribution
              </h2>
              <p className="text-sm text-on-surface-variant mt-0.5">
                Current week activity (Mon – Sun)
              </p>
            </div>
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-on-surface">
              <span className="w-2.5 h-2.5 rounded-full bg-primary" />
              Submissions
            </span>
          </div>

          <div className="h-56 flex items-end justify-between gap-3 sm:gap-5 pt-6 pb-2 border-b border-surface-container-highest">
            {analytics.weeklySubmissions.map((item, idx) => {
              const pct = Math.max(
                14,
                Math.round((item.count / maxWeeklyCount) * 100)
              );
              const isPeak = item.count === maxWeeklyCount;
              const isHovered = hoveredDay === idx;

              return (
                <div
                  key={item.day}
                  onMouseEnter={() => setHoveredDay(idx)}
                  onMouseLeave={() => setHoveredDay(null)}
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
                    {item.count} submissions
                  </div>

                  <div className="w-full flex-1 flex items-end justify-center">
                    <motion.div
                      initial={{ height: 0 }}
                      animate={{ height: `${pct}%` }}
                      transition={{
                        duration: 0.45,
                        delay: idx * 0.04,
                        ease: CURATOR_EASE,
                      }}
                      className={cn(
                        "w-full max-w-[40px] rounded-t-xl transition-colors",
                        isPeak
                          ? "bg-primary shadow-md shadow-primary/20"
                          : isHovered
                            ? "bg-primary/55"
                            : "bg-primary/20"
                      )}
                    />
                  </div>

                  <span
                    className={cn(
                      "text-xs font-bold",
                      isPeak || isHovered
                        ? "text-primary"
                        : "text-on-surface-variant"
                    )}
                  >
                    {item.day}
                  </span>
                </div>
              );
            })}
          </div>
        </section>

        {/* Top Classes Card */}
        <section className="col-span-12 lg:col-span-4 bg-surface-container-lowest rounded-3xl p-6 sm:p-8 shadow-ambient flex flex-col justify-between gap-6">
          <div className="space-y-5">
            <h2 className="text-xl font-extrabold text-on-surface tracking-tight">
              Top Classes
            </h2>

            <div className="space-y-4">
              {analytics.topClasses.map((cls) => (
                <div
                  key={cls.code}
                  className="flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-full bg-primary-fixed text-primary flex items-center justify-center text-xs font-extrabold shrink-0">
                      {cls.code}
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-on-surface truncate">
                        {cls.name}
                      </p>
                      <p className="text-xs text-on-surface-variant">
                        {cls.completionRate}% Completion
                      </p>
                    </div>
                  </div>
                  {cls.trend === "up" ? (
                    <ArrowUp className="w-4 h-4 text-success shrink-0" />
                  ) : cls.trend === "down" ? (
                    <ArrowDown className="w-4 h-4 text-error shrink-0" />
                  ) : (
                    <Minus className="w-4 h-4 text-outline shrink-0" />
                  )}
                </div>
              ))}
            </div>
          </div>
        </section>
      </div>

      {/* Bottom Recently Graded 3-Column Strip (Matches Stitch #12) */}
      {recentlyGraded.length > 0 && (
        <section className="space-y-4">
          <div className="flex items-center justify-between px-1">
            <h2 className="text-xl font-extrabold text-on-surface tracking-tight">
              Recently Graded
            </h2>
            <button
              type="button"
              onClick={() => setStatusTab("GRADED")}
              className="text-xs font-bold text-primary hover:underline"
            >
              View All Records
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {recentlyGraded.map((item) => (
              <div
                key={item.id}
                onClick={() => openGradingDrawer(item)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    openGradingDrawer(item);
                  }
                }}
                className={cn(
                  "bg-surface-container-lowest rounded-3xl p-6 shadow-ambient border-l-4 space-y-4 hover:-translate-y-0.5 transition-all cursor-pointer",
                  item.accentTone === "secondary"
                    ? "border-secondary-container"
                    : item.accentTone === "tertiary"
                      ? "border-tertiary"
                      : "border-primary"
                )}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-base font-extrabold text-on-surface">
                      {item.title}
                    </h3>
                    <p className="text-xs text-on-surface-variant mt-0.5">
                      Graded by {item.gradedBy}
                    </p>
                  </div>
                  <span className="px-2.5 py-1 rounded-pill bg-surface-container text-[10px] font-extrabold font-mono text-on-surface-variant shrink-0">
                    {item.code}
                  </span>
                </div>

                <div className="flex items-center justify-between pt-1">
                  <span className="text-xs font-bold text-on-surface-variant">
                    Avg Score:{" "}
                    <strong className="text-on-surface">
                      {item.avgScore ?? 90}%
                    </strong>
                  </span>
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-primary">
                    <span>View Feedback</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Interactive Grading SlideOver */}
      <SlideOver
        open={Boolean(gradingAssignment)}
        onClose={() => setGradingAssignment(null)}
        title={gradingAssignment?.title}
        description={
          gradingAssignment
            ? `${gradingAssignment.code} • ${gradingAssignment.subject} • ${gradingAssignment.gradedCount}/${gradingAssignment.submittedCount} graded`
            : undefined
        }
      >
        {gradingAssignment && (
          <div className="space-y-6">
            {/* Student Submissions Selector */}
            <div className="space-y-2.5">
              <p className="text-[10px] font-extrabold uppercase tracking-widest text-on-surface-variant">
                Student Submissions
              </p>
              <div className="space-y-2">
                {gradingAssignment.submissions.map((sub) => {
                  const selected = sub.id === selectedSubId;
                  return (
                    <button
                      key={sub.id}
                      type="button"
                      onClick={() => selectSubmission(sub)}
                      className={cn(
                        "w-full p-3.5 rounded-2xl text-left flex items-center justify-between gap-3 transition-colors",
                        selected
                          ? "bg-primary-fixed/70 ring-2 ring-primary/30"
                          : "bg-surface-container-low hover:bg-surface-container"
                      )}
                    >
                      <div>
                        <p className="text-sm font-bold text-on-surface">
                          {sub.studentName}
                        </p>
                        <p className="text-[11px] text-on-surface-variant">
                          {sub.submittedAt}
                        </p>
                      </div>
                      <span
                        className={cn(
                          "px-2.5 py-1 rounded-pill text-[10px] font-extrabold uppercase",
                          sub.status === "GRADED"
                            ? "bg-success-container text-on-success-container"
                            : sub.status === "SUBMITTED"
                              ? "bg-tertiary-fixed text-on-tertiary-fixed"
                              : "bg-surface-container-high text-on-surface-variant"
                        )}
                      >
                        {sub.status === "GRADED" && sub.score !== undefined
                          ? `${sub.score}/${sub.maxScore}`
                          : sub.status}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Grade & Feedback Form */}
            {selectedSubId && (
              <form
                onSubmit={handleSaveGrade}
                className="p-5 rounded-3xl bg-surface-container-low space-y-4"
              >
                <div className="flex items-center justify-between">
                  <p className="text-xs font-extrabold uppercase tracking-wider text-primary">
                    Grade & Feedback
                  </p>
                  <CheckCircle2 className="w-4 h-4 text-primary" />
                </div>

                <div>
                  <label className="block text-xs font-bold text-on-surface-variant mb-1.5">
                    Score (out of 100)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    required
                    value={scoreInput}
                    onChange={(e) => setScoreInput(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-xl bg-surface-container-lowest text-base font-extrabold text-primary outline-none focus:ring-2 focus:ring-primary/25"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-on-surface-variant mb-1.5">
                    Instructor Feedback
                  </label>
                  <textarea
                    rows={3}
                    value={feedbackInput}
                    onChange={(e) => setFeedbackInput(e.target.value)}
                    placeholder="Provide constructive rubric notes for the scholar..."
                    className="w-full px-4 py-2.5 rounded-xl bg-surface-container-lowest text-sm font-medium text-on-surface outline-none focus:ring-2 focus:ring-primary/25 resize-none"
                  />
                </div>

                <button
                  type="submit"
                  disabled={isSavingGrade}
                  className="w-full inline-flex items-center justify-center gap-2 py-3 rounded-pill bg-primary hover:bg-primary-hover text-on-primary text-sm font-bold shadow-md disabled:opacity-60"
                >
                  {isSavingGrade && (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  )}
                  <span>Save Grade</span>
                </button>
              </form>
            )}
          </div>
        )}
      </SlideOver>

      {/* New Assignment SlideOver */}
      <SlideOver
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="New Assignment"
        description={`Publish an assignment to ${tenant.shortName} classes`}
      >
        <form onSubmit={handleCreateAssignment} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-on-surface-variant mb-1.5">
              Assignment Title *
            </label>
            <input
              required
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="e.g., Wave Optics Lab Report"
              className="w-full px-3.5 py-2.5 rounded-xl bg-surface-container text-sm font-medium text-on-surface outline-none focus:ring-2 focus:ring-primary/25"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-on-surface-variant mb-1.5">
                Subject
              </label>
              <select
                value={newSubject}
                onChange={(e) => setNewSubject(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-surface-container text-sm font-bold text-on-surface outline-none"
              >
                <option value="Mathematics">Mathematics</option>
                <option value="Science">Science</option>
                <option value="History">History</option>
                <option value="Literature">Literature</option>
                <option value="Computer Science">Computer Science</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-on-surface-variant mb-1.5">
                Grade Level
              </label>
              <select
                value={newGrade}
                onChange={(e) => setNewGrade(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-surface-container text-sm font-bold text-on-surface outline-none"
              >
                <option value="Grade 10">Grade 10</option>
                <option value="Grade 11">Grade 11</option>
                <option value="Grade 12">Grade 12</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-on-surface-variant mb-1.5">
              Due Date
            </label>
            <input
              type="date"
              required
              value={newDueDate}
              onChange={(e) => setNewDueDate(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-surface-container text-sm font-medium text-on-surface outline-none"
            />
          </div>

          <div className="pt-3 flex justify-end gap-3">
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
              <span>Publish Assignment</span>
            </button>
          </div>
        </form>
      </SlideOver>
    </PageTransition>
  );
}
