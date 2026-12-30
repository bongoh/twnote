/* TalesWeaver DB - #12 Farming Calculator (Abandon Road Gems, ELSO Weekly Cap & Banggucha, Coin Squad Eta 41+)
 * Build-free plain global script (window.TWCalcFarming) compatible with file:// and static hosting.
 */
(function (global) {
  "use strict";

  var STORAGE_KEY = "tw_db_farming_v1";

  var _data = null;
  var _hostEl = null;
  var _bound = false;
  var _callbacks = { onToast: function () {} };

  var _state = {
    subTab: "elso",
    abandon: { stage: 5, low: 120, mid: 25, high: 4, top: 0, feeMan: 3000 },
    elso: {
      tierCap: 490000,
      useProfileEta: true,
      buff200k: true,
      buffPass10: false,
      buffVianu20: false,
      weeklyEarned: 0,
      walletOwned: 0,
      rareChecks: {}
    },
    coinSquad: { boxes: 30, dropRatePct: 10, priceEok: 50, ownedCoins: 0 }
  };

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

  function fmtEokFromMan(manVal) {
    var v = Number(manVal) || 0;
    var sign = v < 0 ? "-" : "";
    var abs = Math.abs(v);
    if (abs >= 10000) {
      return sign + (abs / 10000).toLocaleString("ko-KR", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + "억";
    }
    return sign + fmtNum(abs) + "만";
  }

  function getData() {
    if (_data && typeof _data === "object") return _data;
    var fb = global.TW_FALLBACK_DATA && global.TW_FALLBACK_DATA.calcFarming;
    return (fb && typeof fb === "object") ? fb : { abandonRoad: {}, elsoCaps: { tiers: [], capBuffs: [], spots: [], rareDopingChecklist: [] }, coinSquad: {} };
  }

  function loadState() {
    try {
      var raw = global.localStorage && global.localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      var parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== "object") return;
      if (parsed.subTab) _state.subTab = parsed.subTab;
      if (parsed.abandon && typeof parsed.abandon === "object") Object.assign(_state.abandon, parsed.abandon);
      if (parsed.elso && typeof parsed.elso === "object") {
        Object.assign(_state.elso, parsed.elso);
        if (!parsed.elso.rareChecks || typeof parsed.elso.rareChecks !== "object") _state.elso.rareChecks = {};
      }
      if (parsed.coinSquad && typeof parsed.coinSquad === "object") Object.assign(_state.coinSquad, parsed.coinSquad);
    } catch (_) {}
  }

  function saveState() {
    try {
      if (global.localStorage) global.localStorage.setItem(STORAGE_KEY, JSON.stringify(_state));
    } catch (_) {}
  }

  function parseEtaLevel(v, fallback) {
    if (v === "" || v === null || v === undefined) return fallback;
    var n = Number(v);
    return Number.isFinite(n) ? Math.min(100, Math.max(0, Math.round(n))) : fallback;
  }

  function getActiveProfileEta(profile) {
    var p = profile || (global.TWState && global.TWState.getActiveProfile ? global.TWState.getActiveProfile() : null);
    if (!p || !p.build || !p.build.presets) return 0;
    var ap = p.build.presets[String(p.build.activePreset || 1)];
    return ap ? parseEtaLevel(ap.etaLevel, 0) : 0;
  }

  function resolveBaseElsoCapForEta(etaLv) {
    var tiers = (getData().elsoCaps && getData().elsoCaps.tiers) || [];
    var chosen = etaLv <= 0 ? 280000 : 420000;
    for (var i = 0; i < tiers.length; i++) {
      if (Number(tiers[i].etaMin) <= etaLv) {
        chosen = Number(tiers[i].cap) || chosen;
      }
    }
    return chosen;
  }

  /* ==========================================================================
   * Pure Calculation Engines (exported for unit verification & Advisor)
   * ========================================================================== */

  function calcAbandon(overrideAb) {
    var ab = overrideAb || _state.abandon;
    var gemValues = (getData().abandonRoad && getData().abandonRoad.gemValues) || { low: 50, mid: 500, high: 5000, top: 50000 };
    var low = Math.max(0, Math.round(Number(ab.low) || 0));
    var mid = Math.max(0, Math.round(Number(ab.mid) || 0));
    var high = Math.max(0, Math.round(Number(ab.high) || 0));
    var top = Math.max(0, Math.round(Number(ab.top) || 0));
    var feeMan = Math.max(0, Math.round(Number(ab.feeMan) || 0));

    var pouches = low * 1 + mid * 10 + high * 100 + top * 1000;
    var grossMan = low * (Number(gemValues.low) || 50) + mid * (Number(gemValues.mid) || 500) + high * (Number(gemValues.high) || 5000) + top * (Number(gemValues.top) || 50000);
    var netMan = grossMan - feeMan;

    return {
      stage: Number(ab.stage) === 4 ? 4 : 5,
      low: low, mid: mid, high: high, top: top,
      pouches: pouches,
      grossMan: grossMan,
      feeMan: feeMan,
      netMan: netMan,
      isProfit: netMan >= 0
    };
  }

  function calcElso(overrideElso, profile) {
    var el = overrideElso || _state.elso;
    var cfg = getData().elsoCaps || {};
    var maxWallet = Number(cfg.maxWallet) || 10000000;
    var profileEta = getActiveProfileEta(profile);
    var baseCap = el.useProfileEta ? resolveBaseElsoCapForEta(profileEta) : (Number(el.tierCap) || 420000);
    var pctBonus = (el.buffPass10 ? 10 : 0) + (el.buffVianu20 ? 20 : 0);
    var flatBonus = el.buff200k ? 200000 : 0;
    var finalWeeklyCap = Math.round(baseCap * (1 + pctBonus / 100)) + flatBonus;

    var weeklyEarned = Math.max(0, Math.round(Number(el.weeklyEarned) || 0));
    var remainingWeekly = Math.max(0, finalWeeklyCap - weeklyEarned);
    var walletOwned = Math.max(0, Math.round(Number(el.walletOwned) || 0));
    var walletRoom = Math.max(0, maxWallet - walletOwned);

    var palMinutes = Math.ceil((remainingWeekly / 150000) * 30);
    var forgeHours = Math.round((remainingWeekly / 150000) * 10) / 10;
    var palCycles30 = Math.round((remainingWeekly / 150000) * 10) / 10;

    var checklist = cfg.rareDopingChecklist || [];
    var checks = el.rareChecks || {};
    var checkedCount = checklist.filter(function (c) { return Boolean(checks[c.id]); }).length;

    return {
      profileEta: profileEta,
      baseCap: baseCap,
      pctBonus: pctBonus,
      flatBonus: flatBonus,
      finalWeeklyCap: finalWeeklyCap,
      weeklyEarned: weeklyEarned,
      remainingWeekly: remainingWeekly,
      weeklyPct: finalWeeklyCap > 0 ? Math.min(100, Math.round((weeklyEarned / finalWeeklyCap) * 100)) : 0,
      maxWallet: maxWallet,
      walletOwned: walletOwned,
      walletRoom: walletRoom,
      palMinutes: palMinutes,
      forgeHours: forgeHours,
      palCycles30: palCycles30,
      checkedCount: checkedCount,
      totalChecklist: checklist.length
    };
  }

  // Exact binomial quantile for realistic Coin Squad box variance (20th / 50th / 80th percentiles)
  function binomialQuantiles(n, p) {
    if (n <= 0 || p <= 0) return { q20: 0, q50: 0, q80: 0 };
    if (p >= 1) return { q20: n, q50: n, q80: n };
    var prob = Math.pow(1 - p, n);
    var cdf = prob;
    var q20 = null, q50 = null, q80 = null;
    for (var k = 0; k <= n; k++) {
      if (k > 0) {
        prob = prob * ((n - k + 1) / k) * (p / (1 - p));
        cdf += prob;
      }
      if (q20 === null && cdf >= 0.20) q20 = k;
      if (q50 === null && cdf >= 0.50) q50 = k;
      if (q80 === null && cdf >= 0.80) q80 = k;
    }
    return {
      q20: q20 === null ? 0 : q20,
      q50: q50 === null ? Math.round(n * p) : q50,
      q80: q80 === null ? n : q80
    };
  }

  function calcCoinSquad(overrideCs) {
    var cs = overrideCs || _state.coinSquad;
    var cfg = getData().coinSquad || { craftCoinsPerItem: 50, entryCriteria: { etaLv: 41, townStat: 3100, voidAcc: 2500, bossAcc: 2650 } };
    var boxes = Math.max(1, Math.min(2000, Math.round(Number(cs.boxes) || 1)));
    var dropRatePct = Math.min(100, Math.max(0.1, Number(cs.dropRatePct) || 10));
    var p = dropRatePct / 100;
    var priceEok = Math.max(0, Number(cs.priceEok) || 0);
    var ownedCoins = Math.max(0, Math.round(Number(cs.ownedCoins) || 0));
    var craftReq = Number(cfg.craftCoinsPerItem) || 50;

    var expectedCoins = boxes * p;
    var expectedEok = expectedCoins * priceEok;
    var q = binomialQuantiles(boxes, p);
    var remainCraft = Math.max(0, craftReq - ownedCoins);
    var estCycles = expectedCoins > 0 ? Math.ceil(remainCraft / expectedCoins) : 0;

    return {
      boxes: boxes,
      dropRatePct: dropRatePct,
      priceEok: priceEok,
      ownedCoins: ownedCoins,
      craftReq: craftReq,
      expectedCoins: Math.round(expectedCoins * 100) / 100,
      expectedEok: Math.round(expectedEok * 10) / 10,
      unluckyCoins: q.q20,
      unluckyEok: Math.round(q.q20 * priceEok * 10) / 10,
      medianCoins: q.q50,
      luckyCoins: q.q80,
      luckyEok: Math.round(q.q80 * priceEok * 10) / 10,
      remainCraft: remainCraft,
      estCycles: estCycles,
      entryCriteria: cfg.entryCriteria || { etaLv: 41, townStat: 3100, voidAcc: 2500, bossAcc: 2650 }
    };
  }

  function getFarmingSummary(profile) {
    var ab = calcAbandon();
    var el = calcElso(null, profile);
    var cs = calcCoinSquad();
    var abNetEok = Math.max(0, Math.round((ab.netMan / 10000) * 10) / 10);
    return {
      abandon: ab,
      elso: el,
      coinSquad: cs,
      weeklySeedEok: abNetEok > 0 ? abNetEok : 15
    };
  }

  /* ==========================================================================
   * UI Renderers
   * ========================================================================== */

  function renderAbandonHtml() {
    var ab = calcAbandon();
    var cfg = getData().abandonRoad || {};
    var stages = cfg.stageNotes || [];
    var stageRows = stages.map(function (st) {
      return "<tr><td><strong>" + esc(st.stage) + "</strong></td><td>" + esc(st.drops) + "</td><td>" + esc(st.feature) + "</td><td>" + esc(st.recommend) + "</td></tr>";
    }).join("");

    return (
      '<div class="in-calc-grid">' +
        '<div class="in-card">' +
          '<div class="in-card-head"><h4>어밴던 로드 마정석 입력 (NPC 아크레아)</h4><span class="in-sum-tag">금화 주머니 50만/개</span></div>' +
          '<div class="pa-form-grid">' +
            '<label class="pa-field"><span>하급 마정석 (50만 · 1주머니)</span><input type="number" min="0" class="text-input calc-num-input" data-fm-ab="low" value="' + ab.low + '" /></label>' +
            '<label class="pa-field"><span>중급 마정석 (500만 · 10주머니)</span><input type="number" min="0" class="text-input calc-num-input" data-fm-ab="mid" value="' + ab.mid + '" /></label>' +
            '<label class="pa-field"><span>상급 마정석 (5,000만 · 100주머니)</span><input type="number" min="0" class="text-input calc-num-input" data-fm-ab="high" value="' + ab.high + '" /></label>' +
            '<label class="pa-field"><span>최상급 마정석 (5억 · 1,000주머니)</span><input type="number" min="0" class="text-input calc-num-input" data-fm-ab="top" value="' + ab.top + '" /></label>' +
            '<label class="pa-field"><span>누적 입장료 차감 (만 시드)</span><input type="number" min="0" step="100" class="text-input calc-num-input" data-fm-ab="feeMan" value="' + ab.feeMan + '" /></label>' +
          "</div>" +
          '<p class="meta-hint" style="margin-top:8px;">💡 3개 지역(필멸·카디프·오를란느) 각 10회 기준 입장료를 직접 수정해 실제 순이익을 확인하세요. (11회차부터 입장료 급등 주의)</p>' +
        "</div>" +
        '<div class="in-card">' +
          '<div class="in-card-head"><h4>실시간 마정석 → 시드 정산</h4><span class="in-sum-tag" id="fmAbPouches">주머니 ' + fmtNum(ab.pouches) + "개</span></div>" +
          '<div class="in-kpi-grid" style="grid-template-columns:1fr 1fr;">' +
            '<div class="in-kpi-card"><span>마정석 총 환산</span><strong id="fmAbGross">' + esc(fmtEokFromMan(ab.grossMan)) + "</strong><small>교환 NPC: 켈티카 아크레아</small></div>" +
            '<div class="in-kpi-card is-primary"><span>입장료 제외 순이익</span><strong id="fmAbNet">' + esc(fmtEokFromMan(ab.netMan)) + '</strong><small id="fmAbStatus">' + (ab.isProfit ? "흑자 구간" : "적자 주의") + "</small></div>" +
          "</div>" +
          '<div class="mb-table-wrap" style="margin-top:10px;"><table class="mb-table"><thead><tr><th>구분</th><th>드랍 마정석</th><th>특징</th><th>추천 대상</th></tr></thead><tbody>' + stageRows + "</tbody></table></div>" +
        "</div>" +
      "</div>"
    );
  }

  function renderElsoHtml() {
    var el = calcElso();
    var cfg = getData().elsoCaps || {};
    var tiers = cfg.tiers || [];
    var spots = cfg.spots || [];
    var checklist = cfg.rareDopingChecklist || [];
    var checks = _state.elso.rareChecks || {};

    var tierOpts = tiers.map(function (t) {
      var sel = Number(_state.elso.tierCap) === Number(t.cap);
      return '<option value="' + t.cap + '"' + (sel ? " selected" : "") + ">" + esc(t.label) + " (" + fmtNum(t.cap) + ")</option>";
    }).join("");

    var checkChips = checklist.map(function (c) {
      var on = Boolean(checks[c.id]);
      return (
        '<label class="mb-chip-toggle' + (on ? " active" : "") + '">' +
          '<input type="checkbox" data-fm-rare="' + esc(c.id) + '"' + (on ? " checked" : "") + " />" +
          "<strong>" + esc(c.name) + "</strong><span>" + esc(c.source) + "</span>" +
        "</label>"
      );
    }).join("");

    var spotRows = spots.map(function (sp) {
      return "<tr><td><strong>" + esc(sp.name) + "</strong></td><td>" + esc(sp.gearReq) + "</td><td><strong>" + esc(sp.rateText) + "</strong></td><td>" + esc(sp.tip) + "</td></tr>";
    }).join("");

    return (
      '<div class="in-calc-grid">' +
        '<div class="in-card">' +
          '<div class="in-card-head"><h4>에타별 ELSO 주간 한계량 설정</h4><span class="in-sum-tag">월 00:00 초기화 · 계정 공유</span></div>' +
          '<label class="in-inline-check" style="margin-bottom:8px;"><input type="checkbox" data-fm-el-bool="useProfileEta"' + (_state.elso.useProfileEta ? " checked" : "") + " /><span>활성 캐릭터 에타 레벨 자동 연동 (현재 <b>에타 " + (el.profileEta > 0 ? ("Lv." + el.profileEta) : "Lv.0 (미개방)") + "</b>)</span></label>" +
          '<div class="pa-form-grid">' +
            '<label class="pa-field"><span>수동 성장 구간 선택</span><select class="select-input" data-fm-el-sel="tierCap"' + (_state.elso.useProfileEta ? " disabled" : "") + ">" + tierOpts + "</select></label>" +
            '<label class="pa-field"><span>이번 주 획득한 ELSO</span><input type="number" min="0" step="10000" class="text-input calc-num-input" data-fm-el="weeklyEarned" value="' + el.weeklyEarned + '" /></label>' +
            '<label class="pa-field"><span>현재 소지 ELSO (최대 1,000만)</span><input type="number" min="0" step="100000" class="text-input calc-num-input" data-fm-el="walletOwned" value="' + el.walletOwned + '" /></label>' +
          "</div>" +
          '<div class="mb-chip-wrap" style="margin-top:10px;">' +
            '<label class="mb-chip-toggle' + (_state.elso.buff200k ? " active" : "") + '"><input type="checkbox" data-fm-el-bool="buff200k"' + (_state.elso.buff200k ? " checked" : "") + ' /><strong>[ELSO] 주간 상한 +200,000</strong><span>다이어리 · 2주 적용</span></label>' +
            '<label class="mb-chip-toggle' + (_state.elso.buffPass10 ? " active" : "") + '"><input type="checkbox" data-fm-el-bool="buffPass10"' + (_state.elso.buffPass10 ? " checked" : "") + ' /><strong>테일즈 패스 엘소 효과</strong><span>상한 +10% · 레어 +200%</span></label>' +
            '<label class="mb-chip-toggle' + (_state.elso.buffVianu20 ? " active" : "") + '"><input type="checkbox" data-fm-el-bool="buffVianu20"' + (_state.elso.buffVianu20 ? " checked" : "") + ' /><strong>비아누의 축복</strong><span>최상위 사냥터 +20%</span></label>' +
          "</div>" +
        "</div>" +
        '<div class="in-card">' +
          '<div class="in-card-head"><h4>이번 주 ELSO 한계량 &amp; 예상 사냥 시간</h4><span class="in-sum-tag" id="fmElPct">' + el.weeklyPct + "% 달성</span></div>" +
          '<div class="in-kpi-grid" style="grid-template-columns:1fr 1fr;">' +
            '<div class="in-kpi-card is-primary"><span>최종 주간 한계량</span><strong id="fmElCap">' + fmtNum(el.finalWeeklyCap) + '</strong><small id="fmElBreak">기본 ' + fmtNum(el.baseCap) + (el.pctBonus ? " ×" + (100 + el.pctBonus) + "%" : "") + (el.flatBonus ? " +20만" : "") + "</small></div>" +
            '<div class="in-kpi-card"><span>이번 주 잔여 획득량</span><strong id="fmElRem">' + fmtNum(el.remainingWeekly) + '</strong><small id="fmElWallet">소지 여유 ' + fmtNum(el.walletRoom) + " / 1,000만</small></div>" +
          "</div>" +
          '<div class="in-result-line" style="margin-top:10px;" id="fmElTime">' +
            "<span>팔색조의 꿈(풀 레어) <b>약 " + fmtNum(el.palMinutes) + "분</b> (~" + el.palCycles30 + "사이클)</span>" +
            "<span>형제의 대장간 <b>약 " + el.forgeHours + "시간</b></span>" +
          "</div>" +
          '<div class="mb-table-wrap" style="margin-top:10px;"><table class="mb-table"><thead><tr><th>사냥터</th><th>권장 스펙</th><th>효율</th><th>비고</th></tr></thead><tbody>' + spotRows + "</tbody></table></div>" +
        "</div>" +
      "</div>" +
      '<div class="in-card" style="margin-top:14px;">' +
        '<div class="in-card-head"><h4>방구차(파정 등) 풀 레어 도핑 체크리스트 (' + el.checkedCount + " / " + el.totalChecklist + ')</h4><span class="meta-hint">엘소는 레어 획득 확률의 영향을 크게 받습니다.</span></div>' +
        '<div class="mb-chip-wrap">' + checkChips + "</div>" +
      "</div>"
    );
  }

  function renderCoinSquadHtml() {
    var cs = calcCoinSquad();
    return (
      '<div class="in-calc-grid">' +
        '<div class="in-card">' +
          '<div class="in-card-head"><h4>주화단 (에타 41+ · 스탯 3,100) 상자깡 입력</h4><span class="in-sum-tag">드랍률 ~10% 편차</span></div>' +
          '<div class="pa-form-grid">' +
            '<label class="pa-field"><span>개봉 상자 수 (개)</span><input type="number" min="1" max="2000" class="text-input calc-num-input" data-fm-cs="boxes" value="' + cs.boxes + '" /></label>' +
            '<label class="pa-field"><span>주화 드랍률 (%)</span><input type="number" min="0.5" max="100" step="0.5" class="text-input calc-num-input" data-fm-cs="dropRatePct" value="' + cs.dropRatePct + '" /></label>' +
            '<label class="pa-field"><span>세크리드 주화 시세 (억)</span><input type="number" min="0" step="1" class="text-input calc-num-input" data-fm-cs="priceEok" value="' + cs.priceEok + '" /></label>' +
            '<label class="pa-field"><span>현재 보유 주화 (제작 50개)</span><input type="number" min="0" max="500" class="text-input calc-num-input" data-fm-cs="ownedCoins" value="' + cs.ownedCoins + '" /></label>' +
          "</div>" +
          '<p class="meta-hint" style="margin-top:8px;">💡 진입 기준: <strong>에타 Lv.' + cs.entryCriteria.etaLv + "+</strong> · 마을 스탯 <strong>" + fmtNum(cs.entryCriteria.townStat) + " 수준</strong> · 공허 명중 " + fmtNum(cs.entryCriteria.voidAcc) + "+ · 환희/슬픔(일반) 명중 " + fmtNum(cs.entryCriteria.bossAcc) + "+ (계열·마갑·아뮬렛·렐릭·내실에 따라 최소 세팅 편차 큼)</p>" +
        "</div>" +
        '<div class="in-card">' +
          '<div class="in-card-head"><h4>이항분포 기반 기대 수익 &amp; 편차 구간</h4><span class="in-sum-tag" id="fmCsCraft">' + (cs.remainCraft === 0 ? "세크리드 1부위 제작 가능!" : ("50주화까지 " + cs.remainCraft + "개 남음")) + "</span></div>" +
          '<div class="in-kpi-grid" style="grid-template-columns:1fr 1fr;">' +
            '<div class="in-kpi-card is-primary"><span>평균 기대 주화 · 시드</span><strong id="fmCsAvg">' + cs.expectedCoins + "개 (" + fmtNum(cs.expectedEok) + "억)</strong><small>상자 " + cs.boxes + "개 × " + cs.dropRatePct + "%</small></div>" +
            '<div class="in-kpi-card"><span>단기 편차 (하위20% ~ 상위20%)</span><strong id="fmCsRange">' + cs.unluckyCoins + " ~ " + cs.luckyCoins + '개</strong><small id="fmCsRangeEok">' + fmtNum(cs.unluckyEok) + "억(불운) ~ " + fmtNum(cs.luckyEok) + "억(대박)</small></div>" +
          "</div>" +
          '<div class="in-result-line" style="margin-top:10px;" id="fmCsEta">' +
            "<span>중앙값(50%) 기대: <b>" + cs.medianCoins + "개</b></span>" +
            "<span>세크리드 1부위(50개)까지 <b>약 " + cs.estCycles + "사이클</b></span>" +
          "</div>" +
        "</div>" +
      "</div>"
    );
  }

  function updateLiveOutputs(host) {
    if (!host) return;
    if (_state.subTab === "abandon") {
      var ab = calcAbandon();
      var pEl = host.querySelector("#fmAbPouches");
      var gEl = host.querySelector("#fmAbGross");
      var nEl = host.querySelector("#fmAbNet");
      var sEl = host.querySelector("#fmAbStatus");
      if (pEl) pEl.textContent = "주머니 " + fmtNum(ab.pouches) + "개";
      if (gEl) gEl.textContent = fmtEokFromMan(ab.grossMan);
      if (nEl) nEl.textContent = fmtEokFromMan(ab.netMan);
      if (sEl) sEl.textContent = ab.isProfit ? "흑자 구간" : "적자 주의";
    } else if (_state.subTab === "elso") {
      var el = calcElso();
      var pctEl = host.querySelector("#fmElPct");
      var capEl = host.querySelector("#fmElCap");
      var brkEl = host.querySelector("#fmElBreak");
      var remEl = host.querySelector("#fmElRem");
      var walEl = host.querySelector("#fmElWallet");
      var timEl = host.querySelector("#fmElTime");
      if (pctEl) pctEl.textContent = el.weeklyPct + "% 달성";
      if (capEl) capEl.textContent = fmtNum(el.finalWeeklyCap);
      if (brkEl) brkEl.textContent = "기본 " + fmtNum(el.baseCap) + (el.pctBonus ? " ×" + (100 + el.pctBonus) + "%" : "") + (el.flatBonus ? " +20만" : "");
      if (remEl) remEl.textContent = fmtNum(el.remainingWeekly);
      if (walEl) walEl.textContent = "소지 여유 " + fmtNum(el.walletRoom) + " / 1,000만";
      if (timEl) timEl.innerHTML = "<span>팔색조의 꿈(풀 레어) <b>약 " + fmtNum(el.palMinutes) + "분</b> (~" + el.palCycles30 + "사이클)</span><span>형제의 대장간 <b>약 " + el.forgeHours + "시간</b></span>";
    } else if (_state.subTab === "coinSquad") {
      var cs = calcCoinSquad();
      var crEl = host.querySelector("#fmCsCraft");
      var avEl = host.querySelector("#fmCsAvg");
      var rgEl = host.querySelector("#fmCsRange");
      var reEl = host.querySelector("#fmCsRangeEok");
      var etEl = host.querySelector("#fmCsEta");
      if (crEl) crEl.textContent = cs.remainCraft === 0 ? "세크리드 1부위 제작 가능!" : ("50주화까지 " + cs.remainCraft + "개 남음");
      if (avEl) avEl.textContent = cs.expectedCoins + "개 (" + fmtNum(cs.expectedEok) + "억)";
      if (rgEl) rgEl.textContent = cs.unluckyCoins + " ~ " + cs.luckyCoins + "개";
      if (reEl) reEl.textContent = fmtNum(cs.unluckyEok) + "억(불운) ~ " + fmtNum(cs.luckyEok) + "억(대박)";
      if (etEl) etEl.innerHTML = "<span>중앙값(50%) 기대: <b>" + cs.medianCoins + "개</b></span><span>세크리드 1부위(50개)까지 <b>약 " + cs.estCycles + "사이클</b></span>";
    }
  }

  function render(hostEl) {
    var host = hostEl || _hostEl || document.getElementById("calcWorkspace");
    if (!host) return;
    _hostEl = host;

    var tabs = [
      { key: "elso", label: "⚡ ELSO 주간 한계량 · 방구차" },
      { key: "abandon", label: "💎 어밴던 마정석 시드 변환기" },
      { key: "coinSquad", label: "🪙 주화단(에타 41+) 상자깡" }
    ];
    var tabHtml = tabs.map(function (t) {
      var act = _state.subTab === t.key;
      return '<button type="button" class="btn btn-sm ' + (act ? "btn-primary" : "") + '" data-fm-tab="' + t.key + '">' + esc(t.label) + "</button>";
    }).join("");

    var bodyHtml = _state.subTab === "abandon"
      ? renderAbandonHtml()
      : (_state.subTab === "coinSquad" ? renderCoinSquadHtml() : renderElsoHtml());

    host.innerHTML =
      '<div class="in-wrap" data-farming-calc="1">' +
        '<div class="in-toolbar">' +
          '<div class="in-pay-toggle">' + tabHtml + "</div>" +
          '<div class="in-toolbar-actions"><button type="button" class="btn btn-sm" data-fm-action="reset">초기화</button></div>' +
        "</div>" +
        bodyHtml +
      "</div>";

    bindEvents(host);
  }

  function bindEvents(host) {
    if (_bound || !host) return;
    _bound = true;

    host.addEventListener("click", function (e) {
      if (!host.querySelector('[data-farming-calc="1"]')) return;
      var tBtn = e.target.closest("[data-fm-tab]");
      if (tBtn) {
        _state.subTab = tBtn.dataset.fmTab;
        saveState();
        render(host);
        return;
      }
      var actBtn = e.target.closest("[data-fm-action]");
      if (actBtn && actBtn.dataset.fmAction === "reset") {
        _state.abandon = { stage: 5, low: 120, mid: 25, high: 4, top: 0, feeMan: 3000 };
        _state.elso = { tierCap: 490000, useProfileEta: true, buff200k: true, buffPass10: false, buffVianu20: false, weeklyEarned: 0, walletOwned: 0, rareChecks: {} };
        _state.coinSquad = { boxes: 30, dropRatePct: 10, priceEok: 50, ownedCoins: 0 };
        saveState();
        render(host);
        _callbacks.onToast("파밍 계산기 입력값을 초기화했습니다.", "warn");
      }
    });

    host.addEventListener("input", function (e) {
      if (!host.querySelector('[data-farming-calc="1"]')) return;
      var el = e.target;
      var val = el.value === "" ? 0 : Number(el.value);
      if (!Number.isFinite(val)) return;
      if (el.dataset.fmAb) {
        _state.abandon[el.dataset.fmAb] = Math.max(0, Math.round(val));
        saveState();
        updateLiveOutputs(host);
      } else if (el.dataset.fmEl) {
        _state.elso[el.dataset.fmEl] = Math.max(0, Math.round(val));
        saveState();
        updateLiveOutputs(host);
      } else if (el.dataset.fmCs) {
        _state.coinSquad[el.dataset.fmCs] = el.dataset.fmCs === "dropRatePct" ? Math.max(0.1, val) : Math.max(0, val);
        saveState();
        updateLiveOutputs(host);
      }
    });

    host.addEventListener("change", function (e) {
      if (!host.querySelector('[data-farming-calc="1"]')) return;
      var el = e.target;
      if (el.dataset.fmElBool) {
        _state.elso[el.dataset.fmElBool] = Boolean(el.checked);
        saveState();
        render(host);
      } else if (el.dataset.fmElSel) {
        _state.elso[el.dataset.fmElSel] = Number(el.value) || 420000;
        saveState();
        updateLiveOutputs(host);
      } else if (el.dataset.fmRare) {
        if (!_state.elso.rareChecks) _state.elso.rareChecks = {};
        _state.elso.rareChecks[el.dataset.fmRare] = Boolean(el.checked);
        saveState();
        render(host);
      }
    });
  }

  function init(cfg) {
    var c = cfg || {};
    if (c.data && typeof c.data === "object") _data = c.data;
    if (typeof c.onToast === "function") _callbacks.onToast = c.onToast;
    loadState();
  }

  global.TWCalcFarming = {
    init: init,
    render: render,
    calcAbandon: calcAbandon,
    calcElso: calcElso,
    calcCoinSquad: calcCoinSquad,
    getFarmingSummary: getFarmingSummary
  };
})(window);