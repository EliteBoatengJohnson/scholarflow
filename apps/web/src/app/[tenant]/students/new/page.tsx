import { notFound } from "next/navigation";
import { AddStudentFormView } from "@/components/students/AddStudentFormView";
import { api } from "@/lib/api";

interface NewStudentPageProps {
  params: Promise<{ tenant: string }>;
}

export default async function NewStudentPage({ params }: NewStudentPageProps) {
  const { tenant: slug } = await params;
  const activeTenant = await api.tenants.getTenantBySlug(slug);

  if (!activeTenant) {
    notFound();
  }

  const gradeLevels = await api.students.listGradeLevels(activeTenant.id);

  return <AddStudentFormView gradeLevels={gradeLevels} />;
}
