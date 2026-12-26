import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { TenantProvider } from "@/contexts/TenantProvider";
import { AdminShell } from "@/components/shell";
import { api } from "@/lib/api";

interface TenantLayoutProps {
  children: React.ReactNode;
  params: Promise<{ tenant: string }>;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ tenant: string }>;
}): Promise<Metadata> {
  const { tenant: slug } = await params;
  const activeTenant = await api.tenants.getTenantBySlug(slug);

  if (!activeTenant) {
    return { title: "School Not Found" };
  }

  return {
    title: activeTenant.name,
    description: `${activeTenant.name} — ${activeTenant.motto}`,
  };
}

export default async function TenantLayout({
  children,
  params,
}: TenantLayoutProps) {
  const { tenant: slug } = await params;

  const [activeTenant, availableTenants] = await Promise.all([
    api.tenants.getTenantBySlug(slug),
    api.tenants.listTenants(),
  ]);

  if (!activeTenant) {
    notFound();
  }

  return (
    <TenantProvider
      initialTenant={activeTenant}
      availableTenants={availableTenants}
    >
      <AdminShell>{children}</AdminShell>
    </TenantProvider>
  );
}
