"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import {
  Activity,
  AlertTriangle,
  ArrowUpDown,
  ArrowUpRight,
  Building2,
  CheckCircle2,
  Cpu,
  Database,
  Hourglass,
  Mail,
  Plus,
  Server,
  Settings2,
  ShieldCheck,
  SlidersHorizontal,
  UserCheck,
  Zap,
} from "lucide-react";
import {
  api,
  type SuperAdminOverviewPayload,
  type SuperAdminTenantRecord,
  type TenantHealthStatus,
  type TenantModuleFlags,
  type TenantPlan,
} from "@/lib/api";
import { useImpersonation } from "@/contexts/ImpersonationProvider";
import { SearchInput } from "@/components/ui/SearchInput";
import {
  FadeIn,
  PageTransition,
  SlideOver,
  StaggerItem,
  StaggerList,
} from "@/components/motion";
import { ProvisionSchoolWizard } from "./ProvisionSchoolWizard";
import { cn } from "@/lib/utils";

type SortKey = "name" | "plan" | "status" | "studentsCount" | "region";

const STATUS_BADGE: Record<
  TenantHealthStatus,
  { label: string; pillClass: string; dotClass: string }
> = {
  ACTIVE: {
    label: "Active & Healthy",
    pillClass: "bg-success-container text-success",
    dotClass: "bg-success",
  },
  TRIAL: {
    label: "Trial",
    pillClass: "bg-primary-fixed text-on-primary-fixed",
    dotClass: "bg-primary",
  },
  DEGRADED: {
    label: "Degraded",
    pillClass: "bg-secondary-fixed text-on-secondary-fixed",
    dotClass: "bg-secondary-container",
  },
  SUSPENDED: {
    label: "Suspended",
    pillClass: "bg-error-container text-on-error-container",
    dotClass: "bg-error",
  },
};

const PLAN_BADGE: Record<TenantPlan, string> = {
  Enterprise: "bg-tertiary-fixed/80 text-on-tertiary-fixed",
  Growth: "bg-primary-fixed/80 text-on-primary-fixed",
  Starter: "bg-surface-container text-on-surface-variant",
};

export function SuperAdminOverviewView() {
  const { startImpersonation } = useImpersonation();
  const [overview, setOverview] = useState<SuperAdminOverviewPayload | null>(
    null
  );
  const [loading, setLoading] = useState(true);

  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"ALL" | TenantHealthStatus>(
    "ALL"
  );
  const [planFilter, setPlanFilter] = useState<"ALL" | TenantPlan>("ALL");
  const [sortBy, setSortBy] = useState<SortKey>("name");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("asc");

  const [provisionOpen, setProvisionOpen] = useState(false);
  const [quickTenant, setQuickTenant] =
    useState<SuperAdminTenantRecord | null>(null);
  const [savingFlags, setSavingFlags] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 3200);
  };

  const loadOverview = useCallback(async () => {
    setLoading(true);
    try {
      const data = await api.superAdmin.getOverview();
      setOverview(data);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadOverview();
  }, [loadOverview]);

  const handleSort = (key: SortKey) => {
    if (sortBy === key) {
      setSortDir((prev) => (prev === "asc" ? "desc" : "asc"));
    } else {
      setSortBy(key);
      setSortDir("asc");
    }
  };

  const filteredTenants = useMemo(() => {
    if (!overview) return [];
    const q = debouncedSearch.trim().toLowerCase();
    const list = overview.tenants.filter((t) => {
      if (statusFilter !== "ALL" && t.status !== statusFilter) return false;
      if (planFilter !== "ALL" && t.plan !== planFilter) return false;
      if (!q) return true;
      return (
        t.name.toLowerCase().includes(q) ||
        t.id.toLowerCase().includes(q) ||
        t.slug.toLowerCase().includes(q) ||
        t.customDomain.toLowerCase().includes(q) ||
        t.region.toLowerCase().includes(q)
      );
    });

    return [...list].sort((a, b) => {
      const dir = sortDir === "asc" ? 1 : -1;
      if (sortBy === "studentsCount") {
        return (a.studentsCount - b.studentsCount) * dir;
      }
      return String(a[sortBy]).localeCompare(String(b[sortBy])) * dir;
    });
  }, [overview, debouncedSearch, statusFilter, planFilter, sortBy, sortDir]);

  const handleToggleQuickFlag = async (key: keyof TenantModuleFlags) => {
    if (!quickTenant) return;
    const nextFlags: TenantModuleFlags = {
      ...quickTenant.modules,
      [key]: !quickTenant.modules[key],
    };
    setQuickTenant({ ...quickTenant, modules: nextFlags });
    setSavingFlags(true);
    try {
      const updated = await api.superAdmin.updateTenantFlags(
        quickTenant.id,
        nextFlags
      );
      if (updated) {
        setOverview((prev) =>
          prev
            ? {
                ...prev,
                tenants: prev.tenants.map((t) =>
                  t.id === updated.id ? updated : t
                ),
              }
            : prev
        );
        showToast(`Updated ${key} entitlement for ${updated.shortName}.`);
      }
    } finally {
      setSavingFlags(false);
    }
  };

  const getServiceIcon = (name: string) => {
    if (name.includes("PostgreSQL")) return Database;
    if (name.includes("Redis")) return Zap;
    if (name.includes("SMS")) return Mail;
    if (name.includes("Worker")) return Cpu;
    return Server;
  };

  if (loading || !overview) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-14 w-80 rounded-2xl bg-surface-container" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-32 rounded-card-lg bg-surface-container" />
          ))}
        </div>
        <div className="h-96 rounded-card-lg bg-surface-container" />
      </div>
    );
  }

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
        {/* Header */}
        <FadeIn>
          <header className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
            <div>
              <h1 className="text-3xl lg:text-4xl font-extrabold text-on-surface tracking-tight">
                Platform Overview &amp; Tenants
              </h1>
              <p className="text-sm text-on-surface-variant mt-1.5 max-w-2xl">
                Provision, monitor, configure, and troubleshoot school tenants
                across all global regions.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 self-start lg:self-auto">
              <Link
                href="/super-admin/health"
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-surface-container-lowest hover:bg-surface-container text-on-surface text-xs font-bold shadow-ambient transition-colors"
              >
                <Activity className="w-4 h-4 text-primary" />
                <span>System Logs</span>
              </Link>

              <button
                type="button"
                onClick={() => setProvisionOpen(true)}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-primary-gradient hover:opacity-95 text-on-primary text-xs font-extrabold shadow-floating active:scale-95 transition-all"
              >
                <Plus className="w-4 h-4" />
                <span>Provision New School</span>
              </button>
            </div>
          </header>
        </FadeIn>

        {/* Row 1: 4 Platform KPI Cards */}
        <StaggerList className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
          <StaggerItem>
            <div className="bg-surface-container-lowest p-6 rounded-card-lg shadow-ambient space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-on-surface-variant">
                  Total Tenants
                </span>
                <span className="w-9 h-9 rounded-2xl bg-primary-fixed text-primary flex items-center justify-center">
                  <Building2 className="w-4 h-4" />
                </span>
              </div>
              <div className="flex items-baseline justify-between gap-2">
                <p className="text-3xl font-black text-on-surface">
                  {overview.kpis.totalTenants}
                </p>
                <span className="text-xs font-bold text-primary">
                  {overview.kpis.tenantsDeltaLabel}
                </span>
              </div>
            </div>
          </StaggerItem>

          <StaggerItem>
            <div className="bg-surface-container-lowest p-6 rounded-card-lg shadow-ambient space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-on-surface-variant">
                  Active &amp; Healthy
                </span>
                <span className="w-9 h-9 rounded-2xl bg-success-container text-success flex items-center justify-center">
                  <CheckCircle2 className="w-4 h-4" />
                </span>
              </div>
              <div className="flex items-baseline justify-between gap-2">
                <p className="text-3xl font-black text-on-surface">
                  {overview.kpis.activeHealthy}
                </p>
                <span className="text-xs font-bold text-success">
                  {overview.kpis.platformUptime}
                </span>
              </div>
            </div>
          </StaggerItem>

          <StaggerItem>
            <div className="bg-surface-container-lowest p-6 rounded-card-lg shadow-ambient space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-on-surface-variant">
                  Trialing / Onboarding
                </span>
                <span className="w-9 h-9 rounded-2xl bg-tertiary-fixed text-tertiary flex items-center justify-center">
                  <Hourglass className="w-4 h-4" />
                </span>
              </div>
              <div className="flex items-baseline justify-between gap-2">
                <p className="text-3xl font-black text-on-surface">
                  {overview.kpis.trialingCount}
                </p>
                <span className="text-xs font-semibold text-on-surface-variant">
                  Avg {overview.kpis.avgTrialDaysLeft} days left
                </span>
              </div>
            </div>
          </StaggerItem>

          <StaggerItem>
            <div className="bg-surface-container-lowest p-6 rounded-card-lg shadow-ambient space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-on-surface-variant">
                  Attention Needed
                </span>
                <span className="w-9 h-9 rounded-2xl bg-error-container text-error flex items-center justify-center">
                  <AlertTriangle className="w-4 h-4" />
                </span>
              </div>
              <div className="flex items-baseline justify-between gap-2">
                <p className="text-3xl font-black text-error">
                  {overview.kpis.attentionNeeded}
                </p>
                <span className="text-xs font-semibold text-on-surface-variant truncate">
                  {overview.kpis.attentionSummary}
                </span>
              </div>
            </div>
          </StaggerItem>
        </StaggerList>

        {/* Row 2: Service Health Monitor (5 Services) + Recent Tenant Alerts */}
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
          {/* Service Health Monitor (8 cols) */}
          <FadeIn delay={0.05} className="xl:col-span-8">
            <section className="h-full bg-surface-container-lowest rounded-card-lg p-6 shadow-ambient space-y-5">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h2 className="text-lg font-extrabold text-on-surface">
                    Service Health Monitor
                  </h2>
                  <p className="text-xs text-on-surface-variant mt-0.5">
                    Real-time multi-region telemetry across core infrastructure
                  </p>
                </div>
                <Link
                  href="/super-admin/health"
                  className="inline-flex items-center gap-1 text-xs font-bold text-primary hover:underline shrink-0"
                >
                  <span>Full Logs &amp; Traces</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </Link>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                {overview.services.map((svc) => {
                  const Icon = getServiceIcon(svc.name);
                  const degraded = svc.status === "DEGRADED";
                  return (
                    <Link
                      key={svc.id}
                      href="/super-admin/health"
                      className={cn(
                        "p-4 rounded-2xl transition-all hover:-translate-y-0.5 space-y-3",
                        degraded
                          ? "bg-secondary-fixed/40 ring-1 ring-secondary-container/40"
                          : "bg-surface-container-low hover:bg-surface-container"
                      )}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="flex items-center gap-2 text-xs font-bold text-on-surface truncate">
                          <Icon className="w-4 h-4 text-primary shrink-0" />
                          {svc.name}
                        </span>
                        <span
                          className={cn(
                            "inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-extrabold shrink-0",
                            degraded
                              ? "bg-secondary-container text-on-secondary"
                              : "bg-success-container text-success"
                          )}
                        >
                          <span
                            className={cn(
                              "w-1.5 h-1.5 rounded-full",
                              degraded ? "bg-on-secondary" : "bg-success"
                            )}
                          />
                          {degraded ? "Degraded" : "Healthy"}
                        </span>
                      </div>

                      <div className="flex items-baseline justify-between gap-2">
                        <p className="text-xl font-black text-on-surface">
                          {svc.uptimePct}
                        </p>
                        <span
                          className={cn(
                            "text-[11px] font-bold",
                            degraded
                              ? "text-secondary"
                              : "text-on-surface-variant"
                          )}
                        >
                          {svc.latencyLabel}
                        </span>
                      </div>
                      <p className="text-[11px] text-on-surface-variant line-clamp-1">
                        {svc.detail}
                      </p>
                    </Link>
                  );
                })}
              </div>
            </section>
          </FadeIn>

          {/* Recent Tenant Alerts (4 cols) */}
          <FadeIn delay={0.08} className="xl:col-span-4">
            <section className="h-full bg-surface-container-lowest rounded-card-lg p-6 shadow-ambient space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-extrabold text-on-surface">
                  Recent Tenant Alerts
                </h2>
                <span className="text-[10px] font-extrabold uppercase tracking-wider px-2.5 py-1 rounded-full bg-surface-container text-on-surface-variant">
                  {overview.alerts.length} Active
                </span>
              </div>

              <div className="space-y-2.5">
                {overview.alerts.slice(0, 4).map((alert) => (
                  <Link
                    key={alert.id}
                    href={`/super-admin/tenants/${alert.tenantId}`}
                    className="block p-3.5 rounded-2xl bg-surface-container-low hover:bg-surface-container transition-colors space-y-1"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="flex items-center gap-2 text-xs font-extrabold text-on-surface truncate">
                        <span
                          className={cn(
                            "w-2 h-2 rounded-full shrink-0",
                            alert.severity === "CRITICAL"
                              ? "bg-error"
                              : alert.severity === "WARNING"
                              ? "bg-secondary-container"
                              : "bg-primary"
                          )}
                        />
                        <span className="truncate">{alert.tenantName}</span>
                      </span>
                      <span className="text-[10px] font-semibold text-outline shrink-0">
                        {alert.timestampLabel}
                      </span>
                    </div>
                    <p className="text-xs font-bold text-on-surface-variant pl-4">
                      {alert.title}
                    </p>
                    <p className="text-[11px] text-outline pl-4 truncate">
                      {alert.subtitle}
                    </p>
                  </Link>
                ))}
              </div>
            </section>
          </FadeIn>
        </div>

        {/* Row 3: Schools (Tenants) Directory Table */}
        <FadeIn delay={0.1}>
          <section className="bg-surface-container-lowest rounded-card-lg p-6 shadow-ambient space-y-5">
            {/* Toolbar: Search, Status Pills, Plan Select */}
            <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
              <div className="flex flex-wrap items-center gap-2">
                {(
                  ["ALL", "ACTIVE", "TRIAL", "DEGRADED", "SUSPENDED"] as const
                ).map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setStatusFilter(st)}
                    className={cn(
                      "px-3.5 py-1.5 rounded-full text-xs font-bold transition-colors",
                      statusFilter === st
                        ? "bg-primary text-on-primary shadow-sm"
                        : "bg-surface-container text-on-surface-variant hover:bg-surface-container-high"
                    )}
                  >
                    {st === "ALL"
                      ? `All (${overview.tenants.length})`
                      : STATUS_BADGE[st].label}
                  </button>
                ))}
              </div>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                <select
                  aria-label="Filter by plan"
                  value={planFilter}
                  onChange={(e) =>
                    setPlanFilter(e.target.value as "ALL" | TenantPlan)
                  }
                  className="px-4 py-2 rounded-full bg-surface-container text-xs font-bold text-on-surface focus:outline-none focus:ring-2 focus:ring-primary/25"
                >
                  <option value="ALL">All Plans</option>
                  <option value="Enterprise">Enterprise</option>
                  <option value="Growth">Growth</option>
                  <option value="Starter">Starter</option>
                </select>

                <SearchInput
                  value={searchInput}
                  onChange={setSearchInput}
                  onDebouncedChange={setDebouncedSearch}
                  placeholder="Filter schools, IDs, or domains..."
                  variant="pill"
                  className="w-full sm:w-72 h-10"
                />
              </div>
            </div>

            {/* Desktop Table (Unclipped, Responsive Columns) */}
            <div className="hidden lg:block overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-surface-container-low/90 text-[10px] font-extrabold uppercase tracking-wider text-on-surface-variant">
                    <th className="py-3.5 px-4 rounded-l-2xl">
                      <button
                        type="button"
                        onClick={() => handleSort("name")}
                        className="inline-flex items-center gap-1 hover:text-primary"
                      >
                        School &amp; Tenant ID
                        <ArrowUpDown className="w-3 h-3" />
                      </button>
                    </th>
                    <th className="py-3.5 px-3">
                      <button
                        type="button"
                        onClick={() => handleSort("plan")}
                        className="inline-flex items-center gap-1 hover:text-primary"
                      >
                        Plan
                        <ArrowUpDown className="w-3 h-3" />
                      </button>
                    </th>
                    <th className="py-3.5 px-3">
                      <button
                        type="button"
                        onClick={() => handleSort("status")}
                        className="inline-flex items-center gap-1 hover:text-primary"
                      >
                        Status
                        <ArrowUpDown className="w-3 h-3" />
                      </button>
                    </th>
                    <th className="py-3.5 px-3">
                      <button
                        type="button"
                        onClick={() => handleSort("studentsCount")}
                        className="inline-flex items-center gap-1 hover:text-primary"
                      >
                        Students / Quota
                        <ArrowUpDown className="w-3 h-3" />
                      </button>
                    </th>
                    <th className="py-3.5 px-3">Modules</th>
                    <th className="py-3.5 px-3">
                      <button
                        type="button"
                        onClick={() => handleSort("region")}
                        className="inline-flex items-center gap-1 hover:text-primary"
                      >
                        Region
                        <ArrowUpDown className="w-3 h-3" />
                      </button>
                    </th>
                    <th className="py-3.5 px-4 rounded-r-2xl text-right">
                      Operator Actions
                    </th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-surface-container">
                  {filteredTenants.map((school) => {
                    const badge = STATUS_BADGE[school.status];
                    const enabledModulesCount = Object.values(
                      school.modules
                    ).filter(Boolean).length;
                    const seatPct = Math.min(
                      100,
                      Math.round(
                        (school.studentsCount /
                          Math.max(1, school.quotas.studentSeatLimit)) *
                          100
                      )
                    );

                    return (
                      <tr
                        key={school.id}
                        className="hover:bg-surface-container-low/55 transition-colors text-sm"
                      >
                        <td className="py-4 px-4">
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-xl bg-primary-fixed text-primary font-extrabold text-xs flex items-center justify-center shrink-0">
                              {school.logoInitials}
                            </div>
                            <div className="min-w-0">
                              <Link
                                href={`/super-admin/tenants/${school.id}`}
                                className="font-bold text-on-surface hover:text-primary transition-colors block truncate max-w-[230px]"
                              >
                                {school.name}
                              </Link>
                              <p className="text-[11px] text-on-surface-variant truncate max-w-[240px]">
                                <span className="font-mono">{school.id}</span> •{" "}
                                {school.customDomain}
                              </p>
                            </div>
                          </div>
                        </td>

                        <td className="py-4 px-3">
                          <span
                            className={cn(
                              "px-2.5 py-1 rounded-full text-[11px] font-extrabold",
                              PLAN_BADGE[school.plan]
                            )}
                          >
                            {school.plan}
                          </span>
                        </td>

                        <td className="py-4 px-3">
                          <span
                            className={cn(
                              "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold whitespace-nowrap",
                              badge.pillClass
                            )}
                          >
                            <span
                              className={cn(
                                "w-1.5 h-1.5 rounded-full",
                                badge.dotClass
                              )}
                            />
                            {badge.label}
                          </span>
                        </td>

                        <td className="py-4 px-3">
                          <div className="w-32 space-y-1">
                            <p className="text-xs font-bold text-on-surface">
                              {school.studentsCount.toLocaleString()}{" "}
                              <span className="text-outline font-medium">
                                /{" "}
                                {school.quotas.studentSeatLimit.toLocaleString()}
                              </span>
                            </p>
                            <div className="h-1.5 rounded-full bg-surface-container-highest overflow-hidden">
                              <div
                                className={cn(
                                  "h-full rounded-full",
                                  seatPct > 85
                                    ? "bg-secondary-container"
                                    : "bg-primary"
                                )}
                                style={{ width: `${seatPct}%` }}
                              />
                            </div>
                          </div>
                        </td>

                        <td className="py-4 px-3 text-xs font-bold text-on-surface-variant whitespace-nowrap">
                          {enabledModulesCount} / 5 active
                        </td>

                        <td className="py-4 px-3 font-mono text-xs text-on-surface-variant whitespace-nowrap">
                          {school.region}
                        </td>

                        <td className="py-4 px-4 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => setQuickTenant(school)}
                              title="Quick Flags & Status"
                              className="w-8 h-8 rounded-full bg-surface-container hover:bg-primary-fixed text-on-surface-variant hover:text-primary inline-flex items-center justify-center transition-colors"
                            >
                              <SlidersHorizontal className="w-3.5 h-3.5" />
                            </button>

                            <Link
                              href={`/super-admin/tenants/${school.id}`}
                              className="px-3 py-1.5 rounded-full bg-surface-container hover:bg-surface-container-high text-xs font-bold text-on-surface transition-colors"
                            >
                              Configure
                            </Link>

                            <button
                              type="button"
                              onClick={() =>
                                startImpersonation({
                                  tenantId: school.id,
                                  tenantSlug: school.slug,
                                  tenantName: school.name,
                                })
                              }
                              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-primary hover:bg-primary-hover text-on-primary text-xs font-bold shadow-sm active:scale-95 transition-all"
                            >
                              <UserCheck className="w-3.5 h-3.5" />
                              <span>Impersonate</span>
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile / Tablet Card Grid (< lg) */}
            <div className="lg:hidden grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredTenants.map((school) => {
                const badge = STATUS_BADGE[school.status];
                const enabledModulesCount = Object.values(
                  school.modules
                ).filter(Boolean).length;

                return (
                  <div
                    key={school.id}
                    className="p-5 rounded-2xl bg-surface-container-low space-y-4"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-10 h-10 rounded-xl bg-primary-fixed text-primary font-extrabold text-xs flex items-center justify-center shrink-0">
                          {school.logoInitials}
                        </div>
                        <div className="min-w-0">
                          <Link
                            href={`/super-admin/tenants/${school.id}`}
                            className="text-sm font-extrabold text-on-surface hover:text-primary block truncate"
                          >
                            {school.name}
                          </Link>
                          <p className="text-[11px] text-on-surface-variant truncate">
                            {school.customDomain} • {school.region}
                          </p>
                        </div>
                      </div>
                      <span
                        className={cn(
                          "px-2.5 py-0.5 rounded-full text-[10px] font-bold shrink-0",
                          badge.pillClass
                        )}
                      >
                        {badge.label}
                      </span>
                    </div>

                    <div className="grid grid-cols-3 gap-2 text-xs">
                      <div className="p-2.5 rounded-xl bg-surface-container-lowest">
                        <p className="text-[10px] text-outline">Plan</p>
                        <p className="font-bold text-on-surface mt-0.5">
                          {school.plan}
                        </p>
                      </div>
                      <div className="p-2.5 rounded-xl bg-surface-container-lowest">
                        <p className="text-[10px] text-outline">Seats</p>
                        <p className="font-bold text-on-surface mt-0.5">
                          {school.studentsCount}/{school.quotas.studentSeatLimit}
                        </p>
                      </div>
                      <div className="p-2.5 rounded-xl bg-surface-container-lowest">
                        <p className="text-[10px] text-outline">Modules</p>
                        <p className="font-bold text-on-surface mt-0.5">
                          {enabledModulesCount}/5
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <Link
                        href={`/super-admin/tenants/${school.id}`}
                        className="flex-1 py-2 rounded-full bg-surface-container-lowest text-center text-xs font-bold text-on-surface"
                      >
                        Configure
                      </Link>
                      <button
                        type="button"
                        onClick={() =>
                          startImpersonation({
                            tenantId: school.id,
                            tenantSlug: school.slug,
                            tenantName: school.name,
                          })
                        }
                        className="flex-1 py-2 rounded-full bg-primary text-on-primary text-xs font-bold"
                      >
                        Impersonate
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            {filteredTenants.length === 0 && (
              <div className="py-12 text-center">
                <p className="text-sm font-bold text-on-surface">
                  No schools match your current filters
                </p>
                <p className="text-xs text-on-surface-variant mt-1">
                  Try clearing the search input or switching the status pill.
                </p>
              </div>
            )}
          </section>
        </FadeIn>
      </div>

      {/* Provision New School SlideOver */}
      <SlideOver
        open={provisionOpen}
        onClose={() => setProvisionOpen(false)}
        title="Provision New School"
        description="Launch a new isolated tenant workspace"
        widthClassName="max-w-2xl"
      >
        <div className="space-y-4">
          <div className="flex justify-end">
            <Link
              href="/super-admin/provision"
              className="text-xs font-bold text-primary hover:underline inline-flex items-center gap-1"
            >
              <span>Open Full-Screen Wizard</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          <ProvisionSchoolWizard
            compact
            onProvisioned={(created) => {
              setProvisionOpen(false);
              void loadOverview();
              showToast(
                `Provisioned ${created.name} (/${created.slug}) — ready to impersonate.`
              );
            }}
          />
        </div>
      </SlideOver>

      {/* Quick Tenant Configuration SlideOver */}
      <SlideOver
        open={quickTenant !== null}
        onClose={() => setQuickTenant(null)}
        title={quickTenant?.name ?? ""}
        description={
          quickTenant
            ? `${quickTenant.id} • ${quickTenant.customDomain} • ${quickTenant.region}`
            : ""
        }
      >
        {quickTenant && (
          <div className="space-y-6">
            <div className="flex items-center justify-between p-4 rounded-2xl bg-primary-fixed/40">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-primary">
                  Subscription &amp; Health
                </p>
                <p className="text-sm font-extrabold text-on-primary-fixed mt-0.5">
                  {quickTenant.plan} Plan •{" "}
                  {STATUS_BADGE[quickTenant.status].label}
                </p>
              </div>
              <ShieldCheck className="w-6 h-6 text-primary shrink-0" />
            </div>

            <div className="space-y-2.5">
              <p className="text-xs font-bold uppercase tracking-wider text-on-surface-variant">
                Instant Module Feature Flags {savingFlags && "(Saving...)"}
              </p>
              {(
                [
                  ["finance", "Finance & Billing"],
                  ["library", "Library Catalog"],
                  ["parentPortal", "Parent Portal"],
                  ["sms", "SMS Gateway"],
                  ["attendance", "Attendance Tracking"],
                ] as const
              ).map(([key, label]) => {
                const enabled = quickTenant.modules[key];
                return (
                  <div
                    key={key}
                    className="p-3.5 rounded-2xl bg-surface-container-low flex items-center justify-between"
                  >
                    <span className="text-sm font-bold text-on-surface">
                      {label}
                    </span>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={enabled}
                      onClick={() => handleToggleQuickFlag(key)}
                      className={cn(
                        "w-11 h-6 rounded-full p-0.5 transition-colors",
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

            <div className="space-y-2.5 pt-2">
              <Link
                href={`/super-admin/tenants/${quickTenant.id}`}
                className="w-full py-3 rounded-full bg-surface-container hover:bg-surface-container-high text-on-surface font-bold text-xs flex items-center justify-center gap-2 transition-colors"
              >
                <Settings2 className="w-4 h-4 text-primary" />
                <span>Open Full Configuration &amp; Logs</span>
              </Link>

              <button
                type="button"
                onClick={() =>
                  startImpersonation({
                    tenantId: quickTenant.id,
                    tenantSlug: quickTenant.slug,
                    tenantName: quickTenant.name,
                  })
                }
                className="w-full py-3.5 rounded-full bg-primary-gradient text-on-primary font-extrabold text-xs shadow-floating flex items-center justify-center gap-2"
              >
                <UserCheck className="w-4 h-4" />
                <span>Impersonate School Admin</span>
              </button>
            </div>
          </div>
        )}
      </SlideOver>
    </PageTransition>
  );
}
