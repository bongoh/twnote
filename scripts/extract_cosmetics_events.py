#!/usr/bin/env python3
"""Extract local self-hosted images & JSON datasets from saved TalesDB HTML snapshots.

Reads 5 SingleFile HTML snapshots from --downloads-dir (default: /Users/bokim/Downloads):
  - 아바타 DB -> assets/images/avatar/ + data/cosmetics.json (avatar)
  - 확장 무기 DB -> assets/images/ext_weapon/ + data/cosmetics.json (ext_weapon)
  - 헤어 DB -> assets/images/hair/ + data/cosmetics.json (hair)
  - 이벤트 달력 -> assets/images/events/ + data/events-updates.json
  - 아바타 시뮬레이터 -> assets/images/avatar_sim/ + data/avatar-sim-manifest.json

100% Python stdlib, zero external CDN URLs written into any image field.
Supports --scan-assets and --merge-json <path> for ongoing self-hosted updates.
"""

from __future__ import annotations

import argparse
import base64
import glob
import html as html_lib
import json
import os
import re
import sys
import unicodedata
from datetime import datetime
from pathlib import Path

ROOT_DIR = Path(__file__).resolve().parent.parent
DATA_DIR = ROOT_DIR / "data"
IMG_DIR = ROOT_DIR / "assets" / "images"

CHARACTER_LIST = [
    ("0_Lucian", "루시안"),
    ("1_Boris", "보리스"),
    ("2_Maximin", "막시민"),
    ("3_Sivelin", "시벨린"),
    ("4_Josua", "조슈아"),
    ("5_Lanziee", "란지에"),
    ("6_Isaac", "이자크"),
    ("7_Mila", "밀라"),
    ("8_Tichiel", "티치엘"),
    ("9_Ispin", "이스핀"),
    ("10_Nayatrei", "나야트레이"),
    ("11_Anais", "아나이스"),
    ("12_Cloe", "클로에"),
    ("13_Benya", "벤야"),
    ("14_Isolet", "이솔렛"),
    ("15_Roamini", "로아미니"),
    ("16_Nocturne", "녹턴"),
    ("17_Rice", "리체"),
    ("18_Yevgnen", "예프넨"),
]

CHAR_NAME_TO_ID = {name: cid for cid, name in CHARACTER_LIST}

WEAPON_TYPES = [
    "단검", "세검", "장검", "대검", "단도", "평도", "태도", "창",
    "봉", "채찍", "카라", "클로", "스몰소드", "플레일", "도끼", "스태프",
    "로드", "메이스", "완드", "건", "셉터", "핸드벨", "물리검", "마법검",
    "사이드", "해머", "토템", "핸드런처", "물리총", "마법총", "아밍소드", "소드셰이프",
]

WEAPON_CHAR_MAP = {
    "단검": ["나야트레이", "막시민", "루시안"],
    "세검": ["루시안", "이스핀"],
    "장검": ["루시안", "이스핀", "보리스"],
    "대검": ["보리스", "막시민"],
    "단도": ["나야트레이", "막시민"],
    "평도": ["보리스", "막시민"],
    "태도": ["보리스", "막시민"],
    "창": ["시벨린"],
    "봉": ["시벨린"],
    "채찍": ["밀라"],
    "카라": ["밀라"],
    "클로": ["이자크"],
    "스몰소드": ["조슈아"],
    "플레일": ["밀라"],
    "도끼": ["나야트레이"],
    "스태프": ["티치엘", "클로에", "조슈아"],
    "로드": ["티치엘", "클로에"],
    "메이스": ["티치엘"],
    "완드": ["조슈아", "클로에"],
    "건": ["란지에"],
    "셉터": ["아나이스"],
    "핸드벨": ["아나이스"],
    "물리검": ["이솔렛"],
    "마법검": ["이솔렛"],
    "사이드": ["벤야"],
    "해머": ["벤야"],
    "토템": ["로아미니"],
    "핸드런처": ["녹턴"],
    "물리총": ["란지에"],
    "마법총": ["란지에"],
    "아밍소드": ["리체"],
    "소드셰이프": ["예프넨"],
}

CHAR_WEAPON_TYPES = {}
for wt, chars in WEAPON_CHAR_MAP.items():
    for ch in chars:
        CHAR_WEAPON_TYPES.setdefault(ch, []).append(wt)

AVATAR_SLOT_TO_SIM = {
    "투구": "head",
    "머리": "hair_acc",
    "몸": "body",
    "다리": "foot",
    "효과": "back",
}

AVATAR_SLOTS = ["투구", "머리", "몸", "다리", "효과"]

DYE_PALETTE = [
    {"id": "white", "name": "퓨어 화이트", "hex": "#F5F7FA", "group": "무채색"},
    {"id": "ivory", "name": "아이보리", "hex": "#ECE5D5", "group": "무채색"},
    {"id": "silver", "name": "실버 그레이", "hex": "#B7BEC9", "group": "무채색"},
    {"id": "charcoal", "name": "차콜", "hex": "#4A505A", "group": "무채색"},
    {"id": "black", "name": "미드나잇 블랙", "hex": "#1E2128", "group": "무채색"},
    {"id": "crimson", "name": "크림슨 레드", "hex": "#C93545", "group": "레드"},
    {"id": "cherry", "name": "체리 블라썸", "hex": "#F2A7B8", "group": "핑크"},
    {"id": "rose", "name": "로즈 핑크", "hex": "#DC6B8E", "group": "핑크"},
    {"id": "coral", "name": "코랄", "hex": "#EB7B63", "group": "오렌지"},
    {"id": "apricot", "name": "살구", "hex": "#F5BA8C", "group": "오렌지"},
    {"id": "amber", "name": "앰버 골드", "hex": "#E3A639", "group": "옐로"},
    {"id": "lemon", "name": "레몬 옐로", "hex": "#F4E17D", "group": "옐로"},
    {"id": "mint", "name": "민트", "hex": "#6AC9B4", "group": "그린"},
    {"id": "emerald", "name": "에메랄드", "hex": "#2E9C74", "group": "그린"},
    {"id": "olive", "name": "올리브", "hex": "#6F8A4D", "group": "그린"},
    {"id": "sky", "name": "스카이 블루", "hex": "#6BAFE8", "group": "블루"},
    {"id": "cobalt", "name": "코발트 블루", "hex": "#3B6FD4", "group": "블루"},
    {"id": "navy", "name": "로열 네이비", "hex": "#233961", "group": "블루"},
    {"id": "lavender", "name": "라벤더", "hex": "#A993E6", "group": "퍼플"},
    {"id": "violet", "name": "바이올렛", "hex": "#7651B8", "group": "퍼플"},
    {"id": "wine", "name": "버건디 와인", "hex": "#6E2339", "group": "레드"},
    {"id": "mocha", "name": "모카 브라운", "hex": "#7B553C", "group": "브라운"},
    {"id": "camel", "name": "카멜", "hex": "#BC8E61", "group": "브라운"},
    {"id": "teal", "name": "딥 틸", "hex": "#246E78", "group": "그린"},
]

AVATAR_DEFAULT_SOURCES = [
    "화려한 아바타 모음집 (1~10회)", "화려한 아바타 모음집 (11~20회)",
    "화려한 아바타 모음집 (21~30회)", "화려한 아바타 모음집 (31~40회)",
    "화려한 아바타 모음집 (41~50회)", "화려한 아바타 모음집 (51~60회)",
    "화려한 아바타 모음집 (61~70회)", "화려한 아바타 모음집 (71~83회)",
    "스페셜 아바타 세트 상자 Vol.1", "스페셜 아바타 세트 상자 Vol.2",
    "스페셜 아바타 세트 상자 Vol.3", "스페셜 아바타 세트 상자 Vol.4",
    "스페셜 아바타 세트 상자 Vol.5", "테일즈 프리미엄 아바타 상자 Vol.1",
    "2026 트윈문 축제", "2026 메이플 스토리 M 콜라보 이벤트",
    "2026 젤리삐 우체국 이벤트", "2026 네냐플 대축제",
    "2026 블루코럴 대소동1", "2026 블루코럴 대소동2 일루미네이션",
    "2026 23주년 별조각 축제", "2025 트윈문 축제",
    "2024 던전밥 X 테일즈위버", "2024 테일즈위버 X 테일즈 오브 베스페리아",
    "2019 메이플 스토리 콜라보 이벤트", "月-아바타 교환",
]

HAIR_DEFAULT_SOURCES = [f"카리스마 헤어 {i}회차" for i in range(1, 40)]

IMG_EXTS = {".png", ".webp", ".jpg", ".jpeg", ".gif"}


def sanitize_filename(name: str, fallback: str = "item") -> str:
    s = unicodedata.normalize("NFC", html_lib.unescape(name or "")).strip()
    s = re.sub(r'[♣♠♥♦★☆]+', '', s)
    s = re.sub(r'\s+', '_', s)
    s = re.sub(r'[%#,/\\?:*"<>|]+', '', s)
    s = s.strip('._')
    return s[:64] if s else fallback


def clean_text(raw: str) -> str:
    txt = re.sub(r'<[^>]+>', ' ', raw or '')
    txt = html_lib.unescape(txt)
    return re.sub(r'\s+', ' ', txt).strip()


def save_data_url(data_url: str, out_dir: Path, stem: str) -> str:
    """Save a data:image/*;base64,... URL locally and return relative path under assets/images."""
    if not data_url or not data_url.startswith("data:image/"):
        return ""
    m = re.match(r'^data:image/([a-zA-Z0-9+.-]+);base64,([A-Za-z0-9+/=\s]+)$', data_url.strip())
    if not m:
        return ""
    fmt = m.group(1).lower()
    ext_map = {"jpeg": "jpg", "jpg": "jpg", "png": "png", "webp": "webp", "gif": "gif", "svg+xml": "svg"}
    ext = ext_map.get(fmt, "png")
    payload = base64.b64decode(m.group(2))
    out_dir.mkdir(parents=True, exist_ok=True)
    fname = f"{sanitize_filename(stem)}.{ext}"
    dest = out_dir / fname
    dest.write_bytes(payload)
    return f"{out_dir.name}/{fname}"


def find_snapshot(downloads_dir: Path, keyword: str) -> Path | None:
    if not downloads_dir.exists():
        return None
    for p in sorted(downloads_dir.glob("*.html")):
        nfc = unicodedata.normalize("NFC", p.name)
        if keyword in nfc:
            return p
    return None


def parse_source_block(src_html: str) -> tuple[str, str, int]:
    prob_m = re.search(r'<em[^>]*avatar-prob[^>]*>\s*\(?([^<)]+)\)?\s*</em>', src_html)
    prob = prob_m.group(1).strip() if prob_m else ""
    extra_m = re.search(r'외\s*(\d+)\s*곳', src_html)
    extra_cnt = int(extra_m.group(1)) if extra_m else 0
    plain = re.sub(r'<em[^>]*>.*?</em>', '', src_html, flags=re.S)
    source = clean_text(plain)
    if source == "-":
        source = ""
    return source, prob, extra_cnt


def extract_avatar_db(html_path: Path) -> tuple[list[dict], list[str]]:
    html = html_path.read_text(encoding="utf-8", errors="ignore")
    out_dir = IMG_DIR / "avatar"
    rows = re.findall(r'<tr class="equip-row avatar-row"[^>]*>.*?</tr>', html, re.S)
    items = []
    sources_seen = list(AVATAR_DEFAULT_SOURCES)
    for idx, r in enumerate(rows):
        nm_m = re.search(r'<strong>(.*?)</strong>', r, re.S)
        name = clean_text(nm_m.group(1)) if nm_m else ""
        if not name:
            continue
        img_m = re.search(r'src=["\']?(data:image/[^"\'>\s]+)', r)
        icon = save_data_url(img_m.group(1), out_dir, f"av_{idx:03d}_{name}") if img_m else ""
        slot_m = re.search(r'<td[^>]*avatar-slot[^>]*>(.*?)</td>', r, re.S)
        slot = clean_text(slot_m.group(1)) if slot_m else "기타"
        src_m = re.search(r'<td[^>]*avatar-source[^>]*>(.*?)</td>', r, re.S)
        source, prob, extra_cnt = parse_source_block(src_m.group(1) if src_m else "")
        if source and source not in sources_seen:
            sources_seen.append(source)
        items.append({
            "id": f"av_{idx + 1:04d}",
            "name": name,
            "slot": slot,
            "source": source,
            "prob": prob,
            "extraSourceCount": extra_cnt,
            "isNew": False,
            "isHidden": False,
            "icon": icon,
            "simSlot": AVATAR_SLOT_TO_SIM.get(slot, "head"),
        })
    return items, sources_seen


def extract_ext_weapon_db(html_path: Path) -> tuple[list[dict], list[str]]:
    html = html_path.read_text(encoding="utf-8", errors="ignore")
    out_dir = IMG_DIR / "ext_weapon"
    cards = re.findall(r'<button class=avatar-card[^>]*>.*?</button>', html, re.S)
    items = []
    for idx, c in enumerate(cards):
        nm_m = re.search(r'<strong>(.*?)</strong>', c, re.S)
        name = clean_text(nm_m.group(1)) if nm_m else ""
        if not name:
            continue
        wt_m = re.search(r'<em>(.*?)</em>', c, re.S)
        wtype = clean_text(wt_m.group(1)) if wt_m else "기타"
        src_m = re.search(r'<span[^>]*avatar-card-source[^>]*>(.*?)</span>', c, re.S)
        source, _, _ = parse_source_block(src_m.group(1) if src_m else "")
        img_m = re.search(r'src=["\']?(data:image/[^"\'>\s]+)', c)
        icon = save_data_url(img_m.group(1), out_dir, f"ew_{idx:03d}_{name}") if img_m else ""
        items.append({
            "id": f"ew_{idx + 1:04d}",
            "name": name,
            "weaponType": wtype,
            "characters": WEAPON_CHAR_MAP.get(wtype, [n for _, n in CHARACTER_LIST]),
            "source": source,
            "isNew": False,
            "isHidden": False,
            "icon": icon,
            "simSlot": "weapon_av",
        })
    return items, list(WEAPON_TYPES)


def extract_hair_db(html_path: Path) -> tuple[list[dict], list[str]]:
    html = html_path.read_text(encoding="utf-8", errors="ignore")
    out_dir = IMG_DIR / "hair"
    rows = re.findall(r'<tr class="equip-row avatar-row"[^>]*>.*?</tr>', html, re.S)
    items = []
    sources_seen = list(HAIR_DEFAULT_SOURCES)
    for idx, r in enumerate(rows):
        nm_m = re.search(r'<strong>(.*?)</strong>', r, re.S)
        name = clean_text(nm_m.group(1)) if nm_m else ""
        if not name:
            continue
        img_m = re.search(r'src=["\']?(data:image/[^"\'>\s]+)', r)
        icon = save_data_url(img_m.group(1), out_dir, f"hr_{len(items):03d}_{name}") if img_m else ""
        kind_m = re.search(r'<td[^>]*avatar-slot[^>]*>(.*?)</td>', r, re.S)
        kind = clean_text(kind_m.group(1)) if kind_m else "공용"
        chars_m = re.search(r'<td[^>]*avatar-chars[^>]*>(.*?)</td>', r, re.S)
        chars_txt = clean_text(chars_m.group(1)) if chars_m else "전체"
        if chars_txt == "전체" or not chars_txt:
            chars = ["전체"]
        else:
            chars = [x.strip() for x in re.split(r'[,·/]', chars_txt) if x.strip()]
        src_m = re.search(r'<td[^>]*avatar-source[^>]*>(.*?)</td>', r, re.S)
        source, prob, extra_cnt = parse_source_block(src_m.group(1) if src_m else "")
        if source and source not in sources_seen:
            sources_seen.append(source)
        items.append({
            "id": f"hr_{len(items) + 1:04d}",
            "name": name,
            "kind": kind,
            "characters": chars,
            "source": source,
            "prob": prob,
            "extraSourceCount": extra_cnt,
            "isNew": False,
            "isHidden": False,
            "icon": icon,
            "simSlot": "hair",
        })
    return items, sources_seen


def extract_events_updates(html_path: Path) -> dict:
    html = html_path.read_text(encoding="utf-8", errors="ignore")
    out_dir = IMG_DIR / "events"

    long_ids: set[str] = set()
    long_m = re.search(r'id=eventLong[^>]*>(.*?)</div>', html, re.S)
    if long_m:
        for href in re.findall(r'href=(https?://[^\s>]+)', long_m.group(1)):
            id_m = re.search(r'/(\d+)$', href)
            if id_m:
                long_ids.add(id_m.group(1))

    events: list[dict] = []
    seen_ids: set[str] = set()
    card_m = re.search(r'id=eventMonthCards[^>]*>(.*?)</div>\s*<div', html, re.S)
    card_block = card_m.group(1) if card_m else html

    for a_m in re.finditer(r'<a\b([^>]*)>(.*?)</a>', card_block, re.S):
        attrs, inner = a_m.group(1), a_m.group(2)
        if "home-event-card" not in attrs:
            continue
        href_m = re.search(r'href=["\']?(https?://[^\s"\'>]+)', attrs)
        official_url = html_lib.unescape(href_m.group(1)) if href_m else ""
        ev_id_m = re.search(r'/(\d+)$', official_url)
        ev_num = ev_id_m.group(1) if ev_id_m else str(len(events) + 1)
        if ev_num in seen_ids:
            continue
        seen_ids.add(ev_num)

        title_m = re.search(r'title="([^"]+)"', attrs)
        raw_title_attr = html_lib.unescape(title_m.group(1)) if title_m else ""
        lines = [ln.strip() for ln in raw_title_attr.splitlines() if ln.strip()]
        ev_title = lines[0] if lines else clean_text(re.search(r'<strong>(.*?)</strong>', inner, re.S).group(1))
        date_line = lines[1] if len(lines) > 1 else ""
        d_m = re.search(r'(\d{4}-\d{2}-\d{2})\s*~\s*(\d{4}-\d{2}-\d{2})', date_line)
        start_date = d_m.group(1) if d_m else "2026-12-01"
        end_date = d_m.group(2) if d_m else "2026-12-31"

        col_m = re.search(r'ev-c(\d)', inner)
        color_idx = int(col_m.group(1)) if col_m else ((len(events) % 6) + 1)

        img_m = re.search(r'src=["\']?(data:image/[^"\'>\s]+)', inner)
        banner = save_data_url(img_m.group(1), out_dir, f"ev_{ev_num}_{ev_title}") if img_m else ""

        is_long = ev_num in long_ids or (
            datetime.strptime(end_date, "%Y-%m-%d") - datetime.strptime(start_date, "%Y-%m-%d")
        ).days >= 90

        category = "상시" if is_long else ("콜라보" if "콜라보" in ev_title or "X" in ev_title else ("시즌" if "축제" in ev_title or "우체국" in ev_title else "성장·보상"))
        events.append({
            "id": f"ev_{ev_num}",
            "title": ev_title,
            "startDate": start_date,
            "endDate": end_date,
            "isLongTerm": is_long,
            "category": category,
            "colorIndex": color_idx,
            "banner": banner,
            "officialUrl": official_url,
            "summary": f"{ev_title} ({start_date} ~ {end_date}) 공식 이벤트 공지를 확인하세요.",
        })

    # Seed verified recent game patches & local DB changelog
    updates = [
        {
            "id": "upd_site_20261222",
            "kind": "site",
            "date": "2026-12-22",
            "version": "DB v2026.12.22",
            "title": "외형 DB(아바타·확장무기·헤어) · 아바타 시뮬레이터 · 이벤트 달력 · 업데이트 현황 추가",
            "isNew": True,
            "tags": ["DB", "시뮬레이터", "이벤트", "자가호스팅"],
            "summary": "외부 CDN 의존 없이 로컬 추출 이미지와 JSON 매니페스트로 동작하는 외형 DB, 10부위 캔버스 아바타 시뮬레이터, 월간 이벤트 달력 및 업데이트 현황 보드를 통합했습니다.",
            "highlights": [
                "아바타 DB · 확장 무기 DB · 헤어 DB 리스트/갤러리 뷰, 필터 및 페이지네이션 구현",
                "HTML5 Canvas 기반 10부위 아바타 시뮬레이터(6동작, 24색 염색 팔레트, 색상 찾기, 내 코디 저장)",
                "이벤트 달력(월간 기간 바, 상시 이벤트, D-day 진행률) 및 공식 업데이트 추적 보드 신설",
                "NAS/로컬 서버 운영용 scripts/sync_nexon_updates.py 동기화 파이프라인 추가",
            ],
            "officialUrl": "",
        },
        {
            "id": "upd_live_870",
            "kind": "live",
            "date": "2026-12-17",
            "version": "정식 Ver.9.6x",
            "title": "2026 트윈문 축제 오픈 및 12월 정기 점검 업데이트",
            "isNew": True,
            "tags": ["트윈문 축제", "아바타", "시즌 이벤트"],
            "summary": "2026 트윈문 축제(12.17 ~ 27.01.21)가 시작되었으며, 스콜라 햇·나이트메어 후드 등 신규 시즌 아바타가 추가되었습니다.",
            "highlights": [
                "트윈문 축제 이벤트 기간: 2026-12-17 ~ 2027-01-21",
                "트윈문 스콜라 햇, 트윈문 나이트메어 후드 신규 시즌 외형 보상 추가",
                "에타 레벨업 지원, New 버닝 러시, 젤리삐 우체국, 메이플M 콜라보, 손자국메달 이벤트 종료",
            ],
            "officialUrl": "https://tales.nexon.com/News/Update/870",
        },
        {
            "id": "upd_live_20261125",
            "kind": "live",
            "date": "2026-11-25",
            "version": "정식 11.25",
            "title": "테일즈위버 X 메이플스토리M 콜라보 및 프리미엄 가이드 오픈",
            "isNew": False,
            "tags": ["콜라보", "가이드", "신규 유저"],
            "summary": "메이플스토리M 콜라보 이벤트(차원을 넘은 대소동)와 상시 테일즈 프리미엄 가이드가 적용되었습니다.",
            "highlights": [
                "핑크빈 모자(리폼) 등 콜라보 아바타 7종 추가",
                "테일즈 프리미엄 가이드 상시 오픈(~2030.12.31)",
            ],
            "officialUrl": "https://tales.nexon.com/News/Event/924",
        },
        {
            "id": "upd_ver_202611",
            "kind": "ver",
            "date": "2026-11-05",
            "version": "2026.11 대규모",
            "title": "신규 최상위 1인 보스 '감정 격리실' 및 에타 레벨업 지원 · 버닝 러시",
            "isNew": False,
            "tags": ["보스", "감정 격리실", "에타", "버닝"],
            "summary": "최상위 1인 도전 콘텐츠 감정 격리실이 추가되었으며, 에타 레벨업 지원과 New 버닝 러시 이벤트가 진행되었습니다.",
            "highlights": [
                "감정 격리실: 1인 전용 최상위 주간 보스 (클팟·쩔 예외 제외)",
                "에타 레벨업 지원 및 New 버닝 러시 성장 지원",
            ],
            "officialUrl": "https://tales.nexon.com/News/Event/920",
        },
        {
            "id": "upd_ver_202610",
            "kind": "ver",
            "date": "2026-10-19",
            "version": "2026.10 패치",
            "title": "망각의 카타콤 금관장식 교환 추가 및 콘텐츠 개선",
            "isNew": False,
            "tags": ["카타콤", "보상 개편", "내실"],
            "summary": "망각의 카타콤 주간 보상 교환 품목에 금관장식이 추가되고 일부 파밍 동선이 개선되었습니다.",
            "highlights": [
                "망각의 카타콤 금관장식 교환 추가",
                "주간 시드 수익 구조 및 던전 숙제 트래킹 기준 반영",
            ],
            "officialUrl": "",
        },
    ]

    return {
        "schemaVersion": 1,
        "updatedAt": "2026-12-22",
        "syncStatus": {
            "lastSyncedAt": "2026-12-22T07:45:00+09:00",
            "source": "로컬 스냅샷 추출",
            "totalEvents": len(events),
            "totalUpdates": len(updates),
        },
        "events": events,
        "updates": updates,
    }


def extract_avatar_sim_assets(html_path: Path) -> dict:
    html = html_path.read_text(encoding="utf-8", errors="ignore")
    out_dir = IMG_DIR / "avatar_sim"
    out_dir.mkdir(parents=True, exist_ok=True)

    saved = {}
    patterns = [
        ("lucian_preview", r'<canvas[^>]*id=view[^>]*background:url\((data:image/[^)]+)\)'),
        ("lucian_portrait", r'<img[^>]*id=whoArt[^>]*src=["\']?(data:image/[^"\'>\s]+)'),
        ("slot_hair", r'data-v=hair>.*?background:url\((data:image/[^)]+)\)'),
        ("slot_weapon_av", r'data-v=weapon_av>.*?background:url\((data:image/[^)]+)\)'),
        ("slot_weapon_eq", r'data-v=weapon_eq>.*?background:url\((data:image/[^)]+)\)'),
        ("slot_sub", r'data-v=sub>.*?background:url\((data:image/[^)]+)\)'),
    ]
    for key, pat in patterns:
        m = re.search(pat, html, re.S)
        if m:
            saved[key] = save_data_url(m.group(1), out_dir, key)
        else:
            saved[key] = ""

    characters = []
    for cid, name in CHARACTER_LIST:
        is_lucian = cid == "0_Lucian"
        characters.append({
            "id": cid,
            "name": name,
            "portrait": saved.get("lucian_portrait", "") if is_lucian else "",
            "baseSprite": saved.get("lucian_preview", "") if is_lucian else "",
            "weaponTypes": CHAR_WEAPON_TYPES.get(name, []),
            "dyeChannels": ["옷", "벨트·구두", "바지", "헤어"],
        })

    slots = [
        {"key": "head", "label": "투구 확장", "zIndex": 60, "icon": "", "anchor": {"x": 258, "y": 148, "scale": 1.35}},
        {"key": "hair_acc", "label": "머리 확장", "zIndex": 70, "icon": "", "anchor": {"x": 258, "y": 168, "scale": 1.2}},
        {"key": "body", "label": "몸 확장", "zIndex": 40, "icon": "", "anchor": {"x": 258, "y": 292, "scale": 1.55}},
        {"key": "back", "label": "효과 확장", "zIndex": 10, "icon": "", "anchor": {"x": 258, "y": 286, "scale": 2.3}},
        {"key": "foot", "label": "다리 확장", "zIndex": 30, "icon": "", "anchor": {"x": 258, "y": 468, "scale": 1.25}},
        {"key": "hair", "label": "헤어", "zIndex": 55, "icon": saved.get("slot_hair", ""), "anchor": {"x": 258, "y": 176, "scale": 1.5}},
        {"key": "costume", "label": "확장 의상", "zIndex": 45, "icon": "", "anchor": {"x": 258, "y": 325, "scale": 1.85}},
        {"key": "weapon_av", "label": "확장 무기", "zIndex": 80, "icon": saved.get("slot_weapon_av", ""), "anchor": {"x": 345, "y": 320, "scale": 1.8}},
        {"key": "weapon_eq", "label": "일반 무기", "zIndex": 78, "icon": saved.get("slot_weapon_eq", ""), "anchor": {"x": 172, "y": 320, "scale": 1.55}},
        {"key": "sub", "label": "보조", "zIndex": 85, "icon": saved.get("slot_sub", ""), "anchor": {"x": 182, "y": 370, "scale": 1.25}},
    ]

    motions = [
        {"key": "0", "label": "기본"},
        {"key": "14", "label": "앉기"},
        {"key": "field", "label": "필드"},
        {"key": "walk", "label": "걷기"},
        {"key": "run", "label": "달리기"},
        {"key": "costume_act", "label": "의상 동작"},
    ]

    backgrounds = [
        {"key": "dark", "label": "다크 스튜디오", "css": "#3B3F44"},
        {"key": "light_grid", "label": "라이트 그리드", "css": "#F2F4F8"},
        {"key": "night_sky", "label": "트윈문 밤하늘", "css": "#1B2340"},
        {"key": "chroma_green", "label": "크로마키 그린", "css": "#00B140"},
        {"key": "transparent", "label": "투명 (PNG)", "css": "transparent"},
    ]

    return {
        "schemaVersion": 1,
        "updatedAt": "2026-12-22",
        "canvas": {"width": 516, "height": 600},
        "characters": characters,
        "slots": slots,
        "motions": motions,
        "backgrounds": backgrounds,
        "dyePalette": DYE_PALETTE,
        "customSprites": {},
    }


def scan_local_cosmetics_assets(cosmetics: dict) -> int:
    """Register any newly dropped local image files under assets/images/{avatar,ext_weapon,ext_costume,hair}/."""
    added = 0
    for tab_key in ("avatar", "ext_weapon", "ext_costume", "hair"):
        folder = IMG_DIR / tab_key
        if not folder.exists():
            continue
        existing_icons = {r.get("icon", "") for r in cosmetics.get(tab_key, [])}
        next_idx = len(cosmetics.get(tab_key, [])) + 1
        for p in sorted(folder.iterdir()):
            if not p.is_file() or p.suffix.lower() not in IMG_EXTS:
                continue
            rel = f"{tab_key}/{p.name}"
            if rel in existing_icons:
                continue
            clean_name = p.stem.replace("_", " ").strip()
            base_rec = {
                "id": f"{tab_key[:2]}_scan_{next_idx:04d}",
                "name": clean_name,
                "source": "로컬 추가 리소스",
                "isNew": True,
                "isHidden": False,
                "icon": rel,
            }
            if tab_key == "avatar":
                base_rec.update({"slot": "투구", "prob": "", "extraSourceCount": 0, "simSlot": "head"})
            elif tab_key == "ext_weapon":
                base_rec.update({"weaponType": "기타", "characters": [n for _, n in CHARACTER_LIST], "simSlot": "weapon_av"})
            elif tab_key == "hair":
                base_rec.update({"kind": "공용", "characters": ["전체"], "prob": "", "extraSourceCount": 0, "simSlot": "hair"})
            elif tab_key == "ext_costume":
                base_rec.update({"characters": ["전체"], "simSlot": "costume"})
            cosmetics.setdefault(tab_key, []).append(base_rec)
            next_idx += 1
            added += 1
    return added


def merge_cosmetics_json(cosmetics: dict, merge_path: Path) -> int:
    payload = json.loads(merge_path.read_text(encoding="utf-8"))
    merged = 0
    for tab_key in ("avatar", "ext_weapon", "ext_costume", "hair"):
        incoming = payload.get(tab_key) if isinstance(payload, dict) else None
        if not isinstance(incoming, list):
            continue
        cur = cosmetics.setdefault(tab_key, [])
        by_name = {r.get("name"): r for r in cur}
        for rec in incoming:
            if not isinstance(rec, dict) or not rec.get("name"):
                continue
            icon = str(rec.get("icon", ""))
            if icon.startswith("http://") or icon.startswith("https://"):
                rec["icon"] = ""
            if rec["name"] in by_name:
                by_name[rec["name"]].update(rec)
            else:
                cur.append(rec)
                by_name[rec["name"]] = rec
            merged += 1
    return merged


def main() -> int:
    parser = argparse.ArgumentParser(description="Extract self-hosted cosmetics, avatar sim & event assets.")
    parser.add_argument("--downloads-dir", default="/Users/bokim/Downloads")
    parser.add_argument("--scan-assets", action="store_true")
    parser.add_argument("--merge-json", default="")
    args = parser.parse_args()

    DATA_DIR.mkdir(parents=True, exist_ok=True)
    downloads = Path(args.downloads_dir)

    cosmetics_path = DATA_DIR / "cosmetics.json"
    if cosmetics_path.exists():
        cosmetics = json.loads(cosmetics_path.read_text(encoding="utf-8"))
    else:
        cosmetics = {
            "schemaVersion": 1,
            "updatedAt": "2026-12-22",
            "meta": {
                "avatar": {"totalKnown": 2872, "slots": AVATAR_SLOTS, "sources": list(AVATAR_DEFAULT_SOURCES)},
                "ext_weapon": {"totalKnown": 424, "weaponTypes": list(WEAPON_TYPES), "characters": [n for _, n in CHARACTER_LIST]},
                "hair": {"totalKnown": 245, "sources": list(HAIR_DEFAULT_SOURCES), "kinds": ["공용", "전용"], "characters": [n for _, n in CHARACTER_LIST]},
                "ext_costume": {"totalKnown": 0, "characters": [n for _, n in CHARACTER_LIST], "sources": []},
            },
            "avatar": [],
            "ext_weapon": [],
            "hair": [],
            "ext_costume": [],
        }

    av_html = find_snapshot(downloads, "아바타 DB")
    if av_html:
        items, srcs = extract_avatar_db(av_html)
        cosmetics["avatar"] = items
        cosmetics["meta"]["avatar"]["sources"] = srcs
        print(f"[avatar] Extracted {len(items)} items from {av_html.name}")

    ew_html = find_snapshot(downloads, "확장 무기 DB")
    if ew_html:
        items, wtypes = extract_ext_weapon_db(ew_html)
        cosmetics["ext_weapon"] = items
        cosmetics["meta"]["ext_weapon"]["weaponTypes"] = wtypes
        print(f"[ext_weapon] Extracted {len(items)} items from {ew_html.name}")

    hr_html = find_snapshot(downloads, "헤어 DB")
    if hr_html:
        items, srcs = extract_hair_db(hr_html)
        cosmetics["hair"] = items
        cosmetics["meta"]["hair"]["sources"] = srcs
        print(f"[hair] Extracted {len(items)} items from {hr_html.name}")

    if args.merge_json:
        m_cnt = merge_cosmetics_json(cosmetics, Path(args.merge_json))
        print(f"[merge] Merged {m_cnt} records from {args.merge_json}")

    if args.scan_assets:
        s_cnt = scan_local_cosmetics_assets(cosmetics)
        print(f"[scan] Registered {s_cnt} new local cosmetic image files")

    cosmetics_path.write_text(json.dumps(cosmetics, ensure_ascii=False, indent=2), encoding="utf-8")

    ev_html = find_snapshot(downloads, "이벤트 달력")
    if ev_html:
        ev_data = extract_events_updates(ev_html)
        (DATA_DIR / "events-updates.json").write_text(json.dumps(ev_data, ensure_ascii=False, indent=2), encoding="utf-8")
        print(f"[events-updates] Extracted {len(ev_data['events'])} events, {len(ev_data['updates'])} updates from {ev_html.name}")

    sim_html = find_snapshot(downloads, "아바타 시뮬레이터")
    if sim_html:
        sim_manifest = extract_avatar_sim_assets(sim_html)
        (DATA_DIR / "avatar-sim-manifest.json").write_text(json.dumps(sim_manifest, ensure_ascii=False, indent=2), encoding="utf-8")
        print(f"[avatar-sim] Extracted manifest with {len(sim_manifest['characters'])} characters, {len(sim_manifest['slots'])} slots")

    print("OK: Self-hosted extraction complete.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
