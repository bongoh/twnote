/* TalesWeaver DB - Phase 3 Calculator Hub (10 Tabs) & #1 Accuracy/Critical Calculator
 * Build-free plain global script (window.TWCalc) compatible with file:// and static hosting.
 * Formulas & patch-edit locations are documented in /CALC_FORMULAS.md and /data/calc-hit.json.
 */
(function (global) {
  "use strict";

  var TRUST_POTION_RANGE = { min: 6, max: 34, placeholder: "6~34" };
  var EXTRA_HIT_BUFFS = [
    { id: "twAuraMult", name: "테일즈위버의 기운 (×1.1)", kind: "mult", mult: 1.1, iconKey: "buff.twSpirit", note: "DEX/AGI ×1.1 후 소수점 절삭" },
    { id: "abilityMult", name: "능력강화 (×1.2)", kind: "mult", mult: 1.2, iconKey: "buff.runeDex", note: "DEX/AGI ×1.2 후 소수점 절삭" },
    { id: "agility", name: "민첩의 비약 (대)", kind: "agiFlat", value: 100, group: "insight", iconKey: "buff.insight", note: "AGI +100 (통찰/민첩 비약 택1)" },
    { id: "agilityXL", name: "민첩의 비약 (특대)", kind: "agiFlat", value: 200, group: "insight", iconKey: "buff.insightXL", note: "AGI +200 (통찰/민첩 비약 택1)" },
    { id: "isabelStatSpecial", name: "이자벨의 특선 묘약 · 고정 능력치", kind: "allStatFlat", value: 100, group: "", iconKey: "buffs.이자벨의_묘약_경험", note: "올스탯 +100 (비법과 중복 가능)" },
    { id: "isabelCrit", name: "이자벨의 비법 · 크리티컬", kind: "critFlat", value: 30, group: "isabelCrit", iconKey: "buff.isabelHit", note: "크리티컬 +30 (특선 묘약과 택1)" },
    { id: "isabelCritSpecial", name: "이자벨의 특선 묘약 · 크리티컬", kind: "critFlat", value: 50, group: "isabelCrit", iconKey: "buff.isabelHitSpecial", note: "크리티컬 +50 (일반 비법과 택1)" }
  ];
  var SLOTS = ["무기", "갑옷", "손목", "투구", "머리", "몸", "손", "다리", "효과", "아티팩트"];
  var SET_SLOTS = ["투구", "머리", "몸", "손", "다리"];

  var SUB_TABS = [
    {
      key: "hit",
      label: "명중 · 크리티컬",
      ready: true,
      desc: "10부위 장비 + 렐릭·칭호·아바타 + DEX 버프 계산 + 사냥터 35종 명중 & 보스 크리 컷라인"
    },
    {
      key: "inherit",
      label: "상속서",
      ready: true,
      desc: "추출할 장비 인챈트(스탯1·2, 인크 횟수)와 상속 대상 등급(일반/어비스/이클립스)으로 필요 주문서 수와 70% 상속치를 계산합니다."
    },
    {
      key: "eta",
      label: "에타",
      ready: true,
      desc: "현재 → 목표 에타 레벨(1~100)과 획득처 토글을 기반으로 예상 소요일, 구간 비중, 누적 재료를 계산합니다."
    },
    {
      key: "exp",
      label: "경험치 버프",
      ready: true,
      desc: "사냥터 기본 경험치와 곱연산·합연산 버프 체크리스트(상호배타 자동 교체)로 최종 경험치 배율을 산출합니다."
    },
    {
      key: "rare",
      label: "레어 버프",
      ready: true,
      desc: "해피아워와 각종 레어 획득 확률 버프를 조합해 전체 배율과 단계별 계산 과정을 표시합니다."
    },
    {
      key: "weapon",
      label: "무기 강화 대미지",
      ready: true,
      desc: "6개 무기 계열과 강화 단계(+0~+15), 무기 스탯으로 +12~+15 5등급(최하~최상) 추가 대미지 구간을 계산합니다."
    },
    {
      key: "onekill",
      label: "사냥터 1킬",
      ready: true,
      desc: "시오칸하임 대장간, 골고다·공허 등 사냥터 HP 대비 1타 대미지·타수·추가 대미지를 합산해 n킬 여부를 판정합니다."
    },
    {
      key: "equipment",
      label: "장비 재료",
      ready: true,
      desc: "부위와 시작 → 목표 티어(아카드~이클립스)를 선택하고 재료 단가를 입력해 총 제작 비용과 비중 바를 계산합니다."
    },
    {
      key: "encrypt",
      label: "인크립트 최적화",
      ready: true,
      desc: "현재/한계 인챈트, 비아누/에타 인크립트 비용, 주문서 시세를 바탕으로 기대비용 최소 조합(DP)을 탐색합니다."
    },
    {
      key: "damage",
      label: "계수 · 대미지",
      ready: true,
      desc: "캐릭터 계수, 연마/광택, 어빌리티, 시에나, 패시브·파티 시너지를 통합해 보스 방어 관통 컷과 예상 대미지를 산출합니다."
    },
    {
      key: "inner",
      label: "내실",
      ready: true,
      desc: "코어·렐릭·소울 링크(10종)·에타·발굴지 비석·시에나 증폭·주간 숙제의 업그레이드 수량·재료·예상 비용을 한 번에 계산합니다."
    },
    {
      key: "farming",
      label: "파밍 · ELSO · 주화단",
      ready: true,
      desc: "어밴던 로드 마정석 시드 변환, 에타별 ELSO 주간 한계량·방구차 도핑, 주화단(에타 41+) 상자깡 기대 수익을 계산합니다."
    }
  ];

  var PRESETS = [
    {
      key: "aquilus",
      label: "아퀼 5셋",
      fullLabel: "아퀼 풀셋",
      tierClass: "aquilus",
      fiveSet: {
        "투구": "aquilus_helm",
        "머리": "aquilus_head",
        "몸": "aquilus_wing",
        "손": "aquilus_hand",
        "다리": "aquilus_leg"
      },
      extra: {
        "무기": "aquilus_weapon",
        "갑옷": "aquilus_armor",
        "손목": "aquilus_wrist",
        "아티팩트": "ext_item_311"
      }
    },
    {
      key: "abyss",
      label: "어비스 5셋",
      fullLabel: "어비스 풀셋",
      tierClass: "abyss",
      fiveSet: {
        "투구": "abyss_helm",
        "머리": "abyss_head",
        "몸": "abyss_wing",
        "손": "abyss_hand",
        "다리": "abyss_leg"
      },
      extra: {
        "무기": "abyss_weapon",
        "갑옷": "abyss_armor",
        "손목": "abyss_wrist",
        "아티팩트": "akrad_artifact"
      }
    },
    {
      key: "eclipse",
      label: "이클 5셋",
      fullLabel: "이클 풀셋",
      tierClass: "eclipse",
      fiveSet: {
        "투구": "eclipse_helm",
        "머리": "eclipse_head",
        "몸": "eclipse_wing",
        "손": "eclipse_hand",
        "다리": "eclipse_leg"
      },
      extra: {
        "무기": "eclipse_weapon",
        "갑옷": "eclipse_armor",
        "손목": "eclipse_wrist",
        "아티팩트": "akrad_artifact"
      }
    },
    {
      key: "secris",
      label: "세크리드 5셋",
      fullLabel: "세크리드 풀셋",
      tierClass: "secris",
      fiveSet: {
        "투구": "secris_helm",
        "머리": "secris_head",
        "몸": "secris_wing",
        "손": "secris_hand",
        "다리": "secris_leg"
      },
      extra: {
        "무기": "secris_weapon",
        "갑옷": "secris_armor",
        "손목": "secris_wrist",
        "아티팩트": "akrad_artifact"
      }
    }
  ];

  var BONUS_PRESETS = [
    { key: "excavation", label: "발굴지 비석", acc: 140, crit: 140, critScale: "final", iconKey: "buff.excavation", fallbackBadge: "비", desc: "중앙 비석 명중 +140 · 최종 크리 고정 +140 (×1)" },
    { key: "avatarTitle", label: "아바타 · 칭호 · 룬", acc: 60, crit: 60, critScale: "stat", iconKey: "quick.avatarTitle", fallbackBadge: "칭", desc: "외형·칭호·룬 명중 +60 · 크리 스탯 +60 (×3)" },
    { key: "optionBuff", label: "부가옵션 · 어빌", acc: 35, crit: 35, critScale: "stat", iconKey: "quick.optionBuff", fallbackBadge: "옵", desc: "부가옵션·어빌 명중 +35 · 크리 스탯 +35 (×3)" }
  ];

  var STAT_MODES = [
    { key: "base", label: "기본 최대", desc: "모든 부위 기본 최대치(노작)" },
    { key: "practical", label: "실전 한계작", desc: "5셋·손목(비서브검)·아티 한계작 / 무기·갑옷 명중·크리 노작" },
    { key: "max", label: "이론 상한", desc: "전 부위 전 스탯 maxStats 이론 상한" }
  ];

  var DEFAULT_BOSS_CUTLINES = [
    {
      id: "eclipse_6",
      name: "이클립스 6보스",
      acc: 1650,
      crit: 3150,
      questId: "eclipse_boss",
      sub: "체력 60만+ · 장비 주스탯 1500~1700+",
      tone: "peach"
    },
    {
      id: "apeteria_normal",
      name: "아페테리아 (일반)",
      acc: 2150,
      crit: 4000,
      questId: "apeteria_normal",
      sub: "에타 Lv.5+ · 방어구 연마 5 / 체력 연마 10",
      tone: "sky"
    },
    {
      id: "apeteria_hard",
      name: "토벌전 · 아페테리아 (어려움)",
      acc: 2450,
      crit: 4300,
      questId: "apeteria_hard",
      sub: "최상위 보스 풀도핑 컷라인",
      tone: "lavender"
    }
  ];

  var DEFAULT_HIT_DATA = {
    version: "2026.12",
    calcTypes: ["찌르기", "베기", "물리 복합", "마법 베기", "마법 공격", "마법 방어"],
    relicDefaults: { name: "신조의 렐릭", baseAcc: 17, abilityLabel: "불사의 적중검" },
    avatarDefaults: { baseAcc: 15, baseCrit: 0 },
    titles: [{ id: "none", name: "없음", acc: 0, crit: 0 }],
    dexBuffs: [],
    huntingGrounds: [],
    bossCutlines: DEFAULT_BOSS_CUTLINES
  };

  var _items = [];
  var _hitData = DEFAULT_HIT_DATA;
  var _callbacks = {
    onJumpToQuest: function () {},
    onJumpToItemsSlot: function () {},
    onOpenItemModal: function () {},
    onEquipChange: function () {},
    onSubTabChange: function () {},
    onOpenBuild: function () {},
    onToast: function () {}
  };
  var _bound = false;
  var _tabsBound = false;
  var _filterByJob = true;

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

  function fmtNum(n) {
    return Number(n || 0).toLocaleString("ko-KR");
  }

  function fmtSigned(n) {
    var v = Number(n || 0);
    return (v >= 0 ? "+" : "") + v.toLocaleString("ko-KR");
  }

  function encodeRelPath(rel) {
    return rel.split("/").map(encodeURIComponent).join("/");
  }

  function safeCalcIconSrc(iconKey) {
    if (!iconKey || !global.TW_CALC_ICONS || typeof global.TW_CALC_ICONS !== "object") return "";
    var rel = global.TW_CALC_ICONS[iconKey];
    if (!rel || typeof rel !== "string") return "";
    var trimmed = rel.trim().replace(/^\/+/, "");
    if (trimmed.indexOf("..") >= 0 || /^https?:/i.test(trimmed) || /^javascript:/i.test(trimmed)) return "";
    return (global.TWAsset && global.TWAsset.resolveImageUrl) ? global.TWAsset.resolveImageUrl(trimmed) : ("./assets/images/" + encodeRelPath(trimmed));
  }

  function safeItemIconSrc(item) {
    if (!item || !item.icon || typeof item.icon !== "string") return "";
    var trimmed = item.icon.trim().replace(/^\/+/, "");
    if (!trimmed || trimmed.indexOf("..") >= 0 || /^https?:/i.test(trimmed) || /^javascript:/i.test(trimmed)) return "";
    return (global.TWAsset && global.TWAsset.resolveImageUrl) ? global.TWAsset.resolveImageUrl(trimmed) : ("./assets/images/" + encodeRelPath(trimmed));
  }

  function renderItemThumb(item, slotFallback, wrapClass) {
    var cls = wrapClass || "calc-item-thumb";
    var slot = (item && item.slot) || slotFallback || "아티팩트";
    var svgHtml = global.TWIcons ? global.TWIcons.getSlotIcon(slot, 20) : "◇";
    var src = safeItemIconSrc(item);
    if (!src) {
      return '<span class="' + cls + ' calc-item-thumb is-fallback" aria-hidden="true"><span class="calc-thumb-fb">' + svgHtml + "</span></span>";
    }
    return (
      '<span class="' + cls + ' calc-item-thumb" aria-hidden="true">' +
        '<img src="' + esc(src) + '" alt="" class="calc-thumb-img" loading="lazy" decoding="async" />' +
        '<span class="calc-thumb-fb">' + svgHtml + "</span>" +
      "</span>"
    );
  }

  function renderCalcIcon(iconKey, fallbackHtml, wrapClass) {
    var cls = wrapClass || "calc-buff-icon";
    var src = safeCalcIconSrc(iconKey);
    if (!src) {
      return '<span class="' + cls + '" aria-hidden="true">' + fallbackHtml + "</span>";
    }
    return (
      '<span class="' + cls + ' has-img" aria-hidden="true">' +
        '<img src="' + esc(src) + '" alt="" class="calc-icon-img" loading="lazy" decoding="async" />' +
        '<span class="calc-icon-fallback">' + fallbackHtml + "</span>" +
      "</span>"
    );
  }

  function normalizeHitData(raw) {
    var fb = global.TW_FALLBACK_DATA && global.TW_FALLBACK_DATA.calcHit;
    var src = raw && typeof raw === "object" ? raw : (fb && typeof fb === "object" ? fb : DEFAULT_HIT_DATA);
    return {
      version: src.version || DEFAULT_HIT_DATA.version,
      calcTypes: Array.isArray(src.calcTypes) && src.calcTypes.length ? src.calcTypes.slice() : DEFAULT_HIT_DATA.calcTypes.slice(),
      relicDefaults: src.relicDefaults && typeof src.relicDefaults === "object" ? src.relicDefaults : DEFAULT_HIT_DATA.relicDefaults,
      avatarDefaults: src.avatarDefaults && typeof src.avatarDefaults === "object" ? src.avatarDefaults : DEFAULT_HIT_DATA.avatarDefaults,
      titleIconKey: typeof src.titleIconKey === "string" ? src.titleIconKey : "hit.title",
      titles: Array.isArray(src.titles) && src.titles.length ? src.titles.slice() : DEFAULT_HIT_DATA.titles.slice(),
      dexBuffs: Array.isArray(src.dexBuffs) ? src.dexBuffs.slice() : [],
      huntingGrounds: Array.isArray(src.huntingGrounds) ? src.huntingGrounds.slice() : [],
      bossCutlines: Array.isArray(src.bossCutlines) && src.bossCutlines.length ? src.bossCutlines.slice() : DEFAULT_BOSS_CUTLINES.slice()
    };
  }

  function getCalc() {
    if (global.TWState && global.TWState.getCalcState) {
      return global.TWState.getCalcState();
    }
    var equipped = {};
    var slotEnabled = {};
    for (var i = 0; i < SLOTS.length; i++) {
      equipped[SLOTS[i]] = null;
      slotEnabled[SLOTS[i]] = true;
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
      hitBuffs: {},
      bonusAcc: 0,
      bonusCrit: 0,
      bonusFinalCrit: 0,
      bonuses: { excavation: false, avatarTitle: false, optionBuff: false },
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
      customBoss: { enabled: false, acc: 2500, crit: 4600 }
    };
  }

  function saveCalc(next) {
    if (global.TWState && global.TWState.saveCalcState) {
      return global.TWState.saveCalcState(next);
    }
    return next;
  }

  function getActiveSubTab() {
    var key = getCalc().activeSubTab;
    return SUB_TABS.some(function (t) { return t.key === key; }) ? key : "hit";
  }

  function setActiveSubTab(tabKey, options) {
    if (!SUB_TABS.some(function (t) { return t.key === tabKey; })) return false;
    var calc = getCalc();
    calc.activeSubTab = tabKey;
    saveCalc(calc);
    render();
    if (!options || !options.silent) {
      _callbacks.onSubTabChange(tabKey);
    }
    return true;
  }

  function getItemById(id) {
    if (!id) return null;
    for (var i = 0; i < _items.length; i++) {
      if (_items[i].id === id) return _items[i];
    }
    return null;
  }

  function getTitleById(id) {
    var titles = _hitData.titles || [];
    for (var i = 0; i < titles.length; i++) {
      if (titles[i].id === id) return titles[i];
    }
    return titles[0] || { id: "none", name: "없음", acc: 0, crit: 0 };
  }

  function getGroundById(id) {
    if (!id) return null;
    var grounds = _hitData.huntingGrounds || [];
    for (var i = 0; i < grounds.length; i++) {
      if (grounds[i].id === id) return grounds[i];
    }
    return null;
  }

  function getAllDexBuffs() {
    var baseList = (_hitData.dexBuffs || []).filter(function (b) { return b && b.id !== "twSpirit"; });
    return EXTRA_HIT_BUFFS.concat(baseList);
  }

  function getBuffById(id) {
    var buffs = getAllDexBuffs();
    for (var i = 0; i < buffs.length; i++) {
      if (buffs[i].id === id) return buffs[i];
    }
    return null;
  }

  function isIsoletSub(item) {
    if (!item) return false;
    return Boolean(item.isSubWeapon || (item.optionSlot === "손목" && item.slot === "무기"));
  }

  function resolveEquipSlot(item) {
    if (!item) return "무기";
    if (isIsoletSub(item)) return "손목";
    return SLOTS.indexOf(item.slot) >= 0 ? item.slot : "무기";
  }

  function resolveStatMode(calc) {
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
    if (item.fixedSpec) return getItemStatDisplay(item, statKey, false);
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
  }

  function getEquippedMap() {
    var calc = getCalc();
    var out = {};
    for (var i = 0; i < SLOTS.length; i++) {
      var s = SLOTS[i];
      out[s] = (calc.equipped && calc.equipped[s]) || null;
    }
    return out;
  }

  function getEquippedCount() {
    var eq = getEquippedMap();
    var count = 0;
    for (var i = 0; i < SLOTS.length; i++) {
      if (eq[SLOTS[i]]) count++;
    }
    return count;
  }

  function isItemEquipped(itemId) {
    if (!itemId) return false;
    var eq = getEquippedMap();
    for (var i = 0; i < SLOTS.length; i++) {
      if (eq[SLOTS[i]] === itemId) return true;
    }
    return false;
  }

  function evaluateCutline(totalAcc, totalCrit, targetAcc, targetCrit) {
    var safeAcc = Math.max(0, Number(targetAcc) || 0);
    var safeCrit = Math.max(0, Number(targetCrit) || 0);
    var accDiff = totalAcc - safeAcc;
    var critDiff = totalCrit - safeCrit;
    var accPass = accDiff >= 0;
    var critPass = critDiff >= 0;
    var pass = accPass && critPass;
    var accShort = accPass ? 0 : -accDiff;
    var critShort = critPass ? 0 : -critDiff;

    var status = pass ? "pass" : (accPass || critPass ? "partial" : "fail");
    var statusLabel = pass
      ? "달성"
      : (!accPass && !critPass ? "미달" : (!accPass ? "명중 부족" : "크리 부족"));

    return {
      targetAcc: safeAcc,
      targetCrit: safeCrit,
      accDiff: accDiff,
      critDiff: critDiff,
      accPass: accPass,
      critPass: critPass,
      pass: pass,
      status: status,
      statusLabel: statusLabel,
      accPct: safeAcc > 0 ? Math.min(100, Math.round((totalAcc / safeAcc) * 100)) : 100,
      critPct: safeCrit > 0 ? Math.min(100, Math.round((totalCrit / safeCrit) * 100)) : 100,
      needDexOrAcc: accShort,
      needAgi: critShort > 0 ? Math.ceil(critShort / 2) : 0,
      needGearCrit: critShort > 0 ? Math.ceil(critShort / 3) : 0
    };
  }

  function evaluateHuntingGround(totalAcc, ground) {
    if (!ground) return null;
    var minAcc = Math.max(0, Number(ground.minAcc) || 0);
    var maxAcc = Math.max(minAcc, Number(ground.maxAcc) || minAcc);
    var isRange = minAcc !== maxAcc;
    var rangeLabel = isRange ? (fmtNum(minAcc) + "~" + fmtNum(maxAcc)) : fmtNum(maxAcc);
    var pct = maxAcc > 0 ? Math.min(100, Math.round((totalAcc / maxAcc) * 100)) : 100;

    var status = "fail";
    var statusLabel = "명중 부족";
    var detailText = "";
    var diffMin = totalAcc - minAcc;
    var diffMax = totalAcc - maxAcc;

    if (totalAcc >= maxAcc) {
      status = "pass";
      statusLabel = "여유 달성";
      detailText = "+" + fmtNum(diffMax) + " 여유";
    } else if (totalAcc >= minAcc) {
      status = "range";
      statusLabel = "경계 구간";
      detailText = "최소 충족 · 최대까지 " + fmtNum(-diffMax) + " 부족";
    } else {
      status = "fail";
      statusLabel = "명중 부족";
      detailText = isRange
        ? ("최소 기준 " + fmtNum(-diffMin) + " 부족 / 최대 기준 " + fmtNum(-diffMax) + " 부족")
        : (fmtNum(-diffMax) + " 부족");
    }

    return {
      ground: ground,
      minAcc: minAcc,
      maxAcc: maxAcc,
      isRange: isRange,
      rangeLabel: rangeLabel,
      pct: pct,
      diffMin: diffMin,
      diffMax: diffMax,
      status: status,
      statusLabel: statusLabel,
      detailText: detailText
    };
  }

  function calculateSummary(overrideCalc) {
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
      var baseCrit = getSlotStatDisplay(item, slot, "크리티컬", statMode);
      var ov = (calc.overrides && calc.overrides[slot]) || null;
      var hasAccOv = Boolean(ov && ov.acc !== null && ov.acc !== undefined);
      var hasCritOv = Boolean(ov && ov.crit !== null && ov.crit !== undefined);
      var finalAcc = hasAccOv ? Number(ov.acc) || 0 : baseAcc;
      var finalCrit = hasCritOv ? Number(ov.crit) || 0 : baseCrit;
      var slotExtra = calc.slotExtras && calc.slotExtras[slot] ? Number(calc.slotExtras[slot].extraAcc) || 0 : 0;
      var rowAccSum = finalAcc + slotExtra;

      if (item) equippedCount++;
      if (enabled) {
        enabledCount++;
        equipAcc += finalAcc;
        extraAccSum += slotExtra;
        equipCrit += finalCrit;
      }

      slotRows.push({
        slot: slot,
        enabled: enabled,
        isSetSlot: SET_SLOTS.indexOf(slot) >= 0,
        itemId: itemId,
        item: item,
        baseAcc: baseAcc,
        baseCrit: baseCrit,
        acc: finalAcc,
        extraAcc: slotExtra,
        rowAccSum: rowAccSum,
        crit: finalCrit,
        hasAccOv: hasAccOv,
        hasCritOv: hasCritOv,
        hasAnyOv: hasAccOv || hasCritOv
      });
    }

    // Accessory rows (렐릭 · 칭호 · 아바타 · 기타)
    var ar = calc.accRows || {};
    var relicCfg = ar.relic || { enabled: true, baseAcc: 17, abilityAcc: 0 };
    var titleCfg = ar.title || { enabled: true, id: "none" };
    var avatarCfg = ar.avatar || { enabled: true, acc: 15, crit: 0 };
    var etcCfg = ar.etc || { acc: 0, crit: 0 };
    var titleObj = getTitleById(titleCfg.id);

    var relicEnabled = relicCfg.enabled !== false;
    var relicBaseAcc = Math.max(0, Number(relicCfg.baseAcc) || 0);
    var relicAbilAcc = Number(relicCfg.abilityAcc) || 0;
    var relicSum = relicEnabled ? (relicBaseAcc + relicAbilAcc) : 0;

    var titleEnabled = titleCfg.enabled !== false;
    var titleAcc = titleEnabled ? (Number(titleObj.acc) || 0) : 0;
    var titleCrit = titleEnabled ? (Number(titleObj.crit) || 0) : 0;

    var avatarEnabled = avatarCfg.enabled !== false;
    var avatarBaseAcc = Math.max(0, Number(avatarCfg.acc) || 0);
    var avatarBaseCrit = Math.max(0, Number(avatarCfg.crit) || 0);
    var avatarAcc = avatarEnabled ? avatarBaseAcc : 0;
    var avatarCrit = avatarEnabled ? avatarBaseCrit : 0;

    var etcAcc = Number(etcCfg.acc) || 0;
    var etcCrit = Number(etcCfg.crit) || 0;

    var accRowsTotal = relicSum + titleAcc + avatarAcc + etcAcc;
    var accRowsCrit = titleCrit + avatarCrit + etcCrit;

    // DEX calculation (strictly separated by dexMode to prevent hidden double-counting)
    var dopedDex = Math.max(0, Number(calc.dopedDex) || 0);
    var baseDex = Math.max(0, Number(calc.baseDex) || 0);
    var trustVal = Math.min(TRUST_POTION_RANGE.max, Math.max(TRUST_POTION_RANGE.min, Math.round(Number(calc.trustVal) || 30)));
    var statBuffs = dexMode === "buff" ? (calc.statBuffs || {}) : {};
    var dexPctSum = Number(statBuffs.dexPct) || 0;
    var agiPctSum = Number(statBuffs.agiPct) || 0;
    var dexFlatSum = Number(statBuffs.dexFlat) || 0;
    var agiFlatSum = Number(statBuffs.agiFlat) || 0;
    var buffHitBonus = 0;
    var buffFinalCritBonus = 0;
    var presetBonusAcc = 0;
    var presetStatCrit = 0;
    var presetFinalCrit = 0;
    var hb = calc.hitBuffs || {};
    var useTwAura = Boolean(hb.twAuraMult || hb.twSpirit);
    var shinjoStat = Math.max(0, Math.round(Number(calc.shinjoStat) || 0));
    var crownStat = Math.max(0, Math.round(Number(calc.crownStat) || 0));
    var relicStat = Math.max(0, Math.round(Number(calc.relicStat) || 0));
    var innerStat = shinjoStat + crownStat + relicStat;

    if (dexMode === "buff") {
      getAllDexBuffs().forEach(function (buff) {
        if (!hb[buff.id]) return;
        if (buff.id === "crown" && crownStat > 0) return;
        var val = buff.id === "trust" ? trustVal : (Number(buff.value) || 0);
        if (buff.id === "trust") {
          dexFlatSum += val;
          agiFlatSum += val;
        } else if (buff.kind === "dexPct") { dexPctSum += val; if (buff.id === "isabelBless" || buff.id === "isabelRatioSpecial") agiPctSum += val; }
        else if (buff.kind === "dexFlat") dexFlatSum += val;
        else if (buff.kind === "agiFlat") agiFlatSum += val;
        else if (buff.kind === "allStatFlat") { dexFlatSum += val; agiFlatSum += val; }
        else if (buff.kind === "critFlat") buffFinalCritBonus += val;
        else if (buff.kind === "hitFlat") buffHitBonus += val;
        if (Number(buff.finalCrit) > 0) buffFinalCritBonus += Number(buff.finalCrit);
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

    var finalDex = dopedDex;
    if (dexMode === "buff") {
      var dCur = baseDex;
      if (useTwAura) dCur = Math.floor(dCur * 1.1);
      if (hb.abilityMult) dCur = Math.floor(dCur * 1.2);
      finalDex = dCur + Math.floor(baseDex * dexPctSum / 100) + innerStat + dexFlatSum;
    }

    var dopedAgi = Math.max(0, Number(calc.dopedAgi) || 0);
    var effAgi = dopedAgi;
    if (dexMode === "buff") {
      if (calc.baseAgi !== null && calc.baseAgi !== undefined && calc.baseAgi !== "") {
        var aBase = Math.max(0, Number(calc.baseAgi) || 0);
        var aCur = aBase;
        if (useTwAura) aCur = Math.floor(aCur * 1.1);
        if (hb.abilityMult) aCur = Math.floor(aCur * 1.2);
        effAgi = aCur + Math.floor(aBase * agiPctSum / 100) + innerStat + agiFlatSum;
      } else {
        effAgi = dopedAgi + agiFlatSum;
      }
    }
    var manualBonusAcc = Number(calc.bonusAcc) || 0;
    var manualBonusCrit = Number(calc.bonusCrit) || 0;
    var manualFinalCrit = Number(calc.bonusFinalCrit) || 0;
    var modeBonusAcc = dexMode === "buff" ? buffHitBonus : presetBonusAcc + (Number(calc.dopedBonusAcc) || 0);
    var totalBonusAcc = modeBonusAcc + manualBonusAcc;
    var presetBonusCrit = presetStatCrit + presetFinalCrit;
    var totalBonusCrit = presetStatCrit + manualBonusCrit;
    var modeFinalCritBonus = dexMode === "buff" ? buffFinalCritBonus : presetFinalCrit + (Number(calc.dopedBonusFinalCrit) || 0);
    var totalFinalCritBonus = modeFinalCritBonus + manualFinalCrit;

    var gearAccTotal = equipAcc + extraAccSum + accRowsTotal;
    var totalAcc = finalDex + gearAccTotal + totalBonusAcc;
    var totalCritStat = equipCrit + accRowsCrit + totalBonusCrit;
    var totalCrit = (effAgi * 2) + (totalCritStat * 3) + totalFinalCritBonus;

    var bosses = (_hitData.bossCutlines || DEFAULT_BOSS_CUTLINES).map(function (b) {
      return Object.assign({}, b, evaluateCutline(totalAcc, totalCrit, b.acc, b.crit));
    });

    var customAcc = calc.customBoss ? Number(calc.customBoss.acc) || 0 : 2500;
    var customCrit = calc.customBoss ? Number(calc.customBoss.crit) || 0 : 4600;
    var customEval = evaluateCutline(totalAcc, totalCrit, customAcc, customCrit);

    var highestPassed = null;
    for (var k = bosses.length - 1; k >= 0; k--) {
      if (bosses[k].pass) {
        highestPassed = bosses[k];
        break;
      }
    }

    var selectedGround = getGroundById(calc.selectedGroundId);
    var groundEval = evaluateHuntingGround(totalAcc, selectedGround);

    return {
      statMode: statMode,
      useMaxStats: useMax,
      dexMode: dexMode,
      calcType: calc.calcType || "찌르기",
      equippedCount: equippedCount,
      enabledCount: enabledCount,
      slotRows: slotRows,
      accRows: {
        relic: { enabled: relicEnabled, baseAcc: relicBaseAcc, abilityAcc: relicAbilAcc, sum: relicSum },
        title: { enabled: titleEnabled, id: titleObj.id, name: titleObj.name, acc: titleObj.acc, crit: titleObj.crit, sum: titleAcc },
        avatar: { enabled: avatarEnabled, baseAcc: avatarBaseAcc, baseCrit: avatarBaseCrit, sum: avatarAcc },
        etc: { acc: etcAcc, crit: etcCrit, sum: etcAcc }
      },
      dopedDex: dopedDex,
      baseDex: baseDex,
      trustVal: trustVal,
      dexPctSum: dexPctSum,
      dexFlatSum: dexFlatSum,
      agiFlatSum: agiFlatSum,
      finalDex: finalDex,
      dopedAgi: dopedAgi,
      effAgi: effAgi,
      equipAcc: equipAcc,
      extraAccSum: extraAccSum,
      accRowsTotal: accRowsTotal,
      accRowsCrit: accRowsCrit,
      equipCrit: equipCrit,
      gearAccTotal: gearAccTotal,
      buffHitBonus: buffHitBonus,
      presetBonusAcc: presetBonusAcc,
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
      critFromAgi: effAgi * 2,
      critFromGear: totalCritStat * 3,
      groundEval: groundEval,
      bosses: bosses,
      customBoss: Object.assign({ enabled: Boolean(calc.customBoss && calc.customBoss.enabled) }, customEval),
      highestPassed: highestPassed
    };
  }

  function equipItem(itemId, options) {
    var item = getItemById(itemId);
    if (!item) return null;
    var calc = getCalc();
    var targetSlot = resolveEquipSlot(item);
    calc.equipped[targetSlot] = item.id;
    calc.slotEnabled[targetSlot] = true;
    if (calc.overrides && calc.overrides[targetSlot]) {
      delete calc.overrides[targetSlot];
    }
    saveCalc(calc);
    render();
    _callbacks.onEquipChange(targetSlot, item);
    if (!options || !options.silent) {
      var extra = isIsoletSub(item) ? " (손목 슬롯 규칙 적용)" : "";
      _callbacks.onToast("[" + targetSlot + "] " + item.name + " 장착 완료" + extra, "success");
    }
    return targetSlot;
  }

  function unequipSlot(slot, options) {
    if (SLOTS.indexOf(slot) < 0) return false;
    var calc = getCalc();
    calc.equipped[slot] = null;
    if (calc.overrides && calc.overrides[slot]) {
      delete calc.overrides[slot];
    }
    saveCalc(calc);
    render();
    _callbacks.onEquipChange(slot, null);
    if (!options || !options.silent) {
      _callbacks.onToast("[" + slot + "] 장비를 해제했습니다.");
    }
    return true;
  }

  function toggleEquipItem(itemId) {
    var item = getItemById(itemId);
    if (!item) return false;
    var calc = getCalc();
    var targetSlot = resolveEquipSlot(item);
    if (calc.equipped[targetSlot] === item.id) {
      unequipSlot(targetSlot);
      return false;
    }
    equipItem(itemId);
    return true;
  }

  var PRESET_TIER_NAMES = {
    aquilus: "아퀼루스",
    abyss: "어비스",
    eclipse: "이클립스",
    secris: "세크리드"
  };

  function resolvePresetItemForChar(presetKey, slot, fallbackId, overrideCtx) {
    var ctx = overrideCtx || getActiveCharFilterCtx();
    if (!ctx || !ctx.job || ctx.job === "미지정" || !global.TWCharRules) {
      return fallbackId;
    }
    var tierName = PRESET_TIER_NAMES[presetKey];
    if (!tierName) return fallbackId;
    // Common 5-set slots share items across characters
    if (SET_SLOTS.indexOf(slot) >= 0) {
      return fallbackId;
    }
    var prefSubs = (slot === "갑옷" || slot === "손목" || slot === "무기")
      ? global.TWCharRules.getPreferredSubTypes(ctx.job, ctx.style, slot)
      : [];
    var cands = _items.filter(function (it) {
      if (!it || resolveEquipSlot(it) !== slot) return false;
      var nm = String(it.name || "");
      // Non-event normal tier item matching
      if (nm.indexOf("[E]") === 0 || nm.indexOf("改-") === 0) return false;
      if (slot === "아티팩트") {
        // Keep shared artifact fallback when valid
        return global.TWCharRules.canEquipItem(it, ctx.job, ctx.style, { strictStyle: true, targetSlot: slot });
      }
      if (String(it.tier || "") !== tierName) return false;
      return global.TWCharRules.canEquipItem(it, ctx.job, ctx.style, { strictStyle: true, targetSlot: slot });
    });
    if (slot === "아티팩트") {
      var fbIt = getItemById(fallbackId);
      if (fbIt && global.TWCharRules.canEquipItem(fbIt, ctx.job, ctx.style, { strictStyle: true, targetSlot: "아티팩트" })) {
        return fallbackId;
      }
      return cands.length > 0 ? cands[0].id : fallbackId;
    }
    if (prefSubs.length > 0) {
      var prefCands = cands.filter(function (it) { return prefSubs.indexOf(String(it.subType || "")) >= 0; });
      if (prefCands.length > 0) {
        prefCands.sort(function (a, b) {
          return prefSubs.indexOf(String(a.subType || "")) - prefSubs.indexOf(String(b.subType || ""));
        });
        return prefCands[0].id;
      }
    }
    return cands.length > 0 ? cands[0].id : fallbackId;
  }

  function applySetPreset(presetKey, includeFull) {
    var preset = PRESETS.find(function (p) { return p.key === presetKey; });
    if (!preset) return false;
    var calc = getCalc();
    var applyFull = typeof includeFull === "boolean" ? includeFull : Boolean(calc.includeFullSet);
    var appliedSlots = 0;
    var ctx = getActiveCharFilterCtx();

    Object.keys(preset.fiveSet).forEach(function (slot) {
      var id = resolvePresetItemForChar(presetKey, slot, preset.fiveSet[slot], ctx);
      if (getItemById(id)) {
        calc.equipped[slot] = id;
        calc.slotEnabled[slot] = true;
        if (calc.overrides) delete calc.overrides[slot];
        appliedSlots++;
      }
    });

    if (applyFull && preset.extra) {
      Object.keys(preset.extra).forEach(function (slot) {
        var id = resolvePresetItemForChar(presetKey, slot, preset.extra[slot], ctx);
        if (getItemById(id)) {
          calc.equipped[slot] = id;
          calc.slotEnabled[slot] = true;
          if (calc.overrides) delete calc.overrides[slot];
          appliedSlots++;
        }
      });
    }

    saveCalc(calc);
    render();
    _callbacks.onEquipChange(null, null);
    _callbacks.onToast(
      (applyFull ? preset.fullLabel : preset.label) + " (" + appliedSlots + "부위) 장착 완료",
      "success"
    );
    return true;
  }

  function detectActivePreset(calc) {
    var eq = calc.equipped || {};
    for (var i = 0; i < PRESETS.length; i++) {
      var p = PRESETS[i];
      var matchFive = SET_SLOTS.every(function (slot) {
        return eq[slot] === p.fiveSet[slot];
      });
      if (matchFive) return p.key;
    }
    return null;
  }

  function buildGapTipHtml(ev) {
    if (ev.pass) {
      return '<div class="calc-gap-tip is-pass">✓ 명중 ' + fmtSigned(ev.accDiff) + " · 크리 " + fmtSigned(ev.critDiff) + " 여유 달성</div>";
    }
    var parts = [];
    if (!ev.accPass) {
      parts.push("명중 +" + fmtNum(ev.needDexOrAcc) + " (DEX 또는 장비 명중)");
    }
    if (!ev.critPass) {
      parts.push("크리 +" + fmtNum(-ev.critDiff) + " (AGI +" + fmtNum(ev.needAgi) + " 또는 장비 크리 +" + fmtNum(ev.needGearCrit) + ")");
    }
    return '<div class="calc-gap-tip is-need">필요 보완: ' + esc(parts.join(" / ")) + "</div>";
  }

  function buildBossCardInnerHtml(b) {
    var badgeCls = b.status === "pass" ? "is-pass" : (b.status === "partial" ? "is-partial" : "is-fail");
    return (
      '<div class="calc-boss-head">' +
        '<div class="calc-boss-title-wrap">' +
          '<div class="calc-boss-title-row">' +
            "<h4>" + esc(b.name) + "</h4>" +
            '<span class="calc-status-badge ' + badgeCls + '">' + esc(b.statusLabel) + "</span>" +
          "</div>" +
          '<div class="calc-boss-sub">' + esc(b.sub || "") + "</div>" +
        "</div>" +
        (b.questId
          ? '<button type="button" class="btn btn-sm calc-boss-quest-btn" data-action="jump-quest" data-quest-id="' + esc(b.questId) + '">관계도</button>'
          : "") +
      "</div>" +
      '<div class="calc-cutline-meters">' +
        '<div class="calc-meter-row">' +
          '<div class="calc-meter-label">' +
            "<span>명중 컷 " + fmtNum(b.targetAcc) + "</span>" +
            '<strong class="' + (b.accPass ? "is-ok" : "is-short") + '">' + fmtSigned(b.accDiff) + " (" + b.accPct + "%)</strong>" +
          "</div>" +
          '<div class="progress-track calc-track"><div class="progress-fill ' + (b.accPass ? "is-pass" : "is-acc-short") + '" style="width:' + b.accPct + '%"></div></div>' +
        "</div>" +
        '<div class="calc-meter-row">' +
          '<div class="calc-meter-label">' +
            "<span>크리 컷 " + fmtNum(b.targetCrit) + "</span>" +
            '<strong class="' + (b.critPass ? "is-ok" : "is-short") + '">' + fmtSigned(b.critDiff) + " (" + b.critPct + "%)</strong>" +
          "</div>" +
          '<div class="progress-track calc-track"><div class="progress-fill ' + (b.critPass ? "is-pass" : "is-crit-short") + '" style="width:' + b.critPct + '%"></div></div>' +
        "</div>" +
      "</div>" +
      buildGapTipHtml(b)
    );
  }

  function buildHeroInnerHtml(sum) {
    var ge = sum.groundEval;
    var heroTitle = ge
      ? (esc(ge.ground.name) + ' · 필요 명중 <b>' + esc(ge.rangeLabel) + "</b>")
      : "최종 DEX + 명중 보정 합계";
    var badgeHtml = ge
      ? '<span class="calc-hero-badge is-' + ge.status + '">' + esc(ge.statusLabel) + "</span>"
      : "";
    var meterHtml = ge
      ? (
        '<p class="calc-hero-sub">' + esc(ge.detailText) + (ge.ground.critCut ? (" · 참고 크리 컷 " + fmtNum(ge.ground.critCut)) : "") + "</p>" +
        '<div class="calc-hero-bar-wrap">' +
          '<div class="progress-track calc-hero-track"><div class="progress-fill is-hero-' + ge.status + '" style="width:' + ge.pct + '%"></div></div>' +
          '<div class="calc-hero-bar-meta"><span>0</span><span>' + ge.pct + '% · 최대 ' + fmtNum(ge.maxAcc) + "</span></div>" +
        "</div>"
      )
      : '<p class="calc-hero-sub">위에서 사냥터를 선택하면 필요 명중 범위와 비교합니다.</p>';

    return (
      '<p class="calc-hero-title">' + heroTitle + "</p>" +
      '<div class="calc-hero-main">' +
        badgeHtml +
        '<div class="calc-hero-metric">' +
          '<span class="calc-hero-label">내 명중</span>' +
          '<strong class="calc-hero-value" id="calcTotalAcc">' + fmtNum(sum.totalAcc) + "</strong>" +
        "</div>" +
      "</div>" +
      meterHtml +
      '<div class="calc-hero-crit-strip">' +
        '<div><span>내 크리티컬</span><strong id="calcTotalCrit">' + fmtNum(sum.totalCrit) + "</strong></div>" +
        '<small id="calcCritFormula">(AGI ' + fmtNum(sum.effAgi) + "×2) + (크리스탯 " + fmtNum(sum.totalCritStat) + "×3)" + (sum.totalFinalCritBonus !== 0 ? (" + 고정 " + fmtSigned(sum.totalFinalCritBonus) + "×1") : "") + "</small>" +
      "</div>"
    );
  }

  function buildStepsTableBodyHtml(sum) {
    var bonusLabel = sum.dexMode === "buff" ? "+ 버프 명중 보정" : "+ 빠른 내실 명중";
    var ge = sum.groundEval;
    var rows = [
      '<tr><td>최종 DEX <small>' + (sum.dexMode === "buff" ? ("기본 " + fmtNum(sum.baseDex) + " · +" + sum.dexPctSum + "% +" + fmtNum(sum.dexFlatSum)) : "직접 입력") + '</small></td><td class="num-cell">' + fmtNum(sum.finalDex) + "</td></tr>",
      '<tr><td>+ 장착 장비 명중 <small>활성 ' + sum.enabledCount + "부위</small></td><td class=\"num-cell\">" + fmtNum(sum.equipAcc) + "</td></tr>",
      '<tr><td>+ 어빌 · 부가 · 시에나</td><td class="num-cell">' + fmtSigned(sum.extraAccSum) + "</td></tr>",
      '<tr><td>+ 렐릭 · 칭호 · 아바타 · 기타</td><td class="num-cell">' + fmtSigned(sum.accRowsTotal) + "</td></tr>",
      '<tr><td>' + bonusLabel + '</td><td class="num-cell">' + fmtSigned(sum.modeBonusAcc) + "</td></tr>"
    ];
    if (sum.manualBonusAcc !== 0) {
      rows.push('<tr><td>+ 수동 추가 명중 보정</td><td class="num-cell">' + fmtSigned(sum.manualBonusAcc) + "</td></tr>");
    }
    rows.push('<tr><td>크리티컬 계산 <small>AGI×2(' + fmtNum(sum.critFromAgi) + ') + 스탯×3(' + fmtNum(sum.critFromGear) + ')' + (sum.totalFinalCritBonus !== 0 ? (' + 고정×1(' + fmtSigned(sum.totalFinalCritBonus) + ')') : '') + '</small></td><td class="num-cell">' + fmtNum(sum.totalCrit) + "</td></tr>");
    var footHtml = '<tr class="is-total"><td>내 명중</td><td class="num-cell">' + fmtNum(sum.totalAcc) + "</td></tr>";
    if (ge) {
      footHtml +=
        '<tr class="is-compare is-' + ge.status + '"><td>' + esc(ge.ground.name) + ' (' + esc(ge.rangeLabel) + ')</td><td class="num-cell">' +
          esc(ge.status === "pass" ? ("+" + fmtNum(ge.diffMax) + " 여유") : (ge.status === "range" ? ("최대 -" + fmtNum(-ge.diffMax)) : ("최소 -" + fmtNum(-ge.diffMin)))) +
        "</td></tr>";
    }
    return { body: rows.join(""), foot: footHtml };
  }

  function getActiveCharFilterCtx() {
    if (!global.TWState || !global.TWState.getActiveProfile) return { job: "미지정", style: "" };
    var prof = global.TWState.getActiveProfile();
    if (!prof || !prof.job || prof.job === "미지정") return { job: "미지정", style: "" };
    var rawSt = prof.attackStyle || prof.calcType || "";
    var sp = (global.TWCharRules && typeof global.TWCharRules.resolveSpec === "function")
      ? global.TWCharRules.resolveSpec(prof.job, prof.buildSpec, rawSt)
      : null;
    var st = sp ? sp.calcType : (global.TWCharRules ? global.TWCharRules.resolveStyle(prof.job, rawSt) : rawSt);
    return { job: prof.job, style: st };
  }

  function renderSlotOptions(slot, selectedId) {
    var ctx = _filterByJob ? getActiveCharFilterCtx() : null;
    var candidates = _items.filter(function (it) {
      if (resolveEquipSlot(it) !== slot) return false;
      if (selectedId && it.id === selectedId) return true;
      if (_filterByJob && ctx && ctx.job !== "미지정" && global.TWCharRules) {
        return global.TWCharRules.canEquipItem(it, ctx.job, ctx.style, { strictStyle: true, targetSlot: slot });
      }
      return true;
    });
    if (_filterByJob && ctx && ctx.job !== "미지정" && global.TWCharRules) {
      candidates.sort(function (a, b) {
        var pa = global.TWCharRules.isItemPreferredForStyle(a, ctx.job, ctx.style, slot) ? 0 : 1;
        var pb = global.TWCharRules.isItemPreferredForStyle(b, ctx.job, ctx.style, slot) ? 0 : 1;
        if (pa !== pb) return pa - pb;
        return String(a.name || "").localeCompare(String(b.name || ""), "ko");
      });
    }
    var html = '<option value="">미장착 (0 / 0)</option>';
    var statMode = resolveStatMode(getCalc());
    candidates.forEach(function (it) {
      var acc = getSlotStatDisplay(it, slot, "명중", statMode);
      var crit = getSlotStatDisplay(it, slot, "크리티컬", statMode);
      var subTag = isIsoletSub(it) ? " [이솔렛 서브검]" : "";
      var nonPrefTag = "";
      if (_filterByJob && ctx && ctx.job !== "미지정" && global.TWCharRules) {
        if (!global.TWCharRules.canEquipItem(it, ctx.job, ctx.style, { strictStyle: true, targetSlot: slot })) {
          nonPrefTag = " [⚠️ 계열 불일치]";
        } else if ((slot === "갑옷" || slot === "손목") && !global.TWCharRules.isItemPreferredForStyle(it, ctx.job, ctx.style, slot)) {
          nonPrefTag = " (비추천 · 타 계열)";
        }
      }
      html +=
        '<option value="' + esc(it.id) + '"' + (it.id === selectedId ? " selected" : "") + ">" +
          esc(it.name) + subTag + nonPrefTag + " (명 " + acc + " / 크 " + crit + ")" +
        "</option>";
    });
    return html;
  }

  function renderGroundSelectOptions(selectedId) {
    var grounds = _hitData.huntingGrounds || [];
    var groups = {};
    var order = [];
    grounds.forEach(function (g) {
      var grp = g.group || "기타";
      if (!groups[grp]) {
        groups[grp] = [];
        order.push(grp);
      }
      groups[grp].push(g);
    });
    var html = '<option value="">사냥터 선택 (필요 명중 비교)</option>';
    order.forEach(function (grp) {
      html += '<optgroup label="' + esc(grp) + '">';
      groups[grp].forEach(function (g) {
        var rangeText = g.minAcc === g.maxAcc ? fmtNum(g.maxAcc) : (fmtNum(g.minAcc) + "~" + fmtNum(g.maxAcc));
        html +=
          '<option value="' + esc(g.id) + '"' + (g.id === selectedId ? " selected" : "") + ">" +
            esc(g.name) + " (" + rangeText + ")" +
          "</option>";
      });
      html += "</optgroup>";
    });
    return html;
  }

  function renderTitleOptions(selectedId) {
    return (_hitData.titles || []).map(function (t) {
      var tag = t.acc > 0 ? (" (명중 " + t.acc + (t.crit > 0 ? (", 크리 " + t.crit) : "") + ")") : "";
      return (
        '<option value="' + esc(t.id) + '"' + (t.id === selectedId ? " selected" : "") + ">" +
          esc(t.name) + tag +
        "</option>"
      );
    }).join("");
  }

  function renderBuffSectionHtml(title, kind, sum, hitBuffs) {
    var list = getAllDexBuffs().filter(function (b) { return b.kind === kind; });
    if (!list.length) return "";
    var badgeText = kind === "mult" ? "×" : (kind === "dexPct" ? "%" : (kind === "agiFlat" ? "AGI" : (kind === "dexFlat" ? "DEX" : "명")));
    var badgeCls = kind === "mult" || kind === "dexPct" ? "is-pct" : (kind === "dexFlat" || kind === "agiFlat" ? "is-dex" : "is-hit");
    var chips = list.map(function (b) {
      var active = Boolean(hitBuffs && hitBuffs[b.id]);
      var effVal = b.id === "trust" ? sum.trustVal : b.value;
      var valText = kind === "mult" ? ("×" + b.mult) : (kind === "dexPct" ? ("+" + effVal + "%") : ("+" + effVal));
      var grpTag = b.group ? ('<i class="calc-buff-grp" title="같은 그룹 버프는 1개만 적용">택1</i>') : "";
      var iconKey = b.iconKey || ("buff." + b.id);
      var fallbackBadge = '<span class="calc-buff-icon-badge ' + badgeCls + '">' + badgeText + "</span>";
      return (
        '<button type="button" class="calc-buff-chip' + (active ? " is-active" : "") + '"' +
          ' data-action="toggle-hit-buff" data-buff-id="' + esc(b.id) + '"' +
          ' aria-pressed="' + String(active) + '" title="' + esc(b.note || "") + '">' +
          renderCalcIcon(iconKey, fallbackBadge, "calc-buff-icon") +
          '<span class="calc-buff-name">' + esc(b.name) + grpTag + "</span>" +
          "<em>" + esc(valText) + "</em>" +
        "</button>"
      );
    }).join("");
    var subVal = kind === "mult"
      ? ("단계별 절삭")
      : (kind === "dexPct"
        ? ("합 +" + sum.dexPctSum + "%")
        : (kind === "agiFlat"
          ? ("합 +" + fmtNum(sum.agiFlatSum))
          : (kind === "dexFlat" ? ("합 +" + fmtNum(sum.dexFlatSum)) : ("합 +" + fmtNum(sum.buffHitBonus)))));
    var subId = kind === "mult" ? "calcBuffMultSum" : (kind === "dexPct" ? "calcBuffPctSum" : (kind === "agiFlat" ? "calcBuffAgiSum" : (kind === "dexFlat" ? "calcBuffFlatSum" : "calcBuffHitSum")));
    return (
      '<div class="calc-buff-section">' +
        '<div class="calc-buff-section-head"><span>' + esc(title) + '</span><strong id="' + subId + '">' + esc(subVal) + "</strong></div>" +
        '<div class="calc-buff-grid">' + chips + "</div>" +
      "</div>"
    );
  }

  function renderSubTabs() {
    var container = $("calcSubTabs");
    if (!container) return;
    var active = getActiveSubTab();
    var primaryKeys = ["weapon", "encrypt", "inherit", "eta", "equipment", "inner", "farming"];
    var detailKeys = ["hit", "damage", "onekill", "exp", "rare"];
    var mapByKey = {};
    SUB_TABS.forEach(function (t) { mapByKey[t.key] = t; });

    function btnHtml(key, isDetail) {
      var tab = mapByKey[key];
      if (!tab) return "";
      var isAct = tab.key === active;
      var cls = "calc-subtab" + (isAct ? " is-active" : "") + (isDetail ? " is-detail" : "") + (tab.ready ? "" : " is-soon");
      var badge = tab.ready ? "" : ('<span class="calc-subtab-badge">예정</span>');
      return (
        '<button type="button" class="' + cls + '" data-calc-subtab="' + esc(tab.key) + '" aria-pressed="' + String(isAct) + '">' +
          "<span>" + esc(tab.label) + "</span>" + badge +
        "</button>"
      );
    }

    container.innerHTML =
      primaryKeys.map(function (k) { return btnHtml(k, false); }).join("") +
      '<span class="calc-subtab-sep" aria-hidden="true">HUD 통합 (상세)</span>' +
      detailKeys.map(function (k) { return btnHtml(k, true); }).join("");
  }

  function renderComingSoon(tab) {
    var ws = $("calcWorkspace");
    if (!ws) return;
    var bullets = Array.isArray(tab.bullets) ? tab.bullets : [];
    ws.innerHTML =
      '<div class="calc-soon-wrap">' +
        '<article class="calc-soon-card">' +
          '<span class="roadmap-badge">' + esc(tab.badge || "예정") + " · 순차 확장</span>" +
          "<h2>" + esc(tab.label) + " 계산기</h2>" +
          "<p>" + esc(tab.desc || "다음 단계에서 추가될 계산기입니다.") + "</p>" +
          (bullets.length
            ? '<ul class="roadmap-list">' + bullets.map(function (b) { return "<li>" + esc(b) + "</li>"; }).join("") + "</ul>"
            : "") +
          '<div class="calc-soon-note">구현 시 모든 계산 공식과 패치 수정 위치는 <code>CALC_FORMULAS.md</code>에 함께 문서화됩니다.</div>' +
          '<div class="roadmap-actions">' +
            '<button type="button" class="btn btn-primary" data-action="goto-hit-tab">명중 · 크리티컬 계산기로 이동</button>' +
          "</div>" +
        "</article>" +
      "</div>";
  }

  function renderHitCalculator() {
    var ws = $("calcWorkspace");
    if (!ws) return;

    var calc = getCalc();
    var sum = calculateSummary(calc);
    var activeProfile = global.TWState ? global.TWState.getActiveProfile() : { name: "본캐", job: "미지정" };
    var profileLabel = activeProfile.job && activeProfile.job !== "미지정"
      ? activeProfile.name + " · " + activeProfile.job
      : activeProfile.name;
    var activePresetKey = detectActivePreset(calc);

    var calcTypeOptions = (_hitData.calcTypes || DEFAULT_HIT_DATA.calcTypes).map(function (t) {
      return '<option value="' + esc(t) + '"' + (t === sum.calcType ? " selected" : "") + ">" + esc(t) + "</option>";
    }).join("");

    var presetBtnsHtml = PRESETS.map(function (p) {
      var isAct = activePresetKey === p.key;
      return (
        '<button type="button" class="preset-btn tier-preset-' + esc(p.tierClass) + (isAct ? " is-active" : "") + '"' +
          ' data-action="apply-preset" data-preset="' + esc(p.key) + '">' +
          esc(calc.includeFullSet ? p.fullLabel : p.label) +
        "</button>"
      );
    }).join("");

    var bonusChipsHtml = BONUS_PRESETS.map(function (bp) {
      var active = Boolean(calc.bonuses && calc.bonuses[bp.key]);
      var fbBadge = '<span class="calc-buff-icon-badge is-hit">' + esc(bp.fallbackBadge || "+") + "</span>";
      return (
        '<button type="button" class="calc-bonus-chip' + (active ? " is-active" : "") + '"' +
          ' data-action="toggle-bonus" data-bonus="' + esc(bp.key) + '" aria-pressed="' + String(active) + '" title="' + esc(bp.desc) + '">' +
          renderCalcIcon(bp.iconKey, fbBadge, "calc-bonus-icon") +
          "<span>" + esc(bp.label) + "</span>" +
          "<em>명+" + bp.acc + "/크+" + bp.crit + (bp.critScale === "final" ? "(×1)" : "(×3)") + "</em>" +
        "</button>"
      );
    }).join("");

    var statBodyHtml = sum.dexMode === "direct"
      ? (
        '<div class="calc-input-grid">' +
          '<div class="calc-field">' +
            '<label for="calcDopedDex">도핑 DEX <small>(명중 ×1)</small></label>' +
            '<div class="calc-stepper">' +
              '<button type="button" class="calc-step-btn" data-action="step-stat" data-field="dopedDex" data-delta="-50">−50</button>' +
              '<input type="number" id="calcDopedDex" min="0" step="1" class="text-input calc-num-input" data-calc-input="dopedDex" value="' + sum.dopedDex + '" />' +
              '<button type="button" class="calc-step-btn" data-action="step-stat" data-field="dopedDex" data-delta="50">+50</button>' +
            "</div>" +
          "</div>" +
          '<div class="calc-field">' +
            '<label for="calcDopedAgi">도핑 AGI <small>(크리 ×2)</small></label>' +
            '<div class="calc-stepper">' +
              '<button type="button" class="calc-step-btn" data-action="step-stat" data-field="dopedAgi" data-delta="-50">−50</button>' +
              '<input type="number" id="calcDopedAgi" min="0" step="1" class="text-input calc-num-input" data-calc-input="dopedAgi" value="' + sum.dopedAgi + '" />' +
              '<button type="button" class="calc-step-btn" data-action="step-stat" data-field="dopedAgi" data-delta="50">+50</button>' +
            "</div>" +
          "</div>" +
          '<div class="calc-field">' +
            '<label for="calcBonusAcc">수동 추가 명중 <small>(직접 입력)</small></label>' +
            '<input type="number" id="calcBonusAcc" step="1" class="text-input calc-num-input" data-calc-input="bonusAcc" value="' + sum.manualBonusAcc + '" />' +
          "</div>" +
          '<div class="calc-field">' +
            '<label for="calcBonusCrit">수동 크리 스탯 <small>(장비·내실 ×3)</small></label>' +
            '<input type="number" id="calcBonusCrit" step="1" class="text-input calc-num-input" data-calc-input="bonusCrit" value="' + sum.manualBonusCrit + '" />' +
          "</div>" +
          '<div class="calc-field">' +
            '<label for="calcBonusFinalCrit">최종 크리 고정 <small>(최종 ×1)</small></label>' +
            '<input type="number" id="calcBonusFinalCrit" step="1" class="text-input calc-num-input" data-calc-input="bonusFinalCrit" value="' + sum.manualFinalCrit + '" />' +
          "</div>" +
        "</div>" +
        '<div class="calc-section-block calc-quick-bonus-wrap">' +
          '<div class="detail-box-title"><h3>빠른 내실 · 도핑 가산</h3><span class="meta-hint" id="calcBonusSum">합계 ' + fmtSigned(sum.presetBonusAcc) + " / " + fmtSigned(sum.presetBonusCrit) + "</span></div>" +
          '<div class="calc-bonus-chips">' + bonusChipsHtml + "</div>" +
        "</div>"
      )
      : (
        '<div class="calc-input-grid">' +
          '<div class="calc-field">' +
            '<label for="calcBaseDex">기본 DEX <small>(버프 전)</small></label>' +
            '<div class="calc-stepper">' +
              '<button type="button" class="calc-step-btn" data-action="step-stat" data-field="baseDex" data-delta="-10">−10</button>' +
              '<input type="number" id="calcBaseDex" min="0" step="1" class="text-input calc-num-input" data-calc-input="baseDex" value="' + sum.baseDex + '" />' +
              '<button type="button" class="calc-step-btn" data-action="step-stat" data-field="baseDex" data-delta="10">+10</button>' +
            "</div>" +
          "</div>" +
          '<div class="calc-field">' +
            '<label for="calcDopedAgi">도핑 AGI <small>(크리 ×2)</small></label>' +
            '<div class="calc-stepper">' +
              '<button type="button" class="calc-step-btn" data-action="step-stat" data-field="dopedAgi" data-delta="-50">−50</button>' +
              '<input type="number" id="calcDopedAgi" min="0" step="1" class="text-input calc-num-input" data-calc-input="dopedAgi" value="' + sum.dopedAgi + '" />' +
              '<button type="button" class="calc-step-btn" data-action="step-stat" data-field="dopedAgi" data-delta="50">+50</button>' +
            "</div>" +
          "</div>" +
          '<div class="calc-field">' +
            '<label for="calcBonusAcc">수동 추가 명중 <small>(직접 입력)</small></label>' +
            '<input type="number" id="calcBonusAcc" step="1" class="text-input calc-num-input" data-calc-input="bonusAcc" value="' + sum.manualBonusAcc + '" />' +
          "</div>" +
          '<div class="calc-field">' +
            '<label for="calcBonusCrit">수동 크리 스탯 <small>(장비·내실 ×3)</small></label>' +
            '<input type="number" id="calcBonusCrit" step="1" class="text-input calc-num-input" data-calc-input="bonusCrit" value="' + sum.manualBonusCrit + '" />' +
          "</div>" +
          '<div class="calc-field">' +
            '<label for="calcBonusFinalCrit">최종 크리 고정 <small>(최종 ×1)</small></label>' +
            '<input type="number" id="calcBonusFinalCrit" step="1" class="text-input calc-num-input" data-calc-input="bonusFinalCrit" value="' + sum.manualFinalCrit + '" />' +
          "</div>" +
          '<div class="calc-field">' +
            '<label for="calcTrustVal">改-신뢰의 물약 <small>(6~34)</small></label>' +
            '<input type="number" id="calcTrustVal" min="6" max="34" step="1" class="text-input calc-num-input" data-calc-input="trustVal" value="' + sum.trustVal + '" />' +
          "</div>" +
          '<div class="calc-field">' +
            '<label for="calcShinjoStat">신조의 성물 <small>(DEX/AGI 고정)</small></label>' +
            '<input type="number" id="calcShinjoStat" min="0" step="1" class="text-input calc-num-input" data-calc-input="shinjoStat" value="' + Math.max(0, Math.round(Number(calc.shinjoStat) || 0)) + '" />' +
          "</div>" +
          '<div class="calc-field">' +
            '<label for="calcRelicStat">렐릭 스탯 <small>(DEX/AGI 고정)</small></label>' +
            '<input type="number" id="calcRelicStat" min="0" step="1" class="text-input calc-num-input" data-calc-input="relicStat" value="' + Math.max(0, Math.round(Number(calc.relicStat) || 0)) + '" />' +
          "</div>" +
          '<div class="calc-field">' +
            '<label for="calcCrownStat">크라운 내실 <small>(DEX/AGI 고정)</small></label>' +
            '<input type="number" id="calcCrownStat" min="0" step="1" class="text-input calc-num-input" data-calc-input="crownStat" value="' + Math.max(0, Math.round(Number(calc.crownStat) || 0)) + '" />' +
          "</div>" +
        "</div>" +
        '<div class="calc-dex-summary-pill">' +
          '<span id="calcDexModeSummary">DEX ' + fmtNum(sum.baseDex) + " → <strong>" + fmtNum(sum.finalDex) + "</strong> (+" + sum.dexPctSum + "% +" + fmtNum(sum.dexFlatSum) + ")</span>" +
          '<span class="calc-dex-hit-pill" id="calcBuffHitSummary">버프 명중 보정 <strong>' + fmtSigned(sum.buffHitBonus) + "</strong></span>" +
        "</div>" +
        '<div class="calc-buff-sections">' +
          renderBuffSectionHtml("단계별 배율 (×1.1 → 절삭 → ×1.2 → 절삭)", "mult", sum, calc.hitBuffs) +
          renderBuffSectionHtml("DEX % 배율 버프", "dexPct", sum, calc.hitBuffs) +
          renderBuffSectionHtml("고정 DEX 버프", "dexFlat", sum, calc.hitBuffs) +
          renderBuffSectionHtml("올스탯 고정 버프 (이자벨)", "allStatFlat", sum, calc.hitBuffs) +
          renderBuffSectionHtml("크리티컬 고정 버프 (최종 ×1)", "critFlat", sum, calc.hitBuffs) +
          renderBuffSectionHtml("AGI 비약 (통찰 비약 택1)", "agiFlat", sum, calc.hitBuffs) +
          renderBuffSectionHtml("버프 명중 보정", "hitFlat", sum, calc.hitBuffs) +
        "</div>"
      );

    // Table rows: 10 equipment slots
    var equipRowsHtml = sum.slotRows.map(function (row) {
      var subTag = row.item && isIsoletSub(row.item) ? '<span class="calc-sub-pill">서브검</span>' : "";
      var setTag = row.isSetSlot ? '<span class="calc-set-pill">5셋</span>' : "";
      var rowCls = "calc-hit-row" + (!row.enabled ? " is-disabled" : "") + (row.item ? " is-equipped" : "");
      return (
        '<tr class="' + rowCls + '" data-hit-row="' + esc(row.slot) + '">' +
          '<td class="col-check">' +
            '<input type="checkbox" class="calc-row-check" data-slot-toggle="' + esc(row.slot) + '"' + (row.enabled ? " checked" : "") + ' aria-label="' + esc(row.slot) + ' 포함" />' +
          "</td>" +
          '<th scope="row" class="col-slot">' +
            '<div class="calc-row-slot">' +
              renderItemThumb(row.item, row.slot, "calc-row-icon") +
              '<span class="calc-row-slot-text"><strong>' + esc(row.slot) + "</strong>" + setTag + subTag + "</span>" +
            "</div>" +
          "</th>" +
          '<td class="col-item">' +
            '<div class="calc-row-item-wrap">' +
              '<select class="select-input calc-row-select" data-slot-select="' + esc(row.slot) + '" aria-label="' + esc(row.slot) + ' 장비 선택">' +
                renderSlotOptions(row.slot, row.itemId) +
              "</select>" +
              '<div class="calc-row-actions">' +
                (row.item ? '<button type="button" class="calc-mini-btn" data-action="detail-slot-item" data-id="' + esc(row.item.id) + '" title="장비 상세">상세</button>' : "") +
                '<button type="button" class="calc-mini-btn" data-action="jump-slot-db" data-slot="' + esc(row.slot) + '" title="장비 DB">DB</button>' +
                (row.hasAnyOv ? '<button type="button" class="calc-mini-btn" data-action="reset-slot-ov" data-slot="' + esc(row.slot) + '" title="기본값 복원">복원</button>' : "") +
                (row.item ? '<button type="button" class="calc-mini-btn is-danger" data-action="unequip-slot" data-slot="' + esc(row.slot) + '" title="해제">×</button>' : "") +
              "</div>" +
            "</div>" +
          "</td>" +
          '<td class="col-num">' +
            '<input type="number" min="0" step="1" class="calc-tbl-input' + (row.hasAccOv ? " is-ov" : "") + '" data-slot-ov="' + esc(row.slot) + '" data-stat="acc" value="' + row.acc + '" placeholder="' + row.baseAcc + '" aria-label="' + esc(row.slot) + ' 장비 명중" />' +
          "</td>" +
          '<td class="col-num">' +
            '<input type="number" step="1" class="calc-tbl-input" data-slot-extra="' + esc(row.slot) + '" value="' + row.extraAcc + '" placeholder="0" aria-label="' + esc(row.slot) + ' 어빌·부가·시에나 명중" />' +
          "</td>" +
          '<td class="col-num">' +
            '<input type="number" min="0" step="1" class="calc-tbl-input' + (row.hasCritOv ? " is-ov" : "") + '" data-slot-ov="' + esc(row.slot) + '" data-stat="crit" value="' + row.crit + '" placeholder="' + row.baseCrit + '" aria-label="' + esc(row.slot) + ' 크리티컬" />' +
          "</td>" +
          '<td class="col-sum num-cell" data-row-sum="' + esc(row.slot) + '">' + (row.enabled ? fmtNum(row.rowAccSum) : "—") + "</td>" +
        "</tr>"
      );
    }).join("");

    // Accessory rows: 렐릭 · 칭호 · 아바타 · 기타
    var ar = sum.accRows;
    var relicName = (_hitData.relicDefaults && _hitData.relicDefaults.name) || "신조의 렐릭";
    var relicAbilLabel = (_hitData.relicDefaults && _hitData.relicDefaults.abilityLabel) || "불사의 적중검";
    var relicIconKey = (_hitData.relicDefaults && _hitData.relicDefaults.iconKey) || "hit.relic";
    var titleIconKey = _hitData.titleIconKey || "hit.title";
    var avatarIconKey = (_hitData.avatarDefaults && _hitData.avatarDefaults.iconKey) || "hit.avatar";
    var accRowsHtml =
      '<tr class="calc-hit-row is-acc-row' + (!ar.relic.enabled ? " is-disabled" : "") + '" data-acc-row="relic">' +
        '<td class="col-check"><input type="checkbox" class="calc-row-check" data-acc-toggle="relic"' + (ar.relic.enabled ? " checked" : "") + ' aria-label="렐릭 포함" /></td>' +
        '<th scope="row" class="col-slot"><div class="calc-row-slot">' + renderCalcIcon(relicIconKey, global.TWIcons ? global.TWIcons.getSlotIcon("렐릭", 20) : "◎", "calc-row-icon") + '<span class="calc-row-slot-text"><strong>렐릭</strong></span></div></th>' +
        '<td class="col-item"><span class="calc-acc-name">' + esc(relicName) + '</span> <small class="calc-acc-sub">' + esc(relicAbilLabel) + "</small></td>" +
        '<td class="col-num"><input type="number" min="0" step="1" class="calc-tbl-input" data-acc-input="relic" data-field="baseAcc" value="' + ar.relic.baseAcc + '" aria-label="렐릭 기본 명중" /></td>' +
        '<td class="col-num"><input type="number" step="1" class="calc-tbl-input" data-acc-input="relic" data-field="abilityAcc" value="' + ar.relic.abilityAcc + '" aria-label="렐릭 어빌 명중" /></td>' +
        '<td class="col-num col-muted">—</td>' +
        '<td class="col-sum num-cell" data-acc-sum="relic">' + (ar.relic.enabled ? fmtNum(ar.relic.sum) : "—") + "</td>" +
      "</tr>" +
      '<tr class="calc-hit-row is-acc-row' + (!ar.title.enabled ? " is-disabled" : "") + '" data-acc-row="title">' +
        '<td class="col-check"><input type="checkbox" class="calc-row-check" data-acc-toggle="title"' + (ar.title.enabled ? " checked" : "") + ' aria-label="칭호 포함" /></td>' +
        '<th scope="row" class="col-slot"><div class="calc-row-slot">' + renderCalcIcon(titleIconKey, global.TWIcons ? global.TWIcons.getSlotIcon("칭호", 20) : "★", "calc-row-icon") + '<span class="calc-row-slot-text"><strong>칭호</strong></span></div></th>' +
        '<td class="col-item"><select class="select-input calc-row-select" id="calcTitleSelect" aria-label="칭호 선택">' + renderTitleOptions(ar.title.id) + "</select></td>" +
        '<td class="col-num col-muted" data-acc-title-val="acc">' + fmtNum(ar.title.acc) + "</td>" +
        '<td class="col-num col-muted">—</td>' +
        '<td class="col-num col-muted" data-acc-title-val="crit">' + fmtNum(ar.title.crit) + "</td>" +
        '<td class="col-sum num-cell" data-acc-sum="title">' + (ar.title.enabled ? fmtNum(ar.title.sum) : "—") + "</td>" +
      "</tr>" +
      '<tr class="calc-hit-row is-acc-row' + (!ar.avatar.enabled ? " is-disabled" : "") + '" data-acc-row="avatar">' +
        '<td class="col-check"><input type="checkbox" class="calc-row-check" data-acc-toggle="avatar"' + (ar.avatar.enabled ? " checked" : "") + ' aria-label="아바타 포함" /></td>' +
        '<th scope="row" class="col-slot"><div class="calc-row-slot">' + renderCalcIcon(avatarIconKey, global.TWIcons ? global.TWIcons.getSlotIcon("아바타", 20) : "◆", "calc-row-icon") + '<span class="calc-row-slot-text"><strong>아바타</strong></span></div></th>' +
        '<td class="col-item"><span class="calc-acc-name">아바타 외형 · 옵션</span></td>' +
        '<td class="col-num"><input type="number" min="0" step="1" class="calc-tbl-input" data-acc-input="avatar" data-field="acc" value="' + ar.avatar.baseAcc + '" aria-label="아바타 명중" /></td>' +
        '<td class="col-num col-muted">—</td>' +
        '<td class="col-num"><input type="number" min="0" step="1" class="calc-tbl-input" data-acc-input="avatar" data-field="crit" value="' + ar.avatar.baseCrit + '" aria-label="아바타 크리티컬" /></td>' +
        '<td class="col-sum num-cell" data-acc-sum="avatar">' + (ar.avatar.enabled ? fmtNum(ar.avatar.sum) : "—") + "</td>" +
      "</tr>" +
      '<tr class="calc-hit-row is-acc-row is-manual" data-acc-row="etc">' +
        '<td class="col-check"><span class="calc-check-placeholder" aria-hidden="true">•</span></td>' +
        '<th scope="row" class="col-slot"><div class="calc-row-slot"><span class="calc-row-slot-text"><strong>기타</strong></span></div></th>' +
        '<td class="col-item"><span class="calc-acc-sub">직접 입력 보정</span></td>' +
        '<td class="col-num"><input type="number" step="1" class="calc-tbl-input" data-acc-input="etc" data-field="acc" value="' + ar.etc.acc + '" aria-label="기타 명중" /></td>' +
        '<td class="col-num col-muted">—</td>' +
        '<td class="col-num"><input type="number" step="1" class="calc-tbl-input" data-acc-input="etc" data-field="crit" value="' + ar.etc.crit + '" aria-label="기타 크리티컬" /></td>' +
        '<td class="col-sum num-cell" data-acc-sum="etc">' + fmtNum(ar.etc.sum) + "</td>" +
      "</tr>";

    var steps = buildStepsTableBodyHtml(sum);
    var heroStatusCls = sum.groundEval ? (" is-" + sum.groundEval.status) : "";

    var bossesHtml = sum.bosses.map(function (b) {
      return '<article class="calc-boss-card is-' + b.status + '" data-boss-card="' + esc(b.id) + '">' + buildBossCardInnerHtml(b) + "</article>";
    }).join("");

    var customEval = sum.customBoss;
    var customBadgeCls = customEval.status === "pass" ? "is-pass" : (customEval.status === "partial" ? "is-partial" : "is-fail");

    ws.innerHTML =
      '<div class="calc-shell">' +
        '<section class="calc-top-bar" aria-label="계산기 요약 및 세트 프리셋">' +
          '<div class="calc-top-row">' +
            '<div class="calc-top-title">' +
              '<span class="calc-eyebrow">명중 · 크리티컬 계산기</span>' +
              '<h2>' + esc(profileLabel) + ' <span class="calc-equip-count" id="calcEquipCount">' + sum.equippedCount + " / 10 장착</span></h2>" +
            "</div>" +
            '<div class="calc-top-controls">' +
              '<label class="calc-type-inline">' +
                "<span>계산 타입</span>" +
                '<select id="calcTypeSelect" class="select-input">' + calcTypeOptions + "</select>" +
              "</label>" +
              '<div class="calc-seg-control" role="group" aria-label="한계작 기준">' +
                STAT_MODES.map(function (sm) {
                  var on = sum.statMode === sm.key;
                  return '<button type="button" class="calc-seg-btn' + (on ? " is-on" : "") + '" data-action="set-stat-mode" data-mode="' + sm.key + '" aria-pressed="' + String(on) + '" title="' + esc(sm.desc) + '">' + esc(sm.label) + "</button>";
                }).join("") +
              "</div>" +
              '<button type="button" class="toggle-pill' + (_filterByJob ? " active" : "") + '" data-action="toggle-calc-job-filter" title="활성 캐릭터·계열이 착용 가능한 장비만 드롭다운에 표시">내 캐릭터 장비만</button>' +
              '<button type="button" class="btn btn-sm" data-action="open-db-equipment">장비 DB</button>' +
              '<button type="button" class="btn btn-sm" data-action="unequip-all">해제</button>' +
              '<button type="button" class="btn btn-sm btn-danger" data-action="reset-calc">초기화</button>' +
            "</div>" +
          "</div>" +
          '<div class="calc-preset-row">' +
            '<span class="calc-preset-label">세트 프리셋</span>' +
            '<div class="calc-preset-btns">' + presetBtnsHtml + "</div>" +
            '<label class="calc-fullset-toggle">' +
              '<input type="checkbox" id="calcFullSetCheck"' + (calc.includeFullSet ? " checked" : "") + " />" +
              "<span>9부위 풀셋으로 적용 (무기·갑옷·손목·아티 포함)</span>" +
            "</label>" +
          "</div>" +
        "</section>" +

        '<div class="calc-hub-layout">' +
          '<div class="calc-side-col">' +
            '<section class="calc-step-card" aria-label="능력치 및 도핑 입력">' +
              '<div class="calc-step-head">' +
                '<div class="calc-step-title"><span class="calc-step-no">1</span><h3>능력치 · 도핑</h3></div>' +
                '<div class="calc-seg-control" role="group" aria-label="DEX 입력 방식">' +
                  '<button type="button" class="calc-seg-btn' + (sum.dexMode === "direct" ? " is-on" : "") + '" data-action="set-dex-mode" data-mode="direct" aria-pressed="' + String(sum.dexMode === "direct") + '">직접 입력</button>' +
                  '<button type="button" class="calc-seg-btn' + (sum.dexMode === "buff" ? " is-on" : "") + '" data-action="set-dex-mode" data-mode="buff" aria-pressed="' + String(sum.dexMode === "buff") + '">기본 DEX + 버프</button>' +
                "</div>" +
              "</div>" +
              statBodyHtml +
            "</section>" +

            '<section class="calc-step-card" aria-label="부위별 장비 및 명중·크리티컬 보정">' +
              '<div class="calc-step-head">' +
                '<div class="calc-step-title"><span class="calc-step-no">2</span><h3>장비 · 명중 보정</h3></div>' +
                '<span class="meta-hint">체크 해제 시 해당 부위 합계 제외 · 이솔렛 서브검은 손목 적용</span>' +
              "</div>" +
              '<div class="calc-hit-table-wrap">' +
                '<table class="calc-hit-table" aria-label="부위별 명중 및 크리티컬 보정표">' +
                  "<thead>" +
                    "<tr>" +
                      '<th class="col-check">ON</th>' +
                      '<th class="col-slot">부위</th>' +
                      '<th class="col-item">아이템 / 선택</th>' +
                      '<th class="col-num">장비 명중</th>' +
                      '<th class="col-num">어빌·부가·시에나</th>' +
                      '<th class="col-num">크리</th>' +
                      '<th class="col-sum">명중 합</th>' +
                    "</tr>" +
                  "</thead>" +
                  "<tbody>" + equipRowsHtml + accRowsHtml + "</tbody>" +
                  "<tfoot>" +
                    '<tr class="calc-tfoot-sub">' +
                      '<th colspan="6">' + (sum.dexMode === "buff" ? "버프 명중 보정 + 수동 추가" : "빠른 내실 + 수동 추가 명중") + "</th>" +
                      '<td class="num-cell" id="calcFootBonus">' + fmtSigned(sum.totalBonusAcc) + "</td>" +
                    "</tr>" +
                    '<tr class="calc-tfoot-total">' +
                      '<th colspan="6">명중 보정 합계 <small>(DEX 제외)</small></th>' +
                      '<td class="num-cell" id="calcFootTotal">' + fmtNum(sum.gearAccTotal + sum.totalBonusAcc) + "</td>" +
                    "</tr>" +
                  "</tfoot>" +
                "</table>" +
              "</div>" +
            "</section>" +
          "</div>" +

          '<aside class="calc-result-col" aria-label="사냥터 명중 비교 및 보스 컷라인">' +
            '<section class="calc-step-card">' +
              '<div class="calc-step-head">' +
                '<div class="calc-step-title"><span class="calc-step-no">3</span><h3>사냥터 비교</h3></div>' +
                '<span class="meta-hint">' + (_hitData.huntingGrounds || []).length + '종 프리셋</span>' +
              "</div>" +
              '<div class="calc-field">' +
                '<label for="calcGroundSelect">사냥터 / 콘텐츠 (필요 명중)</label>' +
                '<select id="calcGroundSelect" class="select-input">' + renderGroundSelectOptions(calc.selectedGroundId) + "</select>" +
              "</div>" +
              '<p class="calc-ground-note">대략적인 명중 요구치로 캐릭터 · 패치 상황에 따라 실제와 다를 수 있습니다.</p>' +
              '<p class="calc-ground-note calc-passive-hint">💡 <strong>명중 패시브 참고:</strong> 막시민(적중검), 이자크(카운터 어택 +20%), 란지에(보정기) 등 자체 명중 패시브 보유 캐릭터는 체감 요구 명중이 다소 낮아집니다.</p>' +
            "</section>" +

            '<div class="calc-hero-card' + heroStatusCls + '" id="calcHeroCard" aria-live="polite">' +
              buildHeroInnerHtml(sum) +
            "</div>" +

            '<div class="calc-steps-wrap">' +
              '<table class="calc-steps-table" aria-label="명중 계산 과정">' +
                "<thead><tr><th>계산 과정</th><th class=\"num-cell\">값</th></tr></thead>" +
                '<tbody id="calcStepsBody">' + steps.body + "</tbody>" +
                '<tfoot id="calcStepsFoot">' + steps.foot + "</tfoot>" +
              "</table>" +
            "</div>" +

            '<section class="calc-step-card calc-boss-section">' +
              '<div class="detail-box-title">' +
                "<h3>핵심 보스 명중 · 크리 컷라인</h3>" +
                '<span class="meta-hint" id="calcEquipTotals">장비·내실 크리 ' + fmtNum(sum.equipCrit + sum.accRowsCrit) + "</span>" +
              "</div>" +
              '<div class="calc-boss-list">' + bossesHtml + "</div>" +
              '<div class="calc-custom-boss">' +
                '<div class="calc-custom-head">' +
                  "<strong>커스텀 목표 컷라인</strong>" +
                  '<span class="calc-status-badge ' + customBadgeCls + '" id="calcCustomBadge">' + esc(customEval.statusLabel) + "</span>" +
                "</div>" +
                '<div class="calc-custom-inputs">' +
                  '<label><span>목표 명중</span><input type="number" min="0" step="10" class="text-input calc-num-input" data-custom-input="acc" value="' + customEval.targetAcc + '" /></label>' +
                  '<label><span>목표 크리</span><input type="number" min="0" step="10" class="text-input calc-num-input" data-custom-input="crit" value="' + customEval.targetCrit + '" /></label>' +
                "</div>" +
                '<div id="calcCustomGap">' + buildGapTipHtml(customEval) + "</div>" +
              "</div>" +
            "</section>" +

            '<details class="calc-formula-details">' +
              "<summary>계산 공식 · 수정 위치 안내 (CALC_FORMULAS.md)</summary>" +
              '<div class="calc-formula-body">' +
                "<p><strong>최종 명중</strong> = 최종 DEX + 활성 장비 명중 + 어빌·부가·시에나 + 렐릭·칭호·아바타·기타 + 버프/내실 보정</p>" +
                "<p><strong>버프 DEX</strong> = 내림(내림(내림(기본 DEX × 기운 1.1) × 능력강화 1.2) × (1 + DEX% 합/100)) + 고정 DEX 합</p>" +
                "<p><strong>최종 크리티컬</strong> = ((도핑 AGI + 민첩 비약) × 2) + ((장비·내실·스탯 크리) × 3) + (최종 크리 고정 × 1)</p>" +
                "<p>상수 수정: <code>data/calc-hit.json</code> 편집 후 <code>python3 scripts/sync_data_js.py</code> 실행</p>" +
              "</div>" +
            "</details>" +
          "</aside>" +
        "</div>" +
      "</div>";
  }

  function renderSyncBar() {
    var ws = $("calcWorkspace");
    if (!ws || !ws.parentNode) return;
    var bar = $("calcSyncBar");
    if (!bar) {
      bar = document.createElement("div");
      bar.id = "calcSyncBar";
      bar.className = "calc-sync-bar";
      bar.addEventListener("click", function (e) {
        var btn = e.target.closest("[data-calc-sync-action]");
        if (!btn) return;
        var act = btn.getAttribute("data-calc-sync-action");
        if (act === "open-build") {
          _callbacks.onOpenBuild();
        } else if (act === "resync") {
          if (global.TWBuild && typeof global.TWBuild.syncAllCalculatorsSilent === "function") {
            global.TWBuild.syncAllCalculatorsSilent();
            render();
            _callbacks.onToast("내 캐릭터 스펙을 모든 계산기에 다시 동기화했습니다.", "success");
          }
        }
      });
      ws.parentNode.insertBefore(bar, ws);
    }
    var prof = (global.TWState && global.TWState.getActiveProfile) ? global.TWState.getActiveProfile() : null;
    if (!prof) {
      bar.hidden = true;
      return;
    }
    bar.hidden = false;
    var p = (prof.build && prof.build.presets) ? prof.build.presets[String(prof.build.activePreset || 1)] : null;
    var job = prof.job && prof.job !== "미지정" ? prof.job : (p && p.character) || "미지정";
    var styleLabel = (global.TWCharRules && global.TWCharRules.getSpecShortLabel)
      ? global.TWCharRules.getSpecShortLabel(job, prof.buildSpec, prof.attackStyle || prof.calcType)
      : (prof.calcType || "");
    var eqCnt = (global.TWBuild && typeof global.TWBuild.getEquippedCount === "function") ? global.TWBuild.getEquippedCount() : 0;
    var etaLv = (p && p.etaLevel !== undefined && Number.isFinite(Number(p.etaLevel))) ? Math.max(0, Math.round(Number(p.etaLevel))) : 0;
    var accVal = 0;
    if (p && global.TWBuild && typeof global.TWBuild.evaluateBuild === "function") {
      accVal = Math.round((global.TWBuild.evaluateBuild(p).totals || {}).acc || 0);
    }
    var etaTxt = etaLv > 0 ? ("에타 Lv." + etaLv) : "에타 미개방(0)";
    bar.innerHTML =
      '<div class="calc-sync-info">' +
        '<span class="calc-sync-dot" aria-hidden="true"></span>' +
        "<span><strong>내 캐릭터 자동 연동</strong> · " + esc(prof.name || "본캐") + " (" + esc(job) + (styleLabel ? "·" + esc(styleLabel) : "") + ")" +
        " · 장비 <b>" + eqCnt + "부위</b> · " + esc(etaTxt) + " · 명중 <b>" + fmtNum(accVal) + "</b></span>" +
      "</div>" +
      '<div class="calc-sync-actions">' +
        '<button type="button" class="btn btn-sm" data-calc-sync-action="open-build">내 캐릭터 수정</button>' +
        '<button type="button" class="btn btn-sm btn-soft" data-calc-sync-action="resync">지금 다시 동기화</button>' +
      "</div>";
  }

  function renderMonsterPicker(tabKey) {
    var picker = $("calcMonsterPicker");
    if (picker) {
      picker.hidden = !["damage", "onekill"].includes(tabKey);
      picker.innerHTML = "";
      if (!picker.hidden && global.TWBuild) {
        var target = global.TWBuild.calculatorTarget(tabKey, getCalc());
        if (target) {
          picker.innerHTML = target.html;
          if (!target.mapped) {
            $("calcWorkspace").innerHTML = '<p class="mb-empty-note">기믹/장비 기준 · 대상별 대미지 계산 기준 미등록</p>';
            return false;
          }
        }
      }
    }
    return true;
  }

  function render() {
    renderSubTabs();
    renderSyncBar();
    var activeKey = getActiveSubTab();
    var tab = SUB_TABS.find(function (t) { return t.key === activeKey; }) || SUB_TABS[0];
    if (tab.key !== "damage" && tab.key !== "onekill") renderMonsterPicker(tab.key);
    if (tab.ready && tab.key === "hit") {
      renderHitCalculator();
    } else if (tab.ready && (tab.key === "exp" || tab.key === "rare") && global.TWCalcBuff) {
      global.TWCalcBuff.render(tab.key, $("calcWorkspace"));
    } else if (tab.ready && (tab.key === "inherit" || tab.key === "eta" || tab.key === "weapon") && global.TWCalcPhaseA) {
      global.TWCalcPhaseA.render(tab.key, $("calcWorkspace"));
    } else if (tab.ready && (tab.key === "onekill" || tab.key === "equipment" || tab.key === "encrypt") && global.TWCalcPhaseB) {
      global.TWCalcPhaseB.render(tab.key, $("calcWorkspace"));
    } else if (tab.ready && tab.key === "damage" && global.TWCalcDamage) {
      global.TWCalcDamage.render($("calcWorkspace"));
    } else if (tab.ready && tab.key === "inner" && global.TWCalcInner) {
      global.TWCalcInner.render($("calcWorkspace"));
    } else if (tab.ready && tab.key === "farming" && global.TWCalcFarming) {
      global.TWCalcFarming.render($("calcWorkspace"));
    } else {
      renderComingSoon(tab);
    }
  }

  /**
   * Partial DOM update during typing to preserve input focus.
   */
  function updateLiveResults() {
    var sum = calculateSummary();

    var heroCard = $("calcHeroCard");
    if (heroCard) {
      heroCard.className = "calc-hero-card" + (sum.groundEval ? (" is-" + sum.groundEval.status) : "");
      heroCard.innerHTML = buildHeroInnerHtml(sum);
    }

    var steps = buildStepsTableBodyHtml(sum);
    var sb = $("calcStepsBody");
    var sf = $("calcStepsFoot");
    if (sb) sb.innerHTML = steps.body;
    if (sf) sf.innerHTML = steps.foot;

    var fb = $("calcFootBonus");
    var ft = $("calcFootTotal");
    if (fb) fb.textContent = fmtSigned(sum.totalBonusAcc);
    if (ft) ft.textContent = fmtNum(sum.gearAccTotal + sum.totalBonusAcc);

    var equipTotalsEl = $("calcEquipTotals");
    if (equipTotalsEl) {
      equipTotalsEl.textContent = "장비·내실 크리 " + fmtNum(sum.equipCrit + sum.accRowsCrit);
    }

    var bonusSumEl = $("calcBonusSum");
    if (bonusSumEl) {
      bonusSumEl.textContent = "합계 " + fmtSigned(sum.presetBonusAcc) + " / " + fmtSigned(sum.presetBonusCrit);
    }

    var dexSumEl = $("calcDexModeSummary");
    if (dexSumEl) {
      dexSumEl.innerHTML = "DEX " + fmtNum(sum.baseDex) + " → <strong>" + fmtNum(sum.finalDex) + "</strong> (+" + sum.dexPctSum + "% +" + fmtNum(sum.dexFlatSum) + ")";
    }
    var buffHitSumEl = $("calcBuffHitSummary");
    if (buffHitSumEl) {
      buffHitSumEl.innerHTML = "버프 명중 보정 <strong>" + fmtSigned(sum.buffHitBonus) + "</strong>";
    }

    sum.slotRows.forEach(function (row) {
      var cell = document.querySelector('[data-row-sum="' + row.slot + '"]');
      if (cell) cell.textContent = row.enabled ? fmtNum(row.rowAccSum) : "—";
    });

    ["relic", "title", "avatar", "etc"].forEach(function (k) {
      var cell = document.querySelector('[data-acc-sum="' + k + '"]');
      if (!cell) return;
      var info = sum.accRows[k];
      cell.textContent = (k === "etc" || info.enabled) ? fmtNum(info.sum) : "—";
    });

    sum.bosses.forEach(function (b) {
      var card = document.querySelector('[data-boss-card="' + b.id + '"]');
      if (!card) return;
      card.className = "calc-boss-card is-" + b.status;
      card.innerHTML = buildBossCardInnerHtml(b);
    });

    var customEval = sum.customBoss;
    var customBadge = $("calcCustomBadge");
    if (customBadge) {
      customBadge.className = "calc-status-badge " + (customEval.status === "pass" ? "is-pass" : (customEval.status === "partial" ? "is-partial" : "is-fail"));
      customBadge.textContent = customEval.statusLabel;
    }
    var customGap = $("calcCustomGap");
    if (customGap) {
      customGap.innerHTML = buildGapTipHtml(customEval);
    }
  }

  function toggleHitBuff(buffId) {
    var buff = getBuffById(buffId);
    if (!buff) return;
    var calc = getCalc();
    if (!calc.hitBuffs) calc.hitBuffs = {};
    var willTurnOn = !calc.hitBuffs[buffId];
    if (willTurnOn && buff.group) {
      getAllDexBuffs().forEach(function (other) {
        if (other.group === buff.group && other.id !== buffId) {
          delete calc.hitBuffs[other.id];
        }
      });
    }
    if (willTurnOn) calc.hitBuffs[buffId] = true;
    else delete calc.hitBuffs[buffId];
    saveCalc(calc);
    render();
  }

  function bindTabs() {
    if (_tabsBound) return;
    var tabs = $("calcSubTabs");
    if (!tabs) return;
    _tabsBound = true;
    tabs.addEventListener("click", function (e) {
      var btn = e.target.closest("[data-calc-subtab]");
      if (!btn) return;
      setActiveSubTab(btn.dataset.calcSubtab);
    });
  }

  function bindEvents() {
    if (_bound) return;
    var ws = $("calcWorkspace");
    if (!ws) return;
    _bound = true;

    var picker = $("calcMonsterPicker");
    if (picker && global.TWBuild) {
      global.TWBuild.bindTargetPicker(picker, function (id) {
        var monster = global.TWBuild.selectTargetMonster(id, true);
        if (monster) setActiveSubTab(monster.entityType === "mob" ? "onekill" : "damage");
      });
      picker.addEventListener("click", function (event) {
        var quest = event.target.closest("[data-quest-id]");
        if (quest) global.TWBuild.jumpToTargetQuest(quest.dataset.questId);
      });
    }
    // CSP-safe capture-phase image error fallback for all calculator tabs
    ws.addEventListener("error", function (e) {
      var img = e.target;
      if (!img || img.tagName !== "IMG") return;
      var wrap = img.parentElement;
      if (!wrap) return;
      if (wrap.classList.contains("calc-item-thumb")) {
        wrap.classList.add("is-fallback");
      } else if (wrap.classList.contains("has-img")) {
        wrap.classList.add("is-fallback");
      }
    }, true);

    ws.addEventListener("input", function (e) {
      var target = e.target;
      var calc = getCalc();

      if (target.dataset.calcInput) {
        var field = target.dataset.calcInput;
        var val = target.value === "" ? 0 : Number(target.value);
        if (!Number.isFinite(val)) return;
        if (field === "trustVal") {
          calc.trustVal = Math.min(TRUST_POTION_RANGE.max, Math.max(TRUST_POTION_RANGE.min, Math.round(val)));
        } else {
          calc[field] = (field === "dopedDex" || field === "dopedAgi" || field === "baseDex" || field === "shinjoStat" || field === "crownStat" || field === "relicStat")
            ? Math.max(0, Math.round(val))
            : Math.round(val);
        }
        saveCalc(calc);
        updateLiveResults();
        return;
      }

      if (target.dataset.customInput) {
        var cField = target.dataset.customInput;
        var cVal = target.value === "" ? 0 : Number(target.value);
        if (!Number.isFinite(cVal)) return;
        calc.customBoss[cField] = Math.max(0, Math.round(cVal));
        saveCalc(calc);
        updateLiveResults();
        return;
      }

      if (target.dataset.slotOv) {
        var slot = target.dataset.slotOv;
        var stat = target.dataset.stat;
        if (!calc.overrides) calc.overrides = {};
        if (!calc.overrides[slot]) calc.overrides[slot] = { acc: null, crit: null };
        if (target.value === "") {
          calc.overrides[slot][stat] = null;
        } else {
          var ovVal = Number(target.value);
          if (!Number.isFinite(ovVal)) return;
          calc.overrides[slot][stat] = Math.max(0, Math.round(ovVal));
        }
        if (calc.overrides[slot].acc === null && calc.overrides[slot].crit === null) {
          delete calc.overrides[slot];
        }
        saveCalc(calc);
        target.classList.toggle("is-ov", target.value !== "");
        updateLiveResults();
        return;
      }

      if (target.dataset.slotExtra) {
        var xSlot = target.dataset.slotExtra;
        var xVal = target.value === "" ? 0 : Number(target.value);
        if (!Number.isFinite(xVal)) return;
        if (!calc.slotExtras) calc.slotExtras = {};
        var rounded = Math.round(xVal);
        if (rounded === 0) delete calc.slotExtras[xSlot];
        else calc.slotExtras[xSlot] = { extraAcc: rounded };
        saveCalc(calc);
        updateLiveResults();
        return;
      }

      if (target.dataset.accInput) {
        var aKey = target.dataset.accInput;
        var aField = target.dataset.field;
        var aVal = target.value === "" ? 0 : Number(target.value);
        if (!Number.isFinite(aVal)) return;
        var isNonNeg = (aKey === "relic" && aField === "baseAcc") || aKey === "avatar";
        calc.accRows[aKey][aField] = isNonNeg ? Math.max(0, Math.round(aVal)) : Math.round(aVal);
        saveCalc(calc);
        updateLiveResults();
      }
    });

    ws.addEventListener("change", function (e) {
      var target = e.target;
      var calc;

      if (target.id === "calcFullSetCheck") {
        calc = getCalc();
        calc.includeFullSet = Boolean(target.checked);
        saveCalc(calc);
        render();
        return;
      }

      if (target.id === "calcTypeSelect") {
        calc = getCalc();
        calc.calcType = target.value;
        saveCalc(calc);
        updateLiveResults();
        return;
      }

      if (target.id === "calcGroundSelect") {
        calc = getCalc();
        calc.selectedGroundId = target.value || "";
        saveCalc(calc);
        updateLiveResults();
        return;
      }

      if (target.id === "calcTitleSelect") {
        calc = getCalc();
        calc.accRows.title.id = target.value || "none";
        saveCalc(calc);
        var titleObj = getTitleById(calc.accRows.title.id);
        var tAcc = ws.querySelector('[data-acc-title-val="acc"]');
        var tCrit = ws.querySelector('[data-acc-title-val="crit"]');
        if (tAcc) tAcc.textContent = fmtNum(titleObj.acc);
        if (tCrit) tCrit.textContent = fmtNum(titleObj.crit);
        updateLiveResults();
        return;
      }

      if (target.dataset.slotToggle) {
        calc = getCalc();
        calc.slotEnabled[target.dataset.slotToggle] = Boolean(target.checked);
        saveCalc(calc);
        var rowEl = ws.querySelector('[data-hit-row="' + target.dataset.slotToggle + '"]');
        if (rowEl) rowEl.classList.toggle("is-disabled", !target.checked);
        updateLiveResults();
        return;
      }

      if (target.dataset.accToggle) {
        calc = getCalc();
        var accKey = target.dataset.accToggle;
        if (calc.accRows[accKey]) {
          calc.accRows[accKey].enabled = Boolean(target.checked);
          saveCalc(calc);
          var accRowEl = ws.querySelector('[data-acc-row="' + accKey + '"]');
          if (accRowEl) accRowEl.classList.toggle("is-disabled", !target.checked);
          updateLiveResults();
        }
        return;
      }

      if (target.dataset.slotSelect) {
        var slot = target.dataset.slotSelect;
        var itemId = target.value;
        if (!itemId) {
          unequipSlot(slot, { silent: true });
        } else {
          calc = getCalc();
          calc.equipped[slot] = itemId;
          calc.slotEnabled[slot] = true;
          if (calc.overrides) delete calc.overrides[slot];
          saveCalc(calc);
          render();
          _callbacks.onEquipChange(slot, getItemById(itemId));
        }
      }
    });

    ws.addEventListener("click", function (e) {
      if (e.target.closest("#calcMaxStatToggle")) {
        var calc = getCalc();
        calc.useMaxStats = !calc.useMaxStats;
        saveCalc(calc);
        render();
        return;
      }

      var btn = e.target.closest("[data-action]");
      if (!btn) return;
      var action = btn.dataset.action;

      if (action === "toggle-calc-job-filter") {
        _filterByJob = !_filterByJob;
        render();
      } else if (action === "apply-preset") {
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
      } else if (action === "set-dex-mode") {
        var mCalc = getCalc();
        mCalc.dexMode = btn.dataset.mode === "buff" ? "buff" : "direct";
        saveCalc(mCalc);
        render();
      } else if (action === "toggle-hit-buff") {
        toggleHitBuff(btn.dataset.buffId);
      } else if (action === "toggle-bonus") {
        var bKey = btn.dataset.bonus;
        var c = getCalc();
        c.bonuses[bKey] = !c.bonuses[bKey];
        saveCalc(c);
        render();
      } else if (action === "step-stat") {
        var f = btn.dataset.field;
        var delta = Number(btn.dataset.delta) || 0;
        var st = getCalc();
        st[f] = Math.max(0, (Number(st[f]) || 0) + delta);
        saveCalc(st);
        var inputEl = ws.querySelector('[data-calc-input="' + f + '"]');
        if (inputEl) inputEl.value = st[f];
        updateLiveResults();
      } else if (action === "unequip-slot") {
        unequipSlot(btn.dataset.slot);
      } else if (action === "unequip-all") {
        var cAll = getCalc();
        SLOTS.forEach(function (s) { cAll.equipped[s] = null; });
        cAll.overrides = {};
        saveCalc(cAll);
        render();
        _callbacks.onEquipChange(null, null);
        _callbacks.onToast("장착 장비를 모두 해제했습니다.");
      } else if (action === "reset-calc") {
        if (global.TWState && global.TWState.resetCalcState) {
          global.TWState.resetCalcState();
        }
        render();
        _callbacks.onEquipChange(null, null);
        _callbacks.onToast("현재 캐릭터의 계산기 설정을 초기화했습니다.", "warn");
      } else if (action === "reset-slot-ov") {
        var rSlot = btn.dataset.slot;
        var cOv = getCalc();
        if (cOv.overrides && cOv.overrides[rSlot]) {
          delete cOv.overrides[rSlot];
          saveCalc(cOv);
          render();
        }
      } else if (action === "jump-quest") {
        _callbacks.onJumpToQuest(btn.dataset.questId);
      } else if (action === "jump-slot-db") {
        _callbacks.onJumpToItemsSlot(btn.dataset.slot);
      } else if (action === "open-db-equipment") {
        _callbacks.onJumpToItemsSlot("전체");
      } else if (action === "detail-slot-item") {
        _callbacks.onOpenItemModal(btn.dataset.id);
      } else if (action === "goto-hit-tab") {
        setActiveSubTab("hit");
      }
    });
  }

  function setItems(items) {
    _items = Array.isArray(items) ? items.slice() : [];
    render();
  }

  function setHitData(data) {
    _hitData = normalizeHitData(data);
    render();
  }

  function init(config) {
    var cfg = config || {};
    _items = Array.isArray(cfg.items) ? cfg.items.slice() : [];
    _hitData = normalizeHitData(cfg.hitData);
    if (typeof cfg.onJumpToQuest === "function") _callbacks.onJumpToQuest = cfg.onJumpToQuest;
    if (typeof cfg.onJumpToItemsSlot === "function") _callbacks.onJumpToItemsSlot = cfg.onJumpToItemsSlot;
    if (typeof cfg.onOpenItemModal === "function") _callbacks.onOpenItemModal = cfg.onOpenItemModal;
    if (typeof cfg.onEquipChange === "function") _callbacks.onEquipChange = cfg.onEquipChange;
    if (typeof cfg.onSubTabChange === "function") _callbacks.onSubTabChange = cfg.onSubTabChange;
    if (typeof cfg.onOpenBuild === "function") _callbacks.onOpenBuild = cfg.onOpenBuild;
    if (typeof cfg.onToast === "function") _callbacks.onToast = cfg.onToast;
    bindTabs();
    bindEvents();
    render();
  }

  global.TWCalc = {
    SLOTS: SLOTS,
    SET_SLOTS: SET_SLOTS,
    SUB_TABS: SUB_TABS,
    PRESETS: PRESETS,
    BONUS_PRESETS: BONUS_PRESETS,
    BOSS_CUTLINES: DEFAULT_BOSS_CUTLINES,
    init: init,
    setItems: setItems,
    setHitData: setHitData,
    getActiveSubTab: getActiveSubTab,
    setActiveSubTab: setActiveSubTab,
    render: render,
    renderMonsterPicker: renderMonsterPicker,
    updateLiveResults: updateLiveResults,
    resolveEquipSlot: resolveEquipSlot,
    equipItem: equipItem,
    toggleEquipItem: toggleEquipItem,
    unequipSlot: unequipSlot,
    applySetPreset: applySetPreset,
    getEquippedMap: getEquippedMap,
    isItemEquipped: isItemEquipped,
    getEquippedCount: getEquippedCount,
    evaluateCutline: evaluateCutline,
    evaluateHuntingGround: evaluateHuntingGround,
    safeCalcIconSrc: safeCalcIconSrc,
    renderCalcIcon: renderCalcIcon,
    safeItemIconSrc: safeItemIconSrc,
    renderItemThumb: renderItemThumb,
    resolveStatMode: resolveStatMode,
    getSlotStatDisplay: getSlotStatDisplay,
    TRUST_POTION_RANGE: TRUST_POTION_RANGE,
    calculateSummary: calculateSummary
  };
})(window);
