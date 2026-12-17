/** Same locked palette as tailwind.config.ts, for canvas drawing. */
export const PALETTE = {
  obsidian: "#0E1113",
  surface: "#161B1E",
  border: "#262E33",
  parchment: "#EDEAE4",
  muted: "#9BA3A9",
  sage: "#6B9E78",
  amethyst: "#9D7CD8",
  amber: "#E0AF68",
} as const;

export type PaletteKey = keyof typeof PALETTE;
