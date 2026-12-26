import { notFound } from "next/navigation";
import { SubjectAnalyticsView } from "@/components/analytics/SubjectAnalyticsView";
import { api } from "@/lib/api";

interface SubjectAnalyticsPageProps {
  params: Promise<{ tenant: string }>;
}

export default async function SubjectAnalyticsPage({
  params,
}: SubjectAnalyticsPageProps) {
  const { tenant: slug } = await params;
  const activeTenant = await api.tenants.getTenantBySlug(slug);

  if (!activeTenant) {
    notFound();
  }

  const initialData = await api.gradebook.getSubjectAnalytics(activeTenant.id);
  const subjects = api.gradebook.listAnalyticsSubjects();

  return <SubjectAnalyticsView initialData={initialData} subjects={subjects} />;
}
