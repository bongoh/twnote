/* =========================================================
   테일즈위버 6대 내실 가이드 렌더러 (js/guide-inner.js)
   window.TWInnerGuide.init({ container, data, onNavigate })
   ========================================================= */
(function (global) {
  "use strict";

  var STORAGE_KEY = "tw_inner_guide_checks_v1";
  var shoppingItems = [
    { id: "shinjo", text: "신조의 성물 강화권 (+10) × 주 2개 · 개당 60,000 / 총 120,000 ELSO · 150→200 집중 추천" },
    { id: "cuff", text: "라이도 심볼릭 커프 강화권 (+1) × 주 10개 · 개당 5,000 / 총 50,000 ELSO · 100→140 집중 추천" },
    { id: "remaining", text: "남은 ELSO · 테시스 코어 강화(시드 대신 ELSO), 체력/저격 연마, 전이석(5 ELSO)" }
  ];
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
      return (raw && JSON.parse(raw)) || {};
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

  function shoppingChecks() {
    // 한국 서버의 월요일 00:00을 기준으로 쇼핑 체크만 초기화합니다.
    var monday = new Date(Date.now() + 9 * 60 * 60 * 1000);
    monday.setUTCDate(monday.getUTCDate() - (monday.getUTCDay() + 6) % 7);
    var week = monday.toISOString().slice(0, 10);
    if (!state.checks.shopping || state.checks.shopping.week !== week) {
      state.checks.shopping = { week: week };
    }
    return state.checks.shopping;
  }

  function renderCheck(key, label, checked) {
    return '<li><input type="checkbox" id="chk-' + esc(key) + '" data-ig-check="' + esc(key) + '"' +
      (checked ? ' checked' : '') + '>' +
      '<label for="chk-' + esc(key) + '"' + (checked ? ' class="is-done"' : '') + '>' +
      esc(label) + '</label></li>';
  }

  function renderStarterHub() {
    var checks = shoppingChecks();
    var shoppingHtml = shoppingItems.map(function (item) {
      return renderCheck("shopping:" + item.id, item.text, !!checks[item.id]);
    }).join("");

    return '<section class="ig-starter-hub">' +
      '<h3 class="ig-section-title">초보자 내실 절약 허브</h3>' +
      '<div class="ig-starter-grid">' +
        '<section class="ig-panel">' +
          '<h4>주간 ELSO 쇼핑 루틴</h4>' +
          '<p class="ig-shopping-schedule">룬의 정원 NPC 투투 · 월 00시 초기화</p>' +
          '<ul class="ig-checklist">' + shoppingHtml + '</ul>' +
          '<p class="ig-note-bar"><strong>추천 순서</strong> ① 크라운(매주) → ② 성물(DEX·AGI 200) → ③ 커프(발굴지) → ④ 코어(4진4강) → ⑤ 에타 → ⑥ 렐릭</p>' +
        '</section>' +
        '<section class="ig-panel">' +
          '<h4>출석 · 패스 · 다이어리 상자 — 처음부터 쓰면 손해인 5원칙</h4>' +
          '<ol class="ig-steps">' +
            '<li>강화권·상급 조각·1회권은 초반 저비용 구간을 건너뛰고 <strong>성물 150→200 / 커프 100→140 / 코어 3~4진화</strong>에 집중하세요. 기간제 [E]는 만료 3~7일 전에 꼭 소모하세요.</li>' +
            '<li>룬 창고에 넣을 수 없는 코어·강화권 상자는 반드시 <strong>본캐</strong>로 받으세요.</li>' +
            '<li>다이어리 ELSO 상한 +20만(2주)은 <strong>에타 Lv.1 이상을 달성한 뒤 월요일</strong>에 사용하세요.</li>' +
            '<li>몬카 강화석(+1)은 <strong>11랭 8스킬 종결 금카드</strong>에, +14 주문서는 <strong>본 장비</strong>에만 사용하세요.</li>' +
            '<li>이클립스 차감권은 풀클리어 이후, 성소 차감권은 10단 이상을 클리어한 뒤 쓰세요. 스페셜 출석은 Lv.310+ · 룬 Lv.20+ · 넥슨 OTP가 필요하며, 보충은 보충 스크롤 또는 500 TP를 사용하세요.</li>' +
          '</ol>' +
        '</section>' +
      '</div>' +
    '</section>';
  }

  function renderWorkbook(workbook) {
    if (!workbook) return "";
    var efficiency = workbook.efficiency;
    var stepsHtml = workbook.steps.map(function (step, index) {
      return '<li><strong>STEP ' + (index + 1) + '</strong><span>' + esc(step) + '</span></li>';
    }).join("");

    return '<section class="ig-section">' +
      '<h4 class="ig-section-title">구간별 효율</h4>' +
      '<ul class="ig-efficiency-bar">' +
        '<li class="is-direct"><strong>직접 진행</strong><span>' + esc(efficiency.direct) + '</span></li>' +
        '<li class="is-focus"><strong>집중 구간</strong><span>' + esc(efficiency.focus) + '</span></li>' +
        '<li class="is-warning"><strong>⚠ 손해 주의</strong><span>' + esc(efficiency.warning) + '</span></li>' +
      '</ul>' +
      '<h4 class="ig-section-title">STEP 1~4 따라하기</h4>' +
      '<ol class="ig-step-flow">' + stepsHtml + '</ol>' +
    '</section>';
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
        '<summary>6대 내실 한눈에 비교표 펼치기 (선행 조건 · 공유 여부 · 성장 방식 · 단축키)</summary>' +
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
          '<span>' + esc(lk.label) + '</span>' +
        '</button>'
      );
    }).join("");

    var calloutsHtml = (item.highlights || []).map(function (h) {
      return (
        '<div class="ig-callout ' + esc(h.type || "info") + '">' +
          '<span class="ig-callout-label">' + (h.type === "warning" || h.type === "danger" ? "⚠ " : "") + esc(h.label) + '</span>' +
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
      return renderCheck(key, m, !!state.checks[key]);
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

        renderWorkbook(item.workbook) +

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
              '<h4>해금 조건</h4>' +
              '<ul class="ig-list">' + unlockHtml + '</ul>' +
            '</div>' +
            '<div class="ig-panel">' +
              '<h4>첫 시작 순서</h4>' +
              '<ol class="ig-steps">' + firstStepsHtml + '</ol>' +
            '</div>' +
          '</div>' +
          '<div class="ig-note-bar"><strong>입문 추천 루트:</strong> ' + esc(item.gettingStarted.recommendedStart) + '</div>' +
        '</section>' +

        '<section class="ig-section">' +
          '<div class="ig-section-title"><span>③ 진행 방법 & 단계별 체크리스트</span></div>' +
          '<div class="ig-two-col">' +
            '<div class="ig-panel">' +
              '<h4>일일 / 주간 진행 루틴</h4>' +
              '<ul class="ig-list">' + routineHtml + '</ul>' +
            '</div>' +
            '<div class="ig-panel">' +
              '<h4>성장 마일스톤 (내 진행 체크)</h4>' +
              '<ul class="ig-checklist">' + milestonesHtml + '</ul>' +
            '</div>' +
          '</div>' +
        '</section>' +

        '<section class="ig-section">' +
          '<div class="ig-section-title"><span>④ 업그레이드 (강화 · 진화 · 옵션) 방법</span></div>' +
          '<div class="ig-panel">' +
            '<h4>진행 위치: ' + esc(item.upgradeGuide.where) + '</h4>' +
            '<ol class="ig-steps">' + upgradeStepsHtml + '</ol>' +
            '<div class="ig-note-bar"><strong>비용 · 효율 포인트:</strong> ' + esc(item.upgradeGuide.costNote) + '</div>' +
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
    var current = items[0];
    for (var i = 0; i < items.length; i++) {
      if (items[i].id === state.activeId) {
        current = items[i];
        break;
      }
    }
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
        renderStarterHub() +
        renderOverviewTable(items) +
        '<div class="ig-nav-grid">' + navHtml + '</div>' +
        renderDetail(current) +
      '</div>';

    bindEvents(current);
  }

  function bindEvents(current) {
    var root = state.container;
    Array.prototype.forEach.call(root.querySelectorAll("[data-ig-tab]"), function (btn) {
      btn.addEventListener("click", function () {
        state.activeId = btn.getAttribute("data-ig-tab");
        render();
      });
    });

    Array.prototype.forEach.call(root.querySelectorAll("[data-ig-link]"), function (btn) {
      btn.addEventListener("click", function () {
        var idx = parseInt(btn.getAttribute("data-ig-link"), 10);
        var link = (current.quickLinks || [])[idx];
        if (link) defaultNavigate(link);
      });
    });

    Array.prototype.forEach.call(root.querySelectorAll("[data-ig-check]"), function (chk) {
      chk.addEventListener("change", function () {
        var key = chk.getAttribute("data-ig-check");
        if (key.indexOf("shopping:") === 0) {
          var week = state.checks.shopping.week;
          var checks = shoppingChecks();
          checks[key.slice("shopping:".length)] = chk.checked;
          if (checks.week !== week) {
            saveChecks();
            render();
            return;
          }
        } else {
          state.checks[key] = chk.checked;
        }
        saveChecks();
        var lbl = root.querySelector('label[for="chk-' + key + '"]');
        if (lbl) {
          if (chk.checked) lbl.classList.add("is-done");
          else lbl.classList.remove("is-done");
        }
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
