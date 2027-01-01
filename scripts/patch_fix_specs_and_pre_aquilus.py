#!/usr/bin/env python3
"""Hotfix:
1. 19-character in-game build specs (e.g. 아나이스 -> 파정 / 비호 / 마법인형(곰), 이솔렛 -> 티엘라 / 찬트, 조슈아 -> 방출 / 강화, 티치엘 -> 백마법 / 흑마법 / 전투)
2. Fix 아나이스(셉터/핸드벨) & 로아미니(토템) weapon swap in char-rules.js & avatar-sim-manifest.json
3. Add pre-Aquilus progression gear (칼라그 8 / 인퍼널 8 / 아카드 1 / 페어리 피타 +7 60작 1) + expose 이벤트/지원 & pre-Aquilus tiers in items-db.js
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


def write_char_rules_js() -> None:
    p = ROOT / "js" / "char-rules.js"
    code = r'''/* TalesWeaver DB - Unified 19-Character In-Game Build Specs, Attack Styles & Equipment Filter Rules
 * Single source of truth (window.TWCharRules) shared by state, profile-manager, items-db, calc, and my-build.
 * Build-free ES5 global script compatible with file:// and static hosting.
 */
(function (global) {
  "use strict";

  var STYLE_META = {
    STAB: { id: "STAB", label: "찌르기", shortLabel: "찌르기", hitLabel: "찌르기", armorPrefix: "매서운" },
    HACK: { id: "HACK", label: "베기", shortLabel: "베기", hitLabel: "베기", armorPrefix: "예리한" },
    PHYSICAL_HYBRID: { id: "PHYSICAL_HYBRID", label: "물리 복합", shortLabel: "물복", hitLabel: "물리 복합", armorPrefix: "매서운" },
    MBLADE: { id: "MBLADE", label: "마법 베기", shortLabel: "마검", hitLabel: "마법 베기", armorPrefix: "예리한" },
    MATK: { id: "MATK", label: "마법 공격", shortLabel: "마공", hitLabel: "마법 공격", armorPrefix: "총명한" },
    MR: { id: "MR", label: "마법 방어", shortLabel: "마방", hitLabel: "마법 방어", armorPrefix: "총명한" }
  };

  var CHAR_RULES = {
    "루시안": {
      styles: ["PHYSICAL_HYBRID", "STAB", "HACK"],
      specs: [
        { id: "lucian_hybrid", label: "물리 복합 (장검 · 물복)", shortLabel: "장검·물복", calcType: "PHYSICAL_HYBRID", weapons: ["장검"] },
        { id: "lucian_stab", label: "찌르기 (세검 · 찌르기)", shortLabel: "세검·찌르기", calcType: "STAB", weapons: ["세검"] },
        { id: "lucian_hack", label: "베기 (평도 · 베기)", shortLabel: "평도·베기", calcType: "HACK", weapons: ["평도"] }
      ],
      weaponsByStyle: { PHYSICAL_HYBRID: ["장검"], STAB: ["세검"], HACK: ["평도"] },
      wrists: ["방패", "리스트", "밴드", "암릿"],
      armors: ["아머", "메일", "슈츠"]
    },
    "보리스": {
      styles: ["MBLADE", "PHYSICAL_HYBRID", "HACK"],
      specs: [
        { id: "boris_mblade", label: "마검사 (대검 · 마검)", shortLabel: "마검", calcType: "MBLADE", weapons: ["대검"] },
        { id: "boris_hybrid", label: "물리 복합 (태도 · 물복)", shortLabel: "태도·물복", calcType: "PHYSICAL_HYBRID", weapons: ["태도"] },
        { id: "boris_hack", label: "베기 (평도 · 베기)", shortLabel: "평도·베기", calcType: "HACK", weapons: ["평도"] }
      ],
      weaponsByStyle: { MBLADE: ["대검"], PHYSICAL_HYBRID: ["태도"], HACK: ["평도"] },
      wrists: ["리스트", "암릿", "밴드"],
      armors: ["아머", "메일", "마법갑옷"]
    },
    "막시민": {
      styles: ["MBLADE", "PHYSICAL_HYBRID", "HACK"],
      specs: [
        { id: "maximin_mblade", label: "마검사 (대검 · 마검)", shortLabel: "마검", calcType: "MBLADE", weapons: ["대검"] },
        { id: "maximin_hybrid", label: "물리 복합 (태도 · 물복)", shortLabel: "태도·물복", calcType: "PHYSICAL_HYBRID", weapons: ["태도"] },
        { id: "maximin_hack", label: "베기 (평도 · 베기)", shortLabel: "평도·베기", calcType: "HACK", weapons: ["평도"] }
      ],
      weaponsByStyle: { MBLADE: ["대검"], PHYSICAL_HYBRID: ["태도"], HACK: ["평도"] },
      wrists: ["리스트", "암릿", "밴드"],
      armors: ["아머", "메일", "슈츠", "마법갑옷"]
    },
    "시벨린": {
      styles: ["STAB", "PHYSICAL_HYBRID"],
      specs: [
        { id: "sivelin_spear", label: "창 (찌르기)", shortLabel: "창·찌르기", calcType: "STAB", weapons: ["창"] },
        { id: "sivelin_stick", label: "봉 (물리 복합)", shortLabel: "봉·물복", calcType: "PHYSICAL_HYBRID", weapons: ["봉"] }
      ],
      weaponsByStyle: { STAB: ["창"], PHYSICAL_HYBRID: ["봉"] },
      wrists: ["리스트", "암릿", "밴드"],
      armors: ["아머", "메일"]
    },
    "조슈아": {
      styles: ["MATK", "STAB"],
      specs: [
        { id: "joshua_release", label: "방출 (완드 · 마공)", shortLabel: "방출", calcType: "MATK", weapons: ["완드"] },
        { id: "joshua_enhance", label: "강화 (스몰소드 · 찌르기)", shortLabel: "강화", calcType: "STAB", weapons: ["스몰소드"] }
      ],
      weaponsByStyle: { MATK: ["완드"], STAB: ["스몰소드"] },
      wrists: ["암릿", "스펠북", "수정구", "밴드"],
      armors: ["슈츠", "로브", "마법갑옷"]
    },
    "란지에": {
      styles: ["MATK", "STAB"],
      specs: [
        { id: "ranzie_magic", label: "마법총 (마공)", shortLabel: "마총", calcType: "MATK", weapons: ["마법총"], wrists: ["마법탄창", "밴드", "암릿"] },
        { id: "ranzie_phys", label: "물리총 (찌르기)", shortLabel: "물총", calcType: "STAB", weapons: ["물리총"], wrists: ["물리탄창", "밴드", "리스트"] }
      ],
      weaponsByStyle: { MATK: ["마법총"], STAB: ["물리총"] },
      wristsByStyle: {
        STAB: ["물리탄창", "밴드", "리스트"],
        MATK: ["마법탄창", "밴드", "암릿"]
      },
      armors: ["슈츠", "로브"]
    },
    "이자크": {
      styles: ["HACK", "STAB"],
      specs: [
        { id: "isaac_kara", label: "카라 (베기)", shortLabel: "카라", calcType: "HACK", weapons: ["카라"] },
        { id: "isaac_claw", label: "클로 (찌르기)", shortLabel: "클로", calcType: "STAB", weapons: ["클로"] }
      ],
      weaponsByStyle: { HACK: ["카라"], STAB: ["클로"] },
      wrists: ["리스트", "암릿", "밴드"],
      armors: ["아머", "메일", "슈츠"]
    },
    "밀라": {
      styles: ["HACK", "PHYSICAL_HYBRID"],
      specs: [
        { id: "mila_whip", label: "채찍 (베기)", shortLabel: "채찍", calcType: "HACK", weapons: ["채찍"] },
        { id: "mila_flail", label: "플레일 (물리 복합)", shortLabel: "플레일", calcType: "PHYSICAL_HYBRID", weapons: ["플레일"] }
      ],
      weaponsByStyle: { HACK: ["채찍"], PHYSICAL_HYBRID: ["플레일"] },
      wrists: ["리스트", "밴드", "암릿"],
      armors: ["아머", "메일", "슈츠"]
    },
    "티치엘": {
      styles: ["MR", "MATK", "PHYSICAL_HYBRID"],
      specs: [
        { id: "tichiel_white", label: "백마법 (로드 · 마방)", shortLabel: "백마법", calcType: "MR", weapons: ["로드"] },
        { id: "tichiel_black", label: "흑마법 (스태프 · 마공)", shortLabel: "흑마법", calcType: "MATK", weapons: ["스태프"] },
        { id: "tichiel_battle", label: "전투 (메이스 · 물복)", shortLabel: "전투", calcType: "PHYSICAL_HYBRID", weapons: ["메이스"] }
      ],
      weaponsByStyle: { MR: ["로드"], MATK: ["스태프"], PHYSICAL_HYBRID: ["메이스"] },
      wrists: ["수정구", "스펠북", "암릿", "밴드"],
      armors: ["로브", "슈츠", "마법갑옷"]
    },
    "이스핀": {
      styles: ["STAB", "PHYSICAL_HYBRID", "HACK"],
      specs: [
        { id: "ispin_stab", label: "찌르기 (세검 · 찌르기)", shortLabel: "세검·찌르기", calcType: "STAB", weapons: ["세검"] },
        { id: "ispin_hybrid", label: "물리 복합 (장검 · 물복)", shortLabel: "장검·물복", calcType: "PHYSICAL_HYBRID", weapons: ["장검"] },
        { id: "ispin_hack", label: "베기 (평도 · 베기)", shortLabel: "평도·베기", calcType: "HACK", weapons: ["평도"] }
      ],
      weaponsByStyle: { STAB: ["세검"], PHYSICAL_HYBRID: ["장검"], HACK: ["평도"] },
      wrists: ["방패", "리스트", "밴드", "암릿"],
      armors: ["아머", "메일", "슈츠"]
    },
    "나야트레이": {
      styles: ["STAB", "PHYSICAL_HYBRID", "HACK"],
      specs: [
        { id: "naya_dagger", label: "단검 (찌르기)", shortLabel: "단검", calcType: "STAB", weapons: ["단검"] },
        { id: "naya_knife", label: "단도 (물리 복합)", shortLabel: "단도", calcType: "PHYSICAL_HYBRID", weapons: ["단도"] },
        { id: "naya_axe", label: "도끼 (베기)", shortLabel: "도끼", calcType: "HACK", weapons: ["도끼"] }
      ],
      weaponsByStyle: { STAB: ["단검"], PHYSICAL_HYBRID: ["단도"], HACK: ["도끼"] },
      wrists: ["리스트", "암릿", "밴드"],
      armors: ["슈츠", "메일", "아머"]
    },
    "아나이스": {
      styles: ["MATK", "MR"],
      specs: [
        { id: "anais_dest", label: "파괴정령 (파정 · 셉터 · 마공)", shortLabel: "파정", calcType: "MATK", weapons: ["셉터"] },
        { id: "anais_guard", label: "비호정령 (비호 · 핸드벨 · 마방)", shortLabel: "비호", calcType: "MR", weapons: ["핸드벨"] },
        { id: "anais_doll", label: "마법인형 (곰 · 셉터 · 마공)", shortLabel: "마법인형(곰)", calcType: "MATK", weapons: ["셉터"] }
      ],
      weaponsByStyle: { MATK: ["셉터"], MR: ["핸드벨"] },
      wrists: ["수정구", "스펠북", "암릿", "밴드"],
      armors: ["로브", "슈츠", "마법갑옷"]
    },
    "이솔렛": {
      styles: ["HACK", "MR"],
      specs: [
        { id: "isolet_tiela", label: "티엘라 (물리검 · 베기)", shortLabel: "티엘라", calcType: "HACK", weapons: ["물리검"], wrists: ["물리검(sub)"] },
        { id: "isolet_chant", label: "찬트 (마법검 · 마방)", shortLabel: "찬트", calcType: "MR", weapons: ["마법검"], wrists: ["마법검(sub)"] }
      ],
      weaponsByStyle: { HACK: ["물리검"], MR: ["마법검"] },
      wristsByStyle: {
        HACK: ["물리검(sub)"],
        MR: ["마법검(sub)"]
      },
      armors: ["아머", "메일", "슈츠", "마법갑옷"]
    },
    "클로에": {
      styles: ["MATK"],
      specs: [
        { id: "chloe_elem", label: "속성마법 (스태프 · 마공)", shortLabel: "속성마법", calcType: "MATK", weapons: ["스태프", "로드"] }
      ],
      weaponsByStyle: { MATK: ["스태프", "로드"] },
      wrists: ["스펠북", "수정구", "암릿", "밴드"],
      armors: ["로브", "마법갑옷"]
    },
    "벤야": {
      styles: ["MR", "HACK"],
      specs: [
        { id: "benya_hammer", label: "해머 (마방)", shortLabel: "해머", calcType: "MR", weapons: ["해머"] },
        { id: "benya_scythe", label: "사이드 (베기)", shortLabel: "사이드", calcType: "HACK", weapons: ["사이드"] }
      ],
      weaponsByStyle: { MR: ["해머"], HACK: ["사이드"] },
      wrists: ["수정구", "스펠북", "암릿", "밴드"],
      armors: ["로브", "아머", "메일", "마법갑옷"]
    },
    "로아미니": {
      styles: ["MATK"],
      specs: [
        { id: "roamini_curse", label: "주술 (토템 · 마공)", shortLabel: "토템·마공", calcType: "MATK", weapons: ["토템"] }
      ],
      weaponsByStyle: { MATK: ["토템"] },
      wrists: ["수정구", "스펠북", "암릿", "밴드"],
      armors: ["로브", "슈츠", "마법갑옷"]
    },
    "녹턴": {
      styles: ["STAB"],
      specs: [
        { id: "nocturne_launcher", label: "핸드런처 (찌르기)", shortLabel: "런처·찌르기", calcType: "STAB", weapons: ["핸드런처"] }
      ],
      weaponsByStyle: { STAB: ["핸드런처"] },
      wrists: ["리스트", "암릿", "밴드"],
      armors: ["아머", "메일", "슈츠", "마법갑옷"]
    },
    "리체": {
      styles: ["HACK"],
      specs: [
        { id: "liche_anarose", label: "아나로즈 (아밍소드 · 베기)", shortLabel: "아나로즈", calcType: "HACK", weapons: ["아밍소드"] },
        { id: "liche_evil", label: "악의 무구 (아밍소드 · 베기)", shortLabel: "악의무구", calcType: "HACK", weapons: ["아밍소드"] }
      ],
      weaponsByStyle: { HACK: ["아밍소드"] },
      wrists: ["펜듈럼", "리스트", "암릿", "밴드"],
      armors: ["슈츠", "로브", "마법갑옷"]
    },
    "예프넨": {
      styles: ["HACK"],
      specs: [
        { id: "yevgnen_sword", label: "소드셰이프 (베기)", shortLabel: "소드셰이프", calcType: "HACK", weapons: ["소드셰이프"] }
      ],
      weaponsByStyle: { HACK: ["소드셰이프"] },
      wrists: ["리스트", "암릿", "밴드", "수정구"],
      armors: ["아머", "메일", "슈츠", "마법갑옷"]
    }
  };

  var SPECIFIC_ARTIFACT_SUBTYPES = ["찌르기", "베기", "물리 복합", "마법 베기", "마법공격", "마법방어(신성)"];
  var ARTIFACT_BY_STYLE = {
    STAB: ["찌르기"],
    HACK: ["베기"],
    PHYSICAL_HYBRID: ["물리 복합"],
    MBLADE: ["마법 베기"],
    MATK: ["마법공격"],
    MR: ["마법방어(신성)"]
  };
  var COMMON_SLOTS = ["투구", "머리", "몸", "손", "다리", "효과"];

  function uniqueList(arr) {
    var out = [];
    for (var i = 0; i < arr.length; i++) {
      if (arr[i] && out.indexOf(arr[i]) < 0) out.push(arr[i]);
    }
    return out;
  }

  function getRule(job) {
    return (job && CHAR_RULES[job]) || null;
  }

  function getAllowedStyles(job) {
    var rule = getRule(job);
    if (!rule) return ["STAB", "HACK", "PHYSICAL_HYBRID", "MBLADE", "MATK", "MR"];
    return rule.styles.slice();
  }

  function getDefaultStyle(job) {
    var rule = getRule(job);
    return rule && rule.styles.length ? rule.styles[0] : "STAB";
  }

  function isValidStyle(job, style) {
    if (!style || !STYLE_META[style]) return false;
    var rule = getRule(job);
    if (!rule) return true;
    return rule.styles.indexOf(style) >= 0;
  }

  function resolveStyle(job, style) {
    if (!job || job === "미지정" || !getRule(job)) {
      return (style && STYLE_META[style]) ? style : "STAB";
    }
    return isValidStyle(job, style) ? style : getDefaultStyle(job);
  }

  function getSpecsForJob(job) {
    var rule = getRule(job);
    if (rule && Array.isArray(rule.specs) && rule.specs.length) {
      return rule.specs.slice();
    }
    return Object.keys(STYLE_META).map(function (k) {
      var m = STYLE_META[k];
      return { id: k, label: m.label + " (" + m.id + ")", shortLabel: m.shortLabel, calcType: m.id, weapons: [] };
    });
  }

  function getDefaultSpec(job) {
    var specs = getSpecsForJob(job);
    return specs[0] || { id: "STAB", label: "찌르기", shortLabel: "찌르기", calcType: "STAB", weapons: [] };
  }

  function resolveSpec(job, specId, fallbackCalcType) {
    var specs = getSpecsForJob(job);
    if (specId) {
      for (var i = 0; i < specs.length; i++) {
        if (specs[i].id === specId) return specs[i];
      }
    }
    if (fallbackCalcType) {
      for (var j = 0; j < specs.length; j++) {
        if (specs[j].calcType === fallbackCalcType) return specs[j];
      }
    }
    return specs[0];
  }

  function getSpecShortLabel(job, specId, fallbackCalcType) {
    if (!job || job === "미지정" || !getRule(job)) {
      return getStyleMeta(fallbackCalcType || specId).shortLabel;
    }
    var sp = resolveSpec(job, specId, fallbackCalcType);
    return sp ? sp.shortLabel : getStyleMeta(fallbackCalcType).shortLabel;
  }

  function getSpecLabel(job, specId, fallbackCalcType) {
    if (!job || job === "미지정" || !getRule(job)) {
      return getStyleMeta(fallbackCalcType || specId).label;
    }
    var sp = resolveSpec(job, specId, fallbackCalcType);
    return sp ? sp.label : getStyleMeta(fallbackCalcType).label;
  }

  function getStyleMeta(style) {
    return STYLE_META[style] || STYLE_META.STAB;
  }

  function getHitCalcLabel(style) {
    return getStyleMeta(style).hitLabel;
  }

  function getWeaponsForStyle(job, style) {
    var rule = getRule(job);
    if (!rule) return [];
    var st = resolveStyle(job, style);
    return (rule.weaponsByStyle && rule.weaponsByStyle[st]) ? rule.weaponsByStyle[st].slice() : [];
  }

  function getAllWeapons(job) {
    var rule = getRule(job);
    if (!rule || !rule.weaponsByStyle) return [];
    var all = [];
    Object.keys(rule.weaponsByStyle).forEach(function (k) {
      all = all.concat(rule.weaponsByStyle[k] || []);
    });
    return uniqueList(all);
  }

  function getWristsForStyle(job, style) {
    var rule = getRule(job);
    if (!rule) return [];
    if (rule.wristsByStyle) {
      var st = resolveStyle(job, style);
      return (rule.wristsByStyle[st] || []).slice();
    }
    return (rule.wrists || []).slice();
  }

  function getAllWrists(job) {
    var rule = getRule(job);
    if (!rule) return [];
    if (rule.wristsByStyle) {
      var all = [];
      Object.keys(rule.wristsByStyle).forEach(function (k) {
        all = all.concat(rule.wristsByStyle[k] || []);
      });
      return uniqueList(all);
    }
    return (rule.wrists || []).slice();
  }

  function getArmors(job) {
    var rule = getRule(job);
    return rule && Array.isArray(rule.armors) ? rule.armors.slice() : [];
  }

  function canEquipItem(item, job, style, opts) {
    if (!item) return false;
    // Event fixed items & representative starter items are equippable by all characters
    if (item.isEvent === true || item.fixedSpec === true || item.isRepresentative === true) return true;
    var subType = String(item.subType || "").trim();
    if (subType === "공용" || subType === "대검/스태프 계열" || item.id === "fairy_pita_weapon") return true;

    var options = opts || {};
    var rule = getRule(job);
    if (!rule) return true;

    var strictStyle = options.strictStyle !== false;
    var st = resolveStyle(job, style);
    var isSub = item.isSubWeapon === true || (item.optionSlot === "손목" && item.slot === "무기");
    var effectiveSlot = options.targetSlot || (isSub ? "손목" : item.slot);

    if (COMMON_SLOTS.indexOf(effectiveSlot) >= 0) return true;

    if (effectiveSlot === "무기") {
      if (isSub) return false;
      var allowedW = strictStyle ? getWeaponsForStyle(job, st) : getAllWeapons(job);
      return allowedW.indexOf(subType) >= 0;
    }

    if (effectiveSlot === "손목") {
      var allowedWr = strictStyle ? getWristsForStyle(job, st) : getAllWrists(job);
      return allowedWr.indexOf(subType) >= 0;
    }

    if (effectiveSlot === "갑옷") {
      if (rule.armors.indexOf(subType) < 0) return false;
      if (strictStyle) {
        var name = String(item.name || "");
        var prefixMatch = name.match(/^(매서운|예리한|총명한)\s+/);
        if (prefixMatch) {
          var expectedPrefix = getStyleMeta(st).armorPrefix;
          if (prefixMatch[1] !== expectedPrefix) return false;
        }
      }
      return true;
    }

    if (effectiveSlot === "아티팩트") {
      if (SPECIFIC_ARTIFACT_SUBTYPES.indexOf(subType) < 0) return true;
      if (strictStyle) {
        var allowedA = ARTIFACT_BY_STYLE[st] || [];
        return allowedA.indexOf(subType) >= 0;
      }
      var unionA = [];
      rule.styles.forEach(function (sKey) {
        unionA = unionA.concat(ARTIFACT_BY_STYLE[sKey] || []);
      });
      return unionA.indexOf(subType) >= 0;
    }

    return true;
  }

  global.TWCharRules = {
    STYLE_META: STYLE_META,
    CHAR_RULES: CHAR_RULES,
    getRule: getRule,
    getAllowedStyles: getAllowedStyles,
    getDefaultStyle: getDefaultStyle,
    isValidStyle: isValidStyle,
    resolveStyle: resolveStyle,
    getSpecsForJob: getSpecsForJob,
    getDefaultSpec: getDefaultSpec,
    resolveSpec: resolveSpec,
    getSpecShortLabel: getSpecShortLabel,
    getSpecLabel: getSpecLabel,
    getStyleMeta: getStyleMeta,
    getHitCalcLabel: getHitCalcLabel,
    getWeaponsForStyle: getWeaponsForStyle,
    getAllWeapons: getAllWeapons,
    getWristsForStyle: getWristsForStyle,
    getAllWrists: getAllWrists,
    getArmors: getArmors,
    canEquipItem: canEquipItem
  };
})(window);
'''
    p.write_text(code, encoding="utf-8")
    print("OK: js/char-rules.js updated (19-char specs + Anais/Roamini weapon fix + Event/Rep filter pass)")


def patch_state_js() -> None:
    p = ROOT / "js" / "state.js"
    src = p.read_text(encoding="utf-8")
    if "buildSpec:" in src:
        print("OK: js/state.js already has buildSpec")
        return

    src = replace_exact(
        src,
        '''    var rawStyle = ex.attackStyle || ex.calcType;
    var safeAttackStyle = resolveProfileStyle(safeJob, rawStyle, getDefaultCalcTypeForJob(safeJob));
    var safeCalcType = safeAttackStyle || (ALLOWED_BUILD_CALC_TYPES.indexOf(rawStyle) >= 0 ? rawStyle : getDefaultCalcTypeForJob(safeJob));''',
        '''    var rawStyle = ex.attackStyle || ex.calcType;
    var specObj = (global.TWCharRules && global.TWCharRules.resolveSpec && safeJob !== "미지정")
      ? global.TWCharRules.resolveSpec(safeJob, ex.buildSpec, rawStyle)
      : null;
    var safeBuildSpec = specObj ? specObj.id : "";
    var safeAttackStyle = specObj ? specObj.calcType : resolveProfileStyle(safeJob, rawStyle, getDefaultCalcTypeForJob(safeJob));
    var safeCalcType = safeAttackStyle || (ALLOWED_BUILD_CALC_TYPES.indexOf(rawStyle) >= 0 ? rawStyle : getDefaultCalcTypeForJob(safeJob));''',
        "state.createProfile.buildSpec",
    )

    src = replace_exact(
        src,
        '''      calcType: safeCalcType,
      attackStyle: safeAttackStyle,
      element: safeElement,''',
        '''      calcType: safeCalcType,
      attackStyle: safeAttackStyle,
      buildSpec: safeBuildSpec,
      element: safeElement,''',
        "state.profiles.returnSpec_x2",
        count=2,
    )

    src = replace_exact(
        src,
        '''    var rawNormStyle = p.attackStyle || p.calcType;
    var safeAttackStyle = resolveProfileStyle(safeJob, rawNormStyle, fallbackCalcType);
    var safeCalcType = safeAttackStyle || (ALLOWED_BUILD_CALC_TYPES.indexOf(p.calcType) >= 0 ? p.calcType : fallbackCalcType);''',
        '''    var rawNormStyle = p.attackStyle || p.calcType;
    var normSpecObj = (global.TWCharRules && global.TWCharRules.resolveSpec && safeJob !== "미지정")
      ? global.TWCharRules.resolveSpec(safeJob, p.buildSpec, rawNormStyle || fallbackCalcType)
      : null;
    var safeBuildSpec = normSpecObj ? normSpecObj.id : "";
    var safeAttackStyle = normSpecObj ? normSpecObj.calcType : resolveProfileStyle(safeJob, rawNormStyle, fallbackCalcType);
    var safeCalcType = safeAttackStyle || (ALLOWED_BUILD_CALC_TYPES.indexOf(p.calcType) >= 0 ? p.calcType : fallbackCalcType);''',
        "state.normalizeProfile.buildSpec",
    )

    src = replace_exact(
        src,
        '''      if (jobChanged || reqStyle !== undefined) {
        var resolvedStyle = resolveProfileStyle(p.job, reqStyle || p.calcType, getDefaultCalcTypeForJob(p.job));
        p.attackStyle = resolvedStyle;
        if (resolvedStyle) {
          p.calcType = resolvedStyle;
        } else if (ALLOWED_BUILD_CALC_TYPES.indexOf(reqStyle) >= 0) {
          p.calcType = reqStyle;
        }''',
        '''      if (jobChanged || reqStyle !== undefined || pt.buildSpec !== undefined) {
        var updSpec = (global.TWCharRules && global.TWCharRules.resolveSpec && p.job !== "미지정")
          ? global.TWCharRules.resolveSpec(p.job, pt.buildSpec !== undefined ? pt.buildSpec : (jobChanged ? "" : p.buildSpec), reqStyle || p.calcType)
          : null;
        p.buildSpec = updSpec ? updSpec.id : "";
        var resolvedStyle = updSpec ? updSpec.calcType : resolveProfileStyle(p.job, reqStyle || p.calcType, getDefaultCalcTypeForJob(p.job));
        p.attackStyle = resolvedStyle;
        if (resolvedStyle) {
          p.calcType = resolvedStyle;
        } else if (ALLOWED_BUILD_CALC_TYPES.indexOf(reqStyle) >= 0) {
          p.calcType = reqStyle;
        }''',
        "state.updateProfile.buildSpec",
    )

    p.write_text(src, encoding="utf-8")
    print("OK: js/state.js patched with buildSpec")


def patch_profile_manager_js() -> None:
    p = ROOT / "js" / "profile-manager.js"
    src = p.read_text(encoding="utf-8")
    if "getSpecsForJob" in src and "draft.buildSpec" in src:
        print("OK: js/profile-manager.js already shows character build specs")
        return

    src = replace_exact(
        src,
        '''  function getAllowedCalcTypesForJob(job) {
    if (job && job !== "미지정" && global.TWCharRules && typeof global.TWCharRules.getAllowedStyles === "function") {
      var allowed = global.TWCharRules.getAllowedStyles(job);
      var filtered = CALC_TYPES.filter(function (c) { return allowed.indexOf(c.id) >= 0; });
      if (filtered.length > 0) return filtered;
    }
    return CALC_TYPES.slice();
  }

  function renderCalcTypeOptions(job, selectedId) {
    var list = getAllowedCalcTypesForJob(job);
    var resolved = selectedId;
    if (!list.some(function (c) { return c.id === resolved; })) {
      resolved = list[0] ? list[0].id : "STAB";
    }
    return list.map(function (c) {
      return '<option value="' + esc(c.id) + '"' + (resolved === c.id ? " selected" : "") + ">" + esc(c.label) + "</option>";
    }).join("");
  }''',
        '''  function getSpecListForJob(job) {
    if (job && job !== "미지정" && global.TWCharRules && typeof global.TWCharRules.getSpecsForJob === "function") {
      return global.TWCharRules.getSpecsForJob(job);
    }
    return CALC_TYPES.map(function (c) {
      return { id: c.id, label: c.label, shortLabel: CALC_TYPE_SHORT[c.id] || c.label, calcType: c.id };
    });
  }

  function resolveDraftSpec(job, specId, calcType) {
    var list = getSpecListForJob(job);
    for (var i = 0; i < list.length; i++) {
      if (specId && list[i].id === specId) return list[i];
    }
    for (var j = 0; j < list.length; j++) {
      if (calcType && list[j].calcType === calcType) return list[j];
    }
    return list[0];
  }

  function renderCalcTypeOptions(job, selectedSpecId, fallbackCalcType) {
    var list = getSpecListForJob(job);
    var sp = resolveDraftSpec(job, selectedSpecId, fallbackCalcType);
    var activeId = sp ? sp.id : "";
    return list.map(function (c) {
      return '<option value="' + esc(c.id) + '"' + (activeId === c.id ? " selected" : "") + ">" + esc(c.label) + "</option>";
    }).join("");
  }''',
        "pm.specHelpers",
    )

    src = replace_exact(
        src,
        '''      return {
        name: "",
        job: "미지정",
        role: "sub",
        calcType: "STAB",''',
        '''      return {
        name: "",
        job: "미지정",
        role: "sub",
        calcType: "STAB",
        buildSpec: "",''',
        "pm.createDraft.new",
    )

    src = replace_exact(
        src,
        '''    return {
      name: profile.name || "",
      job: profile.job || "미지정",
      role: profile.role || (profile.id === "main" ? "main" : "sub"),
      calcType: profile.calcType || defCalc,''',
        '''    var initSpec = resolveDraftSpec(profile.job || "미지정", profile.buildSpec, profile.calcType || defCalc);
    return {
      name: profile.name || "",
      job: profile.job || "미지정",
      role: profile.role || (profile.id === "main" ? "main" : "sub"),
      calcType: initSpec ? initSpec.calcType : (profile.calcType || defCalc),
      buildSpec: (profile.job && profile.job !== "미지정" && initSpec) ? initSpec.id : "",''',
        "pm.createDraft.edit",
    )

    src = replace_exact(
        src,
        '''      var calcShort = getCalcTypeLabel(p.calcType, true);''',
        '''      var calcShort = (global.TWCharRules && global.TWCharRules.getSpecShortLabel && p.job && p.job !== "미지정")
        ? global.TWCharRules.getSpecShortLabel(p.job, p.buildSpec, p.attackStyle || p.calcType)
        : getCalcTypeLabel(p.calcType, true);''',
        "pm.rosterCard.specLabel",
    )

    src = replace_exact(
        src,
        '''    var calcOpts = renderCalcTypeOptions(d.job, d.calcType);''',
        '''    var calcOpts = renderCalcTypeOptions(d.job, d.buildSpec, d.calcType);''',
        "pm.editor.calcOpts",
    )

    src = replace_exact(
        src,
        '''    var ctEl = $("pmCalcTypeSelect");
    if (ctEl) _state.draft.calcType = ctEl.value;''',
        '''    var ctEl = $("pmCalcTypeSelect");
    if (ctEl) {
      var pickedSp = resolveDraftSpec(_state.draft.job, ctEl.value, ctEl.value);
      _state.draft.buildSpec = (_state.draft.job && _state.draft.job !== "미지정" && pickedSp) ? pickedSp.id : "";
      _state.draft.calcType = pickedSp ? pickedSp.calcType : ctEl.value;
    }''',
        "pm.syncDraftFromDom.spec",
    )

    src = replace_exact(
        src,
        '''      calcType: d.calcType,
      attackStyle: d.job && d.job !== "미지정" ? d.calcType : "",''',
        '''      calcType: d.calcType,
      attackStyle: d.job && d.job !== "미지정" ? d.calcType : "",
      buildSpec: d.job && d.job !== "미지정" ? (d.buildSpec || "") : "",''',
        "pm.payload.buildSpec",
    )

    src = replace_exact(
        src,
        '''      if (el.id === "pmJobSelect") {
        var prevJob = _state.draft ? _state.draft.job : "미지정";
        syncDraftFromDom();
        var nextJob = _state.draft.job;
        var ctSel = $("pmCalcTypeSelect");
        var prevCalc = _state.draft.calcType;
        var nextStyle = prevCalc;
        if (nextJob !== "미지정" && global.TWCharRules) {
          var allowedNext = global.TWCharRules.getAllowedStyles(nextJob);
          var prevDef = global.TWState && global.TWState.getDefaultCalcTypeForJob
            ? global.TWState.getDefaultCalcTypeForJob(prevJob)
            : "STAB";
          var nextDef = global.TWCharRules.getDefaultStyle(nextJob);
          var invalidForNext = allowedNext.indexOf(prevCalc) < 0;
          var shouldAuto = invalidForNext || (!_state.editingId ? !_state.calcTypeManual : (prevCalc === prevDef));
          nextStyle = shouldAuto ? nextDef : prevCalc;
        }
        _state.draft.calcType = nextStyle;
        if (ctSel) {
          ctSel.innerHTML = renderCalcTypeOptions(nextJob, nextStyle);
          ctSel.value = nextStyle;
        }
        if (nextJob !== "미지정" && nextStyle !== prevCalc) {
          _cbs.onToast(nextJob + " 가능 계열(" + getCalcTypeLabel(nextStyle, true) + ")로 자동 전환", "info");
        }
        var warnSlot = $("pmCompatWarnSlot");
        if (warnSlot) warnSlot.innerHTML = renderCompatWarnHtml();
        return;
      }''',
        '''      if (el.id === "pmJobSelect") {
        syncDraftFromDom();
        var nextJob = _state.draft.job;
        var ctSel = $("pmCalcTypeSelect");
        var defSpec = resolveDraftSpec(nextJob, "", "");
        _state.draft.buildSpec = (nextJob !== "미지정" && defSpec) ? defSpec.id : "";
        _state.draft.calcType = defSpec ? defSpec.calcType : "STAB";
        _state.calcTypeManual = false;
        if (ctSel) {
          ctSel.innerHTML = renderCalcTypeOptions(nextJob, _state.draft.buildSpec, _state.draft.calcType);
          ctSel.value = defSpec ? defSpec.id : _state.draft.calcType;
        }
        if (nextJob !== "미지정" && defSpec) {
          _cbs.onToast(nextJob + " 기본 타입(" + defSpec.shortLabel + ")으로 전환", "info");
        }
        var warnSlot = $("pmCompatWarnSlot");
        if (warnSlot) warnSlot.innerHTML = renderCompatWarnHtml();
        return;
      }''',
        "pm.pmJobSelect.specs",
    )

    p.write_text(src, encoding="utf-8")
    print("OK: js/profile-manager.js patched for character-specific build specs")


def patch_app_and_items_db_labels() -> None:
    # 1) app.js: top dropdown & home hero spec short label
    ap = ROOT / "js" / "app.js"
    asrc = ap.read_text(encoding="utf-8")
    asrc = asrc.replace(
        'global.TWCharRules.getStyleMeta(p.attackStyle || p.calcType).shortLabel',
        '(global.TWCharRules.getSpecShortLabel ? global.TWCharRules.getSpecShortLabel(p.job, p.buildSpec, p.attackStyle || p.calcType) : global.TWCharRules.getStyleMeta(p.attackStyle || p.calcType).shortLabel)',
    )
    asrc = asrc.replace(
        'var calcShort = global.TWProfileManager ? global.TWProfileManager.getCalcTypeLabel(active.calcType, true) : "";',
        'var calcShort = (global.TWCharRules && global.TWCharRules.getSpecShortLabel && active.job && active.job !== "미지정") ? global.TWCharRules.getSpecShortLabel(active.job, active.buildSpec, active.attackStyle || active.calcType) : (global.TWProfileManager ? global.TWProfileManager.getCalcTypeLabel(active.calcType, true) : "");',
    )
    ap.write_text(asrc, encoding="utf-8")
    print("OK: js/app.js spec labels updated")

    # 2) items-db.js: TIERS dropdown + TIER_CLASS_MAP + jobBtnLabel
    ip = ROOT / "js" / "items-db.js"
    isrc = ip.read_text(encoding="utf-8")

    new_tiers = 'var TIERS = ["전체", "이벤트/지원", "칼라그", "아카드", "인퍼널", "피타", "왕국/공화국", "아퀼루스", "어비스", "이클립스", "세크리드", "아티팩트", "베베정령", "기타"];'
    isrc, n_t = re.subn(r'var TIERS = \[[^\]]+\];', new_tiers, isrc, count=1)
    if n_t != 1:
        raise RuntimeError(f"[itemsdb.TIERS] 치환 실패 ({n_t})")

    tier_map_block = isrc.split("var TIER_CLASS_MAP")[1].split("};")[0]
    if '"칼라그"' not in tier_map_block:
        add_entries = []
        if '"이벤트/지원"' not in tier_map_block:
            add_entries.append('"이벤트/지원": "aquilus",')
        add_entries.extend(['"칼라그": "pita",', '"아카드": "pita",', '"인퍼널": "kingdom",', '"피타": "pita",'])
        isrc = replace_exact(
            isrc,
            '"피타": "pita",',
            "\n    ".join(add_entries),
            "itemsdb.TIER_CLASS_MAP",
        )

    isrc = isrc.replace(
        'global.TWCharRules.getStyleMeta(charCtx.style).shortLabel',
        '(global.TWCharRules.getSpecShortLabel ? global.TWCharRules.getSpecShortLabel(charCtx.job, charCtx.buildSpec, charCtx.style) : global.TWCharRules.getStyleMeta(charCtx.style).shortLabel)',
    )
    isrc = isrc.replace(
        'return { job: prof.job, style: st };',
        'return { job: prof.job, style: st, buildSpec: prof.buildSpec || "" };',
    )
    ip.write_text(isrc, encoding="utf-8")
    print("OK: js/items-db.js TIERS & spec labels updated")


def add_pre_aquilus_items_json() -> None:
    p = ROOT / "data" / "items.json"
    items = json.loads(p.read_text(encoding="utf-8"))
    existing_ids = {it.get("id") for it in items}

    # Ensure existing event items have isEvent=True & fixedSpec=True
    for it in items:
        if str(it.get("id", "")).startswith("ev_") or it.get("tier") == "이벤트/지원":
            it["tier"] = "이벤트/지원"
            it["isEvent"] = True
            it["fixedSpec"] = True

    pre_items = [
        # === 엔키라 칼라그 (Lv.290 스타트 기본 세트, 대표 스펙) ===
        {"id": "kalag_weapon", "name": "엔키라 칼라그 무기 (대표)", "slot": "무기", "subType": "공용", "optionSlot": "무기", "isSubWeapon": False, "tier": "칼라그", "attackType": "공통", "level": 290, "wear": "Lv 290", "isRepresentative": True, "icon": "equipment/아퀼루스_소드.png", "baseStats": {"찌르기": 165, "베기": 165, "마법공격": 165, "마법방어": 165, "명중": 28, "크리티컬": 24}, "maxStats": {"찌르기": 205, "베기": 205, "마법공격": 205, "마법방어": 205, "명중": 40, "크리티컬": 30}, "statRanges": {"찌르기": "155-165", "베기": "155-165", "마법공격": "155-165", "마법방어": "155-165", "명중": "25-28", "크리티컬": "21-24"}, "sourceQuestIds": ["jellyppi_guide"], "note": "육성 스타트 기본 무기 (엔키라 칼라그 대표 기준 · 진화: 인퍼널)"},
        {"id": "kalag_armor", "name": "엔키라 칼라그 갑옷 (대표)", "slot": "갑옷", "subType": "공용", "optionSlot": "갑옷", "isSubWeapon": False, "tier": "칼라그", "attackType": "공통", "level": 290, "wear": "Lv 290", "isRepresentative": True, "icon": "equipment/아퀼루스_아머.png", "baseStats": {"물리방어": 150, "마법방어": 145, "명중": 45, "회피": 65}, "maxStats": {"물리방어": 175, "마법방어": 170, "명중": 60, "회피": 85}, "statRanges": {"물리방어": "140-150", "마법방어": "135-145", "명중": "40-45", "회피": "55-65"}, "sourceQuestIds": ["jellyppi_guide"], "note": "육성 스타트 기본 갑옷 (엔키라 칼라그 대표 기준)"},
        {"id": "kalag_wrist", "name": "엔키라 칼라그 손목 (대표)", "slot": "손목", "subType": "공용", "optionSlot": "손목", "isSubWeapon": False, "tier": "칼라그", "attackType": "공통", "level": 290, "wear": "Lv 290", "isRepresentative": True, "icon": "equipment/아퀼루스_리스트.png", "baseStats": {"찌르기": 85, "베기": 85, "마법공격": 85, "마법방어": 85, "명중": 36, "크리티컬": 34}, "maxStats": {"찌르기": 105, "베기": 105, "마법공격": 105, "마법방어": 105, "명중": 46, "크리티컬": 42}, "statRanges": {"찌르기": "75-85", "베기": "75-85", "마법공격": "75-85", "마법방어": "75-85", "명중": "30-36", "크리티컬": "28-34"}, "sourceQuestIds": ["jellyppi_guide"], "note": "엔키라 칼라그 손목 대표 기준"},
        {"id": "kalag_helm", "name": "엔키라 칼라그 헬름", "slot": "투구", "subType": "투구", "optionSlot": "투구", "isSubWeapon": False, "tier": "칼라그", "attackType": "공통", "level": 290, "wear": "Lv 290", "isRepresentative": True, "icon": "equipment/아퀼루스_헬름.png", "baseStats": {"찌르기": 52, "베기": 52, "물리방어": 55, "마법공격": 52, "마법방어": 55, "명중": 36, "회피": 36, "민첩": 36, "크리티컬": 32}, "maxStats": {"찌르기": 72, "베기": 72, "물리방어": 75, "마법공격": 72, "마법방어": 75, "명중": 52, "회피": 52, "민첩": 52, "크리티컬": 38}, "statRanges": {"찌르기": "46-52", "베기": "46-52", "물리방어": "49-55", "마법공격": "46-52", "마법방어": "49-55", "명중": "30-36", "회피": "30-36", "민첩": "30-36", "크리티컬": "28-32"}, "sourceQuestIds": ["jellyppi_guide"], "note": "엔키라 칼라그 5셋 투구 (진화: 환상초 → 인퍼널)"},
        {"id": "kalag_head", "name": "엔키라 칼라그 아뮬렛", "slot": "머리", "subType": "머리", "optionSlot": "머리", "isSubWeapon": False, "tier": "칼라그", "attackType": "공통", "level": 290, "wear": "Lv 290", "isRepresentative": True, "icon": "equipment/아퀼루스_아뮬렛.png", "baseStats": {"찌르기": 52, "베기": 52, "물리방어": 50, "마법공격": 52, "마법방어": 58, "명중": 36, "회피": 36, "민첩": 36, "크리티컬": 34}, "maxStats": {"찌르기": 72, "베기": 72, "물리방어": 68, "마법공격": 72, "마법방어": 78, "명중": 52, "회피": 52, "민첩": 52, "크리티컬": 40}, "statRanges": {"찌르기": "46-52", "베기": "46-52", "물리방어": "44-50", "마법공격": "46-52", "마법방어": "52-58", "명중": "30-36", "회피": "30-36", "민첩": "30-36", "크리티컬": "30-34"}, "sourceQuestIds": ["jellyppi_guide"], "note": "엔키라 칼라그 5셋 머리"},
        {"id": "kalag_wing", "name": "엔키라 칼라그 윙", "slot": "몸", "subType": "몸", "optionSlot": "몸", "isSubWeapon": False, "tier": "칼라그", "attackType": "공통", "level": 290, "wear": "Lv 290", "isRepresentative": True, "icon": "equipment/아퀼루스_윙.png", "baseStats": {"찌르기": 54, "베기": 54, "물리방어": 48, "마법공격": 54, "마법방어": 54, "명중": 38, "회피": 38, "민첩": 38, "크리티컬": 34}, "maxStats": {"찌르기": 74, "베기": 74, "물리방어": 66, "마법공격": 74, "마법방어": 74, "명중": 54, "회피": 54, "민첩": 54, "크리티컬": 40}, "statRanges": {"찌르기": "48-54", "베기": "48-54", "물리방어": "42-48", "마법공격": "48-54", "마법방어": "48-54", "명중": "32-38", "회피": "32-38", "민첩": "32-38", "크리티컬": "30-34"}, "sourceQuestIds": ["jellyppi_guide"], "note": "엔키라 칼라그 5셋 몸"},
        {"id": "kalag_hand", "name": "엔키라 칼라그 건틀렛", "slot": "손", "subType": "손", "optionSlot": "손", "isSubWeapon": False, "tier": "칼라그", "attackType": "공통", "level": 290, "wear": "Lv 290", "isRepresentative": True, "icon": "equipment/아퀼루스_건틀렛.png", "baseStats": {"찌르기": 50, "베기": 50, "물리방어": 46, "마법공격": 50, "마법방어": 50, "명중": 72, "회피": 34, "민첩": 34, "크리티컬": 34}, "maxStats": {"찌르기": 70, "베기": 70, "물리방어": 64, "마법공격": 70, "마법방어": 70, "명중": 90, "회피": 50, "민첩": 50, "크리티컬": 40}, "statRanges": {"찌르기": "44-50", "베기": "44-50", "물리방어": "40-46", "마법공격": "44-50", "마법방어": "44-50", "명중": "62-72", "회피": "28-34", "민첩": "28-34", "크리티컬": "30-34"}, "sourceQuestIds": ["jellyppi_guide"], "note": "엔키라 칼라그 5셋 손"},
        {"id": "kalag_leg", "name": "엔키라 칼라그 부츠", "slot": "다리", "subType": "발", "optionSlot": "다리", "isSubWeapon": False, "tier": "칼라그", "attackType": "공통", "level": 290, "wear": "Lv 290", "isRepresentative": True, "icon": "equipment/아퀼루스_부츠.png", "baseStats": {"찌르기": 50, "베기": 50, "물리방어": 46, "마법공격": 50, "마법방어": 50, "명중": 34, "회피": 72, "민첩": 34, "크리티컬": 34}, "maxStats": {"찌르기": 70, "베기": 70, "물리방어": 64, "마법공격": 70, "마법방어": 70, "명중": 50, "회피": 90, "민첩": 50, "크리티컬": 40}, "statRanges": {"찌르기": "44-50", "베기": "44-50", "물리방어": "40-46", "마법공격": "44-50", "마법방어": "44-50", "명중": "28-34", "회피": "62-72", "민첩": "28-34", "크리티컬": "30-34"}, "sourceQuestIds": ["jellyppi_guide"], "note": "엔키라 칼라그 5셋 다리"},

        # === 아카드 (Lv.290 대표 무기) ===
        {"id": "akard_weapon", "name": "아카드 무기 (대표)", "slot": "무기", "subType": "공용", "optionSlot": "무기", "isSubWeapon": False, "tier": "아카드", "attackType": "공통", "level": 290, "wear": "Lv 290", "isRepresentative": True, "icon": "equipment/아퀼루스_소드.png", "baseStats": {"찌르기": 175, "베기": 175, "마법공격": 175, "마법방어": 175, "명중": 30, "크리티컬": 26}, "maxStats": {"찌르기": 225, "베기": 225, "마법공격": 225, "마법방어": 225, "명중": 44, "크리티컬": 32}, "statRanges": {"찌르기": "165-175", "베기": "165-175", "마법공격": "165-175", "마법방어": "165-175", "명중": "26-30", "크리티컬": "22-26"}, "sourceQuestIds": ["praba_daily"], "note": "아카드라트 기반 무기 (진화: 아카드 → 인퍼널 → 아퀼루스)"},

        # === 인퍼널 (Lv.300, 아퀼루스 직전 단계, 대표 스펙) ===
        {"id": "infernal_weapon", "name": "인퍼널 무기 (대표)", "slot": "무기", "subType": "공용", "optionSlot": "무기", "isSubWeapon": False, "tier": "인퍼널", "attackType": "공통", "level": 300, "wear": "Lv 300", "isRepresentative": True, "icon": "equipment/아퀼루스_소드.png", "baseStats": {"찌르기": 210, "베기": 210, "마법공격": 210, "마법방어": 200, "명중": 34, "크리티컬": 29}, "maxStats": {"찌르기": 260, "베기": 260, "마법공격": 260, "마법방어": 250, "명중": 48, "크리티컬": 34}, "statRanges": {"찌르기": "200-210", "베기": "200-210", "마법공격": "200-210", "마법방어": "190-200", "명중": "30-34", "크리티컬": "26-29"}, "sourceQuestIds": ["praba_daily"], "note": "아퀼루스 직전 단계 무기 (진화: 시트린 → 아퀼루스)"},
        {"id": "infernal_armor", "name": "인퍼널 갑옷 (대표)", "slot": "갑옷", "subType": "공용", "optionSlot": "갑옷", "isSubWeapon": False, "tier": "인퍼널", "attackType": "공통", "level": 300, "wear": "Lv 300", "isRepresentative": True, "icon": "equipment/아퀼루스_아머.png", "baseStats": {"물리방어": 180, "마법방어": 175, "명중": 65, "회피": 90}, "maxStats": {"물리방어": 210, "마법방어": 205, "명중": 80, "회피": 110}, "statRanges": {"물리방어": "170-180", "마법방어": "165-175", "명중": "55-65", "회피": "80-90"}, "sourceQuestIds": ["praba_daily"], "note": "아퀼루스 직전 단계 갑옷 (인퍼널 대표 기준)"},
        {"id": "infernal_wrist", "name": "인퍼널 손목 (대표)", "slot": "손목", "subType": "공용", "optionSlot": "손목", "isSubWeapon": False, "tier": "인퍼널", "attackType": "공통", "level": 300, "wear": "Lv 300", "isRepresentative": True, "icon": "equipment/아퀼루스_리스트.png", "baseStats": {"찌르기": 105, "베기": 105, "마법공격": 115, "마법방어": 115, "명중": 44, "크리티컬": 44}, "maxStats": {"찌르기": 130, "베기": 130, "마법공격": 140, "마법방어": 140, "명중": 56, "크리티컬": 52}, "statRanges": {"찌르기": "95-105", "베기": "95-105", "마법공격": "105-115", "마법방어": "105-115", "명중": "38-44", "크리티컬": "38-44"}, "sourceQuestIds": ["praba_daily"], "note": "인퍼널 손목 대표 기준"},
        {"id": "infernal_helm", "name": "인퍼널 헬름", "slot": "투구", "subType": "투구", "optionSlot": "투구", "isSubWeapon": False, "tier": "인퍼널", "attackType": "공통", "level": 300, "wear": "Lv 300", "isRepresentative": True, "icon": "equipment/아퀼루스_헬름.png", "baseStats": {"찌르기": 68, "베기": 68, "물리방어": 68, "마법공격": 68, "마법방어": 68, "명중": 46, "회피": 46, "민첩": 46, "크리티컬": 42}, "maxStats": {"찌르기": 92, "베기": 92, "물리방어": 88, "마법공격": 92, "마법방어": 96, "명중": 66, "회피": 66, "민첩": 66, "크리티컬": 48}, "statRanges": {"찌르기": "60-68", "베기": "60-68", "물리방어": "60-68", "마법공격": "60-68", "마법방어": "60-68", "명중": "38-46", "회피": "38-46", "민첩": "38-46", "크리티컬": "36-42"}, "sourceQuestIds": ["praba_daily"], "note": "인퍼널 5셋 투구 (아퀼루스 진화 재료: 시트린)"},
        {"id": "infernal_head", "name": "인퍼널 아뮬렛", "slot": "머리", "subType": "머리", "optionSlot": "머리", "isSubWeapon": False, "tier": "인퍼널", "attackType": "공통", "level": 300, "wear": "Lv 300", "isRepresentative": True, "icon": "equipment/아퀼루스_아뮬렛.png", "baseStats": {"찌르기": 68, "베기": 68, "물리방어": 64, "마법공격": 68, "마법방어": 76, "명중": 46, "회피": 46, "민첩": 46, "크리티컬": 42}, "maxStats": {"찌르기": 92, "베기": 92, "물리방어": 80, "마법공격": 92, "마법방어": 100, "명중": 66, "회피": 66, "민첩": 66, "크리티컬": 48}, "statRanges": {"찌르기": "60-68", "베기": "60-68", "물리방어": "56-64", "마법공격": "60-68", "마법방어": "68-76", "명중": "38-46", "회피": "38-46", "민첩": "38-46", "크리티컬": "36-42"}, "sourceQuestIds": ["praba_daily"], "note": "인퍼널 5셋 머리"},
        {"id": "infernal_wing", "name": "인퍼널 윙", "slot": "몸", "subType": "몸", "optionSlot": "몸", "isSubWeapon": False, "tier": "인퍼널", "attackType": "공통", "level": 300, "wear": "Lv 300", "isRepresentative": True, "icon": "equipment/아퀼루스_윙.png", "baseStats": {"찌르기": 70, "베기": 70, "물리방어": 60, "마법공격": 70, "마법방어": 72, "명중": 48, "회피": 48, "민첩": 48, "크리티컬": 44}, "maxStats": {"찌르기": 94, "베기": 94, "물리방어": 80, "마법공격": 94, "마법방어": 96, "명중": 66, "회피": 68, "민첩": 68, "크리티컬": 50}, "statRanges": {"찌르기": "62-70", "베기": "62-70", "물리방어": "52-60", "마법공격": "62-70", "마법방어": "64-72", "명중": "40-48", "회피": "40-48", "민첩": "40-48", "크리티컬": "38-44"}, "sourceQuestIds": ["praba_daily"], "note": "인퍼널 5셋 몸"},
        {"id": "infernal_hand", "name": "인퍼널 건틀렛", "slot": "손", "subType": "손", "optionSlot": "손", "isSubWeapon": False, "tier": "인퍼널", "attackType": "공통", "level": 300, "wear": "Lv 300", "isRepresentative": True, "icon": "equipment/아퀼루스_건틀렛.png", "baseStats": {"찌르기": 66, "베기": 66, "물리방어": 56, "마법공격": 66, "마법방어": 66, "명중": 90, "회피": 44, "민첩": 44, "크리티컬": 44}, "maxStats": {"찌르기": 90, "베기": 90, "물리방어": 76, "마법공격": 90, "마법방어": 90, "명중": 110, "회피": 64, "민첩": 64, "크리티컬": 50}, "statRanges": {"찌르기": "58-66", "베기": "58-66", "물리방어": "48-56", "마법공격": "58-66", "마법방어": "58-66", "명중": "76-90", "회피": "36-44", "민첩": "36-44", "크리티컬": "36-44"}, "sourceQuestIds": ["praba_daily"], "note": "인퍼널 5셋 손"},
        {"id": "infernal_leg", "name": "인퍼널 부츠", "slot": "다리", "subType": "발", "optionSlot": "다리", "isSubWeapon": False, "tier": "인퍼널", "attackType": "공통", "level": 300, "wear": "Lv 300", "isRepresentative": True, "icon": "equipment/아퀼루스_부츠.png", "baseStats": {"찌르기": 66, "베기": 66, "물리방어": 56, "마법공격": 66, "마법방어": 66, "명중": 44, "회피": 90, "민첩": 44, "크리티컬": 44}, "maxStats": {"찌르기": 90, "베기": 90, "물리방어": 76, "마법공격": 90, "마법방어": 90, "명중": 64, "회피": 110, "민첩": 64, "크리티컬": 50}, "statRanges": {"찌르기": "58-66", "베기": "58-66", "물리방어": "48-56", "마법공격": "58-66", "마법방어": "58-66", "명중": "36-44", "회피": "76-90", "민첩": "36-44", "크리티컬": "36-44"}, "sourceQuestIds": ["praba_daily"], "note": "인퍼널 5셋 다리"},

        # === 페어리 피타 +7강 60작 (알렉토 가성비 대표 프리셋) ===
        {"id": "fairy_pita_7_60", "name": "페어리 피타 무기 (+7강 60작)", "slot": "무기", "subType": "공용", "optionSlot": "무기", "isSubWeapon": False, "tier": "피타", "attackType": "공통", "level": 300, "wear": "Lv 300", "isRepresentative": True, "icon": "equipment/어비스_소드.png", "baseStats": {"찌르기": 320, "베기": 320, "마법공격": 320, "마법방어": 320, "명중": 38, "크리티컬": 32}, "maxStats": {"찌르기": 340, "베기": 340, "마법공격": 340, "마법방어": 340, "명중": 42, "크리티컬": 36}, "statRanges": {"찌르기": "300-320", "베기": "300-320", "마법공격": "300-320", "마법방어": "300-320", "명중": "34-38", "크리티컬": "29-32"}, "sourceQuestIds": ["alecto"], "note": "분노의 알렉토 하모닉 틴트 60작 기준 가성비 무기 (어비스 전 징검다리)"}
    ]

    added = 0
    for item in pre_items:
        if item["id"] not in existing_ids:
            item["dataIndex"] = len(items)
            item["isNew"] = False
            item["labels"] = []
            item["recommendedOptions"] = []
            item["recommendedAbilities"] = []
            items.append(item)
            existing_ids.add(item["id"])
            added += 1

    p.write_text(json.dumps(items, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"OK: data/items.json updated (pre-Aquilus +{added}건 -> 총 {len(items)}건)")


def fix_manifest_weapons() -> None:
    p = ROOT / "data" / "avatar-sim-manifest.json"
    d = json.loads(p.read_text(encoding="utf-8"))
    for ch in d.get("characters") or []:
        if ch.get("name") == "아나이스":
            ch["weaponTypes"] = ["셉터", "핸드벨"]
        elif ch.get("name") == "로아미니":
            ch["weaponTypes"] = ["토템"]
    p.write_text(json.dumps(d, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print("OK: data/avatar-sim-manifest.json fixed Anais(셉터/핸드벨) & Roamini(토템)")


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

// E1: 아나이스 세부 타입(파정 / 비호 / 곰) & 무기(셉터/핸드벨) + 로아미니 무기(토템)
const anaisSpecs = R.getSpecsForJob("아나이스");
const anaisLabels = anaisSpecs.map((s) => s.label);
const anaisWeapons = R.getAllWeapons("아나이스");
const roaminiWeapons = R.getAllWeapons("로아미니");

// E2: 프로필 저장 시 buildSpec -> calcType 자동 매핑 (비호 -> MR, 파정 -> MATK)
sandbox.TWState.load([]);
const pGuard = sandbox.TWState.addProfile("아나이스비호", "아나이스", new Date(), { buildSpec: "anais_guard" });
const pDest = sandbox.TWState.addProfile("아나이스파정", "아나이스", new Date(), { buildSpec: "anais_dest" });

// E3: 이벤트 아퀼 + 아퀼 이전 티어(칼라그/아카드/인퍼널/피타) 존재 및 직업 필터 통과 확인
const tierCounts = {};
for (const it of items) tierCounts[it.tier] = (tierCounts[it.tier] || 0) + 1;
const evItem = items.find((i) => i.tier === "이벤트/지원");
const kalagWpn = items.find((i) => i.id === "kalag_weapon");
const infWpn = items.find((i) => i.id === "infernal_weapon");

console.log(JSON.stringify({
  E1_anaisAndRoamini: {
    anaisSpecs: anaisLabels,
    anaisWeapons,
    roaminiWeapons,
    ok: anaisSpecs.length === 3 && anaisLabels.some((l) => l.includes("파괴정령")) && anaisLabels.some((l) => l.includes("비호정령")) && anaisLabels.some((l) => l.includes("마법인형")) &&
        anaisWeapons.join(",") === "셉터,핸드벨" && roaminiWeapons.join(",") === "토템"
  },
  E2_profileBuildSpec: {
    guard: { buildSpec: pGuard.buildSpec, calcType: pGuard.calcType, short: R.getSpecShortLabel(pGuard.job, pGuard.buildSpec, pGuard.calcType) },
    dest: { buildSpec: pDest.buildSpec, calcType: pDest.calcType, short: R.getSpecShortLabel(pDest.job, pDest.buildSpec, pDest.calcType) },
    ok: pGuard.calcType === "MR" && pDest.calcType === "MATK" && R.getSpecShortLabel(pGuard.job, pGuard.buildSpec, pGuard.calcType) === "비호"
  },
  E3_preAquilusAndEvent: {
    totalItems: items.length,
    eventCount: tierCounts["이벤트/지원"] || 0,
    kalagCount: tierCounts["칼라그"] || 0,
    infernalCount: tierCounts["인퍼널"] || 0,
    akardCount: tierCounts["아카드"] || 0,
    pitaCount: tierCounts["피타"] || 0,
    anaisCanSeeEvent: evItem ? R.canEquipItem(evItem, "아나이스", "MR", { strictStyle: true }) : false,
    anaisCanSeeKalag: kalagWpn ? R.canEquipItem(kalagWpn, "아나이스", "MR", { strictStyle: true }) : false,
    anaisCanSeeInfernal: infWpn ? R.canEquipItem(infWpn, "아나이스", "MR", { strictStyle: true }) : false,
    ok: (tierCounts["이벤트/지원"] || 0) >= 9 && (tierCounts["칼라그"] || 0) === 8 && (tierCounts["인퍼널"] || 0) === 8
  }
}, null, 2));
'''
    res = subprocess.run([node_bin, "-e", verify_js, str(ROOT)], capture_output=True, text=True)
    if res.returncode != 0:
        print("VERIFY ERROR:", res.stderr, file=sys.stderr)
        sys.exit(1)
    print("\n=== 핫픽스 자동 검증 결과 (E1~E3) ===")
    print(res.stdout.strip())


def main() -> int:
    try:
        write_char_rules_js()
        patch_state_js()
        patch_profile_manager_js()
        patch_app_and_items_db_labels()
        add_pre_aquilus_items_json()
        fix_manifest_weapons()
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