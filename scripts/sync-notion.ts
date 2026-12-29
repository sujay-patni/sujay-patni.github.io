/**
 * Fetches the site's text from Notion into public/notion-data.json, plus the
 * resume and social card files. The deploy workflow runs this before each build.
 * All of these files are ignored by Git, because this repository is public.
 * Run: npm run sync:notion
 * Requires only: NOTION_TOKEN
 *
 * Databases are auto-discovered by title — no IDs needed.
 * Expected database titles: Config, Personal, Experience, Projects, Education, Publications
 * Config keys also drive homepage dashboard content:
 * - home_metrics: JSON array of metric cards
 * - home_cards: JSON array of homepage summary panels
 * - skills: one group per line, as "Group: skill, skill"
 * - neo_bio, neo_projects, personal_bio, personal_bio_links, experience_intro,
 *   experience_topics, contact_intro: text that only some designs show
 */

import "dotenv/config";
import { Client, isFullPage, isFullBlock } from "@notionhq/client";
import type {
  PageObjectResponse,
  BlockObjectResponse,
  DataSourceObjectResponse,
  BulletedListItemBlockObjectResponse,
  NumberedListItemBlockObjectResponse,
  ParagraphBlockObjectResponse,
  ImageBlockObjectResponse,
} from "@notionhq/client/build/src/api-endpoints";
import { writeFileSync, mkdirSync } from "fs";
import { join } from "path";
import { selectPortfolioProjects } from "../src/lib/project-catalog";
import type { DesignCopy, ProjectCategory } from "../src/types/portfolio";

const notion = new Client({ auth: process.env.NOTION_TOKEN });

// ─── Database discovery ──────────────────────────────────────────────────────

async function findDatabaseId(title: string): Promise<string> {
  const response = await notion.search({
    query: title,
    filter: { value: "data_source", property: "object" },
    page_size: 10,
  });

  for (const result of response.results) {
    if (!("title" in result)) continue;
    const r = result as DataSourceObjectResponse;
    const dbTitle = r.title.map((t) => t.plain_text).join("").trim();
    if (dbTitle.toLowerCase() === title.toLowerCase()) {
      return r.id;
    }
  }

  throw new Error(`Notion database not found: "${title}". Make sure the database title matches exactly and your integration has access to it.`);
}

// ─── Property extractors ─────────────────────────────────────────────────────

function getText(page: PageObjectResponse, key: string): string {
  const prop = page.properties[key];
  if (!prop) return "";
  if (prop.type === "title") return prop.title.map((t) => t.plain_text).join("");
  if (prop.type === "rich_text") return prop.rich_text.map((t) => t.plain_text).join("");
  if (prop.type === "email") return prop.email ?? "";
  if (prop.type === "url") return prop.url ?? "";
  if (prop.type === "select") return prop.select?.name ?? "";
  if (prop.type === "number") return String(prop.number ?? "");
  if (prop.type === "phone_number") return prop.phone_number ?? "";
  return "";
}

function getNumber(page: PageObjectResponse, key: string): number | undefined {
  const prop = page.properties[key];
  if (!prop || prop.type !== "number" || prop.number === null) return undefined;
  return prop.number;
}

// Split a multi-paragraph rich_text value (paragraphs separated by blank lines)
// into trimmed, non-empty paragraphs.
function splitParagraphs(value: string): string[] {
  return value
    .split(/\n+/)
    .map((p) => p.trim())
    .filter(Boolean);
}

function normalizeProjectCategory(
  raw: string
): ProjectCategory | undefined {
  const value = raw.trim().toLowerCase();
  if (!value) return undefined;
  if (/product|system|featured/.test(value)) return "product";
  if (/tool|utilit|cli/.test(value)) return "tool";
  if (/research|paper/.test(value)) return "research";
  return undefined;
}

function getBool(page: PageObjectResponse, key: string): boolean {
  const prop = page.properties[key];
  if (!prop || prop.type !== "checkbox") return false;
  return prop.checkbox;
}

function getDate(page: PageObjectResponse, key: string): string {
  const prop = page.properties[key];
  if (!prop || prop.type !== "date" || !prop.date) return "";
  return prop.date.start ?? "";
}

const MONTHS = [
  "january",
  "february",
  "march",
  "april",
  "may",
  "june",
  "july",
  "august",
  "september",
  "october",
  "november",
  "december",
];

function monthYearFromDate(date: string): string {
  const [year, month] = date.split("-");
  if (!year || !month) return "";

  const parsed = new Date(Number(year), Number(month) - 1);
  return Number.isNaN(parsed.getTime())
    ? ""
    : parsed.toLocaleDateString("en-US", { month: "long", year: "numeric" });
}

function normalizeMonthYear(value: string): string {
  const trimmed = value.trim();
  if (!trimmed) return "";

  const isoMonth = trimmed.match(/^(\d{4})-(\d{1,2})$/);
  if (isoMonth) {
    return monthYearFromDate(`${isoMonth[1]}-${isoMonth[2].padStart(2, "0")}-01`);
  }

  const parsed = new Date(`${trimmed} 1`);
  return Number.isNaN(parsed.getTime())
    ? trimmed
    : parsed.toLocaleDateString("en-US", { month: "long", year: "numeric" });
}

function monthYearSortValue(value: string): string {
  const normalized = normalizeMonthYear(value);
  const [monthName, year] = normalized.toLowerCase().split(/\s+/);
  const monthIndex = MONTHS.indexOf(monthName);

  if (!year || monthIndex === -1) return "";
  return `${year}-${String(monthIndex + 1).padStart(2, "0")}`;
}

function projectMonthYear(page: PageObjectResponse, key: "Start" | "End"): string {
  const monthYear = getText(page, `${key} Month`);
  if (monthYear) return normalizeMonthYear(monthYear);

  return monthYearFromDate(getDate(page, `${key} Date`));
}

function projectPeriod(page: PageObjectResponse): string {
  const start = projectMonthYear(page, "Start");
  if (getBool(page, "Current")) return start ? `${start} – Present` : "Present";
  const end = projectMonthYear(page, "End");
  if (start && end && start === end) return start;
  return start && end ? `${start} – ${end}` : start || end;
}

function dateToPeriod(start: string, end: string, current: boolean, includeDay = false): string {
  const fmt = (d: string) => {
    if (!includeDay) return monthYearFromDate(d);

    const [year, month, day] = d.split("-");
    const date = new Date(Number(year), Number(month) - 1, Number(day || "1"));
    return Number.isNaN(date.getTime())
      ? ""
      : date.toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });
  };
  const s = start ? fmt(start) : "";
  const e = current ? "Present" : end ? fmt(end) : "";
  return s && e ? `${s} – ${e}` : s || e;
}

function getBullets(page: PageObjectResponse, key: string): string[] {
  return getText(page, key)
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);
}

function toLines(value = ""): string[] {
  return value.split("\n").map((line) => line.trim()).filter(Boolean);
}

// Reads lines written as "Name: detail".
function toPairs(value?: string): [string, string][] {
  return toLines(value).map((line) => {
    const at = line.indexOf(":");
    if (at < 1) throw new Error(`Expected "Name: detail" in Notion but found "${line}".`);
    return [line.slice(0, at).trim(), line.slice(at + 1).trim()];
  });
}

function getFileUrl(page: PageObjectResponse, key: string): string | undefined {
  const prop = page.properties[key];
  const file = prop?.type === "files" ? prop.files[0] : undefined;
  return file && ("file" in file ? file.file.url : "external" in file ? file.external.url : undefined);
}

async function downloadFile(page: PageObjectResponse, key: string, path: string) {
  const url = getFileUrl(page, key);
  if (!url) throw new Error(`Add a file to "${key}" in Notion.`);
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Could not download "${key}": ${response.statusText}`);
  writeFileSync(join(process.cwd(), "public", path), Buffer.from(await response.arrayBuffer()));
}

function parseJsonArray<T>(value: string | undefined, key: string): T[] {
  if (!value) return [];

  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? parsed : [];
  } catch (err) {
    console.warn(`Skipping Config.${key}: invalid JSON`, (err as Error).message);
    return [];
  }
}

// ─── Database query helper ───────────────────────────────────────────────────

async function queryAll(dataSourceId: string): Promise<PageObjectResponse[]> {
  const pages: PageObjectResponse[] = [];
  let cursor: string | undefined;

  do {
    const response = await notion.dataSources.query({
      data_source_id: dataSourceId,
      start_cursor: cursor,
      page_size: 100,
    });

    for (const page of response.results) {
      if (isFullPage(page)) pages.push(page);
    }

    cursor = response.has_more ? (response.next_cursor ?? undefined) : undefined;
  } while (cursor);

  return pages;
}

// ─── Block fetching helpers ──────────────────────────────────────────────────

async function fetchPageBlocks(pageId: string): Promise<BlockObjectResponse[]> {
  const blocks: BlockObjectResponse[] = [];
  let cursor: string | undefined;

  do {
    const response = await notion.blocks.children.list({
      block_id: pageId,
      start_cursor: cursor,
      page_size: 100,
    });

    for (const block of response.results) {
      if (isFullBlock(block) && !block.in_trash) blocks.push(block);
    }

    cursor = response.has_more ? (response.next_cursor ?? undefined) : undefined;
  } while (cursor);

  return blocks;
}

function blockText(richText: Array<{ plain_text: string }>): string {
  return richText.map((t) => t.plain_text).join("");
}

function extractBullets(blocks: BlockObjectResponse[]): string[] {
  const results: string[] = [];
  for (const b of blocks) {
    if (b.type === "bulleted_list_item") {
      const text = blockText((b as BulletedListItemBlockObjectResponse).bulleted_list_item.rich_text);
      if (text) results.push(text);
    } else if (b.type === "numbered_list_item") {
      const text = blockText((b as NumberedListItemBlockObjectResponse).numbered_list_item.rich_text);
      if (text) results.push(text);
    }
  }
  return results;
}

async function downloadNotionImage(url: string, blockId: string): Promise<string> {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Failed to download image ${blockId}: ${response.statusText}`);

  const contentType = response.headers.get("content-type") ?? "";
  const extMap: Record<string, string> = {
    "image/jpeg": "jpg",
    "image/jpg": "jpg",
    "image/png": "png",
    "image/gif": "gif",
    "image/webp": "webp",
    "image/svg+xml": "svg",
  };
  const ext = extMap[contentType.split(";")[0].trim()] ?? "jpg";

  const dir = join(process.cwd(), "public", "images", "notion");
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, `${blockId}.${ext}`), Buffer.from(await response.arrayBuffer()));

  return `/images/notion/${blockId}.${ext}`;
}

type ContentBlock =
  | { type: "paragraph"; text: string }
  | { type: "image"; src: string; alt?: string };

async function extractContent(blocks: BlockObjectResponse[]): Promise<ContentBlock[]> {
  const result: ContentBlock[] = [];

  for (const b of blocks) {
    if (b.type === "paragraph") {
      const text = blockText((b as ParagraphBlockObjectResponse).paragraph.rich_text);
      if (text) result.push({ type: "paragraph", text });
    } else if (b.type === "image") {
      const img = (b as ImageBlockObjectResponse).image;
      const isHosted = img.type === "file";
      const url: string = isHosted ? img.file.url : img.external.url;
      const alt = img.caption?.length ? blockText(img.caption) : undefined;

      let src: string;
      if (isHosted) {
        try {
          src = await downloadNotionImage(url, b.id);
        } catch (err) {
          console.warn(`Skipping image ${b.id}:`, (err as Error).message);
          continue;
        }
      } else {
        src = url;
      }

      result.push({ type: "image", src, ...(alt ? { alt } : {}) });
    }
  }

  return result;
}

// ─── Main sync ───────────────────────────────────────────────────────────────

async function main() {
  console.log("Discovering Notion databases...");

  const [
    configDbId,
    personalDbId,
    experienceDbId,
    projectsDbId,
    educationDbId,
    publicationsDbId,
  ] = await Promise.all([
    findDatabaseId("Config"),
    findDatabaseId("Personal"),
    findDatabaseId("Experience"),
    findDatabaseId("Projects"),
    findDatabaseId("Education"),
    findDatabaseId("Publications"),
  ]);

  console.log("Syncing data...");

  // Config — key/value rows: find each key and read its Value
  const configPages = await queryAll(configDbId);
  const configMap: Record<string, string> = {};
  for (const page of configPages) {
    const key = getText(page, "Key");
    const value = getText(page, "Value");
    if (key) configMap[key] = value;
  }
  const config = {
    active_design: configMap["active_design"] || "terminal",
    intro: configMap["intro"] || "",
    search_title: configMap["search_title"] || "",
    currently_doing: configMap["currently_doing"] || "",
    open_to_work: configMap["open_to_work"] === "true",
    resume_path: configMap["resume_path"] || "",
    resume_download_name: configMap["resume_download_name"] || "",
    webmcp_token: configMap["webmcp_token"] || "",
  };
  const descriptions = Object.fromEntries(toPairs(configMap["meta_descriptions"]));
  const profiles = toPairs(configMap["profiles"]).map(([label, href]) => ({ label, href }));
  const homeMetrics = parseJsonArray(configMap["home_metrics"], "home_metrics");
  const homeCards = parseJsonArray(configMap["home_cards"], "home_cards");

  const skills = toPairs(configMap["skills"]).map(([category, items]) => ({
    category,
    items: items.split(",").map((item) => item.trim()).filter(Boolean),
  }));
  const copy: DesignCopy = {
    neoBio: toLines(configMap["neo_bio"]),
    neoProjects: toPairs(configMap["neo_projects"]).map(([slug, note]) => ({ slug, note })),
    appLines: toPairs(configMap["app_lines"]).map(([slug, note]) => ({ slug, note })),
    personalBio: toLines(configMap["personal_bio"]),
    personalBioLinks: toPairs(configMap["personal_bio_links"]).map(([text, href]) => ({ text, href })),
    experienceIntro: configMap["experience_intro"] || "",
    experienceTopics: configMap["experience_topics"] || "",
    contactIntro: configMap["contact_intro"] || "",
  };

  // Personal — single row
  const personalPages = await queryAll(personalDbId);
  const personalPage = personalPages[0];
  const personal = personalPage
    ? {
        name: getText(personalPage, "Name"),
        title: getText(personalPage, "title"),
        company: getText(personalPage, "company"),
        tagline: getText(personalPage, "tagline"),
        email: getText(personalPage, "email"),
        phone: getText(personalPage, "phone"),
        location: getText(personalPage, "location"),
        linkedin: getText(personalPage, "linkedin"),
        github: getText(personalPage, "github"),
      }
    : {
        name: "",
        title: "",
        company: "",
        tagline: "",
        email: "",
        phone: "",
        location: "",
        linkedin: "",
        github: "",
      };

  // Experience — newest first (by Start Date descending)
  const experiencePages = (await queryAll(experienceDbId))
    .sort((a, b) => getDate(b, "Start Date").localeCompare(getDate(a, "Start Date")));

  const experience = await Promise.all(
    experiencePages.map(async (page) => {
      const blocks = await fetchPageBlocks(page.id);
      const blockBullets = extractBullets(blocks);
      return {
        role: getText(page, "Title"),
        company: getText(page, "Company"),
        team: getText(page, "team"),
        location: getText(page, "Location"),
        period: dateToPeriod(
          getDate(page, "Start Date"),
          getDate(page, "End Date"),
          getBool(page, "Current")
        ),
        summary: getText(page, "Summary"),
        bullets: blockBullets.length > 0 ? blockBullets : getBullets(page, "bullets"),
        publication: getText(page, "Publication") || undefined,
        publicationUrl: getText(page, "Publication URL") || undefined,
        lead: getText(page, "Lead") || undefined,
        expanded: splitParagraphs(getText(page, "Story")),
        focus: getText(page, "Focus") || undefined,
        illustration: getText(page, "Illustration") || undefined,
      };
    })
  );

  // Projects — newest first (by Start Month descending)
  const projectPages = (await queryAll(projectsDbId))
    .sort((a, b) =>
      monthYearSortValue(projectMonthYear(b, "Start")).localeCompare(
        monthYearSortValue(projectMonthYear(a, "Start"))
      )
    );

  const projects = await Promise.all(
    projectPages.map(async (page) => {
      const blocks = await fetchPageBlocks(page.id);
      const content = await extractContent(blocks);
      const publication = getText(page, "publication");
      const publicationUrl = getText(page, "Publication URL");
      // The old publication field doubled as the repository link for several projects.
      const legacyRepoLink = /^github repository$/i.test(publication.trim()) ||
        /^https:\/\/github\.com\/[^/]+\/[^/?#]+\/?(?:[?#].*)?$/i.test(publicationUrl);
      const repoUrl = getText(page, "Repository URL") || (legacyRepoLink ? publicationUrl : "");
      const visibleRepoUrl = getBool(page, "Show Repository") &&
        /^https:\/\/github\.com\/[^/]+\/[^/?#]+\/?$/i.test(repoUrl) ? repoUrl : undefined;
      const paragraphText = content
        .filter((b): b is { type: "paragraph"; text: string } => b.type === "paragraph")
        .map((b) => b.text)
        .join(" ");
      const slug = getText(page, "Slug") || undefined;
      // The how-to-use PDF is optional. The project page shows a button only when there is one.
      const guide = slug && getFileUrl(page, "Guide") ? `/${slug}-user-guide.pdf` : undefined;
      if (guide) await downloadFile(page, "Guide", guide);
      return {
        name: getText(page, "Name"),
        slug,
        guide,
        period: projectPeriod(page),
        summary: getText(page, "Summary") || undefined,
        description: paragraphText || getText(page, "Description"),
        tech: getText(page, "tech")
          .split(",")
          .map((t) => t.trim())
          .filter(Boolean),
        publication: legacyRepoLink ? null : publication || null,
        publicationUrl: legacyRepoLink ? undefined : publicationUrl || undefined,
        repoUrl: visibleRepoUrl,
        category: normalizeProjectCategory(getText(page, "Category")),
        rank: getNumber(page, "Rank"),
        lead: getText(page, "Lead") || undefined,
        expanded: splitParagraphs(getText(page, "Story")),
        problem: getText(page, "Problem") || undefined,
        approach: getText(page, "Approach") || undefined,
        outcome: getText(page, "Outcome") || undefined,
        illustration: getText(page, "Illustration") || undefined,
        content,
        cardSummary: getText(page, "Card Summary") || undefined,
        features: toPairs(getText(page, "Features")).map(([name, detail]) => ({ name, detail })),
        flow: toLines(getText(page, "Flow")),
        captions: toLines(getText(page, "Captions")),
        apkNote: getText(page, "APK Note") || undefined,
        doorbellAccess: getText(page, "Doorbell Access") || undefined,
      };
    })
  );

  // Education — sorted by start date descending
  const educationPages = (await queryAll(educationDbId))
    .sort((a, b) => {
      const da = getDate(a, "Start Date");
      const db = getDate(b, "Start Date");
      return db.localeCompare(da);
    });

  const education = await Promise.all(
    educationPages.map(async (page) => {
      const blocks = await fetchPageBlocks(page.id);
      return {
        institution: getText(page, "Institution"),
        degree: getText(page, "Degree"),
        score: getText(page, "GPA"),
        period: dateToPeriod(
          getDate(page, "Start Date"),
          getDate(page, "End Date"),
          getBool(page, "Current")
        ),
        location: getText(page, "Location"),
        content: await extractContent(blocks),
      };
    })
  );

  // Publications — sorted by date descending
  const publicationPages = (await queryAll(publicationsDbId))
    .sort((a, b) => {
      const da = getDate(a, "Date");
      const db = getDate(b, "Date");
      return db.localeCompare(da);
    });

  const publications = await Promise.all(
    publicationPages.map(async (page) => {
      const blocks = await fetchPageBlocks(page.id);
      const dateStr = getDate(page, "Date");
      const date = dateStr
        ? new Date(dateStr).toLocaleDateString("en-US", { month: "long", year: "numeric" })
        : "";
      return {
        title: getText(page, "Title"),
        venue: getText(page, "Publication"),
        date,
        url: getText(page, "URL") || undefined,
        content: await extractContent(blocks),
      };
    })
  );

  const newest = (...groups: PageObjectResponse[][]) =>
    groups.flat().map((page) => page.last_edited_time).sort().at(-1)?.slice(0, 10) ?? "";
  const edited = {
    home: newest(personalPages, configPages, experiencePages, projectPages),
    whoami: newest(personalPages, educationPages, publicationPages),
    experience: newest(experiencePages),
    projects: newest(projectPages, publicationPages),
    ...Object.fromEntries(projectPages.map((page) => [getText(page, "Slug"), newest([page])])),
  };

  const output = {
    _meta: {
      synced_at: new Date().toISOString(),
      source: "notion",
      edited,
    },
    config,
    descriptions,
    profiles,
    copy,
    personal,
    homeMetrics,
    homeCards,
    experience,
    projects: selectPortfolioProjects(projects),
    skills,
    education,
    publications,
  };

  // Stop here rather than publish a site with missing text. The live site stays as it is.
  const missing = Object.entries({
    "Personal: Name": personal.name,
    "Personal: tagline": personal.tagline,
    "Personal: email": personal.email,
    Experience: experience.length,
    Education: education.length,
    Publications: publications.length,
    "Config: skills": skills.length,
    "Config: neo_bio": copy.neoBio.length,
    "Config: neo_projects": copy.neoProjects.length,
    "Config: personal_bio": copy.personalBio.length,
    "Config: experience_intro": copy.experienceIntro,
    "Config: experience_topics": copy.experienceTopics,
    "Config: contact_intro": copy.contactIntro,
  }).filter(([, value]) => !value).map(([name]) => name);
  if (missing.length) throw new Error(`Missing in Notion: ${missing.join(", ")}`);
  if (!/^\/[\w.-]+\.pdf$/.test(config.resume_path)) {
    throw new Error("Config: resume_path must be a PDF address such as /Resume.pdf");
  }
  await downloadFile(personalPage, "Resume", config.resume_path);
  await downloadFile(personalPage, "Social Card", "og.png");

  const outPath = join(process.cwd(), "public", "notion-data.json");
  writeFileSync(outPath, JSON.stringify(output, null, 2));
  console.log(`Done. Written to ${outPath}`);
}

main().catch((err) => {
  console.error(err.message ?? err);
  process.exit(1);
});
