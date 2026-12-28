/** Text Orion wrote about a subject ("overview", "finding:F-0142"), stored server-side so a revisit is instant. */
import { useCallback, useEffect, useState } from "react"

import { useLangValue } from "@/lib/lang"

export interface Insight {
  text: string
  created_at?: string | null
  stale?: boolean
}

/**
 * `load(subject, lang, force)` calls the app's explain action (the datazone-studio-app skill, references/ai.md), e.g.
 * `(subject, lang, force) => act<Insight>("explain", { subject, lang, force })`. Pass a stable function.
 */
export function useInsight(load: (subject: string, lang: string, force: boolean) => Promise<Insight>, subject: string | null) {
  const lang = useLangValue()
  const [state, setState] = useState<{ data: Insight | null; loading: boolean; error: string | null }>({ data: null, loading: false, error: null })
  const [run, setRun] = useState({ n: 0, force: false })

  useEffect(() => {
    if (!subject) return
    let alive = true
    setState((s) => ({ data: run.force ? s.data : null, loading: true, error: null }))
    load(subject, lang, run.force)
      .then((data) => alive && setState({ data, loading: false, error: null }))
      .catch((e) => alive && setState((s) => ({ data: s.data, loading: false, error: e instanceof Error ? e.message : String(e) })))
    return () => {
      alive = false
    }
  }, [load, subject, lang, run])

  const generate = useCallback(() => setRun((r) => ({ n: r.n + 1, force: true })), [])
  return { ...state, generate }
}
