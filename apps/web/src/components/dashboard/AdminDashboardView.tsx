"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BadgeCheck,
  CalendarCheck2,
  CalendarPlus,
  CreditCard,
  Layers,
  Plus,
  UserCheck,
  UserPlus,
  Users,
} from "lucide-react";
import { useTenant } from "@/contexts/TenantProvider";
import type { DashboardMetrics } from "@/lib/api";
import {
  FadeIn,
  PageTransition,
  SlideOver,
  StaggerItem,
  StaggerList,
} from "@/components/motion";
import { cn } from "@/lib/utils";
import { AttendanceChartCard } from "./AttendanceChartCard";
import { CourseStatisticsCard } from "./CourseStatisticsCard";
import { RecentActivityCard } from "./RecentActivityCard";
import { DashboardCalendarCard } from "./DashboardCalendarCard";

export interface AdminDashboardViewProps {
  metrics: DashboardMetrics;
}

export function AdminDashboardView({ metrics }: AdminDashboardViewProps) {
  const { tenant, tenantHref } = useTenant();
  const [quickActionsOpen, setQuickActionsOpen] = useState(false);

  const kpiCards = [
    {
      label: "Total Students",
      value: metrics.totalStudents.toLocaleString(),
      badge: metrics.studentGrowthDelta,
      badgeClass: "text-on-success-container bg-success-container",
      icon: Users,
      iconWellClass: "bg-primary/10 text-primary",
      href: tenantHref("students"),
    },
    {
      label: "Total Teachers",
      value: metrics.totalTeachers.toLocaleString(),
      badge: metrics.teacherStatusLabel,
      badgeClass: "text-on-surface-variant bg-surface-container-low",
      icon: UserCheck,
      iconWellClass: "bg-secondary/10 text-secondary",
      href: tenantHref("teachers"),
    },
    {
      label: "Active Classes",
      value: metrics.activeClasses.toLocaleString(),
      badge: metrics.classDeltaLabel,
      badgeClass: "text-primary bg-primary-fixed/70",
      icon: Layers,
      iconWellClass: "bg-tertiary/10 text-tertiary",
      href: tenantHref("classes"),
    },
    {
      label: "Attendance Rate",
      value: `${metrics.attendanceRate}%`,
      badge: metrics.attendanceDeltaLabel,
      badgeClass: "text-on-success-container bg-success-container",
      icon: BadgeCheck,
      iconWellClass: "bg-success-container text-on-success-container",
      href: tenantHref("attendance"),
    },
  ];

  const quickActions = [
    {
      title: "Add New Student",
      description: "Enroll a student and assign homeroom class & guardian",
      icon: UserPlus,
      wellClass: "bg-primary/10 text-primary",
      href: tenantHref("students/new"),
    },
    {
      title: "Record Daily Attendance",
      description: "Mark present, late, or excused status across classes",
      icon: CalendarCheck2,
      wellClass: "bg-success-container text-on-success-container",
      href: tenantHref("attendance"),
    },
    {
      title: "Create Fee Invoice",
      description: "Bill tuition, STEM lab fees, or log incoming payments",
      icon: CreditCard,
      wellClass: "bg-secondary-fixed text-on-secondary-fixed",
      href: tenantHref("finance"),
    },
    {
      title: "Schedule Campus Event",
      description: "Publish an academic event or parent notification",
      icon: CalendarPlus,
      wellClass: "bg-tertiary-fixed text-on-tertiary-fixed",
      href: tenantHref("settings"),
    },
  ];

  return (
    <PageTransition className="space-y-8 max-w-[1440px] mx-auto">
      {/* Welcome Header */}
      <FadeIn>
        <section className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h1 className="text-3xl font-extrabold text-on-surface tracking-tight">
              Welcome back, Admin!
            </h1>
            <p className="text-on-surface-variant font-medium mt-1">
              Here is what&apos;s happening at{" "}
              <span className="font-bold text-on-surface">{tenant.name}</span>{" "}
              today.
            </p>
          </div>

          <div className="inline-flex items-center gap-2 self-start sm:self-auto px-4 py-2 rounded-pill bg-surface-container-lowest shadow-ambient text-xs font-bold text-on-surface-variant">
            <span className="w-2 h-2 rounded-full bg-success" />
            <span>
              {tenant.academicYear} • {tenant.currentTerm}
            </span>
          </div>
        </section>
      </FadeIn>

      {/* 4-Column KPI Stat Grid */}
      <StaggerList className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-6">
        {kpiCards.map((card) => {
          const Icon = card.icon;
          return (
            <StaggerItem key={card.label}>
              <Link
                href={card.href}
                className="bg-surface-container-lowest p-6 rounded-3xl shadow-ambient flex flex-col justify-between group transition-transform duration-standard hover:-translate-y-1 block h-full"
              >
                <div className="flex justify-between items-start">
                  <div
                    className={cn(
                      "w-12 h-12 rounded-2xl flex items-center justify-center transition-transform duration-fast group-hover:scale-105",
                      card.iconWellClass
                    )}
                  >
                    <Icon className="w-5 h-5" />
                  </div>
                  <span
                    className={cn(
                      "text-xs font-bold px-2.5 py-1 rounded-pill",
                      card.badgeClass
                    )}
                  >
                    {card.badge}
                  </span>
                </div>

                <div className="mt-5">
                  <p className="text-sm font-semibold text-on-surface-variant">
                    {card.label}
                  </p>
                  <p className="text-3xl font-extrabold text-on-surface mt-1 tracking-tight">
                    {card.value}
                  </p>
                </div>
              </Link>
            </StaggerItem>
          );
        })}
      </StaggerList>

      {/* Main Dashboard Bento Grid */}
      <div className="grid grid-cols-12 gap-6 sm:gap-8">
        <AttendanceChartCard
          monthlyData={metrics.monthlyAttendance}
          dailyData={metrics.dailyAttendance}
        />

        <CourseStatisticsCard
          activePercent={metrics.activeCoursePercent}
          distribution={metrics.courseDistribution}
        />

        <RecentActivityCard items={metrics.recentActivity} />

        <DashboardCalendarCard events={metrics.upcomingEvents} />
      </div>

      {/* Signature Floating Action Button (FAB) */}
      <button
        type="button"
        onClick={() => setQuickActionsOpen(true)}
        aria-label="Open quick actions"
        className="fixed bottom-8 right-8 w-14 h-14 bg-secondary-container text-on-secondary-container rounded-full shadow-floating flex items-center justify-center hover:scale-105 active:scale-95 transition-all duration-fast z-40"
      >
        <Plus className="w-7 h-7 stroke-[2.5]" />
      </button>

      {/* Quick Actions SlideOver */}
      <SlideOver
        open={quickActionsOpen}
        onClose={() => setQuickActionsOpen(false)}
        title="Quick Actions"
        description={`Create or manage records in ${tenant.name}`}
      >
        <div className="space-y-3">
          {quickActions.map((action) => {
            const Icon = action.icon;
            return (
              <Link
                key={action.title}
                href={action.href}
                onClick={() => setQuickActionsOpen(false)}
                className="flex items-center gap-4 p-4 rounded-2xl bg-surface-container-low/70 hover:bg-surface-container transition-colors group"
              >
                <div
                  className={cn(
                    "w-11 h-11 rounded-2xl flex items-center justify-center shrink-0",
                    action.wellClass
                  )}
                >
                  <Icon className="w-5 h-5" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-bold text-on-surface group-hover:text-primary transition-colors">
                    {action.title}
                  </p>
                  <p className="text-xs text-on-surface-variant mt-0.5">
                    {action.description}
                  </p>
                </div>
                <ArrowRight className="w-4 h-4 text-outline group-hover:text-primary group-hover:translate-x-0.5 transition-all shrink-0" />
              </Link>
            );
          })}
        </div>
      </SlideOver>
    </PageTransition>
  );
}
