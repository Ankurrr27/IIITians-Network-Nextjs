import React from "react";
import { LucideIcon } from "lucide-react";

interface AdminHeaderProps {
  title: string;
  description?: string;
  icon?: LucideIcon;
  badge?: string;
  badgeColor?: "indigo" | "emerald" | "rose" | "sky" | "amber" | "slate";
  actions?: React.ReactNode;
  stats?: React.ReactNode;
}

type AdminStatColor = "indigo" | "emerald" | "rose" | "sky" | "amber" | "slate";

export function AdminHeader({
  title,
  description,
  actions,
  stats,
}: AdminHeaderProps) {
  return (
    <section className="mb-4 border-b border-slate-200 pb-3">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
        <div className="min-w-0">
          <div>
            <h1 className="text-xl font-semibold tracking-tight text-slate-900 sm:text-2xl">
              {title}
            </h1>
            {description && (
              <p className="mt-1 max-w-3xl text-xs text-slate-500 sm:text-sm">
                {description}
              </p>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          {stats && <div className="flex flex-wrap items-center gap-x-4 gap-y-1">{stats}</div>}
          {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
        </div>
      </div>
    </section>
  );
}

export function AdminStatCard({ label, value, color = "indigo" }: { label: string; value: string | number; color?: AdminStatColor }) {
  const valueColor = {
    indigo: "text-indigo-700",
    emerald: "text-emerald-700",
    rose: "text-rose-700",
    sky: "text-sky-700",
    amber: "text-amber-700",
    slate: "text-slate-900",
  }[color];

  return (
    <div className="inline-flex items-baseline gap-1.5 text-xs">
      <span className="text-slate-500">{label}</span>
      <span className={`font-semibold ${valueColor}`}>{value}</span>
    </div>
  );
}
