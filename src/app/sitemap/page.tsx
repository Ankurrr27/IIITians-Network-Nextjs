"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Camera, ChevronRight, Loader2, ShieldCheck, Briefcase } from "lucide-react";
import api from "@/lib/apiClient";
import type { ICollege } from "@/types";

const linkGroups = [
  { title: "Explore", links: [["Home", "/"], ["IIIT Directory", "/colleges"], ["Placements", "/placement"], ["Events", "/events"], ["Opportunities", "/opportunities"], ["Gallery", "/gallery"]] },
  { title: "Community", links: [["Student Discuss", "/discuss"], ["Network Legacy", "/legacy"], ["Alumni", "/alumni"], ["Our Team", "/team"], ["Join the Team", "/team/join"], ["Contact Us", "/contact"]] },
  { title: "Resources", links: [["Website Contributions", "/website-contribution"], ["Register a Club", "/club/register"], ["Verify Certificates", "/legacy/certificate"], ["Merchandise", "/merchandise"], ["Profile", "/profile"]] },
] as const;

const collegeLinks = [
  { label: "Gallery", icon: Camera, suffix: "/gallery", color: "text-sky-600" },
  { label: "Clubs", icon: ShieldCheck, suffix: "/clubs", color: "text-amber-600" },
  { label: "Placements", icon: Briefcase, suffix: "placement", color: "text-emerald-600" },
] as const;

export default function SitemapPage() {
  const [colleges, setColleges] = useState<ICollege[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get<ICollege[]>("/colleges")
      .then((response) => setColleges(response.data || []))
      .catch((error) => console.error("Error fetching colleges for sitemap:", error))
      .finally(() => setLoading(false));
  }, []);

  return (
    <main className="min-h-screen bg-white pb-20 pt-24 text-slate-950">
      <div className="mx-auto max-w-6xl px-5 sm:px-8">
        <header className="border-b border-slate-200 pb-10">
          <h1 className="mt-4 text-4xl font-black tracking-tight sm:text-5xl">Sitemap</h1>
          <p className="mt-3 max-w-xl text-base leading-7 text-slate-600">Find every important page across the IIITians Network in one place.</p>
        </header>

        <section className="grid gap-10 border-b border-slate-200 py-10 sm:grid-cols-3 sm:gap-8" aria-label="Main pages">
          {linkGroups.map((group) => (
            <div key={group.title}>
              <h2 className="mb-4 text-sm font-bold uppercase tracking-[0.14em] text-slate-500">{group.title}</h2>
              <nav className="space-y-1">
                {group.links.map(([label, href]) => (
                  <Link key={href} href={href} className="group flex items-center justify-between border-b border-slate-100 py-2.5 text-sm font-semibold text-slate-700 transition hover:border-indigo-200 hover:text-indigo-700">{label}<ChevronRight className="h-4 w-4 text-slate-300 transition group-hover:translate-x-0.5 group-hover:text-indigo-500" /></Link>
                ))}
              </nav>
            </div>
          ))}
        </section>

        <section className="pt-10" aria-labelledby="iiit-directory-title">
          <div className="flex flex-col gap-2 border-b border-slate-200 pb-5 sm:flex-row sm:items-end sm:justify-between">
            <div><h2 id="iiit-directory-title" className="text-2xl font-bold tracking-tight">IIIT directory</h2></div>
            <p className="text-sm text-slate-500">{loading ? "Loading colleges…" : `${colleges.length} institutes`}</p>
          </div>
          {loading ? <div className="flex items-center gap-2 py-10 text-sm font-semibold text-slate-500"><Loader2 className="h-4 w-4 animate-spin text-indigo-600" />Loading directory</div> : colleges.length ? (
            <div className="grid gap-x-8 sm:grid-cols-2 lg:grid-cols-3">
              {colleges.map((college) => {
                const encodedName = encodeURIComponent(college.name);
                return <div key={college._id} className="border-b border-slate-200 py-5"><h3 className="truncate text-base font-bold" title={college.name}>{college.name}</h3><div className="mt-3 flex flex-wrap gap-x-4 gap-y-2">{collegeLinks.map(({ label, icon: Icon, suffix, color }) => <Link key={label} href={suffix === "placement" ? `/placement?college=${encodedName}` : `/college/${encodedName}${suffix}`} className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 transition hover:text-indigo-700"><Icon className={`h-3.5 w-3.5 ${color}`} />{label}</Link>)}</div></div>;
              })}
            </div>
          ) : <p className="py-10 text-sm text-slate-500">No college routes are available right now.</p>}
        </section>
      </div>
    </main>
  );
}
