"use client";

import { useEffect, useRef, useState } from "react";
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

/** A silent recording of the app, or its first screenshot. It plays only while on screen. */
function Preview({ app, paused }: { app: ProjectItem; paused: boolean }) {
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
          aria-label={`${shortName(app)} with sample data`} muted loop playsInline preload="none"
        />
      ) : first && (
        // eslint-disable-next-line @next/next/no-img-element -- already resized at build time
        <img src={resized(first.src)} alt={first.alt ?? "App screenshot"} width={first.width} height={first.height} />
      )}
    </span>
  );
}

/** One line per app. The open one shows its summary, a link and its screen. */
export default function AppStories({ apps, paused }: { apps: ProjectItem[]; paused: boolean }) {
  const [open, setOpen] = useState(() => Math.max(0, apps.findIndex((app) => app.slug === last)));
  const lines = useLines(apps);
  useEffect(() => { last = apps[open]?.slug; }, [apps, open]);
  if (!apps.length) return null;
  return (
    <div className="stories">
      <ul>
        {apps.map((app, i) => (
          <li key={app.slug} data-open={i === open || undefined}>
            <h3>
              <button type="button" aria-expanded={i === open} aria-controls={`story-${app.slug}`} onClick={() => setOpen(i)}>
                {/* eslint-disable-next-line @next/next/no-img-element -- a small icon */}
                {app.logo && <img className="icon" src={app.logo} alt="" width={48} height={48} />}
                <span>{shortName(app)}{lines[i]}</span>
              </button>
            </h3>
            <div id={`story-${app.slug}`} hidden={i !== open}>
              <p>{summaryOf(app)} <Go href={getProjectRoute(app.slug)}>Open {shortName(app)}</Go></p>
              <div className="peek"><Preview app={app} paused={paused} /></div>
            </div>
          </li>
        ))}
      </ul>
      <div className="beside"><Preview key={apps[open].slug} app={apps[open]} paused={paused} /></div>
    </div>
  );
}
