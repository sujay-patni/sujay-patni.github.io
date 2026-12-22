"use client";

import { useLayoutEffect, useState, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { AnimatePresence, MotionConfig } from "framer-motion";
import WelcomeScreen from "./WelcomeScreen";
import { applyTheme, getStoredTheme } from "../lib/theme";
import "./classic.css";

const seenKey = "terminal-welcome-seen-session-v1";

function shouldWelcome() {
  if (
    window.location.pathname !== "/" ||
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  )
    return false;
  try {
    return sessionStorage.getItem(seenKey) !== "true";
  } catch {
    return false;
  }
}

export default function ClassicFrame({ children }: { children: ReactNode }) {
  const home = usePathname() === "/";
  // The static home page includes the welcome. CSS keeps it hidden unless the
  // boot script, or the effect below, marks it as due.
  const [welcome, setWelcome] = useState<"pending" | "shown" | "done">("pending");
  useLayoutEffect(() => {
    applyTheme(getStoredTheme());
    const root = document.documentElement;
    const due = shouldWelcome();
    if (due) root.dataset.welcome = "live";
    else delete root.dataset.welcome;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setWelcome(due ? "shown" : "done");
    delete root.dataset.hold;
  }, []);

  function dismiss() {
    setWelcome("done");
    try {
      sessionStorage.setItem(seenKey, "true");
    } catch {
      // Continue even if the browser disallows storage.
    }
  }

  return (
    <MotionConfig reducedMotion="user">
      <div data-layout="classic" className="classic-terminal terminal-readable flex h-dvh w-screen flex-col bg-[var(--t-bg)] text-[var(--t-text)] overflow-hidden">
        <AnimatePresence onExitComplete={() => delete document.documentElement.dataset.welcome}>
          {home && welcome !== "done" && <WelcomeScreen key="welcome" onComplete={dismiss} />}
        </AnimatePresence>
        <div inert={welcome === "shown"} className="flex-1 flex min-h-0 flex-col">
          {children}
        </div>
      </div>
    </MotionConfig>
  );
}
