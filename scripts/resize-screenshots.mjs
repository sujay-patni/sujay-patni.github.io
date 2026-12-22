// Makes small WebP copies of the project screenshots for the gallery.
// Runs before `npm run dev` and `npm run build`. Originals open in the full view.
import { mkdir, readdir, rm } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { join, parse } from "node:path";
import sharp from "sharp";

const source = fileURLToPath(new URL("../public/images/projects/", import.meta.url));
const output = join(source, "resized");
// Heights cover the 64px button and the 544px viewer on high-density screens.
const sizes = { thumb: 192, view: 1200 };

await rm(output, { recursive: true, force: true });
await mkdir(output, { recursive: true });
const files = (await readdir(source)).filter((file) => /\.(png|webp)$/.test(file) && !file.includes("-logo."));
await Promise.all(files.flatMap((file) =>
  Object.entries(sizes).map(([name, height]) =>
    sharp(join(source, file))
      .resize({ height, withoutEnlargement: true })
      .webp({ quality: 85 })
      .toFile(join(output, `${parse(file).name}.${name}.webp`)),
  ),
));
console.log(`Resized ${files.length} project screenshots.`);
