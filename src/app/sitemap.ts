import type { MetadataRoute } from "next";
import { SITE_URL, getAllRoutes, getCanonicalRoute } from "@/lib/routes";

export const dynamic = "force-static";

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: `${SITE_URL}/` },
    ...getAllRoutes()
      .filter((segments) => !["home", "help"].includes(segments[0]) && getCanonicalRoute(segments) === segments)
      .map((segments) => ({
        url: `${SITE_URL}/${segments.join("/")}/`,
      })),
  ];
}
