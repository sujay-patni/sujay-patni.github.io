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

type ProjectImage = Extract<ContentBlock, { type: "image" }>;
type CatalogEntry = Pick<ProjectItem, "name" | "cardSummary" | "logo" | "features" | "flow" | "androidApk" | "rank"> & {
  slug: string;
  images?: ProjectImage[];
};

function screenshot(file: string, alt: string, width: number, height: number, extension = "png"): ProjectImage {
  return { type: "image", src: `/images/projects/${file}.${extension}`, alt, width, height };
}

const catalog: CatalogEntry[] = [
  {
    slug: "quill",
    rank: 3,
    name: "Quill — Offline Reader",
    logo: "/images/projects/quill-logo.png",
    cardSummary: "An Android reader for the EPUBs, PDFs, and comics you keep on your phone.",
    androidApk: { file: "Quill-0.2.2.apk", version: "0.2.2" },
    images: [
      screenshot("quill-demo-shelf", "The shelf with six original demo books.", 447, 1000),
      screenshot("quill-demo-reader", "The reading view, open to an original sample story.", 447, 1000, "webp"),
    ],
    features: [
      { name: "Bring your own books", detail: "Pick a folder on your phone and browse by series or reading order." },
      { name: "EPUB pagination", detail: "Quill lays out EPUBs in Dart and keeps your place when you change the font." },
      { name: "Read and annotate offline", detail: "Highlight a passage, add a note, or look up a word without a connection." },
      { name: "Move your library", detail: "Back up your reading data, import Moon Reader highlights, or export for Goodreads." },
    ],
    flow: ["Choose a folder", "Open a book", "Read and annotate", "Back up reading data"],
  },
  {
    slug: "orbit",
    rank: 2,
    name: "Orbit — Local-First Finance System",
    logo: "/images/projects/orbit-logo.png",
    cardSummary: "Track accounts, budgets, and investments with an offline Android ledger.",
    androidApk: { file: "orbit-0.7.3-12.apk", version: "0.7.3" },
    images: [
      screenshot("orbit-sample-accounts", "Account selection with sample balances.", 360, 640),
      screenshot("orbit-amount-entry", "The keypad for entering a transaction amount.", 360, 640),
      screenshot("orbit-categories", "Sample categories grouped in the transaction picker.", 360, 640),
    ],
    features: [
      { name: "Accounts and transactions", detail: "Track accounts, tag transactions by category, and review where money went." },
      { name: "Budgets and goals", detail: "Set category budgets by month and watch for shortfalls in sinking funds." },
      { name: "Shared expenses", detail: "Track what each person owes and record settlements alongside your ledger." },
      { name: "Investing and backups", detail: "Journal trades with FIFO cost tracking and export an encrypted backup." },
    ],
    flow: ["Record a transaction", "Update account balances", "Review the budget", "Export an encrypted backup"],
  },
  {
    slug: "vault",
    rank: 5,
    name: "Vault Offline Secrets Manager",
    logo: "/images/projects/vault-logo.png",
    cardSummary: "An encrypted Android vault for passwords, recovery codes, and other secrets.",
    androidApk: { file: "pwm-v0.4.0.apk", version: "0.4.0" },
    features: [
      { name: "Typed records", detail: "Passwords, notes, Wi-Fi credentials, cards, IDs, recovery codes, and API keys have their own fields." },
      { name: "Search when unlocked", detail: "Find records by their content, tags, or favorites while the vault is open." },
      { name: "Master password", detail: "Argon2id derives the unlock key. The app keeps decrypted data in memory while unlocked." },
      { name: "Encrypted export and restore", detail: "A backup copies the encrypted vault file, which you can restore without an account." },
    ],
    flow: ["Enter the master password", "Derive the unlock key", "Decrypt records in memory", "Lock the vault"],
  },
  {
    slug: "routine-manager",
    rank: 4,
    name: "Rise (Routine Manager)",
    logo: "/images/projects/rise-logo.png",
    cardSummary: "A daily planner for habits, tasks, and events, with Health Connect on Android.",
    androidApk: { file: "rise-1.1.0-2.apk", version: "1.1.0" },
    images: [
      screenshot("rise-habit-editor", "The empty habit editor with repeat and progress options.", 447, 1000),
      screenshot("rise-settings", "Settings for appearance, week start, and progress units.", 358, 800),
    ],
    features: [
      { name: "Today view", detail: "See habits, timed events, and tasks for the day in one place." },
      { name: "Recurring plans", detail: "Set schedules, skip individual occurrences, and look back through day logs." },
      { name: "Health Connect", detail: "Read supported activity and sleep data directly from Android’s Health Connect." },
      { name: "Android and web", detail: "Rise runs offline on the phone with SQLite. The web planner is a separate PWA." },
    ],
    flow: ["Plan a routine", "See it on Today", "Log progress", "Review a past day"],
  },
  {
    slug: "notion-sync",
    rank: 6,
    name: "Notion-to-GitHub Sync CLI",
    cardSummary: "Export a Notion page tree as Markdown with local images and working internal links.",
    features: [
      { name: "Preserve the page tree", detail: "Nested Notion pages become folders and Markdown files." },
      { name: "Keep assets and links", detail: "Download attached images and turn Notion links into relative paths." },
      { name: "Preview a change", detail: "Run a dry run or limit the sync to one subtree before committing changes." },
    ],
    flow: ["Read the Notion tree", "Write Markdown", "Download assets", "Rewrite links"],
  },
  {
    slug: "claude-multi-account",
    rank: 7,
    name: "Claude Multi-Account Switcher",
    cardSummary: "Keep separate Claude Code sessions for different accounts on one Mac.",
    features: [
      { name: "Choose per session", detail: "Open shells for different accounts side by side." },
      { name: "Separate login state", detail: "Each account keeps its own sign-in and runtime state." },
      { name: "Share common settings", detail: "Reuse settings and commands across accounts without duplicating configuration." },
    ],
    flow: ["Choose an account", "Load its settings and login", "Open a Claude Code session"],
  },
  {
    slug: "doorbell",
    rank: 1,
    name: "Doorbell",
    logo: "/images/projects/doorbell-logo.png",
    androidApk: { file: "doorbell-0.7.1-2.apk", version: "0.7.1", note: "Needs a Doorbell gateway to pair with." },
    images: [
      screenshot("doorbell-quill-tools", "Tools exposed by a connected Quill installation.", 447, 1000),
      screenshot("doorbell-lock", "The Android lock screen protects access to Doorbell.", 358, 800),
    ],
    features: [
      { name: "Connect a phone app", detail: "The SDK lets an app declare the tools an agent can call." },
      { name: "Approve access on the phone", detail: "The phone handles pairing and checks whether each call is allowed." },
      { name: "Discover tools offline", detail: "The gateway can list cached tool descriptions while the phone is disconnected." },
      { name: "Reconnect on demand", detail: "A push notification can ask an offline phone to reopen its tunnel." },
    ],
    flow: ["Agent calls a tool", "Gateway forwards the request", "Phone checks access", "App returns a result"],
  },
];

export function selectPortfolioProjects(projects: ProjectItem[]): ProjectItem[] {
  return catalog.flatMap(({ slug, name, images, ...presentation }) => {
    const source = projects.find((project) => project.slug === slug || project.name === name) ??
      (slug === "doorbell" ? doorbell : undefined);
    if (!source) return [];
    const paths = new Set((images ?? []).map(({ src }) => src));
    const content = images
      ? [...images, ...(source.content ?? []).filter((block) => block.type !== "image" || !paths.has(block.src))]
      : source.content;
    return [{ ...source, ...presentation, slug, content }];
  });
}
