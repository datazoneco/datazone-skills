/**
 * Every call the app makes. Query endpoints are cached by the platform for an hour per parameter set, so:
 *   ep(name, params)        computed analytics, fixed until the next data run: cached is right
 *   ep(name, params, true)  records the app itself writes: sends a `synced_at` that changes after every write
 *   act(name, params)       an action endpoint: always a new request, returns its first row
 * Every endpoint read with `live` must declare a `synced_at` filter and render it into a SQL comment; an undeclared
 * parameter is a 400. An action behind `act` must accept a `synced_at` argument for the same reason.
 */
import { callEndpoint, DatazoneApiError, DatazoneAuthError } from "@/lib/datazone"
import { ENDPOINTS, endpointSlug } from "@/lib/resources"
import { markSessionExpired } from "@/lib/session"

type Params = Record<string, string | number | boolean | null | undefined>
export type Row = Record<string, unknown>
export type EndpointKey = keyof typeof ENDPOINTS

let writeVersion = Date.now()
/** Call after every write, so the next live reads skip the cache. */
export function bumpWrites(): void {
  writeVersion = Date.now()
}

/** Digits only: the value is rendered into a SQL comment. */
const stamp = (n: number) => String(n)

function clean(p: Params): Record<string, string> {
  const out: Record<string, string> = {}
  for (const [k, v] of Object.entries(p)) {
    if (v === null || v === undefined || v === "" || v === false) continue
    out[k] = v === true ? "1" : String(v)
  }
  return out
}

export async function guard<T>(run: () => Promise<T>): Promise<T> {
  try {
    return await run()
  } catch (e) {
    if (e instanceof DatazoneAuthError) markSessionExpired()
    throw e
  }
}

/** Reads retry a 5xx twice: the platform can answer 500 for a moment while a deploy reloads the endpoints. */
async function withRetry<T>(run: () => Promise<T>): Promise<T> {
  for (let i = 0; ; i++) {
    try {
      return await run()
    } catch (e) {
      if (i >= 2 || !(e instanceof DatazoneApiError) || e.status < 500) throw e
      await new Promise((r) => setTimeout(r, 800 * (i + 1)))
    }
  }
}

export function ep<T = Row>(name: EndpointKey, params: Params = {}, live = false): Promise<T[]> {
  return guard(async () => {
    if (import.meta.env.VITE_MOCK === "1") return (await import("@/dev/mock")).mockEndpoint(name, clean(params)) as T[]
    const slug = await endpointSlug(ENDPOINTS[name])
    const p = clean(params)
    if (live) p.synced_at = stamp(writeVersion)
    const { records } = await withRetry(() => callEndpoint<T>(slug, p))
    return records ?? []
  })
}

export function act<T = Row>(name: EndpointKey, params: Params = {}): Promise<T> {
  return guard(async () => {
    if (import.meta.env.VITE_MOCK === "1") return (await import("@/dev/mock")).mockEndpoint(name, clean(params))[0] as T
    const slug = await endpointSlug(ENDPOINTS[name])
    const { records } = await callEndpoint<T>(slug, { ...clean(params), synced_at: stamp(Date.now()) })
    bumpWrites() // an action may have changed records: the next live reads skip the cache
    if (!records?.length) throw new Error("No answer")
    return records[0]
  })
}
