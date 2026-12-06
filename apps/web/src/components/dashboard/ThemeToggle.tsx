import { Moon, Sun } from "lucide-react";
import { useLayoutEffect, useState, useSyncExternalStore } from "react";
import { Button } from "@/components/ui/button";

const themeKey = "service-pulse:theme";
const systemTheme = "(prefers-color-scheme: dark)";
type Theme = "light" | "dark";

function storedTheme(): Theme | null {
  try {
    const value = localStorage.getItem(themeKey);
    return value === "light" || value === "dark" ? value : null;
  } catch {
    return null;
  }
}

function subscribeToSystemTheme(notify: () => void) {
  const preference = window.matchMedia(systemTheme);
  preference.addEventListener("change", notify);
  return () => preference.removeEventListener("change", notify);
}

function getSystemTheme(): Theme {
  return window.matchMedia(systemTheme).matches ? "dark" : "light";
}

export function ThemeToggle() {
  const [preference, setPreference] = useState(storedTheme);
  const system = useSyncExternalStore(subscribeToSystemTheme, getSystemTheme);
  const theme = preference ?? system;
  const dark = theme === "dark";

  useLayoutEffect(() => {
    const root = document.documentElement;
    root.dataset.theme = theme;
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute(
        "content",
        getComputedStyle(root).getPropertyValue("--background").trim(),
      );
  }, [theme]);

  function toggleTheme() {
    const nextTheme = dark ? "light" : "dark";
    setPreference(nextTheme);
    try {
      localStorage.setItem(themeKey, nextTheme);
    } catch {
      // The active page still honors the selection when storage is unavailable.
    }
  }

  return (
    <Button
      variant="outline"
      className="theme-toggle"
      aria-label="Dark mode"
      aria-pressed={dark}
      title={dark ? "Switch to light mode" : "Switch to dark mode"}
      onClick={toggleTheme}
    >
      {dark ? <Sun aria-hidden="true" /> : <Moon aria-hidden="true" />}
    </Button>
  );
}
