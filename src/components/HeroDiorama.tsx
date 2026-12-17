"use client";

import { createPortal } from "react-dom";
import { useCallback, useEffect, useRef, useState, type KeyboardEvent } from "react";
import type { DecorArtId, DialogueScript, DioramaConfig, DioramaHotspot } from "@/data/portfolio";
import { useContent } from "@/data/ContentContext";
import { PLAY_STUDY_EVENT } from "@/lib/events";
import { THEME_EVENT, getTheme, toggleTheme, type Theme } from "@/lib/theme";
import { startAmbience, type Ambience } from "./diorama/ambience";
import DialogueBox, { type DialogueState } from "./diorama/DialogueBox";
import RecordCrate from "./diorama/RecordCrate";
import { AchievementToast, LoadingDisk, SystemPopup, TitleScreen, WorldPanels, type PopupId, type WorldPanel } from "./diorama/WorldMenus";
import {
  CAT_HOME,
  H,
  NOTE_ORIGIN,
  RES,
  ROOM_VIEW,
  STATIC_PAINTERS,
  W,
  burstSparkles,
  createFrameState,
  paintAnimated,
  setDecorArt,
  type DecorArt,
  paintCatSprite,
  paintChair,
  CHAIR,
  paintHotspotOutline,
  paintLighting,
  paintParticles,
  stepCat,
  stepSimulation,
  type FrameState,
} from "./diorama/painters";
import {
  createPlayer,
  drawPlayer,
  nearbyHotspot,
  sleepingCatSolid,
  stepPlayer,
  type InputState,
  type PlayerState,
} from "./diorama/player";

interface HeroDioramaProps {
  config: DioramaConfig;
}

const STORAGE_KEY = "technomancer:discovered";
const SECRET = ["ArrowUp", "ArrowUp", "ArrowDown", "ArrowDown", "ArrowLeft", "ArrowRight", "ArrowLeft", "ArrowRight", "b", "a"];
const CAT_SOLID = [sleepingCatSolid(CAT_HOME)];

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

/** Builds the static backdrop: PNG layers where provided, procedural art otherwise. */
async function buildStaticLayer(config: DioramaConfig): Promise<HTMLCanvasElement> {
  const canvas = document.createElement("canvas");
  canvas.width = W * RES;
  canvas.height = H * RES;
  const ctx = canvas.getContext("2d");
  if (!ctx) return canvas;
  ctx.imageSmoothingEnabled = false;
  ctx.setTransform(RES, 0, 0, RES, 0, 0); // painters work in 320x180 units

  const artEntries = Object.entries(config.art) as [DecorArtId, string][];
  const artImages = await Promise.all(artEntries.map(([, src]) => loadImage(src)));
  const decor: DecorArt = {};
  artEntries.forEach(([id], i) => {
    const img = artImages[i];
    if (img) decor[id] = img;
  });
  setDecorArt(decor);

  const images = await Promise.all(
    config.layers.map((layer) => (layer.src ? loadImage(layer.src) : Promise.resolve(null))),
  );
  config.layers.forEach((layer, i) => {
    const img = images[i];
    if (img) ctx.drawImage(img, 0, 0, W, H);
    else STATIC_PAINTERS[layer.id](ctx);
  });
  return canvas;
}

const KEYMAP: Record<string, keyof Omit<InputState, "jump">> = {
  ArrowUp: "up",
  ArrowDown: "down",
  ArrowLeft: "left",
  ArrowRight: "right",
  w: "up",
  s: "down",
  a: "left",
  d: "right",
};

type Via = "game" | "pointer";

export default function HeroDiorama({ config }: HeroDioramaProps) {
  const {
    c: { ui, profile },
  } = useContent();
  const stageRef = useRef<HTMLDivElement>(null);
  const worldRef = useRef<HTMLDivElement>(null);
  const cameraRef = useRef({ x: -1, y: 0, scale: 1 });
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const staticRef = useRef<HTMLCanvasElement | null>(null);
  const sheetRef = useRef<HTMLImageElement | null>(null);
  const frameRef = useRef<FrameState>(createFrameState());
  const playerRef = useRef<PlayerState>(createPlayer(config.avatar.spawn));
  const inputRef = useRef<InputState>({ up: false, down: false, left: false, right: false, jump: false });
  const activeRef = useRef<string | null>(null);
  const nearbyRef = useRef<string | null>(null);
  const gameOnRef = useRef(false);
  const dialogueOpenRef = useRef(false);
  const lineDoneRef = useRef(true);
  const queueRef = useRef<DialogueState[]>([]);
  const completedRef = useRef(false);
  const ambienceRef = useRef<Ambience | null>(null);
  const drawRef = useRef<() => void>(() => {});
  const syncLoopRef = useRef<() => void>(() => {});

  const [scale, setScale] = useState(0);
  const [viewport, setViewport] = useState({ w: 0, h: 0 });
  const [hovered, setHovered] = useState<string | null>(null);
  const [nearby, setNearby] = useState<string | null>(null);
  const [pinned, setPinned] = useState<string | null>(null);
  const [playing, setPlaying] = useState(false);
  const [gameOn, setGameOn] = useState(false);
  /** title: the start screen; game: inside the world; page: the plain recruiter page. */
  const [mode, setMode] = useState<"title" | "game" | "page">("title");
  /* VHS tracking glitch on every switch between the world and the page (not with reduced motion). */
  const [glitch, setGlitch] = useState<{ n: number; label: string } | null>(null);
  const prevModeRef = useRef(mode);
  useEffect(() => {
    const prev = prevModeRef.current;
    prevModeRef.current = mode;
    if (prev === mode || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const label = mode === "page" ? ui.world.osd.toPage : ui.world.osd.toWorld;
    setGlitch((g) => ({ n: (g?.n ?? 0) + 1, label }));
  }, [mode]);
  const modeRef = useRef(mode);
  const [panel, setPanel] = useState<WorldPanel | null>(null);
  /* Joke system pop-ups: each shows at most once per visit. */
  const [popup, setPopup] = useState<PopupId | null>(null);
  /** Record crate window: open, and which record is at the front. */
  const [crateOpen, setCrateOpen] = useState(false);
  const [record, setRecord] = useState(0);
  const popupSeenRef = useRef(new Set<PopupId>());
  const jumpsRef = useRef(0);
  const showPopup = useCallback((id: PopupId) => {
    if (popupSeenRef.current.has(id)) return;
    popupSeenRef.current.add(id);
    for (const k of Object.keys(inputRef.current) as (keyof typeof inputRef.current)[]) inputRef.current[k] = false;
    setPopup(id);
  }, []);
  // Idle in the world for a while: the "processing" pop-up.
  const lastActRef = useRef(0);
  useEffect(() => {
    if (mode !== "game" || panel || popup) return;
    lastActRef.current = Date.now();
    const id = window.setInterval(() => {
      if (Date.now() - lastActRef.current > 45_000 && !dialogueOpenRef.current) showPopup("idle");
    }, 3000);
    const bump = () => (lastActRef.current = Date.now());
    window.addEventListener("pointerdown", bump);
    return () => {
      window.clearInterval(id);
      window.removeEventListener("pointerdown", bump);
    };
  }, [mode, panel, popup, showPopup]);
  const firstPopupRef = useRef(true);
  const closePopup = useCallback(() => {
    setPopup(null);
    if (firstPopupRef.current) {
      firstPopupRef.current = false;
      const text = ui.world.achievements.popup;
      if (text) setToasts((t) => [...t, text]);
    }
    stageRef.current?.focus({ preventScroll: true });
  }, []);
  useEffect(() => {
    modeRef.current = mode;
  }, [mode]);
  const [dialogue, setDialogue] = useState<DialogueState | null>(null);
  const [skipToken, setSkipToken] = useState(0);
  const [discovered, setDiscovered] = useState<ReadonlySet<string>>(() => new Set());
  const [reducedMotion, setReducedMotion] = useState(false);
  const [day, setDay] = useState(false);
  /* ---- the desk chair: sit, spin (turns, turns/s), count spins for the dizzy joke ---- */
  const seatRef = useRef({ on: false, angle: 0, vel: 0, turns: 0 });
  const [seated, setSeated] = useState(false);
  const [portalHost, setPortalHost] = useState<HTMLElement | null>(null);

  useEffect(() => setPortalHost(document.body), []);

  const active = dialogue ? null : (hovered ?? nearby ?? pinned);
  const activeSpot = config.hotspots.find((h) => h.id === active) ?? null;
  const total = config.hotspots.length;

  /* ---- draw one frame from current refs ---- */
  const draw = useCallback(() => {
    const ctx = canvasRef.current?.getContext("2d");
    if (!ctx) return;
    ctx.imageSmoothingEnabled = false;
    ctx.setTransform(RES, 0, 0, RES, 0, 0);
    if (staticRef.current) ctx.drawImage(staticRef.current, 0, 0, W, H);
    const s = frameRef.current;
    const p = playerRef.current;
    paintAnimated(ctx, s);
    const seat = seatRef.current;
    if (!seat.on) {
      paintChair(ctx, seat.angle, "under");
      paintChair(ctx, seat.angle, "over");
    }
    // Depth-sort the avatar against the cat (the only free-standing sprite it can pass).
    const player = () => {
      if (seat.on) paintChair(ctx, seat.angle, "under");
      drawPlayer(
        ctx,
        p,
        config.avatar,
        sheetRef.current,
        gameOnRef.current && !dialogueOpenRef.current && nearbyRef.current !== null && !seat.on,
        s.t,
        seat.on,
      );
      if (seat.on) {
        paintChair(ctx, seat.angle, "over");
        // spinning fast: little stars circle the head
        if (Math.abs(seat.vel) > 1.2) {
          for (let i = 0; i < 3; i++) {
            const b = s.t * 6 + (i * Math.PI * 2) / 3;
            ctx.fillStyle = i ? "#E0AF68" : "#EDEAE4";
            ctx.fillRect(Math.round((p.x + Math.cos(b) * 6) * 2) / 2, Math.round((p.y - 16 + Math.sin(b) * 2) * 2) / 2, 1, 1);
          }
        }
      }
    };
    if (p.y < s.cat.y) {
      player();
      paintCatSprite(ctx, s);
    } else {
      paintCatSprite(ctx, s);
      player();
    }
    paintParticles(ctx, s);
    paintLighting(ctx, s, p);
    const spot = config.hotspots.find((h) => h.id === activeRef.current);
    if (spot) paintHotspotOutline(ctx, spot.rect, s.t);
  }, [config.hotspots, config.avatar]);

  useEffect(() => {
    drawRef.current = draw;
  }, [draw]);

  useEffect(() => {
    activeRef.current = active;
    frameRef.current.playing = playing;
    drawRef.current();
  }, [active, playing]);

  useEffect(() => {
    document.documentElement.toggleAttribute("data-exploring", mode !== "page");
  }, [mode]);

  // Arriving with a section link (e.g. /#projects from a case study): open the CV page there.
  useEffect(() => {
    const target = window.location.hash.slice(1);
    if (!target || !document.getElementById(target)) return;
    setMode("page");
    requestAnimationFrame(() => document.getElementById(target)?.scrollIntoView());
  }, []);

  useEffect(() => {
    gameOnRef.current = gameOn;
    if (!gameOn) {
      Object.assign(inputRef.current, { up: false, down: false, left: false, right: false, jump: false });
      nearbyRef.current = null;
      setNearby(null);
    }
    syncLoopRef.current();
  }, [gameOn]);

  /* ---- dialogue (state mirrored in a ref so handlers never run side effects inside updaters) ---- */
  const dialogueRef = useRef<DialogueState | null>(null);
  const showDialogue = useCallback((d: DialogueState | null) => {
    dialogueRef.current = d;
    dialogueOpenRef.current = d !== null;
    lineDoneRef.current = false;
    if (d) Object.assign(inputRef.current, { up: false, down: false, left: false, right: false, jump: false });
    setDialogue(d);
  }, []);

  const openDialogue = useCallback(
    (script: DialogueScript, onDone?: () => void) => {
      const next: DialogueState = { speaker: script.speaker, lines: script.lines, index: 0, onDone };
      if (dialogueRef.current) queueRef.current.push(next);
      else showDialogue(next);
    },
    [showDialogue],
  );

  const closeDialogue = useCallback(
    (runDone: boolean) => {
      const d = dialogueRef.current;
      if (!d) return;
      showDialogue(queueRef.current.shift() ?? null);
      if (runDone) d.onDone?.();
    },
    [showDialogue],
  );

  const advanceDialogue = useCallback(() => {
    const d = dialogueRef.current;
    if (!d) return;
    if (!lineDoneRef.current) {
      setSkipToken((n) => n + 1);
      return;
    }
    if (d.index < d.lines.length - 1) showDialogue({ ...d, index: d.index + 1 });
    else closeDialogue(true);
  }, [showDialogue, closeDialogue]);

  const onTyped = useCallback((done: boolean) => {
    lineDoneRef.current = done;
  }, []);

  /* ---- achievements: toasts for exploration milestones reached in this session ---- */
  const [toasts, setToasts] = useState<string[]>([]);
  const toastBaseRef = useRef(0);
  const pushAchievement = useCallback((key: string) => {
    const text = ui.world.achievements[key];
    if (text) setToasts((t) => [...t, text]);
  }, []);
  useEffect(() => {
    if (discovered.size > toastBaseRef.current) {
      for (let n = toastBaseRef.current + 1; n <= discovered.size; n++) pushAchievement(String(n));
      toastBaseRef.current = discovered.size;
    }
  }, [discovered, pushAchievement]);
  const newGame = useCallback(() => {
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      /* ignore */
    }
    setDiscovered(new Set());
    toastBaseRef.current = 0;
    completedRef.current = false;
    frameRef.current.bloom = false;
  }, []);

  /* ---- exploration progress (saved in this browser) ---- */
  useEffect(() => {
    try {
      const saved = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? "[]") as string[];
      const valid = saved.filter((id) => config.hotspots.some((h) => h.id === id));
      if (valid.length) setDiscovered(new Set(valid));
      toastBaseRef.current = valid.length;
      if (valid.length === config.hotspots.length) {
        completedRef.current = true;
        frameRef.current.bloom = true;
      }
    } catch {
      /* storage unavailable: progress just isn't saved */
    }
  }, [config.hotspots]);

  const discover = useCallback(
    (id: string) => {
      setDiscovered((prev) => {
        if (prev.has(id)) return prev;
        const next = new Set(prev).add(id);
        try {
          window.localStorage.setItem(STORAGE_KEY, JSON.stringify([...next]));
        } catch {
          /* ignore */
        }
        if (next.size === config.hotspots.length && !completedRef.current) {
          completedRef.current = true;
          window.setTimeout(() => {
            frameRef.current.bloom = true;
            burstSparkles(frameRef.current);
            openDialogue(config.completion);
            drawRef.current();
          }, 0);
        }
        return next;
      });
    },
    [config.hotspots.length, config.completion, openDialogue],
  );

  /* ---- static layers and avatar sprite sheet ---- */
  useEffect(() => {
    let cancelled = false;
    void Promise.all([
      buildStaticLayer(config),
      config.avatar.src ? loadImage(config.avatar.src) : Promise.resolve(null),
    ]).then(([layer, sheet]) => {
      if (cancelled) return;
      staticRef.current = layer;
      sheetRef.current = sheet;
      drawRef.current();
    });
    return () => {
      cancelled = true;
    };
  }, [config]);

  /* ---- the room is the page background, at a whole-device-pixel scale that fits the viewport ---- */
  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => {
      setViewport({ w: entry.contentRect.width, h: entry.contentRect.height });
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [portalHost]);

  useEffect(() => {
    const { w, h } = viewport;
    if (!w || !h) return;
    // Biggest zoom that still shows the entire room, as a whole number of *device* pixels per
    // art pixel: crisp on every screen, and a phone (2-3x density) can fit the whole room.
    const dpr = window.devicePixelRatio || 1;
    const fit = Math.floor(Math.min((w * dpr) / (ROOM_VIEW.w * RES), (h * dpr) / (ROOM_VIEW.h * RES)));
    const next = Math.max(1, fit) / dpr;
    cameraRef.current.scale = next;
    cameraRef.current.x = -1; // snap the camera on the next frame
    setScale(next);
  }, [viewport]);

  /* ---- camera: frames the room at rest, follows the avatar while exploring ---- */
  const moveCamera = useCallback(() => {
    const stage = stageRef.current;
    const world = worldRef.current;
    if (!stage || !world) return;
    const cam = cameraRef.current;
    const unit = RES * cam.scale; // screen px per layout unit
    const vw = stage.clientWidth;
    const vh = stage.clientHeight;
    const p = playerRef.current;
    const roomW = ROOM_VIEW.w * unit, roomH = ROOM_VIEW.h * unit;
    // While reading, the room sits to the right of the hero panel on wide screens.
    const restShift = modeRef.current === "page" && vw >= 1024 ? Math.min(vw * 0.16, Math.max(0, (vw - roomW) / 2)) : 0;
    const axis = (size: number, view: number, start: number, focus: number, shift: number) =>
      size <= view
        ? start * unit - (view - size) / 2 - shift // the whole room fits: centre it
        : Math.min(Math.max(focus * unit - view / 2, start * unit), start * unit + size - view); // follow, inside the room
    const tx = axis(roomW, vw, ROOM_VIEW.x, p.x, restShift);
    const ty = axis(roomH, vh, ROOM_VIEW.y, p.y - 12, 0);
    if (cam.x === -1) {
      cam.x = tx;
      cam.y = ty;
    } else {
      cam.x += (tx - cam.x) * 0.12;
      cam.y += (ty - cam.y) * 0.12;
    }
    // Whole device pixels only, so the art never shimmers.
    const dpr = window.devicePixelRatio || 1;
    world.style.transform = `translate(${-Math.round(cam.x * dpr) / dpr}px, ${-Math.round(cam.y * dpr) / dpr}px)`;
  }, []);

  /* ---- game loop: paused off-screen; idle animation respects reduced motion ---- */
  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReducedMotion(reduced.matches);
    let raf = 0;
    let last = 0;
    let noteTimer = 0;

    const tick = (now: number) => {
      const dt = last ? Math.min((now - last) / 1000, 0.1) : 0;
      last = now;
      const s = frameRef.current;
      s.t += dt;
      if (s.playing) {
        noteTimer += dt;
        if (noteTimer > 0.9) {
          noteTimer = 0;
          s.particles.push({ x: NOTE_ORIGIN.x + Math.random() * 6, y: NOTE_ORIGIN.y, vy: -8, life: 1.6, kind: "note" });
        }
      }
      stepSimulation(s, dt);

      const p = playerRef.current;
      const seat = seatRef.current;
      if (seat.on || seat.vel) {
        const inp = inputRef.current;
        if (seat.on && gameOnRef.current && !dialogueOpenRef.current) {
          const push = (inp.right ? 1 : 0) - (inp.left ? 1 : 0);
          seat.vel = Math.max(-3, Math.min(3, seat.vel + push * 3 * dt));
          if (inp.jump) {
            inp.jump = false;
            seat.vel = Math.max(-3, Math.min(3, seat.vel + (seat.vel < 0 ? -1.6 : 1.6)));
          }
          if (inp.up || inp.down) standUpRef.current();
        }
        seat.vel *= Math.exp(-(seat.on ? 0.9 : 3) * dt);
        if (Math.abs(seat.vel) < 0.02) seat.vel = 0;
        seat.angle = (((seat.angle + seat.vel * dt) % 1) + 1) % 1;
        if (seat.on) {
          seat.turns += Math.abs(seat.vel * dt);
          p.facing = (["up", "right", "down", "left"] as const)[Math.round(seat.angle * 4) % 4];
          if (seat.turns >= 10) {
            seat.turns = -1e9;
            showPopup("dizzy");
          }
        }
      }
      if (gameOnRef.current && !dialogueOpenRef.current) {
        if (!seat.on) stepPlayer(p, inputRef.current, dt, s.cat.awake ? [] : CAT_SOLID);
        const near = seat.on ? "desk-chair" : (nearbyHotspot(p, config.hotspots)?.id ?? null);
        if (near !== nearbyRef.current) {
          nearbyRef.current = near;
          setNearby(near);
        }
      }
      stepCat(s, p, dt);

      moveCamera();
      drawRef.current();
      raf = requestAnimationFrame(tick);
    };

    const sync = () => {
      setReducedMotion(reduced.matches);
      cancelAnimationFrame(raf);
      last = 0;
      if (!reduced.matches || gameOnRef.current) raf = requestAnimationFrame(tick);
      else {
        cameraRef.current.x = -1;
        moveCamera();
        drawRef.current();
      }
    };
    syncLoopRef.current = sync;

    sync();
    reduced.addEventListener("change", sync);
    return () => {
      cancelAnimationFrame(raf);
      reduced.removeEventListener("change", sync);
    };
  }, [config.hotspots, moveCamera, portalHost]);

  /* ---- day/night follows the page theme (nav toggle, palette or the window) ---- */
  useEffect(() => {
    const apply = (theme: Theme) => {
      frameRef.current.day = theme === "light";
      setDay(theme === "light");
      drawRef.current();
    };
    apply(getTheme());
    const onChange = (e: Event) => apply((e as CustomEvent<Theme>).detail);
    window.addEventListener(THEME_EVENT, onChange);
    return () => window.removeEventListener(THEME_EVENT, onChange);
  }, []);

  /* ---- stop audio on unmount ---- */
  useEffect(() => () => ambienceRef.current?.stop(), []);

  const toggleAudio = useCallback(() => {
    if (ambienceRef.current) {
      ambienceRef.current.stop();
      ambienceRef.current = null;
      setPlaying(false);
    } else {
      ambienceRef.current = startAmbience();
      setPlaying(ambienceRef.current !== null);
    }
  }, []);

  const startGame = useCallback(() => {
    setMode("game");
    setPanel(null);
    stageRef.current?.focus({ preventScroll: true });
    setGameOn(true);
  }, []);

  /** Title -> short "inserting disk" screen -> the world (skipped with reduced motion). */
  const [loading, setLoading] = useState(false);
  const enterWorld = useCallback(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) startGame();
    else setLoading(true);
  }, [startGame]);
  const finishLoading = useCallback(() => {
    setLoading(false);
    startGame();
  }, [startGame]);

  /** Leave the world for the plain, scrollable recruiter page. */
  const quickView = useCallback(() => {
    setPanel(null);
    setGameOn(false);
    setMode("page");
    (document.activeElement as HTMLElement | null)?.blur();
    window.scrollTo({ top: 0 });
  }, []);

  const openPanel = useCallback((next: WorldPanel) => {
    setGameOn(false);
    setPanel(next);
  }, []);

  const resume = useCallback(() => {
    setPanel(null);
    stageRef.current?.focus({ preventScroll: true });
    setGameOn(true);
  }, []);

  /** Esc in the world opens the pause menu. */
  const exitGame = useCallback(() => openPanel("menu"), [openPanel]);

  /* ---- outside triggers: command palette "play", secret code ---- */
  useEffect(() => {
    window.addEventListener(PLAY_STUDY_EVENT, startGame);
    return () => window.removeEventListener(PLAY_STUDY_EVENT, startGame);
  }, [startGame]);

  useEffect(() => {
    let pos = 0;
    const onKey = (e: globalThis.KeyboardEvent) => {
      const key = e.key.length === 1 ? e.key.toLowerCase() : e.key;
      pos = key === SECRET[pos] ? pos + 1 : key === SECRET[0] ? 1 : 0;
      if (pos === SECRET.length) {
        pos = 0;
        const cat = frameRef.current.cat;
        if (cat.awake) return;
        cat.awake = true;
        startGame();
        openDialogue(config.secret);
        drawRef.current();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [config.secret, openDialogue, startGame]);

  const visitsRef = useRef(new Map<string, number>());
  const standUp = useCallback(() => {
    const seat = seatRef.current;
    if (!seat.on) return;
    seat.on = false;
    const p = playerRef.current;
    p.x = CHAIR.x;
    p.y = CHAIR.y + 18;
    p.facing = "down";
    setSeated(false);
    drawRef.current();
  }, []);
  const standUpRef = useRef(standUp);
  standUpRef.current = standUp;
  const sitDown = useCallback(() => {
    const seat = seatRef.current;
    const p = playerRef.current;
    for (const k of Object.keys(inputRef.current) as (keyof typeof inputRef.current)[]) inputRef.current[k] = false;
    seat.on = true;
    seat.vel = 0;
    seat.angle = 0;
    p.x = CHAIR.x;
    p.y = CHAIR.y + 4;
    p.z = 0;
    p.vz = 0;
    p.moving = false;
    p.facing = "up";
    setSeated(true);
    drawRef.current();
  }, []);

  const activate = useCallback(
    (spot: DioramaHotspot, via: Via) => {
      discover(spot.id);
      // Joke pop-ups tied to repeat visits (ui.world.popupTriggers)
      const visits = (visitsRef.current.get(spot.id) ?? 0) + 1;
      visitsRef.current.set(spot.id, visits);
      const joke = ui.world.popupTriggers.find((t) => t.hotspot === spot.id && t.on === visits);
      if (joke) window.setTimeout(() => showPopup(joke.popup), 700);
      const talk = (onDone?: () => void) => {
        if (spot.dialogue?.length) openDialogue({ speaker: spot.label, lines: spot.dialogue }, onDone);
        else onDone?.();
      };
      switch (spot.action.type) {
        case "scroll": {
          const { targetId } = spot.action;
          const go = () => {
            // In the world, sections open as in-game screens; on the plain page, scroll to them.
            if (modeRef.current !== "page" && (targetId === "projects" || targetId === "skills" || targetId === "contact")) {
              openPanel(targetId);
              return;
            }
            setGameOn(false);
            (document.activeElement as HTMLElement | null)?.blur();
            document.getElementById(targetId)?.scrollIntoView({ behavior: "smooth" });
          };
          // Recruiter-first: a click goes straight there; in-game it's a short scene first.
          if (via === "pointer") go();
          else talk(go);
          return;
        }
        case "purr": {
          const cat = frameRef.current.cat;
          for (let i = 0; i < 5; i++) {
            frameRef.current.particles.push({
              x: cat.x + (i - 2) * 4,
              y: cat.y - 12 - i * 3,
              vy: -10 - i * 2,
              life: 1.4 + i * 0.15,
              kind: "purr",
            });
          }
          if (cat.awake) setPinned(spot.id);
          else talk(() => showPopup("bug"));
          drawRef.current();
          return;
        }
        case "sit":
          if (!gameOnRef.current) setPinned((p) => (p === spot.id ? null : spot.id));
          else if (seatRef.current.on) standUp();
          else sitDown();
          return;
        case "flip":
          for (const k of Object.keys(inputRef.current) as (keyof typeof inputRef.current)[]) inputRef.current[k] = false;
          setCrateOpen(true);
          return;
        case "audio":
          toggleAudio();
          setPinned(spot.id);
          return;
        case "theme":
          toggleTheme();
          setPinned(spot.id);
          return;
        case "tooltip":
          if (spot.dialogue?.length) talk();
          else setPinned((p) => (p === spot.id ? null : spot.id));
          return;
      }
    },
    [discover, openDialogue, toggleAudio, openPanel, showPopup, sitDown, standUp],
  );

  const pickRecord = useCallback((i: number) => {
    setRecord(i);
    frameRef.current.crate = i;
    drawRef.current();
  }, []);
  const closeCrate = useCallback(() => {
    setCrateOpen(false);
    stageRef.current?.focus({ preventScroll: true });
  }, []);

  /* ---- keyboard controls (only while the stage has focus) ---- */
  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const key = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    lastActRef.current = Date.now();
    if (popup) {
      if (key === "Escape") {
        e.preventDefault();
        closePopup();
      }
      return;
    }
    // The record crate window handles its own keys (Esc, arrows), even once focus is in the player.
    if (crateOpen) return;
    if (panel) {
      if (key === "Escape") {
        e.preventDefault();
        if (panel === "menu") resume();
        else setPanel("menu");
      }
      return;
    }
    if (mode === "title") return;
    if (dialogueOpenRef.current) {
      if (key === "Escape") {
        e.preventDefault();
        closeDialogue(false);
      } else if (key === "e" || key === "Enter" || key === " ") {
        e.preventDefault();
        advanceDialogue();
      } else if (key in KEYMAP) {
        e.preventDefault();
      }
      return;
    }
    if (key === "Escape") {
      if (pinned) setPinned(null);
      else exitGame();
      return;
    }
    if (!gameOnRef.current) {
      if (key === "Enter" && e.target === stageRef.current) startGame();
      return;
    }
    if (key in KEYMAP) {
      e.preventDefault();
      inputRef.current[KEYMAP[key]] = true;
    } else if (key === " ") {
      e.preventDefault();
      inputRef.current.jump = true;
      if (!e.repeat && ++jumpsRef.current === 12) showPopup("jump");
    } else if (key === "e") {
      e.preventDefault();
      if (seatRef.current.on) {
        standUp();
        return;
      }
      const spot = config.hotspots.find((h) => h.id === nearbyRef.current);
      if (spot) activate(spot, "game");
    }
  };

  const onKeyUp = (e: KeyboardEvent<HTMLDivElement>) => {
    const key = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    if (key in KEYMAP) inputRef.current[KEYMAP[key]] = false;
  };

  const pct = (v: number, t: number) => `${(v / t) * 100}%`;
  const audioSpot = config.hotspots.find((h) => h.action.type === "audio");
  const touchBtn =
    "touch-none select-none border border-border bg-obsidian font-mono text-muted active:border-amethyst active:text-parchment";

  const dpad = (
    <div className="grid grid-cols-3 gap-1">
      {(
        [
          ["up", "▲", "col-start-2"],
          ["left", "◀", "col-start-1 row-start-2"],
          ["down", "▼", "col-start-2 row-start-2"],
          ["right", "▶", "col-start-3 row-start-2"],
        ] as const
      ).map(([dir, glyph, pos]) => (
        <button
          key={dir}
          type="button"
          tabIndex={-1}
          className={`${pos} h-11 w-11 text-sm ${touchBtn}`}
          onPointerDown={(e) => {
            e.preventDefault();
            setGameOn(true);
            inputRef.current[dir] = true;
          }}
          onPointerUp={() => (inputRef.current[dir] = false)}
          onPointerLeave={() => (inputRef.current[dir] = false)}
          onPointerCancel={() => (inputRef.current[dir] = false)}
        >
          {glyph}
        </button>
      ))}
    </div>
  );

  // The stage lives directly under <body> so it can sit behind every section.
  const stage = (
      <div
        ref={stageRef}
        tabIndex={0}
        role={mode === "page" ? "region" : "main"}
        aria-label={ui.play.stageLabel}
        className="world-stage fixed inset-0 z-0 overflow-hidden bg-[#0e1113] outline-none"
        onKeyDown={onKeyDown}
        onKeyUp={onKeyUp}
        onMouseDown={() => {
          if (mode !== "title" && !panel) startGame();
        }}
        onFocus={(e) => {
          if (e.target !== stageRef.current && mode === "game" && !panel) setGameOn(true);
        }}
        onBlur={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setGameOn(false);
        }}
      >
        <div
          ref={worldRef}
          className="absolute left-0 top-0 will-change-transform"
          style={{ width: W * RES * scale, height: H * RES * scale, visibility: scale ? "visible" : "hidden" }}
        >
          <canvas
            ref={canvasRef}
            width={W * RES}
            height={H * RES}
            className="pixelated block h-full w-full"
            aria-hidden="true"
          />

          {/* Accessible hotspot layer: real buttons over the canvas. */}
          <ul className="absolute inset-0" aria-label={ui.a11y.hotspots}>
            {config.hotspots.map((spot) => (
              <li key={spot.id}>
                <button
                  type="button"
                  aria-label={spot.ariaLabel}
                  aria-pressed={spot.action.type === "audio" ? playing : undefined}
                  className="absolute cursor-pointer rounded-none bg-transparent focus-visible:outline-none"
                  style={{
                    left: pct(spot.rect.x, W),
                    top: pct(spot.rect.y, H),
                    width: pct(spot.rect.w, W),
                    height: pct(spot.rect.h, H),
                    // where hit areas overlap (the treat sits on the desk), the smaller one wins the click
                    zIndex: Math.max(1, 10000 - Math.round(spot.rect.w * spot.rect.h)),
                  }}
                  onMouseEnter={() => setHovered(spot.id)}
                  onMouseLeave={() => setHovered(null)}
                  onFocus={() => setHovered(spot.id)}
                  onBlur={() => setHovered(null)}
                  onClick={(e) => {
                    // Keyboard "click" (Enter/Space) on a focused hotspot counts as in-game use.
                    activate(spot, e.detail === 0 ? "game" : "pointer");
                  }}
                />
              </li>
            ))}
          </ul>

          {activeSpot && (
            <Tooltip
              spot={activeSpot}
              on={activeSpot.action.type === "audio" ? playing : activeSpot.action.type === "theme" ? day : activeSpot.action.type === "sit" ? seated : false}
              hint={gameOn && active === nearby ? ui.play.interact : undefined}
              below={
                gameOn && active === nearby
                  ? playerRef.current.y < activeSpot.rect.y + activeSpot.rect.h / 2
                  : undefined
              }
            />
          )}
        </div>

        {/* Dream haze over the room while you read; it lifts when you step inside. */}
        <div aria-hidden="true" className="world-haze pointer-events-none absolute inset-0" />

        {dialogue && (
          <div className="pointer-events-none absolute inset-x-0 bottom-24 z-20 mx-auto max-w-2xl px-4 [&>*]:pointer-events-auto">
            <div className="relative h-28">
              <DialogueBox
                dialogue={dialogue}
                onTyped={onTyped}
                onAdvance={advanceDialogue}
                instant={reducedMotion}
                labels={{ next: ui.play.next, close: ui.play.close }}
                skipToken={skipToken}
              />
            </div>
          </div>
        )}

        {crateOpen && config.art.crate && (
          <RecordCrate
            sheet={config.art.crate}
            tracks={config.records}
            index={record}
            onIndex={pickRecord}
            onClose={closeCrate}
            onPlay={() => {
              if (ambienceRef.current) toggleAudio();
            }}
          />
        )}
        {popup && <SystemPopup id={popup} onClose={closePopup} />}
        {mode === "title" && !loading && (
          <TitleScreen
            onEnter={enterWorld}
            onQuickView={quickView}
            saved={discovered.size}
            total={total}
            onNewGame={() => {
              newGame();
              enterWorld();
            }}
          />
        )}
        {mode === "game" && toasts.length > 0 && (
          <AchievementToast key={toasts[0]} text={toasts[0]} onDone={() => setToasts((t) => t.slice(1))} />
        )}
        {mode === "title" && loading && <LoadingDisk onDone={finishLoading} />}
        {panel && (
          <WorldPanels
            panel={panel}
            playing={playing}
            onOpen={openPanel}
            onResume={resume}
            onQuickView={quickView}
            onToggleSound={toggleAudio}
          />
        )}

        {/* Player stat block: name and exploration bar, battle-screen style */}
        {mode === "game" && !panel && (
          <div className="absolute left-2 top-2 z-20 w-44 bg-obsidian/90 font-game text-[10px] uppercase tracking-widest sm:left-4 sm:top-4 sm:w-56 sm:text-xs [@media(max-height:500px)]:w-32 [@media(max-height:500px)]:text-[10px]">
            <div className="game-bracket">
              <p className="text-parchment">{profile.name}</p>
              <div className="mt-1.5 flex items-center gap-2">
                <span className="game-bar flex-1" aria-hidden="true">
                  <b>EXP</b>
                  <i>
                    <span style={{ width: `${Math.round((discovered.size / total) * 100)}%` }} />
                  </i>
                </span>
              </div>
              <p className={`mt-1 text-right tabular-nums ${discovered.size === total ? "text-amber" : "text-muted"}`}>
                {discovered.size === total ? "✦ " : ""}
                {discovered.size}/{total} {ui.play.explored}
              </p>
            </div>
          </div>
        )}

        {/* HUD while exploring */}
        {mode === "game" && !panel && (
          <div className="absolute inset-x-0 bottom-0 z-20 flex flex-wrap items-end justify-between gap-3 p-4 font-game text-[11px] text-muted">
            <div className="hidden pointer-coarse:block" aria-hidden="true">
              {dpad}
            </div>
            <p className="border border-border bg-obsidian/90 px-2 py-1 pointer-coarse:hidden">{ui.play.controls}</p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                tabIndex={-1}
                aria-hidden="true"
                className={`hidden h-12 w-12 text-xs pointer-coarse:block ${touchBtn}`}
                onPointerDown={(e) => {
                  e.preventDefault();
                  if (dialogueOpenRef.current) {
                    advanceDialogue();
                    return;
                  }
                  if (seatRef.current.on) return standUp();
                  const spot = config.hotspots.find((h) => h.id === nearbyRef.current);
                  if (spot) activate(spot, "game");
                }}
              >
                {ui.play.touchInteract}
              </button>
              <button
                type="button"
                tabIndex={-1}
                aria-hidden="true"
                className={`hidden h-12 w-12 text-xs pointer-coarse:block ${touchBtn}`}
                onPointerDown={(e) => {
                  e.preventDefault();
                  inputRef.current.jump = true;
                }}
              >
                {ui.play.touchJump}
              </button>

              {audioSpot && (
                <button
                  type="button"
                  onMouseDown={(e) => e.stopPropagation()}
                  onClick={toggleAudio}
                  aria-pressed={playing}
                  className={`flex items-center gap-2 border bg-obsidian/90 px-2 py-1 transition-colors hover:border-amethyst hover:text-parchment ${
                    playing ? "border-amethyst text-parchment" : "border-border text-muted"
                  }`}
                >
                  {/* generic pixel cassette: the reels turn while the sound plays */}
                  <svg aria-hidden="true" viewBox="0 0 16 10" className={`h-5 w-8 ${playing ? "cassette-on" : ""}`} shapeRendering="crispEdges">
                    <path fill="#262e33" d="M0 0h16v10H0z" />
                    <path fill="#9d7cd8" d="M1 1h14v5H1z" />
                    <path fill="#0e1113" d="M3 2h10v3H3zM4 7h8v3H4z" />
                    <g className="reel-a" fill="#edeae4">
                      <path d="M4 3h1v1H4zM5 2h1v1H5zM5 4h1v1H5zM6 3h1v1H6z" />
                      <path d="M10 3h1v1h-1zM11 2h1v1h-1zM11 4h1v1h-1zM12 3h1v1h-1z" />
                    </g>
                    <g className="reel-b" fill="#edeae4">
                      <path d="M4 2h1v1H4zM6 2h1v1H6zM4 4h1v1H4zM6 4h1v1H6z" />
                      <path d="M10 2h1v1h-1zM12 2h1v1h-1zM10 4h1v1h-1zM12 4h1v1h-1z" />
                    </g>
                  </svg>
                  {playing ? ui.sound.on : ui.sound.off}
                </button>
              )}
              <button
                type="button"
                onMouseDown={(e) => e.stopPropagation()}
                onClick={exitGame}
                className="border border-amethyst bg-obsidian/90 px-2 py-1 text-amethyst transition-colors hover:bg-amethyst hover:text-obsidian"
              >
                {ui.world.menuButton}
              </button>
            </div>
          </div>
        )}
      </div>
  );

  return (
    <>
      {portalHost && createPortal(stage, portalHost)}
      {portalHost &&
        glitch &&
        createPortal(
          <div key={glitch.n} aria-hidden="true" className="vhs-glitch" onAnimationEnd={() => setGlitch(null)}>
            <i className="vhs-band" />
            <span className="vhs-osd">{glitch.label}</span>
          </div>,
          portalHost,
        )}

      {/* In-page entry point, shown in the hero. */}
      <div className="flex flex-wrap items-center gap-3 font-mono text-[11px] text-muted">
        <button
          type="button"
          onClick={startGame}
          className="border border-amethyst px-3 py-1.5 text-amethyst transition-colors hover:bg-amethyst hover:text-obsidian"
        >
          {ui.play.enter}
        </button>
        <span>
          {discovered.size}/{total} {ui.play.explored} · {config.caption}
        </span>
      </div>
    </>
  );
}

interface TooltipProps {
  spot: DioramaHotspot;
  /** The hotspot's toggle is on (audio playing, daylight): show its activeTooltip. */
  on: boolean;
  hint?: string;
  /** Force the side; by default it goes above unless the hotspot is near the top. */
  below?: boolean;
}

function Tooltip({ spot, on, hint, below: forceBelow }: TooltipProps) {
  const {
    c: {  },
  } = useContent();
  const { x, y, w, h } = spot.rect;
  const below = forceBelow ?? y < 40;
  const centerX = ((x + w / 2) / W) * 100;
  const shift = centerX < 25 ? "0%" : centerX > 75 ? "-100%" : "-50%";
  const text = on && spot.activeTooltip ? spot.activeTooltip : spot.tooltip;

  return (
    <div
      role="tooltip"
      className="pointer-events-none absolute z-10 max-w-[16rem] border border-amethyst bg-surface px-2.5 py-1.5 font-mono text-[11px] leading-snug text-parchment"
      style={{
        left: `${centerX}%`,
        top: below ? `${((y + h) / H) * 100}%` : `${(y / H) * 100}%`,
        transform: `translate(${shift}, ${below ? "6px" : "calc(-100% - 6px)"})`,
      }}
    >
      <span className="flex justify-between gap-3 text-[10px] uppercase tracking-widest">
        <span className="text-amethyst">{spot.label}</span>
        {hint && <span className="text-amber">{hint}</span>}
      </span>
      {text}
    </div>
  );
}
