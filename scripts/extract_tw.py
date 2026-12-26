#!/usr/bin/env python3
"""Zero-dependency TalesWeaver SingleFile HTML & HAR extractor.

Extracts:
  1. Equipment DB (*장비 DB*.html or sample_equip.html) -> equipment.json/.csv + items_viewer_ready.json
  2. Ability DB (*어빌리티 DB*.html or sample_ability.html) -> ability.json/.csv (rowspan=2 paired)
  3. Other populated SPA tabs (avatar, ext_weapon, ext_costume, hair, options) -> <cat>.json/.csv
  4. HAR image archives (*.har recursively) -> assets/images/{equipment,ability,har_misc}

Equipment & ability icons preserve original extension (.png) by default to stay consistent
with data/items.json; large appearance sets use WebP when Pillow is installed (or --force-webp).
"""

import argparse
import base64
import csv
import hashlib
import io
import json
import re
import sys
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import unquote, urlparse

try:
    from PIL import Image
    HAS_PIL = True
except ImportError:
    HAS_PIL = False

BASE_DIR = Path(__file__).resolve().parent.parent
DEFAULT_INPUT = BASE_DIR / "TW"
DEFAULT_OUTPUT = BASE_DIR / "TW_extracted"

STAT_COLS = ["찌르기", "베기", "물리방어", "마법공격", "마법방어", "명중", "회피", "민첩", "크리티컬"]
WEBP_QUALITY = 85
VOID_TAGS = {"img", "br", "input", "meta", "link", "hr", "col", "source", "area", "base", "embed", "param", "track", "wbr"}
KEEP_EXT_CATEGORIES = {"equipment", "ability"}

WEAPON_SUBTYPES = {
    "단검", "단도", "대검", "도끼", "로드", "마법검", "마법총", "메이스",
    "물리검", "물리총", "봉", "사이드", "세검", "셉터", "소드셰이프", "스몰소드",
    "스태프", "아밍소드", "완드", "장검", "창", "채찍", "카라", "클로",
    "태도", "토템", "평도", "플레일", "해머", "핸드런처", "핸드벨",
    "마법검(sub)", "물리검(sub)",
}
WRIST_SUBTYPES = {
    "리스트", "마법탄창", "물리탄창", "방패", "밴드", "수정구", "스펠북", "암릿", "펜듈럼",
}
ARMOR_SUBTYPES = {"로브", "메일", "슈츠", "아머", "마법갑옷"}
ARTIFACT_SUBTYPES = {
    "마법공격", "마법방어(신성)", "베기", "찌르기", "마법 베기", "물리 복합", "힘", "능력",
}
EXACT_SLOT_MAP = {
    "투구": "투구",
    "머리": "머리",
    "몸": "몸",
    "손": "손",
    "발": "다리",
    "다리": "다리",
}

ATTACK_TYPE_MAP = {
    "찌르기": {"세검", "단검", "창", "스몰소드", "물리총", "클로", "핸드런처", "찌르기"},
    "베기": {"평도", "도끼", "채찍", "카라", "물리검", "물리검(sub)", "사이드", "아밍소드", "소드셰이프", "베기"},
    "물복": {"장검", "태도", "메이스", "단도", "봉", "플레일", "물리 복합"},
    "마검": {"대검", "마법 베기"},
    "마공": {"스태프", "완드", "마법총", "셉터", "토템", "마법공격"},
    "마방": {"로드", "핸드벨", "마법검", "마법검(sub)", "해머", "마법방어(신성)"},
}

TAB_TBODY_MAP = [
    ("avatar", "avatarListBody", ["*아바타 DB*.html", "*avatar*.html"]),
    ("ext_weapon", "weaponListBody", ["*확장 무기 DB*.html", "*weapon*.html"]),
    ("ext_costume", "costumeListBody", ["*확장 의상 DB*.html", "*costume*.html"]),
    ("hair", "hairListBody", ["*헤어 DB*.html", "*hair*.html"]),
    ("options", "bonusListBody", ["*부가옵션*.html", "*bonus*.html", "*option*.html"]),
]


def sanitize_name(name: str) -> str:
    cleaned = re.sub(r'[\\/*?:"<>|%#,\s]+', "_", str(name or "")).strip("_")
    cleaned = re.sub(r"_+", "_", cleaned)
    return cleaned[:70] or "unnamed"


def parse_sf_images(html_text: str) -> dict:
    return dict(
        re.findall(
            r'(--sf-img-\d+)\s*:\s*url\(["\']?(data:image/[^"\')\s]+)["\']?\)',
            html_text,
        )
    )


def save_image_bytes(
    raw_bytes: bytes,
    mime_hint: str,
    img_root: Path,
    category: str,
    item_name: str,
    force_webp: bool = False,
) -> str:
    sub_dir = img_root / category
    sub_dir.mkdir(parents=True, exist_ok=True)
    stem = sanitize_name(item_name)
    digest = hashlib.sha1(raw_bytes).hexdigest()

    use_webp = HAS_PIL and "svg" not in mime_hint and (force_webp or category not in KEEP_EXT_CATEGORIES)
    raw_ext = (
        "webp" if "webp" in mime_hint else (
            "jpg" if ("jpeg" in mime_hint or "jpg" in mime_hint) else (
                "gif" if "gif" in mime_hint else (
                    "svg" if "svg" in mime_hint else "png"
                )
            )
        )
    )
    ext = "webp" if use_webp else raw_ext

    encoded = raw_bytes
    if use_webp:
        try:
            with Image.open(io.BytesIO(raw_bytes)) as img:
                if img.mode not in ("RGB", "RGBA"):
                    img = img.convert("RGBA")
                buf = io.BytesIO()
                img.save(buf, format="WEBP", quality=WEBP_QUALITY, method=6)
                encoded = buf.getvalue()
        except Exception:
            ext = raw_ext
            encoded = raw_bytes

    enc_digest = hashlib.sha1(encoded).hexdigest()
    counter = 1
    while True:
        filename = f"{stem}.{ext}" if counter == 1 else f"{stem}_{counter}.{ext}"
        out_path = sub_dir / filename
        if not out_path.exists():
            try:
                out_path.write_bytes(encoded)
            except Exception:
                return ""
            return f"{category}/{filename}"
        try:
            existing_digest = hashlib.sha1(out_path.read_bytes()).hexdigest()
            if existing_digest == enc_digest or existing_digest == digest:
                return f"{category}/{filename}"
        except Exception:
            return f"{category}/{filename}"
        counter += 1


def save_data_uri(
    data_uri: str,
    img_root: Path,
    category: str,
    item_name: str,
    force_webp: bool = False,
) -> str:
    if not data_uri or "base64," not in data_uri or "image/svg" in data_uri.lower():
        return ""
    mime_part, b64_part = data_uri.split("base64,", 1)
    b64_clean = re.sub(r"\s+", "", b64_part)
    try:
        raw_bytes = base64.b64decode(b64_clean)
    except Exception:
        return ""
    if not raw_bytes:
        return ""
    return save_image_bytes(raw_bytes, mime_part.lower(), img_root, category, item_name, force_webp=force_webp)


def resolve_img_from_node(node: dict, sf_imgs: dict) -> str:
    if node.get("tag") == "img":
        attrs = node.get("attrs", {})
        src = attrs.get("src", "")
        if src.startswith("data:image/") and "base64," in src and "image/svg" not in src:
            return src
        style = attrs.get("style", "")
        m = re.search(r"var\((--sf-img-\d+)\)", style)
        if m and m.group(1) in sf_imgs:
            return sf_imgs[m.group(1)]
    for child in node.get("children", []):
        if isinstance(child, dict):
            found = resolve_img_from_node(child, sf_imgs)
            if found:
                return found
    return ""


def node_text(node, exclude_classes=None) -> str:
    if isinstance(node, str):
        return node
    classes = set(node.get("attrs", {}).get("class", "").split())
    if exclude_classes and (classes & exclude_classes):
        return ""
    parts = [node_text(ch, exclude_classes) for ch in node.get("children", [])]
    return re.sub(r"\s+", " ", " ".join(p for p in parts if p)).strip()


def find_all(node: dict, tag=None, cls=None) -> list:
    out = []
    if not isinstance(node, dict):
        return out
    classes = set(node.get("attrs", {}).get("class", "").split())
    tag_ok = tag is None or node.get("tag") == tag
    cls_ok = cls is None or cls in classes
    if tag_ok and cls_ok:
        out.append(node)
    for ch in node.get("children", []):
        if isinstance(ch, dict):
            out.extend(find_all(ch, tag, cls))
    return out


def find_first(node: dict, tag=None, cls=None):
    res = find_all(node, tag, cls)
    return res[0] if res else None


class TbodyTreeParser(HTMLParser):
    def __init__(self, target_tbody_id: str) -> None:
        super().__init__(convert_charrefs=True)
        self.target_id = target_tbody_id
        self.rows = []
        self._in_target = False
        self._stack = []

    def _new_el(self, tag: str, attrs: dict) -> dict:
        return {"tag": tag, "attrs": attrs, "children": []}

    def _pop_until(self, tags: set) -> None:
        for i in range(len(self._stack) - 1, -1, -1):
            if self._stack[i]["tag"] in tags:
                self._stack = self._stack[:i]
                return

    def handle_starttag(self, tag: str, attrs: list) -> None:
        attr_map = dict(attrs)
        if tag == "tbody":
            if self._in_target:
                self._finish_target()
            if attr_map.get("id") == self.target_id:
                self._in_target = True
                self._stack = []
            return

        if not self._in_target:
            return

        if tag == "tr":
            self._close_open_tr()
            tr = self._new_el("tr", attr_map)
            self._stack = [tr]
            return
        if tag in ("td", "th"):
            self._pop_until({"td", "th"})
            if not self._stack:
                self._stack = [self._new_el("tr", {})]
            cell = self._new_el(tag, attr_map)
            self._stack[-1]["children"].append(cell)
            self._stack.append(cell)
            return

        if not self._stack:
            return
        el = self._new_el(tag, attr_map)
        self._stack[-1]["children"].append(el)
        if tag not in VOID_TAGS:
            self._stack.append(el)

    def handle_endtag(self, tag: str) -> None:
        if not self._in_target:
            return
        if tag == "tbody" or tag == "table":
            self._finish_target()
            return
        if tag == "tr":
            self._close_open_tr()
            return
        for i in range(len(self._stack) - 1, -1, -1):
            if self._stack[i]["tag"] == tag:
                self._stack = self._stack[:i]
                return

    def handle_data(self, data: str) -> None:
        if self._in_target and self._stack:
            self._stack[-1]["children"].append(data)

    def _close_open_tr(self) -> None:
        if self._stack and self._stack[0]["tag"] == "tr":
            self.rows.append(self._stack[0])
        self._stack = []

    def _finish_target(self) -> None:
        self._close_open_tr()
        self._in_target = False
        self._stack = []

    def close(self) -> None:
        super().close()
        if self._in_target:
            self._finish_target()


def extract_tbody_rows(html: str, tbody_id: str) -> list:
    parser = TbodyTreeParser(tbody_id)
    parser.feed(html)
    parser.close()
    return parser.rows


def strip_parens(txt: str) -> str:
    return re.sub(r"\([^)]*\)", "", str(txt or "")).strip()


def parse_range(txt: str) -> tuple:
    nums = [int(n) for n in re.findall(r"\d+", strip_parens(txt))]
    if not nums:
        return (0, 0)
    if len(nums) == 1:
        return (nums[0], nums[0])
    return (min(nums[0], nums[1]), max(nums[0], nums[1]))


def parse_max_num(txt: str) -> int:
    nums = [int(n) for n in re.findall(r"\d+", strip_parens(txt))]
    return nums[-1] if nums else 0


def parse_level(wear_text: str) -> int:
    m = re.search(r"Lv\.?\s*(\d+)", wear_text, re.I)
    return int(m.group(1)) if m else 310


def infer_tier(name: str) -> str:
    for t in ["세크리드", "세크리스", "이클립스", "어비스", "아퀼루스", "피타", "왕국", "공화국", "네냐플", "아티팩트", "베베정령", "진-", "하이"]:
        if t in name:
            if t in ("왕국", "공화국", "네냐플"):
                return "왕국/공화국"
            if t == "세크리스":
                return "세크리드"
            return t
    return "기타"


def infer_slot(sub_type: str, name: str) -> str:
    st = (sub_type or "").strip()
    if st in WEAPON_SUBTYPES:
        return "무기"
    if st in WRIST_SUBTYPES:
        return "손목"
    if st in ARMOR_SUBTYPES:
        return "갑옷"
    if st in ARTIFACT_SUBTYPES:
        return "아티팩트"
    if st in EXACT_SLOT_MAP:
        return EXACT_SLOT_MAP[st]

    if any(k in st for k in ("투구", "헬름")) or "헬름" in name:
        return "투구"
    if any(k in st for k in ("갑옷", "로브", "아머", "메일", "슈츠")):
        return "갑옷"
    if any(k in st for k in ("손목", "리스트", "밴드", "암릿", "방패", "수정구", "스펠북", "탄창", "펜듈럼")):
        return "손목"
    if st == "머리" or "서클릿" in name:
        return "머리"
    if st == "몸" or "윙" in name:
        return "몸"
    if st == "손" or "글러브" in name or "건틀릿" in name:
        return "손"
    if st in ("발", "다리") or "부츠" in name or "슈즈" in name:
        return "다리"
    if any(k in st for k in ("능력", "힘", "신성", "복합")):
        return "아티팩트"
    return "무기"


def infer_attack_type(sub_type: str, name: str) -> str:
    st = (sub_type or "").strip()
    for atk_type, st_set in ATTACK_TYPE_MAP.items():
        if st in st_set:
            return atk_type
    return "공통"


def save_json_and_csv(records: list, data_dir: Path, base_name: str) -> None:
    json_path = data_dir / f"{base_name}.json"
    json_path.write_text(json.dumps(records, ensure_ascii=False, indent=2), encoding="utf-8")
    if not records:
        return
    fieldnames = []
    for r in records:
        for k, v in r.items():
            if k not in fieldnames and not isinstance(v, (dict, list)):
                fieldnames.append(k)
    csv_path = data_dir / f"{base_name}.csv"
    with csv_path.open("w", encoding="utf-8-sig", newline="") as f:
        writer = csv.DictWriter(f, fieldnames=fieldnames, extrasaction="ignore")
        writer.writeheader()
        writer.writerows(records)


def collect_files(input_dir: Path, patterns: list) -> list:
    seen = set()
    files = []
    for pat in patterns:
        for fp in sorted(input_dir.rglob(pat)):
            if fp.is_file() and fp not in seen:
                seen.add(fp)
                files.append(fp)
    return files


def extract_equipment(input_dir: Path, data_dir: Path, img_root: Path, force_webp: bool = False) -> int:
    files = collect_files(input_dir, ["*장비 DB*.html", "*equip*.html"])
    if not files:
        return 0
    print(f"[equipment] 대상 HTML: {len(files)}개")
    equip_map = {}
    skipped_cols = 0

    for fp in files:
        html = fp.read_text(encoding="utf-8", errors="ignore")
        sf_imgs = parse_sf_images(html)
        rows = extract_tbody_rows(html, "equipmentListBody")
        for tr in rows:
            cls_set = set(tr.get("attrs", {}).get("class", "").split())
            if "equip-row" not in cls_set:
                continue
            strong_el = find_first(tr, "strong")
            if not strong_el:
                continue
            label_els = find_all(strong_el, cls="db-label")
            labels = [node_text(lbl).upper() for lbl in label_els if node_text(lbl)]
            is_new = any("NEW" in lbl for lbl in labels)
            name = node_text(strong_el, exclude_classes={"db-label"})
            if not name:
                continue

            stat_tds = find_all(tr, "td", "equip-stat")
            if len(stat_tds) != len(STAT_COLS):
                skipped_cols += 1
                print(
                    f"  [WARN] '{name}' ({fp.name}): td.equip-stat={len(stat_tds)} != {len(STAT_COLS)}, 건너뜀",
                    file=sys.stderr,
                )
                continue

            name_block = find_first(tr, cls="equip-name-block") or tr
            small_el = find_first(name_block, "small")
            sub_type = node_text(small_el) if small_el else ""

            wear_td = find_first(tr, "td", "equip-wear")
            wear_parts = [node_text(sp) for sp in find_all(wear_td, "span")] if wear_td else []
            wear = " / ".join(p for p in wear_parts if p)

            thumb = find_first(tr, cls="equip-thumb") or tr
            data_uri = resolve_img_from_node(thumb, sf_imgs)
            icon_rel = save_data_uri(data_uri, img_root, "equipment", name, force_webp=force_webp) if data_uri else ""

            stats = {}
            flat_stats = {}
            for col_name, td in zip(STAT_COLS, stat_tds):
                rng_el = find_first(td, cls="range")
                lim_el = find_first(td, cls="limit")
                r_txt = node_text(rng_el) if rng_el else node_text(td, exclude_classes={"limit"})
                l_txt = node_text(lim_el) if lim_el else ""
                mn, mx = parse_range(r_txt)
                lim_val = parse_max_num(l_txt)
                stats[col_name] = {
                    "range": r_txt,
                    "min": mn,
                    "max": mx,
                    "limit": lim_val,
                }
                flat_stats[f"{col_name}_범위"] = r_txt
                flat_stats[f"{col_name}_한계"] = lim_val if lim_val > 0 else ""

            raw_idx = tr.get("attrs", {}).get("data-index", "")
            try:
                data_index = int(str(raw_idx).strip())
            except ValueError:
                data_index = 999999

            equip_map[name] = {
                "dataIndex": data_index,
                "name": name,
                "subType": sub_type,
                "isNew": is_new,
                "labels": labels,
                "wear": wear,
                "level": parse_level(wear),
                "icon": icon_rel,
                "stats": stats,
                **flat_stats,
            }

    equip_list = sorted(equip_map.values(), key=lambda x: (x.get("dataIndex", 999999), x.get("name", "")))
    save_json_and_csv(equip_list, data_dir, "equipment")

    viewer_items = []
    for idx, eq in enumerate(equip_list, 1):
        base_stats = {}
        max_stats = {}
        stat_ranges = {}
        for col in STAT_COLS:
            st = eq["stats"].get(col, {})
            rng = str(st.get("range", "") or "").strip()
            if rng and rng != "-":
                stat_ranges[col] = rng
            if st.get("max", 0) > 0:
                base_stats[col] = st["max"]
            if st.get("limit", 0) > 0:
                max_stats[col] = st["limit"]
        slot = infer_slot(eq["subType"], eq["name"])
        is_sub_weapon = "(sub)" in eq["subType"].lower() or "(sub)" in eq["name"].lower()
        viewer_items.append(
            {
                "id": f"ext_item_{idx}",
                "dataIndex": eq.get("dataIndex", idx - 1),
                "name": eq["name"],
                "slot": slot,
                "subType": eq["subType"] or slot,
                "optionSlot": "손목" if is_sub_weapon else slot,
                "isSubWeapon": is_sub_weapon,
                "tier": infer_tier(eq["name"]),
                "attackType": infer_attack_type(eq["subType"], eq["name"]),
                "level": eq["level"],
                "wear": eq["wear"],
                "isNew": eq["isNew"],
                "labels": eq.get("labels", []),
                "icon": eq["icon"],
                "baseStats": base_stats,
                "maxStats": max_stats,
                "statRanges": stat_ranges,
                "recommendedOptions": [],
                "recommendedAbilities": [],
                "sourceQuestIds": [],
                "note": eq["wear"],
            }
        )

    (data_dir / "items_viewer_ready.json").write_text(
        json.dumps(viewer_items, ensure_ascii=False, indent=2),
        encoding="utf-8",
    )
    print(f"  -> 장비 {len(equip_list)}건 추출 완료 (스킵 {skipped_cols}건)")
    return len(equip_list)


def extract_abilities(input_dir: Path, data_dir: Path, img_root: Path, force_webp: bool = False) -> int:
    files = collect_files(input_dir, ["*어빌리티 DB*.html", "*ability*.html"])
    if not files:
        return 0
    print(f"[ability] 대상 HTML: {len(files)}개")
    seen = {}

    for fp in files:
        html = fp.read_text(encoding="utf-8", errors="ignore")
        sf_imgs = parse_sf_images(html)
        rows = extract_tbody_rows(html, "abilityListBody")
        current = None
        for tr in rows:
            cls_set = set(tr.get("attrs", {}).get("class", "").split())
            if "is-head" in cls_set:
                strong_el = find_first(tr, "strong")
                if not strong_el:
                    current = None
                    continue
                label_els = find_all(strong_el, cls="db-label")
                labels = [node_text(lbl).upper() for lbl in label_els if node_text(lbl)]
                is_new = any("NEW" in lbl for lbl in labels)
                name = node_text(strong_el, exclude_classes={"db-label"})
                if not name:
                    current = None
                    continue
                small_el = find_first(tr, "small")
                group = node_text(small_el) if small_el else ""

                prob_td = find_first(tr, "td", "ability-prob")
                kind_el = find_first(prob_td, cls="ability-kind") if prob_td else None
                base_prob = node_text(prob_td, exclude_classes={"ability-kind"}) if prob_td else ""
                if kind_el and not base_prob:
                    base_prob = node_text(kind_el)

                eff_chips = [node_text(b) for b in find_all(tr, cls="ability-chip") if node_text(b)]
                thumb = find_first(tr, cls="equip-thumb") or tr
                data_uri = resolve_img_from_node(thumb, sf_imgs)
                icon_rel = save_data_uri(data_uri, img_root, "ability", group or name, force_webp=force_webp) if data_uri else ""

                current = {
                    "id": f"ab_{sanitize_name(name)}",
                    "name": name,
                    "group": group,
                    "isNew": is_new,
                    "labels": labels,
                    "baseProb": base_prob,
                    "baseEffects": eff_chips,
                    "addProb": "",
                    "addEffects": [],
                    "icon": icon_rel,
                }
                seen[name] = current
            elif "is-sub" in cls_set and current is not None:
                prob_td = find_first(tr, "td", "ability-prob")
                add_prob = node_text(prob_td, exclude_classes={"ability-kind"}) if prob_td else ""
                add_chips = [node_text(b) for b in find_all(tr, cls="ability-chip") if node_text(b)]
                current["addProb"] = add_prob
                current["addEffects"] = add_chips
                current = None

    ab_list = list(seen.values())
    save_json_and_csv(ab_list, data_dir, "ability")
    print(f"  -> 어빌리티 {len(ab_list)}건 추출 완료 (ability.json)")
    return len(ab_list)


def extract_generic_spa_tab(input_dir: Path, data_dir: Path, img_root: Path, category: str, tbody_id: str, patterns: list, force_webp: bool = False) -> int:
    files = collect_files(input_dir, patterns)
    if not files:
        return 0
    seen_sig = set()
    rows_out = []
    for fp in files:
        html = fp.read_text(encoding="utf-8", errors="ignore")
        sf_imgs = parse_sf_images(html)
        for tr in extract_tbody_rows(html, tbody_id):
            tds = find_all(tr, "td")
            if not tds:
                continue
            vals = [node_text(td) for td in tds]
            if not any(vals):
                continue
            rec = {f"col_{i+1}": v for i, v in enumerate(vals)}
            rec["name"] = vals[0]
            data_uri = resolve_img_from_node(tr, sf_imgs)
            if data_uri:
                rec["icon"] = save_data_uri(data_uri, img_root, category, vals[0], force_webp=force_webp)
            sig = json.dumps(rec, ensure_ascii=False, sort_keys=True)
            if sig not in seen_sig:
                seen_sig.add(sig)
                rows_out.append(rec)

    if rows_out:
        save_json_and_csv(rows_out, data_dir, category)
        print(f"[{category}] -> {len(rows_out)}행 추출 완료")
    return len(rows_out)


def extract_har_images(input_dir: Path, img_root: Path, force_webp: bool = False) -> int:
    har_files = sorted(input_dir.rglob("*.har"))
    if not har_files:
        return 0
    print(f"[har] 대상 HAR: {len(har_files)}개")
    saved = 0
    seen_paths = set()

    for fp in har_files:
        try:
            har = json.loads(fp.read_text(encoding="utf-8", errors="ignore"))
        except json.JSONDecodeError:
            continue
        for entry in har.get("log", {}).get("entries", []):
            content = entry.get("response", {}).get("content", {})
            mime = str(content.get("mimeType", "")).lower()
            text = content.get("text", "")
            enc = content.get("encoding", "")
            if not mime.startswith("image/") or not text:
                continue

            url = entry.get("request", {}).get("url", "")
            parsed_path = unquote(urlparse(url).path)
            stem = Path(parsed_path).stem or f"har_{saved + 1}"

            if "equipment-images" in parsed_path:
                category = "equipment"
            elif "ability-images" in parsed_path:
                category = "ability"
            else:
                category = "har_misc"

            dedup_key = f"{category}/{stem}"
            if dedup_key in seen_paths:
                continue
            seen_paths.add(dedup_key)

            try:
                raw_bytes = base64.b64decode(text) if enc == "base64" else text.encode("latin-1")
            except Exception:
                continue

            if save_image_bytes(raw_bytes, mime, img_root, category, stem, force_webp=force_webp):
                saved += 1

    print(f"  -> HAR 고유 이미지 {saved}장 추출 완료")
    return saved


def main() -> int:
    ap = argparse.ArgumentParser(description="Extract TalesWeaver SingleFile HTML & HAR datasets")
    ap.add_argument("input_dir", nargs="?", type=Path, default=DEFAULT_INPUT)
    ap.add_argument("out_dir", nargs="?", type=Path, default=DEFAULT_OUTPUT)
    ap.add_argument("--force-webp", action="store_true", help="Convert equipment/ability icons to WebP as well")
    args = ap.parse_args()

    if not args.input_dir.exists():
        print(f"ERROR: 입력 폴더를 찾을 수 없습니다: {args.input_dir}", file=sys.stderr)
        return 1

    data_dir = args.out_dir / "data"
    img_root = args.out_dir / "assets" / "images"
    data_dir.mkdir(parents=True, exist_ok=True)
    img_root.mkdir(parents=True, exist_ok=True)

    print(f"입력: {args.input_dir}")
    print(f"출력: {args.out_dir}")
    print(
        f"이미지 모드: equipment/ability={'WebP' if (args.force_webp and HAS_PIL) else '원본(.png) 유지'}, "
        f"기타={'WebP (q=' + str(WEBP_QUALITY) + ')' if HAS_PIL else '원본 유지'}\n"
    )

    extract_equipment(args.input_dir, data_dir, img_root, force_webp=args.force_webp)
    extract_abilities(args.input_dir, data_dir, img_root, force_webp=args.force_webp)
    for category, tbody_id, patterns in TAB_TBODY_MAP:
        extract_generic_spa_tab(args.input_dir, data_dir, img_root, category, tbody_id, patterns, force_webp=args.force_webp)
    extract_har_images(args.input_dir, img_root, force_webp=args.force_webp)

    print("\n완료 요약:")
    for sub in sorted(img_root.iterdir()):
        if sub.is_dir():
            print(f"  - assets/images/{sub.name}/ : {len(list(sub.glob('*')))}개")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
