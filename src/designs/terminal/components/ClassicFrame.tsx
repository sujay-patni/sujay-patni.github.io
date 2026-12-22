"use client";

import { useLayoutEffect, useState, type ReactNode } from "react";
import { AnimatePresence, MotionConfig } from "framer-motion";
import WelcomeScreen from "./WelcomeScreen";
import { applyTheme, getStoredTheme } from "../lib/theme";
import "./classic.css";

const seenKey = "terminal-welcome-seen-session-v1";

function shouldWelcome() {
  if (
    typeof window === "undefined" ||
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
  const [welcome, setWelcome] = useState(shouldWelcome);
  useLayoutEffect(() => {
    applyTheme(getStoredTheme());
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
      <div className="classic-terminal terminal-readable flex h-dvh w-screen flex-col bg-[var(--t-bg)] text-[var(--t-text)] overflow-hidden">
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
