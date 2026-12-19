"use client";

import { useEffect, useState } from "react";
import { ArrowUpRight, GitCommitHorizontal } from "lucide-react";
import styles from "../Footer.module.css";

type Contributor = {
  author?: { login?: string; avatar_url?: string; html_url?: string } | null;
  email?: string;
  changedLines: number;
};

export default function WebsiteContributorsTicker() {
  const [contributors, setContributors] = useState<Contributor[]>([]);

  useEffect(() => {
    fetch("/api/github-contributions?range=all")
      .then((response) => response.ok ? response.json() : [])
      .then((rows) => setContributors(Array.isArray(rows) ? rows.filter((row) => row?.author?.login) : []))
      .catch(() => setContributors([]));
  }, []);

  if (!contributors.length) return null;
  const queue = [...contributors, ...contributors];

  return (
    <div className={styles.contributorsBand} aria-label="Website contributors">
      <div className={styles.contributorsInner}>
        <div className={styles.contributorsHeader}>
          <div>
            <h3 className={styles.contributorsTitle}>GitHub contributors</h3>
          </div>
          <a href="/website-contribution" className={styles.contributorsViewAll}>View all <ArrowUpRight size={16} /></a>
        </div>
        <div className={styles.contributorsViewport}>
          <div className={styles.contributorsTrack}>
          {queue.map((contributor, index) => {
            const author = contributor.author;
            const login = author?.login || "GitHub contributor";
            return (
              <a key={`${login}-${index}`} href={author?.html_url || `https://github.com/${login}`} target="_blank" rel="noreferrer" className={styles.contributorCard}>
                <img src={author?.avatar_url?.trim() || "/legacy-graduate-avatar.png"} alt="" className={styles.contributorAvatar} />
                <span className={styles.contributorInfo}>
                  <strong className={styles.contributorName}>{login}</strong>
                  <span className={styles.contributorMeta}>{contributor.email || "GitHub contributor"}</span>
                  <span className={styles.contributorLines}><GitCommitHorizontal size={12} /> {contributor.changedLines.toLocaleString("en-IN")} lines changed</span>
                </span>
              </a>
            );
          })}
          </div>
        </div>
      </div>
    </div>
  );
}
