#!/usr/bin/env python3
"""Apply DCInside ver.261105 Burning+Leap, Gear Roadmap, Essentials, Extended Bosses & Hit Cutlines.

Updates (preserving all existing IDs, image mappings & unrelated fields):
  - data/newbie-guide.json (burningLeapTrack, essentialsCheatSheet, gearRoadmap)
  - data/guide-data.json (+4 bosses -> 26 total, +tips on excavation/training/commando/orly_hell)
  - data/calc-hit.json (+2 hunting grounds -> 37, updated cutlines, +1 bossCutline -> 4)
"""

from __future__ import annotations

import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
NEWBIE_PATH = ROOT / "data" / "newbie-guide.json"
GUIDE_PATH = ROOT / "data" / "guide-data.json"
HIT_PATH = ROOT / "data" / "calc-hit.json"


def update_newbie_json() -> None:
    d = json.loads(NEWBIE_PATH.read_text(encoding="utf-8"))

    d["burningLeapTrack"] = {
        "title": "버닝 + 도약 스타터 핵심 루트 (6단계)",
        "summary": "도약·버닝 러시 보상을 오사용 없이 챙기고 지하 요새의 망령·5차 각성까지 최단으로 돌파하는 트랙입니다.",
        "traps": [
            {"id": "trap_crown", "level": "danger", "title": "크라운(Alt+W) '아이템으로 교환' 함정 금지!", "text": "각성 재료를 크라운 '아이템으로 교환'에 넣으면 상점 판매처럼 소멸합니다. 절대 넣지 마세요!"},
            {"id": "trap_core", "level": "warn", "title": "머큐리얼 코어 = 부스탯 · 어비스 코어 = 주스탯", "text": "머큐리얼 6셋(대미지 +5%)은 전맵 적용되며 부스탯은 강화비가 절반입니다. 찔/베/마공 캐릭에게 '마법방어력'은 부스탯이 아닙니다!"},
            {"id": "trap_5th", "level": "danger", "title": "5차 각성 실수 방지", "text": "어헬(어비스 지옥)을 미리 돌면 5각 미션이 꼬입니다! 수영석 1개는 투투에서 엘소로 대체 구매하고, 융합된 수호자의 영혼석은 1개씩 조합하세요."},
        ],
        "steps": [
            {
                "id": "nb_bl_1",
                "stage": "B-1",
                "title": "필수 캐시템(펫 · 아바타 · 패스) & 펫 스킬",
                "summary": "버닝 무료 아바타 종료 전 15,000원 5세트나 이벤트 아바타를 챙기고, 즉시부화 펫·패스 효율을 확인합니다.",
                "bullets": [
                    "펫(필수 기본 장비): 생명의 원천 → 부활의 길 → 집중(막시민: 신속) → 경화(무한내구) or 강타 → 주속성 강화",
                    "펫 스탯: DEX 받고 클라드 모건에서 AGI Lv.1(500만)·DEX/AGI 증폭 Lv.1(각 1,000만) → 여유 시 눈사람 펫 보물찾기(3억)",
                    "패스: 불완전 시엔·엘소 상한·탐험 포인트·차감권(아페티리아 일반/어려움 진입 후 사용!) 가성비 최상",
                    "레벨업·스킬·룬·오방헬 소환 버튼은 마우스 올리고 '←' 방향키 꾹 누르면 고속 입력!",
                ],
                "images": [],
            },
            {
                "id": "nb_bl_2",
                "stage": "B-2",
                "title": "도약 보상 & 버닝 러시 13단계 '신조의 렐릭 1강' 교체",
                "summary": "도약 보상으로 4차·2극한·커프 100을 즉시 끝내고, 버닝 러시 13단계 완료 시 태양 렐릭을 신조의 렐릭으로 교체합니다.",
                "bullets": [
                    "도약 보상: 4차 2극한 · 주요 입장퀘 완료 · 연마류(연마강화5 · 고체1 · 고방1) · 태양 렐릭 · 라이도 커프 올스탯 100",
                    "버닝 러시 8단계(버닝 스페셜 스킬 상자): 도약 유저는 이미 완료되어 불필요, 비도약 유저는 전부 섭취",
                    "버닝 러시 13단계: '신조의 렐릭 1강 세트' 수령 후 태양의 렐릭 세트와 즉시 교체!",
                    "도약 유저는 라이도 커프 강화권(50→60)이 불필요하므로 혼동하지 마세요.",
                ],
                "images": [],
            },
            {
                "id": "nb_bl_3",
                "stage": "B-3",
                "title": "진행도 70% '신조의 성물 강화권' → DEX +50",
                "summary": "Alt+A 신조의 성물 콘텐츠가 열리자마자 진행도 70% 강화권을 반드시 DEX에 투자합니다.",
                "bullets": [
                    "Alt+A 개방 직후 DEX +50에 사용 (오사용 시 시드 손실 큼)",
                    "성물 순서: 주스탯·DEX·AGI 각 50 → 100까지는 시드, 100~200은 룬의 정원 투투 강화권(+10/~200, 주 2회 6만 엘소)!",
                ],
                "images": [],
            },
            {
                "id": "nb_bl_4",
                "stage": "B-4",
                "title": "진행도 100% 머큐리얼 · 어비스 코어 상자 선택",
                "summary": "코어 스탯은 해당 던전에서만 적용되지만, 세트 효과(대미지 +5%)는 전맵 적용됩니다.",
                "bullets": [
                    "머큐리얼 코어 상자: 부스탯(물방/명중/민첩/회피) 중 택1 — 강화 재료·비용 절반!",
                    "어비스 코어 상자: 뉴비는 주스탯(베기/찌르기/마공/마방) 택1 ('어비스코어 120' = 2진화 4강 6부위)",
                    "테시스 코어 던전 TP(보상 10배): 머큐리얼 200TP 3~4판, 어비스 500TP 7판이면 가루 대량 확보!",
                ],
                "images": [],
            },
            {
                "id": "nb_bl_5",
                "stage": "B-5",
                "title": "버닝 14단계 '지하 요새의 망령' 돌파",
                "summary": "7+1 기본 도핑과 사거리 증가 탐험 버프를 켜면 진아퀼 스펙에서도 안정적으로 클리어할 수 있습니다.",
                "bullets": [
                    "탐험 포인트(Alt+S) '사거리 증가' ON → 최대 사거리에서 포탑 타격 (피격 없이 파괴 가능)",
                    "QTE 2회(파란색 2번 or 노란색 1번) · 2회 실패 시 던전 퇴장 주의",
                    "진아퀼이 아프면 부여석으로 갑옷 '피해 저항 증가(최대 15%)', 신발 '이속 감소+피해 저항 증가' 세팅!",
                ],
                "images": [],
            },
            {
                "id": "nb_bl_6",
                "stage": "B-6",
                "title": "5차 각성 진입 주의 & 에타 1+1 이벤트 활용",
                "summary": "5각 이후 '경험의 정수 1+1'과 라피스 교환 효율이 크므로, 실수 없이 빠르게 진입하세요.",
                "bullets": [
                    "5각 미션에 어비스 보스전 각 3회가 있으므로 어헬을 먼저 돌지 말고 각성퀘와 함께 진행!",
                    "이미 돌았다면 패스/PC방 차감권으로 리셋 또는 5차 각성 결합 상자 활용",
                    "재료 '수호자의 영혼석' 1개는 룬의 정원 투투에서 90만 엘소로 대체 구매 가능 (거래소 80억+ 절약!)",
                    "조합 시 '융합된 수호자의 영혼석'은 반드시 1개씩 개별 조합!",
                ],
                "images": [],
            },
        ],
    }

    d["essentialsCheatSheet"] = {
        "title": "초보자 필수 설정 · 단축키 · 물약/도핑 7+1 · 코인 우선순위",
        "shortcuts": [
            {"key": "부가옵션 소모 토글", "desc": "무기 '장비 강화석 45% 추뎀' 활성/비활성 단축키 지정 → 잡몹 OFF / 보스 ON! (강화석은 우즈 판매)"},
            {"key": "← 방향키 키꾹", "desc": "버닝 레벨업 · 스킬 · 룬 스킬 · 오방헬 소환 버튼에 마우스 올리고 왼쪽 화살표 꾹 누르기"},
            {"key": "ESC → 게임 설정", "desc": "버프 UI '개별형'(아이콘 확인 편리) · 타겟팅 효과 '툴팁 박스 타겟'(보스 가시성 향상)"},
            {"key": "B / V / TAB", "desc": "B: NPC 강조 · V: 펫 창 · TAB: 타겟 전환 · ~ 일반채팅 / # 클럽채팅"},
            {"key": "자동 평타 (SPACE)", "desc": "기본 Alt+Space를 Space로 변경 후 스킬 1~7번과 콤보 (별동대·보스 편리)"},
            {"key": "룬 포인트 빠른 수급", "desc": "Ctrl+T 시오칸하임(일반) 네임드 ~30마리 1회씩 처치 + 맵 탐험 + NPC 호감도(U)"},
        ],
        "potions": [
            {"tier": "갑옷 12강 미만", "item": "改-라이프 포션(대) [투투 6엘소]", "note": "최대 회복 5만 (쿨타임 있음) + 이자벨 HP 회복 병행"},
            {"tier": "갑옷 12강 이상", "item": "神-라이프 포션(대) [투투 75엘소]", "note": "최대 회복 30만 + 스페셜 출석 물약(도트힐)"},
        ],
        "doping7plus1": [
            "이자벨의 비법(고정)",
            "이자벨의 비법(비율) — 퇴마사의 은총(20분) 대신 30분 맞춤",
            "이자벨의 비법(대미지)",
            "改-각성의 비약",
            "改-신뢰의 물약 (미신뢰작 +15 / 신뢰작 +34)",
            "일루미네이션 축제 음료 (대체: 엘티보 눈사람 특제 포션)",
            "신속 포션",
            "+1 마법 상점 정제된 주속성 앰플",
        ],
        "titlesByBudget": [
            {"budget": "무과금 (TP 보유)", "title": "명예의 서 [범 내려온다]", "stats": "주스탯 +50 / 피증 +20%", "where": "클라드/나르비크 루이노 (TP 500)"},
            {"budget": "무과금 (엘소)", "title": "명예의 서 [고귀한 자]", "stats": "주스탯 +40 / 피증 +20%", "where": "룬의 정원 투투 (7,500 엘소)"},
            {"budget": "무과금 (시드)", "title": "명예의 서 [고귀한 자]", "stats": "주스탯 +40 / 피증 +20%", "where": "켈티카 와리스 8번 (5,000만 시드)"},
            {"budget": "소~과금", "title": "청룡(70) / 푸른 뱀(80) / 적마(90)", "stats": "주스탯 +70 ~ +90", "where": "거래소 검색 구매 (중간단계 건너뛰기 OK)"},
        ],
        "explorationNote": "탐험 포인트(Alt+S): 경직 무시(경직 없는 캐릭 필수!) · 경험치 · 레어 · 공격력 · 사거리 증가 · 이동속도",
        "coinPriorities": [
            {"kind": "이벤트 코인", "order": "아바타 / 이클립스 코어 / 발굴지 → 성소 차감권 → 일루미·라이프·출첵 포션"},
            {"kind": "패스 코인", "order": "저자본: 엘소 상한 증가(10개) 최우선 · 시드 전환: 불완전 시엔/재설정/인챈트 비교 · 차감권은 아페 진입 후 사용!"},
        ],
    }

    d["gearRoadmap"] = {
        "title": "자본별 · 계열별 장비 세팅 로드맵 & 직작 실수 방지",
        "budgetTiers": [
            {"tier": "무과금", "goal": "내실 + 어비스 준비", "summary": "프시키-디펜시오(1억↓) → 선녀급 효과(10~30억) → 떡작 아퀼 5셋(35~45억, 진아퀼 시 생략) → 피타/어비스 무기·손목 → 12강 갑옷 → 5각(수영석3) → 고체/고방 → 어비스 5셋 → 아크론 아티"},
            {"tier": "500억", "goal": "이클 6보 (5각 에타1)", "summary": "피타/어비스 무기 + 12강 갑옷 + 어비스 손목 + 수영석 2개(1개 엘소 60만) + 선녀급 + 프X디 + 고체고방 마스터"},
            {"tier": "1,000억", "goal": "아일단 (5각 에타5)", "summary": "위 세팅 + 수영석 3개 즉시 구매 + 아크론 아티 + 어비스 방어구 5셋 (명중 2,150 달성!)"},
            {"tier": "3,000~5,000억", "goal": "아어단 · 이클 토벌 (에타10)", "summary": "이클 3/4신기(~2,500억) + 12강 갑옷 + 아크론 아티 + 100효과(350~450억) + 시에나 공증 30% (명중 2,350~2,450)"},
            {"tier": "1조+", "goal": "최결단 (에타21+)", "summary": "세크리드 3/4신기(6~8천억) + 어비스 한계/이클 방어구 + 이클 아티 + 100+ 효과 + 시에나"},
            {"tier": "3조+", "goal": "주화단 (에타41+)", "summary": "세크리드 4신기 + 이클 한계 방어구 + 180+ 고효과 + 회랑 칭호 + 코어 210+(3진 4강급)"},
        ],
        "matrices": {
            "single": {
                "label": "단일 (찔 · 베 · 마공)",
                "rows": [
                    ["투구", "아퀼루스", "어비스", "어비스", "어비스 떡/한계", "이클립스(4셋)"],
                    ["갑옷", "아퀼 / 12강 학원갑", "12강 학원갑", "12강 학원갑", "12강 한계 학원갑", "12강 한계 학원갑"],
                    ["무기", "아퀼루스", "어비스/피타 61작+", "어비스/피타 61작+", "이클립스(3신기)", "세크리드(3신기)"],
                    ["손목", "아퀼루스", "어비스", "어비스", "이클립스(3신기)", "세크리드(3신기)"],
                    ["머리", "아퀼루스", "어비스", "어비스", "어비스 떡/한계", "이클립스(4셋)"],
                    ["몸(윙)", "아퀼루스", "어비스 떡/한계", "어비스", "이클립스(3신기)", "세크리드(3신기)"],
                    ["손(건틀렛)", "아퀼루스", "어비스", "어비스", "어비스 떡/한계", "이클립스(4셋)"],
                    ["다리(부츠)", "아퀼루스", "어비스", "어비스", "어비스 떡/한계", "이클립스(4셋)"],
                    ["효과", "선녀 이하", "선녀~스텔라", "선녀~스텔라", "100효과", "180+ 고효과"],
                    ["칭호 / 아티", "청룡 / 프X디", "청룡·푸른뱀 / 프X디", "푸른뱀 / 프X디~아크론", "푸른뱀·적마 / 아크론~이클", "적마 / 이클~이클디"],
                ],
            },
            "hybrid": {
                "label": "복합 (물복 · 마검)",
                "rows": [
                    ["투구", "아퀼루스", "어비스", "어비스 단일한계", "어비스 쌍한계", "쌍한계 어비스 / 단일 이클"],
                    ["갑옷", "아퀼 / 12강 아퀼마갑", "12강 학원갑/마갑", "12강 학원갑/마갑", "12강 학원갑/이클마갑", "12강 한계 학원/이클마갑"],
                    ["무기", "아퀼루스", "어비스/피타 61작+", "어비스/피타 61작+", "이클립스(3신기)", "세크리드(3신기)"],
                    ["손목", "아퀼루스", "어비스", "어비스", "이클립스(3신기)", "세크리드(3신기)"],
                    ["머리", "아퀼루스", "어비스", "어비스 단일한계", "어비스 쌍한계", "쌍한계 어비스 / 단일 이클"],
                    ["몸(윙)", "아퀼루스", "어비스 떡/단일", "어비스", "이클립스(3신기)", "세크리드(3신기)"],
                    ["손(건틀렛)", "아퀼루스", "어비스", "어비스 단일한계", "어비스 쌍한계", "쌍한계 어비스 / 단일 이클"],
                    ["다리(부츠)", "아퀼루스", "어비스", "어비스 단일한계", "어비스 쌍한계", "쌍한계 어비스 / 단일 이클"],
                    ["효과", "선녀 이하", "선녀~스텔라", "선녀~스텔라", "100효과", "180+ 고효과"],
                    ["칭호 / 아티", "청룡 / 프X디", "청룡·푸른뱀 / 프X디", "푸른뱀 / 프X디~아크론", "푸른뱀·적마 / 아크론~이클", "적마·회랑 / 이클~이클디"],
                ],
            },
            "mdef": {
                "label": "마법 방어 (MR)",
                "rows": [
                    ["투구", "아퀼루스", "어비스", "어비스", "이클립스(4신기)", "세크리드(4신기)"],
                    ["갑옷", "아퀼루스", "12강 어비스", "12강 어비스", "12강 이클립스(4신기)", "12강 세크리드(4신기)"],
                    ["무기", "아퀼루스", "어비스/피타 61작+", "어비스/피타 61작+", "이클립스(4신기)", "세크리드(4신기)"],
                    ["손목", "아퀼루스", "어비스", "어비스", "이클립스(4신기)", "세크리드(4신기)"],
                    ["머리", "아퀼루스", "어비스", "어비스", "어비스 떡/한계", "이클립스(4셋)"],
                    ["몸(윙)", "아퀼루스", "어비스", "어비스", "어비스 떡/한계", "이클립스(4셋)"],
                    ["손(건틀렛)", "아퀼루스", "어비스", "어비스", "어비스 떡/한계", "이클립스(4셋)"],
                    ["다리(부츠)", "아퀼루스", "어비스", "어비스", "어비스 떡/한계", "이클립스(4셋)"],
                    ["효과", "선녀 이하", "선녀~스텔라", "선녀~스텔라", "100효과", "180+ 고효과"],
                    ["칭호 / 아티", "청룡 / 프신디", "청룡·푸른뱀 / 프신디", "푸른뱀 / 프신디~아크론", "푸른뱀·적마 / 아크론~이클", "적마 / 이클~이클디"],
                ],
            },
        },
        "craftRules": [
            {"title": "무기 +12강 비필수 · 갑옷 +12강 필수", "detail": "무기 +12강은 4타 범위기 대장간 1킬용(5타 선택, 6타 비추천). 갑옷 +12강은 필수(HP 아퀼 18만+ / 어비스 20~24만+)."},
            {"title": "방어구 5셋 업글 우선순위", "detail": "명중(손 건틀렛) → 크리티컬(머리 아뮬렛) → 주스탯(몸 윙 / 마방 투구) → 회피(신발 부츠, 최후순위)."},
            {"title": "노란색 인챈트 & 동그라미 체크 필수!", "detail": "일회용(흰색)보다 축복치 없는 노란색 주문서(2%, 기댓값 50회) 추천. 스탯 좌측 동그라미 체크 안 하면 +4~+6 사고 발생!"},
            {"title": "룬계정 귀속 제작 절대 금지", "detail": "장비 직작 시 룬계정 귀속으로 만들면 다음 진화 단계까지 영구 거래 불가!"},
            {"title": "진아퀼 생존 부가옵션 교체", "detail": "너무 아프면 부여석(우즈 500만)으로 갑옷 '피해 저항 증가(최대 15%)', 신발 '이속 감소+피해 저항 증가' 세팅."},
            {"title": "+10강 / 훈장 / 인장 사기 방지", "detail": "아크론 훈장(50개 ~2억) · 달여왕 인장(73~75억) · +10강은 담보 또는 고에타 거래자와 진행(사칭 사기 주의!)."},
        ],
    }

    NEWBIE_PATH.write_text(json.dumps(d, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


def update_guide_json() -> None:
    d = json.loads(GUIDE_PATH.read_text(encoding="utf-8"))
    by_id = {b["id"]: b for b in d["bosses"]}

    # Enrich existing 4 bosses with ver.261105 tips
    if "excavation_dungeon" in by_id:
        b = by_id["excavation_dungeon"]
        b["tips"] = "★상급 조각 타이밍: 제한 해제 전 96/116 → 해제 후 99/119/136! 영롱한 보석(중딜 1~3%)은 레어도핑 ON으로 획득 후, 광물용으로 로글베글+레어도핑 OFF 권장."
        extra = "신광물의 적중검은 '피해 저항 6%' 최우선, 가공된 광물은 '주스탯 15' 최우선!"
        if extra not in b["mechanics"]:
            b["mechanics"].append(extra)

    if "army_training" in by_id:
        b = by_id["army_training"]
        tip_add = "빠른 2묶음 몰이: 12시 몹 열어 9시로 몰아 동시 처치 · 6시+중앙 몹 열어 3시에서 한 번에 처치!"
        if tip_add not in b["mechanics"]:
            b["mechanics"].append(tip_add)

    if "eclipse_commando" in by_id:
        b = by_id["eclipse_commando"]
        tip_add = "콤보 캐릭터 팁: '돈던지기'와 자동 기본 공격 단축키를 같이 활용해 보스 콤보 유지!"
        if tip_add not in b["mechanics"]:
            b["mechanics"].append(tip_add)

    if "orly_hell" in by_id:
        b = by_id["orly_hell"]
        b["weeklyReward"] = "경험의 정수 7개 + 2.1억 시드 (보통 오방헬+베스티지 동시 진행)"
        tip_add = "파장 팁: 퀵슬롯 위 소환 버튼에 마우스 올리고 '←' 방향키 꾹 누르면 고속 소환! 명중 부족 시 이자벨 묘약(비율→고정)/통찰의 비약."
        if tip_add not in b["mechanics"]:
            b["mechanics"].append(tip_add)

    new_bosses = [
        {
            "id": "underground_wraith",
            "name": "지하 요새의 망령 (버닝 14단계 관문)",
            "tierTag": "버닝 핵심 관문",
            "accBracket": "1500",
            "minAcc": 1200,
            "minEta": 0,
            "cutline": {"acc": "1,200+", "crit": "2,000+", "coeff": "입문", "etaLv": "제한 없음"},
            "warpPath": "버닝 러시 14단계 / 어비스 지하 요새의 망령",
            "weeklyReward": "버닝 14단계 돌파 보상 (아티·효과·7+1도핑 권장)",
            "prepItems": ["탐험 버프 '사거리 증가'", "7+1 기본 도핑", "회피의 쿠키 / 부활 포션"],
            "quickPattern": "사거리 증가 켜고 최대 사거리 포탑 파괴 → QTE 2회(파랑 2번 or 노랑 1번, 2실패 시 퇴장)",
            "questId": "jellyppi_guide",
            "calcBossId": "eclipse_6",
            "mechanics": [
                "포탑 파괴 → 몬스터 처치 → QTE 2회 진행 (파란색 2번 또는 노란색 1번 성공).",
                "QTE를 2번 실패하면 던전에서 강제 퇴장되므로 집중해서 클릭하세요.",
                "지정/직선 범위기 캐릭은 탐험 버프 '사거리 증가'를 켜고 최대 사거리에서 포탑을 공격하면 안전합니다.",
            ],
            "tips": "어렵다면 프시키-디펜시오, 기본 효과, 펫 스킬, 룬 레벨링, 성물 강화 후 7+1 풀도핑으로 도전하세요.",
            "images": [],
        },
        {
            "id": "shinjo_nest",
            "name": "신조의 둥지 (어려움 · 신어)",
            "tierTag": "4각 핵심 파밍",
            "accBracket": "1500",
            "minAcc": 1350,
            "minEta": 0,
            "cutline": {"acc": "1,350+", "crit": "2,400+", "coeff": "입문", "etaLv": "제한 없음"},
            "warpPath": "Ctrl+T → 신조의 둥지 (일반 → 어려움)",
            "weeklyReward": "주 7회 · 약 2.52억 시드 + 신조의 기운(Alt+A 성물)",
            "prepItems": ["명중 1,350+", "수정석 우선 파괴"],
            "quickPattern": "초반 잡몹 방 '수정석' 선파괴 → 2넴 꼬리 선처치 → 보스 전 둥지 방 중앙 몰이",
            "questId": "shinjo_relic",
            "calcBossId": "eclipse_6",
            "mechanics": [
                "초반 라운드 잡몹 맵에서는 반드시 '수정석'을 먼저 부순 뒤 범위 딜을 넣으세요 (파티 민폐 주의!).",
                "2번째 네임드는 '꼬리'를 최우선으로 빠르게 처치합니다.",
                "보스방 전 둥지 맵에서는 나에게 어그로가 끌린 몹만 몰아 가운데로 이동해 잡습니다.",
                "딜 400~500만 이상이면 솔플이 빠르며, 파티/솔플 보상 차이는 없습니다.",
            ],
            "tips": "클리어 시 얻는 '신조의 기운'으로 Alt+A 신조의 성물(주스탯·DEX·AGI 50→100→투투 강화권 200)을 올리세요.",
            "images": [],
        },
        {
            "id": "ancient_relic_sanctuary",
            "name": "고대 렐릭의 성소 (신조의 렐릭)",
            "tierTag": "주간 핵심 내실",
            "accBracket": "1500",
            "minAcc": 1350,
            "minEta": 0,
            "cutline": {"acc": "1,350~2,450", "crit": "2,500+", "coeff": "단계별", "etaLv": "단계별"},
            "warpPath": "Ctrl+T → 고대 렐릭의 성소 (신조, 주 7회)",
            "weeklyReward": "주 7회 · 신조의 렐릭 강화 재료 (높은 단계 몰아 강화 추천)",
            "prepItems": ["신조의 렐릭 장착", "TAB 키 타겟 확인"],
            "quickPattern": "12/3/6시 미션(딜 세면 3시만) · 3시 TAB '주시/피함' 판별 · 공중 돌진 시 3/6시 골목 대피",
            "questId": "shinjo_relic",
            "calcBossId": "eclipse_6",
            "mechanics": [
                "찔/베/마공 캐릭은 '펜던트', 마방 캐릭은 '브레이슬릿'을 우선 강화합니다.",
                "단계가 높을수록 강화 성공 확률이 올라가므로 재료를 모았다가 높은 단계에서 강화하세요.",
                "딜이 약하면 12·3·6시 미션 전부, 강하면 3시만 수행합니다. 3시 '주시/피함'은 TAB 키로 몬스터 상태창을 보며 판별!",
                "신조가 공중에 떠서 돌진하면 3시·6시 골목 안으로 숨어 패턴 종료 후 나오세요.",
            ],
            "tips": "명중컷 참고: 7~10단계 1,700 / 11~13단계 2,400~2,450 / 14~20단계 2,450~2,500.",
            "images": [],
        },
        {
            "id": "abandon_road",
            "name": "어밴던로드 (4~5단계 · 마정석)",
            "tierTag": "주간 시드 파밍",
            "accBracket": "1500",
            "minAcc": 1050,
            "minEta": 0,
            "cutline": {"acc": "1,050 (5단계)", "crit": "1,800+", "coeff": "입문", "etaLv": "제한 없음"},
            "warpPath": "Shift+M 월드맵 좌측 상단 던전 입구 (3지역 × 주 10회)",
            "weeklyReward": "주 10회 효율컷 × 3지역(필멸/카디프/오를란느) · 금화 주머니(50만/개)",
            "prepItems": ["입장 시드", "켈티카 왕성가 NPC 아크레아 난이도 상승"],
            "quickPattern": "잡몹 3구간 → 보스 1구간 · 보스 전 '누' 20개 강탈 주의 · 도박은 스킬의 달인만!",
            "questId": "catacomb",
            "calcBossId": "eclipse_6",
            "mechanics": [
                "필멸의 땅 / 카디프 / 오를란느 3개 지역을 4~5단계로 올려 각 10회씩 돕니다 (11회부터는 입장료가 더 커서 비추!).",
                "보스방 이전 '누'는 마정석 20개를 뺏어가므로 주의하고, 보스방 '누'를 잡으면 누적 일부를 되찾습니다.",
                "종료 후 도박 NPC는 대부분 무시하고 '스킬의 달인' 정도만 눌러볼 만합니다.",
                "타이탄 보스: HP 70% 끌어당김+스턴 & 마법진 구슬 패턴을 회피하세요.",
            ],
            "tips": "6단계는 효율 대비 요구 명중(1,600~1,650)이 높으므로 뉴비는 5단계 유지를 권장합니다.",
            "images": [],
        },
    ]

    existing = {b["id"] for b in d["bosses"]}
    for nb in new_bosses:
        if nb["id"] in existing:
            d["bosses"] = [nb if b["id"] == nb["id"] else b for b in d["bosses"]]
        else:
            d["bosses"].append(nb)

    GUIDE_PATH.write_text(json.dumps(d, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


def update_calc_hit_json() -> None:
    d = json.loads(HIT_PATH.read_text(encoding="utf-8"))
    hg_by_id = {g["id"]: g for g in d["huntingGrounds"]}

    if "eclipse_raid" in hg_by_id:
        hg_by_id["eclipse_raid"]["minAcc"] = 2400
        hg_by_id["eclipse_raid"]["maxAcc"] = 2450
    if "apeteria_hard_hg" in hg_by_id:
        hg_by_id["apeteria_hard_hg"]["minAcc"] = 2400
        hg_by_id["apeteria_hard_hg"]["maxAcc"] = 2450
    if "final_battle" in hg_by_id:
        hg_by_id["final_battle"]["minAcc"] = 2450
        hg_by_id["final_battle"]["maxAcc"] = 2500

    add_hgs = [
        {"id": "colorless_land", "group": "주요 보스 · 사냥터", "name": "색을 잃은 땅", "minAcc": 2400, "maxAcc": 2450},
        {"id": "golgoda_vanguard", "group": "주요 보스 · 사냥터", "name": "골고다 협곡 선봉대", "minAcc": 2450, "maxAcc": 2450},
    ]
    for nh in add_hgs:
        if nh["id"] not in hg_by_id:
            d["huntingGrounds"].append(nh)

    bc_by_id = {c["id"]: c for c in d["bossCutlines"]}
    if "abyss_shinjo" not in bc_by_id:
        d["bossCutlines"].insert(0, {
            "id": "abyss_shinjo",
            "name": "어비스 지옥 · 신조 어려움",
            "acc": 1350,
            "crit": 2400,
            "questId": "abyss_treasure",
            "sub": "4각 핵심 파밍 컷라인 (ver.261105)",
            "tone": "mint",
        })
    if "apeteria_hard" in bc_by_id:
        bc_by_id["apeteria_hard"]["acc"] = 2450
        bc_by_id["apeteria_hard"]["sub"] = "최상위 보스 풀도핑 컷라인 (ver.261105)"

    HIT_PATH.write_text(json.dumps(d, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


def main() -> int:
    update_newbie_json()
    update_guide_json()
    update_calc_hit_json()
    print("OK: Applied DCInside ver.261105 updates to newbie-guide.json, guide-data.json, calc-hit.json")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
