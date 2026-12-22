"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { ArrowLeft, ArrowRight, ArrowUpRight, Download } from "lucide-react";
import { usePortfolioData } from "@/lib/portfolio-data";
import type { ContentBlock } from "@/types/portfolio";
import ProjectMark from "../ProjectMark";
import PublicationLink from "../PublicationLink";

type ProjectImage = Extract<ContentBlock, { type: "image" }>;

// Project screenshots get smaller copies at build time (scripts/resize-screenshots.mjs).
function resized(src: string, size: "thumb" | "view") {
  return src.replace(/^\/images\/projects\/([^/]+)\.(?:png|webp)$/, `/images/projects/resized/$1.${size}.webp`);
}

function Shot({ image, size, className }: { image: ProjectImage; size: "thumb" | "view"; className: string }) {
  const { alt, width, height } = image;
  const src = resized(image.src, size);
  return width && height ? (
    <Image src={src} alt={alt ?? "Project screenshot"} width={width} height={height} className={className} />
  ) : (
    // Notion-sourced images have variable sizes and may be remotely hosted.
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} alt={alt ?? "Project screenshot"} loading="lazy" className={className} />
  );
}

function ProjectGallery({ images }: { images: ProjectImage[] }) {
  const [active, setActive] = useState(0);
  const current = images[Math.min(active, images.length - 1)];
  return (
    <section className="space-y-3" aria-labelledby="project-screenshots">
      <h2 id="project-screenshots" className="terminal-code text-sm text-[var(--t-muted-1)]">
        Screenshots <span className="text-[var(--t-muted-2,var(--t-muted-1))]">{active + 1}/{images.length}</span>
      </h2>
      <a
        href={current.src}
        target="_blank"
        rel="noopener"
        title={current.alt || "Open full-size screenshot"}
        className="group relative block overflow-hidden rounded-xl border border-[var(--t-border)] bg-[var(--t-surface)] hover:border-[var(--t-accent)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--t-accent)]"
      >
        <div className="grid h-[26rem] place-items-center bg-[var(--t-bg)]/50 p-3 lg:h-[34rem]">
          <Shot image={current} size="view" className="h-full min-h-0 w-full rounded-md object-contain" />
        </div>
        <ArrowUpRight size={14} aria-label="Opens in a new tab" className="absolute right-2 top-2 rounded bg-[var(--t-bg)]/80 text-[var(--t-muted-1)] group-hover:text-[var(--t-accent-2)]" />
      </a>
      {current.alt && <p className="text-xs leading-relaxed text-[var(--t-text-2)]">{current.alt}</p>}
      {images.length > 1 && (
        <ul className="flex gap-2 overflow-x-auto pb-1" aria-label="Choose screenshot">
          {images.map((image, index) => (
            <li key={image.src} className="shrink-0">
              <button
                type="button"
                onClick={() => setActive(index)}
                aria-label={`Show screenshot ${index + 1}${image.alt ? `: ${image.alt}` : ""}`}
                aria-current={index === active}
                className={`grid h-16 w-12 place-items-center overflow-hidden rounded-md border bg-[var(--t-bg)]/50 p-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--t-accent)] ${index === active ? "border-[var(--t-accent)]" : "border-[var(--t-border)] opacity-60 hover:opacity-100"}`}
              >
                <Shot image={image} size="thumb" className="h-full min-h-0 w-full rounded object-contain" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export default function ProjectDetailOutput({ slug }: { slug?: string }) {
  const { projects } = usePortfolioData();
  const project = slug ? projects.find((item) => item.slug === slug) : undefined;

  if (!project) {
    return (
      <p className="terminal-code text-[var(--t-error)]">
        Project unavailable. <Link className="underline" href="/projects/">Browse projects</Link>.
      </p>
    );
  }

  const summary = project.cardSummary || project.summary || project.lead || project.description;
  const overview = project.lead || project.description;
  const apkBaseUrl = process.env.NEXT_PUBLIC_PORTFOLIO_APK_BASE_URL;
  const connections = [
    { slug: "orbit", name: "Orbit", detail: "Check permitted balances and transactions." },
    { slug: "quill", name: "Quill", detail: "Find the current book and reading progress." },
    { slug: "routine-manager", name: "Rise", detail: "Read the day’s plan and habit history." },
  ].filter((item) => (slug === "doorbell" || item.slug === slug) && projects.some((p) => p.slug === item.slug));
  const facts = [
    { label: "Problem", value: project.problem },
    { label: "Approach", value: project.approach },
    { label: "Outcome", value: project.outcome },
  ].filter(({ value }) => value);
  const images = project.content?.filter((block) => block.type === "image") ?? [];
  const flow = project.flow ?? [];

  return (
    <article className="grid w-full gap-x-12 gap-y-8 pb-8 text-base lg:grid-cols-[minmax(0,1fr)_22rem] xl:grid-cols-[minmax(0,1fr)_24rem]" aria-labelledby="project-title">
      <header className="min-w-0 space-y-4 border-b border-[var(--t-border)] pb-6 lg:col-start-1 lg:row-start-1">
        <Link href="/projects/" className="terminal-code inline-flex items-center gap-2 text-sm text-[var(--t-muted-1)] hover:text-[var(--t-accent-2)]">
          <ArrowLeft size={15} aria-hidden="true" /> All projects
        </Link>
        <div className="flex items-start gap-4">
          <ProjectMark project={project} large />
          <div className="min-w-0">
            <h1 id="project-title" className="text-2xl font-semibold tracking-tight text-[var(--t-text)] sm:text-4xl">
              {project.name}
            </h1>
            {project.period && <p className="terminal-code mt-1 text-xs text-[var(--t-muted-1)] sm:text-sm lg:hidden">{project.period}</p>}
          </div>
        </div>
        <p className="max-w-2xl text-base leading-relaxed text-[var(--t-text-2)] sm:text-lg">{summary}</p>
      </header>

      <aside
        aria-label="Project reference"
        className="min-w-0 space-y-5 rounded-xl border border-[var(--t-border)] bg-[var(--t-surface)] p-4 lg:sticky lg:top-6 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:max-h-[calc(100vh-3rem)] lg:self-start lg:overflow-y-auto"
      >
        {project.androidApk && apkBaseUrl && (
          <a
            className="terminal-code flex items-center justify-center gap-2 rounded-lg border border-[var(--t-accent)] bg-[var(--t-accent-dim)] px-3 py-2.5 text-sm font-medium text-[var(--t-accent-2)] transition-colors hover:bg-[var(--t-bg)]"
            href={`${apkBaseUrl}/${project.androidApk.file}`}
            download
          >
            <Download size={16} aria-hidden="true" /> Download APK · v{project.androidApk.version}
          </a>
        )}
        {project.androidApk && apkBaseUrl && (
          <div className="-mt-2 space-y-2 text-xs leading-relaxed text-[var(--t-muted-1)]">
            <details>
              <summary className="cursor-pointer hover:text-[var(--t-accent-2)]">
                {(project.androidApk.bytes / 1_000_000).toFixed(1)} MB · SHA-256 checksum
              </summary>
              <code className="mt-1 block select-all break-all text-[var(--t-text-2)]">{project.androidApk.sha256}</code>
            </details>
            {project.androidApk.note && <p>{project.androidApk.note}</p>}
          </div>
        )}
        {project.period && (
          <div className="hidden space-y-1 lg:block">
            <h2 className="terminal-code text-sm text-[var(--t-muted-1)]">Period</h2>
            <p className="text-sm text-[var(--t-text)]">{project.period}</p>
          </div>
        )}
        {project.tech.length > 0 && (
          <div className="space-y-2">
            <h2 className="terminal-code text-sm text-[var(--t-muted-1)]">Built with</h2>
            <ul className="chips">
              {project.tech.map((tech) => <li key={tech} className="chip">{tech}</li>)}
            </ul>
          </div>
        )}
        {(project.publication || project.repoUrl) && (
          <div className="space-y-2">
            <h2 className="terminal-code text-sm text-[var(--t-muted-1)]">Links</h2>
            {project.publication && <PublicationLink label={project.publication} url={project.publicationUrl} />}
            {project.repoUrl && <PublicationLink label="GitHub repository" url={project.repoUrl} />}
          </div>
        )}
        {images.length > 0 && <ProjectGallery images={images} />}
      </aside>

      <div className="min-w-0 space-y-8 lg:col-start-1 lg:row-start-2">
      {!!project.features?.length && (
        <section className="space-y-3" aria-labelledby="project-features">
          <h2 id="project-features" className="text-xl font-semibold text-[var(--t-text)]">Features</h2>
          <dl className="grid gap-3 sm:grid-cols-2">
            {project.features.map(({ name, detail }) => (
              <div key={name} className="rounded-xl border border-[var(--t-border)] bg-[var(--t-surface)] p-4">
                <dt className="font-semibold text-[var(--t-text)]">{name}</dt>
                <dd className="mt-1 text-sm leading-relaxed text-[var(--t-text-2)]">{detail}</dd>
              </div>
            ))}
          </dl>
        </section>
      )}

      {connections.length > 0 && (
        <section className="space-y-3" aria-labelledby="project-connections">
          <h2 id="project-connections" className="text-xl font-semibold text-[var(--t-text)]">
            {slug === "doorbell" ? "Connected apps" : "Optional Doorbell access"}
          </h2>
          <ul className="space-y-2 text-sm leading-relaxed text-[var(--t-text-2)]">
            {connections.map((item) => (
              <li key={item.slug}>
                <Link className="mr-2 inline-flex items-center gap-1 text-[var(--t-accent-2)] underline underline-offset-4" href={slug === "doorbell" ? `/projects/${item.slug}/` : "/projects/doorbell/"}>
                  {slug === "doorbell" ? item.name : "Doorbell"} <ArrowRight size={14} aria-hidden="true" />
                </Link>
                {item.detail}
              </li>
            ))}
          </ul>
        </section>
      )}

      {flow.length > 0 && (
        <figure className="space-y-4 rounded-xl border border-[var(--t-border)] bg-[var(--t-surface)] p-4 sm:p-6">
          <figcaption className="text-xl font-semibold text-[var(--t-text)]">How it works</figcaption>
          <ol className="grid gap-2 sm:grid-cols-[repeat(auto-fit,minmax(8rem,1fr))]">
            {flow.map((step, index) => (
              <li key={step} className="relative flex items-start gap-3 rounded-lg border border-[var(--t-border)] bg-[var(--t-bg)] p-3 text-sm leading-snug text-[var(--t-text)]">
                <span className="terminal-code shrink-0 text-[var(--t-accent-2)]" aria-hidden="true">
                  {String(index + 1).padStart(2, "0")}
                </span>
                <span>{step}</span>
                {index < flow.length - 1 && (
                  <ArrowRight size={14} aria-hidden="true" className="absolute -right-3 top-1/2 z-10 hidden -translate-y-1/2 bg-[var(--t-surface)] text-[var(--t-accent-2)] sm:block" />
                )}
              </li>
            ))}
          </ol>
        </figure>
      )}

      <section className="space-y-3" aria-labelledby="project-notes">
        <h2 id="project-notes" className="text-xl font-semibold text-[var(--t-text)]">Project notes</h2>
        <div className="max-w-[70ch] space-y-3 leading-relaxed text-[var(--t-text-2)]">
          {summary !== overview && <p>{overview}</p>}
          {project.expanded?.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
        </div>
        {facts.length > 0 && (
          <dl className="grid gap-4 border-t border-[var(--t-border)] pt-4 sm:grid-cols-3">
            {facts.map(({ label, value }) => (
              <div key={label}>
                <dt className="terminal-code text-sm text-[var(--t-accent-2)]">{label}</dt>
                <dd className="mt-1 text-sm leading-relaxed text-[var(--t-text-2)]">{value}</dd>
              </div>
            ))}
          </dl>
        )}
      </section>
      </div>
    </article>
  );
}
