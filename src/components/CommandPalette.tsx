"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import type { Command } from "@/data/portfolio";
import { PLAY_STUDY_EVENT } from "@/lib/events";
import { toggleTheme } from "@/lib/theme";

interface CommandPaletteProps {
  commands: readonly Command[];
  labels: { open: string; shortcut: string; placeholder: string; empty: string; label: string };
}

function run(cmd: Command) {
  const a = cmd.action;
  switch (a.type) {
    case "scroll":
      document.getElementById(a.targetId)?.scrollIntoView({ behavior: "smooth" });
      return;
    case "link":
      if (a.external) window.open(a.href, "_blank", "noopener,noreferrer");
      else window.location.href = a.href;
      return;
    case "play":
      window.dispatchEvent(new Event(PLAY_STUDY_EVENT));
      return;
    case "theme":
      toggleTheme();
      return;
  }
}

/** Ctrl+K / Cmd+K quick navigation, built on the native <dialog> element. */
export default function CommandPalette({ commands, labels }: CommandPaletteProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState(0);
  const listId = useId();

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return commands;
    return commands.filter((c) => `${c.group} ${c.label} ${c.hint ?? ""} ${c.keywords ?? ""}`.toLowerCase().includes(q));
  }, [commands, query]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((o) => !o);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      setQuery("");
      setSelected(0);
      dialog.showModal();
      inputRef.current?.focus();
    }
    if (!open && dialog.open) dialog.close();
  }, [open]);

  const choose = (cmd: Command | undefined) => {
    if (!cmd) return;
    setOpen(false);
    // Let the dialog close (and give focus back) before acting.
    window.setTimeout(() => run(cmd), 0);
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setSelected((i) => (results.length ? (i + 1) % results.length : 0));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setSelected((i) => (results.length ? (i - 1 + results.length) % results.length : 0));
    } else if (e.key === "Enter") {
      e.preventDefault();
      choose(results[selected]);
    }
  };

  let lastGroup = "";

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-haspopup="dialog"
        className="hidden cursor-pointer items-center gap-2 border border-border px-2 py-1 font-mono text-xs text-muted hover:border-amethyst hover:text-parchment md:inline-flex"
      >
        {labels.open}
        <kbd className="border border-border px-1 text-[10px]">{labels.shortcut}</kbd>
      </button>

      <dialog
        ref={dialogRef}
        aria-label={labels.label}
        onClose={() => setOpen(false)}
        onClick={(e) => {
          if (e.target === e.currentTarget) setOpen(false);
        }}
        className="mx-auto mt-[12vh] w-[min(36rem,calc(100%-2rem))] border border-border bg-surface p-0 text-parchment backdrop:bg-obsidian/80"
      >
        <input
          ref={inputRef}
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setSelected(0);
          }}
          onKeyDown={onKeyDown}
          placeholder={labels.placeholder}
          role="combobox"
          aria-expanded="true"
          aria-controls={listId}
          aria-activedescendant={results[selected] ? `${listId}-${results[selected].id}` : undefined}
          aria-label={labels.label}
          className="w-full border-b border-border bg-transparent px-4 py-3 font-mono text-sm text-parchment placeholder:text-muted focus:outline-none"
        />
        <ul id={listId} role="listbox" className="max-h-80 overflow-y-auto py-2">
          {results.length === 0 && <li className="px-4 py-3 text-sm text-muted">{labels.empty}</li>}
          {results.map((cmd, i) => {
            const header = cmd.group !== lastGroup ? cmd.group : null;
            lastGroup = cmd.group;
            return (
              <li key={cmd.id} role="presentation">
                {header && (
                  <p className="px-4 pb-1 pt-2 font-mono text-[10px] uppercase tracking-widest text-muted">{header}</p>
                )}
                <div
                  id={`${listId}-${cmd.id}`}
                  role="option"
                  aria-selected={i === selected}
                  onMouseEnter={() => setSelected(i)}
                  onClick={() => choose(cmd)}
                  className={`mx-2 flex cursor-pointer items-center justify-between gap-4 px-2 py-2 text-sm ${
                    i === selected ? "bg-obsidian text-parchment outline outline-1 outline-amethyst" : "text-muted"
                  }`}
                >
                  <span>{cmd.label}</span>
                  {cmd.hint && <span className="truncate font-mono text-[11px] text-muted">{cmd.hint}</span>}
                </div>
              </li>
            );
          })}
        </ul>
      </dialog>
    </>
  );
}
