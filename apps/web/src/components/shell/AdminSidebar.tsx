"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { GraduationCap } from "lucide-react";
import { useTenant } from "@/contexts/TenantProvider";
import { cn } from "@/lib/utils";
import { ADMIN_NAV_ITEMS } from "./navItems";

export interface AdminSidebarContentProps {
  onNavigate?: () => void;
}

/**
 * Shared sidebar body rendered both inside the fixed desktop sidebar
 * and inside the responsive mobile SlideOver drawer.
 */
export function AdminSidebarContent({ onNavigate }: AdminSidebarContentProps) {
  const { tenant, tenantHref } = useTenant();
  const pathname = usePathname();
  const tenantRoot = `/${tenant.slug}`;

  return (
    <div className="flex flex-col h-full py-6 px-4 bg-surface-container-low">
      {/* Brand Header */}
      <Link
        href={tenantRoot}
        onClick={onNavigate}
        className="mb-8 px-2 flex items-center gap-3 group"
      >
        <div className="w-10 h-10 bg-primary-gradient rounded-2xl flex items-center justify-center text-on-primary shadow-md shadow-primary/20 shrink-0 transition-transform duration-fast group-hover:scale-105">
          <GraduationCap className="w-5 h-5" />
        </div>
        <div className="min-w-0">
          <p className="text-lg font-extrabold text-on-primary-fixed leading-tight tracking-tight truncate">
            Academic Curator
          </p>
          <p className="text-[10px] font-bold text-on-surface-variant uppercase tracking-[0.14em] mt-0.5 truncate">
            {tenant.shortName} • Admin
          </p>
        </div>
      </Link>

      {/* Navigation Links */}
      <nav aria-label="Primary school navigation" className="flex-1 space-y-1">
        {ADMIN_NAV_ITEMS.map((item) => {
          const href = tenantHref(item.segment);
          const isActive =
            item.segment === ""
              ? pathname === tenantRoot || pathname === `${tenantRoot}/`
              : pathname === href || pathname.startsWith(`${href}/`);
          const Icon = item.icon;

          return (
            <Link
              key={item.label}
              href={href}
              onClick={onNavigate}
              aria-current={isActive ? "page" : undefined}
              className={cn(
                "flex items-center gap-3 px-4 py-3 rounded-2xl transition-all duration-200 text-sm tracking-tight",
                isActive
                  ? "bg-surface-container-lowest text-primary font-bold border-r-4 border-primary shadow-ambient"
                  : "text-on-surface-variant font-medium hover:text-primary hover:bg-surface-container-lowest/80"
              )}
            >
              <Icon
                className={cn(
                  "w-[18px] h-[18px] shrink-0 transition-colors",
                  isActive ? "text-primary" : "text-outline"
                )}
              />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>

      {/* Bottom Administrator Card */}
      <div className="mt-6 p-3.5 bg-primary-fixed/45 rounded-2xl ghost-border">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-primary-container text-on-primary flex items-center justify-center text-xs font-extrabold border-2 border-surface-container-lowest shadow-sm shrink-0">
            AR
          </div>
          <div className="min-w-0">
            <p className="text-sm font-bold text-on-primary-fixed truncate">
              Alex Rivers
            </p>
            <p className="text-xs font-medium text-primary truncate">
              Head Admin
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * Fixed desktop sidebar matching Stitch `node_78e4dba29f884a79affe20057926d41b`.
 */
export function AdminSidebar() {
  return (
    <aside className="hidden lg:block fixed left-0 top-0 h-screen w-64 overflow-y-auto z-40 bg-surface-container-low">
      <AdminSidebarContent />
    </aside>
  );
}
