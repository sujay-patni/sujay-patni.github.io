"use client";

import { useEffect, useEffectEvent, useRef, useState } from "react";
import { showDesignMenu } from "@/components/Signature";
import { usePortfolioData } from "@/lib/portfolio-data";
import { getProjectRoute } from "@/lib/routes";
import { shortName } from "./parts";
import { useGo } from "./navigate";
import { setPalette, THEMES } from "./palette";

export const COMMANDS: [string, string][] = [
  ["home", "Go to the first page"],
  ["projects", "See every project. Add a name to open one"],
  ["experience", "See every role. Add a number to open one"],
  ["about", "Read my story, skills and education"],
  ["resume", "Open the PDF"],
  ["contact", "Go to my email and links"],
  ["theme", `Change the colors: ${THEMES.map((t) => t.id).join(", ")}`],
  ["design", "Switch to another design"],
  ["help", "See this list"],
];
const PATHS: Record<string, string> = {
  home: "/", cd: "/", experience: "/experience/", exp: "/experience/", timeline: "/experience/",
  about: "/whoami/", whoami: "/whoami/", skills: "/skills/", sk: "/skills/",
  education: "/education/", edu: "/education/", publications: "/publications/", pubs: "/publications/", pub: "/publications/",
  help: "/help/", contact: "#contact",
};

/** The working command line along the bottom of the page. */
export default function Dock({ children }: { children: React.ReactNode }) {
  const { projects, config, experience } = usePortfolioData();
  const go = useGo();
  const input = useRef<HTMLInputElement>(null);
  const [reply, setReply] = useState("");
  const past = useRef<string[]>([]), at = useRef(0);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      const el = e.target as HTMLElement;
      if (e.key !== "/" || e.metaKey || e.ctrlKey || e.altKey || document.querySelector("dialog[open]")) return;
      if (/^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName) || !input.current?.offsetParent) return;
      e.preventDefault();
      input.current.focus();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  function run(raw: string) {
    const [name, ...rest] = raw.toLowerCase().split(/\s+/), arg = rest.join(" ");
    setReply("");
    if (name === "clear") return;
    if (name === "design" || name === "designs") return showDesignMenu();
    if (name === "theme" || name === "themes") {
      const found = THEMES.find((t) => t.id === arg);
      if (found) setPalette(found.id);
      return setReply(found ? `Colors set to ${found.id}.` : `Type theme and one of these: ${THEMES.map((t) => t.id).join(", ")}`);
    }
    if (name === "resume") {
      if (config.resume_path) window.open(config.resume_path, "_blank", "noopener");
      else setReply("The resume isn’t available right now.");
      return;
    }
    const app = (text: string) => projects.find((p) => p.slug === text || shortName(p).toLowerCase() === text);
    if (["projects", "project", "proj", "pj", "open"].includes(name)) {
      const found = arg ? app(arg) : undefined;
      if (arg && !found) return setReply(`No project called ${arg}. Type projects to see them all.`);
      return go(getProjectRoute(found?.slug));
    }
    if (PATHS[name] === "/experience/" && arg) {
      if (!experience[Number(arg) - 1]) return setReply(`Choose a role from 1 to ${experience.length}.`);
      return go(`/experience/${Number(arg)}/`);
    }
    if (PATHS[name] === "#contact") return document.getElementById("contact")?.scrollIntoView();
    if (PATHS[name] === window.location.pathname) return window.scrollTo({ top: 0 });
    if (PATHS[name]) return go(PATHS[name]);
    const project = app(raw.toLowerCase());
    if (project) return go(getProjectRoute(project.slug));
    setReply(`No command called ${name}. Type help to see them all.`);
  }

  // Shared links such as /?run=projects work in every terminal design.
  const start = useEffectEvent((command: string) => {
    if (command === "resume" && config.resume_path) window.location.replace(config.resume_path);
    else run(command);
  });
  useEffect(() => {
    const command = new URLSearchParams(window.location.search).get("run")?.trim();
    if (!command) return;
    window.history.replaceState(null, "", window.location.pathname);
    start(command);
  }, []);

  return (
    <div className="dock">
      <output htmlFor="t2-command">{reply}</output>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const raw = input.current!.value.trim();
          input.current!.value = "";
          if (!raw) return;
          past.current.push(raw);
          at.current = past.current.length;
          run(raw);
        }}
      >
        <label htmlFor="t2-command"><span aria-hidden="true">$</span><span className="sr-only">Command</span></label>
        <input
          id="t2-command"
          ref={input}
          placeholder="Type a command, or press / to start…"
          autoComplete="off"
          autoCapitalize="off"
          spellCheck={false}
          onKeyDown={(e) => {
            const field = e.currentTarget, move = { ArrowUp: -1, ArrowDown: 1 }[e.key];
            if (e.key === "Escape") {
              setReply("");
              field.blur();
            } else if (move) {
              e.preventDefault();
              at.current = Math.max(0, Math.min(past.current.length, at.current + move));
              field.value = past.current[at.current] ?? "";
            } else if (e.key === "Tab" && field.value && !e.shiftKey) {
              const match = COMMANDS.filter(([c]) => c.startsWith(field.value.toLowerCase()));
              if (match.length === 1 && match[0][0] !== field.value) {
                e.preventDefault();
                field.value = match[0][0];
              }
            }
          }}
        />
        {children}
      </form>
    </div>
  );
}
