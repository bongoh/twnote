/* TalesWeaver DB - Simulator Hub (9 Interactive Simulators & Probability Tables)
 * Build-free plain global script (window.TWSim) compatible with file:// and static hosting.
 */
(function (global) {
  "use strict";

  var MAX_AUTO_ROLLS = 5000;

  var SUB_TABS = [
    { key: "avatar", label: "아바타" },
    { key: "encrypt", label: "인크립트" },
    { key: "enhance", label: "장비 강화" },
    { key: "core", label: "코어 강화" },
    { key: "relic", label: "신조 렐릭" },
    { key: "siena_aura", label: "시에나 기운" },
    { key: "siena_amp", label: "시에나 증폭" },
    { key: "eira_hammer", label: "에이라의 망치" },
    { key: "restat", label: "재분배" },
    { key: "rates", label: "누적 확률" }
  ];

  var _data = null;
  var _callbacks = { onSubTabChange: function () {}, onToast: function () {} };
  var _bound = false;
  var _tabsBound = false;

  var _state = {
    activeSubTab: "encrypt",
    encrypt: { kind: "vianu", stage: 0, discount: false, feeMan: 666, scrollMan: 20000, tries: 0, successes: 0, costMan: 0, logs: [] },
    enhance: { fromLv: 12, toLv: 15, curLv: 12, stonePriceMan: 1500, discount: false, tries: 0, stonesUsed: 0, seedMan: 0, logs: [] },
    core: { tier: "mercurial_abyss", currency: "seed", discount: false, fromIdx: 0, toIdx: 15, curIdx: 0, tries: 0, costSeedMan: 0, costElso: 0, logs: [] },
    relic: { type: "pendant", currency: "seed", fromIdx: 0, toIdx: 10, curIdx: 0, tries: 0, costSeedMan: 0, costElso: 0, logs: [] },
    sienaAura: { seedPriceMan: 100, elsoCount: 150, target1: "atk", target2: "", rolls: 0, current: [], logs: [] },
    sienaAmp: { currency: "seed", fromLv: 1, toLv: 10, curLv: 1, tries: 0, costSeedMan: 0, costElso: 0, logs: [] },
    eiraHammer: {
      statType: "찌르기 공격력", targetVal: 45, priceMan: 8000, rolls: 0, totalCostMan: 0,
      slots: [0, 0, 0, 0, 0, 0, 0], locked: [false, false, false, false, false, false, false], logs: []
    },
    restat: { charName: "루시안", targetLv: 310, stats: { STAB: 4, HACK: 3, INT: 1, DEF: 2, MR: 1, DEX: 3, AGI: 3 } },
    rates: { probPct: 0.07, trials: 1000 }
  };

  function $(id) { return document.getElementById(id); }

  function esc(str) {
    if (global.TWGraph && global.TWGraph.escapeHtml) return global.TWGraph.escapeHtml(str);
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }

  function fmtNum(n) {
    var v = Number(n);
    return Number.isFinite(v) ? Math.round(v).toLocaleString("ko-KR") : "0";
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
    var fb = global.TW_FALLBACK_DATA && global.TW_FALLBACK_DATA.simData;
    return (fb && typeof fb === "object") ? fb : {};
  }

  function safeImgSrc(rel) {
    if (!rel || typeof rel !== "string") return "";
    var t = rel.trim().replace(/^\/+/, "");
    if (!t || t.indexOf("..") >= 0 || /^https?:/i.test(t) || /^javascript:/i.test(t)) return "";
    return "./assets/images/" + t.split("/").map(encodeURIComponent).join("/");
  }

  function renderIcon(rel, badgeText) {
    var src = safeImgSrc(rel);
    var fb = '<span class="sim-icon-fb">' + esc(badgeText || "◈") + "</span>";
    if (!src) return '<span class="sim-icon-wrap is-fallback" aria-hidden="true">' + fb + "</span>";
    return '<span class="sim-icon-wrap" aria-hidden="true"><img src="' + esc(src) + '" alt="" class="sim-icon-img" loading="lazy" />' + fb + "</span>";
  }

  function pushLog(arr, msg) {
    arr.unshift(msg);
    if (arr.length > 10) arr.length = 10;
  }

  /* ==========================================================================
   * Pure Calculation Helpers (exported for unit tests)
   * ========================================================================== */

  function getEncryptProbPct(kind, stage) {
    var enc = getData().encrypt || {};
    if (kind === "eta") return Number((enc.eta || {}).fixedProbPct) || 1.0;
    var v = enc.vianu || {};
    var base = Number(v.baseProbPct) || 0.07;
    var drop = Number(v.stepDropPct) || 0.005;
    var minP = Number(v.minProbPct) || 0.01;
    return Math.max(minP, Math.round((base - Math.max(0, stage) * drop) * 10000) / 10000);
  }

  function calcCumulativeProb(probPct, trials) {
    var p = Math.min(1, Math.max(0.0000001, (Number(probPct) || 0) / 100));
    var n = Math.max(0, Math.round(Number(trials) || 0));
    var atLeastOnce = p >= 1 ? 100 : (1 - Math.pow(1 - p, n)) * 100;
    function needFor(target) {
      if (p >= 1) return 1;
      return Math.ceil(Math.log(1 - target) / Math.log(1 - p));
    }
    return {
      probPct: Number(probPct) || 0,
      trials: n,
      atLeastOncePct: atLeastOnce,
      trials50: needFor(0.5),
      trials90: needFor(0.9),
      trials99: needFor(0.99)
    };
  }

  function calcExpectedEnhancement(fromLv, toLv, stonePriceMan, discount) {
    var enh = getData().enhance || {};
    var disc = discount ? (1 - (Number(enh.discountPct) || 20) / 100) : 1;
    var stages = (enh.stages || []).filter(function (s) { return s.from >= fromLv && s.to <= toLv; });
    var expAttempts = 0, expStones = 0, expSeedMan = 0, rows = [];
    stages.forEach(function (s) {
      var att = 100 / Number(s.probPct);
      var stones = att * Number(s.stones);
      var seed = att * Number(s.seedMan) * disc;
      expAttempts += att;
      expStones += stones;
      expSeedMan += seed;
      rows.push({
        label: "+" + s.from + " → +" + s.to,
        probPct: s.probPct,
        attempts: att,
        stones: stones,
        seedMan: seed,
        totalMan: seed + stones * (Number(stonePriceMan) || 0)
      });
    });
    var stoneCost = expStones * (Number(stonePriceMan) || 0);
    return {
      rows: rows,
      expAttempts: expAttempts,
      expStones: expStones,
      expSeedMan: expSeedMan,
      expStoneCostMan: stoneCost,
      expTotalMan: expSeedMan + stoneCost
    };
  }

  function getCoreSteps(tierKey) {
    var core = getData().core || {};
    if (core.stepsByTier && Array.isArray(core.stepsByTier[tierKey])) {
      return core.stepsByTier[tierKey];
    }
    return core.steps || [];
  }

  function rollSienaAuraLine(options) {
    var opt = rollWeightedValue(options);
    if (!opt) return { id: "", name: "", val: 0, unit: "", grade: "" };
    if (Array.isArray(opt.tiers) && opt.tiers.length > 0) {
      var tierPool = opt.tiers.map(function (t) { return { tier: t, weight: Number(t.probPct) || 0 }; });
      var chosen = rollWeightedValue(tierPool).tier;
      var val;
      if (chosen.min === chosen.max) {
        val = chosen.min;
      } else {
        val = chosen.min + Math.floor(Math.random() * (chosen.max - chosen.min + 1));
      }
      return { id: opt.id, name: opt.name, val: val, unit: opt.unit || "", grade: chosen.grade || "" };
    }
    var fallbackVal = opt.min + Math.floor(Math.random() * (opt.max - opt.min + 1));
    return { id: opt.id, name: opt.name, val: fallbackVal, unit: opt.unit || "", grade: "" };
  }

  function calcExpectedCore(fromIdx, toIdx, tierKey, currency, discount) {
    var core = getData().core || {};
    var tier = (core.tiers && core.tiers[tierKey]) || { seedMult: 1, elsoMult: 1 };
    var disc = discount ? (1 - (Number(core.discountPct) || 20) / 100) : 1;
    var steps = getCoreSteps(tierKey);
    var expAttempts = 0, expSeedMan = 0, expElso = 0;
    for (var i = fromIdx; i < toIdx && i < steps.length - 1; i++) {
      var s = steps[i];
      if (!s.probPct) continue;
      var att = 100 / Number(s.probPct);
      expAttempts += att;
      expSeedMan += att * Math.round(Number(s.seedMan) * tier.seedMult * disc);
      expElso += att * Math.round(Number(s.elso) * tier.elsoMult * disc);
    }
    return { currency: currency, expAttempts: expAttempts, expSeedMan: expSeedMan, expElso: expElso };
  }

  function calcExpectedRelic(fromIdx, toIdx, currency) {
    var relic = getData().relic || {};
    var steps = relic.steps || [];
    var expAttempts = 0, expSeedMan = 0, expElso = 0;
    for (var i = fromIdx; i < toIdx && i < steps.length - 1; i++) {
      var s = steps[i];
      if (!s.probPct) continue;
      var att = 100 / Number(s.probPct);
      expAttempts += att;
      expSeedMan += att * Number(s.seedMan);
      expElso += att * Number(s.elso);
    }
    return { currency: currency, expAttempts: expAttempts, expSeedMan: expSeedMan, expElso: expElso };
  }

  function calcExpectedSienaAmp(fromLv, toLv, currency) {
    var amp = getData().sienaAmp || {};
    var stages = (amp.stages || []).filter(function (s) { return s.from >= fromLv && s.to <= toLv; });
    var expAttempts = 0, expSeedMan = 0, expElso = 0;
    stages.forEach(function (s) {
      var att = 100 / Number(s.probPct);
      expAttempts += att;
      expSeedMan += att * Number(s.seedMan);
      expElso += att * Number(s.elso);
    });
    return { currency: currency, expAttempts: expAttempts, expSeedMan: expSeedMan, expElso: expElso };
  }

  // Official TW stat-point cost formula: 1 + floor((stat * 5 + level) / 125)
  function restatPointCost(val, targetLv) {
    var lv = Math.max(1, Math.min(310, Math.round(Number(targetLv) || 310)));
    var v = Math.max(0, Math.round(Number(val) || 0));
    return 1 + Math.floor((v * 5 + lv) / 125);
  }

  function nextRestatThreshold(val, targetLv) {
    var lv = Math.max(1, Math.min(310, Math.round(Number(targetLv) || 310)));
    var v = Math.max(0, Math.round(Number(val) || 0));
    if (v >= 310) return 310;
    var curCost = restatPointCost(v, lv);
    var nextV = Math.ceil((curCost * 125 - lv) / 5);
    return Math.min(310, Math.max(v + 1, nextV));
  }

  function calcRestatStatus(overrideState) {
    var cfg = getData().restat || { stats: ["STAB", "HACK", "INT", "DEF", "MR", "DEX", "AGI"], maxLevel: 310, basePoints: 10, pointsPerLevel: 5, characters: [] };
    var rs = overrideState || _state.restat;
    var ch = (cfg.characters || []).find(function (c) { return c.name === rs.charName; }) || (cfg.characters || [])[0] || { name: "루시안", base: {} };
    var targetLv = Math.max(1, Math.min(Number(cfg.maxLevel) || 310, Number(rs.targetLv) || 1));
    var totalPoints = (Number(cfg.basePoints) || 10) + (targetLv - 1) * (Number(cfg.pointsPerLevel) || 5);
    var usedPoints = 0;
    var rows = (cfg.stats || []).map(function (sk) {
      var baseV = Number((ch.base || {})[sk]) || 1;
      var curV = Math.max(baseV, Number((rs.stats || {})[sk]) || baseV);
      for (var v = baseV; v < curV; v++) {
        usedPoints += restatPointCost(v, targetLv);
      }
      return {
        stat: sk,
        base: baseV,
        current: curV,
        costNext: restatPointCost(curV, targetLv),
        nextThreshold: nextRestatThreshold(curV, targetLv)
      };
    });
    return {
      charName: ch.name,
      targetLv: targetLv,
      totalPoints: totalPoints,
      usedPoints: usedPoints,
      remainingPoints: totalPoints - usedPoints,
      rows: rows
    };
  }

  function rollWeightedValue(weights) {
    var total = weights.reduce(function (s, w) { return s + Number(w.weight || 0); }, 0);
    var r = Math.random() * total;
    for (var i = 0; i < weights.length; i++) {
      r -= Number(weights[i].weight || 0);
      if (r <= 0) return weights[i];
    }
    return weights[weights.length - 1];
  }

  /* ==========================================================================
   * Renderers
   * ========================================================================== */

  function renderSubTabs() {
    var nav = $("simSubTabs");
    if (!nav) return;
    nav.innerHTML = SUB_TABS.map(function (t) {
      var act = t.key === _state.activeSubTab;
      return '<button type="button" class="calc-subtab' + (act ? " is-active" : "") + '" data-sim-subtab="' + esc(t.key) + '" aria-pressed="' + String(act) + '"><span>' + esc(t.label) + "</span></button>";
    }).join("");
  }

  function renderLogsHtml(logs) {
    if (!logs || !logs.length) return '<div class="sim-log-empty">시도 로그가 여기에 표시됩니다.</div>';
    return '<ul class="sim-log-list">' + logs.map(function (l) { return "<li>" + esc(l) + "</li>"; }).join("") + "</ul>";
  }

  function renderEncrypt(ws) {
    var s = _state.encrypt;
    var probPct = getEncryptProbPct(s.kind, s.stage);
    var disc = s.discount ? 0.8 : 1;
    var oneCost = s.kind === "eta" ? Math.round(s.feeMan * disc + s.scrollMan) : Math.round(s.feeMan * disc);
    var avgTries = s.successes > 0 ? (s.tries / s.successes).toFixed(1) : "—";
    var obsRate = s.tries > 0 ? ((s.successes / s.tries) * 100).toFixed(3) + "%" : "—";
    ws.innerHTML =
      '<div class="sim-shell" data-sim-mode="encrypt">' +
        '<section class="calc-top-bar buff-top-bar">' +
          '<div class="calc-top-row"><div class="calc-top-title"><span class="calc-eyebrow">비아누 (0.070% → 0.010%) · 에타 (고정 1.0%)</span><h2>인크립트 시뮬레이터</h2></div>' +
          '<div class="calc-top-controls"><button type="button" class="btn btn-sm btn-ghost" data-sim-action="enc-reset">초기화</button></div></div>' +
          '<div class="sim-controls-row">' +
            '<div class="view-mode-toggle">' +
              '<button type="button" class="view-mode-btn' + (s.kind === "vianu" ? " is-active" : "") + '" data-sim-action="enc-kind" data-kind="vianu">비아누</button>' +
              '<button type="button" class="view-mode-btn' + (s.kind === "eta" ? " is-active" : "") + '" data-sim-action="enc-kind" data-kind="eta">에타</button>' +
            "</div>" +
            '<label class="pa-field sim-inline-field"><span>단계</span><input type="number" min="0" max="20" class="text-input calc-num-input" data-sim-input="enc-stage" value="' + s.stage + '" /></label>' +
            '<label class="pa-field sim-inline-field"><span>시드(만)</span><input type="number" min="0" class="text-input calc-num-input" data-sim-input="enc-feeMan" value="' + s.feeMan + '" /></label>' +
            (s.kind === "eta" ? '<label class="pa-field sim-inline-field"><span>주문서(만)</span><input type="number" min="0" class="text-input calc-num-input" data-sim-input="enc-scrollMan" value="' + s.scrollMan + '" /></label>' : "") +
            '<label class="pa-check-row pa-inline-check"><input type="checkbox" data-sim-check="enc-discount"' + (s.discount ? " checked" : "") + ' /><span>20% 할인</span></label>' +
          "</div>" +
          '<div class="sim-action-bar">' +
            '<button type="button" class="btn btn-primary" data-sim-action="enc-roll" data-count="1">1회 시도</button>' +
            '<button type="button" class="btn btn-soft" data-sim-action="enc-roll" data-count="100">100회 시도</button>' +
            '<button type="button" class="btn btn-soft" data-sim-action="enc-auto">성공까지 자동 (최대 5,000회)</button>' +
          "</div>" +
        "</section>" +
        '<div class="sim-kpi-grid">' +
          '<div class="seed-kpi-card"><span class="seed-kpi-label">공식 성공 확률</span><strong>' + probPct.toFixed(3) + '%</strong><small>1회 비용 ' + fmtSeedMan(oneCost) + "</small></div>" +
          '<div class="seed-kpi-card"><span class="seed-kpi-label">성공 / 시도</span><strong>' + fmtNum(s.successes) + " / " + fmtNum(s.tries) + '</strong><small>실측 확률 ' + obsRate + "</small></div>" +
          '<div class="seed-kpi-card is-grand"><span class="seed-kpi-label">누적 비용</span><strong>' + fmtSeedMan(s.costMan) + '</strong><small>1인크당 평균 ' + avgTries + "회</small></div>" +
        "</div>" +
        '<section class="info-table-card"><h3>최근 기록</h3>' + renderLogsHtml(s.logs) + "</section>" +
      "</div>";
  }

  function renderEnhance(ws) {
    var s = _state.enhance;
    var exp = calcExpectedEnhancement(s.fromLv, s.toLv, s.stonePriceMan, s.discount);
    var totalCurCost = s.seedMan + s.stonesUsed * s.stonePriceMan;
    var expRows = exp.rows.map(function (r) {
      return "<tr><td>" + esc(r.label) + "</td><td>" + r.probPct + "%</td><td>" + r.attempts.toFixed(1) + "회</td><td>" + r.stones.toFixed(1) + "개</td><td>" + fmtSeedMan(r.totalMan) + "</td></tr>";
    }).join("");
    ws.innerHTML =
      '<div class="sim-shell" data-sim-mode="enhance">' +
        '<section class="calc-top-bar buff-top-bar">' +
          '<div class="calc-top-row"><div class="calc-top-title"><span class="calc-eyebrow">+12 → +15 빛나는 장비 강화석 확률 시뮬레이션 · 기대값</span><h2>장비 강화 시뮬레이터</h2></div>' +
          '<div class="calc-top-controls"><button type="button" class="btn btn-sm btn-ghost" data-sim-action="enh-reset">초기화</button></div></div>' +
          '<div class="sim-controls-row">' +
            '<label class="pa-field sim-inline-field"><span>시작</span><select class="select-input" data-sim-select="enh-from">' + [12, 13, 14].map(function (v) { return '<option value="' + v + '"' + (s.fromLv === v ? " selected" : "") + ">+" + v + "</option>"; }).join("") + "</select></label>" +
            '<label class="pa-field sim-inline-field"><span>목표</span><select class="select-input" data-sim-select="enh-to">' + [13, 14, 15].map(function (v) { return '<option value="' + v + '"' + (s.toLv === v ? " selected" : "") + ">+" + v + "</option>"; }).join("") + "</select></label>" +
            '<label class="pa-field sim-inline-field"><span>강화석(만)</span><input type="number" min="0" class="text-input calc-num-input" data-sim-input="enh-stone" value="' + s.stonePriceMan + '" /></label>' +
            '<label class="pa-check-row pa-inline-check"><input type="checkbox" data-sim-check="enh-discount"' + (s.discount ? " checked" : "") + ' /><span>20% 할인</span></label>' +
          "</div>" +
          '<div class="sim-action-bar">' +
            '<button type="button" class="btn btn-primary" data-sim-action="enh-roll">1회 강화</button>' +
            '<button type="button" class="btn btn-soft" data-sim-action="enh-auto">목표까지 자동</button>' +
          "</div>" +
        "</section>" +
        '<div class="sim-kpi-grid">' +
          '<div class="seed-kpi-card"><span class="seed-kpi-label">현재 단계</span><strong>+' + s.curLv + '</strong><small>목표 +' + s.toLv + "</small></div>" +
          '<div class="seed-kpi-card"><span class="seed-kpi-label">시도 / 강화석</span><strong>' + fmtNum(s.tries) + "회 / " + fmtNum(s.stonesUsed) + '개</strong><small>기대 시도 ' + exp.expAttempts.toFixed(1) + "회</small></div>" +
          '<div class="seed-kpi-card is-grand"><span class="seed-kpi-label">누적 비용</span><strong>' + fmtSeedMan(totalCurCost) + '</strong><small>기대 총비용 ' + fmtSeedMan(exp.expTotalMan) + "</small></div>" +
        "</div>" +
        '<section class="info-table-card"><h3>구간별 기대값</h3><div class="info-data-table-wrap"><table class="info-data-table"><thead><tr><th>구간</th><th>확률</th><th>기대 시도</th><th>기대 강화석</th><th>기대 비용</th></tr></thead><tbody>' + expRows + "</tbody></table></div></section>" +
        '<section class="info-table-card"><h3>최근 기록</h3>' + renderLogsHtml(s.logs) + "</section>" +
      "</div>";
  }

  function renderCore(ws) {
    var cfg = getData().core || { steps: [], tiers: {} };
    var s = _state.core;
    var steps = getCoreSteps(s.tier);
    var exp = calcExpectedCore(s.fromIdx, s.toIdx, s.tier, s.currency, s.discount);
    var opts = steps.map(function (st) { return '<option value="' + st.idx + '">' + esc(st.label) + "</option>"; });
    ws.innerHTML =
      '<div class="sim-shell" data-sim-mode="core">' +
        '<section class="calc-top-bar buff-top-bar">' +
          '<div class="calc-top-row"><div class="calc-top-title"><span class="calc-eyebrow">0진 0강 → 4진 4강 · 시드/엘소 · 기대값 계산</span><h2>코어 강화 시뮬레이터</h2></div>' +
          '<div class="calc-top-controls"><button type="button" class="btn btn-sm btn-ghost" data-sim-action="core-reset">초기화</button></div></div>' +
          '<div class="sim-controls-row">' +
            '<select class="select-input" data-sim-select="core-tier">' + Object.keys(cfg.tiers || {}).map(function (k) { return '<option value="' + k + '"' + (s.tier === k ? " selected" : "") + ">" + esc(cfg.tiers[k].label) + "</option>"; }).join("") + "</select>" +
            '<div class="view-mode-toggle">' +
              '<button type="button" class="view-mode-btn' + (s.currency === "seed" ? " is-active" : "") + '" data-sim-action="core-curr" data-val="seed">시드</button>' +
              '<button type="button" class="view-mode-btn' + (s.currency === "elso" ? " is-active" : "") + '" data-sim-action="core-curr" data-val="elso">엘소</button>' +
            "</div>" +
            '<label class="pa-field sim-inline-field"><span>시작</span><select class="select-input" data-sim-select="core-from">' + opts.map(function (o, i) { return i === s.fromIdx ? o.replace(">", " selected>") : o; }).join("") + "</select></label>" +
            '<label class="pa-field sim-inline-field"><span>목표</span><select class="select-input" data-sim-select="core-to">' + opts.map(function (o, i) { return i === s.toIdx ? o.replace(">", " selected>") : o; }).join("") + "</select></label>" +
            '<label class="pa-check-row pa-inline-check"><input type="checkbox" data-sim-check="core-discount"' + (s.discount ? " checked" : "") + ' /><span>20% 할인</span></label>' +
          "</div>" +
          '<div class="sim-action-bar">' +
            '<button type="button" class="btn btn-primary" data-sim-action="core-roll">1회 강화</button>' +
            '<button type="button" class="btn btn-soft" data-sim-action="core-auto">목표까지 자동</button>' +
          "</div>" +
        "</section>" +
        '<div class="sim-kpi-grid">' +
          '<div class="seed-kpi-card"><span class="seed-kpi-label">현재 단계</span><strong>' + esc((steps[s.curIdx] || {}).label || "—") + '</strong><small>목표 ' + esc((steps[s.toIdx] || {}).label || "—") + "</small></div>" +
          '<div class="seed-kpi-card"><span class="seed-kpi-label">누적 시도</span><strong>' + fmtNum(s.tries) + '회</strong><small>기대 시도 ' + exp.expAttempts.toFixed(1) + "회</small></div>" +
          '<div class="seed-kpi-card is-grand"><span class="seed-kpi-label">누적 비용</span><strong>' + (s.currency === "seed" ? fmtSeedMan(s.costSeedMan) : fmtNum(s.costElso) + " 엘소") + '</strong><small>기대 비용 ' + (s.currency === "seed" ? fmtSeedMan(exp.expSeedMan) : fmtNum(exp.expElso) + " 엘소") + "</small></div>" +
        "</div>" +
        '<section class="info-table-card"><h3>최근 기록</h3>' + renderLogsHtml(s.logs) + "</section>" +
      "</div>";
  }

  function renderRelic(ws) {
    var cfg = getData().relic || { steps: [], types: [] };
    var steps = cfg.steps || [];
    var s = _state.relic;
    var exp = calcExpectedRelic(s.fromIdx, s.toIdx, s.currency);
    var opts = steps.map(function (st) { return '<option value="' + st.idx + '">' + esc(st.label) + "</option>"; });
    ws.innerHTML =
      '<div class="sim-shell" data-sim-mode="relic">' +
        '<section class="calc-top-bar buff-top-bar">' +
          '<div class="calc-top-row"><div class="calc-top-title"><span class="calc-eyebrow">신조 0~10 · 루나 1~10 강화 시뮬레이션</span><h2>' + renderIcon(cfg.icon, "달") + " 신조 렐릭 시뮬레이터</h2></div>" +
          '<div class="calc-top-controls"><button type="button" class="btn btn-sm btn-ghost" data-sim-action="relic-reset">초기화</button></div></div>' +
          '<div class="sim-controls-row">' +
            '<div class="view-mode-toggle">' + (cfg.types || []).map(function (tp) { return '<button type="button" class="view-mode-btn' + (s.type === tp.id ? " is-active" : "") + '" data-sim-action="relic-type" data-val="' + tp.id + '">' + esc(tp.label) + "</button>"; }).join("") + "</div>" +
            '<div class="view-mode-toggle">' +
              '<button type="button" class="view-mode-btn' + (s.currency === "seed" ? " is-active" : "") + '" data-sim-action="relic-curr" data-val="seed">시드</button>' +
              '<button type="button" class="view-mode-btn' + (s.currency === "elso" ? " is-active" : "") + '" data-sim-action="relic-curr" data-val="elso">엘소</button>' +
            "</div>" +
            '<label class="pa-field sim-inline-field"><span>현재</span><select class="select-input" data-sim-select="relic-from">' + opts.map(function (o, i) { return i === s.fromIdx ? o.replace(">", " selected>") : o; }).join("") + "</select></label>" +
            '<label class="pa-field sim-inline-field"><span>목표</span><select class="select-input" data-sim-select="relic-to">' + opts.map(function (o, i) { return i === s.toIdx ? o.replace(">", " selected>") : o; }).join("") + "</select></label>" +
          "</div>" +
          '<div class="sim-action-bar">' +
            '<button type="button" class="btn btn-primary" data-sim-action="relic-roll">1회 강화</button>' +
            '<button type="button" class="btn btn-soft" data-sim-action="relic-auto">목표까지 자동</button>' +
          "</div>" +
        "</section>" +
        '<div class="sim-kpi-grid">' +
          '<div class="seed-kpi-card"><span class="seed-kpi-label">현재 레벨</span><strong>' + esc((steps[s.curIdx] || {}).label || "—") + '</strong><small>목표 ' + esc((steps[s.toIdx] || {}).label || "—") + "</small></div>" +
          '<div class="seed-kpi-card"><span class="seed-kpi-label">누적 시도</span><strong>' + fmtNum(s.tries) + '회</strong><small>기대 시도 ' + exp.expAttempts.toFixed(1) + "회</small></div>" +
          '<div class="seed-kpi-card is-grand"><span class="seed-kpi-label">누적 비용</span><strong>' + (s.currency === "seed" ? fmtSeedMan(s.costSeedMan) : fmtNum(s.costElso) + " 엘소") + '</strong><small>기대 비용 ' + (s.currency === "seed" ? fmtSeedMan(exp.expSeedMan) : fmtNum(exp.expElso) + " 엘소") + "</small></div>" +
        "</div>" +
        '<section class="info-table-card"><h3>최근 기록</h3>' + renderLogsHtml(s.logs) + "</section>" +
      "</div>";
  }

  function renderSienaAura(ws) {
    var cfg = getData().sienaAura || { options: [], cost: { seedMan: 100, elso: 150 } };
    var s = _state.sienaAura;
    var opts = cfg.options || [];
    var optHtml = '<option value="">선택 안 함</option>' + opts.map(function (o) { return '<option value="' + o.id + '">' + esc(o.name) + "</option>"; }).join("");
    var curHtml = s.current.length
      ? s.current.map(function (c) { return '<div class="sim-aura-line"><strong>' + (c.grade ? "[" + esc(c.grade) + "] " : "") + esc(c.name) + '</strong><span>+' + c.val + esc(c.unit) + "</span></div>"; }).join("")
      : '<div class="sim-log-empty">아직 재설정하지 않았습니다.</div>';
    ws.innerHTML =
      '<div class="sim-shell" data-sim-mode="siena_aura">' +
        '<section class="calc-top-bar buff-top-bar">' +
          '<div class="calc-top-row"><div class="calc-top-title"><span class="calc-eyebrow">정환의 서 1회: 시드 ' + cfg.cost.seedMan + "만 · 엘소 " + cfg.cost.elso + '</span><h2>시에나 기운 시뮬레이터</h2></div>' +
          '<div class="calc-top-controls"><button type="button" class="btn btn-sm btn-ghost" data-sim-action="aura-reset">초기화</button></div></div>' +
          '<div class="sim-controls-row">' +
            '<label class="pa-field sim-inline-field"><span>목표 옵션 1</span><select class="select-input" data-sim-select="aura-t1">' + optHtml.replace('value="' + s.target1 + '"', 'value="' + s.target1 + '" selected') + "</select></label>" +
            '<label class="pa-field sim-inline-field"><span>목표 옵션 2</span><select class="select-input" data-sim-select="aura-t2">' + optHtml.replace('value="' + s.target2 + '"', 'value="' + s.target2 + '" selected') + "</select></label>" +
          "</div>" +
          '<div class="sim-action-bar">' +
            '<button type="button" class="btn btn-primary" data-sim-action="aura-roll">1회 재설정</button>' +
            '<button type="button" class="btn btn-soft" data-sim-action="aura-auto">목표까지 자동 (최대 5,000회)</button>' +
          "</div>" +
        "</section>" +
        '<div class="sim-kpi-grid">' +
          '<div class="seed-kpi-card"><span class="seed-kpi-label">재설정 횟수</span><strong>' + fmtNum(s.rolls) + "회</strong><small>누적 엘소 " + fmtNum(s.rolls * cfg.cost.elso) + "</small></div>" +
          '<div class="seed-kpi-card is-grand"><span class="seed-kpi-label">누적 시드</span><strong>' + fmtSeedMan(s.rolls * s.seedPriceMan) + '</strong><small>1회 ' + s.seedPriceMan + "만</small></div>" +
        "</div>" +
        '<section class="info-table-card"><h3>현재 부여된 옵션 (2줄)</h3><div class="sim-aura-box">' + curHtml + "</div></section>" +
        '<section class="info-table-card"><h3>최근 기록</h3>' + renderLogsHtml(s.logs) + "</section>" +
      "</div>";
  }

  function renderSienaAmp(ws) {
    var s = _state.sienaAmp;
    var exp = calcExpectedSienaAmp(s.fromLv, s.toLv, s.currency);
    ws.innerHTML =
      '<div class="sim-shell" data-sim-mode="siena_amp">' +
        '<section class="calc-top-bar buff-top-bar">' +
          '<div class="calc-top-row"><div class="calc-top-title"><span class="calc-eyebrow">1단계 → 10단계 증폭 시뮬레이션 · 기대값 계산</span><h2>시에나 증폭 시뮬레이터</h2></div>' +
          '<div class="calc-top-controls"><button type="button" class="btn btn-sm btn-ghost" data-sim-action="amp-reset">초기화</button></div></div>' +
          '<div class="sim-controls-row">' +
            '<div class="view-mode-toggle">' +
              '<button type="button" class="view-mode-btn' + (s.currency === "seed" ? " is-active" : "") + '" data-sim-action="amp-curr" data-val="seed">시드</button>' +
              '<button type="button" class="view-mode-btn' + (s.currency === "elso" ? " is-active" : "") + '" data-sim-action="amp-curr" data-val="elso">엘소</button>' +
            "</div>" +
            '<label class="pa-field sim-inline-field"><span>시작</span><select class="select-input" data-sim-select="amp-from">' + [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(function (v) { return '<option value="' + v + '"' + (s.fromLv === v ? " selected" : "") + ">" + v + "단계</option>"; }).join("") + "</select></label>" +
            '<label class="pa-field sim-inline-field"><span>목표</span><select class="select-input" data-sim-select="amp-to">' + [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(function (v) { return '<option value="' + v + '"' + (s.toLv === v ? " selected" : "") + ">" + v + "단계</option>"; }).join("") + "</select></label>" +
          "</div>" +
          '<div class="sim-action-bar">' +
            '<button type="button" class="btn btn-primary" data-sim-action="amp-roll">1회 증폭</button>' +
            '<button type="button" class="btn btn-soft" data-sim-action="amp-auto">목표까지 자동</button>' +
          "</div>" +
        "</section>" +
        '<div class="sim-kpi-grid">' +
          '<div class="seed-kpi-card"><span class="seed-kpi-label">현재 단계</span><strong>' + s.curLv + '단계</strong><small>목표 ' + s.toLv + "단계</small></div>" +
          '<div class="seed-kpi-card"><span class="seed-kpi-label">누적 시도</span><strong>' + fmtNum(s.tries) + '회</strong><small>기대 시도 ' + exp.expAttempts.toFixed(1) + "회</small></div>" +
          '<div class="seed-kpi-card is-grand"><span class="seed-kpi-label">누적 비용</span><strong>' + (s.currency === "seed" ? fmtSeedMan(s.costSeedMan) : fmtNum(s.costElso) + " 엘소") + '</strong><small>기대 비용 ' + (s.currency === "seed" ? fmtSeedMan(exp.expSeedMan) : fmtNum(exp.expElso) + " 엘소") + "</small></div>" +
        "</div>" +
        '<section class="info-table-card"><h3>최근 기록</h3>' + renderLogsHtml(s.logs) + "</section>" +
      "</div>";
  }

  function renderEiraHammer(ws) {
    var cfg = getData().eiraHammer || { statTypes: [], lockHammerCosts: [1], recommendTable: [] };
    var s = _state.eiraHammer;
    var lockCount = s.locked.filter(Boolean).length;
    var hammerCostPerRoll = (cfg.lockHammerCosts || [1])[Math.min(lockCount, 6)] || 1;
    var totalVal = s.slots.reduce(function (a, b) { return a + (Number(b) || 0); }, 0);

    var slotRows = s.slots.map(function (val, i) {
      var isLk = Boolean(s.locked[i]);
      return (
        '<tr class="' + (isLk ? "is-locked-row" : "") + '">' +
          '<td><button type="button" class="sim-lock-btn' + (isLk ? " is-locked" : "") + '" data-sim-action="hammer-lock" data-idx="' + i + '">' + (isLk ? "🔒 잠금" : "🔓 해제") + "</button></td>" +
          "<td><strong>" + (i + 1) + "단계</strong></td>" +
          "<td>" + (val > 0 ? ('<span class="sim-hammer-val">+' + val + "</span>") : '<span class="muted-note">비어 있음</span>') + "</td>" +
          '<td><input type="number" min="0" max="10" class="dmg-tbl-input" data-sim-input="hammer-val" data-idx="' + i + '" value="' + (val || "") + '" placeholder="0~10" /></td>' +
        "</tr>"
      );
    }).join("");

    var recRows = (cfg.recommendTable || []).map(function (r) {
      return "<tr><td>" + esc(r.locks) + "</td><td>" + esc(r.threshold) + "</td><td>" + esc(r.rolls) + "</td><td>" + esc(r.cost) + "</td><td><strong>" + esc(r.cumulative) + "</strong></td></tr>";
    }).join("");

    ws.innerHTML =
      '<div class="sim-shell" data-sim-mode="eira_hammer">' +
        '<section class="calc-top-bar buff-top-bar">' +
          '<div class="calc-top-row"><div class="calc-top-title"><span class="calc-eyebrow">7단계 능력치 잠금 · 재설정 시뮬레이터 (공식 구간: 하 1~2 / 중 4~5 / 상 6~10)</span><h2>에이라의 망치 시뮬레이터</h2></div>' +
          '<div class="calc-top-controls"><button type="button" class="btn btn-sm btn-ghost" data-sim-action="hammer-reset">초기화</button></div></div>' +
          '<div class="sim-controls-row">' +
            '<label class="pa-field sim-inline-field"><span>능력치</span><select class="select-input" data-sim-select="hammer-stat">' + (cfg.statTypes || []).map(function (st) { return '<option value="' + esc(st) + '"' + (s.statType === st ? " selected" : "") + ">" + esc(st) + "</option>"; }).join("") + "</select></label>" +
            '<label class="pa-field sim-inline-field"><span>목표 합계</span><input type="number" min="1" max="70" class="text-input calc-num-input" data-sim-input="hammer-target" value="' + s.targetVal + '" /></label>' +
            '<label class="pa-field sim-inline-field"><span>망치 시세(만)</span><input type="number" min="0" class="text-input calc-num-input" data-sim-input="hammer-price" value="' + s.priceMan + '" /></label>' +
          "</div>" +
          '<div class="sim-action-bar">' +
            '<button type="button" class="btn btn-primary" data-sim-action="hammer-roll">1회 재설정 (망치 ' + hammerCostPerRoll + "개)</button>" +
            '<button type="button" class="btn btn-soft" data-sim-action="hammer-auto">목표까지 자동 (최대 5,000회)</button>' +
          "</div>" +
        "</section>" +
        '<div class="sim-kpi-grid">' +
          '<div class="seed-kpi-card"><span class="seed-kpi-label">현재 총합</span><strong>' + totalVal + '</strong><small>목표 ' + s.targetVal + " 이상</small></div>" +
          '<div class="seed-kpi-card"><span class="seed-kpi-label">잠금 / 재설정</span><strong>' + lockCount + "개 / " + fmtNum(s.rolls) + '회</strong><small>회당 망치 ' + hammerCostPerRoll + "개</small></div>" +
          '<div class="seed-kpi-card is-grand"><span class="seed-kpi-label">누적 비용</span><strong>' + fmtSeedMan(s.totalCostMan) + "</strong><small>" + esc(s.statType) + "</small></div>" +
        "</div>" +
        '<div class="sim-two-col">' +
          '<section class="info-table-card"><h3>단계별 능력치 (잠금 토글)</h3><div class="info-data-table-wrap"><table class="info-data-table"><thead><tr><th>보호</th><th>단계</th><th>단계별 능력치</th><th>직접 입력</th></tr></thead><tbody>' + slotRows + "</tbody></table></div></section>" +
          '<section class="info-table-card"><h3>추천 잠금 기준표</h3><div class="info-data-table-wrap"><table class="info-data-table"><thead><tr><th>잠금</th><th>이때 잠글 값</th><th>재설정</th><th>비용</th><th>단계 끝 누적</th></tr></thead><tbody>' + recRows + "</tbody></table></div></section>" +
        "</div>" +
      "</div>";
  }

  function renderRestat(ws) {
    var cfg = getData().restat || { characters: [], stats: [] };
    var rs = calcRestatStatus();
    var rows = rs.rows.map(function (r) {
      return (
        "<tr>" +
          "<th>" + esc(r.stat) + "</th>" +
          "<td><strong>" + r.current + "</strong></td>" +
          "<td>" + r.costNext + "</td>" +
          "<td>" + r.nextThreshold + "</td>" +
          '<td class="sim-restat-btns">' +
            '<button type="button" class="btn btn-sm btn-soft" data-sim-action="restat-up" data-stat="' + r.stat + '"' + (rs.remainingPoints < r.costNext ? " disabled" : "") + ">+1</button>" +
            '<button type="button" class="btn btn-sm btn-ghost" data-sim-action="restat-auto" data-stat="' + r.stat + '"' + (rs.remainingPoints < r.costNext || r.current >= r.nextThreshold ? " disabled" : "") + ">자동</button>" +
          "</td>" +
        "</tr>"
      );
    }).join("");

    ws.innerHTML =
      '<div class="sim-shell" data-sim-mode="restat">' +
        '<section class="calc-top-bar buff-top-bar">' +
          '<div class="calc-top-row"><div class="calc-top-title"><span class="calc-eyebrow">19캐릭터 초기 스탯 · 공식 필포 = 1 + ⌊(스탯×5 + 레벨) ÷ 125⌋</span><h2>재분배 시뮬레이터</h2></div>' +
          '<div class="calc-top-controls"><button type="button" class="btn btn-sm btn-ghost" data-sim-action="restat-reset">스탯 초기화</button></div></div>' +
          '<div class="sim-controls-row">' +
            '<label class="pa-field sim-inline-field"><span>캐릭터</span><select class="select-input" data-sim-select="restat-char">' + (cfg.characters || []).map(function (c) { return '<option value="' + esc(c.name) + '"' + (rs.charName === c.name ? " selected" : "") + ">" + esc(c.name) + "</option>"; }).join("") + "</select></label>" +
            '<label class="pa-field sim-inline-field"><span>목표 레벨</span><input type="number" min="1" max="310" class="text-input calc-num-input" data-sim-input="restat-lv" value="' + rs.targetLv + '" /></label>' +
          "</div>" +
        "</section>" +
        '<div class="sim-kpi-grid">' +
          '<div class="seed-kpi-card"><span class="seed-kpi-label">총 포인트</span><strong>' + fmtNum(rs.totalPoints) + "</strong><small>Lv." + rs.targetLv + "</small></div>" +
          '<div class="seed-kpi-card"><span class="seed-kpi-label">사용 포인트</span><strong>' + fmtNum(rs.usedPoints) + "</strong><small>7스탯 누적</small></div>" +
          '<div class="seed-kpi-card is-grand"><span class="seed-kpi-label">남은 포인트</span><strong>' + fmtNum(rs.remainingPoints) + "</strong><small>임계점 직전 자동 투자 지원</small></div>" +
        "</div>" +
        '<section class="info-table-card"><h3>스탯 배분</h3><div class="info-data-table-wrap"><table class="info-data-table"><thead><tr><th>스탯</th><th>현재 포인트</th><th>필요 포인트</th><th>다음 임계점</th><th>조작</th></tr></thead><tbody>' + rows + "</tbody></table></div></section>" +
      "</div>";
  }

  function renderRates(ws) {
    var s = _state.rates;
    var r = calcCumulativeProb(s.probPct, s.trials);
    var emp = getData().cumulativeRates || { updatedAt: "", summaryText: "", rows: [] };
    var empRows = (emp.rows || []).map(function (row) {
      return "<tr><td><strong>" + esc(row.stage) + "</strong></td><td>" + esc(row.attempts) + "</td><td>" + esc(row.successes) + "</td><td>" + esc(row.actual) + "</td><td>" + esc(row.official) + "</td><td>" + esc(row.diff) + "</td></tr>";
    }).join("");
    ws.innerHTML =
      '<div class="sim-shell" data-sim-mode="rates">' +
        '<section class="calc-top-bar buff-top-bar">' +
          '<div class="calc-top-row"><div class="calc-top-title"><span class="calc-eyebrow">1 − (1 − p)ⁿ 누적 확률 계산기 & TWDB 실측 비교표</span><h2>시뮬레이터 누적 확률</h2></div></div>' +
          '<div class="sim-controls-row">' +
            '<label class="pa-field sim-inline-field"><span>단발 확률 (%)</span><input type="number" min="0.0001" max="100" step="0.005" class="text-input calc-num-input" data-sim-input="rates-prob" value="' + s.probPct + '" /></label>' +
            '<label class="pa-field sim-inline-field"><span>시행 횟수</span><input type="number" min="0" step="10" class="text-input calc-num-input" data-sim-input="rates-trials" value="' + s.trials + '" /></label>' +
          "</div>" +
        "</section>" +
        '<div class="sim-kpi-grid">' +
          '<div class="seed-kpi-card is-grand"><span class="seed-kpi-label">최소 1회 성공 확률</span><strong>' + r.atLeastOncePct.toFixed(2) + '%</strong><div class="progress-track mini-track"><div class="progress-fill is-quest" style="width:' + Math.min(100, r.atLeastOncePct).toFixed(1) + '%"></div></div></div>' +
          '<div class="seed-kpi-card"><span class="seed-kpi-label">50% 도달</span><strong>' + fmtNum(r.trials50) + '회</strong><small>90% 도달 ' + fmtNum(r.trials90) + "회</small></div>" +
          '<div class="seed-kpi-card"><span class="seed-kpi-label">99% 도달</span><strong>' + fmtNum(r.trials99) + "회</strong><small>기대 1회 평균 " + fmtNum(Math.round(100 / Math.max(0.0001, r.probPct))) + "회</small></div>" +
        "</div>" +
        '<section class="info-table-card"><div class="info-table-head"><h3>비아누 · 에타 실측 확률 비교표 (14단계)</h3><span class="meta-hint">' + esc(emp.summaryText) + "</span></div>" +
          '<div class="info-data-table-wrap"><table class="info-data-table"><thead><tr><th>단계</th><th>시도</th><th>성공</th><th>실제 확률</th><th>표 확률</th><th>차이</th></tr></thead><tbody>' + empRows + "</tbody></table></div>" +
        "</section>" +
      "</div>";
  }

  function render() {
    renderSubTabs();
    var ws = $("simWorkspace");
    if (!ws) return;
    var k = _state.activeSubTab;
    if (k === "avatar" && global.TWAvatarSim) {
      ws.innerHTML = '<div class="sim-shell sim-avatar-shell" data-sim-mode="avatar">' + global.TWAvatarSim.renderHtml() + "</div>";
      if (global.TWAvatarSim.getState().stageMode === "canvas") {
        if (global.TWAvatarSim.attachCanvasEvents) global.TWAvatarSim.attachCanvasEvents(render);
        global.TWAvatarSim.startLoop();
      } else {
        global.TWAvatarSim.unmount();
        if (global.TWAvatarSim.drawBoardPreview) global.TWAvatarSim.drawBoardPreview();
      }
      return;
    }
    if (global.TWAvatarSim && global.TWAvatarSim.unmount) global.TWAvatarSim.unmount();
    if (k === "encrypt") renderEncrypt(ws);
    else if (k === "enhance") renderEnhance(ws);
    else if (k === "core") renderCore(ws);
    else if (k === "relic") renderRelic(ws);
    else if (k === "siena_aura") renderSienaAura(ws);
    else if (k === "siena_amp") renderSienaAmp(ws);
    else if (k === "eira_hammer") renderEiraHammer(ws);
    else if (k === "restat") renderRestat(ws);
    else renderRates(ws);
  }

  function bindEvents() {
    if (!_tabsBound) {
      var tabs = $("simSubTabs");
      if (tabs) {
        _tabsBound = true;
        tabs.addEventListener("click", function (e) {
          var btn = e.target.closest("[data-sim-subtab]");
          if (btn) setActiveSubTab(btn.dataset.simSubtab);
        });
      }
    }
    if (_bound) return;
    var ws = $("simWorkspace");
    if (!ws) return;
    _bound = true;

    ws.addEventListener("error", function (e) {
      if (e.target && e.target.tagName === "IMG" && e.target.parentElement) {
        e.target.parentElement.classList.add("is-fallback");
      }
    }, true);

    ws.addEventListener("input", function (e) {
      if (_state.activeSubTab === "avatar" && global.TWAvatarSim && global.TWAvatarSim.handleInput(e, render)) return;
    });

    ws.addEventListener("change", function (e) {
      if (_state.activeSubTab === "avatar" && global.TWAvatarSim && global.TWAvatarSim.handleChange(e, render)) return;
      var t = e.target;
      var ds = t.dataset || {};
      if (ds.simCheck === "enc-discount") { _state.encrypt.discount = Boolean(t.checked); render(); }
      else if (ds.simCheck === "enh-discount") { _state.enhance.discount = Boolean(t.checked); render(); }
      else if (ds.simCheck === "core-discount") { _state.core.discount = Boolean(t.checked); render(); }
      else if (ds.simSelect === "enh-from") { _state.enhance.fromLv = Number(t.value); _state.enhance.curLv = Number(t.value); render(); }
      else if (ds.simSelect === "enh-to") { _state.enhance.toLv = Number(t.value); render(); }
      else if (ds.simSelect === "core-tier") { _state.core.tier = t.value; render(); }
      else if (ds.simSelect === "core-from") { _state.core.fromIdx = Number(t.value); _state.core.curIdx = Number(t.value); render(); }
      else if (ds.simSelect === "core-to") { _state.core.toIdx = Number(t.value); render(); }
      else if (ds.simSelect === "relic-from") { _state.relic.fromIdx = Number(t.value); _state.relic.curIdx = Number(t.value); render(); }
      else if (ds.simSelect === "relic-to") { _state.relic.toIdx = Number(t.value); render(); }
      else if (ds.simSelect === "aura-t1") { _state.sienaAura.target1 = t.value; render(); }
      else if (ds.simSelect === "aura-t2") { _state.sienaAura.target2 = t.value; render(); }
      else if (ds.simSelect === "amp-from") { _state.sienaAmp.fromLv = Number(t.value); _state.sienaAmp.curLv = Number(t.value); render(); }
      else if (ds.simSelect === "amp-to") { _state.sienaAmp.toLv = Number(t.value); render(); }
      else if (ds.simSelect === "hammer-stat") { _state.eiraHammer.statType = t.value; render(); }
      else if (ds.simSelect === "restat-char") {
        _state.restat.charName = t.value;
        var ch = ((getData().restat || {}).characters || []).find(function (c) { return c.name === t.value; });
        if (ch) _state.restat.stats = Object.assign({}, ch.base);
        render();
      }
      else if (ds.simInput === "enc-stage") { _state.encrypt.stage = Math.max(0, Math.min(20, Number(t.value) || 0)); render(); }
      else if (ds.simInput === "enc-feeMan") { _state.encrypt.feeMan = Math.max(0, Number(t.value) || 0); render(); }
      else if (ds.simInput === "enc-scrollMan") { _state.encrypt.scrollMan = Math.max(0, Number(t.value) || 0); render(); }
      else if (ds.simInput === "enh-stone") { _state.enhance.stonePriceMan = Math.max(0, Number(t.value) || 0); render(); }
      else if (ds.simInput === "hammer-target") { _state.eiraHammer.targetVal = Math.max(1, Number(t.value) || 1); render(); }
      else if (ds.simInput === "hammer-price") { _state.eiraHammer.priceMan = Math.max(0, Number(t.value) || 0); render(); }
      else if (ds.simInput === "hammer-val") { _state.eiraHammer.slots[Number(ds.idx)] = Math.max(0, Math.min(10, Number(t.value) || 0)); render(); }
      else if (ds.simInput === "restat-lv") { _state.restat.targetLv = Math.max(1, Math.min(310, Number(t.value) || 1)); render(); }
      else if (ds.simInput === "rates-prob") { _state.rates.probPct = Math.max(0.0001, Math.min(100, Number(t.value) || 0.01)); render(); }
      else if (ds.simInput === "rates-trials") { _state.rates.trials = Math.max(0, Number(t.value) || 0); render(); }
    });

    ws.addEventListener("click", function (e) {
      if (_state.activeSubTab === "avatar" && global.TWAvatarSim && global.TWAvatarSim.handleClick(e, render)) return;
      var btn = e.target.closest("[data-sim-action]");
      if (!btn) return;
      var act = btn.dataset.simAction;

      if (act === "enc-kind") {
        _state.encrypt.kind = btn.dataset.kind;
        _state.encrypt.feeMan = btn.dataset.kind === "eta" ? 1000 : 666;
        render();
      } else if (act === "enc-reset") {
        _state.encrypt.tries = 0; _state.encrypt.successes = 0; _state.encrypt.costMan = 0; _state.encrypt.logs = []; render();
      } else if (act === "enc-roll" || act === "enc-auto") {
        var es = _state.encrypt;
        var pPct = getEncryptProbPct(es.kind, es.stage);
        var cost = es.kind === "eta" ? Math.round(es.feeMan * (es.discount ? 0.8 : 1) + es.scrollMan) : Math.round(es.feeMan * (es.discount ? 0.8 : 1));
        var limit = act === "enc-auto" ? MAX_AUTO_ROLLS : (Number(btn.dataset.count) || 1);
        var hit = false;
        for (var i = 0; i < limit; i++) {
          es.tries++;
          es.costMan += cost;
          if (Math.random() * 100 < pPct) {
            es.successes++;
            hit = true;
            pushLog(es.logs, "#" + es.tries + " 성공! (" + es.kind.toUpperCase() + " " + es.stage + "단계)");
            if (act === "enc-auto") break;
          }
        }
        if (act === "enc-auto" && !hit) pushLog(es.logs, "최대 5,000회 시도 중 성공 없음 (계속 시도 가능)");
        else if (act !== "enc-auto" && !hit) pushLog(es.logs, "#" + es.tries + " 실패 (" + limit + "회 실행)");
        render();
      } else if (act === "enh-reset") {
        _state.enhance.curLv = _state.enhance.fromLv; _state.enhance.tries = 0; _state.enhance.stonesUsed = 0; _state.enhance.seedMan = 0; _state.enhance.logs = []; render();
      } else if (act === "enh-roll" || act === "enh-auto") {
        var eh = _state.enhance;
        var stgs = (getData().enhance || {}).stages || [];
        var maxL = act === "enh-auto" ? MAX_AUTO_ROLLS : 1;
        for (var j = 0; j < maxL && eh.curLv < eh.toLv; j++) {
          var stg = stgs.find(function (x) { return x.from === eh.curLv; });
          if (!stg) break;
          eh.tries++; eh.stonesUsed += stg.stones;
          eh.seedMan += Math.round(stg.seedMan * (eh.discount ? 0.8 : 1));
          if (Math.random() * 100 < stg.probPct) {
            eh.curLv++;
            pushLog(eh.logs, "#" + eh.tries + " 성공! +" + eh.curLv + " 도달");
          } else if (j === 0 && maxL === 1) {
            pushLog(eh.logs, "#" + eh.tries + " 실패 (+" + eh.curLv + " 유지)");
          }
        }
        render();
      } else if (act === "core-curr") { _state.core.currency = btn.dataset.val; render(); }
      else if (act === "core-reset") {
        _state.core.curIdx = _state.core.fromIdx; _state.core.tries = 0; _state.core.costSeedMan = 0; _state.core.costElso = 0; _state.core.logs = []; render();
      } else if (act === "core-roll" || act === "core-auto") {
        var cs = _state.core;
        var ccfg = getData().core || { steps: [], tiers: {} };
        var cSteps = getCoreSteps(cs.tier);
        var tier = (ccfg.tiers && ccfg.tiers[cs.tier]) || { seedMult: 1, elsoMult: 1 };
        var disc = cs.discount ? 0.8 : 1;
        var maxC = act === "core-auto" ? MAX_AUTO_ROLLS : 1;
        for (var ci = 0; ci < maxC && cs.curIdx < cs.toIdx; ci++) {
          var cStep = cSteps[cs.curIdx];
          if (!cStep || !cStep.probPct) break;
          cs.tries++;
          cs.costSeedMan += Math.round(cStep.seedMan * tier.seedMult * disc);
          cs.costElso += Math.round(cStep.elso * tier.elsoMult * disc);
          if (Math.random() * 100 < cStep.probPct) {
            cs.curIdx++;
            pushLog(cs.logs, "#" + cs.tries + " 성공! " + cSteps[cs.curIdx].label);
          } else if (maxC === 1) pushLog(cs.logs, "#" + cs.tries + " 실패 (" + cStep.label + " 유지)");
        }
        render();
      } else if (act === "relic-type") { _state.relic.type = btn.dataset.val; render(); }
      else if (act === "relic-curr") { _state.relic.currency = btn.dataset.val; render(); }
      else if (act === "relic-reset") {
        _state.relic.curIdx = _state.relic.fromIdx; _state.relic.tries = 0; _state.relic.costSeedMan = 0; _state.relic.costElso = 0; _state.relic.logs = []; render();
      } else if (act === "relic-roll" || act === "relic-auto") {
        var rs = _state.relic;
        var rSteps = (getData().relic || {}).steps || [];
        var maxR = act === "relic-auto" ? MAX_AUTO_ROLLS : 1;
        for (var ri = 0; ri < maxR && rs.curIdx < rs.toIdx; ri++) {
          var rStep = rSteps[rs.curIdx];
          if (!rStep || !rStep.probPct) break;
          rs.tries++;
          rs.costSeedMan += rStep.seedMan;
          rs.costElso += rStep.elso;
          if (Math.random() * 100 < rStep.probPct) {
            rs.curIdx++;
            pushLog(rs.logs, "#" + rs.tries + " 성공! " + rSteps[rs.curIdx].label);
          } else if (maxR === 1) pushLog(rs.logs, "#" + rs.tries + " 실패 (" + rStep.label + " 유지)");
        }
        render();
      } else if (act === "aura-reset") {
        _state.sienaAura.rolls = 0; _state.sienaAura.current = []; _state.sienaAura.logs = []; render();
      } else if (act === "aura-roll" || act === "aura-auto") {
        var au = _state.sienaAura;
        var aOpts = ((getData().sienaAura || {}).options) || [];
        var maxA = act === "aura-auto" ? MAX_AUTO_ROLLS : 1;
        for (var ai = 0; ai < maxA; ai++) {
          au.rolls++;
          var l1 = rollSienaAuraLine(aOpts);
          var l2 = rollSienaAuraLine(aOpts);
          au.current = [l1, l2];
          var match1 = !au.target1 || (l1.id === au.target1 || l2.id === au.target1);
          var match2 = !au.target2 || (l1.id === au.target2 || l2.id === au.target2);
          if (act === "aura-auto" && (au.target1 || au.target2) && match1 && match2) {
            pushLog(au.logs, "#" + au.rolls + " 목표 달성: [" + l1.grade + "]" + l1.name + " / [" + l2.grade + "]" + l2.name);
            break;
          }
        }
        if (maxA === 1 && au.current.length === 2) pushLog(au.logs, "#" + au.rolls + " → " + au.current[0].name + " +" + au.current[0].val + au.current[0].unit + " / " + au.current[1].name + " +" + au.current[1].val + au.current[1].unit);
        render();
      } else if (act === "amp-curr") { _state.sienaAmp.currency = btn.dataset.val; render(); }
      else if (act === "amp-reset") {
        _state.sienaAmp.curLv = _state.sienaAmp.fromLv; _state.sienaAmp.tries = 0; _state.sienaAmp.costSeedMan = 0; _state.sienaAmp.costElso = 0; _state.sienaAmp.logs = []; render();
      } else if (act === "amp-roll" || act === "amp-auto") {
        var am = _state.sienaAmp;
        var aStgs = (getData().sienaAmp || {}).stages || [];
        var maxAm = act === "amp-auto" ? MAX_AUTO_ROLLS : 1;
        for (var ami = 0; ami < maxAm && am.curLv < am.toLv; ami++) {
          var aStg = aStgs.find(function (x) { return x.from === am.curLv; });
          if (!aStg) break;
          am.tries++; am.costSeedMan += aStg.seedMan; am.costElso += aStg.elso;
          if (Math.random() * 100 < aStg.probPct) {
            am.curLv++;
            pushLog(am.logs, "#" + am.tries + " 성공! " + am.curLv + "단계");
          } else if (maxAm === 1) pushLog(am.logs, "#" + am.tries + " 실패 (" + am.curLv + "단계 유지)");
        }
        render();
      } else if (act === "hammer-lock") {
        var idx = Number(btn.dataset.idx);
        _state.eiraHammer.locked[idx] = !_state.eiraHammer.locked[idx];
        render();
      } else if (act === "hammer-reset") {
        _state.eiraHammer.rolls = 0; _state.eiraHammer.totalCostMan = 0;
        _state.eiraHammer.slots = [0, 0, 0, 0, 0, 0, 0]; _state.eiraHammer.locked = [false, false, false, false, false, false, false];
        render();
      } else if (act === "hammer-roll" || act === "hammer-auto") {
        var hm = _state.eiraHammer;
        var hCfg = getData().eiraHammer || { valueWeights: [{ value: 1, weight: 1 }], lockHammerCosts: [1] };
        var maxH = act === "hammer-auto" ? MAX_AUTO_ROLLS : 1;
        for (var hi = 0; hi < maxH; hi++) {
          var lc = hm.locked.filter(Boolean).length;
          if (lc >= 7) break;
          var hCost = (hCfg.lockHammerCosts[Math.min(lc, 6)] || 1) * hm.priceMan;
          hm.rolls++; hm.totalCostMan += hCost;
          for (var si = 0; si < 7; si++) {
            if (!hm.locked[si]) hm.slots[si] = rollWeightedValue(hCfg.valueWeights).value;
          }
          var sumV = hm.slots.reduce(function (a, b) { return a + b; }, 0);
          if (act === "hammer-auto" && sumV >= hm.targetVal) break;
        }
        render();
      } else if (act === "restat-reset") {
        var rch = ((getData().restat || {}).characters || []).find(function (c) { return c.name === _state.restat.charName; });
        if (rch) _state.restat.stats = Object.assign({}, rch.base);
        render();
      } else if (act === "restat-up") {
        var stKey = btn.dataset.stat;
        var status = calcRestatStatus();
        var row = status.rows.find(function (r) { return r.stat === stKey; });
        if (row && status.remainingPoints >= row.costNext) {
          _state.restat.stats[stKey] = row.current + 1;
          render();
        }
      } else if (act === "restat-auto") {
        var stKey2 = btn.dataset.stat;
        for (var ri2 = 0; ri2 < 310; ri2++) {
          var stNow = calcRestatStatus();
          var rNow = stNow.rows.find(function (r) { return r.stat === stKey2; });
          if (!rNow || rNow.current >= rNow.nextThreshold || stNow.remainingPoints < rNow.costNext) break;
          _state.restat.stats[stKey2] = rNow.current + 1;
        }
        render();
      }
    });
  }

  var STYLE_TO_HAMMER_STAT = {
    STAB: "찌르기 공격력",
    HACK: "베기 공격력",
    MATK: "마법 공격력",
    MR: "마법 방어력",
    MBLADE: "마법 베기 공격력",
    PHYSICAL_HYBRID: "물리 복합 공격력"
  };

  function syncFromActiveProfile() {
    if (!global.TWState || typeof global.TWState.getActiveProfile !== "function") return false;
    var prof = global.TWState.getActiveProfile();
    if (!prof) return false;
    var job = prof.job || "";
    var preset = (prof.build && prof.build.presets) ? prof.build.presets[String(prof.build.activePreset || 1)] : null;
    var style = (preset && preset.calcType) || prof.attackStyle || prof.calcType || "STAB";
    var data = getData();

    // 1. Restat simulator: match active character name & base stats
    if (job && job !== "미지정" && data.restat && Array.isArray(data.restat.characters)) {
      var ch = data.restat.characters.find(function (c) { return c.name === job; });
      if (ch && _state.restat.charName !== job) {
        _state.restat.charName = job;
        if (ch.base && typeof ch.base === "object") {
          _state.restat.stats = Object.assign({}, _state.restat.stats, ch.base);
        }
      }
    }

    // 2. Eira's Hammer: match attack style before user starts rolling
    if (_state.eiraHammer.rolls === 0 && STYLE_TO_HAMMER_STAT[style]) {
      _state.eiraHammer.statType = STYLE_TO_HAMMER_STAT[style];
    }

    // 3. Weapon enhancement sim: match equipped weapon enhance level (12~14) before tries
    if (_state.enhance.tries === 0 && preset && preset.slots && preset.slots["무기"]) {
      var wLv = Math.round(Number(preset.slots["무기"].enhanceLevel) || 0);
      if (wLv >= 12 && wLv <= 14) {
        _state.enhance.fromLv = wLv;
        _state.enhance.curLv = wLv;
      }
    }
    return true;
  }

  function setActiveSubTab(tabKey) {
    if (!SUB_TABS.some(function (t) { return t.key === tabKey; })) return false;
    _state.activeSubTab = tabKey;
    syncFromActiveProfile();
    render();
    _callbacks.onSubTabChange(tabKey);
    return true;
  }

  function getActiveSubTab() { return _state.activeSubTab; }

  function init(config) {
    var cfg = config || {};
    _data = cfg.data && typeof cfg.data === "object" ? cfg.data : null;
    if (typeof cfg.onSubTabChange === "function") _callbacks.onSubTabChange = cfg.onSubTabChange;
    if (typeof cfg.onToast === "function") _callbacks.onToast = cfg.onToast;
    syncFromActiveProfile();
    bindEvents();
    render();
  }

  global.TWSim = {
    SUB_TABS: SUB_TABS,
    init: init,
    render: render,
    syncFromActiveProfile: syncFromActiveProfile,
    setActiveSubTab: setActiveSubTab,
    getActiveSubTab: getActiveSubTab,
    calcCumulativeProb: calcCumulativeProb,
    calcExpectedEnhancement: calcExpectedEnhancement,
    calcExpectedCore: calcExpectedCore,
    calcExpectedRelic: calcExpectedRelic,
    calcExpectedSienaAmp: calcExpectedSienaAmp,
    calcRestatStatus: calcRestatStatus
  };
})(window);
