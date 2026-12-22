#!/usr/bin/env python3
"""Extract beginner guide screenshots & structured data from 2 MagicWeaver HTML posts.

Sources (in /Users/bokim/Downloads/):
  1) 오방헬베스 ＋ 훈련소 ＋ 아페일반 ＋ 어코머코마던 ＋ 이클장비제작법 (75 txc-image -> skip [0] signature -> 74 images)
  2) 이클립스 보스공략과 루미나의 회랑 (49 txc-image -> skip [0] signature -> 48 images)

Outputs:
  - assets/images/guides/g1_01.webp .. g1_74.webp (74 WebP files)
  - assets/images/guides/g2_01.webp .. g2_48.webp (48 WebP files)
  - Updates data/guide-data.json preserving existing specup.* fields
"""

from __future__ import annotations

import base64
import json
import re
import struct
import subprocess
import sys
import tempfile
from pathlib import Path

ROOT_DIR = Path(__file__).resolve().parent.parent
DOWNLOADS_DIR = Path("/Users/bokim/Downloads")
OUT_IMG_DIR = ROOT_DIR / "assets" / "images" / "guides"
GUIDE_JSON_PATH = ROOT_DIR / "data" / "guide-data.json"
CWEBP_BIN = "/opt/homebrew/bin/cwebp"

IMG_TAG_RE = re.compile(r"<img\b[^>]*>", re.IGNORECASE)
DATA_URI_RE = re.compile(r"data:image/([a-zA-Z0-9+.\-]+);base64,([A-Za-z0-9+/=]+)")


def find_source_html(pattern: str) -> Path:
    matches = sorted(DOWNLOADS_DIR.glob(pattern))
    if not matches:
        raise FileNotFoundError(f"Could not find HTML matching: {DOWNLOADS_DIR / pattern}")
    return matches[0]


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
        b64_data = dm.group(2)
        raw = base64.b64decode(b64_data)
        ext = "png" if "png" in subtype else ("jpg" if ("jpeg" in subtype or "jpg" in subtype) else "webp")
        results.append((ext, raw))
    return results


def get_png_width(data: bytes) -> int:
    # Standard PNG signature (8 bytes) + length (4) + "IHDR" (4) + width (4) + height (4)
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
        cmd = [CWEBP_BIN, "-q", "82", "-quiet"]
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


def img_item(prefix: str, idx: int, caption: str) -> dict:
    return {"src": f"guides/{prefix}_{idx:02d}.webp", "caption": caption}


def build_guide_enrichments() -> dict:
    fast_route = {
        "updatedAt": "2026.09",
        "sourceCredit": "[하이아칸]햄찌 초보자 실전 공략 (2026.09.01 / 09.27)",
        "milestones": [
            {
                "id": "ms_1500",
                "minAcc": 1500,
                "minEta": 1,
                "badge": "명중 1,500+",
                "title": "입문 파밍 & 회랑 루틴",
                "contents": ["머큐리얼 코어 마스터 던전", "루미나의 회랑 일반 1~10단계", "어비스 코어 마스터"],
                "weeklyReward": "회랑 포인트(이클 코어 상자) · 시드 · 레어",
                "targetBossId": "core_master",
                "tip": "제2사도 반사 패턴과 감전 대비 '특별한 긴급 치료제'만 챙겨도 안정적으로 파밍 가능합니다."
            },
            {
                "id": "ms_1600",
                "minAcc": 1600,
                "minEta": 1,
                "badge": "명중 1,600+",
                "title": "이클립스 6보스 & 보급품 탈환",
                "contents": ["이클립스 6보스(로카고스~라이코스)", "빼앗긴 보급품 탈환(경보장치 4개)"],
                "weeklyReward": "보급품 주 7회(정수1 + 3,000만) · 이클립스 코어",
                "targetBossId": "eclipse_6",
                "tip": "도전 전 이클립스 코어 주스탯 0진화 4강화(또는 1진화 4강화) + 구원의 비약 부활을 챙기세요."
            },
            {
                "id": "ms_1700",
                "minAcc": 1700,
                "minEta": 1,
                "badge": "명중 1,700+",
                "title": "별동대 · 훈련소 · 오딘 전면전",
                "contents": ["별동대(피타 무기 평타)", "군대 훈련소(5구역)", "시오칸하임 오딘 전면전"],
                "weeklyReward": "별동대 4,000만×7 · 훈련소 정수2+50억경+3,000만×7 · 오딘 정수1×7",
                "targetBossId": "eclipse_commando",
                "tip": "별동대는 노작 피타 무기 부여석 3부옵(+1강 필수)과 회피의 쿠키(+30%) 준비가 핵심입니다."
            },
            {
                "id": "ms_1800",
                "minAcc": 1800,
                "minEta": 5,
                "badge": "명중 1,750~1,800",
                "title": "형제의 대장간 일일 과제",
                "contents": ["형제의 대장간 열쇠 충전(1,800초)", "1,500마리 처치 도전 과제", "모르페우스 에타 일퀘"],
                "weeklyReward": "에타의 의지 레벨업 상자(경험의 정수 1 + 에타 재료)",
                "targetBossId": "siokahn_odin",
                "tip": "5차 각성 다음날부터 도전 과제(일일)에 열립니다. 열쇠 더블클릭으로 시간을 충전하세요."
            },
            {
                "id": "ms_2150",
                "minAcc": 2150,
                "minEta": 5,
                "badge": "명중 2,150+",
                "title": "오방헬 · 베스티지 · 아페 일반",
                "contents": ["오를리 방어전(지옥)", "베스티지(7시 2분 대기)", "아페테리아 일반(파티)"],
                "weeklyReward": "아페 일반 1억 500만×7 · 빅테디 잔류사념(정수 2:1) · 별사탕",
                "targetBossId": "apeteria_normal",
                "tip": "DEX+명중 보정 2,150 달성 시 노미스 올힛! 아래 5단계 내실·도핑 체크리스트로 빠르게 맞추세요."
            }
        ],
        "acc2150Checklist": {
            "title": "명중(DEX+명중보정) 2,150 달성 5단계 내실 · 도핑 체크리스트",
            "summary": "풀도핑 기준 명중 2,150 이상이면 오방헬 · 아페테리아 일반 · 별동대에서 노미스 올힛이 가능합니다.",
            "items": [
                {
                    "id": "c2150_1",
                    "step": "1단계",
                    "title": "크라운 DEX + AGI 최대로 찍기",
                    "detail": "크라운 스탯 중 명중과 직결되는 DEX와 회피·크리 효율을 높이는 AGI를 최우선 최대치로 투자합니다."
                },
                {
                    "id": "c2150_2",
                    "step": "2단계",
                    "title": "신조 스탯 DEX 150 이상 달성",
                    "detail": "룬의 정원 NPC 투투에게 '신조스탯 상승권 +10'을 주당 2개 구매해 DEX 150 이상을 빠르게 채웁니다."
                },
                {
                    "id": "c2150_3",
                    "step": "3단계",
                    "title": "통찰의 비약(대) 복용 (5분 지속 체크)",
                    "detail": "지속 시간이 5분으로 짧으므로 보스 진입 직전에 복용하고, 리트라이나 장기전 시 갱신 여부를 꼭 확인하세요."
                },
                {
                    "id": "c2150_4",
                    "step": "4단계",
                    "title": "이자벨의 특선 묘약 (비율 50% or 고정)",
                    "detail": "30분 동안 모든 능력치가 50% 상승합니다. 비율형과 고정형 중 본인 스펙에서 수치가 더 높은 쪽을 선택하세요."
                },
                {
                    "id": "c2150_5",
                    "step": "5단계",
                    "title": "신뢰작 (우정의 묘약 캐릭당 8개 → 올스탯 +34)",
                    "detail": "네냐플 - 강의 시간표 - 친구에서 모든 캐릭터 친밀도 Lv.10 달성 시 '改-신뢰의 물약'으로 모든 스탯 +34가 증가합니다. (캐릭당 우정의 묘약 8개 필요)"
                }
            ],
            "images": [
                img_item("g1", 1, "콘텐츠 진입 시 풀도핑 스탯 예시 (이솔렛 마방 기준)"),
                img_item("g1", 2, "DEX + 명중 보정 2,150 달성 시 오방헬·아페 일반 올힛"),
                img_item("g1", 3, "1단계: 크라운 DEX + AGI 최대로 투자"),
                img_item("g1", 4, "2단계: 신조 스탯 DEX 150+ (투투 주당 2개 구매)"),
                img_item("g1", 5, "3단계: 통찰의 비약(대) — 지속시간 5분 체크"),
                img_item("g1", 6, "4단계: 이자벨의 특선 묘약 (비율 or 고정 30분 50%)"),
                img_item("g1", 7, "5단계: 신뢰작 — 캐릭당 우정의 묘약 8개 선물"),
                img_item("g1", 8, "네냐플 강의 시간표 - 친구에서 전캐릭 친밀도 Lv.10 (改-신뢰 올스탯 +34)")
            ]
        },
        "eclipseIntroPrep": {
            "title": "이클립스 6보스 입문 전 필수 준비",
            "bullets": [
                "요구 스펙: 명중 + DEX 1,600 이상 권장",
                "부활 수단: 이벤트·테일즈위버 패스로 얻는 '구원의 비약' 사용",
                "사전 코어 강화: 이클립스 코어 주스탯 0진화 4강화(또는 1진화 4강화) 후 진입하면 난이도가 크게 하락"
            ],
            "images": [
                img_item("g2", 1, "명중 + DEX 1,600 이상 세팅 확인"),
                img_item("g2", 2, "구원의 비약(이벤트/패스) 준비"),
                img_item("g2", 3, "이클립스 입문 도핑 아이템 구성"),
                img_item("g2", 4, "도전 전 이클립스 코어 주스탯 0진화/1진화 4강화 권장")
            ]
        },
        "luminaPriority": {
            "title": "루미나의 회랑 교환 우선순위 (실수 주의!)",
            "warning": "'풍요로운 발굴지원'을 먼저 찍지 마세요! 가장 먼저 '이클립스 코어 상자'를 우선 교환하는 것이 스펙업 효율 1순위입니다.",
            "bullets": [
                "화면 우측 하단 '루미나의 회랑' 아이콘 → 룬 계정 등록 후 입장",
                "1~10단계 완료 시 회랑 포인트 획득",
                "1순위: 이클립스 코어 상자 / 이후 부족한 성장 재료 순서로 교환"
            ],
            "images": [
                img_item("g2", 41, "화면 우측 하단 루미나의 회랑 아이콘"),
                img_item("g2", 42, "루미나의 회랑 룬 계정 등록"),
                img_item("g2", 43, "일반 1~10단계 완료 후 포인트 획득"),
                img_item("g2", 44, "교환 우선순위: 이클립스 코어 상자 최우선 (발굴지원 선투자 금지)")
            ]
        },
        "dailyEtaLoop": {
            "title": "형제의 대장간 & 모르페우스 에타 일퀘",
            "bullets": [
                "5차 각성 이후 다음날부터 도전 과제 → 일일 과제에 '형제의 대장간 몬스터 처치' 개방",
                "열쇠 아이템 1개당 1,800초 충전(더블클릭), 명중 요구치 1,750~1,800",
                "1,500마리 처치 보상: 에타의 의지 레벨업 상자(경험의 정수 1 + 에타 재료)",
                "기억의 숲 전초기지 NPC 모르페우스 → [에타의 의지] 루이나·제네로 일퀘 병행"
            ],
            "images": [
                img_item("g2", 45, "일일 도전 과제 '형제의 대장간 몬스터 처치'"),
                img_item("g2", 46, "열쇠 아이템 더블클릭 시 1,800초 시간 충전"),
                img_item("g2", 47, "에타의 의지 레벨업 상자 보상 (경험의 정수 1 + 재료)"),
                img_item("g2", 48, "기억의 숲 전초기지 모르페우스 루이나·제네로 일퀘")
            ]
        }
    }

    bosses = [
        {
            "id": "core_master",
            "name": "머큐리얼 · 어비스 코어 마스터 던전",
            "tierTag": "입문 파밍",
            "accBracket": "1500",
            "minAcc": 1500,
            "minEta": 0,
            "cutline": {"acc": "1,500+", "crit": "2,400+", "coeff": "입문", "etaLv": "제한 없음"},
            "warpPath": "아크론 요새 워프 → 코어 마스터 던전 (각 층 주 7회)",
            "weeklyReward": "시드 + 높은 레어 확률 (루미너스 + 머큐리얼 4보스)",
            "prepItems": ["특별한 긴급 치료제(넉넉히)", "1:1 단일 스킬", "상태이상 해제(비호/티치엘)"],
            "quickPattern": "제2사도 반사 메시지 시 즉시 딜중지(초록 버프 확인) · 제5사도 방어막은 맵 끝으로 유도",
            "questId": "mercurial",
            "calcBossId": "eclipse_6",
            "mechanics": [
                "머큐리얼 코어 마스터 던전(루미너스 + 4보스)은 일반 보스와 난이도가 동일하지만 시드 보상과 높은 레어 확률 때문에 주기적으로 꼭 도는 것이 좋습니다.",
                "제2사도 반사 패턴: 반사 안내 메시지가 뜨면 모든 대미지를 반사하므로 즉시 딜 중지!",
                "제2사도 하단 왼쪽의 초록색 버프 아이콘이 사라질 때까지는 다른 보스를 1:1 단일 스킬로 처치하고, 아이콘 소멸 후 범위기로 복귀하세요.",
                "제2사도의 '감전' 디버프 및 제1사도 스턴 대비로 '특별한 긴급 치료제'를 넉넉히 지참하세요(비호/티치엘은 디버프 해제 가능).",
                "제5사도의 방어막 설치 패턴: 보스가 방어막에 들어가면 무적/피해 감소가 되므로, 방어막 생성 타이밍에 맵 끝쪽으로 이동해 유도하세요."
            ],
            "tips": "각 층 7회씩 입장 가능. 어비스 심층·머큐리얼 코어 마스터를 주간 고정 루틴에 넣으면 초반 시드가 빠르게 모입니다.",
            "images": [
                img_item("g1", 47, "아크론 요새 워프 → 코어 마스터 던전 진입"),
                img_item("g1", 48, "코어 마스터 층 선택 (각 층 7회씩)"),
                img_item("g1", 49, "제2사도 반사 경고 메시지 — 즉시 딜 중지"),
                img_item("g1", 50, "반사 중에는 다른 보스 1:1 단일 스킬로 처리"),
                img_item("g1", 51, "제2사도 하단 좌측 초록색 반사 버프 확인"),
                img_item("g1", 52, "초록색 버프 아이콘 확대 (사라지면 범위기 재개)"),
                img_item("g1", 53, "제2사도 감전 디버프 주의"),
                img_item("g1", 54, "스턴·감전 대비 '특별한 긴급 치료제' 지참"),
                img_item("g1", 55, "제5사도 방어막 설치 패턴 안내"),
                img_item("g1", 56, "맵 끝쪽으로 이동해 방어막을 외곽에 유도")
            ]
        },
        {
            "id": "lumina_corridor",
            "name": "루미나의 회랑 (일반 1~10단계)",
            "tierTag": "입문 성장",
            "accBracket": "1500",
            "minAcc": 1500,
            "minEta": 1,
            "cutline": {"acc": "1,500+", "crit": "2,500+", "coeff": "입문", "etaLv": "Lv.1+"},
            "warpPath": "화면 우측 하단 '루미나의 회랑' 아이콘 → 룬 계정 등록",
            "weeklyReward": "회랑 포인트 (이클립스 코어 상자 최우선 교환!)",
            "prepItems": ["룬 계정 등록 완료", "기본 도핑 세트"],
            "quickPattern": "1~10단계 완료 후 '풍요로운 발굴지원' 대신 '이클립스 코어 상자' 최우선 교환",
            "questId": "eta_system",
            "calcBossId": "eclipse_6",
            "mechanics": [
                "화면 우측 하단의 '루미나의 회랑' 아이콘을 눌러 먼저 룬 계정 등록을 완료합니다.",
                "일반 1~10단계를 차례대로 클리어해 회랑 포인트를 확보합니다.",
                "보상 교환 시 '풍요로운 발굴지원'을 먼저 찍지 말고, 스펙 체감이 가장 큰 '이클립스 코어 상자'를 최우선으로 확보하세요."
            ],
            "tips": "5차 각성 이후 형제의 대장간(열쇠 1,800초)과 모르페우스 에타 일퀘도 같이 진행하면 에타 레벨업이 매우 빨라집니다.",
            "images": [
                img_item("g2", 41, "화면 우측 하단 루미나의 회랑 아이콘"),
                img_item("g2", 42, "루미나의 회랑 룬 계정 등록 화면"),
                img_item("g2", 43, "일반 1~10단계 클리어 보상 포인트"),
                img_item("g2", 44, "이클립스 코어 상자 최우선 교환 (발굴지원 선투자 금지)")
            ]
        },
        {
            "id": "eclipse_supply",
            "name": "이클립스 — 빼앗긴 보급품 탈환",
            "tierTag": "입문 엔드",
            "accBracket": "1500",
            "minAcc": 1600,
            "minEta": 1,
            "cutline": {"acc": "1,600+", "crit": "3,000+", "coeff": "입문", "etaLv": "Lv.1+"},
            "warpPath": "기억의 숲 전초기지 NPC → 1. 빼앗긴 보급품을 탈환",
            "weeklyReward": "주 7회 · 1판당 경험의 정수 1개 + 3,000만 시드 (5차 각성 후 시드 지급)",
            "prepItems": ["5차 각성 완료(시드 보상)", "구원의 비약", "기본 도핑"],
            "quickPattern": "경보장치 4종 해제(1열쇠 / 2색상발판 / 3스킬처치 / 4QTE 노랑) → 앞쪽 몹 정리 → 1분 방어",
            "questId": "eclipse_boss",
            "calcBossId": "eclipse_6",
            "mechanics": [
                "등장하는 몬스터를 처치해 경보 장치 위치를 확인하거나 직접 4개의 경보 장치를 찾아 해제합니다.",
                "1번 경보 장치: 주변 몬스터를 잡아 '경보 장치 열쇠'를 줍고 더블클릭 후 장치에 사용합니다.",
                "2번 경보 장치: 장치를 눌러 암호를 확인한 뒤 암호가 암시하는 색상 발판을 순서대로 밟습니다. (실수 시 '발판을 리셋 시킨다' 선택)",
                "3번 경보 장치: 별도 기믹 없이 스킬로 직접 파괴하면 됩니다.",
                "4번 경보 장치: QTE 맞추기 — 노란색 구역에 정확히 맞춰 클릭하세요.",
                "4개를 모두 파괴하면 위쪽 포탈 앞 몬스터가 생성되며, 정리 후 포탈에 들어가 1분간 보급품을 지키면 클리어!"
            ],
            "tips": "5차 각성 이후에 클리어해야 3,000만 시드 보상을 정상 지급받습니다.",
            "images": [
                img_item("g2", 29, "기억의 숲 전초기지 NPC → 빼앗긴 보급품 탈환"),
                img_item("g2", 30, "경보 장치 위치 표시 확인"),
                img_item("g2", 31, "경보 장치 총 4개 위치"),
                img_item("g2", 32, "1번 장치: 몬스터에서 열쇠 획득 후 더블클릭 사용"),
                img_item("g2", 33, "2번 장치: 암호 색상 발판 순서대로 밟기"),
                img_item("g2", 34, "발판 오입력 시 '발판을 리셋 시킨다' 클릭"),
                img_item("g2", 35, "색상 발판 암호 매칭 예시"),
                img_item("g2", 36, "2번 장치 발판 클리어"),
                img_item("g2", 37, "3번 장치: 스킬로 직접 처치"),
                img_item("g2", 38, "4번 장치: QTE 노란색 구역 정확히 맞추기"),
                img_item("g2", 39, "장치 4개 파괴 후 포탈 앞 몬스터 처치"),
                img_item("g2", 40, "1분간 보급품 방어 완료 (정수 1 + 3,000만 시드)")
            ]
        },
        {
            "id": "eclipse_rokagos",
            "name": "이클립스 1/6 — 로카고스",
            "tierTag": "이클립스 6보스",
            "accBracket": "eclipse6",
            "minAcc": 1600,
            "minEta": 1,
            "cutline": {"acc": "1,600~1,650", "crit": "3,150", "coeff": "14,500", "etaLv": "Lv.1+"},
            "warpPath": "Ctrl + T → 이클립스 보스전 → 로카고스 더블클릭",
            "weeklyReward": "이클립스 주간 시드 · 코어 파편",
            "prepItems": ["구원의 비약", "이클립스 코어 0진화 4강+", "기본 도핑"],
            "quickPattern": "상단 A핑크/B파랑/C초록/D 메시지 확인 후 해당 구역 이동 · QTE 클릭 · 파란 원 창 내려찍기 회피",
            "questId": "eclipse_boss",
            "calcBossId": "eclipse_6",
            "mechanics": [
                "상단 메시지를 확인하세요: A 알파(핑크색), B 베타(파란색), C 찰리(초록색), D 구역.",
                "'제외하고 공격 지원을 바란다'는 메시지가 뜨면 해당 지원 구역으로 즉시 이동하세요.",
                "화면 중단에 QTE가 등장하면 마우스 왼쪽 클릭으로 파란색 또는 노란색 구역에 정확히 맞춥니다.",
                "로카고스가 창을 들고 주변에 파란 원을 표시하면 내려찍기 공격이므로 원 밖으로 피하세요(매우 아픔)."
            ],
            "tips": "파란 원 내려찍기만 피해도 구원의 비약 소모를 크게 줄일 수 있습니다.",
            "images": [
                img_item("g2", 5, "Ctrl + T → 이클립스 보스전 → 로카고스 이동"),
                img_item("g2", 6, "상단 A(핑크)/B(파랑)/C(초록)/D 메시지 구역 확인"),
                img_item("g2", 7, "화면 중단 QTE (파란색/노란색 구역 클릭)"),
                img_item("g2", 8, "창 내려찍기 파란 원 예고 — 즉시 범위 밖으로 회피")
            ]
        },
        {
            "id": "eclipse_etos",
            "name": "이클립스 2/6 — 에토스",
            "tierTag": "이클립스 6보스",
            "accBracket": "eclipse6",
            "minAcc": 1600,
            "minEta": 1,
            "cutline": {"acc": "1,600~1,650", "crit": "3,150", "coeff": "14,500", "etaLv": "Lv.1+"},
            "warpPath": "Ctrl + T → 이클립스 보스전 → 에토스 더블클릭",
            "weeklyReward": "이클립스 주간 시드 · 코어 파편",
            "prepItems": ["구원의 비약", "이클립스 코어 0진화 4강+", "해독/회복약"],
            "quickPattern": "12번개·3갈고리·6갈퀴·9시 바라보기 · 연막 탐색 · HP 30% 우측 횃불 점화 · 독구름 회피",
            "questId": "eclipse_boss",
            "calcBossId": "eclipse_6",
            "mechanics": [
                "문양 기믹 방향: 12시(번개) / 3시(갈고리) / 6시(갈퀴) / 9시 방향을 캐릭터가 바라보게 세팅하세요.",
                "에토스가 연막 스킬로 숨으면 주변을 돌며 보스를 찾으세요(공격 스킬 시전 중이면 숨은 곳으로 간파 가능).",
                "HP 30% 이하로 떨어져 보스가 숨으면 맵 우측에 존재하는 횃불들을 클릭해 보스를 다시 드러냅니다.",
                "바닥에 생성되는 독구름 장판 위에 서 있으면 중독 디버프가 중첩되므로 즉시 이탈하세요."
            ],
            "tips": "12(번개) / 3(갈고리) / 6(갈퀴) / 9시 시계 방향만 외우면 첫 트라이에도 쉽게 넘깁니다.",
            "images": [
                img_item("g2", 9, "Ctrl + T → 이클립스 보스전 → 에토스 이동"),
                img_item("g2", 10, "12시 번개 · 3시 갈고리 · 6시 갈퀴 · 9시 방향 바라보기"),
                img_item("g2", 11, "연막 스킬 은신 — 주변을 돌며 탐색"),
                img_item("g2", 12, "HP 30% 이하 은신 시 우측 횃불 클릭"),
                img_item("g2", 13, "독구름 장판 회피 (중독 디버프 중첩 주의)")
            ]
        },
        {
            "id": "eclipse_cheria",
            "name": "이클립스 3/6 — 체리아",
            "tierTag": "이클립스 6보스",
            "accBracket": "eclipse6",
            "minAcc": 1600,
            "minEta": 1,
            "cutline": {"acc": "1,600~1,650", "crit": "3,150", "coeff": "14,500", "etaLv": "Lv.1+"},
            "warpPath": "Ctrl + T → 이클립스 보스전 → 체리아 더블클릭",
            "weeklyReward": "이클립스 주간 시드 · 코어 파편",
            "prepItems": ["구원의 비약", "이클립스 코어 0진화 4강+"],
            "quickPattern": "시작 1타 후 7시 방향 끝으로 유인 · 파란 구역 & HP 30% 광폭화 독장판 회피",
            "questId": "eclipse_boss",
            "calcBossId": "eclipse_6",
            "mechanics": [
                "시작하자마자 보스를 한 대 쳐서 7시 방향 끝으로 유인하세요.",
                "유인 후 생성되는 폭탄과 파란색 표시 구역만 살짝 피해 주면서 딜링합니다.",
                "HP가 30% 이하로 떨어지면 광폭화와 함께 매우 아픈 독장판을 설치하므로 반드시 피하세요."
            ],
            "tips": "7시 유인만 성공하면 6보스 중 가장 무난하게 잡을 수 있는 보스입니다.",
            "images": [
                img_item("g2", 14, "Ctrl + T → 이클립스 보스전 → 체리아 이동"),
                img_item("g2", 15, "시작 1타 후 7시 방향 끝으로 유인"),
                img_item("g2", 16, "폭탄 및 파란색 공격 구역 회피"),
                img_item("g2", 17, "HP 30% 광폭화 독장판 — 매우 아프니 필수 회피")
            ]
        },
        {
            "id": "eclipse_matia",
            "name": "이클립스 4/6 — 마티아",
            "tierTag": "이클립스 6보스",
            "accBracket": "eclipse6",
            "minAcc": 1600,
            "minEta": 1,
            "cutline": {"acc": "1,600~1,650", "crit": "3,150", "coeff": "14,500", "etaLv": "Lv.1+"},
            "warpPath": "Ctrl + T → 이클립스 보스전 → 마티아 더블클릭",
            "weeklyReward": "이클립스 주간 시드 · 코어 파편",
            "prepItems": ["구원의 비약", "이클립스 코어 0진화 4강+"],
            "quickPattern": "보라색 진짜/가짜 배리어 구분 · HP 30% 전 파괴 유도 · 시계/반시계 폭탄 구름 맵 끝 회피",
            "questId": "eclipse_boss",
            "calcBossId": "eclipse_6",
            "mechanics": [
                "마티아가 설치하는 보라색 방어 배리어는 진짜/가짜가 존재합니다. HP 30% 이전 배리어 파괴를 유도하면 광폭화를 어느 정도 저지할 수 있습니다.",
                "HP 30% 이하 패턴에서는 폭탄을 설치하거나 시계/반시계 방향으로 폭탄 구름을 연쇄 폭발시킵니다.",
                "폭탄 폭발 시 맵 끝쪽으로 벗어나 안전 구역으로 피하세요.",
                "화염 장판 역시 피해가 매우 크므로 밟지 말고 외곽으로 이동하세요."
            ],
            "tips": "원본 게시글의 Ctrl+T 설명에 에토스가 오기재되어 있으나 실제 이동 대상은 '마티아'입니다.",
            "images": [
                img_item("g2", 18, "Ctrl + T → 이클립스 보스전 → 마티아 이동"),
                img_item("g2", 19, "보라색 방어 배리어 (진짜 / 가짜 구분)"),
                img_item("g2", 20, "HP 30% 광폭화 전 배리어 파괴 유도"),
                img_item("g2", 21, "시계/반시계 폭탄 구름 — 맵 끝 안전 구역으로 이동"),
                img_item("g2", 22, "화염 장판 회피")
            ]
        },
        {
            "id": "eclipse_tirolos",
            "name": "이클립스 5/6 — 티로로스",
            "tierTag": "이클립스 6보스",
            "accBracket": "eclipse6",
            "minAcc": 1600,
            "minEta": 1,
            "cutline": {"acc": "1,600~1,650", "crit": "3,150", "coeff": "14,500", "etaLv": "Lv.1+"},
            "warpPath": "Ctrl + T → 이클립스 보스전 → 티로로스 더블클릭",
            "weeklyReward": "이클립스 주간 시드 · 코어 파편",
            "prepItems": ["구원의 비약", "이클립스 코어 0진화 4강+"],
            "quickPattern": "6개 파란 구역 중 2번(회오리 석상: 보스 공격력 -50%) 파괴 → 파란 워프 복귀 후 처치",
            "questId": "eclipse_boss",
            "calcBossId": "eclipse_6",
            "mechanics": [
                "맵에 파란색 구역이 총 6개 존재하며, 각 구역에 들어가 석상을 파괴할 수 있습니다.",
                "초보자는 최소 2번 구역(회오리 석상) 하나라도 부수세요. 보스 공격력이 50% 감소합니다.",
                "석상을 파괴한 뒤 파란색 워프로 복귀해 티로로스를 처치하면 끝입니다."
            ],
            "tips": "석상 하나만 부숴도 생존 난이도가 절반 이하로 떨어집니다.",
            "images": [
                img_item("g2", 23, "Ctrl + T → 이클립스 보스전 → 티로로스 이동"),
                img_item("g2", 24, "6개 파란 구역 중 회오리 석상(공격력 -50%) 확인"),
                img_item("g2", 25, "석상 파괴 후 파란 워프로 복귀해 보스 처치")
            ]
        },
        {
            "id": "eclipse_lykos",
            "name": "이클립스 6/6 — 라이코스",
            "tierTag": "이클립스 6보스",
            "accBracket": "eclipse6",
            "minAcc": 1600,
            "minEta": 1,
            "cutline": {"acc": "1,600~1,650", "crit": "3,150", "coeff": "14,500", "etaLv": "Lv.1+"},
            "warpPath": "Ctrl + T → 이클립스 보스전 → 라이코스 더블클릭",
            "weeklyReward": "이클립스 주간 시드 · 코어 파편",
            "prepItems": ["구원의 비약", "이클립스 코어 0진화 4강+"],
            "quickPattern": "1타 후 10~11시 튀어나온 뼈로 유인 → '맹렬히 짖는다' 박치기 고정 → 빨간 장판 회피 프리딜",
            "questId": "eclipse_boss",
            "calcBossId": "eclipse_6",
            "mechanics": [
                "라이코스를 한 대 쳐서 맵 10시~11시 사이 튀어나온 뼈 쪽으로 유인합니다.",
                "'맹렬히 짖는다' 메시지와 함께 박치기 패턴이 나올 때까지 패턴을 피하며 대기합니다.",
                "라이코스가 뼈에 박히면 이후 박치기를 써도 더 이상 움직이지 않습니다! 빨간색 장판만 피하며 프리딜하세요."
            ],
            "tips": "5차 각성 이후에 클리어해야 시드 보상이 지급됩니다.",
            "images": [
                img_item("g2", 26, "Ctrl + T → 이클립스 보스전 → 라이코스 이동"),
                img_item("g2", 27, "10~11시 튀어나온 뼈 위치로 유인"),
                img_item("g2", 28, "뼈에 박힌 뒤 고정 상태 — 빨간 장판 피하며 프리딜")
            ]
        },
        {
            "id": "eclipse_commando",
            "name": "별동대 (피타 무기 평타 콘텐츠)",
            "tierTag": "중급 핵심",
            "accBracket": "1700",
            "minAcc": 1700,
            "minEta": 1,
            "cutline": {"acc": "1,700+", "crit": "3,200+", "coeff": "고정/평타", "etaLv": "Lv.1+"},
            "warpPath": "기억의 숲 전초기지 → NPC 데스포이나",
            "weeklyReward": "주 7회 · 1회당 4,000만 시드 (주 2억 8,000만 시드!)",
            "prepItems": ["회피의 쿠키(절대 회피 +30%)", "노작 피타 무기(+1강 필수!)", "부여석 3부옵(카테고리 1/7/16)", "자동 기본 공격 단축키"],
            "quickPattern": "스킬 사용 불가(평타 전용) · 피타 무기 +1강 필수 · 회피의 쿠키 복용 · 자동 평타 키 + 바닥 스킬 클릭",
            "questId": "eclipse_boss",
            "calcBossId": "eclipse_6",
            "mechanics": [
                "진입 전 아이템거래소에서 '회피의 쿠키'(절대 회피율 +30%, 보스 일부 공격 회피 가능)를 여러 개 구매하세요.",
                "노작 피타 무기를 구해 부여석으로 3개 부가옵션을 부여합니다(카테고리 중복 불가: 카테고리 1 / 카테고리 7 피격 시 주변 광역 피해 / 카테고리 16).",
                "중요: 하모닉 디플레이트 사용 시 노강 장비가 사라질 수 있으므로 반드시 강화로 +1강화를 해주세요!",
                "스킬 사용이 불가능하므로 ESC → 옵션 설정에서 '자동 기본 공격' 단축키를 지정해 보스에게 사용합니다.",
                "HP 회복 주머니에 가까이 이동해 클릭하면 회복되며, 좌측 하단 바닥에 떨어지는 전용 스킬을 먹어 쿨마다 쓰세요(잡몹 1분 뒤 보스 등장 시 집중 사용)."
            ],
            "tips": "주간 7회 × 4,000만 = 2억 8,000만 시드의 꿀 수입원! 피타 무기 세팅은 한 번만 만들어두면 계속 재사용합니다.",
            "images": [
                img_item("g1", 19, "별동대 주 7회 · 회당 4,000만 시드 보상"),
                img_item("g1", 20, "기억의 숲 전초기지 데스포이나 진입"),
                img_item("g1", 21, "거래소에서 회피의 쿠키(절대 회피 +30%) 구매"),
                img_item("g1", 22, "노작 피타 무기 준비 + 부여석 사용"),
                img_item("g1", 23, "피타 무기 부여석 3부옵 세팅"),
                img_item("g1", 24, "카테고리 1 / 7(피격 광역피해) / 16 중복 없이 부여"),
                img_item("g1", 25, "하모닉 디플레이트 소실 방지용 +1강화 필수!"),
                img_item("g1", 26, "평타 전용 전투 — HP 회복 주머니 클릭 회복"),
                img_item("g1", 27, "좌측 하단 바닥 전용 스킬 습득 후 클릭 사용"),
                img_item("g1", 28, "보스 강력한 피해/바닥 연막 패턴 주의"),
                img_item("g1", 29, "회피의 쿠키 효과 확인 (+30%)"),
                img_item("g1", 30, "ESC → 옵션에서 자동 기본 공격 단축키 설정")
            ]
        },
        {
            "id": "army_training",
            "name": "군대 훈련소 (5구역 클리어)",
            "tierTag": "중급 핵심",
            "accBracket": "1700",
            "minAcc": 1700,
            "minEta": 1,
            "cutline": {"acc": "1,700+", "crit": "3,200+", "coeff": "입문~중급", "etaLv": "Lv.1+"},
            "warpPath": "이클립스/전초기지 진입 (주 7회)",
            "weeklyReward": "주 7회 · 1회당 경험의 정수 2개 + 경험치 50억 + 3,000만 시드",
            "prepItems": ["피해 감소 세팅(몬스터 아픔)", "회복약", "기본 도핑"],
            "quickPattern": "9·12시 잡몹 소환 → 3시 결계 → 6시 군대 장교 → 중앙 헥토르 처치",
            "questId": "eclipse_boss",
            "calcBossId": "eclipse_6",
            "mechanics": [
                "맵에 표시된 5개 구역의 NPC를 눌러 각각 몬스터를 소환해 처치합니다.",
                "9시 · 12시: 잡몹 소환 (모두 처치)",
                "3시: 결계 소환 후 파괴",
                "6시: 군대 장교 처치",
                "중앙: 최종 보스 헥토르 처치 — 몬스터 공격력이 꽤 아프므로 피해 감소 세팅을 챙기면 안전합니다."
            ],
            "tips": "주 7회 돌면 경험의 정수 14개 + 2억 1,000만 시드 + 경험치 350억을 챙기는 핵심 숙제입니다.",
            "images": [
                img_item("g1", 38, "군대 훈련소 주 7회 보상 안내"),
                img_item("g1", 39, "훈련소 내부 5개 구역 배치도"),
                img_item("g1", 40, "각 구역 NPC 클릭 → 몬스터 소환"),
                img_item("g1", 41, "9시 · 12시 구역 잡몹 소환 및 처치"),
                img_item("g1", 42, "3시 결계 / 6시 군대 장교 처치"),
                img_item("g1", 43, "중앙 헥토르 처치 (피해 감소 세팅 권장)")
            ]
        },
        {
            "id": "siokahn_odin",
            "name": "시오칸하임 — 오딘 전면전",
            "tierTag": "주간 레이드",
            "accBracket": "1700",
            "minAcc": 1700,
            "minEta": 5,
            "cutline": {"acc": "1,700~1,750+", "crit": "3,300+", "coeff": "15,500", "etaLv": "Lv.5+"},
            "warpPath": "시오칸하임 오딘 전면전 진입 (주 7회)",
            "weeklyReward": "주 7회 · 1회 클리어 시 경험의 정수 1개",
            "prepItems": ["마법방어력 2,200 기준(약 150만 딜)", "기본 도핑"],
            "quickPattern": "앞쪽 고서 클릭('이 기록대로 진행한다') → 빨간 원 낙뢰 패턴 회피",
            "questId": "shiokan_odin",
            "calcBossId": "siokahn_odin",
            "mechanics": [
                "입장 후 앞의 고서를 클릭해 '이 기록대로 진행한다 (전투시작)'을 선택합니다.",
                "장비 마법방어력 2,200 기준 약 150만 대미지가 들어가며, 어려운 즉사기보다는 높은 내구성이 특징입니다.",
                "바닥에 빨간 원으로 예고되는 낙뢰 패턴(약 2초)만 피해주면서 꾸준히 딜링하세요."
            ],
            "tips": "시오칸하임 형제의 대장간(일일 1,500마리)과 병행하면 에타 성장 효율이 극대화됩니다.",
            "images": [
                img_item("g1", 44, "오딘 전면전 주 7회 (경험의 정수 1개)"),
                img_item("g1", 45, "앞쪽 고서 클릭 → 전투 시작"),
                img_item("g1", 46, "빨간 원 낙뢰 패턴 회피 (마방 2,200 기준 ~150만 딜)")
            ]
        },
        {
            "id": "orly_hell",
            "name": "오를리 방어전 (지옥 · 오방헬)",
            "tierTag": "상위 파티",
            "accBracket": "2150",
            "minAcc": 2150,
            "minEta": 5,
            "cutline": {"acc": "2,150", "crit": "3,800+", "coeff": "18,000+", "etaLv": "Lv.5+"},
            "warpPath": "팀 게시판 → '오방헬' 또는 '오방베스' 파티 합류",
            "weeklyReward": "보상 상자 · 경험치 (보통 오방지옥+베스티지 동시 진행)",
            "prepItems": ["명중 2,150 풀도핑 체크", "파티 합류"],
            "quickPattern": "파티원 따라 중앙 결계 근처에서 잡몹·보스 처리하며 결계 방어",
            "questId": "apeteria_normal",
            "calcBossId": "apeteria_normal",
            "mechanics": [
                "팀 게시판에서 '오방헬' 또는 '오방베스' 제목의 파티에 들어가 출발합니다.",
                "중앙의 결계를 몬스터로부터 지켜내는 단순한 구조입니다.",
                "파티원을 따라 중앙에서 소환되는 잡몹과 보스를 모두 처치하면 완료됩니다."
            ],
            "tips": "대부분의 파티가 오방 지옥 + 베스티지를 연속으로 진행하므로 두 공략을 함께 익혀두세요.",
            "images": [
                img_item("g1", 9, "팀 게시판 오방헬/오방베스 파티 검색"),
                img_item("g1", 10, "오를리 방어전 지옥 진입"),
                img_item("g1", 11, "지켜야 할 중앙 결계 확인"),
                img_item("g1", 12, "파티원 따라 중앙 잡몹·보스 처리")
            ]
        },
        {
            "id": "vestige",
            "name": "베스티지 (성난 빅테디)",
            "tierTag": "상위 파티",
            "accBracket": "2150",
            "minAcc": 2150,
            "minEta": 5,
            "cutline": {"acc": "2,150", "crit": "3,800+", "coeff": "18,000+", "etaLv": "Lv.5+"},
            "warpPath": "오방헬 종료 후 파티장 거울 클릭 진입",
            "weeklyReward": "성난 빅테디의 잔류사념(경험의 정수 2:1 교환) + 별사탕",
            "prepItems": ["명중 2,150 풀도핑", "파티장 따라가기"],
            "quickPattern": "시작 즉시 7시 구석 2분 대기(잡몹 무시) → 11시 성난 빅테디 처치",
            "questId": "apeteria_normal",
            "calcBossId": "apeteria_normal",
            "mechanics": [
                "파티장이 거울을 클릭해 진입합니다.",
                "시작하자마자 팀원들을 따라 맵 7시 구석으로 들어가 2분 동안 대기하세요(잡몹을 잡을 필요 없습니다).",
                "2분 대기 후 11시 방향으로 이동하면 성난 빅테디가 등장하며, 팀원과 함께 처치하면 끝!",
                "보상인 잔류사념은 더블클릭해 1개당 경험의 정수 2개로 교환 가능합니다."
            ],
            "tips": "7시에서 잡몹 치지 말고 얌전히 2분 대기하는 것만 지켜도 매너 파티원으로 환영받습니다.",
            "images": [
                img_item("g1", 13, "보통 오방지옥+베스티지 연속 진행"),
                img_item("g1", 14, "파티장 거울 클릭으로 베스티지 진입"),
                img_item("g1", 15, "시작 즉시 7시 구석 이동 → 2분 대기"),
                img_item("g1", 16, "대기 중 등장 잡몹 무시"),
                img_item("g1", 17, "2분 후 11시 방향 성난 빅테디 처치"),
                img_item("g1", 18, "보상 잔류사념(경험의 정수 2:1) + 별사탕")
            ]
        },
        {
            "id": "apeteria_normal",
            "name": "아페테리아 (일반)",
            "tierTag": "상위 레이드",
            "accBracket": "2150",
            "minAcc": 2150,
            "minEta": 5,
            "cutline": {"acc": "2,150", "crit": "4,000", "coeff": "19,000", "etaLv": "Lv.5+"},
            "warpPath": "팀 게시판 파티 진입 (주 7회)",
            "weeklyReward": "주 7회 · 1판당 1억 500만 시드 (주 7억 3,500만 시드!)",
            "prepItems": ["명중 2,150 풀도핑 필수", "방어구 연마 5 / 체력 연마 10+ 권장"],
            "quickPattern": "잡몹 무시 결계 직진 → 셀리니아코스 30% 광폭화 회피 → 12/9/6/3시 석상 2/2/2/2 → 키시니크 방어막 내부 딜",
            "questId": "apeteria_normal",
            "calcBossId": "apeteria_normal",
            "mechanics": [
                "파티 진입 콘텐츠로 명중 2,150만 맞추면 팀 게시판 파티에 수월하게 진입 가능합니다.",
                "초반 구간은 잡몹을 모두 무시하고 직진해 결계만 공격합니다.",
                "셀리니아코스: HP 30% 이하 광폭화 이후 패턴이 매우 아프므로 예고 구역을 꼭 회피하세요.",
                "셀리니아코스 처치 후 12시·9시·6시·3시 소환의 석상을 모두 파괴합니다(눈치껏 2/2/2/2 분산, 주변 잡몹 무시하고 석상만 타격).",
                "키시니크: 어려운 패턴은 없고, 보스 주변에 설치되는 방어막 안쪽으로 들어가 가만히 딜링하면 끝입니다."
            ],
            "tips": "주 7회 완주 시 7억 3,500만 시드를 확보할 수 있습니다. 계수·대미지 계산기에서 관통 컷(19,000)도 점검하세요.",
            "images": [
                img_item("g1", 31, "아페테리아 일반 주 7회 (회당 1억 500만 시드)"),
                img_item("g1", 32, "팀 게시판 파티 진입 (명중 2,150 기준)"),
                img_item("g1", 33, "초반 잡몹 무시하고 결계만 직진 공격"),
                img_item("g1", 34, "셀리니아코스 HP 30% 이하 광폭화 주의"),
                img_item("g1", 35, "12/9/6/3시 소환의 석상 2/2/2/2 분산"),
                img_item("g1", 36, "잡몹 무시하고 석상만 집중 파괴"),
                img_item("g1", 37, "키시니크 방어막 안쪽 진입 후 고정 딜링")
            ]
        },
        {
            "id": "apeteria_hard",
            "name": "아페테리아 (어려움)",
            "tierTag": "최상위 레이드",
            "accBracket": "2150",
            "minAcc": 2500,
            "minEta": 21,
            "cutline": {"acc": "2,500+", "crit": "4,600+", "coeff": "23,000", "etaLv": "Lv.21+"},
            "warpPath": "팀 게시판 파티 진입 (아페 일반과 보상 공유)",
            "weeklyReward": "상위 보상 · 주간 시드 (일반과 중복 불가)",
            "prepItems": ["명중 2,500+ / 관통 23,000", "파티 시너지(포이즌 노바·아리아 등)"],
            "quickPattern": "피해 감소 -45% 대응 · 전멸기 오브젝트/쫄 역할 사전 분담 · 시너지 겹침 극딜",
            "questId": "apeteria_normal",
            "calcBossId": "apeteria_hard",
            "mechanics": [
                "피해 감소 -45%, 일반 대비 높은 회피/방어 요구",
                "전멸기 전 오브젝트/쫄 처리 역할을 사전에 분담",
                "시너지 겹침(아리아·벼락치기·업라이징·포이즌 노바) 타이밍 맞추기"
            ],
            "tips": "아페테리아 일반과 주간 시드 보상이 겹치므로 어려움 클리어 가능 시 어려움 우선 선택!",
            "images": []
        },
        {
            "id": "emotion_chamber",
            "name": "감정 격리실 (2026.11)",
            "tierTag": "최신 레이드",
            "accBracket": "2150",
            "minAcc": 2500,
            "minEta": 41,
            "cutline": {"acc": "2,500+", "crit": "4,600+", "coeff": "23,000+", "etaLv": "Lv.41+"},
            "warpPath": "루비코나 지역 최상위 1인 콘텐츠 (주 3회)",
            "weeklyReward": "감정의 코어 조각(주 15개) · 시드",
            "prepItems": ["에타 Lv.65+ 권장(1인 콘텐츠)", "생존기 로테이션"],
            "quickPattern": "5격리실 순차 돌파 · 감정 디버프 스택 임계 전 정화 구역 이동",
            "questId": "emotion_chamber",
            "calcBossId": "apeteria_hard",
            "mechanics": [
                "5개 격리실 순서대로 돌파하며 각 방의 감정 디버프 스택 관리",
                "스택 임계 도달 전 정화 구역 이동으로 폭발 피해 방지",
                "후반 방에서는 방어 무시·최종 대미지 패시브(회랑/정의의 심판) 비중이 높음"
            ],
            "tips": "2026.11 최신 엔드 콘텐츠. 생존기 쿨타임을 미리 맞춰 들어가면 안정적입니다.",
            "images": []
        },
        {
            "id": "joy_sorrow",
            "name": "추종하는 환희 · 응시하는 슬픔",
            "tierTag": "루비코나 엔드",
            "accBracket": "2150",
            "minAcc": 2600,
            "minEta": 61,
            "cutline": {"acc": "2,600+", "crit": "4,800+", "coeff": "26,000~30,000", "etaLv": "Lv.61+"},
            "warpPath": "루비코나 최상위 레이드",
            "weeklyReward": "루비코나 주간 시드 한도 28억 (각 14억)",
            "prepItems": ["파티 능력치 감소 60% 상한", "관통 26,000~30,000"],
            "quickPattern": "피해 감소 -50%~-55% 구간 · 어려움 기준 클리어 권장",
            "questId": "apeteria_normal",
            "calcBossId": "joy_hard",
            "mechanics": [
                "루비코나 주간 시드 한도(28억 = 각 14억) 핵심 콘텐츠",
                "일반/어려움 선택 시 동일 보상 한도 공유 (어려움 기준 클리어 권장)",
                "피해 감소 -50%~-55%: 파티 능력치 감소 60% 상한 세팅이 사실상 필수"
            ],
            "tips": "계수·대미지 계산기에서 '추종하는 환희 (어려움)'(관통 컷 30,000)을 목표로 장비·인크립트 우선순위를 세우세요.",
            "images": []
        }
    ]

    eclipse_craft = {
        "title": "이클립스 장비 제작 & 채집·조제 라이센스 완벽 가이드",
        "prioritySets": {
            "magicDef4": {
                "key": "magicDef4",
                "label": "마방 캐릭터 4신기",
                "subtitle": "티치엘 · 벤야 · 이솔렛(마방) 등",
                "order": [
                    {"part": "1순위 · 갑옷", "note": "어비스 갑옷 직접 진화가 저렴해 가장 많이 먼저 제작"},
                    {"part": "2순위 · 무기", "note": "주력 대미지 계수·마방 상승 핵심"},
                    {"part": "3순위 · 손목", "note": "명중·마방·추가옵션 효율 우수"},
                    {"part": "4순위 · 투구", "note": "4신기 마지막 완성 부위"}
                ]
            },
            "normal3": {
                "key": "normal3",
                "label": "일반 딜러 3신기",
                "subtitle": "찌르기 · 베기 · 물복 · 마공 일반 딜러",
                "order": [
                    {"part": "1순위 · 무기", "note": "가장 큰 딜 상승 체감"},
                    {"part": "2순위 · 손목", "note": "명중·딜 보조 핵심 (이솔렛 서브검 예외 확인)"},
                    {"part": "3순위 · 날개", "note": "3신기 마지막 완성 부위"}
                ]
            }
        },
        "basePaths": [
            {
                "id": "bp_abyss",
                "title": "어비스 장비 직접 진화 (저렴할 때 추천)",
                "badge": "추천 (갑옷 등)",
                "desc": "엔키라 → 어비스 장비를 직접 제작·진화해 이클립스로 올리는 루트입니다. 갑옷처럼 어비스 시세가 저렴한 부위는 직접 진화가 경제적입니다.",
                "points": ["엔키라 → 어비스 → 이클립스 순차 진화", "시세 비교 후 저렴한 부위에 선택"]
            },
            {
                "id": "bp_fake",
                "title": "가짜 달여왕 군단의 무구 (데스포이나 제작)",
                "badge": "어비스 고가 시 대안",
                "desc": "어비스 완제품/재료가 너무 비쌀 때 기억의 숲 전초기지 NPC 데스포이나에게 군단 무구로 대체 제작할 수 있습니다.",
                "points": ["NPC 데스포이나에서 제작/교환", "달여왕 군단 훈장 600개(훈장 창고 확인) 활용"]
            }
        ],
        "roulaNegotiation": {
            "title": "재료 구매 & 로울라 호감도 10,000 + 20% 협상 루트",
            "steps": [
                "달여왕 군단 훈장 600개 준비 (인벤토리 훈장 창고 확인 · 데스포이나 교환 가능)",
                "아이템거래소에서 '달의 약초' 100개 구매",
                "'진정한 이름 40' 달성 후 로울라 호감도 10,000 이상 달성",
                "로울라 우클릭 → 호감도 아이템으로 '에너지 포션(대)' 먹이기 (1개당 +4 → 총 2,500개!)",
                "협상 버튼 클릭 → '35억' 입력 → 40~40.5억 협상 완료될 때까지 반복 → 20% 할인 가격으로 구매"
            ]
        },
        "licenseWarning": "6레벨 조제 주의(치명적 함정): '쉐도우퀸' 5개를 일괄 조합하면 1개만 나옵니다! 반드시 1개씩 개별 조합하세요.",
        "licenseSteps": [
            {"id": "lic_1", "level": "사전 준비", "title": "룬의 정원 NPC 우즈 식물 상자 구매", "detail": "조제 재료들은 룬의 정원 NPC 우즈가 판매하는 식물 상자에서 대부분 획득 가능합니다."},
            {"id": "lic_2", "level": "1~2레벨", "title": "채집 & 조제 기초 라이센스 진행", "detail": "우즈 식물 상자 재료와 기본 도감 레시피로 빠르게 레벨업을 진행합니다."},
            {"id": "lic_3", "level": "3~4레벨", "title": "주스 5개(그탑 3층 드랍) 조제 또는 구매", "detail": "그림자탑 3층 드랍 재료로 조제도감에서 제작하거나, 번거로우면 아이템거래소에서 구매하세요."},
            {"id": "lic_4", "level": "5레벨", "title": "룬의 원석 구매 + 각 룬 열매 2,000개 → 20개 조제", "detail": "식물 상자에서 각 룬 열매 2,000개씩 확보 후 룬의 원석과 조합해 20개를 조제합니다."},
            {"id": "lic_5", "level": "6레벨", "title": "쉐도우퀸 조합 (반드시 1개씩 개별 조합!)", "detail": "5개를 한꺼번에 넣으면 1개만 생성되는 함정이 있습니다. 꼭 1개씩 5번 나눠 조제하세요."}
        ],
        "partFragments": [
            {"part": "무기", "fragment": "가짜 달여왕 파편(무기)", "note": "거래소 구매 / 훈장 교환"},
            {"part": "갑옷", "fragment": "가짜 달여왕 파편(갑옷)", "note": "어비스 진화 시 가성비 우수"},
            {"part": "투구", "fragment": "가짜 달여왕 파편(투구)", "note": "마방 4신기 포함"},
            {"part": "손목", "fragment": "가짜 달여왕 파편(손목)", "note": "이솔렛 서브검은 손목 부가옵션 적용!"},
            {"part": "날개", "fragment": "가짜 달여왕 파편(날개)", "note": "일반 3신기 포함"},
            {"part": "머리", "fragment": "가짜 달여왕 파편(머리)", "note": "필요 시 후순위 제작"},
            {"part": "몸", "fragment": "가짜 달여왕 파편(몸)", "note": "필요 시 후순위 제작"},
            {"part": "다리", "fragment": "가짜 달여왕 파편(다리)", "note": "필요 시 후순위 제작"}
        ],
        "isolletNote": "이솔렛 예외: 서브검은 무기 슬롯에 장착되지만 부가옵션은 '손목' 부위 옵션이 적용됩니다.",
        "enhanceOrder": [
            {"step": "1단계", "title": "부가옵션 3개 부여", "detail": "장비 제작 완료 직후 부위에 맞는 부가옵션 3종을 부여합니다."},
            {"step": "2단계", "title": "+14 / +14 인챈트 2번 진행", "detail": "주스탯/방어 효율을 위해 +14 인챈트를 2회 진행합니다."},
            {"step": "3단계", "title": "해당 장비에 맞는 어빌리티 장착", "detail": "직업 및 부위에 맞는 어빌리티를 장착해 스펙을 마감합니다."},
            {"step": "4단계", "title": "+10 갑강권 + 100% 노패널티 주문서 + 신조의 눈물 → +12강", "detail": "※ +10 갑강권은 에타 Lv.21+ 관련 거래/사용 조건을 구매 전 반드시 확인하세요."}
        ],
        "images": [
            img_item("g1", 57, "이클립스 장비 제작 시작"),
            img_item("g1", 58, "달여왕 군단 훈장 600개 확인 (훈장 창고)"),
            img_item("g1", 59, "거래소에서 달의 약초 100개 구매"),
            img_item("g1", 60, "엔키라 → 어비스 갑옷 직접 진화 예시"),
            img_item("g1", 61, "어비스 진화 재료 확인"),
            img_item("g1", 62, "가짜 달여왕 군단의 무구 (NPC 데스포이나)"),
            img_item("g1", 63, "진정한 이름 40 + 로울라 호감도 10,000 달성"),
            img_item("g1", 64, "로울라 에너지 포션(대) 2,500개 (개당 +4)"),
            img_item("g1", 65, "협상 35억 입력 → 40~40.5억 완료 시까지 반복"),
            img_item("g1", 66, "20% 할인된 가격으로 재료 구매"),
            img_item("g1", 67, "조제 라이센스 퀘스트 진행"),
            img_item("g1", 68, "룬의 정원 NPC 우즈 식물 상자 · 그탑 3층 주스 5개"),
            img_item("g1", 69, "룬의 원석 + 각 룬 열매 2,000개 → 20개 조제"),
            img_item("g1", 70, "가짜 달여왕 파편 & 데스포이나 훈장 교환"),
            img_item("g1", 71, "부가옵션 3개 부여"),
            img_item("g1", 72, "+14 / +14 인챈트 2회 진행"),
            img_item("g1", 73, "장비 맞춤 어빌리티 장착"),
            img_item("g1", 74, "+10 갑강권 + 100% 노패널티 + 신조의 눈물 → +12강")
        ]
    }

    return {
        "fastRoute": fast_route,
        "bosses": bosses,
        "eclipseCraft": eclipse_craft
    }


def main() -> int:
    if not Path(CWEBP_BIN).exists():
        print(f"ERROR: cwebp not found at {CWEBP_BIN}", file=sys.stderr)
        return 1

    f1 = find_source_html("*오방헬베스*훈련소*아페일반*이클장비제작법*.html")
    f2 = find_source_html("*이클립스 보스공략과 루미나의 회랑*.html")
    print(f"Source 1: {f1.name}")
    print(f"Source 2: {f2.name}")

    imgs1 = extract_txc_images(f1)
    imgs2 = extract_txc_images(f2)
    print(f"Extracted raw txc-image counts: file1={len(imgs1)}, file2={len(imgs2)}")
    if len(imgs1) != 75 or len(imgs2) != 49:
        print(
            f"ERROR: Unexpected txc-image counts (expected 75 and 49, got {len(imgs1)} and {len(imgs2)})",
            file=sys.stderr,
        )
        return 1

    OUT_IMG_DIR.mkdir(parents=True, exist_ok=True)
    # Remove any stale files from previous runs
    for old in OUT_IMG_DIR.glob("g*_*.webp"):
        old.unlink()

    total_bytes = 0
    for idx, (ext, raw) in enumerate(imgs1[1:], start=1):
        dest = OUT_IMG_DIR / f"g1_{idx:02d}.webp"
        convert_to_webp(raw, ext, dest)
        total_bytes += dest.stat().st_size

    for idx, (ext, raw) in enumerate(imgs2[1:], start=1):
        dest = OUT_IMG_DIR / f"g2_{idx:02d}.webp"
        convert_to_webp(raw, ext, dest)
        total_bytes += dest.stat().st_size

    written = sorted(OUT_IMG_DIR.glob("g*_*.webp"))
    print(f"OK: Converted {len(written)} WebP files ({total_bytes / (1024 * 1024):.2f} MB) -> {OUT_IMG_DIR}")

    existing = json.loads(GUIDE_JSON_PATH.read_text(encoding="utf-8"))
    enrich = build_guide_enrichments()
    existing["version"] = "2026.12"
    existing["fastRoute"] = enrich["fastRoute"]
    existing["bosses"] = enrich["bosses"]
    existing["eclipseCraft"] = enrich["eclipseCraft"]

    GUIDE_JSON_PATH.write_text(json.dumps(existing, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"OK: Updated {GUIDE_JSON_PATH} ({len(existing['bosses'])} bosses, fastRoute, eclipseCraft)")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
