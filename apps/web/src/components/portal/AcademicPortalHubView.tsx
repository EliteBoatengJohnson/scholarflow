"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  Award,
  BadgeCheck,
  BookOpen,
  Calculator,
  CalendarCheck,
  CheckCircle2,
  ClipboardList,
  Clock,
  Download,
  FilePenLine,
  FileQuestion,
  FlaskConical,
  Library,
  MessageSquare,
  Quote,
  Star,
  UserCheck,
} from "lucide-react";
import { useTenant } from "@/contexts/TenantProvider";
import { usePortalWard } from "@/contexts/PortalWardProvider";
import { SearchInput } from "@/components/ui/SearchInput";
import {
  FadeIn,
  PageTransition,
  SlideOver,
  StaggerItem,
  StaggerList,
} from "@/components/motion";
import { cn } from "@/lib/utils";

type AcademicSectionKey =
  | "Grades"
  | "Attendance"
  | "Syllabus"
  | "Homework"
  | "Exams"
  | "Library";

const SECTIONS: {
  key: AcademicSectionKey;
  label: string;
  icon: typeof Star;
  wellClass: string;
  iconClass: string;
}[] = [
  {
    key: "Grades",
    label: "Grades",
    icon: Star,
    wellClass: "bg-primary/10",
    iconClass: "text-primary",
  },
  {
    key: "Attendance",
    label: "Attendance",
    icon: CalendarCheck,
    wellClass: "bg-secondary-container/15",
    iconClass: "text-secondary-container",
  },
  {
    key: "Syllabus",
    label: "Syllabus",
    icon: ClipboardList,
    wellClass: "bg-tertiary-fixed-dim/25",
    iconClass: "text-tertiary",
  },
  {
    key: "Homework",
    label: "Homework",
    icon: FilePenLine,
    wellClass: "bg-primary-container/10",
    iconClass: "text-primary-container",
  },
  {
    key: "Exams",
    label: "Exams",
    icon: FileQuestion,
    wellClass: "bg-error-container/50",
    iconClass: "text-error",
  },
  {
    key: "Library",
    label: "Library",
    icon: Library,
    wellClass: "bg-surface-container-highest",
    iconClass: "text-outline",
  },
];

export function AcademicPortalHubView() {
  const searchParams = useSearchParams();
  const { tenant, tenantHref } = useTenant();
  const { wards, activeWard, setActiveWardId, loading, markNextDueReviewed } =
    usePortalWard();

  const [selectedSection, setSelectedSection] =
    useState<AcademicSectionKey | null>(null);
  const [nextDueOpen, setNextDueOpen] = useState(false);
  const [markingReviewed, setMarkingReviewed] = useState(false);
  const [selectedTerm, setSelectedTerm] = useState("Semester 2 (Current)");
  const [toast, setToast] = useState<string | null>(null);

  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");

  useEffect(() => {
    const param = searchParams.get("section");
    if (
      param &&
      SECTIONS.some((s) => s.key.toLowerCase() === param.toLowerCase())
    ) {
      const matched = SECTIONS.find(
        (s) => s.key.toLowerCase() === param.toLowerCase()
      );
      if (matched) setSelectedSection(matched.key);
    }
  }, [searchParams]);

  const filteredActivities = useMemo(() => {
    if (!activeWard) return [];
    const q = debouncedSearch.trim().toLowerCase();
    if (!q) return activeWard.recentActivity;
    return activeWard.recentActivity.filter(
      (item) =>
        item.title.toLowerCase().includes(q) ||
        item.subtitle.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q)
    );
  }, [activeWard, debouncedSearch]);

  const handleMarkReviewed = async () => {
    setMarkingReviewed(true);
    try {
      await markNextDueReviewed();
    } finally {
      setMarkingReviewed(false);
    }
  };

  const handleDownloadPdfReport = () => {
    if (!activeWard) return;
    const lines = [
      `${tenant.name} — OFFICIAL SEMESTER REPORT CARD`,
      `Student: ${activeWard.fullName} (${activeWard.gradeSection}) | ID: ${activeWard.admissionNumber}`,
      `Term: ${selectedTerm} | ${activeWard.principalRemarks.generatedDateLabel}`,
      `Final GPA: ${activeWard.gpa.toFixed(2)} (${activeWard.principalRemarks.honorRollBadge}) | Overall Rank: ${activeWard.classStanding} | Attendance: ${activeWard.attendanceRate}%`,
      "",
      "SUBJECT PERFORMANCE & FACULTY REMARKS:",
      ...activeWard.subjects.map(
        (s) =>
          `• ${s.subject} (${s.courseTitle}) — ${s.letterGrade} (${s.score}/100) — ${s.teacherName}\n  "${s.teacherRemark ?? "Consistent progress throughout the term."}"`
      ),
      "",
      "PRINCIPAL'S GENERAL REMARKS:",
      `"${activeWard.principalRemarks.remarks}"`,
      `— ${activeWard.principalRemarks.principalName}, ${activeWard.principalRemarks.principalTitle}`,
    ];
    const blob = new Blob([lines.join("\n")], {
      type: "text/plain;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${activeWard.firstName.toLowerCase()}-semester-report-card.txt`;
    a.click();
    URL.revokeObjectURL(url);
    setToast(`Downloaded ${activeWard.firstName}'s Semester Report Card.`);
    setTimeout(() => setToast(null), 3000);
  };

  if (loading || !activeWard) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-12 w-72 rounded-2xl bg-surface-container" />
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 h-52 rounded-card-lg bg-surface-container" />
          <div className="lg:col-span-5 h-52 rounded-card-lg bg-surface-container" />
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-8 h-96 rounded-card-lg bg-surface-container" />
          <div className="lg:col-span-4 h-96 rounded-card-lg bg-surface-container" />
        </div>
      </div>
    );
  }

  return (
    <PageTransition>
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            className="fixed top-20 right-6 z-50 flex items-center gap-2 px-4 py-3 rounded-full bg-inverse-surface text-inverse-on-surface text-xs font-bold shadow-floating"
          >
            <CheckCircle2 className="w-4 h-4 text-success shrink-0" />
            <span>{toast}</span>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="space-y-8">
        {/* Header Row */}
        <FadeIn>
          <section className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-on-surface-variant">
                Reporting for {activeWard.fullName} • {activeWard.gradeSection}
              </p>
              <h1 className="text-3xl lg:text-4xl font-extrabold text-primary tracking-tight mt-1">
                Academic Hub &amp; Report Card
              </h1>
              <p className="text-on-surface-variant text-sm mt-1.5">
                Track upcoming coursework, semester grades, faculty remarks, and
                curriculum milestones.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              {wards.length > 1 && (
                <div className="inline-flex bg-surface-container rounded-full p-1 gap-1">
                  {wards.map((ward) => {
                    const selected = ward.id === activeWard.id;
                    return (
                      <button
                        key={ward.id}
                        type="button"
                        onClick={() => setActiveWardId(ward.id)}
                        className={cn(
                          "px-4 py-2 rounded-full text-xs font-bold transition-all",
                          selected
                            ? "bg-surface-container-lowest text-primary shadow-sm"
                            : "text-on-surface-variant hover:text-primary"
                        )}
                      >
                        {ward.firstName}
                      </button>
                    );
                  })}
                </div>
              )}

              <Link
                href={tenantHref("portal/report-card")}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-surface-container-lowest hover:bg-surface-container text-primary text-xs font-bold shadow-ambient transition-colors"
              >
                <Award className="w-4 h-4" />
                <span>Full Report Card</span>
              </Link>

              <button
                type="button"
                onClick={handleDownloadPdfReport}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-secondary-container hover:bg-secondary-container/90 text-on-secondary text-xs font-extrabold shadow-lg shadow-secondary-container/20 active:scale-95 transition-all"
              >
                <Download className="w-4 h-4" />
                <span>Download PDF Report</span>
              </button>
            </div>
          </section>
        </FadeIn>

        {/* Top 12-Col Hero Row: Next Due (#23) + Semester Final GPA Summary (#25) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Next Due Hero Card */}
          <FadeIn delay={0.04} className="lg:col-span-7">
            <div className="h-full relative overflow-hidden bg-primary-gradient rounded-card-lg p-6 sm:p-8 text-on-primary shadow-floating flex flex-col justify-between">
              <div className="pointer-events-none absolute -right-10 -top-10 w-44 h-44 bg-secondary-container/25 rounded-full blur-2xl" />
              <div className="relative z-10">
                <div className="flex flex-wrap items-center gap-2.5 mb-4">
                  <span className="bg-white/20 backdrop-blur-md px-3 py-1 rounded-full text-[10px] font-bold tracking-widest uppercase">
                    Next Due
                  </span>
                  <span className="text-on-primary/85 text-xs font-medium flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5" />
                    {activeWard.nextDue.dueLabel}
                  </span>
                  {activeWard.nextDue.reviewed && (
                    <span className="ml-auto inline-flex items-center gap-1 bg-success-container text-success px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase">
                      <CheckCircle2 className="w-3 h-3" />
                      Parent Reviewed
                    </span>
                  )}
                </div>

                <h2 className="text-2xl sm:text-3xl font-extrabold leading-tight max-w-xl">
                  {activeWard.nextDue.title}
                </h2>
                <p className="text-xs sm:text-sm text-on-primary/80 mt-2 max-w-xl">
                  {activeWard.nextDue.subject} • Assigned by{" "}
                  {activeWard.nextDue.teacherName}
                </p>
              </div>

              <div className="relative z-10 flex items-center justify-between mt-7 gap-4">
                <div className="flex items-center gap-3">
                  <div className="flex -space-x-2">
                    <div className="w-9 h-9 rounded-full border-2 border-primary bg-surface-container-lowest text-primary text-xs font-extrabold flex items-center justify-center">
                      {activeWard.nextDue.teacherInitials}
                    </div>
                    <div className="w-9 h-9 rounded-full border-2 border-primary bg-secondary-container text-on-secondary text-[11px] font-extrabold flex items-center justify-center">
                      {activeWard.nextDue.studentInitials}
                    </div>
                  </div>
                  <span className="text-xs text-on-primary/75 hidden sm:inline">
                    {activeWard.nextDue.deliverables.length} deliverables
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => setNextDueOpen(true)}
                  className="bg-surface-container-lowest text-primary px-6 py-2.5 rounded-full text-sm font-bold shadow-sm hover:bg-primary-fixed active:scale-95 transition-all"
                >
                  View Details
                </button>
              </div>
            </div>
          </FadeIn>

          {/* Semester Report Card GPA + Rank + Attendance (#25) */}
          <FadeIn delay={0.07} className="lg:col-span-5">
            <div className="h-full bg-surface-container-lowest p-6 sm:p-7 rounded-card-lg shadow-ambient flex flex-col justify-between gap-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-on-surface-variant">
                    {activeWard.principalRemarks.termLabel}
                  </p>
                  <p className="text-5xl font-black text-primary tracking-tight mt-1.5">
                    {activeWard.gpa.toFixed(2)}
                  </p>
                </div>
                <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-primary-fixed text-on-primary-fixed text-[11px] font-extrabold tracking-wider uppercase">
                  <Award className="w-3.5 h-3.5 text-primary" />
                  {activeWard.principalRemarks.honorRollBadge}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3.5">
                <div className="p-4 rounded-2xl bg-surface-container-low">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-on-surface-variant">
                    Overall Rank
                  </p>
                  <p className="text-2xl font-black text-primary mt-1">
                    {activeWard.classStanding}
                  </p>
                </div>
                <div className="p-4 rounded-2xl bg-surface-container-low">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-on-surface-variant">
                    Attendance
                  </p>
                  <p className="text-2xl font-black text-secondary mt-1">
                    {activeWard.attendanceRate}%
                  </p>
                </div>
              </div>

              <p className="text-[11px] text-outline">
                Report generated on{" "}
                {activeWard.principalRemarks.generatedDateLabel}
              </p>
            </div>
          </FadeIn>
        </div>

        {/* Full-Width 6 Academic Sections Bar (#23) */}
        <section>
          <div className="flex justify-between items-end mb-4 px-1">
            <h2 className="text-base font-extrabold text-on-surface">
              Academic Sections
            </h2>
            <button
              type="button"
              onClick={() => setSelectedSection("Grades")}
              className="text-primary text-xs font-bold hover:underline"
            >
              Quick Inspector
            </button>
          </div>

          <StaggerList className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
            {SECTIONS.map((sec) => {
              const Icon = sec.icon;
              return (
                <StaggerItem key={sec.key}>
                  <motion.button
                    whileTap={{ scale: 0.96 }}
                    type="button"
                    onClick={() => setSelectedSection(sec.key)}
                    className="w-full bg-surface-container-lowest p-5 rounded-card-lg flex flex-col items-center justify-center gap-3 text-center shadow-ambient hover:-translate-y-0.5 transition-transform"
                  >
                    <div
                      className={cn(
                        "w-12 h-12 rounded-full flex items-center justify-center",
                        sec.wellClass
                      )}
                    >
                      <Icon className={cn("w-6 h-6", sec.iconClass)} />
                    </div>
                    <span className="text-xs font-bold text-on-surface">
                      {sec.label}
                    </span>
                  </motion.button>
                </StaggerItem>
              );
            })}
          </StaggerList>
        </section>

        {/* Bottom 12-Col Split: Semester Report Card Subject Performance (8) + Principal Remarks & Activity (4) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left 8 Cols: Subject Report Card (#25) */}
          <FadeIn delay={0.1} className="lg:col-span-8 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-1">
              <div>
                <h2 className="text-xl font-extrabold text-primary">
                  Academic Performance
                </h2>
                <p className="text-xs text-on-surface-variant">
                  {activeWard.subjects.length} Subjects • Official faculty
                  evaluations &amp; score breakdown
                </p>
              </div>

              <div className="inline-flex bg-surface-container rounded-full p-1 gap-1 self-start">
                {["Semester 2 (Current)", "Semester 1"].map((term) => (
                  <button
                    key={term}
                    type="button"
                    onClick={() => setSelectedTerm(term)}
                    className={cn(
                      "px-3.5 py-1.5 rounded-full text-xs font-bold transition-colors",
                      selectedTerm === term
                        ? "bg-surface-container-lowest text-primary shadow-sm"
                        : "text-on-surface-variant hover:text-primary"
                    )}
                  >
                    {term}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-4">
              {activeWard.subjects.map((sub) => {
                const displayScore =
                  selectedTerm === "Semester 1"
                    ? Math.max(78, sub.score - 2)
                    : sub.score;

                const borderClass =
                  sub.tone === "primary"
                    ? "border-primary"
                    : sub.tone === "secondary"
                    ? "border-secondary-container"
                    : sub.tone === "tertiary"
                    ? "border-tertiary"
                    : "border-outline";

                const Icon =
                  sub.iconKey === "math"
                    ? Calculator
                    : sub.iconKey === "science"
                    ? FlaskConical
                    : BookOpen;

                return (
                  <div
                    key={sub.id}
                    className={cn(
                      "bg-surface-container-lowest p-6 rounded-card-lg shadow-ambient border-l-4 space-y-4",
                      borderClass
                    )}
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div className="flex items-center gap-3.5 min-w-0">
                        <div className="w-11 h-11 rounded-2xl bg-primary/5 flex items-center justify-center shrink-0">
                          <Icon className="w-5 h-5 text-primary" />
                        </div>
                        <div className="min-w-0">
                          <h3 className="text-base font-extrabold text-on-surface truncate">
                            {sub.subject}
                          </h3>
                          <p className="text-xs text-on-surface-variant truncate">
                            {sub.courseTitle} • {sub.teacherName}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-4 sm:text-right shrink-0">
                        <div className="w-28 hidden sm:block">
                          <div className="h-2 rounded-full bg-surface-container-highest overflow-hidden">
                            <div
                              className="h-full rounded-full bg-primary"
                              style={{ width: `${displayScore}%` }}
                            />
                          </div>
                        </div>
                        <div>
                          <p className="text-2xl font-black text-primary leading-none">
                            {sub.letterGrade}
                          </p>
                          <p className="text-[11px] font-bold text-on-surface-variant mt-1">
                            {displayScore}/100
                          </p>
                        </div>
                      </div>
                    </div>

                    {sub.teacherRemark && (
                      <div className="bg-surface-container-low/90 p-4 rounded-2xl">
                        <p className="text-sm text-on-surface-variant italic leading-relaxed">
                          &ldquo;{sub.teacherRemark}&rdquo;
                        </p>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </FadeIn>

          {/* Right 4 Cols: Principal's Remarks (#25) + Recent Activity (#23) */}
          <div className="lg:col-span-4 space-y-6">
            {/* Principal's General Remarks */}
            <FadeIn delay={0.12}>
              <div className="bg-tertiary-fixed/70 p-6 rounded-card-lg space-y-4">
                <div className="flex items-center gap-2 text-on-tertiary-fixed">
                  <Quote className="w-4 h-4 shrink-0" />
                  <h3 className="text-xs font-extrabold uppercase tracking-[0.14em]">
                    Principal&apos;s General Remarks
                  </h3>
                </div>

                <p className="text-sm text-on-tertiary-fixed leading-relaxed font-medium">
                  {activeWard.principalRemarks.remarks}
                </p>

                <div className="pt-2 flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-tertiary text-on-tertiary flex items-center justify-center text-xs font-extrabold shrink-0">
                    {activeWard.principalRemarks.principalInitials}
                  </div>
                  <div>
                    <p className="text-sm font-extrabold text-on-tertiary-fixed">
                      {activeWard.principalRemarks.principalName}
                    </p>
                    <p className="text-xs text-on-tertiary-fixed-variant">
                      {activeWard.principalRemarks.principalTitle}
                    </p>
                  </div>
                </div>
              </div>
            </FadeIn>

            {/* Recent Activity with Debounced Search */}
            <FadeIn delay={0.14}>
              <div className="bg-surface-container-lowest p-6 rounded-card-lg shadow-ambient space-y-4">
                <div className="space-y-3">
                  <h3 className="text-base font-extrabold text-on-surface">
                    Recent Activity
                  </h3>
                  <SearchInput
                    value={searchInput}
                    onChange={setSearchInput}
                    onDebouncedChange={setDebouncedSearch}
                    placeholder="Filter activity..."
                    variant="pill"
                    className="w-full h-10"
                  />
                </div>

                {filteredActivities.length === 0 ? (
                  <p className="text-xs text-on-surface-variant py-6 text-center">
                    No matching activity found.
                  </p>
                ) : (
                  <div className="space-y-2.5">
                    {filteredActivities.map((item) => {
                      const wellClass =
                        item.tone === "secondary"
                          ? "bg-secondary-container/20 text-secondary-container"
                          : item.tone === "tertiary"
                          ? "bg-tertiary-fixed/60 text-tertiary"
                          : "bg-primary/10 text-primary";

                      const Icon =
                        item.category === "Grades"
                          ? BadgeCheck
                          : item.category === "Attendance"
                          ? UserCheck
                          : item.category === "Library"
                          ? BookOpen
                          : MessageSquare;

                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => {
                            const matched = SECTIONS.find(
                              (s) => s.key === item.category
                            );
                            setSelectedSection(matched?.key ?? "Grades");
                          }}
                          className="w-full text-left p-3 rounded-2xl hover:bg-surface-container-low transition-colors flex items-center gap-3"
                        >
                          <div
                            className={cn(
                              "w-9 h-9 rounded-full flex items-center justify-center shrink-0",
                              wellClass
                            )}
                          >
                            <Icon className="w-4 h-4" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-xs font-bold text-on-surface truncate">
                              {item.title}
                            </p>
                            <p className="text-[11px] text-on-surface-variant truncate">
                              {item.subtitle}
                            </p>
                          </div>
                          <span className="text-[10px] font-semibold text-outline shrink-0">
                            {item.timeLabel}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </FadeIn>
          </div>
        </div>
      </div>

      {/* Next Due Detail SlideOver */}
      <SlideOver
        open={nextDueOpen}
        onClose={() => setNextDueOpen(false)}
        title={activeWard.nextDue.title}
        description={`${activeWard.nextDue.subject} • Due ${activeWard.nextDue.dueLabel}`}
      >
        <div className="space-y-6">
          <div className="p-4 rounded-2xl bg-primary-fixed/40 space-y-1.5">
            <p className="text-[11px] font-bold uppercase tracking-wider text-primary">
              Assignment Brief
            </p>
            <p className="text-sm text-on-surface leading-relaxed">
              {activeWard.nextDue.description}
            </p>
          </div>

          <div className="space-y-2.5">
            <p className="text-xs font-bold uppercase tracking-wider text-on-surface-variant">
              Required Deliverables
            </p>
            {activeWard.nextDue.deliverables.map((deliv, i) => (
              <div
                key={i}
                className="flex items-start gap-2.5 p-3.5 rounded-xl bg-surface-container-low text-sm text-on-surface"
              >
                <CheckCircle2 className="w-4 h-4 text-primary shrink-0 mt-0.5" />
                <span>{deliv}</span>
              </div>
            ))}
          </div>

          <button
            type="button"
            disabled={activeWard.nextDue.reviewed || markingReviewed}
            onClick={handleMarkReviewed}
            className="w-full py-3.5 rounded-full bg-primary text-on-primary font-bold text-sm hover:bg-primary-hover disabled:opacity-60 transition-colors"
          >
            {activeWard.nextDue.reviewed
              ? "Acknowledged by Parent"
              : markingReviewed
              ? "Saving..."
              : "Mark as Reviewed with Student"}
          </button>
        </div>
      </SlideOver>

      {/* Section Inspector SlideOver */}
      <SlideOver
        open={selectedSection !== null}
        onClose={() => setSelectedSection(null)}
        title={
          selectedSection ? `${selectedSection} — ${activeWard.firstName}` : ""
        }
        description={`${activeWard.gradeSection} • ${activeWard.admissionNumber}`}
      >
        {selectedSection === "Grades" && (
          <div className="space-y-3">
            {activeWard.subjects.map((sub) => (
              <div
                key={sub.id}
                className="p-4 rounded-2xl bg-surface-container-low flex items-center justify-between"
              >
                <div>
                  <p className="text-sm font-bold text-on-surface">
                    {sub.subject}
                  </p>
                  <p className="text-xs text-on-surface-variant">
                    {sub.courseTitle} • {sub.teacherName}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-lg font-black text-primary">
                    {sub.letterGrade}
                  </p>
                  <p className="text-[11px] font-bold text-on-surface-variant">
                    {sub.score}%
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}

        {selectedSection === "Attendance" && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div className="p-4 rounded-2xl bg-secondary-fixed/50">
                <p className="text-[10px] font-bold uppercase text-secondary">
                  Term Attendance
                </p>
                <p className="text-2xl font-black text-on-secondary-fixed mt-1">
                  {activeWard.attendanceRate}%
                </p>
              </div>
              <div className="p-4 rounded-2xl bg-surface-container-low">
                <p className="text-[10px] font-bold uppercase text-on-surface-variant">
                  Absences
                </p>
                <p className="text-lg font-extrabold text-on-surface mt-1">
                  {activeWard.missedDaysLabel}
                </p>
              </div>
            </div>
            <div className="p-4 rounded-2xl bg-surface-container-low space-y-2 text-xs text-on-surface-variant">
              <p className="font-bold text-on-surface">Recent Check-Ins</p>
              <p>• Today — Present (8:15 AM)</p>
              <p>• Yesterday — Present (8:09 AM)</p>
              <p>• Monday — Present (8:12 AM)</p>
            </div>
          </div>
        )}

        {selectedSection === "Syllabus" && (
          <div className="space-y-3">
            {activeWard.syllabusProgress.map((item) => (
              <div
                key={item.subject}
                className="p-4 rounded-2xl bg-surface-container-low space-y-2"
              >
                <div className="flex justify-between items-center text-sm font-bold text-on-surface">
                  <span>{item.subject}</span>
                  <span className="text-primary">{item.percent}%</span>
                </div>
                <p className="text-xs text-on-surface-variant">{item.unit}</p>
                <div className="h-2 rounded-full bg-surface-container-highest overflow-hidden">
                  <div
                    className="h-full rounded-full bg-primary"
                    style={{ width: `${item.percent}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        )}

        {selectedSection === "Homework" && (
          <div className="space-y-3">
            <div className="p-4 rounded-2xl bg-primary-fixed/40 space-y-1">
              <span className="text-[10px] font-bold uppercase text-primary">
                Priority Due • {activeWard.nextDue.dueLabel}
              </span>
              <p className="text-sm font-bold text-on-surface">
                {activeWard.nextDue.title}
              </p>
            </div>
            {activeWard.upcomingSchedule.map((item) => (
              <div
                key={item.id}
                className="p-4 rounded-2xl bg-surface-container-low"
              >
                <p className="text-sm font-bold text-on-surface">
                  {item.title}
                </p>
                <p className="text-xs text-on-surface-variant mt-0.5">
                  {item.dayShort} {item.dayNum} • {item.subtitle}
                </p>
              </div>
            ))}
          </div>
        )}

        {selectedSection === "Exams" && (
          <div className="space-y-3">
            {activeWard.upcomingExams.map((exam) => (
              <div
                key={exam.title}
                className="p-4 rounded-2xl bg-surface-container-low space-y-1"
              >
                <p className="text-sm font-bold text-on-surface">
                  {exam.title}
                </p>
                <p className="text-xs text-on-surface-variant">
                  {exam.date} • {exam.room}
                </p>
              </div>
            ))}
          </div>
        )}

        {selectedSection === "Library" && (
          <div className="space-y-3">
            {activeWard.borrowedBooks.map((book) => (
              <div
                key={book.title}
                className="p-4 rounded-2xl bg-surface-container-low space-y-1"
              >
                <p className="text-sm font-bold text-on-surface">
                  {book.title}
                </p>
                <p className="text-xs text-on-surface-variant">
                  {book.author} • Due {book.dueDate}
                </p>
              </div>
            ))}
          </div>
        )}
      </SlideOver>
    </PageTransition>
  );
}
