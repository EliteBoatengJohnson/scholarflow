import { notFound } from "next/navigation";
import { AttendanceReportView } from "@/components/attendance/AttendanceReportView";
import { api } from "@/lib/api";

interface AttendanceReportsPageProps {
  params: Promise<{ tenant: string }>;
}

export default async function AttendanceReportsPage({
  params,
}: AttendanceReportsPageProps) {
  const { tenant: slug } = await params;
  const activeTenant = await api.tenants.getTenantBySlug(slug);

  if (!activeTenant) {
    notFound();
  }

  const [initialReport, classes] = await Promise.all([
    api.attendance.getAttendanceReport(activeTenant.id),
    api.classes.listClasses(activeTenant.id),
  ]);

  return (
    <AttendanceReportView initialReport={initialReport} classes={classes} />
  );
}
