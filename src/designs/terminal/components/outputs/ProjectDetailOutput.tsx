"use client";

import React from "react";
import Link from "next/link";
import { usePortfolioData } from "@/lib/portfolio-data";
import PublicationLink from "../PublicationLink";

interface ProjectDetailOutputProps {
  slug?: string;
}

const METRIC_RE =
  /(₹\s?[\d,]+\s?Cr\+?|\d[\d,]*\.?\d*%|\d{1,3}(?:,\d{3})+\+?|\d{1,3}K\+?|\d+\+)/g;

function highlightMetrics(text: string): React.ReactNode[] {
  const parts: React.ReactNode[] = [];
  let last = 0;
  METRIC_RE.lastIndex = 0;
  let m: RegExpExecArray | null;
  while ((m = METRIC_RE.exec(text)) !== null) {
    if (m.index > last) parts.push(text.slice(last, m.index));
    parts.push(
      <span key={m.index} className="font-semibold text-[var(--t-accent)]">
        {m[0]}
      </span>
    );
    last = m.index + m[0].length;
  }
  if (last < text.length) parts.push(text.slice(last));
  return parts;
}

export default function ProjectDetailOutput({ slug }: ProjectDetailOutputProps) {
  const { projects } = usePortfolioData();
  const project = slug ? projects.find((item) => item.slug === slug) : undefined;

  if (!project) {
    return (
      <p className="terminal-code font-mono text-base text-[var(--t-error)]">
        Project unavailable. <Link className="underline" href="/projects/">Browse projects</Link>.
      </p>
    );
  }

  const overview = project.lead || project.description;
  const apkBaseUrl = process.env.NEXT_PUBLIC_PORTFOLIO_APK_BASE_URL;
  const facts = [
    { label: "Problem", value: project.problem },
    { label: "Approach", value: project.approach },
    { label: "Outcome", value: project.outcome },
  ].filter(({ value }) => value);
  const images = project.content?.filter((block) => block.type === "image") ?? [];

  return (
    <article className="max-w-5xl space-y-5 text-base" aria-label={project.name}>
      <div>
        <Link href="/projects/" className="terminal-code mb-3 inline-block text-sm text-[var(--t-accent-2)] underline underline-offset-4">
          All projects
        </Link>
        <h1 className="text-xl font-semibold text-[var(--t-accent)]">{project.name}</h1>
        <span className="terminal-code text-[var(--t-muted-3)] text-sm ml-2">{project.period}</span>
      </div>
      {project.summary && (
        <p className="text-[var(--t-muted-1)] leading-relaxed">{highlightMetrics(project.summary)}</p>
      )}
      <p className={project.summary ? "text-[var(--t-text-2)] leading-relaxed" : "text-[var(--t-muted-1)] leading-relaxed"}>
        {highlightMetrics(overview)}
      </p>
      {project.androidApk && apkBaseUrl && (
        <a
          className="terminal-code inline-flex rounded-md border border-[var(--t-accent)] px-3 py-2 text-sm text-[var(--t-accent)] hover:bg-[var(--t-accent-dim)]"
          href={`${apkBaseUrl}/${project.androidApk.file}`}
          download
        >
          Download Android APK · v{project.androidApk.version}
        </a>
      )}
      {!!project.flow?.length && (
        <figure className="space-y-2 rounded-md border border-[var(--t-border)] bg-[var(--t-surface)] p-4">
          <figcaption className="terminal-code text-sm text-[var(--t-muted-1)]">
            How it works
          </figcaption>
          <ol className="flex flex-wrap items-center gap-x-3 gap-y-2">
            {project.flow.map((step, index) => (
              <li key={step} className="flex items-center gap-3">
                {index > 0 && <span aria-hidden="true" className="text-[var(--t-accent)]">→</span>}
                <span className="terminal-code rounded-md border border-[var(--t-border)] px-3 py-2 text-sm text-[var(--t-text)]">
                  {step}
                </span>
              </li>
            ))}
          </ol>
        </figure>
      )}
      {facts.length > 0 && (
        <dl className="grid gap-4 rounded-md border border-[var(--t-border)] bg-[var(--t-surface)] p-4 sm:grid-cols-3">
          {facts.map(({ label, value }) => (
            <div key={label}>
              <dt className="terminal-code text-sm text-[var(--t-accent-2)]">{label}</dt>
              <dd className="mt-1 text-[var(--t-text-2)]">{value}</dd>
            </div>
          ))}
        </dl>
      )}
      {!!project.expanded?.length && (
        <section className="space-y-3">
          <h2 className="terminal-code font-semibold text-[var(--t-accent-2)]">Project walkthrough</h2>
          {project.expanded.map((paragraph, paragraphIndex) => (
            <p key={paragraphIndex} className="leading-relaxed text-[var(--t-text-2)]">
              {highlightMetrics(paragraph)}
            </p>
          ))}
        </section>
      )}
      {images.length > 0 && (
        <div className="grid gap-4 sm:grid-cols-2">
          {images.map(({ src, alt }, imageIndex) => (
            <figure key={imageIndex} className="overflow-hidden rounded-md border border-[var(--t-border)]">
              {/* Notion images can be local or remote and have no fixed aspect ratio. */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={src} alt={alt ?? ""} loading="lazy" className="mx-auto max-h-[34rem] w-full object-contain" />
              {alt && <figcaption className="p-3 text-sm text-[var(--t-muted-1)]">{alt}</figcaption>}
            </figure>
          ))}
        </div>
      )}
      {project.publication && (
        <div className="mt-1">
          <PublicationLink label={project.publication} url={project.publicationUrl} />
        </div>
      )}
      {project.repoUrl && (
        <PublicationLink label="GitHub repository" url={project.repoUrl} />
      )}
      <div className="chips mt-1">
        {project.tech.map((t) => (
          <span key={t} className="chip">
            {t}
          </span>
        ))}
      </div>
    </article>
  );
}
