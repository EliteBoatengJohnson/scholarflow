import { notFound } from "next/navigation";
import { BulkStudentImportView } from "@/components/students/BulkStudentImportView";
import { api } from "@/lib/api";

interface BulkStudentImportPageProps {
  params: Promise<{ tenant: string }>;
}

export default async function BulkStudentImportPage({
  params,
}: BulkStudentImportPageProps) {
  const { tenant: slug } = await params;
  const activeTenant = await api.tenants.getTenantBySlug(slug);

  if (!activeTenant) {
    notFound();
  }

  const existingEmails = await api.students.listExistingEmails(activeTenant.id);

  return <BulkStudentImportView existingEmails={existingEmails} />;
}
