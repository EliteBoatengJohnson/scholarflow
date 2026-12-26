"use client";

import { useCallback, useEffect, useState } from "react";
import {
  GraduationCap,
  Layers,
  PanelRightOpen,
  Sparkles,
  Users,
} from "lucide-react";
import { useTenant } from "@/contexts/TenantProvider";
import { TenantSwitcher } from "@/components/tenant/TenantSwitcher";
import { SearchInput } from "@/components/ui/SearchInput";
import {
  FadeIn,
  PageTransition,
  SlideOver,
  StaggerItem,
  StaggerList,
} from "@/components/motion";
import { api, type Student } from "@/lib/api";

export function FoundationShowcase() {
  const { tenant } = useTenant();
  const [query, setQuery] = useState("");
  const [students, setStudents] = useState<Student[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedStudent, setSelectedStudent] = useState<Student | null>(null);

  const loadStudents = useCallback(
    async (searchTerm: string) => {
      setIsLoading(true);
      try {
        const res = await api.students.listStudents(tenant.id, {
          search: searchTerm,
        });
        setStudents(res.items);
      } finally {
        setIsLoading(false);
      }
    },
    [tenant.id]
  );

  useEffect(() => {
    void loadStudents(query);
  }, [loadStudents, query]);

  return (
    <PageTransition className="min-h-screen bg-surface">
      {/* Top Foundation Bar */}
      <header className="sticky top-0 z-40 glass-surface">
        <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-primary text-on-primary flex items-center justify-center shadow-sm">
              <GraduationCap className="w-5 h-5" />
            </div>
            <div>
              <p className="text-sm font-extrabold text-on-surface tracking-tight leading-none">
                ScholarFlow
              </p>
              <p className="text-[11px] font-semibold text-on-surface-variant mt-0.5">
                Tenant: <span className="text-primary">/{tenant.slug}</span>
              </p>
            </div>
          </div>

          <TenantSwitcher />
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-6 py-10 space-y-8">
        {/* Foundation Status Hero */}
        <FadeIn>
          <section className="bg-surface-container-lowest rounded-card-lg p-8 shadow-ambient flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="space-y-2 max-w-2xl">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-pill bg-primary-fixed text-on-primary-fixed text-xs font-bold">
                <Sparkles className="w-3.5 h-3.5" />
                <span>Core Architecture Ready</span>
              </div>
              <h1 className="text-3xl font-extrabold text-on-surface tracking-tight">
                {tenant.name}
              </h1>
              <p className="text-sm font-medium text-on-surface-variant">
                {tenant.motto} • Academic Year {tenant.academicYear} (
                {tenant.currentTerm}). Design tokens, multitenant routing,
                debounced search, Framer Motion wrappers, and typed mock APIs
                are wired and ready for screen-by-screen Stitch implementation.
              </p>
            </div>

            <div className="flex items-center gap-3 shrink-0">
              <div className="px-4 py-3 rounded-2xl bg-surface-container-low text-center">
                <p className="text-xl font-extrabold text-primary">
                  {tenant.totalStudents.toLocaleString()}
                </p>
                <p className="text-[11px] font-semibold text-on-surface-variant">
                  Students
                </p>
              </div>
              <div className="px-4 py-3 rounded-2xl bg-surface-container-low text-center">
                <p className="text-xl font-extrabold text-secondary">
                  {tenant.attendanceRate}%
                </p>
                <p className="text-[11px] font-semibold text-on-surface-variant">
                  Attendance
                </p>
              </div>
            </div>
          </section>
        </FadeIn>

        {/* Live Verification: Debounced Search + Mock API + Motion */}
        <section className="bg-surface-container-lowest rounded-card-lg p-6 shadow-ambient space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
                <Users className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-base font-bold text-on-surface">
                  Tenant-Scoped Student Lookup
                </h2>
                <p className="text-xs text-on-surface-variant">
                  Live test of <code className="font-semibold">useDebounce</code>,{" "}
                  <code className="font-semibold">&lt;SearchInput /&gt;</code>,{" "}
                  <code className="font-semibold">StaggerList</code>, and{" "}
                  <code className="font-semibold">SlideOver</code>
                </p>
              </div>
            </div>

            <SearchInput
              placeholder="Search by name, admission #, or class..."
              onDebouncedChange={setQuery}
              isLoading={isLoading}
              className="sm:max-w-sm"
            />
          </div>

          {students.length === 0 && !isLoading ? (
            <div className="py-10 text-center rounded-2xl bg-surface-container-low/60">
              <p className="text-sm font-bold text-on-surface">
                No matching students in {tenant.shortName}
              </p>
              <p className="text-xs text-on-surface-variant mt-1">
                Try clearing the filter or switching tenants above.
              </p>
            </div>
          ) : (
            <StaggerList className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {students.map((student) => (
                <StaggerItem key={student.id}>
                  <button
                    type="button"
                    onClick={() => setSelectedStudent(student)}
                    className="w-full text-left p-4 rounded-2xl bg-surface-container-low/70 hover:bg-surface-container transition-colors flex items-center justify-between gap-3 group"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-on-surface group-hover:text-primary transition-colors truncate">
                        {student.fullName}
                      </p>
                      <p className="text-xs text-on-surface-variant truncate">
                        {student.className} • {student.admissionNumber}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="px-2.5 py-1 rounded-pill text-[11px] font-bold bg-tertiary-fixed text-on-tertiary-fixed">
                        {student.stream}
                      </span>
                      <PanelRightOpen className="w-4 h-4 text-outline group-hover:text-primary transition-colors" />
                    </div>
                  </button>
                </StaggerItem>
              ))}
            </StaggerList>
          )}
        </section>
      </main>

      {/* SlideOver Drawer Demo */}
      <SlideOver
        open={Boolean(selectedStudent)}
        onClose={() => setSelectedStudent(null)}
        title={selectedStudent?.fullName}
        description={
          selectedStudent
            ? `${selectedStudent.admissionNumber} • ${selectedStudent.className}`
            : undefined
        }
      >
        {selectedStudent && (
          <div className="space-y-5">
            <div className="grid grid-cols-2 gap-3">
              <div className="p-4 rounded-2xl bg-surface-container-low">
                <p className="text-[11px] font-bold uppercase tracking-wider text-on-surface-variant">
                  Attendance
                </p>
                <p className="text-2xl font-extrabold text-primary mt-1">
                  {selectedStudent.attendanceRate}%
                </p>
              </div>
              <div className="p-4 rounded-2xl bg-surface-container-low">
                <p className="text-[11px] font-bold uppercase tracking-wider text-on-surface-variant">
                  GPA
                </p>
                <p className="text-2xl font-extrabold text-on-surface mt-1">
                  {selectedStudent.gpa.toFixed(2)}
                </p>
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-surface-container-low space-y-2.5 text-sm">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-on-surface-variant">
                <Layers className="w-3.5 h-3.5 text-primary" />
                <span>Guardian & Enrollment</span>
              </div>
              <p className="text-on-surface font-semibold">
                {selectedStudent.guardianName}
              </p>
              <p className="text-xs text-on-surface-variant">
                {selectedStudent.guardianPhone} • {selectedStudent.guardianEmail}
              </p>
            </div>
          </div>
        )}
      </SlideOver>
    </PageTransition>
  );
}
