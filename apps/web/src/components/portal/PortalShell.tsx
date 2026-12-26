"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowLeftRight,
  Bell,
  BookOpen,
  Calendar,
  Check,
  ChevronDown,
  CreditCard,
  FileSpreadsheet,
  GraduationCap,
  HelpCircle,
  LayoutDashboard,
  Menu,
  MessageSquare,
  Newspaper,
  Settings,
  Sparkles,
  Users,
} from "lucide-react";
import { useTenant } from "@/contexts/TenantProvider";
import { usePortalWard } from "@/contexts/PortalWardProvider";
import { SearchInput } from "@/components/ui/SearchInput";
import { SlideOver } from "@/components/motion";
import { FAST_TRANSITION } from "@/components/motion/presets";
import { cn } from "@/lib/utils";

export interface PortalShellProps {
  children: React.ReactNode;
}

export function PortalShell({ children }: PortalShellProps) {
  const pathname = usePathname();
  const { tenant, tenantHref } = useTenant();
  const {
    parent,
    wards,
    activeWard,
    setActiveWardId,
    news,
    unreadMessagesCount,
  } = usePortalWard();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [wardMenuOpen, setWardMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [supportOpen, setSupportOpen] = useState(false);

  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [searchFocused, setSearchFocused] = useState(false);

  const [supportMessage, setSupportMessage] = useState("");
  const [supportSubmitted, setSupportSubmitted] = useState(false);

  const wardRef = useRef<HTMLDivElement>(null);
  const notifRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (wardRef.current && !wardRef.current.contains(e.target as Node)) {
        setWardMenuOpen(false);
      }
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) {
        setSearchFocused(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setWardMenuOpen(false);
        setNotifOpen(false);
        setSearchFocused(false);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    window.addEventListener("keydown", handleEsc);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      window.removeEventListener("keydown", handleEsc);
    };
  }, []);

  const portalRoot = tenantHref("portal");
  const academicsHref = tenantHref("portal/academics");
  const reportCardHref = tenantHref("portal/report-card");
  const profileHref = tenantHref("portal/profile");
  const messagesHref = tenantHref("portal/messages");
  const newsHref = tenantHref("portal/news");
  const feesHref = tenantHref("portal/fees");
  const calendarHref = tenantHref("calendar");

  const isDashboard = pathname === portalRoot || pathname === `${portalRoot}/`;
  const isAcademics = pathname.startsWith(academicsHref);
  const isReportCard = pathname.startsWith(reportCardHref);
  const isProfile = pathname.startsWith(profileHref);
  const isMessages = pathname.startsWith(messagesHref);
  const isNews = pathname.startsWith(newsHref);
  const isFees = pathname.startsWith(feesHref);

  const sidebarItems = [
    {
      label: "Dashboard",
      href: portalRoot,
      icon: LayoutDashboard,
      active: isDashboard,
    },
    {
      label: "Academic Hub",
      href: academicsHref,
      icon: GraduationCap,
      active: isAcademics,
    },
    {
      label: "Report Card",
      href: reportCardHref,
      icon: FileSpreadsheet,
      active: isReportCard,
    },
    {
      label: "My Children",
      href: profileHref,
      icon: Users,
      active: isProfile,
    },
    {
      label: "Messages",
      href: messagesHref,
      icon: MessageSquare,
      active: isMessages,
      badge: unreadMessagesCount > 0 ? unreadMessagesCount : undefined,
    },
    {
      label: "School News",
      href: newsHref,
      icon: Newspaper,
      active: isNews,
    },
    {
      label: "Fees & Billing",
      href: feesHref,
      icon: CreditCard,
      active: isFees,
    },
    {
      label: "Calendar",
      href: calendarHref,
      icon: Calendar,
      active: false,
    },
  ];

  // Debounced quick-search across subjects, schedule, teachers, and school news
  const searchMatches = useMemo(() => {
    const q = debouncedSearch.trim().toLowerCase();
    if (!q || !activeWard) return [];
    const results: { label: string; meta: string; href: string }[] = [];

    for (const s of activeWard.subjects) {
      if (
        s.subject.toLowerCase().includes(q) ||
        s.courseTitle.toLowerCase().includes(q) ||
        s.teacherName.toLowerCase().includes(q)
      ) {
        results.push({
          label: `${s.subject} — ${s.courseTitle}`,
          meta: `Grade ${s.letterGrade} (${s.score}%) • ${s.teacherName}`,
          href: academicsHref,
        });
      }
    }

    for (const ev of activeWard.upcomingSchedule) {
      if (
        ev.title.toLowerCase().includes(q) ||
        ev.subtitle.toLowerCase().includes(q)
      ) {
        results.push({
          label: ev.title,
          meta: `${ev.dayShort} ${ev.dayNum} • ${ev.subtitle}`,
          href: portalRoot,
        });
      }
    }

    for (const t of activeWard.assignedTeachers) {
      if (
        t.fullName.toLowerCase().includes(q) ||
        t.subject.toLowerCase().includes(q)
      ) {
        results.push({
          label: t.fullName,
          meta: `${t.subject} • ${t.officeHours}`,
          href: profileHref,
        });
      }
    }

    for (const n of news) {
      if (
        n.title.toLowerCase().includes(q) ||
        n.category.toLowerCase().includes(q)
      ) {
        results.push({
          label: n.title,
          meta: `${n.category} • ${n.dateLabel}`,
          href: newsHref,
        });
      }
    }

    return results.slice(0, 6);
  }, [
    debouncedSearch,
    activeWard,
    news,
    academicsHref,
    portalRoot,
    profileHref,
    newsHref,
  ]);

  const handleSupportSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!supportMessage.trim()) return;
    setSupportSubmitted(true);
    setTimeout(() => {
      setSupportSubmitted(false);
      setSupportMessage("");
      setSupportOpen(false);
    }, 1200);
  };

  const renderSidebarNav = (onNavigate?: () => void) => (
    <div className="flex flex-col h-full">
      <p className="px-4 text-[10px] font-bold text-outline uppercase tracking-[0.2em] mb-3">
        Parent Portal
      </p>

      <nav aria-label="Parent portal navigation" className="space-y-1">
        {sidebarItems.map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.label}
              href={item.href}
              onClick={onNavigate}
              aria-current={item.active ? "page" : undefined}
              className={cn(
                "flex items-center gap-3 px-4 py-3 rounded-full text-sm transition-all duration-fast hover:translate-x-1",
                item.active
                  ? "bg-surface-container-lowest text-primary font-bold shadow-ambient"
                  : "text-on-surface-variant font-semibold hover:text-primary hover:bg-surface-container-lowest/70"
              )}
            >
              <Icon
                className={cn(
                  "w-[18px] h-[18px] shrink-0",
                  item.active ? "text-primary" : "text-outline"
                )}
              />
              <span className="truncate">{item.label}</span>
              {item.badge !== undefined && (
                <span className="ml-auto bg-primary text-on-primary text-[10px] font-bold px-2 py-0.5 rounded-full">
                  {item.badge}
                </span>
              )}
            </Link>
          );
        })}
      </nav>

      <div className="mt-auto pt-6 border-t border-outline-variant/20 space-y-1">
        <Link
          href={tenantHref("settings")}
          onClick={onNavigate}
          className="flex items-center gap-3 px-4 py-2.5 rounded-full text-sm font-semibold text-on-surface-variant hover:text-primary transition-all hover:translate-x-1"
        >
          <Settings className="w-[18px] h-[18px] text-outline" />
          <span>Settings</span>
        </Link>
        <Link
          href={tenantHref("")}
          onClick={onNavigate}
          className="flex items-center gap-3 px-4 py-2.5 rounded-full text-sm font-semibold text-on-surface-variant hover:text-primary transition-all hover:translate-x-1"
        >
          <ArrowLeftRight className="w-[18px] h-[18px] text-outline" />
          <span>Admin Console</span>
        </Link>

        <button
          type="button"
          onClick={() => {
            onNavigate?.();
            setSupportOpen(true);
          }}
          className="w-full mt-4 bg-primary/10 hover:bg-primary/15 text-primary font-bold py-3 rounded-full transition-colors text-sm flex items-center justify-center gap-2"
        >
          <HelpCircle className="w-4 h-4" />
          <span>Support</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-surface text-on-surface">
      {/* Unified Responsive Top Navigation Bar (Stitch #21) */}
      <header className="sticky top-0 z-40 h-16 glass-surface shadow-ambient">
        <div className="h-full px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-3 sm:gap-4">
          {/* Left: Mobile Drawer Trigger + Brand + Desktop Quick Tabs */}
          <div className="flex items-center gap-3 sm:gap-6 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open portal navigation"
              className="lg:hidden w-10 h-10 rounded-full flex items-center justify-center text-on-surface-variant hover:bg-surface-container transition-colors active:scale-95 shrink-0"
            >
              <Menu className="w-5 h-5" />
            </button>

            <Link
              href={portalRoot}
              className="flex items-center gap-2.5 shrink-0 group"
            >
              <div className="w-9 h-9 rounded-2xl bg-primary-gradient text-on-primary flex items-center justify-center shadow-sm group-hover:scale-105 transition-transform">
                <GraduationCap className="w-5 h-5" />
              </div>
              <div className="leading-tight">
                <span className="text-lg sm:text-xl font-black tracking-tight text-primary block">
                  ScholarFlow
                </span>
                <span className="text-[10px] font-bold uppercase tracking-widest text-on-surface-variant block truncate max-w-[130px]">
                  {tenant.shortName}
                </span>
              </div>
            </Link>

            <nav
              aria-label="Primary portal tabs"
              className="hidden xl:flex items-center gap-1"
            >
              {[
                { label: "Dashboard", href: portalRoot, active: isDashboard },
                {
                  label: "Academics",
                  href: academicsHref,
                  active: isAcademics,
                },
                { label: "Messages", href: messagesHref, active: isMessages },
                { label: "News", href: newsHref, active: isNews },
                { label: "Fees", href: feesHref, active: isFees },
              ].map((link) => (
                <Link
                  key={link.label}
                  href={link.href}
                  className={cn(
                    "relative h-16 px-3.5 flex items-center text-sm transition-colors",
                    link.active
                      ? "text-primary font-bold"
                      : "text-on-surface-variant font-medium hover:text-primary"
                  )}
                >
                  {link.label}
                  {link.active && (
                    <motion.span
                      layoutId="portal-top-tab"
                      transition={FAST_TRANSITION}
                      className="absolute bottom-0 left-2 right-2 h-0.5 rounded-full bg-primary"
                    />
                  )}
                </Link>
              ))}
            </nav>
          </div>

          {/* Right: Debounced Search, Ward Switcher, Admin View, Notifications, Parent Account */}
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <div
              ref={searchRef}
              onFocusCapture={() => setSearchFocused(true)}
              className="relative hidden md:block w-52 lg:w-60 xl:w-64"
            >
              <SearchInput
                value={searchInput}
                onChange={setSearchInput}
                onDebouncedChange={setDebouncedSearch}
                placeholder="Search school records..."
                variant="pill"
                className="w-full h-9"
              />
              <AnimatePresence>
                {searchFocused && debouncedSearch.trim().length > 0 && (
                  <motion.div
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 4 }}
                    transition={FAST_TRANSITION}
                    className="absolute right-0 mt-2 w-80 rounded-card-lg glass-surface shadow-floating ghost-border overflow-hidden z-50"
                  >
                    <div className="px-4 py-2.5 bg-surface-container-low/80 text-[10px] font-bold uppercase tracking-wider text-on-surface-variant">
                      Records for {activeWard?.firstName ?? "Student"}
                    </div>
                    {searchMatches.length === 0 ? (
                      <p className="px-4 py-4 text-xs text-on-surface-variant">
                        No matching subjects, teachers, events, or news found.
                      </p>
                    ) : (
                      <div className="p-2 space-y-1">
                        {searchMatches.map((m, idx) => (
                          <Link
                            key={`${m.label}-${idx}`}
                            href={m.href}
                            onClick={() => {
                              setSearchFocused(false);
                              setSearchInput("");
                              setDebouncedSearch("");
                            }}
                            className="block px-3 py-2 rounded-xl hover:bg-surface-container-low transition-colors"
                          >
                            <p className="text-xs font-bold text-on-surface truncate">
                              {m.label}
                            </p>
                            <p className="text-[11px] text-on-surface-variant truncate">
                              {m.meta}
                            </p>
                          </Link>
                        ))}
                      </div>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Child / Ward Switcher */}
            {wards.length > 0 && activeWard && (
              <div ref={wardRef} className="relative">
                <button
                  type="button"
                  onClick={() => setWardMenuOpen((prev) => !prev)}
                  className="flex items-center gap-2 pl-1.5 pr-3 py-1.5 rounded-full bg-surface-container hover:bg-surface-container-high transition-colors active:scale-95"
                >
                  <span className="w-7 h-7 rounded-full bg-primary text-on-primary text-[11px] font-extrabold flex items-center justify-center shrink-0">
                    {activeWard.initials}
                  </span>
                  <span className="text-xs font-bold text-on-surface max-w-[96px] truncate">
                    {activeWard.firstName}
                  </span>
                  <ChevronDown
                    className={cn(
                      "w-3.5 h-3.5 text-on-surface-variant transition-transform shrink-0",
                      wardMenuOpen && "rotate-180 text-primary"
                    )}
                  />
                </button>

                <AnimatePresence>
                  {wardMenuOpen && (
                    <motion.div
                      initial={{ opacity: 0, y: 6, scale: 0.98 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 4, scale: 0.98 }}
                      transition={FAST_TRANSITION}
                      className="absolute right-0 mt-2 w-64 p-2 rounded-card-lg glass-surface shadow-floating ghost-border z-50"
                    >
                      <p className="px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-on-surface-variant">
                        Switch Child / Ward
                      </p>
                      <div className="space-y-1 mt-1">
                        {wards.map((ward) => {
                          const selected = ward.id === activeWard.id;
                          return (
                            <button
                              key={ward.id}
                              type="button"
                              onClick={() => {
                                setActiveWardId(ward.id);
                                setWardMenuOpen(false);
                              }}
                              className={cn(
                                "w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-left transition-colors",
                                selected
                                  ? "bg-primary-fixed/70 text-on-primary-fixed"
                                  : "hover:bg-surface-container-low text-on-surface"
                              )}
                            >
                              <span
                                className={cn(
                                  "w-8 h-8 rounded-full flex items-center justify-center text-xs font-extrabold shrink-0",
                                  selected
                                    ? "bg-primary text-on-primary"
                                    : "bg-surface-container text-on-surface-variant"
                                )}
                              >
                                {ward.initials}
                              </span>
                              <div className="flex-1 min-w-0">
                                <p className="text-xs font-bold truncate">
                                  {ward.fullName}
                                </p>
                                <p className="text-[11px] text-on-surface-variant truncate">
                                  {ward.gradeSection} • GPA {ward.gpa.toFixed(2)}
                                </p>
                              </div>
                              {selected && (
                                <Check className="w-4 h-4 text-primary shrink-0" />
                              )}
                            </button>
                          );
                        })}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            )}

            <Link
              href={tenantHref("")}
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-surface-container-low hover:bg-primary-fixed/50 text-xs font-bold text-on-surface-variant hover:text-primary transition-colors"
            >
              <ArrowLeftRight className="w-3.5 h-3.5" />
              <span className="hidden lg:inline">Admin View</span>
            </Link>

            {/* Notifications Popover */}
            <div ref={notifRef} className="relative">
              <button
                type="button"
                onClick={() => setNotifOpen((prev) => !prev)}
                aria-label="Portal notifications"
                className="relative w-9 h-9 rounded-full flex items-center justify-center text-on-surface-variant hover:bg-surface-container-low hover:text-primary transition-colors active:scale-95"
              >
                <Bell className="w-[18px] h-[18px]" />
                {unreadMessagesCount > 0 && (
                  <span className="absolute top-2 right-2 w-2 h-2 rounded-full bg-secondary-container ring-2 ring-surface-container-lowest" />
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
                        Family Updates
                      </span>
                      <span className="text-[10px] font-bold text-primary uppercase tracking-wider">
                        {activeWard?.firstName ?? tenant.shortName}
                      </span>
                    </div>
                    <div className="p-2 space-y-1">
                      {(activeWard?.recentActivity ?? []).slice(0, 4).map((act) => (
                        <div
                          key={act.id}
                          className="px-3 py-2.5 rounded-xl hover:bg-surface-container-low/80 transition-colors"
                        >
                          <p className="text-xs font-bold text-on-surface">
                            {act.title}
                          </p>
                          <p className="text-[11px] text-on-surface-variant mt-0.5">
                            {act.subtitle} • {act.timeLabel}
                          </p>
                        </div>
                      ))}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Parent Account Avatar */}
            <div className="hidden sm:flex items-center gap-2.5 pl-3 border-l border-outline-variant/25">
              <div className="text-right hidden md:block leading-tight">
                <p className="text-xs font-bold text-on-surface">
                  {parent?.fullName ?? "Mariana Rodriguez"}
                </p>
                <p className="text-[10px] font-semibold uppercase tracking-wider text-on-surface-variant">
                  {parent?.roleLabel ?? "Parent Account"}
                </p>
              </div>
              <div className="w-9 h-9 rounded-full bg-secondary-fixed text-on-secondary-fixed flex items-center justify-center text-xs font-extrabold shadow-sm">
                {parent?.initials ?? "MR"}
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Persistent Desktop Left Sidebar (lg+) */}
      <aside className="hidden lg:flex fixed left-0 top-16 bottom-0 w-64 bg-surface-container-low flex-col p-5 z-30 overflow-y-auto">
        {renderSidebarNav()}
      </aside>

      {/* Responsive Mobile Navigation Drawer (< lg) */}
      <SlideOver
        open={mobileMenuOpen}
        onClose={() => setMobileMenuOpen(false)}
        side="left"
        widthClassName="max-w-[300px]"
        title="Parent Portal"
        description={tenant.name}
      >
        <div className="flex flex-col h-full -mx-2">
          {wards.length > 1 && activeWard && (
            <div className="mb-5 p-3 rounded-2xl bg-surface-container-low space-y-2">
              <p className="text-[10px] font-bold uppercase tracking-wider text-on-surface-variant px-1">
                Active Child
              </p>
              <div className="flex flex-wrap gap-1.5">
                {wards.map((ward) => {
                  const selected = ward.id === activeWard.id;
                  return (
                    <button
                      key={ward.id}
                      type="button"
                      onClick={() => setActiveWardId(ward.id)}
                      className={cn(
                        "px-3 py-1.5 rounded-full text-xs font-bold transition-colors",
                        selected
                          ? "bg-primary text-on-primary"
                          : "bg-surface-container-lowest text-on-surface-variant"
                      )}
                    >
                      {ward.firstName}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <div className="flex-1">
            {renderSidebarNav(() => setMobileMenuOpen(false))}
          </div>
        </div>
      </SlideOver>

      {/* Full-Width Responsive Content Canvas */}
      <main className="lg:pl-64 pb-12">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 pt-6 lg:pt-8">
          {children}
        </div>
      </main>

      {/* Parent Support SlideOver */}
      <SlideOver
        open={supportOpen}
        onClose={() => setSupportOpen(false)}
        title="Family Support Desk"
        description={`${tenant.name} Parent Liaison Office`}
      >
        <div className="space-y-5">
          <div className="p-4 rounded-2xl bg-primary-fixed/40 flex items-start gap-3">
            <Sparkles className="w-5 h-5 text-primary shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-bold text-on-primary-fixed">
                Direct School Assistance
              </p>
              <p className="text-xs text-on-surface-variant mt-1">
                Need help with transport routes, billing statements, or academic
                accommodations? Our liaison team responds within 2 school hours.
              </p>
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-surface-container-low space-y-2 text-xs">
            <p className="font-bold text-on-surface flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-primary" />
              {tenant.contactEmail}
            </p>
            <p className="text-on-surface-variant">{tenant.contactPhone}</p>
            <p className="text-on-surface-variant">{tenant.address}</p>
          </div>

          {supportSubmitted ? (
            <div className="p-5 rounded-2xl bg-success-container text-success text-sm font-bold text-center">
              Ticket received! Our parent liaison will reply shortly.
            </div>
          ) : (
            <form onSubmit={handleSupportSubmit} className="space-y-3">
              <label className="block text-xs font-bold uppercase tracking-wider text-on-surface-variant">
                How can we help?
              </label>
              <textarea
                rows={4}
                value={supportMessage}
                onChange={(e) => setSupportMessage(e.target.value)}
                placeholder="Describe your question regarding attendance, fees, or portal access..."
                className="w-full p-3.5 rounded-2xl bg-surface-container text-sm text-on-surface placeholder:text-outline focus:outline-none focus:ring-2 focus:ring-primary/25 focus:bg-surface-container-lowest resize-none"
              />
              <button
                type="submit"
                disabled={!supportMessage.trim()}
                className="w-full py-3 rounded-full bg-primary text-on-primary font-bold text-sm hover:bg-primary-hover disabled:opacity-50 transition-colors"
              >
                Send to Parent Liaison
              </button>
            </form>
          )}
        </div>
      </SlideOver>
    </div>
  );
}
