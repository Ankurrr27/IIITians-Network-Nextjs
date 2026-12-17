"use client";

import { MapPin, CalendarDays, IndianRupee, ExternalLink, Laptop, Building2, MapPinned, ArrowUpRight } from "lucide-react";
import type { Opportunity } from "@/data/opportunities";
import VerificationBadge from "./VerificationBadge";

const workModeConfig: Record<string, { icon: React.ElementType; color: string }> = {
  Remote: { icon: Laptop, color: "text-emerald-700" },
  Hybrid: { icon: MapPinned, color: "text-amber-700" },
  Onsite: { icon: Building2, color: "text-sky-700" },
};

interface OpportunityCardProps { opportunity: Opportunity; isDarkMode: boolean; onApply?: (opportunity: Opportunity) => void; }

const formatApplicationLink = (link: string) => {
  if (!link) return "";
  const trimmed = link.trim();
  if (trimmed.startsWith("http://") || trimmed.startsWith("https://") || trimmed.startsWith("mailto:")) return trimmed;
  return trimmed.includes("@") ? `mailto:${trimmed}` : `https://${trimmed}`;
};

export default function OpportunityCard({ opportunity: opp, isDarkMode, onApply }: OpportunityCardProps) {
  const mode = workModeConfig[opp.workMode] || workModeConfig.Remote;
  const ModeIcon = mode.icon;
  const formattedLink = formatApplicationLink(opp.applicationLink);

  return (
    <article className={`flex h-full flex-col rounded-xl border p-5 transition-colors ${
      isDarkMode
        ? "border-slate-800 bg-slate-900 text-slate-100 hover:border-slate-700"
        : "border-slate-200 bg-white text-slate-900 hover:border-slate-300"
    }`}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className={`text-lg font-semibold leading-snug ${isDarkMode ? "text-white" : "text-slate-900"}`}>{opp.title}</h3>
          <p className={`mt-1 text-sm ${isDarkMode ? "text-slate-400" : "text-slate-500"}`}>
            {opp.company}{opp.postedDate ? ` · Posted ${opp.postedDate}` : ""}
          </p>
        </div>
        {opp.featured && (
          <span className={`shrink-0 rounded-md px-2 py-1 text-[11px] font-semibold ${
            isDarkMode ? "bg-amber-950/40 text-amber-300" : "bg-amber-50 text-amber-700"
          }`}>
            Featured
          </span>
        )}
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs">
        <span className={`font-semibold ${isDarkMode ? "text-slate-300" : "text-slate-700"}`}>{opp.category}</span>
        <span className={`inline-flex items-center gap-1.5 ${isDarkMode ? "text-slate-400" : mode.color}`}>
          <ModeIcon size={13} />
          {opp.workMode}
        </span>
      </div>

      <p className={`mt-4 line-clamp-3 text-sm leading-6 ${isDarkMode ? "text-slate-400" : "text-slate-600"}`}>
        {opp.description}
      </p>

      {opp.skills.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-1.5">
          {opp.skills.slice(0, 4).map((skill) => (
            <span
              key={skill}
              className={`rounded-md px-2 py-1 text-[11px] ${
                isDarkMode ? "bg-slate-800 text-slate-300" : "bg-slate-100 text-slate-600"
              }`}
            >
              {skill}
            </span>
          ))}
        </div>
      )}

      <div className={`mt-4 grid grid-cols-2 gap-x-4 gap-y-3 border-y py-3 text-xs sm:grid-cols-3 ${
        isDarkMode ? "border-slate-800 text-slate-300" : "border-slate-100 text-slate-600"
      }`}>
        <span className="inline-flex min-w-0 items-start gap-1.5 break-words">
          <MapPin size={14} className="mt-0.5 shrink-0 text-slate-400" />
          {opp.location}
        </span>
        <span className="inline-flex min-w-0 items-start gap-1.5 break-words">
          <IndianRupee size={14} className="mt-0.5 shrink-0 text-slate-400" />
          {opp.compensation}
        </span>
        <span className="inline-flex min-w-0 items-start gap-1.5 break-words">
          <CalendarDays size={14} className="mt-0.5 shrink-0 text-slate-400" />
          {opp.deadline}
        </span>
      </div>

      <div className="mt-auto flex flex-wrap items-center justify-between gap-3 pt-4">
        <div className="flex flex-wrap items-center gap-2">
          {opp.recruiterVerified && <VerificationBadge type="recruiter" isDarkMode={isDarkMode} />}
          {opp.companyVerified && <VerificationBadge type="company" isDarkMode={isDarkMode} />}
        </div>
        <div className="flex items-center gap-2">
          {formattedLink && (
            <a
              href={formattedLink}
              target={formattedLink.startsWith("http") ? "_blank" : undefined}
              rel={formattedLink.startsWith("http") ? "noopener noreferrer" : undefined}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold transition ${
                isDarkMode ? "border-slate-700 text-slate-300 hover:bg-slate-800" : "border-slate-200 text-slate-600 hover:bg-slate-50"
              }`}
            >
              Details
              <ExternalLink size={12} />
            </a>
          )}
          {onApply && (
            <button
              type="button"
              onClick={() => onApply(opp)}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold text-white transition ${
                isDarkMode ? "bg-indigo-600 hover:bg-indigo-500" : "bg-slate-900 hover:bg-slate-700"
              }`}
            >
              Apply
              <ArrowUpRight size={13} />
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
