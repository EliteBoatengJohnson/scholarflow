import { notFound } from "next/navigation";
import { FinancialOverviewView } from "@/components/finance/FinancialOverviewView";
import { api } from "@/lib/api";

interface FinancePageProps {
  params: Promise<{ tenant: string }>;
}

export default async function FinancePage({ params }: FinancePageProps) {
  const { tenant: slug } = await params;
  const activeTenant = await api.tenants.getTenantBySlug(slug);

  if (!activeTenant) {
    notFound();
  }

  const [initialOverview, initialInvoices] = await Promise.all([
    api.fees.getFinanceOverview(activeTenant.id),
    api.fees.listFeeInvoices(activeTenant.id),
  ]);

  return (
    <FinancialOverviewView
      initialOverview={initialOverview}
      initialInvoices={initialInvoices}
    />
  );
}
