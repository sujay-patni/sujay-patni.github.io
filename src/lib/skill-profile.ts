import type { SkillCategory } from "@/types/portfolio";

// Only add skills Sujay has confirmed, in his chosen order. Project stacks come from the project catalog.
export const confirmedSkills: SkillCategory[] = [];

export const workFocus: SkillCategory[] = [
  { category: "Backend & architecture", items: ["Backend architecture", "REST API design", "Service design"] },
  { category: "Databases & performance", items: ["Data modeling", "JVM profiling", "API performance"] },
];
