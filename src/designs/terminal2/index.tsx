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
import Dock, { COMMANDS } from "./Dock";
import Home from "./Home";
import { arrived } from "./navigate";
import { About, Experience, Help, Project, Projects } from "./pages";
import { restorePalette } from "./palette";
import { Go } from "./parts";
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

function Page({ page, detail, paused }: { page: string; detail?: string; paused: boolean }) {
  if (page === "home") return <Home paused={paused} />;
  if (page === "projects") return detail ? <Project slug={getProjectSlug(detail) ?? detail} /> : <Projects />;
  if (page === "experience" || page === "timeline") return <Experience entry={detail} />;
  if (page === "help") return <Help commands={COMMANDS} />;
  return <About />;
}

export default function Terminal2() {
  const pathname = usePathname();
  const [page = "home", detail] = getCanonicalRoute(pathname.split("/").filter(Boolean));
  const { personal, config } = usePortfolioData();
  const root = useRef<HTMLDivElement>(null);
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

  const pause = page === "home" && (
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
      <header className="bar" data-unnamed={(page === "home" && !passed && !menu) || undefined}>
        <Signature>{personal.name}</Signature>
        <button type="button" className="menu" aria-expanded={menu} aria-controls="t2-nav" onClick={() => setMenu(!menu)}>
          {menu ? "Close" : "Menu"}
        </button>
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
      <Page key={screen} page={page} detail={detail} paused={paused} />
      {page !== "home" && <Contact />}
      <Dock>{pause}</Dock>
    </div>
  );
}
