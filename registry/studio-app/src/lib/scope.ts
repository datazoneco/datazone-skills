/**
 * The app-wide scope: what every page is looking at (period, company, version). It lives in the URL and
 * every in-app link keeps it.
 */

/** Query keys of the scope, e.g. ["period", "company"]. Empty when the app has no scope selector. */
export const SCOPE_KEYS: readonly string[] = []

/** The scope part of a search string, for links between pages: `{ pathname: "/findings", search: scopeSearch(search) }`. */
export function scopeSearch(search: string): string {
  const from = new URLSearchParams(search)
  const out = new URLSearchParams()
  for (const k of SCOPE_KEYS) {
    const v = from.get(k)
    if (v) out.set(k, v)
  }
  const s = out.toString()
  return s ? `?${s}` : ""
}

/** `to("/findings", search)` → a link target that keeps the scope. */
export function scoped(pathname: string, search: string): { pathname: string; search: string } {
  return { pathname, search: scopeSearch(search) }
}
