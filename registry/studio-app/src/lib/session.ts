import { useSyncExternalStore } from "react"

/** Set when any API call answers 401; the app shows a banner with a reload button (the cookie is httpOnly, nothing to renew). */
let expired = false
const listeners = new Set<() => void>()

export function markSessionExpired(): void {
  if (expired) return
  expired = true
  listeners.forEach((f) => f())
}

export function useSessionExpired(): boolean {
  return useSyncExternalStore(
    (f) => {
      listeners.add(f)
      return () => listeners.delete(f)
    },
    () => expired,
    () => false,
  )
}
