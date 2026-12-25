"use client";

import { useEffect, useRef, useState } from "react";
import github from "../../../public/github-data.json";

const days = github.weeks.flat();
const mark = (n: number) => (n ? Math.min(n, 35).toString(36).toUpperCase() : "·");
const longDate = (date: string) =>
  new Date(`${date}T00:00:00`).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric" });

/** A year of GitHub activity, one character per day. */
export default function Year() {
  const [day, setDay] = useState<number | null>(null);
  const grid = useRef<HTMLDivElement>(null);
  // One pass of light runs over the days when they first come into view.
  useEffect(() => {
    const el = grid.current;
    if (!el) return;
    const watching = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      el.dataset.shown = "";
      watching.disconnect();
    }, { threshold: 0.5 });
    watching.observe(el);
    return () => watching.disconnect();
  }, []);
  return (
    <section id="year">
      <h2 className="tally">
        <b>{github.totalContributionsAllTime.toLocaleString("en-US")}</b> GitHub contributions
      </h2>
      <p className="past">{github.totalContributions.toLocaleString("en-US")} in the past year</p>
      <div
        ref={grid}
        className="year"
        role="img"
        aria-label={`Daily GitHub contributions from ${longDate(days[0].date)} to ${longDate(days[days.length - 1].date)}`}
        onPointerOver={(e) => {
          const i = (e.target as HTMLElement).dataset.i;
          if (i) setDay(Number(i));
        }}
        onPointerLeave={() => setDay(null)}
      >
        {days.map(({ date, count }, i) => (
          <i key={date} data-i={i} style={{ opacity: count ? Math.min(1, 0.38 + count / 32) : 0.3, animationDelay: `${Math.floor(i / 7) * 22}ms` }}>{mark(count)}</i>
        ))}
      </div>
      <p className="note">
        {day === null ? (
          <>
            <span className="whole">
              Each character is one day on GitHub, and the character is the count. After 9 it continues with A for 10, B
              for 11, up to Z for 35 or more.
            </span>
            <span className="half">The last six months, one character a day. It is the day’s count, with A for 10 up to Z for 35 or more.</span>
          </>
        ) : (
          `${days[day].count} ${days[day].count === 1 ? "contribution" : "contributions"} on ${longDate(days[day].date)}`
        )}
      </p>
    </section>
  );
}
