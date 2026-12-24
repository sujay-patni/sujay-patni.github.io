import type { ContentBlock, ProjectItem } from "@/types/portfolio";

// Files, sizes and page order only. All project text comes from Notion, because
// this repository is public.
type ProjectImage = Extract<ContentBlock, { type: "image" }>;
type CatalogEntry = Pick<ProjectItem, "logo" | "androidApk" | "clip" | "rank"> & {
  slug: string;
  images?: ProjectImage[];
};

/** What the sync script reads from Notion for each project. */
export type SourceProject = ProjectItem & { captions: string[]; apkNote?: string };

function screenshot(file: string, width: number, height: number, extension = "png"): ProjectImage {
  return { type: "image", src: `/images/projects/${file}.${extension}`, width, height };
}

/** Screen recordings are made on an emulator with made-up data. */
function recording(file: string): ProjectItem["clip"] {
  return { src: `/clips/${file}.mp4`, poster: `/clips/${file}.webp`, width: 720, height: 1600 };
}

const catalog: CatalogEntry[] = [
  {
    slug: "quill",
    rank: 3,
    logo: "/images/projects/quill-logo.png",
    clip: recording("quill"),
    androidApk: {
      file: "Quill-0.2.2.apk",
      version: "0.2.2",
      bytes: 84933202,
      sha256: "3d39c5bb4030da42333a19e43c0d5a649712b076e93cb01a4ee9f0f362b37a98",
    },
    images: [
      screenshot("quill-demo-shelf", 447, 1000),
      screenshot("quill-demo-reader", 447, 1000, "webp"),
    ],
  },
  {
    slug: "orbit",
    rank: 2,
    logo: "/images/projects/orbit-logo.png",
    clip: recording("orbit"),
    androidApk: {
      file: "orbit-0.8.0-16.apk",
      version: "0.8.0",
      bytes: 83471001,
      sha256: "83d791716fc3586f69747c24c54d0d6b201a6c748416d7d3095ae88ac7a5d73e",
    },
    images: [
      screenshot("orbit-sample-accounts", 360, 640),
      screenshot("orbit-amount-entry", 360, 640),
      screenshot("orbit-categories", 360, 640),
    ],
  },
  {
    slug: "vault",
    rank: 5,
    logo: "/images/projects/vault-logo.png",
    clip: recording("vault"),
    androidApk: {
      file: "vault-0.5.0.apk",
      version: "0.5.0",
      bytes: 53679324,
      sha256: "0d7af04e38dc8fc9618655d66c5c0d2f22e7cc4c8d9da0f1e9177ec1b2cb9db8",
    },
    images: [
      screenshot("vault-list", 824, 1784),
      screenshot("vault-add", 824, 1784),
    ],
  },
  {
    slug: "routine-manager",
    rank: 4,
    logo: "/images/projects/rise-logo.png",
    clip: recording("rise"),
    androidApk: {
      file: "rise-1.1.0-2.apk",
      version: "1.1.0",
      bytes: 108584204,
      sha256: "818b1702b2d0daa0c6fb19bd1404928ed082f70c6fe4c806c031b9651996aa13",
    },
    images: [
      screenshot("rise-habit-editor", 447, 1000),
      screenshot("rise-settings", 358, 800),
    ],
  },
  {
    slug: "notion-sync",
    rank: 6,
  },
  {
    slug: "claude-multi-account",
    rank: 7,
  },
  {
    slug: "doorbell",
    rank: 1,
    logo: "/images/projects/doorbell-logo.png",
    clip: recording("doorbell"),
    androidApk: {
      file: "doorbell-0.8.0-3.apk",
      version: "0.8.0",
      bytes: 60052885,
      sha256: "1d94c69457c7064cd6cc0e3b66be85e07f810355be4b972c08b5c9c4a331cb0a",
    },
    images: [
      screenshot("doorbell-home", 824, 1784),
      screenshot("doorbell-apps", 1240, 2772),
      screenshot("doorbell-pair", 824, 1784),
    ],
  },
];

export function selectPortfolioProjects(projects: SourceProject[]): ProjectItem[] {
  return catalog.map(({ slug, images, androidApk, ...presentation }) => {
    const found = projects.find((project) => project.slug === slug);
    if (!found) throw new Error(`No project in Notion has the Slug "${slug}".`);
    const { captions, apkNote, ...source } = found;
    const paths = new Set((images ?? []).map(({ src }) => src));
    const content = images
      ? [
          ...images.map((image, i) => ({ ...image, alt: captions[i] })),
          ...(source.content ?? []).filter((block) => block.type !== "image" || !paths.has(block.src)),
        ]
      : source.content;
    return {
      ...source,
      ...presentation,
      ...(androidApk && { androidApk: { ...androidApk, note: apkNote } }),
      slug,
      content,
    };
  });
}
