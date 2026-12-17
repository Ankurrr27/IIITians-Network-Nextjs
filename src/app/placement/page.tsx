"use client";

import { useEffect, useMemo, useState, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import api from "@/lib/apiClient";
import {
  Building2, Search, Loader2, X, ArrowUpRight, GraduationCap, Info
} from "lucide-react";

// Import modular subcomponents
import YearSelector from "./components/YearSelector";
import PlacementPreview from "./components/PlacementPreview";
import CampusComparisonDashboard from "./components/CampusComparisonDashboard";
import PlacementResults from "./components/PlacementResults";
import PlacementSkeleton from "./components/PlacementSkeleton";
import LogoLoader from "@/components/LogoLoader";

const QUICK_CAMPUSES = [
  "ABV-IIITM Gwalior",
  "IIIT Kota",
  "IIIT Guwahati",
  "IIIT Lucknow",
  "IIIT Allahabad",
  "IIIT Pune"
];

export default function PlacementPage() {
  return (
    <Suspense fallback={
      <div className="flex h-screen items-center justify-center bg-slate-50">
        <LogoLoader text="Loading dashboard..." />
      </div>
    }>
      <PlacementPageClient />
    </Suspense>
  );
}

function PlacementPageClient() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [college, setCollege] = useState(searchParams.get("college") || "");
  const [data, setData] = useState<any>(null);
  const [year, setYear] = useState<number | null>(
    searchParams.get("year") ? parseInt(searchParams.get("year")!, 10) : null
  );
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);
  const [collegeOptions, setCollegeOptions] = useState<string[]>([]);
  const [isFocused, setIsFocused] = useState(false);

  // Comparison State
  const [isComparing, setIsComparing] = useState(false);
  const [compareCollege, setCompareCollege] = useState("");
  const [compareData, setCompareData] = useState<any>(null);
  const [loadingCompare, setLoadingCompare] = useState(false);

  // Load all placement college names
  useEffect(() => {
    api.get("/placements").then((res) => {
      const names = (res.data || [])
        .map((item: any) => item?.college?.name)
        .filter(Boolean);
      setCollegeOptions([...new Set(names)].sort() as string[]);
    }).catch(() => setCollegeOptions([]));
  }, []);

  // Handle initial URL params
  useEffect(() => {
    const c = searchParams.get("college");
    const y = searchParams.get("year") ? parseInt(searchParams.get("year")!, 10) : null;
    if (c) searchCollege(c, y);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const searchCollege = async (name: string, targetYear: number | null = null) => {
    if (!name?.trim() || loading) return;
    setLoading(true);
    setSearched(true);
    setCollege(name);
    // Clear comparison when a new search is made
    setIsComparing(false);
    setCompareCollege("");
    setCompareData(null);
    try {
      const res = await api.get(`/placements/college-name/${encodeURIComponent(name)}`);
      setData(res.data);
      const years = (res.data.yearlyPlacements || []).map((e: any) => e.year);
      let nextYear = targetYear || year;
      if (!nextYear || !years.includes(nextYear)) nextYear = years.length ? Math.max(...years) : null;
      setYear(nextYear);

      // Sync URL parameters
      const url = new URL(window.location.href);
      url.searchParams.set("college", res.data.college?.name || name);
      if (nextYear) {
        url.searchParams.set("year", nextYear.toString());
      } else {
        url.searchParams.delete("year");
      }
      window.history.replaceState({}, "", url.toString());
    } catch {
      setData(null);
      setYear(null);
      const url = new URL(window.location.href);
      url.searchParams.delete("college");
      url.searchParams.delete("year");
      window.history.replaceState({}, "", url.toString());
    } finally {
      setLoading(false);
    }
  };

  const handleYearChange = (y: number | null) => {
    setYear(y);
    const url = new URL(window.location.href);
    const currentCollege = data?.college?.name || college;
    if (currentCollege) {
      url.searchParams.set("college", currentCollege);
      if (y) {
        url.searchParams.set("year", y.toString());
      } else {
        url.searchParams.delete("year");
      }
    } else {
      url.searchParams.delete("college");
      url.searchParams.delete("year");
    }
    window.history.replaceState({}, "", url.toString());
  };

  // Perform College Comparison Fetch
  const handleCompareSelect = async (compareName: string) => {
    if (!compareName || loadingCompare) return;
    setCompareCollege(compareName);
    setLoadingCompare(true);
    try {
      const res = await api.get(`/placements/college-name/${encodeURIComponent(compareName)}`);
      setCompareData(res.data);
    } catch {
      setCompareData(null);
    } finally {
      setLoadingCompare(false);
    }
  };

  const yearData = year ? data?.yearlyPlacements?.find((y2: any) => y2.year === year) : null;
  const selectedCollegeName = data?.college?.name || (searched ? college : null);

  const filteredSuggestions = useMemo(() => {
    const n = college.trim().toLowerCase();
    if (!n) return collegeOptions.slice(0, 6);
    return collegeOptions.filter((s) => s.toLowerCase().includes(n)).slice(0, 6);
  }, [collegeOptions, college]);

  const showSuggestions = isFocused && filteredSuggestions.length > 0 && !loading;

  return (
    <div className="ui-page-bg relative min-h-screen w-full max-w-full overflow-x-clip pb-10 pt-24 text-slate-900 sm:pb-12 sm:pt-28">
      <div className="pointer-events-none absolute inset-0 opacity-60 [background-image:radial-gradient(circle_at_20%_20%,rgba(59,130,246,0.16),transparent_0_22%),radial-gradient(circle_at_80%_18%,rgba(125,211,252,0.18),transparent_0_20%),radial-gradient(circle_at_72%_72%,rgba(96,165,250,0.12),transparent_0_24%)]" />

      <div className="ui-page-shell relative z-10 w-full min-w-0 space-y-7 pb-10 sm:space-y-9 sm:pb-14">
        <header className="grid min-w-0 gap-7 border-b border-slate-200/80 pb-7 pt-1 sm:grid-cols-[minmax(0,1.1fr)_minmax(20rem,0.9fr)] sm:items-end sm:gap-10 sm:pb-9">
          <div className="min-w-0">
            <h1 className="max-w-3xl text-4xl font-bold leading-[0.98] tracking-[-0.055em] text-slate-950 sm:text-6xl">
              <span className="block">Placement</span>
              <span className="mt-1 block text-indigo-700">Across IIITs</span>
            </h1>
            <p className="mt-5 max-w-xl break-words text-sm leading-6 text-slate-600 sm:text-base sm:leading-7">
              Explore campus and branch-level placement data, compare years, and follow salary trends.
            </p>
          </div>

          <div className="relative min-w-0 w-full">
            <label htmlFor="placement-campus-search" className="mb-2 block text-xs font-semibold text-slate-700">
              Find a campus
            </label>
            <div className="flex min-w-0 flex-col gap-2 rounded-xl border border-slate-300 bg-white p-2 shadow-[0_8px_24px_rgba(15,23,42,0.06)] transition focus-within:border-indigo-400 focus-within:ring-4 focus-within:ring-indigo-100/70 sm:min-h-14 sm:flex-row sm:items-center sm:gap-3 sm:px-4 sm:py-0">
              <div className="flex min-h-10 min-w-0 items-center gap-3 px-2 sm:flex-1 sm:px-0">
                <Search size={18} className="shrink-0 text-slate-400" />
                <input
                  id="placement-campus-search"
                  value={college}
                  onChange={(event) => setCollege(event.target.value)}
                  onFocus={() => setIsFocused(true)}
                  onBlur={() => setTimeout(() => setIsFocused(false), 200)}
                  onKeyDown={(event) => event.key === "Enter" && searchCollege(college)}
                  placeholder="Search by campus name..."
                  disabled={loading}
                  className="h-full min-w-0 flex-1 bg-transparent py-3 text-sm font-medium text-slate-800 outline-none placeholder:text-slate-400 disabled:cursor-not-allowed"
                />
                {college && (
                  <button
                    type="button"
                    onClick={() => {
                      setCollege("");
                      setData(null);
                      setSearched(false);
                      setIsComparing(false);
                      setCompareData(null);
                      setYear(null);
                    }}
                    className="shrink-0 rounded-full p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
                    aria-label="Clear search"
                  >
                    <X size={15} />
                  </button>
                )}
              </div>
              <button
                type="button"
                onClick={() => searchCollege(college)}
                disabled={!college.trim() || loading}
                className="inline-flex h-10 w-full shrink-0 items-center justify-center gap-1.5 rounded-lg bg-slate-950 px-3 text-xs font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-40 sm:w-auto"
              >
                {loading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : "Explore"}
                {!loading && <ArrowUpRight size={14} />}
              </button>
            </div>

            <AnimatePresence>
              {showSuggestions && (
                <motion.div
                  initial={{ opacity: 0, y: 5 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 5 }}
                  className="absolute inset-x-0 top-[calc(100%+0.5rem)] z-30 overflow-hidden rounded-xl border border-slate-200 bg-white p-1.5 shadow-xl shadow-slate-900/10"
                >
                  {filteredSuggestions.map((item) => (
                    <button
                      key={item}
                      type="button"
                      onMouseDown={(event) => event.preventDefault()}
                      onClick={() => {
                        setCollege(item);
                        searchCollege(item);
                      }}
                      className="flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-left text-sm font-medium text-slate-700 transition hover:bg-indigo-50 hover:text-indigo-800"
                    >
                      <span>{item}</span>
                      <ArrowUpRight size={14} className="text-slate-400" />
                    </button>
                  ))}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {data && !loading && (
            <div className="flex flex-col gap-3 sm:col-span-2 sm:flex-row sm:items-center sm:justify-between">
              <YearSelector
                years={data.yearlyPlacements.map((item: any) => item.year)}
                value={year}
                onChange={handleYearChange}
              />
              <button
                type="button"
                onClick={() => {
                  setIsComparing(!isComparing);
                  if (isComparing) {
                    setCompareCollege("");
                    setCompareData(null);
                  }
                }}
                className={`inline-flex h-10 w-fit items-center gap-2 rounded-lg px-3.5 text-xs font-semibold transition ${
                  isComparing
                    ? "bg-rose-50 text-rose-700 hover:bg-rose-100"
                    : "text-indigo-700 hover:bg-indigo-50"
                }`}
              >
                {isComparing ? <X size={14} /> : <GraduationCap size={15} />}
                {isComparing ? "Close comparison" : "Compare campuses"}
              </button>
            </div>
          )}
        </header>

        {/* ─── COMPARATIVE VIEW COMPONENT ─── */}
        <AnimatePresence>
          {isComparing && data && (
            <motion.section
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              className="overflow-hidden"
            >
              <div className="space-y-5 border-b border-slate-200 pb-7">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                  <div>
                  <h3 className="flex items-center gap-2 text-base font-semibold text-slate-900 sm:text-lg">
                    <Building2 className="h-4 w-4 text-indigo-600" />
                    Campus comparison
                  </h3>
                  <p className="mt-1 text-sm text-slate-500">Comparing {selectedCollegeName} with another campus.</p>
                  </div>
                  <div className="sm:max-w-sm sm:flex-1">
                    <label htmlFor="placement-compare-campus" className="sr-only">Choose a campus to compare</label>
                    <select
                      id="placement-compare-campus"
                      value={compareCollege}
                      onChange={(event) => handleCompareSelect(event.target.value)}
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none transition focus:border-indigo-400 focus:ring-4 focus:ring-indigo-100/70"
                    >
                      <option value="">Choose campus to compare...</option>
                      {collegeOptions
                        .filter((name) => name !== selectedCollegeName)
                        .map((name) => (
                          <option key={name} value={name}>{name}</option>
                        ))}
                    </select>
                  </div>
                </div>

                {loadingCompare && (
                  <div className="flex items-center gap-2 py-4 text-sm text-slate-500">
                    <Loader2 className="h-4 w-4 animate-spin text-indigo-600" />
                    Loading campus comparison…
                  </div>
                )}

                {compareData && !loadingCompare && (
                  <CampusComparisonDashboard 
                    primaryName={selectedCollegeName!} 
                    primaryData={data} 
                    primaryYear={year}
                    compareName={compareCollege} 
                    compareData={compareData} 
                  />
                )}
              </div>
            </motion.section>
          )}
        </AnimatePresence>

        {/* ─── DYNAMIC CONTENT DASHBOARD ─── */}
        {loading && <PlacementSkeleton />}

        {!data && !searched && !loading && (
          <PlacementPreview onSelectCollege={(name) => searchCollege(name, null)} />
        )}

        {data && !loading && (
          <PlacementResults 
            data={data} 
            year={year} 
            yearData={yearData} 
            selectedCollegeName={selectedCollegeName} 
          />
        )}

        {/* Empty States */}
        {searched && !loading && !data && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="ui-empty flex flex-col items-center justify-center p-10"
          >
            <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-rose-50 text-rose-500">
              <Info className="h-6 w-6" />
            </div>
            <h3 className="mt-4 text-lg font-black text-slate-900">No placements data found</h3>
            <p className="mt-1 max-w-sm text-sm font-bold text-slate-500">
              We couldn't retrieve records for "{college}". Please search another campus.
            </p>
          </motion.div>
        )}
      </div>
    </div>
  );
}
