"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { usePortfolioData } from "@/lib/portfolio-data";
import { getProjectRoute } from "@/lib/routes";
import type { ProjectItem } from "@/types/portfolio";
import { calm } from "./letters";
import { Go, pictures, resized, shortName, summaryOf } from "./parts";

// The app that is open, kept so that Back from a project returns to it.
let last: string | undefined;

/** What an app does for its owner: the line set in Notion, or the words after its name in the bio. */
function useLines(apps: ProjectItem[]) {
  const { personal, copy } = usePortfolioData();
  const names = apps.map(shortName);
  return apps.map((app, i) => {
    const written = copy.appLines?.find((line) => line.slug === app.slug)?.note;
    if (written) return ` ${written}`;
    const found = personal.tagline.match(new RegExp(`\\b${names[i]}( [^,.]+?)(?=,|\\.| and [A-Z])`))?.[1];
    // A line about several apps doesn't describe this one.
    return found && !names.some((name) => found.includes(name)) ? `${found}.` : "";
  });
}

/**
 * A silent recording of the app, or its first screenshot. It plays only while on screen, again and again.
 * `onEnd` runs when it finishes, and returns true if another app takes over.
 */
export function Preview({ app, paused, onEnd }: { app: ProjectItem; paused: boolean; onEnd?: () => boolean }) {
  const video = useRef<HTMLVideoElement>(null);
  const [first] = pictures(app);
  useEffect(() => {
    const el = video.current;
    if (!el || paused || calm()) return;
    const watching = new IntersectionObserver(([entry]) => {
      // A browser that saves power may refuse. The first frame stays.
      if (entry.isIntersecting) el.play().catch(() => {});
      else el.pause();
    }, { threshold: 0.4 });
    watching.observe(el);
    return () => {
      watching.disconnect();
      el.pause();
    };
  }, [paused]);
  return (
    <span className="handset">
      {app.clip ? (
        <video
          ref={video} src={app.clip.src} poster={app.clip.poster} width={app.clip.width} height={app.clip.height}
          aria-label={`${shortName(app)} with sample data`} muted loop={!onEnd} playsInline preload="none"
          onEnded={(e) => { if (!onEnd?.()) e.currentTarget.play().catch(() => {}); }}
        />
      ) : first && (
        // eslint-disable-next-line @next/next/no-img-element -- already resized at build time
        <img src={resized(first.src)} alt={first.alt ?? "App screenshot"} width={first.width} height={first.height} />
      )}
    </span>
  );
}

/** The apps as icons in a row, like on a phone. */
export function Launcher({ apps, open, onOpen }: { apps: ProjectItem[]; open: number; onOpen: (i: number) => void }) {
  return (
    <div className="launcher" role="group" aria-label="Choose an app">
      {apps.map((app, i) => (
        <button key={app.slug} type="button" aria-pressed={i === open} onClick={() => onOpen(i)}>
          {/* eslint-disable-next-line @next/next/no-img-element -- a small icon */}
          {app.logo && <img className="icon" src={app.logo} alt="" width={52} height={52} />}
          {shortName(app)}
        </button>
      ))}
    </div>
  );
}

/** The apps on the home page. The chosen one shows what it does beside its screen. */
export default function AppStories({ apps, paused, children }: { apps: ProjectItem[]; paused: boolean; children?: ReactNode }) {
  const [open, setOpen] = useState(() => Math.max(0, apps.findIndex((app) => app.slug === last)));
  // The apps take turns, one recording each, until the visitor chooses one.
  const [turns, setTurns] = useState(true);
  const box = useRef<HTMLDivElement>(null);
  const lines = useLines(apps);
  useEffect(() => { last = apps[open]?.slug; }, [apps, open]);
  const app = apps[open], after = (open + 1) % apps.length, next = apps[after];
  if (!app) return null;
  const choose = (i: number) => {
    setTurns(false);
    setOpen(i);
  };
  function advance() {
    // Not while someone is at the icons or the words.
    if (box.current?.querySelector(":is(.launcher, .story > div):hover, :focus-visible")) return false;
    setOpen(after);
    return apps.length > 1;
  }
  return (
    <div className="stories" ref={box}>
      <Launcher apps={apps} open={open} onOpen={choose} />
      <div className="story" key={app.slug}>
        <div>
          <h3>{shortName(app)}{lines[open]}</h3>
          <p>{summaryOf(app)}</p>
          <small>{app.tech.slice(0, 4).join(", ")}</small>
          <Go className="on" href={getProjectRoute(app.slug)}>Open {shortName(app)}</Go>
        </div>
        <Preview app={app} paused={paused} onEnd={turns ? advance : undefined} />
        {/* Wide screens have room for the next app, waiting beside this one. */}
        {next !== app && (
          <button type="button" className="waiting" aria-label={`Show ${shortName(next)}`} onClick={() => choose(after)}>
            <Preview app={next} paused />
          </button>
        )}
      </div>
      {children}
    </div>
  );
}
