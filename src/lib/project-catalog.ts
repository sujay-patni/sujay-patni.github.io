import type { ContentBlock, ProjectItem } from "@/types/portfolio";

const doorbell: ProjectItem = {
  name: "Doorbell",
  period: "December 2026",
  category: "product",
  rank: 0,
  summary: "A self-hosted gateway that lets an AI agent ask an Android app for data.",
  description: "I built Doorbell to let agents query apps on my phone without keeping a second copy of the app data on a server.",
  tech: ["MCP", "Dart", "Flutter", "TypeScript"],
  publication: null,
  problem: "Hosted agents need a public endpoint. The apps I wanted to connect run on a phone that can go offline.",
  approach: "The phone opens the connection to the gateway. Pairing happens on the phone, and the phone checks each call before letting the app answer.",
  outcome: "A hosted gateway served a Claude connector in December 2026. A push notification woke the phone app so it could answer.",
  expanded: [
    "An app describes the tools it offers to the Doorbell SDK. The gateway caches those descriptions so the agent can discover tools while the phone is offline.",
    "When the agent calls a tool, the gateway forwards the request over a connection the phone opened. The app can refuse the request or return an answer. If the phone is offline, a push can ask it to reconnect.",
    "The gateway forwards request and response data in memory. It stores the tool descriptions and connection records. I made the gateway self-hostable so people can choose where that traffic goes.",
  ],
};

const catalog = [
  {
    slug: "quill",
    androidApk: { file: "Quill-0.2.2.apk", version: "0.2.2" },
    name: "Quill — Offline Reader",
    flow: ["Open a book", "Read offline", "Highlight", "Export notes"],
    image: { type: "image", src: "/images/projects/quill-demo-shelf.png", alt: "Quill’s bookshelf showing six original demo books." },
  },
  {
    slug: "orbit",
    name: "Orbit — Local-First Finance System",
    flow: ["Record activity", "Update balances", "Review budgets", "Back up data"],
    androidApk: { file: "orbit-0.7.2-11.apk", version: "0.7.2" },
  },
  {
    slug: "vault",
    name: "Vault Offline Secrets Manager",
    flow: ["Unlock on the device", "Open a record", "Back up the encrypted vault"],
    androidApk: { file: "pwm-v0.4.0.apk", version: "0.4.0" },
  },
  {
    slug: "routine-manager",
    androidApk: { file: "rise-1.1.0-2.apk", version: "1.1.0" },
    name: "Rise (Routine Manager)",
    flow: ["Plan a routine", "Log progress", "Review patterns"],
    image: { type: "image", src: "/images/projects/rise-settings.png", alt: "Rise settings for appearance, week start, and progress units." },
  },
  { slug: "notion-sync", name: "Notion-to-GitHub Sync CLI" },
  { slug: "claude-multi-account", name: "Claude Multi-Account Switcher" },
  {
    slug: "doorbell",
    name: "Doorbell",
    flow: ["Agent calls a tool", "Gateway forwards it", "Phone checks access", "App answers"],
    image: { type: "image", src: "/images/projects/doorbell-quill-tools.png", alt: "Doorbell shows the Quill tools available to a connected agent." },
  },
] satisfies ReadonlyArray<{
  slug: string;
  name: string;
  flow?: string[];
  androidApk?: ProjectItem["androidApk"];
  image?: Extract<ContentBlock, { type: "image" }>;
}>;

export function selectPortfolioProjects(projects: ProjectItem[]): ProjectItem[] {
  return catalog.flatMap(({ slug, name, flow, image, androidApk }) => {
    const source = projects.find((project) => project.slug === slug || project.name === name) ??
      (slug === "doorbell" ? doorbell : undefined);
    if (!source) return [];
    const content = image
      ? [image, ...(source.content ?? []).filter((block) => block.type !== "image" || block.src !== image.src)]
      : source.content;
    return [{ ...source, slug, flow, content, androidApk }];
  });
}
