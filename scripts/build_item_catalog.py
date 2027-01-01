#!/usr/bin/env python3
"""Build the file:// catalog and deterministic local image mappings."""
import json
import re
import unicodedata
import argparse
from pathlib import Path

from catalog_item_intel import build_intel
from item_intel import read_json

DATA = Path(__file__).resolve().parents[1] / "data"
ASSETS = DATA.parent / "assets" / "images"


def load(name):
    return json.loads((DATA / f"{name}.json").read_text(encoding="utf-8"))


def normalize(name):
    name = unicodedata.normalize("NFKC", name).strip().lower()
    name = re.sub(r"^\([上中下상중하]\)\s*", "", name)
    suffix = r"\s*(?:\(lv\.?\s*\d+\)|lv\.?\s*\d+|[×x]\s*(?:[\d,]+|소지\s*필수)|\([\d,]+\)|_흥정)$"
    while re.search(suffix, name):
        name = re.sub(suffix, "", name).strip()
    return re.sub(r"[\s_]", "", name)


def local_icon(path):
    return (
        isinstance(path, str)
        and re.fullmatch(r'(?:items|calc|equipment|ability|skills)/[^<>:"\\?#]+\.(?:png|webp)', path, re.I)
        and ".." not in path
        and (ASSETS / path).is_file()
    )


def mapping(path, match="exact"):
    return {"icon": path, "iconMatch": match}


def build(data=DATA, overrides_path=None):
    catalog = json.loads((data / "item-catalog.json").read_text(encoding="utf-8"))
    abilities = load("abilities")
    items = load("items")
    options = load("options")
    catalog["generatedIntel"] = build_intel(DATA, catalog, items, abilities)
    overrides = read_json(overrides_path or data / "item-manual-overrides.json", {})
    catalog["generatedIntel"]["approved"] = overrides.get("approved", {})
    catalog["generatedIntel"]["manual"] = overrides.get("manual", {})
    manifest = (ASSETS / "calc" / "manifest.js").read_text(encoding="utf-8")
    paths = re.findall(r'"[^"]+"\s*:\s*"(calc/[^"]+)"', manifest)
    paths += [file.relative_to(ASSETS).as_posix()
              for folder in ("items", "ability") for file in sorted((ASSETS / folder).glob("*"))]
    indexed = {}
    for path in paths:
        if local_icon(path):
            indexed.setdefault(normalize(Path(path).stem), path)
    for row in abilities + items + options:
        if local_icon(row.get("icon")):
            indexed[normalize(row.get("name") or row["text"])] = row["icon"]

    families = {}
    for row in abilities:
        group = row["group"] + "의 "
        if row["name"].startswith(group) and local_icon(row.get("icon")):
            families.setdefault(normalize(row["name"][len(group):]), row["icon"])

    names = {f["name"] for f in catalog["facts"]}
    for f in catalog["facts"]:
        names.update(s["input"] for s in f["sources"] if s.get("input"))
    for steps in load("calc-phase-b")["equipment"]["recipes"].values():
        for step in steps:
            names.update(m["name"] for m in step["materials"])
    names.update(m["name"] for m in load("calc-phase-a")["eta"]["materials"])
    names.update(m["name"] for q in load("quests") for m in q.get("requiredItems", []))
    names.update(m["name"] for m in load("market-data")["items"])
    names.update(m["itemName"] for m in load("glossary-drops")["dropSources"])
    names.update(m["name"] for b in load("guide-data")["bosses"] for m in b.get("valuableDrops", []))
    aliases = {unit["name"]: indexed[normalize(alias)] for alias, unit in catalog.get("recipeUnits", {}).items()
               if normalize(alias) in indexed}
    names.update(unit["name"] for unit in catalog.get("recipeUnits", {}).values())
    names.update(row["name"] for row in catalog["generatedIntel"]["items"])
    names.update(row["name"] for layer in ("approved", "manual")
                 for row in catalog["generatedIntel"][layer].values())
    generated = {}
    for name in sorted(names):
        normalized = normalize(name)
        path = indexed.get(normalized) or aliases.get(name)
        if path:
            generated[name] = mapping(path)
        elif any(part in normalized for part in ("파편", "조각")):
            for prefix in ("고대기사", "수르트", "가짜달여왕", "요새", "프시키"):
                if normalized.startswith(prefix):
                    candidates = [path for stem, path in indexed.items()
                                  if stem.startswith(prefix) and any(part in stem for part in ("파편", "조각"))]
                    if candidates:
                        generated[name] = mapping(sorted(candidates)[0], "shared")
                    break

    direct = {}
    for item in catalog["facts"]:
        for suffix in (".webp", ".png"):
            path = "items/" + item["id"] + suffix
            if local_icon(path):
                direct[item["id"]] = mapping(path)
                break
    for prefix, records in (("ability", abilities), ("gear", items), ("option", options)):
        for row in records:
            if local_icon(row.get("icon")):
                continue
            name = row.get("name") or row["text"]
            path = indexed.get(normalize(name))
            item_id = f"{prefix}:{row['id']}"
            if path:
                direct[item_id] = mapping(path)
            elif prefix == "ability":
                effect = normalize(re.sub(r"^초월\s+", "", name))
                if effect in families:
                    direct[item_id] = mapping(families[effect], "shared")
    catalog["generatedIcons"] = generated
    catalog["generatedIds"] = direct
    serialized = json.dumps(catalog, ensure_ascii=False, indent=2)
    source = data / "item-catalog.json"
    if source.read_text(encoding="utf-8") != serialized + "\n":
        source.write_text(serialized + "\n", encoding="utf-8")
    output = (
        "// Generated by scripts/build_item_catalog.py from data/item-catalog.json\n"
        "window.TW_FALLBACK_DATA = window.TW_FALLBACK_DATA || {};\n"
        f"window.TW_FALLBACK_DATA.itemCatalog = {serialized};\n"
    )
    target = data / "item-catalog.data.js"
    if not target.exists() or target.read_text(encoding="utf-8") != output:
        target.write_text(output, encoding="utf-8")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output-dir", type=Path, default=DATA)
    parser.add_argument("--overrides", type=Path)
    args = parser.parse_args()
    build(args.output_dir, args.overrides)
