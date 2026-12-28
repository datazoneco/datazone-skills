/** Data loading helpers. Each concern gets its own loader module that calls endpoints through lib/resources.ts. */
import { useEffect, useState } from "react"

export const num = (v: unknown): number => (typeof v === "number" ? v : Number(v))
export const bool = (v: unknown): boolean => v === true || v === 1 || v === "1" || v === "true"
export const str = (v: unknown): string => (v == null ? "" : String(v))

/**
 * loading → error → data, for any loader. `reload` keeps the old data on screen while it refetches.
 * Pass null while an input is missing: nothing loads and `loading` is false. `error` stays an Error, so ErrorState can
 * tell an expired session and a missing permission from the rest.
 */
export function useAsync<T>(load: (() => Promise<T>) | null, deps: unknown[]) {
  const [state, setState] = useState<{ data: T | null; error: unknown; loading: boolean }>({ data: null, error: null, loading: load !== null })
  const [nonce, setNonce] = useState(0)
  useEffect(() => {
    if (!load) {
      setState({ data: null, error: null, loading: false })
      return
    }
    let alive = true
    setState((s) => ({ ...s, loading: true, error: null }))
    load()
      .then((data) => alive && setState({ data, error: null, loading: false }))
      .catch((e) => alive && setState((s) => ({ data: s.data, error: e ?? new Error("Unknown error"), loading: false })))
    return () => {
      alive = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, nonce])
  return { ...state, reload: () => setNonce((n) => n + 1) }
}
