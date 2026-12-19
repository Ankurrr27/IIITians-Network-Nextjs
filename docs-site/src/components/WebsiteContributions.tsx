"use client";

import React, { useEffect, useMemo, useState } from "react";

type GithubContributor = {
  author: { login: string; avatar_url: string; html_url: string } | null;
  total: number;
  weeks: Array<{ a: number; d: number; c: number }>;
};

type ContributorRow = GithubContributor & {
  additions: number;
  deletions: number;
  changedLines: number;
};

type TimeRange = "all" | "1y" | "6m" | "90d" | "30d";

const timeRangeLabels: Record<TimeRange, string> = {
  all: "All time",
  "1y": "Last year",
  "6m": "Last 6 months",
  "90d": "Last 90 days",
  "30d": "Last 30 days",
};

const number = (value: number) => new Intl.NumberFormat("en-IN").format(value);

export default function WebsiteContributions(): React.JSX.Element {
  const [contributors, setContributors] = useState<ContributorRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [timeRange, setTimeRange] = useState<TimeRange>("all");

  const loadContributors = async (selectedRange: TimeRange = timeRange) => {
    setLoading(true);
    setError("");
    try {
      const response = await fetch(`/api/github-contributions?range=${selectedRange}`);
      const payload = await response.json() as ContributorRow[] | { error?: string };
      if (!response.ok || !Array.isArray(payload)) throw new Error((payload as { error?: string }).error || "GitHub contribution data could not be loaded.");
      setContributors(payload);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Unable to load GitHub contribution data.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let cancelled = false;
    fetch(`/api/github-contributions?range=all`)
      .then(async (response) => {
        const payload = await response.json() as ContributorRow[] | { error?: string };
        if (!response.ok || !Array.isArray(payload)) {
          throw new Error((payload as { error?: string }).error || "GitHub contribution data could not be loaded.");
        }
        if (!cancelled) setContributors(payload);
      })
      .catch((requestError: unknown) => {
        if (!cancelled) {
          setError(requestError instanceof Error ? requestError.message : "Unable to load GitHub contribution data.");
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const totals = useMemo(
    () => contributors.reduce((sum, contributor) => ({
      commits: sum.commits + contributor.total,
      additions: sum.additions + contributor.additions,
      deletions: sum.deletions + contributor.deletions,
    }), { commits: 0, additions: 0, deletions: 0 }),
    [contributors]
  );
  const highestChangedLines = contributors[0]?.changedLines || 1;

  if (loading) return <div className="rounded-xl border border-indigo-100 bg-indigo-50 px-4 py-4 text-sm font-medium text-indigo-700">Loading GitHub contribution data…</div>;

  if (error) {
    return (
      <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-4 text-sm text-amber-800">
        <p className="mb-3">{error}</p>
        <button className="rounded-lg border border-amber-300 bg-white px-3 py-2 text-sm font-semibold hover:bg-amber-100" type="button" onClick={() => void loadContributors()}>Try again</button>
      </div>
    );
  }

  return (
    <>
      <div className="mb-4 flex justify-end border-b border-slate-200 pb-4 sm:mb-5 sm:pb-5">
        <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 sm:text-sm">
          <span>Time span</span>
          <select
            value={timeRange}
            onChange={(event) => {
              const nextRange = event.target.value as TimeRange;
              setTimeRange(nextRange);
              void loadContributors(nextRange);
            }}
            className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-medium text-slate-800 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 sm:px-3 sm:py-2"
          >
            {(Object.keys(timeRangeLabels) as TimeRange[]).map((range) => <option key={range} value={range}>{timeRangeLabels[range]}</option>)}
          </select>
        </label>
      </div>
      <div className="mb-5 grid grid-cols-3 gap-2 sm:mb-8 sm:gap-3">
        <div className="rounded-lg border border-slate-200 bg-white p-3 shadow-sm sm:rounded-xl sm:p-4"><strong className="text-lg text-slate-950 sm:text-2xl">{number(contributors.length)}</strong><br /><span className="text-[11px] text-slate-500 sm:text-sm">Contributors</span></div>
        <div className="rounded-lg border border-slate-200 bg-white p-3 shadow-sm sm:rounded-xl sm:p-4"><strong className="text-lg text-slate-950 sm:text-2xl">{number(totals.commits)}</strong><br /><span className="text-[11px] text-slate-500 sm:text-sm">Commits</span></div>
        <div className="rounded-lg border border-slate-200 bg-white p-3 shadow-sm sm:rounded-xl sm:p-4"><strong className="text-lg text-slate-950 sm:text-2xl">{number(totals.additions + totals.deletions)}</strong><br /><span className="text-[11px] text-slate-500 sm:text-sm">Lines changed</span></div>
      </div>

      <section className="mb-8 border-y border-slate-200 py-5" aria-labelledby="contribution-graph-title">
        <div className="mb-4 flex items-baseline justify-between gap-3">
          <h2 id="contribution-graph-title" className="m-0 text-lg font-bold text-slate-950">Contribution graph</h2>
          <span className="text-xs text-slate-500">Lines changed</span>
        </div>
        <div className="space-y-3">
          {contributors.map((contributor, index) => (
            <div key={contributor.author?.login} className="grid grid-cols-[1.25rem_minmax(7rem,10rem)_1fr_auto] items-center gap-2 text-sm sm:grid-cols-[1.5rem_10rem_1fr_auto] sm:gap-3">
              <span className="text-xs font-semibold text-slate-400">{index + 1}</span>
              <span className="truncate font-semibold text-slate-800">{contributor.author?.login}</span>
              <div className="h-2 overflow-hidden rounded-full bg-slate-100" role="presentation">
                <div className="h-full rounded-full bg-indigo-500" style={{ width: `${Math.max(3, (contributor.changedLines / highestChangedLines) * 100)}%` }} />
              </div>
              <span className="text-right text-xs font-bold text-slate-700">{number(contributor.changedLines)}</span>
            </div>
          ))}
        </div>
      </section>

      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
        <table className="hidden w-full border-collapse text-left text-sm sm:table">
          <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500"><tr><th className="border-b border-slate-200 px-4 py-3">Rank</th><th className="border-b border-slate-200 px-4 py-3">Contributor</th><th className="border-b border-slate-200 px-4 py-3">Commits</th><th className="border-b border-slate-200 px-4 py-3">Added</th><th className="border-b border-slate-200 px-4 py-3">Deleted</th><th className="border-b border-slate-200 px-4 py-3">Total changed</th></tr></thead>
          <tbody>
            {contributors.map((contributor, index) => (
              <tr key={contributor.author?.login}>
                <td className="border-b border-slate-100 px-4 py-3 font-bold text-slate-700">#{index + 1}</td>
                <td className="border-b border-slate-100 px-4 py-3">
                  <span className="inline-flex items-center gap-3">
                  <a href={contributor.author?.html_url} target="_blank" rel="noreferrer" style={{ display: "inline-block", width: 32, height: 32, flexShrink: 0 }}>
                    <img src={contributor.author?.avatar_url?.trim() || "/legacy-graduate-avatar.png"} alt="" style={{ display: "block", width: 32, height: 32, borderRadius: "50%", objectFit: "cover" }} />
                  </a>
                  <a href={contributor.author?.html_url} target="_blank" rel="noreferrer"><strong>{contributor.author?.login}</strong></a>
                  </span>
                </td>
                <td className="border-b border-slate-100 px-4 py-3 text-slate-700">{number(contributor.total)}</td>
                <td className="border-b border-slate-100 px-4 py-3 text-emerald-600">+{number(contributor.additions)}</td>
                <td className="border-b border-slate-100 px-4 py-3 text-rose-600">-{number(contributor.deletions)}</td>
                <td className="border-b border-slate-100 px-4 py-3 font-bold text-slate-950">{number(contributor.changedLines)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className="divide-y divide-slate-100 sm:hidden">
          {contributors.map((contributor, index) => (
            <article key={contributor.author?.login} className="p-4">
              <div className="flex items-center gap-3">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-indigo-50 text-xs font-bold text-indigo-600">#{index + 1}</span>
                <a href={contributor.author?.html_url} target="_blank" rel="noreferrer" className="flex min-w-0 items-center gap-3">
                  <img src={contributor.author?.avatar_url?.trim() || "/legacy-graduate-avatar.png"} alt="" className="h-10 w-10 shrink-0 rounded-full object-cover" />
                  <strong className="truncate text-sm text-slate-950">{contributor.author?.login}</strong>
                </a>
              </div>
              <div className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 border-t border-slate-100 pt-3 text-xs">
                <span className="text-slate-500">Commits <strong className="ml-1 text-slate-800">{number(contributor.total)}</strong></span>
                <span className="text-slate-500">Changed <strong className="ml-1 text-slate-950">{number(contributor.changedLines)}</strong></span>
                <span className="text-emerald-600">Added +{number(contributor.additions)}</span>
                <span className="text-rose-600">Deleted -{number(contributor.deletions)}</span>
              </div>
            </article>
          ))}
        </div>
      </div>
    </>
  );
}
