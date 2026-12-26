"use client";

import { useState } from "react";
import {
  AlertTriangle,
  CreditCard,
  Download,
  UserPlus,
  Users,
} from "lucide-react";
import type { ActivityItem } from "@/lib/api";
import { SlideOver } from "@/components/motion";
import { cn } from "@/lib/utils";

export interface RecentActivityCardProps {
  items: ActivityItem[];
}

type ActivityFilter = "ALL" | ActivityItem["type"];

const FILTER_OPTIONS: { label: string; value: ActivityFilter }[] = [
  { label: "All", value: "ALL" },
  { label: "Admissions", value: "ADMISSION" },
  { label: "Faculty", value: "FACULTY" },
  { label: "Finance", value: "FINANCE" },
  { label: "System", value: "SYSTEM" },
];

export function RecentActivityCard({ items }: RecentActivityCardProps) {
  const [filter, setFilter] = useState<ActivityFilter>("ALL");
  const [selectedItem, setSelectedItem] = useState<ActivityItem | null>(null);

  const visibleItems =
    filter === "ALL" ? items : items.filter((item) => item.type === filter);

  const getVisuals = (type: ActivityItem["type"]) => {
    switch (type) {
      case "ADMISSION":
        return {
          icon: UserPlus,
          wellClass: "bg-secondary-fixed text-on-secondary-fixed",
        };
      case "FACULTY":
        return {
          icon: Users,
          wellClass: "bg-primary-fixed text-on-primary-fixed",
        };
      case "FINANCE":
        return {
          icon: CreditCard,
          wellClass: "bg-tertiary-fixed text-on-tertiary-fixed",
        };
      case "SYSTEM":
      default:
        return {
          icon: AlertTriangle,
          wellClass: "bg-error-container text-on-error-container",
        };
    }
  };

  return (
    <section className="col-span-12 lg:col-span-8 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 px-1">
        <div className="flex items-center gap-3 flex-wrap">
          <h3 className="text-xl font-bold text-on-surface tracking-tight">
            Recent Activity
          </h3>

          <div className="flex items-center gap-1.5 flex-wrap">
            {FILTER_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => setFilter(opt.value)}
                className={cn(
                  "px-3 py-1 rounded-pill text-[11px] font-bold transition-colors duration-fast",
                  filter === opt.value
                    ? "bg-primary text-on-primary"
                    : "bg-surface-container-low text-on-surface-variant hover:bg-surface-container"
                )}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <button
          type="button"
          onClick={() => setFilter("ALL")}
          className="text-primary font-bold text-sm hover:underline"
        >
          View All
        </button>
      </div>

      <div className="bg-surface-container-lowest rounded-3xl shadow-ambient overflow-hidden divide-y divide-surface-container-low">
        {visibleItems.length === 0 ? (
          <div className="p-8 text-center text-sm text-on-surface-variant">
            No recent activity matching this category.
          </div>
        ) : (
          visibleItems.map((item) => {
            const { icon: Icon, wellClass } = getVisuals(item.type);

            return (
              <div
                key={item.id}
                onClick={() => setSelectedItem(item)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    setSelectedItem(item);
                  }
                }}
                className="p-5 sm:p-6 flex items-center gap-4 hover:bg-surface-container-low/55 transition-colors cursor-pointer"
              >
                <div
                  className={cn(
                    "w-10 h-10 rounded-full flex items-center justify-center shrink-0",
                    wellClass
                  )}
                >
                  <Icon className="w-[18px] h-[18px]" />
                </div>

                <div className="flex-1 min-w-0">
                  <p className="text-sm font-bold text-on-surface truncate">
                    {item.title}
                  </p>
                  <p className="text-xs text-on-surface-variant mt-0.5 truncate">
                    {item.subtitle}
                    {item.timestampLabel &&
                    item.severity !== "UPCOMING" &&
                    item.severity !== "CRITICAL"
                      ? ` • ${item.timestampLabel}`
                      : ""}
                  </p>
                </div>

                <div className="shrink-0">
                  {item.severity === "UPCOMING" ? (
                    <span className="px-3.5 py-1.5 text-xs font-bold text-on-primary bg-primary-container rounded-pill">
                      Upcoming
                    </span>
                  ) : item.severity === "CRITICAL" ? (
                    <span className="px-3 py-1 text-xs font-bold text-error">
                      Critical
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-surface-container-high hover:bg-surface-variant rounded-pill text-xs font-bold text-on-surface-variant transition-colors">
                      {item.actionLabel === "Download" && (
                        <Download className="w-3.5 h-3.5" />
                      )}
                      {item.actionLabel ?? "Details"}
                    </span>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Activity Detail SlideOver */}
      <SlideOver
        open={Boolean(selectedItem)}
        onClose={() => setSelectedItem(null)}
        title={selectedItem?.title}
        description={selectedItem?.subtitle}
      >
        {selectedItem && (
          <div className="space-y-4">
            <div className="p-4 rounded-2xl bg-surface-container-low space-y-2">
              <p className="text-[11px] font-bold uppercase tracking-wider text-on-surface-variant">
                Category & Status
              </p>
              <div className="flex items-center gap-2">
                <span className="px-3 py-1 rounded-pill bg-primary-fixed text-on-primary-fixed text-xs font-bold">
                  {selectedItem.type}
                </span>
                <span className="text-xs font-semibold text-on-surface-variant">
                  {selectedItem.timestampLabel}
                </span>
              </div>
            </div>

            <p className="text-sm text-on-surface-variant leading-relaxed">
              This event is scoped to your active school tenant. Once the
              ASP.NET Core backend endpoints are connected, full audit logs and
              downloadable documents will load here automatically.
            </p>
          </div>
        )}
      </SlideOver>
    </section>
  );
}
