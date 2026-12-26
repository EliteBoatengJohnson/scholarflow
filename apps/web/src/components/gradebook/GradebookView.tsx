"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  Award,
  Check,
  Download,
  Loader2,
  Printer,
  TrendingUp,
  Trophy,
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
  computeGradebookMetrics,
  type GradebookEntry,
  type GradebookScores,
  type GradebookStanding,
  type SchoolClass,
} from "@/lib/api";
import { cn } from "@/lib/utils";

export interface GradebookViewProps {
  initialEntries: GradebookEntry[];
  classes: SchoolClass[];
}

type SubjectKey = keyof GradebookScores;

const TERMS = [
  "Term 2 (Jan – Mar)",
  "Term 1 (Sep – Dec)",
  "Final Academic Year",
];

const SUBJECT_COLUMNS: { key: SubjectKey; label: string; colorClass: string }[] =
  [
    { key: "mathematics", label: "Mathematics", colorClass: "bg-primary" },
    { key: "english", label: "English", colorClass: "bg-secondary-container" },
    { key: "science", label: "Science", colorClass: "bg-tertiary-fixed-dim" },
    { key: "history", label: "History", colorClass: "bg-primary-container" },
  ];

const STANDING_PILL: Record<GradebookStanding, { label: string; cls: string }> =
  {
    EXCELLENT: {
      label: "Excellent",
      cls: "bg-primary-fixed text-on-primary-fixed",
    },
    PASSING: {
      label: "Passing",
      cls: "bg-surface-container-high text-on-surface-variant",
    },
    AT_RISK: {
      label: "At Risk",
      cls: "bg-error-container text-on-error-container",
    },
  };

export function GradebookView({ initialEntries, classes }: GradebookViewProps) {
  const { tenant, tenantHref } = useTenant();

  const [entries, setEntries] = useState<GradebookEntry[]>(initialEntries);
  const [isLoading, setIsLoading] = useState(false);

  // Filters
  const [classId, setClassId] = useState("ALL");
  const [subjectFocus, setSubjectFocus] = useState<"ALL" | SubjectKey>("ALL");
  const [term, setTerm] = useState(TERMS[0]);
  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");

  // Inline edit persistence feedback
  const [savingEntryId, setSavingEntryId] = useState<string | null>(null);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const [awardsOpen, setAwardsOpen] = useState(false);

  const isFirstMount = useRef(true);

  const fetchEntries = useCallback(async () => {
    setIsLoading(true);
    try {
      const next = await api.gradebook.listGradebookEntries(tenant.id, {
        classId,
        term,
        search: debouncedSearch,
      });
      setEntries(next);
    } finally {
      setIsLoading(false);
    }
  }, [tenant.id, classId, term, debouncedSearch]);

  useEffect(() => {
    if (isFirstMount.current) {
      isFirstMount.current = false;
      return;
    }
    void fetchEntries();
  }, [fetchEntries]);

  /**
   * Live inline score change — recalculates average, GPA, and standing immediately
   * and persists asynchronously via `gradebookService.updateStudentScores`.
   */
  const handleInlineScoreChange = (
    entryId: string,
    subjectKey: SubjectKey,
    rawVal: string
  ) => {
    const parsed = Math.min(100, Math.max(0, Number(rawVal) || 0));

    setEntries((prev) =>
      prev.map((entry) => {
        if (entry.id !== entryId) return entry;
        const nextScores: GradebookScores = {
          ...entry.scores,
          [subjectKey]: parsed,
        };
        const computed = computeGradebookMetrics(nextScores);
        return {
          ...entry,
          scores: nextScores,
          ...computed,
        };
      })
    );
  };

  const handleCommitScore = async (entry: GradebookEntry) => {
    setSavingEntryId(entry.id);
    try {
      await api.gradebook.updateStudentScores(
        tenant.id,
        entry.id,
        entry.scores
      );
      setSavedNotice(`Updated ${entry.studentName} (GPA ${entry.gpa.toFixed(2)})`);
      setTimeout(() => setSavedNotice(null), 2200);
    } finally {
      setSavingEntryId(null);
    }
  };

  const summary = useMemo(() => {
    const count = Math.max(1, entries.length);
    const classAverage =
      entries.length > 0
        ? Number(
            (entries.reduce((s, e) => s + e.average, 0) / count).toFixed(1)
          )
        : 84.2;

    const sortedByGpa = [...entries].sort((a, b) => b.gpa - a.gpa);
    const topPerformer = sortedByGpa[0] ?? null;

    const passingCount = entries.filter((e) => e.status !== "AT_RISK").length;
    const graduationReadiness =
      entries.length > 0 ? Math.round((passingCount / entries.length) * 100) : 92;

    const subjectMix = SUBJECT_COLUMNS.map((col) => {
      const avg =
        entries.length > 0
          ? Math.round(
              entries.reduce((s, e) => s + e.scores[col.key], 0) /
                entries.length
            )
          : 82;
      return { ...col, avg };
    });

    const honorsCandidates = entries.filter((e) => e.status === "EXCELLENT");

    return {
      classAverage,
      topPerformer,
      graduationReadiness,
      subjectMix,
      honorsCandidates,
    };
  }, [entries]);

  const handleExportCsv = () => {
    const headers = [
      "Student",
      "Admission ID",
      "Class",
      "Mathematics",
      "English",
      "Science",
      "History",
      "GPA",
      "Status",
    ];
    const rows = entries.map((e) => [
      e.studentName,
      e.admissionNumber,
      e.className,
      e.scores.mathematics,
      e.scores.english,
      e.scores.science,
      e.scores.history,
      e.gpa.toFixed(2),
      e.status,
    ]);
    const csv = [headers, ...rows]
      .map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(","))
      .join("\n");

    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${tenant.slug}-gradebook.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const visibleSubjects =
    subjectFocus === "ALL"
      ? SUBJECT_COLUMNS
      : SUBJECT_COLUMNS.filter((c) => c.key === subjectFocus);

  return (
    <PageTransition className="space-y-8 max-w-[1440px] mx-auto">
      {/* Header (Matches Stitch #14) */}
      <FadeIn>
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl sm:text-4xl font-extrabold text-primary tracking-tight">
              Gradebook
            </h1>
            <p className="text-on-surface-variant font-medium mt-1">
              Academic Year {tenant.academicYear} • {term} • Click any score
              cell to edit inline
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {savedNotice && (
              <span className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-pill bg-success-container text-on-success-container text-xs font-bold">
                <Check className="w-3.5 h-3.5" />
                {savedNotice}
              </span>
            )}
            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-2 bg-surface-container-lowest text-primary font-bold px-5 py-2.5 rounded-pill shadow-ambient hover:bg-surface-container-low transition-colors text-sm"
            >
              <Download className="w-4 h-4" />
              <span>Export Gradebook</span>
            </button>
            <Link
              href={tenantHref("analytics/subjects")}
              className="inline-flex items-center gap-2 bg-secondary-container text-on-secondary-container font-bold px-5 py-2.5 rounded-pill shadow-md hover:brightness-105 transition-all text-sm"
            >
              <TrendingUp className="w-4 h-4" />
              <span>Subject Analytics</span>
            </Link>
          </div>
        </div>
      </FadeIn>

      {/* 3-Column Live Summary Bento Cards */}
      <StaggerList className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <StaggerItem>
          <div className="bg-surface-container-lowest p-6 rounded-3xl shadow-ambient flex items-center justify-between h-full">
            <div>
              <p className="text-[11px] font-extrabold uppercase tracking-widest text-on-surface-variant">
                Class Average
              </p>
              <p className="text-4xl font-black text-primary mt-1">
                {summary.classAverage}%
              </p>
              <p className="text-xs font-bold text-secondary mt-2 inline-flex items-center gap-1">
                <TrendingUp className="w-3.5 h-3.5" />
                <span>+2.4% from last term</span>
              </p>
            </div>
            <div className="w-16 h-16 rounded-full border-4 border-primary-fixed flex items-center justify-center text-primary">
              <TrendingUp className="w-7 h-7" />
            </div>
          </div>
        </StaggerItem>

        <StaggerItem>
          <div className="bg-surface-container-lowest p-6 rounded-3xl shadow-ambient h-full flex flex-col justify-between">
            <p className="text-[11px] font-extrabold uppercase tracking-widest text-on-surface-variant">
              Top Performer
            </p>
            {summary.topPerformer ? (
              <div className="flex items-center gap-3.5 mt-3">
                <StudentAvatar
                  name={summary.topPerformer.studentName}
                  size="md"
                />
                <div className="min-w-0">
                  <p className="text-sm font-extrabold text-on-surface truncate">
                    {summary.topPerformer.studentName}
                  </p>
                  <p className="text-xs font-semibold text-on-surface-variant">
                    GPA: {summary.topPerformer.gpa.toFixed(2)} (A+)
                  </p>
                </div>
                <span className="ml-auto px-3 py-1 rounded-pill bg-tertiary-fixed text-on-tertiary-fixed text-[10px] font-extrabold uppercase shrink-0">
                  Gold Star
                </span>
              </div>
            ) : (
              <p className="text-sm text-on-surface-variant mt-3">
                No students in filter
              </p>
            )}
          </div>
        </StaggerItem>

        <StaggerItem>
          <div className="bg-primary-gradient p-6 rounded-3xl text-on-primary shadow-floating relative overflow-hidden h-full">
            <div className="relative z-10">
              <p className="text-[11px] font-extrabold uppercase tracking-widest opacity-80">
                Graduation Readiness
              </p>
              <p className="text-4xl font-black mt-1">
                {summary.graduationReadiness}%
              </p>
              <p className="text-sm opacity-90 mt-1">On track for success</p>
            </div>
            <Award className="w-24 h-24 absolute -right-4 -bottom-4 opacity-15" />
          </div>
        </StaggerItem>
      </StaggerList>

      {/* Filter Bar (Class + Subject + Term + Debounced Search + Print) */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <select
            aria-label="Filter by class"
            value={classId}
            onChange={(e) => setClassId(e.target.value)}
            className="px-4 py-2.5 rounded-pill bg-surface-container-lowest shadow-ambient text-xs font-bold text-on-surface outline-none cursor-pointer"
          >
            <option value="ALL">All Classes</option>
            {classes.map((cls) => (
              <option key={cls.id} value={cls.id}>
                {cls.name}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by subject column"
            value={subjectFocus}
            onChange={(e) =>
              setSubjectFocus(e.target.value as "ALL" | SubjectKey)
            }
            className="px-4 py-2.5 rounded-pill bg-surface-container-lowest shadow-ambient text-xs font-bold text-on-surface outline-none cursor-pointer"
          >
            <option value="ALL">All Subjects</option>
            {SUBJECT_COLUMNS.map((c) => (
              <option key={c.key} value={c.key}>
                {c.label}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by academic term"
            value={term}
            onChange={(e) => setTerm(e.target.value)}
            className="px-4 py-2.5 rounded-pill bg-surface-container-lowest shadow-ambient text-xs font-bold text-on-surface outline-none cursor-pointer"
          >
            {TERMS.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-2.5">
          <SearchInput
            value={searchInput}
            onChange={setSearchInput}
            onDebouncedChange={setDebouncedSearch}
            delay={300}
            isLoading={isLoading}
            variant="pill"
            placeholder="Search student name or ID..."
            className="w-full sm:w-64 bg-surface-container-lowest shadow-ambient h-10"
          />
          <button
            type="button"
            onClick={() => window.print()}
            aria-label="Print gradebook"
            className="w-10 h-10 rounded-full bg-surface-container-lowest shadow-ambient hover:bg-surface-container flex items-center justify-center text-on-surface-variant transition-colors shrink-0"
          >
            <Printer className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Inline Editable Gradebook Table */}
      <section className="bg-surface-container-lowest rounded-3xl shadow-ambient overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-surface-container-low">
                <th className="py-4 px-6 text-[10px] font-extrabold uppercase tracking-widest text-on-surface-variant">
                  Student & ID
                </th>
                {visibleSubjects.map((col) => (
                  <th
                    key={col.key}
                    className="py-4 px-4 text-center text-[10px] font-extrabold uppercase tracking-widest text-on-surface-variant"
                  >
                    {col.label}
                  </th>
                ))}
                <th className="py-4 px-5 text-center text-[10px] font-extrabold uppercase tracking-widest text-on-surface-variant">
                  GPA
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
              {entries.length === 0 ? (
                <tr>
                  <td
                    colSpan={visibleSubjects.length + 3}
                    className="py-12 px-6 text-center text-sm text-on-surface-variant"
                  >
                    No students match the current gradebook filter.
                  </td>
                </tr>
              ) : (
                entries.map((entry) => {
                  const pill = STANDING_PILL[entry.status];
                  return (
                    <tr
                      key={entry.id}
                      className="hover:bg-surface-container-low/50 transition-colors"
                    >
                      <td className="py-4 px-6">
                        <Link
                          href={tenantHref(`students/${entry.studentId}`)}
                          className="flex items-center gap-3 group"
                        >
                          <StudentAvatar name={entry.studentName} size="sm" />
                          <div>
                            <p className="text-sm font-bold text-on-surface group-hover:text-primary transition-colors">
                              {entry.studentName}
                            </p>
                            <p className="text-[11px] font-mono text-on-surface-variant">
                              ID: {entry.admissionNumber}
                            </p>
                          </div>
                        </Link>
                      </td>

                      {visibleSubjects.map((col) => {
                        const val = entry.scores[col.key];
                        const isLow = val < 50;
                        return (
                          <td key={col.key} className="py-3 px-4 text-center">
                            <input
                              type="number"
                              min={0}
                              max={100}
                              aria-label={`${entry.studentName} ${col.label} score`}
                              value={val}
                              onChange={(e) =>
                                handleInlineScoreChange(
                                  entry.id,
                                  col.key,
                                  e.target.value
                                )
                              }
                              onBlur={() => void handleCommitScore(entry)}
                              onKeyDown={(e) => {
                                if (e.key === "Enter") {
                                  (e.target as HTMLInputElement).blur();
                                }
                              }}
                              className={cn(
                                "w-16 text-center py-1.5 px-2 rounded-xl text-sm font-bold outline-none transition-all",
                                "bg-transparent hover:bg-surface-container focus:bg-surface-container-lowest focus:ring-2 focus:ring-primary/30",
                                isLow
                                  ? "text-error font-extrabold"
                                  : "text-on-surface"
                              )}
                            />
                          </td>
                        );
                      })}

                      <td className="py-4 px-5 text-center">
                        <div className="inline-flex items-center gap-1.5">
                          <span
                            className={cn(
                              "text-sm font-extrabold",
                              entry.status === "EXCELLENT"
                                ? "text-primary"
                                : entry.status === "AT_RISK"
                                  ? "text-error"
                                  : "text-on-surface"
                            )}
                          >
                            {entry.gpa.toFixed(2)}
                          </span>
                          {savingEntryId === entry.id && (
                            <Loader2 className="w-3 h-3 animate-spin text-primary" />
                          )}
                        </div>
                      </td>

                      <td className="py-4 px-6 text-right">
                        <span
                          className={cn(
                            "inline-flex px-3 py-1 rounded-pill text-[10px] font-extrabold uppercase tracking-wider whitespace-nowrap",
                            pill.cls
                          )}
                        >
                          {pill.label}
                        </span>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        <div className="px-6 py-4 bg-surface-container-low/50 text-xs font-medium text-on-surface-variant">
          Showing {entries.length} scholar{entries.length === 1 ? "" : "s"} •
          Edit any score cell and press Enter or blur to auto-recalculate GPA &
          save.
        </div>
      </section>

      {/* Bottom 2-Column Bento: Subject Performance Mix + Academic Awards Due */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="bg-surface-container-lowest rounded-3xl p-6 sm:p-8 shadow-ambient space-y-5">
          <h2 className="text-lg font-extrabold text-on-surface">
            Subject Performance Mix
          </h2>

          <div className="space-y-4">
            {summary.subjectMix.map((item) => (
              <div key={item.key} className="space-y-1.5">
                <div className="flex items-center justify-between text-xs font-extrabold">
                  <span className="uppercase tracking-wider text-on-surface-variant">
                    {item.label}
                  </span>
                  <span className="text-primary">{item.avg}%</span>
                </div>
                <div className="w-full h-2.5 rounded-full bg-surface-container overflow-hidden">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${item.avg}%` }}
                    transition={{ duration: 0.5, ease: CURATOR_EASE }}
                    className={cn("h-full rounded-full", item.colorClass)}
                  />
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="bg-surface-container-lowest rounded-3xl p-6 sm:p-8 shadow-ambient flex flex-col items-center justify-center text-center space-y-4">
          <div className="w-14 h-14 rounded-full bg-secondary-fixed text-secondary flex items-center justify-center">
            <Trophy className="w-7 h-7" />
          </div>
          <div className="space-y-1.5 max-w-sm">
            <h2 className="text-xl font-extrabold text-on-surface">
              Academic Awards Due
            </h2>
            <p className="text-sm text-on-surface-variant">
              <strong>{summary.honorsCandidates.length}</strong> scholars have
              maintained an &apos;Excellent&apos; GPA standing and qualify for
              Honors certification.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setAwardsOpen(true)}
            className="w-full max-w-xs py-3 rounded-pill bg-secondary-container text-on-secondary-container font-bold text-sm hover:brightness-105 active:scale-95 transition-all shadow-md"
          >
            Review Candidates
          </button>
        </section>
      </div>

      {/* Honors Candidates SlideOver */}
      <SlideOver
        open={awardsOpen}
        onClose={() => setAwardsOpen(false)}
        title="Honors Certification Candidates"
        description={`${summary.honorsCandidates.length} scholars achieving 3.50+ GPA`}
      >
        <div className="space-y-3">
          {summary.honorsCandidates.map((cand) => (
            <Link
              key={cand.id}
              href={tenantHref(`students/${cand.studentId}`)}
              onClick={() => setAwardsOpen(false)}
              className="flex items-center justify-between p-4 rounded-2xl bg-surface-container-low hover:bg-primary-fixed/40 transition-colors"
            >
              <div className="flex items-center gap-3">
                <StudentAvatar name={cand.studentName} size="sm" />
                <div>
                  <p className="text-sm font-bold text-on-surface">
                    {cand.studentName}
                  </p>
                  <p className="text-xs text-on-surface-variant">
                    {cand.className}
                  </p>
                </div>
              </div>
              <span className="px-3 py-1 rounded-pill bg-tertiary-fixed text-on-tertiary-fixed text-xs font-extrabold">
                GPA {cand.gpa.toFixed(2)}
              </span>
            </Link>
          ))}
        </div>
      </SlideOver>
    </PageTransition>
  );
}
