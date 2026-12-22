import type { ContentBlock, ProjectItem } from "@/types/portfolio";

const doorbell: ProjectItem = {
  name: "Doorbell",
  period: "December 2026",
  category: "product",
  rank: 0,
  summary: "A self-hosted gateway that connects AI agents to Android apps with permission from the phone owner.",
  description: "Doorbell lets an agent ask Orbit, Quill or Rise a question through a self-hosted MCP gateway. The phone checks permissions and the app answers from its own data.",
  tech: ["MCP", "Dart", "Flutter", "TypeScript"],
  publication: null,
  problem: "A hosted agent needs a reachable endpoint. A phone can go offline at any time.",
  approach: "The phone opens a tunnel to the gateway and checks each request locally.",
  outcome: "An agent can discover tools while the phone is offline and request a fresh answer when it reconnects.",
  lead: "I wanted to ask an agent what I had planned for the day without uploading a copy of my calendar to a server.",
  expanded: [
    "An Android app describes its tools through the Doorbell SDK. The gateway remembers those descriptions. When an agent calls a tool, the gateway forwards the request in memory and can send a push notification to wake the phone.",
    "I compare the pairing code on both devices and choose which apps the agent can read. Home shows pending decisions and recent calls. If an app changes a tool, I can review the differences before approving it again.",
    "I use the same connection to check permitted account balances in Orbit, find my current book in Quill and read my day plan in Rise. Each app decides what it can return.",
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
    androidApk: {
      file: "Quill-0.2.2.apk",
      version: "0.2.2",
      bytes: 84933202,
      sha256: "3d39c5bb4030da42333a19e43c0d5a649712b076e93cb01a4ee9f0f362b37a98",
      note: "Upgrading from 0.2.1 or earlier? The signing key changed. Save a .quill backup outside the app before uninstalling. Install this version, choose your books folder and restore the backup.",
    },
    images: [
      screenshot("quill-demo-shelf", "The shelf with six original demo books.", 447, 1000),
      screenshot("quill-demo-reader", "The reading view, open to an original sample story.", 447, 1000, "webp"),
      screenshot("quill-doorbell", "Doorbell lists the book and reading tools Quill makes available.", 1240, 2772),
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
    cardSummary: "Review payments, split bills and spread annual costs across a monthly budget in an offline Android ledger.",
    androidApk: {
      file: "orbit-0.8.0-16.apk",
      version: "0.8.0",
      bytes: 83471001,
      sha256: "83d791716fc3586f69747c24c54d0d6b201a6c748416d7d3095ae88ac7a5d73e",
      note: "Universal APK. Keep a backup from before the update. Orbit 0.8 restores older backups, but Orbit 0.7 cannot open the new format (17).",
    },
    images: [
      screenshot("orbit-sample-accounts", "Account selection with sample balances.", 360, 640),
      screenshot("orbit-amount-entry", "The keypad for entering a transaction amount.", 360, 640),
      screenshot("orbit-categories", "Sample categories grouped in the transaction picker.", 360, 640),
      screenshot("orbit-doorbell", "Doorbell shows which accounts and transactions an agent can request.", 1240, 2772),
    ],
    features: [
      { name: "Payment capture", detail: "Swipe to save or dismiss a payment. Optional notifications let you save eligible payments while the phone is unlocked." },
      { name: "Monthly costs", detail: "Spread a yearly payment across months for budgeting while preserving its original date and your account balance." },
      { name: "Budgets and reviews", detail: "Get budget alerts and compare this month so far with the same days last month." },
      { name: "Shared expenses", detail: "Split a bill by exact amounts and match incoming repayments to the right person and currency." },
      { name: "Investing and backups", detail: "Track the cost of investments using FIFO. Verify encrypted backups on export and restore." },
    ],
    flow: ["Review a payment", "Split the bill", "Match a repayment", "Update shared balances"],
  },
  {
    slug: "vault",
    rank: 5,
    name: "Vault Offline Secrets Manager",
    logo: "/images/projects/vault-logo.png",
    cardSummary: "An encrypted Android vault for passwords, recovery codes, and other secrets.",
    androidApk: {
      file: "pwm-v0.4.0.apk",
      version: "0.4.0",
      bytes: 51693995,
      sha256: "41c945230f54f907043a522d6b7e95b63e24c2d26f6a65e4f918c62a3a06cd5a",
    },
    images: [
      screenshot("vault-list", "Sample records grouped by favorites and searchable by type.", 824, 1784),
      screenshot("vault-add", "Choosing a record type for a new vault entry.", 824, 1784),
    ],
    features: [
      { name: "Typed records", detail: "Passwords, notes, Wi-Fi credentials, cards, IDs, recovery codes, and API keys have their own fields." },
      { name: "Search when unlocked", detail: "Find records by their content, tags, or favorites while the vault is open." },
      { name: "Two ways to unlock", detail: "Use a master password or enable fingerprint unlock on a supported Android phone." },
      { name: "Encrypted export and restore", detail: "A backup copies the encrypted vault file, which you can restore without an account." },
    ],
    flow: ["Unlock the vault", "Find a record", "View its fields", "Lock the vault"],
  },
  {
    slug: "routine-manager",
    rank: 4,
    name: "Rise (Routine Manager)",
    logo: "/images/projects/rise-logo.png",
    cardSummary: "A daily planner for habits, tasks, and events, with Health Connect on Android.",
    androidApk: {
      file: "rise-1.1.0-2.apk",
      version: "1.1.0",
      bytes: 108584204,
      sha256: "818b1702b2d0daa0c6fb19bd1404928ed082f70c6fe4c806c031b9651996aa13",
    },
    images: [
      screenshot("rise-habit-editor", "The empty habit editor with repeat and progress options.", 447, 1000),
      screenshot("rise-settings", "Settings for appearance, week start, and progress units.", 358, 800),
      screenshot("rise-doorbell", "Doorbell shows the day plan and history tools available from Rise.", 1240, 2772),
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
    cardSummary: "Give an AI agent read-only access to selected data in Orbit, Quill and Rise from your phone.",
    androidApk: {
      file: "doorbell-0.8.0-3.apk",
      version: "0.8.0",
      bytes: 60052885,
      sha256: "1d94c69457c7064cd6cc0e3b66be85e07f810355be4b972c08b5c9c4a331cb0a",
      note: "Requires a Doorbell gateway. Pair the agent on your phone before sharing access.",
    },
    images: [
      screenshot("doorbell-home", "Connection status, pending reviews and recent calls in a demo session.", 824, 1784),
      screenshot("doorbell-apps", "Orbit, Quill and Rise connected on Android.", 1240, 2772),
      screenshot("doorbell-pair", "A sample pairing request with a code to compare before approving access.", 824, 1784),
    ],
    features: [
      { name: "Pair on the phone", detail: "Compare the code and choose which apps the agent can use." },
      { name: "Review tool changes", detail: "See what changed in an app’s tools before granting access again." },
      { name: "Inspect recent calls", detail: "Check the latest calls on Home or browse history by day and agent." },
      { name: "Reconnect on demand", detail: "The gateway caches tool descriptions and can wake the phone for a fresh answer." },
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
