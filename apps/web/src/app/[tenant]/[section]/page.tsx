import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Sparkles } from "lucide-react";
import { ADMIN_NAV_ITEMS } from "@/components/shell/navItems";
import { PageTransition } from "@/components/motion";
import { api } from "@/lib/api";

interface TenantSectionPlaceholderProps {
  params: Promise<{ tenant: string; section: string }>;
}

/**
 * Clean placeholder for upcoming tenant-scoped Stitch modules
 * (`/students`, `/teachers`, `/classes`, `/attendance`, `/exams`,
 * `/library`, `/finance`, `/settings`). Automatically overridden
 * once each dedicated static route directory is implemented.
 */
export default async function TenantSectionPlaceholder({
  params,
}: TenantSectionPlaceholderProps) {
  const { tenant: slug, section } = await params;

  const navItem = ADMIN_NAV_ITEMS.find((item) => item.segment === section);
  if (!navItem) {
    notFound();
  }

  const activeTenant = await api.tenants.getTenantBySlug(slug);
  if (!activeTenant) {
    notFound();
  }

  const Icon = navItem.icon;

  return (
    <PageTransition className="max-w-4xl mx-auto py-8">
      <div className="bg-surface-container-lowest rounded-3xl p-8 sm:p-10 shadow-ambient space-y-6">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
            <Icon className="w-7 h-7" />
          </div>
          <div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-pill bg-primary-fixed text-on-primary-fixed text-[11px] font-bold uppercase tracking-wider mb-1.5">
              <Sparkles className="w-3 h-3" />
              <span>Upcoming Stitch Module</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-on-surface tracking-tight">
              {navItem.label}
            </h1>
          </div>
        </div>

        <p className="text-sm sm:text-base text-on-surface-variant leading-relaxed">
          {navItem.description} for{" "}
          <span className="font-bold text-on-surface">{activeTenant.name}</span>{" "}
          (tenant <code className="font-semibold text-primary">/{slug}</code>).
          This route is pre-wired in the persistent Admin Shell and ready to
          receive its dedicated Stitch screen implementation.
        </p>

        <div>
          <Link
            href={`/${slug}`}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-pill bg-primary hover:bg-primary-hover text-on-primary text-sm font-bold transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Admin Dashboard</span>
          </Link>
        </div>
      </div>
    </PageTransition>
  );
}
