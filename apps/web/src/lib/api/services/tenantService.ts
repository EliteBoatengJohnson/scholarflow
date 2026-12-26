import { simulateLatency } from "../client";
import { MOCK_TENANTS } from "../mockData";
import type { Tenant } from "../types";

const tenantStore: Tenant[] = MOCK_TENANTS.map((t) => ({ ...t }));

export type UpdateTenantInput = Partial<
  Pick<
    Tenant,
    | "name"
    | "shortName"
    | "motto"
    | "logoUrl"
    | "logoInitials"
    | "accentColor"
    | "academicYear"
    | "currentTerm"
    | "currency"
    | "timezone"
    | "address"
    | "contactEmail"
    | "contactPhone"
  >
>;

export type CreateTenantInput = {
  id?: string;
  slug: string;
  name: string;
  shortName?: string;
  motto?: string;
  logoInitials?: string;
  accentColor?: string;
  academicYear?: string;
  currentTerm?: string;
  currency?: string;
  timezone?: string;
  address?: string;
  contactEmail: string;
  contactPhone?: string;
};

export const tenantService = {
  async listTenants(): Promise<Tenant[]> {
    await simulateLatency(120);
    return tenantStore.map((t) => ({ ...t }));
  },

  async getTenantBySlug(slug: string): Promise<Tenant | null> {
    await simulateLatency(120);
    const normalized = slug.trim().toLowerCase();
    const found = tenantStore.find((t) => t.slug.toLowerCase() === normalized);
    return found ? { ...found } : null;
  },

  async getTenantById(tenantId: string): Promise<Tenant | null> {
    await simulateLatency(120);
    const found = tenantStore.find((t) => t.id === tenantId);
    return found ? { ...found } : null;
  },

  async createTenant(input: CreateTenantInput): Promise<Tenant> {
    await simulateLatency(220);
    const cleanSlug = input.slug
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9-]+/g, "-")
      .replace(/^-|-$/g, "");
    const words = input.name.trim().split(/\s+/);
    const derivedInitials =
      input.logoInitials ??
      words
        .slice(0, 2)
        .map((w) => w[0]?.toUpperCase() ?? "")
        .join("")
        .slice(0, 2);

    const created: Tenant = {
      id: input.id ?? `ten_${cleanSlug.replace(/-/g, "_")}_${Date.now().toString().slice(-4)}`,
      slug: cleanSlug || `school-${Date.now().toString().slice(-4)}`,
      name: input.name.trim(),
      shortName: input.shortName?.trim() || input.name.trim().split(" ").slice(0, 2).join(" "),
      motto: input.motto?.trim() || "Excellence in Modern Learning",
      logoInitials: derivedInitials || "SC",
      accentColor: input.accentColor ?? "#3800b0",
      academicYear: input.academicYear ?? "2026 / 2027",
      currentTerm: input.currentTerm ?? "Term 1 — Autumn",
      currency: input.currency ?? "USD",
      timezone: input.timezone ?? "America/New_York",
      address: input.address ?? "Campus Main Drive",
      contactEmail: input.contactEmail,
      contactPhone: input.contactPhone ?? "+1 (555) 010-2000",
      totalStudents: 0,
      totalTeachers: 1,
      activeClasses: 0,
      attendanceRate: 100,
    };

    tenantStore.unshift(created);
    return { ...created };
  },

  async updateTenant(
    tenantId: string,
    patch: UpdateTenantInput
  ): Promise<Tenant | null> {
    await simulateLatency(200);
    const idx = tenantStore.findIndex((t) => t.id === tenantId);
    if (idx === -1) return null;

    tenantStore[idx] = {
      ...tenantStore[idx],
      ...patch,
    };
    return { ...tenantStore[idx] };
  },
};
