import { TenantConfigDetailView } from "@/components/super-admin/TenantConfigDetailView";

export default async function SuperAdminTenantConfigPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <TenantConfigDetailView tenantId={id} />;
}
