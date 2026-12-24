// The portfolio as plain text, for AI assistants. Used by /llms.txt and by the tools in
// src/designs/terminal2/agent.ts, so both always say the same thing as the pages.
import { shortName, summaryOf } from "@/lib/project-names";
import { SITE_URL } from "@/lib/routes";
import type { ExperienceItem, PortfolioData, ProjectItem } from "@/types/portfolio";

const join = (lines: (string | false | undefined)[], by = "\n") => lines.filter(Boolean).join(by);
export const projectUrl = ({ slug }: ProjectItem) => `${SITE_URL}/projects/${slug}/`;

export const projectLine = (p: ProjectItem) =>
  `${shortName(p)}: ${summaryOf(p)} Built with ${p.tech.join(", ")}. ${projectUrl(p)}`;

export const projectText = (p: ProjectItem) => join([
  `${shortName(p)} (${p.period})`,
  summaryOf(p),
  p.lead !== summaryOf(p) && p.lead,
  ...(p.expanded ?? []),
  p.features?.length && join(["Features:", ...p.features.map((f) => `- ${f.name}: ${f.detail}`)]),
  `Built with: ${p.tech.join(", ")}`,
  p.guide && `How to use (PDF): ${SITE_URL}${p.guide}`,
  p.repoUrl && `Source code: ${p.repoUrl}`,
  `Page: ${projectUrl(p)}`,
] as (string | undefined)[]);

export const roleText = (job: ExperienceItem) =>
  join([`${job.role}, ${job.company} (${job.period})`, job.summary, ...job.bullets.map((text) => `- ${text}`)]);

export function profileText({ personal, skills, education, publications, profiles, config }: PortfolioData) {
  return join([
    `${personal.name}, ${personal.title} at ${personal.company}, ${personal.location}`,
    join(["Skills:", ...skills.map((g) => `- ${g.category}: ${g.items.join(", ")}`)]),
    join(["Education:", ...education.map((e) => `- ${e.degree}, ${e.institution} (${e.period})`)]),
    join(["Research papers:", ...publications.map((p) => `- ${p.title}. ${p.venue}, ${p.date}. ${p.url ?? ""}`)]),
    join([
      "Contact and links:",
      `- Email: ${personal.email}`,
      config.resume_path && `- Resume (PDF): ${SITE_URL}${config.resume_path}`,
      `- LinkedIn: ${personal.linkedin}`,
      `- GitHub: ${personal.github}`,
      ...profiles.map(({ label, href }) => `- ${label}: ${href}`),
    ]),
  ], "\n\n");
}
