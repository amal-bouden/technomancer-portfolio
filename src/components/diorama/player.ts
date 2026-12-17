/**
 * Playable avatar: movement, jumping, collisions and drawing.
 *
 * Coordinates are the avatar's feet in the 320x180 logical space. Jumping is a
 * hop in height (z): the shadow stays on the floor while the sprite rises, and
 * low obstacles (the cat) can be hopped over.
 */
import { PALETTE as C } from "@/lib/palette";
import type { AvatarConfig, PixelRect } from "@/data/portfolio";
import { RES, rect, px } from "./painters";

export type Facing = "down" | "left" | "right" | "up";

export interface PlayerState {
  x: number;
  y: number;
  z: number;
  vz: number;
  facing: Facing;
  walkT: number;
  moving: boolean;
}

export interface InputState {
  up: boolean;
  down: boolean;
  left: boolean;
  right: boolean;
  jump: boolean;
}

/** Walkable floor for the avatar's feet. */
const FLOOR: PixelRect = { x: 30, y: 50, w: 262, h: 120 };

/** Furniture footprints the avatar can't walk through. */
const SOLIDS: readonly Solid[] = [
  { x: 26.5, y: 47, w: 24, h: 6 }, // shelf corner under the frames
  { x: 27, y: 147, w: 20, h: 16 }, // boots and backpack
  { x: 236, y: 128, w: 24, h: 17 }, // album leaning on the cabinet
  { x: 30, y: 60, w: 50, h: 34 }, // terrarium
  { x: 118, y: 40, w: 94, h: 28 }, // desk
  { x: 154, y: 70, w: 22, h: 18 }, // chair
  { x: 234, y: 92, w: 54, h: 36 }, // record cabinet
  { x: 274, y: 150, w: 18, h: 16 }, // floor plant
  { x: 261, y: 144, w: 12, h: 6 }, // record crate
  { x: 54, y: 160, w: 8, h: 6 }, // lamp base
];

/** Footprint of the sleeping cat (feet position at CAT_HOME); low enough to hop over. */
export function sleepingCatSolid(home: { x: number; y: number }): Solid {
  return { x: home.x - 12, y: home.y - 12, w: 24, h: 12, low: true };
}

const SPEED = 52; // px per second
const JUMP_V = 85;
const GRAVITY = 260;
const FOOT = { w: 8, h: 4 }; // feet collision box

export function createPlayer(spawn: { x: number; y: number }): PlayerState {
  return { ...spawn, z: 0, vz: 0, facing: "down", walkT: 0, moving: false };
}

export interface Solid extends PixelRect {
  /** Low obstacles can be cleared while jumping. */
  low?: boolean;
}

function blocked(x: number, y: number, z: number, extra: readonly Solid[] = []) {
  const fx = x - FOOT.w / 2, fy = y - FOOT.h;
  if (fx < FLOOR.x || fy < FLOOR.y || fx + FOOT.w > FLOOR.x + FLOOR.w || y > FLOOR.y + FLOOR.h) return true;
  return [...SOLIDS, ...extra].some(
    (s) => !(s.low && z > 3) && fx < s.x + s.w && fx + FOOT.w > s.x && fy < s.y + s.h && fy + FOOT.h > s.y,
  );
}

export function stepPlayer(p: PlayerState, input: InputState, dt: number, extra: readonly Solid[] = []) {
  let dx = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  let dy = (input.down ? 1 : 0) - (input.up ? 1 : 0);
  if (dx && dy) {
    dx *= Math.SQRT1_2;
    dy *= Math.SQRT1_2;
  }
  p.moving = dx !== 0 || dy !== 0;
  if (p.moving) {
    if (Math.abs(dx) > Math.abs(dy)) p.facing = dx > 0 ? "right" : "left";
    else p.facing = dy > 0 ? "down" : "up";
    p.walkT += dt;
  } else {
    p.walkT = 0;
  }

  // Move each axis separately so the avatar slides along furniture.
  const nx = p.x + dx * SPEED * dt;
  if (!blocked(nx, p.y, p.z, extra)) p.x = nx;
  const ny = p.y + dy * SPEED * dt;
  if (!blocked(p.x, ny, p.z, extra)) p.y = ny;

  // Jump
  if (input.jump && p.z === 0) p.vz = JUMP_V;
  input.jump = false;
  if (p.z > 0 || p.vz > 0) {
    p.vz -= GRAVITY * dt;
    p.z = Math.max(0, p.z + p.vz * dt);
    if (p.z === 0) {
      p.vz = 0;
      // Landed on something low (e.g. the cat): nudge down to free space.
      while (blocked(p.x, p.y, 0, extra) && p.y < FLOOR.y + FLOOR.h) p.y += 1;
    }
  }
}

/** The closest hotspot whose area the avatar's feet are in or next to (nearest wins when areas overlap). */
export function nearbyHotspot<T extends { rect: PixelRect }>(p: PlayerState, spots: readonly T[], reach = 8) {
  let best: T | undefined;
  let bestD = Infinity;
  for (const s of spots) {
    const r = s.rect;
    if (!(p.x > r.x - reach && p.x < r.x + r.w + reach && p.y > r.y - reach && p.y < r.y + r.h + reach)) continue;
    const dx = Math.max(r.x - p.x, 0, p.x - (r.x + r.w));
    const dy = Math.max(r.y - p.y, 0, p.y - (r.y + r.h));
    const d = dx * dx + dy * dy;
    if (d < bestD) {
      bestD = d;
      best = s;
    }
  }
  return best;
}

/* ------------------------------ drawing ----------------------------- */

const FACING_ROW: Record<Facing, number> = { down: 0, left: 1, right: 2, up: 3 };

export function drawPlayer(
  ctx: CanvasRenderingContext2D,
  p: PlayerState,
  avatar: AvatarConfig,
  sheet: HTMLImageElement | null,
  /** Show a "!" above the head (something to interact with nearby). */
  alert = false,
  t = 0,
  /** Sitting on the chair: no shadow, legs hidden by the seat. */
  seated = false,
) {
  const x = Math.round(p.x), y = Math.round(p.y), z = Math.round(p.z);
  if (alert) {
    const headTop = y - (sheet ? avatar.frameH / RES : 15) - z;
    const bob = Math.floor(t * 3) % 2;
    rect(ctx, x - 1, headTop - 9 - bob, 3, 6, C.obsidian);
    rect(ctx, x, headTop - 8 - bob, 1, 3, C.amber);
    px(ctx, x, headTop - 4 - bob, C.amber);
  }

  if (seated && sheet) {
    const { frameW: fw, frameH: fh } = avatar;
    const keep = Math.round(fh * 0.74); // head and body; the legs fold away under the desk
    const uw = fw / RES, uh = keep / RES;
    ctx.drawImage(sheet, 0, FACING_ROW[p.facing] * fh, fw, keep, x - uw / 2, y - uh, uw, uh);
    return;
  }

  // Shadow stays on the floor and shrinks while airborne
  const sw = z > 6 ? 3 : 4;
  rect(ctx, x - sw, y - 1, sw * 2, 2, C.obsidian, 0.55);

  const frame = p.moving ? 1 + (Math.floor(p.walkT * 8) % (avatar.walkFrames)) : 0;

  if (sheet) {
    const { frameW: fw, frameH: fh } = avatar;
    // Frames are authored in real pixels (640x360 scale): draw them at 1/RES units each.
    const uw = fw / RES, uh = fh / RES;
    ctx.drawImage(sheet, frame * fw, FACING_ROW[p.facing] * fh, fw, fh, x - uw / 2, y - uh - z, uw, uh);
    return;
  }

  // Neutral placeholder figure (10x15), replace with your sprite sheet.
  const top = y - 15 - z;
  const left = x - 5;
  const step = p.moving ? Math.floor(p.walkT * 8) % 2 : -1;
  // outline + body
  rect(ctx, left, top, 10, 15, C.obsidian);
  rect(ctx, left + 1, top + 1, 8, 6, C.muted); // head
  rect(ctx, left + 1, top + 7, 8, 5, C.amethyst, 0.85); // body
  // legs
  rect(ctx, left + 2, top + 12, 2, step === 0 ? 2 : 3, C.muted);
  rect(ctx, left + 6, top + 12, 2, step === 1 ? 2 : 3, C.muted);
  // face direction
  if (p.facing === "down") {
    px(ctx, left + 3, top + 4, C.obsidian);
    px(ctx, left + 6, top + 4, C.obsidian);
  } else if (p.facing === "left") {
    px(ctx, left + 2, top + 4, C.obsidian);
  } else if (p.facing === "right") {
    px(ctx, left + 7, top + 4, C.obsidian);
  }
}
