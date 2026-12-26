import { notFound } from "next/navigation";
import { ExamManagementView } from "@/components/exams/ExamManagementView";
import { api } from "@/lib/api";

interface ExamsPageProps {
  params: Promise<{ tenant: string }>;
}

export default async function ExamsPage({ params }: ExamsPageProps) {
  const { tenant: slug } = await params;
  const activeTenant = await api.tenants.getTenantBySlug(slug);

  if (!activeTenant) {
    notFound();
  }

  const [initialExams, gradeDistribution] = await Promise.all([
    api.exams.listExams(activeTenant.id),
    api.exams.getGradeDistribution(),
  ]);

  return (
    <ExamManagementView
      initialExams={initialExams}
      gradeDistribution={gradeDistribution}
    />
  );
}
