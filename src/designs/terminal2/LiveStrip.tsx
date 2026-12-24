"use client";

import { useSyncExternalStore } from "react";
import { usePortfolioData } from "@/lib/portfolio-data";
import github from "../../../public/github-data.json";
import { setPalette, THEMES } from "./palette";
import { Go } from "./parts";

const ZONE = "Asia/Kolkata";
const time = () => new Date().toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: ZONE });

function everySecond(changed: () => void) {
  const id = window.setInterval(changed, 1000);
  return () => window.clearInterval(id);
}

function onPalette(changed: () => void) {
  const root = document.querySelector(".t2");
  if (!root) return () => {};
  const watching = new MutationObserver(changed);
  watching.observe(root, { attributes: true, attributeFilter: ["data-theme"] });
  return () => watching.disconnect();
}
const palette = () => document.querySelector(".t2")?.getAttribute("data-theme") ?? "";

/** Small facts that change, and the colors, which were hard to find before. */
export default function LiveStrip() {
  const { personal } = usePortfolioData();
  const now = useSyncExternalStore(everySecond, time, () => "--:--");
  const current = useSyncExternalStore(onPalette, palette, () => "");
  return (
    <div className="live">
      <p><small>Now in {personal.location.split(",")[0]}</small><b><time>{now}</time></b></p>
      <p>
        <small>GitHub, past year</small>
        <Go href="/whoami/#year">{github.totalContributions.toLocaleString("en-US")} contributions</Go>
      </p>
      <div role="group" aria-label="Colors">
        <small aria-hidden="true">Pick a color</small>
        <span className="dots">
          {THEMES.map(({ id }) => (
            <button key={id} type="button" data-theme={id} aria-label={id} title={id} aria-pressed={current === id} onClick={() => setPalette(id)} />
          ))}
        </span>
      </div>
    </div>
  );
}
