"use client";

import { useEffect } from "react";
import { usePortfolioData } from "@/lib/portfolio-data";
import { profileText, projectLine, projectText, roleText } from "@/lib/profile-text";
import { getProjectRoute } from "@/lib/routes";
import type { ProjectItem } from "@/types/portfolio";
import { useGo } from "./navigate";
import { shortName } from "./parts";

// Tools that an AI assistant in the browser can call instead of reading the screen.
// WebMCP is a Chrome trial, so nothing here runs in browsers without it:
// https://developer.chrome.com/docs/ai/webmcp
interface Tool {
  name: string;
  description: string;
  inputSchema: object;
  annotations?: { readOnlyHint?: boolean };
  execute: (input: Record<string, unknown>) => Promise<string>;
}
interface ModelContext {
  registerTool(tool: Tool, options: { signal: AbortSignal }): Promise<void> | void;
}

const PAGES: Record<string, string> = { home: "/", projects: "/projects/", experience: "/experience/", about: "/whoami/" };
const text = (value: unknown) => (typeof value === "string" ? value.trim().toLowerCase() : "");
const schema = (properties: object = {}, required: string[] = []) => ({ type: "object", properties, required });

export function useAgentTools() {
  const data = usePortfolioData();
  const go = useGo();

  useEffect(() => {
    const context = (document as Document & { modelContext?: ModelContext }).modelContext;
    if (!context?.registerTool) return;
    const { projects, experience, personal } = data;
    const names = projects.map(shortName).join(", ");
    const find = (name: string) => projects.find((p) => p.slug === name || shortName(p).toLowerCase() === name);
    const words = (p: ProjectItem) => [projectText(p), p.category].join(" ").toLowerCase();
    const readOnlyHint = true;

    const tools: Tool[] = [
      {
        name: "find_projects",
        description: `List ${personal.name}'s projects with a summary, technologies and link. Add a search word, such as a technology, to narrow the list.`,
        inputSchema: schema({ search: { type: "string", description: "A technology or topic, for example Flutter or offline." } }),
        annotations: { readOnlyHint },
        async execute({ search }) {
          const wanted = text(search), found = projects.filter((p) => words(p).includes(wanted));
          return found.map(projectLine).join("\n") || `No project mentions "${wanted}". Projects: ${names}.`;
        },
      },
      {
        name: "read_project",
        description: "Read one project in full: what it does, its features, technologies and links.",
        inputSchema: schema({ name: { type: "string", description: `One of: ${names}.` } }, ["name"]),
        annotations: { readOnlyHint },
        async execute({ name }) {
          const project = find(text(name));
          return project ? projectText(project) : `No project has that name. Projects: ${names}.`;
        },
      },
      {
        name: "read_experience",
        description: `Read every role ${personal.name} has held, newest first, with dates and work done.`,
        inputSchema: schema(),
        annotations: { readOnlyHint },
        execute: async () => experience.map(roleText).join("\n\n"),
      },
      {
        name: "read_profile",
        description: `Read ${personal.name}'s skills, education, research papers, email, resume link and other profiles.`,
        inputSchema: schema(),
        annotations: { readOnlyHint },
        execute: async () => profileText(data),
      },
      {
        name: "open_page",
        description: "Show a page of this website to the visitor.",
        inputSchema: schema({ page: { type: "string", description: `One of: ${Object.keys(PAGES).join(", ")}, or a project name: ${names}.` } }, ["page"]),
        async execute({ page }) {
          const wanted = text(page), project = find(wanted), path = project ? getProjectRoute(project.slug) : PAGES[wanted];
          if (!path) return `There is no such page. Choose one of: ${Object.keys(PAGES).join(", ")}, ${names}.`;
          if (path !== window.location.pathname) go(path);
          // Answer once the visitor can see the page.
          for (let i = 0; i < 40 && window.location.pathname !== path; i++) await new Promise((done) => setTimeout(done, 100));
          return window.location.pathname === path ? `The visitor now sees ${path}` : `The page ${path} did not open. Try again.`;
        },
      },
    ];

    // All of the tools or none of them.
    const all = new AbortController();
    void Promise.all(tools.map(async (tool) => context.registerTool(tool, { signal: all.signal }))).catch(() => all.abort());
    return () => all.abort();
  }, [data, go]);
}
