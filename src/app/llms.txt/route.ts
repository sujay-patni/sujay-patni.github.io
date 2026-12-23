import { profileText, projectLine, roleText } from "@/lib/profile-text";
import type { PortfolioData } from "@/types/portfolio";
import json from "../../../public/notion-data.json";

const data = json as unknown as PortfolioData;

export const dynamic = "force-static";

/** The whole portfolio on one plain page, for AI assistants that read pages without a browser. */
export function GET() {
  const text = [
    `# ${data.personal.name}`,
    `> ${data.descriptions.home ?? data.config.intro}`,
    "## Profile", profileText(data),
    "## Experience", ...data.experience.map(roleText),
    "## Projects", data.projects.map((p) => `- ${projectLine(p)}`).join("\n"),
  ].join("\n\n");
  return new Response(`${text}\n`, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
