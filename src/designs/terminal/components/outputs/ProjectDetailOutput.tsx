"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, ArrowRight, ArrowUpRight, Download } from "lucide-react";
import { usePortfolioData } from "@/lib/portfolio-data";
import type { ContentBlock } from "@/types/portfolio";
import ProjectMark from "../ProjectMark";
import PublicationLink from "../PublicationLink";

function ProjectGallery({ images }: { images: Extract<ContentBlock, { type: "image" }>[] }) {
  return (
    <section className="space-y-3" aria-labelledby="project-screenshots">
      <h2 id="project-screenshots" className="text-xl font-semibold text-[var(--t-text)]">Screenshots</h2>
      <ul className="grid max-w-3xl gap-3 min-[375px]:grid-cols-2 md:grid-cols-3">
        {images.map(({ src, alt, width, height }) => (
          <li key={src}>
            <a
              href={src}
              target="_blank"
              rel="noopener"
              className="group block h-full overflow-hidden rounded-xl border border-[var(--t-border)] bg-[var(--t-surface)] hover:border-[var(--t-accent)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--t-accent)]"
            >
              <figure className="flex h-full flex-col">
                <div className="grid h-60 place-items-center bg-[var(--t-bg)]/50 px-2 pt-3 md:h-80">
                  {width && height ? (
                    <Image
                      src={src}
                      alt={alt ?? "Project screenshot"}
                      width={width}
                      height={height}
                      className="h-full min-h-0 w-full rounded-md object-contain"
                    />
                  ) : (
                    // Notion-sourced images have variable sizes and may be remotely hosted.
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={src} alt={alt ?? "Project screenshot"} loading="lazy" className="h-full min-h-0 w-full rounded-md object-contain" />
                  )}
                </div>
                <figcaption className="flex flex-1 items-start justify-between gap-2 px-3 py-3 text-xs leading-relaxed text-[var(--t-text-2)]">
                  {alt || "Open full-size screenshot"}
                  <ArrowUpRight size={14} aria-label="Opens in a new tab" className="mt-0.5 shrink-0 group-hover:text-[var(--t-accent-2)]" />
                </figcaption>
              </figure>
            </a>
          </li>
        ))}
      </ul>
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
  const facts = [
    { label: "Problem", value: project.problem },
    { label: "Approach", value: project.approach },
    { label: "Outcome", value: project.outcome },
  ].filter(({ value }) => value);
  const images = project.content?.filter((block) => block.type === "image") ?? [];
  const flow = project.flow ?? [];

  return (
    <article className="w-full max-w-5xl space-y-8 pb-8 text-base" aria-labelledby="project-title">
      <header className="space-y-4 border-b border-[var(--t-border)] pb-6">
        <Link href="/projects/" className="terminal-code inline-flex items-center gap-2 text-sm text-[var(--t-muted-1)] hover:text-[var(--t-accent-2)]">
          <ArrowLeft size={15} aria-hidden="true" /> All projects
        </Link>
        <div className="flex items-start gap-4">
          <ProjectMark project={project} large />
          <div className="min-w-0">
            <h1 id="project-title" className="text-2xl font-semibold tracking-tight text-[var(--t-text)] sm:text-4xl">
              {project.name}
            </h1>
            {project.period && <p className="terminal-code mt-1 text-xs text-[var(--t-muted-1)] sm:text-sm">{project.period}</p>}
          </div>
        </div>
        <p className="max-w-2xl text-base leading-relaxed text-[var(--t-text-2)] sm:text-lg">{summary}</p>
        {project.androidApk && apkBaseUrl && (
          <a
            className="terminal-code inline-flex items-center gap-2 rounded-lg border border-[var(--t-accent)] bg-[var(--t-accent-dim)] px-3 py-2.5 text-sm font-medium text-[var(--t-accent-2)] transition-colors hover:bg-[var(--t-surface)]"
            href={`${apkBaseUrl}/${project.androidApk.file}`}
            download
          >
            <Download size={16} aria-hidden="true" /> Download APK · v{project.androidApk.version}
          </a>
        )}
      </header>

      {images.length > 0 && <ProjectGallery images={images} />}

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
        {project.tech.length > 0 && (
          <div className="space-y-2">
            <h3 className="terminal-code text-sm text-[var(--t-muted-1)]">Built with</h3>
            <ul className="chips">
              {project.tech.map((tech) => <li key={tech} className="chip">{tech}</li>)}
            </ul>
          </div>
        )}
        {project.publication && <PublicationLink label={project.publication} url={project.publicationUrl} />}
        {project.repoUrl && <PublicationLink label="GitHub repository" url={project.repoUrl} />}
      </section>
    </article>
  );
}
