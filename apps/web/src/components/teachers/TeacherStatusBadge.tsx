import type { FacultyPerformanceTier, TeacherStatus } from "@/lib/api";
import { cn } from "@/lib/utils";

const TEACHER_STATUS_STYLES: Record<
  TeacherStatus,
  { label: string; classes: string }
> = {
  ACTIVE: {
    label: "Active",
    classes: "bg-tertiary-fixed text-on-tertiary-fixed",
  },
  ON_LEAVE: {
    label: "On Leave",
    classes: "bg-surface-container-high text-on-surface-variant",
  },
  SABBATICAL: {
    label: "Sabbatical",
    classes: "bg-primary-fixed text-on-primary-fixed",
  },
};

export function TeacherStatusBadge({
  status,
  className,
}: {
  status: TeacherStatus;
  className?: string;
}) {
  const cfg = TEACHER_STATUS_STYLES[status] ?? TEACHER_STATUS_STYLES.ACTIVE;
  return (
    <span
      className={cn(
        "inline-flex items-center px-3 py-1 rounded-pill text-[10px] font-extrabold uppercase tracking-wider whitespace-nowrap",
        cfg.classes,
        className
      )}
    >
      {cfg.label}
    </span>
  );
}

const TIER_STYLES: Record<
  FacultyPerformanceTier,
  { label: string; classes: string }
> = {
  TOP_PERFORMER: {
    label: "Top Performer",
    classes: "bg-tertiary-fixed text-on-tertiary-fixed",
  },
  STABLE: {
    label: "Stable",
    classes: "bg-surface-container-high text-on-surface-variant",
  },
  ACTION_NEEDED: {
    label: "Action Needed",
    classes: "bg-error-container text-on-error-container",
  },
};

export function PerformanceTierBadge({
  tier,
  className,
}: {
  tier: FacultyPerformanceTier;
  className?: string;
}) {
  const cfg = TIER_STYLES[tier] ?? TIER_STYLES.STABLE;
  return (
    <span
      className={cn(
        "inline-flex items-center px-3 py-1 rounded-pill text-[10px] font-extrabold uppercase tracking-wider whitespace-nowrap",
        cfg.classes,
        className
      )}
    >
      {cfg.label}
    </span>
  );
}
