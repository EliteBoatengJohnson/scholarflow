import { cn } from "@/lib/utils";
import type { StudentStatus } from "@/lib/api";

export interface StudentAvatarProps {
  name: string;
  avatarUrl?: string;
  size?: "sm" | "md" | "lg";
  status?: StudentStatus;
  showStatusDot?: boolean;
  className?: string;
}

const AVATAR_TONES = [
  "bg-primary-fixed text-on-primary-fixed",
  "bg-secondary-fixed text-on-secondary-fixed",
  "bg-tertiary-fixed text-on-tertiary-fixed",
  "bg-success-container text-on-success-container",
  "bg-primary-container/15 text-primary",
];

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function getToneIndex(name: string): number {
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = (hash * 31 + name.charCodeAt(i)) % AVATAR_TONES.length;
  }
  return Math.abs(hash);
}

export function StudentAvatar({
  name,
  avatarUrl,
  size = "md",
  status,
  showStatusDot = false,
  className,
}: StudentAvatarProps) {
  const sizeClass = {
    sm: "w-10 h-10 text-xs",
    md: "w-12 h-12 text-sm",
    lg: "w-28 h-28 sm:w-32 sm:h-32 text-3xl border-4 border-surface shadow-floating",
  }[size];

  const dotColor =
    status === "ACTIVE"
      ? "bg-success"
      : status === "ON_LEAVE"
        ? "bg-tertiary-fixed-dim"
        : status === "SUSPENDED"
          ? "bg-error"
          : "bg-primary";

  return (
    <div className={cn("relative inline-flex shrink-0", className)}>
      {avatarUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={avatarUrl}
          alt={name}
          className={cn(
            "rounded-full object-cover select-none bg-surface-container",
            sizeClass
          )}
        />
      ) : (
        <div
          className={cn(
            "rounded-full flex items-center justify-center font-extrabold tracking-tight select-none",
            sizeClass,
            AVATAR_TONES[getToneIndex(name)]
          )}
        >
          {getInitials(name)}
        </div>
      )}

      {showStatusDot && (
        <span
          className={cn(
            "absolute bottom-1 right-1 w-6 h-6 rounded-full border-4 border-surface",
            dotColor
          )}
          aria-hidden="true"
        />
      )}
    </div>
  );
}
