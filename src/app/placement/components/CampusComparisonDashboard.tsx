"use client";

import { summarizePlacementYear, type YearlyPlacement } from "@/lib/placementInsights";

interface PlacementDataLike {
  yearlyPlacements?: YearlyPlacement[];
}

interface CampusComparisonDashboardProps {
  primaryName: string;
  primaryData: PlacementDataLike | null;
  primaryYear: number | null;
  compareName: string;
  compareData: PlacementDataLike | null;
}

export default function CampusComparisonDashboard({
  primaryName,
  primaryData,
  primaryYear,
  compareName,
  compareData
}: CampusComparisonDashboardProps) {
  
  // Extract latest years
  const primaryYearData = primaryYear 
    ? primaryData?.yearlyPlacements?.find((y) => y.year === primaryYear)
    : [...(primaryData?.yearlyPlacements || [])].sort((a, b) => b.year - a.year)[0];
    
  const compareYearData = [...(compareData?.yearlyPlacements || [])].sort((a, b) => b.year - a.year)[0];

  const primarySummary = primaryYearData ? summarizePlacementYear(primaryYearData) : null;
  const compareSummary = compareYearData ? summarizePlacementYear(compareYearData) : null;

  if (!primarySummary || !compareSummary) {
    return (
      <div className="rounded-2xl bg-slate-100 p-6 text-center text-sm font-bold text-slate-500">
        Incomplete data sets to compare. Make sure both campuses have valid metrics.
      </div>
    );
  }

  // Differentials
  const diffAvg = primarySummary.averagePackage - compareSummary.averagePackage;
  const diffMax = primarySummary.highestPackage - compareSummary.highestPackage;
  const diffRate = primarySummary.placementRate - compareSummary.placementRate;

  return (
    <div className="grid divide-y divide-slate-200 border-y border-slate-200 md:grid-cols-3 md:divide-x md:divide-y-0">
      {/* Average Package Comparison */}
      <ComparisonMetricCard
        label="Average Package"
        primaryVal={primarySummary.averagePackage}
        compareVal={compareSummary.averagePackage}
        diff={diffAvg}
        primaryLabel={primaryName}
        compareLabel={compareName}
        isLpa={true}
      />

      {/* Highest Package Comparison */}
      <ComparisonMetricCard
        label="Highest Package"
        primaryVal={primarySummary.highestPackage}
        compareVal={compareSummary.highestPackage}
        diff={diffMax}
        primaryLabel={primaryName}
        compareLabel={compareName}
        isLpa={true}
      />

      {/* Placement Rate Comparison */}
      <ComparisonMetricCard
        label="Placement Rate"
        primaryVal={primarySummary.placementRate}
        compareVal={compareSummary.placementRate}
        diff={diffRate}
        primaryLabel={primaryName}
        compareLabel={compareName}
        isLpa={false}
      />
    </div>
  );
}

interface ComparisonMetricCardProps {
  label: string;
  primaryVal: number;
  compareVal: number;
  diff: number;
  primaryLabel: string;
  compareLabel: string;
  isLpa: boolean;
}

function ComparisonMetricCard({
  label,
  primaryVal,
  compareVal,
  diff,
  primaryLabel,
  compareLabel,
  isLpa
}: ComparisonMetricCardProps) {
  const format = (v: number) => isLpa ? `${v.toFixed(1)} LPA` : `${v.toFixed(0)}%`;
  const isPos = diff >= 0;

  // Max value for comparative bar scaling
  const maxBar = Math.max(primaryVal, compareVal, 1);
  const primaryPct = (primaryVal / maxBar) * 100;
  const comparePct = (compareVal / maxBar) * 100;

  return (
    <div className="space-y-4 px-1 py-5 sm:px-5">
      <div>
        <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-500">{label}</p>
        <div className="mt-2 flex flex-wrap items-baseline gap-x-2 gap-y-1">
          <span className="text-2xl font-semibold tracking-tight text-slate-950">{format(primaryVal)}</span>
          <span className={`text-xs font-semibold ${
            isPos ? "bg-emerald-50 text-emerald-700" : "bg-rose-50 text-rose-700"
          }`}>
            {isPos ? "+" : ""}{isLpa ? `${diff.toFixed(1)} LPA` : `${diff.toFixed(0)}%`}
          </span>
        </div>
      </div>

      {/* Comparative Bars */}
      <div className="space-y-3 pt-1">
        <div>
          <div className="mb-1 flex justify-between gap-3 text-[11px]">
            <span className="max-w-[65%] truncate text-slate-500">{primaryLabel}</span>
            <span className="font-medium tabular-nums text-slate-800">{format(primaryVal)}</span>
          </div>
          <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
            <div className="h-full rounded-full bg-indigo-600" style={{ width: `${primaryPct}%` }}></div>
          </div>
        </div>

        <div>
          <div className="mb-1 flex justify-between gap-3 text-[11px]">
            <span className="max-w-[65%] truncate text-slate-500">{compareLabel}</span>
            <span className="font-medium tabular-nums text-slate-800">{format(compareVal)}</span>
          </div>
          <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
            <div className="h-full rounded-full bg-slate-300" style={{ width: `${comparePct}%` }}></div>
          </div>
        </div>
      </div>
    </div>
  );
}
