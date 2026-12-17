/** Night (dark) / day (light) theme, stored in this browser. */
export type Theme = "dark" | "light";

export const THEME_KEY = "technomancer:theme";
export const THEME_EVENT = "portfolio:theme";

export function getTheme(): Theme {
  return document.documentElement.dataset.theme === "light" ? "light" : "dark";
}

export function setTheme(theme: Theme) {
  document.documentElement.dataset.theme = theme;
  try {
    window.localStorage.setItem(THEME_KEY, theme);
  } catch {
    /* storage unavailable */
  }
  window.dispatchEvent(new CustomEvent<Theme>(THEME_EVENT, { detail: theme }));
}

export function toggleTheme() {
  setTheme(getTheme() === "light" ? "dark" : "light");
}

/**
 * Runs before first paint (inlined in <head>) so there is no flash:
 * saved choice first, otherwise the visitor's system preference.
 */
export const themeBootScript = `(function(){try{var t=localStorage.getItem("${THEME_KEY}");if(!t)t=matchMedia("(prefers-color-scheme: light)").matches?"light":"dark";document.documentElement.dataset.theme=t;}catch(e){}})();`;
