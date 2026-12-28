import { useCallback } from "react"
import { useSearchParams } from "react-router-dom"

/** List state in the URL: single values, repeated keys for multi-filters, `page` reset on every filter change.
 * Paging itself must keep it: `set({ page: String(n) }, true)`. */
export function useUrlState() {
  const [params, setParams] = useSearchParams()
  const get = (k: string, d = "") => params.get(k) ?? d
  const all = (k: string) => params.getAll(k)
  const set = useCallback(
    (changes: Record<string, string | string[] | null>, keepPage = false) =>
      setParams(
        (prev) => {
          const p = new URLSearchParams(prev)
          for (const [k, v] of Object.entries(changes)) {
            p.delete(k)
            if (Array.isArray(v)) v.forEach((x) => p.append(k, x))
            else if (v) p.set(k, v)
          }
          if (!keepPage) p.delete("page")
          return p
        },
        { replace: true },
      ),
    [setParams],
  )
  return { params, get, all, set }
}

/** Rows per page of a table; a card feed uses 24. */
export const PAGE_SIZE = 50
