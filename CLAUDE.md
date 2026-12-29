# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

@AGENTS.md

## Commands

```bash
npm run dev          # start dev server (requires Node 20+)
npm run build        # production build → ./out (static export)
npm run lint         # ESLint
npm run images       # resize project screenshots (also runs before dev and build)
npm run sync:notion  # fetch text, resume and social card from Notion → public/ (requires NOTION_TOKEN, e.g. in .env)
```

Node 20+ is required. If using nvm: `nvm use 20`.

## No personal text in this repository

The repository is public. Bio, contact details, jobs, project descriptions, captions and any other text about the owner live in Notion. Never write them in code, comments or docs. `public/notion-data.json`, `public/og.png`, `public/*.pdf` and `public/images/notion/` are downloaded by the sync and ignored by Git, so a fresh clone needs `npm run sync:notion` before `dev`, `build`, `lint` or `tsc`.

## Architecture

This is a **static Next.js export** deployed to GitHub Pages. There is no server — everything renders client-side from `./out`.

### Data flow

```
Notion databases
  → scripts/sync-notion.ts (runs before every deploy, or npm run sync:notion)
  → public/notion-data.json (ignored by Git, bundled at build time)
  → src/lib/portfolio-data.tsx (PortfolioDataProvider)
  → usePortfolioData() hook
  → all output components + HiddenA11yContent
```

`src/lib/project-catalog.ts` holds only project files, image sizes and page order. The sync matches each entry to a Notion row by `Slug` and stops if one is missing. Projects without a catalog entry are left out.

### Design system

Designs live in `src/designs/<name>/index.tsx`. Only `terminal` exists. To add a new design, create a new folder with a default export and register it in the `DESIGNS` map in `src/app/page.tsx`. The active design is controlled at runtime via the `active_design` key in the Notion Config database (or `config.active_design` in `notion-data.json`).

Theme switching is CSS-only via `data-theme` on `<html>`. All theme variables are defined inline in `src/app/layout.tsx` (not in CSS files — Turbopack strips `[data-theme]` blocks from `globals.css`). Theme persists to `localStorage` key `sp-theme`.

### Terminal design internals

- **Commands** are registered in `src/designs/terminal/lib/commands.tsx` via `initCommands()`, which lazy-loads all output components with `Promise.all` to avoid circular deps. Add new commands here.
- **Output components** live in `src/designs/terminal/components/outputs/`. Each is a `"use client"` component that calls `usePortfolioData()` for data.
- **`clear`** is a built-in command handled in `TerminalPage`, not in the registry.
- **URL deep linking**: `?run=<command>` auto-executes a command after boot.

### Notion CMS schema

The sync script auto-discovers databases by title via `notion.search()`. Property name mapping (Notion → code):

| Database | Key properties |
|---|---|
| Config | Key (title) + Value (text) — key/value rows. Lists use one line per item: skills (`Group: skill, skill`), neo_bio, neo_projects (`slug: note`), app_lines (optional, `slug: words after the app's name` on the Terminal 2.0 home page), personal_bio, personal_bio_links (`words: address`). Plain text: experience_intro, experience_topics, contact_intro, intro (optional, Terminal 2.0). Search and AI: search_title (optional, words after the name in the home page title), meta_descriptions (`page or project slug: text`), profiles (`label: address`), webmcp_token (optional Chrome trial token) |
| Personal | Name (title), title, tagline, email, location, linkedin, github, Resume (file), Social Card (file) |
| Experience | Title (title=role), Company, team, Location, bullets (newline-separated text), Start/End Date, Current (checkbox), Summary, Lead (list lead paragraph), Story (narrative — paragraphs separated by blank lines), Focus (meta scope line), Illustration (select: systems/search/research/quality) |
| Projects | Name (title), Slug, Card Summary, Features (`Name: detail` lines), Flow (lines), Captions (lines, in image order), Guide (file, optional how-to-use PDF), APK Note, Doorbell Access, Summary, Description, tech (comma-separated text), publication, Start/End Date, Current (checkbox → renders "Start – Present"), Category (select: Product/Tool/Research → grouped into subsections), Rank (number — manual order within a section, lower = higher), Lead (card lead paragraph), Story (narrative — paragraphs separated by blank lines), Problem/Approach/Outcome (meta panel lines), Illustration (select: flow/biometric/app/secure/tool/sync) |
| Skills | Not read by the site. Skills come from Config |
| Education | Degree (title), Institution, GPA, Location, Start/End Date |
| Publications | Title (title), Publication (=venue), Date (date), URL |

### Search engines and AI assistants

- Page descriptions and profile links come from the Config keys above. `getIndexedRoute()` in `src/lib/routes.ts` decides which address search engines list, for the canonical link and the sitemap.
- `/llms.txt` and the browser tools in `src/designs/terminal2/agent.ts` (WebMCP) share their text through `src/lib/profile-text.ts`.

### GitHub Actions

- `deploy.yml` — triggers on push to `main`, after the daily GitHub sync, or by hand. Fetches Notion, builds and deploys to GitHub Pages. Requires the `NOTION_TOKEN` secret. To publish a Notion edit right away, run it by hand.
- `sync-github.yml` — runs daily at 6 AM UTC and commits `public/github-data.json`. Each run is followed by a deploy.
- `theme.yml` — changes the default design. See `settings/README.md`.
