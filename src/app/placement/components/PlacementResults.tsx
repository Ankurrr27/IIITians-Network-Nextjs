"use client";

import { useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Award, Filter, ArrowUpDown } from "lucide-react";
import { summarizePlacementYear, type PlacementRow, type YearlyPlacement } from "@/lib/placementInsights";
import type { IPlacement } from "@/types";
import PlacementAnalytics from "../sections/PlacementAnalytics";

interface PlacementResultsProps {
  data: IPlacement | null;
  year: number | null;
  yearData: YearlyPlacement | null;
  selectedCollegeName: string | null;
}

export default function PlacementResults({
  data,
  year,
  yearData,
  selectedCollegeName,
}: PlacementResultsProps) {
  const summary = yearData ? summarizePlacementYear(yearData) : null;
  const [filterQuery, setFilterQuery] = useState("");
  const [sortField, setSortField] = useState<keyof PlacementRow>("placementPercentage");
  const [sortAsc, setSortAsc] = useState<boolean>(false);

  const rawPlacements = useMemo<PlacementRow[]>(() => yearData?.placements || [], [yearData]);

  const processedPlacements = useMemo(() => {
    let result = [...rawPlacements];

    if (filterQuery.trim()) {
      const query = filterQuery.toLowerCase().trim();
      result = result.filter((placement) => placement.branch?.toLowerCase().includes(query));
    }

    result.sort((a, b) => {
      const valA = a[sortField];
      const valB = b[sortField];

      if (typeof valA === "number" && typeof valB === "number") {
        return sortAsc ? valA - valB : valB - valA;
      }

      return sortAsc
        ? String(valA).localeCompare(String(valB))
        : String(valB).localeCompare(String(valA));
    });

    return result;
  }, [rawPlacements, filterQuery, sortField, sortAsc]);

  const toggleSort = (field: keyof PlacementRow) => {
    if (sortField === field) {
      setSortAsc((value) => !value);
      return;
    }

    setSortField(field);
    setSortAsc(false);
  };

  const topBranch = rawPlacements.length > 0
    ? [...rawPlacements].sort((a, b) => b.placementPercentage - a.placementPercentage)[0]
    : null;

  const showHighestCol = useMemo(
    () => rawPlacements.some((placement) => placement.highestPackage > 0),
    [rawPlacements]
  );
  const showAverageCol = useMemo(
    () => rawPlacements.some((placement) => placement.averagePackage > 0),
    [rawPlacements]
  );
  const showPlacedCol = useMemo(
    () => rawPlacements.some((placement) => placement.placementPercentage > 0),
    [rawPlacements]
  );

  const hasTableData = showHighestCol || showAverageCol || showPlacedCol;

  if (!summary) return null;

  return (
    <div className="space-y-4 sm:space-y-6">
      <header className="flex flex-col gap-3 border-b border-slate-200 pb-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="mb-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-indigo-700">
            Campus report
          </p>
          <h2 className="text-2xl font-semibold tracking-tight text-slate-950 sm:text-3xl">
            {selectedCollegeName}
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            {year ? `${year} placement outcomes` : "Placement outcomes across all available years"}
          </p>
        </div>
        {yearData && yearData.placements.length > 0 && (
          <span className="text-xs font-medium text-slate-500">
            {yearData.placements.length} branches reported
          </span>
        )}
      </header>

      <PlacementAnalytics
        data={data}
        selectedCollegeName={selectedCollegeName}
        year={year}
        yearData={yearData}
      />

      {rawPlacements.length > 0 && hasTableData && (
        <section className="border-y border-slate-200 bg-white/70">
          <div className="flex flex-col gap-3 border-b border-slate-200 py-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h3 className="text-base font-semibold tracking-tight text-slate-950 sm:text-lg">Branch details</h3>
              <p className="mt-1 text-xs text-slate-500">Ranked by placement rate</p>
            </div>

            <label className="relative flex min-h-10 w-full items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 sm:w-64">
              <Filter className="mr-2 h-4 w-4 text-slate-400" />
              <input
                value={filterQuery}
                onChange={(event) => setFilterQuery(event.target.value)}
                placeholder="Filter branch..."
                aria-label="Filter branches"
                className="w-full bg-transparent text-sm text-slate-700 outline-none placeholder:text-slate-400"
              />
            </label>
          </div>

          {/* ── Mobile: stacked list ── */}
          <div className="sm:hidden divide-y divide-slate-100">
            <AnimatePresence initial={false}>
              {processedPlacements.map((placement, index: number) => {
                const isTop = topBranch && placement.branch === topBranch.branch;
                const pct = placement.placementPercentage;
                const { pillBg, tier } = getPlacementTier(pct);
                return (
                  <motion.div
                    key={placement.branch}
                    layoutId={`row-m-${placement.branch}`}
                    className={`flex items-center justify-between gap-3 px-4 py-3 ${isTop ? "bg-indigo-50/20" : ""}`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="text-xs font-black text-slate-300 w-5 shrink-0 text-center">{index + 1}</span>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="text-sm font-bold text-slate-900 truncate">{placement.branch}</span>
                          {isTop && (
                            <span className="inline-flex items-center gap-0.5 rounded-full bg-indigo-100 px-1.5 py-0.5 text-[8px] font-black uppercase tracking-wide text-indigo-700 shrink-0">
                              <Award className="h-2 w-2" /> Top
                            </span>
                          )}
                        </div>
                        <span className="text-[10px] font-bold uppercase text-slate-400">{tier}</span>
                      </div>
                    </div>
                    <div className="flex flex-col items-end gap-1 shrink-0">
                      {showPlacedCol && placement.placementPercentage > 0 && (
                        <span className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-bold ${pillBg}`}>
                          {placement.placementPercentage}%
                        </span>
                      )}
                      {showHighestCol && placement.highestPackage > 0 && (
                        <span className="text-[11px] font-semibold text-indigo-600">{placement.highestPackage.toFixed(1)} LPA</span>
                      )}
                    </div>
                  </motion.div>
                );
              })}
            </AnimatePresence>
            {processedPlacements.length === 0 && (
              <div className="py-8 text-center text-xs font-bold text-slate-400">No departments match your filter.</div>
            )}
          </div>

          {/* ── Desktop: full table ── */}
          <div className="hidden overflow-x-auto sm:block">
            <table className="w-full min-w-[760px] border-collapse text-left text-sm">
              <thead className="border-b border-slate-200 text-[10px] font-semibold uppercase tracking-[0.12em] text-slate-500">
                <tr>
                  <th className="px-6 py-4">#</th>
                  <SortableHeader label="Branch" onClick={() => toggleSort("branch")} />
                  {showHighestCol && <SortableHeader label="Highest" align="right" onClick={() => toggleSort("highestPackage")} />}
                  {showAverageCol && <SortableHeader label="Average" align="right" onClick={() => toggleSort("averagePackage")} />}
                  {showPlacedCol && <SortableHeader label="Placed" align="right" onClick={() => toggleSort("placementPercentage")} />}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                <AnimatePresence initial={false}>
                  {processedPlacements.map((placement, index: number) => {
                    const isTop = topBranch && placement.branch === topBranch.branch;
                    const pct = placement.placementPercentage;
                    const { barBg, pillBg, tier } = getPlacementTier(pct);

                    return (
                      <motion.tr
                        key={placement.branch}
                        layoutId={`row-${placement.branch}`}
                        className={`transition hover:bg-slate-50/60 ${isTop ? "bg-indigo-50/20" : ""}`}
                      >
                        <td className="px-6 py-4 text-xs tabular-nums text-slate-400">{String(index + 1).padStart(2, "0")}</td>
                        <td className="px-6 py-4 font-medium text-slate-900">
                          <div className="flex flex-col gap-1">
                            <span className="flex items-center gap-2">
                              {placement.branch}
                              {isTop && (
                                <span className="inline-flex items-center gap-0.5 rounded-full bg-indigo-100 px-2 py-0.5 text-[9px] font-black uppercase tracking-wide text-indigo-700">
                                  <Award className="h-2.5 w-2.5" /> Top
                                </span>
                              )}
                            </span>
                            <span className="text-[10px] font-medium uppercase tracking-wide text-slate-400">{tier}</span>
                          </div>
                        </td>
                        {showHighestCol && (
                          <td className="px-6 py-4 text-right font-semibold tabular-nums text-indigo-700">
                            {placement.highestPackage > 0 ? `${placement.highestPackage.toFixed(1)} LPA` : "-"}
                          </td>
                        )}
                        {showAverageCol && (
                          <td className="px-6 py-4 text-right font-medium tabular-nums text-slate-800">
                            {placement.averagePackage > 0 ? `${placement.averagePackage.toFixed(1)} LPA` : "-"}
                          </td>
                        )}
                        {showPlacedCol && (
                          <td className="px-6 py-5 text-right">
                            <div className="flex flex-col items-end gap-2">
                              {placement.placementPercentage > 0 ? (
                                <>
                                  <span className={`inline-flex items-center rounded-full border px-2.5 py-1 text-xs font-bold ${pillBg}`}>
                                    {placement.placementPercentage}%
                                  </span>
                                  <div className="hidden h-1.5 w-24 overflow-hidden rounded-full bg-slate-100 sm:block">
                                    <div className={`h-full rounded-full ${barBg}`} style={{ width: `${pct}%` }} />
                                  </div>
                                </>
                              ) : (
                                <span className="font-bold text-slate-400">-</span>
                              )}
                            </div>
                          </td>
                        )}
                      </motion.tr>
                    );
                  })}
                </AnimatePresence>
                {processedPlacements.length === 0 && (
                  <tr>
                    <td colSpan={5} className="bg-slate-50/10 py-12 text-center text-xs font-bold text-slate-400">
                      No departments match your filter.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
      )}

    </div>
  );
}

function SortableHeader({
  label,
  align = "left",
  onClick,
}: {
  label: string;
  align?: "left" | "right";
  onClick: () => void;
}) {
  return (
    <th
      className={`cursor-pointer px-6 py-4 transition hover:text-slate-900 ${align === "right" ? "text-right" : ""}`}
      onClick={onClick}
    >
      <div className={`flex items-center gap-1.5 ${align === "right" ? "justify-end" : ""}`}>
        {label}
        <ArrowUpDown size={12} />
      </div>
    </th>
  );
}

function getPlacementTier(pct: number) {
  if (pct >= 90) {
    return {
      barBg: "bg-emerald-500",
      pillBg: "bg-emerald-50 text-emerald-700 border-emerald-100",
      tier: "Tier 1",
    };
  }

  if (pct >= 75) {
    return {
      barBg: "bg-amber-500",
      pillBg: "bg-amber-50 text-amber-700 border-amber-100",
      tier: "Tier 2",
    };
  }

  return {
    barBg: "bg-rose-500",
    pillBg: "bg-rose-50 text-rose-700 border-rose-100",
    tier: "Tier 3",
  };
}
