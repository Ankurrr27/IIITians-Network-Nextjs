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
  icon: Icon,
  badge,
  badgeColor = "indigo",
  actions,
  stats,
}: AdminHeaderProps) {
  const badgeClasses = {
    indigo: "bg-indigo-50 text-indigo-700 ring-indigo-100",
    emerald: "bg-emerald-50 text-emerald-700 ring-emerald-100",
    rose: "bg-rose-50 text-rose-700 ring-rose-100",
    sky: "bg-sky-50 text-sky-700 ring-sky-100",
    amber: "bg-amber-50 text-amber-700 ring-amber-100",
    slate: "bg-slate-100 text-slate-700 ring-slate-200",
  }[badgeColor];

  return (
    <section className="mb-4 rounded-xl border border-slate-200 bg-gradient-to-br from-white via-white to-indigo-50/50 p-4 shadow-sm sm:p-5">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
        <div className="min-w-0">
          <div className="flex items-start gap-3">
            {Icon && (
              <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-indigo-600 text-white shadow-sm shadow-indigo-600/20">
                <Icon className="h-4 w-4" />
              </span>
            )}
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl font-black tracking-tight text-slate-950 sm:text-2xl">{title}</h1>
                {badge && <span className={`rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.12em] ring-1 ${badgeClasses}`}>{badge}</span>}
              </div>
            {description && (
              <p className="mt-1 max-w-3xl text-xs leading-5 text-slate-600 sm:text-sm">
                {description}
              </p>
            )}
            </div>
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
