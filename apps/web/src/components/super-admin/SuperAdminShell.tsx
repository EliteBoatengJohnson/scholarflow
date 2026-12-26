"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  Activity,
  Bell,
  Building2,
  Globe2,
  GraduationCap,
  Menu,
  PlusCircle,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { api, type SuperAdminTenantRecord } from "@/lib/api";
import { SearchInput } from "@/components/ui/SearchInput";
import { SlideOver } from "@/components/motion";
import { FAST_TRANSITION } from "@/components/motion/presets";
import { cn } from "@/lib/utils";

export interface SuperAdminShellProps {
  children: React.ReactNode;
}

export function SuperAdminShell({ children }: SuperAdminShellProps) {
  const pathname = usePathname();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [searchFocused, setSearchFocused] = useState(false);
  const [tenantsIndex, setTenantsIndex] = useState<SuperAdminTenantRecord[]>([]);
  const searchRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let active = true;
    api.superAdmin.getOverview().then((res) => {
      if (active) setTenantsIndex(res.tenants);
    });
    return () => {
      active = false;
    };
  }, [pathname]);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) {
        setSearchFocused(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSearchFocused(false);
    };
    document.addEventListener("mousedown", handleOutside);
    window.addEventListener("keydown", handleEsc);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      window.removeEventListener("keydown", handleEsc);
    };
  }, []);

  const searchMatches =
    debouncedSearch.trim().length === 0
      ? []
      : tenantsIndex
          .filter((t) => {
            const q = debouncedSearch.trim().toLowerCase();
            return (
              t.name.toLowerCase().includes(q) ||
              t.id.toLowerCase().includes(q) ||
              t.slug.toLowerCase().includes(q) ||
              t.customDomain.toLowerCase().includes(q) ||
              t.region.toLowerCase().includes(q)
            );
          })
          .slice(0, 5);

  const navItems = [
    {
      label: "Overview & Tenants",
      href: "/super-admin",
      icon: Building2,
      active:
        pathname === "/super-admin" ||
        pathname.startsWith("/super-admin/tenants/"),
    },
    {
      label: "Provision School",
      href: "/super-admin/provision",
      icon: PlusCircle,
      active: pathname.startsWith("/super-admin/provision"),
    },
    {
      label: "Service Health & Logs",
      href: "/super-admin/health",
      icon: Activity,
      active: pathname.startsWith("/super-admin/health"),
    },
    {
      label: "All School Portals",
      href: "/",
      icon: Globe2,
      active: false,
    },
  ];

  const renderSidebarBody = (onNavigate?: () => void) => (
    <div className="flex flex-col h-full">
      {/* Operator Brand Lockup */}
      <Link
        href="/super-admin"
        onClick={onNavigate}
        className="flex items-center gap-3 px-2 mb-7 group"
      >
        <div className="w-10 h-10 rounded-2xl bg-on-primary-fixed text-primary-fixed flex items-center justify-center shadow-md group-hover:scale-105 transition-transform shrink-0">
          <GraduationCap className="w-5 h-5" />
        </div>
        <div className="min-w-0 leading-tight">
          <span className="text-lg font-black tracking-tight text-primary block truncate">
            ScholarFlow
          </span>
          <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-on-surface-variant block truncate">
            Platform Console
          </span>
        </div>
      </Link>

      {/* Section Label */}
      <p className="px-3 text-[10px] font-bold uppercase tracking-[0.2em] text-outline mb-2.5">
        Operator Control
      </p>

      <nav aria-label="Super Admin navigation" className="space-y-1 flex-1">
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.label}
              href={item.href}
              onClick={onNavigate}
              aria-current={item.active ? "page" : undefined}
              className={cn(
                "flex items-center gap-3 px-4 py-3 rounded-2xl text-sm transition-all duration-fast",
                item.active
                  ? "bg-surface-container-lowest text-primary font-bold shadow-ambient border-r-4 border-primary"
                  : "text-on-surface-variant font-semibold hover:text-primary hover:bg-surface-container-lowest/75"
              )}
            >
              <Icon
                className={cn(
                  "w-[18px] h-[18px] shrink-0",
                  item.active ? "text-primary" : "text-outline"
                )}
              />
              <span className="truncate">{item.label}</span>
            </Link>
          );
        })}
      </nav>

      {/* Stitch-inspired Support Mode Ready Audit Card */}
      <div className="mt-6 p-4 rounded-2xl bg-primary-fixed/55 ghost-border space-y-1.5">
        <div className="flex items-center gap-1.5 text-primary">
          <ShieldCheck className="w-4 h-4 shrink-0" />
          <p className="text-xs font-extrabold">Support Mode Ready</p>
        </div>
        <p className="text-[11px] text-on-primary-fixed/80 leading-relaxed">
          All tenant impersonation sessions are recorded in the global security
          audit trail.
        </p>
      </div>

      {/* Super Operator Identity */}
      <div className="mt-4 pt-4 border-t border-outline-variant/20 flex items-center gap-3 px-1">
        <div className="w-9 h-9 rounded-full bg-on-primary-fixed text-primary-fixed text-xs font-extrabold flex items-center justify-center shrink-0">
          JV
        </div>
        <div className="min-w-0">
          <p className="text-xs font-bold text-on-surface truncate">
            Dr. Julian Vance
          </p>
          <p className="text-[10px] font-semibold text-on-surface-variant truncate">
            Super Administrator
          </p>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-surface text-on-surface">
      {/* Subtle Deep-Indigo Operator Accent Strip to Visually Distinguish Platform Console */}
      <div className="h-1 w-full bg-gradient-to-r from-on-primary-fixed via-primary to-secondary-container fixed top-0 left-0 right-0 z-50" />

      {/* Desktop Sidebar (lg+) */}
      <aside className="hidden lg:flex fixed left-0 top-1 bottom-0 w-64 bg-surface-container-low flex-col p-5 z-40 overflow-y-auto">
        {renderSidebarBody()}
      </aside>

      {/* Mobile Navigation Drawer (< lg) */}
      <SlideOver
        open={mobileMenuOpen}
        onClose={() => setMobileMenuOpen(false)}
        side="left"
        widthClassName="max-w-[300px]"
        title="Platform Console"
        description="ScholarFlow Super Admin"
      >
        <div className="h-full -mx-2">
          {renderSidebarBody(() => setMobileMenuOpen(false))}
        </div>
      </SlideOver>

      {/* Main Column */}
      <div className="lg:pl-64 pt-1 min-h-screen flex flex-col">
        {/* Sticky Topbar */}
        <header className="sticky top-1 z-30 h-16 glass-surface shadow-ambient px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-3 sm:gap-5">
          {/* Left: Mobile Trigger + Global Debounced Search */}
          <div className="flex items-center gap-3 flex-1 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open platform menu"
              className="lg:hidden w-10 h-10 rounded-full flex items-center justify-center text-on-surface-variant hover:bg-surface-container transition-colors shrink-0"
            >
              <Menu className="w-5 h-5" />
            </button>

            <div
              ref={searchRef}
              onFocusCapture={() => setSearchFocused(true)}
              className="relative flex-1 max-w-md"
            >
              <SearchInput
                value={searchInput}
                onChange={setSearchInput}
                onDebouncedChange={setDebouncedSearch}
                placeholder="Search schools, tenant IDs, domains, or regions..."
                variant="pill"
                className="h-10"
              />

              <AnimatePresence>
                {searchFocused && debouncedSearch.trim().length > 0 && (
                  <motion.div
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 4 }}
                    transition={FAST_TRANSITION}
                    className="absolute left-0 right-0 mt-2 rounded-card-lg glass-surface shadow-floating ghost-border overflow-hidden z-50"
                  >
                    <div className="px-4 py-2.5 bg-surface-container-low/80 text-[10px] font-bold uppercase tracking-wider text-on-surface-variant">
                      Matching Tenants
                    </div>
                    {searchMatches.length === 0 ? (
                      <p className="px-4 py-4 text-xs text-on-surface-variant">
                        No school tenants matched &ldquo;{debouncedSearch}&rdquo;.
                      </p>
                    ) : (
                      <div className="p-2 space-y-1">
                        {searchMatches.map((t) => (
                          <Link
                            key={t.id}
                            href={`/super-admin/tenants/${t.id}`}
                            onClick={() => {
                              setSearchFocused(false);
                              setSearchInput("");
                              setDebouncedSearch("");
                            }}
                            className="flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl hover:bg-surface-container-low transition-colors"
                          >
                            <div className="min-w-0">
                              <p className="text-xs font-bold text-on-surface truncate">
                                {t.name}
                              </p>
                              <p className="text-[11px] text-on-surface-variant truncate">
                                {t.id} • {t.customDomain}
                              </p>
                            </div>
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-primary-fixed text-on-primary-fixed shrink-0">
                              {t.plan}
                            </span>
                          </Link>
                        ))}
                      </div>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>

          {/* Right: Platform Super Admin Badge, Live Stream Pill, Operator Profile */}
          <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
            <span className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-on-primary-fixed text-primary-fixed text-[11px] font-extrabold tracking-wide shadow-sm">
              <Sparkles className="w-3.5 h-3.5 text-secondary-container" />
              <span>Platform Super Admin</span>
            </span>

            <Link
              href="/super-admin/health"
              className="hidden md:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-success-container text-success text-[11px] font-bold"
            >
              <span className="w-2 h-2 rounded-full bg-success animate-pulse" />
              <span>Telemetry Live</span>
            </Link>

            <Link
              href="/super-admin/health"
              aria-label="System alerts"
              className="relative w-9 h-9 rounded-full flex items-center justify-center text-on-surface-variant hover:bg-surface-container-low hover:text-primary transition-colors"
            >
              <Bell className="w-[18px] h-[18px]" />
              <span className="absolute top-2 right-2 w-2 h-2 rounded-full bg-secondary-container ring-2 ring-surface-container-lowest" />
            </Link>
          </div>
        </header>

        {/* Page Canvas */}
        <main className="flex-1 max-w-[1480px] w-full mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-12">
          {children}
        </main>
      </div>
    </div>
  );
}
