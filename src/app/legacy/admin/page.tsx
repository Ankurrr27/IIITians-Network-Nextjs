"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  CheckCircle2,
  Clock3,
  Pencil,
  PlusCircle,
  Search,
  Trash2,
  XCircle,
  AlertCircle
} from "lucide-react";
import { useRouter } from "next/navigation";
import api from "@/lib/apiClient";
import AdminLayout from "@/components/AdminLayout";
import { AdminButton } from "@/components/admin/AdminButton";
import { AdminInput, AdminTextarea } from "@/components/admin/AdminInput";
import type { IAlumni } from "@/types";
import AdminActionModal from "@/components/admin/AdminActionModal";

type StatusFilter = "all" | "pending" | "approved" | "rejected";
type LegacySort = "newest" | "oldest" | "year-desc" | "year-asc" | "name-asc" | "name-desc";
type LegacyEditForm = {
  name: string;
  email: string;
  iiit: string;
  generation: string;
  graduationYear: string;
  branch: string;
  bio: string;
  contribution: string;
};

function responseMessage(error: unknown, fallback: string) {
  if (typeof error === "object" && error !== null && "response" in error) {
    const response = (error as { response?: { data?: { message?: unknown } } }).response;
    if (typeof response?.data?.message === "string") return response.data.message;
  }
  return fallback;
}

export default function LegacyAdminPage() {
  const router = useRouter();
  const [alumni, setAlumni] = useState<IAlumni[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [search, setSearch] = useState("");
  const [sortBy, setSortBy] = useState<LegacySort>("newest");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [busyId, setBusyId] = useState("");

  const [editEntryId, setEditEntryId] = useState("");
  const [editForm, setEditForm] = useState<LegacyEditForm>({
    name: "",
    email: "",
    iiit: "",
    generation: "",
    graduationYear: "",
    branch: "",
    bio: "",
    contribution: "",
  });
  
  const [modalOpen, setModalOpen] = useState(false);
  const [modalAction, setModalAction] = useState<"promote" | "copy">("copy");
  const [modalMemberId, setModalMemberId] = useState<string | undefined>(undefined);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await api.get<IAlumni[]>("/alumni/admin/requests", {
        params: { status: statusFilter, search },
      });
      setAlumni(res.data || []);
    } catch (err: unknown) {
      setError(responseMessage(err, "Failed to load legacy requests."));
    } finally {
      setLoading(false);
    }
  }, [statusFilter, search]);

  useEffect(() => {
    const timer = setTimeout(() => { void load(); }, 300);
    return () => clearTimeout(timer);
  }, [load]);

  const stats = useMemo(() => {
    const total = alumni.length;
    const pending = alumni.filter((a) => (a.status || "approved") === "pending").length;
    const approved = alumni.filter((a) => (a.status || "approved") === "approved").length;
    const rejected = alumni.filter((a) => (a.status || "approved") === "rejected").length;
    return { total, pending, approved, rejected };
  }, [alumni]);

  const sortedAlumni = useMemo(() => {
    const items = [...alumni];
    switch (sortBy) {
      case "oldest":
        return items.sort((a, b) => (a.createdAt ? new Date(a.createdAt).getTime() : 0) - (b.createdAt ? new Date(b.createdAt).getTime() : 0));
      case "year-desc":
        return items.sort((a, b) => (b.graduationYear || 0) - (a.graduationYear || 0));
      case "year-asc":
        return items.sort((a, b) => (a.graduationYear || 0) - (b.graduationYear || 0));
      case "name-asc":
        return items.sort((a, b) => (a.name || "").localeCompare(b.name || ""));
      case "name-desc":
        return items.sort((a, b) => (b.name || "").localeCompare(a.name || ""));
      case "newest":
      default:
        return items.sort((a, b) => (b.createdAt ? new Date(b.createdAt).getTime() : 0) - (a.createdAt ? new Date(a.createdAt).getTime() : 0));
    }
  }, [alumni, sortBy]);

  const [viewOpen, setViewOpen] = useState(false);
  const [viewProfile, setViewProfile] = useState<IAlumni | null>(null);

  const openView = (a: IAlumni) => { setViewProfile(a); setViewOpen(true); };

  const setStatus = async (id: string, status: "approved" | "rejected" | "pending") => {
    setBusyId(id);
    try {
      await api.patch(`/alumni/${id}/status`, { status });
      setSuccess(`Profile status updated to ${status}.`);
      load();
    } catch (err: unknown) {
      setError(responseMessage(err, "Failed to update profile status."));
    } finally {
      setBusyId("");
    }
  };

  const deleteAlumni = async (id: string) => {
    if (!confirm("Delete this profile permanently?")) return;
    setBusyId(id);
    try {
      await api.delete(`/alumni/${id}`);
      setSuccess("Profile deleted successfully.");
      load();
    } catch (err: unknown) {
      setError(responseMessage(err, "Failed to delete profile."));
    } finally {
      setBusyId("");
    }
  };

  const startEdit = (entry: IAlumni) => {
    setEditEntryId(entry._id);
    setEditForm({
      name: entry.name || "",
      email: entry.email || "",
      iiit: entry.iiit || "",
      generation: entry.generation || "",
      graduationYear: String(entry.graduationYear || ""),
      branch: entry.branch || "",
      bio: entry.bio || "",
      contribution: entry.contribution || "",
    });
  };

  const handleSaveEdit = async (id: string) => {
    setBusyId(id);
    try {
      await api.patch(`/alumni/admin/${id}`, { ...editForm, graduationYear: Number(editForm.graduationYear) });
      setSuccess("Profile details updated.");
      setEditEntryId("");
      load();
    } catch (err: unknown) {
      setError(responseMessage(err, "Could not update profile."));
    } finally {
      setBusyId("");
    }
  };

  // Use AdminActionModal (copy) to add legacy profile to team/term instead of inline form

  return (
    <AdminLayout>
      <section className="mb-4 border-b border-slate-200 pb-3">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <div>
              <h1 className="text-xl font-semibold tracking-tight text-slate-900 sm:text-2xl">Manage Legacy Profiles</h1>
              <p className="mt-0.5 text-xs text-slate-500 sm:text-sm">
                Review submissions and manage alumni profiles.
              </p>
            </div>
          </div>
          <AdminButton size="sm" icon={PlusCircle} onClick={() => router.push("/legacy#legacy-form")}>Add Profile</AdminButton>
        </div>
      </section>

      <section className="mb-4 border-y border-slate-200 py-2">
        <div className="flex max-w-full gap-4 overflow-x-auto border-b border-slate-100">
          {[
            { id: "all", label: "All", count: stats.total },
            { id: "pending", label: "Pending", icon: Clock3, count: stats.pending },
            { id: "approved", label: "Approved", icon: CheckCircle2, count: stats.approved },
            { id: "rejected", label: "Rejected", icon: XCircle, count: stats.rejected },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = statusFilter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setStatusFilter(tab.id as StatusFilter)}
                className={`inline-flex shrink-0 items-center gap-1.5 border-b-2 px-1 py-2 text-xs font-semibold transition ${active ? "border-indigo-600 text-indigo-700" : "border-transparent text-slate-500 hover:text-slate-800"}`}
              >
                {Icon && <Icon className="h-3.5 w-3.5" />}
                {tab.label}
                <span className={`text-[10px] ${active ? "text-indigo-600" : "text-slate-400"}`}>{tab.count}</span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-col gap-2 pt-2 sm:flex-row sm:items-center">
          <div className="relative w-full flex-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Search by name, email, college, company..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full rounded-md border border-slate-200 bg-white py-2 pl-9 pr-3 text-sm outline-none transition placeholder:text-slate-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
            />
          </div>
          <label className="flex shrink-0 items-center gap-2 text-xs font-medium text-slate-600">
            Sort
            <select value={sortBy} onChange={(e) => setSortBy(e.target.value as LegacySort)} className="rounded-md border border-slate-200 bg-white px-2.5 py-2 text-xs text-slate-800 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100">
              <option value="newest">Newest first</option>
              <option value="oldest">Oldest first</option>
              <option value="year-desc">Year (latest)</option>
              <option value="year-asc">Year (earliest)</option>
              <option value="name-asc">Name A–Z</option>
              <option value="name-desc">Name Z–A</option>
            </select>
          </label>
        </div>
      </section>

      {(error || success) && (
        <div className="mb-4 space-y-2">
          {error && <div className="flex items-center gap-2 rounded-xl bg-rose-50 p-3 text-sm font-semibold text-rose-600"><AlertCircle className="h-4 w-4"/> {error}</div>}
          {success && <div className="flex items-center gap-2 rounded-xl bg-emerald-50 p-3 text-sm font-semibold text-emerald-600"><CheckCircle2 className="h-4 w-4"/> {success}</div>}
        </div>
      )}

      {loading ? (
        <div className="flex justify-center py-12"><div className="h-8 w-8 animate-spin rounded-full border-4 border-indigo-200 border-t-indigo-600" /></div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[1120px] table-fixed border-collapse text-left">
            <caption className="sr-only">Legacy member profiles and moderation actions</caption>
            <colgroup>
              <col className="w-[26%]" />
              <col className="w-[17%]" />
              <col className="w-[8%]" />
              <col className="w-[11%]" />
              <col className="w-[38%]" />
            </colgroup>
            <thead className="bg-sky-50">
              <tr className="border-y border-slate-200 text-[10px] font-bold uppercase tracking-wide text-slate-500">
                <th scope="col" className="px-3 py-2.5">Member</th>
                <th scope="col" className="px-3 py-2.5">Institute / Team</th>
                <th scope="col" className="px-3 py-2.5">Year</th>
                <th scope="col" className="px-3 py-2.5">Status</th>
                <th scope="col" className="px-3 py-2.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y-2 divide-slate-200">
              {sortedAlumni.map((a) => {
                const isEditing = editEntryId === a._id;
                const isBusy = busyId === a._id;
                return isEditing ? (
                  <tr key={a._id} className="odd:bg-white even:bg-slate-50/70">
                    <td colSpan={5} className="bg-slate-50/70 px-4 py-4">
                      <div className="space-y-3">
                        <h2 className="text-sm font-semibold text-slate-900">Edit profile details</h2>
                        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                          <AdminInput label="Name" value={editForm.name} onChange={(e) => setEditForm({ ...editForm, name: e.target.value })} />
                          <AdminInput label="Email" value={editForm.email} onChange={(e) => setEditForm({ ...editForm, email: e.target.value })} />
                          <AdminInput label="Institute" value={editForm.iiit} onChange={(e) => setEditForm({ ...editForm, iiit: e.target.value })} />
                          <AdminInput label="Generation" value={editForm.generation} onChange={(e) => setEditForm({ ...editForm, generation: e.target.value })} />
                          <AdminInput label="Grad Year" value={editForm.graduationYear} onChange={(e) => setEditForm({ ...editForm, graduationYear: e.target.value })} />
                          <AdminInput label="Branch" value={editForm.branch} onChange={(e) => setEditForm({ ...editForm, branch: e.target.value })} />
                        </div>
                        <AdminTextarea label="Bio" value={editForm.bio} onChange={(e) => setEditForm({ ...editForm, bio: e.target.value })} rows={2} />
                        <AdminTextarea label="Admin Contribution Note" value={editForm.contribution} onChange={(e) => setEditForm({ ...editForm, contribution: e.target.value })} rows={2} />
                        <div className="flex gap-2">
                          <AdminButton icon={Pencil} isLoading={isBusy} onClick={() => handleSaveEdit(a._id)}>Save</AdminButton>
                          <AdminButton variant="ghost" disabled={isBusy} onClick={() => setEditEntryId("")}>Cancel</AdminButton>
                        </div>
                      </div>
                    </td>
                  </tr>
                ) : (
                  <tr key={a._id} className="align-middle odd:bg-white even:bg-slate-50/70 transition-colors hover:bg-slate-100/70">
                    <td className="px-3 py-4">
                      <p className="text-sm font-bold leading-5 text-slate-900">{a.name}</p>
                      <p className="break-all text-xs text-slate-500">{a.email}</p>
                    </td>
                    <td className="px-3 py-4">
                      <p className="text-sm font-semibold text-slate-900">{a.networkPost || a.currentRole || "Legacy Member"}</p>
                      <p className="text-xs text-slate-500">{a.iiit}</p>
                    </td>
                    <td className="px-3 py-4 text-sm font-medium text-slate-700">
                      {a.generation || a.graduationYear || "—"}
                    </td>
                    <td className="px-3 py-4">
                      <span className={`inline-flex rounded-full px-2 py-1 text-[10px] font-bold uppercase ${a.status === "approved" ? "bg-emerald-50 text-emerald-700" : a.status === "rejected" ? "bg-rose-50 text-rose-700" : "bg-amber-50 text-amber-700"}`}>
                        {a.status}
                      </span>
                    </td>
                    <td className="px-3 py-4">
                      <div className="flex flex-wrap items-center justify-end gap-1">
                        <AdminButton size="sm" variant="outline" icon={Pencil} disabled={isBusy} onClick={() => startEdit(a)}>Edit</AdminButton>
                        <AdminButton size="sm" variant="outline" icon={PlusCircle} disabled={isBusy} onClick={() => { setModalAction("copy"); setModalMemberId(a._id); setModalOpen(true); }}>Team</AdminButton>
                        <AdminButton size="sm" variant="ghost" icon={Search} disabled={isBusy} onClick={() => openView(a)}>View</AdminButton>
                        {a.status !== "approved" && <AdminButton size="sm" variant="secondary" icon={CheckCircle2} disabled={isBusy} onClick={() => setStatus(a._id, "approved")}>Approve</AdminButton>}
                        {a.status !== "rejected" && <AdminButton size="sm" variant="danger" icon={XCircle} disabled={isBusy} onClick={() => setStatus(a._id, "rejected")}>Reject</AdminButton>}
                        <AdminButton size="sm" variant="ghost" icon={Trash2} disabled={isBusy} aria-label={`Delete ${a.name}`} onClick={() => deleteAlumni(a._id)} className="text-rose-500 hover:text-rose-600 hover:bg-rose-50" />
                      </div>
                    </td>
                  </tr>
                );
              })}
              {sortedAlumni.length === 0 && (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-sm text-slate-500">No legacy profiles found.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

          <AdminActionModal
            open={modalOpen}
            onClose={() => setModalOpen(false)}
            action={modalAction}
            memberId={modalMemberId}
            onSuccess={() => { setModalOpen(false); load(); setSuccess("Action completed."); }}
          />
          {viewOpen && viewProfile && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
              <div className="w-full max-w-2xl rounded-lg bg-white p-6 shadow-xl">
                <div className="flex justify-between items-start mb-4">
                  <h3 className="text-lg font-bold">{viewProfile.name}</h3>
                  <div className="text-sm text-slate-500">{viewProfile.email}</div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-sm text-slate-600">Institute</p>
                    <div className="font-medium">{viewProfile.iiit || '—'}</div>
                    <p className="text-sm text-slate-600 mt-2">Generation</p>
                    <div className="font-medium">{viewProfile.generation || '—'}</div>
                    <p className="text-sm text-slate-600 mt-2">Graduation Year</p>
                    <div className="font-medium">{viewProfile.graduationYear || '—'}</div>
                  </div>
                  <div>
                    <p className="text-sm text-slate-600">Branch</p>
                    <div className="font-medium">{viewProfile.branch || '—'}</div>
                    <p className="text-sm text-slate-600 mt-2">Current Role</p>
                    <div className="font-medium">{viewProfile.currentRole || '—'}</div>
                    <p className="text-sm text-slate-600 mt-2">Company</p>
                    <div className="font-medium">{viewProfile.currentCompany || '—'}</div>
                  </div>
                </div>
                <div className="mt-4">
                  <p className="text-sm text-slate-600">Bio</p>
                  <div className="p-3 rounded border bg-slate-50 text-sm text-slate-700">{viewProfile.bio || '—'}</div>
                </div>
                <div className="mt-6 flex justify-end">
                  <button onClick={() => { setViewOpen(false); setViewProfile(null); }} className="rounded px-3 py-2 border">Close</button>
                </div>
              </div>
            </div>
          )}
        </AdminLayout>
  );
}
