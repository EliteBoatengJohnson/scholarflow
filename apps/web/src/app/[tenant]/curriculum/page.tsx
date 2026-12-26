import { notFound } from "next/navigation";
import { CurriculumManagementView } from "@/components/curriculum/CurriculumManagementView";
import { api } from "@/lib/api";

interface CurriculumPageProps {
  params: Promise<{ tenant: string }>;
}

export default async function CurriculumPage({ params }: CurriculumPageProps) {
  const { tenant: slug } = await params;
  const activeTenant = await api.tenants.getTenantBySlug(slug);

  if (!activeTenant) {
    notFound();
  }

  const [initialSubjects, upcomingReviews] = await Promise.all([
    api.classes.listCurriculumSubjects(activeTenant.id),
    api.classes.listUpcomingCurriculumReviews(),
  ]);

  return (
    <CurriculumManagementView
      initialSubjects={initialSubjects}
      upcomingReviews={upcomingReviews}
    />
  );
}
