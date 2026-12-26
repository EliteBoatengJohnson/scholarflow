import { notFound } from "next/navigation";
import { AttendanceTrackingView } from "@/components/attendance/AttendanceTrackingView";
import { api } from "@/lib/api";

interface AttendancePageProps {
  params: Promise<{ tenant: string }>;
}

const DEFAULT_ATTENDANCE_DATE = "2026-12-25";

export default async function AttendancePage({ params }: AttendancePageProps) {
  const { tenant: slug } = await params;
  const activeTenant = await api.tenants.getTenantBySlug(slug);

  if (!activeTenant) {
    notFound();
  }

  const [initialRecords, classes] = await Promise.all([
    api.attendance.getDailySheet(activeTenant.id, {
      date: DEFAULT_ATTENDANCE_DATE,
    }),
    api.classes.listClasses(activeTenant.id),
  ]);

  return (
    <AttendanceTrackingView
      initialRecords={initialRecords}
      classes={classes}
      initialDate={DEFAULT_ATTENDANCE_DATE}
    />
  );
}
