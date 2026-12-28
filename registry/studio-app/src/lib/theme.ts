import { useSyncExternalStore } from "react"

import { APP_KEY } from "./app"

/** Light / dark / system theme: toggles the `dark` class on <html> that index.css keys on. Persisted (try/catch). */
export type Theme = "light" | "dark" | "system"

const KEY = `${APP_KEY}.theme`
const listeners = new Set<() => void>()

function read(): Theme {
  try {
    const v = window.localStorage.getItem(KEY)
    return v === "light" || v === "dark" ? v : "system"
  } catch {
    return "system"
  }
}

let theme: Theme = typeof window === "undefined" ? "system" : read()

function systemDark(): boolean {
  try {
    return window.matchMedia("(prefers-color-scheme: dark)").matches
  } catch {
    return false
  }
}

/** The theme actually shown (system resolved). */
export function resolvedTheme(): "light" | "dark" {
  return theme === "system" ? (systemDark() ? "dark" : "light") : theme
}

function apply() {
  document.documentElement.classList.toggle("dark", resolvedTheme() === "dark")
  listeners.forEach((f) => f())
}

/** Call once at startup: applies the stored theme and follows OS changes while on "system". */
export function initTheme(): void {
  apply()
  try {
    window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change", () => theme === "system" && apply())
  } catch {
    // matchMedia unavailable — stay on the stored/light theme
  }
}

export function setTheme(t: Theme): void {
  theme = t
  try {
    window.localStorage.setItem(KEY, t)
  } catch {
    // storage unavailable — lasts for this page view
  }
  apply()
}

function subscribe(f: () => void) {
  listeners.add(f)
  return () => listeners.delete(f)
}

export function useTheme(): { theme: Theme; resolved: "light" | "dark"; setTheme(t: Theme): void } {
  const t = useSyncExternalStore(subscribe, () => theme, () => theme)
  const resolved = useSyncExternalStore(subscribe, resolvedTheme, resolvedTheme)
  return { theme: t, resolved, setTheme }
}
