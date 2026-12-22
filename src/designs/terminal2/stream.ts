// One stream of characters behind the home page. It forms the name, then flows
// into each scene as the visitor scrolls. Positions depend only on the scroll
// offset, so scrolling back runs the same path in reverse.
import { calm, face, letters } from "./letters";

export const RAIN = "ｱｲｳｴｵｶｷｸｹｺｻｼｽｾｿﾀﾁﾂﾃﾄﾅﾆﾇﾈﾉﾊﾋﾌﾍﾎﾏﾐﾑﾒﾓﾔﾕﾖﾗﾘﾙﾚﾛﾜﾝ0123456789";
const SHADES = ".:-=+*#%@";
const INTRO = 1500;
/** Time a Doorbell request spends on each step, in ms. */
export const HOP = 600;

/** Where a character rests in one scene. `f` is its place along the request path. */
interface Spot {
  x: number;
  y: number;
  a: number;
  s: number;
  g: number;
  f?: number;
}
interface Packed {
  x: Float32Array;
  y: Float32Array;
  a: Float32Array;
  s: Float32Array;
  f: Float32Array;
  g: Uint16Array;
}
interface Scene {
  kind: "name" | "shot" | "path" | "work" | "year" | "mail";
  /** Element whose centre marks where the scene is settled. */
  at?: HTMLElement;
  /** Real content that takes over once the characters arrive. */
  real?: HTMLElement;
  make: () => Spot[];
}
export interface StreamParts {
  root: HTMLElement;
  lines: string[];
  fill: string;
  say: HTMLElement;
  screen?: HTMLElement | null;
  wire?: HTMLElement | null;
  rope?: HTMLElement | null;
  jobs?: HTMLElement | null;
  days?: HTMLElement | null;
  mail?: HTMLElement | null;
  /** Selector for text that characters must stay dim behind. */
  quiet: string;
  intro: boolean;
}

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));

export function createStream(canvas: HTMLCanvasElement, parts: StreamParts) {
  const { root, lines, say, screen, wire, rope, jobs, days, mail } = parts;
  const ctx = canvas.getContext("2d", { alpha: false })!;
  const mono = face(root);
  const chars = [...new Set(RAIN + parts.fill + "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789·" + SHADES)];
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
  let packed: Packed[] = [], stops: number[] = [], quiet: { x: number; y: number; w: number; h: number }[] = [];
  let photo: { img: HTMLImageElement; crop: [number, number, number, number] } | null = null;
  let cur = 0, born = 0, paused = false, moving = false, ready = false, dead = false;
  let pulseAt = -1e9, last = 0, tick = 0, lastY = 0, rush = 0, raf = 0;
  const mouse = { x: 0, y: 0, px: 0, py: 0, fresh: -1e9 };
  const ripples: { x: number; y: number; t: number; r: number; v: number }[] = [];
  const settled: number[] = [];

  const pick = () => (Math.random() * RAIN.length) | 0;
  const place = (el: Element) => {
    const r = el.getBoundingClientRect();
    return { x: r.left, y: r.top + scrollY, w: r.width, h: r.height };
  };
  const spell = (cells: { x: number; y: number; a?: number }[], s = 1): Spot[] =>
    cells.map((c, i) => ({ x: c.x, y: c.y, a: c.a ?? 0.92, s, g: word[i % word.length] }));

  const scenes: Scene[] = [
    {
      kind: "name",
      make() {
        const text = place(say), pad = text.x, gap = ch * 1.5, n = lines.length;
        const longest = Math.max(...lines.map((l) => l.length));
        const top = 60 + ch * 3, bottom = text.y - ch * 2;
        const lh = Math.min((bottom - top - gap * (n - 1)) / n, (pageW - pad * 2) / (longest * 0.72));
        const w = Math.min(pageW - pad * 2, lh * longest * 0.94);
        const y0 = Math.max(top, bottom - lh * n - gap * (n - 1));
        return spell(lines.flatMap((line, i) =>
          letters(line, { x: pad, y: y0 + i * (lh + gap), w: (w * line.length) / longest, h: lh }, cw, ch, `800 100px ${mono}`)));
      },
    },
  ];
  if (screen) scenes.push({
    kind: "shot", at: screen, real: screen,
    make() {
      const r = place(screen), nx = Math.round(r.w / 7), ny = Math.round(r.h / 11);
      const light = photo && luminance(photo.img, photo.crop, nx, ny);
      return Array.from({ length: nx * ny }, (_, i) => {
        const v = light ? light[i] : 0.5;
        return {
          x: r.x + ((i % nx) * r.w) / nx, y: r.y + (((i / nx) | 0) * r.h) / ny,
          a: 0.25 + v * 0.75, s: 7 / cw, g: index.get(SHADES[Math.min(8, (v * 10) | 0)]) ?? 0,
        };
      });
    },
  });
  if (wire) scenes.push({
    kind: "path", at: wire,
    make() {
      const r = place(wire), tall = r.h > r.w, len = tall ? r.h : r.w, wide = tall ? r.w : r.h;
      return Array.from({ length: Math.min(M, tall ? 700 : 1500) }, (_, i) => {
        // Two in five characters gather in a knot at each of the four steps.
        const f = i % 5 < 2 ? (((i * 7) % 4) + 0.5 + (Math.random() + Math.random() - 1) * 0.3) / 4 : Math.random();
        const near = Math.abs(((f * 4) % 1) - 0.5) * 2;
        const thick = wide * (0.07 + 0.36 * Math.exp(-near * near * 22));
        const side = (Math.random() + Math.random() - 1) * thick + Math.sin(f * Math.PI * 4) * wide * 0.1 + wide / 2;
        const [x, y] = tall ? [side, f * len] : [f * len, side];
        return {
          x: r.x + Math.round(x / cw) * cw, y: r.y + Math.round(y / ch) * ch,
          a: 0.45 + Math.random() * 0.5, s: 1, g: word[i % word.length], f,
        };
      });
    },
  });
  if (rope && jobs) scenes.push({
    kind: "work", at: rope,
    make() {
      const r = place(rope), full = Math.floor(r.w / cw), cells: { x: number; y: number; a: number }[] = [];
      const tops = [...jobs.children].map((job) => place(job).y + 14), end = Math.max(...tops) - r.y;
      for (let y = 0; y <= end + ch; y += ch) {
        const knot = tops.some((t) => Math.abs(t - r.y - y) < ch * 1.1);
        const n = knot ? full : Math.max(1, Math.round(full * 0.5 * (1 - (y / r.h) * 0.6)));
        for (let x = 0; x < n; x++) cells.push({ x: r.x + x * cw, y: r.y + y, a: knot ? 1 : 0.5 });
      }
      return spell(cells);
    },
  });
  if (days) scenes.push({
    kind: "year", at: days, real: days,
    make() {
      const s = parseFloat(getComputedStyle(days).fontSize) / (cw * 1.22);
      return [...days.children].filter((d) => (d as HTMLElement).offsetParent).map((d) => {
        const r = place(d);
        return {
          x: r.x + r.w / 2 - (cw * s) / 2, y: r.y + r.h / 2 - (ch * s) / 2,
          a: Number((d as HTMLElement).style.opacity) || 1, s, g: index.get(d.textContent ?? "") ?? 0,
        };
      });
    },
  });
  if (mail) scenes.push({
    kind: "mail", at: mail, real: mail,
    make() {
      const r = place(mail), css = getComputedStyle(mail), pad = parseFloat(css.paddingLeft), size = parseFloat(css.fontSize);
      const sx = Math.max(2.4, size / 11);
      const box = { x: r.x + pad, y: r.y + r.h / 2 - size * 0.42, w: r.w - pad * 2, h: size * 0.95 };
      return spell(letters(mail.textContent ?? "", box, sx, sx * 1.4, `600 100px ${mono}`), (sx / cw) * 1.15);
    },
  });

  // Gives every character one spot per scene in left-to-right order, so columns
  // fall instead of tangling. Spare characters share a spot and stay hidden.
  function pack(spots: Spot[]): Packed {
    if (!spots.length) spots = [{ x: 0, y: 0, a: 0, s: 1, g: 0 }];
    spots.sort((p, q) => p.x - q.x || Math.random() - 0.5);
    const o: Packed = {
      x: new Float32Array(M), y: new Float32Array(M), a: new Float32Array(M),
      s: new Float32Array(M), f: new Float32Array(M), g: new Uint16Array(M),
    };
    let previous = -1;
    for (let k = 0; k < M; k++) {
      const i = Math.floor((k * spots.length) / M), p = spots[i];
      o.x[k] = p.x; o.y[k] = p.y; o.s[k] = p.s; o.g[k] = p.g; o.f[k] = p.f ?? 0;
      o.a[k] = i === previous ? 0 : p.a;
      previous = i;
    }
    return o;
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
    packed = scenes.map((scene, i) => {
      const spots = scene.make();
      if (!i) {
        const count = Math.max(spots.length, pageW < 640 ? 1000 : 1900);
        if (count !== M) populate(count);
      }
      return pack(spots);
    });
    const max = document.documentElement.scrollHeight - innerHeight;
    let previous = -200;
    stops = scenes.map(({ at }) => {
      if (!at) return (previous = 0);
      const r = place(at);
      return (previous = Math.min(max, Math.max(r.y + r.h / 2 - innerHeight / 2, previous + 160)));
    });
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
    cw = W < 640 ? 6 : W < 1100 ? 8 : 9;
    ch = Math.round(cw * 1.45);
    cols = Math.ceil(W / cw);
    rows = Math.ceil(H / ch) + 1;
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    rainGlyph = Uint16Array.from({ length: cols * rows }, pick);
    rainLight = new Float32Array(cols * rows);
    drops = Array.from({ length: cols }, () => ({ y: -Math.random() * rows * 1.6, v: 0.25 + Math.random() * 0.45, on: Math.random() < 0.5 }));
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
        if (Math.random() < 0.005 + rush * 0.03) { d.on = true; d.y = -1; d.v = 0.25 + Math.random() * 0.45; }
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

  /** The scene position for the current scroll offset: 1.5 is halfway from scene 1 to 2. */
  function goal() {
    const y = scrollY, n = stops.length - 1;
    if (y >= stops[n] - 2) return n;
    for (let i = 0; i < n; i++) {
      if (y >= stops[i + 1]) continue;
      const gap = stops[i + 1] - stops[i];
      const from = stops[i] + Math.min(i ? innerHeight * 0.2 : 24, gap * 0.25);
      const to = stops[i + 1] - Math.min(innerHeight * 0.12, gap * 0.2);
      return i + clamp((y - from) / (to - from));
    }
    return n;
  }

  function reveal(i: number) {
    const el = scenes[i]?.real;
    if (!el || settled[i]) return;
    settled[i] = performance.now();
    el.dataset.shown = "";
  }

  function glyph(i: number, x: number, y: number, s: number, a: number, bright = false) {
    ctx.globalAlpha = a;
    ctx.drawImage(atlas, i * aw, bright ? ah : 0, aw, ah, x, y, cw * s, ch * s);
  }

  function clear() {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.globalAlpha = 1;
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);
  }

  /** Reduced motion: each drawing simply sits where it belongs. */
  function drawStill() {
    clear();
    scenes.forEach((scene, i) => {
      if (scene.real) return reveal(i);
      const p = packed[i];
      for (let k = 0; k < M; k++) {
        const y = p.y[k] - scrollY;
        if (p.a[k] && y > -20 && y < H) glyph(p.g[k], p.x[k], y, p.s[k], p.a[k]);
      }
    });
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
      glyph(rainGlyph[i], (i % cols) * cw, y, 1, v > 0.93 ? 0.75 : v * 0.42, v > 0.93);
    }

    const i = Math.max(0, Math.min(scenes.length - 2, Math.floor(cur))), u = cur - i;
    const A = packed[i], B = packed[i + 1] ?? A;
    const arrival = clamp((now - born) / INTRO), step = Math.min(dt, 40) / 16.7, drag = 0.84 ** step;
    const speed = Math.hypot(mouse.x - mouse.px, mouse.y - mouse.py), stir = !paused && now - mouse.fresh < 120;
    const pulse = (now - pulseAt) / (HOP * 4), beat = Math.floor(now / 90);
    const tall = !!wire && wire.clientHeight > wire.clientWidth;
    let resting = true;

    for (let k = 0; k < M; k++) {
      const t = clamp((u - delay[k] * 0.5) / 0.5);
      let x: number, y: number, a: number, s: number, flying: boolean;
      if (arrival < 1 && i === 0) {
        const f = clamp((arrival - delay[k] * 0.55) / 0.45), e = 1 - (1 - f) ** 2;
        x = A.x[k]; a = A.a[k]; s = A.s[k]; flying = f < 1;
        y = A.y[k] - (1 - e) * (A.y[k] + 80 + delay[k] * 260) - top;
      } else {
        const e = t * t * (3 - 2 * t), ex = 1 - (1 - t) ** 3;
        flying = t > 0 && t < 1;
        x = A.x[k] + (B.x[k] - A.x[k]) * ex;
        y = A.y[k] + (B.y[k] - A.y[k]) * e - top;
        s = A.s[k] + (B.s[k] - A.s[k]) * e;
        a = A.a[k] + (B.a[k] - A.a[k]) * (B.a[k] ? e : e ** 4);
      }
      const n = t < 0.5 ? i : i + 1, P = t < 0.5 ? A : B;
      // Skip hidden characters, and those the real content has replaced.
      if (a < 0.02 || y < -60 || y > H + 60 || (!flying && settled[n] && now - settled[n] > 420)) continue;
      if (!flying && scenes[n]?.kind === "path") {
        if (!paused) {
          const sway = Math.sin(P.f[k] * 14 - now / 700) * 4;
          if (tall) x += sway * 0.6; else y += sway;
        }
        if (pulse >= 0 && pulse <= 1.05 && Math.abs(P.f[k] - pulse) < 0.045) hot[k] = 1;
      }
      const X = x + ox[k], Y = y + oy[k];
      if (stir) {
        const dx = X - mouse.x, dy = Y - mouse.y, d = Math.hypot(dx, dy);
        if (d < 96) push(k, dx, dy, d, (1 - d / 96) * Math.min(5, 0.5 + speed * 0.12) * step, 1.15 - d / 96);
      }
      for (const r of ripples) {
        const dx = X - r.x, dy = Y - r.y, d = Math.hypot(dx, dy);
        if (Math.abs(d - r.r) < 24) push(k, dx, dy, d, 1.5 * r.v * step, r.v);
      }
      if (moving) {
        vx[k] = (vx[k] - ox[k] * 0.07 * step) * drag;
        vy[k] = (vy[k] - oy[k] * 0.07 * step) * drag;
        ox[k] += vx[k] * step;
        oy[k] += vy[k] * step;
        if (Math.abs(ox[k]) + Math.abs(oy[k]) + Math.abs(vx[k]) + Math.abs(vy[k]) > 0.1) resting = false;
        else ox[k] = oy[k] = vx[k] = vy[k] = 0;
      }
      hot[k] = hot[k] > 0.02 ? hot[k] * 0.93 ** step : 0;
      const g = flying || hot[k] > 0.6 ? (seed[k] + beat + k) % RAIN.length : P.g[k];
      if (!flying && n === 0) {
        ctx.globalAlpha = 0.16;
        ctx.fillStyle = accent;
        ctx.fillRect(X, Y, cw, ch);
      }
      if (flying && k % 3 === 0) { // a short tail
        glyph((g + 7) % RAIN.length, X, Y - ch * s, s, a * 0.4);
        glyph((g + 19) % RAIN.length, X, Y - ch * 2 * s, s, a * 0.18);
      }
      glyph(g, X, Y, s, Math.min(1, a + hot[k] * 0.4), hot[k] > 0.35 || (flying && k % 9 === 0));
    }
    if (resting) moving = false;

    // Keep reading text clear: everything behind it drops to a whisper.
    ctx.globalAlpha = 0.86;
    ctx.fillStyle = bg;
    for (const r of quiet) {
      const y = r.y - top;
      if (y < H && y + r.h > 0) ctx.fillRect(r.x - 10, y - 6, r.w + 20, r.h + 12);
    }
    const near = Math.round(cur);
    if (Math.abs(cur - near) < 0.07) reveal(near);
  }

  function frame(now: number) {
    raf = requestAnimationFrame(frame);
    if (document.hidden) return;
    const dt = Math.min(200, now - last || 16), moved = scrollY - lastY, to = goal();
    const busy = Math.abs(to - cur) > 0.0005 || moved || moving || ripples.length || now - mouse.fresh < 900 ||
      now - born < INTRO + 100 || now - pulseAt < HOP * 4 + 500 || settled.some((t) => now - t < 500);
    // At rest only the rain moves, so there is no need to draw every frame.
    if (!busy && (paused || now - tick < 45)) return;
    last = now;
    lastY = scrollY;
    rush += (clamp(Math.abs(moved) / dt / 3) - rush) * 0.2;
    cur += (to - cur) * (1 - Math.exp(-dt / 110));
    if (Math.abs(to - cur) < 0.0005) cur = to;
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
  const still = () => { if (ready && calm()) drawStill(); };
  function layout(recolor = false) {
    if (dead) return;
    if (recolor || canvas.clientWidth !== W || canvas.clientHeight !== H) size();
    measure();
    still();
  }

  // Real content also appears if a visitor lingers before the characters settle.
  const waits = new Map<Element, number>();
  const seen = new IntersectionObserver((entries) => entries.forEach((e) => {
    window.clearTimeout(waits.get(e.target));
    if (e.isIntersecting) waits.set(e.target, window.setTimeout(() => reveal(scenes.findIndex((s) => s.real === e.target)), 1400));
  }), { threshold: 0.7 });
  const resized = new ResizeObserver(() => layout());
  const recolored = new MutationObserver(() => layout(true));

  root.dataset.live = "";
  void document.fonts.load(`800 40px ${mono}`).catch(() => {}).then(() => {
    if (dead) return;
    layout();
    ready = true;
    cur = goal();
    born = parts.intro && scrollY < 60 ? performance.now() : -1e9;
    scenes.forEach(({ real }) => real && seen.observe(real));
    resized.observe(document.body);
    recolored.observe(root, { attributes: true, attributeFilter: ["data-theme"] });
    addEventListener("resize", () => layout(), listen);
    addEventListener("scroll", still, listen);
    addEventListener("pointermove", (e) => { if (e.pointerType !== "touch") touch(e.clientX, e.clientY); }, listen);
    addEventListener("touchmove", (e) => touch(e.touches[0].clientX, e.touches[0].clientY), listen);
    addEventListener("pointerdown", (e) => {
      if (calm() || paused || document.querySelector("dialog[open]")) return;
      ripples.push({ x: e.clientX, y: e.clientY, t: performance.now(), r: 0, v: 1 });
      if (ripples.length > 4) ripples.shift();
    }, listen);
    if (calm()) still();
    else raf = requestAnimationFrame(frame);
  });

  return {
    pause(value: boolean) { paused = value; },
    pulse() { pulseAt = performance.now(); },
    /** Sets the screenshot that the characters form. */
    photo(img: HTMLImageElement, crop: [number, number, number, number]) {
      photo = { img, crop };
      const i = scenes.findIndex((s) => s.kind === "shot");
      if (ready && i > 0) packed[i] = pack(scenes[i].make());
    },
    destroy() {
      dead = true;
      cancelAnimationFrame(raf);
      off.abort();
      seen.disconnect();
      resized.disconnect();
      recolored.disconnect();
      waits.forEach((id) => window.clearTimeout(id));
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
