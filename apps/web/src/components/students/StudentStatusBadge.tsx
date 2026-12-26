import type { StudentStatus } from "@/lib/api";
import { cn } from "@/lib/utils";

export interface StudentStatusBadgeProps {
  status: StudentStatus;
  className?: string;
}

const STATUS_STYLES: Record<
  StudentStatus,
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
  GRADUATED: {
    label: "Graduated",
    classes: "bg-primary-fixed text-on-primary-fixed",
  },
  SUSPENDED: {
    label: "Suspended",
    classes: "bg-error-container text-on-error-container",
  },
};

export function StudentStatusBadge({
  status,
  className,
}: StudentStatusBadgeProps) {
  const style = STATUS_STYLES[status] ?? STATUS_STYLES.ACTIVE;

  return (
    <span
      className={cn(
        "inline-flex items-center px-3 py-1 rounded-pill text-[11px] font-bold uppercase tracking-wider whitespace-nowrap",
        style.classes,
        className
      )}
    >
      {style.label}
    </span>
  );
}
