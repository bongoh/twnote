#!/usr/bin/env python3
"""Step 5 (Part 1): Sync 19-character real skills from data/info-skills.json into data/calc-damage.json."""

import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
INFO_SKILLS_PATH = ROOT / "data" / "info-skills.json"
CALC_DAMAGE_PATH = ROOT / "data" / "calc-damage.json"
SYNC_DATA_JS_PATH = ROOT / "scripts" / "sync_data_js.py"

MBLADE_CALC_TYPE = {
    "id": "MBLADE",
    "label": "마법 베기",
    "primaryKey": "베기",
    "secondaryKey": "마법공격",
    "equipW1": 4.2,
    "equipW2": 4.2,
    "stat1Label": "HACK",
    "stat2Label": "INT",
    "statW1": 1.4,
    "statW2": 1.4,
}

# (displayName, matchKeywords, calcType, role, fallback_skillPct, fallback_critPct, fallback_hits)
CURATED_SKILLS = {
    "루시안": {
        "defaultType": "PHYSICAL_HYBRID",
        "skills": [
            ("원무", ["원무"], "PHYSICAL_HYBRID", "단일", 540, 300, 11),
            ("원무 (연격)", ["원무", "연격"], "PHYSICAL_HYBRID", "단일", 515, 300, 12),
            ("실프 커터", ["실프커터"], "PHYSICAL_HYBRID", "범위", 466, 320, 5),
            ("소용돌이", ["소용돌이"], "STAB", "단일", 504, 300, 11),
            ("초승달 베기", ["초승달베기"], "STAB", "범위", 505, 330, 4),
            ("연", ["연"], "HACK", "단일", 504, 300, 11),
            ("비연파", ["비연파"], "HACK", "범위", 584, 293, 5),
        ],
    },
    "보리스": {
        "defaultType": "MBLADE",
        "skills": [
            ("빙격참", ["빙격참"], "MBLADE", "단일", 545, 270, 11),
            ("빙격참 (연격)", ["빙격참", "연격"], "MBLADE", "단일", 520, 270, 12),
            ("프로즌 브레이크", ["프로즌브레이크"], "MBLADE", "범위", 483, 325, 5),
            ("잔영참", ["잔영참"], "PHYSICAL_HYBRID", "단일", 545, 270, 11),
            ("스매쉬 크러셔", ["스매쉬크러셔"], "PHYSICAL_HYBRID", "범위", 505, 293, 5),
            ("연", ["연"], "HACK", "단일", 550, 250, 11),
            ("크래시 봄", ["크래시봄"], "HACK", "범위", 595, 275, 5),
        ],
    },
    "막시민": {
        "defaultType": "MBLADE",
        "skills": [
            ("풍아도", ["풍아도"], "MBLADE", "단일", 540, 275, 11),
            ("오화월광참", ["오화월광참"], "MBLADE", "단일", 462, 310, 10),
            ("미스트랄 블레이드", ["미스트랄블레이드"], "MBLADE", "범위", 585, 278, 6),
            ("실피드 랜스", ["실피드랜스"], "MBLADE", "범위", 605, 300, 4),
            ("폭풍의 눈", ["폭풍의눈"], "PHYSICAL_HYBRID", "단일", 535, 270, 10),
            ("폭", ["폭"], "PHYSICAL_HYBRID", "범위", 479, 320, 4),
            ("연", ["연"], "HACK", "단일", 555, 250, 11),
            ("롤 하쉬", ["롤하쉬"], "HACK", "범위", 474, 310, 4),
        ],
    },
    "시벨린": {
        "defaultType": "STAB",
        "skills": [
            ("연", ["연"], "STAB", "단일", 527, 250, 11),
            ("연 (연격)", ["연", "연격"], "STAB", "단일", 505, 250, 12),
            ("투룡", ["투룡"], "STAB", "범위", 532, 285, 4),
            ("비연", ["비연"], "PHYSICAL_HYBRID", "단일", 465, 290, 10),
            ("홍룡등천", ["홍룡등천"], "PHYSICAL_HYBRID", "범위", 469, 310, 5),
            ("폭격", ["폭격"], "PHYSICAL_HYBRID", "범위", 469, 330, 5),
        ],
    },
    "조슈아": {
        "defaultType": "MATK",
        "skills": [
            ("고스트 버스트", ["고스트버스트"], "MATK", "단일", 449, 260, 10),
            ("섀도우 비전", ["섀도우비전"], "MATK", "단일", 483, 240, 10),
            ("소울 그랩", ["소울그랩"], "MATK", "범위", 467, 320, 4),
            ("스타카르트", ["스타카르트"], "STAB", "단일", 482, 240, 10),
            ("소울 슬레이어", ["소울슬레이어"], "STAB", "범위", 543, 300, 5),
            ("버티컬 인피니티", ["버티컬인피니티"], "STAB", "범위", 561, 270, 4),
        ],
    },
    "란지에": {
        "defaultType": "MATK",
        "skills": [
            ("아이스 피어스 샷", ["아이스피어스샷"], "MATK", "단일", 581, 230, 10),
            ("미스티 샷", ["미스티샷"], "MATK", "범위", 595, 230, 4),
            ("크레이지 샷", ["크레이지샷"], "STAB", "단일", 589, 230, 11),
            ("크레이지 샷 (연격)", ["크레이지샷", "연격"], "STAB", "단일", 565, 230, 12),
            ("멀티 샷", ["멀티샷"], "STAB", "범위", 610, 250, 4),
        ],
    },
    "이자크": {
        "defaultType": "HACK",
        "skills": [
            ("크리스 크로스", ["크리스크로스"], "HACK", "단일", 625, 270, 11),
            ("크리스 크로스 (연격)", ["크리스크로스", "연격"], "HACK", "단일", 590, 270, 12),
            ("데스트루도", ["데스트루도"], "HACK", "범위", 652, 270, 5),
            ("에너지 필드", ["에너지필드"], "HACK", "범위", 643, 300, 4),
            ("슬램 뱅", ["슬램뱅"], "STAB", "단일", 625, 270, 11),
            ("블래스팅 블로", ["블래스팅블로"], "STAB", "범위", 643, 270, 5),
        ],
    },
    "밀라": {
        "defaultType": "HACK",
        "skills": [
            ("댄싱 바이퍼", ["댄싱바이퍼"], "HACK", "단일", 488, 260, 10),
            ("크레이지 댄싱 바이퍼", ["크레이지댄싱바이퍼"], "HACK", "범위", 502, 270, 6),
            ("바이트 바이퍼", ["바이트바이퍼"], "PHYSICAL_HYBRID", "단일", 495, 275, 10),
            ("매드 바이트 바이퍼", ["매드바이트바이퍼"], "PHYSICAL_HYBRID", "범위", 492, 270, 6),
        ],
    },
    "티치엘": {
        "defaultType": "MR",
        "skills": [
            ("홀리볼트", ["홀리볼트"], "MR", "단일", 508, 250, 10),
            ("선 라이즈", ["선라이즈"], "MR", "범위", 637, 250, 5),
            ("파이어 애로우", ["파이어애로우"], "MATK", "단일", 500, 240, 10),
            ("파이어 볼", ["파이어볼"], "MATK", "범위", 671, 250, 4),
            ("콜드 스냅", ["콜드스냅"], "MATK", "범위", 615, 250, 4),
            ("난타", ["난타"], "PHYSICAL_HYBRID", "단일", 740, 210, 11),
            ("난타 (연격)", ["난타", "연격"], "PHYSICAL_HYBRID", "단일", 700, 210, 12),
            ("블레이드 월", ["블레이드월"], "PHYSICAL_HYBRID", "범위", 873, 250, 4),
        ],
    },
    "이스핀": {
        "defaultType": "STAB",
        "skills": [
            ("질풍사", ["질풍사"], "STAB", "단일", 465, 280, 10),
            ("카운터 스피어", ["카운터스피어"], "STAB", "범위", 527, 280, 5),
            ("그랜드 크로스", ["그랜드크로스"], "PHYSICAL_HYBRID", "단일", 465, 300, 10),
            ("크로스 브랜딩", ["크로스브랜딩"], "PHYSICAL_HYBRID", "범위", 500, 280, 4),
            ("연", ["연"], "HACK", "단일", 550, 250, 11),
            ("산화무", ["산화무"], "HACK", "범위", 518, 280, 4),
        ],
    },
    "나야트레이": {
        "defaultType": "STAB",
        "skills": [
            ("백스탭", ["백스탭"], "STAB", "단일", 560, 250, 10),
            ("광묘", ["광묘"], "STAB", "단일", 550, 260, 10),
            ("분신난격", ["분신난격"], "STAB", "범위", 635, 280, 4),
            ("심", ["심"], "PHYSICAL_HYBRID", "단일", 510, 280, 10),
            ("수리검 던지기", ["수리검던지기"], "PHYSICAL_HYBRID", "범위", 590, 280, 4),
            ("연", ["연"], "HACK", "단일", 632, 230, 11),
            ("화간접무", ["화간접무"], "HACK", "범위", 635, 280, 4),
        ],
    },
    "아나이스": {
        "defaultType": "MATK",
        "skills": [
            ("크리스탈 스플린터", ["크리스탈스플린터"], "MATK", "단일", 530, 240, 10),
            ("체인 라이트닝", ["체인라이트닝"], "MATK", "단일", 450, 280, 10),
            ("화이어 블래스트", ["화이어블래스트"], "MATK", "범위", 350, 400, 4),
            ("디토네이트", ["디토네이트"], "MATK", "범위", 407, 330, 4),
            ("데스 모먼트", ["데스모먼트"], "MATK", "단일", 650, 350, 11),
            ("저지먼트 스핀", ["저지먼트스핀"], "MATK", "범위", 618, 280, 5),
            ("디소넌스", ["디소넌스"], "MR", "단일", 460, 250, 11),
            ("카코포니", ["카코포니"], "MR", "범위", 446, 278, 5),
        ],
    },
    "클로에": {
        "defaultType": "MATK",
        "skills": [
            ("파이어 애로우", ["파이어애로우"], "MATK", "단일", 415, 270, 10),
            ("아이스 미사일", ["아이스미사일"], "MATK", "단일", 415, 270, 10),
            ("레이디얼 썬더", ["레이디얼썬더"], "MATK", "범위", 468, 300, 4),
            ("메가 블레이즈", ["메가블레이즈"], "MATK", "범위", 543, 250, 4),
            ("스노우 플레이크", ["스노우플레이크"], "MATK", "범위", 543, 250, 4),
            ("메테오 스트라이크", ["메테오스트라이크"], "MATK", "범위", 1200, 200, 6),
        ],
    },
    "벤야": {
        "defaultType": "MR",
        "skills": [
            ("미티어 소울", ["미티어소울"], "MR", "단일", 579, 230, 10),
            ("스페이스 커팅", ["스페이스커팅"], "MR", "범위", 645, 230, 4),
            ("어스퀘이크", ["어스퀘이크"], "MR", "범위", 624, 250, 5),
            ("폴 해머", ["폴해머"], "MR", "범위", 686, 250, 4),
            ("샤프 헬 파이어", ["샤프헬파이어"], "HACK", "단일", 513, 230, 10),
            ("길로틴", ["길로틴"], "HACK", "범위", 541, 250, 4),
            ("소울 스크림", ["소울스크림"], "HACK", "범위", 541, 250, 4),
        ],
    },
    "이솔렛": {
        "defaultType": "HACK",
        "skills": [
            ("연", ["연"], "HACK", "단일", 561, 250, 11),
            ("윈드커터", ["윈드커터"], "HACK", "단일", 511, 270, 10),
            ("스톰 블레이드", ["스톰블레이드"], "HACK", "단일", 400, 370, 14),
            ("원형베기", ["원형베기"], "HACK", "범위", 644, 230, 4),
            ("윈드 스피어", ["윈드스피어"], "HACK", "범위", 445, 330, 4),
            ("글로리아", ["글로리아"], "MR", "단일", 466, 280, 10),
            ("선버스트", ["선버스트"], "MR", "범위", 490, 260, 4),
            ("홀리 라이트", ["홀리라이트"], "MR", "범위", 490, 260, 4),
            ("디바인 피어스", ["디바인피어스"], "MR", "범위", 430, 295, 4),
        ],
    },
    "로아미니": {
        "defaultType": "MATK",
        "skills": [
            ("커스 버스트", ["커스버스트"], "MATK", "단일", 457, 260, 10),
            ("원한", ["원한"], "MATK", "단일", 435, 260, 10),
            ("커스 익스플로젼", ["커스익스플로젼", "커스익스플로전"], "MATK", "범위", 569, 235, 4),
            ("커스 스피어", ["커스스피어"], "MATK", "범위", 569, 235, 4),
            ("맹독", ["맹독"], "MATK", "범위", 569, 235, 4),
        ],
    },
    "녹턴": {
        "defaultType": "STAB",
        "skills": [
            ("버스터 런처", ["버스터런처"], "STAB", "단일", 396, 320, 10),
            ("플레임 런처", ["플레임런처"], "STAB", "단일", 340, 350, 10),
            ("라이트닝 빅뱅", ["라이트닝빅뱅"], "STAB", "범위", 500, 300, 4),
            ("퀀텀 뉴클리어", ["퀀텀뉴클리어"], "STAB", "범위", 450, 350, 8),
            ("클러스터 로켓", ["클러스터로켓"], "STAB", "범위", 400, 370, 6),
        ],
    },
    "리체": {
        "defaultType": "HACK",
        "skills": [
            ("알레그로", ["알레그로"], "HACK", "단일", 525, 250, 10),
            ("알레그레토 (연격)", ["알레그레토"], "HACK", "단일", 525, 250, 12),
            ("알레그로 디 몰토", ["알레그로디몰토"], "HACK", "단일", 524, 230, 12),
            ("몰리네토 포텐테", ["몰리네토포텐테"], "HACK", "범위", 664, 250, 4),
            ("몰리네토", ["몰리네토"], "HACK", "범위", 523, 250, 4),
            ("압살", ["압살"], "HACK", "범위", 533, 250, 5),
            ("폭기", ["폭기"], "HACK", "범위", 760, 250, 4),
        ],
    },
    "예프넨": {
        "defaultType": "HACK",
        "skills": [
            ("연 ∙ 파이크", ["연파이크"], "HACK", "단일", 435, 360, 10),
            ("연 ∙ 액스", ["연액스"], "HACK", "단일", 445, 300, 13),
            ("연", ["연"], "HACK", "단일", 381, 300, 11),
            ("슬레이 ∙ 파이크", ["슬레이파이크"], "HACK", "단일", 850, 300, 10),
            ("폭 ∙ 액스", ["폭액스"], "HACK", "범위", 518, 300, 6),
            ("폭", ["폭"], "HACK", "범위", 454, 300, 5),
            ("크래시", ["크래시"], "HACK", "범위", 675, 300, 6),
            ("크래시 ∙ 파이크", ["크래시파이크"], "HACK", "범위", 620, 350, 4),
        ],
    },
}


def norm(s: str) -> str:
    s = re.sub(r"\(極\)|\(극\)|\[[^\]]*\]", "", str(s or ""))
    return re.sub(r"[\s∙·\-()]+", "", s).lower()


def parse_first_num(txt: str) -> float | None:
    s = str(txt or "").replace(",", "")
    m = re.search(r"\d+(?:\.\d+)?", s)
    return float(m.group(0)) if m else None


def parse_hits(txt: str) -> int | None:
    nums = [int(x) for x in re.findall(r"\d+", str(txt or ""))]
    if not nums:
        return None
    return max(nums) if len(nums) > 1 else nums[0]


def extract_from_skill_obj(sk_obj: dict) -> dict | None:
    tables = sk_obj.get("tables") or []
    if not tables or not isinstance(tables[0], dict):
        return None
    tbl = tables[0]
    headers = [str(h or "") for h in (tbl.get("headers") or [])]
    rows = tbl.get("rows") or []
    if not headers or not rows:
        return None

    idx_pow = idx_hit = idx_crit = idx_delay = -1
    for i, h in enumerate(headers):
        hc = re.sub(r"\s+", "", h)
        if idx_pow < 0 and ("위력" in hc or "공격력" in hc):
            idx_pow = i
        elif idx_hit < 0 and ("타격횟수" in hc or "타수" in hc):
            idx_hit = i
        elif idx_crit < 0 and "크리티컬배율" in hc:
            idx_crit = i
        elif idx_delay < 0 and "중딜레이" in hc:
            idx_delay = i

    if idx_pow < 0:
        return None

    # Find Lv.10 row or fallback to last valid row
    target_cells = None
    for row in reversed(rows):
        cells = row.get("cells") if isinstance(row, dict) else (row if isinstance(row, list) else [])
        if not cells:
            continue
        if target_cells is None:
            target_cells = cells
        c0 = re.sub(r"\s+", "", str(cells[0]))
        if c0 in ("10", "Lv.10", "Lv10", "10레벨", "극한10"):
            target_cells = cells
            break

    if not target_cells:
        return None

    out = {}
    if 0 <= idx_pow < len(target_cells):
        v = parse_first_num(target_cells[idx_pow])
        if v is not None and v > 0:
            out["skillPct"] = int(v) if v.is_integer() else round(v, 2)
    if 0 <= idx_hit < len(target_cells):
        h = parse_hits(target_cells[idx_hit])
        if h is not None and h > 0:
            out["hits"] = h
    if 0 <= idx_crit < len(target_cells):
        c = parse_first_num(target_cells[idx_crit])
        if c is not None and c > 0:
            out["critPct"] = int(c) if c.is_integer() else round(c, 2)
    if 0 <= idx_delay < len(target_cells):
        d = parse_first_num(target_cells[idx_delay])
        if d is not None and d >= 0:
            out["midDelay"] = round(d, 3)

    return out if out else None


def find_skill_in_char(char_skills: list, keywords: list) -> dict | None:
    want_yeon = "연격" in keywords
    main_keys = [norm(k) for k in keywords if k != "연격"]
    best = None
    for sk in char_skills:
        raw_name = str(sk.get("name") or sk.get("skillName") or "")
        n_name = norm(raw_name)
        has_yeon = "연격" in raw_name
        if want_yeon != has_yeon:
            continue
        for mk in main_keys:
            if n_name == mk:
                return sk
            if mk in n_name and best is None:
                best = sk
    return best


def main() -> int:
    if not CALC_DAMAGE_PATH.exists():
        print(f"ERROR: {CALC_DAMAGE_PATH} 없음", file=sys.stderr)
        return 1

    calc_dmg = json.loads(CALC_DAMAGE_PATH.read_text(encoding="utf-8"))
    info_skills = json.loads(INFO_SKILLS_PATH.read_text(encoding="utf-8")) if INFO_SKILLS_PATH.exists() else []
    info_by_char = {str(c.get("charName", "")).strip(): (c.get("skills") or []) for c in info_skills}

    # 1) Add MBLADE calcType right after PHYSICAL_HYBRID
    calc_types = calc_dmg.get("calcTypes") or []
    if not any(t.get("id") == "MBLADE" for t in calc_types):
        insert_at = next((i + 1 for i, t in enumerate(calc_types) if t.get("id") == "PHYSICAL_HYBRID"), len(calc_types))
        calc_types.insert(insert_at, MBLADE_CALC_TYPE)
        calc_dmg["calcTypes"] = calc_types

    # 2) Fix passives (judgement -> critPct, sniper label)
    for pm in calc_dmg.get("passives") or []:
        if pm.get("id") == "judgement":
            pm["targetField"] = "critPct"
        elif pm.get("id") == "sniper":
            pm["name"] = "저격 연마 (Lv 1~5 기본 / Lv 6~10 연마 강화)"

    # 3) Sync 19 characters skills from info-skills.json with v9.22 fallbacks
    parsed_cnt = 0
    fallback_cnt = 0
    total_skills = 0

    for ch in calc_dmg.get("characters") or []:
        cname = ch.get("name", "")
        spec = CURATED_SKILLS.get(cname)
        if not spec:
            continue
        ch["defaultType"] = spec["defaultType"]
        raw_char_skills = info_by_char.get(cname, [])
        new_skills = []
        for disp_name, keywords, ctype, role, fb_pow, fb_crit, fb_hits in spec["skills"]:
            total_skills += 1
            matched_obj = find_skill_in_char(raw_char_skills, keywords)
            extracted = extract_from_skill_obj(matched_obj) if matched_obj else None
            if extracted and "skillPct" in extracted:
                parsed_cnt += 1
                entry = {
                    "name": disp_name,
                    "calcType": ctype,
                    "role": role,
                    "skillPct": extracted.get("skillPct", fb_pow),
                    "critPct": extracted.get("critPct", fb_crit),
                    "hits": extracted.get("hits", fb_hits),
                }
                if "midDelay" in extracted:
                    entry["midDelay"] = extracted["midDelay"]
            else:
                fallback_cnt += 1
                entry = {
                    "name": disp_name,
                    "calcType": ctype,
                    "role": role,
                    "skillPct": fb_pow,
                    "critPct": fb_crit,
                    "hits": fb_hits,
                }
            new_skills.append(entry)
        ch["skills"] = new_skills

    CALC_DAMAGE_PATH.write_text(json.dumps(calc_dmg, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

    # 4) Update sync_data_js.py calcTypes check (5 -> 6)
    if SYNC_DATA_JS_PATH.exists():
        sync_src = SYNC_DATA_JS_PATH.read_text(encoding="utf-8")
        if 'len(calc_damage.get("calcTypes", [])) != 5' in sync_src:
            sync_src = sync_src.replace(
                'len(calc_damage.get("calcTypes", [])) != 5',
                'len(calc_damage.get("calcTypes", [])) != 6',
            ).replace(
                'calcTypes must have length 5',
                'calcTypes must have length 6',
            )
            SYNC_DATA_JS_PATH.write_text(sync_src, encoding="utf-8")
            print("OK: scripts/sync_data_js.py calcTypes 길이 검사 5 -> 6 갱신")

    print(
        f"OK: data/calc-damage.json 19캐릭터 동기화 완료 "
        f"(총 {total_skills}스킬 | info-skills 실파싱 {parsed_cnt}건 / v9.22 확정 폴백 {fallback_cnt}건 | calcTypes={len(calc_dmg['calcTypes'])})"
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())