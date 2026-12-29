import portfolioData from "../../public/notion-data.json";

export const SITE_URL = "https://sujay-patni.github.io";

// `resume` and `contact` are intentionally omitted: they are not standalone
// pages — they append their output at the end of the terminal when invoked.
export const STATIC_COMMAND_ROUTES = [
  "home",
  "experience",
  "projects",
  "education",
  "help",
  "timeline",
  "whoami",
  "skills",
  "publications",
];

const LEGACY_PROJECT_ROUTES = [
  ["projects", "quill"],
  ["projects", "orbit"],
  ["projects", "vault"],
  ["projects", "routine-manager"],
  ["projects", "notion-sync"],
  ["projects", "claude-multi-account"],
  ["projects"],
  ["publications"],
];

export function getCanonicalRoute(route: string[]): string[] {
  const [section, detail] = route;
  // The address people and agents guess for About.
  if (section === "about") return ["whoami"];
  if (section === "projects" && /^[1-8]$/.test(detail)) {
    return LEGACY_PROJECT_ROUTES[Number(detail) - 1];
  }
  return route;
}

/** The page that search engines should list for a route. Skills, education and
 *  publications are parts of About, and a role is part of Experience. */
export function getIndexedRoute(route: string[]): string[] {
  const [section, ...rest] = getCanonicalRoute(route);
  if (["skills", "education", "publications"].includes(section)) return ["whoami"];
  if (section === "timeline" || section === "experience") return ["experience"];
  return [section, ...rest];
}

export function getProjectRoute(slug?: string): string {
  return slug ? `/projects/${slug}/` : "/projects/";
}

export function getProjectSlug(entry: string): string | undefined {
  const slug = /^\d+$/.test(entry)
    ? portfolioData.projects[Number(entry) - 1]?.slug
    : entry;
  return portfolioData.projects.find((project) => project.slug === slug)?.slug;
}

/** Every route segment list the site exports, shared by the catch-all page
 *  and the sitemap so they can never drift apart. */
export function getAllRoutes(): string[][] {
  return [
    ...STATIC_COMMAND_ROUTES.map((route) => [route]),
    ["about"],
    ...portfolioData.experience.map((_, index) => ["experience", String(index + 1)]),
    ...portfolioData.projects.map(({ slug }) => ["projects", slug]),
    ...LEGACY_PROJECT_ROUTES.map((_, index) => ["projects", String(index + 1)]),
  ];
}
