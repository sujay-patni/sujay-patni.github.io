"use client";

import { Fragment, useMemo } from "react";
import { usePortfolioData } from "@/lib/portfolio-data";
import { getProjectRoute } from "@/lib/routes";
import { Go, shortCompany, shortName } from "./parts";

const plain = (word: string) => word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/**
 * Text with the words that the data knows about picked out, the way an editor colors code: skills, tools and
 * employers are brighter, and an app's name links to its page. `self` is the app whose page this is.
 */
export default function Lit({ children: text, self }: { children: string; self?: string }) {
  const { skills, projects, experience } = usePortfolioData();
  const { words, apps } = useMemo(() => {
    const apps = new Map(projects.filter((p) => p.category === "product").map((p) => [shortName(p), p]));
    const known = [
      ...apps.keys(),
      ...skills.flatMap((group) => group.items),
      ...projects.flatMap((p) => p.tech),
      ...experience.map((job) => shortCompany(job.company)),
    ].filter((word) => word.length > 2);
    // Longer names first, so that "Claude Code" wins over "Claude".
    const list = [...new Set(known)].sort((a, b) => b.length - a.length).map(plain).join("|");
    return { apps, words: list ? new RegExp(`(?<![\\w-])(${list})(?![\\w-])`) : null };
  }, [skills, projects, experience]);
  if (!words) return text;
  return text.split(words).map((part, i) => {
    // Every second part is a match.
    if (i % 2 === 0) return <Fragment key={i}>{part}</Fragment>;
    const app = apps.get(part);
    if (!app || app.slug === self) return <span key={i} className="lit">{part}</span>;
    return (
      <Go key={i} className="lit app" href={getProjectRoute(app.slug)}>
        {/* eslint-disable-next-line @next/next/no-img-element -- a small icon */}
        {app.logo && <img src={app.logo} alt="" width={18} height={18} />}{part}
      </Go>
    );
  });
}
