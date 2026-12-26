import { notFound } from "next/navigation";
import { StudentDirectoryView } from "@/components/students/StudentDirectoryView";
import { api } from "@/lib/api";

interface StudentsPageProps {
  params: Promise<{ tenant: string }>;
}

export default async function StudentsPage({ params }: StudentsPageProps) {
  const { tenant: slug } = await params;
  const activeTenant = await api.tenants.getTenantBySlug(slug);

  if (!activeTenant) {
    notFound();
  }

  const [initialData, gradeLevels] = await Promise.all([
    api.students.listStudents(activeTenant.id, {
      page: 1,
      pageSize: 6,
      sortBy: "fullName",
      sortDir: "asc",
    }),
    api.students.listGradeLevels(activeTenant.id),
  ]);

  return (
    <StudentDirectoryView
      initialData={initialData}
      gradeLevels={gradeLevels}
    />
  );
}
