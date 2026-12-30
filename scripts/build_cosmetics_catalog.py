#!/usr/bin/env python3
"""Build full cosmetics catalog (data/cosmetics.json) from local read-only sources.

Supports:
  - tmp_avatar_dump/chars/*.json (19 character dump JSON files, read-only)
  - Optional future --source-dir pointing to TW/ or extracted CSV/JSON catalogs
  - Preserves curated metadata (source, prob, extraSourceCount, isNew, isHidden, icon)
    from existing data/cosmetics.json and auto-links local files in assets/images/.

Output schema is 100% compatible with data/cosmetics.json, js/items-db.js,
js/sim-avatar.js, and scripts/sync_data_js.py (relative local paths only,
zero external CDN URLs).
"""

import argparse
import csv
import glob
import json
import os
import re
import sys
from pathlib import Path

ROOT_DIR = Path(__file__).resolve().parent.parent
DEFAULT_SOURCE_DIR = ROOT_DIR / "tmp_avatar_dump" / "chars"
DEFAULT_OUTPUT = ROOT_DIR / "data" / "cosmetics.json"
IMAGES_DIR = ROOT_DIR / "assets" / "images"

AVATAR_SLOT_MAP = {
    "head": ("투구", "head"),
    "face": ("머리", "hair_acc"),
    "body": ("몸", "body"),
    "back": ("효과", "back"),
    "foot": ("다리", "foot"),
}

SLOT_KO_TO_SIM = {
    "투구": "head",
    "머리": "hair_acc",
    "몸": "body",
    "효과": "back",
    "다리": "foot",
}

SRC_LABELS = {
    "transform": "변신 아바타",
    "footprint": "발자국 아바타",
    "fx": "이펙트 아바타",
}

CHAR_ORDER = [
    "루시안", "보리스", "막시민", "시벨린", "조슈아",
    "란지에", "이자크", "밀라", "티치엘", "이스핀",
    "나야트레이", "아나이스", "클로에", "벤야", "이솔렛",
    "로아미니", "녹턴", "리체", "예프넨",
]
CHAR_RANK = {name: i for i, name in enumerate(CHAR_ORDER)}

PAREN_SUFFIX_RE = re.compile(r"\(([^()]+)\)\s*$")
IMAGE_EXTS = {".webp", ".png", ".jpg", ".jpeg", ".gif"}
DISALLOWED_ICON_RE = re.compile(r"^(https?:|//|javascript:)", re.IGNORECASE)


def norm_key(text: str) -> str:
    return re.sub(r"[\s_\W]+", "", str(text or "").lower())


def norm_hair_key(text: str) -> str:
    stripped = re.sub(r"\s*스타일\s*$", "", str(text or "").strip())
    return norm_key(stripped)


def safe_rel_icon(rel: str) -> str:
    val = str(rel or "").strip().replace("\\", "/").lstrip("/")
    if not val or ".." in val or DISALLOWED_ICON_RE.match(val):
        return ""
    return val


def scan_local_icons(tab_key: str) -> dict:
    """Map normalized filename stem fragments to relative icon path under assets/images/."""
    folder = IMAGES_DIR / tab_key
    found = {}
    if not folder.is_dir():
        return found
    for entry in sorted(folder.iterdir()):
        if not entry.is_file() or entry.suffix.lower() not in IMAGE_EXTS:
            continue
        rel = f"{tab_key}/{entry.name}"
        stem = entry.stem
        # Remove leading prefixes like av_000__, ew_000_, hr_000_, ec_000_
        cleaned = re.sub(r"^(av|ew|hr|ec)_\d+_+", "", stem, flags=re.IGNORECASE)
        key = norm_key(cleaned)
        if key and key not in found:
            found[key] = rel
        if tab_key == "hair":
            hkey = norm_hair_key(cleaned)
            if hkey and hkey not in found:
                found[hkey] = rel
    return found


def extract_weapon_type(name: str, known_types: list) -> str:
    m = PAREN_SUFFIX_RE.search(str(name or "").strip())
    if m:
        val = m.group(1).strip()
        # Normalize common short labels only if they are clean weapon tokens
        if val:
            return val
    for wt in sorted(known_types, key=len, reverse=True):
        if wt and wt in name:
            return wt
    return "기타"


def load_existing_cosmetics(path: Path) -> dict:
    if not path.is_file():
        return {"schemaVersion": 1, "meta": {}, "avatar": [], "ext_weapon": [], "hair": [], "ext_costume": []}
    try:
        data = json.loads(path.read_text(encoding="utf-8"))
        if isinstance(data, dict):
            return data
    except Exception:
        pass
    return {"schemaVersion": 1, "meta": {}, "avatar": [], "ext_weapon": [], "hair": [], "ext_costume": []}


def index_curated(rows: list, is_hair: bool = False) -> dict:
    idx = {}
    for pos, row in enumerate(rows or []):
        if not isinstance(row, dict):
            continue
        key = norm_hair_key(row.get("name", "")) if is_hair else norm_key(row.get("name", ""))
        if key and key not in idx:
            idx[key] = (pos, row)
    return idx


def find_curated(cur_map: dict, name: str, is_hair: bool = False):
    key = norm_hair_key(name) if is_hair else norm_key(name)
    if key in cur_map:
        return cur_map[key]
    # Handle minor variant suffixes such as "♣ 토끼 모자" -> "♣ 토끼 모자(1)"
    base = re.sub(r"\(\d+\)\s*$", "", str(name or "").strip())
    if base != name:
        bkey = norm_hair_key(base) if is_hair else norm_key(base)
        if bkey in cur_map and bkey + "_matched" not in cur_map:
            return cur_map[bkey]
    return None


def sort_characters(chars: set, total_char_count: int) -> list:
    if total_char_count > 0 and len(chars) >= total_char_count:
        return ["전체"]
    return sorted(chars, key=lambda c: (CHAR_RANK.get(c, 999), c))


def parse_char_dumps(source_dir: Path) -> tuple:
    files = sorted(glob.glob(str(source_dir / "*.json")))
    if not files:
        raise FileNotFoundError(f"No character JSON files found in {source_dir}")

    char_names = set()
    av_raw = {}
    ew_raw = {}
    ec_raw = {}
    hr_raw = {}

    for fp in files:
        with open(fp, encoding="utf-8") as f:
            data = json.load(f)
        cname = str(data.get("name") or Path(fp).stem).strip()
        char_names.add(cname)

        for it in data.get("items") or []:
            if not isinstance(it, dict):
                continue
            iid = it.get("id")
            slot = str(it.get("slot") or "").strip().lower()
            kind = str(it.get("kind") or "").strip().lower()
            name = str(it.get("name") or "").strip()
            if not iid or not name:
                continue

            if slot in AVATAR_SLOT_MAP:
                rec = av_raw.get(iid)
                if rec is None:
                    av_raw[iid] = {
                        "srcId": iid,
                        "name": name,
                        "rawSlot": slot,
                        "src": str(it.get("src") or "").strip(),
                        "chars": {cname},
                    }
                else:
                    rec["chars"].add(cname)
            elif slot in ("weapon", "sub") and kind == "avatar":
                rec = ew_raw.get(iid)
                if rec is None:
                    ew_raw[iid] = {
                        "srcId": iid,
                        "name": name,
                        "rawSlot": slot,
                        "src": str(it.get("src") or "").strip(),
                        "chars": {cname},
                    }
                else:
                    rec["chars"].add(cname)
            elif slot == "costume":
                rec = ec_raw.get(iid)
                if rec is None:
                    ec_raw[iid] = {
                        "srcId": iid,
                        "name": name,
                        "rawSlot": slot,
                        "src": str(it.get("src") or "").strip(),
                        "chars": {cname},
                    }
                else:
                    rec["chars"].add(cname)

        for h in data.get("hair") or []:
            if not isinstance(h, dict):
                continue
            hid = h.get("id")
            name = str(h.get("name") or "").strip()
            if not hid or not name:
                continue
            rec = hr_raw.get(hid)
            if rec is None:
                hr_raw[hid] = {
                    "srcId": hid,
                    "name": name,
                    "chars": {cname},
                }
            else:
                rec["chars"].add(cname)

    return char_names, av_raw, ew_raw, ec_raw, hr_raw


def parse_csv_or_json_dir(source_dir: Path) -> tuple:
    """Fallback loader for future TW/ CSV or JSON flat catalog files."""
    char_names = set(CHAR_ORDER)
    av_raw, ew_raw, ec_raw, hr_raw = {}, {}, {}, {}

    for tab_key, bucket in (("avatar", av_raw), ("ext_weapon", ew_raw), ("ext_costume", ec_raw), ("hair", hr_raw)):
        jpath = source_dir / f"{tab_key}.json"
        cpath = source_dir / f"{tab_key}.csv"
        rows = []
        if jpath.is_file():
            loaded = json.loads(jpath.read_text(encoding="utf-8"))
            if isinstance(loaded, list):
                rows = loaded
        elif cpath.is_file():
            with open(cpath, encoding="utf-8-sig", newline="") as f:
                rows = list(csv.DictReader(f))
        for i, row in enumerate(rows, start=1):
            name = str(row.get("name") or "").strip()
            if not name:
                continue
            rid = row.get("id") or f"{tab_key}_{i}"
            chars_val = row.get("characters") or ""
            if isinstance(chars_val, list):
                chars = {str(c).strip() for c in chars_val if str(c).strip()}
            else:
                chars = {c.strip() for c in re.split(r"[,/|]", str(chars_val)) if c.strip()}
            if not chars:
                chars = set(CHAR_ORDER)
            bucket[rid] = {
                "srcId": rid,
                "name": name,
                "rawSlot": str(row.get("slot") or "").strip(),
                "src": str(row.get("source") or row.get("src") or "").strip(),
                "icon": safe_rel_icon(row.get("icon", "")),
                "prob": str(row.get("prob") or "").strip(),
                "chars": chars,
            }
    return char_names, av_raw, ew_raw, ec_raw, hr_raw


def build_catalog(source_dir: Path, existing: dict, updated_at: str) -> dict:
    # Auto-detect dump vs flat CSV/JSON folder
    if list(source_dir.glob("*.json")) and not (source_dir / "avatar.json").is_file():
        char_names, av_raw, ew_raw, ec_raw, hr_raw = parse_char_dumps(source_dir)
        source_mode = "char_dumps"
    else:
        char_names, av_raw, ew_raw, ec_raw, hr_raw = parse_csv_or_json_dir(source_dir)
        source_mode = "flat_catalog"

    total_chars = len(char_names)
    old_meta = existing.get("meta") if isinstance(existing.get("meta"), dict) else {}

    known_weapon_types = list((old_meta.get("ext_weapon") or {}).get("weaponTypes") or [])
    known_av_sources = list((old_meta.get("avatar") or {}).get("sources") or [])
    known_hr_sources = list((old_meta.get("hair") or {}).get("sources") or [])
    known_chars = list((old_meta.get("ext_weapon") or {}).get("characters") or CHAR_ORDER)

    # Local icon caches
    local_icons = {k: scan_local_icons(k) for k in ("avatar", "ext_weapon", "ext_costume", "hair")}

    # Curated maps
    cur_av = index_curated(existing.get("avatar"), is_hair=False)
    cur_ew = index_curated(existing.get("ext_weapon"), is_hair=False)
    cur_ec = index_curated(existing.get("ext_costume"), is_hair=False)
    cur_hr = index_curated(existing.get("hair"), is_hair=True)

    # Track matched curated keys so variant fallback matches only once
    used_cur_av = set()
    used_cur_ew = set()
    used_cur_ec = set()
    used_cur_hr = set()

    def build_avatar_list():
        entries = []
        for rec in av_raw.values():
            name = rec["name"]
            raw_slot = rec["rawSlot"]
            if raw_slot in AVATAR_SLOT_MAP:
                slot_ko, sim_slot = AVATAR_SLOT_MAP[raw_slot]
            else:
                slot_ko = raw_slot if raw_slot in SLOT_KO_TO_SIM else "투구"
                sim_slot = SLOT_KO_TO_SIM.get(slot_ko, "head")

            hit = None
            nkey = norm_key(name)
            if nkey in cur_av and nkey not in used_cur_av:
                hit = cur_av[nkey]
                used_cur_av.add(nkey)
            else:
                base = re.sub(r"\(\d+\)\s*$", "", name).strip()
                bkey = norm_key(base)
                if base != name and bkey in cur_av and bkey not in used_cur_av:
                    hit = cur_av[bkey]
                    used_cur_av.add(bkey)

            cur_pos, cur = hit if hit else (10_000_000, {})
            icon = safe_rel_icon(cur.get("icon") or rec.get("icon") or local_icons["avatar"].get(nkey, ""))
            source = str(cur.get("source") or "").strip()
            if not source and rec.get("src"):
                source = SRC_LABELS.get(rec["src"], rec["src"])
            prob = str(cur.get("prob") or rec.get("prob") or "").strip()
            item = {
                "id": "",
                "name": name,
                "slot": slot_ko,
                "source": source,
                "isNew": bool(cur.get("isNew", False)),
                "isHidden": bool(cur.get("isHidden", False)),
                "icon": icon,
                "simSlot": sim_slot,
            }
            if prob:
                item["prob"] = prob
            if cur.get("extraSourceCount"):
                item["extraSourceCount"] = int(cur["extraSourceCount"])
            entries.append((0 if cur else (1 if icon else 2), cur_pos, str(rec["srcId"]), name, item))

        # Preserve any truly unmatched curated entries
        for nkey, (cur_pos, cur) in cur_av.items():
            if nkey in used_cur_av:
                continue
            slot_ko = cur.get("slot") or "투구"
            item = {
                "id": "",
                "name": cur.get("name", ""),
                "slot": slot_ko,
                "source": str(cur.get("source") or ""),
                "isNew": bool(cur.get("isNew", False)),
                "isHidden": bool(cur.get("isHidden", False)),
                "icon": safe_rel_icon(cur.get("icon", "")),
                "simSlot": cur.get("simSlot") or SLOT_KO_TO_SIM.get(slot_ko, "head"),
            }
            if cur.get("prob"):
                item["prob"] = str(cur["prob"])
            if cur.get("extraSourceCount"):
                item["extraSourceCount"] = int(cur["extraSourceCount"])
            entries.append((0, cur_pos, "cur_" + nkey, item["name"], item))

        entries.sort(key=lambda x: (x[0], x[1], x[3], x[2]))
        out = []
        for i, (_, _, _, _, item) in enumerate(entries, start=1):
            item["id"] = f"av_{i:04d}"
            out.append(item)
        return out

    def build_ext_weapon_list():
        entries = []
        extra_wtypes = set()
        for rec in ew_raw.values():
            name = rec["name"]
            nkey = norm_key(name)
            hit = None
            if nkey in cur_ew and nkey not in used_cur_ew:
                hit = cur_ew[nkey]
                used_cur_ew.add(nkey)
            cur_pos, cur = hit if hit else (10_000_000, {})
            icon = safe_rel_icon(cur.get("icon") or rec.get("icon") or local_icons["ext_weapon"].get(nkey, ""))
            wtype = str(cur.get("weaponType") or "").strip() or extract_weapon_type(name, known_weapon_types)
            if wtype:
                extra_wtypes.add(wtype)
            chars = sort_characters(rec["chars"], total_chars)
            source = str(cur.get("source") or rec.get("src") or "").strip()
            item = {
                "id": "",
                "name": name,
                "weaponType": wtype,
                "characters": chars,
                "source": source,
                "isNew": bool(cur.get("isNew", False)),
                "isHidden": bool(cur.get("isHidden", False)),
                "icon": icon,
                "simSlot": "weapon_av",
            }
            if cur.get("prob"):
                item["prob"] = str(cur["prob"])
            if cur.get("extraSourceCount"):
                item["extraSourceCount"] = int(cur["extraSourceCount"])
            entries.append((0 if cur else (1 if icon else 2), cur_pos, str(rec["srcId"]), name, item))

        entries.sort(key=lambda x: (x[0], x[1], x[3], x[2]))
        out = []
        for i, (_, _, _, _, item) in enumerate(entries, start=1):
            item["id"] = f"ew_{i:04d}"
            out.append(item)
        return out, extra_wtypes

    def build_ext_costume_list():
        entries = []
        extra_sources = set()
        for rec in ec_raw.values():
            name = rec["name"]
            nkey = norm_key(name)
            hit = None
            if nkey in cur_ec and nkey not in used_cur_ec:
                hit = cur_ec[nkey]
                used_cur_ec.add(nkey)
            cur_pos, cur = hit if hit else (10_000_000, {})
            icon = safe_rel_icon(cur.get("icon") or rec.get("icon") or local_icons["ext_costume"].get(nkey, ""))
            raw_src = str(cur.get("source") or rec.get("src") or "").strip()
            source = SRC_LABELS.get(raw_src, raw_src)
            if source:
                extra_sources.add(source)
            chars = sort_characters(rec["chars"], total_chars)
            item = {
                "id": "",
                "name": name,
                "characters": chars,
                "source": source,
                "isNew": bool(cur.get("isNew", False)),
                "isHidden": bool(cur.get("isHidden", False)),
                "icon": icon,
                "simSlot": "costume",
            }
            if cur.get("prob"):
                item["prob"] = str(cur["prob"])
            if cur.get("extraSourceCount"):
                item["extraSourceCount"] = int(cur["extraSourceCount"])
            entries.append((0 if cur else (1 if icon else 2), cur_pos, str(rec["srcId"]), name, item))

        entries.sort(key=lambda x: (x[0], x[1], x[3], x[2]))
        out = []
        for i, (_, _, _, _, item) in enumerate(entries, start=1):
            item["id"] = f"ec_{i:04d}"
            out.append(item)
        return out, extra_sources

    def build_hair_list():
        entries = []
        for rec in hr_raw.values():
            name = rec["name"]
            hkey = norm_hair_key(name)
            hit = None
            if hkey in cur_hr and hkey not in used_cur_hr:
                hit = cur_hr[hkey]
                used_cur_hr.add(hkey)
            cur_pos, cur = hit if hit else (10_000_000, {})
            # Preserve display name from curated entry when matched (e.g., "긴 머리 업 스타일")
            display_name = str(cur.get("name") or name).strip()
            icon = safe_rel_icon(cur.get("icon") or rec.get("icon") or local_icons["hair"].get(hkey, ""))
            is_shared = total_chars > 0 and len(rec["chars"]) >= total_chars
            chars = ["전체"] if is_shared else sort_characters(rec["chars"], total_chars)
            kind = "공용" if is_shared else "전용"
            source = str(cur.get("source") or "").strip()
            prob = str(cur.get("prob") or rec.get("prob") or "").strip()
            item = {
                "id": "",
                "name": display_name,
                "kind": kind,
                "characters": chars,
                "source": source,
                "isNew": bool(cur.get("isNew", False)),
                "isHidden": bool(cur.get("isHidden", False)),
                "icon": icon,
                "simSlot": "hair",
            }
            if prob:
                item["prob"] = prob
            if cur.get("extraSourceCount"):
                item["extraSourceCount"] = int(cur["extraSourceCount"])
            entries.append((0 if cur else (1 if icon else 2), cur_pos, str(rec["srcId"]), display_name, item))

        entries.sort(key=lambda x: (x[0], x[1], x[3], x[2]))
        out = []
        for i, (_, _, _, _, item) in enumerate(entries, start=1):
            item["id"] = f"hr_{i:04d}"
            out.append(item)
        return out

    avatar_list = build_avatar_list()
    ext_weapon_list, extra_wtypes = build_ext_weapon_list()
    ext_costume_list, extra_ec_sources = build_ext_costume_list()
    hair_list = build_hair_list()

    merged_wtypes = list(known_weapon_types)
    for wt in sorted(extra_wtypes):
        if wt not in merged_wtypes:
            merged_wtypes.append(wt)

    merged_av_sources = list(known_av_sources)
    for r in avatar_list:
        if r.get("source") and r["source"] not in merged_av_sources:
            merged_av_sources.append(r["source"])

    merged_hr_sources = list(known_hr_sources)
    for r in hair_list:
        if r.get("source") and r["source"] not in merged_hr_sources:
            merged_hr_sources.append(r["source"])

    all_chars = list(known_chars)
    for cn in sorted(char_names, key=lambda c: (CHAR_RANK.get(c, 999), c)):
        if cn not in all_chars:
            all_chars.append(cn)

    return {
        "schemaVersion": 1,
        "updatedAt": updated_at,
        "sourceMode": source_mode,
        "meta": {
            "avatar": {
                "totalKnown": len(avatar_list),
                "slots": ["투구", "머리", "몸", "다리", "효과"],
                "sources": merged_av_sources,
            },
            "ext_weapon": {
                "totalKnown": len(ext_weapon_list),
                "weaponTypes": merged_wtypes,
                "characters": all_chars,
            },
            "hair": {
                "totalKnown": len(hair_list),
                "sources": merged_hr_sources,
                "kinds": ["공용", "전용"],
                "characters": all_chars,
            },
            "ext_costume": {
                "totalKnown": len(ext_costume_list),
                "characters": all_chars,
                "sources": sorted(extra_ec_sources),
            },
        },
        "avatar": avatar_list,
        "ext_weapon": ext_weapon_list,
        "hair": hair_list,
        "ext_costume": ext_costume_list,
    }


def main() -> int:
    parser = argparse.ArgumentParser(description="Build full data/cosmetics.json catalog.")
    parser.add_argument("--source-dir", type=Path, default=DEFAULT_SOURCE_DIR, help="Directory with char dump JSONs or flat CSV/JSON files")
    parser.add_argument("--output", type=Path, default=DEFAULT_OUTPUT, help="Output JSON path")
    parser.add_argument("--updated-at", default="2026-12-29", help="ISO date string for updatedAt")
    parser.add_argument("--dry-run", action="store_true", help="Print summary without writing output file")
    args = parser.parse_args()

    existing = load_existing_cosmetics(args.output)
    catalog = build_catalog(args.source_dir, existing, args.updated_at)

    counts = {k: len(catalog[k]) for k in ("avatar", "ext_weapon", "hair", "ext_costume")}
    with_icons = {k: sum(1 for r in catalog[k] if r.get("icon")) for k in ("avatar", "ext_weapon", "hair", "ext_costume")}
    total = sum(counts.values())

    print(f"Source: {args.source_dir} ({catalog['sourceMode']})")
    print(f"Counts: {counts} (total={total})")
    print(f"Local icons linked: {with_icons}")

    if args.dry_run:
        print("DRY RUN — no file written.")
        return 0

    args.output.parent.mkdir(parents=True, exist_ok=True)
    text = json.dumps(catalog, ensure_ascii=False, separators=(",", ":"))
    args.output.write_text(text + "\n", encoding="utf-8")
    size_kb = os.path.getsize(args.output) / 1024.0
    print(f"Wrote {args.output} ({size_kb:.1f} KB)")
    return 0


if __name__ == "__main__":
    sys.exit(main())
