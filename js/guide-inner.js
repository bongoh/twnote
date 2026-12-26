/* =========================================================
   테일즈위버 6대 내실 가이드 렌더러 (js/guide-inner.js)
   window.TWInnerGuide.init({ container, data, onNavigate })
   ========================================================= */
(function (global) {
  "use strict";

  var STORAGE_KEY = "tw_inner_guide_checks_v1";
  var state = {
    container: null,
    data: null,
    activeId: "tesis-core",
    checks: {},
    onNavigate: null
  };

  function esc(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function loadChecks() {
    try {
      var raw = global.localStorage && global.localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : {};
    } catch (e) {
      return {};
    }
  }

  function saveChecks() {
    try {
      if (global.localStorage) {
        global.localStorage.setItem(STORAGE_KEY, JSON.stringify(state.checks));
      }
    } catch (e) {}
  }

  // 기존 tw-db 프로젝트(TWApp / TWNav / TWSim / TWCalc) 자동 연동
  function defaultNavigate(link) {
    if (typeof state.onNavigate === "function") {
      state.onNavigate(link);
      return;
    }
    var navigated = false;
    if (global.TWApp && typeof global.TWApp.switchView === "function") {
      global.TWApp.switchView(link.view);
      navigated = true;
    } else if (global.TWNav && typeof global.TWNav.setActiveRoute === "function") {
      global.TWNav.setActiveRoute({ groupKey: link.view, itemId: link.subTab || link.questId || "" });
      navigated = true;
    }

    if (link.view === "sim" && link.subTab && global.TWSim && typeof global.TWSim.setActiveSubTab === "function") {
      global.TWSim.setActiveSubTab(link.subTab);
      navigated = true;
    }
    if (link.view === "calc" && link.subTab && global.TWCalcHub && typeof global.TWCalcHub.setActiveSubTab === "function") {
      global.TWCalcHub.setActiveSubTab(link.subTab, link.anchor || null);
      navigated = true;
    }
    if (link.view === "quest" && link.questId && global.TWQuest && typeof global.TWQuest.focusNode === "function") {
      global.TWQuest.focusNode(link.questId);
      navigated = true;
    }

    if (!navigated) {
      var targetDesc = [link.view, link.subTab, link.anchor || link.questId].filter(Boolean).join(" → ");
      global.alert("바로가기 대상: " + link.label + "\n(" + targetDesc + ")\n\ntw-db 메인 앱(index.html)에 연결하면 해당 탭으로 즉시 이동합니다.");
    }
  }

  function renderOverviewTable(items) {
    var rows = items.map(function (it) {
      return (
        "<tr>" +
          "<td><strong>" + esc(it.order + ". " + it.title) + "</strong></td>" +
          "<td>" + esc(it.summaryMeta.prereq) + "</td>" +
          "<td>" + esc(it.summaryMeta.shareable) + "</td>" +
          "<td>" + esc(it.summaryMeta.growthType) + "</td>" +
          "<td>" + esc(it.summaryMeta.hotkey) + "</td>" +
        "</tr>"
      );
    }).join("");

    return (
      '<details class="ig-overview-details">' +
        '<summary>📊 6대 내실 한눈에 비교표 펼치기 (선행 조건 · 공유 여부 · 성장 방식 · 단축키)</summary>' +
        '<div class="ig-table-wrap">' +
          '<table class="ig-table">' +
            '<thead><tr><th>내실명</th><th>선행 조건</th><th>공유 여부</th><th>성장 방식</th><th>진입 / 단축키</th></tr></thead>' +
            '<tbody>' + rows + '</tbody>' +
          '</table>' +
        '</div>' +
      '</details>'
    );
  }

  function renderDetail(item) {
    var tagsHtml = (item.tags || []).map(function (t) {
      return '<span class="ig-tag">#' + esc(t) + '</span>';
    }).join("");

    var actionsHtml = (item.quickLinks || []).map(function (lk, idx) {
      return (
        '<button type="button" class="ig-btn ' + esc(lk.style || "") + '" data-ig-link="' + idx + '">' +
          '<span>🔗</span><span>' + esc(lk.label) + '</span>' +
        '</button>'
      );
    }).join("");

    var calloutsHtml = (item.highlights || []).map(function (h) {
      return (
        '<div class="ig-callout ' + esc(h.type || "info") + '">' +
          '<span class="ig-callout-label">' + esc(h.label) + '</span>' +
          '<div>' + esc(h.text) + '</div>' +
        '</div>'
      );
    }).join("");

    var unlockHtml = (item.gettingStarted.unlockConditions || []).map(function (u) {
      return "<li>" + esc(u) + "</li>";
    }).join("");

    var firstStepsHtml = (item.gettingStarted.firstSteps || []).map(function (s) {
      return "<li>" + esc(s) + "</li>";
    }).join("");

    var routineHtml = (item.progression.routine || []).map(function (r) {
      return "<li>" + esc(r) + "</li>";
    }).join("");

    var milestonesHtml = (item.progression.milestones || []).map(function (m, idx) {
      var key = item.id + ":m:" + idx;
      var checked = !!state.checks[key];
      return (
        "<li>" +
          '<input type="checkbox" id="chk-' + esc(key) + '" data-ig-check="' + esc(key) + '"' + (checked ? " checked" : "") + ">" +
          '<label for="chk-' + esc(key) + '" class="' + (checked ? "is-done" : "") + '">' + esc(m) + "</label>" +
        "</li>"
      );
    }).join("");

    var upgradeStepsHtml = (item.upgradeGuide.steps || []).map(function (s) {
      return "<li>" + esc(s) + "</li>";
    }).join("");

    var prob = item.probability || {};
    var probHead = (prob.headers || []).map(function (h) { return "<th>" + esc(h) + "</th>"; }).join("");
    var probRows = (prob.rows || []).map(function (row) {
      return "<tr>" + row.map(function (cell) { return "<td>" + esc(cell) + "</td>"; }).join("") + "</tr>";
    }).join("");

    var officialLinkHtml = prob.officialUrl
      ? '<a class="ig-official-link" href="' + esc(prob.officialUrl) + '" target="_blank" rel="noopener">공식 확률표 원문 ↗</a>'
      : "";

    return (
      '<article class="ig-detail-card">' +
        '<div class="ig-detail-top">' +
          '<div>' +
            '<span class="ig-nav-badge">' + esc(item.badge) + '</span>' +
            '<h3>' + esc(item.title) + '</h3>' +
            '<div style="color:var(--ig-muted);font-size:0.9rem;">' + esc(item.shortDesc) + '</div>' +
            '<div class="ig-tags">' + tagsHtml + '</div>' +
          '</div>' +
          '<div class="ig-actions">' + actionsHtml + '</div>' +
        '</div>' +

        '<div class="ig-meta-grid">' +
          '<div class="ig-meta-box"><span>선행 조건</span><strong>' + esc(item.summaryMeta.prereq) + '</strong></div>' +
          '<div class="ig-meta-box"><span>공유 / 거래</span><strong>' + esc(item.summaryMeta.shareable) + '</strong></div>' +
          '<div class="ig-meta-box"><span>성장 방식</span><strong>' + esc(item.summaryMeta.growthType) + '</strong></div>' +
          '<div class="ig-meta-box"><span>진입 / 단축키</span><strong>' + esc(item.summaryMeta.hotkey) + '</strong></div>' +
        '</div>' +

        '<section class="ig-section">' +
          '<div class="ig-section-title"><span>① 핵심 강조 · 주의사항 & 이슈</span></div>' +
          '<div class="ig-callouts">' + calloutsHtml + '</div>' +
        '</section>' +

        '<section class="ig-section">' +
          '<div class="ig-section-title"><span>② 처음 시작하기 (해금 조건 & 초기 세팅)</span></div>' +
          '<div class="ig-two-col">' +
            '<div class="ig-panel">' +
              '<h4>🔓 해금 조건</h4>' +
              '<ul class="ig-list">' + unlockHtml + '</ul>' +
            '</div>' +
            '<div class="ig-panel">' +
              '<h4>🚀 첫 시작 순서</h4>' +
              '<ol class="ig-steps">' + firstStepsHtml + '</ol>' +
            '</div>' +
          '</div>' +
          '<div class="ig-note-bar"><strong>💡 입문 추천 루트:</strong> ' + esc(item.gettingStarted.recommendedStart) + '</div>' +
        '</section>' +

        '<section class="ig-section">' +
          '<div class="ig-section-title"><span>③ 진행 방법 & 단계별 체크리스트</span></div>' +
          '<div class="ig-two-col">' +
            '<div class="ig-panel">' +
              '<h4>🧭 일일 / 주간 진행 루틴</h4>' +
              '<ul class="ig-list">' + routineHtml + '</ul>' +
            '</div>' +
            '<div class="ig-panel">' +
              '<h4>✅ 성장 마일스톤 (내 진행 체크)</h4>' +
              '<ul class="ig-checklist">' + milestonesHtml + '</ul>' +
            '</div>' +
          '</div>' +
        '</section>' +

        '<section class="ig-section">' +
          '<div class="ig-section-title"><span>④ 업그레이드 (강화 · 진화 · 옵션) 방법</span></div>' +
          '<div class="ig-panel">' +
            '<h4>🛠️ 진행 위치: ' + esc(item.upgradeGuide.where) + '</h4>' +
            '<ol class="ig-steps">' + upgradeStepsHtml + '</ol>' +
            '<div class="ig-note-bar"><strong>💰 비용 · 효율 포인트:</strong> ' + esc(item.upgradeGuide.costNote) + '</div>' +
          '</div>' +
        '</section>' +

        '<section class="ig-section">' +
          '<div class="ig-section-title"><span>⑤ ' + esc(prob.title || "확률 & 구간표") + '</span>' + officialLinkHtml + '</div>' +
          '<div class="ig-table-wrap">' +
            '<table class="ig-table"><thead><tr>' + probHead + '</tr></thead><tbody>' + probRows + '</tbody></table>' +
          '</div>' +
          (prob.note ? '<div style="margin-top:6px;font-size:0.8rem;color:var(--ig-muted);">※ ' + esc(prob.note) + '</div>' : '') +
        '</section>' +

        '<section class="ig-section">' +
          '<div class="ig-section-title"><span>⑥ 계산기 · 시뮬레이터 바로가기</span></div>' +
          '<div class="ig-actions">' + actionsHtml + '</div>' +
        '</section>' +
      '</article>'
    );
  }

  function render() {
    if (!state.container || !state.data) return;
    var items = state.data.items || [];
    var current = items.find(function (x) { return x.id === state.activeId; }) || items[0];
    if (!current) return;
    state.activeId = current.id;

    var navHtml = items.map(function (it) {
      var active = it.id === current.id ? " is-active" : "";
      return (
        '<button type="button" class="ig-nav-btn' + active + '" data-ig-tab="' + esc(it.id) + '">' +
          '<span class="ig-nav-badge">' + esc(it.badge) + '</span>' +
          '<div class="ig-nav-title">' + esc(it.title) + '</div>' +
          '<div class="ig-nav-sub">' + esc(it.shortDesc) + '</div>' +
        '</button>'
      );
    }).join("");

    state.container.innerHTML =
      '<div class="ig-root">' +
        '<div class="ig-header">' +
          '<div>' +
            '<h2>' + esc(state.data.meta.title) + '</h2>' +
            '<p>' + esc(state.data.meta.subtitle) + '</p>' +
          '</div>' +
          '<span class="ig-meta-pill">' + esc(state.data.meta.version) + '</span>' +
        '</div>' +
        renderOverviewTable(items) +
        '<div class="ig-nav-grid">' + navHtml + '</div>' +
        renderDetail(current) +
      '</div>';

    bindEvents(current);
  }

  function bindEvents(current) {
    var root = state.container;
    root.querySelectorAll("[data-ig-tab]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        state.activeId = btn.getAttribute("data-ig-tab");
        render();
      });
    });

    root.querySelectorAll("[data-ig-link]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var idx = parseInt(btn.getAttribute("data-ig-link"), 10);
        var link = (current.quickLinks || [])[idx];
        if (link) defaultNavigate(link);
      });
    });

    root.querySelectorAll("[data-ig-check]").forEach(function (chk) {
      chk.addEventListener("change", function () {
        var key = chk.getAttribute("data-ig-check");
        state.checks[key] = chk.checked;
        saveChecks();
        var lbl = root.querySelector('label[for="chk-' + key + '"]');
        if (lbl) lbl.classList.toggle("is-done", chk.checked);
      });
    });
  }

  function init(cfg) {
    cfg = cfg || {};
    state.container = typeof cfg.container === "string"
      ? document.querySelector(cfg.container)
      : cfg.container;
    state.data = cfg.data || global.TW_INNER_GUIDE_DATA || null;
    state.onNavigate = cfg.onNavigate || null;
    state.checks = loadChecks();
    if (cfg.initialId) state.activeId = cfg.initialId;
    render();
  }

  function setActive(id) {
    state.activeId = id;
    render();
  }

  global.TWInnerGuide = {
    init: init,
    setActive: setActive,
    render: render
  };
})(window);
