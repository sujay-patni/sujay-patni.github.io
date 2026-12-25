"use client";

import { useEffect, useState, type PointerEvent } from "react";
import { getProjectRoute } from "@/lib/routes";
import type { ProjectItem } from "@/types/portfolio";
import { Preview } from "./AppStories";
import { Go, pictures, resized, Screen, shortName, summaryOf, type Picture } from "./parts";

// The app on show, kept so that Back from a project returns to it.
let last: string | undefined;

/** The first frame of an app's recording, or its first screenshot. */
function cover(app: ProjectItem): Picture | undefined {
  const { clip } = app;
  return clip ? { type: "image", src: clip.poster, width: clip.width, height: clip.height, alt: `${shortName(app)} with sample data` } : pictures(app)[0];
}

/**
 * All the apps in a list. Pointing at one plays its recording in the phone beside the list.
 * Narrow and touch screens show AppSwitcher instead.
 */
export default function AppBrowser({ apps, paused }: { apps: ProjectItem[]; paused: boolean }) {
  const [shown, setShown] = useState(() => ({ i: Math.max(0, apps.findIndex((app) => app.slug === last)), animate: false }));
  // The apps take turns, one recording each, until the visitor points at one.
  const [turns, setTurns] = useState(true);
  const app = apps[shown.i], picture = app && cover(app);

  // Fetch the other first frames once the page is idle, so switching is instant.
  useEffect(() => {
    const id = window.setTimeout(() => apps.forEach((each) => {
      const first = cover(each);
      if (first) new Image().src = resized(first.src);
    }), 1500);
    return () => window.clearTimeout(id);
  }, [apps]);

  useEffect(() => { last = apps[shown.i]?.slug; }, [apps, shown.i]);

  const show = (i: number, animate: boolean) => {
    setTurns(false);
    setShown((now) => (now.i === i ? now : { i, animate }));
  };
  /** Pointing at a row picks its app, except right at its edge, where a small movement would flip between two apps. */
  const point = (e: PointerEvent<HTMLElement>, i: number) => {
    if (e.pointerType !== "mouse") return;
    const { top, bottom } = e.currentTarget.getBoundingClientRect();
    if (Math.min(e.clientY - top, bottom - e.clientY) >= 6) show(i, true);
  };
  return (
    <div className="work">
      <ul>
        {apps.map((each, i) => (
          <li key={each.slug}>
            <Go
              href={getProjectRoute(each.slug)}
              data-current={i === shown.i || undefined}
              onPointerEnter={(e) => point(e, i)}
              onPointerMove={(e) => point(e, i)}
              onFocus={() => show(i, false)}
            >
              <b data-title>{shortName(each)}</b>
              <span>{summaryOf(each)}<small>{each.tech.slice(0, 4).join(", ")}</small></span>
            </Go>
          </li>
        ))}
      </ul>
      {picture && (
        <Screen picture={picture} animate={shown.animate}>
          {/* The first frame resolves out of characters, then the recording takes over. */}
          {app.clip && (
            <div className="playing" key={app.slug} data-after={shown.animate || undefined}>
              <Preview
                app={app}
                paused={paused}
                onEnd={turns && apps.length > 1 ? () => {
                  setShown({ i: (shown.i + 1) % apps.length, animate: true });
                  return true;
                } : undefined}
              />
            </div>
          )}
        </Screen>
      )}
    </div>
  );
}
