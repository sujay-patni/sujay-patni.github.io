"use client";

import { useRouter } from "next/navigation";
import { useCallback, type MouseEvent } from "react";
import { calm } from "./letters";

// Page changes use the browser's own view transitions. The new page calls
// arrived() once it has rendered; the timeout covers a page that never does.
let finish: (() => void) | undefined;
export function arrived() {
  finish?.();
  finish = undefined;
}

const NAME = "t2-name";

/** Opens an internal page. A title inside `from` morphs into the next page's title. */
export function useGo() {
  const router = useRouter();
  return useCallback((href: string, from?: Element | null) => {
    if (href.split("#")[0] === window.location.pathname || !document.startViewTransition || calm()) {
      router.push(href);
      return;
    }
    const title = from?.querySelector<HTMLElement>("[data-title]");
    if (title) {
      document.querySelectorAll<HTMLElement>(".t2-title").forEach((el) => (el.style.viewTransitionName = "none"));
      title.style.viewTransitionName = NAME;
    }
    const change = document.startViewTransition(() => new Promise<void>((resolve) => {
      finish = resolve;
      window.setTimeout(resolve, 900);
      router.push(href);
    }));
    // A skipped transition still changes the page, so there is nothing to report.
    change.ready.catch(() => {});
    change.finished.catch(() => {});
    change.updateCallbackDone.catch(() => {});
  }, [router]);
}

/** True for a plain left click, which the page handles itself. */
export function plainClick(e: MouseEvent) {
  return e.button === 0 && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey;
}
