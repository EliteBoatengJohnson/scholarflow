import { Suspense } from "react";
import { AcademicPortalHubView } from "@/components/portal/AcademicPortalHubView";

export default function PortalAcademicsPage() {
  return (
    <Suspense
      fallback={
        <div className="max-w-4xl mx-auto space-y-6 animate-pulse">
          <div className="h-12 w-56 rounded-2xl bg-surface-container" />
          <div className="h-44 rounded-card-lg bg-surface-container" />
        </div>
      }
    >
      <AcademicPortalHubView />
    </Suspense>
  );
}
