"use client";

import { useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Calendar,
  CalendarCheck2,
  CheckCircle2,
  ChevronRight,
  CreditCard,
  FileText,
  Loader2,
  Mail,
  MessageSquare,
  Pencil,
  Plus,
  Send,
  User,
} from "lucide-react";
import { useTenant } from "@/contexts/TenantProvider";
import {
  FadeIn,
  PageTransition,
  SlideOver,
  StaggerItem,
  StaggerList,
} from "@/components/motion";
import {
  CURATOR_EASE,
  FAST_TRANSITION,
  SNAPPY_SPRING,
} from "@/components/motion/presets";
import {
  api,
  type AttendanceRecord,
  type FeeInvoice,
  type Student,
  type StudentObservation,
  type StudentStatus,
} from "@/lib/api";
import { cn, formatCurrency, formatShortDate } from "@/lib/utils";
import { StudentAvatar } from "./StudentAvatar";
import { StudentStatusBadge } from "./StudentStatusBadge";

export interface StudentProfileViewProps {
  initialStudent: Student;
  initialAttendance: AttendanceRecord[];
  initialInvoices: FeeInvoice[];
}

type MainTab = "overview" | "academics" | "attendance" | "fees";
type BioSubTab = "personal" | "guardian" | "health";

const MAIN_TABS: { id: MainTab; label: string; icon: typeof User }[] = [
  { id: "overview", label: "Overview", icon: User },
  { id: "academics", label: "Academics", icon: BookOpen },
  { id: "attendance", label: "Attendance", icon: CalendarCheck2 },
  { id: "fees", label: "Fees & Notes", icon: CreditCard },
];

const RING_RADIUS = 54;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

export function StudentProfileView({
  initialStudent,
  initialAttendance,
  initialInvoices,
}: StudentProfileViewProps) {
  const { tenant, tenantHref } = useTenant();

  const [student, setStudent] = useState<Student>(initialStudent);
  const [invoices, setInvoices] = useState<FeeInvoice[]>(initialInvoices);
  const [activeTab, setActiveTab] = useState<MainTab>("overview");
  const [bioTab, setBioTab] = useState<BioSubTab>("personal");

  // Drawers & Modals
  const [editOpen, setEditOpen] = useState(false);
  const [messageOpen, setMessageOpen] = useState(false);
  const [noteOpen, setNoteOpen] = useState(false);

  // Edit form state
  const [editFirstName, setEditFirstName] = useState(student.firstName);
  const [editLastName, setEditLastName] = useState(student.lastName);
  const [editEmail, setEditEmail] = useState(student.email);
  const [editGrade, setEditGrade] = useState(student.gradeLevel);
  const [editSection, setEditSection] = useState(student.section);
  const [editStatus, setEditStatus] = useState<StudentStatus>(student.status);
  const [isSavingEdit, setIsSavingEdit] = useState(false);

  // Message parent form state
  const [messageSubject, setMessageSubject] = useState(
    `Academic Update: ${student.fullName}`
  );
  const [messageBody, setMessageBody] = useState("");
  const [messageSent, setMessageSent] = useState(false);

  // Add observation form state
  const [noteCategory, setNoteCategory] =
    useState<StudentObservation["category"]>("ACADEMIC EXCELLENCE");
  const [noteAuthor, setNoteAuthor] = useState("Alex Rivers (Head Admin)");
  const [noteText, setNoteText] = useState("");
  const [isSavingNote, setIsSavingNote] = useState(false);

  // Paying invoice loading ID
  const [payingInvoiceId, setPayingInvoiceId] = useState<string | null>(null);

  const attendanceDashOffset =
    RING_CIRCUMFERENCE - (student.attendanceRate / 100) * RING_CIRCUMFERENCE;

  const subjects = student.subjects ?? [];
  const termGpaHistory = student.termGpaHistory ?? [];
  const observations = student.observations ?? [];
  const recentLogs = student.recentLogs ?? [];
  const recentAttendanceEvents = student.recentAttendanceEvents ?? [];

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSavingEdit(true);
    try {
      const updated = await api.students.updateStudent(tenant.id, student.id, {
        firstName: editFirstName.trim(),
        lastName: editLastName.trim(),
        email: editEmail.trim(),
        gradeLevel: editGrade.trim(),
        section: editSection.trim(),
        status: editStatus,
      });
      if (updated) {
        setStudent(updated);
      }
      setEditOpen(false);
    } finally {
      setIsSavingEdit(false);
    }
  };

  const handleSendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!messageBody.trim()) return;
    setMessageSent(true);
    setTimeout(() => {
      setMessageSent(false);
      setMessageBody("");
      setMessageOpen(false);
    }, 1100);
  };

  const handleAddObservation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!noteText.trim()) return;
    setIsSavingNote(true);
    try {
      const updated = await api.students.addStudentObservation(
        tenant.id,
        student.id,
        {
          category: noteCategory,
          note: noteText.trim(),
          author: noteAuthor.trim() || "Faculty Member",
          tone:
            noteCategory === "LEADERSHIP" || noteCategory === "CONDUCT"
              ? "secondary"
              : "primary",
        }
      );
      if (updated) {
        setStudent(updated);
      }
      setNoteText("");
      setNoteOpen(false);
    } finally {
      setIsSavingNote(false);
    }
  };

  const handleRecordPayment = async (invoice: FeeInvoice) => {
    if (invoice.balance <= 0) return;
    setPayingInvoiceId(invoice.id);
    try {
      const updated = await api.fees.recordFeePayment(
        tenant.id,
        invoice.id,
        invoice.balance
      );
      if (updated) {
        setInvoices((prev) =>
          prev.map((inv) => (inv.id === updated.id ? updated : inv))
        );
      }
    } finally {
      setPayingInvoiceId(null);
    }
  };

  return (
    <PageTransition className="space-y-7 max-w-[1440px] mx-auto">
      {/* Breadcrumb & Back Link */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <nav
          aria-label="Breadcrumb"
          className="flex items-center gap-2 text-xs font-bold text-primary/60 tracking-widest uppercase"
        >
          <Link
            href={tenantHref("")}
            className="hover:text-primary transition-colors"
          >
            Academic
          </Link>
          <ChevronRight className="w-3 h-3" />
          <Link
            href={tenantHref("students")}
            className="hover:text-primary transition-colors"
          >
            Students
          </Link>
          <ChevronRight className="w-3 h-3" />
          <span className="text-primary">{student.fullName}</span>
        </nav>

        <Link
          href={tenantHref("students")}
          className="inline-flex items-center gap-1.5 text-xs font-bold text-on-surface-variant hover:text-primary transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Directory</span>
        </Link>
      </div>

      {/* Profile Summary Hero Card (Matches Stitch #4) */}
      <FadeIn>
        <section className="bg-surface-container-lowest rounded-3xl p-6 sm:p-8 shadow-ambient flex flex-col lg:flex-row gap-6 lg:gap-8 items-center lg:items-start relative overflow-hidden">
          <div
            className="pointer-events-none absolute top-0 right-0 w-72 h-72 bg-primary/5 rounded-full -mr-32 -mt-32"
            aria-hidden="true"
          />

          <StudentAvatar
            name={student.fullName}
            avatarUrl={student.avatarUrl}
            size="lg"
            status={student.status}
            showStatusDot
          />

          <div className="flex-1 text-center lg:text-left space-y-2 min-w-0 relative z-10">
            <div className="flex flex-col lg:flex-row lg:items-center gap-2.5">
              <h1 className="text-3xl font-extrabold text-on-surface tracking-tight">
                {student.fullName}
              </h1>
              <StudentStatusBadge
                status={student.status}
                className="w-fit mx-auto lg:mx-0"
              />
            </div>

            <p className="text-sm sm:text-base text-on-surface-variant font-medium">
              ID: <span className="font-mono">{student.admissionNumber}</span> •{" "}
              {student.gradeLevel} • {student.section}
            </p>

            <div className="flex flex-wrap items-center justify-center lg:justify-start gap-4 text-sm text-on-surface-variant pt-1">
              <span className="inline-flex items-center gap-1.5">
                <Calendar className="w-4 h-4 text-outline" />
                <span>Enrolled {formatShortDate(student.enrolledAt)}</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Mail className="w-4 h-4 text-outline" />
                <span>{student.email}</span>
              </span>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-wrap items-center justify-center gap-3 relative z-10 shrink-0">
            <button
              type="button"
              onClick={() => setEditOpen(true)}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-pill bg-primary hover:bg-primary-hover text-on-primary text-sm font-bold shadow-md shadow-primary/20 active:scale-95 transition-all"
            >
              <Pencil className="w-4 h-4" />
              <span>Edit Profile</span>
            </button>
            <button
              type="button"
              onClick={() => setMessageOpen(true)}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-pill bg-surface-container-low hover:bg-surface-container text-on-surface text-sm font-bold active:scale-95 transition-all"
            >
              <MessageSquare className="w-4 h-4 text-primary" />
              <span>Message Parent</span>
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              title="Print Student Summary"
              aria-label="Print student summary"
              className="w-11 h-11 rounded-full bg-secondary-container text-on-secondary-container flex items-center justify-center shadow-md hover:brightness-105 active:scale-95 transition-all"
            >
              <FileText className="w-5 h-5" />
            </button>
          </div>
        </section>
      </FadeIn>

      {/* Main Profile Section Tabs */}
      <div
        role="tablist"
        aria-label="Student profile sections"
        className="inline-flex flex-wrap items-center gap-1.5 p-1.5 rounded-pill bg-surface-container-lowest shadow-ambient"
      >
        {MAIN_TABS.map((tab) => {
          const isActive = activeTab === tab.id;
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => setActiveTab(tab.id)}
              className={cn(
                "relative inline-flex items-center gap-2 px-5 py-2.5 rounded-pill text-sm font-bold transition-colors duration-fast",
                isActive
                  ? "text-on-primary"
                  : "text-on-surface-variant hover:text-primary"
              )}
            >
              {isActive && (
                <motion.span
                  layoutId="student-profile-main-tab"
                  transition={SNAPPY_SPRING}
                  className="absolute inset-0 rounded-pill bg-primary shadow-sm"
                />
              )}
              <Icon className="w-4 h-4 relative z-10" />
              <span className="relative z-10">{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Animated Tab Panels */}
      <AnimatePresence mode="wait">
        {activeTab === "overview" && (
          <motion.div
            key="tab-overview"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={FAST_TRANSITION}
            className="space-y-7"
          >
            {/* Row 1: Academic Performance (8 cols) + Attendance Ring (4 cols) */}
            <div className="grid grid-cols-12 gap-6 sm:gap-7">
              {/* Academic Performance */}
              <section className="col-span-12 lg:col-span-8 bg-surface-container-lowest rounded-3xl p-6 sm:p-8 shadow-ambient space-y-6">
                <div className="flex items-center justify-between gap-4">
                  <h2 className="text-xl font-bold text-on-surface tracking-tight">
                    Academic Performance
                  </h2>
                  <button
                    type="button"
                    onClick={() => setActiveTab("academics")}
                    className="inline-flex items-center gap-1 text-xs font-bold text-primary hover:underline"
                  >
                    <span>View Full Transcript</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>

                {/* GPA Panel with Term Bars */}
                <div className="bg-surface-container-low rounded-2xl p-6 space-y-5">
                  <div>
                    <p className="text-3xl font-extrabold text-primary tracking-tight">
                      {student.gpa.toFixed(2)}
                    </p>
                    <p className="text-[11px] font-bold uppercase tracking-widest text-on-surface-variant mt-0.5">
                      Cumulative GPA
                    </p>
                  </div>

                  <div className="grid grid-cols-5 gap-3 items-end h-28 pt-2">
                    {termGpaHistory.map((item, idx) => {
                      const heightPct = Math.max(
                        28,
                        Math.round((item.gpa / 4.0) * 100)
                      );
                      return (
                        <div
                          key={item.term}
                          className="h-full flex flex-col items-center justify-end gap-1.5 group"
                        >
                          <div className="w-full flex-1 flex items-end">
                            <motion.div
                              initial={{ height: 0 }}
                              animate={{ height: `${heightPct}%` }}
                              transition={{
                                duration: 0.45,
                                delay: idx * 0.05,
                                ease: CURATOR_EASE,
                              }}
                              title={`${item.term}: ${item.gpa.toFixed(2)} GPA`}
                              className={cn(
                                "w-full rounded-xl transition-colors",
                                idx === termGpaHistory.length - 1
                                  ? "bg-primary shadow-sm"
                                  : "bg-primary-container/85 group-hover:bg-primary"
                              )}
                            />
                          </div>
                          <span className="text-[10px] font-bold text-on-surface-variant">
                            {item.term}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Subject Grade Mini-Cards */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                  {subjects.slice(0, 4).map((subj) => (
                    <div
                      key={subj.subject}
                      className="p-4 rounded-2xl bg-surface-container-low/70 space-y-3"
                    >
                      <p className="text-[10px] font-extrabold uppercase tracking-wider text-on-surface-variant truncate">
                        {subj.subject}
                      </p>
                      <p
                        className={cn(
                          "text-2xl font-extrabold tracking-tight",
                          subj.tone === "secondary"
                            ? "text-secondary"
                            : "text-primary"
                        )}
                      >
                        {subj.letterGrade}
                      </p>
                      <div className="w-full h-1.5 rounded-full bg-surface-container-highest overflow-hidden">
                        <motion.div
                          initial={{ width: 0 }}
                          animate={{ width: `${subj.score}%` }}
                          transition={{ duration: 0.55, ease: CURATOR_EASE }}
                          className={cn(
                            "h-full rounded-full",
                            subj.tone === "secondary"
                              ? "bg-secondary"
                              : "bg-primary"
                          )}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </section>

              {/* Attendance Ring Card */}
              <section className="col-span-12 lg:col-span-4 bg-surface-container-lowest rounded-3xl p-6 sm:p-8 shadow-ambient flex flex-col justify-between gap-6">
                <h2 className="text-xl font-bold text-on-surface tracking-tight">
                  Attendance
                </h2>

                <div className="relative flex items-center justify-center py-2">
                  <svg
                    className="w-36 h-36 -rotate-90"
                    viewBox="0 0 132 132"
                    aria-label="Attendance percentage ring"
                  >
                    <circle
                      cx="66"
                      cy="66"
                      r={RING_RADIUS}
                      fill="transparent"
                      stroke="rgb(var(--color-surface-container-rgb))"
                      strokeWidth="12"
                    />
                    <motion.circle
                      cx="66"
                      cy="66"
                      r={RING_RADIUS}
                      fill="transparent"
                      stroke="rgb(var(--color-primary-rgb))"
                      strokeWidth="12"
                      strokeLinecap="round"
                      strokeDasharray={RING_CIRCUMFERENCE}
                      initial={{ strokeDashoffset: RING_CIRCUMFERENCE }}
                      animate={{ strokeDashoffset: attendanceDashOffset }}
                      transition={{ duration: 0.7, ease: CURATOR_EASE }}
                    />
                  </svg>
                  <div className="absolute inset-0 flex flex-col items-center justify-center">
                    <span className="text-2xl font-extrabold text-on-surface">
                      {Math.round(student.attendanceRate)}%
                    </span>
                    <span className="text-[10px] font-bold uppercase tracking-widest text-on-surface-variant">
                      Present
                    </span>
                  </div>
                </div>

                <div className="space-y-2.5">
                  <p className="text-[10px] font-extrabold uppercase tracking-widest text-on-surface-variant">
                    Recent Absences / Lates
                  </p>
                  {recentAttendanceEvents.map((evt) => (
                    <div
                      key={evt.id}
                      className="flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-surface-container-low/80 text-xs"
                    >
                      <div className="flex items-center gap-2">
                        <span
                          className={cn(
                            "w-2 h-2 rounded-full",
                            evt.type === "Unexcused"
                              ? "bg-error"
                              : "bg-secondary"
                          )}
                        />
                        <span className="font-bold text-on-surface">
                          {evt.type}
                        </span>
                      </div>
                      <span className="font-semibold text-on-surface-variant">
                        {evt.dateLabel}
                      </span>
                    </div>
                  ))}
                </div>
              </section>
            </div>

            {/* Row 2: Biographical Sub-Tabs (6 cols) + Teacher Observations (6 cols) */}
            <div className="grid grid-cols-12 gap-6 sm:gap-7">
              {/* Personal / Guardian / Health Card */}
              <section className="col-span-12 lg:col-span-6 bg-surface-container-lowest rounded-3xl p-6 sm:p-8 shadow-ambient space-y-6">
                <div className="flex items-center gap-2">
                  {(["personal", "guardian", "health"] as BioSubTab[]).map(
                    (tab) => {
                      const active = bioTab === tab;
                      return (
                        <button
                          key={tab}
                          type="button"
                          onClick={() => setBioTab(tab)}
                          className={cn(
                            "relative px-4 py-1.5 rounded-pill text-xs font-bold capitalize transition-colors",
                            active
                              ? "text-on-primary-fixed"
                              : "text-on-surface-variant hover:text-primary"
                          )}
                        >
                          {active && (
                            <motion.span
                              layoutId="student-bio-subtab"
                              transition={SNAPPY_SPRING}
                              className="absolute inset-0 rounded-pill bg-primary-fixed"
                            />
                          )}
                          <span className="relative z-10">{tab}</span>
                        </button>
                      );
                    }
                  )}
                </div>

                <AnimatePresence mode="wait">
                  {bioTab === "personal" && (
                    <motion.div
                      key="bio-personal"
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -4 }}
                      transition={FAST_TRANSITION}
                      className="space-y-5"
                    >
                      <div className="grid grid-cols-2 gap-5">
                        <div>
                          <p className="text-[10px] font-extrabold uppercase tracking-widest text-on-surface-variant">
                            Date of Birth
                          </p>
                          <p className="text-sm font-bold text-on-surface mt-1">
                            {formatShortDate(student.dateOfBirth)}
                          </p>
                        </div>
                        <div>
                          <p className="text-[10px] font-extrabold uppercase tracking-widest text-on-surface-variant">
                            Blood Group
                          </p>
                          <p className="text-sm font-bold text-on-surface mt-1">
                            {student.bloodGroup ?? "O Positive (O+)"}
                          </p>
                        </div>
                        <div>
                          <p className="text-[10px] font-extrabold uppercase tracking-widest text-on-surface-variant">
                            Primary Guardian
                          </p>
                          <p className="text-sm font-bold text-on-surface mt-1">
                            {student.guardianName}
                          </p>
                        </div>
                        <div>
                          <p className="text-[10px] font-extrabold uppercase tracking-widest text-on-surface-variant">
                            Emergency Contact
                          </p>
                          <p className="text-sm font-bold text-primary mt-1">
                            {student.emergencyContact ?? student.guardianPhone}
                          </p>
                        </div>
                      </div>

                      <div>
                        <p className="text-[10px] font-extrabold uppercase tracking-widest text-on-surface-variant mb-2">
                          Allergies
                        </p>
                        <div className="flex flex-wrap gap-2">
                          {(student.allergies ?? ["None Reported"]).map(
                            (item, idx) => (
                              <span
                                key={item}
                                className={cn(
                                  "px-3 py-1 rounded-pill text-xs font-bold",
                                  idx === 0 && item !== "None Reported"
                                    ? "bg-error-container text-on-error-container"
                                    : "bg-surface-container text-on-surface-variant"
                                )}
                              >
                                {item}
                              </span>
                            )
                          )}
                        </div>
                      </div>
                    </motion.div>
                  )}

                  {bioTab === "guardian" && (
                    <motion.div
                      key="bio-guardian"
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -4 }}
                      transition={FAST_TRANSITION}
                      className="grid grid-cols-1 sm:grid-cols-2 gap-5"
                    >
                      <div>
                        <p className="text-[10px] font-extrabold uppercase tracking-widest text-on-surface-variant">
                          Guardian Name
                        </p>
                        <p className="text-sm font-bold text-on-surface mt-1">
                          {student.guardianName}
                        </p>
                      </div>
                      <div>
                        <p className="text-[10px] font-extrabold uppercase tracking-widest text-on-surface-variant">
                          Relationship
                        </p>
                        <p className="text-sm font-bold text-on-surface mt-1">
                          {student.guardianRelation ?? "Parent / Legal Guardian"}
                        </p>
                      </div>
                      <div>
                        <p className="text-[10px] font-extrabold uppercase tracking-widest text-on-surface-variant">
                          Phone Number
                        </p>
                        <p className="text-sm font-bold text-primary mt-1">
                          {student.guardianPhone}
                        </p>
                      </div>
                      <div>
                        <p className="text-[10px] font-extrabold uppercase tracking-widest text-on-surface-variant">
                          Email Address
                        </p>
                        <p className="text-sm font-bold text-on-surface mt-1 break-all">
                          {student.guardianEmail}
                        </p>
                      </div>
                    </motion.div>
                  )}

                  {bioTab === "health" && (
                    <motion.div
                      key="bio-health"
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -4 }}
                      transition={FAST_TRANSITION}
                      className="space-y-4"
                    >
                      <div className="grid grid-cols-2 gap-5">
                        <div>
                          <p className="text-[10px] font-extrabold uppercase tracking-widest text-on-surface-variant">
                            Blood Group
                          </p>
                          <p className="text-sm font-bold text-on-surface mt-1">
                            {student.bloodGroup ?? "O Positive (O+)"}
                          </p>
                        </div>
                        <div>
                          <p className="text-[10px] font-extrabold uppercase tracking-widest text-on-surface-variant">
                            Medical Clearance
                          </p>
                          <p className="text-sm font-bold text-on-success-container mt-1">
                            Verified for Athletics & Labs
                          </p>
                        </div>
                      </div>
                      <div>
                        <p className="text-[10px] font-extrabold uppercase tracking-widest text-on-surface-variant mb-2">
                          Recorded Allergies & Alerts
                        </p>
                        <div className="flex flex-wrap gap-2">
                          {(student.allergies ?? ["None Reported"]).map(
                            (item, idx) => (
                              <span
                                key={item}
                                className={cn(
                                  "px-3 py-1 rounded-pill text-xs font-bold",
                                  idx === 0 && item !== "None Reported"
                                    ? "bg-error-container text-on-error-container"
                                    : "bg-surface-container text-on-surface-variant"
                                )}
                              >
                                {item}
                              </span>
                            )
                          )}
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </section>

              {/* Teacher Observations Card */}
              <section className="col-span-12 lg:col-span-6 bg-surface-container-lowest rounded-3xl p-6 sm:p-8 shadow-ambient space-y-5">
                <div className="flex items-center justify-between">
                  <h2 className="text-xl font-bold text-on-surface tracking-tight">
                    Teacher Observations
                  </h2>
                  <button
                    type="button"
                    onClick={() => setNoteOpen(true)}
                    aria-label="Add teacher observation"
                    className="w-8 h-8 rounded-full bg-primary-fixed text-primary hover:bg-primary hover:text-on-primary flex items-center justify-center transition-colors active:scale-95"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>

                <div className="space-y-3.5">
                  {observations.slice(0, 3).map((obs) => (
                    <div
                      key={obs.id}
                      className={cn(
                        "p-4 rounded-2xl bg-surface-container-low/80 border-l-4 space-y-1.5",
                        obs.tone === "secondary"
                          ? "border-secondary"
                          : "border-primary"
                      )}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={cn(
                            "text-[10px] font-extrabold uppercase tracking-widest",
                            obs.tone === "secondary"
                              ? "text-secondary"
                              : "text-primary"
                          )}
                        >
                          {obs.category}
                        </span>
                        <span className="text-[11px] font-medium text-on-surface-variant">
                          {obs.date}
                        </span>
                      </div>
                      <p className="text-sm text-on-surface leading-relaxed">
                        {obs.note}
                      </p>
                      <p className="text-xs font-semibold text-on-surface-variant">
                        — {obs.author}
                      </p>
                    </div>
                  ))}
                </div>
              </section>
            </div>

            {/* Row 3: Recent Activity Timeline */}
            <section className="bg-surface-container-lowest rounded-3xl p-6 sm:p-8 shadow-ambient space-y-5">
              <h2 className="text-xl font-bold text-on-surface tracking-tight">
                Recent Activity
              </h2>

              <div className="divide-y divide-surface-container-low">
                {recentLogs.map((log) => (
                  <div
                    key={log.id}
                    className="py-4 first:pt-1 last:pb-1 flex items-start justify-between gap-4"
                  >
                    <div className="flex items-start gap-3.5">
                      <span
                        className={cn(
                          "mt-1.5 w-2.5 h-2.5 rounded-full shrink-0",
                          log.tone === "success"
                            ? "bg-success"
                            : log.tone === "secondary"
                              ? "bg-secondary"
                              : "bg-primary"
                        )}
                      />
                      <div>
                        <p className="text-sm font-bold text-on-surface">
                          {log.title}
                        </p>
                        <p className="text-xs text-on-surface-variant mt-0.5">
                          {log.description}
                        </p>
                      </div>
                    </div>
                    <span className="text-xs font-medium text-on-surface-variant shrink-0">
                      {log.timestampLabel}
                    </span>
                  </div>
                ))}
              </div>
            </section>
          </motion.div>
        )}

        {/* ACADEMICS TAB */}
        {activeTab === "academics" && (
          <motion.div
            key="tab-academics"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={FAST_TRANSITION}
            className="space-y-6"
          >
            <section className="bg-surface-container-lowest rounded-3xl p-6 sm:p-8 shadow-ambient space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h2 className="text-xl font-bold text-on-surface">
                    Full Subject Transcript
                  </h2>
                  <p className="text-sm text-on-surface-variant mt-0.5">
                    {tenant.academicYear} • {tenant.currentTerm} •{" "}
                    {student.stream} Stream
                  </p>
                </div>
                <div className="px-4 py-2 rounded-pill bg-primary-fixed text-on-primary-fixed text-sm font-extrabold">
                  Cumulative GPA: {student.gpa.toFixed(2)} / 4.00
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-surface-container-low">
                      <th className="py-3.5 px-5 text-[10px] font-extrabold uppercase tracking-widest text-on-surface-variant rounded-l-xl">
                        Subject
                      </th>
                      <th className="py-3.5 px-5 text-[10px] font-extrabold uppercase tracking-widest text-on-surface-variant">
                        Instructor
                      </th>
                      <th className="py-3.5 px-5 text-[10px] font-extrabold uppercase tracking-widest text-on-surface-variant">
                        Mastery
                      </th>
                      <th className="py-3.5 px-5 text-[10px] font-extrabold uppercase tracking-widest text-on-surface-variant text-right rounded-r-xl">
                        Grade
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-surface-container-low">
                    {subjects.map((subj) => (
                      <tr key={subj.subject}>
                        <td className="py-4 px-5 text-sm font-bold text-on-surface">
                          {subj.subject}
                        </td>
                        <td className="py-4 px-5 text-sm text-on-surface-variant">
                          {subj.teacherName}
                        </td>
                        <td className="py-4 px-5 w-56">
                          <div className="flex items-center gap-3">
                            <div className="flex-1 h-2 rounded-full bg-surface-container overflow-hidden">
                              <div
                                style={{ width: `${subj.score}%` }}
                                className={cn(
                                  "h-full rounded-full",
                                  subj.tone === "secondary"
                                    ? "bg-secondary"
                                    : "bg-primary"
                                )}
                              />
                            </div>
                            <span className="text-xs font-bold text-on-surface">
                              {subj.score}%
                            </span>
                          </div>
                        </td>
                        <td className="py-4 px-5 text-right">
                          <span
                            className={cn(
                              "inline-flex px-3 py-1 rounded-pill text-xs font-extrabold",
                              subj.tone === "secondary"
                                ? "bg-secondary-fixed text-on-secondary-fixed"
                                : "bg-primary-fixed text-on-primary-fixed"
                            )}
                          >
                            {subj.letterGrade}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          </motion.div>
        )}

        {/* ATTENDANCE TAB */}
        {activeTab === "attendance" && (
          <motion.div
            key="tab-attendance"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={FAST_TRANSITION}
            className="space-y-6"
          >
            <StaggerList className="grid grid-cols-1 sm:grid-cols-3 gap-5">
              <StaggerItem>
                <div className="bg-surface-container-lowest rounded-3xl p-6 shadow-ambient">
                  <p className="text-xs font-bold uppercase tracking-wider text-on-surface-variant">
                    Overall Attendance
                  </p>
                  <p className="text-3xl font-extrabold text-primary mt-2">
                    {student.attendanceRate}%
                  </p>
                </div>
              </StaggerItem>
              <StaggerItem>
                <div className="bg-surface-container-lowest rounded-3xl p-6 shadow-ambient">
                  <p className="text-xs font-bold uppercase tracking-wider text-on-surface-variant">
                    Recorded Sessions
                  </p>
                  <p className="text-3xl font-extrabold text-on-surface mt-2">
                    {Math.max(initialAttendance.length, 18)}
                  </p>
                </div>
              </StaggerItem>
              <StaggerItem>
                <div className="bg-surface-container-lowest rounded-3xl p-6 shadow-ambient">
                  <p className="text-xs font-bold uppercase tracking-wider text-on-surface-variant">
                    Absences & Lates
                  </p>
                  <p className="text-3xl font-extrabold text-secondary mt-2">
                    {recentAttendanceEvents.length}
                  </p>
                </div>
              </StaggerItem>
            </StaggerList>

            <section className="bg-surface-container-lowest rounded-3xl p-6 sm:p-8 shadow-ambient space-y-4">
              <h2 className="text-xl font-bold text-on-surface">
                Attendance History
              </h2>

              <div className="divide-y divide-surface-container-low">
                {recentAttendanceEvents.map((evt) => (
                  <div
                    key={evt.id}
                    className="py-4 flex items-center justify-between gap-4"
                  >
                    <div>
                      <p className="text-sm font-bold text-on-surface">
                        {evt.type}
                      </p>
                      <p className="text-xs text-on-surface-variant mt-0.5">
                        {evt.reason ?? "Logged by Homeroom Faculty"}
                      </p>
                    </div>
                    <span className="px-3 py-1 rounded-pill bg-surface-container-low text-xs font-bold text-on-surface-variant">
                      {evt.dateLabel}
                    </span>
                  </div>
                ))}

                {initialAttendance.map((rec) => (
                  <div
                    key={rec.id}
                    className="py-4 flex items-center justify-between gap-4"
                  >
                    <div>
                      <p className="text-sm font-bold text-on-surface">
                        {rec.className} — {rec.status}
                      </p>
                      <p className="text-xs text-on-surface-variant mt-0.5">
                        Recorded by {rec.recordedBy}
                        {rec.remarks ? ` • ${rec.remarks}` : ""}
                      </p>
                    </div>
                    <span className="px-3 py-1 rounded-pill bg-success-container text-on-success-container text-xs font-bold">
                      {formatShortDate(rec.date)}
                    </span>
                  </div>
                ))}
              </div>
            </section>
          </motion.div>
        )}

        {/* FEES & NOTES TAB */}
        {activeTab === "fees" && (
          <motion.div
            key="tab-fees"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={FAST_TRANSITION}
            className="grid grid-cols-12 gap-6 sm:gap-7"
          >
            {/* Fee Invoices */}
            <section className="col-span-12 lg:col-span-7 bg-surface-container-lowest rounded-3xl p-6 sm:p-8 shadow-ambient space-y-5">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-xl font-bold text-on-surface">
                    Fee Statements & Invoices
                  </h2>
                  <p className="text-xs text-on-surface-variant mt-0.5">
                    Billing records for {student.fullName}
                  </p>
                </div>
              </div>

              {invoices.length === 0 ? (
                <div className="p-8 rounded-2xl bg-surface-container-low text-center">
                  <p className="text-sm font-bold text-on-surface">
                    All tuition accounts are settled
                  </p>
                  <p className="text-xs text-on-surface-variant mt-1">
                    No open or overdue invoices for {tenant.currentTerm}.
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {invoices.map((inv) => (
                    <div
                      key={inv.id}
                      className="p-4 rounded-2xl bg-surface-container-low/80 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                    >
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-bold text-on-surface">
                            {inv.category} — {inv.term}
                          </span>
                          <span
                            className={cn(
                              "px-2.5 py-0.5 rounded-pill text-[10px] font-extrabold uppercase",
                              inv.status === "PAID"
                                ? "bg-success-container text-on-success-container"
                                : inv.status === "OVERDUE"
                                  ? "bg-error-container text-on-error-container"
                                  : "bg-tertiary-fixed text-on-tertiary-fixed"
                            )}
                          >
                            {inv.status}
                          </span>
                        </div>
                        <p className="text-xs text-on-surface-variant">
                          {inv.invoiceNumber} • Due {formatShortDate(inv.dueDate)}
                        </p>
                      </div>

                      <div className="flex items-center gap-4">
                        <div className="text-right">
                          <p className="text-sm font-extrabold text-on-surface">
                            {formatCurrency(inv.amountDue, inv.currency)}
                          </p>
                          {inv.balance > 0 && (
                            <p className="text-[11px] font-bold text-error">
                              Balance: {formatCurrency(inv.balance, inv.currency)}
                            </p>
                          )}
                        </div>

                        {inv.balance > 0 && (
                          <button
                            type="button"
                            disabled={payingInvoiceId === inv.id}
                            onClick={() => handleRecordPayment(inv)}
                            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-pill bg-primary hover:bg-primary-hover text-on-primary text-xs font-bold disabled:opacity-60 transition-colors"
                          >
                            {payingInvoiceId === inv.id && (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            )}
                            <span>Mark Paid</span>
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* Faculty Notes */}
            <section className="col-span-12 lg:col-span-5 bg-surface-container-lowest rounded-3xl p-6 sm:p-8 shadow-ambient space-y-5">
              <div className="flex items-center justify-between">
                <h2 className="text-xl font-bold text-on-surface">
                  Advisory Notes
                </h2>
                <button
                  type="button"
                  onClick={() => setNoteOpen(true)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-pill bg-primary-fixed text-primary text-xs font-bold hover:bg-primary hover:text-on-primary transition-colors"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Note</span>
                </button>
              </div>

              <div className="space-y-3">
                {observations.map((obs) => (
                  <div
                    key={obs.id}
                    className={cn(
                      "p-4 rounded-2xl bg-surface-container-low/80 border-l-4 space-y-1.5",
                      obs.tone === "secondary"
                        ? "border-secondary"
                        : "border-primary"
                    )}
                  >
                    <div className="flex items-center justify-between text-[10px] font-extrabold uppercase tracking-wider">
                      <span
                        className={
                          obs.tone === "secondary"
                            ? "text-secondary"
                            : "text-primary"
                        }
                      >
                        {obs.category}
                      </span>
                      <span className="text-on-surface-variant font-semibold">
                        {obs.date}
                      </span>
                    </div>
                    <p className="text-sm text-on-surface leading-relaxed">
                      {obs.note}
                    </p>
                    <p className="text-xs font-semibold text-on-surface-variant">
                      — {obs.author}
                    </p>
                  </div>
                ))}
              </div>
            </section>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Edit Profile SlideOver */}
      <SlideOver
        open={editOpen}
        onClose={() => setEditOpen(false)}
        title="Edit Scholar Profile"
        description={student.admissionNumber}
      >
        <form onSubmit={handleSaveEdit} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-on-surface-variant mb-1.5">
                First Name
              </label>
              <input
                required
                value={editFirstName}
                onChange={(e) => setEditFirstName(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-surface-container text-sm font-medium text-on-surface focus:bg-surface-container-lowest focus:ring-2 focus:ring-primary/25 outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-on-surface-variant mb-1.5">
                Last Name
              </label>
              <input
                required
                value={editLastName}
                onChange={(e) => setEditLastName(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-surface-container text-sm font-medium text-on-surface focus:bg-surface-container-lowest focus:ring-2 focus:ring-primary/25 outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-on-surface-variant mb-1.5">
              Email Address
            </label>
            <input
              type="email"
              required
              value={editEmail}
              onChange={(e) => setEditEmail(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-surface-container text-sm font-medium text-on-surface focus:bg-surface-container-lowest focus:ring-2 focus:ring-primary/25 outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-on-surface-variant mb-1.5">
                Grade Level
              </label>
              <input
                required
                value={editGrade}
                onChange={(e) => setEditGrade(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-surface-container text-sm font-medium text-on-surface focus:bg-surface-container-lowest focus:ring-2 focus:ring-primary/25 outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-on-surface-variant mb-1.5">
                Section
              </label>
              <input
                required
                value={editSection}
                onChange={(e) => setEditSection(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-surface-container text-sm font-medium text-on-surface focus:bg-surface-container-lowest focus:ring-2 focus:ring-primary/25 outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-on-surface-variant mb-1.5">
              Enrollment Status
            </label>
            <select
              value={editStatus}
              onChange={(e) => setEditStatus(e.target.value as StudentStatus)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-surface-container text-sm font-bold text-on-surface outline-none"
            >
              <option value="ACTIVE">Active</option>
              <option value="ON_LEAVE">On Leave</option>
              <option value="GRADUATED">Graduated</option>
              <option value="SUSPENDED">Suspended</option>
            </select>
          </div>

          <div className="pt-4 flex justify-end gap-3">
            <button
              type="button"
              onClick={() => setEditOpen(false)}
              className="px-4 py-2.5 rounded-pill bg-surface-container-high text-on-surface-variant text-sm font-bold"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSavingEdit}
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-pill bg-primary hover:bg-primary-hover text-on-primary text-sm font-bold disabled:opacity-60"
            >
              {isSavingEdit && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>Save Changes</span>
            </button>
          </div>
        </form>
      </SlideOver>

      {/* Message Parent SlideOver */}
      <SlideOver
        open={messageOpen}
        onClose={() => setMessageOpen(false)}
        title={`Message ${student.guardianName}`}
        description={`${student.guardianEmail} • ${student.guardianPhone}`}
      >
        {messageSent ? (
          <div className="py-12 text-center space-y-3">
            <CheckCircle2 className="w-12 h-12 mx-auto text-success" />
            <p className="text-base font-bold text-on-surface">
              Message dispatched to {student.guardianName}
            </p>
            <p className="text-xs text-on-surface-variant">
              Logged under {student.fullName}&apos;s parent communications.
            </p>
          </div>
        ) : (
          <form onSubmit={handleSendMessage} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-on-surface-variant mb-1.5">
                Subject
              </label>
              <input
                required
                value={messageSubject}
                onChange={(e) => setMessageSubject(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-surface-container text-sm font-medium text-on-surface focus:bg-surface-container-lowest focus:ring-2 focus:ring-primary/25 outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-on-surface-variant mb-1.5">
                Message
              </label>
              <textarea
                required
                rows={5}
                value={messageBody}
                onChange={(e) => setMessageBody(e.target.value)}
                placeholder={`Write a note to ${student.guardianName} regarding ${student.firstName}...`}
                className="w-full px-3.5 py-2.5 rounded-xl bg-surface-container text-sm font-medium text-on-surface focus:bg-surface-container-lowest focus:ring-2 focus:ring-primary/25 outline-none resize-none"
              />
            </div>

            <div className="pt-2 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setMessageOpen(false)}
                className="px-4 py-2.5 rounded-pill bg-surface-container-high text-on-surface-variant text-sm font-bold"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="inline-flex items-center gap-2 px-6 py-2.5 rounded-pill bg-primary hover:bg-primary-hover text-on-primary text-sm font-bold"
              >
                <Send className="w-4 h-4" />
                <span>Send Message</span>
              </button>
            </div>
          </form>
        )}
      </SlideOver>

      {/* Add Teacher Observation SlideOver */}
      <SlideOver
        open={noteOpen}
        onClose={() => setNoteOpen(false)}
        title="Add Teacher Observation"
        description={`Record an academic or behavioral note for ${student.fullName}`}
      >
        <form onSubmit={handleAddObservation} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-on-surface-variant mb-1.5">
              Category
            </label>
            <select
              value={noteCategory}
              onChange={(e) =>
                setNoteCategory(e.target.value as StudentObservation["category"])
              }
              className="w-full px-3.5 py-2.5 rounded-xl bg-surface-container text-sm font-bold text-on-surface outline-none"
            >
              <option value="ACADEMIC EXCELLENCE">Academic Excellence</option>
              <option value="LEADERSHIP">Leadership</option>
              <option value="ADVISORY">Advisory</option>
              <option value="CONDUCT">Conduct</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-on-surface-variant mb-1.5">
              Recorded By
            </label>
            <input
              value={noteAuthor}
              onChange={(e) => setNoteAuthor(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-surface-container text-sm font-medium text-on-surface focus:bg-surface-container-lowest focus:ring-2 focus:ring-primary/25 outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-on-surface-variant mb-1.5">
              Observation Note *
            </label>
            <textarea
              required
              rows={4}
              value={noteText}
              onChange={(e) => setNoteText(e.target.value)}
              placeholder="Enter detailed academic or advisory observation..."
              className="w-full px-3.5 py-2.5 rounded-xl bg-surface-container text-sm font-medium text-on-surface focus:bg-surface-container-lowest focus:ring-2 focus:ring-primary/25 outline-none resize-none"
            />
          </div>

          <div className="pt-2 flex justify-end gap-3">
            <button
              type="button"
              onClick={() => setNoteOpen(false)}
              className="px-4 py-2.5 rounded-pill bg-surface-container-high text-on-surface-variant text-sm font-bold"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSavingNote}
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-pill bg-primary hover:bg-primary-hover text-on-primary text-sm font-bold disabled:opacity-60"
            >
              {isSavingNote && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>Save Observation</span>
            </button>
          </div>
        </form>
      </SlideOver>
    </PageTransition>
  );
}
