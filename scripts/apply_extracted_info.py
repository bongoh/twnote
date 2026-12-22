#!/usr/bin/env python3
"""Apply extracted TalesDB Skill Info (19 chars · 597 skills) & 7 Info Pages into tw-db.

Idempotent, zero-dependency script (reads only local TW_extracted/ inside workspace):
  1. Copies icons recursively:
     - TW_extracted/images/skills/* -> assets/images/skills/
     - TW_extracted/images/info/*   -> assets/images/info/
  2. Builds data/info-skills.json (19 characters mapped to Korean display names).
  3. Builds data/info-pages.json (7 info pages with parsed integer seed caps in 'man' units).
  4. Verifies 0 external URLs in generated JSON files.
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

CHAR_NAME_MAP = {
    "0_Lucian": "루시안",
    "1_Boris": "보리스",
    "2_Maximin": "막시민",
    "3_Sivelin": "시벨린",
    "4_Josua": "조슈아",
    "5_Lanziee": "란지에",
    "6_Isaac": "이자크",
    "7_Mila": "밀라",
    "8_Tichiel": "티치엘",
    "9_Ispin": "이스핀",
    "10_Nayatrei": "나야트레이",
    "11_Anais": "아나이스",
    "12_Cloe": "클로에",
    "13_Benya": "벤야",
    "14_Isolet": "이솔렛",
    "15_Roamini": "로아미니",
    "16_Nocturne": "녹턴",
    "17_Rice": "리체",
    "18_Yevgnen": "예프넨",
}

INFO_PAGE_KEYS = [
    "weekly_seed_limit",
    "battle_buff_limit",
    "exp_buff",
    "rare_buff",
    "eta_info",
    "soul_link",
    "crown",
]


def assert_no_urls(obj, label: str) -> None:
    raw = json.dumps(obj, ensure_ascii=False)
    if re.search(r"https?://|cdn\.talesdb\.xyz|nexoncdn", raw, re.I):
        raise ValueError(f"External URL detected in {label}")


def copy_tree_files(src: Path, dst: Path) -> int:
    dst.mkdir(parents=True, exist_ok=True)
    if not src.exists():
        return 0
    count = 0
    for fp in sorted(src.rglob("*")):
        if fp.is_file() and not fp.name.startswith("."):
            rel = fp.relative_to(src)
            target = dst / rel
            target.parent.mkdir(parents=True, exist_ok=True)
            shutil.copy2(fp, target)
            count += 1
    return count


def parse_seed_man(text: str) -> int:
    """Parse Korean seed strings like '2억 1,000만', '66억', '7억 3,500만' into integer 'man' units."""
    s = str(text or "").replace(",", "").strip()
    if not s:
        return 0
    eok_m = re.search(r"(\d+)\s*억", s)
    man_m = re.search(r"(\d+)\s*만", s)
    total = 0
    if eok_m:
        total += int(eok_m.group(1)) * 10000
    if man_m:
        total += int(man_m.group(1))
    return total


def format_seed_man(man: int) -> str:
    v = int(man or 0)
    if v <= 0:
        return "0"
    if v < 10000:
        return f"{v:,}만"
    eok = v // 10000
    rem = v % 10000
    if rem == 0:
        return f"{eok:,}억"
    return f"{eok:,}억 {rem:,}만"


def build_info_skills() -> list[dict]:
    src = json.loads((EXT_DIR / "tables/skills/skills_all.json").read_text("utf-8"))
    out: list[dict] = []
    for ch in src:
        cid = ch["charId"]
        cname = CHAR_NAME_MAP.get(cid, ch.get("charName") or cid)
        skills_clean = []
        for s in ch.get("skills") or []:
            skills_clean.append({
                "name": s.get("name", ""),
                "skillCode": s.get("skillCode", ""),
                "icon": s.get("icon", ""),
                "description": s.get("description", ""),
                "tables": s.get("tables") or [],
            })
        out.append({
            "charId": cid,
            "charName": cname,
            "skillCount": len(skills_clean),
            "skills": skills_clean,
        })
    assert_no_urls(out, "data/info-skills.json")
    (DATA_DIR / "info-skills.json").write_text(
        json.dumps(out, ensure_ascii=False, separators=(",", ":")) + "\n",
        encoding="utf-8",
    )
    return out


def normalize_weekly_seed(raw: dict) -> dict:
    zones_out = []
    for z in raw.get("zones") or []:
        zk = z.get("zoneKey", "")
        zname = z.get("zoneName", zk)
        # Extract zone cap from "주간 한도 66억"
        cap_m = re.search(r"주간 한도\s*([0-9,억만\s]+?)(?:주간 최대|$)", z.get("totalSummary", ""))
        zone_cap_man = parse_seed_man(cap_m.group(1)) if cap_m else (660000 if zk == "general" else 280000)

        groups_out = []
        for g in z.get("groups") or []:
            gname = g.get("name", "")
            gcap_txt = g.get("cap", "")
            cap_val_m = re.search(r"그룹 한도\s*([0-9,억만\s]+)", gcap_txt)
            cap_man = parse_seed_man(cap_val_m.group(1)) if cap_val_m else 0

            items_out = []
            partial_cap_items = []
            for it in g.get("items") or []:
                iname = it.get("name", "")
                raw_txt = str(it.get("text", "")).strip()
                default_sel = raw_txt.endswith("✓")
                clean_txt = raw_txt.rstrip("✓").strip()
                # Strip leading item name when parsing rewardMan
                after_name = clean_txt[len(iname):].strip() if clean_txt.startswith(iname) else clean_txt
                # First "<N>억 [M만]" or "<M>만" is the reward
                rew_m = re.search(r"\d+\s*억(?:\s*[\d,]+\s*만)?|[\d,]+\s*만", after_name)
                reward_man = parse_seed_man(rew_m.group(0)) if rew_m else 0
                # Note for extra text like "판당 2억 − 10판 +"
                note = ""
                if "판당" in after_name:
                    note = "판당 2억 × 10판"

                # Exclude-group helper for (일반) / (어려움) pairs
                exclude_group = ""
                if iname.startswith("아페티리아"):
                    exclude_group = "apeteria"
                elif iname.startswith("추종하는 환희"):
                    exclude_group = "joy"
                elif iname.startswith("응시하는 슬픔"):
                    exclude_group = "sorrow"

                if gname == "어비스 주간" and iname.startswith("어비스 - 심층"):
                    partial_cap_items.append(iname)

                items_out.append({
                    "name": iname,
                    "rewardMan": reward_man,
                    "rewardText": format_seed_man(reward_man),
                    "defaultSelected": default_sel,
                    "excludeGroup": exclude_group,
                    "note": note,
                    "icon": it.get("icon", ""),
                })

            grp_obj = {
                "name": gname,
                "capText": gcap_txt,
                "capMan": cap_man,
                "items": items_out,
            }
            if partial_cap_items:
                grp_obj["partialCapItems"] = partial_cap_items
            groups_out.append(grp_obj)

        zones_out.append({
            "zoneKey": zk,
            "zoneName": zname,
            "capMan": zone_cap_man,
            "groups": groups_out,
        })

    return {
        "page": "weekly_seed_limit",
        "summary": raw.get("summary") or [],
        "zones": zones_out,
        "itemCount": sum(len(g["items"]) for z in zones_out for g in z["groups"]),
    }


def build_info_pages() -> dict:
    out: dict = {}
    for key in INFO_PAGE_KEYS:
        raw = json.loads((EXT_DIR / f"tables/info/{key}.json").read_text("utf-8"))
        if key == "weekly_seed_limit":
            out[key] = normalize_weekly_seed(raw)
        else:
            out[key] = {
                "page": key,
                "tableCount": raw.get("tableCount", len(raw.get("tables") or [])),
                "rowCount": raw.get("rowCount", 0),
                "tables": raw.get("tables") or [],
            }
    assert_no_urls(out, "data/info-pages.json")
    (DATA_DIR / "info-pages.json").write_text(
        json.dumps(out, ensure_ascii=False, separators=(",", ":")) + "\n",
        encoding="utf-8",
    )
    return out


def main() -> int:
    if not EXT_DIR.exists():
        print(f"ERROR: Missing {EXT_DIR}. Run scripts/extract_all_pages.py first.", file=sys.stderr)
        return 1

    for rel in ("skills", "info"):
        d = IMG_DIR / rel
        d.mkdir(parents=True, exist_ok=True)
        gk = d / ".gitkeep"
        if not gk.exists():
            gk.write_text("", encoding="utf-8")

    # Clean stale battle_buff_limit images (e.g. old %-named files) before copying
    bb_dst = IMG_DIR / "info" / "battle_buff_limit"
    if bb_dst.exists():
        for old_fp in bb_dst.iterdir():
            if old_fp.is_file() and not old_fp.name.startswith("."):
                old_fp.unlink()

    n_sk_img = copy_tree_files(EXT_DIR / "images/skills", IMG_DIR / "skills")
    n_in_img = copy_tree_files(EXT_DIR / "images/info", IMG_DIR / "info")

    skills = build_info_skills()
    pages = build_info_pages()
    total_skills = sum(c["skillCount"] for c in skills)

    print(f"Copied images: skills={n_sk_img}, info={n_in_img}")
    print(f"Updated data/info-skills.json: {len(skills)} chars, {total_skills} skills")
    print(f"Updated data/info-pages.json: {len(pages)} pages ({', '.join(pages.keys())})")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
