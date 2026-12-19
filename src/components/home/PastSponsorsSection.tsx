"use client";

import { useEffect, useState } from "react";
import { ArrowUpRight, Handshake } from "lucide-react";

type Sponsor = { _id: string; name: string; logoUrl: string; website?: string; description?: string };

// Keeps the section easy to preview before the first real sponsor is added in admin.
// This is intentionally UI-only and is never written to the database.
const demoSponsor: Sponsor = {
  _id: "demo-sponsor",
  name: "Campus Connect (Demo)",
  logoUrl: "/IIITians-Network-Logo-Blue.png",
  description: "Demo sponsor preview",
};

export default function PastSponsorsSection() {
  const [sponsors, setSponsors] = useState<Sponsor[]>([]);
  useEffect(() => {
    fetch("/api/sponsors")
      .then((r) => r.ok ? r.json() : [])
      .then((data) => {
        const items = Array.isArray(data) ? data : [];
        setSponsors(items.length ? items : [demoSponsor]);
      })
      .catch(() => setSponsors([demoSponsor]));
  }, []);
  if (!sponsors.length) return null;
  return (
    <section className="border-t border-slate-200 bg-white py-10 sm:py-14">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="mb-6 flex items-end justify-between gap-4">
          <div><h2 className="text-2xl font-bold text-slate-950">Our past sponsors</h2><p className="mt-1 text-sm text-slate-500">Thank you to the organisations that helped us create meaningful experiences.</p></div>
          <Handshake className="hidden h-8 w-8 text-indigo-200 sm:block" />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {sponsors.map((sponsor) => {
            const card = <div className="flex min-h-28 flex-col items-center justify-center rounded-xl border border-slate-200 bg-slate-50 p-4 text-center transition hover:border-indigo-200 hover:bg-white hover:shadow-sm"><img src={sponsor.logoUrl} alt={sponsor.name} className="max-h-10 max-w-[130px] object-contain" /><span className="mt-3 text-xs font-semibold text-slate-700">{sponsor.name}</span></div>;
            return sponsor.website ? <a key={sponsor._id} href={sponsor.website} target="_blank" rel="noreferrer" title={`Visit ${sponsor.name}`}>{card}</a> : <div key={sponsor._id}>{card}</div>;
          })}
        </div>
      </div>
    </section>
  );
}
