"use client";

import { useRef, useEffect } from "react";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { getProjectRoute } from "@/lib/routes";
import ProjectMark from "../ProjectMark";
import HeroHeader from "./home/HeroHeader";
import RightPanel from "./home/RightPanel";
import { usePortfolioData } from "@/lib/portfolio-data";
import { useTerminalNav } from "../../lib/nav-context";
import { useListKeyNav } from "../../lib/use-list-key-nav";

const picks = [
  {
    slug: "quill",
    note: "An offline reader with an EPUB layout engine I wrote in Dart.",
  },
  {
    slug: "orbit",
    note: "A ledger for tracking spending and splitting bills on Android.",
  },
  {
    slug: "doorbell",
    note: "A gateway that lets me choose which apps an AI agent can query.",
  },
];

export default function HomeOutput() {
  const { projects } = usePortfolioData();
  const featured = picks.flatMap(({ slug, note }) => {
    const project = projects.find((item) => item.slug === slug);
    return project ? [{ project, note }] : [];
  });
  const nav = useTerminalNav();
  const items = useRef<(HTMLAnchorElement | null)[]>([]);
  const movedByKey = useRef(false);
  useEffect(() => {
    function track(e: KeyboardEvent) {
      movedByKey.current = e.key === "ArrowDown" || e.key === "ArrowUp";
    }
    window.addEventListener("keydown", track, true);
    return () => window.removeEventListener("keydown", track, true);
  }, []);
  const [selected, setSelected] = useListKeyNav(featured.length, (index) => {
    items.current[index]?.click();
  });
  useEffect(() => {
    if (movedByKey.current)
      items.current[selected]?.scrollIntoView({ block: "nearest" });
    movedByKey.current = false;
  }, [selected]);

  return (
    <div className="home-grid">
      <div className="intro-block">
        <HeroHeader />
        <div className="home-bio space-y-3">
          <p>
            I build backend systems for B2B commerce and develop offline-first
            Android applications. My work in applied AI includes a multilingual
            customer assistant and AI agents that help engineers write, test and
            review code.
          </p>
          <p>
            I hold a dual degree in Computer Science and Economics from BITS
            Pilani and have published research on energy-efficient computing and
            biometric authentication.
          </p>
        </div>
        <nav className="profile-links" aria-label="Professional background">
          <Link
            href="/experience/"
            prefetch={false}
            onNavigate={(event) => {
              event.preventDefault();
              nav("experience");
            }}
          >
            Experience
          </Link>
          <Link href="/education/">Education</Link>
          <Link href="/publications/">Publications</Link>
        </nav>
      </div>
      <section className="featured-work" aria-label="Selected projects">
        <div className="shell-label">
          <span>$</span> ls projects/
          <Link
            href={getProjectRoute()}
            prefetch={false}
            onNavigate={(event) => {
              event.preventDefault();
              nav("projects");
            }}
          >
            All {projects.length} projects →
          </Link>
        </div>
        {featured.map(({ project, note }, i) => (
          <Link
            key={project.slug}
            className="work-link"
            href={getProjectRoute(project.slug)}
            prefetch={false}
            onNavigate={(event) => {
              event.preventDefault();
              nav("projects " + project.slug);
            }}
            data-active={selected === i}
            ref={(el) => {
              items.current[i] = el;
            }}
            onFocus={() => setSelected(i)}
            onMouseEnter={() => setSelected(i)}
          >
            <ProjectMark project={project} />
            <div>
              <h2>{project.name.split(" — ")[0]}</h2>
              <p>{note}</p>
            </div>
            <ArrowUpRight size={17} aria-hidden />
          </Link>
        ))}
      </section>
      <RightPanel />
    </div>
  );
}
