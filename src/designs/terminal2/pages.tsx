"use client";

import { useState } from "react";
import { usePathname } from "next/navigation";
import { usePortfolioData } from "@/lib/portfolio-data";
import { getProjectRoute } from "@/lib/routes";
import AppBrowser from "./AppBrowser";
import AppSwitcher from "./AppSwitcher";
import AskDemo, { asksAbout } from "./AskDemo";
import Lit from "./Lit";
import RequestDemo from "./RequestDemo";
import { byRank, CharTitle, Clip, Go, opening as sentences, pictures, resized, shortCompany, shortName, summaryOf } from "./parts";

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

export function Projects({ paused }: { paused: boolean }) {
  const { projects, publications } = usePortfolioData();
  const [ranked] = useState(() => byRank(projects));
  const [apps] = useState(() => ranked.filter((p) => p.category === "product"));
  const others = ranked.filter((p) => p.category !== "product");
  return (
    <main id="main">
      <header className="top"><CharTitle text="Projects" /></header>
      <section className="apps"><h2>Apps</h2><AppBrowser apps={apps} paused={paused} /><AppSwitcher apps={apps} paused={paused} /></section>
      {others.length > 0 && (
        <section>
          <h2>Developer tools</h2>
          <ul className="rows tools">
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
  const apps = ranked.filter((p) => p.category === "product");
  const facts = [["Problem", project.problem], ["Approach", project.approach], ["Outcome", project.outcome]].filter(([, v]) => v);
  return (
    <main id="main">
      <header className="top">
        <CharTitle text={shortName(project)} />
        <p className="lead">{summary}</p>
        <div className="row">
          {apk && base && <a className="act main" href={`${base}/${apk.file}`} download>Download for Android, v{apk.version}</a>}
          {project.guide && <a className="act" href={project.guide} target="_blank" rel="noopener">How to use (PDF)</a>}
          {project.repoUrl && <a className="act" href={project.repoUrl}>Source code</a>}
          {project.publication && (project.publicationUrl
            ? <a className="act" href={project.publicationUrl}>{project.publication}</a>
            : <span className="soft">{project.publication}</span>)}
        </div>
      </header>

      {(project.clip || shots.length > 0) && (
        <ul className="shots" aria-label="Screenshots" tabIndex={0}>
          {project.clip && <li><Clip clip={project.clip} name={shortName(project)} /></li>}
          {shots.map((shot, i) => (
            <li key={shot.src}>
              <figure>
                <a href={shot.src} target="_blank" rel="noopener">
                  {/* eslint-disable-next-line @next/next/no-img-element -- already resized at build time */}
                  <img src={resized(shot.src)} alt={shot.alt ?? "App screenshot"} width={shot.width} height={shot.height} loading={i > 2 ? "lazy" : undefined} data-short={(shot.width ?? 0) > (shot.height ?? 0) * 0.5 || undefined} data-first={i || project.clip ? undefined : ""} />
                </a>
                <figcaption>{shot.alt}</figcaption>
              </figure>
            </li>
          ))}
        </ul>
      )}

      <section className="split">
        <div className="prose">
          <h2>Overview</h2>
          {opening !== summary && <p><Lit self={slug}>{opening}</Lit></p>}
          {project.expanded?.map((text) => <p key={text}><Lit self={slug}>{text}</Lit></p>)}
        </div>
        <dl className="facts">
          {facts.map(([label, value]) => <div key={label}><dt>{label}</dt><dd><Lit self={slug}>{value ?? ""}</Lit></dd></div>)}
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
      {project.slug === "doorbell" && (
        <AskDemo
          apps={apps}
          title="One request, start to finish"
          intro="Recorded on a test phone with sample data. Pick a question to see Claude ask it, Doorbell check the permission, and the app answer. This page does not connect to any phone."
        />
      )}
      {project.slug && asksAbout(project.slug) && (
        <AskDemo
          apps={apps}
          only={project.slug}
          title="Works with Doorbell"
          intro={`${project.doorbellAccess ? `${project.doorbellAccess} ` : ""}Through Doorbell, an AI agent such as Claude can ask ${shortName(project)} a question, but only after the phone's owner approves it. This example was recorded with sample data.`}
        />
      )}
      {!!project.features?.length && (
        <section>
          <h2>Features</h2>
          <dl className="features">{project.features.map((f) => <div key={f.name}><dt>{f.name}</dt><dd><Lit self={slug}>{f.detail}</Lit></dd></div>)}</dl>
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
              {!shown && job.summary && <p className="gist"><Lit>{job.summary}</Lit></p>}
              <div id={`${id}-detail`} className="detail" hidden={!shown}>
                {job.lead && <p className="opening">{job.lead}</p>}
                <ul>{job.bullets.map((text) => <li key={text}><Lit>{text}</Lit></li>)}</ul>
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
  const { personal, skills, education, profiles } = usePortfolioData();
  const [, first = "", ...more] = personal.tagline.split(/\n\s*\n/).filter(Boolean);
  const [lead, rest] = sentences(first);
  return (
    <main id="main">
      <header className="top"><CharTitle text="About" /></header>
      <section className="split">
        {/* The first paragraph of the bio is a greeting, which the name in the bar already makes. */}
        <div className="prose bio">
          <p className="lead">{lead}</p>
          {[rest, ...more].map((text) => text && <p key={text}><Lit>{text}</Lit></p>)}
        </div>
        <dl className="facts">
          <div><dt>Now</dt><dd>{personal.title} at {personal.company}</dd></div>
          <div><dt>Based in</dt><dd>{personal.location}</dd></div>
          {profiles.length > 0 && (
            <div>
              <dt>Research profiles</dt>
              {profiles.map(({ label, href }) => <dd key={href}><a href={href} target="_blank" rel="me noopener">{label}</a></dd>)}
            </div>
          )}
        </dl>
      </section>
      <section id="skills">
        <h2>Skills</h2>
        <dl className="kit">
          {skills.map((g) => (
            <div key={g.category}>
              <dt>{g.category}</dt>
              {g.items.map((item) => <dd key={item}>{item}</dd>)}
            </div>
          ))}
        </dl>
      </section>
      <section id="education">
        <h2>Education</h2>
        <ul className="schools">
          {education.map((e) => (
            <li key={e.institution}>
              <b>{e.institution}</b>
              <span>{e.degree}</span>
              <p>{e.score && <strong>{e.score}</strong>}<time>{e.period}</time></p>
            </li>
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
      <header className="top"><CharTitle text="Help" /><p>Press / or ⌘K on any page, or tap $ on a phone. Then type a command below, or anything you want to find.</p></header>
      <section>
        <dl className="features">{commands.map(([name, does]) => <div key={name}><dt>{name}</dt><dd>{does}</dd></div>)}</dl>
      </section>
    </main>
  );
}
