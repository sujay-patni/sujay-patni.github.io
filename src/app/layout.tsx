import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import notionData from "../../public/notion-data.json";
import type { PortfolioData } from "@/types/portfolio";
import { SITE_URL } from "@/lib/routes";
import { bootScript, themeUrl } from "@/lib/design";
import JsonLd from "@/components/JsonLd";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const viewport: Viewport = { width: "device-width", initialScale: 1 };

const portfolioData = notionData as PortfolioData;
const metadataName = portfolioData.personal.name;
const metadataTitle = portfolioData.personal.title;
const metadataCompany = portfolioData.personal.company;
const metadataSkills = portfolioData.skills
  .flatMap((group) => group.items)
  .slice(0, 5);

const siteTitle = [metadataName, portfolioData.config.search_title || metadataTitle].filter(Boolean).join(" - ");
const siteDescription = portfolioData.descriptions.home || [
  "Personal portfolio of ",
  metadataName,
  metadataTitle ? `, ${metadataTitle}` : "",
  metadataCompany ? ` at ${metadataCompany}` : "",
  ".",
].join("");

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: siteTitle,
  description: siteDescription,
  keywords: [metadataName, metadataTitle, metadataCompany, ...metadataSkills].filter(Boolean),
  authors: metadataName ? [{ name: metadataName }] : [],
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    url: "/",
    siteName: metadataName,
    title: siteTitle,
    description: siteDescription,
    images: ["/og.png"],
  },
  twitter: {
    card: "summary_large_image",
    title: siteTitle,
    description: siteDescription,
    images: ["/og.png"],
  },
};

// "City, State" or "City, State, Country"
const [addressLocality, addressRegion, addressCountry] = portfolioData.personal.location?.split(",").map((part) => part.trim()) ?? [];

// Schema.org Person — gives search engines structured identity data.
const personJsonLd = {
  "@context": "https://schema.org",
  "@type": "Person",
  "@id": `${SITE_URL}/#person`,
  name: metadataName,
  jobTitle: metadataTitle,
  description: siteDescription,
  url: `${SITE_URL}/`,
  email: portfolioData.personal.email ? `mailto:${portfolioData.personal.email}` : undefined,
  address: addressLocality ? { "@type": "PostalAddress", addressLocality, addressRegion, addressCountry } : undefined,
  worksFor: metadataCompany ? { "@type": "Organization", name: metadataCompany } : undefined,
  sameAs: [
    portfolioData.personal.github,
    portfolioData.personal.linkedin,
    ...portfolioData.profiles.map(({ href }) => href),
  ].filter(Boolean),
  alumniOf: portfolioData.education.map((edu) => ({
    "@type": "EducationalOrganization",
    name: edu.institution,
  })),
  knowsAbout: metadataSkills.length ? portfolioData.skills.flatMap((group) => group.items) : undefined,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <body className="h-full flex flex-col overflow-hidden">
        <link rel="preconnect" href={new URL(themeUrl).origin} crossOrigin="anonymous" />
        {portfolioData.config.webmcp_token && <meta httpEquiv="origin-trial" content={portfolioData.config.webmcp_token} />}
        <script dangerouslySetInnerHTML={{ __html: bootScript }} />
        <JsonLd data={personJsonLd} />
        {children}
      </body>
    </html>
  );
}
