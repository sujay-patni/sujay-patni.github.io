import type { SkillCategory } from "@/types/portfolio";

// Only add skills Sujay has confirmed, in his chosen order. Project stacks come from the project catalog.
export const confirmedSkills: SkillCategory[] = [
  {
    category: "Backend & architecture",
    items: ["Spring Boot", "REST APIs", "System design", "Microservices", "JPA"],
  },
  {
    category: "Languages",
    items: ["Java", "C", "C++"],
  },
  {
    category: "Databases & performance",
    items: ["MySQL", "Redis", "Elasticsearch", "RediSearch", "Caffeine"],
  },
  {
    category: "AI engineering",
    items: ["MCP", "LLM tool calling", "Spring AI", "Claude Code", "Codex"],
  },
  {
    category: "Developer tools",
    items: ["Git", "Linux"],
  },
];

export const workFocus: SkillCategory[] = [
  { category: "Backend & architecture", items: ["Backend architecture", "REST API design", "Service design"] },
  { category: "Databases & performance", items: ["Data modeling", "JVM profiling", "API performance"] },
];
