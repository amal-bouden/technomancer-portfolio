import type { Config } from "tailwindcss";

/**
 * Locked "Dark Botanical & Arcane" palette, as theme tokens.
 * Token names come from the dark theme; their values switch with the lamp
 * (light mode) through CSS variables in app/globals.css. Do not add colors
 * here. Canvas code reads the fixed dark values from src/lib/palette.ts.
 */
const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./src/**/*.{ts,tsx}"],
  theme: {
    colors: {
      transparent: "transparent",
      current: "currentColor",
      obsidian: "var(--bg-obsidian)",
      surface: "var(--surface-cauldron)",
      border: "var(--border-subtle)",
      parchment: "var(--text-parchment)",
      muted: "var(--text-muted)",
      sage: "var(--accent-sage)",
      amethyst: "var(--accent-amethyst)",
      amber: "var(--accent-amber)",
    },
    extend: {
      fontFamily: {
        sans: ["var(--font-geist)", "ui-sans-serif", "system-ui", "sans-serif"],
        mono: ["var(--font-jetbrains)", "ui-monospace", "monospace"],
        /* Game UI (title, menus, dialogue). Pixelify Sans, set in app/layout.tsx. */
        game: ["var(--font-game, var(--font-jetbrains))", "ui-monospace", "monospace"],
      },
      maxWidth: {
        content: "80rem",
      },
    },
  },
};

export default config;
