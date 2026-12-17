"use client";

import { useEffect, useRef } from "react";

/**
 * Animated pixel-art strips for the page's header and footer.
 * - "sky": night sky behind the nav (drifting stars, stepped aurora, shooting stars).
 * - "ground": a strip of the dream world under the footer (hills, lilies, crystals,
 *   fireflies and the black cat on patrol).
 * Drawn on a low-res canvas at a whole-number scale (crisp, never smoothed), only in
 * the locked palette (read from the theme tokens, so the lamp/light mode follows).
 * Pauses off-screen and shows a still frame with reduced motion.
 */

type Variant = "sky" | "ground";
const SCALES: Record<Variant, number> = { sky: 3, ground: 4 }; // 1 art pixel = N css px

interface Pal {
  bg: string;
  surface: string;
  border: string;
  text: string;
  muted: string;
  sage: string;
  amethyst: string;
  amber: string;
  dark: boolean;
}

function readPalette(): Pal {
  const cs = getComputedStyle(document.documentElement);
  const v = (n: string) => cs.getPropertyValue(n).trim();
  return {
    bg: v("--bg-obsidian"),
    surface: v("--surface-cauldron"),
    border: v("--border-subtle"),
    text: v("--text-parchment"),
    muted: v("--text-muted"),
    sage: v("--accent-sage"),
    amethyst: v("--accent-amethyst"),
    amber: v("--accent-amber"),
    dark: document.documentElement.getAttribute("data-theme") !== "light",
  };
}

/** Small deterministic RNG so the scene is the same on every visit. */
function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

type Ctx = CanvasRenderingContext2D;
const px = (c: Ctx, x: number, y: number, w = 1, h = 1) => c.fillRect(Math.round(x), Math.round(y), w, h);

/* ------------------------------ sky ------------------------------ */

function drawSky(c: Ctx, w: number, h: number, t: number, p: Pal) {
  c.fillStyle = p.bg;
  c.fillRect(0, 0, w, h);

  // Stepped aurora ribbons (solid alpha bands, no dithering)
  const ribbons = [
    { color: p.amethyst, amp: 2, y: h * 0.62, speed: 0.35, k: 0.045, a: 0.2 },
    { color: p.sage, amp: 1.5, y: h * 0.74, speed: -0.25, k: 0.06, a: 0.14 },
  ];
  for (const r of ribbons) {
    c.fillStyle = r.color;
    for (let x = 0; x < w; x += 2) {
      const y = r.y + Math.sin(x * r.k + t * r.speed) * r.amp + Math.sin(x * r.k * 0.37 - t * 0.2) * r.amp;
      const thick = 2 + Math.round((Math.sin(x * 0.05 + t * 0.5) + 1) * 1.5);
      c.globalAlpha = r.a;
      px(c, x, y, 2, thick);
      c.globalAlpha = r.a * 0.5;
      px(c, x, y + thick, 2, 1);
    }
  }
  c.globalAlpha = 1;

  // Two layers of stars drifting left at different speeds, some twinkling
  const rand = rng(11);
  for (let layer = 0; layer < (p.dark ? 2 : 0); layer++) {
    const count = Math.ceil(w / (layer ? 16 : 22));
    const speed = layer ? 2.2 : 0.9;
    for (let i = 0; i < count; i++) {
      const sx = rand() * (w + 20), sy = rand() * (h - 2), ph = rand() * 6.28, big = rand() > 0.88;
      const x = (((sx - t * speed) % (w + 20)) + w + 20) % (w + 20) - 10;
      const tw = Math.sin(t * (1.5 + layer) + ph);
      if (tw < -0.6) continue; // blink off
      c.fillStyle = big ? p.amber : layer ? p.text : p.muted;
      c.globalAlpha = layer ? 0.9 : 0.6;
      px(c, x, sy);
      if (big && tw > 0.4) {
        c.globalAlpha = 0.45;
        px(c, x - 1, sy);
        px(c, x + 1, sy);
        px(c, x, sy - 1);
        px(c, x, sy + 1);
      }
    }
  }
  c.globalAlpha = 1;

  // Crescent moon at night, a small pixel sun with turning rays by day
  const mx = Math.round(w * 0.6), my = 3;
  if (p.dark) {
    c.fillStyle = p.text;
    for (let yy = -3; yy <= 3; yy++) for (let xx = -3; xx <= 3; xx++) {
      if (xx * xx + yy * yy > 10) continue;
      if ((xx - 1.6) ** 2 + (yy + 0.8) ** 2 < 7) continue;
      px(c, mx + xx, my + 3 + yy);
    }
  } else {
    const cy = my + 3;
    c.fillStyle = p.amber;
    for (let yy = -2; yy <= 2; yy++) for (let xx = -2; xx <= 2; xx++) if (xx * xx + yy * yy <= 5) px(c, mx + xx, cy + yy);
    const spin = Math.floor(t * 1.5) % 2; // rays alternate straight / diagonal
    const rays = spin ? [[0, -4], [0, 4], [-4, 0], [4, 0]] : [[-3, -3], [3, -3], [-3, 3], [3, 3]];
    rays.forEach(([dx, dy]) => px(c, mx + dx, cy + dy));
  }

  // A shooting star every ~5 s
  const cycle = 5.2, k = (t % cycle) / 1.1;
  if (p.dark && k < 1) {
    const r2 = rng(Math.floor(t / cycle) + 3);
    const x0 = r2() * w * 0.8 + w * 0.1, y0 = 1 + r2() * 4;
    const hx = x0 + k * 40, hy = y0 + k * 12;
    for (let i = 0; i < 10; i++) {
      c.globalAlpha = (1 - i / 10) * (1 - k * 0.6);
      c.fillStyle = i < 2 ? p.text : p.amber;
      px(c, hx - i * 1.6, hy - i * 0.5);
    }
    c.globalAlpha = 1;
  }

  // Crenellated bottom edge (pixel "torn page")
  c.fillStyle = p.border;
  for (let x = 0; x < w; x += 4) px(c, x, h - 1, 2, 1);
}

/* ----------------------------- ground ----------------------------- */

const CAT_FRAMES = [
  [
    "......k.k.",
    "k.....kkkk",
    ".k....kakk",
    ".kkkkkkkkk",
    "..kkkkkkk.",
    "..k.k.k.k.",
  ],
  [
    "......k.k.",
    ".k....kkkk",
    "k.....kakk",
    ".kkkkkkkkk",
    "..kkkkkkk.",
    ".k.k...k.k",
  ],
];

function drawGround(c: Ctx, w: number, h: number, t: number, p: Pal) {
  c.fillStyle = p.bg;
  c.fillRect(0, 0, w, h);
  // faint stars in the footer sky
  const sr = rng(5);
  for (let i = 0; i < w / 10; i++) {
    const x = sr() * w, y = sr() * h * 0.5, ph = sr() * 6.28;
    if (Math.sin(t * 1.3 + ph) < -0.5) continue;
    c.fillStyle = sr() > 0.85 ? p.amber : p.muted;
    c.globalAlpha = 0.6;
    px(c, x, y);
  }
  c.globalAlpha = 1;

  // big moon (a warm sun in light mode) with stepped halo rings, slowly breathing
  {
    const mx = Math.round(w * 0.78), my = Math.round(h * 0.32), r = 6;
    const breathe = Math.sin(t * 0.8) > 0 ? 1 : 0;
    const halo = p.dark ? p.amethyst : p.amber;
    for (const [rr, a] of [[r + 7 + breathe, 0.06], [r + 4, 0.1], [r + 2, 0.16]] as const) {
      c.fillStyle = halo;
      c.globalAlpha = a;
      for (let y = -rr; y <= rr; y++) {
        const half = Math.floor(Math.sqrt(rr * rr - y * y));
        c.fillRect(mx - half, my + y, half * 2 + 1, 1);
      }
    }
    c.globalAlpha = 1;
    c.fillStyle = p.dark ? p.text : p.amber;
    for (let y = -r; y <= r; y++) {
      const half = Math.floor(Math.sqrt(r * r - y * y));
      c.fillRect(mx - half, my + y, half * 2 + 1, 1);
    }
    // craters
    c.fillStyle = p.muted;
    c.globalAlpha = 0.5;
    px(c, mx - 2, my - 1, 2, 2);
    px(c, mx + 2, my + 2);
    px(c, mx + 1, my - 3);
    c.globalAlpha = 1;
  }

  // far hills (lighter, amethyst rim) and near hills (darker, sage rim)
  const ridge = (base: number, amp: number, k: number, ph: number, fill: string, rim: string, rimA: number) => {
    for (let x = 0; x < w; x++) {
      const y = Math.round(base - amp * (0.6 * Math.sin(x * k + ph) + 0.4 * Math.sin(x * k * 2.3 + ph * 1.7)));
      c.fillStyle = fill;
      c.fillRect(x, y, 1, h - y);
      c.fillStyle = rim;
      c.globalAlpha = rimA;
      c.fillRect(x, y, 1, 1);
      c.globalAlpha = 1;
    }
  };
  ridge(h - 14, 6, 0.03, 0.4, p.dark ? p.border : p.surface, p.amethyst, 0.8);
  ridge(h - 8, 3, 0.055, 2.1, p.dark ? p.surface : p.border, p.sage, 0.6);
  const groundY = h - 5;
  c.fillStyle = p.bg;
  c.fillRect(0, groundY, w, h - groundY);
  c.fillStyle = p.sage;
  c.globalAlpha = 0.6;
  c.fillRect(0, groundY, w, 1);
  c.globalAlpha = 1;

  const rand = rng(29);

  // amethyst crystal clusters that glint now and then
  const crystals = Math.max(2, Math.floor(w / 90));
  for (let i = 0; i < crystals; i++) {
    const cx = Math.round((i + 0.3 + rand() * 0.4) * (w / crystals));
    c.fillStyle = p.amethyst;
    for (const [dx, hh] of [[0, 6], [2, 4], [-2, 3]] as const) {
      for (let y = 0; y < hh; y++) px(c, cx + dx, groundY - y, y === hh - 1 ? 1 : 2, 1);
    }
    const g = (t * 0.7 + i * 1.3) % 4;
    if (g < 0.25) {
      c.fillStyle = p.text;
      px(c, cx, groundY - 6);
      c.globalAlpha = 0.6;
      px(c, cx - 1, groundY - 6);
      px(c, cx + 1, groundY - 6);
      px(c, cx, groundY - 7);
      c.globalAlpha = 1;
    }
  }

  // grass tufts and lilies swaying
  for (let x = 2; x < w; x += 3 + Math.floor(rand() * 4)) {
    const sway = Math.round(Math.sin(t * 1.6 + x * 0.15));
    c.fillStyle = p.sage;
    px(c, x, groundY - 1);
    px(c, x + sway, groundY - 2);
    if (rand() > 0.84) {
      // lily: stem, leaf, six-pixel bloom
      const stem = 4 + Math.floor(rand() * 3);
      for (let y = 1; y <= stem; y++) px(c, x + (y > stem / 2 ? sway : 0), groundY - y);
      px(c, x - 1, groundY - 2);
      const bx = x + sway, by = groundY - stem - 1;
      c.fillStyle = p.dark ? p.text : p.amethyst;
      px(c, bx - 1, by);
      px(c, bx + 1, by);
      px(c, bx, by - 1);
      px(c, bx - 1, by - 2);
      px(c, bx + 1, by - 2);
      c.fillStyle = p.amber;
      px(c, bx, by);
    }
  }

  // fireflies
  const flies = Math.floor(w / 25);
  for (let i = 0; i < flies; i++) {
    const bx = rand() * w, by = 4 + rand() * (h - 14), ph = rand() * 6.28;
    const x = bx + Math.sin(t * 0.6 + ph) * 8, y = by + Math.sin(t * 0.9 + ph * 2) * 3;
    const on = Math.sin(t * 2.2 + ph * 3);
    if (on < 0) continue;
    c.fillStyle = p.amber;
    c.globalAlpha = 0.5 + on * 0.5;
    px(c, x, y);
    if (on > 0.7) {
      c.globalAlpha = 0.3;
      px(c, x - 1, y);
      px(c, x + 1, y);
      px(c, x, y - 1);
      px(c, x, y + 1);
    }
  }
  c.globalAlpha = 1;

  // the black cat on patrol, turning at the edges
  const span = w - 20, speed = 9;
  const d = (t * speed) % (span * 2);
  const right = d < span;
  const cx = Math.round(right ? 5 + d : 5 + span * 2 - d);
  const frame = CAT_FRAMES[Math.floor(t * 6) % 2];
  // amethyst rim light so the black cat reads against the dark hills
  c.fillStyle = p.amethyst;
  c.globalAlpha = 0.7;
  frame.forEach((row, y) => {
    [...row].forEach((ch, x) => {
      if (ch === ".") return;
      const xx = right ? x : row.length - 1 - x;
      px(c, cx + xx, groundY - frame.length + y - 1);
    });
  });
  c.globalAlpha = 1;
  frame.forEach((row, y) => {
    [...row].forEach((ch, x) => {
      if (ch === ".") return;
      c.fillStyle = ch === "a" ? p.amethyst : p.dark ? "#0e1113" : p.text;
      const xx = right ? x : row.length - 1 - x;
      px(c, cx + xx, groundY - frame.length + y);
    });
  });
}

export default function PixelBand({ variant, className = "" }: { variant: Variant; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const boxRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const canvas = ref.current, box = boxRef.current;
    if (!canvas || !box) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    let pal = readPalette();
    let raf = 0, visible = false, last = 0;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    const t0 = performance.now();

    const fit = () => {
      const SCALE = SCALES[variant];
      // Whole-number scale: the canvas is a multiple of SCALE css px, cropped by its box.
      const r = box.getBoundingClientRect();
      const w = Math.max(1, Math.ceil(r.width / SCALE)), h = Math.max(1, Math.ceil(r.height / SCALE));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
        canvas.style.width = `${w * SCALE}px`;
        canvas.style.height = `${h * SCALE}px`;
        ctx.imageSmoothingEnabled = false;
      }
    };
    const render = (now: number) => {
      const t = reduced.matches ? 0 : (now - t0) / 1000;
      (variant === "sky" ? drawSky : drawGround)(ctx, canvas.width, canvas.height, t, pal);
    };
    const loop = (now: number) => {
      raf = 0;
      if (!visible || document.hidden || reduced.matches) return;
      if (now - last > 1000 / 24) {
        // 24 fps: steady, game-like stepping
        last = now;
        render(now);
      }
      raf = requestAnimationFrame(loop);
    };
    const kick = () => {
      fit();
      render(performance.now());
      if (!raf && visible && !reduced.matches) raf = requestAnimationFrame(loop);
    };

    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (visible) kick();
    });
    io.observe(box);
    const ro = new ResizeObserver(kick);
    ro.observe(box);
    const mo = new MutationObserver(() => {
      pal = readPalette();
      kick();
    });
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme", "data-exploring"] });
    document.addEventListener("visibilitychange", kick);
    reduced.addEventListener("change", kick);
    kick();
    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      ro.disconnect();
      mo.disconnect();
      document.removeEventListener("visibilitychange", kick);
      reduced.removeEventListener("change", kick);
    };
  }, [variant]);

  return (
    <div ref={boxRef} aria-hidden="true" className={`pointer-events-none overflow-hidden ${className}`}>
      <canvas ref={ref} className="pixelated block" />
    </div>
  );
}
