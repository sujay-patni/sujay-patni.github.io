"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { usePortfolioData } from "@/lib/portfolio-data";
import { getProjectRoute } from "@/lib/routes";
import AppBrowser from "./AppBrowser";
import RequestDemo from "./RequestDemo";
import { byRank, CharTitle, Go, pictures, resized, shortCompany, shortName, summaryOf } from "./parts";

function Papers() {
  const { publications } = usePortfolioData();
  return (
    <ul className="rows">
      {publications.map((paper) => {
        const { url } = paper;
        const body = <><b>{paper.title}</b><span>{paper.venue}, {paper.date}</span></>;
        return <li key={paper.title}>{url ? <a href={url} target="_blank" rel="noopener">{body}</a> : <div>{body}</div>}</li>;
      })}
    </ul>
  );
}

export function Projects() {
  const { projects, publications } = usePortfolioData();
  const [ranked] = useState(() => byRank(projects));
  const [apps] = useState(() => ranked.filter((p) => p.category === "product"));
  const others = ranked.filter((p) => p.category !== "product");
  return (
    <main id="main">
      <header className="top"><CharTitle text="Projects" /></header>
      <section><h2>Apps</h2><AppBrowser apps={apps} /></section>
      {others.length > 0 && (
        <section>
          <h2>Developer tools</h2>
          <ul className="rows">
            {others.map((p) => (
              <li key={p.slug}>
                <Go href={getProjectRoute(p.slug)}><b data-title>{shortName(p)}</b><span>{summaryOf(p)}</span></Go>
              </li>
            ))}
          </ul>
        </section>
      )}
      {publications.length > 0 && <section id="publications"><h2>Research</h2><Papers /></section>}
    </main>
  );
}

export function Project({ slug }: { slug: string }) {
  const { projects } = usePortfolioData();
  const ranked = byRank(projects), at = ranked.findIndex((p) => p.slug === slug), project = ranked[at];
  if (!project) {
    return (
      <main id="main">
        <header className="top"><CharTitle text="Not found" /><p>There is no project at this address.</p></header>
        <section><Go className="act main" href="/projects/">See all projects</Go></section>
      </main>
    );
  }
  const next = ranked[(at + 1) % ranked.length], shots = pictures(project), apk = project.androidApk;
  const base = process.env.NEXT_PUBLIC_PORTFOLIO_APK_BASE_URL;
  const summary = summaryOf(project), opening = project.lead || project.description;
  const facts = [["Problem", project.problem], ["Approach", project.approach], ["Outcome", project.outcome]].filter(([, v]) => v);
  return (
    <main id="main">
      <header className="top">
        <Go className="back" href="/projects/">All projects</Go>
        <CharTitle text={shortName(project)} />
        <p>{summary}</p>
        <div className="row">
          {apk && base && <a className="act main" href={`${base}/${apk.file}`} download>Download for Android, v{apk.version}</a>}
          {project.repoUrl && <a className="act" href={project.repoUrl}>Source code</a>}
          {project.publication && (project.publicationUrl
            ? <a className="act" href={project.publicationUrl}>{project.publication}</a>
            : <span className="soft">{project.publication}</span>)}
        </div>
      </header>

      {shots.length > 0 && (
        <ul className="shots" aria-label="Screenshots" tabIndex={0}>
          {shots.map((shot, i) => (
            <li key={shot.src}>
              <figure>
                <a href={shot.src} target="_blank" rel="noopener">
                  {/* eslint-disable-next-line @next/next/no-img-element -- already resized at build time */}
                  <img src={resized(shot.src)} alt={shot.alt ?? "App screenshot"} width={shot.width} height={shot.height} loading={i > 2 ? "lazy" : undefined} data-first={i ? undefined : ""} />
                </a>
                <figcaption>{shot.alt}</figcaption>
              </figure>
            </li>
          ))}
        </ul>
      )}

      <section className="split">
        <div className="prose">
          <h2>Why I built it</h2>
          {opening !== summary && <p>{opening}</p>}
          {project.expanded?.map((text) => <p key={text}>{text}</p>)}
        </div>
        <dl className="facts">
          {facts.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
          {project.period && <div><dt>When</dt><dd>{project.period}</dd></div>}
          {project.tech.length > 0 && <div><dt>Built with</dt><dd>{project.tech.join(", ")}</dd></div>}
        </dl>
      </section>

      {!!project.flow?.length && (
        <section>
          <h2>How it works</h2>
          {project.slug === "doorbell" && project.flow.length === 4
            ? <RequestDemo flow={project.flow} />
            : <ol className="steps">{project.flow.map((text) => <li key={text}>{text}</li>)}</ol>}
        </section>
      )}
      {!!project.features?.length && (
        <section>
          <h2>What it does</h2>
          <dl className="features">{project.features.map((f) => <div key={f.name}><dt>{f.name}</dt><dd>{f.detail}</dd></div>)}</dl>
        </section>
      )}
      {apk && base && (
        <section>
          <h2>About the download</h2>
          <div className="prose">
            {apk.note && <p>{apk.note}</p>}
            <p>{(apk.bytes / 1_000_000).toFixed(1)} MB. SHA-256 checksum:</p>
            <code>{apk.sha256}</code>
          </div>
        </section>
      )}
      <section>
        <ul className="rows next"><li><Go href={getProjectRoute(next.slug)}><b data-title>{shortName(next)}</b><span>Next project. {summaryOf(next)}</span></Go></li></ul>
      </section>
    </main>
  );
}

/** The resume as images, because many phones download a PDF instead of showing it. */
export function Resume() {
  const { config, personal } = usePortfolioData();
  const [zoom, setZoom] = useState(false);
  const sheet = useRef<HTMLDivElement>(null), spot = useRef([0, 0]);
  // Keeps the point that was tapped in view.
  useLayoutEffect(() => {
    const el = sheet.current, [x, y] = spot.current;
    if (!el || !zoom) return;
    const box = el.getBoundingClientRect();
    el.scrollLeft = x * el.scrollWidth - el.clientWidth / 2;
    window.scrollTo({ top: box.top + scrollY + y * el.scrollHeight - innerHeight / 2, behavior: "instant" });
  }, [zoom]);
  return (
    <main id="main">
      <header className="top">
        <CharTitle text="Resume" />
        <div className="row">
          <a className="act main" href={config.resume_path} download={config.resume_download_name || true}>Download PDF</a>
          <button
            type="button"
            className="act"
            aria-pressed={zoom}
            onClick={() => {
              spot.current = [0, 0];
              setZoom(!zoom);
            }}
          >
            {zoom ? "Fit to screen" : "Zoom in"}
          </button>
        </div>
      </header>
      <div
        className="sheet"
        ref={sheet}
        data-zoom={zoom || undefined}
        onClick={(e) => {
          const box = e.currentTarget.getBoundingClientRect();
          spot.current = [(e.clientX - box.left) / box.width, (e.clientY - box.top) / box.height];
          setZoom(!zoom);
        }}
      >
        {config.resume_pages?.map(({ src, width, height }, i) => (
          // eslint-disable-next-line @next/next/no-img-element -- already sized by the sync
          <img key={src} src={src} width={width} height={height} alt={`Resume of ${personal.name}, page ${i + 1}. The PDF has selectable text.`} />
        ))}
      </div>
    </main>
  );
}

export function Experience({ entry }: { entry?: string }) {
  const { experience } = usePortfolioData();
  const pathname = usePathname();
  // A linked role opens with the page. Without one, the current role is open.
  const [open, setOpen] = useState(() => new Set([entry ? Number(entry) - 1 : 0]));
  function toggle(i: number) {
    const next = new Set(open);
    if (!next.delete(i)) next.add(i);
    setOpen(next);
    const url = next.has(i) ? `/experience/${i + 1}/` : "/experience/";
    if (url !== pathname) window.history.replaceState(null, "", url);
  }
  return (
    <main id="main">
      <header className="top"><CharTitle text="Experience" /></header>
      <ol className="roles">
        {experience.map((job, i) => {
          const shown = open.has(i), id = `role-${i + 1}`;
          return (
            <li key={job.period} id={id} data-open={shown || undefined}>
              <h2>
                <button type="button" aria-expanded={shown} aria-controls={`${id}-detail`} onClick={() => toggle(i)}>
                  <time>{job.period}</time>
                  <span><b>{job.role}</b>{shortCompany(job.company)}</span>
                  <i aria-hidden="true">{shown ? "−" : "+"}</i>
                </button>
              </h2>
              {!shown && job.summary && <p className="gist">{job.summary}</p>}
              <div id={`${id}-detail`} className="detail" hidden={!shown}>
                {job.lead && <p className="opening">{job.lead}</p>}
                <ul>{job.bullets.map((text) => <li key={text}>{text}</li>)}</ul>
                {!!job.expanded?.length && (
                  <details><summary>Read the full story</summary>{job.expanded.map((text) => <p key={text}>{text}</p>)}</details>
                )}
                {job.publication && (job.publicationUrl
                  ? <a className="act" href={job.publicationUrl} target="_blank" rel="noopener">{job.publication}</a>
                  : <p>{job.publication}</p>)}
                <p className="soft">{[job.team, job.location].filter(Boolean).join(", ")}</p>
              </div>
            </li>
          );
        })}
      </ol>
    </main>
  );
}

export function About() {
  const { personal, skills, education } = usePortfolioData();
  return (
    <main id="main">
      <header className="top"><CharTitle text="About" /></header>
      <section className="split">
        <div className="prose bio">{personal.tagline.split(/\n\s*\n/).filter(Boolean).map((text) => <p key={text}>{text}</p>)}</div>
        <dl className="facts">
          <div><dt>Now</dt><dd>{personal.title} at {personal.company}</dd></div>
          <div><dt>Based in</dt><dd>{personal.location}</dd></div>
        </dl>
      </section>
      <section id="skills">
        <h2>Skills</h2>
        <dl className="features">{skills.map((g) => <div key={g.category}><dt>{g.category}</dt><dd>{g.items.join(", ")}</dd></div>)}</dl>
      </section>
      <section id="education">
        <h2>Education</h2>
        <ul className="rows">
          {education.map((e) => (
            <li key={e.institution}><div><b>{e.institution}</b><span>{e.degree}. {[e.score, e.period].filter(Boolean).join(", ")}</span></div></li>
          ))}
        </ul>
      </section>
      <section id="publications"><h2>Research</h2><Papers /></section>
    </main>
  );
}

export function Help({ commands }: { commands: [string, string][] }) {
  return (
    <main id="main">
      <header className="top"><CharTitle text="Help" /><p>Press / on any page, then type one of these.</p></header>
      <section>
        <dl className="features">{commands.map(([name, does]) => <div key={name}><dt>{name}</dt><dd>{does}</dd></div>)}</dl>
      </section>
    </main>
  );
}
