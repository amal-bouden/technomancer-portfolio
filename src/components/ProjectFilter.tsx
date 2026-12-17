"use client";

import { useState } from "react";

/** Filter chips for the project grid: sets data-filter on the grid, CSS hides the rest. */
export default function ProjectFilter({
  gridId,
  options,
  label,
}: {
  gridId: string;
  options: readonly { id: string; label: string }[];
  label: string;
}) {
  const [active, setActive] = useState("all");
  const pick = (id: string) => {
    setActive(id);
    document.getElementById(gridId)?.setAttribute("data-filter", id);
  };
  return (
    <div role="group" aria-label={label} className="mb-6 flex flex-wrap gap-2 print:hidden">
      {options.map((o) => (
        <button
          key={o.id}
          type="button"
          aria-pressed={active === o.id}
          onClick={() => pick(o.id)}
          className="border border-border px-3 py-1 font-mono text-xs uppercase tracking-widest text-muted hover:border-amethyst hover:text-parchment aria-pressed:border-amethyst aria-pressed:bg-amethyst aria-pressed:text-obsidian"
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
