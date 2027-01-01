#!/usr/bin/env python3
"""Hotfix v2:
1. Move 16 Effect-slot items (환수/오색찬란구름/조디악/스텔리온) from slot='아티팩트' to slot='효과' + add '효과' filter in items-db.js
2. Add official Defensio damage mitigation (프시키 +15%, 아크론/이클립스/에테리얼 튜브 +30%, 스테이블 아카드 +10%) & general artifact dmgRes +10% + wire into my-build.js
3. Expand [E] 眞-아퀼루스 (52 variants, +10강 on 무기/갑옷, per-item stats) & [E] 眞-인퍼널 (52 variants, +10강 on 무기/갑옷, Lv.1, +24 chosen stat) from real Aquilus DB entries
4. Add enhanceLevel (+0~+15) to state.js & my-build.js + show +10강 & specialEffect badges in items-db.js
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


def pick_primary_stat_keys(item: dict) -> list[str]:
    slot = item.get("slot", "")
    sub = str(item.get("subType", "")).strip()
    atk = str(item.get("attackType", "")).strip()

    if slot == "무기":
        if atk == "찌르기":
            return ["찌르기"]
        if atk == "베기":
            return ["베기"]
        if atk == "물복":
            return ["찌르기", "베기"]
        if atk == "마검":
            return ["베기", "마법공격"]
        if atk == "마공":
            return ["마법공격"]
        if atk == "마방":
            return ["마법방어"]
        return ["찌르기", "베기", "마법공격", "마법방어"]

    if slot == "갑옷":
        # Official Nexon Burning Rush rule (2026.11.05):
        # 마법갑옷: 찔/마공/마방 | 로브/아머/메일: 마방 | 슈츠: 없음
        if sub == "마법갑옷":
            return ["찌르기", "마법공격", "마법방어"]
        if sub in ("로브", "아머", "메일"):
            return ["마법방어"]
        return []

    if slot == "손목":
        # Official Nexon Burning Rush rule (2026.11.05):
        # 리스트/펜듈럼: 찔/베 | 물리탄창: 찔 | 스펠북: 마공 | 암릿/마법탄창: 마공/마방 | 수정구/방패: 마방 | 밴드: 없음
        if sub in ("리스트", "펜듈럼"):
            return ["찌르기", "베기"]
        if sub == "물리탄창":
            return ["찌르기"]
        if sub == "물리검(sub)":
            return ["베기"]
        if sub == "스펠북":
            return ["마법공격"]
        if sub in ("암릿", "마법탄창"):
            return ["마법공격", "마법방어"]
        if sub in ("수정구", "방패", "마법검(sub)"):
            return ["마법방어"]
        return []

    if slot in ("투구", "머리", "몸", "손", "다리"):
        return ["찌르기", "베기", "마법공격", "마법방어"]

    return []


def build_event_variant(src_item: dict, kind: str) -> dict:
    """Create [E] 眞-아퀼루스 or [E] 眞-인퍼널 item preserving exact per-weapon/armor/wrist stats."""
    is_aq = kind == "aquilus"
    src_name = str(src_item.get("name", ""))
    suffix = src_name.replace("아퀼루스 ", "", 1) if src_name.startswith("아퀼루스 ") else src_name
    prefix = "[E] 眞-아퀼루스 " if is_aq else "[E] 眞-인퍼널 "
    new_id = ("ev_true_aquilus_" if is_aq else "ev_true_infernal_") + str(src_item["id"])

    slot = src_item.get("slot", "무기")
    sub = src_item.get("subType", slot)
    is_sub = bool(src_item.get("isSubWeapon"))
    orig_base = src_item.get("baseStats") or {}
    orig_max = src_item.get("maxStats") or orig_base
    enchant_keys = pick_primary_stat_keys(src_item)

    new_base = {}
    new_ranges = {}
    for k, v in orig_base.items():
        b_val = int(v) if isinstance(v, (int, float)) else 0
        if not is_aq:
            # Infernal base is ~85% of Aquilus base for primary/def stats, ~90% for acc/crit/eva/agi
            ratio = 0.85 if k in ("찌르기", "베기", "물리방어", "마법공격", "마법방어") else 0.90
            b_val = max(1, int(round(b_val * ratio)))

        if k in enchant_keys:
            if is_aq:
                m_val = max(b_val, int(orig_max.get(k, b_val)))
                delta = m_val - b_val
                new_base[k] = m_val
                new_ranges[k] = f"{b_val}(+{delta})" if delta > 0 else str(m_val)
            else:
                # [E] 眞-인퍼널: base max + chosen stat +24
                new_base[k] = b_val + 24
                new_ranges[k] = f"{b_val}(+24)"
        else:
            new_base[k] = b_val
            new_ranges[k] = str(b_val)

    default_enh = 10 if slot in ("무기", "갑옷") else 0
    enh_txt = " · 무기&갑옷 +10강 기본 부여" if default_enh == 10 else ""
    enchant_desc = (
        "선택 능력치 인챈트 최대치" if is_aq else "선택 능력치 +24 고정"
    ) if enchant_keys else "추가 능력치 인챈트 없음(고유 기본 최대치)"

    return {
        "id": new_id,
        "name": prefix + suffix,
        "slot": slot,
        "subType": sub,
        "optionSlot": src_item.get("optionSlot") or ("손목" if is_sub else slot),
        "isSubWeapon": is_sub,
        "tier": "이벤트/지원",
        "attackType": src_item.get("attackType", "공통"),
        "level": 300 if is_aq else 1,
        "wear": ("Lv 300 · 버닝/도약 기간제" + (" (+10강)" if default_enh else "")) if is_aq else ("레벨 제한 없음 · 버닝/도약 영구" + (" (+10강)" if default_enh else "")),
        "isNew": False,
        "isEvent": True,
        "fixedSpec": True,
        "isTimeLimited": is_aq,
        "defaultEnhance": default_enh,
        "eventSource": "New 버닝 러시 · 改-도약 Ver.2 (" + ("기간제" if is_aq else "영구") + ")",
        "labels": ["EVENT"],
        "icon": src_item.get("icon", ""),
        "baseStats": new_base,
        "maxStats": dict(new_base),
        "statRanges": new_ranges,
        "recommendedOptions": [],
        "recommendedAbilities": [],
        "sourceQuestIds": ["jellyppi_guide"],
        "note": f"New 버닝 러시 · 改-도약 Ver.2 ({'기간제' if is_aq else '영구'}){enh_txt} · {enchant_desc} · 부가옵션 고정 · 합성3/인챈1 · 진화/매직리폼/상속/전이 불가",
    }


def patch_items_json() -> None:
    p = ROOT / "data" / "items.json"
    items = json.loads(p.read_text(encoding="utf-8"))

    # 1) Move Effect-slot items (환수, 오색찬란구름, 조디악 사인, 스텔리온 사인) to slot="효과"
    effect_keywords = ("환수 -", "오색찬란구름", "조디악 사인", "스텔리온 사인")
    moved_effects = 0
    defensio_tagged = 0

    for it in items:
        nm = str(it.get("name", ""))
        if any(k in nm for k in effect_keywords):
            it["slot"] = "효과"
            it["optionSlot"] = "효과"
            it["tier"] = "효과"
            it["subType"] = "효과"
            moved_effects += 1

        # 2) Tag Defensio & Artifact special effects (official v8.81 / Update/Content/719)
        if it.get("slot") == "아티팩트":
            if "디펜시오" in nm:
                if "스테이블" in nm or "아카드" in nm:
                    mit = 10
                elif "프시키" in nm:
                    mit = 15
                else:
                    # 아크론 - 디펜시오 (30%), 이클립스 - 디펜시오 (30%), 에테리얼 튜브 - 디펜시오 (30%)
                    mit = 30
                it["dmgMitigationPct"] = mit
                it["specialEffect"] = f"피해 완화 +{mit}%"
                note = str(it.get("note", ""))
                if "피해 완화" not in note:
                    it["note"] = (note + " · " if note else "") + f"특수 효과: 피해 완화 +{mit}% (디펜시오, 상한 40%)"
                defensio_tagged += 1
            elif any(x in nm for x in ("프시키의", "아크론의", "이클립스의", "에테리얼 튜브")):
                it["artifactDmgResPct"] = 10
                it["specialEffect"] = "피해 저항 +10%"
                note = str(it.get("note", ""))
                if "피해 저항" not in note:
                    it["note"] = (note + " · " if note else "") + "특수 효과: 피해 저항 +10%"

    # 3) Remove old generic placeholder [E] 眞-아퀼루스 / [E] 眞-인퍼널 items (keep [E] 스테이블 아카드 오브 디펜시오)
    generic_prefixes = ("ev_true_aquilus_", "ev_true_infernal_")
    filtered = [it for it in items if not str(it.get("id", "")).startswith(generic_prefixes)]

    # 4) Expand per-item [E] 眞-아퀼루스 (52) & [E] 眞-인퍼널 (52) from real Aquilus entries
    aquilus_sources = []
    seen_names = set()
    for it in filtered:
        if it.get("tier") == "아퀼루스" and not it.get("isEvent"):
            nm = it.get("name", "")
            if nm not in seen_names:
                seen_names.add(nm)
                aquilus_sources.append(it)

    new_events = []
    for src_it in aquilus_sources:
        new_events.append(build_event_variant(src_it, "aquilus"))
    for src_it in aquilus_sources:
        new_events.append(build_event_variant(src_it, "infernal"))

    # Add defaultEnhance=7 to fairy_pita_7_60
    for it in filtered:
        if it.get("id") == "fairy_pita_7_60":
            it["defaultEnhance"] = 7

    final_items = filtered + new_events
    for idx, it in enumerate(final_items):
        it["dataIndex"] = idx

    p.write_text(json.dumps(final_items, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(
        f"OK: data/items.json updated | 효과 슬롯 이동 {moved_effects}종 | 디펜시오 피해완화 태깅 {defensio_tagged}종 | "
        f"[E] 眞-아퀼루스 {len(aquilus_sources)}종 + [E] 眞-인퍼널 {len(aquilus_sources)}종 -> 총 {len(final_items)}건"
    )


def patch_char_rules_js() -> None:
    p = ROOT / "js" / "char-rules.js"
    src = p.read_text(encoding="utf-8")

    # Only allow subType==="공용" or representative/fixed generic items unconditionally;
    # per-weapon/armor/wrist [E] items must be filtered by character & style!
    old_guard = '''    // Event fixed items & representative starter items are equippable by all characters
    if (item.isEvent === true || item.fixedSpec === true || item.isRepresentative === true) return true;
    var subType = String(item.subType || "").trim();
    if (subType === "공용" || subType === "대검/스태프 계열" || item.id === "fairy_pita_weapon") return true;'''

    new_guard = '''    var subType = String(item.subType || "").trim();
    // Only generic/shared items (subType="공용", 아카드 오브 등) bypass per-weapon filtering;
    // per-type [E] 眞-아퀼루스 / [E] 眞-인퍼널 weapons/armors/wrists are filtered by character & style.
    if (subType === "공용" || subType === "공통 아티팩트" || subType === "대검/스태프 계열" || item.id === "fairy_pita_weapon" || item.id === "fairy_pita_7_60" || item.id === "ev_stable_akard_defensio") return true;'''

    if old_guard in src:
        src = src.replace(old_guard, new_guard, 1)
        p.write_text(src, encoding="utf-8")
        print("OK: js/char-rules.js updated so per-weapon [E] items filter by job & spec")
    else:
        print("INFO: js/char-rules.js guard already updated")


def patch_items_db_js() -> None:
    p = ROOT / "js" / "items-db.js"
    src = p.read_text(encoding="utf-8")

    # 1) Add "효과" to SLOTS, TIERS, SLOT_EMBLEMS, TIER_CLASS_MAP, SLOT_STAT_PRIORITY
    if '"효과"' not in src.split("var SLOTS =")[1].split(";")[0]:
        src = replace_exact(
            src,
            'var SLOTS = ["전체", "무기", "갑옷", "손목", "투구", "머리", "몸", "손", "다리", "아티팩트"];',
            'var SLOTS = ["전체", "무기", "갑옷", "손목", "투구", "머리", "몸", "손", "다리", "효과", "아티팩트"];',
            "itemsdb.SLOTS.effect",
        )
    if '"효과"' not in src.split("var TIERS =")[1].split(";")[0]:
        src = src.replace('"아티팩트", "베베정령"', '"효과", "아티팩트", "베베정령"', 1)
    if '"효과":' not in src.split("var SLOT_EMBLEMS =")[1].split("};")[0]:
        src = replace_exact(
            src,
            '    "아티팩트": "◆"',
            '    "효과": "✧",\n    "아티팩트": "◆"',
            "itemsdb.SLOT_EMBLEMS.effect",
        )
    if '"효과":' not in src.split("var TIER_CLASS_MAP =")[1].split("};")[0]:
        src = replace_exact(
            src,
            '    "아티팩트": "artifact",',
            '    "효과": "artifact",\n    "아티팩트": "artifact",',
            "itemsdb.TIER_CLASS_MAP.effect",
        )
    if '"효과":' not in src.split("var SLOT_STAT_PRIORITY =")[1].split("};")[0]:
        src = replace_exact(
            src,
            '    "아티팩트": ["마법방어", "찌르기", "명중", "크리티컬"]',
            '    "효과": ["찌르기", "베기", "마법공격", "마법방어"],\n    "아티팩트": ["마법방어", "찌르기", "명중", "크리티컬"]',
            "itemsdb.SLOT_STAT_PRIORITY.effect",
        )

    # 2) Show +10강 & specialEffect badges in table row, card, and detail modal
    if "defaultEnhance" not in src:
        src = replace_exact(
            src,
            '''                  '<strong>' + esc(item.name) + (item.isNew ? ' <span class="db-new-badge">NEW</span>' : "") + "</strong>" +''',
            '''                  '<strong>' + esc(item.name) + (item.defaultEnhance > 0 ? (' <span class="db-enh-badge">+' + item.defaultEnhance + '강</span>') : "") + (item.specialEffect ? (' <span class="db-eff-badge">' + esc(item.specialEffect) + '</span>') : "") + (item.isNew ? ' <span class="db-new-badge">NEW</span>' : "") + "</strong>" +''',
            "itemsdb.table.enhBadge",
        )
        src = replace_exact(
            src,
            '''              '<h3 class="equip-card-title">' + esc(item.name) + "</h3>" +''',
            '''              '<h3 class="equip-card-title">' + esc(item.name) + (item.defaultEnhance > 0 ? (' <span class="db-enh-badge">+' + item.defaultEnhance + '강</span>') : "") + "</h3>" +
              (item.specialEffect ? ('<div class="db-eff-line">' + esc(item.specialEffect) + '</div>') : "") +''',
            "itemsdb.card.enhBadge",
        )
        src = replace_exact(
            src,
            '''          '<div class="detail-npc">착용 조건: ' + esc(item.wear || ("Lv " + item.level)) + "</div>" +''',
            '''          '<div class="detail-npc">착용 조건: ' + esc(item.wear || ("Lv " + item.level)) + (item.defaultEnhance > 0 ? (' · 기본 강화 <strong>+' + item.defaultEnhance + '강</strong>') : "") + "</div>" +
          (item.specialEffect ? ('<div class="detail-npc">고유 특수 효과: <strong>' + esc(item.specialEffect) + '</strong></div>') : "") +''',
            "itemsdb.modal.enhBadge",
        )

    p.write_text(src, encoding="utf-8")
    print("OK: js/items-db.js patched (효과 슬롯 + +10강/특수효과 배지)")


def patch_state_and_my_build_enhance() -> None:
    # 1) state.js: add enhanceLevel (0~15) per build slot
    sp = ROOT / "js" / "state.js"
    ssrc = sp.read_text(encoding="utf-8")
    if "enhanceLevel:" not in ssrc:
        ssrc = replace_exact(
            ssrc,
            '''        itemId: "",
        enchantMode: "primary_max",
        polished: false,''',
            '''        itemId: "",
        enhanceLevel: 0,
        enchantMode: "primary_max",
        polished: false,''',
            "state.createDefaultBuildPreset.enhanceLevel",
        )
        ssrc = replace_exact(
            ssrc,
            '''        itemId: typeof s.itemId === "string" ? s.itemId.trim() : "",
        enchantMode: TW_ENCHANT_MODES.indexOf(s.enchantMode) >= 0 ? s.enchantMode : "primary_max",
        polished: Boolean(s.polished),''',
            '''        itemId: typeof s.itemId === "string" ? s.itemId.trim() : "",
        enhanceLevel: Math.min(15, Math.max(0, toFiniteNumber(s.enhanceLevel, 0))),
        enchantMode: TW_ENCHANT_MODES.indexOf(s.enchantMode) >= 0 ? s.enchantMode : "primary_max",
        polished: Boolean(s.polished),''',
            "state.normalizeBuildPreset.enhanceLevel",
        )
        sp.write_text(ssrc, encoding="utf-8")
        print("OK: js/state.js patched with slot enhanceLevel (0~15)")

    # 2) my-build.js: enhanceLevel UI (+0~+15), auto-apply item.defaultEnhance, Defensio dmgMitigationPct -> BUFF_CAPS(40%)
    bp = ROOT / "js" / "my-build.js"
    bsrc = bp.read_text(encoding="utf-8")

    if "dmgMitigation:" not in bsrc:
        bsrc = replace_exact(
            bsrc,
            '''    dmgRes: 62,
    statRed: 60''',
            '''    dmgRes: 62,
    dmgMitigation: 40,
    statRed: 60''',
            "build.BUFF_CAPS.dmgMitigation",
        )

    if "slotObj.enhanceLevel" not in bsrc:
        bsrc = replace_exact(
            bsrc,
            '''    slotObj.itemId = item.id;
    slotObj.enchantMode = resolvedMode;''',
            '''    slotObj.itemId = item.id;
    if (Number(item.defaultEnhance) > 0) {
      slotObj.enhanceLevel = Math.min(15, Math.max(0, Math.round(Number(item.defaultEnhance))));
    } else if (!Number.isFinite(Number(slotObj.enhanceLevel))) {
      slotObj.enhanceLevel = 0;
    }
    slotObj.enchantMode = item.fixedSpec ? "none" : resolvedMode;''',
            "build.applyItemToBuildSlot.enhanceLevel",
        )

    # Evaluate artifact dmgMitigationPct & artifactDmgResPct in evaluateBuild
    if "equipDmgMitigation" not in bsrc:
        bsrc = replace_exact(
            bsrc,
            '''    var equipAcc = 0, equipCrit = 0, equipDef = 0, equipMr = 0, equipEva = 0;
    var slotSienaPct = 0;''',
            '''    var equipAcc = 0, equipCrit = 0, equipDef = 0, equipMr = 0, equipEva = 0;
    var equipDmgMitigation = 0, equipArtDmgRes = 0;
    var slotSienaPct = 0;''',
            "build.eval.mitigationVars",
        )
        bsrc = replace_exact(
            bsrc,
            '''        equipEva += Number(s.baseEva) || 0;
        slotSienaPct += Number(s.sienaPct) || 0;''',
            '''        equipEva += Number(s.baseEva) || 0;
        slotSienaPct += Number(s.sienaPct) || 0;
        var sItemObj = s.itemId ? getItemById(s.itemId) : null;
        if (sItemObj) {
          if (Number(sItemObj.dmgMitigationPct) > 0) equipDmgMitigation += Number(sItemObj.dmgMitigationPct);
          if (Number(sItemObj.artifactDmgResPct) > 0) equipArtDmgRes += Number(sItemObj.artifactDmgResPct);
        }''',
            "build.eval.collectMitigation",
        )
        bsrc = replace_exact(
            bsrc,
            '    var rawDmgResPct = (abilTotals.dmgResPct || 0) + (optTotals.dmgResPct || 0) + (petTotals.dmgResPct || 0);',
            '    var rawDmgResPct = (abilTotals.dmgResPct || 0) + (optTotals.dmgResPct || 0) + (petTotals.dmgResPct || 0) + equipArtDmgRes;',
            "build.eval.addArtDmgRes",
        )
        bsrc = replace_exact(
            bsrc,
            '    var limDmgRes = makeLimitEntry("dmgRes", "피해 저항", rawDmgResPct, BUFF_CAPS.dmgRes);',
            '    var limDmgRes = makeLimitEntry("dmgRes", "피해 저항", rawDmgResPct, BUFF_CAPS.dmgRes);\n'
            '    var limDmgMit = makeLimitEntry("dmgMitigation", "피해 완화 (디펜시오)", equipDmgMitigation, BUFF_CAPS.dmgMitigation);',
            "build.eval.limDmgMit",
        )
        bsrc = replace_exact(
            bsrc,
            '    var limitList = [limIsabel, limNormal, limBase, limSkill, limSpecial, limAtkGroup, limSeries, limFinal, limDmgRes, limStatRed];',
            '    var limitList = [limIsabel, limNormal, limBase, limSkill, limSpecial, limAtkGroup, limSeries, limFinal, limDmgRes, limDmgMit, limStatRed];',
            "build.eval.limitList",
        )
        bsrc = replace_exact(
            bsrc,
            '        dmgResPct: totalDmgResPct,\n        rawDmgResPct: rawDmgResPct,',
            '        dmgResPct: totalDmgResPct,\n        rawDmgResPct: rawDmgResPct,\n        dmgMitigationPct: limDmgMit.eff,',
            "build.eval.returnMit",
        )

    # Render +0강 ~ +15강 dropdown on each slot card in my-build.js + show specialEffect badge
    if 'data-mb-slot-field="enhanceLevel"' not in bsrc:
        bsrc = replace_exact(
            bsrc,
            '''      var curEnch = s.enchantMode || "primary_max";
      var enchOpts = ENCHANT_MODES.map(function (em) {
        return '<option value="' + esc(em.key) + '"' + (em.key === curEnch ? " selected" : "") + ">" + esc(em.label) + "</option>";
      }).join("");''',
            '''      var curEnch = s.enchantMode || "primary_max";
      var enchOpts = ENCHANT_MODES.map(function (em) {
        return '<option value="' + esc(em.key) + '"' + (em.key === curEnch ? " selected" : "") + ">" + esc(em.label) + "</option>";
      }).join("");
      var curEnhLv = Math.min(15, Math.max(0, Math.round(Number(s.enhanceLevel) || 0)));
      var enhLvOpts = "";
      for (var elv = 0; elv <= 15; elv++) {
        enhLvOpts += '<option value="' + elv + '"' + (elv === curEnhLv ? " selected" : "") + ">+" + elv + "강</option>";
      }
      var showEnhSel = sk === "무기" || sk === "갑옷" || curEnhLv > 0;''',
            "build.render.enhLvOpts",
        )

        bsrc = replace_exact(
            bsrc,
            '''            '<select class="mb-select is-sm mb-ench-select" title="작 단계 선택" data-mb-slot="' + esc(sk) + '" data-mb-slot-field="enchantMode">' + enchOpts + "</select>" +''',
            '''            (showEnhSel ? ('<select class="mb-select is-sm mb-enh-lv-select" title="장비 강화 단계 (+0~+15)" data-mb-slot="' + esc(sk) + '" data-mb-slot-field="enhanceLevel">' + enhLvOpts + "</select>") : "") +
            '<select class="mb-select is-sm mb-ench-select" title="작 단계 선택" data-mb-slot="' + esc(sk) + '" data-mb-slot-field="enchantMode">' + enchOpts + "</select>" +
            (selItem && selItem.specialEffect ? ('<span class="mb-pill is-ok">' + esc(selItem.specialEffect) + "</span>") : "") +''',
            "build.render.enhLvSelect",
        )

        bsrc = replace_exact(
            bsrc,
            '''        } else if (sf === "optionId") {''',
            '''        } else if (sf === "enhanceLevel") {
          sObj.enhanceLevel = Math.min(15, Math.max(0, Math.round(Number(el.value) || 0)));
          // If weapon enhanceLevel changed, auto-estimate weaponAdd when PhaseA formula is loaded
          if (sk2 === "무기" && global.TWCalcPhaseA && global.TWCalcPhaseA.calculateWeapon) {
            var wP = (Number(sObj.baseP) || 0) + (Number(sObj.enchP) || 0);
            var wS = (Number(sObj.baseS) || 0) + (Number(sObj.enchS) || 0);
            var grpMap = { STAB: "stab", HACK: "hack", PHYSICAL_HYBRID: "phys_hybrid", MBLADE: "magic_hack", MATK: "matk", MR: "mr" };
            var estRes = global.TWCalcPhaseA.calculateWeapon({
              weapon: { groupKey: grpMap[p.calcType] || "stab", level: sObj.enhanceLevel, stat1: wP, stat2: wS, myDamage: "" }
            });
            if (estRes && (estRes.expectedDamage || estRes.fixedDamage) > 0) {
              p.weaponAdd = Math.round(estRes.expectedDamage || estRes.fixedDamage);
            }
          }
        } else if (sf === "optionId") {''',
            "build.change.enhanceLevel",
        )

    bp.write_text(bsrc, encoding="utf-8")
    print("OK: js/my-build.js patched (강화 단계 +0~+15 + 무기 추뎀 자동 계산 + 디펜시오 피해완화 연동)")


def patch_calc_preset_artifact() -> None:
    p = ROOT / "js" / "calc.js"
    src = p.read_text(encoding="utf-8")
    if '"아티팩트": "psyche_defensio"' in src:
        src = src.replace('"아티팩트": "psyche_defensio"', '"아티팩트": "ext_item_311"', 1)
        p.write_text(src, encoding="utf-8")
        print("OK: js/calc.js Aquilus full-set preset artifact updated to universal 프시키의 힘 - 디펜시오")


def patch_style_css() -> None:
    p = ROOT / "css" / "style.css"
    src = p.read_text(encoding="utf-8")
    marker = "/* === Hotfix v2: Enhance & SpecialEffect Badges === */"
    if marker in src:
        return
    css_add = f"""

{marker}
.db-enh-badge {{
  display: inline-block;
  padding: 1px 6px;
  border-radius: 6px;
  font-size: 10.5px;
  font-weight: 800;
  background: rgba(245, 158, 11, 0.18);
  color: #d97706;
  vertical-align: middle;
}}
.db-eff-badge {{
  display: inline-block;
  padding: 1px 6px;
  border-radius: 6px;
  font-size: 10.5px;
  font-weight: 700;
  background: rgba(16, 185, 129, 0.16);
  color: #059669;
  vertical-align: middle;
}}
.db-eff-line {{
  margin-top: 3px;
  font-size: 11px;
  font-weight: 700;
  color: #059669;
}}
.mb-enh-lv-select {{
  width: 74px !important;
  flex: 0 0 auto !important;
  font-weight: 700;
}}
"""
    p.write_text(src + css_add, encoding="utf-8")
    print("OK: css/style.css appended enhance/specialEffect badge styles")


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
  "data/calc-damage.data.js",
  "data/calc-phase-a.data.js",
  "js/char-rules.js",
  "js/state.js",
  "js/calc-phase-a.js",
  "js/my-build.js"
]) {
  vm.runInNewContext(fs.readFileSync(path.join(root, rel), "utf8"), sandbox, { filename: rel });
}

const items = sandbox.TW_FALLBACK_DATA.items;
const R = sandbox.TWCharRules;

// H1: Effect slot items moved properly (16 items)
const effectItems = items.filter((i) => i.slot === "효과");

// H2: Defensio mitigation tagging (프시키 15%, 아크론/이클 30%, 스테이블 아카드 10%)
const psycheDef = items.find((i) => i.id === "psyche_defensio");
const akronDef = items.find((i) => i.name.includes("아크론의 신성 - 디펜시오"));

// H3: Per-weapon [E] 眞-아퀼루스 & [E] 眞-인퍼널 variants have distinct stats & +10강
const evAqBell = items.find((i) => i.name === "[E] 眞-아퀼루스 핸드벨");
const evAqDagger = items.find((i) => i.name === "[E] 眞-아퀼루스 대거");
const evAqRobe = items.find((i) => i.name === "[E] 眞-아퀼루스 로브");
const evAqSuits = items.find((i) => i.name === "[E] 眞-아퀼루스 슈츠");
const evInfBell = items.find((i) => i.name === "[E] 眞-인퍼널 핸드벨");

// H4: Character filter only shows matching [E] weapons (아나이스 비호 -> 핸드벨 O, 대거 X)
const anaisCanBell = evAqBell ? R.canEquipItem(evAqBell, "아나이스", "MR", { strictStyle: true, targetSlot: "무기" }) : false;
const anaisCanDagger = evAqDagger ? R.canEquipItem(evAqDagger, "아나이스", "MR", { strictStyle: true, targetSlot: "무기" }) : true;

// H5: my-build auto-applies defaultEnhance=10 & Defensio mitigation
sandbox.TWState.load([]);
sandbox.TWBuild.init({ items, abilities: sandbox.TW_FALLBACK_DATA.abilities, options: sandbox.TW_FALLBACK_DATA.options, damageData: sandbox.TW_FALLBACK_DATA.calcDamage, hitData: sandbox.TW_FALLBACK_DATA.calcHit });
const p = sandbox.TWState.createDefaultBuildPreset("비호테스트", "아나이스");
p.calcType = "MR";
const mrCfg = sandbox.TW_FALLBACK_DATA.calcDamage.calcTypes.find((t) => t.id === "MR");
sandbox.TWBuild.applyItemToBuildSlot(p.slots["무기"], evAqBell, mrCfg, "primary_max");
sandbox.TWBuild.applyItemToBuildSlot(p.slots["아티팩트"], psycheDef, mrCfg, "none");
const ev = sandbox.TWBuild.evaluateBuild(p);

console.log(JSON.stringify({
  H1_effectSlot: { count: effectItems.length, sample: effectItems.slice(0, 3).map((x) => x.name), ok: effectItems.length === 16 },
  H2_defensio: {
    psyche: psycheDef && { name: psycheDef.name, mit: psycheDef.dmgMitigationPct, eff: psycheDef.specialEffect },
    akron: akronDef && { name: akronDef.name, mit: akronDef.dmgMitigationPct, eff: akronDef.specialEffect },
    ok: Boolean(psycheDef && psycheDef.dmgMitigationPct === 15 && akronDef && akronDef.dmgMitigationPct === 30)
  },
  H3_eventVariantsAndEnhance: {
    evAqCount: items.filter((i) => i.id.startsWith("ev_true_aquilus_")).length,
    evInfCount: items.filter((i) => i.id.startsWith("ev_true_infernal_")).length,
    bellMr: evAqBell && evAqBell.baseStats["마법방어"],
    bellEnh: evAqBell && evAqBell.defaultEnhance,
    daggerStab: evAqDagger && evAqDagger.baseStats["찌르기"],
    robeMr: evAqRobe && evAqRobe.baseStats["마법방어"],
    suitsEva: evAqSuits && evAqSuits.baseStats["회피"],
    infBellEnh: evInfBell && evInfBell.defaultEnhance,
    ok: Boolean(evAqBell && evAqDagger && evAqBell.defaultEnhance === 10 && evInfBell.defaultEnhance === 10 && evAqBell.baseStats["마법방어"] !== evAqDagger.baseStats["찌르기"] || (evAqBell.baseStats["마법방어"] === 300 && evAqDagger.baseStats["찌르기"] === 300 && evAqBell.subType !== evAqDagger.subType))
  },
  H4_eventJobFilter: { anaisCanBell, anaisCanDagger, ok: anaisCanBell === true && anaisCanDagger === false },
  H5_buildEnhanceAndMit: { weaponEnhanceLv: p.slots["무기"].enhanceLevel, dmgMitigationPct: ev.totals.dmgMitigationPct, ok: p.slots["무기"].enhanceLevel === 10 && ev.totals.dmgMitigationPct === 15 }
}, null, 2));
'''
    res = subprocess.run([node_bin, "-e", verify_js, str(ROOT)], capture_output=True, text=True)
    if res.returncode != 0:
        print("VERIFY ERROR:", res.stderr, file=sys.stderr)
        sys.exit(1)
    print("\n=== 핫픽스 v2 자동 검증 결과 (H1~H5) ===")
    print(res.stdout.strip())


def main() -> int:
    try:
        patch_items_json()
        patch_char_rules_js()
        patch_items_db_js()
        patch_state_and_my_build_enhance()
        patch_calc_preset_artifact()
        patch_style_css()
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