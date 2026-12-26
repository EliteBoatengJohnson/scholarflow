"use client";

import { useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Building2,
  Calendar,
  Check,
  CheckCircle2,
  ImagePlus,
  Loader2,
  Palette,
  RotateCcw,
  Shield,
  ShieldCheck,
  User,
} from "lucide-react";
import { useTenant } from "@/contexts/TenantProvider";
import { FadeIn, PageTransition } from "@/components/motion";
import { FAST_TRANSITION } from "@/components/motion/presets";
import { api } from "@/lib/api";
import { cn } from "@/lib/utils";

type SettingsTab = "school" | "branding" | "roles" | "academic" | "account";

const TABS: { id: SettingsTab; label: string; icon: typeof Building2 }[] = [
  { id: "school", label: "School Profile", icon: Building2 },
  { id: "branding", label: "Tenant Branding", icon: Palette },
  { id: "roles", label: "Roles & Permissions", icon: Shield },
  { id: "academic", label: "Academic Year", icon: Calendar },
  { id: "account", label: "Account", icon: User },
];

const ACCENT_SWATCHES = [
  { label: "Institutional Indigo", hex: "#3800b0" },
  { label: "Royal Violet", hex: "#4f17e3" },
  { label: "Academic Cobalt", hex: "#1d4ed8" },
  { label: "Emerald Scholar", hex: "#047857" },
  { label: "Burnt Ochre", hex: "#994700" },
];

const INITIAL_ROLES = [
  {
    role: "SuperAdmin",
    description: "Full multitenant configuration, billing, and RBAC control",
    students: true,
    grades: true,
    finance: true,
    settings: true,
  },
  {
    role: "SchoolAdmin",
    description: "Campus operations, admissions, faculty & fee management",
    students: true,
    grades: true,
    finance: true,
    settings: false,
  },
  {
    role: "Teacher",
    description: "Assigned classes, roll call, gradebook & curriculum units",
    students: true,
    grades: true,
    finance: false,
    settings: false,
  },
  {
    role: "Parent",
    description: "Linked child attendance, report cards & fee payment portal",
    students: false,
    grades: true,
    finance: true,
    settings: false,
  },
];

export function SettingsProfileView() {
  const { tenant, updateTenant } = useTenant();
  const logoInputRef = useRef<HTMLInputElement>(null);

  const [activeTab, setActiveTab] = useState<SettingsTab>("school");

  // School Profile & Academic Year & Branding state (synced with active TenantProvider!)
  const [name, setName] = useState(tenant.name);
  const [shortName, setShortName] = useState(tenant.shortName);
  const [motto, setMotto] = useState(tenant.motto);
  const [address, setAddress] = useState(tenant.address);
  const [contactEmail, setContactEmail] = useState(tenant.contactEmail);
  const [contactPhone, setContactPhone] = useState(tenant.contactPhone);

  const [logoUrl, setLogoUrl] = useState<string | undefined>(tenant.logoUrl);
  const [logoInitials, setLogoInitials] = useState(tenant.logoInitials);
  const [accentColor, setAccentColor] = useState(tenant.accentColor);

  const [academicYear, setAcademicYear] = useState(tenant.academicYear);
  const [currentTerm, setCurrentTerm] = useState(tenant.currentTerm);
  const [currency, setCurrency] = useState(tenant.currency);
  const [timezone, setTimezone] = useState(tenant.timezone);

  // Roles matrix state
  const [roles, setRoles] = useState(INITIAL_ROLES);

  // Account & Notification Preferences state
  const [adminFullName, setAdminFullName] = useState("Alex Rivers");
  const [adminTitle, setAdminTitle] = useState("Head Administrator");
  const [adminEmail, setAdminEmail] = useState(tenant.contactEmail);
  const [adminPhone, setAdminPhone] = useState(tenant.contactPhone);
  const [twoFactorEnabled, setTwoFactorEnabled] = useState(true);
  const [notifPrefs, setNotifPrefs] = useState({
    enrollment: true,
    overdueFees: false,
    facultyBroadcasts: true,
  });

  const [isSaving, setIsSaving] = useState(false);
  const [savedToast, setSavedToast] = useState<string | null>(null);

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !file.type.startsWith("image/")) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setLogoUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleReset = () => {
    setName(tenant.name);
    setShortName(tenant.shortName);
    setMotto(tenant.motto);
    setAddress(tenant.address);
    setContactEmail(tenant.contactEmail);
    setContactPhone(tenant.contactPhone);
    setLogoUrl(tenant.logoUrl);
    setLogoInitials(tenant.logoInitials);
    setAccentColor(tenant.accentColor);
    setAcademicYear(tenant.academicYear);
    setCurrentTerm(tenant.currentTerm);
    setCurrency(tenant.currency);
    setTimezone(tenant.timezone);
  };

  const handleSaveChanges = async (e?: React.FormEvent) => {
    e?.preventDefault();
    setIsSaving(true);
    try {
      const patch = {
        name: name.trim() || tenant.name,
        shortName: shortName.trim() || tenant.shortName,
        motto: motto.trim(),
        address: address.trim(),
        contactEmail: contactEmail.trim(),
        contactPhone: contactPhone.trim(),
        logoUrl,
        logoInitials:
          logoInitials.trim().slice(0, 3).toUpperCase() || tenant.logoInitials,
        accentColor,
        academicYear,
        currentTerm,
        currency,
        timezone,
      };

      await api.tenants.updateTenant(tenant.id, patch);
      // Immediately push changes live into TenantProvider (header, sidebar, switcher, footer)
      updateTenant(patch);

      setSavedToast("Settings saved and synced live across your workspace.");
      setTimeout(() => setSavedToast(null), 3000);
    } finally {
      setIsSaving(false);
    }
  };

  const toggleRolePermission = (
    roleName: string,
    perm: "students" | "grades" | "finance" | "settings"
  ) => {
    setRoles((prev) =>
      prev.map((r) =>
        r.role === roleName ? { ...r, [perm]: !r[perm] } : r
      )
    );
  };

  return (
    <PageTransition className="max-w-6xl mx-auto space-y-8">
      {/* Header (Matches Stitch #20) */}
      <FadeIn>
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h1 className="text-3xl sm:text-4xl font-extrabold text-primary tracking-tight">
              Settings & Profile
            </h1>
            <p className="text-on-surface-variant font-medium mt-1">
              Manage institutional presence, branding, security, and academic
              preferences for {tenant.name}.
            </p>
          </div>

          <AnimatePresence>
            {savedToast && (
              <motion.div
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={FAST_TRANSITION}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-pill bg-success-container text-on-success-container text-xs font-bold shadow-sm"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>{savedToast}</span>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </FadeIn>

      {/* 12-Col Settings Layout: Vertical Pill Rail (3 cols) + Content (9 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <nav
          aria-label="Settings sections"
          className="lg:col-span-3 flex lg:flex-col gap-2 overflow-x-auto pb-2 lg:pb-0"
        >
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={cn(
                  "flex items-center gap-3 px-5 py-3.5 rounded-pill text-sm transition-all whitespace-nowrap shrink-0",
                  active
                    ? "bg-primary text-on-primary font-bold shadow-md shadow-primary/15"
                    : "text-on-surface-variant font-medium hover:bg-surface-container"
                )}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </nav>

        <form onSubmit={handleSaveChanges} className="lg:col-span-9 space-y-6">
          <AnimatePresence mode="wait">
            {/* 1. SCHOOL PROFILE */}
            {activeTab === "school" && (
              <motion.section
                key="tab-school"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={FAST_TRANSITION}
                className="bg-surface-container-lowest rounded-3xl p-6 sm:p-8 shadow-ambient space-y-6"
              >
                <div>
                  <h2 className="text-xl font-extrabold text-primary">
                    School Profile
                  </h2>
                  <p className="text-xs text-on-surface-variant mt-1">
                    Updates the institution name, motto, and contact metadata
                    displayed across the portal.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div>
                    <label className="block text-[10px] font-extrabold uppercase tracking-widest text-on-surface-variant mb-1.5">
                      Institution Full Name
                    </label>
                    <input
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className="w-full px-4 py-3 rounded-2xl bg-surface-container text-sm font-semibold text-on-surface focus:bg-surface-container-lowest focus:ring-2 focus:ring-primary/25 outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-extrabold uppercase tracking-widest text-on-surface-variant mb-1.5">
                      Short Name (Header & Switcher)
                    </label>
                    <input
                      required
                      value={shortName}
                      onChange={(e) => setShortName(e.target.value)}
                      className="w-full px-4 py-3 rounded-2xl bg-surface-container text-sm font-semibold text-on-surface focus:bg-surface-container-lowest focus:ring-2 focus:ring-primary/25 outline-none"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-[10px] font-extrabold uppercase tracking-widest text-on-surface-variant mb-1.5">
                      School Motto
                    </label>
                    <input
                      value={motto}
                      onChange={(e) => setMotto(e.target.value)}
                      className="w-full px-4 py-3 rounded-2xl bg-surface-container text-sm font-medium text-on-surface focus:bg-surface-container-lowest focus:ring-2 focus:ring-primary/25 outline-none"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-[10px] font-extrabold uppercase tracking-widest text-on-surface-variant mb-1.5">
                      Campus Address
                    </label>
                    <textarea
                      rows={2}
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      className="w-full px-4 py-3 rounded-2xl bg-surface-container text-sm font-medium text-on-surface focus:bg-surface-container-lowest focus:ring-2 focus:ring-primary/25 outline-none resize-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-extrabold uppercase tracking-widest text-on-surface-variant mb-1.5">
                      Official Contact Email
                    </label>
                    <input
                      type="email"
                      value={contactEmail}
                      onChange={(e) => setContactEmail(e.target.value)}
                      className="w-full px-4 py-3 rounded-2xl bg-surface-container text-sm font-medium text-on-surface focus:bg-surface-container-lowest focus:ring-2 focus:ring-primary/25 outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-extrabold uppercase tracking-widest text-on-surface-variant mb-1.5">
                      Main Office Phone
                    </label>
                    <input
                      value={contactPhone}
                      onChange={(e) => setContactPhone(e.target.value)}
                      className="w-full px-4 py-3 rounded-2xl bg-surface-container text-sm font-medium text-on-surface focus:bg-surface-container-lowest focus:ring-2 focus:ring-primary/25 outline-none"
                    />
                  </div>
                </div>
              </motion.section>
            )}

            {/* 2. TENANT BRANDING */}
            {activeTab === "branding" && (
              <motion.section
                key="tab-branding"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={FAST_TRANSITION}
                className="bg-surface-container-lowest rounded-3xl p-6 sm:p-8 shadow-ambient space-y-6"
              >
                <div>
                  <h2 className="text-xl font-extrabold text-primary">
                    Tenant Branding
                  </h2>
                  <p className="text-xs text-on-surface-variant mt-1">
                    Customize institution logo, monogram initials, and brand
                    accent synced live to the navigation shell.
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
                  {/* Logo Uploader */}
                  <div className="border-2 border-dashed border-outline-variant/60 rounded-3xl p-6 flex flex-col items-center justify-center text-center gap-3 bg-surface-container-low/40">
                    <input
                      ref={logoInputRef}
                      type="file"
                      accept="image/*"
                      onChange={handleLogoUpload}
                      className="hidden"
                    />
                    <div className="w-16 h-16 rounded-2xl bg-primary-gradient text-on-primary flex items-center justify-center text-xl font-extrabold overflow-hidden shadow-md">
                      {logoUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={logoUrl}
                          alt="Tenant logo preview"
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        logoInitials
                      )}
                    </div>
                    <div>
                      <p className="text-sm font-bold text-primary">
                        Institution Logo
                      </p>
                      <p className="text-[11px] text-on-surface-variant">
                        SVG, PNG or JPG (Max 2MB)
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => logoInputRef.current?.click()}
                        className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-secondary hover:underline"
                      >
                        <ImagePlus className="w-3.5 h-3.5" />
                        <span>Change Logo</span>
                      </button>
                      {logoUrl && (
                        <button
                          type="button"
                          onClick={() => setLogoUrl(undefined)}
                          className="text-xs font-bold text-on-surface-variant hover:text-error"
                        >
                          Remove
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Initials & Accent Swatch */}
                  <div className="space-y-5">
                    <div>
                      <label className="block text-[10px] font-extrabold uppercase tracking-widest text-on-surface-variant mb-1.5">
                        Logo Initials (Fallback Badge)
                      </label>
                      <input
                        maxLength={3}
                        value={logoInitials}
                        onChange={(e) =>
                          setLogoInitials(e.target.value.toUpperCase())
                        }
                        className="w-28 px-4 py-2.5 rounded-2xl bg-surface-container text-sm font-extrabold uppercase tracking-widest text-primary outline-none focus:ring-2 focus:ring-primary/25"
                      />
                    </div>

                    <div>
                      <p className="text-[10px] font-extrabold uppercase tracking-widest text-on-surface-variant mb-2.5">
                        Primary Accent Preset
                      </p>
                      <div className="flex flex-wrap gap-2.5">
                        {ACCENT_SWATCHES.map((swatch) => {
                          const selected =
                            accentColor.toLowerCase() ===
                            swatch.hex.toLowerCase();
                          return (
                            <button
                              key={swatch.hex}
                              type="button"
                              title={swatch.label}
                              onClick={() => setAccentColor(swatch.hex)}
                              style={{ backgroundColor: swatch.hex }}
                              className={cn(
                                "w-10 h-10 rounded-full flex items-center justify-center text-white transition-transform",
                                selected && "ring-4 ring-primary-fixed scale-110"
                              )}
                            >
                              {selected && <Check className="w-4 h-4" />}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                </div>
              </motion.section>
            )}

            {/* 3. ROLES & PERMISSIONS */}
            {activeTab === "roles" && (
              <motion.section
                key="tab-roles"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={FAST_TRANSITION}
                className="bg-surface-container-lowest rounded-3xl p-6 sm:p-8 shadow-ambient space-y-6"
              >
                <div>
                  <h2 className="text-xl font-extrabold text-primary">
                    Roles & Permissions
                  </h2>
                  <p className="text-xs text-on-surface-variant mt-1">
                    Tenant-isolated role access matrix aligned with ASP.NET Core
                    JWT policies.
                  </p>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-surface-container-low">
                        <th className="py-3.5 px-4 text-[10px] font-extrabold uppercase tracking-widest text-on-surface-variant rounded-l-xl">
                          Role
                        </th>
                        <th className="py-3.5 px-4 text-center text-[10px] font-extrabold uppercase tracking-widest text-on-surface-variant">
                          Students
                        </th>
                        <th className="py-3.5 px-4 text-center text-[10px] font-extrabold uppercase tracking-widest text-on-surface-variant">
                          Grades
                        </th>
                        <th className="py-3.5 px-4 text-center text-[10px] font-extrabold uppercase tracking-widest text-on-surface-variant">
                          Finance
                        </th>
                        <th className="py-3.5 px-4 text-center text-[10px] font-extrabold uppercase tracking-widest text-on-surface-variant rounded-r-xl">
                          Settings
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-surface-container-low">
                      {roles.map((r) => (
                        <tr key={r.role}>
                          <td className="py-4 px-4">
                            <p className="text-sm font-extrabold text-on-surface">
                              {r.role}
                            </p>
                            <p className="text-xs text-on-surface-variant">
                              {r.description}
                            </p>
                          </td>
                          {(
                            ["students", "grades", "finance", "settings"] as const
                          ).map((perm) => (
                            <td key={perm} className="py-4 px-4 text-center">
                              <button
                                type="button"
                                onClick={() =>
                                  toggleRolePermission(r.role, perm)
                                }
                                aria-label={`Toggle ${perm} permission for ${r.role}`}
                                className={cn(
                                  "w-7 h-7 rounded-lg inline-flex items-center justify-center transition-colors",
                                  r[perm]
                                    ? "bg-primary text-on-primary"
                                    : "bg-surface-container text-outline"
                                )}
                              >
                                {r[perm] ? (
                                  <Check className="w-4 h-4" />
                                ) : (
                                  <span className="w-2 h-0.5 bg-outline/50 rounded" />
                                )}
                              </button>
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </motion.section>
            )}

            {/* 4. ACADEMIC YEAR */}
            {activeTab === "academic" && (
              <motion.section
                key="tab-academic"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={FAST_TRANSITION}
                className="bg-surface-container-lowest rounded-3xl p-6 sm:p-8 shadow-ambient space-y-6"
              >
                <div>
                  <h2 className="text-xl font-extrabold text-primary">
                    Academic Year & Localization
                  </h2>
                  <p className="text-xs text-on-surface-variant mt-1">
                    Controls the active academic cycle, term labels, billing
                    currency, and campus timezone across all views.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div>
                    <label className="block text-[10px] font-extrabold uppercase tracking-widest text-on-surface-variant mb-1.5">
                      Academic Year
                    </label>
                    <select
                      value={academicYear}
                      onChange={(e) => setAcademicYear(e.target.value)}
                      className="w-full px-4 py-3 rounded-2xl bg-surface-container text-sm font-bold text-on-surface outline-none"
                    >
                      <option value="2026 / 2027">2026 / 2027</option>
                      <option value="2025 / 2026">2025 / 2026</option>
                      <option value="2027 / 2028">2027 / 2028</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-[10px] font-extrabold uppercase tracking-widest text-on-surface-variant mb-1.5">
                      Current Term
                    </label>
                    <select
                      value={currentTerm}
                      onChange={(e) => setCurrentTerm(e.target.value)}
                      className="w-full px-4 py-3 rounded-2xl bg-surface-container text-sm font-bold text-on-surface outline-none"
                    >
                      <option value="Term 1 — Autumn">Term 1 — Autumn</option>
                      <option value="Term 2 — Spring">Term 2 — Spring</option>
                      <option value="Term 3 — Summer">Term 3 — Summer</option>
                      <option value="Semester 1">Semester 1</option>
                      <option value="Semester 2">Semester 2</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-[10px] font-extrabold uppercase tracking-widest text-on-surface-variant mb-1.5">
                      Institutional Currency
                    </label>
                    <select
                      value={currency}
                      onChange={(e) => setCurrency(e.target.value)}
                      className="w-full px-4 py-3 rounded-2xl bg-surface-container text-sm font-bold text-on-surface outline-none"
                    >
                      <option value="USD">USD ($) — US Dollar</option>
                      <option value="GBP">GBP (£) — British Pound</option>
                      <option value="GHS">GHS (₵) — Ghanaian Cedi</option>
                      <option value="EUR">EUR (€) — Euro</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-[10px] font-extrabold uppercase tracking-widest text-on-surface-variant mb-1.5">
                      Campus Timezone
                    </label>
                    <select
                      value={timezone}
                      onChange={(e) => setTimezone(e.target.value)}
                      className="w-full px-4 py-3 rounded-2xl bg-surface-container text-sm font-bold text-on-surface outline-none"
                    >
                      <option value="America/New_York">Eastern (ET)</option>
                      <option value="America/Los_Angeles">Pacific (PT)</option>
                      <option value="Europe/London">London (GMT/BST)</option>
                      <option value="Africa/Accra">Accra (GMT)</option>
                    </select>
                  </div>
                </div>
              </motion.section>
            )}

            {/* 5. ACCOUNT & SECURITY (Matches Stitch #20 Profile + Notifications + 2FA) */}
            {activeTab === "account" && (
              <motion.div
                key="tab-account"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={FAST_TRANSITION}
                className="space-y-6"
              >
                <section className="bg-surface-container-lowest rounded-3xl p-6 sm:p-8 shadow-ambient space-y-6">
                  <div>
                    <h2 className="text-xl font-extrabold text-primary">
                      Personal Profile
                    </h2>
                    <p className="text-xs text-on-surface-variant mt-1">
                      Displayed on your administrator profile card and activity
                      audit logs.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                    <div>
                      <label className="block text-[10px] font-extrabold uppercase tracking-widest text-on-surface-variant mb-1.5">
                        Full Name
                      </label>
                      <input
                        value={adminFullName}
                        onChange={(e) => setAdminFullName(e.target.value)}
                        className="w-full px-4 py-3 rounded-2xl bg-surface-container text-sm font-semibold text-on-surface outline-none focus:ring-2 focus:ring-primary/25"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-extrabold uppercase tracking-widest text-on-surface-variant mb-1.5">
                        Designation
                      </label>
                      <input
                        value={adminTitle}
                        onChange={(e) => setAdminTitle(e.target.value)}
                        className="w-full px-4 py-3 rounded-2xl bg-surface-container text-sm font-semibold text-on-surface outline-none focus:ring-2 focus:ring-primary/25"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-extrabold uppercase tracking-widest text-on-surface-variant mb-1.5">
                        Email Address
                      </label>
                      <input
                        type="email"
                        value={adminEmail}
                        onChange={(e) => setAdminEmail(e.target.value)}
                        className="w-full px-4 py-3 rounded-2xl bg-surface-container text-sm font-medium text-on-surface outline-none focus:ring-2 focus:ring-primary/25"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-extrabold uppercase tracking-widest text-on-surface-variant mb-1.5">
                        Phone Number
                      </label>
                      <input
                        value={adminPhone}
                        onChange={(e) => setAdminPhone(e.target.value)}
                        className="w-full px-4 py-3 rounded-2xl bg-surface-container text-sm font-medium text-on-surface outline-none focus:ring-2 focus:ring-primary/25"
                      />
                    </div>
                  </div>
                </section>

                {/* Notification Preferences + Two-Factor Auth */}
                <section className="bg-surface-container-lowest rounded-3xl p-6 sm:p-8 shadow-ambient space-y-5">
                  <h2 className="text-lg font-extrabold text-primary">
                    Alert Preferences & Account Security
                  </h2>

                  <div className="space-y-3">
                    {(
                      [
                        {
                          key: "enrollment",
                          title: "Student Enrollment Alerts",
                          sub: "Notify via email when a new scholar completes registration.",
                        },
                        {
                          key: "overdueFees",
                          title: "Financial Overdue Reports",
                          sub: "Daily digest of overdue tuition and lab invoices.",
                        },
                        {
                          key: "facultyBroadcasts",
                          title: "Faculty Announcements",
                          sub: "Push notifications for urgent staff broadcast messages.",
                        },
                      ] as const
                    ).map((item) => {
                      const on = notifPrefs[item.key];
                      return (
                        <div
                          key={item.key}
                          className="flex items-center justify-between gap-4 p-4 rounded-2xl bg-surface-container-low/70"
                        >
                          <div>
                            <p className="text-sm font-bold text-on-surface">
                              {item.title}
                            </p>
                            <p className="text-xs text-on-surface-variant">
                              {item.sub}
                            </p>
                          </div>
                          <button
                            type="button"
                            role="switch"
                            aria-checked={on}
                            onClick={() =>
                              setNotifPrefs((prev) => ({
                                ...prev,
                                [item.key]: !prev[item.key],
                              }))
                            }
                            className={cn(
                              "w-11 h-6 rounded-full p-0.5 transition-colors shrink-0",
                              on ? "bg-primary" : "bg-surface-container-highest"
                            )}
                          >
                            <span
                              className={cn(
                                "block w-5 h-5 rounded-full bg-white shadow-sm transition-transform",
                                on ? "translate-x-5" : "translate-x-0"
                              )}
                            />
                          </button>
                        </div>
                      );
                    })}
                  </div>

                  {/* Two-Factor Auth Warm Card (Matches Stitch #20) */}
                  <div className="p-5 rounded-2xl bg-secondary-fixed/40 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="flex items-start gap-3">
                      <ShieldCheck className="w-5 h-5 text-secondary shrink-0 mt-0.5" />
                      <div>
                        <p className="text-sm font-extrabold text-on-secondary-fixed">
                          Two-Factor Authentication (2FA)
                        </p>
                        <p className="text-xs text-on-secondary-fixed-variant mt-0.5">
                          Add an extra layer of protection to your institutional
                          administrator account.
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setTwoFactorEnabled((prev) => !prev)}
                      className={cn(
                        "px-4 py-2 rounded-pill text-xs font-extrabold uppercase tracking-wider shrink-0 transition-colors",
                        twoFactorEnabled
                          ? "bg-success text-white"
                          : "bg-secondary text-on-secondary"
                      )}
                    >
                      {twoFactorEnabled ? "Enabled ✓" : "Enable Now"}
                    </button>
                  </div>
                </section>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Footer Save Bar (Matches Stitch #20) */}
          <div className="pt-4 border-t border-surface-container-highest flex items-center justify-end gap-4">
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-pill text-sm font-bold text-on-surface-variant hover:bg-surface-container transition-colors"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Reset to Defaults</span>
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="inline-flex items-center gap-2 px-7 py-3 rounded-pill bg-primary hover:bg-primary-hover text-on-primary text-sm font-bold shadow-lg shadow-primary/20 active:scale-95 disabled:opacity-60 transition-all"
            >
              {isSaving && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>Save Changes</span>
            </button>
          </div>
        </form>
      </div>
    </PageTransition>
  );
}
