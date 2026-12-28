import { Languages, Monitor, Moon, Sparkles, Sun } from "lucide-react"

import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { DropdownMenu, DropdownMenuContent, DropdownMenuLabel, DropdownMenuRadioGroup, DropdownMenuRadioItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { useOrion } from "@/context/orion-context"
import { useLang, useT, type Lang } from "@/lib/i18n"
import { useMe } from "@/lib/me"
import { useTheme, type Theme } from "@/lib/theme"
import { cn } from "@/lib/utils"

/** The Orion button: the only teal thing in the header. The label hides on narrow screens. */
export function OrionButton({ className }: { className?: string }) {
  const t = useT()
  const { setOpen } = useOrion()
  return (
    <Button variant="outline" size="sm" className={cn("gap-1.5 border-ai/40 text-ai-foreground hover:bg-ai/10 hover:text-ai-foreground", className)} onClick={() => setOpen(true)} aria-label={t("orion.open")}>
      <Sparkles className="text-ai" />
      <span className="hidden xl:inline">{t("orion.name")}</span>
    </Button>
  )
}

export function LangToggle({ className }: { className?: string }) {
  const t = useT()
  const { lang, setLang } = useLang()
  return (
    <ToggleGroup type="single" size="sm" variant="outline" value={lang} onValueChange={(v) => v && setLang(v as Lang)} aria-label={t("header.language")} className={className}>
      <ToggleGroupItem value="tr" className="px-2.5 text-xs">
        <Languages className="hidden sm:block" />
        TR
      </ToggleGroupItem>
      <ToggleGroupItem value="en" className="px-2.5 text-xs">
        EN
      </ToggleGroupItem>
    </ToggleGroup>
  )
}

export function ThemeToggle() {
  const t = useT()
  const { theme, resolved, setTheme } = useTheme()
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" aria-label={t("header.theme")}>
          {resolved === "dark" ? <Moon /> : <Sun />}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuLabel>{t("header.theme")}</DropdownMenuLabel>
        <DropdownMenuRadioGroup value={theme} onValueChange={(v) => setTheme(v as Theme)}>
          <DropdownMenuRadioItem value="light">
            <Sun /> {t("theme.light")}
          </DropdownMenuRadioItem>
          <DropdownMenuRadioItem value="dark">
            <Moon /> {t("theme.dark")}
          </DropdownMenuRadioItem>
          <DropdownMenuRadioItem value="system">
            <Monitor /> {t("theme.system")}
          </DropdownMenuRadioItem>
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

function initials(s: string): string {
  const parts = s.replace(/@.*/, "").split(/[\s._-]+/).filter(Boolean)
  return (parts.slice(0, 2).map((p) => p[0]).join("") || "?").toLocaleUpperCase("tr-TR")
}

export function UserAvatar({ className }: { className?: string }) {
  const t = useT()
  const me = useMe()
  const label = me?.name ?? me?.email ?? ""
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Avatar className={cn("size-8 shrink-0", className)}>
          <AvatarFallback className="text-xs">{label ? initials(label) : ""}</AvatarFallback>
        </Avatar>
      </TooltipTrigger>
      {me && (
        <TooltipContent>
          {me.name ? `${me.name} · ` : ""}
          {t("header.signed_in", { email: me.email })}
        </TooltipContent>
      )}
    </Tooltip>
  )
}
