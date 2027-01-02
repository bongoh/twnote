/* TalesWeaver DB - Market & Trade Hub (Options A + B + C + D)
 * Tab 1 (prices): Reference Price Table (inline override) + Craft vs Buy Comparator
 * Tab 2 (appraise): Fair Value / Gear Appraisal Calculator
 * Tab 3 (parser): Copy-Paste Trade Post Parser (replaces OCR)
 * Tab 4 (ledger): Personal & Club/Google Sheets CSV Real-Trade Ledger
 * Plain global script (window.TWMarket) compatible with file:// and static hosting.
 */
(function (global) {
  "use strict";

  var STORAGE_KEY = "tw_db_market_state_v1";
  var LEGACY_BASE_UPDATED_AT = "2026-12-22";
  var GEAR_GROUPS = ["무기", "갑옷", "손목", "5셋", "아티팩트"];
  var FIVE_SET_SLOTS = ["투구", "머리", "몸", "손", "다리"];
  var UPGRADE_LABELS = {
    polish: "연마 / 광택", primaryMax: "주스탯 한계작", abilityMid: "중급 어빌리티",
    abilityBis: "최상급 세팅용 어빌리티", optionTransfer: "부가옵션 전이"
  };
  var SUB_TABS = [
    { key: "prices", label: "기준 시세 · 직작 비교" },
    { key: "appraise", label: "장비 적정가 계산기" },
    { key: "parser", label: "거래글 붙여넣기 파서" },
    { key: "ledger", label: "실거래 장부 · 시트 연동" }
  ];

  var SAMPLE_TRADE_TEXT = [
    "이클 대검 풀한계작 3연마 전설어빌 155억 팝니다",
    "이클립스 무기 노작 58괴 ㅍ",
    "어둠의 인장 10개 18억 삽니다",
    "경험의 정수 2,500만 구함",
    "최상급 인크립트 2.7괴 팝니다"
  ].join("\n");

  var SLOT_LABELS = [
    { id: "weapon", label: "무기" },
    { id: "armor", label: "갑옷" },
    { id: "sub", label: "손목 / 보조" },
    { id: "part", label: "부위 방어구" },
    { id: "artifact", label: "아티팩트" }
  ];

  var _data = null;
  var _state = null;
  var _ui = {
    activeSubTab: "prices",
    catFilter: "all",
    priceSearch: "",
    highlightItemId: "",
    recipeId: "",
    finishedPriceOverride: null,
    appraise: {
      tierId: "eclipse",
      slotId: "weapon",
      baseOverride: null,
      enchantId: "full_max",
      abil1Id: "legend_bis",
      abil2Id: "highest",
      polishStep: 2,
      sienaPct: 5,
      coreLv: 5,
      optionId: "high",
      deprecPct: 75,
      askingEok: 145
    },
    parserText: "",
    parsedRows: [],
    ledgerSearch: "",
    ledgerType: "all"
  };

  var _cbs = {
    onSubTabChange: function () {},
    onOpenCalcTab: function () {},
    onToast: function () {},
    downloadJsonFile: null
  };
  var _bound = false;
  var _tabsBound = false;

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

  function getData() {
    if (_data && Array.isArray(_data.items)) return _data;
    var fb = global.TW_FALLBACK_DATA && global.TW_FALLBACK_DATA.marketData;
    return fb || { version: "2026.12", updatedAt: "-", note: "", categories: [], items: [], craftRecipes: [], appraisalPresets: {} };
  }

  function defaultState() {
    return {
      overrides: {},
      gearOverrides: {},
      upgradeOverrides: {},
      baseUpdatedAt: getData().updatedAt || "",
      wonPerEok: 0,
      ledger: [],
      sheetUrl: "",
      sheetLastSync: ""
    };
  }

  function loadState(backup) {
    try {
      var raw = global.localStorage && global.localStorage.getItem(STORAGE_KEY);
      if (!backup && !raw) return defaultState();
      var p = backup || JSON.parse(raw);
      var overrides = readOverrides(p && p.overrides);
      return {
        overrides: overrides,
        gearOverrides: readOverrides(p && p.gearOverrides),
        upgradeOverrides: readOverrides(p && p.upgradeOverrides),
        baseUpdatedAt: (p && p.baseUpdatedAt) || (Object.keys(overrides).length ? LEGACY_BASE_UPDATED_AT : defaultState().baseUpdatedAt),
        wonPerEok: Math.max(0, Number(p && p.wonPerEok) || 0),
        ledger: Array.isArray(p && p.ledger) ? p.ledger : [],
        sheetUrl: typeof (p && p.sheetUrl) === "string" ? p.sheetUrl : "",
        sheetLastSync: typeof (p && p.sheetLastSync) === "string" ? p.sheetLastSync : ""
      };
    } catch (_) {
      return defaultState();
    }
  }

  function saveState() {
    if (!_state) return;
    try {
      if (global.localStorage) {
        global.localStorage.setItem(STORAGE_KEY, JSON.stringify(_state));
      }
    } catch (_) {
      // Ignore quota or private-mode errors
    }
  }

  function readOverrides(value) {
    return value && typeof value === "object" && !Array.isArray(value) ? value : {};
  }

  function getState() {
    if (!_state) _state = loadState();
    return _state;
  }

  function countOverrides(st) {
    return Object.keys(st.overrides).length + Object.keys(st.gearOverrides).length + Object.keys(st.upgradeOverrides).length;
  }

  function priceOverridesChanged() {
    saveState();
    if (global.TWBuild && typeof global.TWBuild.render === "function") global.TWBuild.render();
    if (global.TWAdvisorChat && typeof global.TWAdvisorChat.refresh === "function") global.TWAdvisorChat.refresh();
  }

  function resolvePrice(overrides, key, base) {
    var val = Object.prototype.hasOwnProperty.call(overrides, key) ? overrides[key] : base;
    if (typeof val === "number" && isFinite(val) && val >= 0) return val;
    return typeof base === "number" && isFinite(base) && base >= 0 ? base : 0;
  }

  function getGearBenchmarkPriceEok(tier, slotKey, grade) {
    var group = FIVE_SET_SLOTS.indexOf(slotKey) >= 0 ? "5셋" : slotKey;
    var benchmarks = getData().gearBenchmarks || {};
    var row = benchmarks[tier] && benchmarks[tier][group];
    return resolvePrice(getState().gearOverrides, [tier, group, grade].join("|"), row && row[grade]);
  }

  function getUpgradeCostEok(key) {
    return resolvePrice(getState().upgradeOverrides, key, (getData().upgradeCosts || {})[key]);
  }

  function getDiscordSyncMeta() {
    var meta = getData().discordSync || {};
    var pending = Array.isArray(meta.pendingAnomalies) ? meta.pendingAnomalies.slice() : [];
    return { lastMessageId: meta.lastMessageId || "", syncedAt: meta.syncedAt || "", pendingAnomalies: pending };
  }

  function fmtEok(val) {
    var n = Number(val);
    if (!Number.isFinite(n)) return "0억";
    var abs = Math.abs(n);
    var sign = n < 0 ? "-" : "";
    if (abs >= 100) return sign + Math.round(abs).toLocaleString("ko-KR") + "억";
    if (abs >= 1) return sign + (Math.round(abs * 10) / 10).toLocaleString("ko-KR") + "억";
    if (abs === 0) return "0억";
    var man = Math.round(abs * 10000);
    return sign + man.toLocaleString("ko-KR") + "만";
  }

  function fmtWonNote(eok) {
    var won = getState().wonPerEok || 0;
    if (!won || !Number.isFinite(eok)) return "";
    return "약 " + Math.round(eok * won).toLocaleString("ko-KR") + "원";
  }

  function getMarketItems() {
    return getData().items || [];
  }

  function getItemById(id) {
    var items = getMarketItems();
    for (var i = 0; i < items.length; i++) {
      if (items[i].id === id) return items[i];
    }
    return null;
  }

  function getEffectivePrice(itemId) {
    var st = getState();
    var item = getItemById(itemId);
    if (Object.prototype.hasOwnProperty.call(st.overrides, itemId)) {
      var ov = Number(st.overrides[itemId]);
      if (Number.isFinite(ov) && ov >= 0) return ov;
    }
    return item ? (Number(item.avgEok) || 0) : 0;
  }

  function getCategoryLabel(catId) {
    var cats = getData().categories || [];
    for (var i = 0; i < cats.length; i++) {
      if (cats[i].id === catId) return cats[i].label;
    }
    return catId;
  }

  function todayIso() {
    if (global.TWState && global.TWState.getKstDailyKey) return global.TWState.getKstDailyKey();
    var d = new Date();
    return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  }

  /* ==========================================================================
   * Pure Calculation & Parsing Helpers (exported for unit tests)
   * ========================================================================== */

  function calculateAppraisal(input) {
    var ap = getData().appraisalPresets || {};
    var tiers = ap.tiers || [];
    var enchants = ap.enchantAdds || [];
    var abils = ap.abilityAdds || [];
    var polishes = ap.polishAdds || [];
    var options = ap.optionAdds || [];

    var tierObj = tiers.find(function (t) { return t.id === input.tierId; }) || tiers[0] || { slots: {} };
    var slotBase = (tierObj.slots && tierObj.slots[input.slotId] !== undefined) ? Number(tierObj.slots[input.slotId]) : 50;
    var baseEok = (input.baseOverride !== null && input.baseOverride !== undefined && input.baseOverride !== "" && Number.isFinite(Number(input.baseOverride)))
      ? Math.max(0, Number(input.baseOverride))
      : slotBase;

    var encObj = enchants.find(function (e) { return e.id === input.enchantId; }) || enchants[0] || { addEok: 0, label: "노작" };
    var ab1Obj = abils.find(function (a) { return a.id === input.abil1Id; }) || abils[0] || { addEok: 0, label: "없음" };
    var ab2Obj = abils.find(function (a) { return a.id === input.abil2Id; }) || abils[0] || { addEok: 0, label: "없음" };
    var polObj = polishes.find(function (p) { return Number(p.step) === Number(input.polishStep); }) || polishes[0] || { addEok: 0, label: "0단계" };
    var optObj = options.find(function (o) { return o.id === input.optionId; }) || options[0] || { addEok: 0, label: "없음" };

    var sienaPct = Math.max(0, Math.min(20, Number(input.sienaPct) || 0));
    var sienaAdd = Math.round(sienaPct * 2.2 * 10) / 10;
    var coreLv = Math.max(0, Math.min(10, Number(input.coreLv) || 0));
    var coreAdd = Math.round(coreLv * 1.6 * 10) / 10;

    var tierScale = tierObj.id === "aquilus" ? 0.45 : (tierObj.id === "abyss" ? 0.72 : (tierObj.id === "secris" ? 1.45 : 1));
    var encAdd = Math.round((Number(encObj.addEok) || 0) * tierScale * 10) / 10;
    var abAdd = Math.round(((Number(ab1Obj.addEok) || 0) + (Number(ab2Obj.addEok) || 0)) * 10) / 10;
    var polAdd = Math.round((Number(polObj.addEok) || 0) * 10) / 10;
    var optAdd = Math.round((Number(optObj.addEok) || 0) * 10) / 10;

    var costTotal = Math.round((baseEok + encAdd + abAdd + polAdd + optAdd + sienaAdd + coreAdd) * 10) / 10;
    var addOnly = Math.max(0, costTotal - baseEok);
    var deprec = Math.max(0.4, Math.min(1.0, (Number(input.deprecPct) || 75) / 100));
    var fairMid = Math.round((baseEok * 0.92 + addOnly * deprec) * 10) / 10;
    var fairLow = Math.round(fairMid * 0.9 * 10) / 10;
    var fairHigh = Math.round(fairMid * 1.1 * 10) / 10;

    var asking = Math.max(0, Number(input.askingEok) || 0);
    var diff = Math.round((asking - fairMid) * 10) / 10;
    var diffPct = fairMid > 0 ? Math.round((diff / fairMid) * 100) : 0;

    var verdict = { key: "none", label: "호가 입력 대기", note: "매물 호가를 입력하면 적정가 대비 꿀매/고평가 여부를 판정합니다." };
    if (asking > 0 && fairMid > 0) {
      if (asking <= fairLow) {
        verdict = { key: "bargain", label: "꿀매 추천", note: "적정가 대비 " + fmtEok(Math.abs(diff)) + " (" + Math.abs(diffPct) + "%) 저렴합니다." };
      } else if (asking <= fairHigh) {
        verdict = { key: "fair", label: "적정 시세", note: "감가 반영 적정가 범위(" + fmtEok(fairLow) + " ~ " + fmtEok(fairHigh) + ") 안입니다." };
      } else {
        verdict = { key: "expensive", label: "고평가 주의", note: "적정가 대비 " + fmtEok(diff) + " (+" + diffPct + "%) 높습니다. 네고 또는 다른 매물을 권장합니다." };
      }
    }

    return {
      baseEok: baseEok,
      encAdd: encAdd,
      abAdd: abAdd,
      polAdd: polAdd,
      optAdd: optAdd,
      sienaAdd: sienaAdd,
      coreAdd: coreAdd,
      costTotal: costTotal,
      fairLow: fairLow,
      fairMid: fairMid,
      fairHigh: fairHigh,
      askingEok: asking,
      diffEok: diff,
      diffPct: diffPct,
      verdict: verdict,
      slotBase: slotBase
    };
  }

  function parsePriceEokFromText(line) {
    var s = String(line || "").replace(/,/g, "");
    // Check 만 / 천만 / 억 / 괴 patterns
    var mEok = s.match(/(\d+(?:\.\d+)?)\s*(?:억|괴)/);
    if (mEok) {
      return { priceEok: Math.round(Number(mEok[1]) * 100) / 100, rawPrice: mEok[0] };
    }
    var mCheonMan = s.match(/(\d+(?:\.\d+)?)\s*천만?/);
    if (mCheonMan) {
      return { priceEok: Math.round(Number(mCheonMan[1]) * 0.1 * 1000) / 1000, rawPrice: mCheonMan[0] };
    }
    var mMan = s.match(/(\d+(?:\.\d+)?)\s*만/);
    if (mMan) {
      return { priceEok: Math.round((Number(mMan[1]) / 10000) * 10000) / 10000, rawPrice: mMan[0] };
    }
    return { priceEok: 0, rawPrice: "" };
  }

  function parseTradeText(rawText, overrideItems) {
    var items = Array.isArray(overrideItems) ? overrideItems : getMarketItems();
    var lines = String(rawText || "").split(/\r?\n/);
    var out = [];

    // Build alias list sorted by length desc for longest match
    var matchPool = [];
    items.forEach(function (it) {
      matchPool.push({ key: it.name.toLowerCase().replace(/\s+/g, ""), item: it, raw: it.name });
      (it.aliases || []).forEach(function (al) {
        if (al) matchPool.push({ key: String(al).toLowerCase().replace(/\s+/g, ""), item: it, raw: al });
      });
    });
    matchPool.sort(function (a, b) { return b.key.length - a.key.length; });

    lines.forEach(function (origLine, idx) {
      var line = origLine.trim();
      if (!line) return;

      var priceInfo = parsePriceEokFromText(line);
      var lower = line.toLowerCase();
      var compact = lower.replace(/\s+/g, "");

      var tradeType = "sell";
      if (/(삽니다|구매|구함|구해요|삼\s*$|ㅅ\s*$|\bbuy\b)/i.test(line)) {
        tradeType = "buy";
      } else if (/(팝니다|판매|처분|팜\s*$|ㅍ\s*$|\bsell\b)/i.test(line)) {
        tradeType = "sell";
      }

      var matched = null;
      for (var i = 0; i < matchPool.length; i++) {
        if (matchPool[i].key.length >= 2 && compact.indexOf(matchPool[i].key) >= 0) {
          matched = matchPool[i].item;
          break;
        }
      }

      var opts = [];
      var optRe = /(풀한계작|주스탯\s*한계작|복합\s*한계작|명크\s*한계작|한계작|노작|완작|풀작|\d+연마|\d+광택|연마|광택|시에나\s*\d+%?|전설\s*어빌|최상급\s*어빌|상급\s*어빌|코어\s*\+?\d+|\+\d+강?)/g;
      var mOpt;
      while ((mOpt = optRe.exec(line)) !== null) {
        if (opts.indexOf(mOpt[1]) < 0) opts.push(mOpt[1]);
      }

      var qtyMatch = line.match(/(\d+)\s*(?:개|장|묶음|세트|자루|벌)/);
      var qtyNote = qtyMatch ? qtyMatch[0] : "";

      var fallbackName = line
        .replace(/(\d+(?:[.,]\d+)?)\s*(?:억|괴|천만?|만)/g, "")
        .replace(/(팝니다|삽니다|판매|구매|구함|처분|ㅍ|ㅅ|팜|삼)/g, "")
        .replace(optRe, "")
        .replace(/\s+/g, " ")
        .trim()
        .slice(0, 32);

      out.push({
        uid: "p_" + idx + "_" + Math.floor(Math.random() * 10000),
        selected: priceInfo.priceEok > 0,
        itemId: matched ? matched.id : "",
        itemName: matched ? matched.name : (fallbackName || "미분류 품목"),
        optionText: [opts.join(" · "), qtyNote].filter(Boolean).join(" / "),
        priceEok: priceInfo.priceEok,
        tradeType: tradeType,
        rawLine: line
      });
    });

    return out;
  }

  // RFC-4180 compatible minimal CSV parser
  function parseCsvRows(csvText) {
    var rows = [];
    var row = [];
    var cur = "";
    var inQuotes = false;
    var src = String(csvText || "").replace(/^\uFEFF/, "");
    for (var i = 0; i < src.length; i++) {
      var ch = src[i];
      if (inQuotes) {
        if (ch === '"') {
          if (src[i + 1] === '"') {
            cur += '"';
            i++;
          } else {
            inQuotes = false;
          }
        } else {
          cur += ch;
        }
      } else {
        if (ch === '"') {
          inQuotes = true;
        } else if (ch === ",") {
          row.push(cur.trim());
          cur = "";
        } else if (ch === "\n") {
          row.push(cur.trim());
          if (row.some(function (c) { return c !== ""; })) rows.push(row);
          row = [];
          cur = "";
        } else if (ch !== "\r") {
          cur += ch;
        }
      }
    }
    row.push(cur.trim());
    if (row.some(function (c) { return c !== ""; })) rows.push(row);
    return rows;
  }

  /* ==========================================================================
   * Renderers
   * ========================================================================== */

  function renderSubTabs() {
    var host = $("marketSubTabs");
    if (!host) return;
    host.innerHTML = SUB_TABS.map(function (t) {
      var act = _ui.activeSubTab === t.key;
      return '<button type="button" class="calc-subtab' + (act ? " active" : "") + '" data-mk-subtab="' + esc(t.key) + '">' + esc(t.label) + "</button>";
    }).join("");
  }

  function renderBenchmarkPanels() {
    function priceInput(kind, key, label, value, isOverridden) {
      return '<input type="number" min="0" step="any" class="mk-price-input" data-mk-benchmark="' + esc(kind) +
        '" data-mk-price-key="' + esc(key) + '" value="' + esc(value) + '" aria-label="' + esc(label + " (억)") + '"' +
        (isOverridden ? ' title="내 수정값 · 비우면 공용 기준가 적용"' : "") + ' />';
    }

    var st = getState();
    var tiers = getData().gearBenchmarks || {};
    var gearRows = Object.keys(tiers).map(function (tier) {
      return GEAR_GROUPS.map(function (group) {
        var prices = ["base", "max"].map(function (grade) {
          var key = [tier, group, grade].join("|");
          var label = tier + " " + group + (grade === "base" ? " 노작" : " 실전 한계작");
          return "<td>" + priceInput("gear", key, label, getGearBenchmarkPriceEok(tier, group, grade),
            Object.prototype.hasOwnProperty.call(st.gearOverrides, key)) + "</td>";
        }).join("");
        return "<tr><th scope=\"row\">" + esc(tier) + "</th><td>" + esc(group) + "</td>" + prices + "</tr>";
      }).join("");
    }).join("");
    var upgradeRows = Object.keys(UPGRADE_LABELS).map(function (key) {
      var label = UPGRADE_LABELS[key];
      return '<tr><th scope="row">' + esc(label) + "</th><td>" + priceInput("upgrade", key, label, getUpgradeCostEok(key),
        Object.prototype.hasOwnProperty.call(st.upgradeOverrides, key)) + "</td></tr>";
    }).join("");
    return '<div class="mk-panel">' +
      '<span class="mk-meta-pill" id="mkDiscordSyncBadge">최근 디스코드 동기화 · ' + esc(getDiscordSyncMeta().syncedAt || "기록 없음") + "</span>" +
      '<details id="mkGearDetails"><summary>장비 완제품 기준가 (억)</summary><div class="mk-table-wrap">' +
      '<table class="mk-table" id="mkGearBenchmarkTable"><thead><tr><th>티어</th><th>부위군</th><th>노작 / 떡작</th><th>실전 한계작</th></tr></thead><tbody>' + gearRows + "</tbody></table></div></details>" +
      '<details id="mkUpgradeDetails"><summary>강화·연마·어빌 단가 (억)</summary><div class="mk-table-wrap">' +
      '<table class="mk-table"><thead><tr><th>항목</th><th>단가</th></tr></thead><tbody>' + upgradeRows + "</tbody></table></div></details>" +
      "</div>";
  }

  function dropReferences(id) {
    var catalog = global.TWItemCatalog;
    var drops = catalog && catalog.marketDrops(id);
    if (!drops || !drops.length) return "";
    return '<details class="mk-sub-note"><summary>보스 공략 수급처</summary><ul>' + drops.map(function (drop) {
      var source = drop.source;
      return '<li><button type="button" class="link-btn" data-item-nav="boss" data-item-target="' +
        esc(source.action.target) + '">' + esc(source.name) + '</button> ' +
        (drop.itemId ? '<button type="button" class="link-btn" data-item-entry="' + esc(drop.itemId) +
          '">' + esc(drop.dropName) + '</button>' : esc(drop.dropName)) +
        (source.dropAction ? ' · ' + esc(source.dropAction) : "") + '</li>';
    }).join("") + '</ul></details>';
  }

  function renderPricesTabHtml() {
    var d = getData();
    var st = getState();
    var items = getMarketItems();
    var overrideCount = countOverrides(st);
    var hasNewBase = overrideCount > 0 && Boolean(d.updatedAt) && st.baseUpdatedAt !== d.updatedAt;
    var q = _ui.priceSearch.trim().toLowerCase();

    var filtered = items.filter(function (it) {
      if (_ui.catFilter !== "all" && it.category !== _ui.catFilter) return false;
      if (q) {
        var hay = (it.name + " " + (it.aliases || []).join(" ") + " " + (it.note || "")).toLowerCase();
        if (hay.indexOf(q) < 0) return false;
      }
      return true;
    });

    var catChips = [{ id: "all", label: "전체 (" + items.length + ")" }].concat(d.categories || []).map(function (c) {
      return '<button type="button" class="chip' + (_ui.catFilter === c.id ? " active" : "") + '" data-mk-cat="' + esc(c.id) + '">' + esc(c.label) + "</button>";
    }).join("");

    var rowsHtml = filtered.length
      ? filtered.map(function (it) {
          var isOv = Object.prototype.hasOwnProperty.call(st.overrides, it.id);
          var eff = getEffectivePrice(it.id);
          var trLabel = it.trend === "up" ? "▲ 상승" : (it.trend === "down" ? "▼ 하락" : "━ 보합");
          var hlCls = _ui.highlightItemId === it.id ? " is-highlight" : "";
          var wonNote = fmtWonNote(eff);
          return (
            '<tr class="' + (isOv ? "is-overridden" : "") + hlCls + '">' +
              '<td><strong>' + esc(it.name) + '</strong><div class="mk-sub-note">' + esc(it.note || "") + "</div>" + dropReferences(it.id) + "</td>" +
              '<td><span class="mk-cat-pill">' + esc(getCategoryLabel(it.category)) + "</span></td>" +
              '<td><span class="mk-trend-badge is-' + esc(it.trend || "flat") + '">' + trLabel + "</span></td>" +
              '<td class="mk-num">' + fmtEok(it.minEok) + " ~ " + fmtEok(it.maxEok) + '<div class="mk-sub-note">기준 ' + fmtEok(it.avgEok) + " / " + esc(it.unit || "개") + "</div></td>" +
              '<td class="mk-price-cell">' +
                '<div class="mk-price-edit">' +
                  '<input type="number" step="0.01" min="0" class="mk-price-input" data-mk-ov="' + esc(it.id) + '" value="' + esc(String(eff)) + '" aria-label="' + esc(it.name) + ' 내 시세(억)" />' +
                  '<span class="mk-unit">억</span>' +
                  (isOv ? '<button type="button" class="btn btn-sm mk-reset-btn" data-mk-ov-reset="' + esc(it.id) + '" title="기준가로 복원">복원</button>' : "") +
                "</div>" +
                (wonNote ? '<div class="mk-sub-note">' + esc(wonNote) + "</div>" : "") +
              "</td>" +
            "</tr>"
          );
        }).join("")
      : '<tr><td colspan="5" class="in-empty-cell">검색 조건에 맞는 품목이 없습니다.</td></tr>';

    // Craft vs Buy panel
    var recipes = d.craftRecipes || [];
    if (!_ui.recipeId && recipes[0]) _ui.recipeId = recipes[0].id;
    var rcp = recipes.find(function (r) { return r.id === _ui.recipeId; }) || recipes[0];
    var craftHtml = "";
    if (rcp) {
      var matTotal = 0;
      var matRows = (rcp.materials || []).map(function (m) {
        var unitP = getEffectivePrice(m.itemId);
        var sub = Math.round(unitP * m.qty * 100) / 100;
        matTotal += sub;
        return (
          "<tr>" +
            "<td>" + esc(m.label) + "</td>" +
            '<td class="mk-num">' + m.qty.toLocaleString("ko-KR") + "</td>" +
            '<td class="mk-num">' + fmtEok(unitP) + "</td>" +
            '<td class="mk-num"><b>' + fmtEok(sub) + "</b></td>" +
          "</tr>"
        );
      }).join("");
      var fee = Number(rcp.extraFeeEok) || 0;
      var totalCraft = Math.round((matTotal + fee) * 100) / 100;
      var finPrice = (_ui.finishedPriceOverride !== null && _ui.finishedPriceOverride !== "" && Number.isFinite(Number(_ui.finishedPriceOverride)))
        ? Math.max(0, Number(_ui.finishedPriceOverride))
        : (Number(rcp.defaultFinishedEok) || 0);
      var diff = Math.round((finPrice - totalCraft) * 100) / 100;
      var vCls = Math.abs(diff) <= totalCraft * 0.05 ? "is-even" : (diff > 0 ? "is-craft" : "is-buy");
      var vTitle = Math.abs(diff) <= totalCraft * 0.05
        ? "직작 ≈ 완제품 비슷함"
        : (diff > 0 ? "직작 이득 약 " + fmtEok(diff) : "완제품 구매 이득 약 " + fmtEok(Math.abs(diff)));

      var rcpOpts = recipes.map(function (r) {
        return '<option value="' + esc(r.id) + '"' + (r.id === rcp.id ? " selected" : "") + ">" + esc(r.name) + "</option>";
      }).join("");

      craftHtml =
        '<div class="mk-panel mk-craft-panel">' +
          '<div class="mk-panel-head">' +
            '<div><h3>직작 vs 완제품 구매 손익 비교</h3><p class="muted-note">위 시세표의 내 수정 단가가 자동으로 반영됩니다.</p></div>' +
            '<div class="mk-panel-btns">' +
              '<button type="button" class="btn btn-sm btn-soft" data-mk-calc="equipment">장비 재료 계산기</button>' +
              '<button type="button" class="btn btn-sm" data-mk-calc="encrypt">인크립트 최적화</button>' +
            "</div>" +
          "</div>" +
          '<div class="mk-craft-grid">' +
            '<div class="mk-craft-left">' +
              '<div class="mk-form-row">' +
                '<label class="mk-field"><span>비교 레시피</span><select id="mkRecipeSelect" class="select-input">' + rcpOpts + "</select></label>" +
                '<label class="mk-field"><span>완제품 매물 시세 (억)</span><input type="number" step="0.1" min="0" id="mkFinishedPriceInput" class="text-input" value="' + esc(String(finPrice)) + '" /></label>' +
              "</div>" +
              '<div class="mk-table-wrap"><table class="mk-table is-compact"><thead><tr><th>재료</th><th>수량</th><th>단가</th><th>소계</th></tr></thead><tbody>' +
                matRows +
                '<tr class="mk-fee-row"><td colspan="3">수수료 · 실패 기댓값 여유분</td><td class="mk-num"><b>' + fmtEok(fee) + "</b></td></tr>" +
              "</tbody></table></div>" +
            "</div>" +
            '<div class="mk-verdict-card ' + vCls + '">' +
              '<span class="mk-verdict-eyebrow">실시간 손익 판정</span>' +
              '<strong>' + esc(vTitle) + "</strong>" +
              '<div class="mk-verdict-nums">' +
                '<div><span>예상 직작 총액</span><b>' + fmtEok(totalCraft) + "</b></div>" +
                '<div><span>완제품 매물가</span><b>' + fmtEok(finPrice) + "</b></div>" +
              "</div>" +
              '<p class="mk-verdict-note">' + esc(rcp.note || "") + "</p>" +
            "</div>" +
          "</div>" +
        "</div>";
    }

    return (
      '<div class="mk-wrap">' +
        '<div class="mk-summary-bar">' +
          '<div class="mk-sum-left">' +
            '<span class="mk-meta-pill">기준일 ' + esc(d.updatedAt || "-") + "</span>" +
            '<span class="mk-meta-pill">1괴 = 1억 시드</span>' +
            '<span class="mk-meta-pill" id="mkOverrideCount">내 수정 ' + overrideCount + "개</span>" +
            '<label class="mk-won-label"><span>1억당 원화(선택)</span><input type="number" min="0" step="100" id="mkWonInput" class="mk-won-input" placeholder="예: 9000" value="' + esc(st.wonPerEok ? String(st.wonPerEok) : "") + '" /></label>' +
          "</div>" +
          '<div class="mk-sum-right">' +
            '<button type="button" class="btn btn-sm" data-mk-action="export-prices">내 시세 백업</button>' +
            '<label class="btn btn-sm" style="cursor:pointer;">불러오기<input type="file" id="mkImportPricesInput" accept=".json,application/json" hidden /></label>' +
            '<button type="button" class="btn btn-sm btn-danger" id="mkResetOverrides" data-mk-action="reset-overrides"' +
              (overrideCount > 0 ? "" : " hidden") + '>수정값 초기화</button>' +
          "</div>" +
        "</div>" +
        '<p class="mk-note-banner">' + esc(d.note || "") + "</p>" +
        (hasNewBase ? '<div class="mk-note-banner" id="mkNewBaseNotice">새 공용 시세가 반영되었습니다 <button type="button" class="btn btn-sm" data-mk-action="reset-overrides">공용 최신 시세로 초기화</button></div>' : "") +
        renderBenchmarkPanels() +
        craftHtml +
        '<div class="mk-panel">' +
          '<div class="mk-filter-bar">' +
            '<div class="mk-chip-row">' + catChips + "</div>" +
            '<input type="search" id="mkPriceSearchInput" class="text-input mk-search-input" placeholder="품목명 · 약어 검색 (예: 이클, 경정, 12강)" value="' + esc(_ui.priceSearch) + '" />' +
          "</div>" +
          '<div class="mk-table-wrap">' +
            '<table class="mk-table"><thead><tr><th>품목명 / 비고</th><th>분류</th><th>추세</th><th>기준 범위 (억)</th><th>내 시세 (수정 가능)</th></tr></thead><tbody>' +
              rowsHtml +
            "</tbody></table>" +
          "</div>" +
        "</div>" +
      "</div>"
    );
  }

  function renderAppraiseTabHtml() {
    var ap = getData().appraisalPresets || {};
    var a = _ui.appraise;
    var res = calculateAppraisal(a);

    var tierOpts = (ap.tiers || []).map(function (t) {
      return '<option value="' + esc(t.id) + '"' + (t.id === a.tierId ? " selected" : "") + ">" + esc(t.label) + "</option>";
    }).join("");
    var slotOpts = SLOT_LABELS.map(function (s) {
      return '<option value="' + esc(s.id) + '"' + (s.id === a.slotId ? " selected" : "") + ">" + esc(s.label) + "</option>";
    }).join("");
    var encOpts = (ap.enchantAdds || []).map(function (e) {
      return '<option value="' + esc(e.id) + '"' + (e.id === a.enchantId ? " selected" : "") + ">" + esc(e.label) + "</option>";
    }).join("");
    var abOpts = function (sel) {
      return (ap.abilityAdds || []).map(function (ab) {
        return '<option value="' + esc(ab.id) + '"' + (ab.id === sel ? " selected" : "") + ">" + esc(ab.label + " (+" + fmtEok(ab.addEok) + ")") + "</option>";
      }).join("");
    };
    var polOpts = (ap.polishAdds || []).map(function (p) {
      return '<option value="' + p.step + '"' + (Number(p.step) === Number(a.polishStep) ? " selected" : "") + ">" + esc(p.label + " (+" + fmtEok(p.addEok) + ")") + "</option>";
    }).join("");
    var optOpts = (ap.optionAdds || []).map(function (o) {
      return '<option value="' + esc(o.id) + '"' + (o.id === a.optionId ? " selected" : "") + ">" + esc(o.label + " (+" + fmtEok(o.addEok) + ")") + "</option>";
    }).join("");

    var parts = [
      { label: "기준 노작가", val: res.baseEok },
      { label: "한계작 추가", val: res.encAdd },
      { label: "어빌리티 1+2", val: res.abAdd },
      { label: "연마 / 광택", val: res.polAdd },
      { label: "부가옵션", val: res.optAdd },
      { label: "시에나", val: res.sienaAdd },
      { label: "코어 강화", val: res.coreAdd }
    ];
    var barRows = parts.map(function (pt) {
      var pct = res.costTotal > 0 ? Math.round((pt.val / res.costTotal) * 100) : 0;
      return (
        '<div class="mk-bar-row">' +
          '<span>' + esc(pt.label) + "</span>" +
          '<div class="mk-bar-track"><div class="mk-bar-fill" style="width:' + pct + '%"></div></div>' +
          '<b>' + fmtEok(pt.val) + " (" + pct + "%)</b>" +
        "</div>"
      );
    }).join("");

    return (
      '<div class="mk-wrap">' +
        '<div class="mk-appraise-layout">' +
          '<div class="mk-panel">' +
            '<div class="mk-panel-head"><h3>장비 매물 옵션 입력</h3><span class="muted-note">API 없이 매물 적정가와 꿀매 여부를 즉시 판정합니다.</span></div>' +
            '<div class="mk-form-grid-2">' +
              '<label class="mk-field"><span>장비 티어</span><select data-mk-ap="tierId" class="select-input">' + tierOpts + "</select></label>" +
              '<label class="mk-field"><span>부위</span><select data-mk-ap="slotId" class="select-input">' + slotOpts + "</select></label>" +
              '<label class="mk-field"><span>기준 노작가 (억 · 비우면 기본 ' + fmtEok(res.slotBase) + ')</span><input type="number" step="0.5" min="0" data-mk-ap="baseOverride" class="text-input" placeholder="' + esc(String(res.slotBase)) + '" value="' + esc(a.baseOverride === null ? "" : String(a.baseOverride)) + '" /></label>' +
              '<label class="mk-field"><span>한계작 단계</span><select data-mk-ap="enchantId" class="select-input">' + encOpts + "</select></label>" +
              '<label class="mk-field"><span>어빌리티 1</span><select data-mk-ap="abil1Id" class="select-input">' + abOpts(a.abil1Id) + "</select></label>" +
              '<label class="mk-field"><span>어빌리티 2</span><select data-mk-ap="abil2Id" class="select-input">' + abOpts(a.abil2Id) + "</select></label>" +
              '<label class="mk-field"><span>연마 / 광택</span><select data-mk-ap="polishStep" class="select-input">' + polOpts + "</select></label>" +
              '<label class="mk-field"><span>부가옵션 등급</span><select data-mk-ap="optionId" class="select-input">' + optOpts + "</select></label>" +
              '<label class="mk-field"><span>시에나 수치 (%)</span><input type="number" min="0" max="20" step="0.5" data-mk-ap="sienaPct" class="text-input" value="' + esc(String(a.sienaPct)) + '" /></label>' +
              '<label class="mk-field"><span>코어 강화 (+Lv)</span><input type="number" min="0" max="10" step="1" data-mk-ap="coreLv" class="text-input" value="' + esc(String(a.coreLv)) + '" /></label>' +
            "</div>" +
            '<div class="mk-deprec-box">' +
              '<div class="mk-deprec-head"><span>중고 작 감가율: <b>' + a.deprecPct + "%</b></span>" +
                '<div class="mk-chip-row">' +
                  '<button type="button" class="chip' + (a.deprecPct === 65 ? " active" : "") + '" data-mk-deprec="65">급처 65%</button>' +
                  '<button type="button" class="chip' + (a.deprecPct === 75 ? " active" : "") + '" data-mk-deprec="75">평균 75%</button>' +
                  '<button type="button" class="chip' + (a.deprecPct === 85 ? " active" : "") + '" data-mk-deprec="85">인기 85%</button>' +
                "</div>" +
              "</div>" +
              '<input type="range" min="45" max="100" step="5" data-mk-ap="deprecPct" value="' + a.deprecPct + '" class="mk-range" />' +
            "</div>" +
            '<label class="mk-field"><span>판매자 호가 / 내가 본 매물가 (억)</span><input type="number" step="0.5" min="0" data-mk-ap="askingEok" class="text-input mk-ask-input" value="' + esc(String(a.askingEok)) + '" /></label>' +
          "</div>" +

          '<div class="mk-panel mk-ap-result">' +
            '<div class="mk-verdict-pill is-' + esc(res.verdict.key) + '">' + esc(res.verdict.label) + "</div>" +
            '<div class="mk-ap-big">' + fmtEok(res.fairLow) + " ~ " + fmtEok(res.fairHigh) + "</div>" +
            '<p class="mk-verdict-note">적정가 중심값 <b>' + fmtEok(res.fairMid) + "</b> · " + esc(res.verdict.note) + "</p>" +
            '<div class="mk-ap-kpis">' +
              '<div><span>원가 합산 (신작)</span><b>' + fmtEok(res.costTotal) + "</b></div>" +
              '<div><span>매물 호가</span><b>' + fmtEok(res.askingEok) + "</b></div>" +
              '<div><span>중고 절약액</span><b>' + fmtEok(Math.max(0, res.costTotal - res.askingEok)) + "</b></div>" +
            "</div>" +
            '<div class="mk-bar-list">' + barRows + "</div>" +
          "</div>" +
        "</div>" +
      "</div>"
    );
  }

  function renderParserTabHtml() {
    var rows = _ui.parsedRows || [];
    var previewHtml = "";
    if (rows.length > 0) {
      var trs = rows.map(function (r, idx) {
        return (
          "<tr>" +
            '<td><input type="checkbox" data-mk-pchk="' + idx + '"' + (r.selected ? " checked" : "") + " /></td>" +
            '<td><select class="select-input mk-mini-sel" data-mk-pfield="tradeType" data-idx="' + idx + '">' +
              '<option value="sell"' + (r.tradeType === "sell" ? " selected" : "") + ">판매</option>" +
              '<option value="buy"' + (r.tradeType === "buy" ? " selected" : "") + ">구매</option>" +
            "</select></td>" +
            '<td><input type="text" class="text-input mk-mini-in" data-mk-pfield="itemName" data-idx="' + idx + '" value="' + esc(r.itemName) + '" /></td>' +
            '<td><input type="text" class="text-input mk-mini-in" data-mk-pfield="optionText" data-idx="' + idx + '" value="' + esc(r.optionText) + '" placeholder="옵션" /></td>' +
            '<td><input type="number" step="0.01" min="0" class="mk-price-input" data-mk-pfield="priceEok" data-idx="' + idx + '" value="' + esc(String(r.priceEok)) + '" /></td>' +
          "</tr>"
        );
      }).join("");
      var selCount = rows.filter(function (r) { return r.selected; }).length;
      previewHtml =
        '<div class="mk-panel">' +
          '<div class="mk-panel-head"><h3>파싱 결과 미리보기 (' + rows.length + "줄 / 선택 " + selCount + '건)</h3>' +
            '<button type="button" class="btn btn-sm btn-primary" data-mk-action="commit-parsed">선택 항목 실거래 장부에 저장</button>' +
          "</div>" +
          '<div class="mk-table-wrap"><table class="mk-table is-compact"><thead><tr><th>선택</th><th>유형</th><th>인식 품목</th><th>추출 옵션</th><th>가격(억)</th></tr></thead><tbody>' +
            trs +
          "</tbody></table></div>" +
        "</div>";
    }

    return (
      '<div class="mk-wrap">' +
        '<div class="mk-panel">' +
          '<div class="mk-panel-head">' +
            '<div><h3>거래글 텍스트 붙여넣기 파서 (OCR 대체)</h3><p class="muted-note">매직위버 · 디시 · 카톡 · 디스코드 거래글을 줄 단위로 붙여넣으면 품목·옵션·가격(억/괴/만)을 자동 추출합니다.</p></div>' +
            '<div class="mk-panel-btns">' +
              '<button type="button" class="btn btn-sm" data-mk-action="fill-sample">예시 채우기</button>' +
              '<button type="button" class="btn btn-sm" data-mk-action="clear-parser">비우기</button>' +
            "</div>" +
          "</div>" +
          '<textarea id="mkParserTextarea" class="mk-parser-area" rows="6" placeholder="예: 이클 대검 풀한계작 3연마 155억 팝니다&#10;경험의 정수 2,500만 삽니다">' + esc(_ui.parserText) + "</textarea>" +
          '<div class="mk-parser-actions">' +
            '<button type="button" class="btn btn-primary" data-mk-action="run-parse">자동 파싱 실행</button>' +
            '<span class="muted-note">지원 단위: 억 · 괴(=1억) · 천만 · 만 / 자동 구분: 팝니다·ㅍ vs 삽니다·ㅅ</span>' +
          "</div>" +
        "</div>" +
        previewHtml +
      "</div>"
    );
  }

  function computeLedgerStats(ledger) {
    var byItem = {};
    (ledger || []).forEach(function (entry) {
      var key = entry.itemId || entry.itemName;
      if (!key || !Number.isFinite(Number(entry.priceEok)) || Number(entry.priceEok) <= 0) return;
      if (!byItem[key]) {
        byItem[key] = { key: key, itemId: entry.itemId || "", itemName: entry.itemName, count: 0, sum: 0, min: Infinity, max: -Infinity, lastDate: "" };
      }
      var s = byItem[key];
      var p = Number(entry.priceEok);
      s.count++;
      s.sum += p;
      if (p < s.min) s.min = p;
      if (p > s.max) s.max = p;
      if (!s.lastDate || entry.date > s.lastDate) s.lastDate = entry.date;
    });
    return Object.keys(byItem).map(function (k) {
      var s = byItem[k];
      s.avg = Math.round((s.sum / s.count) * 100) / 100;
      return s;
    }).sort(function (a, b) { return b.count - a.count; });
  }

  function renderLedgerTabHtml() {
    var st = getState();
    var ledger = st.ledger || [];
    var stats = computeLedgerStats(ledger).slice(0, 6);
    var q = _ui.ledgerSearch.trim().toLowerCase();

    var filtered = ledger.filter(function (e) {
      if (_ui.ledgerType !== "all" && e.tradeType !== _ui.ledgerType) return false;
      if (q) {
        var hay = (e.itemName + " " + (e.optionText || "") + " " + (e.server || "") + " " + (e.note || "")).toLowerCase();
        if (hay.indexOf(q) < 0) return false;
      }
      return true;
    });

    var statsHtml = stats.length
      ? stats.map(function (s) {
          return (
            '<div class="mk-stat-card">' +
              '<div class="mk-stat-top"><strong>' + esc(s.itemName) + '</strong><span>' + s.count + "건</span></div>" +
              '<div class="mk-stat-mid">평균 <b>' + fmtEok(s.avg) + "</b> · " + fmtEok(s.min) + " ~ " + fmtEok(s.max) + "</div>" +
              '<div class="mk-stat-bot"><span>최근 ' + esc(s.lastDate || "-") + "</span>" +
                (s.itemId ? '<button type="button" class="btn btn-sm btn-soft" data-mk-apply-avg="' + esc(s.itemId) + '" data-mk-avg="' + s.avg + '">시세 반영</button>' : "") +
              "</div>" +
            "</div>"
          );
        }).join("")
      : '<div class="muted-note">아직 실거래 기록이 없습니다. 아래 3초 등록 또는 [거래글 붙여넣기 파서]로 추가해 보세요.</div>';

    var ledgerRows = filtered.length
      ? filtered.map(function (e) {
          return (
            "<tr>" +
              "<td>" + esc(e.date || "-") + "</td>" +
              '<td><span class="mk-type-badge is-' + esc(e.tradeType || "sell") + '">' + (e.tradeType === "buy" ? "구매" : "판매") + "</span></td>" +
              '<td><strong>' + esc(e.itemName) + '</strong>' + (e.optionText ? '<div class="mk-sub-note">' + esc(e.optionText) + "</div>" : "") + "</td>" +
              '<td class="mk-num"><b>' + fmtEok(e.priceEok) + "</b></td>" +
              "<td>" + esc(e.server || "-") + ' <span class="mk-src-pill">' + esc(e.source === "sheet" ? "시트" : (e.source === "parser" ? "파서" : "수동")) + "</span></td>" +
              '<td><button type="button" class="btn btn-sm btn-danger" data-mk-del-ledger="' + esc(e.id) + '">삭제</button></td>' +
            "</tr>"
          );
        }).join("")
      : '<tr><td colspan="6" class="in-empty-cell">조건에 맞는 거래 기록이 없습니다.</td></tr>';

    var itemDatalist = getMarketItems().map(function (it) {
      return '<option value="' + esc(it.name) + '"></option>';
    }).join("");

    return (
      '<div class="mk-wrap">' +
        '<div class="mk-panel">' +
          '<div class="mk-panel-head"><h3>3초 실거래 등록</h3><span class="muted-note">저장된 거래로 평균가와 최저~최고가가 자동 집계됩니다.</span></div>' +
          '<form id="mkLedgerForm" class="mk-ledger-form">' +
            '<input type="text" id="mkLgItem" list="mkItemSuggestions" class="text-input" placeholder="품목명" required />' +
            '<datalist id="mkItemSuggestions">' + itemDatalist + "</datalist>" +
            '<input type="text" id="mkLgOpt" class="text-input" placeholder="옵션 (예: 풀한계작 2연마)" />' +
            '<input type="number" id="mkLgPrice" step="0.01" min="0" class="text-input" placeholder="가격(억)" required />' +
            '<select id="mkLgType" class="select-input"><option value="sell">판매</option><option value="buy">구매</option></select>' +
            '<input type="text" id="mkLgServer" class="text-input" placeholder="서버 (선택)" />' +
            '<button type="submit" class="btn btn-primary btn-sm">기록</button>' +
          "</form>" +
        "</div>" +

        '<div class="mk-panel">' +
          '<div class="mk-panel-head"><h3>품목별 실거래 통계</h3><span class="muted-note">총 ' + ledger.length + "건 누적</span></div>" +
          '<div class="mk-ledger-stats">' + statsHtml + "</div>" +
        "</div>" +

        '<div class="mk-panel mk-sheet-box">' +
          '<div class="mk-panel-head">' +
            '<div><h3>Google Sheets 공동 실거래 연동 (방안 D · 선택)</h3><p class="muted-note">지인/클럽 공용 구글 시트를 "웹에 게시 → CSV"로 연결하면 클릭 한 번으로 최신 거래 내역을 불러옵니다.</p></div>' +
            '<button type="button" class="btn btn-sm" data-mk-action="download-sheet-tpl">시트 템플릿 CSV</button>' +
          "</div>" +
          '<div class="mk-sheet-row">' +
            '<input type="url" id="mkSheetUrlInput" class="text-input" placeholder="https://docs.google.com/spreadsheets/d/.../pub?output=csv" value="' + esc(st.sheetUrl) + '" />' +
            '<button type="button" class="btn btn-sm btn-soft" data-mk-action="sync-sheet">시트 불러오기</button>' +
          "</div>" +
          (st.sheetLastSync ? '<div class="muted-note">마지막 동기화: ' + esc(st.sheetLastSync) + "</div>" : "") +
        "</div>" +

        '<div class="mk-panel">' +
          '<div class="mk-filter-bar">' +
            '<div class="mk-chip-row">' +
              '<button type="button" class="chip' + (_ui.ledgerType === "all" ? " active" : "") + '" data-mk-ltype="all">전체</button>' +
              '<button type="button" class="chip' + (_ui.ledgerType === "sell" ? " active" : "") + '" data-mk-ltype="sell">판매</button>' +
              '<button type="button" class="chip' + (_ui.ledgerType === "buy" ? " active" : "") + '" data-mk-ltype="buy">구매</button>' +
            "</div>" +
            '<div class="mk-panel-btns">' +
              '<input type="search" id="mkLedgerSearchInput" class="text-input mk-search-input" placeholder="장부 검색" value="' + esc(_ui.ledgerSearch) + '" />' +
              '<button type="button" class="btn btn-sm" data-mk-action="export-ledger">장부 JSON</button>' +
            "</div>" +
          "</div>" +
          '<div class="mk-table-wrap"><table class="mk-table is-compact"><thead><tr><th>날짜</th><th>유형</th><th>품목 / 옵션</th><th>가격</th><th>서버 / 출처</th><th>관리</th></tr></thead><tbody>' +
            ledgerRows +
          "</tbody></table></div>" +
        "</div>" +
      "</div>"
    );
  }

  function render() {
    renderSubTabs();
    var ws = $("marketWorkspace");
    if (!ws) return;
    if (_ui.activeSubTab === "appraise") ws.innerHTML = renderAppraiseTabHtml();
    else if (_ui.activeSubTab === "parser") ws.innerHTML = renderParserTabHtml();
    else if (_ui.activeSubTab === "ledger") ws.innerHTML = renderLedgerTabHtml();
    else {
      var openPanels = ["mkGearDetails", "mkUpgradeDetails"].filter(function (id) {
        var panel = $(id);
        return panel && panel.open;
      });
      ws.innerHTML = renderPricesTabHtml();
      openPanels.forEach(function (id) { $(id).open = true; });
    }
  }

  function setActiveSubTab(tabKey, opts) {
    var allowed = ["prices", "appraise", "parser", "ledger"];
    var next = allowed.indexOf(tabKey) >= 0 ? tabKey : "prices";
    _ui.activeSubTab = next;
    render();
    if (!opts || !opts.silent) _cbs.onSubTabChange(next);
  }

  function focusItem(itemId) {
    var item = getItemById(itemId);
    _ui.activeSubTab = "prices";
    _ui.catFilter = "all";
    _ui.priceSearch = item ? item.name.split(" ")[0] : "";
    _ui.highlightItemId = itemId || "";
    render();
  }

  function syncSheetCsv() {
    var urlEl = $("mkSheetUrlInput");
    var url = urlEl ? urlEl.value.trim() : getState().sheetUrl;
    if (!url || !/^https?:\/\//i.test(url)) {
      _cbs.onToast("유효한 공개 CSV URL(https://...)을 입력하세요.", "warn");
      return;
    }
    getState().sheetUrl = url;
    saveState();
    if (typeof global.fetch !== "function") {
      _cbs.onToast("현재 환경에서는 fetch를 사용할 수 없습니다.", "warn");
      return;
    }
    global.fetch(url, { cache: "no-store" })
      .then(function (res) {
        if (!res.ok) throw new Error("HTTP " + res.status);
        return res.text();
      })
      .then(function (text) {
        var rows = parseCsvRows(text);
        if (rows.length < 2) throw new Error("데이터 행이 없습니다.");
        var st = getState();
        var existingSigs = {};
        st.ledger.forEach(function (e) { existingSigs[e.date + "|" + e.itemName + "|" + e.priceEok + "|" + (e.optionText || "")] = true; });
        var added = 0;
        for (var i = 1; i < rows.length; i++) {
          var r = rows[i];
          var date = r[0] || todayIso();
          var server = r[1] || "";
          var itemName = r[2] || "";
          var optionText = r[3] || "";
          var priceEok = Number(String(r[4] || "").replace(/[^\d.]/g, "")) || 0;
          var tradeType = /구매|매수|buy/i.test(r[5] || "") ? "buy" : "sell";
          var note = r[6] || "";
          if (!itemName || priceEok <= 0) continue;
          var sig = date + "|" + itemName + "|" + priceEok + "|" + optionText;
          if (existingSigs[sig]) continue;
          existingSigs[sig] = true;
          var matched = getMarketItems().find(function (it) { return it.name === itemName; });
          st.ledger.unshift({
            id: "sh_" + Date.now() + "_" + i,
            date: date,
            itemId: matched ? matched.id : "",
            itemName: itemName,
            optionText: optionText,
            priceEok: priceEok,
            tradeType: tradeType,
            server: server,
            source: "sheet",
            note: note
          });
          added++;
        }
        st.sheetLastSync = todayIso() + " (" + added + "건 신규)";
        saveState();
        render();
        _cbs.onToast("구글 시트 동기화 완료: 신규 " + added + "건 반영", "success");
      })
      .catch(function (err) {
        _cbs.onToast("시트 불러오기 실패 (공개 CSV/CORS 설정 확인): " + (err.message || err), "warn");
      });
  }

  function downloadCsvText(text, filename) {
    var blob = new Blob(["\uFEFF" + text], { type: "text/csv;charset=utf-8;" });
    var url = URL.createObjectURL(blob);
    var a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  function bindTabs() {
    if (_tabsBound) return;
    var tabs = $("marketSubTabs");
    if (!tabs) return;
    _tabsBound = true;
    tabs.addEventListener("click", function (e) {
      var btn = e.target.closest("[data-mk-subtab]");
      if (!btn) return;
      setActiveSubTab(btn.dataset.mkSubtab);
    });
  }

  function bindEvents() {
    if (_bound) return;
    var ws = $("marketWorkspace");
    if (!ws) return;
    _bound = true;

    ws.addEventListener("click", function (e) {
      var catBtn = e.target.closest("[data-mk-cat]");
      if (catBtn) {
        _ui.catFilter = catBtn.dataset.mkCat;
        render();
        return;
      }
      var ltypeBtn = e.target.closest("[data-mk-ltype]");
      if (ltypeBtn) {
        _ui.ledgerType = ltypeBtn.dataset.mkLtype;
        render();
        return;
      }
      var calcBtn = e.target.closest("[data-mk-calc]");
      if (calcBtn) {
        _cbs.onOpenCalcTab(calcBtn.dataset.mkCalc);
        return;
      }
      var ovResetBtn = e.target.closest("[data-mk-ov-reset]");
      if (ovResetBtn) {
        delete getState().overrides[ovResetBtn.dataset.mkOvReset];
        priceOverridesChanged();
        render();
        return;
      }
      var deprecBtn = e.target.closest("[data-mk-deprec]");
      if (deprecBtn) {
        _ui.appraise.deprecPct = Number(deprecBtn.dataset.mkDeprec) || 75;
        render();
        return;
      }
      var applyAvgBtn = e.target.closest("[data-mk-apply-avg]");
      if (applyAvgBtn) {
        var id = applyAvgBtn.dataset.mkApplyAvg;
        var avg = Number(applyAvgBtn.dataset.mkAvg) || 0;
        if (id && avg > 0) {
          var avgState = getState();
          if (!countOverrides(avgState)) avgState.baseUpdatedAt = getData().updatedAt || "";
          avgState.overrides[id] = avg;
          priceOverridesChanged();
          _cbs.onToast("실거래 평균가(" + fmtEok(avg) + ")를 내 시세에 반영했습니다.", "success");
          render();
        }
        return;
      }
      var delLgBtn = e.target.closest("[data-mk-del-ledger]");
      if (delLgBtn) {
        var st = getState();
        st.ledger = st.ledger.filter(function (x) { return x.id !== delLgBtn.dataset.mkDelLedger; });
        saveState();
        render();
        return;
      }
      var actBtn = e.target.closest("[data-mk-action]");
      if (!actBtn) return;
      var act = actBtn.dataset.mkAction;
      if (act === "reset-overrides") {
        var st = getState();
        st.overrides = {};
        st.gearOverrides = {};
        st.upgradeOverrides = {};
        st.baseUpdatedAt = getData().updatedAt || "";
        priceOverridesChanged();
        render();
        _cbs.onToast("내 수정 시세를 모두 기본값으로 되돌렸습니다.", "info");
      } else if (act === "export-prices" && typeof _cbs.downloadJsonFile === "function") {
        var prices = getState();
        _cbs.downloadJsonFile({ app: "tw-db", kind: "market-overrides", exportedAt: todayIso(), overrides: prices.overrides,
          gearOverrides: prices.gearOverrides, upgradeOverrides: prices.upgradeOverrides,
          baseUpdatedAt: prices.baseUpdatedAt, wonPerEok: prices.wonPerEok }, "tw_market_prices.json");
      } else if (act === "export-ledger" && typeof _cbs.downloadJsonFile === "function") {
        _cbs.downloadJsonFile({ app: "tw-db", kind: "market-ledger", exportedAt: todayIso(), ledger: getState().ledger }, "tw_market_ledger.json");
      } else if (act === "fill-sample") {
        _ui.parserText = SAMPLE_TRADE_TEXT;
        _ui.parsedRows = parseTradeText(SAMPLE_TRADE_TEXT);
        render();
      } else if (act === "clear-parser") {
        _ui.parserText = "";
        _ui.parsedRows = [];
        render();
      } else if (act === "run-parse") {
        var ta = $("mkParserTextarea");
        _ui.parserText = ta ? ta.value : _ui.parserText;
        _ui.parsedRows = parseTradeText(_ui.parserText);
        render();
        _cbs.onToast(_ui.parsedRows.length + "건 거래글을 파싱했습니다.", "success");
      } else if (act === "commit-parsed") {
        var picked = (_ui.parsedRows || []).filter(function (r) { return r.selected && Number(r.priceEok) > 0; });
        if (picked.length === 0) {
          _cbs.onToast("저장할 항목(가격 > 0억)을 선택하세요.", "warn");
          return;
        }
        var stL = getState();
        picked.forEach(function (r, idx) {
          stL.ledger.unshift({
            id: "ps_" + Date.now() + "_" + idx,
            date: todayIso(),
            itemId: r.itemId || "",
            itemName: r.itemName,
            optionText: r.optionText || "",
            priceEok: Number(r.priceEok) || 0,
            tradeType: r.tradeType === "buy" ? "buy" : "sell",
            server: "",
            source: "parser",
            note: r.rawLine || ""
          });
        });
        saveState();
        _ui.parsedRows = [];
        _cbs.onToast(picked.length + "건을 실거래 장부에 저장했습니다.", "success");
        setActiveSubTab("ledger");
      } else if (act === "sync-sheet") {
        syncSheetCsv();
      } else if (act === "download-sheet-tpl") {
        var tpl = "날짜,서버,품목,옵션,가격(억),유형(판매/구매),메모\n" + todayIso() + ",하이아칸,이클립스 무기 (노작),노작,58,판매,예시 행\n";
        downloadCsvText(tpl, "tw_trade_sheet_template.csv");
        _cbs.onToast("구글 시트 템플릿 CSV 다운로드 완료", "success");
      }
    });

    ws.addEventListener("change", function (e) {
      var el = e.target;
      if (el.dataset.mkBenchmark) {
        var st = getState();
        var prices = el.dataset.mkBenchmark === "gear" ? st.gearOverrides : st.upgradeOverrides;
        var key = el.dataset.mkPriceKey;
        var price = Number(el.value);
        if (!countOverrides(st)) st.baseUpdatedAt = getData().updatedAt || "";
        if (el.value === "" && !(el.validity && el.validity.badInput)) delete prices[key];
        else if (el.value !== "" && isFinite(price) && price >= 0) prices[key] = price;
        el.value = el.dataset.mkBenchmark === "gear"
          ? getGearBenchmarkPriceEok.apply(null, key.split("|"))
          : getUpgradeCostEok(key);
        el.title = Object.prototype.hasOwnProperty.call(prices, key) ? "내 수정값 · 비우면 공용 기준가 적용" : "";
        var count = countOverrides(st);
        var countLabel = $("mkOverrideCount");
        var resetButton = $("mkResetOverrides");
        var notice = $("mkNewBaseNotice");
        if (countLabel) countLabel.textContent = "내 수정 " + count + "개";
        if (resetButton) resetButton.hidden = count === 0;
        if (notice) notice.hidden = count === 0 || st.baseUpdatedAt === getData().updatedAt;
        priceOverridesChanged();
        return;
      }
      if (el.dataset.mkOv) {
        var val = Number(el.value);
        if (Number.isFinite(val) && val >= 0) {
          var itemState = getState();
          if (!countOverrides(itemState)) itemState.baseUpdatedAt = getData().updatedAt || "";
          itemState.overrides[el.dataset.mkOv] = val;
          priceOverridesChanged();
          render();
        }
        return;
      }
      if (el.id === "mkWonInput") {
        getState().wonPerEok = Math.max(0, Number(el.value) || 0);
        saveState();
        render();
        return;
      }
      if (el.id === "mkImportPricesInput") {
        var file = el.files && el.files[0];
        el.value = "";
        if (!file) return;
        var reader = new FileReader();
        reader.onload = function (ev) {
          try {
            var obj = JSON.parse(ev.target.result);
            if (!obj || !obj.overrides || typeof obj.overrides !== "object" || Array.isArray(obj.overrides)) throw new Error("형식 오류");
            var imported = getState();
            imported.overrides = obj.overrides;
            if (obj.gearOverrides) imported.gearOverrides = readOverrides(obj.gearOverrides);
            if (obj.upgradeOverrides) imported.upgradeOverrides = readOverrides(obj.upgradeOverrides);
            imported.baseUpdatedAt = obj.baseUpdatedAt || LEGACY_BASE_UPDATED_AT;
            if (Number.isFinite(Number(obj.wonPerEok))) imported.wonPerEok = Math.max(0, Number(obj.wonPerEok));
            priceOverridesChanged();
            render();
            _cbs.onToast("내 시세 백업을 불러왔습니다.", "success");
          } catch (_) {
            _cbs.onToast("유효한 시세 백업 JSON이 아닙니다.", "warn");
          }
        };
        reader.readAsText(file);
        return;
      }
      if (el.id === "mkRecipeSelect") {
        _ui.recipeId = el.value;
        _ui.finishedPriceOverride = null;
        render();
        return;
      }
      if (el.id === "mkFinishedPriceInput") {
        _ui.finishedPriceOverride = el.value === "" ? null : Math.max(0, Number(el.value) || 0);
        render();
        return;
      }
      if (el.dataset.mkAp) {
        var k = el.dataset.mkAp;
        if (k === "baseOverride") {
          _ui.appraise.baseOverride = el.value === "" ? null : Math.max(0, Number(el.value) || 0);
        } else if (k === "tierId" || k === "slotId") {
          _ui.appraise[k] = el.value;
          _ui.appraise.baseOverride = null;
        } else if (k === "enchantId" || k === "abil1Id" || k === "abil2Id" || k === "optionId") {
          _ui.appraise[k] = el.value;
        } else {
          _ui.appraise[k] = Number(el.value) || 0;
        }
        render();
        return;
      }
      if (el.dataset.mkPchk !== undefined) {
        var pIdx = Number(el.dataset.mkPchk);
        if (_ui.parsedRows[pIdx]) _ui.parsedRows[pIdx].selected = Boolean(el.checked);
        render();
        return;
      }
      if (el.dataset.mkPfield) {
        var rIdx = Number(el.dataset.idx);
        var fKey = el.dataset.mkPfield;
        if (_ui.parsedRows[rIdx]) {
          _ui.parsedRows[rIdx][fKey] = fKey === "priceEok" ? Math.max(0, Number(el.value) || 0) : el.value;
        }
        return;
      }
    });

    ws.addEventListener("input", function (e) {
      var el = e.target;
      if (el.id === "mkPriceSearchInput") {
        _ui.priceSearch = el.value;
        render();
        var nextIn = $("mkPriceSearchInput");
        if (nextIn) { nextIn.focus(); nextIn.setSelectionRange(nextIn.value.length, nextIn.value.length); }
      } else if (el.id === "mkLedgerSearchInput") {
        _ui.ledgerSearch = el.value;
        render();
        var lgIn = $("mkLedgerSearchInput");
        if (lgIn) { lgIn.focus(); lgIn.setSelectionRange(lgIn.value.length, lgIn.value.length); }
      } else if (el.id === "mkParserTextarea") {
        _ui.parserText = el.value;
      } else if (el.dataset.mkAp === "deprecPct") {
        _ui.appraise.deprecPct = Number(el.value) || 75;
        render();
      }
    });

    ws.addEventListener("submit", function (e) {
      if (e.target.id !== "mkLedgerForm") return;
      e.preventDefault();
      var name = ($("mkLgItem") && $("mkLgItem").value.trim()) || "";
      var price = Number($("mkLgPrice") && $("mkLgPrice").value) || 0;
      if (!name || price <= 0) {
        _cbs.onToast("품목명과 가격(억)을 입력하세요.", "warn");
        return;
      }
      var matched = getMarketItems().find(function (it) { return it.name === name; });
      getState().ledger.unshift({
        id: "lg_" + Date.now() + "_" + Math.floor(Math.random() * 1000),
        date: todayIso(),
        itemId: matched ? matched.id : "",
        itemName: name,
        optionText: ($("mkLgOpt") && $("mkLgOpt").value.trim()) || "",
        priceEok: price,
        tradeType: ($("mkLgType") && $("mkLgType").value) || "sell",
        server: ($("mkLgServer") && $("mkLgServer").value.trim()) || "",
        source: "manual",
        note: ""
      });
      saveState();
      render();
      _cbs.onToast("실거래 기록을 추가했습니다.", "success");
    });
  }

  function init(cfg) {
    var c = cfg || {};
    if (c.data) _data = c.data;
    if (typeof c.onSubTabChange === "function") _cbs.onSubTabChange = c.onSubTabChange;
    if (typeof c.onOpenCalcTab === "function") _cbs.onOpenCalcTab = c.onOpenCalcTab;
    if (typeof c.onToast === "function") _cbs.onToast = c.onToast;
    if (typeof c.downloadJsonFile === "function") _cbs.downloadJsonFile = c.downloadJsonFile;
    bindTabs();
    bindEvents();
    render();
  }

  global.TWMarket = {
    init: init,
    render: render,
    getActiveSubTab: function () { return _ui.activeSubTab; },
    setActiveSubTab: setActiveSubTab,
    focusItem: focusItem,
    getEffectivePrice: getEffectivePrice,
    exportBackup: function () { return JSON.parse(JSON.stringify(getState())); },
    importBackup: function (backup) {
      if (!backup || typeof backup !== "object" || Array.isArray(backup)) return;
      _state = loadState(backup);
      saveState();
    },
    focusLedger: function (id) {
      var item = getItemById(id);
      _ui.ledgerSearch = item ? item.name : "";
      _ui.ledgerType = "all";
      setActiveSubTab("ledger", { silent: true });
    },
    getRecordedTrades: function (id) {
      return getState().ledger.filter(function (trade) {
        return trade.itemId === id && Number.isFinite(Number(trade.priceEok)) && Number(trade.priceEok) > 0;
      }).slice().sort(function (a, b) {
        return String(b.date || "").localeCompare(a.date || "");
      }).slice(0, 5);
    },
    getPriceInfo: function (id) {
      var item = getItemById(id);
      var raw = getState().overrides[id];
      var override = raw != null && raw !== "" && Number.isFinite(Number(raw)) && Number(raw) >= 0;
      return { value: override ? Number(raw) : (item ? item.avgEok : null), override: override };
    },
    getGearBenchmarkPriceEok: getGearBenchmarkPriceEok,
    getUpgradeCostEok: getUpgradeCostEok,
    getDiscordSyncMeta: getDiscordSyncMeta,
    getMarketItems: getMarketItems,
    parseTradeText: parseTradeText,
    parseCsvRows: parseCsvRows,
    calculateAppraisal: calculateAppraisal
  };
})(window);
