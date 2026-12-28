/**
 * The raw Response of an API path, for bodies that are read as a stream (Orion's answers).
 * Kept out of lib/datazone.ts so that file stays exactly as the scaffold generated it.
 */
import { DatazoneApiError, DatazoneAuthError } from "@/lib/datazone"

/** Same rule as the scaffold's getApiRoot: `/api` under whatever prefix the app is served from. */
function apiRoot(): string {
  const served = (import.meta.env.BASE_URL || "/").match(/^(.*)\/studio\/[^/]+\/[^/]+\/?$/)
  return `${served ? served[1] : ""}/api`
}

export async function apiFetchRaw(path: string, init: RequestInit = {}): Promise<Response> {
  const response = await fetch(`${apiRoot()}${path}`, { ...init, credentials: "same-origin" })
  if (response.status === 401) throw new DatazoneAuthError()
  if (!response.ok) {
    const body = (await response.json().catch(() => null)) as { message?: string; detail?: unknown } | null
    throw new DatazoneApiError(response.status, (typeof body?.detail === "string" && body.detail) || body?.message || response.statusText)
  }
  return response
}
