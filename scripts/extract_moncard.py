#!/usr/bin/env python3
"""Extract local screenshots & structured crafting data from 3 MagicWeaver Monster Card HTML posts.

Extracts ONLY real content images (txc-image skipping index 0 repeated signature)
and comment proof images (thumb_info). Strictly skips cafe-banner__image and thumb_img.
"""

from __future__ import annotations

import argparse
import base64
import json
import re
import unicodedata
from pathlib import Path

ROOT_DIR = Path(__file__).resolve().parent.parent
DATA_DIR = ROOT_DIR / "data"
OUT_IMG_DIR = ROOT_DIR / "assets" / "images" / "moncard"


def find_file(downloads: Path, keyword: str) -> Path | None:
    for p in sorted(downloads.glob("*.html")):
        if keyword in unicodedata.normalize("NFC", p.name):
            return p
    return None


def extract_tagged_images(html_text: str, target_class: str) -> list[tuple[str, bytes]]:
    found = []
    for m in re.finditer(r"<img\b[^>]*>", html_text, re.I):
        tag = m.group(0)
        cls_m = re.search(r'class=["\']?([^"\'>\s]+)', tag)
        cls = cls_m.group(1) if cls_m else ""
        if cls != target_class:
            continue
        b64_m = re.search(r"data:image/([a-zA-Z0-9+.-]+);base64,([A-Za-z0-9+/=]+)", tag)
        if not b64_m:
            continue
        fmt = b64_m.group(1).lower()
        ext = "jpg" if fmt in ("jpeg", "jpg") else ("png" if fmt == "png" else fmt)
        found.append((ext, base64.b64decode(b64_m.group(2))))
    return found


def save_img(pair: tuple[str, bytes], stem: str) -> str:
    OUT_IMG_DIR.mkdir(parents=True, exist_ok=True)
    ext, data = pair
    fname = f"{stem}.{ext}"
    (OUT_IMG_DIR / fname).write_bytes(data)
    return f"moncard/{fname}"


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--downloads-dir", default="/Users/bokim/Downloads")
    args = parser.parse_args()
    downloads = Path(args.downloads_dir)

    f_cat = find_file(downloads, "조합냥이 만들기")
    f_gold = find_file(downloads, "11랭 금카 3특정속성")
    f_reroll = find_file(downloads, "11랭 금카 재뽑")

    if not (f_cat and f_gold and f_reroll):
        missing = [k for k, f in [("조합냥이 만들기", f_cat), ("11랭 금카 3특정속성", f_gold), ("11랭 금카 재뽑", f_reroll)] if not f]
        raise SystemExit(f"ERROR: Missing Monster Card HTML snapshots: {missing}")

    img_map: dict[str, str] = {}

    # 1. 조합냥이 만들기 (txc-image[1..4])
    cat_txc = extract_tagged_images(f_cat.read_text(encoding="utf-8", errors="ignore"), "txc-image")
    for idx, stem in [(1, "cat_01_preview"), (2, "cat_02_dungeon"), (3, "cat_03_floor9_cards"), (4, "cat_04_summon")]:
        if idx < len(cat_txc):
            img_map[stem] = save_img(cat_txc[idx], stem)

    # 2. 11랭 금카 (txc-image[1..6] + thumb_info[0..2])
    gold_html = f_gold.read_text(encoding="utf-8", errors="ignore")
    gold_txc = extract_tagged_images(gold_html, "txc-image")
    gold_proof = extract_tagged_images(gold_html, "thumb_info")
    for idx, stem in [
        (1, "gold_01_encyclopedia"),
        (2, "gold_02_stars"),
        (3, "gold_03_inherit"),
        (4, "gold_04_bomberman1"),
        (5, "gold_05_bomberman2"),
        (6, "gold_06_growth"),
    ]:
        if idx < len(gold_txc):
            img_map[stem] = save_img(gold_txc[idx], stem)
    for idx, stem in [(0, "gold_07_proof_26tries"), (1, "gold_08_proof_result"), (2, "gold_09_proof_lv10")]:
        if idx < len(gold_proof):
            img_map[stem] = save_img(gold_proof[idx], stem)

    # 3. 11랭 금카 재뽑 (txc-image[1..6] + thumb_info[0..1])
    rr_html = f_reroll.read_text(encoding="utf-8", errors="ignore")
    rr_txc = extract_tagged_images(rr_html, "txc-image")
    rr_proof = extract_tagged_images(rr_html, "thumb_info")
    for idx, stem in [
        (1, "reroll_01_stone"),
        (2, "reroll_02_lowstat"),
        (3, "reroll_03_bomberman"),
        (4, "reroll_04_combine1"),
        (5, "reroll_05_combine2"),
        (6, "reroll_06_lv10_result"),
    ]:
        if idx < len(rr_txc):
            img_map[stem] = save_img(rr_txc[idx], stem)
    for idx, stem in [(0, "reroll_07_retry"), (1, "reroll_08_ss_tip")]:
        if idx < len(rr_proof):
            img_map[stem] = save_img(rr_proof[idx], stem)

    def img_entry(stem: str, caption: str) -> dict:
        return {"src": img_map.get(stem, ""), "caption": caption}

    data = {
        "schemaVersion": 1,
        "updatedAt": "2026-12-22",
        "sourceCredit": "매직위버 [네냐플]루시엘 (2025.06.16~17 공략 기반 재구성)",
        "elements": [
            {"id": "water", "label": "수속성", "skillLabel": "3수속성", "cardName": "아이스젤리삐", "rank": "7랭크", "color": "#38bdf8"},
            {"id": "earth", "label": "토속성", "skillLabel": "3토속성", "cardName": "펌프킨", "rank": "7랭크", "color": "#d97706"},
            {"id": "fire", "label": "화속성", "skillLabel": "3화속성", "cardName": "마그마버블", "rank": "7랭크", "color": "#ef4444"},
            {"id": "lightning", "label": "뢰속성", "skillLabel": "3뢰속성", "cardName": "아지다하카", "rank": "7랭크", "color": "#eab308"},
            {"id": "wind", "label": "풍속성", "skillLabel": "3풍속성", "cardName": "스키아", "rank": "7랭크", "color": "#10b981"},
            {"id": "dark", "label": "암속성", "skillLabel": "3암속성", "cardName": "데블나이트", "rank": "7랭크", "color": "#8b5cf6"},
            {"id": "light", "label": "명속성", "skillLabel": "3명속성", "cardName": "뚜뚜 퀸", "rank": "8랭크", "color": "#f59e0b"},
        ],
        "cpMaterials": {
            "cat": [
                {"id": "cp_cat_nancy", "rank": "도감", "name": "고양이 낭자", "skill": "재료 베이스 (소환 1시드)", "optional": False},
                {"id": "cp_cat_golem", "rank": "9랭", "name": "골렘코만도", "skill": "1성장의보람", "optional": False},
                {"id": "cp_cat_wildback", "rank": "9랭", "name": "와일드백", "skill": "1카드조합달인", "optional": False},
                {"id": "cp_cat_scoop", "rank": "9랭", "name": "스쿠프", "skill": "1부전자전", "optional": False},
                {"id": "cp_cat_wicked", "rank": "9랭", "name": "위키드", "skill": "1도감박사", "optional": False},
                {"id": "cp_cat_yasik", "rank": "9랭", "name": "야식령", "skill": "1카드뽑기달인 (권장)", "optional": True},
            ],
            "gold11": [
                {"id": "cp_g_kelid", "rank": "11랭", "name": "켈리드", "skill": "2식탐", "optional": False},
                {"id": "cp_g_kasad", "rank": "11랭", "name": "카사드", "skill": "4이속", "optional": False},
                {"id": "cp_g_fade", "rank": "11랭", "name": "페이드", "skill": "4전준", "optional": False},
                {"id": "cp_g_nyx", "rank": "10랭", "name": "닉스", "skill": "4레어", "optional": False},
                {"id": "cp_g_hand", "rank": "8랭", "name": "핸드", "skill": "3약포", "optional": False},
                {"id": "cp_g_trump", "rank": "8랭", "name": "트럼프돌", "skill": "3최후", "optional": False},
                {"id": "cp_g_hadong", "rank": "9랭", "name": "하동", "skill": "3호기심", "optional": False},
                {"id": "cp_g_el", "rank": "{EL_RANK}", "name": "{EL_CARD}", "skill": "{EL_SKILL}", "optional": False},
                {"id": "cp_g_bomberman", "rank": "9랭", "name": "봄버맨", "skill": "스킬 없음 (부전자전/재뽑용)", "optional": False},
            ],
        },
        "stages": [
            {
                "id": "stage_cat",
                "num": 1,
                "title": "조합냥이 만들기",
                "subtitle": "메인 카드 제작 전 시드를 아껴주는 은카드 5스킬 조합 전용 카드 제작",
                "badge": "선행 필수",
                "steps": [
                    {
                        "id": "cat_step_1",
                        "title": "루모리 몬스터카드 던전 9층 이동 & CP 채우기",
                        "equipAlert": {"type": "info", "text": "조합 비용 1시드 · 야식령(1카드뽑기달인)은 선택이지만 권장합니다."},
                        "body": "루모리 몬스터카드 던전 9층에서 골렘코만도·와일드백·스쿠프·위키드·야식령을 사냥해 CP를 가득 채운 뒤, 카드 도감에서 고양이 낭자 CP를 채워 소환합니다(CP 1시드 + 뽑기 1시드).",
                        "images": [
                            img_entry("cat_01_preview", "완성된 은카드 조합냥이 예시"),
                            img_entry("cat_02_dungeon", "루모리 몬스터카드 던전 이동 위치"),
                            img_entry("cat_03_floor9_cards", "던전 9층 사냥 · CP 채울 5종 카드"),
                            img_entry("cat_04_summon", "카드 도감 고양이 낭자 CP 채우기 · 소환"),
                        ],
                        "recipes": [],
                    },
                    {
                        "id": "cat_step_2",
                        "title": "고양이 낭자 5스킬 순차 조합 (회당 1시드)",
                        "equipAlert": {"type": "info", "text": "서브 카드는 등급 무관! 물음표(?) 옵션은 아무거나 상관없습니다."},
                        "body": "동카드 고양이 낭자를 메인으로 두고 9층 5종 카드를 하나씩 서브로 등록해 조합하면 최종 은카드 조합냥이(5스킬)가 완성됩니다.",
                        "images": [],
                        "recipes": [
                            {
                                "id": "rec_cat_1",
                                "label": "1차 조합",
                                "main": {"grade": "동", "name": "고양이 낭자", "skills": ["1명속성", "1명속성공격", "2이속", "1레어"]},
                                "sub": {"grade": "무관", "name": "골렘코만도", "skills": ["1성장의보람"]},
                                "result": {"grade": "동", "name": "고양이 낭자", "skills": ["1성장의보람", "?", "?", "?"]},
                                "totalPool": 5, "keepCount": 1, "pickCount": 4, "costSeed": 1,
                            },
                            {
                                "id": "rec_cat_2",
                                "label": "2차 조합",
                                "main": {"grade": "동", "name": "고양이 낭자", "skills": ["1성장의보람", "?", "?", "?"]},
                                "sub": {"grade": "무관", "name": "와일드백", "skills": ["1카드조합달인"]},
                                "result": {"grade": "동", "name": "고양이 낭자", "skills": ["1성장의보람", "1카드조합달인", "?", "?"]},
                                "totalPool": 5, "keepCount": 2, "pickCount": 4, "costSeed": 1,
                            },
                            {
                                "id": "rec_cat_3",
                                "label": "3차 조합",
                                "main": {"grade": "동", "name": "고양이 낭자", "skills": ["1성장의보람", "1카드조합달인", "?", "?"]},
                                "sub": {"grade": "무관", "name": "스쿠프", "skills": ["1부전자전"]},
                                "result": {"grade": "동", "name": "고양이 낭자", "skills": ["1성장의보람", "1카드조합달인", "1부전자전", "?"]},
                                "totalPool": 5, "keepCount": 3, "pickCount": 4, "costSeed": 1,
                            },
                            {
                                "id": "rec_cat_4",
                                "label": "4차 조합",
                                "main": {"grade": "동", "name": "고양이 낭자", "skills": ["1성장의보람", "1카드조합달인", "1부전자전", "?"]},
                                "sub": {"grade": "무관", "name": "위키드", "skills": ["1도감박사"]},
                                "result": {"grade": "동", "name": "고양이 낭자", "skills": ["1성장의보람", "1카드조합달인", "1부전자전", "1도감박사"]},
                                "totalPool": 5, "keepCount": 4, "pickCount": 4, "costSeed": 1,
                            },
                            {
                                "id": "rec_cat_5",
                                "label": "5차 (완성)",
                                "main": {"grade": "동", "name": "고양이 낭자", "skills": ["1성장의보람", "1카드조합달인", "1부전자전", "1도감박사"]},
                                "sub": {"grade": "무관", "name": "야식령", "skills": ["1카드뽑기달인"]},
                                "result": {"grade": "은", "name": "조합냥이 (완성)", "skills": ["1성장의보람", "1카드조합달인", "1부전자전", "1도감박사", "1카드뽑기달인"]},
                                "totalPool": 5, "keepCount": 5, "pickCount": 5, "costSeed": 1,
                            },
                        ],
                    },
                ],
                "proofGallery": [],
            },
            {
                "id": "stage_gold11",
                "num": 2,
                "title": "11랭 금카 루미너스 (8스킬)",
                "subtitle": "{EL_SKILL} + 3호기심 · 3약포 · 3최후 · 2식탐 · 4이속 · 4전준 · 4레어",
                "badge": "핵심 제작",
                "steps": [
                    {
                        "id": "gold_step_1",
                        "title": "1랭 4스킬 동카드 젤리삐 만들기 (회당 1,000시드)",
                        "equipAlert": {"type": "unequip", "text": "⚠️ 이 단계에서는 조합냥이를 벗어주세요! (저렴한 동카드 조합 유지)"},
                        "body": "회당 1,000시드로 매우 저렴합니다. 아래 순서대로 켈리드·카사드·페이드·닉스 스킬을 1랭 동카드 젤리삐에 모두 모읍니다.",
                        "images": [],
                        "recipes": [
                            {
                                "id": "rec_jelly_1",
                                "label": "1차",
                                "main": {"grade": "동", "name": "1랭 젤리삐", "skills": ["기본"]},
                                "sub": {"grade": "동", "name": "11랭 켈리드", "skills": ["2식탐"]},
                                "result": {"grade": "동", "name": "1랭 젤리삐", "skills": ["2식탐", "?", "?", "?"]},
                                "totalPool": 8, "keepCount": 1, "pickCount": 4, "costSeed": 1000,
                            },
                            {
                                "id": "rec_jelly_2",
                                "label": "2차",
                                "main": {"grade": "동", "name": "1랭 젤리삐", "skills": ["2식탐", "?", "?", "?"]},
                                "sub": {"grade": "동", "name": "11랭 카사드", "skills": ["4이속"]},
                                "result": {"grade": "동", "name": "1랭 젤리삐", "skills": ["2식탐", "4이속", "?", "?"]},
                                "totalPool": 8, "keepCount": 2, "pickCount": 4, "costSeed": 1000,
                            },
                            {
                                "id": "rec_jelly_3",
                                "label": "3차",
                                "main": {"grade": "동", "name": "1랭 젤리삐", "skills": ["2식탐", "4이속", "?", "?"]},
                                "sub": {"grade": "동", "name": "11랭 페이드", "skills": ["4전준"]},
                                "result": {"grade": "동", "name": "1랭 젤리삐", "skills": ["2식탐", "4이속", "4전준", "?"]},
                                "totalPool": 8, "keepCount": 3, "pickCount": 4, "costSeed": 1000,
                            },
                            {
                                "id": "rec_jelly_4",
                                "label": "4차 (완성)",
                                "main": {"grade": "동", "name": "1랭 젤리삐", "skills": ["2식탐", "4이속", "4전준", "?"]},
                                "sub": {"grade": "동", "name": "10랭 닉스", "skills": ["4레어"]},
                                "result": {"grade": "동", "name": "1랭 젤리삐 (완성)", "skills": ["2식탐", "4이속", "4전준", "4레어"]},
                                "totalPool": 8, "keepCount": 4, "pickCount": 4, "costSeed": 1000,
                            },
                        ],
                    },
                    {
                        "id": "gold_step_2",
                        "title": "11랭 4스킬 동카드 루미너스 만들기 (회당 100만 시드)",
                        "equipAlert": {"type": "unequip", "text": "⚠️ 이 단계에서도 조합냥이를 벗어주세요! 확률이 높은 순서대로 진행해야 시드를 아낍니다."},
                        "body": "선택하신 {EL_CARD}({EL_SKILL}) → 핸드(3약포) → 트럼프돌(3최후) → 하동(3호기심) 순서로 조합합니다.",
                        "images": [],
                        "recipes": [
                            {
                                "id": "rec_lum_1",
                                "label": "1차 · 50%",
                                "main": {"grade": "동", "name": "11랭 루미너스", "skills": ["기본 4스킬"]},
                                "sub": {"grade": "동", "name": "{EL_RANK} {EL_CARD}", "skills": ["{EL_SKILL}"]},
                                "result": {"grade": "동", "name": "11랭 루미너스", "skills": ["{EL_SKILL}", "?", "?", "?"]},
                                "totalPool": 8, "keepCount": 1, "pickCount": 4, "costSeed": 1000000,
                            },
                            {
                                "id": "rec_lum_2",
                                "label": "2차 · 3/14",
                                "main": {"grade": "동", "name": "11랭 루미너스", "skills": ["{EL_SKILL}", "?", "?", "?"]},
                                "sub": {"grade": "동", "name": "8랭 핸드", "skills": ["3약포"]},
                                "result": {"grade": "동", "name": "11랭 루미너스", "skills": ["{EL_SKILL}", "3약포", "?", "?"]},
                                "totalPool": 8, "keepCount": 2, "pickCount": 4, "costSeed": 1000000,
                            },
                            {
                                "id": "rec_lum_3",
                                "label": "3차 · 4/35",
                                "main": {"grade": "동", "name": "11랭 루미너스", "skills": ["{EL_SKILL}", "3약포", "?", "?"]},
                                "sub": {"grade": "동", "name": "8랭 트럼프돌", "skills": ["3최후"]},
                                "result": {"grade": "동", "name": "11랭 루미너스", "skills": ["{EL_SKILL}", "3약포", "3최후", "?"]},
                                "totalPool": 7, "keepCount": 3, "pickCount": 4, "costSeed": 1000000,
                            },
                            {
                                "id": "rec_lum_4",
                                "label": "4차 · 20%",
                                "main": {"grade": "동", "name": "11랭 루미너스", "skills": ["{EL_SKILL}", "3약포", "3최후", "?"]},
                                "sub": {"grade": "동", "name": "9랭 하동", "skills": ["3호기심"]},
                                "result": {"grade": "동", "name": "11랭 루미너스 (재료 완성)", "skills": ["{EL_SKILL}", "3약포", "3최후", "3호기심"]},
                                "totalPool": 5, "keepCount": 4, "pickCount": 4, "costSeed": 1000000,
                            },
                        ],
                    },
                    {
                        "id": "gold_step_3",
                        "title": "최종 조합 전 금카드 확률 보정 3종 챙기기",
                        "equipAlert": {"type": "equip", "text": "✅ 금카드 봄버맨 뽑기 & 1랭 금카 젤리삐 조합 시 조합냥이를 장착하세요!"},
                        "body": "1) 도감박사: 우측 상단 금·은·동 별 등록 확인 / 2) 부전자전: 1랭 동카드 젤리삐 + 9랭 봄버맨 = 1랭 금카 젤리삐(+3% 보정, 동카는 +1%) / 3) 성장의 보람: 완성된 1랭 젤리삐를 장착해 Lv.10까지 육성",
                        "images": [
                            img_entry("gold_01_encyclopedia", "도감박사 스킬 옵션"),
                            img_entry("gold_02_stars", "카드 우측 상단 금·은·동 별 등록 확인"),
                            img_entry("gold_03_inherit", "부전자전 스킬 옵션 (+1% / +3%)"),
                            img_entry("gold_04_bomberman1", "9랭크 봄버맨 준비"),
                            img_entry("gold_05_bomberman2", "1랭 금카드 젤리삐 조합 예시"),
                            img_entry("gold_06_growth", "성장의 보람 스킬 옵션 (Lv.10 육성)"),
                        ],
                        "recipes": [
                            {
                                "id": "rec_gold_jelly",
                                "label": "금카 보정용",
                                "main": {"grade": "동", "name": "1랭 젤리삐", "skills": ["2식탐", "4이속", "4전준", "4레어"]},
                                "sub": {"grade": "금", "name": "9랭 봄버맨", "skills": ["스킬 없음"]},
                                "result": {"grade": "금", "name": "1랭 금카 젤리삐", "skills": ["2식탐", "4이속", "4전준", "4레어"]},
                                "totalPool": 4, "keepCount": 4, "pickCount": 4, "costSeed": 300000,
                            },
                        ],
                    },
                    {
                        "id": "gold_step_4",
                        "title": "최종 11랭 금카 루미너스 조합 도전",
                        "equipAlert": {"type": "equip", "text": "✅ 반드시 [조합냥이] + 칭호 [뽑기의 신] 장착 후 최종 조합하세요!"},
                        "body": "재료 두 장을 최종 조합하면 8스킬 11랭 금카 루미너스가 완성됩니다. 실전 테스트(화속성)에서는 26번째 시도에 금카가 등장했습니다.",
                        "images": [],
                        "recipes": [
                            {
                                "id": "rec_final",
                                "label": "최종 조합",
                                "main": {"grade": "동", "name": "11랭 루미너스", "skills": ["{EL_SKILL}", "3약포", "3최후", "3호기심"]},
                                "sub": {"grade": "금", "name": "1랭 금카 젤리삐 (Lv.10)", "skills": ["2식탐", "4이속", "4전준", "4레어"]},
                                "result": {"grade": "금", "name": "11랭 금카 루미너스", "skills": ["{EL_SKILL}", "3약포", "3최후", "3호기심", "2식탐", "4이속", "4전준", "4레어"]},
                                "totalPool": 8, "keepCount": 8, "pickCount": 8, "costSeed": 1000000,
                            },
                        ],
                    },
                ],
                "proofGallery": [
                    img_entry("gold_07_proof_26tries", "화속성 실전 테스트 26트 금카 성공 인증"),
                    img_entry("gold_08_proof_result", "최종 조합 결과 카드"),
                    img_entry("gold_09_proof_lv10", "10레벨 육성 완료 스탯"),
                ],
            },
            {
                "id": "stage_reroll",
                "num": 3,
                "title": "11랭 금카 스탯 재뽑기",
                "subtitle": "능력치 강화석 비용을 아끼기 위해 회당 130만 시드로 10레벨 스탯 재도전",
                "badge": "심화 팁",
                "steps": [
                    {
                        "id": "rr_step_1",
                        "title": "언제 재뽑기할까? (10레벨 총합 70+ 기준)",
                        "equipAlert": {"type": "info", "text": "메인 카드가 금카면 결과 카드도 금카로 유지 보정됩니다. 회당 총 130만 시드(봄버맨 30만 + 조합 100만)."},
                        "body": "11랭크 금카 10레벨 기준 능력치 총합이 70 이상이면 그대로 사용해도 무방합니다. 주스탯이 아쉽다면 9랭크 봄버맨(스킬 없음)을 30만 시드로 소환한 뒤 1번 조합(100만 시드)해 스탯을 다시 굴립니다.",
                        "images": [
                            img_entry("reroll_01_stone", "몬스터카드 능력치 강화석 안내"),
                            img_entry("reroll_02_lowstat", "스탯이 아쉬운 11랭 금카 예시"),
                            img_entry("reroll_03_bomberman", "9랭크 봄버맨 CP 채우고 30만 시드 소환"),
                            img_entry("reroll_04_combine1", "메인 11랭 금카 + 서브 봄버맨 조합 (100만 시드)"),
                            img_entry("reroll_05_combine2", "금카 유지 보정 결과 확인"),
                            img_entry("reroll_06_lv10_result", "재뽑 후 10레벨 스탯 확인"),
                        ],
                        "recipes": [
                            {
                                "id": "rec_reroll",
                                "label": "회당 130만",
                                "main": {"grade": "금", "name": "11랭 금카 루미너스 (아쉬운 스탯)", "skills": ["기존 8스킬 유지"]},
                                "sub": {"grade": "무관", "name": "9랭 봄버맨 (30만)", "skills": ["스킬 없음"]},
                                "result": {"grade": "금", "name": "11랭 금카 (스탯 리롤)", "skills": ["8스킬 유지 · Lv.1 재육성"]},
                                "totalPool": 8, "keepCount": 8, "pickCount": 8, "costSeed": 1300000,
                            },
                        ],
                    },
                ],
                "proofGallery": [
                    img_entry("reroll_07_retry", "추가 재뽑 시도 결과"),
                    img_entry("reroll_08_ss_tip", "댓글 팁: 원하는 주스탯 SS랭크 뜰 때까지 재뽑 후 10레벨 육성"),
                ],
            },
        ],
    }

    (DATA_DIR / "moncard-guide.json").write_text(json.dumps(data, ensure_ascii=False, indent=2), encoding="utf-8")
    total_kb = sum((OUT_IMG_DIR / Path(v).name).stat().st_size for v in img_map.values()) // 1024
    print(f"OK: Extracted {len(img_map)} Monster Card images ({total_kb} KB) -> data/moncard-guide.json")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
