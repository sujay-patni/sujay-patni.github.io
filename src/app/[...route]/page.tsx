import type { Metadata } from "next";
import JsonLd from "@/components/JsonLd";
import PortfolioShell from "@/components/PortfolioShell";
import { shortName, summaryOf } from "@/lib/project-names";
import { SITE_URL, getAllRoutes, getCanonicalRoute, getIndexedRoute } from "@/lib/routes";
import type { PortfolioData } from "@/types/portfolio";
import json from "../../../public/notion-data.json";

const data = json as unknown as PortfolioData;

type RouteParams = {
  route: string[];
};

const sectionTitles: Record<string, string> = {
  experience: "Experience",
  projects: "Projects",
  education: "Education",
  help: "Terminal Help",
  timeline: "Timeline",
  whoami: "About",
  skills: "Skills",
  publications: "Publications",
};

/** Lets Google show "Projects > Name" above a result. */
const trail = (project: PortfolioData["projects"][number]) => ({
  "@context": "https://schema.org",
  "@type": "BreadcrumbList",
  itemListElement: [
    { "@type": "ListItem", position: 1, name: "Projects", item: `${SITE_URL}/projects/` },
    { "@type": "ListItem", position: 2, name: shortName(project), item: `${SITE_URL}/projects/${project.slug}/` },
  ],
});
/** Tells search engines that a project is an Android app they can link to. */
function androidApp(project: PortfolioData["projects"][number]) {
  const base = process.env.NEXT_PUBLIC_PORTFOLIO_APK_BASE_URL, apk = project.androidApk;
  const url = `${SITE_URL}/projects/${project.slug}/`;
  return {
    "@context": "https://schema.org",
    "@type": "MobileApplication",
    "@id": `${url}#app`,
    name: shortName(project),
    description: data.descriptions[project.slug ?? ""] || summaryOf(project),
    url,
    image: project.logo && `${SITE_URL}${project.logo}`,
    operatingSystem: "Android",
    softwareVersion: apk?.version,
    downloadUrl: base && apk ? `${base.replace(/\/$/, "")}/${apk.file}` : undefined,
    featureList: project.features?.map(({ name }) => name),
    offers: { "@type": "Offer", price: 0, priceCurrency: "USD" },
    author: { "@id": `${SITE_URL}/#person` },
  };
}
const papers = {
  "@context": "https://schema.org",
  "@graph": data.publications.map(({ title, venue, url }) => ({
    "@type": "ScholarlyArticle",
    headline: title,
    url,
    isPartOf: { "@type": "Periodical", name: venue },
    author: { "@id": `${SITE_URL}/#person` },
  })),
};

export const dynamicParams = false;

export function generateStaticParams(): RouteParams[] {
  return getAllRoutes().map((route) => ({ route }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<RouteParams>;
}): Promise<Metadata> {
  const route = getCanonicalRoute((await params).route);
  const [section, entry] = route;
  if (section === "home") return {};

  const index = Number(entry) - 1;
  const project = section === "projects" ? data.projects.find(({ slug }) => slug === entry) : undefined;
  const experience = section === "experience" ? data.experience[index] : undefined;
  const label = project?.name ??
    (experience ? `${experience.role} at ${experience.company}` : sectionTitles[section]);
  const title = `${label} | ${data.personal.name}`;
  const description = (!experience && data.descriptions[project?.slug ?? section]) || project?.summary || experience?.summary ||
    `${label} from the engineering portfolio of ${data.personal.name}.`;
  const url = `/${route.join("/")}/`;
  const image = project
    ? { url: `/og/${project.slug}.png`, width: 1200, height: 630, alt: `${label}. ${description}` }
    : "/og.png";

  return {
    title,
    description,
    alternates: { canonical: `/${getIndexedRoute(route).join("/")}/` },
    ...(section === "help" && { robots: { index: false } }),
    openGraph: { type: "website", siteName: data.personal.name, url, title, description, images: [image] },
    twitter: { card: "summary_large_image", title, description, images: [image] },
  };
}

export default async function RoutePage({ params }: { params: Promise<RouteParams> }) {
  const [section, entry] = getCanonicalRoute((await params).route);
  const initialPage = section === "home" || section === "experience" || section === "projects" ? section : undefined;
  const project = section === "projects" && data.projects.find(({ slug }) => slug === entry);
  return (
    <>
      {project && <JsonLd data={trail(project)} />}
      {project && project.category === "product" && <JsonLd data={androidApp(project)} />}
      {section === "whoami" && <JsonLd data={papers} />}
      <PortfolioShell initialPage={initialPage} initialDetail={entry} />
    </>
  );
}
