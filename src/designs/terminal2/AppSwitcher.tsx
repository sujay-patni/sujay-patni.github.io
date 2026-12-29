"use client";

import { useEffect, useState } from "react";
import { getProjectRoute } from "@/lib/routes";
import type { ProjectItem } from "@/types/portfolio";
import AppForm from "./AppForm";
import { Launcher } from "./AppStories";
import { Go, shortName, summaryOf } from "./parts";

// The app on show, kept so that Back from a project returns to it.
let last: string | undefined;

/** The apps on narrow and touch screens: swipe the object, or tap an icon. */
export default function AppSwitcher({ apps, paused }: { apps: ProjectItem[]; paused: boolean }) {
  const [at, setAt] = useState(() => Math.max(0, apps.findIndex((app) => app.slug === last)));
  useEffect(() => { last = apps[at]?.slug; }, [apps, at]);
  return (
    <div className="switcher">
      <Launcher apps={apps} open={at} onOpen={setAt} />
      <AppForm apps={apps} at={at} paused={paused} onStep={(by) => setAt((now) => (now + by + apps.length) % apps.length)} />
      {/* All of them keep their place, so the page below doesn't move. */}
      <ul>
        {apps.map((app, i) => (
          <li key={app.slug} data-current={i === at || undefined}>
            <h3>{shortName(app)}</h3>
            <p>{summaryOf(app)}</p>
            <Go className="on" href={getProjectRoute(app.slug)}>Open {shortName(app)}</Go>
          </li>
        ))}
      </ul>
    </div>
  );
}
