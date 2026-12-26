import { notFound } from "next/navigation";
import { LibraryManagementView } from "@/components/library/LibraryManagementView";
import { api } from "@/lib/api";

interface LibraryPageProps {
  params: Promise<{ tenant: string }>;
}

export default async function LibraryPage({ params }: LibraryPageProps) {
  const { tenant: slug } = await params;
  const activeTenant = await api.tenants.getTenantBySlug(slug);

  if (!activeTenant) {
    notFound();
  }

  const [initialBooks, categories, initialOverdue, studentsRes] =
    await Promise.all([
      api.library.listBooks(activeTenant.id),
      api.library.listCategories(activeTenant.id),
      api.library.listOverdueAlerts(activeTenant.id),
      api.students.listStudents(activeTenant.id, { page: 1, pageSize: 20 }),
    ]);

  const borrowerSuggestions = studentsRes.items.map((s) => s.fullName);

  return (
    <LibraryManagementView
      initialBooks={initialBooks}
      categories={categories}
      initialOverdue={initialOverdue}
      borrowerSuggestions={borrowerSuggestions}
    />
  );
}
