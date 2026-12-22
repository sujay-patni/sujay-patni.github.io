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
const settings = process.env.NEXT_PUBLIC_PORTFOLIO_SETTINGS_URL?.replace(
  /\/$/,
  "",
);

export type PortfolioView = {
  initialPage?: "home" | "projects";
  initialProjectSlug?: string;
};

function valid(value: unknown): value is Design {
  return typeof value === "string" && Object.hasOwn(designs, value);
}

function preference() {
  try {
    const value = localStorage.getItem(key);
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
    const sync = () => setChoice(preference());
    sync();
    const controller = new AbortController();
    if (settings) {
      fetch(settings + "/design", {
        cache: "no-store",
        signal: controller.signal,
      })
        .then((r) => (r.ok ? r.json() : null))
        .then((value) => {
          if (valid(value?.design)) setFallback(value.design);
        })
        .catch(() => {
          /* Offline visitors can still use Terminal. */
        });
    }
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
        {settings && <a href={settings + "/admin"}>Manage site default ↗</a>}
      </dialog>
    </PortfolioDataProvider>
  );
}
