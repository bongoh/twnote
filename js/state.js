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
  var CALC_SUB_TABS = ["hit", "inherit", "eta", "exp", "rare", "weapon", "onekill", "equipment", "encrypt", "damage", "inner"];
  var CALC_TYPES = ["찌르기", "베기", "물리 복합", "마법 공격", "마법 방어"];

  var TW_BUILD_STATS = ["STAB", "HACK", "INT", "DEF", "MR", "DEX", "AGI"];
  var TW_PET_SKILL_KEYS = ["focus", "smash", "swift", "harden", "life", "treasure", "sharp", "agile"];
  var TW_ENCHANT_MODES = ["none", "primary_max", "hybrid_max", "acc_crit_max", "full_max", "custom"];

  var _state = null;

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

  function createDefaultBuildPreset(label, job) {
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
        optionId: "",
        optionVal: 0
      };
    }
    var charName = job && job !== "미지정" && TW_CHARACTERS.indexOf(job) >= 0 ? job : "나야트레이";
    return {
      name: label || "기본 세팅",
      character: charName,
      level: 310,
      etaLevel: 10,
      runeLevel: 40,
      calcType: "STAB",
      skillIdx: 0,
      skillPct: 560,
      critPct: 250,
      hits: 10,
      weaponAdd: 0,
      element: 210,
      combo: false,
      bossId: "apeteria_normal",
      stats: {
        STAB: 310,
        HACK: 200,
        INT: 1,
        DEF: 200,
        MR: 100,
        DEX: 310,
        AGI: 310
      },
      statBuffs: {
        dexPct: 0,
        dexFlat: 200,
        agiPct: 0,
        agiFlat: 200,
        primaryFlat: 0,
        secondaryFlat: 0,
        accFlat: 0,
        critFlat: 0
      },
      inner: {
        relicAcc: 17,
        relicAbilAcc: 0,
        relicStat: 0,
        titleId: "none",
        avatarAcc: 15,
        avatarCrit: 0,
        excavation: true,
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
      slots: slots
    };
  }

  function normalizeBuildPreset(raw, fallbackLabel, job) {
    var def = createDefaultBuildPreset(fallbackLabel, job);
    var p = raw && typeof raw === "object" ? raw : {};
    var allowedTypes = ["STAB", "HACK", "PHYSICAL_HYBRID", "MATK", "MR"];
    var stRaw = p.stats && typeof p.stats === "object" ? p.stats : {};
    var sbRaw = p.statBuffs && typeof p.statBuffs === "object" ? p.statBuffs : {};
    var inRaw = p.inner && typeof p.inner === "object" ? p.inner : {};
    var petRaw = p.pet && typeof p.pet === "object" ? p.pet : {};
    var petSkRaw = petRaw.skills && typeof petRaw.skills === "object" ? petRaw.skills : {};
    var psRaw = p.passives && typeof p.passives === "object" ? p.passives : {};
    var exRaw = p.extra && typeof p.extra === "object" ? p.extra : {};
    var slRaw = p.slots && typeof p.slots === "object" ? p.slots : {};

    var stats = {};
    for (var sIdx = 0; sIdx < TW_BUILD_STATS.length; sIdx++) {
      var statKey = TW_BUILD_STATS[sIdx];
      stats[statKey] = Math.max(0, toFiniteNumber(stRaw[statKey], def.stats[statKey]));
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
      slots[sk] = {
        enabled: typeof s.enabled === "boolean" ? s.enabled : true,
        itemId: typeof s.itemId === "string" ? s.itemId.trim() : "",
        enchantMode: TW_ENCHANT_MODES.indexOf(s.enchantMode) >= 0 ? s.enchantMode : "primary_max",
        polished: Boolean(s.polished),
        baseP: Math.max(0, toFiniteNumber(s.baseP, 0)),
        enchP: Math.max(0, toFiniteNumber(s.enchP, 0)),
        baseS: Math.max(0, toFiniteNumber(s.baseS, 0)),
        enchS: Math.max(0, toFiniteNumber(s.enchS, 0)),
        baseAcc: Math.max(0, toFiniteNumber(s.baseAcc, 0)),
        baseCrit: Math.max(0, toFiniteNumber(s.baseCrit, 0)),
        baseDef: Math.max(0, toFiniteNumber(s.baseDef, 0)),
        baseMr: Math.max(0, toFiniteNumber(s.baseMr, 0)),
        baseEva: Math.max(0, toFiniteNumber(s.baseEva, 0)),
        sienaPct: Math.max(0, toFiniteDec(s.sienaPct, 0, 2)),
        abilities: abilities,
        optionId: typeof s.optionId === "string" ? s.optionId.trim() : "",
        optionVal: Math.max(0, toFiniteDec(s.optionVal, 0, 2))
      };
    }

    return {
      name: typeof p.name === "string" && p.name.trim() ? p.name.trim().slice(0, 24) : def.name,
      character: typeof p.character === "string" && p.character.trim() ? p.character.trim() : def.character,
      level: Math.min(310, Math.max(1, toFiniteNumber(p.level, def.level))),
      etaLevel: Math.min(100, Math.max(1, toFiniteNumber(p.etaLevel, def.etaLevel))),
      runeLevel: Math.min(100, Math.max(1, toFiniteNumber(p.runeLevel, def.runeLevel))),
      calcType: allowedTypes.indexOf(p.calcType) >= 0 ? p.calcType : def.calcType,
      skillIdx: Math.max(0, toFiniteNumber(p.skillIdx, def.skillIdx)),
      skillPct: Math.max(0, toFiniteDec(p.skillPct !== undefined ? p.skillPct : def.skillPct, def.skillPct, 2)),
      critPct: Math.max(0, toFiniteDec(p.critPct !== undefined ? p.critPct : def.critPct, def.critPct, 2)),
      hits: Math.min(50, Math.max(1, toFiniteNumber(p.hits, def.hits))),
      weaponAdd: Math.max(0, toFiniteNumber(p.weaponAdd, def.weaponAdd)),
      element: Math.max(0, toFiniteNumber(p.element, def.element)),
      combo: Boolean(p.combo),
      bossId: typeof p.bossId === "string" && p.bossId.trim() ? p.bossId.trim() : def.bossId,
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
        titleId: typeof inRaw.titleId === "string" && inRaw.titleId.trim() ? inRaw.titleId.trim() : def.inner.titleId,
        avatarAcc: Math.max(0, toFiniteNumber(inRaw.avatarAcc, def.inner.avatarAcc)),
        avatarCrit: Math.max(0, toFiniteNumber(inRaw.avatarCrit, def.inner.avatarCrit)),
        excavation: typeof inRaw.excavation === "boolean" ? inRaw.excavation : def.inner.excavation,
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

  function normalizeBuildState(raw, job) {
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
      rankAddMode: allowedAddMode.indexOf(b.rankAddMode) >= 0 ? b.rankAddMode : "bestDmg",
      rankSort: allowedSort.indexOf(b.rankSort) >= 0 ? b.rankSort : "dmgPct",
      rankGroupFilter: typeof b.rankGroupFilter === "string" && b.rankGroupFilter.trim() ? b.rankGroupFilter.trim() : "전체",
      presets: {
        "1": normalizeBuildPreset(prRaw["1"], "보스 세팅", job),
        "2": normalizeBuildPreset(prRaw["2"], "사냥 세팅", job),
        "3": normalizeBuildPreset(prRaw["3"], "비교용 세팅", job)
      }
    };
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
      etaLevel: 1,
      element: 210,
      combo: false,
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
    var allowedTypes = ["STAB", "HACK", "PHYSICAL_HYBRID", "MATK", "MR"];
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
      etaLevel: Math.min(100, Math.max(1, toFiniteNumber(p.etaLevel, def.etaLevel))),
      element: Math.max(0, toFiniteNumber(p.element, def.element)),
      combo: Boolean(p.combo),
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
      useMaxStats: true,
      includeFullSet: false,
      dexMode: "direct",
      dopedDex: 650,
      dopedAgi: 550,
      baseDex: 310,
      hitBuffs: {},
      bonusAcc: 0,
      bonusCrit: 0,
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
          questTp: false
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
        etaLevel: 1,
        manualDamage: 3160000,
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
        fromLv: Math.min(100, Math.max(1, toFiniteNumber(etaRaw.fromLv, def.eta.fromLv))),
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
      if (hb[k]) hitBuffs[k] = true;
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

    var allowedBosses = ["eclipse_6", "apeteria_normal", "apeteria_hard"];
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
      useMaxStats: typeof c.useMaxStats === "boolean" ? c.useMaxStats : def.useMaxStats,
      includeFullSet: Boolean(c.includeFullSet),
      dexMode: c.dexMode === "buff" ? "buff" : "direct",
      dopedDex: Math.max(0, toFiniteNumber(c.dopedDex, def.dopedDex)),
      dopedAgi: Math.max(0, toFiniteNumber(c.dopedAgi, def.dopedAgi)),
      baseDex: Math.max(0, toFiniteNumber(c.baseDex, def.baseDex)),
      hitBuffs: hitBuffs,
      bonusAcc: toFiniteNumber(c.bonusAcc, def.bonusAcc),
      bonusCrit: toFiniteNumber(c.bonusCrit, def.bonusCrit),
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
      selectedBossId: allowedBosses.indexOf(c.selectedBossId) >= 0 ? c.selectedBossId : def.selectedBossId,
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
        fromLv: Math.min(100, Math.max(1, toFiniteNumber(etaRaw.fromLv, def.eta.fromLv))),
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
        etaLevel: Math.min(100, Math.max(1, toFiniteNumber(okRaw.etaLevel, def.onekill.etaLevel))),
        manualDamage: Math.max(0, toFiniteNumber(okRaw.manualDamage, def.onekill.manualDamage)),
        hits: Math.min(20, Math.max(1, toFiniteNumber(okRaw.hits, def.onekill.hits))),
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

  function createDefaultRoutineState() {
    return {
      dailyDays: {},
      weeklyCounts: {},
      allowCarry: true,
      onlyPlayable: false,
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

  function createProfile(id, name, job, now) {
    var safeJob = TW_CHARACTERS.indexOf(job) >= 0 ? job : "미지정";
    return {
      id: id,
      name: (name || "본캐").trim() || "본캐",
      job: safeJob,
      completedIds: [],
      achievedIds: [],
      dailyDoneIds: [],
      weeklyDoneIds: [],
      completedSteps: [],
      lastDailyKey: getKstDailyKey(now),
      lastWeeklyKey: getKstWeeklyKey(now),
      calc: createDefaultCalcState(),
      build: createDefaultBuildState(safeJob),
      routine: createDefaultRoutineState()
    };
  }

  function normalizeProfile(raw, now) {
    var p = raw && typeof raw === "object" ? raw : {};
    var safeJob = TW_CHARACTERS.indexOf(p.job) >= 0 ? p.job : "미지정";
    return {
      id: typeof p.id === "string" && p.id.trim() ? p.id.trim() : "profile_" + Date.now(),
      name: typeof p.name === "string" && p.name.trim() ? p.name.trim() : "캐릭터",
      job: safeJob,
      completedIds: uniqueArray(p.completedIds),
      achievedIds: uniqueArray(p.achievedIds),
      dailyDoneIds: uniqueArray(p.dailyDoneIds),
      weeklyDoneIds: uniqueArray(p.weeklyDoneIds),
      completedSteps: uniqueArray(p.completedSteps),
      lastDailyKey: typeof p.lastDailyKey === "string" && p.lastDailyKey ? p.lastDailyKey : getKstDailyKey(now),
      lastWeeklyKey: typeof p.lastWeeklyKey === "string" && p.lastWeeklyKey ? p.lastWeeklyKey : getKstWeeklyKey(now),
      calc: normalizeCalcState(p.calc),
      build: normalizeBuildState(p.build, safeJob),
      routine: normalizeRoutineState(p.routine)
    };
  }

  function safeParseJson(str) {
    if (!str) return null;
    try {
      return JSON.parse(str);
    } catch (_) {
      return null;
    }
  }

  function save() {
    if (!_state) return;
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

      profile.completedIds = completedIds;
      profile.achievedIds = achievedIds;
      profile.dailyDoneIds = dailyDoneIds;
      profile.weeklyDoneIds = weeklyDoneIds;
    }

    if (Array.isArray(legacySteps)) {
      profile.completedSteps = uniqueArray(legacySteps);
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

    if (raw && raw.schemaVersion === SCHEMA_VERSION && Array.isArray(raw.profiles) && raw.profiles.length > 0) {
      var profiles = raw.profiles.map(function (p) {
        return normalizeProfile(p, refDate);
      });
      var activeExists = profiles.some(function (p) {
        return p.id === raw.activeProfileId;
      });
      _state = {
        schemaVersion: SCHEMA_VERSION,
        activeProfileId: activeExists ? raw.activeProfileId : profiles[0].id,
        theme: raw.theme === "dark" ? "dark" : "light",
        profiles: profiles
      };
    } else {
      _state = migrateFromV3(questsDb, refDate);
      save();
    }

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
        clearStepsForCycle(p, questsDb, "daily");
        p.lastDailyKey = currentDailyKey;
        changed = true;
      }
      if (p.lastWeeklyKey !== currentWeeklyKey) {
        if (p.weeklyDoneIds.length > 0 && p.id === activeId) activeWeeklyReset = true;
        p.weeklyDoneIds = [];
        p.routine = normalizeRoutineState(p.routine);
        p.routine.dailyDays = {};
        p.routine.weeklyCounts = {};
        clearStepsForCycle(p, questsDb, "weekly");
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
    if (quest.cycleType === "daily") return p.dailyDoneIds.indexOf(quest.id) >= 0;
    if (quest.cycleType === "weekly") return p.weeklyDoneIds.indexOf(quest.id) >= 0;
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
      addUnique(profile.weeklyDoneIds, quest.id);
      addUnique(profile.achievedIds, quest.id);
    } else {
      addUnique(profile.completedIds, quest.id);
    }
    markAllStepsDone(profile, quest);
  }

  function toggleComplete(quest) {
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
        removeValue(p.weeklyDoneIds, quest.id);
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
      clearStepsForCycle(p, questsDb, "daily");
      p.lastDailyKey = getKstDailyKey(refDate);
    } else if (type === "weekly") {
      p.weeklyDoneIds = [];
      p.routine.dailyDays = {};
      p.routine.weeklyCounts = {};
      clearStepsForCycle(p, questsDb, "weekly");
      p.lastWeeklyKey = getKstWeeklyKey(refDate);
    } else if (type === "all") {
      p.completedIds = [];
      p.achievedIds = [];
      p.dailyDoneIds = [];
      p.weeklyDoneIds = [];
      p.completedSteps = [];
      p.routine = createDefaultRoutineState();
      p.lastDailyKey = getKstDailyKey(refDate);
      p.lastWeeklyKey = getKstWeeklyKey(refDate);
    }
    save();
  }

  function getRoutineState(profile) {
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
      if (["all", "daily", "weekly"].indexOf(patch.cycleFilter) >= 0) p.routine.cycleFilter = patch.cycleFilter;
    }
    save();
    return p.routine;
  }

  function toggleRoutineDailyDay(quest, dayIdx, now) {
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
    if (!quest) return 0;
    var p = getActiveProfile();
    p.routine = normalizeRoutineState(p.routine);
    var maxC = Math.max(1, Math.round(Number(maxCount) || 1));
    var nextC = Math.max(0, Math.min(maxC, Math.round(Number(count) || 0)));
    if (nextC > 0) p.routine.weeklyCounts[quest.id] = nextC;
    else delete p.routine.weeklyCounts[quest.id];

    if (nextC >= maxC) {
      addUnique(p.weeklyDoneIds, quest.id);
      addUnique(p.achievedIds, quest.id);
    } else {
      removeValue(p.weeklyDoneIds, quest.id);
      if (nextC > 0) addUnique(p.achievedIds, quest.id);
    }
    save();
    return nextC;
  }

  function addProfile(name, job, now) {
    var st = getState();
    var id = "char_" + Date.now() + "_" + Math.floor(Math.random() * 1000);
    var profile = createProfile(id, name, job, now);
    st.profiles.push(profile);
    st.activeProfileId = profile.id;
    save();
    return profile;
  }

  function updateProfile(id, patch) {
    var st = getState();
    for (var i = 0; i < st.profiles.length; i++) {
      if (st.profiles[i].id === id) {
        if (patch && typeof patch.name === "string" && patch.name.trim()) {
          st.profiles[i].name = patch.name.trim();
        }
        if (patch && TW_CHARACTERS.indexOf(patch.job) >= 0) {
          st.profiles[i].job = patch.job;
        }
        save();
        return st.profiles[i];
      }
    }
    return null;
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

  function setTheme(theme) {
    var st = getState();
    st.theme = theme === "dark" ? "dark" : "light";
    save();
    return st.theme;
  }

  function exportBackup() {
    var st = getState();
    return {
      app: "tw-db",
      exportedAt: new Date().toISOString(),
      schemaVersion: SCHEMA_VERSION,
      activeProfileId: st.activeProfileId,
      theme: st.theme,
      profiles: JSON.parse(JSON.stringify(st.profiles))
    };
  }

  function importBackup(jsonObj, now) {
    if (!jsonObj || typeof jsonObj !== "object" || !Array.isArray(jsonObj.profiles) || jsonObj.profiles.length === 0) {
      throw new Error("유효한 진행도 백업 파일이 아닙니다. (profiles 배열 필요)");
    }
    var refDate = now instanceof Date ? now : new Date();
    var profiles = jsonObj.profiles.map(function (p) {
      return normalizeProfile(p, refDate);
    });
    var activeExists = profiles.some(function (p) {
      return p.id === jsonObj.activeProfileId;
    });
    _state = {
      schemaVersion: SCHEMA_VERSION,
      activeProfileId: activeExists ? jsonObj.activeProfileId : profiles[0].id,
      theme: jsonObj.theme === "dark" ? "dark" : "light",
      profiles: profiles
    };
    save();
    return _state;
  }

  global.TWState = {
    STORAGE_KEY: STORAGE_KEY,
    TW_CHARACTERS: TW_CHARACTERS,
    TW_BUILD_STATS: TW_BUILD_STATS,
    TW_ENCHANT_MODES: TW_ENCHANT_MODES,
    CALC_SLOTS: CALC_SLOTS,
    createDefaultCalcState: createDefaultCalcState,
    createDefaultInnerCalcState: createDefaultInnerCalcState,
    createDefaultDamagePreset: createDefaultDamagePreset,
    normalizeDamagePreset: normalizeDamagePreset,
    createDefaultBuildPreset: createDefaultBuildPreset,
    normalizeBuildPreset: normalizeBuildPreset,
    createDefaultBuildState: createDefaultBuildState,
    getCalcState: getCalcState,
    saveCalcState: saveCalcState,
    resetCalcState: resetCalcState,
    getBuildState: getBuildState,
    saveBuildState: saveBuildState,
    resetBuildState: resetBuildState,
    getKstDateParts: getKstDateParts,
    getKstWeekdayIndex: getKstWeekdayIndex,
    getKstDailyKey: getKstDailyKey,
    getKstWeeklyKey: getKstWeeklyKey,
    getNextResetSummary: getNextResetSummary,
    getRoutineState: getRoutineState,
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
    deleteProfile: deleteProfile,
    setActiveProfile: setActiveProfile,
    getTheme: getTheme,
    setTheme: setTheme,
    exportBackup: exportBackup,
    importBackup: importBackup
  };
})(window);
