"use client";

import Link from "next/link";
import { ArrowUpRight, FileText } from "lucide-react";
import { usePortfolioData } from "@/lib/portfolio-data";
import { getPublicationUrl } from "@/lib/publication-links";
import { getProjectRoute } from "@/lib/routes";
import type { ProjectCategory, ProjectItem, PublicationItem } from "@/types/portfolio";
import ProjectMark from "../ProjectMark";

const sections: { category: ProjectCategory; title: string }[] = [
  { category: "product", title: "Apps & systems" },
  { category: "tool", title: "Developer tools" },
];

const TILE_CLASS = "group flex h-full min-w-0 items-start gap-3 rounded-xl border border-[var(--t-border)] bg-[var(--t-surface)] p-4 transition-colors hover:border-[var(--t-accent)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--t-accent)] sm:p-5";

function ProjectTile({ project }: { project: ProjectItem }) {
  return (
    <li>
      <Link
        href={getProjectRoute(project.slug)}
        className={TILE_CLASS}
      >
        <ProjectMark project={project} />
        <div className="min-w-0 flex-1">
          <h3 className="font-semibold leading-snug text-[var(--t-text)]">
            {project.name}
          </h3>
          <p className="mt-1.5 text-sm leading-relaxed text-[var(--t-text-2)]">
            {project.cardSummary || project.summary || project.description}
          </p>
        </div>
        <ArrowUpRight
          size={17}
          aria-hidden="true"
          className="mt-0.5 shrink-0 text-[var(--t-muted-1)] group-hover:text-[var(--t-accent-2)]"
        />
      </Link>
    </li>
  );
}

function PaperTile({ paper }: { paper: PublicationItem }) {
  const url = getPublicationUrl(paper);
  const content = (
    <>
      <span className="grid size-11 shrink-0 place-items-center rounded-xl border border-[var(--t-border)] text-[var(--t-accent-2)]" aria-hidden="true">
        <FileText size={20} />
      </span>
      <div className="min-w-0 flex-1">
        <h3 className="font-semibold leading-snug text-[var(--t-text)]">{paper.title}</h3>
        <p className="mt-1.5 text-sm leading-relaxed text-[var(--t-text-2)]">{paper.venue} · {paper.date}</p>
      </div>
      <ArrowUpRight size={17} aria-hidden="true" className="mt-0.5 shrink-0 text-[var(--t-muted-1)] group-hover:text-[var(--t-accent-2)]" />
    </>
  );

  return (
    <li>
      {url ? (
        <a href={url} className={TILE_CLASS}>{content}</a>
      ) : (
        <Link href="/publications/" className={TILE_CLASS}>{content}</Link>
      )}
    </li>
  );
}

export default function ProjectsOutput() {
  const { projects, publications } = usePortfolioData();
  const ordered = [...projects].sort(
    (a, b) => (a.rank ?? Number.MAX_SAFE_INTEGER) - (b.rank ?? Number.MAX_SAFE_INTEGER),
  );

  const research = ordered.filter((project) => project.category === "research");

  return (
    <section className="w-full max-w-6xl space-y-7 pb-5" aria-labelledby="portfolio-projects">
      <h1 id="portfolio-projects" className="text-3xl font-semibold tracking-tight text-[var(--t-text)] sm:text-4xl">
        Projects
      </h1>
      {sections.map(({ category, title }) => {
        const items = ordered.filter((project) => (project.category ?? "product") === category);
        if (!items.length) return null;
        return (
          <section key={category} aria-labelledby={`project-category-${category}`}>
            <h2
              id={`project-category-${category}`}
              className="terminal-code mb-3 text-sm font-medium text-[var(--t-muted-1)]"
            >
              {title}
            </h2>
            <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {items.map((project) => <ProjectTile key={project.slug ?? project.name} project={project} />)}
            </ul>
          </section>
        );
      })}
      {(research.length > 0 || publications.length > 0) && (
        <section aria-labelledby="project-category-research">
          <h2 id="project-category-research" className="terminal-code mb-3 text-sm font-medium text-[var(--t-muted-1)]">
            Research
          </h2>
          <ul className="grid gap-3 sm:grid-cols-2">
            {research.map((project) => <ProjectTile key={project.slug ?? project.name} project={project} />)}
            {publications.map((paper) => <PaperTile key={paper.title} paper={paper} />)}
          </ul>
        </section>
      )}
    </section>
  );
}
