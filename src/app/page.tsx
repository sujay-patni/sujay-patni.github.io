import PortfolioShell from "@/components/PortfolioShell";
import { SITE_URL } from "@/lib/routes";
import data from "../../public/notion-data.json";

const structuredData = {
  "@context": "https://schema.org",
  "@graph": [
    { "@type": "WebSite", url: SITE_URL, name: `${data.personal.name} — Portfolio` },
    { "@type": "ProfilePage", url: SITE_URL, mainEntity: { "@id": `${SITE_URL}/#person` } },
  ],
};

export default function HomePage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData).replace(/</g, "\\u003c") }}
      />
      <PortfolioShell initialPage="home" />
    </>
  );
}
