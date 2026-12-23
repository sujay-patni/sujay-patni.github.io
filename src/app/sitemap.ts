import type { MetadataRoute } from "next";
import { SITE_URL, getAllRoutes, getIndexedRoute } from "@/lib/routes";
import data from "../../public/notion-data.json";

export const dynamic = "force-static";

const edited: Record<string, string> = data._meta.edited;

/** Only pages with their own content. Dates come from Notion, so they change only when the text does. */
export default function sitemap(): MetadataRoute.Sitemap {
  const paths = new Set(
    getAllRoutes()
      .filter(([section]) => section !== "home" && section !== "help")
      .map((route) => getIndexedRoute(route).join("/")),
  );
  return ["", ...paths].map((path) => ({
    url: `${SITE_URL}/${path && `${path}/`}`,
    lastModified: edited[path.split("/").at(-1) || "home"] || undefined,
  }));
}
