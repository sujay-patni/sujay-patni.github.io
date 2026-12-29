// Each app as a solid object, described by distance functions and drawn with characters.
// Two objects can be blended, so one app's object turns into the next one's.
import { calm, face } from "./letters";

/** Distance to the surface, and what a point on it is made of: 0 for accent, 1 for the text color, and how bright. */
interface Form {
  /** Resting angles, in radians. */
  pitch: number;
  yaw: number;
  /** Sets the moving parts. `t` runs only while the object is awake, and `e` is how awake it is, from 0 to 1. */
  pose(t: number, e: number): void;
  sdf(x: number, y: number, z: number): number;
  paint(x: number, y: number, z: number): [number, number];
}

const { abs, cos, exp, hypot, max, min, PI, sin, sqrt } = Math;
const clamp = (v: number, a = 0, b = 1) => min(b, max(a, v));
const smooth = (v: number) => v * v * (3 - 2 * v);
/** A box with rounded edges. */
const box = (x: number, y: number, z: number, w: number, h: number, d: number, r = 0.02) => {
  const a = abs(x) - w + r, b = abs(y) - h + r, c = abs(z) - d + r;
  return hypot(max(a, 0), max(b, 0), max(c, 0)) + min(max(a, b, c), 0) - r;
};

/** A planet, its ring, and a moon that travels along the ring. */
function orbit(): Form {
  const ct = cos(0.42), st = sin(0.42);
  let mx = 0, mz = 0;
  const parts = (x: number, y: number, z: number) => {
    const u = x * ct + y * st, v = -x * st + y * ct;
    return [hypot(x, y, z) - 0.56, hypot(hypot(u, z) - 1.0, v) - 0.042, hypot(u - mx, v, z - mz) - 0.135];
  };
  return {
    pitch: 0.34, yaw: 0,
    pose(t) { mx = cos(t * 1.7 + 0.5); mz = sin(t * 1.7 + 0.5); },
    sdf(x, y, z) { const [a, b, c] = parts(x, y, z); return min(a, b, c); },
    paint(x, y, z) { const [a, b, c] = parts(x, y, z); return a < b && a < c ? [1, 1] : [0, c < b ? 1.5 : 1.15]; },
  };
}

/** A bell that swings, with rings of sound on both sides while it does. */
function doorbell(): Form {
  let cs = 1, sn = 0, clap = 0, sound = 0, wave = 0;
  const TOP = 0.78;
  const parts = (x0: number, y0: number, z: number) => {
    const X = x0, Y = y0 - TOP, x = X * cs + Y * sn, y = -X * sn + Y * cs + TOP, r = hypot(x, z);
    const s = clamp((0.2 - y) / 0.66);
    const wide = y > 0.2 ? 0.42 * sqrt(max(0, 1 - ((y - 0.2) / 0.42) ** 2)) : 0.42 + 0.3 * s ** 2.4;
    const body = max((r - wide) * 0.62, y - 0.62, -0.46 - y);
    const lip = hypot(r - 0.71, (y + 0.45) * 0.9) - 0.075;
    const knob = hypot(hypot(x, y - 0.7) - 0.1, z) - 0.042;
    const tongue = hypot(x - clap, y + 0.62, z) - 0.15;
    return [min(body, lip, knob), tongue];
  };
  return {
    pitch: 0.2, yaw: 0.25,
    pose(t, e) {
      const a = sin(t * 7) * 0.34 * e;
      cs = cos(a); sn = sin(a);
      clap = -sin(t * 7 - 0.9) * 0.2 * e;
      sound = e; wave = (t * 0.9) % 1;
    },
    sdf(x, y, z) {
      const [a, b] = parts(x, y, z);
      let d = min(a, b);
      // Arcs that leave the bell to the left and right.
      if (sound > 0.12) for (let i = 0; i < 2; i++) {
        const far = 0.86 + ((wave + i / 2) % 1) * 0.34, thin = 0.036 * min(1, sound * 1.6) * (1.2 - (far - 0.86) * 2);
        const arc = hypot(hypot(x, y) - far, z) - thin;
        d = min(d, max(arc, abs(y) - abs(x) * 0.62));
      }
      return d;
    },
    paint(x, y, z) { const [a, b] = parts(x, y, z); return b < a ? [1, 1.1] : a > 0.05 ? [0, 1.5] : [0, y < -0.36 ? 1.2 : 1]; },
  };
}

/** An open book with lines of text, and one page on its way over. */
function quill(): Form {
  let cs = 1, sn = 0;
  const rise = (x: number) => 0.05 + 0.2 * sin(PI * min(1, (abs(x) / 1.02) ** 0.62));
  const parts = (x: number, y: number, z: number) => {
    const pages = max(abs(x) - 0.98, abs(z) - 0.68, (y - rise(x)) * 0.8, -y) * 0.75;
    const cover = box(x, y + 0.045, z, 1.05, 0.045, 0.75, 0.03);
    // The turning page bends as it moves.
    const Y = y - 0.08, along = x * cs + Y * sn, up = -x * sn + Y * cs - 0.16 * sin(clamp(along / 0.9) * PI) * (cs > 0 ? 1 : -1) * abs(sn);
    const leaf = max(abs(up) - 0.018, abs(along - 0.46) - 0.46, abs(z) - 0.66) * 0.7;
    return [pages, cover, leaf];
  };
  return {
    pitch: 0.74, yaw: 0.3,
    pose(t) {
      const p = smooth(clamp(((t * 0.55 + 0.32) % 1) * 1.15)), a = 0.16 + p * (PI - 0.32);
      cs = cos(a); sn = sin(a);
    },
    sdf(x, y, z) { const [a, b, c] = parts(x, y, z); return min(a, b, c); },
    paint(x, y, z) {
      const [a, b, c] = parts(x, y, z);
      if (b < a && b < c) return [0, 1];
      if (c < a) return [0, 1.35];
      return [1, abs(x) < 0.05 ? 0.25 : 1.08];
    },
  };
}

/** A sun coming up over water. */
function rise(): Form {
  let up = 0, t0 = 0, lively = 0;
  const parts = (x: number, y: number, z: number) => {
    const sun = max(hypot(x, y - up, z) - 0.5, 0.0 - y);
    const sea = box(x, y + 0.075, z, 1.12, 0.034, 0.16, 0.03);
    let rays = 9, water = 9;
    // Seven rays, found by turning the point into the nearest one's direction.
    const angle = Math.atan2(y - up, x), slot = PI / 6, n = clamp(Math.round(angle / slot), 0, 6);
    if (y > 0) {
      const a = n * slot, c = cos(a), s = sin(a), along = x * c + (y - up) * s, off = -x * s + (y - up) * c;
      const reach = 0.13 + 0.05 * sin(t0 * 4 - abs(n - 3) * 1.1) * lively;
      rays = max(hypot(along - clamp(along, 0.7, 0.7 + reach * 1.5), off, z) - 0.05, 0.04 - y);
    }
    for (let i = 0; i < 3; i++) {
      const shift = sin(t0 * 2.2 + i * 1.9) * 0.12 * lively;
      water = min(water, box(x - shift, y + 0.27 + i * 0.17, z, 0.72 - i * 0.2, 0.034, 0.1, 0.03));
    }
    return [sun, min(sea, water), rays];
  };
  return {
    pitch: 0.06, yaw: 0.3,
    pose(t, e) { t0 = t; lively = e; up = 0.02 + 0.1 * e + 0.02 * sin(t * 1.6) * e; },
    sdf(x, y, z) { const [a, b, c] = parts(x, y, z); return min(a, b, c) * 0.9; },
    paint(x, y, z) { const [a, b, c] = parts(x, y, z); return a < b && a < c ? [1, 1.1] : [0, c < b ? 1.4 : 1.15 + y * 0.6]; },
  };
}

/** A safe's round door with a wheel that turns. */
function vault(): Form {
  let c1 = 1, s1 = 0;
  const parts = (x: number, y: number, z: number) => {
    const r = hypot(x, y);
    const door = max(r - 0.94, abs(z + 0.06) - 0.13), rim = hypot(r - 0.93, z - 0.02) - 0.095;
    let bolts = 9;
    const slot = PI / 4, a = Math.round(Math.atan2(y, x) / slot - 0.5) * slot + slot / 2;
    bolts = hypot(x - cos(a) * 0.77, y - sin(a) * 0.77, z - 0.08) - 0.05;
    const u = x * c1 + y * s1, v = -x * s1 + y * c1, w = z - 0.3;
    const third = (2 * PI) / 3, b = Math.round(Math.atan2(v, u) / third) * third, along = u * cos(b) + v * sin(b), off = -u * sin(b) + v * cos(b);
    const spoke = hypot(along - clamp(along, 0, 0.6), off, w) - 0.06, knob = hypot(along - 0.6, off, w) - 0.115;
    const wheel = min(hypot(r - 0.4, w) - 0.058, spoke, knob, max(r - 0.15, abs(z - 0.22) - 0.16));
    const hinge = min(box(x + 1.06, y - 0.36, z, 0.1, 0.13, 0.12), box(x + 1.06, y + 0.36, z, 0.1, 0.13, 0.12));
    return [min(door, rim, hinge), min(wheel, bolts)];
  };
  return {
    pitch: 0.16, yaw: -0.34,
    pose(t) { const a = 0.5 + t * 1.5; c1 = cos(a); s1 = sin(a); },
    sdf(x, y, z) { const [a, b] = parts(x, y, z); return min(a, b) * 0.95; },
    paint(x, y, z) { const [a, b] = parts(x, y, z); return b < a ? [1, 1.15] : [0, hypot(x, y) < 0.84 ? 0.3 : 1.15]; },
  };
}

/** For an app that has no object of its own yet. */
function ring(): Form {
  return {
    pitch: 0.9, yaw: 0.3,
    pose() {},
    sdf: (x, y, z) => hypot(hypot(x, z) - 0.68, y) - 0.27,
    paint: () => [0, 1],
  };
}

const FORMS: Record<string, () => Form> = { orbit, doorbell, quill, "routine-manager": rise, vault };

/** Draws the chosen app's object on a canvas. It wakes when pointed at, follows the pointer, then settles. */
export function createForm(canvas: HTMLCanvasElement, root: HTMLElement) {
  const ctx = canvas.getContext("2d")!, mono = face(root), still = calm();
  const made = new Map<string, Form>();
  const get = (slug: string) => {
    if (!made.has(slug)) made.set(slug, (FORMS[slug] ?? ring)());
    return made.get(slug)!;
  };
  let W = 0, H = 0, cw = 7, ch = 10, cols = 0, rows = 0, unit = 1, accent = "", bright = "";
  let hot = new Float32Array(0), glyph = new Uint8Array(0);
  let now: Form | null = null, before: Form | null = null, words = ".", turnedAt = -1e9;
  let t = 0, awake = 0, until = 0, yaw = 0, pitch = 0, aimYaw = 0, aimPitch = 0, spin = 0;
  let raf = 0, last = 0, seen = true, paused = false, dead = false, over = false, sway = 0;
  const MORPH = 620;

  function size() {
    W = canvas.clientWidth; H = canvas.clientHeight;
    if (!W || !H) return;
    const css = getComputedStyle(root), dpr = min(2, devicePixelRatio || 1);
    accent = css.getPropertyValue("--accent");
    bright = css.getPropertyValue("--text");
    cw = W < 340 ? 5 : 7;
    ch = Math.round(cw * 1.45);
    cols = Math.floor(W / cw); rows = Math.floor(H / ch);
    unit = min(W, H) / 2 / 1.24;
    canvas.width = W * dpr; canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.font = `700 ${cw * 1.22}px ${mono}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    hot = new Float32Array(cols * rows);
    glyph = Uint8Array.from({ length: cols * rows }, () => Math.random() * 255);
  }

  function draw(at: number) {
    if (!now || !W) return;
    const f = now, g = before, mix = g ? smooth(clamp((at - turnedAt) / MORPH)) : 1;
    if (g && mix >= 1) before = null;
    const pose = (k: "pitch" | "yaw") => (g ? g[k] + (f[k] - g[k]) * mix : f[k]);
    // A blend turns once as it changes, which hides the moment when it is neither.
    const Y = pose("yaw") + yaw + sin(sway) * 0.14 + (1 - mix) * spin, P = pose("pitch") + pitch;
    f.pose(t, awake);
    if (g && mix < 1) g.pose(t, awake);
    const sdf = g && mix < 1 ? (x: number, y: number, z: number) => g.sdf(x, y, z) * (1 - mix) + f.sdf(x, y, z) * mix : f.sdf;
    const paint = g && mix < 0.5 ? g.paint : f.paint;
    const cy = cos(Y), sy = sin(Y), cp = cos(P), sp = sin(P);
    // From the viewer's space to the object's.
    const back = (x: number, y: number, z: number): [number, number, number] => {
      const y1 = y * cp + z * sp, z1 = -y * sp + z * cp;
      return [x * cy - z1 * sy, y1, x * sy + z1 * cy];
    };
    const [dx, dy, dz] = back(0, 0, -1), [lx, ly, lz] = back(-0.52, 0.62, 0.59);
    ctx.clearRect(0, 0, W, H);
    const midX = (cols * cw) / 2, midY = (rows * ch) / 2;
    for (let row = 0, i = 0; row < rows; row++) {
      for (let col = 0; col < cols; col++, i++) {
        const vx = (col * cw + cw / 2 - midX) / unit, vy = (midY - row * ch - ch / 2) / unit;
        const flash = hot[i];
        if (flash) hot[i] = flash < 0.03 ? 0 : flash * 0.9;
        if (vx * vx + vy * vy > 1.72) continue;
        const [ox, oy, oz] = back(vx, vy, 1.4);
        let far = 0, hit = false;
        for (let n = 0; n < 34 && far < 2.9; n++) {
          const d = sdf(ox + dx * far, oy + dy * far, oz + dz * far);
          if (d < 0.009) { hit = true; break; }
          far += d;
        }
        if (!hit) continue;
        const x = ox + dx * far, y = oy + dy * far, z = oz + dz * far, h = 0.012;
        const a = sdf(x + h, y - h, z - h), b = sdf(x - h, y - h, z + h), c = sdf(x - h, y + h, z - h), d = sdf(x + h, y + h, z + h);
        let nx = a - b - c + d, ny = -a - b + c + d, nz = -a + b - c + d;
        const len = hypot(nx, ny, nz) || 1;
        nx /= len; ny /= len; nz /= len;
        const face = clamp(-(nx * dx + ny * dy + nz * dz)), lit = max(0, nx * lx + ny * ly + nz * lz);
        const [tone, gain] = paint(x, y, z);
        const v = clamp((0.13 + 0.8 * lit + 0.22 * (1 - face) ** 3) * gain), px = col * cw, py = row * ch;
        ctx.fillStyle = tone || flash > 0.35 ? bright : accent;
        ctx.globalAlpha = 0.02 + v * 0.2;
        ctx.fillRect(px, py, cw, ch);
        ctx.globalAlpha = clamp(0.1 + v * 0.9 + flash * 0.4);
        const said = flash > 0.35 ? words[(glyph[i] + ((at / 70) | 0)) % words.length] : words[(i + row * 7) % words.length];
        ctx.fillText(said, px + cw / 2, py + ch * 0.54);
      }
    }
  }

  function frame(at: number) {
    raf = 0;
    if (dead || !seen || paused || document.hidden) return;
    raf = requestAnimationFrame(frame);
    const active = over || at < until || before || at - turnedAt < MORPH;
    // The slow turn at rest needs fewer frames than a reaction.
    if (at - last < (active || awake > 0.05 ? 24 : 60)) return;
    const dt = min(80, at - last) / 1000;
    last = at;
    awake += ((over || at < until ? 1 : 0) - awake) * (1 - exp(-dt * (over || at < until ? 7 : 1.6)));
    if (awake < 0.004) awake = 0;
    t += dt * awake;
    sway += dt * 0.55;
    const ease = 1 - exp(-dt * 6);
    yaw += (aimYaw - yaw) * ease;
    pitch += (aimPitch - pitch) * ease;
    draw(at);
  }
  const go = () => { if (!raf && !still) raf = requestAnimationFrame(frame); };

  const layout = () => { size(); if (now) draw(performance.now()); };
  const off = new AbortController(), listen = { passive: true, signal: off.signal } as const;
  const resizing = new ResizeObserver(layout), recolor = new MutationObserver(layout);
  const watching = new IntersectionObserver(([entry]) => { seen = entry.isIntersecting; if (seen) go(); });
  document.addEventListener("visibilitychange", go, listen);
  addEventListener("pointermove", (e) => {
    if (still || !W || e.pointerType === "touch") return;
    const r = canvas.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
    const inside = x >= 0 && y >= 0 && x <= W && y <= H;
    over = inside;
    // It looks towards the pointer from anywhere, and turns further when touched.
    aimYaw = clamp((x - W / 2) / innerWidth, -1, 1) * (inside ? 2.6 : 0.5);
    aimPitch = clamp((y - H / 2) / innerHeight, -1, 1) * (inside ? 1.1 : 0.25);
    if (inside) light(x, y);
  }, listen);
  function light(x: number, y: number) {
    for (let row = max(0, ((y - 40) / ch) | 0); row < min(rows, (y + 40) / ch); row++)
      for (let col = max(0, ((x - 40) / cw) | 0); col < min(cols, (x + 40) / cw); col++) {
        const near = 1 - hypot(col * cw - x, row * ch - y) / 40, i = row * cols + col;
        if (near > hot[i] && Math.random() < 0.5) hot[i] = near;
      }
  }
  void document.fonts.load(`700 12px ${mono}`).catch(() => {}).then(() => {
    if (dead) return;
    layout();
    resizing.observe(canvas);
    watching.observe(canvas);
    recolor.observe(root, { attributes: true, attributeFilter: ["data-theme"] });
    go();
  });

  return {
    /** Changes the object. `made` is the text it is drawn with. */
    show(slug: string, text: string, direction = 1) {
      const next = get(slug), at = performance.now();
      words = text || ".";
      if (next === now) return;
      if (now && !still) { before = now; turnedAt = at; spin = 1.5 * direction; }
      now = next;
      // It performs once when it appears, then settles.
      until = at + 2600;
      if (still) draw(at); else go();
    },
    /** Turns the object with a finger, from -1 to 1. */
    turn(amount: number) { aimYaw = amount * 1.4; until = performance.now() + 900; go(); },
    pause(value: boolean) { paused = value; if (!value) go(); },
    destroy() {
      dead = true;
      cancelAnimationFrame(raf);
      off.abort();
      resizing.disconnect();
      recolor.disconnect();
      watching.disconnect();
    },
  };
}
export type FormView = ReturnType<typeof createForm>;
