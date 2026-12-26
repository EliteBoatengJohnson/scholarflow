"use client";

import { useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowUpRight,
  CheckCircle2,
  ClipboardList,
  Download,
  FlaskConical,
  GraduationCap,
  Newspaper,
  Send,
  Star,
  Theater,
  Trophy,
  UserCheck,
  UserX,
  Video,
} from "lucide-react";
import { useTenant } from "@/contexts/TenantProvider";
import { usePortalWard } from "@/contexts/PortalWardProvider";
import {
  FadeIn,
  PageTransition,
  SlideOver,
  StaggerItem,
  StaggerList,
} from "@/components/motion";
import { STANDARD_TRANSITION } from "@/components/motion/presets";
import type { ReportAbsenceInput } from "@/lib/api";
import { cn } from "@/lib/utils";

function formatCurrency(amount: number, currency: string): string {
  const symbol = currency === "GBP" ? "£" : currency === "GHS" ? "₵" : "$";
  return `${symbol}${amount.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function ParentDashboardView() {
  const { tenant, tenantHref } = useTenant();
  const {
    parent,
    wards,
    activeWard,
    setActiveWardId,
    news,
    loading,
    reportAbsence,
    sendQuickReply,
  } = usePortalWard();

  const [absenceOpen, setAbsenceOpen] = useState(false);
  const [absenceDate, setAbsenceDate] = useState("2026-05-18");
  const [absenceReason, setAbsenceReason] =
    useState<ReportAbsenceInput["reason"]>("Illness");
  const [absenceNote, setAbsenceNote] = useState("");
  const [submittingAbsence, setSubmittingAbsence] = useState(false);

  const [quickReply, setQuickReply] = useState("");
  const [sendingReply, setSendingReply] = useState(false);

  const [toast, setToast] = useState<string | null>(null);
  const [hoveredWeek, setHoveredWeek] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 3200);
  };

  const handleDownloadReportCard = () => {
    if (!activeWard) return;
    const lines = [
      `${tenant.name} — Official Term Report Summary`,
      `Academic Term: ${tenant.currentTerm} (${tenant.academicYear})`,
      `Student: ${activeWard.fullName} (${activeWard.gradeSection})`,
      `Student ID: ${activeWard.admissionNumber}`,
      `Cumulative GPA: ${activeWard.gpa.toFixed(2)} | Attendance: ${activeWard.attendanceRate}% | Standing: ${activeWard.classStanding}`,
      "",
      "Subject Performance:",
      ...activeWard.subjects.map(
        (s) =>
          `- ${s.subject} (${s.courseTitle}): ${s.letterGrade} (${s.score}%) — ${s.teacherName}`
      ),
    ];
    const blob = new Blob([lines.join("\n")], {
      type: "text/plain;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${activeWard.firstName.toLowerCase()}-report-card.txt`;
    a.click();
    URL.revokeObjectURL(url);
    showToast(`Downloaded ${activeWard.firstName}'s term report card.`);
  };

  const handleSubmitAbsence = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmittingAbsence(true);
    try {
      await reportAbsence({
        date: absenceDate,
        reason: absenceReason,
        note: absenceNote,
      });
      setAbsenceOpen(false);
      setAbsenceNote("");
      showToast(
        `Absence notice submitted for ${activeWard?.firstName ?? "student"}.`
      );
    } finally {
      setSubmittingAbsence(false);
    }
  };

  const handleSendQuickReply = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = quickReply.trim();
    if (!trimmed || !activeWard) return;
    setSendingReply(true);
    try {
      const targetTeacher =
        activeWard.teacherMessages[0]?.teacherName.replace(/^You → /, "") ??
        activeWard.assignedTeachers[0]?.fullName ??
        "Mrs. Clara Jenkins";
      await sendQuickReply(targetTeacher, trimmed);
      setQuickReply("");
      showToast(`Reply sent to ${targetTeacher}.`);
    } finally {
      setSendingReply(false);
    }
  };

  if (loading || !activeWard) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-14 w-64 rounded-2xl bg-surface-container" />
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
          <div className="md:col-span-8 h-40 rounded-card-lg bg-surface-container" />
          <div className="md:col-span-4 h-40 rounded-card-lg bg-surface-container" />
          <div className="md:col-span-8 h-72 rounded-card-lg bg-surface-container" />
          <div className="md:col-span-4 h-72 rounded-card-lg bg-surface-container" />
        </div>
      </div>
    );
  }

  const primaryTeacherName =
    activeWard.teacherMessages[0]?.teacherName.replace(/^You → /, "") ??
    "Mrs. Jenkins";

  const featuredNews = news.find((n) => n.featured) ?? news[0];

  const renderScheduleIcon = (iconKey: string, tone: string) => {
    const toneClass =
      tone === "primary"
        ? "text-primary"
        : tone === "secondary"
        ? "text-secondary"
        : "text-tertiary";
    switch (iconKey) {
      case "science":
        return <FlaskConical className={cn("w-5 h-5 shrink-0", toneClass)} />;
      case "arts":
        return <Theater className={cn("w-5 h-5 shrink-0", toneClass)} />;
      case "meeting":
        return <Video className={cn("w-5 h-5 shrink-0", toneClass)} />;
      default:
        return <ClipboardList className={cn("w-5 h-5 shrink-0", toneClass)} />;
    }
  };

  return (
    <PageTransition>
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            className="fixed top-20 right-6 z-50 flex items-center gap-2.5 px-4 py-3 rounded-full bg-inverse-surface text-inverse-on-surface text-xs font-bold shadow-floating"
          >
            <CheckCircle2 className="w-4 h-4 text-success shrink-0" />
            <span>{toast}</span>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="space-y-8">
        {/* Header & Child Selector Pill */}
        <FadeIn>
          <header className="flex flex-col lg:flex-row lg:items-end justify-between gap-5">
            <div>
              <h1 className="text-3xl lg:text-4xl font-extrabold text-primary tracking-tight">
                Academic Overview
              </h1>
              <p className="text-on-surface-variant text-sm mt-2 max-w-xl">
                Welcome back, {parent?.firstName ?? "Mariana"}. Here is a live
                summary of {activeWard.firstName}&apos;s academic performance
                for {tenant.currentTerm}.
              </p>
            </div>

            <div
              role="tablist"
              aria-label="Select student profile"
              className="inline-flex flex-wrap bg-surface-container rounded-full p-1.5 gap-1 self-start shadow-ambient ghost-border"
            >
              {wards.map((ward) => {
                const isSelected = ward.id === activeWard.id;
                return (
                  <button
                    key={ward.id}
                    type="button"
                    role="tab"
                    aria-selected={isSelected}
                    onClick={() => setActiveWardId(ward.id)}
                    className={cn(
                      "flex items-center gap-2.5 px-5 py-2.5 rounded-full text-sm transition-all duration-fast",
                      isSelected
                        ? "bg-surface-container-lowest text-primary font-bold shadow-ambient"
                        : "text-on-surface-variant font-medium hover:bg-surface-container-high"
                    )}
                  >
                    <span
                      className={cn(
                        "w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-extrabold",
                        isSelected
                          ? "bg-primary-fixed text-primary"
                          : "bg-surface-container-highest text-on-surface-variant"
                      )}
                    >
                      {ward.initials}
                    </span>
                    <span>{ward.fullName}</span>
                  </button>
                );
              })}
            </div>
          </header>
        </FadeIn>

        {/* Responsive 12-Column Bento Dashboard (Stitch #21) */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
          {/* Row 1 Left: 3 KPI Snapshot Cards */}
          <StaggerList className="md:col-span-8 grid grid-cols-1 sm:grid-cols-3 gap-5">
            <StaggerItem>
              <div className="h-full bg-surface-container-lowest p-6 rounded-card-lg shadow-ambient flex flex-col justify-between transition-transform duration-fast hover:-translate-y-0.5">
                <div className="flex justify-between items-start gap-2 mb-6">
                  <span className="w-10 h-10 rounded-full bg-primary-fixed flex items-center justify-center shrink-0">
                    <Star className="w-5 h-5 text-primary fill-primary/20" />
                  </span>
                  <span className="text-[10px] font-bold text-primary px-2.5 py-1 bg-primary/5 rounded-full text-right">
                    {activeWard.gpaDeltaLabel}
                  </span>
                </div>
                <div>
                  <p className="text-3xl font-black text-on-surface tracking-tight">
                    {activeWard.gpa.toFixed(2)}
                  </p>
                  <p className="text-[11px] font-bold text-on-surface-variant uppercase tracking-wider mt-1">
                    Cumulative GPA
                  </p>
                </div>
              </div>
            </StaggerItem>

            <StaggerItem>
              <div className="h-full bg-surface-container-lowest p-6 rounded-card-lg shadow-ambient flex flex-col justify-between transition-transform duration-fast hover:-translate-y-0.5">
                <div className="flex justify-between items-start gap-2 mb-6">
                  <span className="w-10 h-10 rounded-full bg-secondary-fixed flex items-center justify-center shrink-0">
                    <UserCheck className="w-5 h-5 text-secondary" />
                  </span>
                  <span className="text-[10px] font-bold text-secondary px-2.5 py-1 bg-secondary/5 rounded-full">
                    {activeWard.attendanceBadge}
                  </span>
                </div>
                <div>
                  <p className="text-3xl font-black text-on-surface tracking-tight">
                    {activeWard.attendanceRate}%
                  </p>
                  <p className="text-[11px] font-bold text-on-surface-variant uppercase tracking-wider mt-1">
                    Attendance Rate
                  </p>
                </div>
              </div>
            </StaggerItem>

            <StaggerItem>
              <div className="h-full bg-surface-container-lowest p-6 rounded-card-lg shadow-ambient flex flex-col justify-between transition-transform duration-fast hover:-translate-y-0.5">
                <div className="flex justify-between items-start gap-2 mb-6">
                  <span className="w-10 h-10 rounded-full bg-tertiary-fixed flex items-center justify-center shrink-0">
                    <Trophy className="w-5 h-5 text-tertiary" />
                  </span>
                  <span className="text-[10px] font-bold text-tertiary px-2.5 py-1 bg-tertiary/5 rounded-full">
                    {activeWard.classRankBadge}
                  </span>
                </div>
                <div>
                  <p className="text-3xl font-black text-on-surface tracking-tight">
                    {activeWard.classStanding}
                  </p>
                  <p className="text-[11px] font-bold text-on-surface-variant uppercase tracking-wider mt-1">
                    Class Standing
                  </p>
                </div>
              </div>
            </StaggerItem>
          </StaggerList>

          {/* Row 1 Right: Quick Actions Indigo Bento Card */}
          <FadeIn delay={0.05} className="md:col-span-4">
            <div className="h-full bg-primary-gradient text-on-primary p-7 rounded-card-lg shadow-floating relative overflow-hidden flex flex-col justify-between">
              <div className="relative z-10">
                <h2 className="text-xl font-bold mb-5">Quick Actions</h2>
                <div className="space-y-2.5">
                  <button
                    type="button"
                    onClick={() => setAbsenceOpen(true)}
                    className="w-full flex items-center gap-3 px-4 py-3 bg-white/10 hover:bg-white/20 backdrop-blur-md rounded-full transition-colors text-sm font-semibold active:scale-[0.99]"
                  >
                    <UserX className="w-4 h-4 shrink-0" />
                    <span>Report Absence</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleDownloadReportCard}
                    className="w-full flex items-center gap-3 px-4 py-3 bg-white/10 hover:bg-white/20 backdrop-blur-md rounded-full transition-colors text-sm font-semibold active:scale-[0.99]"
                  >
                    <Download className="w-4 h-4 shrink-0" />
                    <span>Download Report Card</span>
                  </button>
                  <Link
                    href={tenantHref("portal/academics")}
                    className="w-full flex items-center gap-3 px-4 py-3 bg-white/10 hover:bg-white/20 backdrop-blur-md rounded-full transition-colors text-sm font-semibold active:scale-[0.99]"
                  >
                    <GraduationCap className="w-4 h-4 shrink-0" />
                    <span>Academic Hub &amp; Report Card</span>
                  </Link>
                </div>
              </div>
              <div className="pointer-events-none absolute -bottom-12 -right-12 w-48 h-48 bg-white/10 rounded-full blur-3xl" />
            </div>
          </FadeIn>

          {/* Row 2 Left: Academic Progress Trends */}
          <FadeIn delay={0.08} className="md:col-span-8">
            <div className="h-full bg-surface-container-lowest p-6 sm:p-7 rounded-card-lg shadow-ambient flex flex-col justify-between">
              <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
                <div>
                  <h2 className="text-xl font-extrabold text-on-surface">
                    Academic Progress Trends
                  </h2>
                  <p className="text-xs text-on-surface-variant mt-0.5">
                    Weekly benchmark scores for {activeWard.firstName} (
                    {activeWard.gradeSection})
                  </p>
                </div>
                <div className="flex items-center gap-4">
                  <span className="flex items-center gap-1.5 text-xs font-bold text-primary">
                    <span className="w-2.5 h-2.5 rounded-full bg-primary" />
                    Math
                  </span>
                  <span className="flex items-center gap-1.5 text-xs font-bold text-secondary">
                    <span className="w-2.5 h-2.5 rounded-full bg-secondary" />
                    Science
                  </span>
                </div>
              </div>

              <div className="h-56 flex items-end justify-between gap-4 sm:gap-5 px-2 pt-4">
                {activeWard.weeklyProgress.map((point, index) => {
                  const opacityClasses = [
                    { m: "bg-primary/25", s: "bg-secondary/25" },
                    { m: "bg-primary/45", s: "bg-secondary/45" },
                    { m: "bg-primary/70", s: "bg-secondary/70" },
                    { m: "bg-primary", s: "bg-secondary" },
                  ][index] ?? { m: "bg-primary", s: "bg-secondary" };

                  return (
                    <div
                      key={point.week}
                      onMouseEnter={() => setHoveredWeek(point.week)}
                      onMouseLeave={() => setHoveredWeek(null)}
                      className="flex-1 flex flex-col items-center gap-3 h-full relative"
                    >
                      {hoveredWeek === point.week && (
                        <div className="absolute -top-7 px-2.5 py-1 rounded-full bg-inverse-surface text-inverse-on-surface text-[10px] font-bold whitespace-nowrap shadow-sm z-10">
                          Math {point.math}% • Sci {point.science}%
                        </div>
                      )}
                      <div className="w-full max-w-[96px] flex items-end gap-1.5 h-full">
                        <motion.div
                          key={`${activeWard.id}-${point.week}-m`}
                          initial={{ height: 0 }}
                          animate={{ height: `${point.math}%` }}
                          transition={STANDARD_TRANSITION}
                          className={cn(
                            "flex-1 rounded-t-full",
                            opacityClasses.m
                          )}
                        />
                        <motion.div
                          key={`${activeWard.id}-${point.week}-s`}
                          initial={{ height: 0 }}
                          animate={{ height: `${point.science}%` }}
                          transition={{ ...STANDARD_TRANSITION, delay: 0.05 }}
                          className={cn(
                            "flex-1 rounded-t-full",
                            opacityClasses.s
                          )}
                        />
                      </div>
                      <span className="text-[10px] font-bold text-outline tracking-wider">
                        {point.week}
                      </span>
                    </div>
                  );
                })}
              </div>

              <div className="mt-7 pt-6 border-t border-outline-variant/20 grid grid-cols-2 sm:grid-cols-4 gap-4">
                {activeWard.subjects.map((sub) => (
                  <div key={sub.id}>
                    <p className="text-[10px] font-bold text-on-surface-variant uppercase tracking-wider truncate">
                      Current {sub.subject}
                    </p>
                    <p
                      className={cn(
                        "text-xl font-black mt-0.5",
                        sub.tone === "primary"
                          ? "text-primary"
                          : sub.tone === "secondary"
                          ? "text-secondary"
                          : sub.tone === "tertiary"
                          ? "text-tertiary"
                          : "text-on-surface"
                      )}
                    >
                      {sub.letterGrade}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </FadeIn>

          {/* Row 2 Right: Fee Summary */}
          <FadeIn delay={0.1} className="md:col-span-4">
            <div className="h-full bg-surface-container p-6 sm:p-7 rounded-card-lg ghost-border flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between gap-2 mb-6">
                  <h2 className="text-xl font-extrabold text-on-surface">
                    Fee Summary
                  </h2>
                  <span
                    className={cn(
                      "text-[10px] font-extrabold px-2.5 py-1 rounded-full uppercase",
                      activeWard.fees.totalPending === 0
                        ? "bg-success-container text-success"
                        : "bg-secondary-fixed text-on-secondary-fixed"
                    )}
                  >
                    {activeWard.fees.dueBadge}
                  </span>
                </div>

                <div className="space-y-4 text-sm">
                  <div className="flex justify-between items-center">
                    <span className="text-on-surface-variant font-medium">
                      Term Tuition
                    </span>
                    <span className="font-bold text-on-surface">
                      {formatCurrency(
                        activeWard.fees.termTuition,
                        activeWard.fees.currency
                      )}
                    </span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-on-surface-variant font-medium">
                      Extracurriculars
                    </span>
                    <span className="font-bold text-on-surface">
                      {formatCurrency(
                        activeWard.fees.extracurriculars,
                        activeWard.fees.currency
                      )}
                    </span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-on-surface-variant font-medium">
                      Bus Service
                    </span>
                    <span className="font-bold text-on-surface">
                      {formatCurrency(
                        activeWard.fees.busService,
                        activeWard.fees.currency
                      )}
                    </span>
                  </div>
                  <div className="h-px bg-outline-variant/25 my-2" />
                  <div className="flex justify-between items-baseline">
                    <span className="text-base font-extrabold text-on-surface">
                      Total Pending
                    </span>
                    <span className="text-2xl font-black text-secondary">
                      {formatCurrency(
                        activeWard.fees.totalPending,
                        activeWard.fees.currency
                      )}
                    </span>
                  </div>
                </div>
              </div>

              <div className="mt-8 space-y-2.5">
                <Link
                  href={tenantHref("portal/fees")}
                  className="w-full flex items-center justify-center gap-2 bg-secondary hover:bg-secondary/90 text-on-secondary font-black py-3.5 rounded-full shadow-lg shadow-secondary/20 transition-all active:scale-[0.98]"
                >
                  <span>
                    {activeWard.fees.totalPending === 0
                      ? "View Payment History"
                      : "Pay Now"}
                  </span>
                  <ArrowUpRight className="w-4 h-4" />
                </Link>
              </div>
            </div>
          </FadeIn>

          {/* Row 3 Left: Upcoming Schedule */}
          <FadeIn delay={0.12} className="md:col-span-6">
            <div className="h-full bg-surface-container-lowest p-6 sm:p-7 rounded-card-lg shadow-ambient">
              <div className="flex items-center justify-between gap-2 mb-6">
                <h2 className="text-xl font-extrabold text-on-surface">
                  Upcoming Schedule
                </h2>
                <span className="text-[11px] font-bold text-primary bg-primary-fixed/60 px-3 py-1 rounded-full uppercase tracking-wider">
                  {activeWard.scheduleRangeLabel}
                </span>
              </div>

              <div className="space-y-4">
                {activeWard.upcomingSchedule.map((item) => (
                  <div key={item.id} className="flex gap-4 items-center">
                    <div className="w-10 flex flex-col items-center shrink-0">
                      <span className="text-[10px] font-bold text-outline uppercase">
                        {item.dayShort}
                      </span>
                      <span className="text-lg font-black text-on-surface leading-tight">
                        {item.dayNum}
                      </span>
                    </div>
                    <div
                      className={cn(
                        "flex-1 bg-surface-container-low p-4 rounded-2xl border-l-4 flex items-start justify-between gap-3",
                        item.tone === "primary"
                          ? "border-primary"
                          : item.tone === "secondary"
                          ? "border-secondary"
                          : "border-tertiary"
                      )}
                    >
                      <div className="min-w-0">
                        <h3 className="font-bold text-sm text-on-surface truncate">
                          {item.title}
                        </h3>
                        <p className="text-xs text-on-surface-variant mt-0.5">
                          {item.subtitle}
                        </p>
                      </div>
                      {renderScheduleIcon(item.iconKey, item.tone)}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </FadeIn>

          {/* Row 3 Right: Teacher Messages */}
          <FadeIn delay={0.14} className="md:col-span-6">
            <div className="h-full bg-surface-container-lowest p-6 sm:p-7 rounded-card-lg shadow-ambient flex flex-col">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-xl font-extrabold text-on-surface">
                  Teacher Messages
                </h2>
                <Link
                  href={tenantHref("portal/messages")}
                  className="text-xs font-bold text-primary hover:underline"
                >
                  View All
                </Link>
              </div>

              <div className="space-y-2 flex-1">
                {activeWard.teacherMessages.slice(0, 3).map((msg, idx) => (
                  <Link
                    key={msg.id}
                    href={tenantHref("portal/messages")}
                    className={cn(
                      "p-3.5 rounded-2xl hover:bg-surface-container-low transition-colors flex gap-3.5 items-start",
                      idx > 0 && !msg.unread && "opacity-80"
                    )}
                  >
                    <div className="w-11 h-11 rounded-full bg-primary-fixed text-primary font-extrabold text-xs flex items-center justify-center shrink-0">
                      {msg.teacherInitials}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex justify-between items-center gap-2">
                        <h3 className="font-bold text-sm text-on-surface truncate">
                          {msg.teacherName}
                        </h3>
                        <span className="text-[10px] font-semibold text-outline shrink-0">
                          {msg.timeLabel}
                        </span>
                      </div>
                      <p className="text-xs font-bold text-secondary-container mt-0.5">
                        Subject: {msg.subject}
                      </p>
                      <p className="text-xs text-on-surface-variant line-clamp-1 italic mt-0.5">
                        &ldquo;{msg.preview}&rdquo;
                      </p>
                    </div>
                  </Link>
                ))}
              </div>

              <form onSubmit={handleSendQuickReply} className="mt-5 pt-4">
                <div className="bg-surface-container flex items-center p-1.5 pl-4 rounded-full gap-2 focus-within:bg-surface-container-lowest focus-within:ring-2 focus-within:ring-primary/25 transition-all">
                  <input
                    type="text"
                    value={quickReply}
                    onChange={(e) => setQuickReply(e.target.value)}
                    placeholder={`Quick reply to ${primaryTeacherName}...`}
                    className="flex-1 bg-transparent text-sm text-on-surface placeholder:text-outline focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={sendingReply || !quickReply.trim()}
                    aria-label="Send quick reply"
                    className="w-9 h-9 rounded-full bg-primary text-on-primary flex items-center justify-center disabled:opacity-50 active:scale-95 transition-transform shrink-0"
                  >
                    <Send className="w-4 h-4" />
                  </button>
                </div>
              </form>
            </div>
          </FadeIn>

          {/* Row 4: School News Highlight Strip */}
          {featuredNews && (
            <FadeIn delay={0.16} className="md:col-span-12">
              <div className="bg-surface-container-low rounded-card-lg p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-start gap-4 min-w-0">
                  <div className="w-11 h-11 rounded-2xl bg-secondary-fixed text-secondary flex items-center justify-center shrink-0">
                    <Newspaper className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] font-extrabold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-secondary-container text-on-secondary">
                        Campus News
                      </span>
                      <span className="text-xs text-on-surface-variant">
                        {featuredNews.dateLabel}
                      </span>
                    </div>
                    <h3 className="text-base font-extrabold text-on-surface mt-1 truncate">
                      {featuredNews.title}
                    </h3>
                    <p className="text-xs text-on-surface-variant line-clamp-1 mt-0.5">
                      {featuredNews.excerpt}
                    </p>
                  </div>
                </div>
                <Link
                  href={tenantHref("portal/news")}
                  className="inline-flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-full bg-surface-container-lowest hover:bg-primary-fixed/60 text-primary text-xs font-bold shadow-ambient shrink-0 transition-colors"
                >
                  <span>Read School Feed</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </FadeIn>
          )}
        </div>
      </div>

      {/* Report Absence SlideOver */}
      <SlideOver
        open={absenceOpen}
        onClose={() => setAbsenceOpen(false)}
        title="Report Student Absence"
        description={`Notify attendance office for ${activeWard.fullName} (${activeWard.gradeSection})`}
      >
        <form onSubmit={handleSubmitAbsence} className="space-y-5">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-on-surface-variant mb-2">
              Absence Date
            </label>
            <input
              type="date"
              required
              value={absenceDate}
              onChange={(e) => setAbsenceDate(e.target.value)}
              className="w-full px-4 py-3 rounded-xl bg-surface-container text-sm font-medium text-on-surface focus:outline-none focus:ring-2 focus:ring-primary/25 focus:bg-surface-container-lowest"
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-on-surface-variant mb-2">
              Reason Category
            </label>
            <div className="grid grid-cols-2 gap-2">
              {(
                [
                  "Illness",
                  "Medical Appointment",
                  "Family Travel",
                  "Other",
                ] as const
              ).map((reason) => (
                <button
                  key={reason}
                  type="button"
                  onClick={() => setAbsenceReason(reason)}
                  className={cn(
                    "px-3 py-2.5 rounded-xl text-xs font-bold transition-colors text-left",
                    absenceReason === reason
                      ? "bg-primary text-on-primary"
                      : "bg-surface-container text-on-surface-variant hover:bg-surface-container-high"
                  )}
                >
                  {reason}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-on-surface-variant mb-2">
              Notes for Homeroom Teacher
            </label>
            <textarea
              rows={4}
              value={absenceNote}
              onChange={(e) => setAbsenceNote(e.target.value)}
              placeholder="Optional doctor note reference or pickup instructions..."
              className="w-full p-3.5 rounded-xl bg-surface-container text-sm text-on-surface placeholder:text-outline focus:outline-none focus:ring-2 focus:ring-primary/25 focus:bg-surface-container-lowest resize-none"
            />
          </div>

          <button
            type="submit"
            disabled={submittingAbsence}
            className="w-full py-3.5 rounded-full bg-primary text-on-primary font-bold text-sm hover:bg-primary-hover disabled:opacity-50 transition-colors"
          >
            {submittingAbsence ? "Submitting..." : "Submit Absence Notice"}
          </button>
        </form>
      </SlideOver>
    </PageTransition>
  );
}
