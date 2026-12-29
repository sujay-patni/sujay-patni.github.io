"use client";

import { Martian_Mono } from "next/font/google";
import { usePathname } from "next/navigation";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import Signature from "@/components/Signature";
import { usePortfolioData } from "@/lib/portfolio-data";
import { getCanonicalRoute, getProjectSlug } from "@/lib/routes";
import { useAgentTools } from "./agent";
import Contact from "./Contact";
import { decodeHeadings } from "./decode";
import Dock, { COMMANDS, openDock } from "./Dock";
import Home from "./Home";
import { arrived } from "./navigate";
import { About, Experience, Help, Project, Projects } from "./pages";
import { restorePalette } from "./palette";
import { Go, stackWords } from "./parts";
import { createStream, type Stream } from "./stream";
import "./terminal2.css";

// Not preloaded, so the other designs never download it.
const martian = Martian_Mono({ subsets: ["latin"], axes: ["wdth"], variable: "--t2-mono", preload: false });

// Add a tab here when a new section, such as Writing, has a page.
const TABS = [
  { href: "/projects/", label: "Projects", pages: ["projects"] },
  { href: "/experience/", label: "Experience", pages: ["experience", "timeline"] },
  { href: "/whoami/", label: "About", pages: ["whoami", "skills", "education", "publications"] },
];
// Older addresses that now open part of the About page.
const PARTS = ["skills", "education", "publications"];

// Remembered while the visitor moves between pages.
let stayPaused = false;

const SEEN = "terminal2-intro-seen";

/** The name forms from falling characters only on the first visit to the home page in a session. */
function firstVisit() {
  try {
    const first = !sessionStorage.getItem(SEEN);
    sessionStorage.setItem(SEEN, "true");
    return first;
  } catch {
    return true;
  }
}

// Text that the falling characters stay dim behind, so it reads clearly.
const QUIET = ".say > *, .top > *, main :is(p, h2, h3, dl, ol, ul, .year, .stage, .launcher, .object, .switcher > .form, .tales, small), .contact > *";

function Page({ page, detail, paused }: { page: string; detail?: string; paused: boolean }) {
  if (page === "home") return <Home paused={paused} />;
  if (page === "projects") return detail ? <Project slug={getProjectSlug(detail) ?? detail} /> : <Projects paused={paused} />;
  if (page === "experience" || page === "timeline") return <Experience entry={detail} />;
  if (page === "help") return <Help commands={COMMANDS} />;
  return <About />;
}

export default function Terminal2() {
  const pathname = usePathname();
  const [page = "home", detail] = getCanonicalRoute(pathname.split("/").filter(Boolean));
  const data = usePortfolioData();
  const { personal, config } = data;
  const fill = stackWords(data);
  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const stream = useRef<Stream | null>(null);
  useAgentTools();
  const [menu, setMenu] = useState(false);
  const [paused, setPaused] = useState(stayPaused);
  // The home page opens with the name in large letters, so the bar shows it only after those scroll away.
  const [passed, setPassed] = useState(false);
  // Opening a role changes the address, not the page.
  const screen = page === "experience" ? page : pathname;

  useLayoutEffect(() => {
    if (root.current) restorePalette(root.current);
    // Tells Next.js to open pages at the top at once. Links within a page still scroll smoothly.
    document.documentElement.dataset.scrollBehavior = "smooth";
  }, []);
  useLayoutEffect(() => {
    if (page === "experience" && detail) document.getElementById(`role-${detail}`)?.scrollIntoView({ behavior: "instant" });
    else if (PARTS.includes(page)) document.getElementById(page)?.scrollIntoView({ behavior: "instant" });
    arrived();
    // Only when the page changes: opening a role must not move the page.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [screen]);
  useEffect(() => (root.current && !stayPaused ? decodeHeadings(root.current) : undefined), [screen]);
  // Rebuilt for each page, because only the home page has a name to form.
  useEffect(() => {
    const el = canvas.current, at = root.current;
    if (!el || !at) return;
    const hero = at.querySelector<HTMLElement>(".hero");
    const live = createStream(el, {
      root: at, fill, hero,
      lines: personal.name.toUpperCase().split(" "),
      say: hero?.querySelector<HTMLElement>(".say") ?? null,
      quiet: QUIET,
      intro: !!hero && firstVisit(),
      sparse: !!at.querySelector(".form"),
    });
    live.pause(stayPaused);
    stream.current = live;
    return () => {
      live.destroy();
      stream.current = null;
    };
  }, [screen, fill, personal.name]);
  useEffect(() => stream.current?.pause(paused), [paused]);
  useEffect(() => {
    const title = page === "home" && root.current?.querySelector(".hero h1");
    if (!title) return;
    const watching = new IntersectionObserver(([entry]) => setPassed(!entry.isIntersecting), { rootMargin: "-72px 0px 0px" });
    watching.observe(title);
    return () => {
      watching.disconnect();
      setPassed(false);
    };
  }, [page]);
  useEffect(() => {
    if (!menu) return;
    const close = (e: KeyboardEvent) => e.key === "Escape" && setMenu(false);
    window.addEventListener("keydown", close);
    return () => window.removeEventListener("keydown", close);
  }, [menu]);

  const pause = (
    <button type="button" className="pause" aria-pressed={paused} onClick={() => setPaused((stayPaused = !paused))}>
      {paused ? "Resume motion" : "Pause motion"}
    </button>
  );
  return (
    <div ref={root} data-layout="terminal2" data-theme="terminal" className={`t2 ${martian.variable}`}>
      <a
        className="skip"
        href="#main"
        onClick={(e) => {
          e.preventDefault();
          const main = document.getElementById("main");
          main?.setAttribute("tabindex", "-1");
          main?.focus();
        }}
      >
        Skip to content
      </a>
      <header className="bar" data-menu={menu || undefined} data-unnamed={(page === "home" && !passed && !menu) || undefined}>
        <Signature>{personal.name}</Signature>
        <button type="button" className="menu" aria-expanded={menu} aria-controls="t2-nav" onClick={() => setMenu(!menu)}>
          {menu ? "Close" : "Menu"}
        </button>
        <button type="button" className="ask-dock" aria-label="Open the command line" onClick={openDock}><span aria-hidden="true">$</span></button>
        <nav id="t2-nav" aria-label="Main" data-open={menu || undefined} onClick={(e) => (e.target as HTMLElement).closest("a") && setMenu(false)}>
          {page !== "home" && <Go href="/">Home</Go>}
          {TABS.map(({ href, label, pages }) => (
            <Go key={href} href={href} aria-current={pages.includes(page) ? "page" : undefined}>{label}</Go>
          ))}
          {config.resume_path && <a href={config.resume_path} target="_blank" rel="noopener">Resume</a>}
          <Go href="#contact">Contact</Go>
          {pause}
        </nav>
      </header>
      <canvas ref={canvas} className="stream" aria-hidden="true" />
      <Page key={screen} page={page} detail={detail} paused={paused} />
      {page !== "home" && <Contact />}
      <Dock>{pause}</Dock>
    </div>
  );
}
