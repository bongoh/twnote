#!/usr/bin/env python3
"""Zero-dependency structural inspector for TalesWeaver SingleFile HTML and HAR files."""

import json
import re
import sys
from collections import Counter
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import unquote, urlparse

DEFAULT_INPUT = Path(__file__).resolve().parent.parent / "TW"


class TbodyScanner(HTMLParser):
    """Scan populated <tbody> sections handling HTML5 implicit row/cell closing."""

    def __init__(self) -> None:
        super().__init__(convert_charrefs=True)
        self.tbodies = []
        self._current = None
        self._in_tr = False
        self._cur_tr_text = []
        self._void = {"img", "br", "input", "meta", "link", "hr", "col", "source"}

    def handle_starttag(self, tag: str, attrs: list) -> None:
        attr_map = dict(attrs)
        if tag == "tbody":
            self._finish_tbody()
            self._current = {
                "id": attr_map.get("id", ""),
                "rows": 0,
                "text_len": 0,
                "sample": "",
            }
            self._in_tr = False
            self._cur_tr_text = []
        elif self._current is not None:
            if tag == "tr":
                self._finish_tr()
                self._in_tr = True
                self._cur_tr_text = []
            elif tag not in self._void and self._in_tr:
                pass

    def handle_endtag(self, tag: str) -> None:
        if tag == "tr" and self._current is not None:
            self._finish_tr()
        elif tag == "tbody" and self._current is not None:
            self._finish_tbody()

    def handle_data(self, data: str) -> None:
        if self._current is not None and self._in_tr:
            cleaned = re.sub(r"\s+", " ", data).strip()
            if cleaned:
                self._cur_tr_text.append(cleaned)

    def _finish_tr(self) -> None:
        if not self._in_tr or self._current is None:
            return
        self._in_tr = False
        txt = " ".join(self._cur_tr_text).strip()
        self._cur_tr_text = []
        if txt:
            self._current["rows"] += 1
            self._current["text_len"] += len(txt)
            if not self._current["sample"]:
                self._current["sample"] = txt[:100]

    def _finish_tbody(self) -> None:
        if self._current is None:
            return
        self._finish_tr()
        if self._current["text_len"] > 0:
            self.tbodies.append(self._current)
        self._current = None

    def close(self) -> None:
        super().close()
        self._finish_tbody()


def inspect_html(fp: Path) -> None:
    html = fp.read_text(encoding="utf-8", errors="ignore")
    scanner = TbodyScanner()
    scanner.feed(html)
    scanner.close()

    sf_imgs = re.findall(r'(--sf-img-\d+)\s*:\s*url\(["\']?(data:image/[^"\')\s]+)["\']?\)', html)
    raw_imgs = re.findall(r'src=["\']data:image/[^"\']+["\']', html)
    title_m = re.search(r"<title>(.*?)</title>", html, re.S)
    title = re.sub(r"\s+", " ", title_m.group(1)).strip() if title_m else "(no title)"

    print(f"\n[HTML] {fp.name} ({len(html):,} bytes)")
    print(f"  title: {title}")
    print(f"  images: inline_data={len(raw_imgs)}, sf_css_vars={len(sf_imgs)}")
    if not scanner.tbodies:
        print("  populated tbodies: none")
    else:
        print(f"  populated tbodies: {len(scanner.tbodies)}")
        for tb in scanner.tbodies[:10]:
            tid = tb["id"] or "(no id)"
            print(f"    - tbody#{tid}: {tb['rows']} rows | sample: {tb['sample']}")


def inspect_har(fp: Path) -> None:
    try:
        har = json.loads(fp.read_text(encoding="utf-8", errors="ignore"))
    except json.JSONDecodeError as exc:
        print(f"\n[HAR] {fp.name}: JSON parse error: {exc}")
        return

    entries = har.get("log", {}).get("entries", [])
    mimes = Counter()
    names = set()
    for e in entries:
        mime = e.get("response", {}).get("content", {}).get("mimeType", "")
        mimes[mime] += 1
        if mime.startswith("image/"):
            url = e.get("request", {}).get("url", "")
            path_name = Path(unquote(urlparse(url).path)).name
            if path_name:
                names.add(path_name)

    print(f"\n[HAR] {fp.name}: {len(entries)} entries | mimes={dict(mimes)}")
    print(f"  unique image filenames: {len(names)}")
    for sample_name in sorted(names)[:8]:
        print(f"    - {sample_name}")


def main() -> int:
    input_dir = Path(sys.argv[1]) if len(sys.argv) > 1 else DEFAULT_INPUT
    if not input_dir.exists():
        print(f"ERROR: Directory not found: {input_dir}", file=sys.stderr)
        return 1

    html_files = sorted(input_dir.rglob("*.html"))
    har_files = sorted(input_dir.rglob("*.har"))

    print(f"Inspecting: {input_dir}")
    print(f"Found {len(html_files)} HTML file(s), {len(har_files)} HAR file(s)")

    for fp in html_files:
        inspect_html(fp)
    for fp in har_files:
        inspect_har(fp)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
