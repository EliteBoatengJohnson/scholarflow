"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  Building2,
  CalendarClock,
  CheckCircle2,
  CreditCard,
  HelpCircle,
  Receipt,
  Smartphone,
  Wallet,
} from "lucide-react";
import { useTenant } from "@/contexts/TenantProvider";
import { usePortalWard } from "@/contexts/PortalWardProvider";
import { SearchInput } from "@/components/ui/SearchInput";
import { FadeIn, PageTransition, SlideOver } from "@/components/motion";
import { STANDARD_TRANSITION } from "@/components/motion/presets";
import type {
  PortalFeeTransaction,
  PortalPaymentReceipt,
  PortalTransactionStatus,
} from "@/lib/api";
import { cn } from "@/lib/utils";

function formatCurrency(amount: number, currency: string): string {
  const symbol = currency === "GBP" ? "£" : currency === "GHS" ? "₵" : "$";
  return `${symbol}${amount.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

const PAYMENT_METHODS = [
  {
    id: "card",
    label: "Visa ending in 4242",
    sub: "Instant confirmation • Saved family card",
    icon: CreditCard,
  },
  {
    id: "bank",
    label: "ACH Bank Transfer •••• 1904",
    sub: "Zero processing fee • Direct debit",
    icon: Building2,
  },
  {
    id: "mobile",
    label: "Mobile Money Wallet",
    sub: "Instant mobile authorization",
    icon: Smartphone,
  },
] as const;

export function PortalFeesView() {
  const router = useRouter();
  const { tenant, tenantHref } = useTenant();
  const { wards, activeWard, setActiveWardId, loading, payWardFees } =
    usePortalWard();

  const [statusFilter, setStatusFilter] = useState<
    "ALL" | PortalTransactionStatus
  >("ALL");
  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");

  const [payMode, setPayMode] = useState<"full" | "partial">("full");
  const [customAmount, setCustomAmount] = useState("500");
  const [paymentMethod, setPaymentMethod] = useState<string>(
    PAYMENT_METHODS[0].label
  );
  const [processing, setProcessing] = useState(false);

  const [accountsHelpOpen, setAccountsHelpOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 3000);
  };

  const filteredTransactions = useMemo(() => {
    if (!activeWard) return [];
    const q = debouncedSearch.trim().toLowerCase();
    return activeWard.feeTransactions.filter((tx) => {
      if (statusFilter !== "ALL" && tx.status !== statusFilter) return false;
      if (!q) return true;
      return (
        tx.title.toLowerCase().includes(q) ||
        tx.referenceId.toLowerCase().includes(q) ||
        tx.category.toLowerCase().includes(q)
      );
    });
  }, [activeWard, statusFilter, debouncedSearch]);

  const handleCompletePayment = async (
    overrideAmount?: number,
    transactionIdToSettle?: string
  ) => {
    if (!activeWard) return;
    const targetAmount =
      overrideAmount ??
      (payMode === "full"
        ? activeWard.fees.totalPending
        : Math.min(
            activeWard.fees.totalPending,
            Math.max(1, Number(customAmount) || 0)
          ));

    if (targetAmount <= 0) return;
    setProcessing(true);
    try {
      const receipt = await payWardFees(
        targetAmount,
        paymentMethod,
        transactionIdToSettle
      );
      if (receipt) {
        router.push(tenantHref("portal/fees/confirmation"));
      }
    } finally {
      setProcessing(false);
    }
  };

  const handleDownloadReceipt = (receipt: PortalPaymentReceipt) => {
    const lines = [
      `${tenant.name} — OFFICIAL PAYMENT RECEIPT`,
      `Transaction ID: ${receipt.transactionId}`,
      `Date & Time: ${receipt.dateTimeLabel}`,
      `Student: ${receipt.wardName}`,
      `Payment Method: ${receipt.paymentMethod}`,
      `Amount Paid: ${formatCurrency(receipt.amountPaid, receipt.currency)}`,
      "",
      "Itemized Breakdown:",
      ...receipt.breakdown.map(
        (b) => `- ${b.label}: ${formatCurrency(b.amount, receipt.currency)}`
      ),
      "",
      "Status: CONFIRMED / PAID",
    ];
    const blob = new Blob([lines.join("\n")], {
      type: "text/plain;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${receipt.transactionId}.txt`;
    a.click();
    URL.revokeObjectURL(url);
    showToast(`Receipt ${receipt.transactionId} downloaded.`);
  };

  const handleDownloadTransactionReceipt = (tx: PortalFeeTransaction) => {
    if (!activeWard) return;
    handleDownloadReceipt({
      transactionId: tx.referenceId,
      dateTimeLabel: tx.dateLabel,
      paymentMethod: tx.paymentMethod ?? "Visa ending in 4242",
      amountPaid: tx.amount,
      currency: tx.currency,
      wardName: activeWard.fullName,
      breakdown: tx.breakdown ?? [{ label: tx.title, amount: tx.amount }],
    });
  };

  if (loading || !activeWard) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-5 h-48 rounded-card-lg bg-surface-container" />
          <div className="lg:col-span-3 h-48 rounded-card-lg bg-surface-container" />
          <div className="lg:col-span-4 h-48 rounded-card-lg bg-surface-container" />
        </div>
        <div className="h-96 rounded-card-lg bg-surface-container" />
      </div>
    );
  }

  // Donut Ring SVG math for Paid Yearly (#28)
  const radius = 38;
  const circumference = 2 * Math.PI * radius;
  const strokeOffset =
    circumference - (activeWard.fees.paidYearlyPercent / 100) * circumference;

  return (
    <PageTransition>
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            className="fixed top-20 right-6 z-50 flex items-center gap-2 px-4 py-3 rounded-full bg-inverse-surface text-inverse-on-surface text-xs font-bold shadow-floating"
          >
            <CheckCircle2 className="w-4 h-4 text-success shrink-0" />
            <span>{toast}</span>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="space-y-8">
        {/* Header + Child Selector */}
            <FadeIn>
              <header className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
                <div>
                  <h1 className="text-3xl lg:text-4xl font-extrabold text-primary tracking-tight">
                    Fees &amp; Payment History
                  </h1>
                  <p className="text-on-surface-variant text-sm mt-1.5">
                    Review term invoices, download official receipts, and settle
                    balances for {activeWard.fullName}.
                  </p>
                </div>

                {wards.length > 1 && (
                  <div className="inline-flex bg-surface-container rounded-full p-1.5 gap-1 self-start shadow-ambient">
                    {wards.map((ward) => {
                      const selected = ward.id === activeWard.id;
                      return (
                        <button
                          key={ward.id}
                          type="button"
                          onClick={() => setActiveWardId(ward.id)}
                          className={cn(
                            "px-4 py-2 rounded-full text-xs font-bold transition-all",
                            selected
                              ? "bg-surface-container-lowest text-primary shadow-sm"
                              : "text-on-surface-variant hover:text-primary"
                          )}
                        >
                          {ward.fullName}
                        </button>
                      );
                    })}
                  </div>
                )}
              </header>
            </FadeIn>

            {/* Top KPI Row (12-Col Bento: Balance Hero + Yearly Ring + Next Due) */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Outstanding Balance Indigo Hero (#28) */}
              <FadeIn delay={0.04} className="lg:col-span-5">
                <div className="h-full bg-primary-gradient text-on-primary p-7 rounded-card-lg shadow-floating relative overflow-hidden flex flex-col justify-between gap-5">
                  <div className="pointer-events-none absolute -right-10 -top-10 w-40 h-40 bg-secondary-container/25 rounded-full blur-2xl" />
                  <div className="relative z-10">
                    <span className="text-[11px] font-bold uppercase tracking-[0.2em] text-on-primary/80">
                      Outstanding Balance
                    </span>
                    <p className="text-4xl sm:text-5xl font-black tracking-tight mt-2">
                      {formatCurrency(
                        activeWard.fees.totalPending,
                        activeWard.fees.currency
                      )}
                    </p>
                    <p className="text-xs text-on-primary/80 mt-2">
                      {tenant.currentTerm} • {activeWard.fees.dueBadge}
                    </p>
                  </div>

                  <button
                    type="button"
                    disabled={processing || activeWard.fees.totalPending === 0}
                    onClick={() => handleCompletePayment(activeWard.fees.totalPending)}
                    className="relative z-10 w-full bg-secondary-container hover:bg-secondary-container/90 disabled:opacity-50 text-on-secondary py-3.5 rounded-full font-extrabold text-sm shadow-lg shadow-secondary-container/30 flex items-center justify-center gap-2 active:scale-[0.99] transition-all"
                  >
                    <Wallet className="w-4 h-4" />
                    <span>
                      {activeWard.fees.totalPending === 0
                        ? "Balance Paid in Full"
                        : processing
                        ? "Processing..."
                        : "Pay Full Balance Now"}
                    </span>
                  </button>
                </div>
              </FadeIn>

              {/* Paid Yearly Donut Ring (#28) */}
              <FadeIn delay={0.07} className="lg:col-span-3">
                <div className="h-full bg-surface-container-lowest p-6 rounded-card-lg shadow-ambient flex flex-col items-center justify-center text-center gap-3">
                  <div className="relative w-24 h-24">
                    <svg className="w-full h-full -rotate-90" viewBox="0 0 96 96">
                      <circle
                        cx="48"
                        cy="48"
                        r={radius}
                        fill="none"
                        stroke="rgb(var(--color-surface-container-highest-rgb))"
                        strokeWidth="8"
                      />
                      <motion.circle
                        cx="48"
                        cy="48"
                        r={radius}
                        fill="none"
                        stroke="rgb(var(--color-secondary-rgb))"
                        strokeWidth="8"
                        strokeLinecap="round"
                        strokeDasharray={circumference}
                        initial={{ strokeDashoffset: circumference }}
                        animate={{ strokeDashoffset: strokeOffset }}
                        transition={STANDARD_TRANSITION}
                      />
                    </svg>
                    <div className="absolute inset-0 flex items-center justify-center">
                      <span className="text-lg font-black text-on-surface">
                        {activeWard.fees.paidYearlyPercent}%
                      </span>
                    </div>
                  </div>
                  <div>
                    <p className="text-[11px] font-extrabold uppercase tracking-wider text-on-surface-variant">
                      Paid Yearly
                    </p>
                    <p className="text-xs text-outline mt-0.5">
                      Academic Year {tenant.academicYear}
                    </p>
                  </div>
                </div>
              </FadeIn>

              {/* Next Due + Accounts Support (#28) */}
              <FadeIn delay={0.1} className="lg:col-span-4">
                <div className="h-full flex flex-col justify-between gap-4">
                  <div className="flex-1 bg-surface-container-lowest p-6 rounded-card-lg shadow-ambient flex items-start justify-between gap-3">
                    <div>
                      <p className="text-[11px] font-bold uppercase tracking-wider text-on-surface-variant">
                        Next Due
                      </p>
                      <p className="text-2xl font-extrabold text-primary mt-1">
                        {activeWard.fees.nextDueDateLabel}
                      </p>
                      <p className="text-xs text-on-surface-variant mt-1">
                        {activeWard.fees.nextDueTitle}
                      </p>
                    </div>
                    <div className="w-11 h-11 rounded-2xl bg-primary-fixed text-primary flex items-center justify-center shrink-0">
                      <CalendarClock className="w-5 h-5" />
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => setAccountsHelpOpen(true)}
                    className="w-full text-left bg-surface-container-low hover:bg-surface-container p-4 rounded-card-lg transition-colors flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3">
                      <HelpCircle className="w-5 h-5 text-primary shrink-0" />
                      <div>
                        <p className="text-xs font-bold text-on-surface">
                          Questions about fees?
                        </p>
                        <p className="text-[11px] text-on-surface-variant">
                          Contact the accounts office
                        </p>
                      </div>
                    </div>
                    <span className="text-xs font-bold text-primary">
                      Help →
                    </span>
                  </button>
                </div>
              </FadeIn>
            </div>

            {/* Bottom 12-Col Split: Payment History Table (8) + Checkout Panel (4) */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Left 8 Cols: Fee Payment History Table */}
              <FadeIn delay={0.12} className="lg:col-span-8">
                <div className="bg-surface-container-lowest rounded-card-lg shadow-ambient p-6 space-y-5">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                      <h2 className="text-xl font-extrabold text-on-surface">
                        Fee Payment History
                      </h2>
                      <p className="text-xs text-on-surface-variant mt-0.5">
                        {filteredTransactions.length} transactions for{" "}
                        {activeWard.firstName}
                      </p>
                    </div>

                    <SearchInput
                      value={searchInput}
                      onChange={setSearchInput}
                      onDebouncedChange={setDebouncedSearch}
                      placeholder="Search invoices or ref ID..."
                      variant="pill"
                      className="w-full sm:w-64 h-10"
                    />
                  </div>

                  {/* Status Filter Pills */}
                  <div className="flex flex-wrap gap-2">
                    {(["ALL", "PAID", "PENDING", "OVERDUE"] as const).map(
                      (status) => (
                        <button
                          key={status}
                          type="button"
                          onClick={() => setStatusFilter(status)}
                          className={cn(
                            "px-3.5 py-1.5 rounded-full text-xs font-bold transition-colors",
                            statusFilter === status
                              ? "bg-primary text-on-primary"
                              : "bg-surface-container text-on-surface-variant hover:bg-surface-container-high"
                          )}
                        >
                          {status === "ALL"
                            ? "All Transactions"
                            : status.charAt(0) + status.slice(1).toLowerCase()}
                        </button>
                      )
                    )}
                  </div>

                  {/* Desktop Table */}
                  <div className="hidden md:block overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="bg-surface-container-low/80 text-[10px] font-extrabold uppercase tracking-wider text-on-surface-variant">
                          <th className="py-3 px-4 rounded-l-xl">Description</th>
                          <th className="py-3 px-4">Ref ID</th>
                          <th className="py-3 px-4">Date</th>
                          <th className="py-3 px-4">Amount</th>
                          <th className="py-3 px-4">Status</th>
                          <th className="py-3 px-4 rounded-r-xl text-right">
                            Action
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-surface-container">
                        {filteredTransactions.map((tx) => (
                          <tr
                            key={tx.id}
                            className="hover:bg-surface-container-low/50 transition-colors text-sm"
                          >
                            <td className="py-4 px-4">
                              <p className="font-bold text-on-surface">
                                {tx.title}
                              </p>
                              <p className="text-[11px] text-on-surface-variant">
                                {tx.category}
                              </p>
                            </td>
                            <td className="py-4 px-4 font-mono text-xs text-on-surface-variant">
                              {tx.referenceId}
                            </td>
                            <td className="py-4 px-4 text-xs text-on-surface-variant">
                              {tx.dateLabel}
                            </td>
                            <td className="py-4 px-4 font-extrabold text-on-surface">
                              {formatCurrency(tx.amount, tx.currency)}
                            </td>
                            <td className="py-4 px-4">
                              <span
                                className={cn(
                                  "px-2.5 py-1 rounded-full text-[10px] font-extrabold uppercase tracking-wider",
                                  tx.status === "PAID"
                                    ? "bg-primary-fixed text-on-primary-fixed"
                                    : tx.status === "OVERDUE"
                                    ? "bg-error-container text-on-error-container"
                                    : "bg-tertiary-container text-on-tertiary"
                                )}
                              >
                                {tx.status}
                              </span>
                            </td>
                            <td className="py-4 px-4 text-right">
                              {tx.status === "PAID" ? (
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleDownloadTransactionReceipt(tx)
                                  }
                                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-surface-container hover:bg-primary-fixed text-xs font-bold text-primary transition-colors"
                                >
                                  <Receipt className="w-3.5 h-3.5" />
                                  <span>Receipt</span>
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  disabled={processing}
                                  onClick={() =>
                                    handleCompletePayment(tx.amount, tx.id)
                                  }
                                  className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-full bg-secondary-container hover:bg-secondary-container/90 text-on-secondary text-xs font-bold transition-colors"
                                >
                                  Pay Item
                                </button>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {/* Mobile Stacked Cards */}
                  <div className="md:hidden space-y-3">
                    {filteredTransactions.map((tx) => (
                      <div
                        key={tx.id}
                        className="p-4 rounded-2xl bg-surface-container-low flex items-center justify-between gap-3"
                      >
                        <div className="min-w-0">
                          <p className="text-sm font-bold text-on-surface truncate">
                            {tx.title}
                          </p>
                          <p className="text-[11px] text-on-surface-variant">
                            {tx.dateLabel} • {tx.referenceId}
                          </p>
                        </div>
                        <div className="text-right shrink-0 space-y-1">
                          <p className="text-sm font-extrabold text-on-surface">
                            {formatCurrency(tx.amount, tx.currency)}
                          </p>
                          {tx.status === "PAID" ? (
                            <button
                              type="button"
                              onClick={() =>
                                handleDownloadTransactionReceipt(tx)
                              }
                              className="text-[10px] font-bold text-primary uppercase"
                            >
                              Receipt ↓
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() =>
                                handleCompletePayment(tx.amount, tx.id)
                              }
                              className="px-2.5 py-0.5 rounded-full bg-secondary-container text-on-secondary text-[10px] font-bold uppercase"
                            >
                              Pay Now
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </FadeIn>

              {/* Right 4 Cols: Checkout & Method Selector */}
              <FadeIn delay={0.14} className="lg:col-span-4">
                <div className="bg-surface-container rounded-card-lg p-6 ghost-border space-y-5">
                  <div>
                    <h2 className="text-lg font-extrabold text-on-surface">
                      Quick Checkout
                    </h2>
                    <p className="text-xs text-on-surface-variant mt-0.5">
                      Instant receipt generation upon settlement
                    </p>
                  </div>

                  {/* Itemized Breakdown */}
                  <div className="bg-surface-container-lowest p-4 rounded-2xl space-y-2.5 text-xs">
                    <div className="flex justify-between">
                      <span className="text-on-surface-variant">
                        Term Tuition
                      </span>
                      <span className="font-bold text-on-surface">
                        {formatCurrency(
                          activeWard.fees.termTuition,
                          activeWard.fees.currency
                        )}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-on-surface-variant">
                        Extracurriculars
                      </span>
                      <span className="font-bold text-on-surface">
                        {formatCurrency(
                          activeWard.fees.extracurriculars,
                          activeWard.fees.currency
                        )}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-on-surface-variant">
                        Bus Service
                      </span>
                      <span className="font-bold text-on-surface">
                        {formatCurrency(
                          activeWard.fees.busService,
                          activeWard.fees.currency
                        )}
                      </span>
                    </div>
                    <div className="h-px bg-outline-variant/20 my-1" />
                    <div className="flex justify-between text-sm font-extrabold">
                      <span className="text-on-surface">Remaining Due</span>
                      <span className="text-secondary">
                        {formatCurrency(
                          activeWard.fees.totalPending,
                          activeWard.fees.currency
                        )}
                      </span>
                    </div>
                  </div>

                  {/* Full vs Partial */}
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setPayMode("full")}
                      className={cn(
                        "py-2.5 rounded-xl text-xs font-bold transition-colors",
                        payMode === "full"
                          ? "bg-primary text-on-primary"
                          : "bg-surface-container-lowest text-on-surface-variant"
                      )}
                    >
                      Pay Full Balance
                    </button>
                    <button
                      type="button"
                      onClick={() => setPayMode("partial")}
                      className={cn(
                        "py-2.5 rounded-xl text-xs font-bold transition-colors",
                        payMode === "partial"
                          ? "bg-primary text-on-primary"
                          : "bg-surface-container-lowest text-on-surface-variant"
                      )}
                    >
                      Partial Payment
                    </button>
                  </div>

                  {payMode === "partial" && (
                    <div>
                      <label className="block text-[10px] font-bold uppercase tracking-wider text-on-surface-variant mb-1.5">
                        Custom Amount ({activeWard.fees.currency})
                      </label>
                      <input
                        type="number"
                        min={1}
                        max={activeWard.fees.totalPending}
                        value={customAmount}
                        onChange={(e) => setCustomAmount(e.target.value)}
                        className="w-full px-4 py-2.5 rounded-xl bg-surface-container-lowest text-sm font-bold text-on-surface focus:outline-none focus:ring-2 focus:ring-primary/25"
                      />
                    </div>
                  )}

                  {/* Payment Method Picker */}
                  <div className="space-y-2">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-on-surface-variant">
                      Payment Method
                    </p>
                    {PAYMENT_METHODS.map((m) => {
                      const Icon = m.icon;
                      const selected = paymentMethod === m.label;
                      return (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => setPaymentMethod(m.label)}
                          className={cn(
                            "w-full text-left p-3 rounded-2xl flex items-center gap-3 transition-all",
                            selected
                              ? "bg-surface-container-lowest ring-2 ring-primary/30 shadow-sm"
                              : "bg-surface-container-low/80 hover:bg-surface-container-lowest"
                          )}
                        >
                          <Icon
                            className={cn(
                              "w-4 h-4 shrink-0",
                              selected ? "text-primary" : "text-outline"
                            )}
                          />
                          <div className="min-w-0">
                            <p className="text-xs font-bold text-on-surface truncate">
                              {m.label}
                            </p>
                            <p className="text-[10px] text-on-surface-variant truncate">
                              {m.sub}
                            </p>
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  <button
                    type="button"
                    disabled={processing || activeWard.fees.totalPending === 0}
                    onClick={() => handleCompletePayment()}
                    className="w-full py-3.5 rounded-full bg-secondary hover:bg-secondary/90 disabled:opacity-50 text-on-secondary font-black text-sm shadow-lg shadow-secondary/20 transition-all active:scale-[0.98]"
                  >
                    {activeWard.fees.totalPending === 0
                      ? "All Invoices Settled"
                      : processing
                      ? "Processing Transaction..."
                      : "Complete Payment"}
                  </button>
                </div>
              </FadeIn>
            </div>
      </div>

      {/* Accounts Office Help SlideOver */}
      <SlideOver
        open={accountsHelpOpen}
        onClose={() => setAccountsHelpOpen(false)}
        title="Accounts & Bursar Office"
        description={`${tenant.name} Family Billing Support`}
      >
        <div className="space-y-4 text-sm">
          <div className="p-4 rounded-2xl bg-primary-fixed/40 space-y-1">
            <p className="font-bold text-on-primary-fixed">
              Installment Plans &amp; Financial Aid
            </p>
            <p className="text-xs text-on-surface-variant leading-relaxed">
              Our bursar office offers flexible monthly installment plans,
              sibling discounts, and itemized tax statements upon request.
            </p>
          </div>
          <div className="p-4 rounded-2xl bg-surface-container-low space-y-1.5 text-xs">
            <p className="font-bold text-on-surface">
              Email: {tenant.contactEmail}
            </p>
            <p className="text-on-surface-variant">
              Phone: {tenant.contactPhone}
            </p>
            <p className="text-on-surface-variant">
              Office Hours: Mon–Fri, 08:00 AM – 04:30 PM
            </p>
          </div>
        </div>
      </SlideOver>
    </PageTransition>
  );
}
