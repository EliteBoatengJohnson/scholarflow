import { notFound } from "next/navigation";
import { GradebookView } from "@/components/gradebook/GradebookView";
import { api } from "@/lib/api";

interface GradebookPageProps {
  params: Promise<{ tenant: string }>;
}

export default async function GradebookPage({ params }: GradebookPageProps) {
  const { tenant: slug } = await params;
  const activeTenant = await api.tenants.getTenantBySlug(slug);

  if (!activeTenant) {
    notFound();
  }

  const [initialEntries, classes] = await Promise.all([
    api.gradebook.listGradebookEntries(activeTenant.id),
    api.classes.listClasses(activeTenant.id),
  ]);

  return <GradebookView initialEntries={initialEntries} classes={classes} />;
}
