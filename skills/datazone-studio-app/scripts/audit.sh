#!/usr/bin/env bash
# Finds the places where a studio app departs from the standard.
#   bash scripts/audit.sh "<path to studio/<alias>/src>"
# Every hit is a place to LOOK AT, not a verdict: read the line before reporting or changing it.
# AUDIT_MIGRATION=1 adds the checks for apps built before the kit: old token names, non-English routes and query keys.
# The kit itself reports nothing. Excluded everywhere: components/ui (shadcn's code), tests, the logo,
# the kit's own shared components, and canvas renderers listed in AUDIT_SKIP (regex on the path).
set -u
SRC="${1:-src}"
[ -d "$SRC" ] || { echo "no such folder: $SRC" >&2; exit 2; }
cd "$SRC" || exit 2
SKIP="${AUDIT_SKIP:-^$}"
total=0

files() {
  find . -type f \( -name '*.tsx' -o -name '*.ts' \) \
    -not -path './components/ui/*' -not -path '*/__tests__/*' -not -name '*.test.ts' -not -name '*.test.tsx' \
    -not -path './components/brand/*' -not -path './dev/*' | grep -Ev "$SKIP"
}

# check "<title>" "<what to use instead>" "<regex>" ["<path regex to leave out>"]
check() {
  local title="$1" fix="$2" re="$3" omit="${4:-^$}" out n
  out=$(files | grep -Ev "$omit" | tr '\n' '\0' | xargs -0 grep -nE "$re" 2>/dev/null | grep -vE '(width|height|left|right|top|flexBasis): *`')
  [ -z "$out" ] && return
  n=$(printf '%s\n' "$out" | wc -l | tr -d ' ')
  total=$((total + n))
  printf '\n== %s (%s)\n   → %s\n' "$title" "$n" "$fix"
  printf '%s\n' "$out" | cut -c1-190 | head -"${AUDIT_MAX:-12}"
  [ "$n" -gt "${AUDIT_MAX:-12}" ] && printf '   … %s more\n' "$((n - ${AUDIT_MAX:-12}))"
}

KIT='^\./components/(common|layout|orion|charts)/|^\./lib/(format|status|app|dict|i18n)\.tsx?$|^\./lib/i18n/|^\./lib/dict/'
PAL='red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose|slate|gray|zinc|stone'

echo "Auditing $(pwd)"

# ---- colour
check "Hex colour outside index.css" "a token; add it to index.css in both themes" \
  '#[0-9a-fA-F]{6}\b|#[0-9a-fA-F]{3}\b[^0-9a-zA-Z]' ''
check "Tailwind palette class" "a semantic token (ai, info, success, warning, destructive, sev-*, viz-*)" \
  "(bg|text|border|from|to|via|ring|fill|stroke|outline|decoration)-(l-|r-|t-|b-|x-|y-)?($PAL)-[0-9]{2,3}"
check "error token" "destructive" '(text|bg|border|ring)-error\b|var\(--error\)'
check "chart-1…5 used as a meaning" "ai for Orion, info / tones for status, viz-* in charts" \
  '(text|bg|border|ring|fill|stroke|from|to)-(l-|r-|t-|b-)?chart-[1-5]|var\(--chart-[1-5]\)'
check "info on the same line as AI" "ai / ai-foreground" '(border|bg|text)-info[^"]*".*(Sparkles|[Oo]rion|[Aa]ssistant)|(Sparkles|Bot).*text-info'

# ---- surfaces, titles
check "Hand-written card surface" "Card / Panel (the bulk bar and floating bars are the exception)" \
  'rounded-(lg|xl)( [a-z0-9:/\[\]._-]+)* border( [a-z0-9:/\[\]._-]+)* bg-card' "$KIT"
check "shadow-xs on a card" "Card (shadow-sm); inputs and composers may keep it" 'bg-card[^"]*shadow-xs|shadow-xs[^"]*bg-card' "$KIT"
check "h1 outside the shell" "PageHeader (h2); the app name is the only h1" '<h1\b' "$KIT"
check "Inline page or section title" "PageHeader / Panel title" '<h2 className="[^"]*text-(lg|xl|2xl|3xl)' "$KIT"
check "Oversized KPI figure" "KpiCard (text-2xl)" 'text-\[2rem\]|text-3xl[^"]*font-semibold[^"]*tabular-nums|tabular-nums[^"]*text-3xl' "$KIT"
check "Uppercase label" "sentence case, everywhere" '"[^"]*\buppercase\b[^"]*"' "$KIT"
check "Local Section / Panel / Tile / PageTitle component" "components/common" \
  'export function (Section|Panel|Tile|KpiTile|PageTitle|SectionHeader)\b' "$KIT"

# ---- status, severity
check "Tone / tint map outside lib/status.ts" "one map per vocabulary in lib/status.ts → StatusBadge" \
  '(const|export const) [A-Z_]*(TONE|TINT|TONES|STYLE|BADGE|COLOR|COLOUR)[A-Z_]*\b[^=]*=|function [a-z]+(Tone|Tint|Color|Colour)\(' "$KIT"
check "Badge styled from a map" "StatusBadge / SeverityBadge" '<Badge[^>]*className=\{cn\([^)]*[A-Z_]{4,}\[' "$KIT"

# ---- numbers, copy
check "Number or date formatted in place" "lib/format.ts" \
  '\.toFixed\(|\.toLocaleString\(|\.toLocaleDateString\(|Intl\.(NumberFormat|DateTimeFormat)\(|[`>]%\{|\}%[`<]' '^\./lib/format\.ts$'
check "Hard-coded locale" "the lang argument of lib/format.ts" '"(tr-TR|en-US|en-GB)"' '^\./lib/format\.ts$|^\./components/layout/header-controls\.tsx$'
check "Inline tr / en pair" "a dict key" '\btx\(\s*["`]'
check "Literal button text" "t(\"action.…\")" '>\s*(Save|Cancel|Delete|Close|Submit|Apply|Edit|Add)\s*<'
check "Assistant named in copy (dictionary files)" "Orion" \
  "(tr|en): *[\"'\`][^\"'\`]*([Aa]sistan|[Aa]ssistant|\bBot\b)" '^\./lib/app\.ts$'
check "Vendor, model or engine named in copy" "Orion / \"Datazone view\" / business words" \
  "(tr|en): *[\"'\`][^\"'\`]*(Claude|Anthropic|GPT|OpenAI|Gemini|ClickHouse|\bSQL\b|\bLLM\b)"
check "Several cancel keys" "action.cancel" 't\("([b-z][a-z_]*|a[abd-z][a-z_]*)\.([a-z_]+\.)*cancel"\)' "$KIT"

# ---- behaviour
check "Native confirm / prompt / alert" "ConfirmDialog / Dialog" 'window\.(confirm|prompt|alert)\(|[^.a-zA-Z](confirm|prompt)\(t\('
check "Outline cancel in a dialog" "variant=\"ghost\"" 'variant="outline".*\{t\("[a-z_.]*cancel"\)|variant="outline".*(onOpenChange|setOpen|onClose)\(false\)' "$KIT"
check "View state kept in useState" "useSearchParams (filters, sort, page, tab, selected record)" \
  'const \[(q|query|search|term|filter|filters|sort|sortBy|page|tab|view|selected|selectedId|expanded)[, ]' "$KIT"
check "Save bar at the bottom" "SaveBar under the tabs (a bulk bar stays at the bottom)" 'sticky bottom-(0|4)' 'bulk'
check "Raw table" "shadcn Table (markdown answers and the grid wrapper excepted)" '<table\b' "$KIT|markdown"
check "Search input size" "Input className=\"h-8 pl-8\"" '(h-9|h-10)[^"]*pl-(8|9|10)|rounded-full[^"]*pl-(8|9)' "$KIT"
check "Text arrows" "lucide TrendingUp / TrendingDown via KpiCard delta" '[↗↘↑↓▲▼]'

# ---- only when moving an app built before the kit (AUDIT_MIGRATION=1)
if [ "${AUDIT_MIGRATION:-0}" = 1 ]; then
  check "Old app-specific tokens" "see the rename table" \
    'accent-orion|viz-budget|viz-actual|var\(--plan\)|var\(--actual\)|(bg|text|border)-(plan|actual)\b|status-(draft|submitted|approved|revision|not-started)|warning-soft|chart-bar|(bg|text|border)-brand'
  check "Non-English route" "English lower-case paths (redirect the old ones for one release)" \
    'path="/?(uyari|uyarilar|bulgu|bulgular|ayar|ayarlar|dava|davalar|durusma|durusmalar|dokuman|dokumanlar|sirket|kilavuz|ozet|graf|analitik|asistan|kontrol|rapor|raporlar|senaryo|stok|bayi|gezgin|kalite|konsensus|mizan)[/":]|path="[^"]*[çğıöşüÇĞİÖŞÜ]'
  check "Non-English query key" "q, status, severity, sort, page, view, tab, period, company, version" \
    "\.(get|getAll|set|delete|has)\([\"'](ara|sayfa|onem|tema|donem|sirket|kontrol|gorunum|segment|bayi|hesap|duzeltilen|kopru)[\"']"
fi

printf '\n%s place(s) to look at.\n' "$total"
[ "$total" -eq 0 ]
