"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { usePortfolioData } from "@/lib/portfolio-data";
import { getCanonicalRoute, getProjectRoute } from "@/lib/routes";
import Signature from "@/components/Signature";
import ProjectMark from "../terminal/components/ProjectMark";
import ProjectDetail from "../terminal/components/outputs/ProjectDetailOutput";
import ExperienceDetail from "../terminal/components/outputs/ExperienceDetailOutput";
import Publications from "../terminal/components/outputs/PublicationsOutput";
import Education from "../terminal/components/outputs/EducationOutput";
import Skills from "../terminal/components/outputs/SkillsOutput";
import Timeline from "../terminal/components/outputs/TimelineOutput";
import Skyline from "./Skyline";
import "./personal.css";

function Career() {
  const { experience } = usePortfolioData();
  return (
    <section className="folio-section">
      <h2>Experience</h2>
      <div>
        {experience.map((job, i) => (
          <Link
            className="folio-entry"
            key={job.period}
            href={`/experience/${i + 1}/`}
          >
            <small>{job.period}</small>
            <div>
              <h3>{job.company.split(" (")[0]}</h3>
              <p>{job.role}</p>
            </div>
            <span>↗</span>
          </Link>
        ))}
      </div>
    </section>
  );
}

function Projects() {
  const { projects } = usePortfolioData();
  const ordered = [...projects].sort((a, b) => (a.rank ?? 99) - (b.rank ?? 99));
  return (
    <section className="folio-section">
      <h2>Projects</h2>
      <div>
        {ordered.map((p) => (
          <Link
            className="folio-entry project"
            key={p.name}
            href={getProjectRoute(p.slug)}
          >
            <ProjectMark project={p} />
            <div>
              <h3>{p.name.split(" — ")[0]}</h3>
              <p>{p.cardSummary || p.summary || p.description}</p>
            </div>
            <span>↗</span>
          </Link>
        ))}
      </div>
    </section>
  );
}

function Bio() {
  const { copy } = usePortfolioData();
  const links = new Map(copy.personalBioLinks.map(({ text, href }) => [text, href]));
  // Splitting on a captured group keeps the linked words in the result.
  const words = new RegExp(`(${[...links.keys()].map((text) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|")})`);
  return (
    <section className="folio-section">
      <h2>About me</h2>
      <div className="folio-bio">
        {copy.personalBio.map((paragraph) => (
          <p key={paragraph}>
            {(links.size ? paragraph.split(words) : [paragraph]).map((part, i) => {
              const href = links.get(part);
              return href ? <Link key={i} href={href}>{part}</Link> : part;
            })}
          </p>
        ))}
      </div>
    </section>
  );
}

function Resume() {
  const { config } = usePortfolioData();
  return (
    <section className="folio-section">
      <h2>Résumé</h2>
      <p><a href={config.resume_path}>Open the PDF ↗</a></p>
    </section>
  );
}

function Content({ page, detail }: { page: string; detail?: string }) {
  switch (page) {
    case "projects":
      return detail ? (
        <ProjectDetail slug={detail} />
      ) : (
        <>
          <Projects />
          <Publications />
        </>
      );
    case "experience":
      return detail ? (
        <>
          <Link href="/experience/">← Experience</Link>
          <ExperienceDetail index={Number(detail)} />
        </>
      ) : (
        <Career />
      );
    case "publications":
      return <Publications />;
    case "education":
      return <Education />;
    case "timeline":
      return <Timeline />;
    case "skills":
      return <Skills />;
    case "whoami":
      return <Bio />;
    case "resume":
      return <Resume />;
    case "help":
      return <p>Use the links above to explore my work, or email me below.</p>;
    default:
      return (
        <>
          <Bio />
          <Career />
          <Projects />
        </>
      );
  }
}

export default function Personal() {
  const pathname = usePathname();
  const [page = "home", detail] = getCanonicalRoute(
    pathname.split("/").filter(Boolean),
  );
  const { personal, config } = usePortfolioData();
  const home = page === "home";
  return (
    <main data-layout="personal" className="folio" key={pathname}>
      <header className={home ? "city-cover" : "folio-header"}>
        {home && <Skyline />}
        <div className="folio-top">
          {home ? (
            <span>{personal.location}</span>
          ) : (
            <Signature>{personal.name}</Signature>
          )}
          <a href={`mailto:${personal.email}`}>Get in touch ↗</a>
        </div>
        {home && (
          <div className="city-title">
            <h1>
              <Signature>{personal.name}</Signature>
            </h1>
            <p>
              {personal.title} at {personal.company}
            </p>
          </div>
        )}
        <nav aria-label="Portfolio">
          {home ? <a href="#about">About</a> : <Link href="/">Home</Link>}
          <Link href="/experience/">Work</Link>
          <Link href="/projects/">Projects</Link>
          <a href={config.resume_path}>Résumé ↗</a>
        </nav>
      </header>
      <div className="folio-main" id="about">
        <Content page={page} detail={detail} />
      </div>
      <footer>
        <a href={personal.github}>GitHub</a>
        <a href={personal.linkedin}>LinkedIn</a>
        <Link href="/publications/">Research</Link>
        <a href={`mailto:${personal.email}`}>{personal.email}</a>
      </footer>
    </main>
  );
}
