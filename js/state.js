/* TalesWeaver DB - Core State Engine (v4)
 * Build-free global namespace compatible with file:// and static hosting.
 */
(function (global) {
  "use strict";

  var STORAGE_KEY = "tw_db_state_v4";
  var LEGACY_COMPLETED_KEY = "tw_quest_graph_completed_v3";
  var LEGACY_STEPS_KEY = "tw_quest_graph_steps_v3";
  var SCHEMA_VERSION = 4;

  var TW_CHARACTERS = [
    "미지정",
    "루시안",
    "보리스",
    "막시민",
    "시벨린",
    "조슈아",
    "란지에",
    "이자크",
    "밀라",
    "티치엘",
    "이스핀",
    "나야트레이",
    "아나이스",
    "이솔렛",
    "클로에",
    "벤야",
    "로아미니",
    "녹턴",
    "리체",
    "예프넨"
  ];

  var CALC_SLOTS = ["무기", "갑옷", "손목", "투구", "머리", "몸", "손", "다리", "효과", "아티팩트"];
  var CALC_SUB_TABS = ["hit", "inherit", "eta", "exp", "rare", "weapon", "onekill", "equipment", "encrypt", "damage", "inner", "farming"];
  var CALC_TYPES = ["찌르기", "베기", "물리 복합", "마법 베기", "마법 공격", "마법 방어"];

  var TW_BUILD_STATS = ["STAB", "HACK", "INT", "DEF", "MR", "DEX", "AGI"];
  var TW_PET_SKILL_KEYS = ["focus", "smash", "swift", "harden", "life", "treasure", "sharp", "agile"];
  var TW_ENCHANT_MODES = ["none", "primary_max", "hybrid_max", "acc_crit_max", "full_max", "custom"];

  var TW_PROFILE_ROLES = [
    { id: "main", label: "본캐" },
    { id: "sub", label: "주력 부캐" },
    { id: "explore", label: "탐험 · 숙제" },
    { id: "burning", label: "버닝 · 육성" }
  ];
  var TW_PROFILE_ROLE_IDS = ["main", "sub", "explore", "burning"];
  var TW_PROFILE_ELEMENTS = ["", "화", "수", "풍", "지", "뇌", "백", "흑", "무"];
  var TW_GEAR_TIERS = [
    { id: "", label: "미지정" },
    { id: "burning", label: "버닝 · 도약" },
    { id: "true_infernal", label: "진 인퍼널" },
    { id: "aquilus", label: "아퀼루스" },
    { id: "abyss", label: "어비스" },
    { id: "eclipse", label: "이클립스" },
    { id: "secris", label: "세크리드" }
  ];
  var TW_GEAR_TIER_IDS = ["", "burning", "true_infernal", "aquilus", "abyss", "eclipse", "secris"];
  var ALLOWED_BUILD_CALC_TYPES = ["STAB", "HACK", "PHYSICAL_HYBRID", "MBLADE", "MATK", "MR"];
  var CHAR_DEFAULT_CALC_TYPE = {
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
  };

  function getDefaultCalcTypeForJob(job) {
    if (global.TWCharRules && typeof global.TWCharRules.getDefaultStyle === "function" && job && job !== "미지정") {
      return global.TWCharRules.getDefaultStyle(job);
    }
    if (job && CHAR_DEFAULT_CALC_TYPE[job]) return CHAR_DEFAULT_CALC_TYPE[job];
    return "STAB";
  }

  function resolveProfileStyle(job, rawStyle, fallbackStyle) {
    if (!job || job === "미지정") return "";
    if (global.TWCharRules && typeof global.TWCharRules.resolveStyle === "function") {
      var cand = rawStyle || fallbackStyle;
      return global.TWCharRules.resolveStyle(job, cand);
    }
    if (ALLOWED_BUILD_CALC_TYPES.indexOf(rawStyle) >= 0) return rawStyle;
    if (ALLOWED_BUILD_CALC_TYPES.indexOf(fallbackStyle) >= 0) return fallbackStyle;
    return getDefaultCalcTypeForJob(job);
  }

  function styleToHitCalcType(style) {
    if (global.TWCharRules && typeof global.TWCharRules.getHitCalcLabel === "function") {
      return global.TWCharRules.getHitCalcLabel(style);
    }
    var map = { STAB: "찌르기", HACK: "베기", PHYSICAL_HYBRID: "물리 복합", MBLADE: "마법 베기", MATK: "마법 공격", MR: "마법 방어" };
    return map[style] || "찌르기";
  }

  function normalizeQuickSpec(raw) {
    var qs = raw && typeof raw === "object" ? raw : {};
    return {
      useOverride: Boolean(qs.useOverride),
      acc: Math.min(9999, Math.max(0, toFiniteNumber(qs.acc, 0))),
      crit: Math.min(9999, Math.max(0, toFiniteNumber(qs.crit, 0)))
    };
  }

  var _state = null;
  var _routineQuests = [];
  var _wasFreshLoad = false;
  var LOCAL_BACKUP_API = "/api/local-backup";
  var IDB_NAME = "tw_db_local_backup_v1";
  var IDB_STORE = "snapshots";
  var IDB_KEY = "latest";

  function toFiniteNumber(val, fallback) {
    var n = Number(val);
    return Number.isFinite(n) ? Math.round(n) : fallback;
  }

  function toFiniteDec(val, fallback, digits) {
    var n = Number(val);
    if (!Number.isFinite(n)) return fallback;
    var factor = Math.pow(10, typeof digits === "number" ? digits : 2);
    return Math.round(n * factor) / factor;
  }

  function isLegacySchemaVersion(version) {
    return Number.isInteger(version) && version > 0 && version < SCHEMA_VERSION;
  }

  function createDefaultStatsForType(calcType) {
    if (calcType === "HACK") return { STAB: 200, HACK: 310, INT: 1, DEF: 200, MR: 100, DEX: 310, AGI: 310 };
    if (calcType === "PHYSICAL_HYBRID") return { STAB: 310, HACK: 310, INT: 1, DEF: 200, MR: 100, DEX: 310, AGI: 310 };
    if (calcType === "MBLADE") return { STAB: 1, HACK: 310, INT: 310, DEF: 200, MR: 100, DEX: 310, AGI: 310 };
    if (calcType === "MATK") return { STAB: 1, HACK: 1, INT: 310, DEF: 200, MR: 200, DEX: 310, AGI: 310 };
    if (calcType === "MR") return { STAB: 1, HACK: 1, INT: 200, DEF: 200, MR: 310, DEX: 310, AGI: 310 };
    return { STAB: 310, HACK: 200, INT: 1, DEF: 200, MR: 100, DEX: 310, AGI: 310 };
  }

  var LEGACY_FIRST_BUILD_SKILL = { skillPct: 560, critPct: 250, hits: 10 };

  function getBuildSkills(character) {
    var data = (global.TW_FALLBACK_DATA && global.TW_FALLBACK_DATA.calcDamage) || {};
    var config = (data.characters || []).find(function (entry) { return entry.name === character; });
    return (config && config.skills) || [];
  }

  function getFirstBuildSkill(character, calcType) {
    var skills = getBuildSkills(character);
    for (var idx = 0; idx < skills.length; idx++) {
      var skill = skills[idx];
      if (!skill.calcType || skill.calcType === calcType) return { skill: skill, idx: idx };
    }
    return null;
  }

  function matchesBuildSkill(preset, skill) {
    return skill && preset.skillPct === skill.skillPct && preset.critPct === skill.critPct && preset.hits === skill.hits;
  }

  function hasSelectedBuildSkill(preset) {
    return !preset.skillCustomized &&
      (matchesBuildSkill(preset, getBuildSkills(preset.character)[preset.skillIdx]) ||
        (preset.skillIdx === 0 && matchesBuildSkill(preset, LEGACY_FIRST_BUILD_SKILL)));
  }

  function applyFirstBuildSkill(preset, character, calcType) {
    var first = getFirstBuildSkill(character, calcType);
    if (!first) return;
    preset.skillIdx = first.idx;
    preset.skillPct = first.skill.skillPct;
    preset.critPct = first.skill.critPct;
    preset.hits = first.skill.hits;
  }

  function setBuildCharacter(preset, character) {
    if (preset.character !== character && hasSelectedBuildSkill(preset)) {
      var calcType = getFirstBuildSkill(character, preset.calcType) ? preset.calcType : getDefaultCalcTypeForJob(character);
      applyFirstBuildSkill(preset, character, calcType);
    }
    preset.character = character;
  }

  function setBuildCalcType(preset, calcType) {
    if (preset.calcType === calcType) return;
    if (hasSelectedBuildSkill(preset)) applyFirstBuildSkill(preset, preset.character, calcType);
    var prevDefaults = createDefaultStatsForType(preset.calcType);
    if (preset.stats && TW_BUILD_STATS.every(function (key) { return preset.stats[key] === prevDefaults[key]; })) {
      preset.stats = createDefaultStatsForType(calcType);
    }
    preset.calcType = calcType;
  }

  function createDefaultBuildPreset(label, job, calcType) {
    var slots = {};
    for (var i = 0; i < CALC_SLOTS.length; i++) {
      slots[CALC_SLOTS[i]] = {
        enabled: true,
        itemId: "",
        enchantMode: "primary_max",
        polished: false,
        baseP: 0,
        enchP: 0,
        baseS: 0,
        enchS: 0,
        enhanceLevel: 0,
        baseAcc: 0,
        baseCrit: 0,
        baseDef: 0,
        baseMr: 0,
        baseEva: 0,
        sienaPct: 0,
        abilities: [
          { id: "", addIdx: -1, addVal: 0 },
          { id: "", addIdx: -1, addVal: 0 }
        ],
        options: [
          { id: "", val: 0 },
          { id: "", val: 0 },
          { id: "", val: 0 }
        ],
        optionId: "",
        optionVal: 0
      };
    }
    var charName = job && job !== "미지정" && TW_CHARACTERS.indexOf(job) >= 0 ? job : "나야트레이";
    var defCalcType = calcType || getDefaultCalcTypeForJob(charName);
    var first = getFirstBuildSkill(charName, defCalcType) || { skill: LEGACY_FIRST_BUILD_SKILL, idx: 0 };
    var firstSkill = first.skill;
    return {
      name: label || "기본 세팅",
      character: charName,
      level: 310,
      etaLevel: 0,
      runeLevel: 40,
      calcType: defCalcType,
      skillIdx: first.idx,
      skillPct: firstSkill.skillPct,
      critPct: firstSkill.critPct,
      hits: firstSkill.hits,
      weaponAdd: 0,
      element: 210,
      combo: false,
      sienaDelayPct: 0,
      bossId: "apeteria_normal",
      groundId: "",
      hudMode: "boss",
      onekillGroundId: "siokahn",
      targetMonsterId: "",
      doping: {
        hitBuffs: {},
        trustVal: 30,
        expChecked: {},
        expCustom: { helm_exp: 50, siokahn_core: 50, event_etc: 0 },
        rareChecked: {},
        rareCustom: { event_etc: 0 }
      },
      stats: createDefaultStatsForType(defCalcType),
      statBuffs: {
        dexPct: 0,
        dexFlat: 0,
        agiPct: 0,
        agiFlat: 0,
        primaryFlat: 0,
        secondaryFlat: 0,
        accFlat: 0,
        critFlat: 0
      },
      inner: {
        relicAcc: 17,
        relicAbilAcc: 0,
        relicStat: 0,
        shinjoStat: 0,
        crownStat: 0,
        titleId: "none",
        avatarAcc: 15,
        avatarCrit: 0,
        excavation: true,
        innerCoeff: 0,
        coreSum: 0,
        coreFinalPct: 5,
        extraAcc: 0,
        extraCrit: 0
      },
      pet: {
        presetId: "custom",
        skills: {
          focus: false,
          smash: false,
          swift: false,
          harden: false,
          life: false,
          treasure: false,
          sharp: false,
          agile: false
        },
        primaryStat: 0,
        acc: 0,
        crit: 0,
        dmgPct: 0,
        hp: 0
      },
      battleBuffs: {},
      passives: {
        weakPoint: false,
        fever: false,
        clubFinal: false,
        sniper: 0,
        deepRune: 0,
        judgement: 0,
        corridorFinal: 0,
        traitBuff: false
      },
      party: {},
      extra: {
        atk: 0,
        series: 0,
        add: 0,
        siena: 0,
        crit: 0,
        final: 0,
        taken: 0,
        statRed: 0
      },
      ingameCheck: {
        open: false,
        mr: 0,
        def: 0,
        acc: 0,
        eva: 0
      },
      slots: slots
    };
  }

  function normalizeBuildPreset(raw, fallbackLabel, job, savedVersion) {
    var def = createDefaultBuildPreset(fallbackLabel, job);
    var p = raw && typeof raw === "object" ? raw : {};
    var monsters = (global.TW_FALLBACK_DATA && global.TW_FALLBACK_DATA.monsters || {}).monsters || [];
    var hunting = p.hudMode === "hunt" || p.hudMode === "hunting";
    var legacyBoss = p.bossId || p.targetBoss || def.bossId;
    var target = monsters.find(function (m) { return m.id === p.targetMonsterId; }) ||
      monsters.find(function (m) {
        return hunting ? m.entityType === "mob" && m.onekillGroundId === (p.onekillGroundId || "siokahn") :
          m.entityType === "boss" && (m.calcDamageBossId === legacyBoss || m.id === legacyBoss);
      });
    var allowedTypes = ["STAB", "HACK", "PHYSICAL_HYBRID", "MBLADE", "MATK", "MR"];
    var stRaw = p.stats && typeof p.stats === "object" ? p.stats : {};
    var sbRaw = p.statBuffs && typeof p.statBuffs === "object" ? p.statBuffs : {};
    var inRaw = p.inner && typeof p.inner === "object" ? p.inner : {};
    var petRaw = p.pet && typeof p.pet === "object" ? p.pet : {};
    var petSkRaw = petRaw.skills && typeof petRaw.skills === "object" ? petRaw.skills : {};
    var psRaw = p.passives && typeof p.passives === "object" ? p.passives : {};
    var exRaw = p.extra && typeof p.extra === "object" ? p.extra : {};
    var igRaw = p.ingameCheck && typeof p.ingameCheck === "object" ? p.ingameCheck : {};
    var slRaw = p.slots && typeof p.slots === "object" ? p.slots : {};

    var stats = {};
    for (var sIdx = 0; sIdx < TW_BUILD_STATS.length; sIdx++) {
      var statKey = TW_BUILD_STATS[sIdx];
      stats[statKey] = Math.max(0, toFiniteNumber(stRaw[statKey], def.stats[statKey]));
    }
    var rawResolvedCalc = allowedTypes.indexOf(p.calcType) >= 0 ? p.calcType : def.calcType;
    var hasValidProfJob0 = Boolean(job && job !== "미지정" && TW_CHARACTERS.indexOf(job) >= 0);
    var effStyle0 = (hasValidProfJob0 && global.TWCharRules && typeof global.TWCharRules.resolveStyle === "function")
      ? global.TWCharRules.resolveStyle(job, rawResolvedCalc)
      : rawResolvedCalc;
    if (isLegacySchemaVersion(savedVersion) && ["MATK", "MBLADE", "MR"].indexOf(effStyle0) >= 0) {
      var legacyStats = createDefaultStatsForType("STAB");
      if (TW_BUILD_STATS.every(function (key) { return stRaw[key] === legacyStats[key]; })) {
        stats = createDefaultStatsForType(effStyle0);
      }
    }

    var petSkills = {};
    for (var kIdx = 0; kIdx < TW_PET_SKILL_KEYS.length; kIdx++) {
      var pk = TW_PET_SKILL_KEYS[kIdx];
      petSkills[pk] = Boolean(petSkRaw[pk]);
    }

    var slots = {};
    for (var i = 0; i < CALC_SLOTS.length; i++) {
      var sk = CALC_SLOTS[i];
      var s = slRaw[sk] && typeof slRaw[sk] === "object" ? slRaw[sk] : {};
      var abRawArr = Array.isArray(s.abilities) ? s.abilities : [];
      var abilities = [];
      for (var ai = 0; ai < 2; ai++) {
        var ab = abRawArr[ai] && typeof abRawArr[ai] === "object" ? abRawArr[ai] : {};
        var addIdx = toFiniteNumber(ab.addIdx, -1);
        abilities.push({
          id: typeof ab.id === "string" ? ab.id.trim() : "",
          addIdx: addIdx >= -1 && addIdx <= 20 ? addIdx : -1,
          addVal: Math.max(0, toFiniteDec(ab.addVal, 0, 2))
        });
      }
      var optRawArr = Array.isArray(s.options) ? s.options : null;
      var normOpts = [];
      for (var oi = 0; oi < 3; oi++) {
        if (optRawArr && optRawArr[oi] && typeof optRawArr[oi] === "object") {
          normOpts.push({
            id: typeof optRawArr[oi].id === "string" ? optRawArr[oi].id.trim() : "",
            val: Math.max(0, toFiniteDec(optRawArr[oi].val, 0, 2))
          });
        } else if (!optRawArr && oi === 0 && typeof s.optionId === "string" && s.optionId.trim()) {
          normOpts.push({
            id: s.optionId.trim(),
            val: Math.max(0, toFiniteDec(s.optionVal, 0, 2))
          });
        } else {
          normOpts.push({ id: "", val: 0 });
        }
      }
      slots[sk] = {
        enabled: typeof s.enabled === "boolean" ? s.enabled : true,
        itemId: typeof s.itemId === "string" ? s.itemId.trim() : "",
        enchantMode: TW_ENCHANT_MODES.indexOf(s.enchantMode) >= 0 ? s.enchantMode : "primary_max",
        polished: Boolean(s.polished),
        baseP: Math.max(0, toFiniteNumber(s.baseP, 0)),
        enchP: Math.max(0, toFiniteNumber(s.enchP, 0)),
        baseS: Math.max(0, toFiniteNumber(s.baseS, 0)),
        enchS: Math.max(0, toFiniteNumber(s.enchS, 0)),
        enhanceLevel: Math.min(15, Math.max(0, toFiniteNumber(s.enhanceLevel, 0))),
        baseAcc: Math.max(0, toFiniteNumber(s.baseAcc, 0)),
        baseCrit: Math.max(0, toFiniteNumber(s.baseCrit, 0)),
        baseDef: Math.max(0, toFiniteNumber(s.baseDef, 0)),
        baseMr: Math.max(0, toFiniteNumber(s.baseMr, 0)),
        baseEva: Math.max(0, toFiniteNumber(s.baseEva, 0)),
        sienaPct: Math.max(0, toFiniteDec(s.sienaPct, 0, 2)),
        abilities: abilities,
        options: normOpts,
        optionId: normOpts[0].id,
        optionVal: normOpts[0].val
      };
    }

    var hasValidProfileJob = Boolean(job && job !== "미지정" && TW_CHARACTERS.indexOf(job) >= 0);
    var resolvedChar = hasValidProfileJob
      ? job
      : (typeof p.character === "string" && p.character.trim() ? p.character.trim() : def.character);
    var rawCalcType = allowedTypes.indexOf(p.calcType) >= 0 ? p.calcType : def.calcType;
    var resolvedCalcType = (hasValidProfileJob && global.TWCharRules && typeof global.TWCharRules.resolveStyle === "function")
      ? global.TWCharRules.resolveStyle(job, rawCalcType)
      : rawCalcType;
    var first = getFirstBuildSkill(resolvedChar, resolvedCalcType) || { skill: LEGACY_FIRST_BUILD_SKILL, idx: 0 };
    var skillValues = {
      character: p.character || resolvedChar,
      calcType: rawCalcType,
      skillIdx: Math.max(0, toFiniteNumber(p.skillIdx, first.idx)),
      skillPct: Math.max(0, toFiniteDec(p.skillPct, first.skill.skillPct, 2)),
      critPct: Math.max(0, toFiniteDec(p.critPct, first.skill.critPct, 2)),
      hits: Math.min(50, Math.max(1, toFiniteNumber(p.hits, first.skill.hits))),
      skillCustomized: Boolean(p.skillCustomized)
    };
    setBuildCharacter(skillValues, resolvedChar);
    var savedSkill = getBuildSkills(resolvedChar)[skillValues.skillIdx];
    var savedFirst = savedSkill && getFirstBuildSkill(resolvedChar, savedSkill.calcType);
    if (!skillValues.skillCustomized &&
        ((skillValues.skillIdx === 0 && matchesBuildSkill(skillValues, LEGACY_FIRST_BUILD_SKILL) && !matchesBuildSkill(skillValues, savedSkill)) ||
          (savedSkill && savedSkill.calcType && savedSkill.calcType !== resolvedCalcType &&
            (skillValues.skillIdx === 0 || (savedFirst && skillValues.skillIdx === savedFirst.idx)) &&
            matchesBuildSkill(skillValues, savedSkill)))) {
      applyFirstBuildSkill(skillValues, resolvedChar, resolvedCalcType);
    }
    return {
      name: typeof p.name === "string" && p.name.trim() ? p.name.trim().slice(0, 24) : def.name,
      character: resolvedChar,
      level: Math.min(310, Math.max(1, toFiniteNumber(p.level, def.level))),
      etaLevel: Math.min(100, Math.max(0, toFiniteNumber(p.etaLevel, def.etaLevel))),
      runeLevel: Math.min(100, Math.max(1, toFiniteNumber(p.runeLevel, def.runeLevel))),
      calcType: resolvedCalcType,
      skillIdx: skillValues.skillIdx,
      skillPct: skillValues.skillPct,
      critPct: skillValues.critPct,
      hits: skillValues.hits,
      skillCustomized: skillValues.skillCustomized,
      weaponAdd: Math.max(0, toFiniteNumber(p.weaponAdd, def.weaponAdd)),
      element: Math.max(0, toFiniteNumber(p.element, def.element)),
      combo: Boolean(p.combo),
      sienaDelayPct: [0, 2, 6, 12, 16].indexOf(Number(p.sienaDelayPct)) >= 0 ? Number(p.sienaDelayPct) : 0,
      bossId: (target && target.calcDamageBossId) || legacyBoss,
      groundId: typeof p.groundId === "string" ? p.groundId.trim() : "",
      hudMode: (target ? target.entityType === "mob" : hunting) ? "hunting" : "boss",
      onekillGroundId: typeof p.onekillGroundId === "string" && p.onekillGroundId.trim() ? p.onekillGroundId.trim() : "siokahn",
      targetMonsterId: target ? target.id : typeof p.targetMonsterId === "string" ? p.targetMonsterId.trim() : "",
      doping: (function () {
        var dp = p.doping && typeof p.doping === "object" ? p.doping : {};
        var ec = dp.expCustom && typeof dp.expCustom === "object" ? dp.expCustom : {};
        var rc = dp.rareCustom && typeof dp.rareCustom === "object" ? dp.rareCustom : {};
        var tv = Number(dp.trustVal);
        var hbNorm = normalizeBoolMap(dp.hitBuffs);
        if (hbNorm.twSpirit) {
          hbNorm.twAuraMult = true;
          delete hbNorm.twSpirit;
        }
        return {
          hitBuffs: hbNorm,
          trustVal: Number.isFinite(tv) && tv > 0 ? Math.min(34, Math.max(6, Math.round(tv))) : 30,
          expChecked: normalizeBoolMap(dp.expChecked),
          expCustom: {
            helm_exp: Math.max(0, toFiniteNumber(ec.helm_exp, 50)),
            siokahn_core: Math.max(0, toFiniteNumber(ec.siokahn_core, 50)),
            event_etc: Math.max(0, toFiniteNumber(ec.event_etc, 0))
          },
          rareChecked: normalizeBoolMap(dp.rareChecked),
          rareCustom: {
            event_etc: Math.max(0, toFiniteNumber(rc.event_etc, 0))
          }
        };
      })(),
      stats: stats,
      statBuffs: {
        dexPct: toFiniteDec(sbRaw.dexPct, def.statBuffs.dexPct, 2),
        dexFlat: toFiniteNumber(sbRaw.dexFlat, def.statBuffs.dexFlat),
        agiPct: toFiniteDec(sbRaw.agiPct, def.statBuffs.agiPct, 2),
        agiFlat: toFiniteNumber(sbRaw.agiFlat, def.statBuffs.agiFlat),
        primaryFlat: toFiniteNumber(sbRaw.primaryFlat, def.statBuffs.primaryFlat),
        secondaryFlat: toFiniteNumber(sbRaw.secondaryFlat, def.statBuffs.secondaryFlat),
        accFlat: toFiniteNumber(sbRaw.accFlat, def.statBuffs.accFlat),
        critFlat: toFiniteNumber(sbRaw.critFlat, def.statBuffs.critFlat)
      },
      inner: {
        relicAcc: Math.max(0, toFiniteNumber(inRaw.relicAcc, def.inner.relicAcc)),
        relicAbilAcc: Math.max(0, toFiniteNumber(inRaw.relicAbilAcc, def.inner.relicAbilAcc)),
        relicStat: Math.max(0, toFiniteNumber(inRaw.relicStat, def.inner.relicStat)),
        shinjoStat: Math.max(0, toFiniteNumber(inRaw.shinjoStat, 0)),
        crownStat: Math.max(0, toFiniteNumber(inRaw.crownStat, 0)),
        titleId: typeof inRaw.titleId === "string" && inRaw.titleId.trim() ? inRaw.titleId.trim() : def.inner.titleId,
        avatarAcc: Math.max(0, toFiniteNumber(inRaw.avatarAcc, def.inner.avatarAcc)),
        avatarCrit: Math.max(0, toFiniteNumber(inRaw.avatarCrit, def.inner.avatarCrit)),
        excavation: typeof inRaw.excavation === "boolean" ? inRaw.excavation : def.inner.excavation,
        innerCoeff: Math.max(0, toFiniteNumber(inRaw.innerCoeff, def.inner.innerCoeff)),
        coreSum: Math.max(0, toFiniteNumber(inRaw.coreSum, (Number(inRaw.abyssCore) || 0) + (Number(inRaw.eclipseCore) || 0) + (Number(inRaw.tesisCore) || 0))),
        coreFinalPct: Math.max(0, toFiniteDec(inRaw.coreFinalPct, def.inner.coreFinalPct, 2)),
        extraAcc: toFiniteNumber(inRaw.extraAcc, def.inner.extraAcc),
        extraCrit: toFiniteNumber(inRaw.extraCrit, def.inner.extraCrit)
      },
      pet: {
        presetId: typeof petRaw.presetId === "string" && petRaw.presetId.trim() ? petRaw.presetId.trim() : "custom",
        skills: petSkills,
        primaryStat: Math.max(0, toFiniteNumber(petRaw.primaryStat, 0)),
        acc: Math.max(0, toFiniteNumber(petRaw.acc, 0)),
        crit: Math.max(0, toFiniteNumber(petRaw.crit, 0)),
        dmgPct: Math.max(0, toFiniteDec(petRaw.dmgPct, 0, 2)),
        hp: Math.max(0, toFiniteNumber(petRaw.hp, 0))
      },
      battleBuffs: normalizeBoolMap(p.battleBuffs),
      passives: {
        weakPoint: Boolean(psRaw.weakPoint),
        fever: Boolean(psRaw.fever),
        clubFinal: Boolean(psRaw.clubFinal),
        sniper: Math.min(10, Math.max(0, toFiniteNumber(psRaw.sniper, 0))),
        deepRune: Math.min(3, Math.max(0, toFiniteNumber(psRaw.deepRune, 0))),
        judgement: Math.min(40, Math.max(0, toFiniteNumber(psRaw.judgement, 0))),
        corridorFinal: Math.min(5, Math.max(0, toFiniteNumber(psRaw.corridorFinal, 0))),
        traitBuff: Boolean(psRaw.traitBuff)
      },
      party: normalizeBoolMap(p.party),
      extra: {
        atk: toFiniteDec(exRaw.atk, 0, 2),
        series: toFiniteDec(exRaw.series, 0, 2),
        add: toFiniteDec(exRaw.add, 0, 2),
        siena: toFiniteDec(exRaw.siena, 0, 2),
        crit: toFiniteDec(exRaw.crit, 0, 2),
        final: toFiniteDec(exRaw.final, 0, 2),
        taken: toFiniteDec(exRaw.taken, 0, 2),
        statRed: toFiniteDec(exRaw.statRed, 0, 2)
      },
      ingameCheck: {
        open: Boolean(igRaw.open),
        mr: Math.max(0, toFiniteNumber(igRaw.mr, 0)),
        def: Math.max(0, toFiniteNumber(igRaw.def, 0)),
        acc: Math.max(0, toFiniteNumber(igRaw.acc, 0)),
        eva: Math.max(0, toFiniteNumber(igRaw.eva, 0))
      },
      slots: slots
    };
  }

  function createDefaultBuildState(job) {
    return {
      activeSubTab: "loadout",
      activePreset: 1,
      compareA: 1,
      compareB: 2,
      compareMode: "ability",
      compareEnchantMode: "primary_max",
      filterByJob: true,
      rankSlot: "무기",
      rankSlotIdx: 0,
      rankOptIdx: 0,
      rankAddMode: "bestDmg",
      rankSort: "dmgPct",
      rankGroupFilter: "전체",
      presets: {
        "1": createDefaultBuildPreset("보스 세팅", job),
        "2": createDefaultBuildPreset("사냥 세팅", job),
        "3": createDefaultBuildPreset("비교용 세팅", job)
      }
    };
  }

  function normalizeBuildState(raw, job, savedVersion) {
    var def = createDefaultBuildState(job);
    var b = raw && typeof raw === "object" ? raw : {};
    var prRaw = b.presets && typeof b.presets === "object" ? b.presets : {};
    var allowedSub = ["loadout", "compare"];
    var allowedCompareMode = ["ability", "equipment", "option"];
    var allowedCompareEnch = ["none", "primary_max", "hybrid_max", "acc_crit_max", "full_max"];
    var allowedAddMode = ["bestDmg", "maxStat", "bestAcc", "none"];
    var allowedSort = ["dmgPct", "acc", "crit", "surv"];
    var activePreset = [1, 2, 3].indexOf(Number(b.activePreset)) >= 0 ? Number(b.activePreset) : 1;
    var compareA = [1, 2, 3].indexOf(Number(b.compareA)) >= 0 ? Number(b.compareA) : 1;
    var compareB = [1, 2, 3].indexOf(Number(b.compareB)) >= 0 ? Number(b.compareB) : 2;
    return {
      activeSubTab: allowedSub.indexOf(b.activeSubTab) >= 0 ? b.activeSubTab : def.activeSubTab,
      activePreset: activePreset,
      compareA: compareA,
      compareB: compareB,
      compareMode: allowedCompareMode.indexOf(b.compareMode) >= 0 ? b.compareMode : "ability",
      compareEnchantMode: allowedCompareEnch.indexOf(b.compareEnchantMode) >= 0 ? b.compareEnchantMode : "primary_max",
      filterByJob: typeof b.filterByJob === "boolean" ? b.filterByJob : true,
      rankSlot: CALC_SLOTS.indexOf(b.rankSlot) >= 0 ? b.rankSlot : "무기",
      rankSlotIdx: Number(b.rankSlotIdx) === 1 ? 1 : 0,
      rankOptIdx: [0, 1, 2].indexOf(Number(b.rankOptIdx)) >= 0 ? Number(b.rankOptIdx) : 0,
      rankAddMode: allowedAddMode.indexOf(b.rankAddMode) >= 0 ? b.rankAddMode : "bestDmg",
      rankSort: allowedSort.indexOf(b.rankSort) >= 0 ? b.rankSort : "dmgPct",
      rankGroupFilter: typeof b.rankGroupFilter === "string" && b.rankGroupFilter.trim() ? b.rankGroupFilter.trim() : "전체",
      presets: {
        "1": normalizeBuildPreset(prRaw["1"], "보스 세팅", job, savedVersion),
        "2": normalizeReferencePreset(prRaw["2"], "사냥 세팅", job, savedVersion),
        "3": normalizeReferencePreset(prRaw["3"], "비교용 세팅", job, savedVersion)
      }
    };
  }

  function normalizeReferencePreset(raw, label, job, savedVersion) {
    var reference = raw && raw.sharedReference === true && raw.character !== "미지정" && TW_CHARACTERS.indexOf(raw.character) >= 0;
    var preset = normalizeBuildPreset(raw, label, reference ? raw.character : job, savedVersion);
    if (reference) preset.sharedReference = true;
    return preset;
  }

  function saveReferencePreset(key, raw) {
    if ((key !== "2" && key !== "3") || !raw || raw.character === "미지정" || TW_CHARACTERS.indexOf(raw.character) < 0) return false;
    var profile = getActiveProfile();
    var preset = normalizeBuildPreset(raw, "참고 세팅", raw.character);
    preset.sharedReference = true;
    profile.build.presets[key] = preset;
    save();
    return true;
  }

  function createDefaultDamagePreset() {
    var slots = {};
    for (var i = 0; i < CALC_SLOTS.length; i++) {
      slots[CALC_SLOTS[i]] = {
        enabled: true,
        itemId: "",
        enchantMode: "primary_max",
        polished: false,
        baseP: 0,
        enchP: 0,
        baseS: 0,
        enchS: 0,
        abilP: 0,
        abilS: 0,
        sienaPct: 0
      };
    }
    return {
      character: "나야트레이",
      calcType: "STAB",
      skillIdx: 0,
      skillPct: 560,
      critPct: 250,
      hits: 10,
      weaponAdd: 0,
      flatDmgPerHit: 0,
      etaLevel: 0,
      element: 210,
      innerCoeff: 0,
      combo: false,
      sienaDelayPct: 0,
      bossId: "apeteria_normal",
      stats: { primary: 310, secondary: 200, dex: 310 },
      passives: {
        weakPoint: false,
        fever: false,
        clubFinal: false,
        sniper: 0,
        deepRune: 0,
        judgement: 0,
        corridorFinal: 0,
        traitBuff: false
      },
      party: {},
      extra: { atk: 0, series: 0, add: 0, siena: 0, crit: 0, final: 0, taken: 0, statRed: 0 },
      slots: slots
    };
  }

  function normalizeDamagePreset(raw) {
    var def = createDefaultDamagePreset();
    var p = raw && typeof raw === "object" ? raw : {};
    var allowedTypes = ["STAB", "HACK", "PHYSICAL_HYBRID", "MBLADE", "MATK", "MR"];
    var stRaw = p.stats && typeof p.stats === "object" ? p.stats : {};
    var psRaw = p.passives && typeof p.passives === "object" ? p.passives : {};
    var exRaw = p.extra && typeof p.extra === "object" ? p.extra : {};
    var slRaw = p.slots && typeof p.slots === "object" ? p.slots : {};
    var slots = {};
    for (var i = 0; i < CALC_SLOTS.length; i++) {
      var sk = CALC_SLOTS[i];
      var s = slRaw[sk] && typeof slRaw[sk] === "object" ? slRaw[sk] : {};
      var sp = Number(s.sienaPct);
      slots[sk] = {
        enabled: typeof s.enabled === "boolean" ? s.enabled : true,
        itemId: typeof s.itemId === "string" ? s.itemId.trim() : "",
        enchantMode: TW_ENCHANT_MODES.indexOf(s.enchantMode) >= 0 ? s.enchantMode : "primary_max",
        polished: Boolean(s.polished),
        baseP: Math.max(0, toFiniteNumber(s.baseP, 0)),
        enchP: Math.max(0, toFiniteNumber(s.enchP, 0)),
        baseS: Math.max(0, toFiniteNumber(s.baseS, 0)),
        enchS: Math.max(0, toFiniteNumber(s.enchS, 0)),
        abilP: Math.max(0, toFiniteNumber(s.abilP, 0)),
        abilS: Math.max(0, toFiniteNumber(s.abilS, 0)),
        sienaPct: Number.isFinite(sp) ? Math.max(0, Math.round(sp * 100) / 100) : 0
      };
    }
    function numEx(val) {
      var n = Number(val);
      return Number.isFinite(n) ? Math.round(n * 100) / 100 : 0;
    }
    return {
      character: typeof p.character === "string" && p.character.trim() ? p.character.trim() : def.character,
      calcType: allowedTypes.indexOf(p.calcType) >= 0 ? p.calcType : def.calcType,
      skillIdx: Math.max(0, toFiniteNumber(p.skillIdx, def.skillIdx)),
      skillPct: Math.max(0, numEx(p.skillPct !== undefined ? p.skillPct : def.skillPct)),
      critPct: Math.max(0, numEx(p.critPct !== undefined ? p.critPct : def.critPct)),
      hits: Math.min(50, Math.max(1, toFiniteNumber(p.hits, def.hits))),
      weaponAdd: Math.max(0, toFiniteNumber(p.weaponAdd, def.weaponAdd)),
      flatDmgPerHit: Math.max(0, toFiniteNumber(p.flatDmgPerHit, 0)),
      etaLevel: Math.min(100, Math.max(0, toFiniteNumber(p.etaLevel, def.etaLevel))),
      element: Math.max(0, toFiniteNumber(p.element, def.element)),
      innerCoeff: Math.max(0, toFiniteNumber(p.innerCoeff, 0)),
      combo: Boolean(p.combo),
      sienaDelayPct: [0, 2, 6, 12, 16].indexOf(Number(p.sienaDelayPct)) >= 0 ? Number(p.sienaDelayPct) : 0,
      bossId: typeof p.bossId === "string" && p.bossId.trim() ? p.bossId.trim() : def.bossId,
      stats: {
        primary: Math.max(0, toFiniteNumber(stRaw.primary, def.stats.primary)),
        secondary: Math.max(0, toFiniteNumber(stRaw.secondary, def.stats.secondary)),
        dex: Math.max(0, toFiniteNumber(stRaw.dex, def.stats.dex))
      },
      passives: {
        weakPoint: Boolean(psRaw.weakPoint),
        fever: Boolean(psRaw.fever),
        clubFinal: Boolean(psRaw.clubFinal),
        sniper: Math.min(10, Math.max(0, toFiniteNumber(psRaw.sniper, 0))),
        deepRune: Math.min(3, Math.max(0, toFiniteNumber(psRaw.deepRune, 0))),
        judgement: Math.min(40, Math.max(0, toFiniteNumber(psRaw.judgement, 0))),
        corridorFinal: Math.min(5, Math.max(0, toFiniteNumber(psRaw.corridorFinal, 0))),
        traitBuff: Boolean(psRaw.traitBuff)
      },
      party: normalizeBoolMap(p.party),
      extra: {
        atk: numEx(exRaw.atk),
        series: numEx(exRaw.series),
        add: numEx(exRaw.add),
        siena: numEx(exRaw.siena),
        crit: numEx(exRaw.crit),
        final: numEx(exRaw.final),
        taken: numEx(exRaw.taken),
        statRed: numEx(exRaw.statRed)
      },
      slots: slots
    };
  }

  function createDefaultCalcState() {
    var equipped = {};
    var slotEnabled = {};
    for (var i = 0; i < CALC_SLOTS.length; i++) {
      equipped[CALC_SLOTS[i]] = null;
      slotEnabled[CALC_SLOTS[i]] = true;
    }
    return {
      activeSubTab: "hit",
      calcType: "찌르기",
      statMode: "practical",
      useMaxStats: true,
      includeFullSet: false,
      dexMode: "direct",
      dopedDex: 650,
      dopedAgi: 550,
      baseDex: 310,
      baseAgi: null,
      shinjoStat: 0,
      crownStat: 0,
      relicStat: 0,
      statBuffs: { dexPct: 0, dexFlat: 0, agiPct: 0, agiFlat: 0 },
      dopedBonusAcc: 0,
      dopedBonusFinalCrit: 0,
      hitBuffs: {},
      bonusAcc: 0,
      bonusCrit: 0,
      bonusFinalCrit: 0,
      bonuses: {
        excavation: false,
        avatarTitle: false,
        optionBuff: false
      },
      equipped: equipped,
      slotEnabled: slotEnabled,
      slotExtras: {},
      accRows: {
        relic: { enabled: true, baseAcc: 17, abilityAcc: 0 },
        title: { enabled: true, id: "none" },
        avatar: { enabled: true, acc: 15, crit: 0 },
        etc: { acc: 0, crit: 0 }
      },
      overrides: {},
      selectedGroundId: "",
      selectedBossId: "eclipse_6",
      customBoss: {
        enabled: false,
        acc: 2500,
        crit: 4600
      },
      expBuff: {
        basePresetId: "",
        customBaseExp: 0,
        checked: {},
        customRates: {
          helm_exp: 50,
          siokahn_core: 50,
          event_etc: 0
        }
      },
      rareBuff: {
        checked: {},
        customRates: {
          event_etc: 0
        }
      },
      inherit: {
        stat1: 0,
        stat2: 0,
        incCount: 1,
        targetGrade: "normal",
        fusionMax: false
      },
      eta: {
        fromLv: 1,
        toLv: 100,
        sources: {
          will: true,
          box: true,
          golgoda: false,
          quest: false,
          questTp: false,
          emotion_chamber: false
        }
      },
      weapon: {
        itemId: "",
        useMaxStats: true,
        groupKey: "mr",
        level: 12,
        stat1: 0,
        stat2: 0,
        myDamage: ""
      },
      onekill: {
        groundId: "siokahn",
        customHp: 24500000,
        mode: "level",
        etaLevel: 0,
        manualDamage: 3000000,
        hits: 4,
        weaponAdd: 0,
        extras: {
          stone: 45,
          fever: 0,
          undead: 0,
          title: 0,
          snipe: 25,
          etc: 0
        }
      },
      equipment: {
        part: "무기",
        isolet: false,
        fromIdx: 0,
        toIdx: 4,
        prices: {},
        haggle: {}
      },
      encrypt: {
        itemId: "",
        statKey: "",
        current: 0,
        limit: 0,
        kind: "vianu",
        discount: false,
        hasOpenSlot: true,
        stage: 0,
        feeMan: 666,
        etaScrollMan: 20000,
        tpBundle: 46800,
        tpSeedEok: "",
        scrolls: [
          { enabled: true, value: 12, priceEok: "" },
          { enabled: true, value: 14, priceEok: "" },
          { enabled: true, value: 15, priceEok: "" },
          { enabled: true, value: 16, priceEok: "" }
        ]
      },
      damage: {
        activePreset: 1,
        presets: {
          "1": createDefaultDamagePreset(),
          "2": createDefaultDamagePreset(),
          "3": createDefaultDamagePreset()
        }
      },
      inner: createDefaultInnerCalcState()
    };
  }

  function createDefaultInnerCalcState() {
    return {
      payMode: "seed",
      discount20: false,
      enabled: { core: true, relic: true, soulLink: true, eta: false, excavation: true, siena: false, homework: true },
      core: { tier: "mercurial_abyss", count: 6, fromIdx: 0, toIdx: 24 },
      relic: { pendantFrom: 0, pendantTo: 10, braceletFrom: 0, braceletTo: 10 },
      soulLink: {
        items: [
          { enabled: true, from: 1, to: 10 },
          { enabled: true, from: 1, to: 10 },
          { enabled: true, from: 1, to: 5 },
          { enabled: false, from: 1, to: 10 },
          { enabled: false, from: 1, to: 10 },
          { enabled: false, from: 1, to: 5 },
          { enabled: false, from: 1, to: 9 },
          { enabled: false, from: 1, to: 10 },
          { enabled: false, from: 1, to: 10 },
          { enabled: false, from: 1, to: 10 }
        ]
      },
      eta: { fromLv: 1, toLv: 41 },
      excavation: { statFrom: 0, statTo: 140, accFrom: 0, accTo: 140, critFrom: 0, critTo: 140, tier: "mid", dailyPieces: 12 },
      siena: { count: 10, fromLv: 1, toLv: 5 },
      homework: { runeFrom: 1, runeTo: 40, runeTp: true, crownOwned: 0, crownTarget: 5, emotionOwned: 0, emotionTarget: 60 },
      pricesMan: {}
    };
  }

  function normalizeInnerCalcState(raw) {
    var def = createDefaultInnerCalcState();
    var r = raw && typeof raw === "object" ? raw : {};
    var enRaw = r.enabled && typeof r.enabled === "object" ? r.enabled : {};
    var coreRaw = r.core && typeof r.core === "object" ? r.core : {};
    var relRaw = r.relic && typeof r.relic === "object" ? r.relic : {};
    var slRaw = r.soulLink && typeof r.soulLink === "object" ? r.soulLink : {};
    var slItemsRaw = Array.isArray(slRaw.items) ? slRaw.items : [];
    var etaRaw = r.eta && typeof r.eta === "object" ? r.eta : {};
    var excRaw = r.excavation && typeof r.excavation === "object" ? r.excavation : {};
    var sieRaw = r.siena && typeof r.siena === "object" ? r.siena : {};
    var hwRaw = r.homework && typeof r.homework === "object" ? r.homework : {};
    var allowedExcTiers = ["low", "mid", "high"];
    var slItems = [];
    for (var i = 0; i < 10; i++) {
      var di = def.soulLink.items[i];
      var ri = slItemsRaw[i] && typeof slItemsRaw[i] === "object" ? slItemsRaw[i] : {};
      slItems.push({
        enabled: typeof ri.enabled === "boolean" ? ri.enabled : di.enabled,
        from: Math.max(1, toFiniteNumber(ri.from, di.from)),
        to: Math.max(1, toFiniteNumber(ri.to, di.to))
      });
    }
    return {
      payMode: r.payMode === "elso" ? "elso" : "seed",
      discount20: Boolean(r.discount20),
      enabled: {
        core: typeof enRaw.core === "boolean" ? enRaw.core : def.enabled.core,
        relic: typeof enRaw.relic === "boolean" ? enRaw.relic : def.enabled.relic,
        soulLink: typeof enRaw.soulLink === "boolean" ? enRaw.soulLink : def.enabled.soulLink,
        eta: typeof enRaw.eta === "boolean" ? enRaw.eta : def.enabled.eta,
        excavation: typeof enRaw.excavation === "boolean" ? enRaw.excavation : def.enabled.excavation,
        siena: typeof enRaw.siena === "boolean" ? enRaw.siena : def.enabled.siena,
        homework: typeof enRaw.homework === "boolean" ? enRaw.homework : def.enabled.homework
      },
      core: {
        tier: coreRaw.tier === "eclipse_rubicona" ? "eclipse_rubicona" : "mercurial_abyss",
        count: Math.min(10, Math.max(1, toFiniteNumber(coreRaw.count, def.core.count))),
        fromIdx: Math.min(24, Math.max(0, toFiniteNumber(coreRaw.fromIdx, def.core.fromIdx))),
        toIdx: Math.min(24, Math.max(0, toFiniteNumber(coreRaw.toIdx, def.core.toIdx)))
      },
      relic: {
        pendantFrom: Math.min(20, Math.max(0, toFiniteNumber(relRaw.pendantFrom, def.relic.pendantFrom))),
        pendantTo: Math.min(20, Math.max(0, toFiniteNumber(relRaw.pendantTo, def.relic.pendantTo))),
        braceletFrom: Math.min(20, Math.max(0, toFiniteNumber(relRaw.braceletFrom, def.relic.braceletFrom))),
        braceletTo: Math.min(20, Math.max(0, toFiniteNumber(relRaw.braceletTo, def.relic.braceletTo)))
      },
      soulLink: { items: slItems },
      eta: {
        fromLv: Math.min(100, Math.max(0, toFiniteNumber(etaRaw.fromLv, def.eta.fromLv))),
        toLv: Math.min(100, Math.max(1, toFiniteNumber(etaRaw.toLv, def.eta.toLv)))
      },
      excavation: {
        statFrom: Math.min(140, Math.max(0, toFiniteNumber(excRaw.statFrom, def.excavation.statFrom))),
        statTo: Math.min(140, Math.max(0, toFiniteNumber(excRaw.statTo, def.excavation.statTo))),
        accFrom: Math.min(140, Math.max(0, toFiniteNumber(excRaw.accFrom, def.excavation.accFrom))),
        accTo: Math.min(140, Math.max(0, toFiniteNumber(excRaw.accTo, def.excavation.accTo))),
        critFrom: Math.min(140, Math.max(0, toFiniteNumber(excRaw.critFrom, def.excavation.critFrom))),
        critTo: Math.min(140, Math.max(0, toFiniteNumber(excRaw.critTo, def.excavation.critTo))),
        tier: allowedExcTiers.indexOf(excRaw.tier) >= 0 ? excRaw.tier : def.excavation.tier,
        dailyPieces: Math.max(1, toFiniteNumber(excRaw.dailyPieces, def.excavation.dailyPieces))
      },
      siena: {
        count: Math.min(10, Math.max(1, toFiniteNumber(sieRaw.count, def.siena.count))),
        fromLv: Math.min(10, Math.max(1, toFiniteNumber(sieRaw.fromLv, def.siena.fromLv))),
        toLv: Math.min(10, Math.max(1, toFiniteNumber(sieRaw.toLv, def.siena.toLv)))
      },
      homework: {
        runeFrom: Math.min(100, Math.max(1, toFiniteNumber(hwRaw.runeFrom, def.homework.runeFrom))),
        runeTo: Math.min(100, Math.max(1, toFiniteNumber(hwRaw.runeTo, def.homework.runeTo))),
        runeTp: typeof hwRaw.runeTp === "boolean" ? hwRaw.runeTp : def.homework.runeTp,
        crownOwned: Math.max(0, toFiniteNumber(hwRaw.crownOwned, def.homework.crownOwned)),
        crownTarget: Math.max(0, toFiniteNumber(hwRaw.crownTarget, def.homework.crownTarget)),
        emotionOwned: Math.max(0, toFiniteNumber(hwRaw.emotionOwned, def.homework.emotionOwned)),
        emotionTarget: Math.max(0, toFiniteNumber(hwRaw.emotionTarget, def.homework.emotionTarget))
      },
      pricesMan: normalizeBuffMap(r.pricesMan)
    };
  }

  function normalizeBuffMap(rawObj, defaults) {
    var out = {};
    if (defaults && typeof defaults === "object") {
      Object.keys(defaults).forEach(function (k) {
        out[k] = defaults[k];
      });
    }
    if (rawObj && typeof rawObj === "object") {
      Object.keys(rawObj).forEach(function (k) {
        var n = Number(rawObj[k]);
        if (Number.isFinite(n)) out[k] = Math.max(0, Math.round(n * 100) / 100);
      });
    }
    return out;
  }

  function normalizeBoolMap(rawObj) {
    var out = {};
    if (rawObj && typeof rawObj === "object") {
      Object.keys(rawObj).forEach(function (k) {
        if (rawObj[k]) out[k] = true;
      });
    }
    return out;
  }

  function normalizeCalcState(raw) {
    var def = createDefaultCalcState();
    var c = raw && typeof raw === "object" ? raw : {};
    var statBuffs = c.statBuffs || {};
    var bonuses = c.bonuses && typeof c.bonuses === "object" ? c.bonuses : {};
    var eq = c.equipped && typeof c.equipped === "object" ? c.equipped : {};
    var se = c.slotEnabled && typeof c.slotEnabled === "object" ? c.slotEnabled : {};
    var sx = c.slotExtras && typeof c.slotExtras === "object" ? c.slotExtras : {};
    var ov = c.overrides && typeof c.overrides === "object" ? c.overrides : {};
    var hb = c.hitBuffs && typeof c.hitBuffs === "object" ? c.hitBuffs : {};
    var ar = c.accRows && typeof c.accRows === "object" ? c.accRows : {};
    var cb = c.customBoss && typeof c.customBoss === "object" ? c.customBoss : {};

    var equipped = {};
    var slotEnabled = {};
    var slotExtras = {};
    var overrides = {};
    for (var i = 0; i < CALC_SLOTS.length; i++) {
      var slot = CALC_SLOTS[i];
      equipped[slot] = typeof eq[slot] === "string" && eq[slot].trim() ? eq[slot].trim() : null;
      slotEnabled[slot] = typeof se[slot] === "boolean" ? se[slot] : true;
      if (sx[slot] && typeof sx[slot] === "object") {
        var extraAcc = toFiniteNumber(sx[slot].extraAcc, 0);
        if (extraAcc !== 0) {
          slotExtras[slot] = { extraAcc: extraAcc };
        }
      }
      var slotOv = ov[slot];
      if (slotOv && typeof slotOv === "object") {
        var accOv = slotOv.acc === null || slotOv.acc === "" || slotOv.acc === undefined
          ? null
          : Math.max(0, toFiniteNumber(slotOv.acc, 0));
        var critOv = slotOv.crit === null || slotOv.crit === "" || slotOv.crit === undefined
          ? null
          : Math.max(0, toFiniteNumber(slotOv.crit, 0));
        if (accOv !== null || critOv !== null) {
          overrides[slot] = { acc: accOv, crit: critOv };
        }
      }
    }

    var hitBuffs = {};
    Object.keys(hb).forEach(function (k) {
      if (!hb[k]) return;
      if (k === "twSpirit") hitBuffs.twAuraMult = true;
      else hitBuffs[k] = true;
    });

    var relicRaw = ar.relic && typeof ar.relic === "object" ? ar.relic : {};
    var titleRaw = ar.title && typeof ar.title === "object" ? ar.title : {};
    var avatarRaw = ar.avatar && typeof ar.avatar === "object" ? ar.avatar : {};
    var etcRaw = ar.etc && typeof ar.etc === "object" ? ar.etc : {};
    var expRaw = c.expBuff && typeof c.expBuff === "object" ? c.expBuff : {};
    var rareRaw = c.rareBuff && typeof c.rareBuff === "object" ? c.rareBuff : {};
    var inhRaw = c.inherit && typeof c.inherit === "object" ? c.inherit : {};
    var etaRaw = c.eta && typeof c.eta === "object" ? c.eta : {};
    var etaSrcRaw = etaRaw.sources && typeof etaRaw.sources === "object" ? etaRaw.sources : null;
    var wpnRaw = c.weapon && typeof c.weapon === "object" ? c.weapon : {};
    var okRaw = c.onekill && typeof c.onekill === "object" ? c.onekill : {};
    var okExRaw = okRaw.extras && typeof okRaw.extras === "object" ? okRaw.extras : {};
    var eqRaw = c.equipment && typeof c.equipment === "object" ? c.equipment : {};
    var encRaw = c.encrypt && typeof c.encrypt === "object" ? c.encrypt : {};
    var dmgRaw = c.damage && typeof c.damage === "object" ? c.damage : {};
    var dmgPresetsRaw = dmgRaw.presets && typeof dmgRaw.presets === "object" ? dmgRaw.presets : {};
    var normActivePreset = [1, 2, 3].indexOf(Number(dmgRaw.activePreset)) >= 0 ? Number(dmgRaw.activePreset) : 1;

    var allowedStatModes = ["base", "practical", "max"];
    var normStatMode = allowedStatModes.indexOf(c.statMode) >= 0
      ? c.statMode
      : (typeof c.useMaxStats === "boolean" ? (c.useMaxStats ? "practical" : "base") : def.statMode);
    var allowedInheritGrades = ["normal", "abyss", "eclipse"];
    var allowedWeaponGroups = ["stab", "phys_hybrid", "hack", "matk", "magic_hack", "mr"];
    var allowedEqParts = ["무기", "손목", "갑옷", "투구", "머리", "몸", "손", "다리"];
    var normFromIdx = Math.min(3, Math.max(0, toFiniteNumber(eqRaw.fromIdx, def.equipment.fromIdx)));
    var normToIdx = Math.min(4, Math.max(1, toFiniteNumber(eqRaw.toIdx, def.equipment.toIdx)));
    if (normToIdx <= normFromIdx) normToIdx = Math.min(4, normFromIdx + 1);
    var normEqPrices = {};
    if (eqRaw.prices && typeof eqRaw.prices === "object") {
      Object.keys(eqRaw.prices).forEach(function (k) {
        var pv = eqRaw.prices[k];
        if (pv !== "" && pv !== null && pv !== undefined) {
          var pn = Number(pv);
          if (Number.isFinite(pn) && pn >= 0) normEqPrices[k] = Math.round(pn * 100) / 100;
        }
      });
    }
    var normScrolls = [];
    var rawScrolls = Array.isArray(encRaw.scrolls) ? encRaw.scrolls : [];
    for (var sIdx = 0; sIdx < 4; sIdx++) {
      var defS = def.encrypt.scrolls[sIdx];
      var rs = rawScrolls[sIdx] && typeof rawScrolls[sIdx] === "object" ? rawScrolls[sIdx] : {};
      var pRaw = rs.priceEok;
      var pNorm = "";
      if (pRaw !== "" && pRaw !== null && pRaw !== undefined) {
        var pNum = Number(pRaw);
        if (Number.isFinite(pNum) && pNum >= 0) pNorm = Math.round(pNum * 1000) / 1000;
      }
      normScrolls.push({
        enabled: typeof rs.enabled === "boolean" ? rs.enabled : defS.enabled,
        value: Math.max(1, toFiniteNumber(rs.value, defS.value)),
        priceEok: pNorm
      });
    }
    var tpSeedRaw = encRaw.tpSeedEok;
    var tpSeedNorm = "";
    if (tpSeedRaw !== "" && tpSeedRaw !== null && tpSeedRaw !== undefined) {
      var tpNum = Number(tpSeedRaw);
      if (Number.isFinite(tpNum) && tpNum >= 0) tpSeedNorm = Math.round(tpNum * 1000) / 1000;
    }
    var etaSources = {};
    Object.keys(def.eta.sources).forEach(function (k) {
      etaSources[k] = etaSrcRaw && typeof etaSrcRaw[k] === "boolean"
        ? etaSrcRaw[k]
        : def.eta.sources[k];
    });
    var rawMyDmg = wpnRaw.myDamage;
    var normMyDmg = "";
    if (rawMyDmg !== "" && rawMyDmg !== null && rawMyDmg !== undefined) {
      var dmgNum = Number(rawMyDmg);
      if (Number.isFinite(dmgNum) && dmgNum >= 0) {
        normMyDmg = Math.round(dmgNum);
      }
    }
    return {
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
      bonusFinalCrit: toFiniteNumber(c.bonusFinalCrit, def.bonusFinalCrit),
      baseAgi: (c.baseAgi === null || c.baseAgi === "" || c.baseAgi === undefined) ? null : Math.max(0, toFiniteNumber(c.baseAgi, 0)),
      shinjoStat: Math.max(0, toFiniteNumber(c.shinjoStat, 0)),
      crownStat: Math.max(0, toFiniteNumber(c.crownStat, 0)),
      relicStat: Math.max(0, toFiniteNumber(c.relicStat, 0)),
      statBuffs: {
        dexPct: toFiniteDec(statBuffs.dexPct, 0),
        dexFlat: toFiniteNumber(statBuffs.dexFlat, 0),
        agiPct: toFiniteDec(statBuffs.agiPct, 0),
        agiFlat: toFiniteNumber(statBuffs.agiFlat, 0)
      },
      dopedBonusAcc: toFiniteNumber(c.dopedBonusAcc, 0),
      dopedBonusFinalCrit: toFiniteNumber(c.dopedBonusFinalCrit, 0),
      bonuses: {
        excavation: Boolean(bonuses.excavation),
        avatarTitle: Boolean(bonuses.avatarTitle),
        optionBuff: Boolean(bonuses.optionBuff)
      },
      equipped: equipped,
      slotEnabled: slotEnabled,
      slotExtras: slotExtras,
      accRows: {
        relic: {
          enabled: typeof relicRaw.enabled === "boolean" ? relicRaw.enabled : def.accRows.relic.enabled,
          baseAcc: Math.max(0, toFiniteNumber(relicRaw.baseAcc, def.accRows.relic.baseAcc)),
          abilityAcc: toFiniteNumber(relicRaw.abilityAcc, def.accRows.relic.abilityAcc)
        },
        title: {
          enabled: typeof titleRaw.enabled === "boolean" ? titleRaw.enabled : def.accRows.title.enabled,
          id: typeof titleRaw.id === "string" && titleRaw.id.trim() ? titleRaw.id.trim() : def.accRows.title.id
        },
        avatar: {
          enabled: typeof avatarRaw.enabled === "boolean" ? avatarRaw.enabled : def.accRows.avatar.enabled,
          acc: Math.max(0, toFiniteNumber(avatarRaw.acc, def.accRows.avatar.acc)),
          crit: Math.max(0, toFiniteNumber(avatarRaw.crit, def.accRows.avatar.crit))
        },
        etc: {
          acc: toFiniteNumber(etcRaw.acc, def.accRows.etc.acc),
          crit: toFiniteNumber(etcRaw.crit, def.accRows.etc.crit)
        }
      },
      overrides: overrides,
      selectedGroundId: typeof c.selectedGroundId === "string" ? c.selectedGroundId.trim() : "",
      selectedBossId: typeof c.selectedBossId === "string" && c.selectedBossId.trim() ? c.selectedBossId.trim() : def.selectedBossId,
      customBoss: {
        enabled: Boolean(cb.enabled),
        acc: Math.max(0, toFiniteNumber(cb.acc, def.customBoss.acc)),
        crit: Math.max(0, toFiniteNumber(cb.crit, def.customBoss.crit))
      },
      expBuff: {
        basePresetId: typeof expRaw.basePresetId === "string" ? expRaw.basePresetId.trim() : "",
        customBaseExp: Math.max(0, toFiniteNumber(expRaw.customBaseExp, 0)),
        checked: normalizeBoolMap(expRaw.checked),
        customRates: normalizeBuffMap(expRaw.customRates, def.expBuff.customRates)
      },
      rareBuff: {
        checked: normalizeBoolMap(rareRaw.checked),
        customRates: normalizeBuffMap(rareRaw.customRates, def.rareBuff.customRates)
      },
      inherit: {
        stat1: Math.max(0, toFiniteNumber(inhRaw.stat1, def.inherit.stat1)),
        stat2: Math.max(0, toFiniteNumber(inhRaw.stat2, def.inherit.stat2)),
        incCount: Math.min(60, Math.max(0, toFiniteNumber(inhRaw.incCount, def.inherit.incCount))),
        targetGrade: allowedInheritGrades.indexOf(inhRaw.targetGrade) >= 0 ? inhRaw.targetGrade : def.inherit.targetGrade,
        fusionMax: Boolean(inhRaw.fusionMax)
      },
      eta: {
        fromLv: Math.min(100, Math.max(0, toFiniteNumber(etaRaw.fromLv, def.eta.fromLv))),
        toLv: Math.min(100, Math.max(1, toFiniteNumber(etaRaw.toLv, def.eta.toLv))),
        sources: etaSources
      },
      weapon: {
        itemId: typeof wpnRaw.itemId === "string" ? wpnRaw.itemId.trim() : "",
        useMaxStats: typeof wpnRaw.useMaxStats === "boolean" ? wpnRaw.useMaxStats : def.weapon.useMaxStats,
        groupKey: allowedWeaponGroups.indexOf(wpnRaw.groupKey) >= 0 ? wpnRaw.groupKey : def.weapon.groupKey,
        level: Math.min(15, Math.max(0, toFiniteNumber(wpnRaw.level, def.weapon.level))),
        stat1: Math.max(0, toFiniteNumber(wpnRaw.stat1, def.weapon.stat1)),
        stat2: Math.max(0, toFiniteNumber(wpnRaw.stat2, def.weapon.stat2)),
        myDamage: normMyDmg
      },
      onekill: {
        groundId: typeof okRaw.groundId === "string" && okRaw.groundId.trim() ? okRaw.groundId.trim() : def.onekill.groundId,
        customHp: Math.max(1, toFiniteNumber(okRaw.customHp, def.onekill.customHp)),
        mode: okRaw.mode === "damage" ? "damage" : "level",
        etaLevel: Math.min(100, Math.max(0, toFiniteNumber(okRaw.etaLevel, def.onekill.etaLevel))),
        manualDamage: Math.max(0, toFiniteNumber(okRaw.manualDamage, def.onekill.manualDamage)),
        hits: Math.min(50, Math.max(1, toFiniteNumber(okRaw.hits, def.onekill.hits))),
        weaponAdd: Math.max(0, toFiniteNumber(okRaw.weaponAdd, def.onekill.weaponAdd)),
        extras: {
          stone: Math.max(0, toFiniteNumber(okExRaw.stone, def.onekill.extras.stone)),
          fever: Math.max(0, toFiniteNumber(okExRaw.fever, def.onekill.extras.fever)),
          undead: Math.max(0, toFiniteNumber(okExRaw.undead, def.onekill.extras.undead)),
          title: Math.max(0, toFiniteNumber(okExRaw.title, def.onekill.extras.title)),
          snipe: Math.max(0, toFiniteNumber(okExRaw.snipe, def.onekill.extras.snipe)),
          etc: Math.max(0, toFiniteNumber(okExRaw.etc, def.onekill.extras.etc))
        }
      },
      equipment: {
        part: allowedEqParts.indexOf(eqRaw.part) >= 0 ? eqRaw.part : def.equipment.part,
        isolet: Boolean(eqRaw.isolet),
        fromIdx: normFromIdx,
        toIdx: normToIdx,
        prices: normEqPrices,
        haggle: normalizeBoolMap(eqRaw.haggle)
      },
      encrypt: {
        itemId: typeof encRaw.itemId === "string" ? encRaw.itemId.trim() : "",
        statKey: typeof encRaw.statKey === "string" ? encRaw.statKey.trim() : "",
        current: Math.max(0, toFiniteNumber(encRaw.current, def.encrypt.current)),
        limit: Math.max(0, toFiniteNumber(encRaw.limit, def.encrypt.limit)),
        kind: encRaw.kind === "eta" ? "eta" : "vianu",
        discount: Boolean(encRaw.discount),
        hasOpenSlot: typeof encRaw.hasOpenSlot === "boolean" ? encRaw.hasOpenSlot : def.encrypt.hasOpenSlot,
        stage: Math.max(0, toFiniteNumber(encRaw.stage, def.encrypt.stage)),
        feeMan: Math.max(0, toFiniteNumber(encRaw.feeMan, def.encrypt.feeMan)),
        etaScrollMan: Math.max(0, toFiniteNumber(encRaw.etaScrollMan, def.encrypt.etaScrollMan)),
        tpBundle: Math.max(1, toFiniteNumber(encRaw.tpBundle, def.encrypt.tpBundle)),
        tpSeedEok: tpSeedNorm,
        scrolls: normScrolls
      },
      damage: {
        activePreset: normActivePreset,
        presets: {
          "1": normalizeDamagePreset(dmgPresetsRaw["1"]),
          "2": normalizeDamagePreset(dmgPresetsRaw["2"]),
          "3": normalizeDamagePreset(dmgPresetsRaw["3"])
        }
      },
      inner: normalizeInnerCalcState(c.inner)
    };
  }

  function pad2(n) {
    return String(n).padStart(2, "0");
  }

  function uniqueArray(arr) {
    if (!Array.isArray(arr)) return [];
    var seen = new Set();
    var out = [];
    for (var i = 0; i < arr.length; i++) {
      var v = arr[i];
      if (typeof v === "string" && !seen.has(v)) {
        seen.add(v);
        out.push(v);
      }
    }
    return out;
  }

  function getKstDateParts(date) {
    var d = date instanceof Date ? date : new Date();
    var fmt = new Intl.DateTimeFormat("en-US", {
      timeZone: "Asia/Seoul",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: false
    });
    var parts = fmt.formatToParts(d);
    var map = {};
    for (var i = 0; i < parts.length; i++) {
      map[parts[i].type] = parts[i].value;
    }
    var hour = Number(map.hour);
    if (hour === 24) hour = 0;
    return {
      year: Number(map.year),
      month: Number(map.month),
      day: Number(map.day),
      hour: hour,
      minute: Number(map.minute),
      second: Number(map.second)
    };
  }

  function getKstWeekdayIndex(date) {
    var p = getKstDateParts(date);
    var utcMidnight = new Date(Date.UTC(p.year, p.month - 1, p.day));
    return (utcMidnight.getUTCDay() + 6) % 7; // 0=Mon .. 6=Sun
  }

  function createDefaultPlanState() {
    return {
      targetId: "",
      budgetEok: 100,
      burningMode: "burning",
      spendStyle: "value",
      pinnedAt: "",
      homeTargetId: "",
      customCostsEok: {},
      customCuts: {},
      manualDoneIds: []
    };
  }

  function normalizePlanState(raw) {
    var def = createDefaultPlanState();
    var r = raw && typeof raw === "object" ? raw : {};
    var allowedSpend = ["f2p_min", "value", "fast_seed"];
    return {
      targetId: typeof r.targetId === "string" ? r.targetId.trim() : "",
      budgetEok: Math.max(0, toFiniteNumber(r.budgetEok, def.budgetEok)),
      burningMode: r.burningMode === "noburning" ? "noburning" : "burning",
      spendStyle: allowedSpend.indexOf(r.spendStyle) >= 0 ? r.spendStyle : "value",
      homeTargetId: typeof r.homeTargetId === "string" ? r.homeTargetId.slice(0, 120) : "",
      pinnedAt: typeof r.pinnedAt === "string" ? r.pinnedAt : "",
      customCostsEok: r.customCostsEok && typeof r.customCostsEok === "object" ? r.customCostsEok : {},
      customCuts: r.customCuts && typeof r.customCuts === "object" ? r.customCuts : {},
      manualDoneIds: uniqueArray(r.manualDoneIds)
    };
  }

  function createDefaultRoutineState() {
    return {
      dailyDays: {},
      weeklyCounts: {},
      allowCarry: true,
      onlyPlayable: false,
      showExtendedRoutines: true,
      showNewbieRoutines: false,
      cycleFilter: "all"
    };
  }

  function normalizeRoutineState(raw) {
    var def = createDefaultRoutineState();
    var r = raw && typeof raw === "object" ? raw : {};
    var dailyDays = {};
    if (r.dailyDays && typeof r.dailyDays === "object") {
      Object.keys(r.dailyDays).forEach(function (qid) {
        var arr = Array.isArray(r.dailyDays[qid]) ? r.dailyDays[qid] : [];
        var seen = {};
        var clean = [];
        for (var i = 0; i < arr.length; i++) {
          var d = Number(arr[i]);
          if (Number.isInteger(d) && d >= 0 && d <= 6 && !seen[d]) {
            seen[d] = true;
            clean.push(d);
          }
        }
        clean.sort(function (a, b) { return a - b; });
        if (clean.length > 0) dailyDays[qid] = clean;
      });
    }
    var weeklyCounts = {};
    if (r.weeklyCounts && typeof r.weeklyCounts === "object") {
      Object.keys(r.weeklyCounts).forEach(function (qid) {
        var n = Math.max(0, Math.round(Number(r.weeklyCounts[qid]) || 0));
        if (n > 0) weeklyCounts[qid] = n;
      });
    }
    var allowedCycles = ["all", "daily", "weekly"];
    return {
      dailyDays: dailyDays,
      weeklyCounts: weeklyCounts,
      allowCarry: typeof r.allowCarry === "boolean" ? r.allowCarry : def.allowCarry,
      onlyPlayable: Boolean(r.onlyPlayable),
      showExtendedRoutines: typeof r.showExtendedRoutines === "boolean" ? r.showExtendedRoutines : true,
      showNewbieRoutines: Boolean(r.showNewbieRoutines),
      cycleFilter: allowedCycles.indexOf(r.cycleFilter) >= 0 ? r.cycleFilter : "all"
    };
  }

  function getKstDailyKey(date) {
    var p = getKstDateParts(date);
    return p.year + "-" + pad2(p.month) + "-" + pad2(p.day);
  }

  function getKstWeeklyKey(date) {
    var p = getKstDateParts(date);
    var utcMidnight = new Date(Date.UTC(p.year, p.month - 1, p.day));
    var dow = utcMidnight.getUTCDay(); // 0=Sun .. 6=Sat
    var diffToMonday = (dow + 6) % 7;
    utcMidnight.setUTCDate(utcMidnight.getUTCDate() - diffToMonday);
    return (
      utcMidnight.getUTCFullYear() +
      "-" +
      pad2(utcMidnight.getUTCMonth() + 1) +
      "-" +
      pad2(utcMidnight.getUTCDate())
    );
  }

  function formatDuration(ms) {
    var totalMinutes = Math.max(0, Math.floor(ms / 60000));
    var days = Math.floor(totalMinutes / 1440);
    var hours = Math.floor((totalMinutes % 1440) / 60);
    var minutes = totalMinutes % 60;
    if (days > 0) return days + "일 " + hours + "시간";
    if (hours > 0) return hours + "시간 " + minutes + "분";
    return Math.max(1, minutes) + "분";
  }

  function getNextResetSummary(date) {
    var now = date instanceof Date ? date : new Date();
    var p = getKstDateParts(now);
    // Current KST wall clock expressed as UTC ms for exact arithmetic
    var kstNowAsUtc = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second);
    var nextDailyAsUtc = Date.UTC(p.year, p.month - 1, p.day + 1, 0, 0, 0);
    var dow = new Date(Date.UTC(p.year, p.month - 1, p.day)).getUTCDay();
    var daysUntilMonday = (8 - dow) % 7;
    if (daysUntilMonday === 0) daysUntilMonday = 7;
    var nextWeeklyAsUtc = Date.UTC(p.year, p.month - 1, p.day + daysUntilMonday, 0, 0, 0);

    var dailyMs = nextDailyAsUtc - kstNowAsUtc;
    var weeklyMs = nextWeeklyAsUtc - kstNowAsUtc;

    return {
      dailyKey: getKstDailyKey(now),
      weeklyKey: getKstWeeklyKey(now),
      dailyRemaining: formatDuration(dailyMs),
      weeklyRemaining: formatDuration(weeklyMs),
      label: "일일 " + formatDuration(dailyMs) + " · 주간 " + formatDuration(weeklyMs) + " 남음"
    };
  }

  function buildQuestsMap(questsDb) {
    var map = new Map();
    if (Array.isArray(questsDb)) {
      for (var i = 0; i < questsDb.length; i++) {
        map.set(questsDb[i].id, questsDb[i]);
      }
    }
    return map;
  }

  function syncProfileStyle(profile, opts) {
    if (!profile || typeof profile !== "object") return profile;
    var o = opts && typeof opts === "object" ? opts : {};
    if (o.job !== undefined) {
      profile.job = TW_CHARACTERS.indexOf(o.job) >= 0 ? o.job : "미지정";
    }
    var safeJob = TW_CHARACTERS.indexOf(profile.job) >= 0 ? profile.job : "미지정";
    var fallbackCalcType = getDefaultCalcTypeForJob(safeJob);
    var reqStyle = o.attackStyle !== undefined ? o.attackStyle : (o.calcType !== undefined ? o.calcType : (profile.attackStyle || profile.calcType));
    var reqSpecId = o.buildSpec !== undefined ? o.buildSpec : (o.jobChanged ? "" : profile.buildSpec);
    var specObj = (global.TWCharRules && global.TWCharRules.resolveSpec && safeJob !== "미지정")
      ? global.TWCharRules.resolveSpec(safeJob, reqSpecId, reqStyle || fallbackCalcType)
      : null;
    var safeBuildSpec = specObj ? specObj.id : "";
    var safeAttackStyle = specObj ? specObj.calcType : resolveProfileStyle(safeJob, reqStyle, fallbackCalcType);
    var safeCalcType = safeAttackStyle || (ALLOWED_BUILD_CALC_TYPES.indexOf(reqStyle) >= 0 ? reqStyle : fallbackCalcType);

    profile.job = safeJob;
    profile.buildSpec = safeBuildSpec;
    profile.attackStyle = safeAttackStyle;
    profile.calcType = safeCalcType;

    if (profile.build && profile.build.presets) {
      var activeKey = String(profile.build.activePreset || 1);
      ["1", "2", "3"].forEach(function (pk) {
        var pr = profile.build.presets[pk];
        if (!pr || (pk !== "1" && pr.sharedReference)) return;
        if (safeJob !== "미지정") setBuildCharacter(pr, safeJob);
        if (pk === activeKey || o.jobChanged || o.syncAllPresets) {
          setBuildCalcType(pr, safeCalcType);
        } else if (safeJob !== "미지정" && global.TWCharRules && typeof global.TWCharRules.resolveStyle === "function") {
          setBuildCalcType(pr, global.TWCharRules.resolveStyle(safeJob, pr.calcType));
        } else if (pr.character === safeJob) {
          setBuildCalcType(pr, safeCalcType);
        }
      });
    }
    if (profile.calc && typeof profile.calc === "object") {
      profile.calc.calcType = styleToHitCalcType(safeCalcType);
    }
    return profile;
  }

  function normalizeBurningExpiry(raw) {
    var r = raw || {};
    var date = typeof r.date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(r.date) ? r.date : "";
    if (date) {
      var parsed = new Date(date + "T00:00:00Z");
      if (!isFinite(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== date) date = "";
    }
    var replacements = {};
    CALC_SLOTS.forEach(function (slot) {
      var id = r.replacements && r.replacements[slot];
      if (typeof id === "string" && id.length <= 120 && id) replacements[slot] = id;
    });
    return { date: date, replacements: replacements };
  }

  function saveBurningExpiry(value) {
    var profile = getActiveProfile();
    profile.burningExpiry = normalizeBurningExpiry(value);
    save();
    return profile.burningExpiry;
  }

  function getHomeHistory(profile) {
    var raw = profile.homeHistory || {};
    var result = {};
    ["search", "tool"].forEach(function (kind) {
      result[kind] = uniqueArray(raw[kind]).filter(function (value) {
        return typeof value === "string" && value.trim() && value.length <= 120;
      }).slice(0, 5);
    });
    return result;
  }

  function recordHomeHistory(kind, value) {
    if (kind !== "search" && kind !== "tool") return;
    var entry = String(value || "").trim().slice(0, 120);
    if (!entry) return;
    var profile = getActiveProfile();
    var history = getHomeHistory(profile);
    if (history[kind][0] === entry) return;
    history[kind] = [entry].concat(history[kind].filter(function (previous) { return previous !== entry; })).slice(0, 5);
    profile.homeHistory = history;
    save();
  }

  function createProfile(id, name, job, now, extra) {
    var safeJob = TW_CHARACTERS.indexOf(job) >= 0 ? job : "미지정";
    var ex = extra && typeof extra === "object" ? extra : {};
    var safeRole = TW_PROFILE_ROLE_IDS.indexOf(ex.role) >= 0 ? ex.role : (id === "main" ? "main" : "sub");
    var rawStyle = ex.attackStyle || ex.calcType;
    var build = createDefaultBuildState(safeJob);
    var initCalc = createDefaultCalcState();
    var prof = {
      id: id,
      name: (name || "본캐").trim().slice(0, 24) || "본캐",
      job: safeJob,
      role: safeRole,
      pinned: Boolean(ex.pinned),
      buildViewMode: "expert",
      calcType: "",
      attackStyle: "",
      buildSpec: "",
      element: "",
      gearTier: TW_GEAR_TIER_IDS.indexOf(ex.gearTier) >= 0 ? ex.gearTier : "",
      memo: typeof ex.memo === "string" ? ex.memo.trim().slice(0, 120) : "",
      quickSpec: normalizeQuickSpec(ex.quickSpec),
      completedIds: [],
      achievedIds: [],
      dailyDoneIds: [],
      weeklyDoneIds: [],
      completedSteps: [],
      lastDailyKey: getKstDailyKey(now),
      lastWeeklyKey: getKstWeeklyKey(now),
      calc: initCalc,
      build: build,
      routine: createDefaultRoutineState(),
      burningExpiry: normalizeBurningExpiry(),
      bossCombatLogs: [],
      plan: createDefaultPlanState()
    };
    syncProfileStyle(prof, { job: safeJob, buildSpec: ex.buildSpec, attackStyle: ex.attackStyle, calcType: rawStyle, syncAllPresets: true });
    var fallbackEl = (global.TWCharRules && global.TWCharRules.getDefaultElement && safeJob !== "미지정")
      ? global.TWCharRules.getDefaultElement(safeJob, prof.buildSpec, prof.calcType)
      : "";
    prof.element = (typeof ex.element === "string" && ex.element && TW_PROFILE_ELEMENTS.indexOf(ex.element) >= 0)
      ? ex.element
      : (TW_PROFILE_ELEMENTS.indexOf(fallbackEl) >= 0 ? fallbackEl : "");
    var ap = build.presets["1"];
    if (ex.level !== undefined && ex.level !== "" && Number.isFinite(Number(ex.level))) {
      ap.level = Math.min(310, Math.max(1, toFiniteNumber(ex.level, ap.level)));
    }
    if (ex.etaLevel !== undefined && ex.etaLevel !== "" && Number.isFinite(Number(ex.etaLevel))) {
      ap.etaLevel = Math.min(100, Math.max(0, toFiniteNumber(ex.etaLevel, ap.etaLevel)));
    }
    if (ex.runeLevel !== undefined && ex.runeLevel !== "" && Number.isFinite(Number(ex.runeLevel))) {
      ap.runeLevel = Math.min(100, Math.max(1, toFiniteNumber(ex.runeLevel, ap.runeLevel)));
    }
    return prof;
  }

  function migrateLegacyQuestIds(list) {
    var src = uniqueArray(list);
    var out = [];
    for (var i = 0; i < src.length; i++) {
      var id = src[i];
      if (id === "lost_island") {
        if (out.indexOf("lost_island_p1") < 0) out.push("lost_island_p1");
        if (out.indexOf("lost_island_p2") < 0) out.push("lost_island_p2");
      } else if (out.indexOf(id) < 0) {
        out.push(id);
      }
    }
    return out;
  }

  function migrateLegacyStepKeys(list) {
    var src = uniqueArray(list);
    var out = [];
    var prefix = "lost_island__step_";
    for (var i = 0; i < src.length; i++) {
      var key = src[i];
      if (typeof key === "string" && key.indexOf(prefix) === 0) {
        var mapped = "lost_island_p1__step_" + key.slice(prefix.length);
        if (out.indexOf(mapped) < 0) out.push(mapped);
      } else if (out.indexOf(key) < 0) {
        out.push(key);
      }
    }
    return out;
  }

  function normalizeProfile(raw, now, savedVersion) {
    var p = raw && typeof raw === "object" ? raw : {};
    var safeId = typeof p.id === "string" && p.id.trim() ? p.id.trim() : "profile_" + Date.now();
    var safeJob = TW_CHARACTERS.indexOf(p.job) >= 0 ? p.job : "미지정";
    var build = normalizeBuildState(p.build, safeJob, savedVersion);
    var activePresetKey = String(build.activePreset || 1);
    var ap = build.presets && build.presets[activePresetKey];
    var fallbackCalcType = (ap && ALLOWED_BUILD_CALC_TYPES.indexOf(ap.calcType) >= 0)
      ? ap.calcType
      : getDefaultCalcTypeForJob(safeJob);
    var safeRole = TW_PROFILE_ROLE_IDS.indexOf(p.role) >= 0 ? p.role : (safeId === "main" ? "main" : "sub");
    var rawNormStyle = p.attackStyle || p.calcType;
    var safeElement = TW_PROFILE_ELEMENTS.indexOf(p.element) >= 0 ? p.element : "";
    var safeGearTier = TW_GEAR_TIER_IDS.indexOf(p.gearTier) >= 0 ? p.gearTier : "";
    var prof = {
      id: safeId,
      name: typeof p.name === "string" && p.name.trim() ? p.name.trim().slice(0, 24) : "캐릭터",
      job: safeJob,
      role: safeRole,
      pinned: Boolean(p.pinned),
      buildViewMode: p.buildViewMode === "simple" ? "simple" : "expert",
      calcType: ALLOWED_BUILD_CALC_TYPES.indexOf(p.calcType) >= 0 ? p.calcType : fallbackCalcType,
      attackStyle: rawNormStyle || fallbackCalcType,
      buildSpec: typeof p.buildSpec === "string" ? p.buildSpec : "",
      element: safeElement,
      gearTier: safeGearTier,
      memo: typeof p.memo === "string" ? p.memo.trim().slice(0, 120) : "",
      quickSpec: normalizeQuickSpec(p.quickSpec),
      completedIds: migrateLegacyQuestIds(p.completedIds),
      achievedIds: migrateLegacyQuestIds(p.achievedIds),
      dailyDoneIds: uniqueArray(p.dailyDoneIds),
      weeklyDoneIds: uniqueArray(p.weeklyDoneIds),
      completedSteps: migrateLegacyStepKeys(p.completedSteps),
      lastDailyKey: typeof p.lastDailyKey === "string" && p.lastDailyKey ? p.lastDailyKey : getKstDailyKey(now),
      lastWeeklyKey: typeof p.lastWeeklyKey === "string" && p.lastWeeklyKey ? p.lastWeeklyKey : getKstWeeklyKey(now),
      calc: normalizeCalcState(p.calc),
      build: build,
      routine: normalizeRoutineState(p.routine),
      homeRoutine: p.homeRoutine ? normalizeHomeRoutine(p.homeRoutine) : undefined,
      burningExpiry: normalizeBurningExpiry(p.burningExpiry),
      bossCombatLogs: normalizeBossCombatLogs(p.bossCombatLogs),
      homeHistory: getHomeHistory(p),
      itemPlan: global.TWItemPlanner ? global.TWItemPlanner.normalize(p.itemPlan) : p.itemPlan,
      plan: normalizePlanState(p.plan)
    };
    syncProfileStyle(prof, {
      job: safeJob,
      buildSpec: prof.buildSpec,
      attackStyle: rawNormStyle || fallbackCalcType,
      calcType: prof.calcType
    });
    return prof;
  }

  function getCombatBosses() {
    var data = global.TW_FALLBACK_DATA || {};
    return ((data.monsters || {}).monsters || []).filter(function (monster) {
      return monster.entityType === "boss";
    });
  }

  function isCombatBossId(id) {
    var data = global.TW_FALLBACK_DATA || {};
    return typeof id === "string" && getCombatBosses().concat((data.guideData || {}).bosses || []).some(function (boss) {
      return boss.id === id;
    });
  }

  function normalizeBossCombatLog(raw, id) {
    if (!raw || typeof id !== "string" || !/^[a-zA-Z0-9_-]{1,80}$/.test(id) || !isCombatBossId(raw.bossId)) return null;
    var date = raw.date;
    if (typeof date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return null;
    var day = new Date(date + "T00:00:00Z");
    if (!isFinite(day.getTime()) || day.toISOString().slice(0, 10) !== date) return null;
    if (typeof raw.cleared !== "boolean" || (raw.partyType !== "solo" && raw.partyType !== "party") ||
        typeof raw.durationSec !== "number" || raw.durationSec % 1 !== 0 || raw.durationSec < 1 || raw.durationSec > 86400) return null;
    var snapshot = {};
    if (!raw.specSnapshot || !["acc", "crit", "totalCoeff", "etaLevel"].every(function (key) {
      var value = raw.specSnapshot[key];
      if (typeof value !== "number" || !isFinite(value)) return false;
      snapshot[key] = value;
      return true;
    })) return null;
    return {
      id: id,
      bossId: raw.bossId,
      date: date,
      cleared: raw.cleared,
      durationSec: raw.durationSec,
      partyType: raw.partyType,
      specSnapshot: snapshot,
      memo: typeof raw.memo === "string" ? raw.memo.replace(/[\r\n\u2028\u2029]+/g, " ").trim().slice(0, 120) : ""
    };
  }

  function normalizeBossCombatLogs(raw) {
    var seen = Object.create(null);
    return (Array.isArray(raw) ? raw : []).map(function (entry) {
      var log = normalizeBossCombatLog(entry, entry && entry.id);
      if (!log || seen[log.id]) return null;
      seen[log.id] = true;
      return log;
    }).filter(Boolean);
  }

  function getBossCombatLogs(bossId) {
    var logs = getActiveProfile().bossCombatLogs || [];
    return JSON.parse(JSON.stringify(logs.filter(function (log) { return !bossId || log.bossId === bossId; })));
  }

  function saveBossCombatLog(raw, id) {
    var profile = getActiveProfile();
    var logs = profile.bossCombatLogs || [];
    var index = -1;
    if (id !== undefined) {
      index = logs.map(function (log) { return log.id; }).indexOf(id);
      if (index < 0 || !raw || raw.bossId !== logs[index].bossId) return null;
    } else {
      var prefix = "combat_" + Date.now() + "_";
      var suffix = logs.length;
      do { id = prefix + suffix++; } while (logs.some(function (log) { return log.id === id; }));
    }
    var log = normalizeBossCombatLog(raw, id);
    if (!log) return null;
    if (index < 0) logs.push(log);
    else logs[index] = log;
    profile.bossCombatLogs = logs;
    save();
    return JSON.parse(JSON.stringify(log));
  }

  function deleteBossCombatLog(id) {
    var profile = getActiveProfile();
    var logs = profile.bossCombatLogs || [];
    var remaining = logs.filter(function (log) { return log.id !== id; });
    if (remaining.length === logs.length) return false;
    profile.bossCombatLogs = remaining;
    save();
    return true;
  }

  function safeParseJson(str) {
    if (!str) return null;
    try {
      return JSON.parse(str);
    } catch (_) {
      return null;
    }
  }

  function save(opts) {
    if (!_state) return;
    if (!opts || !opts.preserveTimestamp) {
      _state.updatedAt = new Date().toISOString();
    }
    try {
      global.localStorage.setItem(STORAGE_KEY, JSON.stringify(_state));
    } catch (_) {
      // Ignore quota or private-mode errors safely
    }
  }

  function migrateFromV3(questsDb, now) {
    var legacyCompleted = safeParseJson(global.localStorage.getItem(LEGACY_COMPLETED_KEY));
    var legacySteps = safeParseJson(global.localStorage.getItem(LEGACY_STEPS_KEY));
    var profile = createProfile("main", "본캐", "미지정", now);

    if (Array.isArray(legacyCompleted) && legacyCompleted.length > 0) {
      var qMap = buildQuestsMap(questsDb);
      var completedIds = [];
      var achievedIds = [];
      var dailyDoneIds = [];
      var weeklyDoneIds = [];

      for (var i = 0; i < legacyCompleted.length; i++) {
        var id = legacyCompleted[i];
        if (typeof id !== "string") continue;
        var q = qMap.get(id);
        if (q && q.cycleType === "daily") {
          if (achievedIds.indexOf(id) < 0) achievedIds.push(id);
          if (dailyDoneIds.indexOf(id) < 0) dailyDoneIds.push(id);
        } else if (q && q.cycleType === "weekly") {
          if (achievedIds.indexOf(id) < 0) achievedIds.push(id);
          if (weeklyDoneIds.indexOf(id) < 0) weeklyDoneIds.push(id);
        } else {
          if (completedIds.indexOf(id) < 0) completedIds.push(id);
        }
      }

      profile.completedIds = migrateLegacyQuestIds(completedIds);
      profile.achievedIds = migrateLegacyQuestIds(achievedIds);
      profile.dailyDoneIds = dailyDoneIds;
      profile.weeklyDoneIds = weeklyDoneIds;
    }

    if (Array.isArray(legacySteps)) {
      profile.completedSteps = migrateLegacyStepKeys(legacySteps);
    }

    return {
      schemaVersion: SCHEMA_VERSION,
      activeProfileId: "main",
      theme: "light",
      profiles: [profile]
    };
  }

  function load(questsDb, now) {
    var refDate = now instanceof Date ? now : new Date();
    var raw = safeParseJson(global.localStorage.getItem(STORAGE_KEY));

    if (raw && (raw.schemaVersion === SCHEMA_VERSION || isLegacySchemaVersion(raw.schemaVersion)) && Array.isArray(raw.profiles) && raw.profiles.length > 0) {
      var profiles = raw.profiles.map(function (p) {
        return normalizeProfile(p, refDate, raw.schemaVersion);
      });
      var activeExists = profiles.some(function (p) {
        return p.id === raw.activeProfileId;
      });
      _wasFreshLoad = false;
      _state = {
        schemaVersion: SCHEMA_VERSION,
        updatedAt: typeof raw.updatedAt === "string" ? raw.updatedAt : "",
        itemShared: global.TWItemPlanner ? global.TWItemPlanner.normalizeGroups(raw.itemShared) : raw.itemShared,
        itemTooltips: normalizeItemTooltips(raw.itemTooltips),
        activeProfileId: activeExists ? raw.activeProfileId : profiles[0].id,
        theme: raw.theme === "dark" ? "dark" : "light",
        profiles: profiles
      };
      if (isLegacySchemaVersion(raw.schemaVersion)) save({ preserveTimestamp: true });
    } else {
      _wasFreshLoad = true;
      _state = migrateFromV3(questsDb, refDate);
      save({ preserveTimestamp: true });
    }

    if (questsDb && questsDb.length) _routineQuests = questsDb;
    checkAutoReset(questsDb, refDate);
    migrateHomeRoutines(refDate);
    return _state;
  }

  function getState() {
    if (!_state) load([]);
    return _state;
  }

  function getProfiles() {
    return getState().profiles;
  }

  function getActiveProfile() {
    var st = getState();
    for (var i = 0; i < st.profiles.length; i++) {
      if (st.profiles[i].id === st.activeProfileId) return st.profiles[i];
    }
    st.activeProfileId = st.profiles[0].id;
    return st.profiles[0];
  }

  function addUnique(arr, value) {
    if (arr.indexOf(value) < 0) arr.push(value);
  }

  function removeValue(arr, value) {
    var idx = arr.indexOf(value);
    if (idx >= 0) arr.splice(idx, 1);
  }

  function clearStepsForCycle(profile, questsDb, cycleType) {
    if (!Array.isArray(questsDb) || questsDb.length === 0) return;
    var targetPrefixes = [];
    for (var i = 0; i < questsDb.length; i++) {
      if (questsDb[i].cycleType === cycleType) {
        targetPrefixes.push(questsDb[i].id + "__step_");
      }
    }
    if (targetPrefixes.length === 0) return;
    profile.completedSteps = profile.completedSteps.filter(function (stepKey) {
      for (var j = 0; j < targetPrefixes.length; j++) {
        if (stepKey.indexOf(targetPrefixes[j]) === 0) return false;
      }
      return true;
    });
  }

  function clearStepsForQuest(profile, questId) {
    var prefix = questId + "__step_";
    profile.completedSteps = profile.completedSteps.filter(function (k) {
      return k.indexOf(prefix) !== 0;
    });
  }

  function markAllStepsDone(profile, quest) {
    var routes = (quest && Array.isArray(quest.route)) ? quest.route : [];
    for (var i = 0; i < routes.length; i++) {
      addUnique(profile.completedSteps, getStepKey(quest.id, routes[i].step));
    }
  }

  function checkAutoReset(questsDb, now) {
    var st = getState();
    var refDate = now instanceof Date ? now : new Date();
    if (questsDb && questsDb.length) _routineQuests = questsDb;
    var availableQuests = _routineQuests.length ? _routineQuests : ((global.TW_FALLBACK_DATA || {}).quests || []);
    var currentDailyKey = getKstDailyKey(refDate);
    var currentWeeklyKey = getKstWeeklyKey(refDate);
    var activeId = st.activeProfileId;
    var activeDailyReset = false;
    var activeWeeklyReset = false;
    var changed = false;

    for (var i = 0; i < st.profiles.length; i++) {
      var p = st.profiles[i];
      if (p.lastDailyKey !== currentDailyKey) {
        if (p.dailyDoneIds.length > 0 && p.id === activeId) activeDailyReset = true;
        p.dailyDoneIds = [];
        clearHomeRoutineCycle(p.homeRoutine, true);
        clearStepsForCycle(p, availableQuests, "daily");
        p.lastDailyKey = currentDailyKey;
        changed = true;
      }
      if (p.lastWeeklyKey !== currentWeeklyKey) {
        if (p.weeklyDoneIds.length > 0 && p.id === activeId) activeWeeklyReset = true;
        p.weeklyDoneIds = [];
        p.routine = normalizeRoutineState(p.routine);
        p.routine.dailyDays = {};
        p.routine.weeklyCounts = {};
        clearHomeRoutineCycle(p.homeRoutine, false);
        clearStepsForCycle(p, availableQuests, "weekly");
        p.lastWeeklyKey = currentWeeklyKey;
        changed = true;
      }
    }

    if (changed) save();
    return {
      dailyReset: activeDailyReset,
      weeklyReset: activeWeeklyReset
    };
  }

  function getStepKey(questId, stepNum) {
    return questId + "__step_" + stepNum;
  }

  function getStepProgress(quest, profile) {
    var p = profile || getActiveProfile();
    var routes = (quest && Array.isArray(quest.route)) ? quest.route : [];
    if (routes.length === 0) return { done: 0, total: 0 };
    var done = 0;
    for (var i = 0; i < routes.length; i++) {
      if (p.completedSteps.indexOf(getStepKey(quest.id, routes[i].step)) >= 0) done++;
    }
    return { done: done, total: routes.length };
  }

  function isStepDone(questId, stepNum, profile) {
    var p = profile || getActiveProfile();
    return p.completedSteps.indexOf(getStepKey(questId, stepNum)) >= 0;
  }

  function isAchieved(questId, profile) {
    var p = profile || getActiveProfile();
    return p.achievedIds.indexOf(questId) >= 0;
  }

  function isDoneNow(quest, profile) {
    if (!quest) return false;
    var p = profile || getActiveProfile();
    if (quest.cycleType === "daily" || quest.cycleType === "weekly") {
      checkAutoReset();
      return (quest.cycleType === "daily" ? p.dailyDoneIds : p.weeklyDoneIds).indexOf(quest.id) >= 0;
    }
    return p.completedIds.indexOf(quest.id) >= 0;
  }

  function isPrereqSatisfied(questId, questsMap, profile) {
    var p = profile || getActiveProfile();
    var q = questsMap && typeof questsMap.get === "function" ? questsMap.get(questId) : null;
    if (q && (q.cycleType === "daily" || q.cycleType === "weekly")) {
      return (
        p.achievedIds.indexOf(questId) >= 0 ||
        p.dailyDoneIds.indexOf(questId) >= 0 ||
        p.weeklyDoneIds.indexOf(questId) >= 0
      );
    }
    return p.completedIds.indexOf(questId) >= 0;
  }

  function getMissingPrereqs(quest, questsMap, profile) {
    var reqs = (quest && Array.isArray(quest.requires)) ? quest.requires : [];
    var missing = [];
    for (var i = 0; i < reqs.length; i++) {
      if (!isPrereqSatisfied(reqs[i], questsMap, profile)) {
        missing.push(reqs[i]);
      }
    }
    return missing;
  }

  function getNodeState(quest, questsMap, profile) {
    var p = profile || getActiveProfile();
    if (isDoneNow(quest, p)) return "done";
    var missing = getMissingPrereqs(quest, questsMap, p);
    if (missing.length === 0) {
      if ((quest.cycleType === "daily" || quest.cycleType === "weekly") && p.achievedIds.indexOf(quest.id) >= 0) {
        return "ready-achieved";
      }
      return "ready";
    }
    return "locked";
  }

  function markQuestDone(profile, quest) {
    if (!quest) return;
    if (quest.cycleType === "daily") {
      addUnique(profile.dailyDoneIds, quest.id);
      addUnique(profile.achievedIds, quest.id);
    } else if (quest.cycleType === "weekly") {
      var meta = global.TWRoutine && global.TWRoutine.getMeta(quest.id);
      var max = meta ? meta.weeklyMax : 1;
      applyRoutineWeeklyCount(profile, quest.id, max, max);
    } else {
      addUnique(profile.completedIds, quest.id);
    }
    markAllStepsDone(profile, quest);
  }

  function toggleComplete(quest) {
    checkAutoReset(null);
    if (!quest) return false;
    var p = getActiveProfile();
    var nowDone = false;

    if (quest.cycleType === "daily") {
      p.routine = normalizeRoutineState(p.routine);
      var todayIdx = getKstWeekdayIndex();
      var daysArr = Array.isArray(p.routine.dailyDays[quest.id]) ? p.routine.dailyDays[quest.id].slice() : [];
      if (p.dailyDoneIds.indexOf(quest.id) >= 0) {
        removeValue(p.dailyDoneIds, quest.id);
        var dPos = daysArr.indexOf(todayIdx);
        if (dPos >= 0) daysArr.splice(dPos, 1);
        if (daysArr.length > 0) p.routine.dailyDays[quest.id] = daysArr;
        else delete p.routine.dailyDays[quest.id];
        // Keep achievedIds so downstream unlocks do NOT re-lock!
        nowDone = false;
      } else {
        markQuestDone(p, quest);
        if (daysArr.indexOf(todayIdx) < 0) daysArr.push(todayIdx);
        daysArr.sort(function (a, b) { return a - b; });
        p.routine.dailyDays[quest.id] = daysArr;
        nowDone = true;
      }
    } else if (quest.cycleType === "weekly") {
      if (p.weeklyDoneIds.indexOf(quest.id) >= 0) {
        applyRoutineWeeklyCount(p, quest.id, 0, 1);
        // Keep achievedIds so downstream unlocks do NOT re-lock!
        nowDone = false;
      } else {
        markQuestDone(p, quest);
        nowDone = true;
      }
    } else {
      if (p.completedIds.indexOf(quest.id) >= 0) {
        removeValue(p.completedIds, quest.id);
        nowDone = false;
      } else {
        markQuestDone(p, quest);
        nowDone = true;
      }
    }

    save();
    return nowDone;
  }

  function toggleAchieved(questId) {
    var p = getActiveProfile();
    var nowAchieved;
    if (p.achievedIds.indexOf(questId) >= 0) {
      removeValue(p.achievedIds, questId);
      removeValue(p.dailyDoneIds, questId);
      removeValue(p.weeklyDoneIds, questId);
      nowAchieved = false;
    } else {
      addUnique(p.achievedIds, questId);
      nowAchieved = true;
    }
    save();
    return nowAchieved;
  }

  function toggleStep(quest, stepNum) {
    if (!quest) return;
    checkAutoReset();
    var p = getActiveProfile();
    var key = getStepKey(quest.id, stepNum);
    if (p.completedSteps.indexOf(key) >= 0) {
      removeValue(p.completedSteps, key);
    } else {
      addUnique(p.completedSteps, key);
    }
    var prog = getStepProgress(quest, p);
    if (prog.total > 0 && prog.done === prog.total) {
      markQuestDone(p, quest);
    }
    save();
  }

  function toggleAllSteps(quest) {
    if (!quest) return;
    checkAutoReset();
    var p = getActiveProfile();
    var prog = getStepProgress(quest, p);
    if (prog.total > 0 && prog.done === prog.total) {
      clearStepsForQuest(p, quest.id);
    } else {
      markQuestDone(p, quest);
    }
    save();
  }

  function completeWithAncestors(quest, ancestors) {
    checkAutoReset(null);
    if (!quest) return;
    var p = getActiveProfile();
    if (Array.isArray(ancestors)) {
      for (var i = 0; i < ancestors.length; i++) {
        var anc = ancestors[i];
        if (!anc) continue;
        if (anc.cycleType === "daily" || anc.cycleType === "weekly") {
          // Only record permanent unlock milestone; do NOT falsely check off today's routine.
          addUnique(p.achievedIds, anc.id);
        } else {
          addUnique(p.completedIds, anc.id);
          markAllStepsDone(p, anc);
        }
      }
    }
    markQuestDone(p, quest);
    save();
  }

  function manualReset(type, questsDb, now) {
    var p = getActiveProfile();
    var refDate = now instanceof Date ? now : new Date();
    p.routine = normalizeRoutineState(p.routine);
    if (type === "daily") {
      p.dailyDoneIds = [];
      var todayIdx = getKstWeekdayIndex(refDate);
      Object.keys(p.routine.dailyDays).forEach(function (qid) {
        var nextArr = (p.routine.dailyDays[qid] || []).filter(function (d) { return d !== todayIdx; });
        if (nextArr.length > 0) p.routine.dailyDays[qid] = nextArr;
        else delete p.routine.dailyDays[qid];
      });
      clearHomeRoutineCycle(p.homeRoutine, true);
      clearStepsForCycle(p, questsDb, "daily");
      p.lastDailyKey = getKstDailyKey(refDate);
    } else if (type === "weekly") {
      p.weeklyDoneIds = [];
      p.routine.dailyDays = {};
      p.routine.weeklyCounts = {};
      clearHomeRoutineCycle(p.homeRoutine, false);
      clearStepsForCycle(p, questsDb, "weekly");
      p.lastWeeklyKey = getKstWeeklyKey(refDate);
    } else if (type === "all") {
      p.completedIds = [];
      p.achievedIds = [];
      p.dailyDoneIds = [];
      p.weeklyDoneIds = [];
      p.completedSteps = [];
      p.routine = createDefaultRoutineState();
      clearHomeRoutineCycle(p.homeRoutine, true);
      clearHomeRoutineCycle(p.homeRoutine, false);
      p.lastDailyKey = getKstDailyKey(refDate);
      p.lastWeeklyKey = getKstWeeklyKey(refDate);
    }
    save();
  }

  // Only bind home rows that represent the same completion or counter.
  var HOME_ROUTINE_LINKS = {
    d_eta_lapis: ["eta_system", 1, true],
    d_excavation: ["excavation", 1, true],
    d_mining: ["architect_mine", 1, true],
    w_army_train: ["army_training", 7],
    w_siokahn_odin: ["shiokan_odin", 7],
    w_eclipse_raid: ["eclipse_raid", 7],
    w_shinjo: ["shinjo_nest", 7],
    w_lumina: ["lumina_corridor", 1],
    w_emotion_chamber: ["emotion_chamber", 3],
    w_abandon: ["abandon_road", 30],
    o_agnes: ["rune_agnes", 7],
    o_catacomb: ["catacomb", 5],
    o_final_battle: ["final_battle", 1]
  };

  function normalizeHomeRoutine(raw) {
    var home = raw && typeof raw === "object" ? raw : {};
    var result = {};
    ["done", "counts", "hidden", "difficulties", "closing", "crown"].forEach(function (key) {
      result[key] = home[key] && typeof home[key] === "object" && !Array.isArray(home[key])
        ? JSON.parse(JSON.stringify(home[key])) : {};
    });
    result.customTasks = Array.isArray(home.customTasks) ? JSON.parse(JSON.stringify(home.customTasks)) : [];
    ["content", "item", "exp"].forEach(function (key) {
      result.crown[key] = Math.min(key === "content" ? 30000 : 10000, Math.max(0, toFiniteNumber(result.crown[key], 0)));
    });
    result.crown.apeteriaHard = Boolean(result.crown.apeteriaHard);
    result.crown.finalBattle = Boolean(result.crown.finalBattle);
    result.closing.elsoCap = Boolean(result.closing.elsoCap);
    result.closing.essenceBuff = Boolean(result.closing.essenceBuff);
    return result;
  }

  function clearHomeRoutineCycle(home, daily) {
    if (!home) return;
    var dailyIds = home.customTasks.filter(function (task) { return task.group === "daily"; }).map(function (task) { return task.id; });
    ["done", "counts"].forEach(function (key) {
      Object.keys(home[key]).forEach(function (id) {
        if ((id.indexOf("d_") === 0 || dailyIds.indexOf(id) >= 0) === daily) delete home[key][id];
      });
    });
    if (!daily) {
      home.crown = normalizeHomeRoutine().crown;
      home.closing.elsoCap = false;
      delete home.closing.elsoProgress;
    }
  }

  function legacyHomeWeekKey(now) {
    var d = new Date(now.getTime() + 9 * 3600000);
    d.setUTCDate(d.getUTCDate() + 4 - (d.getUTCDay() || 7));
    var start = Date.UTC(d.getUTCFullYear(), 0, 1);
    return d.getUTCFullYear() + "-W" + pad2(Math.ceil(((d - start) / 86400000 + 1) / 7));
  }

  function readLinkedHomeCount(p, link, today) {
    if (link[2]) {
      return p.dailyDoneIds.indexOf(link[0]) >= 0 || (p.routine.dailyDays[link[0]] || []).indexOf(today) >= 0 ? 1 : 0;
    }
    return p.weeklyDoneIds.indexOf(link[0]) >= 0 ? link[1] : Math.min(link[1], p.routine.weeklyCounts[link[0]] || 0);
  }

  function applyLinkedHomeCount(p, link, count, today) {
    var id = link[0];
    if (link[2]) {
      var days = p.routine.dailyDays[id] || [];
      if (count) {
        addUnique(days, today);
        days.sort(function (a, b) { return a - b; });
        p.routine.dailyDays[id] = days;
        addUnique(p.dailyDoneIds, id);
      } else {
        removeValue(days, today);
        if (!days.length) delete p.routine.dailyDays[id];
        removeValue(p.dailyDoneIds, id);
      }
    } else {
      applyRoutineWeeklyCount(p, id, count, link[1]);
    }
    if (count) addUnique(p.achievedIds, id);
  }

  function migrateHomeRoutines(now) {
    var store = safeParseJson(global.localStorage.getItem("tw_db_home_checklist_v1"));
    var changed = false;
    _state.profiles.forEach(function (p) {
      if (p.homeRoutine) return;
      var raw = store && store.profiles && store.profiles[p.id];
      if (!raw) return;
      var home = normalizeHomeRoutine(raw);
      if (raw.dayKey && raw.dayKey !== getKstDailyKey(now)) clearHomeRoutineCycle(home, true);
      if (raw.weekKey && raw.weekKey !== legacyHomeWeekKey(now)) clearHomeRoutineCycle(home, false);
      var today = getKstWeekdayIndex(now);
      Object.keys(HOME_ROUTINE_LINKS).forEach(function (id) {
        var link = HOME_ROUTINE_LINKS[id];
        var count = home.done[id] ? link[1] : Math.min(link[1], Math.max(0, Number(home.counts[id]) || 0));
        if (count > readLinkedHomeCount(p, link, today)) applyLinkedHomeCount(p, link, count, today);
        delete home.done[id];
        delete home.counts[id];
      });
      p.homeRoutine = home;
      changed = true;
    });
    if (changed) save();
  }

  function getHomeRoutine(profileId) {
    checkAutoReset();
    var p = getProfiles().filter(function (profile) { return profile.id === profileId; })[0] || getActiveProfile();
    var home = normalizeHomeRoutine(p.homeRoutine);
    home.dayKey = p.lastDailyKey;
    home.weekKey = p.lastWeeklyKey;
    var today = getKstWeekdayIndex();
    Object.keys(HOME_ROUTINE_LINKS).forEach(function (id) {
      var link = HOME_ROUTINE_LINKS[id];
      home.counts[id] = readLinkedHomeCount(p, link, today);
      home.done[id] = home.counts[id] >= link[1];
    });
    return home;
  }

  function saveHomeRoutine(profileId, home) {
    checkAutoReset();
    var p = getProfiles().filter(function (profile) { return profile.id === profileId; })[0] || getActiveProfile();
    if (home.dayKey !== p.lastDailyKey || home.weekKey !== p.lastWeeklyKey) return false;
    var next = normalizeHomeRoutine(home);
    var today = getKstWeekdayIndex();
    Object.keys(HOME_ROUTINE_LINKS).forEach(function (id) {
      var link = HOME_ROUTINE_LINKS[id];
      var count = next.done[id] ? link[1] : Math.min(link[1], Math.max(0, Number(next.counts[id]) || 0));
      if (count !== readLinkedHomeCount(p, link, today)) applyLinkedHomeCount(p, link, count, today);
      delete next.done[id];
      delete next.counts[id];
    });
    p.homeRoutine = next;
    save();
    return true;
  }

  function getRoutineState(profile) {
    checkAutoReset(null);
    var p = profile || getActiveProfile();
    p.routine = normalizeRoutineState(p.routine);
    return p.routine;
  }

  function saveRoutineOptions(patch) {
    var p = getActiveProfile();
    p.routine = normalizeRoutineState(p.routine);
    if (patch && typeof patch === "object") {
      if (typeof patch.allowCarry === "boolean") p.routine.allowCarry = patch.allowCarry;
      if (typeof patch.onlyPlayable === "boolean") p.routine.onlyPlayable = patch.onlyPlayable;
      if (typeof patch.showExtendedRoutines === "boolean") p.routine.showExtendedRoutines = patch.showExtendedRoutines;
      if (typeof patch.showNewbieRoutines === "boolean") p.routine.showNewbieRoutines = patch.showNewbieRoutines;
      if (["all", "daily", "weekly"].indexOf(patch.cycleFilter) >= 0) p.routine.cycleFilter = patch.cycleFilter;
    }
    save();
    return p.routine;
  }

  function toggleRoutineDailyDay(quest, dayIdx, now) {
    checkAutoReset(null, now);
    if (!quest) return false;
    var p = getActiveProfile();
    p.routine = normalizeRoutineState(p.routine);
    var d = Math.max(0, Math.min(6, Math.round(Number(dayIdx) || 0)));
    var todayIdx = getKstWeekdayIndex(now);
    var arr = Array.isArray(p.routine.dailyDays[quest.id]) ? p.routine.dailyDays[quest.id].slice() : [];
    var pos = arr.indexOf(d);
    var nowOn;
    if (pos >= 0) {
      arr.splice(pos, 1);
      nowOn = false;
    } else {
      arr.push(d);
      arr.sort(function (a, b) { return a - b; });
      nowOn = true;
    }
    if (arr.length > 0) p.routine.dailyDays[quest.id] = arr;
    else delete p.routine.dailyDays[quest.id];

    if (d === todayIdx) {
      if (nowOn) {
        addUnique(p.dailyDoneIds, quest.id);
        addUnique(p.achievedIds, quest.id);
      } else {
        removeValue(p.dailyDoneIds, quest.id);
      }
    } else if (nowOn) {
      addUnique(p.achievedIds, quest.id);
    }
    save();
    return nowOn;
  }

  function setRoutineWeeklyCount(quest, count, maxCount) {
    return updateRoutineWeeklyCount(quest, maxCount, function () { return count; });
  }

  function adjustRoutineWeeklyCount(quest, delta, maxCount) {
    return updateRoutineWeeklyCount(quest, maxCount, function (current, max) {
      return delta === null ? (current >= max ? 0 : max) : current + delta;
    });
  }

  function updateRoutineWeeklyCount(quest, maxCount, nextCount) {
    checkAutoReset();
    if (!quest) return 0;
    var p = getActiveProfile();
    var maxC = Math.max(1, Math.round(Number(maxCount) || 1));
    var current = p.weeklyDoneIds.indexOf(quest.id) >= 0 ? maxC : (p.routine.weeklyCounts[quest.id] || 0);
    var nextC = Math.max(0, Math.min(maxC, Math.round(Number(nextCount(current, maxC)) || 0)));
    applyRoutineWeeklyCount(p, quest.id, nextC, maxC);
    save();
    return nextC;
  }

  function applyRoutineWeeklyCount(p, id, count, maxCount) {
    if (count > 0) p.routine.weeklyCounts[id] = count;
    else delete p.routine.weeklyCounts[id];
    if (count >= maxCount) addUnique(p.weeklyDoneIds, id);
    else removeValue(p.weeklyDoneIds, id);
    if (count > 0) addUnique(p.achievedIds, id);
  }

  function generateProfileId() {
    return "char_" + Date.now() + "_" + Math.floor(Math.random() * 10000);
  }

  function addProfile(name, job, now, extra) {
    var st = getState();
    var id = generateProfileId();
    var profile = createProfile(id, name, job, now, extra);
    st.profiles.push(profile);
    st.activeProfileId = profile.id;
    save();
    return profile;
  }

  function updateProfile(id, patch) {
    var st = getState();
    var pt = patch && typeof patch === "object" ? patch : {};
    for (var i = 0; i < st.profiles.length; i++) {
      var p = st.profiles[i];
      if (p.id !== id) continue;
      var prevJob = p.job;
      if (typeof pt.name === "string" && pt.name.trim()) {
        p.name = pt.name.trim().slice(0, 24);
      }
      if (TW_CHARACTERS.indexOf(pt.job) >= 0) {
        p.job = pt.job;
      }
      if (TW_PROFILE_ROLE_IDS.indexOf(pt.role) >= 0) {
        p.role = pt.role;
      }
      if (typeof pt.pinned === "boolean") {
        p.pinned = pt.pinned;
      }
      if (TW_PROFILE_ELEMENTS.indexOf(pt.element) >= 0) {
        p.element = pt.element;
      }
      if (TW_GEAR_TIER_IDS.indexOf(pt.gearTier) >= 0) {
        p.gearTier = pt.gearTier;
      }
      if (typeof pt.memo === "string") {
        p.memo = pt.memo.trim().slice(0, 120);
      }
      if (pt.quickSpec && typeof pt.quickSpec === "object") {
        p.quickSpec = normalizeQuickSpec(pt.quickSpec);
      }

      p.build = normalizeBuildState(p.build, p.job);
      var activeKey = String(p.build.activePreset || 1);
      var ap = p.build.presets[activeKey];

      var jobChanged = TW_CHARACTERS.indexOf(pt.job) >= 0 && pt.job !== prevJob;
      var reqStyle = pt.attackStyle !== undefined ? pt.attackStyle : pt.calcType;
      if (jobChanged || reqStyle !== undefined || pt.buildSpec !== undefined || (TW_CHARACTERS.indexOf(pt.job) >= 0 && pt.job !== "미지정")) {
        p.calc = normalizeCalcState(p.calc);
        syncProfileStyle(p, {
          job: TW_CHARACTERS.indexOf(pt.job) >= 0 ? pt.job : p.job,
          buildSpec: pt.buildSpec !== undefined ? pt.buildSpec : (jobChanged ? "" : p.buildSpec),
          attackStyle: reqStyle !== undefined ? reqStyle : p.attackStyle,
          calcType: reqStyle !== undefined ? reqStyle : p.calcType,
          jobChanged: jobChanged
        });
      }
      if (ap) {
        if (pt.level !== undefined && pt.level !== "" && Number.isFinite(Number(pt.level))) {
          ap.level = Math.min(310, Math.max(1, toFiniteNumber(pt.level, ap.level)));
        }
        if (pt.etaLevel !== undefined && pt.etaLevel !== "" && Number.isFinite(Number(pt.etaLevel))) {
          ap.etaLevel = Math.min(100, Math.max(0, toFiniteNumber(pt.etaLevel, ap.etaLevel)));
        }
        if (pt.runeLevel !== undefined && pt.runeLevel !== "" && Number.isFinite(Number(pt.runeLevel))) {
          ap.runeLevel = Math.min(100, Math.max(1, toFiniteNumber(pt.runeLevel, ap.runeLevel)));
        }
        if (Array.isArray(pt.clearSlots) && pt.clearSlots.length > 0 && ap.slots) {
          pt.clearSlots.forEach(function (sk) {
            var sl = ap.slots[sk];
            if (!sl) return;
            sl.itemId = "";
            sl.baseP = 0;
            sl.enchP = 0;
            sl.baseS = 0;
            sl.enchS = 0;
            sl.baseAcc = 0;
            sl.baseCrit = 0;
            sl.baseDef = 0;
            sl.baseMr = 0;
            sl.baseEva = 0;
          });
        }
      }
      save();
      return p;
    }
    return null;
  }

  function duplicateProfile(id, now) {
    var st = getState();
    var srcIdx = -1;
    for (var i = 0; i < st.profiles.length; i++) {
      if (st.profiles[i].id === id) { srcIdx = i; break; }
    }
    if (srcIdx < 0) return null;
    var src = st.profiles[srcIdx];
    var cloned = JSON.parse(JSON.stringify(src));
    var refDate = now instanceof Date ? now : new Date();
    cloned.id = generateProfileId();
    cloned.name = ((src.name || "캐릭터") + " (복사)").slice(0, 24);
    cloned.role = src.role === "main" ? "sub" : src.role;
    cloned.pinned = false;
    delete cloned.itemPlan;
    var normalized = normalizeProfile(cloned, refDate);
    st.profiles.splice(srcIdx + 1, 0, normalized);
    st.activeProfileId = normalized.id;
    save();
    return normalized;
  }

  function moveProfile(id, delta) {
    var st = getState();
    var idx = -1;
    for (var i = 0; i < st.profiles.length; i++) {
      if (st.profiles[i].id === id) { idx = i; break; }
    }
    if (idx < 0) return false;
    var step = Number(delta) < 0 ? -1 : 1;
    var targetIdx = idx + step;
    if (targetIdx < 0 || targetIdx >= st.profiles.length) return false;
    var tmp = st.profiles[idx];
    st.profiles[idx] = st.profiles[targetIdx];
    st.profiles[targetIdx] = tmp;
    save();
    return true;
  }

  function togglePinProfile(id) {
    var st = getState();
    var found = null;
    for (var i = 0; i < st.profiles.length; i++) {
      if (st.profiles[i].id === id) {
        st.profiles[i].pinned = !st.profiles[i].pinned;
        found = st.profiles[i];
        break;
      }
    }
    if (!found) return null;
    var pinned = [];
    var unpinned = [];
    for (var j = 0; j < st.profiles.length; j++) {
      if (st.profiles[j].pinned) pinned.push(st.profiles[j]);
      else unpinned.push(st.profiles[j]);
    }
    st.profiles = pinned.concat(unpinned);
    save();
    return found;
  }

  function exportSingleProfile(id) {
    var st = getState();
    var target = null;
    for (var i = 0; i < st.profiles.length; i++) {
      if (st.profiles[i].id === id) { target = st.profiles[i]; break; }
    }
    if (!target) return null;
    return {
      app: "tw-db",
      kind: "single-profile",
      exportedAt: new Date().toISOString(),
      schemaVersion: SCHEMA_VERSION,
      profile: JSON.parse(JSON.stringify(target))
    };
  }

  function importSingleProfile(jsonObj, now) {
    var raw = null;
    if (jsonObj && typeof jsonObj === "object") {
      if (jsonObj.kind === "single-profile" && jsonObj.profile && typeof jsonObj.profile === "object") {
        raw = jsonObj.profile;
      } else if (Array.isArray(jsonObj.profiles) && jsonObj.profiles.length === 1 && jsonObj.profiles[0] && typeof jsonObj.profiles[0] === "object") {
        raw = jsonObj.profiles[0];
      }
    }
    if (!raw) {
      throw new Error("유효한 개별 캐릭터 JSON 파일이 아닙니다.");
    }
    var refDate = now instanceof Date ? now : new Date();
    var prof = normalizeProfile(raw, refDate);
    prof.id = generateProfileId();
    var st = getState();
    st.profiles.push(prof);
    st.activeProfileId = prof.id;
    save();
    return prof;
  }

  function deleteProfile(id) {
    var st = getState();
    if (st.profiles.length <= 1) return false;
    var next = st.profiles.filter(function (p) {
      return p.id !== id;
    });
    if (next.length === st.profiles.length) return false;
    st.profiles = next;
    if (st.activeProfileId === id) {
      st.activeProfileId = st.profiles[0].id;
    }
    save();
    return true;
  }

  function setActiveProfile(id) {
    var st = getState();
    var exists = st.profiles.some(function (p) {
      return p.id === id;
    });
    if (!exists) return false;
    st.activeProfileId = id;
    save();
    return true;
  }

  function getTheme() {
    return getState().theme === "dark" ? "dark" : "light";
  }

  function getCalcState(profile) {
    var p = profile || getActiveProfile();
    if (!p.calc || typeof p.calc !== "object") {
      p.calc = createDefaultCalcState();
    } else {
      p.calc = normalizeCalcState(p.calc);
    }
    return p.calc;
  }

  function saveCalcState(nextCalc) {
    var p = getActiveProfile();
    p.calc = normalizeCalcState(nextCalc);
    save();
    return p.calc;
  }

  function resetCalcState() {
    var p = getActiveProfile();
    p.calc = createDefaultCalcState();
    save();
    return p.calc;
  }

  function getBuildState(profile) {
    var p = profile || getActiveProfile();
    if (!p.build || typeof p.build !== "object") {
      p.build = createDefaultBuildState(p.job);
    } else {
      p.build = normalizeBuildState(p.build, p.job);
    }
    return p.build;
  }

  function saveBuildState(nextBuild) {
    var p = getActiveProfile();
    p.build = normalizeBuildState(nextBuild, p.job);
    save();
    return p.build;
  }

  function resetBuildState() {
    var p = getActiveProfile();
    p.build = createDefaultBuildState(p.job);
    save();
    return p.build;
  }

  function getPlanState(profile) {
    var p = profile || getActiveProfile();
    p.plan = normalizePlanState(p.plan);
    return p.plan;
  }

  function savePlanState(nextPlan) {
    var p = getActiveProfile();
    p.plan = normalizePlanState(nextPlan);
    save();
    return p.plan;
  }

  function resetPlanState() {
    var p = getActiveProfile();
    p.plan = createDefaultPlanState();
    save();
    return p.plan;
  }

  function setTheme(theme) {
    var st = getState();
    st.theme = theme === "dark" ? "dark" : "light";
    save();
    return st.theme;
  }

  var tooltipFields = ["playerTrade", "market", "accountStorage", "dismantle", "discard"];

  function normalizeItemTooltips(raw) {
    var records = Object.create(null);
    Object.keys(raw || {}).forEach(function (id) {
      if (!/^(?:item|gear|ability|option):.{1,295}$/.test(id)) return;
      var source = raw[id] || {};
      var record = {};
      tooltipFields.forEach(function (field) {
        if (typeof source[field] === "boolean") record[field] = source[field];
      });
      if (Object.keys(record).length) records[id] = record;
    });
    return records;
  }

  function getItemTooltip(id) {
    return Object.assign({}, (getState().itemTooltips || {})[id]);
  }

  function setItemTooltip(id, field, value) {
    if (!/^(?:item|gear|ability|option):.{1,295}$/.test(id) ||
        tooltipFields.indexOf(field) < 0 || (value !== null && typeof value !== "boolean")) return false;
    var st = getState();
    if (!st.itemTooltips) st.itemTooltips = Object.create(null);
    var record = getItemTooltip(id);
    if (value === null) delete record[field];
    else record[field] = value;
    if (Object.keys(record).length) st.itemTooltips[id] = record;
    else delete st.itemTooltips[id];
    save();
    return true;
  }

  function exportBackup() {
    checkAutoReset(null);
    var st = getState();
    return {
      app: "tw-db",
      exportedAt: new Date().toISOString(),
      schemaVersion: SCHEMA_VERSION,
      activeProfileId: st.activeProfileId,
      theme: st.theme,
      itemShared: st.itemShared,
      itemTooltips: normalizeItemTooltips(st.itemTooltips),
      market: global.TWMarket && global.TWMarket.exportBackup ? global.TWMarket.exportBackup() : undefined,
      profiles: JSON.parse(JSON.stringify(st.profiles))
    };
  }

  function importBackup(jsonObj, now) {
    if (!jsonObj || typeof jsonObj !== "object" || !Array.isArray(jsonObj.profiles) || jsonObj.profiles.length === 0) {
      throw new Error("유효한 진행도 백업 파일이 아닙니다. (profiles 배열 필요)");
    }
    var refDate = now instanceof Date ? now : new Date();
    var profiles = jsonObj.profiles.map(function (p) {
      return normalizeProfile(p, refDate, jsonObj.schemaVersion);
    });
    var activeExists = profiles.some(function (p) {
      return p.id === jsonObj.activeProfileId;
    });
    _wasFreshLoad = false;
    _state = {
      schemaVersion: SCHEMA_VERSION,
      updatedAt: typeof jsonObj.exportedAt === "string" && jsonObj.exportedAt ? jsonObj.exportedAt : new Date().toISOString(),
      itemShared: global.TWItemPlanner ? global.TWItemPlanner.normalizeGroups(jsonObj.itemShared) : jsonObj.itemShared,
      itemTooltips: normalizeItemTooltips(jsonObj.itemTooltips),
      activeProfileId: activeExists ? jsonObj.activeProfileId : profiles[0].id,
      theme: jsonObj.theme === "dark" ? "dark" : "light",
      profiles: profiles
    };
    if (jsonObj.market && global.TWMarket && global.TWMarket.importBackup) global.TWMarket.importBackup(jsonObj.market);
    save({ preserveTimestamp: true });
    return _state;
  }


  function openBackupIdb() {
    return new Promise(function (resolve, reject) {
      if (!global.indexedDB) return reject(new Error("indexedDB unavailable"));
      try {
        var req = global.indexedDB.open(IDB_NAME, 1);
        req.onupgradeneeded = function () {
          var db = req.result;
          if (!db.objectStoreNames.contains(IDB_STORE)) {
            db.createObjectStore(IDB_STORE);
          }
        };
        req.onsuccess = function () { resolve(req.result); };
        req.onerror = function () { reject(req.error || new Error("idb open failed")); };
      } catch (err) {
        reject(err);
      }
    });
  }

  function idbWriteSnapshot(payload) {
    return openBackupIdb().then(function (db) {
      return new Promise(function (resolve, reject) {
        try {
          var tx = db.transaction(IDB_STORE, "readwrite");
          tx.objectStore(IDB_STORE).put(payload, IDB_KEY);
          tx.oncomplete = function () { db.close(); resolve(true); };
          tx.onerror = function () { db.close(); reject(tx.error || new Error("idb write failed")); };
        } catch (err) {
          db.close();
          reject(err);
        }
      });
    }).catch(function () { return false; });
  }

  function idbReadSnapshot() {
    return openBackupIdb().then(function (db) {
      return new Promise(function (resolve) {
        try {
          var tx = db.transaction(IDB_STORE, "readonly");
          var req = tx.objectStore(IDB_STORE).get(IDB_KEY);
          req.onsuccess = function () { db.close(); resolve(req.result || null); };
          req.onerror = function () { db.close(); resolve(null); };
        } catch (_) {
          db.close();
          resolve(null);
        }
      });
    }).catch(function () { return null; });
  }

  function canUseLocalBackupApi() {
    try {
      if (!global.fetch || !global.location) return false;
      if (!/^https?:$/i.test(global.location.protocol)) return false;
      var host = String(global.location.hostname || "").toLowerCase();
      return host === "localhost" || host === "127.0.0.1" || host === "::1" || host === "[::1]";
    } catch (_) {
      return false;
    }
  }

  function fetchWithTimeout(url, options, ms) {
    return new Promise(function (resolve, reject) {
      var done = false;
      var timer = global.setTimeout ? global.setTimeout(function () {
        if (!done) { done = true; reject(new Error("timeout")); }
      }, ms || 1500) : null;
      global.fetch(url, options).then(function (res) {
        if (timer && global.clearTimeout) global.clearTimeout(timer);
        if (!done) { done = true; resolve(res); }
      }).catch(function (err) {
        if (timer && global.clearTimeout) global.clearTimeout(timer);
        if (!done) { done = true; reject(err); }
      });
    });
  }

  function parseIsoMs(str) {
    if (!str || typeof str !== "string") return 0;
    var t = Date.parse(str);
    return Number.isFinite(t) ? t : 0;
  }

  async function saveLocalBackup() {
    var payload = exportBackup();
    if (_state) {
      _state.updatedAt = payload.exportedAt;
      save({ preserveTimestamp: true });
    }
    var idbOk = await idbWriteSnapshot(payload);
    var fileOk = false;
    var savedPath = "";
    if (canUseLocalBackupApi()) {
      try {
        var res = await fetchWithTimeout(LOCAL_BACKUP_API, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload)
        }, 2000);
        if (res && res.ok) {
          var j = await res.json();
          if (j && j.ok) {
            fileOk = true;
            savedPath = j.path || "saves/tw_backup.json";
          }
        }
      } catch (_) {
        // Static host or no local server -> IndexedDB snapshot still saved
      }
    }
    return {
      ok: fileOk || idbOk,
      fileSaved: fileOk,
      idbSaved: idbOk,
      path: savedPath,
      exportedAt: payload.exportedAt
    };
  }

  async function readBestLocalBackup() {
    if (canUseLocalBackupApi()) {
      try {
        var res = await fetchWithTimeout(LOCAL_BACKUP_API, { cache: "no-store" }, 1500);
        if (res && res.ok) {
          var j = await res.json();
          if (j && j.exists && j.data && Array.isArray(j.data.profiles) && j.data.profiles.length > 0) {
            return { data: j.data, source: j.path || "saves/tw_backup.json", isFile: true };
          }
        }
      } catch (_) {}
    }
    var snap = await idbReadSnapshot();
    if (snap && Array.isArray(snap.profiles) && snap.profiles.length > 0) {
      return { data: snap, source: "브라우저 로컬 스냅샷", isFile: false };
    }
    return null;
  }

  async function tryAutoRestoreBackup() {
    var best = await readBestLocalBackup();
    if (!best || !best.data) return { restored: false };
    var curMs = parseIsoMs(_state && _state.updatedAt);
    var bkMs = parseIsoMs(best.data.exportedAt);
    // Restore automatically if localStorage was empty/fresh OR local file backup is strictly newer (> 2s)
    var shouldRestore = _wasFreshLoad || (best.isFile && bkMs > curMs + 2000);
    if (!shouldRestore) return { restored: false, availableSource: best.source, exportedAt: best.data.exportedAt || "" };
    importBackup(best.data);
    return { restored: true, source: best.source, exportedAt: best.data.exportedAt || "" };
  }

  async function restoreLastBackup() {
    var best = await readBestLocalBackup();
    if (!best || !best.data) {
      throw new Error("저장된 로컬 백업이 없습니다. 먼저 [로컬 백업 저장]을 눌러 백업을 만들어 주세요.");
    }
    importBackup(best.data);
    return { restored: true, source: best.source, exportedAt: best.data.exportedAt || "" };
  }

  function getBuildViewMode() {
    return getActiveProfile().buildViewMode === "simple" ? "simple" : "expert";
  }

  function setBuildViewMode(mode) {
    if (mode !== "simple" && mode !== "expert") return false;
    getActiveProfile().buildViewMode = mode;
    save();
    return true;
  }

  global.TWState = {
    getCombatBosses: getCombatBosses,
    isCombatBossId: isCombatBossId,
    getBossCombatLogs: getBossCombatLogs,
    saveBossCombatLog: saveBossCombatLog,
    deleteBossCombatLog: deleteBossCombatLog,
    saveReferencePreset: saveReferencePreset,
    getBuildViewMode: getBuildViewMode,
    setBuildViewMode: setBuildViewMode,
    STORAGE_KEY: STORAGE_KEY,
    TW_CHARACTERS: TW_CHARACTERS,
    TW_PROFILE_ROLES: TW_PROFILE_ROLES,
    TW_PROFILE_ELEMENTS: TW_PROFILE_ELEMENTS,
    TW_GEAR_TIERS: TW_GEAR_TIERS,
    CHAR_DEFAULT_CALC_TYPE: CHAR_DEFAULT_CALC_TYPE,
    getDefaultCalcTypeForJob: getDefaultCalcTypeForJob,
    TW_BUILD_STATS: TW_BUILD_STATS,
    TW_ENCHANT_MODES: TW_ENCHANT_MODES,
    CALC_SLOTS: CALC_SLOTS,
    createDefaultCalcState: createDefaultCalcState,
    createDefaultInnerCalcState: createDefaultInnerCalcState,
    createDefaultDamagePreset: createDefaultDamagePreset,
    normalizeDamagePreset: normalizeDamagePreset,
    createDefaultBuildPreset: createDefaultBuildPreset,
    setBuildCharacter: setBuildCharacter,
    setBuildCalcType: setBuildCalcType,
    normalizeBuildPreset: normalizeBuildPreset,
    createDefaultBuildState: createDefaultBuildState,
    getCalcState: getCalcState,
    saveCalcState: saveCalcState,
    resetCalcState: resetCalcState,
    getBuildState: getBuildState,
    saveBuildState: saveBuildState,
    resetBuildState: resetBuildState,
    getPlanState: getPlanState,
    saveBurningExpiry: saveBurningExpiry,
    getHomeHistory: getHomeHistory,
    recordHomeHistory: recordHomeHistory,
    savePlanState: savePlanState,
    resetPlanState: resetPlanState,
    getKstDateParts: getKstDateParts,
    getKstWeekdayIndex: getKstWeekdayIndex,
    getKstDailyKey: getKstDailyKey,
    getKstWeeklyKey: getKstWeeklyKey,
    getNextResetSummary: getNextResetSummary,
    getRoutineState: getRoutineState,
    adjustRoutineWeeklyCount: adjustRoutineWeeklyCount,
    getHomeRoutine: getHomeRoutine,
    saveHomeRoutine: saveHomeRoutine,
    saveRoutineOptions: saveRoutineOptions,
    toggleRoutineDailyDay: toggleRoutineDailyDay,
    setRoutineWeeklyCount: setRoutineWeeklyCount,
    load: load,
    save: save,
    getState: getState,
    getProfiles: getProfiles,
    getActiveProfile: getActiveProfile,
    checkAutoReset: checkAutoReset,
    getStepKey: getStepKey,
    getStepProgress: getStepProgress,
    isStepDone: isStepDone,
    isAchieved: isAchieved,
    isDoneNow: isDoneNow,
    isPrereqSatisfied: isPrereqSatisfied,
    getMissingPrereqs: getMissingPrereqs,
    getNodeState: getNodeState,
    toggleComplete: toggleComplete,
    toggleAchieved: toggleAchieved,
    toggleStep: toggleStep,
    toggleAllSteps: toggleAllSteps,
    completeWithAncestors: completeWithAncestors,
    manualReset: manualReset,
    addProfile: addProfile,
    updateProfile: updateProfile,
    syncProfileStyle: syncProfileStyle,
    duplicateProfile: duplicateProfile,
    moveProfile: moveProfile,
    togglePinProfile: togglePinProfile,
    exportSingleProfile: exportSingleProfile,
    importSingleProfile: importSingleProfile,
    deleteProfile: deleteProfile,
    setActiveProfile: setActiveProfile,
    getTheme: getTheme,
    setTheme: setTheme,
    getItemTooltip: getItemTooltip,
    setItemTooltip: setItemTooltip,
    exportBackup: exportBackup,
    importBackup: importBackup,
    saveLocalBackup: saveLocalBackup,
    restoreLastBackup: restoreLastBackup,
    tryAutoRestoreBackup: tryAutoRestoreBackup
  };
})(window);
