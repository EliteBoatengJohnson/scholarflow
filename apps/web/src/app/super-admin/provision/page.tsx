import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { PageTransition, FadeIn } from "@/components/motion";
import { ProvisionSchoolWizard } from "@/components/super-admin/ProvisionSchoolWizard";

export default function ProvisionNewSchoolPage() {
  return (
    <PageTransition>
      <div className="space-y-6">
        <FadeIn>
          <div className="space-y-2">
            <Link
              href="/super-admin"
              className="inline-flex items-center gap-1.5 text-xs font-bold text-primary hover:underline"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to Overview &amp; Tenants</span>
            </Link>
            <h1 className="text-3xl lg:text-4xl font-extrabold text-primary tracking-tight">
              Provision New School
            </h1>
            <p className="text-sm text-on-surface-variant max-w-2xl">
              Create an isolated school tenant workspace, allocate subscription
              quotas, toggle core module entitlements, and invite the initial
              school administrator.
            </p>
          </div>
        </FadeIn>

        <ProvisionSchoolWizard />
      </div>
    </PageTransition>
  );
}
