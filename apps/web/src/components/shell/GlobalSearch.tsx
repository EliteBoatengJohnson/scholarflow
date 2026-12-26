"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowUpRight,
  GraduationCap,
  SearchX,
  UserCheck,
  Users,
} from "lucide-react";
import { useTenant } from "@/contexts/TenantProvider";
import { SearchInput } from "@/components/ui/SearchInput";
import { FAST_TRANSITION } from "@/components/motion/presets";
import { api, type GlobalSearchResults } from "@/lib/api";

export function GlobalSearch() {
  const { tenant, tenantHref } = useTenant();
  const router = useRouter();
  const containerRef = useRef<HTMLDivElement>(null);

  const [rawQuery, setRawQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [isOpen, setIsOpen] = useState(false);
  const [isSearching, setIsSearching] = useState(false);
  const [results, setResults] = useState<GlobalSearchResults>({
    students: [],
    teachers: [],
    classes: [],
  });

  // Close dropdown on outside click or Escape
  useEffect(() => {
    if (!isOpen) return;

    const handleClickOutside = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setIsOpen(false);
    };

    document.addEventListener("mousedown", handleClickOutside);
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen]);

  // Execute tenant-scoped search whenever debounced query settles
  useEffect(() => {
    let active = true;

    const runSearch = async () => {
      if (!debouncedQuery.trim()) {
        setResults({ students: [], teachers: [], classes: [] });
        setIsSearching(false);
        return;
      }

      setIsSearching(true);
      try {
        const res = await api.dashboard.globalSearch(tenant.id, debouncedQuery);
        if (active) {
          setResults(res);
          setIsOpen(true);
        }
      } finally {
        if (active) setIsSearching(false);
      }
    };

    void runSearch();

    return () => {
      active = false;
    };
  }, [debouncedQuery, tenant.id]);

  const totalMatches =
    results.students.length + results.teachers.length + results.classes.length;

  const navigateTo = (segment: string) => {
    setIsOpen(false);
    setRawQuery("");
    setDebouncedQuery("");
    router.push(tenantHref(segment));
  };

  return (
    <div ref={containerRef} className="relative w-full max-w-md">
      <div onFocus={() => rawQuery.trim() && setIsOpen(true)}>
        <SearchInput
          value={rawQuery}
          onChange={(val) => {
            setRawQuery(val);
            if (!val.trim()) setIsOpen(false);
          }}
          onDebouncedChange={setDebouncedQuery}
          delay={300}
          isLoading={isSearching}
          variant="pill"
          placeholder="Search for students, teachers or classes..."
          aria-label="Global school search"
        />
      </div>

      <AnimatePresence>
        {isOpen && debouncedQuery.trim().length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 8, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 4, scale: 0.98 }}
            transition={FAST_TRANSITION}
            className="absolute left-0 right-0 mt-2.5 rounded-card-lg glass-surface shadow-floating ghost-border overflow-hidden z-50"
          >
            <div className="px-4 py-2.5 bg-surface-container-low/80 flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-on-surface-variant">
                Results in {tenant.shortName}
              </span>
              <span className="text-[11px] font-semibold text-primary">
                {isSearching
                  ? "Searching..."
                  : `${totalMatches} match${totalMatches === 1 ? "" : "es"}`}
              </span>
            </div>

            {!isSearching && totalMatches === 0 ? (
              <div className="px-5 py-8 text-center space-y-2">
                <SearchX className="w-6 h-6 mx-auto text-outline" />
                <p className="text-sm font-bold text-on-surface">
                  No results for &ldquo;{debouncedQuery}&rdquo;
                </p>
                <p className="text-xs text-on-surface-variant">
                  Try searching by student name, admission ID, teacher, or class
                  code.
                </p>
              </div>
            ) : (
              <div className="max-h-[400px] overflow-y-auto p-2 space-y-2">
                {/* Students Group */}
                {results.students.length > 0 && (
                  <div>
                    <div className="px-3 py-1.5 flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-on-surface-variant">
                      <GraduationCap className="w-3.5 h-3.5 text-primary" />
                      <span>Students</span>
                    </div>
                    <div className="space-y-0.5">
                      {results.students.map((student) => (
                        <button
                          key={student.id}
                          type="button"
                          onClick={() => navigateTo(`students/${student.id}`)}
                          className="w-full flex items-center justify-between gap-3 px-3 py-2 rounded-xl hover:bg-surface-container-low text-left transition-colors group"
                        >
                          <div className="min-w-0">
                            <p className="text-sm font-bold text-on-surface group-hover:text-primary truncate">
                              {student.fullName}
                            </p>
                            <p className="text-xs text-on-surface-variant truncate">
                              {student.admissionNumber} • {student.className}
                            </p>
                          </div>
                          <ArrowUpRight className="w-4 h-4 text-outline group-hover:text-primary shrink-0" />
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Teachers Group */}
                {results.teachers.length > 0 && (
                  <div>
                    <div className="px-3 py-1.5 flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-on-surface-variant">
                      <UserCheck className="w-3.5 h-3.5 text-secondary" />
                      <span>Teachers</span>
                    </div>
                    <div className="space-y-0.5">
                      {results.teachers.map((teacher) => (
                        <button
                          key={teacher.id}
                          type="button"
                          onClick={() => navigateTo("teachers")}
                          className="w-full flex items-center justify-between gap-3 px-3 py-2 rounded-xl hover:bg-surface-container-low text-left transition-colors group"
                        >
                          <div className="min-w-0">
                            <p className="text-sm font-bold text-on-surface group-hover:text-primary truncate">
                              {teacher.fullName}
                            </p>
                            <p className="text-xs text-on-surface-variant truncate">
                              {teacher.department} • {teacher.employeeCode}
                            </p>
                          </div>
                          <ArrowUpRight className="w-4 h-4 text-outline group-hover:text-primary shrink-0" />
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Classes Group */}
                {results.classes.length > 0 && (
                  <div>
                    <div className="px-3 py-1.5 flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-on-surface-variant">
                      <Users className="w-3.5 h-3.5 text-tertiary" />
                      <span>Classes</span>
                    </div>
                    <div className="space-y-0.5">
                      {results.classes.map((cls) => (
                        <button
                          key={cls.id}
                          type="button"
                          onClick={() => navigateTo("classes")}
                          className="w-full flex items-center justify-between gap-3 px-3 py-2 rounded-xl hover:bg-surface-container-low text-left transition-colors group"
                        >
                          <div className="min-w-0">
                            <p className="text-sm font-bold text-on-surface group-hover:text-primary truncate">
                              {cls.name}
                            </p>
                            <p className="text-xs text-on-surface-variant truncate">
                              {cls.roomNumber} • {cls.homeroomTeacherName}
                            </p>
                          </div>
                          <ArrowUpRight className="w-4 h-4 text-outline group-hover:text-primary shrink-0" />
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
