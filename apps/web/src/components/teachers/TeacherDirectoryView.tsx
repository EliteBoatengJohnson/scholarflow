"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  BarChart3,
  Calendar,
  ChevronLeft,
  ChevronRight,
  LayoutGrid,
  List,
  Loader2,
  Mail,
  Plus,
  Star,
  X,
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
import {
  api,
  type PaginatedResponse,
  type Teacher,
  type TeacherStatus,
} from "@/lib/api";
import { cn } from "@/lib/utils";
import { TeacherQuickViewDrawer } from "./TeacherQuickViewDrawer";
import { TeacherStatusBadge } from "./TeacherStatusBadge";

export interface TeacherDirectoryViewProps {
  initialData: PaginatedResponse<Teacher>;
  departments: string[];
}

const PORTRAIT_BACKDROPS = [
  "from-[#f2e8df] via-[#e7dfd7] to-[#ddd3ca]",
  "from-[#f6ebe2] via-[#efe1d4] to-[#e7d6c6]",
  "from-[#e6e8d8] via-[#dce0cb] to-[#d0d5bc]",
  "from-[#ede9e6] via-[#e4dfdc] to-[#dad4d0]",
];

const STATUS_PILLS: { label: string; value: "ALL" | TeacherStatus }[] = [
  { label: "All Statuses", value: "ALL" },
  { label: "Active", value: "ACTIVE" },
  { label: "On Leave", value: "ON_LEAVE" },
  { label: "Sabbatical", value: "SABBATICAL" },
];

function getInitials(firstName: string, lastName: string): string {
  return `${firstName[0] ?? ""}${lastName[0] ?? ""}`.toUpperCase();
}

export function TeacherDirectoryView({
  initialData,
  departments,
}: TeacherDirectoryViewProps) {
  const { tenant, tenantHref } = useTenant();

  const [data, setData] = useState<PaginatedResponse<Teacher>>(initialData);
  const [isLoading, setIsLoading] = useState(false);

  // Instant input vs 300ms debounced query
  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [departmentFilter, setDepartmentFilter] = useState<string>("ALL");
  const [statusFilter, setStatusFilter] = useState<"ALL" | TeacherStatus>("ALL");
  const [viewMode, setViewMode] = useState<"cards" | "table">("cards");
  const [page, setPage] = useState(1);
  const pageSize = 8;

  // Quick-view drawer & Add Teacher drawer
  const [selectedTeacher, setSelectedTeacher] = useState<Teacher | null>(null);
  const [addOpen, setAddOpen] = useState(false);
  const [isCreating, setIsCreating] = useState(false);

  // Add Teacher form state
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [roleTitle, setRoleTitle] = useState("");
  const [department, setDepartment] = useState(departments[0] ?? "Sciences");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [subjectsText, setSubjectsText] = useState("");
  const [scheduleSummary, setScheduleSummary] = useState("Mon – Fri");

  const isFirstMount = useRef(true);

  const fetchTeachers = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await api.teachers.listTeachers(tenant.id, {
        search: debouncedSearch,
        department: departmentFilter,
        status: statusFilter,
        page,
        pageSize,
      });
      setData(res);
    } finally {
      setIsLoading(false);
    }
  }, [tenant.id, debouncedSearch, departmentFilter, statusFilter, page]);

  useEffect(() => {
    if (isFirstMount.current) {
      isFirstMount.current = false;
      return;
    }
    void fetchTeachers();
  }, [fetchTeachers]);

  const handleCreateTeacher = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firstName.trim() || !lastName.trim()) return;

    setIsCreating(true);
    try {
      const parsedSubjects = subjectsText
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);

      await api.teachers.createTeacher(tenant.id, {
        employeeCode: `FAC-${Math.floor(2100 + Math.random() * 899)}`,
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        roleTitle: roleTitle.trim() || "Faculty Instructor",
        email:
          email.trim() ||
          `${firstName[0]?.toLowerCase() ?? "f"}.${lastName.toLowerCase()}@${tenant.slug}.edu`,
        phone: phone.trim() || "+1 (617) 555-0190",
        department,
        subjects: parsedSubjects.length > 0 ? parsedSubjects : [department],
        scheduleSummary: scheduleSummary.trim() || "Mon – Fri",
        officeLocation: `${department} Faculty Suite`,
        status: "ACTIVE",
        yearsOfExperience: 5,
      });

      setFirstName("");
      setLastName("");
      setRoleTitle("");
      setEmail("");
      setPhone("");
      setSubjectsText("");
      setAddOpen(false);
      setPage(1);
      await fetchTeachers();
    } finally {
      setIsCreating(false);
    }
  };

  const hasActiveFilters =
    searchInput.trim() !== "" ||
    debouncedSearch.trim() !== "" ||
    departmentFilter !== "ALL" ||
    statusFilter !== "ALL";

  const resetFilters = () => {
    setSearchInput("");
    setDebouncedSearch("");
    setDepartmentFilter("ALL");
    setStatusFilter("ALL");
    setPage(1);
  };

  return (
    <PageTransition className="space-y-8 max-w-[1440px] mx-auto">
      {/* Header */}
      <FadeIn>
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div>
            <nav
              aria-label="Breadcrumb"
              className="flex items-center gap-2 text-xs font-bold text-on-surface-variant mb-2"
            >
              <span>Directory</span>
              <ChevronRight className="w-3.5 h-3.5" />
              <span className="text-primary">Faculty</span>
            </nav>
            <h1 className="text-3xl sm:text-4xl font-extrabold text-on-surface tracking-tight">
              Teacher Directory
            </h1>
            <p className="text-on-surface-variant mt-1 font-medium">
              Manage and connect with distinguished academic faculty members at{" "}
              {tenant.shortName}.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 self-start md:self-auto">
            <Link
              href={tenantHref("teachers/performance")}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-pill bg-surface-container-lowest hover:bg-surface-container-low text-on-surface text-sm font-bold shadow-ambient active:scale-[0.98] transition-all"
            >
              <BarChart3 className="w-4 h-4 text-primary" />
              <span>Performance Report</span>
            </Link>
            <button
              type="button"
              onClick={() => setAddOpen(true)}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-pill bg-primary hover:bg-primary-hover text-on-primary text-sm font-bold shadow-lg shadow-primary/20 active:scale-[0.98] transition-all"
            >
              <Plus className="w-4 h-4" />
              <span>Add New Teacher</span>
            </button>
          </div>
        </div>
      </FadeIn>

      {/* Search + View Toggle + Department & Status Filter Chips */}
      <section className="space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <SearchInput
            value={searchInput}
            onChange={setSearchInput}
            onDebouncedChange={(val) => {
              setDebouncedSearch(val);
              setPage(1);
            }}
            delay={300}
            isLoading={isLoading}
            variant="pill"
            placeholder="Search faculty by name, department, subject, or ID..."
            className="md:max-w-lg bg-surface-container-lowest shadow-ambient"
          />

          <div className="flex items-center justify-between md:justify-end gap-3">
            {/* Status Filter Pills */}
            <div className="flex items-center gap-1.5 flex-wrap">
              {STATUS_PILLS.map((pill) => (
                <button
                  key={pill.value}
                  type="button"
                  onClick={() => {
                    setStatusFilter(pill.value);
                    setPage(1);
                  }}
                  className={cn(
                    "px-3.5 py-1.5 rounded-pill text-xs font-bold transition-colors duration-fast",
                    statusFilter === pill.value
                      ? "bg-secondary-container text-on-secondary-container shadow-sm"
                      : "bg-surface-container-lowest text-on-surface-variant hover:bg-surface-container"
                  )}
                >
                  {pill.label}
                </button>
              ))}
            </div>

            {/* Card / Table Toggle */}
            <div
              role="group"
              aria-label="Directory view mode"
              className="inline-flex items-center p-1 rounded-pill bg-surface-container-lowest shadow-ambient shrink-0"
            >
              <button
                type="button"
                onClick={() => setViewMode("cards")}
                aria-pressed={viewMode === "cards"}
                title="Card Grid View"
                className={cn(
                  "p-2 rounded-full transition-colors",
                  viewMode === "cards"
                    ? "bg-primary text-on-primary shadow-sm"
                    : "text-on-surface-variant hover:text-primary"
                )}
              >
                <LayoutGrid className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setViewMode("table")}
                aria-pressed={viewMode === "table"}
                title="Table View"
                className={cn(
                  "p-2 rounded-full transition-colors",
                  viewMode === "table"
                    ? "bg-primary text-on-primary shadow-sm"
                    : "text-on-surface-variant hover:text-primary"
                )}
              >
                <List className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Department Filter Chips (Matches Stitch #7) */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => {
                setDepartmentFilter("ALL");
                setPage(1);
              }}
              className={cn(
                "px-5 py-2 rounded-pill text-sm font-bold transition-all duration-fast",
                departmentFilter === "ALL"
                  ? "bg-primary text-on-primary shadow-sm"
                  : "bg-surface-container-low text-on-surface-variant hover:bg-surface-container-high"
              )}
            >
              All Departments
            </button>
            {departments.map((dept) => (
              <button
                key={dept}
                type="button"
                onClick={() => {
                  setDepartmentFilter(dept);
                  setPage(1);
                }}
                className={cn(
                  "px-5 py-2 rounded-pill text-sm transition-all duration-fast",
                  departmentFilter === dept
                    ? "bg-primary text-on-primary font-bold shadow-sm"
                    : "bg-surface-container-low text-on-surface-variant font-medium hover:bg-surface-container-high"
                )}
              >
                {dept}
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

      {/* Card Grid OR Table View */}
      {viewMode === "cards" ? (
        <StaggerList
          className={cn(
            "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 transition-opacity duration-fast",
            isLoading && "opacity-60"
          )}
        >
          {data.items.map((teacher, idx) => (
            <StaggerItem key={teacher.id}>
              <article
                onClick={() => setSelectedTeacher(teacher)}
                className="bg-surface-container-lowest rounded-3xl shadow-ambient overflow-hidden flex flex-col h-full group cursor-pointer transition-transform duration-standard hover:-translate-y-1"
              >
                {/* Portrait Header */}
                <div
                  className={cn(
                    "relative h-44 bg-gradient-to-br flex items-center justify-center overflow-hidden",
                    PORTRAIT_BACKDROPS[idx % PORTRAIT_BACKDROPS.length]
                  )}
                >
                  <div className="w-24 h-24 rounded-full bg-surface-container-lowest/90 text-on-primary-fixed shadow-ambient flex items-center justify-center text-2xl font-extrabold tracking-tight group-hover:scale-105 transition-transform duration-standard">
                    {getInitials(teacher.firstName, teacher.lastName)}
                  </div>

                  <div className="absolute top-3.5 right-3.5">
                    <TeacherStatusBadge status={teacher.status} />
                  </div>
                </div>

                {/* Card Details */}
                <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                  <div className="space-y-3">
                    <div>
                      <p className="text-[10px] font-extrabold uppercase tracking-widest text-secondary">
                        {teacher.department} Department
                      </p>
                      <h2 className="text-lg font-extrabold text-on-surface mt-1 leading-snug group-hover:text-primary transition-colors">
                        {teacher.fullName}
                      </h2>
                      <p className="text-xs font-medium text-on-surface-variant mt-0.5">
                        {teacher.roleTitle}
                      </p>
                    </div>

                    <div className="space-y-1.5 text-xs text-on-surface-variant pt-1">
                      <div className="flex items-center gap-2">
                        <Mail className="w-3.5 h-3.5 text-primary/70 shrink-0" />
                        <span className="truncate">{teacher.email}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Calendar className="w-3.5 h-3.5 text-primary/70 shrink-0" />
                        <span className="truncate">
                          {teacher.scheduleSummary}
                        </span>
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedTeacher(teacher);
                    }}
                    className="w-full py-2.5 rounded-xl bg-surface-container hover:bg-primary hover:text-on-primary text-xs font-bold text-on-surface transition-colors duration-fast"
                  >
                    View Full Profile
                  </button>
                </div>
              </article>
            </StaggerItem>
          ))}

          {/* Signature Dashed "Add Teacher" Card (Matches Stitch #7) */}
          <StaggerItem>
            <button
              type="button"
              onClick={() => setAddOpen(true)}
              className="w-full min-h-[340px] h-full rounded-3xl border-2 border-dashed border-outline-variant/60 bg-surface-container-low/40 hover:bg-primary-fixed/15 hover:border-primary/45 transition-all flex flex-col items-center justify-center text-center p-6 gap-3 group"
            >
              <div className="w-12 h-12 rounded-full bg-primary-fixed text-primary group-hover:bg-primary group-hover:text-on-primary flex items-center justify-center transition-colors shadow-sm">
                <Plus className="w-5 h-5" />
              </div>
              <div>
                <p className="text-sm font-extrabold text-on-surface">
                  Add Teacher
                </p>
                <p className="text-xs text-on-surface-variant mt-1 max-w-[180px]">
                  Add a new faculty member to the directory
                </p>
              </div>
            </button>
          </StaggerItem>
        </StaggerList>
      ) : (
        /* Table View */
        <section className="bg-surface-container-lowest rounded-3xl shadow-ambient overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-surface-container-low">
                  <th className="py-4 px-6 text-[10px] font-extrabold uppercase tracking-widest text-on-surface-variant">
                    Faculty Member
                  </th>
                  <th className="py-4 px-5 text-[10px] font-extrabold uppercase tracking-widest text-on-surface-variant">
                    Department
                  </th>
                  <th className="py-4 px-5 text-[10px] font-extrabold uppercase tracking-widest text-on-surface-variant">
                    Subjects
                  </th>
                  <th className="py-4 px-5 text-[10px] font-extrabold uppercase tracking-widest text-on-surface-variant">
                    Schedule
                  </th>
                  <th className="py-4 px-5 text-[10px] font-extrabold uppercase tracking-widest text-on-surface-variant">
                    Rating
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
                {data.items.length === 0 ? (
                  <tr>
                    <td
                      colSpan={7}
                      className="py-12 px-6 text-center text-sm text-on-surface-variant"
                    >
                      No faculty members match your current filters.
                    </td>
                  </tr>
                ) : (
                  data.items.map((teacher) => (
                    <tr
                      key={teacher.id}
                      onClick={() => setSelectedTeacher(teacher)}
                      className="group hover:bg-surface-container-low/65 transition-colors cursor-pointer"
                    >
                      <td className="py-4 px-6">
                        <div className="flex items-center gap-3.5">
                          <div className="w-10 h-10 rounded-full bg-primary-fixed text-on-primary-fixed flex items-center justify-center text-xs font-extrabold shrink-0">
                            {getInitials(teacher.firstName, teacher.lastName)}
                          </div>
                          <div>
                            <p className="text-sm font-bold text-on-surface group-hover:text-primary transition-colors">
                              {teacher.fullName}
                            </p>
                            <p className="text-xs text-on-surface-variant">
                              {teacher.roleTitle} • {teacher.employeeCode}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="py-4 px-5 text-sm font-semibold text-on-surface">
                        {teacher.department}
                      </td>

                      <td className="py-4 px-5">
                        <div className="flex flex-wrap gap-1.5">
                          {teacher.subjects.slice(0, 2).map((subj) => (
                            <span
                              key={subj}
                              className="px-2.5 py-0.5 rounded-pill bg-surface-container-low text-[11px] font-semibold text-on-surface-variant"
                            >
                              {subj}
                            </span>
                          ))}
                        </div>
                      </td>

                      <td className="py-4 px-5 text-xs font-medium text-on-surface-variant whitespace-nowrap">
                        {teacher.scheduleSummary}
                      </td>

                      <td className="py-4 px-5">
                        <span className="inline-flex items-center gap-1 text-sm font-extrabold text-on-surface">
                          <Star className="w-3.5 h-3.5 text-secondary fill-secondary" />
                          {teacher.rating.toFixed(1)}
                        </span>
                      </td>

                      <td className="py-4 px-5">
                        <TeacherStatusBadge status={teacher.status} />
                      </td>

                      <td className="py-4 px-6 text-right">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedTeacher(teacher);
                          }}
                          className="px-3.5 py-1.5 rounded-pill bg-surface-container-low group-hover:bg-primary group-hover:text-on-primary text-xs font-bold text-on-surface-variant transition-colors"
                        >
                          Quick View
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Pagination Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-2">
        <div className="flex items-center gap-2 text-xs font-medium text-on-surface-variant">
          {isLoading && (
            <Loader2 className="w-3.5 h-3.5 animate-spin text-primary" />
          )}
          <span>
            Showing <strong className="text-on-surface">{data.items.length}</strong>{" "}
            of <strong className="text-on-surface">{data.totalCount}</strong>{" "}
            faculty members
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={data.page <= 1 || isLoading}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            aria-label="Previous page"
            className="w-9 h-9 rounded-full bg-surface-container-lowest shadow-ambient hover:bg-surface-container disabled:opacity-40 flex items-center justify-center text-on-surface-variant transition-colors"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>

          {Array.from({ length: data.totalPages }, (_, i) => i + 1).map((n) => (
            <button
              key={n}
              type="button"
              onClick={() => setPage(n)}
              className={cn(
                "w-9 h-9 rounded-full text-xs font-bold flex items-center justify-center transition-all",
                n === data.page
                  ? "bg-primary text-on-primary shadow-md shadow-primary/25"
                  : "text-on-surface-variant hover:bg-surface-container-low"
              )}
            >
              {n}
            </button>
          ))}

          <button
            type="button"
            disabled={data.page >= data.totalPages || isLoading}
            onClick={() => setPage((p) => Math.min(data.totalPages, p + 1))}
            aria-label="Next page"
            className="w-9 h-9 rounded-full bg-surface-container-lowest shadow-ambient hover:bg-surface-container disabled:opacity-40 flex items-center justify-center text-on-surface-variant transition-colors"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Teacher Quick-View Drawer */}
      <TeacherQuickViewDrawer
        teacher={selectedTeacher}
        onClose={() => setSelectedTeacher(null)}
      />

      {/* Add New Teacher Drawer */}
      <SlideOver
        open={addOpen}
        onClose={() => setAddOpen(false)}
        title="Add New Teacher"
        description={`Onboard a faculty member to ${tenant.name}`}
      >
        <form onSubmit={handleCreateTeacher} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-on-surface-variant mb-1.5">
                First Name *
              </label>
              <input
                required
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
                placeholder="e.g., Elena"
                className="w-full px-3.5 py-2.5 rounded-xl bg-surface-container text-sm font-medium text-on-surface focus:bg-surface-container-lowest focus:ring-2 focus:ring-primary/25 outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-on-surface-variant mb-1.5">
                Last Name *
              </label>
              <input
                required
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
                placeholder="e.g., Rodriguez"
                className="w-full px-3.5 py-2.5 rounded-xl bg-surface-container text-sm font-medium text-on-surface focus:bg-surface-container-lowest focus:ring-2 focus:ring-primary/25 outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-on-surface-variant mb-1.5">
              Role / Title
            </label>
            <input
              value={roleTitle}
              onChange={(e) => setRoleTitle(e.target.value)}
              placeholder="e.g., Senior Physics Lead"
              className="w-full px-3.5 py-2.5 rounded-xl bg-surface-container text-sm font-medium text-on-surface focus:bg-surface-container-lowest focus:ring-2 focus:ring-primary/25 outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-on-surface-variant mb-1.5">
                Department
              </label>
              <select
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-surface-container text-sm font-bold text-on-surface outline-none"
              >
                {(departments.length > 0
                  ? departments
                  : ["Sciences", "Mathematics", "Humanities", "Arts & Music"]
                ).map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-on-surface-variant mb-1.5">
                Weekly Schedule
              </label>
              <input
                value={scheduleSummary}
                onChange={(e) => setScheduleSummary(e.target.value)}
                placeholder="Mon, Wed, Fri"
                className="w-full px-3.5 py-2.5 rounded-xl bg-surface-container text-sm font-medium text-on-surface focus:bg-surface-container-lowest focus:ring-2 focus:ring-primary/25 outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-on-surface-variant mb-1.5">
              Subjects (comma-separated)
            </label>
            <input
              value={subjectsText}
              onChange={(e) => setSubjectsText(e.target.value)}
              placeholder="AP Physics, Quantum Mechanics Lab"
              className="w-full px-3.5 py-2.5 rounded-xl bg-surface-container text-sm font-medium text-on-surface focus:bg-surface-container-lowest focus:ring-2 focus:ring-primary/25 outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-on-surface-variant mb-1.5">
                Email Address
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={`faculty@${tenant.slug}.edu`}
                className="w-full px-3.5 py-2.5 rounded-xl bg-surface-container text-sm font-medium text-on-surface focus:bg-surface-container-lowest focus:ring-2 focus:ring-primary/25 outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-on-surface-variant mb-1.5">
                Phone Number
              </label>
              <input
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+1 (617) 555-0190"
                className="w-full px-3.5 py-2.5 rounded-xl bg-surface-container text-sm font-medium text-on-surface focus:bg-surface-container-lowest focus:ring-2 focus:ring-primary/25 outline-none"
              />
            </div>
          </div>

          <div className="pt-4 flex justify-end gap-3">
            <button
              type="button"
              onClick={() => setAddOpen(false)}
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
              <span>Add Faculty</span>
            </button>
          </div>
        </form>
      </SlideOver>
    </PageTransition>
  );
}
