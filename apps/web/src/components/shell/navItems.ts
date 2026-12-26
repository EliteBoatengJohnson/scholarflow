import {
  BarChart3,
  BellRing,
  BookMarked,
  BookOpen,
  CalendarCheck2,
  CalendarDays,
  ClipboardCheck,
  ClipboardList,
  CreditCard,
  GraduationCap,
  LayoutDashboard,
  NotebookPen,
  Settings,
  UserCheck,
  Users,
  type LucideIcon,
} from "lucide-react";

export interface AdminNavItem {
  label: string;
  /** Tenant-relative path (empty string = `/[tenant]` dashboard root). */
  segment: string;
  icon: LucideIcon;
  description: string;
}

/**
 * Primary navigation items aligned with Stitch Admin Dashboard
 * (`node_78e4dba29f884a79affe20057926d41b`) and mapped to clean
 * tenant-scoped routes (`/[tenant]/...`).
 */
export const ADMIN_NAV_ITEMS: AdminNavItem[] = [
  {
    label: "Dashboard",
    segment: "",
    icon: LayoutDashboard,
    description: "Executive overview, attendance trends & activity",
  },
  {
    label: "Students",
    segment: "students",
    icon: GraduationCap,
    description: "Student directory, profiles & enrollment",
  },
  {
    label: "Teachers",
    segment: "teachers",
    icon: UserCheck,
    description: "Faculty directory & performance reports",
  },
  {
    label: "Classes",
    segment: "classes",
    icon: Users,
    description: "Class sections, rooms & schedules",
  },
  {
    label: "Curriculum",
    segment: "curriculum",
    icon: BookMarked,
    description: "Syllabus modules, alignment & department reviews",
  },
  {
    label: "Assignments",
    segment: "assignments",
    icon: ClipboardCheck,
    description: "Student submissions, progress & grading tracker",
  },
  {
    label: "Attendance",
    segment: "attendance",
    icon: CalendarCheck2,
    description: "Daily roll call & attendance analytics",
  },
  {
    label: "Exams",
    segment: "exams",
    icon: ClipboardList,
    description: "Exam schedules, proctoring & published results",
  },
  {
    label: "Gradebook",
    segment: "gradebook",
    icon: NotebookPen,
    description: "Inline student scoring, GPA & honors readiness",
  },
  {
    label: "Analytics",
    segment: "analytics/subjects",
    icon: BarChart3,
    description: "Subject-specific performance & learning gap insights",
  },
  {
    label: "Library",
    segment: "library",
    icon: BookOpen,
    description: "Book catalog, lending & inventory",
  },
  {
    label: "Finances",
    segment: "finance",
    icon: CreditCard,
    description: "Tuition invoices, fee collection & reports",
  },
  {
    label: "Calendar",
    segment: "calendar",
    icon: CalendarDays,
    description: "School calendar, holidays & campus events",
  },
  {
    label: "Notifications",
    segment: "notifications",
    icon: BellRing,
    description: "Event alert templates & multi-channel dispatch",
  },
  {
    label: "Settings",
    segment: "settings",
    icon: Settings,
    description: "School branding, roles & system preferences",
  },
];
