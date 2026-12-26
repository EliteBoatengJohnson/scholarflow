import { notFound } from "next/navigation";
import { AdminDashboardView } from "@/components/dashboard/AdminDashboardView";
import { api } from "@/lib/api";

interface TenantDashboardPageProps {
  params: Promise<{ tenant: string }>;
}

export default async function TenantDashboardPage({
  params,
}: TenantDashboardPageProps) {
  const { tenant: slug } = await params;
  const activeTenant = await api.tenants.getTenantBySlug(slug);

  if (!activeTenant) {
    notFound();
  }

  const metrics = await api.dashboard.getDashboardMetrics(activeTenant.id);

  return <AdminDashboardView metrics={metrics} />;
}
