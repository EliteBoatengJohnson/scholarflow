"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowDown,
  ArrowRight,
  ArrowUp,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  CloudUpload,
  Download,
  Filter,
  Loader2,
  Printer,
  ShieldCheck,
  Sparkles,
  UserPlus,
  X,
} from "lucide-react";
import { useTenant } from "@/contexts/TenantProvider";
import { SearchInput } from "@/components/ui/SearchInput";
import { FadeIn, PageTransition, SlideOver } from "@/components/motion";
import { FAST_TRANSITION } from "@/components/motion/presets";
import {
  api,
  type ListQueryParams,
  type PaginatedResponse,
  type Student,
  type StudentStatus,
} from "@/lib/api";
import { cn } from "@/lib/utils";
import { StudentAvatar } from "./StudentAvatar";
import { StudentStatusBadge } from "./StudentStatusBadge";

export interface StudentDirectoryViewProps {
  initialData: PaginatedResponse<Student>;
  gradeLevels: string[];
}

type SortField = NonNullable<ListQueryParams["sortBy"]>;
type SortDir = NonNullable<ListQueryParams["sortDir"]>;

const STATUS_PILLS: { label: string; value: "ALL" | StudentStatus }[] = [
  { label: "All Statuses", value: "ALL" },
  { label: "Active", value: "ACTIVE" },
  { label: "On Leave", value: "ON_LEAVE" },
  { label: "Graduated", value: "GRADUATED" },
  { label: "Suspended", value: "SUSPENDED" },
];

export function StudentDirectoryView({
  initialData,
  gradeLevels,
}: StudentDirectoryViewProps) {
  const { tenant, tenantHref } = useTenant();
  const router = useRouter();

  const [data, setData] = useState<PaginatedResponse<Student>>(initialData);
  const [isLoading, setIsLoading] = useState(false);

  // Query state (instant input value vs 300ms debounced API query)
  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [gradeFilter, setGradeFilter] = useState<string>("ALL");
  const [statusFilter, setStatusFilter] = useState<"ALL" | StudentStatus>("ALL");
  const [sortBy, setSortBy] = useState<SortField>("fullName");
  const [sortDir, setSortDir] = useState<SortDir>("asc");
  const [page, setPage] = useState(1);
  const pageSize = 6;

  // Drawers
  const [smartGroupOpen, setSmartGroupOpen] = useState(false);

  const isFirstMount = useRef(true);

  const fetchStudents = useCallback(async () => {
    setIsLoading(true);
    try {
      const result = await api.students.listStudents(tenant.id, {
        search: debouncedSearch,
        gradeLevel: gradeFilter,
        status: statusFilter,
        sortBy,
        sortDir,
        page,
        pageSize,
      });
      setData(result);
    } finally {
      setIsLoading(false);
    }
  }, [
    tenant.id,
    debouncedSearch,
    gradeFilter,
    statusFilter,
    sortBy,
    sortDir,
    page,
  ]);

  useEffect(() => {
    if (isFirstMount.current) {
      isFirstMount.current = false;
      return;
    }
    void fetchStudents();
  }, [fetchStudents]);

  const handleSort = (field: SortField) => {
    if (sortBy === field) {
      setSortDir((prev) => (prev === "asc" ? "desc" : "asc"));
    } else {
      setSortBy(field);
      setSortDir("asc");
    }
    setPage(1);
  };

  const renderSortIcon = (field: SortField) => {
    if (sortBy !== field) {
      return <ArrowUpDown className="w-3.5 h-3.5 text-outline/70" />;
    }
    return sortDir === "asc" ? (
      <ArrowUp className="w-3.5 h-3.5 text-primary" />
    ) : (
      <ArrowDown className="w-3.5 h-3.5 text-primary" />
    );
  };

  const hasActiveFilters =
    searchInput.trim() !== "" ||
    debouncedSearch.trim() !== "" ||
    gradeFilter !== "ALL" ||
    statusFilter !== "ALL";

  const resetFilters = () => {
    setSearchInput("");
    setDebouncedSearch("");
    setGradeFilter("ALL");
    setStatusFilter("ALL");
    setPage(1);
  };

  const handleExportCsv = () => {
    const headers = [
      "Admission ID",
      "Full Name",
      "Email",
      "Grade",
      "Section",
      "Stream",
      "Guardian",
      "Contact",
      "GPA",
      "Attendance %",
      "Status",
    ];
    const rows = data.items.map((s) => [
      s.admissionNumber,
      s.fullName,
      s.email,
      s.gradeLevel,
      s.section,
      s.stream,
      s.guardianName,
      s.guardianPhone,
      s.gpa.toFixed(2),
      `${s.attendanceRate}%`,
      s.status,
    ]);
    const csv = [headers, ...rows]
      .map((r) => r.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(","))
      .join("\n");

    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${tenant.slug}-students-page-${data.page}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const smartCircles = useMemo(() => {
    const honors = data.items.filter((s) => s.gpa >= 3.85);
    const stemFocus = data.items.filter((s) => s.stream === "STEM");
    const needsCheckIn = data.items.filter(
      (s) => s.attendanceRate < 92 || s.status !== "ACTIVE"
    );
    return [
      {
        name: "Honors & Dean's Circle",
        description: "Scholars maintaining a 3.85+ cumulative GPA",
        students: honors,
        badgeClass: "bg-primary-fixed text-on-primary-fixed",
      },
      {
        name: "STEM Research Cohort",
        description: "Students enrolled in Mathematics, Physics & Computing tracks",
        students: stemFocus,
        badgeClass: "bg-tertiary-fixed text-on-tertiary-fixed",
      },
      {
        name: "Advisory & Attendance Follow-Up",
        description: "Scholars on leave or below 92% term attendance",
        students: needsCheckIn,
        badgeClass: "bg-secondary-fixed text-on-secondary-fixed",
      },
    ];
  }, [data.items]);

  const startIndex =
    data.totalCount === 0 ? 0 : (data.page - 1) * data.pageSize + 1;
  const endIndex = Math.min(data.page * data.pageSize, data.totalCount);

  return (
    <PageTransition className="space-y-8 max-w-[1440px] 2xl:max-w-[1720px] mx-auto">
      {/* Editorial Header */}
      <FadeIn>
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div>
            <nav
              aria-label="Breadcrumb"
              className="flex items-center gap-2 text-xs font-bold text-primary/60 mb-2 tracking-widest uppercase"
            >
              <span>Academic</span>
              <ChevronRight className="w-3 h-3" />
              <span className="text-primary">Students</span>
            </nav>
            <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-on-primary-fixed">
              Student Management
            </h1>
            <p className="text-on-surface-variant mt-1.5 text-base sm:text-lg font-medium">
              Curate and oversee the academic journey of{" "}
              <span className="font-bold text-on-surface">
                {tenant.totalStudents.toLocaleString()}
              </span>{" "}
              scholars at {tenant.shortName}.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 self-start md:self-auto">
            <Link
              href={tenantHref("students/import")}
              className="inline-flex items-center justify-center gap-2 bg-surface-container-lowest hover:bg-surface-container-low text-on-surface px-5 py-3.5 rounded-pill font-bold shadow-ambient active:scale-[0.98] transition-all"
            >
              <CloudUpload className="w-4 h-4 text-secondary" />
              <span>Bulk Import</span>
            </Link>
            <Link
              href={tenantHref("students/new")}
              className="inline-flex items-center justify-center gap-2 bg-primary hover:bg-primary-hover text-on-primary px-6 py-3.5 rounded-pill font-bold shadow-lg shadow-primary/20 active:scale-[0.98] transition-all"
            >
              <UserPlus className="w-4 h-4" />
              <span>Add Student</span>
            </Link>
          </div>
        </div>
      </FadeIn>

      {/* Bento Filter Grid (Stitch #2 / #3 signature cards) */}
      <section className="space-y-4">
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-5">
          {/* Search Directory Bento Card */}
          <div className="lg:col-span-2 bg-surface-container-lowest rounded-3xl p-4 sm:p-5 shadow-ambient flex flex-col justify-center gap-2">
            <span className="text-[10px] font-bold text-on-surface-variant uppercase tracking-widest px-1">
              Search Directory
            </span>
            <SearchInput
              value={searchInput}
              onChange={setSearchInput}
              onDebouncedChange={(debounced) => {
                setDebouncedSearch(debounced);
                setPage(1);
              }}
              delay={300}
              isLoading={isLoading}
              variant="pill"
              placeholder="Filter by Name, Student ID, Email, or Guardian..."
              aria-label="Filter student directory"
            />
          </div>

          {/* Grade Level Bento Card */}
          <div className="bg-surface-container-lowest rounded-3xl p-5 shadow-ambient flex items-center gap-4">
            <div className="w-11 h-11 rounded-full bg-surface-container flex items-center justify-center text-secondary shrink-0">
              <Filter className="w-5 h-5" />
            </div>
            <div className="flex-1 min-w-0">
              <label
                htmlFor="student-grade-select"
                className="block text-[10px] font-bold text-on-surface-variant uppercase tracking-widest mb-1"
              >
                Grade Level
              </label>
              <select
                id="student-grade-select"
                value={gradeFilter}
                onChange={(e) => {
                  setGradeFilter(e.target.value);
                  setPage(1);
                }}
                className="w-full bg-transparent border-none p-0 text-sm font-bold text-on-primary-fixed focus:outline-none cursor-pointer"
              >
                <option value="ALL">All Grades</option>
                {gradeLevels.map((grade) => (
                  <option key={grade} value={grade}>
                    {grade}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Status Bento Card */}
          <div className="bg-surface-container-lowest rounded-3xl p-5 shadow-ambient flex items-center gap-4">
            <div className="w-11 h-11 rounded-full bg-surface-container flex items-center justify-center text-tertiary shrink-0">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div className="flex-1 min-w-0">
              <label
                htmlFor="student-status-select"
                className="block text-[10px] font-bold text-on-surface-variant uppercase tracking-widest mb-1"
              >
                Status
              </label>
              <select
                id="student-status-select"
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value as "ALL" | StudentStatus);
                  setPage(1);
                }}
                className="w-full bg-transparent border-none p-0 text-sm font-bold text-on-primary-fixed focus:outline-none cursor-pointer"
              >
                {STATUS_PILLS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Interactive Grade & Status Filter Pills */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-1">
          <div className="flex flex-wrap items-center gap-2">
            {/* Grade Pills */}
            <button
              type="button"
              onClick={() => {
                setGradeFilter("ALL");
                setPage(1);
              }}
              className={cn(
                "px-3.5 py-1.5 rounded-pill text-xs font-bold transition-all duration-fast",
                gradeFilter === "ALL"
                  ? "bg-primary text-on-primary shadow-sm"
                  : "bg-surface-container-lowest text-on-surface-variant hover:bg-surface-container"
              )}
            >
              All Grades
            </button>
            {gradeLevels.map((grade) => (
              <button
                key={grade}
                type="button"
                onClick={() => {
                  setGradeFilter(grade);
                  setPage(1);
                }}
                className={cn(
                  "px-3.5 py-1.5 rounded-pill text-xs font-bold transition-all duration-fast",
                  gradeFilter === grade
                    ? "bg-primary text-on-primary shadow-sm"
                    : "bg-surface-container-lowest text-on-surface-variant hover:bg-surface-container"
                )}
              >
                {grade}
              </button>
            ))}

            <span className="hidden sm:inline-block h-4 w-px bg-surface-container-highest mx-1" />

            {/* Status Pills */}
            {STATUS_PILLS.filter((p) => p.value !== "ALL").map((pill) => (
              <button
                key={pill.value}
                type="button"
                onClick={() => {
                  setStatusFilter((prev) =>
                    prev === pill.value ? "ALL" : pill.value
                  );
                  setPage(1);
                }}
                className={cn(
                  "px-3.5 py-1.5 rounded-pill text-xs font-bold transition-all duration-fast",
                  statusFilter === pill.value
                    ? "bg-secondary-container text-on-secondary-container shadow-sm"
                    : "bg-surface-container-low text-on-surface-variant hover:bg-surface-container"
                )}
              >
                {pill.label}
              </button>
            ))}
          </div>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1.5 text-xs font-bold text-primary hover:underline"
            >
              <X className="w-3.5 h-3.5" />
              <span>Reset filters</span>
            </button>
          )}
        </div>
      </section>

      {/* Student Data Canvas (Standard Desktop #2 + Wide Screen #3 at 2xl:) */}
      <section className="bg-surface-container-lowest rounded-3xl shadow-ambient overflow-hidden">
        {/* Desktop & Wide Table View */}
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="bg-surface-container-low">
                <th className="py-4 px-6 2xl:px-8 text-[10px] font-extrabold text-on-surface-variant uppercase tracking-widest">
                  <button
                    type="button"
                    onClick={() => handleSort("fullName")}
                    className="inline-flex items-center gap-1.5 hover:text-primary transition-colors uppercase"
                  >
                    <span>Profile</span>
                    {renderSortIcon("fullName")}
                  </button>
                </th>
                <th className="py-4 px-5 2xl:px-7 text-[10px] font-extrabold text-on-surface-variant uppercase tracking-widest">
                  <button
                    type="button"
                    onClick={() => handleSort("admissionNumber")}
                    className="inline-flex items-center gap-1.5 hover:text-primary transition-colors uppercase"
                  >
                    <span>Student ID</span>
                    {renderSortIcon("admissionNumber")}
                  </button>
                </th>
                <th className="py-4 px-5 2xl:px-7 text-[10px] font-extrabold text-on-surface-variant uppercase tracking-widest">
                  <button
                    type="button"
                    onClick={() => handleSort("gradeLevel")}
                    className="inline-flex items-center gap-1.5 hover:text-primary transition-colors uppercase"
                  >
                    <span>Grade / Class</span>
                    {renderSortIcon("gradeLevel")}
                  </button>
                </th>
                <th className="py-4 px-5 2xl:px-7 text-[10px] font-extrabold text-on-surface-variant uppercase tracking-widest">
                  Parent / Guardian
                </th>
                <th className="py-4 px-5 2xl:px-7 text-[10px] font-extrabold text-on-surface-variant uppercase tracking-widest">
                  Contact
                </th>
                {/* Wide-screen (2xl: / #3 Variant) Academic Standing column */}
                <th className="hidden 2xl:table-cell py-4 px-7 text-[10px] font-extrabold text-on-surface-variant uppercase tracking-widest">
                  <button
                    type="button"
                    onClick={() => handleSort("gpa")}
                    className="inline-flex items-center gap-1.5 hover:text-primary transition-colors uppercase"
                  >
                    <span>GPA / Attendance</span>
                    {renderSortIcon("gpa")}
                  </button>
                </th>
                <th className="py-4 px-5 2xl:px-7 text-[10px] font-extrabold text-on-surface-variant uppercase tracking-widest">
                  <button
                    type="button"
                    onClick={() => handleSort("status")}
                    className="inline-flex items-center gap-1.5 hover:text-primary transition-colors uppercase"
                  >
                    <span>Status</span>
                    {renderSortIcon("status")}
                  </button>
                </th>
                <th className="py-4 px-6 2xl:px-8 text-right text-[10px] font-extrabold text-on-surface-variant uppercase tracking-widest">
                  Actions
                </th>
              </tr>
            </thead>

            <tbody
              className={cn(
                "divide-y divide-surface-container-low transition-opacity duration-fast",
                isLoading && "opacity-60"
              )}
            >
              {data.items.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-14 px-6 text-center">
                    <p className="text-base font-bold text-on-surface">
                      No scholars match your current filters
                    </p>
                    <p className="text-sm text-on-surface-variant mt-1">
                      Try adjusting your search query, grade level, or status
                      filter.
                    </p>
                  </td>
                </tr>
              ) : (
                data.items.map((student) => (
                  <tr
                    key={student.id}
                    onClick={() =>
                      router.push(tenantHref(`students/${student.id}`))
                    }
                    className="group hover:bg-surface-container-low/65 transition-colors cursor-pointer"
                  >
                    <td className="py-4 px-6 2xl:px-8">
                      <div className="flex items-center gap-3.5">
                        <StudentAvatar
                          name={student.fullName}
                          avatarUrl={student.avatarUrl}
                          size="sm"
                        />
                        <div className="min-w-0">
                          <p className="text-sm font-bold text-on-surface group-hover:text-primary transition-colors truncate">
                            {student.fullName}
                          </p>
                          <p className="text-xs text-on-surface-variant truncate">
                            {student.email}
                          </p>
                        </div>
                      </div>
                    </td>

                    <td className="py-4 px-5 2xl:px-7 text-xs font-semibold text-on-surface-variant 2xl:whitespace-nowrap font-mono">
                      {student.admissionNumber}
                    </td>

                    <td className="py-4 px-5 2xl:px-7 2xl:whitespace-nowrap">
                      <p className="text-sm font-bold text-on-primary-fixed">
                        {student.gradeLevel}
                      </p>
                      <p className="text-xs text-on-surface-variant">
                        {student.section}
                      </p>
                    </td>

                    <td className="py-4 px-5 2xl:px-7 text-sm font-semibold text-on-surface 2xl:whitespace-nowrap">
                      {student.guardianName}
                    </td>

                    <td className="py-4 px-5 2xl:px-7 text-xs font-medium text-on-surface-variant 2xl:whitespace-nowrap">
                      {student.guardianPhone}
                    </td>

                    {/* Wide-screen (2xl:) GPA & Attendance telemetry */}
                    <td className="hidden 2xl:table-cell py-4 px-7 whitespace-nowrap">
                      <div className="flex items-center gap-3">
                        <span className="text-sm font-extrabold text-primary">
                          {student.gpa.toFixed(2)}
                        </span>
                        <span className="text-xs font-semibold text-on-surface-variant px-2 py-0.5 rounded-pill bg-surface-container-low">
                          {student.attendanceRate}% att.
                        </span>
                      </div>
                    </td>

                    <td className="py-4 px-5 2xl:px-7">
                      <StudentStatusBadge status={student.status} />
                    </td>

                    <td className="py-4 px-6 2xl:px-8 text-right">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          router.push(tenantHref(`students/${student.id}`));
                        }}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-pill bg-surface-container-low group-hover:bg-primary group-hover:text-on-primary text-xs font-bold text-on-surface-variant transition-colors"
                      >
                        <span>Profile</span>
                        <ChevronRight className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Mobile Card Stack (< md) */}
        <div className="md:hidden divide-y divide-surface-container-low">
          {data.items.length === 0 ? (
            <div className="p-8 text-center text-sm text-on-surface-variant">
              No scholars match your current filters.
            </div>
          ) : (
            data.items.map((student) => (
              <button
                key={student.id}
                type="button"
                onClick={() =>
                  router.push(tenantHref(`students/${student.id}`))
                }
                className="w-full p-5 text-left hover:bg-surface-container-low/60 transition-colors flex items-start justify-between gap-3"
              >
                <div className="flex items-start gap-3 min-w-0">
                  <StudentAvatar name={student.fullName} size="sm" />
                  <div className="min-w-0 space-y-1">
                    <p className="text-sm font-bold text-on-surface truncate">
                      {student.fullName}
                    </p>
                    <p className="text-xs text-on-surface-variant">
                      {student.gradeLevel} • {student.section}
                    </p>
                    <p className="text-[11px] font-mono text-outline">
                      {student.admissionNumber}
                    </p>
                  </div>
                </div>
                <StudentStatusBadge status={student.status} />
              </button>
            ))
          )}
        </div>

        {/* Pagination Footer */}
        <div className="px-6 2xl:px-8 py-5 bg-surface-container-lowest border-t border-surface-container-low flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-2 text-xs font-bold tracking-wider uppercase text-on-surface-variant">
            {isLoading && <Loader2 className="w-3.5 h-3.5 animate-spin text-primary" />}
            <span>
              Showing {startIndex} to {endIndex} of {data.totalCount} scholars
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={data.page <= 1 || isLoading}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              aria-label="Previous page"
              className="w-9 h-9 rounded-full bg-surface-container-low hover:bg-surface-container disabled:opacity-40 flex items-center justify-center text-on-surface-variant transition-colors"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>

            {Array.from({ length: data.totalPages }, (_, i) => i + 1).map(
              (pageNumber) => {
                const active = pageNumber === data.page;
                return (
                  <button
                    key={pageNumber}
                    type="button"
                    onClick={() => setPage(pageNumber)}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "w-9 h-9 rounded-full text-xs font-bold flex items-center justify-center transition-all duration-fast",
                      active
                        ? "bg-primary text-on-primary shadow-md shadow-primary/25"
                        : "text-on-surface-variant hover:bg-surface-container-low"
                    )}
                  >
                    {pageNumber}
                  </button>
                );
              }
            )}

            <button
              type="button"
              disabled={data.page >= data.totalPages || isLoading}
              onClick={() => setPage((p) => Math.min(data.totalPages, p + 1))}
              aria-label="Next page"
              className="w-9 h-9 rounded-full bg-surface-container-low hover:bg-surface-container disabled:opacity-40 flex items-center justify-center text-on-surface-variant transition-colors"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </section>

      {/* Bottom Editorial Bento Actions (Export + Smart Grouping) */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-primary-gradient text-on-primary rounded-3xl p-8 shadow-floating flex flex-col justify-between gap-6">
          <div className="space-y-2 max-w-xl">
            <h2 className="text-2xl font-extrabold tracking-tight">
              Export Academic Records
            </h2>
            <p className="text-sm sm:text-base text-on-primary-container leading-relaxed">
              Generate comprehensive reports for the current filter selection
              including grades, attendance, and guardian contact records.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-pill bg-secondary-container text-on-secondary-container font-bold text-sm hover:brightness-105 active:scale-95 transition-all shadow-md"
            >
              <Download className="w-4 h-4" />
              <span>Download CSV</span>
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-pill bg-white/15 hover:bg-white/25 text-white font-bold text-sm active:scale-95 transition-all"
            >
              <Printer className="w-4 h-4" />
              <span>Print All Slips</span>
            </button>
          </div>
        </div>

        <div className="bg-surface-container-low rounded-3xl p-8 flex flex-col justify-between gap-6">
          <div className="space-y-3">
            <div className="w-10 h-10 rounded-2xl bg-primary/10 text-primary flex items-center justify-center">
              <Sparkles className="w-5 h-5" />
            </div>
            <h2 className="text-xl font-extrabold text-on-surface tracking-tight">
              Smart Grouping
            </h2>
            <p className="text-sm text-on-surface-variant leading-relaxed">
              Organize students into dynamic study circles based on cumulative
              GPA, STEM stream focus, and attendance metrics.
            </p>
          </div>

          <button
            type="button"
            onClick={() => setSmartGroupOpen(true)}
            className="inline-flex items-center gap-1.5 text-sm font-bold text-primary hover:underline self-start"
          >
            <span>Explore Analytics</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </section>

      {/* Smart Grouping SlideOver */}
      <SlideOver
        open={smartGroupOpen}
        onClose={() => setSmartGroupOpen(false)}
        title="Smart Study Circles"
        description={`Dynamic performance cohorts from your active ${tenant.shortName} filter`}
      >
        <AnimatePresence mode="wait">
          <motion.div
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={FAST_TRANSITION}
            className="space-y-4"
          >
            {smartCircles.map((circle) => (
              <div
                key={circle.name}
                className="p-4 rounded-2xl bg-surface-container-low space-y-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-bold text-on-surface">
                      {circle.name}
                    </h3>
                    <p className="text-xs text-on-surface-variant mt-0.5">
                      {circle.description}
                    </p>
                  </div>
                  <span
                    className={cn(
                      "px-2.5 py-1 rounded-pill text-xs font-bold shrink-0",
                      circle.badgeClass
                    )}
                  >
                    {circle.students.length}
                  </span>
                </div>

                {circle.students.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {circle.students.map((s) => (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => {
                          setSmartGroupOpen(false);
                          router.push(tenantHref(`students/${s.id}`));
                        }}
                        className="px-2.5 py-1 rounded-pill bg-surface-container-lowest text-xs font-semibold text-on-surface hover:text-primary transition-colors shadow-sm"
                      >
                        {s.fullName}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </motion.div>
        </AnimatePresence>
      </SlideOver>
    </PageTransition>
  );
}
