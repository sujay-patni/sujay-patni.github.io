"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { getProjectRoute } from "@/lib/routes";
import type { ProjectItem } from "@/types/portfolio";
import { Launcher, Preview } from "./AppStories";
import { calm } from "./letters";
import { Go, shortName, summaryOf } from "./parts";

// The app in the middle, kept so that Back from a project returns to it.
let last: string | undefined;

/** The apps on narrow and touch screens, like a phone's recent apps: swipe between whole screens, or tap an icon. */
export default function AppSwitcher({ apps, paused }: { apps: ProjectItem[]; paused: boolean }) {
  const [at, setAt] = useState(() => Math.max(0, apps.findIndex((app) => app.slug === last)));
  // The apps take turns, one recording each, until the visitor chooses one.
  const [turns, setTurns] = useState(true);
  const reel = useRef<HTMLDivElement>(null);
  const start = useRef(at);
  /** The distance between two screens. */
  const step = () => {
    const [a, b] = reel.current?.children ?? [];
    return a && b ? (b as HTMLElement).offsetLeft - (a as HTMLElement).offsetLeft : 0;
  };
  const show = (i: number, smooth = !calm()) => reel.current?.scrollTo({ left: i * step(), behavior: smooth ? "smooth" : "instant" });
  useLayoutEffect(() => {
    if (reel.current) reel.current.scrollLeft = start.current * step();
  }, []);
  useEffect(() => { last = apps[at]?.slug; }, [apps, at]);
  return (
    <div className="switcher" onPointerDown={() => setTurns(false)} onWheel={() => setTurns(false)} onKeyDown={() => setTurns(false)}>
      <Launcher apps={apps} open={at} onOpen={show} />
      <div
        className="recents"
        ref={reel}
        onScroll={(e) => {
          const wide = step(), i = wide ? Math.round(e.currentTarget.scrollLeft / wide) : -1;
          if (apps[i]) setAt(i);
        }}
      >
        {apps.map((app, i) => (
          <Go
            key={app.slug}
            href={getProjectRoute(app.slug)}
            aria-label={`Open ${shortName(app)}`}
            tabIndex={-1}
            draggable={false}
            data-current={i === at || undefined}
            onClick={(e) => {
              if (i === at) return;
              e.preventDefault();
              show(i);
            }}
          >
            <Preview
              app={app}
              paused={paused || i !== at}
              onEnd={turns && apps.length > 1 ? () => {
                show((i + 1) % apps.length);
                return true;
              } : undefined}
            />
          </Go>
        ))}
      </div>
      {/* All of them keep their place, so the page below doesn't move. */}
      <ul>
        {apps.map((app, i) => (
          <li key={app.slug} data-current={i === at || undefined}>
            <h3>{shortName(app)}</h3>
            <p>{summaryOf(app)}</p>
            <small>{app.tech.slice(0, 4).join(", ")}</small>
            <Go className="on" href={getProjectRoute(app.slug)}>Open {shortName(app)}</Go>
          </li>
        ))}
      </ul>
    </div>
  );
}
