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
    { id: "bb_snowman", bucket: "isabel", label: "눈사람족 특제 포션", pct: 20 },
    { id: "bb_isabel_dmg", bucket: "isabel", label: "이자벨의 비법(대미지)", pct: 10 },
    { id: "bb_isabel_elixir", bucket: "isabel", label: "이자벨의 특선 묘약(대미지)", pct: 10 },
    { id: "bb_illum", bucket: "isabel", label: "일루미네이션 축제 음료", pct: 10 },
    { id: "bb_isabel_battle", bucket: "isabel", label: "이자벨의 비법(전투)", pct: 10 },
    { id: "bb_attend", bucket: "normal", label: "스페셜 출석 체크 버프", pct: 10 },
    { id: "bb_explore", bucket: "normal", label: "탐험 포인트 버프", pct: 5 },
    { id: "bb_rune_counter", bucket: "normal", label: "룬 스킬 (최후의 반격)", pct: 20 },
    { id: "bb_tw_aura", bucket: "normal", label: "테일즈위버의 기운", pct: 5 },
    { id: "bb_kai_awake", bucket: "normal", label: "改-각성의 비약", pct: 5 },
    { id: "bb_club_p", bucket: "normal", label: "클럽 Type-P", pct: 5 },
    { id: "bb_ham", bucket: "normal", label: "괴력의 햄", pct: 10 },
    { id: "bb_title_dmg", bucket: "base", label: "칭호 공격피해", pct: 20 },
    { id: "bb_art_power", bucket: "special", label: "아티팩트 (힘)", pct: 30 },
    { id: "bb_relic_opt", bucket: "special", label: "렐릭 부가옵션", pct: 10 }
  ];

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
    { key: "loadout", label: "내 스펙 · 장비 관리" },
    { key: "compare", label: "효율 비교 (어빌 · 장비 · 부가옵션)" }
  ];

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
  var _bound = false;
  var _tabsBound = false;
  var _callbacks = {
    onSubTabChange: function () {},
    onOpenCalcTab: function () {},
    onToast: function () {}
  };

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
      formula: { polishBonusFlat: 10, elementBase: 80, elementScale: 0.005, comboBonusPct: 15, maxEnemyStatRedPct: 60, baseSeriesPct: 25 },
      calcTypes: [{ id: "STAB", label: "찌르기", primaryKey: "찌르기", secondaryKey: "베기", equipW1: 7.7, equipW2: 0.7, stat1Label: "STAB", stat2Label: "HACK", statW1: 2.1, statW2: 0.5 }],
      characters: [],
      passives: [],
      partySynergies: [],
      bosses: [{ id: "apeteria_normal", name: "아페테리아 (일반)", defCoeff: 15500, pierceCut: 19000, dmgRedPct: 35 }]
    };
  }

  function getHitData() {
    if (_hitData && typeof _hitData === "object") return _hitData;
    var fb = global.TW_FALLBACK_DATA && global.TW_FALLBACK_DATA.calcHit;
    if (fb && typeof fb === "object") return fb;
    return {
      titles: [{ id: "none", name: "없음", acc: 0, crit: 0 }],
      bossCutlines: [
        { id: "eclipse_6", name: "이클립스 6보스", acc: 1650, crit: 3150 },
        { id: "apeteria_normal", name: "아페테리아 (일반)", acc: 2150, crit: 4000 },
        { id: "apeteria_hard", name: "토벌전 · 아페테리아 (어려움)", acc: 2300, crit: 4300 }
      ]
    };
  }

  function getEtaCap(lv) {
    if (global.TWCalcPhaseB && typeof global.TWCalcPhaseB.getEtaMaxDamage === "function") {
      return global.TWCalcPhaseB.getEtaMaxDamage(lv);
    }
    var n = Math.min(100, Math.max(1, Number(lv) || 1));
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

  function saveBuildState(next) {
    if (global.TWState && global.TWState.saveBuildState) {
      return global.TWState.saveBuildState(next);
    }
    return next;
  }

  function getActiveSubTab() {
    var b = getBuildState();
    return SUB_TABS.some(function (t) { return t.key === b.activeSubTab; }) ? b.activeSubTab : "loadout";
  }

  function setActiveSubTab(tabKey, options) {
    if (!SUB_TABS.some(function (t) { return t.key === tabKey; })) return false;
    var b = getBuildState();
    b.activeSubTab = tabKey;
    saveBuildState(b);
    render();
    if (!options || !options.silent) {
      _callbacks.onSubTabChange(tabKey);
    }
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
    if (global.TWCharRules && typeof global.TWCharRules.canEquipItem === "function") {
      return baseList.filter(function (it) {
        return global.TWCharRules.canEquipItem(it, charName, preset.calcType, { strictStyle: true, targetSlot: slotKey });
      });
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

  function getIncompatibleSlots(preset, targetJob) {
    if (!preset || !preset.slots || !targetJob || targetJob === "미지정") return [];
    var rule = CHAR_EQUIP_RULES[targetJob];
    if (!rule) return [];
    var sourceItems = _items.length > 0
      ? _items
      : ((global.TW_FALLBACK_DATA && Array.isArray(global.TW_FALLBACK_DATA.items)) ? global.TW_FALLBACK_DATA.items : []);
    if (sourceItems.length === 0) return [];
    var itemMap = {};
    for (var i = 0; i < sourceItems.length; i++) {
      var it = sourceItems[i];
      if (it && it.id) itemMap[it.id] = it;
    }
    var checkSlots = ["무기", "손목", "갑옷"];
    var bad = [];
    for (var j = 0; j < checkSlots.length; j++) {
      var sk = checkSlots[j];
      var sl = preset.slots[sk];
      if (!sl || !sl.itemId) continue;
      var item = itemMap[sl.itemId];
      if (!item) continue;
      var ok = (global.TWCharRules && typeof global.TWCharRules.canEquipItem === "function")
        ? global.TWCharRules.canEquipItem(item, targetJob, preset.calcType, { strictStyle: false, targetSlot: sk })
        : (rule[sk] && rule[sk].indexOf(item.subType || "") >= 0);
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
      pushEff("addPct", isDecrease ? -1 : 1, "%");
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
      var mRaw = max[k] !== undefined ? Number(max[k]) : bVal;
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
      var m = max[k] !== undefined ? Math.round(Number(max[k]) || b) : b;
      return Math.max(b, m);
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
    var f = d.formula || { polishBonusFlat: 10, elementBase: 80, elementScale: 0.005, comboBonusPct: 15, maxEnemyStatRedPct: 60, baseSeriesPct: 25 };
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

    var pSlots = p.slots || {};
    SLOTS.forEach(function (sk) {
      var s = pSlots[sk] || {};
      var enabled = s.enabled !== false;
      var pol = s.polished ? polishBonus : 0;
      var bp = Number(s.baseP) || 0;
      var ep = (Number(s.enchP) || 0) + pol;
      var bs = Number(s.baseS) || 0;
      var es = Number(s.enchS) || 0;

      var sAbil = {};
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

    // 7 Character Stats & Buffs
    var baseStats = p.stats || {};
    var sb = p.statBuffs || {};
    var inner = p.inner || {};
    var allStatBonus = optTotals.allStats || 0;
    var relicStat = Number(inner.relicStat) || 0;

    var effStats = {
      STAB: (Number(baseStats.STAB) || 0) + allStatBonus,
      HACK: (Number(baseStats.HACK) || 0) + allStatBonus,
      INT: (Number(baseStats.INT) || 0) + allStatBonus,
      DEF: (Number(baseStats.DEF) || 0) + allStatBonus,
      MR: (Number(baseStats.MR) || 0) + allStatBonus,
      DEX: Math.floor(((Number(baseStats.DEX) || 0) + allStatBonus + relicStat) * (1 + (Number(sb.dexPct) || 0) / 100)) + (Number(sb.dexFlat) || 0),
      AGI: Math.floor(((Number(baseStats.AGI) || 0) + allStatBonus + relicStat + (optTotals.agi || 0)) * (1 + (Number(sb.agiPct) || 0) / 100)) + (Number(sb.agiFlat) || 0)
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
    var excBonus = inner.excavation ? 140 : 0;
    var innerAcc = (Number(inner.relicAcc) || 0) + (Number(inner.relicAbilAcc) || 0) + (Number(titleObj.acc) || 0) + (Number(inner.avatarAcc) || 0) + excBonus + (Number(inner.extraAcc) || 0);
    var innerCrit = (Number(titleObj.crit) || 0) + (Number(inner.avatarCrit) || 0) + (Number(inner.extraCrit) || 0);
    var innerFinalCrit = excBonus;

    var equipTotalAcc = equipAcc + (abilTotals.acc || 0) + (optTotals.acc || 0) + (petTotals.acc || 0);
    var equipTotalCrit = equipCrit + (abilTotals.crit || 0) + (optTotals.crit || 0) + (petTotals.crit || 0);

    var totalAcc = effStats.DEX + equipTotalAcc + innerAcc + (Number(sb.accFlat) || 0);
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
    var pBaseAtk = 0, pSkillAtk = 0, pCrit = 0, pAdd = 0, pFinal = 0;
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
    var addPct = pAdd + (optTotals.addPct || 0) + (Number(ex.add) || 0);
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
        id: b.id, name: b.name, dmgRedPct: Number(b.dmgRedPct) || 0,
        defCoeff: Number(b.defCoeff) || 0, pierceCut: Number(b.pierceCut) || 0,
        effDef: effDef, effCut: effCut, status: status, gap: totalCoeff - effCut
      };
    });

    var activeBossEval = pierceChecks.find(function (b) { return b.id === activeBoss.id; }) || pierceChecks[0];
    var netCoeff = Math.max(1, totalCoeff - activeBossEval.effDef);

    var elementMult = Math.max(1, 1 + (totalElement - (Number(f.elementBase) || 80)) * (Number(f.elementScale) || 0.005));
    var comboMult = p.combo ? (1 + (Number(f.comboBonusPct) || 15) / 100) : 1;
    var skillPct = Math.max(0, Number(p.skillPct) || 0);
    var critPct = Math.max(0, Number(p.critPct) || 0);
    var totalCritPct = critPct + critBonusPct;
    var hits = Math.max(1, Math.round(Number(p.hits) || 1));
    var etaLevel = Math.min(100, Math.max(1, Math.round(Number(p.etaLevel) || 1)));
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
    var addDmgPart = Math.floor(baseSkillTotal * (addPct / 100));
    var weaponPart = weaponAdd;
    var totalSkillDmg = baseSkillTotal + addDmgPart;
    var rawTotalSkillDmg = rawBaseSkillTotal + Math.floor(rawBaseSkillTotal * (addPct / 100));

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

    return {
      typeCfg: typeCfg,
      charCfg: charCfg,
      keyMap: keyMap,
      activeBoss: activeBossEval,
      effStats: effStats,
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
        flatDmgPerHit: flatDmgPerHit,
        equipTotalAcc: equipTotalAcc,
        equipTotalCrit: equipTotalCrit,
        equipOnlyMr: equipMr + (abilTotals.mr || 0) + (optTotals.mr || 0),
        equipOnlyDef: equipDef + (abilTotals.def || 0) + (optTotals.def || 0),
        equipOnlyAcc: equipTotalAcc + innerAcc + (Number(sb.accFlat) || 0),
        equipOnlyEva: equipEva + (abilTotals.eva || 0) + (optTotals.eva || 0) + (petTotals.eva || 0),
        innerAcc: innerAcc,
        innerCrit: innerCrit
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

  function pushToHitCalc() {
    var b = getBuildState();
    var p = b.presets[String(b.activePreset)];
    var ev = evaluateBuild(p);
    var calc = global.TWState.getCalcState();

    calc.calcType = CALC_TYPE_LABEL_BY_ID[p.calcType] || "찌르기";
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
    calc.overrides = overrides;

    global.TWState.saveCalcState(calc);
    _callbacks.onToast("내 스펙을 #1 명중·크리티컬 계산기에 반영했습니다.", "success");
    _callbacks.onOpenCalcTab("hit");
    return calc;
  }

  function pushToDamageCalc() {
    var b = getBuildState();
    var p = b.presets[String(b.activePreset)];
    var ev = evaluateBuild(p);
    var calc = global.TWState.getCalcState();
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
    dp.combo = Boolean(p.combo);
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
    }

    calc.damage.presets[key] = dp;
    global.TWState.saveCalcState(calc);
    _callbacks.onToast("내 스펙을 #10 계수·대미지 계산기에 반영했습니다.", "success");
    _callbacks.onOpenCalcTab("damage");
    return calc;
  }

  /* ==========================================================================
   * Rendering Helpers
   * ========================================================================== */

  function renderSubTabs() {
    var host = $("buildSubTabs");
    if (!host) return;
    var active = getActiveSubTab();
    host.innerHTML = SUB_TABS.map(function (t) {
      return (
        '<button type="button" class="calc-subtab' + (t.key === active ? " active" : "") + '" data-build-subtab="' + esc(t.key) + '">' +
          esc(t.label) +
        "</button>"
      );
    }).join("");
  }

  function renderPresetBar(b, p) {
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
        '<div class="mb-preset-group">' +
          presetBtns +
          '<input type="text" class="text-input mb-preset-name" data-mb-field="name" value="' + esc(p.name) + '" maxlength="24" aria-label="현재 프리셋 이름" placeholder="프리셋 이름" />' +
        "</div>" +
        '<div class="mb-top-actions">' +
          '<button type="button" class="btn btn-sm" data-mb-action="clone-to-p3" title="비교를 위해 현재 세팅을 P3에 복제">P3로 복제</button>' +
          '<button type="button" class="btn btn-sm btn-soft" data-mb-action="push-hit">#1 명중 보내기</button>' +
          '<button type="button" class="btn btn-sm btn-primary" data-mb-action="push-damage">#10 대미지 보내기</button>' +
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
          '<div class="mb-kpi-sub">물방 ' + fmtNum(ev.totals.def) + " · 마방 " + fmtNum(ev.totals.mr) + " · 회피 " + fmtNum(ev.totals.eva) + " · 속성 " + fmtNum(ev.totals.element) + (ev.totals.defIgnPct > 0 ? (" · 방무 " + ev.totals.defIgnPct + "%") : "") + "</div>" +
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

  function renderLoadoutView(b, p, ev) {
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
    var bossOpts = bosses.map(function (bs) {
      return '<option value="' + esc(bs.id) + '"' + (bs.id === p.bossId ? " selected" : "") + ">" + esc(bs.name) + "</option>";
    }).join("");
    var titleOpts = titles.map(function (t) {
      return '<option value="' + esc(t.id) + '"' + (t.id === p.inner.titleId ? " selected" : "") + ">" + esc(t.name) + " (명중+" + (t.acc || 0) + "/크리+" + (t.crit || 0) + ")</option>";
    }).join("");

    // Job filter summary text
    var weaponHint = (global.TWCharRules && typeof global.TWCharRules.getWeaponsForStyle === "function")
      ? (global.TWCharRules.getWeaponsForStyle(p.character, p.calcType).join(" · ") || "전체")
      : (CHAR_EQUIP_RULES[p.character] ? CHAR_EQUIP_RULES[p.character]["무기"].filter(function (w) { return w !== "대검/스태프 계열"; }).join(" · ") : "전체");

    // 7 Stats Grid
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
          '<div class="mb-stat-foot"><span>' + sm.desc + '</span><em>실효 ' + fmtNum(effV) + "</em></div>" +
        "</div>"
      );
    }).join("");

    // 10 Slots Table with Job Filter & Enchant Mode
    var groups = getAbilityGroups();
    var slotRowsHtml = SLOTS.map(function (sk) {
      var s = p.slots[sk] || {};
      var sb = ev.slotBreakdown[sk] || {};
      var slotItems = getItemsForSlot(sk, p, b.filterByJob);
      var selItem = getItemById(s.itemId);
      var extraKeep = "";
      if (selItem && !slotItems.some(function (it) { return it.id === selItem.id; })) {
        extraKeep = '<option value="' + esc(selItem.id) + '" selected>' + esc(selItem.name) + " (다른 직업 장비)</option>";
      }
      var emptyOptLabel = sk === "효과" && slotItems.length === 0
        ? "— 직접 입력 전용 (커프 · 이펙트) —"
        : ("— 장비 선택 / 직접 입력 (" + slotItems.length + "종) —");
      var itemOpts = '<option value="">' + emptyOptLabel + "</option>" + extraKeep + slotItems.map(function (it) {
        var subLabel = it.subType ? " · " + it.subType : "";
        return '<option value="' + esc(it.id) + '"' + (it.id === s.itemId ? " selected" : "") + ">" + esc(it.name) + (it.tier ? " [" + esc(it.tier) + "]" : "") + esc(subLabel) + "</option>";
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

      return (
        '<div class="mb-slot-card' + (s.enabled === false ? " is-disabled" : "") + '">' +
          '<div class="mb-slot-head">' +
            '<label class="mb-slot-check">' +
              '<input type="checkbox" data-mb-slot="' + esc(sk) + '" data-mb-slot-field="enabled"' + (s.enabled !== false ? " checked" : "") + " />" +
              "<strong>" + esc(sk) + "</strong>" +
            "</label>" +
            renderThumb(selItem && selItem.icon, sk.slice(0, 1)) +
            '<select class="mb-select mb-item-select" data-mb-slot="' + esc(sk) + '" data-mb-slot-field="itemId">' + itemOpts + "</select>" +
            (showEnhSel ? ('<select class="mb-select is-sm mb-enh-lv-select" title="장비 강화 단계 (+0~+15)" data-mb-slot="' + esc(sk) + '" data-mb-slot-field="enhanceLevel">' + enhLvOpts + "</select>") : "") +
            '<select class="mb-select is-sm mb-ench-select" title="작 단계 선택" data-mb-slot="' + esc(sk) + '" data-mb-slot-field="enchantMode">' + enchOpts + "</select>" +
            (selItem && selItem.specialEffect ? ('<span class="mb-pill is-ok">' + esc(selItem.specialEffect) + "</span>") : "") +
            '<label class="mb-polish-toggle"><input type="checkbox" data-mb-slot="' + esc(sk) + '" data-mb-slot-field="polished"' + (s.polished ? " checked" : "") + " />연마/광택(+10)</label>" +
            (limitHint ? '<span class="mb-limit-hint">' + esc(limitHint) + "</span>" : "") +
            '<span class="mb-slot-sum">계수 ' + fmtNum(sb.coeff) + " · 명중 " + fmtNum(sb.acc) + " · 크리 " + fmtNum(sb.crit) + "</span>" +
          "</div>" +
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
            '<div class="mb-abil-col">' + abilSelectHtml + "</div>" +
            '<div class="mb-opt-col">' + optRowsHtml + "</div>" +
          "</div>" +
        "</div>"
      );
    }).join("");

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

    return (
      renderPresetBar(b, p) +
      renderKpiCards(ev) +
      renderLimitBanner(ev) +
      '<div class="mb-section-card">' +
        '<div class="mb-section-head"><h3>1. 캐릭터 · 7대 스탯 · 도핑 보정</h3><span class="meta-hint">캐릭터 변경 시 장착 가능 장비와 기본 공격 타입이 자동으로 맞춰집니다.</span></div>' +
        '<div class="mb-form-grid">' +
          '<label><span>캐릭터</span><select class="mb-select" data-mb-field="character">' + charOpts + "</select></label>" +
          '<label><span>주력 스킬</span><select class="mb-select" data-mb-field="skillIdx">' + skillOpts + "</select></label>" +
          '<label><span>공격 타입</span><select class="mb-select" data-mb-field="calcType">' + typeOpts + "</select></label>" +
          '<label><span>타겟 보스</span><select class="mb-select" data-mb-field="bossId">' + bossOpts + "</select></label>" +
          '<label><span>에타 Lv</span><input type="number" min="1" max="100" data-mb-field="etaLevel" value="' + esc(p.etaLevel) + '" /></label>' +
          '<label><span>룬 Lv</span><input type="number" min="1" max="100" data-mb-field="runeLevel" value="' + esc(p.runeLevel) + '" /></label>' +
          '<label><span>속성 수치</span><input type="number" min="0" max="999" data-mb-field="element" value="' + esc(p.element) + '" /></label>' +
          '<label><span>스킬 계수%</span><input type="number" min="1" data-mb-field="skillPct" value="' + esc(p.skillPct) + '" /></label>' +
          '<label><span>크리 배율%</span><input type="number" min="1" data-mb-field="critPct" value="' + esc(p.critPct) + '" /></label>' +
          '<label><span>타수</span><input type="number" min="1" max="50" data-mb-field="hits" value="' + esc(p.hits) + '" /></label>' +
          '<label><span>무기 추뎀</span><input type="number" min="0" data-mb-field="weaponAdd" value="' + esc(p.weaponAdd) + '" /></label>' +
          '<label class="mb-chip-toggle' + (p.combo ? " active" : "") + '"><input type="checkbox" data-mb-field="combo"' + (p.combo ? " checked" : "") + " /><strong>콤보(+15%)</strong></label>" +
        "</div>" +
        '<div class="mb-stat-grid">' + statGridHtml + "</div>" +
        '<div class="mb-buff-row">' +
          '<label><span>DEX 버프%</span><input type="number" step="0.5" data-mb-sb="dexPct" value="' + esc(p.statBuffs.dexPct) + '" /></label>' +
          '<label><span>DEX 고정</span><input type="number" data-mb-sb="dexFlat" value="' + esc(p.statBuffs.dexFlat) + '" /></label>' +
          '<label><span>AGI 버프%</span><input type="number" step="0.5" data-mb-sb="agiPct" value="' + esc(p.statBuffs.agiPct) + '" /></label>' +
          '<label><span>AGI 고정</span><input type="number" data-mb-sb="agiFlat" value="' + esc(p.statBuffs.agiFlat) + '" /></label>' +
          '<label><span>주스탯 도핑</span><input type="number" data-mb-sb="primaryFlat" value="' + esc(p.statBuffs.primaryFlat) + '" /></label>' +
          '<label><span>부스탯 도핑</span><input type="number" data-mb-sb="secondaryFlat" value="' + esc(p.statBuffs.secondaryFlat) + '" /></label>' +
          '<label><span>추가 명중</span><input type="number" data-mb-sb="accFlat" value="' + esc(p.statBuffs.accFlat) + '" /></label>' +
          '<label><span>추가 크리</span><input type="number" data-mb-sb="critFlat" value="' + esc(p.statBuffs.critFlat) + '" /></label>' +
        "</div>" +
      "</div>" +
      '<div class="mb-section-card">' +
        '<div class="mb-section-head">' +
          '<h3>2. 10부위 장비 · 한계작 · 어빌리티(' + _abilities.length + '종) · 부가옵션(' + _options.length + '종)</h3>' +
          '<div class="mb-job-filter-bar">' +
            '<label class="mb-chip-toggle' + (b.filterByJob ? " active" : "") + '"><input type="checkbox" data-mb-rank-bool="filterByJob"' + (b.filterByJob ? " checked" : "") + " /><strong>직업·계열 맞춤 필터</strong></label>" +
            '<span class="mb-pill is-cur">' + esc(p.character) + " · " + esc(weaponHint) + "</span>" +
          "</div>" +
        "</div>" +
        '<div class="mb-ench-batch-bar">' +
          '<span class="mb-ench-batch-label">전체 한계작 일괄 적용</span>' +
          ENCHANT_PRESET_KEYS.map(function (mk) {
            var em = ENCHANT_MODES.find(function (x) { return x.key === mk; });
            return '<button type="button" class="btn btn-sm" data-mb-action="apply-all-enchant" data-ench-mode="' + esc(mk) + '">전체 ' + esc(em.shortLabel) + "</button>";
          }).join("") +
        "</div>" +
        diagPanelHtml +
        '<div class="mb-slot-list">' + slotRowsHtml + "</div>" +
      "</div>" +
      '<div class="mb-section-card">' +
        '<div class="mb-section-head"><h3>3. 전투 버프 한도 모니터 · 펫 · 내실 · 패시브</h3><span class="meta-hint">실효 배율: 공격피해 +' + ev.mults.atkPct.toFixed(1) + "% · 계열 +" + ev.mults.seriesPct.toFixed(1) + "% · 최종뎀 +" + ev.mults.finalPct.toFixed(1) + "% · 시에나 +" + ev.mults.sienaPct.toFixed(1) + "%</span></div>" +
        '<div class="mb-sub-block"><h4>전투 버프 도핑 체크 (한도 초과 자동 감지)</h4>' +
          '<div class="meta-hint">이자벨 계열 (상한 50%)</div><div class="mb-chip-wrap">' + isabelBuffHtml + "</div>" +
          '<div class="meta-hint" style="margin-top:6px;">일반 도핑 계열 (상한 30%)</div><div class="mb-chip-wrap">' + normalBuffHtml + "</div>" +
          '<div class="meta-hint" style="margin-top:6px;">기본발동(80%) · 특수(65%) 대표 항목</div><div class="mb-chip-wrap">' + extraBuffHtml + "</div>" +
          renderLimitMonitor(ev) +
        "</div>" +
        '<div class="mb-sub-block">' +
          '<div class="mb-section-head"><h4>펫 프리셋 · 스킬 (8종) · 커스텀 스탯</h4><div class="mb-pet-presets">' + petPresetBtns + "</div></div>" +
          '<div class="mb-chip-wrap">' + petSkillsHtml + '</div><div class="mb-buff-row">' +
          '<label><span>펫 주스탯</span><input type="number" data-mb-pet="primaryStat" value="' + esc(p.pet.primaryStat) + '" /></label>' +
          '<label><span>펫 명중</span><input type="number" data-mb-pet="acc" value="' + esc(p.pet.acc) + '" /></label>' +
          '<label><span>펫 크리</span><input type="number" data-mb-pet="crit" value="' + esc(p.pet.crit) + '" /></label>' +
          '<label><span>펫 피해량%</span><input type="number" step="0.5" data-mb-pet="dmgPct" value="' + esc(p.pet.dmgPct) + '" /></label>' +
          '<label><span>펫 HP</span><input type="number" data-mb-pet="hp" value="' + esc(p.pet.hp) + '" /></label>' +
        "</div></div>" +
        '<div class="mb-sub-block"><h4>내실 (렐릭 · 칭호 · 아바타 · 발굴지 · 코어)</h4><div class="mb-buff-row">' +
          '<label><span>렐릭 명중</span><input type="number" data-mb-inner="relicAcc" value="' + esc(p.inner.relicAcc) + '" /></label>' +
          '<label><span>렐릭 어빌 명중</span><input type="number" data-mb-inner="relicAbilAcc" value="' + esc(p.inner.relicAbilAcc) + '" /></label>' +
          '<label><span>렐릭 DEX/AGI</span><input type="number" data-mb-inner="relicStat" value="' + esc(p.inner.relicStat) + '" /></label>' +
          '<label><span>칭호</span><select class="mb-select" data-mb-inner="titleId">' + titleOpts + "</select></label>" +
          '<label><span>아바타 명중</span><input type="number" data-mb-inner="avatarAcc" value="' + esc(p.inner.avatarAcc) + '" /></label>' +
          '<label><span>아바타 크리</span><input type="number" data-mb-inner="avatarCrit" value="' + esc(p.inner.avatarCrit) + '" /></label>' +
          '<label><span>코어 최종뎀%</span><input type="number" step="0.5" data-mb-inner="coreFinalPct" value="' + esc(p.inner.coreFinalPct) + '" /></label>' +
          '<label><span>기타 명중</span><input type="number" data-mb-inner="extraAcc" value="' + esc(p.inner.extraAcc) + '" /></label>' +
          '<label><span>기타 크리</span><input type="number" data-mb-inner="extraCrit" value="' + esc(p.inner.extraCrit) + '" /></label>' +
          '<label class="mb-chip-toggle' + (p.inner.excavation ? " active" : "") + '"><input type="checkbox" data-mb-inner-bool="excavation"' + (p.inner.excavation ? " checked" : "") + " /><strong>발굴지 비석(+140)</strong></label>" +
        "</div></div>" +
        '<div class="mb-sub-block"><h4>패시브 &amp; 파티 시너지 &amp; 추가 배율%</h4><div class="mb-chip-wrap">' + passivesHtml + '</div><div class="mb-chip-wrap" style="margin-top:8px;">' + partyHtml + '</div><div class="mb-buff-row" style="margin-top:8px;">' +
          '<label><span>추가 공격피해%</span><input type="number" step="0.5" data-mb-extra="atk" value="' + esc(p.extra.atk) + '" /></label>' +
          '<label><span>추가 계열%</span><input type="number" step="0.5" data-mb-extra="series" value="' + esc(p.extra.series) + '" /></label>' +
          '<label><span>추가 추가뎀%</span><input type="number" step="0.5" data-mb-extra="add" value="' + esc(p.extra.add) + '" /></label>' +
          '<label><span>추가 시에나%</span><input type="number" step="0.5" data-mb-extra="siena" value="' + esc(p.extra.siena) + '" /></label>' +
          '<label><span>추가 크리티컬%</span><input type="number" step="0.5" data-mb-extra="crit" value="' + esc(p.extra.crit) + '" /></label>' +
          '<label><span>추가 최종뎀%</span><input type="number" step="0.5" data-mb-extra="final" value="' + esc(p.extra.final) + '" /></label>' +
          '<label><span>추가 받피증%</span><input type="number" step="0.5" data-mb-extra="taken" value="' + esc(p.extra.taken) + '" /></label>' +
          '<label><span>추가 능감%(≤60)</span><input type="number" step="0.5" data-mb-extra="statRed" value="' + esc(p.extra.statRed) + '" /></label>' +
        "</div></div>" +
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
      renderPresetBar(b, p) +
      renderKpiCards(ev) +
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

  function render() {
    renderSubTabs();
    var host = $("buildWorkspace");
    if (!host) return;
    var b = getBuildState();
    var p = b.presets[String(b.activePreset)];
    var ev = evaluateBuild(p);
    host.innerHTML = b.activeSubTab === "compare"
      ? renderCompareView(b, p, ev)
      : renderLoadoutView(b, p, ev);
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

    $("buildWorkspace").addEventListener("error", function (e) {
      if (e.target && e.target.tagName === "IMG" && e.target.parentElement) {
        e.target.parentElement.classList.add("is-fb");
      }
    }, true);

    $("buildWorkspace").addEventListener("click", function (e) {
      var btn = e.target.closest("[data-mb-action]");
      if (!btn) return;
      var action = btn.dataset.mbAction;
      var b = getBuildState();
      var pKey = String(b.activePreset);
      var p = b.presets[pKey];
      var d = getDmgData();
      var types = Array.isArray(d.calcTypes) ? d.calcTypes : [];
      var typeCfg = types.find(function (t) { return t.id === p.calcType; }) || types[0];

      if (action === "select-preset") {
        b.activePreset = Number(btn.dataset.preset) || 1;
        saveBuildState(b);
        render();
      } else if (action === "set-compare-mode") {
        b.compareMode = btn.dataset.mode || "ability";
        saveBuildState(b);
        render();
      } else if (action === "clone-to-p3") {
        var copy = clone(p);
        copy.name = (p.name || "세팅") + " (비교)";
        b.presets["3"] = copy;
        b.compareA = b.activePreset;
        b.compareB = 3;
        saveBuildState(b);
        render();
        _callbacks.onToast("현재 세팅을 P3(비교용)로 복제했습니다.", "success");
      } else if (action === "push-hit") {
        pushToHitCalc();
      } else if (action === "push-damage") {
        pushToDamageCalc();
      } else if (action === "reset-preset") {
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
      } else if (action === "apply-all-enchant") {
        var batchMode = btn.dataset.enchMode;
        if (ENCHANT_PRESET_KEYS.indexOf(batchMode) < 0) return;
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
        saveBuildState(b);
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
      var b = getBuildState();
      var p = b.presets[String(b.activePreset)];
      var d = getDmgData();
      var types = Array.isArray(d.calcTypes) ? d.calcTypes : [];
      var typeCfg = types.find(function (t) { return t.id === p.calcType; }) || types[0];
      var changed = false;

      if (el.dataset.mbRankBool) {
        b[el.dataset.mbRankBool] = Boolean(el.checked);
        changed = true;
      } else if (el.dataset.mbRank) {
        var rk = el.dataset.mbRank;
        if (rk === "rankSlotIdx" || rk === "rankOptIdx" || rk === "compareA" || rk === "compareB") b[rk] = Number(el.value);
        else b[rk] = el.value;
        changed = true;
      } else if (el.dataset.mbBb) {
        if (el.checked) p.battleBuffs[el.dataset.mbBb] = true;
        else delete p.battleBuffs[el.dataset.mbBb];
        changed = true;
      } else if (el.dataset.mbField) {
        var fk = el.dataset.mbField;
        if (fk === "combo") p.combo = Boolean(el.checked);
        else if (fk === "character") {
          p.character = el.value;
          var ch = (d.characters || []).find(function (c) { return c.name === el.value; });
          if (ch) {
            if (Array.isArray(ch.skills) && ch.skills[0]) {
              p.skillIdx = 0;
              p.skillPct = Number(ch.skills[0].skillPct) || p.skillPct;
              p.critPct = Number(ch.skills[0].critPct) || p.critPct;
              p.hits = Number(ch.skills[0].hits) || p.hits;
            }
            var nextDefStyle = (global.TWCharRules && global.TWCharRules.getDefaultStyle)
              ? global.TWCharRules.getDefaultStyle(el.value)
              : ch.defaultType;
            if (nextDefStyle && nextDefStyle !== p.calcType) {
              p.calcType = nextDefStyle;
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
          if (global.TWState && global.TWState.getActiveProfile) {
            var actP1 = global.TWState.getActiveProfile();
            if (actP1) actP1.calcType = p.calcType;
          }
        } else if (fk === "skillIdx") {
          var sIdxNew = Math.max(0, Number(el.value) || 0);
          p.skillIdx = sIdxNew;
          var chSk = (d.characters || []).find(function (c) { return c.name === p.character; });
          if (chSk && Array.isArray(chSk.skills) && chSk.skills[sIdxNew]) {
            p.skillPct = Number(chSk.skills[sIdxNew].skillPct) || p.skillPct;
            p.critPct = Number(chSk.skills[sIdxNew].critPct) || p.critPct;
            p.hits = Number(chSk.skills[sIdxNew].hits) || p.hits;
          }
        } else if (fk === "calcType") {
          p.calcType = el.value;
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
            if (actP2) actP2.calcType = p.calcType;
          }
        } else if (fk === "name" || fk === "bossId") {
          p[fk] = el.value;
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
        var sOptSlot = p.slots[osk];
        var arr3 = getSlotOptions(sOptSlot);
        if (ofield === "id") {
          var chosenOp = getOptionById(el.value);
          arr3[oIdx2] = { id: el.value, val: chosenOp ? parseOptionMeta(chosenOp).max : 0 };
        } else if (ofield === "val") {
          arr3[oIdx2].val = Math.max(0, Number(el.value) || 0);
        }
        sOptSlot.optionId = arr3[0].id;
        sOptSlot.optionVal = arr3[0].val;
        changed = true;
      } else if (el.dataset.mbExtra) {
        p.extra[el.dataset.mbExtra] = Number(el.value) || 0;
        changed = true;
      } else if (el.dataset.mbSlot && el.dataset.mbAbilField) {
        var ask = el.dataset.mbSlot;
        var aIdx = Number(el.dataset.mbAbilIdx) === 1 ? 1 : 0;
        var af = el.dataset.mbAbilField;
        if (!Array.isArray(p.slots[ask].abilities)) p.slots[ask].abilities = [{ id: "", addIdx: -1, addVal: 0 }, { id: "", addIdx: -1, addVal: 0 }];
        var targetAb = p.slots[ask].abilities[aIdx];
        var otherAb = p.slots[ask].abilities[aIdx === 0 ? 1 : 0];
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
        changed = true;
      } else if (el.dataset.mbSlot && el.dataset.mbSlotField) {
        var sk2 = el.dataset.mbSlot;
        var sf = el.dataset.mbSlotField;
        var sObj = p.slots[sk2];
        if (sf === "enabled" || sf === "polished") {
          sObj[sf] = Boolean(el.checked);
        } else if (sf === "itemId") {
          var item = getItemById(el.value);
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
        changed = true;
      }

      if (changed) {
        saveBuildState(b);
        render();
      }
    });
  }

  function init(cfg) {
    var c = cfg || {};
    _items = Array.isArray(c.items) ? c.items : [];
    _abilities = Array.isArray(c.abilities) ? c.abilities : [];
    _options = Array.isArray(c.options) ? c.options : [];
    if (c.damageData) _dmgData = c.damageData;
    if (c.hitData) _hitData = c.hitData;
    if (typeof c.onSubTabChange === "function") _callbacks.onSubTabChange = c.onSubTabChange;
    if (typeof c.onOpenCalcTab === "function") _callbacks.onOpenCalcTab = c.onOpenCalcTab;
    if (typeof c.onToast === "function") _callbacks.onToast = c.onToast;
    bindEvents();
    render();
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
    isAbilityAllowedForSlot: isAbilityAllowedForSlot,
    parseOptionMeta: parseOptionMeta
  };
})(window);
