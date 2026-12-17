/**
 * Procedural placeholder art for the diorama: a single framed study room seen
 * from a 3/4 top-down angle.
 *
 * Resolution: the canvas is 640x360 real pixels. Layout (furniture, hotspots,
 * collisions) is expressed in 320x180 "units"; each unit is RES x RES real
 * pixels, and drawing snaps to half units, so fine detail uses 1 real pixel.
 *
 * Each layer has a static painter (drawn once into an offscreen canvas, or
 * replaced by a PNG from /public/assets/diorama/) and the animated details are
 * drawn every frame on top. Every color comes from PALETTE.
 */
import { PALETTE as C } from "@/lib/palette";
import type { DecorArtId, DioramaLayerId, PixelRect } from "@/data/portfolio";

/** Layout size in units. */
export const W = 320;
export const H = 180;
/** Real pixels per unit: the canvas is W*RES x H*RES (640x360). */
export const RES = 2;
/** One real pixel, in units. */
export const P = 1 / RES;

const snap = (v: number) => Math.round(v * RES) / RES;

/** Room interior bounds. */
const ROOM = { x0: 22, y0: 8, x1: 298, y1: 172 };
/** Where the back wall meets the floor. */
const WALL_Y = 44;
/** The room plus its frame: what the camera fits on screen. */
export const ROOM_VIEW = { x: ROOM.x0 - 4, y: ROOM.y0 - 3, w: ROOM.x1 - ROOM.x0 + 8, h: ROOM.y1 - ROOM.y0 + 6 };
/** Wall art positions (layout units). */
const POSTER = { x: 27.5, y: 14.5 }; // gallery wall: poster and crest share a centre line
const SHELF = { x: 26.5, y: 44, w: 24, d: 3, h: 8 }; // low cube shelf under the frames (top y, depth, front height)
const CREST = { x: 54.5, y: 15 };
const WIN = { x: 78, y: 12, w: 34, h: 26 };

type Ctx = CanvasRenderingContext2D;

/* ---------------------------- primitives ---------------------------- */

export function rect(ctx: Ctx, x: number, y: number, w: number, h: number, color: string, alpha = 1) {
  ctx.globalAlpha = alpha;
  ctx.fillStyle = color;
  const x0 = snap(x), y0 = snap(y);
  ctx.fillRect(x0, y0, snap(x + w) - x0, snap(y + h) - y0);
  ctx.globalAlpha = 1;
}

export function px(ctx: Ctx, x: number, y: number, color: string, alpha = 1) {
  rect(ctx, x, y, 1, 1, color, alpha);
}

/** One real pixel (half a unit): the finest detail available. */
export function dot(ctx: Ctx, x: number, y: number, color: string, alpha = 1) {
  rect(ctx, x, y, P, P, color, alpha);
}

/**
 * Stepped (posterised) shading over an area at real-pixel resolution.
 * `level` 0..1 is quantised into four solid bands, so light and shadow read as
 * crisp pixel-art bands instead of a noisy checkerboard.
 */
const BANDS = 4;
export function dither(
  ctx: Ctx,
  x: number,
  y: number,
  w: number,
  h: number,
  color: string,
  level: number | ((ux: number, uy: number) => number),
  alpha = 1,
) {
  ctx.fillStyle = color;
  const rx0 = Math.round(x * RES), ry0 = Math.round(y * RES);
  const rw = Math.round(w * RES), rh = Math.round(h * RES);
  const band = (l: number) => (l <= 0 ? 0 : Math.min(BANDS, Math.ceil(l * BANDS - 0.25)));
  for (let j = 0; j < rh; j++) {
    const gy = ry0 + j;
    let runStart = 0, runBand = -1;
    for (let i = 0; i <= rw; i++) {
      const gx = rx0 + i;
      const b = i === rw ? -1 : band(typeof level === "number" ? level : level(gx / RES, gy / RES));
      if (b !== runBand) {
        if (runBand > 0) {
          ctx.globalAlpha = alpha * (runBand / BANDS) * 0.6;
          ctx.fillRect((rx0 + runStart) / RES, gy / RES, (i - runStart) / RES, P);
        }
        runStart = i;
        runBand = b;
      }
    }
  }
  ctx.globalAlpha = 1;
}

/** Filled box with a crisp 1px dark outline. */
function box(ctx: Ctx, x: number, y: number, w: number, h: number, fill: string, alpha = 1) {
  rect(ctx, x, y, w, h, C.obsidian);
  rect(ctx, x + 1, y + 1, w - 2, h - 2, fill, alpha);
}

/** Hard-edged filled ellipse at real-pixel precision (no anti-aliasing). */
function ellipse(ctx: Ctx, cx: number, cy: number, rx: number, ry: number, color: string, alpha = 1) {
  const ccx = cx + 0.5, ccy = cy + 0.5;
  const RX = rx + 0.5, RY = ry + 0.5;
  for (let y = cy - ry; y < cy + ry + 1; y += P) {
    const t = (y + P / 2 - ccy) / RY;
    if (Math.abs(t) > 1) continue;
    const half = RX * Math.sqrt(1 - t * t);
    const l = snap(ccx - half), r = snap(ccx + half);
    if (r > l) rect(ctx, l, y, r - l, P, color, alpha);
  }
}

/** Ellipse with a 1px dark outline. */
function outlinedEllipse(ctx: Ctx, cx: number, cy: number, rx: number, ry: number, fill: string) {
  ellipse(ctx, cx, cy, rx + 1, ry + 1, C.obsidian);
  ellipse(ctx, cx, cy, rx, ry, fill);
}

/** Deterministic pseudo-random so the static scene is the same every load. */
function seeded(seed: number) {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

/* --------------------------- static layers -------------------------- */

function paintRoom(ctx: Ctx) {
  const { x0, y0, x1, y1 } = ROOM;
  rect(ctx, 0, 0, W, H, C.obsidian);

  // Frame
  rect(ctx, x0 - 3, y0 - 3, x1 - x0 + 6, y1 - y0 + 6, C.border);
  rect(ctx, x0 - 3, y0 - 3, x1 - x0 + 6, 1, C.muted, 0.35);
  rect(ctx, x0 - 1, y0 - 1, x1 - x0 + 2, y1 - y0 + 2, C.obsidian);

  // Wooden floor: long boards (about 20 cm wide) running into the room, staggered joints
  rect(ctx, x0, WALL_Y, x1 - x0, y1 - WALL_Y, C.border);
  rect(ctx, x0, WALL_Y, x1 - x0, y1 - WALL_Y, C.amber, 0.3); // warm honey wood
  const fr = seeded(21);
  for (let bx = x0, n = 0; bx < x1; bx += 6, n++) {
    rect(ctx, bx, WALL_Y, 6, y1 - WALL_Y, fr() > 0.5 ? C.amber : C.obsidian, 0.04 + fr() * 0.06); // board tone
    rect(ctx, bx, WALL_Y, P, y1 - WALL_Y, C.obsidian, 0.75); // seam
    for (let jy = WALL_Y + ((n * 37) % 41); jy < y1; jy += 41) rect(ctx, bx, jy, 6, P, C.obsidian, 0.7); // joint
    for (let k = 0; k < 4; k++) rect(ctx, bx + 1.5 + fr() * 3, WALL_Y + fr() * (y1 - WALL_Y), P, 3 + fr() * 6, C.obsidian, 0.25); // grain
  }

  // Back wall with panelling and trim
  rect(ctx, x0, y0, x1 - x0, WALL_Y - y0, C.surface);
  rect(ctx, x0, y0, x1 - x0, WALL_Y - y0, C.amethyst, 0.12);
  rect(ctx, x0, y0, x1 - x0, 2, C.obsidian);
  // Wallpaper: small diamond motif above the dado rail
  for (let y = y0 + 4; y < y0 + 20; y += 6) {
    for (let x = x0 + 4 + ((y / 6) % 2) * 4; x < x1 - 4; x += 8) {
      dot(ctx, x, y, C.amethyst, 0.45);
      dot(ctx, x - P, y + P, C.amethyst, 0.45);
      dot(ctx, x + P, y + P, C.amethyst, 0.45);
      dot(ctx, x, y + 1, C.amethyst, 0.45);
    }
  }
  for (let x = x0 + 20; x < x1; x += 28) rect(ctx, x, y0 + 22, P, WALL_Y - y0 - 24, C.obsidian, 0.6);
  rect(ctx, x0, y0 + 21, x1 - x0, 1, C.obsidian, 0.6);
  rect(ctx, x0, y0 + 21.5, x1 - x0, P, C.amethyst, 0.35); // dado rail highlight
  rect(ctx, x0, WALL_Y - 2, x1 - x0, 2, C.obsidian); // baseboard
  rect(ctx, x0, WALL_Y, x1 - x0, 3, C.obsidian, 0.5); // wall shadow on floor

  // Side walls (3/4 view: thin strips)
  rect(ctx, x0, y0, 4, y1 - y0, C.border);
  rect(ctx, x1 - 4, y0, 4, y1 - y0, C.border);
  rect(ctx, x0 + 4, WALL_Y, 1, y1 - WALL_Y, C.obsidian);
  rect(ctx, x1 - 5, WALL_Y, 1, y1 - WALL_Y, C.obsidian);

  // Window with night sky and moon
  const { x: wx, y: wy, w: ww, h: wh } = WIN;
  box(ctx, wx - 2, wy - 2, ww + 4, wh + 4, C.muted, 0.5);
  rect(ctx, wx, wy, ww, wh, C.obsidian);
  const rnd = seeded(7);
  for (let i = 0; i < 10; i++) px(ctx, wx + 1 + Math.floor(rnd() * (ww - 2)), wy + 1 + Math.floor(rnd() * (wh - 2)), C.muted, 0.7);
  ellipse(ctx, wx + 25, wy + 8, 4, 4, C.parchment);
  ellipse(ctx, wx + 27, wy + 7, 3, 3, C.obsidian); // crescent cut
  rect(ctx, wx + ww / 2, wy, 1, wh, C.muted, 0.5);
  rect(ctx, wx, wy + wh / 2, ww, 1, C.muted, 0.5);
  // Curtains
  rect(ctx, wx - 7, wy - 3, 5, wh + 8, C.amethyst, 0.45);
  rect(ctx, wx + ww + 2, wy - 3, 5, wh + 8, C.amethyst, 0.45);
  rect(ctx, wx - 9, wy - 4, ww + 18, 1, C.muted, 0.6);

  // Rug in the middle of the room
  rect(ctx, 104, 106, 112, 46, C.obsidian, 0.35);
  rect(ctx, 104, 106, 112, 46, C.amethyst, 0.32);
  rect(ctx, 104, 106, 112, 1, C.amethyst, 0.35);
  rect(ctx, 104, 151, 112, 1, C.amethyst, 0.35);
  rect(ctx, 104, 106, 1, 46, C.amethyst, 0.35);
  rect(ctx, 215, 106, 1, 46, C.amethyst, 0.35);
  rect(ctx, 110, 112, 100, 34, C.amethyst, 0.08);
  // Rug pattern: diamond border and centre medallion
  for (let x = 110; x < 210; x += 6) {
    px(ctx, x, 109, C.amber, 0.35);
    px(ctx, x, 148, C.amber, 0.35);
  }
  for (let y = 112; y < 146; y += 6) {
    px(ctx, 107, y, C.amber, 0.35);
    px(ctx, 212, y, C.amber, 0.35);
  }
  for (let d = 0; d < 10; d++) {
    px(ctx, 160 - d, 119 + d, C.amber, 0.3);
    px(ctx, 160 + d, 119 + d, C.amber, 0.3);
    px(ctx, 160 - d, 139 - d, C.amber, 0.3);
    px(ctx, 160 + d, 139 - d, C.amber, 0.3);
  }

  // Cables from the desk to a wall socket
  box(ctx, 120, 36, 4, 5, C.muted, 0.6);
  rect(ctx, 123, 41, 1, 3, C.obsidian);

  // Floor lamp in the corner (light pool is animated)
  ellipse(ctx, 58, 164, 4, 2, C.obsidian);
  rect(ctx, 57, 140, 2, 24, C.obsidian);
  box(ctx, 51, 132, 14, 10, C.amber, 0.85);
  rect(ctx, 52, 133, 12, 1, C.parchment, 0.6);
  for (let y = 108; y < 151; y += 3) {
    px(ctx, 102, y, C.parchment, 0.4);
    px(ctx, 217, y, C.parchment, 0.4);
  }
}

function paintBotanical(ctx: Ctx) {
  // Wall shelf with pots
  rect(ctx, 214, 24, 76, 3, C.obsidian);
  rect(ctx, 214, 23, 76, 1, C.muted, 0.5);
  const pots = [224, 278];
  pots.forEach((x) => box(ctx, x - 5, 16, 10, 8, C.surface));

  // Amethyst geode in the middle of the shelf (its glow is animated)
  ellipse(ctx, 251, 22, 9, 3, C.obsidian);
  ellipse(ctx, 251, 22, 8, 2, C.muted, 0.7);
  const shards: Array<[number, number, number]> = [[245, 15, 7], [248, 11, 11], [251, 9, 13], [254, 12, 10], [257, 16, 6]];
  shards.forEach(([x, top, h]) => {
    rect(ctx, x - 1, top - 1, 4, h + 1, C.obsidian);
    rect(ctx, x, top, 2, h, C.amethyst);
    px(ctx, x, top, C.parchment, 0.8); // crystal glint
    rect(ctx, x + 1, top + 1, 1, h - 1, C.amethyst, 0.6);
  });
  const rnd = seeded(42);
  pots.forEach((x) => {
    for (let i = 0; i < 14; i++) {
      rect(ctx, x - 6 + Math.floor(rnd() * 12), 8 + Math.floor(rnd() * 9), 2, 2, C.sage, 0.7 + rnd() * 0.3);
    }
  });

  // Pothos vines trailing down the wall
  [220, 232, 272, 286].forEach((vx, i) => {
    const len = 14 + ((i * 7) % 14);
    for (let y = 0; y < len; y++) {
      const sway = Math.round(Math.sin((y + i * 5) / 4));
      px(ctx, vx + sway, 27 + y, C.sage, 0.85);
      if (y % 4 === 1) rect(ctx, vx + sway + (y % 8 === 1 ? 1 : -2), 27 + y, 2, 2, C.sage);
    }
  });

  // Ceiling vine along the top trim
  for (let x = 120; x < 212; x++) {
    const y = 10 + Math.round(Math.sin(x / 8) * 1.5);
    px(ctx, x, y, C.sage, 0.75);
    if (x % 6 === 0) rect(ctx, x, y + 1, 2, 2, C.sage);
  }

  // Floor plant in the bottom-right corner
  box(ctx, 276, 152, 14, 12, C.surface);
  for (let i = 0; i < 18; i++) {
    rect(ctx, 272 + Math.floor(rnd() * 22), 138 + Math.floor(rnd() * 16), 3, 2, C.sage, 0.65 + rnd() * 0.35);
  }
}

function paintTerrarium(ctx: Ctx) {
  // Stand shadow and glass tank seen from above
  rect(ctx, 32, 92, 50, 3, C.obsidian, 0.5);
  rect(ctx, 30, 60, 50, 32, C.obsidian);
  rect(ctx, 31, 61, 48, 30, C.muted, 0.55); // glass rim
  rect(ctx, 33, 63, 44, 26, C.amber, 0.22); // substrate
  rect(ctx, 33, 63, 44, 26, C.surface, 0.35);
  ellipse(ctx, 68, 80, 5, 3, C.amethyst, 0.45); // water dish
  ellipse(ctx, 68, 80, 3, 1, C.parchment, 0.25);
  rect(ctx, 36, 66, 6, 4, C.muted, 0.6); // rock
  const rnd = seeded(3);
  for (let i = 0; i < 12; i++) {
    rect(ctx, 35 + Math.floor(rnd() * 10), 74 + Math.floor(rnd() * 12), 2, 2, C.sage, 0.85);
  }
  rect(ctx, 32, 62, 1, 8, C.parchment, 0.4); // glint
  rect(ctx, 32, 62, 10, 1, C.parchment, 0.4);
}

/** Where the chocolate treat sits on the desk: centre x and plate line y. */
const TREAT = { x: 131, y: 61 };

function paintDesk(ctx: Ctx) {
  // Desk top seen from above, with front face
  box(ctx, 118, 40, 94, 22, C.border);
  rect(ctx, 119, 41, 92, 1, C.muted, 0.3);
  rect(ctx, 118, 62, 94, 4, C.obsidian);
  rect(ctx, 120, 66, 4, 3, C.obsidian, 0.6);
  rect(ctx, 206, 66, 4, 3, C.obsidian, 0.6);

  // Monitors standing at the back edge
  [[128, 24], [168, 24]].forEach(([x, y]) => {
    box(ctx, x, y, 34, 22, C.surface);
    rect(ctx, x + 2, y + 2, 30, 17, C.obsidian);
    rect(ctx, x + 15, y + 22, 4, 4, C.obsidian);
    rect(ctx, x + 11, y + 25, 12, 2, C.obsidian);
  });

  // Keyboard, mouse, mug, grimoire, candle dish
  box(ctx, 146, 50, 32, 6, C.muted, 0.4);
  for (let i = 0; i < 7; i++) px(ctx, 148 + i * 4, 52, C.obsidian, 0.8);
  box(ctx, 182, 51, 4, 5, C.muted, 0.5);
  ellipse(ctx, 208, 55, 3, 3, C.obsidian);
  ellipse(ctx, 208, 55, 2, 2, C.parchment, 0.8);
  ellipse(ctx, 208, 55, 1, 1, C.amber, 0.5);
  box(ctx, 190, 48, 12, 9, C.amethyst, 0.7);
  rect(ctx, 195, 49, 1, 7, C.obsidian, 0.6);
  ellipse(ctx, 206, 45, 3, 2, C.amber, 0.5);
  rect(ctx, 205, 41, 3, 4, C.parchment, 0.9);

  // The chocolate treat on a small plate at the front-left corner of the desk
  ellipse(ctx, TREAT.x, TREAT.y - 0.5, 9, 2.5, C.obsidian, 0.55);
  ellipse(ctx, TREAT.x, TREAT.y - 1, 8, 2, C.parchment, 0.35);
  if (ART.treat) art(ctx, ART.treat, TREAT.x - ART.treat.width / RES / 2, TREAT.y - 0.5 - ART.treat.height / RES);
  else {
    ctx.save();
    ctx.translate(TREAT.x - 98, TREAT.y - 80);
    paintCakePlaceholder(ctx);
    ctx.restore();
  }
}

function paintTurntable(ctx: Ctx) {
  // Low record cabinet seen from above
  box(ctx, 234, 92, 54, 32, C.border);
  rect(ctx, 235, 93, 52, 1, C.muted, 0.3);
  rect(ctx, 234, 124, 54, 4, C.obsidian);
  // Platter well
  ellipse(ctx, 254, 108, 12, 12, C.obsidian);
  // Speaker
  box(ctx, 272, 110, 12, 12, C.surface);
  ellipse(ctx, 278, 116, 3, 3, C.obsidian);
  // An album leaning against the cabinet: record sliding out of its sleeve
  ellipse(ctx, 252, 137, 7, 7, C.obsidian);
  ellipse(ctx, 252, 137, 6, 6, C.surface);
  ellipse(ctx, 252, 137, 4, 4, C.obsidian);
  ellipse(ctx, 252, 137, 2, 2, C.amber); // label
  px(ctx, 252, 137, C.obsidian);
  box(ctx, 236, 129, 15, 16, C.amber, 0.85); // sleeve (cover art placeholder)
  rect(ctx, 238, 131, 11, 12, C.obsidian);
  rect(ctx, 239, 132, 9, 10, C.amber, 0.35);
  ellipse(ctx, 243, 137, 2, 2, C.amber); // tiny centred motif
}

/* ---- amal's own pixel art (loaded PNGs). 1 image pixel = 1 canvas pixel. ---- */
export type DecorArt = Partial<Record<DecorArtId, HTMLImageElement>>;
let ART: DecorArt = {};
export function setDecorArt(art: DecorArt) {
  ART = art;
}
/** Draws a loaded sprite at layout position (x, y) at native pixel size. */
function art(ctx: Ctx, img: HTMLImageElement, x: number, y: number) {
  ctx.drawImage(img, snap(x), snap(y), img.width / RES, img.height / RES);
}

/** Draws an ASCII pixel sprite: each character maps to a palette colour ("." = empty). */
function sprite(ctx: Ctx, x: number, y: number, rows: readonly string[], key: Record<string, string | [string, number]>) {
  rows.forEach((row, j) => {
    for (let i = 0; i < row.length; i++) {
      const k = key[row[i]];
      if (!k) continue;
      const [color, alpha] = typeof k === "string" ? [k, 1] : k;
      px(ctx, x + i, y + j, color, alpha);
    }
  });
}

/**
 * Easter-egg decorations: hints about the person instead of a lore dump.
 * Each object reads by its silhouette alone; artwork on the poster and the
 * record sleeve is a placeholder for amal's own fan art (layer "decor").
 */
function paintDecor(ctx: Ctx) {
  // A small, deliberate gallery wall left of the window: two matching wooden frames on one
  // centre line, and a picture ledge underneath with a few tiny keepsakes. Kept in the
  // corner's shadow so it stays a bit hidden.
  const frame = (x: number, y: number, w: number, h: number) => {
    rect(ctx, x + 1, y + 1, w, h, C.obsidian, 0.5); // drop shadow on the wall
    rect(ctx, x, y, w, h, C.obsidian); // outer line
    rect(ctx, x + P, y + P, w - 1, h - 1, C.border);
    rect(ctx, x + P, y + P, w - 1, h - 1, C.amber, 0.35); // warm wood, like the floor
    rect(ctx, x + P, y + P, w - 1, P, C.parchment, 0.22); // top edge catches light
    rect(ctx, x + P, y + P, P, h - 1, C.parchment, 0.12);
    rect(ctx, x + P, y + h - 1, w - 1, P, C.obsidian, 0.45); // bottom edge in shade
  };
  if (ART.poster) {
    const w = ART.poster.width / RES, h = ART.poster.height / RES;
    const { x, y } = POSTER;
    frame(x - 1, y - 1, w + 2, h + 2);
    art(ctx, ART.poster, x, y);
    rect(ctx, x, y, w, h, C.obsidian, 0.2); // in the corner's shadow
    rect(ctx, x, y, w, P, C.obsidian, 0.4); // the frame's lip shades the top
  } else paintPosterPlaceholder(ctx);
  if (ART.crest) {
    const w = ART.crest.width / RES, h = ART.crest.height / RES;
    const { x, y } = CREST;
    frame(x - 2, y - 2, w + 4, h + 4);
    rect(ctx, x - 1, y - 1, w + 2, h + 2, C.surface); // dark mat
    rect(ctx, x - 1, y - 1, w + 2, P, C.obsidian, 0.5);
    art(ctx, ART.crest, x, y);
    rect(ctx, x, y, w, h, C.obsidian, 0.2);
  } else paintScarfPlaceholder(ctx);

  // Shelf corner: a low two-cube shelf against the wall under the frames. amal's plushie sits
  // on top beside a bud vase and a photo; amal's toy sword leans on its right side.
  const S = SHELF;
  rect(ctx, S.x + 1, S.y + S.h + S.d, S.w, 1, C.obsidian, 0.5); // floor shadow
  // top surface (seen from above) and front face
  rect(ctx, S.x, S.y, S.w, S.d, C.border);
  rect(ctx, S.x, S.y, S.w, S.d, C.amber, 0.4);
  rect(ctx, S.x, S.y, S.w, P, C.parchment, 0.25);
  rect(ctx, S.x, S.y + S.d, S.w, S.h, C.border);
  rect(ctx, S.x, S.y + S.d, S.w, S.h, C.amber, 0.25);
  rect(ctx, S.x, S.y + S.d, S.w, P, C.obsidian, 0.5);
  rect(ctx, S.x, S.y, P, S.d + S.h, C.obsidian, 0.6);
  rect(ctx, S.x + S.w - P, S.y, P, S.d + S.h, C.obsidian, 0.6);
  // two cubbies with a few things inside
  const cw = (S.w - 3) / 2;
  for (let i = 0; i < 2; i++) {
    const cx = S.x + 1 + i * (cw + 1), cy = S.y + S.d + 1;
    rect(ctx, cx, cy, cw, S.h - 2, C.obsidian, 0.85);
    rect(ctx, cx, cy, cw, P, C.obsidian);
  }
  const by = S.y + S.d + S.h - 1;
  // left cubby: three upright cases; right cubby: a stacked pile and a little box
  [[C.amethyst, 0.7], [C.sage, 0.6], [C.muted, 0.5]].forEach(([c, a], i) =>
    rect(ctx, S.x + 2 + i * 1.5, by - 4.5, 1, 4.5, c as string, a as number),
  );
  rect(ctx, S.x + cw + 3, by - 1.5, 5, 1.5, C.amber, 0.55);
  rect(ctx, S.x + cw + 3.5, by - 2.5, 4, 1, C.parchment, 0.35);
  rect(ctx, S.x + cw + 9, by - 3, 2.5, 3, C.amethyst, 0.45);
  // on top: bud vase with a lily, a small photo leaning on the wall
  const vx = S.x + 2;
  rect(ctx, vx, S.y + 1 - 2.5, 2, 2.5, C.muted, 0.7);
  rect(ctx, vx + P, S.y + 1 - 2.5, P, 2.5, C.parchment, 0.3);
  rect(ctx, vx + 0.75, S.y + 1 - 4, P, 1.5, C.sage);
  rect(ctx, vx - 0.25, S.y + 1 - 5.5, 2.5, 1.5, C.parchment, 0.9);
  px(ctx, vx + 0.75, S.y + 1 - 5, C.amber);
  rect(ctx, S.x + 5.5, S.y - 3, 4, 4, C.obsidian, 0.5);
  rect(ctx, S.x + 5, S.y - 3.5, 4, 4, C.parchment, 0.85);
  rect(ctx, S.x + 5.5, S.y - 3, 3, 2, C.amethyst, 0.6);
  rect(ctx, S.x + 5.5, S.y - 1, 3, 1, C.sage, 0.85);
  if (ART.plush) {
    const w = ART.plush.width / RES, h = ART.plush.height / RES;
    const x = S.x + S.w - w - 1.5, y = S.y + 2 - h; // sitting on the shelf top
    ellipse(ctx, x + w / 2, S.y + 2, w / 2, 1, C.obsidian, 0.45);
    art(ctx, ART.plush, x, y);
    rect(ctx, x, y, w, h, C.obsidian, 0.18);
  }
  if (ART.sword) {
    const w = ART.sword.width / RES, h = ART.sword.height / RES;
    const x = S.x + S.w - 0.5, y = S.y + S.d + S.h - h; // tip up, leaning on the shelf's side
    rect(ctx, x + 1, S.y + S.d + S.h, w - 2, 1, C.obsidian, 0.4);
    art(ctx, ART.sword, x, y);
    rect(ctx, x, y, w, h, C.obsidian, 0.12);
  }
  paintFloorDecor(ctx);
}

function paintPosterPlaceholder(ctx: Ctx) {
  // Anime poster: a swordswoman in a black kimono under falling snow, white blade raised
  box(ctx, 27, 10, 25, 32, C.surface);
  rect(ctx, 29, 12, 21, 28, C.amethyst, 0.35); // dusk sky
  sprite(ctx, 29, 12, [
    ".....................",
    "...............ppp...",
    "..*...........ppppp..",
    "...............ppp...",
    "......ooooo.......*..",
    ".....ooooooo.........",
    ".....oopppoo...*.....",
    ".....opaapao.......w.",
    ".*...oppppoo......w..",
    "......opppo......w...",
    ".......ppp......w..*.",
    ".....ooowooo...w.....",
    "....oooowwoooow......",
    "...ooooowwooopp......",
    "...oooo.wwoo.........",
    "..*oooo.wwoo.....*...",
    "...oooo.oooo.........",
    "....ooooooooo........",
    "....oooooooooo...*...",
    "...ooooooooooo.......",
    "...oooooooooooo......",
    "..ooooooooooooo...*..",
    "..oooooooooooooo.....",
    "..*..................",
    "........*.......*....",
    ".....................",
    ".....................",
    ".....................",
  ], { o: C.obsidian, p: C.parchment, w: C.parchment, a: C.amethyst, "*": [C.parchment, 0.7] });

}

function paintScarfPlaceholder(ctx: Ctx) {
  // Football scarf draped over a hook: white, purple stripes, a little gold crown, fringe
  sprite(ctx, 53, 10, [
    "...kk...",
    "..kwwk..",
    ".kwwwwk.",
    "kwwkkwwk",
    "kwwk.kwk",
    "kaak.kaa",
    "kwwk.kwk",
    "kwwk.kwk",
    "kyyk.kwk",
    "kyyk.kwk",
    "kwwk.kwk",
    "kwwk.kaa",
    "kaak.kwk",
    "kwwk.kwk",
    "kwwk.kwk",
    "kwwk.kwk",
    "kaak.kaa",
    "kwwk.kwk",
    "kwwk.kwk",
    "kwwk.kwk",
    "kwwk.kwk",
    "kwwk.kwk",
    "kaak.kaa",
    "kwwk.kwk",
    "kwwk.kwk",
    "kkkk.kkk",
    "w.w...w.",
    ".w....w.",
  ], { k: C.obsidian, w: C.parchment, a: C.amethyst, y: C.amber });
  // tiny crown on the left tail
  px(ctx, 54, 17, C.amber);
  px(ctx, 56, 17, C.amber);

}

function paintFloorDecor(ctx: Ctx) {
  // A football on the floor below the crest
  sprite(ctx, 64, 50, [
    "..kkkkk..",
    ".kwwkwwk.",
    "kwwkkkwwk",
    "kwkkkkkwk",
    "kwwkkkwwk",
    "kkwwkwwkk",
    "kwwwkwwwk",
    ".kwwwwwk.",
    "..kkkkk..",
  ], { k: C.obsidian, w: C.parchment });

  paintFloorDecorRest(ctx);
}

function paintCakePlaceholder(ctx: Ctx) {
  ellipse(ctx, 98, 79, 7, 3, C.parchment, 0.5); // plate
  sprite(ctx, 91, 66, [
    "......y.......",
    "......p.......",
    "......p.......",
    ".kkkkkkkkkkkk.",
    "kpppppppppppk.",
    "kpwpwpwpwpppk.",
    "kyyyyyyyy....",
    "kaaaaaaaa.kkk.",
    "kyyyyyyyykyyk.",
    "kpppppppp.kak.",
    "kyyyyyyyyykyk.",
    ".kkkkkkkkkkkk.",
  ], { k: C.obsidian, p: C.parchment, w: [C.parchment, 0.6], y: [C.amber, 0.85], a: C.amethyst });
}

function paintFloorDecorRest(ctx: Ctx) {

  // Boots and a pack dropped by the wall after a long day (no face-like symmetry: pocket off-centre)
  ellipse(ctx, 33.5, 160, 8, 1.5, C.obsidian, 0.45); // contact shadow
  sprite(ctx, 26, 145, [
    "...kkkkkkk..",
    "..kmmmmmmmk.",
    "..kmkmmmkmk.",
    "...kkkkkkk..",
    "..kssssssk..",
    ".ksssssssssk",
    ".kddddddddsk",
    ".kssksssssk.",
    ".kssksppppk.",
    ".kssksppppsk",
    ".kssksppppsk",
    ".ksssssssssk",
    ".kssssssssk.",
    "..kkkkkkkk..",
  ], { k: C.obsidian, m: [C.amber, 0.7], s: [C.sage, 0.85], d: [C.sage, 0.55], p: [C.sage, 0.6] });
  ellipse(ctx, 43, 162.5, 5, 1, C.obsidian, 0.45);
  sprite(ctx, 38.5, 156, [
    ".kkk...kkk..",
    ".kbk...kbk..",
    ".kwkk..kwkk.",
    ".kbbbk.kbbbk",
    ".kbbbbkkbbbbk",
    ".kkkkkkkkkkkk",
  ], { k: C.obsidian, b: [C.amber, 0.65], w: C.parchment });
}

function paintCat(ctx: Ctx) {
  // The cat is fully animated (breathing, waking, following) in paintCatSprite.
  // This static layer exists so a PNG can add e.g. a cat bed under it.
  void ctx;
}


/* ------------------------- fine detail passes ------------------------ */
/* Drawn at real-pixel (half-unit) precision on top of each base layer.   */


function detailRoom(ctx: Ctx) {
  const { x0, y0, x1, y1 } = ROOM;

  // Wall: shadow under the ceiling, finer wallpaper, bevelled wainscot
  dither(ctx, x0, y0, x1 - x0, 12, C.obsidian, (_ux, uy) => 0.55 - (uy - y0) * 0.05, 0.8);
  for (let y = y0 + 5.5; y < y0 + 20; y += 6) {
    for (let x = x0 + 8; x < x1 - 4; x += 8) dot(ctx, x + ((y / 6) % 2 > 1 ? 4 : 0), y, C.amethyst, 0.3);
  }
  for (let x = x0 + 4; x < x1 - 4; x += 28) {
    rect(ctx, x + 1, y0 + 22.5, Math.min(26, x1 - x - 2), P, C.muted, 0.18); // panel top light
    rect(ctx, x + 1, WALL_Y - 3, Math.min(26, x1 - x - 2), P, C.obsidian, 0.5); // panel bottom shade
  }
  rect(ctx, x0, WALL_Y - 2, x1 - x0, P, C.muted, 0.25); // baseboard highlight

  // Floor: darker towards the walls
  const mx = (x0 + x1) / 2, my = (WALL_Y + y1) / 2;
  dither(ctx, x0, WALL_Y, x1 - x0, y1 - WALL_Y, C.obsidian, (ux, uy) => {
    const d = Math.max(Math.abs(ux - mx) / ((x1 - x0) / 2), Math.abs(uy - my) / ((y1 - WALL_Y) / 2));
    return Math.max(0, (d - 0.62) * 1.3);
  }, 0.9);

  // Window: moon craters, cross-shaped stars, a reflection on the glass
  const { x: wx, y: wy, w: ww } = WIN;
  dot(ctx, wx + 27, wy + 6, C.muted, 0.7);
  dot(ctx, wx + 26.5, wy + 9, C.muted, 0.6);
  dot(ctx, wx + 28, wy + 10.5, C.muted, 0.5);
  [[wx + 6, wy + 5], [wx + 14, wy + 18], [wx + 34, wy + 20]].forEach(([sx, sy]) => {
    dot(ctx, sx, sy, C.parchment);
    dot(ctx, sx - P, sy, C.parchment, 0.5);
    dot(ctx, sx + P, sy, C.parchment, 0.5);
    dot(ctx, sx, sy - P, C.parchment, 0.5);
    dot(ctx, sx, sy + P, C.parchment, 0.5);
  });
  for (let i = 0; i < 6; i++) {
    dot(ctx, wx + 3 + i * P, wy + 10 - i * P, C.parchment, 0.25);
    dot(ctx, wx + 24 + i * P, wy + 23 - i * P, C.parchment, 0.2);
  }
  // Curtain folds
  [wx - 7, wx + ww + 2].forEach((cx) => {
    rect(ctx, cx + 1.5, wy - 2, P, 33, C.obsidian, 0.35);
    rect(ctx, cx + 3.5, wy - 2, P, 33, C.obsidian, 0.25);
    rect(ctx, cx + 0.5, wy - 2, P, 33, C.parchment, 0.12);
    dither(ctx, cx, wy + 22, 5, 9, C.obsidian, 0.35);
  });

  // Rug: woven texture and a double border
  rect(ctx, 106.5, 108.5, 107, P, C.amethyst, 0.45);
  rect(ctx, 106.5, 149, 107, P, C.amethyst, 0.45);
  rect(ctx, 106.5, 108.5, P, 41, C.amethyst, 0.45);
  rect(ctx, 213, 108.5, P, 41, C.amethyst, 0.45);
  for (let y = 108.5; y < 151; y += 1.5) {
    dot(ctx, 101.5, y, C.parchment, 0.45);
    dot(ctx, 218, y, C.parchment, 0.45);
  }

  // Frame bevel
  rect(ctx, x0 - 3, y1 + 2, x1 - x0 + 6, P, C.obsidian, 0.8);
  rect(ctx, x0 - 3, y0 - 2.5, x1 - x0 + 6, P, C.parchment, 0.12);
}

function detailDesk(ctx: Ctx) {
  const rnd = seeded(31);
  // Wood grain on the desk top and a shaded front edge
  for (let i = 0; i < 26; i++) rect(ctx, 120 + rnd() * 86, 42 + rnd() * 18, 3 + rnd() * 8, P, C.obsidian, 0.35);
  for (let i = 0; i < 10; i++) rect(ctx, 120 + rnd() * 86, 42 + rnd() * 18, 2 + rnd() * 6, P, C.muted, 0.12);
  dither(ctx, 118, 62, 94, 4, C.border, 0.25);
  // Monitor bezels: highlight, shade, power LEDs, brand dot
  [[128, 24], [168, 24]].forEach(([x, y]) => {
    rect(ctx, x + 1, y + 0.5, 32, P, C.muted, 0.35);
    rect(ctx, x + 1, y + 20, 32, P, C.obsidian, 0.6);
    dot(ctx, x + 31, y + 20, C.sage);
    dot(ctx, x + 16.5, y + 20, C.muted, 0.5);
  });
  // Individual keycaps
  for (let row = 0; row < 3; row++) {
    for (let k = 0; k < 14; k++) rect(ctx, 147.5 + k * 2, 51 + row * 1.5, 1.5, 1, C.muted, row === 2 && k > 3 && k < 10 ? 0 : 0.55);
  }
  rect(ctx, 155.5, 54, 13, 1, C.muted, 0.55); // space bar
  dot(ctx, 183.5, 52, C.obsidian); // mouse buttons split
  rect(ctx, 183.5, 52, P, 1.5, C.obsidian, 0.7);
  // Mug: handle and coffee
  rect(ctx, 128.5, 52, 1, 2, C.parchment, 0.8);
  ellipse(ctx, 208, 55, 1, 1, C.obsidian, 0.6);
  dot(ctx, 125, 52, C.parchment, 0.6);
  // Grimoire: gilded corners and page edges
  [[191, 49], [200.5, 49], [191, 55.5], [200.5, 55.5]].forEach(([x, y]) => dot(ctx, x, y, C.amber));
  rect(ctx, 202, 49, P, 7, C.parchment, 0.7);
  dot(ctx, 196, 52, C.amber, 0.8);
}

function detailTerrarium(ctx: Ctx) {
  const rnd = seeded(8);
  for (let i = 0; i < 40; i++) dot(ctx, 34 + rnd() * 42, 80 + rnd() * 8, rnd() > 0.5 ? C.muted : C.amber, 0.55);
  dither(ctx, 33, 63, 12, 10, C.sage, 0.25);
  // Diagonal reflections on the glass
  for (let i = 0; i < 14; i++) {
    dot(ctx, 60 + i * P, 63 + 12 - i * P * 1.5, C.parchment, 0.3);
    dot(ctx, 63 + i * P, 63 + 12 - i * P * 1.5, C.parchment, 0.18);
  }
  rect(ctx, 31, 91, 48, P, C.parchment, 0.25);
}

function detailBotanical(ctx: Ctx) {
  const rnd = seeded(13);
  // Leaf highlights and veins
  [224, 278].forEach((x) => {
    for (let i = 0; i < 10; i++) dot(ctx, x - 6 + rnd() * 12, 8 + rnd() * 9, C.parchment, 0.25);
    rect(ctx, x - 4, 16.5, 8, P, C.muted, 0.4); // pot rim light
    dither(ctx, x + 1, 17, 4, 6, C.obsidian, 0.4);
  });
  // Geode facets: lit left edges, shaded right edges, sparkle
  [[245, 15, 7], [248, 11, 11], [251, 9, 13], [254, 12, 10], [257, 16, 6]].forEach(([x, top, h]) => {
    rect(ctx, x, top + 1, P, h - 2, C.parchment, 0.45);
    rect(ctx, x + 1.5, top + 1, P, h - 1, C.obsidian, 0.3);
    dot(ctx, x + 0.5, top + P, C.parchment, 0.9);
  });
  rect(ctx, 214, 24.5, 76, P, C.muted, 0.3); // shelf edge light
  for (let i = 0; i < 8; i++) rect(ctx, 216 + rnd() * 66, 25.5, 2 + rnd() * 4, P, C.obsidian, 0.5);
}

function detailTurntable(ctx: Ctx) {
  const rnd = seeded(5);
  for (let i = 0; i < 14; i++) rect(ctx, 236 + rnd() * 46, 94 + rnd() * 28, 3 + rnd() * 6, P, C.obsidian, 0.35);
  // Speaker mesh and cone ring
  dither(ctx, 273, 111, 10, 10, C.obsidian, 0.5);
  ellipse(ctx, 278, 116, 1, 1, C.muted, 0.6);
  // Control knobs and a pitch slider
  dot(ctx, 237, 120, C.muted);
  dot(ctx, 239, 120, C.muted);
  dot(ctx, 241, 120, C.amber);
  rect(ctx, 268, 102, P, 6, C.obsidian);
  rect(ctx, 267.5, 104, 1.5, 1, C.muted);
  rect(ctx, 235, 92.5, 52, P, C.parchment, 0.12);
}

function detailDecor(ctx: Ctx) {
  const rnd = seeded(44);
  if (!ART.poster) {
  // Poster: extra snow, a glint along the blade, a frame highlight
  for (let i = 0; i < 26; i++) dot(ctx, 29.5 + rnd() * 20, 12.5 + rnd() * 27, C.parchment, 0.4 + rnd() * 0.5);
  for (let i = 0; i < 7; i++) dot(ctx, 47 - i * 0.5, 19 + i * 0.5, C.amethyst, 0.35);
  rect(ctx, 28, 10.5, 23, P, C.muted, 0.5);
  }
  if (!ART.crest) {
  // Scarf: knitted ribs
  for (let y = 13; y < 35; y += 1) {
    dot(ctx, 54.5, y, C.muted, 0.3);
    dot(ctx, 59.5, y + P, C.muted, 0.3);
  }
  }
  // Football shading
  dither(ctx, 68, 54, 5, 5, C.obsidian, (ux, uy) => Math.max(0, ((ux - 66) + (uy - 52)) / 14), 0.8);
  dot(ctx, 65.5, 51.5, C.parchment);
  if (!ART.treat) {
  ctx.save();
  ctx.translate(TREAT.x - 98, TREAT.y - 80);
  // Cake: sprinkles, a jam drip, candle wax
  [[94.5, 70.5, C.amethyst], [96.5, 70, C.sage], [99, 70.5, C.amber], [101, 70, C.amethyst]].forEach(([x, y, c]) =>
    dot(ctx, x as number, y as number, c as string),
  );
  rect(ctx, 95, 74, P, 1.5, C.amethyst, 0.8);
  dot(ctx, 97.5, 68.5, C.parchment, 0.7);
  ctx.restore();
  }
  // Album sleeve: amal's cover art, or a placeholder with dithered art and a title band
  if (ART.album) art(ctx, ART.album, 236, 129);
  else dither(ctx, 239, 132, 9, 10, C.amber, (ux, uy) => Math.abs(Math.sin(ux * 1.3) * Math.cos(uy * 1.1)) * 0.6);
  if (!ART.album) rect(ctx, 239, 140, 9, P, C.parchment, 0.7);
  // Boots: laces and tread
  [[37.5, 158], [42.5, 158]].forEach(([x, y]) => {
    dot(ctx, x, y, C.parchment);
    dot(ctx, x, y + 1.5, C.parchment);
  });
  rect(ctx, 35, 162.5, 4, P, C.muted, 0.6);
  rect(ctx, 41, 162.5, 4, P, C.muted, 0.6);
  // Backpack buckle and zip
  rect(ctx, 30, 150, 7, P, C.parchment, 0.35);
}

/** Wraps a base painter with its fine-detail pass. */
const withDetail = (base: (ctx: Ctx) => void, detail: (ctx: Ctx) => void) => (ctx: Ctx) => {
  base(ctx);
  detail(ctx);
};

export const STATIC_PAINTERS: Record<DioramaLayerId, (ctx: Ctx) => void> = {
  room: withDetail(paintRoom, detailRoom),
  botanical: withDetail(paintBotanical, detailBotanical),
  terrarium: withDetail(paintTerrarium, detailTerrarium),
  desk: withDetail(paintDesk, detailDesk),
  turntable: withDetail(paintTurntable, detailTurntable),
  cat: paintCat,
  decor: withDetail(paintDecor, detailDecor),
};

/* -------------------------- animated layers ------------------------- */

export interface Mote {
  x: number;
  y: number;
  vx: number;
  vy: number;
  phase: number;
  warm: boolean;
}

export interface Particle {
  x: number;
  y: number;
  vy: number;
  life: number;
  kind: "purr" | "note" | "spark";
  vx?: number;
}

export function createMotes(count: number): Mote[] {
  const rnd = seeded(99);
  return Array.from({ length: count }, () => ({
    x: ROOM.x0 + rnd() * (ROOM.x1 - ROOM.x0),
    y: ROOM.y0 + rnd() * (ROOM.y1 - ROOM.y0),
    vx: (rnd() - 0.5) * 2,
    vy: -0.5 - rnd() * 1.5,
    phase: rnd() * Math.PI * 2,
    warm: rnd() > 0.5,
  }));
}

export interface CatState {
  /** Feet position (bottom centre). */
  x: number;
  y: number;
  awake: boolean;
  facingLeft: boolean;
  moving: boolean;
}

/** Where the cat sleeps. */
export const CAT_HOME = { x: 164, y: 135 };

export interface FrameState {
  t: number; // seconds
  playing: boolean;
  /** Reward for exploring everything: the lilies bloom. */
  bloom: boolean;
  /** Floor lamp switched on (light mode). */
  day: boolean;
  cat: CatState;
  /** Which record is at the front of the crate by the turntable. */
  crate: number;
  motes: Mote[];
  particles: Particle[];
}

export function createFrameState(): FrameState {
  return {
    t: 0,
    playing: false,
    bloom: false,
    day: false,
    crate: 0,
    cat: { ...CAT_HOME, awake: false, facingLeft: true, moving: false },
    motes: createMotes(36),
    particles: [],
  };
}

/** Lily positions (also used for the bloom sparkle burst). */
export const FLOWERS: ReadonlyArray<readonly [number, number]> = [
  [226, 9], [280, 9], [233, 40], [287, 38], [140, 12], [186, 11], [284, 140],
];


/*
 * The two screens are original, generic nods (a code editor with a terminal, a
 * tactical shooter with a voice chat), drawn in the locked palette. They do not
 * copy any real app's interface, logo or layout.
 */

/** Work screen: a code editor with a file list, and a terminal beside it. */
function screenWork(ctx: Ctx, x: number, y: number, t: number) {
  const w = 30, h = 17;
  rect(ctx, x, y, w, h, C.obsidian);
  // editor: file list, one open tab, scrolling code, blinking cursor
  const ew = 18.5;
  rect(ctx, x, y, 4.5, h, C.surface);
  [1, 2, 3, 4.5, 5.5, 6.5, 8, 9].forEach((dy, i) =>
    rect(ctx, x + 0.5 + (i % 3 ? 0.5 : 0), y + dy, 2 + ((i * 3) % 4) * 0.5, P, i === 3 ? C.parchment : C.muted, i === 3 ? 0.9 : 0.55),
  );
  rect(ctx, x + 4.5, y, ew - 4.5, 1, C.border);
  rect(ctx, x + 5, y + 0.5, 4, 0.5, C.obsidian);
  rect(ctx, x + 5, y + 0.5, 4, P, C.amethyst, 0.8);
  const rnd = seeded(5);
  const lines = Array.from({ length: 24 }, () => ({ indent: Math.floor(rnd() * 3), toks: 1 + Math.floor(rnd() * 4), seed: Math.floor(rnd() * 100) }));
  const tokens = [C.amethyst, C.sage, C.amber, C.parchment, C.muted];
  const off = Math.floor(t * 1.5);
  for (let r = 0; r < 10; r++) {
    const ln = lines[(r + off) % lines.length];
    const ly = y + 2 + r * 1.5;
    let cx = x + 5.5 + ln.indent;
    for (let k = 0; k < ln.toks && cx < x + ew - 0.5; k++) {
      const len = Math.min(1.5 + ((ln.seed + k * 7) % 4) * 0.5, x + ew - 0.5 - cx);
      rect(ctx, cx, ly, len, P, tokens[(ln.seed + k) % tokens.length], 0.9);
      cx += len + 0.5;
    }
  }
  if (Math.floor(t * 2) % 2 === 0) rect(ctx, x + 8, y + 2 + 4 * 1.5 - 0.5, P, 1, C.parchment);

  // terminal: "$" prompts, output lines, one command being typed
  const tx = x + ew + 0.5, tw = w - ew - 0.5;
  rect(ctx, tx - 0.5, y, 0.5, h, C.border);
  const step = Math.floor(t / 1.2) % 4;
  for (let blk = 0; blk < 4; blk++) {
    const by = y + 1 + blk * 4;
    rect(ctx, tx + 0.5, by, 1, P, C.sage); // prompt
    const cmd = blk === 3 ? Math.min(step + 1, 4) * 1.5 : 4 + (blk % 2) * 2;
    rect(ctx, tx + 2, by, Math.min(cmd, tw - 2.5), P, C.parchment, 0.9);
    if (blk < 3) {
      rect(ctx, tx + 0.5, by + 1, tw - 1.5 - blk, P, C.muted, 0.6);
      rect(ctx, tx + 0.5, by + 2, tw - 3 + blk, P, blk === 1 ? C.sage : C.muted, 0.6);
    } else if (Math.floor(t * 2) % 2 === 0) rect(ctx, tx + 2.5 + Math.min(cmd, tw - 2.5), by, P, P, C.parchment);
  }
  for (let yy = y; yy < y + h; yy += 1) rect(ctx, x, yy + P, w, P, C.obsidian, 0.12); // scanlines
}

/** Play screen: a stylised tactical shooter, and a voice chat panel beside it. */
function screenPlay(ctx: Ctx, x: number, y: number, t: number) {
  const w = 30, h = 17, gw = 21;
  // scene: dusk sky, two buildings, a street
  rect(ctx, x, y, gw, 6, C.muted, 0.8);
  rect(ctx, x, y, gw, 2.5, C.parchment, 0.25);
  rect(ctx, x, y + 6, gw, h - 6, C.border);
  rect(ctx, x, y + 2.5, 6, 9, C.amber, 0.55);
  rect(ctx, x + 1, y + 4, 1.5, 2, C.obsidian, 0.5);
  rect(ctx, x + 3.5, y + 4, 1.5, 2, C.obsidian, 0.5);
  rect(ctx, x + 14, y + 3.5, 7, 8, C.amber, 0.45);
  rect(ctx, x + 16, y + 5.5, 3, 3, C.obsidian, 0.55);
  rect(ctx, x + 8, y + 5.5, 4, 3, C.surface, 0.8);
  // an opponent strafing across the gap, outlined in amber
  const ex = x + 9 + Math.sin(t * 0.9) * 3;
  rect(ctx, ex, y + 6.5, 1, 3, C.amber);
  rect(ctx, ex + 0.25, y + 6, P, P, C.amber);
  // crosshair
  const bob = Math.round(Math.sin(t * 6) * 0.6) * P;
  const cx = x + gw / 2, cy = y + 8.5 + bob;
  rect(ctx, cx - 1.5, cy, 1, P, C.sage);
  rect(ctx, cx + 0.5, cy, 1, P, C.sage);
  rect(ctx, cx, cy - 1.5, P, 1, C.sage);
  rect(ctx, cx, cy + 1, P, 1, C.sage);
  // HUD: minimap, timer, health and ammo, a rifle in the corner
  rect(ctx, x + 0.5, y + 0.5, 3.5, 3.5, C.obsidian, 0.6);
  dot(ctx, x + 2, y + 2, C.sage);
  dot(ctx, x + 3, y + 1.5, C.amber);
  rect(ctx, x + 9.5, y + 0.5, 2, 1, C.obsidian, 0.6);
  rect(ctx, x + 10, y + 0.75, 1, P, C.parchment);
  rect(ctx, x + 1, y + h - 1.5, 3, P, C.sage);
  rect(ctx, x + 1, y + h - 1, 2, P, C.parchment, 0.7);
  rect(ctx, x + 15, y + 13, 6, 2, C.obsidian);
  rect(ctx, x + 13.5, y + 12.5, 3, 1, C.obsidian);
  rect(ctx, x + 15, y + 13, 6, P, C.muted, 0.6);
  rect(ctx, x + 18, y + 15, 2, 2, C.obsidian);
  if (Math.sin(t * 0.9) > 0.985) rect(ctx, x + 13, y + 12, 1, 1, C.parchment); // muzzle flash

  // voice chat: friends in the call (the speaker glows), a few messages
  const vx = x + gw;
  rect(ctx, vx, y, w - gw, h, C.surface);
  rect(ctx, vx, y, P, h, C.border);
  const talking = Math.floor(t * 1.5) % 3;
  for (let i = 0; i < 3; i++) {
    const my = y + 1 + i * 2;
    if (i === talking) rect(ctx, vx + 0.75, my - 0.25, 1.5, 1.5, C.sage);
    rect(ctx, vx + 1, my, 1, 1, [C.amethyst, C.amber, C.parchment][i]);
    rect(ctx, vx + 2.5, my + 0.25, 3 + (i % 2), P, C.parchment, 0.7);
  }
  const msgs = 2 + (Math.floor(t / 2.5) % 3);
  for (let i = 0; i < msgs; i++) {
    const my = y + 7.5 + i * 2;
    rect(ctx, vx + 1, my, 1, 1, [C.amethyst, C.amber, C.sage, C.parchment][i % 4]);
    rect(ctx, vx + 2.5, my, 3, P, C.parchment, 0.85);
    rect(ctx, vx + 2.5, my + 0.75, 2 + (i % 2) * 2, P, C.muted);
  }
  for (let yy = y; yy < y + h; yy += 1) rect(ctx, x, yy + P, w, P, C.obsidian, 0.12); // scanlines
}

/**
 * A small wooden crate of records beside the turntable. amal's covers (a 9-wide sheet of
 * 22x22 px) stand in it: the front one shows whole, the others peek out above it.
 */
function paintCrate(ctx: Ctx, front: number) {
  const img = ART.crate;
  const x = 261, base = 150; // crate front-left corner on the floor
  const n = img ? Math.round(img.width / img.height) : 0;
  const cw = 12, ch = 7; // crate box (units)
  rect(ctx, x + 1, base, cw, 1, C.obsidian, 0.5); // floor shadow
  if (img && n) {
    const size = img.height / RES; // 11 units
    // the records behind, each peeking a little higher (back to front)
    for (let k = n - 1; k >= 1; k--) {
      const idx = (front + k) % n;
      const y = base - ch - size + 3 - k * 1.2;
      ctx.drawImage(img, idx * img.height, 0, img.height, img.height, snap(x + 0.5), snap(y), size, size);
      rect(ctx, x + 0.5, y, size, size, C.obsidian, 0.35 + k * 0.04);
      rect(ctx, x + 0.5, y, size, P, C.obsidian, 0.6);
    }
    const y0 = base - ch - size + 3;
    ctx.drawImage(img, (front % n) * img.height, 0, img.height, img.height, snap(x + 0.5), snap(y0), size, size);
    rect(ctx, x + 0.5, y0, size, P, C.parchment, 0.25);
  }
  // crate: slatted wood front
  rect(ctx, x, base - ch, cw, ch, C.border);
  rect(ctx, x, base - ch, cw, ch, C.amber, 0.4);
  rect(ctx, x, base - ch, cw, P, C.parchment, 0.3);
  rect(ctx, x, base - ch + 3, cw, P, C.obsidian, 0.55);
  rect(ctx, x, base - ch, P, ch, C.obsidian, 0.7);
  rect(ctx, x + cw - P, base - ch, P, ch, C.obsidian, 0.7);
  rect(ctx, x + 4, base - ch + 1, 4, 1, C.obsidian, 0.6); // hand hole
}

/** Daytime window: golden sky, a round sun and slow clouds (palette only). */
function paintDaySky(ctx: Ctx, t: number) {
  const { x: wx, y: wy, w: ww, h: wh } = WIN;
  rect(ctx, wx, wy, ww, wh, C.amber);
  rect(ctx, wx, wy, ww, 9, C.parchment, 0.35); // paler high up
  rect(ctx, wx, wy + wh - 6, ww, 6, C.sage, 0.55); // distant treeline
  for (let x = 0; x < ww; x += 3) rect(ctx, wx + x, wy + wh - 8 + ((x * 7) % 3), 2, 3, C.sage, 0.7);
  // sun with a soft halo
  ellipse(ctx, wx + 25, wy + 8, 6, 6, C.parchment, 0.35);
  ellipse(ctx, wx + 25, wy + 8, 4, 4, C.parchment);
  // clouds drift across and wrap around
  [[0, 5, 9], [17, 14, 7]].forEach(([off, cy, cw]) => {
    const cx = wx + ((off + t * 1.5) % (ww + cw)) - cw;
    const x0 = Math.max(wx, Math.round(cx)), x1 = Math.min(wx + ww, Math.round(cx + cw));
    if (x1 > x0) rect(ctx, x0, wy + cy, x1 - x0, 2, C.parchment, 0.9);
    const y0 = Math.max(wx, Math.round(cx + 2)), y1 = Math.min(wx + ww, Math.round(cx + cw - 2));
    if (y1 > y0) rect(ctx, y0, wy + cy - 1, y1 - y0, 1, C.parchment, 0.9);
  });
  // window frame cross drawn again on top
  rect(ctx, wx + ww / 2, wy, 1, wh, C.muted, 0.7);
  rect(ctx, wx, wy + wh / 2, ww, 1, C.muted, 0.7);
}

/** amal's turtle walking inside the terrarium (sprite faces left; mirrored when heading right). */
function paintTurtleSprite(ctx: Ctx, img: HTMLImageElement, t: number) {
  const w = img.width / RES, h = img.height / RES;
  const minX = 37, maxX = 74 - w; // stays clear of the glass
  const span = maxX - minX, speed = 2.2; // units per second
  const walk = span / speed, rest = 3;
  const cycle = (walk + rest) * 2;
  const k = t % cycle;
  let x: number, right: boolean, moving: boolean;
  if (k < rest) [x, right, moving] = [maxX, false, false];
  else if (k < rest + walk) [x, right, moving] = [maxX - (k - rest) * speed, false, true];
  else if (k < rest * 2 + walk) [x, right, moving] = [minX, true, false];
  else [x, right, moving] = [minX + (k - rest * 2 - walk) * speed, true, true];
  const bob = moving && Math.floor(t * 4) % 2 ? P : 0;
  const y = 83 - h - bob;
  rect(ctx, x + 2, 82.5, w - 4, 1, C.obsidian, 0.35); // shadow
  ctx.save();
  if (right) {
    ctx.translate(snap(x) * 2 + w, 0);
    ctx.scale(-1, 1);
  }
  ctx.drawImage(img, snap(x), snap(y), w, h);
  ctx.restore();
}

/** Desk chair centre (seat), shared with the avatar when sitting. */
export const CHAIR = { x: 165, y: 78 };

/**
 * Office chair seen from above. `angle` is in turns: 0 means the sitter faces the desk (up),
 * so the backrest is on the near side. The "under" part is base, seat and a far backrest;
 * "over" is a near backrest, drawn after the avatar so it hides their back.
 */
export function paintChair(ctx: Ctx, angle: number, part: "under" | "over") {
  const a = angle * Math.PI * 2;
  const fx = Math.sin(a), fy = -Math.cos(a); // the way the sitter faces
  const { x: cx, y: cy } = CHAIR;
  const back = { x: cx - fx * 8, y: cy - fy * 6 };
  const near = back.y > cy + 1;
  const drawBack = () => {
    const px0 = -fy, py0 = fx; // along the backrest
    for (let s = -7; s <= 7; s += P) rect(ctx, snap(back.x + px0 * s) - 0.5, snap(back.y + py0 * s * 0.75) - 1, 2, 3, C.obsidian);
    for (let s = -6.5; s <= 6.5; s += P) rect(ctx, snap(back.x + px0 * s), snap(back.y + py0 * s * 0.75) - 0.5, 1, 2, C.surface);
    for (let s = -6; s <= 6; s += 1) dot(ctx, back.x + px0 * s, back.y + py0 * s * 0.75 - 0.5, C.muted, 0.35);
  };
  if (part === "under") {
    // five-star base with casters, turning with the seat
    for (let i = 0; i < 5; i++) {
      const b = a + (i * Math.PI * 2) / 5 + 0.3;
      for (let r = 2; r <= 11; r += P) dot(ctx, cx + Math.sin(b) * r, cy + 3 - Math.cos(b) * r * 0.7, C.obsidian);
      rect(ctx, snap(cx + Math.sin(b) * 11) - 0.5, snap(cy + 3 - Math.cos(b) * 7.7) - 0.5, 1.5, 1.5, C.muted, 0.8);
    }
    if (!near) drawBack();
    // seat cushion
    box(ctx, cx - 8, cy - 6, 16, 12, C.border);
    rect(ctx, cx - 7, cy - 5, 14, 1, C.muted, 0.3);
    rect(ctx, cx - 7, cy - 0.5, 14, P, C.obsidian, 0.4);
    rect(ctx, cx - 0.5, cy - 5, P, 10, C.obsidian, 0.3);
    dither(ctx, cx - 7, cy + 2, 14, 3, C.obsidian, 0.3);
  } else if (near) drawBack();
}

export function paintAnimated(ctx: Ctx, s: FrameState) {
  const { t } = s;

  // Monitor screens and the glow they cast on the desk
  screenWork(ctx, 130, 26, t);
  screenPlay(ctx, 170, 26, t);


  paintCrate(ctx, s.crate);

  // Candle flame and warm pool of light
  const f = Math.floor(t * 8) % 3;
  rect(ctx, 206, 37 + (f === 0 ? 1 : 0), 1, 4 - (f === 0 ? 1 : 0), C.amber);
  px(ctx, 206 + (f === 2 ? 1 : 0), 36, C.parchment);


  // Window: day paints a warm golden sky with a sun and drifting clouds over the night sky
  if (s.day) paintDaySky(ctx, t);

  // Floor lamp: lit at night for a warm pool in the dark, off during the day
  if (!s.day) {
    rect(ctx, 52, 133, 12, 8, C.parchment, 0.3); // shade glowing
    rect(ctx, 52, 133, 12, 1, C.parchment);
  } else {
    rect(ctx, 52, 133, 12, 8, C.obsidian, 0.35);
  }

  // Amethyst geode glow
  const geo = 0.5 + 0.5 * Math.sin(t * 1.1);
  rect(ctx, 241, 6, 21, 18, C.amethyst, 0.05 + geo * 0.06);
  rect(ctx, 244, 9, 15, 13, C.amethyst, 0.04 + geo * 0.05);
  if (Math.floor(t * 1.5) % 4 === 0) px(ctx, 251, 9, C.parchment); // twinkle

  // Lilies: six-pointed blooms, amethyst-tipped petals, soft glow pulse
  FLOWERS.forEach(([x, y], i) => {
    const pulse = 0.5 + 0.5 * Math.sin(t * 1.4 + i);
    const r = s.bloom ? 3 : 2; // full bloom after exploring everything
    if (s.bloom) rect(ctx, x - 5, y - 5, 11, 11, C.amethyst, 0.04 + pulse * 0.05);
    rect(ctx, x - 2, y - 2, 5, 5, C.parchment, 0.06 + pulse * 0.07);
    // long petals up, down-left and down-right, short ones between
    for (let k = 1; k <= r; k++) {
      const tip = k === r ? C.amethyst : C.parchment;
      px(ctx, x, y - k, tip);
      px(ctx, x - k, y + k, tip);
      px(ctx, x + k, y + k, tip);
    }
    px(ctx, x - 1, y - 1, C.parchment);
    px(ctx, x + 1, y - 1, C.parchment);
    px(ctx, x, y + 1, C.parchment);
    px(ctx, x - 1, y, C.parchment, 0.8);
    px(ctx, x + 1, y, C.parchment, 0.8);
    px(ctx, x, y, C.amber); // stamen
    dot(ctx, x + 0.5, y - 1.5, C.amber, 0.9); // filaments
    dot(ctx, x - 1, y + 0.5, C.amethyst, 0.5);
    dot(ctx, x + 1.5, y + 0.5, C.amethyst, 0.5);
  });

  // Turtle: amal's sprite strolls back and forth in the tank, resting at each end
  if (ART.turtle) paintTurtleSprite(ctx, ART.turtle, t);
  else {
    const head = Math.sin(t * 0.8) > 0.2 ? 2 : 0;
    const tx = 50, ty = 77;
    [[-5, -3], [3, -3], [-5, 3], [3, 3]].forEach(([dx, dy]) => rect(ctx, tx + dx, ty + dy, 2, 2, C.sage, 0.8));
    rect(ctx, tx + 6, ty - 1, 2 + head, 3, C.sage, 0.9);
    px(ctx, tx + 7 + head, ty - 1, C.obsidian);
    outlinedEllipse(ctx, tx, ty, 5, 4, C.sage);
    rect(ctx, tx - 2, ty - 1, 2, 2, C.amber, 0.55);
    rect(ctx, tx + 1, ty - 1, 2, 2, C.amber, 0.55);
    rect(ctx, tx - 1, ty + 1, 2, 1, C.amber, 0.55);
    // shell scutes and a highlight
    rect(ctx, tx - 3, ty - 1.5, 6, P, C.obsidian, 0.5);
    rect(ctx, tx - 3, ty + 0.5, 6, P, C.obsidian, 0.5);
    rect(ctx, tx - 0.5, ty - 3, P, 6, C.obsidian, 0.4);
    dot(ctx, tx - 2, ty - 3, C.parchment, 0.6);
    dot(ctx, tx + 8 + head, ty - P, C.parchment, 0.8); // eye glint
  }

  // Record on the platter (spins faster while playing)
  ellipse(ctx, 254, 108, 10, 10, C.surface);
  ellipse(ctx, 254, 108, 8, 8, C.obsidian);
  ellipse(ctx, 254, 108, 6, 6, C.surface, 0.5);
  ellipse(ctx, 254, 108, 2, 2, C.amethyst);
  px(ctx, 254, 108, C.obsidian);
  const angle = t * (s.playing ? 5 : 0.3);
  px(ctx, 254 + Math.round(Math.cos(angle) * 7), 108 + Math.round(Math.sin(angle) * 7), C.muted);
  px(ctx, 254 + Math.round(Math.cos(angle) * 5), 108 + Math.round(Math.sin(angle) * 5), C.muted, 0.6);
  // Tonearm: resting, or on the record while playing
  rect(ctx, 267, 96, 3, 3, C.muted);
  if (s.playing) {
    for (let i = 0; i < 8; i++) px(ctx, 267 - i, 98 + i, C.muted);
  } else {
    rect(ctx, 268, 99, 1, 10, C.muted);
  }

  // Dust motes drifting through the room
  s.motes.forEach((m) => {
    const a = 0.25 + 0.25 * Math.sin(t * 0.9 + m.phase);
    dot(ctx, m.x, m.y, m.warm ? C.amber : C.parchment, a + 0.2);
  });
}

export function paintCatSprite(ctx: Ctx, s: FrameState) {
  const { t, cat } = s;
  if (cat.awake) {
    paintAwakeCat(ctx, cat, t);
    return;
  }
  // Sleeping cat, curled up on the rug (breathing)
  const breath = Math.sin(t * 1.6) > 0 ? 1 : 0;
  if (ART.cat) {
    const img = ART.cat;
    const w = img.width / RES, h = img.height / RES;
    const x = Math.round(cat.x) - w / 2, y = Math.round(cat.y) - h - 1;
    ellipse(ctx, cat.x, cat.y - 1.5, w / 2 + 1, 2.5, C.obsidian, 0.45); // shadow
    const split = Math.floor(img.height / 2); // the back rises a pixel when breathing in
    ctx.drawImage(img, 0, 0, img.width, split, x, y - breath * P, w, split / RES);
    ctx.drawImage(img, 0, split, img.width, img.height - split, x, y + split / RES, w, h - split / RES);
    return;
  }
  const cx = Math.round(cat.x), cy = Math.round(cat.y) - 7;
  ellipse(ctx, cx - 2, cy + 5, 12, 4, C.obsidian, 0.45); // shadow
  // tail wrapping round the front
  rect(ctx, cx - 6, cy + 6 + breath, 12, 2, C.obsidian);
  rect(ctx, cx - 5, cy + 6 + breath, 10, 1, C.muted);
  outlinedEllipse(ctx, cx, cy, 9, 5 + breath, C.muted);
  rect(ctx, cx - 3, cy - 4 - breath, 1, 6, C.border, 0.6);
  rect(ctx, cx + 1, cy - 4 - breath, 1, 7, C.border, 0.6);
  rect(ctx, cx + 5, cy - 3 - breath, 1, 5, C.border, 0.6);
  // head tucked on the left
  outlinedEllipse(ctx, cx - 9, cy, 4, 3, C.muted);
  rect(ctx, cx - 13, cy - 4, 2, 2, C.muted);
  rect(ctx, cx - 8, cy - 4, 2, 2, C.muted);
  px(ctx, cx - 13, cy - 5, C.obsidian);
  px(ctx, cx - 7, cy - 5, C.obsidian);
  rect(ctx, cx - 12, cy, 2, 1, C.border);
  rect(ctx, cx - 8, cy, 2, 1, C.border);
  // fine fur, whiskers, nose, inner ears
  for (let i = 0; i < 6; i++) dot(ctx, cx - 6 + i * 2.5, cy - 4.5 - breath + (i % 2) * P, C.parchment, 0.35);
  rect(ctx, cx - 16, cy + 0.5, 2.5, P, C.parchment, 0.6);
  rect(ctx, cx - 16, cy + 1.5, 2.5, P, C.parchment, 0.5);
  dot(ctx, cx - 10.5, cy + 1, C.amethyst);
  dot(ctx, cx - 12.5, cy - 3.5, C.amethyst, 0.6);
  dot(ctx, cx - 7.5, cy - 3.5, C.amethyst, 0.6);
  dither(ctx, cx - 2, cy + 1, 10, 4 + breath, C.obsidian, 0.3);
}

/** Awake cat, sitting or trotting, seen from the 3/4 angle. */
function paintAwakeCat(ctx: Ctx, cat: CatState, t: number) {
  const x = Math.round(cat.x), y = Math.round(cat.y);
  const FUR = ART.cat ? C.border : C.muted; // black cat when amal's sprite is used
  const dir = cat.facingLeft ? -1 : 1;
  const hop = cat.moving && Math.floor(t * 10) % 2 === 0 ? 1 : 0;
  ellipse(ctx, x, y, 6, 2, C.obsidian, 0.45);
  // tail (swishes)
  const swish = Math.round(Math.sin(t * 4) * 2);
  rect(ctx, x - dir * 7, y - 6 + swish, 2, 5 - swish, C.obsidian);
  rect(ctx, x - dir * 7, y - 5 + swish, 1, 4 - swish, FUR);
  // body
  rect(ctx, x - 6, y - 8 - hop, 12, 8, C.obsidian);
  rect(ctx, x - 5, y - 7 - hop, 10, 6, FUR);
  rect(ctx, x - 2, y - 7 - hop, 1, 4, C.obsidian, 0.6);
  rect(ctx, x + 1, y - 7 - hop, 1, 4, C.obsidian, 0.6);
  // head
  const hx = x + dir * 4;
  rect(ctx, hx - 4, y - 14 - hop, 8, 7, C.obsidian);
  rect(ctx, hx - 3, y - 13 - hop, 6, 5, FUR);
  px(ctx, hx - 3, y - 15 - hop, C.obsidian);
  px(ctx, hx + 2, y - 15 - hop, C.obsidian);
  px(ctx, hx - 3, y - 14 - hop, FUR);
  px(ctx, hx + 2, y - 14 - hop, FUR);
  // eyes: amber, blinking now and then
  if (Math.floor(t * 2) % 7 !== 0) {
    px(ctx, hx - 2 + (dir > 0 ? 1 : 0), y - 11 - hop, C.amber);
    px(ctx, hx + 1 + (dir > 0 ? 1 : 0), y - 11 - hop, C.amber);
  }
}

/** Moves the awake cat after the avatar, keeping a little distance. */
export function stepCat(s: FrameState, target: { x: number; y: number }, dt: number) {
  const cat = s.cat;
  if (!cat.awake) return;
  const tx = target.x + (cat.x < target.x ? -12 : 12);
  const ty = target.y + 2;
  const dx = tx - cat.x, dy = ty - cat.y;
  const dist = Math.hypot(dx, dy);
  cat.moving = dist > 3;
  if (cat.moving) {
    const v = Math.min(dist, 46 * dt);
    cat.x += (dx / dist) * v;
    cat.y += (dy / dist) * v;
    if (Math.abs(dx) > 1) cat.facingLeft = dx < 0;
  }
}

/** Sparkle burst for the exploration reward. */
export function burstSparkles(s: FrameState) {
  FLOWERS.forEach(([x, y]) => {
    for (let i = 0; i < 4; i++) {
      s.particles.push({ x, y, vy: -6 - Math.random() * 10, vx: (Math.random() - 0.5) * 16, life: 1.2 + Math.random(), kind: "spark" });
    }
  });
}

export function paintParticles(ctx: Ctx, s: FrameState) {
  // Purr hearts / music notes
  s.particles.forEach((p) => {
    const a = Math.min(1, p.life);
    if (p.kind === "purr") {
      px(ctx, p.x, p.y, C.amethyst, a);
      px(ctx, p.x + 2, p.y, C.amethyst, a);
      rect(ctx, p.x, p.y + 1, 3, 1, C.amethyst, a);
      px(ctx, p.x + 1, p.y + 2, C.amethyst, a);
    } else if (p.kind === "spark") {
      px(ctx, p.x, p.y, Math.floor(p.life * 6) % 2 ? C.amber : C.parchment, a);
    } else {
      rect(ctx, p.x + 2, p.y - 3, 1, 4, C.amber, a);
      rect(ctx, p.x, p.y, 2, 2, C.amber, a);
      px(ctx, p.x + 3, p.y - 3, C.amber, a);
    }
  });
}

/** Where music notes rise from while the turntable plays. */
export const NOTE_ORIGIN = { x: 274, y: 104 };

export function stepSimulation(s: FrameState, dt: number) {
  s.motes.forEach((m) => {
    m.x += (m.vx + Math.sin(s.t * 0.5 + m.phase) * 1.5) * dt;
    m.y += m.vy * dt;
    if (m.y < ROOM.y0) m.y = ROOM.y1 - 1;
    if (m.x < ROOM.x0) m.x = ROOM.x1 - 1;
    if (m.x >= ROOM.x1) m.x = ROOM.x0;
  });
  s.particles.forEach((p) => {
    p.y += p.vy * dt;
    if (p.vx) p.x += p.vx * dt;
    p.life -= dt * 0.6;
  });
  s.particles = s.particles.filter((p) => p.life > 0);
}

/* ---------------------------- hover frame --------------------------- */

/** Crisp 1px amethyst corner brackets around a hotspot. */
export function paintHotspotOutline(ctx: Ctx, r: PixelRect, t: number) {
  const len = 5;
  const inset = Math.sin(t * 4) > 0 ? 0 : 1;
  const x0 = r.x + inset, y0 = r.y + inset;
  const x1 = r.x + r.w - 1 - inset, y1 = r.y + r.h - 1 - inset;
  const c = C.amethyst;
  rect(ctx, x0, y0, len, 1, c); rect(ctx, x0, y0, 1, len, c);
  rect(ctx, x1 - len + 1, y0, len, 1, c); rect(ctx, x1, y0, 1, len, c);
  rect(ctx, x0, y1, len, 1, c); rect(ctx, x0, y1 - len + 1, 1, len, c);
  rect(ctx, x1 - len + 1, y1, len, 1, c); rect(ctx, x1, y1 - len + 1, 1, len, c);
  rect(ctx, r.x, r.y, r.w, r.h, c, 0.06);
}

/* ------------------------------ lighting ------------------------------ */
/*
 * A light map over the room: darkness everywhere, with stepped pools of light
 * cut out around each source (crisp bands, no blur), then a tint of the
 * source's colour. Drawn last, so the avatar and the cat are lit too.
 */
let lightMap: HTMLCanvasElement | null = null;

/** Filled ellipse drawn row by row at real-pixel resolution (crisp edges). */
function pixEllipse(c: Ctx, cx: number, cy: number, rx: number, ry: number) {
  const top = Math.round((cy - ry) * RES), bottom = Math.round((cy + ry) * RES);
  for (let gy = top; gy < bottom; gy++) {
    const dy = (gy + 0.5) / RES - cy;
    const half = rx * Math.sqrt(Math.max(0, 1 - (dy * dy) / (ry * ry)));
    if (half <= 0) continue;
    const l = Math.round((cx - half) * RES), r = Math.round((cx + half) * RES);
    c.fillRect(l / RES, gy / RES, (r - l) / RES, P);
  }
}

interface Light {
  x: number;
  y: number;
  rx: number;
  ry: number;
  /** 0..1: how much darkness it removes at its centre. */
  power: number;
  color: string;
  /** Strength of the coloured tint. */
  tint: number;
}

function lightsFor(s: FrameState, player: { x: number; y: number }): Light[] {
  const f = Math.floor(s.t * 8) % 3;
  const lights: Light[] = [
    // the two monitors wash the desk and the floor in front of it
    { x: 165, y: 56, rx: 70, ry: 34, power: 0.8, color: C.amethyst, tint: 0.22 },
    ...[[128, 24], [168, 24]].map(([mx, my]) => ({ x: mx + 17, y: my + 11, rx: 20, ry: 13, power: 1, color: C.amethyst, tint: 0.02 })),
    // candle on the desk: small, warm, flickering
    { x: 206, y: 42, rx: 26 + f, ry: 17 + f * 0.5, power: 0.95, color: C.amber, tint: 0.3 },
    // geode on the shelf
    { x: 251, y: 16, rx: 20, ry: 14, power: 0.7, color: C.amethyst, tint: 0.25 },
    // the window itself and a little of the wall around it
    { x: WIN.x + WIN.w / 2, y: WIN.y + WIN.h / 2, rx: WIN.w / 2 + 6, ry: WIN.h / 2 + 4, power: 0.6, color: C.parchment, tint: 0.03 },
    // a faint glow around the avatar, so you never lose yourself in the dark
    { x: player.x, y: player.y - 10, rx: 18, ry: 15, power: 0.35, color: C.parchment, tint: 0.02 },
  ];
  if (s.day) {
    // sunlight pours in through the window and spills across the floor
    lights.push({ x: WIN.x + WIN.w / 2 + 14, y: 110, rx: 150, ry: 85, power: 1, color: C.amber, tint: 0.12 });
    lights.push({ x: WIN.x + WIN.w / 2, y: WIN.y + WIN.h / 2, rx: WIN.w, ry: WIN.h, power: 1, color: C.parchment, tint: 0.06 });
  } else {
    // night: the lamp throws a small warm pool in its corner
    const breathe = Math.sin(s.t * 2.1) * 1;
    lights.push({ x: 60, y: 142, rx: 34 + breathe, ry: 20 + breathe, power: 0.9, color: C.amber, tint: 0.25 });
  }
  return lights;
}

export function paintLighting(ctx: Ctx, s: FrameState, player: { x: number; y: number }) {
  if (typeof document === "undefined") return;
  if (!lightMap) {
    lightMap = document.createElement("canvas");
    lightMap.width = W * RES;
    lightMap.height = H * RES;
  }
  const l = lightMap.getContext("2d");
  if (!l) return;
  l.setTransform(RES, 0, 0, RES, 0, 0);
  l.globalCompositeOperation = "source-over";
  l.clearRect(0, 0, W, H);
  l.globalAlpha = s.day ? 0.12 : 0.6; // night: deep darkness; day: bright
  l.fillStyle = C.obsidian;
  l.fillRect(ROOM.x0 - 3, ROOM.y0 - 3, ROOM.x1 - ROOM.x0 + 6, ROOM.y1 - ROOM.y0 + 6);
  // deeper shadow creeping in from the walls
  l.globalAlpha = s.day ? 0.05 : 0.25;
  l.fillRect(ROOM.x0, ROOM.y0, 14, ROOM.y1 - ROOM.y0);
  l.fillRect(ROOM.x1 - 14, ROOM.y0, 14, ROOM.y1 - ROOM.y0);
  l.fillRect(ROOM.x0, ROOM.y1 - 12, ROOM.x1 - ROOM.x0, 12);

  const lights = lightsFor(s, player);
  // cut stepped pools out of the darkness
  l.globalCompositeOperation = "destination-out";
  l.fillStyle = "#000";
  lights.forEach((li) => {
    for (let k = 0; k < 4; k++) {
      const scale = 1 - k * 0.22;
      l.globalAlpha = li.power * 0.3;
      pixEllipse(l, li.x, li.y, li.rx * scale, li.ry * scale);
    }
  });
  // moonlight (or sunlight by day): a slanted beam from the window across the floor
  l.globalAlpha = s.day ? 0.5 : 0.22;
  for (let row = 0; row < 56; row += P) {
    const left = WIN.x - 2 + row * 0.35, width = WIN.w + 4 + row * 0.3;
    if (row > 40) l.globalAlpha = s.day ? 0.3 : 0.12;
    l.fillRect(snap(left), WALL_Y + row, snap(width), P);
  }
  l.globalCompositeOperation = "source-over";
  l.globalAlpha = 1;
  ctx.drawImage(lightMap, 0, 0, W, H);

  // coloured light: the same bands, tinted (kept inside the room)
  ctx.save();
  ctx.beginPath();
  ctx.rect(ROOM.x0, ROOM.y0, ROOM.x1 - ROOM.x0, ROOM.y1 - ROOM.y0);
  ctx.clip();
  lights.forEach((li) => {
    ctx.fillStyle = li.color;
    for (let k = 0; k < 3; k++) {
      ctx.globalAlpha = li.tint / 3;
      pixEllipse(ctx, li.x, li.y, li.rx * (0.8 - k * 0.22), li.ry * (0.8 - k * 0.22));
    }
  });
  ctx.globalAlpha = s.day ? 0.07 : 0.035;
  ctx.fillStyle = s.day ? C.amber : C.parchment;
  for (let row = 0; row < 56; row += P) ctx.fillRect(snap(WIN.x - 2 + row * 0.35), WALL_Y + row, snap(WIN.w + 4 + row * 0.3), P);
  ctx.globalAlpha = 1;
  ctx.restore();
}
