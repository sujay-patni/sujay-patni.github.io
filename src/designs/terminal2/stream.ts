// Characters falling behind every page. On the home page they also form the name,
// which falls away as the visitor scrolls. Positions depend only on the scroll
// offset, so scrolling back rebuilds the name.
import { calm, face, letters } from "./letters";

export const RAIN = "ｱｲｳｴｵｶｷｸｹｺｻｼｽｾｿﾀﾁﾂﾃﾄﾅﾆﾇﾈﾉﾊﾋﾌﾍﾎﾏﾐﾑﾒﾓﾔﾕﾖﾗﾘﾙﾚﾛﾜﾝ0123456789";
const INTRO = 1500;
export interface StreamParts {
  root: HTMLElement;
  lines: string[];
  fill: string;
  /** The home page opening, which holds the name. Other pages have none. */
  hero: HTMLElement | null;
  /** The words under the name, which stands right above them. */
  say: HTMLElement | null;
  /** Selector for text that characters must stay dim behind. */
  quiet: string;
  intro: boolean;
  /** Fewer falling characters, for a page with something else to look at. */
  sparse?: boolean;
}

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));

export function createStream(canvas: HTMLCanvasElement, parts: StreamParts) {
  const { root, hero, say } = parts;
  const ctx = canvas.getContext("2d", { alpha: false })!;
  const mono = face(root);
  const chars = [...new Set(RAIN + parts.fill + "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789")];
  const index = new Map(chars.map((c, i) => [c, i]));
  const word = [...parts.fill].map((c) => index.get(c) ?? 0);
  const off = new AbortController();
  const listen = { passive: true, signal: off.signal } as const;

  let W = 0, H = 0, dpr = 1, cw = 9, ch = 13, cols = 0, rows = 0, pageW = 0;
  let bg = "", accent = "", atlas = document.createElement("canvas"), aw = 0, ah = 0;
  // Background rain, one entry per grid cell.
  let rainGlyph = new Uint16Array(0), rainLight = new Float32Array(0);
  let drops: { y: number; v: number; on: boolean }[] = [];
  // Travelling characters.
  let M = 0, delay = new Float32Array(0), seed = new Uint16Array(0), hot = new Float32Array(0);
  let ox = new Float32Array(0), oy = new Float32Array(0), vx = new Float32Array(0), vy = new Float32Array(0);
  let px = new Float32Array(0), py = new Float32Array(0), glyphs = new Uint16Array(0), end = 0;
  let quiet: { x: number; y: number; w: number; h: number }[] = [];
  let born = 0, paused = false, moving = false, ready = false, dead = false;
  let last = 0, tick = 0, lastY = 0, rush = 0, raf = 0;
  // The gravity and blackhole commands: the name falls and piles up, or circles the pointer. It always puts itself back.
  let force: "gravity" | "blackhole" | null = null, forceEnds = 0, floor = new Float32Array(0);
  // Characters picked up with the mouse, and how closely each one follows it.
  let held: { k: number; w: number; x: number; y: number }[] = [], grab = { x: 0, y: 0 };
  const mouse = { x: 0, y: 0, px: 0, py: 0, fresh: -1e9 };
  const ripples: { x: number; y: number; t: number; r: number; v: number }[] = [];

  const pick = () => (Math.random() * RAIN.length) | 0;
  const place = (el: Element) => {
    const r = el.getBoundingClientRect();
    return { x: r.left, y: r.top + scrollY, w: r.width, h: r.height };
  };
  /** The grid cells that the name covers. */
  function name() {
    if (!say) return [];
    // One line on wide screens, one word per line on phones.
    const lines = pageW > 820 ? [parts.lines.join(" ")] : parts.lines;
    const text = place(say), pad = text.x, gap = ch * 1.5, n = lines.length;
    const longest = Math.max(...lines.map((l) => l.length));
    const top = 60 + ch * 3, bottom = text.y - ch * 2;
    // On phones each word fills the width, so the height is held near the letter width to keep the letters from stretching.
    const lh = Math.min((bottom - top - gap * (n - 1)) / n, (pageW - pad * 2) / (longest * (pageW > 820 ? 0.72 : 0.76)));
    const w = Math.min(pageW - pad * 2, lh * longest * 1.15);
    const y0 = Math.max(top, bottom - lh * n - gap * (n - 1));
    return lines.flatMap((line, i) =>
      letters(line, { x: pad, y: y0 + i * (lh + gap), w: (w * line.length) / longest, h: lh }, cw, ch, `800 100px ${mono}`));
  }

  function populate(count: number) {
    M = count;
    // Neighbouring characters leave together, which reads as falling columns.
    delay = Float32Array.from({ length: M }, (_, k) =>
      0.6 * Math.abs((Math.sin((((k / M) * 90) | 0) * 12.9898) * 43758.5453) % 1) + 0.4 * Math.random());
    seed = Uint16Array.from({ length: M }, pick);
    hot = new Float32Array(M);
    [ox, oy, vx, vy] = [0, 0, 0, 0].map(() => new Float32Array(M)) as [
      Float32Array<ArrayBuffer>, Float32Array<ArrayBuffer>, Float32Array<ArrayBuffer>, Float32Array<ArrayBuffer>];
  }

  function measure() {
    pageW = document.documentElement.clientWidth;
    const cells = name(), box = hero ? place(hero) : { y: 0, h: 0 };
    if (cells.length !== M) populate(cells.length);
    px = Float32Array.from(cells, (c) => c.x);
    py = Float32Array.from(cells, (c) => c.y);
    glyphs = Uint16Array.from(cells, (_, i) => word[i % word.length]);
    end = box.y + box.h;
    quiet = [...root.querySelectorAll(parts.quiet)].map(place);
  }

  function size() {
    const css = getComputedStyle(root);
    bg = css.getPropertyValue("--bg").trim();
    accent = css.getPropertyValue("--accent").trim();
    const bright = css.getPropertyValue("--text").trim();
    W = canvas.clientWidth; H = canvas.clientHeight;
    if (!W || !H) return;
    dpr = Math.min(2, devicePixelRatio || 1, Math.sqrt(5.2e6 / (W * H)));
    cw = W < 640 ? 5 : 7;
    ch = Math.round(cw * 1.45);
    cols = Math.ceil(W / cw);
    rows = Math.ceil(H / ch) + 1;
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    rainGlyph = Uint16Array.from({ length: cols * rows }, pick);
    rainLight = new Float32Array(cols * rows);
    drops = Array.from({ length: cols }, () => ({ y: -Math.random() * rows * 1.6, v: 0.25 + Math.random() * 0.45, on: Math.random() < (parts.sparse ? 0.12 : 0.5) }));
    // Every glyph is drawn once in each colour, then copied from here.
    const zoom = dpr * 1.4;
    aw = Math.round(cw * zoom);
    ah = Math.round(ch * zoom);
    atlas = document.createElement("canvas");
    atlas.width = chars.length * aw;
    atlas.height = ah * 2;
    const a = atlas.getContext("2d")!;
    a.textAlign = "center";
    a.textBaseline = "middle";
    a.font = `700 ${cw * 1.22 * zoom}px ${mono}`;
    [accent, bright].forEach((color, row) => {
      a.fillStyle = color;
      chars.forEach((c, i) => a.fillText(c, (i + 0.5) * aw, (row + 0.54) * ah));
    });
  }

  // The rain drifts with the page, a little slower than the content.
  const drift = () => (scrollY * 0.35) % (rows * ch);

  function light(x: number, y: number, v: number) {
    const col = (x / cw) | 0, row = ((((y + drift()) / ch) | 0) % rows + rows) % rows;
    if (col < 0 || col >= cols) return;
    const i = row * cols + col;
    if (rainLight[i] < v) { rainLight[i] = v; rainGlyph[i] = pick(); }
  }

  function rain() {
    for (let i = 0; i < rainLight.length; i++) if (rainLight[i]) rainLight[i] = rainLight[i] < 0.05 ? 0 : rainLight[i] * 0.925;
    for (let x = 0; x < cols; x++) {
      const d = drops[x];
      if (!d.on) {
        if (Math.random() < (parts.sparse ? 0.0012 : 0.005) + rush * 0.03) { d.on = true; d.y = -1; d.v = 0.25 + Math.random() * 0.45; }
        continue;
      }
      const from = Math.floor(d.y);
      d.y += d.v * (1 + rush * 2.5);
      for (let y = Math.max(0, from + 1); y <= Math.min(rows - 1, Math.floor(d.y)); y++) {
        rainLight[y * cols + x] = 1;
        rainGlyph[y * cols + x] = pick();
      }
      if (d.y > rows) d.on = false;
    }
  }

  /** How far the name has fallen apart: 0 at the top of the page, 1 when the opening has almost gone. */
  const gone = () => (end ? clamp((scrollY - 24) / (end * 0.7)) : 1);

  function glyph(i: number, x: number, y: number, a: number, bright = false) {
    ctx.globalAlpha = a;
    ctx.drawImage(atlas, i * aw, bright ? ah : 0, aw, ah, x, y, cw, ch);
  }

  function clear() {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.globalAlpha = 1;
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);
  }

  /** Reduced motion: the name simply sits where it belongs. */
  function drawStill() {
    clear();
    for (let k = 0; k < M; k++) {
      const y = py[k] - scrollY;
      if (y > -20 && y < H) glyph(glyphs[k], px[k], y, 0.92);
    }
  }

  function push(k: number, dx: number, dy: number, d: number, force: number, glow: number) {
    vx[k] += (dx / (d + 1)) * force;
    vy[k] += (dy / (d + 1)) * force;
    hot[k] = Math.max(hot[k], glow);
    moving = true;
  }

  function draw(now: number, dt: number) {
    clear();
    const top = scrollY, up = drift(), span = rows * ch;
    for (let i = 0; i < rainLight.length; i++) {
      const v = rainLight[i];
      if (v <= 0.03) continue;
      let y = ((i / cols) | 0) * ch - up;
      if (y < -ch) y += span;
      glyph(rainGlyph[i], (i % cols) * cw, y, v > 0.93 ? 0.75 : v * 0.42, v > 0.93);
    }

    const fall = gone();
    const arrival = clamp((now - born) / INTRO), step = Math.min(dt, 40) / 16.7, drag = 0.84 ** step;
    const speed = Math.hypot(mouse.x - mouse.px, mouse.y - mouse.py), stir = !paused && now - mouse.fresh < 120;
    const beat = Math.floor(now / 90);
    let resting = true;
    if (force && now > forceEnds) force = null;
    for (const { k, w, x, y } of held) {
      ox[k] = x + (mouse.x - grab.x) * w;
      oy[k] = y + (mouse.y - grab.y) * w;
      vx[k] = vy[k] = 0;
      hot[k] = Math.max(hot[k], w * 0.5);
      moving = true;
    }

    for (let k = 0; k < M; k++) {
      const arriving = clamp((arrival - delay[k] * 0.55) / 0.45), leaving = clamp((fall - delay[k] * 0.5) / 0.5);
      const flying = arriving < 1 || leaving > 0;
      const a = 0.92 * (1 - leaving);
      const y = py[k] - (1 - arriving) ** 2 * (py[k] + 80 + delay[k] * 260) + leaving ** 2 * H * 0.6 - top;
      if (a < 0.02 || y < -60 || y > H + 60) continue;
      const X = px[k] + ox[k], Y = y + oy[k];
      if (stir && !held.length && !force) {
        const dx = X - mouse.x, dy = Y - mouse.y, d = Math.hypot(dx, dy);
        if (d < 96) push(k, dx, dy, d, (1 - d / 96) * Math.min(5, 0.5 + speed * 0.12) * step, 1.15 - d / 96);
      }
      for (const r of ripples) {
        const dx = X - r.x, dy = Y - r.y, d = Math.hypot(dx, dy);
        if (Math.abs(d - r.r) < 24) push(k, dx, dy, d, 1.5 * r.v * step, r.v);
      }
      if (force) {
        moving = true;
        if (force === "gravity") {
          vy[k] += 0.62 * step;
          ox[k] += vx[k] * step;
          oy[k] += vy[k] * step;
          if (y + oy[k] > floor[k]) { oy[k] = floor[k] - y; vy[k] *= -0.28; vx[k] *= 0.6; }
        } else {
          const dx = mouse.x - X, dy = mouse.y - Y, d = Math.hypot(dx, dy) + 1, pull = Math.min(1.5, 190 / d) * step;
          vx[k] = (vx[k] + (dx / d) * pull - (dy / d) * pull * 0.8) * 0.965 ** step;
          vy[k] = (vy[k] + (dy / d) * pull + (dx / d) * pull * 0.8) * 0.965 ** step;
          ox[k] += vx[k] * step;
          oy[k] += vy[k] * step;
          hot[k] = Math.max(hot[k], 0.9 - d / 160);
        }
        resting = false;
      } else if (moving) {
        vx[k] = (vx[k] - ox[k] * 0.07 * step) * drag;
        vy[k] = (vy[k] - oy[k] * 0.07 * step) * drag;
        ox[k] += vx[k] * step;
        oy[k] += vy[k] * step;
        if (Math.abs(ox[k]) + Math.abs(oy[k]) + Math.abs(vx[k]) + Math.abs(vy[k]) > 0.1) resting = false;
        else ox[k] = oy[k] = vx[k] = vy[k] = 0;
      }
      hot[k] = hot[k] > 0.02 ? hot[k] * 0.93 ** step : 0;
      const g = flying || hot[k] > 0.6 ? (seed[k] + beat + k) % RAIN.length : glyphs[k];
      if (!flying) {
        // Phones draw the letters small, so their shape needs a stronger tint to read.
        ctx.globalAlpha = W < 640 ? 0.3 : 0.16;
        ctx.fillStyle = accent;
        ctx.fillRect(X, Y, cw, ch);
      }
      if (flying && k % 3 === 0) { // a short tail
        glyph((g + 7) % RAIN.length, X, Y - ch, a * 0.4);
        glyph((g + 19) % RAIN.length, X, Y - ch * 2, a * 0.18);
      }
      glyph(g, X, Y, Math.min(1, a + hot[k] * 0.4), hot[k] > 0.35 || (flying && k % 9 === 0));
    }
    if (resting && !held.length) moving = false;

    // Keep reading text clear: everything behind it drops to a whisper.
    ctx.globalAlpha = 0.86;
    ctx.fillStyle = bg;
    for (const r of quiet) {
      const y = r.y - top;
      if (y < H && y + r.h > 0) ctx.fillRect(r.x - 10, y - 6, r.w + 20, r.h + 12);
    }
  }

  function frame(now: number) {
    raf = requestAnimationFrame(frame);
    if (document.hidden) return;
    const dt = Math.min(200, now - last || 16), moved = scrollY - lastY;
    const busy = moved || moving || ripples.length || now - mouse.fresh < 900 ||
      now - born < INTRO + 100;
    // At rest only the rain moves, so there is no need to draw every frame.
    if (!busy && (paused || now - tick < 45)) return;
    last = now;
    lastY = scrollY;
    rush += (clamp(Math.abs(moved) / dt / 3) - rush) * 0.2;
    if (paused) ripples.length = 0;
    else {
      if (now - tick > 400) tick = now - 400;
      for (; now - tick >= 45; tick += 45) rain();
      if (now - mouse.fresh < 60) {
        const n = (Math.ceil(Math.hypot(mouse.x - mouse.px, mouse.y - mouse.py) / 14) + 1) * 10;
        for (let j = 0; j < n; j++) {
          const p = Math.random(), a = Math.random() * 6.283, r = Math.random() * 52;
          light(mouse.px + (mouse.x - mouse.px) * p + Math.cos(a) * r, mouse.py + (mouse.y - mouse.py) * p + Math.sin(a) * r, 0.65 + Math.random() * 0.35);
        }
      }
      for (const r of ripples) {
        r.r = (now - r.t) * 0.5;
        r.v = 1 - r.r / 300;
        for (let a = 0; a < 6.283; a += (cw * 1.4) / Math.max(20, r.r)) light(r.x + Math.cos(a) * r.r, r.y + Math.sin(a) * r.r, r.v);
      }
      while (ripples.length && ripples[0].v <= 0) ripples.shift();
    }
    draw(now, dt);
    mouse.px = mouse.x;
    mouse.py = mouse.y;
  }

  function touch(x: number, y: number) {
    const now = performance.now();
    if (now - mouse.fresh > 200) { mouse.px = x; mouse.py = y; }
    mouse.x = x;
    mouse.y = y;
    mouse.fresh = now;
  }
  /** Runs one of those commands on the name. */
  function apply(kind: "gravity" | "blackhole") {
    if (!M || calm() || paused) return;
    const now = performance.now(), piles = new Uint16Array(cols + 1), low = innerWidth > 820 ? 56 : 8;
    // The lowest characters land first, so the pile has the order of the name.
    floor = new Float32Array(M);
    for (const k of Array.from({ length: M }, (_, i) => i).sort((a, b) => py[b] - py[a])) {
      vx[k] = kind === "gravity" ? (Math.random() - 0.5) * 3 : 0;
      vy[k] = kind === "gravity" ? -Math.random() * 4 : 0;
      floor[k] = H - low - ch - piles[Math.min(cols, (px[k] / cw) | 0)]++ * ch * 0.8;
    }
    if (now - mouse.fresh > 4000) { mouse.x = W / 2; mouse.y = H * 0.42; }
    force = kind;
    forceEnds = now + (kind === "gravity" ? 3400 : 4600);
    moving = true;
  }
  const still = () => { if (ready && calm()) drawStill(); };
  function layout(recolor = false) {
    if (dead) return;
    if (recolor || canvas.clientWidth !== W || canvas.clientHeight !== H) size();
    measure();
    still();
  }

  const resized = new ResizeObserver(() => layout());
  const recolored = new MutationObserver(() => layout(true));

  root.dataset.live = "";
  void document.fonts.load(`800 40px ${mono}`).catch(() => {}).then(() => {
    if (dead) return;
    layout();
    ready = true;
    born = parts.intro && scrollY < 60 ? performance.now() : -1e9;
    resized.observe(document.body);
    recolored.observe(root, { attributes: true, attributeFilter: ["data-theme"] });
    addEventListener("resize", () => layout(), listen);
    addEventListener("scroll", still, listen);
    addEventListener("pointermove", (e) => { if (e.pointerType !== "touch") touch(e.clientX, e.clientY); }, listen);
    addEventListener("touchmove", (e) => touch(e.touches[0].clientX, e.touches[0].clientY), listen);
    addEventListener("t2:force", (e) => apply((e as CustomEvent).detail), listen);
    const drop = () => { held = []; };
    addEventListener("pointerup", drop, listen);
    addEventListener("pointercancel", drop, listen);
    addEventListener("pointerdown", (e) => {
      if (e.pointerType === "mouse" && e.button === 0 && !calm() && !paused && !force) {
        grab = { x: e.clientX, y: e.clientY };
        touch(e.clientX, e.clientY);
        for (let k = 0; k < M; k++) {
          const d = Math.hypot(px[k] + ox[k] - e.clientX, py[k] + oy[k] - scrollY - e.clientY);
          if (d < 84) held.push({ k, w: 1 - (d / 84) ** 2, x: ox[k], y: oy[k] });
        }
        // Picking up the name replaces the ripple.
        if (held.length) return;
      }
      if (calm() || paused || document.querySelector("dialog[open]")) return;
      ripples.push({ x: e.clientX, y: e.clientY, t: performance.now(), r: 0, v: 1 });
      if (ripples.length > 4) ripples.shift();
    }, listen);
    if (calm()) still();
    else raf = requestAnimationFrame(frame);
  });

  return {
    pause(value: boolean) { paused = value; },
    destroy() {
      dead = true;
      cancelAnimationFrame(raf);
      off.abort();
      resized.disconnect();
      recolored.disconnect();
      delete root.dataset.live;
    },
  };
}
export type Stream = ReturnType<typeof createStream>;

/** Brightness per cell from 0 to 1. Light screenshots are inverted so their text stands out. */
export function luminance(img: HTMLImageElement, crop: [number, number, number, number], nx: number, ny: number) {
  const c = document.createElement("canvas");
  c.width = nx;
  c.height = ny;
  const ctx = c.getContext("2d", { willReadFrequently: true })!;
  // White stands in for whatever is below a screenshot shorter than the frame.
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, nx, ny);
  ctx.drawImage(img, ...crop, 0, 0, nx, ny);
  const { data } = ctx.getImageData(0, 0, nx, ny);
  const out = new Float32Array(nx * ny);
  let sum = 0;
  for (let i = 0; i < out.length; i++) {
    out[i] = (data[i * 4] * 0.3 + data[i * 4 + 1] * 0.59 + data[i * 4 + 2] * 0.11) / 255;
    sum += out[i];
  }
  return sum / out.length > 0.5 ? out.map((v) => 1 - v) : out;
}
