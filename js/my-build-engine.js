/* TalesWeaver DB - My Build calculations, data, and calculator synchronization. */
(function (global) {
  "use strict";

  // Shared state and internal interfaces for the classic scripts loaded by index.html.
  // The controller registers ctx.view before the app initializes the build.
  var ctx = global.TWBuildCtx = {};

  ctx.items = [];
  ctx.abilities = [];
  ctx.options = [];
  ctx.dmgData = null;
  ctx.hitData = null;
  ctx.buffData = null;
  ctx.onekillData = null;
  ctx.farmingData = null;
  ctx.monstersData = null;
  ctx.questsData = null;
  ctx.isSyncing = false;
  ctx.callbacks = {
    onSubTabChange: function () {},
    onOpenCalcTab: function () {},
    onBuildChange: function () {},
    onToast: function () {},
    onOpenBossGuide: function () {},
    onJumpToQuest: function () {}
  };

  var SLOTS = ["무기", "갑옷", "손목", "투구", "머리", "몸", "손", "다리", "효과", "아티팩트"];

  var STAT_META = [
    { key: "STAB", label: "STAB", desc: "찌르기 계수" },
    { key: "HACK", label: "HACK", desc: "베기 계수" },
    { key: "INT", label: "INT", desc: "마법 공격 계수" },
    { key: "DEF", label: "DEF", desc: "물리 방어" },
    { key: "MR", label: "MR", desc: "마법 방어/계수" },
    { key: "DEX", label: "DEX", desc: "명중률 1:1" },
    { key: "AGI", label: "AGI", desc: "크리 ×2 · 회피" }
  ];

  // 19캐릭터별 장착 가능 장비 subType 필터 규칙 (data/items.json subType 기준)
  var CHAR_EQUIP_RULES = {
    "루시안": { "무기": ["장검", "세검", "평도", "대검/스태프 계열"], "손목": ["방패", "리스트", "밴드", "암릿"], "갑옷": ["아머", "메일", "슈츠"] },
    "보리스": { "무기": ["대검", "평도", "태도", "대검/스태프 계열"], "손목": ["리스트", "암릿", "밴드"], "갑옷": ["아머", "메일", "마법갑옷"] },
    "막시민": { "무기": ["태도", "대검", "평도", "대검/스태프 계열"], "손목": ["리스트", "암릿", "밴드"], "갑옷": ["아머", "메일", "슈츠", "마법갑옷"] },
    "시벨린": { "무기": ["창", "봉", "대검/스태프 계열"], "손목": ["리스트", "암릿", "밴드"], "갑옷": ["아머", "메일"] },
    "조슈아": { "무기": ["스몰소드", "완드", "대검/스태프 계열"], "손목": ["암릿", "스펠북", "수정구", "밴드"], "갑옷": ["슈츠", "로브", "마법갑옷"] },
    "란지에": { "무기": ["물리총", "마법총", "대검/스태프 계열"], "손목": ["물리탄창", "마법탄창", "밴드", "리스트"], "갑옷": ["슈츠", "로브"] },
    "이자크": { "무기": ["클로", "카라", "대검/스태프 계열"], "손목": ["리스트", "암릿", "밴드"], "갑옷": ["아머", "메일", "슈츠"] },
    "밀라": { "무기": ["채찍", "플레일", "대검/스태프 계열"], "손목": ["리스트", "밴드", "암릿"], "갑옷": ["아머", "메일", "슈츠"] },
    "티치엘": { "무기": ["로드", "스태프", "메이스", "대검/스태프 계열"], "손목": ["수정구", "스펠북", "암릿", "밴드"], "갑옷": ["로브", "슈츠", "마법갑옷"] },
    "이스핀": { "무기": ["세검", "장검", "평도", "대검/스태프 계열"], "손목": ["방패", "리스트", "밴드", "암릿"], "갑옷": ["아머", "메일", "슈츠"] },
    "나야트레이": { "무기": ["단검", "단도", "도끼", "대검/스태프 계열"], "손목": ["리스트", "암릿", "밴드"], "갑옷": ["슈츠", "메일", "아머"] },
    "아나이스": { "무기": ["셉터", "핸드벨", "토템", "대검/스태프 계열"], "손목": ["수정구", "스펠북", "암릿", "밴드"], "갑옷": ["로브", "슈츠", "마법갑옷"] },
    "이솔렛": { "무기": ["물리검", "마법검", "대검/스태프 계열"], "손목": ["물리검(sub)", "마법검(sub)", "리스트", "암릿", "밴드"], "갑옷": ["아머", "메일", "슈츠", "마법갑옷"] },
    "클로에": { "무기": ["스태프", "로드", "대검/스태프 계열"], "손목": ["스펠북", "수정구", "암릿", "밴드"], "갑옷": ["로브", "마법갑옷"] },
    "벤야": { "무기": ["사이드", "해머", "대검/스태프 계열"], "손목": ["수정구", "스펠북", "암릿", "밴드"], "갑옷": ["로브", "아머", "메일", "마법갑옷"] },
    "로아미니": { "무기": ["핸드벨", "셉터", "대검/스태프 계열"], "손목": ["수정구", "스펠북", "암릿", "밴드"], "갑옷": ["로브", "슈츠", "마법갑옷"] },
    "녹턴": { "무기": ["핸드런처", "대검/스태프 계열"], "손목": ["리스트", "암릿", "밴드", "물리탄창", "마법탄창"], "갑옷": ["아머", "메일", "슈츠", "마법갑옷"] },
    "리체": { "무기": ["아밍소드", "대검/스태프 계열"], "손목": ["펜듈럼", "리스트", "암릿", "밴드"], "갑옷": ["슈츠", "로브", "마법갑옷"] },
    "예프넨": { "무기": ["소드셰이프", "대검/스태프 계열"], "손목": ["리스트", "암릿", "밴드", "수정구"], "갑옷": ["아머", "메일", "슈츠", "마법갑옷"] }
  };

  var ARTIFACT_TYPE_RULES = {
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
  };

  // 전투 버프 도핑 목록 (data/info-pages.json battle_buff_limit 기준)
  var BATTLE_BUFF_ITEMS = [
    { id: "bb_snowman", bucket: "isabel", label: "눈사람족 특제 포션", pct: 20, iconPath: "info/battle_buff_limit/눈사람족_특제_포션.png" },
    { id: "bb_isabel_dmg", bucket: "isabel", label: "이자벨의 비법(대미지)", pct: 10, iconPath: "info/battle_buff_limit/이자벨의_비법_(대미지).png" },
    { id: "bb_isabel_elixir", bucket: "isabel", label: "이자벨의 특선 묘약(대미지)", pct: 10, iconPath: "info/battle_buff_limit/이자벨의_특선_묘약_(대미지).png" },
    { id: "bb_illum", bucket: "isabel", label: "일루미네이션 축제 음료", pct: 10, iconPath: "info/battle_buff_limit/일루미네이션_축제_음료.png" },
    { id: "bb_isabel_battle", bucket: "isabel", label: "이자벨의 비법(전투)", pct: 10, iconPath: "info/battle_buff_limit/이자벨의_비법_(전투).png" },
    { id: "bb_attend", bucket: "normal", label: "스페셜 출석 체크 버프", pct: 10, iconPath: "info/battle_buff_limit/스페셜_출석_체크_버프.png" },
    { id: "bb_explore", bucket: "normal", label: "탐험 포인트 버프", pct: 5, iconPath: "info/battle_buff_limit/탐험_포인트_버프.png" },
    { id: "bb_rune_counter", bucket: "normal", label: "룬 스킬 (최후의 반격)", pct: 20, iconPath: "info/battle_buff_limit/룬_스킬_(최후의_반격).png" },
    { id: "bb_tw_aura", bucket: "normal", label: "테일즈위버의 기운", pct: 5, iconPath: "info/battle_buff_limit/테일즈위버의_기운.png", dualHitId: "twAuraMult" },
    { id: "bb_kai_awake", bucket: "normal", label: "改-각성의 비약", pct: 5, iconPath: "info/battle_buff_limit/改-각성의_비약.png" },
    { id: "bb_club_p", bucket: "normal", label: "클럽 Type-P", pct: 5, iconPath: "info/battle_buff_limit/클럽_Type-P.png" },
    { id: "bb_ham", bucket: "normal", label: "괴력의 햄", pct: 10, iconPath: "info/battle_buff_limit/괴력의_햄.png" },
    { id: "bb_title_dmg", bucket: "base", label: "칭호 공격피해", pct: 20, iconPath: "info/battle_buff_limit/칭호.png" },
    { id: "bb_art_power", bucket: "special", label: "아티팩트 (힘)", pct: 30, iconPath: "info/battle_buff_limit/아티팩트(힘).png" },
    { id: "bb_relic_opt", bucket: "special", label: "렐릭 부가옵션", pct: 10, iconPath: "info/battle_buff_limit/렐릭_부가옵션.png" }
  ];

  // 겸용 도핑 양방향 연동 맵 (명중·스탯 ↔ 전투·딜)
  var DUAL_HIT_TO_BB = {
    twAuraMult: "bb_tw_aura"
  };

  var DUAL_BB_TO_HIT = {
    bb_tw_aura: "twAuraMult"
  };

  // 전투 버프 한도 상수 (2026.12 battle_buff_limit 기준)
  var BUFF_CAPS = {
    isabel: 50,
    normal: 30,
    base: 80,
    skill: 65,
    special: 65,
    atkGroup: 290,
    series: 73,
    final: 45,
    dmgRes: 62,
    dmgMitigation: 40,
    statRed: 60
  };

  // 펫 스킬 8종
  var PET_SKILLS = [
    { key: "focus", label: "집중", note: "명중 +15", acc: 15 },
    { key: "smash", label: "강타", note: "공격 피해량 +5%", dmgPct: 5 },
    { key: "sharp", label: "예리함", note: "크리티컬 +10", crit: 10 },
    { key: "agile", label: "기민함", note: "회피 +15", eva: 15 },
    { key: "swift", label: "신속", note: "이동속도 +3", speed: 3 },
    { key: "harden", label: "경화", note: "피해 저항 +5%", dmgResPct: 5 },
    { key: "life", label: "생명", note: "최대 HP +15,000", hp: 15000 },
    { key: "treasure", label: "보물찾기", note: "레어 +50%", rarePct: 50 }
  ];

  // 펫 프리셋 5종
  var PET_PRESETS = [
    { id: "custom", label: "직접 설정", skills: null, stats: null },
    {
      id: "boss_dps", label: "보스 딜링",
      skills: ["focus", "smash", "sharp", "life"],
      stats: { primaryStat: 20, acc: 0, crit: 0, dmgPct: 5, hp: 0 }
    },
    {
      id: "hit_surv", label: "명중 · 생존",
      skills: ["focus", "harden", "life", "swift", "agile"],
      stats: { primaryStat: 0, acc: 20, crit: 0, dmgPct: 0, hp: 10000 }
    },
    {
      id: "farming", label: "사냥 · 파밍",
      skills: ["treasure", "swift", "smash", "focus"],
      stats: { primaryStat: 10, acc: 0, crit: 0, dmgPct: 0, hp: 0 }
    },
    {
      id: "endgame", label: "최상위 엔드",
      skills: ["focus", "smash", "sharp", "harden", "life", "swift"],
      stats: { primaryStat: 35, acc: 20, crit: 15, dmgPct: 8, hp: 20000 }
    }
  ];

  // Extra hit/stat doping entries complementing data/calc-hit.json dexBuffs (deduplicated twSpirit -> twAuraMult)
  var EXTRA_HIT_BUFFS = [
    { id: "twAuraMult", name: "테일즈위버의 기운 (×1.1 절삭)", kind: "mult", mult: 1.1, group: "", category: "permanent", iconPath: "info/battle_buff_limit/테일즈위버의_기운.png", dualBattleId: "bb_tw_aura", badge: "기", note: "DEX/AGI ×1.1 절삭 · 공피 +5% 겸용" },
    { id: "abilityMult", name: "능력강화 (×1.2 절삭)", kind: "mult", mult: 1.2, group: "", category: "permanent", badge: "능", note: "DEX/AGI ×1.2 소수점 절삭" },
    { id: "agility", name: "민첩의 비약 (대)", kind: "agiFlat", value: 100, group: "insight", category: "consumable", badge: "민", note: "AGI +100 (통찰/민첩 비약 택1)" },
    { id: "agilityXL", name: "민첩의 비약 (특대)", kind: "agiFlat", value: 200, group: "insight", category: "consumable", badge: "특", note: "AGI +200 (통찰/민첩 비약 택1)" },
    { id: "isabelStatSpecial", name: "이자벨의 특선 묘약 · 고정 능력치", kind: "allStatFlat", value: 100, group: "", category: "consumable", iconKey: "buffs.이자벨의_묘약_경험", badge: "스", note: "올스탯 +100 (비법과 중복 가능)" },
    { id: "isabelCrit", name: "이자벨의 비법 · 크리티컬", kind: "critFlat", value: 30, group: "isabelCrit", category: "consumable", iconKey: "buff.isabelHit", badge: "크", note: "크리티컬 +30 (특선 묘약과 택1)" },
    { id: "isabelCritSpecial", name: "이자벨의 특선 묘약 · 크리티컬", kind: "critFlat", value: 50, group: "isabelCrit", category: "consumable", iconPath: "info/battle_buff_limit/이자벨의_특선_묘약_(대미지).png", badge: "크", note: "크리티컬 +50 (일반 비법과 택1)" }
  ];

  var HUNT_GROUND_DEF = {
    psyche_illusion: { defCoeff: 1200, pierceCut: 2500, dmgRedPct: 0 },
    siokahn: { defCoeff: 3200, pierceCut: 5500, dmgRedPct: 0 },
    palsaek_dream: { defCoeff: 4500, pierceCut: 7500, dmgRedPct: 0 },
    golgoda: { defCoeff: 6800, pierceCut: 10000, dmgRedPct: 0 },
    void_realm_ok: { defCoeff: 7500, pierceCut: 11000, dmgRedPct: 0 },
    custom: { defCoeff: 3200, pierceCut: 5500, dmgRedPct: 0 }
  };

  function isHuntingMode(p) {
    return Boolean(p && (p.hudMode === "hunting" || p.hudMode === "hunt"));
  }

  function getActiveDamageObj(ev, p) {
    if (!ev) return { totalSkillDmg: 0, rawTotalSkillDmg: 0, cappedHit: 0, rawCritHit: 0, isCapped: false, netCoeff: 1, effDef: 0, effCut: 10000, status: "short", hits: 1 };
    return (isHuntingMode(p) && ev.huntDamage) ? ev.huntDamage : ev.damage;
  }

  var ENCHANT_MODES = [
    { key: "none", label: "노작 (순정)", shortLabel: "노작" },
    { key: "primary_max", label: "주스탯 한계작", shortLabel: "주스탯 한계작" },
    { key: "hybrid_max", label: "복합 한계작", shortLabel: "복합 한계작" },
    { key: "acc_crit_max", label: "명중·크리 한계작", shortLabel: "명중·크리 한계작" },
    { key: "full_max", label: "풀 한계작", shortLabel: "풀 한계작" },
    { key: "custom", label: "직접 입력", shortLabel: "직접 입력" }
  ];

  var ENCHANT_PRESET_KEYS = ["none", "primary_max", "hybrid_max", "acc_crit_max", "full_max"];

  var CALC_TYPE_LABEL_BY_ID = {
    STAB: "찌르기",
    HACK: "베기",
    PHYSICAL_HYBRID: "물리 복합",
    MBLADE: "마법 베기",
    MATK: "마법 공격",
    MR: "마법 방어"
  };

  var HAZARD_TAG_META = {
    reflect: { label: "반사·딜중지", cls: "is-reflect" },
    instakill: { label: "⚠ 즉사 주의", cls: "is-instakill" },
    puzzle: { label: "패턴 파훼", cls: "is-qte" },
    prep: { label: "사전 준비", cls: "is-gimmick" },
    spec_wall: { label: "스펙 벽", cls: "is-shield" }
  };

  function getMonstersData() {
    if (ctx.monstersData && Array.isArray(ctx.monstersData.monsters)) return ctx.monstersData;
    var fb = global.TW_FALLBACK_DATA && global.TW_FALLBACK_DATA.monsters;
    if (fb && Array.isArray(fb.monsters)) return fb;
    return { version: "", groups: [], monsters: [] };
  }

  function getQuestsList() {
    if (Array.isArray(ctx.questsData) && ctx.questsData.length) return ctx.questsData;
    var fb = global.TW_FALLBACK_DATA && global.TW_FALLBACK_DATA.quests;
    if (Array.isArray(fb)) return fb;
    return [];
  }

  function getQuestNameById(qid) {
    if (!qid) return "";
    var list = getQuestsList();
    for (var i = 0; i < list.length; i++) {
      if (list[i] && list[i].id === qid) return list[i].name || qid;
    }
    return qid;
  }

  function getMonsterById(id) {
    if (!id) return null;
    var list = getMonstersData().monsters || [];
    for (var i = 0; i < list.length; i++) {
      if (list[i] && list[i].id === id) return list[i];
    }
    return null;
  }

  function resolveSelectedMonster(p) {
    var list = getMonstersData().monsters || [];
    if (!list.length) return null;
    if (p && p.targetMonsterId) {
      var direct = getMonsterById(p.targetMonsterId);
      if (direct && (direct.entityType === "mob") === isHuntingMode(p)) return direct;
    }
    var i;
    if (p && isHuntingMode(p)) {
      if (p.onekillGroundId) {
        for (i = 0; i < list.length; i++) {
          if (list[i].entityType === "mob" && list[i].onekillGroundId === p.onekillGroundId) return list[i];
        }
      }
      if (p.groundId) {
        for (i = 0; i < list.length; i++) {
          if (list[i].entityType === "mob" && list[i].hitGroundId === p.groundId) return list[i];
        }
      }
    }
    if (isHuntingMode(p)) return list.find(function (m) { return m.entityType === "mob"; });
    if (p && p.bossId) {
      for (i = 0; i < list.length; i++) {
        if (list[i].entityType !== "mob" && list[i].calcDamageBossId === p.bossId) return list[i];
      }
    }
    return getMonsterById("eclipse_lokagos") || list[0];
  }

  function updateWeaponAddForPreview(preset) {
    var weapon = preset.slots["무기"];
    preset.weaponAdd = 0;
    if (!weapon || !weapon.itemId || !global.TWCalcPhaseA || !global.TWCalcPhaseA.calculateWeapon) return;
    var groups = { STAB: "stab", HACK: "hack", PHYSICAL_HYBRID: "phys_hybrid", MBLADE: "magic_hack", MATK: "matk", MR: "mr" };
    var result = global.TWCalcPhaseA.calculateWeapon({ weapon: {
      groupKey: groups[preset.calcType] || "stab",
      level: Number(weapon.enhanceLevel) || 0,
      stat1: (Number(weapon.baseP) || 0) + (Number(weapon.enchP) || 0),
      stat2: (Number(weapon.baseS) || 0) + (Number(weapon.enchS) || 0),
      myDamage: ""
    } });
    if (result) preset.weaponAdd = Math.round(result.expectedDamage || result.fixedDamage || 0);
  }

  function selectTargetMonster(monsterId, fromCalculator, options) {
    var m = getMonsterById(monsterId);
    if (!m) return null;
    var b = getBuildState();
    var p = b.presets[String(b.activePreset)];
    if (!p) return null;
    p.targetMonsterId = m.id;
    if (m.entityType === "mob") {
      p.hudMode = "hunting";
      if (m.onekillGroundId) p.onekillGroundId = m.onekillGroundId;
      if (m.hitGroundId) p.groundId = m.hitGroundId;
    } else {
      p.hudMode = "boss";
      if (m.calcDamageBossId) p.bossId = m.calcDamageBossId;
      if (m.hitGroundId) p.groundId = m.hitGroundId;
    }
    if (fromCalculator === true) {
      saveBuildState(b, { skipSync: true });
      var calc = global.TWState.getCalcState();
      if (m.onekillGroundId) calc.onekill.groundId = m.onekillGroundId;
      if (m.calcDamageBossId) calc.damage.presets[calc.damage.activePreset].bossId = m.calcDamageBossId;
      if (m.hitGroundId) calc.selectedGroundId = m.hitGroundId;
      global.TWState.saveCalcState(calc);
    } else {
      saveBuildState(b, options);
    }
    if (global.TWAdvisorChat && !(options && options.keepAdvisorTarget)) global.TWAdvisorChat.syncHudTarget(m.id);
    ctx.view.render();
    return m;
  }

  function getStyleStatCutKey(calcType) {
    if (calcType === "MR") return "mr";
    if (calcType === "PHYSICAL_HYBRID" || calcType === "MBLADE") return "hybrid";
    return "single";
  }

  function evalRangeTier(val, min, rec, unitLabel) {
    var nVal = Number(val) || 0;
    var hasMin = min !== null && min !== undefined && Number.isFinite(Number(min));
    var hasRec = rec !== null && rec !== undefined && Number.isFinite(Number(rec));
    if (!hasMin && !hasRec) {
      return { tier: "neutral", label: "기믹/장비 기준", min: null, rec: null, val: nVal, gap: null };
    }
    var nMin = hasMin ? Number(min) : null;
    var nRec = hasRec ? Number(rec) : null;
    if (nMin !== null && nVal < nMin) {
      return { tier: "red", label: fmtSigned(nVal - nMin) + (unitLabel || ""), min: nMin, rec: nRec, val: nVal, gap: nVal - nMin };
    }
    if (nRec !== null && nVal >= nRec) {
      return { tier: "green", label: "여유 +" + fmtNum(nVal - nRec), min: nMin, rec: nRec, val: nVal, gap: nVal - nRec };
    }
    if (nRec === null && nMin !== null && nVal >= Math.round(nMin * 1.1)) {
      return { tier: "green", label: "여유 +" + fmtNum(nVal - nMin), min: nMin, rec: null, val: nVal, gap: nVal - nMin };
    }
    return { tier: "yellow", label: "최소 통과" + (nMin !== null ? (" (+" + fmtNum(nVal - nMin) + ")") : ""), min: nMin, rec: nRec, val: nVal, gap: nMin !== null ? (nVal - nMin) : 0 };
  }

  function evaluateMonsterChecks(ev, p, monster) {
    var cuts = (monster && monster.cuts) || {};
    var reqs = (monster && monster.entryReqs) || {};
    var totalCoeff = ev && ev.totals ? (Number(ev.totals.totalCoeff) || 0) : 0;
    var equipP = ev && ev.totals ? (Number(ev.totals.equipP) || 0) : 0;
    var accVal = ev && ev.totals ? (Number(ev.totals.acc) || 0) : 0;
    var critVal = ev && ev.totals ? (Number(ev.totals.crit) || 0) : 0;
    var etaVal = parseEtaLevel(p && p.etaLevel, 0);
    var runeVal = Number(p && p.runeLevel) || 0;

    var pierce = cuts.effCut === null || cuts.effCut === undefined
      ? { tier: "neutral", label: "기믹/장비 기준", cut: null, val: totalCoeff, gap: null }
      : (totalCoeff < Number(cuts.effCut)
        ? { tier: "red", label: "관통 부족", cut: Number(cuts.effCut), val: totalCoeff, gap: totalCoeff - Number(cuts.effCut) }
        : (totalCoeff >= Math.round(Number(cuts.effCut) * 1.1)
          ? { tier: "green", label: "관통 여유", cut: Number(cuts.effCut), val: totalCoeff, gap: totalCoeff - Number(cuts.effCut) }
          : { tier: "yellow", label: "최소 관통", cut: Number(cuts.effCut), val: totalCoeff, gap: totalCoeff - Number(cuts.effCut) }));

    var bucket = getStyleStatCutKey(p && p.calcType);
    var sc = cuts.statCut || null;
    var pMin = sc ? sc[bucket + "Min"] : null;
    var pRec = sc ? sc[bucket + "Rec"] : null;
    var primaryStat = evalRangeTier(equipP, pMin, pRec, "");
    primaryStat.bucket = bucket;
    primaryStat.key = (ev && ev.typeCfg && ev.typeCfg.primaryKey) || "";

    var acc = evalRangeTier(accVal, cuts.accMin, cuts.accRec, "");
    var crit = evalRangeTier(critVal, cuts.critMin, cuts.critRec, "");

    var etaReq = Number(reqs.etaLv) || 0;
    var eta = etaReq > 0
      ? (etaVal < etaReq
        ? { tier: "red", label: "에타 Lv." + etaReq + " 필요", min: etaReq, val: etaVal }
        : { tier: "green", label: "에타 충족", min: etaReq, val: etaVal })
      : { tier: "neutral", label: "제한 없음", min: 0, val: etaVal };

    var tracker = global.TWRoutine;
    var profile = global.TWState && global.TWState.getActiveProfile();
    var entrySpec = tracker && tracker.getActiveSpec(profile, p, ev || null);
    var content = tracker && tracker.getContent(monster && monster.id);
    if (content) content.monster = monster;
    var eligibility = tracker ? tracker.evaluateContentEntry(content, profile, entrySpec) :
      { badge: "판정 데이터 부족", reason: "", status: "data_missing", questIds: [], missingQuests: [] };
    var questItems = eligibility.questIds.map(function (qid) {
      return { id: qid, name: getQuestNameById(qid), done: eligibility.missingQuests.indexOf(qid) < 0 };
    });
    var runeReq = Number(reqs.runeLv) || 0;
    var runeOk = !runeReq || runeVal >= runeReq;
    var coreReq = Number(reqs.coreSum) || 0;

    var tiers = [pierce.tier, primaryStat.tier, acc.tier, crit.tier, eta.tier].filter(function (t) { return t !== "neutral"; });
    var overall = "neutral";
    if (tiers.length > 0) {
      if (tiers.indexOf("red") >= 0) overall = "red";
      else if (tiers.indexOf("yellow") >= 0) overall = "yellow";
      else overall = "green";
    }

    return {
      overall: overall,
      pierce: pierce,
      primaryStat: primaryStat,
      acc: acc,
      crit: crit,
      eta: eta,
      entry: {
        allDone: eligibility.entryMet === true,
        eligibility: eligibility,
        levelReq: Number(reqs.minLevel) || 0,
        coreVal: entrySpec && entrySpec.coreSum,
        quests: questItems,
        etaReq: etaReq,
        etaOk: eta.tier !== "red",
        runeReq: runeReq,
        runeOk: runeOk,
        coreReq: coreReq
      }
    };
  }

  function syncTargetMonsterFromLegacyFields(p, fieldKey) {
    var list = getMonstersData().monsters || [];
    if (!list.length || !p) return;
    var i;
    if (fieldKey === "bossId") {
      for (i = 0; i < list.length; i++) {
        if (list[i].entityType === "boss" && list[i].calcDamageBossId === p.bossId) {
          p.targetMonsterId = list[i].id;
          return;
        }
      }
    } else if (fieldKey === "onekillGroundId") {
      for (i = 0; i < list.length; i++) {
        if (list[i].entityType === "mob" && list[i].onekillGroundId === p.onekillGroundId) {
          p.targetMonsterId = list[i].id;
          return;
        }
      }
    } else if (fieldKey === "groundId") {
      for (i = 0; i < list.length; i++) {
        if (list[i].entityType === "mob" && list[i].hitGroundId === p.groundId) {
          p.targetMonsterId = list[i].id;
          return;
        }
      }
    }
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

  function clone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function fmtNum(n) {
    var v = Number(n);
    if (!Number.isFinite(v)) return "0";
    return Math.round(v).toLocaleString("ko-KR");
  }

  function fmtSigned(n, suffix) {
    var v = Number(n);
    if (!Number.isFinite(v) || Math.abs(v) < 0.0001) return "0" + (suffix || "");
    var sign = v > 0 ? "+" : "";
    if (suffix === "%") return sign + v.toFixed(2) + "%";
    return sign + Math.round(v).toLocaleString("ko-KR") + (suffix || "");
  }

  function ensureCalcTypesWithMblade(dataObj) {
    if (!dataObj || !Array.isArray(dataObj.calcTypes)) return dataObj;
    var hasMblade = dataObj.calcTypes.some(function (t) { return t && t.id === "MBLADE"; });
    if (!hasMblade) {
      dataObj.calcTypes = dataObj.calcTypes.slice();
      dataObj.calcTypes.splice(3, 0, MBLADE_TYPE_FALLBACK);
    }
    return dataObj;
  }

  function getDmgData() {
    if (ctx.dmgData && typeof ctx.dmgData === "object") return ensureCalcTypesWithMblade(ctx.dmgData);
    var fb = global.TW_FALLBACK_DATA && global.TW_FALLBACK_DATA.calcDamage;
    if (fb && typeof fb === "object") return ensureCalcTypesWithMblade(fb);
    return {
      formula: { polishBonusFlat: 10, elementBase: 80, elementScale: 0.00625, elementMaxDiff: 80, comboBonusPct: 15, maxEnemyStatRedPct: 60, baseSeriesPct: 25 },
      calcTypes: [{ id: "STAB", label: "찌르기", primaryKey: "찌르기", secondaryKey: "베기", equipW1: 7.7, equipW2: 0.7, stat1Label: "STAB", stat2Label: "HACK", statW1: 2.1, statW2: 0.5 }],
      characters: [],
      passives: [],
      partySynergies: [],
      bosses: [{ id: "apeteria_normal", name: "아페테리아 (일반)", defCoeff: 15500, pierceCut: 19000, dmgRedPct: 35 }]
    };
  }

  function getHitData() {
    if (ctx.hitData && Array.isArray(ctx.hitData.dexBuffs) && ctx.hitData.dexBuffs.length > 0) return ctx.hitData;
    var fb = global.TW_FALLBACK_DATA && global.TW_FALLBACK_DATA.calcHit;
    if (fb && Array.isArray(fb.dexBuffs) && fb.dexBuffs.length > 0) return fb;
    if (ctx.hitData && typeof ctx.hitData === "object") return ctx.hitData;
    if (fb && typeof fb === "object") return fb;
    return {
      titles: [{ id: "none", name: "없음", acc: 0, crit: 0 }],
      dexBuffs: [],
      bossCutlines: [
        { id: "eclipse_6", name: "이클립스 6보스", acc: 1650, crit: 3150 },
        { id: "apeteria_normal", name: "아페테리아 (일반)", acc: 2150, crit: 4000 },
        { id: "apeteria_hard", name: "토벌전 · 아페테리아 (어려움)", acc: 2300, crit: 4300 }
      ]
    };
  }

  function normalizeBuffDataShape(obj) {
    if (!obj || typeof obj !== "object") return null;
    var expList = (obj.exp && Array.isArray(obj.exp.buffs))
      ? obj.exp.buffs
      : (Array.isArray(obj.expBuffs) ? obj.expBuffs : []);
    var rareList = (obj.rare && Array.isArray(obj.rare.buffs))
      ? obj.rare.buffs
      : (Array.isArray(obj.rareBuffs) ? obj.rareBuffs : []);
    return {
      excludeGroupLabels: obj.excludeGroupLabels || {},
      exp: { buffs: expList },
      rare: { buffs: rareList }
    };
  }

  function getBuffData() {
    var norm = normalizeBuffDataShape(ctx.buffData);
    if (norm && (norm.exp.buffs.length > 0 || norm.rare.buffs.length > 0)) return norm;
    var fbRoot = global.TW_FALLBACK_DATA || {};
    var fbNorm = normalizeBuffDataShape(fbRoot.calcBuffs);
    if (fbNorm && (fbNorm.exp.buffs.length > 0 || fbNorm.rare.buffs.length > 0)) return fbNorm;
    if (Array.isArray(fbRoot.expBuffs) || Array.isArray(fbRoot.rareBuffs)) {
      return {
        excludeGroupLabels: {},
        exp: { buffs: Array.isArray(fbRoot.expBuffs) ? fbRoot.expBuffs : [] },
        rare: { buffs: Array.isArray(fbRoot.rareBuffs) ? fbRoot.rareBuffs : [] }
      };
    }
    return { excludeGroupLabels: {}, exp: { buffs: [] }, rare: { buffs: [] } };
  }

  function getOnekillGrounds() {
    var src = (ctx.onekillData && ctx.onekillData.onekill) || (global.TW_FALLBACK_DATA && global.TW_FALLBACK_DATA.calcPhaseB && global.TW_FALLBACK_DATA.calcPhaseB.onekill);
    var list = (src && Array.isArray(src.grounds)) ? src.grounds : [];
    return list.filter(function (g) { return g && !g.isCustom && Number(g.hp) > 0; });
  }

  function getWeeklyElsoCapForEta(etaLv) {
    var safeEta = parseEtaLevel(etaLv, 0);
    var cfg = (ctx.farmingData && ctx.farmingData.elsoCaps) || (global.TW_FALLBACK_DATA && global.TW_FALLBACK_DATA.calcFarming && global.TW_FALLBACK_DATA.calcFarming.elsoCaps);
    var tiers = (cfg && Array.isArray(cfg.tiers)) ? cfg.tiers : [
      { etaMin: -1, cap: 140000 }, { etaMin: 0, cap: 280000 }, { etaMin: 1, cap: 420000 },
      { etaMin: 11, cap: 437500 }, { etaMin: 21, cap: 455000 }, { etaMin: 31, cap: 472500 },
      { etaMin: 41, cap: 490000 }, { etaMin: 51, cap: 507500 }, { etaMin: 61, cap: 525000 }, { etaMin: 71, cap: 542500 }
    ];
    var chosen = 280000;
    for (var i = 0; i < tiers.length; i++) {
      if (Number(tiers[i].etaMin) <= safeEta) chosen = Number(tiers[i].cap) || chosen;
    }
    return chosen;
  }

  function ensureDopingObj(p) {
    if (!p.doping || typeof p.doping !== "object") {
      p.doping = {
        hitBuffs: {},
        trustVal: 30,
        expChecked: {},
        expCustom: { helm_exp: 50, siokahn_core: 50, event_etc: 0 },
        rareChecked: {},
        rareCustom: { event_etc: 0 }
      };
    }
    if (!p.doping.hitBuffs || typeof p.doping.hitBuffs !== "object") p.doping.hitBuffs = {};
    // Migrate legacy duplicate twSpirit -> unified twAuraMult
    if (p.doping.hitBuffs.twSpirit) {
      p.doping.hitBuffs.twAuraMult = true;
      delete p.doping.hitBuffs.twSpirit;
    }
    if (!p.doping.expChecked || typeof p.doping.expChecked !== "object") p.doping.expChecked = {};
    if (!p.doping.expCustom || typeof p.doping.expCustom !== "object") p.doping.expCustom = { helm_exp: 50, siokahn_core: 50, event_etc: 0 };
    if (!p.doping.rareChecked || typeof p.doping.rareChecked !== "object") p.doping.rareChecked = {};
    if (!p.doping.rareCustom || typeof p.doping.rareCustom !== "object") p.doping.rareCustom = { event_etc: 0 };
    var tv = Number(p.doping.trustVal);
    p.doping.trustVal = (Number.isFinite(tv) && tv > 0) ? Math.min(34, Math.max(6, Math.round(tv))) : 30;
    return p.doping;
  }

  function getAllHitBuffs() {
    var baseList = Array.isArray(getHitData().dexBuffs) ? getHitData().dexBuffs : [];
    var PERMANENT_IDS = { club: true, clubS: true, petS: true, runeDex: true, runeHit: true, crown: true, card: true, excavation: true };
    var ICON_PATH_MAP = {
      snowman: "info/battle_buff_limit/눈사람족_특제_포션.png",
      illumi: "info/battle_buff_limit/일루미네이션_축제_음료.png",
      clubS: "info/battle_buff_limit/클럽S효과.png",
      card: "info/battle_buff_limit/몬스터_카드_스킬.png"
    };
    var ICON_KEY_MAP = {
      trust: "buffs.이자벨의_선약_경험",
      bless: "buffs.이자벨의_비법_경험",
      isabelBless: "buffs.이자벨의_비법_경험",
      isabelFixed: "buffs.이자벨의_비법_경험",
      isabelHit: "buffs.이자벨의_비법_행운",
      isabelHitSpecial: "buffs.이자벨의_비법_행운"
    };
    var normalized = baseList
      .filter(function (b) { return b && b.id !== "twSpirit"; })
      .map(function (b) {
        var extra = {
          category: PERMANENT_IDS[b.id] ? "permanent" : "consumable",
          iconPath: ICON_PATH_MAP[b.id] || "",
          iconKey: ICON_KEY_MAP[b.id] || b.iconKey || ("buff." + b.id),
          dualBattleId: DUAL_HIT_TO_BB[b.id] || ""
        };
        if (b.id === "trust") {
          extra.name = "改-신뢰의 물약";
          extra.value = 30;
          extra.note = "올스탯 +6~34";
        }
        return Object.assign({}, b, extra);
      });
    return EXTRA_HIT_BUFFS.concat(normalized);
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
    var n = parseEtaLevel(lv, 0);
    if (n <= 0) return 3000000;
    return Math.round(3160000 + (n - 1) * (29500000 - 3160000) / 99);
  }

  function getBuildState() {
    if (global.TWState && global.TWState.getBuildState) {
      return global.TWState.getBuildState();
    }
    return {
      activeSubTab: "loadout",
      activePreset: 1,
      compareA: 1,
      compareB: 2,
      compareMode: "ability",
      filterByJob: true,
      rankSlot: "무기",
      rankSlotIdx: 0,
      rankAddMode: "bestDmg",
      rankSort: "dmgPct",
      rankGroupFilter: "전체",
      presets: {
        "1": global.TWState.createDefaultBuildPreset("보스 세팅"),
        "2": global.TWState.createDefaultBuildPreset("사냥 세팅"),
        "3": global.TWState.createDefaultBuildPreset("비교용 세팅")
      }
    };
  }

  function saveBuildState(next, opts) {
    var saved = (global.TWState && global.TWState.saveBuildState)
      ? global.TWState.saveBuildState(next)
      : next;
    if (!(opts && opts.skipSync) && !ctx.isSyncing) {
      syncAllCalculatorsSilent(opts);
      if (typeof ctx.callbacks.onBuildChange === "function") {
        ctx.callbacks.onBuildChange();
      }
    }
    return saved;
  }

  function getItemById(id) {
    if (!id) return null;
    for (var i = 0; i < ctx.items.length; i++) {
      if (ctx.items[i] && ctx.items[i].id === id) return ctx.items[i];
    }
    return null;
  }

  function getAbilityById(id) {
    if (!id) return null;
    for (var i = 0; i < ctx.abilities.length; i++) {
      if (ctx.abilities[i] && ctx.abilities[i].id === id) return ctx.abilities[i];
    }
    return null;
  }

  function getSlotOptions(slotObj) {
    if (!slotObj) return [{ id: "", val: 0 }, { id: "", val: 0 }, { id: "", val: 0 }];
    if (!Array.isArray(slotObj.options) || slotObj.options.length < 3) {
      var prev = Array.isArray(slotObj.options) ? slotObj.options : [];
      var out = [];
      for (var i = 0; i < 3; i++) {
        if (prev[i] && typeof prev[i] === "object") {
          out.push({ id: String(prev[i].id || ""), val: Number(prev[i].val) || 0 });
        } else if (i === 0 && slotObj.optionId) {
          out.push({ id: String(slotObj.optionId), val: Number(slotObj.optionVal) || 0 });
        } else {
          out.push({ id: "", val: 0 });
        }
      }
      slotObj.options = out;
    }
    return slotObj.options;
  }

  function getOptionById(id) {
    if (!id) return null;
    for (var i = 0; i < ctx.options.length; i++) {
      if (ctx.options[i] && ctx.options[i].id === id) return ctx.options[i];
    }
    return null;
  }

  // 직업·계열별 장착 가능 아이템 필터링
  function getItemsForSlot(slotKey, preset, filterByJob) {
    var baseList = ctx.items.filter(function (it) {
      if (!it) return false;
      var isSub = it.isSubWeapon === true || it.optionSlot === "손목";
      if (slotKey === "무기") return it.slot === "무기" && !isSub;
      if (slotKey === "손목") return it.slot === "손목" || isSub;
      return it.slot === slotKey;
    });
    if (!filterByJob || !preset) return baseList;

    var charName = preset.character || "";
    var filtered = baseList;
    if (global.TWCharRules && typeof global.TWCharRules.canEquipItem === "function") {
      filtered = baseList.filter(function (it) {
        return global.TWCharRules.canEquipItem(it, charName, preset.calcType, { strictStyle: true, targetSlot: slotKey });
      });
      // Sort preferred items (e.g. 로브 for 아나이스 MR, 메일 for 이솔렛 MR) first
      filtered.sort(function (a, b) {
        var pa = global.TWCharRules.isItemPreferredForStyle(a, charName, preset.calcType, slotKey) ? 0 : 1;
        var pb = global.TWCharRules.isItemPreferredForStyle(b, charName, preset.calcType, slotKey) ? 0 : 1;
        if (pa !== pb) return pa - pb;
        var ta = getItemTierRank(b) - getItemTierRank(a);
        if (ta !== 0) return ta;
        return String(a.name || "").localeCompare(String(b.name || ""), "ko");
      });
      return filtered;
    }
    var rule = CHAR_EQUIP_RULES[charName];
    if ((slotKey === "무기" || slotKey === "손목" || slotKey === "갑옷") && rule && Array.isArray(rule[slotKey])) {
      var allowed = rule[slotKey];
      return baseList.filter(function (it) {
        return allowed.indexOf(it.subType || "") >= 0;
      });
    }
    if (slotKey === "아티팩트") {
      var artAllowed = ARTIFACT_TYPE_RULES[preset.calcType] || ARTIFACT_TYPE_RULES.STAB;
      return baseList.filter(function (it) {
        return artAllowed.indexOf(it.subType || "") >= 0;
      });
    }
    return baseList;
  }

  function getSlotStyleMismatch(slotKey, item, preset) {
    if (!item || !preset || !preset.character || preset.character === "미지정") {
      return { mismatch: false, isHard: false, reason: "" };
    }
    if (!global.TWCharRules || typeof global.TWCharRules.canEquipItem !== "function") {
      return { mismatch: false, isHard: false, reason: "" };
    }
    var checkSlots = ["무기", "손목", "갑옷", "아티팩트"];
    if (checkSlots.indexOf(slotKey) < 0) return { mismatch: false, isHard: false, reason: "" };
    var okStrict = global.TWCharRules.canEquipItem(item, preset.character, preset.calcType, { strictStyle: true, targetSlot: slotKey });
    if (!okStrict) {
      return {
        mismatch: true,
        isHard: true,
        reason: slotKey + " 계열 불일치 (" + (item.subType || item.name) + ")"
      };
    }
    if ((slotKey === "갑옷" || slotKey === "손목") && typeof global.TWCharRules.isItemPreferredForStyle === "function") {
      if (!global.TWCharRules.isItemPreferredForStyle(item, preset.character, preset.calcType, slotKey)) {
        var prefList = global.TWCharRules.getPreferredSubTypes(preset.character, preset.calcType, slotKey);
        return {
          mismatch: true,
          isHard: false,
          reason: "비정석 " + slotKey + " (권장: " + (prefList.join("/") || "-") + ")"
        };
      }
    }
    return { mismatch: false, isHard: false, reason: "" };
  }

  function getIncompatibleSlots(preset, targetJob) {
    if (!preset || !preset.slots || !targetJob || targetJob === "미지정") return [];
    var sourceItems = ctx.items.length > 0
      ? ctx.items
      : ((global.TW_FALLBACK_DATA && Array.isArray(global.TW_FALLBACK_DATA.items)) ? global.TW_FALLBACK_DATA.items : []);
    if (sourceItems.length === 0) return [];
    var itemMap = {};
    for (var i = 0; i < sourceItems.length; i++) {
      var it = sourceItems[i];
      if (it && it.id) itemMap[it.id] = it;
    }
    var checkSlots = ["무기", "손목", "갑옷", "아티팩트"];
    var bad = [];
    for (var j = 0; j < checkSlots.length; j++) {
      var sk = checkSlots[j];
      var sl = preset.slots[sk];
      if (!sl || !sl.itemId) continue;
      var item = itemMap[sl.itemId];
      if (!item) continue;
      var ok = (global.TWCharRules && typeof global.TWCharRules.canEquipItem === "function")
        ? global.TWCharRules.canEquipItem(item, targetJob, preset.calcType, { strictStyle: true, targetSlot: sk })
        : (CHAR_EQUIP_RULES[targetJob] && CHAR_EQUIP_RULES[targetJob][sk] && CHAR_EQUIP_RULES[targetJob][sk].indexOf(item.subType || "") >= 0);
      if (!ok) {
        bad.push({ slot: sk, itemId: item.id, itemName: item.name || item.id, subType: item.subType || "" });
      }
    }
    return bad;
  }

  function isAbilityAllowedForSlot(ab, slotKey) {
    if (!ab) return false;
    var abSlot = String(ab.slot || "").trim();
    if (!abSlot) return true;
    return abSlot === slotKey;
  }

  function getOptionsForSlot(slotKey) {
    var optSlot = slotKey === "효과" ? "아티팩트" : slotKey;
    var primary = [];
    var common = [];
    for (var i = 0; i < ctx.options.length; i++) {
      var op = ctx.options[i];
      if (!op) continue;
      if (op.slot === optSlot) primary.push(op);
      else if (op.slot === "공통") common.push(op);
    }
    return primary.concat(common);
  }

  function getAbilityGroups() {
    var seen = {};
    var out = ["전체"];
    ctx.abilities.forEach(function (ab) {
      if (ab && ab.group && !seen[ab.group]) {
        seen[ab.group] = true;
        out.push(ab.group);
      }
    });
    return out;
  }

  /* ==========================================================================
   * Bonus Option Parser (36 entries from data/options.json)
   * ========================================================================== */
  function parseOptionClause(rawClause) {
    var t = String(rawClause || "").trim();
    if (!t) return [];
    // Ignore non-combat / trigger-only / novelty options from official Game/8-2
    if (/헛소리|폭죽|생일|케이크|시간을 알려|LP|P\.P|태양초|얼음 꽃|신선뿌리|황금 가시|물고기|조합 성공률|재사용 대기|부활|피버|현재 HP가|최대 HP중|HP가\s*\d+~\d+%\s*이/.test(t)) {
      return [];
    }
    // Strip cost, duration, trigger-probability prefixes before extracting stat numbers
    var clean = t
      .replace(/Seed를?\s*[0-9,]+(?:\s*~\s*[0-9,]+)?\s*(?:차감|소모)[^,가-힣]*/gi, " ")
      .replace(/장비\s*강화석을?\s*\d+개\s*소모[^가-힣]*/g, " ")
      .replace(/\d+(?:\s*~\s*\d+)?\s*(?:초|분)마다/g, " ")
      .replace(/\d+(?:\s*~\s*\d+)?\s*(?:초|분)간/g, " ")
      .replace(/\d+(?:\s*~\s*\d+)?%\s*확률로/g, " ")
      .replace(/\d+레벨\s*효과/g, " ")
      .replace(/\([^)]*\)/g, " ");

    // Handle multiplier syntax like "1.5배 증가"
    var multMatch = clean.match(/([0-9]+(?:\.[0-9]+)?)\s*배\s*증가/);
    var lo = 0, hi = 0, unit = "";
    if (multMatch) {
      var multPct = Math.round((Number(multMatch[1]) - 1) * 100);
      lo = multPct; hi = multPct; unit = "%";
    } else {
      var m = clean.match(/([0-9,]+(?:\.[0-9]+)?)\s*(?:~\s*([0-9,]+(?:\.[0-9]+)?))?\s*(%?)/);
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

    if (/모든\s*능력치/.test(clean)) {
      pushEff("allStats", isDecrease ? -1 : 1);
    } else if (/찌르기\/베기\/마법\s*공격력/.test(clean)) {
      pushEff("primaryStat", isDecrease ? -1 : 1);
    } else if (/치명타\s*피해/.test(clean)) {
      pushEff("critDmgPct", isDecrease ? -1 : 1, "%");
    } else if (/최종\s*대미지/.test(clean)) {
      pushEff("finalPct", isDecrease ? -1 : 1, "%");
    } else if (/추가\s*피해/.test(clean)) {
      if (/보스/.test(t)) {
        pushEff("bossAddPct", isDecrease ? -1 : 1, "%");
      } else {
        pushEff("addPct", isDecrease ? -1 : 1, "%");
      }
    } else if (/공격\s*시\s*주는\s*피해량|공격\s*피해량/.test(clean)) {
      pushEff("dmgPct", isDecrease ? -1 : 1, "%");
    } else if (/피해\s*저항/.test(clean)) {
      // "피해 저항이 20~25% 감소" is a penalty (-1); "피해 저항이 10~15% 증가" is a buff (+1)
      pushEff("dmgResPct", isDecrease ? -1 : 1, "%");
    } else if (/받는\s*(?:모든\s*)?피해량?/.test(clean)) {
      // "받는 피해량이 5~10% 감소" is positive damage resistance (+1)
      pushEff("dmgResPct", isDecrease ? 1 : -1, "%");
    } else if (/상태\s*이상/.test(clean)) {
      pushEff("statusResPct", 1, "%");
    } else if (/회피율과\s*명중률|명중률과\s*회피율|명중\/회피/.test(clean)) {
      pushEff("eva", isDecrease ? -1 : 1);
      pushEff("acc", isDecrease ? -1 : 1);
    } else if (/명중\/크리티컬/.test(clean)) {
      pushEff("acc", isDecrease ? -1 : 1);
      pushEff("crit", isDecrease ? -1 : 1);
    } else if (/물리\/마법\s*방어력|방어력\/마법\s*방어력/.test(clean)) {
      pushEff("def", isDecrease ? -1 : 1);
      pushEff("mr", isDecrease ? -1 : 1);
    } else if (/찌르기\s*공격력/.test(clean)) {
      pushEff("stab", isDecrease ? -1 : 1);
    } else if (/베기\s*공격력/.test(clean)) {
      pushEff("hack", isDecrease ? -1 : 1);
    } else if (/물리\s*복합|물리\s*공격력/.test(clean)) {
      pushEff("primaryStat", isDecrease ? -1 : 1);
    } else if (/마법\s*공격력/.test(clean)) {
      pushEff("matk", isDecrease ? -1 : 1);
    } else if (/마법\s*방어력/.test(clean)) {
      pushEff("mr", isDecrease ? -1 : 1);
    } else if (/물리\s*방어력/.test(clean)) {
      pushEff("def", isDecrease ? -1 : 1);
    } else if (/방어력을?\s*.*무시|방어\s*무시/.test(clean)) {
      pushEff("defIgnPct", 1, "%");
    } else if (/최대\s*HP|HP가/.test(clean)) {
      pushEff("hp", isDecrease ? -1 : 1);
    } else if (/속성\s*수치|모든\s*속성/.test(clean)) {
      pushEff("element", isDecrease ? -1 : 1);
    } else if (/명중/.test(clean)) {
      pushEff("acc", isDecrease ? -1 : 1);
    } else if (/크리티컬/.test(clean)) {
      pushEff("crit", isDecrease ? -1 : 1);
    } else if (/회피/.test(clean)) {
      pushEff("eva", isDecrease ? -1 : 1);
    } else if (/이동\s*속도/.test(clean)) {
      pushEff("speed", isDecrease ? -1 : 1);
    } else if (/공격\s*속도/.test(clean)) {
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
    var groupIdx = 0;
    for (var i = 0; i < clauses.length; i++) {
      var parsed = parseOptionClause(clauses[i]);
      if (parsed.length > 0) {
        for (var j = 0; j < parsed.length; j++) {
          parsed[j].effGroup = groupIdx;
          effects.push(parsed[j]);
        }
        groupIdx++;
      }
    }
    var stats = effects.map(function (e) { return e.stat; });
    var first = effects[0] || { min: 0, max: 0, unit: "" };
    return { stats: stats, effects: effects, min: first.min, max: first.max, unit: first.unit };
  }

  function applyStatDelta(acc, stat, val) {
    if (!stat || !val) return;
    var v = Number(val) || 0;
    if (!Number.isFinite(v) || v === 0) return;
    acc[stat] = (acc[stat] || 0) + v;
  }

  function getTypeStatKeys(calcTypeId) {
    if (calcTypeId === "HACK") return { pKey: "hack", sKey: "stab", pChar: "HACK", sChar: "STAB" };
    if (calcTypeId === "PHYSICAL_HYBRID") return { pKey: "stab", sKey: "hack", pChar: "STAB", sChar: "HACK" };
    if (calcTypeId === "MBLADE") return { pKey: "hack", sKey: "matk", pChar: "HACK", sChar: "INT" };
    if (calcTypeId === "MATK") return { pKey: "matk", sKey: "mr", pChar: "INT", sChar: "MR" };
    if (calcTypeId === "MR") return { pKey: "mr", sKey: "matk", pChar: "MR", sChar: "INT" };
    return { pKey: "stab", sKey: "hack", pChar: "STAB", sChar: "HACK" };
  }

  function applyItemToBuildSlot(slotObj, item, typeCfg, mode) {
    if (!slotObj || !item || !typeCfg) return;
    var isNewItem = slotObj.itemId !== item.id;
    /* auto_apply_defaultEnchantMode */
    if (isNewItem && item.defaultEnchantMode) {
      mode = item.defaultEnchantMode;
    }
    if (item.fixedSpec) mode = "none";
    var resolvedMode = ENCHANT_PRESET_KEYS.indexOf(mode) >= 0
      ? mode
      : (ENCHANT_PRESET_KEYS.indexOf(slotObj.enchantMode) >= 0 ? slotObj.enchantMode : "primary_max");

    var base = item.baseStats || {};
    var max = item.maxStats || base;
    function readBase(k) { return Math.max(0, Math.round(Number(base[k]) || 0)); }
    function readMax(k) {
      var bVal = readBase(k);
      var mRaw = max[k] != null ? Number(max[k]) : bVal;
      return Math.max(bVal, Math.round(Number.isFinite(mRaw) ? mRaw : bVal));
    }

    var b1 = readBase(typeCfg.primaryKey);
    var b2 = readBase(typeCfg.secondaryKey);
    var m1 = readMax(typeCfg.primaryKey);
    var m2 = readMax(typeCfg.secondaryKey);
    var bAcc = readBase("명중"), mAcc = readMax("명중");
    var bCrit = readBase("크리티컬"), mCrit = readMax("크리티컬");
    var bDef = readBase("물리방어"), mDef = readMax("물리방어");
    var bMr = readBase("마법방어"), mMr = readMax("마법방어");
    var bEva = readBase("회피"), mEva = readMax("회피");

    slotObj.itemId = item.id;
    if (Number(item.defaultEnhance) > 0) {
      slotObj.enhanceLevel = Math.min(15, Math.max(0, Math.round(Number(item.defaultEnhance))));
    } else if (!Number.isFinite(Number(slotObj.enhanceLevel))) {
      slotObj.enhanceLevel = 0;
    }
    if (Array.isArray(item.defaultAbilities) && item.defaultAbilities.length && Array.isArray(slotObj.abilities)) {
      var defAbId = item.defaultAbilities[0];
      var hasAlready = slotObj.abilities.some(function (a) { return a && a.id === defAbId; });
      if (!hasAlready) {
        var defAbObj = ctx.abilities.find(function (a) { return a.id === defAbId; });
        if (defAbObj) {
          var b0 = defAbObj.parsedBase && defAbObj.parsedBase[0] ? defAbObj.parsedBase[0].max : 0;
          var a0 = defAbObj.parsedAdd && defAbObj.parsedAdd[0] ? defAbObj.parsedAdd[0].max : 0;
          var newAbEntry = { id: defAbObj.id, baseVal: b0, addIdx: (defAbObj.parsedAdd && defAbObj.parsedAdd.length ? 0 : -1), addVal: a0 };
          if (!slotObj.abilities[0] || !slotObj.abilities[0].id) {
            slotObj.abilities[0] = newAbEntry;
          } else if (isNewItem && (!slotObj.abilities[1] || !slotObj.abilities[1].id)) {
            slotObj.abilities[1] = slotObj.abilities[0];
            slotObj.abilities[0] = newAbEntry;
          }
        }
      }
    }
    if (isNewItem && Array.isArray(item.defaultOptions) && item.defaultOptions.length > 0) {
      var WRIST_OPT_BY_STYLE = {
        STAB: "opt_wri_033",
        HACK: "opt_wri_034",
        PHYSICAL_HYBRID: "opt_wri_035",
        MATK: "opt_wri_036",
        MR: "opt_wri_037",
        MBLADE: "opt_wri_038"
      };
      var wristIds = ["opt_wri_033", "opt_wri_034", "opt_wri_035", "opt_wri_036", "opt_wri_037", "opt_wri_038"];
      var curOpts = getSlotOptions(slotObj);
      var allEmpty = curOpts.every(function (o) { return !o || !o.id; });
      if (allEmpty || item.isEvent || item.fixedSpec) {
        for (var doi = 0; doi < 3; doi++) {
          var defOp = item.defaultOptions[doi];
          if (!defOp || !defOp.id) {
            if (allEmpty) curOpts[doi] = { id: "", val: 0 };
            continue;
          }
          var opIdUse = defOp.id;
          if (wristIds.indexOf(opIdUse) >= 0 && typeCfg && WRIST_OPT_BY_STYLE[typeCfg.id]) {
            opIdUse = WRIST_OPT_BY_STYLE[typeCfg.id];
          }
          var opMetaObj = getOptionById(opIdUse);
          if (!opMetaObj) continue;
          var opValUse = Number(defOp.val) > 0 ? Number(defOp.val) : parseOptionMeta(opMetaObj).max;
          if (!curOpts[doi] || !curOpts[doi].id || item.isEvent || item.fixedSpec) {
            curOpts[doi] = { id: opIdUse, val: opValUse };
          }
        }
        slotObj.options = curOpts;
        slotObj.optionId = curOpts[0].id;
        slotObj.optionVal = curOpts[0].val;
      }
    }
    slotObj.enchantMode = resolvedMode;
    slotObj.baseP = b1;
    slotObj.baseS = b2;

    if (resolvedMode === "none") {
      slotObj.enchP = 0;
      slotObj.enchS = 0;
      slotObj.baseAcc = bAcc;
      slotObj.baseCrit = bCrit;
      slotObj.baseDef = bDef;
      slotObj.baseMr = bMr;
      slotObj.baseEva = bEva;
    } else if (resolvedMode === "primary_max") {
      slotObj.enchP = Math.max(0, m1 - b1);
      slotObj.enchS = 0;
      slotObj.baseAcc = bAcc;
      slotObj.baseCrit = bCrit;
      slotObj.baseDef = bDef;
      slotObj.baseMr = bMr;
      slotObj.baseEva = bEva;
    } else if (resolvedMode === "hybrid_max") {
      slotObj.enchP = Math.max(0, m1 - b1);
      slotObj.enchS = Math.max(0, m2 - b2);
      slotObj.baseAcc = bAcc;
      slotObj.baseCrit = bCrit;
      slotObj.baseDef = bDef;
      slotObj.baseMr = bMr;
      slotObj.baseEva = bEva;
    } else if (resolvedMode === "acc_crit_max") {
      slotObj.enchP = Math.max(0, m1 - b1);
      slotObj.enchS = 0;
      slotObj.baseAcc = mAcc;
      slotObj.baseCrit = mCrit;
      slotObj.baseDef = bDef;
      slotObj.baseMr = bMr;
      slotObj.baseEva = bEva;
    } else {
      // full_max
      slotObj.enchP = Math.max(0, m1 - b1);
      slotObj.enchS = Math.max(0, m2 - b2);
      slotObj.baseAcc = mAcc;
      slotObj.baseCrit = mCrit;
      slotObj.baseDef = mDef;
      slotObj.baseMr = mMr;
      slotObj.baseEva = mEva;
    }

    // Keep baseMr display consistent with enchanted MR when MR is primary or secondary
    if (typeCfg.primaryKey === "마법방어") {
      slotObj.baseMr = Math.max(slotObj.baseMr, b1 + slotObj.enchP);
    } else if (typeCfg.secondaryKey === "마법방어") {
      slotObj.baseMr = Math.max(slotObj.baseMr, b2 + slotObj.enchS);
    }
  }

  function getItemLimitHint(item, typeCfg) {
    if (!item || !typeCfg) return "";
    var base = item.baseStats || {};
    var max = item.maxStats || base;
    function mx(k) {
      var b = Math.max(0, Math.round(Number(base[k]) || 0));
      var m = max[k] != null ? Number(max[k]) : b;
      return Math.max(b, Math.round(Number.isFinite(m) ? m : b));
    }
    var parts = [];
    var mp = mx(typeCfg.primaryKey);
    var ms = mx(typeCfg.secondaryKey);
    var ma = mx("명중");
    var mc = mx("크리티컬");
    if (mp > 0) parts.push("주 " + mp);
    if (ms > 0) parts.push("부 " + ms);
    if (ma > 0) parts.push("명 " + ma);
    if (mc > 0) parts.push("크 " + mc);
    return parts.length ? ("한계 " + parts.join(" · ")) : "";
  }

  function makeLimitEntry(id, label, raw, cap) {
    var r = Math.max(0, Math.round((Number(raw) || 0) * 100) / 100);
    var c = Math.max(0, Number(cap) || 0);
    var eff = Math.min(c, r);
    var over = Math.max(0, Math.round((r - c) * 100) / 100);
    return { id: id, label: label, raw: r, cap: c, eff: eff, over: over, isOver: over > 0.001 };
  }

  /* ==========================================================================
   * Core 7-Stat + Battle Buff Limit Unified Evaluation Engine
   * ========================================================================== */

  /* repairStaleEventSlots */
  function repairStaleEventSlots(preset) {
    if (!preset || !preset.slots) return false;
    var statMap = {
      STAB: ['찌르기'], HACK: ['베기'], PHYSICAL_HYBRID: ['찌르기', '베기'],
      MBLADE: ['베기', '마법공격'], MATK: ['마법공격'], MR: ['마법방어']
    };
    var keys = statMap[preset.calcType] || [];
    var changed = false;
    Object.keys(preset.slots).forEach(function (sk) {
      var s = preset.slots[sk];
      if (!s || !s.itemId) return;
      var it = getItemById(s.itemId);
      if (!it) return;
      if (it.defaultEnchantMode && s.enchantMode === 'none' && Number(s.enchP) === 0 && it.baseStats && it.maxStats) {
        for (var i = 0; i < keys.length; i++) {
          var k = keys[i];
          var bVal = Number(it.baseStats[k]) || 0;
          var mVal = Number(it.maxStats[k]) || 0;
          if (mVal > bVal && Number(s.baseP) === mVal) {
            s.enchantMode = it.defaultEnchantMode;
            s.baseP = bVal;
            s.enchP = mVal - bVal;
            changed = true;
            break;
          }
        }
      }
      if (preset.calcType === "MR" && s.enchantMode !== "custom") {
        var mrTarget = (Number(s.baseP) || 0) + (Number(s.enchP) || 0);
        if (mrTarget > 0 && Number(s.baseMr) < mrTarget) {
          s.baseMr = mrTarget;
          changed = true;
        }
      }
    });
    return changed;
  }

  function evaluateBuild(preset) {
    repairStaleEventSlots(preset);
    var d = getDmgData();
    var hd = getHitData();
    var f = d.formula || { polishBonusFlat: 10, elementBase: 80, elementScale: 0.00625, elementMaxDiff: 80, comboBonusPct: 15, maxEnemyStatRedPct: 60, baseSeriesPct: 25 };
    var types = Array.isArray(d.calcTypes) && d.calcTypes.length ? d.calcTypes : [
      { id: "STAB", label: "찌르기", primaryKey: "찌르기", secondaryKey: "베기", equipW1: 7.7, equipW2: 0.7, stat1Label: "STAB", stat2Label: "HACK", statW1: 2.1, statW2: 0.5 }
    ];
    var chars = Array.isArray(d.characters) ? d.characters : [];
    var passivesMeta = Array.isArray(d.passives) ? d.passives : [];
    var partyMeta = Array.isArray(d.partySynergies) ? d.partySynergies : [];
    var bosses = Array.isArray(d.bosses) && d.bosses.length ? d.bosses : [{ id: "apeteria_normal", name: "아페테리아 (일반)", defCoeff: 15500, pierceCut: 19000, dmgRedPct: 35 }];
    var bossCutlines = Array.isArray(hd.bossCutlines) ? hd.bossCutlines : [];
    var titles = Array.isArray(hd.titles) ? hd.titles : [];

    var p = preset || global.TWState.createDefaultBuildPreset("기본 세팅");
    var typeCfg = types.find(function (t) { return t.id === p.calcType; }) || types[0];
    var charCfg = chars.find(function (c) { return c.name === p.character; }) || chars[0] || { name: "나야트레이", traitBuffName: "섬", traitAtkPct: 10, skills: [] };
    var activeBoss = bosses.find(function (b) { return b.id === p.bossId; }) || bosses[0];
    var keyMap = getTypeStatKeys(typeCfg.id);
    var polishBonus = Number(f.polishBonusFlat) || 10;

    var abilTotals = {};
    var optTotals = {};
    var slotBreakdown = {};

    var equipBaseP = 0, equipEnchP = 0, equipBaseS = 0, equipEnchS = 0;
    var equipAcc = 0, equipCrit = 0, equipDef = 0, equipMr = 0, equipEva = 0;
    var equipDmgMitigation = 0, equipArtDmgRes = 0;
    var slotSienaPct = 0;

    var isHybridType = typeCfg.id === "PHYSICAL_HYBRID" || typeCfg.id === "MBLADE";
    var pSlots = p.slots || {};
    SLOTS.forEach(function (sk) {
      var s = pSlots[sk] || {};
      var enabled = s.enabled !== false;
      var pol = s.polished ? polishBonus : 0;
      var bp = Number(s.baseP) || 0;
      var ep = (Number(s.enchP) || 0) + pol;
      var bs = Number(s.baseS) || 0;
      var es = (Number(s.enchS) || 0) + (isHybridType ? pol : 0);

      var sAbil = {};
      var seenAbIds = {};
      var abArr = Array.isArray(s.abilities) ? s.abilities : [];
      abArr.forEach(function (abSlot) {
        if (!abSlot || !abSlot.id) return;
        if (seenAbIds[abSlot.id]) return;
        seenAbIds[abSlot.id] = true;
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
      var slotOptArr = getSlotOptions(s);
      for (var oi = 0; oi < slotOptArr.length; oi++) {
        var optEntry = slotOptArr[oi];
        if (!optEntry || !optEntry.id) continue;
        var opt = getOptionById(optEntry.id);
        if (!opt) continue;
        var pm = parseOptionMeta(opt);
        var userVal = Number(optEntry.val) > 0 ? Number(optEntry.val) : 0;
        (pm.effects || []).forEach(function (eff, effIdx) {
          var isPrimaryGroup = eff.effGroup !== undefined ? (eff.effGroup === 0) : (effIdx === 0);
          var mag = (isPrimaryGroup && userVal > 0) ? userVal : eff.max;
          applyStatDelta(sOpt, eff.stat, mag * (eff.sign || 1));
        });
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
        var sItemObj = s.itemId ? getItemById(s.itemId) : null;
        if (sItemObj) {
          if (Number(sItemObj.dmgMitigationPct) > 0) equipDmgMitigation += Number(sItemObj.dmgMitigationPct);
          if (Number(sItemObj.artifactDmgResPct) > 0) equipArtDmgRes += Number(sItemObj.artifactDmgResPct);
        }
        slotSienaPct += Number(s.sienaPct) || 0;

        Object.keys(sAbil).forEach(function (k) { applyStatDelta(abilTotals, k, sAbil[k]); });
        Object.keys(sOpt).forEach(function (k) { applyStatDelta(optTotals, k, sOpt[k]); });
      }

      var sMrDisp = Number(s.baseMr) || 0;
      if (typeCfg.primaryKey === "마법방어") sMrDisp = Math.max(sMrDisp, bp + ep);
      else if (typeCfg.secondaryKey === "마법방어") sMrDisp = Math.max(sMrDisp, bs + es);
      sMrDisp += (sAbil.mr || 0) + (sOpt.mr || 0);
      var sDefDisp = (Number(s.baseDef) || 0) + (sAbil.def || 0) + (sOpt.def || 0);
      var sEvaDisp = (Number(s.baseEva) || 0) + (sAbil.eva || 0) + (sOpt.eva || 0);
      slotBreakdown[sk] = {
        enabled: enabled,
        effP: sP,
        effS: sS,
        acc: sAcc,
        crit: sCrit,
        mr: sMrDisp,
        def: sDefDisp,
        eva: sEvaDisp,
        coeff: sCoeff,
        abilStats: sAbil,
        optStats: sOpt
      };
    });

    // Pet aggregation (8 skills + custom)
    var pet = p.pet || {};
    var petSkills = pet.skills || {};
    var petTotals = {};
    PET_SKILLS.forEach(function (ps) {
      if (!petSkills[ps.key]) return;
      ["acc", "dmgPct", "crit", "eva", "speed", "dmgResPct", "hp", "rarePct"].forEach(function (k) {
        if (ps[k]) applyStatDelta(petTotals, k, ps[k]);
      });
    });
    applyStatDelta(petTotals, "primaryStat", Number(pet.primaryStat) || 0);
    applyStatDelta(petTotals, "acc", Number(pet.acc) || 0);
    applyStatDelta(petTotals, "crit", Number(pet.crit) || 0);
    applyStatDelta(petTotals, "dmgPct", Number(pet.dmgPct) || 0);
    applyStatDelta(petTotals, "hp", Number(pet.hp) || 0);

    // 7 Character Stats & Stepwise-Floored Doping (DEX/AGI)
    var baseStats = p.stats || {};
    var sb = p.statBuffs || {};
    var inner = p.inner || {};
    var doping = ensureDopingObj(p);
    var hb = doping.hitBuffs || {};
    var allHitBuffs = getAllHitBuffs();

    var trustAllStat = hb.trust ? Math.min(34, Math.max(6, Math.round(Number(doping.trustVal) || 30))) : 0;
    var extraAllStat = 0;
    var allStatBonus = (optTotals.allStats || 0);
    var shinjoStat = Math.max(0, Math.round(Number(inner.shinjoStat) || 0));
    var crownStat = Math.max(0, Math.round(Number(inner.crownStat) || 0));
    var relicStat = Math.max(0, Math.round(Number(inner.relicStat) || 0));
    var innerStatFlat = shinjoStat + crownStat + relicStat;

    var dpDexPct = 0, dpAgiPct = 0, dpDexFlat = trustAllStat, dpAgiFlat = trustAllStat, dpHitFlat = 0, dpFinalCrit = 0;
    var activeHitNames = [];
    allHitBuffs.forEach(function (bf) {
      if (!hb[bf.id]) return;
      if (bf.id === "trust") { activeHitNames.push("改-신뢰(+" + trustAllStat + ")"); return; }
      if (bf.id === "excavation") return; // excavation synced with p.inner.excavation to prevent double-counting
      if (bf.id === "crown" && crownStat > 0) return; // direct crownStat input supersedes +20 chip
      var v = Number(bf.value) || 0;
      if (bf.kind === "dexPct") { dpDexPct += v; if (bf.id === "isabelBless" || bf.id === "isabelRatioSpecial") dpAgiPct += v; }
      else if (bf.kind === "dexFlat") dpDexFlat += v;
      else if (bf.kind === "agiFlat") dpAgiFlat += v;
      else if (bf.kind === "allStatFlat") { extraAllStat += v; dpDexFlat += v; dpAgiFlat += v; }
      else if (bf.kind === "critFlat") dpFinalCrit += v;
      else if (bf.kind === "hitFlat") dpHitFlat += v;
      if (Number(bf.finalCrit) > 0) dpFinalCrit += Number(bf.finalCrit);
      if (bf.kind !== "mult") activeHitNames.push(bf.name);
    });
    var flatAllStatPost = trustAllStat + extraAllStat;

    var dexRaw0 = (Number(baseStats.DEX) || 0) + allStatBonus;
    var dexCur = dexRaw0;
    var dexTrace = [["기본 DEX + 부옵 올스탯", dexRaw0]];
    if (hb.twAuraMult) { dexCur = Math.floor(dexCur * 1.1); dexTrace.push(["기운 (×1.1 절삭)", dexCur]); }
    if (hb.abilityMult) { dexCur = Math.floor(dexCur * 1.2); dexTrace.push(["능력강화 (×1.2 절삭)", dexCur]); }
    var totalDexPct = (Number(sb.dexPct) || 0) + dpDexPct;
    if (totalDexPct !== 0) {
      var dexPctGain = Math.floor(dexRaw0 * totalDexPct / 100);
      dexCur += dexPctGain;
      dexTrace.push(["기본 DEX 기준 % 보정 (+" + totalDexPct + "% → +" + dexPctGain + ")", dexCur]);
    }
    if (innerStatFlat !== 0) {
      dexCur += innerStatFlat;
      dexTrace.push(["내실 고정 (신조 +" + shinjoStat + " · 크라운 +" + crownStat + " · 렐릭 +" + relicStat + ")", dexCur]);
    }
    var totalDexFlat = (Number(sb.dexFlat) || 0) + dpDexFlat;
    if (totalDexFlat !== 0) { dexCur = dexCur + totalDexFlat; dexTrace.push(["고정 DEX 도핑·신뢰 (+" + totalDexFlat + ")", dexCur]); }

    var agiRaw0 = (Number(baseStats.AGI) || 0) + allStatBonus + (optTotals.agi || 0);
    var agiCur = agiRaw0;
    var agiTrace = [["기본 AGI + 부옵 올스탯 + 부옵 AGI", agiRaw0]];
    if (hb.twAuraMult) { agiCur = Math.floor(agiCur * 1.1); agiTrace.push(["기운 (×1.1 절삭)", agiCur]); }
    if (hb.abilityMult) { agiCur = Math.floor(agiCur * 1.2); agiTrace.push(["능력강화 (×1.2 절삭)", agiCur]); }
    var totalAgiPct = (Number(sb.agiPct) || 0) + dpAgiPct;
    if (totalAgiPct !== 0) {
      var agiPctGain = Math.floor(agiRaw0 * totalAgiPct / 100);
      agiCur += agiPctGain;
      agiTrace.push(["기본 AGI 기준 % 보정 (+" + totalAgiPct + "% → +" + agiPctGain + ")", agiCur]);
    }
    if (innerStatFlat !== 0) {
      agiCur += innerStatFlat;
      agiTrace.push(["내실 고정 (신조 +" + shinjoStat + " · 크라운 +" + crownStat + " · 렐릭 +" + relicStat + ")", agiCur]);
    }
    var totalAgiFlat = (Number(sb.agiFlat) || 0) + dpAgiFlat;
    if (totalAgiFlat !== 0) { agiCur = agiCur + totalAgiFlat; agiTrace.push(["고정 AGI 도핑·신뢰 (+" + totalAgiFlat + ")", agiCur]); }

    var effStats = {
      STAB: (Number(baseStats.STAB) || 0) + allStatBonus + flatAllStatPost,
      HACK: (Number(baseStats.HACK) || 0) + allStatBonus + flatAllStatPost,
      INT: (Number(baseStats.INT) || 0) + allStatBonus + flatAllStatPost,
      DEF: (Number(baseStats.DEF) || 0) + allStatBonus + flatAllStatPost,
      MR: (Number(baseStats.MR) || 0) + allStatBonus + flatAllStatPost,
      DEX: dexCur,
      AGI: agiCur
    };

    var charPrimaryStat = effStats[keyMap.pChar] + (Number(sb.primaryFlat) || 0);
    var charSecondaryStat = effStats[keyMap.sChar] + (Number(sb.secondaryFlat) || 0);
    var statCoeff = charPrimaryStat * Number(typeCfg.statW1) + charSecondaryStat * Number(typeCfg.statW2);

    var equipAbilP = (abilTotals[keyMap.pKey] || 0) + (optTotals.primaryStat || 0) + (optTotals[keyMap.pKey] || 0) + (petTotals.primaryStat || 0);
    var equipAbilS = (abilTotals[keyMap.sKey] || 0) + (optTotals[keyMap.sKey] || 0);
    var totalEquipP = equipBaseP + equipEnchP + equipAbilP;
    var totalEquipS = equipBaseS + equipEnchS + equipAbilS;
    var equipCoeff = totalEquipP * Number(typeCfg.equipW1) + totalEquipS * Number(typeCfg.equipW2);
    var innerCoeff = Math.max(0, Math.round(Number(inner.innerCoeff) || 0));
    var totalCoeff = equipCoeff + statCoeff + innerCoeff;

    // Inner (Relic + Title + Avatar + Excavation + Extra)
    var titleObj = titles.find(function (t) { return t.id === inner.titleId; }) || { acc: 0, crit: 0 };
    var excOn = Boolean(inner.excavation || hb.excavation);
    var excBonus = excOn ? 140 : 0;
    var innerAcc = (Number(inner.relicAcc) || 0) + (Number(inner.relicAbilAcc) || 0) + (Number(titleObj.acc) || 0) + (Number(inner.avatarAcc) || 0) + excBonus + (Number(inner.extraAcc) || 0);
    var innerCrit = (Number(titleObj.crit) || 0) + (Number(inner.avatarCrit) || 0) + (Number(inner.extraCrit) || 0);
    var innerFinalCrit = excBonus + dpFinalCrit;

    var equipTotalAcc = equipAcc + (abilTotals.acc || 0) + (optTotals.acc || 0) + (petTotals.acc || 0);
    var equipTotalCrit = equipCrit + (abilTotals.crit || 0) + (optTotals.crit || 0) + (petTotals.crit || 0);

    var totalAcc = effStats.DEX + equipTotalAcc + innerAcc + (Number(sb.accFlat) || 0) + dpHitFlat;
    var totalCrit = (effStats.AGI * 2) + ((equipTotalCrit + innerCrit + (Number(sb.critFlat) || 0)) * 3) + innerFinalCrit;
    var totalDef = effStats.DEF + equipDef + (abilTotals.def || 0) + (optTotals.def || 0);
    var totalMr = effStats.MR + equipMr + (abilTotals.mr || 0) + (optTotals.mr || 0);
    var totalEva = effStats.AGI + equipEva + (abilTotals.eva || 0) + (optTotals.eva || 0) + (petTotals.eva || 0);
    var totalHp = (abilTotals.hp || 0) + (optTotals.hp || 0) + (petTotals.hp || 0);
    var rawDmgResPct = (abilTotals.dmgResPct || 0) + (optTotals.dmgResPct || 0) + (petTotals.dmgResPct || 0) + equipArtDmgRes;
    var totalSpeed = (abilTotals.speed || 0) + (optTotals.speed || 0) + (petTotals.speed || 0);
    var totalElement = Math.max(0, (Number(p.element) || 0) + (abilTotals.element || 0) + (optTotals.element || 0));

    // Battle Buffs (isabel / normal / base / special buckets)
    var bb = p.battleBuffs || {};
    var isabelRaw = 0;
    var normalRaw = 0;
    var baseBuffRaw = 0;
    var specialBuffRaw = 0;
    BATTLE_BUFF_ITEMS.forEach(function (item) {
      if (!bb[item.id]) return;
      if (item.bucket === "isabel") isabelRaw += item.pct;
      else if (item.bucket === "normal") normalRaw += item.pct;
      else if (item.bucket === "base") baseBuffRaw += item.pct;
      else if (item.bucket === "special") specialBuffRaw += item.pct;
    });

    // Passives & Party Synergies
    var ps = p.passives || {};
    var pBaseAtk = 0, pSkillAtk = 0, pCrit = 0, pAdd = 0, pFinal = 0, sniperAddPct = 0;
    passivesMeta.forEach(function (pm) {
      if (pm.kind === "toggle") {
        if (!ps[pm.id]) return;
        if (pm.id === "traitBuff") {
          pSkillAtk += Number(charCfg.traitAtkPct) || Number((pm.effect || {}).atkPct) || 10;
        } else if (pm.effect) {
          pBaseAtk += Number(pm.effect.atkPct) || 0;
          pCrit += Number(pm.effect.critPct) || 0;
          pAdd += Number(pm.effect.addPct) || 0;
          pFinal += Number(pm.effect.finalPct) || 0;
        }
      } else if (pm.kind === "select") {
        var lv = Math.max(0, Math.round(Number(ps[pm.id]) || 0));
        var gain = 0;
        if (Array.isArray(pm.values)) gain = Number(pm.values[Math.min(pm.values.length - 1, lv)]) || 0;
        else if (pm.stepPct) gain = Math.min(Number(pm.maxLv) || 40, lv) * Number(pm.stepPct);
        if (pm.id === "sniper") sniperAddPct = gain;
        if (pm.targetField === "atkPct") pBaseAtk += gain;
        else if (pm.targetField === "addPct") pAdd += gain;
        else if (pm.targetField === "finalPct") pFinal += gain;
        else if (pm.targetField === "critPct") pCrit += gain;
      }
    });

    var pt = p.party || {};
    var partyAtk = 0, partyTaken = 0, partyStatRed = 0;
    partyMeta.forEach(function (sy) {
      if (!pt[sy.id]) return;
      partyAtk += Number(sy.atkPct) || 0;
      partyTaken += Number(sy.takenPct) || 0;
      partyStatRed += Number(sy.statRedPct) || 0;
    });

    var ex = p.extra || {};
    // 전투 버프 한도 계산 (data/info-pages.json battle_buff_limit 기준)
    var limIsabel = makeLimitEntry("isabel", "공격 피해량 (이자벨)", isabelRaw, BUFF_CAPS.isabel);
    var limNormal = makeLimitEntry("normal", "공격 피해량 (일반)", normalRaw, BUFF_CAPS.normal);
    var limBase = makeLimitEntry("base", "공격 피해량 (기본발동·어빌·펫)", baseBuffRaw + pBaseAtk + (abilTotals.dmgPct || 0) + (petTotals.dmgPct || 0), BUFF_CAPS.base);
    var limSkill = makeLimitEntry("skill", "공격 피해량 (스킬·시너지)", pSkillAtk + partyAtk, BUFF_CAPS.skill);
    var limSpecial = makeLimitEntry("special", "공격 피해량 (특수·부가옵·추가)", specialBuffRaw + (optTotals.dmgPct || 0) + Math.max(0, Number(ex.atk) || 0), BUFF_CAPS.special);
    var limAtkGroup = makeLimitEntry("atkGroup", "총 공격 피해량", limIsabel.eff + limNormal.eff + limBase.eff + limSkill.eff + limSpecial.eff, BUFF_CAPS.atkGroup);
    var passiveAndPartyAtk = pBaseAtk + pSkillAtk + partyAtk;

    var rawSeriesPct = (Number(f.baseSeriesPct) || 0) + (Number(ex.series) || 0);
    var limSeries = makeLimitEntry("series", "계열 공격력", rawSeriesPct, BUFF_CAPS.series);

    var rawFinalPct = pFinal + (Number(inner.coreFinalPct) || 0) + (optTotals.finalPct || 0) + (Number(ex.final) || 0);
    var limFinal = makeLimitEntry("final", "최종 대미지", rawFinalPct, BUFF_CAPS.final);

    var limDmgRes = makeLimitEntry("dmgRes", "피해 저항", rawDmgResPct, BUFF_CAPS.dmgRes);
    var limDmgMit = makeLimitEntry("dmgMitigation", "피해 완화 (디펜시오)", equipDmgMitigation, BUFF_CAPS.dmgMitigation);

    var rawStatRed = Math.max(0, partyStatRed + (Number(ex.statRed) || 0));
    var limStatRed = makeLimitEntry("statRed", "적 능력치 감소", rawStatRed, Math.min(BUFF_CAPS.statRed, Number(f.maxEnemyStatRedPct) || 60));

    var limitList = [limIsabel, limNormal, limBase, limSkill, limSpecial, limAtkGroup, limSeries, limFinal, limDmgRes, limDmgMit, limStatRed];
    var warnings = limitList.filter(function (x) { return x.isOver; });

    var atkPct = limAtkGroup.eff + Math.min(0, Number(ex.atk) || 0);
    var seriesPct = limSeries.eff;
    var bossOnlyAddPct = optTotals.bossAddPct || 0;
    var huntAddPct = pAdd + (optTotals.addPct || 0) + (Number(ex.add) || 0);
    var bossAddPct = huntAddPct + bossOnlyAddPct;
    var addPct = bossAddPct;
    var sienaPct = slotSienaPct + (Number(ex.siena) || 0);
    var critBonusPct = pCrit + (optTotals.critDmgPct || 0) + (Number(ex.crit) || 0);
    var finalPct = limFinal.eff;
    var takenPct = partyTaken + (Number(ex.taken) || 0);
    var statRedPct = limStatRed.eff;
    var totalDmgResPct = limDmgRes.eff;

    var pierceChecks = bosses.map(function (b) {
      var effDef = Math.round(Number(b.defCoeff) * (1 - statRedPct / 100));
      var effCut = Math.round(Number(b.pierceCut) * (1 - statRedPct / 100));
      var status = totalCoeff >= effCut ? "ok" : (totalCoeff >= effDef ? "warn" : "short");
      return {
        id: b.id, name: b.name, group: b.group || "", tier: b.tier || "",
        acc: Number(b.acc) || 0, crit: Number(b.crit) || 0, etaMin: Number(b.etaMin) || 0,
        benchmark: Boolean(b.benchmark),
        dmgRedPct: Number(b.dmgRedPct) || 0,
        defCoeff: Number(b.defCoeff) || 0, pierceCut: Number(b.pierceCut) || 0,
        effDef: effDef, effCut: effCut, status: status, gap: totalCoeff - effCut
      };
    });

    var activeBossEval = pierceChecks.find(function (b) { return b.id === activeBoss.id; }) || pierceChecks[0];
    var netCoeff = Math.max(1, totalCoeff - activeBossEval.effDef);

    var maxElDiff = Number(f.elementMaxDiff) || 80;
    var elDiff = Math.min(maxElDiff, Math.max(0, totalElement - (Number(f.elementBase) || 80)));
    var elementMult = 1 + elDiff * (Number(f.elementScale) || 0.00625);
    var comboMult = p.combo ? (1 + (Number(f.comboBonusPct) || 15) / 100) : 1;
    var curSkillObj = (charCfg.skills || [])[Number(p.skillIdx) || 0] || null;
    var skillDamage;
    if (global.TWCalcDamage && typeof global.TWCalcDamage.resolveSkillDamage === "function") {
      skillDamage = global.TWCalcDamage.resolveSkillDamage(p, curSkillObj);
    } else {
      var delay = Number(p.sienaDelayPct);
      var isYeonGyeok = curSkillObj && String(curSkillObj.name || "").indexOf("연격") >= 0;
      var bonus = isYeonGyeok && [2, 6, 12, 16].indexOf(delay) >= 0;
      skillDamage = {
        skillPct: Math.max(0, (Number(p.skillPct) || 0) + (bonus ? (delay >= 12 ? 20 : (delay === 6 ? 15 : 10)) : 0)),
        hits: Math.min(50, Math.max(1, Math.round(Number(p.hits) || 1)) + (bonus && delay >= 12 ? 1 : 0))
      };
    }
    var skillPct = skillDamage.skillPct;
    var critPct = Math.max(0, Number(p.critPct) || 0);
    var totalCritPct = critPct + critBonusPct;
    var hits = skillDamage.hits;
    var etaLevel = parseEtaLevel(p.etaLevel, 0);
    var weaponAdd = Math.max(0, Math.round(Number(p.weaponAdd) || 0));
    var flatDmgPerHit = abilTotals.flatDmg || 0;

    var baseOneHit = netCoeff * (skillPct / 100) * elementMult * comboMult;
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
    var totalSkillDmg = Math.floor(baseSkillTotal * (1 + addPct / 100));
    var addDmgPart = totalSkillDmg - baseSkillTotal;
    var weaponPart = weaponAdd;
    var rawTotalSkillDmg = Math.floor(rawBaseSkillTotal * (1 + addPct / 100));

    var cutlineChecks = bossCutlines.map(function (c) {
      return {
        id: c.id,
        name: c.name,
        accCut: Number(c.acc) || 0,
        critCut: Number(c.crit) || 0,
        accOk: totalAcc >= (Number(c.acc) || 0),
        critOk: totalCrit >= (Number(c.crit) || 0),
        accGap: totalAcc - (Number(c.acc) || 0),
        critGap: totalCrit - (Number(c.crit) || 0)
      };
    });

    // #7 Hunting Ground 1-Kill evaluation (separated from boss def/dmgRed/bossAddPct)
    var okGrounds = getOnekillGrounds();
    var huntMultProduct =
      (1 + atkPct / 100) *
      (1 + seriesPct / 100) *
      (1 + sienaPct / 100) *
      (1 + finalPct / 100) *
      (1 + takenPct / 100);
    function evalHuntForGround(gId) {
      var gDef = HUNT_GROUND_DEF[gId] || HUNT_GROUND_DEF.siokahn;
      var hEffDef = Math.round(gDef.defCoeff * (1 - statRedPct / 100));
      var hEffCut = Math.round(gDef.pierceCut * (1 - statRedPct / 100));
      var hStatus = totalCoeff >= hEffCut ? "ok" : (totalCoeff >= hEffDef ? "warn" : "short");
      var hNetCoeff = Math.max(1, totalCoeff - hEffDef);
      var hBaseOneHit = hNetCoeff * (skillPct / 100) * elementMult * comboMult;
      var hRawCritHit = Math.floor(hBaseOneHit * huntMultProduct * (totalCritPct / 100)) + flatDmgPerHit;
      var hCappedHit = Math.min(etaCap, hRawCritHit);
      var hIsCapped = hRawCritHit >= etaCap;
      var hBaseTotal = (hCappedHit * hits) + weaponAdd;
      var hRawBaseTotal = (hRawCritHit * hits) + weaponAdd;
      var hTotalDmg = Math.floor(hBaseTotal * (1 + huntAddPct / 100));
      var hRawTotalDmg = Math.floor(hRawBaseTotal * (1 + huntAddPct / 100));
      return {
        groundId: gId,
        effDef: hEffDef,
        effCut: hEffCut,
        status: hStatus,
        netCoeff: hNetCoeff,
        rawCritHit: hRawCritHit,
        etaCap: etaCap,
        cappedHit: hCappedHit,
        isCapped: hIsCapped,
        weaponPart: weaponAdd,
        totalSkillDmg: hTotalDmg,
        rawTotalSkillDmg: hRawTotalDmg,
        hits: hits
      };
    }
    var okRows = okGrounds.map(function (g) {
      var hp = Number(g.hp) || 1;
      var hdRes = evalHuntForGround(g.id);
      var kills = hdRes.totalSkillDmg > 0 ? Math.ceil(hp / hdRes.totalSkillDmg) : 999;
      var isOneKill = hdRes.totalSkillDmg >= hp;
      var shortPct = isOneKill ? 0 : Math.max(0, ((hp - hdRes.totalSkillDmg) / hp) * 100);
      return {
        id: g.id, name: g.name, hp: hp, dmg: hdRes.totalSkillDmg, kills: kills,
        isOneKill: isOneKill, shortPct: shortPct, pctOfHp: (hdRes.totalSkillDmg / hp) * 100,
        huntDamage: hdRes
      };
    });
    var activeOkId = p.onekillGroundId || "siokahn";
    var activeOk = okRows.find(function (r) { return r.id === activeOkId; }) || okRows[0] || null;
    var activeHuntDamage = activeOk ? activeOk.huntDamage : evalHuntForGround(activeOkId);

    // #4 Exp & #5 Rare & #12 Weekly ELSO utility calculations
    var buffData = getBuffData();
    var equipExpPct = Math.max(0, Number(optTotals.expPct) || 0);
    var equipRarePct = Math.max(0, Number(optTotals.rarePct) || 0);
    var petRarePct = Math.max(0, Number(petTotals.rarePct) || 0);

    var expMultProd = 1, expAddPct = equipExpPct, expCount = 0;
    ((buffData.exp && buffData.exp.buffs) || []).forEach(function (bf) {
      if (!doping.expChecked[bf.id]) return;
      expCount++;
      var r = (bf.editable && doping.expCustom[bf.id] !== undefined) ? Math.max(0, Number(doping.expCustom[bf.id]) || 0) : (Number(bf.rate) || 0);
      if (bf.kind === "mult") expMultProd *= (r > 0 ? r : 1);
      else expAddPct += r;
    });
    var expTotalMult = expMultProd * (1 + expAddPct / 100);

    var rareMultProd = 1, rareAddPct = equipRarePct + petRarePct, rareCount = 0;
    ((buffData.rare && buffData.rare.buffs) || []).forEach(function (bf) {
      if (!doping.rareChecked[bf.id]) return;
      rareCount++;
      var r = (bf.editable && doping.rareCustom[bf.id] !== undefined) ? Math.max(0, Number(doping.rareCustom[bf.id]) || 0) : (Number(bf.rate) || 0);
      if (bf.kind === "mult") rareMultProd *= (r > 0 ? r : 1);
      else rareAddPct += r;
    });
    var rareTotalMult = rareMultProd * (1 + rareAddPct / 100);

    var bbCount = 0;
    BATTLE_BUFF_ITEMS.forEach(function (it) { if (bb[it.id]) bbCount++; });
    var hitBuffCount = 0;
    allHitBuffs.forEach(function (bf) {
      var on = bf.id === "excavation" ? Boolean((p.inner && p.inner.excavation) || hb.excavation) : Boolean(hb[bf.id]);
      if (on) hitBuffCount++;
    });
    var expTotal = ((buffData.exp && buffData.exp.buffs) || []).length;
    var rareTotal = ((buffData.rare && buffData.rare.buffs) || []).length;
    var weeklyElso = getWeeklyElsoCapForEta(etaLevel);

    return {
      typeCfg: typeCfg,
      charCfg: charCfg,
      keyMap: keyMap,
      activeBoss: activeBossEval,
      effStats: effStats,
      dexTrace: dexTrace,
      agiTrace: agiTrace,
      slotBreakdown: slotBreakdown,
      totals: {
        equipP: totalEquipP,
        equipS: totalEquipS,
        equipAbilP: equipAbilP,
        equipAbilS: equipAbilS,
        charPrimaryStat: charPrimaryStat,
        charSecondaryStat: charSecondaryStat,
        equipCoeff: equipCoeff,
        statCoeff: statCoeff,
        innerCoeff: innerCoeff,
        totalCoeff: totalCoeff,
        acc: totalAcc,
        crit: totalCrit,
        def: totalDef,
        mr: totalMr,
        eva: totalEva,
        hp: totalHp,
        dmgResPct: totalDmgResPct,
        rawDmgResPct: rawDmgResPct,
        dmgMitigationPct: limDmgMit.eff,
        speed: totalSpeed,
        element: totalElement,
        defIgnPct: optTotals.defIgnPct || 0,
        atkSpeedPct: (abilTotals.atkSpeedPct || 0) + (optTotals.atkSpeedPct || 0),
        flatDmgPerHit: flatDmgPerHit,
        equipTotalAcc: equipTotalAcc,
        equipTotalCrit: equipTotalCrit,
        equipOnlyMr: equipMr + (abilTotals.mr || 0) + (optTotals.mr || 0),
        equipOnlyDef: equipDef + (abilTotals.def || 0) + (optTotals.def || 0),
        equipOnlyAcc: equipTotalAcc + innerAcc + (Number(sb.accFlat) || 0) + dpHitFlat,
        equipOnlyEva: equipEva + (abilTotals.eva || 0) + (optTotals.eva || 0) + (petTotals.eva || 0),
        innerAcc: innerAcc,
        innerCrit: innerCrit,
        shinjoStat: shinjoStat,
        crownStat: crownStat,
        relicStat: relicStat,
        dpHitFlat: dpHitFlat,
        dpFinalCrit: dpFinalCrit,
        trustAllStat: trustAllStat
      },
      onekill: {
        active: activeOk,
        rows: okRows
      },
      utility: {
        expMultProd: expMultProd,
        expAddPct: expAddPct,
        expTotalMult: expTotalMult,
        rareMultProd: rareMultProd,
        rareAddPct: rareAddPct,
        rareTotalMult: rareTotalMult,
        equipExpPct: equipExpPct,
        equipRarePct: equipRarePct,
        petRarePct: petRarePct,
        weeklyElso: weeklyElso,
        hitBuffCount: hitBuffCount,
        hitBuffTotal: allHitBuffs.length,
        bbCount: bbCount,
        bbTotal: BATTLE_BUFF_ITEMS.length,
        expCount: expCount,
        expTotal: expTotal,
        rareCount: rareCount,
        rareTotal: rareTotal,
        activeDopingCount: hitBuffCount + bbCount + expCount + rareCount
      },
      mults: {
        atkPct: atkPct,
        seriesPct: seriesPct,
        addPct: addPct,
        bossAddPct: bossAddPct,
        huntAddPct: huntAddPct,
        bossOnlyAddPct: bossOnlyAddPct,
        sniperAddPct: sniperAddPct,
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
      buffLimits: {
        isabel: limIsabel,
        normal: limNormal,
        base: limBase,
        skill: limSkill,
        special: limSpecial,
        atkGroup: limAtkGroup,
        passiveAndPartyAtk: passiveAndPartyAtk,
        series: limSeries,
        final: limFinal,
        dmgRes: limDmgRes,
        dmgMitigation: limDmgMit,
        statRed: limStatRed,
        all: limitList,
        warnings: warnings
      },
      damage: {
        netCoeff: netCoeff,
        rawCritHit: rawCritHit,
        etaCap: etaCap,
        cappedHit: cappedHit,
        isCapped: isCapped,
        weaponPart: weaponPart,
        totalSkillDmg: totalSkillDmg,
        rawTotalSkillDmg: rawTotalSkillDmg,
        hits: hits
      },
      bossDamage: {
        netCoeff: netCoeff,
        rawCritHit: rawCritHit,
        etaCap: etaCap,
        cappedHit: cappedHit,
        isCapped: isCapped,
        weaponPart: weaponPart,
        totalSkillDmg: totalSkillDmg,
        rawTotalSkillDmg: rawTotalSkillDmg,
        hits: hits
      },
      huntDamage: activeHuntDamage,
      abilTotals: abilTotals,
      optTotals: optTotals,
      petTotals: petTotals,
      pierceChecks: pierceChecks,
      cutlineChecks: cutlineChecks
    };
  }

  /* ==========================================================================
   * One-Click Sync to #1 Hit & #10 Damage Calculators
   * ========================================================================== */
  function pushToHitCalc(opts) {
    var o = opts || {};
    var b = o.preset ? null : getBuildState();
    var p = o.preset || b.presets[String(b.activePreset)];
    var ev = evaluateBuild(p);
    var calc = o.calcObj || global.TWState.getCalcState();

    calc.calcType = CALC_TYPE_LABEL_BY_ID[p.calcType] || "찌르기";
    calc.dexMode = "direct";
    var targetStatMode = calc.statMode || (calc.useMaxStats ? "practical" : "base");
    calc.statMode = targetStatMode;
    calc.useMaxStats = targetStatMode !== "base";
    calc.dopedDex = Math.max(0, Math.round(ev.effStats.DEX));
    calc.dopedAgi = Math.max(0, Math.round(ev.effStats.AGI));
    var optionAllStats = ev.optTotals.allStats || 0;
    calc.baseDex = p.stats.DEX + optionAllStats;
    calc.baseAgi = p.stats.AGI + optionAllStats + (ev.optTotals.agi || 0);
    calc.shinjoStat = ev.totals.shinjoStat;
    calc.crownStat = ev.totals.crownStat;
    calc.relicStat = ev.totals.relicStat;
    calc.statBuffs = {
      dexPct: p.statBuffs.dexPct,
      dexFlat: p.statBuffs.dexFlat,
      agiPct: p.statBuffs.agiPct,
      agiFlat: p.statBuffs.agiFlat
    };
    calc.bonusAcc = Math.round((Number(p.statBuffs.accFlat) || 0) + (ev.petTotals.acc || 0));
    calc.bonusCrit = Math.round((Number(p.statBuffs.critFlat) || 0) + (ev.petTotals.crit || 0));
    calc.bonusFinalCrit = 0;
    calc.dopedBonusAcc = ev.totals.dpHitFlat;
    calc.dopedBonusFinalCrit = ev.totals.dpFinalCrit;
    calc.hitBuffs = clone(p.doping.hitBuffs);
    calc.trustVal = p.doping.trustVal;
    var excavation = Boolean(p.inner.excavation || calc.hitBuffs.excavation);
    calc.hitBuffs.excavation = excavation;
    calc.bonuses = {
      excavation: excavation,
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
    if (p.groundId) {
      calc.selectedGroundId = p.groundId;
    }
    calc.equipped = equipped;
    calc.slotEnabled = slotEnabled;
    calc.slotExtras = slotExtras;
    calc.overrides = overrides;

    if (!o.calcObj) global.TWState.saveCalcState(calc);
    if (!o.silent) {
      ctx.callbacks.onToast("내 스펙을 #1 명중·크리티컬 계산기에 반영했습니다.", "success");
      ctx.callbacks.onOpenCalcTab("hit");
    }
    return calc;
  }

  function pushToDamageCalc(opts) {
    var o = opts || {};
    var b = o.preset ? null : getBuildState();
    var p = o.preset || b.presets[String(b.activePreset)];
    var ev = evaluateBuild(p);
    var calc = o.calcObj || global.TWState.getCalcState();
    if (!calc.damage || !calc.damage.presets) {
      calc.damage = { activePreset: 1, presets: { "1": global.TWState.createDefaultDamagePreset(), "2": global.TWState.createDefaultDamagePreset(), "3": global.TWState.createDefaultDamagePreset() } };
    }
    var key = String(calc.damage.activePreset || 1);
    var dp = global.TWState.createDefaultDamagePreset();
    dp.character = p.character;
    dp.calcType = p.calcType;
    dp.skillIdx = p.skillIdx;
    dp.skillPct = p.skillPct;
    dp.critPct = p.critPct;
    dp.hits = p.hits;
    dp.weaponAdd = p.weaponAdd;
    dp.etaLevel = p.etaLevel;
    dp.element = ev.totals.element;
    dp.innerCoeff = Math.round(ev.totals.innerCoeff || 0);
    dp.combo = Boolean(p.combo);
    dp.sienaDelayPct = [0, 2, 6, 12, 16].indexOf(Number(p.sienaDelayPct)) >= 0 ? Number(p.sienaDelayPct) : 0;
    dp.bossId = p.bossId;
    dp.stats = {
      primary: Math.round(ev.totals.charPrimaryStat),
      secondary: Math.round(ev.totals.charSecondaryStat),
      dex: Math.round(ev.effStats.DEX)
    };
    dp.passives = clone(p.passives);
    dp.party = clone(p.party);
    var pFinalOnly = Math.max(0, ev.buffLimits.final.raw - (Number(p.inner.coreFinalPct) || 0) - (ev.optTotals.finalPct || 0) - (Number(p.extra.final) || 0));
    dp.extra = {
      atk: Math.round((ev.mults.atkPct - (ev.buffLimits.passiveAndPartyAtk || 0)) * 100) / 100,
      series: Number(p.extra.series) || 0,
      add: Math.round(((Number(p.extra.add) || 0) + (ev.optTotals.addPct || 0) + (ev.optTotals.bossAddPct || 0)) * 100) / 100,
      siena: Number(p.extra.siena) || 0,
      crit: Math.round(((Number(p.extra.crit) || 0) + (ev.optTotals.critDmgPct || 0)) * 100) / 100,
      final: Math.round((ev.mults.finalPct - pFinalOnly) * 100) / 100,
      taken: Number(p.extra.taken) || 0,
      statRed: Number(p.extra.statRed) || 0
    };
    dp.flatDmgPerHit = Math.round(ev.totals.flatDmgPerHit || 0);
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
        abilS: Math.round(((sb.abilStats && sb.abilStats[km.sKey]) || 0) + ((sb.optStats && sb.optStats[km.sKey]) || 0)),
        sienaPct: Number(s.sienaPct) || 0
      };
    });
    var petP = Math.round(ev.petTotals.primaryStat || 0);
    if (petP !== 0) {
      var hostSlot = dp.slots["효과"] && dp.slots["효과"].enabled ? "효과" : "아티팩트";
      dp.slots[hostSlot].abilP = (dp.slots[hostSlot].abilP || 0) + petP;
    }

    calc.damage.presets[key] = dp;
    if (!o.calcObj) global.TWState.saveCalcState(calc);
    if (!o.silent) {
      ctx.callbacks.onToast("내 스펙을 #10 계수·대미지 계산기에 반영했습니다.", "success");
      ctx.callbacks.onOpenCalcTab("damage");
    }
    return calc;
  }

  var CALC_TYPE_TO_WEAPON_GROUP = {
    STAB: "stab",
    HACK: "hack",
    PHYSICAL_HYBRID: "phys_hybrid",
    MATK: "matk",
    MBLADE: "magic_hack",
    MR: "mr"
  };

  function syncAllCalculatorsSilent(opts) {
    if (ctx.isSyncing) return false;
    if (!global.TWState || !global.TWState.getCalcState || !global.TWState.saveCalcState) return false;
    ctx.isSyncing = true;
    try {
      var b = getBuildState();
      var p = b && b.presets && b.presets[String(b.activePreset)];
      // Evaluation may repair legacy event slots. Keep those repairs on the copy
      // while syncing calculators after a view-scoped edit.
      var preserveBuild = opts && opts.preserveBuild && p;
      if (preserveBuild) p = clone(p);
      var ev = p ? evaluateBuild(p) : null;
      var calc = global.TWState.getCalcState();

      // #1 Hit & Critical
      pushToHitCalc({ silent: true, calcObj: calc, preset: preserveBuild ? p : null });
      // #10 Damage & Coeff
      pushToDamageCalc({ silent: true, calcObj: calc, preset: preserveBuild ? p : null });

      if (p && ev) {
        var etaLv = parseEtaLevel(p.etaLevel, 0);
        var runeLv = Math.min(100, Math.max(1, Math.round(Number(p.runeLevel) || 1)));

        // #3 Eta material calculator
        if (!calc.eta || typeof calc.eta !== "object") calc.eta = { fromLv: 0, toLv: 100, sources: {} };
        calc.eta.fromLv = etaLv;
        if ((Number(calc.eta.toLv) || 0) <= etaLv) {
          calc.eta.toLv = Math.min(100, Math.max(etaLv + 1, 21));
        }

        // #6 Weapon enhancement damage calculator
        if (!calc.weapon || typeof calc.weapon !== "object") calc.weapon = { itemId: "", useMaxStats: true, groupKey: "mr", level: 12, stat1: 0, stat2: 0, myDamage: "" };
        calc.weapon.groupKey = CALC_TYPE_TO_WEAPON_GROUP[p.calcType] || calc.weapon.groupKey || "stab";
        var wpnSlot = p.slots && p.slots["무기"];
        if (wpnSlot && wpnSlot.enabled !== false && wpnSlot.itemId) {
          calc.weapon.itemId = wpnSlot.itemId;
          calc.weapon.level = Math.min(15, Math.max(0, Math.round(Number(wpnSlot.enhanceLevel) || 0)));
          calc.weapon.stat1 = Math.max(0, Math.round((Number(wpnSlot.baseP) || 0) + (Number(wpnSlot.enchP) || 0)));
          calc.weapon.stat2 = Math.max(0, Math.round((Number(wpnSlot.baseS) || 0) + (Number(wpnSlot.enchS) || 0)));
          calc.weapon.useMaxStats = wpnSlot.enchantMode !== "none";
        }
        if (Number(p.weaponAdd) > 0) {
          calc.weapon.myDamage = Math.round(Number(p.weaponAdd));
        }

        // #7 Hunting ground one-kill calculator (1:1 parity with ev.huntDamage)
        if (!calc.onekill || typeof calc.onekill !== "object") calc.onekill = { groundId: "siokahn", customHp: 24500000, mode: "damage", etaLevel: 0, manualDamage: 3000000, hits: 4, weaponAdd: 0, extras: {} };
        calc.onekill.mode = "damage";
        calc.onekill.etaLevel = etaLv;
        calc.onekill.weaponAdd = Math.max(0, Math.round(Number(p.weaponAdd) || 0));
        if (p.onekillGroundId) calc.onekill.groundId = p.onekillGroundId;
        var hdSync = ev.huntDamage || ev.damage;
        calc.onekill.hits = hdSync.hits;
        if (hdSync && Number(hdSync.cappedHit) > 0) {
          calc.onekill.manualDamage = Math.round(hdSync.cappedHit);
        }
        var sniperSync = Number(ev.mults.sniperAddPct) || 0;
        var etcAddSync = Math.max(0, Math.round(((Number(ev.mults.huntAddPct) || 0) - sniperSync) * 100) / 100);
        calc.onekill.extras = { stone: 0, fever: 0, undead: 0, title: 0, snipe: sniperSync, etc: etcAddSync };

        // #4 Exp & #5 Rare bidirectional sync from unified doping modal
        if (p.doping && typeof p.doping === "object") {
          if (!calc.expBuff || typeof calc.expBuff !== "object") calc.expBuff = { basePresetId: "", customBaseExp: 0, checked: {}, customRates: {} };
          if (!calc.rareBuff || typeof calc.rareBuff !== "object") calc.rareBuff = { checked: {}, customRates: {} };
          calc.expBuff.checked = clone(p.doping.expChecked || {});
          calc.expBuff.customRates = clone(p.doping.expCustom || {});
          calc.rareBuff.checked = clone(p.doping.rareChecked || {});
          calc.rareBuff.customRates = clone(p.doping.rareCustom || {});
        }

        // #11 Inner growth calculator
        if (calc.inner && typeof calc.inner === "object") {
          if (!calc.inner.eta || typeof calc.inner.eta !== "object") calc.inner.eta = { fromLv: 0, toLv: 41 };
          calc.inner.eta.fromLv = etaLv;
          if ((Number(calc.inner.eta.toLv) || 0) <= etaLv) {
            calc.inner.eta.toLv = Math.min(100, Math.max(etaLv + 1, 41));
          }
          if (!calc.inner.homework || typeof calc.inner.homework !== "object") calc.inner.homework = { runeFrom: 1, runeTo: 40, runeTp: true, crownOwned: 0, crownTarget: 5, emotionOwned: 0, emotionTarget: 60 };
          calc.inner.homework.runeFrom = runeLv;
          if ((Number(calc.inner.homework.runeTo) || 0) < runeLv) {
            calc.inner.homework.runeTo = Math.min(100, Math.max(runeLv, 40));
          }
          if (p.inner && p.inner.excavation && calc.inner.excavation && typeof calc.inner.excavation === "object") {
            calc.inner.excavation.statFrom = 140;
            calc.inner.excavation.accFrom = 140;
            calc.inner.excavation.critFrom = 140;
          }
        }
      }

      global.TWState.saveCalcState(calc);
    } finally {
      ctx.isSyncing = false;
    }
    return true;
  }

  function resolveTargetSlotForItem(item) {
    if (!item) return "무기";
    var isSub = item.isSubWeapon === true || (item.optionSlot === "손목" && item.slot === "무기");
    return isSub ? "손목" : (item.slot || "무기");
  }

  function clearBuildSlotItem(slotObj) {
    if (!slotObj) return;
    slotObj.itemId = "";
    slotObj.enhanceLevel = 0;
    slotObj.baseP = 0;
    slotObj.enchP = 0;
    slotObj.baseS = 0;
    slotObj.enchS = 0;
    slotObj.baseAcc = 0;
    slotObj.baseCrit = 0;
    slotObj.baseDef = 0;
    slotObj.baseMr = 0;
    slotObj.baseEva = 0;
  }

  function isItemEquipped(itemId) {
    if (!itemId) return false;
    var b = getBuildState();
    var p = b && b.presets && b.presets[String(b.activePreset)];
    if (!p || !p.slots) return false;
    for (var i = 0; i < SLOTS.length; i++) {
      var s = p.slots[SLOTS[i]];
      if (s && s.enabled !== false && s.itemId === itemId) return true;
    }
    return false;
  }

  function getEquippedCount() {
    var b = getBuildState();
    var p = b && b.presets && b.presets[String(b.activePreset)];
    if (!p || !p.slots) return 0;
    var count = 0;
    for (var i = 0; i < SLOTS.length; i++) {
      var s = p.slots[SLOTS[i]];
      if (s && s.enabled !== false && s.itemId) count++;
    }
    return count;
  }

  function toggleEquipItemFromDb(itemId) {
    var item = getItemById(itemId);
    if (!item) return false;
    var b = getBuildState();
    var p = b.presets[String(b.activePreset)];
    if (!p || !p.slots) return false;
    var targetSlot = resolveTargetSlotForItem(item);
    var slotObj = p.slots[targetSlot];
    if (!slotObj) return false;
    if (slotObj.enabled !== false && slotObj.itemId === item.id) {
      ctx.ui.prevEvalSnap = evaluateBuild(p);
      clearBuildSlotItem(slotObj);
      saveBuildState(b);
      ctx.view.render();
      ctx.callbacks.onToast("[" + targetSlot + "] " + item.name + " 장착 해제 (전체 연동 반영)", "warn");
      return false;
    }
    var d = getDmgData();
    var types = Array.isArray(d.calcTypes) ? d.calcTypes : [];
    var typeCfg = types.find(function (t) { return t.id === p.calcType; }) || types[0];
    ctx.ui.prevEvalSnap = evaluateBuild(p);
    slotObj.enabled = true;
    applyItemToBuildSlot(slotObj, item, typeCfg, item.defaultEnchantMode || "primary_max");
    saveBuildState(b);
    ctx.view.render();
    ctx.callbacks.onToast("[" + targetSlot + "] " + item.name + " 장착 완료 (계산기·어드바이저 자동 연동)", "success");
    return true;
  }

  function syncFromCalcEquip(slotKey, itemOrId) {
    if (ctx.isSyncing || (slotKey !== null && SLOTS.indexOf(slotKey) < 0)) return false;
    var state = global.TWState;
    var calc = slotKey === null ? state.getCalcState() : null;
    if (slotKey === null && (!calc || !calc.equipped)) return false;
    ctx.isSyncing = true;
    try {
      var b = getBuildState();
      var p = b.presets[String(b.activePreset)];
      if (!p || !p.slots) return false;
      var types = getDmgData().calcTypes || [];
      var typeCfg = types.find(function (t) { return t.id === p.calcType; }) || types[0];
      var slots = calc ? SLOTS : [slotKey];
      slots.forEach(function (key) {
        var slot = p.slots[key];
        if (!slot) return;
        var selection = calc ? calc.equipped[key] : itemOrId;
        if (selection == null || selection === "") {
          if (!calc || slot.itemId) clearBuildSlotItem(slot);
          return;
        }
        var item = getItemById(typeof selection === "string" ? selection : selection.id);
        if (!item || !typeCfg) return;
        slot.enabled = !calc || !calc.slotEnabled || calc.slotEnabled[key] !== false;
        if (!calc || slot.itemId !== item.id) {
          applyItemToBuildSlot(slot, item, typeCfg, item.defaultEnchantMode || "primary_max");
        }
      });
      state.saveBuildState(b);
      pushToDamageCalc({ silent: true });
      ctx.view.render();
    } finally {
      ctx.isSyncing = false;
    }
    return true;
  }

  /* ==========================================================================
   * 5-Color Limit Status · 1:1 Ingame Tooltip Check · Try-On Diff
   * ========================================================================== */
  var TIER_RANK_MAP = {
    "기타": 0,
    "칼라그": 1,
    "아카드": 2,
    "인퍼널": 3,
    "피타": 4,
    "왕국/공화국": 4,
    "이벤트/지원": 5,
    "아퀼루스": 5,
    "어비스": 6,
    "이클립스": 7,
    "세크리드": 8,
    "효과": 4,
    "아티팩트": 5,
    "베베정령": 5
  };

  function getItemTierRank(item) {
    if (!item) return 0;
    var name = String(item.name || "");
    var tier = String(item.tier || "기타");
    if (name.indexOf("改-세크리드") >= 0 || name.indexOf("에테리얼") >= 0 || name.indexOf("루나리아") >= 0) return 9;
    if (name.indexOf("세크리드") >= 0 || name.indexOf("시에나") >= 0) return 8;
    if (name.indexOf("이클립스") >= 0) return 7;
    if (name.indexOf("어비스") >= 0) return 6;
    if (name.indexOf("아퀼루스") >= 0) return 5;
    if (name.indexOf("인퍼널") >= 0) return 3;
    return TIER_RANK_MAP[tier] != null ? TIER_RANK_MAP[tier] : 0;
  }

  function isEventLikeItem(item) {
    if (!item) return false;
    return Boolean(item.isEvent === true || item.fixedSpec === true || String(item.name || "").indexOf("[E]") === 0);
  }

  function getItemMaxStatSafe(item, statKey) {
    if (!item) return null;
    var unv = Array.isArray(item.unverifiedMaxStats) ? item.unverifiedMaxStats : [];
    if (unv.indexOf(statKey) >= 0) return null;
    var base = item.baseStats && item.baseStats[statKey] != null ? Number(item.baseStats[statKey]) : 0;
    if (item.fixedSpec === true || item.isEvent === true) {
      if (item.maxStats && item.maxStats[statKey] != null && Number.isFinite(Number(item.maxStats[statKey]))) {
        return Math.max(base, Math.round(Number(item.maxStats[statKey])));
      }
      return Math.round(base);
    }
    if (item.maxStats && item.maxStats[statKey] != null && Number.isFinite(Number(item.maxStats[statKey]))) {
      return Math.max(base, Math.round(Number(item.maxStats[statKey])));
    }
    return null;
  }

  function getSlotLimitStatus(slotObj, item, typeCfg) {
    var s = slotObj || {};
    if (!item) {
      return {
        key: "empty",
        label: "미장착",
        shortLabel: "빈 슬롯",
        badgeCls: "limit-badge-empty",
        tooltip: "장비를 선택하세요",
        deficit: 0
      };
    }
    if (item.fixedSpec === true || item.isEvent === true) {
      return {
        key: "fixed",
        label: "[E] 고정 한계작",
        shortLabel: "[E] 고정",
        badgeCls: "limit-badge-fixed",
        tooltip: "지급 시 한계치 고정 · 진화/전이 불가",
        deficit: 0
      };
    }
    var pName = (typeCfg && typeCfg.primaryKey) || "찌르기";
    var sName = (typeCfg && typeCfg.secondaryKey) || "베기";
    var isHybrid = Boolean(typeCfg && (typeCfg.id === "PHYSICAL_HYBRID" || typeCfg.id === "MBLADE"));
    var maxP = getItemMaxStatSafe(item, pName);
    var maxS = isHybrid ? getItemMaxStatSafe(item, sName) : null;
    if (maxP === null || (isHybrid && maxS === null)) {
      return {
        key: "unverified",
        label: "한계치 미확인",
        shortLabel: "미확인",
        badgeCls: "limit-badge-unverified",
        tooltip: "공식 표에 한계치 미공개 — 인게임 확인 필요",
        deficit: 0
      };
    }
    var curP = (Number(s.baseP) || 0) + (Number(s.enchP) || 0);
    var deficitP = Math.max(0, maxP - curP);
    var deficitS = 0;
    if (isHybrid && maxS !== null) {
      var curS = (Number(s.baseS) || 0) + (Number(s.enchS) || 0);
      deficitS = Math.max(0, maxS - curS);
    }
    var deficit = deficitP + deficitS;
    if (deficit > 0) {
      return {
        key: "under",
        label: "한계 미달 (-" + deficit + ")",
        shortLabel: "미달 -" + deficit,
        badgeCls: "limit-badge-under",
        tooltip: "주스탯 한계치까지 " + deficit + " 부족 (현재 " + curP + " / 한계 " + maxP + (isHybrid ? ", 부 " + ((Number(s.baseS) || 0) + (Number(s.enchS) || 0)) + "/" + maxS : "") + ")",
        deficit: deficit
      };
    }
    var auxKeys = ["명중", "크리티컬", "물리방어", "마법방어", "회피"];
    var auxAllMax = true;
    var hasAuxCap = false;
    for (var i = 0; i < auxKeys.length; i++) {
      var ak = auxKeys[i];
      var bAux = (item.baseStats && Number(item.baseStats[ak])) || 0;
      var mAux = getItemMaxStatSafe(item, ak);
      if (mAux !== null && mAux > bAux) {
        hasAuxCap = true;
        var curAux = ak === "명중" ? (Number(s.baseAcc) || 0)
          : (ak === "크리티컬" ? (Number(s.baseCrit) || 0)
          : (ak === "물리방어" ? (Number(s.baseDef) || 0)
          : (ak === "마법방어" ? (Number(s.baseMr) || 0)
          : (Number(s.baseEva) || 0))));
        if (curAux < mAux) {
          auxAllMax = false;
          break;
        }
      }
    }
    var isAllMode = s.enchantMode === "all_max" || s.enchantMode === "full_max";
    if (isAllMode || (hasAuxCap && auxAllMax)) {
      return {
        key: "all_max",
        label: "올 한계 MAX",
        shortLabel: "올 MAX",
        badgeCls: "limit-badge-all",
        tooltip: "모든 스탯이 인챈트 한계치(MAX)입니다",
        deficit: 0
      };
    }
    return {
      key: "primary_max",
      label: "주스탯 한계 MAX",
      shortLabel: "MAX",
      badgeCls: "limit-badge-primary",
      tooltip: "주스탯 인챈트 한계치(MAX) 완료",
      deficit: 0
    };
  }

  function sumSlotAbilityStat(slotObj, statKey) {
    var total = 0;
    var abArr = slotObj && Array.isArray(slotObj.abilities) ? slotObj.abilities : [];
    for (var i = 0; i < abArr.length; i++) {
      var abSlot = abArr[i];
      if (!abSlot || !abSlot.id) continue;
      var ab = getAbilityById(abSlot.id);
      if (!ab) continue;
      if (Array.isArray(ab.parsedBase) && ab.parsedBase.length > 0) {
        for (var bi = 0; bi < ab.parsedBase.length; bi++) {
          var eff = ab.parsedBase[bi];
          if (eff && (eff.stat === statKey || eff.stat === "allStats" || eff.stat === "올스탯")) {
            total += Number(eff.max) || 0;
          }
        }
      } else if (ab.stats && typeof ab.stats === "object") {
        total += (Number(ab.stats[statKey]) || 0) + (Number(ab.stats["올스탯"]) || 0) + (Number(ab.stats.allStats) || 0);
      }
      var addIdx = Number(abSlot.addIdx);
      if (addIdx >= 0 && Array.isArray(ab.parsedAdd) && ab.parsedAdd[addIdx]) {
        var ae = ab.parsedAdd[addIdx];
        if (ae && (ae.stat === statKey || ae.stat === "allStats" || ae.stat === "올스탯")) {
          total += Number(abSlot.addVal) > 0 ? Number(abSlot.addVal) : (Number(ae.max) || 0);
        }
      }
    }
    return Math.round(total);
  }

  function buildIngameTooltipCheck(slotObj, item, typeCfg) {
    var s = slotObj || {};
    var tc = typeCfg || { id: "STAB", primaryKey: "찌르기", secondaryKey: "베기" };
    var km = getTypeStatKeys(tc.id);
    var baseP = Math.round(Number(s.baseP) || 0);
    var enchP = Math.round(Number(s.enchP) || 0);
    var polP = s.polished ? 10 : 0;
    var abilP = sumSlotAbilityStat(s, km.pKey);
    var dispName = tc.primaryKey;
    var dispBase = baseP;
    var dispEnch = enchP;
    var dispAbil = abilP;
    var dispPol = polP;
    var dispKeyName = tc.primaryKey;

    // Armor pieces (로브/메일/아머/슈츠 등) with 0 primary attack stat: show dominant defense/evasion stat instead of "0 (+0)"
    if (baseP === 0 && enchP === 0 && item) {
      var defCandidates = [
        { key: "마법방어", stat: "mr", val: Math.round(Number(s.baseMr) || (item.baseStats && Number(item.baseStats["마법방어"])) || 0) },
        { key: "물리방어", stat: "def", val: Math.round(Number(s.baseDef) || (item.baseStats && Number(item.baseStats["물리방어"])) || 0) },
        { key: "회피", stat: "eva", val: Math.round(Number(s.baseEva) || (item.baseStats && Number(item.baseStats["회피"])) || 0) }
      ].sort(function (a, b) { return b.val - a.val; });
      if (defCandidates[0] && defCandidates[0].val > 0) {
        dispName = defCandidates[0].key;
        dispKeyName = defCandidates[0].key;
        dispBase = Math.round((item.baseStats && Number(item.baseStats[dispName])) || defCandidates[0].val);
        dispEnch = Math.max(0, defCandidates[0].val - dispBase);
        dispAbil = sumSlotAbilityStat(s, defCandidates[0].stat);
        dispPol = 0;
      }
    }

    var yellowPlus = dispEnch + dispAbil + dispPol;
    var total = dispBase + yellowPlus;
    var limitTag = "";
    if (item) {
      if (item.fixedSpec === true || item.isEvent === true) {
        limitTag = "고정 MAX";
      } else {
        var maxP = getItemMaxStatSafe(item, dispKeyName);
        if (maxP === null) limitTag = "미확인";
        else if (dispBase + dispEnch >= maxP) limitTag = "한계 MAX";
        else limitTag = "한계 -" + (maxP - (dispBase + dispEnch));
      }
    }
    var parts = ["기본 " + dispBase, "인챈트 +" + dispEnch + (limitTag ? " (" + limitTag + ")" : "")];
    if (dispAbil > 0) parts.push("어빌리티 +" + dispAbil);
    if (dispPol > 0) parts.push("연마/광택 +" + dispPol);
    var text = "인게임 표기 예상: " + dispName + " " + total + " (+" + yellowPlus + ") = " + parts.join(" + ");
    return {
      statName: dispName,
      total: total,
      yellowPlus: yellowPlus,
      baseP: dispBase,
      enchP: dispEnch,
      abilP: dispAbil,
      polP: dispPol,
      limitTag: limitTag,
      text: text
    };
  }

  function getBossTargetsForTryOn() {
    if (global.TWAdvisorEngine && typeof global.TWAdvisorEngine.getData === "function") {
      var ad = global.TWAdvisorEngine.getData();
      if (ad && Array.isArray(ad.targets) && ad.targets.length > 0) return ad.targets;
    }
    var fb = global.TW_FALLBACK_DATA && global.TW_FALLBACK_DATA.advisorTargets;
    return (fb && Array.isArray(fb.targets)) ? fb.targets : [];
  }

  function computeTryOnDiff(beforeEv, afterEv, beforeEtaLv, afterEtaLv, hudMode) {
    var useHunt = hudMode === "hunting" || hudMode === "hunt";
    var bD = (useHunt && beforeEv.huntDamage) ? beforeEv.huntDamage : beforeEv.damage;
    var aD = (useHunt && afterEv.huntDamage) ? afterEv.huntDamage : afterEv.damage;
    var bDmg = Math.max(1, (bD && bD.totalSkillDmg) || 1);
    var aDmg = (aD && aD.totalSkillDmg) || 0;
    var bRaw = Math.max(1, (bD && bD.rawTotalSkillDmg) || 1);
    var aRaw = (aD && aD.rawTotalSkillDmg) || 0;
    var deltaRawDmgPct = ((aRaw - bRaw) / bRaw) * 100;
    var deltaDispDmgPct = ((aDmg - bDmg) / bDmg) * 100;
    var deltaDmgPct = deltaDispDmgPct;
    var isCapLocked = Boolean(bD && aD && bD.isCapped && aD.isCapped && Math.abs(deltaDispDmgPct) < 0.05);
    var isUnpiercedLocked = Boolean(bD && aD && bD.netCoeff <= 1 && aD.netCoeff <= 1 && Math.abs(deltaDispDmgPct) < 0.05);
    var deltaAcc = Math.round(afterEv.totals.acc || 0) - Math.round(beforeEv.totals.acc || 0);
    var deltaCrit = Math.round(afterEv.totals.crit || 0) - Math.round(beforeEv.totals.crit || 0);
    var deltaCoeff = Math.round(afterEv.totals.totalCoeff || 0) - Math.round(beforeEv.totals.totalCoeff || 0);
    var bEta = parseEtaLevel(beforeEtaLv, 0);
    var aEta = parseEtaLevel(afterEtaLv, bEta);

    var targets = getBossTargetsForTryOn();
    var cutTransitions = [];
    for (var i = 0; i < targets.length; i++) {
      var t = targets[i];
      if (!t || !t.name) continue;
      var reqAcc = Number(t.acc) || 0;
      var reqCrit = Number(t.crit) || 0;
      var reqEta = Number(t.etaMin) || 0;
      var bOk = (beforeEv.totals.acc >= reqAcc) && (beforeEv.totals.crit >= reqCrit) && (bEta >= reqEta);
      var aOk = (afterEv.totals.acc >= reqAcc) && (afterEv.totals.crit >= reqCrit) && (aEta >= reqEta);
      if (!bOk && aOk) {
        cutTransitions.push({ id: t.id, name: t.name, dir: "unlock", text: t.name + " 진입 가능!" });
      } else if (bOk && !aOk) {
        cutTransitions.push({ id: t.id, name: t.name, dir: "lock", text: t.name + " 미달 전환" });
      }
    }

    var capWarnings = [];
    var bLim = (beforeEv.buffLimits && beforeEv.buffLimits.all) || [];
    var aLim = (afterEv.buffLimits && afterEv.buffLimits.all) || [];
    for (var li = 0; li < aLim.length; li++) {
      var al = aLim[li];
      var bl = bLim.find(function (x) { return x.id === al.id; });
      var bOver = bl ? (Number(bl.over) || 0) : 0;
      var aOver = Number(al.over) || 0;
      if (aOver > 0 && aOver > bOver) {
        capWarnings.push({ level: "warn", text: "⚠ " + al.label + " 상한 초과 (+" + aOver + "% 낭비)" });
      }
    }
    var bRes = Number(beforeEv.totals.dmgResPct) || 0;
    var aRes = Number(afterEv.totals.dmgResPct) || 0;
    if (aRes < bRes) {
      capWarnings.push({ level: "danger", text: "⚠ 피해 저항 " + fmtSigned(aRes - bRes, "%") + " 하락" });
    }
    var bMit = (beforeEv.buffLimits && beforeEv.buffLimits.dmgMitigation) ? Number(beforeEv.buffLimits.dmgMitigation.eff) || 0 : 0;
    var aMit = (afterEv.buffLimits && afterEv.buffLimits.dmgMitigation) ? Number(afterEv.buffLimits.dmgMitigation.eff) || 0 : 0;
    if (aMit < bMit) {
      capWarnings.push({ level: "danger", text: "⚠ 피해 완화 " + fmtSigned(aMit - bMit, "%") + " 하락" });
    }

    return {
      beforeDmg: bDmg,
      afterDmg: aDmg,
      beforeRawDmg: bRaw,
      afterRawDmg: aRaw,
      deltaDmgPct: deltaDmgPct,
      deltaRawDmgPct: deltaRawDmgPct,
      deltaDispDmgPct: deltaDispDmgPct,
      isCapLocked: isCapLocked,
      isUnpiercedLocked: isUnpiercedLocked,
      deltaAcc: deltaAcc,
      deltaCrit: deltaCrit,
      deltaCoeff: deltaCoeff,
      cutTransitions: cutTransitions,
      capWarnings: capWarnings
    };
  }

  var BOSS_TO_CUTLINE_MAP = {
    eclipse_6: "eclipse_6",
    siokahn_odin: { id: "siokahn_odin", name: "시오칸하임 오딘", accCut: 1700, critCut: 3300 },
    apeteria_normal: "apeteria_normal",
    eclipse_raid: "apeteria_hard",
    apeteria_hard: "apeteria_hard",
    joy_normal: "joy_sorrow_normal",
    joy_hard: "joy_sorrow_hard"
  };

  function resolveBossCutline(bossObj, cutlineChecks, totalAcc, totalCrit) {
    if (bossObj && Number(bossObj.acc) > 0) {
      var accCut = Number(bossObj.acc) || 0;
      var critCut = Number(bossObj.crit) || 0;
      return {
        id: bossObj.id,
        name: bossObj.name,
        accCut: accCut,
        critCut: critCut,
        etaMin: Number(bossObj.etaMin) || 0,
        accOk: totalAcc >= accCut,
        critOk: totalCrit >= critCut,
        accGap: totalAcc - accCut,
        critGap: totalCrit - critCut
      };
    }
    var bossId = typeof bossObj === "string" ? bossObj : (bossObj && bossObj.id);
    var list = Array.isArray(cutlineChecks) ? cutlineChecks : [];
    var mapped = BOSS_TO_CUTLINE_MAP[bossId];
    if (mapped && typeof mapped === "object") {
      return {
        id: mapped.id,
        name: mapped.name,
        accCut: mapped.accCut,
        critCut: mapped.critCut,
        etaMin: 0,
        accOk: totalAcc >= mapped.accCut,
        critOk: totalCrit >= mapped.critCut,
        accGap: totalAcc - mapped.accCut,
        critGap: totalCrit - mapped.critCut
      };
    }
    var targetId = typeof mapped === "string" ? mapped : bossId;
    var found = list.find(function (c) { return c.id === targetId; });
    if (found) return found;
    return list[0] || null;
  }

  function resolveHuntingGround(groundId) {
    if (!groundId) return null;
    var grounds = (getHitData().huntingGrounds || []);
    return grounds.find(function (g) { return g && g.id === groundId; }) || null;
  }

  function hasDamageModel(m) {
    return m.entityType === "mob"
      ? Boolean(m.onekillGroundId)
      : Boolean(m.calcDamageBossId) && (!m.cuts || m.cuts.effDef !== null);
  }

  function hasPureStatOverCap(stats) {
    return STAT_META.some(function (stat) { return Number(stats[stat.key]) > 310; });
  }

  function applyDopingPreset(p, presetKey) {
    var doping = ensureDopingObj(p);
    if (!p.battleBuffs) p.battleBuffs = {};
    if (presetKey === "none") {
      doping.hitBuffs = {};
      if (p.inner) p.inner.excavation = false;
      p.battleBuffs = {};
      doping.expChecked = {};
      doping.rareChecked = {};
      return "노도핑 적용 완료 (모든 도핑 0개 초기화)";
    }
    if (presetKey === "basic") {
      doping.hitBuffs = {
        bless: true, club: true, runeDex: true, runeHit: true,
        trust: true, twAuraMult: true
      };
      doping.trustVal = Math.max(20, Number(doping.trustVal) || 30);
      p.battleBuffs = {
        bb_illum: true, bb_kai_awake: true, bb_club_p: true, bb_explore: true, bb_tw_aura: true
      };
      return "기본 도핑 적용 완료 (명중·스탯 + 전투 기본)";
    }
    if (presetKey === "boss_full") {
      doping.hitBuffs = {
        isabelBless: true, clubS: true, petS: true, runeDex: true, runeHit: true,
        insightXL: true, trust: true, samijin: true,
        isabelStatSpecial: true, isabelHitSpecial: true, isabelCritSpecial: true,
        crown: true, card: true, twAuraMult: true, abilityMult: true, excavation: true
      };
      doping.trustVal = 34;
      if (p.inner) p.inner.excavation = true;
      p.battleBuffs = {
        bb_snowman: true, bb_isabel_dmg: true, bb_isabel_elixir: true, bb_illum: true,
        bb_attend: true, bb_ham: true, bb_kai_awake: true, bb_tw_aura: true
      };
      return "보스 풀도핑 적용 완료 (이자벨 50% · 일반 30% 상한 자동 맞춤)";
    }
    if (presetKey === "auto_min") {
      var targetId = (p.hudMode === "hunting" || p.hudMode === "hunt") ? (p.groundId || p.bossId) : p.bossId;
      var rec = (global.TWAdvisorEngine && typeof global.TWAdvisorEngine.recommendBuffsForTarget === "function")
        ? global.TWAdvisorEngine.recommendBuffsForTarget(targetId)
        : null;
      var added = [];
      if (rec && Array.isArray(rec.buffs) && rec.buffs.length > 0) {
        rec.buffs.forEach(function (bf) {
          var hid = bf.hitBuffId === "twSpirit" ? "twAuraMult" : bf.hitBuffId;
          if (hid) {
            doping.hitBuffs[hid] = true;
            if (hid === "excavation" && p.inner) p.inner.excavation = true;
            if (hid === "trust") doping.trustVal = 34;
            if (hid === "insightXL") { delete doping.hitBuffs.insight; delete doping.hitBuffs.agility; delete doping.hitBuffs.agilityXL; }
            if (DUAL_HIT_TO_BB[hid]) p.battleBuffs[DUAL_HIT_TO_BB[hid]] = true;
            added.push(bf.name);
          }
        });
        return "목표 컷 최소 도핑 " + added.length + "종 자동 선택" + (rec.solvableByBuffsOnly ? " (컷 달성 가능)" : " (추가 장비/내실 보완 필요)");
      }
      var order = ["excavation", "runeHit", "crown", "isabelHitSpecial", "trust", "samijin", "insightXL", "isabelBless", "clubS", "twAuraMult", "abilityMult"];
      var evNow = evaluateBuild(p);
      var abNow = evNow.activeBoss;
      var cut = resolveBossCutline(abNow, evNow.cutlineChecks, evNow.totals.acc, evNow.totals.crit);
      var needAcc = (p.hudMode === "hunting" || p.hudMode === "hunt")
        ? ((resolveHuntingGround(p.groundId) || {}).maxAcc || 0)
        : (cut ? cut.accCut : 0);
      for (var i = 0; i < order.length; i++) {
        evNow = evaluateBuild(p);
        if (evNow.totals.acc >= needAcc) break;
        var id = order[i];
        if (!doping.hitBuffs[id]) {
          doping.hitBuffs[id] = true;
          if (id === "excavation" && p.inner) p.inner.excavation = true;
          if (id === "insightXL") { delete doping.hitBuffs.insight; delete doping.hitBuffs.agility; delete doping.hitBuffs.agilityXL; }
          if (DUAL_HIT_TO_BB[id]) p.battleBuffs[DUAL_HIT_TO_BB[id]] = true;
          added.push(id);
        }
      }
      return added.length > 0 ? ("부족 명중 보완 도핑 " + added.length + "종 자동 추가") : "이미 목표 명중 컷을 달성했습니다.";
    }
    return "";
  }

  function buildSpecDiagMetrics(p, ev) {
    var ig = (p && p.ingameCheck) || { open: false, mr: 0, def: 0, acc: 0, eva: 0 };
    var metrics = [
      { key: "mr", label: "마법 방어 (장착)", ingame: Number(ig.mr) || 0, tool: Math.round(ev.totals.equipOnlyMr || 0), breakdown: SLOTS.map(function (sk) { var b0 = ev.slotBreakdown[sk]; return b0 && b0.enabled && b0.mr > 0 ? (sk + " " + Math.round(b0.mr)) : ""; }).filter(Boolean).join(" · ") },
      { key: "def", label: "물리 방어 (장착)", ingame: Number(ig.def) || 0, tool: Math.round(ev.totals.equipOnlyDef || 0), breakdown: SLOTS.map(function (sk) { var b0 = ev.slotBreakdown[sk]; return b0 && b0.enabled && b0.def > 0 ? (sk + " " + Math.round(b0.def)) : ""; }).filter(Boolean).join(" · ") },
      { key: "acc", label: "명중 보정 (장착+내실)", ingame: Number(ig.acc) || 0, tool: Math.round(ev.totals.equipOnlyAcc || 0), breakdown: "장비/어빌/펫 " + fmtNum(ev.totals.equipTotalAcc) + " + 내실 " + fmtNum(ev.totals.innerAcc) + (Number(p.statBuffs.accFlat) ? (" + 추가 " + fmtNum(p.statBuffs.accFlat)) : "") },
      { key: "eva", label: "회피 보정 (장착)", ingame: Number(ig.eva) || 0, tool: Math.round(ev.totals.equipOnlyEva || 0), breakdown: SLOTS.map(function (sk) { var b0 = ev.slotBreakdown[sk]; return b0 && b0.enabled && b0.eva > 0 ? (sk + " " + Math.round(b0.eva)) : ""; }).filter(Boolean).join(" · ") }
    ];
    var accDiff = (Number(ig.acc) || 0) > 0 ? ((Number(ig.acc) || 0) - Math.round(ev.totals.equipOnlyAcc || 0)) : 0;
    var mismatchCnt = metrics.filter(function (dm) { return dm.ingame > 0 && dm.ingame !== dm.tool; }).length;
    return {
      metrics: metrics,
      accDiff: accDiff,
      mismatchCnt: mismatchCnt,
      summaryText: mismatchCnt > 0 ? ("오차 " + mismatchCnt + "건") : "4항목 대조"
    };
  }

  function applySupportAquilusSet() {
    var b = getBuildState();
    var p = b.presets[String(b.activePreset)];
    var d = getDmgData();
    var types = Array.isArray(d.calcTypes) ? d.calcTypes : [];
    var typeCfg = types.find(function (t) { return t.id === p.calcType; }) || types[0];
    if (!p || !typeCfg) return { applied: 0, slots: [] };

    ctx.ui.prevEvalSnap = evaluateBuild(p);
    var equippedSlots = [];
    var equipOrder = ["무기", "갑옷", "손목", "투구", "머리", "몸", "손", "다리"];
    for (var i = 0; i < equipOrder.length; i++) {
      var sk = equipOrder[i];
      var compat = getItemsForSlot(sk, p, true);
      var evCandidates = compat.filter(function (it) { return it && String(it.name || "").indexOf("[E] 眞-아퀼루스") === 0; });
      if (evCandidates.length === 0) continue;
      var prefSubs = (global.TWCharRules && typeof global.TWCharRules.getPreferredSubTypes === "function" && (sk === "손목" || sk === "갑옷"))
        ? global.TWCharRules.getPreferredSubTypes(p.character, p.calcType, sk)
        : [];
      var evItem = null;
      if (prefSubs.length > 0) {
        evCandidates.sort(function (a, b) {
          var ia = prefSubs.indexOf(String(a.subType || ""));
          var ib = prefSubs.indexOf(String(b.subType || ""));
          var ra = ia >= 0 ? ia : 99;
          var rb = ib >= 0 ? ib : 99;
          if (ra !== rb) return ra - rb;
          var sa = ((a.baseStats && Number(a.baseStats[typeCfg.primaryKey])) || 0) + ((a.baseStats && Number(a.baseStats["명중"])) || 0);
          var sb = ((b.baseStats && Number(b.baseStats[typeCfg.primaryKey])) || 0) + ((b.baseStats && Number(b.baseStats["명중"])) || 0);
          return sb - sa;
        });
      } else if (evCandidates.length > 1) {
        evCandidates.sort(function (a, b) {
          var sa = ((a.baseStats && Number(a.baseStats[typeCfg.primaryKey])) || 0) + ((a.baseStats && Number(a.baseStats["명중"])) || 0);
          var sb = ((b.baseStats && Number(b.baseStats[typeCfg.primaryKey])) || 0) + ((b.baseStats && Number(b.baseStats["명중"])) || 0);
          return sb - sa;
        });
      }
      evItem = evCandidates[0];
      p.slots[sk].enabled = true;
      // Clear previous slot item & options before fresh preset apply
      p.slots[sk].itemId = "";
      p.slots[sk].abilities = [{ id: "", addIdx: -1, addVal: 0 }, { id: "", addIdx: -1, addVal: 0 }];
      p.slots[sk].options = [{ id: "", val: 0 }, { id: "", val: 0 }, { id: "", val: 0 }];
      applyItemToBuildSlot(p.slots[sk], evItem, typeCfg, evItem.defaultEnchantMode || "primary_max");
      equippedSlots.push(sk);
    }

    // Artifact: [E] 스테이블 아카드 오브 디펜시오 (지원)
    var artItem = getItemById("ev_stable_akard_defensio");
    if (artItem) {
      p.slots["아티팩트"].enabled = true;
      applyItemToBuildSlot(p.slots["아티팩트"], artItem, typeCfg, artItem.defaultEnchantMode || "none");
      equippedSlots.push("아티팩트");
    }

    // Auto-fill secondary (上) ability on weapon, legendary on helm & head
    function fillAbilityIfEmpty(slotKey, abIdx, abId) {
      var s = p.slots[slotKey];
      var ab = getAbilityById(abId);
      if (!s || !ab) return;
      if (!Array.isArray(s.abilities)) s.abilities = [{ id: "", addIdx: -1, addVal: 0 }, { id: "", addIdx: -1, addVal: 0 }];
      if (s.abilities[abIdx] && s.abilities[abIdx].id) return;
      var a0 = (ab.parsedAdd && ab.parsedAdd[0]) ? ab.parsedAdd[0].max : 0;
      s.abilities[abIdx] = { id: ab.id, addIdx: (ab.parsedAdd && ab.parsedAdd.length ? 0 : -1), addVal: a0 };
    }

    var subAbByType = {
      STAB: "ab_상_매서운_칼날",
      HACK: "ab_상_예리한_칼날",
      PHYSICAL_HYBRID: "ab_상_예리한_칼날",
      MBLADE: "ab_상_예리한_칼날",
      MATK: "ab_상_마력_증폭",
      MR: "ab_상_백마법_증폭"
    };
    fillAbilityIfEmpty("무기", 1, subAbByType[p.calcType] || "ab_상_매서운_칼날");
    fillAbilityIfEmpty("투구", 0, "ab_전설_스킬공격력");
    fillAbilityIfEmpty("머리", 0, "ab_전설_속성룬석");

    // Recompute weapon +10 bonus add damage if available
    var wSlot = p.slots["무기"];
    if (wSlot && wSlot.itemId && global.TWCalcPhaseA && global.TWCalcPhaseA.calculateWeapon) {
      var wP = (Number(wSlot.baseP) || 0) + (Number(wSlot.enchP) || 0);
      var wS = (Number(wSlot.baseS) || 0) + (Number(wSlot.enchS) || 0);
      var grpMap = { STAB: "stab", HACK: "hack", PHYSICAL_HYBRID: "phys_hybrid", MBLADE: "magic_hack", MATK: "matk", MR: "mr" };
      var estRes = global.TWCalcPhaseA.calculateWeapon({
        weapon: { groupKey: grpMap[p.calcType] || "stab", level: Number(wSlot.enhanceLevel) || 10, stat1: wP, stat2: wS, myDamage: "" }
      });
      if (estRes && (estRes.expectedDamage || estRes.fixedDamage) > 0) {
        p.weaponAdd = Math.round(estRes.expectedDamage || estRes.fixedDamage);
      }
    }

    saveBuildState(b);
    ctx.view.render();
    ctx.callbacks.onToast(p.character + " 지원 아퀼 풀세트(" + equippedSlots.length + "부위 · 어빌 · 부옵 3줄) 장착 완료!", "success");
    return { applied: equippedSlots.length, slots: equippedSlots };
  }

  ctx.engine = {
    SLOTS: SLOTS,
    STAT_META: STAT_META,
    CHAR_EQUIP_RULES: CHAR_EQUIP_RULES,
    ARTIFACT_TYPE_RULES: ARTIFACT_TYPE_RULES,
    BATTLE_BUFF_ITEMS: BATTLE_BUFF_ITEMS,
    DUAL_HIT_TO_BB: DUAL_HIT_TO_BB,
    DUAL_BB_TO_HIT: DUAL_BB_TO_HIT,
    BUFF_CAPS: BUFF_CAPS,
    PET_SKILLS: PET_SKILLS,
    PET_PRESETS: PET_PRESETS,
    isHuntingMode: isHuntingMode,
    getActiveDamageObj: getActiveDamageObj,
    ENCHANT_MODES: ENCHANT_MODES,
    ENCHANT_PRESET_KEYS: ENCHANT_PRESET_KEYS,
    HAZARD_TAG_META: HAZARD_TAG_META,
    getMonstersData: getMonstersData,
    getMonsterById: getMonsterById,
    resolveSelectedMonster: resolveSelectedMonster,
    selectTargetMonster: selectTargetMonster,
    updateWeaponAddForPreview: updateWeaponAddForPreview,
    evaluateMonsterChecks: evaluateMonsterChecks,
    syncTargetMonsterFromLegacyFields: syncTargetMonsterFromLegacyFields,
    esc: esc,
    clone: clone,
    fmtNum: fmtNum,
    fmtSigned: fmtSigned,
    getDmgData: getDmgData,
    getHitData: getHitData,
    normalizeBuffDataShape: normalizeBuffDataShape,
    getBuffData: getBuffData,
    ensureDopingObj: ensureDopingObj,
    getAllHitBuffs: getAllHitBuffs,
    parseEtaLevel: parseEtaLevel,
    getBuildState: getBuildState,
    saveBuildState: saveBuildState,
    getItemById: getItemById,
    getAbilityById: getAbilityById,
    getSlotOptions: getSlotOptions,
    getOptionById: getOptionById,
    getItemsForSlot: getItemsForSlot,
    getSlotStyleMismatch: getSlotStyleMismatch,
    getIncompatibleSlots: getIncompatibleSlots,
    isAbilityAllowedForSlot: isAbilityAllowedForSlot,
    getOptionsForSlot: getOptionsForSlot,
    getAbilityGroups: getAbilityGroups,
    parseOptionMeta: parseOptionMeta,
    getTypeStatKeys: getTypeStatKeys,
    applyItemToBuildSlot: applyItemToBuildSlot,
    getItemLimitHint: getItemLimitHint,
    evaluateBuild: evaluateBuild,
    pushToHitCalc: pushToHitCalc,
    pushToDamageCalc: pushToDamageCalc,
    syncAllCalculatorsSilent: syncAllCalculatorsSilent,
    isItemEquipped: isItemEquipped,
    getEquippedCount: getEquippedCount,
    toggleEquipItemFromDb: toggleEquipItemFromDb,
    syncFromCalcEquip: syncFromCalcEquip,
    getItemTierRank: getItemTierRank,
    isEventLikeItem: isEventLikeItem,
    getSlotLimitStatus: getSlotLimitStatus,
    buildIngameTooltipCheck: buildIngameTooltipCheck,
    computeTryOnDiff: computeTryOnDiff,
    resolveBossCutline: resolveBossCutline,
    resolveHuntingGround: resolveHuntingGround,
    hasDamageModel: hasDamageModel,
    hasPureStatOverCap: hasPureStatOverCap,
    applyDopingPreset: applyDopingPreset,
    buildSpecDiagMetrics: buildSpecDiagMetrics,
    applySupportAquilusSet: applySupportAquilusSet
  };
})(window);
