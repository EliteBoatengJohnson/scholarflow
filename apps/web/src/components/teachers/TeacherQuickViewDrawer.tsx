"use client";

import Link from "next/link";
import {
  Award,
  BarChart3,
  BookOpen,
  Briefcase,
  Calendar,
  Mail,
  MapPin,
  Phone,
  Star,
} from "lucide-react";
import { useTenant } from "@/contexts/TenantProvider";
import { SlideOver } from "@/components/motion";
import type { Teacher } from "@/lib/api";
import { formatShortDate } from "@/lib/utils";
import { PerformanceTierBadge, TeacherStatusBadge } from "./TeacherStatusBadge";

export interface TeacherQuickViewDrawerProps {
  teacher: Teacher | null;
  onClose: () => void;
  showPerformanceLink?: boolean;
}

function getInitials(firstName: string, lastName: string): string {
  return `${firstName[0] ?? ""}${lastName[0] ?? ""}`.toUpperCase();
}

export function TeacherQuickViewDrawer({
  teacher,
  onClose,
  showPerformanceLink = true,
}: TeacherQuickViewDrawerProps) {
  const { tenantHref } = useTenant();

  return (
    <SlideOver
      open={Boolean(teacher)}
      onClose={onClose}
      title={teacher?.fullName}
      description={
        teacher ? `${teacher.roleTitle} • ${teacher.employeeCode}` : undefined
      }
      footer={
        teacher ? (
          <div className="w-full flex items-center justify-between gap-3">
            <a
              href={`mailto:${teacher.email}`}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-pill bg-surface-container hover:bg-surface-container-high text-xs font-bold text-on-surface transition-colors"
            >
              <Mail className="w-3.5 h-3.5 text-primary" />
              <span>Email Faculty</span>
            </a>

            {showPerformanceLink && (
              <Link
                href={tenantHref("teachers/performance")}
                onClick={onClose}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-pill bg-primary hover:bg-primary-hover text-on-primary text-xs font-bold shadow-sm transition-colors"
              >
                <BarChart3 className="w-3.5 h-3.5" />
                <span>Performance Analytics</span>
              </Link>
            )}
          </div>
        ) : undefined
      }
    >
      {teacher && (
        <div className="space-y-6">
          {/* Identity Banner */}
          <div className="p-5 rounded-3xl bg-surface-container-low flex items-center gap-4">
            <div className="w-16 h-16 rounded-2xl bg-primary-gradient text-on-primary flex items-center justify-center text-xl font-extrabold shadow-md shrink-0">
              {getInitials(teacher.firstName, teacher.lastName)}
            </div>
            <div className="min-w-0 space-y-1.5">
              <p className="text-[10px] font-extrabold uppercase tracking-widest text-secondary">
                {teacher.department} Department
              </p>
              <div className="flex flex-wrap items-center gap-2">
                <TeacherStatusBadge status={teacher.status} />
                <PerformanceTierBadge tier={teacher.performanceTier} />
              </div>
            </div>
          </div>

          {/* Performance KPI Mini-Grid */}
          <div className="grid grid-cols-3 gap-3">
            <div className="p-3.5 rounded-2xl bg-surface-container-low text-center">
              <div className="flex items-center justify-center gap-1 text-primary">
                <Star className="w-4 h-4 fill-current" />
                <span className="text-xl font-extrabold">
                  {teacher.rating.toFixed(1)}
                </span>
              </div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-on-surface-variant mt-1">
                Feedback
              </p>
            </div>

            <div className="p-3.5 rounded-2xl bg-surface-container-low text-center">
              <p className="text-xl font-extrabold text-on-surface">
                {teacher.passRate}%
              </p>
              <p className="text-[10px] font-bold uppercase tracking-wider text-on-surface-variant mt-1">
                Pass Rate
              </p>
            </div>

            <div className="p-3.5 rounded-2xl bg-surface-container-low text-center">
              <p className="text-xl font-extrabold text-secondary">
                {teacher.yearsOfExperience} yrs
              </p>
              <p className="text-[10px] font-bold uppercase tracking-wider text-on-surface-variant mt-1">
                Experience
              </p>
            </div>
          </div>

          {/* Bio */}
          {teacher.bio && (
            <div className="space-y-1.5">
              <p className="text-[10px] font-extrabold uppercase tracking-widest text-on-surface-variant">
                Faculty Biography
              </p>
              <p className="text-sm text-on-surface leading-relaxed">
                {teacher.bio}
              </p>
            </div>
          )}

          {/* Subjects Taught */}
          <div className="space-y-2">
            <div className="flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-widest text-on-surface-variant">
              <BookOpen className="w-3.5 h-3.5 text-primary" />
              <span>Subjects & Courses</span>
            </div>
            <div className="flex flex-wrap gap-2">
              {teacher.subjects.map((subject) => (
                <span
                  key={subject}
                  className="px-3 py-1 rounded-pill bg-primary-fixed/70 text-on-primary-fixed text-xs font-bold"
                >
                  {subject}
                </span>
              ))}
            </div>
          </div>

          {/* Contact & Logistics */}
          <div className="p-4 rounded-2xl bg-surface-container-low space-y-3 text-sm">
            <div className="flex items-center gap-3 text-on-surface">
              <Mail className="w-4 h-4 text-outline shrink-0" />
              <span className="truncate">{teacher.email}</span>
            </div>
            <div className="flex items-center gap-3 text-on-surface">
              <Phone className="w-4 h-4 text-outline shrink-0" />
              <span>{teacher.phone}</span>
            </div>
            <div className="flex items-center gap-3 text-on-surface">
              <Calendar className="w-4 h-4 text-outline shrink-0" />
              <span>Schedule: {teacher.scheduleSummary}</span>
            </div>
            {teacher.officeLocation && (
              <div className="flex items-center gap-3 text-on-surface">
                <MapPin className="w-4 h-4 text-outline shrink-0" />
                <span>Office: {teacher.officeLocation}</span>
              </div>
            )}
            <div className="flex items-center gap-3 text-on-surface-variant text-xs pt-1">
              <Briefcase className="w-3.5 h-3.5 text-outline shrink-0" />
              <span>Joined {formatShortDate(teacher.joinedAt)}</span>
              <span>•</span>
              <Award className="w-3.5 h-3.5 text-primary shrink-0" />
              <span>PD Completion: {teacher.pdCompletion}%</span>
            </div>
          </div>
        </div>
      )}
    </SlideOver>
  );
}
