"use client";

import { usePathname } from "next/navigation";
import { useEffect, useEffectEvent, useRef, useState } from "react";
import { showDesignMenu } from "@/components/Signature";
import { usePortfolioData } from "@/lib/portfolio-data";
import { getProjectRoute } from "@/lib/routes";
import { byRank, Go, shortCompany, shortName, summaryOf } from "./parts";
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
  ["gravity", "Drop my name to the floor. It climbs back up"],
  ["blackhole", "Pull my name into orbit around the pointer"],
  ["help", "See this list"],
];
const PATHS: Record<string, string> = {
  home: "/", cd: "/", experience: "/experience/", exp: "/experience/", timeline: "/experience/",
  about: "/whoami/", whoami: "/whoami/", skills: "/skills/", sk: "/skills/",
  education: "/education/", edu: "/education/", publications: "/publications/", pubs: "/publications/", pub: "/publications/",
  help: "/help/", contact: "#contact",
};

// Words that start a command but have no page of their own.
const VERBS = new Set(["projects", "project", "proj", "pj", "open", "theme", "themes", "design", "designs", "resume", "clear", "gravity", "blackhole"]);

const OPEN = "t2:dock";
/** Opens the command line from anywhere, such as the phone's bar. */
export const openDock = () => window.dispatchEvent(new Event(OPEN));

interface Entry { name: string; hint: string; kind: string; run: () => void; also?: string }
/** How well a text answers what was typed: its start, then a word's start, then letters in order. 0 is no match. */
function score(text: string, typed: string) {
  const t = text.toLowerCase();
  if (t.startsWith(typed)) return 4;
  if (t.split(/[\s/,.-]+/).some((word) => word.startsWith(typed))) return 3;
  if (typed.length > 2 && t.includes(typed)) return 2;
  let at = -1;
  return typed.length > 1 && t.length < 24 && [...typed].every((c) => (at = t.indexOf(c, at + 1)) >= 0) ? 1 : 0;
}

/** The working command line along the bottom of the page. */
export default function Dock({ children }: { children: React.ReactNode }) {
  const { projects, config, experience } = usePortfolioData();
  const go = useGo();
  const input = useRef<HTMLInputElement>(null);
  const [reply, setReply] = useState("");
  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState("");
  const [pick, setPick] = useState(0);
  const box = useRef<HTMLDivElement>(null);
  const pathname = usePathname();
  const past = useRef<string[]>([]), at = useRef(0);

  useEffect(() => {
    const show = () => {
      // Drawn first, because a hidden field can't take the focus.
      box.current?.setAttribute("data-open", "");
      setOpen(true);
      input.current?.focus();
    };
    function onKey(e: KeyboardEvent) {
      const el = e.target as HTMLElement, chord = (e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k";
      if (document.querySelector("dialog[open]")) return;
      if (!chord && (e.key !== "/" || e.metaKey || e.ctrlKey || e.altKey || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName))) return;
      e.preventDefault();
      show();
    }
    const away = (e: PointerEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false); };
    window.addEventListener("keydown", onKey);
    window.addEventListener(OPEN, show);
    window.addEventListener("pointerdown", away);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener(OPEN, show);
      window.removeEventListener("pointerdown", away);
    };
  }, []);
  function close() {
    setOpen(false);
    setTyped("");
    setPick(0);
    if (input.current) input.current.value = "";
    input.current?.blur();
  }

  function run(raw: string) {
    const [name, ...rest] = raw.toLowerCase().split(/\s+/), arg = rest.join(" ");
    setReply("");
    if (name === "clear") return;
    if (name === "gravity" || name === "blackhole") {
      // These act on the large name, so they start from the top of the home page.
      const away = window.location.pathname !== "/";
      if (away) go("/");
      else window.scrollTo({ top: 0, behavior: "instant" });
      window.setTimeout(() => window.dispatchEvent(new CustomEvent("t2:force", { detail: name })), away ? 1300 : 120);
      return;
    }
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

  const ranked = byRank(projects), apps = ranked.filter((p) => p.category === "product"), tools = ranked.filter((p) => p.category !== "product");
  const entries: Entry[] = [
    ...ranked.map((p) => ({ name: shortName(p), hint: summaryOf(p), kind: "project", also: p.tech.join(" "), run: () => go(getProjectRoute(p.slug)) })),
    ...COMMANDS.filter(([c]) => c !== "theme" && c !== "design").map(([c, does]) => ({ name: c, hint: does.split(". ")[0], kind: c === "gravity" || c === "blackhole" ? "effect" : "page", run: () => run(c) })),
    ...["skills", "education", "publications"].map((c) => ({ name: c, hint: "Part of About", kind: "page", run: () => run(c) })),
    ...experience.map((job, i) => ({ name: shortCompany(job.company), hint: `${job.role}, ${job.period}`, kind: "role", run: () => go(`/experience/${i + 1}/`) })),
    ...THEMES.map((t) => ({ name: `theme ${t.id}`, hint: "Change the colors", kind: "theme", run: () => run(`theme ${t.id}`) })),
    { name: "design", hint: "Switch to another design", kind: "theme", run: () => run("design") },
  ];
  const word = typed.trim().toLowerCase();
  const found = !word ? [] : entries
    .map((entry) => ({ entry, s: score(entry.name, word) * 2 || (word.length > 2 && score(entry.also ?? "", word) > 2 ? 1 : 0) }))
    .filter(({ s }) => s)
    .sort((a, b) => b.s - a.s)
    .slice(0, 6)
    .map(({ entry }) => entry);
  const choose = (entry: Entry) => { close(); entry.run(); };
  // With nothing typed, the command line shows the whole site.
  const map: { name: string; href: string; here: string; leaves: { name: string; href: string }[] }[] = [
    { name: "projects", href: "/projects/", here: "/projects/", leaves: [...apps, ...tools].map((p) => ({ name: shortName(p), href: getProjectRoute(p.slug) })) },
    { name: "experience", href: "/experience/", here: "/experience/", leaves: experience.map((job, i) => ({ name: shortCompany(job.company), href: `/experience/${i + 1}/` })).filter((leaf, i, all) => all.findIndex((l) => l.name === leaf.name) === i) },
    { name: "about", href: "/whoami/", here: "/whoami/", leaves: ["skills", "education", "publications"].map((name) => ({ name, href: `/${name}/` })) },
  ];

  return (
    <div className="dock" ref={box} data-open={open || undefined}>
      {open && (
        <div className="panel">
          {word ? (
            <ul id="t2-found" role="listbox" aria-label="Results">
              {found.map((entry, i) => (
                <li key={entry.kind + entry.name + entry.hint} id={`t2-found-${i}`} role="option" aria-selected={i === pick} onPointerMove={() => setPick(i)} onClick={() => choose(entry)}>
                  <b>{entry.name}</b><span>{entry.hint}</span><small>{entry.kind}</small>
                </li>
              ))}
              {!found.length && <li className="none">Nothing here is called {typed.trim()}.</li>}
            </ul>
          ) : (
            <nav aria-label="Site map" onClick={(e) => (e.target as HTMLElement).closest("a") && close()}>
              <ul className="tree">
                <li><Go href="/" aria-current={pathname === "/" ? "page" : undefined}>~</Go></li>
                {map.map(({ name, href, here, leaves }) => (
                  <li key={name}>
                    <Go href={href} aria-current={pathname === here ? "page" : undefined}>{name}</Go>
                    <span>{leaves.map((leaf) => <Go key={leaf.href} href={leaf.href} aria-current={pathname === leaf.href ? "page" : undefined}>{leaf.name}</Go>)}</span>
                  </li>
                ))}
                <li><Go href="#contact">contact</Go></li>
                <li><Go href="/help/" aria-current={pathname === "/help/" ? "page" : undefined}>help</Go><span>every command</span></li>
              </ul>
            </nav>
          )}
        </div>
      )}
      <output htmlFor="t2-command">{reply}</output>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const raw = input.current!.value.trim();
          input.current!.value = "";
          const entry = found[pick];
          close();
          if (!raw) return;
          past.current.push(raw);
          at.current = past.current.length;
          // A command, such as "theme nord", runs as typed. Anything else opens the marked result.
          const first = raw.toLowerCase().split(/\s+/)[0];
          if (entry && !PATHS[first] && !VERBS.has(first)) entry.run();
          else run(raw);
        }}
      >
        <label htmlFor="t2-command"><span aria-hidden="true">$</span><span className="sr-only">Command</span></label>
        <input
          id="t2-command"
          ref={input}
          placeholder="Search or type a command…"
          role="combobox"
          aria-expanded={open && !!word}
          aria-controls="t2-found"
          aria-activedescendant={open && found[pick] ? `t2-found-${pick}` : undefined}
          onFocus={() => setOpen(true)}
          onChange={(e) => { setTyped(e.target.value); setPick(0); setReply(""); setOpen(true); }}
          autoComplete="off"
          autoCapitalize="off"
          spellCheck={false}
          onKeyDown={(e) => {
            const field = e.currentTarget, move = { ArrowUp: -1, ArrowDown: 1 }[e.key];
            if (e.key === "Escape") {
              setReply("");
              close();
            } else if (move && found.length) {
              e.preventDefault();
              setPick((pick + move + found.length) % found.length);
            } else if (move) {
              e.preventDefault();
              at.current = Math.max(0, Math.min(past.current.length, at.current + move));
              field.value = past.current[at.current] ?? "";
            } else if (e.key === "Tab" && field.value && !e.shiftKey) {
              const match = COMMANDS.filter(([c]) => c.startsWith(field.value.toLowerCase()));
              if (match.length === 1 && match[0][0] !== field.value) {
                e.preventDefault();
                field.value = match[0][0];
                setTyped(field.value);
              }
            }
          }}
        />
        <button type="button" className="shut" onClick={close}>Close</button>
        {children}
      </form>
    </div>
  );
}
