import React from "react";

interface FormItemProps {
  label: string;
  children: React.ReactNode;
}

export default function FormItem({ label, children }: FormItemProps) {
  return (
    <div className="space-y-1.5">
      <label className="block text-[11px] font-semibold uppercase tracking-wide text-slate-500">
        {label}
      </label>
      {children}
    </div>
  );
}
