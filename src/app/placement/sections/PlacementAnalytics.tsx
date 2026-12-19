"use client";

import React, { useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  BarChart, Bar, Cell, PieChart, Pie, Legend
} from "recharts";
import { TrendingUp, Award, Percent, Briefcase } from "lucide-react";
import { formatLpa, summarizePlacementYear, summarizeAllYears, type YearSummary } from "@/lib/placementInsights";
import type { IPlacement, YearlyPlacement } from "@/types";

interface PlacementAnalyticsProps {
  data: IPlacement | null;
  selectedCollegeName: string | null;
  year: number | null;
  yearData: YearlyPlacement | null;
}

const COLORS = ["#4f46e5", "#cbd5e1"]; // Indigo primary, Slate secondary

interface TooltipPayloadItem {
  value?: number | string;
  name?: string;
  color?: string;
  fill?: string;
  payload?: { percentage?: string | number };
}

interface GlassTooltipProps {
  active?: boolean;
  payload?: TooltipPayloadItem[];
  label?: string | number;
  formatter?: (value: unknown, name: unknown, item: TooltipPayloadItem) => [string, string];
}

// Sleek Custom Tooltip Component for Charts
function GlassTooltip({ active, payload, label, formatter }: GlassTooltipProps) {
  if (active && payload && payload.length) {
    return (
      <div className="rounded-2xl border border-white/20 bg-slate-950/90 p-4 text-xs font-bold text-white shadow-2xl backdrop-blur-md">
        <p className="mb-2 text-slate-400">Record: {label}</p>
        <div className="space-y-1.5">
          {payload.map((item, idx: number) => {
            const formatted = formatter ? formatter(item.value, item.name, item) : [`${item.value ?? ""}`, `${item.name ?? ""}`];
            return (
              <div key={idx} className="flex items-center gap-2">
                <span className="h-2 w-2 rounded-full" style={{ backgroundColor: item.color || item.fill }} />
                <span className="text-white">
                  {formatted[1]}: <span className="font-extrabold text-indigo-400">{formatted[0]}</span>
                </span>
              </div>
            );
          })}
        </div>
      </div>
    );
  }
  return null;
}

export default function PlacementAnalytics({
  data,
  selectedCollegeName,
  year,
  yearData,
}: PlacementAnalyticsProps) {
  const [activeTab, setActiveTab] = useState<string>("");

  // Process Summaries
  const summaries: YearSummary[] = useMemo(() => {
    if (!data?.yearlyPlacements) return [];
    return summarizeAllYears(data.yearlyPlacements);
  }, [data]);

  const currentSummary = useMemo(() => {
    if (!yearData) return null;
    return summarizePlacementYear(yearData);
  }, [yearData]);

  // Determine valid metrics
  const hasPlacementRate = currentSummary && currentSummary.placementRate > 0;
  const hasHighestPkg = currentSummary && currentSummary.highestPackage > 0;
  const hasAvgPkg = currentSummary && currentSummary.averagePackage > 0;
  const hasMedianPkg = currentSummary && currentSummary.medianPackage > 0;
  const hasStudentsCount = currentSummary && currentSummary.totalStudents > 0 && currentSummary.studentsPlaced > 0;

  // Yearly Growth Data
  const growthData = useMemo(() => {
    if (summaries.length < 2) return [];
    return [...summaries]
      .sort((a, b) => a.year - b.year)
      .map((s) => ({
        year: s.year,
        placementRate: s.placementRate > 0 ? parseFloat(s.placementRate.toFixed(1)) : null,
        avgPackage: s.averagePackage > 0 ? parseFloat(s.averagePackage.toFixed(2)) : null,
        highestPackage: s.highestPackage > 0 ? parseFloat(s.highestPackage.toFixed(2)) : null,
      }));
  }, [summaries]);

  const hasGrowthTrends = useMemo(() => {
    return growthData.length >= 2 && growthData.some(d => d.avgPackage !== null || d.placementRate !== null);
  }, [growthData]);

  // Branch Performance
  const branchData = useMemo(() => {
    if (!yearData?.placements) return [];
    return yearData.placements
      .map((p) => ({
        branch: p.branch || "Unknown",
        placementRate: p.placementPercentage > 0 ? parseFloat(p.placementPercentage.toFixed(1)) : null,
        avgPackage: p.averagePackage > 0 ? parseFloat(p.averagePackage.toFixed(2)) : null,
        highestPackage: p.highestPackage > 0 ? parseFloat(p.highestPackage.toFixed(2)) : null,
      }))
      .sort((a, b) => (b.placementRate || 0) - (a.placementRate || 0));
  }, [yearData]);

  const hasBranchComparison = useMemo(() => {
    return branchData.length > 0 && branchData.some(b => b.placementRate !== null || b.avgPackage !== null);
  }, [branchData]);

  // Placed Ratio Pie Chart Data
  const pieData = useMemo(() => {
    if (!currentSummary || !hasStudentsCount) return [];
    const placed = currentSummary.studentsPlaced;
    const unplaced = Math.max(0, currentSummary.totalStudents - placed);
    const total = currentSummary.totalStudents;
    return [
      { name: "Placed", value: placed, percentage: ((placed / total) * 100).toFixed(1) },
      { name: "Unplaced", value: unplaced, percentage: ((unplaced / total) * 100).toFixed(1) },
    ];
  }, [currentSummary, hasStudentsCount]);

  // Available Tabs
  const availableTabs = useMemo(() => {
    const tabs = [];
    if (hasBranchComparison) {
      tabs.push({ id: "branch", label: "Branch Breakdown" });
    }
    if (hasGrowthTrends) {
      tabs.push({ id: "trends", label: "Historical Trends" });
    }
    if (pieData.length > 0) {
      tabs.push({ id: "ratio", label: "Placement Ratio" });
    }
    return tabs;
  }, [hasBranchComparison, hasGrowthTrends, pieData]);

  // Derive active tab without calling setState inside an effect
  const resolvedActiveTab = useMemo(() => {
    if (availableTabs.length === 0) return "";
    return availableTabs.some((t) => t.id === activeTab) ? activeTab : availableTabs[0].id;
  }, [availableTabs, activeTab]);

  if (!currentSummary) return null;

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* ─── METRICS STATS DASHBOARD ─── */}

      {/* Mobile: unified 2x2 panel with dividers */}
      <div className="sm:hidden">
        <div className="grid grid-cols-2 divide-x divide-y divide-slate-200 border-y border-slate-200 bg-white/70">

          {hasPlacementRate && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="p-4">
              <span className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wide text-slate-600">
                <Percent className="h-3 w-3 text-indigo-600" /> Placed
              </span>
              <div className="mt-1.5 flex items-center justify-between">
                <p className="text-xl font-black tracking-tight text-slate-950">{currentSummary.placementRate.toFixed(1)}%</p>
                <div className="relative flex h-10 w-10 shrink-0 items-center justify-center">
                  <svg viewBox="0 0 56 56" className="absolute h-full w-full -rotate-90">
                    <circle cx="28" cy="28" r="23" className="stroke-slate-100 fill-none" strokeWidth="4" />
                    <circle cx="28" cy="28" r="23" className="stroke-indigo-600 fill-none" strokeWidth="4"
                      strokeDasharray={2 * Math.PI * 23}
                      strokeDashoffset={(2 * Math.PI * 23) * (1 - currentSummary.placementRate / 100)}
                      strokeLinecap="round" />
                  </svg>
                  <span className="text-[10px] font-black text-indigo-800">{Math.round(currentSummary.placementRate)}%</span>
                </div>
              </div>
            </motion.div>
          )}

          {hasHighestPkg && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.04 }} className="p-4">
              <span className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wide text-slate-600">
                <Award className="h-3 w-3 text-rose-500" /> Offer
                <span className="ml-auto rounded-full bg-rose-50 px-1.5 py-0.5 text-[8px] font-black text-rose-700">MAX</span>
              </span>
              <p className="mt-1.5 text-xl font-black tracking-tight text-slate-900">{formatLpa(currentSummary.highestPackage)}</p>
              <p className="mt-0.5 truncate text-[10px] font-semibold text-rose-700">{currentSummary.topBranch?.branch ?? "All branches"}</p>
            </motion.div>
          )}

          {hasAvgPkg && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.08 }} className="p-4">
              <span className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wide text-slate-600">
                <Briefcase className="h-3 w-3 text-emerald-500" /> Avg Pkg
                <span className="ml-auto rounded-full bg-emerald-50 px-1.5 py-0.5 text-[8px] font-black text-emerald-700">MEAN</span>
              </span>
              <p className="mt-1.5 text-xl font-black tracking-tight text-slate-900">{formatLpa(currentSummary.averagePackage)}</p>
              <p className="mt-0.5 text-[10px] font-semibold text-emerald-700">{currentSummary.branchCount} branches</p>
            </motion.div>
          )}

          {hasMedianPkg && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.12 }} className="p-4">
              <span className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wide text-slate-600">
                <TrendingUp className="h-3 w-3 text-amber-500" /> Median
                <span className="ml-auto rounded-full bg-amber-50 px-1.5 py-0.5 text-[8px] font-black text-amber-700">MED</span>
              </span>
              <p className="mt-1.5 text-xl font-black tracking-tight text-slate-900">{formatLpa(currentSummary.medianPackage)}</p>
            </motion.div>
          )}

        </div>
      </div>

      {/* Desktop: individual hover cards */}
      <div className="hidden sm:grid sm:grid-cols-2 sm:divide-x sm:divide-y sm:divide-slate-200 sm:border-y sm:border-slate-200 lg:grid-cols-4 lg:divide-y-0">

        {hasPlacementRate && (
          <motion.div initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }}
            className="relative flex items-center justify-between px-4 py-5 sm:px-5">
            <div className="space-y-1.5 min-w-0 z-10">
              <span className="flex items-center gap-1.5 text-[11px] font-black uppercase tracking-wider text-slate-400"><Percent className="h-3.5 w-3.5 text-indigo-600" />Placement Rate</span>
              <p className="text-3xl font-black tracking-tight text-slate-900">{currentSummary.placementRate.toFixed(1)}%</p>
              <p className="text-[11px] font-bold text-indigo-600/70">{currentSummary.studentsPlaced}/{currentSummary.totalStudents} students</p>
            </div>
            <div className="relative flex h-16 w-16 shrink-0 items-center justify-center z-10">
              <svg viewBox="0 0 56 56" className="absolute h-full w-full -rotate-90">
                <circle cx="28" cy="28" r="23" className="stroke-slate-100 fill-none" strokeWidth="4" />
                <circle cx="28" cy="28" r="23" className="stroke-indigo-600 fill-none transition-all duration-1000 ease-out" strokeWidth="4"
                  strokeDasharray={2 * Math.PI * 23} strokeDashoffset={(2 * Math.PI * 23) * (1 - currentSummary.placementRate / 100)} strokeLinecap="round" />
              </svg>
              <span className="text-xs font-black text-indigo-700">{Math.round(currentSummary.placementRate)}%</span>
            </div>
          </motion.div>
        )}

        {hasHighestPkg && (
          <motion.div initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.04 }}
            className="relative px-4 py-5 sm:px-5">
            <div className="flex items-center justify-between gap-1 z-10 relative">
              <span className="flex items-center gap-1.5 text-[11px] font-black uppercase tracking-wider text-slate-400"><Award className="h-4 w-4 text-rose-500" />Highest Offer</span>
              <span className="rounded-full bg-rose-50 px-2.5 py-0.5 text-[10px] font-black text-rose-700 uppercase">Max</span>
            </div>
            <div className="mt-5 z-10 relative">
              <p className="text-3xl font-black tracking-tight text-slate-900">{formatLpa(currentSummary.highestPackage)}</p>
              <p className="mt-1 text-[11px] font-bold text-rose-600/70 truncate">{currentSummary.topBranch ? `Lead: ${currentSummary.topBranch.branch}` : "All branches"}</p>
            </div>
          </motion.div>
        )}

        {hasAvgPkg && (
          <motion.div initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.08 }}
            className="relative px-4 py-5 sm:px-5">
            <div className="flex items-center justify-between gap-1 z-10 relative">
              <span className="flex items-center gap-1.5 text-[11px] font-black uppercase tracking-wider text-slate-400"><Briefcase className="h-4 w-4 text-emerald-500" />Avg Package</span>
              <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[10px] font-black text-emerald-700 uppercase">Mean</span>
            </div>
            <div className="mt-5 z-10 relative">
              <p className="text-3xl font-black tracking-tight text-slate-900">{formatLpa(currentSummary.averagePackage)}</p>
              <p className="mt-1 text-[11px] font-bold text-emerald-600/70">Across {currentSummary.branchCount} branches</p>
            </div>
          </motion.div>
        )}

        {hasMedianPkg && (
          <motion.div initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.12 }}
            className="relative px-4 py-5 sm:px-5">
            <div className="flex items-center justify-between gap-1 z-10 relative">
              <span className="flex items-center gap-1.5 text-[11px] font-black uppercase tracking-wider text-slate-400"><TrendingUp className="h-4 w-4 text-amber-500" />Median Pkg</span>
              <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-[10px] font-black text-amber-700 uppercase">Median</span>
            </div>
            <div className="mt-5 z-10 relative">
              <p className="text-3xl font-black tracking-tight text-slate-900">{formatLpa(currentSummary.medianPackage)}</p>
              <p className="mt-1 text-[11px] font-bold text-amber-600/70">Departmental median value</p>
            </div>
          </motion.div>
        )}

      </div>

      {/* ─── YEAR-BY-YEAR SNAPSHOTS ─── */}
      {summaries.length > 1 && (
        <motion.div 
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="rounded-2xl border border-slate-200 bg-white p-3 shadow-sm sm:p-4"
        >
          <div className="mb-3 flex items-center gap-2 text-xs font-bold uppercase tracking-[0.12em] text-slate-700">
            <TrendingUp className="h-4 w-4 text-indigo-700" />
            Year-by-Year
          </div>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 sm:gap-3 lg:grid-cols-3">
            {summaries.map((s) => (
              <div 
                key={s.year} 
                className={`min-w-0 rounded-xl border p-3 ${
                  s.year === year 
                    ? "border-indigo-300 bg-indigo-50/70"
                    : "border-slate-200 bg-slate-50/70"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className={`text-base font-bold ${s.year === year ? "text-indigo-800" : "text-slate-950"}`}>{s.year}</span>
                  <span className="whitespace-nowrap rounded-full border border-slate-200 bg-white px-2 py-1 text-[10px] font-semibold text-slate-700">
                    {s.branchCount} branches
                  </span>
                </div>
                <div className="mt-3 grid grid-cols-3 gap-2">
                  {s.averagePackage > 0 && (
                    <div className="min-w-0 px-2 py-1 first:border-l-0 first:pl-0 [&:not(:first-child)]:border-l [&:not(:first-child)]:border-slate-200">
                      <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-600">Average</p>
                      <p className="mt-1 whitespace-nowrap text-sm font-bold tabular-nums text-slate-950">{s.averagePackage.toFixed(1)} LPA</p>
                    </div>
                  )}
                  {s.highestPackage > 0 && (
                    <div className="min-w-0 px-2 py-1 first:border-l-0 first:pl-0 [&:not(:first-child)]:border-l [&:not(:first-child)]:border-slate-200">
                      <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-600">Highest</p>
                      <p className="mt-1 whitespace-nowrap text-sm font-bold tabular-nums text-slate-950">{s.highestPackage.toFixed(1)} LPA</p>
                    </div>
                  )}
                  {s.placementRate > 0 && (
                    <div className="min-w-0 px-2 py-1 first:border-l-0 first:pl-0 [&:not(:first-child)]:border-l [&:not(:first-child)]:border-slate-200">
                      <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-600">Placed</p>
                      <p className="mt-1 text-sm font-bold tabular-nums text-indigo-800">{s.placementRate.toFixed(0)}%</p>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </motion.div>
      )}

      {/* ─── CHARTS SECTION ─── */}
      {availableTabs.length > 0 && (
        <div className="border-y border-slate-200 bg-white/60 py-4 sm:py-5">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3 sm:pb-4">
            <div>
              <h3 className="text-sm font-bold text-slate-900 sm:text-lg">Analytics</h3>
              <p className="text-xs font-medium text-slate-500 hidden sm:block">Department metrics for {selectedCollegeName}</p>
            </div>

            {/* Mobile: native select dropdown */}
            <select
            className="sm:hidden rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700"
              value={resolvedActiveTab}
              onChange={(e) => setActiveTab(e.target.value)}
            >
              {availableTabs.map((t) => (
                <option key={t.id} value={t.id}>{t.label}</option>
              ))}
            </select>

            {/* Desktop: sliding pills */}
            <div className="hidden self-start gap-1 border-b border-slate-200 sm:flex">
              {availableTabs.map((t) => (
                <button
                  key={t.id}
                  onClick={() => setActiveTab(t.id)}
                  className={`shrink-0 border-b-2 px-3 py-2 text-xs font-semibold transition-colors ${
                    resolvedActiveTab === t.id
                      ? "border-indigo-600 text-indigo-700"
                      : "border-transparent text-slate-500 hover:text-slate-900"
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-4 sm:mt-6 min-h-[260px]">
            <AnimatePresence mode="wait">
              {resolvedActiveTab === "branch" && hasBranchComparison && (
                <motion.div
                  key="branch-tab"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.2 }}
                >
                  <div className={`mx-auto w-full ${branchData.length <= 3 ? "max-w-3xl" : ""}`}>
                    <ResponsiveContainer width="100%" height={280}>
                      <BarChart data={branchData} margin={{ top: 10, right: 10, left: -25, bottom: 5 }}>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                        <XAxis dataKey="branch" stroke="#94a3b8" style={{ fontSize: "10px", fontWeight: 700 }} />
                        <YAxis stroke="#94a3b8" style={{ fontSize: "10px" }} />
                        <Tooltip
                          content={<GlassTooltip />}
                          formatter={(value, name) => {
                            if (name === "highestPackage") return [`${value} LPA`, "Highest"];
                            if (name === "avgPackage") return [`${value} LPA`, "Average"];
                            if (name === "placementRate") return [`${value}%`, "Placement Rate"];
                            return [value, name];
                          }}
                        />
                        <Legend verticalAlign="top" height={36} wrapperStyle={{ fontSize: "11px", fontWeight: 700 }} />
                        {branchData.some(b => b.placementRate !== null) && (
                          <Bar dataKey="placementRate" name="Placement Rate (%)" fill="#4f46e5" radius={[4, 4, 0, 0]} maxBarSize={32} />
                        )}
                        {branchData.some(b => b.avgPackage !== null) && (
                          <Bar dataKey="avgPackage" name="Average Package (LPA)" fill="#10b981" radius={[4, 4, 0, 0]} maxBarSize={32} />
                        )}
                        {branchData.some(b => b.highestPackage !== null) && (
                          <Bar dataKey="highestPackage" name="Highest Package (LPA)" fill="#f43f5e" radius={[4, 4, 0, 0]} maxBarSize={32} />
                        )}
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </motion.div>
              )}

              {resolvedActiveTab === "trends" && hasGrowthTrends && (
                <motion.div
                  key="trends-tab"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.2 }}
                >
                  <ResponsiveContainer width="100%" height={280}>
                    <AreaChart data={growthData} margin={{ top: 10, right: 10, left: -25, bottom: 5 }}>
                      <defs>
                        <linearGradient id="colorAvg" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#10b981" stopOpacity={0.2} />
                          <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                        </linearGradient>
                        <linearGradient id="colorRate" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#4f46e5" stopOpacity={0.2} />
                          <stop offset="95%" stopColor="#4f46e5" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                      <XAxis dataKey="year" stroke="#94a3b8" style={{ fontSize: "10px", fontWeight: 700 }} type="number" domain={["dataMin - 0.2", "dataMax + 0.2"]} tickCount={growthData.length} />
                      <YAxis yAxisId="left" stroke="#4f46e5" style={{ fontSize: "10px" }} />
                      <YAxis yAxisId="right" orientation="right" stroke="#10b981" style={{ fontSize: "10px" }} />
                      <Tooltip
                        content={<GlassTooltip />}
                        formatter={(value, name) => {
                          if (name === "placementRate") return [`${value}%`, "Placement Rate"];
                          if (name === "avgPackage") return [`${value} LPA`, "Average Package"];
                          if (name === "highestPackage") return [`${value} LPA`, "Highest Package"];
                          return [value, name];
                        }}
                      />
                      <Legend verticalAlign="top" height={36} wrapperStyle={{ fontSize: "11px", fontWeight: 700 }} />
                      {growthData.some(d => d.placementRate !== null) && (
                        <Area yAxisId="left" type="monotone" dataKey="placementRate" name="Placement Rate (%)" stroke="#4f46e5" strokeWidth={2.5} fillOpacity={1} fill="url(#colorRate)" dot={{ fill: "#4f46e5", r: 5 }} />
                      )}
                      {growthData.some(d => d.avgPackage !== null) && (
                        <Area yAxisId="right" type="monotone" dataKey="avgPackage" name="Average Package (LPA)" stroke="#10b981" strokeWidth={2.5} fillOpacity={1} fill="url(#colorAvg)" dot={{ fill: "#10b981", r: 5 }} />
                      )}
                    </AreaChart>
                  </ResponsiveContainer>
                </motion.div>
              )}

              {resolvedActiveTab === "ratio" && pieData.length > 0 && (
                <motion.div
                  key="ratio-tab"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.2 }}
                  className="flex flex-col items-center justify-center gap-10 py-6 sm:flex-row"
                >
                  <ResponsiveContainer width={190} height={190}>
                    <PieChart>
                      <Pie
                        data={pieData}
                        cx="50%"
                        cy="50%"
                        innerRadius={50}
                        outerRadius={75}
                        paddingAngle={4}
                        dataKey="value"
                      >
                        {pieData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip
                        content={<GlassTooltip />}
                        formatter={(value, name, prop) => {
                          const pct = (prop as { payload?: { percentage?: string | number } } | undefined)?.payload?.percentage ?? 0;
                          return [`${value} students (${pct}%)`, String(name ?? "Students")];
                        }}
                      />
                    </PieChart>
                  </ResponsiveContainer>

                  <div className="space-y-3 min-w-[200px]">
                    <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-wider">Employment Ratio</h4>
                    {pieData.map((item, idx) => (
                      <div key={item.name} className="flex items-center gap-3 border-b border-slate-100 py-2.5 text-sm text-slate-700">
                        <div className="h-3 w-3 rounded-full shrink-0" style={{ backgroundColor: COLORS[idx] }}></div>
                        <span>
                          {item.name}: <span className="font-black text-slate-900">{item.value}</span>
                          <span className="text-[10px] text-slate-400 ml-1.5">({item.percentage}%)</span>
                        </span>
                      </div>
                    ))}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      )}
    </div>
  );
}
