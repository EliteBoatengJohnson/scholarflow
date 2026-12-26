"use client";

import { useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowLeft,
  Award,
  BookOpen,
  Calculator,
  CheckCircle2,
  Download,
  FlaskConical,
  Printer,
  Quote,
  Share2,
} from "lucide-react";
import { useTenant } from "@/contexts/TenantProvider";
import { usePortalWard } from "@/contexts/PortalWardProvider";
import {
  FadeIn,
  PageTransition,
  StaggerItem,
  StaggerList,
} from "@/components/motion";
import { cn } from "@/lib/utils";

const TERMS = [
  { id: "sem2", label: "Semester 2 (Spring 2026)", scoreOffset: 0, gpaOffset: 0 },
  { id: "sem1", label: "Semester 1 (Winter 2026)", scoreOffset: -2, gpaOffset: -0.08 },
  { id: "prev", label: "Academic Year 2025/26", scoreOffset: -4, gpaOffset: -0.14 },
] as const;

export function SemesterReportCardView() {
  const { tenant, tenantHref } = useTenant();
  const { wards, activeWard, setActiveWardId, loading } = usePortalWard();

  const [selectedTermId, setSelectedTermId] =
    useState<(typeof TERMS)[number]["id"]>("sem2");
  const [toast, setToast] = useState<string | null>(null);

  const activeTerm = TERMS.find((t) => t.id === selectedTermId) ?? TERMS[0];

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 3000);
  };

  const handlePrint = () => {
    if (typeof window !== "undefined") {
      window.print();
    }
  };

  const handleShare = () => {
    if (!activeWard) return;
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      void navigator.clipboard.writeText(window.location.href);
    }
    showToast(`Report card link copied for ${activeWard.fullName}.`);
  };

  const handleDownloadReport = () => {
    if (!activeWard) return;
    const termGpa = Math.max(2.5, activeWard.gpa + activeTerm.gpaOffset).toFixed(2);
    const lines = [
      `${tenant.name} — OFFICIAL SEMESTER REPORT CARD`,
      `Term: ${activeTerm.label}`,
      `Student: ${activeWard.fullName} (${activeWard.gradeSection}) | ID: ${activeWard.admissionNumber}`,
      `Final GPA: ${termGpa} (${activeWard.principalRemarks.honorRollBadge}) | Overall Rank: ${activeWard.classStanding} | Attendance: ${activeWard.attendanceRate}%`,
      "",
      "ACADEMIC PERFORMANCE:",
      ...activeWard.subjects.map((s) => {
        const adjScore = Math.max(70, Math.min(100, s.score + activeTerm.scoreOffset));
        return `• ${s.subject} (${s.courseTitle}) — ${s.letterGrade} (${adjScore}/100) — ${s.teacherName}\n  "${s.teacherRemark ?? "Consistent academic progress."}"`;
      }),
      "",
      "PRINCIPAL'S GENERAL REMARKS:",
      `"${activeWard.principalRemarks.remarks}"`,
      `— ${activeWard.principalRemarks.principalName}, ${activeWard.principalRemarks.principalTitle}`,
      "",
      `Generated on ${activeWard.principalRemarks.generatedDateLabel}`,
    ];
    const blob = new Blob([lines.join("\n")], {
      type: "text/plain;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${activeWard.firstName.toLowerCase()}-${selectedTermId}-report-card.txt`;
    a.click();
    URL.revokeObjectURL(url);
    showToast(`Downloaded ${activeTerm.label} report card.`);
  };

  if (loading || !activeWard) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-14 w-72 rounded-2xl bg-surface-container" />
        <div className="h-52 rounded-card-lg bg-surface-container" />
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-8 h-96 rounded-card-lg bg-surface-container" />
          <div className="lg:col-span-4 h-72 rounded-card-lg bg-surface-container" />
        </div>
      </div>
    );
  }

  const displayGpa = Math.max(2.5, activeWard.gpa + activeTerm.gpaOffset).toFixed(2);

  return (
    <PageTransition>
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            className="fixed top-20 right-6 z-50 flex items-center gap-2 px-4 py-3 rounded-full bg-inverse-surface text-inverse-on-surface text-xs font-bold shadow-floating print:hidden"
          >
            <CheckCircle2 className="w-4 h-4 text-success shrink-0" />
            <span>{toast}</span>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="space-y-8">
        {/* Top Action Bar (hidden when printing) */}
        <FadeIn>
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 print:hidden">
            <div>
              <Link
                href={tenantHref("portal/academics")}
                className="inline-flex items-center gap-1.5 text-xs font-bold text-primary hover:underline mb-2"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Back to Academic Hub</span>
              </Link>
              <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-on-surface-variant">
                Reporting for {activeWard.fullName} • {activeWard.gradeSection}
              </p>
              <h1 className="text-3xl lg:text-4xl font-extrabold text-primary tracking-tight mt-1">
                Semester Report Card
              </h1>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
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
                          "px-3.5 py-1.5 rounded-full text-xs font-bold transition-colors",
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

              <button
                type="button"
                onClick={handleShare}
                aria-label="Share report card link"
                className="w-10 h-10 rounded-full bg-surface-container-lowest hover:bg-surface-container text-on-surface-variant hover:text-primary shadow-ambient flex items-center justify-center transition-colors"
              >
                <Share2 className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={handlePrint}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-surface-container-lowest hover:bg-surface-container text-on-surface text-xs font-bold shadow-ambient transition-colors"
              >
                <Printer className="w-4 h-4 text-primary" />
                <span>Print View</span>
              </button>

              <button
                type="button"
                onClick={handleDownloadReport}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-secondary-container hover:bg-secondary-container/90 text-on-secondary text-xs font-extrabold shadow-lg shadow-secondary-container/25 active:scale-95 transition-all"
              >
                <Download className="w-4 h-4" />
                <span>Download PDF Report</span>
              </button>
            </div>
          </div>
        </FadeIn>

        {/* Term Selector Pills */}
        <div className="flex flex-wrap items-center justify-between gap-4 print:hidden">
          <div className="inline-flex flex-wrap bg-surface-container rounded-full p-1.5 gap-1">
            {TERMS.map((term) => (
              <button
                key={term.id}
                type="button"
                onClick={() => setSelectedTermId(term.id)}
                className={cn(
                  "px-4 py-2 rounded-full text-xs font-bold transition-all",
                  selectedTermId === term.id
                    ? "bg-surface-container-lowest text-primary shadow-sm"
                    : "text-on-surface-variant hover:text-primary"
                )}
              >
                {term.label}
              </button>
            ))}
          </div>

          <p className="text-xs text-outline font-medium">
            Student ID: {activeWard.admissionNumber}
          </p>
        </div>

        {/* Print Header (visible on print) */}
        <div className="hidden print:block border-b border-outline-variant pb-4 mb-4">
          <h1 className="text-2xl font-extrabold text-primary">
            {tenant.name} — Official Semester Report Card
          </h1>
          <p className="text-sm text-on-surface-variant mt-1">
            {activeWard.fullName} ({activeWard.gradeSection}) • ID:{" "}
            {activeWard.admissionNumber} • {activeTerm.label}
          </p>
        </div>

        {/* Hero Summary Banner (#25 expanded for desktop) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Semester Final GPA Gradient Card */}
          <FadeIn delay={0.04} className="lg:col-span-6">
            <div className="h-full relative overflow-hidden bg-primary-gradient text-on-primary p-7 sm:p-8 rounded-card-lg shadow-floating flex flex-col justify-between gap-6">
              <div className="pointer-events-none absolute -right-10 -bottom-10 w-44 h-44 bg-secondary-container/25 rounded-full blur-2xl" />
              <div className="relative z-10 flex items-start justify-between gap-4">
                <div>
                  <p className="text-xs font-semibold text-on-primary/80">
                    {activeTerm.label} — Final GPA
                  </p>
                  <p className="text-5xl sm:text-6xl font-black tracking-tight mt-2">
                    {displayGpa}
                  </p>
                </div>
                <span className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-white/15 backdrop-blur-md text-[11px] font-extrabold tracking-widest uppercase">
                  <Award className="w-3.5 h-3.5" />
                  {activeWard.principalRemarks.honorRollBadge}
                </span>
              </div>
              <p className="relative z-10 text-xs text-on-primary/75">
                {tenant.name} • Verified Transcript Record
              </p>
            </div>
          </FadeIn>

          {/* Overall Rank & Attendance Cards */}
          <FadeIn delay={0.07} className="lg:col-span-6">
            <div className="h-full grid grid-cols-1 sm:grid-cols-2 gap-6">
              <div className="bg-surface-container-lowest p-7 rounded-card-lg shadow-ambient flex flex-col justify-between">
                <p className="text-xs font-bold uppercase tracking-[0.14em] text-on-surface-variant">
                  Overall Rank
                </p>
                <div className="mt-4">
                  <p className="text-4xl font-black text-primary">
                    {activeWard.classStanding}
                  </p>
                  <p className="text-xs font-semibold text-primary/75 mt-1">
                    {activeWard.classRankBadge} in cohort
                  </p>
                </div>
              </div>

              <div className="bg-surface-container-lowest p-7 rounded-card-lg shadow-ambient flex flex-col justify-between">
                <p className="text-xs font-bold uppercase tracking-[0.14em] text-on-surface-variant">
                  Attendance
                </p>
                <div className="mt-4">
                  <p className="text-4xl font-black text-secondary">
                    {activeWard.attendanceRate}%
                  </p>
                  <p className="text-xs font-semibold text-secondary/80 mt-1">
                    {activeWard.missedDaysLabel} • {activeWard.attendanceBadge}
                  </p>
                </div>
              </div>
            </div>
          </FadeIn>
        </div>

        {/* Main 12-Col Body: Subject Performance Cards (8) + Principal's Remarks (4) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Subject Performance List (#25) */}
          <div className="lg:col-span-8 space-y-4">
            <div className="flex items-center justify-between px-1">
              <h2 className="text-xl font-extrabold text-primary">
                Academic Performance
              </h2>
              <span className="text-xs font-bold text-on-surface-variant">
                {activeWard.subjects.length} Core Subjects
              </span>
            </div>

            <StaggerList className="space-y-4">
              {activeWard.subjects.map((sub) => {
                const adjScore = Math.max(
                  70,
                  Math.min(100, sub.score + activeTerm.scoreOffset)
                );
                const borderClass =
                  sub.tone === "primary"
                    ? "border-secondary-container"
                    : sub.tone === "secondary"
                    ? "border-primary"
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
                  <StaggerItem key={sub.id}>
                    <div
                      className={cn(
                        "bg-surface-container-lowest p-6 rounded-card-lg shadow-ambient border-l-4 space-y-4",
                        borderClass
                      )}
                    >
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex items-center gap-3.5 min-w-0">
                          <div className="w-11 h-11 rounded-2xl bg-primary/5 flex items-center justify-center shrink-0">
                            <Icon className="w-5 h-5 text-primary" />
                          </div>
                          <div className="min-w-0">
                            <h3 className="text-base font-extrabold text-on-surface truncate">
                              {sub.subject}
                            </h3>
                            <p className="text-xs text-on-surface-variant truncate">
                              {sub.teacherName} • {sub.courseTitle}
                            </p>
                          </div>
                        </div>

                        <div className="text-right shrink-0">
                          <p className="text-2xl font-black text-primary leading-none">
                            {sub.letterGrade}
                          </p>
                          <p className="text-xs font-bold text-on-surface-variant mt-1">
                            {adjScore}/100
                          </p>
                        </div>
                      </div>

                      <div className="h-2 rounded-full bg-surface-container-highest overflow-hidden">
                        <div
                          className="h-full rounded-full bg-primary transition-all duration-300"
                          style={{ width: `${adjScore}%` }}
                        />
                      </div>

                      <div className="bg-surface-container-low p-4 rounded-2xl">
                        <p className="text-sm text-on-surface-variant italic leading-relaxed">
                          &ldquo;
                          {sub.teacherRemark ??
                            "Consistently demonstrates analytical precision and active participation in seminar work."}
                          &rdquo;
                        </p>
                      </div>
                    </div>
                  </StaggerItem>
                );
              })}
            </StaggerList>
          </div>

          {/* Principal's General Remarks + Official Download Box */}
          <FadeIn delay={0.12} className="lg:col-span-4 space-y-5">
            <div className="bg-tertiary-fixed/75 p-7 rounded-card-lg space-y-5">
              <div className="flex items-center gap-2 text-on-tertiary-fixed">
                <Quote className="w-4 h-4 shrink-0" />
                <h2 className="text-xs font-extrabold uppercase tracking-[0.15em]">
                  Principal&apos;s General Remarks
                </h2>
              </div>

              <p className="text-sm text-on-tertiary-fixed leading-relaxed font-medium">
                {activeWard.principalRemarks.remarks}
              </p>

              <div className="pt-2 flex items-center gap-3">
                <div className="w-11 h-11 rounded-full bg-tertiary text-on-tertiary flex items-center justify-center text-xs font-extrabold shrink-0">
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

            <div className="bg-surface-container-lowest p-6 rounded-card-lg shadow-ambient space-y-4 print:hidden">
              <button
                type="button"
                onClick={handleDownloadReport}
                className="w-full py-3.5 rounded-full bg-secondary-container hover:bg-secondary-container/90 text-on-secondary font-extrabold text-sm shadow-lg shadow-secondary-container/20 flex items-center justify-center gap-2 active:scale-[0.99] transition-all"
              >
                <Download className="w-4 h-4" />
                <span>Download PDF Report</span>
              </button>
              <button
                type="button"
                onClick={handlePrint}
                className="w-full py-3 rounded-full bg-surface-container hover:bg-surface-container-high text-on-surface font-bold text-xs flex items-center justify-center gap-2 transition-colors"
              >
                <Printer className="w-4 h-4 text-primary" />
                <span>Print Official Transcript</span>
              </button>
              <p className="text-[11px] text-center text-outline">
                Report generated on{" "}
                {activeWard.principalRemarks.generatedDateLabel}
              </p>
            </div>
          </FadeIn>
        </div>
      </div>
    </PageTransition>
  );
}
