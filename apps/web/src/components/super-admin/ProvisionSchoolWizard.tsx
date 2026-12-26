"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  Check,
  CheckCircle2,
  Cpu,
  Layers,
  ShieldCheck,
  UserPlus,
} from "lucide-react";
import {
  api,
  type ProvisionSchoolInput,
  type SuperAdminTenantRecord,
  type TenantModuleFlags,
  type TenantPlan,
} from "@/lib/api";
import { FAST_TRANSITION } from "@/components/motion/presets";
import { cn } from "@/lib/utils";

export interface ProvisionSchoolWizardProps {
  /** Compact mode renders cleanly inside a SlideOver drawer; full mode renders the 2-column page with Live Summary rail. */
  compact?: boolean;
  onProvisioned?: (created: SuperAdminTenantRecord) => void;
}

const PLAN_PRESETS: Record<
  TenantPlan,
  {
    price: string;
    seats: number;
    storageGb: number;
    smsLimit: number;
    tagline: string;
  }
> = {
  Starter: {
    price: "$249/mo",
    seats: 500,
    storageGb: 100,
    smsLimit: 5000,
    tagline: "Core directory, attendance, and parent portal for growing schools.",
  },
  Growth: {
    price: "$699/mo",
    seats: 2500,
    storageGb: 500,
    smsLimit: 25000,
    tagline: "Full academic suite, finance ledger, library, and automated SMS.",
  },
  Enterprise: {
    price: "$1,490/mo",
    seats: 10000,
    storageGb: 2000,
    smsLimit: 100000,
    tagline: "Dedicated region residency, SSO, custom domains, and SLA priority.",
  },
};

const STEPS = [
  { id: 1, label: "School Details", icon: Building2 },
  { id: 2, label: "Plan & Quotas", icon: Layers },
  { id: 3, label: "Modules", icon: Cpu },
  { id: 4, label: "Admin Account", icon: UserPlus },
] as const;

const MODULE_META: {
  key: keyof TenantModuleFlags;
  label: string;
  description: string;
}[] = [
  {
    key: "finance",
    label: "Finance",
    description: "Tuition invoicing, fee collection, and receipts.",
  },
  {
    key: "library",
    label: "Library",
    description: "ISBN catalog, check-out workflow, and overdue notices.",
  },
  {
    key: "parentPortal",
    label: "Parent Portal",
    description: "Family dashboard, report cards, news feed, and chat.",
  },
  {
    key: "sms",
    label: "SMS Gateway",
    description: "Real-time absence alerts and campus emergency broadcasts.",
  },
  {
    key: "attendance",
    label: "Attendance",
    description: "Daily roll call, tardy tracking, and compliance reports.",
  },
];

export function ProvisionSchoolWizard({
  compact = false,
  onProvisioned,
}: ProvisionSchoolWizardProps) {
  const router = useRouter();
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [name, setName] = useState("Crestview Preparatory Academy");
  const [slug, setSlug] = useState("crestview-prep");
  const [institutionType, setInstitutionType] = useState("K-12 Independent");
  const [region, setRegion] = useState("us-east-1");
  const [registrarEmail, setRegistrarEmail] = useState(
    "registrar@crestviewprep.edu"
  );
  const [academicYear, setAcademicYear] = useState("2026 / 2027");
  const [currency, setCurrency] = useState("USD");

  const [plan, setPlan] = useState<TenantPlan>("Growth");
  const [studentSeatLimit, setStudentSeatLimit] = useState(2500);
  const [storageLimitGb, setStorageLimitGb] = useState(500);
  const [smsMonthlyLimit, setSmsMonthlyLimit] = useState(25000);

  const [modules, setModules] = useState<TenantModuleFlags>({
    finance: true,
    library: true,
    parentPortal: true,
    sms: true,
    attendance: true,
  });

  const [adminName, setAdminName] = useState("Dr. Elena Rostova");
  const [adminEmail, setAdminEmail] = useState("e.rostova@crestviewprep.edu");

  const handleSelectPlan = (nextPlan: TenantPlan) => {
    setPlan(nextPlan);
    const preset = PLAN_PRESETS[nextPlan];
    setStudentSeatLimit(preset.seats);
    setStorageLimitGb(preset.storageGb);
    setSmsMonthlyLimit(preset.smsLimit);
  };

  const handleNameChange = (val: string) => {
    setName(val);
    const derived = val
      .toLowerCase()
      .replace(/[^a-z0-9\s-]/g, "")
      .trim()
      .replace(/\s+/g, "-")
      .slice(0, 28);
    if (derived) setSlug(derived);
  };

  const toggleModule = (key: keyof TenantModuleFlags) => {
    setModules((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handleProvision = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !slug.trim() || !adminEmail.trim()) {
      setError("Please fill in school name, subdomain slug, and admin email.");
      return;
    }
    setError(null);
    setSubmitting(true);
    try {
      const payload: ProvisionSchoolInput = {
        name: name.trim(),
        slug: slug.trim(),
        institutionType,
        region,
        registrarEmail: registrarEmail.trim(),
        academicYear,
        currency,
        plan,
        studentSeatLimit,
        storageLimitGb,
        smsMonthlyLimit,
        modules,
        adminName: adminName.trim(),
        adminEmail: adminEmail.trim(),
      };
      const created = await api.superAdmin.provisionSchool(payload);
      if (onProvisioned) {
        onProvisioned(created);
      } else {
        router.push(`/super-admin/tenants/${created.id}`);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const activeModuleLabels = MODULE_META.filter((m) => modules[m.key]).map(
    (m) => m.label
  );

  return (
    <div
      className={cn(
        "grid gap-6 items-start",
        compact ? "grid-cols-1" : "grid-cols-1 xl:grid-cols-12"
      )}
    >
      {/* Main Form Column */}
      <div className={cn(!compact && "xl:col-span-8", "space-y-6")}>
        {/* 4-Step Pill Stepper (Stitch-inspired) */}
        <div className="bg-surface-container-lowest rounded-card-lg p-3 shadow-ambient flex flex-wrap gap-2">
          {STEPS.map((s) => {
            const active = step === s.id;
            const completed = step > s.id;
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => setStep(s.id)}
                className={cn(
                  "flex items-center gap-2 px-3.5 py-2 rounded-full text-xs font-bold transition-all",
                  active
                    ? "bg-primary-gradient text-on-primary shadow-sm"
                    : completed
                    ? "bg-primary-fixed/60 text-on-primary-fixed"
                    : "text-on-surface-variant hover:bg-surface-container-low"
                )}
              >
                <span
                  className={cn(
                    "w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-extrabold",
                    active
                      ? "bg-white/20 text-on-primary"
                      : completed
                      ? "bg-primary text-on-primary"
                      : "bg-surface-container text-on-surface-variant"
                  )}
                >
                  {completed ? <Check className="w-3 h-3" /> : s.id}
                </span>
                <span>{s.label}</span>
              </button>
            );
          })}
        </div>

        {/* Step Content Card */}
        <form
          onSubmit={handleProvision}
          className="bg-surface-container-lowest rounded-card-lg p-6 sm:p-8 shadow-ambient space-y-6"
        >
          {error && (
            <div className="p-3.5 rounded-xl bg-error-container text-on-error-container text-xs font-bold">
              {error}
            </div>
          )}

          {step === 1 && (
            <motion.div
              key="step1"
              initial={{ opacity: 0, x: 8 }}
              animate={{ opacity: 1, x: 0 }}
              transition={FAST_TRANSITION}
              className="space-y-5"
            >
              <div>
                <h2 className="text-lg font-extrabold text-on-surface">
                  1. School Details &amp; Subdomain Slug
                </h2>
                <p className="text-xs text-on-surface-variant mt-1">
                  Define the institution identity, isolated subdomain endpoint,
                  and primary hosting region.
                </p>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-on-surface mb-1.5">
                    Official School Name
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => handleNameChange(e.target.value)}
                    placeholder="e.g., Crestview Preparatory Academy"
                    className="w-full px-4 py-3 rounded-xl bg-surface-container text-sm font-medium text-on-surface focus:outline-none focus:bg-surface-container-lowest focus:ring-2 focus:ring-primary/25 transition-all"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-xs font-bold text-on-surface">
                      Subdomain Slug
                    </label>
                    <span className="inline-flex items-center gap-1 text-[10px] font-extrabold text-success bg-success-container px-2.5 py-0.5 rounded-full">
                      <CheckCircle2 className="w-3 h-3" />
                      Available
                    </span>
                  </div>
                  <div className="flex items-center rounded-xl bg-surface-container focus-within:bg-surface-container-lowest focus-within:ring-2 focus-within:ring-primary/25 overflow-hidden transition-all">
                    <input
                      type="text"
                      required
                      value={slug}
                      onChange={(e) =>
                        setSlug(
                          e.target.value
                            .toLowerCase()
                            .replace(/[^a-z0-9-]/g, "")
                        )
                      }
                      className="flex-1 px-4 py-3 bg-transparent text-sm font-semibold text-on-surface focus:outline-none"
                    />
                    <span className="px-4 py-3 bg-surface-container-high text-xs font-bold text-on-surface-variant">
                      .scholarflow.edu
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-on-surface mb-1.5">
                      Institution Type
                    </label>
                    <select
                      value={institutionType}
                      onChange={(e) => setInstitutionType(e.target.value)}
                      className="w-full px-4 py-3 rounded-xl bg-surface-container text-sm font-medium text-on-surface focus:outline-none focus:bg-surface-container-lowest focus:ring-2 focus:ring-primary/25"
                    >
                      <option>K-12 Independent</option>
                      <option>Preparatory Academy</option>
                      <option>STEM Secondary</option>
                      <option>Public Charter District</option>
                      <option>International Baccalaureate</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-on-surface mb-1.5">
                      Data Residency Region
                    </label>
                    <select
                      value={region}
                      onChange={(e) => setRegion(e.target.value)}
                      className="w-full px-4 py-3 rounded-xl bg-surface-container text-sm font-medium text-on-surface focus:outline-none focus:bg-surface-container-lowest focus:ring-2 focus:ring-primary/25"
                    >
                      <option value="us-east-1">US-East (Virginia)</option>
                      <option value="us-west-2">US-West (Oregon)</option>
                      <option value="eu-west-2">EU-West (London)</option>
                      <option value="eu-central-1">EU-Central (Frankfurt)</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-on-surface mb-1.5">
                      Registrar Contact Email
                    </label>
                    <input
                      type="email"
                      required
                      value={registrarEmail}
                      onChange={(e) => setRegistrarEmail(e.target.value)}
                      className="w-full px-4 py-3 rounded-xl bg-surface-container text-sm font-medium text-on-surface focus:outline-none focus:bg-surface-container-lowest focus:ring-2 focus:ring-primary/25"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-on-surface mb-1.5">
                      Initial Academic Cycle &amp; Currency
                    </label>
                    <div className="grid grid-cols-3 gap-2">
                      <select
                        value={academicYear}
                        onChange={(e) => setAcademicYear(e.target.value)}
                        className="col-span-2 px-3 py-3 rounded-xl bg-surface-container text-xs font-semibold text-on-surface focus:outline-none focus:ring-2 focus:ring-primary/25"
                      >
                        <option>2026 / 2027</option>
                        <option>2027 / 2028</option>
                      </select>
                      <select
                        value={currency}
                        onChange={(e) => setCurrency(e.target.value)}
                        className="px-2.5 py-3 rounded-xl bg-surface-container text-xs font-bold text-on-surface focus:outline-none focus:ring-2 focus:ring-primary/25"
                      >
                        <option>USD</option>
                        <option>GBP</option>
                        <option>EUR</option>
                        <option>GHS</option>
                      </select>
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          )}

          {step === 2 && (
            <motion.div
              key="step2"
              initial={{ opacity: 0, x: 8 }}
              animate={{ opacity: 1, x: 0 }}
              transition={FAST_TRANSITION}
              className="space-y-6"
            >
              <div>
                <h2 className="text-lg font-extrabold text-on-surface">
                  2. Subscription Tier &amp; Resource Quotas
                </h2>
                <p className="text-xs text-on-surface-variant mt-1">
                  Choose a billing plan and tune seat, storage, and messaging
                  limits.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                {(["Starter", "Growth", "Enterprise"] as const).map((tier) => {
                  const preset = PLAN_PRESETS[tier];
                  const selected = plan === tier;
                  return (
                    <button
                      key={tier}
                      type="button"
                      onClick={() => handleSelectPlan(tier)}
                      className={cn(
                        "p-4 rounded-2xl text-left transition-all space-y-2",
                        selected
                          ? "bg-primary-fixed/65 ring-2 ring-primary shadow-ambient"
                          : "bg-surface-container-low hover:bg-surface-container"
                      )}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-extrabold text-on-surface">
                          {tier}
                        </span>
                        <span className="text-xs font-black text-primary">
                          {preset.price}
                        </span>
                      </div>
                      <p className="text-[11px] text-on-surface-variant leading-relaxed">
                        {preset.tagline}
                      </p>
                    </button>
                  );
                })}
              </div>

              <div className="space-y-4 pt-2">
                <div>
                  <div className="flex justify-between text-xs font-bold mb-1.5">
                    <span className="text-on-surface">Student Seat Quota</span>
                    <span className="text-primary">
                      {studentSeatLimit.toLocaleString()} seats
                    </span>
                  </div>
                  <input
                    type="range"
                    min={200}
                    max={10000}
                    step={100}
                    value={studentSeatLimit}
                    onChange={(e) => setStudentSeatLimit(Number(e.target.value))}
                    className="w-full accent-primary"
                  />
                </div>

                <div>
                  <div className="flex justify-between text-xs font-bold mb-1.5">
                    <span className="text-on-surface">
                      Document &amp; Media Storage
                    </span>
                    <span className="text-primary">{storageLimitGb} GB</span>
                  </div>
                  <input
                    type="range"
                    min={50}
                    max={2500}
                    step={50}
                    value={storageLimitGb}
                    onChange={(e) => setStorageLimitGb(Number(e.target.value))}
                    className="w-full accent-primary"
                  />
                </div>

                <div>
                  <div className="flex justify-between text-xs font-bold mb-1.5">
                    <span className="text-on-surface">Monthly SMS Cap</span>
                    <span className="text-primary">
                      {smsMonthlyLimit.toLocaleString()} SMS/mo
                    </span>
                  </div>
                  <input
                    type="range"
                    min={2000}
                    max={100000}
                    step={1000}
                    value={smsMonthlyLimit}
                    onChange={(e) => setSmsMonthlyLimit(Number(e.target.value))}
                    className="w-full accent-primary"
                  />
                </div>
              </div>
            </motion.div>
          )}

          {step === 3 && (
            <motion.div
              key="step3"
              initial={{ opacity: 0, x: 8 }}
              animate={{ opacity: 1, x: 0 }}
              transition={FAST_TRANSITION}
              className="space-y-5"
            >
              <div>
                <h2 className="text-lg font-extrabold text-on-surface">
                  3. Core Module Entitlements
                </h2>
                <p className="text-xs text-on-surface-variant mt-1">
                  Enable or restrict ScholarFlow modules for this workspace.
                  Flags can be toggled live anytime after provisioning.
                </p>
              </div>

              <div className="space-y-2.5">
                {MODULE_META.map((mod) => {
                  const enabled = modules[mod.key];
                  return (
                    <div
                      key={mod.key}
                      className="p-4 rounded-2xl bg-surface-container-low flex items-center justify-between gap-4"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-on-surface">
                          {mod.label}
                        </p>
                        <p className="text-xs text-on-surface-variant mt-0.5">
                          {mod.description}
                        </p>
                      </div>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={enabled}
                        onClick={() => toggleModule(mod.key)}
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
            </motion.div>
          )}

          {step === 4 && (
            <motion.div
              key="step4"
              initial={{ opacity: 0, x: 8 }}
              animate={{ opacity: 1, x: 0 }}
              transition={FAST_TRANSITION}
              className="space-y-5"
            >
              <div>
                <h2 className="text-lg font-extrabold text-on-surface">
                  4. Initial School Administrator
                </h2>
                <p className="text-xs text-on-surface-variant mt-1">
                  We will send a secure onboarding magic link and seed the
                  tenant schema in{" "}
                  <span className="font-bold text-primary">{region}</span>.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-on-surface mb-1.5">
                    Administrator Full Name
                  </label>
                  <input
                    type="text"
                    required
                    value={adminName}
                    onChange={(e) => setAdminName(e.target.value)}
                    className="w-full px-4 py-3 rounded-xl bg-surface-container text-sm font-medium text-on-surface focus:outline-none focus:bg-surface-container-lowest focus:ring-2 focus:ring-primary/25"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-on-surface mb-1.5">
                    Administrator Email
                  </label>
                  <input
                    type="email"
                    required
                    value={adminEmail}
                    onChange={(e) => setAdminEmail(e.target.value)}
                    className="w-full px-4 py-3 rounded-xl bg-surface-container text-sm font-medium text-on-surface focus:outline-none focus:bg-surface-container-lowest focus:ring-2 focus:ring-primary/25"
                  />
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-primary-fixed/40 flex items-start gap-3">
                <ShieldCheck className="w-5 h-5 text-primary shrink-0 mt-0.5" />
                <div className="text-xs text-on-primary-fixed space-y-1">
                  <p className="font-bold">Isolated Tenant Provisioning</p>
                  <p className="opacity-85">
                    Creates a live route at{" "}
                    <code className="font-bold">/{slug}</code> registered in{" "}
                    <code>tenantService</code> and immediately available for
                    Support Impersonation.
                  </p>
                </div>
              </div>
            </motion.div>
          )}

          {/* Footer Stepper Controls */}
          <div className="pt-4 border-t border-outline-variant/20 flex items-center justify-between gap-3">
            {step > 1 ? (
              <button
                type="button"
                onClick={() => setStep((s) => (s - 1) as 1 | 2 | 3 | 4)}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-surface-container hover:bg-surface-container-high text-xs font-bold text-on-surface transition-colors"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Previous</span>
              </button>
            ) : (
              <div />
            )}

            {step < 4 ? (
              <button
                type="button"
                onClick={() => setStep((s) => (s + 1) as 1 | 2 | 3 | 4)}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-primary-gradient text-on-primary text-xs font-extrabold shadow-floating hover:opacity-95 active:scale-95 transition-all"
              >
                <span>
                  Continue to{" "}
                  {STEPS.find((s) => s.id === step + 1)?.label ?? "Next"}
                </span>
                <ArrowRight className="w-4 h-4" />
              </button>
            ) : (
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-secondary-container hover:bg-secondary-container/90 text-on-secondary text-xs font-extrabold shadow-lg shadow-secondary-container/25 disabled:opacity-50 active:scale-95 transition-all"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>
                  {submitting ? "Provisioning Workspace..." : "Provision School Tenant"}
                </span>
              </button>
            )}
          </div>
        </form>
      </div>

      {/* Live Summary Rail (Stitch-inspired, shown on right on full page or compact below) */}
      <aside className={cn(!compact && "xl:col-span-4 xl:sticky xl:top-24")}>
        <div className="bg-surface-container-lowest rounded-card-lg p-6 shadow-ambient space-y-5">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-extrabold text-on-surface">
              Live Summary
            </h3>
            <span className="px-2.5 py-1 rounded-full bg-secondary-fixed text-on-secondary-fixed text-[10px] font-extrabold uppercase tracking-wider">
              Draft
            </span>
          </div>

          <div className="space-y-1">
            <p className="text-[10px] font-bold uppercase tracking-wider text-on-surface-variant">
              Institution &amp; Endpoint
            </p>
            <p className="text-sm font-extrabold text-on-surface">
              {name || "Untitled School"}
            </p>
            <p className="text-xs font-semibold text-primary">
              {slug || "school"}.scholarflow.edu
            </p>
            <p className="text-[11px] text-on-surface-variant">
              {institutionType} • {region}
            </p>
          </div>

          <div className="h-px bg-outline-variant/20" />

          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <p className="text-[10px] font-bold uppercase tracking-wider text-on-surface-variant">
                Subscription Tier
              </p>
              <span className="px-2.5 py-0.5 rounded-full bg-primary-fixed text-on-primary-fixed text-[11px] font-extrabold">
                {plan} • {PLAN_PRESETS[plan].price}
              </span>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div className="p-2.5 rounded-xl bg-surface-container-low">
                <p className="text-[10px] text-on-surface-variant">Seats</p>
                <p className="text-xs font-extrabold text-on-surface mt-0.5">
                  {studentSeatLimit.toLocaleString()}
                </p>
              </div>
              <div className="p-2.5 rounded-xl bg-surface-container-low">
                <p className="text-[10px] text-on-surface-variant">Storage</p>
                <p className="text-xs font-extrabold text-on-surface mt-0.5">
                  {storageLimitGb} GB
                </p>
              </div>
              <div className="p-2.5 rounded-xl bg-surface-container-low">
                <p className="text-[10px] text-on-surface-variant">SMS/mo</p>
                <p className="text-xs font-extrabold text-on-surface mt-0.5">
                  {(smsMonthlyLimit / 1000).toFixed(0)}k
                </p>
              </div>
            </div>
          </div>

          <div className="h-px bg-outline-variant/20" />

          <div className="space-y-2">
            <p className="text-[10px] font-bold uppercase tracking-wider text-on-surface-variant">
              Enabled Modules ({activeModuleLabels.length}/5)
            </p>
            <div className="flex flex-wrap gap-1.5">
              {activeModuleLabels.length === 0 ? (
                <span className="text-xs text-outline">None selected</span>
              ) : (
                activeModuleLabels.map((lbl) => (
                  <span
                    key={lbl}
                    className="px-2.5 py-1 rounded-full bg-surface-container text-[11px] font-bold text-on-surface"
                  >
                    {lbl}
                  </span>
                ))
              )}
            </div>
          </div>

          <div className="h-px bg-outline-variant/20" />

          <div className="space-y-0.5">
            <p className="text-[10px] font-bold uppercase tracking-wider text-on-surface-variant">
              Initial School Admin
            </p>
            <p className="text-xs font-bold text-on-surface">{adminName}</p>
            <p className="text-[11px] text-on-surface-variant">{adminEmail}</p>
          </div>
        </div>
      </aside>
    </div>
  );
}
