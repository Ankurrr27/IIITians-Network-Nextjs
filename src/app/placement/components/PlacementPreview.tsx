"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import api from "@/lib/apiClient";
import { formatLpa, summarizePlacementCollection } from "@/lib/placementInsights";
import { ArrowUpRight, Building2 } from "lucide-react";
import { iiitCampuses } from "@/data/iiitCampuses";

interface PlacementPreviewProps {
  onSelectCollege: (name: string) => void;
}

export default function PlacementPreview({ onSelectCollege }: PlacementPreviewProps) {
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get("/placements")
      .then((res) => setItems(summarizePlacementCollection(res.data || []).slice(0, 9)))
      .catch(() => setItems([]))
      .finally(() => setLoading(false));
  }, []);

  const getLogo = (collegeName: string) => {
    if (!collegeName) return "";
    const cleanName = collegeName.toLowerCase().replace(/[^a-z0-9]/g, "");
    const campus = iiitCampuses.find((item) => {
      const cleanCampus = item.name.toLowerCase().replace(/[^a-z0-9]/g, "");
      return cleanCampus.includes(cleanName) || cleanName.includes(cleanCampus);
    });
    return campus?.logo || "";
  };

  return (
    <section className="pt-2">
      <div className="mb-2 flex flex-col gap-3 border-b border-slate-200 pb-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="mb-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-indigo-700">
            Browse campuses
          </p>
          <h2 className="text-xl font-semibold tracking-tight text-slate-950 sm:text-2xl">
            Placement dashboards
          </h2>
          <p className="mt-1 max-w-2xl text-sm leading-6 text-slate-500">
            Choose a campus to explore its branch-level outcomes and yearly trends.
          </p>
        </div>
        <span className="inline-flex w-fit items-center rounded-full border border-indigo-100 bg-indigo-50 px-2.5 py-1 text-[11px] font-semibold text-indigo-800 sm:mb-1">
          Latest available report
        </span>
      </div>

      {loading ? (
        <div className="grid gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3">
          {Array.from({ length: 9 }).map((_, index) => (
            <div key={index} className="animate-pulse rounded-2xl border border-slate-200/80 bg-white p-4">
              <div className="h-4 w-2/3 rounded bg-slate-200/70" />
              <div className="mt-2 h-3 w-1/3 rounded bg-slate-100" />
              <div className="mt-5 grid grid-cols-2 gap-4">
                <div className="h-8 rounded bg-slate-100" />
                <div className="h-8 rounded bg-slate-100" />
              </div>
            </div>
          ))}
        </div>
      ) : items.length > 0 ? (
        <div className="grid gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3">
          {items.map((campus: any, index: number) => {
            const logoUrl = campus.logoUrl || getLogo(campus.collegeName);
            return (
              <motion.button
                key={campus.id}
                type="button"
                onClick={() => onSelectCollege(campus.collegeName)}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.035 }}
                aria-label={`View placement dashboard for ${campus.collegeName}`}
                className={`group flex min-w-0 w-full flex-col rounded-2xl border border-slate-200/80 p-3.5 text-left shadow-sm transition-all hover:-translate-y-0.5 hover:border-indigo-200 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 sm:p-4 ${
                  index % 2 === 0 ? "bg-white" : "bg-slate-50"
                }`}
              >
                <div className="flex w-full items-start justify-between gap-4">
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="relative flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-indigo-50 text-indigo-600 ring-1 ring-inset ring-indigo-100">
                      <Building2 className="h-6 w-6" aria-hidden="true" />
                      {logoUrl && (
                        <img
                          src={logoUrl}
                          alt=""
                          aria-hidden="true"
                          className="absolute inset-0 h-full w-full bg-white object-contain p-2"
                          onError={(event) => {
                            event.currentTarget.style.display = "none";
                          }}
                        />
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="break-words font-semibold leading-snug text-slate-900 transition-colors group-hover:text-indigo-700">
                        {campus.collegeName}
                      </p>
                      <span className="mt-1 block text-[11px] text-slate-500">
                        Latest report · {campus.year}
                      </span>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <ArrowUpRight className="h-4 w-4 text-slate-300 transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-indigo-600" />
                  </div>
                </div>

                <div className="mt-4 grid w-full grid-cols-2 gap-x-5 gap-y-3 border-t border-slate-200/70 pt-3">
                  {campus.highestPackage > 0 && (
                    <PreviewStat label="Highest offer" value={formatLpa(campus.highestPackage)} />
                  )}
                  {campus.placementRate > 0 && (
                    <PreviewStat label="Placement rate" value={`${campus.placementRate.toFixed(1)}%`} accent />
                  )}
                  {campus.medianPackage > 0 && (
                    <PreviewStat label="Median package" value={formatLpa(campus.medianPackage)} />
                  )}
                  {campus.highestPlacementPercentage > 0 && (
                    <PreviewStat label="Top branch rate" value={`${campus.highestPlacementPercentage.toFixed(0)}%`} accent />
                  )}
                </div>
              </motion.button>
            );
          })}
        </div>
      ) : (
        <div className="border-y border-slate-200 py-10 text-center text-sm text-slate-500">
          Placement data is not available yet.
        </div>
      )}
    </section>
  );
}

function PreviewStat({ label, value, accent }: { label: string; value: string; accent?: boolean }) {
  return (
    <div>
      <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-600">{label}</p>
      <p className={`mt-0.5 text-sm font-bold tabular-nums ${accent ? "text-indigo-800" : "text-slate-950"}`}>
        {value}
      </p>
    </div>
  );
}
