/* TalesWeaver DB - Guide Hub (4 Tabs: Fast Route, 18 Boss Guides, Eclipse Craft, Monster Card)
 * Build-free plain global script (window.TWGuide) compatible with file:// and static hosting.
 */
(function (global) {
  "use strict";

  var CHECKS_STORAGE_KEY = "tw_db_guide_checks_v1";

  var SUB_TABS = [
    { key: "newbie", label: "0→310 쌩뉴비 육성" },
    { key: "specup", label: "빠른 성장 · 진입 루트" },
    { key: "boss", label: "보스 · 던전 실전 공략" },
    { key: "eclipse_craft", label: "이클립스 · 아퀼 제작" },
    { key: "moncard", label: "몬스터카드 제작" },
    { key: "medals_cash", label: "훈장 도감 · 추천 캐시" },
    { key: "farming_guide", label: "파밍 · 주화단 · 방구차" }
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
    medalSearch: "",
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

  function buildMedalsTbodyHtml(medals, query) {
    var q = String(query || "").trim().toLowerCase();
    var filtered = (medals || []).filter(function (m) {
      if (!q) return true;
      return [m.name, m.source, m.npc, m.usage, m.tag].join(" ").toLowerCase().indexOf(q) >= 0;
    });
    if (!filtered.length) {
      return '<tr><td colspan="4" class="table-empty">검색 조건에 맞는 훈장/재화가 없습니다.</td></tr>';
    }
    return filtered.map(function (m) {
      return (
        "<tr>" +
          '<td><strong>' + esc(m.name) + '</strong><div><span class="cat-tag">' + esc(m.tag || "") + "</span></div></td>" +
          "<td>" + esc(m.source) + "</td>" +
          "<td><strong>" + esc(m.npc) + "</strong></td>" +
          "<td>" + esc(m.usage) + "</td>" +
        "</tr>"
      );
    }).join("");
  }

  function renderMedalsCashView(ws) {
    var data = getData();
    var medals = Array.isArray(data.medalsDirectory) ? data.medalsDirectory : [];
    var cashItems = Array.isArray(data.recommendedCash) ? data.recommendedCash : [];
    var cashCards = cashItems.map(function (c) {
      var bullets = (c.contents || []).map(function (b) { return "<li>" + esc(b) + "</li>"; }).join("");
      return (
        '<article class="guide-step-card">' +
          '<div class="guide-step-head">' +
            '<span class="guide-stage-pill">' + esc(c.rank) + "</span>" +
            "<strong>" + esc(c.name) + "</strong>" +
            '<span class="muted-note" style="margin-left:auto;">' + esc(c.priceNote || "") + "</span>" +
          "</div>" +
          '<ul class="guide-bullet-list">' + bullets + "</ul>" +
          '<p class="guide-step-summary" style="margin-top:8px;">' + esc(c.reason) + "</p>" +
        "</article>"
      );
    }).join("");

    ws.innerHTML =
      '<div class="guide-shell" data-guide-mode="medals_cash">' +
        '<section class="calc-top-bar buff-top-bar">' +
          '<div class="calc-top-row">' +
            '<div class="calc-top-title">' +
              '<span class="calc-eyebrow">2026.12 최신 교환처 · 월간/시즌 효율 과금 가이드</span>' +
              "<h2>훈장 · 재화 사용처 도감 &amp; 추천 캐시템</h2>" +
            "</div>" +
            '<div class="calc-top-controls">' +
              '<input type="search" id="guideMedalSearch" class="search-input" value="' + esc(_state.medalSearch) + '" placeholder="훈장명, NPC, 교환품 검색 (예: 금관장식, 크라운, 시트린)" style="min-width:240px;" />' +
            "</div>" +
          "</div>" +
        "</section>" +

        '<section class="info-table-card">' +
          "<h3>훈장 · 주요 재화 사용처 도감 (" + medals.length + "종)</h3>" +
          '<div class="info-data-table-wrap">' +
            '<table class="info-data-table">' +
              "<thead><tr><th>훈장 / 재화</th><th>주요 획득처</th><th>교환 NPC · 위치</th><th>핵심 사용처 (2026.12)</th></tr></thead>" +
              '<tbody id="guideMedalTbody">' + buildMedalsTbodyHtml(medals, _state.medalSearch) + "</tbody>" +
            "</table>" +
          "</div>" +
        "</section>" +

        '<section class="info-table-card" style="margin-top:16px;">' +
          "<h3>월간 · 시즌 추천 캐시템 &amp; 테일즈 다이어리</h3>" +
          '<div class="guide-step-grid">' + cashCards + "</div>" +
        "</section>" +
      "</div>";
  }

  function renderFarmingGuideView(ws) {
    var fg = (getData().farmingGuide) || { abandonTips: [], coinSquadTips: [], bangguchaTips: [] };
    function listHtml(arr) {
      return '<ul class="guide-bullet-list">' + (arr || []).map(function (t) { return "<li>" + esc(t) + "</li>"; }).join("") + "</ul>";
    }
    ws.innerHTML =
      '<div class="guide-shell" data-guide-mode="farming_guide">' +
        '<section class="calc-top-bar buff-top-bar">' +
          '<div class="calc-top-row">' +
            '<div class="calc-top-title">' +
              '<span class="calc-eyebrow">2026.12 시드 · ELSO · 주화단(에타 41+) 핵심 공략</span>' +
              "<h2>어밴던 로드 · 주화단 · 엘소 방구차 가이드</h2>" +
            "</div>" +
            '<div class="calc-top-controls">' +
              '<button type="button" class="btn btn-sm btn-primary" data-guide-action="open-calc" data-calc-tab="farming">#12 파밍·ELSO·주화단 계산기 열기 →</button>' +
            "</div>" +
          "</div>" +
        "</section>" +
        '<div class="guide-step-grid">' +
          '<article class="guide-step-card"><div class="guide-step-head"><span class="guide-stage-pill">시드 수급</span><strong>어밴던 로드 (4/5단계) &amp; 마정석 변환</strong></div>' + listHtml(fg.abandonTips) + "</article>" +
          '<article class="guide-step-card"><div class="guide-step-head"><span class="guide-stage-pill">에타 41+ 엔드</span><strong>주화단 (환희 · 슬픔 · 공허) 진입 가이드</strong></div>' + listHtml(fg.coinSquadTips) + "</article>" +
          '<article class="guide-step-card"><div class="guide-step-head"><span class="guide-stage-pill">ELSO 고속 파밍</span><strong>엘소 파밍용 방구차 &amp; 주간 한계량</strong></div>' + listHtml(fg.bangguchaTips) + "</article>" +
        "</div>" +
      "</div>";
  }

  function render() {
    renderSubTabs();
    var ws = $("guideWorkspace");
    if (!ws) return;
    var data = getData();
    var checks = loadChecks();
    if (_state.activeSubTab === "newbie" && global.TWGuideNewbie) {
      ws.innerHTML = global.TWGuideNewbie.renderHtml(checks);
    } else if (_state.activeSubTab === "boss" && global.TWGuideBeginner) {
      ws.innerHTML = global.TWGuideBeginner.renderBossViewHtml(data, global.TWBossCombatLog && global.TWBossCombatLog.guideButtons);
    } else if (_state.activeSubTab === "eclipse_craft" && global.TWGuideBeginner) {
      ws.innerHTML = global.TWGuideBeginner.renderEclipseCraftHtml(data, checks);
    } else if (_state.activeSubTab === "moncard" && global.TWMonCard) {
      ws.innerHTML = global.TWMonCard.renderHtml();
    } else if (_state.activeSubTab === "medals_cash") {
      renderMedalsCashView(ws);
    } else if (_state.activeSubTab === "farming_guide") {
      renderFarmingGuideView(ws);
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
    if (global.TWGuideNewbie && global.TWGuideNewbie.closeModal && global.TWGuideNewbie.closeModal()) return true;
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
      if (e.target && e.target.id === "guideMedalSearch") {
        _state.medalSearch = e.target.value;
        var tb = $("guideMedalTbody");
        if (tb) tb.innerHTML = buildMedalsTbodyHtml(getData().medalsDirectory || [], _state.medalSearch);
        return;
      }
      if (global.TWGuideBeginner && global.TWGuideBeginner.handleInput(e, { onRefresh: render })) return;
    });

    ws.addEventListener("change", function (e) {
      if (_state.activeSubTab === "moncard" && global.TWMonCard && global.TWMonCard.handleChange(e)) return;
      if (_state.activeSubTab === "newbie" && global.TWGuideNewbie && global.TWGuideNewbie.handleChange(e, { onRefresh: render })) return;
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
      if (_state.activeSubTab === "newbie" && global.TWGuideNewbie && global.TWGuideNewbie.handleClick(e, {
        onRefresh: render,
        onOpenTab: setActiveSubTab,
        onToggleCheck: function (checkId, checked) {
          var ch = Object.assign({}, loadChecks());
          ch[checkId] = Boolean(checked);
          saveChecks(ch);
          render();
        }
      })) return;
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
    if (global.TWGuideNewbie) {
      global.TWGuideNewbie.init({ data: cfg.newbieGuide });
    }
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
