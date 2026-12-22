"use client";

import { useLayoutEffect, useState, type ReactNode } from "react";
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
  // False in the static HTML. The boot script holds the page until this effect
  // applies the saved palette and decides whether to show the welcome.
  const [welcome, setWelcome] = useState(false);
  useLayoutEffect(() => {
    applyTheme(getStoredTheme());
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setWelcome(shouldWelcome());
    delete document.documentElement.dataset.hold;
  }, []);

  function dismiss() {
    setWelcome(false);
    try {
      sessionStorage.setItem(seenKey, "true");
    } catch {
      // Continue even if the browser disallows storage.
    }
  }

  return (
    <MotionConfig reducedMotion="user">
      <div data-layout="classic" className="classic-terminal terminal-readable flex h-dvh w-screen flex-col bg-[var(--t-bg)] text-[var(--t-text)] overflow-hidden">
        <AnimatePresence>
          {welcome && <WelcomeScreen key="welcome" onComplete={dismiss} />}
        </AnimatePresence>
        <div inert={welcome} className="flex-1 flex min-h-0 flex-col">
          {children}
        </div>
      </div>
    </MotionConfig>
  );
}
