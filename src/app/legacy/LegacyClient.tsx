"use client";

import { useEffect, useMemo, useState } from "react";
import type React from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Briefcase,
  Building2,
  ArrowUpRight,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  GraduationCap,
  Instagram,
  Linkedin,
  Mail,
  Milestone,
  ShieldCheck,
  Sparkles,
  Users,
  X,
} from "lucide-react";
import api from "@/lib/apiClient";
import type { IAlumni, ICollege, ITeamMember } from "@/types";
import ImageCropModal from "@/components/ImageCropModal";
import useThemeMode from "@/hooks/useThemeMode";
import { notifyPromise } from "@/utils/appNotifications";
import PageHeader, { pageHeaderButtonClass, pageHeaderControlClass } from "@/components/PageHeader";
import LegacyPosterModal from "./LegacyPosterModal";
import { CANONICAL_COLLEGES, STANDARD_BRANCHES } from "@/lib/dataNormalization";
import { sortLegacyEntries, type LegacySortOrder } from "@/lib/legacySort";

interface Props {
  initialAlumni: IAlumni[];
}

type LegacyForm = {
  name: string;
  email: string;
  iiit: string;
  graduationYear: string;
  generation: string;
  branch: string;
  networkPost: string;
  currentRole: string;
  currentCompany: string;
  location: string;
  linkedin: string;
  instagram: string;
  bio: string;
};

type LegacyStatsData = {
  totalProfiles: number;
  networkPosts: number;
  companies: number;
  batches: number;
};

const initialForm: LegacyForm = {
  name: "",
  email: "",
  iiit: "",
  graduationYear: "",
  generation: "",
  branch: "",
  networkPost: "",
  currentRole: "",
  currentCompany: "",
  location: "",
  linkedin: "",
  instagram: "",
  bio: "",
};

const legacyFormFields: Array<
  [keyof LegacyForm, string, string, string, boolean, string]
> = [
  ["name", "Full name", "e.g. Ankur Singh", "text", true, ""],
  ["email", "Email address", "e.g. ankur@email.com", "email", true, ""],
  ["generation", "Team term or batch", "e.g. 2024-28 or 2021-25", "text", true, ""],
  ["graduationYear", "Graduation year", "e.g. 2028", "number", true, ""],
  ["branch", "Branch", "e.g. CSE", "text", true, ""],
  ["networkPost", "Latest network post", "e.g. Vice President", "text", false, ""],
  ["currentRole", "Current role / designation", "e.g. Product Designer Intern", "text", false, ""],
  ["currentCompany", "Current company / organization", "e.g. Adobe / Freelance", "text", false, ""],
  ["location", "Current location", "e.g. Bengaluru, India", "text", false, ""],
  ["linkedin", "LinkedIn profile URL", "e.g. https://linkedin.com/in/ankur-singh", "text", false, "sm:col-span-2"],
  ["instagram", "Instagram profile URL", "e.g. https://instagram.com/ankurwrites", "text", false, "sm:col-span-2"],
];

const cardShell = {
  light: "border-slate-200 bg-white shadow-[0_18px_50px_rgba(15,23,42,0.06)]",
  dark: "border-slate-800 bg-slate-900 shadow-[0_18px_50px_rgba(15,23,42,0.26)]",
};

const itemsPerPage = 17;

const normalizeText = (value = "") => value.trim().toLowerCase();

function normalizeCollegeName(name = "") {
  const normalized = name.trim().toLowerCase();
  if (
    normalized.includes("sricity") ||
    normalized.includes("sri city") ||
    normalized === "chittoor" ||
    (normalized.includes("iiit") && normalized.includes("chittoor"))
  ) {
    return "iiit sricity_chittoor_canonical";
  }
  return normalized;
}

function getLegacyStats(statsData: LegacyStatsData) {
  return [
    { label: "Legacy profiles", value: statsData.totalProfiles || 0, icon: Users },
    { label: "Network posts", value: statsData.networkPosts || 0, icon: ShieldCheck },
    { label: "Companies listed", value: statsData.companies || 0, icon: Building2 },
    { label: "Batches visible", value: statsData.batches || 0, icon: GraduationCap },
  ];
}

function dedupeRoleHistory(roleHistory: IAlumni["roleHistory"] = []) {
  const result: NonNullable<IAlumni["roleHistory"]> = [];
  const termIndexes = new Map<string, number>();
  const seenUntermedRoles = new Set<string>();

  for (const item of roleHistory) {
    const normalizedTerm = (item.year || "").trim().toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");
    if (normalizedTerm) {
      const existingIndex = termIndexes.get(normalizedTerm);
      if (existingIndex === undefined) {
        termIndexes.set(normalizedTerm, result.length);
        result.push(item);
      } else {
        result[existingIndex] = item;
      }
      continue;
    }

    const signature = `${normalizeText(item.team || "")}|${normalizeText(item.role || "")}`;
    if (seenUntermedRoles.has(signature)) continue;
    seenUntermedRoles.add(signature);
    result.push(item);
  }

  return result;
}

function getLegacyEntryViewModel(entry: IAlumni) {
  const companyValue = entry.currentCompany || "";
  const normalizedNetworkPost = normalizeText(entry.networkPost);
  const normalizedCurrentRole = normalizeText(entry.currentRole);
  const normalizedCurrentCompany = normalizeText(companyValue);
  const normalizedIiit = normalizeText(entry.iiit);
  const dedupedRoleHistory = dedupeRoleHistory(entry.roleHistory || []);

  return {
    companyValue,
    showRoleChip: !!entry.currentRole && normalizedCurrentRole !== normalizedNetworkPost,
    showCompanyChip: !!companyValue && normalizedCurrentCompany !== normalizedIiit,
    dedupedRoleHistory,
    totalTerms: dedupedRoleHistory.length,
  };
}

function deriveStats(entries: IAlumni[]): LegacyStatsData {
  return {
    totalProfiles: entries.length,
    networkPosts: new Set(entries.map((entry) => entry.networkPost).filter(Boolean)).size,
    companies: new Set(entries.map((entry) => entry.currentCompany).filter(Boolean)).size,
    batches: new Set(entries.map((entry) => entry.generation).filter(Boolean)).size,
  };
}

export default function LegacyClient({ initialAlumni }: Props) {
  const { isDarkMode } = useThemeMode();
  const searchParams = useSearchParams();
  const [entries, setEntries] = useState<IAlumni[]>(initialAlumni);
  const [selectedPosterEntry, setSelectedPosterEntry] = useState<IAlumni | null>(null);
  const [collegeOptions, setCollegeOptions] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [apiUnavailable, setApiUnavailable] = useState(false);
  const [search, setSearch] = useState(searchParams.get("search") || "");
  const [iiitFilter, setIiitFilter] = useState(searchParams.get("iiit") || "");
  const [networkPostFilter, setNetworkPostFilter] = useState(searchParams.get("networkPost") || "");
  const [sortOrder, setSortOrder] = useState<LegacySortOrder>("oldest");
  const [areFiltersOpen, setAreFiltersOpen] = useState(false);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [submitState, setSubmitState] = useState({ loading: false, error: "", success: "" });
  const [form, setForm] = useState<LegacyForm>(initialForm);
  const [teamMembers, setTeamMembers] = useState<ITeamMember[]>([]);
  const [photo, setPhoto] = useState<File | null>(null);
  const [rawPhoto, setRawPhoto] = useState<File | null>(null);
  const [useTeamPhoto, setUseTeamPhoto] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const [pagination, setPagination] = useState({ totalPages: 1 });
  const [statsData, setStatsData] = useState<LegacyStatsData>(deriveStats(initialAlumni));

  const fetchEntries = async (filters = {}, page = currentPage) => {
    setLoading(true);

    const promise = api.get("/alumni", {
      params: {
        search,
        iiit: iiitFilter,
        networkPost: networkPostFilter,
        sortOrder,
        page,
        limit: itemsPerPage,
        ...filters,
      },
    });

    try {
      const response = await promise;
      const data = response.data;
      const nextEntries = data?.alumni ?? data ?? [];
      setEntries(sortLegacyEntries(nextEntries, sortOrder));
      if (data?.pagination) setPagination(data.pagination);
      if (data?.stats) setStatsData(data.stats);
      setApiUnavailable(false);
    } catch (error: unknown) {
      if ((error as { response?: { status?: number } })?.response?.status === 404) setApiUnavailable(true);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const loadSupportingData = async () => {
      const [teamRes, collegeRes] = await Promise.allSettled([
        api.get<ITeamMember[]>("/team"),
        api.get<ICollege[]>("/colleges"),
      ]);

      if (teamRes.status === "fulfilled") setTeamMembers(teamRes.value.data || []);
      if (collegeRes.status === "fulfilled") {
        setCollegeOptions((collegeRes.value.data || []).map((college) => college.name).filter(Boolean));
      }
    };

    loadSupportingData();
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      setSearch(searchParams.get("search") || "");
      setIiitFilter(searchParams.get("iiit") || "");
      setNetworkPostFilter(searchParams.get("networkPost") || "");
    }, 0);
    return () => clearTimeout(timer);
  }, [searchParams]);

  // Sync state back to URL query parameters
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (search) {
      params.set("search", search);
    } else {
      params.delete("search");
    }
    if (iiitFilter) {
      params.set("iiit", iiitFilter);
    } else {
      params.delete("iiit");
    }
    if (networkPostFilter) {
      params.set("networkPost", networkPostFilter);
    } else {
      params.delete("networkPost");
    }
    const newUrl = `${window.location.pathname}?${params.toString()}`;
    window.history.replaceState(null, "", newUrl);
  }, [search, iiitFilter, networkPostFilter, sortOrder]);

  useEffect(() => {
    const timeout = setTimeout(() => {
      setCurrentPage(1);
      fetchEntries({}, 1);
    }, 250);

    return () => clearTimeout(timeout);
  }, [search, iiitFilter, networkPostFilter]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void fetchEntries({}, currentPage);
    }, 0);
    return () => clearTimeout(timer);
  }, [currentPage]);

  const matchedTeamMember = useMemo(() => {
    const normalizedEmail = form.email.trim().toLowerCase();
    if (!normalizedEmail) return null;

    return (
      [...teamMembers]
        .filter((member) => (member.email || "").trim().toLowerCase() === normalizedEmail)
        .sort((a, b) => String(b.year || "").localeCompare(String(a.year || ""), undefined, { numeric: true }))[0] || null
    );
  }, [form.email, teamMembers]);

  const iiitOptions = useMemo(() => {
    const values = [
      ...entries.map((entry) => entry.iiit).filter((value): value is string => Boolean(value)),
      ...collegeOptions,
    ];
    return [...new Set(values)].sort((a, b) => a.localeCompare(b));
  }, [entries, collegeOptions]);

  const networkPostOptions = useMemo(() => {
    const values = entries.map((entry) => entry.networkPost).filter((value): value is string => Boolean(value));
    return [...new Set(values)].sort((a, b) => a.localeCompare(b));
  }, [entries]);

  const stats = useMemo(() => getLegacyStats(statsData), [statsData]);
  const sortedEntries = useMemo(() => sortLegacyEntries(entries, sortOrder), [entries, sortOrder]);
  const totalPages = pagination.totalPages ?? 1;

  const filterSelectClass = `w-full appearance-none rounded-2xl border px-4 py-3 pr-12 text-sm outline-none transition duration-300 truncate sm:text-base ${
    isDarkMode
      ? "border-slate-700 bg-slate-950 text-slate-100 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/20"
      : "border-slate-200 bg-white/90 text-slate-900 shadow-sm focus:border-indigo-500 focus:bg-white focus:ring-4 focus:ring-indigo-100"
  }`;

  const handleChange = (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setForm((prev) => ({ ...prev, [event.target.name]: event.target.value }));
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (submitState.loading) return;

    if (!form.email.trim()) {
      setSubmitState({ loading: false, error: "Email address is required.", success: "" });
      return;
    }
    if (!photo && !(useTeamPhoto && matchedTeamMember?.photo?.url)) {
      setSubmitState({ loading: false, error: "Profile photo is required. Upload one before submitting.", success: "" });
      return;
    }

    setSubmitState({ loading: true, error: "", success: "" });

    try {
      const formData = new FormData();
      Object.entries(form).forEach(([key, value]) => {
        formData.append(key, value);
      });

      if (photo) formData.append("photo", photo);

      const promise = api.post("/alumni", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });

      await notifyPromise(promise, {
        loading: "Submitting your legacy profile request...",
        success: "Request submitted successfully!",
      });

      setForm(initialForm);
      setPhoto(null);
      setRawPhoto(null);
      setUseTeamPhoto(true);
      setIsFormOpen(false);
      setSubmitState({
        loading: false,
        error: "",
        success: "Your Network Legacy request has been submitted. It will appear after admin approval.",
      });
      setApiUnavailable(false);
      fetchEntries();
    } catch (error: unknown) {
      const notDeployed = (error as { response?: { status?: number } })?.response?.status === 404;
      if (notDeployed) setApiUnavailable(true);

      setSubmitState({
        loading: false,
        success: "",
        error: notDeployed
          ? "The Network Legacy API is not live on the backend yet. Redeploy the backend service first."
          : error.response?.data?.message || "Could not save your details right now.",
      });
    }
  };

  return (
    <div
      className={`ui-page-bg relative min-h-screen pb-10 pt-24 text-slate-900 sm:pb-12 sm:pt-28 ${
        isDarkMode ? "bg-slate-950" : ""
      }`}
    >
      <div className="pointer-events-none absolute inset-0 opacity-60 [background-image:radial-gradient(circle_at_20%_20%,rgba(59,130,246,0.16),transparent_0_22%),radial-gradient(circle_at_80%_18%,rgba(125,211,252,0.18),transparent_0_20%),radial-gradient(circle_at_72%_72%,rgba(96,165,250,0.12),transparent_0_24%)]" />

      <div className="ui-page-shell relative z-10">
        <PageHeader
          title={
            "Legacy Members"
          }
          description="Honoring the achievements and history of alumni across the IIIT network."
          searchValue={search}
          onSearchChange={setSearch}
          searchPlaceholder="Search by name, role, company, or institute..."
          controlsClassName="xl:grid xl:grid-cols-[minmax(20rem,0.9fr)_minmax(0,1.35fr)] xl:items-center xl:gap-3"
          filtersClassName="flex-row flex-wrap items-center xl:contents"
          filters={
            <>
              <select
                value={iiitFilter}
                onChange={(e) => setIiitFilter(e.target.value)}
                className={`${pageHeaderControlClass} w-full shrink-0 truncate text-xs sm:w-48 sm:text-sm`}
              >
                <option value="">All institutes</option>
                {iiitOptions.map((option) => (
                  <option key={option} value={option}>{option}</option>
                ))}
              </select>
              <select
                value={networkPostFilter}
                onChange={(e) => setNetworkPostFilter(e.target.value)}
                className={`${pageHeaderControlClass} w-full shrink-0 truncate text-xs sm:w-48 sm:text-sm`}
              >
                <option value="">All posts</option>
                {networkPostOptions.map((option) => (
                  <option key={option} value={option}>{option}</option>
                ))}
              </select>
              <select
                aria-label="Sort legacy profiles"
                value={sortOrder}
                onChange={(event) => setSortOrder(event.target.value as LegacySortOrder)}
                className={`${pageHeaderControlClass} w-full shrink-0 text-xs sm:w-36 sm:text-sm`}
              >
                <option value="oldest">Oldest first</option>
                <option value="newest">Newest first</option>
              </select>
              <button
                type="button"
                onClick={() => setIsFormOpen((prev) => !prev)}
                title="Submit your legacy profile"
                className="ui-button ui-button-primary inline-flex h-11 shrink-0 items-center justify-center gap-1.5 px-3.5 text-sm"
              >
                {isFormOpen ? "Close" : "Form"}
                {isFormOpen ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
              </button>
             
            </>
          }
        />

        <div className="space-y-3 pb-8 sm:space-y-4 sm:pb-10">
          {apiUnavailable && (
            <div
              className={`rounded-xl border px-4 py-3 text-sm leading-7 ${
                isDarkMode ? "border-amber-900 bg-amber-950/40 text-amber-200" : "border-amber-200 bg-amber-50 text-amber-800"
              }`}
            >
              The deployed backend does not have `/api/alumni` live yet. Redeploy the backend before testing the Network Legacy page fully.
            </div>
          )}

          {submitState.error && (
            <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
              {submitState.error}
            </div>
          )}

          {submitState.success && (
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
              {submitState.success}
            </div>
          )}

          {isFormOpen && (
            <div
              className={`ui-panel overflow-hidden p-3 sm:p-5 ${
                isDarkMode ? cardShell.dark : "border-slate-200 bg-white"
              }`}
            >
              <LegacySubmissionSection
                isDarkMode={isDarkMode}
                isFormOpen={isFormOpen}
                setIsFormOpen={setIsFormOpen}
                handleSubmit={handleSubmit}
                submitState={submitState}
                form={form}
                handleChange={handleChange}
                iiitOptions={iiitOptions}
                matchedTeamMember={matchedTeamMember}
                photo={photo}
                setRawPhoto={setRawPhoto}
                useTeamPhoto={useTeamPhoto}
                setUseTeamPhoto={setUseTeamPhoto}
              />
            </div>
          )}

          <LegacyEntriesSection
            isDarkMode={isDarkMode}
            loading={loading}
            entries={sortedEntries}
            onSharePoster={setSelectedPosterEntry}
          />

          {totalPages > 1 && (
            <div className="mt-8 flex items-center justify-center gap-3">
              <button
                onClick={() => setCurrentPage((prev) => Math.max(1, prev - 1))}
                disabled={currentPage === 1}
                className="ui-button ui-button-ghost inline-flex min-h-10 items-center gap-2 px-4 text-sm disabled:opacity-40"
              >
                <ChevronLeft className="h-4 w-4" />
                Previous
              </button>
              <div className="ui-chip">
                Page <span className="font-bold text-slate-900">{currentPage}</span> of {totalPages}
              </div>
              <button
                onClick={() => setCurrentPage((prev) => Math.min(totalPages, prev + 1))}
                disabled={currentPage === totalPages}
                className="ui-button ui-button-ghost inline-flex min-h-10 items-center gap-2 px-4 text-sm disabled:opacity-40"
              >
                Next
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          )}
        </div>
      </div>

      {selectedPosterEntry && (
        <LegacyPosterModal
          entry={selectedPosterEntry}
          onClose={() => setSelectedPosterEntry(null)}
          isDarkMode={isDarkMode}
        />
      )}

      {rawPhoto && (
        <ImageCropModal
          file={rawPhoto}
          aspect={1}
          onClose={() => setRawPhoto(null)}
          onCrop={(croppedFile) => {
            setPhoto(croppedFile);
            setRawPhoto(null);
          }}
        />
      )}
    </div>
  );
}

function LegacyHeroSection({ isDarkMode, stats }: { isDarkMode: boolean; stats: ReturnType<typeof getLegacyStats> }) {
  return (
    <div className="relative pb-8 sm:pb-12 lg:pb-14">
      <div className="relative flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
        <div className="max-w-3xl lg:pr-8">
          <div
            className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-[11px] font-semibold uppercase tracking-[0.24em] ${
              isDarkMode ? "border-indigo-500/20 bg-indigo-500/10 text-indigo-400" : "border-indigo-100 bg-white/90 text-indigo-700 shadow-sm"
            }`}
          >
            <Sparkles className="h-4 w-4" />
            Network Legacy
          </div>

          <h1 className={`mt-4 text-2xl font-semibold tracking-tight sm:text-4xl ${isDarkMode ? "text-slate-100" : "text-slate-900"}`}>
            Network Legacy
          </h1>

          <p className={`mt-4 max-w-3xl text-sm leading-7 sm:text-base ${isDarkMode ? "text-slate-300" : "text-slate-600"}`}>
            &ldquo;Once a member of the network, always a part of its legacy.&rdquo;
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-x-8 gap-y-4 lg:flex-shrink-0 lg:items-end lg:justify-end">
          {stats.map((item) => {
            const Icon = item.icon;
            return (
              <div key={item.label} className="flex items-center gap-4 transition-transform hover:translate-y-[-1px]">
                <div className={`flex h-10 w-10 items-center justify-center rounded-2xl ${isDarkMode ? "bg-indigo-500/10" : "bg-indigo-50"}`}>
                  <Icon className="h-5 w-5 text-indigo-600" />
                </div>
                <div>
                  <div className={`text-xl font-bold leading-none ${isDarkMode ? "text-slate-100" : "text-slate-900"}`}>{item.value}</div>
                  <div className={`mt-1.5 text-[10px] font-bold uppercase tracking-[0.15em] ${isDarkMode ? "text-slate-400" : "text-slate-500"}`}>
                    {item.label}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div
        className={`mt-10 h-px w-full ${
          isDarkMode ? "bg-gradient-to-r from-transparent via-slate-700 to-transparent" : "bg-gradient-to-r from-transparent via-indigo-100 to-transparent"
        }`}
      />
    </div>
  );
}

function LegacySubmissionSection({
  isDarkMode,
  isFormOpen,
  setIsFormOpen,
  handleSubmit,
  submitState,
  form,
  handleChange,
  iiitOptions,
  matchedTeamMember,
  photo,
  setRawPhoto,
  useTeamPhoto,
  setUseTeamPhoto,
}: {
  isDarkMode: boolean;
  isFormOpen: boolean;
  setIsFormOpen: React.Dispatch<React.SetStateAction<boolean>>;
  handleSubmit: (event: React.FormEvent) => void;
  submitState: { loading: boolean };
  form: LegacyForm;
  handleChange: (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => void;
  iiitOptions: string[];
  matchedTeamMember: ITeamMember | null;
  photo: File | null;
  setRawPhoto: (file: File) => void;
  useTeamPhoto: boolean;
  setUseTeamPhoto: (value: boolean) => void;
}) {
  const router = useRouter();
  const [collegeSelect, setCollegeSelect] = useState(() => {
    if (!form.iiit) return "";
    return CANONICAL_COLLEGES.includes(form.iiit) ? form.iiit : "Other";
  });
  const [customCollege, setCustomCollege] = useState(() => {
    if (!form.iiit) return "";
    return CANONICAL_COLLEGES.includes(form.iiit) ? "" : form.iiit;
  });

  const [branchSelect, setBranchSelect] = useState(() => {
    if (!form.branch) return "";
    return STANDARD_BRANCHES.includes(form.branch as (typeof STANDARD_BRANCHES)[number]) ? form.branch : "Other";
  });
  const [customBranch, setCustomBranch] = useState(() => {
    if (!form.branch) return "";
    return STANDARD_BRANCHES.includes(form.branch as (typeof STANDARD_BRANCHES)[number]) ? "" : form.branch;
  });

  // Sync state back when form is reset externally
  const [prevFormIiit, setPrevFormIiit] = useState(form.iiit);
  if (form.iiit !== prevFormIiit) {
    setPrevFormIiit(form.iiit);
    if (!form.iiit) {
      setCollegeSelect("");
      setCustomCollege("");
    } else {
      const isCanonical = CANONICAL_COLLEGES.includes(form.iiit);
      setCollegeSelect(isCanonical ? form.iiit : "Other");
      setCustomCollege(isCanonical ? "" : form.iiit);
    }
  }

  const [prevFormBranch, setPrevFormBranch] = useState(form.branch);
  if (form.branch !== prevFormBranch) {
    setPrevFormBranch(form.branch);
    if (!form.branch) {
      setBranchSelect("");
      setCustomBranch("");
    } else {
      const isStandard = STANDARD_BRANCHES.includes(form.branch as (typeof STANDARD_BRANCHES)[number]);
      setBranchSelect(isStandard ? form.branch : "Other");
      setCustomBranch(isStandard ? "" : form.branch);
    }
  }

  const handleCollegeSelectChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const val = e.target.value;
    setCollegeSelect(val);
    if (val !== "Other") {
      handleChange({ target: { name: "iiit", value: val } } as React.ChangeEvent<HTMLInputElement>);
    } else {
      handleChange({ target: { name: "iiit", value: customCollege } } as React.ChangeEvent<HTMLInputElement>);
    }
  };

  const handleCustomCollegeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setCustomCollege(val);
    handleChange({ target: { name: "iiit", value: val } } as React.ChangeEvent<HTMLInputElement>);
  };

  const handleBranchSelectChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const val = e.target.value;
    setBranchSelect(val);
    if (val !== "Other") {
      handleChange({ target: { name: "branch", value: val } } as React.ChangeEvent<HTMLInputElement>);
    } else {
      handleChange({ target: { name: "branch", value: customBranch } } as React.ChangeEvent<HTMLInputElement>);
    }
  };

  const handleCustomBranchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setCustomBranch(val);
    handleChange({ target: { name: "branch", value: val } } as React.ChangeEvent<HTMLInputElement>);
  };

  return (
    <div>
      <form onSubmit={handleSubmit} className="space-y-3 sm:space-y-4">
          <div className="grid gap-3 sm:grid-cols-2 sm:gap-4">
            {legacyFormFields.map(([name, label, placeholder, type, required, span]) => {
              if (name === "branch") return null;

              if (name === "generation") {
                return (
                  <label key={name} className={`flex flex-col gap-2 ${span}`}>
                    <span className={`text-[11px] font-semibold uppercase tracking-[0.18em] ${isDarkMode ? "text-slate-400" : "text-slate-500"}`}>
                      {label}
                      {required ? " *" : ""}
                    </span>
                    <input
                      name={name}
                      type={type}
                      value={form[name]}
                      onChange={handleChange}
                      placeholder="e.g. 2024-28 or 2024-25"
                      required={required}
                      pattern="^[0-9]{4}-[0-9]{2}$|^[0-9]{4}$"
                      title="Format should be YYYY-YY (e.g. 2024-28) or YYYY (e.g. 2024)"
                      className={`ui-control px-4 py-3 text-sm sm:text-base ${
                        isDarkMode
                          ? "border-slate-700 bg-slate-950 text-slate-100 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/20"
                          : "border-slate-200 bg-slate-50 text-slate-900 focus:border-indigo-600 focus:bg-white focus:ring-4 focus:ring-indigo-100"
                      }`}
                    />
                    <p className="text-[10px] text-slate-500">Enter graduation batch (e.g. 2024-28) or team tenure (e.g. 2024-25)</p>
                  </label>
                );
              }

              return (
                <label key={name} className={`flex flex-col gap-2 ${span}`}>
                  <span className={`text-[11px] font-semibold uppercase tracking-[0.18em] ${isDarkMode ? "text-slate-400" : "text-slate-500"}`}>
                    {label}
                    {required ? " *" : ""}
                  </span>
                  <input
                    name={name}
                    type={type}
                    value={form[name]}
                    onChange={handleChange}
                    placeholder={placeholder}
                    required={required}
                    className={`ui-control px-4 py-3 text-sm sm:text-base ${
                      isDarkMode
                        ? "border-slate-700 bg-slate-950 text-slate-100 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/20"
                        : "border-slate-200 bg-slate-50 text-slate-900 focus:border-indigo-600 focus:bg-white focus:ring-4 focus:ring-indigo-100"
                    }`}
                  />
                </label>
              );
            })}

            {/* Institute Dropdown Selector */}
            <div className="flex flex-col gap-2 sm:col-span-2">
              <label className="flex flex-col gap-2">
                <span className={`text-[11px] font-semibold uppercase tracking-[0.18em] ${isDarkMode ? "text-slate-400" : "text-slate-500"}`}>
                  Institute *
                </span>
                <select
                  value={collegeSelect}
                  onChange={handleCollegeSelectChange}
                  required
                  className={`ui-control w-full px-4 py-3 text-sm sm:text-base ${
                    isDarkMode
                      ? "border-slate-700 bg-slate-950 text-slate-100 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/20"
                      : "border-slate-200 bg-slate-50 text-slate-900 focus:border-indigo-600 focus:bg-white focus:ring-4 focus:ring-indigo-100"
                  }`}
                >
                  <option value="">Select your IIIT campus</option>
                  {CANONICAL_COLLEGES.map((name) => (
                    <option key={name} value={name}>
                      {name}
                    </option>
                  ))}
                  <option value="Other">Other / Not Listed</option>
                </select>
              </label>

              {collegeSelect === "Other" && (
                <label className="mt-2 flex flex-col gap-2">
                  <span className={`text-[10px] font-semibold uppercase tracking-[0.18em] ${isDarkMode ? "text-slate-400" : "text-slate-500"}`}>
                    Enter College Name *
                  </span>
                  <input
                    type="text"
                    value={customCollege}
                    onChange={handleCustomCollegeChange}
                    placeholder="e.g. IIIT Cityname"
                    required
                    className={`ui-control w-full px-4 py-3 text-sm sm:text-base ${
                      isDarkMode
                        ? "border-slate-700 bg-slate-950 text-slate-100 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/20"
                        : "border-slate-200 bg-slate-50 text-slate-900 focus:border-indigo-600 focus:bg-white focus:ring-4 focus:ring-indigo-100"
                    }`}
                  />
                </label>
              )}
            </div>

            {/* Branch Dropdown Selector */}
            <div className="flex flex-col gap-2 sm:col-span-2">
              <label className="flex flex-col gap-2">
                <span className={`text-[11px] font-semibold uppercase tracking-[0.18em] ${isDarkMode ? "text-slate-400" : "text-slate-500"}`}>
                  Branch *
                </span>
                <select
                  value={branchSelect}
                  onChange={handleBranchSelectChange}
                  required
                  className={`ui-control w-full px-4 py-3 text-sm sm:text-base ${
                    isDarkMode
                      ? "border-slate-700 bg-slate-950 text-slate-100 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/20"
                      : "border-slate-200 bg-slate-50 text-slate-900 focus:border-indigo-600 focus:bg-white focus:ring-4 focus:ring-indigo-100"
                  }`}
                >
                  <option value="">Select your branch</option>
                  {STANDARD_BRANCHES.map((branch) => (
                    <option key={branch} value={branch}>
                      {branch}
                    </option>
                  ))}
                  <option value="Other">Other / Custom</option>
                </select>
              </label>

              {branchSelect === "Other" && (
                <label className="mt-2 flex flex-col gap-2">
                  <span className={`text-[10px] font-semibold uppercase tracking-[0.18em] ${isDarkMode ? "text-slate-400" : "text-slate-500"}`}>
                    Enter Branch Name *
                  </span>
                  <input
                    type="text"
                    value={customBranch}
                    onChange={handleCustomBranchChange}
                    placeholder="e.g. Computational Linguistics"
                    required
                    className={`ui-control w-full px-4 py-3 text-sm sm:text-base ${
                      isDarkMode
                        ? "border-slate-700 bg-slate-950 text-slate-100 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/20"
                        : "border-slate-200 bg-slate-50 text-slate-900 focus:border-indigo-600 focus:bg-white focus:ring-4 focus:ring-indigo-100"
                    }`}
                  />
                </label>
              )}
            </div>

            <label className="flex flex-col gap-2 sm:col-span-2">
              <span className={`text-[11px] font-semibold uppercase tracking-[0.18em] ${isDarkMode ? "text-slate-400" : "text-slate-500"}`}>
                Legacy message / bio
              </span>
              <textarea
                name="bio"
                value={form.bio}
                onChange={handleChange}
                placeholder="e.g. I worked across social media and leadership in IIITians Network, and now I am focused on building stronger student communities."
                rows={4}
                className={`ui-control px-4 py-3 text-sm sm:text-base ${
                  isDarkMode
                    ? "border-slate-700 bg-slate-950 text-slate-100 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/20"
                    : "border-slate-200 bg-slate-50 text-slate-900 focus:border-indigo-600 focus:bg-white focus:ring-4 focus:ring-indigo-100"
                }`}
              />
            </label>
          </div>

          <div
            className={`rounded-2xl border p-4 max-sm:border-transparent max-sm:bg-transparent max-sm:px-0 max-sm:py-1 ${
              isDarkMode ? "border-slate-700 bg-slate-950" : "border-slate-200 bg-slate-50"
            }`}
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className={`text-sm font-semibold ${isDarkMode ? "text-slate-100" : "text-slate-900"}`}>Legacy photo</p>
                <p className={`mt-1 text-sm ${isDarkMode ? "text-slate-400" : "text-slate-600"}`}>
                  Upload a photo, or reuse your team photo if you already appear on the team page.
                </p>
              </div>

              <label
                htmlFor="legacy-photo-upload"
                className="inline-flex cursor-pointer items-center rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-800 transition hover:bg-slate-100"
              >
                {photo ? "Replace photo" : "Upload photo"}
              </label>
            </div>

            <input
              id="legacy-photo-upload"
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(event) => {
                const nextFile = event.target.files?.[0];
                if (nextFile) {
                  setRawPhoto(nextFile);
                  setUseTeamPhoto(false);
                }
                event.target.value = "";
              }}
            />

            {matchedTeamMember?.photo?.url && (
              <label className={`mt-4 flex items-center gap-3 rounded-xl px-3 py-3 text-sm ${isDarkMode ? "bg-slate-900 text-slate-300" : "bg-white text-slate-700"}`}>
                <input
                  type="checkbox"
                  checked={useTeamPhoto && !photo}
                  onChange={(event) => setUseTeamPhoto(event.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                />
                Use same photo as your team profile
                <span className="font-medium text-indigo-600">{matchedTeamMember.name}</span>
              </label>
            )}

            {(photo || (useTeamPhoto && matchedTeamMember?.photo?.url)) && (
              <div className="mt-4 flex items-center gap-3">
                <Image
                  src={photo ? URL.createObjectURL(photo) : (matchedTeamMember?.photo?.url || "/legacy-graduate-avatar.png")}
                  alt="Legacy profile preview"
                  width={80}
                  height={80}
                  className="h-20 w-20 rounded-2xl object-cover ring-1 ring-slate-200"
                  unoptimized
                />
                <div className="text-sm text-slate-600">{photo ? "Cropped photo ready for upload" : "Using existing team photo"}</div>
              </div>
            )}
          </div>

          <button
            type="submit"
            disabled={submitState.loading}
            className="ui-button ui-button-primary w-full px-4 py-3 text-sm disabled:cursor-not-allowed disabled:opacity-60 sm:text-base"
          >
            {submitState.loading ? "Submitting..." : "Send legacy request"}
          </button>
      </form>
    </div>
  );
}

function LegacyEntriesSection({
  isDarkMode,
  loading,
  entries,
  onSharePoster,
}: {
  isDarkMode: boolean;
  loading: boolean;
  entries: IAlumni[];
  onSharePoster: (entry: IAlumni) => void;
}) {
  if (loading) {
    return (
      <div className="grid gap-4 sm:gap-5">
        {Array.from({ length: 3 }).map((_, index) => (
          <LegacyEntrySkeleton key={index} isDarkMode={isDarkMode} />
        ))}
      </div>
    );
  }

  if (entries.length === 0) {
    return (
      <div
        className={`rounded-[1.25rem] border border-dashed p-5 text-center sm:p-6 ${
          isDarkMode ? "border-slate-700 bg-slate-900 shadow-[0_20px_60px_rgba(15,23,42,0.25)]" : "border-slate-300 bg-white shadow-[0_20px_60px_rgba(15,23,42,0.05)]"
        }`}
      >
        <h3 className={`text-lg font-semibold sm:text-xl ${isDarkMode ? "text-slate-100" : "text-slate-900"}`}>No legacy profiles match this search yet</h3>
        <p className={`mt-2 text-sm leading-7 ${isDarkMode ? "text-slate-400" : "text-slate-600"}`}>
          Try another search term or open the form above to submit a new profile request.
        </p>
      </div>
    );
  }

  return (
    <div className="grid gap-4">
      {entries.map((entry) => (
        <LegacyEntryCard
          key={entry._id}
          entry={entry}
          isDarkMode={isDarkMode}
          onSharePoster={onSharePoster}
        />
      ))}
    </div>
  );
}

function LegacyEntrySkeleton({ isDarkMode }: { isDarkMode: boolean }) {
  return (
    <div className={`animate-pulse overflow-hidden rounded-none md:rounded-[1.25rem] border-x-0 border-t-0 border-b md:border ${
      isDarkMode 
        ? "border-slate-800 bg-transparent md:bg-slate-900" 
        : "border-slate-200 bg-transparent md:bg-white shadow-none md:shadow-[0_18px_50px_rgba(15,23,42,0.06)]"
    }`}>
      <div className="flex flex-col lg:grid lg:grid-cols-[16rem_minmax(0,1fr)]">
        <div className="h-64 bg-slate-100 sm:h-72 lg:h-[22rem]" />
        <div className="space-y-5 p-4 sm:p-6 lg:p-7">
          <div className="h-10 w-2/3 rounded-2xl bg-slate-100" />
          <div className="h-24 rounded-[1.4rem] bg-slate-100" />
          <div className="h-20 rounded-[1.5rem] bg-slate-50" />
        </div>
      </div>
    </div>
  );
}

function LegacyEntryCard({
  entry,
  isDarkMode,
  onSharePoster,
}: {
  entry: IAlumni;
  isDarkMode: boolean;
  onSharePoster: (entry: IAlumni) => void;
}) {
  const router = useRouter();
  const [imageError, setImageError] = useState(false);
  const { dedupedRoleHistory, totalTerms } = getLegacyEntryViewModel(entry);
  const message = entry.bio?.trim();
  const hasJourney = dedupedRoleHistory.length > 0;
  const serviceLine = entry.iiit;
  const uniqueRoles = [entry.networkPost];
  if (entry.currentRole && normalizeText(entry.currentRole) !== normalizeText(entry.networkPost)) {
    uniqueRoles.push(entry.currentRole);
  }
  const roleLine = [...uniqueRoles, entry.currentCompany].filter(Boolean).join(" / ");
  const displayMessage =
    message ||
    `${entry.name} is part of the IIITians Network legacy and has contributed to the community through their journey.`;

  return (
    <article
      role="link"
      tabIndex={0}
      aria-label={`View full profile of ${entry.name}`}
      onClick={(event) => {
        const target = event.target as HTMLElement;
        if (target.closest("a, button")) return;
        router.push(`/legacy/profile/${encodeURIComponent(entry.email.split("@")[0])}`);
      }}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          router.push(`/legacy/profile/${encodeURIComponent(entry.email.split("@")[0])}`);
        }
      }}
      className={`group relative cursor-pointer overflow-hidden rounded-xl border transition-all duration-300 md:hover:-translate-y-0.5 md:hover:border-slate-300 md:hover:shadow-[0_12px_28px_rgba(15,23,42,0.08)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400 md:rounded-[1.25rem] ${
        isDarkMode
          ? "border-slate-800 bg-transparent md:bg-slate-900/80 shadow-none md:shadow-[0_20px_50px_rgba(2,6,23,0.32)] backdrop-blur-none md:backdrop-blur-md"
          : "border-slate-200 bg-transparent md:bg-white shadow-none md:shadow-[0_8px_24px_rgba(15,23,42,0.06)]"
      }`}
    >
      <div className="grid lg:grid-cols-[16rem_minmax(0,1fr)] xl:grid-cols-[18rem_minmax(0,1fr)] ">
        <div className="relative aspect-[4/3] min-h-0 overflow-hidden bg-slate-50 sm:aspect-auto sm:min-h-72 lg:min-h-[21rem] rounded-none md:rounded-l-2xl">
          {entry.photo?.url && !imageError ? (
            <Image
              src={entry.photo.url}
              alt={entry.name}
              fill
              onError={() => setImageError(true)}
              className="object-cover transition-transform duration-700 group-hover:scale-[1.03] md:group-hover:rounded-2xl z-0 rounded-none md:rounded-l-2xl"
              sizes="(max-width: 1024px) 100vw, 352px"
              unoptimized
            />
          ) : (
            <div className="flex h-full min-h-0 items-center justify-center bg-slate-100 sm:min-h-72">
              <Image src="/legacy-graduate-avatar.png" alt="" width={160} height={160} unoptimized className="h-full w-full object-contain" />
            </div>
          )}

          <Link
            href={`/legacy/profile/${encodeURIComponent(entry.email.split("@")[0])}`}
            aria-label={`Open full profile of ${entry.name}`}
            className="absolute right-4 top-4 z-30 inline-flex items-center gap-0 overflow-hidden rounded-full border border-white/25 bg-slate-950/75 text-white shadow-lg backdrop-blur transition-all duration-300 hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400 sm:opacity-70 sm:group-hover:opacity-100"
          >
            <span className="max-w-0 whitespace-nowrap text-[11px] font-bold opacity-0 transition-all duration-300 group-hover:max-w-20 group-hover:px-2 group-hover:opacity-100">Full profile</span>
            <span className="flex h-9 w-9 items-center justify-center">
              <ArrowUpRight className="h-4 w-4" />
            </span>
          </Link>

          {/* Mobile-only overlay inside the image container */}
          <div className="absolute inset-x-0 bottom-0 z-20 bg-gradient-to-t from-black via-black/75 to-transparent p-4 pt-12 flex flex-col justify-end lg:hidden">
            <div className="flex items-end justify-between gap-2">
              <div className="min-w-0">
                <h3 className="line-clamp-2 text-lg leading-tight font-black tracking-tight text-white drop-shadow-sm" style={{ color: '#ffffff' }}>
                  {entry.name}
                </h3>
                <p className="mt-1 text-xs font-semibold text-white/85 drop-shadow-sm" style={{ color: 'rgba(255, 255, 255, 0.85)' }}>{serviceLine}</p>
              </div>
              <div className="flex shrink-0 items-center gap-1">
                <button
                  type="button"
                  onClick={() => onSharePoster(entry)}
                  title="Share Poster"
                  className="inline-flex items-center justify-center rounded-full border border-white/20 bg-white/10 p-1.5 text-white transition hover:bg-white/20 hover:scale-105"
                >
                  <Sparkles className="h-3.5 w-3.5 text-indigo-300" />
                </button>
                <a
                  href={`mailto:${entry.email}`}
                  title="Email"
                  className="inline-flex items-center justify-center rounded-full border border-white/20 bg-white/10 p-1.5 text-white transition hover:bg-white/20 hover:scale-105"
                >
                  <Mail className="h-3.5 w-3.5" />
                </a>
                {entry.linkedin && (
                  <a
                    href={entry.linkedin}
                    target="_blank"
                    rel="noreferrer"
                    title="LinkedIn"
                    className="inline-flex items-center justify-center rounded-full border border-white/20 bg-white/10 p-1.5 text-white transition hover:bg-white/20 hover:scale-105"
                  >
                    <Linkedin className="h-3.5 w-3.5 text-sky-300" />
                  </a>
                )}
                {entry.instagram && (
                  <a
                    href={entry.instagram}
                    target="_blank"
                    rel="noreferrer"
                    title="Instagram"
                    className="inline-flex items-center justify-center rounded-full border border-white/20 bg-white/10 p-1.5 text-white transition hover:bg-white/20 hover:scale-105"
                  >
                    <Instagram className="h-3.5 w-3.5 text-pink-400" />
                  </a>
                )}
              </div>
            </div>
          </div>
        </div>

        <div className={`grid gap-0 p-3 sm:p-5 ${hasJourney ? "md:grid-cols-[minmax(0,1fr)_15rem] md:gap-5 xl:grid-cols-[minmax(0,1fr)_17rem]" : ""}`}>
          {/* ── Left: main content ── */}
          <div className="min-w-0">
            {/* Desktop-only: Name row with inline social icons */}
            <div className="hidden lg:flex lg:flex-col gap-3">
              <div>
                <h3 className={`text-xl leading-tight font-bold tracking-tight sm:text-3xl ${isDarkMode ? "text-slate-50" : "text-indigo-900"}`}>
                  {entry.name}
                </h3>
                <p className={`mt-1 text-sm font-medium ${isDarkMode ? "text-slate-300" : "text-indigo-700"}`}>{serviceLine}</p>
              </div>
              <div className="flex flex-wrap shrink-0 items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => onSharePoster(entry)}
                  title="Share Poster"
                  className={`inline-flex items-center gap-1.5 rounded-full border p-1.5 transition hover:-translate-y-0.5 sm:px-3 sm:py-1.5 ${
                    isDarkMode
                      ? "border-indigo-500/30 bg-indigo-500/10 text-indigo-300 hover:bg-indigo-500/20"
                      : "border-indigo-100 bg-indigo-50 text-indigo-700 hover:bg-indigo-100/80"
                  }`}
                >
                  <Sparkles className="h-4 w-4 shrink-0 text-indigo-500 dark:text-indigo-400" />
                  <span className="hidden text-xs font-semibold sm:inline">Share Poster</span>
                </button>
                <a
                  href={`mailto:${entry.email}`}
                  title="Email"
                  className={`inline-flex items-center gap-1.5 rounded-full border p-1.5 transition hover:-translate-y-0.5 sm:px-3 sm:py-1.5 ${
                    isDarkMode
                      ? "border-slate-800 bg-slate-900/60 text-slate-300 hover:bg-slate-800 hover:text-indigo-300"
                      : "border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 hover:text-slate-900"
                  }`}
                >
                  <Mail className="h-4 w-4 shrink-0 text-slate-500 dark:text-slate-400" />
                  <span className="hidden text-xs font-semibold sm:inline">Email</span>
                </a>
                {entry.linkedin && (
                  <a href={entry.linkedin} target="_blank" rel="noreferrer" title="LinkedIn"
                    className={`inline-flex items-center gap-1.5 rounded-full border p-1.5 transition hover:-translate-y-0.5 sm:px-3 sm:py-1.5 ${
                      isDarkMode
                        ? "border-slate-800 bg-slate-900/60 text-slate-300 hover:bg-slate-800 hover:text-indigo-300"
                        : "border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 hover:text-slate-900"
                    }`}
                  >
                    <Linkedin className="h-4 w-4 shrink-0 text-indigo-600 dark:text-sky-400" />
                    <span className="hidden text-xs font-semibold sm:inline">LinkedIn</span>
                  </a>
                )}
                {entry.instagram && (
                  <a href={entry.instagram} target="_blank" rel="noreferrer" title="Instagram"
                    className={`inline-flex items-center gap-1.5 rounded-full border p-1.5 transition hover:-translate-y-0.5 sm:px-3 sm:py-1.5 ${
                      isDarkMode
                        ? "border-slate-800 bg-slate-900/60 text-slate-300 hover:bg-slate-800 hover:text-indigo-300"
                        : "border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 hover:text-slate-900"
                    }`}
                  >
                    <Instagram className="h-4 w-4 shrink-0 text-pink-500 dark:text-pink-400" />
                    <span className="hidden text-xs font-semibold sm:inline">Instagram</span>
                  </a>
                )}
              </div>
            </div>

            {roleLine && (
              <div className={`mt-3 flex flex-wrap items-center gap-1.5 text-sm font-medium leading-6 ${isDarkMode ? "text-slate-300" : "text-indigo-800"}`}>
                {entry.name === "Hiteshwar Kaushik" ? (
                  <>
                    <Briefcase className="h-4 w-4 text-indigo-650 dark:text-indigo-400" />
                    <span>@Meesho</span>
                  </>
                ) : entry.name === "Srishti Singh" ? (
                  <>
                    <span>Google SWE Intern</span>
                    <span className="text-slate-350 dark:text-slate-650 mx-1">|</span>
                    <Briefcase className="h-4 w-4 text-indigo-650 dark:text-indigo-400" />
                    <span>@Google</span>
                  </>
                ) : (
                  <span>{roleLine}</span>
                )}
              </div>
            )}

            {displayMessage && (
              <p className={`mt-2 line-clamp-3 text-sm leading-6 ${isDarkMode ? "text-slate-400" : "text-slate-600"}`}>{displayMessage}</p>
            )}

            {/* Mobile-only: inline chips below bio */}
            {hasJourney && (
              <div className="mt-3 md:hidden">
                <div className="flex items-center gap-3">
                  <span className={`text-[10px] font-bold uppercase tracking-[0.18em] ${isDarkMode ? "text-indigo-400" : "text-indigo-500"}`}>Network Journey</span>
                  <div className={`h-px flex-1 ${isDarkMode ? "bg-gradient-to-r from-indigo-500/30 to-transparent" : "bg-gradient-to-r from-indigo-200 to-transparent"}`} />
                </div>
                <div className="mt-3 flex flex-wrap gap-2">
                  {dedupedRoleHistory.map((item, index) => (
                    <div key={`m-${item.year}-${item.team}-${item.role}-${index}`}
                      className={`flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-semibold max-w-full ${
                        isDarkMode ? "bg-indigo-500/10 text-indigo-300 ring-1 ring-indigo-500/20" : "bg-indigo-50 text-indigo-700 ring-1 ring-indigo-100"
                      }`}
                    >
                      <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${isDarkMode ? "bg-indigo-400" : "bg-indigo-500"}`} />
                      <span className="font-bold truncate">{item.role || entry.networkPost || "Legacy Member"}</span>
                      {(item.year || item.team) && (
                        <span className={`truncate shrink-0 ${isDarkMode ? "text-slate-400" : "text-indigo-400"}`}>{[item.year, item.team].filter(Boolean).join(" · ")}</span>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* ── Right: LinkedIn-style aside — desktop only ── */}
          {hasJourney && (
            <aside className={`hidden max-h-80 overflow-y-auto overscroll-contain scrollbar-none md:flex md:flex-col ${
              isDarkMode
                ? "border-l border-slate-800 pl-5"
                : "border-l border-indigo-100 pl-5"
            }`}>
              <p className={`mb-4 text-[10px] font-bold uppercase tracking-[0.18em] ${isDarkMode ? "text-indigo-400" : "text-indigo-500"}`}>
                Network Journey
              </p>
              <div className="relative space-y-4 pl-4">
                {/* Vertical timeline line */}
                <div className={`absolute bottom-1 left-[0.3rem] top-1 w-px ${isDarkMode ? "bg-indigo-500/20" : "bg-indigo-100"}`} />
                {dedupedRoleHistory.map((item, index) => (
                  <div key={`d-${item.year}-${item.team}-${item.role}-${index}`} className="relative">
                    <span className={`absolute -left-[1.15rem] top-[5px] h-2.5 w-2.5 rounded-full ring-2 ${
                      isDarkMode ? "bg-indigo-400 ring-slate-900" : "bg-indigo-600 ring-white"
                    }`} />
                    <p className={`text-sm font-bold leading-snug ${isDarkMode ? "text-slate-100" : "text-slate-900"}`}>
                      {item.role || entry.networkPost || "Legacy Member"}
                    </p>
                    {item.team && (
                      <p className={`mt-0.5 text-xs font-medium ${isDarkMode ? "text-slate-400" : "text-slate-500"}`}>{item.team}</p>
                    )}
                    {item.year && (
                      <p className={`mt-0.5 text-[11px] font-semibold ${isDarkMode ? "text-indigo-400" : "text-indigo-400"}`}>{item.year}</p>
                    )}
                  </div>
                ))}
              </div>
            </aside>
          )}
        </div>
      </div>
    </article>
  );
}

function LegacyPublicProfileModal({
  entry,
  isDarkMode,
  onClose,
}: {
  entry: IAlumni;
  isDarkMode: boolean;
  onClose: () => void;
}) {
  const details = [
    ["College / IIIT", entry.iiit],
    ["Branch", entry.branch],
    ["Graduation year", entry.graduationYear ? String(entry.graduationYear) : ""],
    ["Team term / batch", entry.generation],
    ["Network post", entry.networkPost],
    ["Current role", entry.currentRole],
    ["Company / organization", entry.currentCompany],
    ["Location", entry.location],
    ["Email", entry.email],
  ].filter(([, value]) => value);

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/55 p-4 backdrop-blur-sm" onClick={onClose}>
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="legacy-public-profile-title"
        className={`max-h-[92dvh] w-full max-w-4xl overflow-y-auto rounded-3xl border shadow-2xl ${
          isDarkMode ? "border-slate-700 bg-slate-950 text-slate-100" : "border-slate-200 bg-white text-slate-900"
        }`}
        onClick={(event) => event.stopPropagation()}
      >
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-200/80 bg-inherit px-5 py-4 sm:px-7">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-indigo-600">Legacy profile</p>
            <h2 id="legacy-public-profile-title" className="mt-1 text-xl font-black tracking-tight sm:text-2xl">{entry.name}</h2>
          </div>
          <button type="button" onClick={onClose} aria-label="Close profile" className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 text-slate-500 transition hover:bg-slate-100 hover:text-slate-900">
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="grid gap-6 p-5 sm:p-7 md:grid-cols-[180px_minmax(0,1fr)]">
          <div className="mx-auto h-44 w-44 overflow-hidden rounded-2xl bg-indigo-50 ring-1 ring-indigo-100 md:mx-0">
            {entry.photo?.url ? <Image src={entry.photo.url} alt={entry.name} width={176} height={176} unoptimized className="h-full w-full object-cover" /> : <div className="flex h-full items-center justify-center text-6xl font-black text-indigo-200">{entry.name[0]}</div>}
          </div>

          <div className="min-w-0">
            <div className="grid gap-3 sm:grid-cols-2">
              {details.map(([label, value]) => (
                <div key={label} className="rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-3">
                  <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-slate-500">{label}</p>
                  <p className="mt-1 break-words text-sm font-semibold">{value}</p>
                </div>
              ))}
            </div>

            {(entry.linkedin || entry.instagram || entry.twitter) && (
              <div className="mt-4 flex flex-wrap gap-2">
                {[['LinkedIn', entry.linkedin], ['Instagram', entry.instagram], ['X / Twitter', entry.twitter]].map(([label, href]) => href && (
                  <a key={label} href={href} target="_blank" rel="noreferrer" className="rounded-full bg-indigo-50 px-3 py-1.5 text-xs font-bold text-indigo-700 hover:bg-indigo-100">{label}</a>
                ))}
              </div>
            )}
          </div>
        </div>

        {(entry.bio || entry.contribution) && (
          <div className="grid gap-4 border-t border-slate-200 px-5 py-5 sm:grid-cols-2 sm:px-7">
            {entry.bio && <div><p className="text-[10px] font-bold uppercase tracking-[0.14em] text-slate-500">About</p><p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-slate-600">{entry.bio}</p></div>}
            {entry.contribution && <div><p className="text-[10px] font-bold uppercase tracking-[0.14em] text-slate-500">Contribution</p><p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-slate-600">{entry.contribution}</p></div>}
          </div>
        )}

        {!!entry.roleHistory?.length && (
          <div className="border-t border-slate-200 px-5 py-5 sm:px-7">
            <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-indigo-600">Network journey</p>
            <div className="mt-3 grid gap-2 sm:grid-cols-2">
              {entry.roleHistory.map((item, index) => <div key={`${item.role}-${item.year}-${index}`} className="rounded-xl bg-slate-50 px-3.5 py-3"><p className="text-sm font-bold">{item.role}</p><p className="mt-1 text-xs text-slate-500">{[item.team, item.year].filter(Boolean).join(" · ")}</p></div>)}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
