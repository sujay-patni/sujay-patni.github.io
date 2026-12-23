import type { Metadata } from "next";
import PortfolioShell from "@/components/PortfolioShell";
import { getAllRoutes, getCanonicalRoute } from "@/lib/routes";
import data from "../../../public/notion-data.json";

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
  const description = project?.summary || experience?.summary ||
    `${label} from the engineering portfolio of ${data.personal.name}.`;
  const url = `/${route.join("/")}/`;
  const image = project
    ? { url: `/og/${project.slug}.png`, width: 1200, height: 630, alt: `${label}. ${description}` }
    : "/og.png";

  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: { type: "website", url, title, description, images: [image] },
    twitter: { card: "summary_large_image", title, description, images: [image] },
  };
}

export default async function RoutePage({ params }: { params: Promise<RouteParams> }) {
  const [section, entry] = getCanonicalRoute((await params).route);
  const initialPage = section === "home" || section === "experience" || section === "projects" ? section : undefined;
  return <PortfolioShell initialPage={initialPage} initialDetail={entry} />;
}
