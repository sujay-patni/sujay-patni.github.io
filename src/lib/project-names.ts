import type { ProjectItem } from "@/types/portfolio";

type Named = Pick<ProjectItem, "name" | "category">;
type Summarized = Pick<ProjectItem, "cardSummary" | "summary" | "description">;

/** An app is known by the first word of its name. Tools keep their full name. */
export function shortName(project: Named) {
  return project.category === "product" ? project.name.split(/[\s—(]/)[0] : project.name;
}
export const summaryOf = (p: Summarized) => p.cardSummary || p.summary || p.description;
