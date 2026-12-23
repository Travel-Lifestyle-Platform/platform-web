"use client";

import { Moon, Sun } from "lucide-react";
import { THEME_KEY, type Theme } from "@/lib/theme";

/** Switches the theme at once and remembers the choice on this device. */
export function ThemeToggle() {
  const toggle = () => {
    const next: Theme = document.documentElement.dataset.theme === "light" ? "dark" : "light";
    document.documentElement.dataset.theme = next;
    try {
      localStorage.setItem(THEME_KEY, next);
    } catch {}
  };
  // Both icons render; CSS shows the one for the other theme, so server and client markup match.
  return (
    <button
      type="button"
      onClick={toggle}
      aria-label="Switch light or dark theme"
      className="flex size-9 cursor-pointer items-center justify-center rounded-full text-muted-foreground hover:bg-accent hover:text-foreground"
    >
      <Sun className="hidden size-[18px] dark:block" aria-hidden />
      <Moon className="block size-[18px] dark:hidden" aria-hidden />
    </button>
  );
}
