#!/usr/bin/env python3
"""Writes registry.json, the shadcn registry of the studio app kit in registry/studio-app/.

    python3 scripts/build-registry.py            # after any change to the kit
    python3 scripts/build-registry.py --check    # exit 1 when registry.json is out of date

Each item carries its file and every kit file that file imports, so it has no registryDependencies: those would
drop the branch or tag an agent asked for, and would tie a fork to this repository.
"""

import json
import re
import sys
from pathlib import Path

REPO = Path(__file__).resolve().parent.parent
KIT = REPO / "registry" / "studio-app"
SRC = KIT / "src"
OUT = REPO / "registry.json"

# Files an app fills in itself. Only `starter` and `app-base` write them; installing a component never does.
SEED = {
    "src/index.css",
    "src/components/layout/nav.ts",
    "src/dev/mock.ts",
    "src/lib/app.ts",
    "src/lib/datazone.ts",
    "src/lib/dict-app.ts",
    "src/lib/resources.ts",
    "src/lib/scope.ts",
    "src/lib/status.ts",
    "src/lib/utils.ts",
}
# Every app has these packages already, at its own version.
BASE_PACKAGES = {"react", "react-dom", "react-router-dom", "clsx", "tailwind-merge", "class-variance-authority"}
# index.html holds the {{APP_NAME}} placeholder; `studio-app create` writes it with the real name.
NOT_SHIPPED = {"index.html"}
# What an app without the kit keeps for itself when it takes `app-base`.
OWN_IN_EXISTING_APP = {"src/App.tsx", "src/lib/datazone.ts", "src/lib/utils.ts"}

DESCRIPTIONS = {
    "src/components/brand/datazone-logo.tsx": "The Datazone logo for the header.",
    "src/components/charts/chart-kit.tsx": "Shared recharts parts: axes, grid, bar and line defaults, colours, frame, tooltip, legend.",
    "src/components/common/bits.tsx": "Page parts: card block with loading and error states, info tooltip, value chip, entity tag, pager, save bar.",
    "src/components/common/confirm-dialog.tsx": "Confirmation for destructive and workflow steps.",
    "src/components/common/empty-state.tsx": "Empty state: icon, title, why it is empty, what to do.",
    "src/components/common/error-state.tsx": "Error state with retry.",
    "src/components/common/kpi-card.tsx": "KPI tile and KPI row: value, help, delta, link to the list behind it.",
    "src/components/common/list-bits.tsx": "List page parts: search box, multi-value filter, clear filters, sortable header, whole-row link, back link.",
    "src/components/common/page-header.tsx": "Page title, subtitle, back link and actions.",
    "src/components/common/page-skeleton.tsx": "Loading skeleton of a page.",
    "src/components/common/route-boundary.tsx": "Error boundary around a route, also for chunks missing after a new build.",
    "src/components/common/session-banner.tsx": "Banner shown when the session has expired.",
    "src/components/common/status-badge.tsx": "Status and severity badges: icon, label and colour.",
    "src/components/layout/app-shell.tsx": "App shell: header, breadcrumb, tabs, scope slot, Orion button, banners.",
    "src/components/layout/command-palette.tsx": "Command palette (Cmd+K).",
    "src/components/layout/context-strip.tsx": "Strip with data freshness and recompute.",
    "src/components/layout/header-controls.tsx": "Header controls: Orion button, language and theme switch, user avatar.",
    "src/components/orion/ask-orion.tsx": "Button that asks Orion a question with the facts on screen.",
    "src/components/orion/markdown-lite.tsx": "Small markdown renderer for Orion's answers.",
    "src/components/orion/orion-card.tsx": "Card with Orion's stored explanation or brief.",
    "src/components/orion/orion-panel.tsx": "Orion chat in a side panel.",
    "src/context/orion-context.tsx": "Orion chat state; useOrion().ask() opens the panel.",
    "src/lib/agent.ts": "Orion transport: find the agent, create a chat, stream an answer.",
    "src/lib/api.ts": "Endpoint calls by name: ep() for queries, act() for actions, with the endpoint cache handled.",
    "src/lib/data.ts": "useAsync for loading data; num, str and bool converters.",
    "src/lib/dict.ts": "The kit's own dictionary, English and Turkish.",
    "src/lib/format.ts": "Number, money, percent, date and duration formats.",
    "src/lib/i18n.ts": "t() and useT() over the dictionaries.",
    "src/lib/insight.ts": "Loads and refreshes Orion's stored text for a record.",
    "src/lib/lang.ts": "Current language: get, set, subscribe.",
    "src/lib/me.ts": "The signed-in user.",
    "src/lib/objects.ts": "Knowledge object records: list, create, update, history.",
    "src/lib/session.ts": "Session expiry state.",
    "src/lib/stream.ts": "Raw fetch for streamed answers.",
    "src/lib/theme.ts": "Light and dark theme switch.",
    "src/lib/url.ts": "List state in the URL: filters, sort, page.",
    "src/lib/xlsx.ts": "Excel export.",
}

IMPORT = re.compile(r"""(?:\bfrom|\bimport)\s*\(?\s*["']([^"']+)["']""")
EXPORT = re.compile(r"^export (?:async )?(?:function|const) ([A-Za-z0-9_]+)", re.M)


def rel(path):
    return path.relative_to(KIT).as_posix()


def resolve(importer, spec):
    """The kit file an import points at; None for a package."""
    if not spec.startswith(("@/", ".")):
        return None
    base = SRC / spec[2:] if spec.startswith("@/") else (importer.parent / spec).resolve()
    for candidate in (base, base.with_name(base.name + ".ts"), base.with_name(base.name + ".tsx")):
        if candidate.is_file():
            return candidate
    sys.exit(f"{rel(importer)}: cannot resolve {spec}")


def pinned(packages, versions, where):
    missing = sorted(p for p in packages if p not in versions)
    if missing:
        sys.exit(f"{where}: not in the kit's package.json: {', '.join(missing)}")
    return [f"{p}@{versions[p]}" for p in sorted(packages)]


def closure(start):
    """The file, the kit files it needs, and the packages they import."""
    seen, packages, todo = set(), set(), [start]
    while todo:
        path = todo.pop()
        if path in seen:
            continue
        seen.add(path)
        if path.suffix not in (".ts", ".tsx"):
            continue
        for spec in IMPORT.findall(path.read_text()):
            target = resolve(path, spec)
            if target is None:
                packages.add("/".join(spec.split("/")[: 2 if spec.startswith("@") else 1]))
            elif rel(target) not in SEED:
                todo.append(target)
    first, *rest = [start, *sorted(seen - {start})]
    return [first, *rest], packages - BASE_PACKAGES


def files(paths):
    return [
        {"path": p.relative_to(REPO).as_posix(), "type": "registry:file", "target": f"~/{rel(p)}"} for p in paths
    ]


def item(name, title, description, paths, dependencies=(), dev_dependencies=(), docs=None):
    out = {"name": name, "type": "registry:item", "title": title, "description": description}
    if dependencies:
        out["dependencies"] = list(dependencies)
    if dev_dependencies:
        out["devDependencies"] = list(dev_dependencies)
    out["files"] = files(paths)
    if docs:
        out["docs"] = docs
    return out


def build():
    package = json.loads((KIT / "package.json").read_text())
    versions = {**package["dependencies"], **package["devDependencies"]}
    every = sorted(p for p in KIT.rglob("*") if p.is_file() and not {"node_modules", "dist"} & set(p.parts))
    shipped = [p for p in every if rel(p) not in NOT_SHIPPED and p.name not in (".DS_Store", "package-lock.json")]
    base = [
        p for p in shipped
        if rel(p).startswith("src/") and not rel(p).startswith("src/pages/") and rel(p) not in OWN_IN_EXISTING_APP
    ]

    items = [
        item(
            "starter", "Studio app starter",
            "The complete starter app: configuration, shell, pages, shared components, tokens, data helpers, tests. "
            "For an app that was just created; it overwrites App.tsx, package.json and the theme.",
            shipped,
            docs="Run `npm install`, then fill src/lib/app.ts, src/lib/dict-app.ts and src/components/layout/nav.ts.",
        ),
        item(
            "app-base", "Studio app base for an existing app",
            "The kit without pages, App.tsx, datazone.ts and utils.ts, for an existing app that does not have it yet. "
            "Commit first: it overwrites main.tsx and index.css.",
            base,
            pinned(set(package["dependencies"]) - BASE_PACKAGES - {"react-is"}, versions, "app-base"),
            pinned(set(package["devDependencies"]) - {"@types/react", "@types/react-dom"}, versions, "app-base"),
            docs="Copy the `overrides` block of the starter's package.json into the app's own.",
        ),
        item("tokens", "Theme tokens", "index.css: colour tokens for both themes, fonts, the editable grid skin.",
             [SRC / "index.css"]),
    ]

    components = [
        p for p in shipped
        if p.suffix in (".ts", ".tsx") and rel(p) not in SEED and "__tests__" not in p.parts
        and rel(p).startswith(("src/components/", "src/context/", "src/lib/"))
    ]
    stale = set(DESCRIPTIONS) - {rel(p) for p in components}
    if stale:
        sys.exit(f"DESCRIPTIONS names files that are not items: {', '.join(sorted(stale))}")
    for path in components:
        paths, packages = closure(path)
        title = path.stem.replace("-", " ").capitalize()
        if rel(path).startswith("src/components/ui/"):
            description = f"shadcn/ui {path.stem}, already fixed for studio apps."
        elif rel(path) in DESCRIPTIONS:
            description = f"{DESCRIPTIONS[rel(path)]} Exports: {', '.join(EXPORT.findall(path.read_text()))}."
        else:
            sys.exit(f"{rel(path)}: add a line to DESCRIPTIONS")
        items.append(item(path.stem, title, description, paths, pinned(packages, versions, rel(path))))

    names = [i["name"] for i in items]
    double = sorted({n for n in names if names.count(n) > 1})
    if double:
        sys.exit(f"two items share a name: {', '.join(double)}")
    return {
        "$schema": "https://ui.shadcn.com/schema/registry.json",
        "name": "datazone",
        "homepage": "https://datazone.co",
        "items": items,
    }


def main():
    text = json.dumps(build(), indent=2, ensure_ascii=False) + "\n"
    if "--check" in sys.argv[1:]:
        if not OUT.is_file() or OUT.read_text() != text:
            sys.exit("registry.json is out of date: run python3 scripts/build-registry.py")
        print("registry.json is up to date")
        return
    OUT.write_text(text)
    print(f"wrote {OUT.name}: {text.count(chr(10) + '      ' + chr(34) + 'name' + chr(34))} items")


if __name__ == "__main__":
    main()
