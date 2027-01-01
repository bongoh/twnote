#!/usr/bin/env python3
"""Update:
1. 19-character buildSpec -> defaultElement & altElements auto-sync (char-rules.js, state.js, profile-manager.js)
2. Split & verify Event/Leap gear specs in data/items.json:
   - Add [E] 眞-인퍼널 8종 (Lv.1, +24 chosen stat, permanent, no evolve/reform/inherit/transfer)
   - Refine [E] 眞-아퀼루스 8종 (max enchant, time-limited, no evolve/reform/inherit/transfer)
   - Refine [E] 스테이블 아카드 오브 디펜시오 (+24 chosen stat)
3. Update items-db.js event badges (기간제 vs 영구 +24작) & advisor-engine.js burning transition advice.
"""

import json
import re
import shutil
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent


def replace_exact(src: str, old: str, new: str, label: str, count: int = 1) -> str:
    found = src.count(old)
    if found != count:
        raise RuntimeError(f"[{label}] 매칭 실패 (기대 {count}건, 실제 {found}건)")
    return src.replace(old, new, count)


def patch_char_rules_elements() -> None:
    p = ROOT / "js" / "char-rules.js"
    src = p.read_text(encoding="utf-8")

    spec_elements = {
        "lucian_hybrid": ("풍", []),
        "lucian_stab": ("풍", []),
        "lucian_hack": ("풍", []),
        "boris_mblade": ("수", []),
        "boris_hybrid": ("수", []),
        "boris_hack": ("수", []),
        "maximin_mblade": ("풍", []),
        "maximin_hybrid": ("풍", []),
        "maximin_hack": ("풍", []),
        "sivelin_spear": ("화", []),
        "sivelin_stick": ("화", []),
        "joshua_release": ("뇌", ["흑"]),
        "joshua_enhance": ("뇌", ["흑"]),
        "ranzie_magic": ("수", []),
        "ranzie_phys": ("수", ["화", "무"]),
        "isaac_kara": ("뇌", ["화"]),
        "isaac_claw": ("뇌", ["화"]),
        "mila_whip": ("풍", []),
        "mila_flail": ("풍", []),
        "tichiel_white": ("백", []),
        "tichiel_black": ("뇌", ["화", "수"]),
        "tichiel_battle": ("화", ["무", "백"]),
        "ispin_stab": ("화", []),
        "ispin_hybrid": ("화", []),
        "ispin_hack": ("화", []),
        "naya_dagger": ("화", ["무"]),
        "naya_knife": ("화", ["무"]),
        "naya_axe": ("화", ["무"]),
        "anais_dest": ("뇌", ["화", "수", "풍", "지"]),
        "anais_guard": ("백", []),
        "anais_doll": ("흑", ["백"]),
        "isolet_tiela": ("풍", []),
        "isolet_chant": ("백", ["풍"]),
        "chloe_elem": ("화", ["수", "뇌"]),
        "benya_hammer": ("흑", []),
        "benya_scythe": ("흑", []),
        "roamini_curse": ("흑", []),
        "nocturne_launcher": ("뇌", []),
        "liche_anarose": ("흑", []),
        "liche_evil": ("흑", []),
        "yevgnen_sword": ("수", []),
    }

    if "getDefaultElement" not in src:
        for sid, (def_el, alts) in spec_elements.items():
            alt_json = json.dumps(alts, ensure_ascii=False)
            pattern = r'(\{\s*id:\s*"' + re.escape(sid) + r'"[^}]+)\}'
            src, n = re.subn(
                pattern,
                lambda m, de=def_el, aj=alt_json: m.group(1) + f', defaultElement: "{de}", altElements: {aj} }}',
                src,
                count=1,
            )
            if n != 1:
                raise RuntimeError(f"[char-rules.{sid}] 매칭 실패 ({n})")

        helper_code = '''  function getDefaultElement(job, specId, fallbackCalcType) {
    if (!job || job === "미지정" || !getRule(job)) return "";
    var sp = resolveSpec(job, specId, fallbackCalcType);
    return (sp && sp.defaultElement) ? sp.defaultElement : "";
  }

  function getAltElements(job, specId, fallbackCalcType) {
    if (!job || job === "미지정" || !getRule(job)) return [];
    var sp = resolveSpec(job, specId, fallbackCalcType);
    return (sp && Array.isArray(sp.altElements)) ? sp.altElements.slice() : [];
  }

'''
        src = replace_exact(
            src,
            "  function getSpecShortLabel(job, specId, fallbackCalcType) {",
            helper_code + "  function getSpecShortLabel(job, specId, fallbackCalcType) {",
            "char-rules.elementHelpers",
        )
        src = replace_exact(
            src,
            "    getSpecLabel: getSpecLabel,",
            "    getSpecLabel: getSpecLabel,\n    getDefaultElement: getDefaultElement,\n    getAltElements: getAltElements,",
            "char-rules.exportElements",
        )
        p.write_text(src, encoding="utf-8")
        print("OK: js/char-rules.js updated with 19-char spec defaultElement & altElements")
    else:
        print("OK: js/char-rules.js already has getDefaultElement")


def patch_state_js() -> None:
    p = ROOT / "js" / "state.js"
    src = p.read_text(encoding="utf-8")
    if "getDefaultElement" in src:
        print("OK: js/state.js already auto-fills default element")
        return

    src = replace_exact(
        src,
        '    var safeElement = TW_PROFILE_ELEMENTS.indexOf(ex.element) >= 0 ? ex.element : "";',
        '    var fallbackEl = (global.TWCharRules && global.TWCharRules.getDefaultElement && safeJob !== "미지정")\n'
        '      ? global.TWCharRules.getDefaultElement(safeJob, safeBuildSpec, safeCalcType)\n'
        '      : "";\n'
        '    var safeElement = (typeof ex.element === "string" && ex.element && TW_PROFILE_ELEMENTS.indexOf(ex.element) >= 0)\n'
        '      ? ex.element\n'
        '      : (TW_PROFILE_ELEMENTS.indexOf(fallbackEl) >= 0 ? fallbackEl : "");',
        "state.createProfile.autoElement",
    )
    p.write_text(src, encoding="utf-8")
    print("OK: js/state.js patched for default element auto-fill")


def patch_profile_manager_js() -> None:
    p = ROOT / "js" / "profile-manager.js"
    src = p.read_text(encoding="utf-8")
    if "autoSyncElementForSpec" in src:
        print("OK: js/profile-manager.js already auto-syncs element")
        return

    helper = '''  function autoSyncElementForSpec(job, specId, calcType) {
    if (!job || job === "미지정" || !global.TWCharRules || !global.TWCharRules.getDefaultElement) return "";
    var defEl = global.TWCharRules.getDefaultElement(job, specId, calcType);
    if (!defEl) return "";
    _state.draft.element = defEl;
    var elSel = $("pmElementSelect");
    if (elSel) elSel.value = defEl;
    return defEl;
  }

'''
    src = replace_exact(
        src,
        "  function getSpecListForJob(job) {",
        helper + "  function getSpecListForJob(job) {",
        "pm.autoSyncHelper",
    )

    src = replace_exact(
        src,
        '''        if (nextJob !== "미지정" && defSpec) {
          _cbs.onToast(nextJob + " 기본 타입(" + defSpec.shortLabel + ")으로 전환", "info");
        }''',
        '''        var autoEl = autoSyncElementForSpec(nextJob, _state.draft.buildSpec, _state.draft.calcType);
        if (nextJob !== "미지정" && defSpec) {
          _cbs.onToast(nextJob + " 기본 타입(" + defSpec.shortLabel + (autoEl ? " · " + autoEl + "속성" : "") + ")으로 전환", "info");
        }''',
        "pm.pmJobSelect.autoElement",
    )

    src = replace_exact(
        src,
        '''      if (el.id === "pmCalcTypeSelect") {
        _state.calcTypeManual = true;
        syncDraftFromDom();
        return;
      }''',
        '''      if (el.id === "pmCalcTypeSelect") {
        _state.calcTypeManual = true;
        syncDraftFromDom();
        var nextEl = autoSyncElementForSpec(_state.draft.job, _state.draft.buildSpec, _state.draft.calcType);
        if (nextEl) {
          _cbs.onToast("추천 주속성(" + nextEl + "속성)이 자동 선택되었습니다. (수동 변경 가능)", "info");
        }
        return;
      }''',
        "pm.pmCalcTypeSelect.autoElement",
    )

    p.write_text(src, encoding="utf-8")
    print("OK: js/profile-manager.js patched for job/spec -> element auto-sync")


def patch_event_items_json() -> None:
    p = ROOT / "data" / "items.json"
    items = json.loads(p.read_text(encoding="utf-8"))
    by_id = {it.get("id"): it for it in items}

    # 1) Refine existing [E] 眞-아퀼루스 & [E] 스테이블 아카드 오브 디펜시오 metadata/specs
    for it in items:
        iid = str(it.get("id") or "")
        if iid.startswith("ev_true_aquilus_"):
            it["tier"] = "이벤트/지원"
            it["isEvent"] = True
            it["fixedSpec"] = True
            it["isTimeLimited"] = True
            it["eventSource"] = "New 버닝 러시 · 改-도약 Ver.2 (기간제)"
            it["note"] = (
                "New 버닝 러시 · 改-도약 Ver.2 기간제(2주 등) 지급 · 선택 능력치 인챈트 최대치 + 부가옵션 고정 · "
                "합성3/인챈1(인크립트·속성 가능) · 진화/매직리폼/상속/전이 불가"
            )
            # Ensure baseStats reflects chosen-stat max enchant (Aquilus cap)
            if it.get("maxStats"):
                it["baseStats"] = dict(it["maxStats"])
        elif iid == "ev_stable_akard_defensio" or "스테이블" in str(it.get("name", "")):
            it["tier"] = "이벤트/지원"
            it["isEvent"] = True
            it["fixedSpec"] = True
            it["isTimeLimited"] = False
            it["eventSource"] = "New 버닝 러시 [E] 아티팩트 지원 상자"
            it["baseStats"] = {
                "찌르기": 74, "베기": 74, "마법공격": 74, "마법방어": 74,
                "물리방어": 20, "명중": 22, "회피": 20, "민첩": 20, "크리티컬": 22,
            }
            it["maxStats"] = dict(it["baseStats"])
            it["statRanges"] = {k: str(v) for k, v in it["baseStats"].items()}
            it["note"] = "버닝 러시 지원 아티팩트 · 기본 능력치 최대치 + 4개 주스탯 중 1종 선택 +24 인챈트 적용 · 진화/상속/전이 불가"

    # 2) Add [E] 眞-인퍼널 8종 (Lv.1 착용, 기본 최대치 + 선택 능력치 +24 고정, 부가옵션 고정, 영구)
    ev_infernal_items = [
        {
            "id": "ev_true_infernal_weapon", "name": "[E] 眞-인퍼널 무기", "slot": "무기", "subType": "공용",
            "optionSlot": "무기", "isSubWeapon": False, "tier": "이벤트/지원", "attackType": "공통",
            "level": 1, "wear": "레벨 제한 없음 (버닝·도약 영구)", "isEvent": True, "fixedSpec": True, "isTimeLimited": False,
            "eventSource": "New 버닝 러시 · 改-도약 Ver.2 (영구)",
            "icon": "equipment/아퀼루스_소드.png",
            "baseStats": {"찌르기": 234, "베기": 234, "마법공격": 234, "마법방어": 224, "명중": 34, "크리티컬": 29},
            "maxStats": {"찌르기": 234, "베기": 234, "마법공격": 234, "마법방어": 224, "명중": 34, "크리티컬": 29},
            "statRanges": {"찌르기": "210(+24)", "베기": "210(+24)", "마법공격": "210(+24)", "마법방어": "200(+24)", "명중": "34", "크리티컬": "29"},
            "sourceQuestIds": ["jellyppi_guide"],
            "note": "New 버닝 러시 · 改-도약 Ver.2 영구 지급 · 레벨 제한 없음 · 선택 능력치 +24 & 최초 부가옵션 고정 · 진화/매직리폼/상속/전이 불가",
        },
        {
            "id": "ev_true_infernal_armor", "name": "[E] 眞-인퍼널 갑옷", "slot": "갑옷", "subType": "공용",
            "optionSlot": "갑옷", "isSubWeapon": False, "tier": "이벤트/지원", "attackType": "공통",
            "level": 1, "wear": "레벨 제한 없음 (버닝·도약 영구)", "isEvent": True, "fixedSpec": True, "isTimeLimited": False,
            "eventSource": "New 버닝 러시 · 改-도약 Ver.2 (영구)",
            "icon": "equipment/아퀼루스_아머.png",
            "baseStats": {"물리방어": 204, "마법방어": 199, "명중": 65, "회피": 90},
            "maxStats": {"물리방어": 204, "마법방어": 199, "명중": 65, "회피": 90},
            "statRanges": {"물리방어": "180(+24)", "마법방어": "175(+24)", "명중": "65", "회피": "90"},
            "sourceQuestIds": ["jellyppi_guide"],
            "note": "New 버닝 러시 · 改-도약 Ver.2 영구 지급 · 지정 방어구 타입 선택 능력치 +24 · 진화/매직리폼/상속/전이 불가",
        },
        {
            "id": "ev_true_infernal_wrist", "name": "[E] 眞-인퍼널 손목", "slot": "손목", "subType": "공용",
            "optionSlot": "손목", "isSubWeapon": False, "tier": "이벤트/지원", "attackType": "공통",
            "level": 1, "wear": "레벨 제한 없음 (버닝·도약 영구)", "isEvent": True, "fixedSpec": True, "isTimeLimited": False,
            "eventSource": "New 버닝 러시 · 改-도약 Ver.2 (영구)",
            "icon": "equipment/아퀼루스_리스트.png",
            "baseStats": {"찌르기": 129, "베기": 129, "마법공격": 139, "마법방어": 139, "명중": 44, "크리티컬": 44},
            "maxStats": {"찌르기": 129, "베기": 129, "마법공격": 139, "마법방어": 139, "명중": 44, "크리티컬": 44},
            "statRanges": {"찌르기": "105(+24)", "베기": "105(+24)", "마법공격": "115(+24)", "마법방어": "115(+24)", "명중": "44", "크리티컬": "44"},
            "sourceQuestIds": ["jellyppi_guide"],
            "note": "New 버닝 러시 · 改-도약 Ver.2 영구 지급 · 선택 능력치 +24 · 진화/매직리폼/상속/전이 불가",
        },
        {
            "id": "ev_true_infernal_helm", "name": "[E] 眞-인퍼널 헬름", "slot": "투구", "subType": "투구",
            "optionSlot": "투구", "isSubWeapon": False, "tier": "이벤트/지원", "attackType": "공통",
            "level": 1, "wear": "레벨 제한 없음 (버닝·도약 영구)", "isEvent": True, "fixedSpec": True, "isTimeLimited": False,
            "eventSource": "New 버닝 러시 · 改-도약 Ver.2 (영구)",
            "icon": "equipment/아퀼루스_헬름.png",
            "baseStats": {"찌르기": 92, "베기": 92, "물리방어": 68, "마법공격": 92, "마법방어": 92, "명중": 46, "회피": 46, "민첩": 46, "크리티컬": 42},
            "maxStats": {"찌르기": 92, "베기": 92, "물리방어": 68, "마법공격": 92, "마법방어": 92, "명중": 46, "회피": 46, "민첩": 46, "크리티컬": 42},
            "statRanges": {"찌르기": "68(+24)", "베기": "68(+24)", "물리방어": "68", "마법공격": "68(+24)", "마법방어": "68(+24)", "명중": "46", "회피": "46", "민첩": "46", "크리티컬": "42"},
            "sourceQuestIds": ["jellyppi_guide"],
            "note": "New 버닝 러시 · 改-도약 Ver.2 영구 지급 (선택 주스탯 +24 · 기간제 眞-아퀼 만료 시 대체용) · 진화/전이 불가",
        },
        {
            "id": "ev_true_infernal_head", "name": "[E] 眞-인퍼널 아뮬렛", "slot": "머리", "subType": "머리",
            "optionSlot": "머리", "isSubWeapon": False, "tier": "이벤트/지원", "attackType": "공통",
            "level": 1, "wear": "레벨 제한 없음 (버닝·도약 영구)", "isEvent": True, "fixedSpec": True, "isTimeLimited": False,
            "eventSource": "New 버닝 러시 · 改-도약 Ver.2 (영구)",
            "icon": "equipment/아퀼루스_아뮬렛.png",
            "baseStats": {"찌르기": 92, "베기": 92, "물리방어": 64, "마법공격": 92, "마법방어": 100, "명중": 46, "회피": 46, "민첩": 46, "크리티컬": 42},
            "maxStats": {"찌르기": 92, "베기": 92, "물리방어": 64, "마법공격": 92, "마법방어": 100, "명중": 46, "회피": 46, "민첩": 46, "크리티컬": 42},
            "statRanges": {"찌르기": "68(+24)", "베기": "68(+24)", "물리방어": "64", "마법공격": "68(+24)", "마법방어": "76(+24)", "명중": "46", "회피": "46", "민첩": "46", "크리티컬": "42"},
            "sourceQuestIds": ["jellyppi_guide"],
            "note": "New 버닝 러시 · 改-도약 Ver.2 영구 지급 (+24 고정) · 진화/전이 불가",
        },
        {
            "id": "ev_true_infernal_wing", "name": "[E] 眞-인퍼널 윙", "slot": "몸", "subType": "몸",
            "optionSlot": "몸", "isSubWeapon": False, "tier": "이벤트/지원", "attackType": "공통",
            "level": 1, "wear": "레벨 제한 없음 (버닝·도약 영구)", "isEvent": True, "fixedSpec": True, "isTimeLimited": False,
            "eventSource": "New 버닝 러시 · 改-도약 Ver.2 (영구)",
            "icon": "equipment/아퀼루스_윙.png",
            "baseStats": {"찌르기": 94, "베기": 94, "물리방어": 60, "마법공격": 94, "마법방어": 96, "명중": 48, "회피": 48, "민첩": 48, "크리티컬": 44},
            "maxStats": {"찌르기": 94, "베기": 94, "물리방어": 60, "마법공격": 94, "마법방어": 96, "명중": 48, "회피": 48, "민첩": 48, "크리티컬": 44},
            "statRanges": {"찌르기": "70(+24)", "베기": "70(+24)", "물리방어": "60", "마법공격": "70(+24)", "마법방어": "72(+24)", "명중": "48", "회피": "48", "민첩": "48", "크리티컬": "44"},
            "sourceQuestIds": ["jellyppi_guide"],
            "note": "New 버닝 러시 · 改-도약 Ver.2 영구 지급 (+24 고정) · 진화/전이 불가",
        },
        {
            "id": "ev_true_infernal_hand", "name": "[E] 眞-인퍼널 건틀렛", "slot": "손", "subType": "손",
            "optionSlot": "손", "isSubWeapon": False, "tier": "이벤트/지원", "attackType": "공통",
            "level": 1, "wear": "레벨 제한 없음 (버닝·도약 영구)", "isEvent": True, "fixedSpec": True, "isTimeLimited": False,
            "eventSource": "New 버닝 러시 · 改-도약 Ver.2 (영구)",
            "icon": "equipment/아퀼루스_건틀렛.png",
            "baseStats": {"찌르기": 90, "베기": 90, "물리방어": 56, "마법공격": 90, "마법방어": 90, "명중": 90, "회피": 44, "민첩": 44, "크리티컬": 44},
            "maxStats": {"찌르기": 90, "베기": 90, "물리방어": 56, "마법공격": 90, "마법방어": 90, "명중": 90, "회피": 44, "민첩": 44, "크리티컬": 44},
            "statRanges": {"찌르기": "66(+24)", "베기": "66(+24)", "물리방어": "56", "마법공격": "66(+24)", "마법방어": "66(+24)", "명중": "90", "회피": "44", "민첩": "44", "크리티컬": "44"},
            "sourceQuestIds": ["jellyppi_guide"],
            "note": "New 버닝 러시 · 改-도약 Ver.2 영구 지급 (+24 고정) · 진화/전이 불가",
        },
        {
            "id": "ev_true_infernal_leg", "name": "[E] 眞-인퍼널 부츠", "slot": "다리", "subType": "발",
            "optionSlot": "다리", "isSubWeapon": False, "tier": "이벤트/지원", "attackType": "공통",
            "level": 1, "wear": "레벨 제한 없음 (버닝·도약 영구)", "isEvent": True, "fixedSpec": True, "isTimeLimited": False,
            "eventSource": "New 버닝 러시 · 改-도약 Ver.2 (영구)",
            "icon": "equipment/아퀼루스_부츠.png",
            "baseStats": {"찌르기": 90, "베기": 90, "물리방어": 56, "마법공격": 90, "마법방어": 90, "명중": 44, "회피": 90, "민첩": 44, "크리티컬": 44},
            "maxStats": {"찌르기": 90, "베기": 90, "물리방어": 56, "마법공격": 90, "마법방어": 90, "명중": 44, "회피": 90, "민첩": 44, "크리티컬": 44},
            "statRanges": {"찌르기": "66(+24)", "베기": "66(+24)", "물리방어": "56", "마법공격": "66(+24)", "마법방어": "66(+24)", "명중": "44", "회피": "90", "민첩": "44", "크리티컬": "44"},
            "sourceQuestIds": ["jellyppi_guide"],
            "note": "New 버닝 러시 · 改-도약 Ver.2 영구 지급 (+24 고정) · 진화/전이 불가",
        },
    ]

    added = 0
    for it in ev_infernal_items:
        if it["id"] not in by_id:
            it["dataIndex"] = len(items)
            it["isNew"] = False
            it["labels"] = ["EVENT"]
            it["recommendedOptions"] = []
            it["recommendedAbilities"] = []
            items.append(it)
            by_id[it["id"]] = it
            added += 1

    p.write_text(json.dumps(items, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"OK: data/items.json updated ([E] 眞-인퍼널 +{added}건, [E] 眞-아퀼루스 기간제/스펙 정교화 -> 총 {len(items)}건)")


def patch_items_db_and_advisor() -> None:
    # 1) items-db.js: distinguish time-limited vs permanent event badges
    ip = ROOT / "js" / "items-db.js"
    isrc = ip.read_text(encoding="utf-8")
    if "isTimeLimited" not in isrc:
        # Upgrade existing fixedSpec badge if present, or add cleanly
        isrc = isrc.replace(
            '이벤트 고정·전이불가',
            '" + (item.isTimeLimited ? "이벤트 기간제·최대작·전이불가" : "이벤트 영구·+24작·전이불가") + "',
        )
        ip.write_text(isrc, encoding="utf-8")
        print("OK: js/items-db.js event badges refined (기간제 vs 영구 +24작)")

    # 2) advisor-engine.js: clarify [E] 眞-아퀼루스 time-limited transition -> crafted Aquilus/Abyss + [E] 眞-인퍼널 backup
    ap = ROOT / "js" / "advisor-engine.js"
    if ap.exists():
        asrc = ap.read_text(encoding="utf-8")
        old_adv = '''        title: "[E] 眞-아퀼루스 유지 (일반 아퀼 중복 제작 스킵)",
        costEok: 0,
        gainText: "지원 고정 장비로 이클6까지 직행 → 시드 약 70억 절약",'''
        new_adv = '''        title: "[E] 眞-아퀼루스(기간제) 만료 전 제작 아퀼·어비스 교체 준비",
        costEok: 0,
        gainText: "기간제 만료 전 이클6/어비스 파밍 가속 · 공백 시 영구 [E] 眞-인퍼널(+24작) 임시 활용",'''
        if old_adv in asrc:
            asrc = asrc.replace(old_adv, new_adv, 1)
            ap.write_text(asrc, encoding="utf-8")
            print("OK: js/advisor-engine.js updated [E] 眞-아퀼루스 time-limited transition guidance")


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
  "js/char-rules.js",
  "js/state.js",
  "js/profile-manager.js"
]) {
  vm.runInNewContext(fs.readFileSync(path.join(root, rel), "utf8"), sandbox, { filename: rel });
}

const R = sandbox.TWCharRules;
const items = sandbox.TW_FALLBACK_DATA.items;

// G1: Spec-based automatic main element mapping
const g1 = {
  anaisDest: R.getDefaultElement("아나이스", "anais_dest", "MATK"),
  anaisGuard: R.getDefaultElement("아나이스", "anais_guard", "MR"),
  anaisDoll: R.getDefaultElement("아나이스", "anais_doll", "MATK"),
  isoletTiela: R.getDefaultElement("이솔렛", "isolet_tiela", "HACK"),
  isoletChant: R.getDefaultElement("이솔렛", "isolet_chant", "MR"),
  boris: R.getDefaultElement("보리스", "boris_mblade", "MBLADE"),
  roamini: R.getDefaultElement("로아미니", "roamini_curse", "MATK")
};
g1.ok = g1.anaisDest === "뇌" && g1.anaisGuard === "백" && g1.anaisDoll === "흑" &&
        g1.isoletTiela === "풍" && g1.isoletChant === "백" && g1.boris === "수" && g1.roamini === "흑";

// G2: Profile creation auto-fills element when omitted
sandbox.TWState.load([]);
const p1 = sandbox.TWState.addProfile("비호캐", "아나이스", new Date(), { buildSpec: "anais_guard" });
const p2 = sandbox.TWState.addProfile("수동화", "아나이스", new Date(), { buildSpec: "anais_dest", element: "화" });
const g2 = {
  autoGuardEl: p1.element,
  manualOverrideEl: p2.element,
  ok: p1.element === "백" && p2.element === "화"
};

// G3: Event gear differentiation ([E] 眞-인퍼널 8 permanent +24 vs [E] 眞-아퀼루스 8 time-limited max vs 아카드 +24)
const evInf = items.filter((i) => i.id.startsWith("ev_true_infernal_"));
const evAq = items.filter((i) => i.id.startsWith("ev_true_aquilus_"));
const evAk = items.find((i) => i.id.includes("akard") && i.isEvent);
const g3 = {
  totalItems: items.length,
  evInfernalCount: evInf.length,
  evInfernalLv1Permanent: evInf.every((i) => i.level === 1 && i.isTimeLimited === false && i.fixedSpec === true),
  evAquilusCount: evAq.length,
  evAquilusTimeLimited: evAq.every((i) => i.isTimeLimited === true && i.fixedSpec === true),
  evAkardEnchanted: Boolean(evAk && evAk.baseStats && evAk.baseStats["찌르기"] === 74)
};
g3.ok = g3.evInfernalCount === 8 && g3.evInfernalLv1Permanent && g3.evAquilusCount >= 8 && g3.evAquilusTimeLimited && g3.evAkardEnchanted;

console.log(JSON.stringify({ G1_specElements: g1, G2_profileAutoElement: g2, G3_eventTiersSplit: g3 }, null, 2));
'''
    res = subprocess.run([node_bin, "-e", verify_js, str(ROOT)], capture_output=True, text=True)
    if res.returncode != 0:
        print("VERIFY ERROR:", res.stderr, file=sys.stderr)
        sys.exit(1)
    print("\n=== 주속성 연동 · 이벤트 장비 재검토 검증 (G1~G3) ===")
    print(res.stdout.strip())


def main() -> int:
    try:
        patch_char_rules_elements()
        patch_state_js()
        patch_profile_manager_js()
        patch_event_items_json()
        patch_items_db_and_advisor()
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