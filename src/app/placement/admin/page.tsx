"use client";

import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import api from "@/lib/apiClient";
import AdminLayout from "@/components/AdminLayout";
import type { ICollege, IPlacement } from "@/types";
import {
  Building2,
  ChevronDown,
  ChevronRight,
  FileText,
  LoaderCircle,
  Plus,
} from "lucide-react";

const EMPTY_ROW = () => ({
  branch: "",
  highestPackage: "",
  averagePackage: "",
  lowestPackage: "",
  placementPercentage: "",
  studentsPlaced: "",
  totalStudents: "",
});

type PlacementRow = ReturnType<typeof EMPTY_ROW>;

const ROW_FIELDS: { key: keyof PlacementRow; label: string }[] = [
  { key: "branch", label: "Branch" },
  { key: "highestPackage", label: "Highest (LPA)" },
  { key: "averagePackage", label: "Average (LPA)" },
  { key: "lowestPackage", label: "Lowest (LPA)" },
  { key: "placementPercentage", label: "Placed %" },
  { key: "studentsPlaced", label: "Students placed" },
  { key: "totalStudents", label: "Total students" },
];

function getCollegeId(placement: IPlacement) {
  return typeof placement.college === "string" ? placement.college : placement.college._id;
}

export default function PlacementAdminPage() {
  const [colleges, setColleges] = useState<ICollege[]>([]);
  const [failedLogoIds, setFailedLogoIds] = useState<Set<string>>(() => new Set());
  const [placementRecords, setPlacementRecords] = useState<IPlacement[]>([]);
  const [loading, setLoading] = useState(true);
  const [expandedCollegeId, setExpandedCollegeId] = useState<string | null>(null);
  const [openYear, setOpenYear] = useState<number | null>(null);
  const [yearToAdd, setYearToAdd] = useState(String(new Date().getFullYear()));
  const [rows, setRows] = useState<PlacementRow[]>([EMPTY_ROW()]);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState({ type: "", text: "" });

  useEffect(() => {
    let active = true;
    Promise.all([api.get<ICollege[]>("/colleges"), api.get<IPlacement[]>("/placements")])
      .then(([collegeResponse, placementResponse]) => {
        if (!active) return;
        setColleges(
          [...collegeResponse.data].sort((a, b) =>
            a.name.localeCompare(b.name, undefined, { sensitivity: "base" })
          )
        );
        setPlacementRecords(placementResponse.data);
      })
      .catch(() => {
        if (active) setMsg({ type: "error", text: "Could not load college and placement data." });
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const selectedCollege = useMemo(
    () => colleges.find((college) => college._id === expandedCollegeId),
    [colleges, expandedCollegeId]
  );
  const selectedPlacement = useMemo(
    () => placementRecords.find((placement) => getCollegeId(placement) === expandedCollegeId) ?? null,
    [placementRecords, expandedCollegeId]
  );
  const rowsForYear = (placementYear: number): PlacementRow[] => {
    const entry = selectedPlacement?.yearlyPlacements?.find((item) => Number(item.year) === placementYear);
    if (!entry?.placements.length) return [EMPTY_ROW()];
    return entry.placements.map((placement) => ({
      branch: placement.branch,
      highestPackage: String(placement.highestPackage),
      averagePackage: String(placement.averagePackage),
      lowestPackage: String(placement.lowestPackage),
      placementPercentage: String(placement.placementPercentage),
      studentsPlaced: String(placement.studentsPlaced),
      totalStudents: String(placement.totalStudents),
    }));
  };

  const toggleCollege = (collegeId: string) => {
    if (expandedCollegeId === collegeId) {
      setExpandedCollegeId(null);
      setOpenYear(null);
      return;
    }
    setExpandedCollegeId(collegeId);
    setOpenYear(null);
    setRows([EMPTY_ROW()]);
    setMsg({ type: "", text: "" });
  };

  const initRecord = async () => {
    if (!expandedCollegeId) return;
    setSaving(true);
    setMsg({ type: "", text: "" });
    try {
      const response = await api.post<IPlacement>("/placements", { college: expandedCollegeId });
      setPlacementRecords((current) => [...current, response.data]);
      setMsg({ type: "success", text: "Placement record initialized." });
    } catch (error: unknown) {
      const message =
        (error as { response?: { data?: { message?: string } } }).response?.data?.message ||
        "Could not initialize the placement record.";
      setMsg({ type: "error", text: message });
    } finally {
      setSaving(false);
    }
  };

  const addYear = () => {
    const parsedYear = Number(yearToAdd);
    if (!Number.isInteger(parsedYear) || parsedYear < 1900 || parsedYear > 2100) {
      setMsg({ type: "error", text: "Enter a valid placement year." });
      return;
    }
    if (!selectedPlacement) {
      setMsg({ type: "error", text: "Initialize the college record before adding a year." });
      return;
    }
    setMsg({ type: "", text: "" });
    setRows(rowsForYear(parsedYear));
    setOpenYear(parsedYear);
  };

  const saveYear = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!selectedPlacement || openYear === null) return;
    setSaving(true);
    setMsg({ type: "", text: "" });
    try {
      const response = await api.patch<IPlacement>(`/placements/${selectedPlacement._id}/year`, {
        year: openYear,
        placements: rows.map((row) => ({
          branch: row.branch.trim(),
          highestPackage: Number(row.highestPackage),
          averagePackage: Number(row.averagePackage),
          lowestPackage: Number(row.lowestPackage),
          placementPercentage: Number(row.placementPercentage),
          studentsPlaced: Number(row.studentsPlaced),
          totalStudents: Number(row.totalStudents),
        })),
      });
      setPlacementRecords((current) =>
        current.map((placement) => placement._id === response.data._id ? response.data : placement)
      );
      setMsg({ type: "success", text: `Saved ${selectedCollege?.name} — ${openYear}.` });
    } catch (error: unknown) {
      const message =
        (error as { response?: { data?: { message?: string } } }).response?.data?.message ||
        "Could not save this year's placement data.";
      setMsg({ type: "error", text: message });
    } finally {
      setSaving(false);
    }
  };

  const updateRow = (index: number, field: keyof PlacementRow, value: string) => {
    setRows((current) =>
      current.map((row, rowIndex) => rowIndex === index ? { ...row, [field]: value } : row)
    );
  };

  return (
    <AdminLayout>
      <div className="space-y-4">
        <header className="border-b border-slate-200 pb-3">
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl">Placements Admin</h1>
          <p className="mt-1 text-sm text-slate-500">
            Select a college, open a year, and edit its branch placement data.
          </p>
        </header>

        {msg.text && (
          <p className={`border-l-2 px-3 py-2 text-xs font-medium ${msg.type === "success" ? "border-emerald-500 bg-emerald-50 text-emerald-700" : "border-rose-500 bg-rose-50 text-rose-700"}`} role="status">
            {msg.text}
          </p>
        )}

        {loading ? (
          <div className="flex items-center gap-2 py-6 text-sm text-slate-500">
            <LoaderCircle className="h-4 w-4 animate-spin" /> Loading colleges…
          </div>
        ) : colleges.length === 0 ? (
          <p className="py-4 text-sm text-slate-500">No colleges are available.</p>
        ) : (
          <div className="divide-y-2 divide-slate-200 border-y border-slate-200">
            {colleges.map((college) => {
              const expanded = expandedCollegeId === college._id;
              const placement = placementRecords.find((record) => getCollegeId(record) === college._id);
              const savedYears = placement?.yearlyPlacements?.map((entry) => entry.year) ?? [];
              const collegeYears = expanded && openYear !== null
                ? Array.from(new Set([...savedYears, openYear])).sort((a, b) => b - a)
                : [...savedYears].sort((a, b) => b - a);

              return (
                <section key={college._id}>
                  <button
                    type="button"
                    onClick={() => toggleCollege(college._id)}
                    aria-expanded={expanded}
                    className="flex w-full items-center gap-3 px-2 py-3 text-left text-lg font-bold text-slate-900 transition-colors odd:bg-white even:bg-slate-50/60 hover:bg-indigo-50/60 hover:text-indigo-700"
                  >
                    {expanded ? <ChevronDown className="h-5 w-5 shrink-0" /> : <ChevronRight className="h-5 w-5 shrink-0" />}
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-slate-200 bg-white p-1 shadow-sm">
                      {college.logo?.url && !failedLogoIds.has(college._id) ? (
                        <Image
                          src={college.logo.url}
                          alt={`${college.name} logo`}
                          width={36}
                          height={36}
                          unoptimized
                          className="h-full w-full object-contain"
                          onError={() =>
                            setFailedLogoIds((current) => new Set(current).add(college._id))
                          }
                        />
                      ) : (
                        <Building2 className="h-5 w-5 text-slate-400" aria-hidden="true" />
                      )}
                    </span>
                    <span>{college.name}</span>
                    <span className="ml-auto text-xs font-medium text-slate-500">
                      {placement ? `${savedYears.length} years` : "No data"}
                    </span>
                  </button>

                  {expanded && (
                    <div className="ml-3 border-l-2 border-indigo-100 pb-2 pl-4">
                      {!placement ? (
                        <div className="flex flex-wrap items-center justify-between gap-2 py-2">
                          <span className="text-xs text-slate-500">No placement record yet.</span>
                          <button
                            type="button"
                            onClick={initRecord}
                            disabled={saving}
                            className="text-xs font-semibold text-indigo-700 hover:text-indigo-900 disabled:opacity-50"
                          >
                            {saving ? "Initializing…" : "Initialize record"}
                          </button>
                        </div>
                      ) : (
                        <>
                          <div className="flex flex-wrap items-end gap-3 border-b border-slate-200 bg-slate-50/70 px-3 py-3">
                            <label className="flex flex-col gap-1 text-[10px] font-semibold uppercase tracking-wide text-slate-600">
                              Add year
                              <input
                                type="number"
                                min="1900"
                                max="2100"
                                value={yearToAdd}
                                onChange={(event) => setYearToAdd(event.target.value)}
                                className="w-28 rounded-md border border-slate-200 bg-white px-2.5 py-2 text-sm font-medium normal-case tracking-normal text-slate-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                              />
                            </label>
                            <button
                              type="button"
                              onClick={addYear}
                              className="inline-flex h-9 items-center gap-1 rounded-md bg-indigo-600 px-3 text-xs font-semibold text-white transition hover:bg-indigo-700"
                            >
                              <Plus className="h-3.5 w-3.5" /> Open year
                            </button>
                          </div>

                          {collegeYears.length === 0 && (
                            <p className="py-3 text-xs text-slate-500">No year entries yet. Add a year to enter placement data.</p>
                          )}

                          {collegeYears.map((placementYear) => {
                            const yearExpanded = openYear === placementYear;
                            const savedEntry = placement.yearlyPlacements.find((entry) => entry.year === placementYear);
                            return (
                              <div key={placementYear} className={`border-b border-slate-200 last:border-b-0 ${yearExpanded ? "bg-slate-50/50" : ""}`}>
                                <button
                                  type="button"
                                  onClick={() => {
                                    if (yearExpanded) {
                                      setOpenYear(null);
                                      return;
                                    }
                                    setRows(rowsForYear(placementYear));
                                    setOpenYear(placementYear);
                                  }}
                                  aria-expanded={yearExpanded}
                                  className={`flex w-full items-center gap-2 py-3 text-left text-base font-semibold transition-colors hover:text-indigo-700 ${yearExpanded ? "text-indigo-900" : "text-slate-700"}`}
                                >
                                  {yearExpanded ? <ChevronDown className="h-3.5 w-3.5" /> : <ChevronRight className="h-3.5 w-3.5" />}
                                  <FileText className="h-3.5 w-3.5 text-slate-400" />
                                  <span>{placementYear}</span>
                                  <span className="ml-auto text-[10px] text-slate-400">
                                    {savedEntry ? `${savedEntry.placements.length} branches` : "Not saved"}
                                  </span>
                                </button>

                                {yearExpanded && (
                                  <form onSubmit={saveYear} className="pb-3 pl-5">
                                    <div className="overflow-x-auto border-y border-slate-200">
                                      <table className="w-full min-w-[980px] border-collapse text-left">
                                        <caption className="sr-only">{college.name} placement details for {placementYear}</caption>
                                        <thead className="bg-sky-50">
                                          <tr className="border-y border-sky-100 text-[10px] font-semibold uppercase tracking-wide text-slate-600">
                                            {ROW_FIELDS.map((field) => (
                                              <th key={field.key} scope="col" className="whitespace-nowrap px-2 py-2.5">{field.label}</th>
                                            ))}
                                            <th scope="col" className="px-2 py-2.5 text-right">Action</th>
                                          </tr>
                                        </thead>
                                        <tbody className="divide-y-2 divide-slate-200">
                                          {rows.map((row, index) => (
                                            <tr key={`${placementYear}-${index}`} className="odd:bg-white even:bg-slate-50/70 transition-colors hover:bg-slate-100/70">
                                              {ROW_FIELDS.map(({ key, label }) => (
                                                <td key={key} className="px-2 py-2">
                                                  <label className="sr-only" htmlFor={`placement-${placementYear}-${index}-${key}`}>
                                                    {label}, branch {index + 1}
                                                  </label>
                                                  <input
                                                    id={`placement-${placementYear}-${index}-${key}`}
                                                    required
                                                    type={key === "branch" ? "text" : "number"}
                                                    min={key === "placementPercentage" ? 0 : key === "branch" ? undefined : 0}
                                                    max={key === "placementPercentage" ? 100 : undefined}
                                                    step={key === "branch" ? undefined : "any"}
                                                    value={row[key]}
                                                    onChange={(event) => updateRow(index, key, event.target.value)}
                                                    className={`w-full min-w-20 rounded-md border border-slate-200 bg-white px-2 py-2 text-sm text-slate-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 ${key === "branch" ? "font-semibold" : "text-right tabular-nums"}`}
                                                  />
                                                </td>
                                              ))}
                                              <td className="px-2 py-2 text-right">
                                                <button
                                                  type="button"
                                                  onClick={() => setRows((current) => current.length === 1 ? current : current.filter((_, rowIndex) => rowIndex !== index))}
                                                  disabled={rows.length === 1}
                                                  className="rounded-md px-2 py-1 text-xs font-medium text-rose-600 transition hover:bg-rose-50 disabled:opacity-30"
                                                >
                                                  Remove
                                                </button>
                                              </td>
                                            </tr>
                                          ))}
                                        </tbody>
                                      </table>
                                    </div>

                                    <div className="flex flex-wrap items-center gap-2 border-t border-slate-200 pt-3">
                                      <button
                                        type="button"
                                        onClick={() => setRows((current) => [...current, EMPTY_ROW()])}
                                        className="inline-flex h-8 items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50"
                                      >
                                        <Plus className="h-3.5 w-3.5" /> Add branch
                                      </button>
                                      <button
                                        type="submit"
                                        disabled={saving}
                                        className="inline-flex h-8 items-center rounded-md bg-indigo-600 px-3 text-xs font-semibold text-white transition hover:bg-indigo-700 disabled:opacity-50"
                                      >
                                        {saving ? "Saving…" : "Save year"}
                                      </button>
                                    </div>
                                  </form>
                                )}
                              </div>
                            );
                          })}
                        </>
                      )}
                    </div>
                  )}
                </section>
              );
            })}
          </div>
        )}
      </div>
    </AdminLayout>
  );
}
