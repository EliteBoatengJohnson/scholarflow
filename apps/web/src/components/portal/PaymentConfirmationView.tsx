"use client";

import { useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  CreditCard,
  Download,
  GraduationCap,
  LayoutDashboard,
  Receipt,
} from "lucide-react";
import { useTenant } from "@/contexts/TenantProvider";
import { usePortalWard } from "@/contexts/PortalWardProvider";
import { FadeIn, PageTransition } from "@/components/motion";
import { SNAPPY_SPRING } from "@/components/motion/presets";
import type { PortalPaymentReceipt } from "@/lib/api";

function formatCurrency(amount: number, currency: string): string {
  const symbol = currency === "GBP" ? "£" : currency === "GHS" ? "₵" : "$";
  return `${symbol}${amount.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function PaymentConfirmationView() {
  const { tenant, tenantHref } = useTenant();
  const { activeWard, lastPaymentReceipt, loading } = usePortalWard();
  const [toast, setToast] = useState<string | null>(null);

  if (loading) {
    return (
      <div className="max-w-3xl mx-auto h-[520px] rounded-card-lg bg-surface-container animate-pulse" />
    );
  }

  // Fallback to most recent paid transaction so direct navigation to `/portal/fees/confirmation` always renders a rich receipt
  const latestPaidTx = activeWard?.feeTransactions.find(
    (tx) => tx.status === "PAID"
  );

  const receipt: PortalPaymentReceipt = lastPaymentReceipt ?? {
    transactionId: latestPaidTx?.referenceId ?? "SF-PAY-90124",
    dateTimeLabel: latestPaidTx?.dateLabel
      ? `${latestPaidTx.dateLabel} | 02:45 PM`
      : "May 15, 2026 | 02:45 PM",
    paymentMethod: latestPaidTx?.paymentMethod ?? "Visa ending in 4242",
    amountPaid: latestPaidTx?.amount ?? 1240,
    currency: latestPaidTx?.currency ?? activeWard?.fees.currency ?? "USD",
    wardName: activeWard?.fullName ?? "Elena Rodriguez",
    breakdown: latestPaidTx?.breakdown ?? [
      {
        label: latestPaidTx?.title ?? "Term Tuition & Fees",
        amount: latestPaidTx?.amount ?? 1240,
      },
    ],
  };

  const handleDownloadReceipt = () => {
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
    setToast(`Receipt ${receipt.transactionId} downloaded.`);
    setTimeout(() => setToast(null), 3000);
  };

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

      <div className="max-w-3xl mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <Link
            href={tenantHref("portal/fees")}
            className="inline-flex items-center gap-2 text-xs font-bold text-primary hover:underline"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Fee Payment History</span>
          </Link>

          <span className="text-xs font-extrabold text-primary">
            Payment Confirmed • {tenant.shortName}
          </span>
        </div>

        <FadeIn>
          <div className="bg-surface-container-lowest rounded-card-lg shadow-floating p-8 sm:p-10 space-y-8">
            {/* Celebratory Checkmark & Title (#29) */}
            <div className="text-center space-y-3">
              <motion.div
                initial={{ scale: 0.6, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={SNAPPY_SPRING}
                className="w-20 h-20 rounded-full bg-primary-gradient text-on-primary flex items-center justify-center mx-auto shadow-floating"
              >
                <Check className="w-10 h-10 stroke-[2.8]" />
              </motion.div>
              <h1 className="text-3xl sm:text-4xl font-extrabold text-primary tracking-tight">
                Payment Successful!
              </h1>
              <p className="text-sm text-on-surface-variant max-w-md mx-auto">
                Your transaction has been processed successfully and posted to{" "}
                <strong className="text-on-surface">{receipt.wardName}</strong>
                &apos;s tuition ledger.
              </p>
            </div>

            {/* 2-Column Receipt Details Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 p-6 rounded-card bg-surface-container-low/80">
              <div className="space-y-4">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-widest text-on-surface-variant">
                    Transaction ID
                  </p>
                  <p className="text-lg font-extrabold text-primary mt-0.5">
                    {receipt.transactionId}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-widest text-on-surface-variant">
                    Date &amp; Time
                  </p>
                  <p className="text-sm font-bold text-on-surface mt-0.5">
                    {receipt.dateTimeLabel}
                  </p>
                </div>
              </div>

              <div className="space-y-4">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-widest text-on-surface-variant">
                    Payment Method
                  </p>
                  <p className="text-sm font-bold text-on-surface mt-0.5 flex items-center gap-2">
                    <CreditCard className="w-4 h-4 text-secondary" />
                    {receipt.paymentMethod}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-widest text-on-surface-variant">
                    Amount Paid
                  </p>
                  <p className="text-3xl font-black text-secondary mt-0.5">
                    {formatCurrency(receipt.amountPaid, receipt.currency)}
                  </p>
                </div>
              </div>
            </div>

            {/* Itemized Breakdown Card (#29) */}
            <div className="bg-surface-container rounded-2xl p-5 border-l-4 border-secondary space-y-3">
              <div className="flex items-center justify-between">
                <p className="text-[11px] font-extrabold uppercase tracking-widest text-on-surface-variant">
                  Breakdown
                </p>
                <GraduationCap className="w-5 h-5 text-secondary-container" />
              </div>
              <div className="space-y-2 text-sm">
                {receipt.breakdown.map((item) => (
                  <div
                    key={item.label}
                    className="flex justify-between items-center"
                  >
                    <span className="font-semibold text-on-surface">
                      {item.label}
                    </span>
                    <span className="font-bold text-on-surface">
                      {formatCurrency(item.amount, receipt.currency)}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Action Buttons (#29) */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 pt-2">
              <button
                type="button"
                onClick={handleDownloadReceipt}
                className="w-full py-3.5 rounded-full border-2 border-primary text-primary hover:bg-primary-fixed/40 font-bold text-sm flex items-center justify-center gap-2 transition-colors"
              >
                <Download className="w-4 h-4" />
                <span>Download Receipt</span>
              </button>

              <Link
                href={tenantHref("portal/fees")}
                className="w-full py-3.5 rounded-full bg-surface-container hover:bg-surface-container-high text-on-surface font-bold text-sm flex items-center justify-center gap-2 transition-colors"
              >
                <Receipt className="w-4 h-4 text-primary" />
                <span>Fee History</span>
              </Link>

              <Link
                href={tenantHref("portal")}
                className="w-full py-3.5 rounded-full bg-primary-gradient text-on-primary font-bold text-sm shadow-floating flex items-center justify-center gap-2 hover:opacity-95 transition-opacity"
              >
                <LayoutDashboard className="w-4 h-4" />
                <span>Back to Dashboard</span>
              </Link>
            </div>
          </div>
        </FadeIn>
      </div>
    </PageTransition>
  );
}
