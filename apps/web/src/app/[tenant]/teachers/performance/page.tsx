import { notFound } from "next/navigation";
import { FacultyPerformanceView } from "@/components/teachers/FacultyPerformanceView";
import { api } from "@/lib/api";

interface FacultyPerformancePageProps {
  params: Promise<{ tenant: string }>;
}

export default async function FacultyPerformancePage({
  params,
}: FacultyPerformancePageProps) {
  const { tenant: slug } = await params;
  const activeTenant = await api.tenants.getTenantBySlug(slug);

  if (!activeTenant) {
    notFound();
  }

  const [initialReport, departments] = await Promise.all([
    api.teachers.getPerformanceReport(activeTenant.id),
    api.teachers.listDepartments(activeTenant.id),
  ]);

  return (
    <FacultyPerformanceView
      initialReport={initialReport}
      departments={departments}
    />
  );
}
