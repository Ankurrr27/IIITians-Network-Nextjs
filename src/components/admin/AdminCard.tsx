import React from "react";

interface AdminCardProps {
  children: React.ReactNode;
  className?: string;
  padding?: "none" | "sm" | "md" | "lg";
  noBorder?: boolean;
}

export function AdminCard({ children, className = "", padding = "md", noBorder = false }: AdminCardProps) {
  const paddingClass = {
    none: "",
    sm: "py-2",
    md: "py-3",
    lg: "py-4",
  }[padding];

  return (
    <div
      className={`${!noBorder ? "border-b border-slate-200" : ""} bg-white ${paddingClass} ${className}`}
    >
      {children}
    </div>
  );
}

export function AdminCardHeader({ title, description, action }: { title: React.ReactNode; description?: React.ReactNode; action?: React.ReactNode }) {
  return (
    <div className="mb-3 flex flex-col gap-2 border-b border-slate-200 pb-2 sm:flex-row sm:items-start sm:justify-between">
      <div>
        <h3 className="text-sm font-semibold text-slate-900">{title}</h3>
        {description && <p className="mt-0.5 text-xs text-slate-500">{description}</p>}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}
