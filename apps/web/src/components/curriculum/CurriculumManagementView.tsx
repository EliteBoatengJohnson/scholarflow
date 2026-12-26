"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowRight,
  BookOpen,
  Calendar,
  CheckCircle2,
  ChevronDown,
  Clock,
  Download,
  History,
  LayoutGrid,
  Loader2,
  Pencil,
  Plus,
  RefreshCw,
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
import { CURATOR_EASE, FAST_TRANSITION } from "@/components/motion/presets";
import {
  api,
  type CurriculumReviewItem,
  type CurriculumSubject,
  type CurriculumUnit,
  type CurriculumUnitStatus,
  type SyllabusStatus,
} from "@/lib/api";
import { cn } from "@/lib/utils";

export interface CurriculumManagementViewProps {
  initialSubjects: CurriculumSubject[];
  upcomingReviews: CurriculumReviewItem[];
}

const SYLLABUS_BADGE: Record<
  SyllabusStatus,
  { label: string; classes: string }
> = {
  COMPLETED: {
    label: "Completed",
    classes: "bg-success-container text-on-success-container",
  },
  IN_PROGRESS: {
    label: "In Progress",
    classes: "bg-secondary-fixed text-on-secondary-fixed",
  },
  REVIEW_PENDING: {
    label: "Review Pending",
    classes: "bg-tertiary-fixed text-on-tertiary-fixed",
  },
};

const UNIT_STATUS_BADGE: Record<
  CurriculumUnitStatus,
  { label: string; classes: string }
> = {
  COMPLETED: {
    label: "Completed",
    classes: "bg-success-container text-on-success-container",
  },
  IN_PROGRESS: {
    label: "In Progress",
    classes: "bg-primary-fixed text-on-primary-fixed",
  },
  PLANNED: {
    label: "Planned",
    classes: "bg-surface-container-high text-on-surface-variant",
  },
};

const RING_RADIUS = 54;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

export function CurriculumManagementView({
  initialSubjects,
  upcomingReviews,
}: CurriculumManagementViewProps) {
  const { tenant } = useTenant();

  const [subjects, setSubjects] =
    useState<CurriculumSubject[]>(initialSubjects);
  const [isLoading, setIsLoading] = useState(false);

  // Filters
  const [viewTab, setViewTab] = useState<"grade" | "subject">("grade");
  const [gradeFilter, setGradeFilter] = useState("ALL");
  const [departmentFilter, setDepartmentFilter] = useState("ALL");
  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [expandedId, setExpandedId] = useState<string | null>(
    initialSubjects[0]?.id ?? null
  );

  // Unit SlideOver state (add or edit)
  const [unitDrawerOpen, setUnitDrawerOpen] = useState(false);
  const [editingSubjectId, setEditingSubjectId] = useState<string>("");
  const [editingUnitId, setEditingUnitId] = useState<string | undefined>(
    undefined
  );
  const [unitTitle, setUnitTitle] = useState("");
  const [unitWeeks, setUnitWeeks] = useState("");
  const [unitHours, setUnitHours] = useState("14");
  const [unitObjectives, setUnitObjectives] = useState("");
  const [unitStatus, setUnitStatus] =
    useState<CurriculumUnitStatus>("IN_PROGRESS");
  const [isSavingUnit, setIsSavingUnit] = useState(false);

  // Add Subject SlideOver state
  const [subjectDrawerOpen, setSubjectDrawerOpen] = useState(false);
  const [newSubjName, setNewSubjName] = useState("");
  const [newSubjCode, setNewSubjCode] = useState("");
  const [newSubjDept, setNewSubjDept] = useState("Science & Mathematics");
  const [newSubjGrade, setNewSubjGrade] = useState("Grade 10");
  const [newSubjHod, setNewSubjHod] = useState("");
  const [isSavingSubject, setIsSavingSubject] = useState(false);

  const [healthDrawerOpen, setHealthDrawerOpen] = useState(false);

  const isFirstMount = useRef(true);

  const fetchSubjects = useCallback(async () => {
    setIsLoading(true);
    try {
      const next = await api.classes.listCurriculumSubjects(tenant.id, {
        search: debouncedSearch,
        gradeLevel: gradeFilter,
        department: departmentFilter,
      });
      setSubjects(next);
    } finally {
      setIsLoading(false);
    }
  }, [tenant.id, debouncedSearch, gradeFilter, departmentFilter]);

  useEffect(() => {
    if (isFirstMount.current) {
      isFirstMount.current = false;
      return;
    }
    void fetchSubjects();
  }, [fetchSubjects]);

  const metrics = useMemo(() => {
    const allUnits = subjects.flatMap((s) => s.units);
    const completedUnits = allUnits.filter(
      (u) => u.status === "COMPLETED"
    ).length;
    const completionPct =
      allUnits.length > 0
        ? Math.round((completedUnits / allUnits.length) * 100)
        : 68;
    const updatesPending = subjects.filter(
      (s) => s.syllabusStatus === "REVIEW_PENDING"
    ).length;
    const avgAlignment =
      subjects.length > 0
        ? Math.round(
            subjects.reduce((sum, s) => sum + s.alignmentScore, 0) /
              subjects.length
          )
        : 90;

    return {
      totalSubjects: subjects.length,
      completionPct,
      activeModules: allUnits.length,
      updatesPending,
      avgAlignment,
    };
  }, [subjects]);

  const openAddUnit = (subjectId: string) => {
    setEditingSubjectId(subjectId);
    setEditingUnitId(undefined);
    setUnitTitle("");
    setUnitWeeks("Weeks 10–13");
    setUnitHours("14");
    setUnitObjectives("");
    setUnitStatus("PLANNED");
    setUnitDrawerOpen(true);
  };

  const openEditUnit = (subjectId: string, unit: CurriculumUnit) => {
    setEditingSubjectId(subjectId);
    setEditingUnitId(unit.id);
    setUnitTitle(unit.title);
    setUnitWeeks(unit.weeks);
    setUnitHours(String(unit.hoursAllocated));
    setUnitObjectives(unit.objectives);
    setUnitStatus(unit.status);
    setUnitDrawerOpen(true);
  };

  const handleSaveUnit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingSubjectId || !unitTitle.trim()) return;
    setIsSavingUnit(true);
    try {
      await api.classes.upsertCurriculumUnit(tenant.id, editingSubjectId, {
        id: editingUnitId,
        title: unitTitle.trim(),
        weeks: unitWeeks.trim() || "Weeks 1–4",
        hoursAllocated: Math.max(1, Number(unitHours) || 12),
        objectives: unitObjectives.trim() || "Core syllabus outcomes.",
        status: unitStatus,
      });
      setUnitDrawerOpen(false);
      setExpandedId(editingSubjectId);
      await fetchSubjects();
    } finally {
      setIsSavingUnit(false);
    }
  };

  const handleCreateSubject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSubjName.trim() || !newSubjCode.trim()) return;
    setIsSavingSubject(true);
    try {
      const created = await api.classes.createCurriculumSubject(tenant.id, {
        name: newSubjName.trim(),
        code: newSubjCode.trim(),
        department: newSubjDept,
        gradeLevel: newSubjGrade,
        assignedHodName: newSubjHod.trim() || "Department Chair",
      });
      setNewSubjName("");
      setNewSubjCode("");
      setNewSubjHod("");
      setSubjectDrawerOpen(false);
      setExpandedId(created.id);
      await fetchSubjects();
    } finally {
      setIsSavingSubject(false);
    }
  };

  const handleExportCsv = () => {
    const headers = [
      "Subject Code",
      "Subject Name",
      "Grade",
      "Department",
      "Syllabus Status",
      "HOD",
      "Units Count",
    ];
    const rows = subjects.map((s) => [
      s.code,
      s.name,
      s.gradeLevel,
      s.department,
      s.syllabusStatus,
      s.assignedHodName,
      s.units.length,
    ]);
    const csv = [headers, ...rows]
      .map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(","))
      .join("\n");

    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${tenant.slug}-curriculum-syllabus.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const ringOffset =
    RING_CIRCUMFERENCE - (metrics.avgAlignment / 100) * RING_CIRCUMFERENCE;

  const sortedSubjects = useMemo(() => {
    return [...subjects].sort((a, b) =>
      viewTab === "grade"
        ? a.gradeLevel.localeCompare(b.gradeLevel)
        : a.name.localeCompare(b.name)
    );
  }, [subjects, viewTab]);

  return (
    <PageTransition className="space-y-8 max-w-[1440px] mx-auto">
      {/* Header (Matches Stitch #11) */}
      <FadeIn>
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div className="space-y-2">
            <h1 className="text-3xl sm:text-4xl font-extrabold text-primary tracking-tight">
              Curriculum Management
            </h1>
            <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-pill bg-primary-fixed text-on-primary-fixed text-xs font-bold">
              <Calendar className="w-3.5 h-3.5" />
              <span>Academic Year {tenant.academicYear}</span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-pill text-primary font-bold text-sm hover:bg-surface-container-low transition-colors"
            >
              <Download className="w-4 h-4" />
              <span>Export Curriculum</span>
            </button>
            <button
              type="button"
              onClick={() => setSubjectDrawerOpen(true)}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-pill bg-primary hover:bg-primary-hover text-on-primary font-bold text-sm shadow-lg shadow-primary/20 active:scale-95 transition-all"
            >
              <Plus className="w-4 h-4" />
              <span>Add New Subject</span>
            </button>
          </div>
        </div>
      </FadeIn>

      {/* 4-Column Summary Bento Grid */}
      <StaggerList className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-6">
        <StaggerItem>
          <div className="bg-surface-container-lowest p-6 rounded-3xl shadow-ambient h-full">
            <div className="w-10 h-10 rounded-full bg-primary/10 text-primary flex items-center justify-center mb-4">
              <BookOpen className="w-5 h-5" />
            </div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-on-surface-variant">
              Total Subjects
            </p>
            <p className="text-3xl font-extrabold text-on-surface mt-1">
              {metrics.totalSubjects}
            </p>
          </div>
        </StaggerItem>

        <StaggerItem>
          <div className="bg-surface-container-lowest p-6 rounded-3xl shadow-ambient relative overflow-hidden h-full">
            <div className="w-10 h-10 rounded-full bg-secondary-container/15 text-secondary flex items-center justify-center mb-4">
              <CheckCircle2 className="w-5 h-5" />
            </div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-on-surface-variant">
              Syllabus Completion
            </p>
            <p className="text-3xl font-extrabold text-on-surface mt-1">
              {metrics.completionPct}%
            </p>
            <div className="absolute bottom-0 left-0 right-0 h-1.5 bg-surface-container">
              <div
                style={{ width: `${metrics.completionPct}%` }}
                className="h-full bg-secondary transition-all duration-500"
              />
            </div>
          </div>
        </StaggerItem>

        <StaggerItem>
          <div className="bg-surface-container-lowest p-6 rounded-3xl shadow-ambient h-full">
            <div className="w-10 h-10 rounded-full bg-primary/10 text-primary flex items-center justify-center mb-4">
              <LayoutGrid className="w-5 h-5" />
            </div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-on-surface-variant">
              Active Modules
            </p>
            <p className="text-3xl font-extrabold text-on-surface mt-1">
              {metrics.activeModules}
            </p>
          </div>
        </StaggerItem>

        <StaggerItem>
          <div className="bg-surface-container-lowest p-6 rounded-3xl shadow-ambient h-full">
            <div className="w-10 h-10 rounded-full bg-tertiary-fixed text-on-tertiary-fixed flex items-center justify-center mb-4">
              <History className="w-5 h-5" />
            </div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-on-surface-variant">
              Curriculum Updates
            </p>
            <p className="text-3xl font-extrabold text-on-surface mt-1">
              {metrics.updatesPending}
            </p>
          </div>
        </StaggerItem>
      </StaggerList>

      {/* Main 12-Col Bento Workspace */}
      <div className="grid grid-cols-12 gap-6 sm:gap-8 items-start">
        {/* Left Expandable Syllabus Table Panel (8 cols) */}
        <section className="col-span-12 lg:col-span-8 bg-surface-container-lowest rounded-3xl p-6 sm:p-8 shadow-ambient space-y-6">
          {/* Tabs + Search & Filters */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-surface-container-low pb-4">
            <div className="flex items-center gap-6">
              <button
                type="button"
                onClick={() => setViewTab("grade")}
                className={cn(
                  "pb-2 text-sm font-bold transition-colors",
                  viewTab === "grade"
                    ? "text-primary border-b-2 border-primary"
                    : "text-on-surface-variant hover:text-primary"
                )}
              >
                By Grade Level
              </button>
              <button
                type="button"
                onClick={() => setViewTab("subject")}
                className={cn(
                  "pb-2 text-sm font-bold transition-colors",
                  viewTab === "subject"
                    ? "text-primary border-b-2 border-primary"
                    : "text-on-surface-variant hover:text-primary"
                )}
              >
                By Subject
              </button>
            </div>

            <SearchInput
              value={searchInput}
              onChange={setSearchInput}
              onDebouncedChange={setDebouncedSearch}
              delay={300}
              isLoading={isLoading}
              variant="pill"
              placeholder="Search subjects, units, or HOD..."
              className="sm:max-w-xs h-10"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2.5">
              <select
                aria-label="Filter by grade level"
                value={gradeFilter}
                onChange={(e) => setGradeFilter(e.target.value)}
                className="px-4 py-2 rounded-pill bg-surface-container text-xs font-bold text-on-surface outline-none cursor-pointer"
              >
                <option value="ALL">All Grades</option>
                <option value="Grade 10">Grade 10</option>
                <option value="Grade 11">Grade 11</option>
                <option value="Grade 12">Grade 12</option>
              </select>

              <select
                aria-label="Filter by department"
                value={departmentFilter}
                onChange={(e) => setDepartmentFilter(e.target.value)}
                className="px-4 py-2 rounded-pill bg-surface-container text-xs font-bold text-on-surface outline-none cursor-pointer"
              >
                <option value="ALL">All Departments</option>
                <option value="Science & Mathematics">
                  Science & Mathematics
                </option>
                <option value="Humanities">Humanities</option>
                <option value="Social Sciences">Social Sciences</option>
              </select>
            </div>

            <button
              type="button"
              onClick={() => void fetchSubjects()}
              className="inline-flex items-center gap-1.5 text-xs font-bold text-primary hover:underline"
            >
              <RefreshCw
                className={cn("w-3.5 h-3.5", isLoading && "animate-spin")}
              />
              <span>Global Update</span>
            </button>
          </div>

          {/* Expandable Syllabus Subject List */}
          <div className="space-y-3">
            {sortedSubjects.length === 0 ? (
              <div className="py-12 text-center text-sm text-on-surface-variant">
                No curriculum subjects match your current filters.
              </div>
            ) : (
              sortedSubjects.map((subject) => {
                const isExpanded = expandedId === subject.id;
                const badge = SYLLABUS_BADGE[subject.syllabusStatus];

                return (
                  <div
                    key={subject.id}
                    className="rounded-2xl bg-surface-container-low/55 overflow-hidden transition-colors"
                  >
                    {/* Subject Header Row */}
                    <div
                      role="button"
                      tabIndex={0}
                      onClick={() =>
                        setExpandedId(isExpanded ? null : subject.id)
                      }
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          setExpandedId(isExpanded ? null : subject.id);
                        }
                      }}
                      className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-surface-container-low cursor-pointer"
                    >
                      <div className="flex items-start gap-3 min-w-0">
                        <ChevronDown
                          className={cn(
                            "w-4 h-4 mt-1 text-primary shrink-0 transition-transform duration-fast",
                            isExpanded && "rotate-180"
                          )}
                        />
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <h3 className="text-sm font-extrabold text-primary truncate">
                              {subject.name}
                            </h3>
                            <span className="px-2 py-0.5 rounded-pill bg-surface-container text-[10px] font-bold text-on-surface-variant">
                              {subject.gradeLevel}
                            </span>
                          </div>
                          <p className="text-[11px] font-mono text-on-surface-variant mt-0.5">
                            {subject.code} • {subject.department} •{" "}
                            {subject.units.length} unit
                            {subject.units.length === 1 ? "" : "s"}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center justify-between sm:justify-end gap-4 shrink-0 pl-7 sm:pl-0">
                        <span
                          className={cn(
                            "px-3 py-1 rounded-pill text-[10px] font-extrabold uppercase tracking-wider",
                            badge.classes
                          )}
                        >
                          {badge.label}
                        </span>

                        <div className="hidden md:flex items-center gap-2">
                          <div className="w-7 h-7 rounded-full bg-primary-fixed text-on-primary-fixed flex items-center justify-center text-[10px] font-extrabold">
                            {subject.assignedHodInitials}
                          </div>
                          <span className="text-xs font-semibold text-on-surface max-w-[120px] truncate">
                            {subject.assignedHodName}
                          </span>
                        </div>

                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            openAddUnit(subject.id);
                          }}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-pill bg-surface-container-lowest hover:bg-primary hover:text-on-primary text-[11px] font-bold text-primary shadow-sm transition-colors"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>Unit</span>
                        </button>
                      </div>
                    </div>

                    {/* Expandable Syllabus Modules */}
                    <AnimatePresence initial={false}>
                      {isExpanded && (
                        <motion.div
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: "auto", opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          transition={FAST_TRANSITION}
                          className="overflow-hidden"
                        >
                          <div className="px-5 pb-5 pt-1 space-y-2.5">
                            {subject.units.map((unit) => {
                              const unitBadge = UNIT_STATUS_BADGE[unit.status];
                              return (
                                <div
                                  key={unit.id}
                                  className="p-4 rounded-2xl bg-surface-container-lowest shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                                >
                                  <div className="space-y-1 min-w-0">
                                    <div className="flex items-center gap-2 flex-wrap">
                                      <p className="text-sm font-bold text-on-surface">
                                        {unit.title}
                                      </p>
                                      <span
                                        className={cn(
                                          "px-2.5 py-0.5 rounded-pill text-[10px] font-bold uppercase",
                                          unitBadge.classes
                                        )}
                                      >
                                        {unitBadge.label}
                                      </span>
                                    </div>
                                    <p className="text-xs text-on-surface-variant leading-relaxed">
                                      {unit.objectives}
                                    </p>
                                    <div className="flex items-center gap-3 text-[11px] font-semibold text-outline pt-0.5">
                                      <span className="inline-flex items-center gap-1">
                                        <Calendar className="w-3 h-3" />
                                        {unit.weeks}
                                      </span>
                                      <span className="inline-flex items-center gap-1">
                                        <Clock className="w-3 h-3" />
                                        {unit.hoursAllocated} hrs
                                      </span>
                                    </div>
                                  </div>

                                  <button
                                    type="button"
                                    onClick={() =>
                                      openEditUnit(subject.id, unit)
                                    }
                                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-pill bg-surface-container-low hover:bg-primary hover:text-on-primary text-xs font-bold text-on-surface-variant transition-colors self-start sm:self-center shrink-0"
                                  >
                                    <Pencil className="w-3.5 h-3.5" />
                                    <span>Edit Unit</span>
                                  </button>
                                </div>
                              );
                            })}
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                );
              })
            )}
          </div>
        </section>

        {/* Right Side Rail: Curriculum Health + Upcoming Reviews (4 cols) */}
        <aside className="col-span-12 lg:col-span-4 space-y-6">
          {/* Curriculum Health Ring */}
          <div className="bg-surface-container-lowest rounded-3xl p-6 sm:p-8 shadow-ambient text-center space-y-5">
            <h2 className="text-lg font-extrabold text-on-surface">
              Curriculum Health
            </h2>

            <div className="relative flex items-center justify-center">
              <svg className="w-36 h-36 -rotate-90" viewBox="0 0 132 132">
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
                  animate={{ strokeDashoffset: ringOffset }}
                  transition={{ duration: 0.7, ease: CURATOR_EASE }}
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-2xl font-extrabold text-primary">
                  {metrics.avgAlignment}%
                </span>
                <span className="text-[10px] font-bold uppercase tracking-widest text-on-surface-variant">
                  Alignment
                </span>
              </div>
            </div>

            <p className="text-xs text-on-surface-variant leading-relaxed">
              Overall curriculum alignment with National Education Standards
              (NES) for {tenant.academicYear}.
            </p>

            <button
              type="button"
              onClick={() => setHealthDrawerOpen(true)}
              className="inline-flex items-center gap-1 text-xs font-bold text-primary hover:underline"
            >
              <span>View Detailed Analysis</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Upcoming Reviews Card */}
          <div className="bg-surface-container-lowest rounded-3xl p-6 sm:p-7 shadow-ambient space-y-5">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-extrabold text-on-surface">
                Upcoming Reviews
              </h2>
              <span className="px-2.5 py-0.5 rounded-pill bg-secondary-container text-on-secondary-container text-[10px] font-extrabold uppercase">
                Urgent
              </span>
            </div>

            <div className="space-y-4">
              {upcomingReviews.map((item) => (
                <div key={item.id} className="flex items-start gap-3.5">
                  <div className="w-11 h-11 rounded-full bg-primary-fixed/60 text-primary flex flex-col items-center justify-center shrink-0 leading-none">
                    <span className="text-xs font-extrabold">{item.day}</span>
                    <span className="text-[9px] font-bold uppercase mt-0.5">
                      {item.month}
                    </span>
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-primary leading-snug">
                      {item.title}
                    </p>
                    <p className="text-xs text-on-surface-variant mt-0.5">
                      {item.subtitle}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </aside>
      </div>

      {/* Add / Edit Curriculum Unit SlideOver */}
      <SlideOver
        open={unitDrawerOpen}
        onClose={() => setUnitDrawerOpen(false)}
        title={editingUnitId ? "Edit Curriculum Unit" : "Add Curriculum Unit"}
        description="Update syllabus scope, instructional hours, and completion state"
      >
        <form onSubmit={handleSaveUnit} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-on-surface-variant mb-1.5">
              Unit Title *
            </label>
            <input
              required
              value={unitTitle}
              onChange={(e) => setUnitTitle(e.target.value)}
              placeholder="e.g., Unit 3: Statistical Modeling"
              className="w-full px-3.5 py-2.5 rounded-xl bg-surface-container text-sm font-medium text-on-surface focus:bg-surface-container-lowest focus:ring-2 focus:ring-primary/25 outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-on-surface-variant mb-1.5">
                Schedule Window
              </label>
              <input
                value={unitWeeks}
                onChange={(e) => setUnitWeeks(e.target.value)}
                placeholder="Weeks 9–12"
                className="w-full px-3.5 py-2.5 rounded-xl bg-surface-container text-sm font-medium text-on-surface focus:bg-surface-container-lowest focus:ring-2 focus:ring-primary/25 outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-on-surface-variant mb-1.5">
                Allocated Hours
              </label>
              <input
                type="number"
                min={1}
                max={120}
                value={unitHours}
                onChange={(e) => setUnitHours(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-surface-container text-sm font-medium text-on-surface focus:bg-surface-container-lowest focus:ring-2 focus:ring-primary/25 outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-on-surface-variant mb-1.5">
              Unit Status
            </label>
            <select
              value={unitStatus}
              onChange={(e) =>
                setUnitStatus(e.target.value as CurriculumUnitStatus)
              }
              className="w-full px-3.5 py-2.5 rounded-xl bg-surface-container text-sm font-bold text-on-surface outline-none"
            >
              <option value="PLANNED">Planned</option>
              <option value="IN_PROGRESS">In Progress</option>
              <option value="COMPLETED">Completed</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-on-surface-variant mb-1.5">
              Learning Objectives
            </label>
            <textarea
              rows={4}
              value={unitObjectives}
              onChange={(e) => setUnitObjectives(e.target.value)}
              placeholder="Outline key learning outcomes, labs, and assessment standards..."
              className="w-full px-3.5 py-2.5 rounded-xl bg-surface-container text-sm font-medium text-on-surface focus:bg-surface-container-lowest focus:ring-2 focus:ring-primary/25 outline-none resize-none"
            />
          </div>

          <div className="pt-3 flex justify-end gap-3">
            <button
              type="button"
              onClick={() => setUnitDrawerOpen(false)}
              className="px-4 py-2.5 rounded-pill bg-surface-container-high text-on-surface-variant text-sm font-bold"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSavingUnit}
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-pill bg-primary hover:bg-primary-hover text-on-primary text-sm font-bold disabled:opacity-60"
            >
              {isSavingUnit && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>{editingUnitId ? "Save Unit" : "Add Unit"}</span>
            </button>
          </div>
        </form>
      </SlideOver>

      {/* Add New Subject SlideOver */}
      <SlideOver
        open={subjectDrawerOpen}
        onClose={() => setSubjectDrawerOpen(false)}
        title="Add New Subject"
        description={`Create a new curriculum track in ${tenant.shortName}`}
      >
        <form onSubmit={handleCreateSubject} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-on-surface-variant mb-1.5">
              Subject Name *
            </label>
            <input
              required
              value={newSubjName}
              onChange={(e) => setNewSubjName(e.target.value)}
              placeholder="e.g., Applied Robotics II"
              className="w-full px-3.5 py-2.5 rounded-xl bg-surface-container text-sm font-medium text-on-surface outline-none focus:ring-2 focus:ring-primary/25"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-on-surface-variant mb-1.5">
                Course Code *
              </label>
              <input
                required
                value={newSubjCode}
                onChange={(e) => setNewSubjCode(e.target.value)}
                placeholder="ROB-G11-01"
                className="w-full px-3.5 py-2.5 rounded-xl bg-surface-container text-sm font-mono font-bold text-on-surface outline-none focus:ring-2 focus:ring-primary/25"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-on-surface-variant mb-1.5">
                Grade Level
              </label>
              <select
                value={newSubjGrade}
                onChange={(e) => setNewSubjGrade(e.target.value)}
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
              Department
            </label>
            <select
              value={newSubjDept}
              onChange={(e) => setNewSubjDept(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-surface-container text-sm font-bold text-on-surface outline-none"
            >
              <option value="Science & Mathematics">Science & Mathematics</option>
              <option value="Humanities">Humanities</option>
              <option value="Social Sciences">Social Sciences</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-on-surface-variant mb-1.5">
              Assigned Head of Department
            </label>
            <input
              value={newSubjHod}
              onChange={(e) => setNewSubjHod(e.target.value)}
              placeholder="e.g., Prof. Priya Nair"
              className="w-full px-3.5 py-2.5 rounded-xl bg-surface-container text-sm font-medium text-on-surface outline-none focus:ring-2 focus:ring-primary/25"
            />
          </div>

          <div className="pt-3 flex justify-end gap-3">
            <button
              type="button"
              onClick={() => setSubjectDrawerOpen(false)}
              className="px-4 py-2.5 rounded-pill bg-surface-container-high text-on-surface-variant text-sm font-bold"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSavingSubject}
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-pill bg-primary hover:bg-primary-hover text-on-primary text-sm font-bold disabled:opacity-60"
            >
              {isSavingSubject && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>Create Subject</span>
            </button>
          </div>
        </form>
      </SlideOver>

      {/* Alignment Detailed Analysis SlideOver */}
      <SlideOver
        open={healthDrawerOpen}
        onClose={() => setHealthDrawerOpen(false)}
        title="Standards Alignment Breakdown"
        description={`National Education Standards audit • ${tenant.academicYear}`}
      >
        <div className="space-y-4">
          {subjects.map((s) => (
            <div
              key={s.id}
              className="p-4 rounded-2xl bg-surface-container-low space-y-2"
            >
              <div className="flex items-center justify-between text-sm font-bold">
                <span className="text-on-surface">{s.name}</span>
                <span className="text-primary">{s.alignmentScore}%</span>
              </div>
              <div className="w-full h-2 rounded-full bg-surface-container-highest overflow-hidden">
                <div
                  style={{ width: `${s.alignmentScore}%` }}
                  className="h-full rounded-full bg-primary"
                />
              </div>
              <p className="text-xs text-on-surface-variant">
                {s.gradeLevel} • {s.department} • HOD: {s.assignedHodName}
              </p>
            </div>
          ))}
        </div>
      </SlideOver>
    </PageTransition>
  );
}
