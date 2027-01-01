#!/usr/bin/env python3
"""Step 3: Apply calc.js, my-build.js, state.js, and CALC_FORMULAS.md fixes + run Node verification."""

import json
import shutil
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
STATE_JS = ROOT / "js" / "state.js"
CALC_JS = ROOT / "js" / "calc.js"
BUILD_JS = ROOT / "js" / "my-build.js"
FORMULAS_MD = ROOT / "CALC_FORMULAS.md"


def replace_exact(src: str, old: str, new: str, label: str, count: int = 1) -> str:
    found = src.count(old)
    if found != count:
        raise RuntimeError(f"[{label}] 대상 문자열 매칭 실패 (기대 {count}건, 실제 {found}건)")
    return src.replace(old, new, count)


def patch_state_js() -> None:
    src = STATE_JS.read_text(encoding="utf-8")

    src = replace_exact(
        src,
        'var CALC_TYPES = ["찌르기", "베기", "물리 복합", "마법 공격", "마법 방어"];',
        'var CALC_TYPES = ["찌르기", "베기", "물리 복합", "마법 베기", "마법 공격", "마법 방어"];',
        "state.CALC_TYPES",
    )
    src = replace_exact(
        src,
        'var ALLOWED_BUILD_CALC_TYPES = ["STAB", "HACK", "PHYSICAL_HYBRID", "MATK", "MR"];',
        'var ALLOWED_BUILD_CALC_TYPES = ["STAB", "HACK", "PHYSICAL_HYBRID", "MBLADE", "MATK", "MR"];',
        "state.ALLOWED_BUILD_CALC_TYPES",
    )
    src = replace_exact(
        src,
        '''  var CHAR_DEFAULT_CALC_TYPE = {
    "나야트레이": "STAB",
    "루시안": "PHYSICAL_HYBRID",
    "보리스": "HACK",
    "막시민": "HACK",
    "시벨린": "STAB",
    "조슈아": "MATK",
    "란지에": "MATK",
    "이자크": "HACK",
    "밀라": "HACK",
    "티치엘": "MR",
    "이스핀": "STAB",
    "아나이스": "MATK",
    "이솔렛": "PHYSICAL_HYBRID",
    "클로에": "MATK",
    "벤야": "MR",
    "로아미니": "MATK",
    "녹턴": "MATK",
    "리체": "STAB",
    "예프넨": "HACK"
  };''',
        '''  var CHAR_DEFAULT_CALC_TYPE = {
    "나야트레이": "STAB",
    "루시안": "PHYSICAL_HYBRID",
    "보리스": "MBLADE",
    "막시민": "MBLADE",
    "시벨린": "STAB",
    "조슈아": "MATK",
    "란지에": "MATK",
    "이자크": "HACK",
    "밀라": "HACK",
    "티치엘": "MR",
    "이스핀": "STAB",
    "아나이스": "MATK",
    "이솔렛": "HACK",
    "클로에": "MATK",
    "벤야": "MR",
    "로아미니": "MATK",
    "녹턴": "STAB",
    "리체": "HACK",
    "예프넨": "HACK"
  };''',
        "state.CHAR_DEFAULT_CALC_TYPE",
    )
    src = replace_exact(
        src,
        'var allowedTypes = ["STAB", "HACK", "PHYSICAL_HYBRID", "MATK", "MR"];',
        'var allowedTypes = ["STAB", "HACK", "PHYSICAL_HYBRID", "MBLADE", "MATK", "MR"];',
        "state.allowedTypes_x2",
        count=2,
    )
    src = replace_exact(
        src,
        '''    return {
      activeSubTab: "hit",
      calcType: "찌르기",
      useMaxStats: true,
      includeFullSet: false,
      dexMode: "direct",
      dopedDex: 650,
      dopedAgi: 550,
      baseDex: 310,
      hitBuffs: {},
      bonusAcc: 0,
      bonusCrit: 0,''',
        '''    return {
      activeSubTab: "hit",
      calcType: "찌르기",
      statMode: "practical",
      useMaxStats: true,
      includeFullSet: false,
      dexMode: "direct",
      dopedDex: 650,
      dopedAgi: 550,
      baseDex: 310,
      hitBuffs: {},
      bonusAcc: 0,
      bonusCrit: 0,
      bonusFinalCrit: 0,''',
        "state.createDefaultCalcState",
    )
    src = replace_exact(
        src,
        '    var allowedBosses = ["eclipse_6", "apeteria_normal", "apeteria_hard"];',
        '    var allowedStatModes = ["base", "practical", "max"];\n'
        '    var normStatMode = allowedStatModes.indexOf(c.statMode) >= 0\n'
        '      ? c.statMode\n'
        '      : (typeof c.useMaxStats === "boolean" ? (c.useMaxStats ? "practical" : "base") : def.statMode);',
        "state.normalizeCalcState.statMode_prep",
    )
    src = replace_exact(
        src,
        '''    return {
      activeSubTab: CALC_SUB_TABS.indexOf(c.activeSubTab) >= 0 ? c.activeSubTab : def.activeSubTab,
      calcType: CALC_TYPES.indexOf(c.calcType) >= 0 ? c.calcType : def.calcType,
      useMaxStats: typeof c.useMaxStats === "boolean" ? c.useMaxStats : def.useMaxStats,
      includeFullSet: Boolean(c.includeFullSet),
      dexMode: c.dexMode === "buff" ? "buff" : "direct",
      dopedDex: Math.max(0, toFiniteNumber(c.dopedDex, def.dopedDex)),
      dopedAgi: Math.max(0, toFiniteNumber(c.dopedAgi, def.dopedAgi)),
      baseDex: Math.max(0, toFiniteNumber(c.baseDex, def.baseDex)),
      hitBuffs: hitBuffs,
      bonusAcc: toFiniteNumber(c.bonusAcc, def.bonusAcc),
      bonusCrit: toFiniteNumber(c.bonusCrit, def.bonusCrit),''',
        '''    return {
      activeSubTab: CALC_SUB_TABS.indexOf(c.activeSubTab) >= 0 ? c.activeSubTab : def.activeSubTab,
      calcType: CALC_TYPES.indexOf(c.calcType) >= 0 ? c.calcType : def.calcType,
      statMode: normStatMode,
      useMaxStats: normStatMode !== "base",
      includeFullSet: Boolean(c.includeFullSet),
      dexMode: c.dexMode === "buff" ? "buff" : "direct",
      dopedDex: Math.max(0, toFiniteNumber(c.dopedDex, def.dopedDex)),
      dopedAgi: Math.max(0, toFiniteNumber(c.dopedAgi, def.dopedAgi)),
      baseDex: Math.max(0, toFiniteNumber(c.baseDex, def.baseDex)),
      hitBuffs: hitBuffs,
      bonusAcc: toFiniteNumber(c.bonusAcc, def.bonusAcc),
      bonusCrit: toFiniteNumber(c.bonusCrit, def.bonusCrit),
      bonusFinalCrit: toFiniteNumber(c.bonusFinalCrit, def.bonusFinalCrit),''',
        "state.normalizeCalcState.return",
    )
    src = replace_exact(
        src,
        'selectedBossId: allowedBosses.indexOf(c.selectedBossId) >= 0 ? c.selectedBossId : def.selectedBossId,',
        'selectedBossId: typeof c.selectedBossId === "string" && c.selectedBossId.trim() ? c.selectedBossId.trim() : def.selectedBossId,',
        "state.normalizeCalcState.selectedBossId",
    )

    STATE_JS.write_text(src, encoding="utf-8")
    print("OK: js/state.js patched")


def patch_calc_js() -> None:
    src = CALC_JS.read_text(encoding="utf-8")

    # 1) PRESETS 세크리스 -> 세크리드
    src = replace_exact(
        src,
        '''    {
      key: "secris",
      label: "세크리스 5셋",
      fullLabel: "세크리스 풀셋",''',
        '''    {
      key: "secris",
      label: "세크리드 5셋",
      fullLabel: "세크리드 풀셋",''',
        "calc.PRESETS.secris",
    )

    # 2) BONUS_PRESETS with critScale ("final" vs "stat")
    src = replace_exact(
        src,
        '''  var BONUS_PRESETS = [
    { key: "excavation", label: "발굴지 비석", acc: 140, crit: 140, iconKey: "buff.excavation", fallbackBadge: "비", desc: "중앙 비석 명중·크리 강화" },
    { key: "avatarTitle", label: "아바타 · 칭호 · 룬", acc: 60, crit: 60, iconKey: "quick.avatarTitle", fallbackBadge: "칭", desc: "외형·칭호·룬 빠른 가산" },
    { key: "optionBuff", label: "부가옵션 · 어빌", acc: 35, crit: 35, iconKey: "quick.optionBuff", fallbackBadge: "옵", desc: "명중/크리 보정 옵션 합" }
  ];''',
        '''  var BONUS_PRESETS = [
    { key: "excavation", label: "발굴지 비석", acc: 140, crit: 140, critScale: "final", iconKey: "buff.excavation", fallbackBadge: "비", desc: "중앙 비석 명중 +140 · 최종 크리 고정 +140 (×1)" },
    { key: "avatarTitle", label: "아바타 · 칭호 · 룬", acc: 60, crit: 60, critScale: "stat", iconKey: "quick.avatarTitle", fallbackBadge: "칭", desc: "외형·칭호·룬 명중 +60 · 크리 스탯 +60 (×3)" },
    { key: "optionBuff", label: "부가옵션 · 어빌", acc: 35, crit: 35, critScale: "stat", iconKey: "quick.optionBuff", fallbackBadge: "옵", desc: "부가옵션·어빌 명중 +35 · 크리 스탯 +35 (×3)" }
  ];

  var STAT_MODES = [
    { key: "base", label: "기본 최대", desc: "모든 부위 기본 최대치(노작)" },
    { key: "practical", label: "실전 한계작", desc: "5셋·손목(비서브검)·아티 한계작 / 무기·갑옷 명중·크리 노작" },
    { key: "max", label: "이론 상한", desc: "전 부위 전 스탯 maxStats 이론 상한" }
  ];''',
        "calc.BONUS_PRESETS",
    )

    # 3) DEFAULT_HIT_DATA.calcTypes + fallback getCalc
    src = replace_exact(
        src,
        'calcTypes: ["찌르기", "베기", "물리 복합", "마법 공격", "마법 방어"],',
        'calcTypes: ["찌르기", "베기", "물리 복합", "마법 베기", "마법 공격", "마법 방어"],',
        "calc.DEFAULT_HIT_DATA.calcTypes",
    )
    src = replace_exact(
        src,
        '''    return {
      activeSubTab: "hit",
      calcType: "찌르기",
      useMaxStats: true,
      includeFullSet: false,
      dexMode: "direct",
      dopedDex: 650,
      dopedAgi: 550,
      baseDex: 310,
      hitBuffs: {},
      bonusAcc: 0,
      bonusCrit: 0,''',
        '''    return {
      activeSubTab: "hit",
      calcType: "찌르기",
      statMode: "practical",
      useMaxStats: true,
      includeFullSet: false,
      dexMode: "direct",
      dopedDex: 650,
      dopedAgi: 550,
      baseDex: 310,
      hitBuffs: {},
      bonusAcc: 0,
      bonusCrit: 0,
      bonusFinalCrit: 0,''',
        "calc.getCalc_fallback",
    )

    # 4) getSlotStatDisplay (3-stage statMode)
    src = replace_exact(
        src,
        '''  function getItemStatDisplay(item, statKey, useMax) {
    if (!item) return 0;
    if (global.TWItems && typeof global.TWItems.resolveItemStat === "function") {
      return global.TWItems.resolveItemStat(item, statKey, useMax).display;
    }
    var base = (item.baseStats && Number(item.baseStats[statKey])) || 0;
    if (!useMax) return base;
    if (item.maxStats && item.maxStats[statKey] != null) {
      return Math.max(base, Number(item.maxStats[statKey]) || 0);
    }
    if (item.enchantLimit && item.enchantLimit[statKey] != null) {
      return base + Math.max(0, Number(item.enchantLimit[statKey]) || 0);
    }
    return base;
  }''',
        '''  function resolveStatMode(calc) {
    var c = calc || getCalc();
    if (c.statMode === "base" || c.statMode === "practical" || c.statMode === "max") return c.statMode;
    return c.useMaxStats ? "practical" : "base";
  }

  function getItemStatDisplay(item, statKey, useMax) {
    if (!item) return 0;
    if (global.TWItems && typeof global.TWItems.resolveItemStat === "function") {
      return global.TWItems.resolveItemStat(item, statKey, useMax).display;
    }
    var base = (item.baseStats && Number(item.baseStats[statKey])) || 0;
    if (!useMax) return base;
    if (item.maxStats && item.maxStats[statKey] != null) {
      return Math.max(base, Number(item.maxStats[statKey]) || 0);
    }
    if (item.enchantLimit && item.enchantLimit[statKey] != null) {
      var raw = Number(item.enchantLimit[statKey]) || 0;
      return (base > 0 && raw >= base) ? raw : (base + Math.max(0, raw));
    }
    return base;
  }

  function getSlotStatDisplay(item, slot, statKey, statMode) {
    if (!item) return 0;
    var mode = statMode === "base" || statMode === "practical" || statMode === "max" ? statMode : "practical";
    if (mode === "base") return getItemStatDisplay(item, statKey, false);
    if (mode === "max") return getItemStatDisplay(item, statKey, true);
    // practical mode: 5-set, normal wrist (non-sub-sword), artifact/effect use maxStats;
    // weapons, armors, and sub-swords keep baseStats for non-primary 명중/크리티컬.
    if (statKey === "명중" || statKey === "크리티컬") {
      if (slot === "무기" || slot === "갑옷") return getItemStatDisplay(item, statKey, false);
      if (slot === "손목" && isIsoletSub(item)) return getItemStatDisplay(item, statKey, false);
    }
    return getItemStatDisplay(item, statKey, true);
  }''',
        "calc.getSlotStatDisplay",
    )

    # 5) calculateSummary: statMode + crit ×3/×1 split
    src = replace_exact(
        src,
        '''  function calculateSummary(overrideCalc) {
    var calc = overrideCalc || getCalc();
    var useMax = Boolean(calc.useMaxStats);
    var dexMode = calc.dexMode === "buff" ? "buff" : "direct";
    var slotRows = [];
    var equipAcc = 0;
    var extraAccSum = 0;
    var equipCrit = 0;
    var equippedCount = 0;
    var enabledCount = 0;

    for (var i = 0; i < SLOTS.length; i++) {
      var slot = SLOTS[i];
      var enabled = !calc.slotEnabled || calc.slotEnabled[slot] !== false;
      var itemId = calc.equipped ? calc.equipped[slot] : null;
      var item = itemId ? getItemById(itemId) : null;
      var baseAcc = getItemStatDisplay(item, "명중", useMax);
      var baseCrit = getItemStatDisplay(item, "크리티컬", useMax);''',
        '''  function calculateSummary(overrideCalc) {
    var calc = overrideCalc || getCalc();
    var statMode = resolveStatMode(calc);
    var useMax = statMode !== "base";
    var dexMode = calc.dexMode === "buff" ? "buff" : "direct";
    var slotRows = [];
    var equipAcc = 0;
    var extraAccSum = 0;
    var equipCrit = 0;
    var equippedCount = 0;
    var enabledCount = 0;

    for (var i = 0; i < SLOTS.length; i++) {
      var slot = SLOTS[i];
      var enabled = !calc.slotEnabled || calc.slotEnabled[slot] !== false;
      var itemId = calc.equipped ? calc.equipped[slot] : null;
      var item = itemId ? getItemById(itemId) : null;
      var baseAcc = getSlotStatDisplay(item, slot, "명중", statMode);
      var baseCrit = getSlotStatDisplay(item, slot, "크리티컬", statMode);''',
        "calc.calculateSummary.top",
    )

    src = replace_exact(
        src,
        '''    var dopedDex = Math.max(0, Number(calc.dopedDex) || 0);
    var baseDex = Math.max(0, Number(calc.baseDex) || 0);
    var dexPctSum = 0;
    var dexFlatSum = 0;
    var buffHitBonus = 0;
    var presetBonusAcc = 0;
    var presetBonusCrit = 0;

    if (dexMode === "buff") {
      var hb = calc.hitBuffs || {};
      (_hitData.dexBuffs || []).forEach(function (buff) {
        if (!hb[buff.id]) return;
        var val = Number(buff.value) || 0;
        if (buff.kind === "dexPct") dexPctSum += val;
        else if (buff.kind === "dexFlat") dexFlatSum += val;
        else if (buff.kind === "hitFlat") buffHitBonus += val;
      });
    } else {
      for (var j = 0; j < BONUS_PRESETS.length; j++) {
        var bp = BONUS_PRESETS[j];
        if (calc.bonuses && calc.bonuses[bp.key]) {
          presetBonusAcc += bp.acc;
          presetBonusCrit += bp.crit;
        }
      }
    }

    var finalDex = dexMode === "buff"
      ? (Math.floor(baseDex * (1 + dexPctSum / 100)) + dexFlatSum)
      : dopedDex;

    var dopedAgi = Math.max(0, Number(calc.dopedAgi) || 0);
    var manualBonusAcc = Number(calc.bonusAcc) || 0;
    var manualBonusCrit = Number(calc.bonusCrit) || 0;
    var modeBonusAcc = dexMode === "buff" ? buffHitBonus : presetBonusAcc;
    var totalBonusAcc = modeBonusAcc + manualBonusAcc;
    var totalBonusCrit = presetBonusCrit + manualBonusCrit;

    var gearAccTotal = equipAcc + extraAccSum + accRowsTotal;
    var totalAcc = finalDex + gearAccTotal + totalBonusAcc;
    var totalCritStat = equipCrit + accRowsCrit + totalBonusCrit;
    var totalCrit = (dopedAgi * 2) + (totalCritStat * 3);''',
        '''    var dopedDex = Math.max(0, Number(calc.dopedDex) || 0);
    var baseDex = Math.max(0, Number(calc.baseDex) || 0);
    var dexPctSum = 0;
    var dexFlatSum = 0;
    var buffHitBonus = 0;
    var presetBonusAcc = 0;
    var presetStatCrit = 0;
    var presetFinalCrit = 0;

    if (dexMode === "buff") {
      var hb = calc.hitBuffs || {};
      (_hitData.dexBuffs || []).forEach(function (buff) {
        if (!hb[buff.id]) return;
        var val = Number(buff.value) || 0;
        if (buff.kind === "dexPct") dexPctSum += val;
        else if (buff.kind === "dexFlat") dexFlatSum += val;
        else if (buff.kind === "hitFlat") buffHitBonus += val;
      });
    } else {
      for (var j = 0; j < BONUS_PRESETS.length; j++) {
        var bp = BONUS_PRESETS[j];
        if (calc.bonuses && calc.bonuses[bp.key]) {
          presetBonusAcc += bp.acc;
          if (bp.critScale === "final") presetFinalCrit += bp.crit;
          else presetStatCrit += bp.crit;
        }
      }
    }

    var finalDex = dexMode === "buff"
      ? (Math.floor(baseDex * (1 + dexPctSum / 100)) + dexFlatSum)
      : dopedDex;

    var dopedAgi = Math.max(0, Number(calc.dopedAgi) || 0);
    var manualBonusAcc = Number(calc.bonusAcc) || 0;
    var manualBonusCrit = Number(calc.bonusCrit) || 0;
    var manualFinalCrit = Number(calc.bonusFinalCrit) || 0;
    var modeBonusAcc = dexMode === "buff" ? buffHitBonus : presetBonusAcc;
    var totalBonusAcc = modeBonusAcc + manualBonusAcc;
    var presetBonusCrit = presetStatCrit + presetFinalCrit;
    var totalBonusCrit = presetStatCrit + manualBonusCrit;
    var totalFinalCritBonus = presetFinalCrit + manualFinalCrit;

    var gearAccTotal = equipAcc + extraAccSum + accRowsTotal;
    var totalAcc = finalDex + gearAccTotal + totalBonusAcc;
    var totalCritStat = equipCrit + accRowsCrit + totalBonusCrit;
    var totalCrit = (dopedAgi * 2) + (totalCritStat * 3) + totalFinalCritBonus;''',
        "calc.calculateSummary.critSplit",
    )

    src = replace_exact(
        src,
        '''    return {
      useMaxStats: useMax,
      dexMode: dexMode,''',
        '''    return {
      statMode: statMode,
      useMaxStats: useMax,
      dexMode: dexMode,''',
        "calc.calculateSummary.return_top",
    )

    src = replace_exact(
        src,
        '''      presetBonusAcc: presetBonusAcc,
      presetBonusCrit: presetBonusCrit,
      manualBonusAcc: manualBonusAcc,
      manualBonusCrit: manualBonusCrit,
      modeBonusAcc: modeBonusAcc,
      totalBonusAcc: totalBonusAcc,
      totalBonusCrit: totalBonusCrit,
      totalCritStat: totalCritStat,
      totalAcc: totalAcc,
      totalCrit: totalCrit,
      critFromAgi: dopedAgi * 2,
      critFromGear: totalCritStat * 3,''',
        '''      presetBonusAcc: presetBonusAcc,
      presetBonusCrit: presetBonusCrit,
      presetStatCrit: presetStatCrit,
      presetFinalCrit: presetFinalCrit,
      manualBonusAcc: manualBonusAcc,
      manualBonusCrit: manualBonusCrit,
      manualFinalCrit: manualFinalCrit,
      modeBonusAcc: modeBonusAcc,
      totalBonusAcc: totalBonusAcc,
      totalBonusCrit: totalBonusCrit,
      totalFinalCritBonus: totalFinalCritBonus,
      totalCritStat: totalCritStat,
      totalAcc: totalAcc,
      totalCrit: totalCrit,
      critFromAgi: dopedAgi * 2,
      critFromGear: totalCritStat * 3,''',
        "calc.calculateSummary.return_crit",
    )

    # 6) buildHeroInnerHtml crit formula + buildStepsTableBodyHtml crit breakdown
    src = replace_exact(
        src,
        '\'<small id="calcCritFormula">(AGI \' + fmtNum(sum.dopedAgi) + "×2) + (" + fmtNum(sum.totalCritStat) + "×3)</small>" +',
        '\'<small id="calcCritFormula">(AGI \' + fmtNum(sum.dopedAgi) + "×2) + (크리스탯 " + fmtNum(sum.totalCritStat) + "×3)" + (sum.totalFinalCritBonus !== 0 ? (" + 고정 " + fmtSigned(sum.totalFinalCritBonus) + "×1") : "") + "</small>" +',
        "calc.buildHeroInnerHtml.critFormula",
    )

    src = replace_exact(
        src,
        '''    var footHtml = '<tr class="is-total"><td>내 명중</td><td class="num-cell">' + fmtNum(sum.totalAcc) + "</td></tr>";''',
        '''    rows.push('<tr><td>크리티컬 계산 <small>AGI×2(' + fmtNum(sum.critFromAgi) + ') + 스탯×3(' + fmtNum(sum.critFromGear) + ')' + (sum.totalFinalCritBonus !== 0 ? (' + 고정×1(' + fmtSigned(sum.totalFinalCritBonus) + ')') : '') + '</small></td><td class="num-cell">' + fmtNum(sum.totalCrit) + "</td></tr>");
    var footHtml = '<tr class="is-total"><td>내 명중</td><td class="num-cell">' + fmtNum(sum.totalAcc) + "</td></tr>";''',
        "calc.buildStepsTableBodyHtml.critRow",
    )

    # 7) renderSlotOptions uses getSlotStatDisplay(it, slot, ..., statMode)
    src = replace_exact(
        src,
        '''    var useMax = getCalc().useMaxStats;
    candidates.forEach(function (it) {
      var acc = getItemStatDisplay(it, "명중", useMax);
      var crit = getItemStatDisplay(it, "크리티컬", useMax);''',
        '''    var statMode = resolveStatMode(getCalc());
    candidates.forEach(function (it) {
      var acc = getSlotStatDisplay(it, slot, "명중", statMode);
      var crit = getSlotStatDisplay(it, slot, "크리티컬", statMode);''',
        "calc.renderSlotOptions",
    )

    # 8) bonusChipsHtml displays ×1 / ×3 badge
    src = replace_exact(
        src,
        '"<em>+" + bp.acc + "/+" + bp.crit + "</em>" +',
        '"<em>명+" + bp.acc + "/크+" + bp.crit + (bp.critScale === "final" ? "(×1)" : "(×3)") + "</em>" +',
        "calc.bonusChipsHtml",
    )

    # 9) Add manualFinalCrit input to both direct and buff modes
    src = replace_exact(
        src,
        '''          '<div class="calc-field">' +
            '<label for="calcBonusCrit">수동 추가 크리 <small>(×3 반영)</small></label>' +
            '<input type="number" id="calcBonusCrit" step="1" class="text-input calc-num-input" data-calc-input="bonusCrit" value="' + sum.manualBonusCrit + '" />' +
          "</div>" +
        "</div>" +''',
        '''          '<div class="calc-field">' +
            '<label for="calcBonusCrit">수동 크리 스탯 <small>(장비·내실 ×3)</small></label>' +
            '<input type="number" id="calcBonusCrit" step="1" class="text-input calc-num-input" data-calc-input="bonusCrit" value="' + sum.manualBonusCrit + '" />' +
          "</div>" +
          '<div class="calc-field">' +
            '<label for="calcBonusFinalCrit">최종 크리 고정 <small>(최종 ×1)</small></label>' +
            '<input type="number" id="calcBonusFinalCrit" step="1" class="text-input calc-num-input" data-calc-input="bonusFinalCrit" value="' + sum.manualFinalCrit + '" />' +
          "</div>" +
        "</div>" +''',
        "calc.manualFinalCrit_x2",
        count=2,
    )

    # 10) Replace #calcMaxStatToggle with 3-button statMode segmented control
    src = replace_exact(
        src,
        '''              '<button type="button" id="calcMaxStatToggle" class="switch-btn switch-mint' + (calc.useMaxStats ? " active" : "") + '" aria-pressed="' + String(calc.useMaxStats) + '">' +
                '<span class="switch-track" aria-hidden="true"><span class="switch-thumb"></span></span>' +
                '<span class="switch-text">' + (calc.useMaxStats ? "한계작 총합 ON" : "기본 최대치") + "</span>" +
              "</button>" +''',
        '''              '<div class="calc-seg-control" role="group" aria-label="한계작 기준">' +
                STAT_MODES.map(function (sm) {
                  var on = sum.statMode === sm.key;
                  return '<button type="button" class="calc-seg-btn' + (on ? " is-on" : "") + '" data-action="set-stat-mode" data-mode="' + sm.key + '" aria-pressed="' + String(on) + '" title="' + esc(sm.desc) + '">' + esc(sm.label) + "</button>";
                }).join("") +
              "</div>" +''',
        "calc.statModeControl",
    )

    # 11) Fix nested <label> on calcGroundSelect + update formula help text
    src = replace_exact(
        src,
        '''              '<label class="calc-field">' +
                '<label for="calcGroundSelect">사냥터 / 콘텐츠 (필요 명중)</label>' +
                '<select id="calcGroundSelect" class="select-input">' + renderGroundSelectOptions(calc.selectedGroundId) + "</select>" +
              "</label>" +''',
        '''              '<div class="calc-field">' +
                '<label for="calcGroundSelect">사냥터 / 콘텐츠 (필요 명중)</label>' +
                '<select id="calcGroundSelect" class="select-input">' + renderGroundSelectOptions(calc.selectedGroundId) + "</select>" +
              "</div>" +''',
        "calc.nestedLabelFix",
    )

    src = replace_exact(
        src,
        '"<p><strong>최종 크리티컬</strong> = (도핑 AGI × 2) + ((장비·내실 크리 + 크리 보정) × 3)</p>" +',
        '"<p><strong>최종 크리티컬</strong> = (도핑 AGI × 2) + ((장비·내실·스탯 크리) × 3) + (최종 크리 고정 × 1)</p>" +',
        "calc.formulaText",
    )

    # 12) Event handler for set-stat-mode
    src = replace_exact(
        src,
        '''      if (action === "apply-preset") {
        applySetPreset(btn.dataset.preset);
      } else if (action === "set-dex-mode") {''',
        '''      if (action === "apply-preset") {
        applySetPreset(btn.dataset.preset);
      } else if (action === "set-stat-mode") {
        var smCalc = getCalc();
        var nextMode = btn.dataset.mode;
        if (nextMode === "base" || nextMode === "practical" || nextMode === "max") {
          smCalc.statMode = nextMode;
          smCalc.useMaxStats = nextMode !== "base";
          saveCalc(smCalc);
          render();
        }
      } else if (action === "set-dex-mode") {''',
        "calc.setStatModeHandler",
    )

    # 13) Export getSlotStatDisplay & resolveStatMode
    src = replace_exact(
        src,
        '    renderItemThumb: renderItemThumb,\n    calculateSummary: calculateSummary',
        '    renderItemThumb: renderItemThumb,\n    resolveStatMode: resolveStatMode,\n    getSlotStatDisplay: getSlotStatDisplay,\n    calculateSummary: calculateSummary',
        "calc.exports",
    )

    CALC_JS.write_text(src, encoding="utf-8")
    print("OK: js/calc.js patched")


def patch_my_build_js() -> None:
    src = BUILD_JS.read_text(encoding="utf-8")

    # 1) Add MBLADE to ARTIFACT_TYPE_RULES and CALC_TYPE_LABEL_BY_ID
    src = replace_exact(
        src,
        '''  var ARTIFACT_TYPE_RULES = {
    STAB: ["공통 아티팩트", "능력", "힘", "찌르기", "물리 복합"],
    HACK: ["공통 아티팩트", "능력", "힘", "베기", "물리 복합", "마법 베기"],
    PHYSICAL_HYBRID: ["공통 아티팩트", "능력", "힘", "물리 복합", "찌르기", "베기"],
    MATK: ["공통 아티팩트", "능력", "힘", "마법공격", "마법 베기"],
    MR: ["공통 아티팩트", "능력", "힘", "마법방어(신성)"]
  };''',
        '''  var ARTIFACT_TYPE_RULES = {
    STAB: ["공통 아티팩트", "능력", "힘", "찌르기", "물리 복합"],
    HACK: ["공통 아티팩트", "능력", "힘", "베기", "물리 복합", "마법 베기"],
    PHYSICAL_HYBRID: ["공통 아티팩트", "능력", "힘", "물리 복합", "찌르기", "베기"],
    MBLADE: ["공통 아티팩트", "능력", "힘", "마법 베기", "베기", "마법공격"],
    MATK: ["공통 아티팩트", "능력", "힘", "마법공격", "마법 베기"],
    MR: ["공통 아티팩트", "능력", "힘", "마법방어(신성)"]
  };

  var MBLADE_TYPE_FALLBACK = {
    id: "MBLADE",
    label: "마법 베기",
    primaryKey: "베기",
    secondaryKey: "마법공격",
    equipW1: 4.2,
    equipW2: 4.2,
    stat1Label: "HACK",
    stat2Label: "INT",
    statW1: 1.4,
    statW2: 1.4
  };''',
        "build.ARTIFACT_TYPE_RULES",
    )

    src = replace_exact(
        src,
        '''  var CALC_TYPE_LABEL_BY_ID = {
    STAB: "찌르기",
    HACK: "베기",
    PHYSICAL_HYBRID: "물리 복합",
    MATK: "마법 공격",
    MR: "마법 방어"
  };''',
        '''  var CALC_TYPE_LABEL_BY_ID = {
    STAB: "찌르기",
    HACK: "베기",
    PHYSICAL_HYBRID: "물리 복합",
    MBLADE: "마법 베기",
    MATK: "마법 공격",
    MR: "마법 방어"
  };''',
        "build.CALC_TYPE_LABEL_BY_ID",
    )

    # 2) CSP-safe renderThumb (remove inline onerror)
    src = replace_exact(
        src,
        '''  function renderThumb(icon, fallbackText, cls) {
    var src = safeAssetSrc(icon);
    var c = cls || "mb-thumb";
    if (!src) return '<span class="' + c + ' is-fb" aria-hidden="true">' + esc(fallbackText || "◇") + "</span>";
    return (
      '<span class="' + c + '" aria-hidden="true">' +
        '<img src="' + esc(src) + '" alt="" loading="lazy" decoding="async" onerror="this.style.display=\\'none\\';if(this.nextElementSibling)this.nextElementSibling.style.display=\\'inline-flex\\';" />' +
        '<span class="mb-thumb-fb">' + esc(fallbackText || "◇") + "</span>" +
      "</span>"
    );
  }''',
        '''  function renderThumb(icon, fallbackText, cls) {
    var src = safeAssetSrc(icon);
    var c = cls || "mb-thumb";
    if (!src) return '<span class="' + c + ' is-fb" aria-hidden="true">' + esc(fallbackText || "◇") + "</span>";
    return (
      '<span class="' + c + '" aria-hidden="true">' +
        '<img src="' + esc(src) + '" alt="" class="mb-thumb-img" loading="lazy" decoding="async" />' +
        '<span class="mb-thumb-fb">' + esc(fallbackText || "◇") + "</span>" +
      "</span>"
    );
  }''',
        "build.renderThumb",
    )

    # 3) Ensure getDmgData includes MBLADE calcType even before Step 5 updates calc-damage.json
    src = replace_exact(
        src,
        '''  function getDmgData() {
    if (_dmgData && typeof _dmgData === "object") return _dmgData;
    var fb = global.TW_FALLBACK_DATA && global.TW_FALLBACK_DATA.calcDamage;
    if (fb && typeof fb === "object") return fb;''',
        '''  function ensureCalcTypesWithMblade(dataObj) {
    if (!dataObj || !Array.isArray(dataObj.calcTypes)) return dataObj;
    var hasMblade = dataObj.calcTypes.some(function (t) { return t && t.id === "MBLADE"; });
    if (!hasMblade) {
      dataObj.calcTypes = dataObj.calcTypes.slice();
      dataObj.calcTypes.splice(3, 0, MBLADE_TYPE_FALLBACK);
    }
    return dataObj;
  }

  function getDmgData() {
    if (_dmgData && typeof _dmgData === "object") return ensureCalcTypesWithMblade(_dmgData);
    var fb = global.TW_FALLBACK_DATA && global.TW_FALLBACK_DATA.calcDamage;
    if (fb && typeof fb === "object") return ensureCalcTypesWithMblade(fb);''',
        "build.getDmgData.mblade",
    )

    # 4) getItemsForSlot: always exclude isSubWeapon from 무기 slot
    src = replace_exact(
        src,
        '''  function getItemsForSlot(slotKey, preset, filterByJob) {
    var baseList = _items.filter(function (it) {
      if (!it) return false;
      if (it.slot === slotKey) return true;
      if (slotKey === "손목" && (it.isSubWeapon === true || it.optionSlot === "손목")) return true;
      return false;
    });''',
        '''  function getItemsForSlot(slotKey, preset, filterByJob) {
    var baseList = _items.filter(function (it) {
      if (!it) return false;
      var isSub = it.isSubWeapon === true || it.optionSlot === "손목";
      if (slotKey === "무기") return it.slot === "무기" && !isSub;
      if (slotKey === "손목") return it.slot === "손목" || isSub;
      return it.slot === slotKey;
    });''',
        "build.getItemsForSlot.subWeapon",
    )

    # 5) isAbilityAllowedForSlot + getOptionsForSlot (include 공통)
    src = replace_exact(
        src,
        '''  function getOptionsForSlot(slotKey) {
    var optSlot = slotKey === "효과" ? "아티팩트" : slotKey;
    return _options.filter(function (op) { return op && op.slot === optSlot; });
  }''',
        '''  function isAbilityAllowedForSlot(ab, slotKey) {
    if (!ab) return false;
    var abSlot = String(ab.slot || "").trim();
    if (!abSlot) return true;
    return abSlot === slotKey;
  }

  function getOptionsForSlot(slotKey) {
    var optSlot = slotKey === "효과" ? "아티팩트" : slotKey;
    var primary = [];
    var common = [];
    for (var i = 0; i < _options.length; i++) {
      var op = _options[i];
      if (!op) continue;
      if (op.slot === optSlot) primary.push(op);
      else if (op.slot === "공통") common.push(op);
    }
    return primary.concat(common);
  }''',
        "build.abilityAndOptionSlots",
    )

    # 6) parseOptionMeta: full official Game/8-2 parser with multi-clause & negative penalty support
    src = replace_exact(
        src,
        '''  function parseOptionMeta(opt) {
    if (!opt || !opt.text) return { stats: [], min: 0, max: 0, unit: "" };
    var t = String(opt.text);
    var m = t.match(/([0-9,]+)\\s*(?:~\\s*([0-9,]+))?\\s*(%?)/);
    var lo = m ? Number(m[1].replace(/,/g, "")) : 0;
    var hi = m && m[2] ? Number(m[2].replace(/,/g, "")) : lo;
    var unit = m && m[3] ? m[3] : "";
    var stats = [];
    if (t.indexOf("모든 능력치") >= 0) stats.push("allStats");
    else if (t.indexOf("찌르기/베기/마법 공격력") >= 0) stats.push("primaryStat");
    else if (t.indexOf("치명타 피해량") >= 0) stats.push("critDmgPct");
    else if (t.indexOf("최종 대미지") >= 0) stats.push("finalPct");
    else if (t.indexOf("공격 시 주는 피해량") >= 0 || t.indexOf("공격 피해량") >= 0) stats.push("dmgPct");
    else if (t.indexOf("받는 모든 피해량") >= 0 || t.indexOf("받는 피해량") >= 0) stats.push("dmgResPct");
    else if (t.indexOf("최대 HP") >= 0) stats.push("hp");
    else if (t.indexOf("속성 수치") >= 0) stats.push("element");
    else if (t.indexOf("명중/크리티컬") >= 0) { stats.push("acc"); stats.push("crit"); }
    else if (t.indexOf("명중") >= 0) stats.push("acc");
    else if (t.indexOf("크리티컬") >= 0) stats.push("crit");
    else if (t.indexOf("회피") >= 0) stats.push("eva");
    else if (t.indexOf("물리/마법 방어력") >= 0 || t.indexOf("방어력/마법방어력") >= 0) { stats.push("def"); stats.push("mr"); }
    else if (t.indexOf("마법방어력") >= 0) stats.push("mr");
    else if (t.indexOf("이동속도") >= 0) stats.push("speed");
    else if (t.indexOf("민첩성") >= 0) stats.push("agi");
    else if (t.indexOf("경험치") >= 0) stats.push("expPct");
    else if (t.indexOf("레어 아이템") >= 0) stats.push("rarePct");
    else if (t.indexOf("방어력을") >= 0) stats.push("defIgnPct");
    else if (t.indexOf("공격 속도") >= 0) stats.push("atkSpeedPct");
    else if (t.indexOf("상태이상") >= 0) stats.push("statusResPct");
    return { stats: stats, min: lo, max: hi, unit: unit };
  }''',
        '''  function parseOptionClause(rawClause) {
    var t = String(rawClause || "").trim();
    if (!t) return [];
    // Ignore non-combat / trigger-only / novelty options from official Game/8-2
    if (/헛소리|폭죽|생일|케이크|시간을 알려|LP|P\\.P|태양초|얼음 꽃|신선뿌리|황금 가시|물고기|조합 성공률|재사용 대기|부활|피버|현재 HP가|최대 HP중|HP가\\s*\\d+~\\d+%\\s*이/.test(t)) {
      return [];
    }
    // Strip cost, duration, trigger-probability prefixes before extracting stat numbers
    var clean = t
      .replace(/Seed를?\\s*[0-9,]+(?:\\s*~\\s*[0-9,]+)?\\s*(?:차감|소모)[^,가-힣]*/gi, " ")
      .replace(/장비\\s*강화석을?\\s*\\d+개\\s*소모[^가-힣]*/g, " ")
      .replace(/\\d+(?:\\s*~\\s*\\d+)?\\s*(?:초|분)마다/g, " ")
      .replace(/\\d+(?:\\s*~\\s*\\d+)?\\s*(?:초|분)간/g, " ")
      .replace(/\\d+(?:\\s*~\\s*\\d+)?%\\s*확률로/g, " ")
      .replace(/\\d+레벨\\s*효과/g, " ")
      .replace(/\\([^)]*\\)/g, " ");

    // Handle multiplier syntax like "1.5배 증가"
    var multMatch = clean.match(/([0-9]+(?:\\.[0-9]+)?)\\s*배\\s*증가/);
    var lo = 0, hi = 0, unit = "";
    if (multMatch) {
      var multPct = Math.round((Number(multMatch[1]) - 1) * 100);
      lo = multPct; hi = multPct; unit = "%";
    } else {
      var m = clean.match(/([0-9,]+(?:\\.[0-9]+)?)\\s*(?:~\\s*([0-9,]+(?:\\.[0-9]+)?))?\\s*(%?)/);
      if (!m) return [];
      lo = Number(m[1].replace(/,/g, ""));
      hi = m[2] ? Number(m[2].replace(/,/g, "")) : lo;
      unit = m[3] || "";
    }
    if (!Number.isFinite(lo) || !Number.isFinite(hi) || (lo === 0 && hi === 0)) return [];

    var isDecrease = /감소/.test(clean) && !/증가/.test(clean);
    var out = [];
    function pushEff(stat, sign, u) {
      out.push({ stat: stat, min: lo, max: hi, sign: sign, unit: u !== undefined ? u : unit });
    }

    if (/모든\\s*능력치/.test(clean)) {
      pushEff("allStats", isDecrease ? -1 : 1);
    } else if (/찌르기\\/베기\\/마법\\s*공격력/.test(clean)) {
      pushEff("primaryStat", isDecrease ? -1 : 1);
    } else if (/치명타\\s*피해/.test(clean)) {
      pushEff("critDmgPct", isDecrease ? -1 : 1, "%");
    } else if (/최종\\s*대미지/.test(clean)) {
      pushEff("finalPct", isDecrease ? -1 : 1, "%");
    } else if (/추가\\s*피해/.test(clean)) {
      pushEff("addPct", isDecrease ? -1 : 1, "%");
    } else if (/공격\\s*시\\s*주는\\s*피해량|공격\\s*피해량/.test(clean)) {
      pushEff("dmgPct", isDecrease ? -1 : 1, "%");
    } else if (/피해\\s*저항/.test(clean)) {
      // "피해 저항이 20~25% 감소" is a penalty (-1); "피해 저항이 10~15% 증가" is a buff (+1)
      pushEff("dmgResPct", isDecrease ? -1 : 1, "%");
    } else if (/받는\\s*(?:모든\\s*)?피해량?/.test(clean)) {
      // "받는 피해량이 5~10% 감소" is positive damage resistance (+1)
      pushEff("dmgResPct", isDecrease ? 1 : -1, "%");
    } else if (/상태\\s*이상/.test(clean)) {
      pushEff("statusResPct", 1, "%");
    } else if (/회피율과\\s*명중률|명중률과\\s*회피율|명중\\/회피/.test(clean)) {
      pushEff("eva", isDecrease ? -1 : 1);
      pushEff("acc", isDecrease ? -1 : 1);
    } else if (/명중\\/크리티컬/.test(clean)) {
      pushEff("acc", isDecrease ? -1 : 1);
      pushEff("crit", isDecrease ? -1 : 1);
    } else if (/물리\\/마법\\s*방어력|방어력\\/마법\\s*방어력/.test(clean)) {
      pushEff("def", isDecrease ? -1 : 1);
      pushEff("mr", isDecrease ? -1 : 1);
    } else if (/찌르기\\s*공격력/.test(clean)) {
      pushEff("stab", isDecrease ? -1 : 1);
    } else if (/베기\\s*공격력/.test(clean)) {
      pushEff("hack", isDecrease ? -1 : 1);
    } else if (/물리\\s*복합|물리\\s*공격력/.test(clean)) {
      pushEff("primaryStat", isDecrease ? -1 : 1);
    } else if (/마법\\s*공격력/.test(clean)) {
      pushEff("matk", isDecrease ? -1 : 1);
    } else if (/마법\\s*방어력/.test(clean)) {
      pushEff("mr", isDecrease ? -1 : 1);
    } else if (/물리\\s*방어력/.test(clean)) {
      pushEff("def", isDecrease ? -1 : 1);
    } else if (/방어력을?\\s*.*무시|방어\\s*무시/.test(clean)) {
      pushEff("defIgnPct", 1, "%");
    } else if (/최대\\s*HP|HP가/.test(clean)) {
      pushEff("hp", isDecrease ? -1 : 1);
    } else if (/속성\\s*수치|모든\\s*속성/.test(clean)) {
      pushEff("element", isDecrease ? -1 : 1);
    } else if (/명중/.test(clean)) {
      pushEff("acc", isDecrease ? -1 : 1);
    } else if (/크리티컬/.test(clean)) {
      pushEff("crit", isDecrease ? -1 : 1);
    } else if (/회피/.test(clean)) {
      pushEff("eva", isDecrease ? -1 : 1);
    } else if (/이동\\s*속도/.test(clean)) {
      pushEff("speed", isDecrease ? -1 : 1);
    } else if (/공격\\s*속도/.test(clean)) {
      pushEff("atkSpeedPct", isDecrease ? -1 : 1, "%");
    } else if (/민첩/.test(clean)) {
      pushEff("agi", isDecrease ? -1 : 1);
    } else if (/경험치/.test(clean)) {
      pushEff("expPct", isDecrease ? -1 : 1, "%");
    } else if (/레어/.test(clean)) {
      pushEff("rarePct", isDecrease ? -1 : 1, "%");
    }
    return out;
  }

  function parseOptionMeta(opt) {
    if (!opt || !opt.text) return { stats: [], effects: [], min: 0, max: 0, unit: "" };
    var clauses = String(opt.text).split(/,|하고|하며|및/);
    var effects = [];
    for (var i = 0; i < clauses.length; i++) {
      var parsed = parseOptionClause(clauses[i]);
      for (var j = 0; j < parsed.length; j++) effects.push(parsed[j]);
    }
    var stats = effects.map(function (e) { return e.stat; });
    var first = effects[0] || { min: 0, max: 0, unit: "" };
    return { stats: stats, effects: effects, min: first.min, max: first.max, unit: first.unit };
  }''',
        "build.parseOptionMeta",
    )

    # 7) getTypeStatKeys: add MBLADE
    src = replace_exact(
        src,
        '''  function getTypeStatKeys(calcTypeId) {
    if (calcTypeId === "HACK") return { pKey: "hack", sKey: "stab", pChar: "HACK", sChar: "STAB" };
    if (calcTypeId === "PHYSICAL_HYBRID") return { pKey: "stab", sKey: "hack", pChar: "STAB", sChar: "HACK" };
    if (calcTypeId === "MATK") return { pKey: "matk", sKey: "mr", pChar: "INT", sChar: "MR" };
    if (calcTypeId === "MR") return { pKey: "mr", sKey: "matk", pChar: "MR", sChar: "INT" };
    return { pKey: "stab", sKey: "hack", pChar: "STAB", sChar: "HACK" };
  }''',
        '''  function getTypeStatKeys(calcTypeId) {
    if (calcTypeId === "HACK") return { pKey: "hack", sKey: "stab", pChar: "HACK", sChar: "STAB" };
    if (calcTypeId === "PHYSICAL_HYBRID") return { pKey: "stab", sKey: "hack", pChar: "STAB", sChar: "HACK" };
    if (calcTypeId === "MBLADE") return { pKey: "hack", sKey: "matk", pChar: "HACK", sChar: "INT" };
    if (calcTypeId === "MATK") return { pKey: "matk", sKey: "mr", pChar: "INT", sChar: "MR" };
    if (calcTypeId === "MR") return { pKey: "mr", sKey: "matk", pChar: "MR", sChar: "INT" };
    return { pKey: "stab", sKey: "hack", pChar: "STAB", sChar: "HACK" };
  }''',
        "build.getTypeStatKeys",
    )

    # 8) evaluateBuild: elementType guard + signed multi-effect options + MR KPI + excavation ×1 + optTotals.addPct
    src = replace_exact(
        src,
        '''      var sAbil = {};
      var abArr = Array.isArray(s.abilities) ? s.abilities : [];
      abArr.forEach(function (abSlot) {
        if (!abSlot || !abSlot.id) return;
        var ab = getAbilityById(abSlot.id);
        if (!ab) return;
        (ab.parsedBase || []).forEach(function (eff) {
          applyStatDelta(sAbil, eff.stat, eff.max);
        });
        var addIdx = Number(abSlot.addIdx);
        var pAdd = ab.parsedAdd || [];
        if (addIdx >= 0 && addIdx < pAdd.length) {
          var ae = pAdd[addIdx];
          var val = Number(abSlot.addVal) > 0 ? Number(abSlot.addVal) : ae.max;
          applyStatDelta(sAbil, ae.stat, val);
        }
      });

      var sOpt = {};
      if (s.optionId) {
        var opt = getOptionById(s.optionId);
        if (opt) {
          var pm = parseOptionMeta(opt);
          var ov = Number(s.optionVal) > 0 ? Number(s.optionVal) : pm.max;
          pm.stats.forEach(function (st) {
            applyStatDelta(sOpt, st, ov);
          });
        }
      }

      var sP = bp + ep + (sAbil[keyMap.pKey] || 0) + (sOpt.primaryStat || 0);
      var sS = bs + es + (sAbil[keyMap.sKey] || 0);
      var sAcc = (Number(s.baseAcc) || 0) + (sAbil.acc || 0) + (sOpt.acc || 0);
      var sCrit = (Number(s.baseCrit) || 0) + (sAbil.crit || 0) + (sOpt.crit || 0);
      var sCoeff = sP * Number(typeCfg.equipW1) + sS * Number(typeCfg.equipW2);

      if (enabled) {
        equipBaseP += bp;
        equipEnchP += ep;
        equipBaseS += bs;
        equipEnchS += es;
        equipAcc += Number(s.baseAcc) || 0;
        equipCrit += Number(s.baseCrit) || 0;
        equipDef += Number(s.baseDef) || 0;
        equipMr += Number(s.baseMr) || 0;
        equipEva += Number(s.baseEva) || 0;
        slotSienaPct += Number(s.sienaPct) || 0;''',
        '''      var sAbil = {};
      var abArr = Array.isArray(s.abilities) ? s.abilities : [];
      abArr.forEach(function (abSlot) {
        if (!abSlot || !abSlot.id) return;
        var ab = getAbilityById(abSlot.id);
        if (!ab) return;
        var baseElemTypes = [];
        (ab.parsedBase || []).forEach(function (eff) {
          applyStatDelta(sAbil, eff.stat, eff.max);
          if (eff.stat === "element" && eff.elementType) baseElemTypes.push(eff.elementType);
        });
        var addIdx = Number(abSlot.addIdx);
        var pAdd = ab.parsedAdd || [];
        if (addIdx >= 0 && addIdx < pAdd.length) {
          var ae = pAdd[addIdx];
          var val = Number(abSlot.addVal) > 0 ? Number(abSlot.addVal) : ae.max;
          // Prevent summing two different element types into primary element
          if (ae.stat === "element" && baseElemTypes.length > 0 && ae.elementType && baseElemTypes.indexOf(ae.elementType) < 0) {
            return;
          }
          applyStatDelta(sAbil, ae.stat, val);
        }
      });

      var sOpt = {};
      if (s.optionId) {
        var opt = getOptionById(s.optionId);
        if (opt) {
          var pm = parseOptionMeta(opt);
          var userVal = Number(s.optionVal) > 0 ? Number(s.optionVal) : 0;
          (pm.effects || []).forEach(function (eff, effIdx) {
            var mag = (effIdx === 0 && userVal > 0) ? userVal : eff.max;
            applyStatDelta(sOpt, eff.stat, mag * (eff.sign || 1));
          });
        }
      }

      var sP = bp + ep + (sAbil[keyMap.pKey] || 0) + (sOpt.primaryStat || 0) + (sOpt[keyMap.pKey] || 0);
      var sS = bs + es + (sAbil[keyMap.sKey] || 0) + (sOpt[keyMap.sKey] || 0);
      var sAcc = (Number(s.baseAcc) || 0) + (sAbil.acc || 0) + (sOpt.acc || 0);
      var sCrit = (Number(s.baseCrit) || 0) + (sAbil.crit || 0) + (sOpt.crit || 0);
      var sCoeff = sP * Number(typeCfg.equipW1) + sS * Number(typeCfg.equipW2);

      if (enabled) {
        equipBaseP += bp;
        equipEnchP += ep;
        equipBaseS += bs;
        equipEnchS += es;
        equipAcc += Number(s.baseAcc) || 0;
        equipCrit += Number(s.baseCrit) || 0;
        equipDef += Number(s.baseDef) || 0;
        var slotMrEff = Number(s.baseMr) || 0;
        if (typeCfg.primaryKey === "마법방어") slotMrEff = Math.max(slotMrEff, bp + ep);
        else if (typeCfg.secondaryKey === "마법방어") slotMrEff = Math.max(slotMrEff, bs + es);
        equipMr += slotMrEff;
        equipEva += Number(s.baseEva) || 0;
        slotSienaPct += Number(s.sienaPct) || 0;''',
        "build.evaluateBuild.slotLoop",
    )

    src = replace_exact(
        src,
        '''    var equipAbilP = (abilTotals[keyMap.pKey] || 0) + (optTotals.primaryStat || 0) + (petTotals.primaryStat || 0);
    var equipAbilS = abilTotals[keyMap.sKey] || 0;''',
        '''    var equipAbilP = (abilTotals[keyMap.pKey] || 0) + (optTotals.primaryStat || 0) + (optTotals[keyMap.pKey] || 0) + (petTotals.primaryStat || 0);
    var equipAbilS = (abilTotals[keyMap.sKey] || 0) + (optTotals[keyMap.sKey] || 0);''',
        "build.evaluateBuild.equipAbil",
    )

    src = replace_exact(
        src,
        '''    var excBonus = inner.excavation ? 140 : 0;
    var innerAcc = (Number(inner.relicAcc) || 0) + (Number(inner.relicAbilAcc) || 0) + (Number(titleObj.acc) || 0) + (Number(inner.avatarAcc) || 0) + excBonus + (Number(inner.extraAcc) || 0);
    var innerCrit = (Number(titleObj.crit) || 0) + (Number(inner.avatarCrit) || 0) + excBonus + (Number(inner.extraCrit) || 0);

    var equipTotalAcc = equipAcc + (abilTotals.acc || 0) + (optTotals.acc || 0) + (petTotals.acc || 0);
    var equipTotalCrit = equipCrit + (abilTotals.crit || 0) + (optTotals.crit || 0) + (petTotals.crit || 0);

    var totalAcc = effStats.DEX + equipTotalAcc + innerAcc + (Number(sb.accFlat) || 0);
    var totalCrit = (effStats.AGI * 2) + ((equipTotalCrit + innerCrit + (Number(sb.critFlat) || 0)) * 3);''',
        '''    var excBonus = inner.excavation ? 140 : 0;
    var innerAcc = (Number(inner.relicAcc) || 0) + (Number(inner.relicAbilAcc) || 0) + (Number(titleObj.acc) || 0) + (Number(inner.avatarAcc) || 0) + excBonus + (Number(inner.extraAcc) || 0);
    var innerCrit = (Number(titleObj.crit) || 0) + (Number(inner.avatarCrit) || 0) + (Number(inner.extraCrit) || 0);
    var innerFinalCrit = excBonus;

    var equipTotalAcc = equipAcc + (abilTotals.acc || 0) + (optTotals.acc || 0) + (petTotals.acc || 0);
    var equipTotalCrit = equipCrit + (abilTotals.crit || 0) + (optTotals.crit || 0) + (petTotals.crit || 0);

    var totalAcc = effStats.DEX + equipTotalAcc + innerAcc + (Number(sb.accFlat) || 0);
    var totalCrit = (effStats.AGI * 2) + ((equipTotalCrit + innerCrit + (Number(sb.critFlat) || 0)) * 3) + innerFinalCrit;''',
        "build.evaluateBuild.excavationCritX1",
    )

    src = replace_exact(
        src,
        '    var addPct = pAdd + (Number(ex.add) || 0);',
        '    var addPct = pAdd + (optTotals.addPct || 0) + (Number(ex.add) || 0);',
        "build.evaluateBuild.optAddPct",
    )

    # 9) rankAbilitiesForSlot: filter by slot + exclude other equipped ability (no duplicates)
    src = replace_exact(
        src,
        '''    var candidates = _abilities.filter(function (ab) {
      if (!ab) return false;
      if (groupFilter !== "전체" && ab.group !== groupFilter) return false;
      return true;
    });''',
        '''    var otherAbSlot = preset.slots && preset.slots[slotKey] && Array.isArray(preset.slots[slotKey].abilities)
      ? preset.slots[slotKey].abilities[slotIdx === 0 ? 1 : 0]
      : null;
    var otherAbId = (otherAbSlot && otherAbSlot.id) || "";

    var candidates = _abilities.filter(function (ab) {
      if (!ab) return false;
      if (!isAbilityAllowedForSlot(ab, slotKey)) return false;
      if (otherAbId && ab.id === otherAbId) return false;
      if (groupFilter !== "전체" && ab.group !== groupFilter) return false;
      return true;
    });''',
        "build.rankAbilitiesForSlot.filter",
    )

    # 10) pushToHitCalc: avoid locking statMode with redundant overrides + exact 1s-digit sync
    src = replace_exact(
        src,
        '''    calc.calcType = CALC_TYPE_LABEL_BY_ID[p.calcType] || "찌르기";
    calc.dexMode = "direct";
    calc.dopedDex = Math.max(0, Math.round(ev.effStats.DEX));
    calc.dopedAgi = Math.max(0, Math.round(ev.effStats.AGI));
    calc.baseDex = Math.max(0, Math.round(p.stats.DEX));
    calc.bonusAcc = Math.round((Number(p.statBuffs.accFlat) || 0) + (ev.petTotals.acc || 0));
    calc.bonusCrit = Math.round((Number(p.statBuffs.critFlat) || 0) + (ev.petTotals.crit || 0));
    calc.bonuses = {
      excavation: Boolean(p.inner.excavation),
      avatarTitle: false,
      optionBuff: false
    };
    calc.accRows = {
      relic: { enabled: true, baseAcc: Math.round(Number(p.inner.relicAcc) || 0), abilityAcc: Math.round(Number(p.inner.relicAbilAcc) || 0) },
      title: { enabled: true, id: p.inner.titleId || "none" },
      avatar: { enabled: true, acc: Math.round(Number(p.inner.avatarAcc) || 0), crit: Math.round(Number(p.inner.avatarCrit) || 0) },
      etc: { acc: Math.round(Number(p.inner.extraAcc) || 0), crit: Math.round(Number(p.inner.extraCrit) || 0) }
    };

    var equipped = {};
    var slotEnabled = {};
    var slotExtras = {};
    var overrides = {};
    SLOTS.forEach(function (sk) {
      var s = p.slots[sk] || {};
      var sb = ev.slotBreakdown[sk] || {};
      equipped[sk] = s.itemId || null;
      slotEnabled[sk] = s.enabled !== false;
      var exAcc = Math.round((sb.abilStats && sb.abilStats.acc || 0) + (sb.optStats && sb.optStats.acc || 0));
      if (exAcc !== 0) slotExtras[sk] = { extraAcc: exAcc };
      var totalSlotCrit = Math.round((Number(s.baseCrit) || 0) + (sb.abilStats && sb.abilStats.crit || 0) + (sb.optStats && sb.optStats.crit || 0));
      if (s.itemId || Number(s.baseAcc) > 0 || totalSlotCrit > 0) {
        overrides[sk] = { acc: Math.round(Number(s.baseAcc) || 0), crit: totalSlotCrit };
      }
    });
    calc.equipped = equipped;
    calc.slotEnabled = slotEnabled;
    calc.slotExtras = slotExtras;
    calc.overrides = overrides;''',
        '''    calc.calcType = CALC_TYPE_LABEL_BY_ID[p.calcType] || "찌르기";
    calc.dexMode = "direct";
    var targetStatMode = calc.statMode || (calc.useMaxStats ? "practical" : "base");
    calc.statMode = targetStatMode;
    calc.useMaxStats = targetStatMode !== "base";
    calc.dopedDex = Math.max(0, Math.round(ev.effStats.DEX));
    calc.dopedAgi = Math.max(0, Math.round(ev.effStats.AGI));
    calc.baseDex = Math.max(0, Math.round(p.stats.DEX));
    calc.bonusAcc = Math.round((Number(p.statBuffs.accFlat) || 0) + (ev.petTotals.acc || 0));
    calc.bonusCrit = Math.round((Number(p.statBuffs.critFlat) || 0) + (ev.petTotals.crit || 0));
    calc.bonusFinalCrit = 0;
    calc.bonuses = {
      excavation: Boolean(p.inner.excavation),
      avatarTitle: false,
      optionBuff: false
    };
    calc.accRows = {
      relic: { enabled: true, baseAcc: Math.round(Number(p.inner.relicAcc) || 0), abilityAcc: Math.round(Number(p.inner.relicAbilAcc) || 0) },
      title: { enabled: true, id: p.inner.titleId || "none" },
      avatar: { enabled: true, acc: Math.round(Number(p.inner.avatarAcc) || 0), crit: Math.round(Number(p.inner.avatarCrit) || 0) },
      etc: { acc: Math.round(Number(p.inner.extraAcc) || 0), crit: Math.round(Number(p.inner.extraCrit) || 0) }
    };

    var equipped = {};
    var slotEnabled = {};
    var slotExtras = {};
    var overrides = {};
    SLOTS.forEach(function (sk) {
      var s = p.slots[sk] || {};
      var sb = ev.slotBreakdown[sk] || {};
      var itemObj = s.itemId ? getItemById(s.itemId) : null;
      equipped[sk] = s.itemId || null;
      slotEnabled[sk] = s.enabled !== false;
      var exAcc = Math.round((sb.abilStats && sb.abilStats.acc || 0) + (sb.optStats && sb.optStats.acc || 0));
      if (exAcc !== 0) slotExtras[sk] = { extraAcc: exAcc };
      var slotAcc = Math.round(Number(s.baseAcc) || 0);
      var totalSlotCrit = Math.round((Number(s.baseCrit) || 0) + (sb.abilStats && sb.abilStats.crit || 0) + (sb.optStats && sb.optStats.crit || 0));
      var autoAcc = (global.TWCalc && typeof global.TWCalc.getSlotStatDisplay === "function")
        ? Math.round(global.TWCalc.getSlotStatDisplay(itemObj, sk, "명중", targetStatMode))
        : 0;
      var autoCrit = (global.TWCalc && typeof global.TWCalc.getSlotStatDisplay === "function")
        ? Math.round(global.TWCalc.getSlotStatDisplay(itemObj, sk, "크리티컬", targetStatMode))
        : 0;
      var accDiff = slotAcc !== autoAcc;
      var critDiff = totalSlotCrit !== autoCrit;
      if (accDiff || critDiff) {
        overrides[sk] = { acc: accDiff ? slotAcc : null, crit: critDiff ? totalSlotCrit : null };
      }
    });
    calc.equipped = equipped;
    calc.slotEnabled = slotEnabled;
    calc.slotExtras = slotExtras;
    calc.overrides = overrides;''',
        "build.pushToHitCalc",
    )

    # 11) pushToDamageCalc: sync pet primaryStat + capped 45% finalPct + optTotals.addPct
    src = replace_exact(
        src,
        '''    dp.extra = {
      atk: Math.round((ev.mults.atkPct - (ev.buffLimits.passiveAndPartyAtk || 0)) * 100) / 100,
      series: Number(p.extra.series) || 0,
      add: Number(p.extra.add) || 0,
      siena: Number(p.extra.siena) || 0,
      crit: Math.round(((Number(p.extra.crit) || 0) + (ev.optTotals.critDmgPct || 0)) * 100) / 100,
      final: Math.round(((Number(p.extra.final) || 0) + (Number(p.inner.coreFinalPct) || 0) + (ev.optTotals.finalPct || 0)) * 100) / 100,
      taken: Number(p.extra.taken) || 0,
      statRed: Number(p.extra.statRed) || 0
    };
    var km = ev.keyMap;
    SLOTS.forEach(function (sk) {
      var s = p.slots[sk] || {};
      var sb = ev.slotBreakdown[sk] || {};
      dp.slots[sk] = {
        enabled: s.enabled !== false,
        itemId: s.itemId || "",
        polished: Boolean(s.polished),
        baseP: Math.round(Number(s.baseP) || 0),
        enchP: Math.round(Number(s.enchP) || 0),
        baseS: Math.round(Number(s.baseS) || 0),
        enchS: Math.round(Number(s.enchS) || 0),
        abilP: Math.round(((sb.abilStats && sb.abilStats[km.pKey]) || 0) + ((sb.optStats && sb.optStats.primaryStat) || 0)),
        sienaPct: Number(s.sienaPct) || 0
      };
    });''',
        '''    var pFinalOnly = Math.max(0, ev.buffLimits.final.raw - (Number(p.inner.coreFinalPct) || 0) - (ev.optTotals.finalPct || 0) - (Number(p.extra.final) || 0));
    dp.extra = {
      atk: Math.round((ev.mults.atkPct - (ev.buffLimits.passiveAndPartyAtk || 0)) * 100) / 100,
      series: Number(p.extra.series) || 0,
      add: Math.round(((Number(p.extra.add) || 0) + (ev.optTotals.addPct || 0)) * 100) / 100,
      siena: Number(p.extra.siena) || 0,
      crit: Math.round(((Number(p.extra.crit) || 0) + (ev.optTotals.critDmgPct || 0)) * 100) / 100,
      final: Math.round((ev.mults.finalPct - pFinalOnly) * 100) / 100,
      taken: Number(p.extra.taken) || 0,
      statRed: Number(p.extra.statRed) || 0
    };
    var km = ev.keyMap;
    SLOTS.forEach(function (sk) {
      var s = p.slots[sk] || {};
      var sb = ev.slotBreakdown[sk] || {};
      dp.slots[sk] = {
        enabled: s.enabled !== false,
        itemId: s.itemId || "",
        polished: Boolean(s.polished),
        baseP: Math.round(Number(s.baseP) || 0),
        enchP: Math.round(Number(s.enchP) || 0),
        baseS: Math.round(Number(s.baseS) || 0),
        enchS: Math.round(Number(s.enchS) || 0),
        abilP: Math.round(((sb.abilStats && sb.abilStats[km.pKey]) || 0) + ((sb.optStats && sb.optStats.primaryStat) || 0) + ((sb.optStats && sb.optStats[km.pKey]) || 0)),
        sienaPct: Number(s.sienaPct) || 0
      };
    });
    var petP = Math.round(ev.petTotals.primaryStat || 0);
    if (petP !== 0) {
      var hostSlot = dp.slots["효과"] && dp.slots["효과"].enabled ? "효과" : "아티팩트";
      dp.slots[hostSlot].abilP = (dp.slots[hostSlot].abilP || 0) + petP;
    }''',
        "build.pushToDamageCalc",
    )

    # 12) renderLoadoutView: filter ability dropdown by slot + prevent duplicate selection + dynamic option count
    src = replace_exact(
        src,
        '''      var abilSelectHtml = [0, 1].map(function (idx) {
        var cur = (s.abilities && s.abilities[idx]) || { id: "", addIdx: -1, addVal: 0 };
        var curAb = getAbilityById(cur.id);
        var abOpts = '<option value="">어빌리티 ' + (idx + 1) + " 없음</option>" + groups.slice(1).map(function (g) {
          var gAbs = _abilities.filter(function (a) { return a && a.group === g; });
          return '<optgroup label="' + esc(g) + '">' + gAbs.map(function (a) {
            return '<option value="' + esc(a.id) + '"' + (a.id === cur.id ? " selected" : "") + ">" + esc(a.name) + "</option>";
          }).join("") + "</optgroup>";
        }).join("");''',
        '''      var slotAllowedAbilities = _abilities.filter(function (a) { return isAbilityAllowedForSlot(a, sk); });
      var abilSelectHtml = [0, 1].map(function (idx) {
        var cur = (s.abilities && s.abilities[idx]) || { id: "", addIdx: -1, addVal: 0 };
        var other = (s.abilities && s.abilities[idx === 0 ? 1 : 0]) || { id: "" };
        var otherId = other.id || "";
        var curAb = getAbilityById(cur.id);
        var emptyAbLabel = slotAllowedAbilities.length === 0
          ? ("어빌리티 " + (idx + 1) + " (해당 부위 없음)")
          : ("어빌리티 " + (idx + 1) + " 없음");
        var abOpts = '<option value="">' + emptyAbLabel + "</option>" + groups.slice(1).map(function (g) {
          var gAbs = slotAllowedAbilities.filter(function (a) {
            if (a.group !== g) return false;
            if (otherId && a.id === otherId && a.id !== cur.id) return false;
            return true;
          });
          if (!gAbs.length) return "";
          return '<optgroup label="' + esc(g) + '">' + gAbs.map(function (a) {
            return '<option value="' + esc(a.id) + '"' + (a.id === cur.id ? " selected" : "") + ">" + esc(a.name) + "</option>";
          }).join("") + "</optgroup>";
        }).join("");''',
        "build.renderLoadoutView.abilDropdown",
    )

    src = replace_exact(
        src,
        '<h3>2. 10부위 장비 · 한계작 · 어빌리티(71종) · 부가옵션(36종)</h3>',
        '<h3>2. 10부위 장비 · 한계작 · 어빌리티(' + "' + _abilities.length + '" + '종) · 부가옵션(' + "' + _options.length + '" + '종)</h3>',
        "build.renderLoadoutView.dynamicCounts",
    )

    # 13) bindEvents: CSP capture-phase image error fallback + duplicate ability guard
    src = replace_exact(
        src,
        '''    if (_bound || !$("buildWorkspace")) return;
    _bound = true;

    $("buildWorkspace").addEventListener("click", function (e) {''',
        '''    if (_bound || !$("buildWorkspace")) return;
    _bound = true;

    $("buildWorkspace").addEventListener("error", function (e) {
      if (e.target && e.target.tagName === "IMG" && e.target.parentElement) {
        e.target.parentElement.classList.add("is-fb");
      }
    }, true);

    $("buildWorkspace").addEventListener("click", function (e) {''',
        "build.bindEvents.cspError",
    )

    src = replace_exact(
        src,
        '''        var targetAb = p.slots[ask].abilities[aIdx];
        if (af === "id") {
          targetAb.id = el.value;
          targetAb.addIdx = -1;
          targetAb.addVal = 0;''',
        '''        var targetAb = p.slots[ask].abilities[aIdx];
        var otherAb = p.slots[ask].abilities[aIdx === 0 ? 1 : 0];
        if (af === "id") {
          if (el.value && otherAb && otherAb.id === el.value) {
            _callbacks.onToast("같은 부위에 동일한 어빌리티를 중복 장착할 수 없습니다.", "warn");
            render();
            return;
          }
          targetAb.id = el.value;
          targetAb.addIdx = -1;
          targetAb.addVal = 0;''',
        "build.bindEvents.dupAbilityGuard",
    )

    # Expose isAbilityAllowedForSlot on TWBuild
    src = replace_exact(
        src,
        '    parseOptionMeta: parseOptionMeta\n  };',
        '    isAbilityAllowedForSlot: isAbilityAllowedForSlot,\n    parseOptionMeta: parseOptionMeta\n  };',
        "build.exports",
    )

    BUILD_JS.write_text(src, encoding="utf-8")
    print("OK: js/my-build.js patched")


def patch_formulas_md() -> None:
    if not FORMULAS_MD.exists():
        print("INFO: CALC_FORMULAS.md 없음 (스킵)")
        return
    txt = FORMULAS_MD.read_text(encoding="utf-8")
    marker = "## Step 3 수식 정합성 보완 (2026.12)"
    if marker in txt:
        print("OK: CALC_FORMULAS.md 이미 Step 3 섹션 포함")
        return
    addition = (
        "\n\n---\n\n"
        f"{marker}\n\n"
        "- **#1 명중·크리티컬 한계작 3단계 (`statMode`):**\n"
        "  - `base`: 전 부위 `baseStats` (노작 기본 최대치)\n"
        "  - `practical` *(기본 권장)*: 5셋(투구·머리·몸·손·다리)·일반 손목·아티팩트는 `maxStats`, 무기·갑옷·이솔렛 서브검의 비주력 `명중`/`크리티컬`은 `baseStats` 유지 (아퀼 무기 280 > 세크리드 무기 130 역전 방지)\n"
        "  - `max`: 전 부위 전 스탯 `maxStats` 이론 상한\n"
        "- **최종 크리티컬 공식 (`×3` / `×1` 분리):**\n"
        "  - `최종 크리티컬 = (도핑 AGI × 2) + ((장비·내실·스탯 크리) × 3) + (최종 크리 고정 보정 × 1)`\n"
        "  - `BONUS_PRESETS`의 `발굴지 비석`은 `critScale: \"final\"` (`×1`), `아바타·칭호·룬` 및 `부가옵션·어빌`은 `critScale: \"stat\"` (`×3`)으로 분리 적용\n"
        "- **마법 베기 (`MBLADE`) 타입 계수:** `primaryKey: 베기 (equipW1 4.2, HACK statW1 1.4)` + `secondaryKey: 마법공격 (equipW2 4.2, INT statW2 1.4)`\n"
    )
    FORMULAS_MD.write_text(txt + addition, encoding="utf-8")
    print("OK: CALC_FORMULAS.md updated")


def run_node_verifications() -> None:
    node_bin = shutil.which("node")
    if not node_bin:
        print("INFO: node 미설치 -> 자동 검증 스킵 (브라우저 콘솔에서 확인하세요)")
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
  "js/state.js",
  "js/calc.js",
  "js/my-build.js"
]) {
  const full = path.join(root, rel);
  vm.runInNewContext(fs.readFileSync(full, "utf8"), sandbox, { filename: rel });
}

const items = sandbox.TW_FALLBACK_DATA.items;
const abilities = sandbox.TW_FALLBACK_DATA.abilities;
const options = sandbox.TW_FALLBACK_DATA.options;
sandbox.TWState.load([]);
sandbox.TWCalc.init({ items, hitData: sandbox.TW_FALLBACK_DATA.calcHit });
sandbox.TWBuild.init({ items, abilities, options, damageData: sandbox.TW_FALLBACK_DATA.calcDamage, hitData: sandbox.TW_FALLBACK_DATA.calcHit });

// [검증 A] 아퀼루스 대거 vs 세크리드 대거 (practical 모드 명중)
const aquilusDagger = items.find((i) => i.id === "ext_item_1");
const sacredDagger = items.find((i) => i.id === "ext_item_94");
const aqAcc = sandbox.TWCalc.getSlotStatDisplay(aquilusDagger, "무기", "명중", "practical");
const scAcc = sandbox.TWCalc.getSlotStatDisplay(sacredDagger, "무기", "명중", "practical");

// [검증 B] 다리(신발) 어빌리티 효율 순위 — 다리 어빌리티만 노출 여부
const b = sandbox.TWState.getBuildState();
const p = b.presets["1"];
const legRank = sandbox.TWBuild.rankAbilitiesForSlot(p, "다리", 0, {});
const legSlots = Array.from(new Set(legRank.rows.map((r) => r.ability.slot)));

// [검증 C] MR(마방) 계열 주스탯 한계작 시 상단 KPI 마방 증가 확인
const mrPreset = sandbox.TWState.createDefaultBuildPreset("MR 테스트", "티치엘");
mrPreset.calcType = "MR";
const abyssRod = items.find((i) => i.id === "ext_item_36");
const mrTypeCfg = sandbox.TW_FALLBACK_DATA.calcDamage.calcTypes.find((t) => t.id === "MR");
sandbox.TWBuild.applyItemToBuildSlot(mrPreset.slots["무기"], abyssRod, mrTypeCfg, "none");
const evMrNone = sandbox.TWBuild.evaluateBuild(mrPreset);
sandbox.TWBuild.applyItemToBuildSlot(mrPreset.slots["무기"], abyssRod, mrTypeCfg, "primary_max");
const evMrMax = sandbox.TWBuild.evaluateBuild(mrPreset);

// [검증 D] pushToHitCalc() 직후 양쪽 최종 명중·크리 1의 자리 일치
const testP = b.presets["1"];
testP.character = "나야트레이";
testP.calcType = "STAB";
const stabCfg = sandbox.TW_FALLBACK_DATA.calcDamage.calcTypes.find((t) => t.id === "STAB");
sandbox.TWBuild.applyItemToBuildSlot(testP.slots["무기"], sacredDagger, stabCfg, "primary_max");
sandbox.TWBuild.applyItemToBuildSlot(testP.slots["손"], items.find((i) => i.id === "abyss_hand"), stabCfg, "acc_crit_max");
testP.inner.excavation = true;
sandbox.TWState.saveBuildState(b);
const evBefore = sandbox.TWBuild.evaluateBuild(testP);
sandbox.TWBuild.pushToHitCalc();
const hitAfter = sandbox.TWCalc.calculateSummary();

// [검증 E] 공식 옵션 파서 테스트 (손목 페널티 & 손 명중+회피)
const penOpt = options.find((o) => o.text.includes("피해 저항이 20~25% 감소"));
const penParsed = penOpt ? sandbox.TWBuild.parseOptionMeta(penOpt) : null;

console.log(JSON.stringify({
  A_daggerAccPractical: { aquilus: aqAcc, sacred: scAcc, ok: scAcc > aqAcc },
  B_legAbilityRank: { count: legRank.rows.length, uniqueSlots: legSlots, ok: legRank.rows.length === 4 && legSlots.join(",") === "다리" },
  C_mrKpi: { noneMr: evMrNone.totals.mr, primaryMaxMr: evMrMax.totals.mr, diff: evMrMax.totals.mr - evMrNone.totals.mr, ok: evMrMax.totals.mr > evMrNone.totals.mr },
  D_pushToHitSync: {
    buildAcc: evBefore.totals.acc, calcAcc: hitAfter.totalAcc,
    buildCrit: evBefore.totals.crit, calcCrit: hitAfter.totalCrit,
    ok: evBefore.totals.acc === hitAfter.totalAcc && evBefore.totals.crit === hitAfter.totalCrit
  },
  E_optionPenaltyParser: penParsed ? penParsed.effects : "not_found"
}, null, 2));
'''
    res = subprocess.run([node_bin, "-e", verify_js, str(ROOT)], capture_output=True, text=True)
    if res.returncode != 0:
        print("VERIFY ERROR:", res.stderr, file=sys.stderr)
        sys.exit(1)
    print("\n=== 자동 검증 결과 (A~E) ===")
    print(res.stdout.strip())


def main() -> int:
    try:
        patch_state_js()
        patch_calc_js()
        patch_my_build_js()
        patch_formulas_md()
        run_node_verifications()
    except Exception as exc:
        print(f"ERROR: {exc}", file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
