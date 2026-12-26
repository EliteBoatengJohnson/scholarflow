"use client";

import { useState } from "react";
import { usePathname } from "next/navigation";
import { useTenant } from "@/contexts/TenantProvider";
import { SlideOver } from "@/components/motion";
import { TenantSwitcher } from "@/components/tenant/TenantSwitcher";
import { AdminSidebar, AdminSidebarContent } from "./AdminSidebar";
import { AdminHeader } from "./AdminHeader";
import { AdminFooter } from "./AdminFooter";

export interface AdminShellProps {
  children: React.ReactNode;
}

/**
 * Persistent multitenant Admin Shell rendered in `apps/web/src/app/[tenant]/layout.tsx`.
 * Automatically defers to the dedicated Parent & Student Portal shell when on `/[tenant]/portal/*`.
 */
export function AdminShell({ children }: AdminShellProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const pathname = usePathname();
  const { tenant } = useTenant();

  const portalRoot = `/${tenant.slug}/portal`;
  if (pathname === portalRoot || pathname.startsWith(`${portalRoot}/`)) {
    return <>{children}</>;
  }

  return (
    <div className="min-h-screen bg-surface text-on-surface">
      {/* Desktop Persistent Sidebar */}
      <AdminSidebar />

      {/* Mobile Navigation Drawer */}
      <SlideOver
        open={mobileMenuOpen}
        onClose={() => setMobileMenuOpen(false)}
        side="left"
        widthClassName="max-w-[290px]"
        title="Navigation"
      >
        <div className="-mx-6 -my-5 flex flex-col h-full">
          <div className="px-4 pt-4 pb-2 bg-surface-container-low md:hidden">
            <TenantSwitcher />
          </div>
          <div className="flex-1">
            <AdminSidebarContent onNavigate={() => setMobileMenuOpen(false)} />
          </div>
        </div>
      </SlideOver>

      {/* Main Content Area offset by 256px sidebar on lg+ */}
      <div className="lg:pl-64 min-h-screen flex flex-col">
        <AdminHeader onOpenMobileMenu={() => setMobileMenuOpen(true)} />
        <main className="flex-1 px-4 sm:px-8 pt-6 pb-8">{children}</main>
        <AdminFooter />
      </div>
    </div>
  );
}
