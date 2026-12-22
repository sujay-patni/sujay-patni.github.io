"use client";

import dynamic from "next/dynamic";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { PortfolioDataProvider } from "@/lib/portfolio-data";
import HiddenA11yContent from "@/components/HiddenA11yContent";
import TerminalDesign from "@/designs/terminal/index";
import { builtDesign, designs, isDesign as valid, key, siteKey, themeUrl, type Design } from "@/lib/design";

const PersonalDesign = dynamic(() => import("@/designs/personal"));
const Terminal2Design = dynamic(() => import("@/designs/terminal2"));
const manageUrl =
  "https://github.com/sujay-patni/sujay-patni.github.io/actions/workflows/theme.yml";

type Saved = { choice: Design | null; fallback: Design };

export type PortfolioView = {
  initialPage?: "home" | "experience" | "projects";
  initialDetail?: string;
};

function preference(storageKey: string) {
  try {
    const value = localStorage.getItem(storageKey);
    return valid(value) ? value : null;
  } catch {
    return null;
  }
}

// Start downloading the visitor's own layout before React hydrates the page.
if (typeof window !== "undefined") {
  const wanted = preference(key) ?? preference(siteKey) ?? builtDesign;
  if (wanted === "terminal2") void import("@/designs/terminal2").catch(() => {});
  if (wanted === "personal") void import("@/designs/personal").catch(() => {});
  if (wanted === "classic") {
    void import("@/designs/terminal/components/ClassicFrame").catch(() => {});
    void import("@/designs/terminal/components/outputs/ClassicHomeOutput").catch(() => {});
  }
}

// Some page changes mount the shell again. Remembering the design avoids a render of
// the default one in between, which would lose the scroll position. Null on first load.
let remembered: Saved | null = null;

export default function PortfolioShell(props: PortfolioView) {
  // Null until the browser's saved values are read, to match the static HTML.
  const [saved, setSaved] = useState<Saved | null>(() => remembered);
  const choice = saved?.choice ?? null;
  // Read by the fetch below, which can finish before React applies the saved choice.
  const picked = useRef<Design | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const design = choice ?? saved?.fallback ?? builtDesign;

  // The boot script hides any layout that does not match this attribute.
  // Leave the script's value alone until the saved layout has rendered.
  useLayoutEffect(() => {
    remembered = saved;
    if (saved) document.documentElement.dataset.design = design;
  }, [saved, design]);

  // Switch to the saved layout before the browser paints the hydrated page.
  useLayoutEffect(() => {
    function sync() {
      picked.current = preference(key);
      setSaved({ choice: picked.current, fallback: preference(siteKey) ?? builtDesign });
    }
    sync();
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, []);

  useEffect(() => {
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
        setSaved({ choice: picked.current, fallback: value });
        try {
          localStorage.setItem(siteKey, value);
        } catch {
          // This visit can still use the fetched default.
        }
      })
      .catch(() => {
        // Retain the last valid default, or the built default on a first visit.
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
    window.addEventListener("portfolio:design", open);
    window.addEventListener("keydown", shortcut);
    return () => {
      window.clearTimeout(timeout);
      controller.abort();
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
    picked.current = next;
    setSaved((current) => ({ choice: next, fallback: current?.fallback ?? builtDesign }));
  }

  return (
    <PortfolioDataProvider>
      {!props.initialPage && design !== "terminal2" && <HiddenA11yContent />}
      {design === "terminal2" ? (
        <Terminal2Design />
      ) : design === "personal" ? (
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
