"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import { PortfolioDataProvider } from "@/lib/portfolio-data";
import HiddenA11yContent from "@/components/HiddenA11yContent";
import TerminalDesign from "@/designs/terminal/index";

const PersonalDesign = dynamic(() => import("@/designs/personal"));
const designs = {
  terminal: "Terminal",
  classic: "Classic Terminal",
  personal: "Personal",
} as const;
type Design = keyof typeof designs;
const key = "portfolio-design";
const siteKey = "portfolio-site-default";
const themeUrl =
  "https://raw.githubusercontent.com/sujay-patni/sujay-patni.github.io/portfolio-settings/theme.txt";
const manageUrl =
  "https://github.com/sujay-patni/sujay-patni.github.io/actions/workflows/theme.yml";

export type PortfolioView = {
  initialPage?: "home" | "projects";
  initialProjectSlug?: string;
};

function valid(value: unknown): value is Design {
  return typeof value === "string" && Object.hasOwn(designs, value);
}

function preference(storageKey: string) {
  try {
    const value = localStorage.getItem(storageKey);
    return valid(value) ? value : null;
  } catch {
    return null;
  }
}

export default function PortfolioShell(props: PortfolioView) {
  const [choice, setChoice] = useState<Design | null>(null);
  const [fallback, setFallback] = useState<Design>("terminal");
  const dialog = useRef<HTMLDialogElement>(null);
  const design = choice ?? fallback;

  useEffect(() => {
    function sync() {
      setChoice(preference(key));
      setFallback(preference(siteKey) ?? "terminal");
    }
    sync();
    const controller = new AbortController();
    // Share one CDN URL per minute. Keep the static page usable during the read.
    const minute = Math.floor(Date.now() / 60000);
    const timeout = window.setTimeout(() => controller.abort(), 4000);
    fetch(themeUrl + "?v=" + minute, {
      credentials: "omit",
      referrerPolicy: "no-referrer",
      signal: controller.signal,
    })
      .then((r) => (r.ok ? r.text() : null))
      .then((text) => {
        const value = text?.trim();
        if (controller.signal.aborted || !valid(value)) return;
        setFallback(value);
        try {
          localStorage.setItem(siteKey, value);
        } catch {
          // This visit can still use the fetched default.
        }
      })
      .catch(() => {
        // Retain the last valid default, or Terminal on a first visit.
      })
      .finally(() => window.clearTimeout(timeout));

    function open() {
      dialog.current?.showModal();
    }
    function shortcut(e: KeyboardEvent) {
      if (e.shiftKey && e.altKey && e.code === "KeyD") {
        e.preventDefault();
        open();
      }
    }
    window.addEventListener("storage", sync);
    window.addEventListener("portfolio:design", open);
    window.addEventListener("keydown", shortcut);
    return () => {
      window.clearTimeout(timeout);
      controller.abort();
      window.removeEventListener("storage", sync);
      window.removeEventListener("portfolio:design", open);
      window.removeEventListener("keydown", shortcut);
    };
  }, []);

  function choose(next: Design | null) {
    try {
      if (next) localStorage.setItem(key, next);
      else localStorage.removeItem(key);
    } catch {
      /* Keep the in-memory preference when storage is blocked. */
    }
    dialog.current?.close();
    setChoice(next);
  }

  return (
    <PortfolioDataProvider>
      {!props.initialPage && <HiddenA11yContent />}
      {design === "personal" ? (
        <PersonalDesign />
      ) : (
        <TerminalDesign
          key={design}
          {...props}
          classic={design === "classic"}
        />
      )}
      <dialog
        ref={dialog}
        className="appearance"
        aria-labelledby="appearance-title"
      >
        <form method="dialog">
          <h2 id="appearance-title">Appearance</h2>
          <button aria-label="Close">×</button>
        </form>
        {(Object.keys(designs) as Design[]).map((id) => (
          <button
            key={id}
            aria-pressed={design === id}
            onClick={() => choose(id)}
          >
            {designs[id]}
            {design === id && <span>✓</span>}
          </button>
        ))}
        {choice && (
          <button onClick={() => choose(null)}>Use site default</button>
        )}
        <a href={manageUrl} target="_blank" rel="noopener noreferrer">
          Manage site default on GitHub ↗
        </a>
      </dialog>
    </PortfolioDataProvider>
  );
}
