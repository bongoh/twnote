/* TalesWeaver DB - 19-Character Identical-Equipment Benchmark Simulator
 * Compares all 19 characters using REAL items (data/items.json), REAL character equipment
 * rules (TWCharRules), REAL skill data & EXACT damage engine math (calc-damage.json / calc-damage.js).
 * Build-free ES5 global script (window.TWCharCompare), 100% file:// compatible.
 */
(function (global) {
  "use strict";

  var MAX_COMPARE = 3;
  var TIER_LIST = ["아퀼루스", "어비스", "이클립스", "세크리드", "改-세크리드"];
  var CORE_SLOTS = ["무기", "갑옷", "손목", "투구", "머리", "몸", "손", "다리"];
  var ALL_SLOTS = ["무기", "갑옷", "손목", "투구", "머리", "몸", "손", "다리", "아티팩트", "효과"];

  var BUFF_CAPS_DMG = {
    atkPct: 290,
    seriesPct: 73,
    finalPct: 45,
    statRedPct: 60
  };

  // Standard tier inner-system flat coefficient (룬·코어·렐릭·커프·아그네스 평균치)
  var TIER_INNER_COEFF = {
    "아퀼루스": 2500,
    "어비스": 4500,
    "이클립스": 7000,
    "세크리드": 10500,
    "改-세크리드": 13500
  };

  var STYLE_LABELS = {
    STAB: "찌르기",
    HACK: "베기",
    PHYSICAL_HYBRID: "물복",
    MBLADE: "마검",
    MATK: "마공",
    MR: "마방"
  };

  var ARTIFACT_PREFIX_BY_TIER = {
    "아퀼루스": { prefix: "프시키의 ", requireDefensio: false },
    "어비스": { prefix: "아크론의 ", requireDefensio: false },
    "이클립스": { prefix: "이클립스의 ", requireDefensio: false },
    "세크리드": { prefix: "에테리얼 튜브(", requireDefensio: false },
    "改-세크리드": { prefix: "에테리얼 튜브(", requireDefensio: true }
  };

  var EFFECT_PREFIX_BY_TIER = {
    "아퀼루스": "환수 - ",
    "어비스": "오색찬란구름 - ",
    "이클립스": "조디악 사인 - ",
    "세크리드": "조디악 사인 - ",
    "改-세크리드": "조디악 사인 - "
  };

  var ARTIFACT_SUBTYPE_BY_STYLE = {
    STAB: "찌르기",
    HACK: "베기",
    PHYSICAL_HYBRID: "물리 복합",
    MBLADE: "마법 베기",
    MATK: "마법공격",
    MR: "마법방어(신성)"
  };

  var _cfg = {
    data: null,
    items: null,
    onRefresh: function () {},
    onOpenSkillChar: function () {},
    onOpenCalcDamage: function () {},
    onOpenEta: function () {},
    onToast: function () {}
  };

  var HUNTING_GROUND_META = {
    psyche_illusion: { shortName: "사과의 섬(허상)", hp: 12000000, defCoeff: 7500, pierceCut: 9500, dmgRedPct: 0, reqAcc: 1350 },
    siokahn: { shortName: "시오칸 대장간", hp: 24500000, defCoeff: 11000, pierceCut: 13500, dmgRedPct: 10, reqAcc: 1680 },
    palsaek_dream: { shortName: "팔색조의 꿈", hp: 32000000, defCoeff: 12500, pierceCut: 15500, dmgRedPct: 15, reqAcc: 1550 },
    golgoda: { shortName: "골고다 협곡", hp: 65000000, defCoeff: 16500, pierceCut: 20500, dmgRedPct: 25, reqAcc: 2400 },
    void_realm_ok: { shortName: "공허의 영역", hp: 75000000, defCoeff: 19500, pierceCut: 24000, dmgRedPct: 35, reqAcc: 2500 }
  };

  var RADAR_COLORS = [
    { stroke: "#3b82f6", fill: "rgba(59, 130, 246, 0.20)" },
    { stroke: "#a855f7", fill: "rgba(168, 85, 247, 0.20)" },
    { stroke: "#10b981", fill: "rgba(16, 185, 129, 0.20)" }
  ];

  var WEIGHT_PRESETS = {
    balanced: { label: "균형 종합", bossScore: 0.30, farmScore: 0.30, budgetScore: 0.25, normBossDmg: 0, normHuntPower: 0, normBaseDmg: 0, normCoeff: 0.15 },
    boss: { label: "보스 극딜", bossScore: 0.60, farmScore: 0.10, budgetScore: 0.10, normBossDmg: 0.20, normHuntPower: 0, normBaseDmg: 0, normCoeff: 0 },
    farm: { label: "사냥·파밍", bossScore: 0.10, farmScore: 0.65, budgetScore: 0.15, normBossDmg: 0, normHuntPower: 0.10, normBaseDmg: 0, normCoeff: 0 },
    budget: { label: "무자본 가성비", bossScore: 0.15, farmScore: 0.15, budgetScore: 0.60, normBossDmg: 0, normHuntPower: 0, normBaseDmg: 0.10, normCoeff: 0 }
  };

  var STYLE_HEX = {
    phys: "#3b82f6",
    mblade: "#8b5cf6",
    matk: "#f97316",
    mr: "#10b981"
  };

  var _state = {
    search: "",
    styleFilter: "all",       // all | phys | mblade | matk | mr
    sortBy: "composite",      // composite | bossScore | farmScore | budgetScore | cappedDmg | rawDmg | totalCoeff | equipAcc | equipCrit | skillTotalPct | eta
    compareIds: [11, 1, 18],  // default: 아나이스 · 보리스 · 예프넨

    // Graph & target view settings
    graphTab: "metrics",        // metrics | boss | hunt | heatmap
    graphMetric: "composite",   // composite | bossScore | farmScore | budgetScore | baseDmg | cappedDmg | rawDmg | skillTotalPct | totalCoeff | equipAcc | equipCrit | hpPct
    weightPreset: "balanced",   // balanced | boss | farm | budget
    scatterY: "bossScore",      // bossScore | farmScore
    huntingGroundId: "siokahn",
    heatmapMode: "boss",        // boss | hunt

    // Shared identical-equipment benchmark settings
    tier: "이클립스",
    enchantMode: "limitP",    // base | limitP | limitFull
    polished: true,           // +10 primary flat per enabled slot
    includeArtEff: true,      // include 아티팩트 + 효과 (10 slots vs 8 pure tier slots)
    statPrimary: 310,
    statSecondary: 200,
    statDex: 310,
    element: 210,
    etaLevel: 10,
    weaponAdd: 0,
    bossId: "apeteria_normal",
    buffPreset: "solo",       // raw | solo | party
    skillRole: "단일",         // 단일 | 범위
    baselineCharId: 1,        // 보리스 (100% baseline)

    // Per-character overrides
    charSpecMap: {},          // { [charName]: specId }
    charSkillMap: {}          // { [charName]: skillIdx }
  };

  /* ==========================================================================
   * Helpers
   * ========================================================================== */

  function esc(str) {
    if (global.TWGraph && global.TWGraph.escapeHtml) return global.TWGraph.escapeHtml(str);
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function fmt(n) {
    return Math.round(Number(n) || 0).toLocaleString("ko-KR");
  }

  function fmtDec(n, digits) {
    var d = digits == null ? 1 : digits;
    return Number(n || 0).toLocaleString("ko-KR", {
      minimumFractionDigits: d,
      maximumFractionDigits: d
    });
  }

  function fmtShortDmg(n) {
    var v = Math.round(Number(n) || 0);
    if (v >= 100000000) return (v / 100000000).toFixed(2) + "억";
    if (v >= 10000) return Math.round(v / 10000).toLocaleString("ko-KR") + "만";
    return v.toLocaleString("ko-KR");
  }

  function resolveImg(rel) {
    if (!rel) return "";
    if (global.TWAsset && typeof global.TWAsset.resolveImageUrl === "function") {
      return global.TWAsset.resolveImageUrl(rel);
    }
    return "./assets/images/" + String(rel).replace(/^\/+/, "");
  }

  function getData() {
    if (_cfg.data && typeof _cfg.data === "object") return _cfg.data;
    var fb = global.TW_FALLBACK_DATA && global.TW_FALLBACK_DATA.charCompare;
    return (fb && typeof fb === "object") ? fb : { version: "2026.12", note: "", axes: [], characters: [] };
  }

  function getItems() {
    if (Array.isArray(_cfg.items) && _cfg.items.length) return _cfg.items;
    var fb = global.TW_FALLBACK_DATA && global.TW_FALLBACK_DATA.items;
    return Array.isArray(fb) ? fb : [];
  }

  function getCalcDamageData() {
    var fb = global.TW_FALLBACK_DATA && global.TW_FALLBACK_DATA.calcDamage;
    return (fb && typeof fb === "object") ? fb : {
      formula: {
        polishBonusFlat: 10,
        elementBase: 80,
        elementScale: 0.00625,
        elementMaxDiff: 80,
        comboBonusPct: 15,
        maxEnemyStatRedPct: 60,
        baseSeriesPct: 25
      },
      calcTypes: [
        { id: "STAB", label: "찌르기", primaryKey: "찌르기", secondaryKey: "베기", equipW1: 7.7, equipW2: 0.7, stat1Label: "STAB", stat2Label: "HACK", statW1: 2.1, statW2: 0.5 }
      ],
      characters: [],
      bosses: [
        { id: "apeteria_normal", name: "아페테리아 (일반)", defCoeff: 15500, pierceCut: 19000, dmgRedPct: 35 }
      ]
    };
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

  function getEtaPopStats() {
    var out = { total: 0, date: "", byId: {} };
    var eh = global.TW_FALLBACK_DATA && global.TW_FALLBACK_DATA.etaHub;
    if (!eh || !eh.population || !eh.population["하이아칸"]) return out;
    var popMap = eh.population["하이아칸"];
    var dates = Object.keys(popMap).sort();
    var latest = dates[dates.length - 1];
    if (!latest || !popMap[latest]) return out;
    var snap = popMap[latest];
    out.date = latest;
    out.total = Number(snap.total) || 0;
    out.byId = snap.byChar || {};
    return out;
  }

  function getStyleGroup(style) {
    if (style === "MBLADE") return "mblade";
    if (style === "MATK") return "matk";
    if (style === "MR") return "mr";
    return "phys";
  }

  function findCalcType(dmgData, styleId) {
    var types = dmgData.calcTypes || [];
    for (var i = 0; i < types.length; i++) {
      if (types[i].id === styleId) return types[i];
    }
    return types[0];
  }

  function findDmgChar(dmgData, name) {
    var chars = dmgData.characters || [];
    for (var i = 0; i < chars.length; i++) {
      if (chars[i].name === name) return chars[i];
    }
    return { name: name, defaultType: "STAB", traitBuffName: "전용 버프", traitAtkPct: 10, skills: [] };
  }

  function findBoss(dmgData, bossId) {
    var bosses = dmgData.bosses || [];
    for (var i = 0; i < bosses.length; i++) {
      if (bosses[i].id === bossId) return bosses[i];
    }
    return bosses[0] || { id: "apeteria_normal", name: "아페테리아 (일반)", defCoeff: 15500, pierceCut: 19000, dmgRedPct: 35 };
  }

  function getCharRule(charName) {
    if (global.TWCharRules && typeof global.TWCharRules.getRule === "function") {
      return global.TWCharRules.getRule(charName);
    }
    return null;
  }

  function getSpecsForChar(charName) {
    if (global.TWCharRules && typeof global.TWCharRules.getSpecsForJob === "function") {
      return global.TWCharRules.getSpecsForJob(charName) || [];
    }
    return [];
  }

  function resolveActiveSpec(charName, dmgChar, overrideSpecId) {
    var specs = getSpecsForChar(charName);
    if (!specs.length) {
      var dt = (dmgChar && dmgChar.defaultType) || "STAB";
      return { id: dt, label: STYLE_LABELS[dt] || dt, shortLabel: STYLE_LABELS[dt] || dt, calcType: dt, weapons: [], defaultElement: "" };
    }
    var wanted = overrideSpecId || _state.charSpecMap[charName];
    if (wanted) {
      for (var i = 0; i < specs.length; i++) {
        if (specs[i].id === wanted) return specs[i];
      }
    }
    // Default to the spec matching calc-damage defaultType if available
    if (dmgChar && dmgChar.defaultType) {
      for (var j = 0; j < specs.length; j++) {
        if (specs[j].calcType === dmgChar.defaultType) return specs[j];
      }
    }
    return specs[0];
  }

  /* ==========================================================================
   * Identical-Equipment Auto-Fitting Engine
   * ========================================================================== */

  function matchTier(it, tierKey) {
    if (!it) return false;
    var name = String(it.name || "");
    if (tierKey === "改-세크리드") {
      return it.tier === "세크리드" && name.indexOf("改-") === 0;
    }
    if (tierKey === "세크리드") {
      return it.tier === "세크리드" && name.indexOf("改-") !== 0;
    }
    return it.tier === tierKey;
  }

  function scoreItemForStyle(item, typeCfg, enchantMode, polishFlat) {
    var base = item.baseStats || {};
    var max = item.maxStats || base;
    var b1 = Math.max(0, Math.round(Number(base[typeCfg.primaryKey]) || 0));
    var b2 = Math.max(0, Math.round(Number(base[typeCfg.secondaryKey]) || 0));
    var m1 = Math.max(b1, Math.round(Number(max[typeCfg.primaryKey]) || b1));
    var m2 = Math.max(b2, Math.round(Number(max[typeCfg.secondaryKey]) || b2));
    var isHybrid = typeCfg.id === "PHYSICAL_HYBRID" || typeCfg.id === "MBLADE";

    var enchP = enchantMode === "base" ? 0 : Math.max(0, m1 - b1);
    var enchS = (enchantMode === "limitFull" || (enchantMode === "limitP" && isHybrid))
      ? Math.max(0, m2 - b2)
      : 0;
    var pol = Number(polishFlat) || 0;
    var effP = b1 + enchP + pol;
    var effS = b2 + enchS;
    var coeff = effP * Number(typeCfg.equipW1) + effS * Number(typeCfg.equipW2);

    return {
      item: item,
      id: item.id,
      name: item.name,
      subType: item.subType || "",
      b1: b1,
      enchP: enchP,
      b2: b2,
      enchS: enchS,
      pol: pol,
      effP: effP,
      effS: effS,
      coeff: coeff,
      acc: Math.max(0, Math.round(Number(base["명중"]) || 0)),
      crit: Math.max(0, Math.round(Number(base["크리티컬"]) || 0)),
      pdef: Math.max(0, Math.round(Number(base["물리방어"]) || 0)),
      mdef: Math.max(0, Math.round(Number(base["마법방어"]) || 0))
    };
  }

  function pickBestScored(candidates, typeCfg, enchantMode, polishFlat) {
    var best = null;
    for (var i = 0; i < candidates.length; i++) {
      var sc = scoreItemForStyle(candidates[i], typeCfg, enchantMode, polishFlat);
      if (!best) {
        best = sc;
        continue;
      }
      if (sc.coeff > best.coeff) {
        best = sc;
      } else if (sc.coeff === best.coeff) {
        var scTie = sc.acc + sc.crit;
        var bTie = best.acc + best.crit;
        if (scTie > bTie || (scTie === bTie && sc.effP > best.effP)) {
          best = sc;
        }
      }
    }
    return best;
  }

  function resolveIdenticalGear(charName, spec, typeCfg, opts) {
    var o = opts || {};
    var items = o.items || getItems();
    var tierKey = o.tier || _state.tier;
    var enchantMode = o.enchantMode || _state.enchantMode;
    var polished = o.polished != null ? Boolean(o.polished) : Boolean(_state.polished);
    var includeArtEff = o.includeArtEff != null ? Boolean(o.includeArtEff) : Boolean(_state.includeArtEff);
    var polishFlat = polished ? (Number(o.polishBonusFlat) || 10) : 0;

    var canEquipFn = (global.TWCharRules && typeof global.TWCharRules.canEquipItem === "function")
      ? global.TWCharRules.canEquipItem
      : function () { return true; };

    var fitted = {};
    var missingSlots = [];
    var totals = {
      equipP: 0,
      equipS: 0,
      equipCoeff: 0,
      equipAcc: 0,
      equipCrit: 0,
      equipPdef: 0,
      equipMdef: 0,
      slotCount: 0
    };

    // 8 Core tier slots
    for (var sIdx = 0; sIdx < CORE_SLOTS.length; sIdx++) {
      var slotKey = CORE_SLOTS[sIdx];
      var cands = [];
      for (var i = 0; i < items.length; i++) {
        var it = items[i];
        if (!matchTier(it, tierKey)) continue;
        var isSub = it.isSubWeapon === true || it.optionSlot === "손목";
        if (slotKey === "무기") {
          if (!(it.slot === "무기" && !isSub)) continue;
        } else if (slotKey === "손목") {
          if (!(it.slot === "손목" || isSub)) continue;
        } else if (it.slot !== slotKey) {
          continue;
        }
        if (!canEquipFn(it, charName, typeCfg.id, { strictStyle: true, targetSlot: slotKey })) continue;
        if (slotKey === "무기" && spec && Array.isArray(spec.weapons) && spec.weapons.length) {
          if (spec.weapons.indexOf(it.subType) < 0) continue;
        }
        if (slotKey === "손목" && spec && Array.isArray(spec.wrists) && spec.wrists.length) {
          if (spec.wrists.indexOf(it.subType) < 0) continue;
        }
        cands.push(it);
      }
      var picked = pickBestScored(cands, typeCfg, enchantMode, polishFlat);
      if (picked) {
        fitted[slotKey] = picked;
        totals.equipP += picked.effP;
        totals.equipS += picked.effS;
        totals.equipCoeff += picked.coeff;
        totals.equipAcc += picked.acc;
        totals.equipCrit += picked.crit;
        totals.equipPdef += picked.pdef;
        totals.equipMdef += picked.mdef;
        totals.slotCount++;
      } else {
        fitted[slotKey] = null;
        missingSlots.push(slotKey);
      }
    }

    if (includeArtEff) {
      // Artifact matched by tier progression and attack style subType
      var artCfg = ARTIFACT_PREFIX_BY_TIER[tierKey] || ARTIFACT_PREFIX_BY_TIER["이클립스"];
      var wantedSub = ARTIFACT_SUBTYPE_BY_STYLE[typeCfg.id] || "";
      var artCands = [];
      for (var ai = 0; ai < items.length; ai++) {
        var ait = items[ai];
        if (!ait || ait.slot !== "아티팩트") continue;
        var aname = String(ait.name || "");
        if (aname.indexOf(artCfg.prefix) !== 0) continue;
        var hasDef = aname.indexOf("디펜시오") >= 0;
        if (artCfg.requireDefensio !== hasDef) continue;
        if (wantedSub && ait.subType !== wantedSub) continue;
        if (!canEquipFn(ait, charName, typeCfg.id, { strictStyle: true, targetSlot: "아티팩트" })) continue;
        artCands.push(ait);
      }
      var pickedArt = pickBestScored(artCands, typeCfg, enchantMode, polishFlat);
      if (pickedArt) {
        fitted["아티팩트"] = pickedArt;
        totals.equipP += pickedArt.effP;
        totals.equipS += pickedArt.effS;
        totals.equipCoeff += pickedArt.coeff;
        totals.equipAcc += pickedArt.acc;
        totals.equipCrit += pickedArt.crit;
        totals.equipPdef += pickedArt.pdef;
        totals.equipMdef += pickedArt.mdef;
        totals.slotCount++;
      } else {
        fitted["아티팩트"] = null;
        missingSlots.push("아티팩트");
      }

      // Effect matched by tier progression
      var effPrefix = EFFECT_PREFIX_BY_TIER[tierKey] || EFFECT_PREFIX_BY_TIER["이클립스"];
      var effCands = [];
      for (var ei = 0; ei < items.length; ei++) {
        var eit = items[ei];
        if (!eit || eit.slot !== "효과") continue;
        if (String(eit.name || "").indexOf(effPrefix) !== 0) continue;
        effCands.push(eit);
      }
      var pickedEff = pickBestScored(effCands, typeCfg, enchantMode, polishFlat);
      if (pickedEff) {
        fitted["효과"] = pickedEff;
        totals.equipP += pickedEff.effP;
        totals.equipS += pickedEff.effS;
        totals.equipCoeff += pickedEff.coeff;
        totals.equipAcc += pickedEff.acc;
        totals.equipCrit += pickedEff.crit;
        totals.equipPdef += pickedEff.pdef;
        totals.equipMdef += pickedEff.mdef;
        totals.slotCount++;
      } else {
        fitted["효과"] = null;
        missingSlots.push("효과");
      }
    }

    return {
      tier: tierKey,
      enchantMode: enchantMode,
      polished: polished,
      includeArtEff: includeArtEff,
      slots: fitted,
      missingSlots: missingSlots,
      totals: totals
    };
  }

  /* ==========================================================================
   * Exact Damage Formula (Parity with js/calc-damage.js)
   * ========================================================================== */

  function getBuffProfile(buffPreset, charCfg, formula) {
    var baseSeries = Number(formula.baseSeriesPct) || 25;
    var traitAtk = Number(charCfg && charCfg.traitAtkPct) || 10;

    if (buffPreset === "raw") {
      return {
        label: "노버프 (순수 깡딜)",
        atkPct: 0,
        seriesPct: baseSeries,
        addPct: 0,
        critBonusPct: 0,
        finalPct: 0,
        takenPct: 0,
        statRedPct: 0,
        combo: false
      };
    }

    // Standard solo passives matching calc-damage.js:
    // traitBuff (traitAtkPct) + fever (10) + deepRune Lv3 (9)
    // weakPoint (15) + judgement Lv20 (15)
    // sniper Lv5 (25)
    // clubFinal (5) + corridorFinal Lv5 (5)
    var soloAtk = Math.min(BUFF_CAPS_DMG.atkPct, traitAtk + 10 + 9);
    var soloFinal = Math.min(BUFF_CAPS_DMG.finalPct, 5 + 5);
    var soloSeries = Math.min(BUFF_CAPS_DMG.seriesPct, baseSeries);

    if (buffPreset === "party") {
      return {
        label: "파티 풀시너지",
        atkPct: Math.min(BUFF_CAPS_DMG.atkPct, soloAtk + 20),
        seriesPct: soloSeries,
        addPct: 25,
        critBonusPct: 30,
        finalPct: soloFinal,
        takenPct: 25,
        statRedPct: Math.min(BUFF_CAPS_DMG.statRedPct, 45),
        combo: true
      };
    }

    return {
      label: "솔로 표준 버프",
      atkPct: soloAtk,
      seriesPct: soloSeries,
      addPct: 25,
      critBonusPct: 30,
      finalPct: soloFinal,
      takenPct: 0,
      statRedPct: 0,
      combo: true
    };
  }

  function pickActiveSkill(skills, preferredRole, overrideIdx, wantedCalcType) {
    if (!Array.isArray(skills) || !skills.length) {
      return { idx: 0, skill: { name: "-", role: preferredRole || "단일", skillPct: 0, hits: 1, critPct: 250 } };
    }
    if (overrideIdx != null && overrideIdx !== "" && !isNaN(Number(overrideIdx))) {
      var oi = Math.round(Number(overrideIdx));
      if (oi >= 0 && oi < skills.length) {
        return { idx: oi, skill: skills[oi] };
      }
    }

    function skillCastPower(s) {
      return (Number(s.skillPct) || 0) * Math.max(1, Math.round(Number(s.hits) || 1)) * ((Number(s.critPct) || 250) / 100);
    }

    // 1) Filter to matching equipment style (calcType) when available
    var pool = [];
    for (var i = 0; i < skills.length; i++) {
      if (!wantedCalcType || skills[i].calcType === wantedCalcType) {
        pool.push({ idx: i, skill: skills[i] });
      }
    }
    if (!pool.length) {
      for (var fi = 0; fi < skills.length; fi++) pool.push({ idx: fi, skill: skills[fi] });
    }

    // 2) Filter to matching role ("단일" / "범위") when available
    var rolePool = preferredRole
      ? pool.filter(function (e) { return e.skill.role === preferredRole; })
      : pool;
    if (!rolePool.length) rolePool = pool;

    // 3) Prefer sustained main-loop skills (!isCooldown) over burst cooldown skills
    var loopPool = rolePool.filter(function (e) { return !e.skill.isCooldown; });
    if (!loopPool.length) loopPool = rolePool;

    // 4) Pick highest DB 1-skill total power (without unverified midDelay division)
    var best = loopPool[0];
    var bestScore = skillCastPower(best.skill);
    for (var j = 1; j < loopPool.length; j++) {
      var sc = skillCastPower(loopPool[j].skill);
      if (sc > bestScore) {
        bestScore = sc;
        best = loopPool[j];
      }
    }
    return best;
  }

  function evaluateCharBenchmark(cc, overrides) {
    var ov = overrides || {};
    var dmgData = ov.dmgData || getCalcDamageData();
    var f = dmgData.formula || {
      polishBonusFlat: 10,
      elementBase: 80,
      elementScale: 0.00625,
      elementMaxDiff: 80,
      comboBonusPct: 15,
      maxEnemyStatRedPct: 60,
      baseSeriesPct: 25
    };
    var charName = typeof cc === "string" ? cc : cc.name;
    var dmgChar = findDmgChar(dmgData, charName);
    var specs = getSpecsForChar(charName);
    var spec = resolveActiveSpec(charName, dmgChar, ov.specId);
    var typeCfg = findCalcType(dmgData, spec.calcType);

    var tierKey = ov.tier || _state.tier;
    var enchantMode = ov.enchantMode || _state.enchantMode;
    var polished = ov.polished != null ? Boolean(ov.polished) : Boolean(_state.polished);
    var includeArtEff = ov.includeArtEff != null ? Boolean(ov.includeArtEff) : Boolean(_state.includeArtEff);
    var statPrimary = Math.max(0, Number(ov.statPrimary != null ? ov.statPrimary : _state.statPrimary) || 0);
    var statSecondary = Math.max(0, Number(ov.statSecondary != null ? ov.statSecondary : _state.statSecondary) || 0);
    var isHybridStyle = typeCfg.id === "PHYSICAL_HYBRID" || typeCfg.id === "MBLADE";
    var effStatSecondary = isHybridStyle ? Math.max(statPrimary, statSecondary) : statSecondary;
    var element = Math.max(0, Number(ov.element != null ? ov.element : _state.element) || 0);
    var etaLevel = parseEtaLevel(ov.etaLevel != null ? ov.etaLevel : _state.etaLevel, 10);
    var weaponAdd = Math.max(0, Math.round(Number(ov.weaponAdd != null ? ov.weaponAdd : _state.weaponAdd) || 0));
    var buffPreset = ov.buffPreset || _state.buffPreset;
    var skillRole = ov.skillRole || _state.skillRole;
    var boss = findBoss(dmgData, ov.bossId || _state.bossId);

    var gear = resolveIdenticalGear(charName, spec, typeCfg, {
      items: ov.items,
      tier: tierKey,
      enchantMode: enchantMode,
      polished: polished,
      includeArtEff: includeArtEff,
      polishBonusFlat: Number(f.polishBonusFlat) || 10
    });

    var equipCoeff = gear.totals.equipCoeff;
    var statCoeff = statPrimary * Number(typeCfg.statW1) + effStatSecondary * Number(typeCfg.statW2);
    var innerCoeff = TIER_INNER_COEFF[tierKey] != null ? TIER_INNER_COEFF[tierKey] : 7000;
    var totalCoeff = equipCoeff + statCoeff + innerCoeff;

    var buffs = getBuffProfile(buffPreset, dmgChar, f);
    var maxStatRed = Math.min(BUFF_CAPS_DMG.statRedPct, Number(f.maxEnemyStatRedPct) || 60);
    var statRedPct = Math.min(maxStatRed, Math.max(0, buffs.statRedPct));
    var effDef = Math.round(Number(boss.defCoeff) * (1 - statRedPct / 100));
    var effCut = Math.round(Number(boss.pierceCut) * (1 - statRedPct / 100));
    var pierceStatus = totalCoeff >= effCut ? "ok" : (totalCoeff >= effDef ? "warn" : "short");
    var pierceGap = Math.round(totalCoeff - effCut);
    var netCoeff = Math.max(1, totalCoeff - effDef);

    var skillOverride = ov.skillIdx != null ? ov.skillIdx : _state.charSkillMap[charName];
    var pickedSk = pickActiveSkill(dmgChar.skills || [], skillRole, skillOverride, typeCfg.id);
    var sk = pickedSk.skill;

    var maxElDiff = Number(f.elementMaxDiff) || 80;
    var elDiff = Math.min(maxElDiff, Math.max(0, element - (Number(f.elementBase) || 80)));
    var elementMult = 1 + elDiff * (Number(f.elementScale) || 0.00625);
    var comboMult = buffs.combo ? (1 + (Number(f.comboBonusPct) || 15) / 100) : 1;
    var skillPct = Math.max(0, Number(sk.skillPct) || 0);
    var critPct = Math.max(0, Number(sk.critPct) || 250);
    var totalCritPct = critPct + buffs.critBonusPct;
    var hits = Math.max(1, Math.round(Number(sk.hits) || 1));

    // Unified formula matching js/calc-damage.js and js/my-build.js (zero arbitrary multipliers)
    var baseOneHit = netCoeff * (skillPct / 100) * elementMult * comboMult;
    var multProduct =
      (1 + buffs.atkPct / 100) *
      (1 + buffs.seriesPct / 100) *
      (1 + buffs.finalPct / 100) *
      (1 + buffs.takenPct / 100) *
      (1 - (Number(boss.dmgRedPct) || 0) / 100);

    var rawCritHit = Math.floor(baseOneHit * multProduct * (totalCritPct / 100));
    var etaCap = getEtaCap(etaLevel);
    var cappedHit = Math.min(etaCap, rawCritHit);
    var isCapped = rawCritHit >= etaCap;
    var capRatioPct = etaCap > 0 ? (rawCritHit / etaCap) * 100 : 0;

    var rawBaseTotal = (rawCritHit * hits) + weaponAdd;
    var rawTotalDmg = rawBaseTotal + Math.floor(rawBaseTotal * (buffs.addPct / 100));

    var cappedBaseTotal = (cappedHit * hits) + weaponAdd;
    var cappedTotalDmg = cappedBaseTotal + Math.floor(cappedBaseTotal * (buffs.addPct / 100));

    var skillTotalPct = Math.round(skillPct * hits);

    return {
      name: charName,
      specs: specs,
      spec: spec,
      typeCfg: typeCfg,
      styleGroup: getStyleGroup(typeCfg.id),
      styleLabel: STYLE_LABELS[typeCfg.id] || typeCfg.label || typeCfg.id,
      defaultElement: spec.defaultElement || "",
      skills: dmgChar.skills || [],
      skillIdx: pickedSk.idx,
      skill: sk,
      skillPct: skillPct,
      critPct: critPct,
      totalCritPct: totalCritPct,
      hits: hits,
      skillTotalPct: skillTotalPct,
      gear: gear,
      equipP: gear.totals.equipP,
      equipS: gear.totals.equipS,
      equipAcc: gear.totals.equipAcc,
      equipCrit: gear.totals.equipCrit,
      equipPdef: gear.totals.equipPdef,
      equipMdef: gear.totals.equipMdef,
      statPrimary: statPrimary,
      statSecondary: effStatSecondary,
      equipCoeff: equipCoeff,
      statCoeff: statCoeff,
      innerCoeff: innerCoeff,
      totalCoeff: totalCoeff,
      netCoeff: netCoeff,
      boss: boss,
      effDef: effDef,
      effCut: effCut,
      pierceStatus: pierceStatus,
      pierceGap: pierceGap,
      buffs: buffs,
      elementMult: elementMult,
      comboMult: comboMult,
      multProduct: multProduct,
      weaponAdd: weaponAdd,
      rawCritHit: rawCritHit,
      etaCap: etaCap,
      cappedHit: cappedHit,
      isCapped: isCapped,
      capRatioPct: capRatioPct,
      rawTotalDmg: rawTotalDmg,
      cappedTotalDmg: cappedTotalDmg,
      traitBuffName: dmgChar.traitBuffName || "전용 버프",
      traitAtkPct: Number(dmgChar.traitAtkPct) || 10
    };
  }

  function getHuntingGrounds() {
    var pb = global.TW_FALLBACK_DATA && global.TW_FALLBACK_DATA.calcPhaseB;
    var rawGrounds = (pb && pb.onekill && Array.isArray(pb.onekill.grounds)) ? pb.onekill.grounds : [];
    var out = [];
    for (var i = 0; i < rawGrounds.length; i++) {
      var g = rawGrounds[i];
      if (!g || g.isCustom || !HUNTING_GROUND_META[g.id]) continue;
      var meta = HUNTING_GROUND_META[g.id];
      out.push({
        id: g.id,
        name: g.name || meta.shortName,
        shortName: meta.shortName,
        hp: Math.max(1, Math.round(Number(g.hp) || meta.hp)),
        defCoeff: meta.defCoeff,
        pierceCut: meta.pierceCut,
        dmgRedPct: meta.dmgRedPct,
        reqAcc: meta.reqAcc
      });
    }
    if (!out.length) {
      var fallbackOrder = ["psyche_illusion", "siokahn", "palsaek_dream", "golgoda", "void_realm_ok"];
      for (var j = 0; j < fallbackOrder.length; j++) {
        var fid = fallbackOrder[j];
        var fm = HUNTING_GROUND_META[fid];
        out.push({
          id: fid,
          name: fm.shortName,
          shortName: fm.shortName,
          hp: fm.hp,
          defCoeff: fm.defCoeff,
          pierceCut: fm.pierceCut,
          dmgRedPct: fm.dmgRedPct,
          reqAcc: fm.reqAcc
        });
      }
    }
    return out;
  }

  function shortBossName(name) {
    return String(name || "")
      .replace("이클립스 6보스", "이클 6보스")
      .replace("시오칸하임 오딘", "오딘")
      .replace("아페테리아 (일반)", "아페 일반")
      .replace("이클립스 토벌전", "토벌전")
      .replace("아페테리아 (어려움)", "아페 어려움")
      .replace("추종하는 환희 (일반)", "환희 일반")
      .replace("추종하는 환희 (어려움)", "환희 어려움");
  }

  function evaluateAgainstTarget(evBase, targetObj, skillObj) {
    var buffs = evBase.buffs || {};
    var statRedPct = Math.max(0, Math.min(BUFF_CAPS_DMG.statRedPct, Number(buffs.statRedPct) || 0));
    var effDef = Math.round(Number(targetObj.defCoeff) * (1 - statRedPct / 100));
    var effCut = Math.round(Number(targetObj.pierceCut) * (1 - statRedPct / 100));
    var totalCoeff = Number(evBase.totalCoeff) || 0;
    var pierceStatus = totalCoeff >= effCut ? "ok" : (totalCoeff >= effDef ? "warn" : "short");
    var pierceGap = Math.round(totalCoeff - effCut);
    var netCoeff = Math.max(1, totalCoeff - effDef);

    var sk = skillObj || evBase.skill || { name: "-", skillPct: 0, hits: 1, critPct: 250 };
    var skillPct = Math.max(0, Number(sk.skillPct) || 0);
    var critPct = Math.max(0, Number(sk.critPct) || 250);
    var totalCritPct = critPct + (Number(buffs.critBonusPct) || 0);
    var hits = Math.max(1, Math.round(Number(sk.hits) || 1));

    var baseOneHit = netCoeff * (skillPct / 100) * (Number(evBase.elementMult) || 1) * (Number(evBase.comboMult) || 1);
    var multProduct =
      (1 + (Number(buffs.atkPct) || 0) / 100) *
      (1 + (Number(buffs.seriesPct) || 0) / 100) *
      (1 + (Number(buffs.finalPct) || 0) / 100) *
      (1 + (Number(buffs.takenPct) || 0) / 100) *
      (1 - (Number(targetObj.dmgRedPct) || 0) / 100);

    var rawCritHit = Math.floor(baseOneHit * multProduct * (totalCritPct / 100));
    var etaCap = Number(evBase.etaCap) || 3160000;
    var cappedHit = Math.min(etaCap, rawCritHit);
    var isCapped = rawCritHit >= etaCap;
    var weaponAdd = Math.max(0, Number(evBase.weaponAdd) || 0);
    var addPct = Number(buffs.addPct) || 0;

    var rawBaseTotal = (rawCritHit * hits) + weaponAdd;
    var rawTotalDmg = rawBaseTotal + Math.floor(rawBaseTotal * (addPct / 100));
    var cappedBaseTotal = (cappedHit * hits) + weaponAdd;
    var cappedTotalDmg = cappedBaseTotal + Math.floor(cappedBaseTotal * (addPct / 100));
    var skillTotalPct = Math.round(skillPct * hits);

    var res = {
      targetId: targetObj.id,
      skillName: sk.name || "-",
      skillPct: skillPct,
      hits: hits,
      skillTotalPct: skillTotalPct,
      isCooldown: Boolean(sk.isCooldown),
      cooldownSec: Number(sk.cooldownSec) || 0,
      totalCritPct: totalCritPct,
      effDef: effDef,
      effCut: effCut,
      netCoeff: netCoeff,
      pierceStatus: pierceStatus,
      pierceGap: pierceGap,
      rawCritHit: rawCritHit,
      cappedHit: cappedHit,
      isCapped: isCapped,
      rawTotalDmg: rawTotalDmg,
      cappedTotalDmg: cappedTotalDmg
    };

    if (Number(targetObj.hp) > 0) {
      // Align hunting ground 1-kill estimate with js/calc-phase-b.js (post-cap stone +45% + snipe +25%)
      var hp = Number(targetObj.hp);
      var hitRatio = Math.max(0.25, Math.min(1, (totalCoeff / Math.max(1, effCut)) * (skillPct / 500) * (totalCritPct / 270)));
      var huntPerHit = Math.floor(etaCap * hitRatio);
      var huntExtraPct = (Number(buffs.atkPct) > 0 || addPct > 0) ? 70 : 0;
      var huntTotalDmg = Math.floor(((huntPerHit * hits) + weaponAdd) * (1 + huntExtraPct / 100));
      var kills = huntTotalDmg > 0 ? Math.ceil(hp / huntTotalDmg) : 99;
      res.huntPerHit = huntPerHit;
      res.huntExtraPct = huntExtraPct;
      res.cappedTotalDmg = huntTotalDmg;
      res.hp = hp;
      res.hpPct = (huntTotalDmg / hp) * 100;
      res.kills = kills;
      res.isOneKill = kills === 1;
      res.oneKillGap = huntTotalDmg - hp;
    }

    return res;
  }

  function buildRows() {
    var data = getData();
    var dmgData = getCalcDamageData();
    var etaPop = getEtaPopStats();
    var allBosses = dmgData.bosses || [];
    var bmBosses = allBosses.filter(function (b) { return b && b.benchmark; });
    var bosses = bmBosses.length > 0 ? bmBosses : allBosses;
    var huntingGrounds = getHuntingGrounds();
    var chars = data.characters || [];
    var activeBossObj = findBoss(dmgData, _state.bossId);

    var rows = chars.map(function (cc) {
      var ev = evaluateCharBenchmark(cc, { dmgData: dmgData });
      var popCount = Number(etaPop.byId[String(cc.id)]) || 0;
      var popShare = etaPop.total > 0 ? Math.round((popCount / etaPop.total) * 1000) / 10 : 0;

      // Determine best sustained single & AoE skills matching equipped style (respecting user override)
      var manualIdx = _state.charSkillMap[cc.name];
      var manualSkill = (manualIdx != null && ev.skills[manualIdx]) ? ev.skills[manualIdx] : null;
      var singleSkillObj = (manualSkill && manualSkill.role === "단일")
        ? manualSkill
        : pickActiveSkill(ev.skills, "단일", null, ev.typeCfg.id).skill;
      var aoeSkillObj = (manualSkill && manualSkill.role === "범위")
        ? manualSkill
        : pickActiveSkill(ev.skills, "범위", null, ev.typeCfg.id).skill;

      var bossMatrix = {};
      var bossList = [];
      for (var bi = 0; bi < bosses.length; bi++) {
        var bEval = evaluateAgainstTarget(ev, bosses[bi], singleSkillObj);
        bEval.bossId = bosses[bi].id;
        bossMatrix[bosses[bi].id] = bEval;
        bossList.push(bEval);
      }

      var huntMatrix = {};
      var huntList = [];
      for (var hi = 0; hi < huntingGrounds.length; hi++) {
        var hEval = evaluateAgainstTarget(ev, huntingGrounds[hi], aoeSkillObj);
        hEval.groundId = huntingGrounds[hi].id;
        huntMatrix[huntingGrounds[hi].id] = hEval;
        huntList.push(hEval);
      }

      var activeBossSingle = bossMatrix[_state.bossId] || bossList[0] || null;
      var activeHunt = huntMatrix[_state.huntingGroundId] || huntList[0] || null;

      // DB 1-skill facts (no midDelay division) + investment context
      var isHybridStyle = ev.typeCfg.id === "PHYSICAL_HYBRID" || ev.typeCfg.id === "MBLADE";
      var wristInfo = ev.gear && ev.gear.slots ? ev.gear.slots["손목"] : null;
      var isDualWieldSub = Boolean(wristInfo && wristInfo.item && wristInfo.item.isSubWeapon === true);
      var styleCostMult = (isHybridStyle ? 1.20 : 1.00) + (isDualWieldSub ? 0.10 : 0);
      var budgetRating = Math.min(5, Math.max(1, Number((cc.scores && cc.scores.budget) || 3)));
      var marketCostMult = 1.18 - (budgetRating - 1) * 0.09; // budget 5 -> 0.82, 3 -> 1.00, 1 -> 1.18
      var investCostWeight = Math.round(styleCostMult * marketCostMult * 100) / 100;

      var evBaseNoEnch = evaluateCharBenchmark(cc, { dmgData: dmgData, enchantMode: "base", polished: false });
      var baseBossEval = evaluateAgainstTarget(evBaseNoEnch, activeBossObj, singleSkillObj);
      var baseBossDmg = baseBossEval.cappedTotalDmg;
      var bossPowerDmg = activeBossSingle ? activeBossSingle.cappedTotalDmg : ev.cappedTotalDmg;
      var huntPowerDmg = activeHunt ? activeHunt.cappedTotalDmg : 0;
      var huntHpPct = activeHunt ? activeHunt.hpPct : 0;
      var huntKills = activeHunt ? activeHunt.kills : 99;
      var baseRetentionPct = bossPowerDmg > 0 ? (baseBossDmg / bossPowerDmg) * 100 : 0;

      return {
        id: cc.id,
        name: cc.name,
        skillCharId: cc.skillCharId,
        icon: cc.icon,
        roleTags: cc.roleTags || [],
        synergyNote: cc.synergyNote || "",
        pros: cc.pros || "",
        cons: cc.cons || "",
        recommendedFor: cc.recommendedFor || "",
        metaScores: cc.scores || { farm: 3, boss: 3, synergy: 3, budget: 3, ease: 3 },
        etaCount: popCount,
        etaShare: popShare,
        etaDate: etaPop.date,

        // Real benchmark outputs
        specs: ev.specs,
        spec: ev.spec,
        typeCfg: ev.typeCfg,
        styleGroup: ev.styleGroup,
        styleLabel: ev.styleLabel,
        defaultElement: ev.defaultElement,
        skills: ev.skills,
        skillIdx: ev.skillIdx,
        skill: ev.skill,
        singleSkill: singleSkillObj,
        aoeSkill: aoeSkillObj,
        skillPct: ev.skillPct,
        critPct: ev.critPct,
        totalCritPct: ev.totalCritPct,
        hits: ev.hits,
        skillTotalPct: ev.skillTotalPct,
        gear: ev.gear,
        equipP: ev.equipP,
        equipS: ev.equipS,
        equipAcc: ev.equipAcc,
        equipCrit: ev.equipCrit,
        equipPdef: ev.equipPdef,
        equipMdef: ev.equipMdef,
        equipCoeff: ev.equipCoeff,
        statCoeff: ev.statCoeff,
        totalCoeff: ev.totalCoeff,
        netCoeff: ev.netCoeff,
        boss: ev.boss,
        effDef: ev.effDef,
        effCut: ev.effCut,
        pierceStatus: ev.pierceStatus,
        pierceGap: ev.pierceGap,
        buffs: ev.buffs,
        rawCritHit: ev.rawCritHit,
        etaCap: ev.etaCap,
        cappedHit: ev.cappedHit,
        isCapped: ev.isCapped,
        capRatioPct: ev.capRatioPct,
        rawTotalDmg: ev.rawTotalDmg,
        cappedTotalDmg: ev.cappedTotalDmg,
        bossMatrix: bossMatrix,
        bossList: bossList,
        activeBossSingle: activeBossSingle,
        huntMatrix: huntMatrix,
        huntList: huntList,
        activeHunt: activeHunt,
        bossPowerDmg: bossPowerDmg,
        baseBossDmg: baseBossDmg,
        huntPowerDmg: huntPowerDmg,
        huntHpPct: huntHpPct,
        huntKills: huntKills,
        investCostWeight: investCostWeight,
        isDualWieldSub: isDualWieldSub,
        baseRetentionPct: baseRetentionPct,
        bossScore: 0,
        farmScore: 0,
        budgetScore: 0,
        norm: { bossDmg: 0, baseDmg: 0, huntPower: 0, coeff: 0, acc: 0, crit: 0 },
        compositeScore: 0,
        relCappedPct: 100,
        relRawPct: 100,
        relCoeffPct: 100
      };
    });

    // Relative indices vs chosen baseline character
    var baseRow = null;
    for (var i = 0; i < rows.length; i++) {
      if (rows[i].id === _state.baselineCharId) {
        baseRow = rows[i];
        break;
      }
    }
    if (!baseRow && rows.length) baseRow = rows[0];

    if (baseRow) {
      rows.forEach(function (r) {
        r.relCappedPct = baseRow.cappedTotalDmg > 0 ? (r.cappedTotalDmg / baseRow.cappedTotalDmg) * 100 : 100;
        r.relRawPct = baseRow.rawTotalDmg > 0 ? (r.rawTotalDmg / baseRow.rawTotalDmg) * 100 : 100;
        r.relCoeffPct = baseRow.totalCoeff > 0 ? (r.totalCoeff / baseRow.totalCoeff) * 100 : 100;
      });
    }

    var maxima = {
      maxBossDmg: 1,
      maxBaseDmg: 1,
      maxHuntDmg: 1,
      maxHuntMargin: 1,
      maxCoeff: 1,
      maxAcc: 1,
      maxCrit: 1
    };
    rows.forEach(function (r) {
      var huntMarginRaw = Math.min(250, Math.max(0, r.huntHpPct));
      if (r.bossPowerDmg > maxima.maxBossDmg) maxima.maxBossDmg = r.bossPowerDmg;
      if (r.baseBossDmg > maxima.maxBaseDmg) maxima.maxBaseDmg = r.baseBossDmg;
      if (r.huntPowerDmg > maxima.maxHuntDmg) maxima.maxHuntDmg = r.huntPowerDmg;
      if (huntMarginRaw > maxima.maxHuntMargin) maxima.maxHuntMargin = huntMarginRaw;
      if (r.totalCoeff > maxima.maxCoeff) maxima.maxCoeff = r.totalCoeff;
      if (r.equipAcc > maxima.maxAcc) maxima.maxAcc = r.equipAcc;
      if (r.equipCrit > maxima.maxCrit) maxima.maxCrit = r.equipCrit;
    });

    var wPreset = WEIGHT_PRESETS[_state.weightPreset] || WEIGHT_PRESETS.balanced;
    rows.forEach(function (r) {
      var huntMarginRaw = Math.min(250, Math.max(0, r.huntHpPct));
      var normBossDmg = maxima.maxBossDmg > 0 ? (r.bossPowerDmg / maxima.maxBossDmg) * 100 : 0;
      var normBaseDmg = maxima.maxBaseDmg > 0 ? (r.baseBossDmg / maxima.maxBaseDmg) * 100 : 0;
      var normHuntPower = maxima.maxHuntMargin > 0 ? (huntMarginRaw / maxima.maxHuntMargin) * 100 : 0;
      var normCoeff = maxima.maxCoeff > 0 ? (r.totalCoeff / maxima.maxCoeff) * 100 : 0;
      var normAcc = maxima.maxAcc > 0 ? (r.equipAcc / maxima.maxAcc) * 100 : 0;
      var normCrit = maxima.maxCrit > 0 ? (r.equipCrit / maxima.maxCrit) * 100 : 0;
      var pierceEase = Math.max(10, Math.min(100, 50 + (r.totalCoeff - r.effCut) / 120));

      var ms = r.metaScores || {};
      var mBoss = (Math.min(5, Math.max(1, Number(ms.boss) || 3)) / 5) * 100;
      var mFarm = (Math.min(5, Math.max(1, Number(ms.farm) || 3)) / 5) * 100;
      var mBudget = (Math.min(5, Math.max(1, Number(ms.budget) || 3)) / 5) * 100;
      var mSynergy = (Math.min(5, Math.max(1, Number(ms.synergy) || 3)) / 5) * 100;
      var mEase = (Math.min(5, Math.max(1, Number(ms.ease) || 3)) / 5) * 100;

      r.norm = {
        bossDmg: normBossDmg,
        baseDmg: normBaseDmg,
        huntPower: normHuntPower,
        coeff: normCoeff,
        acc: normAcc,
        crit: normCrit
      };

      r.bossScore = Math.round((0.55 * mBoss + 0.25 * normBossDmg + 0.10 * normCoeff + 0.10 * mSynergy) * 10) / 10;
      r.farmScore = Math.round((0.60 * mFarm + 0.25 * normHuntPower + 0.15 * mEase) * 10) / 10;
      r.budgetScore = Math.round((0.45 * mBudget + 0.20 * normBaseDmg + 0.20 * ((mSynergy + mEase) / 2) + 0.15 * pierceEase) * 10) / 10;

      r.compositeScore = Math.round((
        wPreset.bossScore * r.bossScore +
        wPreset.farmScore * r.farmScore +
        wPreset.budgetScore * r.budgetScore +
        wPreset.normBossDmg * normBossDmg +
        wPreset.normHuntPower * normHuntPower +
        wPreset.normBaseDmg * normBaseDmg +
        wPreset.normCoeff * normCoeff
      ) * 10) / 10;
    });

    var boss = activeBossObj;
    var activeGround = huntingGrounds[0];
    for (var gi = 0; gi < huntingGrounds.length; gi++) {
      if (huntingGrounds[gi].id === _state.huntingGroundId) {
        activeGround = huntingGrounds[gi];
        break;
      }
    }
    var sampleBuff = getBuffProfile(_state.buffPreset, { traitAtkPct: 10 }, dmgData.formula || {});
    var effDef = Math.round(Number(boss.defCoeff) * (1 - sampleBuff.statRedPct / 100));
    var effCut = Math.round(Number(boss.pierceCut) * (1 - sampleBuff.statRedPct / 100));

    return {
      rows: rows,
      baseRow: baseRow,
      maxima: maxima,
      weightPreset: wPreset,
      boss: boss,
      bosses: bosses,
      huntingGrounds: huntingGrounds,
      activeGround: activeGround,
      effDef: effDef,
      effCut: effCut,
      etaCap: getEtaCap(_state.etaLevel),
      buffLabel: sampleBuff.label,
      etaTotal: etaPop.total,
      etaDate: etaPop.date
    };
  }

  /* ==========================================================================
   * HTML Rendering
   * ========================================================================== */

  function renderSpecSelectHtml(r, compact) {
    if (!r.specs || r.specs.length <= 1) {
      return '<span class="cc-style-pill is-' + esc(r.styleGroup) + '">' + esc(r.spec.shortLabel || r.styleLabel) + "</span>";
    }
    var opts = r.specs.map(function (sp) {
      return '<option value="' + esc(sp.id) + '"' + (sp.id === r.spec.id ? " selected" : "") + ">" + esc(sp.shortLabel || sp.label) + " (" + esc(STYLE_LABELS[sp.calcType] || sp.calcType) + ")</option>";
    }).join("");
    return '<select class="cc-inline-select' + (compact ? " is-compact" : "") + '" data-cc-char-spec="' + esc(r.name) + '" aria-label="' + esc(r.name) + ' 계열 선택">' + opts + "</select>";
  }

  function renderSkillSelectHtml(r, compact) {
    if (!r.skills || !r.skills.length) return "<span>-</span>";
    var curType = r.typeCfg ? r.typeCfg.id : "";
    var opts = r.skills.map(function (sk, idx) {
      var tags = (sk.role || "단일") + " " + sk.skillPct + "%×" + sk.hits;
      if (sk.isCooldown && sk.cooldownSec) tags += " · 쿨 " + sk.cooldownSec + "s";
      if (curType && sk.calcType && sk.calcType !== curType) tags += " · 타계열";
      return '<option value="' + idx + '"' + (idx === r.skillIdx ? " selected" : "") + ">" + esc(sk.name + " [" + tags + "]") + "</option>";
    }).join("");
    return '<select class="cc-inline-select' + (compact ? " is-compact" : "") + '" data-cc-char-skill="' + esc(r.name) + '" aria-label="' + esc(r.name) + ' 스킬 선택">' + opts + "</select>";
  }

  function renderPiercePill(status, gap) {
    var lbl = status === "ok" ? "관통" : (status === "warn" ? "경계" : "부족");
    var gapStr = gap >= 0 ? ("+" + fmt(gap)) : fmt(gap);
    return '<span class="cc-pierce-pill is-' + status + '">' + lbl + " " + gapStr + "</span>";
  }

  function renderRelDelta(pct, isBase) {
    if (isBase) return '<span class="cc-rel-delta is-base">기준 100.0%</span>';
    var diff = pct - 100;
    var sign = diff >= 0 ? "+" : "";
    var cls = diff > 0.05 ? "is-pos" : (diff < -0.05 ? "is-neg" : "is-base");
    return '<span class="cc-rel-delta ' + cls + '">' + sign + diff.toFixed(1) + "%</span>";
  }

  function renderGearSummaryLine(gear) {
    var s = gear.slots || {};
    var parts = [];
    if (s["무기"]) parts.push(s["무기"].name);
    if (s["갑옷"]) parts.push(s["갑옷"].name);
    if (s["손목"]) parts.push(s["손목"].name);
    return parts.join(" · ");
  }

  function renderGearDetailsHtml(r) {
    var s = r.gear.slots || {};
    var itemsHtml = ALL_SLOTS.map(function (sk) {
      var info = s[sk];
      if (!info) return "";
      return (
        "<li>" +
          '<span class="cc-gl-slot">' + esc(sk) + "</span>" +
          '<span class="cc-gl-name">' + esc(info.name) + "</span>" +
          '<span class="cc-gl-val">계수 ' + fmtDec(info.coeff, 0) + "</span>" +
        "</li>"
      );
    }).join("");
    return (
      '<details class="cc-gear-details">' +
        "<summary>장착 상세 (" + r.gear.totals.slotCount + "부위 · " + esc(r.gear.tier) + ")</summary>" +
        '<ul class="cc-gear-list">' + itemsHtml + "</ul>" +
      "</details>"
    );
  }

  function renderBenchBarHtml(bundle) {
    var tierOpts = TIER_LIST.map(function (t) {
      return '<option value="' + esc(t) + '"' + (_state.tier === t ? " selected" : "") + ">" + esc(t) + "</option>";
    }).join("");

    var bossOpts = (bundle.bosses || []).map(function (b) {
      return '<option value="' + esc(b.id) + '"' + (_state.bossId === b.id ? " selected" : "") + ">" + esc(b.name) + "</option>";
    }).join("");

    var baseOpts = bundle.rows.slice().sort(function (a, b) {
      return a.name.localeCompare(b.name, "ko");
    }).map(function (r) {
      return '<option value="' + r.id + '"' + (_state.baselineCharId === r.id ? " selected" : "") + ">" + esc(r.name) + " (100%)</option>";
    }).join("");

    return (
      '<section class="cc-bench-bar" aria-label="동일 장비 비교 조건">' +
        '<div class="cc-bench-head">' +
          '<div class="cc-bench-title">' +
            '<strong>동일 장비 · 동일 스탯 실측 조건</strong>' +
            '<span class="cc-bench-sub">모든 캐릭터에게 <b>' + esc(_state.tier) + "</b> 동일 티어 장비와 같은 스탯·버프를 장착해 실제 계수·대미지를 계산합니다.</span>" +
          "</div>" +
          '<div class="cc-bench-actions">' +
            '<button type="button" class="btn btn-sm btn-soft" data-cc-action="load-my-profile">내 스탯 불러오기</button>' +
            '<button type="button" class="btn btn-sm" data-cc-action="reset-overrides">개별 설정 초기화</button>' +
          "</div>" +
        "</div>" +

        '<div class="cc-bench-grid">' +
          '<label class="cc-bench-field"><span>장비 티어</span><select id="ccTier" class="select-input">' + tierOpts + "</select></label>" +
          '<label class="cc-bench-field"><span>작 조건</span><select id="ccEnchant" class="select-input">' +
            '<option value="base"' + (_state.enchantMode === "base" ? " selected" : "") + ">기본작 (노작)</option>" +
            '<option value="limitP"' + (_state.enchantMode === "limitP" ? " selected" : "") + ">주스탯 한계작</option>" +
            '<option value="limitFull"' + (_state.enchantMode === "limitFull" ? " selected" : "") + ">주+부 풀한계작</option>" +
          "</select></label>" +
          '<label class="cc-bench-field"><span>대상 보스</span><select id="ccBoss" class="select-input">' + bossOpts + "</select></label>" +
          '<label class="cc-bench-field"><span>버프 조건</span><select id="ccBuffPreset" class="select-input">' +
            '<option value="raw"' + (_state.buffPreset === "raw" ? " selected" : "") + ">노버프 (순수 깡딜)</option>" +
            '<option value="solo"' + (_state.buffPreset === "solo" ? " selected" : "") + ">솔로 표준 버프</option>" +
            '<option value="party"' + (_state.buffPreset === "party" ? " selected" : "") + ">파티 풀시너지</option>" +
          "</select></label>" +
          '<label class="cc-bench-field"><span>기준 캐릭터 (100%)</span><select id="ccBaseline" class="select-input">' + baseOpts + "</select></label>" +
          '<label class="cc-bench-field is-num"><span>주스탯</span><input type="number" id="ccStatP" class="text-input" min="0" max="999" value="' + _state.statPrimary + '" /></label>' +
          '<label class="cc-bench-field is-num"><span>부스탯</span><input type="number" id="ccStatS" class="text-input" min="0" max="999" value="' + _state.statSecondary + '" /></label>' +
          '<label class="cc-bench-field is-num"><span>속성</span><input type="number" id="ccElement" class="text-input" min="0" max="999" value="' + _state.element + '" /></label>' +
          '<label class="cc-bench-field is-num"><span>에타 Lv</span><input type="number" id="ccEtaLv" class="text-input" min="0" max="100" value="' + _state.etaLevel + '" /></label>' +
          '<div class="cc-bench-field is-role"><span>대표 스킬 기준</span><div class="cc-role-btns">' +
            '<button type="button" class="chip' + (_state.skillRole === "단일" ? " active" : "") + '" data-cc-role="단일">단일 최고</button>' +
            '<button type="button" class="chip' + (_state.skillRole === "범위" ? " active" : "") + '" data-cc-role="범위">범위 최고</button>' +
          "</div></div>" +
        "</div>" +

        '<div class="cc-bench-summary">' +
          '<div class="cc-bench-checks">' +
            '<label class="cc-check"><input type="checkbox" id="ccPolished"' + (_state.polished ? " checked" : "") + " /><span>전 부위 연마 (+10)</span></label>" +
            '<label class="cc-check"><input type="checkbox" id="ccIncludeArtEff"' + (_state.includeArtEff ? " checked" : "") + " /><span>아티팩트 · 효과 포함 (10부위)</span></label>" +
          "</div>" +
          '<div class="cc-bench-pills">' +
            '<span><b>' + esc(bundle.boss.name) + "</b> 방어 " + fmt(bundle.effDef) + " · 컷 " + fmt(bundle.effCut) + " · 피감 " + (Number(bundle.boss.dmgRedPct) || 0) + "%</span>" +
            "<span><b>" + (_state.etaLevel > 0 ? ("에타 Lv " + _state.etaLevel) : "에타 미개방(Lv 0)") + "</b> 1타 상한 " + fmt(bundle.etaCap) + "</span>" +
            "<span><b>" + esc(bundle.buffLabel) + "</b></span>" +
          "</div>" +
        "</div>" +
      "</section>"
    );
  }

  function renderSrcBadge(kind) {
    if (kind === "fact") {
      return '<span class="cc-src-badge is-fact">DB 실측</span>';
    }
    return '<span class="cc-src-badge is-blend">DB + 2026.12 메타</span>';
  }

  function renderRadarSvgHtml(picked, maxima, bundle) {
    if (!picked.length) return "";
    var cx = 160, cy = 128, maxR = 82;
    var axes = [
      { label: "보스 실전", getVal: function (r) { return r.bossScore || 0; }, max: 100, fmtVal: function (v) { return v.toFixed(1) + "점"; } },
      { label: "사냥·파밍", getVal: function (r) { return r.farmScore || 0; }, max: 100, fmtVal: function (v) { return v.toFixed(1) + "점"; } },
      { label: "가성비", getVal: function (r) { return r.budgetScore || 0; }, max: 100, fmtVal: function (v) { return v.toFixed(1) + "점"; } },
      { label: "최종 계수", getVal: function (r) { return r.totalCoeff; }, max: maxima.maxCoeff, fmtVal: fmt },
      { label: "장비 명중", getVal: function (r) { return r.equipAcc; }, max: maxima.maxAcc, fmtVal: fmt },
      { label: "장비 크리", getVal: function (r) { return r.equipCrit; }, max: maxima.maxCrit, fmtVal: fmt }
    ];

    function ptAt(angleIdx, ratio) {
      var ang = (-Math.PI / 2) + (angleIdx * 2 * Math.PI / axes.length);
      var r = Math.max(0.08, Math.min(1, ratio)) * maxR;
      return { x: cx + r * Math.cos(ang), y: cy + r * Math.sin(ang) };
    }

    var gridSvg = [0.25, 0.5, 0.75, 1].map(function (lvl) {
      var pts = axes.map(function (_, ai) {
        var p = ptAt(ai, lvl);
        return p.x.toFixed(1) + "," + p.y.toFixed(1);
      }).join(" ");
      return '<polygon class="cc-radar-grid" points="' + pts + '" />';
    }).join("");

    var spokesSvg = axes.map(function (ax, ai) {
      var p = ptAt(ai, 1);
      var lp = ptAt(ai, 1.24);
      var anchor = Math.abs(lp.x - cx) < 12 ? "middle" : (lp.x > cx ? "start" : "end");
      return (
        '<line class="cc-radar-spoke" x1="' + cx + '" y1="' + cy + '" x2="' + p.x.toFixed(1) + '" y2="' + p.y.toFixed(1) + '" />' +
        '<text class="cc-radar-lbl" x="' + lp.x.toFixed(1) + '" y="' + (lp.y + 4).toFixed(1) + '" text-anchor="' + anchor + '">' + esc(ax.label) + "</text>"
      );
    }).join("");

    var polysSvg = picked.map(function (r, idx) {
      var col = RADAR_COLORS[idx % RADAR_COLORS.length];
      var ptsArr = axes.map(function (ax, ai) {
        var ratio = ax.max > 0 ? ax.getVal(r) / ax.max : 0;
        return ptAt(ai, ratio);
      });
      var ptsStr = ptsArr.map(function (p) { return p.x.toFixed(1) + "," + p.y.toFixed(1); }).join(" ");
      var dots = ptsArr.map(function (p) {
        return '<circle cx="' + p.x.toFixed(1) + '" cy="' + p.y.toFixed(1) + '" r="3.2" fill="' + col.stroke + '" />';
      }).join("");
      return '<polygon points="' + ptsStr + '" fill="' + col.fill + '" stroke="' + col.stroke + '" stroke-width="2" />' + dots;
    }).join("");

    var legendHtml = picked.map(function (r, idx) {
      var col = RADAR_COLORS[idx % RADAR_COLORS.length];
      var statsStr = axes.map(function (ax) {
        return ax.label.split(" ")[0] + " " + ax.fmtVal(ax.getVal(r));
      }).join(" · ");
      return (
        '<div class="cc-radar-leg-item">' +
          '<span class="cc-radar-dot" style="background:' + col.stroke + '"></span>' +
          '<div><strong>' + esc(r.name) + '</strong><small>' + esc(statsStr) + "</small></div>" +
        "</div>"
      );
    }).join("");

    return (
      '<div class="cc-radar-wrap">' +
        '<div class="cc-radar-svg-box">' +
          '<svg class="cc-radar-svg" viewBox="0 0 320 260" role="img" aria-label="선택 캐릭터 6축 실측 레이더 그래프">' +
            gridSvg + spokesSvg + polysSvg +
          "</svg>" +
          '<div class="cc-radar-caption">보스: ' + esc(shortBossName(bundle.boss.name)) + " · 사냥터: " + esc(bundle.activeGround.shortName) + " (19캐릭 최고=100%)</div>" +
        "</div>" +
        '<div class="cc-radar-legend">' + legendHtml + "</div>" +
      "</div>"
    );
  }

  function renderKillBadge(kills) {
    var k = Number(kills) || 99;
    var cls = k <= 1 ? "is-k1" : (k === 2 ? "is-k2" : (k === 3 ? "is-k3" : "is-k4"));
    return '<span class="cc-kill-pill ' + cls + '">' + k + "킬</span>";
  }

  function renderScatterSvgHtml(bundle) {
    var rows = bundle.rows || [];
    var yMode = _state.scatterY === "farmScore" ? "farmScore" : "bossScore";
    var yLabel = yMode === "farmScore" ? "사냥·파밍 실전 지수 (DB + 메타)" : "보스 실전 지수 (DB + 메타)";
    var baseId = bundle.baseRow ? bundle.baseRow.id : _state.baselineCharId;

    var W = 460, H = 304;
    var padL = 46, padR = 20, padT = 26, padB = 34;
    var plotW = W - padL - padR;
    var plotH = H - padT - padB;
    var innerPadX = 24;
    var innerPadY = 26;

    // Rescale using min..max inside inner safe padding so top points never touch quadrant text
    var minX = 100, maxX = 0, minY = 100, maxY = 0;
    rows.forEach(function (r) {
      var nx = Number(r.budgetScore) || 0;
      var ny = Number(yMode === "farmScore" ? r.farmScore : r.bossScore) || 0;
      if (nx < minX) minX = nx;
      if (nx > maxX) maxX = nx;
      if (ny < minY) minY = ny;
      if (ny > maxY) maxY = ny;
    });
    if (maxX <= minX) { minX = 0; maxX = 100; }
    if (maxY <= minY) { minY = 0; maxY = 100; }

    function xPos(valX) {
      var t = Math.max(0, Math.min(1, (valX - minX) / (maxX - minX)));
      return padL + innerPadX + t * (plotW - innerPadX * 2);
    }
    function yPos(valY) {
      var t = Math.max(0, Math.min(1, (valY - minY) / (maxY - minY)));
      return padT + innerPadY + (1 - t) * (plotH - innerPadY * 2);
    }

    var midX = padL + plotW / 2;
    var midY = padT + plotH / 2;

    var gridSvg =
      '<rect class="cc-sc-bg" x="' + padL + '" y="' + padT + '" width="' + plotW + '" height="' + plotH + '" rx="6" />' +
      '<line class="cc-sc-grid" x1="' + midX.toFixed(1) + '" y1="' + padT + '" x2="' + midX.toFixed(1) + '" y2="' + (padT + plotH) + '" />' +
      '<line class="cc-sc-grid" x1="' + padL + '" y1="' + midY.toFixed(1) + '" x2="' + (padL + plotW) + '" y2="' + midY.toFixed(1) + '" />' +
      '<text class="cc-sc-quad" x="' + (padL + plotW - 6) + '" y="' + (padT + 13) + '" text-anchor="end">고효율 · 고성능 추천</text>' +
      '<text class="cc-sc-quad" x="' + (padL + 6) + '" y="' + (padT + 13) + '" text-anchor="start">고투자 · 고점</text>' +
      '<text class="cc-sc-quad" x="' + (padL + plotW - 6) + '" y="' + (padT + plotH - 6) + '" text-anchor="end">저투자 · 입문 가성비</text>' +
      '<text class="cc-sc-quad" x="' + (padL + 6) + '" y="' + (padT + plotH - 6) + '" text-anchor="start">성장 필요</text>' +
      '<text class="cc-sc-axis" x="' + (padL + plotW / 2) + '" y="' + (H - 8) + '" text-anchor="middle">무자본·가성비 지수 (DB 노작·관통 + 메타)</text>' +
      '<text class="cc-sc-axis" x="14" y="' + (padT + plotH / 2) + '" text-anchor="middle" transform="rotate(-90 14 ' + (padT + plotH / 2) + ')">' + esc(yLabel) + "</text>";

    // Deterministic label placement to reduce overlaps
    var placedLabels = [];
    var labelOffsets = [
      { dx: 0, dy: -9, anchor: "middle" },
      { dx: 0, dy: 14, anchor: "middle" },
      { dx: 8, dy: 4, anchor: "start" },
      { dx: -8, dy: 4, anchor: "end" },
      { dx: 0, dy: -19, anchor: "middle" },
      { dx: 0, dy: 23, anchor: "middle" }
    ];

    var pointsSvg = rows.map(function (r) {
      var nx = Number(r.budgetScore) || 0;
      var ny = Number(yMode === "farmScore" ? r.farmScore : r.bossScore) || 0;
      var cx = xPos(nx);
      var cy = yPos(ny);
      var inCmp = _state.compareIds.indexOf(r.id) >= 0;
      var isBase = r.id === baseId;
      var rad = inCmp ? 7.2 : (isBase ? 6.2 : 5.0);
      var fill = STYLE_HEX[r.styleGroup] || "#3b82f6";

      var bestOpt = labelOffsets[0];
      var estW = Math.max(24, String(r.name || "").length * 9);
      for (var oi = 0; oi < labelOffsets.length; oi++) {
        var opt = labelOffsets[oi];
        var lx = cx + opt.dx;
        var ly = cy + opt.dy;
        if (opt.anchor === "end" && lx - estW < padL + 4) continue;
        if (opt.anchor === "start" && lx + estW > padL + plotW - 4) continue;
        if (opt.anchor === "middle" && (lx - estW / 2 < padL + 4 || lx + estW / 2 > padL + plotW - 4)) continue;
        if (ly < padT + 22 || ly > padT + plotH - 14) continue;
        var collides = false;
        for (var pi = 0; pi < placedLabels.length; pi++) {
          var pl = placedLabels[pi];
          if (Math.abs(pl.x - lx) < (pl.w + estW) * 0.45 && Math.abs(pl.y - ly) < 11) {
            collides = true;
            break;
          }
        }
        bestOpt = opt;
        if (!collides) break;
      }
      placedLabels.push({ x: cx + bestOpt.dx, y: cy + bestOpt.dy, w: estW });

      var tip = r.name + " [" + r.styleLabel + "] · 종합 " + r.compositeScore.toFixed(1) + "점 · 가성비 " + r.budgetScore.toFixed(1) + " · 보스 실전 " + r.bossScore.toFixed(1) + " · 사냥·파밍 " + r.farmScore.toFixed(1) + " · 1스킬 " + fmtShortDmg(r.bossPowerDmg);
      return (
        '<g class="cc-sc-point' + (inCmp ? " is-picked" : "") + '" data-cc-toggle="' + r.id + '">' +
          "<title>" + esc(tip) + "</title>" +
          '<circle cx="' + cx.toFixed(1) + '" cy="' + cy.toFixed(1) + '" r="' + rad + '" fill="' + fill + '" stroke="' + (inCmp ? "#0f172a" : "#ffffff") + '" stroke-width="' + (inCmp ? 2.2 : 1.4) + '" />' +
          '<text class="cc-sc-label" x="' + (cx + bestOpt.dx).toFixed(1) + '" y="' + (cy + bestOpt.dy).toFixed(1) + '" text-anchor="' + bestOpt.anchor + '">' + esc(r.name) + "</text>" +
        "</g>"
      );
    }).join("");

    return (
      '<div class="cc-scatter-card">' +
        '<div class="cc-scatter-head">' +
          '<strong>가성비 × ' + (yMode === "farmScore" ? "사냥·파밍" : "보스 실전") + " 4분면 산점도 " + renderSrcBadge("blend") + "</strong>" +
          '<div class="cc-metric-pills">' +
            '<button type="button" class="cc-metric-btn' + (yMode === "bossScore" ? " active" : "") + '" data-cc-scatter-y="bossScore">Y축: 보스 실전</button>' +
            '<button type="button" class="cc-metric-btn' + (yMode === "farmScore" ? " active" : "") + '" data-cc-scatter-y="farmScore">Y축: 사냥·파밍</button>' +
          "</div>" +
        "</div>" +
        '<svg class="cc-scatter-svg" viewBox="0 0 ' + W + " " + H + '" role="img" aria-label="19캐릭터 가성비 보스 사냥 산점도">' +
          gridSvg + pointsSvg +
        "</svg>" +
        '<div class="cc-sc-legend">' +
          '<span><i style="background:#3b82f6"></i>물리</span>' +
          '<span><i style="background:#8b5cf6"></i>마검</span>' +
          '<span><i style="background:#f97316"></i>마공</span>' +
          '<span><i style="background:#10b981"></i>마방</span>' +
          '<span class="cc-sc-hint">점 클릭 → 비교 담기/해제</span>' +
        "</div>" +
      "</div>"
    );
  }

  function renderGraphSectionHtml(bundle) {
    var rows = bundle.rows;
    var baseId = bundle.baseRow ? bundle.baseRow.id : _state.baselineCharId;
    var tab = _state.graphTab || "metrics";

    var headerHtml =
      '<div class="cc-graph-head">' +
        '<div><strong>보스 던전 · 사냥터별 수치 그래프</strong>' +
        '<span class="cc-bench-sub">막대·점을 클릭하면 아래 <b>직접 비교 매트릭스</b>에 즉시 담기거나 해제됩니다. (' + esc(_state.tier) + " · " + esc(bundle.buffLabel) + ")</span></div>" +
        '<div class="cc-graph-tabs" role="tablist">' +
          '<button type="button" class="chip' + (tab === "metrics" ? " active" : "") + '" data-cc-graph-tab="metrics">가성비·딜·사냥 종합</button>' +
          '<button type="button" class="chip' + (tab === "boss" ? " active" : "") + '" data-cc-graph-tab="boss">보스 던전 (7곳)</button>' +
          '<button type="button" class="chip' + (tab === "hunt" ? " active" : "") + '" data-cc-graph-tab="hunt">사냥터 · 1킬 (5곳)</button>' +
          '<button type="button" class="chip' + (tab === "heatmap" ? " active" : "") + '" data-cc-graph-tab="heatmap">전 구간 히트맵</button>' +
        "</div>" +
      "</div>";

    var bodyHtml = "";

    if (tab === "metrics") {
      var mMetric = ["composite", "bossScore", "farmScore", "budgetScore", "baseDmg"].indexOf(_state.graphMetric) >= 0 ? _state.graphMetric : "composite";
      var weightBtns = Object.keys(WEIGHT_PRESETS).map(function (wk) {
        return '<button type="button" class="chip' + (_state.weightPreset === wk ? " active" : "") + '" data-cc-weight="' + wk + '">' + esc(WEIGHT_PRESETS[wk].label) + "</button>";
      }).join("");
      var mPills = [
        ["composite", "종합 점수 (100점)"],
        ["bossScore", "보스 실전 지수"],
        ["farmScore", "사냥·파밍 지수"],
        ["budgetScore", "무자본 가성비"],
        ["baseDmg", "노작 저투자 1방딜 · DB"]
      ].map(function (m) {
        return '<button type="button" class="cc-metric-btn' + (mMetric === m[0] ? " active" : "") + '" data-cc-graph-metric="' + m[0] + '">' + m[1] + "</button>";
      }).join("");

      var mEntries = rows.map(function (r) {
        var val = r.compositeScore;
        if (mMetric === "bossScore") val = r.bossScore;
        else if (mMetric === "farmScore") val = r.farmScore;
        else if (mMetric === "budgetScore") val = r.budgetScore;
        else if (mMetric === "baseDmg") val = r.baseBossDmg;
        return { r: r, val: val };
      }).sort(function (a, b) {
        return (b.val - a.val) || (b.r.bossPowerDmg - a.r.bossPowerDmg);
      });

      var mMax = Math.max(1, mEntries.length ? mEntries[0].val : 1);
      var mBarsHtml = mEntries.map(function (en, idx) {
        var r = en.r;
        var inCmp = _state.compareIds.indexOf(r.id) >= 0;
        var isBase = r.id === baseId;
        var pct = Math.max(2, Math.min(100, (en.val / mMax) * 100));
        var valText = "";
        if (mMetric === "composite") valText = r.compositeScore.toFixed(1) + "점 · " + fmtShortDmg(r.bossPowerDmg);
        else if (mMetric === "bossScore") valText = r.bossScore.toFixed(1) + "점 · 메타" + r.metaScores.boss;
        else if (mMetric === "farmScore") valText = r.farmScore.toFixed(1) + "점 · " + r.huntKills + "킬";
        else if (mMetric === "budgetScore") valText = r.budgetScore.toFixed(1) + "점 · 노작" + r.baseRetentionPct.toFixed(0) + "%";
        else valText = fmtShortDmg(r.baseBossDmg) + " (" + r.baseRetentionPct.toFixed(0) + "%)";
        return (
          '<button type="button" class="cc-hbar-row' + (inCmp ? " is-picked" : "") + (isBase ? " is-base" : "") + '" data-cc-toggle="' + r.id + '" title="' + esc(r.name + " · 종합 " + r.compositeScore.toFixed(1) + "점 · 보스 실전 " + r.bossScore.toFixed(1) + " · 사냥·파밍 " + r.farmScore.toFixed(1) + " · 가성비 " + r.budgetScore.toFixed(1) + " · 노작 1방 " + fmtShortDmg(r.baseBossDmg)) + '">' +
            '<span class="cc-hbar-rank">' + (idx + 1) + "</span>" +
            '<span class="cc-hbar-label"><img src="' + esc(resolveImg(r.icon)) + '" alt="" /><b>' + esc(r.name) + '</b><em class="cc-hbar-tag">' + esc(r.styleLabel) + "</em></span>" +
            '<span class="cc-hbar-track"><span class="cc-hbar-fill is-' + esc(r.styleGroup) + '" style="width:' + pct.toFixed(1) + '%"></span></span>' +
            '<span class="cc-hbar-val">' + esc(valText) + "</span>" +
          "</button>"
        );
      }).join("");

      bodyHtml =
        '<div class="cc-weight-bar"><span class="cc-weight-lbl">가중치 프리셋</span>' + weightBtns + renderSrcBadge(mMetric === "baseDmg" ? "fact" : "blend") + "</div>" +
        '<div class="cc-metric-row"><div class="cc-metric-pills">' + mPills + '</div><span class="cc-ref-note">보스: ' + esc(shortBossName(bundle.boss.name)) + " · 사냥터: " + esc(bundle.activeGround.shortName) + "</span></div>" +
        '<div class="cc-metrics-layout">' +
          renderScatterSvgHtml(bundle) +
          '<div class="cc-hbar-chart cc-hbar-compact">' + mBarsHtml + "</div>" +
        "</div>" +
        '<div class="cc-graph-meta-strip">※ <b>[DB 실측]</b>(동일 장비 10부위·스킬 배율·관통컷·에타 맥댐·사냥터 1킬 판정)과 <b>[2026.12 메타]</b> 5축 점수(광역 범위·설치기·기동력·파티 시너지·시세 난이도)를 분리·결합했습니다. 미검증 공격 딜레이(초당 DPS)와 가상 회전수 수치는 제외하여 왜곡을 없앴습니다.</div>';

    } else if (tab === "boss") {
      var metric = ["cappedDmg", "rawDmg", "skillTotalPct", "totalCoeff", "equipAcc", "equipCrit"].indexOf(_state.graphMetric) >= 0 ? _state.graphMetric : "cappedDmg";
      var bossPills = (bundle.bosses || []).map(function (b) {
        return '<button type="button" class="chip' + (b.id === _state.bossId ? " active" : "") + '" data-cc-graph-boss="' + esc(b.id) + '">' + esc(shortBossName(b.name)) + "</button>";
      }).join("");
      var metricPills = [
        ["cappedDmg", "1스킬 총딜(캡)"],
        ["rawDmg", "원시 총딜(캡전)"],
        ["skillTotalPct", "스킬 총배율(%)"],
        ["totalCoeff", "최종 계수(관통컷)"],
        ["equipAcc", "장비 명중"],
        ["equipCrit", "장비 크리"]
      ].map(function (m) {
        return '<button type="button" class="cc-metric-btn' + (metric === m[0] ? " active" : "") + '" data-cc-graph-metric="' + m[0] + '">' + m[1] + "</button>";
      }).join("");

      var entries = rows.map(function (r) {
        var bEv = r.activeBossSingle || { cappedTotalDmg: r.cappedTotalDmg, rawTotalDmg: r.rawTotalDmg, skillTotalPct: r.skillTotalPct, skillName: r.skill.name, pierceStatus: r.pierceStatus, pierceGap: r.pierceGap, isCapped: r.isCapped };
        var val = bEv.cappedTotalDmg;
        if (metric === "rawDmg") val = bEv.rawTotalDmg;
        else if (metric === "skillTotalPct") val = bEv.skillTotalPct || r.skillTotalPct;
        else if (metric === "totalCoeff") val = r.totalCoeff;
        else if (metric === "equipAcc") val = r.equipAcc;
        else if (metric === "equipCrit") val = r.equipCrit;
        return { r: r, bEv: bEv, val: val };
      }).sort(function (a, b) { return b.val - a.val; });

      var maxVal = Math.max(1, entries.length ? entries[0].val : 1);
      var refVal = 0;
      var refLabel = "";
      if (metric === "totalCoeff") {
        refVal = bundle.effCut;
        refLabel = "관통컷 " + fmt(refVal);
      } else if (metric === "cappedDmg" || metric === "rawDmg") {
        var baseEntry = entries.find(function (e) { return e.r.id === baseId; });
        if (baseEntry) {
          refVal = baseEntry.val;
          refLabel = "기준(" + baseEntry.r.name + ") " + fmtShortDmg(refVal);
        }
      }
      var axisMax = maxVal;
      var showRefLine = refVal > 0 && refVal <= axisMax;
      var refPct = showRefLine ? (refVal / axisMax) * 100 : 0;
      var outOfRangeNote = (refVal > 0 && !showRefLine) ? ('<span class="cc-ref-note is-warn">' + esc(refLabel) + " (그래프 범위 밖)</span>") : (showRefLine ? '<span class="cc-ref-note">점선 기준: ' + esc(refLabel) + "</span>" : "");

      var barsHtml = entries.map(function (en, idx) {
        var r = en.r;
        var inCmp = _state.compareIds.indexOf(r.id) >= 0;
        var isBase = r.id === baseId;
        var pct = Math.max(2, Math.min(100, (en.val / axisMax) * 100));
        var valText = "";
        if (metric === "cappedDmg" || metric === "rawDmg") {
          var relStr = refVal > 0 ? (" · " + ((en.val / refVal) * 100).toFixed(0) + "%") : "";
          valText = fmtShortDmg(en.val) + relStr;
        } else if (metric === "skillTotalPct") {
          valText = fmt(en.val) + "% (" + en.bEv.hits + "타)";
        } else if (metric === "totalCoeff") {
          var stLbl = en.bEv.pierceStatus === "ok" ? "관통" : (en.bEv.pierceStatus === "warn" ? "경계" : "부족");
          valText = fmt(en.val) + " · " + stLbl;
        } else {
          valText = fmt(en.val);
        }
        return (
          '<button type="button" class="cc-hbar-row' + (inCmp ? " is-picked" : "") + (isBase ? " is-base" : "") + '" data-cc-toggle="' + r.id + '" title="' + esc(r.name + " · " + en.bEv.skillName + " (" + en.bEv.skillPct + "%×" + en.bEv.hits + "타 · " + valText + ")") + '">' +
            '<span class="cc-hbar-rank">' + (idx + 1) + "</span>" +
            '<span class="cc-hbar-label"><img src="' + esc(resolveImg(r.icon)) + '" alt="" /><b>' + esc(r.name) + '</b><em class="cc-hbar-tag">' + esc(r.styleLabel) + "</em></span>" +
            '<span class="cc-hbar-track">' +
              (showRefLine ? '<span class="cc-hbar-refline" style="left:' + refPct.toFixed(1) + '%"></span>' : "") +
              '<span class="cc-hbar-fill is-' + esc(r.styleGroup) + '" style="width:' + pct.toFixed(1) + '%"></span>' +
            "</span>" +
            '<span class="cc-hbar-val">' + esc(valText) + "</span>" +
          "</button>"
        );
      }).join("");

      bodyHtml =
        '<div class="cc-target-pills">' + bossPills + "</div>" +
        '<div class="cc-metric-row"><div class="cc-metric-pills">' + metricPills + "</div>" + outOfRangeNote + "</div>" +
        '<div class="cc-graph-meta-strip">' + renderSrcBadge("fact") + " <b>" + esc(bundle.boss.name) + "</b> 단일 주력 1회 시전 기준 · 방어 " + fmt(bundle.effDef) + " · 관통컷 " + fmt(bundle.effCut) + " · 피감 " + (Number(bundle.boss.dmgRedPct) || 0) + "%</div>" +
        '<div class="cc-hbar-chart">' + barsHtml + "</div>";

    } else if (tab === "hunt") {
      var hMetric = ["hpPct", "cappedDmg", "farmScore", "totalCoeff"].indexOf(_state.graphMetric) >= 0 ? _state.graphMetric : "hpPct";
      var ag = bundle.activeGround;
      var huntPills = (bundle.huntingGrounds || []).map(function (g) {
        return '<button type="button" class="chip' + (g.id === ag.id ? " active" : "") + '" data-cc-graph-hunt="' + esc(g.id) + '">' + esc(g.shortName) + " <small>HP " + fmtShortDmg(g.hp) + "</small></button>";
      }).join("");
      var hMetricPills = [
        ["hpPct", "HP 삭감률 · 킬수"],
        ["cappedDmg", "범위 1방 총딜(캡)"],
        ["farmScore", "사냥·파밍 지수(메타)"],
        ["totalCoeff", "최종 계수"]
      ].map(function (m) {
        return '<button type="button" class="cc-metric-btn' + (hMetric === m[0] ? " active" : "") + '" data-cc-graph-metric="' + m[0] + '">' + m[1] + "</button>";
      }).join("");

      var hEntries = rows.map(function (r) {
        var hEv = r.activeHunt || { cappedTotalDmg: 0, hpPct: 0, kills: 99, isOneKill: false, skillName: "-", pierceStatus: "short" };
        var val = hEv.hpPct;
        if (hMetric === "cappedDmg") val = hEv.cappedTotalDmg;
        else if (hMetric === "farmScore") val = r.farmScore;
        else if (hMetric === "totalCoeff") val = r.totalCoeff;
        return { r: r, hEv: hEv, val: val };
      }).sort(function (a, b) {
        return (b.val - a.val) || (b.hEv.hpPct - a.hEv.hpPct);
      });

      var hMax = Math.max(1, hEntries.length ? hEntries[0].val : 1);
      var hRefVal = 0;
      var hRefLabel = "";
      if (hMetric === "hpPct") {
        hRefVal = 100;
        hRefLabel = "1킬 기준 HP 100%";
      } else if (hMetric === "cappedDmg") {
        hRefVal = ag.hp;
        hRefLabel = "1킬 기준 HP " + fmtShortDmg(ag.hp);
      } else if (hMetric === "totalCoeff") {
        var hRed = Math.max(0, Math.min(BUFF_CAPS_DMG.statRedPct, Number(bundle.rows[0] && bundle.rows[0].buffs.statRedPct) || 0));
        hRefVal = Math.round(ag.pierceCut * (1 - hRed / 100));
        hRefLabel = "권장 관통컷 " + fmt(hRefVal);
      }
      var hShowRef = hRefVal > 0 && hRefVal <= hMax;
      var hRefPct = hShowRef ? (hRefVal / hMax) * 100 : 0;
      var hOutNote = (hRefVal > 0 && !hShowRef)
        ? ('<span class="cc-ref-note is-warn">' + esc(hRefLabel) + " (그래프 범위 밖)</span>")
        : (hShowRef ? '<span class="cc-ref-note">점선 기준: ' + esc(hRefLabel) + "</span>" : "");

      var hBarsHtml = hEntries.map(function (en, idx) {
        var r = en.r;
        var inCmp = _state.compareIds.indexOf(r.id) >= 0;
        var isBase = r.id === baseId;
        var pct = Math.max(2, Math.min(100, (en.val / hMax) * 100));
        var valHtml = "";
        if (hMetric === "hpPct") {
          valHtml = renderKillBadge(en.hEv.kills) + " " + en.hEv.hpPct.toFixed(1) + "%";
        } else if (hMetric === "cappedDmg") {
          valHtml = renderKillBadge(en.hEv.kills) + " " + fmtShortDmg(en.val);
        } else if (hMetric === "farmScore") {
          valHtml = renderKillBadge(en.hEv.kills) + " " + en.val.toFixed(1) + "점 (메타" + r.metaScores.farm + ")";
        } else {
          valHtml = fmt(en.val);
        }
        return (
          '<button type="button" class="cc-hbar-row' + (inCmp ? " is-picked" : "") + (isBase ? " is-base" : "") + '" data-cc-toggle="' + r.id + '" title="' + esc(r.name + " · " + en.hEv.skillName + " (" + en.hEv.kills + "킬 · HP " + en.hEv.hpPct.toFixed(1) + "% · " + fmtShortDmg(en.hEv.cappedTotalDmg) + " · 메타 사냥 " + r.metaScores.farm + "/5)") + '">' +
            '<span class="cc-hbar-rank">' + (idx + 1) + "</span>" +
            '<span class="cc-hbar-label"><img src="' + esc(resolveImg(r.icon)) + '" alt="" /><b>' + esc(r.name) + '</b><em class="cc-hbar-tag">' + esc(en.hEv.skillName) + "</em></span>" +
            '<span class="cc-hbar-track">' +
              (hShowRef ? '<span class="cc-hbar-refline" style="left:' + hRefPct.toFixed(1) + '%"></span>' : "") +
              '<span class="cc-hbar-fill is-' + esc(r.styleGroup) + (en.hEv.isOneKill ? " is-onekill" : "") + '" style="width:' + pct.toFixed(1) + '%"></span>' +
            "</span>" +
            '<span class="cc-hbar-val">' + valHtml + "</span>" +
          "</button>"
        );
      }).join("");

      bodyHtml =
        '<div class="cc-target-pills">' + huntPills + "</div>" +
        '<div class="cc-metric-row"><div class="cc-metric-pills">' + hMetricPills + "</div>" + hOutNote + "</div>" +
        '<div class="cc-graph-meta-strip">' + renderSrcBadge(hMetric === "farmScore" ? "blend" : "fact") + " <b>" + esc(ag.name) + "</b> 대표 범위기 1회 시전 판정 · 몹 HP " + fmt(ag.hp) + " · 권장 명중 " + fmt(ag.reqAcc) + " (<code>calc-phase-b.js</code> 동일 공식 · 캡 외 +70% 반영)</div>" +
        '<div class="cc-hbar-chart">' + hBarsHtml + "</div>";

    } else {
      // Heatmap tab
      var hmMode = _state.heatmapMode === "hunt" ? "hunt" : "boss";
      var hmToggle =
        '<div class="cc-metric-pills">' +
          '<button type="button" class="cc-metric-btn' + (hmMode === "boss" ? " active" : "") + '" data-cc-heatmap-mode="boss">보스 던전 7곳 (단일딜 · 관통)</button>' +
          '<button type="button" class="cc-metric-btn' + (hmMode === "hunt" ? " active" : "") + '" data-cc-heatmap-mode="hunt">사냥터 5곳 (범위기 · 킬수)</button>' +
        "</div>";

      if (hmMode === "boss") {
        var bColMax = {};
        (bundle.bosses || []).forEach(function (b) {
          var mx = 1;
          rows.forEach(function (r) {
            var ev = r.bossMatrix[b.id];
            if (ev && ev.cappedTotalDmg > mx) mx = ev.cappedTotalDmg;
          });
          bColMax[b.id] = mx;
        });

        var sortedBossRows = rows.slice().sort(function (a, b) {
          var av = a.activeBossSingle ? a.activeBossSingle.cappedTotalDmg : 0;
          var bv = b.activeBossSingle ? b.activeBossSingle.cappedTotalDmg : 0;
          return bv - av;
        });

        var bHead = (bundle.bosses || []).map(function (b) {
          return '<th><button type="button" class="cc-hm-head-btn" data-cc-jump-boss="' + esc(b.id) + '">' + esc(shortBossName(b.name)) + "<small>컷 " + fmt(b.pierceCut) + "</small></button></th>";
        }).join("");

        var bBody = sortedBossRows.map(function (r) {
          var tds = (bundle.bosses || []).map(function (b) {
            var ev = r.bossMatrix[b.id];
            var ratio = bColMax[b.id] > 0 ? ev.cappedTotalDmg / bColMax[b.id] : 0;
            var cls = "cc-hm-cell is-hm-" + ev.pierceStatus;
            return '<td class="' + cls + '" data-cc-jump-boss="' + esc(b.id) + '" title="' + esc(r.name + " · " + b.name + " · " + ev.skillName + " · " + fmt(ev.cappedTotalDmg) + " (" + (ev.pierceStatus === "ok" ? "관통" : (ev.pierceStatus === "warn" ? "경계" : "부족")) + ")") + '" style="--hm-pct:' + Math.round(ratio * 100) + '%"><b>' + fmtShortDmg(ev.cappedTotalDmg) + "</b><small>" + (ev.pierceStatus === "ok" ? "관통" : (ev.pierceStatus === "warn" ? "경계" : "부족")) + "</small></td>";
          }).join("");
          return '<tr><th class="cc-hm-char"><button type="button" class="cc-hm-char-btn" data-cc-toggle="' + r.id + '"><img src="' + esc(resolveImg(r.icon)) + '" alt="" /><span>' + esc(r.name) + "</span></button></th>" + tds + "</tr>";
        }).join("");

        bodyHtml =
          '<div class="cc-metric-row">' + hmToggle + '<span class="cc-ref-note">' + renderSrcBadge("fact") + ' 셀 색상: 초록=관통 · 노랑=경계 · 빨강=방어미달</span></div>' +
          '<div class="cc-heatmap-wrap"><table class="cc-heatmap-table"><thead><tr><th>캐릭터</th>' + bHead + "</tr></thead><tbody>" + bBody + "</tbody></table></div>";
      } else {
        var sortedHuntRows = rows.slice().sort(function (a, b) {
          var av = a.activeHunt ? a.activeHunt.hpPct : 0;
          var bv = b.activeHunt ? b.activeHunt.hpPct : 0;
          return bv - av;
        });
        var hHead = (bundle.huntingGrounds || []).map(function (g) {
          return '<th><button type="button" class="cc-hm-head-btn" data-cc-jump-hunt="' + esc(g.id) + '">' + esc(g.shortName) + "<small>HP " + fmtShortDmg(g.hp) + "</small></button></th>";
        }).join("");
        var hBody = sortedHuntRows.map(function (r) {
          var tds = (bundle.huntingGrounds || []).map(function (g) {
            var ev = r.huntMatrix[g.id];
            var kCls = ev.kills <= 1 ? "is-k1" : (ev.kills === 2 ? "is-k2" : (ev.kills === 3 ? "is-k3" : "is-k4"));
            return '<td class="cc-hm-cell ' + kCls + '" data-cc-jump-hunt="' + esc(g.id) + '" title="' + esc(r.name + " · " + g.name + " · " + ev.skillName + " · " + fmt(ev.cappedTotalDmg) + " (" + ev.hpPct.toFixed(1) + "%)") + '"><b>' + ev.kills + "킬</b><small>" + ev.hpPct.toFixed(0) + "%</small></td>";
          }).join("");
          return '<tr><th class="cc-hm-char"><button type="button" class="cc-hm-char-btn" data-cc-toggle="' + r.id + '"><img src="' + esc(resolveImg(r.icon)) + '" alt="" /><span>' + esc(r.name) + "</span></button></th>" + tds + "</tr>";
        }).join("");

        bodyHtml =
          '<div class="cc-metric-row">' + hmToggle + '<span class="cc-ref-note">' + renderSrcBadge("fact") + ' 셀 색상: 초록=1킬 · 파랑=2킬 · 노랑=3킬 · 빨강=4킬+</span></div>' +
          '<div class="cc-heatmap-wrap"><table class="cc-heatmap-table"><thead><tr><th>캐릭터</th>' + hHead + "</tr></thead><tbody>" + hBody + "</tbody></table></div>";
      }
    }

    return '<section class="cc-graph-box">' + headerHtml + bodyHtml + "</section>";
  }

  function renderCompareBoxHtml(bundle) {
    var allRows = bundle.rows;
    var baseId = bundle.baseRow ? bundle.baseRow.id : _state.baselineCharId;
    var picked = _state.compareIds.map(function (id) {
      return allRows.find(function (r) { return r.id === id; });
    }).filter(Boolean);

    if (!picked.length) {
      return (
        '<section class="cc-compare-box is-empty">' +
          '<div class="cc-compare-head">' +
            "<strong>실측 비교 매트릭스 (최대 3캐릭)</strong>" +
            '<div class="cc-compare-actions">' +
              '<button type="button" class="btn btn-sm btn-soft" data-cc-action="preset-topdmg">화력 TOP 3</button>' +
              '<button type="button" class="btn btn-sm" data-cc-action="preset-top3">인기 TOP 3</button>' +
              '<button type="button" class="btn btn-sm" data-cc-action="preset-trio">물리·마검·마공</button>' +
            "</div>" +
          "</div>" +
          '<div class="muted-note">아래 표에서 <b>[비교 담기]</b> 버튼으로 최대 3명까지 나란히 실측 대조하세요.</div>' +
        "</section>"
      );
    }

    var maxCapped = Math.max.apply(null, picked.map(function (p) { return p.cappedTotalDmg; }));
    var maxRaw = Math.max.apply(null, picked.map(function (p) { return p.rawTotalDmg; }));
    var maxCoeff = Math.max.apply(null, picked.map(function (p) { return p.totalCoeff; }));
    var maxAcc = Math.max.apply(null, picked.map(function (p) { return p.equipAcc; }));
    var maxCrit = Math.max.apply(null, picked.map(function (p) { return p.equipCrit; }));
    var maxEta = Math.max.apply(null, picked.map(function (p) { return p.etaCount; }));

    var headCols = picked.map(function (p) {
      return (
        "<th>" +
          '<div class="cc-cmp-char">' +
            '<img src="' + esc(resolveImg(p.icon)) + '" alt="' + esc(p.name) + '" />' +
            "<div><strong>" + esc(p.name) + (p.id === baseId ? ' <em class="cc-base-tag">기준</em>' : "") + "</strong>" +
            "<span>" + esc(p.styleLabel) + (p.defaultElement ? " · " + esc(p.defaultElement) : "") + "</span></div>" +
            '<button type="button" class="cc-cmp-rm" data-cc-toggle="' + p.id + '" title="비교에서 제거">×</button>' +
          "</div>" +
          '<div class="cc-cmp-selects">' +
            renderSpecSelectHtml(p, true) +
            renderSkillSelectHtml(p, true) +
          "</div>" +
        "</th>"
      );
    }).join("");

    function makeRow(label, fn) {
      return "<tr><th>" + esc(label) + "</th>" + picked.map(fn).join("") + "</tr>";
    }

    return (
      '<section class="cc-compare-box">' +
        '<div class="cc-compare-head">' +
          "<strong>실측 비교 매트릭스 (" + picked.length + " / " + MAX_COMPARE + ")</strong>" +
          '<div class="cc-compare-actions">' +
            '<button type="button" class="btn btn-sm btn-soft" data-cc-action="preset-topdmg">화력 TOP 3</button>' +
            '<button type="button" class="btn btn-sm" data-cc-action="preset-top3">인기 TOP 3</button>' +
            '<button type="button" class="btn btn-sm" data-cc-action="preset-trio">물리·마검·마공</button>' +
            '<button type="button" class="btn btn-sm" data-cc-action="clear-cmp">비우기</button>' +
          "</div>" +
        "</div>" +
        '<div class="cc-cmp-layout">' +
        renderRadarSvgHtml(picked, bundle.maxima || { maxCoeff: 1, maxAcc: 1, maxCrit: 1 }, bundle) +
        '<div class="cc-cmp-scroll">' +
          '<table class="cc-cmp-table">' +
            "<thead><tr><th>비교 항목</th>" + headCols + "</tr></thead>" +
            "<tbody>" +
              makeRow("기준 대비 화력", function (p) {
                var cls = (picked.length > 1 && p.cappedTotalDmg === maxCapped) ? ' class="is-best"' : "";
                return "<td" + cls + ">" + renderRelDelta(p.relCappedPct, p.id === baseId) + "<small>원시(캡전) " + p.relRawPct.toFixed(1) + "% · 계수 " + p.relCoeffPct.toFixed(1) + "%</small></td>";
              }) +
              makeRow("실전 지수 (DB + 메타)", function (p) {
                var maxComp = Math.max.apply(null, picked.map(function (x) { return x.compositeScore; }));
                var cls = (picked.length > 1 && p.compositeScore === maxComp) ? ' class="is-best"' : "";
                return (
                  "<td" + cls + ">" +
                    "<b>종합 " + p.compositeScore.toFixed(1) + "점</b> " + renderSrcBadge("blend") +
                    "<small>보스 실전 " + p.bossScore.toFixed(1) + " · 사냥·파밍 " + p.farmScore.toFixed(1) + "</small>" +
                    "<small>가성비 " + p.budgetScore.toFixed(1) + " · 노작 1방딜 " + fmtShortDmg(p.baseBossDmg) + " (" + p.baseRetentionPct.toFixed(0) + "%)</small>" +
                  "</td>"
                );
              }) +
              makeRow("1스킬 총딜 (캡 적용)", function (p) {
                var cls = (picked.length > 1 && p.cappedTotalDmg === maxCapped) ? ' class="is-best"' : "";
                return "<td" + cls + "><b>" + fmt(p.cappedTotalDmg) + "</b><small>" + (p.isCapped ? "에타 맥뎀 도달" : ("맥뎀 대비 " + p.capRatioPct.toFixed(1) + "%")) + "</small></td>";
              }) +
              makeRow("1스킬 총딜 (캡 미적용)", function (p) {
                var cls = (picked.length > 1 && p.rawTotalDmg === maxRaw) ? ' class="is-best"' : "";
                return "<td" + cls + "><b>" + fmt(p.rawTotalDmg) + "</b><small>원시 1타 " + fmt(p.rawCritHit) + "</small></td>";
              }) +
              makeRow("선택 스킬 · 1타", function (p) {
                return "<td><b>" + esc(p.skill.name) + "</b><small>" + p.skillPct + "% × " + p.hits + "타 (총 " + fmt(p.skillTotalPct) + "%) · 크리 " + fmtDec(p.totalCritPct, 0) + "%</small><small>실전 1타 " + fmt(p.cappedHit) + "</small></td>";
              }) +
              makeRow("최종 계수 · 보스 관통", function (p) {
                var cls = (picked.length > 1 && p.totalCoeff === maxCoeff) ? ' class="is-best"' : "";
                return "<td" + cls + "><b>" + fmtDec(p.totalCoeff, 1) + "</b> " + renderPiercePill(p.pierceStatus, p.pierceGap) + "<small>장비 " + fmtDec(p.equipCoeff, 1) + " + 스탯 " + fmtDec(p.statCoeff, 1) + "</small></td>";
              }) +
              makeRow("장비 실제 능력치 합", function (p) {
                var bestAcc = picked.length > 1 && p.equipAcc === maxAcc;
                var bestCrit = picked.length > 1 && p.equipCrit === maxCrit;
                return (
                  "<td>" +
                    '<div class="cc-cmp-stat-mini">' +
                      "<span>주(" + esc(p.typeCfg.primaryKey) + ") <b>" + fmt(p.equipP) + "</b></span>" +
                      "<span>부(" + esc(p.typeCfg.secondaryKey) + ") <b>" + fmt(p.equipS) + "</b></span>" +
                      "<span" + (bestAcc ? ' class="is-hl"' : "") + ">명중 <b>" + fmt(p.equipAcc) + "</b></span>" +
                      "<span" + (bestCrit ? ' class="is-hl"' : "") + ">크리 <b>" + fmt(p.equipCrit) + "</b></span>" +
                    "</div>" +
                  "</td>"
                );
              }) +
              makeRow("자동 장착 장비", function (p) {
                var s = p.gear.slots || {};
                var lines = [];
                ["무기", "갑옷", "손목", "아티팩트", "효과"].forEach(function (k) {
                  if (s[k]) lines.push("<small><b>" + k + "</b> " + esc(s[k].name) + "</small>");
                });
                return "<td>" + lines.join("") + "</td>";
              }) +
              makeRow("에타 인구 (하이아칸)", function (p) {
                var cls = (picked.length > 1 && p.etaCount === maxEta) ? ' class="is-best"' : "";
                return "<td" + cls + "><b>" + fmt(p.etaCount) + "명</b><small>" + p.etaShare.toFixed(1) + "%</small></td>";
              }) +
              makeRow("시너지 · 장단점", function (p) {
                return "<td><small><b>시너지</b> " + esc(p.synergyNote) + "</small><small><b>장점</b> " + esc(p.pros) + "</small><small><b>주의</b> " + esc(p.cons) + "</small></td>";
              }) +
              makeRow("바로가기", function (p) {
                return '<td><div class="cc-row-btns"><button type="button" class="btn btn-sm" data-cc-skill="' + esc(p.skillCharId) + '">스킬</button><button type="button" class="btn btn-sm" data-cc-action="open-dmg">계수</button></div></td>';
              }) +
            "</tbody>" +
          "</table>" +
        "</div>" +
        "</div>" +
      "</section>"
    );
  }

  function renderHtml() {
    var bundle = buildRows();
    var allRows = bundle.rows;
    var baseId = bundle.baseRow ? bundle.baseRow.id : _state.baselineCharId;
    var q = _state.search.trim().toLowerCase();

    var filtered = allRows.filter(function (r) {
      if (_state.styleFilter !== "all" && r.styleGroup !== _state.styleFilter) return false;
      if (q) {
        var hay = [
          r.name, r.styleLabel, r.spec.label || "", r.spec.shortLabel || "",
          renderGearSummaryLine(r.gear), r.skill.name || "", r.roleTags.join(" "),
          r.synergyNote, r.pros, r.cons
        ].join(" ").toLowerCase();
        if (hay.indexOf(q) < 0) return false;
      }
      return true;
    });

    filtered.sort(function (a, b) {
      if (_state.sortBy === "composite") return (b.compositeScore - a.compositeScore) || (b.bossScore - a.bossScore);
      if (_state.sortBy === "bossScore") return (b.bossScore - a.bossScore) || (b.bossPowerDmg - a.bossPowerDmg);
      if (_state.sortBy === "farmScore") return (b.farmScore - a.farmScore) || (b.huntHpPct - a.huntHpPct);
      if (_state.sortBy === "budgetScore") return (b.budgetScore - a.budgetScore) || (b.baseBossDmg - a.baseBossDmg);
      if (_state.sortBy === "rawDmg") return b.rawTotalDmg - a.rawTotalDmg;
      if (_state.sortBy === "totalCoeff") return b.totalCoeff - a.totalCoeff;
      if (_state.sortBy === "equipAcc") return (b.equipAcc - a.equipAcc) || (b.totalCoeff - a.totalCoeff);
      if (_state.sortBy === "equipCrit") return (b.equipCrit - a.equipCrit) || (b.totalCoeff - a.totalCoeff);
      if (_state.sortBy === "skillTotalPct") return (b.skillTotalPct - a.skillTotalPct) || (b.rawTotalDmg - a.rawTotalDmg);
      if (_state.sortBy === "eta") return b.etaCount - a.etaCount;
      return (b.cappedTotalDmg - a.cappedTotalDmg) || (b.rawTotalDmg - a.rawTotalDmg);
    });

    var rowsHtml = filtered.length
      ? filtered.map(function (r, idx) {
          var inCmp = _state.compareIds.indexOf(r.id) >= 0;
          var isBase = r.id === baseId;
          var barPct = Math.min(100, Math.max(4, Math.round(r.relCappedPct * 0.68)));
          return (
            '<tr class="cc-row' + (inCmp ? " is-picked" : "") + (isBase ? " is-base" : "") + '">' +
              "<td>" +
                '<div class="cc-char-cell">' +
                  '<span class="cc-rank">' + (idx + 1) + "</span>" +
                  '<img src="' + esc(resolveImg(r.icon)) + '" alt="' + esc(r.name) + '" loading="lazy" />' +
                  '<div class="cc-char-meta">' +
                    "<strong>" + esc(r.name) + (isBase ? ' <em class="cc-base-tag">기준</em>' : "") + "</strong>" +
                    '<div class="cc-tags">' + r.roleTags.slice(0, 2).map(function (t) { return "<span>" + esc(t) + "</span>"; }).join("") + "</div>" +
                    '<small class="cc-eta-inline">에타 ' + fmt(r.etaCount) + "명 (" + r.etaShare.toFixed(1) + "%)</small>" +
                  "</div>" +
                "</div>" +
              "</td>" +
              "<td>" +
                '<div class="cc-gear-cell">' +
                  '<div class="cc-gear-head">' +
                    renderSpecSelectHtml(r, false) +
                    '<span class="cc-style-chip is-' + esc(r.styleGroup) + '">' + esc(r.styleLabel) + "</span>" +
                  "</div>" +
                  '<div class="cc-gear-line">' + esc(renderGearSummaryLine(r.gear)) + "</div>" +
                  renderGearDetailsHtml(r) +
                "</div>" +
              "</td>" +
              "<td>" +
                '<div class="cc-stat-grid">' +
                  '<div><span>주</span><b>' + fmt(r.equipP) + "</b></div>" +
                  '<div><span>부</span><b>' + fmt(r.equipS) + "</b></div>" +
                  '<div><span>명중</span><b>' + fmt(r.equipAcc) + "</b></div>" +
                  '<div><span>크리</span><b>' + fmt(r.equipCrit) + "</b></div>" +
                "</div>" +
              "</td>" +
              "<td>" +
                '<div class="cc-coeff-cell">' +
                  "<strong>" + fmtDec(r.totalCoeff, 1) + "</strong>" +
                  renderPiercePill(r.pierceStatus, r.pierceGap) +
                  "<small>장비 " + fmt(r.equipCoeff) + " · 스탯 " + fmt(r.statCoeff) + "</small>" +
                "</div>" +
              "</td>" +
              "<td>" +
                '<div class="cc-dmg-cell">' +
                  renderSkillSelectHtml(r, false) +
                  '<div class="cc-dmg-main">' +
                    "<strong>" + fmt(r.cappedTotalDmg) + "</strong>" +
                    (r.isCapped
                      ? '<span class="cc-cap-tag is-cap">맥뎀</span>'
                      : '<span class="cc-cap-tag">' + r.capRatioPct.toFixed(0) + "%</span>") +
                  "</div>" +
                  "<small>1타 " + fmtShortDmg(r.cappedHit) + " × " + r.hits + "타 · 크리 " + fmtDec(r.totalCritPct, 0) + "%</small>" +
                  '<small class="cc-raw-sub">원시 총딜 ' + fmtShortDmg(r.rawTotalDmg) + " (배율 " + fmt(r.skillTotalPct) + "%)</small>" +
                "</div>" +
              "</td>" +
              "<td>" +
                '<div class="cc-rel-cell">' +
                  renderRelDelta(r.relCappedPct, isBase) +
                  '<div class="cc-rel-bar"><div class="cc-rel-fill' + (r.relCappedPct > 100.1 ? " is-pos" : (r.relCappedPct < 99.9 ? " is-neg" : "")) + '" style="width:' + barPct + '%"></div></div>' +
                  "<small>원시 " + r.relRawPct.toFixed(1) + "%</small>" +
                "</div>" +
              "</td>" +
              "<td>" +
                '<div class="cc-row-btns is-col">' +
                  '<button type="button" class="btn btn-sm ' + (inCmp ? "btn-primary" : "btn-soft") + '" data-cc-toggle="' + r.id + '">' + (inCmp ? "비교 해제" : "비교 담기") + "</button>" +
                  '<button type="button" class="btn btn-sm" data-cc-set-base="' + r.id + '"' + (isBase ? " disabled" : "") + ">" + (isBase ? "현재 기준" : "기준 지정") + "</button>" +
                  '<button type="button" class="btn btn-sm" data-cc-skill="' + esc(r.skillCharId) + '">스킬</button>' +
                "</div>" +
              "</td>" +
            "</tr>"
          );
        }).join("")
      : '<tr><td colspan="7" class="cc-empty">조건에 맞는 캐릭터가 없습니다.</td></tr>';

    return (
      '<div class="cc-shell">' +
        renderBenchBarHtml(bundle) +

        renderGraphSectionHtml(bundle) +

        renderCompareBoxHtml(bundle) +

        '<div class="cc-toolbar">' +
          '<input type="search" id="ccSearchInput" class="text-input cc-search" placeholder="캐릭터·무기·스킬·시너지 검색..." value="' + esc(_state.search) + '" />' +
          '<div class="cc-toolbar-right">' +
            '<select id="ccStyleFilter" class="select-input" aria-label="공격 계열 필터">' +
              '<option value="all"' + (_state.styleFilter === "all" ? " selected" : "") + ">전체 계열</option>" +
              '<option value="phys"' + (_state.styleFilter === "phys" ? " selected" : "") + ">물리 (찌르기·베기·물복)</option>" +
              '<option value="mblade"' + (_state.styleFilter === "mblade" ? " selected" : "") + ">마검</option>" +
              '<option value="matk"' + (_state.styleFilter === "matk" ? " selected" : "") + ">마공</option>" +
              '<option value="mr"' + (_state.styleFilter === "mr" ? " selected" : "") + ">마방</option>" +
            "</select>" +
            '<select id="ccSortBy" class="select-input" aria-label="정렬 기준">' +
              '<option value="composite"' + (_state.sortBy === "composite" ? " selected" : "") + ">종합 점수순 (DB + 메타)</option>" +
              '<option value="bossScore"' + (_state.sortBy === "bossScore" ? " selected" : "") + ">보스 실전순 (DB + 메타)</option>" +
              '<option value="farmScore"' + (_state.sortBy === "farmScore" ? " selected" : "") + ">사냥·파밍순 (DB + 메타)</option>" +
              '<option value="budgetScore"' + (_state.sortBy === "budgetScore" ? " selected" : "") + ">무자본 가성비순 (DB + 메타)</option>" +
              '<option value="cappedDmg"' + (_state.sortBy === "cappedDmg" ? " selected" : "") + ">1스킬 총딜순 (DB 실측 · 캡)</option>" +
              '<option value="rawDmg"' + (_state.sortBy === "rawDmg" ? " selected" : "") + ">원시 총딜순 (DB 실측 · 캡전)</option>" +
              '<option value="totalCoeff"' + (_state.sortBy === "totalCoeff" ? " selected" : "") + ">최종 계수순 (DB 실측)</option>" +
              '<option value="equipAcc"' + (_state.sortBy === "equipAcc" ? " selected" : "") + ">장비 명중순</option>" +
              '<option value="equipCrit"' + (_state.sortBy === "equipCrit" ? " selected" : "") + ">장비 크리순</option>" +
              '<option value="skillTotalPct"' + (_state.sortBy === "skillTotalPct" ? " selected" : "") + ">스킬 총배율순</option>" +
              '<option value="eta"' + (_state.sortBy === "eta" ? " selected" : "") + ">에타 인기순</option>" +
            "</select>" +
            '<button type="button" class="btn btn-sm" data-cc-action="open-eta">에타 순위 →</button>' +
          "</div>" +
        "</div>" +

        '<div class="cc-table-wrap">' +
          '<table class="cc-table">' +
            "<thead><tr>" +
              "<th>캐릭터</th>" +
              "<th>계열 · 동일 티어 장착</th>" +
              "<th>실제 능력치 (장비)</th>" +
              "<th>최종 계수 · 관통</th>" +
              "<th>스킬 · 1스킬 총딜</th>" +
              "<th>기준 대비</th>" +
              "<th>액션</th>" +
            "</tr></thead>" +
            "<tbody>" + rowsHtml + "</tbody>" +
          "</table>" +
        "</div>" +

        '<div class="cc-note">' +
          "<span>※ 계산식은 <b>계수 · 대미지 계산기</b>와 동일한 공식(장비 계수 + 스탯 계수 − 보스 방어계수, 속성·콤보·크리·에타 상한·후행 추뎀)을 사용합니다. 어빌리티·인크립트·부가옵션 등 개인 커스텀은 동일 조건에서 제외됩니다." + (bundle.etaDate ? " (에타 인구 스냅샷: " + esc(bundle.etaDate) + " · 총 " + fmt(bundle.etaTotal) + "명)" : "") + "</span>" +
          '<button type="button" class="btn btn-sm" data-cc-action="open-dmg">상세 계수 계산기 →</button>' +
        "</div>" +
      "</div>"
    );
  }

  /* ==========================================================================
   * Events
   * ========================================================================== */

  function loadMyProfileIntoBench() {
    var prof = (global.TWState && typeof global.TWState.getActiveProfile === "function")
      ? global.TWState.getActiveProfile()
      : null;
    if (!prof) {
      _cfg.onToast("불러올 캐릭터 프로필이 없습니다.", "warn");
      return;
    }
    var build = prof.build && prof.build.presets ? prof.build.presets[String(prof.build.activePreset || 1)] : null;
    var job = prof.job || (build && build.character) || "";
    var calcType = prof.attackStyle || prof.calcType || (build && build.calcType) || "STAB";
    var dmgData = getCalcDamageData();
    var tc = findCalcType(dmgData, calcType);

    if (build && build.stats) {
      var st1 = Number(build.stats[tc.stat1Label]);
      var st2 = Number(build.stats[tc.stat2Label]);
      var dex = Number(build.stats.DEX);
      if (st1 > 0) _state.statPrimary = Math.round(st1);
      if (st2 >= 0) _state.statSecondary = Math.round(st2);
      if (dex > 0) _state.statDex = Math.round(dex);
    }
    if (build && build.etaLevel !== undefined && build.etaLevel !== "" && Number.isFinite(Number(build.etaLevel)) && Number(build.etaLevel) >= 0) {
      _state.etaLevel = parseEtaLevel(build.etaLevel, 0);
    }
    if (build && Number(build.element) > 0) {
      _state.element = Math.round(Number(build.element));
    }

    var ccChars = getData().characters || [];
    for (var i = 0; i < ccChars.length; i++) {
      if (ccChars[i].name === job) {
        _state.baselineCharId = ccChars[i].id;
        if (prof.buildSpec) _state.charSpecMap[job] = prof.buildSpec;
        break;
      }
    }

    _cfg.onToast((job || "내 캐릭터") + " 기준 스탯을 비교 조건에 적용했습니다.", "success");
    _cfg.onRefresh();
  }

  function handleClick(e) {
    var weightBtn = e.target.closest("[data-cc-weight]");
    if (weightBtn) {
      _state.weightPreset = weightBtn.dataset.ccWeight || "balanced";
      _cfg.onRefresh();
      return true;
    }
    var scYBtn = e.target.closest("[data-cc-scatter-y]");
    if (scYBtn) {
      _state.scatterY = scYBtn.dataset.ccScatterY === "farmScore" ? "farmScore" : "bossScore";
      _cfg.onRefresh();
      return true;
    }
    var graphTabBtn = e.target.closest("[data-cc-graph-tab]");
    if (graphTabBtn) {
      var nextTab = graphTabBtn.dataset.ccGraphTab || "metrics";
      _state.graphTab = nextTab;
      if (nextTab === "metrics" && ["composite", "bossScore", "farmScore", "budgetScore", "baseDmg"].indexOf(_state.graphMetric) < 0) {
        _state.graphMetric = "composite";
      } else if (nextTab === "hunt" && ["hpPct", "cappedDmg", "farmScore", "totalCoeff"].indexOf(_state.graphMetric) < 0) {
        _state.graphMetric = "hpPct";
      } else if (nextTab === "boss" && ["cappedDmg", "rawDmg", "skillTotalPct", "totalCoeff", "equipAcc", "equipCrit"].indexOf(_state.graphMetric) < 0) {
        _state.graphMetric = "cappedDmg";
      }
      _cfg.onRefresh();
      return true;
    }
    var gBossBtn = e.target.closest("[data-cc-graph-boss]");
    if (gBossBtn) {
      _state.bossId = gBossBtn.dataset.ccGraphBoss || "apeteria_normal";
      _cfg.onRefresh();
      return true;
    }
    var gHuntBtn = e.target.closest("[data-cc-graph-hunt]");
    if (gHuntBtn) {
      _state.huntingGroundId = gHuntBtn.dataset.ccGraphHunt || "siokahn";
      _cfg.onRefresh();
      return true;
    }
    var gMetricBtn = e.target.closest("[data-cc-graph-metric]");
    if (gMetricBtn) {
      _state.graphMetric = gMetricBtn.dataset.ccGraphMetric || "cappedDmg";
      _cfg.onRefresh();
      return true;
    }
    var hmModeBtn = e.target.closest("[data-cc-heatmap-mode]");
    if (hmModeBtn) {
      _state.heatmapMode = hmModeBtn.dataset.ccHeatmapMode || "boss";
      _cfg.onRefresh();
      return true;
    }
    var jumpBossBtn = e.target.closest("[data-cc-jump-boss]");
    if (jumpBossBtn) {
      _state.bossId = jumpBossBtn.dataset.ccJumpBoss || "apeteria_normal";
      _state.graphTab = "boss";
      _state.graphMetric = "cappedDmg";
      _cfg.onRefresh();
      return true;
    }
    var jumpHuntBtn = e.target.closest("[data-cc-jump-hunt]");
    if (jumpHuntBtn) {
      _state.huntingGroundId = jumpHuntBtn.dataset.ccJumpHunt || "siokahn";
      _state.graphTab = "hunt";
      _state.graphMetric = "hpPct";
      _cfg.onRefresh();
      return true;
    }
    var roleBtn = e.target.closest("[data-cc-role]");
    if (roleBtn) {
      _state.skillRole = roleBtn.dataset.ccRole || "단일";
      _state.charSkillMap = {}; // reset manual skill picks when switching role mode
      _cfg.onRefresh();
      return true;
    }
    var baseBtn = e.target.closest("[data-cc-set-base]");
    if (baseBtn) {
      _state.baselineCharId = Number(baseBtn.dataset.ccSetBase) || 1;
      _cfg.onRefresh();
      return true;
    }
    var toggleBtn = e.target.closest("[data-cc-toggle]");
    if (toggleBtn) {
      var id = Number(toggleBtn.dataset.ccToggle);
      var idx = _state.compareIds.indexOf(id);
      if (idx >= 0) {
        _state.compareIds.splice(idx, 1);
      } else if (_state.compareIds.length >= MAX_COMPARE) {
        _cfg.onToast("최대 3캐릭터까지 동시에 비교할 수 있습니다.", "warn");
        return true;
      } else {
        _state.compareIds.push(id);
      }
      _cfg.onRefresh();
      return true;
    }
    var skillBtn = e.target.closest("[data-cc-skill]");
    if (skillBtn) {
      _cfg.onOpenSkillChar(skillBtn.dataset.ccSkill);
      return true;
    }
    var actBtn = e.target.closest("[data-cc-action]");
    if (!actBtn) return false;
    var act = actBtn.dataset.ccAction;
    if (act === "clear-cmp") {
      _state.compareIds = [];
      _cfg.onRefresh();
    } else if (act === "preset-top3") {
      _state.compareIds = [11, 1, 18]; // 아나이스, 보리스, 예프넨
      _cfg.onRefresh();
    } else if (act === "preset-trio") {
      _state.compareIds = [18, 1, 13]; // 예프넨(물리), 보리스(마검), 클로에(마공)
      _cfg.onRefresh();
    } else if (act === "preset-topdmg") {
      var sorted = buildRows().rows.slice().sort(function (a, b) {
        return (b.cappedTotalDmg - a.cappedTotalDmg) || (b.rawTotalDmg - a.rawTotalDmg);
      });
      _state.compareIds = sorted.slice(0, MAX_COMPARE).map(function (r) { return r.id; });
      _cfg.onRefresh();
    } else if (act === "load-my-profile") {
      loadMyProfileIntoBench();
    } else if (act === "reset-overrides") {
      _state.charSpecMap = {};
      _state.charSkillMap = {};
      _cfg.onToast("개별 계열 · 스킬 선택을 초기화했습니다.", "success");
      _cfg.onRefresh();
    } else if (act === "open-dmg") {
      _cfg.onOpenCalcDamage();
    } else if (act === "open-eta") {
      _cfg.onOpenEta();
    }
    return true;
  }

  function handleInput(e) {
    if (!e.target || e.target.id !== "ccSearchInput") return false;
    _state.search = e.target.value || "";
    var pos = e.target.selectionStart;
    _cfg.onRefresh();
    var next = document.getElementById("ccSearchInput");
    if (next) {
      next.focus();
      try { next.setSelectionRange(pos, pos); } catch (_) {}
    }
    return true;
  }

  function handleChange(e) {
    var t = e.target;
    if (!t) return false;

    if (t.dataset && t.dataset.ccCharSpec) {
      var cn = t.dataset.ccCharSpec;
      _state.charSpecMap[cn] = t.value;
      _cfg.onRefresh();
      return true;
    }
    if (t.dataset && t.dataset.ccCharSkill) {
      var cn2 = t.dataset.ccCharSkill;
      _state.charSkillMap[cn2] = Number(t.value);
      _cfg.onRefresh();
      return true;
    }

    switch (t.id) {
      case "ccStyleFilter":
        _state.styleFilter = t.value || "all";
        break;
      case "ccSortBy":
        _state.sortBy = t.value || "cappedDmg";
        break;
      case "ccTier":
        _state.tier = t.value || "이클립스";
        break;
      case "ccEnchant":
        _state.enchantMode = t.value || "limitP";
        break;
      case "ccPolished":
        _state.polished = Boolean(t.checked);
        break;
      case "ccIncludeArtEff":
        _state.includeArtEff = Boolean(t.checked);
        break;
      case "ccBoss":
        _state.bossId = t.value || "apeteria_normal";
        break;
      case "ccBuffPreset":
        _state.buffPreset = t.value || "solo";
        break;
      case "ccBaseline":
        _state.baselineCharId = Number(t.value) || 1;
        break;
      case "ccStatP":
        _state.statPrimary = Math.min(999, Math.max(0, Math.round(Number(t.value) || 0)));
        break;
      case "ccStatS":
        _state.statSecondary = Math.min(999, Math.max(0, Math.round(Number(t.value) || 0)));
        break;
      case "ccElement":
        _state.element = Math.min(999, Math.max(0, Math.round(Number(t.value) || 0)));
        break;
      case "ccEtaLv":
        _state.etaLevel = parseEtaLevel(t.value, 0);
        break;
      default:
        return false;
    }
    _cfg.onRefresh();
    return true;
  }

  function getState() {
    return Object.assign({}, _state, {
      compareIds: _state.compareIds.slice(),
      charSpecMap: Object.assign({}, _state.charSpecMap),
      charSkillMap: Object.assign({}, _state.charSkillMap)
    });
  }

  function setState(patch) {
    if (!patch || typeof patch !== "object") return;
    Object.keys(patch).forEach(function (k) {
      if (k in _state) _state[k] = patch[k];
    });
  }

  function init(cfg) {
    var c = cfg || {};
    if (c.data) _cfg.data = c.data;
    if (Array.isArray(c.items)) _cfg.items = c.items;
    if (typeof c.onRefresh === "function") _cfg.onRefresh = c.onRefresh;
    if (typeof c.onOpenSkillChar === "function") _cfg.onOpenSkillChar = c.onOpenSkillChar;
    if (typeof c.onOpenCalcDamage === "function") _cfg.onOpenCalcDamage = c.onOpenCalcDamage;
    if (typeof c.onOpenEta === "function") _cfg.onOpenEta = c.onOpenEta;
    if (typeof c.onToast === "function") _cfg.onToast = c.onToast;
  }

  global.TWCharCompare = {
    init: init,
    renderHtml: renderHtml,
    handleClick: handleClick,
    handleInput: handleInput,
    handleChange: handleChange,
    buildRows: buildRows,
    resolveIdenticalGear: resolveIdenticalGear,
    evaluateCharBenchmark: evaluateCharBenchmark,
    getState: getState,
    setState: setState
  };
})(window);
