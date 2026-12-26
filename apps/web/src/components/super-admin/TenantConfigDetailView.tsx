"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import {
  AlertCircle,
  ArrowLeft,
  BookOpen,
  CalendarCheck,
  CheckCircle2,
  CreditCard,
  Globe,
  HardDrive,
  MessageSquare,
  Palette,
  RefreshCw,
  Save,
  ShieldCheck,
  Sliders,
  Terminal,
  UserCheck,
  Users,
} from "lucide-react";
import {
  api,
  type PlatformLogEntry,
  type PlatformLogSeverity,
  type SuperAdminTenantRecord,
  type TenantHealthStatus,
  type TenantModuleFlags,
} from "@/lib/api";
import { useImpersonation } from "@/contexts/ImpersonationProvider";
import { SearchInput } from "@/components/ui/SearchInput";
import { FadeIn, PageTransition, SlideOver } from "@/components/motion";
import { FAST_TRANSITION } from "@/components/motion/presets";
import { cn } from "@/lib/utils";

type ConfigTab = "flags" | "domain" | "quotas" | "logs";

const MODULE_ROWS: {
  key: keyof TenantModuleFlags;
  title: string;
  description: string;
  icon: typeof CreditCard;
}[] = [
  {
    key: "finance",
    title: "Finance",
    description:
      "Tuition invoicing, online fee collection, scholarship ledger, and automated payment reminders.",
    icon: CreditCard,
  },
  {
    key: "library",
    title: "Library",
    description:
      "Book inventory management, ISBN check-in/out scanning, overdue alerts, and digital reserves.",
    icon: BookOpen,
  },
  {
    key: "parentPortal",
    title: "Parent Portal",
    description:
      "Web and mobile parent access for report cards, attendance tracking, school news feed, and teacher messaging.",
    icon: Users,
  },
  {
    key: "sms",
    title: "SMS",
    description:
      "Carrier-grade SMS gateway for real-time absence notifications, bus delays, and campus emergency broadcasts.",
    icon: MessageSquare,
  },
  {
    key: "attendance",
    title: "Attendance",
    description:
      "Daily homeroom roll call, period-by-period tardy tracking, and automated truancy threshold alerts.",
    icon: CalendarCheck,
  },
];

const ACCENT_SWATCHES = [
  { label: "ScholarFlow Indigo", hex: "#3800b0" },
  { label: "Electric Iris", hex: "#4f17e3" },
  { label: "Curator Amber", hex: "#994700" },
  { label: "Institutional Ochre", hex: "#4c3400" },
];

export function TenantConfigDetailView({ tenantId }: { tenantId: string }) {
  const { startImpersonation } = useImpersonation();

  const [tenant, setTenant] = useState<SuperAdminTenantRecord | null>(null);
  const [logs, setLogs] = useState<PlatformLogEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<ConfigTab>("flags");

  // Local editable state
  const [flags, setFlags] = useState<TenantModuleFlags>({
    finance: true,
    library: true,
    parentPortal: true,
    sms: false,
    attendance: true,
  });
  const [nameInput, setNameInput] = useState("");
  const [domainInput, setDomainInput] = useState("");
  const [accentInput, setAccentInput] = useState("#3800b0");
  const [regionInput, setRegionInput] = useState("us-west-2");
  const [statusInput, setStatusInput] = useState<TenantHealthStatus>("ACTIVE");

  const [seatLimit, setSeatLimit] = useState(2500);
  const [storageLimitGb, setStorageLimitGb] = useState(500);
  const [smsLimit, setSmsLimit] = useState(25000);

  // Logs filter & inspector
  const [logSearchInput, setLogSearchInput] = useState("");
  const [debouncedLogSearch, setDebouncedLogSearch] = useState("");
  const [severityFilter, setSeverityFilter] = useState<
    "ALL" | PlatformLogSeverity
  >("ALL");
  const [selectedLog, setSelectedLog] = useState<PlatformLogEntry | null>(null);
  const [retryingLogId, setRetryingLogId] = useState<string | null>(null);

  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 3200);
  };

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.superAdmin.getTenantConfig(tenantId);
      if (res) {
        setTenant(res.tenant);
        setLogs(res.logs);
        setFlags(res.tenant.modules);
        setNameInput(res.tenant.name);
        setDomainInput(res.tenant.customDomain);
        setAccentInput(res.tenant.accentColor);
        setRegionInput(res.tenant.region);
        setStatusInput(res.tenant.status);
        setSeatLimit(res.tenant.quotas.studentSeatLimit);
        setStorageLimitGb(res.tenant.quotas.storageLimitGb);
        setSmsLimit(res.tenant.quotas.smsMonthlyLimit);
      }
    } finally {
      setLoading(false);
    }
  }, [tenantId]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const filteredLogs = useMemo(() => {
    const q = debouncedLogSearch.trim().toLowerCase();
    return logs.filter((l) => {
      if (severityFilter !== "ALL" && l.severity !== severityFilter)
        return false;
      if (!q) return true;
      return (
        l.traceId.toLowerCase().includes(q) ||
        l.jobId.toLowerCase().includes(q) ||
        l.service.toLowerCase().includes(q) ||
        l.message.toLowerCase().includes(q) ||
        String(l.statusCode).includes(q)
      );
    });
  }, [logs, debouncedLogSearch, severityFilter]);

  const handleSaveFlags = async () => {
    if (!tenant) return;
    setSaving(true);
    try {
      const updated = await api.superAdmin.updateTenantFlags(tenant.id, flags);
      if (updated) {
        setTenant(updated);
        showToast("Module feature flag overrides saved immediately.");
      }
    } finally {
      setSaving(false);
    }
  };

  const handleSaveDomain = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!tenant) return;
    setSaving(true);
    try {
      const updated = await api.superAdmin.updateTenantDomainAndBranding(
        tenant.id,
        {
          name: nameInput,
          customDomain: domainInput,
          accentColor: accentInput,
          region: regionInput,
          status: statusInput,
        }
      );
      if (updated) {
        setTenant(updated);
        showToast("Domain, region, and branding configuration updated.");
      }
    } finally {
      setSaving(false);
    }
  };

  const handleSaveQuotas = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!tenant) return;
    setSaving(true);
    try {
      const updated = await api.superAdmin.updateTenantQuotas(tenant.id, {
        studentSeatLimit: seatLimit,
        storageLimitGb,
        smsMonthlyLimit: smsLimit,
      });
      if (updated) {
        setTenant(updated);
        showToast("Storage, student seat, and SMS quotas updated.");
      }
    } finally {
      setSaving(false);
    }
  };

  const handleRetryJob = async (logId: string) => {
    setRetryingLogId(logId);
    try {
      const updated = await api.superAdmin.retryJob(logId);
      if (updated) {
        setLogs((prev) => prev.map((l) => (l.id === updated.id ? updated : l)));
        setSelectedLog((prev) => (prev?.id === updated.id ? updated : prev));
        showToast(`Job ${updated.jobId} retried and completed successfully.`);
      }
    } finally {
      setRetryingLogId(null);
    }
  };

  const handleIgnoreLog = async (logId: string) => {
    const updated = await api.superAdmin.ignoreLog(logId);
    if (updated) {
      setLogs((prev) => prev.map((l) => (l.id === updated.id ? updated : l)));
      setSelectedLog((prev) => (prev?.id === updated.id ? updated : prev));
      showToast(`Trace ${updated.traceId} marked as ignored.`);
    }
  };

  if (loading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-28 rounded-card-lg bg-surface-container" />
        <div className="h-96 rounded-card-lg bg-surface-container" />
      </div>
    );
  }

  if (!tenant) {
    return (
      <div className="bg-surface-container-lowest rounded-card-lg p-12 text-center shadow-ambient space-y-4">
        <h1 className="text-xl font-extrabold text-on-surface">
          Tenant Not Found
        </h1>
        <p className="text-sm text-on-surface-variant">
          No school workspace matched identifier <code>{tenantId}</code>.
        </p>
        <Link
          href="/super-admin"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-primary text-on-primary text-xs font-bold"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Overview</span>
        </Link>
      </div>
    );
  }

  const openErrorCount = logs.filter((l) => l.status === "OPEN").length;
  const activeFlagCount = Object.values(flags).filter(Boolean).length;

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

      <div className="space-y-6">
        {/* Breadcrumb */}
        <div className="flex items-center gap-2 text-xs text-on-surface-variant">
          <Link
            href="/super-admin"
            className="inline-flex items-center gap-1.5 font-bold text-primary hover:underline"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Schools</span>
          </Link>
          <span>/</span>
          <span className="font-mono font-semibold">{tenant.id}</span>
        </div>

        {/* Tenant Identity Hero Card (Stitch-inspired, refined with @DESIGN.md tonal surface) */}
        <FadeIn>
          <section className="bg-surface-container-lowest rounded-card-lg p-6 sm:p-7 shadow-ambient flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="flex items-start sm:items-center gap-4 min-w-0">
              <div
                className="w-14 h-14 rounded-2xl text-on-primary font-black text-lg flex items-center justify-center shadow-sm shrink-0"
                style={{ backgroundColor: tenant.accentColor }}
              >
                {tenant.logoInitials}
              </div>

              <div className="min-w-0 space-y-1.5">
                <div className="flex flex-wrap items-center gap-2.5">
                  <h1 className="text-2xl sm:text-3xl font-extrabold text-on-surface tracking-tight truncate">
                    {tenant.name}
                  </h1>
                  <span
                    className={cn(
                      "inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-extrabold",
                      tenant.status === "ACTIVE"
                        ? "bg-success-container text-success"
                        : tenant.status === "DEGRADED"
                        ? "bg-secondary-fixed text-on-secondary-fixed"
                        : tenant.status === "SUSPENDED"
                        ? "bg-error-container text-on-error-container"
                        : "bg-primary-fixed text-on-primary-fixed"
                    )}
                  >
                    <span className="w-1.5 h-1.5 rounded-full bg-current" />
                    {tenant.status === "ACTIVE"
                      ? "Active & Healthy"
                      : tenant.status}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-on-surface-variant">
                  <span className="px-2.5 py-0.5 rounded-full bg-tertiary-fixed text-on-tertiary-fixed font-bold">
                    {tenant.plan} Plan
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Globe className="w-3.5 h-3.5 text-outline" />
                    {tenant.customDomain}
                  </span>
                  <span className="font-mono">{tenant.region}</span>
                  <span className="inline-flex items-center gap-1">
                    <Users className="w-3.5 h-3.5 text-outline" />
                    {tenant.studentsCount.toLocaleString()} students
                  </span>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() =>
                startImpersonation({
                  tenantId: tenant.id,
                  tenantSlug: tenant.slug,
                  tenantName: tenant.name,
                })
              }
              className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full bg-primary-gradient hover:opacity-95 text-on-primary text-xs font-extrabold shadow-floating active:scale-95 transition-all shrink-0"
            >
              <UserCheck className="w-4 h-4" />
              <span>Impersonate School Admin</span>
            </button>
          </section>
        </FadeIn>

        {/* Horizontal Config Tabs */}
        <div className="flex flex-wrap items-center gap-2 border-b border-outline-variant/20 pb-3">
          {[
            { id: "flags" as const, label: "Feature Flags", icon: Sliders },
            {
              id: "domain" as const,
              label: "Custom Domain & Branding",
              icon: Palette,
            },
            {
              id: "quotas" as const,
              label: "Storage / User Quotas",
              icon: HardDrive,
            },
            {
              id: "logs" as const,
              label: "Live Error Logs",
              icon: Terminal,
              badge: openErrorCount,
            },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={cn(
                  "inline-flex items-center gap-2 px-4 py-2.5 rounded-full text-xs font-bold transition-all",
                  active
                    ? "bg-primary text-on-primary shadow-sm"
                    : "bg-surface-container-lowest text-on-surface-variant hover:bg-surface-container hover:text-primary"
                )}
              >
                <Icon className="w-4 h-4" />
                <span>{tab.label}</span>
                {tab.badge !== undefined && tab.badge > 0 && (
                  <span
                    className={cn(
                      "px-1.5 py-0.5 rounded-full text-[10px] font-extrabold",
                      active
                        ? "bg-white/20 text-on-primary"
                        : "bg-error-container text-on-error-container"
                    )}
                  >
                    {tab.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Tab Panels */}
        <AnimatePresence mode="wait">
          {activeTab === "flags" && (
            <motion.section
              key="flags"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={FAST_TRANSITION}
              className="bg-surface-container-lowest rounded-card-lg shadow-ambient overflow-hidden"
            >
              <div className="p-6 sm:p-7 flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-surface-container-low/50">
                <div>
                  <h2 className="text-lg font-extrabold text-on-surface">
                    Module Entitlements &amp; Feature Flags
                  </h2>
                  <p className="text-xs text-on-surface-variant mt-0.5">
                    Enable or disable core ScholarFlow modules for this tenant.
                    Changes take effect immediately.
                  </p>
                </div>
                <span className="text-xs font-extrabold text-primary px-3 py-1 rounded-full bg-primary-fixed/60 self-start sm:self-auto">
                  {activeFlagCount} of 5 modules active
                </span>
              </div>

              <div className="divide-y divide-surface-container">
                {MODULE_ROWS.map((row) => {
                  const Icon = row.icon;
                  const enabled = flags[row.key];
                  return (
                    <div
                      key={row.key}
                      className="p-5 sm:px-7 flex items-center justify-between gap-4 hover:bg-surface-container-low/40 transition-colors"
                    >
                      <div className="flex items-start sm:items-center gap-4 min-w-0">
                        <div
                          className={cn(
                            "w-11 h-11 rounded-2xl flex items-center justify-center shrink-0",
                            enabled
                              ? "bg-primary-fixed text-primary"
                              : "bg-surface-container text-outline"
                          )}
                        >
                          <Icon className="w-5 h-5" />
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2.5">
                            <p className="text-sm font-extrabold text-on-surface">
                              {row.title}
                            </p>
                            <span
                              className={cn(
                                "inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold",
                                enabled
                                  ? "bg-success-container text-success"
                                  : "bg-surface-container text-outline"
                              )}
                            >
                              <span className="w-1.5 h-1.5 rounded-full bg-current" />
                              {enabled ? "Enabled" : "Disabled"}
                            </span>
                          </div>
                          <p className="text-xs text-on-surface-variant mt-1">
                            {row.description}
                          </p>
                        </div>
                      </div>

                      <button
                        type="button"
                        role="switch"
                        aria-checked={enabled}
                        onClick={() =>
                          setFlags((prev) => ({
                            ...prev,
                            [row.key]: !prev[row.key],
                          }))
                        }
                        className={cn(
                          "w-12 h-7 rounded-full p-1 transition-colors shrink-0",
                          enabled ? "bg-primary" : "bg-surface-container-highest"
                        )}
                      >
                        <span
                          className={cn(
                            "block w-5 h-5 rounded-full bg-surface-container-lowest shadow-sm transition-transform",
                            enabled && "translate-x-5"
                          )}
                        />
                      </button>
                    </div>
                  );
                })}
              </div>

              <div className="p-5 sm:px-7 bg-surface-container-low/50 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <p className="text-xs text-on-surface-variant">
                  Last updated {tenant.lastUpdatedAt} by {tenant.lastUpdatedBy}
                </p>
                <button
                  type="button"
                  disabled={saving}
                  onClick={handleSaveFlags}
                  className="inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-full bg-primary-gradient text-on-primary text-xs font-extrabold shadow-floating hover:opacity-95 disabled:opacity-50 active:scale-95 transition-all"
                >
                  <Save className="w-4 h-4" />
                  <span>{saving ? "Saving..." : "Save Flag Overrides"}</span>
                </button>
              </div>
            </motion.section>
          )}

          {activeTab === "domain" && (
            <motion.form
              key="domain"
              onSubmit={handleSaveDomain}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={FAST_TRANSITION}
              className="bg-surface-container-lowest rounded-card-lg p-6 sm:p-7 shadow-ambient space-y-6"
            >
              <div>
                <h2 className="text-lg font-extrabold text-on-surface">
                  Custom Domain, Region &amp; Branding
                </h2>
                <p className="text-xs text-on-surface-variant mt-0.5">
                  Configure institutional routing, TLS domain mapping, status
                  overrides, and accent identity.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div>
                  <label className="block text-xs font-bold text-on-surface mb-1.5">
                    School Display Name
                  </label>
                  <input
                    type="text"
                    value={nameInput}
                    onChange={(e) => setNameInput(e.target.value)}
                    className="w-full px-4 py-3 rounded-xl bg-surface-container text-sm font-medium text-on-surface focus:outline-none focus:bg-surface-container-lowest focus:ring-2 focus:ring-primary/25"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-xs font-bold text-on-surface">
                      Custom Domain (CNAME)
                    </label>
                    <span className="inline-flex items-center gap-1 text-[10px] font-bold text-success bg-success-container px-2 py-0.5 rounded-full">
                      <ShieldCheck className="w-3 h-3" />
                      TLS Verified
                    </span>
                  </div>
                  <input
                    type="text"
                    value={domainInput}
                    onChange={(e) => setDomainInput(e.target.value)}
                    className="w-full px-4 py-3 rounded-xl bg-surface-container text-sm font-mono font-medium text-on-surface focus:outline-none focus:bg-surface-container-lowest focus:ring-2 focus:ring-primary/25"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-on-surface mb-1.5">
                    Data Residency Region
                  </label>
                  <select
                    value={regionInput}
                    onChange={(e) => setRegionInput(e.target.value)}
                    className="w-full px-4 py-3 rounded-xl bg-surface-container text-sm font-medium text-on-surface focus:outline-none focus:ring-2 focus:ring-primary/25"
                  >
                    <option value="us-west-2">us-west-2 (Oregon)</option>
                    <option value="us-east-1">us-east-1 (Virginia)</option>
                    <option value="eu-west-2">eu-west-2 (London)</option>
                    <option value="eu-central-1">eu-central-1 (Frankfurt)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-on-surface mb-1.5">
                    Tenant Lifecycle Status
                  </label>
                  <select
                    value={statusInput}
                    onChange={(e) =>
                      setStatusInput(e.target.value as TenantHealthStatus)
                    }
                    className="w-full px-4 py-3 rounded-xl bg-surface-container text-sm font-bold text-on-surface focus:outline-none focus:ring-2 focus:ring-primary/25"
                  >
                    <option value="ACTIVE">Active &amp; Healthy</option>
                    <option value="TRIAL">Trial / Onboarding</option>
                    <option value="DEGRADED">Degraded</option>
                    <option value="SUSPENDED">Suspended</option>
                  </select>
                </div>
              </div>

              <div>
                <p className="text-xs font-bold text-on-surface mb-2.5">
                  Primary Brand Accent
                </p>
                <div className="flex flex-wrap gap-3">
                  {ACCENT_SWATCHES.map((swatch) => {
                    const selected = accentInput === swatch.hex;
                    return (
                      <button
                        key={swatch.hex}
                        type="button"
                        onClick={() => setAccentInput(swatch.hex)}
                        className={cn(
                          "flex items-center gap-2.5 px-4 py-2 rounded-full text-xs font-bold transition-all",
                          selected
                            ? "bg-primary-fixed text-on-primary-fixed ring-2 ring-primary"
                            : "bg-surface-container text-on-surface-variant"
                        )}
                      >
                        <span
                          className="w-4 h-4 rounded-full shrink-0"
                          style={{ backgroundColor: swatch.hex }}
                        />
                        <span>{swatch.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="pt-2 flex justify-end">
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-primary-gradient text-on-primary text-xs font-extrabold shadow-floating disabled:opacity-50"
                >
                  <Save className="w-4 h-4" />
                  <span>{saving ? "Saving..." : "Save Domain & Branding"}</span>
                </button>
              </div>
            </motion.form>
          )}

          {activeTab === "quotas" && (
            <motion.form
              key="quotas"
              onSubmit={handleSaveQuotas}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={FAST_TRANSITION}
              className="bg-surface-container-lowest rounded-card-lg p-6 sm:p-7 shadow-ambient space-y-6"
            >
              <div>
                <h2 className="text-lg font-extrabold text-on-surface">
                  Storage &amp; User Quotas
                </h2>
                <p className="text-xs text-on-surface-variant mt-0.5">
                  Adjust tenant resource ceilings dynamically without service
                  restarts.
                </p>
              </div>

              <div className="space-y-6">
                {/* Student Seats Slider */}
                <div className="p-5 rounded-2xl bg-surface-container-low space-y-3">
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-extrabold text-on-surface">
                      Student Seat Quota
                    </span>
                    <span className="font-black text-primary">
                      {tenant.studentsCount.toLocaleString()} /{" "}
                      {seatLimit.toLocaleString()} seats
                    </span>
                  </div>
                  <input
                    type="range"
                    min={300}
                    max={10000}
                    step={100}
                    value={seatLimit}
                    onChange={(e) => setSeatLimit(Number(e.target.value))}
                    className="w-full accent-primary"
                  />
                </div>

                {/* Storage Slider */}
                <div className="p-5 rounded-2xl bg-surface-container-low space-y-3">
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-extrabold text-on-surface">
                      Object Storage Allocation
                    </span>
                    <span className="font-black text-primary">
                      {tenant.quotas.storageUsedGb} GB / {storageLimitGb} GB
                    </span>
                  </div>
                  <input
                    type="range"
                    min={100}
                    max={2500}
                    step={50}
                    value={storageLimitGb}
                    onChange={(e) => setStorageLimitGb(Number(e.target.value))}
                    className="w-full accent-primary"
                  />
                </div>

                {/* SMS Monthly Cap Slider */}
                <div className="p-5 rounded-2xl bg-surface-container-low space-y-3">
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-extrabold text-on-surface">
                      Monthly SMS Broadcast Quota
                    </span>
                    <span className="font-black text-secondary">
                      {tenant.quotas.smsUsedThisMonth.toLocaleString()} /{" "}
                      {smsLimit.toLocaleString()} SMS
                    </span>
                  </div>
                  <input
                    type="range"
                    min={5000}
                    max={100000}
                    step={2500}
                    value={smsLimit}
                    onChange={(e) => setSmsLimit(Number(e.target.value))}
                    className="w-full accent-primary"
                  />
                </div>
              </div>

              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-primary-gradient text-on-primary text-xs font-extrabold shadow-floating disabled:opacity-50"
                >
                  <Save className="w-4 h-4" />
                  <span>{saving ? "Saving..." : "Save Quota Overrides"}</span>
                </button>
              </div>
            </motion.form>
          )}

          {activeTab === "logs" && (
            <motion.section
              key="logs"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={FAST_TRANSITION}
              className="bg-surface-container-lowest rounded-card-lg p-6 shadow-ambient space-y-5"
            >
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="flex flex-wrap items-center gap-2">
                  {(["ALL", "ERROR", "WARN", "INFO"] as const).map((sev) => (
                    <button
                      key={sev}
                      type="button"
                      onClick={() => setSeverityFilter(sev)}
                      className={cn(
                        "px-3.5 py-1.5 rounded-full text-xs font-bold transition-colors",
                        severityFilter === sev
                          ? "bg-primary text-on-primary"
                          : "bg-surface-container text-on-surface-variant"
                      )}
                    >
                      {sev === "ALL" ? "All Severities" : sev}
                    </button>
                  ))}
                </div>

                <SearchInput
                  value={logSearchInput}
                  onChange={setLogSearchInput}
                  onDebouncedChange={setDebouncedLogSearch}
                  placeholder="Filter trace IDs, job IDs, or messages..."
                  variant="pill"
                  className="w-full md:w-72 h-10"
                />
              </div>

              {filteredLogs.length === 0 ? (
                <div className="py-12 text-center space-y-2">
                  <CheckCircle2 className="w-8 h-8 text-success mx-auto" />
                  <p className="text-sm font-bold text-on-surface">
                    No error events for this tenant
                  </p>
                  <p className="text-xs text-on-surface-variant">
                    All background workers and API requests are operating
                    normally.
                  </p>
                </div>
              ) : (
                <div className="space-y-2.5">
                  {filteredLogs.map((log) => (
                    <div
                      key={log.id}
                      onClick={() => setSelectedLog(log)}
                      className="p-4 rounded-2xl bg-surface-container-low hover:bg-surface-container transition-colors cursor-pointer flex flex-col md:flex-row md:items-center justify-between gap-3"
                    >
                      <div className="flex items-start gap-3 min-w-0">
                        <AlertCircle
                          className={cn(
                            "w-5 h-5 shrink-0 mt-0.5",
                            log.status === "RETRIED"
                              ? "text-success"
                              : log.severity === "ERROR"
                              ? "text-error"
                              : "text-secondary"
                          )}
                        />
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-mono text-xs font-bold text-on-surface">
                              {log.timestamp}
                            </span>
                            <span
                              className={cn(
                                "px-2 py-0.5 rounded-full text-[10px] font-extrabold",
                                log.status === "RETRIED"
                                  ? "bg-success-container text-success"
                                  : log.severity === "ERROR"
                                  ? "bg-error-container text-on-error-container"
                                  : "bg-secondary-fixed text-on-secondary-fixed"
                              )}
                            >
                              {log.status === "RETRIED"
                                ? "RETRIED OK"
                                : `${log.statusCode} ${log.severity}`}
                            </span>
                            <span className="text-xs font-bold text-primary">
                              {log.service}
                            </span>
                            <span className="font-mono text-[11px] text-outline">
                              {log.traceId}
                            </span>
                          </div>
                          <p className="text-xs text-on-surface-variant mt-1">
                            {log.message}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          disabled={
                            log.status === "RETRIED" ||
                            retryingLogId === log.id
                          }
                          onClick={(e) => {
                            e.stopPropagation();
                            void handleRetryJob(log.id);
                          }}
                          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-primary hover:bg-primary-hover disabled:opacity-50 text-on-primary text-xs font-bold"
                        >
                          <RefreshCw
                            className={cn(
                              "w-3.5 h-3.5",
                              retryingLogId === log.id && "animate-spin"
                            )}
                          />
                          <span>
                            {log.status === "RETRIED" ? "Retried" : "Retry Job"}
                          </span>
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </motion.section>
          )}
        </AnimatePresence>
      </div>

      {/* Trace Details SlideOver */}
      <SlideOver
        open={selectedLog !== null}
        onClose={() => setSelectedLog(null)}
        title="Trace Details"
        description={
          selectedLog ? `${selectedLog.traceId} • ${selectedLog.jobId}` : ""
        }
        widthClassName="max-w-xl"
      >
        {selectedLog && (
          <div className="space-y-5">
            <div className="grid grid-cols-2 gap-3 p-4 rounded-2xl bg-surface-container-low text-xs">
              <div>
                <p className="text-outline font-bold uppercase text-[10px]">
                  School
                </p>
                <p className="font-extrabold text-on-surface mt-0.5">
                  {selectedLog.tenantName}
                </p>
              </div>
              <div>
                <p className="text-outline font-bold uppercase text-[10px]">
                  Service
                </p>
                <p className="font-extrabold text-primary mt-0.5">
                  {selectedLog.service}
                </p>
              </div>
            </div>

            <div className="space-y-1.5">
              <p className="text-xs font-bold text-on-surface">
                Request Payload
              </p>
              <pre className="p-4 rounded-2xl bg-surface-container text-xs font-mono text-on-surface overflow-x-auto leading-relaxed">
                {selectedLog.payloadJson}
              </pre>
            </div>

            <div className="space-y-1.5">
              <p className="text-xs font-bold text-on-surface">Stack Trace</p>
              <pre className="p-4 rounded-2xl bg-inverse-surface text-inverse-on-surface text-xs font-mono overflow-x-auto leading-relaxed">
                {selectedLog.stackTrace}
              </pre>
            </div>

            <div className="flex items-center justify-between gap-3 pt-2">
              <button
                type="button"
                onClick={() => handleIgnoreLog(selectedLog.id)}
                className="px-5 py-2.5 rounded-full bg-surface-container hover:bg-surface-container-high text-xs font-bold text-on-surface"
              >
                Ignore
              </button>
              <button
                type="button"
                disabled={
                  selectedLog.status === "RETRIED" ||
                  retryingLogId === selectedLog.id
                }
                onClick={() => handleRetryJob(selectedLog.id)}
                className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-primary-gradient text-on-primary text-xs font-extrabold shadow-floating disabled:opacity-50"
              >
                <RefreshCw
                  className={cn(
                    "w-4 h-4",
                    retryingLogId === selectedLog.id && "animate-spin"
                  )}
                />
                <span>
                  {selectedLog.status === "RETRIED"
                    ? "Job Retried"
                    : "Retry Job"}
                </span>
              </button>
            </div>
          </div>
        )}
      </SlideOver>
    </PageTransition>
  );
}
