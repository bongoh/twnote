/* TalesWeaver DB - Guide Hub (4 Tabs: Fast Route, 18 Boss Guides, Eclipse Craft, Monster Card)
 * Build-free plain global script (window.TWGuide) compatible with file:// and static hosting.
 */
(function (global) {
  "use strict";

  var CHECKS_STORAGE_KEY = "tw_db_guide_checks_v1";

  var SUB_TABS = [
    { key: "specup", label: "빠른 성장 · 진입 루트" },
    { key: "boss", label: "보스 · 던전 실전 공략" },
    { key: "eclipse_craft", label: "이클립스 장비 제작" },
    { key: "moncard", label: "몬스터카드 제작" }
  ];

  var _data = null;
  var _callbacks = {
    onSubTabChange: function () {},
    onJumpToQuest: function () {},
    onOpenCalcTab: function () {},
    onOpenInfoTab: function () {},
    onToast: function () {}
  };
  var _state = {
    activeSubTab: "specup",
    routeMode: "burning",
    selectedJob: "",
    checks: null
  };
  var _bound = false;
  var _tabsBound = false;

  function $(id) { return document.getElementById(id); }

  function esc(str) {
    if (global.TWGraph && global.TWGraph.escapeHtml) return global.TWGraph.escapeHtml(str);
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }

  function getData() {
    if (_data && typeof _data === "object") return _data;
    var fb = global.TW_FALLBACK_DATA && global.TW_FALLBACK_DATA.guideData;
    return (fb && typeof fb === "object")
      ? fb
      : { specup: { routes: {}, jobPresets: [], runePetRanks: [], elsoFarming: [] }, fastRoute: {}, bosses: [], eclipseCraft: {} };
  }

  function loadChecks() {
    if (_state.checks && typeof _state.checks === "object") return _state.checks;
    try {
      var raw = global.localStorage && global.localStorage.getItem(CHECKS_STORAGE_KEY);
      if (raw) {
        var parsed = JSON.parse(raw);
        if (parsed && typeof parsed === "object") {
          _state.checks = parsed;
          return _state.checks;
        }
      }
    } catch (_) {}
    _state.checks = {};
    return _state.checks;
  }

  function saveChecks(obj) {
    _state.checks = obj;
    try {
      if (global.localStorage) global.localStorage.setItem(CHECKS_STORAGE_KEY, JSON.stringify(obj));
    } catch (_) {}
  }

  function getActiveJobName() {
    if (_state.selectedJob) return _state.selectedJob;
    if (global.TWState && global.TWState.getActiveProfile) {
      var prof = global.TWState.getActiveProfile();
      if (prof && prof.job && prof.job !== "미지정") return prof.job;
    }
    return "루시안";
  }

  function renderSubTabs() {
    var nav = $("guideSubTabs");
    if (!nav) return;
    nav.innerHTML = SUB_TABS.map(function (t) {
      var act = t.key === _state.activeSubTab;
      return '<button type="button" class="calc-subtab' + (act ? " is-active" : "") + '" data-guide-subtab="' + esc(t.key) + '" aria-pressed="' + String(act) + '"><span>' + esc(t.label) + "</span></button>";
    }).join("");
  }

  function renderSpecupView(ws) {
    var data = getData();
    var spec = data.specup || { routes: {}, jobPresets: [], runePetRanks: [], elsoFarming: [] };
    var routeList = (spec.routes && spec.routes[_state.routeMode]) || [];
    var checks = loadChecks();
    var doneCount = routeList.filter(function (st) { return Boolean(checks[st.id]); }).length;
    var pct = routeList.length ? Math.round((doneCount / routeList.length) * 100) : 0;

    var jobPresets = spec.jobPresets || [];
    var activeJob = getActiveJobName();
    var jobObj = jobPresets.find(function (j) { return j.job === activeJob; }) || jobPresets[0] || { job: "루시안", mainStat: "-", attackType: "-", armor: "-", artifact: "-", tip: "" };
    var jobOpts = jobPresets.map(function (j) {
      return '<option value="' + esc(j.job) + '"' + (j.job === jobObj.job ? " selected" : "") + ">" + esc(j.job) + "</option>";
    }).join("");

    var stepCards = routeList.map(function (st) {
      var done = Boolean(checks[st.id]);
      var bullets = (st.items || []).map(function (b) { return "<li>" + esc(b) + "</li>"; }).join("");
      var links = [];
      if (st.questId) links.push('<button type="button" class="btn btn-sm btn-soft" data-guide-action="jump-quest" data-quest-id="' + esc(st.questId) + '">퀘스트 보기</button>');
      if (st.calcTab) links.push('<button type="button" class="btn btn-sm btn-soft" data-guide-action="open-calc" data-calc-tab="' + esc(st.calcTab) + '">계산기 열기</button>');
      if (st.infoTab) links.push('<button type="button" class="btn btn-sm btn-soft" data-guide-action="open-info" data-info-tab="' + esc(st.infoTab) + '">정보표 보기</button>');
      return (
        '<article class="guide-step-card' + (done ? " is-done" : "") + '">' +
          '<div class="guide-step-head">' +
            '<label class="guide-check-label">' +
              '<input type="checkbox" data-guide-check="' + esc(st.id) + '"' + (done ? " checked" : "") + " />" +
              '<span class="guide-stage-pill">' + esc(st.stage) + "</span>" +
              "<strong>" + esc(st.title) + "</strong>" +
            "</label>" +
          "</div>" +
          '<p class="guide-step-summary">' + esc(st.summary) + "</p>" +
          '<ul class="guide-bullet-list">' + bullets + "</ul>" +
          (links.length ? '<div class="guide-link-row">' + links.join("") + "</div>" : "") +
        "</article>"
      );
    }).join("");

    var runeRows = (spec.runePetRanks || []).map(function (r) {
      return "<tr><td><strong>" + r.rank + '위</strong></td><td><span class="cat-tag">' + esc(r.kind) + "</span></td><td><strong>" + esc(r.name) + "</strong></td><td>" + esc(r.effect) + '</td><td><span class="tier-pill">' + esc(r.priority) + "</span></td></tr>";
    }).join("");

    var elsoRows = (spec.elsoFarming || []).map(function (e) {
      return "<tr><td><strong>" + esc(e.content) + "</strong></td><td>" + esc(e.cycle) + "</td><td>" + esc(e.elsoRange) + "</td><td>" + esc(e.note) + "</td></tr>";
    }).join("");

    var beginnerTopHtml = global.TWGuideBeginner
      ? global.TWGuideBeginner.renderFastRouteTopHtml(data, checks)
      : "";

    ws.innerHTML =
      '<div class="guide-shell" data-guide-mode="specup">' +
        beginnerTopHtml +

        '<section class="calc-top-bar buff-top-bar">' +
          '<div class="calc-top-row">' +
            '<div class="calc-top-title">' +
              '<span class="calc-eyebrow">2026.03.31 기본 스펙업 & 2026.07.23 노버닝 동선 통합</span>' +
              "<h2>만렙 스펙업 전체 단계 체크리스트</h2>" +
            "</div>" +
            '<div class="calc-top-controls">' +
              '<div class="view-mode-toggle">' +
                '<button type="button" class="view-mode-btn' + (_state.routeMode === "burning" ? " is-active" : "") + '" data-guide-action="route-mode" data-mode="burning">버닝 동선</button>' +
                '<button type="button" class="view-mode-btn' + (_state.routeMode === "noburning" ? " is-active" : "") + '" data-guide-action="route-mode" data-mode="noburning">노버닝 동선</button>' +
              "</div>" +
              '<span class="muted-note">진행률 <strong>' + doneCount + " / " + routeList.length + " (" + pct + "%)</strong></span>" +
            "</div>" +
          "</div>" +
          '<div class="progress-track mini-track" style="margin-top:8px;"><div class="progress-fill is-quest" style="width:' + pct + '%"></div></div>' +
        "</section>" +

        '<section class="guide-job-banner">' +
          '<div class="guide-job-head">' +
            '<div><span class="calc-eyebrow">직업 맞춤 추천 세팅 (프로필 자동 연동)</span><h3>' + esc(jobObj.job) + " 추천 방향</h3></div>" +
            '<select class="select-input guide-job-select" data-guide-select="job" aria-label="직업 선택">' + jobOpts + "</select>" +
          "</div>" +
          '<div class="guide-job-pills">' +
            '<span class="buff-fact-pill"><em>주 스탯</em><b>' + esc(jobObj.mainStat) + "</b></span>" +
            '<span class="buff-fact-pill"><em>공격 계열</em><b>' + esc(jobObj.attackType) + "</b></span>" +
            '<span class="buff-fact-pill"><em>추천 갑옷</em><b>' + esc(jobObj.armor) + "</b></span>" +
            '<span class="buff-fact-pill is-accent"><em>추천 아티팩트</em><b>' + esc(jobObj.artifact) + "</b></span>" +
          "</div>" +
          '<p class="guide-job-tip">' + esc(jobObj.tip) + "</p>" +
        "</section>" +

        '<div class="guide-step-grid">' + stepCards + "</div>" +

        '<div class="sim-two-col">' +
          '<section class="info-table-card"><h3>룬 · 펫 스킬 우선순위 (1~13순위)</h3><div class="info-data-table-wrap"><table class="info-data-table"><thead><tr><th>순위</th><th>구분</th><th>스킬명</th><th>효과</th><th>우선도</th></tr></thead><tbody>' + runeRows + "</tbody></table></div></section>" +
          '<section class="info-table-card"><h3>ELSO(엘소) 핵심 파밍처</h3><div class="info-data-table-wrap"><table class="info-data-table"><thead><tr><th>콘텐츠</th><th>주기</th><th>효율</th><th>비고</th></tr></thead><tbody>' + elsoRows + "</tbody></table></div></section>" +
        "</div>" +
      "</div>";
  }

  function render() {
    renderSubTabs();
    var ws = $("guideWorkspace");
    if (!ws) return;
    var data = getData();
    var checks = loadChecks();
    if (_state.activeSubTab === "boss" && global.TWGuideBeginner) {
      ws.innerHTML = global.TWGuideBeginner.renderBossViewHtml(data);
    } else if (_state.activeSubTab === "eclipse_craft" && global.TWGuideBeginner) {
      ws.innerHTML = global.TWGuideBeginner.renderEclipseCraftHtml(data, checks);
    } else if (_state.activeSubTab === "moncard" && global.TWMonCard) {
      ws.innerHTML = global.TWMonCard.renderHtml();
    } else {
      renderSpecupView(ws);
    }
  }

  function openBossById(bossId) {
    _state.activeSubTab = "boss";
    var resolvedId = "";
    if (global.TWGuideBeginner) {
      resolvedId = global.TWGuideBeginner.focusBoss(bossId, getData().bosses || []);
    }
    render();
    _callbacks.onSubTabChange("boss");
    if (global.TWGuideBeginner && resolvedId) {
      global.TWGuideBeginner.scrollToBossCard(resolvedId);
    }
    return resolvedId;
  }

  function closeLightbox() {
    if (global.TWGuideBeginner && global.TWGuideBeginner.closeLightbox()) return true;
    if (global.TWMonCard && global.TWMonCard.closeLightbox && global.TWMonCard.closeLightbox()) return true;
    return false;
  }

  function bindEvents() {
    if (!_tabsBound) {
      var tabs = $("guideSubTabs");
      if (tabs) {
        _tabsBound = true;
        tabs.addEventListener("click", function (e) {
          var btn = e.target.closest("[data-guide-subtab]");
          if (btn) setActiveSubTab(btn.dataset.guideSubtab);
        });
      }
    }
    if (_bound) return;
    var ws = $("guideWorkspace");
    if (!ws) return;
    _bound = true;

    ws.addEventListener("input", function (e) {
      if (global.TWGuideBeginner && global.TWGuideBeginner.handleInput(e, { onRefresh: render })) return;
    });

    ws.addEventListener("change", function (e) {
      if (_state.activeSubTab === "moncard" && global.TWMonCard && global.TWMonCard.handleChange(e)) return;
      if (e.target.dataset && e.target.dataset.guideCheck) {
        var ch = Object.assign({}, loadChecks());
        ch[e.target.dataset.guideCheck] = Boolean(e.target.checked);
        saveChecks(ch);
        render();
      } else if (e.target.dataset && e.target.dataset.guideSelect === "job") {
        _state.selectedJob = e.target.value;
        render();
      }
    });

    ws.addEventListener("click", function (e) {
      if (_state.activeSubTab === "moncard" && global.TWMonCard && global.TWMonCard.handleClick(e)) return;
      if (global.TWGuideBeginner && global.TWGuideBeginner.handleClick(e, { onRefresh: render, onOpenBoss: openBossById })) return;
      var btn = e.target.closest("[data-guide-action]");
      if (!btn) return;
      var act = btn.dataset.guideAction;
      if (act === "route-mode") {
        _state.routeMode = btn.dataset.mode === "noburning" ? "noburning" : "burning";
        render();
      } else if (act === "jump-quest") {
        _callbacks.onJumpToQuest(btn.dataset.questId);
      } else if (act === "open-calc") {
        _callbacks.onOpenCalcTab(btn.dataset.calcTab || "hit");
      } else if (act === "open-info") {
        _callbacks.onOpenInfoTab(btn.dataset.infoTab || "skill");
      }
    });
  }

  function setActiveSubTab(tabKey) {
    if (!SUB_TABS.some(function (t) { return t.key === tabKey; })) return false;
    _state.activeSubTab = tabKey;
    render();
    _callbacks.onSubTabChange(tabKey);
    return true;
  }

  function getActiveSubTab() { return _state.activeSubTab; }

  function init(config) {
    var cfg = config || {};
    _data = cfg.data && typeof cfg.data === "object" ? cfg.data : null;
    if (typeof cfg.onSubTabChange === "function") _callbacks.onSubTabChange = cfg.onSubTabChange;
    if (typeof cfg.onJumpToQuest === "function") _callbacks.onJumpToQuest = cfg.onJumpToQuest;
    if (typeof cfg.onOpenCalcTab === "function") _callbacks.onOpenCalcTab = cfg.onOpenCalcTab;
    if (typeof cfg.onOpenInfoTab === "function") _callbacks.onOpenInfoTab = cfg.onOpenInfoTab;
    if (typeof cfg.onToast === "function") _callbacks.onToast = cfg.onToast;
    if (global.TWMonCard) {
      global.TWMonCard.init({
        data: cfg.moncardGuide,
        onToast: _callbacks.onToast,
        onRefresh: render
      });
    }
    bindEvents();
    render();
  }

  global.TWGuide = {
    SUB_TABS: SUB_TABS,
    init: init,
    render: render,
    setActiveSubTab: setActiveSubTab,
    getActiveSubTab: getActiveSubTab,
    openBossById: openBossById,
    closeLightbox: closeLightbox
  };
})(window);
