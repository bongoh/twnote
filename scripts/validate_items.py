#!/usr/bin/env python3
"""Step 1-A: Validate data/items.json against 5 local rules + optional Nexon official tables (12~12-5)."""

import argparse
import json
import re
import statistics
import sys
import urllib.error
import urllib.request
from collections import defaultdict
from datetime import datetime
from html.parser import HTMLParser
from pathlib import Path

ROOT_DIR = Path(__file__).resolve().parent.parent
DATA_DIR = ROOT_DIR / "data"
DOCS_DIR = ROOT_DIR / "docs"
IMAGES_DIR = ROOT_DIR / "assets" / "images"
REPORT_PATH = DOCS_DIR / "items-validation-result.md"

OFFICIAL_URLS = [
    ("12", "https://static.tales.nexon.com/Probability/Game/12"),
    ("12-2", "https://static.tales.nexon.com/Probability/Game/12-2"),
    ("12-3", "https://static.tales.nexon.com/Probability/Game/12-3"),
    ("12-4", "https://static.tales.nexon.com/Probability/Game/12-4"),
    ("12-5", "https://static.tales.nexon.com/Probability/Game/12-5"),
]

# 인게임 대조가 필요한 미확정 항목(임의 수정 금지 대상)
KNOWN_VERIFY_IDS = {
    "ext_item_5": "아퀼루스 로드 maxStats.물리방어 (80 vs 타 무기 280)",
    "ext_item_6": "아퀼루스 크리스 maxStats.베기 미확인 (공식 표 base=43-46 반영)",
    "ext_item_160": "아퀼루스 탄창 maxStats.크리티컬 미확인 (공식 표 base=44-52 반영)",
    "ext_item_164": "아퀼루스 스펠북 maxStats.마법공격 (150, +6)",
    "ext_item_127": "改-세크리드 블레이드 maxStats.찌르기 (810 vs 타 무기 840)",
    "ext_item_168": "어비스 크리스(sub) maxStats.회피 (150)",
    "ext_item_170": "어비스 글라디우스(sub) maxStats.회피 (150)",
    "ext_item_179": "이클립스 크리스(sub) maxStats.회피 (150)",
    "eclipse_gladius_sub": "이클립스 글라디우스(sub) maxStats.회피 (250)",
    "ext_item_217": "어비스 리플렉트 아머 maxStats.찌르기(127)/마법공격(144)",
    "ext_item_237": "매서운 아노마라드 공화국의 로브 maxStats.명중/회피 누락",
    "ext_item_240": "예리한 아노마라드 공화국의 로브 maxStats.명중/회피 누락",
    "ext_item_243": "총명한 아노마라드 공화국의 로브 maxStats.명중/회피 누락",
    "ext_item_352": "에테리얼 튜브(마력) - 디펜시오 baseStats.물리방어 (55 vs 타 튜브 45)",
}
for _i in list(range(329, 335)) + list(range(337, 343)):
    KNOWN_VERIFY_IDS[f"ext_item_{_i}"] = "이클립스 아티팩트 보조 스탯 maxStats 누락 (이클립스의 힘/능력 50/55 대조)"

STAT_HEADER_ALIASES = {
    "찌르기": "찌르기",
    "찌르기공격력": "찌르기",
    "베기": "베기",
    "베기공격력": "베기",
    "물리방어": "물리방어",
    "물리방어력": "물리방어",
    "물방": "물리방어",
    "마법공격": "마법공격",
    "마법공격력": "마법공격",
    "마공": "마법공격",
    "마법방어": "마법방어",
    "마법방어력": "마법방어",
    "마방": "마법방어",
    "명중": "명중",
    "명중률": "명중",
    "명중률보정": "명중",
    "회피": "회피",
    "회피율": "회피",
    "회피율보정": "회피",
    "민첩": "민첩",
    "민첩성": "민첩",
    "민첩성보정": "민첩",
    "크리티컬": "크리티컬",
    "크리티컬보정": "크리티컬",
    "크리": "크리티컬",
}


class SimpleTableParser(HTMLParser):
    def __init__(self):
        super().__init__()
        self.tables = []
        self._in_table = 0
        self._cur_rows = None
        self._cur_row = None
        self._cur_cell = None
        self._cs = 1
        self._rs = 1

    def handle_starttag(self, tag, attrs):
        t = tag.lower()
        d = dict(attrs)
        if t == "table":
            self._in_table += 1
            if self._in_table == 1:
                self._cur_rows = []
        elif t == "tr" and self._in_table == 1:
            self._cur_row = []
        elif t in ("td", "th") and self._in_table == 1 and self._cur_row is not None:
            self._cur_cell = []
            try:
                self._cs = max(1, int(d.get("colspan", 1)))
            except ValueError:
                self._cs = 1
            try:
                self._rs = max(1, int(d.get("rowspan", 1)))
            except ValueError:
                self._rs = 1

    def handle_endtag(self, tag):
        t = tag.lower()
        if t in ("td", "th") and self._in_table == 1 and self._cur_cell is not None:
            txt = " ".join("".join(self._cur_cell).split())
            self._cur_row.append((txt, self._cs, self._rs))
            self._cur_cell = None
        elif t == "tr" and self._in_table == 1 and self._cur_row is not None:
            if any(c[0] for c in self._cur_row):
                self._cur_rows.append(self._cur_row)
            self._cur_row = None
        elif t == "table" and self._in_table > 0:
            if self._in_table == 1 and self._cur_rows:
                grid = []
                occ = {}
                for r_idx, row in enumerate(self._cur_rows):
                    c_idx = 0
                    cur = []
                    for txt, cs, rs in row:
                        while (r_idx, c_idx) in occ:
                            cur.append(occ[(r_idx, c_idx)])
                            c_idx += 1
                        for dc in range(cs):
                            cur.append(txt)
                            for dr in range(1, rs):
                                occ[(r_idx + dr, c_idx + dc)] = txt
                        c_idx += cs
                    while (r_idx, c_idx) in occ:
                        cur.append(occ[(r_idx, c_idx)])
                        c_idx += 1
                    grid.append(cur)
                self.tables.append(grid)
                self._cur_rows = None
            self._in_table -= 1

    def handle_data(self, data):
        if self._cur_cell is not None:
            self._cur_cell.append(data)


def parse_range(raw) -> tuple[int, int] | None:
    if raw is None:
        return None
    s = re.sub(r"\([^)]*\)", "", str(raw)).strip()
    m = re.match(r"^(\d+)\s*[-~]\s*(\d+)$", s)
    if m:
        return int(m.group(1)), int(m.group(2))
    m_single = re.match(r"^(\d+)$", s)
    if m_single:
        v = int(m_single.group(1))
        return v, v
    return None


def norm_name(name: str) -> str:
    return re.sub(r"\s+", "", str(name or "")).lower()


def extract_calc_preset_ids(calc_js_path: Path) -> list[tuple[str, str]]:
    if not calc_js_path.exists():
        return []
    src = calc_js_path.read_text(encoding="utf-8")
    m = re.search(r"(?:var|const|let)\s+PRESETS\s*=\s*\[(.*?)\];", src, re.S)
    if not m:
        return []
    block = m.group(1)
    slot_pattern = r'"(투구|머리|몸|손|다리|손목|갑옷|무기|아티팩트|효과)"\s*:\s*"([^"]+)"'
    return re.findall(slot_pattern, block)


def fetch_official_mismatches(items: list) -> tuple[list[dict], list[str]]:
    by_norm = {norm_name(it.get("name", "")): it for it in items}
    mismatches = []
    notes = []

    for code, url in OFFICIAL_URLS:
        try:
            req = urllib.request.Request(
                url,
                headers={"User-Agent": "Mozilla/5.0 (TW-Item-Validator/1.0)"},
            )
            with urllib.request.urlopen(req, timeout=15) as resp:
                html = resp.read().decode("utf-8", errors="replace")
        except (urllib.error.URLError, TimeoutError, OSError) as exc:
            notes.append(f"- 공식 `{code}` ({url}) 조회 실패(스킵): `{exc}`")
            continue

        parser = SimpleTableParser()
        parser.feed(html)
        matched_rows = 0

        for tbl in parser.tables:
            if len(tbl) < 3:
                continue
            header = tbl[0]
            sub_header = tbl[1] if len(tbl) > 1 else []
            has_minmax_sub = any("최소" in str(c) for c in sub_header)
            stat_col_map = {}
            name_col = 0
            for idx, h in enumerate(header):
                clean_h = re.sub(r"\s+", "", h)
                if any(k in clean_h for k in ("아이템", "장비명", "이름")):
                    name_col = idx
                if clean_h in STAT_HEADER_ALIASES:
                    if has_minmax_sub and idx < len(sub_header) and "최소" not in str(sub_header[idx]):
                        continue
                    stat_col_map[idx] = STAT_HEADER_ALIASES[clean_h]
            if len(stat_col_map) < 3:
                continue

            data_start = 2 if has_minmax_sub else 1
            for row in tbl[data_start:]:
                if name_col >= len(row):
                    continue
                raw_name = row[name_col].strip()
                item = by_norm.get(norm_name(raw_name))
                if not item:
                    continue
                matched_rows += 1
                sr = item.get("statRanges") or {}
                bs = item.get("baseStats") or {}
                for col_idx, stat_k in stat_col_map.items():
                    if col_idx >= len(row):
                        continue
                    off_rng = parse_range(row[col_idx])
                    if not off_rng:
                        continue
                    if off_rng == (0, 0) and stat_k not in bs:
                        continue
                    off_str = f"{off_rng[0]}-{off_rng[1]}" if off_rng[0] != off_rng[1] else str(off_rng[1])
                    loc_rng = parse_range(sr.get(stat_k))
                    loc_base = bs.get(stat_k)
                    if loc_rng != off_rng or loc_base != off_rng[1]:
                        mismatches.append({
                            "page": code,
                            "id": item["id"],
                            "name": item["name"],
                            "stat": stat_k,
                            "local": f"base={loc_base}, range={sr.get(stat_k)!r}",
                            "official": off_str,
                        })
        notes.append(f"- 공식 `{code}` 대조 완료: 매칭 장비 {matched_rows}건")

    return mismatches, notes


def md_esc(val) -> str:
    return str(val).replace("|", "\\|").replace("\n", " ")


def main() -> int:
    ap = argparse.ArgumentParser(description="Validate data/items.json")
    ap.add_argument("--fetch-official", action="store_true", help="Fetch and compare Nexon official tables (12~12-5)")
    args = ap.parse_args()

    items_path = DATA_DIR / "items.json"
    quests_path = DATA_DIR / "quests.json"
    calc_js_path = ROOT_DIR / "js" / "calc.js"

    if not items_path.exists():
        print(f"ERROR: {items_path} 파일이 없습니다.", file=sys.stderr)
        return 1

    items = json.loads(items_path.read_text(encoding="utf-8"))
    item_ids = {it.get("id") for it in items if it.get("id")}

    rule1_issues = []
    rule2_missing = []
    rule2_inverted = []
    rule3_outliers = []
    rule4_issues = []
    rule5_icons = []

    # Rule 4-a: Duplicate IDs
    seen_ids = set()
    for it in items:
        iid = it.get("id")
        if not iid:
            rule4_issues.append(("ID 누락", it.get("name", "?"), "id 필드 비어 있음"))
        elif iid in seen_ids:
            rule4_issues.append(("ID 중복", iid, it.get("name", "")))
        else:
            seen_ids.add(iid)

    # Rule 4-b: js/calc.js PRESETS references
    for slot_k, ref_id in extract_calc_preset_ids(calc_js_path):
        if ref_id not in item_ids:
            rule4_issues.append(("calc.js PRESETS 미존재 ID", ref_id, f"슬롯 '{slot_k}' 참조 깨짐"))

    # Rule 4-c: data/quests.json rewardItemIds references
    if quests_path.exists():
        quests = json.loads(quests_path.read_text(encoding="utf-8"))
        for q in quests:
            for rid in (q.get("rewardItemIds") or []):
                if rid not in item_ids:
                    rule4_issues.append(("quests.json rewardItemIds 미존재", rid, f"퀘스트 '{q.get('id')}' 참조 깨짐"))

    # Collect per-(tier, slot, isSubWeapon, stat) gains for Rule 3
    gain_groups = defaultdict(list)

    for idx, it in enumerate(items):
        iid = it.get("id", f"idx_{idx}")
        name = it.get("name", "")
        base_stats = it.get("baseStats") or {}
        max_stats = it.get("maxStats") or {}
        stat_ranges = it.get("statRanges") or {}

        # Rule 1: statRanges vs baseStats + min < max * 0.35
        for k, raw_rng in stat_ranges.items():
            parsed = parse_range(raw_rng)
            base_v = base_stats.get(k)
            if not parsed:
                rule1_issues.append((iid, name, k, raw_rng, base_v, "범위 문자열 파싱 실패"))
                continue
            r_min, r_max = parsed
            if r_min > r_max:
                rule1_issues.append((iid, name, k, raw_rng, base_v, "min > max 역전"))
            if base_v is not None and r_max != base_v:
                rule1_issues.append((iid, name, k, raw_rng, base_v, f"range max({r_max}) != baseStats({base_v})"))
            if r_max >= 50 and r_min < r_max * 0.35:
                rule1_issues.append((iid, name, k, raw_rng, base_v, f"min({r_min}) < max*0.35 ({r_max*0.35:.1f}) 오타 의심"))

        # Rule 2: maxStats missing or < baseStats (allow explicitly tracked unverifiedMaxStats)
        unverified_keys = set(it.get("unverifiedMaxStats") or [])
        for k, base_v in base_stats.items():
            if not isinstance(base_v, (int, float)) or base_v <= 0:
                continue
            if k not in max_stats or max_stats[k] is None:
                if k not in unverified_keys:
                    rule2_missing.append((iid, name, k, base_v))
            elif max_stats[k] < base_v:
                rule2_inverted.append((iid, name, k, base_v, max_stats[k]))
            else:
                gain = max_stats[k] - base_v
                if gain > 0:
                    gkey = (it.get("tier", ""), it.get("slot", ""), bool(it.get("isSubWeapon")), k)
                    gain_groups[gkey].append((iid, name, base_v, max_stats[k], gain))

        # Rule 5: icon file existence / extension mismatch
        icon_rel = str(it.get("icon") or "").strip()
        if icon_rel:
            icon_path = IMAGES_DIR / icon_rel
            if not icon_path.exists():
                alt_found = []
                for ext in (".webp", ".png", ".jpg", ".jpeg"):
                    cand = icon_path.with_suffix(ext)
                    if cand.exists():
                        alt_found.append(cand.name)
                note = f"대체 확장자 발견: {', '.join(alt_found)}" if alt_found else "파일 없음"
                rule5_icons.append((iid, name, icon_rel, note))

    # Rule 3: Gain median outlier check
    for (tier, slot, is_sub, stat_k), entries in sorted(gain_groups.items()):
        if len(entries) < 3:
            continue
        med = statistics.median([e[4] for e in entries])
        if med <= 0:
            continue
        for iid, name, b_v, m_v, gain in entries:
            if gain > med * 2.0 or gain < med * 0.5:
                ratio = gain / med
                rule3_outliers.append((iid, name, f"{tier}/{slot}{'(sub)' if is_sub else ''}", stat_k, b_v, m_v, gain, med, ratio))

    # Optional official table check
    official_mismatches = []
    official_notes = []
    if args.fetch_official:
        official_mismatches, official_notes = fetch_official_mismatches(items)

    # Items from ext_item_357 (dataIndex >= 356) with any warning
    late_ids = {it.get("id") for i, it in enumerate(items) if (it.get("dataIndex", i) >= 356)}
    late_warnings = []
    for row in rule1_issues:
        if row[0] in late_ids:
            late_warnings.append((row[0], row[1], f"[규칙1] {row[2]}={row[3]} ({row[5]})"))
    for row in rule2_missing:
        if row[0] in late_ids:
            late_warnings.append((row[0], row[1], f"[규칙2] maxStats.{row[2]} 누락 (base={row[3]})"))
    for row in rule2_inverted:
        if row[0] in late_ids:
            late_warnings.append((row[0], row[1], f"[규칙2] maxStats.{row[2]} 역전 ({row[4]} < {row[3]})"))
    for row in rule3_outliers:
        if row[0] in late_ids:
            late_warnings.append((row[0], row[1], f"[규칙3] {row[3]} 상승폭 +{row[6]} (중앙값 +{row[7]:.1f})"))

    # Write Markdown report
    DOCS_DIR.mkdir(parents=True, exist_ok=True)
    lines = [
        "# 장비 DB (`data/items.json`) 전수 검증 리포트",
        "",
        f"- **생성 시각:** {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}",
        f"- **검사 대상:** 총 **{len(items)}개** 장비 (`ext_item_357` 이후 **{len(late_ids)}개** 포함)",
        "",
        "## 0. 요약",
        "| 규칙 | 검사 항목 | 발견 건수 |",
        "| :--- | :--- | :---: |",
        f"| 규칙 1 | `statRanges` 범위 오타 / `baseStats` 불일치 | **{len(rule1_issues)}건** |",
        f"| 규칙 2-A | `maxStats < baseStats` 역전 오류 | **{len(rule2_inverted)}건** |",
        f"| 규칙 2-B | `baseStats > 0`인데 `maxStats` 누락 | **{len(rule2_missing)}건** |",
        f"| 규칙 3 | 동일 `(tier, slot)` 중앙값 대비 상승폭 이상치 (`>2x` 또는 `<0.5x`) | **{len(rule3_outliers)}건** |",
        f"| 규칙 4 | ID 중복 및 `calc.js` / `quests.json` 참조 무결성 오류 | **{len(rule4_issues)}건** |",
        f"| 규칙 5 | `assets/images/` 아이콘 누락 / 확장자 불일치 | **{len(rule5_icons)}건** |",
        f"| 공식 대조 | 공식 `12~12-5` 불일치 (`--fetch-official`) | **{'미실행' if not args.fetch_official else f'{len(official_mismatches)}건'}** |",
        "",
    ]

    def add_section(title, headers, rows):
        lines.append(f"## {title}")
        if not rows:
            lines.append("- 발견된 문제 없음 ✅\n")
            return
        lines.append("| " + " | ".join(headers) + " |")
        lines.append("| " + " | ".join([":---"] * len(headers)) + " |")
        for r in rows:
            lines.append("| " + " | ".join(md_esc(c) for c in r) + " |")
        lines.append("")

    add_section(
        "1. 규칙 1 — `statRanges` 범위 오타 / `baseStats` 불일치",
        ["ID", "장비명", "스탯", "statRanges", "baseStats", "사유"],
        rule1_issues,
    )
    add_section(
        "2-A. 규칙 2 — `maxStats < baseStats` 역전 오류",
        ["ID", "장비명", "스탯", "baseStats", "maxStats"],
        rule2_inverted,
    )
    add_section(
        "2-B. 규칙 2 — `maxStats` 누락 항목",
        ["ID", "장비명", "누락 스탯", "baseStats"],
        rule2_missing,
    )
    add_section(
        "3. 규칙 3 — 동일 `(tier, slot)` 상승폭 이상치",
        ["ID", "장비명", "그룹", "스탯", "base", "max", "상승폭", "중앙값", "배율"],
        [(a, b, c, d, e, f, f"+{g}", f"+{h:.1f}", f"{r:.2f}x") for (a, b, c, d, e, f, g, h, r) in rule3_outliers],
    )
    add_section(
        "4. 규칙 4 — ID 중복 및 교차 참조(`calc.js` · `quests.json`) 오류",
        ["유형", "대상 ID", "상세"],
        rule4_issues,
    )
    add_section(
        "5. 규칙 5 — 아이콘 경로 누락 / 확장자 불일치",
        ["ID", "장비명", "icon 경로", "상태"],
        rule5_icons,
    )

    # In-game verification needed section
    by_id = {it.get("id"): it for it in items}
    verify_rows = []
    for vid, reason in KNOWN_VERIFY_IDS.items():
        it = by_id.get(vid)
        verify_rows.append((vid, it.get("name", "(미존재)") if it else "(미존재)", reason))
    for wid, wname, wmsg in late_warnings:
        verify_rows.append((wid, wname, f"[357번 이후] {wmsg}"))
    add_section(
        "6. 인게임 대조 필요 (임의 수정 보류 목록)",
        ["ID", "장비명", "대조 사유"],
        verify_rows,
    )

    if args.fetch_official:
        lines.append("## 7. 공식 홈페이지 (`12 ~ 12-5`) 대조 결과")
        lines.extend(official_notes)
        lines.append("")
        add_section(
            "7-1. 공식 표 불일치 상세",
            ["공식 페이지", "ID", "장비명", "스탯", "로컬 값", "공식 범위"],
            [(m["page"], m["id"], m["name"], m["stat"], m["local"], m["official"]) for m in official_mismatches],
        )

    REPORT_PATH.write_text("\n".join(lines), encoding="utf-8")

    print(
        f"VALIDATE DONE -> {REPORT_PATH.relative_to(ROOT_DIR)}\n"
        f"  Rule1(범위): {len(rule1_issues)} | Rule2(역전/누락): {len(rule2_inverted)}/{len(rule2_missing)} | "
        f"Rule3(상승폭 이상치): {len(rule3_outliers)} | Rule4(참조/ID): {len(rule4_issues)} | "
        f"Rule5(아이콘): {len(rule5_icons)} | 357+경고: {len(late_warnings)}"
        + (f" | 공식불일치: {len(official_mismatches)}" if args.fetch_official else "")
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
