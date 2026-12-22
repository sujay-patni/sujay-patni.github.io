// Draws type with characters: finds the grid cells that a piece of text covers.
export interface Cell {
  x: number;
  y: number;
}

/** Cells of size sx by sy covered by `text`, stretched to fill the given box. */
export function letters(
  text: string,
  box: { x: number; y: number; w: number; h: number },
  sx: number,
  sy: number,
  font: string,
): Cell[] {
  const S = 5; // samples per cell edge
  const nx = Math.round(box.w / sx);
  const ny = Math.round(box.h / sy);
  const canvas = document.createElement("canvas");
  canvas.width = nx * S;
  canvas.height = ny * S;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx || !nx || !ny) return [];
  ctx.font = font;
  const m = ctx.measureText(text);
  const kx = canvas.width / (m.actualBoundingBoxLeft + m.actualBoundingBoxRight);
  const ky = canvas.height / (m.actualBoundingBoxAscent + m.actualBoundingBoxDescent);
  ctx.setTransform(kx, 0, 0, ky, m.actualBoundingBoxLeft * kx, m.actualBoundingBoxAscent * ky);
  ctx.fillText(text, 0, 0);
  const { data } = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const cells: Cell[] = [];
  for (let row = 0; row < ny; row++) {
    for (let col = 0; col < nx; col++) {
      let sum = 0;
      for (let v = 0; v < S; v++)
        for (let u = 0; u < S; u++) sum += data[((row * S + v) * canvas.width + col * S + u) * 4 + 3];
      if (sum / (S * S * 255) > 0.46) cells.push({ x: box.x + col * sx, y: box.y + row * sy });
    }
  }
  return cells;
}

/** The font family that next/font generated for this theme. */
export function face(el: Element) {
  return getComputedStyle(el).getPropertyValue("--t2-mono").trim() || "monospace";
}

export const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Turns "Spring Boot", "Redis" into "SPRINGBOOT.REDIS." */
export function spelling(words: string[]) {
  const text = words.map((w) => w.toUpperCase().replace(/[^A-Z0-9+]/g, "")).filter(Boolean);
  return [...new Set(text)].join(".") + ".";
}
