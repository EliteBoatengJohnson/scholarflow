"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import {
  BarChart3,
  Calendar,
  CheckCheck,
  CheckCircle2,
  Clock,
  Loader2,
  RotateCcw,
  Save,
  ShieldCheck,
  Users,
  XCircle,
} from "lucide-react";
import { useTenant } from "@/contexts/TenantProvider";
import { SearchInput } from "@/components/ui/SearchInput";
import { StudentAvatar } from "@/components/students/StudentAvatar";
import { FadeIn, PageTransition, StaggerItem, StaggerList } from "@/components/motion";
import { FAST_TRANSITION } from "@/components/motion/presets";
import {
  api,
  type AttendanceRecord,
  type AttendanceStatus,
  type SchoolClass,
} from "@/lib/api";
import { cn } from "@/lib/utils";

export interface AttendanceTrackingViewProps {
  initialRecords: AttendanceRecord[];
  classes: SchoolClass[];
  initialDate: string;
}

type QuickFilter = "ALL" | "Male" | "Female" | "ROLL";

const STATUS_BUTTONS: {
  status: AttendanceStatus;
  label: string;
  icon: typeof CheckCircle2;
  activeClass: string;
  inactiveClass: string;
}[] = [
  {
    status: "PRESENT",
    label: "Present",
    icon: CheckCircle2,
    activeClass: "bg-success-container text-on-success-container ring-2 ring-success/40 scale-105 shadow-sm",
    inactiveClass: "text-on-surface-variant hover:bg-success-container/40 hover:text-on-success-container",
  },
  {
    status: "ABSENT",
    label: "Absent",
    icon: XCircle,
    activeClass: "bg-error-container text-error ring-2 ring-error/35 scale-105 shadow-sm",
    inactiveClass: "text-on-surface-variant hover:bg-error-container/40 hover:text-error",
  },
  {
    status: "LATE",
    label: "Late",
    icon: Clock,
    activeClass: "bg-secondary-fixed text-on-secondary-fixed ring-2 ring-secondary/35 scale-105 shadow-sm",
    inactiveClass: "text-on-surface-variant hover:bg-secondary-fixed/50 hover:text-on-secondary-fixed",
  },
  {
    status: "EXCUSED",
    label: "Excused",
    icon: ShieldCheck,
    activeClass: "bg-primary-fixed text-primary ring-2 ring-primary/35 scale-105 shadow-sm",
    inactiveClass: "text-on-surface-variant hover:bg-primary-fixed/50 hover:text-primary",
  },
];

export function AttendanceTrackingView({
  initialRecords,
  classes,
  initialDate,
}: AttendanceTrackingViewProps) {
  const { tenant, tenantHref } = useTenant();

  const [records, setRecords] = useState<AttendanceRecord[]>(initialRecords);
  const [baselineRecords, setBaselineRecords] =
    useState<AttendanceRecord[]>(initialRecords);
  const [selectedDate, setSelectedDate] = useState<string>(initialDate);
  const [selectedClassId, setSelectedClassId] = useState<string>("ALL");
  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [quickFilter, setQuickFilter] = useState<QuickFilter>("ALL");

  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);
  const [editingRemarkId, setEditingRemarkId] = useState<string | null>(null);

  const isFirstMount = useRef(true);

  const fetchSheet = useCallback(async () => {
    setIsLoading(true);
    try {
      const sheet = await api.attendance.getDailySheet(tenant.id, {
        date: selectedDate,
        classId: selectedClassId,
        search: debouncedSearch,
        gender:
          quickFilter === "Male" || quickFilter === "Female"
            ? quickFilter
            : "ALL",
        sortByRoll: quickFilter === "ROLL",
      });
      setRecords(sheet);
      setBaselineRecords(sheet);
      setHasUnsavedChanges(false);
    } finally {
      setIsLoading(false);
    }
  }, [tenant.id, selectedDate, selectedClassId, debouncedSearch, quickFilter]);

  useEffect(() => {
    if (isFirstMount.current) {
      isFirstMount.current = false;
      return;
    }
    void fetchSheet();
  }, [fetchSheet]);

  const counts = useMemo(() => {
    const total = records.length;
    const present = records.filter((r) => r.status === "PRESENT").length;
    const absent = records.filter((r) => r.status === "ABSENT").length;
    const late = records.filter((r) => r.status === "LATE").length;
    const excused = records.filter((r) => r.status === "EXCUSED").length;
    const presentPct =
      total > 0 ? Number((((present + late) / total) * 100).toFixed(1)) : 0;
    return { total, present, absent, late, excused, presentPct };
  }, [records]);

  const handleToggleStatus = (studentId: string, status: AttendanceStatus) => {
    setRecords((prev) =>
      prev.map((row) =>
        row.studentId === studentId ? { ...row, status } : row
      )
    );
    setHasUnsavedChanges(true);
    setSaveMessage(null);
  };

  const handleUpdateRemark = (studentId: string, remarks: string) => {
    setRecords((prev) =>
      prev.map((row) =>
        row.studentId === studentId ? { ...row, remarks } : row
      )
    );
    setHasUnsavedChanges(true);
  };

  const handleMarkAllPresent = () => {
    setRecords((prev) => prev.map((row) => ({ ...row, status: "PRESENT" })));
    setHasUnsavedChanges(true);
    setSaveMessage(null);
  };

  const handleResetSelection = () => {
    setRecords(baselineRecords);
    setHasUnsavedChanges(false);
    setSaveMessage(null);
  };

  const handleSubmitAttendance = async () => {
    if (records.length === 0 || isSaving) return;
    setIsSaving(true);
    try {
      const res = await api.attendance.saveDailySheet(
        tenant.id,
        selectedDate,
        records.map((r) => ({
          studentId: r.studentId,
          studentName: r.studentName,
          classId: r.classId,
          className: r.className,
          status: r.status,
          remarks: r.remarks,
        }))
      );
      setBaselineRecords(records);
      setHasUnsavedChanges(false);
      setSaveMessage(
        `Attendance saved for ${res.savedCount} scholar${res.savedCount === 1 ? "" : "s"} (${selectedDate}).`
      );
    } finally {
      setIsSaving(false);
    }
  };

  const selectedClassName =
    selectedClassId === "ALL"
      ? `All Classes • ${tenant.shortName}`
      : (classes.find((c) => c.id === selectedClassId)?.name ?? "Selected Class");

  return (
    <PageTransition className="space-y-8 max-w-[1440px] mx-auto">
      {/* Header Section (Matches Stitch #9) */}
      <FadeIn>
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div>
            <h1 className="text-3xl sm:text-4xl font-extrabold text-primary tracking-tight">
              Attendance Tracking
            </h1>
            <div className="flex flex-wrap items-center gap-2.5 mt-1.5 text-on-surface-variant">
              <Calendar className="w-4 h-4 text-primary/70" />
              <select
                aria-label="Filter by class"
                value={selectedClassId}
                onChange={(e) => setSelectedClassId(e.target.value)}
                className="bg-transparent text-sm font-bold text-on-surface outline-none cursor-pointer pr-2"
              >
                <option value="ALL">All Classes • {tenant.shortName}</option>
                {classes.map((cls) => (
                  <option key={cls.id} value={cls.id}>
                    {cls.name} ({cls.code}) • {cls.homeroomTeacherName}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Right Pill Toolbar */}
          <div className="flex flex-wrap items-center gap-2.5 bg-surface-container-lowest p-2 rounded-3xl sm:rounded-pill shadow-ambient self-start lg:self-auto">
            <Link
              href={tenantHref("attendance/reports")}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-pill bg-surface-container-low hover:bg-surface-container text-xs font-bold text-on-surface-variant hover:text-primary transition-colors"
            >
              <BarChart3 className="w-4 h-4 text-primary" />
              <span>Reports</span>
            </Link>

            <div className="flex items-center gap-2 px-3.5 py-2 bg-surface-container rounded-pill">
              <input
                type="date"
                aria-label="Attendance date"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="bg-transparent border-none p-0 text-xs sm:text-sm font-bold text-on-surface outline-none cursor-pointer"
              />
            </div>

            <button
              type="button"
              disabled={isSaving || records.length === 0}
              onClick={handleSubmitAttendance}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-pill bg-primary hover:bg-primary-hover text-on-primary text-xs sm:text-sm font-bold shadow-md shadow-primary/20 active:scale-95 disabled:opacity-60 transition-all"
            >
              {isSaving ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Save className="w-4 h-4" />
              )}
              <span>Submit Attendance</span>
            </button>
          </div>
        </div>
      </FadeIn>

      {/* Save Confirmation / Unsaved Banner */}
      <AnimatePresence>
        {saveMessage && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={FAST_TRANSITION}
            className="px-5 py-3.5 rounded-2xl bg-success-container text-on-success-container flex items-center justify-between gap-4 shadow-ambient"
          >
            <div className="flex items-center gap-2.5 text-sm font-bold">
              <CheckCircle2 className="w-5 h-5 shrink-0" />
              <span>{saveMessage}</span>
            </div>
            <Link
              href={tenantHref("attendance/reports")}
              className="text-xs font-extrabold underline shrink-0"
            >
              View Reports →
            </Link>
          </motion.div>
        )}
      </AnimatePresence>

      {/* 4-Column Bento Summary Grid (Matches Stitch #9 watermark cards) */}
      <StaggerList className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
        <StaggerItem>
          <div className="bg-surface-container-lowest p-6 rounded-3xl shadow-ambient relative overflow-hidden group">
            <div className="relative z-10">
              <p className="text-[10px] font-extrabold text-on-surface-variant uppercase tracking-widest">
                Total Students
              </p>
              <p className="text-4xl font-extrabold mt-2 text-primary">
                {counts.total}
              </p>
            </div>
            <Users className="w-20 h-20 absolute -right-3 -bottom-3 text-primary/[0.06] group-hover:scale-110 transition-transform" />
          </div>
        </StaggerItem>

        <StaggerItem>
          <div className="bg-surface-container-lowest p-6 rounded-3xl shadow-ambient relative overflow-hidden group">
            <div className="relative z-10">
              <p className="text-[10px] font-extrabold text-on-surface-variant uppercase tracking-widest">
                Present Today
              </p>
              <div className="flex items-baseline gap-2.5 mt-2">
                <p className="text-4xl font-extrabold text-on-surface">
                  {String(counts.present).padStart(2, "0")}
                </p>
                <span className="text-xs font-bold text-on-success-container bg-success-container px-2.5 py-0.5 rounded-pill">
                  {counts.presentPct}%
                </span>
              </div>
            </div>
            <CheckCircle2 className="w-20 h-20 absolute -right-3 -bottom-3 text-on-surface/[0.05] group-hover:scale-110 transition-transform" />
          </div>
        </StaggerItem>

        <StaggerItem>
          <div className="bg-surface-container-lowest p-6 rounded-3xl shadow-ambient relative overflow-hidden group">
            <div className="relative z-10">
              <p className="text-[10px] font-extrabold text-on-surface-variant uppercase tracking-widest">
                Absent
              </p>
              <p className="text-4xl font-extrabold mt-2 text-secondary">
                {String(counts.absent).padStart(2, "0")}
              </p>
            </div>
            <XCircle className="w-20 h-20 absolute -right-3 -bottom-3 text-secondary/[0.07] group-hover:scale-110 transition-transform" />
          </div>
        </StaggerItem>

        <StaggerItem>
          <div className="bg-surface-container-lowest p-6 rounded-3xl shadow-ambient relative overflow-hidden group">
            <div className="relative z-10">
              <p className="text-[10px] font-extrabold text-on-surface-variant uppercase tracking-widest">
                Late & Excused
              </p>
              <div className="flex items-baseline gap-2 mt-2">
                <p className="text-4xl font-extrabold text-tertiary">
                  {String(counts.late + counts.excused).padStart(2, "0")}
                </p>
                <span className="text-xs font-semibold text-on-surface-variant">
                  ({counts.late} late • {counts.excused} excused)
                </span>
              </div>
            </div>
            <Clock className="w-20 h-20 absolute -right-3 -bottom-3 text-tertiary/[0.07] group-hover:scale-110 transition-transform" />
          </div>
        </StaggerItem>
      </StaggerList>

      {/* Attendance Control Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleMarkAllPresent}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-pill bg-surface-container-high hover:bg-primary hover:text-on-primary text-xs font-bold text-on-surface transition-colors active:scale-95"
          >
            <CheckCheck className="w-4 h-4" />
            <span>Mark All Present</span>
          </button>

          <button
            type="button"
            disabled={!hasUnsavedChanges}
            onClick={handleResetSelection}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-pill bg-surface-container-low hover:bg-surface-container disabled:opacity-45 text-xs font-bold text-on-surface-variant transition-colors active:scale-95"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset Selection</span>
          </button>

          <SearchInput
            value={searchInput}
            onChange={setSearchInput}
            onDebouncedChange={setDebouncedSearch}
            delay={300}
            isLoading={isLoading}
            variant="pill"
            placeholder="Search student by name, roll, or ID..."
            className="w-full sm:w-72 bg-surface-container-lowest shadow-ambient h-10"
          />
        </div>

        {/* Quick Filter Tabs (Matches Stitch #9) */}
        <div className="flex items-center gap-4 text-xs font-bold flex-wrap">
          <span className="text-on-surface-variant">Quick Filter:</span>
          {(
            [
              { label: "All Students", val: "ALL" },
              { label: "Boys", val: "Male" },
              { label: "Girls", val: "Female" },
              { label: "By Roll Number", val: "ROLL" },
            ] as const
          ).map((tab) => {
            const active = quickFilter === tab.val;
            return (
              <button
                key={tab.val}
                type="button"
                onClick={() => setQuickFilter(tab.val)}
                className={cn(
                  "pb-1 transition-colors",
                  active
                    ? "text-primary border-b-2 border-primary"
                    : "text-on-surface-variant hover:text-primary"
                )}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Daily Roster Table */}
      <section className="bg-surface-container-lowest rounded-3xl shadow-ambient overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-surface-container-low">
                <th className="py-4 px-6 text-[10px] font-extrabold uppercase tracking-widest text-on-surface-variant">
                  Roll
                </th>
                <th className="py-4 px-5 text-[10px] font-extrabold uppercase tracking-widest text-on-surface-variant">
                  Student Name
                </th>
                <th className="py-4 px-5 text-[10px] font-extrabold uppercase tracking-widest text-on-surface-variant">
                  Class
                </th>
                <th className="py-4 px-5 text-center text-[10px] font-extrabold uppercase tracking-widest text-on-surface-variant">
                  Status Selection (P / A / L / E)
                </th>
                <th className="py-4 px-6 text-right text-[10px] font-extrabold uppercase tracking-widest text-on-surface-variant">
                  Last Remark
                </th>
              </tr>
            </thead>
            <tbody
              className={cn(
                "divide-y divide-surface-container-low transition-opacity duration-fast",
                isLoading && "opacity-60"
              )}
            >
              {records.length === 0 ? (
                <tr>
                  <td
                    colSpan={5}
                    className="py-12 px-6 text-center text-sm text-on-surface-variant"
                  >
                    No students found for {selectedClassName}.
                  </td>
                </tr>
              ) : (
                records.map((row) => (
                  <tr
                    key={row.studentId}
                    className="hover:bg-surface-container-low/50 transition-colors"
                  >
                    <td className="py-4 px-6 text-sm font-extrabold text-primary font-mono">
                      {row.rollNumber ?? "001"}
                    </td>

                    <td className="py-4 px-5">
                      <Link
                        href={tenantHref(`students/${row.studentId}`)}
                        className="flex items-center gap-3 group"
                      >
                        <StudentAvatar name={row.studentName} size="sm" />
                        <div>
                          <p className="text-sm font-bold text-on-surface group-hover:text-primary transition-colors">
                            {row.studentName}
                          </p>
                          <p className="text-xs font-mono text-on-surface-variant">
                            {row.admissionNumber ?? row.studentId}
                          </p>
                        </div>
                      </Link>
                    </td>

                    <td className="py-4 px-5">
                      <span className="inline-flex px-3 py-1 rounded-pill bg-surface-container text-xs font-bold text-on-surface-variant whitespace-nowrap">
                        {row.classCode ?? row.className}
                      </span>
                    </td>

                    <td className="py-4 px-5">
                      <div className="flex items-center justify-center gap-2.5">
                        {STATUS_BUTTONS.map((btn) => {
                          const Icon = btn.icon;
                          const isActive = row.status === btn.status;
                          return (
                            <button
                              key={btn.status}
                              type="button"
                              title={btn.label}
                              aria-label={`Mark ${row.studentName} as ${btn.label}`}
                              aria-pressed={isActive}
                              onClick={() =>
                                handleToggleStatus(row.studentId, btn.status)
                              }
                              className={cn(
                                "w-10 h-10 rounded-full flex items-center justify-center transition-all duration-fast active:scale-90",
                                isActive ? btn.activeClass : btn.inactiveClass
                              )}
                            >
                              <Icon className="w-[18px] h-[18px]" />
                            </button>
                          );
                        })}
                      </div>
                    </td>

                    <td className="py-4 px-6 text-right">
                      {editingRemarkId === row.studentId ? (
                        <input
                          autoFocus
                          type="text"
                          value={row.remarks ?? ""}
                          onChange={(e) =>
                            handleUpdateRemark(row.studentId, e.target.value)
                          }
                          onBlur={() => setEditingRemarkId(null)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter" || e.key === "Escape") {
                              setEditingRemarkId(null);
                            }
                          }}
                          placeholder="Add remark..."
                          className="w-44 px-3 py-1.5 rounded-xl bg-surface-container text-xs font-medium text-on-surface outline-none focus:ring-2 focus:ring-primary/25 text-right"
                        />
                      ) : (
                        <button
                          type="button"
                          onClick={() => setEditingRemarkId(row.studentId)}
                          className="text-right"
                        >
                          {row.remarks ? (
                            <span
                              className={cn(
                                "inline-flex px-3 py-1 rounded-pill text-[11px] font-bold",
                                row.status === "ABSENT"
                                  ? "bg-secondary-fixed text-on-secondary-fixed uppercase tracking-wider"
                                  : "bg-surface-container-low text-on-surface-variant italic"
                              )}
                            >
                              {row.remarks}
                            </span>
                          ) : (
                            <span className="text-xs italic text-text-muted hover:text-primary transition-colors">
                              No remarks
                            </span>
                          )}
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Table Footer */}
        <div className="px-6 py-4 bg-surface-container-low/60 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <p className="text-xs font-semibold text-on-surface-variant">
            Showing {records.length} student{records.length === 1 ? "" : "s"} •{" "}
            {hasUnsavedChanges ? (
              <span className="text-secondary font-bold">
                Unsaved changes pending submission
              </span>
            ) : (
              <span>All entries synced for {selectedDate}</span>
            )}
          </p>

          <div className="flex items-center gap-3 text-[11px] font-bold text-on-surface-variant">
            <span className="inline-flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5 text-success" /> Present
            </span>
            <span className="inline-flex items-center gap-1">
              <XCircle className="w-3.5 h-3.5 text-error" /> Absent
            </span>
            <span className="inline-flex items-center gap-1">
              <Clock className="w-3.5 h-3.5 text-secondary" /> Late
            </span>
            <span className="inline-flex items-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5 text-primary" /> Excused
            </span>
          </div>
        </div>
      </section>
    </PageTransition>
  );
}
