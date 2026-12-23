import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import sharp from "sharp";
import { shortName, summaryOf } from "@/lib/project-names";
import type { PortfolioData } from "@/types/portfolio";
import json from "../../../../public/notion-data.json";

// The picture that chat and social apps show for a link to a project, made at build time.
const { projects, personal } = json as unknown as PortfolioData;
const PHONE = { width: 330, height: 560 };

export const dynamic = "force-static";
export const dynamicParams = false;

export function generateStaticParams() {
  return projects.map(({ slug }) => ({ file: `${slug}.png` }));
}

const font = (path: string) => readFile(join(process.cwd(), "node_modules", path));

/** The top of the first screenshot, as it looks in a phone. */
async function screen(src: string) {
  const image = await sharp(join(process.cwd(), "public", src))
    .resize({ ...PHONE, fit: "cover", position: "top" })
    .png({ palette: true })
    .toBuffer();
  return `data:image/png;base64,${image.toString("base64")}`;
}

export async function GET(_: Request, { params }: { params: Promise<{ file: string }> }) {
  const { file } = await params;
  const project = projects.find(({ slug }) => `${slug}.png` === file)!;
  const shot = project.content?.find((block) => block.type === "image");
  const [picture, mono, sans] = await Promise.all([
    shot?.type === "image" && screen(shot.src),
    font("@fontsource/martian-mono/files/martian-mono-latin-700-normal.woff"),
    font("next/dist/compiled/@vercel/og/Geist-Regular.ttf"),
  ]);
  const name = shortName(project);
  return new ImageResponse(
    (
      <div style={{ display: "flex", width: "100%", height: "100%", padding: "0 72px", background: "#09090b", color: "#f4f4f5", fontFamily: "Sans" }}>
        <div style={{ display: "flex", flex: 1, flexDirection: "column", justifyContent: "center" }}>
          <div style={{ fontFamily: "Mono", fontSize: name.length > 10 ? 58 : 92, lineHeight: 1.15, letterSpacing: "-0.05em", color: "#34d399" }}>{name}</div>
          <div style={{ marginTop: 28, fontSize: 36, lineHeight: 1.4 }}>{summaryOf(project)}</div>
          <div style={{ marginTop: 44, fontFamily: "Mono", fontSize: 24, letterSpacing: "-0.03em", color: "#a1a1aa" }}>{personal.name}</div>
        </div>
        {picture && (
          // eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text -- drawn into a picture, not a page
          <img src={picture} {...PHONE} style={{ marginLeft: 72, marginTop: 74, border: "2px solid #3f3f46", borderRadius: "36px 36px 0 0" }} />
        )}
      </div>
    ),
    {
      width: 1200,
      height: 630,
      fonts: [
        { name: "Mono", data: mono, weight: 700, style: "normal" },
        { name: "Sans", data: sans, weight: 400, style: "normal" },
      ],
    },
  );
}
