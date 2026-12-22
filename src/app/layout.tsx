import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import notionData from "../../public/notion-data.json";
import type { PortfolioData } from "@/types/portfolio";
import { SITE_URL } from "@/lib/routes";
import { bootScript, themeUrl } from "@/lib/design";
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

const siteTitle = [metadataName, metadataTitle].filter(Boolean).join(" - ");
const siteDescription = [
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
    siteName: siteTitle,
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

// Schema.org Person — gives search engines structured identity data.
const personJsonLd = {
  "@context": "https://schema.org",
  "@type": "Person",
  "@id": `${SITE_URL}/#person`,
  name: metadataName,
  jobTitle: metadataTitle,
  url: SITE_URL,
  email: portfolioData.personal.email ? `mailto:${portfolioData.personal.email}` : undefined,
  worksFor: metadataCompany ? { "@type": "Organization", name: metadataCompany } : undefined,
  sameAs: [portfolioData.personal.github, portfolioData.personal.linkedin].filter(Boolean),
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
        <script dangerouslySetInnerHTML={{ __html: bootScript }} />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(personJsonLd).replace(/</g, "\\u003c"),
          }}
        />
        {children}
      </body>
    </html>
  );
}
