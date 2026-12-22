"use client";

import { useState, useEffect, useRef } from "react";
import { usePortfolioData } from "@/lib/portfolio-data";

const CHAR_DELAY = 3;

// Module-level flag — persists across re-renders, resets only on page reload
let introHasAnimated = false;

export default function TypewriterIntro() {
  const { personal } = usePortfolioData();
  const intro = personal.tagline;

  // Capture at mount time so re-renders from parent don't change this value
  const willAnimate = useRef(!introHasAnimated);
  const [displayed, setDisplayed] = useState(() => (introHasAnimated ? intro : ""));
  const [done, setDone] = useState(() => introHasAnimated);
  const cancelled = useRef(false);

  useEffect(() => {
    if (!willAnimate.current) return;

    introHasAnimated = true;
    cancelled.current = false;

    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (prefersReduced) {
      setDisplayed(intro);
      setDone(true);
      return;
    }

    let i = 0;
    let timer: ReturnType<typeof setTimeout>;

    function tick() {
      if (cancelled.current) return;
      i++;
      setDisplayed(intro.slice(0, i));
      if (i < intro.length) {
        timer = setTimeout(tick, CHAR_DELAY);
      } else {
        setDone(true);
      }
    }

    timer = setTimeout(tick, 120);

    return () => {
      cancelled.current = true;
      clearTimeout(timer);
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Lay out the whole intro from the start and hide the untyped part, so the
  // panels below never move while it types.
  const typed = done ? intro.length : displayed.length;
  const paragraphs = intro.split("\n\n").map((text, index, all) => {
    const start = all.slice(0, index).reduce((sum, item) => sum + item.length + 2, 0);
    const count = Math.min(text.length, Math.max(0, typed - start));
    const active = !done && typed >= start && (index === all.length - 1 || typed < start + text.length + 2);
    return { text, count, active };
  });

  return (
    <div className="text-base sm:text-lg text-[var(--t-muted-1)] leading-relaxed mb-4 space-y-4 max-w-4xl">
      {paragraphs.map(({ text, count, active }, index) => (
        <p key={index}>
          {text.slice(0, count)}
          {active && (
            <span className="relative">
              <span className="cursor-blink absolute left-0.5 top-1/2 h-[13px] w-[7px] -translate-y-1/2 bg-[var(--t-accent)]" />
            </span>
          )}
          {count < text.length && <span className="invisible">{text.slice(count)}</span>}
        </p>
      ))}
    </div>
  );
}
