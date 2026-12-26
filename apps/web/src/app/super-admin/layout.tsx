import type { Metadata } from "next";
import { SuperAdminShell } from "@/components/super-admin/SuperAdminShell";

export const metadata: Metadata = {
  title: {
    default: "Platform Super Admin",
    template: "%s | ScholarFlow Platform Console",
  },
  description:
    "Multitenant school provisioning, service health monitoring, feature flags, and support impersonation.",
};

export default function SuperAdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <SuperAdminShell>{children}</SuperAdminShell>;
}
