"use client";

import { useEffect, useState } from "react";
import { Building2, Plus, X } from "lucide-react";
import { useRouter } from "next/navigation";
import api from "@/lib/apiClient";
import AdminLayout from "@/components/AdminLayout";
import type { ICollege, ITeamMember } from "@/types";

// Import modular subcomponents
import StatusMessage from "@/components/colleges/StatusMessage";
import CreateCollegeSection from "@/components/colleges/CreateCollegeSection";
import EditCollegeSection from "@/components/colleges/EditCollegeSection";

function responseMessage(error: unknown, fallback: string) {
  if (typeof error === "object" && error !== null && "response" in error) {
    const response = (error as { response?: { data?: { message?: unknown } } }).response;
    if (typeof response?.data?.message === "string") return response.data.message;
  }
  return fallback;
}

export default function CollegesAdmin() {
  const router = useRouter();
  const [colleges, setColleges] = useState<ICollege[]>([]);
  const [teamMembers, setTeamMembers] = useState<ITeamMember[]>([]);
  const [collegeLoading, setCollegeLoading] = useState(true);
  const [error, setError] = useState("");
  const [isAddCollegeOpen, setIsAddCollegeOpen] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);

  const refreshCollegeData = () => {
    setError("");
    setCollegeLoading(true);
    setRefreshKey((current) => current + 1);
  };

  useEffect(() => {
    let active = true;
    const loadCollegeData = async () => {
      const requestNonce = Date.now();

      try {
        const [collegesResponse, teamResponse] = await Promise.all([
          api.get<ICollege[]>("/colleges", {
            params: { _: requestNonce },
            headers: { "Cache-Control": "no-cache" },
          }),
          api.get<ITeamMember[]>("/team"),
        ]);

        if (!active) return;
        setColleges(
          [...(collegesResponse.data || [])].sort((a, b) =>
            a.name.localeCompare(b.name, undefined, { sensitivity: "base" })
          )
        );
        setTeamMembers(teamResponse.data || []);
      } catch (err: unknown) {
        if (active) setError(responseMessage(err, "Could not load colleges."));
      } finally {
        if (active) setCollegeLoading(false);
      }
    };
    void loadCollegeData();
    return () => {
      active = false;
    };
  }, [refreshKey]);

  return (
    <AdminLayout>
      <div className="space-y-4">
        <section className="border-b border-slate-200 pb-3">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h1 className="text-xl font-semibold tracking-tight text-slate-900 sm:text-2xl">Manage Colleges</h1>
              <p className="mt-1 max-w-2xl text-xs leading-relaxed text-slate-500 sm:text-sm">
                Maintain college details, campus media, club links, and network information.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 pt-1">
              <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500">
                <span>Colleges <strong className="ml-1 text-slate-900">{colleges.length}</strong></span>
                <span>With media <strong className="ml-1 text-slate-900">{colleges.filter((c) => c.photo?.url || (c.gallery?.length || 0) > 0 || c.logo?.url).length}</strong></span>
                <span>With logos <strong className="ml-1 text-slate-900">{colleges.filter((c) => c.logo?.url).length}</strong></span>
              </div>
              <button
                type="button"
                onClick={() => setIsAddCollegeOpen(true)}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-indigo-600 px-3 text-xs font-semibold text-white transition hover:bg-indigo-700"
              >
                <Plus className="h-4 w-4" /> Add College
              </button>
            </div>
          </div>
        </section>

        {error && <StatusMessage tone="error">{error}</StatusMessage>}

        {isAddCollegeOpen && (
          <div
            className="fixed inset-0 z-[80] flex items-center justify-center bg-slate-950/40 p-3 sm:p-6"
            role="presentation"
            onClick={() => setIsAddCollegeOpen(false)}
          >
            <div
              role="dialog"
              aria-modal="true"
              aria-labelledby="add-college-dialog-title"
              className="max-h-[92vh] w-full max-w-5xl overflow-y-auto bg-white p-4 shadow-2xl sm:p-6"
              onClick={(event) => event.stopPropagation()}
            >
              <div className="mb-4 flex items-center justify-between border-b border-slate-200 pb-2">
                <div className="flex items-center gap-2">
                  <Building2 className="h-4 w-4 text-indigo-600" />
                  <h2 id="add-college-dialog-title" className="text-lg font-semibold text-slate-900">Add college</h2>
                </div>
                <button
                  type="button"
                  onClick={() => setIsAddCollegeOpen(false)}
                  aria-label="Close add college form"
                  className="rounded p-1.5 text-slate-500 transition hover:bg-slate-100 hover:text-slate-900"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <CreateCollegeSection
                onSuccess={() => {
                  setIsAddCollegeOpen(false);
                  refreshCollegeData();
                }}
              />
            </div>
          </div>
        )}

        {/* Edit College Section */}
        <EditCollegeSection
          colleges={colleges}
          collegeLoading={collegeLoading}
          teamMembers={teamMembers}
          onSuccess={refreshCollegeData}
        />
      </div>
    </AdminLayout>
  );
}
