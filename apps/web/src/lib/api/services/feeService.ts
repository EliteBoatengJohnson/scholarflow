import { simulateLatency } from "../client";
import { MOCK_FEE_INVOICES, MOCK_TENANTS } from "../mockData";
import type {
  FeeInvoice,
  FeeSummary,
  FinanceOverviewData,
  ListQueryParams,
} from "../types";

const invoiceStore: FeeInvoice[] = [...MOCK_FEE_INVOICES];

export interface CreateInvoiceInput {
  studentId: string;
  studentName: string;
  gradeLevel: string;
  category: FeeInvoice["category"];
  amountDue: number;
  dueDate: string;
}

export const feeService = {
  async listFeeInvoices(
    tenantId: string,
    params: Pick<ListQueryParams, "search" | "status"> = {}
  ): Promise<FeeInvoice[]> {
    await simulateLatency(180);
    const query = (params.search ?? "").trim().toLowerCase();

    return invoiceStore.filter((inv) => {
      if (inv.tenantId !== tenantId) return false;
      if (
        params.status &&
        params.status !== "ALL" &&
        inv.status !== params.status
      ) {
        return false;
      }
      if (!query) return true;
      return (
        inv.studentName.toLowerCase().includes(query) ||
        inv.invoiceNumber.toLowerCase().includes(query) ||
        inv.category.toLowerCase().includes(query) ||
        inv.gradeLevel.toLowerCase().includes(query)
      );
    });
  },

  async getFeeSummary(tenantId: string): Promise<FeeSummary> {
    await simulateLatency();
    const tenant = MOCK_TENANTS.find((t) => t.id === tenantId);
    const invoices = invoiceStore.filter((i) => i.tenantId === tenantId);

    const totalBilled = invoices.reduce((sum, i) => sum + i.amountDue, 0);
    const totalCollected = invoices.reduce((sum, i) => sum + i.amountPaid, 0);
    const totalOutstanding = invoices.reduce((sum, i) => sum + i.balance, 0);
    const overdueCount = invoices.filter((i) => i.status === "OVERDUE").length;

    return {
      tenantId,
      currency: tenant?.currency ?? "USD",
      totalBilled,
      totalCollected,
      totalOutstanding,
      collectionRate:
        totalBilled > 0
          ? Number(((totalCollected / totalBilled) * 100).toFixed(1))
          : 100,
      overdueCount,
    };
  },

  async getFinanceOverview(tenantId: string): Promise<FinanceOverviewData> {
    await simulateLatency(180);
    const tenant = MOCK_TENANTS.find((t) => t.id === tenantId);
    const invoices = invoiceStore.filter((i) => i.tenantId === tenantId);

    const ledgerCollected = invoices.reduce((s, i) => s + i.amountPaid, 0);
    const ledgerOutstanding = invoices.reduce((s, i) => s + i.balance, 0);
    const ledgerBilled = ledgerCollected + ledgerOutstanding;
    const overdueCount = invoices.filter((i) => i.status === "OVERDUE").length;
    const pendingStudentsCount = invoices.filter((i) => i.balance > 0).length;

    // Combine institutional base revenue with live mock invoice ledger changes
    const baseRevenue =
      tenant?.slug === "st-marys-prep"
        ? 312000
        : tenant?.slug === "accra-stem-high"
          ? 540000
          : 416000;
    const totalRevenue = baseRevenue + ledgerCollected;
    const totalExpenses = Math.round(baseRevenue * 0.44);
    const outstandingFees = 49000 + ledgerOutstanding;
    const netProfit = Math.max(0, totalRevenue - totalExpenses);
    const collectionRate =
      ledgerBilled > 0
        ? Math.round((ledgerCollected / ledgerBilled) * 100)
        : 78;

    return {
      tenantId,
      currency: tenant?.currency ?? "USD",
      totalRevenue,
      revenueDeltaLabel: "+12%",
      totalExpenses,
      expensesDeltaLabel: "-4%",
      outstandingFees,
      pendingStudentsCount: Math.max(pendingStudentsCount, 1),
      netProfit,
      annualTargetPct: 74,
      collectionRate,
      receivedAmount: totalRevenue,
      pendingAmount: outstandingFees,
      overdueCount,
      monthlyTrend: [
        { month: "Jul", revenue: 64000, expenses: 31000 },
        { month: "Aug", revenue: 72000, expenses: 35000 },
        { month: "Sep", revenue: 61000, expenses: 29000 },
        { month: "Oct", revenue: 84000, expenses: 42000 },
        { month: "Nov", revenue: 69000, expenses: 30000 },
        { month: "Dec", revenue: 78500, expenses: 33200 },
      ],
    };
  },

  async recordFeePayment(
    tenantId: string,
    invoiceId: string,
    amount: number
  ): Promise<FeeInvoice | null> {
    await simulateLatency(220);
    const index = invoiceStore.findIndex(
      (i) => i.tenantId === tenantId && i.id === invoiceId
    );
    if (index === -1) return null;

    const existing = invoiceStore[index];
    const nextPaid = Math.min(
      existing.amountDue,
      existing.amountPaid + Math.max(0, amount)
    );
    const nextBalance = Math.max(0, existing.amountDue - nextPaid);

    invoiceStore[index] = {
      ...existing,
      amountPaid: nextPaid,
      balance: nextBalance,
      status: nextBalance === 0 ? "PAID" : "PARTIAL",
      paidAt:
        nextBalance === 0
          ? new Date().toISOString().slice(0, 10)
          : existing.paidAt,
    };

    return invoiceStore[index];
  },

  async createFeeInvoice(
    tenantId: string,
    input: CreateInvoiceInput
  ): Promise<FeeInvoice> {
    await simulateLatency(220);
    const tenant = MOCK_TENANTS.find((t) => t.id === tenantId);
    const created: FeeInvoice = {
      id: `inv_${Date.now()}`,
      tenantId,
      invoiceNumber: `INV-2026-${Math.floor(2000 + Math.random() * 7999)}`,
      studentId: input.studentId || `stu_${Date.now()}`,
      studentName: input.studentName,
      gradeLevel: input.gradeLevel,
      category: input.category,
      term: tenant?.currentTerm ?? "Term 2 — Spring",
      amountDue: input.amountDue,
      amountPaid: 0,
      balance: input.amountDue,
      currency: tenant?.currency ?? "USD",
      dueDate: input.dueDate,
      status: "PENDING",
    };

    invoiceStore.unshift(created);
    return created;
  },
};
