import { notFound } from "next/navigation";
import { AssignmentTrackerView } from "@/components/assignments/AssignmentTrackerView";
import { api } from "@/lib/api";

interface AssignmentsPageProps {
  params: Promise<{ tenant: string }>;
}

export default async function AssignmentsPage({
  params,
}: AssignmentsPageProps) {
  const { tenant: slug } = await params;
  const activeTenant = await api.tenants.getTenantBySlug(slug);

  if (!activeTenant) {
    notFound();
  }

  const [initialAssignments, analytics] = await Promise.all([
    api.classes.listAssignments(activeTenant.id),
    api.classes.getAssignmentAnalytics(),
  ]);

  return (
    <AssignmentTrackerView
      initialAssignments={initialAssignments}
      analytics={analytics}
    />
  );
}
