"use client";

import { useEffect, useState } from "react";
import { getProjectRoute } from "@/lib/routes";
import type { ProjectItem } from "@/types/portfolio";
import { Go, pictures, resized, Screen, shortName, summaryOf } from "./parts";

/** The list of apps with a live preview. Pointing at or focusing an app shows its screen. */
export default function AppBrowser({ apps, onPicture }: {
  apps: ProjectItem[];
  onPicture?: (img: HTMLImageElement, frame: HTMLElement) => void;
}) {
  const [shown, setShown] = useState({ i: 0, animate: false });
  const picture = pictures(apps[shown.i])[0];

  // Fetch the other screenshots once the page is idle, so switching is instant.
  useEffect(() => {
    const id = window.setTimeout(() => apps.forEach((app) => {
      const [first] = pictures(app);
      if (first) new Image().src = resized(first.src);
    }), 1500);
    return () => window.clearTimeout(id);
  }, [apps]);

  const show = (i: number, animate: boolean) => setShown((now) => (now.i === i ? now : { i, animate }));
  return (
    <div className="work">
      <ul>
        {apps.map((app, i) => (
          <li key={app.slug}>
            <Go
              href={getProjectRoute(app.slug)}
              data-current={i === shown.i || undefined}
              onPointerEnter={(e) => e.pointerType === "mouse" && show(i, true)}
              onFocus={() => show(i, false)}
            >
              <b data-title>{shortName(app)}</b>
              <span>{summaryOf(app)}</span>
            </Go>
          </li>
        ))}
      </ul>
      {picture && <Screen picture={picture} animate={shown.animate} onPicture={onPicture} />}
    </div>
  );
}
