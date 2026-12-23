// Theme = the visitor's choice (localStorage) or, without one, the device setting — and it follows device changes live.
export type Theme = "dark" | "light";
export const THEME_KEY = "theme";

export function resolveTheme(stored: string | null, deviceLight: boolean): Theme {
  return stored === "light" || stored === "dark" ? stored : deviceLight ? "light" : "dark";
}

/** Runs inline in <head> before the first paint, so there is no flash of the wrong theme. Self-contained on purpose. */
export function themeBootstrap(key: string) {
  const device = window.matchMedia("(prefers-color-scheme: light)");
  const apply = () => {
    let stored: string | null = null;
    try {
      stored = localStorage.getItem(key);
    } catch {}
    document.documentElement.dataset.theme = stored === "light" || stored === "dark" ? stored : device.matches ? "light" : "dark";
  };
  apply();
  device.addEventListener("change", apply);
}

export const THEME_SCRIPT = `(${themeBootstrap.toString()})(${JSON.stringify(THEME_KEY)})`;
