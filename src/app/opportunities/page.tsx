"use client";

import { Suspense, useState, useMemo, useEffect } from "react";
import { useSearchParams } from "next/navigation";
import useThemeMode from "@/hooks/useThemeMode";
import { CATEGORY_ALL } from "@/data/opportunities";
import type { OpportunityCategory } from "@/data/opportunities";
import api from "@/lib/apiClient";

import { PlusCircle } from "lucide-react";
import OpportunityCard from "@/components/opportunities/OpportunityCard";
import PostOpportunityModal from "@/components/opportunities/PostOpportunityModal";
import PageHeader, { pageHeaderControlClass } from "@/components/PageHeader";

type TabValue = typeof CATEGORY_ALL | OpportunityCategory;

// Wrapper component that provides the Suspense boundary for useSearchParams
export default function OpportunitiesPage() {
  return (
    <Suspense>
      <OpportunitiesPageInner />
    </Suspense>
  );
}

function OpportunitiesPageInner() {
  const { isDarkMode } = useThemeMode();
  const searchParams = useSearchParams();

  interface OpportunityItem {
    _id?: string;
    id?: string;
    title: string;
    company: string;
    category: string;
    description: string;
    skills?: string[];
    applicationLink?: string;
    createdAt?: string;
    location?: string;
    workMode?: string;
    compensation?: string;
    deadline?: string;
    recruiterVerified?: boolean;
    companyVerified?: boolean;
    featured?: boolean;
  }

  const [opportunities, setOpportunities] = useState<OpportunityItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [activeTab, setActiveTab] = useState<TabValue>(CATEGORY_ALL);
  const [searchQuery, setSearchQuery] = useState("");
  const [showPostModal, setShowPostModal] = useState(
    () => searchParams?.get("post") === "true"
  );

  const loadOpportunities = async () => {
    setLoading(true);
    setError("");
    try {
      const res = await api.get<OpportunityItem[]>("/opportunities");
      setOpportunities(res.data || []);
    } catch (err: unknown) {
      console.error(err);
      setError("Failed to load opportunities. Please refresh.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let cancelled = false;
    api.get<OpportunityItem[]>("/opportunities")
      .then((res) => {
        if (!cancelled) setOpportunities(res.data || []);
      })
      .catch((err: unknown) => {
        console.error(err);
        if (!cancelled) setError("Failed to load opportunities. Please refresh.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const filtered = useMemo(() => {
    return opportunities.filter((opp) => {
      const matchesTab = activeTab === CATEGORY_ALL || opp.category === activeTab;
      const query = searchQuery.toLowerCase();
      const matchesSearch =
        !query ||
        opp.title.toLowerCase().includes(query) ||
        opp.company.toLowerCase().includes(query) ||
        opp.description.toLowerCase().includes(query) ||
        (opp.skills && opp.skills.some((s: string) => s.toLowerCase().includes(query)));
      return matchesTab && matchesSearch;
    });
  }, [opportunities, activeTab, searchQuery]);

  const handleApply = (opp: OpportunityItem) => {
    if (opp.applicationLink) {
      const trimmed = opp.applicationLink.trim();
      let url = trimmed;
      if (!trimmed.startsWith("http://") && !trimmed.startsWith("https://") && !trimmed.startsWith("mailto:")) {
        if (trimmed.includes("@")) {
          url = `mailto:${trimmed}`;
        } else {
          url = `https://${trimmed}`;
        }
      }
      window.open(url, "_blank", "noopener,noreferrer");
    }
  };

  const jobPostingSchemas = useMemo(() => {
    return opportunities.map((opp) => ({
      "@context": "https://schema.org",
      "@type": "JobPosting",
      "title": opp.title,
      "description": opp.description,
      "datePosted": opp.createdAt ? opp.createdAt.split("T")[0] : "2026-06-20",
      "validThrough": "2026-12-31",
      "employmentType": opp.category === "Full-Time" ? "FULL_TIME" : "INTERN",
      "hiringOrganization": {
        "@type": "Organization",
        "name": opp.company
      },
      "jobLocation": {
        "@type": "Place",
        "address": {
          "@type": "PostalAddress",
          "addressLocality": opp.location,
          "addressCountry": "IN"
        }
      }
    }));
  }, [opportunities]);

  return (
    <div className={`ui-page-bg relative min-h-screen pb-10 pt-24 text-slate-950 transition-colors duration-300 sm:pb-12 sm:pt-28 ${isDarkMode ? "bg-slate-950 text-slate-100" : ""}`}>
      {jobPostingSchemas.map((schema, index) => (
        <script
          key={index}
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }}
        />
      ))}
      <div className="ui-page-shell relative z-10 space-y-6">
        <PageHeader
          title="Opportunities"
          description="Jobs, internships, research roles, and startup openings shared with the IIIT community."
          searchValue={searchQuery}
          onSearchChange={setSearchQuery}
          searchPlaceholder="Search opportunities by title, company, or skills..."
          filters={
            <select
              aria-label="Filter opportunities by category"
              value={activeTab}
              onChange={(event) => setActiveTab(event.target.value as TabValue)}
              className={`${pageHeaderControlClass} w-full sm:w-48`}
            >
              <option value={CATEGORY_ALL}>All Categories</option>
              <option value="Internships">Internships</option>
              <option value="Full-Time">Full-Time</option>
              <option value="Research">Research</option>
              <option value="Open Source">Open Source</option>
              <option value="Hackathons">Hackathons</option>
              <option value="Startups">Startups</option>
            </select>
          }
          actions={
            <button
              type="button"
              onClick={() => setShowPostModal(true)}
              className="ui-button ui-button-primary inline-flex h-11 w-full shrink-0 items-center justify-center gap-1.5 px-4 text-sm sm:w-auto"
            >
              <PlusCircle size={15} />
              Post Opportunity
            </button>
          }
        />

        <section id="opportunities-listings" className="scroll-mt-24">
          <div className="mb-4 flex flex-wrap items-end justify-between gap-2 border-b border-slate-200 pb-3">
            <div>
              <h2 className={`text-lg font-semibold ${isDarkMode ? "text-slate-100" : "text-slate-900"}`}>
                Open opportunities
              </h2>
              <p className={`mt-1 text-sm ${isDarkMode ? "text-slate-400" : "text-slate-500"}`}>
                {filtered.length} {filtered.length === 1 ? "result" : "results"}
              </p>
            </div>
          </div>

          {error && (
            <p role="alert" className="mb-4 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
              {error}
            </p>
          )}

          {loading ? (
            <div className="grid gap-4 md:grid-cols-2">
              {[1, 2, 3, 4, 5, 6].map((index) => (
                <div
                  key={index}
                  className={`animate-pulse space-y-4 rounded-xl border p-5 ${
                    isDarkMode ? "border-slate-800 bg-slate-900" : "border-slate-200 bg-white"
                  }`}
                >
                  <div className="space-y-2">
                    <div className={`h-4 w-2/3 rounded ${isDarkMode ? "bg-slate-800" : "bg-slate-100"}`} />
                    <div className={`h-3 w-1/3 rounded ${isDarkMode ? "bg-slate-800" : "bg-slate-100"}`} />
                  </div>
                  <div className="space-y-2">
                    <div className={`h-3 w-full rounded ${isDarkMode ? "bg-slate-800" : "bg-slate-100"}`} />
                    <div className={`h-3 w-5/6 rounded ${isDarkMode ? "bg-slate-800" : "bg-slate-100"}`} />
                  </div>
                  <div className={`h-10 rounded ${isDarkMode ? "bg-slate-800" : "bg-slate-100"}`} />
                </div>
              ))}
            </div>
          ) : filtered.length === 0 ? (
            <div
              className={`rounded-xl border px-5 py-10 text-center ${
                isDarkMode
                  ? "border-slate-800 bg-slate-900"
                  : "border-slate-200 bg-white"
              }`}
            >
              <h3
                className={`text-base font-semibold ${
                  isDarkMode ? "text-white" : "text-slate-900"
                }`}
              >
                {opportunities.length ? "No opportunities match this search" : "No opportunities yet"}
              </h3>
              <p
                className={`mt-1 text-sm ${
                  isDarkMode ? "text-slate-400" : "text-slate-500"
                }`}
              >
                {opportunities.length
                  ? "Try changing the category or search terms."
                  : "Check back later for new openings."}
              </p>
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {filtered.map((opp) => (
                <OpportunityCard
                  key={opp._id || opp.id}
                  opportunity={opp}
                  isDarkMode={isDarkMode}
                  onApply={handleApply}
                />
              ))}
            </div>
          )}
        </section>

        <section className={`flex flex-col gap-3 border-y py-5 sm:flex-row sm:items-center sm:justify-between ${
          isDarkMode ? "border-slate-800" : "border-slate-200"
        }`}>
          <div>
            <h2 className={`text-base font-semibold ${isDarkMode ? "text-slate-100" : "text-slate-900"}`}>
              Hiring?
            </h2>
            <p className={`mt-1 text-sm ${isDarkMode ? "text-slate-400" : "text-slate-500"}`}>
              Share an internship, job, or research role with the IIIT community.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setShowPostModal(true)}
              className="ui-button ui-button-primary inline-flex h-10 items-center gap-2 px-4 text-sm"
            >
              <PlusCircle size={15} />
              Post opportunity
            </button>
            <a
              href="mailto:iiitiansnetwork@gmail.com?subject=Recruiter%20Inquiry"
              className="ui-button ui-button-ghost inline-flex h-10 items-center px-4 text-sm"
            >
              Contact
            </a>
          </div>
        </section>
      </div>

      {/* Modals */}
      <PostOpportunityModal
        open={showPostModal}
        onClose={() => setShowPostModal(false)}
        isDarkMode={isDarkMode}
      />
    </div>
  );
}
