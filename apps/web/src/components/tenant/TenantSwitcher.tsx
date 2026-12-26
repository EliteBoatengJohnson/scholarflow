"use client";

import { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowUpRight,
  Building2,
  Check,
  ChevronDown,
  ShieldCheck,
  Users,
} from "lucide-react";
import { useTenant } from "@/contexts/TenantProvider";
import { FAST_TRANSITION } from "@/components/motion/presets";
import { cn } from "@/lib/utils";

export interface TenantSwitcherProps {
  className?: string;
}

/**
 * Interactive school switcher powered by TenantProvider.
 * Lets users seamlessly move between isolated school tenants.
 */
export function TenantSwitcher({ className }: TenantSwitcherProps) {
  const { tenant, availableTenants, switchTenant, isSwitching, tenantHref } = useTenant();
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const handleClickOutside = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };

    document.addEventListener("mousedown", handleClickOutside);
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  return (
    <div ref={containerRef} className={cn("relative", className)}>
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        disabled={isSwitching}
        aria-expanded={open}
        aria-haspopup="listbox"
        className={cn(
          "flex items-center gap-3 px-3.5 py-2 rounded-2xl transition-all duration-fast",
          "bg-surface-container-lowest hover:bg-surface-container-low shadow-ambient",
          "active:scale-[0.99]"
        )}
      >
        <div className="w-9 h-9 rounded-xl bg-primary-gradient text-on-primary flex items-center justify-center text-xs font-extrabold tracking-tight shrink-0 shadow-sm">
          {tenant.logoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={tenant.logoUrl}
              alt={`${tenant.name} logo`}
              className="w-full h-full object-cover rounded-xl"
            />
          ) : (
            tenant.logoInitials
          )}
        </div>
        <div className="text-left min-w-0">
          <p className="text-sm font-bold text-on-surface truncate leading-tight">
            {tenant.shortName}
          </p>
          <p className="text-[11px] font-medium text-on-surface-variant truncate">
            {tenant.currentTerm}
          </p>
        </div>
        <ChevronDown
          className={cn(
            "w-4 h-4 text-on-surface-variant transition-transform duration-fast shrink-0",
            open && "rotate-180 text-primary"
          )}
        />
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 4, scale: 0.98 }}
            transition={FAST_TRANSITION}
            role="listbox"
            className="absolute right-0 mt-2 w-72 p-2 rounded-card-lg glass-surface shadow-floating ghost-border z-50"
          >
            <div className="px-3 py-2 flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-on-surface-variant">
              <Building2 className="w-3.5 h-3.5 text-primary" />
              <span>Switch School Tenant</span>
            </div>

            <div className="space-y-1 mt-1">
              {availableTenants.map((item) => {
                const active = item.slug === tenant.slug;
                return (
                  <button
                    key={item.id}
                    type="button"
                    role="option"
                    aria-selected={active}
                    onClick={() => {
                      setOpen(false);
                      switchTenant(item.slug);
                    }}
                    className={cn(
                      "w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-left transition-colors duration-fast",
                      active
                        ? "bg-primary-fixed/70 text-on-primary-fixed"
                        : "hover:bg-surface-container-low text-on-surface"
                    )}
                  >
                    <div
                      className={cn(
                        "w-8 h-8 rounded-lg flex items-center justify-center text-xs font-extrabold shrink-0",
                        active
                          ? "bg-primary text-on-primary"
                          : "bg-surface-container text-on-surface-variant"
                      )}
                    >
                      {item.logoInitials}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-bold truncate">{item.name}</p>
                      <p className="text-[11px] text-on-surface-variant truncate">
                        /{item.slug} • {item.totalStudents.toLocaleString()} students
                      </p>
                    </div>
                    {active && <Check className="w-4 h-4 text-primary shrink-0" />}
                  </button>
                );
              })}
            </div>

            <div className="mt-2 pt-2 border-t border-outline-variant/20 space-y-1.5">
              <Link
                href={tenantHref("portal")}
                onClick={() => setOpen(false)}
                className="w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl bg-secondary-fixed/50 hover:bg-secondary-fixed text-on-secondary-fixed text-xs font-bold transition-colors"
              >
                <span className="flex items-center gap-2">
                  <Users className="w-3.5 h-3.5 text-secondary" />
                  Open Parent &amp; Student Portal
                </span>
                <ArrowUpRight className="w-3.5 h-3.5 text-secondary shrink-0" />
              </Link>
              <Link
                href="/super-admin"
                onClick={() => setOpen(false)}
                className="w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl bg-on-primary-fixed/5 hover:bg-on-primary-fixed/10 text-on-primary-fixed text-xs font-bold transition-colors"
              >
                <span className="flex items-center gap-2">
                  <ShieldCheck className="w-3.5 h-3.5 text-primary" />
                  Platform Super Admin
                </span>
                <ArrowUpRight className="w-3.5 h-3.5 text-primary shrink-0" />
              </Link>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
