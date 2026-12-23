"use client";

import Link from "next/link";
import { useEffect, useLayoutEffect, useRef, useState, type ComponentProps, type ReactNode } from "react";
import { usePortfolioData } from "@/lib/portfolio-data";
import type { ContentBlock, PortfolioData, ProjectItem } from "@/types/portfolio";
import { calm, face, letters, spelling } from "./letters";
import { plainClick, useGo } from "./navigate";
import { luminance } from "./stream";

export { shortName, summaryOf } from "@/lib/project-names";

export type Picture = Extract<ContentBlock, { type: "image" }>;

/**
 * An internal link with the theme's page transition. Use it for links within a page
 * too: Next.js ignores Back to an entry that a plain "#section" link created.
 */
export function Go({ href, onClick, ...rest }: ComponentProps<typeof Link> & { href: string }) {
  const go = useGo();
  return (
    <Link
      {...rest}
      href={href}
      onClick={(e) => {
        onClick?.(e);
        if (e.defaultPrevented || href.startsWith("#") || !plainClick(e)) return;
        e.preventDefault();
        go(href, e.currentTarget);
      }}
    />
  );
}

export const shortCompany = (company: string) => company.split(" (")[0];
export const byRank = (projects: ProjectItem[]) => [...projects].sort((a, b) => (a.rank ?? 99) - (b.rank ?? 99));
export const pictures = (project?: ProjectItem) =>
  (project?.content?.filter((block) => block.type === "image") ?? []) as Picture[];

/** The smaller copy made by scripts/resize-screenshots.mjs. */
export function resized(src: string) {
  return src.replace(/^\/images\/projects\/([^/]+)\.(?:png|webp)$/, "/images/projects/resized/$1.view.webp");
}

/** The words that the theme's lettering is made of: the skills and project stacks in the data. */
export function stackWords({ skills, projects }: PortfolioData) {
  return spelling([...skills.flatMap((group) => group.items), ...projects.flatMap((p) => p.tech)]);
}

/** A page title drawn with characters. The real text stays available to screen readers and without scripts. */
export function CharTitle({ text }: { text: string }) {
  const data = usePortfolioData();
  const fill = stackWords(data);
  const canvas = useRef<HTMLCanvasElement>(null);
  const large = text.length <= 10;

  useLayoutEffect(() => {
    const el = canvas.current, root = el?.closest(".t2");
    if (!el || !root) return;
    let gone = false;
    const mono = face(root);
    function draw() {
      const w = el!.clientWidth, h = el!.clientHeight, dpr = Math.min(2, devicePixelRatio || 1);
      const ctx = el!.getContext("2d");
      if (gone || !ctx || !w || !h) return;
      el!.width = w * dpr;
      el!.height = h * dpr;
      ctx.scale(dpr, dpr);
      // Eleven cells across each letter keeps long titles readable on phones.
      const wide = Math.min(w, h * 0.92 * text.length);
      const cw = Math.min(7, Math.max(2.6, wide / text.length / 11)), ch = cw * 1.45;
      ctx.fillStyle = getComputedStyle(root!).getPropertyValue("--accent");
      ctx.font = `700 ${cw * 1.22}px ${mono}`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      letters(text.toUpperCase(), { x: 0, y: 0, w: wide, h }, cw, ch, `800 100px ${mono}`)
        .forEach(({ x, y }, i) => {
          ctx.globalAlpha = 0.16;
          ctx.fillRect(x, y, cw, ch);
          ctx.globalAlpha = 0.92;
          ctx.fillText(fill[i % fill.length], x + cw / 2, y + ch * 0.54);
        });
      el!.parentElement!.dataset.drawn = "";
    }
    const font = `800 40px ${mono}`;
    if (document.fonts.check(font)) draw();
    else void document.fonts.load(font).catch(() => {}).then(draw);
    const resizing = new ResizeObserver(draw), recolor = new MutationObserver(draw);
    resizing.observe(el);
    recolor.observe(root, { attributes: true, attributeFilter: ["data-theme"] });
    return () => {
      gone = true;
      resizing.disconnect();
      recolor.disconnect();
    };
  }, [text, fill]);

  if (!large) return <h1 className="t2-title plain">{text}</h1>;
  return (
    <h1 className="t2-title">
      <span>{text}</span>
      <canvas ref={canvas} aria-hidden="true" />
    </h1>
  );
}

/** A silent recording. It loads and plays only while on screen, and waits to be started when motion is reduced. */
export function Clip({ clip, name }: { clip: NonNullable<ProjectItem["clip"]>; name: string }) {
  const video = useRef<HTMLVideoElement>(null), wanted = useRef(true);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    const el = video.current;
    if (!el) return;
    wanted.current = !calm();
    const watching = new IntersectionObserver(([entry]) => {
      // A browser that saves power may refuse. The Play button still works.
      if (entry.isIntersecting && wanted.current) el.play().catch(() => {});
      else el.pause();
    }, { threshold: 0.25 });
    watching.observe(el);
    return () => watching.disconnect();
  }, []);

  function toggle() {
    const el = video.current;
    if (!el) return;
    wanted.current = el.paused;
    if (el.paused) el.play().catch(() => {});
    else el.pause();
  }
  return (
    <figure>
      <video
        ref={video} src={clip.src} poster={clip.poster} width={clip.width} height={clip.height}
        aria-label={`Screen recording of ${name}`} muted loop playsInline preload="none" data-first=""
        onClick={toggle} onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)}
      />
      <figcaption>
        Recorded with sample data.
        <button type="button" className="play" aria-label={`${playing ? "Pause" : "Play"} recording`} onClick={toggle}>{playing ? "Pause" : "Play"}</button>
      </figcaption>
    </figure>
  );
}

/** The part of an image that `object-fit: cover; object-position: top` shows. */
export function topCrop(img: HTMLImageElement, w: number, h: number): [number, number, number, number] {
  const scale = Math.max(w / img.naturalWidth, h / img.naturalHeight), sw = w / scale;
  return [(img.naturalWidth - sw) / 2, 0, sw, h / scale];
}

/** A phone screenshot. When the picture changes by pointer, it resolves out of characters. Children go inside the frame. */
export function Screen({ picture, animate, onPicture, children }: {
  picture: Picture;
  animate: boolean;
  onPicture?: (img: HTMLImageElement, frame: HTMLElement) => void;
  children?: ReactNode;
}) {
  const img = useRef<HTMLImageElement>(null), canvas = useRef<HTMLCanvasElement>(null), frame = useRef<HTMLDivElement>(null);
  const report = useRef(onPicture);
  useEffect(() => { report.current = onPicture; }, [onPicture]);
  const src = resized(picture.src);

  useEffect(() => {
    const image = img.current, overlay = canvas.current, box = frame.current;
    if (!image || !overlay || !box) return;
    let raf = 0, gone = false;
    function start() {
      if (gone || !image!.naturalWidth) return;
      report.current?.(image!, box!);
      const w = overlay!.clientWidth, h = overlay!.clientHeight, ctx = overlay!.getContext("2d");
      if (!animate || calm() || !ctx || !w) return;
      const dpr = Math.min(2, devicePixelRatio || 1), nx = Math.round(w / 7), ny = Math.round(h / 11), cw = w / nx, ch = h / ny;
      overlay!.width = w * dpr;
      overlay!.height = h * dpr;
      ctx.scale(dpr, dpr);
      const css = getComputedStyle(box!), bg = css.getPropertyValue("--bg"), accent = css.getPropertyValue("--accent");
      const light = luminance(image!, topCrop(image!, w, h), nx, ny), ramp = " .:-=+*#%@";
      const when = Array.from(light, (_, i) => (((i / nx) | 0) / ny) * 0.55 + Math.random() * 0.45);
      const t0 = performance.now();
      ctx.font = `700 9px ${face(box!)}`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      const step = (now: number) => {
        const p = Math.max(0, (now - t0) / 480), e = 1 - (1 - Math.min(1, p)) ** 2;
        ctx.clearRect(0, 0, w, h);
        if (p >= 1) return;
        light.forEach((v, i) => {
          if (when[i] <= e) return;
          const x = (i % nx) * cw, y = ((i / nx) | 0) * ch;
          ctx.globalAlpha = 1;
          ctx.fillStyle = bg;
          ctx.fillRect(x, y, cw + 1, ch + 1);
          ctx.globalAlpha = 0.3 + v * 0.7;
          ctx.fillStyle = accent;
          ctx.fillText(ramp[Math.min(9, (0.1 + v * 11) | 0)], x + cw / 2, y + ch / 2);
        });
        raf = requestAnimationFrame(step);
      };
      step(t0);
    }
    if (image.complete) start();
    else image.addEventListener("load", start, { once: true });
    return () => {
      gone = true;
      cancelAnimationFrame(raf);
      image.removeEventListener("load", start);
      overlay.width = 0;
    };
  }, [src, animate]);

  return (
    <figure className="screen">
      <div className="phone" ref={frame}>
        {/* eslint-disable-next-line @next/next/no-img-element -- drawn into a canvas, and already resized */}
        <img ref={img} src={src} alt={picture.alt ?? "App screenshot"} width={picture.width} height={picture.height} />
        <canvas ref={canvas} aria-hidden="true" />
        {children}
      </div>
      <figcaption>{picture.alt}</figcaption>
    </figure>
  );
}
