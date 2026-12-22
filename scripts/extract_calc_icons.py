#!/usr/bin/env python3
"""Zero-dependency calculator icon extractor for TalesWeaver SingleFile HTML snapshots.

Scans SingleFile HTML files for inline data:image/* URIs and --sf-img-* CSS variables inside:
  - buffs/   : label.buff-item (경험치 · 레어 버프)
  - hit/     : data-calculator-panel="hit" accessory rows (렐릭 · 칭호 · 아바타)
  - eta/     : img.eta-mat-icon (에타 누적 재료)
  - onekill/ : label/span .ok-label img (사냥터 1킬 추가 대미지)
  - damage/  : img.dmg-chk-icon (계수 · 대미지 패시브/버프)

Outputs local-only (gitignored) assets under assets/images/calc/ and generates
assets/images/calc/manifest.js defining window.TW_CALC_ICONS.
"""

from __future__ import annotations

import argparse
import base64
import hashlib
import io
import json
import re
import sys
from html.parser import HTMLParser
from pathlib import Path

try:
    from PIL import Image
    HAS_PIL = True
except ImportError:
    HAS_PIL = False

ROOT_DIR = Path(__file__).resolve().parent.parent
DEFAULT_INPUT = Path("/Users/bokim/Desktop/TW")
FALLBACK_INPUT = ROOT_DIR / "TW"
DEFAULT_OUTPUT = ROOT_DIR / "assets" / "images" / "calc"

VOID_TAGS = {
    "img", "br", "input", "meta", "link", "hr", "col",
    "source", "area", "base", "embed", "param", "track", "wbr",
}

DATA_URI_RE = re.compile(r"^data:(image/(?:png|webp|jpeg|jpg|gif));base64,(.+)$", re.I | re.S)
SF_IMG_DEF_RE = re.compile(
    r'(--sf-img-\d+)\s*:\s*url\(["\']?(data:image/[^"\')\s]+)["\']?\)',
    re.I,
)
SF_IMG_VAR_RE = re.compile(r"var\((--sf-img-\d+)\)")

# Maps #1 Hit Calculator & quick bonus iconKey -> ordered candidate labels/keys to match.
HIT_ICON_ALIASES = {
    "hit.relic": [("hit", "신조의 렐릭"), ("hit", "렐릭")],
    "hit.title": [("hit", "칭호"), ("buffs", "칭호(룬의 아이들V)"), ("buffs", "칭호(청아한 달토끼)")],
    "hit.avatar": [("hit", "아바타")],
    "buff.snowman": [("buffs", "눈사람족 특제 포션")],
    "buff.illumi": [("buffs", "일루미네이션 축제 음료"), ("buffs", "일루미네이션 음료")],
    "buff.twSpirit": [("buffs", "테일즈위버의 기운")],
    "buff.club": [("damage", "클럽 공격력 증가"), ("buffs", "클럽 상점 버프 스크롤 Type-R1"), ("buffs", "클럽 상점 버프 스크롤 Type-E1")],
    "buff.clubS": [("buffs", "클럽 상점 버프 스크롤 Type-R1"), ("buffs", "클럽 상점 버프 스크롤 Type-E1"), ("buffs", "클럽 상점 버프 스크롤 Type-R2")],
    "buff.petS": [("buffs", "펫 스킬 - 보물찾기"), ("buffs", "펫 스킬 (경험의 성소)")],
    "buff.runeDex": [("buffs", "룬 크리스탈 경험치"), ("damage", "심화 룬")],
    "buff.runeHit": [("buffs", "룬 스킬 - 위대한 유산"), ("damage", "심화 룬")],
    "buff.isabelBless": [("buffs", "이자벨의 비법(경험)"), ("buffs", "이자벨의 비법(행운)")],
    "buff.isabelFixed": [("buffs", "이자벨의 비법(경험)"), ("buffs", "이자벨의 묘약(경험)")],
    "buff.isabelHit": [("buffs", "이자벨의 비법(행운)"), ("buffs", "이자벨의 비법(경험)")],
    "buff.isabelHitSpecial": [("buffs", "이자벨의 비법(행운)"), ("buffs", "이자벨의 비법(경험)")],
    "buff.card": [("buffs", "카드 (레어)"), ("buffs", "카드 (경험치 증가)")],
    "quick.avatarTitle": [("hit", "칭호"), ("buffs", "칭호(룬의 아이들V)")],
    "quick.optionBuff": [("onekill", "장비 강화석 부가 옵션"), ("buffs", "투구 부가 레어")],
}


def sanitize_slug(label: str) -> str:
    txt = re.sub(r"[\s·\-/]+", "_", str(label or "").strip())
    txt = re.sub(r'[\\/*?:"<>|()\[\],]+', "_", txt)
    txt = re.sub(r"_+", "_", txt).strip("_")
    return txt[:64] or "icon"


def parse_sf_images(html_text: str) -> dict[str, str]:
    out: dict[str, str] = {}
    for key, uri in SF_IMG_DEF_RE.findall(html_text):
        if "image/svg" not in uri.lower() and "base64," in uri:
            out[key] = uri
    return out


def resolve_img_uri(attrs: dict[str, str], sf_imgs: dict[str, str]) -> str:
    src = (attrs.get("src") or "").strip()
    if src.startswith("data:image/") and "image/svg" not in src.lower() and "base64," in src:
        return src
    style = attrs.get("style") or ""
    m = SF_IMG_VAR_RE.search(style)
    if m and m.group(1) in sf_imgs:
        return sf_imgs[m.group(1)]
    return ""


def decode_data_uri(uri: str) -> tuple[bytes, str] | None:
    m = DATA_URI_RE.match(uri.strip())
    if not m:
        return None
    mime = m.group(1).lower()
    b64 = re.sub(r"\s+", "", m.group(2))
    try:
        raw = base64.b64decode(b64)
    except Exception:
        return None
    if len(raw) < 32:
        return None
    ext_map = {
        "image/png": "png",
        "image/webp": "webp",
        "image/jpeg": "jpg",
        "image/jpg": "jpg",
        "image/gif": "gif",
    }
    return raw, ext_map.get(mime, "png")


def clean_label(text: str) -> str:
    txt = re.sub(r"\s+", " ", str(text or "")).strip()
    # Strip trailing UI helper markers such as "?" button text
    txt = re.sub(r"\s*\?\s*$", "", txt).strip()
    return txt


class CalcIconParser(HTMLParser):
    """Lightweight streaming HTML parser collecting labeled calculator icons."""

    def __init__(self, sf_imgs: dict[str, str]) -> None:
        super().__init__(convert_charrefs=True)
        self.sf_imgs = sf_imgs
        self.stack: list[dict] = []
        self.found: list[tuple[str, str, str]] = []  # (category, label, data_uri)

    def _has_class(self, node: dict, cls_name: str) -> bool:
        return cls_name in node.get("classes", ())

    def _find_ancestor(self, pred) -> dict | None:
        for node in reversed(self.stack):
            if pred(node):
                return node
        return None

    def _in_hit_panel(self) -> bool:
        return self._find_ancestor(
            lambda n: n["attrs"].get("data-calculator-panel") == "hit"
        ) is not None

    def _record(self, category: str, label: str, uri: str) -> None:
        lbl = clean_label(label)
        if lbl and uri:
            self.found.append((category, lbl, uri))

    def handle_starttag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        attr_map = {k: (v or "") for k, v in attrs}
        classes = tuple(attr_map.get("class", "").split())
        node = {
            "tag": tag,
            "attrs": attr_map,
            "classes": classes,
            "text_parts": [],
            "pending_imgs": [],
        }

        if tag == "img":
            uri = resolve_img_uri(attr_map, self.sf_imgs)
            if uri:
                # Immediate title-based capture for buff items
                buff_lbl = self._find_ancestor(lambda n: n["tag"] == "label" and self._has_class(n, "buff-item"))
                if buff_lbl is not None:
                    title = buff_lbl["attrs"].get("title", "")
                    if title:
                        self._record("buffs", title, uri)
                    else:
                        buff_lbl["pending_imgs"].append(("buffs", uri))
                    return

                # Hit calculator accessory rows (렐릭 / 칭호 / 아바타)
                if self._in_hit_panel():
                    tr = self._find_ancestor(lambda n: n["tag"] == "tr" and self._has_class(n, "is-acc"))
                    if tr is not None:
                        tr["pending_imgs"].append(("hit", uri))
                        return

                # Eta material icons
                if "eta-mat-icon" in classes:
                    parent = self._find_ancestor(lambda n: n["tag"] in ("td", "li", "span"))
                    if parent is not None:
                        parent["pending_imgs"].append(("eta", uri))
                        return

                # One-kill extra damage icons
                ok_lbl = self._find_ancestor(lambda n: self._has_class(n, "ok-label"))
                if ok_lbl is not None:
                    ok_lbl["pending_imgs"].append(("onekill", uri))
                    return

                # Damage calculator check/passive icons
                if "dmg-chk-icon" in classes:
                    dmg_lbl = self._find_ancestor(lambda n: self._has_class(n, "dmg-row-label") or n["tag"] == "label")
                    if dmg_lbl is not None:
                        dmg_lbl["pending_imgs"].append(("damage", uri))
                        return
            return

        if tag not in VOID_TAGS:
            self.stack.append(node)

    def handle_data(self, data: str) -> None:
        if not data or not self.stack:
            return
        # Append text to every open container that has pending icons or belongs to hit/eta/ok/dmg labels
        for node in self.stack:
            if (
                node["pending_imgs"]
                or node["tag"] in ("th", "td", "li", "span", "label")
            ):
                if len(node["text_parts"]) < 40:
                    node["text_parts"].append(data)

    def handle_endtag(self, tag: str) -> None:
        if tag in VOID_TAGS or not self.stack:
            return
        idx = -1
        for i in range(len(self.stack) - 1, -1, -1):
            if self.stack[i]["tag"] == tag:
                idx = i
                break
        if idx < 0:
            return

        # Pop unclosed inner nodes too (handles HTML5 implicit closes)
        while len(self.stack) > idx:
            node = self.stack.pop()
            if node["pending_imgs"]:
                txt = clean_label(" ".join(node["text_parts"]))
                for cat, uri in node["pending_imgs"]:
                    label = txt
                    if cat == "hit":
                        if "렐릭" in txt:
                            label = "신조의 렐릭"
                        elif "칭호" in txt:
                            label = "칭호"
                        elif "아바타" in txt:
                            label = "아바타"
                    elif cat == "eta":
                        # Strip trailing counts/formulas like "960개" or "Lv 5~20"
                        label = re.sub(r"(?:Lv\s*\d+.*|\d[\d,]*\s*개.*)$", "", txt).strip()
                    elif cat == "onekill":
                        label = re.sub(r"\s+\?\s*$", "", txt).strip()
                    self._record(cat, label, uri)


def save_icon(
    raw: bytes,
    orig_ext: str,
    out_dir: Path,
    category: str,
    label: str,
    fmt: str,
) -> str:
    sub_dir = out_dir / category
    sub_dir.mkdir(parents=True, exist_ok=True)
    slug = sanitize_slug(label)

    if fmt == "webp" and HAS_PIL and orig_ext != "webp":
        filename = f"{slug}.webp"
        out_path = sub_dir / filename
        if not out_path.exists():
            with Image.open(io.BytesIO(raw)) as img:
                if img.mode not in ("RGB", "RGBA"):
                    img = img.convert("RGBA")
                img.save(out_path, format="WEBP", quality=92, method=6)
        return f"calc/{category}/{filename}"

    filename = f"{slug}.{orig_ext}"
    out_path = sub_dir / filename
    if not out_path.exists():
        out_path.write_bytes(raw)
    return f"calc/{category}/{filename}"


def resolve_input_dir(arg_input: str | None) -> Path:
    if arg_input:
        return Path(arg_input).expanduser()
    if DEFAULT_INPUT.exists():
        return DEFAULT_INPUT
    return FALLBACK_INPUT


def find_alias_target(
    candidates: list[tuple[str, str]],
    registry: dict[tuple[str, str], str],
) -> str | None:
    # Exact match first
    for cat, lbl in candidates:
        if (cat, lbl) in registry:
            return registry[(cat, lbl)]
    # Substring fallback within same category
    for cat, lbl in candidates:
        for (rcat, rlbl), rel in registry.items():
            if rcat == cat and (lbl in rlbl or rlbl in lbl):
                return rel
    return None


def main() -> int:
    parser = argparse.ArgumentParser(description="Extract calculator icons from SingleFile HTML snapshots.")
    parser.add_argument("--input", help="Directory containing SingleFile HTML files (default: /Users/bokim/Desktop/TW or ./TW)")
    parser.add_argument("--output", default=str(DEFAULT_OUTPUT), help="Output directory (default: assets/images/calc)")
    parser.add_argument("--format", choices=["original", "webp"], default="original", help="Output image format")
    args = parser.parse_args()

    in_dir = resolve_input_dir(args.input)
    out_dir = Path(args.output).expanduser()

    if not in_dir.exists():
        print(f"ERROR: Input directory not found: {in_dir}", file=sys.stderr)
        return 1

    html_files = sorted(in_dir.glob("*.html"))
    if not html_files:
        print(f"ERROR: No *.html files found in: {in_dir}", file=sys.stderr)
        return 1

    out_dir.mkdir(parents=True, exist_ok=True)

    registry: dict[tuple[str, str], str] = {}
    hashes_by_cat: dict[str, set[str]] = {}
    cat_counts: dict[str, int] = {}

    for hf in html_files:
        try:
            text = hf.read_text(encoding="utf-8", errors="replace")
        except Exception as exc:
            print(f"WARN: Failed to read {hf.name}: {exc}", file=sys.stderr)
            continue

        sf_imgs = parse_sf_images(text)
        ic_parser = CalcIconParser(sf_imgs)
        ic_parser.feed(text)
        ic_parser.close()

        for cat, label, uri in ic_parser.found:
            if (cat, label) in registry:
                continue
            decoded = decode_data_uri(uri)
            if not decoded:
                continue
            raw, ext = decoded
            rel_path = save_icon(raw, ext, out_dir, cat, label, args.format)
            registry[(cat, label)] = rel_path
            cat_counts[cat] = cat_counts.get(cat, 0) + 1
            digest = hashlib.sha1(raw).hexdigest()[:12]
            hashes_by_cat.setdefault(cat, set()).add(digest)

    # Build manifest with canonical aliases for #1 Hit Calculator + full raw registry
    manifest: dict[str, str] = {}
    mapped_aliases: list[str] = []
    missing_aliases: list[str] = []

    for alias_key, candidates in HIT_ICON_ALIASES.items():
        target = find_alias_target(candidates, registry)
        if target:
            manifest[alias_key] = target
            mapped_aliases.append(alias_key)
        else:
            missing_aliases.append(alias_key)

    # Also register every extracted label under "<category>.<slug>" for upcoming Phase A/B/C calculators
    for (cat, label), rel_path in sorted(registry.items()):
        manifest[f"{cat}.{sanitize_slug(label)}"] = rel_path

    manifest_js = (
        "// Auto-generated by scripts/extract_calc_icons.py (local-only, gitignored)\n"
        "// Delete assets/images/calc/ anytime to fall back cleanly to built-in SVG/text badges.\n"
        f"window.TW_CALC_ICONS = {json.dumps(manifest, ensure_ascii=False, indent=2)};\n"
    )
    manifest_path = out_dir / "manifest.js"
    manifest_path.write_text(manifest_js, encoding="utf-8")

    print(f"Scanned {len(html_files)} HTML file(s) from: {in_dir}")
    print(f"Output directory: {out_dir}")
    total_saved = sum(cat_counts.values())
    print(f"Extracted {total_saved} labeled icon entries:")
    for cat in sorted(cat_counts):
        uniq = len(hashes_by_cat.get(cat, set()))
        print(f"  - {cat}: {cat_counts[cat]} entries ({uniq} unique images)")

    print(f"#1 Hit Calculator aliases mapped: {len(mapped_aliases)}/{len(HIT_ICON_ALIASES)}")
    if missing_aliases:
        print("  Missing aliases (will fall back to SVG/badge): " + ", ".join(missing_aliases))
    print(f"Generated manifest: {manifest_path}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
