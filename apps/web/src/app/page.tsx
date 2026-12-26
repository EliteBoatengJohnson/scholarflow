import Link from "next/link";
import {
  ArrowRight,
  CalendarCheck,
  GraduationCap,
  ShieldCheck,
  Users,
} from "lucide-react";
import { api } from "@/lib/api";

export default async function TenantDirectoryPage() {
  const tenants = await api.tenants.listTenants();

  return (
    <main className="min-h-screen bg-surface px-6 py-16 flex flex-col items-center justify-center">
      <div className="w-full max-w-4xl space-y-10">
        <div className="text-center space-y-3">
          <div className="inline-flex items-center gap-2.5 px-4 py-1.5 rounded-pill bg-primary-fixed text-on-primary-fixed text-xs font-bold uppercase tracking-wider">
            <GraduationCap className="w-4 h-4" />
            <span>ScholarFlow Multitenant Platform</span>
          </div>
          <h1 className="text-4xl font-extrabold text-on-surface tracking-tight">
            Select a School Workspace
          </h1>
          <p className="text-on-surface-variant text-base max-w-xl mx-auto">
            Each institution operates inside an isolated tenant context (
            <code className="text-xs font-semibold bg-surface-container px-2 py-0.5 rounded-md">
              /[tenant]
            </code>
            ) backed by typed mock services ready for ASP.NET Core.
          </p>
          <div className="pt-2">
            <Link
              href="/super-admin"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-on-primary-fixed hover:bg-primary text-on-primary text-xs font-extrabold shadow-floating transition-colors"
            >
              <ShieldCheck className="w-4 h-4 text-primary-fixed" />
              <span>Open Platform Super Admin Console</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {tenants.map((school) => (
            <Link
              key={school.id}
              href={`/${school.slug}`}
              className="group bg-surface-container-lowest rounded-card-lg p-6 shadow-ambient hover:-translate-y-1 transition-all duration-standard flex flex-col justify-between gap-6"
            >
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="w-12 h-12 rounded-2xl bg-primary-gradient text-on-primary flex items-center justify-center font-extrabold text-base shadow-sm">
                    {school.logoInitials}
                  </div>
                  <span className="px-3 py-1 rounded-pill bg-tertiary-fixed text-on-tertiary-fixed text-xs font-bold">
                    {school.currency}
                  </span>
                </div>

                <div>
                  <h2 className="text-lg font-bold text-on-surface group-hover:text-primary transition-colors">
                    {school.name}
                  </h2>
                  <p className="text-xs font-medium text-on-surface-variant mt-1">
                    {school.motto}
                  </p>
                </div>
              </div>

              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-3 p-3 rounded-xl bg-surface-container-low">
                  <div className="flex items-center gap-2">
                    <Users className="w-4 h-4 text-primary" />
                    <div>
                      <p className="text-xs font-extrabold text-on-surface">
                        {school.totalStudents.toLocaleString()}
                      </p>
                      <p className="text-[10px] font-semibold text-on-surface-variant">
                        Students
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <CalendarCheck className="w-4 h-4 text-secondary" />
                    <div>
                      <p className="text-xs font-extrabold text-on-surface">
                        {school.attendanceRate}%
                      </p>
                      <p className="text-[10px] font-semibold text-on-surface-variant">
                        Attendance
                      </p>
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between text-xs font-bold text-primary">
                  <span>Enter /{school.slug}</span>
                  <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
                </div>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </main>
  );
}
