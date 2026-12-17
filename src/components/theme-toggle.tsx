"use client";
import { useSyncExternalStore } from "react";
import { Moon, Sun } from "lucide-react";
import { cn } from "@/lib/utils";

const COLORS = { dark: "#060608", light: "#fafafb" } as const;

function applyTheme(t: "dark" | "light") {
  document.documentElement.classList.toggle("dark", t === "dark");
  document.cookie = `uv_theme=${t}; path=/; max-age=31536000; samesite=lax`;
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", COLORS[t]);
  window.dispatchEvent(new Event("uv-theme"));
}
const subscribe = (cb: () => void) => { window.addEventListener("uv-theme", cb); return () => window.removeEventListener("uv-theme", cb); };
const current = () => (document.documentElement.classList.contains("dark") ? "dark" : "light") as "dark" | "light";

/** Switches between premium black and light. Purely visual: no data or behaviour changes. */
export function ThemeToggle({ className, withLabel }: { className?: string; withLabel?: boolean }) {
  const theme = useSyncExternalStore(subscribe, current, () => null);
  const next = theme === "dark" ? "light" : "dark";
  return (
    <button type="button" aria-label={theme ? `Switch to ${next} mode` : "Switch theme"} title="Switch theme"
      onClick={() => applyTheme(next)}
      className={cn("inline-flex items-center gap-2 rounded-full p-2 text-zinc-600 transition hover:bg-zinc-100 hover:text-zinc-900", className)}>
      {theme === "light" ? <Moon className="size-5" /> : <Sun className="size-5" />}
      {withLabel && <span className="text-sm font-medium">{theme === "light" ? "Dark mode" : "Light mode"}</span>}
    </button>
  );
}
