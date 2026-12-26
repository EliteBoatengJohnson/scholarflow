import Link from "next/link";
import { ArrowLeft, School } from "lucide-react";

export default function TenantNotFound() {
  return (
    <main className="min-h-screen bg-surface flex items-center justify-center px-6">
      <div className="max-w-md w-full bg-surface-container-lowest rounded-card-lg p-8 shadow-ambient text-center space-y-5">
        <div className="w-14 h-14 mx-auto rounded-2xl bg-error-container text-on-error-container flex items-center justify-center">
          <School className="w-7 h-7" />
        </div>
        <div className="space-y-2">
          <h1 className="text-2xl font-extrabold text-on-surface tracking-tight">
            School Workspace Not Found
          </h1>
          <p className="text-sm text-on-surface-variant">
            The tenant slug in this URL does not match any active institution in
            ScholarFlow.
          </p>
        </div>
        <Link
          href="/"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-pill bg-primary hover:bg-primary-hover text-on-primary text-sm font-bold transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Choose a School</span>
        </Link>
      </div>
    </main>
  );
}
