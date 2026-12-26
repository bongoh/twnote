#!/usr/bin/env python3
"""Bundle /tw-db Phase 1 app into a single self-contained HTML file for previewing."""

import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DEFAULT_OUT = Path(
    "/home/antigravity/.gemini/jetski/brain/v1/default/jetski_remote_agents_3p_devbox/"
    "2f8bd631-c592-4472-a884-583bcd6b071a/tw_quest_graph.html"
)


def main() -> int:
    out_path = Path(sys.argv[1]) if len(sys.argv) > 1 else DEFAULT_OUT
    html = (ROOT / "index.html").read_text(encoding="utf-8")
    css = (ROOT / "css" / "style.css").read_text(encoding="utf-8")

    js_files = [
        "./data/quests.data.js",
        "./data/items.data.js",
        "./data/calc-hit.data.js",
        "./data/calc-buffs.data.js",
        "./data/calc-phase-a.data.js",
        "./data/calc-phase-b.data.js",
        "./data/calc-damage.data.js",
        "./data/calc-inner.data.js",
        "./data/info-skills.data.js",
        "./data/info-pages.data.js",
        "./data/sim-data.data.js",
        "./data/guide-data.data.js",
        "./data/newbie-guide.data.js",
        "./data/cosmetics.data.js",
        "./data/events-updates.data.js",
        "./data/avatar-sim-manifest.data.js",
        "./data/moncard-guide.data.js",
        "./data/market-data.data.js",
        "./data/glossary-drops.data.js",
        "./data/eta-hub.data.js",
        "./js/icons.js",
        "./js/state.js",
        "./js/quests-graph.js",
        "./js/quests-detail.js",
        "./js/items-db.js",
        "./js/calc.js",
        "./js/calc-buff.js",
        "./js/calc-phase-a.js",
        "./js/calc-phase-b.js",
        "./js/calc-damage.js",
        "./js/calc-inner.js",
        "./js/info-events-updates.js",
        "./js/info-hub.js",
        "./js/sim-avatar.js",
        "./js/sim-hub.js",
        "./js/guide-moncard.js",
        "./js/guide-beginner.js",
        "./js/guide-newbie.js",
        "./js/guide-hub.js",
        "./js/my-build.js",
        "./js/routine-tracker.js",
        "./js/nav.js",
        "./js/profile-manager.js",
        "./js/market-hub.js",
        "./js/eta-hub.js",
        "./js/global-search.js",
        "./js/auth-gate.js",
        "./js/app.js",
    ]

    html = html.replace(
        '<link rel="stylesheet" href="./css/style.css" />',
        f"<style>\n{css}\n</style>",
    )

    for rel in js_files:
        src = (ROOT / rel.lstrip("./")).read_text(encoding="utf-8")
        # Prevent accidental closing script tag termination inside inline JS
        src_safe = src.replace("</script>", "<\\/script>")
        tag = f'<script src="{rel}"></script>'
        if tag not in html:
            print(f"ERROR: Could not find tag {tag} in index.html", file=sys.stderr)
            return 1
        html = html.replace(tag, f"<script>\n{src_safe}\n</script>")

    # Optional local-only gitignored calculator icon manifest
    manifest_rel = "./assets/images/calc/manifest.js"
    manifest_tag = f'<script src="{manifest_rel}"></script>'
    manifest_path = ROOT / manifest_rel.lstrip("./")
    if manifest_tag in html:
        if manifest_path.exists():
            m_src = manifest_path.read_text(encoding="utf-8").replace("</script>", "<\\/script>")
            html = html.replace(manifest_tag, f"<script>\n{m_src}\n</script>")
        else:
            html = html.replace(manifest_tag, "<!-- calc icon manifest absent: SVG fallback active -->")

    out_path.parent.mkdir(parents=True, exist_ok=True)
    out_path.write_text(html, encoding="utf-8")
    print(f"OK: Bundled {len(html)} bytes -> {out_path}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
