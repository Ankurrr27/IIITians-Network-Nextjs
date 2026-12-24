"use client";

import { useEffect, useState, type ComponentType, type ReactNode } from "react";
import {
  Building2,
  Calendar,
  Camera,
  Globe,
  GraduationCap,
  Instagram,
  Linkedin,
  Mail,
  ShieldCheck,
  Twitter,
  Users2,
} from "lucide-react";
import styles from "./Footer.module.css";
import WebsiteContributorsTicker from "./home/WebsiteContributorsTicker";

export type FooterLinkProps = {
  href: string;
  className?: string;
  children: ReactNode;
};

export type FooterLinkRenderer = (props: FooterLinkProps) => ReactNode;

type FooterStats = {
  views: number;
  members: number;
  legacy: number;
  colleges: number;
  clubs: number;
  events: number;
  photos: number;
};

type StatIcon = ComponentType<{ size?: number; className?: string }>;

const BASE_VIEW_COUNT = 27385;
const DEFAULT_STATS: FooterStats = {
  views: BASE_VIEW_COUNT,
  members: 0,
  legacy: 0,
  colleges: 0,
  clubs: 31,
  events: 0,
  photos: 0,
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function countFrom(value: unknown, key: string): number | null {
  if (!isRecord(value)) return null;
  const count = value[key];
  return typeof count === "number" && Number.isFinite(count) ? count : null;
}

function getLegacyCount(value: unknown): number {
  if (Array.isArray(value)) return value.length;
  if (!isRecord(value)) return 0;
  if (isRecord(value.pagination) && typeof value.pagination.total === "number") {
    return value.pagination.total;
  }
  return Array.isArray(value.alumni) ? value.alumni.length : 0;
}

function getEventCount(value: unknown): number {
  if (Array.isArray(value)) return value.length;
  return isRecord(value) && Array.isArray(value.events) ? value.events.length : 0;
}

function getPhotoCount(value: unknown): number {
  if (!Array.isArray(value)) return 0;
  return value.reduce((total, college) => {
    if (!isRecord(college) || !Array.isArray(college.gallery)) return total;
    return total + college.gallery.length;
  }, 0);
}

async function fetchApi(
  apiBaseUrl: string,
  path: string,
  init?: RequestInit
): Promise<unknown> {
  const baseUrl = apiBaseUrl.endsWith("/") ? apiBaseUrl.slice(0, -1) : apiBaseUrl;
  const response = await fetch(`${baseUrl}${path}`, { cache: "no-store", ...init });
  if (!response.ok) throw new Error(`${path} returned HTTP ${response.status}`);
  return response.json();
}

const defaultLinkRenderer: FooterLinkRenderer = ({ href, className, children }) => (
  <a href={href} className={className}>
    {children}
  </a>
);

function DiscordIcon() {
  return (
    <svg width="17" height="17" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M19.27 4.73a16.14 16.14 0 0 0-3.8-1.2 11.23 11.23 0 0 0-.46.95 14.83 14.83 0 0 0-6 0 11.72 11.72 0 0 0-.47-.95 16.12 16.12 0 0 0-3.8 1.2 16.32 16.32 0 0 0-3.3 11.2 16.48 16.48 0 0 0 5 2.5 12.27 12.27 0 0 0 1.07-1.74 11.16 11.16 0 0 1-2.48-1.2c.2-.15.42-.3.61-.46a11.75 11.75 0 0 0 12.3 0c.19.16.4.3.61.46a11.17 11.17 0 0 1-2.48 1.2 12.06 12.06 0 0 0 1.07 1.74 16.43 16.43 0 0 0 5-2.5 16.29 16.29 0 0 0-3.26-11.2zm-10.1 8.87c-.96 0-1.74-.87-1.74-1.95s.76-1.95 1.74-1.95c.98 0 1.76.87 1.76 1.95s-.78 1.95-1.76 1.95zm5.66 0c-.96 0-1.74-.87-1.74-1.95s.76-1.95 1.74-1.95c.98 0 1.76.87 1.76 1.95s-.78 1.95-1.76 1.95z" />
    </svg>
  );
}

function RedditIcon() {
  return (
    <svg width="17" height="17" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M24 11.5c0-1.65-1.35-3-3-3-.96 0-1.86.48-2.42 1.24-1.64-1-3.85-1.64-6.23-1.72l1.32-4.18 4.29 1c0 1.1.9 2 2 2 1.1 0 2-.9 2-2s-.9-2-2-2c-.76 0-1.43.43-1.77 1.07l-4.75-1.1c-.26-.06-.52.09-.6.35L10.3 8c-2.42.04-4.66.67-6.32 1.7-.56-.73-1.45-1.2-2.48-1.2-1.65 0-3 1.35-3 3 0 1.14.64 2.13 1.58 2.63-.05.29-.08.59-.08.9 0 3.86 4.7 7 10.5 7s10.5-3.14 10.5-7c0-.31-.03-.61-.08-.9.94-.5 1.58-1.49 1.58-2.63zm-16.5 2c0-1.1.9-2 2-2s2 .9 2 2-.9 2-2 2-2-.9-2-2zm9 4c-1.75 1.5-4.25 1.5-6 0-.18-.15-.2-.42-.05-.6.15-.18.42-.2.6-.05 1.42 1.2 3.88 1.2 5.3 0 .18-.15.45-.13.6.05.15.18.13.45-.05.6zm-.5-2c-1.1 0-2-.9-2-2s.9-2 2-2 2 .9 2 2-.9 2-2 2z" />
    </svg>
  );
}

function SocialLink({
  href,
  color,
  label,
  children,
}: {
  href: string;
  color: string;
  label: string;
  children: ReactNode;
}) {
  return (
    <a
      href={href}
      target={href.startsWith("mailto:") ? undefined : "_blank"}
      rel="noreferrer"
      title={label}
      aria-label={label}
      style={{ color }}
      className={styles.socialLink}
    >
      {children}
    </a>
  );
}

function StatChip({ icon: Icon, value, label }: { icon: StatIcon; value: number; label: string }) {
  return (
    <div className={styles.statChip}>
      <Icon size={14} className={styles.statIcon} />
      <span className={styles.statValue}>{value.toLocaleString()}</span>
      <span className={styles.statLabel}>{label}</span>
    </div>
  );
}

export default function Footer({
  apiBaseUrl = "/api",
  linkRenderer = defaultLinkRenderer,
}: {
  apiBaseUrl?: string;
  linkRenderer?: FooterLinkRenderer;
} = {}) {
  const [stats, setStats] = useState(DEFAULT_STATS);
  const [githubContributors, setGithubContributors] = useState<number | null>(null);

  useEffect(() => {
    let active = true;
    const loadStats = async () => {
      const results = await Promise.allSettled([
        fetchApi(apiBaseUrl, "/team"),
        fetchApi(apiBaseUrl, "/colleges"),
        fetchApi(apiBaseUrl, "/discuss-accounts/public"),
        fetchApi(apiBaseUrl, "/site-stats"),
        fetchApi(apiBaseUrl, "/alumni"),
        fetchApi(apiBaseUrl, "/events?limit=1000"),
      ]);
      const failures = results.filter((result) => result.status === "rejected");
      if (failures.length) console.error("Some network footer statistics could not be loaded.", failures);
      if (!active) return;

      const [team, colleges, clubs, siteStats, legacy, events] = results;
      setStats((previous) => {
        const teamData = team.status === "fulfilled" ? team.value : null;
        const collegeData = colleges.status === "fulfilled" ? colleges.value : null;
        const clubData = clubs.status === "fulfilled" ? clubs.value : null;
        const siteStatsData = siteStats.status === "fulfilled" ? siteStats.value : null;
        return {
          views: countFrom(siteStatsData, "totalViews") ?? previous.views,
          members: Array.isArray(teamData) ? teamData.length : previous.members,
          colleges: Array.isArray(collegeData) ? collegeData.length : previous.colleges,
          clubs: Array.isArray(clubData) ? clubData.length : previous.clubs,
          legacy: legacy.status === "fulfilled" ? getLegacyCount(legacy.value) : previous.legacy,
          events: events.status === "fulfilled" ? getEventCount(events.value) : previous.events,
          photos: colleges.status === "fulfilled" ? getPhotoCount(colleges.value) : previous.photos,
        };
      });
    };

    void loadStats().catch((error: unknown) => {
      console.error("Failed to load network footer statistics.", error);
    });

    void fetchApi(apiBaseUrl, "/site-stats/increment", { method: "POST" })
      .then((value) => {
        const views = countFrom(value, "totalViews");
        if (active && views !== null && views > 0) {
          setStats((previous) => ({ ...previous, views }));
        }
      })
      .catch((error: unknown) => {
        console.error("Failed to increment the network page-view count.", error);
      });

    return () => {
      active = false;
    };
  }, [apiBaseUrl]);

  useEffect(() => {
    fetch("/api/github-contributions?range=all")
      .then((response) => response.ok ? response.json() : [])
      .then((data) => {
        if (Array.isArray(data)) setGithubContributors(data.length);
      })
      .catch(() => undefined);
  }, []);

  return (
    <footer className={styles.footer}>
      <div className={styles.shell}>
        <div className={styles.reachCard}>
          <div className={styles.reachCopy}>
            <p className={styles.eyebrow}>Network Reach</p>
            <p className={styles.viewCount}>
              <span>{stats.views.toLocaleString()}</span>{" "}
              <span className={styles.viewLabel}>total views</span>
            </p>
          </div>
          <div className={styles.statList}>
            <StatChip icon={Users2} value={stats.members} label="Team" />
            <StatChip icon={GraduationCap} value={stats.legacy} label="Legacy" />
            <StatChip icon={Building2} value={stats.colleges} label="IIITs" />
            <StatChip icon={ShieldCheck} value={stats.clubs} label="Clubs" />
            <StatChip icon={Calendar} value={stats.events} label="Events" />
            <StatChip icon={Camera} value={stats.photos} label="Photos" />
          </div>
        </div>

        <div className={styles.linksGrid}>
          <div className={styles.about}>
            <p className={styles.brand}>IIITians Network</p>
            <p className={styles.description}>
              A student-led community connecting IIIT students, alumni, and aspirants across India through data,
              collaboration, and shared opportunities.
            </p>
            <div className={styles.socials}>
              <SocialLink href="https://linkedin.com/company/iiitians-network" color="#0077b5" label="LinkedIn">
                <Linkedin size={17} />
              </SocialLink>
              <SocialLink href="https://instagram.com/iiitiansnetwork" color="#e1306c" label="Instagram">
                <Instagram size={17} />
              </SocialLink>
              <SocialLink href="https://discord.gg/88AnpuNc6E" color="#5865f2" label="Discord">
                <DiscordIcon />
              </SocialLink>
              <SocialLink href="https://x.com/iiitiansnetwork" color="#ffffff" label="X / Twitter">
                <Twitter size={17} />
              </SocialLink>
              <SocialLink href="https://reddit.com/r/iiitiansnetwork" color="#ff4500" label="Reddit">
                <RedditIcon />
              </SocialLink>
              <SocialLink href="mailto:iiitiansnetwork@gmail.com" color="#6366f1" label="Email">
                <Mail size={17} />
              </SocialLink>
              <SocialLink href="https://www.iiitiansnetwork.in" color="#10b981" label="Website">
                <Globe size={17} />
              </SocialLink>
            </div>
          </div>

          <FooterColumn
            title="Ecosystem"
            links={[
              ["IIIT Directory", "/colleges"],
              ["Events Desk", "/events"],
              ["Student Discuss", "/discuss"],
              ["Opportunities", "/opportunities"],
            ]}
            linkRenderer={linkRenderer}
          />
          <FooterColumn
            title="Community"
            links={[
              ["Merchandise Store", "/merchandise"],
              ["Our Team", "/team"],
              ["Network Legacy", "/legacy"],
              ["Contact Us", "/contact"],
            ]}
            linkRenderer={linkRenderer}
          />
          <FooterColumn
            title="Resources"
            links={[
              ["Gallery", "/gallery"],
              ["Docs", "/docs/"],
              ["Website Contributions", "/website-contribution"],
              ["Sitemap", "/sitemap"],
            ]}
            linkRenderer={linkRenderer}
          />
          <FooterColumn
            title="Legal"
            links={[
              ["Privacy Policy", "/"],
              ["Terms of Use", "/"],
              ["Community Guidelines", "/"],
              ["Contact Us", "/contact"],
              ["Admin Portal", "/admin"],
            ]}
            linkRenderer={linkRenderer}
          />
        </div>

        <div className={styles.bottom}>
          <div className={styles.creators}>
            <span>Created by</span>
            <a href="https://ankurdev.vercel.app" target="_blank" rel="noreferrer">Ankur</a>
            <span className={styles.separator}>·</span>
            <a href="https://www.linkedin.com/in/varun-raj-85592b324" target="_blank" rel="noreferrer">Varun</a>
            <span className={styles.separator}>·</span>
            <a href="https://www.linkedin.com/in/yash-kapoor-a17026251" target="_blank" rel="noreferrer">Yash</a>
            <span className={styles.separator}>·</span>
            <a href="https://linkedin.com/in/srishti-singh19/" target="_blank" rel="noreferrer">Srishti</a>
            <span className={styles.separator}>·</span>
            <a href="https://linkedin.com/in/utkarsh-pratap-460502251/" target="_blank" rel="noreferrer">Utkarsh</a>
            <span className={styles.separator}>·</span>
            <span>+ {githubContributors ?? 6} GitHub contributors</span>
          </div>
          <div className={styles.copyright}>
            <span>© {new Date().getFullYear()} IIITIANS NETWORK</span>
            <span className={styles.copyrightDivider}>|</span>
            <span>BUILT BY IIITIANS, FOR IIITIANS</span>
          </div>
        </div>
      </div>
      <WebsiteContributorsTicker />
    </footer>
  );
}

function FooterColumn({
  title,
  links,
  linkRenderer,
}: {
  title: string;
  links: [string, string][];
  linkRenderer: FooterLinkRenderer;
}) {
  return (
    <div className={styles.column}>
      <p>{title}</p>
      <ul>
        {links.map(([label, href]) => (
          <li key={`${label}-${href}`}>
            {linkRenderer({ href, children: label })}
          </li>
        ))}
      </ul>
    </div>
  );
}
