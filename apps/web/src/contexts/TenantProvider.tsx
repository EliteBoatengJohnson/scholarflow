"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { usePathname, useRouter } from "next/navigation";
import type { Tenant, UpdateTenantInput } from "@/lib/api";

export interface TenantContextValue {
  tenant: Tenant;
  availableTenants: Tenant[];
  isSwitching: boolean;
  /** Switches the active school tenant while preserving the current sub-route. */
  switchTenant: (targetSlug: string) => void;
  /** Prefixes any relative route path with `/[activeTenantSlug]`. */
  tenantHref: (path?: string) => string;
  /** Updates the active tenant metadata live across the entire Admin Shell. */
  updateTenant: (patch: UpdateTenantInput) => void;
}

const TenantContext = createContext<TenantContextValue | null>(null);

export interface TenantProviderProps {
  initialTenant: Tenant;
  availableTenants: Tenant[];
  children: React.ReactNode;
}

/**
 * Multitenant context provider wrapping all `/[tenant]/*` views.
 * Exposes tenant ID, slug, school name, logo metadata, live branding updates,
 * and navigation helpers so every query and link remains strictly scoped.
 */
export function TenantProvider({
  initialTenant,
  availableTenants: initialAvailable,
  children,
}: TenantProviderProps) {
  const router = useRouter();
  const pathname = usePathname();
  const [tenant, setTenant] = useState<Tenant>(initialTenant);
  const [availableTenants, setAvailableTenants] =
    useState<Tenant[]>(initialAvailable);
  const [isSwitching, setIsSwitching] = useState(false);

  // Sync state when navigating to a different tenant slug
  useEffect(() => {
    setTenant(initialTenant);
    setAvailableTenants(initialAvailable);
  }, [initialTenant, initialAvailable]);

  const switchTenant = useCallback(
    (targetSlug: string) => {
      if (!targetSlug || targetSlug === tenant.slug) return;
      setIsSwitching(true);

      const segments = pathname.split("/").filter(Boolean);
      const remainingPath = segments.slice(1).join("/");
      const nextUrl = remainingPath
        ? `/${targetSlug}/${remainingPath}`
        : `/${targetSlug}`;

      router.push(nextUrl);
      setTimeout(() => setIsSwitching(false), 300);
    },
    [tenant.slug, pathname, router]
  );

  const tenantHref = useCallback(
    (path = "") => {
      const cleaned = path.replace(/^\/+/, "");
      return cleaned ? `/${tenant.slug}/${cleaned}` : `/${tenant.slug}`;
    },
    [tenant.slug]
  );

  const updateTenant = useCallback((patch: UpdateTenantInput) => {
    setTenant((prev) => {
      const next = { ...prev, ...patch };
      setAvailableTenants((list) =>
        list.map((item) => (item.id === next.id ? next : item))
      );
      return next;
    });
  }, []);

  const value = useMemo<TenantContextValue>(
    () => ({
      tenant,
      availableTenants,
      isSwitching,
      switchTenant,
      tenantHref,
      updateTenant,
    }),
    [tenant, availableTenants, isSwitching, switchTenant, tenantHref, updateTenant]
  );

  return (
    <TenantContext.Provider value={value}>{children}</TenantContext.Provider>
  );
}

/**
 * Hook to access the active school tenant inside any `/[tenant]/*` client component.
 */
export function useTenant(): TenantContextValue {
  const context = useContext(TenantContext);
  if (!context) {
    throw new Error("useTenant must be used within a <TenantProvider />.");
  }
  return context;
}
