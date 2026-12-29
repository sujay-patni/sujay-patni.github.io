"use client";

import { useEffect, useState, type PointerEvent } from "react";
import { getProjectRoute } from "@/lib/routes";
import type { ProjectItem } from "@/types/portfolio";
import AppForm from "./AppForm";
import { Go, shortName, summaryOf } from "./parts";

// The app on show, kept so that Back from a project returns to it.
let last: string | undefined;

/**
 * All the apps in a list. Pointing at one turns the object beside the list into it.
 * Narrow and touch screens show AppSwitcher instead.
 */
export default function AppBrowser({ apps, paused }: { apps: ProjectItem[]; paused: boolean }) {
  const [shown, setShown] = useState(() => Math.max(0, apps.findIndex((app) => app.slug === last)));
  const app = apps[shown];
  useEffect(() => { last = apps[shown]?.slug; }, [apps, shown]);

  /** Pointing at a row picks its app, except right at its edge, where a small movement would flip between two apps. */
  const point = (e: PointerEvent<HTMLElement>, i: number) => {
    if (e.pointerType !== "mouse") return;
    const { top, bottom } = e.currentTarget.getBoundingClientRect();
    if (Math.min(e.clientY - top, bottom - e.clientY) >= 6) setShown(i);
  };
  if (!app) return null;
  return (
    <div className="work">
      <ul>
        {apps.map((each, i) => (
          <li key={each.slug}>
            <Go
              href={getProjectRoute(each.slug)}
              data-current={i === shown || undefined}
              onPointerEnter={(e) => point(e, i)}
              onPointerMove={(e) => point(e, i)}
              onFocus={() => setShown(i)}
            >
              <b data-title>{shortName(each)}</b>
              <span>{summaryOf(each)}</span>
            </Go>
          </li>
        ))}
      </ul>
      <Go className="object" href={getProjectRoute(app.slug)} aria-label={`Open ${shortName(app)}`} tabIndex={-1}>
        <AppForm apps={apps} at={shown} paused={paused} />
        <small>{app.tech.slice(0, 4).join(", ")}</small>
      </Go>
    </div>
  );
}
