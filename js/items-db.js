/* TalesWeaver DB - Phase 2 Items, Abilities, Official Bonus Options & Appearance Module
 * Build-free plain global script (window.TWItems) compatible with file:// and static hosting.
 */
(function (global) {
  "use strict";

  var STAT_KEYS = ["찌르기", "베기", "물리방어", "마법공격", "마법방어", "명중", "회피", "민첩", "크리티컬"];
  var STAT_SHORT = {
    "찌르기": "찔",
    "베기": "베",
    "물리방어": "물방",
    "마법공격": "마공",
    "마법방어": "마방",
    "명중": "명중",
    "회피": "회피",
    "민첩": "민첩",
    "크리티컬": "크리"
  };

  var SUB_TABS = [
    { key: "equipment", label: "장비 DB" },
    { key: "ability", label: "어빌리티 DB" },
    { key: "options", label: "공식 부가옵션" },
    { key: "avatar", label: "아바타 DB", navLabel: "아바타" },
    { key: "ext_weapon", label: "확장 무기 DB", navLabel: "확장 무기" },
    { key: "ext_costume", label: "확장 의상 DB", navLabel: "확장 의상" },
    { key: "hair", label: "헤어 DB", navLabel: "헤어" }
  ];

  var SLOTS = ["전체", "무기", "갑옷", "손목", "투구", "머리", "몸", "손", "다리", "효과", "아티팩트"];
  var OPTION_SLOTS = ["전체", "공통", "무기", "갑옷", "손목", "투구", "머리", "몸", "손", "다리"];
  var TIERS = ["전체", "이벤트/지원", "칼라그", "아카드", "인퍼널", "피타", "왕국/공화국", "아퀼루스", "어비스", "이클립스", "세크리드", "효과", "아티팩트", "베베정령", "기타"];
  var ATTACK_TYPES = ["전체", "공통", "찌르기", "베기", "물복", "마검", "마공", "마방"];
  var ABILITY_GROUPS = ["전체", "초월", "(上) 일반", "전설", "고대 정령", "심연", "상실", "야성", "최상급 룬석", "불사", "안식"];
  var OPTION_GRADES = ["전체", "Special", "Rare", "Valuable", "Normal"];

  var SUBTYPE_TO_SLOT = {
    "단검": "무기", "단도": "무기", "대검": "무기", "도끼": "무기", "로드": "무기",
    "마법검": "무기", "마법총": "무기", "메이스": "무기", "물리검": "무기", "물리총": "무기",
    "봉": "무기", "사이드": "무기", "세검": "무기", "셉터": "무기", "소드셰이프": "무기",
    "스몰소드": "무기", "스태프": "무기", "아밍소드": "무기", "완드": "무기", "장검": "무기",
    "창": "무기", "채찍": "무기", "카라": "무기", "클로": "무기", "태도": "무기",
    "토템": "무기", "평도": "무기", "플레일": "무기", "해머": "무기", "핸드런처": "무기",
    "핸드벨": "무기", "마법검(sub)": "무기", "물리검(sub)": "무기",
    "리스트": "손목", "마법탄창": "손목", "물리탄창": "손목", "방패": "손목", "밴드": "손목",
    "수정구": "손목", "스펠북": "손목", "암릿": "손목", "펜듈럼": "손목",
    "로브": "갑옷", "메일": "갑옷", "슈츠": "갑옷", "아머": "갑옷", "마법갑옷": "갑옷",
    "투구": "투구", "헬름": "투구",
    "머리": "머리", "아뮬렛": "머리",
    "몸": "몸", "윙": "몸", "망토": "몸",
    "손": "손", "건틀렛": "손",
    "발": "다리", "다리": "다리", "부츠": "다리",
    "마법공격": "아티팩트", "마법방어(신성)": "아티팩트", "베기": "아티팩트", "찌르기": "아티팩트",
    "마법 베기": "아티팩트", "물리 복합": "아티팩트", "힘": "아티팩트", "능력": "아티팩트"
  };

  var SLOT_EMBLEMS = {
    "손목": "◎",
    "투구": "⛨",
    "머리": "✦",
    "몸": "❖",
    "손": "◈",
    "다리": "▲",
    "효과": "✧",
    "아티팩트": "◆"
  };

  var _data = {
    equipment: [],
    ability: [],
    options: [],
    avatar: [],
    ext_weapon: [],
    ext_costume: [],
    hair: []
  };

  var _questsMap = new Map();
  var _callbacks = {
    onJumpToQuest: function () { },
    onToast: function () { },
    onSubTabChange: function () { },
    onToggleEquip: function () { return false; },
    onOpenCalc: function () { },
    onTryInAvatarSim: function () { },
    isItemEquipped: function () { return false; },
    getEquippedCount: function () { return 0; },
    onItemsChanged: function () { }
  };

  var _cosmeticMeta = {
    avatar: { totalKnown: 2872, slots: ["투구", "머리", "몸", "다리", "효과"], sources: [] },
    ext_weapon: { totalKnown: 424, weaponTypes: [], characters: [] },
    hair: { totalKnown: 245, sources: [], kinds: ["공용", "전용"], characters: [] },
    ext_costume: { totalKnown: 0, characters: [], sources: [] }
  };

  var _state = {
    activeSubTab: "equipment",
    equipViewMode: "table",
    equipPage: 1,
    equipPageSize: 20,
    abilityViewMode: "table",
    useMaxStats: true,
    statDisplayMode: "both", // "base" | "max" | "both"
    compareIds: [],
    detailItemId: null,
    equipFilters: { search: "", slot: "전체", tier: "전체", attackType: "전체", onlyMyJob: false, strictStyle: true },
    abilityFilters: { search: "", group: "전체" },
    optionFilters: { search: "", slot: "전체", grade: "전체" },
    appearanceSearch: { avatar: "", ext_weapon: "", ext_costume: "", hair: "" },
    cosmetics: {
      viewMode: "list",
      page: 1,
      pageSize: 60,
      avatar: { search: "", slot: "전체", source: "전체", onlyNew: false, showHidden: false },
      ext_weapon: { search: "", weaponType: "전체", character: "전체", source: "전체", onlyNew: false, showHidden: false },
      hair: { search: "", source: "전체", kind: "전체", character: "전체", onlyNew: false, showHidden: false },
      ext_costume: { search: "", character: "전체", source: "전체", onlyNew: false, showHidden: false }
    }
  };

  var COSMETIC_TABS = ["avatar", "ext_weapon", "ext_costume", "hair"];
  var _cosLoaded = false;
  var _cosLoading = false;
  var _cosLoadError = "";
  var _cosLoadPromise = null;

  function isCosmeticTab(tabKey) {
    return COSMETIC_TABS.indexOf(tabKey) >= 0;
  }

  function isHttpEnv() {
    try {
      return Boolean(global.location && /^https?:$/i.test(String(global.location.protocol || "")));
    } catch (_) {
      return false;
    }
  }

  function hasCosmeticsPayload(cos) {
    if (!cos || typeof cos !== "object") return false;
    return COSMETIC_TABS.some(function (k) { return Array.isArray(cos[k]); });
  }

  function applyCosmeticsPayload(cos) {
    if (!cos || typeof cos !== "object") return false;
    _data.avatar = Array.isArray(cos.avatar) ? cos.avatar.slice() : [];
    _data.ext_weapon = Array.isArray(cos.ext_weapon) ? cos.ext_weapon.slice() : [];
    _data.hair = Array.isArray(cos.hair) ? cos.hair.slice() : [];
    _data.ext_costume = Array.isArray(cos.ext_costume) ? cos.ext_costume.slice() : [];
    if (cos.meta && typeof cos.meta === "object") {
      _cosmeticMeta = Object.assign({}, _cosmeticMeta, cos.meta);
    }
    _cosLoaded = true;
    _cosLoading = false;
    _cosLoadError = "";
    return true;
  }

  function setCosmeticsData(cos) {
    var ok = applyCosmeticsPayload(cos);
    if (ok) {
      _state.cosmetics.page = 1;
      if (isCosmeticTab(_state.activeSubTab)) render();
    }
    return ok;
  }

  function ensureCosmeticsLoaded() {
    if (_cosLoaded) {
      return typeof Promise === "function" ? Promise.resolve(true) : true;
    }
    if (_cosLoading && _cosLoadPromise) {
      return _cosLoadPromise;
    }
    var fbCos = global.TW_FALLBACK_DATA && global.TW_FALLBACK_DATA.cosmetics;
    if (!isHttpEnv() || typeof global.fetch !== "function") {
      if (hasCosmeticsPayload(fbCos)) {
        applyCosmeticsPayload(fbCos);
        return typeof Promise === "function" ? Promise.resolve(true) : true;
      }
      _cosLoadError = "외형 데이터 파일을 찾을 수 없습니다.";
      return typeof Promise === "function" ? Promise.resolve(false) : false;
    }
    _cosLoading = true;
    _cosLoadError = "";
    _cosLoadPromise = global.fetch("./data/cosmetics.json", { cache: "no-cache" })
      .then(function (res) {
        if (!res.ok) throw new Error("HTTP " + res.status);
        return res.json();
      })
      .then(function (parsed) {
        if (!hasCosmeticsPayload(parsed)) throw new Error("유효하지 않은 cosmetics.json 형식");
        applyCosmeticsPayload(parsed);
        _cosLoadPromise = null;
        if (isCosmeticTab(_state.activeSubTab)) render();
        return true;
      })
      .catch(function (err) {
        _cosLoading = false;
        _cosLoadPromise = null;
        if (hasCosmeticsPayload(fbCos)) {
          applyCosmeticsPayload(fbCos);
          if (isCosmeticTab(_state.activeSubTab)) render();
          return true;
        }
        _cosLoadError = (err && err.message) ? err.message : "외형 카탈로그 로드 실패";
        if (isCosmeticTab(_state.activeSubTab)) render();
        return false;
      });
    return _cosLoadPromise;
  }

  var _bound = false;

  function esc(str) {
    if (global.TWGraph && global.TWGraph.escapeHtml) return global.TWGraph.escapeHtml(str);
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function $(id) {
    return document.getElementById(id);
  }

  function safeIconPath(icon) {
    if (!icon || typeof icon !== "string") return "";
    if (global.TWAsset && typeof global.TWAsset.resolveImageUrl === "function") {
      return global.TWAsset.resolveImageUrl(icon);
    }
    var trimmed = icon.trim().replace(/^\/+/, "");
    if (trimmed.indexOf("..") >= 0 || /^https?:/i.test(trimmed) || /^javascript:/i.test(trimmed)) return "";
    return "./assets/images/" + trimmed.split("/").map(encodeURIComponent).join("/");
  }

  var TIER_CLASS_MAP = {
    "세크리드": "secris",
    "세크리스": "secris",
    "이클립스": "eclipse",
    "어비스": "abyss",
    "아퀼루스": "aquilus",
    "칼라그": "pita",
    "아카드": "pita",
    "인퍼널": "kingdom",
    "피타": "pita",
    "왕국/공화국": "kingdom",
    "효과": "artifact",
    "아티팩트": "artifact",
    "이벤트/지원": "event",
    "베베정령": "bebe"
  };

  var SLOT_STAT_PRIORITY = {
    "무기": ["찌르기", "베기", "마법공격", "명중", "크리티컬"],
    "갑옷": ["물리방어", "마법방어", "회피", "명중"],
    "손목": ["물리방어", "마법방어", "찌르기", "베기", "명중", "크리티컬"],
    "투구": ["찌르기", "마법방어", "명중", "크리티컬", "물리방어"],
    "머리": ["찌르기", "마법방어", "명중", "크리티컬", "민첩"],
    "몸": ["찌르기", "마법방어", "명중", "크리티컬", "회피"],
    "손": ["명중", "크리티컬", "찌르기", "물리방어"],
    "다리": ["민첩", "회피", "명중", "마법방어"],
    "효과": ["찌르기", "베기", "마법공격", "마법방어"],
    "아티팩트": ["마법방어", "찌르기", "명중", "크리티컬"]
  };

  var PASTEL_PILL_CLASSES = ["pastel-sky", "pastel-peach", "pastel-mint", "pastel-lavender"];

  function getTierClass(tier) {
    return TIER_CLASS_MAP[tier] || "default";
  }

  function pickSummaryStats(item, useMax) {
    var order = SLOT_STAT_PRIORITY[item.slot] || STAT_KEYS;
    var picked = [];
    for (var i = 0; i < order.length && picked.length < 3; i++) {
      var k = order[i];
      var st = resolveItemStat(item, k, useMax);
      if (st.display > 0 || st.base > 0) {
        picked.push({ key: k, stat: st });
      }
    }
    if (picked.length < 3) {
      for (var j = 0; j < STAT_KEYS.length && picked.length < 3; j++) {
        var key2 = STAT_KEYS[j];
        var exists = picked.some(function (p) { return p.key === key2; });
        if (exists) continue;
        var st2 = resolveItemStat(item, key2, useMax);
        if (st2.display > 0 || st2.base > 0) {
          picked.push({ key: key2, stat: st2 });
        }
      }
    }
    return picked;
  }

  function renderIconHtml(icon, slot, name, cls) {
    var src = safeIconPath(icon);
    var wrapperCls = cls || "item-icon-box";
    var svgSize = wrapperCls.indexOf("lg") >= 0 ? 44 : (wrapperCls.indexOf("sm") >= 0 ? 22 : (wrapperCls.indexOf("circle") >= 0 ? 46 : 30));
    var svgHtml = global.TWIcons
      ? global.TWIcons.getSlotIcon(slot, svgSize)
      : (SLOT_EMBLEMS[slot] || "◇");

    if (!src) {
      return '<div class="' + wrapperCls + ' is-fallback" aria-hidden="true"><span class="slot-emblem">' + svgHtml + "</span></div>";
    }
    return (
      '<div class="' + wrapperCls + '">' +
      '<img src="' + esc(src) + '" alt="' + esc(name || slot) + '" class="item-img" loading="lazy" decoding="async" />' +
      '<span class="slot-emblem fallback-emblem" aria-hidden="true">' + svgHtml + "</span>" +
      "</div>"
    );
  }

  function isIsoletSubSword(item) {
    if (!item) return false;
    return Boolean(item.isSubWeapon || (item.optionSlot === "손목" && item.slot === "무기"));
  }

  /**
   * Unambiguous stat resolver handling BOTH:
   *  - maxStats[key]: absolute stat cap from live HTML (limit)
   *  - enchantLimit[key]: additive delta (with guard against legacy absolute cap double-addition)
   */
  function resolveItemStat(item, statKey, useMax) {
    var base = (item && item.baseStats && Number(item.baseStats[statKey])) || 0;
    if (item && item.fixedSpec) {
      return { base: base, cap: base, delta: 0, hasExplicitLimit: base > 0, isAnomaly: false, isUnverified: false, display: base };
    }
    var isUnverified = Boolean(item && Array.isArray(item.unverifiedMaxStats) && item.unverifiedMaxStats.indexOf(statKey) >= 0);
    var cap = base;
    var delta = 0;
    var hasExplicitLimit = false;
    var isAnomaly = false;

    if (item && item.maxStats && item.maxStats[statKey] != null) {
      var rawCap = Number(item.maxStats[statKey]);
      if (Number.isFinite(rawCap)) {
        hasExplicitLimit = true;
        if (base > 0 && rawCap < base) isAnomaly = true;
        cap = Math.max(base, rawCap);
        delta = cap - base;
      }
    } else if (item && item.enchantLimit && item.enchantLimit[statKey] != null) {
      var rawVal = Number(item.enchantLimit[statKey]);
      if (Number.isFinite(rawVal)) {
        hasExplicitLimit = true;
        if (base > 0 && rawVal >= base) {
          // Guard: legacy extract_tw.py stored absolute cap inside enchantLimit
          cap = rawVal;
          delta = cap - base;
        } else {
          delta = Math.max(0, rawVal);
          cap = base + delta;
        }
      }
    }

    return {
      base: base,
      cap: cap,
      delta: delta,
      hasExplicitLimit: hasExplicitLimit,
      isAnomaly: isAnomaly,
      isUnverified: !hasExplicitLimit && isUnverified,
      display: (useMax && hasExplicitLimit) ? cap : base
    };
  }

  function getItemLimitBadge(item) {
    if (!item) {
      return { key: "unverified", label: "미확인", cls: "limit-badge-unverified", tooltip: "정보 없음" };
    }
    if (item.fixedSpec === true || item.isEvent === true) {
      var tip = item.isTimeLimited
        ? "지급 시 한계치 고정 · 기간제 · 진화/전이 불가"
        : "지급 시 한계치 고정 · 진화/전이 불가";
      return { key: "fixed", label: "고정 한계작", cls: "limit-badge-fixed", tooltip: tip };
    }
    var unv = Array.isArray(item.unverifiedMaxStats) ? item.unverifiedMaxStats : [];
    var hasMissing = unv.length > 0;
    if (!hasMissing && item.baseStats) {
      for (var i = 0; i < STAT_KEYS.length; i++) {
        var sk = STAT_KEYS[i];
        var bv = Number(item.baseStats[sk]) || 0;
        if (bv > 0 && (!item.maxStats || item.maxStats[sk] == null)) {
          hasMissing = true;
          break;
        }
      }
    }
    if (hasMissing) {
      return { key: "unverified", label: "한계치 미확인", cls: "limit-badge-unverified", tooltip: "공식 표 미공개 스탯 포함 — 인게임 대조 필요" };
    }
    return { key: "all_max", label: "한계작 지원", cls: "limit-badge-all", tooltip: "한계치(MAX) 수치 검증 완료" };
  }

  function evaluateItemLimitCheck(item, statKey, rawVal) {
    if (!item || !statKey) {
      return { status: "empty", cls: "is-empty", icon: "", message: "스탯과 인게임 수치를 입력하세요." };
    }
    var trimmed = String(rawVal == null ? "" : rawVal).trim();
    if (trimmed === "") {
      return { status: "empty", cls: "is-empty", icon: "", message: "매물 스탯 수치를 입력하면 즉시 판별합니다." };
    }
    var val = Number(trimmed);
    if (!Number.isFinite(val)) {
      return { status: "empty", cls: "is-empty", icon: "⚠", message: "유효한 숫자를 입력하세요." };
    }
    var st = resolveItemStat(item, statKey, true);
    if (st.isUnverified || (!st.hasExplicitLimit && !item.fixedSpec && !item.isEvent)) {
      return {
        status: "unverified",
        cls: "is-unverified",
        icon: "",
        message: "공식 한계치 미공개 — 인게임 확인 필요"
      };
    }
    var maxVal = st.cap;
    if (val === maxVal) {
      return {
        status: "max",
        cls: "is-max",
        icon: "",
        maxVal: maxVal,
        diff: 0,
        message: "한계작 완료! (" + statKey + " " + val + " / 한계치 " + maxVal + ")"
      };
    }
    if (val < maxVal) {
      var lack = Math.round(maxVal - val);
      return {
        status: "under",
        cls: "is-under",
        icon: "",
        maxVal: maxVal,
        diff: -lack,
        message: "한계 미달 (-" + lack + " 부족 · 한계치 " + maxVal + ")"
      };
    }
    var over = Math.round(val - maxVal);
    return {
      status: "over",
      cls: "is-over",
      icon: "",
      maxVal: maxVal,
      diff: over,
      message: "한계치(" + maxVal + ")보다 +" + over + " 높음 — 어빌리티(+" + over + ")가 합산된 인게임 표기인지 확인하세요"
    };
  }

  function setStatDisplayMode(mode) {
    var m = (mode === "base" || mode === "max" || mode === "both") ? mode : "both";
    _state.statDisplayMode = m;
    _state.useMaxStats = (m !== "base");
    return m;
  }

  function getStatDisplayMode() {
    return _state.statDisplayMode || "both";
  }

  function getItemById(id) {
    for (var i = 0; i < _data.equipment.length; i++) {
      if (_data.equipment[i].id === id) return _data.equipment[i];
    }
    return null;
  }

  function parseMaxNum(txt) {
    var cleaned = String(txt || "").replace(/\([^)]*\)/g, "");
    var m = cleaned.match(/\d+/g);
    return m && m.length ? Number(m[m.length - 1]) : 0;
  }

  function mapToMajorSlot(rawSlot, subType) {
    var s = String(rawSlot || "").trim();
    if (SLOTS.indexOf(s) > 0) return s;
    if (SUBTYPE_TO_SLOT[s]) return SUBTYPE_TO_SLOT[s];
    var st = String(subType || "").trim();
    if (SUBTYPE_TO_SLOT[st]) return SUBTYPE_TO_SLOT[st];
    return "무기";
  }

  function adaptRawEquipment(records) {
    return records.map(function (eq, idx) {
      if (eq.baseStats && (eq.maxStats || eq.enchantLimit || eq.slot)) {
        var subT = eq.subType || eq.slot || "기타";
        var majorSlot = mapToMajorSlot(eq.slot, subT);
        var isSub = Boolean(eq.isSubWeapon || String(subT).toLowerCase().indexOf("(sub)") >= 0 || String(eq.name || "").toLowerCase().indexOf("(sub)") >= 0);
        var tierNorm = eq.tier === "세크리스" ? "세크리드" : (eq.tier || "기타");
        return {
          id: eq.id || "imp_item_" + (idx + 1),
          name: eq.name || "이름 없음",
          slot: majorSlot,
          subType: subT,
          optionSlot: eq.optionSlot || (isSub ? "손목" : majorSlot),
          isSubWeapon: isSub,
          tier: tierNorm,
          attackType: eq.attackType || "공통",
          level: Number(eq.level) || 310,
          wear: eq.wear || ("Lv " + (eq.level || 310)),
          icon: eq.icon || eq.image || "",
          isNew: Boolean(eq.isNew),
          baseStats: eq.baseStats || {},
          maxStats: eq.maxStats || undefined,
          unverifiedMaxStats: Array.isArray(eq.unverifiedMaxStats) ? eq.unverifiedMaxStats : undefined,
          enchantLimit: eq.enchantLimit || undefined,
          statRanges: eq.statRanges || undefined,
          recommendedOptions: Array.isArray(eq.recommendedOptions) ? eq.recommendedOptions : [],
          recommendedAbilities: Array.isArray(eq.recommendedAbilities) ? eq.recommendedAbilities : [],
          sourceQuestIds: Array.isArray(eq.sourceQuestIds) ? eq.sourceQuestIds : [],
          note: eq.note || ""
        };
      }
      // Raw extract_tw.py equipment.json adapter
      var baseStats = {};
      var maxStats = {};
      var statRanges = {};
      if (eq.stats && typeof eq.stats === "object") {
        STAT_KEYS.forEach(function (k) {
          var st = eq.stats[k];
          if (!st) return;
          var b = Number(st.max) || parseMaxNum(st.range);
          var l = Number(st.limit) || parseMaxNum(st.limit);
          if (st.range && st.range !== "-") statRanges[k] = String(st.range);
          if (b > 0) baseStats[k] = b;
          if (l > 0) maxStats[k] = l;
        });
      }
      var subType = eq.subType || eq.type || "";
      var isSub2 = subType.toLowerCase().indexOf("(sub)") >= 0 || String(eq.name || "").toLowerCase().indexOf("(sub)") >= 0;
      var slot = mapToMajorSlot(eq.slot, subType);
      return {
        id: "raw_eq_" + (idx + 1),
        name: eq.name || "이름 없음",
        slot: slot,
        subType: subType || slot,
        optionSlot: isSub2 ? "손목" : slot,
        isSubWeapon: isSub2,
        tier: eq.tier === "세크리스" ? "세크리드" : (eq.tier || "기타"),
        attackType: eq.attackType || "공통",
        level: Number(eq.level) || parseMaxNum(eq.wear) || 310,
        wear: eq.wear || "",
        isNew: Boolean(eq.isNew),
        icon: eq.icon || "",
        baseStats: baseStats,
        maxStats: maxStats,
        statRanges: statRanges,
        recommendedOptions: [],
        recommendedAbilities: [],
        sourceQuestIds: [],
        note: eq.wear || ""
      };
    });
  }

  function getActiveCharContext() {
    if (!global.TWState || !global.TWState.getActiveProfile) return { job: "미지정", style: "" };
    var prof = global.TWState.getActiveProfile();
    if (!prof || !prof.job || prof.job === "미지정") return { job: "미지정", style: "" };
    var rawSt = prof.attackStyle || prof.calcType || "";
    var specObj = (global.TWCharRules && typeof global.TWCharRules.resolveSpec === "function")
      ? global.TWCharRules.resolveSpec(prof.job, prof.buildSpec, rawSt)
      : null;
    var st = specObj ? specObj.calcType : (global.TWCharRules ? global.TWCharRules.resolveStyle(prof.job, rawSt) : rawSt);
    return { job: prof.job, style: st, buildSpec: specObj ? specObj.id : (prof.buildSpec || "") };
  }

  function getFilteredEquipment() {
    var f = _state.equipFilters;
    var q = f.search.trim().toLowerCase();
    var ctx = f.onlyMyJob ? getActiveCharContext() : null;
    return _data.equipment.filter(function (item) {
      if (f.slot !== "전체" && item.slot !== f.slot) return false;
      if (f.tier !== "전체" && item.tier !== f.tier) return false;
      if (f.attackType !== "전체" && item.attackType !== f.attackType) return false;
      if (f.onlyMyJob && ctx && ctx.job !== "미지정" && global.TWCharRules) {
        if (!global.TWCharRules.canEquipItem(item, ctx.job, ctx.style, { strictStyle: f.strictStyle })) return false;
      }
      if (q) {
        var hay = [
          item.name,
          item.slot,
          item.subType,
          item.tier,
          item.attackType,
          item.note,
          (item.recommendedOptions || []).join(" "),
          (item.recommendedAbilities || []).join(" ")
        ].join(" ").toLowerCase();
        if (hay.indexOf(q) < 0) return false;
      }
      return true;
    });
  }

  function buildPaginationHtml(page, totalPages) {
    if (totalPages <= 1) return "";
    var pages = [];
    for (var i = 1; i <= totalPages; i++) {
      if (i === 1 || i === totalPages || Math.abs(i - page) <= 2) {
        pages.push(i);
      } else if (pages[pages.length - 1] !== "...") {
        pages.push("...");
      }
    }
    var btns = pages.map(function (p) {
      if (p === "...") return '<span class="db-page-ellipsis">…</span>';
      return '<button type="button" class="db-page-btn' + (p === page ? " is-active" : "") + '" data-action="equip-page" data-page="' + p + '"' + (p === page ? ' aria-current="page"' : "") + ">" + p + "</button>";
    }).join("");
    return (
      '<nav class="db-pagination" aria-label="장비 DB 페이지 이동">' +
      '<button type="button" class="db-page-btn" data-action="equip-page" data-page="' + Math.max(1, page - 1) + '"' + (page <= 1 ? " disabled" : "") + ">이전</button>" +
      btns +
      '<button type="button" class="db-page-btn" data-action="equip-page" data-page="' + Math.min(totalPages, page + 1) + '"' + (page >= totalPages ? " disabled" : "") + ">다음</button>" +
      "</nav>"
    );
  }

  function buildEquipmentBody() {
    var items = getFilteredEquipment();
    var statMode = getStatDisplayMode();
    var useMax = statMode !== "base";
    var mode = _state.equipViewMode === "card" ? "card" : "table";
    var pageSize = Number(_state.equipPageSize) || 0;
    var totalPages = pageSize > 0 ? Math.max(1, Math.ceil(items.length / pageSize)) : 1;
    if (_state.equipPage > totalPages) _state.equipPage = totalPages;
    if (_state.equipPage < 1) _state.equipPage = 1;
    var pageItems = pageSize > 0
      ? items.slice((_state.equipPage - 1) * pageSize, _state.equipPage * pageSize)
      : items;

    var starSvg = global.TWIcons ? global.TWIcons.starIcon(11) : "★";
    var bodyHtml = "";

    if (items.length === 0) {
      bodyHtml = '<div class="items-empty">조건에 맞는 장비가 없습니다. 필터를 조정하거나 로컬 JSON을 불러오세요.</div>';
    } else if (mode === "table") {
      var headStats = STAT_KEYS.map(function (k) {
        return '<th class="eq-stat-th">' + esc(STAT_SHORT[k]) + "</th>";
      }).join("");

      var rowsHtml = pageItems.map(function (item) {
        var isCompared = _state.compareIds.indexOf(item.id) >= 0;
        var isEquipped = Boolean(_callbacks.isItemEquipped(item.id));
        var subRule = isIsoletSubSword(item);
        var tierCls = getTierClass(item.tier);
        var statCells = STAT_KEYS.map(function (k) {
          var st = resolveItemStat(item, k, useMax);
          var rawRange = (item.statRanges && item.statRanges[k]) ? String(item.statRanges[k]) : (st.base > 0 ? String(st.base) : "-");
          var hasLimit = st.hasExplicitLimit;
          var isMissingLimit = st.base > 0 && !st.hasExplicitLimit;
          var isZero = rawRange === "-" && !hasLimit;
          var cls = "eq-stat-cell" + (isZero ? " is-zero" : "") + (useMax && hasLimit ? " is-max-on" : "") + (st.isAnomaly ? " is-anomaly" : "");
          if (statMode === "both" && st.base > 0) {
            if (item.fixedSpec === true || item.isEvent === true) {
              return '<td class="' + cls + ' stat-dual-cell"><span class="eq-stat-range">' + st.cap + '</span><span class="eq-stat-limit is-fixed">고정 MAX</span></td>';
            }
            if (hasLimit && st.delta > 0) {
              return '<td class="' + cls + ' stat-dual-cell"><span class="eq-stat-range">' + st.base + " → " + st.cap + '</span><span class="stat-max-delta">MAX +' + st.delta + "</span></td>";
            }
            if (isMissingLimit) {
              return '<td class="' + cls + ' stat-dual-cell"><span class="eq-stat-range">' + st.base + '</span><span class="eq-stat-limit is-missing" title="한계치 미확인 (인게임 대조 필요)">— (미확인)</span></td>';
            }
            return '<td class="' + cls + ' stat-dual-cell"><span class="eq-stat-range">' + st.base + "</span></td>";
          }
          if (statMode === "max" && hasLimit) {
            return '<td class="' + cls + '"><span class="eq-stat-range"><strong>' + st.cap + "</strong></span>" + (st.delta > 0 ? '<span class="stat-max-delta">+' + st.delta + "</span>" : "") + "</td>";
          }
          var limitHtml = hasLimit
            ? '<span class="eq-stat-limit">' + st.cap + "</span>"
            : (isMissingLimit ? '<span class="eq-stat-limit is-missing" title="한계치 미확인 (인게임 대조 필요)">— (미확인)</span>' : "");
          return (
            '<td class="' + cls + '">' +
            '<span class="eq-stat-range">' + esc(rawRange) + "</span>" +
            limitHtml +
            "</td>"
          );
        }).join("");
        var limBadge = getItemLimitBadge(item);

        return (
          '<tr class="equip-db-row' + (isCompared ? " is-compared" : "") + (isEquipped ? " is-equipped" : "") + '" data-action="open-item" data-id="' + esc(item.id) + '">' +
          '<td class="equip-info-cell">' +
          '<div class="equip-info-wrap">' +
          renderIconHtml(item.icon, item.slot, item.name, "item-icon-sm") +
          '<div class="equip-name-stack">' +
          '<strong>' + esc(item.name) + (item.defaultEnhance > 0 ? (' <span class="db-enh-badge">+' + item.defaultEnhance + '강</span>') : "") + (item.specialEffect ? (' <span class="db-eff-badge">' + esc(item.specialEffect) + '</span>') : "") + (item.isNew ? ' <span class="db-new-badge">NEW</span>' : "") + ' <span class="limit-badge ' + limBadge.cls + '" title="' + esc(limBadge.tooltip) + '">' + esc(limBadge.label) + "</span></strong>" +
          '<small><span class="tier-dot tier-' + tierCls + '"></span>' + esc(item.subType || item.slot) + " · " + esc(item.tier) + (subRule ? ' <span class="isolet-mini-tag">서브검→손목</span>' : "") + "</small>" +
          "</div>" +
          "</div>" +
          "</td>" +
          '<td class="equip-wear-cell">' + esc(item.wear || ("Lv " + item.level)) + "</td>" +
          statCells +
          '<td class="equip-act-cell">' +
          '<label class="compare-check-wrap" title="비교 목록에 추가 (최대 3개)">' +
          '<input type="checkbox" class="compare-check" data-action="toggle-compare" data-id="' + esc(item.id) + '"' + (isCompared ? " checked" : "") + ' aria-label="' + esc(item.name) + ' 비교 선택" />' +
          '<span class="compare-check-label">비교</span>' +
          "</label>" +
          '<button type="button" class="btn-equip-card btn-equip-mini' + (isEquipped ? " is-equipped" : "") + '" data-action="equip-item" data-id="' + esc(item.id) + '" aria-pressed="' + String(isEquipped) + '">' +
          (isEquipped ? "장착 중" : "장착") +
          "</button>" +
          "</td>" +
          "</tr>"
        );
      }).join("");

      bodyHtml =
        '<div class="equip-db-table-wrap" tabindex="0" role="region" aria-label="장비 표">' +
        '<table class="equip-db-table">' +
        '<thead><tr><th class="equip-info-th">장비</th><th class="equip-wear-th">착용</th>' + headStats + '<th class="equip-act-th">관리</th></tr></thead>' +
        "<tbody>" + rowsHtml + "</tbody>" +
        "</table>" +
        "</div>";
    } else {
      bodyHtml = '<div class="equip-grid">' + pageItems.map(function (item) {
        var isCompared = _state.compareIds.indexOf(item.id) >= 0;
        var isEquipped = Boolean(_callbacks.isItemEquipped(item.id));
        var subRule = isIsoletSubSword(item);
        var tierCls = getTierClass(item.tier);
        var summaryStats = pickSummaryStats(item, useMax);
        var statPills = summaryStats.map(function (entry, idx) {
          var st = entry.stat;
          var pillHue = PASTEL_PILL_CLASSES[idx % PASTEL_PILL_CLASSES.length];
          if (statMode === "both" && st.hasExplicitLimit && st.delta > 0) {
            return '<span class="stat-chip ' + pillHue + '"><span class="stat-k">' + esc(STAT_SHORT[entry.key]) + '</span><strong>' + st.base + "→" + st.cap + '</strong><em class="stat-delta">MAX +' + st.delta + "</em></span>";
          }
          if (statMode === "both" && st.isUnverified) {
            return '<span class="stat-chip ' + pillHue + '"><span class="stat-k">' + esc(STAT_SHORT[entry.key]) + '</span><strong>' + st.base + '</strong><em class="eq-stat-limit is-missing">— (미확인)</em></span>';
          }
          var deltaHtml = useMax && st.hasExplicitLimit && st.delta > 0 ? '<em class="stat-delta">+' + st.delta + "</em>" : "";
          return '<span class="stat-chip ' + pillHue + '"><span class="stat-k">' + esc(STAT_SHORT[entry.key]) + '</span><strong>' + st.display + "</strong>" + deltaHtml + "</span>";
        }).join("");
        var cardLimBadge = getItemLimitBadge(item);

        return (
          '<article class="equip-card tier-border-' + tierCls + (isCompared ? " is-compared" : "") + (isEquipped ? " is-equipped" : "") + '" data-action="open-item" data-id="' + esc(item.id) + '" tabindex="0" role="button">' +
          '<div class="equip-card-top-bar">' +
          '<span class="tier-ribbon tier-' + tierCls + '">' + starSvg + '<span>' + esc(item.tier) + "</span></span>" +
          '<label class="compare-check-wrap" title="비교 목록에 추가 (최대 3개)">' +
          '<input type="checkbox" class="compare-check" data-action="toggle-compare" data-id="' + esc(item.id) + '"' + (isCompared ? " checked" : "") + ' aria-label="' + esc(item.name) + ' 비교 선택" />' +
          '<span class="compare-check-label">비교</span>' +
          "</label>" +
          "</div>" +
          '<div class="equip-card-center">' +
          renderIconHtml(item.icon, item.slot, item.name, "item-icon-circle tier-circle-" + tierCls) +
          '<h3 class="equip-card-title">' + esc(item.name) + (item.defaultEnhance > 0 ? (' <span class="db-enh-badge">+' + item.defaultEnhance + '강</span>') : "") + "</h3>" +
          (item.specialEffect ? ('<div class="db-eff-line">' + esc(item.specialEffect) + '</div>') : "") +
              '<div class="equip-wear-line">' + esc(item.wear || ("Lv " + item.level)) + " · " + esc(item.slot) + (item.attackType && item.attackType !== "공통" ? " · " + esc(item.attackType) : "") + "</div>" +
          '<div class="limit-badge ' + cardLimBadge.cls + '" title="' + esc(cardLimBadge.tooltip) + '">' + esc(cardLimBadge.label) + "</div>" +
              (subRule ? '<div class="isolet-badge">예외 · 이솔렛 서브검 (손목 부가옵션 적용)</div>' : "") +
          "</div>" +
          '<div class="stat-chip-grid is-centered">' + statPills + "</div>" +
          '<div class="equip-card-footer">' +
          '<span class="equip-card-hint">상세 · 부가옵션</span>' +
          '<button type="button" class="btn-equip-card' + (isEquipped ? " is-equipped" : "") + '" data-action="equip-item" data-id="' + esc(item.id) + '" aria-pressed="' + String(isEquipped) + '">' +
          (isEquipped ? "장착 중" : "장착") +
          "</button>" +
          "</div>" +
          "</article>"
        );
      }).join("") + "</div>";
    }

    return {
      html: bodyHtml + buildPaginationHtml(_state.equipPage, totalPages),
      countHtml: "<strong>" + items.length + "</strong> / " + _data.equipment.length + "건"
    };
  }

  function renderEquipmentView(ws) {
    var f = _state.equipFilters;
    var statMode = getStatDisplayMode();
    var mode = _state.equipViewMode === "card" ? "card" : "table";
    var segToggleHtml =
      '<div class="view-mode-toggle items-stat-seg" role="group" aria-label="스탯 표시 모드">' +
        '<button type="button" class="view-mode-btn' + (statMode === "base" ? " is-active" : "") + '" data-action="set-stat-mode" data-mode="base" aria-pressed="' + String(statMode === "base") + '">기본 최대</button>' +
        '<button type="button" class="view-mode-btn' + (statMode === "max" ? " is-active" : "") + '" data-action="set-stat-mode" data-mode="max" aria-pressed="' + String(statMode === "max") + '">한계작(고정 MAX)</button>' +
        '<button type="button" class="view-mode-btn' + (statMode === "both" ? " is-active" : "") + '" data-action="set-stat-mode" data-mode="both" aria-pressed="' + String(statMode === "both") + '">기본 → 한계</button>' +
      "</div>";
    var pageSize = Number(_state.equipPageSize) || 0;
    var body = buildEquipmentBody();

    var slotChips = SLOTS.map(function (s) {
      return '<button type="button" class="chip' + (f.slot === s ? " active" : "") + '" data-action="filter-slot" data-slot="' + esc(s) + '">' + esc(s) + "</button>";
    }).join("");

    var tierOpts = TIERS.map(function (t) {
      return '<option value="' + esc(t) + '"' + (f.tier === t ? " selected" : "") + ">" + (t === "전체" ? "전체 티어" : esc(t)) + "</option>";
    }).join("");

    var atkOpts = ATTACK_TYPES.map(function (a) {
      return '<option value="' + esc(a) + '"' + (f.attackType === a ? " selected" : "") + ">" + (a === "전체" ? "전체 계열" : esc(a)) + "</option>";
    }).join("");

    var sizeOpts = [
      { val: 20, label: "20개씩" },
      { val: 50, label: "50개씩" },
      { val: 0, label: "전체 보기" }
    ].map(function (o) {
      return '<option value="' + o.val + '"' + (pageSize === o.val ? " selected" : "") + ">" + o.label + "</option>";
    }).join("");

    var eqCount = _callbacks.getEquippedCount();
    var charCtx = getActiveCharContext();
    var hasChar = charCtx.job !== "미지정";
    var jobBtnLabel = hasChar
      ? ("내 캐릭터만 (" + charCtx.job + (charCtx.style && global.TWCharRules ? "·" + (global.TWCharRules.getSpecShortLabel ? global.TWCharRules.getSpecShortLabel(charCtx.job, charCtx.buildSpec, charCtx.style) : global.TWCharRules.getStyleMeta(charCtx.style).shortLabel) : "") + ")")
      : "내 캐릭터만 (미지정)";
    var jobFilterHtml =
      '<button type="button" class="toggle-pill' + (f.onlyMyJob ? " active" : "") + '" data-action="toggle-my-job"' + (!hasChar ? ' title="상단 캐릭터 관리에서 캐릭터를 먼저 선택하세요"' : "") + ">" + esc(jobBtnLabel) + "</button>" +
      (f.onlyMyJob && hasChar ? '<button type="button" class="toggle-pill' + (f.strictStyle ? " active" : "") + '" data-action="toggle-strict-style" title="선택한 공격 계열의 전용 무기·손목·갑옷·아티팩트만 표시">계열 엄격</button>' : "");
    ws.innerHTML =
      '<div class="items-toolbar">' +
      '<div class="items-toolbar-row">' +
      '<div class="search-wrap">' +
      '<input type="text" id="itemSearchInput" class="search-input" value="' + esc(f.search) + '" placeholder="장비명, 옵션, 어빌리티 검색" aria-label="장비 검색" />' +
      '<span class="search-kbd" aria-hidden="true">^K</span>' +
      "</div>" +
      '<select id="itemTierFilter" class="cycle-select" aria-label="티어 필터">' + tierOpts + "</select>" +
      '<select id="itemAtkFilter" class="cycle-select" aria-label="계열 필터">' + atkOpts + "</select>" +
      '<select id="itemPageSizeSelect" class="cycle-select" aria-label="페이지당 표시 수">' + sizeOpts + "</select>" +
      '<div class="view-mode-toggle" role="group" aria-label="보기 방식">' +
      '<button type="button" class="view-mode-btn' + (mode === "table" ? " is-active" : "") + '" data-action="set-equip-view" data-mode="table" aria-pressed="' + String(mode === "table") + '">표 보기</button>' +
      '<button type="button" class="view-mode-btn' + (mode === "card" ? " is-active" : "") + '" data-action="set-equip-view" data-mode="card" aria-pressed="' + String(mode === "card") + '">카드 보기</button>' +
      "</div>" +
      segToggleHtml +
      '<div class="items-toolbar-right">' +
      '<button type="button" class="btn btn-sm btn-soft" data-action="open-calc">계산기 (' + eqCount + '/10)</button>' +
      '<span id="itemsResultCount" class="muted-note">' + body.countHtml + "</span>" +
      '<label class="btn btn-sm" for="itemDbImportInput" style="cursor:pointer;">JSON 불러오기</label>' +
      "</div>" +
      "</div>" +
      '<div class="cat-chips" role="group" aria-label="부위 필터">' + slotChips + jobFilterHtml + "</div>" +
      "</div>" +
      '<div class="items-scroll-area">' + body.html + "</div>";
  }

  function buildAbilityBody() {
    var f = _state.abilityFilters;
    var q = f.search.trim().toLowerCase();
    var mode = _state.abilityViewMode === "card" ? "card" : "table";
    var list = _data.ability.filter(function (ab) {
      if (f.group !== "전체" && ab.group !== f.group) return false;
      if (q) {
        var hay = [
          ab.name,
          ab.group,
          ab.slot,
          ab.subSlot,
          ab.note,
          (ab.baseEffects || []).join(" "),
          (ab.addEffects || []).join(" ")
        ].join(" ").toLowerCase();
        if (hay.indexOf(q) < 0) return false;
      }
      return true;
    });

    var bodyHtml = "";
    if (list.length === 0) {
      bodyHtml = '<div class="items-empty">조건에 맞는 어빌리티가 없습니다.</div>';
    } else if (mode === "table") {
      var rowsHtml = list.map(function (ab, idx) {
        var altCls = idx % 2 === 1 ? " is-alt" : "";
        var slotLabel = ab.subSlot || ab.slot || "";
        var baseChips = (ab.baseEffects || []).map(function (e) { return '<span class="effect-chip is-base">' + esc(e) + "</span>"; }).join("");
        var addChips = (ab.addEffects || []).map(function (e) { return '<span class="effect-chip">' + esc(e) + "</span>"; }).join("");
        return (
          '<tr class="ability-head-row' + altCls + '">' +
          '<td class="equip-info-cell" rowspan="2">' +
          '<div class="equip-info-wrap">' +
          renderIconHtml(ab.icon, "아티팩트", ab.name, "item-icon-sm") +
          '<div class="equip-name-stack">' +
          '<strong>' + esc(ab.name) + (ab.isNew ? ' <span class="db-new-badge">NEW</span>' : "") + "</strong>" +
          '<small>' + esc(ab.group || "기타") + (slotLabel ? " · " + esc(slotLabel) : "") + "</small>" +
          "</div>" +
          "</div>" +
          "</td>" +
          '<td class="ability-prob-cell"><span class="ability-kind-tag is-base">기본</span><em>' + esc(ab.baseProb || "고정") + "</em></td>" +
          '<td><div class="effect-chips">' + (baseChips || '<span class="muted-note">-</span>') + "</div></td>" +
          "</tr>" +
          '<tr class="ability-sub-row' + altCls + '">' +
          '<td class="ability-prob-cell"><span class="ability-kind-tag">추가</span><em>' + esc(ab.addProb || "-") + "</em></td>" +
          '<td><div class="effect-chips">' + (addChips || '<span class="muted-note">-</span>') + "</div></td>" +
          "</tr>"
        );
      }).join("");

      bodyHtml =
        '<div class="ability-db-table-wrap" tabindex="0" role="region" aria-label="어빌리티 표">' +
        '<table class="ability-db-table">' +
        '<thead><tr><th class="ability-name-th">어빌리티</th><th class="ability-prob-th">구분 · 확률</th><th>효과</th></tr></thead>' +
        "<tbody>" + rowsHtml + "</tbody>" +
        "</table>" +
        "</div>";
    } else {
      bodyHtml = '<div class="ability-grid">' + list.map(function (ab) {
        var slotLabel = ab.subSlot || ab.slot || "";
        var baseChips = (ab.baseEffects || []).map(function (e) { return '<span class="effect-chip is-base">' + esc(e) + "</span>"; }).join("");
        var addChips = (ab.addEffects || []).map(function (e) { return '<span class="effect-chip">' + esc(e) + "</span>"; }).join("");
        return (
          '<article class="ability-card">' +
          '<div class="ability-card-head">' +
          renderIconHtml(ab.icon, "아티팩트", ab.name, "item-icon-sm") +
          '<div>' +
          '<div class="equip-card-meta">' +
          '<span class="tier-pill">' + esc(ab.group || "기타") + "</span>" +
          (slotLabel ? '<span class="cat-tag">' + esc(slotLabel) + "</span>" : "") +
          "</div>" +
          '<h3 class="equip-card-title">' + esc(ab.name) + "</h3>" +
          "</div>" +
          "</div>" +
          '<div class="ability-row-block">' +
          '<div class="ability-row-label">기본 · ' + esc(ab.baseProb || "고정") + "</div>" +
          '<div class="effect-chips">' + (baseChips || '<span class="muted-note">-</span>') + "</div>" +
          "</div>" +
          '<div class="ability-row-block">' +
          '<div class="ability-row-label">추가 · ' + esc(ab.addProb || "-") + "</div>" +
          '<div class="effect-chips">' + (addChips || '<span class="muted-note">-</span>') + "</div>" +
          "</div>" +
          (ab.note ? '<div class="equip-card-note">' + esc(ab.note) + "</div>" : "") +
          "</article>"
        );
      }).join("") + "</div>";
    }

    return {
      html: bodyHtml,
      countHtml: "검색 결과 <strong>" + list.length + "</strong> / " + _data.ability.length + "건"
    };
  }

  function renderAbilityView(ws) {
    var f = _state.abilityFilters;
    var mode = _state.abilityViewMode === "card" ? "card" : "table";
    var body = buildAbilityBody();

    var groupChips = ABILITY_GROUPS.map(function (g) {
      return '<button type="button" class="chip' + (f.group === g ? " active" : "") + '" data-action="filter-ab-group" data-group="' + esc(g) + '">' + esc(g) + "</button>";
    }).join("");

    ws.innerHTML =
      '<div class="items-toolbar">' +
      '<div class="items-toolbar-row">' +
      '<div class="search-wrap">' +
      '<input type="text" id="itemSearchInput" class="search-input" value="' + esc(f.search) + '" placeholder="어빌리티명, 효과 검색" aria-label="어빌리티 검색" />' +
      '<span class="search-kbd" aria-hidden="true">^K</span>' +
      "</div>" +
      '<div class="view-mode-toggle" role="group" aria-label="어빌리티 보기 방식">' +
      '<button type="button" class="view-mode-btn' + (mode === "table" ? " is-active" : "") + '" data-action="set-ability-view" data-mode="table" aria-pressed="' + String(mode === "table") + '">표 보기</button>' +
      '<button type="button" class="view-mode-btn' + (mode === "card" ? " is-active" : "") + '" data-action="set-ability-view" data-mode="card" aria-pressed="' + String(mode === "card") + '">카드 보기</button>' +
      "</div>" +
      '<div class="items-toolbar-right">' +
      '<span id="itemsResultCount" class="muted-note">' + body.countHtml + "</span>" +
      '<label class="btn btn-sm" for="itemDbImportInput" style="cursor:pointer;">ability.json 불러오기</label>' +
      "</div>" +
      "</div>" +
      '<div class="cat-chips" role="group" aria-label="어빌리티 종류 필터">' + groupChips + "</div>" +
      "</div>" +
      '<div class="items-scroll-area">' + body.html + "</div>";
  }

  function buildOptionsBody() {
    var f = _state.optionFilters;
    var q = f.search.trim().toLowerCase();
    var list = _data.options.filter(function (opt) {
      if (f.slot !== "전체" && opt.slot !== f.slot) return false;
      if (f.grade !== "전체" && opt.grade !== f.grade) return false;
      if (q) {
        var hay = [opt.slot, opt.grade, opt.level, opt.text, opt.note, (opt.tags || []).join(" ")].join(" ").toLowerCase();
        if (hay.indexOf(q) < 0) return false;
      }
      return true;
    });

    var showIsoletTip = f.slot === "무기" || f.slot === "손목" || f.slot === "전체";
    var rowsHtml = list.length === 0
      ? '<tr><td colspan="5" class="table-empty">조건에 맞는 공식 부가옵션이 없습니다.</td></tr>'
      : list.map(function (opt) {
        var tags = (opt.tags || []).map(function (t) { return '<span class="opt-tag">' + esc(t) + "</span>"; }).join("");
        var catInfo = opt.category != null ? '<small class="muted-note">카테고리 #' + esc(opt.category) + "</small>" : "";
        return (
          "<tr>" +
          '<td><span class="cat-tag">' + esc(opt.slot) + "</span></td>" +
          '<td><span class="grade-badge grade-' + esc(String(opt.grade || "Normal").toLowerCase()) + '">' + esc(opt.grade) + "</span></td>" +
          '<td class="opt-level">' + esc(opt.level || "-") + (catInfo ? "<br />" + catInfo : "") + "</td>" +
          '<td class="opt-text">' + esc(opt.text) + (opt.note ? '<div class="opt-note">' + esc(opt.note) + "</div>" : "") + "</td>" +
          '<td><div class="effect-chips">' + tags + "</div></td>" +
          "</tr>"
        );
      }).join("");

    var noticeHtml =
      '<div class="isolet-callout">' +
      (showIsoletTip ? "<strong>예외 규칙:</strong> 이솔렛의 서브검은 무기 슬롯이지만 <strong>손목</strong> 부위 공식 부가옵션이 적용됩니다. · " : "") +
      "<strong>[2026.08.27 v9.20]</strong> <code>眞-아퀼루스</code> 장비는 부가옵션 전이가 불가합니다. · " +
      "<strong>전이 확률:</strong> 타깃과 옵션 카테고리가 겹치면 10%, 다르면 60%입니다." +
      "</div>";

    return {
      html:
        noticeHtml +
        '<div class="table-card" tabindex="0" role="region" aria-label="공식 부가옵션 표">' +
        '<table class="data-table">' +
        "<thead><tr><th>부위</th><th>등급</th><th>레벨</th><th>옵션 내용</th><th>태그</th></tr></thead>" +
        "<tbody>" + rowsHtml + "</tbody>" +
        "</table>" +
        "</div>",
      countHtml: "검색 결과 <strong>" + list.length + "</strong> / " + _data.options.length + "건"
    };
  }

  function renderOptionsView(ws) {
    var f = _state.optionFilters;
    var body = buildOptionsBody();

    var slotChips = OPTION_SLOTS.map(function (s) {
      return '<button type="button" class="chip' + (f.slot === s ? " active" : "") + '" data-action="filter-opt-slot" data-slot="' + esc(s) + '">' + esc(s) + "</button>";
    }).join("");

    var gradeOpts = OPTION_GRADES.map(function (g) {
      return '<option value="' + esc(g) + '"' + (f.grade === g ? " selected" : "") + ">" + (g === "전체" ? "전체 등급" : esc(g)) + "</option>";
    }).join("");

    ws.innerHTML =
      '<div class="items-toolbar">' +
      '<div class="items-toolbar-row">' +
      '<div class="search-wrap">' +
      '<input type="text" id="itemSearchInput" class="search-input" value="' + esc(f.search) + '" placeholder="부가옵션 문구, 태그 검색" aria-label="부가옵션 검색" />' +
      '<span class="search-kbd" aria-hidden="true">^K</span>' +
      "</div>" +
      '<select id="optGradeFilter" class="cycle-select" aria-label="등급 필터">' + gradeOpts + "</select>" +
      '<div class="items-toolbar-right">' +
      '<span id="itemsResultCount" class="muted-note">' + body.countHtml + "</span>" +
      '<label class="btn btn-sm" for="itemDbImportInput" style="cursor:pointer;">options.json 불러오기</label>' +
      "</div>" +
      "</div>" +
      '<div class="cat-chips" role="group" aria-label="부가옵션 부위 필터">' + slotChips + "</div>" +
      "</div>" +
      '<div class="items-scroll-area">' + body.html + "</div>";
  }

  function getFilteredCosmetics(tabKey) {
    var rows = Array.isArray(_data[tabKey]) ? _data[tabKey] : [];
    var f = _state.cosmetics[tabKey] || { search: "" };
    var q = String(f.search || "").trim().toLowerCase();
    return rows.filter(function (r) {
      if (f.onlyNew && !r.isNew) return false;
      if (!f.showHidden && r.isHidden) return false;
      if (tabKey === "avatar") {
        if (f.slot && f.slot !== "전체" && r.slot !== f.slot) return false;
        if (f.source && f.source !== "전체" && r.source !== f.source) return false;
      } else if (tabKey === "ext_weapon") {
        if (f.weaponType && f.weaponType !== "전체" && r.weaponType !== f.weaponType) return false;
        if (f.character && f.character !== "전체") {
          var wChars = Array.isArray(r.characters) ? r.characters : [];
          if (wChars.length && wChars.indexOf("전체") < 0 && wChars.indexOf(f.character) < 0) return false;
        }
        if (f.source && f.source !== "전체" && r.source !== f.source) return false;
      } else if (tabKey === "hair") {
        if (f.source && f.source !== "전체" && r.source !== f.source) return false;
        if (f.kind && f.kind !== "전체" && r.kind !== f.kind) return false;
        if (f.character && f.character !== "전체") {
          var hChars = Array.isArray(r.characters) ? r.characters : [];
          if (hChars.length && hChars.indexOf("전체") < 0 && hChars.indexOf(f.character) < 0) return false;
        }
      } else if (tabKey === "ext_costume") {
        if (f.character && f.character !== "전체") {
          var cChars = Array.isArray(r.characters) ? r.characters : [];
          if (cChars.length && cChars.indexOf("전체") < 0 && cChars.indexOf(f.character) < 0) return false;
        }
        if (f.source && f.source !== "전체" && r.source !== f.source) return false;
      }
      if (q) {
        var hay = [r.name, r.slot, r.weaponType, r.kind, r.source, (r.characters || []).join(" ")].join(" ").toLowerCase();
        if (hay.indexOf(q) < 0) return false;
      }
      return true;
    });
  }

  function renderCosmeticSourceCell(r) {
    var src = r.source || "-";
    var prob = r.prob ? ' <em class="cos-prob">(' + esc(r.prob) + ")</em>" : "";
    var extra = r.extraSourceCount > 0 ? ' <em class="cos-extra">외 ' + esc(r.extraSourceCount) + "곳</em>" : "";
    return esc(src) + prob + extra;
  }

  function renderCosmeticPagination(page, totalPages, totalItems, pageSize) {
    if (!totalItems || totalItems <= 0) return "";
    var ps = Number(pageSize) || 60;
    var startIdx = (page - 1) * ps + 1;
    var endIdx = Math.min(totalItems, page * ps);
    var rangeHtml = '<span class="cos-pager-info">' + startIdx.toLocaleString("ko-KR") + "–" + endIdx.toLocaleString("ko-KR") + " / " + totalItems.toLocaleString("ko-KR") + "건</span>";
    var sizeSelectHtml =
      '<select id="cosPageSizeSelect" class="select-input cos-page-size" aria-label="페이지당 표시 개수">' +
      '<option value="60"' + (ps === 60 ? " selected" : "") + ">60개씩</option>" +
      '<option value="120"' + (ps === 120 ? " selected" : "") + ">120개씩</option>" +
      "</select>";
    if (totalPages <= 1) {
      return '<div class="cos-pager">' + rangeHtml + sizeSelectHtml + "</div>";
    }
    var btns = [];
    btns.push('<button type="button" class="btn btn-sm" data-action="cos-page" data-page="1"' + (page <= 1 ? " disabled" : "") + ' aria-label="첫 페이지">«</button>');
    btns.push('<button type="button" class="btn btn-sm" data-action="cos-page" data-page="' + Math.max(1, page - 1) + '"' + (page <= 1 ? " disabled" : "") + ">‹ 이전</button>");
    var start = Math.max(1, page - 2);
    var end = Math.min(totalPages, start + 4);
    start = Math.max(1, end - 4);
    for (var p = start; p <= end; p++) {
      btns.push('<button type="button" class="btn btn-sm' + (p === page ? " btn-primary" : "") + '" data-action="cos-page" data-page="' + p + '">' + p + "</button>");
    }
    btns.push('<button type="button" class="btn btn-sm" data-action="cos-page" data-page="' + Math.min(totalPages, page + 1) + '"' + (page >= totalPages ? " disabled" : "") + ">다음 ›</button>");
    btns.push('<button type="button" class="btn btn-sm" data-action="cos-page" data-page="' + totalPages + '"' + (page >= totalPages ? " disabled" : "") + ' aria-label="마지막 페이지">»</button>');
    var moreBtn = page < totalPages
      ? '<button type="button" class="btn btn-sm btn-soft" data-action="cos-page" data-page="' + (page + 1) + '">다음 ' + ps + "개 보기</button>"
      : "";
    return '<div class="cos-pager">' + rangeHtml + '<div class="cos-pager-btns">' + btns.join("") + "</div>" + moreBtn + sizeSelectHtml + "</div>";
  }

  function openCosmeticModal(tabKey, itemId) {
    var rows = Array.isArray(_data[tabKey]) ? _data[tabKey] : [];
    var item = rows.find(function (r) { return r.id === itemId; });
    if (!item) return false;
    var modal = $("itemDetailModal");
    var body = $("itemDetailBody");
    var titleEl = $("itemDetailTitle");
    if (!modal || !body) return false;
    titleEl.textContent = item.name;
    var charsText = Array.isArray(item.characters) && item.characters.length ? item.characters.join(", ") : "전체";
    var badge1 = item.slot || item.weaponType || item.kind || tabKey;
    body.innerHTML =
      '<div class="item-modal-hero">' +
      renderIconHtml(item.icon, "아티팩트", item.name, "item-icon-lg") +
      '<div class="item-modal-meta">' +
      '<div class="equip-card-meta">' +
      '<span class="tier-pill">' + esc(badge1) + "</span>" +
      (item.isNew ? '<span class="upd-new-badge">NEW</span>' : "") +
      (item.isHidden ? '<span class="cat-tag">Hidden</span>' : "") +
      "</div>" +
      '<div class="detail-npc">획득처: ' + renderCosmeticSourceCell(item) + "</div>" +
      '<div class="detail-npc">착용 가능: ' + esc(charsText) + "</div>" +
      '<div class="muted-note" style="margin-top:6px;">로컬 리소스: <code>' + esc(item.icon || "미등록") + "</code></div>" +
      "</div>" +
      '<div class="item-modal-actions">' +
      '<button type="button" class="btn btn-sm btn-primary" data-action="modal-try-sim" data-tab="' + esc(tabKey) + '" data-id="' + esc(item.id) + '">아바타 시뮬레이터 착용</button>' +
      "</div>" +
      "</div>";
    modal.classList.add("open");
    return true;
  }

  function tryCosmetic(tabKey, id) {
    var item = (_data[tabKey] || []).find(function (row) { return row.id === id; });
    if (item) _callbacks.onTryInAvatarSim(tabKey, item);
  }

  function buildAppearanceBody(tabKey) {
    var tabMeta = SUB_TABS.find(function (t) { return t.key === tabKey; });
    var rows = Array.isArray(_data[tabKey]) ? _data[tabKey] : [];
    var meta = _cosmeticMeta[tabKey] || {};
    var filtered = getFilteredCosmetics(tabKey);
    var pageSize = Number(_state.cosmetics.pageSize) || 60;
    var totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
    if (_state.cosmetics.page > totalPages) _state.cosmetics.page = totalPages;
    var page = Math.max(1, _state.cosmetics.page);
    var pageItems = filtered.slice((page - 1) * pageSize, page * pageSize);
    var totalKnown = Number(meta.totalKnown) || rows.length;
    var isGallery = _state.cosmetics.viewMode === "gallery";

    var bodyHtml = "";
    if (!_cosLoaded && _cosLoading) {
      bodyHtml =
        '<div class="items-empty-card">' +
        "<h3>" + esc(tabMeta.label) + " 카탈로그 불러오는 중…</h3>" +
        "<p>대용량 외형 데이터를 최초 1회 지연 로드하고 있습니다. 잠시만 기다려 주세요.</p>" +
        "</div>";
    } else if (!_cosLoaded && _cosLoadError) {
      bodyHtml =
        '<div class="items-empty-card">' +
        "<h3>" + esc(tabMeta.label) + " 로드 실패</h3>" +
        "<p>" + esc(_cosLoadError) + "</p>" +
        '<button type="button" class="btn btn-primary" data-action="cos-retry-load">다시 불러오기</button>' +
        "</div>";
    } else if (rows.length === 0) {
      bodyHtml =
        '<div class="items-empty-card">' +
        "<h3>" + esc(tabMeta.label) + " 로컬 리소스 대기 중</h3>" +
        "<p><code>assets/images/" + esc(tabKey) + "/</code> 폴더에 이미지를 넣고 <code>python3 scripts/sync_nexon_updates.py --scan-assets --run-sync</code>를 실행하거나 JSON을 불러오세요.</p>" +
        '<label class="btn btn-primary" for="itemDbImportInput" style="cursor:pointer;">JSON 불러오기</label>' +
        "</div>";
    } else if (pageItems.length === 0) {
      bodyHtml = '<div class="items-empty">검색 조건에 맞는 항목이 없습니다. 조건을 조금 넓혀보세요.</div>';
    } else if (isGallery) {
      bodyHtml =
        '<div class="cos-gallery-grid">' +
        pageItems.map(function (r) {
          var sub = r.slot || r.weaponType || r.kind || "";
          return (
            '<article class="cos-card" data-action="open-cosmetic" data-tab="' + esc(tabKey) + '" data-id="' + esc(r.id) + '">' +
            '<div class="cos-card-thumb">' + renderIconHtml(r.icon, "아티팩트", r.name, "item-icon-lg") +
            (r.isNew ? '<span class="upd-new-badge cos-card-new">NEW</span>' : "") +
            "</div>" +
            '<div class="cos-card-body">' +
            '<strong class="cos-card-name">' + esc(r.name) + "</strong>" +
            '<span class="cat-tag">' + esc(sub) + "</span>" +
            '<div class="cos-card-src">' + renderCosmeticSourceCell(r) + "</div>" +
            "</div>" +
            '<div class="cos-card-foot">' +
            '<button type="button" class="btn btn-sm btn-soft" data-action="try-sim" data-tab="' + esc(tabKey) + '" data-id="' + esc(r.id) + '">시뮬 착용</button>' +
            "</div>" +
            "</article>"
          );
        }).join("") +
        "</div>" +
        renderCosmeticPagination(page, totalPages, filtered.length, pageSize);
    } else {
      var col2Label = tabKey === "avatar" ? "분류" : (tabKey === "ext_weapon" ? "무기 종류" : (tabKey === "hair" ? "종류" : "캐릭터"));
      var trs = pageItems.map(function (r) {
        var col2 = tabKey === "avatar" ? r.slot : (tabKey === "ext_weapon" ? r.weaponType : (tabKey === "hair" ? r.kind : ((r.characters || []).join(", ") || "전체")));
        var charCol = (tabKey === "hair" || tabKey === "ext_weapon")
          ? "<td>" + esc((r.characters || []).slice(0, 3).join(", ") + ((r.characters || []).length > 3 ? " 외" : "")) + "</td>"
          : "";
        return (
          '<tr class="cos-row" data-action="open-cosmetic" data-tab="' + esc(tabKey) + '" data-id="' + esc(r.id) + '">' +
          '<td><div class="cos-name-cell">' + renderIconHtml(r.icon, "아티팩트", r.name, "item-icon-sm") + '<strong>' + esc(r.name) + "</strong>" + (r.isNew ? '<span class="upd-new-badge">NEW</span>' : "") + "</div></td>" +
          '<td><span class="cat-tag">' + esc(col2 || "-") + "</span></td>" +
          charCol +
          '<td class="cos-src-cell">' + renderCosmeticSourceCell(r) + "</td>" +
          '<td style="text-align:right;"><button type="button" class="btn btn-sm btn-soft" data-action="try-sim" data-tab="' + esc(tabKey) + '" data-id="' + esc(r.id) + '">시뮬 착용</button></td>' +
          "</tr>"
        );
      }).join("");
      bodyHtml =
        '<div class="table-card" tabindex="0" role="region" aria-label="' + esc(tabMeta.label) + ' 표">' +
        '<table class="data-table">' +
        "<thead><tr><th>이름</th><th>" + esc(col2Label) + "</th>" + ((tabKey === "hair" || tabKey === "ext_weapon") ? "<th>캐릭터</th>" : "") + "<th>획득처</th><th style='text-align:right;'>시뮬</th></tr></thead>" +
        "<tbody>" + trs + "</tbody>" +
        "</table>" +
        "</div>" +
        renderCosmeticPagination(page, totalPages, filtered.length, pageSize);
    }

    var localNote = totalKnown > rows.length
      ? "검색 <strong>" + filtered.length + "</strong> / 로컬 " + rows.length + "건 (공지 " + totalKnown.toLocaleString("ko-KR") + "건)"
      : "항목 <strong>" + filtered.length + "</strong> / " + rows.length + "건";

    return {
      html: bodyHtml,
      countHtml: localNote
    };
  }

  function renderAppearanceView(ws, tabKey) {
    var tabMeta = SUB_TABS.find(function (t) { return t.key === tabKey; });
    var rows = Array.isArray(_data[tabKey]) ? _data[tabKey] : [];
    var meta = _cosmeticMeta[tabKey] || {};
    var f = _state.cosmetics[tabKey];
    var isGallery = _state.cosmetics.viewMode === "gallery";
    var body = buildAppearanceBody(tabKey);

    var filterControls = "";
    if (tabKey === "avatar") {
      var avSlots = ["전체"].concat(meta.slots || ["투구", "머리", "몸", "다리", "효과"]);
      var avSlotChips = avSlots.map(function (s) {
        return '<button type="button" class="chip' + (f.slot === s ? " active" : "") + '" data-action="cos-slot" data-val="' + esc(s) + '">' + esc(s) + "</button>";
      }).join("");
      var avSources = ["전체"].concat(meta.sources || []);
      rows.forEach(function (r) { if (r.source && avSources.indexOf(r.source) < 0) avSources.push(r.source); });
      filterControls =
        '<div class="cos-filter-row">' +
        '<div class="cat-chips" role="group" aria-label="아바타 부위">' + avSlotChips + "</div>" +
        '<select id="cosSourceFilter" class="select-input">' + avSources.map(function (s) { return '<option value="' + esc(s) + '"' + (f.source === s ? " selected" : "") + ">" + esc(s === "전체" ? "전체 획득처" : s) + "</option>"; }).join("") + "</select>" +
        "</div>";
    } else if (tabKey === "ext_weapon") {
      var wTypes = ["전체"].concat(meta.weaponTypes || []);
      var wChars = ["전체"].concat(meta.characters || []);
      filterControls =
        '<div class="cos-filter-row">' +
        '<select id="cosWeaponTypeFilter" class="select-input">' + wTypes.map(function (s) { return '<option value="' + esc(s) + '"' + (f.weaponType === s ? " selected" : "") + ">" + esc(s === "전체" ? "전체 무기 종류" : s) + "</option>"; }).join("") + "</select>" +
        '<select id="cosCharFilter" class="select-input">' + wChars.map(function (s) { return '<option value="' + esc(s) + '"' + (f.character === s ? " selected" : "") + ">" + esc(s === "전체" ? "전체 캐릭터" : s) + "</option>"; }).join("") + "</select>" +
        "</div>";
    } else if (tabKey === "hair") {
      var hSources = ["전체"].concat(meta.sources || []);
      var hKinds = ["전체", "공용", "전용"];
      var hChars = ["전체"].concat(meta.characters || []);
      filterControls =
        '<div class="cos-filter-row">' +
        '<div class="cat-chips">' + hKinds.map(function (k) { return '<button type="button" class="chip' + (f.kind === k ? " active" : "") + '" data-action="cos-kind" data-val="' + esc(k) + '">' + esc(k) + "</button>"; }).join("") + "</div>" +
        '<select id="cosSourceFilter" class="select-input">' + hSources.map(function (s) { return '<option value="' + esc(s) + '"' + (f.source === s ? " selected" : "") + ">" + esc(s === "전체" ? "전체 획득처" : s) + "</option>"; }).join("") + "</select>" +
        '<select id="cosCharFilter" class="select-input">' + hChars.map(function (s) { return '<option value="' + esc(s) + '"' + (f.character === s ? " selected" : "") + ">" + esc(s === "전체" ? "전체 캐릭터" : s) + "</option>"; }).join("") + "</select>" +
        "</div>";
    } else if (tabKey === "ext_costume") {
      var cChars = ["전체"].concat(meta.characters || []);
      filterControls =
        '<div class="cos-filter-row">' +
        '<select id="cosCharFilter" class="select-input">' + cChars.map(function (s) { return '<option value="' + esc(s) + '"' + (f.character === s ? " selected" : "") + ">" + esc(s === "전체" ? "전체 캐릭터" : s) + "</option>"; }).join("") + "</select>" +
        "</div>";
    }

    ws.innerHTML =
      '<div class="items-toolbar">' +
      '<div class="items-toolbar-row">' +
      '<div class="search-wrap">' +
      '<input type="text" id="itemSearchInput" class="search-input" value="' + esc(f.search || "") + '" placeholder="' + esc(tabMeta.label) + ' 검색 (이름, 획득처)" />' +
      '<span class="search-kbd" aria-hidden="true">^K</span>' +
      "</div>" +
      '<div class="items-toolbar-right">' +
      '<span id="itemsResultCount" class="muted-note" title="추가 리소스는 assets/images/' + esc(tabKey) + '/ 폴더에 넣고 sync_nexon_updates.py --scan-assets 실행">' + body.countHtml + "</span>" +
      '<button type="button" class="toggle-pill' + (f.onlyNew ? " active" : "") + '" data-action="cos-toggle-new">New</button>' +
      '<button type="button" class="toggle-pill' + (f.showHidden ? " active" : "") + '" data-action="cos-toggle-hidden">Hidden</button>' +
      '<div class="view-toggle-group">' +
      '<button type="button" class="btn btn-sm' + (!isGallery ? " btn-primary" : "") + '" data-action="cos-view" data-mode="list">리스트</button>' +
      '<button type="button" class="btn btn-sm' + (isGallery ? " btn-primary" : "") + '" data-action="cos-view" data-mode="gallery">갤러리</button>' +
      "</div>" +
      '<button type="button" class="btn btn-sm btn-soft" data-action="open-avatar-sim">아바타 시뮬레이터 →</button>' +
      '<label class="btn btn-sm" for="itemDbImportInput" style="cursor:pointer;">JSON 불러오기</label>' +
      "</div>" +
      "</div>" +
      filterControls +
      "</div>" +
      '<div class="items-scroll-area">' + body.html + "</div>";
  }

  /**
   * Partial body update for search input: keeps #itemSearchInput DOM intact so Korean IME never breaks.
   */
  function renderActiveBodyOnly() {
    var ws = $("itemsWorkspace");
    if (!ws) return;
    var scrollArea = ws.querySelector(".items-scroll-area");
    if (!scrollArea) {
      render();
      return;
    }
    var body;
    if (_state.activeSubTab === "equipment") body = buildEquipmentBody();
    else if (_state.activeSubTab === "ability") body = buildAbilityBody();
    else if (_state.activeSubTab === "options") body = buildOptionsBody();
    else body = buildAppearanceBody(_state.activeSubTab);

    scrollArea.innerHTML = body.html;
    var countEl = $("itemsResultCount");
    if (countEl) countEl.innerHTML = body.countHtml;
  }

  function renderCompareDock() {
    var dock = $("compareDock");
    if (!dock) return;
    if (_state.compareIds.length === 0) {
      dock.classList.remove("open");
      dock.innerHTML = "";
      return;
    }
    var selected = _state.compareIds.map(getItemById).filter(Boolean);
    var slotsHtml = "";
    for (var i = 0; i < 3; i++) {
      var it = selected[i];
      if (it) {
        slotsHtml +=
          '<div class="tray-slot is-filled">' +
          renderIconHtml(it.icon, it.slot, it.name, "item-icon-sm") +
          '<span class="tray-slot-name">' + esc(it.name) + "</span>" +
          '<button type="button" class="compare-chip-x" data-action="remove-compare" data-id="' + esc(it.id) + '" aria-label="' + esc(it.name) + ' 제거">×</button>' +
          "</div>";
      } else {
        slotsHtml +=
          '<div class="tray-slot is-empty">' +
          "<span>빈 슬롯</span>" +
          "</div>";
      }
    }
    dock.classList.add("open");
    dock.innerHTML =
      '<div class="compare-tray-slots">' + slotsHtml + "</div>" +
      '<div class="compare-dock-actions">' +
      '<button type="button" class="btn btn-sm btn-primary" data-action="open-compare-modal">비교하기 (' + selected.length + "/3)</button>" +
      '<button type="button" class="btn btn-sm" data-action="clear-compare">초기화</button>' +
      "</div>";
  }

  function openItemModalById(itemId) {
    var item = getItemById(itemId);
    if (!item) return false;
    _state.detailItemId = itemId;
    var modal = $("itemDetailModal");
    var body = $("itemDetailBody");
    var titleEl = $("itemDetailTitle");
    if (!modal || !body) return false;

    titleEl.textContent = item.name;
    var subRule = isIsoletSubSword(item);
    var targetOptSlot = item.optionSlot || item.slot;
    var matchedOpts = _data.options.filter(function (o) { return o.slot === targetOptSlot; });

    var statRows = STAT_KEYS.map(function (k) {
      var st = resolveItemStat(item, k, true);
      if (st.base === 0 && !st.hasExplicitLimit) return "";
      var rangeStr = (item.statRanges && item.statRanges[k]) ? String(item.statRanges[k]) : (st.base > 0 ? String(st.base) : "-");
      var capCell = st.hasExplicitLimit
        ? '<td class="num-cell' + (st.isAnomaly ? " is-anomaly" : "") + '"><strong>' + st.cap + "</strong></td>"
        : '<td class="num-cell"><span class="eq-stat-limit is-missing" title="공식 표 미공개 — 인게임 직접 확인 필요">— (미확인)</span></td>';
      var deltaCell = (st.hasExplicitLimit && st.delta > 0)
        ? '<span class="stat-delta">+' + st.delta + "</span>"
        : "-";
      return (
        "<tr>" +
        "<td>" + esc(k) + "</td>" +
        '<td class="num-cell">' + esc(rangeStr) + "</td>" +
        '<td class="num-cell">' + st.base + "</td>" +
        capCell +
        '<td class="num-cell">' + deltaCell + "</td>" +
        "</tr>"
      );
    }).join("");

    var sourceHtml = "";
    var srcIds = Array.isArray(item.sourceQuestIds) ? item.sourceQuestIds : [];
    if (srcIds.length > 0) {
      sourceHtml =
        '<div class="detail-box">' +
        '<div class="detail-box-title"><h4>획득 관련 퀘스트 · 던전</h4><span class="meta-hint">클릭 시 관계도로 이동</span></div>' +
        '<div class="req-list">' +
        srcIds.map(function (qid) {
          var q = _questsMap.get(qid);
          return (
            '<button type="button" class="req-item" data-action="jump-quest" data-quest-id="' + esc(qid) + '">' +
            "<span>" + esc(q ? q.name : qid) + "</span>" +
            '<span class="req-link-hint">관계도 이동</span>' +
            "</button>"
          );
        }).join("") +
        "</div>" +
        "</div>";
    }

    var recOptChips = (item.recommendedOptions || []).map(function (t) { return '<span class="item-tag">' + esc(t) + "</span>"; }).join("");
    var recAbChips = (item.recommendedAbilities || []).map(function (t) { return '<span class="item-tag">' + esc(t) + "</span>"; }).join("");

    var optsTableHtml = matchedOpts.length === 0
      ? '<div class="muted-note">해당 부위의 등록된 부가옵션이 없습니다.</div>'
      : '<div class="modal-opt-list">' + matchedOpts.map(function (o) {
        return (
          '<div class="modal-opt-row">' +
          '<span class="grade-badge grade-' + esc(String(o.grade || "Normal").toLowerCase()) + '">' + esc(o.grade) + "</span>" +
          '<div class="modal-opt-text"><span>' + esc(o.text) + '</span><small>Lv ' + esc(o.level || "-") + "</small></div>" +
          "</div>"
        );
      }).join("") + "</div>";

    var isEquipped = Boolean(_callbacks.isItemEquipped(item.id));
    body.innerHTML =
      '<div class="item-modal-hero">' +
      renderIconHtml(item.icon, item.slot, item.name, "item-icon-lg") +
      '<div class="item-modal-meta">' +
      '<div class="equip-card-meta">' +
      '<span class="tier-pill">' + esc(item.tier) + "</span>" +
      '<span class="cat-tag">' + esc(item.slot) + "</span>" +
      '<span class="cat-tag">' + esc(item.subType || item.slot) + "</span>" +
      (item.attackType && item.attackType !== "공통" ? '<span class="cat-tag">' + esc(item.attackType) + "</span>" : "") +
      "</div>" +
      '<div class="detail-npc">착용 조건: ' + esc(item.wear || ("Lv " + item.level)) + (item.defaultEnhance > 0 ? (' · 기본 강화 <strong>+' + item.defaultEnhance + '강</strong>') : "") + "</div>" +
          (item.specialEffect ? ('<div class="detail-npc">고유 특수 효과: <strong>' + esc(item.specialEffect) + '</strong></div>') : "") +
          (Array.isArray(item.defaultAbilities) && item.defaultAbilities.length ? ('<div class="detail-npc">기본 부착 어빌리티: <strong>' + esc(item.defaultAbilities.map(function (aid) { var f = (_data.ability || []).find(function (a) { return a.id === aid; }); return f ? f.name : aid; }).join(", ")) + '</strong> <small>(인게임 노란 +수치에 합산 표시됨)</small></div>') : "") +
          (item.defaultOptionNote ? ('<div class="detail-npc">기본 부가옵션: ' + esc(item.defaultOptionNote) + '</div>') : "") +
      (item.note ? '<div class="item-modal-note">' + esc(item.note) + "</div>" : "") +
      "</div>" +
      '<div class="item-modal-actions">' +
      '<button type="button" class="btn btn-sm ' + (isEquipped ? "btn-soft is-equipped" : "btn-primary") + '" data-action="modal-equip-item" data-id="' + esc(item.id) + '">' +
      (isEquipped ? "장착 해제" : "장착하기") +
      "</button>" +
      '<button type="button" class="btn btn-sm" data-action="modal-open-calc">계산기 이동</button>' +
      "</div>" +
      "</div>" +
      (subRule ? '<div class="isolet-callout"><strong>예외 규칙:</strong> 이솔렛의 서브검은 무기 슬롯이지만 <strong>손목</strong> 부위 공식 부가옵션이 적용됩니다.</div>' : "") +
      '<div class="item-limit-checker" data-item-id="' + esc(item.id) + '">' +
        '<div class="ilc-head"><strong>거래소 매물 한계작 판별기</strong><small>매물 스탯 입력 시 한계 MAX · 미달 · 어빌 합산 여부를 즉시 확인</small></div>' +
        '<div class="ilc-row">' +
          '<select id="itemLimitCheckStat" class="cycle-select" aria-label="판별할 스탯">' +
            STAT_KEYS.filter(function (sk) {
              return (item.baseStats && item.baseStats[sk] > 0) || (item.maxStats && item.maxStats[sk] > 0);
            }).map(function (sk) {
              return '<option value="' + esc(sk) + '">' + esc(sk) + "</option>";
            }).join("") +
          "</select>" +
          '<input type="number" id="itemLimitCheckVal" class="text-input ilc-input" placeholder="인게임 매물 수치 입력" inputmode="numeric" />' +
          '<div id="itemLimitCheckVerdict" class="item-limit-verdict is-empty">매물 스탯 수치를 입력하면 즉시 판별합니다.</div>' +
        "</div>" +
      "</div>" +
      '<div class="item-modal-grid">' +
      '<div class="item-modal-col">' +
      '<div class="detail-box">' +
      '<div class="detail-box-title"><h4>스탯 요약 (기본 범위 · 최대 · 한계작)</h4></div>' +
      '<table class="data-table compact-table">' +
      "<thead><tr><th>능력치</th><th class='num-cell'>기본 범위</th><th class='num-cell'>기본 최대</th><th class='num-cell'>한계작 최종</th><th class='num-cell'>상승폭</th></tr></thead>" +
      "<tbody>" + (statRows || '<tr><td colspan="5" class="table-empty">스탯 정보 없음</td></tr>') + "</tbody>" +
      "</table>" +
      "</div>" +
      sourceHtml +
      (global.TWItemCatalog && global.TWItemCatalog.recipeForGear(item)
        ? '<button type="button" class="btn btn-sm" data-item-nav="recipe" data-item-target="' +
            esc(global.TWItemCatalog.recipeForGear(item).id) + '">제작 재료 보기</button>' +
          '<button type="button" class="btn btn-sm" data-item-nav="add-plan" data-item-target="' +
          esc(global.TWItemCatalog.recipeForGear(item).id) + '">목표 장비 등록</button>' +
          '<button type="button" class="btn btn-sm" data-item-nav="recipe-missing" data-item-target="' +
          esc(global.TWItemCatalog.recipeForGear(item).id) + '">부족 재료 확인</button>'  : "") +
      "</div>" +
      '<div class="item-modal-col">' +
      ((recOptChips || recAbChips)
        ? '<div class="detail-box">' +
        (recOptChips ? '<div class="modal-sub-block"><h4>추천 부가옵션</h4><div class="item-tags">' + recOptChips + "</div></div>" : "") +
        (recAbChips ? '<div class="modal-sub-block"><h4>추천 어빌리티</h4><div class="item-tags">' + recAbChips + "</div></div>" : "") +
        "</div>"
        : "") +
      '<div class="detail-box">' +
      '<div class="detail-box-title"><h4>' + esc(targetOptSlot) + ' 부위 공식 부가옵션 (' + matchedOpts.length + '건)</h4></div>' +
      optsTableHtml +
      "</div>" +
      "</div>" +
      "</div>";

    modal.classList.add("open");
    return true;
  }

  function closeItemModal() {
    var modal = $("itemDetailModal");
    if (modal) modal.classList.remove("open");
    _state.detailItemId = null;
  }

  function renderCompareModalBody() {
    var body = $("compareModalBody");
    if (!body) return;
    var items = _state.compareIds.map(getItemById).filter(Boolean);
    if (items.length === 0) {
      closeCompareModal();
      return;
    }
    var useMax = _state.useMaxStats;

    var headCells = items.map(function (it) {
      return (
        "<th>" +
        '<div class="compare-th">' +
        renderIconHtml(it.icon, it.slot, it.name, "item-icon-sm") +
        "<div><strong>" + esc(it.name) + '</strong><div class="compare-sub">' + esc(it.tier) + " · " + esc(it.slot) + "</div></div>" +
        "</div>" +
        "</th>"
      );
    }).join("");

    var statRows = STAT_KEYS.map(function (k) {
      var vals = items.map(function (it) { return resolveItemStat(it, k, useMax); });
      var maxVal = Math.max.apply(null, vals.map(function (v) { return v.display; }));
      if (maxVal === 0) return "";
      var cells = vals.map(function (v) {
        var isBest = items.length > 1 && v.display === maxVal && v.display > 0;
        var deltaHtml = useMax && v.hasExplicitLimit && v.delta > 0 ? ' <em class="stat-delta">+' + v.delta + "</em>" : "";
        var missHtml = useMax && !v.hasExplicitLimit && v.base > 0 ? ' <em class="eq-stat-limit is-missing">(미등록)</em>' : "";
        return '<td class="num-cell' + (isBest ? " stat-best" : "") + '">' + v.display + deltaHtml + missHtml + "</td>";
      }).join("");
      return "<tr><td><strong>" + esc(k) + "</strong></td>" + cells + "</tr>";
    }).join("");

    body.innerHTML =
      '<div class="compare-toolbar">' +
      '<span class="muted-note">기준: <strong>' + (useMax ? "한계작 총합" : "기본 최대치") + "</strong> (각 행 최고 수치 강조)</span>" +
      '<button type="button" class="toggle-pill' + (useMax ? " active" : "") + '" data-action="toggle-compare-max">' +
      (useMax ? "한계작 총합 ON" : "한계작 총합 보기") +
      "</button>" +
      "</div>" +
      '<div class="table-card" tabindex="0" role="region" aria-label="장비 비교 표">' +
      '<table class="data-table">' +
      "<thead><tr><th>항목</th>" + headCells + "</tr></thead>" +
      "<tbody>" +
      "<tr><td><strong>착용 조건</strong></td>" + items.map(function (it) { return "<td>" + esc(it.wear || ("Lv " + it.level)) + "</td>"; }).join("") + "</tr>" +
      statRows +
      "<tr><td><strong>추천 옵션</strong></td>" + items.map(function (it) { return "<td>" + esc((it.recommendedOptions || []).join(", ") || "-") + "</td>"; }).join("") + "</tr>" +
      "<tr><td><strong>추천 어빌</strong></td>" + items.map(function (it) { return "<td>" + esc((it.recommendedAbilities || []).join(", ") || "-") + "</td>"; }).join("") + "</tr>" +
      "</tbody>" +
      "</table>" +
      "</div>";
  }

  function openCompareModal() {
    if (_state.compareIds.length === 0) return;
    renderCompareModalBody();
    $("compareModal").classList.add("open");
  }

  function closeCompareModal() {
    var modal = $("compareModal");
    if (modal) modal.classList.remove("open");
  }

  function toggleCompare(itemId) {
    var idx = _state.compareIds.indexOf(itemId);
    if (idx >= 0) {
      _state.compareIds.splice(idx, 1);
    } else {
      if (_state.compareIds.length >= 3) {
        _callbacks.onToast("장비 비교는 최대 3개까지 선택할 수 있습니다.", "warn");
        return false;
      }
      _state.compareIds.push(itemId);
    }
    renderCompareDock();
    return true;
  }

  function render() {
    if (global.TWNav) global.TWNav.renderCatalogNavigation($("itemsSubTabs"), "items", _state.activeSubTab, SUB_TABS);
    var ws = $("itemsWorkspace");
    if (!ws) return;
    if (_state.activeSubTab === "equipment") renderEquipmentView(ws);
    else if (_state.activeSubTab === "ability") renderAbilityView(ws);
    else if (_state.activeSubTab === "options") renderOptionsView(ws);
    else renderAppearanceView(ws, _state.activeSubTab);
    renderCompareDock();
  }

  function bindEvents() {
    if (_bound) return;
    _bound = true;

    var ws = $("itemsWorkspace");
    if (ws) {
      // Image load failure fallback without inline onerror
      ws.addEventListener("error", function (e) {
        if (e.target && e.target.tagName === "IMG" && e.target.parentElement) {
          e.target.parentElement.classList.add("is-fallback");
        }
      }, true);

      ws.addEventListener("input", function (e) {
        if (e.target.id === "itemSearchInput") {
          var val = e.target.value;
          if (_state.activeSubTab === "equipment") {
            _state.equipFilters.search = val;
            _state.equipPage = 1;
          } else if (_state.activeSubTab === "ability") {
            _state.abilityFilters.search = val;
          } else if (_state.activeSubTab === "options") {
            _state.optionFilters.search = val;
          } else if (_state.cosmetics[_state.activeSubTab]) {
            _state.cosmetics[_state.activeSubTab].search = val;
            _state.cosmetics.page = 1;
          } else {
            _state.appearanceSearch[_state.activeSubTab] = val;
          }
          // Partial body update preserves Korean IME composition
          renderActiveBodyOnly();
        }
      });

      ws.addEventListener("change", function (e) {
        if (e.target.id === "itemTierFilter") {
          _state.equipFilters.tier = e.target.value;
          _state.equipPage = 1;
          render();
        } else if (e.target.id === "itemAtkFilter") {
          _state.equipFilters.attackType = e.target.value;
          _state.equipPage = 1;
          render();
        } else if (e.target.id === "itemPageSizeSelect") {
          _state.equipPageSize = Number(e.target.value) || 0;
          _state.equipPage = 1;
          render();
        } else if (e.target.id === "optGradeFilter") {
          _state.optionFilters.grade = e.target.value;
          render();
        } else if (e.target.id === "cosSourceFilter" && _state.cosmetics[_state.activeSubTab]) {
          _state.cosmetics[_state.activeSubTab].source = e.target.value;
          _state.cosmetics.page = 1;
          render();
        } else if (e.target.id === "cosWeaponTypeFilter" && _state.cosmetics.ext_weapon) {
          _state.cosmetics.ext_weapon.weaponType = e.target.value;
          _state.cosmetics.page = 1;
          render();
        } else if (e.target.id === "cosCharFilter" && _state.cosmetics[_state.activeSubTab]) {
          _state.cosmetics[_state.activeSubTab].character = e.target.value;
          _state.cosmetics.page = 1;
          render();
        } else if (e.target.id === "cosPageSizeSelect") {
          var nextPs = Number(e.target.value);
          _state.cosmetics.pageSize = (nextPs === 120) ? 120 : 60;
          _state.cosmetics.page = 1;
          renderActiveBodyOnly();
        } else if (e.target.matches('[data-action="toggle-compare"]')) {
          var ok = toggleCompare(e.target.dataset.id);
          if (!ok) e.target.checked = false;
          renderActiveBodyOnly();
        }
      });

      ws.addEventListener("click", function (e) {
        if (e.target.closest(".compare-check-wrap")) {
          e.stopPropagation();
          return;
        }
        var btn = e.target.closest("[data-action]");
        if (!btn) {
          if (e.target.closest("#maxStatToggle")) {
            _state.useMaxStats = !_state.useMaxStats;
            render();
          }
          return;
        }
        var action = btn.dataset.action;
        if (action === "filter-slot") {
          _state.equipFilters.slot = btn.dataset.slot;
          _state.equipPage = 1;
          render();
        } else if (action === "set-stat-mode") {
          setStatDisplayMode(btn.dataset.mode);
          render();
        } else if (action === "toggle-my-job") {
          var cNow = getActiveCharContext();
          if (cNow.job === "미지정") {
            _callbacks.onToast("먼저 상단 캐릭터 관리에서 캐릭터를 선택해 주세요.", "warn");
            return;
          }
          _state.equipFilters.onlyMyJob = !_state.equipFilters.onlyMyJob;
          _state.equipPage = 1;
          render();
        } else if (action === "toggle-strict-style") {
          _state.equipFilters.strictStyle = !_state.equipFilters.strictStyle;
          _state.equipPage = 1;
          render();
        } else if (action === "set-equip-view") {
          _state.equipViewMode = btn.dataset.mode === "card" ? "card" : "table";
          render();
        } else if (action === "set-ability-view") {
          _state.abilityViewMode = btn.dataset.mode === "card" ? "card" : "table";
          render();
        } else if (action === "equip-page") {
          var pg = Number(btn.dataset.page);
          if (Number.isFinite(pg) && pg >= 1) {
            _state.equipPage = Math.round(pg);
            renderActiveBodyOnly();
          }
        } else if (action === "filter-ab-group") {
          _state.abilityFilters.group = btn.dataset.group;
          render();
        } else if (action === "filter-opt-slot") {
          _state.optionFilters.slot = btn.dataset.slot;
          render();
        } else if (action === "open-item") {
          openItemModalById(btn.dataset.id);
        } else if (action === "equip-item") {
          e.stopPropagation();
          _callbacks.onToggleEquip(btn.dataset.id);
          render();
        } else if (action === "open-calc") {
          _callbacks.onOpenCalc();
        } else if (action === "cos-slot" && _state.cosmetics.avatar) {
          _state.cosmetics.avatar.slot = btn.dataset.val;
          _state.cosmetics.page = 1;
          render();
        } else if (action === "cos-kind" && _state.cosmetics.hair) {
          _state.cosmetics.hair.kind = btn.dataset.val;
          _state.cosmetics.page = 1;
          render();
        } else if (action === "cos-toggle-new" && _state.cosmetics[_state.activeSubTab]) {
          _state.cosmetics[_state.activeSubTab].onlyNew = !_state.cosmetics[_state.activeSubTab].onlyNew;
          _state.cosmetics.page = 1;
          render();
        } else if (action === "cos-toggle-hidden" && _state.cosmetics[_state.activeSubTab]) {
          _state.cosmetics[_state.activeSubTab].showHidden = !_state.cosmetics[_state.activeSubTab].showHidden;
          _state.cosmetics.page = 1;
          render();
        } else if (action === "cos-view") {
          _state.cosmetics.viewMode = btn.dataset.mode === "gallery" ? "gallery" : "list";
          render();
        } else if (action === "cos-page") {
          var cp = Number(btn.dataset.page);
          if (Number.isFinite(cp) && cp >= 1) {
            _state.cosmetics.page = Math.round(cp);
            renderActiveBodyOnly();
          }
        } else if (action === "cos-retry-load") {
          ensureCosmeticsLoaded();
          render();
        } else if (action === "open-cosmetic") {
          openCosmeticModal(btn.dataset.tab || _state.activeSubTab, btn.dataset.id);
        } else if (action === "try-sim") {
          e.stopPropagation();
          var tKey = btn.dataset.tab || _state.activeSubTab;
          tryCosmetic(tKey, btn.dataset.id);
        } else if (action === "open-avatar-sim") {
          _callbacks.onTryInAvatarSim(_state.activeSubTab, null);
        }
      });

      ws.addEventListener("keydown", function (e) {
        if (e.key !== "Enter" && e.key !== " ") return;
        if (e.target.closest('[data-action="equip-item"]')) return;
        var card = e.target.closest('.equip-card[data-action="open-item"]');
        if (!card || e.target.classList.contains("compare-check")) return;
        e.preventDefault();
        openItemModalById(card.dataset.id);
      });
    }

    var dock = $("compareDock");
    if (dock) {
      dock.addEventListener("error", function (e) {
        if (e.target && e.target.tagName === "IMG" && e.target.parentElement) {
          e.target.parentElement.classList.add("is-fallback");
        }
      }, true);
      dock.addEventListener("click", function (e) {
        var btn = e.target.closest("[data-action]");
        if (!btn) return;
        if (btn.dataset.action === "remove-compare") {
          toggleCompare(btn.dataset.id);
          render();
        } else if (btn.dataset.action === "clear-compare") {
          _state.compareIds = [];
          render();
        } else if (btn.dataset.action === "open-compare-modal") {
          openCompareModal();
        }
      });
    }

    var detailModal = $("itemDetailModal");
    if (detailModal) {
      function updateLimitCheckerUi() {
        var curIt = getItemById(_state.detailItemId);
        var selEl = $("itemLimitCheckStat");
        var inpEl = $("itemLimitCheckVal");
        var outEl = $("itemLimitCheckVerdict");
        if (!curIt || !selEl || !inpEl || !outEl) return;
        var res = evaluateItemLimitCheck(curIt, selEl.value, inpEl.value);
        outEl.className = "item-limit-verdict " + res.cls;
        outEl.textContent = res.icon ? res.icon + " " + res.message : res.message;
      }
      detailModal.addEventListener("input", function (e) {
        if (e.target && e.target.id === "itemLimitCheckVal") updateLimitCheckerUi();
      });
      detailModal.addEventListener("change", function (e) {
        if (e.target && e.target.id === "itemLimitCheckStat") updateLimitCheckerUi();
      });
      detailModal.addEventListener("error", function (e) {
        if (e.target && e.target.tagName === "IMG" && e.target.parentElement) {
          e.target.parentElement.classList.add("is-fallback");
        }
      }, true);
      detailModal.addEventListener("click", function (e) {
        if (e.target === detailModal || e.target.closest("#closeItemDetailModalBtn")) {
          closeItemModal();
          return;
        }
        var jump = e.target.closest('[data-action="jump-quest"]');
        if (jump) {
          var qid = jump.dataset.questId;
          closeItemModal();
          _callbacks.onJumpToQuest(qid);
          return;
        }
        var equipBtn = e.target.closest('[data-action="modal-equip-item"]');
        if (equipBtn) {
          var eid = equipBtn.dataset.id;
          _callbacks.onToggleEquip(eid);
          openItemModalById(eid);
          render();
          return;
        }
        if (e.target.closest('[data-action="modal-open-calc"]')) {
          closeItemModal();
          _callbacks.onOpenCalc();
        }
        var trySimBtn = e.target.closest('[data-action="modal-try-sim"]');
        if (trySimBtn) {
          var tk = trySimBtn.dataset.tab;
          var cid = trySimBtn.dataset.id;
          closeItemModal();
          tryCosmetic(tk, cid);
        }
      });
    }

    var compareModal = $("compareModal");
    if (compareModal) {
      compareModal.addEventListener("error", function (e) {
        if (e.target && e.target.tagName === "IMG" && e.target.parentElement) {
          e.target.parentElement.classList.add("is-fallback");
        }
      }, true);
      compareModal.addEventListener("click", function (e) {
        if (e.target === compareModal || e.target.closest("#closeCompareModalBtn")) {
          closeCompareModal();
          return;
        }
        if (e.target.closest('[data-action="toggle-compare-max"]')) {
          _state.useMaxStats = !_state.useMaxStats;
          renderCompareModalBody();
          render();
        }
      });
    }

    var importInput = $("itemDbImportInput");
    if (importInput) {
      importInput.addEventListener("change", function (e) {
        var file = e.target.files[0];
        e.target.value = "";
        if (!file) return;
        var reader = new FileReader();
        reader.onload = function (ev) {
          try {
            var parsed = JSON.parse(ev.target.result);
            var tab = _state.activeSubTab;
            if (parsed && !Array.isArray(parsed) && typeof parsed === "object" && (parsed.avatar || parsed.ext_weapon || parsed.hair || parsed.ext_costume)) {
              var loaded = 0;
              ["avatar", "ext_weapon", "hair", "ext_costume"].forEach(function (k) {
                if (Array.isArray(parsed[k])) {
                  _data[k] = parsed[k];
                  loaded += parsed[k].length;
                }
              });
              if (parsed.meta) _cosmeticMeta = Object.assign({}, _cosmeticMeta, parsed.meta);
              _state.cosmetics.page = 1;
              render();
              _callbacks.onToast("cosmetics.json 통합 데이터 " + loaded + "건을 불러왔습니다.", "success");
              return;
            }
            if (!Array.isArray(parsed)) throw new Error("배열([...]) 또는 cosmetics.json 객체 형태여야 합니다.");
            if (tab === "equipment") {
              _data.equipment = adaptRawEquipment(parsed);
              _state.compareIds = [];
              _callbacks.onItemsChanged(_data.equipment);
            } else {
              _data[tab] = parsed;
              _state.cosmetics.page = 1;
            }
            render();
            _callbacks.onToast(tab + " 탭에 " + parsed.length + "건을 불러왔습니다.", "success");
          } catch (err) {
            _callbacks.onToast(err.message || "JSON 불러오기 실패", "warn");
          }
        };
        reader.readAsText(file);
      });
    }
  }

  function init(config) {
    var cfg = config || {};
    _data.equipment = Array.isArray(cfg.items) ? cfg.items.slice() : [];
    _data.ability = Array.isArray(cfg.abilities) ? cfg.abilities.slice() : [];
    _data.options = Array.isArray(cfg.options) ? cfg.options.slice() : [];
    var cos = hasCosmeticsPayload(cfg.cosmetics) ? cfg.cosmetics : null;
    if (cos) {
      applyCosmeticsPayload(cos);
    } else if (!isHttpEnv() && global.TW_FALLBACK_DATA && hasCosmeticsPayload(global.TW_FALLBACK_DATA.cosmetics)) {
      applyCosmeticsPayload(global.TW_FALLBACK_DATA.cosmetics);
    } else {
      _data.avatar = [];
      _data.ext_weapon = [];
      _data.hair = [];
      _data.ext_costume = [];
      _cosLoaded = false;
      _cosLoading = false;
      _cosLoadError = "";
    }
    _questsMap = cfg.questsMap instanceof Map ? cfg.questsMap : new Map();
    if (typeof cfg.onJumpToQuest === "function") _callbacks.onJumpToQuest = cfg.onJumpToQuest;
    if (typeof cfg.onToast === "function") _callbacks.onToast = cfg.onToast;
    if (typeof cfg.onSubTabChange === "function") _callbacks.onSubTabChange = cfg.onSubTabChange;
    if (typeof cfg.onToggleEquip === "function") _callbacks.onToggleEquip = cfg.onToggleEquip;
    if (typeof cfg.onOpenCalc === "function") _callbacks.onOpenCalc = cfg.onOpenCalc;
    if (typeof cfg.onTryInAvatarSim === "function") _callbacks.onTryInAvatarSim = cfg.onTryInAvatarSim;
    if (typeof cfg.isItemEquipped === "function") _callbacks.isItemEquipped = cfg.isItemEquipped;
    if (typeof cfg.getEquippedCount === "function") _callbacks.getEquippedCount = cfg.getEquippedCount;
    if (typeof cfg.onItemsChanged === "function") _callbacks.onItemsChanged = cfg.onItemsChanged;
    bindEvents();
    render();
  }

  function setSlotFilter(slot) {
    _state.activeSubTab = "equipment";
    _state.equipFilters.slot = SLOTS.indexOf(slot) >= 0 ? slot : "전체";
    _state.equipPage = 1;
    render();
    return true;
  }

  function setQuestsMap(map) {
    if (map instanceof Map) _questsMap = map;
  }

  function setActiveSubTab(tabKey) {
    var exists = SUB_TABS.some(function (t) { return t.key === tabKey; });
    if (!exists) return false;
    var changed = _state.activeSubTab !== tabKey;
    _state.activeSubTab = tabKey;
    if (isCosmeticTab(tabKey) && !_cosLoaded) ensureCosmeticsLoaded();
    render();
    if (changed) _callbacks.onSubTabChange(tabKey);
    return true;
  }

  function getActiveSubTab() {
    return _state.activeSubTab;
  }

  function closeAllModals() {
    closeItemModal();
    closeCompareModal();
  }

  function hasOpenModal() {
    var d = $("itemDetailModal");
    var c = $("compareModal");
    return Boolean((d && d.classList.contains("open")) || (c && c.classList.contains("open")));
  }

  function focusSearch() {
    var el = $("itemSearchInput");
    if (el) {
      el.focus();
      el.select();
    }
  }

  global.TWItems = {
    STAT_KEYS: STAT_KEYS,
    resolveItemStat: resolveItemStat,
    getItemLimitBadge: getItemLimitBadge,
    evaluateItemLimitCheck: evaluateItemLimitCheck,
    setStatDisplayMode: setStatDisplayMode,
    getStatDisplayMode: getStatDisplayMode,
    isIsoletSubSword: isIsoletSubSword,
    getItemById: getItemById,
    openItemModalById: openItemModalById,
    openCosmeticModal: openCosmeticModal,
    cosmeticRows: function (key) { return _data[key] || []; },
    tryCosmetic: tryCosmetic,
    cosmeticIconUrl: function (path) {
      return /^(?:avatar|ext_weapon|hair|ext_costume)\/[^<>:"\\?#]+\.(?:png|webp|gif|jpe?g)$/i.test(path || "") ?
        safeIconPath(path) : "";
    },
    getFilteredCosmetics: getFilteredCosmetics,
    ensureCosmeticsLoaded: ensureCosmeticsLoaded,
    setCosmeticsData: setCosmeticsData,
    closeAllModals: closeAllModals,
    hasOpenModal: hasOpenModal,
    setQuestsMap: setQuestsMap,
    setActiveSubTab: setActiveSubTab,
    getActiveSubTab: getActiveSubTab,
    setSlotFilter: setSlotFilter,
    focusSearch: focusSearch,
    render: render,
    init: init
  };
})(window);
