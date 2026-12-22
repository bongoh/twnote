#!/usr/bin/env python3
"""Apply extracted TalesDB Equipment (376) & Ability (71) tables + icons into tw-db.

Idempotent, zero-dependency script (reads only local TW_extracted/ inside workspace):
  1. Copies icons:
     - TW_extracted/images/equipment/*               -> assets/images/equipment/
     - TW_extracted/images/ability/*                 -> assets/images/ability/
     - TW_extracted/images/calculators/equip_materials/* -> assets/images/calc/materials/
  2. Merges data/items.json (376 real items + fairy_pita_weapon + akrad_artifact = 378),
     preserving all canonical legacy IDs used by quests.json and js/calc.js PRESETS.
  3. Merges data/abilities.json (71 real abilities), preserving matching slot/note.
  4. Extends assets/images/calc/manifest.js with mat.* icon mappings for all 54 #8 materials.
"""

from __future__ import annotations

import json
import re
import shutil
import sys
from pathlib import Path

ROOT_DIR = Path(__file__).resolve().parent.parent
EXT_DIR = ROOT_DIR / "TW_extracted"
DATA_DIR = ROOT_DIR / "data"
IMG_DIR = ROOT_DIR / "assets" / "images"

# Canonical legacy ID -> exact real extracted item name
LEGACY_ID_TO_NAME = {
    "aquilus_helm": "아퀼루스 헬름",
    "aquilus_head": "아퀼루스 아뮬렛",
    "aquilus_wing": "아퀼루스 윙",
    "aquilus_hand": "아퀼루스 건틀렛",
    "aquilus_leg": "아퀼루스 부츠",
    "aquilus_armor": "아퀼루스 아머",
    "aquilus_wrist": "아퀼루스 리스트",
    "aquilus_weapon": "아퀼루스 소드",
    "abyss_helm": "어비스 헬름",
    "abyss_head": "어비스 아뮬렛",
    "abyss_wing": "어비스 윙",
    "abyss_hand": "어비스 건틀렛",
    "abyss_leg": "어비스 부츠",
    "abyss_armor": "어비스 아머",
    "abyss_wrist": "어비스 밴드",
    "abyss_weapon": "어비스 소드",
    "eclipse_helm": "이클립스 헬름",
    "eclipse_head": "이클립스 아뮬렛",
    "eclipse_wing": "이클립스 윙",
    "eclipse_hand": "이클립스 건틀렛",
    "eclipse_leg": "이클립스 부츠",
    "eclipse_armor": "이클립스 아머",
    "eclipse_wrist": "이클립스 밴드",
    "eclipse_weapon": "이클립스 소드",
    "eclipse_gladius_sub": "이클립스 글라디우스(sub)",
    "secris_helm": "세크리드 헬름",
    "secris_head": "세크리드 아뮬렛",
    "secris_wing": "세크리드 망토",
    "secris_hand": "세크리드 건틀렛",
    "secris_leg": "세크리드 부츠",
    "secris_armor": "세크리드 아머",
    "secris_wrist": "세크리드 밴드",
    "secris_weapon": "세크리드 소드",
    "psyche_defensio": "프시키의 신성 - 디펜시오",
}

KEEP_CURATED_IDS = ["fairy_pita_weapon", "akrad_artifact"]

ENKIRA_PART_ICON_MAP = {
    "엔키라 갑옷": "equipment/아퀼루스_아머.png",
    "엔키라 다리": "equipment/아퀼루스_부츠.png",
    "엔키라 머리": "equipment/아퀼루스_아뮬렛.png",
    "엔키라 몸": "equipment/아퀼루스_윙.png",
    "엔키라 손": "equipment/아퀼루스_건틀렛.png",
    "엔키라 손목": "equipment/아퀼루스_리스트.png",
    "엔키라 투구": "equipment/아퀼루스_헬름.png",
}


def sanitize_mat_slug(name: str) -> str:
    txt = re.sub(r"[\s·\-/]+", "_", str(name or "").strip())
    txt = re.sub(r'[\\/*?:"<>|()\[\],]+', "_", txt)
    txt = re.sub(r"_+", "_", txt).strip("_")
    return txt[:64] or "mat"


def copy_dir_files(src: Path, dst: Path) -> int:
    dst.mkdir(parents=True, exist_ok=True)
    if not src.exists():
        return 0
    count = 0
    for fp in sorted(src.iterdir()):
        if fp.is_file() and not fp.name.startswith("."):
            shutil.copy2(fp, dst / fp.name)
            count += 1
    return count


def assert_no_urls(obj, label: str) -> None:
    raw = json.dumps(obj, ensure_ascii=False)
    if re.search(r"https?://|cdn\.talesdb\.xyz|nexoncdn", raw, re.I):
        raise ValueError(f"External URL detected in {label}")


def build_items_json() -> list[dict]:
    ext_items = json.loads((EXT_DIR / "tables/equipment/items_viewer_ready.json").read_text("utf-8"))
    cur_items = json.loads((DATA_DIR / "items.json").read_text("utf-8"))
    cur_by_id = {it["id"]: it for it in cur_items}
    name_to_legacy_id = {name: lid for lid, name in LEGACY_ID_TO_NAME.items()}

    # Verify every legacy target exists in extracted items
    ext_names = {it["name"] for it in ext_items}
    missing = [f"{lid} -> {name}" for lid, name in LEGACY_ID_TO_NAME.items() if name not in ext_names]
    if missing:
        raise ValueError(f"Legacy preset items missing from extracted DB: {missing}")

    merged: list[dict] = []
    seen_ids: set[str] = set()

    for it in ext_items:
        item = dict(it)
        # Tier normalization
        if item.get("slot") == "아티팩트" and item.get("tier") == "기타":
            item["tier"] = "아티팩트"
        if item.get("tier") == "세크리스" or "세크리드" in item.get("name", ""):
            item["tier"] = "세크리드"

        # Assign canonical legacy ID & preserve curated metadata
        lid = name_to_legacy_id.get(item["name"])
        if lid:
            item["id"] = lid
            old = cur_by_id.get(lid, {})
            if old.get("recommendedOptions"):
                item["recommendedOptions"] = old["recommendedOptions"]
            if old.get("recommendedAbilities"):
                item["recommendedAbilities"] = old["recommendedAbilities"]
            if old.get("sourceQuestIds"):
                item["sourceQuestIds"] = old["sourceQuestIds"]
            if old.get("note"):
                item["note"] = old["note"]

        # Unique ID safety check
        if item["id"] in seen_ids:
            raise ValueError(f"Duplicate item ID while merging: {item['id']} ({item['name']})")
        seen_ids.add(item["id"])
        merged.append(item)

    # Append kept curated quest-reward/preset items
    akron_icon = "equipment/아크론의_신성.png"
    akron_exists = (IMG_DIR / akron_icon).exists()
    for cid in KEEP_CURATED_IDS:
        old = cur_by_id.get(cid)
        if not old:
            raise ValueError(f"Missing curated item to preserve: {cid}")
        if cid in seen_ids:
            continue
        item = dict(old)
        if cid == "akrad_artifact" and akron_exists and not item.get("icon"):
            item["icon"] = akron_icon
        if item.get("tier") == "세크리스":
            item["tier"] = "세크리드"
        seen_ids.add(cid)
        merged.append(item)

    assert_no_urls(merged, "data/items.json")
    (DATA_DIR / "items.json").write_text(json.dumps(merged, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    return merged


def build_abilities_json() -> list[dict]:
    ext_ab = json.loads((EXT_DIR / "tables/ability/ability.json").read_text("utf-8"))
    cur_ab = json.loads((DATA_DIR / "abilities.json").read_text("utf-8"))
    cur_by_name = {ab["name"]: ab for ab in cur_ab}

    merged: list[dict] = []
    seen_ids: set[str] = set()
    for ab in ext_ab:
        old = cur_by_name.get(ab["name"], {})
        aid = ab.get("id") or f"ab_{sanitize_mat_slug(ab['name'])}"
        if aid in seen_ids:
            suffix = 2
            while f"{aid}_{suffix}" in seen_ids:
                suffix += 1
            aid = f"{aid}_{suffix}"
        seen_ids.add(aid)

        rec = {
            "id": aid,
            "name": ab["name"],
            "group": ab.get("group", ""),
            "isNew": bool(ab.get("isNew", False)),
            "baseProb": ab.get("baseProb", ""),
            "baseEffects": list(ab.get("baseEffects") or []),
            "addProb": ab.get("addProb", ""),
            "addEffects": list(ab.get("addEffects") or []),
            "icon": ab.get("icon", ""),
        }
        if old.get("slot"):
            rec["slot"] = old["slot"]
        if old.get("note"):
            rec["note"] = old["note"]
        merged.append(rec)

    assert_no_urls(merged, "data/abilities.json")
    (DATA_DIR / "abilities.json").write_text(json.dumps(merged, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    return merged


def resolve_material_icon(mat_name: str, mat_files: dict[str, str]) -> str:
    # 1. Exact direct file match (by sanitized slug)
    slug = sanitize_mat_slug(mat_name)
    if slug in mat_files:
        return f"calc/materials/{mat_files[slug]}"

    # 2. Explicit NPC & exact mappings
    explicit_file_map = {
        "가공된 달의 광물(1)": "가공된_달의_광물(1)_흥정.png",
        "룬의 원석(20)": "룬의_원석(20)_흥정.png",
        "아크론 혈투의 증표(100)": "아크론_혈투의_증표(100).png",
        "아크론 혈투의 증표(50)": "아크론_혈투의_증표(100).png",
        "가짜 달여왕 군단의 인장(6)": "가짜_달여왕_군단의_인장(6).png",
        "프시키의 파편 - 강화": "프시키의_파편_-_파괴.png",
        "프시키의 파편 - 수호": "프시키의_파편_-_파괴.png",
        "프시키의 파편 - 파괴": "프시키의_파편_-_파괴.png",
        "아카드 서브검": "아카드_무기.png",
    }
    if mat_name in explicit_file_map:
        fname = explicit_file_map[mat_name]
        if (IMG_DIR / "calc" / "materials" / fname).exists():
            return f"calc/materials/{fname}"

    # 3. Enkira equipment silhouettes (relative to assets/images/)
    if mat_name in ENKIRA_PART_ICON_MAP:
        rel = ENKIRA_PART_ICON_MAP[mat_name]
        if (IMG_DIR / rel).exists():
            return rel

    # 4. Family alias rules
    if mat_name.startswith("수르트의 ") and "파편" in mat_name:
        return "calc/materials/수르트의_무기_파편.png"
    if mat_name.startswith("고대 기사의 "):
        return "calc/materials/고대_기사의_무기_파편.png"
    if mat_name.startswith("가짜 달여왕 군단의 ") and "인장" not in mat_name:
        return "calc/materials/가짜_달여왕_군단의_무기_파편.png"
    if mat_name.startswith("요새 "):
        return "calc/materials/요새_수호자의_보석_파편.png"

    return ""


def update_calc_manifest() -> tuple[int, int, list[str]]:
    manifest_path = IMG_DIR / "calc" / "manifest.js"
    existing: dict[str, str] = {}
    if manifest_path.exists():
        txt = manifest_path.read_text("utf-8")
        if "{" in txt and "}" in txt:
            existing = json.loads(txt[txt.index("{") : txt.rindex("}") + 1])

    # Remove stale mat.* keys before rebuilding cleanly (idempotent)
    manifest = {k: v for k, v in existing.items() if not k.startswith("mat.")}

    mat_dir = IMG_DIR / "calc" / "materials"
    mat_files: dict[str, str] = {}
    if mat_dir.exists():
        for fp in sorted(mat_dir.iterdir()):
            if fp.is_file() and not fp.name.startswith("."):
                stem_slug = sanitize_mat_slug(fp.stem)
                mat_files[stem_slug] = fp.name
                manifest[f"mat.{stem_slug}"] = f"calc/materials/{fp.name}"

    pb = json.loads((DATA_DIR / "calc-phase-b.json").read_text("utf-8"))
    mat_names = sorted({
        m["name"]
        for rec in pb["equipment"]["recipes"].values()
        for step in rec
        for m in step["materials"]
    })

    mapped_count = 0
    missing_mats: list[str] = []
    for mname in mat_names:
        rel = resolve_material_icon(mname, mat_files)
        if rel and (IMG_DIR / rel).exists():
            manifest[f"mat.{sanitize_mat_slug(mname)}"] = rel
            mapped_count += 1
        else:
            missing_mats.append(mname)

    assert_no_urls(manifest, "assets/images/calc/manifest.js")
    out_js = (
        "// Auto-generated by scripts/extract_calc_icons.py + scripts/apply_extracted_db.py (local-only, gitignored)\n"
        "// Delete assets/images/calc/ anytime to fall back cleanly to built-in SVG/text badges.\n"
        f"window.TW_CALC_ICONS = {json.dumps(manifest, ensure_ascii=False, indent=2)};\n"
    )
    manifest_path.write_text(out_js, encoding="utf-8")
    return len(manifest), mapped_count, missing_mats


def main() -> int:
    if not EXT_DIR.exists():
        print(f"ERROR: Missing {EXT_DIR}. Run scripts/extract_all_pages.py first.", file=sys.stderr)
        return 1

    # Ensure .gitkeep files exist
    for rel in ("equipment", "ability", "calc"):
        d = IMG_DIR / rel
        d.mkdir(parents=True, exist_ok=True)
        gk = d / ".gitkeep"
        if not gk.exists():
            gk.write_text("", encoding="utf-8")

    n_eq_img = copy_dir_files(EXT_DIR / "images/equipment", IMG_DIR / "equipment")
    n_ab_img = copy_dir_files(EXT_DIR / "images/ability", IMG_DIR / "ability")
    n_mat_img = copy_dir_files(EXT_DIR / "images/calculators/equip_materials", IMG_DIR / "calc/materials")

    items = build_items_json()
    abilities = build_abilities_json()
    total_keys, mat_mapped, missing_mats = update_calc_manifest()

    print(f"Copied images: equipment={n_eq_img}, ability={n_ab_img}, calc/materials={n_mat_img}")
    print(f"Updated data/items.json: {len(items)} items (all 34 legacy IDs + 2 curated preserved)")
    print(f"Updated data/abilities.json: {len(abilities)} abilities")
    print(f"Updated assets/images/calc/manifest.js: {total_keys} keys (#8 materials mapped: {mat_mapped}/54)")
    if missing_mats:
        print(f"  Missing materials: {missing_mats}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
