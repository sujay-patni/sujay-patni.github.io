"use client";

import { useEffect, useRef, useState } from "react";
import Signature from "@/components/Signature";
import { usePortfolioData } from "@/lib/portfolio-data";
import AppBrowser from "./AppBrowser";
import AppStories from "./AppStories";
import AskDemo from "./AskDemo";
import Contact from "./Contact";
import LiveStrip from "./LiveStrip";
import { byRank, Go, shortCompany, stackWords } from "./parts";
import { createStream, type Stream } from "./stream";
import Year from "./Year";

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

/** The bio from Notion: a greeting, then a paragraph on work, split after its first sentence. */
function useBio() {
  const { personal } = usePortfolioData();
  const [greeting = "", ...rest] = personal.tagline.split(/\n\s*\n/).filter(Boolean);
  const [first, ...others] = (rest[0] ?? "").split(/(?<=[.!?])\s/);
  return { greeting, first, others: others.join(" ") };
}

// Where each of the numbers from Notion leads.
const PAGES: [RegExp, string][] = [[/year/, "/experience/"], [/project/, "/projects/"], [/paper/, "/publications/"], [/skill/, "/skills/"]];

function AboutMe() {
  const { config, homeMetrics } = usePortfolioData();
  const { greeting, first, others } = useBio();
  return (
    <section id="about">
      <div className="words">
        <h2>{greeting}</h2>
        <p className="lead">{first || config.intro}</p>
        {others && <p className="rest">{others}</p>}
        {config.currently_doing && <p className="rest">{config.currently_doing}</p>}
        <Go className="on" href="/whoami/">More about me</Go>
      </div>
      <ul className="numbers">
        {homeMetrics.map(({ value, label }) => {
          const [number, ...unit] = value.split(" ");
          const body = <><b>{number}</b> <span>{unit.join(" ")}</span> <small>{label}</small></>;
          const page = PAGES.find(([word]) => word.test(value))?.[1];
          return <li key={value}>{page ? <Go href={page}>{body}</Go> : body}</li>;
        })}
      </ul>
    </section>
  );
}

const city = (location: string) => location.split(",")[0];
const ends = (period: string) => period.split(/\s+–\s+/);

/** From birth through school and university to the current job, oldest first. Roles in a row at one company are one stop. */
function Road() {
  const { education, experience, config } = usePortfolioData();
  type Stop = { place: string; from: string; to?: string; where: string; what: string; note?: string; href: string };
  const stops: Stop[] = [];
  const [birthplace, birthday] = (config.born ?? "").split(/:\s*/);
  if (birthplace && birthday) stops.push({ place: birthplace, from: birthday, where: "Born", what: "", href: "/whoami/" });
  for (const study of [...education].reverse()) {
    const [from, to] = ends(study.period);
    stops.push({ place: city(study.location), from: from.split(" ").pop() ?? from, to: to?.split(" ").pop(), where: study.institution, what: study.degree, note: study.score, href: "/education/" });
  }
  for (let i = experience.length - 1; i >= 0; i--) {
    const job = experience[i], where = shortCompany(job.company), [from, to = from] = ends(job.period);
    const before = stops[stops.length - 1], href = `/experience/${i + 1}/`;
    if (before?.where === where) Object.assign(before, { to, href, what: `${before.what.split(" to ")[0]} to ${job.role}` });
    else stops.push({ place: city(job.location), from, to, where, what: job.role, href });
  }
  return (
    <section id="experience">
      <div className="head">
        <h2>The road here</h2>
        <Go className="on" href="/experience/">All my work</Go>
      </div>
      <ol className="road">
        {stops.map(({ place, from, to, where, what, note, href }) => (
          <li key={where}>
            <Go href={href}>
              <time>{to ? `${from} – ${to}` : from}</time>
              <b>{place}</b>
              <span>{where}</span>
              {what && <span>{what}</span>}
              {note && <span>{note}</span>}
            </Go>
          </li>
        ))}
      </ol>
    </section>
  );
}

export default function Home({ paused }: { paused: boolean }) {
  const data = usePortfolioData();
  const { personal, projects, config } = data;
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

  const all = <p className="more"><Go className="act" href="/projects/">All projects and research</Go></p>;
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

        <Year />
        <Road />

        <section id="projects">
          <h2>Apps I built and use</h2>
          {/* Wide screens show the list beside a phone. Narrow ones have no room for both. */}
          <AppBrowser apps={apps}>{all}</AppBrowser>
          <AppStories apps={apps} paused={paused}>{all}</AppStories>
        </section>

        <AskDemo apps={apps} />
      </main>
      <Contact />
    </>
  );
}
