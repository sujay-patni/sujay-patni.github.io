"use client";

import { useEffect, useRef, useState } from "react";
import { usePortfolioData } from "@/lib/portfolio-data";
import { calm, face } from "./letters";
import { stackWords } from "./parts";

/** Time a request spends on each step, in ms. */
const HOP = 600;

/** The four steps of a request, with a line of characters that carries it from one to the next. */
export default function RequestDemo({ flow }: { flow: string[] }) {
  const fill = stackWords(usePortfolioData());
  const canvas = useRef<HTMLCanvasElement>(null);
  const play = useRef<() => void>(undefined);
  const timers = useRef<number[]>([]);
  const [step, setStep] = useState(-1);

  useEffect(() => {
    const el = canvas.current, root = el?.closest<HTMLElement>(".t2"), ctx = el?.getContext("2d");
    if (!el || !root || !ctx) return;
    const pending = timers, mono = face(root);
    let raf = 0, gone = false, sentAt = -1e9;
    let W = 0, H = 0, cw = 9, ch = 13, tall = false, accent = "", bright = "";
    let dots: { x: number; y: number; a: number; f: number; c: string }[] = [];

    function layout() {
      const dpr = Math.min(2, devicePixelRatio || 1), css = getComputedStyle(root!);
      W = el!.clientWidth; H = el!.clientHeight;
      if (gone || !W || !H) return;
      el!.width = W * dpr;
      el!.height = H * dpr;
      ctx!.setTransform(dpr, 0, 0, dpr, 0, 0);
      accent = css.getPropertyValue("--accent");
      bright = css.getPropertyValue("--text");
      tall = H > W;
      cw = innerWidth < 640 ? 6 : 9;
      ch = Math.round(cw * 1.45);
      const len = tall ? H : W, wide = tall ? W : H;
      dots = Array.from({ length: tall ? 700 : 1500 }, (_, i) => {
        // Two in five characters gather in a knot at each of the four steps.
        const f = i % 5 < 2 ? (((i * 7) % 4) + 0.5 + (Math.random() + Math.random() - 1) * 0.3) / 4 : Math.random();
        const near = Math.abs(((f * 4) % 1) - 0.5) * 2;
        const thick = wide * (0.07 + 0.36 * Math.exp(-near * near * 22));
        const side = (Math.random() + Math.random() - 1) * thick + Math.sin(f * Math.PI * 4) * wide * 0.1 + wide / 2;
        const [x, y] = tall ? [side, f * len] : [f * len, side];
        return { x: Math.round(x / cw) * cw, y: Math.round(y / ch) * ch, a: 0.45 + Math.random() * 0.5, f, c: fill[i % fill.length] };
      });
      draw(performance.now());
    }

    function draw(now: number) {
      const at = (now - sentAt) / (HOP * 4), swing = at > 0 && at < 1 ? Math.sin(at * Math.PI) * 4 : 0;
      ctx!.clearRect(0, 0, W, H);
      ctx!.font = `700 ${cw * 1.22}px ${mono}`;
      ctx!.textBaseline = "top";
      for (const { x, y, a, f, c } of dots) {
        const lit = at >= 0 && at <= 1.05 && Math.abs(f - at) < 0.045;
        const sway = Math.sin(f * 14 - now / 350) * swing;
        ctx!.globalAlpha = lit ? 1 : a;
        ctx!.fillStyle = lit ? bright : accent;
        ctx!.fillText(c, tall ? x + sway * 0.6 : x, tall ? y : y + sway);
      }
    }
    function frame(now: number) {
      draw(now);
      if (now - sentAt < HOP * 4 + 200) raf = requestAnimationFrame(frame);
    }
    play.current = () => {
      cancelAnimationFrame(raf);
      sentAt = performance.now();
      raf = requestAnimationFrame(frame);
    };

    void document.fonts.load(`700 12px ${mono}`).catch(() => {}).then(layout);
    const resizing = new ResizeObserver(layout), recolor = new MutationObserver(layout);
    resizing.observe(el);
    recolor.observe(root, { attributes: true, attributeFilter: ["data-theme"] });
    return () => {
      gone = true;
      cancelAnimationFrame(raf);
      resizing.disconnect();
      recolor.disconnect();
      pending.current.forEach((id) => window.clearTimeout(id));
    };
  }, [fill]);

  function send() {
    timers.current.forEach((id) => window.clearTimeout(id));
    if (calm()) return setStep(4);
    play.current?.();
    setStep(0);
    timers.current = [1, 2, 3, 4].map((n) => window.setTimeout(() => setStep(n), n * HOP));
  }

  return (
    <>
      <div className="row"><button type="button" className="act main" onClick={send}>Send a request</button></div>
      <div className="run">
        <canvas ref={canvas} className="wire" aria-hidden="true" />
        <ol className="path">
          {flow.map((text, i) => {
            const [who, ...does] = text.split(" ");
            return (
              <li key={text} data-state={step === i ? "now" : step > i ? "done" : undefined}>
                <b>{who}</b> {does.join(" ")}
              </li>
            );
          })}
        </ol>
        <p className="sr-only" role="status">{step === 4 ? "The request is complete." : ""}</p>
      </div>
    </>
  );
}
