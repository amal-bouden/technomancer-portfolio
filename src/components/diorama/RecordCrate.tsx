"use client";

import { useEffect, useRef, useState, type WheelEvent } from "react";
import { useContent } from "@/data/ContentContext";


interface Props {
  sheet: string;
  tracks: readonly string[];
  index: number;
  onIndex: (i: number) => void;
  onClose: () => void;
  /** Called when the visitor asks to hear a record (so the room's own loop can stop). */
  onPlay: () => void;
}

/**
 * A retro window for digging through the record crate: one big pixel cover at a time,
 * ◀ ▶ (or arrow keys, or the scroll wheel) to flip. "Drop the needle" loads Spotify's
 * official embedded player for that record's song; nothing from Spotify loads before that.
 */
export default function RecordCrate({ sheet, tracks, index, onIndex, onClose, onPlay }: Props) {
  const t = useContent().c.ui.world.records;
  const count = tracks.length;
  const [needle, setNeedle] = useState(false);
  const closeRef = useRef<HTMLButtonElement>(null);
  const wheelAt = useRef(0);
  const touchX = useRef<number | null>(null);
  useEffect(() => closeRef.current?.focus({ preventScroll: true }), []);

  const go = (d: number) => onIndex((index + d + count) % count);
  const goRef = useRef(go);
  const closeCb = useRef(onClose);
  useEffect(() => {
    goRef.current = go;
    closeCb.current = onClose;
  });
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
      if (k === "Escape") {
        e.preventDefault();
        closeCb.current();
      } else if (k === "ArrowLeft" || k === "a" || k === "ArrowRight" || k === "d") {
        e.preventDefault();
        goRef.current(k === "ArrowLeft" || k === "a" ? -1 : 1);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
  const onWheel = (e: WheelEvent) => {
    const now = Date.now();
    if (now - wheelAt.current < 220 || Math.abs(e.deltaY) + Math.abs(e.deltaX) < 4) return;
    wheelAt.current = now;
    go((e.deltaY || e.deltaX) > 0 ? 1 : -1);
  };
  const num = (n: number) => String(n).padStart(2, "0");

  return (
    <div className="absolute inset-0 z-30 flex items-center justify-center p-3" onMouseDown={(e) => e.stopPropagation()}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="crate-title"
        className="game-window w-full max-w-md motion-safe:animate-[popup-in_120ms_steps(3)]"
      >
        <div className="game-titlebar text-xs">
          <span id="crate-title">{t.title}</span>
          <button ref={closeRef} type="button" onClick={onClose} aria-label={t.close} className="game-btn h-6 w-6 text-xs font-bold">
            ✕
          </button>
        </div>

        <div
          className="px-4 pb-4 pt-4 font-game text-parchment"
          onWheel={onWheel}
          onTouchStart={(e) => (touchX.current = e.touches[0].clientX)}
          onTouchEnd={(e) => {
            // Swipe the sleeve sideways on phones
            const start = touchX.current;
            touchX.current = null;
            if (start === null) return;
            const dx = e.changedTouches[0].clientX - start;
            if (Math.abs(dx) > 36) go(dx < 0 ? 1 : -1);
          }}
        >
          <div className="flex items-center justify-between gap-2">
            <button type="button" onClick={() => go(-1)} aria-label={t.prev} className="game-btn h-10 w-10 shrink-0 text-lg">
              ◀
            </button>

            {/* Sleeve (22x22 px cover shown at 6x / 8x) with the record sliding out when it plays */}
            <div className="relative flex h-[132px] w-[200px] items-center sm:h-[176px] sm:w-[260px]" aria-live="polite">
              <div
                aria-hidden="true"
                className={`record-disc absolute left-[8px] top-1/2 h-[124px] w-[124px] -translate-y-1/2 transition-transform duration-300 [transition-timing-function:steps(4)] sm:h-[166px] sm:w-[166px] ${
                  needle ? "translate-x-[64px] sm:translate-x-[84px] motion-safe:[&>i]:animate-[record-spin_1.8s_steps(8)_infinite]" : "translate-x-[18px]"
                }`}
              >
                <i />
              </div>
              <div
                role="img"
                aria-label={`${t.counter} ${index + 1} / ${count}`}
                className="relative h-[132px] w-[132px] border-2 border-obsidian shadow-[4px_4px_0_0_#0e1113] [image-rendering:pixelated] sm:h-[176px] sm:w-[176px]"
                style={{
                  backgroundImage: `url(${sheet})`,
                  backgroundSize: `${count * 100}% 100%`,
                  backgroundPosition: `${(index / (count - 1)) * 100}% 0`,
                }}
              />
            </div>

            <button type="button" onClick={() => go(1)} aria-label={t.next} className="game-btn h-10 w-10 shrink-0 text-lg">
              ▶
            </button>
          </div>

          <div className="mt-3 flex items-center justify-between text-[10px] uppercase tracking-widest text-muted sm:text-xs">
            <span>
              {t.counter} {num(index + 1)} / {num(count)}
            </span>
            <span className="flex gap-1" aria-hidden="true">
              {tracks.map((id, i) => (
                <b key={id} className={`block h-2 w-2 ${i === index ? "bg-amber" : "bg-border"}`} />
              ))}
            </span>
          </div>
          <p className="mt-1 text-[10px] uppercase tracking-widest text-muted sm:text-xs">{t.hint}</p>

          {needle ? (
            <iframe
              key={tracks[index]}
              title={t.player}
              src={`https://open.spotify.com/embed/track/${tracks[index]}?utm_source=generator&theme=0`}
              className="mt-3 block h-[80px] w-full border-0"
              allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
              loading="lazy"
            />
          ) : (
            <div className="mt-3 flex flex-col items-center gap-1">
              <button
                type="button"
                onClick={() => {
                  onPlay();
                  setNeedle(true);
                  closeRef.current?.focus({ preventScroll: true });
                }}
                className="game-btn min-w-40 px-4 py-2 text-xs uppercase tracking-widest"
              >
                ▶ {t.play}
              </button>
              <p className="text-[10px] text-muted">{t.note}</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
