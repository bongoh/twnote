/* TalesWeaver DB - Phase C Calculator: #10 Coefficient & Damage Calculator
 * Build-free plain global script (window.TWCalcDamage) compatible with file:// and static hosting.
 * Formulas & constants are maintained in /data/calc-damage.json and documented in /CALC_FORMULAS.md.
 */
(function (global) {
  "use strict";

  var SLOTS = ["무기", "갑옷", "손목", "투구", "머리", "몸", "손", "다리", "효과", "아티팩트"];
  var BUFF_CAPS_DMG = { atkPct: 290, seriesPct: 73, finalPct: 45, dmgResPct: 62, dmgMitigation: 40, statRedPct: 60 };

  var _data = null;
  var _items = [];
  var _callbacks = { onToast: function () {} };
  var _bound = false;

  function $(id) {
    return document.getElementById(id);
  }

  function esc(str) {
    if (global.TWGraph && global.TWGraph.escapeHtml) return global.TWGraph.escapeHtml(str);
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function cloneObj(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function fmtNum(n) {
    var v = Number(n);
    if (!Number.isFinite(v)) return "0";
    return Math.round(v).toLocaleString("ko-KR");
  }

  function fmtDec(n, digits) {
    var v = Number(n);
    if (!Number.isFinite(v)) return "0";
    var d = typeof digits === "number" ? digits : 2;
    return v.toLocaleString("ko-KR", { minimumFractionDigits: d, maximumFractionDigits: d });
  }

  function getData() {
    if (_data && typeof _data === "object") return _data;
    var fb = global.TW_FALLBACK_DATA && global.TW_FALLBACK_DATA.calcDamage;
    if (fb && typeof fb === "object") return fb;
    return {
      version: "2026.12",
      formula: { polishBonusFlat: 10, elementBase: 80, elementScale: 0.00625, elementMaxDiff: 80, comboBonusPct: 15, maxEnemyStatRedPct: 60, baseSeriesPct: 25 },
      calcTypes: [],
      slots: [],
      characters: [],
      passives: [],
      partySynergies: [],
      bosses: []
    };
  }

  function makeFallbackPreset() {
    if (global.TWState && global.TWState.createDefaultDamagePreset) {
      return global.TWState.createDefaultDamagePreset();
    }
    var slots = {};
    SLOTS.forEach(function (sk) {
      slots[sk] = { enabled: true, itemId: "", polished: false, baseP: 0, enchP: 0, baseS: 0, enchS: 0, abilP: 0, sienaPct: 0 };
    });
    return {
      character: "나야트레이", calcType: "STAB", skillIdx: 0, skillPct: 560, critPct: 250, hits: 10,
      weaponAdd: 0, etaLevel: 0, element: 210, combo: false, bossId: "apeteria_normal",
      stats: { primary: 310, secondary: 200, dex: 310 },
      passives: { weakPoint: false, fever: false, clubFinal: false, sniper: 0, deepRune: 0, judgement: 0, corridorFinal: 0, traitBuff: false },
      party: {},
      extra: { atk: 0, series: 0, add: 0, siena: 0, crit: 0, final: 0, taken: 0, statRed: 0 },
      slots: slots
    };
  }

  function getCalcState() {
    if (global.TWState && global.TWState.getCalcState) {
      return global.TWState.getCalcState();
    }
    return { damage: { activePreset: 1, presets: { "1": makeFallbackPreset(), "2": makeFallbackPreset(), "3": makeFallbackPreset() } } };
  }

  function saveCalcState(calc) {
    if (global.TWState && global.TWState.saveCalcState) {
      return global.TWState.saveCalcState(calc);
    }
    return calc;
  }

  function getDamageBlock(overrideCalc) {
    var calc = overrideCalc || getCalcState();
    if (!calc.damage || typeof calc.damage !== "object") {
      calc.damage = { activePreset: 1, presets: { "1": makeFallbackPreset(), "2": makeFallbackPreset(), "3": makeFallbackPreset() } };
    }
    if (!calc.damage.presets) calc.damage.presets = {};
    var idx = [1, 2, 3].indexOf(Number(calc.damage.activePreset)) >= 0 ? Number(calc.damage.activePreset) : 1;
    calc.damage.activePreset = idx;
    var key = String(idx);
    if (!calc.damage.presets[key]) calc.damage.presets[key] = makeFallbackPreset();
    return { calc: calc, dmg: calc.damage, presetKey: key, preset: calc.damage.presets[key] };
  }

  function renderIcon(iconKey, fallbackBadge) {
    var fbHtml = '<span class="pb-icon-badge">' + esc(fallbackBadge || "•") + "</span>";
    if (global.TWCalc && typeof global.TWCalc.renderCalcIcon === "function") {
      return global.TWCalc.renderCalcIcon(iconKey, fbHtml, "pb-ok-icon");
    }
    return '<span class="pb-ok-icon" aria-hidden="true">' + fbHtml + "</span>";
  }

  function applyItemToSlot(slotObj, item, typeCfg) {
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
  }

  function parseEtaLevel(v, fallback) {
    if (v === "" || v === null || v === undefined) return fallback;
    var n = Number(v);
    return Number.isFinite(n) ? Math.min(100, Math.max(0, Math.round(n))) : fallback;
  }

  function getEtaCap(lv) {
    if (global.TWCalcPhaseB && typeof global.TWCalcPhaseB.getEtaMaxDamage === "function") {
      return global.TWCalcPhaseB.getEtaMaxDamage(lv);
    }
    return parseEtaLevel(lv, 0) <= 0 ? 3000000 : 3160000;
  }

  function getItemsForSlot(slotKey, preset) {
    var list = (Array.isArray(_items) ? _items : []).filter(function (it) {
      if (!it) return false;
      var isSub = it.isSubWeapon === true || it.optionSlot === "손목";
      if (slotKey === "무기") return it.slot === "무기" && !isSub;
      if (slotKey === "손목") return it.slot === "손목" || isSub;
      return it.slot === slotKey;
    });
    if (preset && preset.character && preset.character !== "미지정" && global.TWCharRules && typeof global.TWCharRules.canEquipItem === "function") {
      list = list.filter(function (it) {
        return global.TWCharRules.canEquipItem(it, preset.character, preset.calcType, { strictStyle: true, targetSlot: slotKey });
      });
      list.sort(function (a, b) {
        var pa = global.TWCharRules.isItemPreferredForStyle(a, preset.character, preset.calcType, slotKey) ? 0 : 1;
        var pb = global.TWCharRules.isItemPreferredForStyle(b, preset.character, preset.calcType, slotKey) ? 0 : 1;
        if (pa !== pb) return pa - pb;
        return String(a.name || "").localeCompare(String(b.name || ""), "ko");
      });
    }
    return list;
  }

  /* ==========================================================================
   * Pure Calculation Engine
   * ========================================================================== */

  function resolveSkillDamage(preset, skill) {
    var delay = Number(preset.sienaDelayPct);
    var isYeonGyeok = skill && String(skill.name || "").indexOf("연격") >= 0;
    var bonusPct = 0;
    var bonusHits = 0;
    if (isYeonGyeok && [2, 6, 12, 16].indexOf(delay) >= 0) {
      bonusPct = delay >= 12 ? 20 : (delay === 6 ? 15 : 10);
      bonusHits = delay >= 12 ? 1 : 0;
    }
    return {
      skillPct: Math.max(0, (Number(preset.skillPct) || 0) + bonusPct),
      hits: Math.min(50, Math.max(1, Math.round(Number(preset.hits) || 1)) + bonusHits)
    };
  }

  function calculateDamage(overrideCalc) {
    var d = getData();
    var f = d.formula || { polishBonusFlat: 10, elementBase: 80, elementScale: 0.00625, elementMaxDiff: 80, comboBonusPct: 15, maxEnemyStatRedPct: 60, baseSeriesPct: 25 };
    var types = Array.isArray(d.calcTypes) && d.calcTypes.length ? d.calcTypes : [{ id: "STAB", label: "찌르기", primaryKey: "찌르기", secondaryKey: "베기", equipW1: 7.7, equipW2: 0.7, stat1Label: "STAB", stat2Label: "HACK", statW1: 2.1, statW2: 0.5 }];
    var chars = Array.isArray(d.characters) ? d.characters : [];
    var passivesMeta = Array.isArray(d.passives) ? d.passives : [];
    var partyMeta = Array.isArray(d.partySynergies) ? d.partySynergies : [];
    var bosses = Array.isArray(d.bosses) && d.bosses.length ? d.bosses : [{ id: "apeteria_normal", name: "아페테리아 (일반)", defCoeff: 15500, pierceCut: 19000, dmgRedPct: 35 }];

    var ctx = getDamageBlock(overrideCalc);
    var p = ctx.preset;
    var typeCfg = types.find(function (t) { return t.id === p.calcType; }) || types[0];
    var charCfg = chars.find(function (c) { return c.name === p.character; }) || chars[0] || { name: "나야트레이", traitBuffName: "섬", traitAtkPct: 10, skills: [] };
    var activeBoss = bosses.find(function (b) { return b.id === p.bossId; }) || bosses[0];

    var polishBonus = Number(f.polishBonusFlat) || 10;
    var slotResults = {};
    var totalPrimary = 0;
    var totalEnchP = 0;
    var totalSecondary = 0;
    var totalEnchS = 0;
    var equipCoeff = 0;
    var slotSienaPct = 0;
    var anyPolished = false;

    var isHybridType = typeCfg.id === "PHYSICAL_HYBRID" || typeCfg.id === "MBLADE";
    var pSlots = p.slots || {};
    SLOTS.forEach(function (sk) {
      var s = pSlots[sk] || { enabled: true, itemId: "", polished: false, baseP: 0, enchP: 0, baseS: 0, enchS: 0, abilP: 0, abilS: 0, sienaPct: 0 };
      var pol = s.polished ? polishBonus : 0;
      if (s.polished) anyPolished = true;
      var effP = (Number(s.baseP) || 0) + (Number(s.enchP) || 0) + pol + (Number(s.abilP) || 0);
      var effS = (Number(s.baseS) || 0) + (Number(s.enchS) || 0) + (isHybridType ? pol : 0) + (Number(s.abilS) || 0);
      var coeff = effP * Number(typeCfg.equipW1) + effS * Number(typeCfg.equipW2);
      if (s.enabled !== false) {
        totalPrimary += effP;
        totalEnchP += (Number(s.enchP) || 0) + pol;
        totalSecondary += effS;
        totalEnchS += (Number(s.enchS) || 0) + (isHybridType ? pol : 0);
        equipCoeff += coeff;
        slotSienaPct += Number(s.sienaPct) || 0;
      }
      slotResults[sk] = {
        enabled: s.enabled !== false,
        polished: Boolean(s.polished),
        effP: effP,
        effS: effS,
        coeff: coeff
      };
    });

    var stats = p.stats || { primary: 0, secondary: 0, dex: 0 };
    var statCoeff = (Number(stats.primary) || 0) * Number(typeCfg.statW1) + (Number(stats.secondary) || 0) * Number(typeCfg.statW2);
    var innerCoeff = Math.max(0, Math.round(Number(p.innerCoeff) || 0));
    var totalCoeff = equipCoeff + statCoeff + innerCoeff;

    // Passives aggregation
    var ps = p.passives || {};
    var pAtk = 0, pCrit = 0, pAdd = 0, pFinal = 0;
    passivesMeta.forEach(function (pm) {
      if (pm.kind === "toggle") {
        if (!ps[pm.id]) return;
        if (pm.id === "traitBuff") {
          pAtk += Number(charCfg.traitAtkPct) || Number((pm.effect || {}).atkPct) || 10;
        } else if (pm.effect) {
          pAtk += Number(pm.effect.atkPct) || 0;
          pCrit += Number(pm.effect.critPct) || 0;
          pAdd += Number(pm.effect.addPct) || 0;
          pFinal += Number(pm.effect.finalPct) || 0;
        }
      } else if (pm.kind === "select") {
        var lv = Math.max(0, Math.round(Number(ps[pm.id]) || 0));
        var gain = 0;
        if (Array.isArray(pm.values)) {
          gain = Number(pm.values[Math.min(pm.values.length - 1, lv)]) || 0;
        } else if (pm.stepPct) {
          gain = Math.min(Number(pm.maxLv) || 40, lv) * Number(pm.stepPct);
        }
        if (pm.targetField === "atkPct") pAtk += gain;
        else if (pm.targetField === "addPct") pAdd += gain;
        else if (pm.targetField === "finalPct") pFinal += gain;
        else if (pm.targetField === "critPct") pCrit += gain;
      }
    });

    // Party synergies aggregation
    var pt = p.party || {};
    var partyAtk = 0, partyTaken = 0, partyStatRed = 0;
    partyMeta.forEach(function (sy) {
      if (!pt[sy.id]) return;
      partyAtk += Number(sy.atkPct) || 0;
      partyTaken += Number(sy.takenPct) || 0;
      partyStatRed += Number(sy.statRedPct) || 0;
    });

    var ex = p.extra || {};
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
    if (rawStatRed > maxStatRed) capWarnings.push("능감 " + rawStatRed.toFixed(1) + "%/" + maxStatRed + "%");

    // Boss penetration checks (benchmark flag preserved for compact grid)
    var pierceChecks = bosses.map(function (b) {
      var effDef = Math.round(Number(b.defCoeff) * (1 - statRedPct / 100));
      var effCut = Math.round(Number(b.pierceCut) * (1 - statRedPct / 100));
      var status = totalCoeff >= effCut ? "ok" : (totalCoeff >= effDef ? "warn" : "short");
      return {
        id: b.id,
        name: b.name,
        benchmark: Boolean(b.benchmark),
        isSelected: b.id === activeBoss.id,
        dmgRedPct: Number(b.dmgRedPct) || 0,
        defCoeff: Number(b.defCoeff) || 0,
        pierceCut: Number(b.pierceCut) || 0,
        effDef: effDef,
        effCut: effCut,
        status: status,
        gap: totalCoeff - effCut
      };
    });

    var activeBossEval = pierceChecks.find(function (b) { return b.id === activeBoss.id; }) || pierceChecks[0];
    var netCoeff = Math.max(1, totalCoeff - activeBossEval.effDef);

    var element = Math.max(0, Number(p.element) || 0);
    var maxElDiff = Number(f.elementMaxDiff) || 80;
    var elDiff = Math.min(maxElDiff, Math.max(0, element - (Number(f.elementBase) || 80)));
    var elementMult = 1 + elDiff * (Number(f.elementScale) || 0.00625);
    var comboMult = p.combo ? (1 + (Number(f.comboBonusPct) || 15) / 100) : 1;
    var curSkillObj = (charCfg.skills || [])[Number(p.skillIdx) || 0] || null;
    var skillDamage = resolveSkillDamage(p, curSkillObj);
    var skillPct = skillDamage.skillPct;
    var critPct = Math.max(0, Number(p.critPct) || 0);
    var totalCritPct = critPct + critBonusPct;
    var hits = skillDamage.hits;
    var etaLevel = parseEtaLevel(p.etaLevel, 0);
    var weaponAdd = Math.max(0, Math.round(Number(p.weaponAdd) || 0));

    var baseOneHit = netCoeff * (skillPct / 100) * elementMult * comboMult;
    // Post-cap addPct rule unified with #7 One-Kill and my-build.js
    var multProduct =
      (1 + atkPct / 100) *
      (1 + seriesPct / 100) *
      (1 + sienaPct / 100) *
      (1 + finalPct / 100) *
      (1 + takenPct / 100) *
      (1 - activeBossEval.dmgRedPct / 100);
    var flatDmgPerHit = Math.round(Number(p.flatDmgPerHit) || 0);
    var rawCritHit = Math.floor(baseOneHit * multProduct * (totalCritPct / 100)) + flatDmgPerHit;
    var etaCap = getEtaCap(etaLevel);
    var cappedHit = Math.min(etaCap, rawCritHit);
    var isCapped = rawCritHit >= etaCap;
    var baseSkillTotal = (cappedHit * hits) + weaponAdd;
    var totalSkillDmg = Math.floor(baseSkillTotal * (1 + addPct / 100));
    var addDmgPart = totalSkillDmg - baseSkillTotal;
    var weaponPart = weaponAdd;

    return {
      presetKey: ctx.presetKey,
      presetIdx: ctx.dmg.activePreset,
      preset: p,
      typeCfg: typeCfg,
      charCfg: charCfg,
      activeBoss: activeBossEval,
      slotResults: slotResults,
      anyPolished: anyPolished,
      totals: {
        primary: totalPrimary,
        enchP: totalEnchP,
        secondary: totalSecondary,
        enchS: totalEnchS,
        equipCoeff: equipCoeff,
        statCoeff: statCoeff,
        innerCoeff: innerCoeff,
        totalCoeff: totalCoeff
      },
      mults: {
        atkPct: atkPct,
        seriesPct: seriesPct,
        addPct: addPct,
        sienaPct: sienaPct,
        critBonusPct: critBonusPct,
        totalCritPct: totalCritPct,
        finalPct: finalPct,
        takenPct: takenPct,
        statRedPct: statRedPct,
        elementMult: elementMult,
        comboMult: comboMult,
        multProduct: multProduct
      },
      capWarnings: capWarnings,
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
      }
    };
  }

  /* ==========================================================================
   * HTML Builders
   * ========================================================================== */

  function buildHeroHtml(sum) {
    var dm = sum.damage;
    return (
      '<div class="calc-hero-top">' +
        '<div class="calc-hero-badge-wrap">' +
          '<span class="calc-hero-eyebrow">' + esc(sum.activeBoss.name) + " · " + esc(sum.charCfg.name) + " (" + esc(sum.typeCfg.label) + ")</span>" +
          '<div class="ok-hero-verdict">' +
            (dm.isCapped
              ? '<span class="dmg-cap-badge is-cap">에타 맥뎀 도달</span>'
              : '<span class="dmg-cap-badge">미달 (' + fmtDec((dm.rawCritHit / dm.etaCap) * 100, 1) + "%)</span>") +
            '<span class="ok-hero-caption">1스킬 (' + dm.hits + "타) 총 예상</span>" +
          "</div>" +
        "</div>" +
        '<div class="calc-hero-metric buff-hero-metric">' +
          '<span class="calc-hero-value">' + fmtNum(dm.totalSkillDmg) + "</span>" +
          '<span class="calc-hero-unit">1타 ' + fmtNum(dm.cappedHit) + " / 상한 " + fmtNum(dm.etaCap) + "</span>" +
        "</div>" +
      "</div>" +
      '<div class="buff-facts-row">' +
        '<span class="buff-fact-pill is-accent"><em>총 계수</em><b>' + fmtDec(sum.totals.totalCoeff, 1) + "</b></span>" +
        '<span class="buff-fact-pill"><em>주 합계</em><b>' + fmtNum(sum.totals.primary) + "</b></span>" +
        '<span class="buff-fact-pill"><em>부 합계</em><b>' + fmtNum(sum.totals.secondary) + "</b></span>" +
        '<span class="buff-fact-pill"><em>유효 계수</em><b>' + fmtDec(dm.netCoeff, 1) + "</b></span>" +
      "</div>"
    );
  }

  function buildMultGridHtml(sum) {
    var m = sum.mults;
    var items = [
      ["공격 피해량", "+" + fmtDec(m.atkPct, 1) + "%"],
      ["계열 공격력", "+" + fmtDec(m.seriesPct, 1) + "%"],
      ["추가 피해량", "+" + fmtDec(m.addPct, 1) + "%"],
      ["시에나 공격력", "+" + fmtDec(m.sienaPct, 1) + "%"],
      ["치명타 보너스", "+" + fmtDec(m.critBonusPct, 1) + "%"],
      ["최종 대미지", "+" + fmtDec(m.finalPct, 2) + "%"],
      ["적 받피증", "+" + fmtDec(m.takenPct, 1) + "%"],
      ["적 능감 (최대60%)", "-" + fmtDec(m.statRedPct, 1) + "%"]
    ];
    return items.map(function (it) {
      return '<div class="dmg-mult-item"><span>' + esc(it[0]) + "</span><b>" + esc(it[1]) + "</b></div>";
    }).join("");
  }

  function buildCapWarnHtml(sum) {
    if (!sum || !Array.isArray(sum.capWarnings) || !sum.capWarnings.length) return "";
    return '<div class="pa-warn-banner" style="margin-top:8px;"><strong>상한(CAP) 초과:</strong> ' + esc(sum.capWarnings.join(" · ")) + " (실제 계산은 상한값으로 고정 적용됨)</div>";
  }

  function buildPierceGridHtml(sum) {
    var hasBm = sum.pierceChecks.some(function (b) { return b.benchmark; });
    var shown = hasBm
      ? sum.pierceChecks.filter(function (b) { return b.benchmark || b.isSelected; })
      : sum.pierceChecks;
    shown.sort(function (a, b) {
      if (a.isSelected && !a.benchmark && !(b.isSelected && !b.benchmark)) return -1;
      if (b.isSelected && !b.benchmark && !(a.isSelected && !a.benchmark)) return 1;
      return 0;
    });
    return shown.map(function (b) {
      var lbl = b.status === "ok" ? "관통" : (b.status === "warn" ? "경계" : "부족");
      var gapStr = b.gap >= 0 ? ("+" + fmtNum(b.gap)) : fmtNum(b.gap);
      var selCls = b.isSelected ? " is-selected" : "";
      return (
        '<div class="dmg-pierce-card is-' + b.status + selCls + '">' +
          '<div class="dmg-pierce-head"><strong>' + (b.isSelected ? "⚔ " : "") + esc(b.name) + '</strong><span class="dmg-pierce-tag">' + lbl + "</span></div>" +
          '<div class="dmg-pierce-meta">방어 ' + fmtNum(b.effDef) + " · 컷 " + fmtNum(b.effCut) + " (차이 " + gapStr + ")</div>" +
        "</div>"
      );
    }).join("");
  }

  function buildStepsHtml(sum) {
    var dm = sum.damage;
    var rows = [
      ["장비 계수 (10부위)", fmtDec(sum.totals.equipCoeff, 1)],
      ["캐릭터 스탯 계수", fmtDec(sum.totals.statCoeff, 1)],
      ["내실 고정 계수 (코어·렐릭·커프)", fmtNum(sum.totals.innerCoeff || 0)],
      ["총 합산 계수", fmtDec(sum.totals.totalCoeff, 1)],
      ["유효 계수 (보스 방어 차감)", fmtDec(dm.netCoeff, 1)],
      ["속성 / 콤보 배율", "×" + fmtDec(sum.mults.elementMult, 2) + " / ×" + fmtDec(sum.mults.comboMult, 2)],
      ["원시 1타 크리 대미지", fmtNum(dm.rawCritHit)],
      [(parseEtaLevel(sum.preset.etaLevel, 0) === 0 ? "에타 미개방(Lv 0) 상한 적용 1타" : ("에타 Lv " + parseEtaLevel(sum.preset.etaLevel, 0) + " 상한 적용 1타")), fmtNum(dm.cappedHit) + (dm.isCapped ? " (캡)" : "")],
      ["무기 추가 대미지", "+" + fmtNum(dm.weaponAdd)],
      ["후행 추가 피해량 (+" + fmtDec(sum.mults.addPct, 1) + "%)", "+" + fmtNum(dm.addDmgPart || 0)]
    ];
    var body = rows.map(function (r) {
      return "<tr><td>" + esc(r[0]) + '</td><td class="num"><strong>' + esc(r[1]) + "</strong></td></tr>";
    }).join("");
    var foot = '<tr><td><strong>1스킬 총 예상 (' + dm.hits + '타)</strong></td><td class="num"><strong>' + fmtNum(dm.totalSkillDmg) + "</strong></td></tr>";
    return { body: body, foot: foot };
  }

  function render(containerEl) {
    var ws = containerEl || $("calcWorkspace");
    if (!ws) return;
    var d = getData();
    var types = Array.isArray(d.calcTypes) ? d.calcTypes : [];
    var chars = Array.isArray(d.characters) ? d.characters : [];
    var slotsMeta = Array.isArray(d.slots) ? d.slots : [];
    var passivesMeta = Array.isArray(d.passives) ? d.passives : [];
    var partyMeta = Array.isArray(d.partySynergies) ? d.partySynergies : [];
    var bosses = Array.isArray(d.bosses) ? d.bosses : [];
    if (global.TWCalc && global.TWCalc.renderMonsterPicker && !global.TWCalc.renderMonsterPicker("damage")) return;
    var sum = calculateDamage();
    var p = sum.preset;
    var steps = buildStepsHtml(sum);

    var charOpts = chars.map(function (c) {
      return '<option value="' + esc(c.name) + '"' + (p.character === c.name ? " selected" : "") + ">" + esc(c.name) + "</option>";
    }).join("");
    var typeOpts = types.map(function (t) {
      return '<option value="' + esc(t.id) + '"' + (p.calcType === t.id ? " selected" : "") + ">" + esc(t.label) + "</option>";
    }).join("");
    var allCharSkills = (sum.charCfg.skills || []).map(function (sk, idx) { return { sk: sk, idx: idx }; });
    var matchedTypeSkills = allCharSkills.filter(function (x) { return !x.sk.calcType || x.sk.calcType === p.calcType; });
    var orderedSkills = matchedTypeSkills.length > 0 ? matchedTypeSkills : allCharSkills;
    var skillOpts = orderedSkills.map(function (entry) {
      var sk = entry.sk;
      var roleTag = sk.role ? ("[" + sk.role + "] ") : "";
      return '<option value="' + entry.idx + '"' + (Number(p.skillIdx) === entry.idx ? " selected" : "") + ">" + esc(roleTag + sk.name) + " (" + sk.skillPct + "% × " + sk.hits + "타)</option>";
    }).join("");
    var bossGroups = {};
    var bossOrder = [];
    bosses.forEach(function (b) {
      var grp = b.group || "기타 보스";
      if (!bossGroups[grp]) { bossGroups[grp] = []; bossOrder.push(grp); }
      bossGroups[grp].push(b);
    });
    var bossOpts = bossOrder.map(function (grp) {
      var opts = bossGroups[grp].map(function (b) {
        var meta = Number(b.acc) > 0 ? (" (명 " + fmtNum(b.acc) + " · 크 " + fmtNum(b.crit) + ")") : "";
        return '<option value="' + esc(b.id) + '"' + (p.bossId === b.id ? " selected" : "") + ">" + esc(b.name) + meta + "</option>";
      }).join("");
      return '<optgroup label="' + esc(grp) + '">' + opts + "</optgroup>";
    }).join("");

    var presetBtns = [1, 2, 3].map(function (num) {
      var active = sum.presetIdx === num;
      return '<button type="button" class="buff-base-chip' + (active ? " is-active" : "") + '" data-pc-action="preset" data-preset="' + num + '" aria-pressed="' + String(active) + '">프리셋 ' + num + "</button>";
    }).join("");

    var passivesHtml = passivesMeta.map(function (pm) {
      if (pm.kind === "toggle") {
        var lbl = pm.id === "traitBuff" ? ("고유 버프 (" + sum.charCfg.traitBuffName + ")") : pm.name;
        var checked = Boolean(p.passives && p.passives[pm.id]);
        return (
          '<label class="dmg-passive-item' + (checked ? " is-active" : "") + '">' +
            '<input type="checkbox" class="buff-card-check" data-pc-check="passive" data-id="' + esc(pm.id) + '"' + (checked ? " checked" : "") + " />" +
            renderIcon(pm.iconKey, pm.fallbackBadge) +
            "<span>" + esc(lbl) + "</span>" +
          "</label>"
        );
      }
      var curLv = Number((p.passives || {})[pm.id]) || 0;
      var maxLv = Array.isArray(pm.values) ? pm.values.length - 1 : (Number(pm.maxLv) || 40);
      var opts = "";
      for (var lv = 0; lv <= maxLv; lv++) {
        var g = Array.isArray(pm.values) ? pm.values[lv] : (lv * Number(pm.stepPct || 0));
        opts += '<option value="' + lv + '"' + (curLv === lv ? " selected" : "") + ">LV" + lv + " (+" + (Number.isInteger(g) ? g : g.toFixed(2)) + "%)</option>";
      }
      return (
        '<label class="dmg-passive-select">' +
          '<span class="ok-extra-label">' + renderIcon(pm.iconKey, pm.fallbackBadge) + "<span>" + esc(pm.name) + "</span></span>" +
          '<select class="select-input" data-pc-select="passive" data-id="' + esc(pm.id) + '">' + opts + "</select>" +
        "</label>"
      );
    }).join("");

    var partyHtml = partyMeta.map(function (sy) {
      var on = Boolean(p.party && p.party[sy.id]);
      var tips = [];
      if (sy.atkPct) tips.push("공피+" + sy.atkPct + "%");
      if (sy.takenPct) tips.push("받피+" + sy.takenPct + "%");
      if (sy.statRedPct) tips.push("능감-" + sy.statRedPct + "%");
      return (
        '<button type="button" class="buff-base-chip dmg-synergy-btn' + (on ? " is-active" : "") + '" data-pc-action="party-toggle" data-id="' + esc(sy.id) + '" title="' + esc(tips.join(" · ")) + '">' +
          esc(sy.name) +
        "</button>"
      );
    }).join("");

    var extraMeta = [
      ["atk", "공격 피해량"], ["series", "계열 공격력"], ["add", "추가 피해량"], ["siena", "시에나 공격력"],
      ["crit", "치명타 배율"], ["final", "최종 대미지"], ["taken", "적 받피증"], ["statRed", "적 능감"]
    ];
    var extraHtml = extraMeta.map(function (em) {
      return (
        '<label class="pa-field"><span>' + esc(em[1]) + ' (%)</span>' +
          '<input type="number" step="0.5" class="text-input calc-num-input" data-pc-input="extra" data-field="' + em[0] + '" value="' + (Number((p.extra || {})[em[0]]) || 0) + '" />' +
        "</label>"
      );
    }).join("");

    var slotRowsHtml = slotsMeta.map(function (sm) {
      var sk = sm.key;
      var s = (p.slots || {})[sk] || { enabled: true, itemId: "", polished: false, baseP: 0, enchP: 0, baseS: 0, enchS: 0, abilP: 0, sienaPct: 0 };
      var sr = sum.slotResults[sk];
      var slotItems = getItemsForSlot(sk, p);
      var picked = s.itemId ? (Array.isArray(_items) ? _items.find(function (it) { return it && it.id === s.itemId; }) : null) : null;
      var extraKeepOpt = "";
      if (picked && !slotItems.some(function (it) { return it.id === picked.id; })) {
        extraKeepOpt = '<option value="' + esc(picked.id) + '" selected>' + esc(picked.name) + " (⚠️ 계열 불일치)</option>";
      }
      var slotThumbHtml = (global.TWCalc && typeof global.TWCalc.renderItemThumb === "function")
        ? global.TWCalc.renderItemThumb(picked, sk, "dmg-slot-thumb")
        : "";
      var itemOpts = '<option value="">직접 입력</option>' + extraKeepOpt + slotItems.map(function (it) {
        var nonPref = ((sk === "갑옷" || sk === "손목") && p.character && global.TWCharRules && !global.TWCharRules.isItemPreferredForStyle(it, p.character, p.calcType, sk)) ? " (비추천 · 타 계열)" : "";
        return '<option value="' + esc(it.id) + '"' + (s.itemId === it.id ? " selected" : "") + ">" + esc(it.name) + nonPref + "</option>";
      }).join("");
      return (
        '<tr class="dmg-slot-row' + (sr.enabled ? "" : " is-off") + '" data-pc-slot-row="' + esc(sk) + '">' +
          '<td><label class="dmg-slot-check"><input type="checkbox" data-pc-check="slot-on" data-slot="' + esc(sk) + '"' + (sr.enabled ? " checked" : "") + " /><strong>" + esc(sm.label) + "</strong></label></td>" +
          '<td><div class="dmg-slot-pick-wrap">' + slotThumbHtml + '<select class="select-input dmg-slot-item" data-pc-select="slot-item" data-slot="' + esc(sk) + '">' + itemOpts + "</select></div></td>" +
          '<td class="center"><button type="button" class="dmg-polish-btn' + (sr.polished ? " is-on" : "") + '" data-pc-action="slot-polish" data-slot="' + esc(sk) + '" title="' + esc(sm.polishLabel) + ' (+10)">' + esc(sm.polishLabel) + "</button></td>" +
          '<td><input type="number" min="0" class="dmg-tbl-input" data-pc-slot-input="baseP" data-slot="' + esc(sk) + '" value="' + (Number(s.baseP) || 0) + '" /></td>' +
          '<td><input type="number" min="0" class="dmg-tbl-input" data-pc-slot-input="enchP" data-slot="' + esc(sk) + '" value="' + (Number(s.enchP) || 0) + '" /></td>' +
          '<td><input type="number" min="0" class="dmg-tbl-input" data-pc-slot-input="baseS" data-slot="' + esc(sk) + '" value="' + (Number(s.baseS) || 0) + '" /></td>' +
          '<td><input type="number" min="0" class="dmg-tbl-input" data-pc-slot-input="enchS" data-slot="' + esc(sk) + '" value="' + (Number(s.enchS) || 0) + '" /></td>' +
          '<td><input type="number" min="0" class="dmg-tbl-input" data-pc-slot-input="abilP" data-slot="' + esc(sk) + '" value="' + (Number(s.abilP) || 0) + '" /></td>' +
          '<td><input type="number" min="0" step="0.5" class="dmg-tbl-input" data-pc-slot-input="sienaPct" data-slot="' + esc(sk) + '" value="' + (Number(s.sienaPct) || 0) + '" /></td>' +
          '<td class="num"><strong id="dmgSlotCoeff_' + esc(sk) + '">' + fmtDec(sr.coeff, 1) + "</strong></td>" +
        "</tr>"
      );
    }).join("");

    ws.innerHTML =
      '<div class="calc-shell" data-phase-c-mode="damage">' +
        '<section class="calc-top-bar buff-top-bar">' +
          '<div class="calc-top-row">' +
            '<div class="calc-top-title">' +
              '<span class="calc-eyebrow">10부위 계수 · 8대 배율 · 7보스 방어 관통 · 에타 맥뎀 캡</span>' +
              "<h2>계수 · 대미지 계산기</h2>" +
            "</div>" +
            '<div class="calc-top-controls">' +
              '<button type="button" class="btn btn-sm btn-soft" data-pc-action="import-hit">명중 장비·DEX (#1)</button>' +
              '<button type="button" class="btn btn-sm btn-soft" data-pc-action="import-weapon">무기 추뎀 (#6)</button>' +
              '<button type="button" class="btn btn-sm btn-ghost" data-pc-action="copy-preset">다음 프리셋에 복사</button>' +
              '<button type="button" class="btn btn-sm btn-ghost" data-pc-action="reset-preset">프리셋 초기화</button>' +
            "</div>" +
          "</div>" +
          '<div class="dmg-preset-row">' +
            '<label class="dmg-inline-pick"><span>캐릭터</span><select class="select-input" data-pc-select="character">' + charOpts + "</select></label>" +
            '<label class="dmg-inline-pick"><span>계산 타입</span><select class="select-input" data-pc-select="calcType">' + typeOpts + "</select></label>" +
            '<div class="buff-base-chips">' + presetBtns + "</div>" +
          "</div>" +
        "</section>" +

        '<div class="calc-hub-layout">' +
          '<div class="calc-inputs-col">' +
            '<section class="calc-step-card">' +
              '<div class="calc-step-head">' +
                '<div class="calc-step-title"><span class="calc-step-no">1</span><h3>스킬 · 기본 정보 · 캐릭터 스탯</h3></div>' +
                '<label class="pa-check-row pa-inline-check"><input type="checkbox" data-pc-check="combo"' + (p.combo ? " checked" : "") + " /><span>콤보 (+15%)</span></label>" +
              "</div>" +
              '<div class="pa-form-grid ok-stats-grid">' +
                '<label class="pa-field"><span>스킬 프리셋</span><select class="select-input" data-pc-select="skill">' + skillOpts + "</select></label>" +
                '<label class="pa-field"><span>(연격) 시에나 중딜 감소</span><select class="select-input" data-pc-select="sienaDelay">' +
                  [0, 2, 6, 12, 16].map(function (v) {
                    var lbl = v === 0 ? "미적용 (0%)" : (v + "% (연격 " + (v >= 12 ? "+20%·+1타" : (v >= 6 ? "+15%" : "+10%")) + ")");
                    return '<option value="' + v + '"' + (Number(p.sienaDelayPct) === v ? " selected" : "") + ">" + lbl + "</option>";
                  }).join("") +
                "</select></label>" +
                '<label class="pa-field"><span>에타 레벨 (0=미개방 · 맥뎀 상한)</span><input type="number" min="0" max="100" class="text-input calc-num-input" data-pc-input="etaLevel" value="' + parseEtaLevel(p.etaLevel, 0) + '" /></label>' +
                '<label class="pa-field"><span>스킬 배율 (%)</span><input type="number" min="0" step="10" class="text-input calc-num-input" data-pc-input="skillPct" value="' + (Number(p.skillPct) || 0) + '" /></label>' +
                '<label class="pa-field"><span>크리티컬 배율 (%)</span><input type="number" min="0" step="10" class="text-input calc-num-input" data-pc-input="critPct" value="' + (Number(p.critPct) || 0) + '" /></label>' +
                '<label class="pa-field"><span>타수</span><input type="number" min="1" max="50" class="text-input calc-num-input" data-pc-input="hits" value="' + (Number(p.hits) || 1) + '" /></label>' +
                '<label class="pa-field"><span>속성 값</span><input type="number" min="0" step="5" class="text-input calc-num-input" data-pc-input="element" value="' + (Number(p.element) || 0) + '" /></label>' +
                '<label class="pa-field"><span>무기 추가 대미지</span><input type="number" min="0" step="10000" class="text-input calc-num-input" data-pc-input="weaponAdd" value="' + (Number(p.weaponAdd) || 0) + '" /></label>' +
                '<label class="pa-field"><span>' + esc(sum.typeCfg.stat1Label) + ' (×' + sum.typeCfg.statW1 + ')</span><input type="number" min="0" class="text-input calc-num-input" data-pc-input="stat" data-field="primary" value="' + (Number((p.stats || {}).primary) || 0) + '" /></label>' +
                '<label class="pa-field"><span>' + esc(sum.typeCfg.stat2Label) + ' (×' + sum.typeCfg.statW2 + ')</span><input type="number" min="0" class="text-input calc-num-input" data-pc-input="stat" data-field="secondary" value="' + (Number((p.stats || {}).secondary) || 0) + '" /></label>' +
                '<label class="pa-field"><span>DEX (참고용)</span><input type="number" min="0" class="text-input calc-num-input" data-pc-input="stat" data-field="dex" value="' + (Number((p.stats || {}).dex) || 0) + '" /></label>' +
                '<label class="pa-field"><span>내실 계수 (코어·렐릭·커프)</span><input type="number" min="0" step="100" class="text-input calc-num-input" data-pc-input="innerCoeff" value="' + (Number(p.innerCoeff) || 0) + '" /></label>' +
              "</div>" +
            "</section>" +

            '<section class="calc-step-card">' +
              '<div class="calc-step-head">' +
                '<div class="calc-step-title"><span class="calc-step-no">2</span><h3>패시브 · 파티 시너지 · 추가 보정</h3></div>' +
              "</div>" +
              '<div class="dmg-passive-grid">' + passivesHtml + "</div>" +
              '<p class="buff-sub-title">파티 시너지 (7종)</p>' +
              '<div class="dmg-synergy-chips">' + partyHtml + "</div>" +
              '<p class="buff-sub-title">추가 보정 (%)</p>' +
              '<div class="dmg-extra-grid">' + extraHtml + "</div>" +
            "</section>" +
          "</div>" +

          '<aside class="calc-result-col">' +
            '<section class="calc-step-card">' +
              '<div class="calc-step-head">' +
                '<div class="calc-step-title"><span class="calc-step-no">⚔</span><h3>목표 보스 선택</h3></div>' +
              "</div>" +
              '<select class="select-input" data-pc-select="boss">' + bossOpts + "</select>" +
            "</section>" +

            '<section class="calc-hero-card buff-hero-card" id="dmgHeroCard">' + buildHeroHtml(sum) + "</section>" +

            '<section class="calc-step-card">' +
              '<div class="calc-step-head"><div class="calc-step-title"><span class="calc-step-no">×</span><h3>8대 배율 합계</h3></div></div>' +
              '<div class="dmg-mult-grid" id="dmgMultGrid">' + buildMultGridHtml(sum) + "</div>" +
              '<div id="dmgCapWarnBox">' + buildCapWarnHtml(sum) + "</div>" +
            "</section>" +

            '<section class="calc-step-card">' +
              '<div class="calc-step-head"><div class="calc-step-title"><span class="calc-step-no">🛡</span><h3>보스 방어 관통 점검 (7종)</h3></div></div>' +
              '<div class="dmg-pierce-grid" id="dmgPierceGrid">' + buildPierceGridHtml(sum) + "</div>" +
            "</section>" +

            '<section class="calc-step-card">' +
              '<div class="calc-step-head"><div class="calc-step-title"><span class="calc-step-no">∑</span><h3>계산 과정</h3></div></div>' +
              '<table class="calc-steps-table">' +
                '<tbody id="dmgStepsBody">' + steps.body + "</tbody>" +
                '<tfoot id="dmgStepsFoot">' + steps.foot + "</tfoot>" +
              "</table>" +
            "</section>" +

            '<details class="calc-formula-details">' +
              "<summary>계수 · 대미지 계산 공식 안내 (CALC_FORMULAS.md)</summary>" +
              '<div class="calc-formula-body">' +
                "<p><strong>부위 계수</strong> = (주 기본+인챈트+연마+어빌) × 주가중치 + (부 기본+인챈트) × 부가중치</p>" +
                "<p><strong>1타 대미지</strong> = 내림(유효계수 × 스킬배율 × 속성 × 콤보 × 8대배율곱 × 크리배율 × 보스피감)</p>" +
                "<p><strong>상수 수정:</strong> <code>data/calc-damage.json</code> 편집 후 <code>python3 scripts/sync_data_js.py</code> 실행</p>" +
              "</div>" +
            "</details>" +
          "</aside>" +
        "</div>" +

        '<section class="calc-step-card">' +
          '<div class="calc-step-head">' +
            '<div class="calc-step-title"><span class="calc-step-no">3</span><h3>10부위 장비 계수 테이블</h3></div>' +
            '<button type="button" class="btn btn-sm btn-soft" data-pc-action="polish-all">' + (sum.anyPolished ? "전체 연마·광택 끄기" : "전체 연마·광택 켜기 (+10)") + "</button>" +
          "</div>" +
          '<div class="dmg-coef-table-wrap">' +
            '<table class="dmg-coef-table">' +
              "<thead><tr>" +
                "<th>부위</th><th>장비 선택</th><th>연마/광택</th>" +
                "<th>" + esc(sum.typeCfg.primaryKey) + " 기본</th><th>" + esc(sum.typeCfg.primaryKey) + " 인챈트</th>" +
                "<th>" + esc(sum.typeCfg.secondaryKey) + " 기본</th><th>" + esc(sum.typeCfg.secondaryKey) + " 인챈트</th>" +
                "<th>어빌리티</th><th>시에나%</th><th class=\"num\">부위 계수</th>" +
              "</tr></thead>" +
              "<tbody>" + slotRowsHtml + "</tbody>" +
              '<tfoot id="dmgTableFoot"><tr><td colspan="9"><strong>10부위 장비 계수 합계</strong> (주 ' + fmtNum(sum.totals.primary) + " / 부 " + fmtNum(sum.totals.secondary) + ')</td><td class="num"><strong>' + fmtDec(sum.totals.equipCoeff, 1) + "</strong></td></tr></tfoot>" +
            "</table>" +
          "</div>" +
        "</section>" +
      "</div>";
  }

  function updateLiveResults() {
    var sum = calculateDamage();
    var h = $("dmgHeroCard");
    if (h) h.innerHTML = buildHeroHtml(sum);
    var mg = $("dmgMultGrid");
    if (mg) mg.innerHTML = buildMultGridHtml(sum);
    var cw = $("dmgCapWarnBox");
    if (cw) cw.innerHTML = buildCapWarnHtml(sum);
    var pg = $("dmgPierceGrid");
    if (pg) pg.innerHTML = buildPierceGridHtml(sum);
    var st = buildStepsHtml(sum);
    var sb = $("dmgStepsBody");
    var sf = $("dmgStepsFoot");
    if (sb) sb.innerHTML = st.body;
    if (sf) sf.innerHTML = st.foot;
    SLOTS.forEach(function (sk) {
      var cel = $("dmgSlotCoeff_" + sk);
      if (cel) cel.textContent = fmtDec(sum.slotResults[sk].coeff, 1);
    });
    var tf = $("dmgTableFoot");
    if (tf) {
      tf.innerHTML = '<tr><td colspan="9"><strong>10부위 장비 계수 합계</strong> (주 ' + fmtNum(sum.totals.primary) + " / 부 " + fmtNum(sum.totals.secondary) + ')</td><td class="num"><strong>' + fmtDec(sum.totals.equipCoeff, 1) + "</strong></td></tr>";
    }
  }

  function bindEvents() {
    if (_bound) return;
    var ws = $("calcWorkspace");
    if (!ws) return;
    _bound = true;

    ws.addEventListener("input", function (e) {
      if (!ws.querySelector('[data-phase-c-mode="damage"]')) return;
      var t = e.target;
      var ctx = getDamageBlock();
      var p = ctx.preset;

      if (t.dataset.pcSlotInput) {
        var sk = t.dataset.slot;
        var sf = t.dataset.pcSlotInput;
        var val = t.value === "" ? 0 : Number(t.value);
        if (!Number.isFinite(val)) return;
        if (!p.slots[sk]) p.slots[sk] = { enabled: true, itemId: "", polished: false, baseP: 0, enchP: 0, baseS: 0, enchS: 0, abilP: 0, sienaPct: 0 };
        p.slots[sk][sf] = Math.max(0, sf === "sienaPct" ? val : Math.round(val));
        saveCalcState(ctx.calc);
        updateLiveResults();
        return;
      }

      var key = t.dataset.pcInput;
      if (!key) return;
      var num = t.value === "" ? 0 : Number(t.value);
      if (!Number.isFinite(num)) return;

      if (key === "stat") {
        p.stats[t.dataset.field] = Math.max(0, Math.round(num));
      } else if (key === "extra") {
        p.extra[t.dataset.field] = Math.round(num * 100) / 100;
      } else if (key === "etaLevel") {
        p.etaLevel = parseEtaLevel(t.value, 0);
      } else if (key === "hits") {
        p.hits = Math.min(50, Math.max(1, Math.round(num)));
      } else {
        p[key] = Math.max(0, key === "skillPct" || key === "critPct" ? num : Math.round(num));
      }
      saveCalcState(ctx.calc);
      updateLiveResults();
    });

    ws.addEventListener("change", function (e) {
      if (!ws.querySelector('[data-phase-c-mode="damage"]')) return;
      var t = e.target;
      var ctx = getDamageBlock();
      var p = ctx.preset;

      if (t.dataset.pcCheck === "combo") {
        p.combo = Boolean(t.checked);
        saveCalcState(ctx.calc);
        updateLiveResults();
      } else if (t.dataset.pcCheck === "passive") {
        p.passives[t.dataset.id] = Boolean(t.checked);
        saveCalcState(ctx.calc);
        var wrap = t.closest(".dmg-passive-item");
        if (wrap) wrap.classList.toggle("is-active", Boolean(t.checked));
        updateLiveResults();
      } else if (t.dataset.pcCheck === "slot-on") {
        var skOn = t.dataset.slot;
        p.slots[skOn].enabled = Boolean(t.checked);
        saveCalcState(ctx.calc);
        var tr = ws.querySelector('[data-pc-slot-row="' + skOn + '"]');
        if (tr) tr.classList.toggle("is-off", !t.checked);
        updateLiveResults();
      } else if (t.dataset.pcSelect === "passive") {
        p.passives[t.dataset.id] = Math.max(0, Number(t.value) || 0);
        saveCalcState(ctx.calc);
        updateLiveResults();
      } else if (t.dataset.pcSelect === "sienaDelay") {
        p.sienaDelayPct = Math.max(0, Number(t.value) || 0);
        saveCalcState(ctx.calc);
        updateLiveResults();
      } else if (t.dataset.pcSelect === "boss") {
        p.bossId = t.value;
        saveCalcState(ctx.calc);
        if (global.TWCalc && global.TWCalc.renderMonsterPicker) global.TWCalc.renderMonsterPicker("damage");
        updateLiveResults();
      } else if (t.dataset.pcSelect === "character") {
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
        render(ws);
      } else if (t.dataset.pcSelect === "calcType") {
        p.calcType = t.value;
        var tc = (getData().calcTypes || []).find(function (x) { return x.id === p.calcType; });
        if (tc) {
          SLOTS.forEach(function (sk) {
            if (p.slots[sk] && p.slots[sk].itemId) {
              var it = (_items || []).find(function (x) { return x.id === p.slots[sk].itemId; });
              if (it) applyItemToSlot(p.slots[sk], it, tc);
            }
          });
        }
        saveCalcState(ctx.calc);
        render(ws);
      } else if (t.dataset.pcSelect === "skill") {
        var sIdx = Number(t.value) || 0;
        var ch2 = (getData().characters || []).find(function (c) { return c.name === p.character; });
        if (ch2 && ch2.skills && ch2.skills[sIdx]) {
          p.skillIdx = sIdx;
          p.skillPct = ch2.skills[sIdx].skillPct;
          p.critPct = ch2.skills[sIdx].critPct;
          p.hits = ch2.skills[sIdx].hits;
        }
        saveCalcState(ctx.calc);
        render(ws);
      } else if (t.dataset.pcSelect === "slot-item") {
        var skIt = t.dataset.slot;
        var pickedId = t.value || "";
        p.slots[skIt].itemId = pickedId;
        if (pickedId) {
          var item = (_items || []).find(function (x) { return x.id === pickedId; });
          var tc2 = (getData().calcTypes || []).find(function (x) { return x.id === p.calcType; });
          if (item && tc2) applyItemToSlot(p.slots[skIt], item, tc2);
        }
        saveCalcState(ctx.calc);
        render(ws);
      }
    });

    ws.addEventListener("click", function (e) {
      if (!ws.querySelector('[data-phase-c-mode="damage"]')) return;
      var btn = e.target.closest("[data-pc-action]");
      if (!btn) return;
      var action = btn.dataset.pcAction;
      var ctx = getDamageBlock();
      var p = ctx.preset;

      if (action === "preset") {
        ctx.dmg.activePreset = Number(btn.dataset.preset) || 1;
        saveCalcState(ctx.calc);
        render(ws);
      } else if (action === "copy-preset") {
        var nextIdx = (ctx.dmg.activePreset % 3) + 1;
        ctx.dmg.presets[String(nextIdx)] = cloneObj(p);
        ctx.dmg.activePreset = nextIdx;
        saveCalcState(ctx.calc);
        render(ws);
        _callbacks.onToast("프리셋 " + nextIdx + "번에 현재 설정을 복사했습니다.", "success");
      } else if (action === "reset-preset") {
        ctx.dmg.presets[ctx.presetKey] = makeFallbackPreset();
        saveCalcState(ctx.calc);
        render(ws);
        _callbacks.onToast("현재 프리셋을 초기화했습니다.", "warn");
      } else if (action === "party-toggle") {
        var syId = btn.dataset.id;
        if (!p.party) p.party = {};
        p.party[syId] = !p.party[syId];
        saveCalcState(ctx.calc);
        btn.classList.toggle("is-active", Boolean(p.party[syId]));
        updateLiveResults();
      } else if (action === "slot-polish") {
        var skPol = btn.dataset.slot;
        p.slots[skPol].polished = !p.slots[skPol].polished;
        saveCalcState(ctx.calc);
        btn.classList.toggle("is-on", Boolean(p.slots[skPol].polished));
        updateLiveResults();
      } else if (action === "polish-all") {
        var anyOn = SLOTS.some(function (sk) { return p.slots[sk] && p.slots[sk].polished; });
        SLOTS.forEach(function (sk) { p.slots[sk].polished = !anyOn; });
        saveCalcState(ctx.calc);
        render(ws);
      } else if (action === "import-weapon") {
        if (global.TWCalcPhaseA && typeof global.TWCalcPhaseA.calculateWeapon === "function") {
          var wp = global.TWCalcPhaseA.calculateWeapon();
          var val = wp.myDamage || wp.expectedDamage || wp.fixedDamage || 0;
          if (val > 0) {
            p.weaponAdd = Math.round(val);
            saveCalcState(ctx.calc);
            render(ws);
            _callbacks.onToast("무기 추가 대미지 " + fmtNum(p.weaponAdd) + "을(를) 불러왔습니다.", "success");
          } else {
            _callbacks.onToast("무기 강화 탭에서 먼저 스탯을 입력하세요.", "warn");
          }
        }
      } else if (action === "import-hit") {
        var eqMap = (ctx.calc && ctx.calc.equipped) || {};
        var tc = (getData().calcTypes || []).find(function (x) { return x.id === p.calcType; });
        var loaded = 0;
        SLOTS.forEach(function (sk) {
          var id = eqMap[sk];
          if (!id) return;
          var item = (_items || []).find(function (x) { return x.id === id; });
          if (item && tc) {
            applyItemToSlot(p.slots[sk], item, tc);
            p.slots[sk].enabled = true;
            loaded++;
          }
        });
        var hitSummary = (global.TWCalc && typeof global.TWCalc.calculateSummary === "function")
          ? global.TWCalc.calculateSummary(ctx.calc)
          : null;
        var importedDex = hitSummary && Number(hitSummary.finalDex) > 0
          ? hitSummary.finalDex
          : (ctx.calc ? Number(ctx.calc.dopedDex) || 0 : 0);
        if (importedDex > 0) {
          p.stats.dex = Math.round(importedDex);
        }
        saveCalcState(ctx.calc);
        render(ws);
        _callbacks.onToast("명중 탭 장착 장비 " + loaded + "부위와 DEX를 가져왔습니다.", "success");
      }
    });
  }

  function setData(data) {
    if (data && typeof data === "object") _data = data;
  }

  function setItems(items) {
    _items = Array.isArray(items) ? items.slice() : [];
  }

  function init(config) {
    var cfg = config || {};
    if (cfg.data && typeof cfg.data === "object") _data = cfg.data;
    if (Array.isArray(cfg.items)) _items = cfg.items.slice();
    if (typeof cfg.onToast === "function") _callbacks.onToast = cfg.onToast;
    bindEvents();
  }

  global.TWCalcDamage = {
    init: init,
    setData: setData,
    setItems: setItems,
    render: render,
    updateLiveResults: updateLiveResults,
    resolveSkillDamage: resolveSkillDamage,
    calculateDamage: calculateDamage
  };
})(window);
