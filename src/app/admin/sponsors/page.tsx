"use client";

import { useEffect, useState } from "react";
import { Plus, Trash2, Eye, EyeOff } from "lucide-react";
import api from "@/lib/apiClient";
import AdminLayout from "@/components/AdminLayout";
import { AdminHeader } from "@/components/admin/AdminHeader";
import { AdminButton } from "@/components/admin/AdminButton";
import { AdminCard } from "@/components/admin/AdminCard";

type Sponsor = { _id: string; name: string; logoUrl: string; website?: string; description?: string; active: boolean; order: number };
const empty = { name: "", logoUrl: "", website: "", description: "", order: "0" };

export default function SponsorsAdminPage() {
  const [sponsors, setSponsors] = useState<Sponsor[]>([]);
  const [form, setForm] = useState(empty);
  const [error, setError] = useState("");
  const load = async () => { try { const response = await api.get<Sponsor[]>("/admin/sponsors"); setSponsors(response.data || []); } catch { setError("Could not load sponsors."); } };
  useEffect(() => {
    let cancelled = false;
    api.get<Sponsor[]>("/admin/sponsors")
      .then((response) => { if (!cancelled) setSponsors(response.data || []); })
      .catch(() => { if (!cancelled) setError("Could not load sponsors."); });
    return () => { cancelled = true; };
  }, []);
  const add = async (event: React.FormEvent) => { event.preventDefault(); setError(""); try { await api.post("/admin/sponsors", { ...form, order: Number(form.order) || 0 }); setForm(empty); await load(); } catch (e: unknown) { const message = (e as { response?: { data?: { message?: string } } })?.response?.data?.message; setError(message || "Could not add sponsor."); } };
  const remove = async (id: string) => { if (!window.confirm("Remove this sponsor from the home page?")) return; await api.delete(`/admin/sponsors/${id}`); await load(); };
  const toggle = async (sponsor: Sponsor) => { await api.patch(`/admin/sponsors/${sponsor._id}`, { active: !sponsor.active }); await load(); };

  return <AdminLayout><div className="space-y-5"><AdminHeader title="Past Sponsors" description="Manage the sponsor logos shown on the home page." badge="Home content" icon={Plus} />
    <AdminCard><form onSubmit={add} className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
      <input required placeholder="Sponsor name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="rounded-lg border border-slate-200 px-3 py-2.5 text-sm" />
      <input required placeholder="Logo URL" value={form.logoUrl} onChange={(e) => setForm({ ...form, logoUrl: e.target.value })} className="rounded-lg border border-slate-200 px-3 py-2.5 text-sm" />
      <input placeholder="Website URL (optional)" value={form.website} onChange={(e) => setForm({ ...form, website: e.target.value })} className="rounded-lg border border-slate-200 px-3 py-2.5 text-sm" />
      <input placeholder="Order" type="number" value={form.order} onChange={(e) => setForm({ ...form, order: e.target.value })} className="rounded-lg border border-slate-200 px-3 py-2.5 text-sm" />
      <AdminButton type="submit" icon={Plus}>Add sponsor</AdminButton>
    </form>{error && <p className="mt-3 text-sm text-rose-600">{error}</p>}</AdminCard>
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{sponsors.map((sponsor) => <AdminCard key={sponsor._id}><div className="flex items-center gap-3"><img src={sponsor.logoUrl} alt="" className="h-12 w-20 object-contain" /><div className="min-w-0"><p className="truncate font-semibold text-slate-900">{sponsor.name}</p><p className="text-xs text-slate-500">Order {sponsor.order} · {sponsor.active ? "Visible" : "Hidden"}</p></div></div><div className="mt-4 flex gap-2"><AdminButton size="sm" variant="secondary" icon={sponsor.active ? EyeOff : Eye} onClick={() => void toggle(sponsor)}>{sponsor.active ? "Hide" : "Show"}</AdminButton><AdminButton size="sm" variant="danger" icon={Trash2} onClick={() => void remove(sponsor._id)}>Remove</AdminButton></div></AdminCard>)}</div>
  </div></AdminLayout>;
}
