"use client";

import { useEffect, useRef, useState } from "react";
import { usePortfolioData } from "@/lib/portfolio-data";
import { getProjectRoute } from "@/lib/routes";
import github from "../../../public/github-data.json";
import AppBrowser from "./AppBrowser";
import Contact from "./Contact";
import { calm } from "./letters";
import { byRank, Go, shortCompany, shortName, stackWords, topCrop } from "./parts";
import { createStream, HOP, type Stream } from "./stream";

const SEEN = "terminal2-intro-seen";
const QUIET = ".say, h2, .lead p, .work li a, figcaption, .path li, .jobs li, .past, .note, .contact .row";
const days = github.weeks.flat();
const mark = (n: number) => (n ? Math.min(n, 35).toString(36).toUpperCase() : "·");
const longDate = (date: string) =>
  new Date(`${date}T00:00:00`).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric" });

function firstVisit() {
  try {
    const first = !sessionStorage.getItem(SEEN);
    sessionStorage.setItem(SEEN, "true");
    return first;
  } catch {
    return true;
  }
}

/** The introduction set in Notion, or the first sentence of the bio after its greeting. */
function useIntro() {
  const { config, personal } = usePortfolioData();
  if (config.intro) return config.intro;
  const paragraphs = personal.tagline.split(/\n\s*\n/).filter(Boolean);
  return (paragraphs[1] ?? paragraphs[0] ?? "").split(/(?<=[.!?])\s/)[0];
}

function Year() {
  const [day, setDay] = useState<number | null>(null);
  return (
    <section id="year">
      <h2 className="tally">
        <b>{github.totalContributionsAllTime.toLocaleString("en-US")}</b> GitHub contributions
      </h2>
      <p className="past">{github.totalContributions.toLocaleString("en-US")} in the past year</p>
      <div
        className="year"
        role="img"
        aria-label={`Daily GitHub contributions from ${longDate(days[0].date)} to ${longDate(days[days.length - 1].date)}`}
        onPointerOver={(e) => {
          const i = (e.target as HTMLElement).dataset.i;
          if (i) setDay(Number(i));
        }}
        onPointerLeave={() => setDay(null)}
      >
        {days.map(({ date, count }, i) => (
          <i key={date} data-i={i} style={{ opacity: count ? Math.min(1, 0.38 + count / 32) : 0.3 }}>{mark(count)}</i>
        ))}
      </div>
      <p className="note">
        {day === null ? (
          <>
            Each character is one day on GitHub, and the character is the count. After 9 it continues with A for 10, B
            for 11, up to Z for 35 or more.<span className="half"> This grid shows the last six months.</span>
          </>
        ) : (
          `${days[day].count} ${days[day].count === 1 ? "contribution" : "contributions"} on ${longDate(days[day].date)}`
        )}
      </p>
    </section>
  );
}

export default function Home({ paused }: { paused: boolean }) {
  const data = usePortfolioData();
  const { personal, projects, experience, config } = data;
  const intro = useIntro();
  const [apps] = useState(() => byRank(projects).filter((p) => p.category === "product"));
  const doorbell = projects.find((p) => p.slug === "doorbell" && p.flow?.length === 4);
  const canvas = useRef<HTMLCanvasElement>(null);
  const stream = useRef<Stream | null>(null);
  const picture = useRef<Parameters<Stream["photo"]> | null>(null);
  const [step, setStep] = useState(-1);
  const timers = useRef<number[]>([]);
  const fill = stackWords(data);

  useEffect(() => {
    const el = canvas.current, root = el?.closest<HTMLElement>(".t2");
    if (!el || !root) return;
    const find = (selector: string) => root.querySelector<HTMLElement>(selector);
    const live = createStream(el, {
      root, fill,
      lines: personal.name.toUpperCase().split(" "),
      say: find(".say")!, screen: find(".phone"), wire: find(".wire"), rope: find(".rope"),
      jobs: find(".jobs"), days: find(".year"), mail: find(".mail"),
      quiet: QUIET,
      intro: firstVisit(),
    });
    stream.current = live;
    if (picture.current) live.photo(...picture.current);
    const pending = timers;
    return () => {
      live.destroy();
      stream.current = null;
      pending.current.forEach((id) => window.clearTimeout(id));
    };
  }, [fill, personal.name]);

  useEffect(() => stream.current?.pause(paused), [paused]);

  function send() {
    timers.current.forEach((id) => window.clearTimeout(id));
    if (calm()) return setStep(4);
    stream.current?.pulse();
    setStep(0);
    timers.current = [1, 2, 3, 4].map((n) => window.setTimeout(() => setStep(n), n * HOP));
  }

  return (
    <>
      <canvas ref={canvas} className="stream" aria-hidden="true" />
      <main id="main">
        <div className="hero">
          <h1>{personal.name}</h1>
          <div className="say">
            <p>{intro}</p>
            <p>{personal.title} at {personal.company}, {personal.location.split(",")[0]}</p>
            <div className="row">
              <Go className="act main" href="#projects">See projects</Go>
              {config.resume_path && <a className="act" href={config.resume_path} target="_blank" rel="noopener">Read resume</a>}
            </div>
          </div>
        </div>

        <section id="projects">
          <h2>Apps I built and use</h2>
          <AppBrowser
            apps={apps}
            onPicture={(img, frame) => {
              picture.current = [img, topCrop(img, frame.clientWidth, frame.clientHeight)];
              stream.current?.photo(...picture.current);
            }}
          />
          <p className="more"><Go className="act" href="/projects/">All projects and research</Go></p>
        </section>

        {doorbell && (
          <section id="doorbell">
            <div className="lead">
              <h2>How a {shortName(doorbell)} request works</h2>
              <p>{doorbell.description}</p>
              <div className="row">
                <button type="button" className="act main" onClick={send}>Send a request</button>
                <Go className="act" href={getProjectRoute(doorbell.slug)}>About {shortName(doorbell)}</Go>
              </div>
            </div>
            <div className="run">
              <div className="wire" aria-hidden="true" />
              <ol className="path">
                {doorbell.flow!.map((text, i) => {
                  const [who, ...does] = text.split(" ");
                  return (
                    <li key={text} data-state={step === i ? "now" : step > i ? "done" : undefined}>
                      <b>{who}</b> {does.join(" ")}
                    </li>
                  );
                })}
              </ol>
              <p className="sr-only" role="status">{step === 4 ? "The request is complete." : ""}</p>
            </div>
          </section>
        )}

        <section id="experience">
          <h2>Where I’ve worked</h2>
          <div className="career">
            <div className="rope" aria-hidden="true" />
            <ol className="jobs">
              {experience.map((job, i) => (
                <li key={job.period}>
                  <Go href={`/experience/${i + 1}/`}>
                    <time>{job.period}</time>
                    <span><b>{job.role}</b>{shortCompany(job.company)}</span>
                    <span>{job.summary}</span>
                  </Go>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <Year />
      </main>
      <Contact large />
    </>
  );
}
