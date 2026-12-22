#!/usr/bin/env python3
"""Comprehensive zero-dependency TalesDB SingleFile HTML & HAR table/image separator.

Separates all tables (JSON + CSV) and images from all TalesDB snapshots in --input
into cleanly organized subdirectories under --output (default: TW_extracted/):
  - tables/equipment/     (19 pages -> equipment.json/.csv + items_viewer_ready.json)
  - tables/ability/       (4 pages  -> ability.json/.csv)
  - tables/skills/        (19 chars -> <char_id>.json + skills_all.json/.csv)
  - tables/info/          (7 pages  -> exp_buff, rare_buff, soul_link, eta_info,
                                       battle_buff_limit, weekly_seed_limit, crown)
  - tables/calculators/   (10 pages -> equip_materials + populated calc tables)
  - tables/simulators/    (9 pages  -> populated simulator tables)
  - images/{equipment,ability,skills/<char_id>,info/<slug>,calculators/<slug>,simulators/<slug>,har/*}
  - manifest.json & summary.md

Never writes external URLs (http/https/cdn.talesdb.xyz/nexoncdn) into output JSON/CSV.
"""

from __future__ import annotations

import argparse
import csv
import datetime as dt
import json
import re
import sys
from html.parser import HTMLParser
from pathlib import Path

# Reuse hardened helpers from extract_tw.py
SCRIPT_DIR = Path(__file__).resolve().parent
if str(SCRIPT_DIR) not in sys.path:
    sys.path.insert(0, str(SCRIPT_DIR))

import extract_tw as et

ROOT_DIR = SCRIPT_DIR.parent
DEFAULT_INPUT = Path("/Users/bokim/Desktop/TW")
DEFAULT_OUTPUT = ROOT_DIR / "TW_extracted"

SKIP_TBODY_IDS = {
    "equipmentListBody",
    "abilityListBody",
    "etaRankingBody",
    "etaWatchBody",
    "avatarListBody",
    "weaponListBody",
    "costumeListBody",
    "hairListBody",
    "bonusListBody",
}

INFO_PAGE_MAP = {
    "테일즈위버 경험치 버프": ("exp_buff", "expInfoBody"),
    "테일즈위버 레어 버프": ("rare_buff", "rareInfoBody"),
    "테일즈위버 소울 링크": ("soul_link", "soulBody"),
    "테일즈위버 에타 정보": ("eta_info", "etaInfoBody"),
    "테일즈위버 전투 버프 한도": ("battle_buff_limit", "battleBuffBody"),
    "테일즈위버 주간 시드 한도": ("weekly_seed_limit", "seedBody"),
    "테일즈위버 크라운": ("crown", "crownBody"),
}

CALC_PANEL_MAP = {
    "테일즈위버 경험치 버프 계산기": ("exp_calc", "exp"),
    "테일즈위버 레어 버프 계산기": ("rare_calc", "rare"),
    "테일즈위버 계수 · 대미지 계산기": ("damage_calc", "damage"),
    "테일즈위버 명중 계산기": ("hit_calc", "hit"),
    "테일즈위버 무기 강화 대미지 계산기": ("weapon_calc", "weapon"),
    "테일즈위버 사냥터 1킬 계산기": ("onekill_calc", "onekill"),
    "테일즈위버 상속서 계산기": ("inherit_calc", "inherit"),
    "테일즈위버 에타 계산기": ("eta_calc", "eta"),
    "테일즈위버 인크립트 최적화 계산기": ("encrypt_calc", "encrypt"),
    "테일즈위버 장비 재료 계산기": ("equip_materials", "equipment"),
}

SIM_PAGE_MAP = {
    "테일즈위버 시뮬레이터 누적 확률": ("sim_cumulative_rates", ["cumulative", "rates", "simrate", "total"]),
    "테일즈위버 시에나 기운 시뮬레이터": ("siena_aura", ["aura", "siena-aura", "siena_aura"]),
    "테일즈위버 시에나 증폭 시뮬레이터": ("siena_amp", ["amp", "siena-amp", "siena_amp", "siena"]),
    "테일즈위버 신조 렐릭 시뮬레이터": ("relic", ["relic"]),
    "테일즈위버 에이라의 망치 시뮬레이터": ("eira_hammer", ["hammer", "eira"]),
    "테일즈위버 인크립트 시뮬레이터": ("encrypt_sim", ["encrypt"]),
    "테일즈위버 장비 강화 시뮬레이터": ("enhance_sim", ["enhance"]),
    "테일즈위버 재분배 시뮬레이터": ("restat", ["redistribution", "restat", "stats"]),
    "테일즈위버 코어 강화 시뮬레이터": ("core_enhance", ["core"]),
}

EXT_URL_RE = re.compile(r"https?://\S+", re.I)


def strip_urls(text: str) -> str:
    if not text:
        return ""
    cleaned = EXT_URL_RE.sub("", text)
    return re.sub(r"\s+", " ", cleaned).strip()


def save_json(path: Path, data) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(data, ensure_ascii=False, indent=2), encoding="utf-8")


def save_csv(path: Path, rows: list[dict], fieldnames: list[str] | None = None) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    if not rows:
        return
    if not fieldnames:
        fieldnames = []
        for r in rows:
            for k in r.keys():
                if k not in fieldnames:
                    fieldnames.append(k)
    with path.open("w", encoding="utf-8-sig", newline="") as f:
        w = csv.DictWriter(f, fieldnames=fieldnames, extrasaction="ignore")
        w.writeheader()
        w.writerows(rows)


def is_hidden_node(node: dict) -> bool:
    attrs = node.get("attrs", {})
    if "hidden" in attrs:
        return True
    style = str(attrs.get("style", "") or "").replace(" ", "").lower()
    if "display:none" in style:
        return True
    return False


class SubtreeParser(HTMLParser):
    """DOM tree builder extracting elements matching a predicate, handling HTML5 implicit closures."""

    def __init__(self, predicate) -> None:
        super().__init__(convert_charrefs=True)
        self.predicate = predicate
        self.matches: list[dict] = []
        self._stack: list[dict] = []
        self._capture_depth = 0  # stack index length when capturing started (0 = inactive)

    def _new_el(self, tag: str, attrs: dict) -> dict:
        return {"tag": tag, "attrs": attrs, "children": []}

    def _pop_for_implicit_close(self, tag: str) -> None:
        if not self._stack:
            return
        if tag in ("thead", "tbody", "tfoot"):
            for i in range(len(self._stack) - 1, self._capture_depth - 2, -1):
                if i < 0:
                    break
                if self._stack[i]["tag"] == "table":
                    self._stack = self._stack[: i + 1]
                    return
        elif tag == "tr":
            for i in range(len(self._stack) - 1, self._capture_depth - 2, -1):
                if i < 0:
                    break
                if self._stack[i]["tag"] in ("tbody", "thead", "tfoot", "table"):
                    self._stack = self._stack[: i + 1]
                    return
        elif tag in ("td", "th"):
            for i in range(len(self._stack) - 1, self._capture_depth - 2, -1):
                if i < 0:
                    break
                if self._stack[i]["tag"] == "tr":
                    self._stack = self._stack[: i + 1]
                    return
        elif tag == "li":
            if self._stack[-1]["tag"] == "li":
                self._stack.pop()
        elif tag == "p":
            if self._stack[-1]["tag"] == "p":
                self._stack.pop()

    def handle_starttag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        attr_map = {k: (v if v is not None else "") for k, v in attrs}
        if self._capture_depth > 0:
            self._pop_for_implicit_close(tag)
        el = self._new_el(tag, attr_map)

        if self._capture_depth == 0:
            if self.predicate(el):
                if tag in et.VOID_TAGS:
                    self.matches.append(el)
                else:
                    self._stack.append(el)
                    self._capture_depth = len(self._stack)
            return

        if self._stack:
            self._stack[-1]["children"].append(el)
        if tag not in et.VOID_TAGS:
            self._stack.append(el)

    def handle_endtag(self, tag: str) -> None:
        if self._capture_depth == 0 or tag in et.VOID_TAGS:
            return
        for i in range(len(self._stack) - 1, -1, -1):
            if self._stack[i]["tag"] == tag:
                matched_node = self._stack[i]
                self._stack = self._stack[:i]
                if len(self._stack) < self._capture_depth:
                    self.matches.append(matched_node)
                    self._capture_depth = 0
                return

    def handle_data(self, data: str) -> None:
        if self._capture_depth > 0 and self._stack:
            self._stack[-1]["children"].append(data)

    def close(self) -> None:
        super().close()
        if self._capture_depth > 0 and self._stack:
            self.matches.append(self._stack[self._capture_depth - 1])
            self._capture_depth = 0
            self._stack = []


def find_elements_by_id(html: str, target_id: str) -> list[dict]:
    p = SubtreeParser(lambda el: el["attrs"].get("id") == target_id)
    p.feed(html)
    p.close()
    return p.matches


def find_elements_by_attr(html: str, attr_name: str, attr_value: str) -> list[dict]:
    p = SubtreeParser(lambda el: el["attrs"].get(attr_name) == attr_value)
    p.feed(html)
    p.close()
    return p.matches


def find_elements_by_predicate(html: str, predicate) -> list[dict]:
    p = SubtreeParser(predicate)
    p.feed(html)
    p.close()
    return p.matches


def direct_children(node: dict, tag: str | None = None) -> list[dict]:
    out = []
    for ch in node.get("children", []):
        if isinstance(ch, dict) and (tag is None or ch.get("tag") == tag):
            out.append(ch)
    return out


def extract_node_imgs(node: dict, sf_imgs: dict, img_root: Path, img_category: str, name_hint: str) -> list[str]:
    saved = []
    for img_el in et.find_all(node, "img"):
        uri = et.resolve_img_from_node(img_el, sf_imgs)
        if uri:
            rel = et.save_data_uri(uri, img_root, img_category, name_hint)
            if rel and rel not in saved:
                saved.append(rel)
    return saved


def table_tbody_id(tbl: dict) -> str:
    tb = et.find_first(tbl, "tbody")
    return tb.get("attrs", {}).get("id", "") if tb else ""


def parse_table_node(tbl: dict, sf_imgs: dict, img_root: Path, img_category: str, heading: str = "", idx: int = 1) -> dict | None:
    tb_id = table_tbody_id(tbl)
    if tb_id in SKIP_TBODY_IDS:
        return None

    tbl_id = tbl.get("attrs", {}).get("id", "")
    headers = []
    thead = et.find_first(tbl, "thead")
    if thead:
        for tr in et.find_all(thead, "tr"):
            ths = [strip_urls(et.node_text(c)) for c in direct_children(tr) if c["tag"] in ("th", "td")]
            if any(ths):
                headers = ths
                break

    rows = []
    imgs_seen = set()
    # Collect body rows (or all tr if no tbody)
    tbodies = [c for c in direct_children(tbl, "tbody")]
    tr_sources = []
    if tbodies:
        for tb in tbodies:
            tr_sources.extend(direct_children(tb, "tr"))
    else:
        for tr in et.find_all(tbl, "tr"):
            if thead and tr in et.find_all(thead, "tr"):
                continue
            tr_sources.append(tr)

    # Also support direct nested tr inside tbody when HTML parser omitted close
    if not tr_sources:
        tr_sources = [tr for tr in et.find_all(tbl, "tr") if not (thead and tr in et.find_all(thead, "tr"))]

    for r_idx, tr in enumerate(tr_sources, 1):
        cells_raw = [c for c in direct_children(tr) if c["tag"] in ("td", "th")]
        if not cells_raw:
            continue
        texts = []
        cell_imgs = []
        for c_idx, cell in enumerate(cells_raw):
            txt = strip_urls(et.node_text(cell))
            texts.append(txt)
            hint = txt[:40] if txt else f"{heading or tbl_id or 'tbl'}_{idx}_r{r_idx}_c{c_idx+1}"
            # Avoid saving SVG placeholder or bogus label names
            saved = extract_node_imgs(cell, sf_imgs, img_root, img_category, hint)
            for s in saved:
                imgs_seen.add(s)
            if saved:
                cell_imgs.extend(saved)
        if not any(texts) and not cell_imgs:
            continue
        row_obj = {"cells": texts}
        if cell_imgs:
            row_obj["icons"] = cell_imgs
        rows.append(row_obj)

    if not rows:
        return None

    return {
        "index": idx,
        "id": tbl_id,
        "tbodyId": tb_id,
        "heading": strip_urls(heading),
        "headers": headers,
        "rowCount": len(rows),
        "iconCount": len(imgs_seen),
        "rows": rows,
        "_icons": sorted(imgs_seen),
    }


def extract_tables_with_headings(root_node: dict, sf_imgs: dict, img_root: Path, img_category: str) -> tuple[list[dict], set[str]]:
    """Walk DOM tree collecting nearest preceding heading (h2/h3/h4) for each populated <table>."""
    tables = []
    all_icons: set[str] = set()
    last_heading = [""]

    def walk(node: dict) -> None:
        if not isinstance(node, dict) or is_hidden_node(node):
            return
        tag = node.get("tag", "")
        if tag in ("h2", "h3", "h4"):
            htxt = strip_urls(et.node_text(node))
            if htxt:
                last_heading[0] = htxt
            return
        if tag == "table":
            parsed = parse_table_node(
                node,
                sf_imgs,
                img_root,
                img_category,
                heading=last_heading[0],
                idx=len(tables) + 1,
            )
            if parsed:
                all_icons.update(parsed.pop("_icons", []))
                tables.append(parsed)
            return
        for ch in node.get("children", []):
            if isinstance(ch, dict):
                walk(ch)

    walk(root_node)
    return tables, all_icons


def export_tables_csv(tables: list[dict], out_dir: Path, slug: str) -> list[str]:
    written = []
    if not tables:
        return written
    if len(tables) == 1:
        t = tables[0]
        headers = t.get("headers") or []
        max_cols = max([len(headers)] + [len(r.get("cells", [])) for r in t["rows"]])
        cols = headers[:] + [f"col_{i+1}" for i in range(len(headers), max_cols)]
        flat = []
        for r in t["rows"]:
            row_d = {}
            for i, col in enumerate(cols):
                row_d[col or f"col_{i+1}"] = r["cells"][i] if i < len(r["cells"]) else ""
            if r.get("icons"):
                row_d["_icons"] = "|".join(r["icons"])
            flat.append(row_d)
        fieldnames = [c or f"col_{i+1}" for i, c in enumerate(cols)]
        if any("_icons" in x for x in flat):
            fieldnames.append("_icons")
        fp = out_dir / f"{slug}.csv"
        save_csv(fp, flat, fieldnames)
        written.append(fp.name)
    else:
        for t in tables:
            headers = t.get("headers") or []
            max_cols = max([len(headers)] + [len(r.get("cells", [])) for r in t["rows"]])
            cols = [h or f"col_{i+1}" for i, h in enumerate(headers)] + [f"col_{i+1}" for i in range(len(headers), max_cols)]
            flat = []
            for r in t["rows"]:
                row_d = {"_heading": t.get("heading", "")}
                for i, col in enumerate(cols):
                    row_d[col] = r["cells"][i] if i < len(r["cells"]) else ""
                if r.get("icons"):
                    row_d["_icons"] = "|".join(r["icons"])
                flat.append(row_d)
            fieldnames = ["_heading"] + cols + (["_icons"] if any("_icons" in x for x in flat) else [])
            fp = out_dir / f"{slug}_table_{t['index']}.csv"
            save_csv(fp, flat, fieldnames)
            written.append(fp.name)
    return written


def extract_skill_files(html_files: list[Path], tables_dir: Path, img_root: Path) -> tuple[list[dict], dict]:
    skills_dir = tables_dir / "skills"
    skills_dir.mkdir(parents=True, exist_ok=True)
    all_chars = []
    flat_csv_rows = []
    file_entries = []
    total_tables = 0
    total_rows = 0
    total_images: set[str] = set()

    for fp in html_files:
        html = fp.read_text(encoding="utf-8", errors="ignore")
        sf_imgs = et.parse_sf_images(html)

        # Find active character id & display name from #skillChars
        char_id = ""
        char_name = ""
        skill_chars_els = find_elements_by_id(html, "skillChars")
        if skill_chars_els:
            for btn in et.find_all(skill_chars_els[0], "button"):
                cls_set = set(btn.get("attrs", {}).get("class", "").split())
                if "is-active" in cls_set or btn.get("attrs", {}).get("aria-pressed") == "true":
                    char_id = btn.get("attrs", {}).get("data-skill-char", "").strip()
                    char_name = strip_urls(et.node_text(btn))
                    break

        if not char_id:
            m = re.search(
                r"<button[^>]*data-skill-char=[\"\x27]?([^\"\x27\s>]+)[^>]*is-active|<button[^>]*is-active[^>]*data-skill-char=[\"\x27]?([^\"\x27\s>]+)",
                html,
            )
            if m:
                char_id = (m.group(1) or m.group(2)).strip()

        if not char_id:
            char_id = et.sanitize_name(fp.stem)
        if not char_name:
            char_name = char_id

        img_cat = f"skills/{et.sanitize_name(char_id)}"
        char_icons: set[str] = set()
        skills_list = []
        char_tables = 0

        skill_list_els = find_elements_by_id(html, "skillList")
        if skill_list_els:
            cards = et.find_all(skill_list_els[0], cls="skill-card")
            for c_idx, card in enumerate(cards, 1):
                name_el = et.find_first(card, cls="skill-name")
                skill_name = strip_urls(et.node_text(name_el)) if name_el else ""
                if not skill_name:
                    skill_name = f"skill_{c_idx}"

                # Extract ONLY numeric skill code (no external nexoncdn URL!)
                skill_code = ""
                id_el = et.find_first(card, cls="skill-id")
                if id_el:
                    href = id_el.get("attrs", {}).get("href", "")
                    txt = id_el.get("attrs", {}).get("title", "") or et.node_text(id_el)
                    code_m = re.search(r"(\d{4,})", href) or re.search(r"(\d{4,})", txt)
                    if code_m:
                        skill_code = code_m.group(1)

                # Icon
                icon_rel = ""
                icon_el = et.find_first(card, "img", "skill-icon") or et.find_first(card, "img")
                if icon_el:
                    uri = et.resolve_img_from_node(icon_el, sf_imgs)
                    if uri:
                        icon_rel = et.save_data_uri(uri, img_root, img_cat, skill_name)
                        if icon_rel:
                            char_icons.add(icon_rel)

                # Badges / meta tags (exclude skill-name & skill-id & tables)
                meta_tags = []
                for span in et.find_all(card, cls="skill-tag") + et.find_all(card, cls="skill-badge"):
                    t = strip_urls(et.node_text(span))
                    if t and t not in meta_tags:
                        meta_tags.append(t)

                # Tables inside card
                card_tables, t_icons = extract_tables_with_headings(card, sf_imgs, img_root, img_cat)
                char_icons.update(t_icons)
                char_tables += len(card_tables)

                # Summary description (non-table paragraphs/notes)
                desc_parts = []
                for cls_name in ("skill-desc", "skill-note", "skill-memo", "skill-meta"):
                    for el in et.find_all(card, cls=cls_name):
                        txt = strip_urls(et.node_text(el))
                        if txt and txt not in desc_parts:
                            desc_parts.append(txt)

                skill_obj = {
                    "name": skill_name,
                    "skillCode": skill_code,
                    "icon": icon_rel,
                    "tags": meta_tags,
                    "description": " | ".join(desc_parts),
                    "tables": card_tables,
                }
                skills_list.append(skill_obj)

                row_count_in_skill = sum(t["rowCount"] for t in card_tables)
                first_tbl = card_tables[0] if card_tables else None
                first_cells = " / ".join(first_tbl["rows"][0]["cells"]) if (first_tbl and first_tbl["rows"]) else ""
                flat_csv_rows.append({
                    "charId": char_id,
                    "charName": char_name,
                    "kind": "skill",
                    "name": skill_name,
                    "skillCode": skill_code,
                    "icon": icon_rel,
                    "tags": "|".join(meta_tags),
                    "tableCount": len(card_tables),
                    "rowCount": row_count_in_skill,
                    "sampleRow": first_cells[:200],
                })

        # Mastery section (search for mastery cards/tables inside active skill view)
        mastery_items = []
        mastery_els = find_elements_by_predicate(
            html,
            lambda el: el["tag"] in ("section", "div") and (
                "mastery" in el["attrs"].get("class", "").lower().split()
                or "mastery-grid" in el["attrs"].get("class", "").lower()
                or "skill-mastery" in el["attrs"].get("class", "").lower()
                or el["attrs"].get("id", "").lower() in ("skillmastery", "masterylist", "masterysection")
            ),
        )
        seen_mastery = set()
        for m_el in mastery_els:
            if is_hidden_node(m_el):
                continue
            # Check individual mastery cards/items or imgs inside mastery container
            for item_el in (
                et.find_all(m_el, cls="mastery-card")
                + et.find_all(m_el, cls="mastery-item")
                + et.find_all(m_el, cls="skill-mastery-item")
            ):
                m_txt = strip_urls(et.node_text(item_el))
                if not m_txt or m_txt in seen_mastery:
                    continue
                seen_mastery.add(m_txt)
                m_icon = ""
                m_img = et.find_first(item_el, "img")
                if m_img:
                    uri = et.resolve_img_from_node(m_img, sf_imgs)
                    if uri:
                        m_icon = et.save_data_uri(uri, img_root, img_cat, f"mastery_{m_txt[:35]}")
                        if m_icon:
                            char_icons.add(m_icon)
                mastery_items.append({"text": m_txt, "icon": m_icon})
            # Also save any remaining unique icons inside mastery section
            for m_img in et.find_all(m_el, "img"):
                uri = et.resolve_img_from_node(m_img, sf_imgs)
                if uri:
                    alt = strip_urls(m_img.get("attrs", {}).get("alt", "")) or f"mastery_{len(mastery_items)+1}"
                    rel = et.save_data_uri(uri, img_root, img_cat, f"mastery_{alt[:35]}")
                    if rel:
                        char_icons.add(rel)
            m_tables, mt_icons = extract_tables_with_headings(m_el, sf_imgs, img_root, img_cat)
            char_icons.update(mt_icons)
            if m_tables:
                char_tables += len(m_tables)
                for mt in m_tables:
                    mastery_items.append({"table": mt})

        char_obj = {
            "charId": char_id,
            "charName": char_name,
            "sourceFile": fp.name,
            "skillCount": len(skills_list),
            "masteryCount": len(mastery_items),
            "iconCount": len(char_icons),
            "skills": skills_list,
            "mastery": mastery_items,
        }
        save_json(skills_dir / f"{et.sanitize_name(char_id)}.json", char_obj)
        all_chars.append(char_obj)

        c_rows = sum(sum(t["rowCount"] for t in s["tables"]) for s in skills_list)
        total_tables += char_tables
        total_rows += c_rows
        total_images.update(char_icons)
        file_entries.append({
            "filename": fp.name,
            "category": "skills",
            "slug": char_id,
            "tablesCount": char_tables,
            "rowsCount": c_rows,
            "skillCount": len(skills_list),
            "imagesCount": len(char_icons),
        })

    all_chars.sort(key=lambda c: int(re.match(r"(\d+)", c["charId"]).group(1)) if re.match(r"(\d+)", c["charId"]) else 999)
    save_json(skills_dir / "skills_all.json", all_chars)
    save_csv(skills_dir / "skills_all.csv", flat_csv_rows)

    summary = {
        "pages": len(html_files),
        "characters": len(all_chars),
        "skills": sum(c["skillCount"] for c in all_chars),
        "tables": total_tables,
        "rows": total_rows,
        "uniqueImages": len(total_images),
        "outputDir": "tables/skills",
        "imageDir": "images/skills",
    }
    return file_entries, summary


def extract_weekly_seed_limit(node: dict, sf_imgs: dict, img_root: Path, img_cat: str) -> tuple[dict, list[dict], set[str]]:
    zones = []
    flat_rows = []
    all_icons: set[str] = set()

    # Summary icons
    summary_el = et.find_first(node, cls="seed-summary")
    summary_items = []
    if summary_el:
        for si in et.find_all(summary_el, cls="seed-summary-item"):
            lbl = strip_urls(et.node_text(et.find_first(si, "span"))) if et.find_first(si, "span") else ""
            val = strip_urls(et.node_text(et.find_first(si, "strong"))) if et.find_first(si, "strong") else ""
            cap = strip_urls(et.node_text(et.find_first(si, "small"))) if et.find_first(si, "small") else ""
            ic = extract_node_imgs(si, sf_imgs, img_root, img_cat, f"summary_{lbl or 'seed'}")
            all_icons.update(ic)
            summary_items.append({"label": lbl, "value": val, "cap": cap, "icons": ic})

    for z_el in et.find_all(node, cls="seed-zone"):
        zone_key = z_el.get("attrs", {}).get("data-seed-zone", "")
        h3 = et.find_first(z_el, "h3")
        zone_name = strip_urls(et.node_text(h3)) if h3 else zone_key
        z_cap_el = et.find_first(z_el, cls="seed-total")
        z_cap = strip_urls(et.node_text(z_cap_el)) if z_cap_el else ""
        z_icons = extract_node_imgs(z_cap_el, sf_imgs, img_root, img_cat, f"zone_{zone_key}") if z_cap_el else []
        all_icons.update(z_icons)

        groups = []
        for g_el in et.find_all(z_el, cls="seed-group"):
            gh4 = et.find_first(g_el, "h4")
            g_name = strip_urls(et.node_text(gh4)) if gh4 else ""
            g_cap_el = et.find_first(g_el, cls="seed-group-cap")
            g_cap = strip_urls(et.node_text(g_cap_el)) if g_cap_el else ""
            g_sum_el = et.find_first(g_el, cls="seed-group-sum")
            g_sum = strip_urls(et.node_text(g_sum_el)) if g_sum_el else ""

            items = []
            for card in et.find_all(g_el, cls="seed-card"):
                item_name = strip_urls(card.get("attrs", {}).get("data-seed-item", "")) or strip_urls(et.node_text(card))
                card_text = strip_urls(et.node_text(card))
                art_el = et.find_first(card, "img", "seed-card-art") or et.find_first(card, "img")
                icon_rel = ""
                if art_el:
                    uri = et.resolve_img_from_node(art_el, sf_imgs)
                    if uri:
                        icon_rel = et.save_data_uri(uri, img_root, img_cat, item_name)
                        if icon_rel:
                            all_icons.add(icon_rel)
                items.append({"name": item_name, "text": card_text, "icon": icon_rel})
                flat_rows.append({
                    "zone": zone_name,
                    "zoneKey": zone_key,
                    "group": g_name,
                    "groupCap": g_cap,
                    "itemName": item_name,
                    "detail": card_text,
                    "icon": icon_rel,
                })

            groups.append({"name": g_name, "cap": g_cap, "sum": g_sum, "items": items})
        zones.append({"zoneKey": zone_key, "zoneName": zone_name, "totalSummary": z_cap, "groups": groups})

    # Catch any extra tables inside #seedBody too
    extra_tables, t_icons = extract_tables_with_headings(node, sf_imgs, img_root, img_cat)
    all_icons.update(t_icons)

    payload = {
        "page": "weekly_seed_limit",
        "summary": summary_items,
        "zones": zones,
        "itemCount": len(flat_rows),
        "tables": extra_tables,
        "iconCount": len(all_icons),
    }
    return payload, flat_rows, all_icons


def extract_battle_buff_limit(root_node: dict, sf_imgs: dict, img_root: Path, img_cat: str) -> tuple[dict, list[dict], set[str]]:
    """Structured extractor preserving rowspan groups and per-chip buff icons for battle_buff_limit."""
    tables_out = []
    flat_rows = []
    all_icons: set[str] = set()

    cur_heading = [""]
    cur_desc = [""]

    def walk(node: dict) -> None:
        if not isinstance(node, dict) or is_hidden_node(node):
            return
        tag = node.get("tag", "")
        cls_set = set(node.get("attrs", {}).get("class", "").split())
        if tag in ("h2", "h3", "h4"):
            ht = strip_urls(et.node_text(node))
            if ht:
                cur_heading[0] = ht
                cur_desc[0] = ""
            return
        if tag == "p" and "guide-p" in cls_set and not cur_desc[0]:
            cur_desc[0] = strip_urls(et.node_text(node))
            return
        if tag == "table":
            headers = []
            thead = et.find_first(node, "thead")
            if thead:
                for tr in et.find_all(thead, "tr"):
                    ths = [strip_urls(et.node_text(c)) for c in direct_children(tr) if c["tag"] in ("th", "td")]
                    if any(ths):
                        headers = ths
                        break

            tbodies = direct_children(node, "tbody")
            tr_list = []
            if tbodies:
                for tb in tbodies:
                    tr_list.extend(direct_children(tb, "tr"))
            else:
                tr_list = et.find_all(node, "tr")

            active_group = ""
            active_group_limit = ""
            active_group_remaining = 0
            rows_out = []

            for tr in tr_list:
                cells = [c for c in direct_children(tr) if c["tag"] in ("th", "td")]
                if not cells:
                    continue

                group_start = False
                group_rowspan = 1
                cat_cell = None
                list_cell = None
                cat_limit = ""
                group_limit = active_group_limit

                # Identify cells by semantic class first, falling back to positional mapping
                grp_th = et.find_first(tr, cls="buff-group")
                cat_td = et.find_first(tr, cls="buff-cat")
                lst_td = et.find_first(tr, cls="buff-list")

                if grp_th is not None:
                    active_group = strip_urls(et.node_text(grp_th))
                    try:
                        group_rowspan = max(1, int(grp_th.get("attrs", {}).get("rowspan", "1") or "1"))
                    except ValueError:
                        group_rowspan = 1
                    group_start = True
                    active_group_remaining = group_rowspan
                    # In a groupStart row, limit cells are at the end
                    non_meta = [c for c in cells if c is not grp_th and c is not cat_td and c is not lst_td]
                    if len(non_meta) >= 2:
                        cat_limit = strip_urls(et.node_text(non_meta[0]))
                        active_group_limit = strip_urls(et.node_text(non_meta[-1]))
                        group_limit = active_group_limit
                    elif len(non_meta) == 1:
                        cat_limit = strip_urls(et.node_text(non_meta[0]))
                else:
                    non_meta = [c for c in cells if c is not cat_td and c is not lst_td]
                    if non_meta:
                        cat_limit = strip_urls(et.node_text(non_meta[0]))
                    group_limit = active_group_limit

                cat_cell = cat_td if cat_td is not None else (cells[1] if grp_th is not None and len(cells) > 1 else cells[0])
                list_cell = lst_td if lst_td is not None else (cells[2] if grp_th is not None and len(cells) > 2 else (cells[1] if len(cells) > 1 else None))

                category = strip_urls(et.node_text(cat_cell)) if cat_cell is not None else ""
                chips = []
                if list_cell is not None:
                    chip_els = et.find_all(list_cell, cls="buff-chip")
                    for ch in chip_els:
                        val_el = et.find_first(ch, cls="buff-chip-value")
                        val_txt = strip_urls(et.node_text(val_el)) if val_el else ""
                        ch_name = strip_urls(et.node_text(ch, exclude_classes={"buff-chip-value"}))
                        if not ch_name:
                            ch_name = strip_urls(et.node_text(ch))
                        icon_rel = ""
                        img_el = et.find_first(ch, "img")
                        if img_el:
                            uri = et.resolve_img_from_node(img_el, sf_imgs)
                            if uri:
                                icon_rel = et.save_data_uri(uri, img_root, img_cat, ch_name or "buff_icon")
                                if icon_rel:
                                    all_icons.add(icon_rel)
                        if ch_name or val_txt:
                            chips.append({"name": ch_name, "value": val_txt, "icon": icon_rel})
                    if not chip_els:
                        plain_txt = strip_urls(et.node_text(list_cell))
                        if plain_txt:
                            chips.append({"name": plain_txt, "value": "", "icon": ""})

                row_obj = {
                    "group": active_group,
                    "groupStart": group_start,
                    "groupRowspan": group_rowspan if group_start else 0,
                    "category": category,
                    "chips": chips,
                    "catLimit": cat_limit,
                    "groupLimit": group_limit,
                }
                rows_out.append(row_obj)
                flat_rows.append({
                    "heading": cur_heading[0],
                    "group": active_group,
                    "category": category,
                    "buffs": " | ".join(f"{c['name']} {c['value']}".strip() for c in chips),
                    "catLimit": cat_limit,
                    "groupLimit": group_limit,
                    "iconCount": sum(1 for c in chips if c["icon"]),
                })
                if active_group_remaining > 0:
                    active_group_remaining -= 1

            if rows_out:
                tables_out.append({
                    "index": len(tables_out) + 1,
                    "heading": cur_heading[0],
                    "description": cur_desc[0],
                    "headers": headers or ["그룹", "카테고리", "주요 버프", "카테고리 한도", "그룹 한도"],
                    "rowCount": len(rows_out),
                    "rows": rows_out,
                })
            return

        for ch in node.get("children", []):
            if isinstance(ch, dict):
                walk(ch)

    walk(root_node)
    payload = {
        "page": "battle_buff_limit",
        "tableCount": len(tables_out),
        "rowCount": sum(t["rowCount"] for t in tables_out),
        "iconCount": len(all_icons),
        "tables": tables_out,
    }
    return payload, flat_rows, all_icons


def extract_info_files(info_files: list[tuple[Path, str, str]], tables_dir: Path, img_root: Path) -> tuple[list[dict], dict]:
    out_dir = tables_dir / "info"
    out_dir.mkdir(parents=True, exist_ok=True)
    file_entries = []
    total_tables = 0
    total_rows = 0
    total_images: set[str] = set()

    for fp, slug, container_id in info_files:
        html = fp.read_text(encoding="utf-8", errors="ignore")
        sf_imgs = et.parse_sf_images(html)
        img_cat = f"info/{slug}"
        containers = find_elements_by_id(html, container_id)
        if not containers:
            file_entries.append({
                "filename": fp.name, "category": "info", "slug": slug,
                "tablesCount": 0, "rowsCount": 0, "imagesCount": 0, "note": f"container #{container_id} not found",
            })
            continue

        root = containers[0]
        if slug == "weekly_seed_limit":
            payload, flat_rows, icons = extract_weekly_seed_limit(root, sf_imgs, img_root, img_cat)
            payload["sourceFile"] = fp.name
            save_json(out_dir / f"{slug}.json", payload)
            save_csv(out_dir / f"{slug}.csv", flat_rows)
            t_cnt = len(payload["tables"])
            r_cnt = len(flat_rows) + sum(t["rowCount"] for t in payload["tables"])
        elif slug == "battle_buff_limit":
            payload, flat_rows, icons = extract_battle_buff_limit(root, sf_imgs, img_root, img_cat)
            payload["sourceFile"] = fp.name
            save_json(out_dir / f"{slug}.json", payload)
            save_csv(out_dir / f"{slug}.csv", flat_rows)
            t_cnt = payload["tableCount"]
            r_cnt = payload["rowCount"]
        else:
            tables, icons = extract_tables_with_headings(root, sf_imgs, img_root, img_cat)
            # Only add non-table images if the page had no tables or had extra unique data URIs not yet saved
            if not tables:
                extra_imgs = extract_node_imgs(root, sf_imgs, img_root, img_cat, slug)
                icons.update(extra_imgs)
            csv_files = export_tables_csv(tables, out_dir, slug)
            t_cnt = len(tables)
            r_cnt = sum(t["rowCount"] for t in tables)
            payload = {
                "page": slug,
                "containerId": container_id,
                "sourceFile": fp.name,
                "tableCount": t_cnt,
                "rowCount": r_cnt,
                "iconCount": len(icons),
                "csvFiles": csv_files,
                "tables": tables,
            }
            save_json(out_dir / f"{slug}.json", payload)

        total_tables += t_cnt
        total_rows += r_cnt
        total_images.update(icons)
        file_entries.append({
            "filename": fp.name,
            "category": "info",
            "slug": slug,
            "tablesCount": t_cnt,
            "rowsCount": r_cnt,
            "imagesCount": len(icons),
        })

    summary = {
        "pages": len(info_files),
        "tables": total_tables,
        "rows": total_rows,
        "uniqueImages": len(total_images),
        "outputDir": "tables/info",
        "imageDir": "images/info",
    }
    return file_entries, summary


def extract_equip_materials(root_node: dict, sf_imgs: dict, img_root: Path, img_cat: str) -> tuple[dict, list[dict], set[str]]:
    steps = []
    flat_rows = []
    all_icons: set[str] = set()

    step_els = et.find_all(root_node, cls="eqc-step")
    if not step_els:
        # Fallback: walk root for h4 + .eqc-mat pairs
        cur_step = {"title": "전체", "materials": []}
        def walk_mats(n: dict) -> None:
            nonlocal cur_step
            if not isinstance(n, dict) or is_hidden_node(n):
                return
            if n.get("tag") == "h4":
                if cur_step["materials"]:
                    steps.append(cur_step)
                cur_step = {"title": strip_urls(et.node_text(n)), "materials": []}
                return
            cls_set = set(n.get("attrs", {}).get("class", "").split())
            if "eqc-mat" in cls_set:
                name_wrap = et.find_first(n, cls="eqc-mat-name") or n
                b_el = et.find_first(name_wrap, "b")
                qty_txt = strip_urls(et.node_text(b_el)) if b_el else ""
                mat_name = strip_urls(et.node_text(name_wrap, exclude_classes={"eqc-qty"}))
                if qty_txt and mat_name.endswith(qty_txt):
                    mat_name = mat_name[: -len(qty_txt)].strip()
                icon_el = et.find_first(n, "img", "eqc-icon") or et.find_first(n, "img")
                icon_rel = ""
                if icon_el:
                    uri = et.resolve_img_from_node(icon_el, sf_imgs)
                    if uri:
                        icon_rel = et.save_data_uri(uri, img_root, img_cat, mat_name or "mat")
                        if icon_rel:
                            all_icons.add(icon_rel)
                mat_obj = {"name": mat_name, "qty": qty_txt, "icon": icon_rel}
                cur_step["materials"].append(mat_obj)
                flat_rows.append({"step": cur_step["title"], "material": mat_name, "qty": qty_txt, "icon": icon_rel})
                return
            for ch in n.get("children", []):
                if isinstance(ch, dict):
                    walk_mats(ch)
        walk_mats(root_node)
        if cur_step["materials"]:
            steps.append(cur_step)
    else:
        for s_el in step_els:
            h4 = et.find_first(s_el, "h4") or et.find_first(s_el, "h3")
            s_title = strip_urls(et.node_text(h4)) if h4 else "단계"
            mats = []
            for m_el in et.find_all(s_el, cls="eqc-mat"):
                name_wrap = et.find_first(m_el, cls="eqc-mat-name") or m_el
                b_el = et.find_first(name_wrap, "b")
                qty_txt = strip_urls(et.node_text(b_el)) if b_el else ""
                mat_name = strip_urls(et.node_text(name_wrap))
                if qty_txt and mat_name.endswith(qty_txt):
                    mat_name = mat_name[: -len(qty_txt)].strip()
                icon_el = et.find_first(m_el, "img", "eqc-icon") or et.find_first(m_el, "img")
                icon_rel = ""
                if icon_el:
                    uri = et.resolve_img_from_node(icon_el, sf_imgs)
                    if uri:
                        icon_rel = et.save_data_uri(uri, img_root, img_cat, mat_name or "mat")
                        if icon_rel:
                            all_icons.add(icon_rel)
                mats.append({"name": mat_name, "qty": qty_txt, "icon": icon_rel})
                flat_rows.append({"step": s_title, "material": mat_name, "qty": qty_txt, "icon": icon_rel})
            steps.append({"title": s_title, "materials": mats})

    payload = {
        "page": "equip_materials",
        "stepCount": len(steps),
        "materialRows": len(flat_rows),
        "iconCount": len(all_icons),
        "steps": steps,
    }
    return payload, flat_rows, all_icons


def extract_calculator_files(calc_files: list[tuple[Path, str, str]], tables_dir: Path, img_root: Path) -> tuple[list[dict], dict]:
    out_dir = tables_dir / "calculators"
    out_dir.mkdir(parents=True, exist_ok=True)
    file_entries = []
    total_tables = 0
    total_rows = 0
    total_images: set[str] = set()

    for fp, slug, panel_key in calc_files:
        html = fp.read_text(encoding="utf-8", errors="ignore")
        sf_imgs = et.parse_sf_images(html)
        img_cat = f"calculators/{slug}"
        panels = find_elements_by_attr(html, "data-calculator-panel", panel_key)
        if not panels:
            file_entries.append({
                "filename": fp.name, "category": "calculators", "slug": slug,
                "tablesCount": 0, "rowsCount": 0, "imagesCount": 0,
            })
            continue

        root = panels[0]
        if slug == "equip_materials":
            payload, flat_rows, icons = extract_equip_materials(root, sf_imgs, img_root, img_cat)
            payload["sourceFile"] = fp.name
            save_json(out_dir / f"{slug}.json", payload)
            save_csv(out_dir / f"{slug}.csv", flat_rows)
            t_cnt = payload["stepCount"]
            r_cnt = payload["materialRows"]
        else:
            tables, icons = extract_tables_with_headings(root, sf_imgs, img_root, img_cat)
            # Also save labeled icons inside calculator panel (buffs, eta mats, damage checks, etc.)
            for lbl in et.find_all(root, "label"):
                title = strip_urls(lbl.get("attrs", {}).get("title", "")) or strip_urls(et.node_text(lbl))[:40]
                for im in et.find_all(lbl, "img"):
                    uri = et.resolve_img_from_node(im, sf_imgs)
                    if uri:
                        rel = et.save_data_uri(uri, img_root, img_cat, title or f"{slug}_icon")
                        if rel:
                            icons.add(rel)
            csv_files = export_tables_csv(tables, out_dir, slug)
            t_cnt = len(tables)
            r_cnt = sum(t["rowCount"] for t in tables)
            payload = {
                "page": slug,
                "panelKey": panel_key,
                "sourceFile": fp.name,
                "tableCount": t_cnt,
                "rowCount": r_cnt,
                "iconCount": len(icons),
                "csvFiles": csv_files,
                "tables": tables,
            }
            save_json(out_dir / f"{slug}.json", payload)

        total_tables += t_cnt
        total_rows += r_cnt
        total_images.update(icons)
        file_entries.append({
            "filename": fp.name,
            "category": "calculators",
            "slug": slug,
            "tablesCount": t_cnt,
            "rowsCount": r_cnt,
            "imagesCount": len(icons),
        })

    summary = {
        "pages": len(calc_files),
        "tables": total_tables,
        "rows": total_rows,
        "uniqueImages": len(total_images),
        "outputDir": "tables/calculators",
        "imageDir": "images/calculators",
    }
    return file_entries, summary


def extract_simulator_files(sim_files: list[tuple[Path, str, list[str]]], tables_dir: Path, img_root: Path) -> tuple[list[dict], dict]:
    out_dir = tables_dir / "simulators"
    out_dir.mkdir(parents=True, exist_ok=True)
    file_entries = []
    total_tables = 0
    total_rows = 0
    total_images: set[str] = set()

    for fp, slug, panel_candidates in sim_files:
        html = fp.read_text(encoding="utf-8", errors="ignore")
        sf_imgs = et.parse_sf_images(html)
        img_cat = f"simulators/{slug}"

        # Match simulator panel element by data-sim-panel / data-sim / id
        candidates = []
        # Check exact simulator tab/panel data-sim matches excluding calc/info shells
        for cand in panel_candidates:
            for attr in ("data-sim-panel", "data-sim-tab-panel", "data-simulator-panel", "id"):
                found = find_elements_by_predicate(
                    html,
                    lambda el, a=attr, c=cand: el["tag"] in ("section", "div", "article", "main", "table")
                    and el["attrs"].get(a, "").lower() == c.lower(),
                )
                for f_el in found:
                    # Only keep nodes that have tables or images inside
                    if et.find_first(f_el, "table") or et.find_first(f_el, "img"):
                        candidates.append(f_el)

        # Fallback: scan entire body for populated tables NOT in SKIP_TBODY_IDS and NOT in known calculator/info panels
        tables = []
        icons: set[str] = set()
        if candidates:
            seen_tbl_sigs = set()
            for root in candidates:
                t_list, t_icons = extract_tables_with_headings(root, sf_imgs, img_root, img_cat)
                for t in t_list:
                    sig = (t["tbodyId"], t["id"], t["rowCount"], t["rows"][0]["cells"][0] if t["rows"] and t["rows"][0]["cells"] else "")
                    if sig not in seen_tbl_sigs:
                        seen_tbl_sigs.add(sig)
                        t["index"] = len(tables) + 1
                        tables.append(t)
                icons.update(t_icons)
                # Also extract direct sim images inside matched panel
                for im in et.find_all(root, "img"):
                    uri = et.resolve_img_from_node(im, sf_imgs)
                    if uri:
                        alt = strip_urls(im.get("attrs", {}).get("alt", "")) or slug
                        rel = et.save_data_uri(uri, img_root, img_cat, alt)
                        if rel:
                            icons.add(rel)

        # If no tables were found in candidate match, scan standalone simulator containers
        if not tables and not icons:
            sim_id_els = find_elements_by_predicate(
                html,
                lambda el: el["tag"] in ("section", "div", "table") and el["attrs"].get("id", "").lower() in (
                    "simview", "simulatorview", "simratesview", "ratesview", "simstatsbody",
                    "redisttable", "hammerbody", "relicbody", "sienabody", "corebody", "enhancebody", "encryptsimbody",
                ),
            )
            for root in sim_id_els:
                if root["tag"] == "table":
                    parsed = parse_table_node(root, sf_imgs, img_root, img_cat, heading=slug, idx=len(tables) + 1)
                    if parsed:
                        icons.update(parsed.pop("_icons", []))
                        tables.append(parsed)
                else:
                    t_list, t_icons = extract_tables_with_headings(root, sf_imgs, img_root, img_cat)
                    tables.extend(t_list)
                    icons.update(t_icons)

        # Targeted scan for specific known simulator tables if still empty
        if not tables:
            direct_id_map = {
                "sim_cumulative_rates": ["simStatsBody"],
                "restat": ["redistTable"],
            }
            for target_id in direct_id_map.get(slug, []):
                for el in find_elements_by_id(html, target_id):
                    if el["tag"] == "table":
                        parsed = parse_table_node(el, sf_imgs, img_root, img_cat, heading=slug, idx=len(tables) + 1)
                        if parsed:
                            icons.update(parsed.pop("_icons", []))
                            tables.append(parsed)
                    else:
                        t_list, t_icons = extract_tables_with_headings(el, sf_imgs, img_root, img_cat)
                        tables.extend(t_list)
                        icons.update(t_icons)

        # Last-resort targeted scan for known tables on specific pages (cumulative rates / hammer / restat)
        if not tables:
            skip_all = SKIP_TBODY_IDS | {"coefficientTableBody"}
            tbl_els = find_elements_by_predicate(
                html,
                lambda el: el["tag"] == "table" and not is_hidden_node(el),
            )
            for tbl in tbl_els:
                tb_id = table_tbody_id(tbl)
                if tb_id in skip_all:
                    continue
                parsed = parse_table_node(tbl, sf_imgs, img_root, img_cat, heading=slug, idx=len(tables) + 1)
                if not parsed:
                    continue
                sample_txt = " ".join(parsed["rows"][0]["cells"])
                # Filter out unrelated SPA shell tables (equipment/ability/eta/crown/soul/exp/rare/battle/hit/damage/inherit/weapon/onekill)
                keep = False
                if slug == "sim_cumulative_rates" and ("비아누" in sample_txt or "누적" in sample_txt or "0 → 1" in sample_txt):
                    keep = True
                elif slug == "eira_hammer" and ("단계" in sample_txt or "비어 있음" in sample_txt or "8 이상" in sample_txt or "에이라" in sample_txt):
                    keep = True
                elif slug == "restat" and ("STAB" in sample_txt or "HACK" in sample_txt or "자동" in sample_txt):
                    keep = True
                elif slug == "encrypt_sim" and ("인크립트" in sample_txt or "비아누" in sample_txt):
                    keep = True
                elif slug == "enhance_sim" and ("강화" in sample_txt or "+1" in sample_txt):
                    keep = True
                elif slug == "core_enhance" and ("코어" in sample_txt):
                    keep = True
                elif slug in ("siena_aura", "siena_amp") and ("시에나" in sample_txt or "기운" in sample_txt or "증폭" in sample_txt):
                    keep = True
                elif slug == "relic" and ("렐릭" in sample_txt or "신조" in sample_txt):
                    keep = True
                if keep:
                    icons.update(parsed.pop("_icons", []))
                    tables.append(parsed)

        # Also catch single standalone sim image (siena_aura / relic)
        if not icons and slug in ("siena_aura", "relic"):
            for im in find_elements_by_predicate(
                html,
                lambda el: el["tag"] == "img" and (
                    "siena" in el["attrs"].get("class", "").lower()
                    or "relic" in el["attrs"].get("class", "").lower()
                    or "sim-art" in el["attrs"].get("class", "").lower()
                    or "sim-hero" in el["attrs"].get("class", "").lower()
                ),
            ):
                uri = et.resolve_img_from_node(im, sf_imgs)
                if uri:
                    alt = strip_urls(im.get("attrs", {}).get("alt", "")) or slug
                    rel = et.save_data_uri(uri, img_root, img_cat, alt)
                    if rel:
                        icons.add(rel)

        csv_files = export_tables_csv(tables, out_dir, slug)
        t_cnt = len(tables)
        r_cnt = sum(t["rowCount"] for t in tables)
        save_json(out_dir / f"{slug}.json", {
            "page": slug,
            "sourceFile": fp.name,
            "tableCount": t_cnt,
            "rowCount": r_cnt,
            "iconCount": len(icons),
            "csvFiles": csv_files,
            "tables": tables,
        })

        total_tables += t_cnt
        total_rows += r_cnt
        total_images.update(icons)
        file_entries.append({
            "filename": fp.name,
            "category": "simulators",
            "slug": slug,
            "tablesCount": t_cnt,
            "rowsCount": r_cnt,
            "imagesCount": len(icons),
        })

    summary = {
        "pages": len(sim_files),
        "tables": total_tables,
        "rows": total_rows,
        "uniqueImages": len(total_images),
        "outputDir": "tables/simulators",
        "imageDir": "images/simulators",
    }
    return file_entries, summary


def count_files(d: Path) -> int:
    if not d.exists():
        return 0
    return sum(1 for p in d.rglob("*") if p.is_file())


def write_summary_md(out_dir: Path, manifest: dict) -> None:
    lines = [
        "# 테일즈DB 전체 페이지 표 · 이미지 분리 요약",
        "",
        f"- **생성 시각:** `{manifest['generatedAt']}`",
        f"- **입력 경로:** `{manifest['inputDir']}`",
        f"- **출력 경로:** `{manifest['outputDir']}`",
        f"- **스캔 파일:** HTML `{manifest['totalHtmlFiles']}`개, HAR `{manifest['totalHarFiles']}`개",
        "",
        "## 카테고리별 분리 결과",
        "",
        "| 카테고리 | 페이지/파일 수 | 표/섹션 수 | 행/항목 수 | 고유 이미지 수 | 표 경로 | 이미지 경로 |",
        "|---|---:|---:|---:|---:|---|---|",
    ]
    label_map = {
        "equipment": "장비 DB",
        "ability": "어빌리티 DB",
        "skills": "스킬 정보",
        "info": "정보 페이지",
        "calculators": "계산기 페이지",
        "simulators": "시뮬레이터",
        "har": "HAR 원본 이미지",
    }
    for key in ["equipment", "ability", "skills", "info", "calculators", "simulators", "har"]:
        cat = manifest["categories"].get(key)
        if not cat:
            continue
        lines.append(
            f"| {label_map.get(key, key)} | {cat.get('pages', 0)} | {cat.get('tables', 0)} | "
            f"{cat.get('rows', 0)} | {cat.get('uniqueImages', 0)} | `{cat.get('outputDir', '-')}` | `{cat.get('imageDir', '-')}` |"
        )
    lines.append("")
    lines.append("## 세부 안내")
    lines.append("- `tables/equipment/items_viewer_ready.json`: `tw-db` DB 탭(`js/items-db.js`) 바로 적용 가능한 정규화 스키마 (`dataIndex`, `slot`, `attackType`, `baseStats`, `maxStats`, `statRanges`, `icon`)")
    lines.append("- 모든 JSON/CSV에서 외부 URL(`cdn.talesdb.xyz`, `nexoncdn`, `http://`, `https://`)을 제거했습니다.")
    lines.append("- `TW_extracted/`는 `.gitignore` 처리되어 있어 원본 수집 데이터와 앱 공개 배포본이 분리 유지됩니다.")
    (out_dir / "summary.md").write_text("\n".join(lines) + "\n", encoding="utf-8")


def main() -> int:
    parser = argparse.ArgumentParser(description="Separate tables and images from all TalesDB HTML & HAR files.")
    parser.add_argument("--input", default=str(DEFAULT_INPUT), help="Input folder containing *.html and *.har")
    parser.add_argument("--output", default=str(DEFAULT_OUTPUT), help="Output directory (default: TW_extracted)")
    args = parser.parse_args()

    in_dir = Path(args.input).expanduser()
    out_dir = Path(args.output).expanduser()
    if not in_dir.exists():
        print(f"ERROR: Input directory not found: {in_dir}", file=sys.stderr)
        return 1

    tables_dir = out_dir / "tables"
    img_root = out_dir / "images"
    tables_dir.mkdir(parents=True, exist_ok=True)
    img_root.mkdir(parents=True, exist_ok=True)

    html_files = sorted(in_dir.glob("*.html"))
    har_files = sorted(in_dir.rglob("*.har"))

    print(f"입력: {in_dir}")
    print(f"출력: {out_dir}")
    print(f"발견: HTML {len(html_files)}개, HAR {len(har_files)}개\n")

    # Classify root HTML files by prefix before " ｜ "
    equip_files, ability_files, skill_files = [], [], []
    info_files, calc_files, sim_files = [], [], []

    for fp in html_files:
        prefix = fp.name.split(" ｜ ")[0].strip()
        if prefix == "테일즈위버 장비 DB":
            equip_files.append(fp)
        elif prefix == "테일즈위버 어빌리티 DB":
            ability_files.append(fp)
        elif prefix == "테일즈위버 스킬 정보":
            skill_files.append(fp)
        elif prefix in INFO_PAGE_MAP:
            slug, cid = INFO_PAGE_MAP[prefix]
            info_files.append((fp, slug, cid))
        elif prefix in CALC_PANEL_MAP:
            slug, pkey = CALC_PANEL_MAP[prefix]
            calc_files.append((fp, slug, pkey))
        elif prefix in SIM_PAGE_MAP:
            slug, cands = SIM_PAGE_MAP[prefix]
            sim_files.append((fp, slug, cands))

    all_file_entries = []
    categories = {}

    # 1. Equipment DB (reuse fixed extract_tw.extract_equipment)
    eq_out = tables_dir / "equipment"
    eq_out.mkdir(parents=True, exist_ok=True)
    eq_count = et.extract_equipment(in_dir, eq_out, img_root)
    eq_imgs = count_files(img_root / "equipment")
    categories["equipment"] = {
        "pages": len(equip_files),
        "tables": 1 if eq_count else 0,
        "rows": eq_count,
        "uniqueImages": eq_imgs,
        "outputDir": "tables/equipment",
        "imageDir": "images/equipment",
    }
    for fp in equip_files:
        all_file_entries.append({
            "filename": fp.name, "category": "equipment", "slug": "equipment",
            "tablesCount": 1, "rowsCount": eq_count, "imagesCount": eq_imgs,
        })

    # 2. Ability DB (reuse fixed extract_tw.extract_abilities)
    ab_out = tables_dir / "ability"
    ab_out.mkdir(parents=True, exist_ok=True)
    ab_count = et.extract_abilities(in_dir, ab_out, img_root)
    ab_imgs = count_files(img_root / "ability")
    categories["ability"] = {
        "pages": len(ability_files),
        "tables": 1 if ab_count else 0,
        "rows": ab_count,
        "uniqueImages": ab_imgs,
        "outputDir": "tables/ability",
        "imageDir": "images/ability",
    }
    for fp in ability_files:
        all_file_entries.append({
            "filename": fp.name, "category": "ability", "slug": "ability",
            "tablesCount": 1, "rowsCount": ab_count, "imagesCount": ab_imgs,
        })

    # 3. Skills (19 characters)
    sk_entries, sk_sum = extract_skill_files(skill_files, tables_dir, img_root)
    categories["skills"] = sk_sum
    all_file_entries.extend(sk_entries)
    print(f"[skills] {sk_sum['characters']}캐릭 / 스킬 {sk_sum['skills']}개 / 표 {sk_sum['tables']}개 / 이미지 {sk_sum['uniqueImages']}장")

    # 4. Info pages (7)
    in_entries, in_sum = extract_info_files(info_files, tables_dir, img_root)
    categories["info"] = in_sum
    all_file_entries.extend(in_entries)
    print(f"[info] {in_sum['pages']}페이지 / 표 {in_sum['tables']}개 / 행·항목 {in_sum['rows']}건 / 이미지 {in_sum['uniqueImages']}장")

    # 5. Calculators (10)
    ca_entries, ca_sum = extract_calculator_files(calc_files, tables_dir, img_root)
    categories["calculators"] = ca_sum
    all_file_entries.extend(ca_entries)
    print(f"[calculators] {ca_sum['pages']}페이지 / 표·단계 {ca_sum['tables']}개 / 행 {ca_sum['rows']}건 / 이미지 {ca_sum['uniqueImages']}장")

    # 6. Simulators (9)
    si_entries, si_sum = extract_simulator_files(sim_files, tables_dir, img_root)
    categories["simulators"] = si_sum
    all_file_entries.extend(si_entries)
    print(f"[simulators] {si_sum['pages']}페이지 / 표 {si_sum['tables']}개 / 행 {si_sum['rows']}건 / 이미지 {si_sum['uniqueImages']}장")

    # 7. HAR archives (under images/har/)
    har_img_root = img_root / "har"
    har_img_root.mkdir(parents=True, exist_ok=True)
    har_saved = et.extract_har_images(in_dir, har_img_root)
    categories["har"] = {
        "pages": len(har_files),
        "tables": 0,
        "rows": 0,
        "uniqueImages": count_files(har_img_root),
        "outputDir": "-",
        "imageDir": "images/har",
    }

    manifest = {
        "generatedAt": dt.datetime.now().isoformat(timespec="seconds"),
        "inputDir": str(in_dir),
        "outputDir": str(out_dir),
        "totalHtmlFiles": len(html_files),
        "totalHarFiles": len(har_files),
        "categories": categories,
        "files": all_file_entries,
    }
    save_json(out_dir / "manifest.json", manifest)
    write_summary_md(out_dir, manifest)

    print(f"\n완료! manifest.json 및 summary.md 생성됨 -> {out_dir}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
