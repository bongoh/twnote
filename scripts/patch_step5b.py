#!/usr/bin/env python3
"""Step 5-B: Accuracy cutlines/titles, event fixed-spec items, medals/cash guide tab, defIgnPct & (연격) delay."""

import json
import shutil
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent


def replace_exact(src: str, old: str, new: str, label: str, count: int = 1) -> str:
    found = src.count(old)
    if found != count:
        raise RuntimeError(f"[{label}] 대상 문자열 매칭 실패 (기대 {count}건, 실제 {found}건)")
    return src.replace(old, new, count)


def patch_calc_hit_json() -> None:
    p = ROOT / "data" / "calc-hit.json"
    d = json.loads(p.read_text(encoding="utf-8"))

    # 1) calcTypes add 마법 베기
    ctypes = d.get("calcTypes") or []
    if "마법 베기" not in ctypes:
        idx = ctypes.index("물리 복합") + 1 if "물리 복합" in ctypes else len(ctypes)
        ctypes.insert(idx, "마법 베기")
        d["calcTypes"] = ctypes

    # 2) titles add Burning Rush Master
    titles = d.get("titles") or []
    if not any(t.get("id") == "burning_rush_master" for t in titles):
        titles.append({
            "id": "burning_rush_master",
            "name": "Burning Rush Master (버닝 · 올스탯+10 · 경치+30%)",
            "acc": 10,
            "crit": 10,
        })
        d["titles"] = titles

    # 3) bossCutlines extend (keep existing 4 + add 오방베스, 주화단 환희/슬픔 일반·어려움)
    cutlines = d.get("bossCutlines") or []
    existing_ids = {c.get("id") for c in cutlines}
    extra_cutlines = [
        {
            "id": "orly_vestige",
            "name": "오방베스 (오방헬 · 베스티지)",
            "acc": 2150,
            "crit": 4000,
            "questId": "apeteria_normal",
            "sub": "베스티지(명중 1,800+) + 오를리 방어전 지옥(명중 2,150 / 크리 4,000) 묶음 파티",
            "tone": "sky",
        },
        {
            "id": "joy_sorrow_normal",
            "name": "추종하는 환희 · 응시하는 슬픔 (일반 · 주화단)",
            "acc": 2650,
            "crit": 4300,
            "questId": "emotion_chamber",
            "sub": "주화단 진입 구간 (에타 41+ · 마을 스탯 3,100+ · 공허 2,500+)",
            "tone": "peach",
        },
        {
            "id": "joy_sorrow_hard",
            "name": "추종하는 환희 · 응시하는 슬픔 (어려움)",
            "acc": 2950,
            "crit": 4600,
            "questId": "emotion_chamber",
            "sub": "최상위 엔드 세크리드 구간 (감정 격리실과 주간 SEED 한도 공유)",
            "tone": "lavender",
        },
    ]
    added = 0
    for ec in extra_cutlines:
        if ec["id"] not in existing_ids:
            cutlines.append(ec)
            added += 1
    d["bossCutlines"] = cutlines

    p.write_text(json.dumps(d, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"OK: data/calc-hit.json patched (bossCutlines +{added} -> 총 {len(cutlines)}종, titles={len(titles)})")


def patch_items_json_event_gear() -> None:
    p = ROOT / "data" / "items.json"
    items = json.loads(p.read_text(encoding="utf-8"))
    existing_ids = {it.get("id") for it in items}
    next_idx = max([int(it.get("dataIndex", i)) for i, it in enumerate(items)] + [0]) + 1

    event_items = [
        {
            "id": "ev_true_aquilus_weapon",
            "name": "[E] 眞-아퀼루스 무기 (버닝 지원)",
            "slot": "무기",
            "subType": "이벤트 지원",
            "optionSlot": "무기",
            "isSubWeapon": False,
            "tier": "이벤트/지원",
            "isEvent": True,
            "fixedSpec": True,
            "attackType": "공통",
            "level": 300,
            "wear": "Lv 300 (New 버닝 러시 지원 · 고정)",
            "isNew": True,
            "labels": ["EVENT"],
            "icon": "equipment/아퀼루스_소드.png",
            "baseStats": {"찌르기": 300, "베기": 300, "물리방어": 40, "마법공격": 300, "마법방어": 300, "명중": 39, "회피": 33, "민첩": 33, "크리티컬": 33},
            "maxStats": {"찌르기": 300, "베기": 300, "물리방어": 40, "마법공격": 300, "마법방어": 300, "명중": 39, "회피": 33, "민첩": 33, "크리티컬": 33},
            "statRanges": {"찌르기": "300", "베기": "300", "마법공격": "300", "마법방어": "300", "명중": "39", "크리티컬": "33"},
            "recommendedOptions": ["지급 고정 부가옵션 (전이 불가)"],
            "recommendedAbilities": ["심연/상실 무기 어빌리티"],
            "sourceQuestIds": ["jellyppi_guide"],
            "note": "New 버닝 러시 지원 고정 스펙 — 선택 스탯 인챈트 최대치 적용 · 진화/매직리폼/상속/부가옵션 전이 불가",
        },
        {
            "id": "ev_true_aquilus_armor",
            "name": "[E] 眞-아퀼루스 갑옷 (버닝 지원)",
            "slot": "갑옷",
            "subType": "이벤트 지원",
            "optionSlot": "갑옷",
            "isSubWeapon": False,
            "tier": "이벤트/지원",
            "isEvent": True,
            "fixedSpec": True,
            "attackType": "공통",
            "level": 300,
            "wear": "Lv 300 (New 버닝 러시 지원 · 고정)",
            "isNew": True,
            "labels": ["EVENT"],
            "icon": "equipment/아퀼루스_아머.png",
            "baseStats": {"물리방어": 240, "마법방어": 230, "명중": 90, "회피": 136, "크리티컬": 60},
            "maxStats": {"물리방어": 240, "마법방어": 230, "명중": 90, "회피": 136, "크리티컬": 60},
            "statRanges": {"물리방어": "240", "마법방어": "230", "명중": "90", "회피": "136", "크리티컬": "60"},
            "recommendedOptions": ["지급 고정 부가옵션 (전이 불가)"],
            "recommendedAbilities": ["상실의 마법 보호(갑옷)"],
            "sourceQuestIds": ["jellyppi_guide"],
            "note": "New 버닝 러시 지원 고정 스펙 — 진화/매직리폼/상속/부가옵션 전이 불가",
        },
        {
            "id": "ev_true_aquilus_wrist",
            "name": "[E] 眞-아퀼루스 손목 (버닝 지원)",
            "slot": "손목",
            "subType": "이벤트 지원",
            "optionSlot": "손목",
            "isSubWeapon": False,
            "tier": "이벤트/지원",
            "isEvent": True,
            "fixedSpec": True,
            "attackType": "공통",
            "level": 300,
            "wear": "Lv 300 (New 버닝 러시 지원 · 고정)",
            "isNew": True,
            "labels": ["EVENT"],
            "icon": "equipment/아퀼루스_리스트.png",
            "baseStats": {"찌르기": 156, "베기": 156, "마법공격": 158, "마법방어": 178, "명중": 86, "회피": 168, "민첩": 168, "크리티컬": 59},
            "maxStats": {"찌르기": 156, "베기": 156, "마법공격": 158, "마법방어": 178, "명중": 86, "회피": 168, "민첩": 168, "크리티컬": 59},
            "statRanges": {"찌르기": "156", "베기": "156", "마법공격": "158", "마법방어": "178", "명중": "86", "크리티컬": "59"},
            "recommendedOptions": ["지급 고정 부가옵션 (전이 불가)"],
            "recommendedAbilities": ["상실의 마법 보호(손목)"],
            "sourceQuestIds": ["jellyppi_guide"],
            "note": "New 버닝 러시 지원 고정 스펙 — 진화/매직리폼/상속/부가옵션 전이 불가",
        },
        {
            "id": "ev_true_aquilus_helm",
            "name": "[E] 眞-아퀼루스 헬름 (버닝 지원)",
            "slot": "투구",
            "subType": "투구",
            "optionSlot": "투구",
            "isSubWeapon": False,
            "tier": "이벤트/지원",
            "isEvent": True,
            "fixedSpec": True,
            "attackType": "공통",
            "level": 300,
            "wear": "Lv 300 (버닝 지원 · 고정)",
            "isNew": True,
            "labels": ["EVENT"],
            "icon": "equipment/아퀼루스_헬름.png",
            "baseStats": {"찌르기": 113, "베기": 115, "물리방어": 105, "마법공격": 115, "마법방어": 121, "명중": 81, "회피": 81, "민첩": 81, "크리티컬": 57},
            "maxStats": {"찌르기": 113, "베기": 115, "물리방어": 105, "마법공격": 115, "마법방어": 121, "명중": 81, "회피": 81, "민첩": 81, "크리티컬": 57},
            "statRanges": {"찌르기": "113", "베기": "115", "물리방어": "105", "마법공격": "115", "마법방어": "121", "명중": "81", "크리티컬": "57"},
            "recommendedOptions": ["지급 고정 부가옵션 (전이 불가)"],
            "recommendedAbilities": ["전설 스킬 공격력 증가"],
            "sourceQuestIds": ["jellyppi_guide"],
            "note": "New 버닝 러시 지원 5셋 투구 — 진화/전이 불가",
        },
        {
            "id": "ev_true_aquilus_head",
            "name": "[E] 眞-아퀼루스 아뮬렛 (버닝 지원)",
            "slot": "머리",
            "subType": "머리",
            "optionSlot": "머리",
            "isSubWeapon": False,
            "tier": "이벤트/지원",
            "isEvent": True,
            "fixedSpec": True,
            "attackType": "공통",
            "level": 300,
            "wear": "Lv 300 (버닝 지원 · 고정)",
            "isNew": True,
            "labels": ["EVENT"],
            "icon": "equipment/아퀼루스_아뮬렛.png",
            "baseStats": {"찌르기": 113, "베기": 115, "물리방어": 92, "마법공격": 113, "마법방어": 124, "명중": 79, "회피": 79, "민첩": 79, "크리티컬": 55},
            "maxStats": {"찌르기": 113, "베기": 115, "물리방어": 92, "마법공격": 113, "마법방어": 124, "명중": 79, "회피": 79, "민첩": 79, "크리티컬": 55},
            "statRanges": {"찌르기": "113", "베기": "115", "마법공격": "113", "마법방어": "124", "명중": "79", "크리티컬": "55"},
            "recommendedOptions": ["지급 고정 부가옵션 (전이 불가)"],
            "recommendedAbilities": ["최상급 속성 룬석"],
            "sourceQuestIds": ["jellyppi_guide"],
            "note": "New 버닝 러시 지원 5셋 머리 — 진화/전이 불가",
        },
        {
            "id": "ev_true_aquilus_wing",
            "name": "[E] 眞-아퀼루스 윙 (버닝 지원)",
            "slot": "몸",
            "subType": "몸",
            "optionSlot": "몸",
            "isSubWeapon": False,
            "tier": "이벤트/지원",
            "isEvent": True,
            "fixedSpec": True,
            "attackType": "공통",
            "level": 300,
            "wear": "Lv 300 (버닝 지원 · 고정)",
            "isNew": True,
            "labels": ["EVENT"],
            "icon": "equipment/아퀼루스_윙.png",
            "baseStats": {"찌르기": 116, "베기": 116, "물리방어": 96, "마법공격": 116, "마법방어": 118, "명중": 78, "회피": 82, "민첩": 82, "크리티컬": 58},
            "maxStats": {"찌르기": 116, "베기": 116, "물리방어": 96, "마법공격": 116, "마법방어": 118, "명중": 78, "회피": 82, "민첩": 82, "크리티컬": 58},
            "statRanges": {"찌르기": "116", "베기": "116", "마법공격": "116", "마법방어": "118", "명중": "78", "크리티컬": "58"},
            "recommendedOptions": ["지급 고정 부가옵션 (전이 불가)"],
            "recommendedAbilities": [],
            "sourceQuestIds": ["jellyppi_guide"],
            "note": "New 버닝 러시 지원 5셋 몸 — 진화/전이 불가",
        },
        {
            "id": "ev_true_aquilus_hand",
            "name": "[E] 眞-아퀼루스 건틀렛 (버닝 지원)",
            "slot": "손",
            "subType": "손",
            "optionSlot": "손",
            "isSubWeapon": False,
            "tier": "이벤트/지원",
            "isEvent": True,
            "fixedSpec": True,
            "attackType": "공통",
            "level": 300,
            "wear": "Lv 300 (버닝 지원 · 고정)",
            "isNew": True,
            "labels": ["EVENT"],
            "icon": "equipment/아퀼루스_건틀렛.png",
            "baseStats": {"찌르기": 112, "베기": 112, "물리방어": 90, "마법공격": 112, "마법방어": 112, "명중": 130, "회피": 78, "민첩": 78, "크리티컬": 60},
            "maxStats": {"찌르기": 112, "베기": 112, "물리방어": 90, "마법공격": 112, "마법방어": 112, "명중": 130, "회피": 78, "민첩": 78, "크리티컬": 60},
            "statRanges": {"찌르기": "112", "베기": "112", "명중": "130", "크리티컬": "60"},
            "recommendedOptions": ["지급 고정 부가옵션 (전이 불가)"],
            "recommendedAbilities": ["상실의 적중검"],
            "sourceQuestIds": ["jellyppi_guide"],
            "note": "New 버닝 러시 지원 5셋 손 — 진화/전이 불가",
        },
        {
            "id": "ev_true_aquilus_leg",
            "name": "[E] 眞-아퀼루스 부츠 (버닝 지원)",
            "slot": "다리",
            "subType": "발",
            "optionSlot": "다리",
            "isSubWeapon": False,
            "tier": "이벤트/지원",
            "isEvent": True,
            "fixedSpec": True,
            "attackType": "공통",
            "level": 300,
            "wear": "Lv 300 (버닝 지원 · 고정)",
            "isNew": True,
            "labels": ["EVENT"],
            "icon": "equipment/아퀼루스_부츠.png",
            "baseStats": {"찌르기": 112, "베기": 112, "물리방어": 90, "마법공격": 112, "마법방어": 112, "명중": 78, "회피": 130, "민첩": 78, "크리티컬": 60},
            "maxStats": {"찌르기": 112, "베기": 112, "물리방어": 90, "마법공격": 112, "마법방어": 112, "명중": 78, "회피": 130, "민첩": 78, "크리티컬": 60},
            "statRanges": {"찌르기": "112", "베기": "112", "회피": "130", "명중": "78", "크리티컬": "60"},
            "recommendedOptions": ["지급 고정 부가옵션 (전이 불가)"],
            "recommendedAbilities": ["상실의 민첩함"],
            "sourceQuestIds": ["jellyppi_guide"],
            "note": "New 버닝 러시 지원 5셋 다리 — 진화/전이 불가",
        },
        {
            "id": "ev_stable_akard_defensio",
            "name": "[E] 스테이블 아카드 오브 디펜시오 (지원)",
            "slot": "아티팩트",
            "subType": "이벤트 지원",
            "optionSlot": "아티팩트",
            "isSubWeapon": False,
            "tier": "이벤트/지원",
            "isEvent": True,
            "fixedSpec": True,
            "attackType": "공통",
            "level": 310,
            "wear": "Lv 310 (이벤트 지원 · 고정)",
            "isNew": True,
            "labels": ["EVENT"],
            "icon": "equipment/아크론의_힘_-_디펜시오.png",
            "baseStats": {"찌르기": 100, "베기": 100, "물리방어": 25, "마법공격": 100, "마법방어": 55, "명중": 18, "회피": 25, "크리티컬": 17},
            "maxStats": {"찌르기": 100, "베기": 100, "물리방어": 25, "마법공격": 100, "마법방어": 55, "명중": 18, "회피": 25, "크리티컬": 17},
            "statRanges": {"찌르기": "100", "베기": "100", "마법공격": "100", "마법방어": "55", "명중": "18", "크리티컬": "17"},
            "recommendedOptions": ["피해 완화 지원 아티팩트"],
            "recommendedAbilities": [],
            "sourceQuestIds": ["jellyppi_guide"],
            "note": "아티팩트 지원 상자 고정 최대치 — 진화/전이 불가",
        },
    ]

    added = 0
    for ev in event_items:
        if ev["id"] in existing_ids:
            continue
        ev["dataIndex"] = next_idx
        next_idx += 1
        items.append(ev)
        added += 1

    p.write_text(json.dumps(items, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"OK: data/items.json 이벤트 고정 장비 +{added}종 추가 (총 {len(items)}종)")


def patch_guide_data_json() -> None:
    p = ROOT / "data" / "guide-data.json"
    d = json.loads(p.read_text(encoding="utf-8"))

    # 1) Fix outdated text in specup.runePetRanks & jobPresets
    for r in d.get("specup", {}).get("runePetRanks", []):
        if "정의의 심판" in r.get("name", ""):
            r["effect"] = "크리티컬 대미지 배율 +0.75%/Lv (최대 +30%)"

    job_fixes = {
        "보리스": ("HACK / INT", "마검 · 베기", "아머 / 메일 / 마법갑옷", "프시키의 마참력 / 참력", "마검(빙격참·프로즌 브레이크) 또는 베기·물복 선택 가능. 마검은 무기 떡작 우선 추천."),
        "막시민": ("HACK / INT", "마검 · 베기", "슈츠 / 메일 / 마법갑옷", "프시키의 마참력 / 참력", "미스트랄 블레이드 6타(v9.22) 및 풍아도 주력 마검 세팅 인기."),
        "이솔렛": ("HACK / MR", "베기(티엘라) · 마방(찬트)", "메일 / 아머 / 로브", "프시키의 참력 / 신성", "서브검은 무기 슬롯이나 손목 부위 부가옵션 적용(DB/계산기 자동 반영)."),
        "녹턴": ("STAB", "찌르기", "아머 / 메일 / 슈츠", "프시키의 자력", "핸드런처 기반 찌르기(7.7) 딜러. 버스터 런처·라이트닝 빅뱅 주력."),
        "리체": ("HACK", "베기", "슈츠 / 로브 / 마법갑옷", "프시키의 참력", "아밍소드 기반 베기(7.7) 딜러. 알레그레토(연격)·몰리네토 포텐테 주력."),
    }
    for jp in d.get("specup", {}).get("jobPresets", []):
        if jp.get("job") in job_fixes:
            ms, at, arm, art, tip = job_fixes[jp["job"]]
            jp["mainStat"] = ms
            jp["attackType"] = at
            jp["armor"] = arm
            jp["artifact"] = art
            jp["tip"] = tip

    # 2) Add medalsDirectory (10 medals/currencies)
    d["medalsDirectory"] = [
        {"id": "m_enkira", "name": "아브리 엔키라 훈장", "source": "티르칼라그 (네르갈 진격 · 일 1회)", "npc": "라르사 '정화된 에누마' / 네냐플 '이네스'", "usage": "엔키라 장비 교환 · 이네스에게 소울 포인트 교환(소울링크 유물 '감각의 해방'/'소울 이터')", "tag": "초반/소울"},
        {"id": "m_whitelion", "name": "백사자 훈장", "source": "프라바 힘의 근원 · 1인 프라바 방어전", "npc": "프라바 전초기지 '지나파 군단 전투병'", "usage": "환상초 교환(칼라그→인퍼널 진화 재료) · 보급형 연마류", "tag": "진화재료"},
        {"id": "m_bismuth", "name": "비스무트 훈장", "source": "머큐리얼 5보스 · 루미너스 (일 5개)", "npc": "사과의 섬 '키키'", "usage": "40개당 시트린 1개 교환 (인퍼널→아퀼루스 재료 / 거래소 판매)", "tag": "시트린"},
        {"id": "m_catacomb", "name": "카타콤 훈장", "source": "망각의 카타콤 (주 5회)", "npc": "켈티카 광장 '말콤' / 훈장 상점", "usage": "아카드 아티팩트 재료 '금관장식' 교환(2026.10.29) · 비취반지 상자(4개) · 초월 어빌리티 상자(15개)", "tag": "금관장식"},
        {"id": "m_abyss", "name": "어비스 일반 훈장", "source": "어비스 보스 / 어비스 심층", "npc": "주간 크라운 (Alt+W)", "usage": "주간 크라운 아이템 점수 10,000점 납품(200개) — 매주 DEX/AGI +100 내실 유지 핵심", "tag": "크라운"},
        {"id": "m_eclipse", "name": "가짜 달여왕 군단의 훈장", "source": "이클립스 6보스 · 보급품 탈환 · 별동대", "npc": "기억의 숲 전초기지 '데스포이나'", "usage": "100개당 '가짜 달여왕 군단의 인장' 1개 (이클립스 윙·손목·투구 제작에 인장 6개 = 훈장 600개)", "tag": "이클제작"},
        {"id": "m_psyche", "name": "프시키의 흔적", "source": "이터널 케이브 (특별 몬스터 반복)", "npc": "사과의 섬 '제사장'", "usage": "1,000개당 프시키의 파편 1개 교환 (아퀼루스 장비 진화 재료)", "tag": "아퀼제작"},
        {"id": "m_tint", "name": "하모닉 틴트", "source": "분노의 알렉토 · 봉인된 피타 분해", "npc": "루비코나 팔색조 언덕 '제리'", "usage": "페어리 피타 무기 스탯 강화(+50~+60작) · 1회용 +12 인챈트 주문서 교환", "tag": "피타무기"},
        {"id": "m_emotion", "name": "감정의 코어 조각 / 결정", "source": "감정 격리실 (2026.11 신규, 주 3회)", "npc": "루비코나 뒤틀린 마을 '일루전 그레이브'", "usage": "세크리드 진화 재료 · 에테리얼 튜브 재료 · 에타 성장 재료 교환 (환희·슬픔과 주간 SEED 한도 공유)", "tag": "최상위"},
        {"id": "m_corridor", "name": "명성 점수 / 회랑의 인장", "source": "주간 크라운 / 루미나의 회랑", "npc": "명성 상점 / 루미나의 회랑 상점", "usage": "명성(클럽 포인트·전이석), 회랑(이클립스 코어 상자 최우선 · 신조 강화권 · 에타 인크립트)", "tag": "내실"},
    ]

    # 3) Add recommendedCash (6 items incl. Tales Diary)
    d["recommendedCash"] = [
        {
            "id": "cash_diary",
            "rank": "월간 1순위",
            "badgeTone": "is-ok",
            "name": "테일즈 다이어리 (월간/시즌 출석)",
            "priceNote": "시즌 한정 (14일 출석 보상)",
            "contents": [
                "[ELSO] 주간 획득 상한 증가 (+200,000) ×2 (사용 시 다다음 주 월 00시까지 2주 적용)",
                "이클립스 차감권 ×2 · +14 인챈트 주문서 상자 ×2",
                "몬스터카드 능력치 강화석(+1) ×2 · 경험의 군고구마 ×2 · 불완전한 시엔 조각(범위) ×6 · 구원의 비약 ×20"
            ],
            "reason": "출석만 챙기면 엘소 상한(+40만)·차감권·+14 주문서를 한 번에 확보해 시드 환산 효율 최상위권. ※ 활성화 기간 종료 시 미수령 보상 소멸 주의!",
        },
        {
            "id": "cash_pass",
            "rank": "시즌 가성비",
            "badgeTone": "is-info",
            "name": "테일즈 패스",
            "priceNote": "약 19,900원 / 시즌",
            "contents": [
                "엘소(ELSO) 주간 획득 상한 +10% & 엘소 사냥터 레어·스페셜 드랍률 +200%",
                "탐험 버프 대량 · 보호의 비약 · 경험의 군고구마 · 각종 성장 재료"
            ],
            "reason": "뉴비·복귀·에타/엘소 파밍 구간에서 필수 도핑과 재료를 가장 저렴하게 해결.",
        },
        {
            "id": "cash_avatar5",
            "rank": "최초 1회 필수",
            "badgeTone": "is-purple",
            "name": "아바타 5종 세트",
            "priceNote": "15,000원 (영구)",
            "contents": ["올스탯 +15 · 이동속도 및 부가 옵션"],
            "reason": "최초 1회 구매로 영구 사용. 초반 명중·이동속도 체감이 가장 확실함.",
        },
        {
            "id": "cash_pet",
            "rank": "최초 1회 필수",
            "badgeTone": "is-purple",
            "name": "N-리브리오의 알 (즉시 부화)",
            "priceNote": "14,000원 (영구)",
            "contents": ["자동 줍기 기능 · 펫 집중(명중)·부활의 길·생명의 원천·보물찾기 스킬"],
            "reason": "자동 줍기 없이는 엘소/사냥 파밍 효율이 급감하며, 펫 집중 명중 보정도 필수.",
        },
        {
            "id": "cash_flower",
            "rank": "에타 육성 월간",
            "badgeTone": "is-warn",
            "name": "조언의 꽃 (30일)",
            "priceNote": "30일 기간제",
            "contents": ["30일 상시 추가 경험치 배율 적용"],
            "reason": "형제의 대장간 에타 사냥 집중 기간에만 선택 구매 권장.",
        },
        {
            "id": "cash_tp",
            "rank": "TP 수급",
            "badgeTone": "is-info",
            "name": "TP 충전 카드 보너스 패키지",
            "priceNote": "시즌 한정 (명의당 3회)",
            "contents": ["5만원(20,000+3,000 TP) / 10만원(40,000+8,000 TP)"],
            "reason": "클라드 루이노 TP 상점(경험의 정수 자동 교환 버프 · 신조 듀얼 부스트 · 클럽 S 경험치 · 명예의 서) 이용 시 효율적.",
        },
    ]

    p.write_text(json.dumps(d, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print("OK: data/guide-data.json patched (medalsDirectory 10종 + recommendedCash 6종 + 표기 교정)")


def patch_char_rules_js() -> None:
    p = ROOT / "js" / "char-rules.js"
    src = p.read_text(encoding="utf-8")
    if "item.isEvent === true" in src:
        print("OK: js/char-rules.js already allows event support gear")
        return
    src = replace_exact(
        src,
        '    var rule = getRule(job);\n    if (!rule) return true; // 미지정 캐릭터는 전체 허용',
        '    if (item.isEvent === true && String(item.subType || "") === "이벤트 지원") return true;\n    var rule = getRule(job);\n    if (!rule) return true; // 미지정 캐릭터는 전체 허용',
        "charRules.eventSupport",
    )
    p.write_text(src, encoding="utf-8")
    print("OK: js/char-rules.js patched")


def patch_items_db_js() -> None:
    p = ROOT / "js" / "items-db.js"
    src = p.read_text(encoding="utf-8")
    if '"이벤트/지원"' in src:
        print("OK: js/items-db.js already patched for event fixed items")
        return

    src = replace_exact(
        src,
        'var TIERS = ["전체", "피타", "왕국/공화국", "아퀼루스", "어비스", "이클립스", "세크리드", "아티팩트", "베베정령", "기타"];',
        'var TIERS = ["전체", "이벤트/지원", "피타", "왕국/공화국", "아퀼루스", "어비스", "이클립스", "세크리드", "아티팩트", "베베정령", "기타"];',
        "itemsdb.TIERS",
    )
    src = replace_exact(
        src,
        '    "베베정령": "bebe"',
        '    "이벤트/지원": "event",\n    "베베정령": "bebe"',
        "itemsdb.TIER_CLASS_MAP",
    )
    src = replace_exact(
        src,
        '''  function resolveItemStat(item, statKey, useMax) {
    var base = (item && item.baseStats && Number(item.baseStats[statKey])) || 0;''',
        '''  function resolveItemStat(item, statKey, useMax) {
    var base = (item && item.baseStats && Number(item.baseStats[statKey])) || 0;
    if (item && item.fixedSpec) {
      return { base: base, cap: base, delta: 0, hasExplicitLimit: base > 0, isAnomaly: false, display: base };
    }''',
        "itemsdb.resolveItemStat.fixedSpec",
    )
    src = replace_exact(
        src,
        '\'<strong>\' + esc(item.name) + (item.isNew ? \' <span class="db-new-badge">NEW</span>\' : "") + "</strong>" +',
        '\'<strong>\' + esc(item.name) + (item.isNew ? \' <span class="db-new-badge">NEW</span>\' : "") + (item.fixedSpec ? \' <span class="event-fixed-badge">이벤트 고정·전이불가</span>\' : "") + "</strong>" +',
        "itemsdb.tableBadge",
    )
    src = replace_exact(
        src,
        '(subRule ? \'<div class="isolet-badge">예외 · 이솔렛 서브검 (손목 부가옵션 적용)</div>\' : "") +',
        '(item.fixedSpec ? \'<div class="event-fixed-badge">이벤트 고정 스펙 · 진화/전이 불가</div>\' : "") +\n              (subRule ? \'<div class="isolet-badge">예외 · 이솔렛 서브검 (손목 부가옵션 적용)</div>\' : "") +',
        "itemsdb.cardBadge",
    )

    p.write_text(src, encoding="utf-8")
    print("OK: js/items-db.js patched")


def patch_calc_js() -> None:
    p = ROOT / "js" / "calc.js"
    src = p.read_text(encoding="utf-8")
    if "calc-passive-hint" in src:
        print("OK: js/calc.js already patched for Step 5-B")
        return

    src = replace_exact(
        src,
        '''  function getSlotStatDisplay(item, slot, statKey, statMode) {
    if (!item) return 0;''',
        '''  function getSlotStatDisplay(item, slot, statKey, statMode) {
    if (!item) return 0;
    if (item.fixedSpec) return getItemStatDisplay(item, statKey, false);''',
        "calc.getSlotStatDisplay.fixedSpec",
    )
    src = replace_exact(
        src,
        '\'<p class="calc-ground-note">대략적인 명중 요구치로 캐릭터 · 패치 상황에 따라 실제와 다를 수 있습니다.</p>\' +',
        '\'<p class="calc-ground-note">대략적인 명중 요구치로 캐릭터 · 패치 상황에 따라 실제와 다를 수 있습니다.</p>\' +\n'
        '              \'<p class="calc-ground-note calc-passive-hint">💡 <strong>명중 패시브 참고:</strong> 막시민(적중검), 이자크(카운터 어택 +20%), 란지에(보정기) 등 자체 명중 패시브 보유 캐릭터는 체감 요구 명중이 다소 낮아집니다.</p>\' +',
        "calc.passiveHint",
    )
    p.write_text(src, encoding="utf-8")
    print("OK: js/calc.js patched")


def patch_state_damage_build_step5b() -> None:
    # 1) state.js: normalize sienaDelayPct on damage preset
    sp = ROOT / "js" / "state.js"
    ssrc = sp.read_text(encoding="utf-8")
    if "sienaDelayPct" not in ssrc:
        ssrc = replace_exact(
            ssrc,
            '      combo: false,\n      bossId: "apeteria_normal",',
            '      combo: false,\n      sienaDelayPct: 0,\n      bossId: "apeteria_normal",',
            "state.createDefaultDamagePreset.sienaDelay",
            count=2,
        )
        ssrc = replace_exact(
            ssrc,
            '      combo: Boolean(p.combo),\n      bossId: typeof p.bossId === "string" && p.bossId.trim() ? p.bossId.trim() : def.bossId,',
            '      combo: Boolean(p.combo),\n      sienaDelayPct: [0, 2, 6, 12, 16].indexOf(Number(p.sienaDelayPct)) >= 0 ? Number(p.sienaDelayPct) : 0,\n      bossId: typeof p.bossId === "string" && p.bossId.trim() ? p.bossId.trim() : def.bossId,',
            "state.normalizePreset.sienaDelay",
            count=2,
        )
        sp.write_text(ssrc, encoding="utf-8")
        print("OK: js/state.js sienaDelayPct added")

    # 2) my-build.js: fixedSpec guard + defIgnPct KPI
    bp = ROOT / "js" / "my-build.js"
    bsrc = bp.read_text(encoding="utf-8")
    if "defIgnPct: optTotals.defIgnPct" not in bsrc:
        bsrc = replace_exact(
            bsrc,
            '''  function applyItemToBuildSlot(slotObj, item, typeCfg, mode) {
    if (!slotObj || !item || !typeCfg) return;''',
            '''  function applyItemToBuildSlot(slotObj, item, typeCfg, mode) {
    if (!slotObj || !item || !typeCfg) return;
    if (item.fixedSpec) mode = "none";''',
            "myBuild.applyItem.fixedSpec",
        )
        bsrc = replace_exact(
            bsrc,
            '        element: totalElement,\n        flatDmgPerHit: flatDmgPerHit,',
            '        element: totalElement,\n        defIgnPct: optTotals.defIgnPct || 0,\n        flatDmgPerHit: flatDmgPerHit,',
            "myBuild.totals.defIgnPct",
        )
        bsrc = replace_exact(
            bsrc,
            '\'<div class="mb-kpi-sub">물방 \' + fmtNum(ev.totals.def) + " · 마방 " + fmtNum(ev.totals.mr) + " · 회피 " + fmtNum(ev.totals.eva) + " · 속성 " + fmtNum(ev.totals.element) + "</div>" +',
            '\'<div class="mb-kpi-sub">물방 \' + fmtNum(ev.totals.def) + " · 마방 " + fmtNum(ev.totals.mr) + " · 회피 " + fmtNum(ev.totals.eva) + " · 속성 " + fmtNum(ev.totals.element) + (ev.totals.defIgnPct > 0 ? (" · 방무 " + ev.totals.defIgnPct + "%") : "") + "</div>" +',
            "myBuild.kpi.defIgnPct",
        )
        bp.write_text(bsrc, encoding="utf-8")
        print("OK: js/my-build.js fixedSpec & defIgnPct patched")

    # 3) calc-damage.js: (연격) 시에나 중딜 감소 보정
    dp = ROOT / "js" / "calc-damage.js"
    dsrc = dp.read_text(encoding="utf-8")
    if "sienaDelayPct" not in dsrc:
        dsrc = replace_exact(
            dsrc,
            '''    var skillPct = Math.max(0, Number(p.skillPct) || 0);
    var critPct = Math.max(0, Number(p.critPct) || 0);
    var totalCritPct = critPct + critBonusPct;
    var hits = Math.max(1, Math.round(Number(p.hits) || 1));''',
            '''    var curSkillObj = (charCfg.skills || [])[Number(p.skillIdx) || 0] || null;
    var isYeonGyeok = Boolean(curSkillObj && String(curSkillObj.name || "").indexOf("연격") >= 0);
    var sienaDelayPct = [0, 2, 6, 12, 16].indexOf(Number(p.sienaDelayPct)) >= 0 ? Number(p.sienaDelayPct) : 0;
    var yeonBonusPct = (isYeonGyeok && sienaDelayPct >= 12) ? 20 : ((isYeonGyeok && sienaDelayPct >= 6) ? 15 : ((isYeonGyeok && sienaDelayPct >= 2) ? 10 : 0));
    var yeonBonusHits = (isYeonGyeok && sienaDelayPct >= 12) ? 1 : 0;
    var skillPct = Math.max(0, (Number(p.skillPct) || 0) + yeonBonusPct);
    var critPct = Math.max(0, Number(p.critPct) || 0);
    var totalCritPct = critPct + critBonusPct;
    var hits = Math.max(1, Math.round((Number(p.hits) || 1) + yeonBonusHits));''',
            "calcDamage.yeonDelayCalc",
        )
        dsrc = replace_exact(
            dsrc,
            '''                '<label class="pa-field"><span>스킬 프리셋</span><select class="select-input" data-pc-select="skill">' + skillOpts + "</select></label>" +''',
            '''                '<label class="pa-field"><span>스킬 프리셋</span><select class="select-input" data-pc-select="skill">' + skillOpts + "</select></label>" +
                '<label class="pa-field"><span>(연격) 시에나 중딜 감소</span><select class="select-input" data-pc-select="sienaDelay">' +
                  [0, 2, 6, 12, 16].map(function (v) {
                    var lbl = v === 0 ? "미적용 (0%)" : (v + "% (연격 " + (v >= 12 ? "+20%·+1타" : (v >= 6 ? "+15%" : "+10%")) + ")");
                    return '<option value="' + v + '"' + (Number(p.sienaDelayPct) === v ? " selected" : "") + ">" + lbl + "</option>";
                  }).join("") +
                "</select></label>" +''',
            "calcDamage.yeonDelaySelect",
        )
        dsrc = replace_exact(
            dsrc,
            '''      } else if (t.dataset.pcSelect === "boss") {
        p.bossId = t.value;
        saveCalcState(ctx.calc);
        updateLiveResults();''',
            '''      } else if (t.dataset.pcSelect === "sienaDelay") {
        p.sienaDelayPct = Math.max(0, Number(t.value) || 0);
        saveCalcState(ctx.calc);
        updateLiveResults();
      } else if (t.dataset.pcSelect === "boss") {
        p.bossId = t.value;
        saveCalcState(ctx.calc);
        updateLiveResults();''',
            "calcDamage.yeonDelayHandler",
        )
        dp.write_text(dsrc, encoding="utf-8")
        print("OK: js/calc-damage.js (연격) 시에나 중딜 감소 보정 추가")


def patch_guide_hub_js() -> None:
    p = ROOT / "js" / "guide-hub.js"
    src = p.read_text(encoding="utf-8")
    if '"medals_cash"' in src:
        print("OK: js/guide-hub.js already has medals_cash tab")
        return

    src = replace_exact(
        src,
        '''    { key: "moncard", label: "몬스터카드 제작" }
  ];''',
        '''    { key: "moncard", label: "몬스터카드 제작" },
    { key: "medals_cash", label: "훈장 도감 · 추천 캐시" }
  ];''',
        "guideHub.SUB_TABS",
    )

    src = replace_exact(
        src,
        '''    selectedJob: "",
    checks: null''',
        '''    selectedJob: "",
    medalSearch: "",
    checks: null''',
        "guideHub.state",
    )

    medals_fn = '''  function buildMedalsTbodyHtml(medals, query) {
    var q = String(query || "").trim().toLowerCase();
    var filtered = (medals || []).filter(function (m) {
      if (!q) return true;
      return [m.name, m.source, m.npc, m.usage, m.tag].join(" ").toLowerCase().indexOf(q) >= 0;
    });
    if (!filtered.length) {
      return '<tr><td colspan="4" class="table-empty">검색 조건에 맞는 훈장/재화가 없습니다.</td></tr>';
    }
    return filtered.map(function (m) {
      return (
        "<tr>" +
          '<td><strong>' + esc(m.name) + '</strong><div><span class="cat-tag">' + esc(m.tag || "") + "</span></div></td>" +
          "<td>" + esc(m.source) + "</td>" +
          "<td><strong>" + esc(m.npc) + "</strong></td>" +
          "<td>" + esc(m.usage) + "</td>" +
        "</tr>"
      );
    }).join("");
  }

  function renderMedalsCashView(ws) {
    var data = getData();
    var medals = Array.isArray(data.medalsDirectory) ? data.medalsDirectory : [];
    var cashItems = Array.isArray(data.recommendedCash) ? data.recommendedCash : [];
    var cashCards = cashItems.map(function (c) {
      var bullets = (c.contents || []).map(function (b) { return "<li>" + esc(b) + "</li>"; }).join("");
      return (
        '<article class="guide-step-card">' +
          '<div class="guide-step-head">' +
            '<span class="guide-stage-pill">' + esc(c.rank) + "</span>" +
            "<strong>" + esc(c.name) + "</strong>" +
            '<span class="muted-note" style="margin-left:auto;">' + esc(c.priceNote || "") + "</span>" +
          "</div>" +
          '<ul class="guide-bullet-list">' + bullets + "</ul>" +
          '<p class="guide-step-summary" style="margin-top:8px;">💡 ' + esc(c.reason) + "</p>" +
        "</article>"
      );
    }).join("");

    ws.innerHTML =
      '<div class="guide-shell" data-guide-mode="medals_cash">' +
        '<section class="calc-top-bar buff-top-bar">' +
          '<div class="calc-top-row">' +
            '<div class="calc-top-title">' +
              '<span class="calc-eyebrow">2026.12 최신 교환처 · 월간/시즌 효율 과금 가이드</span>' +
              "<h2>훈장 · 재화 사용처 도감 &amp; 추천 캐시템</h2>" +
            "</div>" +
            '<div class="calc-top-controls">' +
              '<input type="search" id="guideMedalSearch" class="search-input" value="' + esc(_state.medalSearch) + '" placeholder="훈장명, NPC, 교환품 검색 (예: 금관장식, 크라운, 시트린)" style="min-width:240px;" />' +
            "</div>" +
          "</div>" +
        "</section>" +

        '<section class="info-table-card">' +
          "<h3>훈장 · 주요 재화 사용처 도감 (" + medals.length + "종)</h3>" +
          '<div class="info-data-table-wrap">' +
            '<table class="info-data-table">' +
              "<thead><tr><th>훈장 / 재화</th><th>주요 획득처</th><th>교환 NPC · 위치</th><th>핵심 사용처 (2026.12)</th></tr></thead>" +
              '<tbody id="guideMedalTbody">' + buildMedalsTbodyHtml(medals, _state.medalSearch) + "</tbody>" +
            "</table>" +
          "</div>" +
        "</section>" +

        '<section class="info-table-card" style="margin-top:16px;">' +
          "<h3>월간 · 시즌 추천 캐시템 &amp; 테일즈 다이어리</h3>" +
          '<div class="guide-step-grid">' + cashCards + "</div>" +
        "</section>" +
      "</div>";
  }

'''

    src = replace_exact(
        src,
        '  function render() {',
        medals_fn + '  function render() {',
        "guideHub.addMedalsFn",
    )

    src = replace_exact(
        src,
        '''    } else if (_state.activeSubTab === "moncard" && global.TWMonCard) {
      ws.innerHTML = global.TWMonCard.renderHtml();
    } else {''',
        '''    } else if (_state.activeSubTab === "moncard" && global.TWMonCard) {
      ws.innerHTML = global.TWMonCard.renderHtml();
    } else if (_state.activeSubTab === "medals_cash") {
      renderMedalsCashView(ws);
    } else {''',
        "guideHub.renderRoute",
    )

    src = replace_exact(
        src,
        '''    ws.addEventListener("input", function (e) {
      if (global.TWGuideBeginner && global.TWGuideBeginner.handleInput(e, { onRefresh: render })) return;
    });''',
        '''    ws.addEventListener("input", function (e) {
      if (e.target && e.target.id === "guideMedalSearch") {
        _state.medalSearch = e.target.value;
        var tb = $("guideMedalTbody");
        if (tb) tb.innerHTML = buildMedalsTbodyHtml(getData().medalsDirectory || [], _state.medalSearch);
        return;
      }
      if (global.TWGuideBeginner && global.TWGuideBeginner.handleInput(e, { onRefresh: render })) return;
    });''',
        "guideHub.medalSearchInput",
    )

    p.write_text(src, encoding="utf-8")
    print("OK: js/guide-hub.js patched")


def patch_css() -> None:
    p = ROOT / "css" / "style.css"
    if not p.exists():
        return
    src = p.read_text(encoding="utf-8")
    if ".event-fixed-badge" in src:
        return
    addition = (
        "\n/* Step 5-B: Event fixed-spec badge & accuracy passive hint */\n"
        ".event-fixed-badge {\n"
        "  display: inline-flex; align-items: center; padding: 1px 6px; margin-left: 4px;\n"
        "  border-radius: 999px; font-size: 10.5px; font-weight: 700;\n"
        "  background: rgba(20, 184, 166, 0.16); color: #14b8a6; border: 1px solid rgba(20, 184, 166, 0.35);\n"
        "}\n"
        ".tier-event, .tier-dot.tier-event { background: rgba(20, 184, 166, 0.2); color: #0d9488; }\n"
        ".calc-passive-hint { margin-top: 6px; color: var(--text-muted, #64748b); font-size: 11.8px; }\n"
    )
    p.write_text(src + addition, encoding="utf-8")
    print("OK: css/style.css updated")


def run_node_verifications() -> None:
    node_bin = shutil.which("node")
    if not node_bin:
        return
    verify_js = r'''
const fs = require("fs");
const vm = require("vm");
const path = require("path");

const root = process.argv[1];
const store = {};
const sandbox = {
  console, Math, Number, String, Boolean, Array, Object, Set, Map, Date, JSON, Intl, RegExp, Error, parseInt, parseFloat, isNaN, isFinite,
  localStorage: {
    getItem: (k) => (k in store ? store[k] : null),
    setItem: (k, v) => { store[k] = String(v); },
    removeItem: (k) => { delete store[k]; }
  },
  document: { getElementById: () => null, querySelector: () => null }
};
sandbox.window = sandbox;
sandbox.global = sandbox;

for (const rel of [
  "data/items.data.js",
  "data/calc-hit.data.js",
  "data/calc-phase-a.data.js",
  "data/calc-phase-b.data.js",
  "data/calc-damage.data.js",
  "data/guide-data.data.js",
  "js/char-rules.js",
  "js/state.js",
  "js/items-db.js",
  "js/calc.js",
  "js/calc-phase-b.js",
  "js/calc-damage.js",
  "js/my-build.js",
  "js/guide-hub.js"
]) {
  vm.runInNewContext(fs.readFileSync(path.join(root, rel), "utf8"), sandbox, { filename: rel });
}

const fb = sandbox.TW_FALLBACK_DATA;
sandbox.TWState.load([]);
sandbox.TWCalcPhaseB.init({ data: fb.calcPhaseB, items: fb.items });
sandbox.TWCalc.init({ items: fb.items, hitData: fb.calcHit });
sandbox.TWCalcDamage.init({ data: fb.calcDamage, items: fb.items });
sandbox.TWBuild.init({ items: fb.items, abilities: fb.abilities, options: fb.options, damageData: fb.calcDamage, hitData: fb.calcHit });

// 1) Re-check Step 5 V2 AT CAP (primary 15000 -> coeff > 30000 -> hits 3,160,000 cap)
const c = sandbox.TWState.getCalcState();
const dp = c.damage.presets["1"];
dp.etaLevel = 1; dp.hits = 10; dp.weaponAdd = 0;
dp.stats = { primary: 15000, secondary: 1000, dex: 1000 };
dp.passives.judgement = 40; dp.passives.sniper = 0;
const d0 = sandbox.TWCalcDamage.calculateDamage(c);
dp.passives.sniper = 5; // +25%
const d25 = sandbox.TWCalcDamage.calculateDamage(c);

// 2) Step 5-B: Boss cutline persistence (orly_vestige) + Burning Rush Master title
c.selectedBossId = "orly_vestige";
sandbox.TWState.saveCalcState(c);
const cReloaded = sandbox.TWState.getCalcState();

// 3) Event fixed item check
const evWpn = fb.items.find((i) => i.id === "ev_true_aquilus_weapon");
const evResolvedBase = sandbox.TWItems.resolveItemStat(evWpn, "찌르기", false);
const evResolvedMax = sandbox.TWItems.resolveItemStat(evWpn, "찌르기", true);
const evNocturneOk = sandbox.TWCharRules.canEquipItem(evWpn, "녹턴", "STAB", { strictStyle: true, targetSlot: "무기" });

// 4) Guide medals + cash
const medalsCnt = (fb.guideData.medalsDirectory || []).length;
const cashCnt = (fb.guideData.recommendedCash || []).length;
const hasDiary = (fb.guideData.recommendedCash || []).some((x) => x.id === "cash_diary");

console.log(JSON.stringify({
  Step5_V2_AtCap: {
    capped: d0.damage.isCapped,
    totalNoSniper: d0.damage.totalSkillDmg,
    totalWithSniper25: d25.damage.totalSkillDmg,
    ratioPct: Number(((d25.damage.totalSkillDmg / d0.damage.totalSkillDmg - 1) * 100).toFixed(2)),
    ok: d0.damage.isCapped && d25.damage.totalSkillDmg === 39500000
  },
  Step5B_CutlinesAndTitle: {
    selectedBossPersisted: cReloaded.selectedBossId,
    bossCutlinesCount: fb.calcHit.bossCutlines.length,
    hasBurningTitle: fb.calcHit.titles.some((t) => t.id === "burning_rush_master"),
    ok: cReloaded.selectedBossId === "orly_vestige" && fb.calcHit.bossCutlines.length >= 7
  },
  Step5B_EventFixedGear: {
    base: evResolvedBase.display,
    max: evResolvedMax.display,
    nocturneCanEquip: evNocturneOk,
    ok: evResolvedBase.display === 300 && evResolvedMax.display === 300 && evNocturneOk
  },
  Step5B_GuideMedalsAndCash: {
    medalsCount: medalsCnt,
    cashCount: cashCnt,
    hasTalesDiary: hasDiary,
    ok: medalsCnt === 10 && cashCnt === 6 && hasDiary
  }
}, null, 2));
'''
    res = subprocess.run([node_bin, "-e", verify_js, str(ROOT)], capture_output=True, text=True)
    if res.returncode != 0:
        print("VERIFY ERROR:", res.stderr, file=sys.stderr)
        sys.exit(1)
    print("\n=== Step 5-B 자동 검증 결과 ===")
    print(res.stdout.strip())


def main() -> int:
    try:
        patch_calc_hit_json()
        patch_items_json_event_gear()
        patch_guide_data_json()
        patch_char_rules_js()
        patch_items_db_js()
        patch_calc_js()
        patch_state_damage_build_step5b()
        patch_guide_hub_js()
        patch_css()
        sync_res = subprocess.run([sys.executable, str(ROOT / "scripts" / "sync_data_js.py")], capture_output=True, text=True)
        if sync_res.returncode != 0:
            print("SYNC ERROR:", sync_res.stderr, file=sys.stderr)
            return 1
        print(sync_res.stdout.strip())
        run_node_verifications()
    except Exception as exc:
        print(f"ERROR: {exc}", file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main())