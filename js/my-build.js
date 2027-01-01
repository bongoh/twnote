/* TalesWeaver DB - My Character Build Storage (7 Stats + Job-Filtered 10 Slots + Abilities + Options + Pet Presets + Battle Buff Limits)
 * and Ability / Equipment / Option Efficiency Comparator.
 * Build-free plain global script (window.TWBuild) compatible with file:// and static hosting.
 */
(function (global) {
  "use strict";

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

  var SUB_TABS = [
    { key: "loadout", label: "⚔️ 통합 스펙 세팅" },
    { key: "compare", label: "⚖️ 세팅 비교 (P1 vs P2/P3)" }
  ];

  var DRAWER_STORAGE_KEY = "tw_mb_drawer_open";

  function loadInitialDrawerOpen() {
    try {
      var saved = global.localStorage && global.localStorage.getItem(DRAWER_STORAGE_KEY);
      if (saved === "1" || saved === "true") return true;
      if (saved === "0" || saved === "false") return false;
    } catch (_) {}
    var w = typeof global.innerWidth === "number" ? global.innerWidth : 1600;
    return w >= 1440;
  }

  function persistDrawerOpen(val) {
    try {
      if (global.localStorage) {
        global.localStorage.setItem(DRAWER_STORAGE_KEY, val ? "1" : "0");
      }
    } catch (_) {}
  }

  function syncDrawerBodyLock() {
    if (!global.document || !global.document.body || !global.document.body.classList) return;
    var w = typeof global.innerWidth === "number" ? global.innerWidth : 1600;
    var isOverlay = w <= 1439;
    var lockLeft = Boolean(_ui.sideDrawerOpen && isOverlay && getActiveSubTab() !== "compare");
    var lockRight = Boolean(_ui.slotDrawer && _ui.slotDrawer.open && w <= 768);
    var lockModal = Boolean(_ui.specModal && _ui.specModal.open && w <= 768);
    global.document.body.classList.toggle("mb-drawer-lock", lockLeft || lockRight || lockModal);
  }

  // Runtime UI-only state (never persisted in localStorage except drawer toggle key)
  var _ui = {
    wsTab: "loadout",
    sideDrawerOpen: loadInitialDrawerOpen(),
    sideAcc: {
      char: true,
      stats: true
    },
    tobe: {
      slots: {},
      costBySlot: {}
    },
    slotDrawer: {
      open: false,
      mode: "tobe",
      slot: "무기"
    },
    equipLayout: "grid",
    selectedSlot: "무기",
    highlightUnderLimit: false,
    previewMode: false,
    keepExtOnTryOn: true,
    prevEvalSnap: null,
    dopingModal: { open: false, tab: "hit", baseDmg: 0, baseRawDmg: 0, baseAcc: 0, baseCrit: 0 },
    breakdownModal: { open: false, tab: "hit" },
    specModal: { open: false, tab: "pet_inner" },
    matrixFilter: { q: "", kind: "all", groupId: "all", status: "all" },
    tryOn: {
      active: false,
      slot: "",
      label: "",
      costNote: "",
      costEok: 0,
      itemId: "",
      enchantMode: "primary_max",
      virtualPreset: null
    }
  };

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

  var COMPARE_MODES = [
    { key: "ability", label: "어빌리티 교체 순위" },
    { key: "equipment", label: "장비 교체 순위" },
    { key: "option", label: "부가옵션 교체 순위" }
  ];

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

  var _items = [];
  var _abilities = [];
  var _options = [];
  var _dmgData = null;
  var _hitData = null;
  var _buffData = null;
  var _onekillData = null;
  var _farmingData = null;
  var _monstersData = null;
  var _questsData = null;
  var _bound = false;
  var _tabsBound = false;
  var _escBound = false;
  var _isSyncing = false;
  var _callbacks = {
    onSubTabChange: function () {},
    onOpenCalcTab: function () {},
    onBuildChange: function () {},
    onToast: function () {},
    onOpenBossGuide: function () {},
    onJumpToQuest: function () {}
  };

  var HAZARD_TAG_META = {
    reflect: { label: "🪞 반사·딜중지", cls: "is-reflect" },
    instakill: { label: "☠ 즉사 주의", cls: "is-instakill" },
    puzzle: { label: "🧩 패턴 파훼", cls: "is-qte" },
    prep: { label: "🎒 사전 준비", cls: "is-gimmick" },
    spec_wall: { label: "🧱 스펙 벽", cls: "is-shield" }
  };

  function getMonstersData() {
    if (_monstersData && Array.isArray(_monstersData.monsters)) return _monstersData;
    var fb = global.TW_FALLBACK_DATA && global.TW_FALLBACK_DATA.monsters;
    if (fb && Array.isArray(fb.monsters)) return fb;
    return { version: "", groups: [], monsters: [] };
  }

  function getQuestsList() {
    if (Array.isArray(_questsData) && _questsData.length) return _questsData;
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

  function getCompletedQuestSet() {
    var set = {};
    var prof = global.TWState && typeof global.TWState.getActiveProfile === "function" ? global.TWState.getActiveProfile() : null;
    if (prof) {
      var lists = [prof.completedIds, prof.achievedIds];
      for (var li = 0; li < lists.length; li++) {
        var arr = lists[li];
        if (!Array.isArray(arr)) continue;
        for (var j = 0; j < arr.length; j++) {
          if (arr[j]) set[String(arr[j])] = true;
        }
      }
    }
    return set;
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

  function selectTargetMonster(monsterId, fromCalculator) {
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
      saveBuildState(b);
    }
    render();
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

    var doneSet = getCompletedQuestSet();
    var questItems = (Array.isArray(reqs.reqQuests) ? reqs.reqQuests : []).map(function (qid) {
      return { id: qid, name: getQuestNameById(qid), done: Boolean(doneSet[qid]) };
    });
    var allQuestsDone = questItems.every(function (q) { return q.done; });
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
        allDone: allQuestsDone && eta.tier !== "red" && runeOk && (!coreReq || Number((p.inner || {}).coreSum) >= coreReq),
        quests: questItems,
        etaReq: etaReq,
        etaOk: eta.tier !== "red",
        runeReq: runeReq,
        runeOk: runeOk,
        coreReq: coreReq
      }
    };
  }

  function tierToPillHtml(chk, overrideText) {
    if (!chk) return '<span class="mb-pill is-neutral">기믹/장비 기준</span>';
    var cls = chk.tier === "green" ? "is-ok" : (chk.tier === "yellow" ? "is-warn" : (chk.tier === "red" ? "is-bad" : "is-neutral"));
    var icon = chk.tier === "green" ? "🟢 " : (chk.tier === "yellow" ? "🟡 " : (chk.tier === "red" ? "🔴 " : ""));
    return '<span class="mb-pill ' + cls + '">' + icon + esc(overrideText || chk.label || "기믹/장비 기준") + "</span>";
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

  function encodeRelPath(rel) {
    return String(rel || "").split("/").map(encodeURIComponent).join("/");
  }

  function safeAssetSrc(icon) {
    if (!icon || typeof icon !== "string") return "";
    if (global.TWAsset && typeof global.TWAsset.resolveImageUrl === "function") {
      return global.TWAsset.resolveImageUrl(icon);
    }
    var trimmed = icon.trim().replace(/^\/+/, "");
    if (!trimmed || trimmed.indexOf("..") >= 0 || /^https?:/i.test(trimmed) || /^javascript:/i.test(trimmed)) return "";
    return "./assets/images/" + encodeRelPath(trimmed);
  }

  function renderThumb(icon, fallbackText, cls) {
    var src = safeAssetSrc(icon);
    var c = cls || "mb-thumb";
    if (!src) return '<span class="' + c + ' is-fb" aria-hidden="true">' + esc(fallbackText || "◇") + "</span>";
    return (
      '<span class="' + c + '" aria-hidden="true">' +
        '<img src="' + esc(src) + '" alt="" class="mb-thumb-img" loading="lazy" decoding="async" />' +
        '<span class="mb-thumb-fb">' + esc(fallbackText || "◇") + "</span>" +
      "</span>"
    );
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
    if (_dmgData && typeof _dmgData === "object") return ensureCalcTypesWithMblade(_dmgData);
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
    if (_hitData && Array.isArray(_hitData.dexBuffs) && _hitData.dexBuffs.length > 0) return _hitData;
    var fb = global.TW_FALLBACK_DATA && global.TW_FALLBACK_DATA.calcHit;
    if (fb && Array.isArray(fb.dexBuffs) && fb.dexBuffs.length > 0) return fb;
    if (_hitData && typeof _hitData === "object") return _hitData;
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
    var norm = normalizeBuffDataShape(_buffData);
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
    var src = (_onekillData && _onekillData.onekill) || (global.TW_FALLBACK_DATA && global.TW_FALLBACK_DATA.calcPhaseB && global.TW_FALLBACK_DATA.calcPhaseB.onekill);
    var list = (src && Array.isArray(src.grounds)) ? src.grounds : [];
    return list.filter(function (g) { return g && !g.isCustom && Number(g.hp) > 0; });
  }

  function getWeeklyElsoCapForEta(etaLv) {
    var safeEta = parseEtaLevel(etaLv, 0);
    var cfg = (_farmingData && _farmingData.elsoCaps) || (global.TW_FALLBACK_DATA && global.TW_FALLBACK_DATA.calcFarming && global.TW_FALLBACK_DATA.calcFarming.elsoCaps);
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

  function renderDopingIcon(opts) {
    var o = opts || {};
    var tone = o.tone || "hit";
    var badge = o.badge || "•";
    var src = "";
    if (o.iconPath) {
      src = safeAssetSrc(o.iconPath);
    }
    if (!src && o.iconKey && global.TW_CALC_ICONS && typeof global.TW_CALC_ICONS === "object" && global.TW_CALC_ICONS[o.iconKey]) {
      src = safeAssetSrc(global.TW_CALC_ICONS[o.iconKey]);
    }
    if (!src) {
      return '<span class="mb-doping-icon is-fb is-' + esc(tone) + '" aria-hidden="true"><span class="mb-doping-icon-fb">' + esc(badge) + "</span></span>";
    }
    return (
      '<span class="mb-doping-icon has-img is-' + esc(tone) + '" aria-hidden="true">' +
        '<img src="' + esc(src) + '" alt="" class="mb-doping-icon-img" loading="lazy" decoding="async" />' +
        '<span class="mb-doping-icon-fb">' + esc(badge) + "</span>" +
      "</span>"
    );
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
        } else if (b.id === "isabelFixed") {
          extra.group = "isabelStat";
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
    if (!(opts && opts.skipSync) && !_isSyncing) {
      syncAllCalculatorsSilent();
      if (typeof _callbacks.onBuildChange === "function") {
        _callbacks.onBuildChange();
      }
    }
    return saved;
  }

  function getActiveSubTab() {
    var b = getBuildState();
    return b.activeSubTab === "compare" ? "compare" : "loadout";
  }

  function getActiveWorkspaceTab() {
    var b = getBuildState();
    return b.activeSubTab === "compare" ? "compare" : "loadout";
  }

  function isSideDrawerOpen() {
    return Boolean(_ui.sideDrawerOpen);
  }

  function setSideDrawerOpen(nextOpen, options) {
    var o = options || {};
    _ui.sideDrawerOpen = Boolean(nextOpen);
    persistDrawerOpen(_ui.sideDrawerOpen);
    syncDrawerBodyLock();
    if (!o.skipRender) render();
    return _ui.sideDrawerOpen;
  }

  function scrollToSideAccordion(id) {
    if (!global.document || typeof global.document.getElementById !== "function") return;
    var el = global.document.getElementById(id);
    if (el && typeof el.scrollIntoView === "function") {
      try { el.scrollIntoView({ behavior: "smooth", block: "nearest" }); } catch (_) {}
    }
  }

  function setWorkspaceTab(wsKey, options) {
    var b = getBuildState();
    var scrollId = "";
    if (wsKey === "compare") {
      _ui.wsTab = "compare";
      b.activeSubTab = "compare";
    } else if (wsKey === "stats" || wsKey === "spec") {
      _ui.wsTab = "loadout";
      b.activeSubTab = "loadout";
      _ui.sideDrawerOpen = true;
      _ui.sideAcc.char = true;
      _ui.sideAcc.stats = true;
      persistDrawerOpen(true);
      scrollId = "mbSideAccStats";
    } else if (wsKey === "buffs" || wsKey === "doping") {
      _ui.wsTab = "loadout";
      b.activeSubTab = "loadout";
      _ui.sideDrawerOpen = true;
      _ui.specModal = { open: true, tab: "passive_cap" };
      persistDrawerOpen(true);
    } else if (wsKey === "loadout" || wsKey === "equip") {
      _ui.wsTab = "loadout";
      b.activeSubTab = "loadout";
    } else {
      return false;
    }
    syncDrawerBodyLock();
    saveBuildState(b, { skipSync: true });
    render();
    if (scrollId) {
      scrollToSideAccordion(scrollId);
    }
    if (!options || !options.silent) {
      _callbacks.onSubTabChange(b.activeSubTab);
    }
    return true;
  }

  function setActiveSubTab(tabKey, options) {
    return setWorkspaceTab(tabKey, options);
  }

  function selectSlot(slotKey) {
    if (SLOTS.indexOf(slotKey) < 0) return false;
    _ui.selectedSlot = slotKey;
    render();
    return true;
  }

  function getItemById(id) {
    if (!id) return null;
    for (var i = 0; i < _items.length; i++) {
      if (_items[i] && _items[i].id === id) return _items[i];
    }
    return null;
  }

  function getAbilityById(id) {
    if (!id) return null;
    for (var i = 0; i < _abilities.length; i++) {
      if (_abilities[i] && _abilities[i].id === id) return _abilities[i];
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
    for (var i = 0; i < _options.length; i++) {
      if (_options[i] && _options[i].id === id) return _options[i];
    }
    return null;
  }

  // 직업·계열별 장착 가능 아이템 필터링
  function getItemsForSlot(slotKey, preset, filterByJob) {
    var baseList = _items.filter(function (it) {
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
    var sourceItems = _items.length > 0
      ? _items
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
    for (var i = 0; i < _options.length; i++) {
      var op = _options[i];
      if (!op) continue;
      if (op.slot === optSlot) primary.push(op);
      else if (op.slot === "공통") common.push(op);
    }
    return primary.concat(common);
  }

  function getAbilityGroups() {
    var seen = {};
    var out = ["전체"];
    _abilities.forEach(function (ab) {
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
        var defAbObj = _abilities.find(function (a) { return a.id === defAbId; });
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
    var totalCoeff = equipCoeff + statCoeff;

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
   * Efficiency Ranking Simulators (Abilities / Equipment / Bonus Options)
   * ========================================================================== */

  function collectCutChanges(baseEval, nextEval) {
    var cutChanges = [];
    for (var c = 0; c < baseEval.cutlineChecks.length; c++) {
      var bc = baseEval.cutlineChecks[c];
      var nc = nextEval.cutlineChecks[c];
      if (!bc.accOk && nc.accOk) cutChanges.push(nc.name + " 명중 달성");
      if (bc.accOk && !nc.accOk) cutChanges.push(nc.name + " 명중 하락");
      if (!bc.critOk && nc.critOk) cutChanges.push(nc.name + " 크리 달성");
      if (bc.critOk && !nc.critOk) cutChanges.push(nc.name + " 크리 하락");
    }
    return cutChanges;
  }

  function calcSurvScore(baseEval, nextEval) {
    return (
      (nextEval.totals.dmgResPct - baseEval.totals.dmgResPct) * 1000 +
      (nextEval.totals.hp - baseEval.totals.hp) * 0.1 +
      (nextEval.totals.def - baseEval.totals.def) * 5 +
      (nextEval.totals.mr - baseEval.totals.mr) * 5 +
      (nextEval.totals.eva - baseEval.totals.eva) * 4
    );
  }

  function sortRankRows(rows, sortBy) {
    rows.sort(function (a, b) {
      if (sortBy === "acc") return (b.accDelta - a.accDelta) || (b.dmgPctDelta - a.dmgPctDelta);
      if (sortBy === "crit") return (b.critDelta - a.critDelta) || (b.dmgPctDelta - a.dmgPctDelta);
      if (sortBy === "surv") return (b.survScore - a.survScore) || (b.dmgPctDelta - a.dmgPctDelta);
      return (b.dmgPctDelta - a.dmgPctDelta) || (b.accDelta - a.accDelta);
    });
  }

  function pickAddIdxForMode(ab, mode, basePreset) {
    var pAdd = ab && Array.isArray(ab.parsedAdd) ? ab.parsedAdd : [];
    if (mode === "none" || pAdd.length === 0) return { addIdx: -1, addVal: 0, label: "기본 효과만" };
    if (mode === "maxStat") {
      var km = getTypeStatKeys(basePreset.calcType);
      var bestS = -1, bestVal = -1;
      for (var i = 0; i < pAdd.length; i++) {
        if (pAdd[i].stat === km.pKey && pAdd[i].max > bestVal) {
          bestVal = pAdd[i].max; bestS = i;
        }
      }
      if (bestS >= 0) return { addIdx: bestS, addVal: pAdd[bestS].max, label: pAdd[bestS].raw };
      return { addIdx: 0, addVal: pAdd[0].max, label: pAdd[0].raw };
    }
    if (mode === "bestAcc") {
      var bestA = -1, bestAVal = -1;
      for (var j = 0; j < pAdd.length; j++) {
        if (pAdd[j].stat === "acc" && pAdd[j].max > bestAVal) {
          bestAVal = pAdd[j].max; bestA = j;
        }
      }
      if (bestA >= 0) return { addIdx: bestA, addVal: pAdd[bestA].max, label: pAdd[bestA].raw };
      return { addIdx: -1, addVal: 0, label: "기본 효과만" };
    }
    return null;
  }

  function rankAbilitiesForSlot(preset, slotKey, slotIdx, options) {
    var opts = options || {};
    var addMode = opts.addMode || "bestDmg";
    var groupFilter = opts.groupFilter || "전체";
    var sortBy = opts.sortBy || "dmgPct";

    var baseEval = evaluateBuild(preset);
    var baseRaw = Math.max(1, baseEval.damage.rawTotalSkillDmg);
    var curAbSlot = preset.slots && preset.slots[slotKey] && Array.isArray(preset.slots[slotKey].abilities)
      ? preset.slots[slotKey].abilities[slotIdx]
      : { id: "", addIdx: -1, addVal: 0 };

    var otherAbSlot = preset.slots && preset.slots[slotKey] && Array.isArray(preset.slots[slotKey].abilities)
      ? preset.slots[slotKey].abilities[slotIdx === 0 ? 1 : 0]
      : null;
    var otherAbId = (otherAbSlot && otherAbSlot.id) || "";

    var candidates = _abilities.filter(function (ab) {
      if (!ab) return false;
      if (!isAbilityAllowedForSlot(ab, slotKey)) return false;
      if (otherAbId && ab.id === otherAbId) return false;
      if (groupFilter !== "전체" && ab.group !== groupFilter) return false;
      return true;
    });

    var rows = candidates.map(function (ab) {
      var sim = clone(preset);
      var targetSlot = sim.slots[slotKey];
      targetSlot.enabled = true;
      if (!Array.isArray(targetSlot.abilities)) targetSlot.abilities = [{ id: "", addIdx: -1, addVal: 0 }, { id: "", addIdx: -1, addVal: 0 }];

      var chosen = pickAddIdxForMode(ab, addMode, preset);
      var bestEval = null;
      if (chosen) {
        targetSlot.abilities[slotIdx] = { id: ab.id, addIdx: chosen.addIdx, addVal: chosen.addVal };
        bestEval = evaluateBuild(sim);
      } else {
        var bestRaw = -1;
        var pAdd = Array.isArray(ab.parsedAdd) ? ab.parsedAdd : [];
        targetSlot.abilities[slotIdx] = { id: ab.id, addIdx: -1, addVal: 0 };
        var eNone = evaluateBuild(sim);
        bestEval = eNone;
        bestRaw = eNone.damage.rawTotalSkillDmg;
        chosen = { addIdx: -1, addVal: 0, label: "기본 효과만" };
        for (var i = 0; i < pAdd.length; i++) {
          targetSlot.abilities[slotIdx] = { id: ab.id, addIdx: i, addVal: pAdd[i].max };
          var ei = evaluateBuild(sim);
          if (ei.damage.rawTotalSkillDmg > bestRaw) {
            bestRaw = ei.damage.rawTotalSkillDmg;
            bestEval = ei;
            chosen = { addIdx: i, addVal: pAdd[i].max, label: pAdd[i].raw };
          }
        }
      }

      var rawDelta = bestEval.damage.rawTotalSkillDmg - baseEval.damage.rawTotalSkillDmg;
      return {
        ability: ab,
        isCurrent: Boolean(curAbSlot && curAbSlot.id === ab.id),
        addIdx: chosen.addIdx,
        addVal: chosen.addVal,
        addLabel: chosen.label,
        dmgPctDelta: (rawDelta / baseRaw) * 100,
        rawDelta: rawDelta,
        coeffDelta: bestEval.totals.totalCoeff - baseEval.totals.totalCoeff,
        accDelta: bestEval.totals.acc - baseEval.totals.acc,
        critDelta: bestEval.totals.crit - baseEval.totals.crit,
        hpDelta: bestEval.totals.hp - baseEval.totals.hp,
        defDelta: bestEval.totals.def - baseEval.totals.def,
        mrDelta: bestEval.totals.mr - baseEval.totals.mr,
        dmgResDelta: bestEval.totals.dmgResPct - baseEval.totals.dmgResPct,
        survScore: calcSurvScore(baseEval, bestEval),
        isCappedAfter: bestEval.damage.isCapped,
        cutChanges: collectCutChanges(baseEval, bestEval)
      };
    });

    sortRankRows(rows, sortBy);
    return { baseEval: baseEval, rows: rows };
  }

  function rankItemsForSlot(preset, slotKey, filterByJob, sortBy, enchantMode) {
    var baseEval = evaluateBuild(preset);
    var baseRaw = Math.max(1, baseEval.damage.rawTotalSkillDmg);
    var d = getDmgData();
    var types = Array.isArray(d.calcTypes) ? d.calcTypes : [];
    var typeCfg = types.find(function (t) { return t.id === preset.calcType; }) || types[0];
    var curItemId = (preset.slots && preset.slots[slotKey] && preset.slots[slotKey].itemId) || "";
    var targetMode = ENCHANT_PRESET_KEYS.indexOf(enchantMode) >= 0 ? enchantMode : "primary_max";
    var candidates = getItemsForSlot(slotKey, preset, filterByJob !== false);

    var rows = candidates.map(function (it) {
      var sim = clone(preset);
      var targetSlot = sim.slots[slotKey];
      targetSlot.enabled = true;
      // Preserve abilities, option, polish, sienaPct; replace only equipment stats at targetMode
      applyItemToBuildSlot(targetSlot, it, typeCfg, targetMode);
      var ev = evaluateBuild(sim);
      var rawDelta = ev.damage.rawTotalSkillDmg - baseEval.damage.rawTotalSkillDmg;
      return {
        item: it,
        enchantMode: targetMode,
        isCurrent: it.id === curItemId,
        dmgPctDelta: (rawDelta / baseRaw) * 100,
        rawDelta: rawDelta,
        coeffDelta: ev.totals.totalCoeff - baseEval.totals.totalCoeff,
        accDelta: ev.totals.acc - baseEval.totals.acc,
        critDelta: ev.totals.crit - baseEval.totals.crit,
        defDelta: ev.totals.def - baseEval.totals.def,
        mrDelta: ev.totals.mr - baseEval.totals.mr,
        evaDelta: ev.totals.eva - baseEval.totals.eva,
        survScore: calcSurvScore(baseEval, ev),
        isCappedAfter: ev.damage.isCapped,
        cutChanges: collectCutChanges(baseEval, ev)
      };
    });

    sortRankRows(rows, sortBy || "dmgPct");
    return { baseEval: baseEval, rows: rows, enchantMode: targetMode };
  }

  function compareEnchantStagesForSlot(preset, slotKey) {
    var s = preset && preset.slots && preset.slots[slotKey];
    if (!s || !s.itemId) return [];
    var item = getItemById(s.itemId);
    if (!item) return [];
    var d = getDmgData();
    var types = Array.isArray(d.calcTypes) ? d.calcTypes : [];
    var typeCfg = types.find(function (t) { return t.id === preset.calcType; }) || types[0];
    var baseEval = evaluateBuild(preset);
    var baseRaw = Math.max(1, baseEval.damage.rawTotalSkillDmg);

    return ENCHANT_PRESET_KEYS.map(function (mk) {
      var meta = ENCHANT_MODES.find(function (m) { return m.key === mk; }) || { key: mk, label: mk, shortLabel: mk };
      var sim = clone(preset);
      sim.slots[slotKey].enabled = true;
      applyItemToBuildSlot(sim.slots[slotKey], item, typeCfg, mk);
      var ev = evaluateBuild(sim);
      var rawDelta = ev.damage.rawTotalSkillDmg - baseEval.damage.rawTotalSkillDmg;
      return {
        key: mk,
        label: meta.label,
        shortLabel: meta.shortLabel,
        isCurrent: s.enchantMode === mk,
        dmgPctDelta: (rawDelta / baseRaw) * 100,
        coeffDelta: ev.totals.totalCoeff - baseEval.totals.totalCoeff,
        accDelta: ev.totals.acc - baseEval.totals.acc,
        critDelta: ev.totals.crit - baseEval.totals.crit
      };
    });
  }

  function rankOptionsForSlot(preset, slotKey, sortBy, optIdx) {
    var oIdx = [0, 1, 2].indexOf(Number(optIdx)) >= 0 ? Number(optIdx) : 0;
    var baseEval = evaluateBuild(preset);
    var baseRaw = Math.max(1, baseEval.damage.rawTotalSkillDmg);
    var curSlot = preset.slots && preset.slots[slotKey];
    var curArr = getSlotOptions(curSlot);
    var curOptId = (curArr[oIdx] && curArr[oIdx].id) || "";
    var candidates = getOptionsForSlot(slotKey);

    var rows = candidates.map(function (op) {
      var sim = clone(preset);
      var targetSlot = sim.slots[slotKey];
      targetSlot.enabled = true;
      var pm = parseOptionMeta(op);
      var simOpts = getSlotOptions(targetSlot);
      simOpts[oIdx] = { id: op.id, val: pm.max };
      targetSlot.optionId = simOpts[0].id;
      targetSlot.optionVal = simOpts[0].val;
      var ev = evaluateBuild(sim);
      var rawDelta = ev.damage.rawTotalSkillDmg - baseEval.damage.rawTotalSkillDmg;
      return {
        option: op,
        maxVal: pm.max,
        unit: pm.unit,
        isCurrent: op.id === curOptId,
        dmgPctDelta: (rawDelta / baseRaw) * 100,
        rawDelta: rawDelta,
        coeffDelta: ev.totals.totalCoeff - baseEval.totals.totalCoeff,
        accDelta: ev.totals.acc - baseEval.totals.acc,
        critDelta: ev.totals.crit - baseEval.totals.crit,
        hpDelta: ev.totals.hp - baseEval.totals.hp,
        defDelta: ev.totals.def - baseEval.totals.def,
        mrDelta: ev.totals.mr - baseEval.totals.mr,
        dmgResDelta: ev.totals.dmgResPct - baseEval.totals.dmgResPct,
        survScore: calcSurvScore(baseEval, ev),
        isCappedAfter: ev.damage.isCapped,
        cutChanges: collectCutChanges(baseEval, ev)
      };
    });

    sortRankRows(rows, sortBy || "dmgPct");
    return { baseEval: baseEval, rows: rows };
  }

  /* ==========================================================================
   * One-Click Sync to #1 Hit & #10 Damage Calculators
   * ========================================================================== */

  function pushToHitCalc(opts) {
    var o = opts || {};
    var b = getBuildState();
    var p = b.presets[String(b.activePreset)];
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
      _callbacks.onToast("내 스펙을 #1 명중·크리티컬 계산기에 반영했습니다.", "success");
      _callbacks.onOpenCalcTab("hit");
    }
    return calc;
  }

  function pushToDamageCalc(opts) {
    var o = opts || {};
    var b = getBuildState();
    var p = b.presets[String(b.activePreset)];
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
      _callbacks.onToast("내 스펙을 #10 계수·대미지 계산기에 반영했습니다.", "success");
      _callbacks.onOpenCalcTab("damage");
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

  function syncAllCalculatorsSilent() {
    if (_isSyncing) return false;
    if (!global.TWState || !global.TWState.getCalcState || !global.TWState.saveCalcState) return false;
    _isSyncing = true;
    try {
      var b = getBuildState();
      var p = b && b.presets && b.presets[String(b.activePreset)];
      var ev = p ? evaluateBuild(p) : null;
      var calc = global.TWState.getCalcState();

      // #1 Hit & Critical
      pushToHitCalc({ silent: true, calcObj: calc });
      // #10 Damage & Coeff
      pushToDamageCalc({ silent: true, calcObj: calc });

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
      _isSyncing = false;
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
      _ui.prevEvalSnap = evaluateBuild(p);
      clearBuildSlotItem(slotObj);
      saveBuildState(b);
      render();
      _callbacks.onToast("[" + targetSlot + "] " + item.name + " 장착 해제 (전체 연동 반영)", "warn");
      return false;
    }
    var d = getDmgData();
    var types = Array.isArray(d.calcTypes) ? d.calcTypes : [];
    var typeCfg = types.find(function (t) { return t.id === p.calcType; }) || types[0];
    _ui.prevEvalSnap = evaluateBuild(p);
    slotObj.enabled = true;
    applyItemToBuildSlot(slotObj, item, typeCfg, item.defaultEnchantMode || "primary_max");
    saveBuildState(b);
    render();
    _callbacks.onToast("[" + targetSlot + "] " + item.name + " 장착 완료 (계산기·어드바이저 자동 연동)", "success");
    return true;
  }

  function syncFromCalcEquip(slotKey, itemId) {
    if (_isSyncing) return false;
    if (SLOTS.indexOf(slotKey) < 0) return false;
    _isSyncing = true;
    try {
      var b = getBuildState();
      var p = b.presets[String(b.activePreset)];
      if (!p || !p.slots || !p.slots[slotKey]) return false;
      var slotObj = p.slots[slotKey];
      var item = itemId ? getItemById(itemId) : null;
      if (item) {
        var d = getDmgData();
        var types = Array.isArray(d.calcTypes) ? d.calcTypes : [];
        var typeCfg = types.find(function (t) { return t.id === p.calcType; }) || types[0];
        slotObj.enabled = true;
        applyItemToBuildSlot(slotObj, item, typeCfg, item.defaultEnchantMode || "primary_max");
      } else {
        clearBuildSlotItem(slotObj);
      }
      if (global.TWState && global.TWState.saveBuildState) {
        global.TWState.saveBuildState(b);
      }
      pushToDamageCalc({ silent: true });
      render();
    } finally {
      _isSyncing = false;
    }
    return true;
  }

  /* ==========================================================================
   * 5-Color Limit Status · 1:1 Ingame Tooltip Check · Try-On · Slot TOP 3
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
        cutTransitions.push({ id: t.id, name: t.name, dir: "unlock", text: "🔓 " + t.name + " 진입 가능!" });
      } else if (bOk && !aOk) {
        cutTransitions.push({ id: t.id, name: t.name, dir: "lock", text: "🔒 " + t.name + " 미달 전환" });
      }
    }

    var capWarnings = [];
    var bLim = (beforeEv.buffLimits && beforeEv.buffLimits.all) || [];
    var aLim = (afterEv.buffLimits && afterEv.buffLimits.all) || [];
    for (var li = 0; li < aLim.length; li++) {
      var al = aLim[li];
      var bl = bLim.find(function (x) { return x.key === al.key; });
      var bOver = bl ? (Number(bl.over) || 0) : 0;
      var aOver = Number(al.over) || 0;
      if (aOver > 0 && aOver > bOver) {
        capWarnings.push({ level: "warn", text: "⚠️ " + al.label + " 상한 초과 (+" + aOver + "% 낭비)" });
      }
    }
    var bRes = Number(beforeEv.totals.dmgResPct) || 0;
    var aRes = Number(afterEv.totals.dmgResPct) || 0;
    if (aRes < bRes) {
      capWarnings.push({ level: "danger", text: "🛡 피해 저항 " + fmtSigned(aRes - bRes, "%") + " 하락" });
    }
    var bMit = (beforeEv.buffLimits && beforeEv.buffLimits.dmgMitigation) ? Number(beforeEv.buffLimits.dmgMitigation.eff) || 0 : 0;
    var aMit = (afterEv.buffLimits && afterEv.buffLimits.dmgMitigation) ? Number(afterEv.buffLimits.dmgMitigation.eff) || 0 : 0;
    if (aMit < bMit) {
      capWarnings.push({ level: "danger", text: "🛡 피해 완화 " + fmtSigned(aMit - bMit, "%") + " 하락" });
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

  function isSlotDifferent(a, b) {
    if (!a && !b) return false;
    if (!a || !b) return true;
    var keys = ["itemId", "enabled", "polished", "enhanceLevel", "enchantMode", "baseP", "enchP", "baseS", "enchS", "baseAcc", "baseCrit", "baseDef", "baseMr", "baseEva", "sienaPct"];
    for (var i = 0; i < keys.length; i++) {
      var k = keys[i];
      if (String(a[k] == null ? "" : a[k]) !== String(b[k] == null ? "" : b[k])) return true;
    }
    var abA = JSON.stringify(a.abilities || []);
    var abB = JSON.stringify(b.abilities || []);
    if (abA !== abB) return true;
    var opA = JSON.stringify(getSlotOptions(a));
    var opB = JSON.stringify(getSlotOptions(b));
    return opA !== opB;
  }

  function getToBeChangedKeys(preset) {
    var p = preset;
    if (!p) {
      var b = getBuildState();
      p = b && b.presets && b.presets[String(b.activePreset)];
    }
    if (!p || !p.slots) return [];
    var out = [];
    for (var i = 0; i < SLOTS.length; i++) {
      var sk = SLOTS[i];
      var tb = _ui.tobe.slots[sk];
      if (tb && isSlotDifferent(p.slots[sk], tb)) out.push(sk);
    }
    return out;
  }

  function buildToBePreset(p) {
    var changed = getToBeChangedKeys(p);
    if (!changed.length) return null;
    var sim = clone(p);
    for (var i = 0; i < changed.length; i++) {
      var sk = changed[i];
      sim.slots[sk] = clone(_ui.tobe.slots[sk]);
    }
    if (changed.indexOf("무기") >= 0 && global.TWCalcPhaseA && global.TWCalcPhaseA.calculateWeapon) {
      var ws = sim.slots["무기"];
      if (ws && ws.itemId) {
        var grpMap = { STAB: "stab", HACK: "hack", PHYSICAL_HYBRID: "phys_hybrid", MBLADE: "magic_hack", MATK: "matk", MR: "mr" };
        var est = global.TWCalcPhaseA.calculateWeapon({
          weapon: {
            groupKey: grpMap[sim.calcType] || "stab",
            level: Number(ws.enhanceLevel) || 0,
            stat1: (Number(ws.baseP) || 0) + (Number(ws.enchP) || 0),
            stat2: (Number(ws.baseS) || 0) + (Number(ws.enchS) || 0),
            myDamage: ""
          }
        });
        if (est && (est.expectedDamage || est.fixedDamage) > 0) {
          sim.weaponAdd = Math.round(est.expectedDamage || est.fixedDamage);
        }
      }
    }
    return sim;
  }

  function getToBeTotalCostEok(p) {
    var changed = getToBeChangedKeys(p);
    var sum = 0;
    for (var i = 0; i < changed.length; i++) {
      var sk = changed[i];
      if (typeof _ui.tobe.costBySlot[sk] === "number" && Number.isFinite(_ui.tobe.costBySlot[sk])) {
        sum += Math.max(0, _ui.tobe.costBySlot[sk]);
      } else {
        var tbIt = _ui.tobe.slots[sk] && getItemById(_ui.tobe.slots[sk].itemId);
        var asIt = p.slots[sk] && getItemById(p.slots[sk].itemId);
        if (tbIt && (!asIt || tbIt.id !== asIt.id)) {
          sum += estimateItemCostEok(sk, tbIt);
        } else if (tbIt && _ui.tobe.slots[sk].enchantMode !== (p.slots[sk] && p.slots[sk].enchantMode)) {
          sum += 1.5;
        }
      }
    }
    return Math.round(sum * 10) / 10;
  }

  function computeSlotMarginalPct(p, baseEv, sk) {
    var tb = _ui.tobe.slots[sk];
    if (!tb) return { dmgPct: 0, rawDmgPct: 0, coeffPct: 0, deltaCoeff: 0, deltaPrim: 0, isCapLocked: false, isUnpiercedLocked: false };
    var simOne = clone(p);
    simOne.slots[sk] = clone(tb);
    var evOne = evaluateBuild(simOne);
    var useHunt = isHuntingMode(p);
    var bD = (useHunt && baseEv.huntDamage) ? baseEv.huntDamage : baseEv.damage;
    var aD = (useHunt && evOne.huntDamage) ? evOne.huntDamage : evOne.damage;
    var baseCoeff = Math.max(1, (baseEv.totals && baseEv.totals.totalCoeff) || 1);
    var coeffPct = (((evOne.totals.totalCoeff || 0) - (baseEv.totals.totalCoeff || 0)) / baseCoeff) * 100;
    var bDisp = Math.max(1, (bD && bD.totalSkillDmg) || 1);
    var dmgPct = (((aD.totalSkillDmg || 0) - (bD.totalSkillDmg || 0)) / bDisp) * 100;
    var bRaw = Math.max(1, (bD && bD.rawTotalSkillDmg) || 1);
    var rawDmgPct = (((aD.rawTotalSkillDmg || 0) - (bD.rawTotalSkillDmg || 0)) / bRaw) * 100;
    var isCapLocked = Boolean(bD && aD && bD.isCapped && aD.isCapped && Math.abs(dmgPct) < 0.05);
    var isUnpiercedLocked = Boolean(bD && aD && bD.netCoeff <= 1 && aD.netCoeff <= 1 && Math.abs(dmgPct) < 0.05);
    return {
      dmgPct: dmgPct,
      rawDmgPct: rawDmgPct,
      coeffPct: coeffPct,
      deltaCoeff: Math.round(evOne.totals.totalCoeff || 0) - Math.round(baseEv.totals.totalCoeff || 0),
      deltaPrim: Math.round(evOne.totals.equipP || 0) - Math.round(baseEv.totals.equipP || 0),
      isCapLocked: isCapLocked,
      isUnpiercedLocked: isUnpiercedLocked
    };
  }

  function syncTryOnMirror(p) {
    var changed = getToBeChangedKeys(p);
    if (!changed.length) {
      _ui.tryOn = { active: false, slot: "", label: "", costNote: "", costEok: 0, itemId: "", enchantMode: "primary_max", virtualPreset: null };
      return;
    }
    var lastSk = changed[changed.length - 1];
    var tbSlot = _ui.tobe.slots[lastSk];
    var tbItem = tbSlot && getItemById(tbSlot.itemId);
    var totalCost = getToBeTotalCostEok(p);
    _ui.tryOn = {
      active: true,
      slot: lastSk,
      label: changed.length > 1 ? ("변경안 " + changed.length + "부위") : (tbItem ? tbItem.name : (lastSk + " 변경안")),
      costNote: totalCost > 0 ? ("추정 ~" + totalCost + "억") : "",
      costEok: totalCost,
      itemId: (tbItem && tbItem.id) || "",
      enchantMode: (tbSlot && tbSlot.enchantMode) || "primary_max",
      virtualPreset: buildToBePreset(p)
    };
  }

  function setToBeSlot(sk, slotObj, costEok) {
    if (!sk || SLOTS.indexOf(sk) < 0 || !slotObj) return false;
    var b = getBuildState();
    var p = b.presets[String(b.activePreset)];
    _ui.tobe.slots[sk] = clone(slotObj);
    if (typeof costEok === "number" && Number.isFinite(costEok)) {
      _ui.tobe.costBySlot[sk] = Math.max(0, costEok);
    } else {
      delete _ui.tobe.costBySlot[sk];
    }
    if (!isSlotDifferent(p.slots[sk], _ui.tobe.slots[sk])) {
      delete _ui.tobe.slots[sk];
      delete _ui.tobe.costBySlot[sk];
    }
    _ui.selectedSlot = sk;
    syncTryOnMirror(p);
    return true;
  }

  function resetToBe(slotKey) {
    var b = getBuildState();
    var p = b.presets[String(b.activePreset)];
    if (slotKey && SLOTS.indexOf(slotKey) >= 0) {
      delete _ui.tobe.slots[slotKey];
      delete _ui.tobe.costBySlot[slotKey];
    } else {
      _ui.tobe.slots = {};
      _ui.tobe.costBySlot = {};
    }
    syncTryOnMirror(p);
    render();
    return true;
  }

  function commitToBe() {
    var b = getBuildState();
    var pKey = String(b.activePreset);
    var p = b.presets[pKey];
    var changed = getToBeChangedKeys(p);
    if (!changed.length) return false;
    _ui.prevEvalSnap = evaluateBuild(p);
    var appliedPreset = buildToBePreset(p);
    if (appliedPreset) {
      b.presets[pKey] = appliedPreset;
    }
    _ui.tobe.slots = {};
    _ui.tobe.costBySlot = {};
    syncTryOnMirror(b.presets[pKey]);
    saveBuildState(b);
    render();
    _callbacks.onToast("TO-BE 변경안 " + changed.length + "부위를 현장비에 확정 적용했습니다!", "success");
    return true;
  }

  function openSlotDrawer(mode, slotKey) {
    var m = mode === "asis" ? "asis" : "tobe";
    var sk = SLOTS.indexOf(slotKey) >= 0 ? slotKey : (_ui.selectedSlot || "무기");
    _ui.selectedSlot = sk;
    _ui.slotDrawer = { open: true, mode: m, slot: sk };
    syncDrawerBodyLock();
    render();
    return true;
  }

  function closeSlotDrawer() {
    _ui.slotDrawer.open = false;
    syncDrawerBodyLock();
    render();
    return true;
  }

  function startTryOn(slotKey, virtualPreset, label, costNote, meta) {
    if (!virtualPreset) return false;
    var m = meta || {};
    var targetSlot = slotKey || _ui.selectedSlot || "무기";
    var vSlot = virtualPreset.slots && virtualPreset.slots[targetSlot];
    if (vSlot) {
      setToBeSlot(targetSlot, vSlot, typeof m.costEok === "number" ? m.costEok : undefined);
      if (label) _ui.tryOn.label = label;
      if (costNote) _ui.tryOn.costNote = costNote;
      render();
      return true;
    }
    return false;
  }

  function rebuildTryOnVirtual(itemId, enchMode, keepExt) {
    var b = getBuildState();
    var p = b.presets[String(b.activePreset)];
    var sk = (_ui.slotDrawer.open ? _ui.slotDrawer.slot : "") || _ui.tryOn.slot || _ui.selectedSlot || "무기";
    var it = getItemById(itemId);
    if (!p || !it) return false;
    var d = getDmgData();
    var types = Array.isArray(d.calcTypes) ? d.calcTypes : [];
    var typeCfg = types.find(function (t) { return t.id === p.calcType; }) || types[0];
    var sObj = clone(_ui.tobe.slots[sk] || p.slots[sk]);
    sObj.enabled = true;
    if (!keepExt) {
      sObj.abilities = [{ id: "", addIdx: -1, addVal: 0 }, { id: "", addIdx: -1, addVal: 0 }];
      sObj.options = [{ id: "", val: 0 }, { id: "", val: 0 }, { id: "", val: 0 }];
      sObj.optionId = "";
      sObj.optionVal = 0;
    }
    var useMode = ENCHANT_PRESET_KEYS.indexOf(enchMode) >= 0 ? enchMode : "primary_max";
    applyItemToBuildSlot(sObj, it, typeCfg, useMode);
    setToBeSlot(sk, sObj, estimateItemCostEok(sk, it));
    render();
    return true;
  }

  function updateTryOnEnchantMode(enchMode) {
    if (!_ui.tryOn.active || !_ui.tryOn.itemId) return false;
    return rebuildTryOnVirtual(_ui.tryOn.itemId, enchMode, _ui.keepExtOnTryOn);
  }

  function commitTryOn() {
    return commitToBe();
  }

  function cancelTryOn() {
    if (!getToBeChangedKeys().length && !_ui.tryOn.active) return false;
    return resetToBe();
  }

  function getTryOnState() {
    var changed = getToBeChangedKeys();
    return {
      active: changed.length > 0 || _ui.tryOn.active,
      changedSlots: changed,
      slot: _ui.tryOn.slot,
      label: _ui.tryOn.label,
      costNote: _ui.tryOn.costNote,
      costEok: _ui.tryOn.costEok,
      itemId: _ui.tryOn.itemId,
      enchantMode: _ui.tryOn.enchantMode,
      virtualPreset: _ui.tryOn.virtualPreset ? clone(_ui.tryOn.virtualPreset) : null
    };
  }

  function estimateItemCostEok(slotKey, item) {
    var costs = {};
    if (global.TWAdvisorEngine && typeof global.TWAdvisorEngine.getEffectiveCostsEok === "function") {
      costs = global.TWAdvisorEngine.getEffectiveCostsEok() || {};
    }
    var name = String((item && item.name) || "");
    var tierRank = getItemTierRank(item);
    if (name.indexOf("改-세크리드") >= 0 || name.indexOf("에테리얼") >= 0) return Number(costs.sacred_weapon) || 320;
    if (name.indexOf("세크리드") >= 0 || name.indexOf("시에나") >= 0) return slotKey === "무기" ? (Number(costs.sacred_weapon) || 260) : (Number(costs.siena_set) || 120);
    if (name.indexOf("이클립스") >= 0) return slotKey === "무기" ? (Number(costs.eclipse_weapon) || 140) : (Number(costs.eclipse_armor) || 75);
    if (tierRank === 6) return slotKey === "무기" ? 55 : 28;
    if (tierRank === 5) return slotKey === "무기" ? 18 : 10;
    if (tierRank === 4) return 8;
    return 4;
  }

  function getSlotRecommendations(preset, slotKey) {
    if (!preset || SLOTS.indexOf(slotKey) < 0) return [];
    var d = getDmgData();
    var types = Array.isArray(d.calcTypes) ? d.calcTypes : [];
    var typeCfg = types.find(function (t) { return t.id === preset.calcType; }) || types[0];
    if (!typeCfg) return [];

    var curSlot = (preset.slots && preset.slots[slotKey]) || {};
    var curItem = getItemById(curSlot.itemId);
    var curTier = getItemTierRank(curItem);
    var curIsEvent = isEventLikeItem(curItem);
    var baseEval = evaluateBuild(preset);
    var baseRaw = Math.max(1, baseEval.damage.rawTotalSkillDmg);
    var recs = [];

    function pushCandidate(kind, title, badge, costEok, simPreset, bonusScore, extraMeta) {
      var ev = evaluateBuild(simPreset);
      var rawDelta = ev.damage.rawTotalSkillDmg - baseEval.damage.rawTotalSkillDmg;
      var deltaCoeff = ev.totals.totalCoeff - baseEval.totals.totalCoeff;
      var dAcc = ev.totals.acc - baseEval.totals.acc;
      var dCrit = ev.totals.crit - baseEval.totals.crit;
      var isUnpierced = baseEval.activeBoss && (baseEval.totals.totalCoeff <= baseEval.activeBoss.effDef);
      var isAfterUnpierced = ev.activeBoss && (ev.totals.totalCoeff <= ev.activeBoss.effDef);
      var isCoeffBasis = Boolean(isUnpierced && isAfterUnpierced);
      var rawDmgPct = (rawDelta / baseRaw) * 100;
      var dmgPct = isCoeffBasis
        ? (deltaCoeff / Math.max(1, baseEval.totals.totalCoeff)) * 100
        : (isUnpierced ? Math.min(500, rawDmgPct) : rawDmgPct);
      if (dmgPct <= 0.05 && deltaCoeff <= 0 && dAcc <= 0 && dCrit <= 0) return;
      var safeCost = Math.max(0.2, Number(costEok) || 1);
      var score = (Math.max(0, dmgPct) * 10 + Math.max(0, dAcc) * 0.15 + Math.max(0, dCrit) * 0.08) / Math.pow(safeCost, 0.35) + (bonusScore || 0);
      var effPer10 = (dmgPct / safeCost) * 10;
      var em = extraMeta || {};
      recs.push({
        id: kind + "_" + recs.length,
        kind: kind,
        title: title,
        badge: badge,
        costEok: Math.round(costEok * 10) / 10,
        itemId: em.itemId || "",
        enchantMode: em.enchantMode || "primary_max",
        dmgPct: dmgPct,
        deltaCoeff: deltaCoeff,
        isCoeffBasis: isCoeffBasis,
        deltaAcc: dAcc,
        deltaCrit: dCrit,
        effPer10Eok: effPer10,
        score: score,
        virtualPreset: simPreset
      });
    }

    // 1. Current item primary max if under limit
    if (curItem && !curItem.fixedSpec && !curItem.isEvent) {
      var lim = getSlotLimitStatus(curSlot, curItem, typeCfg);
      if (lim.key === "under") {
        var simMax = clone(preset);
        simMax.slots[slotKey].enabled = true;
        applyItemToBuildSlot(simMax.slots[slotKey], curItem, typeCfg, "primary_max");
        pushCandidate("limit_max", curItem.name + " 주스탯 한계작", "한계작 -" + lim.deficit, 1.5, simMax, 12, { itemId: curItem.id, enchantMode: "primary_max" });
      }
    }

    // 2. Polish / luster OFF -> ON
    if (curSlot.enabled !== false && !curSlot.polished) {
      var simPol = clone(preset);
      simPol.slots[slotKey].polished = true;
      pushCandidate("polish", slotKey + " 연마/광택 (+10)", "가성비", 0.3, simPol, 10);
    }

    // 3. Higher tier items (strict job/style + preferred subType rule)
    var curMismatch = getSlotStyleMismatch(slotKey, curItem, preset);
    var preferredSubs = (global.TWCharRules && typeof global.TWCharRules.getPreferredSubTypes === "function" && (slotKey === "손목" || slotKey === "갑옷" || slotKey === "무기"))
      ? global.TWCharRules.getPreferredSubTypes(preset.character, preset.calcType, slotKey)
      : [];
    var compatibleItems = getItemsForSlot(slotKey, preset, true);
    for (var i = 0; i < compatibleItems.length; i++) {
      var it = compatibleItems[i];
      if (!it || it.id === (curItem && curItem.id)) continue;
      // When fixing a wrong-style equipped slot, allow same-tier [E] event gear replacement too
      if (!curMismatch.mismatch && isEventLikeItem(it)) continue;
      if (preferredSubs.length > 0 && preferredSubs.indexOf(String(it.subType || "")) < 0) continue;
      var itTier = getItemTierRank(it);
      var isMrEclipseHelm = preset.calcType === "MR" && slotKey === "투구" && String(it.name || "").indexOf("이클립스") >= 0;
      if (!curMismatch.mismatch) {
        // Exclude same-tier normal gear duplicate when wearing [E] event gear
        if (curIsEvent && itTier <= curTier && !isMrEclipseHelm) continue;
        if (!curIsEvent && itTier < curTier && !isMrEclipseHelm) continue;
        if (itTier === curTier && !isMrEclipseHelm && curItem) continue;
      }

      var simIt = clone(preset);
      simIt.slots[slotKey].enabled = true;
      applyItemToBuildSlot(simIt.slots[slotKey], it, typeCfg, "primary_max");
      var estCost = isEventLikeItem(it) ? 0.1 : estimateItemCostEok(slotKey, it);
      var bonus = isMrEclipseHelm ? 18 : 0;
      if (curMismatch.mismatch) {
        bonus += isEventLikeItem(it) ? 35 : 30;
      }
      if (preferredSubs.length > 0) {
        var pIdx = preferredSubs.indexOf(String(it.subType || ""));
        if (pIdx === 0) bonus += 6;
        else if (pIdx === 1) bonus += 2;
      }
      var tagTxt = curMismatch.mismatch ? "계열 교정 추천" : (isMrEclipseHelm ? "MR 투구 추천" : (it.tier || "상위 티어"));
      pushCandidate("item", it.name + (isEventLikeItem(it) ? " (지원)" : " (한계작)"), tagTxt, estCost, simIt, bonus, { itemId: it.id, enchantMode: isEventLikeItem(it) ? (it.defaultEnchantMode || "primary_max") : "primary_max" });
    }

    // 4. Ability upgrade (empty or lower ability slot -> best compatible ability)
    var abSlots = Array.isArray(curSlot.abilities) ? curSlot.abilities : [{ id: "", addIdx: -1, addVal: 0 }, { id: "", addIdx: -1, addVal: 0 }];
    var abRankIdx = !abSlots[0] || !abSlots[0].id ? 0 : (!abSlots[1] || !abSlots[1].id ? 1 : 0);
    var abRanked = rankAbilitiesForSlot(preset, slotKey, abRankIdx, { addMode: "bestDmg", groupFilter: "전체", sortBy: "dmgPct" });
    if (abRanked && Array.isArray(abRanked.rows) && abRanked.rows.length > 0) {
      var topAb = abRanked.rows.find(function (r) { return !r.isCurrent && r.dmgPctDelta > 0.1; });
      if (topAb && topAb.ability) {
        var simAb = clone(preset);
        simAb.slots[slotKey].enabled = true;
        if (!Array.isArray(simAb.slots[slotKey].abilities)) simAb.slots[slotKey].abilities = [{ id: "", addIdx: -1, addVal: 0 }, { id: "", addIdx: -1, addVal: 0 }];
        simAb.slots[slotKey].abilities[abRankIdx] = { id: topAb.ability.id, addIdx: topAb.addIdx, addVal: topAb.addVal };
        pushCandidate("ability", topAb.ability.name + " (어빌 " + (abRankIdx + 1) + ")", "어빌리티", 3, simAb, 2);
      }
    }

    recs.sort(function (a, b) {
      if (b.score !== a.score) return b.score - a.score;
      return b.dmgPct - a.dmgPct;
    });
    return recs.slice(0, 3);
  }

  /* ==========================================================================
   * Rendering Helpers
   * ========================================================================== */

  function renderSubTabs() {
    var host = $("buildSubTabs");
    if (!host) return;
    var active = getActiveWorkspaceTab();
    host.innerHTML = SUB_TABS.map(function (t) {
      return (
        '<button type="button" class="calc-subtab mb-subtab-btn' + (t.key === active ? " active" : "") + '" data-build-subtab="' + esc(t.key) + '">' +
          esc(t.label) +
        "</button>"
      );
    }).join("");
  }

  function formatDeltaChip(delta, suffix) {
    var d = Number(delta) || 0;
    if (Math.abs(d) < 0.01) return "";
    var cls = d > 0 ? "is-up" : "is-down";
    var arrow = d > 0 ? " ▲" : " ▼";
    var txt = suffix === "%" ? (d > 0 ? "+" : "") + d.toFixed(1) + "%" : fmtSigned(d, suffix);
    return '<span class="mb-hud-delta ' + cls + '">' + esc(txt + arrow) + "</span>";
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

  function buildBossOptionsHtml(bosses, selectedBossId) {
    var list = Array.isArray(bosses) ? bosses : [];
    var groups = {};
    var order = [];
    list.forEach(function (b) {
      if (!b) return;
      var grp = b.group || "기타 보스";
      if (!groups[grp]) {
        groups[grp] = [];
        order.push(grp);
      }
      groups[grp].push(b);
    });
    return order.map(function (grp) {
      var opts = groups[grp].map(function (b) {
        var accTxt = Number(b.acc) > 0 ? ("명 " + fmtNum(b.acc)) : "";
        var critTxt = Number(b.crit) > 0 ? ("크 " + fmtNum(b.crit)) : "";
        var meta = (accTxt || critTxt) ? (" (" + [accTxt, critTxt].filter(Boolean).join(" · ") + ")") : "";
        return '<option value="' + esc(b.id) + '"' + (b.id === selectedBossId ? " selected" : "") + ">" + esc(b.name) + meta + "</option>";
      }).join("");
      return '<optgroup label="' + esc(grp) + '">' + opts + "</optgroup>";
    }).join("");
  }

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

  function buildHudGroundOptions(selectedGroundId) {
    var grounds = (getHitData().huntingGrounds || []);
    var groups = {};
    var order = [];
    grounds.forEach(function (g) {
      if (!g) return;
      var grp = g.group || "기타";
      if (!groups[grp]) {
        groups[grp] = [];
        order.push(grp);
      }
      groups[grp].push(g);
    });
    var html = '<option value=""' + (!selectedGroundId ? " selected" : "") + ">보스 기준 사용</option>";
    order.forEach(function (grp) {
      html += '<optgroup label="' + esc(grp) + '">';
      groups[grp].forEach(function (g) {
        var accTxt = g.minAcc === g.maxAcc ? fmtNum(g.maxAcc) : (fmtNum(g.minAcc) + "~" + fmtNum(g.maxAcc));
        html += '<option value="' + esc(g.id) + '"' + (g.id === selectedGroundId ? " selected" : "") + ">" + esc(g.name) + " (명 " + accTxt + ")</option>";
      });
      html += "</optgroup>";
    });
    return html;
  }

  function fmtCompactDmg(n) {
    var v = Number(n) || 0;
    if (v >= 100000000) return (v / 100000000).toFixed(2).replace(/\.?0+$/, "") + "억";
    if (v >= 10000) {
      return Number((v / 10000).toFixed(1)).toLocaleString("ko-KR", { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + "만";
    }
    return fmtNum(v);
  }

  function renderHudPairHtml(beforeTxt, afterTxt, deltaVal, suffix) {
    var d = Number(deltaVal) || 0;
    var deltaCls = d > 0.005 ? "is-up" : (d < -0.005 ? "is-down" : "");
    var dTxt = Math.abs(d) < 0.005 ? "동일" : (suffix === "%" ? ((d > 0 ? "+" : "") + d.toFixed(1) + "%" + (d > 0 ? " ▲" : " ▼")) : (fmtSigned(d, suffix) + (d > 0 ? " ▲" : " ▼")));
    return (
      '<div class="mb-hud-pair">' +
        '<span class="mb-hud-before">' + esc(beforeTxt) + " →</span>" +
        '<div class="mb-hud-after-row"><strong>' + esc(afterTxt) + '</strong><span class="mb-hud-delta ' + deltaCls + '">' + esc(dTxt) + "</span></div>" +
      "</div>"
    );
  }

  function hudCutBadge(check) {
    var minimum = check.min != null ? check.min : check.cut;
    if (minimum == null) return tierToPillHtml(check);
    var text = check.tier === "red" ? fmtSigned(check.gap) + " 부족" : check.label;
    var detail = "최소 " + fmtNum(minimum);
    if (check.rec != null && check.rec > minimum) detail += " · 쾌적 " + fmtNum(check.rec);
    return tierToPillHtml(check, text) +
      '<span class="mb-hud-threshold">' + esc(detail) + '</span>';
  }

  function hudLevelChip(label, min, current, ok) {
    if (!min) return '<span class="mb-entry-req is-done">✓ ' + label + ' 무관</span>';
    return '<span class="mb-entry-req ' + (ok ? 'is-done">✓ ' : 'is-todo">✗ ') +
      label + (label === "코어 합" ? " " : " Lv.") + min + "+" + (ok ? "" : " (현재 " + current + ")") + "</span>";
  }

  function hasDamageModel(m) {
    return m.entityType === "mob"
      ? Boolean(m.onekillGroundId)
      : Boolean(m.calcDamageBossId) && (!m.cuts || m.cuts.effDef !== null);
  }

  var NO_TARGET_DAMAGE = "기믹/장비 기준";

  function hasPureStatOverCap(stats) {
    return STAT_META.some(function (stat) { return Number(stats[stat.key]) > 310; });
  }

  function targetConditions(selMon, monChk, p) {
    var gimmickBarHtml = "";
    if (selMon && monChk) {
      var qChips = monChk.entry.quests.map(function (qi) {
        return '<button type="button" class="mb-entry-chip' + (qi.done ? " is-done" : " is-todo") + '" data-mb-action="jump-quest" data-quest-id="' + esc(qi.id) + '" title="클릭해 퀘스트 관계도에서 확인">' + (qi.done ? "✓ 선행 · " : "✗ 선행 · ") + esc(qi.name.replace(/^\[[^\]]+\]\s*/, "")) + "</button>";
      }).join("");
      var entry = monChk.entry;
      var reqChips = hudLevelChip("에타", entry.etaReq, monChk.eta.val, entry.etaOk) +
        hudLevelChip("룬", entry.runeReq, Number(p.runeLevel) || 0, entry.runeOk);
      if (monChk.entry.coreReq > 0) reqChips += hudLevelChip("코어 합", entry.coreReq, Number((p.inner || {}).coreSum) || 0, Number((p.inner || {}).coreSum) >= entry.coreReq);
      var hzHtml = (Array.isArray(selMon.hazardTags) ? selMon.hazardTags : []).map(function (tk) {
        var meta = HAZARD_TAG_META[tk] || { label: tk, cls: "" };
        return '<span class="mb-hazard-pill ' + meta.cls + '">' + esc(meta.label) + "</span>";
      }).join("");
      var hp = selMon.cuts && selMon.cuts.hpMin;
      var survival = hp ? '<span class="mb-hazard-pill is-qte">⚠ HP ' +
        (hp % 10000 === 0 ? fmtNum(hp / 10000) + "만" : fmtNum(hp)) + '+</span>' : "";
      gimmickBarHtml =
        '<div class="mb-target-gimmick-bar">' +
          '<div class="mb-condition-row"><b>🔓 입장 조건</b><div>' + qChips + reqChips + '</div></div>' +
          '<div class="mb-condition-row"><b>🛡️ 생존·기믹</b><div>' + survival + hzHtml +
            '<span class="mb-gimmick-text">' + esc(selMon.gimmickOneLiner || (!survival && !hzHtml ? "등록된 정보 없음" : "")) + '</span>' +
          '</div></div>' +
        '</div>';
    }

    return gimmickBarHtml;
  }

  var targetFilter = "all";
  var targetKinds = { all: "전체", boss: "👑 보스", mob: "⚔️ 사냥 몹", wall: "🧱 퀘스트·뉴비벽", field: "⏰ 필드보스" };

  function matchesKind(m, kind) {
    if (kind === "wall") return m.isNewbieWall || m.groupId === "quest_gate";
    if (kind === "field") return m.groupId === "field_bosses";
    return kind === "all" || m.entityType === kind;
  }

  function targetPicker(current) {
    current = current || { id: "", groupId: "" };
    var db = getMonstersData();
    if (!matchesKind(current, targetFilter)) targetFilter = "all";
    var matching = db.monsters.filter(function (m) { return matchesKind(m, targetFilter); });
    function option(id, label, selected) {
      return '<option value="' + esc(id) + '"' + (selected ? " selected" : "") + ">" + esc(label) + "</option>";
    }
    var groups = db.groups.filter(function (g) { return matching.some(function (m) { return g.id === m.groupId; }); });
    var chips = Object.keys(targetKinds).map(function (key) {
      return '<button type="button" class="mb-target-chip' + (key === targetFilter ? ' is-active' : '') + '" aria-pressed="' + (key === targetFilter) +
        '" data-target-kind="' + key + '">' + targetKinds[key] + '</button>';
    });
    var targets = matching.filter(function (m) { return m.groupId === current.groupId; }).map(function (m) {
      var hints = m.hazardTags.map(function (tag) { return (HAZARD_TAG_META[tag] || {label:""}).label.split(" ")[0]; });
      var difficulty = m.difficulty && !m.name.includes(m.difficulty) ? " · " + m.difficulty : "";
      return option(m.id, m.name + difficulty + " " + hints.join(" "), m.id === current.id);
    });
    return '<div class="mb-target-chips">' + chips.join("") + '</div><div class="mb-target-selects">' +
      '<label class="mb-hud-target-field">지역 / 던전<select class="mb-select mb-hud-sel" data-target-region>' +
      (current.id ? "" : '<option value="" selected disabled>지역 선택</option>') + groups.map(function (g) { return option(g.id, g.name, current.groupId === g.id); }).join("") + '</select></label>' +
      '<label class="mb-hud-target-field">개별 보스 / 몬스터<select class="mb-select mb-hud-sel" data-mb-target-monster="1">' + targets.join("") + '</select></label></div>';
  }

  function bindTargetPicker(container, onSelect) {
    function choose(e) {
      var el = e.target.closest("[data-target-kind],[data-target-region],[data-mb-target-monster]");
      if (!el || (e.type === "click") !== el.hasAttribute("data-target-kind")) return;
      var b = getBuildState();
      var selected = container.querySelector("[data-mb-target-monster]");
      var current = selected ? getMonsterById(selected.value) : resolveSelectedMonster(b.presets[b.activePreset]);
      if (el.dataset.targetKind) targetFilter = el.dataset.targetKind;
      var m = el.hasAttribute("data-mb-target-monster") ? getMonsterById(el.value) :
        (el.dataset.targetKind && current && matchesKind(current, targetFilter) ? current : getMonstersData().monsters.find(function (item) {
          return matchesKind(item, targetFilter) && (!el.hasAttribute("data-target-region") || item.groupId === el.value);
        }));
      if (m) onSelect(m.id);
    }
    container.addEventListener("click", choose);
    container.addEventListener("change", choose);
  }

  function renderStickyHud(baseEv, displayEv, p, isTryOn, diffObj) {
    var hudMode = isHuntingMode(p) ? "hunting" : "boss";
    var baseDmgObj = getActiveDamageObj(baseEv, p);
    var dispDmgObj = getActiveDamageObj(displayEv, p);
    var dCoeff = isTryOn ? diffObj.deltaCoeff : 0;
    var dPrim = isTryOn ? Math.round(displayEv.totals.equipP) - Math.round(baseEv.totals.equipP) : 0;
    var dAcc = isTryOn ? diffObj.deltaAcc : 0;
    var dCrit = isTryOn ? diffObj.deltaCrit : 0;

    var ab = displayEv.activeBoss;
    var selMon = resolveSelectedMonster(p);
    var monChk = selMon ? evaluateMonsterChecks(displayEv, p, selMon) : null;
    var pierceStatus = hudMode === "hunting" ? dispDmgObj.status : ab.status;
    var pierceBadge = monChk
      ? hudCutBadge(monChk.pierce)
      : (pierceStatus === "ok"
        ? '<span class="mb-pill is-ok">관통 달성</span>'
        : (pierceStatus === "warn" ? '<span class="mb-pill is-warn">부분 관통</span>' : '<span class="mb-pill is-bad">관통 부족</span>'));
    var primBadge = monChk
      ? hudCutBadge(monChk.primaryStat)
      : ('<span class="mb-hud-subk">' + esc(displayEv.typeCfg.primaryKey) + "</span>");
    var targetCut = resolveBossCutline(ab, displayEv.cutlineChecks, displayEv.totals.acc, displayEv.totals.crit);
    var activeGround = resolveHuntingGround(p.groundId);
    var okActive = displayEv.onekill && displayEv.onekill.active;

    var accBadge = "", critBadge = "";
    if (monChk) {
      accBadge = hudCutBadge(monChk.acc);
      critBadge = hudMode === "hunting" && monChk.crit.tier === "neutral"
        ? '<span class="mb-pill is-cur">사냥 기준</span>'
        : hudCutBadge(monChk.crit);
    } else if (hudMode === "hunting") {
      var gUse = activeGround || (getHitData().huntingGrounds || [])[0] || null;
      var gReq = gUse ? (Number(gUse.maxAcc) || 0) : 0;
      var gDiff = displayEv.totals.acc - gReq;
      accBadge = gReq > 0
        ? (gDiff >= 0 ? '<span class="mb-pill is-ok">+' + fmtNum(gDiff) + " 통과 ✓</span>" : '<span class="mb-pill is-bad">' + fmtSigned(gDiff) + "</span>")
        : "";
      critBadge = '<span class="mb-pill is-cur">사냥 기준</span>';
    } else {
      accBadge = targetCut
        ? (targetCut.accOk ? '<span class="mb-pill is-ok">+' + fmtNum(targetCut.accGap) + " 통과 ✓</span>" : '<span class="mb-pill is-bad">' + fmtSigned(targetCut.accGap) + "</span>")
        : "";
      critBadge = targetCut
        ? (targetCut.critOk ? '<span class="mb-pill is-ok">+' + fmtNum(targetCut.critGap) + " 통과 ✓</span>" : '<span class="mb-pill is-bad">' + fmtSigned(targetCut.critGap) + "</span>")
        : "";
    }

    var capNote = dispDmgObj.isCapped ? ' <span class="mb-pill is-warn">에타 캡</span>' : "";
    var overBadge = displayEv.buffLimits.warnings.length > 0
      ? ' <span class="mb-pill is-bad">한도 초과 ' + displayEv.buffLimits.warnings.length + "</span>"
      : "";
    var okBadge = "";
    if (hudMode === "hunting" && okActive) {
      okBadge = okActive.isOneKill
        ? '<span class="mb-pill is-ok">🟢 1킬 가능 ✓</span>'
        : '<span class="mb-pill is-bad">🔴 ' + okActive.kills + "킬 (-" + Math.round(okActive.shortPct) + "%)</span>";
    }

    var ut = displayEv.utility || { expTotalMult: 1, rareAddPct: 0, weeklyElso: 280000, activeDopingCount: 0 };
    var elsoManTxt = (ut.weeklyElso / 10000).toFixed(ut.weeklyElso % 10000 === 0 ? 0 : 2) + "만";
    var expTxt = ut.expTotalMult >= 10 ? ut.expTotalMult.toFixed(1) : ut.expTotalMult.toFixed(2);

    var gimmickBarHtml = targetConditions(selMon, monChk, p);
    var dmgCardPct = isTryOn && diffObj ? diffObj.deltaDmgPct : 0;
    var c1Body = isTryOn
      ? renderHudPairHtml(fmtNum(baseEv.totals.totalCoeff), fmtNum(displayEv.totals.totalCoeff), dCoeff, "")
      : ('<div class="mb-hud-val-row"><strong>' + fmtNum(displayEv.totals.totalCoeff) + "</strong>" + pierceBadge + "</div>");
    var c2Body = isTryOn
      ? renderHudPairHtml(fmtNum(baseEv.totals.equipP), fmtNum(displayEv.totals.equipP), dPrim, "")
      : ('<div class="mb-hud-val-row"><strong>' + fmtNum(displayEv.totals.equipP) + "</strong>" + primBadge + "</div>");
    var c3Body = isTryOn
      ? renderHudPairHtml(fmtNum(baseEv.totals.acc), fmtNum(displayEv.totals.acc), dAcc, "")
      : ('<div class="mb-hud-val-row"><strong>' + fmtNum(displayEv.totals.acc) + "</strong>" + accBadge + "</div>");
    var c4Body = isTryOn
      ? renderHudPairHtml(fmtNum(baseEv.totals.crit), fmtNum(displayEv.totals.crit), dCrit, "")
      : ('<div class="mb-hud-val-row"><strong>' + fmtNum(displayEv.totals.crit) + "</strong>" + critBadge + "</div>");
    var damageKnown = !selMon || hasDamageModel(selMon);
    var c5Body = isTryOn
      ? (diffObj && diffObj.isCapLocked
          ? ('<div class="mb-hud-pair"><span class="mb-hud-before">' + esc(fmtCompactDmg(baseDmgObj.totalSkillDmg)) + ' →</span><div class="mb-hud-after-row"><strong>' + esc(fmtCompactDmg(dispDmgObj.totalSkillDmg)) + '</strong><span class="mb-hud-delta">동일 (맥뎀 도달)</span></div></div>')
          : renderHudPairHtml(fmtCompactDmg(baseDmgObj.totalSkillDmg), fmtCompactDmg(dispDmgObj.totalSkillDmg), dmgCardPct, "%"))
      : ('<div class="mb-hud-val-row"><strong>' + fmtNum(dispDmgObj.totalSkillDmg) + "</strong>" + (hudMode === "hunting" ? okBadge : (capNote + overBadge)) + "</div>");
    var hudChgCls = function (dVal) {
      if (!isTryOn) return "";
      return Math.abs(Number(dVal) || 0) < 0.005 ? " is-unchanged" : " is-changed";
    };

    if (isTryOn) {
      c1Body += pierceBadge;
      c2Body += primBadge;
      c3Body += accBadge;
      c4Body += critBadge;
    }
    var guideBtnHtml = (selMon && selMon.bossGuideId)
      ? '<button type="button" class="btn btn-sm btn-soft" data-mb-action="open-target-guide" data-guide-id="' + esc(selMon.bossGuideId) + '">📖 공략 보기 ↗</button>'
      : "";
    if (!damageKnown) c5Body = '<span class="mb-pill is-neutral">' + NO_TARGET_DAMAGE + '</span>';
    return (
      '<div class="mb-sticky-hud' + (isTryOn ? " is-tryon" : "") + '">' +
        '<div class="mb-target-picker">' + targetPicker(selMon) +
          '<div class="mb-target-selects">' + guideBtnHtml +
            '<button type="button" class="btn btn-sm mb-hud-matrix-btn" data-mb-action="open-breakdown" data-bd-tab="matrix">📊 전체 보스·몬스터 검색 표</button>' +
          "</div>" +
        "</div>" +
        gimmickBarHtml +
        '<div class="mb-hud-metrics">' +
          '<button type="button" class="mb-hud-item is-clickable' + hudChgCls(dCoeff) + '" data-mb-action="open-breakdown" data-bd-tab="damage" title="클릭해 계수·관통 공식 분해 보기"><span class="mb-hud-k">총 계수 (관통) <em class="mb-hud-zoom">🔍</em></span>' + c1Body + "</button>" +
          '<div class="mb-hud-item' + hudChgCls(dPrim) + '"><span class="mb-hud-k">주스탯 (' + esc(p.calcType === "MR" ? "마방" : displayEv.typeCfg.primaryKey) + " 컷)</span>" + c2Body + "</div>" +
          '<button type="button" class="mb-hud-item is-clickable' + hudChgCls(dAcc) + '" data-mb-action="open-breakdown" data-bd-tab="hit" title="클릭해 명중 단계별 계산 과정 보기"><span class="mb-hud-k">명중 <em class="mb-hud-zoom">🔍</em></span>' + c3Body + "</button>" +
          '<button type="button" class="mb-hud-item is-clickable' + hudChgCls(dCrit) + '" data-mb-action="open-breakdown" data-bd-tab="hit" title="클릭해 크리티컬 단계별 계산 과정 보기"><span class="mb-hud-k">크리티컬 <em class="mb-hud-zoom">🔍</em></span>' + c4Body + "</button>" +
          '<button type="button" class="mb-hud-item is-accent is-clickable' + hudChgCls(damageKnown ? dmgCardPct : 0) + '" ' + (damageKnown ? "" : "disabled ") + 'data-mb-action="open-breakdown" data-bd-tab="damage" title="클릭해 딜 분해 및 사냥터 1킬 표 보기"><span class="mb-hud-k">예상딜' + (damageKnown ? ' (' + dispDmgObj.hits + '타)' : '') + ' <em class="mb-hud-zoom">🔍</em></span>' + c5Body + "</button>" +
        "</div>" +
        '<div class="mb-hud-util-bar">' +
          '<button type="button" class="mb-util-chip is-doping" data-mb-action="open-doping" data-doping-tab="hit">🧪 도핑 선택 · <b>' + ut.activeDopingCount + "개</b></button>" +
          '<button type="button" class="mb-util-chip is-exp" data-mb-action="open-doping" data-doping-tab="exp_rare">⚡ 경치 <b>×' + esc(expTxt) + "</b></button>" +
          '<button type="button" class="mb-util-chip is-rare" data-mb-action="open-doping" data-doping-tab="exp_rare">🍀 레어 <b>+' + fmtNum(ut.rareAddPct) + "%</b>" + (ut.rareMultProd > 1 ? (" (×" + ut.rareMultProd.toFixed(1) + ")") : "") + "</button>" +
          '<button type="button" class="mb-util-chip is-elso" data-mb-action="open-calc-tab" data-calc-tab="farming">💎 ELSO <b>' + esc(elsoManTxt) + "</b></button>" +
        "</div>" +
      "</div>"
    );
  }

  function renderMobileTryOnBar(isTryOn, diffObj) {
    if (!isTryOn || !diffObj) return "";
    return (
      '<div class="mb-tryon-mobile-bar" role="region" aria-label="미리보기 적용 바">' +
        '<div class="mb-tryon-mob-info">' +
          '<strong>✨ ' + esc(_ui.tryOn.label) + "</strong>" +
          "<span>Δ딜 " + fmtSigned(diffObj.deltaDmgPct, "%") + " · 명 " + fmtSigned(diffObj.deltaAcc) + " · 크 " + fmtSigned(diffObj.deltaCrit) + "</span>" +
        "</div>" +
        '<div class="mb-tryon-mob-btns">' +
          '<button type="button" class="btn btn-sm btn-primary" data-mb-action="apply-tryon">적용</button>' +
          '<button type="button" class="btn btn-sm" data-mb-action="cancel-tryon">취소</button>' +
        "</div>" +
      "</div>"
    );
  }

  function renderBalanceRadarSvg(baseEv, tobeEv, baseDamage, tobeDamage, cuts) {
    var bRaw = Math.max(0, baseDamage.totalSkillDmg);
    var aRaw = Math.max(0, tobeDamage.totalSkillDmg);
    var dmgScaleMax = Math.max(bRaw * 1.35, aRaw * 1.08, 1);

    var clampR = function (v) {
      return Math.max(0.12, Math.min(1.0, Number(v) || 0));
    };
    var cutRatio = function (value, cut) { return cut > 0 ? clampR(value / cut) : 0; };
    var calcSurv = function (evX) {
      var res = Math.min(1, ((evX && evX.totals && evX.totals.dmgResPct) || 0) / 62);
      var hp = Math.min(1, ((evX && evX.totals && evX.totals.hp) || 0) / (cuts.hp || 100000));
      return clampR(res * 0.65 + hp * 0.35);
    };

    var labels = ["딜", cuts.coeff > 0 ? "관통" : "관통 —", cuts.acc > 0 ? "명중" : "명중 —", cuts.crit > 0 ? "크리" : "크리 —", "생존"];
    var asisVals = [
      clampR(bRaw / dmgScaleMax),
      cutRatio(baseEv.totals.totalCoeff, cuts.coeff),
      cutRatio(baseEv.totals.acc, cuts.acc),
      cutRatio(baseEv.totals.crit, cuts.crit),
      calcSurv(baseEv)
    ];
    var tobeVals = [
      clampR(aRaw / dmgScaleMax),
      cutRatio(tobeEv.totals.totalCoeff, cuts.coeff),
      cutRatio(tobeEv.totals.acc, cuts.acc),
      cutRatio(tobeEv.totals.crit, cuts.crit),
      calcSurv(tobeEv)
    ];

    var cx = 110, cy = 94, radius = 58;
    var angles = [-90, -18, 54, 126, 198];
    var ptAt = function (angDeg, ratio) {
      var rad = (angDeg * Math.PI) / 180;
      return (cx + Math.cos(rad) * radius * ratio).toFixed(1) + "," + (cy + Math.sin(rad) * radius * ratio).toFixed(1);
    };
    var ringPath = function (r) {
      var pts = [];
      for (var i = 0; i < 5; i++) {
        pts.push((i === 0 ? "M" : "L") + ptAt(angles[i], r));
      }
      return pts.join(" ") + " Z";
    };
    var ringsHtml = [0.33, 0.66, 1.0].map(function (r) {
      return '<path class="mb-radar-grid" d="' + ringPath(r) + '" />';
    }).join("");
    var spokesHtml = angles.map(function (ang) {
      var endPt = ptAt(ang, 1.0).split(",");
      return '<line class="mb-radar-axis" x1="' + cx + '" y1="' + cy + '" x2="' + endPt[0] + '" y2="' + endPt[1] + '" />';
    }).join("");
    var lblHtml = angles.map(function (ang, idx) {
      var rad = (ang * Math.PI) / 180;
      var lx = cx + Math.cos(rad) * (radius + 17);
      var ly = cy + Math.sin(rad) * (radius + 15) + 4;
      return '<text class="mb-radar-lbl" x="' + lx.toFixed(1) + '" y="' + ly.toFixed(1) + '" text-anchor="middle">' + esc(labels[idx]) + "</text>";
    }).join("");
    var asisPts = angles.map(function (ang, idx) { return ptAt(ang, asisVals[idx]); }).join(" ");
    var tobePts = angles.map(function (ang, idx) { return ptAt(ang, tobeVals[idx]); }).join(" ");

    return (
      '<div class="mb-radar-wrap">' +
        '<svg class="mb-radar-svg" viewBox="0 0 220 186" role="img" aria-label="AS-IS 대 TO-BE 5각 밸런스 비교 레이더">' +
          ringsHtml +
          spokesHtml +
          '<polygon class="mb-radar-poly is-asis" points="' + asisPts + '" />' +
          '<polygon class="mb-radar-poly is-tobe" points="' + tobePts + '" />' +
          lblHtml +
        "</svg>" +
        '<div class="mb-radar-legend">' +
          '<span><i class="is-asis"></i>AS-IS</span>' +
          '<span><i class="is-tobe"></i>TO-BE</span>' +
        "</div>" +
      "</div>"
    );
  }

  function renderPresetBar(b, p) {
    var activeTab = getActiveWorkspaceTab();
    var presetBtns = [1, 2, 3].map(function (idx) {
      var pr = b.presets[String(idx)];
      var act = b.activePreset === idx;
      return (
        '<button type="button" class="mb-preset-btn' + (act ? " active" : "") + '" data-mb-action="select-preset" data-preset="' + idx + '">' +
          '<span class="mb-preset-num">P' + idx + "</span>" +
          "<span>" + esc(pr ? pr.name : ("세팅 " + idx)) + "</span>" +
        "</button>"
      );
    }).join("");

    return (
      '<div class="mb-top-bar">' +
        '<div class="mb-top-left">' +
          '<div class="mb-top-mode-seg" role="tablist" aria-label="내 캐릭터 모드 전환">' +
            '<button type="button" role="tab" aria-selected="' + String(activeTab === "loadout") + '" class="mb-top-mode-btn' + (activeTab === "loadout" ? " is-active" : "") + '" data-build-subtab="loadout">⚔️ 통합 스펙</button>' +
            '<button type="button" role="tab" aria-selected="' + String(activeTab === "compare") + '" class="mb-top-mode-btn' + (activeTab === "compare" ? " is-active" : "") + '" data-build-subtab="compare">⚖️ 세팅 비교</button>' +
          "</div>" +
          (activeTab !== "compare" && !_ui.sideDrawerOpen
            ? '<button type="button" class="btn btn-sm btn-primary mb-drawer-toolbar-btn" data-mb-action="toggle-side-drawer" aria-expanded="false">▶ 스탯 · 내실 펼치기</button>'
            : "") +
        "</div>" +
        '<div class="mb-preset-group">' +
          presetBtns +
          '<label class="mb-preset-name-wrap" title="현재 프리셋 이름 수정">' +
            '<span class="mb-preset-name-ico" aria-hidden="true">✏️</span>' +
            '<input type="text" class="text-input mb-preset-name" data-mb-field="name" value="' + esc(p.name) + '" maxlength="24" aria-label="현재 프리셋 이름" placeholder="프리셋명" />' +
          "</label>" +
        "</div>" +
        '<div class="mb-top-actions">' +
          (b.activePreset === 1 ? '<button type="button" class="btn btn-sm" data-mb-action="clone-to-p2" title="현재 보스 세팅을 P2(사냥 세팅)로 복제">P2 복사</button>' : "") +
          '<button type="button" class="btn btn-sm" data-mb-action="clone-to-p3" title="비교를 위해 현재 세팅을 P3에 복제">P3 복제</button>' +
          '<button type="button" class="btn btn-sm" data-mb-action="reset-preset">초기화</button>' +
        "</div>" +
      "</div>"
    );
  }

  function renderKpiCards(ev) {
    var ab = ev.activeBoss;
    var pierceBadge = ab.status === "ok"
      ? '<span class="mb-pill is-ok">관통 달성</span>'
      : (ab.status === "warn" ? '<span class="mb-pill is-warn">부분 관통</span>' : '<span class="mb-pill is-bad">관통 부족</span>');
    var targetCut = ev.cutlineChecks.find(function (c) { return c.id === ab.id; }) || ev.cutlineChecks[0];
    var accBadge = targetCut
      ? (targetCut.accOk ? '<span class="mb-pill is-ok">컷 달성</span>' : '<span class="mb-pill is-bad">' + fmtSigned(targetCut.accGap) + "</span>")
      : "";
    var critBadge = targetCut
      ? (targetCut.critOk ? '<span class="mb-pill is-ok">컷 달성</span>' : '<span class="mb-pill is-bad">' + fmtSigned(targetCut.critGap) + "</span>")
      : "";
    var capNote = ev.damage.isCapped ? ' <span class="mb-pill is-warn">에타 캡</span>' : "";
    var overBadge = ev.buffLimits.warnings.length > 0
      ? ' <span class="mb-pill is-bad">한도 초과 ' + ev.buffLimits.warnings.length + "</span>"
      : "";

    return (
      '<div class="mb-kpi-grid">' +
        '<div class="mb-kpi-card">' +
          '<div class="mb-kpi-label">총 계수 · ' + esc(ab.name) + "</div>" +
          '<div class="mb-kpi-value">' + fmtNum(ev.totals.totalCoeff) + " " + pierceBadge + "</div>" +
          '<div class="mb-kpi-sub">장비 ' + fmtNum(ev.totals.equipCoeff) + " + 스탯 " + fmtNum(ev.totals.statCoeff) + "</div>" +
        "</div>" +
        '<div class="mb-kpi-card is-primary">' +
          '<div class="mb-kpi-label">1스킬 총 예상딜 (' + ev.damage.hits + "타)</div>" +
          '<div class="mb-kpi-value">' + fmtNum(ev.damage.totalSkillDmg) + capNote + overBadge + "</div>" +
          '<div class="mb-kpi-sub">캡 전 타당 ' + fmtNum(ev.damage.rawCritHit) + " · 캡 " + fmtNum(ev.damage.etaCap) + "</div>" +
        "</div>" +
        '<div class="mb-kpi-card">' +
          '<div class="mb-kpi-label">최종 명중</div>' +
          '<div class="mb-kpi-value">' + fmtNum(ev.totals.acc) + " " + accBadge + "</div>" +
          '<div class="mb-kpi-sub">DEX ' + fmtNum(ev.effStats.DEX) + " + 장비/어빌 " + fmtNum(ev.totals.equipTotalAcc) + " + 내실 " + fmtNum(ev.totals.innerAcc) + "</div>" +
        "</div>" +
        '<div class="mb-kpi-card">' +
          '<div class="mb-kpi-label">최종 크리티컬</div>' +
          '<div class="mb-kpi-value">' + fmtNum(ev.totals.crit) + " " + critBadge + "</div>" +
          '<div class="mb-kpi-sub">AGI×2 ' + fmtNum(ev.effStats.AGI * 2) + " + 장비/내실×3 " + fmtNum((ev.totals.equipTotalCrit + ev.totals.innerCrit) * 3) + "</div>" +
        "</div>" +
        '<div class="mb-kpi-card">' +
          '<div class="mb-kpi-label">생존 · 속성 · 유틸</div>' +
          '<div class="mb-kpi-value">HP +' + fmtNum(ev.totals.hp) + " · 피저 " + fmtNum(ev.totals.dmgResPct) + "%</div>" +
          '<div class="mb-kpi-sub">물방 ' + fmtNum(ev.totals.def) + " · 마방 " + fmtNum(ev.totals.mr) + " · 회피 " + fmtNum(ev.totals.eva) + " · 속성 " + fmtNum(ev.totals.element) + (ev.totals.defIgnPct > 0 ? (" · 방무 " + ev.totals.defIgnPct + "%") : "") + (ev.totals.atkSpeedPct > 0 ? (" · 공속 +" + ev.totals.atkSpeedPct + "%") : "") + "</div>" +
        "</div>" +
      "</div>"
    );
  }

  function renderLimitBanner(ev) {
    var warnings = ev.buffLimits.warnings;
    if (!warnings || warnings.length === 0) {
      return '<div class="mb-limit-banner is-ok"><strong>전투 버프 한도 정상</strong><span>공격 피해량(290%) · 계열(73%) · 최종뎀(45%) · 피해 저항(62%) · 능감(60%) 모두 한도 내입니다.</span></div>';
    }
    var listText = warnings.map(function (w) {
      return w.label + " " + w.raw + "%/" + w.cap + "% (+" + w.over + "% 낭비)";
    }).join(" · ");
    return (
      '<div class="mb-limit-banner is-over">' +
        '<strong>⚠️ 전투 버프 한도 초과 (' + warnings.length + "건)</strong>" +
        "<span>" + esc(listText) + " — 실제 대미지 계산에는 상한치만 반영됩니다.</span>" +
      "</div>"
    );
  }

  function renderLimitMonitor(ev) {
    var bl = ev.buffLimits;
    return (
      '<div class="mb-limit-grid">' +
        bl.all.map(function (item) {
          var pct = item.cap > 0 ? Math.min(100, Math.round((item.raw / item.cap) * 100)) : 0;
          return (
            '<div class="mb-limit-item' + (item.isOver ? " is-over" : "") + '">' +
              '<div class="mb-limit-top">' +
                "<span>" + esc(item.label) + "</span>" +
                "<strong>" + item.raw + "% / " + item.cap + "%" + (item.isOver ? " (+" + item.over + "%)" : "") + "</strong>" +
              "</div>" +
              '<div class="mb-limit-bar"><div class="mb-limit-fill' + (item.isOver ? " is-over" : "") + '" style="width:' + pct + '%"></div></div>' +
            "</div>"
          );
        }).join("") +
      "</div>"
    );
  }

  function renderLoadoutView(b, p, ev, displayEv, isTryOn, diffObj) {
    var d = getDmgData();
    var hd = getHitData();
    var chars = Array.isArray(d.characters) ? d.characters : [];
    var types = Array.isArray(d.calcTypes) ? d.calcTypes : [];
    var bosses = Array.isArray(d.bosses) ? d.bosses : [];
    var titles = Array.isArray(hd.titles) ? hd.titles : [];
    var passivesMeta = Array.isArray(d.passives) ? d.passives : [];
    var partyMeta = Array.isArray(d.partySynergies) ? d.partySynergies : [];

    var charOpts = chars.map(function (c) {
      return '<option value="' + esc(c.name) + '"' + (c.name === p.character ? " selected" : "") + ">" + esc(c.name) + "</option>";
    }).join("");
    var curSkills = Array.isArray(ev.charCfg.skills) ? ev.charCfg.skills : [];
    var indexedSkills = curSkills.map(function (skItem, idx) { return { sk: skItem, idx: idx }; });
    var typeSkills = indexedSkills.filter(function (x) { return !x.sk.calcType || x.sk.calcType === p.calcType; });
    var shownSkills = typeSkills.length > 0 ? typeSkills : indexedSkills;
    var skillOpts = shownSkills.length > 0
      ? shownSkills.map(function (entry) {
          var skItem = entry.sk;
          var roleTag = skItem.role ? ("[" + skItem.role + "] ") : "";
          return '<option value="' + entry.idx + '"' + (Number(p.skillIdx) === entry.idx ? " selected" : "") + ">" + esc(roleTag + skItem.name) + " (" + skItem.skillPct + "% / " + skItem.hits + "타)</option>";
        }).join("")
      : '<option value="0">기본 스킬</option>';
    var allowedStyleIds = (global.TWCharRules && typeof global.TWCharRules.getAllowedStyles === "function")
      ? global.TWCharRules.getAllowedStyles(p.character)
      : types.map(function (t) { return t.id; });
    var visibleTypes = types.filter(function (t) { return allowedStyleIds.indexOf(t.id) >= 0 || t.id === p.calcType; });
    var typeOpts = visibleTypes.map(function (t) {
      return '<option value="' + esc(t.id) + '"' + (t.id === p.calcType ? " selected" : "") + ">" + esc(t.label) + " (" + esc(t.stat1Label) + "/" + esc(t.stat2Label) + ")</option>";
    }).join("");
    var bossOpts = buildBossOptionsHtml(bosses, p.bossId);
    var titleOpts = titles.map(function (t) {
      return '<option value="' + esc(t.id) + '"' + (t.id === p.inner.titleId ? " selected" : "") + ">" + esc(t.name) + " (명중+" + (t.acc || 0) + "/크리+" + (t.crit || 0) + ")</option>";
    }).join("");

    // Job filter summary text
    var weaponHint = (global.TWCharRules && typeof global.TWCharRules.getWeaponsForStyle === "function")
      ? (global.TWCharRules.getWeaponsForStyle(p.character, p.calcType).join(" · ") || "전체")
      : (CHAR_EQUIP_RULES[p.character] ? CHAR_EQUIP_RULES[p.character]["무기"].filter(function (w) { return w !== "대검/스태프 계열"; }).join(" · ") : "전체");

    // 7 Stats Grid (+ 8th summary cell to fill 2x4 rectangle)
    var pureStatSum = STAT_META.reduce(function (accSum, smItem) {
      return accSum + (Number(p.stats[smItem.key]) || 0);
    }, 0);
    var statGridHtml = STAT_META.map(function (sm) {
      var baseV = p.stats[sm.key] || 0;
      var effV = ev.effStats[sm.key] || 0;
      var isPrimary = sm.key === ev.keyMap.pChar;
      var isSecondary = sm.key === ev.keyMap.sChar;
      var roleTag = isPrimary ? '<span class="mb-stat-role is-p">주스탯</span>' : (isSecondary ? '<span class="mb-stat-role is-s">부스탯</span>' : "");
      return (
        '<div class="mb-stat-cell' + (isPrimary ? " is-primary" : "") + '">' +
          '<div class="mb-stat-head"><strong>' + sm.label + "</strong>" + roleTag + "</div>" +
          '<input type="number" min="0" max="9999" class="mb-num-input" data-mb-stat="' + sm.key + '" value="' + esc(baseV) + '" />' +
          '<div class="mb-stat-foot"><span>' + sm.desc + '</span><em data-mb-eff-stat="' + sm.key + '">실효 ' + fmtNum(effV) + "</em></div>" +
        "</div>"
      );
    }).join("") +
    '<div class="mb-stat-cell is-summary-cell">' +
      '<div class="mb-stat-head"><strong>순수 합계</strong><span class="mb-stat-role">7대 스탯</span></div>' +
      '<strong class="mb-stat-total-num" data-mb-sum-pure-total="1">' + fmtNum(pureStatSum) + "</strong>" +
      '<button type="button" class="mb-stat-subbtn" data-spec-modal-tab="pet_inner">수동 보정 ↗</button>' +
    "</div>";

    // Build shared slot editor helper (reused by grid master-detail and full list view)
    var groups = getAbilityGroups();
    function buildSlotEditorHtml(sk, isCompactDetail, editPreset, editEv) {
      var ep = editPreset || p;
      var ee = editEv || ev;
      var s = ep.slots[sk] || {};
      var sb = ee.slotBreakdown[sk] || {};
      var slotItems = getItemsForSlot(sk, ep, b.filterByJob);
      var selItem = getItemById(s.itemId);
      var isTryOnThisSlot = getToBeChangedKeys(p).indexOf(sk) >= 0;
      var limSt = getSlotLimitStatus(s, selItem, ee.typeCfg);
      var mmInfo = getSlotStyleMismatch(sk, selItem, ep);
      var tooltipInfo = buildIngameTooltipCheck(s, selItem, ee.typeCfg);
      var extraKeep = "";
      if (selItem && !slotItems.some(function (it) { return it.id === selItem.id; })) {
        extraKeep = '<option value="' + esc(selItem.id) + '" selected>' + esc(selItem.name) + " (⚠️ 계열 불일치 · 타 계열 장비)</option>";
      }
      var emptyOptLabel = sk === "효과" && slotItems.length === 0
        ? "— 직접 입력 전용 (커프 · 이펙트) —"
        : ("— 장비 선택 / 직접 입력 (" + slotItems.length + "종) —");
      var itemOpts = '<option value="">' + emptyOptLabel + "</option>" + extraKeep + slotItems.map(function (it) {
        var subLabel = it.subType ? " · " + it.subType : "";
        var nonPrefTag = ((sk === "갑옷" || sk === "손목") && global.TWCharRules && !global.TWCharRules.isItemPreferredForStyle(it, p.character, p.calcType, sk))
          ? " (비추천 · 타 계열)"
          : "";
        return '<option value="' + esc(it.id) + '"' + (it.id === s.itemId ? " selected" : "") + ">" + esc(it.name) + (it.tier ? " [" + esc(it.tier) + "]" : "") + esc(subLabel + nonPrefTag) + "</option>";
      }).join("");

      var curEnhLv = Math.min(15, Math.max(0, Math.round(Number(s.enhanceLevel) || 0)));
      var enhLvOpts = "";
      for (var elv = 0; elv <= 15; elv++) {
        enhLvOpts += '<option value="' + elv + '"' + (elv === curEnhLv ? " selected" : "") + ">+" + elv + "강</option>";
      }
      var showEnhSel = sk === "무기" || sk === "갑옷" || curEnhLv > 0;
      var curEnch = s.enchantMode || "primary_max";
      var enchOpts = ENCHANT_MODES.map(function (em) {
        return '<option value="' + esc(em.key) + '"' + (em.key === curEnch ? " selected" : "") + ">" + esc(em.label) + "</option>";
      }).join("");
      var limitHint = selItem ? getItemLimitHint(selItem, ev.typeCfg) : "";

      var slotAllowedAbilities = _abilities.filter(function (a) { return isAbilityAllowedForSlot(a, sk); });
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
        }).join("");

        var addOpts = '<option value="-1">기본 효과만</option>';
        var addValInput = "";
        if (curAb && Array.isArray(curAb.parsedAdd) && curAb.parsedAdd.length > 0) {
          addOpts += curAb.parsedAdd.map(function (ae, ai) {
            return '<option value="' + ai + '"' + (Number(cur.addIdx) === ai ? " selected" : "") + ">" + esc(ae.raw) + "</option>";
          }).join("");
          if (Number(cur.addIdx) >= 0 && curAb.parsedAdd[Number(cur.addIdx)]) {
            var chosenAdd = curAb.parsedAdd[Number(cur.addIdx)];
            var valShow = Number(cur.addVal) > 0 ? Number(cur.addVal) : chosenAdd.max;
            addValInput = '<input type="number" step="0.5" class="mb-mini-num" title="추가옵션 실제 수치" data-mb-slot="' + esc(sk) + '" data-mb-abil-idx="' + idx + '" data-mb-abil-field="addVal" value="' + esc(valShow) + '" />';
          }
        }
        return (
          '<div class="mb-abil-pair">' +
            '<select class="mb-select" data-mb-slot="' + esc(sk) + '" data-mb-abil-idx="' + idx + '" data-mb-abil-field="id">' + abOpts + "</select>" +
            (curAb ? '<div class="mb-abil-add-row"><select class="mb-select is-sm" data-mb-slot="' + esc(sk) + '" data-mb-abil-idx="' + idx + '" data-mb-abil-field="addIdx">' + addOpts + "</select>" + addValInput + "</div>" : "") +
          "</div>"
        );
      }).join("");

      var slotOptions = getOptionsForSlot(sk);
      var curOptArr = getSlotOptions(s);
      var optRowsHtml = [0, 1, 2].map(function (oIdx) {
        var curE = curOptArr[oIdx] || { id: "", val: 0 };
        var optsHtml = '<option value="">부가옵션 ' + (oIdx + 1) + ' 없음</option>' + slotOptions.map(function (op) {
          return '<option value="' + esc(op.id) + '"' + (op.id === curE.id ? " selected" : "") + ">[" + esc(op.grade) + "] " + esc(op.text) + "</option>";
        }).join("");
        var cOpt = getOptionById(curE.id);
        var valInput = "";
        if (cOpt) {
          var pm3 = parseOptionMeta(cOpt);
          valInput = '<input type="number" step="1" class="mb-mini-num" title="부가옵션 ' + (oIdx + 1) + ' 실제 수치" data-mb-slot="' + esc(sk) + '" data-mb-opt-idx="' + oIdx + '" data-mb-opt-field="val" value="' + esc(Number(curE.val) > 0 ? curE.val : pm3.max) + '" />';
        }
        return (
          '<div class="mb-opt-row">' +
            '<span class="mb-opt-idx">' + (oIdx + 1) + '</span>' +
            '<select class="mb-select is-sm" data-mb-slot="' + esc(sk) + '" data-mb-opt-idx="' + oIdx + '" data-mb-opt-field="id">' + optsHtml + "</select>" +
            valInput +
          "</div>"
        );
      }).join("");

      var quickMaxBtn = limSt.key === "under"
        ? '<button type="button" class="btn btn-sm btn-soft" data-mb-action="quick-max-slot" data-slot="' + esc(sk) + '">⚡ 한계작 맞추기</button>'
        : "";
      var tryOnToolbar = isCompactDetail
        ? (
            '<div class="mb-tryon-controls">' +
              '<button type="button" class="btn btn-sm ' + (_ui.previewMode ? "btn-primary" : "") + '" data-mb-action="toggle-preview-mode" aria-pressed="' + String(_ui.previewMode) + '">' +
                (_ui.previewMode ? "✨ 대보기 ON (미리보기)" : "✨ 대보기(미리보기)") +
              "</button>" +
              '<label class="mb-chip-toggle' + (_ui.keepExtOnTryOn ? " active" : "") + '">' +
                '<input type="checkbox" data-mb-ui-check="keepExtOnTryOn"' + (_ui.keepExtOnTryOn ? " checked" : "") + " />" +
                "<span>현재 어빌·부옵 유지</span>" +
              "</label>" +
              quickMaxBtn +
            "</div>"
          )
        : "";

      var recsHtml = "";
      if (isCompactDetail) {
        var recs = getSlotRecommendations(p, sk);
        _ui.lastRecs = recs;
        recsHtml =
          '<div class="mb-slot-recs">' +
            '<div class="mb-recs-head"><strong>이 부위 추천 업그레이드 TOP 3</strong><span class="meta-hint">직업·계열 규칙 반영 · 클릭 시 즉시 미리보기</span></div>' +
            (recs.length === 0
              ? '<div class="muted-note">현재 부위에서 바로 추천할 상위 업그레이드 후보가 없습니다.</div>'
              : '<div class="mb-recs-grid">' + recs.map(function (rc) {
                  return (
                    '<div class="mb-rec-card">' +
                      '<div class="mb-rec-top">' +
                        '<span class="mb-pill is-cur">' + esc(rc.badge) + "</span>" +
                        '<span class="mb-rec-cost">추정 ~' + esc(String(rc.costEok)) + "억</span>" +
                      "</div>" +
                      '<div class="mb-rec-title">' + esc(rc.title) + "</div>" +
                      '<div class="mb-rec-stats">' +
                        (rc.isCoeffBasis
                          ? ('<strong class="' + (rc.deltaCoeff > 0 ? "is-pos" : "") + '">계수 ' + fmtSigned(rc.deltaCoeff) + " (" + fmtSigned(rc.dmgPct, "%") + ")</strong>")
                          : ('<strong class="' + (rc.dmgPct > 0 ? "is-pos" : "") + '">Δ딜 ' + fmtSigned(rc.dmgPct, "%") + "</strong>" + (rc.deltaCoeff ? ('<span>계수 ' + fmtSigned(rc.deltaCoeff) + "</span>") : ""))) +
                        '<span>명 ' + fmtSigned(rc.deltaAcc) + " · 크 " + fmtSigned(rc.deltaCrit) + "</span>" +
                      "</div>" +
                      '<div class="mb-rec-foot">' +
                        '<span class="meta-hint">10억당 ' + (rc.effPer10Eok >= 0 ? "+" : "") + rc.effPer10Eok.toFixed(1) + "%</span>" +
                        '<button type="button" class="btn btn-sm btn-soft" data-mb-action="tryon-rec" data-rec-id="' + esc(rc.id) + '" data-slot="' + esc(sk) + '">✨ 대보기</button>' +
                      "</div>" +
                    "</div>"
                  );
                }).join("") + "</div>") +
          "</div>";
      }

      var headHtml = isCompactDetail
        ? (
            '<div class="mb-slot-head is-editor-head">' +
              '<div class="mb-slot-head-row1">' +
                '<label class="mb-slot-check">' +
                  '<input type="checkbox" data-mb-slot="' + esc(sk) + '" data-mb-slot-field="enabled"' + (s.enabled !== false ? " checked" : "") + " />" +
                  "<strong>" + esc(sk) + "</strong>" +
                "</label>" +
                renderThumb(selItem && selItem.icon, sk.slice(0, 1)) +
                '<span class="limit-badge ' + limSt.badgeCls + '" title="' + esc(limSt.tooltip) + '">' + esc(limSt.shortLabel) + "</span>" +
                (mmInfo.mismatch ? '<span class="mb-pill is-mismatch" title="' + esc(mmInfo.reason) + '">⚠️ 계열 불일치</span>' : "") +
                (isTryOnThisSlot ? '<span class="mb-pill is-tryon-pill">✨ 미리보기</span>' : "") +
                (selItem && selItem.specialEffect ? ('<span class="mb-pill is-ok">' + esc(selItem.specialEffect) + "</span>") : "") +
                '<span class="mb-slot-sum">계수 ' + fmtNum(sb.coeff) + " · 명중 " + fmtNum(sb.acc) + " · 크리 " + fmtNum(sb.crit) + "</span>" +
              "</div>" +
              '<div class="mb-slot-head-row2">' +
                '<select class="mb-select mb-item-select" data-mb-slot="' + esc(sk) + '" data-mb-slot-field="itemId">' + itemOpts + "</select>" +
                (showEnhSel ? ('<select class="mb-select is-sm mb-enh-lv-select" title="장비 강화 단계 (+0~+15)" data-mb-slot="' + esc(sk) + '" data-mb-slot-field="enhanceLevel">' + enhLvOpts + "</select>") : "") +
                '<select class="mb-select is-sm mb-ench-select" title="작 단계 선택" data-mb-slot="' + esc(sk) + '" data-mb-slot-field="enchantMode">' + enchOpts + "</select>" +
                '<label class="mb-polish-toggle"><input type="checkbox" data-mb-slot="' + esc(sk) + '" data-mb-slot-field="polished"' + (s.polished ? " checked" : "") + " />연마/광택(+10)</label>" +
                (limitHint ? '<span class="mb-limit-hint">' + esc(limitHint) + "</span>" : "") +
              "</div>" +
            "</div>"
          )
        : (
            '<div class="mb-slot-head">' +
              '<label class="mb-slot-check">' +
                '<input type="checkbox" data-mb-slot="' + esc(sk) + '" data-mb-slot-field="enabled"' + (s.enabled !== false ? " checked" : "") + " />" +
                "<strong>" + esc(sk) + "</strong>" +
              "</label>" +
              renderThumb(selItem && selItem.icon, sk.slice(0, 1)) +
              '<span class="limit-badge ' + limSt.badgeCls + '" title="' + esc(limSt.tooltip) + '">' + esc(limSt.shortLabel) + "</span>" +
              (isTryOnThisSlot ? '<span class="mb-pill is-tryon-pill">✨ 미리보기</span>' : "") +
              '<select class="mb-select mb-item-select" data-mb-slot="' + esc(sk) + '" data-mb-slot-field="itemId">' + itemOpts + "</select>" +
              (showEnhSel ? ('<select class="mb-select is-sm mb-enh-lv-select" title="장비 강화 단계 (+0~+15)" data-mb-slot="' + esc(sk) + '" data-mb-slot-field="enhanceLevel">' + enhLvOpts + "</select>") : "") +
              '<select class="mb-select is-sm mb-ench-select" title="작 단계 선택" data-mb-slot="' + esc(sk) + '" data-mb-slot-field="enchantMode">' + enchOpts + "</select>" +
              (selItem && selItem.specialEffect ? ('<span class="mb-pill is-ok">' + esc(selItem.specialEffect) + "</span>") : "") +
              '<label class="mb-polish-toggle"><input type="checkbox" data-mb-slot="' + esc(sk) + '" data-mb-slot-field="polished"' + (s.polished ? " checked" : "") + " />연마/광택(+10)</label>" +
              (limitHint ? '<span class="mb-limit-hint">' + esc(limitHint) + "</span>" : "") +
              '<span class="mb-slot-sum">계수 ' + fmtNum(sb.coeff) + " · 명중 " + fmtNum(sb.acc) + " · 크리 " + fmtNum(sb.crit) + "</span>" +
            "</div>"
          );

      var tryOnCompareCardHtml = "";
      if (isCompactDetail && isTryOnThisSlot && _ui.tryOn.virtualPreset) {
        var vPreset = _ui.tryOn.virtualPreset;
        var vSlot = (vPreset.slots && vPreset.slots[sk]) || {};
        var vItem = getItemById(vSlot.itemId);
        var bEvCmp = evaluateBuild(p);
        var vEvCmp = evaluateBuild(vPreset);
        var dCmp = computeTryOnDiff(bEvCmp, vEvCmp, p.etaLevel, vPreset.etaLevel);
        var curTt = buildIngameTooltipCheck(s, selItem, ev.typeCfg);
        var nxtTt = buildIngameTooltipCheck(vSlot, vItem, ev.typeCfg);
        var dPrimStat = nxtTt.total - curTt.total;
        var isUnpCmp = bEvCmp.activeBoss && (bEvCmp.totals.totalCoeff <= bEvCmp.activeBoss.effDef) && (vEvCmp.totals.totalCoeff <= vEvCmp.activeBoss.effDef);
        var effPctVal = isUnpCmp ? ((dCmp.deltaCoeff / Math.max(1, bEvCmp.totals.totalCoeff)) * 100) : dCmp.deltaDmgPct;
        var effCost = Math.max(0.2, Number(_ui.tryOn.costEok) || 0);
        var effPer10Txt = effCost > 0 ? (fmtSigned((effPctVal / effCost) * 10, "%")) : "-";
        var tryOnEnchSel = _ui.tryOn.itemId
          ? ('<select class="mb-select is-sm mb-tryon-ench-sel" data-mb-tryon-ench="1" aria-label="미리보기 작 모드">' +
              ENCHANT_PRESET_KEYS.map(function (mk) {
                var em = ENCHANT_MODES.find(function (x) { return x.key === mk; });
                return '<option value="' + esc(mk) + '"' + (mk === _ui.tryOn.enchantMode ? " selected" : "") + ">" + esc(em ? em.shortLabel : mk) + "</option>";
              }).join("") +
            "</select>")
          : "";
        tryOnCompareCardHtml =
          '<div class="mb-tryon-slot-card">' +
            '<div class="mb-tryon-slot-head">' +
              '<strong>[선택 슬롯: ' + esc(sk) + ' · 가상 비교 중]</strong>' +
              '<div class="mb-tryon-actions">' +
                '<button type="button" class="btn btn-sm btn-primary" data-mb-action="apply-tryon">✅ 적용</button>' +
                '<button type="button" class="btn btn-sm" data-mb-action="cancel-tryon">↩ 취소</button>' +
              "</div>" +
            "</div>" +
            '<div class="mb-tryon-compare-rows">' +
              '<div class="mb-tc-row"><span class="mb-tc-lbl">현재:</span><strong>' + esc(selItem ? selItem.name : "미장착") + '</strong><span class="mb-tc-val">(' + esc(curTt.statName) + " " + curTt.total + ")</span></div>" +
              '<div class="mb-tc-row is-next"><span class="mb-tc-lbl">변경:</span><strong>' + esc(vItem ? vItem.name : _ui.tryOn.label) + "</strong>" + tryOnEnchSel + '<span class="mb-tc-val">(' + esc(nxtTt.statName) + " " + nxtTt.total + ")</span></div>" +
            "</div>" +
            '<div class="mb-tryon-bullets">' +
              '<div>• ' + esc(nxtTt.statName) + ' <strong>' + fmtSigned(dPrimStat) + '</strong> · 명중 <strong>' + fmtSigned(dCmp.deltaAcc) + '</strong> · 크리 <strong>' + fmtSigned(dCmp.deltaCrit) + '</strong> · 계수 <strong>' + fmtSigned(dCmp.deltaCoeff) + "</strong></div>" +
              '<div>• ' + (isUnpCmp ? "계수 성장" : "딜 변화") + ' <strong class="' + (effPctVal >= 0 ? "is-pos" : "is-neg") + '">' + fmtSigned(effPctVal, "%") + '</strong>' + (effCost > 0 ? (' · 추정 ~' + effCost + '억 · 10억당 효율 <strong>' + effPer10Txt + '</strong>') : "") + "</div>" +
              '<div>• 어빌/부옵: <label class="mb-inline-keep"><input type="checkbox" data-mb-ui-check="keepExtOnTryOn"' + (_ui.keepExtOnTryOn ? " checked" : "") + " /> 현재 슬롯 그대로 유지</label></div>" +
            "</div>" +
          "</div>";
      }

      return (
        '<div class="mb-slot-card' + (s.enabled === false ? " is-disabled" : "") + (isCompactDetail ? " mb-slot-editor" : "") + (isTryOnThisSlot ? " is-tryon-slot" : "") + (mmInfo.mismatch ? " is-mismatch-slot" : "") + '">' +
          (mmInfo.mismatch ? ('<div class="mb-mismatch-bar"><span>⚠️ ' + esc(mmInfo.reason) + '</span><button type="button" class="btn btn-sm" data-mb-action="fix-slot-mismatch" data-slot="' + esc(sk) + '">⚡ 정석 장비로 교체</button></div>') : "") +
          tryOnCompareCardHtml +
          (isCompactDetail ? '<div class="mb-tooltip-check">' + esc(tooltipInfo.text) + "</div>" : "") +
          headHtml +
          tryOnToolbar +
          '<div class="mb-slot-nums">' +
            '<label><span>주 기본</span><input type="number" data-mb-slot="' + esc(sk) + '" data-mb-slot-field="baseP" value="' + esc(s.baseP || 0) + '" /></label>' +
            '<label><span>주 인챈</span><input type="number" data-mb-slot="' + esc(sk) + '" data-mb-slot-field="enchP" value="' + esc(s.enchP || 0) + '" /></label>' +
            '<label><span>부 기본</span><input type="number" data-mb-slot="' + esc(sk) + '" data-mb-slot-field="baseS" value="' + esc(s.baseS || 0) + '" /></label>' +
            '<label><span>부 인챈</span><input type="number" data-mb-slot="' + esc(sk) + '" data-mb-slot-field="enchS" value="' + esc(s.enchS || 0) + '" /></label>' +
            '<label><span>명중</span><input type="number" data-mb-slot="' + esc(sk) + '" data-mb-slot-field="baseAcc" value="' + esc(s.baseAcc || 0) + '" /></label>' +
            '<label><span>크리</span><input type="number" data-mb-slot="' + esc(sk) + '" data-mb-slot-field="baseCrit" value="' + esc(s.baseCrit || 0) + '" /></label>' +
            '<label><span>물방</span><input type="number" data-mb-slot="' + esc(sk) + '" data-mb-slot-field="baseDef" value="' + esc(s.baseDef || 0) + '" /></label>' +
            '<label><span>마방</span><input type="number" data-mb-slot="' + esc(sk) + '" data-mb-slot-field="baseMr" value="' + esc(s.baseMr || 0) + '" /></label>' +
            '<label><span>회피</span><input type="number" data-mb-slot="' + esc(sk) + '" data-mb-slot-field="baseEva" value="' + esc(s.baseEva || 0) + '" /></label>' +
            '<label><span>시에나%</span><input type="number" step="0.5" data-mb-slot="' + esc(sk) + '" data-mb-slot-field="sienaPct" value="' + esc(s.sienaPct || 0) + '" /></label>' +
          "</div>" +
          '<div class="mb-slot-ext">' +
            '<div class="mb-ext-group">' +
              (isCompactDetail ? '<div class="mb-ext-label">어빌리티 (최대 2개)</div>' : "") +
              '<div class="mb-abil-col">' + abilSelectHtml + "</div>" +
            "</div>" +
            '<div class="mb-ext-group">' +
              (isCompactDetail ? '<div class="mb-ext-label">부가옵션 (최대 3줄)</div>' : "") +
              '<div class="mb-opt-col">' + optRowsHtml + "</div>" +
            "</div>" +
          "</div>" +
          recsHtml +
        "</div>"
      );
    }

    var changedKeys = getToBeChangedKeys(p);
    var tobePresetObj = changedKeys.length > 0 ? (buildToBePreset(p) || p) : p;
    var tobeEvObj = changedKeys.length > 0 ? (displayEv || evaluateBuild(tobePresetObj)) : ev;
    var totalCostEok = changedKeys.length > 0 ? getToBeTotalCostEok(p) : 0;
    var drawerMode = _ui.slotDrawer.mode === "asis" ? "asis" : "tobe";
    var activeDrawerSlot = SLOTS.indexOf(_ui.slotDrawer.slot) >= 0 ? _ui.slotDrawer.slot : "무기";

    var asisCardsHtml = SLOTS.map(function (sk) {
      var s = p.slots[sk] || {};
      var selItem = getItemById(s.itemId);
      var limSt = getSlotLimitStatus(s, selItem, ev.typeCfg);
      var pdMm = getSlotStyleMismatch(sk, selItem, p);
      var isSel = _ui.slotDrawer.open && drawerMode === "asis" && activeDrawerSlot === sk;
      var isUnderHi = _ui.highlightUnderLimit && limSt.key === "under";
      var enhTag = Number(s.enhanceLevel) > 0 ? (" +" + Math.round(Number(s.enhanceLevel))) : "";
      var displayName = selItem ? (selItem.name + enhTag) : "미장착";
      return (
        '<button type="button" class="mb-mini-slot is-asis' +
          (s.enabled === false ? " is-disabled" : "") +
          (isSel ? " is-selected" : "") +
          (pdMm.mismatch ? " is-mismatch-slot" : "") +
          (isUnderHi ? " is-under-highlight" : "") +
          '" data-mb-action="open-slot-drawer" data-drawer-mode="asis" data-slot="' + esc(sk) + '" title="' + esc(limSt.tooltip || "") + '">' +
          '<div class="mb-mini-top"><span>' + esc(sk) + "</span>" +
            (pdMm.mismatch ? '<span class="mb-mini-badge is-bad">⚠️</span>' : ('<span class="limit-badge ' + limSt.badgeCls + '">' + esc(limSt.shortLabel) + "</span>")) +
          "</div>" +
          '<div class="mb-mini-body">' +
            renderThumb(selItem && selItem.icon, sk.slice(0, 1), "mb-thumb is-sm") +
            '<strong>' + esc(displayName) + "</strong>" +
          "</div>" +
        "</button>"
      );
    }).join("");

    var tobeCardsHtml = SLOTS.map(function (sk) {
      var isChg = changedKeys.indexOf(sk) >= 0;
      var s = isChg ? _ui.tobe.slots[sk] : (p.slots[sk] || {});
      var selItem = getItemById(s.itemId);
      var isSel = _ui.slotDrawer.open && drawerMode === "tobe" && activeDrawerSlot === sk;
      var enhTag = Number(s.enhanceLevel) > 0 ? (" +" + Math.round(Number(s.enhanceLevel))) : "";
      var isEmptyUnchg = !isChg && (!selItem || !s.itemId);
      var displayName = isChg ? (selItem ? (selItem.name + enhTag) : "미장착") : (isEmptyUnchg ? "(빈 슬롯)" : "(동일)");
      var marginalHtml = "";
      var subHtml = "";
      var cardTitle = "";
      if (isChg) {
        var mp = computeSlotMarginalPct(p, ev, sk);
        var tbLim = getSlotLimitStatus(s, selItem, tobeEvObj.typeCfg);
        var useCoeffFallback = Math.abs(mp.dmgPct) < 0.05 && Math.abs(mp.coeffPct) >= 0.05;
        var badgeVal = useCoeffFallback ? mp.coeffPct : mp.dmgPct;
        var mpCls = badgeVal > 0.05 ? "is-pos" : (badgeVal < -0.05 ? "is-neg" : "");
        var badgePrefix = useCoeffFallback ? "계수 " : "딜 ";
        var lockSuffix = useCoeffFallback ? (mp.isCapLocked ? " (맥뎀)" : (mp.isUnpiercedLocked ? " (미관통)" : "")) : "";
        var arrow = (!lockSuffix) ? (badgeVal > 0.05 ? " ▲" : (badgeVal < -0.05 ? " ▼" : "")) : "";
        marginalHtml = '<span class="mb-mini-delta ' + mpCls + '">' + badgePrefix + (badgeVal >= 0 ? "+" : "") + badgeVal.toFixed(1) + "%" + arrow + lockSuffix + "</span>";
        cardTitle = (mp.isCapLocked ? "에타 맥뎀 도달 · " : (mp.isUnpiercedLocked ? "방어 미관통 · " : "")) +
          "계수 " + (mp.coeffPct >= 0 ? "+" : "") + mp.coeffPct.toFixed(1) + "% · 딜 " + (mp.dmgPct >= 0 ? "+" : "") + mp.dmgPct.toFixed(1) + "%" +
          (mp.isCapLocked ? (" · 캡전 원시딜 " + (mp.rawDmgPct >= 0 ? "+" : "") + mp.rawDmgPct.toFixed(1) + "%") : "");
        subHtml = '<div class="mb-mini-sub">' +
          '<span class="limit-badge ' + tbLim.badgeCls + '">' + esc(tbLim.shortLabel) + "</span>" +
          ((!useCoeffFallback && Math.abs(mp.coeffPct) >= 0.05) ? ('<span class="mb-mini-sub-stat">계수 ' + (mp.coeffPct >= 0 ? "+" : "") + mp.coeffPct.toFixed(1) + "%</span>") : "") +
        "</div>";
      }
      return (
        '<button type="button" class="mb-mini-slot is-tobe' +
          (isChg ? " is-changed" : " is-unchanged") +
          (isSel ? " is-selected" : "") +
          '" data-mb-action="open-slot-drawer" data-drawer-mode="tobe" data-slot="' + esc(sk) + '"' + (cardTitle ? (' title="' + esc(cardTitle) + '"') : "") + ">" +
          '<div class="mb-mini-top"><span>' + esc(sk) + (isChg ? " ✨" : "") + "</span>" + marginalHtml + "</div>" +
          '<div class="mb-mini-body">' +
            renderThumb(selItem && selItem.icon, sk.slice(0, 1), "mb-thumb is-sm") +
            '<strong>' + esc(displayName) + "</strong>" +
          "</div>" +
          subHtml +
        "</button>"
      );
    }).join("");

    // Column 3: Analytics Panel (① 변화량 막대 ② 목표 컷 게이지 ③ 새 던전 & 비용 ④ 5각 레이더 ⑤ Diff 요약)
    var effDiff = diffObj || computeTryOnDiff(ev, tobeEvObj, p.etaLevel, tobePresetObj.etaLevel, p.hudMode);
    var activeMonster = resolveSelectedMonster(p);
    var isHuntMode = activeMonster && activeMonster.entityType === "mob";
    var damageBossId = activeMonster && activeMonster.calcDamageBossId;
    var oneKillId = activeMonster && activeMonster.onekillGroundId;
    var okB = oneKillId && ev.onekill.rows.find(function (row) { return row.id === oneKillId; });
    var okA = oneKillId && tobeEvObj.onekill.rows.find(function (row) { return row.id === oneKillId; });
    var anBaseD = isHuntMode ? (okB && okB.huntDamage) : (ev.activeBoss.id === damageBossId && ev.damage);
    var anTobeD = isHuntMode ? (okA && okA.huntDamage) : (tobeEvObj.activeBoss.id === damageBossId && tobeEvObj.damage);
    var damageKnown = activeMonster && hasDamageModel(activeMonster) && anBaseD && anTobeD;
    var monsterCuts = (activeMonster && activeMonster.cuts) || {};
    var targetCuts = {
      coeff: damageKnown ? (isHuntMode ? anTobeD.effCut : tobeEvObj.activeBoss.effCut) : null,
      acc: monsterCuts.accMin,
      crit: monsterCuts.critMin,
      hp: monsterCuts.hpMin
    };
    var dmgDeltaPct = damageKnown ? ((anTobeD.totalSkillDmg / Math.max(1, anBaseD.totalSkillDmg)) - 1) * 100 : 0;
    var dCoeffPct = ev.totals.totalCoeff > 0 ? ((effDiff.deltaCoeff / ev.totals.totalCoeff) * 100) : 0;
    var dDmgRes = Math.round(tobeEvObj.totals.dmgResPct || 0) - Math.round(ev.totals.dmgResPct || 0);
    var dHp = Math.round(tobeEvObj.totals.hp || 0) - Math.round(ev.totals.hp || 0);
    var makeDeltaBar = function (label, pctNum, textLabel, subPairText) {
      var absP = Math.abs(Number(pctNum) || 0);
      var w = (changedKeys.length && absP >= 0.05) ? Math.min(100, Math.max(12, Math.sqrt(absP) * 12)) : 0;
      var cls = (Number(pctNum) || 0) > 0.05 ? "is-pos" : ((Number(pctNum) || 0) < -0.05 ? "is-neg" : "is-flat");
      return (
        '<div class="mb-an-bar-row">' +
          '<span class="mb-an-lbl">' + esc(label) + "</span>" +
          '<div class="mb-an-track"><div class="mb-an-fill ' + cls + '" style="width:' + w.toFixed(1) + '%"></div></div>' +
          '<strong class="mb-an-val ' + cls + '">' + esc(textLabel) + "</strong>" +
          (subPairText ? ('<span class="mb-an-sub">' + esc(subPairText) + "</span>") : "") +
        "</div>"
      );
    };
    var isDmgCapLocked = damageKnown && anBaseD.isCapped && anTobeD.isCapped && Math.abs(dmgDeltaPct) < 0.05;
    var dmgBarLabel = isDmgCapLocked ? "0.0% (맥뎀)" : ((dmgDeltaPct >= 0 ? "+" : "") + dmgDeltaPct.toFixed(1) + "%");
    var specBarsHtml =
      (damageKnown
        ? makeDeltaBar("예상딜", dmgDeltaPct, dmgBarLabel, fmtCompactDmg(anBaseD.totalSkillDmg) + " → " + fmtCompactDmg(anTobeD.totalSkillDmg))
        : makeDeltaBar("예상딜", 0, NO_TARGET_DAMAGE, "")) +
      makeDeltaBar("총 계수", dCoeffPct, (dCoeffPct >= 0 ? "+" : "") + dCoeffPct.toFixed(1) + "%", fmtNum(ev.totals.totalCoeff) + " → " + fmtNum(tobeEvObj.totals.totalCoeff)) +
      makeDeltaBar("명중", effDiff.deltaAcc * 0.6, fmtSigned(effDiff.deltaAcc), fmtNum(ev.totals.acc) + " → " + fmtNum(tobeEvObj.totals.acc)) +
      makeDeltaBar("크리", effDiff.deltaCrit * 0.4, fmtSigned(effDiff.deltaCrit), fmtNum(ev.totals.crit) + " → " + fmtNum(tobeEvObj.totals.crit)) +
      makeDeltaBar("생존/피저", dDmgRes !== 0 ? dDmgRes * 6 : (dHp / 2000), dDmgRes !== 0 ? (fmtSigned(dDmgRes, "%") + (dDmgRes < 0 ? " ▼" : "")) : (dHp !== 0 ? ("HP " + fmtSigned(dHp)) : "0"), "피저 " + Math.round(ev.totals.dmgResPct || 0) + "% → " + Math.round(tobeEvObj.totals.dmgResPct || 0) + "%");

    var makeGauge = function (label, beforeVal, afterVal, targetVal) {
      var tgt = Number(targetVal);
      if (!(tgt > 0)) return "";
      var bp = Math.min(100, Math.round((beforeVal / tgt) * 100));
      var ap = Math.min(100, Math.round((afterVal / tgt) * 100));
      var txt = ap >= 100 ? (bp >= 100 ? "100% 돌파!" : (bp + "% → 100% 돌파!")) : (bp + "% → " + ap + "%");
      return (
        '<div class="mb-an-bar-row">' +
          '<span class="mb-an-lbl">' + esc(label) + "</span>" +
          '<div class="mb-an-track is-gauge">' +
            '<div class="mb-an-gauge-before" style="width:' + bp + '%"></div>' +
            '<div class="mb-an-fill ' + (ap >= 100 ? "is-ok" : "is-tobe") + '" style="width:' + ap + '%"></div>' +
          "</div>" +
          '<strong class="mb-an-val' + (ap >= 100 ? " is-pos" : "") + '">' + esc(txt) + "</strong>" +
        "</div>"
      );
    };
    var makeOneKillGauge = function () {
      var killsB = okB ? Number(okB.kills) || 0 : 0;
      var killsA = okA ? Number(okA.kills) || 0 : 0;
      var pctB = (okB && okB.hp > 0) ? Math.min(100, (okB.dmg / okB.hp) * 100) : 0;
      var pctA = (okA && okA.hp > 0) ? Math.min(100, (okA.dmg / okA.hp) * 100) : 0;
      var kDiff = killsB - killsA;
      var kTxt = "";
      if (okA && okA.isOneKill) {
        kTxt = (okB && okB.isOneKill) ? "1킬 달성! (100%)" : (killsB + "킬 → 1킬 달성!");
      } else if (changedKeys.length === 0) {
        kTxt = killsB + "킬 (" + pctB.toFixed(1) + "%)";
      } else if (kDiff > 0) {
        kTxt = killsB + "킬 → " + killsA + "킬 (-" + kDiff + "킬 단축 · " + pctA.toFixed(1) + "%)";
      } else if (kDiff < 0) {
        kTxt = killsB + "킬 → " + killsA + "킬 (+" + Math.abs(kDiff) + "킬 · " + pctA.toFixed(1) + "%)";
      } else {
        kTxt = killsB + "킬 → " + killsA + "킬 (" + pctB.toFixed(1) + "% → " + pctA.toFixed(1) + "%)";
      }
      var bw = pctB > 0 ? Math.max(2, pctB) : 0;
      var aw = pctA > 0 ? Math.max(2, pctA) : 0;
      return (
        '<div class="mb-an-bar-row is-wide-val">' +
          '<span class="mb-an-lbl">1킬 달성</span>' +
          '<div class="mb-an-track is-gauge">' +
            '<div class="mb-an-gauge-before" style="width:' + bw.toFixed(1) + '%"></div>' +
            '<div class="mb-an-fill ' + (okA && okA.isOneKill ? "is-ok" : "is-tobe") + '" style="width:' + aw.toFixed(1) + '%"></div>' +
          "</div>" +
          '<strong class="mb-an-val' + ((okA && okA.isOneKill) || kDiff > 0 ? " is-pos" : "") + '">' + esc(kTxt) + "</strong>" +
        "</div>"
      );
    };
    var gaugesHtml = damageKnown
      ? makeGauge("관통", ev.totals.totalCoeff, tobeEvObj.totals.totalCoeff, targetCuts.coeff) +
        makeGauge("명중", ev.totals.acc, tobeEvObj.totals.acc, targetCuts.acc) +
        makeGauge("크리", ev.totals.crit, tobeEvObj.totals.crit, targetCuts.crit) +
        (isHuntMode ? makeOneKillGauge() : "")
      : "";
    var targetSummaryHtml = activeMonster
      ? targetConditions(activeMonster, evaluateMonsterChecks(tobeEvObj, tobePresetObj, activeMonster), tobePresetObj)
      : '<p class="meta-hint">선택 대상 없음</p>';

    var unlockChips = (damageKnown ? (effDiff.cutTransitions || []).filter(function (ct) { return ct.id === damageBossId; }) : []).map(function (ct) {
      return '<span class="mb-tryon-badge is-' + ct.dir + '">' + esc(ct.text) + "</span>";
    }).join("") + (effDiff.capWarnings || []).map(function (w) {
      return '<span class="mb-tryon-badge is-' + w.level + '">' + esc(w.text) + "</span>";
    }).join("");
    var effPer10 = totalCostEok > 0 ? ((dmgDeltaPct / totalCostEok) * 10) : 0;

    var diffSummaryHtml = "";
    if (changedKeys.length === 0) {
      var eqCnt = 0, fixedCnt = 0, underCnt = 0;
      SLOTS.forEach(function (skSum) {
        var sSum = p.slots[skSum] || {};
        var itSum = getItemById(sSum.itemId);
        if (itSum) {
          eqCnt++;
          var stSum = getSlotLimitStatus(sSum, itSum, ev.typeCfg);
          if (stSum.key === "fixed") fixedCnt++;
          else if (stSum.key === "under") underCnt++;
        }
      });
      diffSummaryHtml =
        '<div class="mb-an-diff-box is-empty">' +
          "<strong>현장비 요약:</strong> 장착 " + eqCnt + "/10부위 · [E] 고정 " + fixedCnt + "부위 · 한계 미달 " + underCnt + "부위" +
        "</div>";
    } else {
      diffSummaryHtml =
        '<div class="mb-an-diff-box">' +
          changedKeys.map(function (skD) {
            var aSl = p.slots[skD] || {};
            var tSl = _ui.tobe.slots[skD] || {};
            var aIt = getItemById(aSl.itemId);
            var tIt = getItemById(tSl.itemId);
            var aNm = aIt ? (aIt.name + (Number(aSl.enhanceLevel) > 0 ? (" +" + Math.round(Number(aSl.enhanceLevel))) : "")) : "미장착";
            var tNm = tIt ? (tIt.name + (Number(tSl.enhanceLevel) > 0 ? (" +" + Math.round(Number(tSl.enhanceLevel))) : "")) : "미장착";
            var emD = ENCHANT_MODES.find(function (m) { return m.key === tSl.enchantMode; });
            var tbLimD = getSlotLimitStatus(tSl, tIt, tobeEvObj.typeCfg);
            var enchNote = tbLimD.key === "fixed" ? "[E] 고정" : (emD ? emD.label : "작 변경");
            var extKept = (JSON.stringify(aSl.abilities || []) === JSON.stringify(tSl.abilities || [])) &&
              (JSON.stringify(getSlotOptions(aSl)) === JSON.stringify(getSlotOptions(tSl)));
            var sbA = ev.slotBreakdown[skD] || {};
            var sbT = tobeEvObj.slotBreakdown[skD] || {};
            var dP = Math.round(sbT.effP || 0) - Math.round(sbA.effP || 0);
            var dC = Math.round(sbT.coeff || 0) - Math.round(sbA.coeff || 0);
            var dAc = Math.round(sbT.acc || 0) - Math.round(sbA.acc || 0);
            var dCr = Math.round(sbT.crit || 0) - Math.round(sbA.crit || 0);
            var chips = [];
            if (dP !== 0) chips.push(esc(ev.typeCfg.primaryKey) + " " + fmtSigned(dP));
            if (dC !== 0) chips.push("계수 " + fmtSigned(dC));
            if (dAc !== 0) chips.push("명중 " + fmtSigned(dAc));
            if (dCr !== 0) chips.push("크리 " + fmtSigned(dCr));
            return (
              '<div class="mb-an-diff-item">' +
                '<div class="mb-an-diff-line"><strong>' + esc(skD) + ":</strong> " + esc(aNm) + " → <b>" + esc(tNm) + '</b> <span class="mb-an-diff-meta">(' + esc(enchNote) + " · " + (extKept ? "어빌/부옵 유지" : "어빌/부옵 변경") + ")</span></div>" +
                (chips.length ? ('<div class="mb-an-diff-chips">' + chips.map(function (c) { return "<span>" + c + "</span>"; }).join("") + "</div>") : "") +
              "</div>"
            );
          }).join("") +
        "</div>";
    }

    var analyticsColHtml =
      '<div class="mb-sim-col is-analytics">' +
        '<div class="mb-sim-col-head"><strong>📊 변경 시 수치 분석 그래프</strong></div>' +
        '<div class="mb-an-block">' +
          '<div class="mb-an-title">① 스펙 변화량 막대 (Before / After)</div>' +
          specBarsHtml +
        "</div>" +
        '<div class="mb-an-block">' +
          '<div class="mb-an-title">② ' + (activeMonster ? esc(activeMonster.name) : "목표") + (gaugesHtml ? " 컷 달성 게이지" : "") + "</div>" +
          (gaugesHtml || targetSummaryHtml) +
        "</div>" +
        '<div class="mb-an-block">' +
          '<div class="mb-an-title">③ 목표 진입 변화 &amp; 비용</div>' +
          (changedKeys.length === 0
            ? ('<p class="meta-hint mb-an-empty">TO-BE(변경안) 슬롯을 클릭해 장비를 대보면 변화량 그래프·던전 컷·가성비가 실시간 계산됩니다.</p>' +
               '<button type="button" class="btn btn-sm btn-primary mb-side-doping-btn" data-mb-action="quick-tobe-best">✨ 추천 업그레이드 1순위 대보기</button>')
            : (
                (unlockChips ? ('<div class="mb-tryon-badges">' + unlockChips + "</div>") : '<p class="meta-hint">목표 진입 변화 없음</p>') +
                '<div class="mb-an-cost-grid">' +
                  '<div><span>💰 예상 비용</span><strong>약 ' + fmtNum(totalCostEok) + "억</strong></div>" +
                  (damageKnown ? '<div><span>⚡ 10억당 딜</span><strong class="' + (effPer10 >= 0 ? "is-pos" : "is-neg") + '">' + (effPer10 >= 0 ? "+" : "") + effPer10.toFixed(1) + "%</strong></div>" : "") +
                "</div>"
              )) +
        "</div>" +
        '<div class="mb-an-block">' +
          '<div class="mb-an-title">④ 5각 밸런스 레이더</div>' +
          (damageKnown ? renderBalanceRadarSvg(ev, tobeEvObj, anBaseD, anTobeD, targetCuts) : '<p class="meta-hint">' + NO_TARGET_DAMAGE + '</p>') +
        "</div>" +
        '<div class="mb-an-block">' +
          '<div class="mb-an-title">⑤ 변경 내역 Diff 요약</div>' +
          diffSummaryHtml +
        "</div>" +
      "</div>";

    var sim3Html =
      '<div class="mb-sim3-grid">' +
        '<div class="mb-sim-col is-asis">' +
          '<div class="mb-sim-col-head"><strong>🔵 AS-IS · 현장비</strong><span class="mb-pill is-cur">클릭 수정</span></div>' +
          '<div class="mb-mini-pd-grid">' + asisCardsHtml + "</div>" +
        "</div>" +
        '<div class="mb-sim-col is-tobe">' +
          '<div class="mb-sim-col-head">' +
            '<strong>🟣 TO-BE · 변경안 (' + changedKeys.length + "부위)</strong>" +
            '<div class="mb-sim-col-btns">' +
              '<button type="button" class="btn btn-sm" data-mb-action="reset-tobe"' + (changedKeys.length ? "" : " disabled") + ">↺ 원복</button>" +
              '<button type="button" class="btn btn-sm btn-primary" data-mb-action="commit-tobe"' + (changedKeys.length ? "" : " disabled") + ">✅ 확정적용</button>" +
            "</div>" +
          "</div>" +
          '<div class="mb-mini-pd-grid">' + tobeCardsHtml + "</div>" +
        "</div>" +
        analyticsColHtml +
      "</div>";

    var slotRowsHtml = _ui.equipLayout === "list"
      ? SLOTS.map(function (sk) { return buildSlotEditorHtml(sk, false, p, ev); }).join("")
      : sim3Html;

    var drawerEditPreset = drawerMode === "tobe" ? tobePresetObj : p;
    var drawerEditEv = drawerMode === "tobe" ? tobeEvObj : ev;
    var isDrawerSlotChanged = changedKeys.indexOf(activeDrawerSlot) >= 0;
    var slotDrawerHtml = _ui.slotDrawer.open
      ? (
          '<div class="mb-slot-drawer-backdrop open" data-mb-action="close-slot-drawer" aria-hidden="true"></div>' +
          '<aside class="mb-slot-drawer is-' + drawerMode + '" id="mbSlotDrawer" role="dialog" aria-modal="true" aria-label="슬롯 상세 편집기">' +
            '<div class="mb-slot-drawer-head">' +
              '<div>' +
                '<span class="mb-pill ' + (drawerMode === "tobe" ? "is-tryon-pill" : "is-cur") + '">' + (drawerMode === "tobe" ? "🟣 TO-BE 변경안" : "🔵 AS-IS 현장비") + "</span> " +
                "<strong>" + esc(activeDrawerSlot) + " 상세 편집</strong>" +
              "</div>" +
              '<div class="mb-slot-drawer-actions">' +
                '<div class="mb-hud-mode-seg">' +
                  '<button type="button" class="mb-hud-mode-btn' + (drawerMode === "asis" ? " is-active" : "") + '" data-mb-action="switch-slot-drawer-mode" data-drawer-mode="asis">현장비</button>' +
                  '<button type="button" class="mb-hud-mode-btn' + (drawerMode === "tobe" ? " is-active" : "") + '" data-mb-action="switch-slot-drawer-mode" data-drawer-mode="tobe">변경안</button>' +
                "</div>" +
                ((drawerMode === "tobe" && isDrawerSlotChanged) ? '<button type="button" class="btn btn-sm" data-mb-action="reset-tobe-slot" data-slot="' + esc(activeDrawerSlot) + '">↺ 원복</button>' : "") +
                '<button type="button" class="btn btn-sm" data-mb-action="close-slot-drawer" aria-label="편집기 닫기">✕</button>' +
              "</div>" +
            "</div>" +
            '<div class="mb-slot-drawer-body">' +
              buildSlotEditorHtml(activeDrawerSlot, true, drawerEditPreset, drawerEditEv) +
            "</div>" +
          "</aside>"
        )
      : "";

    var ig = p.ingameCheck || { open: false, mr: 0, def: 0, acc: 0, eva: 0 };
    var diagMetrics = [
      { key: "mr", label: "마법 방어 (장착)", ingame: Number(ig.mr) || 0, tool: Math.round(ev.totals.equipOnlyMr || 0), breakdown: SLOTS.map(function (sk) { var b0 = ev.slotBreakdown[sk]; return b0 && b0.enabled && b0.mr > 0 ? (sk + " " + Math.round(b0.mr)) : ""; }).filter(Boolean).join(" · ") },
      { key: "def", label: "물리 방어 (장착)", ingame: Number(ig.def) || 0, tool: Math.round(ev.totals.equipOnlyDef || 0), breakdown: SLOTS.map(function (sk) { var b0 = ev.slotBreakdown[sk]; return b0 && b0.enabled && b0.def > 0 ? (sk + " " + Math.round(b0.def)) : ""; }).filter(Boolean).join(" · ") },
      { key: "acc", label: "명중 보정 (장착+내실)", ingame: Number(ig.acc) || 0, tool: Math.round(ev.totals.equipOnlyAcc || 0), breakdown: "장비/어빌/펫 " + fmtNum(ev.totals.equipTotalAcc) + " + 내실 " + fmtNum(ev.totals.innerAcc) + (Number(p.statBuffs.accFlat) ? (" + 추가 " + fmtNum(p.statBuffs.accFlat)) : "") },
      { key: "eva", label: "회피 보정 (장착)", ingame: Number(ig.eva) || 0, tool: Math.round(ev.totals.equipOnlyEva || 0), breakdown: SLOTS.map(function (sk) { var b0 = ev.slotBreakdown[sk]; return b0 && b0.enabled && b0.eva > 0 ? (sk + " " + Math.round(b0.eva)) : ""; }).filter(Boolean).join(" · ") }
    ];
    var diagAccDiff = (Number(ig.acc) || 0) > 0 ? ((Number(ig.acc) || 0) - Math.round(ev.totals.equipOnlyAcc || 0)) : 0;
    var diagBodyHtml = ig.open
      ? (
          '<div class="mb-diag-inputs">' +
            '<label><span>인게임 마방(장착)</span><input type="number" min="0" data-mb-diag="mr" value="' + esc(ig.mr || 0) + '" placeholder="예: 1568" /></label>' +
            '<label><span>인게임 물방(장착)</span><input type="number" min="0" data-mb-diag="def" value="' + esc(ig.def || 0) + '" placeholder="예: 701" /></label>' +
            '<label><span>인게임 명중 보정</span><input type="number" min="0" data-mb-diag="acc" value="' + esc(ig.acc || 0) + '" placeholder="예: 634" /></label>' +
            '<label><span>인게임 회피 보정</span><input type="number" min="0" data-mb-diag="eva" value="' + esc(ig.eva || 0) + '" placeholder="예: 563" /></label>' +
            (diagAccDiff !== 0 ? '<button type="button" class="btn btn-sm btn-soft" data-mb-action="apply-acc-diff" data-diff="' + diagAccDiff + '">명중 오차(' + fmtSigned(diagAccDiff) + ') 기타 명중에 반영</button>' : "") +
          "</div>" +
          '<div class="mb-table-wrap"><table class="mb-table mb-diag-table"><thead><tr><th>항목</th><th>인게임 장착값</th><th>툴 합계</th><th>오차 (인게임-툴)</th><th>부위별 세부 합산 내역</th></tr></thead><tbody>' +
            diagMetrics.map(function (dm) {
              var diff = dm.ingame > 0 ? (dm.ingame - dm.tool) : null;
              var diffTxt = diff === null ? '<span class="meta-hint">미입력</span>' : (diff === 0 ? '<span class="mb-pill is-ok">일치 (0)</span>' : '<strong class="' + (diff > 0 ? "is-pos" : "is-neg") + '">' + fmtSigned(diff) + "</strong>");
              return "<tr><td><strong>" + dm.label + "</strong></td><td>" + (dm.ingame > 0 ? fmtNum(dm.ingame) : "-") + "</td><td>" + fmtNum(dm.tool) + "</td><td>" + diffTxt + '</td><td class="mb-diag-bd">' + esc(dm.breakdown || "-") + "</td></tr>";
            }).join("") +
          "</tbody></table></div>"
        )
      : "";
    var diagPanelHtml =
      '<div class="mb-diag-box">' +
        '<div class="mb-diag-head">' +
          '<div><strong>인게임 장착 능력치 1:1 오차 진단</strong> <span class="meta-hint">캐릭터 정보창(장착 능력치) 4개 숫자를 넣으면 어느 부위가 얼마나 다른지 자동 대조합니다.</span></div>' +
          '<button type="button" class="btn btn-sm" data-mb-action="toggle-ingame-diag">' + (ig.open ? "접기 ▲" : "오차 진단 열기 ▼") + "</button>" +
        "</div>" +
        diagBodyHtml +
      "</div>";

    // Pet Presets & Skills
    var petPresetBtns = PET_PRESETS.map(function (pp) {
      var act = (p.pet.presetId || "custom") === pp.id;
      return '<button type="button" class="btn btn-sm ' + (act ? "btn-primary" : "") + '" data-mb-action="apply-pet-preset" data-pet-preset="' + esc(pp.id) + '">' + esc(pp.label) + "</button>";
    }).join("");

    var petSkillsHtml = PET_SKILLS.map(function (ps) {
      var on = Boolean(p.pet.skills && p.pet.skills[ps.key]);
      return (
        '<label class="mb-chip-toggle' + (on ? " active" : "") + '">' +
          '<input type="checkbox" data-mb-pet-skill="' + ps.key + '"' + (on ? " checked" : "") + " />" +
          "<strong>" + esc(ps.label) + "</strong><span>" + esc(ps.note) + "</span>" +
        "</label>"
      );
    }).join("");

    // Battle Buff Checklist
    var bb = p.battleBuffs || {};
    var isabelBuffHtml = BATTLE_BUFF_ITEMS.filter(function (x) { return x.bucket === "isabel"; }).map(function (x) {
      var on = Boolean(bb[x.id]);
      return (
        '<label class="mb-chip-toggle' + (on ? " active" : "") + '">' +
          '<input type="checkbox" data-mb-bb="' + esc(x.id) + '"' + (on ? " checked" : "") + " />" +
          "<strong>" + esc(x.label) + "</strong><span>+" + x.pct + "%</span>" +
        "</label>"
      );
    }).join("");
    var normalBuffHtml = BATTLE_BUFF_ITEMS.filter(function (x) { return x.bucket === "normal"; }).map(function (x) {
      var on = Boolean(bb[x.id]);
      return (
        '<label class="mb-chip-toggle' + (on ? " active" : "") + '">' +
          '<input type="checkbox" data-mb-bb="' + esc(x.id) + '"' + (on ? " checked" : "") + " />" +
          "<strong>" + esc(x.label) + "</strong><span>+" + x.pct + "%</span>" +
        "</label>"
      );
    }).join("");
    var extraBuffHtml = BATTLE_BUFF_ITEMS.filter(function (x) { return x.bucket === "base" || x.bucket === "special"; }).map(function (x) {
      var on = Boolean(bb[x.id]);
      var bLabel = x.bucket === "base" ? "기본" : "특수";
      return (
        '<label class="mb-chip-toggle' + (on ? " active" : "") + '">' +
          '<input type="checkbox" data-mb-bb="' + esc(x.id) + '"' + (on ? " checked" : "") + " />" +
          "<strong>" + esc(x.label) + "</strong><span>" + bLabel + " +" + x.pct + "%</span>" +
        "</label>"
      );
    }).join("");

    // Passives & Party
    var passivesHtml = passivesMeta.map(function (pm) {
      if (pm.kind === "toggle") {
        var on = Boolean(p.passives && p.passives[pm.id]);
        return (
          '<label class="mb-chip-toggle' + (on ? " active" : "") + '">' +
            '<input type="checkbox" data-mb-passive="' + esc(pm.id) + '"' + (on ? " checked" : "") + " />" +
            "<strong>" + esc(pm.name) + "</strong>" +
          "</label>"
        );
      }
      var maxLv = Number(pm.maxLv) || (Array.isArray(pm.values) ? pm.values.length - 1 : 10);
      var curLv = Number(p.passives && p.passives[pm.id]) || 0;
      return (
        '<label class="mb-inline-field"><span>' + esc(pm.name) + '</span><input type="number" min="0" max="' + maxLv + '" data-mb-passive-num="' + esc(pm.id) + '" value="' + curLv + '" /></label>'
      );
    }).join("");

    var partyHtml = partyMeta.map(function (sy) {
      var on = Boolean(p.party && p.party[sy.id]);
      return (
        '<label class="mb-chip-toggle' + (on ? " active" : "") + '">' +
          '<input type="checkbox" data-mb-party="' + esc(sy.id) + '"' + (on ? " checked" : "") + " />" +
          "<strong>" + esc(sy.name) + "</strong>" +
        "</label>"
      );
    }).join("");

    var utSide = ev.utility || { activeDopingCount: 0, expTotalMult: 1, rareAddPct: 0, hitBuffCount: 0, bbCount: 0, expCount: 0, rareCount: 0 };
    var activePetSkillsCnt = PET_SKILLS.filter(function (ps) { return Boolean(p.pet && p.pet.skills && p.pet.skills[ps.key]); }).length;
    var petSumTxt = "펫 " + activePetSkillsCnt + " · 렐릭 +" + fmtNum(p.inner.relicAcc) + (p.inner.excavation ? " · 발굴지 ✓" : "");
    var diagInfo = buildSpecDiagMetrics(p, ev);
    var atkWarn = ev.buffLimits.warnings.length > 0;
    var sideAcc = _ui.sideAcc || { char: true, stats: true };

    var sideDrawerHtml =
      '<aside class="mb-side-drawer' + (_ui.sideDrawerOpen ? "" : " is-collapsed") + '" id="mbSideDrawer" aria-label="스탯 · 스킬 · 내실 패널">' +
        '<div class="mb-side-drawer-head">' +
          '<strong>👤 내 스펙 · 내실</strong>' +
          '<button type="button" class="btn btn-sm" data-mb-action="close-side-drawer" aria-label="패널 접기">◀ 접기</button>' +
        "</div>" +
        '<div class="mb-side-drawer-body">' +
          // Accordion 1: Character, Main Skill, Eta
          '<details class="mb-side-acc" id="mbSideAccChar" data-mb-acc="char"' + (sideAcc.char ? " open" : "") + ">" +
            '<summary><span>① 👤 캐릭터 · 주력 스킬 · 에타</span><span class="mb-pill is-cur" data-mb-sum-char="1">' + esc(p.character) + " · 에타 " + esc(p.etaLevel) + "</span></summary>" +
            '<div class="mb-side-acc-body">' +
              '<div class="mb-side-grid-2">' +
                '<label><span>캐릭터</span><select class="mb-select" data-mb-field="character">' + charOpts + "</select></label>" +
                '<label><span>공격 타입</span><select class="mb-select" data-mb-field="calcType">' + typeOpts + "</select></label>" +
                '<label class="is-span2"><span>주력 스킬</span><select class="mb-select" data-mb-field="skillIdx">' + skillOpts + "</select></label>" +
                '<label><span>에타 Lv (0=미개방)</span><input type="number" min="0" max="100" data-mb-field="etaLevel" value="' + esc(p.etaLevel) + '" /></label>' +
                '<label><span>룬 Lv</span><input type="number" min="1" max="100" data-mb-field="runeLevel" value="' + esc(p.runeLevel) + '" /></label>' +
                '<label><span>속성 수치</span><input type="number" min="0" max="999" data-mb-field="element" value="' + esc(p.element) + '" /></label>' +
                '<label><span>스킬 계수%</span><input type="number" min="1" data-mb-field="skillPct" value="' + esc(p.skillPct) + '" /></label>' +
                '<label><span>크리 배율%</span><input type="number" min="1" data-mb-field="critPct" value="' + esc(p.critPct) + '" /></label>' +
                '<label><span>타수</span><input type="number" min="1" max="50" data-mb-field="hits" value="' + esc(p.hits) + '" /></label>' +
                '<label class="is-span2"><span>(연격) 시에나 중딜 감소</span><select class="mb-select" data-mb-field="sienaDelayPct">' +
                  [0, 2, 6, 12, 16].map(function (pct) {
                    return '<option value="' + pct + '"' + (Number(p.sienaDelayPct) === pct ? " selected" : "") + ">" + pct + "%</option>";
                  }).join("") + "</select></label>" +
                '<label class="is-span2"><span>무기 추뎀</span><input type="number" min="0" data-mb-field="weaponAdd" value="' + esc(p.weaponAdd) + '" /></label>' +
                '<label class="mb-chip-toggle is-span2' + (p.combo ? " active" : "") + '"><input type="checkbox" data-mb-field="combo"' + (p.combo ? " checked" : "") + " /><strong>콤보(+15%)</strong></label>" +
              "</div>" +
            "</div>" +
          "</details>" +

          // Accordion 2: 7 Pure Stats (+ 8th summary cell linking to modal)
          '<details class="mb-side-acc" id="mbSideAccStats" data-mb-acc="stats"' + (sideAcc.stats ? " open" : "") + ">" +
            '<summary><span>② 📊 7대 순수 스탯</span><span class="mb-pill is-cur" data-mb-sum-stats="1">' + esc(ev.keyMap.pChar) + " " + fmtNum(ev.effStats[ev.keyMap.pChar]) + " · DEX " + fmtNum(ev.effStats.DEX) + "</span></summary>" +
            '<div class="mb-side-acc-body">' +
              '<div class="mb-side-stat-grid">' + statGridHtml + "</div>" +
              '<div data-mb-pure-stat-warning' + (hasPureStatOverCap(p.stats) ? '' : ' hidden') + '><p class="meta-hint"><strong>⚠️ 순수 스탯 상한(310) 초과 — 버프·성물·크라운 스탯은 도핑/내실에 입력하세요</strong></p></div>' +
            "</div>" +
          "</details>" +

          // ③ ④ ⑤ Modal Launcher Buttons (replace <details> accordions)
          '<button type="button" class="mb-side-modal-trigger" data-spec-modal-tab="pet_inner">' +
            '<span class="mb-side-trigger-lbl">③ 🐾 펫 · 영구 내실</span>' +
            '<span class="mb-side-trigger-right"><span class="mb-pill is-cur" data-mb-sum-pet="1">' + esc(petSumTxt) + '</span><em class="mb-side-acc-ico" aria-hidden="true">↗</em></span>' +
          "</button>" +
          '<button type="button" class="mb-side-modal-trigger" data-spec-modal-tab="passive_cap">' +
            '<span class="mb-side-trigger-lbl">④ ⚡ 패시브 · 시너지 · 6대 한도</span>' +
            '<span class="mb-side-trigger-right"><span class="mb-pill ' + (atkWarn ? "is-warn" : "is-cur") + '" data-mb-sum-atk="1">공피 ' + ev.buffLimits.atkGroup.raw.toFixed(0) + "/" + BUFF_CAPS.atkGroup + '%</span><em class="mb-side-acc-ico" aria-hidden="true">↗</em></span>' +
          "</button>" +
          '<button type="button" class="mb-side-modal-trigger" data-spec-modal-tab="diff_diag">' +
            '<span class="mb-side-trigger-lbl">⑤ 🔍 인게임 능력치 오차 진단</span>' +
            '<span class="mb-side-trigger-right"><span class="mb-pill ' + (diagInfo.mismatchCnt > 0 ? "is-warn" : "is-cur") + '" data-mb-sum-diag="1">' + esc(diagInfo.summaryText) + '</span><em class="mb-side-acc-ico" aria-hidden="true">↗</em></span>' +
          "</button>" +
        "</div>" +
      "</aside>";

    var equipCardHtml =
      '<div class="mb-section-card">' +
        '<div class="mb-section-head">' +
          '<h3>10부위 장비 · 한계작 · 어빌리티(' + _abilities.length + '종) · 부가옵션(' + _options.length + '종)</h3>' +
          '<div class="mb-job-filter-bar">' +
            '<div class="view-mode-toggle" role="group" aria-label="장비 편집 보기 전환">' +
              '<button type="button" class="view-mode-btn' + (_ui.equipLayout === "grid" ? " is-active" : "") + '" data-mb-action="set-equip-layout" data-layout="grid">그리드 편집</button>' +
              '<button type="button" class="view-mode-btn' + (_ui.equipLayout === "list" ? " is-active" : "") + '" data-mb-action="set-equip-layout" data-layout="list">전체 목록</button>' +
            "</div>" +
            '<label class="mb-chip-toggle' + (b.filterByJob ? " active" : "") + '"><input type="checkbox" data-mb-rank-bool="filterByJob"' + (b.filterByJob ? " checked" : "") + " /><strong>직업·계열 필터</strong></label>" +
            '<span class="mb-pill is-cur">' + esc(p.character) + " · " + esc(weaponHint) + "</span>" +
          "</div>" +
        "</div>" +
        '<div class="mb-ench-batch-bar">' +
          '<span class="mb-ench-batch-label is-asis-tag">현장비(AS-IS) 적용:</span>' +
          '<button type="button" class="btn btn-sm btn-primary" data-mb-action="apply-support-aquilus" title="캐릭터·계열에 맞는 [E] 眞-아퀼루스 8부위 + 아카드 오브 + 초월/(上)/전설 어빌 + 부가옵션 3줄 자동 장착">⚡ 지원 아퀼 풀세트 장착</button>' +
          '<button type="button" class="btn btn-sm" data-mb-action="apply-all-enchant" data-ench-mode="primary_max">전체 주스탯 한계작</button>' +
          '<button type="button" class="btn btn-sm" data-mb-action="apply-all-enchant" data-ench-mode="none">전체 떡작</button>' +
          '<button type="button" class="btn btn-sm ' + (_ui.highlightUnderLimit ? "btn-primary" : "") + '" data-mb-action="toggle-under-highlight">미달 부위 강조</button>' +
          '<button type="button" class="btn btn-sm" data-mb-action="apply-all-enchant" data-ench-mode="full_max">전체 풀 한계작</button>' +
        "</div>" +
        slotRowsHtml +
      "</div>";

    return (
      '<div class="mb-workspace-shell' + (_ui.sideDrawerOpen ? "" : " is-drawer-collapsed") + '">' +
        '<div class="mb-side-backdrop' + (_ui.sideDrawerOpen ? " is-open" : "") + '" data-mb-action="close-side-drawer" aria-hidden="true"></div>' +
        sideDrawerHtml +
        (!_ui.sideDrawerOpen ? '<button type="button" class="mb-side-toggle-tab" data-mb-action="toggle-side-drawer" aria-label="스탯·내실 패널 펼치기">▶ 스탯 · 내실 펼치기</button>' : "") +
        '<div class="mb-main-col">' +
          '<div id="mbStickyHudSlot">' + renderStickyHud(ev, displayEv || ev, p, Boolean(isTryOn), diffObj || null) + "</div>" +
          equipCardHtml +
        "</div>" +
        slotDrawerHtml +
      "</div>"
    );
  }

  function renderCompareModeTable(b, p) {
    var slotOpts = SLOTS.map(function (sk) {
      return '<option value="' + esc(sk) + '"' + (sk === b.rankSlot ? " selected" : "") + ">" + esc(sk) + "</option>";
    }).join("");
    var sortSelect =
      '<label><span>정렬 기준</span><select class="mb-select" data-mb-rank="rankSort">' +
        '<option value="dmgPct"' + (b.rankSort === "dmgPct" ? " selected" : "") + ">실효 딜 상승률순</option>" +
        '<option value="acc"' + (b.rankSort === "acc" ? " selected" : "") + ">명중 증가순</option>" +
        '<option value="crit"' + (b.rankSort === "crit" ? " selected" : "") + ">크리 증가순</option>" +
        '<option value="surv"' + (b.rankSort === "surv" ? " selected" : "") + ">생존력순</option>" +
      "</select></label>";

    if (b.compareMode === "equipment") {
      var cmpEnch = b.compareEnchantMode || "primary_max";
      var enchOptsCmp = ENCHANT_PRESET_KEYS.map(function (mk) {
        var em = ENCHANT_MODES.find(function (x) { return x.key === mk; });
        return '<option value="' + esc(mk) + '"' + (mk === cmpEnch ? " selected" : "") + ">" + esc(em.label) + "</option>";
      }).join("");
      var eqRank = rankItemsForSlot(p, b.rankSlot, b.filterByJob, b.rankSort, cmpEnch);
      var stageCards = compareEnchantStagesForSlot(p, b.rankSlot);
      var stageHtml = "";
      if (stageCards.length > 0) {
        var curSlotItem = getItemById(p.slots[b.rankSlot].itemId);
        stageHtml =
          '<div class="mb-stage-wrap">' +
            '<div class="mb-section-head"><strong>현재 장착 장비 한계작 단계 비교 · ' + esc(curSlotItem ? curSlotItem.name : b.rankSlot) + '</strong><span class="meta-hint">카드를 클릭하면 해당 한계작 단계를 즉시 적용합니다.</span></div>' +
            '<div class="mb-stage-grid">' +
              stageCards.map(function (st) {
                var dCls = st.dmgPctDelta > 0.005 ? "is-pos" : (st.dmgPctDelta < -0.005 ? "is-neg" : "");
                return (
                  '<button type="button" class="mb-stage-card' + (st.isCurrent ? " is-current" : "") + '" data-mb-action="apply-slot-enchant" data-ench-mode="' + esc(st.key) + '">' +
                    '<div class="mb-stage-title"><span>' + esc(st.shortLabel) + "</span>" + (st.isCurrent ? '<span class="mb-pill is-cur">현재</span>' : "") + "</div>" +
                    '<div class="mb-stage-dmg ' + dCls + '">' + fmtSigned(st.dmgPctDelta, "%") + "</div>" +
                    '<div class="mb-stage-meta">계수 ' + fmtSigned(st.coeffDelta) + " · 명 " + fmtSigned(st.accDelta) + " · 크 " + fmtSigned(st.critDelta) + "</div>" +
                  "</button>"
                );
              }).join("") +
            "</div>" +
          "</div>";
      }

      var eqRows = eqRank.rows.map(function (r, idx) {
        var dmgCls = r.dmgPctDelta > 0.005 ? "is-pos" : (r.dmgPctDelta < -0.005 ? "is-neg" : "");
        var cutHtml = r.cutChanges.map(function (ct) {
          return '<span class="mb-pill ' + (ct.indexOf("달성") >= 0 ? "is-ok" : "is-bad") + '">' + esc(ct) + "</span>";
        }).join(" ");
        return (
          '<tr class="' + (r.isCurrent ? "is-current-row" : "") + '">' +
            '<td class="mb-rank-num">' + (idx + 1) + "</td>" +
            "<td>" +
              '<div class="mb-ab-cell">' +
                renderThumb(r.item.icon, b.rankSlot.slice(0, 1), "mb-thumb is-sm") +
                "<div><strong>" + esc(r.item.name) + "</strong>" + (r.isCurrent ? ' <span class="mb-pill is-cur">현재</span>' : "") +
                '<div class="mb-ab-sub">' + esc(r.item.tier || "") + (r.item.subType ? " · " + esc(r.item.subType) : "") + "</div></div>" +
              "</div>" +
            "</td>" +
            '<td class="mb-num-col ' + dmgCls + '"><strong>' + fmtSigned(r.dmgPctDelta, "%") + "</strong>" + (r.isCappedAfter ? ' <span class="mb-pill is-warn">캡</span>' : "") + '<div class="mb-ab-sub">' + fmtSigned(r.rawDelta) + "</div></td>" +
            '<td class="mb-num-col">' + fmtSigned(r.coeffDelta) + "</td>" +
            '<td class="mb-num-col">' + fmtSigned(r.accDelta) + " / " + fmtSigned(r.critDelta) + "</td>" +
            '<td class="mb-num-col">방 ' + fmtSigned(r.defDelta) + " · 마방 " + fmtSigned(r.mrDelta) + " · 회피 " + fmtSigned(r.evaDelta) + "</td>" +
            "<td>" + (cutHtml || '<span class="meta-hint">-</span>') + "</td>" +
            '<td><button type="button" class="btn btn-sm ' + (r.isCurrent ? "" : "btn-soft") + '" data-mb-action="apply-item" data-item-id="' + esc(r.item.id) + '">' + (r.isCurrent ? "적용중" : "장착") + "</button></td>" +
          "</tr>"
        );
      }).join("");

      return (
        '<div class="mb-section-head"><h3>장비 교체 효율 순위표 (' + esc(p.character) + " · " + esc(b.rankSlot) + " · " + eqRank.rows.length + '종)</h3><span class="meta-hint">비교 작 기준을 바꿔 노작 vs 한계작 업그레이드 효율을 정확히 비교할 수 있습니다.</span></div>' +
        '<div class="mb-filter-bar">' +
          '<label><span>대상 부위</span><select class="mb-select" data-mb-rank="rankSlot">' + slotOpts + "</select></label>" +
          '<label><span>비교 작 기준</span><select class="mb-select" data-mb-rank="compareEnchantMode">' + enchOptsCmp + "</select></label>" +
          '<label class="mb-chip-toggle' + (b.filterByJob ? " active" : "") + '"><input type="checkbox" data-mb-rank-bool="filterByJob"' + (b.filterByJob ? " checked" : "") + " /><strong>직업·계열 맞춤 필터</strong></label>" +
          sortSelect +
        "</div>" +
        stageHtml +
        '<div class="mb-table-wrap"><table class="mb-table"><thead><tr><th>#</th><th>장비</th><th>실효 딜 변화</th><th>계수</th><th>명중 / 크리</th><th>방어 · 회피</th><th>보스 컷 변화</th><th>적용</th></tr></thead><tbody>' +
          eqRows +
        "</tbody></table></div>"
      );
    }

    if (b.compareMode === "option") {
      var curOptIdx = [0, 1, 2].indexOf(Number(b.rankOptIdx)) >= 0 ? Number(b.rankOptIdx) : 0;
      var opRank = rankOptionsForSlot(p, b.rankSlot, b.rankSort, curOptIdx);
      var opRows = opRank.rows.map(function (r, idx) {
        var dmgCls = r.dmgPctDelta > 0.005 ? "is-pos" : (r.dmgPctDelta < -0.005 ? "is-neg" : "");
        var cutHtml = r.cutChanges.map(function (ct) {
          return '<span class="mb-pill ' + (ct.indexOf("달성") >= 0 ? "is-ok" : "is-bad") + '">' + esc(ct) + "</span>";
        }).join(" ");
        return (
          '<tr class="' + (r.isCurrent ? "is-current-row" : "") + '">' +
            '<td class="mb-rank-num">' + (idx + 1) + "</td>" +
            '<td><strong>[' + esc(r.option.grade) + "] " + esc(r.option.text) + "</strong>" + (r.isCurrent ? ' <span class="mb-pill is-cur">현재</span>' : "") + "</td>" +
            '<td class="mb-num-col ' + dmgCls + '"><strong>' + fmtSigned(r.dmgPctDelta, "%") + "</strong>" + (r.isCappedAfter ? ' <span class="mb-pill is-warn">캡</span>' : "") + '<div class="mb-ab-sub">' + fmtSigned(r.rawDelta) + "</div></td>" +
            '<td class="mb-num-col">' + fmtSigned(r.coeffDelta) + "</td>" +
            '<td class="mb-num-col">' + fmtSigned(r.accDelta) + " / " + fmtSigned(r.critDelta) + "</td>" +
            '<td class="mb-num-col">HP ' + fmtSigned(r.hpDelta) + '<div class="mb-ab-sub">방 ' + fmtSigned(r.defDelta) + " · 마방 " + fmtSigned(r.mrDelta) + " · 피저 " + fmtSigned(r.dmgResDelta, "%") + "</div></td>" +
            "<td>" + (cutHtml || '<span class="meta-hint">-</span>') + "</td>" +
            '<td><button type="button" class="btn btn-sm ' + (r.isCurrent ? "" : "btn-soft") + '" data-mb-action="apply-option" data-option-id="' + esc(r.option.id) + '" data-option-val="' + r.maxVal + '">' + (r.isCurrent ? "적용중" : "장착") + "</button></td>" +
          "</tr>"
        );
      }).join("");

      return (
        '<div class="mb-section-head"><h3>부가옵션 교체 효율 순위표 (' + esc(b.rankSlot) + " · " + (curOptIdx + 1) + "번 줄 · " + opRank.rows.length + '종)</h3><span class="meta-hint">각 부가옵션의 최대 수치 기준으로 현재 스펙 대비 상승률을 계산합니다.</span></div>' +
        '<div class="mb-filter-bar">' +
          '<label><span>대상 부위</span><select class="mb-select" data-mb-rank="rankSlot">' + slotOpts + "</select></label>" +
          '<label><span>부가옵션 줄</span><select class="mb-select" data-mb-rank="rankOptIdx">' +
            '<option value="0"' + (curOptIdx === 0 ? " selected" : "") + ">1번 줄</option>" +
            '<option value="1"' + (curOptIdx === 1 ? " selected" : "") + ">2번 줄</option>" +
            '<option value="2"' + (curOptIdx === 2 ? " selected" : "") + ">3번 줄</option>" +
          "</select></label>" +
          sortSelect +
        "</div>" +
        '<div class="mb-table-wrap"><table class="mb-table"><thead><tr><th>#</th><th>부가옵션</th><th>실효 딜 변화</th><th>계수</th><th>명중 / 크리</th><th>생존 · 유틸</th><th>보스 컷 변화</th><th>적용</th></tr></thead><tbody>' +
          opRows +
        "</tbody></table></div>"
      );
    }

    // Default: Ability ranking
    var groups = getAbilityGroups();
    var groupOpts = groups.map(function (g) {
      return '<option value="' + esc(g) + '"' + (g === b.rankGroupFilter ? " selected" : "") + ">" + esc(g) + "</option>";
    }).join("");
    var ranked = rankAbilitiesForSlot(p, b.rankSlot, b.rankSlotIdx, {
      addMode: b.rankAddMode,
      groupFilter: b.rankGroupFilter,
      sortBy: b.rankSort
    });
    var rowsHtml = ranked.rows.map(function (r, idx) {
      var dmgCls = r.dmgPctDelta > 0.005 ? "is-pos" : (r.dmgPctDelta < -0.005 ? "is-neg" : "");
      var cutHtml = r.cutChanges.map(function (ct) {
        return '<span class="mb-pill ' + (ct.indexOf("달성") >= 0 ? "is-ok" : "is-bad") + '">' + esc(ct) + "</span>";
      }).join(" ");
      return (
        '<tr class="' + (r.isCurrent ? "is-current-row" : "") + '">' +
          '<td class="mb-rank-num">' + (idx + 1) + "</td>" +
          "<td>" +
            '<div class="mb-ab-cell">' +
              renderThumb(r.ability.icon, r.ability.group.slice(0, 1), "mb-thumb is-sm") +
              "<div><strong>" + esc(r.ability.name) + "</strong>" + (r.isCurrent ? ' <span class="mb-pill is-cur">현재</span>' : "") +
              '<div class="mb-ab-sub">' + esc(r.ability.group) + " · 추가: " + esc(r.addLabel) + "</div></div>" +
            "</div>" +
          "</td>" +
          '<td class="mb-num-col ' + dmgCls + '"><strong>' + fmtSigned(r.dmgPctDelta, "%") + "</strong>" + (r.isCappedAfter ? ' <span class="mb-pill is-warn">캡</span>' : "") + '<div class="mb-ab-sub">' + fmtSigned(r.rawDelta) + "</div></td>" +
          '<td class="mb-num-col">' + fmtSigned(r.coeffDelta) + "</td>" +
          '<td class="mb-num-col">' + fmtSigned(r.accDelta) + " / " + fmtSigned(r.critDelta) + "</td>" +
          '<td class="mb-num-col">HP ' + fmtSigned(r.hpDelta) + '<div class="mb-ab-sub">방 ' + fmtSigned(r.defDelta) + " · 마방 " + fmtSigned(r.mrDelta) + " · 피저 " + fmtSigned(r.dmgResDelta, "%") + "</div></td>" +
          "<td>" + (cutHtml || '<span class="meta-hint">-</span>') + "</td>" +
          '<td><button type="button" class="btn btn-sm ' + (r.isCurrent ? "" : "btn-soft") + '" data-mb-action="apply-ability" data-ab-id="' + esc(r.ability.id) + '" data-add-idx="' + r.addIdx + '" data-add-val="' + r.addVal + '">' + (r.isCurrent ? "적용중" : "장착") + "</button></td>" +
        "</tr>"
      );
    }).join("");

    return (
      '<div class="mb-section-head"><h3>어빌리티 교체 효율 자동 순위표 (' + esc(b.rankSlot) + " · 슬롯 " + (b.rankSlotIdx + 1) + ')</h3><span class="meta-hint">현재 내 7스탯·장비·전투 버프 한도를 기준으로 71종을 시뮬레이션합니다.</span></div>' +
      '<div class="mb-filter-bar">' +
        '<label><span>대상 부위</span><select class="mb-select" data-mb-rank="rankSlot">' + slotOpts + "</select></label>" +
        '<label><span>어빌 슬롯</span><select class="mb-select" data-mb-rank="rankSlotIdx">' +
          '<option value="0"' + (b.rankSlotIdx === 0 ? " selected" : "") + ">슬롯 1</option>" +
          '<option value="1"' + (b.rankSlotIdx === 1 ? " selected" : "") + ">슬롯 2</option>" +
        "</select></label>" +
        '<label><span>어빌 그룹</span><select class="mb-select" data-mb-rank="rankGroupFilter">' + groupOpts + "</select></label>" +
        '<label><span>추가옵션 모드</span><select class="mb-select" data-mb-rank="rankAddMode">' +
          '<option value="bestDmg"' + (b.rankAddMode === "bestDmg" ? " selected" : "") + ">최고 딜 조합</option>" +
          '<option value="maxStat"' + (b.rankAddMode === "maxStat" ? " selected" : "") + ">주스탯 최대</option>" +
          '<option value="bestAcc"' + (b.rankAddMode === "bestAcc" ? " selected" : "") + ">명중 최대</option>" +
          '<option value="none"' + (b.rankAddMode === "none" ? " selected" : "") + ">기본 효과만</option>" +
        "</select></label>" +
        sortSelect +
      "</div>" +
      '<div class="mb-table-wrap"><table class="mb-table"><thead><tr><th>#</th><th>어빌리티</th><th>실효 딜 변화</th><th>계수</th><th>명중 / 크리</th><th>생존 · 유틸</th><th>보스 컷 변화</th><th>적용</th></tr></thead><tbody>' +
        rowsHtml +
      "</tbody></table></div>"
    );
  }

  function renderCompareView(b, p, ev) {
    var modeBar =
      '<div class="mb-mode-bar">' +
        COMPARE_MODES.map(function (m) {
          return '<button type="button" class="mb-mode-btn' + (b.compareMode === m.key ? " active" : "") + '" data-mb-action="set-compare-mode" data-mode="' + esc(m.key) + '">' + esc(m.label) + "</button>";
        }).join("") +
      "</div>";

    var pA = b.presets[String(b.compareA)];
    var pB = b.presets[String(b.compareB)];
    var evA = evaluateBuild(pA);
    var evB = evaluateBuild(pB);
    var pOptsA = [1, 2, 3].map(function (i) { return '<option value="' + i + '"' + (b.compareA === i ? " selected" : "") + ">P" + i + " · " + esc(b.presets[String(i)].name) + "</option>"; }).join("");
    var pOptsB = [1, 2, 3].map(function (i) { return '<option value="' + i + '"' + (b.compareB === i ? " selected" : "") + ">P" + i + " · " + esc(b.presets[String(i)].name) + "</option>"; }).join("");

    var rawPctAB = evA.damage.rawTotalSkillDmg > 0 ? ((evB.damage.rawTotalSkillDmg - evA.damage.rawTotalSkillDmg) / evA.damage.rawTotalSkillDmg) * 100 : 0;
    var diffMetrics = [
      { label: "총 계수", a: fmtNum(evA.totals.totalCoeff), b: fmtNum(evB.totals.totalCoeff), d: fmtSigned(evB.totals.totalCoeff - evA.totals.totalCoeff) },
      { label: "캡 전 1스킬 총딜", a: fmtNum(evA.damage.rawTotalSkillDmg), b: fmtNum(evB.damage.rawTotalSkillDmg), d: fmtSigned(rawPctAB, "%") },
      { label: "캡 적용 1스킬 총딜", a: fmtNum(evA.damage.totalSkillDmg), b: fmtNum(evB.damage.totalSkillDmg), d: fmtSigned(evB.damage.totalSkillDmg - evA.damage.totalSkillDmg) },
      { label: "최종 명중", a: fmtNum(evA.totals.acc), b: fmtNum(evB.totals.acc), d: fmtSigned(evB.totals.acc - evA.totals.acc) },
      { label: "최종 크리티컬", a: fmtNum(evA.totals.crit), b: fmtNum(evB.totals.crit), d: fmtSigned(evB.totals.crit - evA.totals.crit) },
      { label: "최종 DEX / AGI", a: fmtNum(evA.effStats.DEX) + " / " + fmtNum(evA.effStats.AGI), b: fmtNum(evB.effStats.DEX) + " / " + fmtNum(evB.effStats.AGI), d: fmtSigned(evB.effStats.DEX - evA.effStats.DEX) + " / " + fmtSigned(evB.effStats.AGI - evA.effStats.AGI) },
      { label: "물방 / 마방", a: fmtNum(evA.totals.def) + " / " + fmtNum(evA.totals.mr), b: fmtNum(evB.totals.def) + " / " + fmtNum(evB.totals.mr), d: fmtSigned(evB.totals.def - evA.totals.def) + " / " + fmtSigned(evB.totals.mr - evA.totals.mr) },
      { label: "피해저항 / 속성", a: fmtNum(evA.totals.dmgResPct) + "% / " + fmtNum(evA.totals.element), b: fmtNum(evB.totals.dmgResPct) + "% / " + fmtNum(evB.totals.element), d: fmtSigned(evB.totals.dmgResPct - evA.totals.dmgResPct, "%") + " / " + fmtSigned(evB.totals.element - evA.totals.element) }
    ].map(function (m) {
      var cls = String(m.d).startsWith("+") ? "is-pos" : (String(m.d).startsWith("-") ? "is-neg" : "");
      return "<tr><td><strong>" + m.label + "</strong></td><td>" + m.a + "</td><td>" + m.b + '</td><td class="' + cls + '"><strong>' + m.d + "</strong></td></tr>";
    }).join("");

    return (
      renderLimitBanner(ev) +
      '<div class="mb-section-card">' +
        modeBar +
        renderCompareModeTable(b, p) +
      "</div>" +
      '<div class="mb-section-card">' +
        '<div class="mb-section-head"><h3>프리셋 비교 (A vs B)</h3><span class="meta-hint">장비·7스탯·어빌·부가옵션·펫·버프가 다른 두 세팅을 나란히 비교합니다.</span></div>' +
        '<div class="mb-filter-bar">' +
          '<label><span>기준 세팅 A</span><select class="mb-select" data-mb-rank="compareA">' + pOptsA + "</select></label>" +
          '<label><span>비교 세팅 B</span><select class="mb-select" data-mb-rank="compareB">' + pOptsB + "</select></label>" +
        "</div>" +
        '<div class="mb-table-wrap"><table class="mb-table"><thead><tr><th>항목</th><th>A · ' + esc(pA.name) + "</th><th>B · " + esc(pB.name) + "</th><th>변화 (B - A)</th></tr></thead><tbody>" +
          diffMetrics +
        "</tbody></table></div>" +
      "</div>"
    );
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

  function renderHitDopingCard(bf, p, doping, hb) {
    var on = bf.id === "excavation" ? Boolean((p.inner && p.inner.excavation) || hb.excavation) : Boolean(hb[bf.id]);
    var valTxt = bf.kind === "mult" ? ("×" + bf.mult + " 절삭")
      : (bf.id === "trust" ? ("올스탯 +" + doping.trustVal)
        : (bf.kind === "allStatFlat" ? ("올스탯 +" + bf.value)
          : (bf.kind === "critFlat" ? ("크리티컬 +" + bf.value)
            : (bf.kind === "dexPct" ? ("DEX +" + bf.value + "%")
              : (bf.kind === "agiFlat" ? ("AGI +" + bf.value)
                : (bf.kind === "hitFlat" ? ("명중 +" + bf.value + (bf.finalCrit ? (" · 크리 +" + bf.finalCrit) : ""))
                  : ("DEX +" + bf.value)))))));
    var exclTag = bf.group ? '<span class="mb-doping-excl">택1: ' + esc(bf.group === "insight" ? "통찰/민첩" : (bf.group === "isabelStat" ? "이자벨 스탯" : (bf.group === "isabelCrit" ? "이자벨 크리" : bf.group))) + "</span>" : "";
    var dualTag = bf.dualBattleId ? '<span class="mb-doping-dual">겸용</span>' : "";
    var trustInp = (bf.id === "trust")
      ? '<input type="number" min="6" max="34" class="mb-trust-inp" data-mb-doping-trust="1" value="' + esc(doping.trustVal) + '" aria-label="改-신뢰의 물약 수치" />'
      : "";
    var iconHtml = renderDopingIcon({
      iconPath: bf.iconPath || "",
      iconKey: bf.iconKey || ("buff." + bf.id),
      badge: bf.badge || String(bf.name || "?").slice(0, 1),
      tone: bf.kind === "mult" ? "mult" : "hit"
    });
    return (
      '<div class="mb-doping-card' + (on ? " is-active" : "") + '">' +
        '<label class="mb-doping-chk">' +
          '<input type="checkbox" data-mb-doping-hit="' + esc(bf.id) + '" data-doping-group="' + esc(bf.group || "") + '"' + (on ? " checked" : "") + " />" +
          iconHtml +
          '<span class="mb-doping-meta"><strong>' + esc(bf.name) + "</strong><small>" + esc(valTxt) + "</small>" +
            ((exclTag || dualTag) ? ('<span class="mb-doping-badges">' + exclTag + dualTag + "</span>") : "") +
          "</span>" +
        "</label>" +
        trustInp +
      "</div>"
    );
  }

  function renderHitDopingGridHtml(p) {
    var doping = ensureDopingObj(p);
    var hb = doping.hitBuffs || {};
    var hitList = getAllHitBuffs();
    var consumables = hitList.filter(function (bf) { return bf.category !== "permanent"; });
    var permanents = hitList.filter(function (bf) { return bf.category === "permanent"; });
    var cntOn = function (arr) {
      return arr.filter(function (bf) {
        return bf.id === "excavation" ? Boolean((p.inner && p.inner.excavation) || hb.excavation) : Boolean(hb[bf.id]);
      }).length;
    };
    return (
      '<div class="mb-doping-subgrp">' +
        '<div class="mb-doping-subhead"><strong>🧪 소비 도핑 아이템</strong><span class="mb-pill is-cur">' + cntOn(consumables) + "/" + consumables.length + "</span></div>" +
        '<div class="mb-doping-grid">' + consumables.map(function (bf) { return renderHitDopingCard(bf, p, doping, hb); }).join("") + "</div>" +
      "</div>" +
      '<div class="mb-doping-subgrp">' +
        '<div class="mb-doping-subhead"><strong>🏛️ 상시 버프 · 내실 보정</strong><span class="mb-pill is-cur">' + cntOn(permanents) + "/" + permanents.length + "</span></div>" +
        '<div class="mb-doping-grid">' + permanents.map(function (bf) { return renderHitDopingCard(bf, p, doping, hb); }).join("") + "</div>" +
      "</div>"
    );
  }

  function renderBattleDopingBucketsHtml(p, ev, includeMonitor) {
    var bb = p.battleBuffs || {};
    var renderBucket = function (title, bucketFilter, capVal, curRaw) {
      var list = BATTLE_BUFF_ITEMS.filter(bucketFilter);
      var over = curRaw > capVal;
      var activeInBucket = list.filter(function (it) { return Boolean(bb[it.id]); }).length;
      return (
        '<div class="mb-doping-group-sec">' +
          '<div class="mb-doping-grp-head"><strong>' + esc(title) + ' <small class="meta-hint">(' + activeInBucket + "/" + list.length + ')</small></strong><span class="mb-pill ' + (over ? "is-warn" : "is-cur") + '">' + curRaw + "% / " + capVal + "%" + (over ? " 한도 초과" : "") + "</span></div>" +
          '<div class="mb-doping-grid">' +
            list.map(function (it) {
              var on = Boolean(bb[it.id]);
              var iconHtml = renderDopingIcon({ iconPath: it.iconPath || "", badge: String(it.label || "?").slice(0, 1), tone: "battle" });
              var dualTag = it.dualHitId ? '<span class="mb-doping-badges"><span class="mb-doping-dual">겸용</span></span>' : "";
              return (
                '<label class="mb-doping-card' + (on ? " is-active" : "") + '">' +
                  '<input type="checkbox" data-mb-bb="' + esc(it.id) + '"' + (on ? " checked" : "") + " />" +
                  iconHtml +
                  '<span class="mb-doping-meta"><strong>' + esc(it.label) + "</strong><small>공격피해 +" + it.pct + "%</small>" + dualTag + "</span>" +
                "</label>"
              );
            }).join("") +
          "</div>" +
        "</div>"
      );
    };
    return (
      renderBucket("이자벨 계열 (상한 50%)", function (x) { return x.bucket === "isabel"; }, BUFF_CAPS.isabel, ev.buffLimits.isabel.raw) +
      renderBucket("일반 도핑 계열 (상한 30%)", function (x) { return x.bucket === "normal"; }, BUFF_CAPS.normal, ev.buffLimits.normal.raw) +
      renderBucket("기본 발동(80%) · 특수(65%)", function (x) { return x.bucket === "base" || x.bucket === "special"; }, 65, ev.buffLimits.special.raw) +
      (includeMonitor ? renderLimitMonitor(ev) : "")
    );
  }

  function renderDopingModal(p, ev) {
    if (!_ui.dopingModal.open) return "";
    var tab = _ui.dopingModal.tab || "hit";
    var doping = ensureDopingObj(p);
    var ut = ev.utility || {};
    var ab = ev.activeBoss;
    var isHunt = isHuntingMode(p);
    var actDmgObj = getActiveDamageObj(ev, p);
    var cut = resolveBossCutline(ab, ev.cutlineChecks, ev.totals.acc, ev.totals.crit);
    var gUse = isHunt ? (resolveHuntingGround(p.groundId) || (getHitData().huntingGrounds || [])[0] || null) : null;
    var targetLabel = isHunt ? ("🗺 " + (gUse ? gUse.name : "사냥터")) : ("🎯 " + (ab ? ab.name : "보스"));
    var accReq = isHunt ? (gUse ? (Number(gUse.maxAcc) || 0) : 0) : (cut ? cut.accCut : 0);
    var critReq = isHunt ? 0 : (cut ? cut.critCut : 0);
    var curDmg = actDmgObj.totalSkillDmg;
    var baseDmg = _ui.dopingModal.baseDmg || 0;
    var useRawDelta = baseDmg > 0 && curDmg === baseDmg && _ui.dopingModal.baseRawDmg > 0 && actDmgObj.rawTotalSkillDmg !== _ui.dopingModal.baseRawDmg;
    var dDmgPct = useRawDelta
      ? (((actDmgObj.rawTotalSkillDmg - _ui.dopingModal.baseRawDmg) / _ui.dopingModal.baseRawDmg) * 100)
      : (baseDmg > 0 ? (((curDmg - baseDmg) / baseDmg) * 100) : 0);
    var okNow = ev.onekill && ev.onekill.active;

    var tabContent = "";
    if (tab === "hit") {
      tabContent = renderHitDopingGridHtml(p);
    } else if (tab === "battle") {
      tabContent = renderBattleDopingBucketsHtml(p, ev, true);
    } else {
      var bd = getBuffData();
      var gLabels = bd.excludeGroupLabels || {};
      var renderERList = function (modeKey, title, list, checkedMap, customMap) {
        var activeInEr = list.filter(function (bf) { return Boolean(checkedMap[bf.id]); }).length;
        var autoLine = modeKey === "exp"
          ? ("내 장비 자동 연동: 부가옵션 경험치 +" + fmtNum(ut.equipExpPct) + "%")
          : ("내 장비·펫 자동 연동: 부가옵션 레어 +" + fmtNum(ut.equipRarePct) + "% · 펫 보물찾기 +" + fmtNum(ut.petRarePct) + "%");
        return (
          '<div class="mb-doping-group-sec">' +
            '<div class="mb-doping-grp-head"><strong>' + esc(title) + ' <small class="meta-hint">(' + activeInEr + "/" + list.length + ')</small></strong><span class="mb-pill is-ok">' + esc(autoLine) + "</span></div>" +
            '<div class="mb-doping-grid">' +
              list.map(function (bf) {
                var on = Boolean(checkedMap[bf.id]);
                var rate = (bf.editable && customMap[bf.id] !== undefined) ? Number(customMap[bf.id]) : Number(bf.rate);
                var lbl = bf.kind === "mult" ? ("×" + rate) : ("+" + rate + "%");
                var exTxt = bf.excludeGroup ? ('<span class="mb-doping-excl">' + esc(gLabels[bf.excludeGroup] || ("택1: " + bf.excludeGroup)) + "</span>") : "";
                var iconHtml = renderDopingIcon({
                  iconKey: bf.iconKey || "",
                  badge: bf.fallbackBadge || (bf.kind === "mult" ? "×" : "+"),
                  tone: bf.kind === "mult" ? "mult" : "er"
                });
                return (
                  '<label class="mb-doping-card is-er-card' + (on ? " is-active" : "") + '">' +
                    '<input type="checkbox" data-mb-er-mode="' + modeKey + '" data-mb-er-id="' + esc(bf.id) + '" data-mb-er-group="' + esc(bf.excludeGroup || "") + '"' + (on ? " checked" : "") + " />" +
                    iconHtml +
                    '<span class="mb-doping-meta"><strong>' + esc(bf.name) + "</strong><small>" + esc(lbl) + "</small>" + (exTxt ? ('<span class="mb-doping-badges">' + exTxt + "</span>") : "") + "</span>" +
                  "</label>"
                );
              }).join("") +
            "</div>" +
          "</div>"
        );
      };
      tabContent =
        renderERList("exp", "⚡ 경험치 버프 (배타 그룹 자동 교체)", (bd.exp && bd.exp.buffs) || [], doping.expChecked, doping.expCustom) +
        renderERList("rare", "🍀 레어 버프 (배타 그룹 자동 교체)", (bd.rare && bd.rare.buffs) || [], doping.rareChecked, doping.rareCustom);
    }

    var hitTotal = ut.hitBuffTotal || getAllHitBuffs().length;
    var bbTotal = ut.bbTotal || BATTLE_BUFF_ITEMS.length;
    var erTotal = (ut.expTotal || 0) + (ut.rareTotal || 0);

    return (
      '<div class="mb-modal-backdrop open" data-mb-modal-close="doping">' +
        '<div class="mb-modal-dialog mb-doping-modal" role="dialog" aria-modal="true" aria-label="통합 도핑 선택">' +
          '<div class="mb-modal-head">' +
            '<h3>🧪 통합 도핑 선택 <span class="mb-pill is-cur">' + ut.activeDopingCount + "개 활성</span></h3>" +
            '<button type="button" class="btn btn-sm" data-mb-action="close-doping" aria-label="닫기">닫기 ✕</button>' +
          "</div>" +
          '<div class="mb-doping-livebar">' +
            '<span class="mb-doping-target-pill">' + esc(targetLabel) + "</span>" +
            '<span>명중 <b>' + fmtNum(ev.totals.acc) + "</b>" + (accReq > 0 ? ("/" + fmtNum(accReq)) : "") + "</span>" +
            '<span>크리 <b>' + fmtNum(ev.totals.crit) + "</b>" + (critReq > 0 ? ("/" + fmtNum(critReq)) : "") + "</span>" +
            '<span>Δ딜 <b class="' + (dDmgPct >= 0 ? "is-pos" : "is-neg") + '">' + fmtSigned(dDmgPct, "%") + (useRawDelta ? " (캡전)" : "") + "</b></span>" +
            (isHunt && okNow ? ('<span>1킬 <b>' + (okNow.isOneKill ? "가능 ✓" : (okNow.kills + "킬")) + "</b></span>") : "") +
            '<span>공피 <b>' + ev.buffLimits.atkGroup.raw.toFixed(0) + "%/" + BUFF_CAPS.atkGroup + "%</b></span>" +
            '<span>경험치 <b>×' + ut.expTotalMult.toFixed(2) + "</b></span>" +
            '<span>레어 <b>+' + fmtNum(ut.rareAddPct) + "%</b></span>" +
          "</div>" +
          '<div class="mb-doping-presets">' +
            '<button type="button" class="btn btn-sm" data-mb-doping-preset="none">⚪ 노도핑</button>' +
            '<button type="button" class="btn btn-sm" data-mb-doping-preset="basic">🟢 기본 도핑</button>' +
            '<button type="button" class="btn btn-sm btn-soft" data-mb-doping-preset="boss_full">🔵 보스 풀도핑</button>' +
            '<button type="button" class="btn btn-sm btn-primary" data-mb-doping-preset="auto_min">⚡ 목표 컷 최소 도핑 자동</button>' +
          "</div>" +
          '<div class="mb-modal-tabs">' +
            '<button type="button" class="mb-modal-tab' + (tab === "hit" ? " is-active" : "") + '" data-mb-doping-tab="hit">🎯 명중 · 크리 · 스탯 (' + ut.hitBuffCount + "/" + hitTotal + ")</button>" +
            '<button type="button" class="mb-modal-tab' + (tab === "battle" ? " is-active" : "") + '" data-mb-doping-tab="battle">⚔️ 전투 · 딜 · 생존 (' + ut.bbCount + "/" + bbTotal + ")</button>" +
            '<button type="button" class="mb-modal-tab' + (tab === "exp_rare" ? " is-active" : "") + '" data-mb-doping-tab="exp_rare">✨ 경험치 · 레어 (' + (ut.expCount + ut.rareCount) + "/" + erTotal + ")</button>" +
          "</div>" +
          '<div class="mb-modal-body">' + tabContent + "</div>" +
        "</div>" +
      "</div>"
    );
  }

  function renderMatrixTableHtml(p, ev) {
    var mDb = getMonstersData();
    var grpMap = {};
    (mDb.groups || []).forEach(function (g) { grpMap[g.id] = g; });
    var mf = _ui.matrixFilter || { q: "", kind: "all", groupId: "all", status: "all" };
    var qNorm = String(mf.q || "").trim().toLowerCase();
    var rows = (mDb.monsters || []).filter(function (m) {
      var grp = grpMap[m.groupId] || {};
      if (mf.kind && mf.kind !== "all") {
        if (mf.kind === "boss" && m.entityType !== "boss") return false;
        if (mf.kind === "mob" && m.entityType !== "mob") return false;
        if (mf.kind === "field" && grp.kind !== "field") return false;
      }
      if (mf.groupId && mf.groupId !== "all" && m.groupId !== mf.groupId) return false;
      if (qNorm) {
        var hay = [m.name, grp.name || "", m.difficulty || "", m.gimmickOneLiner || ""].concat(m.aliases || []).join(" ").toLowerCase();
        if (hay.indexOf(qNorm) < 0) return false;
      }
      if (mf.status && mf.status !== "all") {
        var ckF = evaluateMonsterChecks(ev, p, m);
        if (ckF.overall !== mf.status) return false;
      }
      return true;
    });
    if (!rows.length) {
      return '<div class="mb-empty-note">조건에 맞는 보스/몬스터가 없습니다. 검색어나 필터를 초기화해 보세요.</div>';
    }
    var selMon = resolveSelectedMonster(p);
    var trs = rows.map(function (m) {
      var grp = grpMap[m.groupId] || {};
      var ck = evaluateMonsterChecks(ev, p, m);
      var isSel = selMon && selMon.id === m.id;
      var cuts = m.cuts || {};
      var pTxt = cuts.effCut != null ? fmtNum(cuts.effCut) : "—";
      var aTxt = cuts.accMin != null ? fmtNum(cuts.accMin) : "—";
      var cTxt = cuts.critMin != null ? fmtNum(cuts.critMin) : "—";
      var stTxt = ck.primaryStat.min != null ? fmtNum(ck.primaryStat.min) : "—";
      var ovTxt = ck.overall === "green" ? "여유" : (ck.overall === "yellow" ? "최소" : (ck.overall === "red" ? "미달" : "기믹"));
      var hzMini = (m.hazardTags || []).indexOf("reflect") >= 0 ? ' <span class="mb-hazard-pill is-reflect">반사</span>' : "";
      return (
        "<tr" + (isSel ? ' class="is-selected-row"' : "") + ">" +
          '<td><strong>' + esc(m.name) + "</strong>" + hzMini + '<div class="mb-matrix-sub">' + esc(grp.name || "") + " · " + (m.entityType === "mob" ? "사냥터" : "보스") + (m.difficulty ? (" · " + esc(m.difficulty)) : "") + "</div></td>" +
          '<td class="num">' + pTxt + "</td>" +
          '<td class="num">' + aTxt + "</td>" +
          '<td class="num">' + cTxt + "</td>" +
          '<td class="num">' + stTxt + "</td>" +
          '<td class="num">' + tierToPillHtml({ tier: ck.overall }, ovTxt) + "</td>" +
          '<td class="num"><button type="button" class="btn btn-sm ' + (isSel ? "btn-primary" : "btn-soft") + '" data-mb-action="select-matrix-monster" data-monster-id="' + esc(m.id) + '">' + (isSel ? "선택됨 ✓" : "🎯 대상으로 선택") + "</button></td>" +
        "</tr>"
      );
    }).join("");
    return (
      '<div class="mb-matrix-count">총 <b>' + rows.length + "</b>종 표시</div>" +
      '<div class="mb-table-wrap"><table class="mb-bd-table mb-matrix-table"><thead><tr><th>보스 · 몬스터</th><th class="num">관통</th><th class="num">명중</th><th class="num">크리</th><th class="num">주스탯</th><th class="num">판정</th><th class="num">적용</th></tr></thead><tbody>' + trs + "</tbody></table></div>"
    );
  }

  function renderBreakdownModal(p, ev) {
    if (!_ui.breakdownModal.open) return "";
    var tab = _ui.breakdownModal.tab || "hit";
    var body = "";
    if (tab === "hit") {
      var dRows = (ev.dexTrace || []).map(function (r) { return "<tr><td>" + esc(r[0]) + '</td><td class="num"><strong>' + fmtNum(r[1]) + "</strong></td></tr>"; }).join("");
      var aRows = (ev.agiTrace || []).map(function (r) { return "<tr><td>" + esc(r[0]) + '</td><td class="num"><strong>' + fmtNum(r[1]) + "</strong></td></tr>"; }).join("");
      var cutBosses = getMonstersData().monsters.filter(function (monster) {
        var cuts = monster.cuts || {};
        return monster.entityType === "boss" && (cuts.accMin != null || cuts.critMin != null);
      });
      function cutCell(value, min) {
        if (min == null) return '<td class="num">—</td>';
        var gap = value - min;
        return '<td class="num ' + (gap >= 0 ? "is-pos" : "is-neg") + '">' +
          fmtNum(min) + " (" + (gap >= 0 ? "✓" : fmtSigned(gap)) + ")</td>";
      }
      var bCutRows = cutBosses.map(function (boss) {
        return "<tr><td>" + esc(boss.name) + "</td>" +
          cutCell(ev.totals.acc, boss.cuts.accMin) + cutCell(ev.totals.crit, boss.cuts.critMin) + "</tr>";
      }).join("");
      body =
        '<div class="mb-bd-grid2">' +
          '<div class="mb-bd-box"><h4>DEX 단계별 절삭 계산</h4><table class="mb-bd-table"><tbody>' + dRows + "</tbody></table></div>" +
          '<div class="mb-bd-box"><h4>AGI 단계별 절삭 계산</h4><table class="mb-bd-table"><tbody>' + aRows + "</tbody></table></div>" +
        "</div>" +
        '<div class="mb-bd-box"><h4>최종 명중 · 크리 분해</h4><table class="mb-bd-table"><tbody>' +
          '<tr><td>장비 · 어빌 · 부옵 · 펫 명중</td><td class="num">' + fmtNum(ev.totals.equipTotalAcc) + "</td></tr>" +
          '<tr><td>내실 명중 (렐릭 · 칭호 · 아바타 · 발굴지)</td><td class="num">' + fmtNum(ev.totals.innerAcc) + "</td></tr>" +
          '<tr><td>고정 명중 도핑 (이자벨 · 룬 · 수동)</td><td class="num">' + fmtNum((ev.totals.dpHitFlat || 0) + (Number(p.statBuffs.accFlat) || 0)) + "</td></tr>" +
          '<tr><td><strong>최종 명중 (실효 DEX 포함)</strong></td><td class="num"><strong>' + fmtNum(ev.totals.acc) + "</strong></td></tr>" +
          '<tr><td><strong>최종 크리티컬 (AGI×2 + 장비·내실×3 + 고정)</strong></td><td class="num"><strong>' + fmtNum(ev.totals.crit) + "</strong></td></tr>" +
        "</tbody></table></div>" +
        '<div class="mb-bd-box"><h4>전체 보스 명중 · 크리 통과 표 (' + cutBosses.length + '종)</h4><div class="mb-table-wrap"><table class="mb-bd-table"><thead><tr><th>보스</th><th class="num">요구 명중</th><th class="num">요구 크리</th></tr></thead><tbody>' + bCutRows + "</tbody></table></div></div>";
    } else if (tab === "damage") {
      var okRowsHtml = ((ev.onekill && ev.onekill.rows) || []).map(function (r) {
        return "<tr><td>" + esc(r.name) + '</td><td class="num">' + fmtNum(r.hp) + '</td><td class="num">' + fmtNum(r.dmg) + '</td><td class="num ' + (r.isOneKill ? "is-pos" : "is-neg") + '"><strong>' + (r.isOneKill ? "1킬 가능 ✓" : (r.kills + "킬 (-" + Math.round(r.shortPct) + "%)")) + "</strong></td></tr>";
      }).join("");
      body =
        '<div class="mb-bd-box"><h4>계수 · 대미지 · 에타 캡 분해 (' + esc(ev.activeBoss.name) + ')</h4><table class="mb-bd-table"><tbody>' +
          '<tr><td>장비 계수 (10부위)</td><td class="num">' + fmtNum(ev.totals.equipCoeff) + "</td></tr>" +
          '<tr><td>캐릭터 스탯 계수</td><td class="num">' + fmtNum(ev.totals.statCoeff) + "</td></tr>" +
          '<tr><td><strong>총 합산 계수 / 유효 계수</strong></td><td class="num"><strong>' + fmtNum(ev.totals.totalCoeff) + " / " + fmtNum(ev.damage.netCoeff) + "</strong></td></tr>" +
          '<tr><td>배율 (공피 / 계열 / 최종뎀 / 시에나)</td><td class="num">+' + ev.mults.atkPct.toFixed(1) + "% / +" + ev.mults.seriesPct.toFixed(1) + "% / +" + ev.mults.finalPct.toFixed(1) + "% / +" + ev.mults.sienaPct.toFixed(1) + "%</td></tr>" +
          '<tr><td>원시 1타 크리 / 에타 캡 적용 1타</td><td class="num">' + fmtNum(ev.damage.rawCritHit) + " / " + fmtNum(ev.damage.cappedHit) + (ev.damage.isCapped ? " (캡)" : "") + "</td></tr>" +
          '<tr><td>무기 추가 대미지 / 후행 추가피해</td><td class="num">+' + fmtNum(ev.damage.weaponPart) + " / +" + ev.mults.addPct.toFixed(1) + "%</td></tr>" +
          '<tr><td><strong>1스킬 총 예상딜 (' + ev.damage.hits + '타)</strong></td><td class="num"><strong>' + fmtNum(ev.damage.totalSkillDmg) + "</strong></td></tr>" +
        "</tbody></table></div>" +
        '<div class="mb-bd-box"><h4>6대 버프 상한 모니터</h4>' + renderLimitMonitor(ev) + "</div>" +
        '<div class="mb-bd-box"><h4>전 사냥터 1킬 판정 표</h4><div class="mb-table-wrap"><table class="mb-bd-table"><thead><tr><th>사냥터</th><th class="num">몬스터 HP</th><th class="num">내 1스킬 딜</th><th class="num">판정</th></tr></thead><tbody>' + okRowsHtml + "</tbody></table></div></div>";
    } else {
      var mDbM = getMonstersData();
      var mf = _ui.matrixFilter || { q: "", kind: "all", groupId: "all", status: "all" };
      var mGrpOpts = '<option value="all">전체 지역/던전</option>' + (mDbM.groups || []).slice().sort(function (a, b) { return (a.order || 0) - (b.order || 0); }).map(function (g) {
        return '<option value="' + esc(g.id) + '"' + (mf.groupId === g.id ? " selected" : "") + ">" + esc(g.name) + "</option>";
      }).join("");
      var kindBtns = [["all", "전체"], ["boss", "보스"], ["mob", "사냥터"], ["field", "필드보스"]].map(function (kp) {
        return '<button type="button" class="mb-target-chip' + (mf.kind === kp[0] ? " is-active" : "") + '" data-mb-action="set-matrix-kind" data-matrix-kind="' + kp[0] + '">' + kp[1] + "</button>";
      }).join("");
      body =
        '<div class="mb-bd-box">' +
          '<div class="mb-matrix-toolbar">' +
            '<input id="mbMatrixSearchInput" type="search" class="text-input mb-matrix-search" value="' + esc(mf.q || "") + '" placeholder="보스·몬스터·별칭 검색 (예: 타이탄, 아일, 신어, 로카고스)" aria-label="전체 보스·몬스터 검색" />' +
            '<div class="mb-target-chips">' + kindBtns + "</div>" +
            '<select id="mbMatrixGroupSel" class="mb-select is-sm" aria-label="지역/던전 필터">' + mGrpOpts + "</select>" +
            '<select id="mbMatrixStatusSel" class="mb-select is-sm" aria-label="판정 상태 필터">' +
              '<option value="all"' + (mf.status === "all" ? " selected" : "") + ">전체 판정</option>" +
              '<option value="green"' + (mf.status === "green" ? " selected" : "") + ">🟢 여유</option>" +
              '<option value="yellow"' + (mf.status === "yellow" ? " selected" : "") + ">🟡 최소</option>" +
              '<option value="red"' + (mf.status === "red" ? " selected" : "") + ">🔴 미달</option>" +
              '<option value="neutral"' + (mf.status === "neutral" ? " selected" : "") + ">기믹 기준</option>" +
            "</select>" +
          "</div>" +
          '<div id="mbMatrixTableWrap">' + renderMatrixTableHtml(p, ev) + "</div>" +
        "</div>";
    }

    return (
      '<div class="mb-modal-backdrop open" data-mb-modal-close="breakdown">' +
        '<div class="mb-modal-dialog mb-breakdown-modal" role="dialog" aria-modal="true" aria-label="상세 공식 분해 및 전체 비교">' +
          '<div class="mb-modal-head">' +
            '<h3>📊 상세 공식 분해 · 전 던전 컷 표</h3>' +
            '<button type="button" class="btn btn-sm" data-mb-action="close-breakdown" aria-label="닫기">닫기 ✕</button>' +
          "</div>" +
          '<div class="mb-modal-tabs">' +
            '<button type="button" class="mb-modal-tab' + (tab === "hit" ? " is-active" : "") + '" data-mb-bd-tab="hit">🎯 명중 · 크리 분해</button>' +
            '<button type="button" class="mb-modal-tab' + (tab === "damage" ? " is-active" : "") + '" data-mb-bd-tab="damage">⚔️ 계수 · 딜 · 1킬 분해</button>' +
            '<button type="button" class="mb-modal-tab' + (tab === "matrix" ? " is-active" : "") + '" data-mb-bd-tab="matrix">📊 전 던전 컷 표</button>' +
          "</div>" +
          '<div class="mb-modal-body">' + body + "</div>" +
        "</div>" +
      "</div>"
    );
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

  function renderSpecModalHudInner(ev, p) {
    var atkWarn = ev.buffLimits.warnings.length > 0;
    var actD = getActiveDamageObj(ev, p);
    return (
      '<span>총 계수 <b>' + fmtNum(ev.totals.totalCoeff) + "</b></span>" +
      '<span>주스탯(' + esc(ev.typeCfg.primaryKey) + ') <b>' + fmtNum(ev.totals.equipP) + "</b></span>" +
      '<span>명중 <b>' + fmtNum(ev.totals.acc) + "</b></span>" +
      '<span>크리 <b>' + fmtNum(ev.totals.crit) + "</b></span>" +
      '<span>예상딜 <b>' + esc(fmtCompactDmg(actD.totalSkillDmg)) + "</b></span>" +
      '<span>공피 <b class="' + (atkWarn ? "is-neg" : "") + '">' + ev.buffLimits.atkGroup.raw.toFixed(0) + "%/" + BUFF_CAPS.atkGroup + "%</b></span>"
    );
  }

  function renderSpecDiagTableHtml(p, ev) {
    var diagInfo = buildSpecDiagMetrics(p, ev);
    return (
      (diagInfo.accDiff !== 0 ? '<div class="mb-spec-diag-action"><button type="button" class="btn btn-sm btn-soft" data-mb-action="apply-acc-diff" data-diff="' + diagInfo.accDiff + '">명중 오차(' + fmtSigned(diagInfo.accDiff) + ') 기타 명중에 반영</button></div>' : "") +
      '<div class="mb-table-wrap"><table class="mb-table mb-diag-table"><thead><tr><th>항목</th><th>인게임 장착값</th><th>툴 합계</th><th>오차 (인게임-툴)</th><th>부위별 세부 합산 내역</th></tr></thead><tbody>' +
        diagInfo.metrics.map(function (dm) {
          var diff = dm.ingame > 0 ? (dm.ingame - dm.tool) : null;
          var diffTxt = diff === null ? '<span class="meta-hint">미입력</span>' : (diff === 0 ? '<span class="mb-pill is-ok">일치 (0)</span>' : '<strong class="' + (diff > 0 ? "is-pos" : "is-neg") + '">' + fmtSigned(diff) + "</strong>");
          return "<tr><td><strong>" + dm.label + "</strong></td><td>" + (dm.ingame > 0 ? fmtNum(dm.ingame) : "-") + "</td><td>" + fmtNum(dm.tool) + "</td><td>" + diffTxt + '</td><td class="mb-diag-bd">' + esc(dm.breakdown || "-") + "</td></tr>";
        }).join("") +
      "</tbody></table></div>"
    );
  }

  function renderSpecModal(p, ev) {
    if (!_ui.specModal.open) return "";
    var tab = _ui.specModal.tab || "pet_inner";
    var d = getDmgData();
    var hd = getHitData();
    var titles = Array.isArray(hd.titles) ? hd.titles : [];
    var passivesMeta = Array.isArray(d.passives) ? d.passives : [];
    var partyMeta = Array.isArray(d.partySynergies) ? d.partySynergies : [];
    var ut = ev.utility || { activeDopingCount: 0 };
    var ig = p.ingameCheck || { open: false, mr: 0, def: 0, acc: 0, eva: 0 };

    var bodyHtml = "";
    if (tab === "pet_inner") {
      var petPresetBtns = PET_PRESETS.map(function (pp) {
        var act = (p.pet.presetId || "custom") === pp.id;
        return '<button type="button" class="btn btn-sm ' + (act ? "btn-primary" : "") + '" data-mb-action="apply-pet-preset" data-pet-preset="' + esc(pp.id) + '">' + esc(pp.label) + "</button>";
      }).join("");
      var petSkillsHtml = PET_SKILLS.map(function (ps) {
        var on = Boolean(p.pet.skills && p.pet.skills[ps.key]);
        return (
          '<label class="mb-chip-toggle' + (on ? " active" : "") + '">' +
            '<input type="checkbox" data-mb-pet-skill="' + ps.key + '"' + (on ? " checked" : "") + " />" +
            "<strong>" + esc(ps.label) + "</strong><span>" + esc(ps.note) + "</span>" +
          "</label>"
        );
      }).join("");
      var titleOpts = titles.map(function (t) {
        return '<option value="' + esc(t.id) + '"' + (t.id === p.inner.titleId ? " selected" : "") + ">" + esc(t.name) + " (명중+" + (t.acc || 0) + "/크리+" + (t.crit || 0) + ")</option>";
      }).join("");
      bodyHtml =
        '<div class="mb-spec-sec">' +
          '<div class="mb-spec-sec-head"><strong>🐾 펫 프리셋 · 스킬 (8종) · 스탯</strong></div>' +
          '<div class="mb-pet-presets">' + petPresetBtns + "</div>" +
          '<div class="mb-spec-grid-4 mb-spec-chips">' + petSkillsHtml + "</div>" +
          '<div class="mb-spec-grid-5 mb-spec-inputs">' +
            '<label><span>펫 주스탯</span><input type="number" data-mb-pet="primaryStat" value="' + esc(p.pet.primaryStat) + '" /></label>' +
            '<label><span>펫 명중</span><input type="number" data-mb-pet="acc" value="' + esc(p.pet.acc) + '" /></label>' +
            '<label><span>펫 크리</span><input type="number" data-mb-pet="crit" value="' + esc(p.pet.crit) + '" /></label>' +
            '<label><span>펫 피해량%</span><input type="number" step="0.5" data-mb-pet="dmgPct" value="' + esc(p.pet.dmgPct) + '" /></label>' +
            '<label><span>펫 HP</span><input type="number" data-mb-pet="hp" value="' + esc(p.pet.hp) + '" /></label>' +
          "</div>" +
        "</div>" +
        '<div class="mb-spec-sec">' +
          '<div class="mb-spec-sec-head"><strong>🏛 영구 내실 (렐릭 · 칭호 · 아바타 · 코어 · 발굴지)</strong></div>' +
          '<div class="mb-spec-grid-4 mb-spec-inputs">' +
            '<label><span>렐릭 명중</span><input type="number" data-mb-inner="relicAcc" value="' + esc(p.inner.relicAcc) + '" /></label>' +
            '<label><span>렐릭 어빌 명중</span><input type="number" data-mb-inner="relicAbilAcc" value="' + esc(p.inner.relicAbilAcc) + '" /></label>' +
            '<label><span>렐릭 DEX/AGI</span><input type="number" data-mb-inner="relicStat" value="' + esc(p.inner.relicStat) + '" /></label>' +
            '<label><span>신조의 성물 DEX/AGI</span><input type="number" data-mb-inner="shinjoStat" value="' + esc(p.inner.shinjoStat || 0) + '" /></label>' +
            '<label><span>크라운 DEX/AGI</span><input type="number" data-mb-inner="crownStat" value="' + esc(p.inner.crownStat || 0) + '" /></label>' +
            '<label><span>코어 합</span><input type="number" min="0" data-mb-inner="coreSum" value="' + esc(p.inner.coreSum || 0) + '" /></label>' +
            '<label><span>코어 최종뎀%</span><input type="number" step="0.5" data-mb-inner="coreFinalPct" value="' + esc(p.inner.coreFinalPct) + '" /></label>' +
            '<label><span>아바타 명중</span><input type="number" data-mb-inner="avatarAcc" value="' + esc(p.inner.avatarAcc) + '" /></label>' +
            '<label><span>아바타 크리</span><input type="number" data-mb-inner="avatarCrit" value="' + esc(p.inner.avatarCrit) + '" /></label>' +
            '<label><span>기타 명중</span><input type="number" data-mb-inner="extraAcc" value="' + esc(p.inner.extraAcc) + '" /></label>' +
            '<label><span>기타 크리</span><input type="number" data-mb-inner="extraCrit" value="' + esc(p.inner.extraCrit) + '" /></label>' +
            '<label class="is-span2"><span>칭호</span><select class="mb-select" data-mb-inner="titleId">' + titleOpts + "</select></label>" +
            '<label class="mb-chip-toggle is-span2' + (p.inner.excavation ? " active" : "") + '"><input type="checkbox" data-mb-inner-bool="excavation"' + (p.inner.excavation ? " checked" : "") + " /><strong>발굴지 비석(+140)</strong><span>명중·크리 각 +140</span></label>" +
          "</div>" +
        "</div>" +
        '<div class="mb-spec-sec">' +
          '<div class="mb-spec-sec-head"><strong>🔧 수동 보정 입력</strong><span class="meta-hint">도핑 모달 외 추가 보정치</span></div>' +
          '<div class="mb-spec-grid-4 mb-spec-inputs">' +
            '<label><span>DEX 버프%</span><input type="number" step="0.5" data-mb-sb="dexPct" value="' + esc(p.statBuffs.dexPct) + '" /></label>' +
            '<label><span>DEX 고정</span><input type="number" data-mb-sb="dexFlat" value="' + esc(p.statBuffs.dexFlat) + '" /></label>' +
            '<label><span>AGI 버프%</span><input type="number" step="0.5" data-mb-sb="agiPct" value="' + esc(p.statBuffs.agiPct) + '" /></label>' +
            '<label><span>AGI 고정</span><input type="number" data-mb-sb="agiFlat" value="' + esc(p.statBuffs.agiFlat) + '" /></label>' +
            '<label><span>주스탯 도핑</span><input type="number" data-mb-sb="primaryFlat" value="' + esc(p.statBuffs.primaryFlat) + '" /></label>' +
            '<label><span>부스탯 도핑</span><input type="number" data-mb-sb="secondaryFlat" value="' + esc(p.statBuffs.secondaryFlat) + '" /></label>' +
            '<label><span>추가 명중</span><input type="number" data-mb-sb="accFlat" value="' + esc(p.statBuffs.accFlat) + '" /></label>' +
            '<label><span>추가 크리</span><input type="number" data-mb-sb="critFlat" value="' + esc(p.statBuffs.critFlat) + '" /></label>' +
          "</div>" +
        "</div>";
    } else if (tab === "passive_cap") {
      var passivesHtml = passivesMeta.map(function (pm) {
        if (pm.kind === "toggle") {
          var on = Boolean(p.passives && p.passives[pm.id]);
          return (
            '<label class="mb-chip-toggle' + (on ? " active" : "") + '">' +
              '<input type="checkbox" data-mb-passive="' + esc(pm.id) + '"' + (on ? " checked" : "") + " />" +
              "<strong>" + esc(pm.name) + "</strong>" +
            "</label>"
          );
        }
        var maxLv = Number(pm.maxLv) || (Array.isArray(pm.values) ? pm.values.length - 1 : 10);
        var curLv = Number(p.passives && p.passives[pm.id]) || 0;
        return (
          '<label class="mb-inline-field"><span>' + esc(pm.name) + '</span><input type="number" min="0" max="' + maxLv + '" data-mb-passive-num="' + esc(pm.id) + '" value="' + curLv + '" /></label>'
        );
      }).join("");
      var partyHtml = partyMeta.map(function (sy) {
        var on = Boolean(p.party && p.party[sy.id]);
        return (
          '<label class="mb-chip-toggle' + (on ? " active" : "") + '">' +
            '<input type="checkbox" data-mb-party="' + esc(sy.id) + '"' + (on ? " checked" : "") + " />" +
            "<strong>" + esc(sy.name) + "</strong>" +
          "</label>"
        );
      }).join("");
      bodyHtml =
        '<div class="mb-spec-sec">' +
          '<div class="mb-spec-sec-head">' +
            '<strong>⚡ 패시브 · 연마 · 룬 &amp; 파티 시너지</strong>' +
            '<button type="button" class="btn btn-sm btn-primary" data-mb-action="switch-spec-to-doping">🧪 도핑 선택 모달 열기 (' + ut.activeDopingCount + "개 활성) ↗</button>" +
          "</div>" +
          '<div class="mb-spec-grid-2">' +
            '<div class="mb-spec-subbox"><div class="mb-side-label">패시브 · 연마 · 룬</div><div class="mb-chip-wrap">' + passivesHtml + "</div></div>" +
            '<div class="mb-spec-subbox"><div class="mb-side-label">파티 시너지</div><div class="mb-chip-wrap">' + partyHtml + "</div></div>" +
          "</div>" +
        "</div>" +
        '<div class="mb-spec-sec">' +
          '<div class="mb-spec-sec-head"><strong>➕ 추가 배율% 직접 입력</strong></div>' +
          '<div class="mb-spec-grid-4 mb-spec-inputs">' +
            '<label><span>추가 공격피해%</span><input type="number" step="0.5" data-mb-extra="atk" value="' + esc(p.extra.atk) + '" /></label>' +
            '<label><span>추가 계열%</span><input type="number" step="0.5" data-mb-extra="series" value="' + esc(p.extra.series) + '" /></label>' +
            '<label><span>추가 추가뎀%</span><input type="number" step="0.5" data-mb-extra="add" value="' + esc(p.extra.add) + '" /></label>' +
            '<label><span>추가 시에나%</span><input type="number" step="0.5" data-mb-extra="siena" value="' + esc(p.extra.siena) + '" /></label>' +
            '<label><span>추가 크리티컬%</span><input type="number" step="0.5" data-mb-extra="crit" value="' + esc(p.extra.crit) + '" /></label>' +
            '<label><span>추가 최종뎀%</span><input type="number" step="0.5" data-mb-extra="final" value="' + esc(p.extra.final) + '" /></label>' +
            '<label><span>추가 받피증%</span><input type="number" step="0.5" data-mb-extra="taken" value="' + esc(p.extra.taken) + '" /></label>' +
            '<label><span>추가 능감%(≤60)</span><input type="number" step="0.5" data-mb-extra="statRed" value="' + esc(p.extra.statRed) + '" /></label>' +
          "</div>" +
        "</div>" +
        '<div class="mb-spec-sec">' +
          '<div class="mb-spec-sec-head"><strong>📊 6대 버프 상한 모니터</strong></div>' +
          '<div id="mbSpecLimitMonitor">' + renderLimitMonitor(ev) + "</div>" +
        "</div>";
    } else {
      bodyHtml =
        '<div class="mb-spec-sec">' +
          '<div class="mb-spec-sec-head"><strong>🔍 인게임 장착 능력치 1:1 오차 진단</strong><span class="meta-hint">캐릭터 정보창(장착 능력치) 4개 숫자를 넣으면 부위별 합산 오차를 즉시 대조합니다.</span></div>' +
          '<div class="mb-spec-grid-4 mb-spec-inputs">' +
            '<label><span>인게임 마방(장착)</span><input type="number" min="0" data-mb-diag="mr" value="' + esc(ig.mr || 0) + '" placeholder="예: 1568" /></label>' +
            '<label><span>인게임 물방(장착)</span><input type="number" min="0" data-mb-diag="def" value="' + esc(ig.def || 0) + '" placeholder="예: 701" /></label>' +
            '<label><span>인게임 명중 보정</span><input type="number" min="0" data-mb-diag="acc" value="' + esc(ig.acc || 0) + '" placeholder="예: 634" /></label>' +
            '<label><span>인게임 회피 보정</span><input type="number" min="0" data-mb-diag="eva" value="' + esc(ig.eva || 0) + '" placeholder="예: 563" /></label>' +
          "</div>" +
          '<div id="mbSpecDiagTable">' + renderSpecDiagTableHtml(p, ev) + "</div>" +
        "</div>";
    }

    return (
      '<div class="mb-modal-backdrop open mb-spec-modal-backdrop" data-mb-modal-close="spec">' +
        '<div class="mb-modal-dialog mb-spec-modal" id="mbSpecModal" role="dialog" aria-modal="true" aria-label="내실 · 패시브 · 오차 진단">' +
          '<div class="mb-modal-head">' +
            '<h3>⚙️ 내실 · 패시브 · 오차 진단</h3>' +
            '<button type="button" class="btn btn-sm" data-mb-action="close-spec-modal" aria-label="닫기">닫기 ✕</button>' +
          "</div>" +
          '<div class="mb-doping-livebar mb-spec-modal-hud" id="mbSpecModalHud">' + renderSpecModalHudInner(ev, p) + "</div>" +
          '<div class="mb-modal-tabs">' +
            '<button type="button" class="mb-modal-tab' + (tab === "pet_inner" ? " is-active" : "") + '" data-mb-spec-tab="pet_inner">🐾 펫 · 영구 내실</button>' +
            '<button type="button" class="mb-modal-tab' + (tab === "passive_cap" ? " is-active" : "") + '" data-mb-spec-tab="passive_cap">⚡ 패시브 · 시너지 · 6대 한도</button>' +
            '<button type="button" class="mb-modal-tab' + (tab === "diff_diag" ? " is-active" : "") + '" data-mb-spec-tab="diff_diag">🔍 인게임 능력치 오차 진단</button>' +
          "</div>" +
          '<div class="mb-modal-body" id="mbSpecModalBody">' + bodyHtml + "</div>" +
        "</div>" +
      "</div>"
    );
  }

  function render() {
    renderSubTabs();
    var host = $("buildWorkspace");
    if (!host) return;
    var prevDrawer = host.querySelector(".mb-side-drawer-body");
    var prevDrawerScroll = prevDrawer ? (prevDrawer.scrollTop || 0) : 0;
    var prevSlotDrawer = $("mbSlotDrawer");
    var prevSlotScroll = prevSlotDrawer ? (prevSlotDrawer.scrollTop || 0) : 0;
    var prevSpecBody = $("mbSpecModalBody");
    var prevSpecScroll = prevSpecBody ? (prevSpecBody.scrollTop || 0) : 0;
    var b = getBuildState();
    var p = b.presets[String(b.activePreset)];
    var baseEv = evaluateBuild(p);
    var tobePreset = buildToBePreset(p);
    var isTryOn = Boolean(tobePreset);
    var displayEv = isTryOn ? evaluateBuild(tobePreset) : baseEv;
    var diffObj = isTryOn ? computeTryOnDiff(baseEv, displayEv, p.etaLevel, tobePreset.etaLevel, p.hudMode) : null;
    syncDrawerBodyLock();
    var mainHtml = renderPresetBar(b, p) + (b.activeSubTab === "compare"
      ? (
          '<div id="mbStickyHudSlot">' + renderStickyHud(baseEv, displayEv, p, isTryOn, diffObj) + "</div>" +
          renderCompareView(b, p, baseEv)
        )
      : renderLoadoutView(b, p, baseEv, displayEv, isTryOn, diffObj));
    host.innerHTML =
      mainHtml +
      renderMobileTryOnBar(isTryOn, diffObj) +
      renderDopingModal(p, displayEv) +
      renderBreakdownModal(p, displayEv) +
      renderSpecModal(p, displayEv);
    var nextDrawer = host.querySelector(".mb-side-drawer-body");
    if (nextDrawer && prevDrawerScroll > 0) nextDrawer.scrollTop = prevDrawerScroll;
    var nextSlotDrawer = $("mbSlotDrawer");
    if (nextSlotDrawer && prevSlotScroll > 0) nextSlotDrawer.scrollTop = prevSlotScroll;
    var nextSpecBody = $("mbSpecModalBody");
    if (nextSpecBody && prevSpecScroll > 0) nextSpecBody.scrollTop = prevSpecScroll;
  }

  function bindEvents() {
    if (!_tabsBound && $("buildSubTabs")) {
      _tabsBound = true;
      $("buildSubTabs").addEventListener("click", function (e) {
        var btn = e.target.closest("[data-build-subtab]");
        if (!btn) return;
        setActiveSubTab(btn.dataset.buildSubtab);
      });
    }
    if (_bound || !$("buildWorkspace")) return;
    _bound = true;

    bindTargetPicker($("buildWorkspace"), selectTargetMonster);
    $("buildWorkspace").addEventListener("error", function (e) {
      if (e.target && e.target.tagName === "IMG" && e.target.parentElement) {
        e.target.parentElement.classList.add("is-fb");
      }
    }, true);

    $("buildWorkspace").addEventListener("click", function (e) {
      if (e.target && e.target.dataset && e.target.dataset.mbModalClose) {
        var mKind = e.target.dataset.mbModalClose;
        if (mKind === "doping") { _ui.dopingModal.open = false; render(); }
        else if (mKind === "breakdown") { _ui.breakdownModal.open = false; render(); }
        else if (mKind === "spec") { closeSpecModal(); }
        return;
      }
      var specTrigBtn = e.target.closest("[data-spec-modal-tab]");
      if (specTrigBtn) {
        openSpecModal(specTrigBtn.dataset.specModalTab || "pet_inner");
        return;
      }
      var sTabBtn = e.target.closest("[data-mb-spec-tab]");
      if (sTabBtn) {
        _ui.specModal.tab = sTabBtn.dataset.mbSpecTab || "pet_inner";
        render();
        return;
      }
      var dTabBtn = e.target.closest("[data-mb-doping-tab]");
      if (dTabBtn) {
        _ui.dopingModal.tab = dTabBtn.dataset.mbDopingTab || "hit";
        render();
        return;
      }
      var bdTabBtn = e.target.closest("[data-mb-bd-tab]");
      if (bdTabBtn) {
        _ui.breakdownModal.tab = bdTabBtn.dataset.mbBdTab || "hit";
        render();
        return;
      }
      var presetBtn = e.target.closest("[data-mb-doping-preset]");
      if (presetBtn) {
        var bP = getBuildState();
        var pP = bP.presets[String(bP.activePreset)];
        var msg = applyDopingPreset(pP, presetBtn.dataset.mbDopingPreset);
        saveBuildState(bP);
        render();
        if (msg) _callbacks.onToast(msg, "success");
        return;
      }
      var topSubTabBtn = e.target.closest("[data-build-subtab]");
      if (topSubTabBtn) {
        setActiveSubTab(topSubTabBtn.dataset.buildSubtab);
        return;
      }
      var btn = e.target.closest("[data-mb-action]");
      if (!btn) return;
      var action = btn.dataset.mbAction;
      var b = getBuildState();
      var pKey = String(b.activePreset);
      var p = b.presets[pKey];
      var d = getDmgData();
      var types = Array.isArray(d.calcTypes) ? d.calcTypes : [];
      var typeCfg = types.find(function (t) { return t.id === p.calcType; }) || types[0];

      if (action === "toggle-side-drawer") {
        setSideDrawerOpen(!_ui.sideDrawerOpen);
      } else if (action === "close-side-drawer") {
        setSideDrawerOpen(false);
      } else if (action === "close-spec-modal") {
        closeSpecModal();
      } else if (action === "switch-spec-to-doping") {
        _ui.specModal.open = false;
        syncDrawerBodyLock();
        openDopingModal("hit");
      } else if (action === "open-slot-drawer") {
        openSlotDrawer(btn.dataset.drawerMode || "tobe", btn.dataset.slot || _ui.selectedSlot);
      } else if (action === "close-slot-drawer") {
        closeSlotDrawer();
      } else if (action === "switch-slot-drawer-mode") {
        _ui.slotDrawer.mode = btn.dataset.drawerMode === "asis" ? "asis" : "tobe";
        render();
      } else if (action === "reset-tobe") {
        resetToBe();
        _callbacks.onToast("TO-BE 변경안을 모두 원복했습니다.", "warn");
      } else if (action === "reset-tobe-slot") {
        resetToBe(btn.dataset.slot || _ui.slotDrawer.slot);
        _callbacks.onToast((btn.dataset.slot || _ui.slotDrawer.slot) + " 변경안을 원복했습니다.", "warn");
      } else if (action === "commit-tobe") {
        commitToBe();
      } else if (action === "quick-tobe-best") {
        var bestOrder = ["무기", "손목", "투구", "갑옷"];
        var foundBest = null;
        var foundSk = "무기";
        for (var bi = 0; bi < bestOrder.length; bi++) {
          var candRecs = getSlotRecommendations(p, bestOrder[bi]);
          if (candRecs && candRecs[0] && candRecs[0].virtualPreset) {
            if (!foundBest || candRecs[0].score > foundBest.score) {
              foundBest = candRecs[0];
              foundSk = bestOrder[bi];
            }
          }
        }
        if (foundBest) {
          setToBeSlot(foundSk, foundBest.virtualPreset.slots[foundSk], foundBest.costEok);
          openSlotDrawer("tobe", foundSk);
          _callbacks.onToast(foundSk + " 추천 1순위('" + foundBest.title + "')를 TO-BE에 담았습니다.", "success");
        } else {
          _callbacks.onToast("추가 추천 업그레이드가 없습니다.", "warn");
        }
      } else if (action === "set-matrix-kind") {
        _ui.matrixFilter.kind = btn.dataset.matrixKind || "all";
        render();
      } else if (action === "select-matrix-monster") {
        var smId = btn.dataset.monsterId || "";
        _ui.breakdownModal.open = false;
        var chosenM = selectTargetMonster(smId);
        if (chosenM) _callbacks.onToast("'" + chosenM.name + "' 대상으로 전환했습니다.", "success");
      } else if (action === "open-target-guide") {
        var gid = btn.dataset.guideId || "";
        if (gid && typeof _callbacks.onOpenBossGuide === "function") {
          _callbacks.onOpenBossGuide(gid);
        }
      } else if (action === "jump-quest") {
        var qidJump = btn.dataset.questId || "";
        if (qidJump && typeof _callbacks.onJumpToQuest === "function") {
          _callbacks.onJumpToQuest(qidJump);
        }
      } else if (action === "open-doping") {
        var baseSnap = evaluateBuild(p);
        var baseSnapD = getActiveDamageObj(baseSnap, p);
        _ui.dopingModal.open = true;
        _ui.dopingModal.tab = btn.dataset.dopingTab || "hit";
        _ui.dopingModal.baseDmg = baseSnapD.totalSkillDmg;
        _ui.dopingModal.baseRawDmg = baseSnapD.rawTotalSkillDmg;
        _ui.dopingModal.baseAcc = baseSnap.totals.acc;
        _ui.dopingModal.baseCrit = baseSnap.totals.crit;
        render();
      } else if (action === "close-doping") {
        _ui.dopingModal.open = false;
        render();
      } else if (action === "open-breakdown") {
        _ui.breakdownModal.open = true;
        _ui.breakdownModal.tab = btn.dataset.bdTab || "hit";
        render();
      } else if (action === "close-breakdown") {
        _ui.breakdownModal.open = false;
        render();
      } else if (action === "open-calc-tab") {
        _ui.dopingModal.open = false;
        _ui.breakdownModal.open = false;
        if (typeof _callbacks.onOpenCalcTab === "function") {
          _callbacks.onOpenCalcTab(btn.dataset.calcTab || "farming");
        }
      } else if (action === "set-equip-layout") {
        _ui.equipLayout = btn.dataset.layout === "list" ? "list" : "grid";
        render();
      } else if (action === "select-slot") {
        selectSlot(btn.dataset.slot);
      } else if (action === "toggle-under-highlight") {
        _ui.highlightUnderLimit = !_ui.highlightUnderLimit;
        render();
      } else if (action === "toggle-preview-mode") {
        _ui.previewMode = !_ui.previewMode;
        if (!_ui.previewMode && _ui.tryOn.active) cancelTryOn();
        else render();
      } else if (action === "apply-tryon") {
        commitTryOn();
      } else if (action === "cancel-tryon") {
        cancelTryOn();
      } else if (action === "tryon-rec") {
        var recId = btn.dataset.recId;
        var recList = Array.isArray(_ui.lastRecs) ? _ui.lastRecs : [];
        var picked = recList.find(function (r) { return r.id === recId; });
        if (picked && picked.virtualPreset) {
          startTryOn(
            btn.dataset.slot || _ui.selectedSlot,
            picked.virtualPreset,
            picked.title,
            "추정 ~" + picked.costEok + "억",
            { costEok: picked.costEok, itemId: picked.itemId || "", enchantMode: picked.enchantMode || "primary_max" }
          );
        }
      } else if (action === "quick-max-slot") {
        var qSk = btn.dataset.slot || _ui.selectedSlot;
        var useTobeQuick = _ui.slotDrawer.open && _ui.slotDrawer.mode === "tobe";
        var qSlot = useTobeQuick ? clone(_ui.tobe.slots[qSk] || p.slots[qSk]) : p.slots[qSk];
        var qItem = qSlot && getItemById(qSlot.itemId);
        if (qSlot && qItem) {
          if (useTobeQuick) {
            applyItemToBuildSlot(qSlot, qItem, typeCfg, "primary_max");
            setToBeSlot(qSk, qSlot, 1.5);
            render();
            _callbacks.onToast(qSk + " 주스탯 한계작을 TO-BE에 담았습니다.", "success");
          } else {
            _ui.prevEvalSnap = evaluateBuild(p);
            applyItemToBuildSlot(qSlot, qItem, typeCfg, "primary_max");
            saveBuildState(b);
            render();
            _callbacks.onToast(qSk + " 주스탯 한계작 적용 완료", "success");
          }
        }
      } else if (action === "select-preset") {
        _ui.tobe = { slots: {}, costBySlot: {} };
        _ui.tryOn = { active: false, slot: "", label: "", costNote: "", costEok: 0, itemId: "", enchantMode: "primary_max", virtualPreset: null };
        b.activePreset = Number(btn.dataset.preset) || 1;
        saveBuildState(b);
        render();
      } else if (action === "set-compare-mode") {
        b.compareMode = btn.dataset.mode || "ability";
        saveBuildState(b, { skipSync: true });
        render();
      } else if (action === "clone-to-p2") {
        var copyP2 = clone(p);
        copyP2.name = "사냥 세팅";
        b.presets["2"] = copyP2;
        saveBuildState(b, { skipSync: true });
        render();
        _callbacks.onToast("보스 세팅(P1)을 P2(사냥 세팅)로 복사했습니다.", "success");
      } else if (action === "clone-to-p3") {
        var copy = clone(p);
        copy.name = (p.name || "세팅") + " (비교)";
        b.presets["3"] = copy;
        b.compareA = b.activePreset;
        b.compareB = 3;
        saveBuildState(b, { skipSync: true });
        render();
        _callbacks.onToast("현재 세팅을 P3(비교용)로 복제했습니다.", "success");
      } else if (action === "push-hit") {
        pushToHitCalc();
      } else if (action === "push-damage") {
        pushToDamageCalc();
      } else if (action === "reset-preset") {
        if (typeof global.confirm === "function" && !global.confirm("현재 프리셋의 장비·스탯·도핑을 초기값으로 되돌릴까요?")) return;
        _ui.tobe = { slots: {}, costBySlot: {} };
        _ui.tryOn = { active: false, slot: "", label: "", costNote: "", costEok: 0, itemId: "", enchantMode: "primary_max", virtualPreset: null };
        var prof = global.TWState.getActiveProfile();
        b.presets[pKey] = global.TWState.createDefaultBuildPreset(p.name || ("세팅 " + pKey), prof.job);
        saveBuildState(b);
        render();
        _callbacks.onToast("현재 프리셋을 초기화했습니다.", "warn");
      } else if (action === "apply-pet-preset") {
        var pid = btn.dataset.petPreset;
        var pp = PET_PRESETS.find(function (x) { return x.id === pid; });
        if (!pp) return;
        p.pet.presetId = pp.id;
        if (pp.skills) {
          PET_SKILLS.forEach(function (ps) {
            p.pet.skills[ps.key] = pp.skills.indexOf(ps.key) >= 0;
          });
        }
        if (pp.stats) {
          p.pet.primaryStat = pp.stats.primaryStat;
          p.pet.acc = pp.stats.acc;
          p.pet.crit = pp.stats.crit;
          p.pet.dmgPct = pp.stats.dmgPct;
          p.pet.hp = pp.stats.hp;
        }
        saveBuildState(b);
        render();
        _callbacks.onToast("펫 프리셋 '" + pp.label + "' 적용 완료", "success");
      } else if (action === "apply-ability") {
        var abId = btn.dataset.abId;
        var addIdx = Number(btn.dataset.addIdx);
        var addVal = Number(btn.dataset.addVal) || 0;
        var sk = b.rankSlot;
        var sIdx = b.rankSlotIdx;
        p.slots[sk].enabled = true;
        if (!Array.isArray(p.slots[sk].abilities)) p.slots[sk].abilities = [{ id: "", addIdx: -1, addVal: 0 }, { id: "", addIdx: -1, addVal: 0 }];
        p.slots[sk].abilities[sIdx] = { id: abId, addIdx: Number.isFinite(addIdx) ? addIdx : -1, addVal: addVal };
        saveBuildState(b);
        render();
        var ab = getAbilityById(abId);
        _callbacks.onToast(sk + " 슬롯 " + (sIdx + 1) + "에 '" + (ab ? ab.name : "어빌리티") + "' 장착 완료", "success");
      } else if (action === "apply-support-aquilus") {
        applySupportAquilusSet();
      } else if (action === "fix-slot-mismatch") {
        var fixSk = btn.dataset.slot;
        var fixRecs = getSlotRecommendations(p, fixSk).filter(function (r) { return r.kind === "item" && r.itemId; });
        if (fixRecs.length > 0) {
          var fixItem = getItemById(fixRecs[0].itemId);
          if (fixItem) {
            p.slots[fixSk].enabled = true;
            applyItemToBuildSlot(p.slots[fixSk], fixItem, typeCfg, fixRecs[0].enchantMode || "primary_max");
            saveBuildState(b);
            render();
            _callbacks.onToast(fixSk + " 슬롯을 정석 장비 '" + fixItem.name + "'(으)로 교체했습니다.", "success");
          }
        } else {
          _callbacks.onToast("추천 가능한 정석 장비를 찾지 못했습니다.", "warn");
        }
      } else if (action === "apply-all-enchant") {
        var batchMode = btn.dataset.enchMode;
        if (ENCHANT_PRESET_KEYS.indexOf(batchMode) < 0) return;
        if (batchMode === "none" && typeof global.confirm === "function" && !global.confirm("현재 현장비(AS-IS) 10부위를 모두 떡작(노인챈트)으로 변경할까요?")) return;
        var appliedCount = 0;
        SLOTS.forEach(function (skAll) {
          var sAll = p.slots[skAll];
          if (!sAll) return;
          sAll.enchantMode = batchMode;
          if (sAll.itemId) {
            var itAll = getItemById(sAll.itemId);
            if (itAll) {
              applyItemToBuildSlot(sAll, itAll, typeCfg, batchMode);
              appliedCount++;
            }
          }
        });
        b.compareEnchantMode = batchMode;
        saveBuildState(b);
        render();
        var emMeta = ENCHANT_MODES.find(function (x) { return x.key === batchMode; });
        _callbacks.onToast("전체 장비 '" + (emMeta ? emMeta.label : batchMode) + "' 일괄 적용 (" + appliedCount + "부위)", "success");
      } else if (action === "apply-slot-enchant") {
        var slotEnchMode = btn.dataset.enchMode;
        var targetSk = b.rankSlot;
        var targetS = p.slots[targetSk];
        if (!targetS || !targetS.itemId || ENCHANT_PRESET_KEYS.indexOf(slotEnchMode) < 0) return;
        var targetIt = getItemById(targetS.itemId);
        if (!targetIt) return;
        applyItemToBuildSlot(targetS, targetIt, typeCfg, slotEnchMode);
        saveBuildState(b);
        render();
        var emOne = ENCHANT_MODES.find(function (x) { return x.key === slotEnchMode; });
        _callbacks.onToast(targetSk + " '" + (emOne ? emOne.label : slotEnchMode) + "' 적용 완료", "success");
      } else if (action === "apply-item") {
        var itObj = getItemById(btn.dataset.itemId);
        if (!itObj) return;
        p.slots[b.rankSlot].enabled = true;
        applyItemToBuildSlot(p.slots[b.rankSlot], itObj, typeCfg, b.compareEnchantMode || "primary_max");
        saveBuildState(b);
        render();
        _callbacks.onToast(b.rankSlot + "에 '" + itObj.name + "' 장착 완료", "success");
      } else if (action === "toggle-ingame-diag") {
        if (!p.ingameCheck || typeof p.ingameCheck !== "object") p.ingameCheck = { open: false, mr: 0, def: 0, acc: 0, eva: 0 };
        p.ingameCheck.open = !p.ingameCheck.open;
        saveBuildState(b, { skipSync: true });
        render();
      } else if (action === "apply-acc-diff") {
        var dAcc = Math.round(Number(btn.dataset.diff) || 0);
        if (dAcc !== 0) {
          p.inner.extraAcc = (Number(p.inner.extraAcc) || 0) + dAcc;
          saveBuildState(b);
          render();
          _callbacks.onToast("기타 명중에 " + fmtSigned(dAcc) + " 반영 완료 (인게임 명중 보정과 일치)", "success");
        }
      } else if (action === "apply-option") {
        var opObj = getOptionById(btn.dataset.optionId);
        if (!opObj) return;
        var tgtOptIdx = [0, 1, 2].indexOf(Number(b.rankOptIdx)) >= 0 ? Number(b.rankOptIdx) : 0;
        var tgtSlot = p.slots[b.rankSlot];
        tgtSlot.enabled = true;
        var tgtArr = getSlotOptions(tgtSlot);
        tgtArr[tgtOptIdx] = { id: opObj.id, val: Number(btn.dataset.optionVal) || parseOptionMeta(opObj).max };
        tgtSlot.optionId = tgtArr[0].id;
        tgtSlot.optionVal = tgtArr[0].val;
        saveBuildState(b);
        render();
        _callbacks.onToast(b.rankSlot + " 부가옵션 " + (tgtOptIdx + 1) + "번 줄 교체 완료", "success");
      }
    });

    $("buildWorkspace").addEventListener("change", function (e) {
      var el = e.target;
      if (el.dataset.mbUiCheck === "keepExtOnTryOn") {
        _ui.keepExtOnTryOn = Boolean(el.checked);
        if (_ui.tryOn.active && _ui.tryOn.itemId) {
          rebuildTryOnVirtual(_ui.tryOn.itemId, _ui.tryOn.enchantMode, _ui.keepExtOnTryOn);
        } else {
          render();
        }
        return;
      }
      if (el.dataset.mbTryonEnch) {
        updateTryOnEnchantMode(el.value);
        return;
      }
      if (el.id === "mbMatrixGroupSel") {
        _ui.matrixFilter.groupId = el.value || "all";
        render();
        return;
      }
      if (el.id === "mbMatrixStatusSel") {
        _ui.matrixFilter.status = el.value || "all";
        render();
        return;
      }
      if (el.matches("[data-target-region],[data-mb-target-monster]")) return;
      var b = getBuildState();
      var p = b.presets[String(b.activePreset)];
      var d = getDmgData();
      var types = Array.isArray(d.calcTypes) ? d.calcTypes : [];
      var typeCfg = types.find(function (t) { return t.id === p.calcType; }) || types[0];
      var changed = false;
      var beforeEditSnap = null;
      if (!el.dataset.mbRank && !el.dataset.mbRankBool) {
        beforeEditSnap = evaluateBuild(p);
      }

      if (el.dataset.mbRankBool) {
        b[el.dataset.mbRankBool] = Boolean(el.checked);
        changed = true;
      } else if (el.dataset.mbDopingHit) {
        var dpH = ensureDopingObj(p);
        var hId = el.dataset.mbDopingHit;
        var hGrp = el.dataset.dopingGroup || "";
        if (el.checked) {
          if (hGrp) {
            getAllHitBuffs().forEach(function (bf) {
              if (bf.group === hGrp && bf.id !== hId) delete dpH.hitBuffs[bf.id];
            });
          }
          dpH.hitBuffs[hId] = true;
        } else {
          delete dpH.hitBuffs[hId];
        }
        if (hId === "excavation" && p.inner) {
          p.inner.excavation = Boolean(el.checked);
        }
        if (DUAL_HIT_TO_BB[hId]) {
          if (!p.battleBuffs) p.battleBuffs = {};
          if (el.checked) p.battleBuffs[DUAL_HIT_TO_BB[hId]] = true;
          else delete p.battleBuffs[DUAL_HIT_TO_BB[hId]];
        }
        changed = true;
      } else if (el.dataset.mbDopingTrust) {
        var dpT = ensureDopingObj(p);
        var tv = Math.round(Number(el.value) || 6);
        dpT.trustVal = Math.min(34, Math.max(6, tv));
        el.value = String(dpT.trustVal);
        changed = true;
      } else if (el.dataset.mbErMode && el.dataset.mbErId) {
        var dpE = ensureDopingObj(p);
        var erMode = el.dataset.mbErMode === "rare" ? "rare" : "exp";
        var erId = el.dataset.mbErId;
        var erGrp = el.dataset.mbErGroup || "";
        var erMap = erMode === "rare" ? dpE.rareChecked : dpE.expChecked;
        if (el.checked) {
          if (erGrp) {
            var erList = ((getBuffData()[erMode] || {}).buffs) || [];
            erList.forEach(function (bf) {
              if (bf.excludeGroup === erGrp && bf.id !== erId) delete erMap[bf.id];
            });
          }
          erMap[erId] = true;
        } else {
          delete erMap[erId];
        }
        changed = true;
      } else if (el.dataset.mbRank) {
        var rk = el.dataset.mbRank;
        if (rk === "rankSlotIdx" || rk === "rankOptIdx" || rk === "compareA" || rk === "compareB") b[rk] = Number(el.value);
        else b[rk] = el.value;
        changed = true;
      } else if (el.dataset.mbBb) {
        var bbId = el.dataset.mbBb;
        if (!p.battleBuffs) p.battleBuffs = {};
        if (el.checked) p.battleBuffs[bbId] = true;
        else delete p.battleBuffs[bbId];
        if (DUAL_BB_TO_HIT[bbId]) {
          var dpDual = ensureDopingObj(p);
          if (el.checked) dpDual.hitBuffs[DUAL_BB_TO_HIT[bbId]] = true;
          else delete dpDual.hitBuffs[DUAL_BB_TO_HIT[bbId]];
        }
        changed = true;
      } else if (el.dataset.mbField) {
        var fk = el.dataset.mbField;
        if (["skillPct", "critPct", "hits"].indexOf(fk) >= 0) p.skillCustomized = true;
        if (fk === "combo") p.combo = Boolean(el.checked);
        else if (fk === "character") {
          var nextChar = el.value;
          var ch = (d.characters || []).find(function (c) { return c.name === nextChar; });
          if (ch) {
            var nextDefStyle = (global.TWCharRules && global.TWCharRules.getDefaultStyle)
              ? global.TWCharRules.getDefaultStyle(nextChar)
              : ch.defaultType;
            if (nextDefStyle && nextDefStyle !== p.calcType) {
              global.TWState.setBuildCalcType(p, nextDefStyle);
              var newTypeCfg = types.find(function (t) { return t.id === p.calcType; }) || typeCfg;
              SLOTS.forEach(function (skR) {
                var sR = p.slots[skR];
                if (sR && sR.itemId && sR.enchantMode !== "custom") {
                  var itR = getItemById(sR.itemId);
                  if (itR) applyItemToBuildSlot(sR, itR, newTypeCfg, sR.enchantMode);
                }
              });
            }
          }
          // Sync character & compatible style across P1/P2/P3 and active profile
          ["1", "2", "3"].forEach(function (pkAll) {
            var prAll = b.presets[pkAll];
            if (!prAll) return;
            global.TWState.setBuildCharacter(prAll, nextChar);
            if (pkAll !== String(b.activePreset) && global.TWCharRules && typeof global.TWCharRules.resolveStyle === "function") {
              global.TWState.setBuildCalcType(prAll, global.TWCharRules.resolveStyle(nextChar, prAll.calcType));
            }
          });
          if (global.TWState && global.TWState.getActiveProfile) {
            var actP1 = global.TWState.getActiveProfile();
            if (actP1) {
              if (typeof global.TWState.syncProfileStyle === "function") {
                global.TWState.syncProfileStyle(actP1, { job: nextChar, buildSpec: "", attackStyle: p.calcType, calcType: p.calcType, syncAllPresets: true });
              } else {
                actP1.job = nextChar;
                actP1.calcType = p.calcType;
                actP1.attackStyle = p.calcType;
              }
            }
          }
          _callbacks.onToast("프로필 캐릭터(" + nextChar + ")와 P1~P3 전체에 반영했습니다.", "success");
        } else if (fk === "skillIdx") {
          var sIdxNew = Math.max(0, Number(el.value) || 0);
          p.skillIdx = sIdxNew;
          p.skillCustomized = false;
          var chSk = (d.characters || []).find(function (c) { return c.name === p.character; });
          if (chSk && Array.isArray(chSk.skills) && chSk.skills[sIdxNew]) {
            p.skillPct = Number(chSk.skills[sIdxNew].skillPct) || p.skillPct;
            p.critPct = Number(chSk.skills[sIdxNew].critPct) || p.critPct;
            p.hits = Number(chSk.skills[sIdxNew].hits) || p.hits;
          }
        } else if (fk === "calcType") {
          global.TWState.setBuildCalcType(p, el.value);
          var nextTypeCfg = types.find(function (t) { return t.id === p.calcType; }) || typeCfg;
          var chForType = (d.characters || []).find(function (c) { return c.name === p.character; });
          if (chForType && Array.isArray(chForType.skills)) {
            var matchIdx = -1;
            for (var si = 0; si < chForType.skills.length; si++) {
              if (!chForType.skills[si].calcType || chForType.skills[si].calcType === p.calcType) {
                matchIdx = si; break;
              }
            }
            if (matchIdx >= 0) {
              var mSk = chForType.skills[matchIdx];
              p.skillIdx = matchIdx;
              p.skillCustomized = false;
              p.skillPct = Number(mSk.skillPct) || p.skillPct;
              p.critPct = Number(mSk.critPct) || p.critPct;
              p.hits = Number(mSk.hits) || p.hits;
            }
          }
          SLOTS.forEach(function (skR2) {
            var sR2 = p.slots[skR2];
            if (sR2 && sR2.itemId && sR2.enchantMode !== "custom") {
              var itR2 = getItemById(sR2.itemId);
              if (itR2) applyItemToBuildSlot(sR2, itR2, nextTypeCfg, sR2.enchantMode);
            }
          });
          if (global.TWState && global.TWState.getActiveProfile) {
            var actP2 = global.TWState.getActiveProfile();
            if (actP2) {
              if (typeof global.TWState.syncProfileStyle === "function") {
                global.TWState.syncProfileStyle(actP2, { job: actP2.job, buildSpec: "", attackStyle: p.calcType, calcType: p.calcType });
              } else {
                actP2.calcType = p.calcType;
                actP2.attackStyle = p.calcType;
              }
            }
          }
        } else if (fk === "name" || fk === "bossId" || fk === "groundId" || fk === "onekillGroundId") {
          p[fk] = el.value;
          if (fk === "bossId" || fk === "groundId") {
            syncTargetMonsterFromLegacyFields(p, fk);
          }
        } else if (fk === "etaLevel") {
          p.etaLevel = parseEtaLevel(el.value, 0);
        } else {
          p[fk] = Number(el.value) || 0;
        }
        changed = true;
      } else if (el.dataset.mbStat) {
        p.stats[el.dataset.mbStat] = Math.max(0, Number(el.value) || 0);
        changed = true;
      } else if (el.dataset.mbSb) {
        p.statBuffs[el.dataset.mbSb] = Number(el.value) || 0;
        changed = true;
      } else if (el.dataset.mbInner) {
        var ik = el.dataset.mbInner;
        p.inner[ik] = ik === "titleId" ? el.value : (Number(el.value) || 0);
        changed = true;
      } else if (el.dataset.mbInnerBool) {
        p.inner[el.dataset.mbInnerBool] = Boolean(el.checked);
        if (el.dataset.mbInnerBool === "excavation") {
          var dpExc = ensureDopingObj(p);
          if (el.checked) dpExc.hitBuffs.excavation = true;
          else delete dpExc.hitBuffs.excavation;
        }
        changed = true;
      } else if (el.dataset.mbPetSkill) {
        p.pet.presetId = "custom";
        p.pet.skills[el.dataset.mbPetSkill] = Boolean(el.checked);
        changed = true;
      } else if (el.dataset.mbPet) {
        p.pet.presetId = "custom";
        p.pet[el.dataset.mbPet] = Number(el.value) || 0;
        changed = true;
      } else if (el.dataset.mbPassive) {
        p.passives[el.dataset.mbPassive] = Boolean(el.checked);
        changed = true;
      } else if (el.dataset.mbPassiveNum) {
        p.passives[el.dataset.mbPassiveNum] = Math.max(0, Number(el.value) || 0);
        changed = true;
      } else if (el.dataset.mbParty) {
        if (el.checked) p.party[el.dataset.mbParty] = true;
        else delete p.party[el.dataset.mbParty];
        changed = true;
      } else if (el.dataset.mbDiag) {
        if (!p.ingameCheck || typeof p.ingameCheck !== "object") p.ingameCheck = { open: true, mr: 0, def: 0, acc: 0, eva: 0 };
        p.ingameCheck[el.dataset.mbDiag] = Math.max(0, Math.round(Number(el.value) || 0));
        changed = true;
      } else if (el.dataset.mbSlot && el.dataset.mbOptField) {
        var osk = el.dataset.mbSlot;
        var oIdx2 = [0, 1, 2].indexOf(Number(el.dataset.mbOptIdx)) >= 0 ? Number(el.dataset.mbOptIdx) : 0;
        var ofield = el.dataset.mbOptField;
        var useTobeOpt = _ui.slotDrawer.open && _ui.slotDrawer.mode === "tobe" && _ui.equipLayout !== "list";
        var sOptSlot = useTobeOpt ? clone(_ui.tobe.slots[osk] || p.slots[osk]) : p.slots[osk];
        var arr3 = getSlotOptions(sOptSlot);
        if (ofield === "id") {
          var chosenOp = getOptionById(el.value);
          arr3[oIdx2] = { id: el.value, val: chosenOp ? parseOptionMeta(chosenOp).max : 0 };
        } else if (ofield === "val") {
          arr3[oIdx2].val = Math.max(0, Number(el.value) || 0);
        }
        sOptSlot.optionId = arr3[0].id;
        sOptSlot.optionVal = arr3[0].val;
        if (useTobeOpt) { setToBeSlot(osk, sOptSlot); render(); return; }
        changed = true;
      } else if (el.dataset.mbExtra) {
        p.extra[el.dataset.mbExtra] = Number(el.value) || 0;
        changed = true;
      } else if (el.dataset.mbSlot && el.dataset.mbAbilField) {
        var ask = el.dataset.mbSlot;
        var aIdx = Number(el.dataset.mbAbilIdx) === 1 ? 1 : 0;
        var af = el.dataset.mbAbilField;
        var useTobeAb = _ui.slotDrawer.open && _ui.slotDrawer.mode === "tobe" && _ui.equipLayout !== "list";
        var abHostSlot = useTobeAb ? clone(_ui.tobe.slots[ask] || p.slots[ask]) : p.slots[ask];
        if (!Array.isArray(abHostSlot.abilities)) abHostSlot.abilities = [{ id: "", addIdx: -1, addVal: 0 }, { id: "", addIdx: -1, addVal: 0 }];
        var targetAb = abHostSlot.abilities[aIdx];
        var otherAb = abHostSlot.abilities[aIdx === 0 ? 1 : 0];
        if (af === "id") {
          if (el.value && otherAb && otherAb.id === el.value) {
            _callbacks.onToast("같은 부위에 동일한 어빌리티를 중복 장착할 수 없습니다.", "warn");
            render();
            return;
          }
          targetAb.id = el.value;
          targetAb.addIdx = -1;
          targetAb.addVal = 0;
        } else if (af === "addIdx") {
          targetAb.addIdx = Number(el.value);
          var abObj = getAbilityById(targetAb.id);
          if (abObj && abObj.parsedAdd && abObj.parsedAdd[targetAb.addIdx]) {
            targetAb.addVal = abObj.parsedAdd[targetAb.addIdx].max;
          } else {
            targetAb.addVal = 0;
          }
        } else if (af === "addVal") {
          targetAb.addVal = Math.max(0, Number(el.value) || 0);
        }
        if (useTobeAb) { setToBeSlot(ask, abHostSlot); render(); return; }
        changed = true;
      } else if (el.dataset.mbSlot && el.dataset.mbSlotField) {
        var sk2 = el.dataset.mbSlot;
        var sf = el.dataset.mbSlotField;
        var useTobeSlot = _ui.slotDrawer.open && _ui.slotDrawer.mode === "tobe" && _ui.equipLayout !== "list";
        var sObj = useTobeSlot ? clone(_ui.tobe.slots[sk2] || p.slots[sk2]) : p.slots[sk2];
        var nextCostEok = undefined;
        if (sf === "enabled" || sf === "polished") {
          sObj[sf] = Boolean(el.checked);
        } else if (sf === "itemId") {
          var item = getItemById(el.value);
          if (useTobeSlot || (_ui.previewMode && item)) {
            if (item) {
              sObj.enabled = true;
              if (!_ui.keepExtOnTryOn) {
                sObj.abilities = [{ id: "", addIdx: -1, addVal: 0 }, { id: "", addIdx: -1, addVal: 0 }];
                sObj.options = [{ id: "", val: 0 }, { id: "", val: 0 }, { id: "", val: 0 }];
                sObj.optionId = "";
                sObj.optionVal = 0;
              }
              applyItemToBuildSlot(sObj, item, typeCfg, sObj.enchantMode === "custom" ? "primary_max" : sObj.enchantMode);
              nextCostEok = estimateItemCostEok(sk2, item);
            } else {
              sObj.itemId = "";
              nextCostEok = 0;
            }
            setToBeSlot(sk2, sObj, nextCostEok);
            render();
            return;
          }
          if (item) applyItemToBuildSlot(sObj, item, typeCfg, sObj.enchantMode === "custom" ? "primary_max" : sObj.enchantMode);
          else sObj.itemId = "";
        } else if (sf === "enchantMode") {
          sObj.enchantMode = el.value;
          if (el.value !== "custom" && sObj.itemId) {
            var itEnch = getItemById(sObj.itemId);
            if (itEnch) applyItemToBuildSlot(sObj, itEnch, typeCfg, el.value);
          }
        } else if (sf === "enhanceLevel") {
          sObj.enhanceLevel = Math.min(15, Math.max(0, Math.round(Number(el.value) || 0)));
          if (!useTobeSlot && sk2 === "무기" && global.TWCalcPhaseA && global.TWCalcPhaseA.calculateWeapon) {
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
        } else if (sf === "optionId") {
          sObj.optionId = el.value;
          var optObj = getOptionById(el.value);
          sObj.optionVal = optObj ? parseOptionMeta(optObj).max : 0;
        } else {
          sObj[sf] = Number(el.value) || 0;
          if (typeCfg.primaryKey === "마법방어" && (sf === "baseP" || sf === "enchP")) {
            sObj.baseMr = (Number(sObj.baseP) || 0) + (Number(sObj.enchP) || 0);
          }
          if (sf !== "sienaPct" && sf !== "optionVal") {
            sObj.enchantMode = "custom";
          }
        }
        if (useTobeSlot) {
          setToBeSlot(sk2, sObj, nextCostEok);
          render();
          return;
        }
        changed = true;
      }

      if (changed) {
        if (beforeEditSnap) _ui.prevEvalSnap = beforeEditSnap;
        var isUiOnlyChange = Boolean(el.dataset.mbRank || el.dataset.mbRankBool);
        saveBuildState(b, isUiOnlyChange ? { skipSync: true } : undefined);
        render();
      }
    });

    $("buildWorkspace").addEventListener("toggle", function (e) {
      var tgt = e.target;
      if (tgt && tgt.dataset && tgt.dataset.mbAcc) {
        _ui.sideAcc[tgt.dataset.mbAcc] = Boolean(tgt.open);
      }
    }, true);

    $("buildWorkspace").addEventListener("input", function (e) {
      var el = e.target;
      if (!el) return;
      if (el.id === "mbMatrixSearchInput") {
        _ui.matrixFilter.q = el.value || "";
        var wrapEl = $("mbMatrixTableWrap");
        if (wrapEl) {
          var bM = getBuildState();
          var pM = bM.presets[String(bM.activePreset)];
          var evM = evaluateBuild(pM);
          wrapEl.innerHTML = renderMatrixTableHtml(pM, evM);
        }
        return;
      }
      if (!el.dataset) return;
      var inScope = typeof el.closest === "function" && (el.closest("#mbSideDrawer") || el.closest("#mbSpecModal"));
      if (!inScope) return;
      var b = getBuildState();
      var p = b.presets[String(b.activePreset)];
      var raw = el.value;
      var touched = false;
      if (el.dataset.mbStat) {
        p.stats[el.dataset.mbStat] = Math.max(0, Number(raw) || 0);
        var pureWarning = inScope.querySelector("[data-mb-pure-stat-warning]");
        if (pureWarning) {
          var overCap = hasPureStatOverCap(p.stats);
          var revealWarning = overCap && pureWarning.hidden;
          pureWarning.hidden = !overCap;
          if (revealWarning) pureWarning.scrollIntoView({ block: "nearest", inline: "nearest" });
        }
        touched = true;
      } else if (el.dataset.mbSb) {
        p.statBuffs[el.dataset.mbSb] = Number(raw) || 0;
        touched = true;
      } else if (el.dataset.mbInner && el.dataset.mbInner !== "titleId") {
        p.inner[el.dataset.mbInner] = Number(raw) || 0;
        touched = true;
      } else if (el.dataset.mbPet) {
        p.pet.presetId = "custom";
        p.pet[el.dataset.mbPet] = Number(raw) || 0;
        touched = true;
      } else if (el.dataset.mbExtra) {
        p.extra[el.dataset.mbExtra] = Number(raw) || 0;
        touched = true;
      } else if (el.dataset.mbPassiveNum) {
        p.passives[el.dataset.mbPassiveNum] = Math.max(0, Number(raw) || 0);
        touched = true;
      } else if (el.dataset.mbDiag) {
        if (!p.ingameCheck || typeof p.ingameCheck !== "object") p.ingameCheck = { open: true, mr: 0, def: 0, acc: 0, eva: 0 };
        p.ingameCheck[el.dataset.mbDiag] = Math.max(0, Math.round(Number(raw) || 0));
        touched = true;
      } else if (el.dataset.mbField && ["etaLevel", "runeLevel", "element", "skillPct", "critPct", "hits", "weaponAdd"].indexOf(el.dataset.mbField) >= 0) {
        var fk = el.dataset.mbField;
        p[fk] = fk === "etaLevel" ? parseEtaLevel(raw, 0) : (Number(raw) || 0);
        if (["skillPct", "critPct", "hits"].indexOf(fk) >= 0) p.skillCustomized = true;
        touched = true;
      }
      if (!touched) return;
      saveBuildState(b);
      var evNow = evaluateBuild(p);
      var tobePNow = buildToBePreset(p);
      var isTryOnNow = Boolean(tobePNow);
      var displayEvNow = isTryOnNow ? evaluateBuild(tobePNow) : evNow;
      var diffNow = isTryOnNow ? computeTryOnDiff(evNow, displayEvNow, p.etaLevel, tobePNow.etaLevel, p.hudMode) : null;
      var hudSlot = $("mbStickyHudSlot");
      if (hudSlot) hudSlot.innerHTML = renderStickyHud(evNow, displayEvNow, p, isTryOnNow, diffNow);
      var specHud = $("mbSpecModalHud");
      if (specHud) specHud.innerHTML = renderSpecModalHudInner(displayEvNow, p);
      var specLim = $("mbSpecLimitMonitor");
      if (specLim) specLim.innerHTML = renderLimitMonitor(evNow);
      var specDiag = $("mbSpecDiagTable");
      if (specDiag) specDiag.innerHTML = renderSpecDiagTableHtml(p, evNow);
      var wsEl = $("buildWorkspace");
      if (wsEl && typeof wsEl.querySelectorAll === "function") {
        wsEl.querySelectorAll("[data-mb-eff-stat]").forEach(function (em) {
          var sk = em.dataset.mbEffStat;
          if (sk && evNow.effStats[sk] !== undefined) em.textContent = "실효 " + fmtNum(evNow.effStats[sk]);
        });
        var sChar = wsEl.querySelector("[data-mb-sum-char]");
        if (sChar) sChar.textContent = p.character + " · 에타 " + p.etaLevel;
        var sStats = wsEl.querySelector("[data-mb-sum-stats]");
        if (sStats) sStats.textContent = evNow.keyMap.pChar + " " + fmtNum(evNow.effStats[evNow.keyMap.pChar]) + " · DEX " + fmtNum(evNow.effStats.DEX);
        var sPure = wsEl.querySelector("[data-mb-sum-pure-total]");
        if (sPure) {
          var newSum = STAT_META.reduce(function (accS, smI) { return accS + (Number(p.stats[smI.key]) || 0); }, 0);
          sPure.textContent = fmtNum(newSum);
        }
        var sPet = wsEl.querySelector("[data-mb-sum-pet]");
        if (sPet) {
          var pCnt = PET_SKILLS.filter(function (ps) { return Boolean(p.pet && p.pet.skills && p.pet.skills[ps.key]); }).length;
          sPet.textContent = "펫 " + pCnt + " · 렐릭 +" + fmtNum(p.inner.relicAcc) + (p.inner.excavation ? " · 발굴지 ✓" : "");
        }
        var sAtk = wsEl.querySelector("[data-mb-sum-atk]");
        if (sAtk) sAtk.textContent = "공피 " + evNow.buffLimits.atkGroup.raw.toFixed(0) + "/" + BUFF_CAPS.atkGroup + "%";
        var sDiag = wsEl.querySelector("[data-mb-sum-diag]");
        if (sDiag) {
          var dNow = buildSpecDiagMetrics(p, evNow);
          sDiag.textContent = dNow.summaryText;
        }
      }
    });

    if (!_escBound) {
      _escBound = true;
      document.addEventListener("keydown", function (e) {
        if (e.key !== "Escape") return;
        if (_ui.specModal.open || _ui.dopingModal.open || _ui.breakdownModal.open) {
          _ui.specModal.open = false;
          _ui.dopingModal.open = false;
          _ui.breakdownModal.open = false;
          syncDrawerBodyLock();
          render();
        } else if (_ui.slotDrawer.open) {
          closeSlotDrawer();
        } else if (_ui.sideDrawerOpen && getActiveSubTab() !== "compare") {
          setSideDrawerOpen(false);
        }
      });
    }
  }

  function openSpecModal(tabKey) {
    var allowed = ["pet_inner", "passive_cap", "diff_diag"];
    _ui.specModal.open = true;
    _ui.specModal.tab = allowed.indexOf(tabKey) >= 0 ? tabKey : "pet_inner";
    syncDrawerBodyLock();
    render();
    return true;
  }

  function closeSpecModal() {
    _ui.specModal.open = false;
    syncDrawerBodyLock();
    render();
    return true;
  }

  function openDopingModal(tab) {
    var b = getBuildState();
    var p = b.presets[String(b.activePreset)];
    var snap = evaluateBuild(p);
    var snapD = getActiveDamageObj(snap, p);
    _ui.dopingModal.open = true;
    _ui.dopingModal.tab = tab || "hit";
    _ui.dopingModal.baseDmg = snapD.totalSkillDmg;
    _ui.dopingModal.baseRawDmg = snapD.rawTotalSkillDmg;
    _ui.dopingModal.baseAcc = snap.totals.acc;
    _ui.dopingModal.baseCrit = snap.totals.crit;
    render();
  }

  function openBreakdownModal(tab) {
    _ui.breakdownModal.open = true;
    _ui.breakdownModal.tab = tab || "hit";
    render();
  }

  function init(cfg) {
    var c = cfg || {};
    _items = Array.isArray(c.items) ? c.items : [];
    _abilities = Array.isArray(c.abilities) ? c.abilities : [];
    _options = Array.isArray(c.options) ? c.options : [];
    var fbAll = global.TW_FALLBACK_DATA || {};
    _dmgData = (c.damageData && typeof c.damageData === "object") ? c.damageData : (fbAll.calcDamage || _dmgData);
    _hitData = (c.hitData && Array.isArray(c.hitData.dexBuffs) && c.hitData.dexBuffs.length > 0) ? c.hitData : (fbAll.calcHit || c.hitData || _hitData);
    var normBuffIn = normalizeBuffDataShape(c.buffData);
    _buffData = (normBuffIn && (normBuffIn.exp.buffs.length > 0 || normBuffIn.rare.buffs.length > 0)) ? c.buffData : (fbAll.calcBuffs || c.buffData || _buffData);
    _onekillData = (c.onekillData && typeof c.onekillData === "object") ? c.onekillData : (fbAll.calcPhaseB || _onekillData);
    _farmingData = (c.farmingData && typeof c.farmingData === "object") ? c.farmingData : (fbAll.calcFarming || _farmingData);
    _monstersData = (c.monstersData && typeof c.monstersData === "object") ? c.monstersData : (fbAll.monsters || _monstersData);
    _questsData = Array.isArray(c.questsData) ? c.questsData : (fbAll.quests || _questsData);
    if (typeof c.onSubTabChange === "function") _callbacks.onSubTabChange = c.onSubTabChange;
    if (typeof c.onOpenCalcTab === "function") _callbacks.onOpenCalcTab = c.onOpenCalcTab;
    if (typeof c.onBuildChange === "function") _callbacks.onBuildChange = c.onBuildChange;
    if (typeof c.onToast === "function") _callbacks.onToast = c.onToast;
    if (typeof c.onOpenBossGuide === "function") _callbacks.onOpenBossGuide = c.onOpenBossGuide;
    if (typeof c.onJumpToQuest === "function") _callbacks.onJumpToQuest = c.onJumpToQuest;
    bindEvents();
    if (getEquippedCount() > 0) {
      syncAllCalculatorsSilent();
    }
    render();
  }

  function applySupportAquilusSet() {
    var b = getBuildState();
    var p = b.presets[String(b.activePreset)];
    var d = getDmgData();
    var types = Array.isArray(d.calcTypes) ? d.calcTypes : [];
    var typeCfg = types.find(function (t) { return t.id === p.calcType; }) || types[0];
    if (!p || !typeCfg) return { applied: 0, slots: [] };

    _ui.prevEvalSnap = evaluateBuild(p);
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
    render();
    _callbacks.onToast(p.character + " 지원 아퀼 풀세트(" + equippedSlots.length + "부위 · 어빌 · 부옵 3줄) 장착 완료!", "success");
    return { applied: equippedSlots.length, slots: equippedSlots };
  }

  function setItems(nextItems) {
    _items = Array.isArray(nextItems) ? nextItems : [];
    render();
  }

  global.TWBuild = {
    CHAR_EQUIP_RULES: CHAR_EQUIP_RULES,
    ARTIFACT_TYPE_RULES: ARTIFACT_TYPE_RULES,
    BATTLE_BUFF_ITEMS: BATTLE_BUFF_ITEMS,
    BUFF_CAPS: BUFF_CAPS,
    PET_SKILLS: PET_SKILLS,
    PET_PRESETS: PET_PRESETS,
    ENCHANT_MODES: ENCHANT_MODES,
    init: init,
    setItems: setItems,
    render: render,
    getActiveSubTab: getActiveSubTab,
    setActiveSubTab: setActiveSubTab,
    getActiveWorkspaceTab: getActiveWorkspaceTab,
    setWorkspaceTab: setWorkspaceTab,
    selectSlot: selectSlot,
    getSlotLimitStatus: getSlotLimitStatus,
    buildIngameTooltipCheck: buildIngameTooltipCheck,
    getSlotRecommendations: getSlotRecommendations,
    getRecommendedUpgradesForSlot: getSlotRecommendations,
    getSlotStyleMismatch: getSlotStyleMismatch,
    computeTryOnDiff: computeTryOnDiff,
    startTryOn: startTryOn,
    updateTryOnEnchantMode: updateTryOnEnchantMode,
    commitTryOn: commitTryOn,
    cancelTryOn: cancelTryOn,
    getTryOnState: getTryOnState,
    getItemsForSlot: getItemsForSlot,
    getIncompatibleSlots: getIncompatibleSlots,
    applyItemToBuildSlot: applyItemToBuildSlot,
    compareEnchantStagesForSlot: compareEnchantStagesForSlot,
    evaluateBuild: evaluateBuild,
    rankAbilitiesForSlot: rankAbilitiesForSlot,
    rankItemsForSlot: rankItemsForSlot,
    rankOptionsForSlot: rankOptionsForSlot,
    pushToHitCalc: pushToHitCalc,
    pushToDamageCalc: pushToDamageCalc,
    syncAllCalculatorsSilent: syncAllCalculatorsSilent,
    toggleEquipItemFromDb: toggleEquipItemFromDb,
    isItemEquipped: isItemEquipped,
    getEquippedCount: getEquippedCount,
    syncFromCalcEquip: syncFromCalcEquip,
    applySupportAquilusSet: applySupportAquilusSet,
    isAbilityAllowedForSlot: isAbilityAllowedForSlot,
    parseOptionMeta: parseOptionMeta,
    openDopingModal: openDopingModal,
    openBreakdownModal: openBreakdownModal,
    openSpecModal: openSpecModal,
    closeSpecModal: closeSpecModal,
    applyDopingPreset: applyDopingPreset,
    setSideDrawerOpen: setSideDrawerOpen,
    isSideDrawerOpen: isSideDrawerOpen,
    openSlotDrawer: openSlotDrawer,
    closeSlotDrawer: closeSlotDrawer,
    commitToBe: commitToBe,
    resetToBe: resetToBe,
    getToBeChangedKeys: getToBeChangedKeys,
    bindTargetPicker: bindTargetPicker,
    calculatorTarget: function (mode, calc) {
      var b = getBuildState();
      var p = b.presets[b.activePreset];
      var m = resolveSelectedMonster(p);
      var hunt = mode === "onekill";
      if (calc && m) {
        var damage = calc.damage;
        var key = hunt ? "onekillGroundId" : "calcDamageBossId";
        var activeId = hunt ? calc.onekill.groundId : damage.presets[damage.activePreset].bossId;
        if ((m.entityType === "mob") !== hunt || (m[key] && m[key] !== activeId)) {
          m = getMonstersData().monsters.find(function (candidate) {
            return (candidate.entityType === "mob") === hunt && candidate[key] === activeId;
          });
        }
      }
      if (!m) return { monster: null, mapped: true, html: targetPicker(null) };
      var ck = evaluateMonsterChecks(evaluateBuild(p), p, m);
      return { monster: m, mapped: hasDamageModel(m), html: targetPicker(m) + targetConditions(m, ck, p) +
        [ ["관통", ck.pierce], ["주스탯", ck.primaryStat], ["명중", ck.acc], ["크리", ck.crit] ].map(function (pair) {
          return '<span class="mb-entry-req">' + pair[0] + ' ' + hudCutBadge(pair[1]) + '</span>';
        }).join("") };
    },
    jumpToTargetQuest: function (id) { _callbacks.onJumpToQuest(id); },
    selectTargetMonster: selectTargetMonster,
    getMonstersData: getMonstersData,
    evaluateMonsterChecks: evaluateMonsterChecks
  };
})(window);
