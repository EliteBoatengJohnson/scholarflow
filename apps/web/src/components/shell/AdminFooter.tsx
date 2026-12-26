"use client";

import { useTenant } from "@/contexts/TenantProvider";

/**
 * Editorial footer matching Stitch `components/Footer.html`.
 */
export function AdminFooter() {
  const { tenant } = useTenant();

  return (
    <footer className="px-8 py-10 flex justify-center opacity-55 select-none">
      <div className="flex flex-col items-center gap-2">
        <span className="text-xs font-black tracking-[0.2em] text-on-surface uppercase">
          ScholarFlow Admin • {tenant.shortName}
        </span>
        <div className="w-8 h-[2px] bg-primary rounded-full" />
      </div>
    </footer>
  );
}
