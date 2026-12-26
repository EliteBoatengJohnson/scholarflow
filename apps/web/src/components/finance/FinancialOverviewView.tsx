"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import {
  AlertTriangle,
  Bell,
  CheckCircle2,
  CreditCard,
  Download,
  FileBarChart2,
  Loader2,
  Plus,
  ShoppingCart,
  TrendingDown,
  TrendingUp,
  Wallet,
} from "lucide-react";
import { useTenant } from "@/contexts/TenantProvider";
import { SearchInput } from "@/components/ui/SearchInput";
import {
  FadeIn,
  PageTransition,
  SlideOver,
  StaggerItem,
  StaggerList,
} from "@/components/motion";
import { CURATOR_EASE } from "@/components/motion/presets";
import {
  api,
  type FeeInvoice,
  type FeeInvoiceStatus,
  type FinanceOverviewData,
} from "@/lib/api";
import { cn, formatCurrency, formatShortDate } from "@/lib/utils";

export interface FinancialOverviewViewProps {
  initialOverview: FinanceOverviewData;
  initialInvoices: FeeInvoice[];
}

const INVOICE_STATUS_FILTERS: {
  label: string;
  value: "ALL" | FeeInvoiceStatus;
}[] = [
  { label: "All", value: "ALL" },
  { label: "Paid", value: "PAID" },
  { label: "Partial", value: "PARTIAL" },
  { label: "Pending", value: "PENDING" },
  { label: "Overdue", value: "OVERDUE" },
];

const INVOICE_BADGE: Record<FeeInvoiceStatus, { label: string; cls: string }> =
  {
    PAID: {
      label: "Paid",
      cls: "bg-success-container text-on-success-container",
    },
    PARTIAL: {
      label: "Partial",
      cls: "bg-tertiary-fixed text-on-tertiary-fixed",
    },
    PENDING: {
      label: "Pending",
      cls: "bg-surface-container-high text-on-surface-variant",
    },
    OVERDUE: {
      label: "Overdue",
      cls: "bg-error-container text-on-error-container",
    },
  };

const DONUT_RADIUS = 66;
const DONUT_CIRCUMFERENCE = 2 * Math.PI * DONUT_RADIUS;

export function FinancialOverviewView({
  initialOverview,
  initialInvoices,
}: FinancialOverviewViewProps) {
  const { tenant } = useTenant();

  const [overview, setOverview] =
    useState<FinanceOverviewData>(initialOverview);
  const [invoices, setInvoices] = useState<FeeInvoice[]>(initialInvoices);
  const [isLoading, setIsLoading] = useState(false);

  // Filters
  const [statusFilter, setStatusFilter] = useState<"ALL" | FeeInvoiceStatus>(
    "ALL"
  );
  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [hoveredMonth, setHoveredMonth] = useState<number | null>(null);

  // Invoice Detail / Record Payment SlideOver
  const [activeInvoice, setActiveInvoice] = useState<FeeInvoice | null>(null);
  const [paymentAmount, setPaymentAmount] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("Bank Transfer");
  const [isRecordingPayment, setIsRecordingPayment] = useState(false);

  // Create Invoice SlideOver
  const [createOpen, setCreateOpen] = useState(false);
  const [newStudentName, setNewStudentName] = useState("");
  const [newGrade, setNewGrade] = useState("Grade 11");
  const [newCategory, setNewCategory] =
    useState<FeeInvoice["category"]>("Tuition");
  const [newAmount, setNewAmount] = useState("1200");
  const [newDueDate, setNewDueDate] = useState("2027-01-25");
  const [isCreatingInvoice, setIsCreatingInvoice] = useState(false);

  // Reminders Drawer
  const [remindersOpen, setRemindersOpen] = useState(false);
  const [remindersSent, setRemindersSent] = useState(false);

  const isFirstMount = useRef(true);

  const fetchFinance = useCallback(async () => {
    setIsLoading(true);
    try {
      const [nextOverview, nextInvoices] = await Promise.all([
        api.fees.getFinanceOverview(tenant.id),
        api.fees.listFeeInvoices(tenant.id, {
          search: debouncedSearch,
          status: statusFilter,
        }),
      ]);
      setOverview(nextOverview);
      setInvoices(nextInvoices);
    } finally {
      setIsLoading(false);
    }
  }, [tenant.id, debouncedSearch, statusFilter]);

  useEffect(() => {
    if (isFirstMount.current) {
      isFirstMount.current = false;
      return;
    }
    void fetchFinance();
  }, [fetchFinance]);

  const openInvoiceDrawer = (inv: FeeInvoice) => {
    setActiveInvoice(inv);
    setPaymentAmount(inv.balance > 0 ? String(inv.balance) : "0");
  };

  const handleRecordPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeInvoice) return;
    const numeric = Number(paymentAmount);
    if (!numeric || numeric <= 0) return;

    setIsRecordingPayment(true);
    try {
      const updated = await api.fees.recordFeePayment(
        tenant.id,
        activeInvoice.id,
        numeric
      );
      if (updated) {
        setActiveInvoice(updated);
        setPaymentAmount(updated.balance > 0 ? String(updated.balance) : "0");
      }
      await fetchFinance();
    } finally {
      setIsRecordingPayment(false);
    }
  };

  const handleCreateInvoice = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newStudentName.trim()) return;
    setIsCreatingInvoice(true);
    try {
      await api.fees.createFeeInvoice(tenant.id, {
        studentId: `stu_${Date.now()}`,
        studentName: newStudentName.trim(),
        gradeLevel: newGrade,
        category: newCategory,
        amountDue: Math.max(10, Number(newAmount) || 500),
        dueDate: newDueDate,
      });
      setNewStudentName("");
      setCreateOpen(false);
      await fetchFinance();
    } finally {
      setIsCreatingInvoice(false);
    }
  };

  const handleExportReport = () => {
    const headers = [
      "Invoice #",
      "Student",
      "Grade",
      "Category",
      "Due Date",
      "Amount Due",
      "Paid",
      "Balance",
      "Status",
    ];
    const rows = invoices.map((i) => [
      i.invoiceNumber,
      i.studentName,
      i.gradeLevel,
      i.category,
      i.dueDate,
      i.amountDue,
      i.amountPaid,
      i.balance,
      i.status,
    ]);
    const csv = [headers, ...rows]
      .map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(","))
      .join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${tenant.slug}-financial-ledger.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const maxTrendVal = Math.max(
    1,
    ...overview.monthlyTrend.map((m) => Math.max(m.revenue, m.expenses))
  );
  const collectionDashOffset =
    DONUT_CIRCUMFERENCE - (overview.collectionRate / 100) * DONUT_CIRCUMFERENCE;

  return (
    <PageTransition className="space-y-8 max-w-[1440px] mx-auto">
      {/* Header */}
      <FadeIn>
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-5">
          <div>
            <h1 className="text-3xl sm:text-4xl font-extrabold text-primary tracking-tight">
              Financial Overview
            </h1>
            <p className="text-on-surface-variant font-medium mt-1">
              Academic Year {tenant.academicYear} • {tenant.name} (
              {overview.currency})
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={handleExportReport}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-pill bg-surface-container-lowest hover:bg-surface-container-low text-primary font-bold text-sm shadow-ambient transition-colors"
            >
              <Download className="w-4 h-4" />
              <span>Export Ledger</span>
            </button>
            <button
              type="button"
              onClick={() => setCreateOpen(true)}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-pill bg-primary hover:bg-primary-hover text-on-primary font-bold text-sm shadow-lg shadow-primary/20 active:scale-95 transition-all"
            >
              <Plus className="w-4 h-4" />
              <span>Create Invoice</span>
            </button>
          </div>
        </div>
      </FadeIn>

      {/* 4-Column Summary Bento Grid (Matches Stitch #17) */}
      <StaggerList className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-6">
        <StaggerItem>
          <div className="bg-surface-container-lowest p-6 rounded-3xl shadow-ambient flex flex-col justify-between h-full">
            <div className="flex items-start justify-between mb-4">
              <div className="p-3 bg-primary-fixed rounded-2xl text-primary">
                <CreditCard className="w-5 h-5" />
              </div>
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-pill bg-success-container text-on-success-container text-[10px] font-extrabold">
                <TrendingUp className="w-3 h-3" />
                {overview.revenueDeltaLabel}
              </span>
            </div>
            <div>
              <p className="text-[11px] font-extrabold uppercase tracking-wider text-on-surface-variant">
                Total Revenue
              </p>
              <p className="text-2xl sm:text-3xl font-black text-primary mt-1">
                {formatCurrency(overview.totalRevenue, overview.currency)}
              </p>
              <p className="text-[11px] text-on-surface-variant mt-1.5">
                vs. prior term baseline
              </p>
            </div>
          </div>
        </StaggerItem>

        <StaggerItem>
          <div className="bg-surface-container-lowest p-6 rounded-3xl shadow-ambient flex flex-col justify-between h-full">
            <div className="flex items-start justify-between mb-4">
              <div className="p-3 bg-secondary-fixed rounded-2xl text-secondary">
                <ShoppingCart className="w-5 h-5" />
              </div>
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-pill bg-error-container text-on-error-container text-[10px] font-extrabold">
                <TrendingDown className="w-3 h-3" />
                {overview.expensesDeltaLabel}
              </span>
            </div>
            <div>
              <p className="text-[11px] font-extrabold uppercase tracking-wider text-on-surface-variant">
                Total Expenses
              </p>
              <p className="text-2xl sm:text-3xl font-black text-on-surface mt-1">
                {formatCurrency(overview.totalExpenses, overview.currency)}
              </p>
              <p className="text-[11px] text-on-surface-variant mt-1.5">
                Mainly operational & faculty payroll
              </p>
            </div>
          </div>
        </StaggerItem>

        <StaggerItem>
          <div className="bg-surface-container-lowest p-6 rounded-3xl shadow-ambient border-b-4 border-secondary-container flex flex-col justify-between h-full">
            <div className="flex items-start justify-between mb-4">
              <div className="p-3 bg-tertiary-fixed rounded-2xl text-on-tertiary-fixed">
                <Wallet className="w-5 h-5" />
              </div>
            </div>
            <div>
              <p className="text-[11px] font-extrabold uppercase tracking-wider text-on-surface-variant">
                Outstanding Fees
              </p>
              <p className="text-2xl sm:text-3xl font-black text-secondary mt-1">
                {formatCurrency(overview.outstandingFees, overview.currency)}
              </p>
              <p className="text-[11px] text-on-surface-variant mt-1.5">
                {overview.pendingStudentsCount} open student invoice
                {overview.pendingStudentsCount === 1 ? "" : "s"}
              </p>
            </div>
          </div>
        </StaggerItem>

        <StaggerItem>
          <div className="bg-primary-gradient text-on-primary p-6 rounded-3xl shadow-floating flex flex-col justify-between h-full">
            <div className="w-11 h-11 rounded-2xl bg-white/15 flex items-center justify-center mb-4">
              <TrendingUp className="w-5 h-5" />
            </div>
            <div>
              <p className="text-[11px] font-extrabold uppercase tracking-wider text-primary-fixed">
                Net Profit
              </p>
              <p className="text-2xl sm:text-3xl font-black mt-1">
                {formatCurrency(overview.netProfit, overview.currency)}
              </p>
              <div className="w-full h-1.5 rounded-full bg-white/15 mt-3 overflow-hidden">
                <div
                  style={{ width: `${overview.annualTargetPct}%` }}
                  className="h-full rounded-full bg-secondary-container"
                />
              </div>
              <p className="text-[11px] text-primary-fixed mt-1.5">
                {overview.annualTargetPct}% of annual target reached
              </p>
            </div>
          </div>
        </StaggerItem>
      </StaggerList>

      {/* Row 1 Bento: Revenue vs Expenses (8 cols) + Fee Collection Donut (4 cols) */}
      <div className="grid grid-cols-12 gap-6 sm:gap-8">
        <section className="col-span-12 lg:col-span-8 bg-surface-container-lowest rounded-3xl p-6 sm:p-8 shadow-ambient space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <h2 className="text-xl font-extrabold text-on-surface tracking-tight">
                Revenue vs. Expenses Trend
              </h2>
              <p className="text-sm text-on-surface-variant mt-0.5">
                Comparative analysis for the past 6 months
              </p>
            </div>
            <div className="flex items-center gap-4 text-xs font-bold">
              <span className="inline-flex items-center gap-1.5 text-on-surface">
                <span className="w-2.5 h-2.5 rounded-full bg-primary" />
                Revenue
              </span>
              <span className="inline-flex items-center gap-1.5 text-on-surface-variant">
                <span className="w-2.5 h-2.5 rounded-full bg-primary-fixed-dim" />
                Expenses
              </span>
            </div>
          </div>

          <div className="h-60 flex items-end justify-between gap-4 sm:gap-6 pt-6 pb-2">
            {overview.monthlyTrend.map((pt, idx) => {
              const revPct = Math.round((pt.revenue / maxTrendVal) * 100);
              const expPct = Math.round((pt.expenses / maxTrendVal) * 100);
              const isHovered = hoveredMonth === idx;

              return (
                <div
                  key={pt.month}
                  onMouseEnter={() => setHoveredMonth(idx)}
                  onMouseLeave={() => setHoveredMonth(null)}
                  className="relative flex-1 h-full flex flex-col items-center justify-end gap-2 cursor-pointer"
                >
                  <div
                    className={cn(
                      "pointer-events-none absolute -top-2 z-10 px-2.5 py-1 rounded-lg bg-inverse-surface text-inverse-on-surface text-[11px] font-bold shadow-md whitespace-nowrap transition-all",
                      isHovered
                        ? "opacity-100 -translate-y-1"
                        : "opacity-0 translate-y-1"
                    )}
                  >
                    {pt.month}: {formatCurrency(pt.revenue, overview.currency)}{" "}
                    / {formatCurrency(pt.expenses, overview.currency)}
                  </div>

                  <div className="w-full flex-1 flex items-end justify-center gap-1.5 sm:gap-2">
                    <motion.div
                      initial={{ height: 0 }}
                      animate={{ height: `${expPct}%` }}
                      transition={{
                        duration: 0.45,
                        delay: idx * 0.04,
                        ease: CURATOR_EASE,
                      }}
                      className="w-4 sm:w-6 rounded-t-xl bg-primary-fixed-dim/70"
                    />
                    <motion.div
                      initial={{ height: 0 }}
                      animate={{ height: `${revPct}%` }}
                      transition={{
                        duration: 0.5,
                        delay: idx * 0.04 + 0.05,
                        ease: CURATOR_EASE,
                      }}
                      className={cn(
                        "w-4 sm:w-6 rounded-t-xl transition-colors",
                        isHovered ? "bg-primary-hover" : "bg-primary"
                      )}
                    />
                  </div>

                  <span className="text-[11px] font-bold uppercase text-on-surface-variant">
                    {pt.month}
                  </span>
                </div>
              );
            })}
          </div>
        </section>

        {/* Fee Collection Donut Card (Matches Stitch #17 vibrant orange ring) */}
        <section className="col-span-12 lg:col-span-4 bg-surface-container-lowest rounded-3xl p-6 sm:p-8 shadow-ambient flex flex-col justify-between gap-6">
          <div>
            <h2 className="text-xl font-extrabold text-on-surface tracking-tight">
              Fee Collection
            </h2>
            <p className="text-sm text-on-surface-variant mt-0.5">
              Current Term Status
            </p>
          </div>

          <div className="relative flex items-center justify-center py-2">
            <svg className="w-44 h-44 -rotate-90" viewBox="0 0 164 164">
              <circle
                cx="82"
                cy="82"
                r={DONUT_RADIUS}
                fill="transparent"
                stroke="rgb(var(--color-surface-container-rgb))"
                strokeWidth="15"
              />
              <motion.circle
                cx="82"
                cy="82"
                r={DONUT_RADIUS}
                fill="transparent"
                stroke="rgb(var(--color-secondary-container-rgb))"
                strokeWidth="15"
                strokeLinecap="round"
                strokeDasharray={DONUT_CIRCUMFERENCE}
                initial={{ strokeDashoffset: DONUT_CIRCUMFERENCE }}
                animate={{ strokeDashoffset: collectionDashOffset }}
                transition={{ duration: 0.7, ease: CURATOR_EASE }}
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-3xl font-extrabold text-on-surface">
                {overview.collectionRate}%
              </span>
              <span className="text-[10px] font-bold uppercase tracking-widest text-on-surface-variant">
                Collected
              </span>
            </div>
          </div>

          <div className="space-y-2.5 text-sm">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-2 font-semibold text-on-surface-variant">
                <span className="w-2.5 h-2.5 rounded-full bg-secondary-container" />
                Received
              </span>
              <span className="font-extrabold text-on-surface">
                {formatCurrency(overview.receivedAmount, overview.currency)}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-2 font-semibold text-on-surface-variant">
                <span className="w-2.5 h-2.5 rounded-full bg-surface-container-highest" />
                Pending
              </span>
              <span className="font-extrabold text-on-surface">
                {formatCurrency(overview.pendingAmount, overview.currency)}
              </span>
            </div>
          </div>
        </section>
      </div>

      {/* Row 2 Bento: Invoices & Fee Ledger (8 cols) + Quick Actions & Alert Rail (4 cols) */}
      <div className="grid grid-cols-12 gap-6 sm:gap-8 items-start">
        <section className="col-span-12 lg:col-span-8 bg-surface-container-lowest rounded-3xl shadow-ambient overflow-hidden">
          <div className="p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <h2 className="text-xl font-extrabold text-on-surface tracking-tight">
                Fee Invoices & Transactions
              </h2>

              <SearchInput
                value={searchInput}
                onChange={setSearchInput}
                onDebouncedChange={setDebouncedSearch}
                delay={300}
                isLoading={isLoading}
                variant="pill"
                placeholder="Search invoice #, student, or category..."
                className="sm:max-w-xs h-10"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {INVOICE_STATUS_FILTERS.map((f) => (
                <button
                  key={f.value}
                  type="button"
                  onClick={() => setStatusFilter(f.value)}
                  className={cn(
                    "px-3.5 py-1.5 rounded-pill text-xs font-bold transition-colors",
                    statusFilter === f.value
                      ? "bg-primary text-on-primary shadow-sm"
                      : "bg-surface-container-low text-on-surface-variant hover:bg-surface-container"
                  )}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-surface-container-low">
                  <th className="py-3.5 px-6 text-[10px] font-extrabold uppercase tracking-widest text-on-surface-variant">
                    Invoice & Due Date
                  </th>
                  <th className="py-3.5 px-4 text-[10px] font-extrabold uppercase tracking-widest text-on-surface-variant">
                    Student & Category
                  </th>
                  <th className="py-3.5 px-4 text-right text-[10px] font-extrabold uppercase tracking-widest text-on-surface-variant">
                    Amount / Balance
                  </th>
                  <th className="py-3.5 px-4 text-center text-[10px] font-extrabold uppercase tracking-widest text-on-surface-variant">
                    Status
                  </th>
                  <th className="py-3.5 px-6 text-right text-[10px] font-extrabold uppercase tracking-widest text-on-surface-variant">
                    Action
                  </th>
                </tr>
              </thead>
              <tbody
                className={cn(
                  "divide-y divide-surface-container-low",
                  isLoading && "opacity-60"
                )}
              >
                {invoices.length === 0 ? (
                  <tr>
                    <td
                      colSpan={5}
                      className="py-12 px-6 text-center text-sm text-on-surface-variant"
                    >
                      No fee invoices match your current filter.
                    </td>
                  </tr>
                ) : (
                  invoices.map((inv) => {
                    const badge = INVOICE_BADGE[inv.status];
                    return (
                      <tr
                        key={inv.id}
                        onClick={() => openInvoiceDrawer(inv)}
                        className="group hover:bg-surface-container-low/55 transition-colors cursor-pointer"
                      >
                        <td className="py-4 px-6">
                          <p className="text-xs font-extrabold font-mono text-on-surface">
                            {inv.invoiceNumber}
                          </p>
                          <p className="text-[11px] text-on-surface-variant mt-0.5">
                            Due {formatShortDate(inv.dueDate)}
                          </p>
                        </td>

                        <td className="py-4 px-4">
                          <p className="text-sm font-bold text-on-surface group-hover:text-primary transition-colors">
                            {inv.studentName}
                          </p>
                          <p className="text-xs text-on-surface-variant">
                            {inv.category} • {inv.gradeLevel}
                          </p>
                        </td>

                        <td className="py-4 px-4 text-right whitespace-nowrap">
                          <p className="text-sm font-extrabold text-on-surface">
                            {formatCurrency(inv.amountDue, inv.currency)}
                          </p>
                          {inv.balance > 0 ? (
                            <p className="text-[11px] font-bold text-error">
                              Bal: {formatCurrency(inv.balance, inv.currency)}
                            </p>
                          ) : (
                            <p className="text-[11px] font-bold text-on-success-container">
                              Settled
                            </p>
                          )}
                        </td>

                        <td className="py-4 px-4 text-center">
                          <span
                            className={cn(
                              "inline-flex px-3 py-1 rounded-pill text-[10px] font-extrabold uppercase tracking-wider",
                              badge.cls
                            )}
                          >
                            {badge.label}
                          </span>
                        </td>

                        <td className="py-4 px-6 text-right">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              openInvoiceDrawer(inv);
                            }}
                            className="px-3.5 py-1.5 rounded-pill bg-surface-container-low group-hover:bg-primary group-hover:text-on-primary text-xs font-bold text-on-surface-variant transition-colors"
                          >
                            {inv.balance > 0 ? "Record Pay" : "Details"}
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </section>

        {/* Right Quick Actions & Unpaid Alert Rail (4 cols, matching Stitch #17) */}
        <aside className="col-span-12 lg:col-span-4 space-y-5">
          <div className="space-y-3">
            <h2 className="text-lg font-extrabold text-on-surface px-1">
              Quick Actions
            </h2>

            <button
              type="button"
              onClick={handleExportReport}
              className="w-full py-3.5 px-5 rounded-pill bg-primary hover:bg-primary-hover text-on-primary font-bold text-sm shadow-md flex items-center justify-center gap-2 transition-all active:scale-95"
            >
              <FileBarChart2 className="w-4 h-4" />
              <span>Generate Financial Report</span>
            </button>

            <button
              type="button"
              onClick={() => setCreateOpen(true)}
              className="w-full py-3.5 px-5 rounded-pill bg-surface-container-lowest hover:bg-surface-container-low text-on-surface font-bold text-sm shadow-ambient flex items-center justify-center gap-2 transition-colors"
            >
              <Plus className="w-4 h-4 text-primary" />
              <span>Create New Invoice</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setRemindersSent(false);
                setRemindersOpen(true);
              }}
              className="w-full py-3.5 px-5 rounded-pill bg-surface-container-lowest hover:bg-surface-container-low text-on-surface font-bold text-sm shadow-ambient flex items-center justify-center gap-2 transition-colors"
            >
              <Bell className="w-4 h-4 text-secondary" />
              <span>Send Fee Reminders</span>
            </button>
          </div>

          {/* Unpaid Invoices Alert Card (Matches Stitch #17 warm amber alert) */}
          <div className="p-6 rounded-3xl bg-tertiary-fixed/65 space-y-3">
            <div className="flex items-center gap-2 text-on-tertiary-fixed">
              <AlertTriangle className="w-5 h-5 shrink-0" />
              <h3 className="text-xs font-extrabold uppercase tracking-wider">
                Alert: Unpaid Invoices
              </h3>
            </div>
            <p className="text-xs text-on-tertiary-fixed-variant leading-relaxed">
              There are currently <strong>{overview.overdueCount}</strong>{" "}
              overdue student invoices requiring follow-up from the bursar&apos;s
              office.
            </p>
            <button
              type="button"
              onClick={() => setStatusFilter("OVERDUE")}
              className="text-xs font-extrabold uppercase tracking-wider text-on-tertiary-fixed underline"
            >
              Review Overdue Invoices
            </button>
          </div>
        </aside>
      </div>

      {/* Invoice Details & Record Payment SlideOver */}
      <SlideOver
        open={Boolean(activeInvoice)}
        onClose={() => setActiveInvoice(null)}
        title={activeInvoice?.invoiceNumber}
        description={
          activeInvoice
            ? `${activeInvoice.studentName} • ${activeInvoice.category} (${activeInvoice.term})`
            : undefined
        }
      >
        {activeInvoice && (
          <div className="space-y-6">
            <div className="grid grid-cols-3 gap-3">
              <div className="p-3.5 rounded-2xl bg-surface-container-low text-center">
                <p className="text-[10px] font-bold uppercase text-on-surface-variant">
                  Billed
                </p>
                <p className="text-base font-extrabold text-on-surface mt-1">
                  {formatCurrency(
                    activeInvoice.amountDue,
                    activeInvoice.currency
                  )}
                </p>
              </div>
              <div className="p-3.5 rounded-2xl bg-surface-container-low text-center">
                <p className="text-[10px] font-bold uppercase text-on-surface-variant">
                  Paid
                </p>
                <p className="text-base font-extrabold text-on-success-container mt-1">
                  {formatCurrency(
                    activeInvoice.amountPaid,
                    activeInvoice.currency
                  )}
                </p>
              </div>
              <div className="p-3.5 rounded-2xl bg-surface-container-low text-center">
                <p className="text-[10px] font-bold uppercase text-on-surface-variant">
                  Balance
                </p>
                <p className="text-base font-extrabold text-error mt-1">
                  {formatCurrency(
                    activeInvoice.balance,
                    activeInvoice.currency
                  )}
                </p>
              </div>
            </div>

            {activeInvoice.balance > 0 ? (
              <form
                onSubmit={handleRecordPayment}
                className="p-5 rounded-3xl bg-surface-container-low space-y-4"
              >
                <p className="text-xs font-extrabold uppercase tracking-wider text-primary">
                  Record Fee Payment
                </p>

                <div>
                  <label className="block text-xs font-bold text-on-surface-variant mb-1.5">
                    Payment Amount ({activeInvoice.currency}) *
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={activeInvoice.balance}
                    step="0.01"
                    required
                    value={paymentAmount}
                    onChange={(e) => setPaymentAmount(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-xl bg-surface-container-lowest text-base font-extrabold text-primary outline-none focus:ring-2 focus:ring-primary/25"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-on-surface-variant mb-1.5">
                    Payment Method
                  </label>
                  <select
                    value={paymentMethod}
                    onChange={(e) => setPaymentMethod(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-surface-container-lowest text-sm font-bold text-on-surface outline-none"
                  >
                    <option value="Bank Transfer">Bank Transfer</option>
                    <option value="Card Payment">Credit / Debit Card</option>
                    <option value="Mobile Money">Mobile Money</option>
                    <option value="Cash">Cash Receipt</option>
                  </select>
                </div>

                <button
                  type="submit"
                  disabled={isRecordingPayment}
                  className="w-full inline-flex items-center justify-center gap-2 py-3 rounded-pill bg-primary hover:bg-primary-hover text-on-primary text-sm font-bold shadow-md disabled:opacity-60"
                >
                  {isRecordingPayment && (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  )}
                  <span>Confirm Payment</span>
                </button>
              </form>
            ) : (
              <div className="p-6 rounded-3xl bg-success-container/65 text-center space-y-2">
                <CheckCircle2 className="w-10 h-10 mx-auto text-success" />
                <p className="text-sm font-extrabold text-on-success-container">
                  Invoice Paid in Full
                </p>
                {activeInvoice.paidAt && (
                  <p className="text-xs text-on-success-container/80">
                    Settled on {formatShortDate(activeInvoice.paidAt)}
                  </p>
                )}
              </div>
            )}
          </div>
        )}
      </SlideOver>

      {/* Create Invoice SlideOver */}
      <SlideOver
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Create Fee Invoice"
        description={`Issue a new billing statement in ${overview.currency}`}
      >
        <form onSubmit={handleCreateInvoice} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-on-surface-variant mb-1.5">
              Student Name *
            </label>
            <input
              required
              value={newStudentName}
              onChange={(e) => setNewStudentName(e.target.value)}
              placeholder="e.g., Julian Sterling"
              className="w-full px-3.5 py-2.5 rounded-xl bg-surface-container text-sm font-medium text-on-surface outline-none focus:ring-2 focus:ring-primary/25"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-on-surface-variant mb-1.5">
                Grade Level
              </label>
              <select
                value={newGrade}
                onChange={(e) => setNewGrade(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-surface-container text-sm font-bold text-on-surface outline-none"
              >
                <option value="Grade 10">Grade 10</option>
                <option value="Grade 11">Grade 11</option>
                <option value="Grade 12">Grade 12</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-on-surface-variant mb-1.5">
                Fee Category
              </label>
              <select
                value={newCategory}
                onChange={(e) =>
                  setNewCategory(e.target.value as FeeInvoice["category"])
                }
                className="w-full px-3.5 py-2.5 rounded-xl bg-surface-container text-sm font-bold text-on-surface outline-none"
              >
                <option value="Tuition">Tuition</option>
                <option value="Lab & STEM">Lab & STEM</option>
                <option value="Library">Library</option>
                <option value="Transport">Transport</option>
                <option value="Exam Fee">Exam Fee</option>
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-on-surface-variant mb-1.5">
                Amount ({overview.currency})
              </label>
              <input
                type="number"
                min={10}
                required
                value={newAmount}
                onChange={(e) => setNewAmount(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-surface-container text-sm font-bold text-on-surface outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-on-surface-variant mb-1.5">
                Due Date
              </label>
              <input
                type="date"
                required
                value={newDueDate}
                onChange={(e) => setNewDueDate(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-surface-container text-sm font-medium text-on-surface outline-none"
              />
            </div>
          </div>
          <div className="pt-3 flex justify-end gap-3">
            <button
              type="button"
              onClick={() => setCreateOpen(false)}
              className="px-4 py-2.5 rounded-pill bg-surface-container-high text-on-surface-variant text-sm font-bold"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isCreatingInvoice}
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-pill bg-primary hover:bg-primary-hover text-on-primary text-sm font-bold disabled:opacity-60"
            >
              {isCreatingInvoice && (
                <Loader2 className="w-4 h-4 animate-spin" />
              )}
              <span>Issue Invoice</span>
            </button>
          </div>
        </form>
      </SlideOver>

      {/* Send Fee Reminders SlideOver */}
      <SlideOver
        open={remindersOpen}
        onClose={() => setRemindersOpen(false)}
        title="Send Fee Payment Reminders"
        description={`Notify guardians with open balances in ${tenant.shortName}`}
      >
        {remindersSent ? (
          <div className="py-12 text-center space-y-3">
            <CheckCircle2 className="w-12 h-12 mx-auto text-success" />
            <p className="text-base font-bold text-on-surface">
              Payment Reminders Queued
            </p>
            <p className="text-xs text-on-surface-variant">
              Invoice notices dispatched to all guardians with pending balances.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            <p className="text-sm text-on-surface-variant">
              Send automated email & SMS reminders for{" "}
              <strong>{overview.pendingStudentsCount}</strong> open student
              invoices totaling{" "}
              <strong>
                {formatCurrency(overview.outstandingFees, overview.currency)}
              </strong>
              .
            </p>
            <button
              type="button"
              onClick={() => setRemindersSent(true)}
              className="w-full py-3 rounded-pill bg-primary hover:bg-primary-hover text-on-primary text-sm font-bold shadow-md"
            >
              Dispatch Reminders Now
            </button>
          </div>
        )}
      </SlideOver>
    </PageTransition>
  );
}
