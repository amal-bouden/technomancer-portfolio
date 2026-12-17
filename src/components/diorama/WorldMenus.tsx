"use client";

import { useEffect, useRef, useState } from "react";
import { hasLinkedIn, ui as enUi, type PillarId } from "@/data/portfolio";
import { useContent } from "@/data/ContentContext";
import LangToggle from "@/components/LangToggle";

export type WorldPanel = "menu" | "projects" | "skills" | "contact";

const pillarText: Record<PillarId, string> = {
  ai: "text-amethyst",
  security: "text-sage",
  creative: "text-amber",
};

/** Battle-screen window (see `.game-window` in globals.css): hard lines, stitched inner rail, no blur. */
export const pixelPanel = "game-window";
/** Menu row with an RPG cursor (▶) that appears on hover and focus. */
const menuBtn =
  "group flex w-full items-center gap-2 px-3 py-2 text-left font-game text-sm uppercase tracking-widest text-parchment focus-visible:outline-none";
const cursor = "w-3 text-amethyst opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100";

function Cursor() {
  return (
    <span aria-hidden="true" className={cursor}>
      ▶
    </span>
  );
}

interface TitleProps {
  onEnter: () => void;
  onQuickView: () => void;
  /** Objects already explored in this browser (0 = no save file). */
  saved: number;
  total: number;
  onNewGame: () => void;
}

/** The title screen you land on: enter the world, or skip straight to the CV page. */
export function TitleScreen({ onEnter, onQuickView, saved, total, onNewGame }: TitleProps) {
  const {
    lang,
    c: { ui, profile },
  } = useContent();
  const enterRef = useRef<HTMLButtonElement>(null);
  useEffect(() => enterRef.current?.focus({ preventScroll: true }), []);
  // VHS-style tape counter in the corner (seconds since the title appeared).
  const [secs, setSecs] = useState(0);
  useEffect(() => {
    const id = window.setInterval(() => setSecs((n) => n + 1), 1000);
    return () => window.clearInterval(id);
  }, []);
  const pad = (n: number) => String(n).padStart(2, "0");
  const w = ui.world;
  return (
    <div className="absolute inset-0 z-30 flex items-center justify-center bg-[#0e1113]/70 px-4">
      {/* Tape-deck on-screen display: generic, in the palette */}
      <p aria-hidden="true" className="absolute left-4 top-4 font-game text-sm uppercase tracking-[0.2em] text-parchment [text-shadow:2px_2px_0_#0e1113] sm:left-8 sm:top-6 sm:text-lg">
        <span className="text-sage">▶</span> {w.osdPlay}
      </p>
      <LangToggle lang={lang} className="absolute right-4 top-4 bg-[#0e1113] sm:right-8 sm:top-6" />
      <p aria-hidden="true" className="absolute bottom-4 right-4 font-game text-sm tabular-nums tracking-[0.2em] text-parchment [text-shadow:2px_2px_0_#0e1113] sm:bottom-6 sm:right-8 sm:text-lg">
        SP {pad(Math.floor(secs / 3600))}:{pad(Math.floor(secs / 60) % 60)}:{pad(secs % 60)}
      </p>
      <div className="w-full max-w-lg text-center">
        <p className="font-game text-[11px] uppercase tracking-[0.35em] text-amethyst">{w.kicker}</p>
        <h1 className="mt-4 font-game text-4xl font-bold uppercase tracking-[0.12em] text-parchment [text-shadow:3px_3px_0_#9d7cd8] sm:text-6xl">
          {profile.name}
        </h1>
        <p className="mt-4 font-game text-xs uppercase tracking-[0.2em] text-sage">
          {[profile.role, ...profile.focus].join(" · ")}
        </p>
        <div className={`mx-auto mt-10 max-w-xs p-3 ${pixelPanel}`}>
          <button ref={enterRef} type="button" onClick={onEnter} className={menuBtn}>
            <Cursor />
            {saved ? w.save.cont : w.enter}
          </button>
          {saved > 0 && (
            <button type="button" onClick={onNewGame} className={menuBtn}>
              <Cursor />
              <span aria-hidden="true" className="text-sage">+</span>
              {w.save.newGame}
            </button>
          )}
          <button type="button" onClick={onQuickView} className={menuBtn}>
            <Cursor />
                <span aria-hidden="true" className="text-amber">≡</span>
            {w.quickView}
          </button>
        </div>
        {saved > 0 && (
          <p className="mx-auto mt-3 flex max-w-xs items-center gap-2 font-game text-[11px] uppercase tracking-widest text-muted">
            <span aria-hidden="true" className="text-amethyst">▣</span>
            {w.save.found} · {saved}/{total} {ui.play.explored}
          </p>
        )}
        <p className="mt-6 font-game text-[11px] uppercase tracking-widest text-muted motion-safe:animate-pulse">{w.pressStart}</p>
      </div>
    </div>
  );
}

interface PanelProps {
  panel: WorldPanel;
  playing: boolean;
  onOpen: (panel: WorldPanel) => void;
  onResume: () => void;
  onQuickView: () => void;
  onToggleSound: () => void;
}


/** In-game menus: the pause menu and the Projects / Skills / Contact screens. */
export function WorldPanels({ panel, playing, onOpen, onResume, onQuickView, onToggleSound }: PanelProps) {
  const {
    lang,
    c: { ui, profile, projects, pillars, pillarLabels },
  } = useContent();
  const maxKit = Math.max(...pillars.map((p) => p.groups.reduce((n, g) => n + g.items.length, 0)));
  const ref = useRef<HTMLDivElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    // Focus the first control in the window body (not the close box).
    bodyRef.current?.querySelector<HTMLElement>("button, a")?.focus({ preventScroll: true });
  }, [panel]);
  const w = ui.world;
  const title = panel === "menu" ? w.paused : w.panels[panel];

  return (
    <div
      className="absolute inset-0 z-30 flex items-center justify-center bg-[#0e1113]/60 p-4"
      onMouseDown={(e) => e.stopPropagation()}
    >
      <div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={`flex max-h-[85vh] w-full flex-col ${panel === "menu" ? "max-w-xs" : "max-w-3xl"} ${pixelPanel}`}
      >
        <div className="game-titlebar text-xs">
          <span>{title}.exe</span>
          <span className="flex items-center gap-3">
            <span className="hidden font-normal opacity-80 sm:inline">{panel === "menu" ? w.escResume : w.escBack}</span>
            <button
              type="button"
              onClick={panel === "menu" ? onResume : () => onOpen("menu")}
              aria-label={panel === "menu" ? w.resume : w.back}
              className="game-btn h-6 w-6 text-xs font-bold"
            >
              ✕
            </button>
          </span>
        </div>

        {panel !== "menu" && (
          <div role="tablist" aria-label={w.paused} className="mt-2 flex gap-1 px-1 font-game text-xs uppercase tracking-widest">
            {(["projects", "skills", "contact"] as const).map((id) => (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={panel === id}
                onClick={() => onOpen(id)}
                className="game-tab px-3 py-1.5 focus-visible:outline-2 focus-visible:outline-dashed focus-visible:outline-amber"
              >
                {w.panels[id]}
              </button>
            ))}
          </div>
        )}

        <div ref={bodyRef} className={`overflow-y-auto px-4 py-3 ${panel === "menu" ? "" : "border-2 border-[#9ba3a9] border-r-[#0e1113] border-b-[#0e1113]"}`}>
          {panel === "menu" && (
            <nav aria-label={w.paused}>
              <button type="button" onClick={onResume} className={menuBtn}>
                <Cursor />
                {w.resume}
              </button>
              {(["projects", "skills", "contact"] as const).map((id) => (
                <button key={id} type="button" onClick={() => onOpen(id)} className={menuBtn}>
                  <Cursor />
                <span aria-hidden="true" className="text-sage">◆</span>
                  {w.panels[id]}
                </button>
              ))}
              <button type="button" onClick={onToggleSound} aria-pressed={playing} className={menuBtn}>
                <Cursor />
                <span aria-hidden="true" className="text-amber">♪</span>
                {playing ? ui.sound.on : ui.sound.off}
              </button>
              <button type="button" onClick={onQuickView} className={menuBtn}>
                <Cursor />
                <span aria-hidden="true" className="text-amber">≡</span>
                {w.quickView}
              </button>
              <div className="flex items-center gap-2 px-3 py-2">
                <span aria-hidden="true" className="w-3" />
                <LangToggle lang={lang} />
              </div>
            </nav>
          )}

          {panel === "projects" && (
            <ul className="grid gap-4 sm:grid-cols-2">
              {projects.map((p) => (
                <li key={p.id} className="game-floppy">
                  {/* disk body: pillar and year printed on the plastic */}
                  <div className="mb-2 flex justify-between font-game text-[11px] uppercase tracking-widest">
                    <span className={pillarText[p.pillar]}>{pillarLabels[p.pillar]}</span>
                    <span className="text-muted">{p.year}</span>
                  </div>
                  {/* paper label, hand-written in dark ink */}
                  <div className="label">
                    <h3 className="font-game text-base font-bold uppercase tracking-wide">{p.title}</h3>
                    <p className="mt-1 text-sm leading-[18px] text-[#262e33]">{p.summary}</p>
                  </div>
                  <ul className="mt-2 flex flex-wrap gap-1.5" aria-label={ui.a11y.stack}>
                    {p.stack.map((s) => (
                      <li key={s} className="border border-[#0e1113] bg-[#161b1e] px-1.5 py-0.5 font-mono text-[11px] text-parchment">
                        {s}
                      </li>
                    ))}
                  </ul>
                  {p.links.repo && (
                    <a
                      href={p.links.repo}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-2 inline-block font-game text-xs uppercase tracking-widest text-amber underline underline-offset-4 hover:text-parchment"
                    >
                      {ui.projectLinks.repo} →
                    </a>
                  )}
                </li>
              ))}
            </ul>
          )}

          {panel === "skills" && (
            <div className="grid gap-x-5 gap-y-6 md:grid-cols-3">
              {pillars.map((pillar) => {
                const count = pillar.groups.reduce((n, g) => n + g.items.length, 0);
                return (
                  <section key={pillar.id} className="game-bracket" aria-label={pillar.title}>
                    <p className={`font-game text-[11px] uppercase tracking-widest ${pillarText[pillar.id]}`}>
                      {pillarLabels[pillar.id]}
                    </p>
                    <h3 className="mt-1 font-game text-base font-bold uppercase tracking-wide">{pillar.title}</h3>
                    {/* Stat bar: how much of the whole kit sits in this pillar (a count, not a self-rating). */}
                    <div className="mt-2 flex items-center gap-2 font-game text-[11px]" aria-hidden="true">
                      <span className="game-bar flex-1">
                        <b>KIT</b>
                        <i>
                          <span style={{ width: `${Math.round((count / maxKit) * 100)}%` }} />
                        </i>
                      </span>
                      <span className="tabular-nums text-muted">{count}</span>
                    </div>
                    {pillar.groups.map((g) => (
                      <div key={g.label} className="mt-3">
                        <p className="font-game text-[11px] uppercase tracking-widest text-muted">{g.label}</p>
                        <p className="mt-1 flex flex-wrap gap-1">
                          {g.items.map((item) => (
                            <span key={item} className="border-2 border-border bg-obsidian px-1.5 py-0.5 font-mono text-[11px]">
                              {item}
                            </span>
                          ))}
                        </p>
                      </div>
                    ))}
                  </section>
                );
              })}
            </div>
          )}

          {panel === "contact" && (
            <div className="space-y-2 p-1">
              <p className="font-game text-xs uppercase tracking-widest text-muted">{profile.availability} · {profile.location}</p>
              <a href={`mailto:${profile.links.email}`} className={menuBtn}>
                <Cursor />
                <span aria-hidden="true" className="text-amethyst">✉</span>
                {profile.links.email}
              </a>
              <a href={profile.links.github} target="_blank" rel="noopener noreferrer" className={menuBtn}>
                <Cursor />
                <span aria-hidden="true" className="text-sage">◆</span>
                {ui.cta.github}
              </a>
              {hasLinkedIn && (
                <a href={profile.links.linkedin} target="_blank" rel="noopener noreferrer" className={menuBtn}>
                  <Cursor />
                  <span aria-hidden="true" className="text-sage">◆</span>
                  {ui.cta.linkedin}
                </a>
              )}
              <a href={profile.links.cv} download className={menuBtn}>
                <Cursor />
                <span aria-hidden="true" className="text-amber">↓</span>
                {ui.cta.cv}
              </a>
            </div>
          )}
        </div>

        {panel !== "menu" && (
          <div className="flex justify-end gap-2 px-1 pb-1 pt-3 font-game text-xs uppercase tracking-widest">
            <button type="button" onClick={() => onOpen("menu")} className="game-btn px-4 py-1.5">
              ◀ {w.back}
            </button>
            <button type="button" onClick={onResume} className="game-btn px-4 py-1.5 text-amethyst">
              {w.resume}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

export type PopupId = keyof typeof enUi.world.popups;

/** A joke system pop-up in the retro window style: any button (or Esc) dismisses it. */
export function SystemPopup({ id, onClose }: { id: PopupId; onClose: () => void }) {
  const {
    c: { ui },
  } = useContent();
  const p = ui.world.popups[id];
  const okRef = useRef<HTMLButtonElement>(null);
  useEffect(() => okRef.current?.focus({ preventScroll: true }), [id]);
  return (
    <div className="absolute inset-0 z-40 flex items-center justify-center p-4" onMouseDown={(e) => e.stopPropagation()}>
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="popup-title"
        aria-describedby="popup-body"
        className="game-window w-full max-w-sm motion-safe:animate-[popup-in_120ms_steps(3)]"
      >
        <div className="game-titlebar text-xs">
          <span id="popup-title">{p.title}</span>
          <button type="button" onClick={onClose} aria-label={p.buttons[0]} className="game-btn h-6 w-6 text-xs font-bold">
            ✕
          </button>
        </div>
        <div className="flex gap-4 px-4 pb-2 pt-4">
          {/* generic pixel warning sign, not any real OS icon */}
          <svg aria-hidden="true" viewBox="0 0 16 16" className="h-10 w-10 shrink-0 [image-rendering:pixelated]" shapeRendering="crispEdges">
            <path fill="#e0af68" d="M7 1h2v2h1v2h1v2h1v2h1v2h1v3H1v-3h1V9h1V7h1V5h1V3h1V1z" />
            <path fill="#0e1113" d="M7 5h2v5H7zM7 11h2v2H7z" />
          </svg>
          <p id="popup-body" className="font-game text-sm leading-relaxed text-parchment">
            {p.body}
          </p>
        </div>
        {id === "idle" && (
          <div className="mx-4 mb-1 game-bar" aria-hidden="true">
            <i>
              <span className="motion-safe:animate-[popup-stall_6s_steps(6)_infinite]" style={{ width: "4%" }} />
            </i>
          </div>
        )}
        <div className="flex justify-center gap-3 px-4 pb-3 pt-3 font-game text-xs uppercase tracking-widest">
          {p.buttons.map((label, i) => (
            <button key={label} ref={i === 0 ? okRef : undefined} type="button" onClick={onClose} className="game-btn min-w-24 px-4 py-1.5">
              {label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

/** "Inserting a disk" interstitial: a few seconds of loading jokes, skippable with any key or click. */
export function LoadingDisk({ onDone }: { onDone: () => void }) {
  const {
    c: { ui },
  } = useContent();
  const l = ui.world.loading;
  const [step, setStep] = useState(0);
  const skipRef = useRef<HTMLButtonElement>(null);
  const doneRef = useRef(onDone);
  useEffect(() => {
    doneRef.current = onDone;
  }, [onDone]);
  useEffect(() => {
    skipRef.current?.focus({ preventScroll: true });
    const per = 420;
    const id = window.setInterval(() => setStep((n) => n + 1), per);
    const end = window.setTimeout(() => doneRef.current(), per * (l.steps.length + 1));
    return () => {
      window.clearInterval(id);
      window.clearTimeout(end);
    };
  }, [l.steps.length]);
  const shown = Math.min(step + 1, l.steps.length);
  const pct = Math.min(100, Math.round(((step + 1) / (l.steps.length + 1)) * 100));
  return (
    <div className="absolute inset-0 z-30 flex items-center justify-center bg-[#0e1113]/80 px-4" onMouseDown={(e) => e.stopPropagation()}>
      <div role="status" aria-live="polite" className="game-window w-full max-w-sm">
        <div className="game-titlebar text-xs">
          <span>{l.title}</span>
          <span aria-hidden="true" className="game-btn h-6 w-6 text-xs">
            ✕
          </span>
        </div>
        <div className="flex gap-4 px-4 pt-4">
          {/* generic pixel floppy disk sliding into the drive */}
          <svg
            aria-hidden="true"
            viewBox="0 0 16 16"
            className="h-12 w-12 shrink-0 motion-safe:animate-[disk-in_900ms_steps(4)_infinite]"
            shapeRendering="crispEdges"
          >
            <path fill="#9d7cd8" d="M1 1h12l2 2v12H1z" />
            <path fill="#9ba3a9" d="M4 1h7v5H4z" />
            <path fill="#0e1113" d="M8 2h2v3H8z" />
            <path fill="#edeae4" d="M3 9h10v5H3z" />
            <path fill="#9d7cd8" d="M4 10h8v1H4zM4 12h6v1H4z" />
          </svg>
          <ul className="font-game text-xs leading-6 text-parchment">
            {l.steps.slice(0, shown).map((s, i) => (
              <li key={s} className={i === shown - 1 ? "text-parchment" : "text-muted"}>
                {i < shown - 1 ? "✓ " : "› "}
                {s}
              </li>
            ))}
          </ul>
        </div>
        <div className="game-bar mx-4 mt-3" aria-hidden="true">
          <i>
            <span style={{ width: `${pct}%` }} />
          </i>
        </div>
        <div className="flex justify-end px-4 pb-3 pt-3 font-game text-xs uppercase tracking-widest">
          <button ref={skipRef} type="button" onClick={() => doneRef.current()} className="game-btn px-4 py-1.5">
            {l.skip}
          </button>
        </div>
      </div>
    </div>
  );
}

/** "Achievement unlocked" toast, top-right of the world; hides itself after a few seconds. */
export function AchievementToast({ text, onDone }: { text: string; onDone: () => void }) {
  const {
    c: { ui },
  } = useContent();
  const doneRef = useRef(onDone);
  useEffect(() => {
    doneRef.current = onDone;
  }, [onDone]);
  useEffect(() => {
    const id = window.setTimeout(() => doneRef.current(), 3800);
    return () => window.clearTimeout(id);
  }, [text]);
  return (
    <div role="status" className="game-window absolute right-2 top-2 z-40 w-64 motion-safe:animate-[toast-in_200ms_steps(4)] sm:right-4 sm:top-4 sm:w-72">
      <div className="game-titlebar text-[10px]">
        <span>★ {ui.world.achievementTitle}</span>
      </div>
      <p className="px-3 py-2.5 font-game text-xs leading-relaxed text-parchment">{text}</p>
    </div>
  );
}
