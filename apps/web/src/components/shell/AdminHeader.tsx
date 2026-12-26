"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { Bell, HelpCircle, Menu, Users } from "lucide-react";
import { useTenant } from "@/contexts/TenantProvider";
import { TenantSwitcher } from "@/components/tenant/TenantSwitcher";
import { FAST_TRANSITION } from "@/components/motion/presets";
import { GlobalSearch } from "./GlobalSearch";

export interface AdminHeaderProps {
  onOpenMobileMenu: () => void;
}

const SAMPLE_NOTIFICATIONS = [
  {
    id: "n1",
    title: "New student registration: Jane Doe",
    meta: "Science Stream • 2 hours ago",
    unread: true,
  },
  {
    id: "n2",
    title: "Monthly financial report ready",
    meta: "Payroll & budget allocations • 5 hours ago",
    unread: true,
  },
  {
    id: "n3",
    title: "Teacher's meeting at 10 AM",
    meta: "Conference Room B • Tomorrow",
    unread: false,
  },
];

/**
 * Sticky glassmorphic top bar matching Stitch Header & Admin Dashboard TopNavBar.
 * Integrates GlobalSearch (300ms debounced), TenantSwitcher, notifications, and profile.
 */
export function AdminHeader({ onOpenMobileMenu }: AdminHeaderProps) {
  const { tenant, tenantHref } = useTenant();
  const [notifOpen, setNotifOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(2);
  const notifRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!notifOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") setNotifOpen(false);
    };
    document.addEventListener("mousedown", handleOutside);
    window.addEventListener("keydown", handleEsc);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      window.removeEventListener("keydown", handleEsc);
    };
  }, [notifOpen]);

  return (
    <header className="sticky top-0 z-30 h-16 glass-surface px-4 sm:px-8 flex items-center justify-between gap-3 sm:gap-6">
      {/* Left: Mobile drawer trigger + Global debounced search */}
      <div className="flex items-center gap-3 flex-1 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Open navigation menu"
          className="lg:hidden w-10 h-10 rounded-full flex items-center justify-center text-on-surface-variant hover:bg-surface-container transition-colors active:scale-95 shrink-0"
        >
          <Menu className="w-5 h-5" />
        </button>

        <GlobalSearch />
      </div>

      {/* Right: Parent Portal link, TenantSwitcher, Notifications, Help, Profile */}
      <div className="flex items-center gap-2 sm:gap-3 shrink-0">
        <Link
          href={tenantHref("portal")}
          className="hidden sm:inline-flex items-center gap-2 px-3.5 py-2 rounded-full bg-primary-fixed/60 hover:bg-primary-fixed text-on-primary-fixed text-xs font-bold transition-all duration-fast active:scale-95"
        >
          <Users className="w-3.5 h-3.5 text-primary" />
          <span>Parent Portal</span>
        </Link>

        <TenantSwitcher className="hidden md:block" />

        {/* Notifications Popover */}
        <div ref={notifRef} className="relative">
          <button
            type="button"
            onClick={() => setNotifOpen((prev) => !prev)}
            aria-label="Toggle notifications"
            className="relative w-10 h-10 rounded-full flex items-center justify-center text-on-surface-variant hover:bg-surface-container-low hover:text-primary transition-colors active:scale-95"
          >
            <Bell className="w-[19px] h-[19px]" />
            {unreadCount > 0 && (
              <span className="absolute top-2.5 right-2.5 w-2 h-2 rounded-full bg-secondary-container ring-2 ring-surface-container-lowest" />
            )}
          </button>

          <AnimatePresence>
            {notifOpen && (
              <motion.div
                initial={{ opacity: 0, y: 6, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 4, scale: 0.98 }}
                transition={FAST_TRANSITION}
                className="absolute right-0 mt-2 w-80 rounded-card-lg glass-surface shadow-floating ghost-border overflow-hidden z-50"
              >
                <div className="px-4 py-3 bg-surface-container-low/80 flex items-center justify-between">
                  <span className="text-xs font-bold text-on-surface">
                    {tenant.shortName} Alerts
                  </span>
                  {unreadCount > 0 && (
                    <button
                      type="button"
                      onClick={() => setUnreadCount(0)}
                      className="text-[11px] font-bold text-primary hover:underline"
                    >
                      Mark all read
                    </button>
                  )}
                </div>
                <div className="p-2 space-y-1">
                  {SAMPLE_NOTIFICATIONS.map((item) => (
                    <div
                      key={item.id}
                      className="px-3 py-2.5 rounded-xl hover:bg-surface-container-low/70 transition-colors flex items-start gap-2.5"
                    >
                      <span
                        className={`mt-1.5 w-2 h-2 rounded-full shrink-0 ${
                          item.unread && unreadCount > 0
                            ? "bg-secondary-container"
                            : "bg-surface-container-highest"
                        }`}
                      />
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-on-surface leading-snug">
                          {item.title}
                        </p>
                        <p className="text-[11px] text-on-surface-variant mt-0.5">
                          {item.meta}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <Link
          href={tenantHref("settings")}
          aria-label="Help and settings"
          className="hidden sm:flex w-10 h-10 rounded-full items-center justify-center text-on-surface-variant hover:bg-surface-container-low hover:text-primary transition-colors active:scale-95"
        >
          <HelpCircle className="w-[19px] h-[19px]" />
        </Link>

        <div className="hidden sm:block h-6 w-px bg-surface-container-highest mx-1" />

        <Link
          href={tenantHref("settings")}
          className="flex items-center gap-2.5 pl-1 pr-1.5 py-1 rounded-pill hover:bg-surface-container-low transition-colors"
        >
          <span className="hidden sm:inline text-sm font-semibold text-primary">
            Profile
          </span>
          <div className="w-8 h-8 rounded-full bg-primary-container text-on-primary-container flex items-center justify-center text-xs font-extrabold shadow-sm">
            AR
          </div>
        </Link>
      </div>
    </header>
  );
}
