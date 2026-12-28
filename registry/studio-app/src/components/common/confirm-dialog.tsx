import type { ReactNode } from "react"
import { Loader2 } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { useT } from "@/lib/i18n"

/**
 * The confirm step of every workflow transition and every destructive action. Controlled; cannot be dismissed
 * while `pending`. Footer order is fixed: ghost "Vazgeç", then the action (destructive when it deletes or locks).
 * `children` holds extra fields (a required note). `error` shows above the footer; the dialog stays open on failure.
 */
export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel,
  pendingLabel,
  onConfirm,
  pending,
  confirmDisabled,
  destructive,
  error,
  children,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  /** What happens, to what, and whether it can be undone. */
  description?: ReactNode
  /** A verb naming the action: "Sil", "Gönder", "Dönemi kapat". Never "Tamam" / "Evet". */
  confirmLabel: string
  pendingLabel?: string
  onConfirm: () => void
  pending?: boolean
  confirmDisabled?: boolean
  destructive?: boolean
  error?: string | null
  children?: ReactNode
}) {
  const t = useT()
  return (
    <Dialog open={open} onOpenChange={(next) => !pending && onOpenChange(next)}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          {description && <DialogDescription>{description}</DialogDescription>}
        </DialogHeader>
        {children}
        {error && <p className="text-sm text-destructive">{error}</p>}
        <DialogFooter>
          <Button type="button" variant="ghost" disabled={pending} onClick={() => onOpenChange(false)}>
            {t("action.cancel")}
          </Button>
          <Button type="button" variant={destructive ? "destructive" : "default"} disabled={pending || confirmDisabled} onClick={onConfirm}>
            {pending && <Loader2 className="animate-spin" />}
            {pending && pendingLabel ? pendingLabel : confirmLabel}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
