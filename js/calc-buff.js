/* TalesWeaver DB - Shared Experience (#4) & Rare (#5) Buff Calculator Engine
 * Build-free plain global script (window.TWCalcBuff) compatible with file:// and static hosting.
 * Formulas & buff tables are maintained in /data/calc-buffs.json and documented in /CALC_FORMULAS.md.
 */
(function (global) {
  "use strict";

  var SECTION_META = [
    { key: "mult", title: "곱해지는 배율", gridClass: "buff-top-grid" },
    { key: "offline_tick", title: "접속 종료 시에도, 버프 시간 소진되는 버프 목록", gridClass: "buff-grid" },
    { key: "online_only", title: "접속 종료 시, 버프 시간 소진 안되는 버프 목록", gridClass: "buff-grid" }
  ];

  var _buffData = null;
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

  function fmtInt(n) {
    return Math.round(Number(n) || 0).toLocaleString("ko-KR");
  }

  function fmtMult(n) {
    var v = Number(n);
    if (!Number.isFinite(v)) return "1";
    var rounded = Math.round(v * 1000) / 1000;
    if (Math.abs(rounded - Math.round(rounded)) < 1e-9) {
      return Math.round(rounded).toLocaleString("ko-KR");
    }
    return rounded.toLocaleString("ko-KR", { minimumFractionDigits: 2, maximumFractionDigits: 3 });
  }

  function fmtPct(n) {
    var v = Number(n) || 0;
    var r = Math.round(v * 100) / 100;
    return (r >= 0 ? "+" : "") + r.toLocaleString("ko-KR") + "%";
  }

  function getData() {
    if (_buffData && typeof _buffData === "object") return _buffData;
    var fb = global.TW_FALLBACK_DATA && global.TW_FALLBACK_DATA.calcBuffs;
    if (fb && typeof fb === "object") return fb;
    return { version: "2026.12", excludeGroupLabels: {}, exp: { basePresets: [], buffs: [] }, rare: { buffs: [] } };
  }

  function getModeConfig(mode) {
    var d = getData();
    return mode === "rare" ? (d.rare || { buffs: [] }) : (d.exp || { basePresets: [], buffs: [] });
  }

  function getStateKey(mode) {
    return mode === "rare" ? "rareBuff" : "expBuff";
  }

  function getCalcState() {
    if (global.TWState && global.TWState.getCalcState) {
      return global.TWState.getCalcState();
    }
    return {
      expBuff: { basePresetId: "", customBaseExp: 0, checked: {}, customRates: { helm_exp: 50, siokahn_core: 50, event_etc: 0 } },
      rareBuff: { checked: {}, customRates: { event_etc: 0 } }
    };
  }

  function saveCalcState(calc) {
    if (global.TWState && global.TWState.saveCalcState) {
      return global.TWState.saveCalcState(calc);
    }
    return calc;
  }

  function getModeState(mode, overrideCalc) {
    var calc = overrideCalc || getCalcState();
    var key = getStateKey(mode);
    if (!calc[key] || typeof calc[key] !== "object") {
      calc[key] = mode === "rare"
        ? { checked: {}, customRates: { event_etc: 0 } }
        : { basePresetId: "", customBaseExp: 0, checked: {}, customRates: { helm_exp: 50, siokahn_core: 50, event_etc: 0 } };
    }
    if (!calc[key].checked) calc[key].checked = {};
    if (!calc[key].customRates) calc[key].customRates = {};
    return calc[key];
  }

  function getEffectiveRate(buff, modeState) {
    if (buff.editable && modeState.customRates && modeState.customRates[buff.id] !== undefined) {
      var custom = Number(modeState.customRates[buff.id]);
      if (Number.isFinite(custom)) return Math.max(0, custom);
    }
    return Math.max(0, Number(buff.rate) || 0);
  }

  function renderIcon(iconKey, fallbackBadge, kind) {
    var badgeCls = kind === "mult" ? "is-pct" : "is-hit";
    var fbHtml = '<span class="calc-buff-icon-badge ' + badgeCls + '">' + esc(fallbackBadge || "+") + "</span>";
    if (global.TWCalc && typeof global.TWCalc.renderCalcIcon === "function") {
      return global.TWCalc.renderCalcIcon(iconKey, fbHtml, "buff-card-icon");
    }
    return '<span class="buff-card-icon" aria-hidden="true">' + fbHtml + "</span>";
  }

  function calculateSummary(mode, overrideCalc) {
    var safeMode = mode === "rare" ? "rare" : "exp";
    var cfg = getModeConfig(safeMode);
    var buffs = Array.isArray(cfg.buffs) ? cfg.buffs : [];
    var modeState = getModeState(safeMode, overrideCalc);
    var checked = modeState.checked || {};

    var multItems = [];
    var addItems = [];
    var activeGroups = {};
    var multProduct = 1;
    var addSumPct = 0;

    buffs.forEach(function (b) {
      if (!checked[b.id]) return;
      var rate = getEffectiveRate(b, modeState);
      if (b.excludeGroup) {
        activeGroups[b.excludeGroup] = b.id;
      }
      if (b.kind === "mult") {
        var safeFactor = rate > 0 ? rate : 1;
        multProduct *= safeFactor;
        multItems.push({ id: b.id, name: b.name, rate: safeFactor });
      } else {
        addSumPct += rate;
        addItems.push({ id: b.id, name: b.name, rate: rate });
      }
    });

    var addMultiplier = 1 + addSumPct / 100;
    var totalMultiplier = multProduct * addMultiplier;
    var checkedCount = multItems.length + addItems.length;

    var basePreset = null;
    var baseExp = 0;
    var expectedExp = 0;
    if (safeMode === "exp") {
      var presets = Array.isArray(cfg.basePresets) ? cfg.basePresets : [];
      if (modeState.basePresetId) {
        for (var i = 0; i < presets.length; i++) {
          if (presets[i].id === modeState.basePresetId) {
            basePreset = presets[i];
            break;
          }
        }
      }
      var customBase = Math.max(0, Number(modeState.customBaseExp) || 0);
      if (customBase > 0) {
        baseExp = customBase;
      } else if (basePreset && !basePreset.isCustom) {
        baseExp = Math.max(0, Number(basePreset.baseExp) || 0);
      }
      if (baseExp > 0) {
        expectedExp = Math.floor(baseExp * totalMultiplier);
      }
    }

    return {
      mode: safeMode,
      config: cfg,
      checkedCount: checkedCount,
      multItems: multItems,
      addItems: addItems,
      activeGroups: activeGroups,
      multProduct: multProduct,
      addSumPct: addSumPct,
      addMultiplier: addMultiplier,
      totalMultiplier: totalMultiplier,
      basePreset: basePreset,
      baseExp: baseExp,
      expectedExp: expectedExp
    };
  }

  function toggleBuff(mode, buffId) {
    var safeMode = mode === "rare" ? "rare" : "exp";
    var cfg = getModeConfig(safeMode);
    var buffs = Array.isArray(cfg.buffs) ? cfg.buffs : [];
    var target = null;
    for (var i = 0; i < buffs.length; i++) {
      if (buffs[i].id === buffId) {
        target = buffs[i];
        break;
      }
    }
    if (!target) return false;

    var calc = getCalcState();
    var ms = getModeState(safeMode, calc);
    var willCheck = !ms.checked[buffId];

    if (willCheck && target.excludeGroup) {
      buffs.forEach(function (other) {
        if (other.excludeGroup === target.excludeGroup && other.id !== buffId) {
          delete ms.checked[other.id];
        }
      });
    }

    if (willCheck) ms.checked[buffId] = true;
    else delete ms.checked[buffId];

    saveCalcState(calc);
    return willCheck;
  }

  function buildHeroHtml(sum) {
    var isExp = sum.mode === "exp";
    var hasBase = isExp && sum.baseExp > 0;
    var titleText = isExp
      ? (hasBase
        ? ((sum.basePreset ? esc(sum.basePreset.name) : "직접 입력") + " · 기본 경험치 <b>" + fmtInt(sum.baseExp) + "</b>")
        : "기본 획득 경험치 <b>미선택 (배율만 계산)</b>")
      : "기본 레어 획득 확률 <b>×1</b>";

    var mainLabel = hasBase ? "예상 획득 경험치" : (isExp ? "전체 경험치 배율" : "레어 획득 확률");
    var mainVal = hasBase ? fmtInt(sum.expectedExp) : ("×" + fmtMult(sum.totalMultiplier) + (isExp ? "" : "배"));
    var addLabel = isExp ? "일반 경험치 배율" : "일반 레어 배율";

    return (
      '<p class="calc-hero-title">' + titleText + "</p>" +
      '<div class="calc-hero-main">' +
        '<div class="calc-hero-metric buff-hero-metric">' +
          '<span class="calc-hero-label">' + mainLabel + "</span>" +
          '<strong class="calc-hero-value">' + mainVal + "</strong>" +
        "</div>" +
      "</div>" +
      '<div class="buff-facts-row">' +
        '<span class="buff-fact-pill"><em>켠 버프</em><b>' + sum.checkedCount + "개</b></span>" +
        '<span class="buff-fact-pill"><em>' + addLabel + '</em><b>' + fmtPct(sum.addSumPct) + "</b></span>" +
        '<span class="buff-fact-pill is-accent"><em>전체 배율</em><b>×' + fmtMult(sum.totalMultiplier) + "</b></span>" +
      "</div>"
    );
  }

  function buildStepsHtml(sum) {
    var isExp = sum.mode === "exp";
    var hasBase = isExp && sum.baseExp > 0;
    var addLabel = isExp ? "일반 경험치 배율" : "일반 레어 배율";
    var footLabel = isExp ? (hasBase ? "예상 획득 경험치" : "획득 경험치") : "레어 획득 확률";
    var footVal = hasBase ? fmtInt(sum.expectedExp) : ("×" + fmtMult(sum.totalMultiplier) + (isExp ? "" : "배"));

    var rows = [];
    rows.push(
      "<tr><td>" + (isExp ? "기본 경험치" : "기본 레어 획득 확률") + '</td><td class="num-cell">' +
        (hasBase ? fmtInt(sum.baseExp) : (isExp ? "—" : "×1")) +
      "</td></tr>"
    );

    sum.multItems.forEach(function (it) {
      rows.push(
        '<tr class="is-mult-row"><td>× ' + esc(it.name) + '</td><td class="num-cell">×' + fmtMult(it.rate) + "</td></tr>"
      );
    });

    rows.push(
      "<tr><td>× " + addLabel + ' <small>(1 + ' + fmtPct(sum.addSumPct).replace(/^\+/, "") + ')</small></td><td class="num-cell">×' +
        fmtMult(sum.addMultiplier) +
      "</td></tr>"
    );

    return {
      body: rows.join(""),
      foot: '<tr class="is-total"><td>' + footLabel + '</td><td class="num-cell">' + footVal + "</td></tr>"
    };
  }

  function buildBuffCardHtml(b, modeState, activeGroups, groupLabels) {
    var isChecked = Boolean(modeState.checked && modeState.checked[b.id]);
    var isLocked = Boolean(b.excludeGroup && activeGroups[b.excludeGroup] && activeGroups[b.excludeGroup] !== b.id);
    var rateVal = getEffectiveRate(b, modeState);
    var grpLabel = b.excludeGroup ? (groupLabels[b.excludeGroup] || "택1") : "";
    var titleAttr = b.name + (grpLabel ? (" (" + grpLabel + ")") : "");

    var cls = "buff-card" +
      (b.kind === "mult" ? " is-mult" : "") +
      (isChecked ? " is-checked" : "") +
      (isLocked ? " is-locked" : "");

    var rateHtml = b.editable
      ? (
        '<span class="buff-inline-rate" data-buff-input-wrap="1">' +
          '<input type="number" min="0" step="1" class="buff-rate-input" data-buff-rate="' + esc(b.id) + '" value="' + rateVal + '" aria-label="' + esc(b.name) + ' 수치(%)" />' +
          "<i>%</i>" +
        "</span>"
      )
      : (
        '<span class="buff-card-rate">' +
          (b.kind === "mult" ? ("×" + fmtMult(rateVal)) : fmtPct(rateVal)) +
        "</span>"
      );

    return (
      '<div class="' + cls + '" data-buff-card="' + esc(b.id) + '" data-buff-group="' + esc(b.excludeGroup || "") + '" title="' + esc(titleAttr) + '">' +
        '<label class="buff-card-main">' +
          '<input type="checkbox" class="buff-card-check" data-buff-toggle="' + esc(b.id) + '"' + (isChecked ? " checked" : "") + " />" +
          renderIcon(b.iconKey, b.fallbackBadge, b.kind) +
          '<span class="buff-card-name">' + esc(b.name) +
            (grpLabel ? '<i class="calc-buff-grp">' + esc(grpLabel.replace(/\s*택1$/, "")) + "</i>" : "") +
          "</span>" +
        "</label>" +
        rateHtml +
      "</div>"
    );
  }

  function render(mode, containerEl) {
    var safeMode = mode === "rare" ? "rare" : "exp";
    var ws = containerEl || $("calcWorkspace");
    if (!ws) return;

    var cfg = getModeConfig(safeMode);
    var allData = getData();
    var groupLabels = allData.excludeGroupLabels || {};
    var modeState = getModeState(safeMode);
    var sum = calculateSummary(safeMode);
    var isExp = safeMode === "exp";
    var buffs = Array.isArray(cfg.buffs) ? cfg.buffs : [];

    var baseSectionHtml = "";
    if (isExp) {
      var presets = Array.isArray(cfg.basePresets) ? cfg.basePresets : [];
      var chipsHtml = presets.map(function (p) {
        var active = modeState.basePresetId === p.id;
        return (
          '<button type="button" class="buff-base-chip' + (active ? " is-active" : "") + '"' +
            ' data-buff-action="select-base" data-base-id="' + esc(p.id) + '" aria-pressed="' + String(active) + '" title="' + esc(p.note || "") + '">' +
            esc(p.name) +
          "</button>"
        );
      }).join("");
      var displayBase = sum.baseExp > 0 ? sum.baseExp : "";
      baseSectionHtml =
        '<section class="calc-step-card">' +
          '<div class="calc-step-head">' +
            '<div class="calc-step-title"><span class="calc-step-no">1</span><h3>기본 획득 경험치</h3></div>' +
            '<span class="meta-hint">선택 사항 · 비워두면 배율만 계산</span>' +
          "</div>" +
          '<div class="buff-base-chips">' + chipsHtml + "</div>" +
          '<div class="buff-base-input-row">' +
            '<label for="buffCustomBaseExp">적용 기본 경험치 <small>(예시값 수정 가능)</small></label>' +
            '<input type="number" id="buffCustomBaseExp" min="0" step="1000" class="text-input calc-num-input" data-buff-base-input="1" value="' + displayBase + '" placeholder="비워두면 배율만 표시" />' +
          "</div>" +
        "</section>";
    }

    var buffStepNo = isExp ? "2" : "1";
    var sectionsHtml = SECTION_META.map(function (sec) {
      var items = buffs.filter(function (b) { return b.section === sec.key; });
      if (!items.length) return "";
      return (
        '<div class="buff-section-block">' +
          '<p class="buff-sub-title">' + esc(sec.title) + "</p>" +
          '<div class="' + sec.gridClass + '">' +
            items.map(function (b) { return buildBuffCardHtml(b, modeState, sum.activeGroups, groupLabels); }).join("") +
          "</div>" +
        "</div>"
      );
    }).join("");

    var steps = buildStepsHtml(sum);

    ws.innerHTML =
      '<div class="calc-shell" data-buff-calc-mode="' + safeMode + '">' +
        '<section class="calc-top-bar buff-top-bar">' +
          '<div class="calc-top-row">' +
            '<div class="calc-top-title">' +
              '<span class="calc-eyebrow">' + (isExp ? "#4 경험치 버프 계산기" : "#5 레어 버프 계산기") + "</span>" +
              "<h2>" + esc(cfg.title || (isExp ? "경험치 버프 계산기" : "레어 버프 계산기")) +
                ' <span class="calc-equip-count" id="buffCheckedCountPill">' + sum.checkedCount + "개 활성</span>" +
              "</h2>" +
            "</div>" +
            '<div class="calc-top-controls">' +
              '<button type="button" class="btn btn-sm" data-buff-action="reset-buffs">체크 초기화</button>' +
            "</div>" +
          "</div>" +
        "</section>" +

        '<div class="calc-hub-layout">' +
          '<div class="calc-side-col">' +
            baseSectionHtml +
            '<section class="calc-step-card">' +
              '<div class="calc-step-head">' +
                '<div class="calc-step-title"><span class="calc-step-no">' + buffStepNo + '</span><h3>버프 선택</h3></div>' +
                '<span class="meta-hint">같이 쓸 수 없는 버프는 자동 교체됩니다</span>' +
              "</div>" +
              sectionsHtml +
            "</section>" +
          "</div>" +

          '<aside class="calc-result-col" aria-label="버프 계산 결과">' +
            '<div class="calc-hero-card buff-hero-card" id="buffHeroCard" aria-live="polite">' +
              buildHeroHtml(sum) +
            "</div>" +
            '<div class="calc-steps-wrap">' +
              '<table class="calc-steps-table" aria-label="단계별 배율 계산 과정">' +
                '<thead><tr><th>계산 과정</th><th class="num-cell">배율</th></tr></thead>' +
                '<tbody id="buffStepsBody">' + steps.body + "</tbody>" +
                '<tfoot id="buffStepsFoot">' + steps.foot + "</tfoot>" +
              "</table>" +
            "</div>" +
            '<details class="calc-formula-details">' +
              "<summary>계산 공식 · 수정 위치 안내 (CALC_FORMULAS.md)</summary>" +
              '<div class="calc-formula-body">' +
                "<p><strong>전체 배율</strong> = (곱연산 버프 곱) × (1 + 합연산 버프 % 합 / 100)</p>" +
                (isExp ? "<p><strong>예상 획득 경험치</strong> = 내림(기본 경험치 × 전체 배율)</p>" : "") +
                "<p>버프·그룹 수정: <code>data/calc-buffs.json</code> 편집 후 <code>python3 scripts/sync_data_js.py</code> 실행</p>" +
              "</div>" +
            "</details>" +
          "</aside>" +
        "</div>" +
      "</div>";
  }

  function updateLiveResults(mode) {
    var safeMode = mode === "rare" ? "rare" : "exp";
    var sum = calculateSummary(safeMode);
    var hero = $("buffHeroCard");
    if (hero) hero.innerHTML = buildHeroHtml(sum);

    var pill = $("buffCheckedCountPill");
    if (pill) pill.textContent = sum.checkedCount + "개 활성";

    var steps = buildStepsHtml(sum);
    var sb = $("buffStepsBody");
    var sf = $("buffStepsFoot");
    if (sb) sb.innerHTML = steps.body;
    if (sf) sf.innerHTML = steps.foot;
  }

  function syncCardVisuals(root, mode) {
    var ms = getModeState(mode);
    var sum = calculateSummary(mode);
    root.querySelectorAll("[data-buff-card]").forEach(function (card) {
      var id = card.dataset.buffCard;
      var grp = card.dataset.buffGroup;
      var isChecked = Boolean(ms.checked && ms.checked[id]);
      var isLocked = Boolean(grp && sum.activeGroups[grp] && sum.activeGroups[grp] !== id);
      card.classList.toggle("is-checked", isChecked);
      card.classList.toggle("is-locked", isLocked);
      var chk = card.querySelector("[data-buff-toggle]");
      if (chk) chk.checked = isChecked;
    });
  }

  function bindEvents() {
    if (_bound) return;
    var ws = $("calcWorkspace");
    if (!ws) return;
    _bound = true;

    ws.addEventListener("change", function (e) {
      var root = ws.querySelector("[data-buff-calc-mode]");
      if (!root) return;
      var mode = root.dataset.buffCalcMode;

      var chk = e.target.closest("[data-buff-toggle]");
      if (chk) {
        toggleBuff(mode, chk.dataset.buffToggle);
        syncCardVisuals(root, mode);
        updateLiveResults(mode);
      }
    });

    ws.addEventListener("input", function (e) {
      var root = ws.querySelector("[data-buff-calc-mode]");
      if (!root) return;
      var mode = root.dataset.buffCalcMode;
      var target = e.target;

      if (target.dataset.buffBaseInput) {
        var calc = getCalcState();
        var ms = getModeState(mode, calc);
        var val = target.value === "" ? 0 : Number(target.value);
        if (!Number.isFinite(val)) return;
        ms.basePresetId = "";
        ms.customBaseExp = Math.max(0, Math.round(val));
        saveCalcState(calc);
        root.querySelectorAll('[data-buff-action="select-base"]').forEach(function (b) {
          b.classList.remove("is-active");
          b.setAttribute("aria-pressed", "false");
        });
        updateLiveResults(mode);
        return;
      }

      if (target.dataset.buffRate) {
        var bId = target.dataset.buffRate;
        var rVal = target.value === "" ? 0 : Number(target.value);
        if (!Number.isFinite(rVal)) return;
        var c = getCalcState();
        var mState = getModeState(mode, c);
        mState.customRates[bId] = Math.max(0, Math.round(rVal * 100) / 100);
        saveCalcState(c);
        updateLiveResults(mode);
      }
    });

    ws.addEventListener("click", function (e) {
      var root = ws.querySelector("[data-buff-calc-mode]");
      if (!root) return;
      var mode = root.dataset.buffCalcMode;

      var btn = e.target.closest("[data-buff-action]");
      if (!btn) return;
      var action = btn.dataset.buffAction;

      if (action === "select-base") {
        var baseId = btn.dataset.baseId || "";
        var calc = getCalcState();
        var ms = getModeState(mode, calc);
        if (ms.basePresetId === baseId) {
          ms.basePresetId = "";
          ms.customBaseExp = 0;
        } else {
          ms.basePresetId = baseId;
          var presets = getModeConfig("exp").basePresets || [];
          var found = presets.find(function (p) { return p.id === baseId; });
          ms.customBaseExp = (found && !found.isCustom) ? (Number(found.baseExp) || 0) : 0;
        }
        saveCalcState(calc);
        render(mode, ws);
      } else if (action === "reset-buffs") {
        var c = getCalcState();
        var m = getModeState(mode, c);
        m.checked = {};
        if (mode === "exp") {
          m.basePresetId = "";
          m.customBaseExp = 0;
        }
        saveCalcState(c);
        render(mode, ws);
        _callbacks.onToast((mode === "rare" ? "레어" : "경험치") + " 버프 선택을 초기화했습니다.");
      }
    });
  }

  function setBuffData(data) {
    _buffData = data && typeof data === "object" ? data : null;
  }

  function init(config) {
    var cfg = config || {};
    if (cfg.buffData && typeof cfg.buffData === "object") _buffData = cfg.buffData;
    if (typeof cfg.onToast === "function") _callbacks.onToast = cfg.onToast;
    bindEvents();
  }

  global.TWCalcBuff = {
    init: init,
    setBuffData: setBuffData,
    render: render,
    updateLiveResults: updateLiveResults,
    toggleBuff: toggleBuff,
    calculateSummary: calculateSummary
  };
})(window);
