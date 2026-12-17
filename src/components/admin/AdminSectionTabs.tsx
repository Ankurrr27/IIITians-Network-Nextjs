import React from "react";
import type { LucideIcon } from "lucide-react";

export type AdminSectionTab<T extends string = string> = {
  id: T;
  label: string;
  icon?: LucideIcon;
  count?: number;
};

export function AdminSectionTabs<T extends string>({
  tabs,
  active,
  onChange,
  className = "",
}: {
  tabs: AdminSectionTab<T>[];
  active: T;
  onChange: (id: T) => void;
  className?: string;
}) {
  return (
    <div className={`mb-3 overflow-x-auto border-b border-slate-200 custom-scrollbar ${className}`}>
      <div className="inline-flex min-w-max gap-4">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = active === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onChange(tab.id)}
              className={`inline-flex items-center gap-1.5 border-b-2 px-1 py-2 text-xs font-medium transition ${
                isActive
                  ? "border-slate-900 text-slate-900"
                  : "border-transparent text-slate-500 hover:text-slate-900"
              }`}
            >
              {Icon && <Icon className="h-3.5 w-3.5" />}
              {tab.label}
              {typeof tab.count === "number" && (
                <span
                  className="text-[10px] text-slate-400"
                >
                  {tab.count}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
