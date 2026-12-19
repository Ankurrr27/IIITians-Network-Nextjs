import { NextResponse } from "next/server";

const repository = "Ankurrr27/IIITians-Network-Nextjs";
const githubBase = `https://api.github.com/repos/${repository}`;

type GithubAuthor = { login: string; avatar_url: string; html_url: string };
type GithubCommit = {
  sha: string;
  author: GithubAuthor | null;
  commit: { author: { name: string; email?: string } };
  stats?: { additions?: number; deletions?: number };
};

const githubHeaders = () => ({
  Accept: "application/vnd.github+json",
  "User-Agent": "IIITians-Network-Website",
  ...(process.env.GITHUB_TOKEN ? { Authorization: `Bearer ${process.env.GITHUB_TOKEN}` } : {}),
});

async function commitRows(since: string) {
  const params = new URLSearchParams({ per_page: "100" });
  if (since) params.set("since", since);
  const response = await fetch(`${githubBase}/commits?${params}`, { headers: githubHeaders(), next: { revalidate: 300 } });
  if (!response.ok) {
    if (response.status === 403) throw new Error("GitHub rate limit reached. Add a GITHUB_TOKEN to .env.local and restart the server.");
    throw new Error(`GitHub returned ${response.status}.`);
  }
  const commits = (await response.json()) as GithubCommit[];
  const details = await Promise.all(commits.map(async (commit) => {
    // Ignore commits whose author email/name is not linked to a GitHub account.
    // Those entries cannot be reliably attributed to a contributor profile.
    const login = commit.author?.login;
    if (!login) return null;
    const detailResponse = await fetch(`${githubBase}/commits/${encodeURIComponent(commit.sha)}`, { headers: githubHeaders(), next: { revalidate: 300 } });
    const detail = detailResponse.ok ? (await detailResponse.json()) as GithubCommit : commit;
    return {
      login,
      author: commit.author as GithubAuthor,
      email: detail.commit?.author?.email || commit.commit.author.email || "",
      additions: detail.stats?.additions || 0,
      deletions: detail.stats?.deletions || 0,
    };
  }));
  const grouped = new Map<string, { author: GithubAuthor; email: string; total: number; additions: number; deletions: number; changedLines: number }>();
  details.filter(Boolean).forEach((item) => {
    if (!item) return;
    const existing = grouped.get(item.login);
    if (existing) {
      existing.total += 1;
      if (!existing.email && item.email) existing.email = item.email;
      existing.additions += item.additions;
      existing.deletions += item.deletions;
      existing.changedLines = existing.additions + existing.deletions;
    } else grouped.set(item.login, { author: item.author, email: item.email, total: 1, additions: item.additions, deletions: item.deletions, changedLines: item.additions + item.deletions });
  });
  return [...grouped.values()].sort((a, b) => b.changedLines - a.changedLines);
}

export async function GET(request: Request) {
  try {
    const range = new URL(request.url).searchParams.get("range") || "all";
    const days = range === "1y" ? 365 : range === "6m" ? 182 : range === "90d" ? 90 : range === "30d" ? 30 : 0;
    if (days) {
      const since = new Date();
      since.setDate(since.getDate() - days);
      return NextResponse.json(await commitRows(since.toISOString()), { headers: { "Cache-Control": "s-maxage=300, stale-while-revalidate=600" } });
    }

    const response = await fetch(`${githubBase}/stats/contributors`, { headers: githubHeaders(), next: { revalidate: 300 } });
    if (response.status === 202) return NextResponse.json(await commitRows(""));
    if (!response.ok) {
      if (response.status === 403) throw new Error("GitHub rate limit reached. Add a GITHUB_TOKEN to .env.local and restart the server.");
      throw new Error(`GitHub returned ${response.status}.`);
    }
    const rows = await response.json();
    return NextResponse.json(rows.map((row: { author: GithubAuthor | null; total: number; weeks: Array<{ a: number; d: number }> }) => {
      const additions = row.weeks.reduce((sum, week) => sum + week.a, 0);
      const deletions = row.weeks.reduce((sum, week) => sum + week.d, 0);
      return { ...row, additions, deletions, changedLines: additions + deletions };
    }).filter((row: { author: GithubAuthor | null }) => row.author?.login).sort((a: { changedLines: number }, b: { changedLines: number }) => b.changedLines - a.changedLines));
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "GitHub contribution data could not be loaded." }, { status: 502 });
  }
}
