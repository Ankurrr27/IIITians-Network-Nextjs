"use client";

import { Calendar } from "lucide-react";

interface YearSelectorProps {
  years: number[];
  value: number | null;
  onChange: (y: number | null) => void;
}

export default function YearSelector({ years = [], value, onChange }: YearSelectorProps) {
  if (!years.length) return null;
  const sorted = [...years].sort((a, b) => b - a);
  const latest = sorted[0];

  return (
    <div role="group" aria-label="Filter placement data by year" className="flex min-w-0 items-center gap-1 overflow-x-auto border-b border-slate-200 no-scrollbar">
      <div className="flex shrink-0 items-center gap-1.5 pr-2 text-slate-500">
        <Calendar size={14} />
        <span className="text-[10px] font-semibold uppercase tracking-wider">Year</span>
      </div>
      <button
        type="button"
        onClick={() => onChange(latest)}
        className={`shrink-0 border-b-2 px-3 py-3 text-xs font-semibold transition-colors ${
          value === latest
            ? "border-indigo-600 text-indigo-700"
            : "border-transparent text-slate-500 hover:text-slate-900"
        }`}
      >
        {latest} <span className="ml-1 text-[10px] font-medium opacity-70">Latest</span>
      </button>
      {sorted.filter((y) => y !== latest).map((y) => (
        <button
          type="button"
          key={y}
          onClick={() => onChange(y)}
          className={`shrink-0 border-b-2 px-3 py-3 text-xs font-semibold transition-colors ${
            value === y
              ? "border-indigo-600 text-indigo-700"
              : "border-transparent text-slate-500 hover:text-slate-900"
          }`}
        >
          {y}
        </button>
      ))}
      <button
        type="button"
        onClick={() => onChange(null)}
        className={`shrink-0 border-b-2 px-3 py-3 text-xs font-semibold transition-colors ${
          value === null
            ? "border-indigo-600 text-indigo-700"
            : "border-transparent text-slate-500 hover:text-slate-900"
        }`}
      >
        All years
      </button>
    </div>
  );
}
