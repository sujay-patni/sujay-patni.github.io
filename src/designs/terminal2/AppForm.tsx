"use client";

import { useEffect, useRef } from "react";
import type { ProjectItem } from "@/types/portfolio";
import { createForm, type FormView } from "./forms";
import { spelling } from "./letters";

/** The chosen app as an object made of the names of the tools that built it. A swipe turns it, then moves to the next app. */
export default function AppForm({ apps, at, paused, onStep }: { apps: ProjectItem[]; at: number; paused: boolean; onStep?: (by: number) => void }) {
  const canvas = useRef<HTMLCanvasElement>(null), view = useRef<FormView | null>(null), was = useRef(at);
  const from = useRef<number | null>(null);
  const app = apps[at];

  useEffect(() => {
    const el = canvas.current, root = el?.closest<HTMLElement>(".t2");
    if (!el || !root) return;
    const live = (view.current = createForm(el, root));
    return () => {
      live.destroy();
      view.current = null;
    };
  }, []);
  useEffect(() => {
    if (app) view.current?.show(app.slug ?? "", spelling(app.tech), at < was.current ? -1 : 1);
    was.current = at;
  }, [app, at]);
  useEffect(() => view.current?.pause(paused), [paused]);

  const end = (x: number) => {
    const moved = from.current === null ? 0 : x - from.current;
    from.current = null;
    view.current?.turn(0);
    if (Math.abs(moved) > 48) onStep?.(moved < 0 ? 1 : -1);
  };
  return (
    <canvas
      ref={canvas}
      className="form"
      aria-hidden="true"
      onTouchStart={(e) => { from.current = e.touches[0].clientX; view.current?.turn(0); }}
      onTouchMove={(e) => { if (from.current !== null) view.current?.turn(Math.max(-1, Math.min(1, (e.touches[0].clientX - from.current) / 140))); }}
      onTouchEnd={(e) => end(e.changedTouches[0].clientX)}
      onTouchCancel={() => { from.current = null; view.current?.turn(0); }}
    />
  );
}
