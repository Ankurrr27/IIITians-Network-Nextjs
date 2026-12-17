import React from "react";

interface StatusMessageProps {
  tone?: "success" | "error" | "neutral";
  children: React.ReactNode;
}

export default function StatusMessage({ tone = "neutral", children }: StatusMessageProps) {
  const styles = {
    success: "border-emerald-500 bg-emerald-50 text-emerald-800",
    error: "border-rose-500 bg-rose-50 text-rose-700",
    neutral: "border-slate-300 bg-slate-50 text-slate-700",
  };

  return (
    <div className={`border-l-2 px-3 py-2 text-xs font-medium ${styles[tone]}`}>
      {children}
    </div>
  );
}
