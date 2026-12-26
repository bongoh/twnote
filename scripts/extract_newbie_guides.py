#!/usr/bin/env python3
"""Extract curated screenshots & structured newbie guides (방안 2) from 5 MagicWeaver HTML posts.

Sources (in /Users/bokim/Downloads/, matched via NFC normalization):
  - NB1: [쌩뉴비ver] 노버닝 1～310 육성 - (99 txc-image)
  - NB2: [쌩뉴비ver] 노버닝 1～310 육성 -2 (23 txc-image)
  - NB3: 2026 07 23 이후 노버닝 만렙부터 무엇을 해야하는가？ (100 txc-image)
  - G06: 쌩뉴비를 위한 0에서 시작하는 테일즈위버 공략 -6 (32 txc-image)
  - G07: 쌩뉴비를 위한 0에서 시작하는 테일즈위버 공략 -7 (44 txc-image)

Outputs:
  - assets/images/newbie/*.webp (~160 curated WebP images, zero external CDN URLs)
  - data/newbie-guide.json (newbie 0->310, 10-step max-level, 19-char table, money makers)
  - Updates data/guide-data.json (latest rune 1~13, 22 bosses, gathering/brewing + aquilus/pita)
  - Updates data/quests.json (8 quests enriched with quiz/herb answers & 2026.10.29 patches; IDs/requires preserved)
"""

from __future__ import annotations

import base64
import json
import re
import struct
import subprocess
import sys
import tempfile
import unicodedata
from pathlib import Path

ROOT_DIR = Path(__file__).resolve().parent.parent
DOWNLOADS_DIR = Path("/Users/bokim/Downloads")
OUT_IMG_DIR = ROOT_DIR / "assets" / "images" / "newbie"
NEWBIE_JSON_PATH = ROOT_DIR / "data" / "newbie-guide.json"
GUIDE_JSON_PATH = ROOT_DIR / "data" / "guide-data.json"
QUESTS_JSON_PATH = ROOT_DIR / "data" / "quests.json"
CWEBP_BIN = "/opt/homebrew/bin/cwebp"

IMG_TAG_RE = re.compile(r"<img\b[^>]*>", re.IGNORECASE)
DATA_URI_RE = re.compile(r"data:image/([a-zA-Z0-9+.\-]+);base64,([A-Za-z0-9+/=]+)")


def find_nfc(substr: str) -> Path:
    for p in sorted(DOWNLOADS_DIR.glob("*.html")):
        if substr in unicodedata.normalize("NFC", p.name):
            return p
    raise FileNotFoundError(f"Could not find HTML matching NFC substring: {substr}")


def extract_txc_images(html_path: Path) -> list[tuple[str, bytes]]:
    text = html_path.read_text(encoding="utf-8", errors="ignore")
    results: list[tuple[str, bytes]] = []
    for m in IMG_TAG_RE.finditer(text):
        tag = m.group(0)
        if "txc-image" not in tag:
            continue
        if "cafe-banner__image" in tag or "thumb_img" in tag:
            continue
        dm = DATA_URI_RE.search(tag)
        if not dm:
            continue
        subtype = dm.group(1).lower()
        raw = base64.b64decode(dm.group(2))
        ext = "png" if "png" in subtype else ("jpg" if ("jpeg" in subtype or "jpg" in subtype) else "webp")
        results.append((ext, raw))
    return results


def get_png_width(data: bytes) -> int:
    if len(data) >= 24 and data[:8] == b"\x89PNG\r\n\x1a\n" and data[12:16] == b"IHDR":
        width, _height = struct.unpack(">II", data[16:24])
        return int(width)
    return 0


def convert_to_webp(raw: bytes, ext: str, dest: Path) -> None:
    if ext == "webp":
        dest.write_bytes(raw)
        return
    with tempfile.NamedTemporaryFile(suffix=f".{ext}", delete=False) as tf:
        tf.write(raw)
        tmp_path = Path(tf.name)
    try:
        cmd = [CWEBP_BIN, "-q", "80", "-quiet"]
        if ext == "png":
            w = get_png_width(raw)
            if w > 960:
                cmd.extend(["-resize", "960", "0"])
        cmd.extend([str(tmp_path), "-o", str(dest)])
        res = subprocess.run(cmd, capture_output=True, text=True)
        if res.returncode != 0:
            raise RuntimeError(f"cwebp failed for {dest.name}: {res.stderr.strip()}")
    finally:
        tmp_path.unlink(missing_ok=True)


# Curated image indices (skip index 0 signature in all files)
SELECTED: dict[str, list[int]] = {
    "nb1": [
        1, 2, 3, 4, 6, 8, 9, 10, 12, 13,
        14, 16, 17, 22, 30, 31, 33, 36, 37, 39, 40,
        42, 43, 44, 47, 48, 50, 51,
        53, 55, 56, 57, 60, 61, 63, 65,
        67, 69, 70, 72, 73, 74,
        77, 79, 80, 81,
        85, 86, 87, 89, 91, 92, 94, 96, 97, 98,
    ],
    "nb2": [
        1, 2, 3, 4, 5, 7, 8, 9,
        10, 11, 12,
        13, 14, 15, 16, 17, 18, 20, 21, 22,
    ],
    "nb3": [
        1, 3, 4, 6, 8, 9,
        10, 11,
        12, 14, 15, 16,
        17, 18, 19, 20, 21,
        22, 23, 24,
        41, 43, 44,
        48, 50,
        66, 68, 70, 71, 72, 74, 75, 76, 77,
        78, 79, 82, 83, 84, 85, 86, 87, 88, 89, 91, 92, 93, 94, 96, 98,
    ],
    "g6": [
        1, 2, 3, 4, 5, 6,
        7, 8, 9, 10, 11, 12, 13, 14, 15, 16,
        18, 19, 22, 24, 26, 27, 29, 30,
    ],
    "g7": [
        1, 2, 3, 4, 5, 6,
        7, 8, 9, 10, 12, 13, 14, 15,
        19, 23, 24,
        26, 27, 28, 29, 30, 31, 32, 33, 35, 36, 38, 39, 40,
    ],
}


def img(prefix: str, idx: int, caption: str) -> dict:
    return {"src": f"newbie/{prefix}_{idx:02d}.webp", "caption": caption}


def build_newbie_guide() -> dict:
    char_leveling_table = [
        {"job": "루시안", "recommendedBranch": "찌르기 / 물복", "aoeSkill": "초승달 베기", "singleSkill": "소용돌이", "weapon": "세검", "mainStat": "STAB (물복 STAB+HACK)", "subStat": "HACK", "recommendedArmor": "매서운 왕국/네냐플 메일 (베기: 예리한)", "mainElement": "풍속성", "startNote": "Lv.1 그림자탑 육성 가능"},
        {"job": "보리스", "recommendedBranch": "물리복합 / 베기", "aoeSkill": "스매쉬 크러셔 (초반 폭)", "singleSkill": "잔영참", "weapon": "태도", "mainStat": "STAB+HACK (베기 HACK)", "subStat": "없음 (베기: STAB)", "recommendedArmor": "+12 아퀼루스 리플렉트 아머 (물복: 찌르기 / 마검: 마공, 베기: 예리한 왕국/네냐플)", "mainElement": "수속성", "startNote": "SP쉴드 캐릭터 · 데린세히르부터 스매쉬 크러셔 사용"},
        {"job": "막시민", "recommendedBranch": "물리복합 / 마법베기", "aoeSkill": "폭", "singleSkill": "폭풍의 눈", "weapon": "태도", "mainStat": "STAB+HACK (마검 INT+HACK)", "subStat": "없음", "recommendedArmor": "+12 아퀼루스 리플렉트 아머 (찌르기/마공 강화작, 베기: 예리한 왕국/네냐플)", "mainElement": "풍속성", "startNote": "Lv.1 그림자탑 육성 가능"},
        {"job": "시벨린", "recommendedBranch": "찌르기 / 물복", "aoeSkill": "투룡", "singleSkill": "연", "weapon": "창", "mainStat": "STAB (물복 STAB+HACK)", "subStat": "HACK", "recommendedArmor": "매서운 왕국/네냐플 메일", "mainElement": "화속성", "startNote": "Lv.1 그림자탑 육성 가능"},
        {"job": "조슈아", "recommendedBranch": "찌르기(강화) / 마공", "aoeSkill": "소울 슬레이어", "singleSkill": "스타카르트", "weapon": "스몰소드", "mainStat": "STAB (마공 INT)", "subStat": "HACK (마공 MR)", "recommendedArmor": "+12 아퀼루스 리플렉트 아머 (찌르기/마공 강화작)", "mainElement": "암속성", "startNote": "Lv.1 그림자탑 육성 가능"},
        {"job": "란지에", "recommendedBranch": "마법총 / 물리총", "aoeSkill": "미스티 샷", "singleSkill": "아이스 샷", "weapon": "마법총", "mainStat": "INT (물총 STAB)", "subStat": "MR (물총 HACK)", "recommendedArmor": "+12 아퀼루스 리플렉트 아머 (찌르기/마공 강화작)", "mainElement": "수속성", "startNote": "Lv.1 그림자탑 육성 가능"},
        {"job": "이자크", "recommendedBranch": "찌르기 / 베기", "aoeSkill": "블래스팅 블로", "singleSkill": "슬램뱅", "weapon": "클로", "mainStat": "STAB (베기 HACK)", "subStat": "HACK (베기 STAB)", "recommendedArmor": "매서운 왕국/네냐플 메일 (베기: 예리한)", "mainElement": "뢰속성", "startNote": "Lv.1 그림자탑 육성 가능"},
        {"job": "밀라", "recommendedBranch": "베기 / 물복", "aoeSkill": "크레이지 댄싱 바이퍼", "singleSkill": "댄싱 바이퍼", "weapon": "채찍", "mainStat": "HACK (물복 STAB+HACK)", "subStat": "STAB", "recommendedArmor": "매서운/예리한 왕국·네냐플 아머", "mainElement": "풍속성", "startNote": "Lv.1 그림자탑 육성 가능"},
        {"job": "티치엘", "recommendedBranch": "마공(육성) → 마방(콘텐츠)", "aoeSkill": "파이어 볼", "singleSkill": "파이어 애로우 / 스파클링 카이트", "weapon": "스태프 → 로드", "mainStat": "MR (육성 INT)", "subStat": "INT (육성 MR)", "recommendedArmor": "총명한 왕국/네냐플 로브 or +12 아퀼루스 로브 (타격: 매서운)", "mainElement": "명속성 (마공: 뢰/화)", "startNote": "뉴비 추천 1순위 · 자가회복 우수 · 만렙 후 보조형 재분배"},
        {"job": "이스핀", "recommendedBranch": "베기 / 물복", "aoeSkill": "산화무", "singleSkill": "연", "weapon": "평도", "mainStat": "HACK (물복 STAB+HACK)", "subStat": "STAB", "recommendedArmor": "매서운 왕국/네냐플 메일 (베기: 예리한)", "mainElement": "화속성", "startNote": "Lv.1 그림자탑 육성 가능"},
        {"job": "나야트레이", "recommendedBranch": "베기 / 물복", "aoeSkill": "화간접무", "singleSkill": "연", "weapon": "도끼", "mainStat": "HACK (물복 STAB+HACK)", "subStat": "STAB", "recommendedArmor": "매서운/예리한 왕국·네냐플 아머", "mainElement": "화속성", "startNote": "SP쉴드 캐릭터"},
        {"job": "아나이스", "recommendedBranch": "비호정령 (마방)", "aoeSkill": "카코포니", "singleSkill": "디소넌스", "weapon": "핸드벨", "mainStat": "MR (파괴/곰 INT)", "subStat": "INT", "recommendedArmor": "총명한 왕국/네냐플 로브 or +12 아퀼루스 로브", "mainElement": "명속성 (파괴 뢰/수 · 곰 암)", "startNote": "파티 선호도 최상위 · 비호정령 추천"},
        {"job": "클로에", "recommendedBranch": "마법공격", "aoeSkill": "파이어 볼", "singleSkill": "파이어 애로우", "weapon": "스태프", "mainStat": "INT", "subStat": "MR", "recommendedArmor": "총명한 왕국/네냐플 로브", "mainElement": "수속성 or 화속성", "startNote": "Lv.1 그림자탑 육성 가능"},
        {"job": "벤야", "recommendedBranch": "해머(마방) / 낫(베기)", "aoeSkill": "스페이스 커팅", "singleSkill": "미티어 소울", "weapon": "해머", "mainStat": "MR (낫 HACK)", "subStat": "INT (낫 STAB)", "recommendedArmor": "해머: 총명한 왕국·네냐플 메일 / +12 아퀼루스 메일 (낫: 예리한)", "mainElement": "암속성", "startNote": "봉인된 궁전 진입 전 프롤로그 완료 필수!"},
        {"job": "이솔렛", "recommendedBranch": "찬솔렛(마방) / 티솔렛(베기)", "aoeSkill": "홀리/신성 계열", "singleSkill": "찬트/티엘 주력기", "weapon": "신성/쌍검", "mainStat": "MR (티솔렛 HACK)", "subStat": "INT (티솔렛 STAB)", "recommendedArmor": "찬솔렛: 총명한 왕국·네냐플 메일 / +12 아퀼루스 메일 (티솔렛: 예리한)", "mainElement": "찬솔렛 명속성 / 티솔렛 풍속성", "startNote": "서브검은 손목 부위 부가옵션 적용 주의"},
        {"job": "로아미니", "recommendedBranch": "마법공격", "aoeSkill": "커스 익스플로젼", "singleSkill": "커스 버스트", "weapon": "토템", "mainStat": "INT", "subStat": "MR", "recommendedArmor": "총명한 왕국/네냐플 로브", "mainElement": "암속성", "startNote": "Lv.200 시작 (그림자탑 스킵) · 녹턴과 프롤로그 완료 필수!"},
        {"job": "녹턴", "recommendedBranch": "찌르기", "aoeSkill": "라이트닝 빅뱅", "singleSkill": "플레임 런처", "weapon": "핸드런처", "mainStat": "STAB", "subStat": "HACK", "recommendedArmor": "+12 아퀼루스 리플렉트 아머 (찌르기 강화작)", "mainElement": "뢰속성", "startNote": "Lv.200 시작 (경심 3개 선발대 활용) · 봉궁 전 프롤로그 완료 필수!"},
        {"job": "리체", "recommendedBranch": "베기", "aoeSkill": "압살 (악의무구 활성)", "singleSkill": "알레그로", "weapon": "아밍소드", "mainStat": "HACK", "subStat": "STAB", "recommendedArmor": "예리한 왕국/네냐플 메일", "mainElement": "암속성", "startNote": "SP쉴드 캐릭터 · 봉궁 전 프롤로그 완료 필수!"},
        {"job": "예프넨", "recommendedBranch": "베기", "aoeSkill": "폭 / 폭·우르미", "singleSkill": "연 / 연·우르미", "weapon": "소드/우르미", "mainStat": "HACK", "subStat": "STAB", "recommendedArmor": "예리한 왕국/네냐플 메일", "mainElement": "수속성", "startNote": "★1캐릭 선발대 필수 (다캐릭 예프넨런 정지 주의!) · SP쉴드"},
    ]

    leveling_steps = [
        {
            "id": "nb_lv_1",
            "stage": "STEP 1",
            "title": "예프넨 선발대 생성 → Lv.285 & 외전5 (30,000 엘소)",
            "summary": "키우고 싶은 본캐와 상관없이 계정 첫 캐릭은 '예프넨' 1캐릭을 생성해 젤리삐 가이드와 외전5를 완료합니다.",
            "bullets": [
                "프롤로그 스킵(2번 '보지 않는다') → Alt+G 젤리삐 가이드 1번 보상 수령",
                "인벤토리(I) 에네슈테른의 정수 2종 퀵슬롯(F1/F2) 등록 후 Lv.285 달성 (캐릭터 창 P → 자동분배)",
                "외전2 스킵 → 게이지 스크롤 → 소드/우르미 셰이프·순간이동·신속의 미학 최대 레벨업",
                "외전5 '랑켄의 편지' ~ '끝나지 않은 악몽' 완료 시 2026.10.29 이후 귀속 재화 30,000 엘소 획득!",
                "※ 에누마/네르갈: '불타버려라!' 화염·'모두 짓눌러주지!' 폭발 구역 회피, 캐논 에너지원·캐논 각 8개 처리",
            ],
            "images": [
                img("nb1", 1, "첫 캐릭터 예프넨 생성 (본캐 상관없이 1명 필수)"),
                img("nb1", 2, "프롤로그 스킵 (2번 '보지 않는다')"),
                img("nb1", 4, "Alt+G 젤리삐 가이드 1번 보상 수령"),
                img("nb1", 6, "에네슈테른 정수로 Lv.285 고속 성장"),
                img("nb1", 9, "외전2 스킵 & 게이지 스킬 활성화"),
                img("nb1", 13, "보급 칼라그 메일·베기 공격력 선택 장착"),
                img("nb1", 17, "켈티카 광장 중앙 워프 반드시 등록"),
                img("nb1", 22, "D키 우르미 폼 변환 → 1번 연 / 2번 폭 세팅"),
                img("nb1", 33, "에누마 패턴 회피 (죽으면 초보자 부활포션)"),
                img("nb1", 37, "경비 캐논 에너지원·캐논 각 8개 처치"),
                img("nb1", 40, "네르갈 패턴 회피 (불타버려라!/모두 짓눌러주지!)"),
            ],
        },
        {
            "id": "nb_lv_2",
            "stage": "STEP 2",
            "title": "7번째 대기실 이동카드 & 녹턴 '경험의 심장' 3개 확보",
            "summary": "예프넨으로 그림자탑 7대기실 카드를 룬 창고에 넣고, 녹턴을 만들어 경험의 심장 3개를 본캐용으로 수급합니다.",
            "bullets": [
                "네냐플 그림자 예언가 → 그림자탑(상층) → 대기실 7 → 페스티나 '일곱 번째 대기실 이동카드' 구매",
                "ESC 룬의 정원 창고에 이동카드 보관 후 '녹턴' 생성",
                "원격퀘 [데린세히르] 스킵 → Ctrl+T 갈라코쉬(일반) → 3층 열쇠로 보스 처치",
                "Alt+G 보상으로 '경험의 심장' 3개 수령 → 룬의 창고로 본캐에 전달!",
            ],
            "images": [
                img("nb1", 43, "그림자탑 상층 → 대기실 7 이동"),
                img("nb1", 44, "페스티나에게 7번째 대기실 이동카드 구매"),
                img("nb1", 48, "녹턴으로 갈라코쉬(일반) 이동"),
                img("nb1", 50, "플레임 런처로 데린세히르 3층 보스 처치"),
                img("nb1", 51, "Alt+G 보상으로 경험의 심장 3개 수령"),
            ],
        },
        {
            "id": "nb_lv_3",
            "stage": "STEP 3",
            "title": "본캐 생성 · 고귀한 자 · 그림자탑 Lv.1~200",
            "summary": "룬 창고에서 이동카드와 경험의 심장을 챙겨 투투 칭호 착용 후 그림자탑 35-2층에서 빠르게 Lv.200을 달성합니다.",
            "bullets": [
                "※ 녹턴/로아미니는 서로 프롤로그 완료 후 Lv.200부터 시작(그림자탑 스킵!)",
                "룬의 정원 투투 → 명예의 서 [고귀한 자] 7,500 엘소 + 저격 연마 2장(2,000 엘소) 구매",
                "그림자탑 10층 Lv.40(경심 1개) → 페스티나 Lv.150 장비 선구매 → 35-2층에서 Lv.200 달성",
                "중간 등장하는 '보물 개구리'는 경험치 +400% 버프이므로 발견 즉시 처치!",
            ],
            "images": [
                img("nb1", 53, "본캐 생성 및 기본 포션 퀵슬롯 등록"),
                img("nb1", 56, "투투에서 고귀한 자(7,500 엘소) & 저격 연마 구매"),
                img("nb1", 57, "X키 칭호창에서 고귀한 자 계열 장착"),
                img("nb1", 63, "그림자탑 35-2층 대량 사냥 (Lv.125+ 원킬)"),
                img("nb1", 65, "보물 개구리 발견 시 필수 처치 (+400% 경험치)"),
            ],
        },
        {
            "id": "nb_lv_4",
            "stage": "STEP 4",
            "title": "데린세히르(어려움) Lv.200~220 & 2각 재료 파밍",
            "summary": "데린세히르 진입 퀘스트는 스킵하고, 갈라코쉬(어려움) 사냥으로 장비 교체와 2차 각성 재료 절반을 모읍니다.",
            "bullets": [
                "원격퀘 [데린세히르] 산스루리아의 위기 수락 → 스킵하기 (초대장 실수 구매 주의: 삭제 불가)",
                "Alt+G 10~200 성장 보상 수령 → Lv.210 달성 → 갈라코쉬(어려움) 사냥",
                "무기: 眞-베이라스 레바테인 / R-시에나 바리사다 + 에투알 치료술 & 오를란느 인커리지 활용",
                "2각 재료(현자의 돌5·변질된 코어10·예언서1·혼돈의 알코올10·태만의 돌10·태극신단10)는 가이드 절반 지급!",
            ],
            "images": [
                img("nb1", 67, "데린세히르 스킵 (실수 시 투투 초대장 주의)"),
                img("nb1", 69, "데린세히르 어려움 기본 장비 세팅"),
                img("nb1", 70, "2차 각성 재료 자동 드랍 확인"),
            ],
        },
        {
            "id": "nb_lv_5",
            "stage": "STEP 5",
            "title": "시오칸하임(어려움) Lv.220~250 & 연마·신속 세팅",
            "summary": "외전2를 스킵한 뒤 시오칸하임에서 Lv.250까지 성장하며 필수 연마와 신속의 미학을 활성화합니다.",
            "bullets": [
                "원격퀘 [외전2] 랑켄의 긴급 호출 수락 → 스킵하기",
                "Ctrl+T 시오칸하임(어려움) 던전 입구 주변에서 Lv.250까지 사냥",
                "투투 저격 연마 2장 섭취 + 거래소(G) 콤보 연마 1장(약 600만 시드) 구매",
                "게이지 스크롤 → Gauge '신속의 미학' 습득 및 Basic 최대 레벨업",
            ],
            "images": [
                img("nb1", 72, "Ctrl+T 시오칸하임(어려움) 던전 입구"),
                img("nb1", 73, "시오칸하임 Lv.250 추천 장비 세팅"),
                img("nb1", 74, "거래소에서 스페셜 스킬 콤보 연마 구매"),
            ],
        },
        {
            "id": "nb_lv_6",
            "stage": "STEP 6",
            "title": "2차 각성 (4 NPC + 메르제베드 낮 시간)",
            "summary": "산스루 '산 파시아드르 신전' 왼쪽 문 4 NPC 퀘스트 후 낮 시간 메르제베드를 만나 2차 각성을 완료합니다.",
            "bullets": [
                "카운[현명] → 모리아네스[신념](네냐플 에밀뮈에 → 달의섬 → 시간의 사원 대기실 방문 후 복귀)",
                "비잔테이르[성실](빛나는 운석 조각 거래소 약 600만 시드) → 베니바르크[강함]",
                "노보데비치 → 오른쪽 문 메르제베드 완료 (낮 시간: 현실 홀수시 45분 ~ 다음 홀수시 5분!)",
                "완료 후 데린세히르 3층 열쇠(어려움) 갈라코쉬 처치 → 경험의 심장 3개 추가 수령",
            ],
            "images": [
                img("nb1", 77, "산스루 산 파시아드르 신전 진입"),
                img("nb1", 79, "왼쪽 문 4 NPC 순차 퀘스트 진행"),
                img("nb1", 80, "네냐플 교실 에밀뮈에 달의섬 연계"),
                img("nb1", 81, "칸타파르스 정령의 숲 → 시간의 사원 대기실"),
            ],
        },
        {
            "id": "nb_lv_7",
            "stage": "STEP 7",
            "title": "정령의 신전 Lv.250~275 (개구리 4종) & 필멸의 땅",
            "summary": "외전3 스킵 후 정령의 신전 보물 개구리(+400%)를 낀 4종 도핑으로 30분 내 Lv.275를 달성하고 필멸의 땅을 진행합니다.",
            "bullets": [
                "도핑 4종: 눈사람족 특제 포션 + 경험의 심장 + 이자벨의 비법(경험) + 탐험 포인트 경험치(Alt+S)",
                "정령의 신전(어려움) 20분마다 갱신되는 보물 개구리 버프를 먼저 받고 사냥!",
                "무기 내구도는 거래소 '패치 키트(중)' 5개로 장비창(E)에서 직접 수리",
                "Lv.275 원격퀘 [필멸의 땅] 과거·현재·미래 거울 클리어 → 아르카디아 중심부 포탈 저장!",
            ],
            "images": [
                img("nb1", 85, "이자벨의 비법(경험) 거래소 구매"),
                img("nb1", 86, "Alt+S 탐험 포인트 경험치 버프 활성화"),
                img("nb1", 87, "정령의 신전 보물 개구리 필수 선행"),
                img("nb1", 89, "패치 키트(중) 무기 내구도 수리"),
                img("nb1", 92, "필멸의 땅 과거/현재/미래 거울 진행"),
                img("nb1", 96, "아르카디아 중심부 포탈 반드시 저장"),
                img("nb1", 98, "팀 게시판(T) 3인 이상 봉인된 궁전 등록"),
            ],
        },
        {
            "id": "nb_lv_8",
            "stage": "STEP 8",
            "title": "봉인된 궁전 [지옥] 5판 쩔 생존 → Lv.285",
            "summary": "3인 이상 파티로 봉인된 궁전(지옥) 5판을 돌면 보스 상자당 6.47억 경험치로 즉시 Lv.285에 도달합니다.",
            "bullets": [
                "※ 녹턴/로아미니/벤야/리체는 프롤로그 완료 필수! 쩔러 구인 시 룬 업적(U) 하얀 외치기 뿔피리 활용",
                "거래소(G) '특별한 긴급 치료제' 20개 구매 (빙결·석화·스턴·침묵 해제 필수!)",
                "문·봉인석 4개·수호기사·방어탑·브리오니아는 쩔러가 처리 → 최대한 멀리 피하며 생존",
                "보스 처치 후 바닥의 보물 상자를 반드시 클릭해야 6.47억 경험치 수령!",
            ],
            "images": [
                img("nb2", 1, "외치기 뿔피리 & 특별한 긴급 치료제 20개"),
                img("nb2", 2, "봉인된 궁전 지옥 난이도 5회 입장"),
                img("nb2", 3, "궁전의 문 돌파 (생존 집중)"),
                img("nb2", 4, "프토마 & 봉인석 4개 파괴"),
                img("nb2", 5, "3개 워프에 각 1명씩 탑승해 진행"),
                img("nb2", 7, "방어탑 빙결 상태이상 특긴치로 해제"),
                img("nb2", 9, "보스 처치 후 보물 상자 필수 클릭(6.47억 경치)"),
            ],
        },
        {
            "id": "nb_lv_9",
            "stage": "STEP 9",
            "title": "1차 극한 & 아카드라트 : 림보 Lv.285~310",
            "summary": "285 젤리삐 장비 수령 → 1차 극한(신속·약점 필수!) → 림보 2방 왕복 사냥으로 만렙(Lv.310)을 달성합니다.",
            "bullets": [
                "Alt+G 285 보상 & 라르사 가이드 보상 수령 → 주력 계열 무기/방어구 1회 선택 주의!",
                "1차 극한 [외전5] 랑켄의 편지 완료 → Special 극한 스킬 '신속의 미학' + '약점 간파' 필수 습득!",
                "원격퀘 [아카드라트] 누스카의 전언·아니타의 악몽 완료 → '아카드라트 : 림보'(솔로) 진입",
                "2개 구역 왕복 + 20분 개구리 + 중앙 보스(마법사의 돌 7개·각성의 비약·아티팩트 레어!)",
                "Lv.300+: 경험의 군고구마(1000%) + 최상급 에오스 파편(500%) + 얼리버드 부스터(300%)로 1시간 컷!",
            ],
            "images": [
                img("nb2", 10, "Lv.285 젤리삐 무기/방어구 계열 1회 선택 주의"),
                img("nb2", 12, "1차 극한 '신속의 미학' + '약점 간파' 필수"),
                img("nb2", 14, "아카드라트 5구역 소탕 → 잠든 리브 아니타"),
                img("nb2", 16, "아카드라트 : 림보 (2개 구역 왕복 사냥)"),
                img("nb2", 18, "20분마다 보물 개구리(+400%) 처치"),
                img("nb2", 20, "마법사의 돌 7개(3차 각성 재료) 필수 습득"),
                img("nb2", 22, "Lv.300+ 경험치 3종(군고구마/에오스/얼리버드)"),
            ],
        },
    ]

    max_level_steps = [
        {
            "id": "nb_max_1",
            "stage": "1단계",
            "title": "3차 각성 & 2차 극한",
            "summary": "가이드 미션 3차 각성 보상(황금 경단 3개)을 먼저 받아 시드를 아끼고, 2차 극한으로 대미지 상한을 엽니다.",
            "bullets": [
                "3차 각성(정령사들의 마을 파트리스): 황금 경단 총 7개 필요 (가이드 3개 + 구매 4개)",
                "2026.10.29 패치: 황금 경단을 룬의 정원 투투에게 엘소로 구매 가능!",
                "2차 극한 [아크론 요새] 랑켄의 편지: 어비스 심층 I 1층 입장/퇴장 → 강화 장치 개발(1억 시드)",
            ],
            "images": [img("nb3", 1, "정령사들의 마을 파트리스 3차 각성"), img("nb3", 3, "2026.10.29 투투 황금 경단 엘소 구매"), img("nb3", 4, "2차 극한 [아크론 요새] 랑켄의 편지")],
        },
        {
            "id": "nb_max_2",
            "stage": "2단계",
            "title": "필멸의 땅 & 라이도 심볼릭 커프 (옛 시험의 탑 25층)",
            "summary": "이미 필멸의 땅을 깼다면 바로 메이리오나의 호출 → 시뮬레이션 #1(25층)으로 커프를 강화합니다.",
            "bullets": [
                "필멸의 땅 미진행 시 과거·현재·미래 거울 돌파 후 아르카디아 중심부 포탈 저장",
                "[메멘토모리] 메이리오나의 호출 → 라이도 심볼릭 커프 장착 → 옛 시험의 탑 25층 클리어",
            ],
            "images": [img("nb3", 6, "필멸의 땅 원격 퀘스트 수락"), img("nb3", 8, "라이도 심볼릭 커프 장착 후 시험의 탑"), img("nb3", 9, "옛 시험의 탑 25층 돌파")],
        },
        {
            "id": "nb_max_3",
            "stage": "3단계",
            "title": "룬 Lv.40 달성 & 최신 룬 스킬 1~13순위",
            "summary": "네냐플 아그네스 웨이브(주간 7회)로 룬 Lv.40을 달성하고 최신 우선순위로 룬 스킬을 배분합니다.",
            "bullets": [
                "1순위 정의의 심판 → 2순위 주속성 +20 → 3순위 가벼운 몸놀림 → 4순위 예리한 눈 → 5순위 그림자 무희",
                "심화 스킬: 룬 심화 공격 3 / 방어 3 / 체력 나머지 (SP쉴드 캐릭터는 추후 스태미너 전환)",
                "룬 포인트 부족 시 아이템 분해·NPC 호감도 룬 업적(U) 진행",
            ],
            "images": [img("nb3", 10, "아그네스 웨이브 (주간 7회 · 보스 웨이브 1)"), img("nb3", 11, "룬 스킬북 최신 우선순위 배분")],
        },
        {
            "id": "nb_max_4",
            "stage": "4단계",
            "title": "능력 강화 퀘스트 (DEX / AGI 최대)",
            "summary": "림보 100마리 처치 후 스페셜 스킬 능력 강화에서 DEX(명중)와 AGI(크리)를 최대로 올립니다.",
            "bullets": [
                "[안내] 능력강화 → 라르사 아카드라트: 림보 100마리 처치 → 에베스의 훈련 완료",
                "인벤토리 선택 능력 강화에서 DEX · AGI 선택 후 K → Special 최대 레벨업",
            ],
            "images": [img("nb3", 12, "에베스의 훈련 → DEX/AGI 능력 강화")],
        },
        {
            "id": "nb_max_5",
            "stage": "5단계",
            "title": "아이템샵 필수 & 펫 스킬 / 펫S 스탯 순서",
            "summary": "아바타 5종 세트와 즉시부화 펫(자동 줍기+적중)은 쾌적한 플레이의 핵심 기반입니다.",
            "bullets": [
                "아바타 5종(이속/스탯) + N-리브리오의 알 즉시부화(자동줍기/적중)",
                "펫 스킬 순서: 생명의 원천 → 부활의 길 → 집중 → 강타(또는 경화: 방무·내구 무제한) → 주속성 강화",
                "펫S 스탯/증폭 스크롤 순서: DEX → AGI → MR → DEF → 주스탯 → 부스탯 (시드 부족 시 DEX/AGI 우선)",
            ],
            "images": [img("nb3", 14, "아이템샵 필수 구매 목록"), img("nb3", 15, "펫 스킬 구성 (집중/강타/경화)"), img("nb3", 16, "내구도 수리 패치키트/노움 & SP쉴드 안내")],
        },
        {
            "id": "nb_max_6",
            "stage": "6단계",
            "title": "자동 재분배 (이클립스 55% · 시엔 크리스탈 309개)",
            "summary": "모든 장비를 해제한 뒤 캐릭터 창(P) 자동 재분배에서 사용 횟수 1위 이클립스 프리셋을 적용합니다.",
            "bullets": [
                "목표: 주스탯(무기 요구치) · DEF/MR(갑옷 요구치) · DEX 310 · AGI 310",
                "거래소(G) 시엔 크리스탈 309개 구매 + 젤리삐 성장 미션 (전체) 재분배 스크롤 활용",
                "필수: 장비창(E) 모든 장비 해제 후 자동 재분배 진행 (55% 사용 횟수순 1위 선택)",
            ],
            "images": [img("nb3", 17, "자동 재분배 목표 스탯 (DEX/AGI 310)"), img("nb3", 18, "던전 선택: 이클립스 · 55%"), img("nb3", 20, "시엔 크리스탈 309개 & 재분배 스크롤")],
        },
        {
            "id": "nb_max_7",
            "stage": "7단계",
            "title": "스페셜 연마 스킬 11종 섭취",
            "summary": "아래 연마 체크리스트의 11종을 거래소·프라바·카타콤·투투(엘소)로 모두 섭취해 스킬 레벨을 극대화합니다.",
            "bullets": [
                "2026.10.29 패치: 룬의 정원 투투에게 엘소로 일부 스페셜 스킬 구매 가능!",
                "서드시엔 4장·컴플리트 서드시엔 4장 섭취 후 스킬창(K)에서 주력 스킬 레벨 최대화",
            ],
            "images": [img("nb3", 22, "필수 연마 스페셜 스킬 목록")],
        },
        {
            "id": "nb_max_8",
            "stage": "8단계",
            "title": "4차 각성 (프라바 전초기지 헤루인)",
            "summary": "310 가이드 미션 상자에서 일부 재료를 지원받아 체력과 공격력을 대폭 상승시킵니다.",
            "bullets": [
                "재료: 융합된 기운 1 · 변질된 겨울의 핵 3 · 차가운 열기의 돌 5",
                "가이드 미션 4차 각성 상자 지원: 차가운 열기의 돌 2 + 변질된 겨울의 핵 1 지급!",
                "나머지는 프라바·머루보스·카타콤 지옥 파밍 또는 거래소 구매",
            ],
            "images": [img("nb3", 23, "프라바 전초기지 헤루인 4차 각성"), img("nb3", 24, "310 가이드 4차 각성 재료 상자")],
        },
        {
            "id": "nb_max_9",
            "stage": "9단계",
            "title": "초간단 8스킬 몬스터카드 제작 & 19캐릭 주속성",
            "summary": "주속성+속공 조합 4스킬 젤리삐와 슬리피맨(MP/SP착취/전준/약포)을 합쳐 금색 8스킬 카드를 만듭니다.",
            "bullets": [
                "무속성 스킬 캐릭터는 자유 속성 선택 후 오를리 NPC 줄리앙 앰플(일반 5분/정제 1시간) 복용!",
                "상세 조합법과 19캐릭×4모드 맞춤 레시피는 '몬스터카드 제작' 탭에서 자동 생성하세요.",
            ],
            "images": [],
            "actionTab": "moncard",
            "actionLabel": "몬스터카드 제작 탭 열기",
        },
        {
            "id": "nb_max_10",
            "stage": "10단계",
            "title": "렐릭 · 어비스 코어 · 크라운 · 신조 · 엘소/레어 도핑",
            "summary": "디르웬 일일 퀘스트부터 어비스 코어·크라운·신조 내실을 쌓고 엘소 파밍처에서 성장 재화를 수급합니다.",
            "bullets": [
                "네냐플 디르웬 [일일] 렐릭의 성장(림보 100마리) → 태양 2종 풀강 → 산스루 센우크 '신조의 렐릭' 교체",
                "어비스 코어 6부위(상자 100개) → 아그네스 어비스 코어 던전 → 2진화 4강화(엘소 강화 강력 추천)",
                "크라운(Alt+W) 매주 월요일 00:00 갱신 · 신조의 성물 강화권(+10/~200 주간 2회)",
                "엘소 3대 사냥터: 팔색조의 꿈(30분 15만) / 시오칸 대장간(시간당 15만) / 머큐리얼 허상(뉴비 추천)",
                "레어 도핑 7종: 로토의 문장 · 참 잘했어요 · 탐험 버프 · 룬의 아이들 V(만렙 8캐릭) · 일루미네이션 · 클럽 버프 · 네잎클로버 · 펫 보물찾기",
            ],
            "images": [
                img("nb3", 41, "네냐플 디르웬 태양 렐릭 일일 성장"),
                img("nb3", 44, "산스루 센우크 신조의 렐릭 & 고대 성소"),
                img("nb3", 70, "어비스 코어 상자 100개 개봉"),
                img("nb3", 74, "어비스 코어 2진화 4강화 (엘소 강화)"),
                img("nb3", 75, "크라운(Alt+W) DEX/AGI 매주 갱신"),
                img("nb3", 77, "신조의 성물 강화권(+10/~200 주간 2회)"),
            ],
        },
    ]

    refinement_checklist = [
        {"id": "ref_1", "name": "저격 연마", "qty": "5개", "source": "거래소 / 투투(엘소) / 카타콤·프라바"},
        {"id": "ref_2", "name": "무기 연마", "qty": "1개", "source": "거래소 / 카타콤 지옥 / 프라바"},
        {"id": "ref_3", "name": "방어구 연마", "qty": "1개", "source": "거래소 / 카타콤 지옥 / 프라바"},
        {"id": "ref_4", "name": "콤보 연마", "qty": "1개", "source": "거래소(약 600만) / 카타콤·프라바"},
        {"id": "ref_5", "name": "보급형 무기 연마", "qty": "1개", "source": "정령의 신전 / 아르카디아 드랍"},
        {"id": "ref_6", "name": "보급형 방어구 연마", "qty": "1개", "source": "정령의 신전 / 아르카디아 드랍"},
        {"id": "ref_7", "name": "보급형 콤보 연마", "qty": "1개", "source": "정령의 신전 / 아르카디아 드랍"},
        {"id": "ref_8", "name": "체력 연마", "qty": "10개", "source": "거래소 / 프라바 / 필드보스"},
        {"id": "ref_9", "name": "능력 강화", "qty": "5개", "source": "거래소 / [안내] 능력강화"},
        {"id": "ref_10", "name": "서드 시엔", "qty": "4개", "source": "거래소 / 카타콤·프라바"},
        {"id": "ref_11", "name": "컴플리트 서드 시엔", "qty": "4개", "source": "거래소 / 카타콤·프라바"},
    ]

    money_makers = [
        {
            "id": "mm_siokan",
            "title": "① 시오칸하임 프로즌/태극신단 훈장 파밍",
            "cycle": "일일",
            "estValue": "태극신단 1,000~1,500만 · 프로즌 900~1,000만",
            "summary": "네냐플 방랑상인 대기실 워프카드로 대장장이 고반논(일 10회) + 오딘(일반/어려움 각 1회)을 돌아 정복/승리의 훈장을 교환합니다.",
            "tips": "프로즌 무기 상자보다 태극신단의 거래소 판매 회전율이 훨씬 좋습니다.",
            "images": [img("g6", 1, "시오칸하임 전투개시/혹한의 지배자 열쇠"), img("g6", 2, "대장장이 고반논 일 10회"), img("g6", 4, "훈장 창고 → 태극신단/프로즌 교환")],
        },
        {
            "id": "mm_enkira",
            "title": "② 티르칼라그 '아브리 엔키라' 장비 판매",
            "cycle": "일일 1회",
            "estValue": "아브리 엔키라 훈장 3,000개",
            "summary": "라르사 눈을 뜬 아니타 → 정화된 에누마 반복 퀘스트 수락 후 SS랭 솔플로 엔키라 고지트 → 칼라그 진화 판매합니다.",
            "tips": "진화 순서: 엔키라 고지트 → 엔키라 칼라그 → 인퍼널 → 아퀼루스 → 어비스 → 이클립스",
            "bossGuideId": "tir_kalag_ss",
            "images": [img("nb1", 39, "이슈타르와 수정탑 파괴"), img("nb1", 40, "네르갈 패턴 회피 처치")],
        },
        {
            "id": "mm_praba",
            "title": "③ 프라바 전초기지 (힘의 근원 · 1인 방어전)",
            "cycle": "일일 / 주 5회",
            "estValue": "주 백사자 훈장 1,950개 (환상초 개당 ~600만)",
            "summary": "힘의 근원 7회(700개) + 1인 프라바 방어전 5회(1,250개)로 백사자 훈장 500개당 환상초 1개를 교환합니다.",
            "tips": "환상초는 인퍼널 장비 부위당 10개가 필요해 거래소 수요가 꾸준합니다.",
            "images": [img("g6", 5, "프라바 전초기지 힘의 근원 입장"), img("nb3", 78, "프라바 1인 모드 (주 5회)")],
        },
        {
            "id": "mm_acadrat",
            "title": "④ 아카드라트 255층 등반 (에리두 합금 · 아티팩트)",
            "cycle": "반복",
            "estValue": "아티팩트 레어 4~5억 시드 + 에리두 합금",
            "summary": "라르사 아니타로 아카드라트 1→255층까지 MAX 등반 후 255층을 반복해 에리두 합금과 아티팩트를 파밍합니다.",
            "tips": "5구역 소탕 → 중앙 검게 변한 보스 처치 → 각성의 비약도 꼭 습득하세요.",
            "bossGuideId": "acadrat_255",
            "images": [img("g6", 6, "아카드라트 5구역 소탕 → 중앙 보스 처치")],
        },
        {
            "id": "mm_gather",
            "title": "⑤ 채집 · 조제 (태청금액신단 재료 판매)",
            "cycle": "반복",
            "estValue": "풍정단·화용대환단 개당 100~120만 시드",
            "summary": "채집/조제 Lv.6 + 월아 호감도(바이올렛 허브 21,000개) 해금 후 채집맵 7곳에서 재료를 모아 판매합니다.",
            "tips": "바람의 사탕은 자동 줍기 펫이 필요합니다. 룬 스킬 '자연친화' 투자 시 추가 획득!",
            "actionTab": "eclipse_craft",
            "actionLabel": "채집·조제 완전판 보기",
            "images": [img("g6", 13, "월아 호감도 바이올렛 허브 21,000개"), img("g6", 15, "채집 7대 사냥터 핵심 동선")],
        },
        {
            "id": "mm_psyche",
            "title": "⑥ 프시키의 흔적 · 어밴던로드 4~5단계",
            "cycle": "주 10회 × 3지역",
            "estValue": "프시키 파편(흔적 1,000개) · 금화(개당 50만)",
            "summary": "이터널 케이브 리셋으로 특별 몬스터(프시키의 흔적)를 잡거나, 어밴던로드 4~5단계(필멸/카디프/오를란느)를 주간 순회합니다.",
            "tips": "어밴던로드 타이탄: HP 70% 끌어당김+스턴 & 마법진 구슬 패턴 회피. 6단계는 보류 권장!",
            "images": [img("g6", 18, "이터널 케이브 특별 몬스터 안내"), img("g6", 26, "어밴던로드 4~5단계 업그레이드"), img("g6", 29, "보스 타이탄 주의 패턴")],
        },
    ]

    return {
        "version": "2026.12",
        "sourceCredit": "[하이아칸]햄찌 쌩뉴비 노버닝 1~310 · 만렙 정착 공략 (2026.07~10 패치 반영)",
        "warnings": [
            {
                "id": "warn_yefnen",
                "level": "danger",
                "title": "예프넨런 정지 주의",
                "text": "예프넨 Lv.285를 여러 개 생성해 던전 진입 퀘스트 스킵 시드 보상을 반복 수령하는 행위는 운영정책 위반(정지 사유)입니다. 선발대는 1캐릭만 생성하세요!",
            },
            {
                "id": "warn_extreme1",
                "level": "warn",
                "title": "1차 극한 스킬 오선택 주의",
                "text": "1차 극한 완료 후 Special 극한 스킬은 반드시 '신속의 미학'과 '약점 간파' 2개만 선택하세요. 잘못 배우면 아이템샵 초기화 스크롤(3,100원)이 필요합니다.",
            },
        ],
        "charLevelingTable": char_leveling_table,
        "levelingSteps": leveling_steps,
        "maxLevelSteps": max_level_steps,
        "refinementChecklist": refinement_checklist,
        "moneyMakers": money_makers,
    }


def update_guide_data() -> int:
    data = json.loads(GUIDE_JSON_PATH.read_text(encoding="utf-8"))

    # 1. Update runePetRanks to latest 2026.07.23 priority order
    data["specup"]["runePetRanks"] = [
        {"rank": 1, "kind": "룬", "name": "정의의 심판 (공격)", "effect": "최종 대미지 +0.75%/Lv (최대 +30%)", "priority": "최우선"},
        {"rank": 2, "kind": "룬", "name": "주속성 +20 (공격)", "effect": "캐릭터 주력 속성치 +20 증가", "priority": "최우선"},
        {"rank": 3, "kind": "룬", "name": "가벼운 몸놀림 (공격)", "effect": "회피·민첩 계열 핵심 패시브", "priority": "최우선"},
        {"rank": 4, "kind": "룬", "name": "예리한 눈 (공격)", "effect": "명중률 보정 강화", "priority": "필수"},
        {"rank": 5, "kind": "룬", "name": "그림자 무희 (방어)", "effect": "회피·생존 효율 강화", "priority": "필수"},
        {"rank": 6, "kind": "룬", "name": "럭키 가이 (공격)", "effect": "크리티컬/행운 보조", "priority": "추천"},
        {"rank": 7, "kind": "룬", "name": "라이프 마스터 (방어)", "effect": "최대 HP 상승 (고난도 생존)", "priority": "추천"},
        {"rank": 8, "kind": "룬", "name": "단련된 근육 (방어)", "effect": "방어·생존력 보강", "priority": "추천"},
        {"rank": 9, "kind": "룬", "name": "마나 장막 (방어)", "effect": "MP 보호·생존 보조", "priority": "추천"},
        {"rank": 10, "kind": "룬", "name": "영혼의 구원 (방어)", "effect": "사망 방지/생존 유틸", "priority": "유틸"},
        {"rank": 11, "kind": "룬", "name": "주스탯 +20 / 부스탯 +20", "effect": "11순위 주스탯 · 12순위 부스탯 (공격)", "priority": "육성"},
        {"rank": 12, "kind": "룬", "name": "위대한 유산 (보조)", "effect": "레어 획득 확률 +40% (13순위)", "priority": "파밍"},
        {"rank": 13, "kind": "룬심화", "name": "심화: 공3 / 방3 / 체력 나머지", "effect": "SP쉴드 캐릭은 추후 스태미너 전환", "priority": "심화"},
        {"rank": 14, "kind": "펫", "name": "생명의 원천 → 부활의 길 → 집중 → 강타/경화 → 주속성", "effect": "경화는 방어력 무시(내구 무제한)", "priority": "필수"},
    ]

    # 2. Add 4 new boss/dungeon cards (keep existing 18)
    new_bosses = [
        {
            "id": "sealed_palace_hell",
            "name": "봉인된 궁전 (지옥 · 5판 쩔)",
            "tierTag": "뉴비 Lv.285 관문",
            "accBracket": "1500",
            "minAcc": 0,
            "minEta": 0,
            "cutline": {"acc": "쩔 생존", "crit": "-", "coeff": "3인+ 파티", "etaLv": "제한 없음"},
            "warpPath": "팀 게시판(T) 3인 이상 → 봉인된 궁전 (지옥)",
            "weeklyReward": "1판당 보스 상자 클릭 시 경험치 6.47억 (5판 → Lv.285)",
            "prepItems": ["특별한 긴급 치료제 20개", "초보자용 부활 포션(100%)", "하얀 외치기 뿔피리(구인)"],
            "quickPattern": "특긴치로 빙결/석화/스턴 즉시 해제 · 3워프 각 1명 탑승 · 보스 상자 필수 클릭!",
            "questId": "jellyppi_guide",
            "calcBossId": "eclipse_6",
            "mechanics": [
                "녹턴/로아미니/벤야/리체는 반드시 프롤로그 퀘스트를 완료해야 입장할 수 있습니다.",
                "문·봉인석 4개·수호기사·방어탑·킬로나/브리오니아는 쩔러만 처치 가능하므로 최대한 떨어져 생존하세요.",
                "상태이상(빙결·석화·스턴·침묵)이 심해 '특별한 긴급 치료제' 20개를 꼭 지참하세요.",
                "보스 처치 후 바닥의 보물 상자를 직접 클릭해야 6.47억 경험치가 지급됩니다.",
            ],
            "tips": "쩔러가 잘 안 구해지면 룬 업적(U) 맵 탐험 보상 '하얀색 뿔피리'로 외치기 구인을 해보세요.",
            "images": [
                img("nb2", 1, "특긴치 20개 & 외치기 뿔피리 구인"),
                img("nb2", 2, "봉인된 궁전 지옥 5판 입장"),
                img("nb2", 3, "궁전의 문 돌파 (생존 집중)"),
                img("nb2", 4, "프토마 & 봉인석 4개 파괴"),
                img("nb2", 5, "3개 워프 각 1명 탑승"),
                img("nb2", 7, "궁전 방어탑 빙결 해제"),
                img("nb2", 8, "킬로나 알 구역 무시 통과"),
                img("nb2", 9, "보물 상자 필수 클릭 (6.47억 경험치)"),
            ],
        },
        {
            "id": "excavation_dungeon",
            "name": "발굴지 (시뮬레이션 #2)",
            "tierTag": "주간 핵심 내실",
            "accBracket": "1500",
            "minAcc": 1200,
            "minEta": 0,
            "cutline": {"acc": "1,200+", "crit": "2,000+", "coeff": "입문", "etaLv": "제한 없음"},
            "warpPath": "Ctrl+T → 시뮬레이션 이공간 → 발굴지 던전 입구 (주 7회)",
            "weeklyReward": "라이도 심볼릭 커프 +140 조각 · 신광물의 적중검 · 시엔 크리스탈",
            "prepItems": ["포탈 열쇠 1~4지역 (4개)", "라이도 심볼릭 커프"],
            "quickPattern": "광물 미니게임(민트/노랑) → 8워프+열쇠방4곳 소탕 → 주스탯·명중·크리 140 선순위!",
            "questId": "excavation",
            "calcBossId": "eclipse_6",
            "mechanics": [
                "반짝이는 광물 미니게임은 민트색/노란색 구간에 맞춰 클릭하세요.",
                "8곳 일반 워프 + 1~4지역 열쇠 방 4곳을 모두 돌면 특별 공간 포탈이 랜덤 생성됩니다.",
                "중앙 조합 비석에서 주스탯 140 → 명중률 140 → 크리티컬 140 순서로 커프를 강화하세요.",
                "붉은/파란 광물 덩어리 → 비석 어빌 조합으로 '신광물의 적중검'(최대 명중+13/피해저항+6%) 획득 가능!",
            ],
            "tips": "물복/마검은 주스탯 2종을 먼저 140 찍으세요. 시엔 크리스탈과 빛나는 강화석은 거래소 판매 가능합니다.",
            "images": [
                img("nb3", 83, "발굴지 주간 7회 입장"),
                img("nb3", 84, "라이도 심볼릭 커프 주스탯·명중·크리 140"),
                img("nb3", 85, "신광물의 적중검 & 중딜 감소 3% 영롱한 보석"),
            ],
        },
        {
            "id": "acadrat_255",
            "name": "아카드라트 255층 등반 (에리두·아티팩트)",
            "tierTag": "뉴비 돈벌이/파밍",
            "accBracket": "1500",
            "minAcc": 1200,
            "minEta": 0,
            "cutline": {"acc": "1,200+", "crit": "2,000+", "coeff": "입문", "etaLv": "제한 없음"},
            "warpPath": "라르사 → 눈을 뜬 아니타 → 아카드라트 진입",
            "weeklyReward": "에리두 합금 · 각성의 비약 · 아티팩트 레어(4~5억 시드)",
            "prepItems": ["기본 젤리삐/칼라그 장비", "경험치/레어 도핑"],
            "quickPattern": "5개 구역 소탕 → 중앙 검게 변한 보스 처치 → 아니타 'MAX' 층수 상승 → 255층 반복",
            "questId": "jellyppi_guide",
            "calcBossId": "eclipse_6",
            "mechanics": [
                "5개 구역 몬스터를 잡아 추종자 소환 게이지를 채우면 중앙에 검게 변한 보스가 등장합니다.",
                "보스를 잡고 에리두 합금·각성의 비약·상자 보상을 수령하세요.",
                "꿈 속 안내자 아니타 → 다시 도전 → MAX를 눌러 255층까지 올린 뒤 무한 반복합니다.",
            ],
            "tips": "오브 아카드 계열 아티팩트는 4~5억 시드 이상으로 거래소 판매가 가능합니다.",
            "images": [
                img("g6", 6, "아카드라트 5구역 소탕 및 중앙 보스 처치"),
                img("nb2", 16, "아카드라트 진입 NPC 위치"),
                img("nb2", 17, "구역별 왕복 사냥 동선"),
            ],
        },
        {
            "id": "tir_kalag_ss",
            "name": "티르칼라그 SS (아브리 엔키라)",
            "tierTag": "일일 돈벌이",
            "accBracket": "1500",
            "minAcc": 1000,
            "minEta": 0,
            "cutline": {"acc": "1,000+", "crit": "1,800+", "coeff": "입문", "etaLv": "제한 없음"},
            "warpPath": "라르사 → 눈을 뜬 아니타 → 정화된 에누마 '아브리 엔키라(반복)'",
            "weeklyReward": "일 1회 · 아브리 엔키라 훈장 3,000개 (엔키라 장비 교환)",
            "prepItems": ["1차 극한 완료", "회복 포션"],
            "quickPattern": "양쪽 에너지원·개틀링 각 8개 → 아자그·이슈타르·우투 → 수정탑 → 네르갈 처치",
            "questId": "gaiden_5",
            "calcBossId": "eclipse_6",
            "mechanics": [
                "양쪽 경비 캐논 에너지원과 캐논을 처치해 수정탑을 활성화합니다.",
                "아군 NPC가 따라오지 않으면 주변 잡몹을 먼저 정리해 주세요.",
                "네르갈의 '불타버려라!'(전방 화염)와 '모두 짓눌러주지!'(폭발+스턴) 구역을 회피하며 처치합니다.",
            ],
            "tips": "받은 훈장 3,000개로 엔키라 고지트를 교환해 아카드라트 에리두 합금으로 진화 판매/제작에 활용합니다.",
            "images": [
                img("nb1", 36, "티르칼라그 진입 및 에너지원 위치"),
                img("nb1", 37, "경비 캐논 에너지원·캐논 처치"),
                img("nb1", 39, "아군 이슈타르와 수정탑 파괴"),
                img("nb1", 40, "네르갈 주요 패턴 회피"),
            ],
        },
    ]

    existing_ids = {b["id"] for b in data["bosses"]}
    for nb in new_bosses:
        if nb["id"] in existing_ids:
            data["bosses"] = [nb if b["id"] == nb["id"] else b for b in data["bosses"]]
        else:
            data["bosses"].append(nb)

    # 3. Enrich eclipseCraft with G06 gathering/brewing full guide & G07 aquilus/pita guide
    data["eclipseCraft"]["gatheringBrewingFull"] = {
        "title": "채집 · 조제 Lv.1~6 완전판 & 태청금액신단 채집맵 7곳",
        "gatherSteps": [
            "채집 Lv.4: 루모리 약방 NPC 여울 → 우즈 '식물 상자' 30개(150만 시드) → 환생초10 / 하늘꽃10 / 동굴이끼5 / 비누나무5",
            "채집 Lv.5~6: 여울 Lv.5 반복 → 산스루 NPC 샤흐메 Lv.6 완료",
        ],
        "brewSteps": [
            "네냐플 방랑상인: 힐링 포션(소)10 · (중)10 · (대)20 구매",
            "그림자탑 7대기실 페스티나: '조제법: 카오스 포션' 구매 → 36~37층(어둠 주스5·칵테일5·그림자 열매5)",
            "그림자탑 2층 뿌리5 · 3층 꽃5 · 7층 줄기5 채집 → 노임 조합으로 '쉐도우 퀸' 1개씩 5회 제작!",
            "우즈 식물 상자 65개: 야광초10 / 활력초10 / 생명초20 / 환생초10 / 하늘꽃10 / 양귀비꽃5",
            "루모리 월아(Lv.1~5): 특산 포션 소/중/대/특 각 10개 조제 → 산스루 히에라(Lv.6): 카오스 포션 5개 조제",
        ],
        "wolA": "태청금액신단 조제법(풍정단/화용대단/화용대환단) 해금: 루모리 월아에게 '바이올렛 허브' 21,000개 선물 (500개씩 · 부족 시 1,000개 추가)",
        "maps": [
            {"item": "돌버섯 · 바위버섯", "map": "카레이스 사막 2", "warp": "카디프 플리마켓 → 좌측 하단"},
            {"item": "불꽃", "map": "정령의 숲 1, 2", "warp": "칸타파르스 → 좌측 사냥터"},
            {"item": "얼음꽃", "map": "하얀 숲 1, 2, 3", "warp": "엘티보 → 좌측 사냥터"},
            {"item": "가시덩굴", "map": "붉은 수련의 숲", "warp": "두 개의 다리 → 좌측 사냥터"},
            {"item": "망령초", "map": "혼령의 미로 1, 2, 3", "warp": "루모리 (우렌 수련의 증표 40만)"},
            {"item": "하늘꽃 · 바람의 사탕", "map": "죽림의 오솔길", "warp": "루모리 6시 (펫 자동줍기 필요)"},
            {"item": "우황 · 화용단", "map": "상점 구매", "warp": "루모리 NPC 월아"},
        ],
        "images": [
            img("g6", 7, "루모리 약방 NPC 여울 채집 Lv.4"),
            img("g6", 8, "산스루 NPC 샤흐메 채집 Lv.6"),
            img("g6", 9, "그림자탑 2·3·7층 채집 재료"),
            img("g6", 10, "우즈 식물 상자 65개 교환"),
            img("g6", 11, "월아 조제 Lv.1~5 특산 포션 10개"),
            img("g6", 12, "산스루 히에라 조제 Lv.6 카오스 포션 5개"),
            img("g6", 13, "월아 호감도 바이올렛 허브 21,000개"),
            img("g6", 14, "풍정단·화용대환단 조제법 해금"),
            img("g6", 15, "채집 7대 사냥터 안내"),
            img("g6", 16, "하늘꽃 & 바람의 사탕(죽림의 오솔길)"),
        ],
    }

    data["eclipseCraft"]["aquilusPitaGuide"] = {
        "title": "노버닝 장비 스펙업 · 아퀼루스 6부위 · 페어리피타 무기 직작",
        "upgradeOrder": "프시키 디펜시오(+24) → +12 왕국/네냐플 갑옷 → 아퀼루스 5셋 떡작 → 고방 5장 → 7강 어비스/피타 무기 → 연마강화 5장 → 5차 각성 → 어비스 코어 120",
        "parts": [
            {"part": "건틀렛(손)", "fragment": "프시키의 파편 - 고정 ×4", "opt": "명중률 증가 +15 필수 (부여석)", "ability": "심연의 적중검 (공피7%+주스탯9+)", "cost": "약 17억"},
            {"part": "헬름(투구)", "fragment": "프시키의 파편 - 분리 ×4", "opt": "레어/스페셜 드랍 +50% 필수", "ability": "전설의 스킬 공격력 증가 (3,200만)", "cost": "약 14억"},
            {"part": "아뮬렛(머리)", "fragment": "프시키의 파편 - 형성 ×4", "opt": "상태이상 확률 40%+ 필수", "ability": "전설의 신성 룬석 증가 (5,200만)", "cost": "약 14억"},
            {"part": "부츠(신발)", "fragment": "프시키의 파편 - 구원 ×4", "opt": "이속 6~7 / 피해저항 7%", "ability": "심연의 민첩함 (쟝 뷔앙)", "cost": "약 14억"},
            {"part": "윙(날개)", "fragment": "프시키의 파편 - 안정 ×4", "opt": "공격 시 피버 게이지 최대 3%+(전이 가능)", "ability": "없음", "cost": "약 14억"},
            {"part": "암릿(손목)", "fragment": "프시키의 파편 - 인도 ×4", "opt": "주속성 공격력 25% (찬란한 상급 전이석!)", "ability": "심연의 마법보호(손목, 피저+8%)", "cost": "약 16억"},
        ],
        "pitaSteps": [
            "노작 페어리피타 무기(주스탯 278+) 구매 (7~10억 시드, 교환 전속 주의 — 해제 시 TP 15억 상당)",
            "하모닉 틴트 강화: 300개(→~323) · 600개(→~333) · 900개(→339~341), 가성비 기준 330~341 권장",
            "변화석(20개) → 카테고리 1 & 16 슬롯 확보 후 부여석(20개)으로 카테고리 15(5% 확률 20초 마피증/피증 10%) 뽑기",
            "강대한/찬란한 상급 전이석(2개) + 데모닉 무기 2개: '일반 보스 18%(카테고리 1)' + '강화석 소모 45%(카테고리 16)' 전이",
            "어빌리티: 심연의 [계열](공피+9% & 주스탯+11+) + 강화 어빌리티 (上)(2,000만) → +7강 & 속성 9 마무리 (총 약 50~70억)",
        ],
        "images": [
            img("g7", 1, "프시키 디펜시오(+24) 구매 기준"),
            img("g7", 3, "왕국/네냐플 갑옷 +12강 (100% 노패널티 Lv.310)"),
            img("g7", 5, "갑옷 어빌리티: 피해저항 +9~10%"),
            img("g7", 9, "아퀼루스 매직리폼 (잠금 활용)"),
            img("g7", 10, "+12 일회용 인챈트 주문서 주의사항"),
            img("g7", 13, "부여석 부가옵션 부여"),
            img("g7", 19, "윙 피버 게이지 전이 세팅"),
            img("g7", 24, "손목 주속성 25% 찬란한 상급 전이석"),
            img("g7", 26, "노작 페어리피타 무기 구매 기준"),
            img("g7", 29, "하모닉 틴트 330~341 강화 구간"),
            img("g7", 30, "변화석으로 카테고리 1/16 슬롯 확보"),
            img("g7", 33, "강대한/찬란한 상급 전이석 전이 화면"),
            img("g7", 36, "심연의 백마법/주계열 어빌리티 장착"),
            img("g7", 40, "페어리피타 최종 완성 예시 (+7강/속성9)"),
        ],
    }

    GUIDE_JSON_PATH.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    return len(data["bosses"])


def update_quests_json() -> int:
    quests = json.loads(QUESTS_JSON_PATH.read_text(encoding="utf-8"))
    by_id = {q["id"]: q for q in quests}

    if "jellyppi_guide" in by_id:
        q = by_id["jellyppi_guide"]
        q["patchNote"] = "2026.12 최신: 예프넨 선발대 1캐릭 → 녹턴 경심 3개 → 그림자탑/데린/시오칸(스킵) → 봉궁 지옥 5판(특긴치 20개) → 림보 310 루트 반영."
        q["tips"] = [
            "예프넨 Lv.285 다캐릭 생성(예프넨런)은 운영정책 위반(정지 사유)이므로 반드시 1캐릭만 생성하세요.",
            "2차 각성 메르제베드는 낮 시간(현실 홀수시 45분 ~ 다음 홀수시 5분)에만 등장합니다.",
            "1차 극한 후 Special 극한 스킬은 반드시 '신속의 미학'과 '약점 간파' 2개만 선택하세요(오선택 시 초기화 3,100원).",
            "봉인된 궁전(지옥) 5판은 3인 이상 파티 필수, '특별한 긴급 치료제' 20개 지참 및 보스 상자 클릭(6.47억 경치)!",
        ]

    if "ep4_ch1" in by_id:
        q = by_id["ep4_ch1"]
        q["tips"] = [
            "[거대한 비명] 약초 정확 수량(오차 금지): 바위솔 3 · 동굴이끼 1 · 마법초 2 · 환영초 4 · 황금 토끼풀 1 → 마법 솥단지 드래그 → 특제 상처약을 블랙 드래곤에 사용",
            "[침묵은 금] 4퀴즈 정답: ① 데리케 별칭 → '포도원지기' ② 검은 고양이 → '고양이 X' ③ 네냐플 강의 시간표 수 → '3개' ④ 레몬파이 빌라 → '도토리 빌라'",
            "카디프·사과의 섬 전이는 이클립스/어비스 구간 필수 관문입니다.",
        ]

    if "ep3_ch7" in by_id:
        q = by_id["ep3_ch7"]
        q["tips"] = [
            "[빈틈없는 준비] 줄리앙(체리 컵케익/녹차 무스/레인보우 마카롱) · 세사(만병통치약 3) · 마샤(수선 도구 3) 구매",
            "불길한 마법진 / 꿈틀거리는 씨앗 1~3: 몬스터가 완전히 생성되기 전에 너무 빨리 잡으면 재도전해야 합니다.",
            "[영매와 열쇠] 좌측 포탈 순서: 잿빛 초상화 → 꽃병 → 책과 잉크병 → 보석함 → 소녀 → 기억 저장 장치 R(우)·기억 결정 R(좌)·연구 기록 A(6시)",
            "실전 카타콤 입장 시 계승자의 토템으로 MR+200 버프를 켜고, 독 장판(이속 저하)을 피하세요.",
        ]

    if "gaiden_5" in by_id:
        q = by_id["gaiden_5"]
        q["patchNote"] = "2026.10.29 패치 반영: 완료 시 시드 2억 대신 귀속 재화 '30,000 엘소' 지급!"
        q["tips"] = [
            "젤라라 나무: 1번 '나무 상부(10~20%)' 선택 반복으로 75% 이상 달성 시 획득.",
            "티르칼라그 중심부: 경비 캐논 에너지원·캐논 각 8개 → 수정탑 파괴(아군 멈추면 주변 잡몹 정리).",
            "네르갈: '불타버려라!'(전방 화염) · '모두 짓눌러주지!'(폭발+스턴) 구역 필수 회피!",
        ]

    if "extreme_2" in by_id:
        q = by_id["extreme_2"]
        q["tips"] = [
            "필멸의 땅: 새끼 호랑이 클릭 후 End 키로 따라가기 → 과거/현재/미래 거울 순차 클리어.",
            "클리어 후 아르카디아 중심부 포탈 저장 필수! (분실 시 카디프 플리마켓 아멜리에 → 황금모래 유적지)",
            "[아크론 요새] 조사자료 5개·석판 4개·어비스 심층 I 1층 입장/퇴장 후 강화 장치 개발(1억 시드 소모).",
        ]

    if "awakening_3" in by_id:
        q = by_id["awakening_3"]
        q["patchNote"] = "2026.10.29 패치 반영: 황금 경단은 룬의 정원 NPC 투투에게 엘소로도 구매 가능합니다!"
        q["tips"] = [
            "3차 각성 가이드 미션 보상으로 황금 경단 3개를 지급하므로 4개만 추가 구매하면 약 3,000만 시드 절약!",
            "7신전(불·물·바람·땅·전격·빛·어둠) 결정 3 + 정령의 눈물 1 + 황금 경단 1 + 마법사의 돌 1을 노임에서 조합.",
        ]

    if "awakening_4" in by_id:
        q = by_id["awakening_4"]
        q["tips"] = [
            "Lv.310 가이드 미션 4차 각성 상자에서 '차가운 열기의 돌 2개 + 변질된 겨울의 핵 1개'를 기본 지원합니다!",
            "나머지 재료(융합된 기운 1 · 겨울의 핵 2 · 열기의 돌 3)만 프라바/머루보스/카타콤 지옥·거래소로 충당하세요.",
        ]

    if "relic_dirwen" in by_id:
        q = by_id["relic_dirwen"]
        q["tips"] = [
            "네냐플 디르웬 [일일] 렐릭의 성장: 아카드라트 림보 100마리 처치 → 응축된 생체 에너지로 태양 펜던트/브레이슬릿 풀강!",
            "태양 2종 강화 완료 후 산스루 NPC 센우크에게 '신조의 렐릭'을 지급받아 고대 렐릭의 성소에서 성장하세요.",
        ]

    QUESTS_JSON_PATH.write_text(json.dumps(quests, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    return len(quests)


def main() -> int:
    if not Path(CWEBP_BIN).exists():
        print(f"ERROR: cwebp not found at {CWEBP_BIN}", file=sys.stderr)
        return 1

    sources = [
        ("nb1", "[쌩뉴비ver] 노버닝 1～310 육성 - "),
        ("nb2", "[쌩뉴비ver] 노버닝 1～310 육성 -2"),
        ("nb3", "2026 07 23 이후 노버닝 만렙부터"),
        ("g6", "테일즈위버 공략 -6 "),
        ("g7", "테일즈위버 공략 -7 "),
    ]

    OUT_IMG_DIR.mkdir(parents=True, exist_ok=True)
    for old in OUT_IMG_DIR.glob("*.webp"):
        old.unlink()

    total_bytes = 0
    total_count = 0

    for prefix, substr in sources:
        path = find_nfc(substr)
        raw_imgs = extract_txc_images(path)
        print(f"[{prefix}] {unicodedata.normalize('NFC', path.name)[:48]} -> raw={len(raw_imgs)}")
        for idx in SELECTED[prefix]:
            if idx >= len(raw_imgs):
                raise IndexError(f"Index {idx} out of range for {prefix} (len={len(raw_imgs)})")
            ext, data = raw_imgs[idx]
            dest = OUT_IMG_DIR / f"{prefix}_{idx:02d}.webp"
            convert_to_webp(data, ext, dest)
            total_bytes += dest.stat().st_size
            total_count += 1

    print(f"OK: Converted {total_count} curated WebP files ({total_bytes / (1024 * 1024):.2f} MB) -> {OUT_IMG_DIR}")

    newbie = build_newbie_guide()
    NEWBIE_JSON_PATH.write_text(json.dumps(newbie, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"OK: Wrote {NEWBIE_JSON_PATH} (19 chars, {len(newbie['levelingSteps'])} lv steps, {len(newbie['maxLevelSteps'])} max steps, {len(newbie['moneyMakers'])} money makers)")

    boss_count = update_guide_data()
    print(f"OK: Updated {GUIDE_JSON_PATH} ({boss_count} bosses, latest rune ranks, gathering/brewing + aquilus/pita)")

    q_count = update_quests_json()
    print(f"OK: Updated {QUESTS_JSON_PATH} ({q_count} quests, IDs/requires preserved)")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
