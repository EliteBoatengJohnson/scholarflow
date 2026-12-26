import { notFound } from "next/navigation";
import { TeacherDirectoryView } from "@/components/teachers/TeacherDirectoryView";
import { api } from "@/lib/api";

interface TeachersPageProps {
  params: Promise<{ tenant: string }>;
}

export default async function TeachersPage({ params }: TeachersPageProps) {
  const { tenant: slug } = await params;
  const activeTenant = await api.tenants.getTenantBySlug(slug);

  if (!activeTenant) {
    notFound();
  }

  const [initialData, departments] = await Promise.all([
    api.teachers.listTeachers(activeTenant.id, { page: 1, pageSize: 8 }),
    api.teachers.listDepartments(activeTenant.id),
  ]);

  return (
    <TeacherDirectoryView
      initialData={initialData}
      departments={departments}
    />
  );
}
