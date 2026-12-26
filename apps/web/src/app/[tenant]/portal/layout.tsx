import type { Metadata } from "next";
import { PortalWardProvider } from "@/contexts/PortalWardProvider";
import { PortalShell } from "@/components/portal/PortalShell";

export const metadata: Metadata = {
  title: "Parent & Student Portal",
  description:
    "Track student GPA, attendance, upcoming schedules, fees, and teacher messages.",
};

export default function PortalLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <PortalWardProvider>
      <PortalShell>{children}</PortalShell>
    </PortalWardProvider>
  );
}
