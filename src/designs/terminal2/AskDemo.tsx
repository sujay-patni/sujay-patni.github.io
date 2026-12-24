"use client";

import { useEffect, useRef, useState } from "react";
import type { ProjectItem } from "@/types/portfolio";
import { calm } from "./letters";
import { shortName } from "./parts";

/** Prepared answers. They match the made-up data in the recordings, and nothing is sent anywhere. */
const QUESTIONS = [
  { slug: "routine-manager", ask: "What is planned for today?", answer: "Four things: stretch for 10 minutes, water the plants, practise guitar and read a chapter." },
  { slug: "orbit", ask: "How much of the budget is left?", answer: "$485.30 of this month’s $600.00." },
  { slug: "quill", ask: "Which books are on the shelf?", answer: "Nine of them, including A Map of the Quiet Coast and Letters to the Moon." },
];
const HOP = 520;

/** Whether an app has a prepared question to show. */
export const asksAbout = (slug: string) => QUESTIONS.some((q) => q.slug === slug);

function Icon({ app }: { app: ProjectItem }) {
  // eslint-disable-next-line @next/next/no-img-element -- a small icon
  return app.logo ? <img className="icon" src={app.logo} alt="" width={48} height={48} /> : null;
}

/**
 * A recorded example of a question going from an AI agent through Doorbell to an app, and the answer coming back.
 * With `only`, it shows that one app's question.
 */
export default function AskDemo({ apps, only, title, intro }: { apps: ProjectItem[]; only?: string; title: string; intro: string }) {
  const [picked, setPicked] = useState(0);
  // 0: asked, 1: at Doorbell, 2: at the app, 3: answered.
  const [step, setStep] = useState(3);
  const timers = useRef<number[]>([]);
  const stop = () => timers.current.forEach((id) => window.clearTimeout(id));
  useEffect(() => stop, []);

  const bell = apps.find((app) => app.slug === "doorbell");
  const asked = QUESTIONS.filter((q) => !only || q.slug === only).flatMap((q) => {
    const app = apps.find(({ slug }) => slug === q.slug);
    return app ? [{ ...q, app }] : [];
  });
  if (!bell || !asked.length) return null;
  const { app, ask, answer } = asked[picked];

  function choose(i: number) {
    stop();
    setPicked(i);
    if (calm()) return setStep(3);
    setStep(0);
    timers.current = [1, 2, 3].map((n) => window.setTimeout(() => setStep(n), n * HOP));
  }

  return (
    <section className="ask">
      <div>
        <h2>{title}</h2>
        <p className="soft">{intro}</p>
        <div className="questions">
          {asked.map((q, i) => (
            <button key={q.slug} type="button" aria-pressed={asked.length > 1 ? i === picked : undefined} onClick={() => choose(i)}>
              {asked.length > 1 ? q.ask : "Play the example again"}
            </button>
          ))}
        </div>
      </div>
      <div className="stage">
        <div className="talk">
          <p className="bubble">{ask}</p>
          <div className="hops" data-step={step}>
            <span>Claude</span><i /><span><Icon app={bell} /><b>{shortName(bell)}</b></span><i /><span><Icon app={app} /><b>{shortName(app)}</b></span>
          </div>
          <div role="status">
            {step === 3 && <p className="answer">{answer}<small>Recorded with sample data on a test phone</small></p>}
          </div>
        </div>
        <span className="handset" data-waiting={step < 3 || undefined}>
          {/* eslint-disable-next-line @next/next/no-img-element -- already small */}
          {app.clip && <img key={app.slug} src={app.clip.poster} alt={`${shortName(app)} with sample data`} width={app.clip.width} height={app.clip.height} loading="lazy" />}
        </span>
      </div>
    </section>
  );
}
