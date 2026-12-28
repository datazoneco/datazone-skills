#!/usr/bin/env bash
# Lists what a studio app is MISSING. audit.sh finds what is wrong; this finds what is not there.
#   bash scripts/depth.sh "<project repo>" "<alias>"
# A miss is a question, not a verdict: build it, or say in the summary why this app does not need it.
set -u
REPO="${1:?project repo}"; APP="${2:?studio app alias}"
SRC="$REPO/studio/$APP/src"
[ -d "$SRC" ] || { echo "no such app: $SRC" >&2; exit 2; }
miss=0
code() { find "$SRC" -type f \( -name '*.ts' -o -name '*.tsx' \) -not -path '*/components/ui/*' -not -path '*/__tests__/*' -print0; }
app_code() { find "$SRC/pages" "$SRC/components/app" -type f -name '*.tsx' -print0 2>/dev/null; }
has() { code | xargs -0 grep -lE "$1" 2>/dev/null | grep -q .; }
count() { app_code | xargs -0 cat 2>/dev/null | grep -oE "$1" | wc -l | tr -d ' '; }
in_app() { app_code | xargs -0 grep -lE "$1" 2>/dev/null | grep -q .; }
check() { if eval "$2"; then printf '  ok    %s\n' "$1"; else printf '  MISS  %s\n        → %s\n' "$1" "$3"; miss=$((miss + 1)); fi; }

echo "Work"
check "each record has its own page"        'grep -qE "path=\"[^\"]*:[a-zA-Z]+\"" "$SRC/App.tsx"' "a detail route (/findings/:id), not only a dialog"
check "the detail page is reached by URL from its list" 'in_app "rowLink\(|<Link[^>]*to=\{(\`|\{)"' "rowLink on rows"
check "records the user writes"             'ls "$REPO"/objects/*.y*ml >/dev/null 2>&1' "a knowledge object for decisions, notes, settings"
check "server-side logic"                   'ls "$REPO"/actions/*.py >/dev/null 2>&1 || ls "$REPO"/flows/*.y*ml >/dev/null 2>&1' "an action for re-check, explain, draft, approve"
check "a write is confirmed to the user"    'has "toast\.(success|promise)"' "toast.success after every write"
echo "Orion"
check "Orion panel in the shell"            'has "<OrionPanel"' "OrionPanel (kit)"
check "Orion text or an Ask button on a page" 'in_app "<OrionCard|<AskOrion"' "OrionCard on the overview and the detail page"
check "instructions for the agent"          '[ -s "$REPO/orion-instructions.md" ] && ! grep -q "Describe what this project does" "$REPO/orion-instructions.md"' "orion-instructions.md is missing or still holds the template"
echo "Reading"
check "KPIs explain themselves"            '[ "$(count "<Kpi(Card|Tile)")" -le "$(count "help=[{\"]")" ] && in_app "<Kpi(Card|Tile)"' "help on every KpiCard"
check "KPIs lead to the list behind them"   'in_app "toLabel="' "to + toLabel on KpiCard"
check "filters live in the URL"             'in_app "useUrlState|useSearchParams|filtersFromSearch"' "useUrlState (lib/url.ts)"
check "in-app guide"                        'grep -qE "path=\"/?(guide|methodology|help)" "$SRC/App.tsx"' "a guide tab"
echo "Everywhere"
check "texts come from a dictionary"       '[ -f "$SRC/lib/dict.ts" ]' "lib/dict.ts, lib/dict-app.ts"
check "dark theme can be switched on"       'has "ThemeToggle"' "ThemeToggle in the header"
check "command palette"                     'has "<CommandPalette"' "CommandPalette (kit)"
check "tests"                               'find "$SRC" -name "*.test.ts*" | grep -vE "/(dict|format)\.test\." | grep -q .' "a test for the logic of this app; the kit tests do not count"
printf '\n%s missing.\n' "$miss"
[ "$miss" -eq 0 ]
