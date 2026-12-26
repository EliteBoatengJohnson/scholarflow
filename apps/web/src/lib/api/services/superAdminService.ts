import { simulateLatency } from "../client";
import { tenantService } from "./tenantService";
import type {
  PlatformAlert,
  PlatformLogEntry,
  PlatformLogSeverity,
  PlatformServiceMetric,
  ProvisionSchoolInput,
  SuperAdminOverviewPayload,
  SuperAdminTenantRecord,
  TenantHealthStatus,
  TenantModuleFlags,
  TenantQuotas,
} from "../types";

const INITIAL_SERVICES: PlatformServiceMetric[] = [
  {
    id: "svc_api",
    name: "Core API",
    status: "HEALTHY",
    uptimePct: "99.98%",
    latencyLabel: "42ms p95",
    detail: "ASP.NET Core Cluster • 6/6 pods ready",
  },
  {
    id: "svc_pg",
    name: "PostgreSQL",
    status: "HEALTHY",
    uptimePct: "99.99%",
    latencyLabel: "6.4ms avg",
    detail: "Primary + 2 read replicas • Pool 34%",
  },
  {
    id: "svc_redis",
    name: "Redis",
    status: "HEALTHY",
    uptimePct: "100.0%",
    latencyLabel: "99.2% hit",
    detail: "Tenant config & session cache",
  },
  {
    id: "svc_sms",
    name: "SMS/Email Gateway",
    status: "DEGRADED",
    uptimePct: "98.74%",
    latencyLabel: "312ms queue",
    detail: "Twilio upstream retry spike on us-west-2",
  },
  {
    id: "svc_workers",
    name: "Workers",
    status: "HEALTHY",
    uptimePct: "99.95%",
    latencyLabel: "14 queues",
    detail: "Report cards, CSV imports & billing sync",
  },
];

const INITIAL_TENANT_RECORDS: SuperAdminTenantRecord[] = [
  {
    id: "ten_oakridge_01",
    slug: "oakridge-academy",
    name: "Oakridge International Academy",
    shortName: "Oakridge Academy",
    logoInitials: "OA",
    accentColor: "#3800b0",
    customDomain: "portal.oakridgeintl.edu",
    plan: "Enterprise",
    status: "ACTIVE",
    region: "us-west-2",
    institutionType: "K-12 Independent",
    registrarEmail: "admin@oakridge.edu",
    adminName: "Alex Rivers",
    adminEmail: "a.rivers@oakridge.edu",
    studentsCount: 1480,
    teachersCount: 112,
    quotas: {
      studentSeatLimit: 2500,
      storageLimitGb: 1000,
      storageUsedGb: 412,
      smsMonthlyLimit: 50000,
      smsUsedThisMonth: 18420,
    },
    modules: {
      finance: true,
      library: true,
      parentPortal: true,
      sms: false,
      attendance: true,
    },
    uptimePct: 99.98,
    createdAt: "2024-08-12",
    lastUpdatedBy: "Dr. Julian Vance",
    lastUpdatedAt: "Dec 25, 2026 at 14:18 UTC",
    openErrorCount: 2,
  },
  {
    id: "ten_stmarys_02",
    slug: "st-marys-prep",
    name: "St. Mary's Preparatory School",
    shortName: "St. Mary's Prep",
    logoInitials: "SM",
    accentColor: "#4f17e3",
    customDomain: "portal.stmarysprep.org.uk",
    plan: "Enterprise",
    status: "ACTIVE",
    region: "eu-west-2",
    institutionType: "Preparatory Academy",
    registrarEmail: "office@stmarysprep.org.uk",
    adminName: "Dr. Eleanor Vance",
    adminEmail: "e.vance@stmarysprep.org.uk",
    studentsCount: 890,
    teachersCount: 68,
    quotas: {
      studentSeatLimit: 1500,
      storageLimitGb: 750,
      storageUsedGb: 268,
      smsMonthlyLimit: 30000,
      smsUsedThisMonth: 9120,
    },
    modules: {
      finance: true,
      library: true,
      parentPortal: true,
      sms: true,
      attendance: true,
    },
    uptimePct: 99.99,
    createdAt: "2024-09-01",
    lastUpdatedBy: "Dr. Julian Vance",
    lastUpdatedAt: "Dec 22, 2026 at 09:04 UTC",
    openErrorCount: 1,
  },
  {
    id: "ten_accrastem_03",
    slug: "accra-stem-high",
    name: "Accra STEM High School",
    shortName: "Accra STEM",
    logoInitials: "AS",
    accentColor: "#3800b0",
    customDomain: "portal.accrastem.edu.gh",
    plan: "Growth",
    status: "DEGRADED",
    region: "eu-central-1",
    institutionType: "STEM Secondary",
    registrarEmail: "admissions@accrastem.edu.gh",
    adminName: "Dr. Kojo Mensah-Bonsu",
    adminEmail: "k.mensah@accrastem.edu.gh",
    studentsCount: 2140,
    teachersCount: 146,
    quotas: {
      studentSeatLimit: 2500,
      storageLimitGb: 500,
      storageUsedGb: 438,
      smsMonthlyLimit: 25000,
      smsUsedThisMonth: 23400,
    },
    modules: {
      finance: true,
      library: true,
      parentPortal: true,
      sms: true,
      attendance: true,
    },
    uptimePct: 98.91,
    createdAt: "2025-01-18",
    lastUpdatedBy: "System Monitor",
    lastUpdatedAt: "Dec 26, 2026 at 00:39 UTC",
    openErrorCount: 1,
  },
  {
    id: "ten_maplewood_04",
    slug: "maplewood-montessori",
    name: "Maplewood Montessori School",
    shortName: "Maplewood",
    logoInitials: "MM",
    accentColor: "#994700",
    customDomain: "app.maplewood.org",
    plan: "Growth",
    status: "ACTIVE",
    region: "us-west-2",
    institutionType: "Montessori K-8",
    registrarEmail: "registrar@maplewood.org",
    adminName: "Hannah Lindqvist",
    adminEmail: "h.lindqvist@maplewood.org",
    studentsCount: 485,
    teachersCount: 42,
    quotas: {
      studentSeatLimit: 600,
      storageLimitGb: 250,
      storageUsedGb: 94,
      smsMonthlyLimit: 12000,
      smsUsedThisMonth: 3200,
    },
    modules: {
      finance: true,
      library: false,
      parentPortal: true,
      sms: false,
      attendance: true,
    },
    uptimePct: 99.96,
    createdAt: "2025-05-04",
    lastUpdatedBy: "Dr. Julian Vance",
    lastUpdatedAt: "Dec 18, 2026 at 11:22 UTC",
    openErrorCount: 0,
  },
  {
    id: "ten_crestview_05",
    slug: "crestview-elementary",
    name: "Crestview Elementary",
    shortName: "Crestview",
    logoInitials: "CE",
    accentColor: "#4f17e3",
    customDomain: "crestview.scholarflow.app",
    plan: "Starter",
    status: "TRIAL",
    region: "us-east-1",
    institutionType: "Public Charter K-5",
    registrarEmail: "office@crestview.edu",
    adminName: "Dr. Elena Rostova",
    adminEmail: "e.rostova@crestview.edu",
    studentsCount: 210,
    teachersCount: 19,
    quotas: {
      studentSeatLimit: 300,
      storageLimitGb: 100,
      storageUsedGb: 18,
      smsMonthlyLimit: 5000,
      smsUsedThisMonth: 620,
    },
    modules: {
      finance: false,
      library: false,
      parentPortal: true,
      sms: false,
      attendance: true,
    },
    uptimePct: 100.0,
    createdAt: "2026-12-19",
    lastUpdatedBy: "Onboarding Bot",
    lastUpdatedAt: "Dec 24, 2026 at 16:40 UTC",
    openErrorCount: 0,
  },
  {
    id: "ten_northside_06",
    slug: "northside-prep",
    name: "Northside Prep Institute",
    shortName: "Northside Prep",
    logoInitials: "NP",
    accentColor: "#4c3400",
    customDomain: "portal.northsideprep.edu",
    plan: "Enterprise",
    status: "SUSPENDED",
    region: "us-east-1",
    institutionType: "Private Secondary",
    registrarEmail: "billing@northsideprep.edu",
    adminName: "Marcus Sterling",
    adminEmail: "m.sterling@northsideprep.edu",
    studentsCount: 1120,
    teachersCount: 84,
    quotas: {
      studentSeatLimit: 2500,
      storageLimitGb: 1000,
      storageUsedGb: 615,
      smsMonthlyLimit: 40000,
      smsUsedThisMonth: 0,
    },
    modules: {
      finance: false,
      library: false,
      parentPortal: false,
      sms: false,
      attendance: false,
    },
    uptimePct: 99.1,
    createdAt: "2024-03-11",
    lastUpdatedBy: "Billing Guard",
    lastUpdatedAt: "Dec 20, 2026 at 08:15 UTC",
    openErrorCount: 1,
  },
];

const INITIAL_LOGS: PlatformLogEntry[] = [
  {
    id: "log_01",
    traceId: "tr_991a4f8c",
    jobId: "job_88412_sms",
    tenantId: "ten_oakridge_01",
    tenantName: "Oakridge International Academy",
    timestamp: "00:44:18.204",
    statusCode: 502,
    severity: "ERROR",
    service: "SMS/Email Gateway",
    message:
      "Twilio emergency dispatch timed out after 5000ms (412 recipients queued)",
    payloadJson: JSON.stringify(
      {
        tenant_id: "ten_oakridge_01",
        channel: "sms_emergency",
        recipient_count: 412,
        attempt: 3,
      },
      null,
      2
    ),
    stackTrace: `GatewayTimeoutError: Upstream 502 after 5000ms
  at TwilioClient.dispatch (/srv/gw/twilio.ts:118)
  at QueueWorker.process (/srv/jobs/sms.ts:64)
  at async JobRunner.exec (/srv/core/runner.ts:41)`,
    status: "OPEN",
  },
  {
    id: "log_02",
    traceId: "tr_847c1b22",
    jobId: "job_88390_api",
    tenantId: "ten_accrastem_03",
    tenantName: "Accra STEM High School",
    timestamp: "00:39:02.881",
    statusCode: 429,
    severity: "WARN",
    service: "Core API",
    message:
      "Client CSV bulk import exceeded 120 req/min rate limit on /api/v1/students/import",
    payloadJson: JSON.stringify(
      {
        tenant_id: "ten_accrastem_03",
        endpoint: "/api/v1/students/import",
        burst_count: 148,
        window_sec: 60,
      },
      null,
      2
    ),
    stackTrace: `RateLimitWarning: Token bucket exhausted for tenant ten_accrastem_03
  at TenantThrottleMiddleware.invoke (/srv/api/throttle.cs:84)
  at Pipeline.next (/srv/api/host.cs:112)`,
    status: "OPEN",
  },
  {
    id: "log_03",
    traceId: "tr_732f9e10",
    jobId: "job_88351_db",
    tenantId: "ten_stmarys_02",
    tenantName: "St. Mary's Preparatory School",
    timestamp: "00:21:51.019",
    statusCode: 500,
    severity: "ERROR",
    service: "PostgreSQL",
    message:
      "Deadlock detected while recalculating term gradebook rollup for Year 10",
    payloadJson: JSON.stringify(
      {
        tenant_id: "ten_stmarys_02",
        table: "gradebook_rollups",
        term: "Term 2 — Lent",
        lock_wait_ms: 4200,
      },
      null,
      2
    ),
    stackTrace: `PostgresException (40P01): deadlock detected
  at GradebookRepository.RecalculateTermAsync (/srv/db/gradebook.cs:204)
  at Workers.GradeRollupHandler.Execute (/srv/workers/grades.cs:52)`,
    status: "OPEN",
  },
  {
    id: "log_04",
    traceId: "tr_610d3c44",
    jobId: "job_88304_cache",
    tenantId: "ten_northside_06",
    tenantName: "Northside Prep Institute",
    timestamp: "00:08:11.612",
    statusCode: 403,
    severity: "WARN",
    service: "Redis",
    message:
      "Session token rejected — tenant subscription status is SUSPENDED",
    payloadJson: JSON.stringify(
      {
        tenant_id: "ten_northside_06",
        actor: "m.sterling@northsideprep.edu",
        reason: "TENANT_SUSPENDED",
      },
      null,
      2
    ),
    stackTrace: `TenantAccessDeniedException: Workspace suspended due to overdue invoice
  at TenantSessionGuard.Validate (/srv/auth/guard.cs:73)`,
    status: "OPEN",
  },
  {
    id: "log_05",
    traceId: "tr_592b7a08",
    jobId: "job_88289_pdf",
    tenantId: "ten_oakridge_01",
    tenantName: "Oakridge International Academy",
    timestamp: "00:02:44.115",
    statusCode: 504,
    severity: "ERROR",
    service: "Workers",
    message:
      "Batch report-card PDF render exceeded 30s worker timeout for Grade 11 cohort",
    payloadJson: JSON.stringify(
      {
        tenant_id: "ten_oakridge_01",
        cohort: "Grade 11",
        documents: 240,
        worker_node: "wrk-us-west-04",
      },
      null,
      2
    ),
    stackTrace: `WorkerTimeoutException: Render job exceeded 30000ms threshold
  at ReportCardBatchWorker.RunAsync (/srv/workers/pdf.cs:142)`,
    status: "OPEN",
  },
];

const INITIAL_ALERTS: PlatformAlert[] = [
  {
    id: "alt_1",
    tenantId: "ten_oakridge_01",
    tenantName: "Oakridge International Academy",
    title: "SMS Gateway 502 spike on emergency broadcast",
    subtitle: "412 messages queued • Auto-retry scheduled",
    severity: "CRITICAL",
    timestampLabel: "14m ago",
  },
  {
    id: "alt_2",
    tenantId: "ten_accrastem_03",
    tenantName: "Accra STEM High School",
    title: "SMS & Storage quota above 88% threshold",
    subtitle: "438 / 500 GB storage • 23.4k / 25k SMS used",
    severity: "WARNING",
    timestampLabel: "41m ago",
  },
  {
    id: "alt_3",
    tenantId: "ten_northside_06",
    tenantName: "Northside Prep Institute",
    title: "Subscription suspended — webhook billing failed",
    subtitle: "Invoice #INV-90211 overdue by 14 days",
    severity: "CRITICAL",
    timestampLabel: "2h ago",
  },
  {
    id: "alt_4",
    tenantId: "ten_crestview_05",
    tenantName: "Crestview Elementary",
    title: "Trial workspace onboarding 85% complete",
    subtitle: "9 days remaining in Starter evaluation",
    severity: "INFO",
    timestampLabel: "5h ago",
  },
];

// Stateful stores so provisioning, flags, quotas, and job retries persist across routes
const superTenantStore: SuperAdminTenantRecord[] = INITIAL_TENANT_RECORDS.map(
  (t) => ({ ...t, quotas: { ...t.quotas }, modules: { ...t.modules } })
);
const logStore: PlatformLogEntry[] = INITIAL_LOGS.map((l) => ({ ...l }));
const serviceStore: PlatformServiceMetric[] = INITIAL_SERVICES.map((s) => ({
  ...s,
}));
const alertStore: PlatformAlert[] = INITIAL_ALERTS.map((a) => ({ ...a }));

function computeErrorCount(tenantId: string): number {
  return logStore.filter(
    (l) => l.tenantId === tenantId && l.status === "OPEN"
  ).length;
}

export const superAdminService = {
  async getOverview(): Promise<SuperAdminOverviewPayload> {
    await simulateLatency(160);
    const tenants = superTenantStore.map((t) => ({
      ...t,
      openErrorCount: computeErrorCount(t.id),
    }));

    const activeHealthy = tenants.filter((t) => t.status === "ACTIVE").length;
    const trialingCount = tenants.filter((t) => t.status === "TRIAL").length;
    const attentionNeeded = tenants.filter(
      (t) => t.status === "DEGRADED" || t.status === "SUSPENDED"
    ).length;

    return {
      kpis: {
        totalTenants: tenants.length,
        tenantsDeltaLabel: "+2 this month",
        activeHealthy,
        platformUptime: "99.94% uptime",
        trialingCount,
        avgTrialDaysLeft: 9,
        attentionNeeded,
        attentionSummary: "Webhook, quota & billing",
      },
      services: serviceStore.map((s) => ({ ...s })),
      alerts: alertStore.map((a) => ({ ...a })),
      tenants,
    };
  },

  async getTenantConfig(
    tenantId: string
  ): Promise<{
    tenant: SuperAdminTenantRecord;
    logs: PlatformLogEntry[];
  } | null> {
    await simulateLatency(140);
    const found = superTenantStore.find(
      (t) => t.id === tenantId || t.slug === tenantId
    );
    if (!found) return null;

    const logs = logStore
      .filter((l) => l.tenantId === found.id)
      .map((l) => ({ ...l }));

    return {
      tenant: {
        ...found,
        quotas: { ...found.quotas },
        modules: { ...found.modules },
        openErrorCount: computeErrorCount(found.id),
      },
      logs,
    };
  },

  async updateTenantFlags(
    tenantId: string,
    modules: TenantModuleFlags
  ): Promise<SuperAdminTenantRecord | null> {
    await simulateLatency(180);
    const idx = superTenantStore.findIndex((t) => t.id === tenantId);
    if (idx === -1) return null;

    superTenantStore[idx] = {
      ...superTenantStore[idx],
      modules: { ...modules },
      lastUpdatedBy: "Dr. Julian Vance",
      lastUpdatedAt: "Just now",
    };
    return { ...superTenantStore[idx] };
  },

  async updateTenantDomainAndBranding(
    tenantId: string,
    patch: {
      name: string;
      customDomain: string;
      accentColor: string;
      region: string;
      status: TenantHealthStatus;
    }
  ): Promise<SuperAdminTenantRecord | null> {
    await simulateLatency(180);
    const idx = superTenantStore.findIndex((t) => t.id === tenantId);
    if (idx === -1) return null;

    superTenantStore[idx] = {
      ...superTenantStore[idx],
      name: patch.name.trim() || superTenantStore[idx].name,
      customDomain: patch.customDomain.trim(),
      accentColor: patch.accentColor,
      region: patch.region,
      status: patch.status,
      lastUpdatedBy: "Dr. Julian Vance",
      lastUpdatedAt: "Just now",
    };

    // Keep live school tenantService synced
    await tenantService.updateTenant(tenantId, {
      name: superTenantStore[idx].name,
      accentColor: patch.accentColor,
    });

    return { ...superTenantStore[idx] };
  },

  async updateTenantQuotas(
    tenantId: string,
    quotas: Pick<
      TenantQuotas,
      "studentSeatLimit" | "storageLimitGb" | "smsMonthlyLimit"
    >
  ): Promise<SuperAdminTenantRecord | null> {
    await simulateLatency(180);
    const idx = superTenantStore.findIndex((t) => t.id === tenantId);
    if (idx === -1) return null;

    superTenantStore[idx] = {
      ...superTenantStore[idx],
      quotas: {
        ...superTenantStore[idx].quotas,
        ...quotas,
      },
      lastUpdatedBy: "Dr. Julian Vance",
      lastUpdatedAt: "Just now",
    };

    return { ...superTenantStore[idx] };
  },

  async provisionSchool(
    input: ProvisionSchoolInput
  ): Promise<SuperAdminTenantRecord> {
    // 1. Create live school tenant inside tenantService so /[new-slug] works immediately!
    const createdTenant = await tenantService.createTenant({
      name: input.name,
      slug: input.slug,
      academicYear: input.academicYear,
      currency: input.currency,
      contactEmail: input.registrarEmail,
    });

    // 2. Register full platform super-admin metadata
    const record: SuperAdminTenantRecord = {
      id: createdTenant.id,
      slug: createdTenant.slug,
      name: createdTenant.name,
      shortName: createdTenant.shortName,
      logoInitials: createdTenant.logoInitials,
      accentColor: createdTenant.accentColor,
      customDomain: `${createdTenant.slug}.scholarflow.edu`,
      plan: input.plan,
      status: input.plan === "Starter" ? "TRIAL" : "ACTIVE",
      region: input.region,
      institutionType: input.institutionType,
      registrarEmail: input.registrarEmail,
      adminName: input.adminName,
      adminEmail: input.adminEmail,
      studentsCount: 0,
      teachersCount: 1,
      quotas: {
        studentSeatLimit: input.studentSeatLimit,
        storageLimitGb: input.storageLimitGb,
        storageUsedGb: 2,
        smsMonthlyLimit: input.smsMonthlyLimit,
        smsUsedThisMonth: 0,
      },
      modules: { ...input.modules },
      uptimePct: 100.0,
      createdAt: new Date().toISOString().slice(0, 10),
      lastUpdatedBy: "Dr. Julian Vance",
      lastUpdatedAt: "Just now",
      openErrorCount: 0,
    };

    superTenantStore.unshift(record);

    alertStore.unshift({
      id: `alt_prov_${Date.now()}`,
      tenantId: record.id,
      tenantName: record.name,
      title: `New ${record.plan} tenant provisioned`,
      subtitle: `${record.customDomain} • Invite sent to ${record.adminEmail}`,
      severity: "INFO",
      timestampLabel: "Just now",
    });

    return { ...record };
  },

  async listLogs(filters?: {
    search?: string;
    tenantId?: string;
    severity?: "ALL" | PlatformLogSeverity;
    service?: string;
  }): Promise<PlatformLogEntry[]> {
    await simulateLatency(140);
    const q = filters?.search?.trim().toLowerCase() ?? "";
    return logStore
      .filter((log) => {
        if (filters?.tenantId && filters.tenantId !== "ALL" && log.tenantId !== filters.tenantId)
          return false;
        if (filters?.severity && filters.severity !== "ALL" && log.severity !== filters.severity)
          return false;
        if (filters?.service && filters.service !== "ALL" && log.service !== filters.service)
          return false;
        if (!q) return true;
        return (
          log.traceId.toLowerCase().includes(q) ||
          log.jobId.toLowerCase().includes(q) ||
          log.tenantName.toLowerCase().includes(q) ||
          log.service.toLowerCase().includes(q) ||
          log.message.toLowerCase().includes(q) ||
          String(log.statusCode).includes(q)
        );
      })
      .map((l) => ({ ...l }));
  },

  async retryJob(logId: string): Promise<PlatformLogEntry | null> {
    await simulateLatency(260);
    const idx = logStore.findIndex((l) => l.id === logId);
    if (idx === -1) return null;

    logStore[idx] = {
      ...logStore[idx],
      status: "RETRIED",
      message: `[Retried & Succeeded] ${logStore[idx].message}`,
    };

    // If SMS Gateway log was retried, mark service healthy
    if (logStore[idx].service === "SMS/Email Gateway") {
      const svcIdx = serviceStore.findIndex((s) => s.id === "svc_sms");
      if (svcIdx !== -1) {
        serviceStore[svcIdx] = {
          ...serviceStore[svcIdx],
          status: "HEALTHY",
          uptimePct: "99.42%",
          latencyLabel: "84ms queue",
          detail: "Queue recovered after manual retry",
        };
      }
    }

    return { ...logStore[idx] };
  },

  async ignoreLog(logId: string): Promise<PlatformLogEntry | null> {
    await simulateLatency(140);
    const idx = logStore.findIndex((l) => l.id === logId);
    if (idx === -1) return null;

    logStore[idx] = {
      ...logStore[idx],
      status: "IGNORED",
    };
    return { ...logStore[idx] };
  },
};
