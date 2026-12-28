#!/usr/bin/env python3
"""Writes a new studio app the way Datazone does: the registry's starter plus index.html.

    python3 scripts/create-app.py <empty folder> "<app name>"
"""

import json
import sys
from pathlib import Path

REPO = Path(__file__).resolve().parent.parent


def main():
    folder, name = Path(sys.argv[1]), sys.argv[2]
    if folder.exists() and any(folder.iterdir()):
        sys.exit(f"{folder} is not empty")
    items = {item["name"]: item for item in json.loads((REPO / "registry.json").read_text())["items"]}
    files = {file["target"].removeprefix("~/"): (REPO / file["path"]).read_text() for file in items["starter"]["files"]}
    files["index.html"] = (REPO / "registry/studio-app/index.html").read_text().replace("{{APP_NAME}}", name)

    # What Datazone's loader and builder rely on.
    for path in ("package.json", "vite.config.js", "tsconfig.json", "src/main.tsx", "src/lib/datazone.ts"):
        assert path in files, f"the starter has no {path}"
    assert "base:" not in files["vite.config.js"], "vite.config.js sets base; the builder passes it"
    assert "basename={import.meta.env.BASE_URL}" in files["src/main.tsx"], "the router ignores the served path"
    # Datazone replaces exactly this text with the app's name (northstar, core/studio_app/kit.py).
    title = '"app.title": { tr: "Uygulama adı", en: "App name" }'
    assert title in files["src/lib/dict-app.ts"], "dict-app.ts lost the default title, so new apps would not get their name"
    quoted = json.dumps(name, ensure_ascii=False)
    files["src/lib/dict-app.ts"] = files["src/lib/dict-app.ts"].replace(title, f'"app.title": {{ tr: {quoted}, en: {quoted} }}')
    package = json.loads(files["package.json"])
    for package_name, version in {**package["dependencies"], **package["devDependencies"]}.items():
        assert version[0].isdigit(), f"{package_name} is not pinned: {version}"

    for path, content in files.items():
        (folder / path).parent.mkdir(parents=True, exist_ok=True)
        (folder / path).write_text(content)
    print(f"{len(files)} files in {folder}")


if __name__ == "__main__":
    main()
