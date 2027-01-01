/* TalesWeaver DB - Phase B Calculators: #7 One-Kill, #8 Equipment Materials, #9 Encrypt Optimizer
 * Build-free plain global script (window.TWCalcPhaseB) compatible with file:// and static hosting.
 * Formulas & constants are maintained in /data/calc-phase-b.json and documented in /CALC_FORMULAS.md.
 */
(function (global) {
  "use strict";

  var DEFAULT_ONEKILL = {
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
  };

  var DEFAULT_EQUIPMENT = {
    part: "무기",
    isolet: false,
    fromIdx: 0,
    toIdx: 4,
    prices: {},
    haggle: {}
  };

  var DEFAULT_ENCRYPT = {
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
  };

  var _data = null;
  var _items = [];
  var _callbacks = {
    onToast: function () {},
    onSwitchSubTab: function () {}
  };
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
    var d = typeof digits === "number" ? digits : 1;
    return v.toLocaleString("ko-KR", { minimumFractionDigits: d, maximumFractionDigits: d });
  }

  function fmtSeedMan(man) {
    var v = Math.round(Number(man) || 0);
    if (v <= 0) return "0";
    if (v < 10000) return v.toLocaleString("ko-KR") + "만";
    var eok = Math.floor(v / 10000);
    var rem = v % 10000;
    if (rem === 0) return eok.toLocaleString("ko-KR") + "억";
    return eok.toLocaleString("ko-KR") + "억 " + rem.toLocaleString("ko-KR") + "만";
  }

  function getData() {
    if (_data && typeof _data === "object") return _data;
    var fb = global.TW_FALLBACK_DATA && global.TW_FALLBACK_DATA.calcPhaseB;
    if (fb && typeof fb === "object") return fb;
    return {
      version: "2026.12",
      onekill: { grounds: [], etaDamageTiers: [], hitOptions: [4, 5, 6], extras: [] },
      equipment: { haggleDiscountPct: 10, tiers: ["아카드", "인퍼널", "아퀼루스", "어비스", "이클립스"], parts: ["무기", "손목", "갑옷", "투구", "머리", "몸", "손", "다리"], isoletParts: ["손목"], fixedNpcItems: {}, recipes: {} },
      encrypt: { maxNeed: 500, discountPct: 20, kinds: { vianu: { baseProbPct: 0.07, stepDropPct: 0.005, minProbPct: 0.01, feePresets: [] }, eta: { fixedProbPct: 1.0, feePresets: [], defaultScrollMan: 20000, scrollPresets: [], tpPerScroll: 468, tpBundles: [] } }, defaultScrolls: [] }
    };
  }

  function getCalcState() {
    if (global.TWState && global.TWState.getCalcState) {
      return global.TWState.getCalcState();
    }
    return {
      onekill: cloneObj(DEFAULT_ONEKILL),
      equipment: cloneObj(DEFAULT_EQUIPMENT),
      encrypt: cloneObj(DEFAULT_ENCRYPT)
    };
  }

  function saveCalcState(calc) {
    if (global.TWState && global.TWState.saveCalcState) {
      return global.TWState.saveCalcState(calc);
    }
    return calc;
  }

  function getSlice(key, defaults, overrideCalc) {
    var calc = overrideCalc || getCalcState();
    if (!calc[key] || typeof calc[key] !== "object") {
      calc[key] = cloneObj(defaults);
    }
    return calc[key];
  }

  function renderIcon(iconKey, fallbackBadge, className) {
    var fbHtml = '<span class="pb-icon-badge">' + esc(fallbackBadge || "•") + "</span>";
    if (global.TWCalc && typeof global.TWCalc.renderCalcIcon === "function") {
      return global.TWCalc.renderCalcIcon(iconKey, fbHtml, className || "pb-ok-icon");
    }
    return '<span class="' + esc(className || "pb-ok-icon") + '" aria-hidden="true">' + fbHtml + "</span>";
  }

  /* ==========================================================================
   * 1. #7 사냥터 1킬 계산기 (One-Kill Calculator)
   * ========================================================================== */

  function parseEtaLevel(lv, fallback) {
    if (lv === "" || lv === null || lv === undefined) return fallback;
    var n = Number(lv);
    return Number.isFinite(n) ? Math.min(100, Math.max(0, Math.round(n))) : fallback;
  }

  function getEtaMaxDamage(lv) {
    var safeLv = parseEtaLevel(lv, 0);
    if (safeLv <= 0) return 3000000;
    var tiers = ((getData().onekill || {}).etaDamageTiers) || [];
    for (var i = 0; i < tiers.length; i++) {
      var t = tiers[i];
      if (safeLv >= t.from && safeLv <= t.to) {
        return Number(t.startDmg) + (safeLv - t.from) * Number(t.stepDmg);
      }
    }
    return 3160000;
  }

  function calculateOnekill(overrideCalc) {
    var d = getData().onekill || {};
    var grounds = Array.isArray(d.grounds) ? d.grounds : [];
    var st = getSlice("onekill", DEFAULT_ONEKILL, overrideCalc);
    var ground = grounds.find(function (g) { return g.id === st.groundId; }) || grounds[0] || { id: "siokahn", name: "시오칸하임 대장간", hp: 24500000 };
    var customHp = Math.max(1, Math.round(Number(st.customHp) || ground.hp || 24500000));
    var targetHp = ground.isCustom ? customHp : (Number(ground.hp) || 24500000);

    var mode = st.mode === "damage" ? "damage" : "level";
    var etaLevel = parseEtaLevel(st.etaLevel, 0);
    var manualDamage = Math.max(0, Math.round(Number(st.manualDamage) || 0));
    var perHit = mode === "level" ? getEtaMaxDamage(etaLevel) : manualDamage;
    var hits = Math.min(50, Math.max(1, Math.round(Number(st.hits) || 4)));
    var weaponAdd = Math.max(0, Math.round(Number(st.weaponAdd) || 0));

    var ex = st.extras && typeof st.extras === "object" ? st.extras : DEFAULT_ONEKILL.extras;
    var stone = Math.max(0, Number(ex.stone) || 0);
    var fever = Math.max(0, Number(ex.fever) || 0);
    var undead = Math.max(0, Number(ex.undead) || 0);
    var title = Math.max(0, Number(ex.title) || 0);
    var snipe = Math.max(0, Number(ex.snipe) || 0);
    var etc = Math.max(0, Number(ex.etc) || 0);
    var extraPct = stone + fever + undead + title + snipe + etc;

    var baseDmg = perHit * hits;
    var withWeapon = baseDmg + weaponAdd;
    var totalDmg = Math.floor(withWeapon * (1 + extraPct / 100));
    var hpPct = targetHp > 0 ? (totalDmg / targetHp) * 100 : 0;
    var kills = totalDmg > 0 ? Math.ceil(targetHp / totalDmg) : null;
    var isOneKill = kills === 1;
    var gap = totalDmg - targetHp;

    return {
      ground: ground,
      targetHp: targetHp,
      customHp: customHp,
      mode: mode,
      etaLevel: etaLevel,
      manualDamage: manualDamage,
      perHit: perHit,
      hits: hits,
      weaponAdd: weaponAdd,
      extras: { stone: stone, fever: fever, undead: undead, title: title, snipe: snipe, etc: etc },
      extraPct: extraPct,
      baseDmg: baseDmg,
      withWeapon: withWeapon,
      totalDmg: totalDmg,
      hpPct: hpPct,
      kills: kills,
      isOneKill: isOneKill,
      gap: gap
    };
  }

  function buildOnekillHeroHtml(sum) {
    var badgeText = sum.kills === null ? "—" : (sum.kills + "킬");
    var badgeCls = sum.isOneKill ? "is-ok" : "is-warn";
    var barWidth = Math.min(100, Math.max(0, sum.hpPct));
    var gapLine;
    if (sum.totalDmg <= 0) {
      gapLine = "대미지 또는 에타 레벨을 입력하세요.";
    } else if (sum.isOneKill) {
      gapLine = "한 번에 HP의 <b>" + fmtDec(sum.hpPct, 1) + "%</b> · 1킬 기준 <b>+" + fmtNum(sum.gap) + "</b> 여유";
    } else {
      gapLine = "한 번에 HP의 <b>" + fmtDec(sum.hpPct, 1) + "%</b> · 1킬까지 <b>" + fmtNum(Math.abs(sum.gap)) + "</b> 부족";
    }

    return (
      '<div class="calc-hero-top">' +
        '<div class="calc-hero-badge-wrap">' +
          '<span class="calc-hero-eyebrow">' + esc(sum.ground.name) + " · HP " + fmtNum(sum.targetHp) + "</span>" +
          '<div class="ok-hero-verdict">' +
            '<span class="ok-kill-badge ' + badgeCls + '">' + esc(badgeText) + "</span>" +
            '<span class="ok-hero-caption">예상 총 대미지</span>' +
          "</div>" +
        "</div>" +
        '<div class="calc-hero-metric buff-hero-metric">' +
          '<span class="calc-hero-value">' + fmtNum(sum.totalDmg) + "</span>" +
          '<span class="calc-hero-unit">' + (sum.isOneKill ? "원킬 달성!" : "총합 대미지") + "</span>" +
        "</div>" +
      "</div>" +
      '<p class="ok-gap-line">' + gapLine + "</p>" +
      '<div class="ok-hp-bar">' +
        '<div class="ok-hp-fill ' + badgeCls + '" style="width:' + barWidth.toFixed(1) + '%"></div>' +
      "</div>" +
      '<div class="ok-hp-ticks"><span>0</span><span>몬스터 HP ' + fmtNum(sum.targetHp) + "</span></div>"
    );
  }

  function buildOnekillStepsHtml(sum) {
    var rows = [
      {
        label: sum.mode === "level" ? (sum.etaLevel === 0 ? "에타 미개방 (Lv 0) 최대 대미지" : ("에타 Lv " + sum.etaLevel + " 최대 대미지")) : "1타 대미지 (직접 입력)",
        val: fmtNum(sum.perHit),
        acc: fmtNum(sum.perHit)
      },
      {
        label: "× 스킬 타수",
        val: sum.hits + "타",
        acc: fmtNum(sum.baseDmg)
      },
      {
        label: "+ 무기 추가 대미지",
        val: fmtNum(sum.weaponAdd),
        acc: fmtNum(sum.withWeapon)
      },
      {
        label: "× 추가 대미지 합",
        val: "+" + fmtNum(sum.extraPct) + "%",
        acc: fmtNum(sum.totalDmg)
      }
    ];
    var body = rows.map(function (r) {
      return (
        "<tr>" +
          "<td>" + esc(r.label) + "</td>" +
          '<td class="num">' + esc(r.val) + "</td>" +
          '<td class="num"><strong>' + esc(r.acc) + "</strong></td>" +
        "</tr>"
      );
    }).join("");
    var foot =
      "<tr>" +
        "<td><strong>예상 총 대미지</strong></td>" +
        '<td class="num"></td>' +
        '<td class="num"><strong>' + fmtNum(sum.totalDmg) + "</strong></td>" +
      "</tr>";
    return { body: body, foot: foot };
  }

  function renderOnekill(ws) {
    if (global.TWCalc && global.TWCalc.renderMonsterPicker && !global.TWCalc.renderMonsterPicker("onekill")) return;
    var d = getData().onekill || {};
    var grounds = Array.isArray(d.grounds) ? d.grounds : [];
    var hitOpts = Array.from({ length: 50 }, function (_, i) { return i + 1; });
    var extrasMeta = Array.isArray(d.extras) ? d.extras : [];
    var sum = calculateOnekill();
    var steps = buildOnekillStepsHtml(sum);

    var groundChips = grounds.map(function (g) {
      var active = sum.ground.id === g.id;
      return (
        '<button type="button" class="buff-base-chip' + (active ? " is-active" : "") + '"' +
          ' data-pb-action="ok-ground" data-ground="' + esc(g.id) + '" aria-pressed="' + String(active) + '">' +
          esc(g.name) +
        "</button>"
      );
    }).join("");

    var hitSelectOpts = hitOpts.map(function (h) {
      return '<option value="' + h + '"' + (sum.hits === h ? " selected" : "") + ">" + h + "타</option>";
    }).join("");

    var extrasHtml = extrasMeta.map(function (ex) {
      var curVal = sum.extras[ex.id] || 0;
      var optsHtml;
      if (Array.isArray(ex.optionEntries)) {
        optsHtml = ex.optionEntries.map(function (entry) {
          return '<option value="' + entry.value + '"' + (curVal === entry.value ? " selected" : "") + ">" + esc(entry.label) + "</option>";
        }).join("");
      } else {
        optsHtml = (ex.options || [0]).map(function (v) {
          return '<option value="' + v + '"' + (curVal === v ? " selected" : "") + ">" + v + "%</option>";
        }).join("");
      }
      return (
        '<label class="ok-extra-field">' +
          '<span class="ok-extra-label">' +
            renderIcon(ex.iconKey, ex.fallbackBadge, "pb-ok-icon") +
            "<span>" + esc(ex.name) + "</span>" +
          "</span>" +
          '<select class="select-input" data-pb-select="ok-extra" data-extra-id="' + esc(ex.id) + '">' + optsHtml + "</select>" +
        "</label>"
      );
    }).join("");

    extrasHtml +=
      '<label class="ok-extra-field">' +
        '<span class="ok-extra-label"><span class="pb-ok-icon" aria-hidden="true"><span class="pb-icon-badge">+</span></span><span>기타 (%)</span></span>' +
        '<input type="number" min="0" step="1" class="text-input calc-num-input" data-pb-input="ok-etc" value="' + sum.extras.etc + '" />' +
      "</label>";

    ws.innerHTML =
      '<div class="calc-shell" data-phase-b-mode="onekill">' +
        '<section class="calc-top-bar buff-top-bar">' +
          '<div class="calc-top-row">' +
            '<div class="calc-top-title">' +
              '<span class="calc-eyebrow">사냥터 HP 대비 1타 · 타수 · 무기 추가 대미지 · 원킬 판정</span>' +
              "<h2>사냥터 1킬 계산기</h2>" +
            "</div>" +
            '<div class="calc-top-controls">' +
              '<button type="button" class="btn btn-sm btn-ghost" data-pb-action="reset-mode">현재 탭 초기화</button>' +
            "</div>" +
          "</div>" +
        "</section>" +

        '<div class="calc-hub-layout">' +
          '<div class="calc-inputs-col">' +
            '<section class="calc-step-card">' +
              '<div class="calc-step-head">' +
                '<div class="calc-step-title"><span class="calc-step-no">1</span><h3>사냥터 선택</h3></div>' +
                '<span class="meta-hint" id="okGroundHpHint">HP ' + fmtNum(sum.targetHp) + "</span>" +
              "</div>" +
              '<div class="buff-base-chips">' + groundChips + "</div>" +
              (sum.ground.isCustom
                ? (
                  '<div class="buff-base-input-row">' +
                    '<label for="okCustomHpInput">목표 몬스터 HP</label>' +
                    '<input type="number" id="okCustomHpInput" min="1" step="100000" class="text-input calc-num-input" data-pb-input="ok-customHp" value="' + sum.customHp + '" />' +
                  "</div>"
                )
                : ('<p class="meta-hint">' + esc(sum.ground.note || "") + "</p>")) +
            "</section>" +

            '<section class="calc-step-card">' +
              '<div class="calc-step-head">' +
                '<div class="calc-step-title"><span class="calc-step-no">2</span><h3>내 대미지 정보</h3></div>' +
                '<span class="meta-hint">에타 맥뎀 기준 또는 직접 입력</span>' +
              "</div>" +
              '<div class="pa-grade-seg ok-mode-seg">' +
                '<button type="button" class="pa-grade-btn' + (sum.mode === "level" ? " is-active" : "") + '" data-pb-action="ok-mode" data-mode="level" aria-pressed="' + String(sum.mode === "level") + '"><strong>에타 레벨 기준</strong><span>Lv 0~100 자동</span></button>' +
                '<button type="button" class="pa-grade-btn' + (sum.mode === "damage" ? " is-active" : "") + '" data-pb-action="ok-mode" data-mode="damage" aria-pressed="' + String(sum.mode === "damage") + '"><strong>대미지 기준</strong><span>1타 직접 입력</span></button>' +
              "</div>" +
              '<div class="pa-form-grid ok-stats-grid">' +
                '<label class="pa-field">' +
                  "<span>에타 레벨 (0=미개방 · 1~100)</span>" +
                  '<input type="number" min="0" max="100" step="1" class="text-input calc-num-input" data-pb-input="ok-etaLevel" value="' + sum.etaLevel + '"' + (sum.mode === "level" ? "" : " disabled") + " />" +
                "</label>" +
                '<label class="pa-field">' +
                  "<span>1타 대미지</span>" +
                  '<input type="number" min="0" step="10000" class="text-input calc-num-input" data-pb-input="ok-manualDamage" value="' + (sum.mode === "damage" ? sum.manualDamage : sum.perHit) + '"' + (sum.mode === "damage" ? "" : " disabled") + " />" +
                "</label>" +
                '<label class="pa-field">' +
                  "<span>스킬 타수</span>" +
                  '<select class="select-input" data-pb-select="ok-hits">' + hitSelectOpts + "</select>" +
                "</label>" +
                '<label class="pa-field">' +
                  "<span>무기 추가 대미지</span>" +
                  '<input type="number" min="0" step="10000" class="text-input calc-num-input" data-pb-input="ok-weaponAdd" value="' + sum.weaponAdd + '" />' +
                "</label>" +
              "</div>" +
              '<div class="ok-weapon-link-row">' +
                '<button type="button" class="btn btn-sm btn-soft" data-pb-action="ok-import-weapon">무기 강화 값 불러오기 (#6)</button>' +
                '<button type="button" class="btn btn-sm btn-ghost" data-pb-action="ok-goto-weapon">무기 탭 열기</button>' +
              "</div>" +
            "</section>" +

            '<section class="calc-step-card">' +
              '<div class="calc-step-head">' +
                '<div class="calc-step-title"><span class="calc-step-no">3</span><h3>추가 대미지 옵션</h3></div>' +
                '<span class="calc-equip-count" id="okExtraSum">합 +' + fmtNum(sum.extraPct) + "%</span>" +
              "</div>" +
              '<div class="ok-extra-grid">' + extrasHtml + "</div>" +
            "</section>" +
          "</div>" +

          '<aside class="calc-result-col">' +
            '<section class="calc-hero-card buff-hero-card" id="okHeroCard">' +
              buildOnekillHeroHtml(sum) +
            "</section>" +

            '<section class="calc-step-card">' +
              '<div class="calc-step-head">' +
                '<div class="calc-step-title"><span class="calc-step-no">∑</span><h3>계산 과정</h3></div>' +
              "</div>" +
              '<table class="calc-steps-table">' +
                '<thead><tr><th>항목</th><th class="num">값</th><th class="num">누계</th></tr></thead>' +
                '<tbody id="okStepsBody">' + steps.body + "</tbody>" +
                '<tfoot id="okStepsFoot">' + steps.foot + "</tfoot>" +
              "</table>" +
            "</section>" +

            '<details class="calc-formula-details">' +
              "<summary>1킬 계산 공식 · 에타 대미지 상한 안내 (CALC_FORMULAS.md)</summary>" +
              '<div class="calc-formula-body">' +
                "<p><strong>예상 총 대미지</strong> = 내림((1타 대미지 × 타수 + 무기 추가 대미지) × (1 + 추가 대미지 합 ÷ 100))</p>" +
                "<p><strong>필요 킬 수</strong> = 올림(몬스터 HP ÷ 예상 총 대미지)</p>" +
                "<p>상수 수정: <code>data/calc-phase-b.json → onekill</code> 편집 후 <code>python3 scripts/sync_data_js.py</code> 실행</p>" +
              "</div>" +
            "</details>" +
          "</aside>" +
        "</div>" +
      "</div>";
  }

  /* ==========================================================================
   * 2. #8 장비 재료 계산기 (Equipment Materials Cost Calculator)
   * ========================================================================== */

  function calculateEquipment(overrideCalc) {
    var d = getData().equipment || {};
    var tiers = Array.isArray(d.tiers) ? d.tiers : ["아카드", "인퍼널", "아퀼루스", "어비스", "이클립스"];
    var parts = Array.isArray(d.parts) ? d.parts : ["무기", "손목", "갑옷", "투구", "머리", "몸", "손", "다리"];
    var isoletParts = Array.isArray(d.isoletParts) ? d.isoletParts : ["손목"];
    var fixedMap = d.fixedNpcItems && typeof d.fixedNpcItems === "object" ? d.fixedNpcItems : {};
    var hagglePct = Number(d.haggleDiscountPct) || 10;
    var recipes = d.recipes && typeof d.recipes === "object" ? d.recipes : {};

    var st = getSlice("equipment", DEFAULT_EQUIPMENT, overrideCalc);
    var part = parts.indexOf(st.part) >= 0 ? st.part : parts[0];
    var isIsoletAllowed = isoletParts.indexOf(part) >= 0;
    var isolet = isIsoletAllowed && Boolean(st.isolet);
    var fromIdx = Math.min(tiers.length - 2, Math.max(0, Math.round(Number(st.fromIdx) || 0)));
    var toIdx = Math.min(tiers.length - 1, Math.max(fromIdx + 1, Math.round(Number(st.toIdx) || tiers.length - 1)));
    var prices = st.prices && typeof st.prices === "object" ? st.prices : {};
    var haggle = st.haggle && typeof st.haggle === "object" ? st.haggle : {};

    var recipeKey = isolet ? (part + "__isolet") : part;
    var allSteps = Array.isArray(recipes[recipeKey]) ? recipes[recipeKey] : (recipes[part] || []);

    var steps = [];
    var totalCostMan = 0;
    var unpricedCount = 0;
    var unpricedSeen = {};

    for (var i = fromIdx; i < toIdx; i++) {
      var rawStep = allSteps[i];
      if (!rawStep) continue;
      var stepSum = 0;
      var mats = (rawStep.materials || []).map(function (m) {
        var name = m.name;
        var count = Number(m.count) || 0;
        var fixed = fixedMap[name];
        if (fixed) {
          var haggleOn = Boolean(fixed.haggleAllowed && haggle[name]);
          var baseUnit = Number(fixed.priceMan) || 0;
          var unit = haggleOn ? Math.round(baseUnit * (1 - hagglePct / 100)) : baseUnit;
          var cost = unit * count;
          stepSum += cost;
          return {
            name: name,
            count: count,
            isFixed: true,
            haggleAllowed: Boolean(fixed.haggleAllowed),
            haggleOn: haggleOn,
            baseUnitMan: baseUnit,
            unitMan: unit,
            costMan: cost,
            note: fixed.note || ""
          };
        }
        var rawPrice = prices[name];
        var hasPrice = rawPrice !== "" && rawPrice !== null && rawPrice !== undefined && Number.isFinite(Number(rawPrice));
        var userUnit = hasPrice ? Math.max(0, Number(rawPrice)) : null;
        if (!hasPrice && !unpricedSeen[name]) { unpricedSeen[name] = true; unpricedCount++; }
        var uCost = userUnit !== null ? Math.round(userUnit * count) : 0;
        stepSum += uCost;
        return {
          name: name,
          count: count,
          isFixed: false,
          hasPrice: hasPrice,
          unitMan: userUnit,
          costMan: uCost
        };
      });
      totalCostMan += stepSum;
      steps.push({
        idx: i,
        fromName: rawStep.fromName,
        toName: rawStep.toName,
        materials: mats,
        subtotalMan: stepSum,
        pct: 0
      });
    }

    if (totalCostMan > 0) {
      steps.forEach(function (s) {
        s.pct = (s.subtotalMan / totalCostMan) * 100;
      });
    }

    return {
      tiers: tiers,
      parts: parts,
      part: part,
      isIsoletAllowed: isIsoletAllowed,
      isolet: isolet,
      recipeKey: recipeKey,
      fromIdx: fromIdx,
      toIdx: toIdx,
      hagglePct: hagglePct,
      steps: steps,
      totalCostMan: totalCostMan,
      unpricedCount: unpricedCount
    };
  }

  function buildEquipmentHeroHtml(sum) {
    var titlePath = sum.part + (sum.isolet ? "(이솔렛 서브검)" : "") + " · " + sum.tiers[sum.fromIdx] + " → " + sum.tiers[sum.toIdx];
    return (
      '<div class="calc-hero-top">' +
        '<div class="calc-hero-badge-wrap">' +
          '<span class="calc-hero-eyebrow">' + esc(titlePath) + "</span>" +
          '<strong class="calc-hero-ground">' + sum.steps.length + "단계 진화 합산</strong>" +
        "</div>" +
        '<div class="calc-hero-metric buff-hero-metric">' +
          '<span class="calc-hero-value">' + esc(fmtSeedMan(sum.totalCostMan)) + "</span><small>전체 제작 비용</small>" +
          '<span class="calc-hero-unit">' + (sum.unpricedCount > 0 ? ("미입력 " + sum.unpricedCount + "종 제외") : "모든 재료 입력됨") + "</span>" +
        "</div>" +
      "</div>" +
      (sum.unpricedCount > 0
        ? '<p class="meta-hint">가격이 비어 있는 재료 ' + sum.unpricedCount + "개는 0으로 합산됩니다. 동일 재료명은 자동으로 가격이 공유됩니다.</p>"
        : "")
    );
  }

  function buildEquipmentSplitHtml(sum) {
    var segs = sum.steps.map(function (s, idx) {
      if (s.subtotalMan <= 0) return "";
      return '<div class="eq-split-seg is-s' + (idx % 4) + '" style="width:' + s.pct.toFixed(2) + '%" title="' + esc(s.fromName + " → " + s.toName + ": " + fmtSeedMan(s.subtotalMan)) + '"></div>';
    }).join("");
    var legend = sum.steps.map(function (s, idx) {
      return (
        '<div class="eta-legend-row">' +
          '<span class="eta-legend-dot eq-dot is-s' + (idx % 4) + '"></span>' +
          '<strong>' + esc(s.fromName + " → " + s.toName) + "</strong>" +
          '<span class="eta-legend-val">' + esc(fmtSeedMan(s.subtotalMan)) + " (" + s.pct.toFixed(0) + "%)</span>" +
        "</div>"
      );
    }).join("");

    return (
      '<div class="eta-split-bar">' + (segs || '<div class="eta-split-empty"></div>') + "</div>" +
      '<div class="eta-split-legend">' + legend + "</div>"
    );
  }

  function sanitizeMatSlug(name) {
    return String(name || "")
      .trim()
      .replace(/[\s·\-\/]+/g, "_")
      .replace(/[\\/*?:"<>|()\[\],]+/g, "_")
      .replace(/_+/g, "_")
      .replace(/^_|_$/g, "")
      .slice(0, 64) || "mat";
  }

  function renderMaterialIcon(matName) {
    var key = "mat." + sanitizeMatSlug(matName);
    var fb = '<span class="pb-icon-badge">' + esc(String(matName || "?").slice(0, 1)) + "</span>";
    if (global.TWCalc && typeof global.TWCalc.renderCalcIcon === "function") {
      return global.TWCalc.renderCalcIcon(key, fb, "pb-mat-icon");
    }
    return '<span class="pb-mat-icon" aria-hidden="true">' + fb + "</span>";
  }

  function renderEquipment(ws) {
    var sum = calculateEquipment();
    var partChips = sum.parts.map(function (p) {
      var active = sum.part === p;
      return (
        '<button type="button" class="buff-base-chip' + (active ? " is-active" : "") + '"' +
          ' data-pb-action="eq-part" data-part="' + esc(p) + '" aria-pressed="' + String(active) + '">' +
          esc(p) +
        "</button>"
      );
    }).join("");

    var fromOpts = "";
    for (var fi = 0; fi < sum.tiers.length - 1; fi++) {
      fromOpts += '<option value="' + fi + '"' + (sum.fromIdx === fi ? " selected" : "") + ">" + esc(sum.tiers[fi]) + "</option>";
    }
    var toOpts = "";
    for (var ti = sum.fromIdx + 1; ti < sum.tiers.length; ti++) {
      toOpts += '<option value="' + ti + '"' + (sum.toIdx === ti ? " selected" : "") + ">" + esc(sum.tiers[ti]) + "</option>";
    }

    var cardsHtml = sum.steps.map(function (step, idx) {
      var matRows = step.materials.map(function (m) {
        var iconHtml = renderMaterialIcon(m.name);
        if (m.isFixed) {
          return (
            '<div class="eq-mat-row is-fixed">' +
              '<div class="eq-mat-name">' +
                iconHtml +
                '<strong>' + (global.TWItemEncyclopedia ? global.TWItemEncyclopedia.itemLink(m.name) : esc(m.name)) + '</strong>' +
                '<span class="eq-mat-qty">×' + fmtNum(m.count) + "</span>" +
                (m.haggleAllowed
                  ? ('<label class="eq-haggle-chip"><input type="checkbox" data-pb-check="eq-haggle" data-mat-name="' + esc(m.name) + '"' + (m.haggleOn ? " checked" : "") + ' /><span>흥정 -' + sum.hagglePct + "%</span></label>")
                  : "") +
              "</div>" +
              '<div class="eq-mat-right">' +
                '<span class="eq-fixed-price" data-eq-fixed="' + esc(m.name) + '">' + esc(fmtSeedMan(m.unitMan)) + "</span>" +
                '<span class="eq-line-sum" data-eq-line-step="' + step.idx + '" data-eq-line-mat="' + esc(m.name) + '">' + esc(fmtSeedMan(m.costMan)) + "</span>" +
              "</div>" +
            "</div>"
          );
        }
        return (
          '<div class="eq-mat-row">' +
            '<div class="eq-mat-name">' +
              iconHtml +
              '<strong>' + (global.TWItemEncyclopedia ? global.TWItemEncyclopedia.itemLink(m.name) : esc(m.name)) + '</strong>' +
              '<span class="eq-mat-qty">×' + fmtNum(m.count) + "</span>" +
            "</div>" +
            '<div class="eq-mat-right">' +
              '<span class="buff-inline-rate eq-price-box">' +
                '<input type="number" min="0" step="1" class="buff-rate-input eq-price-input" data-pb-eq-price="' + esc(m.name) + '" value="' + (m.hasPrice ? m.unitMan : "") + '" placeholder="만" aria-label="' + esc(m.name) + ' 단가(만)" />' +
                "<i>만</i>" +
              "</span>" +
              '<span class="eq-line-sum" data-eq-line-step="' + step.idx + '" data-eq-line-mat="' + esc(m.name) + '">' + esc(fmtSeedMan(m.costMan)) + "</span>" +
            "</div>" +
          "</div>"
        );
      }).join("");

      return (
        '<section class="eq-step-card">' +
          '<div class="eq-step-card-head">' +
            '<span class="eta-legend-dot eq-dot is-s' + (idx % 4) + '"></span>' +
            '<h4>' + esc(step.fromName) + ' <span aria-hidden="true">→</span> ' + esc(step.toName) + "</h4>" +
          "</div>" +
          '<div class="eq-mat-list">' + matRows + "</div>" +
          '<div class="eq-step-card-foot">소계 <strong id="eqStepSum_' + step.idx + '">' + esc(fmtSeedMan(step.subtotalMan)) + "</strong></div>" +
        "</section>"
      );
    }).join("");

    ws.innerHTML =
      '<div class="calc-shell" data-phase-b-mode="equipment">' +
        '<section class="calc-top-bar buff-top-bar">' +
          '<div class="calc-top-row">' +
            '<div class="calc-top-title">' +
              '<span class="calc-eyebrow">아카드 → 인퍼널 → 아퀼루스 → 어비스 → 이클립스 제작 비용</span>' +
              "<h2>장비 재료 계산기</h2>" +
            "</div>" +
            '<div class="calc-top-controls">' +
              '<button type="button" class="btn btn-sm btn-ghost" data-pb-action="reset-mode">가격 · 설정 초기화</button>' +
            "</div>" +
          "</div>" +
        "</section>" +

        '<div class="calc-hub-layout">' +
          '<div class="calc-inputs-col">' +
            '<section class="calc-step-card">' +
              '<div class="calc-step-head">' +
                '<div class="calc-step-title"><span class="calc-step-no">1</span><h3>부위 · 진화 구간</h3></div>' +
                (sum.isIsoletAllowed
                  ? ('<label class="pa-check-row pa-inline-check"><input type="checkbox" data-pb-check="eq-isolet"' + (sum.isolet ? " checked" : "") + " /><span>이솔렛 전용 (서브검)</span></label>")
                  : '<span class="meta-hint">8부위 진화 레시피 지원</span>') +
              "</div>" +
              '<div class="buff-base-chips">' + partChips + "</div>" +
              '<div class="pa-form-grid eq-path-grid">' +
                '<label class="pa-field"><span>시작 장비</span><select class="select-input" data-pb-select="eq-from">' + fromOpts + "</select></label>" +
                '<label class="pa-field"><span>목표 장비</span><select class="select-input" data-pb-select="eq-to">' + toOpts + "</select></label>" +
              "</div>" +
            "</section>" +
          "</div>" +

          '<aside class="calc-result-col">' +
            '<section class="calc-hero-card buff-hero-card" id="eqHeroCard">' +
              buildEquipmentHeroHtml(sum) + (global.TWItemEncyclopedia ? global.TWItemEncyclopedia.equipment(sum) : "") +
            "</section>" +
            '<section class="calc-step-card">' +
              '<div class="calc-step-head">' +
                '<div class="calc-step-title"><span class="calc-step-no">%</span><h3>단계별 비용 비중</h3></div>' +
              "</div>" +
              '<div id="eqSplitBar">' + buildEquipmentSplitHtml(sum) + "</div>" +
            "</section>" +
          "</aside>" +
        "</div>" +

        '<section class="calc-step-card">' +
          '<div class="calc-step-head">' +
            '<div class="calc-step-title"><span class="calc-step-no">2</span><h3>재료 단가 입력 (단위: 만 시드)</h3></div>' +
            '<span class="meta-hint">입력한 단가는 부위·단계 간 자동 공유되며 브라우저에 저장됩니다</span>' +
          "</div>" +
          '<div class="eq-steps-grid">' + cardsHtml + "</div>" +
        "</section>" +

        '<details class="calc-formula-details">' +
          "<summary>장비 재료 · 흥정 할인 안내 (CALC_FORMULAS.md)</summary>" +
          '<div class="calc-formula-body">' +
            "<p><strong>NPC 고정가 재료 흥정:</strong> 로울라 호감도 흥정 체크 시 정가에서 " + sum.hagglePct + "% 할인 (예: 가공된 달의 광물 10억 → 9억, 룬의 원석 20개 60억 → 54억)</p>" +
            "<p><strong>이솔렛 전용:</strong> 손목 부위에서 체크 시 서브검(무기 계열) 재료 레시피로 전환됩니다.</p>" +
            "<p>상수 수정: <code>data/calc-phase-b.json → equipment</code> 편집 후 <code>python3 scripts/sync_data_js.py</code> 실행</p>" +
          "</div>" +
        "</details>" +
      "</div>";
  }

  /* ==========================================================================
   * 3. #9 인크립트 최적화 계산기 (DP Scroll + Encrypt Optimizer)
   * ========================================================================== */

  function getEncryptStageProb(kind, stage) {
    var kinds = (getData().encrypt || {}).kinds || {};
    if (kind === "eta") {
      return Number((kinds.eta || {}).fixedProbPct) || 1.0;
    }
    var v = kinds.vianu || {};
    var base = Number(v.baseProbPct) || 0.070;
    var drop = Number(v.stepDropPct) || 0.005;
    var minP = Number(v.minProbPct) || 0.010;
    return Math.max(minP, Math.round((base - Math.max(0, stage) * drop) * 10000) / 10000);
  }

  function calculateEncrypt(overrideCalc) {
    var d = getData().encrypt || {};
    var maxNeed = Number(d.maxNeed) || 500;
    var discountPct = Number(d.discountPct) || 20;
    var st = getSlice("encrypt", DEFAULT_ENCRYPT, overrideCalc);

    var current = Math.max(0, Math.round(Number(st.current) || 0));
    var limit = Math.max(0, Math.round(Number(st.limit) || 0));
    var need = Math.max(0, limit - current);
    var kind = st.kind === "eta" ? "eta" : "vianu";
    var discount = Boolean(st.discount);
    var hasOpenSlot = typeof st.hasOpenSlot === "boolean" ? st.hasOpenSlot : true;
    var stage = Math.max(0, Math.round(Number(st.stage) || 0));
    var feeMan = Math.max(0, Number(st.feeMan) || 0);
    var etaScrollMan = Math.max(0, Number(st.etaScrollMan) || 0);

    var effSeedFeeMan = discount ? Math.round(feeMan * (1 - discountPct / 100)) : Math.round(feeMan);
    var attemptCostMan = kind === "eta" ? (effSeedFeeMan + etaScrollMan) : effSeedFeeMan;
    var startProbPct = getEncryptStageProb(kind, stage);

    var scrolls = Array.isArray(st.scrolls) ? st.scrolls : DEFAULT_ENCRYPT.scrolls;
    var activeScrolls = [];
    for (var i = 0; i < scrolls.length; i++) {
      var s = scrolls[i];
      if (!s || !s.enabled) continue;
      var val = Math.round(Number(s.value) || 0);
      var hasP = s.priceEok !== "" && s.priceEok !== null && s.priceEok !== undefined && Number.isFinite(Number(s.priceEok)) && Number(s.priceEok) >= 0;
      if (val > 0 && hasP) {
        activeScrolls.push({
          idx: i,
          value: val,
          priceEok: Number(s.priceEok),
          costMan: Math.round(Number(s.priceEok) * 10000)
        });
      }
    }

    var baseInfo = {
      current: current,
      limit: limit,
      need: need,
      maxNeed: maxNeed,
      kind: kind,
      discount: discount,
      discountPct: discountPct,
      hasOpenSlot: hasOpenSlot,
      stage: stage,
      feeMan: feeMan,
      effSeedFeeMan: effSeedFeeMan,
      etaScrollMan: etaScrollMan,
      attemptCostMan: attemptCostMan,
      startProbPct: startProbPct,
      activeScrolls: activeScrolls,
      status: "ok",
      best: null,
      comparisons: []
    };

    if (need <= 0) {
      baseInfo.status = "no_need";
      return baseInfo;
    }
    if (need > maxNeed) {
      baseInfo.status = "too_large";
      return baseInfo;
    }
    if (!activeScrolls.length) {
      baseInfo.status = "no_scrolls";
      return baseInfo;
    }

    var minVal = activeScrolls[0].value;
    for (var m = 1; m < activeScrolls.length; m++) {
      if (activeScrolls[m].value < minVal) minVal = activeScrolls[m].value;
    }
    var maxK = Math.min(80, Math.ceil(need / minVal));

    // Precompute cumulative expected encrypt costs & attempts for 0..maxK encrypts
    var cumInkCost = [0];
    var cumAttempts = [0];
    for (var e = 0; e < maxK; e++) {
      var p = getEncryptStageProb(kind, stage + e);
      var expAtt = 100 / p;
      cumAttempts.push(cumAttempts[e] + expAtt);
      cumInkCost.push(cumInkCost[e] + attemptCostMan * expAtt);
    }

    // 2D DP: dp[k][g] = minimum scroll cost (만) to achieve capped gain g using exactly k scrolls
    var INF = Number.POSITIVE_INFINITY;
    var dp = new Array(maxK + 1);
    var choice = new Array(maxK + 1);
    var prevG = new Array(maxK + 1);
    for (var kk = 0; kk <= maxK; kk++) {
      dp[kk] = new Array(need + 1).fill(INF);
      choice[kk] = new Array(need + 1).fill(-1);
      prevG[kk] = new Array(need + 1).fill(-1);
    }
    dp[0][0] = 0;

    for (var k = 1; k <= maxK; k++) {
      var prevRow = dp[k - 1];
      var curRow = dp[k];
      for (var g = 0; g <= need; g++) {
        if (prevRow[g] === INF) continue;
        for (var si = 0; si < activeScrolls.length; si++) {
          var sc = activeScrolls[si];
          var nextG = g + sc.value;
          if (nextG > need) nextG = need;
          var cand = prevRow[g] + sc.costMan;
          if (cand < curRow[nextG]) {
            curRow[nextG] = cand;
            choice[k][nextG] = si;
            prevG[k][nextG] = g;
          }
        }
      }
    }

    var bestK = -1;
    var bestTotal = INF;
    var bestEnc = 0;
    for (var kTry = 1; kTry <= maxK; kTry++) {
      if (dp[kTry][need] === INF) continue;
      var numEnc = hasOpenSlot ? Math.max(0, kTry - 1) : kTry;
      var total = dp[kTry][need] + cumInkCost[numEnc];
      if (total < bestTotal || (Math.abs(total - bestTotal) < 1e-6 && numEnc < bestEnc)) {
        bestTotal = total;
        bestK = kTry;
        bestEnc = numEnc;
      }
    }

    if (bestK < 0) {
      baseInfo.status = "unreachable";
      return baseInfo;
    }

    // Reconstruct scroll counts
    var countMap = {};
    var gPtr = need;
    var totalGain = 0;
    for (var stepK = bestK; stepK >= 1; stepK--) {
      var sIdx = choice[stepK][gPtr];
      var scObj = activeScrolls[sIdx];
      countMap[scObj.value] = (countMap[scObj.value] || 0) + 1;
      totalGain += scObj.value;
      gPtr = prevG[stepK][gPtr];
    }

    var breakdown = Object.keys(countMap).map(function (valStr) {
      var vNum = Number(valStr);
      var cnt = countMap[valStr];
      var ref = activeScrolls.find(function (x) { return x.value === vNum; });
      var unitMan = ref ? ref.costMan : 0;
      return {
        value: vNum,
        count: cnt,
        unitCostMan: unitMan,
        sumCostMan: unitMan * cnt
      };
    }).sort(function (a, b) { return b.value - a.value; });

    var scrollCostMan = dp[bestK][need];
    var inkCostMan = cumInkCost[bestEnc];
    var totalCostMan = scrollCostMan + inkCostMan;
    var expAttempts = cumAttempts[bestEnc];

    baseInfo.best = {
      scrollCount: bestK,
      encryptCount: bestEnc,
      totalGain: totalGain,
      overshoot: Math.max(0, totalGain - need),
      scrollCostMan: scrollCostMan,
      inkCostMan: inkCostMan,
      totalCostMan: totalCostMan,
      expectedAttempts: expAttempts,
      scrollPct: totalCostMan > 0 ? (scrollCostMan / totalCostMan) * 100 : 0,
      inkPct: totalCostMan > 0 ? (inkCostMan / totalCostMan) * 100 : 0,
      breakdown: breakdown
    };

    // Single-scroll baseline comparisons
    baseInfo.comparisons = activeScrolls.map(function (sc) {
      var kSingle = Math.ceil(need / sc.value);
      var encSingle = hasOpenSlot ? Math.max(0, kSingle - 1) : kSingle;
      var sCost = kSingle * sc.costMan;
      var iCost = 0;
      for (var ei = 0; ei < encSingle; ei++) {
        var pp = getEncryptStageProb(kind, stage + ei);
        iCost += attemptCostMan * (100 / pp);
      }
      var tot = sCost + iCost;
      return {
        value: sc.value,
        scrollCount: kSingle,
        encryptCount: encSingle,
        scrollCostMan: sCost,
        inkCostMan: iCost,
        totalCostMan: tot,
        diffFromBest: tot - totalCostMan
      };
    });

    return baseInfo;
  }

  function buildEncryptFeeNoteHtml(sum) {
    return (
      '<span class="buff-fact-pill"><em>' + sum.stage + "단계 성공 확률</em><b>" + sum.startProbPct.toFixed(3) + "%</b></span>" +
      '<span class="buff-fact-pill is-accent"><em>1회 시도 비용</em><b>' + esc(fmtSeedMan(sum.attemptCostMan)) + "</b></span>" +
      '<span class="meta-hint">' + (sum.kind === "vianu" ? "인크립트 1단계마다 0.005%p 하락 (최저 0.010%)" : "에타는 단계와 무관하게 고정 1.0% · 할인은 시드 비용만 적용") + "</span>"
    );
  }

  function buildEncryptHeroHtml(sum) {
    if (sum.status === "no_need") {
      return (
        '<div class="calc-hero-top">' +
          '<div class="calc-hero-badge-wrap"><span class="calc-hero-eyebrow">가장 저렴한 루트</span><strong class="calc-hero-ground">인챈트 한계치를 현재보다 높게 입력하세요</strong></div>' +
          '<div class="calc-hero-metric buff-hero-metric"><span class="calc-hero-value">—</span><span class="calc-hero-unit">입력 대기</span></div>' +
        "</div>"
      );
    }
    if (sum.status === "too_large") {
      return (
        '<div class="calc-hero-top">' +
          '<div class="calc-hero-badge-wrap"><span class="calc-hero-eyebrow">입력 범위 초과</span><strong class="calc-hero-ground">잔여 필요 인챈트가 ' + sum.maxNeed + "을 초과했습니다</strong></div>" +
          '<div class="calc-hero-metric buff-hero-metric"><span class="calc-hero-value is-warn">제한 초과</span><span class="calc-hero-unit">최대 ' + sum.maxNeed + "</span></div>" +
        "</div>"
      );
    }
    if (sum.status === "no_scrolls" || !sum.best) {
      return (
        '<div class="calc-hero-top">' +
          '<div class="calc-hero-badge-wrap"><span class="calc-hero-eyebrow">주문서 가격 필요</span><strong class="calc-hero-ground">최소 1개 이상의 주문서 가격(억)을 입력하세요</strong></div>' +
          '<div class="calc-hero-metric buff-hero-metric"><span class="calc-hero-value">—</span><span class="calc-hero-unit">필요 +' + fmtNum(sum.need) + "</span></div>" +
        "</div>"
      );
    }

    var b = sum.best;
    var pills = b.breakdown.map(function (it) {
      return '<span class="buff-fact-pill is-accent"><em>+' + it.value + " 주문서</em><b>" + it.count + "장</b></span>";
    }).join("");

    return (
      '<div class="calc-hero-top">' +
        '<div class="calc-hero-badge-wrap">' +
          '<span class="calc-hero-eyebrow">최저 기대 총비용 (필요 +' + fmtNum(sum.need) + ")</span>" +
          '<strong class="calc-hero-ground">주문서 ' + b.scrollCount + "장 · 인크립트 " + b.encryptCount + "회" + (b.overshoot > 0 ? (" (초과 +" + b.overshoot + ")") : "") + "</strong>" +
        "</div>" +
        '<div class="calc-hero-metric buff-hero-metric">' +
          '<span class="calc-hero-value">' + esc(fmtSeedMan(b.totalCostMan)) + "</span>" +
          '<span class="calc-hero-unit">기대 시도 ' + fmtNum(b.expectedAttempts) + "회</span>" +
        "</div>" +
      "</div>" +
      '<div class="buff-facts-row">' + pills + "</div>"
    );
  }

  function buildEncryptDetailHtml(sum) {
    if (sum.status !== "ok" || !sum.best) {
      return '<p class="meta-hint">한계치와 주문서 가격을 입력하면 주문서·인크립트 비중 및 단일 주문서 비교표가 표시됩니다.</p>';
    }
    var b = sum.best;
    var splitHtml =
      '<div class="eta-split-bar">' +
        '<div class="enc-split-seg is-scroll" style="width:' + b.scrollPct.toFixed(2) + '%" title="주문서 비용 ' + esc(fmtSeedMan(b.scrollCostMan)) + '"></div>' +
        '<div class="enc-split-seg is-ink" style="width:' + b.inkPct.toFixed(2) + '%" title="인크립트 기대 비용 ' + esc(fmtSeedMan(b.inkCostMan)) + '"></div>' +
      "</div>" +
      '<div class="eta-split-legend">' +
        '<div class="eta-legend-row"><span class="eta-legend-dot enc-dot is-scroll"></span><strong>주문서 비용</strong><span class="eta-legend-val">' + esc(fmtSeedMan(b.scrollCostMan)) + " (" + b.scrollPct.toFixed(1) + "%)</span></div>" +
        '<div class="eta-legend-row"><span class="eta-legend-dot enc-dot is-ink"></span><strong>인크립트 기대 비용</strong><span class="eta-legend-val">' + esc(fmtSeedMan(b.inkCostMan)) + " (" + b.inkPct.toFixed(1) + "%)</span></div>" +
      "</div>";

    var compRows = sum.comparisons.map(function (c) {
      var isBest = Math.abs(c.diffFromBest) < 1;
      return (
        '<tr class="' + (isBest ? "weapon-grade-row is-matched" : "") + '">' +
          "<td><strong>+" + c.value + " 단일</strong>" + (isBest ? ' <i class="pa-match-tag">최적</i>' : "") + "</td>" +
          '<td class="num">' + c.scrollCount + "장 / " + c.encryptCount + "회</td>" +
          '<td class="num">' + esc(fmtSeedMan(c.totalCostMan)) + "</td>" +
          '<td class="num">' + (isBest ? "기준" : ("+" + esc(fmtSeedMan(c.diffFromBest)))) + "</td>" +
        "</tr>"
      );
    }).join("");

    return (
      splitHtml +
      '<table class="calc-steps-table weapon-grades-table enc-comp-table">' +
        '<thead><tr><th>비교 조합</th><th class="num">주문서/인크</th><th class="num">기대 총비용</th><th class="num">차액</th></tr></thead>' +
        "<tbody>" + compRows + "</tbody>" +
      "</table>"
    );
  }

  function renderEncrypt(ws) {
    var d = getData().encrypt || {};
    var kinds = d.kinds || {};
    var st = getSlice("encrypt", DEFAULT_ENCRYPT);
    var sum = calculateEncrypt();
    var kindMeta = kinds[sum.kind] || kinds.vianu || { feePresets: [] };

    var itemOpts = '<option value="">직접 입력 (장비 DB 미연동)</option>' +
      (Array.isArray(_items) ? _items : []).map(function (it) {
        return '<option value="' + esc(it.id) + '"' + (st.itemId === it.id ? " selected" : "") + ">" + esc(it.name) + " (" + esc(it.slot || "") + ")</option>";
      }).join("");

    var pickedItem = st.itemId ? (_items || []).find(function (it) { return it.id === st.itemId; }) : null;
    var encPickedHtml = "";
    if (pickedItem) {
      var eThumb = (global.TWCalc && typeof global.TWCalc.renderItemThumb === "function")
        ? global.TWCalc.renderItemThumb(pickedItem, pickedItem.slot, "calc-picked-icon")
        : "";
      encPickedHtml =
        '<div class="calc-picked-item-pill">' +
          eThumb +
          '<strong>' + esc(pickedItem.name) + "</strong>" +
          (pickedItem.slot ? '<span class="cat-tag">' + esc(pickedItem.slot) + "</span>" : "") +
        "</div>";
    }
    var statChipsHtml = "";
    if (pickedItem && pickedItem.maxStats && pickedItem.baseStats) {
      var statKeys = Object.keys(pickedItem.maxStats);
      statChipsHtml = '<div class="enc-stat-chips">' + statKeys.map(function (sk) {
        var baseVal = Math.max(0, Math.round(Number(pickedItem.baseStats[sk]) || 0));
        var maxVal = Math.max(baseVal, Math.round(Number(pickedItem.maxStats[sk]) || baseVal));
        var active = st.statKey === sk;
        return (
          '<button type="button" class="buff-base-chip' + (active ? " is-active" : "") + '"' +
            ' data-pb-action="enc-stat-key" data-stat-key="' + esc(sk) + '" data-base="' + baseVal + '" data-limit="' + maxVal + '">' +
            esc(sk) + " (" + baseVal + "→" + maxVal + ")" +
          "</button>"
        );
      }).join("") + "</div>";
    }

    var feePresetsHtml = (kindMeta.feePresets || []).map(function (fp) {
      var active = Math.round(sum.feeMan) === fp.feeMan;
      return (
        '<button type="button" class="buff-base-chip' + (active ? " is-active" : "") + '"' +
          ' data-pb-action="enc-fee-preset" data-fee="' + fp.feeMan + '">' +
          esc(fp.label) + " · " + fmtNum(fp.feeMan) + "만" +
        "</button>"
      );
    }).join("");

    var etaBoxHtml = "";
    if (sum.kind === "eta") {
      var tpInfo = "";
      var tpSeed = st.tpSeedEok !== "" && Number(st.tpSeedEok) > 0 ? Number(st.tpSeedEok) : 0;
      if (tpSeed > 0 && st.tpBundle > 0) {
        var perScrollMan = Math.round((tpSeed * 10000 / st.tpBundle) * (Number((kinds.eta || {}).tpPerScroll) || 468));
        tpInfo = "1장 환산 약 " + fmtSeedMan(perScrollMan);
      }
      etaBoxHtml =
        '<div class="enc-tp-box">' +
          '<label class="pa-field"><span>에타 인크립트 주문서 가격 (만원 · 할인 미적용)</span>' +
          '<input type="number" min="0" step="100" class="text-input calc-num-input" data-pb-input="enc-etaScrollMan" value="' + sum.etaScrollMan + '" /></label>' +
          '<div class="enc-tp-helper">' +
            '<span class="meta-hint">TP 시세 환산 참고:</span>' +
            '<input type="number" min="0" step="0.1" class="text-input calc-num-input" data-pb-input="enc-tpSeedEok" value="' + (st.tpSeedEok !== "" ? st.tpSeedEok : "") + '" placeholder="46,800 TP당 억" />' +
            '<span class="meta-hint" id="encTpHint">' + esc(tpInfo) + "</span>" +
          "</div>" +
        "</div>";
    }

    var scrollRowsHtml = (st.scrolls || DEFAULT_ENCRYPT.scrolls).map(function (sc, idx) {
      return (
        '<div class="enc-scroll-row">' +
          '<label class="pa-check-row"><input type="checkbox" data-pb-check="enc-scroll-on" data-idx="' + idx + '"' + (sc.enabled ? " checked" : "") + " /><span>사용</span></label>" +
          '<input type="number" min="1" step="1" class="text-input calc-num-input" data-pb-input="enc-scroll-val" data-idx="' + idx + '" value="' + sc.value + '" aria-label="주문서 수치" />' +
          '<span class="buff-inline-rate eq-price-box">' +
            '<input type="number" min="0" step="0.1" class="buff-rate-input eq-price-input" data-pb-input="enc-scroll-price" data-idx="' + idx + '" value="' + (sc.priceEok !== "" ? sc.priceEok : "") + '" placeholder="예: 10" aria-label="주문서 가격(억)" />' +
            "<i>억</i>" +
          "</span>" +
        "</div>"
      );
    }).join("");

    ws.innerHTML =
      '<div class="calc-shell" data-phase-b-mode="encrypt">' +
        '<section class="calc-top-bar buff-top-bar">' +
          '<div class="calc-top-row">' +
            '<div class="calc-top-title">' +
              '<span class="calc-eyebrow">DP 기대비용 최소화 · 주문서 혼합 루트 탐색 (비아누 / 에타)</span>' +
              "<h2>인크립트 최적화 계산기</h2>" +
            "</div>" +
            '<div class="calc-top-controls">' +
              '<button type="button" class="btn btn-sm btn-ghost" data-pb-action="reset-mode">현재 탭 초기화</button>' +
            "</div>" +
          "</div>" +
        "</section>" +

        '<div class="calc-hub-layout">' +
          '<div class="calc-inputs-col">' +
            '<section class="calc-step-card">' +
              '<div class="calc-step-head">' +
                '<div class="calc-step-title"><span class="calc-step-no">1</span><h3>장비 · 목표 인챈트</h3></div>' +
                '<span class="calc-equip-count" id="encNeedBadge">필요 +' + fmtNum(sum.need) + "</span>" +
              "</div>" +
              '<div class="pa-weapon-db-bar enc-db-bar">' +
                '<label class="pa-weapon-db-label" for="encDbSelect">장비 DB 불러오기</label>' +
                '<select id="encDbSelect" class="select-input" data-pb-select="enc-item">' + itemOpts + "</select>" +
                encPickedHtml +
              "</div>" +
              statChipsHtml +
              '<div class="pa-form-grid pa-eta-lv-grid">' +
                '<label class="pa-field"><span>현재 인챈트</span><input type="number" min="0" step="1" class="text-input calc-num-input" data-pb-input="enc-current" value="' + sum.current + '" /></label>' +
                '<label class="pa-field"><span>인챈트 한계치</span><input type="number" min="0" step="1" class="text-input calc-num-input" data-pb-input="enc-limit" value="' + sum.limit + '" /></label>' +
              "</div>" +
            "</section>" +

            '<section class="calc-step-card">' +
              '<div class="calc-step-head">' +
                '<div class="calc-step-title"><span class="calc-step-no">2</span><h3>인크립트 설정</h3></div>' +
                '<div class="enc-toggles">' +
                  '<label class="pa-check-row pa-inline-check"><input type="checkbox" data-pb-check="enc-discount"' + (sum.discount ? " checked" : "") + " /><span>20% 할인</span></label>" +
                  '<label class="pa-check-row pa-inline-check"><input type="checkbox" data-pb-check="enc-openSlot"' + (sum.hasOpenSlot ? " checked" : "") + " /><span>빈 슬롯 1칸 보유</span></label>" +
                "</div>" +
              "</div>" +
              '<div class="pa-grade-seg ok-mode-seg">' +
                '<button type="button" class="pa-grade-btn' + (sum.kind === "vianu" ? " is-active" : "") + '" data-pb-action="enc-kind" data-kind="vianu"><strong>비아누</strong><span>0.070% → 0.010%</span></button>' +
                '<button type="button" class="pa-grade-btn' + (sum.kind === "eta" ? " is-active" : "") + '" data-pb-action="enc-kind" data-kind="eta"><strong>에타</strong><span>고정 1.0%</span></button>' +
              "</div>" +
              '<div class="pa-form-grid pa-eta-lv-grid">' +
                '<label class="pa-field"><span>현재 인크립트 단계</span><input type="number" min="0" step="1" class="text-input calc-num-input" data-pb-input="enc-stage" value="' + sum.stage + '" /></label>' +
                '<label class="pa-field"><span>1회 시드 비용 (만원)</span><input type="number" min="0" step="1" class="text-input calc-num-input" data-pb-input="enc-feeMan" value="' + sum.feeMan + '" /></label>' +
              "</div>" +
              '<div class="buff-base-chips">' + feePresetsHtml + "</div>" +
              etaBoxHtml +
              '<div class="buff-facts-row" id="encFeeNote">' + buildEncryptFeeNoteHtml(sum) + "</div>" +
            "</section>" +

            '<section class="calc-step-card">' +
              '<div class="calc-step-head">' +
                '<div class="calc-step-title"><span class="calc-step-no">3</span><h3>사용할 주문서 목록 (가격 단위: 억 시드)</h3></div>' +
              "</div>" +
              '<div class="enc-scroll-head"><span>사용</span><span>수치 (+N)</span><span>가격 (억)</span></div>' +
              '<div class="enc-scroll-list">' + scrollRowsHtml + "</div>" +
            "</section>" +
          "</div>" +

          '<aside class="calc-result-col">' +
            '<section class="calc-hero-card buff-hero-card" id="encHeroCard">' +
              buildEncryptHeroHtml(sum) +
            "</section>" +
            '<section class="calc-step-card">' +
              '<div class="calc-step-head">' +
                '<div class="calc-step-title"><span class="calc-step-no">%</span><h3>비용 비중 · 단일 주문서 비교</h3></div>' +
              "</div>" +
              '<div id="encResultDetail">' + buildEncryptDetailHtml(sum) + "</div>" +
            "</section>" +
            '<details class="calc-formula-details">' +
              "<summary>DP 최적화 · 공식 확률 안내 (CALC_FORMULAS.md)</summary>" +
              '<div class="calc-formula-body">' +
                "<p><strong>비아누 확률:</strong> 0회 0.070%, 1회마다 -0.005%p 감소, 12회 이상 0.010% 고정</p>" +
                "<p><strong>에타 확률:</strong> 단계 무관 1.0% 고정 (20% 할인은 시드 비용에만 적용)</p>" +
                "<p><strong>DP 목표:</strong> min(주문서 비용 합 + Σ 기대 인크립트 비용) (빈 슬롯 1칸 보유 시 인크립트 k-1회)</p>" +
                "<p>상수 수정: <code>data/calc-phase-b.json → encrypt</code> 편집 후 <code>python3 scripts/sync_data_js.py</code> 실행</p>" +
              "</div>" +
            "</details>" +
          "</aside>" +
        "</div>" +
      "</div>";
  }

  /* ==========================================================================
   * 4. Shared Live Update & Event Delegation
   * ========================================================================== */

  function updateLiveResults(mode) {
    if (mode === "onekill") {
      var ok = calculateOnekill();
      if (ok.mode === "level") {
        var manualInp = document.querySelector('[data-pb-input="ok-manualDamage"]');
        if (manualInp) manualInp.value = ok.perHit;
      }
      var hpHint = $("okGroundHpHint");
      if (hpHint) hpHint.textContent = "HP " + fmtNum(ok.targetHp);
      var exSum = $("okExtraSum");
      if (exSum) exSum.textContent = "합 +" + fmtNum(ok.extraPct) + "%";
      var okHero = $("okHeroCard");
      if (okHero) okHero.innerHTML = buildOnekillHeroHtml(ok);
      var steps = buildOnekillStepsHtml(ok);
      var sb = $("okStepsBody");
      var sf = $("okStepsFoot");
      if (sb) sb.innerHTML = steps.body;
      if (sf) sf.innerHTML = steps.foot;
      return;
    }

    if (mode === "equipment") {
      var eq = calculateEquipment();
      var eqHero = $("eqHeroCard");
      if (eqHero) eqHero.innerHTML = buildEquipmentHeroHtml(eq) + (global.TWItemEncyclopedia ? global.TWItemEncyclopedia.equipment(eq) : "");
      var eqSplit = $("eqSplitBar");
      if (eqSplit) eqSplit.innerHTML = buildEquipmentSplitHtml(eq);
      var ws = $("calcWorkspace");
      eq.steps.forEach(function (step) {
        var footEl = $("eqStepSum_" + step.idx);
        if (footEl) footEl.textContent = fmtSeedMan(step.subtotalMan);
        step.materials.forEach(function (m) {
          if (!ws) return;
          var lineEl = ws.querySelector('[data-eq-line-step="' + step.idx + '"][data-eq-line-mat="' + m.name.replace(/"/g, '\\"') + '"]');
          if (lineEl) lineEl.textContent = fmtSeedMan(m.costMan);
          if (m.isFixed) {
            var fixEl = ws.querySelector('[data-eq-fixed="' + m.name.replace(/"/g, '\\"') + '"]');
            if (fixEl) fixEl.textContent = fmtSeedMan(m.unitMan);
          }
        });
      });
      return;
    }

    if (mode === "encrypt") {
      var en = calculateEncrypt();
      var needB = $("encNeedBadge");
      if (needB) needB.textContent = "필요 +" + fmtNum(en.need);
      var feeN = $("encFeeNote");
      if (feeN) feeN.innerHTML = buildEncryptFeeNoteHtml(en);
      var enHero = $("encHeroCard");
      if (enHero) enHero.innerHTML = buildEncryptHeroHtml(en);
      var enDet = $("encResultDetail");
      if (enDet) enDet.innerHTML = buildEncryptDetailHtml(en);
      var tpHint = $("encTpHint");
      if (tpHint && en.kind === "eta") {
        var st = getSlice("encrypt", DEFAULT_ENCRYPT);
        var tpSeed = st.tpSeedEok !== "" && Number(st.tpSeedEok) > 0 ? Number(st.tpSeedEok) : 0;
        var tpPer = Number((((getData().encrypt || {}).kinds || {}).eta || {}).tpPerScroll) || 468;
        tpHint.textContent = tpSeed > 0 ? ("1장 환산 약 " + fmtSeedMan(Math.round((tpSeed * 10000 / (st.tpBundle || 46800)) * tpPer))) : "";
      }
    }
  }

  function render(mode, containerEl) {
    var ws = containerEl || $("calcWorkspace");
    if (!ws) return;
    if (mode === "onekill") renderOnekill(ws);
    else if (mode === "equipment") renderEquipment(ws);
    else if (mode === "encrypt") renderEncrypt(ws);
  }

  function getActiveMode(ws) {
    var root = ws && ws.querySelector("[data-phase-b-mode]");
    return root ? root.getAttribute("data-phase-b-mode") : null;
  }

  function bindEvents() {
    if (_bound) return;
    var ws = $("calcWorkspace");
    if (!ws) return;
    _bound = true;

    ws.addEventListener("input", function (e) {
      var mode = getActiveMode(ws);
      if (!mode) return;
      var target = e.target;
      var calc = getCalcState();

      if (mode === "equipment" && target.dataset.pbEqPrice !== undefined) {
        var matName = target.dataset.pbEqPrice;
        var eq = getSlice("equipment", DEFAULT_EQUIPMENT, calc);
        if (!eq.prices) eq.prices = {};
        if (target.value === "") {
          delete eq.prices[matName];
        } else {
          var pv = Number(target.value);
          if (!Number.isFinite(pv)) return;
          eq.prices[matName] = Math.max(0, Math.round(pv * 100) / 100);
        }
        saveCalcState(calc);
        // Sync sibling inputs for the same material without touching activeElement
        ws.querySelectorAll("[data-pb-eq-price]").forEach(function (inp) {
          if (inp !== target && inp.dataset.pbEqPrice === matName && document.activeElement !== inp) {
            inp.value = target.value;
          }
        });
        updateLiveResults("equipment");
        return;
      }

      var key = target.dataset.pbInput;
      if (!key) return;
      var raw = target.value;

      if (mode === "onekill" && key.indexOf("ok-") === 0) {
        var ok = getSlice("onekill", DEFAULT_ONEKILL, calc);
        var val = raw === "" ? 0 : Number(raw);
        if (!Number.isFinite(val)) return;
        if (key === "ok-customHp") ok.customHp = Math.max(1, Math.round(val));
        else if (key === "ok-etaLevel") ok.etaLevel = parseEtaLevel(raw, 0);
        else if (key === "ok-manualDamage") ok.manualDamage = Math.max(0, Math.round(val));
        else if (key === "ok-weaponAdd") ok.weaponAdd = Math.max(0, Math.round(val));
        else if (key === "ok-etc") {
          if (!ok.extras) ok.extras = cloneObj(DEFAULT_ONEKILL.extras);
          ok.extras.etc = Math.max(0, Math.round(val));
        }
        saveCalcState(calc);
        updateLiveResults("onekill");
        return;
      }

      if (mode === "encrypt" && key.indexOf("enc-") === 0) {
        var en = getSlice("encrypt", DEFAULT_ENCRYPT, calc);
        if (key === "enc-current" || key === "enc-limit") {
          var nv = raw === "" ? 0 : Number(raw);
          if (!Number.isFinite(nv)) return;
          en[key.replace("enc-", "")] = Math.max(0, Math.round(nv));
          en.itemId = "";
          en.statKey = "";
          var sel = $("encDbSelect");
          if (sel) sel.value = "";
        } else if (key === "enc-stage") {
          var sv = raw === "" ? 0 : Number(raw);
          if (!Number.isFinite(sv)) return;
          en.stage = Math.max(0, Math.round(sv));
        } else if (key === "enc-feeMan" || key === "enc-etaScrollMan") {
          var fv = raw === "" ? 0 : Number(raw);
          if (!Number.isFinite(fv)) return;
          en[key.replace("enc-", "")] = Math.max(0, Math.round(fv));
        } else if (key === "enc-tpSeedEok") {
          en.tpSeedEok = raw === "" ? "" : Math.max(0, Number(raw) || 0);
        } else if (key === "enc-scroll-val") {
          var idxV = Number(target.dataset.idx);
          var vNum = raw === "" ? 1 : Number(raw);
          if (!Number.isFinite(vNum)) return;
          en.scrolls[idxV].value = Math.max(1, Math.round(vNum));
        } else if (key === "enc-scroll-price") {
          var idxP = Number(target.dataset.idx);
          if (raw === "") {
            en.scrolls[idxP].priceEok = "";
          } else {
            var pNum = Number(raw);
            if (!Number.isFinite(pNum)) return;
            en.scrolls[idxP].priceEok = Math.max(0, Math.round(pNum * 1000) / 1000);
          }
        }
        saveCalcState(calc);
        updateLiveResults("encrypt");
      }
    });

    ws.addEventListener("change", function (e) {
      var mode = getActiveMode(ws);
      if (!mode) return;
      var target = e.target;
      var calc = getCalcState();

      if (mode === "onekill" && target.dataset.pbSelect === "ok-hits") {
        var ok = getSlice("onekill", DEFAULT_ONEKILL, calc);
        ok.hits = Math.min(50, Math.max(1, Number(target.value) || 4));
        saveCalcState(calc);
        updateLiveResults("onekill");
        return;
      }

      if (mode === "onekill" && target.dataset.pbSelect === "ok-extra") {
        var ok2 = getSlice("onekill", DEFAULT_ONEKILL, calc);
        if (!ok2.extras) ok2.extras = cloneObj(DEFAULT_ONEKILL.extras);
        ok2.extras[target.dataset.extraId] = Math.max(0, Number(target.value) || 0);
        saveCalcState(calc);
        updateLiveResults("onekill");
        return;
      }

      if (mode === "equipment") {
        var eq = getSlice("equipment", DEFAULT_EQUIPMENT, calc);
        if (target.dataset.pbCheck === "eq-isolet") {
          eq.isolet = Boolean(target.checked);
          saveCalcState(calc);
          render("equipment", ws);
        } else if (target.dataset.pbCheck === "eq-haggle") {
          if (!eq.haggle) eq.haggle = {};
          eq.haggle[target.dataset.matName] = Boolean(target.checked);
          saveCalcState(calc);
          updateLiveResults("equipment");
        } else if (target.dataset.pbSelect === "eq-from") {
          var maxTierIdx = Math.max(1, ((getData().equipment || {}).tiers || []).length - 1);
          eq.fromIdx = Math.min(maxTierIdx - 1, Math.max(0, Number(target.value) || 0));
          if (eq.toIdx <= eq.fromIdx) eq.toIdx = Math.min(maxTierIdx, eq.fromIdx + 1);
          saveCalcState(calc);
          render("equipment", ws);
        } else if (target.dataset.pbSelect === "eq-to") {
          var maxTierIdx2 = Math.max(1, ((getData().equipment || {}).tiers || []).length - 1);
          eq.toIdx = Math.min(maxTierIdx2, Math.max(eq.fromIdx + 1, Number(target.value) || maxTierIdx2));
          saveCalcState(calc);
          render("equipment", ws);
        }
        return;
      }

      if (mode === "encrypt") {
        var en = getSlice("encrypt", DEFAULT_ENCRYPT, calc);
        if (target.dataset.pbCheck === "enc-discount") {
          en.discount = Boolean(target.checked);
          saveCalcState(calc);
          updateLiveResults("encrypt");
        } else if (target.dataset.pbCheck === "enc-openSlot") {
          en.hasOpenSlot = Boolean(target.checked);
          saveCalcState(calc);
          updateLiveResults("encrypt");
        } else if (target.dataset.pbCheck === "enc-scroll-on") {
          en.scrolls[Number(target.dataset.idx)].enabled = Boolean(target.checked);
          saveCalcState(calc);
          updateLiveResults("encrypt");
        } else if (target.dataset.pbSelect === "enc-item") {
          en.itemId = target.value || "";
          en.statKey = "";
          if (en.itemId) {
            var it = (_items || []).find(function (x) { return x.id === en.itemId; });
            if (it && it.maxStats && it.baseStats) {
              var firstKey = Object.keys(it.maxStats)[0];
              if (firstKey) {
                var bStat = Math.max(0, Math.round(Number(it.baseStats[firstKey]) || 0));
                var mStat = Math.max(bStat, Math.round(Number(it.maxStats[firstKey]) || bStat));
                en.statKey = firstKey;
                en.current = bStat;
                en.limit = mStat;
                _callbacks.onToast(it.name + " (" + firstKey + " " + bStat + "→" + mStat + ") 불러옴");
              }
            }
          }
          saveCalcState(calc);
          render("encrypt", ws);
        }
      }
    });

    ws.addEventListener("click", function (e) {
      var mode = getActiveMode(ws);
      if (!mode) return;
      var btn = e.target.closest("[data-pb-action]");
      if (!btn) return;
      var action = btn.dataset.pbAction;
      var calc = getCalcState();

      if (action === "reset-mode") {
        if (mode === "onekill") calc.onekill = cloneObj(DEFAULT_ONEKILL);
        else if (mode === "equipment") calc.equipment = cloneObj(DEFAULT_EQUIPMENT);
        else if (mode === "encrypt") calc.encrypt = cloneObj(DEFAULT_ENCRYPT);
        saveCalcState(calc);
        render(mode, ws);
        _callbacks.onToast("현재 계산기 설정을 초기화했습니다.", "warn");
        return;
      }

      if (mode === "onekill") {
        var ok = getSlice("onekill", DEFAULT_ONEKILL, calc);
        if (action === "ok-ground") {
          ok.groundId = btn.dataset.ground || "siokahn";
          saveCalcState(calc);
          render("onekill", ws);
        } else if (action === "ok-mode") {
          ok.mode = btn.dataset.mode === "damage" ? "damage" : "level";
          saveCalcState(calc);
          render("onekill", ws);
        } else if (action === "ok-import-weapon") {
          if (global.TWCalcPhaseA && typeof global.TWCalcPhaseA.calculateWeapon === "function") {
            var wpRes = global.TWCalcPhaseA.calculateWeapon();
            var imported = wpRes.myDamage || wpRes.expectedDamage || wpRes.fixedDamage || 0;
            if (imported > 0) {
              ok.weaponAdd = Math.round(imported);
              saveCalcState(calc);
              var wInp = ws.querySelector('[data-pb-input="ok-weaponAdd"]');
              if (wInp) wInp.value = ok.weaponAdd;
              updateLiveResults("onekill");
              _callbacks.onToast("무기 추가 대미지 " + fmtNum(ok.weaponAdd) + "을(를) 불러왔습니다.", "success");
            } else {
              _callbacks.onToast("무기 강화 탭에서 먼저 무기 스탯을 입력하세요.", "warn");
            }
          }
        } else if (action === "ok-goto-weapon") {
          _callbacks.onSwitchSubTab("weapon");
        }
        return;
      }

      if (mode === "equipment" && action === "eq-part") {
        var eq = getSlice("equipment", DEFAULT_EQUIPMENT, calc);
        eq.part = btn.dataset.part || "무기";
        saveCalcState(calc);
        render("equipment", ws);
        return;
      }

      if (mode === "encrypt") {
        var en = getSlice("encrypt", DEFAULT_ENCRYPT, calc);
        if (action === "enc-kind") {
          en.kind = btn.dataset.kind === "eta" ? "eta" : "vianu";
          var kObj = ((getData().encrypt || {}).kinds || {})[en.kind];
          if (kObj && Array.isArray(kObj.feePresets) && kObj.feePresets.length) {
            en.feeMan = kObj.feePresets[0].feeMan;
          }
          saveCalcState(calc);
          render("encrypt", ws);
        } else if (action === "enc-fee-preset") {
          en.feeMan = Math.max(0, Number(btn.dataset.fee) || 0);
          saveCalcState(calc);
          render("encrypt", ws);
        } else if (action === "enc-stat-key") {
          en.statKey = btn.dataset.statKey || "";
          en.current = Math.max(0, Number(btn.dataset.base) || 0);
          en.limit = Math.max(en.current, Number(btn.dataset.limit) || 0);
          saveCalcState(calc);
          render("encrypt", ws);
        }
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
    if (typeof cfg.onSwitchSubTab === "function") _callbacks.onSwitchSubTab = cfg.onSwitchSubTab;
    bindEvents();
  }

  global.TWCalcPhaseB = {
    init: init,
    setData: setData,
    setItems: setItems,
    render: render,
    updateLiveResults: updateLiveResults,
    getEtaMaxDamage: getEtaMaxDamage,
    fmtSeedMan: fmtSeedMan,
    calculateOnekill: calculateOnekill,
    calculateEquipment: calculateEquipment,
    calculateEncrypt: calculateEncrypt
  };
})(window);
