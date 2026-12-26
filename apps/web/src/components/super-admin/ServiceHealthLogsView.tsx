"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import {
  CheckCircle2,
  Cpu,
  Database,
  Download,
  Mail,
  RefreshCw,
  Server,
  Zap,
} from "lucide-react";
import {
  api,
  type PlatformLogEntry,
  type PlatformLogSeverity,
  type PlatformServiceMetric,
  type SuperAdminTenantRecord,
} from "@/lib/api";
import { SearchInput } from "@/components/ui/SearchInput";
import { FadeIn, PageTransition, SlideOver } from "@/components/motion";
import { cn } from "@/lib/utils";

export function ServiceHealthLogsView() {
  const [services, setServices] = useState<PlatformServiceMetric[]>([]);
  const [tenants, setTenants] = useState<SuperAdminTenantRecord[]>([]);
  const [logs, setLogs] = useState<PlatformLogEntry[]>([]);
  const [loading, setLoading] = useState(true);

  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [tenantFilter, setTenantFilter] = useState("ALL");
  const [severityFilter, setSeverityFilter] = useState<
    "ALL" | PlatformLogSeverity
  >("ALL");
  const [serviceFilter, setServiceFilter] = useState("ALL");

  const [selectedLog, setSelectedLog] = useState<PlatformLogEntry | null>(null);
  const [retryingId, setRetryingId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 3200);
  };

  const loadAll = useCallback(async () => {
    const [overview, filteredLogs] = await Promise.all([
      api.superAdmin.getOverview(),
      api.superAdmin.listLogs({
        search: debouncedSearch,
        tenantId: tenantFilter,
        severity: severityFilter,
        service: serviceFilter,
      }),
    ]);
    setServices(overview.services);
    setTenants(overview.tenants);
    setLogs(filteredLogs);
    setLoading(false);
  }, [debouncedSearch, tenantFilter, severityFilter, serviceFilter]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const handleRetry = async (logId: string) => {
    setRetryingId(logId);
    try {
      const updated = await api.superAdmin.retryJob(logId);
      if (updated) {
        await loadAll();
        setSelectedLog(updated);
        showToast(`Job ${updated.jobId} retried — service metrics refreshed.`);
      }
    } finally {
      setRetryingId(null);
    }
  };

  const handleIgnore = async (logId: string) => {
    const updated = await api.superAdmin.ignoreLog(logId);
    if (updated) {
      await loadAll();
      setSelectedLog(updated);
      showToast(`Trace ${updated.traceId} dismissed.`);
    }
  };

  const handleExportCsv = () => {
    const header = "Timestamp,TraceId,JobId,School,Severity,Service,Status,Message";
    const rows = logs.map(
      (l) =>
        `"${l.timestamp}","${l.traceId}","${l.jobId}","${l.tenantName}","${l.severity}","${l.service}","${l.status}","${l.message.replace(/"/g, '""')}"`
    );
    const blob = new Blob([[header, ...rows].join("\n")], {
      type: "text/csv;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "scholarflow-system-logs.csv";
    a.click();
    URL.revokeObjectURL(url);
    showToast(`Exported ${logs.length} log entries to CSV.`);
  };

  const getServiceIcon = (name: string) => {
    if (name.includes("PostgreSQL")) return Database;
    if (name.includes("Redis")) return Zap;
    if (name.includes("SMS")) return Mail;
    if (name.includes("Worker")) return Cpu;
    return Server;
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

      <div className="space-y-8">
        {/* Header */}
        <FadeIn>
          <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <h1 className="text-3xl lg:text-4xl font-extrabold text-on-surface tracking-tight">
                Service Health &amp; System Logs
              </h1>
              <p className="text-sm text-on-surface-variant mt-1.5">
                Monitor core infrastructure uptime, filter multi-tenant error
                streams, and retry failed background jobs.
              </p>
            </div>

            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-surface-container-lowest hover:bg-surface-container text-xs font-bold text-on-surface shadow-ambient transition-colors self-start sm:self-auto"
            >
              <Download className="w-4 h-4 text-primary" />
              <span>Export CSV</span>
            </button>
          </header>
        </FadeIn>

        {/* 5 Core Infrastructure Health Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          {services.map((svc) => {
            const Icon = getServiceIcon(svc.name);
            const degraded = svc.status === "DEGRADED";
            return (
              <div
                key={svc.id}
                className={cn(
                  "p-5 rounded-card-lg shadow-ambient space-y-3",
                  degraded
                    ? "bg-secondary-fixed/35 ring-1 ring-secondary-container/40"
                    : "bg-surface-container-lowest"
                )}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-2 text-xs font-bold text-on-surface truncate">
                    <Icon className="w-4 h-4 text-primary shrink-0" />
                    <span className="truncate">{svc.name}</span>
                  </span>
                  <span
                    className={cn(
                      "px-2 py-0.5 rounded-full text-[10px] font-extrabold shrink-0",
                      degraded
                        ? "bg-secondary-container text-on-secondary"
                        : "bg-success-container text-success"
                    )}
                  >
                    {degraded ? "Degraded" : "Healthy"}
                  </span>
                </div>
                <div className="flex items-baseline justify-between gap-2">
                  <p className="text-2xl font-black text-on-surface">
                    {svc.uptimePct}
                  </p>
                  <span
                    className={cn(
                      "text-[11px] font-bold",
                      degraded ? "text-secondary" : "text-on-surface-variant"
                    )}
                  >
                    {svc.latencyLabel}
                  </span>
                </div>
              </div>
            );
          })}
        </div>

        {/* Filterable Multi-Tenant Log Stream Table (Full width — Trace opens in SlideOver so Message is never clipped!) */}
        <FadeIn delay={0.08}>
          <section className="bg-surface-container-lowest rounded-card-lg p-6 shadow-ambient space-y-5">
            <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2.5">
                <select
                  aria-label="Filter by school"
                  value={tenantFilter}
                  onChange={(e) => setTenantFilter(e.target.value)}
                  className="px-3.5 py-2 rounded-full bg-surface-container text-xs font-bold text-on-surface focus:outline-none focus:ring-2 focus:ring-primary/25"
                >
                  <option value="ALL">All Schools</option>
                  {tenants.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.shortName}
                    </option>
                  ))}
                </select>

                <select
                  aria-label="Filter by severity"
                  value={severityFilter}
                  onChange={(e) =>
                    setSeverityFilter(
                      e.target.value as "ALL" | PlatformLogSeverity
                    )
                  }
                  className="px-3.5 py-2 rounded-full bg-surface-container text-xs font-bold text-on-surface focus:outline-none focus:ring-2 focus:ring-primary/25"
                >
                  <option value="ALL">All Severities</option>
                  <option value="ERROR">ERROR</option>
                  <option value="WARN">WARN</option>
                  <option value="INFO">INFO</option>
                </select>

                <select
                  aria-label="Filter by service"
                  value={serviceFilter}
                  onChange={(e) => setServiceFilter(e.target.value)}
                  className="px-3.5 py-2 rounded-full bg-surface-container text-xs font-bold text-on-surface focus:outline-none focus:ring-2 focus:ring-primary/25"
                >
                  <option value="ALL">All Services</option>
                  <option value="Core API">Core API</option>
                  <option value="PostgreSQL">PostgreSQL</option>
                  <option value="Redis">Redis</option>
                  <option value="SMS/Email Gateway">SMS/Email Gateway</option>
                  <option value="Workers">Workers</option>
                </select>

                <span className="text-xs font-bold text-outline px-2">
                  {logs.length} events
                </span>
              </div>

              <SearchInput
                value={searchInput}
                onChange={setSearchInput}
                onDebouncedChange={setDebouncedSearch}
                placeholder="Search trace IDs, error codes, or job IDs..."
                variant="pill"
                className="w-full xl:w-80 h-10"
              />
            </div>

            {loading ? (
              <div className="h-64 rounded-2xl bg-surface-container animate-pulse" />
            ) : logs.length === 0 ? (
              <div className="py-12 text-center text-sm text-on-surface-variant">
                No system logs matched your active filters.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-surface-container-low/90 text-[10px] font-extrabold uppercase tracking-wider text-on-surface-variant">
                      <th className="py-3 px-4 rounded-l-xl">Timestamp</th>
                      <th className="py-3 px-3">School</th>
                      <th className="py-3 px-3">Severity</th>
                      <th className="py-3 px-3">Service</th>
                      <th className="py-3 px-3">Message</th>
                      <th className="py-3 px-4 rounded-r-xl text-right">
                        Action
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-surface-container text-sm">
                    {logs.map((log) => (
                      <tr
                        key={log.id}
                        onClick={() => setSelectedLog(log)}
                        className="hover:bg-primary-fixed/25 transition-colors cursor-pointer"
                      >
                        <td className="py-4 px-4 font-mono text-xs text-on-surface-variant whitespace-nowrap">
                          {log.timestamp}
                        </td>
                        <td className="py-4 px-3 whitespace-nowrap">
                          <Link
                            href={`/super-admin/tenants/${log.tenantId}`}
                            onClick={(e) => e.stopPropagation()}
                            className="font-bold text-on-surface hover:text-primary"
                          >
                            {log.tenantName}
                          </Link>
                        </td>
                        <td className="py-4 px-3 whitespace-nowrap">
                          <span
                            className={cn(
                              "px-2.5 py-1 rounded-full text-[10px] font-extrabold",
                              log.status === "RETRIED"
                                ? "bg-success-container text-success"
                                : log.status === "IGNORED"
                                ? "bg-surface-container text-outline"
                                : log.severity === "ERROR"
                                ? "bg-error-container text-on-error-container"
                                : "bg-secondary-fixed text-on-secondary-fixed"
                            )}
                          >
                            {log.status === "RETRIED"
                              ? "RETRIED OK"
                              : log.status === "IGNORED"
                              ? "IGNORED"
                              : `${log.statusCode} ${log.severity}`}
                          </span>
                        </td>
                        <td className="py-4 px-3 text-xs font-bold text-primary whitespace-nowrap">
                          {log.service}
                        </td>
                        <td className="py-4 px-3 text-xs text-on-surface-variant max-w-md">
                          <p className="line-clamp-2">{log.message}</p>
                        </td>
                        <td className="py-4 px-4 text-right whitespace-nowrap">
                          <button
                            type="button"
                            disabled={
                              log.status === "RETRIED" || retryingId === log.id
                            }
                            onClick={(e) => {
                              e.stopPropagation();
                              void handleRetry(log.id);
                            }}
                            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-primary hover:bg-primary-hover disabled:opacity-50 text-on-primary text-xs font-bold"
                          >
                            <RefreshCw
                              className={cn(
                                "w-3.5 h-3.5",
                                retryingId === log.id && "animate-spin"
                              )}
                            />
                            <span>
                              {log.status === "RETRIED"
                                ? "Retried"
                                : "Retry Job"}
                            </span>
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </FadeIn>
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
                onClick={() => handleIgnore(selectedLog.id)}
                className="px-5 py-2.5 rounded-full bg-surface-container hover:bg-surface-container-high text-xs font-bold text-on-surface"
              >
                Ignore
              </button>
              <button
                type="button"
                disabled={
                  selectedLog.status === "RETRIED" ||
                  retryingId === selectedLog.id
                }
                onClick={() => handleRetry(selectedLog.id)}
                className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-primary-gradient text-on-primary text-xs font-extrabold shadow-floating disabled:opacity-50"
              >
                <RefreshCw
                  className={cn(
                    "w-4 h-4",
                    retryingId === selectedLog.id && "animate-spin"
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
