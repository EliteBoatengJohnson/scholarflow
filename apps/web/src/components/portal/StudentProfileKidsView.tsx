"use client";

import { useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowRight,
  Award,
  CheckCircle2,
  Clock,
  Droplets,
  Mail,
  MessageSquare,
  Phone,
  Send,
  ShieldCheck,
  Stethoscope,
  Users,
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
import type { PortalAssignedTeacher } from "@/lib/api";
import { cn } from "@/lib/utils";

export function StudentProfileKidsView() {
  const { tenantHref } = useTenant();
  const { wards, activeWard, setActiveWardId, loading, sendQuickReply } =
    usePortalWard();

  const [selectedTeacher, setSelectedTeacher] =
    useState<PortalAssignedTeacher | null>(null);
  const [teacherNote, setTeacherNote] = useState("");
  const [sendingNote, setSendingNote] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 3000);
  };

  const handleSendTeacherMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTeacher || !teacherNote.trim()) return;
    setSendingNote(true);
    try {
      await sendQuickReply(selectedTeacher.fullName, teacherNote.trim());
      setTeacherNote("");
      setSelectedTeacher(null);
      showToast(`Message sent to ${selectedTeacher.fullName}.`);
    } finally {
      setSendingNote(false);
    }
  };

  if (loading || !activeWard) {
    return (
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 animate-pulse">
        <div className="lg:col-span-4 h-96 rounded-card-lg bg-surface-container" />
        <div className="lg:col-span-8 space-y-6">
          <div className="h-48 rounded-card-lg bg-surface-container" />
          <div className="h-44 rounded-card-lg bg-surface-container" />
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
        {/* Page Header + Ward Switcher */}
        <FadeIn>
          <header className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
            <div>
              <h1 className="text-3xl lg:text-4xl font-extrabold text-primary tracking-tight">
                Student Profile
              </h1>
              <p className="text-on-surface-variant text-sm mt-1.5">
                Assigned faculty, health records, and verified emergency
                contacts for your children.
              </p>
            </div>

            {wards.length > 1 && (
              <div className="inline-flex flex-wrap bg-surface-container rounded-full p-1.5 gap-1 self-start shadow-ambient">
                {wards.map((ward) => {
                  const selected = ward.id === activeWard.id;
                  return (
                    <button
                      key={ward.id}
                      type="button"
                      onClick={() => setActiveWardId(ward.id)}
                      className={cn(
                        "flex items-center gap-2 px-4 py-2 rounded-full text-xs font-bold transition-all",
                        selected
                          ? "bg-primary text-on-primary shadow-sm"
                          : "text-on-surface-variant hover:text-primary"
                      )}
                    >
                      <span>{ward.fullName}</span>
                      <span
                        className={cn(
                          "text-[10px] px-1.5 py-0.5 rounded-full",
                          selected
                            ? "bg-white/20 text-on-primary"
                            : "bg-surface-container-highest text-on-surface-variant"
                        )}
                      >
                        {ward.gradeSection}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </header>
        </FadeIn>

        {/* Full-Width 12-Column Responsive Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left 4 Cols: Identity, Metrics & Primary Dossier Link (#24) */}
          <FadeIn delay={0.04} className="lg:col-span-4">
            <div className="bg-surface-container-lowest rounded-card-lg p-7 shadow-ambient text-center space-y-6">
              <div>
                <div className="relative inline-block mb-4">
                  <div className="w-32 h-32 rounded-[2rem] bg-surface-container-lowest shadow-floating p-1.5 ring-4 ring-primary/5 mx-auto">
                    <div className="w-full h-full rounded-[1.6rem] bg-primary-gradient text-on-primary flex items-center justify-center text-3xl font-black tracking-tight">
                      {activeWard.initials}
                    </div>
                  </div>
                  <div className="absolute -bottom-2 -right-2 bg-secondary-container text-on-secondary px-3.5 py-1 rounded-full text-xs font-bold shadow-md">
                    {activeWard.gradeSection}
                  </div>
                </div>

                <h2 className="text-2xl font-extrabold text-on-surface tracking-tight">
                  {activeWard.fullName}
                </h2>
                <p className="text-on-surface-variant font-medium text-sm mt-1">
                  Student ID: {activeWard.admissionNumber}
                </p>
              </div>

              {/* 3-Up Bento Stats */}
              <div className="grid grid-cols-3 gap-2.5">
                <div className="bg-surface-container-low p-3.5 rounded-2xl">
                  <p className="text-[10px] uppercase tracking-wider text-on-surface-variant font-bold">
                    GPA
                  </p>
                  <p className="text-xl font-extrabold text-primary mt-1">
                    {activeWard.gpa.toFixed(2)}
                  </p>
                </div>
                <div className="bg-surface-container-low p-3.5 rounded-2xl">
                  <p className="text-[10px] uppercase tracking-wider text-on-surface-variant font-bold">
                    Attend.
                  </p>
                  <p className="text-xl font-extrabold text-primary mt-1">
                    {activeWard.attendanceRate}%
                  </p>
                </div>
                <div className="bg-surface-container-low p-3.5 rounded-2xl">
                  <p className="text-[10px] uppercase tracking-wider text-on-surface-variant font-bold">
                    Merit
                  </p>
                  <p className="text-xl font-extrabold text-secondary mt-1">
                    {activeWard.meritPoints}
                  </p>
                </div>
              </div>

              {/* Standing Summary Badge */}
              <div className="p-4 rounded-2xl bg-primary-fixed/40 flex items-center justify-between text-left">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-wider text-primary">
                    Academic Standing
                  </p>
                  <p className="text-sm font-extrabold text-on-primary-fixed mt-0.5">
                    {activeWard.gpaTagline} • {activeWard.classStanding}
                  </p>
                </div>
                <Award className="w-6 h-6 text-primary shrink-0" />
              </div>

              <div className="space-y-2.5 pt-1">
                <Link
                  href={tenantHref(`students/${activeWard.studentId}`)}
                  className="w-full bg-primary-gradient hover:opacity-95 text-on-primary py-3.5 rounded-full font-bold text-sm shadow-floating flex items-center justify-center gap-2 active:scale-[0.99] transition-all"
                >
                  <span>View Full Student Record</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <Link
                  href={tenantHref("portal/report-card")}
                  className="w-full bg-surface-container hover:bg-surface-container-high text-on-surface py-3 rounded-full font-bold text-xs flex items-center justify-center gap-2 transition-colors"
                >
                  <span>Open Semester Report Card</span>
                </Link>
              </div>
            </div>
          </FadeIn>

          {/* Right 8 Cols: Teachers Grid + Health & Records + Emergency Contacts */}
          <div className="lg:col-span-8 space-y-6">
            {/* Assigned Teachers Grid */}
            <FadeIn delay={0.07}>
              <section className="bg-surface-container-lowest rounded-card-lg p-6 sm:p-7 shadow-ambient space-y-5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <Users className="w-5 h-5 text-primary" />
                    <h2 className="text-lg font-extrabold text-on-surface">
                      Assigned Teachers
                    </h2>
                  </div>
                  <Link
                    href={tenantHref("portal/messages")}
                    className="text-xs font-bold text-primary hover:underline"
                  >
                    Open Inbox
                  </Link>
                </div>

                <StaggerList className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {activeWard.assignedTeachers.map((teacher) => {
                    const avatarTone =
                      teacher.accentTone === "primary"
                        ? "bg-primary-fixed text-on-primary-fixed"
                        : teacher.accentTone === "secondary"
                        ? "bg-secondary-fixed text-on-secondary-fixed"
                        : "bg-tertiary-fixed text-on-tertiary-fixed";

                    return (
                      <StaggerItem key={teacher.id}>
                        <div className="p-4 rounded-2xl bg-surface-container-low hover:bg-surface-container transition-colors flex items-center justify-between gap-3">
                          <div className="flex items-center gap-3.5 min-w-0">
                            <div
                              className={cn(
                                "w-12 h-12 rounded-full flex items-center justify-center text-xs font-extrabold shrink-0",
                                avatarTone
                              )}
                            >
                              {teacher.initials}
                            </div>
                            <div className="min-w-0">
                              <p className="text-sm font-bold text-on-surface truncate">
                                {teacher.fullName}
                              </p>
                              <p className="text-xs font-semibold text-primary truncate">
                                {teacher.subject}
                              </p>
                              <p className="text-[11px] text-on-surface-variant truncate mt-0.5">
                                {teacher.officeHours}
                              </p>
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={() => setSelectedTeacher(teacher)}
                            aria-label={`Message ${teacher.fullName}`}
                            className="w-9 h-9 rounded-full bg-surface-container-lowest hover:bg-primary hover:text-on-primary text-primary flex items-center justify-center shadow-sm transition-colors shrink-0 active:scale-95"
                          >
                            <MessageSquare className="w-4 h-4" />
                          </button>
                        </div>
                      </StaggerItem>
                    );
                  })}
                </StaggerList>
              </section>
            </FadeIn>

            {/* Health & Records */}
            <FadeIn delay={0.1}>
              <section className="bg-surface-container-low rounded-card-lg p-6 sm:p-7 space-y-5">
                <div className="flex items-center justify-between">
                  <h2 className="text-lg font-extrabold text-on-surface">
                    Health &amp; Records
                  </h2>
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-success bg-success-container px-3 py-1 rounded-full">
                    <ShieldCheck className="w-3.5 h-3.5" />
                    Medical Cleared
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="bg-surface-container-lowest p-5 rounded-card flex items-center gap-4 shadow-ambient">
                    <div className="w-12 h-12 rounded-full bg-error-container/40 flex items-center justify-center text-error shrink-0">
                      <Stethoscope className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-on-surface-variant">
                        Allergies
                      </p>
                      <p className="text-base font-extrabold text-on-surface truncate mt-0.5">
                        {activeWard.health.allergies}
                      </p>
                    </div>
                  </div>

                  <div className="bg-surface-container-lowest p-5 rounded-card flex items-center gap-4 shadow-ambient">
                    <div className="w-12 h-12 rounded-full bg-primary-container/10 flex items-center justify-center text-primary shrink-0">
                      <Droplets className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-on-surface-variant">
                        Blood Group
                      </p>
                      <p className="text-base font-extrabold text-on-surface truncate mt-0.5">
                        {activeWard.health.bloodGroup}
                      </p>
                    </div>
                  </div>
                </div>

                <p className="text-xs text-on-surface-variant leading-relaxed">
                  {activeWard.health.medicalNotes}
                </p>
              </section>
            </FadeIn>

            {/* Emergency Contacts Grid */}
            <FadeIn delay={0.13}>
              <section className="bg-surface-container-lowest rounded-card-lg p-6 sm:p-7 shadow-ambient space-y-4">
                <h2 className="text-lg font-extrabold text-on-surface">
                  Emergency Contacts
                </h2>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {activeWard.emergencyContacts.map((contact, idx) => (
                    <div
                      key={contact.id}
                      className="flex items-center justify-between bg-surface-container-low p-4 rounded-2xl gap-3"
                    >
                      <div className="flex items-center gap-3.5 min-w-0">
                        <div
                          className={cn(
                            "w-11 h-11 rounded-full flex items-center justify-center text-xs font-extrabold shrink-0",
                            idx === 0
                              ? "bg-tertiary-fixed text-on-tertiary-fixed"
                              : "bg-surface-container-highest text-on-surface"
                          )}
                        >
                          {contact.initials}
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-bold text-on-surface truncate">
                            {contact.name}
                          </p>
                          <p className="text-xs text-on-surface-variant truncate">
                            {contact.relation} • {contact.priority}
                          </p>
                          <p className="text-[11px] font-semibold text-primary mt-0.5">
                            {contact.phone}
                          </p>
                        </div>
                      </div>

                      <a
                        href={`tel:${contact.phone.replace(/[^+\d]/g, "")}`}
                        onClick={() =>
                          showToast(`Dialing ${contact.name} (${contact.phone})`)
                        }
                        aria-label={`Call ${contact.name}`}
                        className="w-10 h-10 rounded-full bg-surface-container-lowest hover:bg-primary hover:text-on-primary flex items-center justify-center text-primary shadow-sm transition-colors active:scale-95 shrink-0"
                      >
                        <Phone className="w-4 h-4" />
                      </a>
                    </div>
                  ))}
                </div>
              </section>
            </FadeIn>
          </div>
        </div>
      </div>

      {/* Individual Teacher Contact SlideOver */}
      <SlideOver
        open={selectedTeacher !== null}
        onClose={() => setSelectedTeacher(null)}
        title={selectedTeacher?.fullName ?? ""}
        description={selectedTeacher?.subject ?? ""}
      >
        {selectedTeacher && (
          <div className="space-y-5">
            <div className="p-4 rounded-2xl bg-surface-container-low space-y-2.5 text-xs">
              <p className="flex items-center gap-2 font-bold text-on-surface">
                <Mail className="w-4 h-4 text-primary" />
                {selectedTeacher.email}
              </p>
              <p className="flex items-center gap-2 text-on-surface-variant">
                <Clock className="w-4 h-4 text-secondary" />
                Office Hours: {selectedTeacher.officeHours}
              </p>
            </div>

            <form onSubmit={handleSendTeacherMessage} className="space-y-3">
              <label className="block text-xs font-bold uppercase tracking-wider text-on-surface-variant">
                Direct Note Regarding {activeWard.firstName}
              </label>
              <textarea
                rows={4}
                value={teacherNote}
                onChange={(e) => setTeacherNote(e.target.value)}
                placeholder={`Write a quick note to ${selectedTeacher.fullName}...`}
                className="w-full p-3.5 rounded-2xl bg-surface-container text-sm text-on-surface placeholder:text-outline focus:outline-none focus:ring-2 focus:ring-primary/25 focus:bg-surface-container-lowest resize-none"
              />
              <button
                type="submit"
                disabled={sendingNote || !teacherNote.trim()}
                className="w-full py-3 rounded-full bg-primary text-on-primary font-bold text-sm flex items-center justify-center gap-2 disabled:opacity-50"
              >
                <Send className="w-4 h-4" />
                <span>{sendingNote ? "Sending..." : "Send Message"}</span>
              </button>
            </form>
          </div>
        )}
      </SlideOver>
    </PageTransition>
  );
}
