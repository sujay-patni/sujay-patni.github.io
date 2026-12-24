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
  { slug: "vault", ask: "What is the bank password?", answer: "I can’t see that. Vault doesn’t connect to Doorbell, so no agent can read it.", refused: true },
];
const HOP = 520;

function Icon({ app }: { app: ProjectItem }) {
  // eslint-disable-next-line @next/next/no-img-element -- a small icon
  return app.logo ? <img className="icon" src={app.logo} alt="" width={48} height={48} /> : null;
}

/** A question travels from an AI agent through Doorbell to an app, and the answer comes back. */
export default function AskDemo({ apps }: { apps: ProjectItem[] }) {
  const [picked, setPicked] = useState(0);
  // 0: asked, 1: at Doorbell, 2: at the app, 3: answered.
  const [step, setStep] = useState(3);
  const timers = useRef<number[]>([]);
  const stop = () => timers.current.forEach((id) => window.clearTimeout(id));
  useEffect(() => stop, []);

  const bell = apps.find((app) => app.slug === "doorbell");
  const asked = QUESTIONS.flatMap((q) => {
    const app = apps.find(({ slug }) => slug === q.slug);
    return app ? [{ ...q, app }] : [];
  });
  if (!bell || !asked.length) return null;
  const { app, ask, answer, refused } = asked[picked];

  function choose(i: number) {
    stop();
    setPicked(i);
    if (calm()) return setStep(3);
    setStep(0);
    timers.current = [1, 2, 3].map((n) => window.setTimeout(() => setStep(n), n * HOP));
  }

  return (
    <section id="ask">
      <div className="ask">
        <div>
          <h2>Ask my phone a question</h2>
          <p className="soft">AI agents can read from my apps, but only after I say yes. Try it with sample data.</p>
          <div className="questions">
            {asked.map((q, i) => (
              <button key={q.slug} type="button" aria-pressed={i === picked} onClick={() => choose(i)}>{q.ask}</button>
            ))}
          </div>
        </div>
        <div className="stage">
          <div className="talk">
            <p className="bubble">{ask}</p>
            <div className="hops" data-step={step} data-refused={refused || undefined}>
              <span>Claude</span><i /><span><Icon app={bell} /><b>{shortName(bell)}</b></span><i /><span><Icon app={app} /><b>{shortName(app)}</b></span>
            </div>
            <div role="status">
              {step === 3 && <p className="answer">{answer}<small>{refused ? "Not shared" : "Sample data, allowed by Doorbell"}</small></p>}
            </div>
          </div>
          <span className="handset" data-waiting={step < 3 || undefined}>
            {/* eslint-disable-next-line @next/next/no-img-element -- already small */}
            {app.clip && !refused && <img key={app.slug} src={app.clip.poster} alt={`${shortName(app)} with sample data`} width={app.clip.width} height={app.clip.height} loading="lazy" />}
            {refused && <span className="locked"><Icon app={app} />Locked</span>}
          </span>
        </div>
      </div>
    </section>
  );
}
