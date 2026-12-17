"use client";

import { useEffect, useState } from "react";
import { THEME_EVENT, getTheme, toggleTheme, type Theme } from "@/lib/theme";

interface ThemeToggleProps {
  labels: { toLight: string; toDark: string };
}

/** Nav button mirroring the window in the room: sun by day, moon by night. */
export default function ThemeToggle({ labels }: ThemeToggleProps) {
  const [theme, setThemeState] = useState<Theme | null>(null);

  useEffect(() => {
    setThemeState(getTheme());
    const onChange = (e: Event) => setThemeState((e as CustomEvent<Theme>).detail);
    window.addEventListener(THEME_EVENT, onChange);
    return () => window.removeEventListener(THEME_EVENT, onChange);
  }, []);

  const light = theme === "light";
  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-pressed={light}
      aria-label={light ? labels.toDark : labels.toLight}
      title={light ? labels.toDark : labels.toLight}
      className="inline-flex h-7 w-7 cursor-pointer items-center justify-center border border-border text-amber hover:border-amber"
    >
      {/* tiny pixel sun by day, crescent moon by night */}
      {light ? (
        <svg viewBox="0 0 9 9" width="15" height="15" shapeRendering="crispEdges" aria-hidden="true" className="pixelated">
          <rect x="3" y="2" width="3" height="5" fill="currentColor" />
          <rect x="2" y="3" width="5" height="3" fill="currentColor" />
          <rect x="4" y="0" width="1" height="1" fill="currentColor" />
          <rect x="4" y="8" width="1" height="1" fill="currentColor" />
          <rect x="0" y="4" width="1" height="1" fill="currentColor" />
          <rect x="8" y="4" width="1" height="1" fill="currentColor" />
          <rect x="1" y="1" width="1" height="1" fill="currentColor" />
          <rect x="7" y="1" width="1" height="1" fill="currentColor" />
          <rect x="1" y="7" width="1" height="1" fill="currentColor" />
          <rect x="7" y="7" width="1" height="1" fill="currentColor" />
        </svg>
      ) : (
        <svg viewBox="0 0 9 9" width="15" height="15" shapeRendering="crispEdges" aria-hidden="true" className="pixelated">
          <rect x="3" y="1" width="3" height="1" fill="currentColor" />
          <rect x="2" y="2" width="2" height="1" fill="currentColor" />
          <rect x="1" y="3" width="2" height="3" fill="currentColor" />
          <rect x="2" y="6" width="2" height="1" fill="currentColor" />
          <rect x="3" y="7" width="4" height="1" fill="currentColor" />
          <rect x="6" y="6" width="2" height="1" fill="currentColor" />
          <rect x="7" y="2" width="1" height="1" fill="currentColor" opacity="0.6" />
        </svg>
      )}
    </button>
  );
}
