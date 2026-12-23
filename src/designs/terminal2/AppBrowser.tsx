"use client";

import { useEffect, useLayoutEffect, useRef, useState, type PointerEvent, type ReactNode } from "react";
import { getProjectRoute } from "@/lib/routes";
import type { ProjectItem } from "@/types/portfolio";
import { calm } from "./letters";
import { Go, isShort, pictures, resized, Screen, shortName, summaryOf } from "./parts";

// The app on show, kept so that Back from a project returns to it.
let last: string | undefined;

/**
 * The apps with a live preview. With a mouse, pointing at an app in the list shows its
 * screen. On touch screens, visitors swipe the preview or tap a name, and one card opens the app.
 */
export default function AppBrowser({ apps, onPicture, children }: {
  apps: ProjectItem[];
  /** Shown under the list. */
  children?: ReactNode;
  onPicture?: (img: HTMLImageElement, frame: HTMLElement) => void;
}) {
  const [shown, setShown] = useState(() => ({ i: Math.max(0, apps.findIndex((app) => app.slug === last)), animate: false }));
  const reel = useRef<HTMLDivElement>(null);
  const start = useRef(shown.i);
  const picture = pictures(apps[shown.i])[0];
  const captions = [...new Set(apps.flatMap((app) => pictures(app)[0]?.alt ?? []))];

  useLayoutEffect(() => {
    const el = reel.current;
    if (el) el.scrollLeft = start.current * el.clientWidth;
  }, []);

  // Fetch the other screenshots once the page is idle, so switching is instant.
  useEffect(() => {
    const id = window.setTimeout(() => apps.forEach((app) => {
      const [first] = pictures(app);
      if (first) new Image().src = resized(first.src);
    }), 1500);
    return () => window.clearTimeout(id);
  }, [apps]);

  useEffect(() => { last = apps[shown.i]?.slug; }, [apps, shown.i]);

  const show = (i: number, animate: boolean) => setShown((now) => (now.i === i ? now : { i, animate }));
  /** Pointing at a row picks its app, except right at its edge, where a small movement would flip between two apps. */
  const point = (e: PointerEvent<HTMLElement>, i: number) => {
    if (e.pointerType !== "mouse") return;
    const { top, bottom } = e.currentTarget.getBoundingClientRect();
    if (Math.min(e.clientY - top, bottom - e.clientY) >= 6) show(i, true);
  };
  return (
    <div className="work">
      <div className="names" role="group" aria-label="Choose an app">
        {apps.map((app, i) => (
          <button
            key={app.slug}
            type="button"
            aria-pressed={i === shown.i}
            onClick={() => reel.current?.scrollTo({ left: i * reel.current.clientWidth, behavior: calm() ? "instant" : "smooth" })}
          >
            {shortName(app)}
          </button>
        ))}
      </div>
      <ul>
        {apps.map((app, i) => (
          <li key={app.slug} data-current={i === shown.i || undefined}>
            <Go
              href={getProjectRoute(app.slug)}
              data-current={i === shown.i || undefined}
              onPointerEnter={(e) => point(e, i)}
              onPointerMove={(e) => point(e, i)}
              onFocus={() => show(i, false)}
            >
              <b data-title>{shortName(app)}</b>
              <span>{summaryOf(app)}<small>{app.tech.slice(0, 4).join(", ")}</small></span>
              <span className="open">Open {shortName(app)}</span>
            </Go>
          </li>
        ))}
      </ul>
      {picture && (
        <Screen picture={picture} captions={captions} animate={shown.animate} onPicture={onPicture}>
          <div
            className="reel"
            ref={reel}
            onScroll={(e) => {
              const { scrollLeft, clientWidth } = e.currentTarget;
              const i = clientWidth ? Math.round(scrollLeft / clientWidth) : -1;
              if (apps[i]) show(i, false);
            }}
          >
            {apps.map((app) => {
              const [first] = pictures(app);
              return (
                <div key={app.slug}>
                  {/* eslint-disable-next-line @next/next/no-img-element -- already resized */}
                  {first && <img src={resized(first.src)} alt={first.alt ?? "App screenshot"} data-short={isShort(first)} loading="lazy" draggable={false} />}
                </div>
              );
            })}
          </div>
        </Screen>
      )}
      {children}
    </div>
  );
}
