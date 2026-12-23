import JsonLd from "@/components/JsonLd";
import PortfolioShell from "@/components/PortfolioShell";
import { SITE_URL } from "@/lib/routes";
import json from "../../public/notion-data.json";
import type { PortfolioData } from "@/types/portfolio";

const data = json as unknown as PortfolioData;
const person = { "@id": `${SITE_URL}/#person` };
const structuredData = {
  "@context": "https://schema.org",
  "@graph": [
    { "@type": "WebSite", "@id": `${SITE_URL}/#website`, url: `${SITE_URL}/`, name: data.personal.name, publisher: person },
    { "@type": "ProfilePage", url: `${SITE_URL}/`, dateModified: data._meta.edited.home || undefined, mainEntity: person },
  ],
};

export default function HomePage() {
  return (
    <>
      <JsonLd data={structuredData} />
      <PortfolioShell initialPage="home" />
    </>
  );
}
