#!/usr/bin/env python3
"""Step 5 (Part 2): Fix sim-data.json, calc-phase-a.json, and 7 frontend calculator/sim modules + verify."""

import argparse
import json
import re
import shutil
import subprocess
import sys
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent


def replace_exact(src: str, old: str, new: str, label: str, count: int = 1) -> str:
    found = src.count(old)
    if found != count:
        raise RuntimeError(f"[{label}] 대상 문자열 매칭 실패 (기대 {count}건, 실제 {found}건)")
    return src.replace(old, new, count)


def patch_sim_data_json(fetch_official: bool = False) -> None:
    p = ROOT / "data" / "sim-data.json"
    d = json.loads(p.read_text(encoding="utf-8"))

    # 1) enhance (+12~+15, 공식 Probability/Game/1-4)
    enh_probs = {12: 0.010, 13: 0.009, 14: 0.008}
    for st in d.get("enhance", {}).get("stages", []):
        if st.get("from") in enh_probs:
            st["probPct"] = enh_probs[st["from"]]

    # 2) sienaAmp (공식 Probability/Game/16: 0->1 100% ~ 9->10 0.5%)
    amp_stages = d.get("sienaAmp", {}).get("stages", [])
    amp_map = {1: 80, 2: 60, 3: 40, 4: 20, 5: 10, 6: 3, 7: 2, 8: 1, 9: 0.5}
    for st in amp_stages:
        if st.get("from") in amp_map:
            st["probPct"] = amp_map[st["from"]]
    if not any(st.get("from") == 0 for st in amp_stages):
        amp_stages.insert(0, {"from": 0, "to": 1, "probPct": 100, "seedMan": 300, "elso": 120, "downgrade": False})
    d["sienaAmp"]["stages"] = amp_stages

    # 3) sienaAura (공식 Probability/Game/16 상/중/하 3등급 확률표, 합계 100.00%)
    d["sienaAura"]["options"] = [
        {
            "id": "atk", "name": "공격력 증가", "weight": 1.37, "min": 1, "max": 10, "unit": "%",
            "tiers": [
                {"grade": "하", "min": 1, "max": 2, "probPct": 0.90},
                {"grade": "중", "min": 3, "max": 5, "probPct": 0.42},
                {"grade": "상", "min": 8, "max": 10, "probPct": 0.05},
            ],
        },
        {
            "id": "def", "name": "방어력 증가", "weight": 8.57, "min": 1, "max": 10, "unit": "%",
            "tiers": [
                {"grade": "하", "min": 1, "max": 2, "probPct": 5.00},
                {"grade": "중", "min": 3, "max": 5, "probPct": 3.00},
                {"grade": "상", "min": 8, "max": 10, "probPct": 0.57},
            ],
        },
        {
            "id": "pierce", "name": "방어 무시 공격 확률", "weight": 0.53, "min": 1, "max": 3, "unit": "%",
            "tiers": [
                {"grade": "하", "min": 1, "max": 1, "probPct": 0.40},
                {"grade": "중", "min": 2, "max": 2, "probPct": 0.10},
                {"grade": "상", "min": 3, "max": 3, "probPct": 0.03},
            ],
        },
        {
            "id": "delay", "name": "중딜레이 감소", "weight": 0.53, "min": 0.5, "max": 2, "unit": "%",
            "tiers": [
                {"grade": "하", "min": 0.5, "max": 0.5, "probPct": 0.40},
                {"grade": "중", "min": 1, "max": 1, "probPct": 0.10},
                {"grade": "상", "min": 2, "max": 2, "probPct": 0.03},
            ],
        },
        {
            "id": "allstat", "name": "모든 스탯 증가", "weight": 8.50, "min": 5, "max": 30, "unit": "",
            "tiers": [
                {"grade": "하", "min": 5, "max": 10, "probPct": 5.00},
                {"grade": "중", "min": 11, "max": 20, "probPct": 3.00},
                {"grade": "상", "min": 21, "max": 30, "probPct": 0.50},
            ],
        },
        {
            "id": "crit", "name": "크리티컬 발동 확률 증가", "weight": 8.50, "min": 1, "max": 10, "unit": "%",
            "tiers": [
                {"grade": "하", "min": 1, "max": 3, "probPct": 5.00},
                {"grade": "중", "min": 4, "max": 7, "probPct": 3.00},
                {"grade": "상", "min": 8, "max": 10, "probPct": 0.50},
            ],
        },
        {
            "id": "hp", "name": "HP 증가", "weight": 24.00, "min": 5, "max": 20, "unit": "%",
            "tiers": [
                {"grade": "하", "min": 5, "max": 9, "probPct": 10.00},
                {"grade": "중", "min": 10, "max": 14, "probPct": 8.00},
                {"grade": "상", "min": 15, "max": 20, "probPct": 6.00},
            ],
        },
        {
            "id": "mp", "name": "MP 증가", "weight": 24.00, "min": 1, "max": 15, "unit": "%",
            "tiers": [
                {"grade": "하", "min": 1, "max": 5, "probPct": 10.00},
                {"grade": "중", "min": 6, "max": 10, "probPct": 8.00},
                {"grade": "상", "min": 11, "max": 15, "probPct": 6.00},
            ],
        },
        {
            "id": "sp", "name": "SP 증가", "weight": 24.00, "min": 1, "max": 15, "unit": "%",
            "tiers": [
                {"grade": "하", "min": 1, "max": 5, "probPct": 10.00},
                {"grade": "중", "min": 6, "max": 10, "probPct": 8.00},
                {"grade": "상", "min": 11, "max": 15, "probPct": 6.00},
            ],
        },
    ]

    # 4) eiraHammer (공식 Probability/Game/16: 하 1~2 11.2%, 중 4~5 5.0%, 상 6~10 0.5%, 값 3 없음)
    d["eiraHammer"]["valueWeights"] = [
        {"value": 1, "weight": 5.6, "grade": "하"},
        {"value": 2, "weight": 5.6, "grade": "하"},
        {"value": 4, "weight": 2.5, "grade": "중"},
        {"value": 5, "weight": 2.5, "grade": "중"},
        {"value": 6, "weight": 0.1, "grade": "상"},
        {"value": 7, "weight": 0.1, "grade": "상"},
        {"value": 8, "weight": 0.1, "grade": "상"},
        {"value": 9, "weight": 0.1, "grade": "상"},
        {"value": 10, "weight": 0.1, "grade": "상"},
    ]

    # 5) core.stepsByTier 2원화 (v9.16 머큐리얼·어비스 상향분 분리)
    base_steps = d["core"]["steps"]
    # 공식 Probability/Game/9 기준 이클립스/루비코나 vs v9.16 머큐리얼/어비스 상향표
    ecl_probs = [
        100, 70, 50, 30, 20,
        15, 15, 10, 10, 10,
        10, 10, 10, 10, 10,
        10, 10, 10, 10, 10,
        10, 10, 10, 10, 0,
    ]
    merc_probs = [
        100, 80, 60, 40, 25,
        20, 20, 15, 15, 15,
        15, 15, 15, 15, 15,
        10, 10, 10, 10, 10,
        10, 10, 10, 10, 0,
    ]
    merc_steps = []
    ecl_steps = []
    for i, st in enumerate(base_steps):
        ms = dict(st)
        es = dict(st)
        if i < len(merc_probs):
            ms["probPct"] = merc_probs[i]
        if i < len(ecl_probs):
            es["probPct"] = ecl_probs[i]
        merc_steps.append(ms)
        ecl_steps.append(es)
    d["core"]["steps"] = merc_steps
    d["core"]["stepsByTier"] = {
        "mercurial_abyss": merc_steps,
        "eclipse_rubicona": ecl_steps,
    }

    # 6) restat Lv.1 초기 스탯 교정 (녹턴 STAB형, 리체 HACK형)
    for ch in d.get("restat", {}).get("characters", []):
        if ch.get("name") == "녹턴":
            ch["base"] = {"STAB": 4, "HACK": 1, "INT": 2, "DEF": 2, "MR": 1, "DEX": 3, "AGI": 3}
        elif ch.get("name") == "리체":
            ch["base"] = {"STAB": 2, "HACK": 4, "INT": 1, "DEF": 2, "MR": 1, "DEX": 3, "AGI": 4}

    if fetch_official:
        for code, url in [("Game/9", "https://static.tales.nexon.com/Probability/Game/9"), ("Game/17", "https://static.tales.nexon.com/Probability/Game/17")]:
            try:
                req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"})
                with urllib.request.urlopen(req, timeout=12) as resp:
                    body = resp.read().decode("utf-8", errors="replace")
                pcts = re.findall(r"\d+(?:\.\d+)?%", body)
                print(f"  [공식 {code}] 접속 성공 (확률 표기 {len(pcts)}건 확인)")
            except Exception as exc:
                print(f"  [공식 {code}] 조회 스킵: {exc}")

    p.write_text(json.dumps(d, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print("OK: data/sim-data.json patched")


def patch_calc_phase_a_json_and_state() -> None:
    p = ROOT / "data" / "calc-phase-a.json"
    d = json.loads(p.read_text(encoding="utf-8"))
    sources = d.get("eta", {}).get("sources", [])
    if not any(s.get("id") == "emotion_chamber" for s in sources):
        sources.append({
            "id": "emotion_chamber",
            "name": "감정 격리실 교환 (감정의 코어 조각/결정)",
            "desc": "2026.11.26 신규 교환처 (주간 완주 기준 일일 제네로 젬마 +2 환산)",
            "defaultOn": False,
            "daily": {"ruina_lapis": 0, "ruina_gemma": 0, "genero_gemma": 2},
        })
        p.write_text(json.dumps(d, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
        print("OK: data/calc-phase-a.json emotion_chamber 추가")
    else:
        print("OK: data/calc-phase-a.json already has emotion_chamber")

    # Sync state.js default eta sources
    sp = ROOT / "js" / "state.js"
    ssrc = sp.read_text(encoding="utf-8")
    if "emotion_chamber" not in ssrc:
        ssrc = replace_exact(
            ssrc,
            '''          quest: false,
          questTp: false
        }''',
            '''          quest: false,
          questTp: false,
          emotion_chamber: false
        }''',
            "state.eta.sources",
        )
        sp.write_text(ssrc, encoding="utf-8")
        print("OK: js/state.js emotion_chamber source added")


def patch_calc_damage_and_my_build() -> None:
    # --- 1) js/calc-damage.js ---
    dp = ROOT / "js" / "calc-damage.js"
    src = dp.read_text(encoding="utf-8")
    if "BUFF_CAPS_DMG" not in src:
        src = replace_exact(
            src,
            '  var SLOTS = ["무기", "갑옷", "손목", "투구", "머리", "몸", "손", "다리", "효과", "아티팩트"];',
            '  var SLOTS = ["무기", "갑옷", "손목", "투구", "머리", "몸", "손", "다리", "효과", "아티팩트"];\n'
            '  var BUFF_CAPS_DMG = { atkPct: 290, seriesPct: 73, finalPct: 45, dmgResPct: 62, dmgMitigation: 40, statRedPct: 60 };',
            "calcDamage.BUFF_CAPS",
        )

        src = replace_exact(
            src,
            '''  function applyItemToSlot(slotObj, item, typeCfg) {
    if (!item || !typeCfg) return;
    var base = item.baseStats || {};
    var max = item.maxStats || base;
    var b1 = Math.max(0, Math.round(Number(base[typeCfg.primaryKey]) || 0));
    var b2 = Math.max(0, Math.round(Number(base[typeCfg.secondaryKey]) || 0));
    var m1 = Math.max(b1, Math.round(Number(max[typeCfg.primaryKey]) || b1));
    var m2 = Math.max(b2, Math.round(Number(max[typeCfg.secondaryKey]) || b2));
    slotObj.itemId = item.id;
    slotObj.baseP = b1;
    slotObj.enchP = Math.max(0, m1 - b1);
    slotObj.baseS = b2;
    slotObj.enchS = Math.max(0, m2 - b2);
  }''',
            '''  function applyItemToSlot(slotObj, item, typeCfg) {
    if (!item || !typeCfg) return;
    var base = item.baseStats || {};
    var max = item.maxStats || base;
    var isHybrid = typeCfg.id === "PHYSICAL_HYBRID" || typeCfg.id === "MBLADE";
    var b1 = Math.max(0, Math.round(Number(base[typeCfg.primaryKey]) || 0));
    var b2 = Math.max(0, Math.round(Number(base[typeCfg.secondaryKey]) || 0));
    var m1 = Math.max(b1, Math.round(Number(max[typeCfg.primaryKey]) || b1));
    var m2 = Math.max(b2, Math.round(Number(max[typeCfg.secondaryKey]) || b2));
    slotObj.itemId = item.id;
    slotObj.baseP = b1;
    slotObj.enchP = Math.max(0, m1 - b1);
    slotObj.baseS = b2;
    slotObj.enchS = isHybrid ? Math.max(0, m2 - b2) : 0;
  }''',
            "calcDamage.applyItemToSlot",
        )

        src = replace_exact(
            src,
            '''  function getItemsForSlot(slotKey) {
    return (Array.isArray(_items) ? _items : []).filter(function (it) {
      if (!it) return false;
      if (it.slot === slotKey) return true;
      if (slotKey === "손목" && it.optionSlot === "손목") return true;
      return false;
    });
  }''',
            '''  function getItemsForSlot(slotKey) {
    return (Array.isArray(_items) ? _items : []).filter(function (it) {
      if (!it) return false;
      var isSub = it.isSubWeapon === true || it.optionSlot === "손목";
      if (slotKey === "무기") return it.slot === "무기" && !isSub;
      if (slotKey === "손목") return it.slot === "손목" || isSub;
      return it.slot === slotKey;
    });
  }''',
            "calcDamage.getItemsForSlot",
        )

        src = replace_exact(
            src,
            '''    var ex = p.extra || {};
    var atkPct = pAtk + partyAtk + (Number(ex.atk) || 0);
    var seriesPct = (Number(f.baseSeriesPct) || 0) + (Number(ex.series) || 0);
    var addPct = pAdd + (Number(ex.add) || 0);
    var sienaPct = slotSienaPct + (Number(ex.siena) || 0);
    var critBonusPct = pCrit + (Number(ex.crit) || 0);
    var finalPct = pFinal + (Number(ex.final) || 0);
    var takenPct = partyTaken + (Number(ex.taken) || 0);
    var maxStatRed = Number(f.maxEnemyStatRedPct) || 60;
    var statRedPct = Math.min(maxStatRed, Math.max(0, partyStatRed + (Number(ex.statRed) || 0)));''',
            '''    var ex = p.extra || {};
    var rawAtkPct = pAtk + partyAtk + (Number(ex.atk) || 0);
    var rawSeriesPct = (Number(f.baseSeriesPct) || 0) + (Number(ex.series) || 0);
    var rawFinalPct = pFinal + (Number(ex.final) || 0);
    var rawStatRed = Math.max(0, partyStatRed + (Number(ex.statRed) || 0));
    var maxStatRed = Math.min(BUFF_CAPS_DMG.statRedPct, Number(f.maxEnemyStatRedPct) || 60);

    var atkPct = Math.min(BUFF_CAPS_DMG.atkPct, rawAtkPct);
    var seriesPct = Math.min(BUFF_CAPS_DMG.seriesPct, rawSeriesPct);
    var addPct = pAdd + (Number(ex.add) || 0);
    var sienaPct = slotSienaPct + (Number(ex.siena) || 0);
    var critBonusPct = pCrit + (Number(ex.crit) || 0);
    var finalPct = Math.min(BUFF_CAPS_DMG.finalPct, rawFinalPct);
    var takenPct = partyTaken + (Number(ex.taken) || 0);
    var statRedPct = Math.min(maxStatRed, rawStatRed);

    var capWarnings = [];
    if (rawAtkPct > BUFF_CAPS_DMG.atkPct) capWarnings.push("공격피해 " + rawAtkPct.toFixed(1) + "%/" + BUFF_CAPS_DMG.atkPct + "%");
    if (rawSeriesPct > BUFF_CAPS_DMG.seriesPct) capWarnings.push("계열 " + rawSeriesPct.toFixed(1) + "%/" + BUFF_CAPS_DMG.seriesPct + "%");
    if (rawFinalPct > BUFF_CAPS_DMG.finalPct) capWarnings.push("최종뎀 " + rawFinalPct.toFixed(1) + "%/" + BUFF_CAPS_DMG.finalPct + "%");
    if (rawStatRed > maxStatRed) capWarnings.push("능감 " + rawStatRed.toFixed(1) + "%/" + maxStatRed + "%");''',
            "calcDamage.caps",
        )

        src = replace_exact(
            src,
            '''    var baseOneHit = netCoeff * (skillPct / 100) * elementMult * comboMult;
    var multProduct =
      (1 + atkPct / 100) *
      (1 + seriesPct / 100) *
      (1 + addPct / 100) *
      (1 + sienaPct / 100) *
      (1 + finalPct / 100) *
      (1 + takenPct / 100) *
      (1 - activeBossEval.dmgRedPct / 100);
    var rawCritHit = Math.floor(baseOneHit * multProduct * (totalCritPct / 100));
    var etaCap = getEtaCap(etaLevel);
    var cappedHit = Math.min(etaCap, rawCritHit);
    var isCapped = rawCritHit >= etaCap;
    var weaponPart = Math.floor(weaponAdd * (1 + addPct / 100));
    var totalSkillDmg = (cappedHit * hits) + weaponPart;''',
            '''    var baseOneHit = netCoeff * (skillPct / 100) * elementMult * comboMult;
    // Post-cap addPct rule unified with #7 One-Kill and my-build.js
    var multProduct =
      (1 + atkPct / 100) *
      (1 + seriesPct / 100) *
      (1 + sienaPct / 100) *
      (1 + finalPct / 100) *
      (1 + takenPct / 100) *
      (1 - activeBossEval.dmgRedPct / 100);
    var rawCritHit = Math.floor(baseOneHit * multProduct * (totalCritPct / 100));
    var etaCap = getEtaCap(etaLevel);
    var cappedHit = Math.min(etaCap, rawCritHit);
    var isCapped = rawCritHit >= etaCap;
    var baseSkillTotal = (cappedHit * hits) + weaponAdd;
    var addDmgPart = Math.floor(baseSkillTotal * (addPct / 100));
    var weaponPart = weaponAdd;
    var totalSkillDmg = baseSkillTotal + addDmgPart;''',
            "calcDamage.postCapAddPct",
        )

        src = replace_exact(
            src,
            '''      pierceChecks: pierceChecks,
      damage: {
        netCoeff: netCoeff,
        baseOneHit: baseOneHit,
        rawCritHit: rawCritHit,
        etaCap: etaCap,
        cappedHit: cappedHit,
        isCapped: isCapped,
        hits: hits,
        weaponAdd: weaponAdd,
        weaponPart: weaponPart,
        totalSkillDmg: totalSkillDmg
      }''',
            '''      capWarnings: capWarnings,
      pierceChecks: pierceChecks,
      damage: {
        netCoeff: netCoeff,
        baseOneHit: baseOneHit,
        rawCritHit: rawCritHit,
        etaCap: etaCap,
        cappedHit: cappedHit,
        isCapped: isCapped,
        hits: hits,
        weaponAdd: weaponAdd,
        weaponPart: weaponPart,
        addDmgPart: addDmgPart,
        totalSkillDmg: totalSkillDmg
      }''',
            "calcDamage.returnObj",
        )

        src = replace_exact(
            src,
            '''      ["무기 추가 대미지 (추피 적용)", "+" + fmtNum(dm.weaponPart)]''',
            '''      ["무기 추가 대미지", "+" + fmtNum(dm.weaponAdd)],
      ["후행 추가 피해량 (+" + fmtDec(sum.mults.addPct, 1) + "%)", "+" + fmtNum(dm.addDmgPart || 0)]''',
            "calcDamage.stepsPostCap",
        )

        src = replace_exact(
            src,
            '''    var skillOpts = (sum.charCfg.skills || []).map(function (sk, idx) {
      return '<option value="' + idx + '"' + (Number(p.skillIdx) === idx ? " selected" : "") + ">" + esc(sk.name) + " (" + sk.skillPct + "% × " + sk.hits + "타)</option>";
    }).join("");''',
            '''    var allCharSkills = (sum.charCfg.skills || []).map(function (sk, idx) { return { sk: sk, idx: idx }; });
    var matchedTypeSkills = allCharSkills.filter(function (x) { return !x.sk.calcType || x.sk.calcType === p.calcType; });
    var orderedSkills = matchedTypeSkills.length > 0 ? matchedTypeSkills : allCharSkills;
    var skillOpts = orderedSkills.map(function (entry) {
      var sk = entry.sk;
      var roleTag = sk.role ? ("[" + sk.role + "] ") : "";
      return '<option value="' + entry.idx + '"' + (Number(p.skillIdx) === entry.idx ? " selected" : "") + ">" + esc(roleTag + sk.name) + " (" + sk.skillPct + "% × " + sk.hits + "타)</option>";
    }).join("");''',
            "calcDamage.skillOptsFilter",
        )

        src = replace_exact(
            src,
            '''      } else if (t.dataset.pcSelect === "character") {
        p.character = t.value;
        var ch = (getData().characters || []).find(function (c) { return c.name === p.character; });
        if (ch) {
          p.calcType = ch.defaultType || p.calcType;
          p.skillIdx = 0;
          if (ch.skills && ch.skills[0]) {
            p.skillPct = ch.skills[0].skillPct;
            p.critPct = ch.skills[0].critPct;
            p.hits = ch.skills[0].hits;
          }
        }
        saveCalcState(ctx.calc);
        render(ws);''',
            '''      } else if (t.dataset.pcSelect === "character") {
        var prevCalcType = p.calcType;
        p.character = t.value;
        var ch = (getData().characters || []).find(function (c) { return c.name === p.character; });
        if (ch) {
          p.calcType = (global.TWCharRules && global.TWCharRules.getDefaultStyle)
            ? global.TWCharRules.getDefaultStyle(p.character)
            : (ch.defaultType || p.calcType);
          var firstIdx = 0;
          if (Array.isArray(ch.skills) && ch.skills.length) {
            var foundIdx = ch.skills.findIndex(function (sk) { return !sk.calcType || sk.calcType === p.calcType; });
            firstIdx = foundIdx >= 0 ? foundIdx : 0;
            p.skillIdx = firstIdx;
            p.skillPct = ch.skills[firstIdx].skillPct;
            p.critPct = ch.skills[firstIdx].critPct;
            p.hits = ch.skills[firstIdx].hits;
          }
        }
        if (p.calcType !== prevCalcType) {
          var tcCh = (getData().calcTypes || []).find(function (x) { return x.id === p.calcType; });
          if (tcCh) {
            SLOTS.forEach(function (sk) {
              if (p.slots[sk] && p.slots[sk].itemId) {
                var it = (_items || []).find(function (x) { return x.id === p.slots[sk].itemId; });
                if (it) applyItemToSlot(p.slots[sk], it, tcCh);
              }
            });
          }
        }
        saveCalcState(ctx.calc);
        render(ws);''',
            "calcDamage.charChangeRecalcSlots",
        )

        src = replace_exact(
            src,
            '''        if (ctx.calc && Number(ctx.calc.dopedDex) > 0) {
          p.stats.dex = Math.round(Number(ctx.calc.dopedDex));
        }''',
            '''        var hitSummary = (global.TWCalc && typeof global.TWCalc.calculateSummary === "function")
          ? global.TWCalc.calculateSummary(ctx.calc)
          : null;
        var importedDex = hitSummary && Number(hitSummary.finalDex) > 0
          ? hitSummary.finalDex
          : (ctx.calc ? Number(ctx.calc.dopedDex) || 0 : 0);
        if (importedDex > 0) {
          p.stats.dex = Math.round(importedDex);
        }''',
            "calcDamage.importHitFinalDex",
        )

        dp.write_text(src, encoding="utf-8")
        print("OK: js/calc-damage.js patched")
    else:
        print("OK: js/calc-damage.js already patched")

    # --- 2) js/my-build.js ---
    bp = ROOT / "js" / "my-build.js"
    bsrc = bp.read_text(encoding="utf-8")
    if "dmgMitigation: 40" not in bsrc:
        bsrc = replace_exact(
            bsrc,
            '    dmgRes: 62,\n    statRed: 60',
            '    dmgRes: 62,\n    dmgMitigation: 40,\n    statRed: 60',
            "myBuild.BUFF_CAPS.dmgMitigation",
        )

        bsrc = replace_exact(
            bsrc,
            '''    var baseOneHit = netCoeff * (skillPct / 100) * elementMult * comboMult;
    var multProduct =
      (1 + atkPct / 100) *
      (1 + seriesPct / 100) *
      (1 + addPct / 100) *
      (1 + sienaPct / 100) *
      (1 + finalPct / 100) *
      (1 + takenPct / 100) *
      (1 - activeBossEval.dmgRedPct / 100);
    var rawCritHit = Math.floor(baseOneHit * multProduct * (totalCritPct / 100)) + flatDmgPerHit;
    var etaCap = getEtaCap(etaLevel);
    var cappedHit = Math.min(etaCap, rawCritHit);
    var isCapped = rawCritHit >= etaCap;
    var weaponPart = Math.floor(weaponAdd * (1 + addPct / 100));
    var totalSkillDmg = (cappedHit * hits) + weaponPart;
    var rawTotalSkillDmg = (rawCritHit * hits) + weaponPart;''',
            '''    var baseOneHit = netCoeff * (skillPct / 100) * elementMult * comboMult;
    // Post-cap addPct rule unified with #7 One-Kill and #10 calc-damage.js
    var multProduct =
      (1 + atkPct / 100) *
      (1 + seriesPct / 100) *
      (1 + sienaPct / 100) *
      (1 + finalPct / 100) *
      (1 + takenPct / 100) *
      (1 - activeBossEval.dmgRedPct / 100);
    var rawCritHit = Math.floor(baseOneHit * multProduct * (totalCritPct / 100)) + flatDmgPerHit;
    var etaCap = getEtaCap(etaLevel);
    var cappedHit = Math.min(etaCap, rawCritHit);
    var isCapped = rawCritHit >= etaCap;
    var baseSkillTotal = (cappedHit * hits) + weaponAdd;
    var rawBaseSkillTotal = (rawCritHit * hits) + weaponAdd;
    var addDmgPart = Math.floor(baseSkillTotal * (addPct / 100));
    var weaponPart = weaponAdd;
    var totalSkillDmg = baseSkillTotal + addDmgPart;
    var rawTotalSkillDmg = rawBaseSkillTotal + Math.floor(rawBaseSkillTotal * (addPct / 100));''',
            "myBuild.postCapAddPct",
        )

        bsrc = replace_exact(
            bsrc,
            '''    var curSkills = Array.isArray(ev.charCfg.skills) ? ev.charCfg.skills : [];
    var skillOpts = curSkills.length > 0
      ? curSkills.map(function (skItem, idx) {
          return '<option value="' + idx + '"' + (Number(p.skillIdx) === idx ? " selected" : "") + ">" + esc(skItem.name) + " (" + skItem.skillPct + "% / " + skItem.hits + "타)</option>";
        }).join("")
      : '<option value="0">기본 스킬</option>';''',
            '''    var curSkills = Array.isArray(ev.charCfg.skills) ? ev.charCfg.skills : [];
    var indexedSkills = curSkills.map(function (skItem, idx) { return { sk: skItem, idx: idx }; });
    var typeSkills = indexedSkills.filter(function (x) { return !x.sk.calcType || x.sk.calcType === p.calcType; });
    var shownSkills = typeSkills.length > 0 ? typeSkills : indexedSkills;
    var skillOpts = shownSkills.length > 0
      ? shownSkills.map(function (entry) {
          var skItem = entry.sk;
          var roleTag = skItem.role ? ("[" + skItem.role + "] ") : "";
          return '<option value="' + entry.idx + '"' + (Number(p.skillIdx) === entry.idx ? " selected" : "") + ">" + esc(roleTag + skItem.name) + " (" + skItem.skillPct + "% / " + skItem.hits + "타)</option>";
        }).join("")
      : '<option value="0">기본 스킬</option>';''',
            "myBuild.skillOptsFilter",
        )

        bp.write_text(bsrc, encoding="utf-8")
        print("OK: js/my-build.js patched")
    else:
        print("OK: js/my-build.js already patched")


def patch_calc_phase_a_js() -> None:
    p = ROOT / "js" / "calc-phase-a.js"
    src = p.read_text(encoding="utf-8")
    if "ATTACK_TYPE_TO_GROUP" in src:
        print("OK: js/calc-phase-a.js already patched")
        return

    src = replace_exact(
        src,
        '''      quest: false,
      questTp: false
    }''',
        '''      quest: false,
      questTp: false,
      emotion_chamber: false
    }''',
        "phaseA.DEFAULT_ETA",
    )

    src = replace_exact(
        src,
        '''  function getWeaponItems() {
    return (Array.isArray(_items) ? _items : []).filter(function (it) {
      return it && it.slot === "무기";
    });
  }

  function applyWeaponItemStats(wpnState, item, group) {
    if (!item || !group) return;
    var src = wpnState.useMaxStats ? (item.maxStats || item.baseStats || {}) : (item.baseStats || item.maxStats || {});
    wpnState.stat1 = Math.max(0, Math.round(Number(src[group.stat1Key]) || 0));
    wpnState.stat2 = Math.max(0, Math.round(Number(src[group.stat2Key]) || 0));
  }''',
        '''  var ATTACK_TYPE_TO_GROUP = {
    "찌르기": "stab",
    "물복": "phys_hybrid",
    "베기": "hack",
    "마공": "matk",
    "마검": "magic_hack",
    "마방": "mr"
  };

  function getWeaponItems() {
    return (Array.isArray(_items) ? _items : []).filter(function (it) {
      return it && it.slot === "무기" && !it.isSubWeapon && it.optionSlot !== "손목";
    });
  }

  function applyWeaponItemStats(wpnState, item, group) {
    if (!item || !group) return;
    var base = item.baseStats || {};
    var max = item.maxStats || base;
    var isHybrid = group.id === "phys_hybrid" || group.id === "magic_hack";
    var src1 = wpnState.useMaxStats ? max : base;
    var src2 = (wpnState.useMaxStats && isHybrid) ? max : base;
    wpnState.stat1 = Math.max(0, Math.round(Number(src1[group.stat1Key]) || 0));
    wpnState.stat2 = Math.max(0, Math.round(Number(src2[group.stat2Key]) || 0));
  }''',
        "phaseA.weaponHelpers",
    )

    src = replace_exact(
        src,
        '''        if (pickedId) {
          var item = getWeaponItems().find(function (it) { return it.id === pickedId; });
          var grp = ((getData().weapon || {}).groups || []).find(function (g) { return g.id === wpn.groupKey; });
          if (item && grp) {
            applyWeaponItemStats(wpn, item, grp);
            _callbacks.onToast(item.name + " 스탯을 불러왔습니다.");
          }
        }''',
        '''        if (pickedId) {
          var item = getWeaponItems().find(function (it) { return it.id === pickedId; });
          if (item && item.attackType && ATTACK_TYPE_TO_GROUP[item.attackType]) {
            wpn.groupKey = ATTACK_TYPE_TO_GROUP[item.attackType];
          }
          var grp = ((getData().weapon || {}).groups || []).find(function (g) { return g.id === wpn.groupKey; });
          if (item && grp) {
            applyWeaponItemStats(wpn, item, grp);
            _callbacks.onToast(item.name + " (" + grp.label + ") 스탯을 불러왔습니다.");
          }
        }''',
        "phaseA.weaponAutoGroup",
    )

    p.write_text(src, encoding="utf-8")
    print("OK: js/calc-phase-a.js patched")


def patch_calc_phase_b_js() -> None:
    p = ROOT / "js" / "calc-phase-b.js"
    src = p.read_text(encoding="utf-8")
    if "unpricedSeen" in src:
        print("OK: js/calc-phase-b.js already patched")
        return

    # #8 unique unpricedCount
    src = replace_exact(
        src,
        '''    var steps = [];
    var totalCostMan = 0;
    var unpricedCount = 0;''',
        '''    var steps = [];
    var totalCostMan = 0;
    var unpricedCount = 0;
    var unpricedSeen = {};''',
        "phaseB.eq.unpricedInit",
    )
    src = replace_exact(
        src,
        '        if (!hasPrice) unpricedCount++;',
        '        if (!hasPrice && !unpricedSeen[name]) { unpricedSeen[name] = true; unpricedCount++; }',
        "phaseB.eq.unpricedDedup",
    )

    # #9 absolute stat basis for DB import (baseStats -> maxStats)
    src = replace_exact(
        src,
        '''      statChipsHtml = '<div class="enc-stat-chips">' + statKeys.map(function (sk) {
        var limVal = Math.max(0, (Number(pickedItem.maxStats[sk]) || 0) - (Number(pickedItem.baseStats[sk]) || 0));
        var active = st.statKey === sk;
        return (
          '<button type="button" class="buff-base-chip' + (active ? " is-active" : "") + '"' +
            ' data-pb-action="enc-stat-key" data-stat-key="' + esc(sk) + '" data-limit="' + limVal + '">' +
            esc(sk) + " (+" + limVal + ")" +
          "</button>"
        );
      }).join("") + "</div>";''',
        '''      statChipsHtml = '<div class="enc-stat-chips">' + statKeys.map(function (sk) {
        var baseVal = Math.max(0, Math.round(Number(pickedItem.baseStats[sk]) || 0));
        var maxVal = Math.max(baseVal, Math.round(Number(pickedItem.maxStats[sk]) || baseVal));
        var active = st.statKey === sk;
        return (
          '<button type="button" class="buff-base-chip' + (active ? " is-active" : "") + '"' +
            ' data-pb-action="enc-stat-key" data-stat-key="' + esc(sk) + '" data-base="' + baseVal + '" data-limit="' + maxVal + '">' +
            esc(sk) + " (" + baseVal + "→" + maxVal + ")" +
          "</button>"
        );
      }).join("") + "</div>";''',
        "phaseB.enc.chipsAbs",
    )

    # #7 onekill disabled manualDamage sync
    src = replace_exact(
        src,
        '''    if (mode === "onekill") {
      var ok = calculateOnekill();
      var hpHint = $("okGroundHpHint");''',
        '''    if (mode === "onekill") {
      var ok = calculateOnekill();
      if (ok.mode === "level") {
        var manualInp = document.querySelector('[data-pb-input="ok-manualDamage"]');
        if (manualInp) manualInp.value = ok.perHit;
      }
      var hpHint = $("okGroundHpHint");''',
        "phaseB.ok.syncManualInput",
    )

    # #8 dynamic tiers.length upper bound
    src = replace_exact(
        src,
        '''        } else if (target.dataset.pbSelect === "eq-from") {
          eq.fromIdx = Math.min(3, Math.max(0, Number(target.value) || 0));
          if (eq.toIdx <= eq.fromIdx) eq.toIdx = Math.min(4, eq.fromIdx + 1);
          saveCalcState(calc);
          render("equipment", ws);
        } else if (target.dataset.pbSelect === "eq-to") {
          eq.toIdx = Math.min(4, Math.max(eq.fromIdx + 1, Number(target.value) || 4));
          saveCalcState(calc);
          render("equipment", ws);
        }''',
        '''        } else if (target.dataset.pbSelect === "eq-from") {
          var maxTierIdx = Math.max(1, ((getData().equipment || {}).tiers || []).length - 1);
          eq.fromIdx = Math.min(maxTierIdx - 1, Math.max(0, Number(target.value) || 0));
          if (eq.toIdx <= eq.fromIdx) eq.toIdx = Math.min(maxTierIdx, eq.fromIdx + 1);
          saveCalcState(calc);
          render("equipment", ws);
        } else if (target.dataset.pbSelect === "eq-to") {
          var maxTierIdx2 = Math.max(1, ((getData().equipment || {}).tiers || []).length - 1);
          eq.toIdx = Math.min(maxTierIdx2, Math.max(eq.fromIdx + 1, Number(target.value) || maxTierIdx2));
          saveCalcState(calc);
          render("equipment", ws);
        }''',
        "phaseB.eq.dynamicTiers",
    )

    # #9 enc-item & enc-stat-key absolute stats
    src = replace_exact(
        src,
        '''              var firstKey = Object.keys(it.maxStats)[0];
              if (firstKey) {
                en.statKey = firstKey;
                en.limit = Math.max(0, (Number(it.maxStats[firstKey]) || 0) - (Number(it.baseStats[firstKey]) || 0));
                _callbacks.onToast(it.name + " 한계치를 불러왔습니다.");
              }''',
        '''              var firstKey = Object.keys(it.maxStats)[0];
              if (firstKey) {
                var bStat = Math.max(0, Math.round(Number(it.baseStats[firstKey]) || 0));
                var mStat = Math.max(bStat, Math.round(Number(it.maxStats[firstKey]) || bStat));
                en.statKey = firstKey;
                en.current = bStat;
                en.limit = mStat;
                _callbacks.onToast(it.name + " (" + firstKey + " " + bStat + "→" + mStat + ") 불러옴");
              }''',
        "phaseB.enc.itemAbs",
    )

    src = replace_exact(
        src,
        '''        } else if (action === "enc-stat-key") {
          en.statKey = btn.dataset.statKey || "";
          en.limit = Math.max(0, Number(btn.dataset.limit) || 0);
          saveCalcState(calc);
          render("encrypt", ws);
        }''',
        '''        } else if (action === "enc-stat-key") {
          en.statKey = btn.dataset.statKey || "";
          en.current = Math.max(0, Number(btn.dataset.base) || 0);
          en.limit = Math.max(en.current, Number(btn.dataset.limit) || 0);
          saveCalcState(calc);
          render("encrypt", ws);
        }''',
        "phaseB.enc.statKeyAbs",
    )

    p.write_text(src, encoding="utf-8")
    print("OK: js/calc-phase-b.js patched")


def patch_calc_buff_js() -> None:
    p = ROOT / "js" / "calc-buff.js"
    src = p.read_text(encoding="utf-8")
    if 'ms.basePresetId = "";' in src and "buffBaseInput" in src:
        # Check if already patched inside buffBaseInput
        m = re.search(r"buffBaseInput[\s\S]{0,300}ms\.basePresetId\s*=\s*\"\"", src)
        if m:
            print("OK: js/calc-buff.js already patched")
            return

    src = replace_exact(
        src,
        '''      if (target.dataset.buffBaseInput) {
        var calc = getCalcState();
        var ms = getModeState(mode, calc);
        var val = target.value === "" ? 0 : Number(target.value);
        if (!Number.isFinite(val)) return;
        ms.customBaseExp = Math.max(0, Math.round(val));
        saveCalcState(calc);
        updateLiveResults(mode);
        return;
      }''',
        '''      if (target.dataset.buffBaseInput) {
        var calc = getCalcState();
        var ms = getModeState(mode, calc);
        var val = target.value === "" ? 0 : Number(target.value);
        if (!Number.isFinite(val)) return;
        ms.basePresetId = "";
        ms.customBaseExp = Math.max(0, Math.round(val));
        saveCalcState(calc);
        root.querySelectorAll('[data-buff-action="select-base"]').forEach(function (b) {
          b.classList.remove("is-active");
          b.setAttribute("aria-pressed", "false");
        });
        updateLiveResults(mode);
        return;
      }''',
        "calcBuff.clearPresetOnInput",
    )
    p.write_text(src, encoding="utf-8")
    print("OK: js/calc-buff.js patched")


def patch_calc_inner_js() -> None:
    p = ROOT / "js" / "calc-inner.js"
    src = p.read_text(encoding="utf-8")
    if "getCoreStepsForTier" in src:
        print("OK: js/calc-inner.js already patched")
        return

    src = replace_exact(
        src,
        '''  function calcCore(coreState, discount20) {
    var sim = getSimData().core || { tiers: {}, steps: [] };
    var steps = Array.isArray(sim.steps) ? sim.steps : [];''',
        '''  function getCoreStepsForTier(simCore, tierKey) {
    if (simCore && simCore.stepsByTier && Array.isArray(simCore.stepsByTier[tierKey])) {
      return simCore.stepsByTier[tierKey];
    }
    return (simCore && Array.isArray(simCore.steps)) ? simCore.steps : [];
  }

  function calcCore(coreState, discount20) {
    var sim = getSimData().core || { tiers: {}, steps: [] };
    var steps = getCoreStepsForTier(sim, coreState.tier);''',
        "calcInner.calcCore.stepsByTier",
    )

    src = replace_exact(
        src,
        '''  function calcEta(etaState) {
    var etaPage = getInfoPages().eta_info || { tables: [] };
    var t1 = (etaPage.tables && etaPage.tables[1]) || { rows: [] };
    var rows = Array.isArray(t1.rows) ? t1.rows : [];
    var fromLv = Math.max(1, Math.min(100, Math.round(Number(etaState.fromLv) || 1)));
    var toLv = Math.max(1, Math.min(100, Math.round(Number(etaState.toLv) || 1)));
    var mats = {};
    var expEok = 0;
    var seedEok = 0;

    if (toLv > fromLv) {
      for (var lv = fromLv; lv < toLv; lv++) {
        var row = rows[lv - 1];
        if (!row || !Array.isArray(row.cells)) continue;
        var c = row.cells;
        expEok += parseCleanNum(String(c[1] || "").replace(/억/g, ""));
        seedEok += parseCleanNum(String(c[2] || "").replace(/억/g, ""));
        var specialText = String(c[3] || "");
        if (specialText) {
          var re = /([가-힣\\s]+?)\\s*([0-9,]+)\\s*개/g;
          var m;
          while ((m = re.exec(specialText)) !== null) {
            var nm = m[1].replace(/\\+/g, "").trim();
            var key = MAT_NAME_TO_KEY[nm];
            if (key) addMat(mats, key, parseCleanNum(m[2]));
          }
        }
        addMat(mats, "exp_essence", parseCleanNum(c[4]));
      }
    }''',
        '''  function calcEta(etaState) {
    var etaPage = getInfoPages().eta_info || { tables: [] };
    var t1 = (etaPage.tables && etaPage.tables[1]) || { rows: [] };
    var rows = Array.isArray(t1.rows) ? t1.rows : [];
    var fromLv = Math.max(1, Math.min(100, Math.round(Number(etaState.fromLv) || 1)));
    var toLv = Math.max(1, Math.min(100, Math.round(Number(etaState.toLv) || 1)));
    var mats = {};
    var expEok = 0;
    var seedEok = 0;

    // Single source of truth for 7 Eta materials from TWCalcPhaseA (calc-phase-a.json)
    var usedPhaseA = false;
    if (toLv > fromLv && global.TWCalcPhaseA && typeof global.TWCalcPhaseA.calculateEta === "function") {
      var paRes = global.TWCalcPhaseA.calculateEta({ eta: { fromLv: fromLv, toLv: toLv, sources: {} } });
      if (paRes && paRes.totals) {
        Object.keys(paRes.totals).forEach(function (k) { addMat(mats, k, paRes.totals[k]); });
        usedPhaseA = true;
      }
    }

    if (toLv > fromLv) {
      for (var lv = fromLv; lv < toLv; lv++) {
        var row = rows[lv - 1];
        if (!row || !Array.isArray(row.cells)) continue;
        var c = row.cells;
        expEok += parseCleanNum(String(c[1] || "").replace(/억/g, ""));
        seedEok += parseCleanNum(String(c[2] || "").replace(/억/g, ""));
        if (!usedPhaseA) {
          var specialText = String(c[3] || "");
          if (specialText) {
            var re = /([가-힣\\s]+?)\\s*([0-9,]+)\\s*개/g;
            var m;
            while ((m = re.exec(specialText)) !== null) {
              var nm = m[1].replace(/\\+/g, "").trim();
              var key = MAT_NAME_TO_KEY[nm];
              if (key) addMat(mats, key, parseCleanNum(m[2]));
            }
          }
          addMat(mats, "exp_essence", parseCleanNum(c[4]));
        }
      }
    }''',
        "calcInner.calcEta.singleSource",
    )

    src = replace_exact(
        src,
        '    var coreSteps = (sim.core && sim.core.steps) || [];',
        '    var coreSteps = getCoreStepsForTier(sim.core, st.core.tier);',
        "calcInner.render.coreSteps",
    )

    # Partial update on price input to preserve focus
    src = replace_exact(
        src,
        '''      } else if (el.dataset.inPrice) {
        if (!st.pricesMan) st.pricesMan = {};
        var pv = Number(el.value);
        st.pricesMan[el.dataset.inPrice] = Number.isFinite(pv) && pv > 0 ? pv : 0;
        changed = true;
      }

      if (changed) {
        saveInnerState(st);
        render(host);
      }
    });
  }''',
        '''      } else if (el.dataset.inPrice) {
        if (!st.pricesMan) st.pricesMan = {};
        var pv = Number(el.value);
        st.pricesMan[el.dataset.inPrice] = Number.isFinite(pv) && pv > 0 ? pv : 0;
        saveInnerState(st);
        updatePriceOutputs(host, st);
        return;
      }

      if (changed) {
        saveInnerState(st);
        render(host);
      }
    });

    host.addEventListener("input", function (e) {
      var el = e.target;
      if (!el || !el.dataset.inPrice) return;
      var st = getInnerState();
      if (!st.pricesMan) st.pricesMan = {};
      var pv = el.value === "" ? 0 : Number(el.value);
      if (!Number.isFinite(pv)) return;
      st.pricesMan[el.dataset.inPrice] = pv > 0 ? pv : 0;
      saveInnerState(st);
      updatePriceOutputs(host, st);
    });
  }

  function updatePriceOutputs(host, st) {
    var res = calculateAll(st);
    var kpiCards = host.querySelectorAll(".in-kpi-card strong");
    if (kpiCards[3]) kpiCards[3].textContent = fmtEokFromMan(res.totals.grandTotalSeedMan);
    var elsoSpan = host.querySelector(".in-elso-rate > span b");
    if (elsoSpan) elsoSpan.textContent = fmtEokFromMan(res.totals.elsoSeedMan);
    var rows = host.querySelectorAll(".in-basket-table tbody tr");
    res.basketRows.forEach(function (r, idx) {
      if (rows[idx]) {
        var td = rows[idx].querySelector("td:last-child strong");
        if (td) td.textContent = r.subMan > 0 ? fmtEokFromMan(r.subMan) : "-";
      }
    });
    var tfoot = host.querySelector(".in-basket-table tfoot tr");
    if (tfoot) {
      tfoot.innerHTML =
        '<td colspan="3"><strong>총 환산 예산 (직접 시드 ' + fmtEokFromMan(res.totals.directSeedMan) +
        " + 재료 " + fmtEokFromMan(res.totals.materialSeedMan) +
        " + 엘소 환산 " + fmtEokFromMan(res.totals.elsoSeedMan) +
        ')</strong></td><td class="in-num"><strong>' + fmtEokFromMan(res.totals.grandTotalSeedMan) + "</strong></td>";
    }
  }''',
        "calcInner.pricePartialUpdate",
    )

    p.write_text(src, encoding="utf-8")
    print("OK: js/calc-inner.js patched")


def patch_sim_hub_js() -> None:
    p = ROOT / "js" / "sim-hub.js"
    src = p.read_text(encoding="utf-8")
    if "getCoreSteps(" in src:
        print("OK: js/sim-hub.js already patched")
        return

    src = replace_exact(
        src,
        '''  function calcExpectedCore(fromIdx, toIdx, tierKey, currency, discount) {
    var core = getData().core || {};
    var tier = (core.tiers && core.tiers[tierKey]) || { seedMult: 1, elsoMult: 1 };
    var disc = discount ? (1 - (Number(core.discountPct) || 20) / 100) : 1;
    var steps = core.steps || [];''',
        '''  function getCoreSteps(tierKey) {
    var core = getData().core || {};
    if (core.stepsByTier && Array.isArray(core.stepsByTier[tierKey])) {
      return core.stepsByTier[tierKey];
    }
    return core.steps || [];
  }

  function rollSienaAuraLine(options) {
    var opt = rollWeightedValue(options);
    if (!opt) return { id: "", name: "", val: 0, unit: "", grade: "" };
    if (Array.isArray(opt.tiers) && opt.tiers.length > 0) {
      var tierPool = opt.tiers.map(function (t) { return { tier: t, weight: Number(t.probPct) || 0 }; });
      var chosen = rollWeightedValue(tierPool).tier;
      var val;
      if (chosen.min === chosen.max) {
        val = chosen.min;
      } else {
        val = chosen.min + Math.floor(Math.random() * (chosen.max - chosen.min + 1));
      }
      return { id: opt.id, name: opt.name, val: val, unit: opt.unit || "", grade: chosen.grade || "" };
    }
    var fallbackVal = opt.min + Math.floor(Math.random() * (opt.max - opt.min + 1));
    return { id: opt.id, name: opt.name, val: fallbackVal, unit: opt.unit || "", grade: "" };
  }

  function calcExpectedCore(fromIdx, toIdx, tierKey, currency, discount) {
    var core = getData().core || {};
    var tier = (core.tiers && core.tiers[tierKey]) || { seedMult: 1, elsoMult: 1 };
    var disc = discount ? (1 - (Number(core.discountPct) || 20) / 100) : 1;
    var steps = getCoreSteps(tierKey);''',
        "simHub.coreAndAuraHelpers",
    )

    src = replace_exact(
        src,
        '''  function renderCore(ws) {
    var cfg = getData().core || { steps: [], tiers: {} };
    var steps = cfg.steps || [];
    var s = _state.core;''',
        '''  function renderCore(ws) {
    var cfg = getData().core || { steps: [], tiers: {} };
    var s = _state.core;
    var steps = getCoreSteps(s.tier);''',
        "simHub.renderCore",
    )

    src = replace_exact(
        src,
        'curHtml = s.current.length\n      ? s.current.map(function (c) { return \'<div class="sim-aura-line"><strong>\' + esc(c.name) + \'</strong><span>+\' + c.val + esc(c.unit) + "</span></div>"; }).join("")',
        'curHtml = s.current.length\n      ? s.current.map(function (c) { return \'<div class="sim-aura-line"><strong>\' + (c.grade ? "[" + esc(c.grade) + "] " : "") + esc(c.name) + \'</strong><span>+\' + c.val + esc(c.unit) + "</span></div>"; }).join("")',
        "simHub.renderSienaAura.grade",
    )

    src = replace_exact(
        src,
        '''            '<label class="pa-field sim-inline-field"><span>시작</span><select class="select-input" data-sim-select="amp-from">' + [1, 2, 3, 4, 5, 6, 7, 8, 9].map(function (v) { return '<option value="' + v + '"' + (s.fromLv === v ? " selected" : "") + ">" + v + "단계</option>"; }).join("") + "</select></label>" +
            '<label class="pa-field sim-inline-field"><span>목표</span><select class="select-input" data-sim-select="amp-to">' + [2, 3, 4, 5, 6, 7, 8, 9, 10].map(function (v) { return '<option value="' + v + '"' + (s.toLv === v ? " selected" : "") + ">" + v + "단계</option>"; }).join("") + "</select></label>" +''',
        '''            '<label class="pa-field sim-inline-field"><span>시작</span><select class="select-input" data-sim-select="amp-from">' + [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(function (v) { return '<option value="' + v + '"' + (s.fromLv === v ? " selected" : "") + ">" + v + "단계</option>"; }).join("") + "</select></label>" +
            '<label class="pa-field sim-inline-field"><span>목표</span><select class="select-input" data-sim-select="amp-to">' + [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(function (v) { return '<option value="' + v + '"' + (s.toLv === v ? " selected" : "") + ">" + v + "단계</option>"; }).join("") + "</select></label>" +''',
        "simHub.renderSienaAmp.fromZero",
    )

    src = replace_exact(
        src,
        '''        var cs = _state.core;
        var ccfg = getData().core || { steps: [], tiers: {} };
        var tier = (ccfg.tiers && ccfg.tiers[cs.tier]) || { seedMult: 1, elsoMult: 1 };
        var disc = cs.discount ? 0.8 : 1;
        var maxC = act === "core-auto" ? MAX_AUTO_ROLLS : 1;
        for (var ci = 0; ci < maxC && cs.curIdx < cs.toIdx; ci++) {
          var cStep = ccfg.steps[cs.curIdx];
          if (!cStep || !cStep.probPct) break;
          cs.tries++;
          cs.costSeedMan += Math.round(cStep.seedMan * tier.seedMult * disc);
          cs.costElso += Math.round(cStep.elso * tier.elsoMult * disc);
          if (Math.random() * 100 < cStep.probPct) {
            cs.curIdx++;
            pushLog(cs.logs, "#" + cs.tries + " 성공! " + ccfg.steps[cs.curIdx].label);
          } else if (maxC === 1) pushLog(cs.logs, "#" + cs.tries + " 실패 (" + cStep.label + " 유지)");
        }''',
        '''        var cs = _state.core;
        var ccfg = getData().core || { steps: [], tiers: {} };
        var cSteps = getCoreSteps(cs.tier);
        var tier = (ccfg.tiers && ccfg.tiers[cs.tier]) || { seedMult: 1, elsoMult: 1 };
        var disc = cs.discount ? 0.8 : 1;
        var maxC = act === "core-auto" ? MAX_AUTO_ROLLS : 1;
        for (var ci = 0; ci < maxC && cs.curIdx < cs.toIdx; ci++) {
          var cStep = cSteps[cs.curIdx];
          if (!cStep || !cStep.probPct) break;
          cs.tries++;
          cs.costSeedMan += Math.round(cStep.seedMan * tier.seedMult * disc);
          cs.costElso += Math.round(cStep.elso * tier.elsoMult * disc);
          if (Math.random() * 100 < cStep.probPct) {
            cs.curIdx++;
            pushLog(cs.logs, "#" + cs.tries + " 성공! " + cSteps[cs.curIdx].label);
          } else if (maxC === 1) pushLog(cs.logs, "#" + cs.tries + " 실패 (" + cStep.label + " 유지)");
        }''',
        "simHub.coreRoll.stepsByTier",
    )

    src = replace_exact(
        src,
        '''          var o1 = rollWeightedValue(aOpts);
          var o2 = rollWeightedValue(aOpts);
          var v1 = o1.min + Math.floor(Math.random() * (o1.max - o1.min + 1));
          var v2 = o2.min + Math.floor(Math.random() * (o2.max - o2.min + 1));
          au.current = [{ id: o1.id, name: o1.name, val: v1, unit: o1.unit }, { id: o2.id, name: o2.name, val: v2, unit: o2.unit }];
          var match1 = !au.target1 || (o1.id === au.target1 || o2.id === au.target1);
          var match2 = !au.target2 || (o1.id === au.target2 || o2.id === au.target2);
          if (act === "aura-auto" && (au.target1 || au.target2) && match1 && match2) {
            pushLog(au.logs, "#" + au.rolls + " 목표 달성: " + o1.name + " / " + o2.name);
            break;
          }''',
        '''          var l1 = rollSienaAuraLine(aOpts);
          var l2 = rollSienaAuraLine(aOpts);
          au.current = [l1, l2];
          var match1 = !au.target1 || (l1.id === au.target1 || l2.id === au.target1);
          var match2 = !au.target2 || (l1.id === au.target2 || l2.id === au.target2);
          if (act === "aura-auto" && (au.target1 || au.target2) && match1 && match2) {
            pushLog(au.logs, "#" + au.rolls + " 목표 달성: [" + l1.grade + "]" + l1.name + " / [" + l2.grade + "]" + l2.name);
            break;
          }''',
        "simHub.auraRoll.tiers",
    )

    p.write_text(src, encoding="utf-8")
    print("OK: js/sim-hub.js patched")


def patch_formulas_md() -> None:
    fp = ROOT / "CALC_FORMULAS.md"
    if not fp.exists():
        return
    txt = fp.read_text(encoding="utf-8")
    marker = "## Step 5 공식 확률표 · 19캐릭터 실스킬 · 후행 추가 피해 통일 (2026.12)"
    if marker in txt:
        return
    addition = (
        "\n\n---\n\n"
        f"{marker}\n\n"
        "- **에타 맥뎀 캡 후행 추가 피해량 (`#7` · `#10` · `내 스펙` 통일):**\n"
        "  - `cappedHit = min(etaCap, rawCritHit)` 이후 `totalSkillDmg = (cappedHit * hits + weaponAdd) + floor((cappedHit * hits + weaponAdd) * addPct / 100)`\n"
        "- **전투 버프 6대 상한 (`v9.11`):** 공격 피해량 290% · 계열 73% · 최종 대미지 45% · 피해 저항 62% · 피해 완화 40% · 적 능력치 감소 60%\n"
        "- **`정의의 심판` 교정:** `finalPct` → `critPct` (레벨당 +0.75%, Lv.40 최대 +30%)\n"
        "- **공식 확률표 교정 (`sim-data.json`):** `+12~+15` (0.010/0.009/0.008%), 시에나 증폭 (100/80/60/40/20/10/3/2/1/0.5%), 시에나 추가옵션 3등급, 에이라 망치(값 3 제거), 코어 v9.16 2원화(`stepsByTier`)\n"
    )
    fp.write_text(txt + addition, encoding="utf-8")
    print("OK: CALC_FORMULAS.md updated")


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
  "data/calc-buffs.data.js",
  "data/sim-data.data.js",
  "data/info-pages.data.js",
  "data/calc-inner.data.js",
  "js/char-rules.js",
  "js/state.js",
  "js/calc.js",
  "js/calc-phase-a.js",
  "js/calc-phase-b.js",
  "js/calc-damage.js",
  "js/calc-inner.js",
  "js/sim-hub.js",
  "js/my-build.js"
]) {
  vm.runInNewContext(fs.readFileSync(path.join(root, rel), "utf8"), sandbox, { filename: rel });
}

const fb = sandbox.TW_FALLBACK_DATA;
sandbox.TWState.load([]);
sandbox.TWCalcPhaseA.init({ data: fb.calcPhaseA, items: fb.items });
sandbox.TWCalcPhaseB.init({ data: fb.calcPhaseB, items: fb.items });
sandbox.TWCalcDamage.init({ data: fb.calcDamage, items: fb.items });
sandbox.TWCalcInner.init({ innerData: fb.calcInner, simData: fb.simData, infoPages: fb.infoPages });
sandbox.TWSim.init({ data: fb.simData });
sandbox.TWBuild.init({ items: fb.items, abilities: fb.abilities, options: fb.options, damageData: fb.calcDamage, hitData: fb.calcHit });

// 1) 공식 확률 교정 검증
const enh12 = sandbox.TWSim.calcExpectedEnhancement(12, 13, 1500, false);
const amp9 = sandbox.TWSim.calcExpectedSienaAmp(9, 10, "seed");
const coreMerc = sandbox.TWSim.calcExpectedCore(0, 15, "mercurial_abyss", "seed", false);
const coreEcl = sandbox.TWSim.calcExpectedCore(0, 15, "eclipse_rubicona", "seed", false);
const hammerHas3 = fb.simData.eiraHammer.valueWeights.some((w) => w.value === 3);

// 2) 정의의 심판 critPct + 에타 캡 후행 저격 연마(+25%) 반영 검증
const c = sandbox.TWState.getCalcState();
const p = c.damage.presets["1"];
p.etaLevel = 1; // cap 3,160,000
p.hits = 10;
p.weaponAdd = 0;
p.stats = { primary: 5000, secondary: 1000, dex: 1000 }; // force cap hit
p.passives.sniper = 0;
p.passives.judgement = 40;
const dNoSniper = sandbox.TWCalcDamage.calculateDamage(c);
p.passives.sniper = 5; // +25%
const dWithSniper = sandbox.TWCalcDamage.calculateDamage(c);

// 3) 19캐릭터 실스킬 검증 (가짜 스킬 "엘소드", "펄스 건" 제거 확인)
const chloe = fb.calcDamage.characters.find((x) => x.name === "클로에");
const ranzie = fb.calcDamage.characters.find((x) => x.name === "란지에");
const maximin = fb.calcDamage.characters.find((x) => x.name === "막시민");

console.log(JSON.stringify({
  V1_probs: {
    enhance12to13_expAttempts: Math.round(enh12.expAttempts),
    sienaAmp9to10_expAttempts: Math.round(amp9.expAttempts),
    coreTierSplit_ok: coreEcl.expAttempts > coreMerc.expAttempts,
    eiraHammerHas3: hammerHas3,
    ok: Math.round(enh12.expAttempts) === 10000 && Math.round(amp9.expAttempts) === 200 && coreEcl.expAttempts > coreMerc.expAttempts && !hammerHas3
  },
  V2_damagePostCapAndJudgement: {
    judgementCritBonusPct: dNoSniper.mults.critBonusPct,
    judgementFinalPct: dNoSniper.mults.finalPct,
    totalNoSniper: dNoSniper.damage.totalSkillDmg,
    totalWithSniper25: dWithSniper.damage.totalSkillDmg,
    sniperRatioPct: Number(((dWithSniper.damage.totalSkillDmg / dNoSniper.damage.totalSkillDmg - 1) * 100).toFixed(2)),
    ok: dNoSniper.mults.critBonusPct === 30 && dNoSniper.mults.finalPct === 0 && dWithSniper.damage.totalSkillDmg === Math.floor(31600000 * 1.25)
  },
  V3_realSkills: {
    calcTypesCount: fb.calcDamage.calcTypes.length,
    chloeSkills: chloe.skills.map((s) => s.name),
    ranzieIcePiercePct: ranzie.skills[0].skillPct,
    maximinMistralHits: maximin.skills.find((s) => s.name.includes("미스트랄")).hits,
    ok: fb.calcDamage.calcTypes.length === 6 && !chloe.skills.some((s) => s.name === "엘소드") && ranzie.skills[0].skillPct === 581
  }
}, null, 2));
'''
    res = subprocess.run([node_bin, "-e", verify_js, str(ROOT)], capture_output=True, text=True)
    if res.returncode != 0:
        print("VERIFY ERROR:", res.stderr, file=sys.stderr)
        sys.exit(1)
    print("\n=== Step 5 자동 검증 결과 (V1~V3) ===")
    print(res.stdout.strip())


def main() -> int:
    ap = argparse.ArgumentParser(description="Step 5 patch & verify")
    ap.add_argument("--fetch-official", action="store_true", help="Check official Game/9 & Game/17 accessibility")
    args = ap.parse_args()
    try:
        patch_sim_data_json(fetch_official=args.fetch_official)
        patch_calc_phase_a_json_and_state()
        patch_calc_damage_and_my_build()
        patch_calc_phase_a_js()
        patch_calc_phase_b_js()
        patch_calc_buff_js()
        patch_calc_inner_js()
        patch_sim_hub_js()
        patch_formulas_md()
        # Run sync_data_js.py before Node verification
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