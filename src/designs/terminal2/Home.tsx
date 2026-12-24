"use client";

import { useEffect, useRef, useState } from "react";
import Signature from "@/components/Signature";
import { usePortfolioData } from "@/lib/portfolio-data";
import AppStories from "./AppStories";
import AskDemo from "./AskDemo";
import Contact from "./Contact";
import LiveStrip from "./LiveStrip";
import { byRank, Go, shortCompany, stackWords } from "./parts";
import { createStream, type Stream } from "./stream";

const SEEN = "terminal2-intro-seen";

function firstVisit() {
  try {
    const first = !sessionStorage.getItem(SEEN);
    sessionStorage.setItem(SEEN, "true");
    return first;
  } catch {
    return true;
  }
}

/** The bio from Notion: a greeting, a paragraph on work, then one on projects. Each is split after its first sentence. */
function useBio() {
  const { personal } = usePortfolioData();
  const [greeting = "", ...rest] = personal.tagline.split(/\n\s*\n/).filter(Boolean);
  const [work, own] = rest.map((text) => {
    const [first, ...others] = text.split(/(?<=[.!?])\s/);
    return { first, others: others.join(" ") };
  });
  return { greeting, work, own };
}

function AboutMe() {
  const { config, education, publications } = usePortfolioData();
  const { greeting, work } = useBio();
  const [study] = education;
  return (
    <section id="about">
      <h2>{greeting}</h2>
      <p className="lead">{work?.first ?? config.intro}</p>
      <dl className="facets">
        {work?.others && <div><dt>At work</dt><dd>{work.others}</dd></div>}
        {publications.length > 0 && (
          <div>
            <dt>Research</dt>
            {publications.map((paper) => (
              <dd key={paper.title}>
                {paper.url ? <a href={paper.url} target="_blank" rel="noopener">{paper.title}</a> : paper.title}
                <small>{paper.date}</small>
              </dd>
            ))}
          </div>
        )}
        {study && <div><dt>Studied</dt><dd>{study.degree}<small>{study.institution}</small><small>{study.period}</small></dd></div>}
        {config.currently_doing && <div><dt>Right now</dt><dd>{config.currently_doing}</dd></div>}
      </dl>
      <p className="more"><Go className="act" href="/whoami/">More about me</Go></p>
    </section>
  );
}

export default function Home({ paused }: { paused: boolean }) {
  const data = usePortfolioData();
  const { personal, projects, experience, config } = data;
  const { own } = useBio();
  const [apps] = useState(() => byRank(projects).filter((p) => p.category === "product"));
  const canvas = useRef<HTMLCanvasElement>(null);
  const stream = useRef<Stream | null>(null);
  const fill = stackWords(data);

  useEffect(() => {
    const el = canvas.current, root = el?.closest<HTMLElement>(".t2");
    if (!el || !root) return;
    const live = createStream(el, {
      root, fill,
      lines: personal.name.toUpperCase().split(" "),
      hero: root.querySelector<HTMLElement>(".hero")!,
      say: root.querySelector<HTMLElement>(".say")!,
      quiet: ".say > *, .live > *",
      intro: firstVisit(),
    });
    stream.current = live;
    return () => {
      live.destroy();
      stream.current = null;
    };
  }, [fill, personal.name]);

  useEffect(() => stream.current?.pause(paused), [paused]);

  return (
    <>
      <canvas ref={canvas} className="stream" aria-hidden="true" />
      <main id="main" className="home">
        <div className="hero">
          <h1><Signature>{personal.name}</Signature></h1>
          <div className="say">
            <p>{personal.title} at {personal.company}, {personal.location.split(",")[0]}</p>
            <div className="row">
              <Go className="act main" href="#projects">See projects</Go>
              {config.resume_path && <a className="act" href={config.resume_path} target="_blank" rel="noopener">View resume</a>}
            </div>
          </div>
          <LiveStrip />
        </div>

        <AboutMe />

        <section id="experience">
          <h2>Where I’ve worked</h2>
          <ol className="jobs">
            {experience.map((job, i) => (
              <li key={job.period}>
                <Go href={`/experience/${i + 1}/`}>
                  <span><b>{job.role}</b> {shortCompany(job.company)}</span>
                  <time>{job.period}</time>
                </Go>
              </li>
            ))}
          </ol>
        </section>

        <section id="projects">
          <h2>Apps I built and use</h2>
          {own && <p className="soft">{own.first}</p>}
          <AppStories apps={apps} paused={paused} />
          <p className="more"><Go className="act" href="/projects/">All projects and research</Go></p>
        </section>

        <AskDemo apps={apps} />
      </main>
      <Contact />
    </>
  );
}
