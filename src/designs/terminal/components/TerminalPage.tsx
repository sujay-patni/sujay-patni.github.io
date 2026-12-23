"use client";

import React, { useReducer, useRef, useEffect, useLayoutEffect, useState, useSyncExternalStore } from "react";
import dynamic from "next/dynamic";
import { THEMES } from "../lib/theme";
import ThemesOutput from "./outputs/ThemesOutput";
import { showDesignMenu } from "@/components/Signature";
import { usePathname } from "next/navigation";
import { getCanonicalRoute, getProjectRoute, getProjectSlug } from "@/lib/routes";
import type { PortfolioView } from "@/components/PortfolioShell";
import type { TerminalState, TerminalAction, PageName } from "../types/terminal";
import { registry, initCommands, getCommandNames } from "../lib/commands";
import { TerminalNavProvider } from "../lib/nav-context";
import TerminalWindow from "./TerminalWindow";
import TerminalBody from "./TerminalBody";
import HistoryList from "./HistoryList";
import PromptRow from "./PromptRow";
import StatusBar from "./StatusBar";
import HomeOutput from "./outputs/HomeOutput";
import ExperienceOutput from "./outputs/ExperienceOutput";
import ExperienceDetailOutput from "./outputs/ExperienceDetailOutput";
import ProjectsOutput from "./outputs/ProjectsOutput";
import ProjectDetailOutput from "./outputs/ProjectDetailOutput";

const ClassicHome = dynamic(() => import("./outputs/ClassicHomeOutput"));
const ClassicFrame = dynamic(() => import("./ClassicFrame"));
type TerminalView = PortfolioView & { classic?: boolean };

function getPageOutput(page: PageName, classic = false): React.ReactNode {
  if (page === "home") return classic ? <ClassicHome /> : <HomeOutput />;
  if (page === "experience") return <ExperienceOutput />;
  if (page === "projects") return <ProjectsOutput />;
  return null;
}

function getDetailOutput(
  page: "experience" | "projects",
  entry: string
): React.ReactNode {
  if (page === "experience") return <ExperienceDetailOutput index={parseInt(entry, 10)} />;
  if (page === "projects") return <ProjectDetailOutput slug={getProjectSlug(entry)} />;
  return null;
}

const PAGE_COMMANDS = new Set(["home", "experience", "projects"]);
const ALIASES: Record<string, string> = {
  exp: "experience",
  edu: "education",
  proj: "projects",
  pj: "projects",
  sk: "skills",
  pubs: "publications",
  pub: "publications",
};
// `resume` and `contact` are intentionally NOT routed: they run as plain
// commands that append their output at the end of the terminal, without owning
// a URL or a standalone page.
const ROUTED_COMMANDS = new Set([
  ...PAGE_COMMANDS,
  "education",
  "help",
  "timeline",
  "whoami",
  "skills",
  "publications",
]);
function terminalReducer(state: TerminalState, action: TerminalAction): TerminalState {
  switch (action.type) {
    case "RUN_COMMAND":
      return { ...state, history: [...state.history, action.entry] };
    case "CLEAR":
      return { ...state, history: [] };
    case "NAVIGATE":
      return { ...state, currentPage: action.page, history: [action.entry] };
  }
}

const initialState: TerminalState = { history: [], currentPage: "home" };

// Home, experience and projects are visible in the static export, before any commands run.
function getInitialState({ initialPage, initialDetail, classic = false }: TerminalView): TerminalState {
  if (!initialPage) return initialState;

  const command = initialDetail ? `${initialPage} ${initialDetail}` : initialPage;
  return {
    currentPage: initialPage,
    history: [{
      id: command,
      command,
      output: initialDetail && initialPage !== "home"
        ? getDetailOutput(initialPage, initialDetail)
        : getPageOutput(initialPage, classic),
    }],
  };
}

function tabComplete(current: string): string {
  const lower = current.toLowerCase().trim();
  if (!lower) return current;

  const names = getCommandNames();
  const matches = names.filter((n) => n.startsWith(lower));
  if (matches.length === 0) return current;
  if (matches.length === 1) return matches[0];

  // Longest common prefix
  const lcp = matches.reduce((acc, m) => {
    let i = 0;
    while (i < acc.length && i < m.length && acc[i] === m[i]) i++;
    return acc.slice(0, i);
  });
  return lcp;
}

function commandToPath(raw: string): string | null {
  const parts = raw.trim().toLowerCase().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return null;

  const name = ALIASES[parts[0]] ?? parts[0];
  const firstArg = parts[1];

  if (name === "home") return "/";
  if (name === "projects") {
    const slug = firstArg ? getProjectSlug(firstArg) : undefined;
    return firstArg && !slug ? null : getProjectRoute(slug);
  }
  if (name === "experience") {
    return firstArg && /^\d+$/.test(firstArg) ? `/experience/${firstArg}/` : "/experience/";
  }
  if (ROUTED_COMMANDS.has(name)) return `/${name}/`;

  return null;
}

function pathnameToCommand(pathname: string): string {
  const segments = pathname.split("/").filter(Boolean).map(decodeURIComponent);
  const [page, detail] = getCanonicalRoute(segments);

  if (!page || page === "home") return "home";
  if (page === "projects" || page === "experience") {
    return detail ? `${page} ${detail}` : page;
  }
  if (ROUTED_COMMANDS.has(page) || page === "resume") return page;

  return "home";
}

const subscribeNever = () => () => {};

export default function TerminalPage({ initialPage, initialDetail, classic = false }: TerminalView) {
  const pathname = usePathname();
  const [state, dispatch] = useReducer(terminalReducer, { initialPage, initialDetail, classic }, getInitialState);
  const [inputValue, setInputValue] = useState("");
  const hydrated = useSyncExternalStore(subscribeNever, () => true, () => false);
  const bodyRef = useRef<HTMLDivElement>(null);
  const navigatedRef = useRef(false);
  // Bumped whenever the screen is replaced, so late command output is dropped.
  const screenRef = useRef(0);
  const shouldScrollToBottomRef = useRef(false);
  const lastAppliedRouteRef = useRef<string | null>(
    initialPage && initialDetail ? `${initialPage} ${initialDetail}` : initialPage ?? null,
  );

  // Warm the less common commands once the page is idle. Running one sooner
  // loads them on demand.
  useEffect(() => {
    const load = () => void initCommands().catch(() => {});
    if (typeof window.requestIdleCallback === "function") {
      const id = window.requestIdleCallback(load, { timeout: 3000 });
      return () => window.cancelIdleCallback(id);
    }
    const id = window.setTimeout(load, 1500);
    return () => window.clearTimeout(id);
  }, []);

  // Ctrl+L clears the terminal, like a real shell. (Not Cmd+L — that's the
  // browser's address-bar shortcut.)
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (document.querySelector("dialog[open]")) return;
      if (e.ctrlKey && !e.metaKey && !e.altKey && e.key.toLowerCase() === "l") {
        e.preventDefault();
        screenRef.current++;
        navigatedRef.current = true;
        dispatch({ type: "CLEAR" });
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  // Scroll to top on page navigation, bottom only when appending command output.
  useLayoutEffect(() => {
    if (navigatedRef.current) {
      const body = bodyRef.current;
      body?.scrollTo({ top: 0, behavior: "instant" });
      requestAnimationFrame(() => {
        body?.scrollTo({ top: 0, behavior: "instant" });
        requestAnimationFrame(() => body?.scrollTo({ top: 0, behavior: "instant" }));
      });
      navigatedRef.current = false;
    } else if (shouldScrollToBottomRef.current) {
      shouldScrollToBottomRef.current = false;
      const body = bodyRef.current;
      if (body) {
        const toBottom = () => body.scrollTo({ top: body.scrollHeight, behavior: "smooth" });
        toBottom();
        // The appended output can still be growing (lazy data/fonts) when the
        // smooth scroll starts, leaving it short of the new entry. Re-assert once
        // layout settles so the chip is fully revealed on the first click.
        requestAnimationFrame(() => requestAnimationFrame(toBottom));
      }
    }
  }, [state.history]);

  // URL deep-link on boot and browser back/forward.
  useEffect(() => {
    const searchParams = new URLSearchParams(window.location.search);
    const routeCommand = searchParams.get("run") ?? pathnameToCommand(pathname);
    if (lastAppliedRouteRef.current === routeCommand) return;
    lastAppliedRouteRef.current = routeCommand;
    handleCommand(routeCommand, { updateUrl: false });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname]);

  useEffect(() => {
    function handlePopState() {
      const searchParams = new URLSearchParams(window.location.search);
      const routeCommand = searchParams.get("run") ?? pathnameToCommand(window.location.pathname);
      lastAppliedRouteRef.current = routeCommand;
      handleCommand(routeCommand, { updateUrl: false });
    }

    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function navigate(page: PageName, output: React.ReactNode) {
    screenRef.current++;
    navigatedRef.current = true;
    dispatch({
      type: "NAVIGATE",
      page,
      entry: { id: String(Date.now() + Math.random()), command: page, output },
    });
  }

  function handleCommand(raw: string, options: { updateUrl?: boolean } = {}) {
    const parts = raw.trim().split(/\s+/).filter(Boolean);
    if (parts.length === 0) return;
    const name = parts[0].toLowerCase();
    const args = parts.slice(1);
    const shouldUpdateUrl = options.updateUrl ?? true;

    if (name === "design" || (!classic && name === "themes")) {
      if (shouldUpdateUrl) showDesignMenu();
      return;
    }
    if (name === "clear") {
      screenRef.current++;
      navigatedRef.current = true;
      dispatch({ type: "CLEAR" });
      return;
    }

    const resolvedName = ALIASES[name] ?? name;
    const routedPath = shouldUpdateUrl ? commandToPath(raw) : null;

    if (routedPath && routedPath !== window.location.pathname) {
      lastAppliedRouteRef.current = pathnameToCommand(routedPath);
      window.history.pushState({ command: raw }, "", routedPath);
    }

    if (PAGE_COMMANDS.has(resolvedName)) {
      const noSubPages = resolvedName === "home";
      if (noSubPages || args.length === 0) {
        navigate(resolvedName as PageName, getPageOutput(resolvedName as PageName, classic));
      } else {
        navigate(
          resolvedName as "experience" | "projects",
          getDetailOutput(resolvedName as "experience" | "projects", args[0].toLowerCase())
        );
      }
      return;
    }

    if (classic && name === "themes") {
      append(raw, <ThemesOutput applyNow={THEMES.find((t) => t.id === args[0])?.id} />);
      return;
    }

    const screen = screenRef.current;
    initCommands().then(
      () => {
        if (screenRef.current !== screen) return;
        const def = registry.get(name);
        append(raw, def ? def.run(args) : registry.get("__notfound__")?.run([name]));
      },
      () => {
        if (screenRef.current !== screen) return;
        append(raw, <p className="terminal-code text-[var(--t-error,var(--t-danger))]">Could not load this command. Check your connection and try again.</p>);
      },
    );
  }

  function append(raw: string, output: React.ReactNode) {
    shouldScrollToBottomRef.current = true;
    dispatch({
      type: "RUN_COMMAND",
      entry: { id: String(Date.now() + Math.random()), command: raw, output },
    });
  }

  const commandHistory = state.history
    .filter((e) => e.command)
    .map((e) => e.command);

  const content = (
    <TerminalWindow
        onCommand={handleCommand}
        disabled={!hydrated}
        activePage={state.currentPage}
    >
      <TerminalBody bodyRef={bodyRef}>
        <HistoryList entries={state.history} classic={classic} />
        {/* Spacer to push content up when history is short */}
        <div className="flex-1" />
      </TerminalBody>
      <PromptRow
        value={inputValue}
        onChange={setInputValue}
        onSubmit={handleCommand}
        onTabComplete={tabComplete}
        commandHistory={commandHistory}
        disabled={!hydrated}
      />
      <StatusBar />
    </TerminalWindow>
  );

  return (
    <TerminalNavProvider value={handleCommand}>
      {classic ? (
        <ClassicFrame>{content}</ClassicFrame>
      ) : (
        <div data-layout="terminal" className="terminal-modern terminal-readable flex-1 flex h-dvh w-screen flex-col bg-[var(--t-bg)] text-[var(--t-text)] overflow-hidden">
          {content}
        </div>
      )}
    </TerminalNavProvider>
  );
}
