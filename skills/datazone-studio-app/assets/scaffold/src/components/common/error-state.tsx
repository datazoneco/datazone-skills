import { AlertCircle } from "lucide-react"

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { DatazoneApiError, DatazoneAuthError } from "@/lib/datazone"
import { useT } from "@/lib/i18n"

export interface ErrorStateProps {
  error: unknown
  title?: string
  onRetry?: () => void
}

/** An error as the user can act on it: session expiry → reload, 403 → permission message, else the API text. */
export function ErrorState({ error, title, onRetry }: ErrorStateProps) {
  const t = useT()
  const session = error instanceof DatazoneAuthError
  const raw = error instanceof Error ? error.message : String(error ?? "")
  const text = session
    ? t("error.session")
    : error instanceof DatazoneApiError && error.status === 403
      ? t("error.forbidden", { message: raw })
      : raw
  return (
    <Alert variant="destructive">
      <AlertCircle />
      <AlertTitle>{title ?? t("error.title")}</AlertTitle>
      <AlertDescription>
        <p className="break-words">{text}</p>
        {(session || onRetry) && (
          <Button size="sm" variant="outline" className="mt-2" onClick={session ? () => window.location.reload() : onRetry}>
            {session ? t("action.reload_page") : t("action.retry")}
          </Button>
        )}
      </AlertDescription>
    </Alert>
  )
}
