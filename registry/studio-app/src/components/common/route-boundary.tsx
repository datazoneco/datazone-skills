import { Component, type ErrorInfo, type ReactNode } from "react"

import { ErrorState } from "@/components/common/error-state"

/** Dynamic-import failures (a new deploy replaced the chunk) only recover with a full reload. */
export function isChunkLoadError(e: unknown): boolean {
  const msg = e instanceof Error ? `${e.name} ${e.message}` : String(e ?? "")
  return /ChunkLoadError|Failed to fetch dynamically imported module|error loading dynamically imported module|Importing a module script failed/i.test(msg)
}

interface Props {
  children: ReactNode
  /** Changing the key (the route) resets the boundary. */
  resetKey?: string
}

/** Catches render errors (and failed lazy chunk loads) of one route so the header and tabs stay usable. */
export class RouteBoundary extends Component<Props, { error: unknown; key?: string }> {
  state: { error: unknown; key?: string } = { error: null, key: this.props.resetKey }

  static getDerivedStateFromError(error: unknown) {
    return { error: error ?? new Error("Unknown error") }
  }

  static getDerivedStateFromProps(props: Props, state: { error: unknown; key?: string }) {
    return props.resetKey !== state.key ? { error: null, key: props.resetKey } : null
  }

  componentDidCatch(error: unknown, info: ErrorInfo) {
    console.error("Route error", error, info.componentStack)
  }

  render() {
    if (this.state.error) {
      return <ErrorState error={this.state.error} onRetry={() => (isChunkLoadError(this.state.error) ? window.location.reload() : this.setState({ error: null }))} />
    }
    return this.props.children
  }
}
