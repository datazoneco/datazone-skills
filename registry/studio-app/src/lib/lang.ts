import { useSyncExternalStore } from "react"

import { APP_KEY, DEFAULT_LANG } from "./app"

/**
 * The UI language as a tiny external store, so non-React helpers (lib/format.ts) can read it too.
 * Persisted in localStorage when available (try/catch: storage may be blocked).
 */
export type Lang = "tr" | "en"

const KEY = `${APP_KEY}.lang`
const listeners = new Set<() => void>()

function read(): Lang {
  try {
    const v = window.localStorage.getItem(KEY)
    return v === "tr" || v === "en" ? v : DEFAULT_LANG
  } catch {
    return DEFAULT_LANG
  }
}

let lang: Lang = typeof window === "undefined" ? DEFAULT_LANG : read()

export function getLang(): Lang {
  return lang
}

export function setLang(l: Lang): void {
  if (l === lang) return
  lang = l
  try {
    window.localStorage.setItem(KEY, l)
  } catch {
    // storage unavailable — the choice lasts for this page view only
  }
  if (typeof document !== "undefined") document.documentElement.lang = l
  listeners.forEach((f) => f())
}

function subscribe(f: () => void) {
  listeners.add(f)
  return () => listeners.delete(f)
}

export function useLangValue(): Lang {
  return useSyncExternalStore(subscribe, getLang, getLang)
}
