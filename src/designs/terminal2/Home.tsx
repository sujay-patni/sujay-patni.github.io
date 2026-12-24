"use client";

import { useState } from "react";
import Signature from "@/components/Signature";
import { usePortfolioData } from "@/lib/portfolio-data";
import AppBrowser from "./AppBrowser";
import AppStories from "./AppStories";
import Contact from "./Contact";
import { byRank, Go, shortCompany } from "./parts";
import Year from "./Year";

/** The paragraph on work from the Notion bio. Its first paragraph is a greeting, which the name above already makes. */
function useBio() {
  const { personal } = usePortfolioData();
  return personal.tagline.split(/\n\s*\n/).filter(Boolean)[1] ?? "";
}

// Where each of the numbers from Notion leads.
const PAGES: [RegExp, string][] = [[/year/, "/experience/"], [/project/, "/projects/"], [/paper/, "/publications/"], [/skill/, "/skills/"]];

function AboutMe() {
  const { config, homeMetrics } = usePortfolioData();
  const bio = useBio();
  return (
    <section id="about">
      <div className="words">
        <p>{bio || config.intro}</p>
        {config.currently_doing && <p>{config.currently_doing}</p>}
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

/** From school and university to the current job, oldest first, through the places lived in. Roles in a row at one company are one stop. */
function Road() {
  const { education, experience } = usePortfolioData();
  type Stop = { place: string; from: string; to?: string; where: string; what: string; note?: string; href: string };
  const stops: Stop[] = [];
  for (const study of [...education].reverse()) {
    const [from, to] = ends(study.period);
    stops.push({ place: city(study.location), from: from.split(" ").pop() ?? from, to: to?.split(" ").pop(), where: study.institution, what: study.degree, note: study.score, href: "/education/" });
  }
  for (let i = experience.length - 1; i >= 0; i--) {
    const job = experience[i], where = shortCompany(job.company), [from, to = from] = ends(job.period);
    // The road follows places, so remote work stays on the Experience page only.
    if (/^remote$/i.test(job.location.trim())) continue;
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
              {note && <strong>{note}</strong>}
            </Go>
          </li>
        ))}
      </ol>
    </section>
  );
}

export default function Home({ paused }: { paused: boolean }) {
  const { personal, projects } = usePortfolioData();
  const [apps] = useState(() => byRank(projects).filter((p) => p.category === "product"));
  const all = <p className="more"><Go className="act" href="/projects/">All projects and research</Go></p>;
  return (
    <>
      <main id="main" className="home">
        {/* The name is drawn by the characters behind the page, in the space this heading keeps. */}
        <div className="hero">
          <h1><Signature>{personal.name}</Signature></h1>
          <div className="say">
            <p>{personal.title} at {personal.company}, {personal.location.split(",")[0]}</p>
          </div>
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
      </main>
      <Contact />
    </>
  );
}
