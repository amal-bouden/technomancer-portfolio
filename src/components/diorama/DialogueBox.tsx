"use client";

import { useEffect, useRef, useState } from "react";

export interface DialogueState {
  speaker: string;
  lines: readonly string[];
  index: number;
  /** Runs once after the last line is dismissed. */
  onDone?: () => void;
}

interface DialogueBoxProps {
  dialogue: DialogueState;
  /** Characters typed so far are reported so keyboard "next" can finish the line first. */
  onTyped: (done: boolean) => void;
  onAdvance: () => void;
  instant: boolean;
  labels: { next: string; close: string };
  /** Bumped by the parent to finish typing the current line immediately. */
  skipToken: number;
}

/** RPG-style dialogue box with typewriter text, drawn over the bottom of the diorama. */
export default function DialogueBox({ dialogue, onTyped, onAdvance, instant, labels, skipToken }: DialogueBoxProps) {
  const line = dialogue.lines[dialogue.index] ?? "";
  const [typed, setTyped] = useState(instant ? line.length : 0);
  const done = typed >= line.length;
  const last = dialogue.index >= dialogue.lines.length - 1;

  // Restart typing for each new line.
  useEffect(() => {
    setTyped(instant ? line.length : 0);
  }, [line, instant]);

  useEffect(() => {
    if (done) return;
    const id = window.setInterval(() => setTyped((n) => Math.min(line.length, n + 1)), 22);
    return () => window.clearInterval(id);
  }, [done, line]);

  const lastSkip = useRef(skipToken);
  useEffect(() => {
    if (skipToken !== lastSkip.current) {
      lastSkip.current = skipToken;
      setTyped(line.length);
    }
  }, [skipToken, line.length]);

  useEffect(() => {
    onTyped(done);
  }, [done, onTyped]);

  return (
    <button
      type="button"
      onClick={() => (done ? onAdvance() : setTyped(line.length))}
      className="game-window absolute inset-x-2 bottom-2 z-20 mx-auto block max-w-2xl cursor-pointer text-left font-game text-xs leading-relaxed sm:inset-x-4 sm:bottom-3 sm:text-sm"
    >
      <span className="game-titlebar text-[10px]">
        <span>{dialogue.speaker}</span>
        <span aria-hidden="true" className="game-btn h-5 w-5 text-[10px]">
          ✕
        </span>
      </span>
      <span className="sr-only" aria-live="polite">
        {line}
      </span>
      <span aria-hidden="true" className="block min-h-[2.5em] px-4 pt-3">
        {line.slice(0, typed)}
      </span>
      <span aria-hidden="true" className={`block px-4 pb-3 pr-9 text-right text-[10px] uppercase tracking-widest text-amber ${done ? "" : "invisible"}`}>
        {last ? labels.close : labels.next}
      </span>
      {done && <span aria-hidden="true" className="game-next" />}
    </button>
  );
}
