"use client";

import { useEffect, useEffectEvent, useLayoutEffect, useRef, useState, type CSSProperties, type PointerEvent, type ReactNode } from "react";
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

// How far a finger or the trackpad must travel to change the app, in pixels.
const SWIPE = 44;

/**
 * The apps on the home page, as a deck of phones. The front one is in use and the next one waits beside it.
 * Each phone and its words are placed by `--r`, their distance from the front, so a swipe moves them with the finger.
 */
export default function AppStories({ apps, paused, children }: { apps: ProjectItem[]; paused: boolean; children?: ReactNode }) {
  const [open, setOpen] = useState(() => Math.max(0, apps.findIndex((app) => app.slug === last)));
  // The app that was open, while it moves away.
  const [left, setLeft] = useState<number | null>(null);
  // The apps take turns, one recording each, until the visitor chooses one.
  const [turns, setTurns] = useState(true);
  const box = useRef<HTMLDivElement>(null);
  const grip = useRef<{ x: number; y: number; at: number; id: number; moving: boolean } | null>(null);
  const swiped = useRef(false);
  const lines = useLines(apps);
  const n = apps.length;
  /** Places from the front: 0 is in use, 1 waits beside it, and -1 has just left on the other side. */
  const from = (i: number) => {
    const r = (i - open + n) % n;
    if (r < 2) return r;
    // After a jump the old app leaves by the side, and the ones in between stay out of sight.
    if (left !== null) return i === left ? -1 : 2;
    return r === n - 1 ? -1 : 2;
  };
  /** Moves everything by part of a place while a finger is down. */
  const drag = (by: number) => box.current?.querySelectorAll<HTMLElement>("[data-i]").forEach((el) => el.style.setProperty("--r", String(from(Number(el.dataset.i)) + by)));

  useEffect(() => { last = apps[open]?.slug; }, [apps, open]);
  useLayoutEffect(() => drag(0));
  useLayoutEffect(() => { delete box.current?.dataset.way; }, [open]);

  useEffect(() => {
    if (left === null) return;
    const id = window.setTimeout(() => setLeft(null), 560);
    return () => window.clearTimeout(id);
  }, [left, open]);

  const show = (i: number) => {
    if (i === open) return;
    setLeft(open);
    setOpen(i);
  };
  const choose = (i: number) => {
    setTurns(false);
    show(i);
  };
  const step = (by: number) => choose((open + by + n) % n);

  function advance() {
    // Not while someone is at the icons or the words, or holds a phone.
    if (grip.current || box.current?.querySelector(":is(.launcher, .tales):hover, :focus-visible")) return false;
    show((open + 1) % n);
    return n > 1;
  }

  function down(e: PointerEvent<HTMLElement>) {
    swiped.current = false;
    const on = e.target as HTMLElement;
    // A mouse still selects the words, so it drags only the phones.
    if (n < 2 || !e.isPrimary || e.button || on.closest(".launcher") || (e.pointerType === "mouse" && !on.closest(".deck"))) return;
    grip.current = { x: e.clientX, y: e.clientY, at: e.timeStamp, id: e.pointerId, moving: false };
  }
  function move(e: PointerEvent<HTMLElement>) {
    const held = grip.current;
    if (!held || held.id !== e.pointerId) return;
    const dx = e.clientX - held.x;
    if (!held.moving) {
      if (Math.abs(dx) < 8 || Math.abs(dx) < Math.abs(e.clientY - held.y)) return;
      held.moving = true;
      e.currentTarget.setPointerCapture(e.pointerId);
      e.currentTarget.dataset.held = "";
      setTurns(false);
      setLeft(null);
    }
    const wide = box.current?.querySelector<HTMLElement>(".card")?.offsetWidth || 260;
    // The phone that is arriving passes over the one that is leaving.
    e.currentTarget.dataset.way = dx < 0 ? "next" : "back";
    drag(Math.max(-1, Math.min(1, dx / (wide * 1.05))));
  }
  function up(e: PointerEvent<HTMLElement>) {
    const held = grip.current;
    grip.current = null;
    if (!held?.moving) return;
    delete e.currentTarget.dataset.held;
    swiped.current = true;
    const dx = e.clientX - held.x, quick = Math.abs(dx) / Math.max(1, e.timeStamp - held.at) > 0.35;
    if (e.type === "pointerup" && (Math.abs(dx) > SWIPE * 1.5 || (quick && Math.abs(dx) > 18))) step(dx < 0 ? 1 : -1);
    else drag(0);
  }

  // Two fingers sideways on a trackpad. One swipe is one app, however long its momentum runs.
  const wheel = useEffectEvent((by: number) => step(by));
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    let sum = 0, spent = false, idle = 0;
    const roll = (e: WheelEvent) => {
      if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
      // Otherwise the browser goes back a page.
      e.preventDefault();
      window.clearTimeout(idle);
      idle = window.setTimeout(() => { sum = 0; spent = false; }, 110);
      sum += e.deltaX;
      if (spent || Math.abs(sum) < SWIPE) return;
      spent = true;
      wheel(sum > 0 ? 1 : -1);
    };
    el.addEventListener("wheel", roll, { passive: false });
    return () => {
      window.clearTimeout(idle);
      el.removeEventListener("wheel", roll);
    };
  }, []);

  if (!apps[open]) return null;
  const place = (i: number) => ({ "data-i": i, "data-r": from(i), style: { "--r": from(i) } as CSSProperties });
  return (
    <div
      className="stories"
      ref={box}
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={up}
      onPointerCancel={up}
      // The end of a swipe is not a click on what is under it.
      onClickCapture={(e) => {
        if (!swiped.current) return;
        swiped.current = false;
        e.preventDefault();
        e.stopPropagation();
      }}
    >
      <Launcher apps={apps} open={open} onOpen={choose} />
      <div className="tales">
        {apps.map((app, i) => (
          <div key={app.slug} className="tale" inert={i !== open} {...place(i)}>
            <h3>{shortName(app)}{lines[i]}</h3>
            <p>{summaryOf(app)}</p>
            <small>{app.tech.slice(0, 4).join(", ")}</small>
            <Go className="on" href={getProjectRoute(app.slug)} draggable={false}>Open {shortName(app)}</Go>
          </div>
        ))}
      </div>
      <div className="deck">
        {apps.map((app, i) => (
          <div key={app.slug} className="card" inert={from(i) !== 0 && from(i) !== 1} {...place(i)}>
            <Preview app={app} paused={paused || i !== open} onEnd={turns ? advance : undefined} />
            {from(i) === 1 && <button type="button" aria-label={`Show ${shortName(app)}`} onClick={() => choose(i)} />}
          </div>
        ))}
      </div>
      {children}
    </div>
  );
}
