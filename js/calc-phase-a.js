/* TalesWeaver DB - Phase A Calculators: #2 Inherit, #3 Eta, #6 Weapon Enhancement Damage
 * Build-free plain global script (window.TWCalcPhaseA) compatible with file:// and static hosting.
 * Formulas & constants are maintained in /data/calc-phase-a.json and documented in /CALC_FORMULAS.md.
 */
(function (global) {
  "use strict";

  var DEFAULT_INHERIT = {
    stat1: 0,
    stat2: 0,
    incCount: 1,
    targetGrade: "normal",
    fusionMax: false
  };

  var DEFAULT_ETA = {
    fromLv: 1,
    toLv: 100,
    sources: {
      will: true,
      box: true,
      golgoda: false,
      quest: false,
      questTp: false,
      emotion_chamber: false
    }
  };

  var DEFAULT_WEAPON = {
    itemId: "",
    useMaxStats: true,
    groupKey: "mr",
    level: 12,
    stat1: 0,
    stat2: 0,
    myDamage: ""
  };

  var _data = null;
  var _items = [];
  var _callbacks = { onToast: function () {} };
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

  function fmtNum(n) {
    var v = Number(n);
    if (!Number.isFinite(v)) return "0";
    return Math.round(v).toLocaleString("ko-KR");
  }

  function fmtDec(n, digits) {
    var v = Number(n);
    if (!Number.isFinite(v)) return "0";
    var d = typeof digits === "number" ? digits : 1;
    return v.toLocaleString("ko-KR", {
      minimumFractionDigits: d,
      maximumFractionDigits: d
    });
  }

  function fmtWeight(n) {
    var v = Number(n);
    if (!Number.isFinite(v)) return "0";
    return v.toFixed(2);
  }

  function cloneObj(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function getData() {
    if (_data && typeof _data === "object") return _data;
    var fb = global.TW_FALLBACK_DATA && global.TW_FALLBACK_DATA.calcPhaseA;
    if (fb && typeof fb === "object") return fb;
    return {
      version: "2026.12",
      inherit: { maxIncCount: 60, grades: [], rules: { baseInc1: { maxInc: 1, baseScrolls: 1, rangeMin: 12, rangeMax: 18 }, baseInc2Plus: { startMin: 19, stepPerInc: 6, spanWidth: 5 } }, formulaNotes: [], nonInheritableNotices: [] },
      eta: { minLv: 1, maxLv: 100, quickGoals: [21, 41, 61, 81, 91, 100], materials: [], tiers: [], milestones: [], sources: [] },
      weapon: { scaleDivisor: 10, groups: [], fixedLevels: [], gradeMeta: [], bandedLevels: {} }
    };
  }

  function getCalcState() {
    if (global.TWState && global.TWState.getCalcState) {
      return global.TWState.getCalcState();
    }
    return {
      inherit: cloneObj(DEFAULT_INHERIT),
      eta: cloneObj(DEFAULT_ETA),
      weapon: cloneObj(DEFAULT_WEAPON)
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
    var fbHtml = '<span class="eta-mat-badge">' + esc(fallbackBadge || "•") + "</span>";
    if (global.TWCalc && typeof global.TWCalc.renderCalcIcon === "function") {
      return global.TWCalc.renderCalcIcon(iconKey, fbHtml, className || "eta-mat-icon");
    }
    return '<span class="' + esc(className || "eta-mat-icon") + '" aria-hidden="true">' + fbHtml + "</span>";
  }

  /* ==========================================================================
   * 1. #2 상속서 계산기 (Inherit Scroll Calculator)
   * ========================================================================== */

  function calculateInherit(overrideCalc) {
    var d = getData().inherit || {};
    var maxInc = Number(d.maxIncCount) || 60;
    var grades = Array.isArray(d.grades) && d.grades.length ? d.grades : [
      { id: "normal", label: "일반", mult: 1, statRatio: 1, requiresFusionMax: false, badge: "×1" },
      { id: "abyss", label: "어비스 이상", mult: 2, statRatio: 1, requiresFusionMax: false, badge: "×2" },
      { id: "eclipse", label: "이클립스 이상", mult: 2, statRatio: 0.7, requiresFusionMax: true, badge: "×2 · 70%" }
    ];
    var rules = d.rules || {};
    var r1 = rules.baseInc1 || { maxInc: 1, baseScrolls: 1, rangeMin: 12, rangeMax: 18 };
    var r2 = rules.baseInc2Plus || { startMin: 19, stepPerInc: 6, spanWidth: 5 };

    var st = getSlice("inherit", DEFAULT_INHERIT, overrideCalc);
    var stat1 = Math.max(0, Math.round(Number(st.stat1) || 0));
    var stat2 = Math.max(0, Math.round(Number(st.stat2) || 0));
    var incCount = Math.min(maxInc, Math.max(0, Math.round(Number(st.incCount) || 0)));
    var totalStat = stat1 + stat2;
    var gradeObj = grades.find(function (g) { return g.id === st.targetGrade; }) || grades[0];
    var fusionMax = Boolean(st.fusionMax);

    var rangeMin, rangeMax, baseScrolls;
    if (incCount <= r1.maxInc) {
      rangeMin = r1.rangeMin;
      rangeMax = r1.rangeMax;
      baseScrolls = r1.baseScrolls;
    } else {
      rangeMin = r2.startMin + (incCount - (r1.maxInc + 1)) * r2.stepPerInc;
      rangeMax = rangeMin + r2.spanWidth;
      baseScrolls = incCount;
    }

    var extraScroll = totalStat > rangeMax ? 1 : 0;
    var belowRange = totalStat > 0 && totalStat < rangeMin;
    var beforeGradeScrolls = baseScrolls + extraScroll;
    var finalScrolls = totalStat > 0 ? beforeGradeScrolls * gradeObj.mult : 0;

    var ratio = typeof gradeObj.statRatio === "number" ? gradeObj.statRatio : 1;
    var isEclipse = gradeObj.id === "eclipse";
    var inheritedStat1 = ratio < 1 ? Math.floor(stat1 * ratio) : stat1;
    var inheritedStat2 = ratio < 1 ? Math.floor(stat2 * ratio) : stat2;
    var inheritedTotal = inheritedStat1 + inheritedStat2;
    var needsFusionMaxWarning = Boolean(gradeObj.requiresFusionMax) && !fusionMax;

    return {
      stat1: stat1,
      stat2: stat2,
      totalStat: totalStat,
      incCount: incCount,
      maxInc: maxInc,
      targetGrade: gradeObj.id,
      gradeObj: gradeObj,
      fusionMax: fusionMax,
      rangeMin: rangeMin,
      rangeMax: rangeMax,
      baseScrolls: baseScrolls,
      extraScroll: extraScroll,
      belowRange: belowRange,
      beforeGradeScrolls: beforeGradeScrolls,
      finalScrolls: finalScrolls,
      isEclipse: isEclipse,
      inheritedStat1: inheritedStat1,
      inheritedStat2: inheritedStat2,
      inheritedTotal: inheritedTotal,
      needsFusionMaxWarning: needsFusionMaxWarning
    };
  }

  function buildInheritHeroHtml(sum) {
    var hasStat = sum.totalStat > 0;
    var valueText = hasStat ? (fmtNum(sum.finalScrolls) + "장") : "—";
    var statusText = hasStat
      ? (sum.gradeObj.label + " 기준 · 기준 구간 " + sum.rangeMin + "~" + sum.rangeMax)
      : "추출할 장비 스탯을 입력하세요";
    var eclipsePreviewHtml = "";
    if (sum.isEclipse && hasStat) {
      eclipsePreviewHtml =
        '<div class="pa-hero-subbox">' +
          '<span class="pa-hero-sublabel">이클립스 70% 상속 예정 스탯 (각 항목 내림)</span>' +
          '<div class="pa-hero-stat-row">' +
            '<span>스탯 1: <b>' + fmtNum(sum.inheritedStat1) + '</b> <small>(' + fmtNum(sum.stat1) + ' × 0.7)</small></span>' +
            '<span>스탯 2: <b>' + fmtNum(sum.inheritedStat2) + '</b> <small>(' + fmtNum(sum.stat2) + ' × 0.7)</small></span>' +
            '<span>합계: <b>' + fmtNum(sum.inheritedTotal) + '</b></span>' +
          "</div>" +
        "</div>";
    }
    return (
      '<div class="calc-hero-top">' +
        '<div class="calc-hero-badge-wrap">' +
          '<span class="calc-hero-eyebrow">필요한 상속서 수량</span>' +
          '<strong class="calc-hero-ground">' + esc(statusText) + "</strong>" +
        "</div>" +
        '<div class="calc-hero-metric buff-hero-metric">' +
          '<span class="calc-hero-value">' + esc(valueText) + "</span>" +
          '<span class="calc-hero-unit">' + (hasStat ? esc(sum.gradeObj.badge) : "입력 대기") + "</span>" +
        "</div>" +
      "</div>" +
      '<div class="buff-facts-row">' +
        '<span class="buff-fact-pill"><em>스탯 합계</em><b>' + fmtNum(sum.totalStat) + "</b></span>" +
        '<span class="buff-fact-pill"><em>인크립트</em><b>' + fmtNum(sum.incCount) + "회</b></span>" +
        '<span class="buff-fact-pill' + (sum.extraScroll > 0 ? " is-accent" : "") + '"><em>초과 추가</em><b>+' + fmtNum(sum.extraScroll) + "장</b></span>" +
        '<span class="buff-fact-pill is-accent"><em>등급 배율</em><b>×' + fmtNum(sum.gradeObj.mult) + "</b></span>" +
      "</div>" +
      eclipsePreviewHtml
    );
  }

  function buildInheritStepsHtml(sum) {
    var hasStat = sum.totalStat > 0;
    var rows = [
      {
        label: "기본 수량 (인크립트 " + sum.incCount + "회)",
        note: sum.incCount <= 1 ? "0~1회 기본 1장" : (sum.incCount + "회 기본 " + sum.baseScrolls + "장"),
        val: fmtNum(sum.baseScrolls) + "장"
      },
      {
        label: "분리 기준 스탯 구간 (" + sum.rangeMin + "~" + sum.rangeMax + ")",
        note: !hasStat
          ? "스탯 합계 입력 대기"
          : (sum.extraScroll > 0
            ? ("합계 " + fmtNum(sum.totalStat) + " > " + sum.rangeMax + " → +1장")
            : (sum.belowRange ? ("합계 " + fmtNum(sum.totalStat) + " < " + sum.rangeMin + " (감소 없음)") : "구간 내 (+0장)")),
        val: "+" + fmtNum(sum.extraScroll) + "장"
      },
      {
        label: "등급 보정 (" + sum.gradeObj.label + ")",
        note: "기본 합계 " + fmtNum(sum.beforeGradeScrolls) + "장 × " + sum.gradeObj.mult,
        val: hasStat ? (fmtNum(sum.finalScrolls) + "장") : "—"
      }
    ];
    if (sum.isEclipse) {
      rows.push({
        label: "이클립스 상속 스탯 (70% 버림)",
        note: "스탯1 floor(" + sum.stat1 + "×0.7)=" + sum.inheritedStat1 + " / 스탯2 floor(" + sum.stat2 + "×0.7)=" + sum.inheritedStat2,
        val: hasStat ? ("합계 " + fmtNum(sum.inheritedTotal)) : "—"
      });
    }
    var body = rows.map(function (r) {
      return (
        "<tr>" +
          "<td><strong>" + esc(r.label) + "</strong><div class=\"calc-step-note\">" + esc(r.note) + "</div></td>" +
          '<td class="num">' + esc(r.val) + "</td>" +
        "</tr>"
      );
    }).join("");
    var foot =
      "<tr>" +
        "<td><strong>최종 필요 상속서</strong></td>" +
        '<td class="num"><strong>' + (hasStat ? (fmtNum(sum.finalScrolls) + "장") : "—") + "</strong></td>" +
      "</tr>";
    return { body: body, foot: foot };
  }

  function renderInherit(ws) {
    var d = getData().inherit || {};
    var grades = Array.isArray(d.grades) ? d.grades : [];
    var formulaNotes = Array.isArray(d.formulaNotes) ? d.formulaNotes : [];
    var notices = Array.isArray(d.nonInheritableNotices) ? d.nonInheritableNotices : [];
    var sum = calculateInherit();
    var steps = buildInheritStepsHtml(sum);

    var gradeBtnsHtml = grades.map(function (g) {
      var active = sum.targetGrade === g.id;
      return (
        '<button type="button" class="pa-grade-btn' + (active ? " is-active" : "") + '"' +
          ' data-pa-action="inherit-grade" data-grade="' + esc(g.id) + '" aria-pressed="' + String(active) + '">' +
          '<strong>' + esc(g.label) + "</strong>" +
          '<span>' + esc(g.badge) + "</span>" +
        "</button>"
      );
    }).join("");

    var eclipseBlockHtml = "";
    if (sum.isEclipse) {
      eclipseBlockHtml =
        '<div class="pa-eclipse-box">' +
          '<label class="pa-check-row">' +
            '<input type="checkbox" data-pa-check="inherit-fusionMax"' + (sum.fusionMax ? " checked" : "") + " />" +
            '<span>대상 장비의 <strong>합성 횟수 MAX</strong> 확인 완료</span>' +
          "</label>" +
          '<div id="inheritEclipseWarn">' +
            (sum.needsFusionMaxWarning
              ? '<div class="pa-warn-banner"><strong>주의:</strong> 이클립스 이상 장비는 합성 횟수가 MAX인 상태에서만 상속할 수 있습니다.</div>'
              : '<div class="pa-ok-banner">합성 횟수 MAX 조건이 확인되었습니다. 각 스탯은 70% 내림 적용됩니다.</div>') +
          "</div>" +
        "</div>";
    }

    ws.innerHTML =
      '<div class="calc-shell" data-phase-a-mode="inherit">' +
        '<section class="calc-top-bar buff-top-bar">' +
          '<div class="calc-top-row">' +
            '<div class="calc-top-title">' +
              '<span class="calc-eyebrow">상속서 수량 · 70% 이클립스 상속치 계산</span>' +
              '<h2>상속서 계산기</h2>' +
            "</div>" +
            '<div class="calc-top-controls">' +
              '<button type="button" class="btn btn-sm btn-ghost" data-pa-action="reset-mode">현재 탭 초기화</button>' +
            "</div>" +
          "</div>" +
        "</section>" +

        '<div class="calc-hub-layout">' +
          '<div class="calc-inputs-col">' +
            '<section class="calc-step-card">' +
              '<div class="calc-step-head">' +
                '<div class="calc-step-title"><span class="calc-step-no">1</span><h3>추출 장비 인챈트 정보</h3></div>' +
                '<span class="meta-hint">상속할 2개 스탯과 인크립트 횟수</span>' +
              "</div>" +
              '<div class="pa-form-grid">' +
                '<label class="pa-field">' +
                  "<span>스탯 1</span>" +
                  '<input type="number" min="0" step="1" class="text-input calc-num-input" data-pa-input="inherit-stat1" value="' + sum.stat1 + '" />' +
                "</label>" +
                '<label class="pa-field">' +
                  "<span>스탯 2</span>" +
                  '<input type="number" min="0" step="1" class="text-input calc-num-input" data-pa-input="inherit-stat2" value="' + sum.stat2 + '" />' +
                "</label>" +
                '<div class="pa-field">' +
                  "<span>인크립트 횟수 (0~" + sum.maxInc + ")</span>" +
                  '<div class="pa-stepper">' +
                    '<button type="button" class="btn btn-sm" data-pa-action="inherit-inc-step" data-delta="-1" aria-label="인크립트 감소">−</button>' +
                    '<input type="number" min="0" max="' + sum.maxInc + '" step="1" class="text-input calc-num-input" data-pa-input="inherit-incCount" value="' + sum.incCount + '" />' +
                    '<button type="button" class="btn btn-sm" data-pa-action="inherit-inc-step" data-delta="1" aria-label="인크립트 증가">+</button>' +
                  "</div>" +
                "</div>" +
              "</div>" +
            "</section>" +

            '<section class="calc-step-card">' +
              '<div class="calc-step-head">' +
                '<div class="calc-step-title"><span class="calc-step-no">2</span><h3>상속 대상 등급 선택</h3></div>' +
                '<span class="meta-hint">어비스 이상 2배 · 이클립스 70%</span>' +
              "</div>" +
              '<div class="pa-grade-seg">' + gradeBtnsHtml + "</div>" +
              eclipseBlockHtml +
            "</section>" +

            '<section class="calc-step-card">' +
              '<div class="calc-step-head">' +
                '<div class="calc-step-title"><span class="calc-step-no">!</span><h3>상속할 수 없는 항목 · 주의사항</h3></div>' +
              "</div>" +
              '<ul class="pa-notice-list">' +
                notices.map(function (n) { return "<li>" + esc(n) + "</li>"; }).join("") +
              "</ul>" +
            "</section>" +
          "</div>" +

          '<aside class="calc-result-col">' +
            '<section class="calc-hero-card buff-hero-card" id="inheritHeroCard">' +
              buildInheritHeroHtml(sum) +
            "</section>" +

            '<section class="calc-step-card">' +
              '<div class="calc-step-head">' +
                '<div class="calc-step-title"><span class="calc-step-no">∑</span><h3>계산 과정</h3></div>' +
              "</div>" +
              '<table class="calc-steps-table">' +
                '<tbody id="inheritStepsBody">' + steps.body + "</tbody>" +
                '<tfoot id="inheritStepsFoot">' + steps.foot + "</tfoot>" +
              "</table>" +
            "</section>" +

            '<details class="calc-formula-details">' +
              "<summary>공식 기준 [1]~[4] · 수정 위치 안내 (CALC_FORMULAS.md)</summary>" +
              '<div class="calc-formula-body">' +
                formulaNotes.map(function (note) { return "<p>" + esc(note) + "</p>"; }).join("") +
                "<p>상수 수정: <code>data/calc-phase-a.json → inherit</code> 편집 후 <code>python3 scripts/sync_data_js.py</code> 실행</p>" +
              "</div>" +
            "</details>" +
          "</aside>" +
        "</div>" +
      "</div>";
  }

  /* ==========================================================================
   * 2. #3 에타 계산기 (Eta Level Materials & Days Calculator)
   * ========================================================================== */

  function calculateEta(overrideCalc) {
    var d = getData().eta || {};
    var minLv = 0;
    var maxLv = Number(d.maxLv) || 100;
    var materials = Array.isArray(d.materials) ? d.materials : [];
    var tiers = Array.isArray(d.tiers) ? d.tiers : [];
    var milestones = Array.isArray(d.milestones) ? d.milestones : [];
    var sources = Array.isArray(d.sources) ? d.sources : [];

    var st = getSlice("eta", DEFAULT_ETA, overrideCalc);
    var rawFrom = (st.fromLv === "" || st.fromLv === null || st.fromLv === undefined || !Number.isFinite(Number(st.fromLv))) ? 1 : Number(st.fromLv);
    var rawTo = (st.toLv === "" || st.toLv === null || st.toLv === undefined || !Number.isFinite(Number(st.toLv))) ? maxLv : Number(st.toLv);
    var fromLv = Math.min(maxLv, Math.max(minLv, Math.round(rawFrom)));
    var toLv = Math.min(maxLv, Math.max(1, Math.round(rawTo)));
    var enabledSources = st.sources && typeof st.sources === "object" ? st.sources : DEFAULT_ETA.sources;
    var validRange = toLv > fromLv;

    var totals = {};
    materials.forEach(function (m) { totals[m.id] = 0; });

    if (validRange) {
      for (var lv = Math.max(1, fromLv); lv < toLv; lv++) {
        var tier = null;
        for (var i = 0; i < tiers.length; i++) {
          if (lv >= tiers[i].from && lv <= tiers[i].to) {
            tier = tiers[i];
            break;
          }
        }
        if (tier) {
          totals.exp_essence = (totals.exp_essence || 0) + (Number(tier.exp_essence) || 0);
          totals.ruina_lapis = (totals.ruina_lapis || 0) + (Number(tier.ruina_lapis) || 0);
          totals.ruina_gemma = (totals.ruina_gemma || 0) + (Number(tier.ruina_gemma) || 0);
          totals.genero_gemma = (totals.genero_gemma || 0) + (Number(tier.genero_gemma) || 0);
          totals.withered_flower = (totals.withered_flower || 0) + (Number(tier.withered_flower) || 0);
        }
        for (var j = 0; j < milestones.length; j++) {
          if (milestones[j].lv === lv) {
            totals.aeonis_lapis = (totals.aeonis_lapis || 0) + (Number(milestones[j].aeonis_lapis) || 0);
            totals.architect_ring = (totals.architect_ring || 0) + (Number(milestones[j].architect_ring) || 0);
          }
        }
      }
    }

    var daily = { ruina_lapis: 0, ruina_gemma: 0, genero_gemma: 0 };
    var activeSourceNames = [];
    sources.forEach(function (src) {
      var isOn = typeof enabledSources[src.id] === "boolean" ? enabledSources[src.id] : Boolean(src.defaultOn);
      if (isOn) {
        activeSourceNames.push(src.name);
        if (src.daily) {
          daily.ruina_lapis += Number(src.daily.ruina_lapis) || 0;
          daily.ruina_gemma += Number(src.daily.ruina_gemma) || 0;
          daily.genero_gemma += Number(src.daily.genero_gemma) || 0;
        }
      }
    });

    var gatedKeys = ["ruina_lapis", "ruina_gemma", "genero_gemma"];
    var breakdown = [];
    var hasBlocked = false;
    var daySum = 0;

    gatedKeys.forEach(function (key) {
      var mat = materials.find(function (m) { return m.id === key; }) || { id: key, name: key, colorKey: key };
      var needed = totals[key] || 0;
      var perDay = daily[key] || 0;
      var days = 0;
      var blocked = false;
      if (needed > 0) {
        if (perDay > 0) {
          days = Math.ceil(needed / perDay);
          daySum += days;
        } else {
          days = null;
          blocked = true;
          hasBlocked = true;
        }
      }
      breakdown.push({
        id: key,
        name: mat.name,
        colorKey: mat.colorKey || key,
        needed: needed,
        daily: perDay,
        days: days,
        blocked: blocked,
        pct: 0
      });
    });

    var totalDays = validRange ? (hasBlocked ? null : daySum) : 0;
    if (totalDays && totalDays > 0) {
      breakdown.forEach(function (b) {
        if (!b.blocked && b.days > 0) {
          b.pct = (b.days / totalDays) * 100;
        }
      });
    }

    return {
      minLv: minLv,
      maxLv: maxLv,
      fromLv: fromLv,
      toLv: toLv,
      levelDiff: validRange ? (toLv - fromLv) : 0,
      validRange: validRange,
      totals: totals,
      daily: daily,
      activeSourceNames: activeSourceNames,
      breakdown: breakdown,
      hasBlocked: hasBlocked,
      totalDays: totalDays
    };
  }

  function buildEtaHeroHtml(sum) {
    var valueText, unitText, subText;
    if (!sum.validRange) {
      valueText = "—";
      unitText = "구간 확인";
      subText = "목표 레벨을 현재 레벨보다 높게 설정하세요";
    } else if (sum.hasBlocked) {
      valueText = "획득처 부족";
      unitText = "수급 필요";
      subText = "필요 재료를 얻는 획득처를 1개 이상 선택하세요";
    } else {
      valueText = fmtNum(sum.totalDays) + "일";
      unitText = sum.totalDays >= 365 ? ("약 " + fmtDec(sum.totalDays / 365, 1) + "년") : "예상 소요일";
      subText = "Lv " + sum.fromLv + " → Lv " + sum.toLv + " (" + sum.levelDiff + "레벨 상승)" + (sum.fromLv === 0 ? " · 0→1 퀘스트 개방(재료 0)" : "");
    }

    return (
      '<div class="calc-hero-top">' +
        '<div class="calc-hero-badge-wrap">' +
          '<span class="calc-hero-eyebrow">총 예상 소요일</span>' +
          '<strong class="calc-hero-ground">' + esc(subText) + "</strong>" +
        "</div>" +
        '<div class="calc-hero-metric buff-hero-metric">' +
          '<span class="calc-hero-value' + (sum.hasBlocked ? " is-warn" : "") + '">' + esc(valueText) + "</span>" +
          '<span class="calc-hero-unit">' + esc(unitText) + "</span>" +
        "</div>" +
      "</div>" +
      '<div class="buff-facts-row">' +
        '<span class="buff-fact-pill"><em>라피스/일</em><b>' + fmtNum(sum.daily.ruina_lapis) + "</b></span>" +
        '<span class="buff-fact-pill"><em>루이나 젬마/일</em><b>' + fmtNum(sum.daily.ruina_gemma) + "</b></span>" +
        '<span class="buff-fact-pill"><em>제네로 젬마/일</em><b>' + fmtNum(sum.daily.genero_gemma) + "</b></span>" +
      "</div>"
    );
  }

  function buildEtaSplitBarHtml(sum) {
    if (!sum.validRange) {
      return '<p class="meta-hint">유효한 레벨 구간을 선택하면 소요일 비중이 표시됩니다.</p>';
    }
    var segsHtml = "";
    if (!sum.hasBlocked && sum.totalDays > 0) {
      segsHtml = sum.breakdown.map(function (b) {
        if (!b.days || b.days <= 0) return "";
        return (
          '<div class="eta-split-seg is-' + esc(b.colorKey) + '" style="width:' + b.pct.toFixed(2) + '%"' +
            ' title="' + esc(b.name + ": " + fmtNum(b.days) + "일 (" + b.pct.toFixed(1) + "%)") + '">' +
          "</div>"
        );
      }).join("");
    }
    var legendHtml = sum.breakdown.map(function (b) {
      var detailText;
      if (b.needed <= 0) {
        detailText = "필요 없음 (0일)";
      } else if (b.blocked) {
        detailText = fmtNum(b.needed) + "개 · 일일 수급 없음";
      } else {
        detailText = fmtNum(b.needed) + "개 ÷ 하루 " + fmtNum(b.daily) + "개 = " + fmtNum(b.days) + "일 (" + b.pct.toFixed(1) + "%)";
      }
      return (
        '<div class="eta-legend-row' + (b.blocked ? " is-blocked" : "") + '">' +
          '<span class="eta-legend-dot is-' + esc(b.colorKey) + '"></span>' +
          '<strong>' + esc(b.name) + "</strong>" +
          '<span class="eta-legend-val">' + esc(detailText) + "</span>" +
        "</div>"
      );
    }).join("");

    return (
      '<div class="eta-split-bar" role="img" aria-label="에타 재료별 소요일 비중">' +
        (segsHtml || '<div class="eta-split-empty"></div>') +
      "</div>" +
      '<div class="eta-split-legend">' + legendHtml + "</div>"
    );
  }

  function buildEtaMaterialsBodyHtml(sum) {
    var materials = Array.isArray((getData().eta || {}).materials) ? getData().eta.materials : [];
    return materials.map(function (m) {
      var qty = sum.totals[m.id] || 0;
      return (
        '<tr class="' + (qty <= 0 ? "is-zero" : "") + '">' +
          "<td>" +
            '<div class="eta-mat-cell">' +
              renderIcon(m.iconKey, m.fallbackBadge, "eta-mat-icon") +
              "<div><strong>" + esc(m.name) + '</strong><div class="calc-step-note">' + esc(m.levelNote || "") + "</div></div>" +
            "</div>" +
          "</td>" +
          '<td class="num"><strong>' + fmtNum(qty) + "개</strong></td>" +
        "</tr>"
      );
    }).join("");
  }

  function renderEta(ws) {
    var d = getData().eta || {};
    var quickGoals = Array.isArray(d.quickGoals) ? d.quickGoals : [21, 41, 61, 81, 91, 100];
    var sources = Array.isArray(d.sources) ? d.sources : [];
    var st = getSlice("eta", DEFAULT_ETA);
    var sum = calculateEta();

    var chipsHtml = quickGoals.map(function (lv) {
      var active = sum.toLv === lv;
      return (
        '<button type="button" class="buff-base-chip' + (active ? " is-active" : "") + '"' +
          ' data-pa-action="eta-quick-goal" data-lv="' + lv + '" aria-pressed="' + String(active) + '">' +
          "Lv " + lv +
        "</button>"
      );
    }).join("");

    var sourcesHtml = sources.map(function (src) {
      var isOn = typeof st.sources[src.id] === "boolean" ? st.sources[src.id] : Boolean(src.defaultOn);
      var badges = [];
      if (src.daily && src.daily.ruina_lapis) badges.push("라피스 +" + src.daily.ruina_lapis);
      if (src.daily && src.daily.ruina_gemma) badges.push("루젬 +" + src.daily.ruina_gemma);
      if (src.daily && src.daily.genero_gemma) badges.push("제젬 +" + src.daily.genero_gemma);
      return (
        '<label class="pa-source-card' + (isOn ? " is-active" : "") + '" data-eta-source-card="' + esc(src.id) + '">' +
          '<input type="checkbox" class="buff-card-check" data-pa-check="eta-source" data-source-id="' + esc(src.id) + '"' + (isOn ? " checked" : "") + " />" +
          '<div class="pa-source-body">' +
            '<strong>' + esc(src.name) + "</strong>" +
            '<span class="pa-source-badges">' + esc(badges.join(" · ")) + "</span>" +
          "</div>" +
        "</label>"
      );
    }).join("");

    ws.innerHTML =
      '<div class="calc-shell" data-phase-a-mode="eta">' +
        '<section class="calc-top-bar buff-top-bar">' +
          '<div class="calc-top-row">' +
            '<div class="calc-top-title">' +
              '<span class="calc-eyebrow">Lv 1~100 누적 재료 · 일일 획득처별 소요일</span>' +
              "<h2>에타 계산기</h2>" +
            "</div>" +
            '<div class="calc-top-controls">' +
              '<button type="button" class="btn btn-sm btn-ghost" data-pa-action="reset-mode">현재 탭 초기화</button>' +
            "</div>" +
          "</div>" +
        "</section>" +

        '<div class="calc-hub-layout">' +
          '<div class="calc-inputs-col">' +
            '<section class="calc-step-card">' +
              '<div class="calc-step-head">' +
                '<div class="calc-step-title"><span class="calc-step-no">1</span><h3>레벨 구간 설정</h3></div>' +
                '<span class="meta-hint" id="etaRangeHint">' + (sum.validRange ? ("Lv " + sum.fromLv + " → Lv " + sum.toLv + " · " + sum.levelDiff + "레벨 상승" + (sum.fromLv === 0 ? " (0→1은 퀘스트 개방·재료 0)" : "")) : "목표 레벨 확인 필요") + "</span>" +
              "</div>" +
              '<div class="pa-form-grid pa-eta-lv-grid">' +
                '<label class="pa-field">' +
                  "<span>현재 레벨 (0=미개방 ~ 100)</span>" +
                  '<input type="number" min="0" max="100" step="1" class="text-input calc-num-input" data-pa-input="eta-fromLv" value="' + sum.fromLv + '" />' +
                "</label>" +
                '<label class="pa-field">' +
                  "<span>목표 레벨 (1~100)</span>" +
                  '<input type="number" min="1" max="100" step="1" class="text-input calc-num-input" data-pa-input="eta-toLv" value="' + sum.toLv + '" />' +
                "</label>" +
              "</div>" +
              '<div class="pa-quick-chips">' +
                '<span class="calc-preset-label">퀵 목표</span>' +
                '<div class="buff-base-chips">' + chipsHtml + "</div>" +
              "</div>" +
            "</section>" +

            '<section class="calc-step-card">' +
              '<div class="calc-step-head">' +
                '<div class="calc-step-title"><span class="calc-step-no">2</span><h3>일일 획득처 토글</h3></div>' +
                '<span class="meta-hint">활성 획득처 기준 일일 수급량 합산</span>' +
              "</div>" +
              '<div class="pa-source-grid">' + sourcesHtml + "</div>" +
            "</section>" +
          "</div>" +

          '<aside class="calc-result-col">' +
            '<section class="calc-hero-card buff-hero-card" id="etaHeroCard">' +
              buildEtaHeroHtml(sum) +
            "</section>" +

            '<section class="calc-step-card">' +
              '<div class="calc-step-head">' +
                '<div class="calc-step-title"><span class="calc-step-no">%</span><h3>소요일 구간 비중</h3></div>' +
              "</div>" +
              '<div id="etaSplitBar">' + buildEtaSplitBarHtml(sum) + "</div>" +
            "</section>" +

            '<section class="calc-step-card">' +
              '<div class="calc-step-head">' +
                '<div class="calc-step-title"><span class="calc-step-no">∑</span><h3>누적 필요 재료 (7종)</h3></div>' +
              "</div>" +
              '<table class="calc-steps-table eta-materials-table">' +
                '<tbody id="etaMaterialsBody">' + buildEtaMaterialsBodyHtml(sum) + "</tbody>" +
              "</table>" +
            "</section>" +

            '<details class="calc-formula-details">' +
              "<summary>에타 재료 · 소요일 공식 안내 (CALC_FORMULAS.md)</summary>" +
              '<div class="calc-formula-body">' +
                "<p><strong>구간 소요일</strong> = 올림(누적 필요 재료 ÷ 활성 획득처 일일 합계)</p>" +
                "<p><strong>총 소요일</strong> = 루이나 라피스 + 루이나 젬마 + 제네로 젬마 소요일 합</p>" +
                "<p><strong>Lv 1→100 합계:</strong> 경험의 정수 23,000 · 라피스 960 · 루이나 젬마 500 · 제네로 젬마 1,960 · 에오니스 15 · 시든 꽃 760 · 설계자의 반지 1</p>" +
                "<p>상수 수정: <code>data/calc-phase-a.json → eta</code> 편집 후 <code>python3 scripts/sync_data_js.py</code> 실행</p>" +
              "</div>" +
            "</details>" +
          "</aside>" +
        "</div>" +
      "</div>";
  }

  /* ==========================================================================
   * 3. #6 무기 강화 대미지 계산기 (Weapon Enhancement Damage Calculator)
   * ========================================================================== */

  var ATTACK_TYPE_TO_GROUP = {
    "찌르기": "stab",
    "물복": "phys_hybrid",
    "베기": "hack",
    "마공": "matk",
    "마검": "magic_hack",
    "마방": "mr"
  };

  function getWeaponItems() {
    return (Array.isArray(_items) ? _items : []).filter(function (it) {
      return it && it.slot === "무기" && !it.isSubWeapon && it.optionSlot !== "손목";
    });
  }

  function applyWeaponItemStats(wpnState, item, group) {
    if (!item || !group) return;
    var base = item.baseStats || {};
    var max = item.maxStats || base;
    var isHybrid = group.id === "phys_hybrid" || group.id === "magic_hack";
    var src1 = wpnState.useMaxStats ? max : base;
    var src2 = (wpnState.useMaxStats && isHybrid) ? max : base;
    wpnState.stat1 = Math.max(0, Math.round(Number(src1[group.stat1Key]) || 0));
    wpnState.stat2 = Math.max(0, Math.round(Number(src2[group.stat2Key]) || 0));
  }

  function calculateWeapon(overrideCalc) {
    var d = getData().weapon || {};
    var scaleDivisor = Number(d.scaleDivisor) || 10;
    var groups = Array.isArray(d.groups) && d.groups.length ? d.groups : [
      { id: "mr", label: "마법방어", weapons: "로드 · 핸드벨 · 마법검 · 해머", stat1Key: "마법방어", stat1Label: "마법방어", weight1: 7.7, stat2Key: "마법공격", stat2Label: "마법공격", weight2: 0.7 }
    ];
    var fixedLevels = Array.isArray(d.fixedLevels) ? d.fixedLevels : [];
    var gradeMeta = Array.isArray(d.gradeMeta) ? d.gradeMeta : [];
    var bandedLevels = d.bandedLevels || {};

    var st = getSlice("weapon", DEFAULT_WEAPON, overrideCalc);
    var group = groups.find(function (g) { return g.id === st.groupKey; }) || groups[0];
    var level = Math.min(15, Math.max(0, Math.round(Number(st.level) || 0)));
    var stat1 = Math.max(0, Math.round(Number(st.stat1) || 0));
    var stat2 = Math.max(0, Math.round(Number(st.stat2) || 0));
    var weightedStat = (stat1 * Number(group.weight1)) + (stat2 * Number(group.weight2));

    function dmgForConst(c) {
      return Math.floor((weightedStat * c) / scaleDivisor);
    }

    var myDamageRaw = st.myDamage;
    var hasMyDamage = myDamageRaw !== "" && myDamageRaw !== null && myDamageRaw !== undefined && Number(myDamageRaw) > 0;
    var myDamage = hasMyDamage ? Math.round(Number(myDamageRaw)) : null;

    if (level <= 11) {
      var fixedObj = fixedLevels.find(function (x) { return Number(x.level) === level; }) || { level: level, constant: 0 };
      var fixedConst = Number(fixedObj.constant) || 0;
      return {
        group: group,
        level: level,
        stat1: stat1,
        stat2: stat2,
        scaleDivisor: scaleDivisor,
        weightedStat: weightedStat,
        isBanded: false,
        fixedConst: fixedConst,
        fixedDamage: dmgForConst(fixedConst),
        grades: [],
        overallMin: dmgForConst(fixedConst),
        overallMax: dmgForConst(fixedConst),
        expectedConst: fixedConst,
        expectedDamage: dmgForConst(fixedConst),
        myDamage: myDamage,
        myMatch: null
      };
    }

    var lvMap = bandedLevels[String(level)] || {};
    var rows = gradeMeta.map(function (gm) {
      var rng = Array.isArray(lvMap[gm.key]) ? lvMap[gm.key] : [0, 0];
      var minConst = Number(rng[0]) || 0;
      var maxConst = Number(rng[1]) || 0;
      return {
        key: gm.key,
        label: gm.label,
        prob: Number(gm.prob) || 0,
        colorClass: gm.colorClass || "",
        minConst: minConst,
        maxConst: maxConst,
        minDmg: dmgForConst(minConst),
        maxDmg: dmgForConst(maxConst)
      };
    });

    var overallMin = rows.length ? rows[0].minDmg : 0;
    var overallMax = rows.length ? rows[rows.length - 1].maxDmg : 0;
    var expectedConst = 0;
    rows.forEach(function (r) {
      expectedConst += (r.prob / 100) * ((r.minConst + r.maxConst) / 2);
    });
    var expectedDamage = dmgForConst(expectedConst);

    var myMatch = null;
    if (hasMyDamage && weightedStat > 0 && rows.length) {
      var impliedConst = (myDamage * scaleDivisor) / weightedStat;
      if (myDamage < overallMin) {
        myMatch = {
          status: "below",
          label: "구간 미만",
          gradeKey: null,
          impliedConst: impliedConst,
          overallPct: 0,
          gradePct: 0
        };
      } else if (myDamage > overallMax) {
        myMatch = {
          status: "above",
          label: "구간 초과",
          gradeKey: null,
          impliedConst: impliedConst,
          overallPct: 100,
          gradePct: 100
        };
      } else {
        var matched = null;
        for (var i = 0; i < rows.length; i++) {
          if (myDamage >= rows[i].minDmg && myDamage <= rows[i].maxDmg) {
            matched = rows[i];
            break;
          }
        }
        if (!matched) {
          // Integer gap between consecutive grade bands: pick nearest constant boundary
          for (var gIdx = 0; gIdx < rows.length - 1; gIdx++) {
            if (myDamage > rows[gIdx].maxDmg && myDamage < rows[gIdx + 1].minDmg) {
              var dLow = Math.abs(impliedConst - rows[gIdx].maxConst);
              var dHigh = Math.abs(rows[gIdx + 1].minConst - impliedConst);
              matched = dLow <= dHigh ? rows[gIdx] : rows[gIdx + 1];
              break;
            }
          }
        }
        if (matched) {
          var overallSpan = overallMax - overallMin;
          var overallPct = overallSpan > 0 ? Math.min(100, Math.max(0, ((myDamage - overallMin) / overallSpan) * 100)) : 100;
          var gradeSpan = matched.maxDmg - matched.minDmg;
          var gradePct = gradeSpan > 0 ? Math.min(100, Math.max(0, ((myDamage - matched.minDmg) / gradeSpan) * 100)) : 100;
          myMatch = {
            status: "matched",
            label: matched.label,
            gradeKey: matched.key,
            colorClass: matched.colorClass,
            prob: matched.prob,
            impliedConst: impliedConst,
            overallPct: overallPct,
            gradePct: gradePct
          };
        }
      }
    }

    return {
      group: group,
      level: level,
      stat1: stat1,
      stat2: stat2,
      scaleDivisor: scaleDivisor,
      weightedStat: weightedStat,
      isBanded: true,
      fixedConst: null,
      fixedDamage: null,
      grades: rows,
      overallMin: overallMin,
      overallMax: overallMax,
      expectedConst: expectedConst,
      expectedDamage: expectedDamage,
      myDamage: myDamage,
      myMatch: myMatch
    };
  }

  function buildWeaponHeroHtml(sum) {
    var hasStat = sum.weightedStat > 0;
    if (!sum.isBanded) {
      return (
        '<div class="calc-hero-top">' +
          '<div class="calc-hero-badge-wrap">' +
            '<span class="calc-hero-eyebrow">+' + sum.level + " " + esc(sum.group.label) + " 확정 추가 대미지</span>" +
            '<strong class="calc-hero-ground">단일 고정 상수 ' + fmtNum(sum.fixedConst) + " 적용</strong>" +
          "</div>" +
          '<div class="calc-hero-metric buff-hero-metric">' +
            '<span class="calc-hero-value">' + (hasStat ? fmtNum(sum.fixedDamage) : "—") + "</span>" +
            '<span class="calc-hero-unit">' + (hasStat ? "추가 대미지" : "스탯 입력 대기") + "</span>" +
          "</div>" +
        "</div>" +
        '<div class="buff-facts-row">' +
          '<span class="buff-fact-pill"><em>가중 스탯 합</em><b>' + fmtDec(sum.weightedStat, 1) + "</b></span>" +
          '<span class="buff-fact-pill is-accent"><em>강화 상수</em><b>' + fmtNum(sum.fixedConst) + "</b></span>" +
          '<span class="buff-fact-pill"><em>계수</em><b>×' + fmtWeight(sum.group.weight1) + " / ×" + fmtWeight(sum.group.weight2) + "</b></span>" +
        "</div>"
      );
    }

    return (
      '<div class="calc-hero-top">' +
        '<div class="calc-hero-badge-wrap">' +
          '<span class="calc-hero-eyebrow">+' + sum.level + " " + esc(sum.group.label) + " 추가 대미지 구간</span>" +
          '<strong class="calc-hero-ground">' + (hasStat ? ("최하 ~ 최상 (" + fmtNum(sum.overallMin) + " ~ " + fmtNum(sum.overallMax) + ")") : "무기 스탯을 입력하세요") + "</strong>" +
        "</div>" +
        '<div class="calc-hero-metric buff-hero-metric">' +
          '<span class="calc-hero-value">' + (hasStat ? fmtNum(sum.expectedDamage) : "—") + "</span>" +
          '<span class="calc-hero-unit">' + (hasStat ? "확률 가중 기댓값" : "입력 대기") + "</span>" +
        "</div>" +
      "</div>" +
      '<div class="buff-facts-row">' +
        '<span class="buff-fact-pill"><em>가중 스탯 합</em><b>' + fmtDec(sum.weightedStat, 1) + "</b></span>" +
        '<span class="buff-fact-pill is-accent"><em>기대 상수</em><b>' + fmtDec(sum.expectedConst, 1) + "</b></span>" +
        '<span class="buff-fact-pill"><em>최대치</em><b>' + (hasStat ? fmtNum(sum.overallMax) : "—") + "</b></span>" +
      "</div>"
    );
  }

  function buildWeaponGradeBarHtml(sum) {
    if (!sum.isBanded) {
      return '<p class="meta-hint">+' + sum.level + ' 단계는 5등급 랜덤 구간이 없는 확정 상수(' + fmtNum(sum.fixedConst) + ') 구간입니다. +12 이상을 선택하면 공식 확률 바가 표시됩니다.</p>';
    }
    var segs = sum.grades.map(function (g) {
      return (
        '<div class="weapon-grade-seg ' + esc(g.colorClass) + '" style="width:' + g.prob + '%"' +
          ' title="' + esc(g.label + " (" + g.prob + "%): " + g.minConst + "~" + g.maxConst) + '">' +
          (g.prob >= 10 ? ("<span>" + esc(g.label) + " " + g.prob + "%</span>") : "") +
        "</div>"
      );
    }).join("");

    var pinHtml = "";
    if (sum.myMatch && sum.myMatch.status === "matched") {
      // Position pin inside the matching probability segment using gradePct
      var leftPct = 0;
      for (var i = 0; i < sum.grades.length; i++) {
        var gr = sum.grades[i];
        if (gr.key === sum.myMatch.gradeKey) {
          leftPct += (sum.myMatch.gradePct / 100) * gr.prob;
          break;
        }
        leftPct += gr.prob;
      }
      pinHtml = '<div class="weapon-grade-pin" style="left:' + leftPct.toFixed(2) + '%" title="내 추가 대미지 위치"></div>';
    }

    var legend = sum.grades.map(function (g) {
      return (
        '<span class="weapon-legend-item">' +
          '<span class="weapon-grade-dot ' + esc(g.colorClass) + '"></span>' +
          esc(g.label) + " <b>" + g.prob + "%</b>" +
        "</span>"
      );
    }).join("");

    return (
      '<div class="weapon-grade-bar-wrap">' +
        '<div class="weapon-grade-bar">' + segs + "</div>" +
        pinHtml +
      "</div>" +
      '<div class="weapon-grade-legend">' + legend + "</div>"
    );
  }

  function buildWeaponMyMatchHtml(sum) {
    if (!sum.isBanded) return "";
    if (!sum.myDamage) {
      return '<div class="weapon-my-match is-empty">내 추가 대미지를 입력하면 해당 등급과 구간 내 위치(%)를 판정합니다.</div>';
    }
    if (sum.weightedStat <= 0) {
      return '<div class="weapon-my-match is-empty">무기 주·부 스탯을 먼저 입력하세요.</div>';
    }
    var m = sum.myMatch;
    if (!m) return "";
    if (m.status === "below") {
      return '<div class="weapon-my-match is-warn"><strong>구간 미만</strong> · 입력값 ' + fmtNum(sum.myDamage) + " (추정 상수 " + fmtDec(m.impliedConst, 1) + ") — 최소 " + fmtNum(sum.overallMin) + "보다 낮습니다.</div>";
    }
    if (m.status === "above") {
      return '<div class="weapon-my-match is-warn"><strong>구간 초과</strong> · 입력값 ' + fmtNum(sum.myDamage) + " (추정 상수 " + fmtDec(m.impliedConst, 1) + ") — 최대 " + fmtNum(sum.overallMax) + "보다 높습니다. 무기 스탯/계열을 확인하세요.</div>";
    }
    return (
      '<div class="weapon-my-match is-matched">' +
        '<span class="weapon-grade-dot ' + esc(m.colorClass) + '"></span>' +
        '<div><strong>' + esc(m.label) + " 등급 (" + m.prob + "%)</strong>" +
        "<div>내 값 " + fmtNum(sum.myDamage) + " · 등급 내 상위 <b>" + fmtDec(100 - m.gradePct, 1) + "%</b> (구간 위치 " + fmtDec(m.gradePct, 1) + "%) · 추정 상수 " + fmtDec(m.impliedConst, 1) + "</div></div>" +
      "</div>"
    );
  }

  function buildWeaponGradesBodyHtml(sum) {
    if (!sum.isBanded) {
      return (
        "<tr>" +
          "<td><strong>+" + sum.level + " 고정</strong></td>" +
          '<td class="num">100%</td>' +
          '<td class="num">' + fmtNum(sum.fixedConst) + "</td>" +
          '<td class="num"><strong>' + (sum.weightedStat > 0 ? fmtNum(sum.fixedDamage) : "—") + "</strong></td>" +
        "</tr>"
      );
    }
    var matchedKey = sum.myMatch && sum.myMatch.status === "matched" ? sum.myMatch.gradeKey : null;
    return sum.grades.map(function (g) {
      var isMatched = matchedKey === g.key;
      return (
        '<tr class="weapon-grade-row' + (isMatched ? " is-matched" : "") + '">' +
          '<td><span class="weapon-grade-cell"><span class="weapon-grade-dot ' + esc(g.colorClass) + '"></span><strong>' + esc(g.label) + "</strong>" + (isMatched ? '<i class="pa-match-tag">내 무기</i>' : "") + "</span></td>" +
          '<td class="num">' + g.prob + "%</td>" +
          '<td class="num">' + fmtNum(g.minConst) + "~" + fmtNum(g.maxConst) + "</td>" +
          '<td class="num"><strong>' + (sum.weightedStat > 0 ? (fmtNum(g.minDmg) + " ~ " + fmtNum(g.maxDmg)) : "—") + "</strong></td>" +
        "</tr>"
      );
    }).join("");
  }

  function renderWeapon(ws) {
    var d = getData().weapon || {};
    var groups = Array.isArray(d.groups) ? d.groups : [];
    var st = getSlice("weapon", DEFAULT_WEAPON);
    var sum = calculateWeapon();
    var weaponItems = getWeaponItems();

    var itemOptionsHtml = '<option value="">직접 입력 (DB 미연동)</option>' +
      weaponItems.map(function (it) {
        return '<option value="' + esc(it.id) + '"' + (st.itemId === it.id ? " selected" : "") + ">" + esc(it.name) + " (" + esc(it.tier || "") + ")</option>";
      }).join("");

    var groupBtnsHtml = groups.map(function (g) {
      var active = sum.group.id === g.id;
      return (
        '<button type="button" class="weapon-group-card' + (active ? " is-active" : "") + '"' +
          ' data-pa-action="weapon-group" data-group="' + esc(g.id) + '" aria-pressed="' + String(active) + '">' +
          '<div class="weapon-group-head"><strong>' + esc(g.label) + '</strong><span>' + esc(g.stat1Label) + " ×" + fmtWeight(g.weight1) + " / " + esc(g.stat2Label) + " ×" + fmtWeight(g.weight2) + "</span></div>" +
          '<small>' + esc(g.weapons) + "</small>" +
        "</button>"
      );
    }).join("");

    var lvBtnsHtml = "";
    for (var lv = 0; lv <= 15; lv++) {
      var activeLv = sum.level === lv;
      var banded = lv >= 12;
      lvBtnsHtml +=
        '<button type="button" class="weapon-lv-btn' + (activeLv ? " is-active" : "") + (banded ? " is-banded" : "") + '"' +
          ' data-pa-action="weapon-level" data-level="' + lv + '" aria-pressed="' + String(activeLv) + '">' +
          "+" + lv +
        "</button>";
    }

    var pickedWeapon = st.itemId ? weaponItems.find(function (it) { return it.id === st.itemId; }) : null;
    var pickedThumbHtml = "";
    if (pickedWeapon) {
      var wThumb = (global.TWCalc && typeof global.TWCalc.renderItemThumb === "function")
        ? global.TWCalc.renderItemThumb(pickedWeapon, "무기", "calc-picked-icon")
        : "";
      pickedThumbHtml =
        '<div class="calc-picked-item-pill">' +
          wThumb +
          '<strong>' + esc(pickedWeapon.name) + '</strong>' +
          (pickedWeapon.tier ? '<span class="tier-pill">' + esc(pickedWeapon.tier) + "</span>" : "") +
        "</div>";
    }

    var myDmgVal = sum.myDamage !== null ? sum.myDamage : "";

    ws.innerHTML =
      '<div class="calc-shell" data-phase-a-mode="weapon">' +
        '<section class="calc-top-bar buff-top-bar">' +
          '<div class="calc-top-row">' +
            '<div class="calc-top-title">' +
              '<span class="calc-eyebrow">6개 무기 계열 · +0~+15 추가 대미지 · 공식 5등급 구간</span>' +
              "<h2>무기 강화 대미지 계산기</h2>" +
            "</div>" +
            '<div class="calc-top-controls">' +
              '<button type="button" class="btn btn-sm btn-ghost" data-pa-action="reset-mode">현재 탭 초기화</button>' +
            "</div>" +
          "</div>" +
          '<div class="pa-weapon-db-bar">' +
            '<label class="pa-weapon-db-label" for="weaponDbSelect">장비 DB 무기 불러오기</label>' +
            '<select id="weaponDbSelect" class="select-input" data-pa-select="weapon-item">' + itemOptionsHtml + "</select>" +
            '<label class="pa-check-row pa-inline-check">' +
              '<input type="checkbox" data-pa-check="weapon-useMax"' + (st.useMaxStats ? " checked" : "") + " />" +
              "<span>한계작 스탯</span>" +
            "</label>" +
            pickedThumbHtml +
          "</div>" +
        "</section>" +

        '<div class="calc-hub-layout">' +
          '<div class="calc-inputs-col">' +
            '<section class="calc-step-card">' +
              '<div class="calc-step-head">' +
                '<div class="calc-step-title"><span class="calc-step-no">1</span><h3>무기 계열 선택</h3></div>' +
                '<span class="meta-hint">주·부 스탯 가중 계수 자동 적용</span>' +
              "</div>" +
              '<div class="weapon-group-grid">' + groupBtnsHtml + "</div>" +
            "</section>" +

            '<section class="calc-step-card">' +
              '<div class="calc-step-head">' +
                '<div class="calc-step-title"><span class="calc-step-no">2</span><h3>강화 단계 (+0 ~ +15)</h3></div>' +
                '<span class="meta-hint">+12~+15는 5등급 랜덤 구간 적용</span>' +
              "</div>" +
              '<div class="weapon-lv-grid">' + lvBtnsHtml + "</div>" +
            "</section>" +

            '<section class="calc-step-card">' +
              '<div class="calc-step-head">' +
                '<div class="calc-step-title"><span class="calc-step-no">3</span><h3>무기 순수 스탯 · 내 추가 대미지</h3></div>' +
                '<span class="meta-hint">어빌리티 제외, 무기 기본/인챈트 스탯 기준</span>' +
              "</div>" +
              '<div class="pa-form-grid">' +
                '<label class="pa-field">' +
                  '<span>' + esc(sum.group.stat1Label) + " (×" + fmtWeight(sum.group.weight1) + ")</span>" +
                  '<input type="number" min="0" step="1" class="text-input calc-num-input" data-pa-input="weapon-stat1" value="' + sum.stat1 + '" />' +
                "</label>" +
                '<label class="pa-field">' +
                  '<span>' + esc(sum.group.stat2Label) + " (×" + fmtWeight(sum.group.weight2) + ")</span>" +
                  '<input type="number" min="0" step="1" class="text-input calc-num-input" data-pa-input="weapon-stat2" value="' + sum.stat2 + '" />' +
                "</label>" +
                '<label class="pa-field">' +
                  "<span>내 추가 대미지 (선택 · 등급 판정)</span>" +
                  '<input type="number" min="0" step="100" class="text-input calc-num-input" data-pa-input="weapon-myDamage" value="' + myDmgVal + '" placeholder="예: 1227800"' + (sum.isBanded ? "" : " disabled") + " />" +
                "</label>" +
              "</div>" +
            "</section>" +
          "</div>" +

          '<aside class="calc-result-col">' +
            '<section class="calc-hero-card buff-hero-card" id="weaponHeroCard">' +
              buildWeaponHeroHtml(sum) +
            "</section>" +

            '<section class="calc-step-card">' +
              '<div class="calc-step-head">' +
                '<div class="calc-step-title"><span class="calc-step-no">%</span><h3>5등급 확률 바</h3></div>' +
                '<span class="meta-hint">최하 5% · 하 38% · 중 45% · 상 10% · 최상 2%</span>' +
              "</div>" +
              '<div id="weaponGradeBar">' + buildWeaponGradeBarHtml(sum) + "</div>" +
              '<div id="weaponMyMatchCard">' + buildWeaponMyMatchHtml(sum) + "</div>" +
            "</section>" +

            '<section class="calc-step-card">' +
              '<div class="calc-step-head">' +
                '<div class="calc-step-title"><span class="calc-step-no">∑</span><h3>등급별 추가 대미지 구간</h3></div>' +
              "</div>" +
              '<table class="calc-steps-table weapon-grades-table">' +
                '<thead><tr><th>등급</th><th class="num">확률</th><th class="num">상수</th><th class="num">추가 대미지</th></tr></thead>' +
                '<tbody id="weaponGradesBody">' + buildWeaponGradesBodyHtml(sum) + "</tbody>" +
              "</table>" +
            "</section>" +

            '<details class="calc-formula-details">' +
              "<summary>무기 강화 대미지 공식 안내 (CALC_FORMULAS.md)</summary>" +
              '<div class="calc-formula-body">' +
                "<p><strong>가중 스탯 합</strong> = (주 스탯 × 주 계수) + (부 스탯 × 부 계수)</p>" +
                "<p><strong>추가 대미지(상수 C)</strong> = 내림(가중 스탯 합 × C ÷ " + sum.scaleDivisor + ")</p>" +
                "<p><strong>+12~+15 상수:</strong> 공식 확률표 기반 5등급 랜덤 구간 (최하 5% / 하 38% / 중 45% / 상 10% / 최상 2%)</p>" +
                "<p>상수 수정: <code>data/calc-phase-a.json → weapon</code> 편집 후 <code>python3 scripts/sync_data_js.py</code> 실행</p>" +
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
    if (mode === "inherit") {
      var ih = calculateInherit();
      var hero = $("inheritHeroCard");
      if (hero) hero.innerHTML = buildInheritHeroHtml(ih);
      var steps = buildInheritStepsHtml(ih);
      var sb = $("inheritStepsBody");
      var sf = $("inheritStepsFoot");
      if (sb) sb.innerHTML = steps.body;
      if (sf) sf.innerHTML = steps.foot;
      var warn = $("inheritEclipseWarn");
      if (warn) {
        warn.innerHTML = ih.needsFusionMaxWarning
          ? '<div class="pa-warn-banner"><strong>주의:</strong> 이클립스 이상 장비는 합성 횟수가 MAX인 상태에서만 상속할 수 있습니다.</div>'
          : '<div class="pa-ok-banner">합성 횟수 MAX 조건이 확인되었습니다. 각 스탯은 70% 내림 적용됩니다.</div>';
      }
      return;
    }

    if (mode === "eta") {
      var et = calculateEta();
      var hint = $("etaRangeHint");
      if (hint) hint.textContent = et.validRange ? ("Lv " + et.fromLv + " → Lv " + et.toLv + " · " + et.levelDiff + "레벨 상승" + (et.fromLv === 0 ? " (0→1은 퀘스트 개방·재료 0)" : "")) : "목표 레벨 확인 필요";
      var eh = $("etaHeroCard");
      if (eh) eh.innerHTML = buildEtaHeroHtml(et);
      var bar = $("etaSplitBar");
      if (bar) bar.innerHTML = buildEtaSplitBarHtml(et);
      var mb = $("etaMaterialsBody");
      if (mb) mb.innerHTML = buildEtaMaterialsBodyHtml(et);
      return;
    }

    if (mode === "weapon") {
      var wp = calculateWeapon();
      var wh = $("weaponHeroCard");
      if (wh) wh.innerHTML = buildWeaponHeroHtml(wp);
      var gb = $("weaponGradeBar");
      if (gb) gb.innerHTML = buildWeaponGradeBarHtml(wp);
      var mc = $("weaponMyMatchCard");
      if (mc) mc.innerHTML = buildWeaponMyMatchHtml(wp);
      var tb = $("weaponGradesBody");
      if (tb) tb.innerHTML = buildWeaponGradesBodyHtml(wp);
    }
  }

  function render(mode, containerEl) {
    var ws = containerEl || $("calcWorkspace");
    if (!ws) return;
    if (mode === "inherit") renderInherit(ws);
    else if (mode === "eta") renderEta(ws);
    else if (mode === "weapon") renderWeapon(ws);
  }

  function getActiveMode(ws) {
    var root = ws && ws.querySelector("[data-phase-a-mode]");
    return root ? root.getAttribute("data-phase-a-mode") : null;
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
      var paInput = target.dataset.paInput;
      if (!paInput) return;

      var calc = getCalcState();
      var raw = target.value;

      if (mode === "inherit" && paInput.indexOf("inherit-") === 0) {
        var inh = getSlice("inherit", DEFAULT_INHERIT, calc);
        var field = paInput.replace("inherit-", "");
        var val = raw === "" ? 0 : Number(raw);
        if (!Number.isFinite(val)) return;
        if (field === "incCount") {
          var maxInc = Number((getData().inherit || {}).maxIncCount) || 60;
          inh.incCount = Math.min(maxInc, Math.max(0, Math.round(val)));
        } else {
          inh[field] = Math.max(0, Math.round(val));
        }
        saveCalcState(calc);
        updateLiveResults("inherit");
        return;
      }

      if (mode === "eta" && paInput.indexOf("eta-") === 0) {
        var eta = getSlice("eta", DEFAULT_ETA, calc);
        var eField = paInput.replace("eta-", "");
        var eMin = eField === "fromLv" ? 0 : 1;
        var eVal = raw === "" ? eMin : Number(raw);
        if (!Number.isFinite(eVal)) return;
        eta[eField] = Math.min(100, Math.max(eMin, Math.round(eVal)));
        saveCalcState(calc);
        updateLiveResults("eta");
        return;
      }

      if (mode === "weapon" && paInput.indexOf("weapon-") === 0) {
        var wpn = getSlice("weapon", DEFAULT_WEAPON, calc);
        var wField = paInput.replace("weapon-", "");
        if (wField === "myDamage") {
          if (raw === "") {
            wpn.myDamage = "";
          } else {
            var dVal = Number(raw);
            if (!Number.isFinite(dVal)) return;
            wpn.myDamage = Math.max(0, Math.round(dVal));
          }
        } else {
          var wVal = raw === "" ? 0 : Number(raw);
          if (!Number.isFinite(wVal)) return;
          wpn[wField] = Math.max(0, Math.round(wVal));
          // Manual stat edit detaches DB itemId so subsequent toggles never overwrite user values
          wpn.itemId = "";
          var selEl = $("weaponDbSelect");
          if (selEl) selEl.value = "";
        }
        saveCalcState(calc);
        updateLiveResults("weapon");
      }
    });

    ws.addEventListener("change", function (e) {
      var mode = getActiveMode(ws);
      if (!mode) return;
      var target = e.target;
      var calc = getCalcState();

      if (target.dataset.paCheck === "inherit-fusionMax" && mode === "inherit") {
        var inh = getSlice("inherit", DEFAULT_INHERIT, calc);
        inh.fusionMax = Boolean(target.checked);
        saveCalcState(calc);
        updateLiveResults("inherit");
        return;
      }

      if (target.dataset.paCheck === "eta-source" && mode === "eta") {
        var srcId = target.dataset.sourceId;
        var eta = getSlice("eta", DEFAULT_ETA, calc);
        if (!eta.sources) eta.sources = cloneObj(DEFAULT_ETA.sources);
        eta.sources[srcId] = Boolean(target.checked);
        saveCalcState(calc);
        var card = ws.querySelector('[data-eta-source-card="' + srcId + '"]');
        if (card) card.classList.toggle("is-active", Boolean(target.checked));
        updateLiveResults("eta");
        return;
      }

      if (target.dataset.paSelect === "weapon-item" && mode === "weapon") {
        var wpn = getSlice("weapon", DEFAULT_WEAPON, calc);
        var pickedId = target.value || "";
        wpn.itemId = pickedId;
        if (pickedId) {
          var item = getWeaponItems().find(function (it) { return it.id === pickedId; });
          if (item && item.attackType && ATTACK_TYPE_TO_GROUP[item.attackType]) {
            wpn.groupKey = ATTACK_TYPE_TO_GROUP[item.attackType];
          }
          var grp = ((getData().weapon || {}).groups || []).find(function (g) { return g.id === wpn.groupKey; });
          if (item && grp) {
            applyWeaponItemStats(wpn, item, grp);
            _callbacks.onToast(item.name + " (" + grp.label + ") 스탯을 불러왔습니다.");
          }
        }
        saveCalcState(calc);
        render("weapon", ws);
        return;
      }

      if (target.dataset.paCheck === "weapon-useMax" && mode === "weapon") {
        var wp2 = getSlice("weapon", DEFAULT_WEAPON, calc);
        wp2.useMaxStats = Boolean(target.checked);
        if (wp2.itemId) {
          var it2 = getWeaponItems().find(function (it) { return it.id === wp2.itemId; });
          var g2 = ((getData().weapon || {}).groups || []).find(function (g) { return g.id === wp2.groupKey; });
          if (it2 && g2) applyWeaponItemStats(wp2, it2, g2);
        }
        saveCalcState(calc);
        render("weapon", ws);
      }
    });

    ws.addEventListener("click", function (e) {
      var mode = getActiveMode(ws);
      if (!mode) return;
      var btn = e.target.closest("[data-pa-action]");
      if (!btn) return;
      var action = btn.dataset.paAction;
      var calc = getCalcState();

      if (action === "reset-mode") {
        if (mode === "inherit") calc.inherit = cloneObj(DEFAULT_INHERIT);
        else if (mode === "eta") calc.eta = cloneObj(DEFAULT_ETA);
        else if (mode === "weapon") calc.weapon = cloneObj(DEFAULT_WEAPON);
        saveCalcState(calc);
        render(mode, ws);
        _callbacks.onToast("현재 계산기 설정을 초기화했습니다.", "warn");
        return;
      }

      if (mode === "inherit") {
        var inh = getSlice("inherit", DEFAULT_INHERIT, calc);
        if (action === "inherit-grade") {
          inh.targetGrade = btn.dataset.grade || "normal";
          saveCalcState(calc);
          render("inherit", ws);
        } else if (action === "inherit-inc-step") {
          var maxInc = Number((getData().inherit || {}).maxIncCount) || 60;
          var delta = Number(btn.dataset.delta) || 0;
          inh.incCount = Math.min(maxInc, Math.max(0, (Number(inh.incCount) || 0) + delta));
          saveCalcState(calc);
          var inputEl = ws.querySelector('[data-pa-input="inherit-incCount"]');
          if (inputEl) inputEl.value = inh.incCount;
          updateLiveResults("inherit");
        }
        return;
      }

      if (mode === "eta" && action === "eta-quick-goal") {
        var eta = getSlice("eta", DEFAULT_ETA, calc);
        var lv = Number(btn.dataset.lv) || 100;
        eta.toLv = Math.min(100, Math.max(1, lv));
        saveCalcState(calc);
        render("eta", ws);
        return;
      }

      if (mode === "weapon") {
        var wpn = getSlice("weapon", DEFAULT_WEAPON, calc);
        if (action === "weapon-group") {
          wpn.groupKey = btn.dataset.group || "mr";
          if (wpn.itemId) {
            var itG = getWeaponItems().find(function (it) { return it.id === wpn.itemId; });
            var grpObj = ((getData().weapon || {}).groups || []).find(function (g) { return g.id === wpn.groupKey; });
            if (itG && grpObj) applyWeaponItemStats(wpn, itG, grpObj);
          }
          saveCalcState(calc);
          render("weapon", ws);
        } else if (action === "weapon-level") {
          wpn.level = Math.min(15, Math.max(0, Number(btn.dataset.level) || 0));
          saveCalcState(calc);
          render("weapon", ws);
        }
      }
    });
  }

  function setData(data) {
    if (data && typeof data === "object") {
      _data = data;
    }
  }

  function setItems(items) {
    _items = Array.isArray(items) ? items.slice() : [];
  }

  function init(config) {
    var cfg = config || {};
    if (cfg.data && typeof cfg.data === "object") _data = cfg.data;
    if (Array.isArray(cfg.items)) _items = cfg.items.slice();
    if (typeof cfg.onToast === "function") _callbacks.onToast = cfg.onToast;
    bindEvents();
  }

  global.TWCalcPhaseA = {
    init: init,
    setData: setData,
    setItems: setItems,
    render: render,
    updateLiveResults: updateLiveResults,
    calculateInherit: calculateInherit,
    calculateEta: calculateEta,
    calculateWeapon: calculateWeapon
  };
})(window);
