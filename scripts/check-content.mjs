// The site's text lives in Notion, not in this repository. See CLAUDE.md.
import { existsSync } from "node:fs";

if (!existsSync(new URL("../public/notion-data.json", import.meta.url))) {
  console.error("public/notion-data.json is missing. Add NOTION_TOKEN to .env, then run: npm run sync:notion");
  process.exit(1);
}
