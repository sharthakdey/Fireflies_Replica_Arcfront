"use client";

import { Moon, Sun } from "lucide-react";
import { useEffect, useState } from "react";

const themeKey = "meetly-workspace-theme";

export default function ThemeSwitch({ className }: { className?: string }) {
  const [dark, setDark] = useState(false);
  useEffect(() => {
    function sync() {
      let saved: string | null = null;
      try { saved = localStorage.getItem(themeKey); } catch {}
      const theme = saved ?? document.documentElement.dataset.workspaceTheme;
      document.documentElement.dataset.workspaceTheme = theme === "dark" ? "dark" : "light";
      setDark(theme === "dark");
    }
    sync();
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, []);
  const label = dark ? "Switch to light mode" : "Switch to dark mode";
  return <button type="button" className={className} title={label} aria-label={label} onClick={() => {
    const theme = dark ? "light" : "dark";
    document.documentElement.dataset.workspaceTheme = theme;
    setDark(!dark);
    try { localStorage.setItem(themeKey, theme); } catch {}
  }}>{dark ? <Sun size={18} /> : <Moon size={18} />}</button>;
}
