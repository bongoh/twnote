/* TalesWeaver DB - Main Application Controller
 * Non-module global controller supporting file:// fallback, Mega Menu, Home Dashboard & Mobile Sheet.
 */
(function (global) {
  "use strict";

  var MOON_SVG = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg>';
  var SUN_SVG = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/></svg>';

  var SUBTAB_TO_NAV_ID = {
    equipment: "db-equipment",
    ability: "db-ability",
    avatar: "db-avatar",
    ext_weapon: "db-ext-weapon",
    ext_costume: "db-ext-costume",
    hair: "db-hair",
    options: "db-options"
  };

  var CALC_SUBTAB_TO_NAV_ID = {
    hit: "calc-acc",
    inherit: "calc-inherit",
    eta: "calc-eta",
    exp: "calc-exp",
    rare: "calc-rare",
    weapon: "calc-weapon",
    onekill: "calc-onekill",
    equipment: "calc-equipment",
    encrypt: "calc-encrypt",
    damage: "calc-damage",
    inner: "calc-inner"
  };

  var INFO_SUBTAB_TO_NAV_ID = {
    updates: "info-updates",
    events: "info-events",
    skill: "info-skill",
    seed: "info-seed",
    battle_buff: "info-battle-buff",
    exp_buff: "info-exp-buff",
    rare_buff: "info-rare-buff",
    eta: "info-eta",
    soul_link: "info-soul",
    crown: "info-crown"
  };

  var SIM_SUBTAB_TO_NAV_ID = {
    avatar: "sim-avatar",
    encrypt: "sim-encrypt",
    enhance: "sim-enhance",
    core: "sim-core",
    relic: "sim-relic",
    siena_aura: "sim-siena-aura",
    siena_amp: "sim-siena-amp",
    eira_hammer: "sim-hammer",
    restat: "sim-restat",
    rates: "sim-rates"
  };

  var BUILD_SUBTAB_TO_NAV_ID = {
    loadout: "build-loadout",
    compare: "build-compare"
  };

  var GUIDE_SUBTAB_TO_NAV_ID = {
    specup: "guide-specup",
    boss: "guide-boss",
    eclipse_craft: "guide-eclipse-craft",
    moncard: "guide-moncard"
  };

  var _questsDb = [];
  var _questsMap = new Map();
  var _eventsUpdates = null;
  var _selectedId = null;
  var _activeView = "quests";
  var _filters = {
    activeCategory: "all",
    activeCycle: "all",
    onlyRequired: false,
    searchQuery: ""
  };
  var _dataSourceLabel = "로컬 내장";
  var _resetTimer = null;
  var _initialized = false;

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

  function showToast(message, variant) {
    var container = $("toastContainer");
    if (!container) return;
    var el = document.createElement("div");
    el.className = "toast" + (variant ? " toast-" + variant : "");
    el.textContent = message;
    container.appendChild(el);
    global.requestAnimationFrame(function () {
      el.classList.add("show");
    });
    global.setTimeout(function () {
      el.classList.remove("show");
      global.setTimeout(function () {
        if (el.parentNode) el.parentNode.removeChild(el);
      }, 240);
    }, 3200);
  }

  function applyTheme(theme) {
    var safeTheme = theme === "light" ? "light" : "dark";
    document.documentElement.setAttribute("data-theme", safeTheme);
    var btn = $("themeToggleBtn");
    if (btn) {
      btn.innerHTML = safeTheme === "dark" ? SUN_SVG : MOON_SVG;
      var label = safeTheme === "dark" ? "라이트 모드로 전환" : "다크 모드로 전환";
      btn.setAttribute("aria-label", label);
      btn.setAttribute("title", label);
    }
  }

  function updateDataSourceBadge(isLive) {
    var badge = $("dataSourceBadge");
    if (!badge) return;
    badge.textContent = _dataSourceLabel;
    badge.classList.toggle("is-live", Boolean(isLive));
  }

  function rebuildMap() {
    _questsMap = global.TWGraph.buildQuestsMap(_questsDb);
  }

  function syncSelectOptions(selectEl) {
    if (!selectEl) return;
    var profiles = global.TWState.getProfiles();
    var active = global.TWState.getActiveProfile();
    selectEl.innerHTML = "";
    profiles.forEach(function (p) {
      var opt = document.createElement("option");
      opt.value = p.id;
      opt.textContent = p.job && p.job !== "미지정" ? (p.name + " · " + p.job) : p.name;
      if (p.id === active.id) opt.selected = true;
      selectEl.appendChild(opt);
    });
  }

  function renderProfileSelect() {
    syncSelectOptions($("profileSelect"));
    syncSelectOptions($("drawerProfileSelect"));
  }

  function populateJobSelect() {
    var select = $("profileJobSelect");
    if (!select) return;
    select.innerHTML = "";
    global.TWState.TW_CHARACTERS.forEach(function (job) {
      var opt = document.createElement("option");
      opt.value = job;
      opt.textContent = job;
      select.appendChild(opt);
    });
  }

  function renderProfileModalList() {
    var list = $("profileList");
    if (!list) return;
    var profiles = global.TWState.getProfiles();
    var active = global.TWState.getActiveProfile();
    var canDelete = profiles.length > 1;

    list.innerHTML = profiles.map(function (p) {
      var isAct = p.id === active.id;
      var permDone = p.completedIds.length;
      var dailyDone = p.dailyDoneIds.length;
      var weeklyDone = p.weeklyDoneIds.length;
      return (
        '<div class="profile-item' + (isAct ? " active" : "") + '">' +
          '<div class="profile-item-info">' +
            "<strong>" + esc(p.name) + (p.job && p.job !== "미지정" ? " · " + esc(p.job) : "") + "</strong>" +
            "<span>1회성/성장 " + permDone + " · 일일 " + dailyDone + " · 주간 " + weeklyDone + "</span>" +
          "</div>" +
          '<div class="profile-item-actions">' +
            (isAct
              ? '<span class="version-pill">활성</span>'
              : '<button type="button" class="btn btn-sm btn-soft" data-action="switch-profile" data-id="' + esc(p.id) + '">전환</button>') +
            '<button type="button" class="btn btn-sm" data-action="edit-profile" data-id="' + esc(p.id) + '">수정</button>' +
            (canDelete
              ? '<button type="button" class="btn btn-sm btn-danger" data-action="delete-profile" data-id="' + esc(p.id) + '">삭제</button>'
              : "") +
          "</div>" +
        "</div>"
      );
    }).join("");
  }

  function resetProfileForm() {
    $("profileEditId").value = "";
    $("profileNameInput").value = "";
    $("profileJobSelect").value = "미지정";
    $("profileFormTitle").textContent = "새 캐릭터 추가";
    $("profileSubmitBtn").textContent = "추가";
    $("profileCancelEditBtn").hidden = true;
  }

  function openProfileModal() {
    if (global.TWNav) global.TWNav.closeAll();
    resetProfileForm();
    renderProfileModalList();
    $("profileModal").classList.add("open");
    $("profileNameInput").focus();
  }

  function closeProfileModal() {
    $("profileModal").classList.remove("open");
    resetProfileForm();
  }

  function computeProgressSummary() {
    var profile = global.TWState.getActiveProfile();
    var permTotal = 0, permDone = 0;
    var dailyTotal = 0, dailyDone = 0;
    var weeklyTotal = 0, weeklyDone = 0;
    var readyDungeons = 0;

    for (var i = 0; i < _questsDb.length; i++) {
      var q = _questsDb[i];
      var done = global.TWState.isDoneNow(q, profile);
      if (q.cycleType === "daily") {
        dailyTotal++;
        if (done) dailyDone++;
      } else if (q.cycleType === "weekly") {
        weeklyTotal++;
        if (done) weeklyDone++;
      } else {
        permTotal++;
        if (done) permDone++;
      }
      if (q.category === "dungeon" && global.TWState.getNodeState(q, _questsMap, profile) !== "locked") {
        readyDungeons++;
      }
    }

    return {
      profile: profile,
      permTotal: permTotal,
      permDone: permDone,
      permPct: permTotal > 0 ? Math.round((permDone / permTotal) * 100) : 0,
      dailyTotal: dailyTotal,
      dailyDone: dailyDone,
      dailyPct: dailyTotal > 0 ? Math.round((dailyDone / dailyTotal) * 100) : 0,
      weeklyTotal: weeklyTotal,
      weeklyDone: weeklyDone,
      weeklyPct: weeklyTotal > 0 ? Math.round((weeklyDone / weeklyTotal) * 100) : 0,
      readyDungeons: readyDungeons
    };
  }

  function updateStats() {
    var s = computeProgressSummary();
    $("statPermanent").textContent = s.permDone + " / " + s.permTotal + " (" + s.permPct + "%)";
    var bar = $("questProgressBar");
    if (bar) bar.style.width = s.permPct + "%";
    $("statDaily").textContent = s.dailyDone + "/" + s.dailyTotal;
    $("statWeekly").textContent = s.weeklyDone + "/" + s.weeklyTotal;
    $("statReadyDungeons").textContent = String(s.readyDungeons);

    $("statDailyBtn").classList.toggle("active", _filters.activeCycle === "daily");
    $("statWeeklyBtn").classList.toggle("active", _filters.activeCycle === "weekly");

    var resetSummary = global.TWState.getNextResetSummary();
    var hintEl = $("resetHint");
    if (hintEl) {
      hintEl.textContent = "KST 리셋 · 일일 " + resetSummary.dailyRemaining;
      hintEl.title = "한국 표준시(KST) 기준 다음 초기화: 일일 " + resetSummary.dailyRemaining + " / 주간(월 00:00) " + resetSummary.weeklyRemaining;
    }
  }

  function renderHome() {
    var host = $("homeContent");
    if (!host) return;
    var s = computeProgressSummary();
    var resetSummary = global.TWState.getNextResetSummary();
    var active = s.profile;
    var profileTitle = active.job && active.job !== "미지정" ? (active.name + " · " + active.job) : active.name;

    var rtSummary = global.TWRoutine && global.TWRoutine.summarizeRoutines
      ? global.TWRoutine.summarizeRoutines(_questsDb, _questsMap, active)
      : null;
    var trackerHtml = global.TWRoutine && global.TWRoutine.renderTrackerHtml
      ? global.TWRoutine.renderTrackerHtml(_questsDb, _questsMap, active)
      : "";
    var readyDisplayCount = rtSummary ? rtSummary.litCount : s.readyDungeons;
    var weekSeedEokText = rtSummary
      ? ((rtSummary.totalEarnedSeedMan / 10000).toLocaleString("ko-KR", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + "억")
      : "0.00억";
    var weekPotEokText = rtSummary
      ? ((rtSummary.potentialSeedMan / 10000).toLocaleString("ko-KR", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + "억")
      : "0.00억";

    var calcSubText = "명중 · 크리티컬 컷라인 판정";
    if (global.TWCalc && typeof global.TWCalc.calculateSummary === "function") {
      var cs = global.TWCalc.calculateSummary();
      var passLabel = cs.highestPassed ? cs.highestPassed.name + " 달성" : "이클립스 도전 준비";
      calcSubText = "명중 " + cs.totalAcc.toLocaleString("ko-KR") + " · 크리 " + cs.totalCrit.toLocaleString("ko-KR") + " · " + passLabel;
    }

    host.innerHTML =
      '<div class="home-hero">' +
        '<div>' +
          '<div class="home-eyebrow">활성 캐릭터 · 2026.12 최신 패치</div>' +
          '<h2 class="home-title">' + esc(profileTitle) + "</h2>" +
          '<p class="home-sub">다음 초기화 · ' + esc(resetSummary.label) + " (KST 기준, 일퀘 월~일 기록·해금 이력 자동 유지)</p>" +
        "</div>" +
        '<div class="home-hero-actions">' +
          '<button type="button" class="btn btn-primary" data-home-route="quests-graph">퀘스트 관계도 열기</button>' +
          '<button type="button" class="btn" id="homeProfileBtn">캐릭터 관리</button>' +
        "</div>" +
      "</div>" +
      '<div class="home-kpi-grid home-kpi-grid-4">' +
        '<div class="home-kpi-card">' +
          '<div class="home-kpi-top"><span>1회성 · 성장 진행률</span><strong>' + s.permDone + " / " + s.permTotal + "</strong></div>" +
          '<div class="progress-track"><div class="progress-fill" style="width:' + s.permPct + '%"></div></div>' +
          '<div class="home-kpi-foot">' + s.permPct + "% 완료</div>" +
        "</div>" +
        '<div class="home-kpi-card">' +
          '<div class="home-kpi-top"><span>오늘의 일일 숙제</span><strong>' + s.dailyDone + " / " + s.dailyTotal + "</strong></div>" +
          '<div class="progress-track"><div class="progress-fill is-daily" style="width:' + s.dailyPct + '%"></div></div>' +
          '<div class="home-kpi-foot">' + (rtSummary ? ("주간 누적 " + rtSummary.dailyWeekDoneDays + "/" + rtSummary.dailyWeekMaxDays + "일") : "매일 KST 00:00 리셋") + "</div>" +
        "</div>" +
        '<div class="home-kpi-card">' +
          '<div class="home-kpi-top"><span>이번 주 주간 숙제</span><strong>' + s.weeklyDone + " / " + s.weeklyTotal + "</strong></div>" +
          '<div class="progress-track"><div class="progress-fill is-weekly" style="width:' + s.weeklyPct + '%"></div></div>' +
          '<div class="home-kpi-foot">' + (rtSummary ? ("횟수 누적 " + rtSummary.weeklyTotalDoneRuns + "/" + rtSummary.weeklyTotalMaxRuns + "회") : "매주 월요일 KST 00:00 리셋") + "</div>" +
        "</div>" +
        '<div class="home-kpi-card is-revenue">' +
          '<div class="home-kpi-top"><span>이번 주 획득 시드</span><strong>' + esc(weekSeedEokText) + "</strong></div>" +
          '<div class="progress-track"><div class="progress-fill" style="width:' + (rtSummary ? Math.min(100, Math.round((rtSummary.totalEarnedSeedMan / Math.max(1, rtSummary.potentialSeedMan)) * 100)) : 0) + '%"></div></div>' +
          '<div class="home-kpi-foot">가능 숙제 최대 약 ' + esc(weekPotEokText) + "</div>" +
        "</div>" +
      "</div>" +
      '<div class="home-section-grid home-section-grid-wide">' +
        '<div class="home-panel">' +
          '<div class="detail-box-title"><h3>일일 · 주간 숙제 &amp; 수익 트래커</h3><span class="meta-hint">갈 수 있는 숙제 ' + readyDisplayCount + "개</span></div>" +
          trackerHtml +
        "</div>" +
        '<div class="home-panel">' +
          '<div class="detail-box-title"><h3>진행 중 이벤트 · 업데이트</h3><button type="button" class="link-btn" data-home-route="info-events">달력 전체 →</button></div>' +
          (function () {
            var eu = (global.TWInfoEventsUpdates && global.TWInfoEventsUpdates.getMergedData)
              ? global.TWInfoEventsUpdates.getMergedData()
              : (_eventsUpdates || { events: [], updates: [] });
            var todayIso = global.TWState && global.TWState.getKstDailyKey ? global.TWState.getKstDailyKey() : "2026-12-22";
            var activeEvs = (eu.events || []).filter(function (ev) {
              return !ev.isLongTerm && ev.endDate >= todayIso;
            }).slice(0, 3);
            var latestUpd = (eu.updates || [])[0];
            var evHtml = activeEvs.length
              ? activeEvs.map(function (ev) {
                  var st = global.TWInfoEventsUpdates ? global.TWInfoEventsUpdates.getEventStatus(ev, todayIso) : { label: "진행 중" };
                  return '<button type="button" class="home-ev-row" data-home-route="info-events"><span>' + esc(ev.title) + '</span><em class="upd-kind-tag is-live">' + esc(st.label) + "</em></button>";
                }).join("")
              : '<div class="muted-note">진행 중인 단기 이벤트가 없습니다.</div>';
            var updHtml = latestUpd
              ? '<button type="button" class="home-ev-row is-upd" data-home-route="info-updates"><span><b class="upd-new-badge" style="margin-right:6px;">UPDATE</b>' + esc(latestUpd.title) + '</span><em class="muted-note">' + esc(latestUpd.date) + "</em></button>"
              : "";
            return '<div class="home-eu-list">' + evHtml + updHtml + "</div>";
          })() +
          '<div class="detail-box-title" style="margin-top:16px;"><h3>빠른 이동</h3><span class="meta-hint">핵심 모듈</span></div>' +
          '<div class="home-quick-grid">' +
            '<button type="button" class="quick-card" data-home-route="build-loadout"><strong>내 캐릭터 스펙</strong><span>7스탯 · 장비 · 어빌 · 효율 비교</span></button>' +
            '<button type="button" class="quick-card" data-home-route="quests-graph"><strong>퀘스트 관계도</strong><span>선행 역추적 · 동선 체크리스트</span></button>' +
            '<button type="button" class="quick-card" data-home-route="sim-avatar"><strong>아바타 시뮬레이터</strong><span>10부위 착용 · 염색 · 내 코디 저장</span></button>' +
            '<button type="button" class="quick-card" data-home-route="info-events"><strong>이벤트 달력</strong><span>월간 기간 바 · D-day · 상시 이벤트</span></button>' +
            '<button type="button" class="quick-card" data-home-route="db-equipment"><strong>장비 DB</strong><span>한계작 총합 · 최대 3개 비교</span></button>' +
            '<button type="button" class="quick-card" data-home-route="db-avatar"><strong>외형 DB</strong><span>아바타 · 확장 무기 · 헤어</span></button>' +
            '<button type="button" class="quick-card" data-home-route="calc-acc"><strong>명중 · 크리티컬</strong><span>' + esc(calcSubText) + "</span></button>" +
            '<button type="button" class="quick-card" data-home-route="guide-specup"><strong>스펙업 가이드</strong><span>만렙 스펙업 · 보스 공략 요약</span></button>' +
            '<button type="button" class="quick-card" data-home-route="guide-moncard"><strong>몬스터카드 제작</strong><span>조합냥이 · 11랭 금카 · 시드 계산</span></button>' +
          "</div>" +
        "</div>" +
      "</div>";
  }

  function renderPlaceholder(route) {
    var host = $("placeholderContent");
    if (!host) return;
    var bullets = Array.isArray(route.bullets) ? route.bullets : [];
    var calcSubText = "명중 · 크리티컬 컷라인 판정";
    if (global.TWCalc && typeof global.TWCalc.calculateSummary === "function") {
      var cs = global.TWCalc.calculateSummary();
      var passLabel = cs.highestPassed ? cs.highestPassed.name + " 달성" : "이클립스 도전 준비";
      calcSubText = "명중 " + cs.totalAcc.toLocaleString("ko-KR") + " · 크리 " + cs.totalCrit.toLocaleString("ko-KR") + " · " + passLabel;
    }

    host.innerHTML =
      '<div class="roadmap-card">' +
        '<span class="roadmap-badge">' + esc(route.badge || "개발 예정") + "</span>" +
        "<h2>" + esc(route.label || "준비 중인 메뉴") + "</h2>" +
        "<p>" + esc(route.desc || "다음 단계에서 순차적으로 구현될 예정입니다.") + "</p>" +
        (bullets.length > 0
          ? '<ul class="roadmap-list">' + bullets.map(function (b) { return "<li>" + esc(b) + "</li>"; }).join("") + "</ul>"
          : "") +
        '<div class="roadmap-actions">' +
          '<button type="button" class="btn btn-primary" data-placeholder-route="quests-graph">퀘스트 관계도로 이동</button>' +
          '<button type="button" class="btn" data-placeholder-route="db-equipment">장비 DB 보기</button>' +
        "</div>" +
      "</div>";
  }

  function syncSheetVisibility() {
    var panel = $("detailPanel");
    var backdrop = $("detailSheetBackdrop");
    var shouldOpen = Boolean(_selectedId && _activeView === "quests");
    if (panel) panel.classList.toggle("is-sheet-open", shouldOpen);
    if (backdrop) backdrop.classList.toggle("open", shouldOpen);
  }

  function renderAll() {
    global.TWGraph.render({
      stage: $("graphStage"),
      questsDb: _questsDb,
      filters: _filters,
      selectedId: _selectedId
    });
    updateStats();
    var selectedNode = _selectedId ? _questsMap.get(_selectedId) : null;
    if (selectedNode) {
      global.TWDetail.render({
        panel: $("detailPanel"),
        node: selectedNode,
        questsDb: _questsDb,
        questsMap: _questsMap
      });
    } else {
      global.TWDetail.renderEmpty($("detailPanel"));
    }
    syncSheetVisibility();
    if (_activeView === "home") renderHome();
  }

  function selectNode(id, shouldScroll) {
    if (!id || !_questsMap.has(id)) {
      _selectedId = null;
      global.TWGraph.applyHighlight($("graphStage"), _questsDb, _questsMap, null);
      global.TWDetail.renderEmpty($("detailPanel"));
      syncSheetVisibility();
      return;
    }
    _selectedId = id;
    global.TWGraph.applyHighlight($("graphStage"), _questsDb, _questsMap, _selectedId);
    global.TWDetail.render({
      panel: $("detailPanel"),
      node: _questsMap.get(id),
      questsDb: _questsDb,
      questsMap: _questsMap
    });
    syncSheetVisibility();
    if (shouldScroll) {
      global.TWGraph.scrollToNode($("graphStage"), id);
    }
  }

  function showView(viewKey) {
    _activeView = viewKey;
    if (viewKey !== "sim" && global.TWAvatarSim && global.TWAvatarSim.unmount) {
      global.TWAvatarSim.unmount();
    }
    document.querySelectorAll(".app-view").forEach(function (view) {
      view.hidden = view.id !== "view-" + viewKey;
    });
    if (viewKey !== "quests") {
      var panel = $("detailPanel");
      var backdrop = $("detailSheetBackdrop");
      if (panel) panel.classList.remove("is-sheet-open");
      if (backdrop) backdrop.classList.remove("open");
    }
    if (viewKey === "quests") {
      global.requestAnimationFrame(function () {
        global.TWGraph.drawEdges($("graphStage"), _questsDb, _questsMap);
        global.TWGraph.applyHighlight($("graphStage"), _questsDb, _questsMap, _selectedId);
      });
      syncSheetVisibility();
    } else if (viewKey === "calc") {
      if (global.TWCalc) global.TWCalc.render();
    } else if (viewKey === "items") {
      if (global.TWItems) global.TWItems.render();
    } else if (viewKey === "info") {
      if (global.TWInfo) global.TWInfo.render();
    } else if (viewKey === "sim") {
      if (global.TWSim) global.TWSim.render();
    } else if (viewKey === "build") {
      if (global.TWBuild) global.TWBuild.render();
    } else if (viewKey === "guide") {
      if (global.TWGuide) global.TWGuide.render();
    } else if (viewKey === "home") {
      renderHome();
    }
  }

  function handleRoute(route) {
    if (!route) return;
    if (route.view === "home") {
      showView("home");
    } else if (route.view === "build") {
      showView("build");
      if (route.subTab && global.TWBuild && global.TWBuild.setActiveSubTab) {
        global.TWBuild.setActiveSubTab(route.subTab);
      }
    } else if (route.view === "quests") {
      if (route.cycle) {
        _filters.activeCycle = route.cycle;
        $("cycleFilter").value = route.cycle;
      }
      showView("quests");
      renderAll();
    } else if (route.view === "items") {
      showView("items");
      if (route.subTab && global.TWItems) {
        global.TWItems.setActiveSubTab(route.subTab);
      }
    } else if (route.view === "calc") {
      showView("calc");
      if (route.subTab && global.TWCalc && global.TWCalc.setActiveSubTab) {
        global.TWCalc.setActiveSubTab(route.subTab);
      }
    } else if (route.view === "info") {
      showView("info");
      if (route.subTab && global.TWInfo && global.TWInfo.setActiveSubTab) {
        global.TWInfo.setActiveSubTab(route.subTab);
      }
    } else if (route.view === "sim") {
      showView("sim");
      if (route.subTab && global.TWSim && global.TWSim.setActiveSubTab) {
        global.TWSim.setActiveSubTab(route.subTab);
      }
    } else if (route.view === "guide") {
      showView("guide");
      if (route.subTab && global.TWGuide && global.TWGuide.setActiveSubTab) {
        global.TWGuide.setActiveSubTab(route.subTab);
      }
    } else if (route.view === "placeholder") {
      renderPlaceholder(route);
      showView("placeholder");
    }
  }

  function switchTab(tabKey) {
    if (tabKey === "quests") {
      if (global.TWNav) global.TWNav.setActiveRoute({ groupKey: "quests", itemId: "quests-graph" });
      showView("quests");
    } else if (tabKey === "items") {
      var sub = global.TWItems ? global.TWItems.getActiveSubTab() : "equipment";
      if (global.TWNav) global.TWNav.setActiveRoute({ groupKey: "db", itemId: SUBTAB_TO_NAV_ID[sub] || "db-equipment" });
      showView("items");
    } else if (tabKey === "calc") {
      var cSub = global.TWCalc && global.TWCalc.getActiveSubTab ? global.TWCalc.getActiveSubTab() : "hit";
      if (global.TWNav) global.TWNav.setActiveRoute({ groupKey: "calc", itemId: CALC_SUBTAB_TO_NAV_ID[cSub] || "calc-acc" });
      showView("calc");
    } else if (tabKey === "info") {
      var iSub = global.TWInfo && global.TWInfo.getActiveSubTab ? global.TWInfo.getActiveSubTab() : "skill";
      if (global.TWNav) global.TWNav.setActiveRoute({ groupKey: "info", itemId: INFO_SUBTAB_TO_NAV_ID[iSub] || "info-skill" });
      showView("info");
    } else if (tabKey === "sim") {
      var sSub = global.TWSim && global.TWSim.getActiveSubTab ? global.TWSim.getActiveSubTab() : "encrypt";
      if (global.TWNav) global.TWNav.setActiveRoute({ groupKey: "sim", itemId: SIM_SUBTAB_TO_NAV_ID[sSub] || "sim-encrypt" });
      showView("sim");
    } else if (tabKey === "build") {
      var bSub = global.TWBuild && global.TWBuild.getActiveSubTab ? global.TWBuild.getActiveSubTab() : "loadout";
      if (global.TWNav) global.TWNav.setActiveRoute({ groupKey: "build", itemId: BUILD_SUBTAB_TO_NAV_ID[bSub] || "build-loadout" });
      showView("build");
    } else if (tabKey === "guide") {
      var gSub = global.TWGuide && global.TWGuide.getActiveSubTab ? global.TWGuide.getActiveSubTab() : "specup";
      if (global.TWNav) global.TWNav.setActiveRoute({ groupKey: "guide", itemId: GUIDE_SUBTAB_TO_NAV_ID[gSub] || "guide-specup" });
      showView("guide");
    } else if (tabKey === "home") {
      if (global.TWNav) global.TWNav.setActiveRoute({ groupKey: "home", itemId: "home" });
      showView("home");
    }
  }

  function setCycleFilter(cycle) {
    _filters.activeCycle = cycle;
    $("cycleFilter").value = cycle;
    renderAll();
    if (global.TWNav && _activeView === "quests") {
      global.TWNav.setActiveRoute({
        groupKey: "quests",
        itemId: cycle === "daily" ? "quests-daily" : "quests-graph"
      });
    }
  }

  function downloadJsonFile(data, filename) {
    var blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json;charset=utf-8" });
    var url = URL.createObjectURL(blob);
    var a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  function closeDataMenu() {
    var pop = $("dataMenuPopover");
    var btn = $("dataMenuBtn");
    if (pop) pop.classList.remove("open");
    if (btn) btn.setAttribute("aria-expanded", "false");
  }

  function runResetDaily() {
    global.TWState.manualReset("daily", _questsDb);
    renderAll();
    closeDataMenu();
    if (global.TWNav) global.TWNav.closeDrawer();
    showToast("일일 숙제 체크를 초기화했습니다. (해금 이력 유지)", "success");
  }

  function runResetWeekly() {
    global.TWState.manualReset("weekly", _questsDb);
    renderAll();
    closeDataMenu();
    if (global.TWNav) global.TWNav.closeDrawer();
    showToast("주간 숙제 체크를 초기화했습니다. (해금 이력 유지)", "success");
  }

  function runResetAll() {
    var active = global.TWState.getActiveProfile();
    if (!global.confirm("'" + active.name + "' 캐릭터의 모든 완료·해금·동선 기록을 초기화할까요?")) return;
    global.TWState.manualReset("all", _questsDb);
    renderAll();
    closeDataMenu();
    if (global.TWNav) global.TWNav.closeDrawer();
    showToast("'" + active.name + "' 진행도를 초기화했습니다.", "warn");
  }

  function runExportBackup() {
    var backup = global.TWState.exportBackup();
    var stamp = global.TWState.getKstDailyKey();
    downloadJsonFile(backup, "tw_progress_backup_" + stamp + ".json");
    closeDataMenu();
    if (global.TWNav) global.TWNav.closeDrawer();
    showToast("전체 진행도 백업 파일을 저장했습니다.", "success");
  }

  function runAutoResetCheck(showNotification) {
    var res = global.TWState.checkAutoReset(_questsDb);
    if (res.dailyReset || res.weeklyReset) {
      if (showNotification) {
        var msgParts = [];
        if (res.dailyReset) msgParts.push("일일 숙제");
        if (res.weeklyReset) msgParts.push("주간 숙제");
        showToast("KST 자정이 지나 " + msgParts.join(" · ") + "가 초기화되었습니다. (해금 이력 유지)", "success");
      }
      renderAll();
    } else {
      updateStats();
    }
  }

  async function fetchJsonArray(url, fallbackArr) {
    try {
      var res = await global.fetch(url, { cache: "no-store" });
      if (!res.ok) throw new Error("HTTP " + res.status);
      var parsed = await res.json();
      if (!Array.isArray(parsed)) throw new Error("JSON must be an array");
      return { data: parsed, live: true };
    } catch (_) {
      return { data: Array.isArray(fallbackArr) ? fallbackArr : [], live: false };
    }
  }

  async function fetchJsonObject(url, fallbackObj) {
    try {
      var res = await global.fetch(url, { cache: "no-store" });
      if (!res.ok) throw new Error("HTTP " + res.status);
      var parsed = await res.json();
      if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
        throw new Error("JSON must be an object");
      }
      return { data: parsed, live: true };
    } catch (_) {
      return { data: fallbackObj && typeof fallbackObj === "object" ? fallbackObj : null, live: false };
    }
  }

  async function loadAllData() {
    var fb = global.TW_FALLBACK_DATA || {};
    var results = await Promise.all([
      fetchJsonArray("./data/quests.json", fb.quests),
      fetchJsonArray("./data/items.json", fb.items),
      fetchJsonArray("./data/abilities.json", fb.abilities),
      fetchJsonArray("./data/options.json", fb.options),
      fetchJsonObject("./data/calc-hit.json", fb.calcHit),
      fetchJsonObject("./data/calc-buffs.json", fb.calcBuffs),
      fetchJsonObject("./data/calc-phase-a.json", fb.calcPhaseA),
      fetchJsonObject("./data/calc-phase-b.json", fb.calcPhaseB),
      fetchJsonObject("./data/calc-damage.json", fb.calcDamage),
      fetchJsonArray("./data/info-skills.json", fb.infoSkills),
      fetchJsonObject("./data/info-pages.json", fb.infoPages),
      fetchJsonObject("./data/sim-data.json", fb.simData),
      fetchJsonObject("./data/guide-data.json", fb.guideData),
      fetchJsonObject("./data/calc-inner.json", fb.calcInner),
      fetchJsonObject("./data/cosmetics.json", fb.cosmetics),
      fetchJsonObject("./data/events-updates.json", fb.eventsUpdates),
      fetchJsonObject("./data/avatar-sim-manifest.json", fb.avatarSimManifest),
      fetchJsonObject("./data/moncard-guide.json", fb.moncardGuide)
    ]);
    _questsDb = results[0].data;
    _eventsUpdates = results[15].data;
    _dataSourceLabel = results[0].live ? "JSON" : "로컬 내장";
    updateDataSourceBadge(results[0].live);
    rebuildMap();
    return {
      items: results[1].data,
      abilities: results[2].data,
      options: results[3].data,
      calcHit: results[4].data,
      calcBuffs: results[5].data,
      calcPhaseA: results[6].data,
      calcPhaseB: results[7].data,
      calcDamage: results[8].data,
      infoSkills: results[9].data,
      infoPages: results[10].data,
      simData: results[11].data,
      guideData: results[12].data,
      calcInner: results[13].data,
      cosmetics: results[14].data,
      eventsUpdates: results[15].data,
      avatarSimManifest: results[16].data,
      moncardGuide: results[17].data
    };
  }

  function syncModulesAfterProfileChange() {
    if (global.TWBuild) global.TWBuild.render();
    if (global.TWCalc) global.TWCalc.render();
    if (global.TWItems) global.TWItems.render();
    if (global.TWGuide) global.TWGuide.render();
  }

  function handleProfileSwitch(profileId) {
    global.TWState.setActiveProfile(profileId);
    runAutoResetCheck(false);
    renderProfileSelect();
    renderAll();
    syncModulesAfterProfileChange();
    var active = global.TWState.getActiveProfile();
    showToast("캐릭터 전환: " + active.name, "success");
  }

  function bindEvents() {
    $("brandHomeBtn").addEventListener("click", function () {
      if (global.TWNav) global.TWNav.triggerRouteById("home");
    });

    // Theme toggle
    $("themeToggleBtn").addEventListener("click", function () {
      var next = global.TWState.getTheme() === "dark" ? "light" : "dark";
      global.TWState.setTheme(next);
      applyTheme(next);
    });

    // Profile switchers & modal
    $("profileSelect").addEventListener("change", function (e) { handleProfileSwitch(e.target.value); });
    $("drawerProfileSelect").addEventListener("change", function (e) { handleProfileSwitch(e.target.value); });

    if ($("openMyBuildBtn")) {
      $("openMyBuildBtn").addEventListener("click", function () {
        if (global.TWNav) global.TWNav.triggerRouteById("build-loadout");
        else showView("build");
      });
    }
    if ($("drawerOpenMyBuildBtn")) {
      $("drawerOpenMyBuildBtn").addEventListener("click", function () {
        if (global.TWNav) {
          global.TWNav.closeDrawer();
          global.TWNav.triggerRouteById("build-loadout");
        } else {
          showView("build");
        }
      });
    }
    $("openProfileModalBtn").addEventListener("click", openProfileModal);
    $("drawerOpenProfileBtn").addEventListener("click", openProfileModal);
    $("closeProfileModalBtn").addEventListener("click", closeProfileModal);
    $("profileModal").addEventListener("click", function (e) {
      if (e.target === $("profileModal")) closeProfileModal();
    });

    $("profileList").addEventListener("click", function (e) {
      var btn = e.target.closest("[data-action]");
      if (!btn) return;
      var action = btn.dataset.action;
      var id = btn.dataset.id;
      if (action === "switch-profile") {
        global.TWState.setActiveProfile(id);
        renderProfileSelect();
        renderProfileModalList();
        renderAll();
        syncModulesAfterProfileChange();
      } else if (action === "edit-profile") {
        var target = global.TWState.getProfiles().find(function (p) { return p.id === id; });
        if (!target) return;
        $("profileEditId").value = target.id;
        $("profileNameInput").value = target.name;
        $("profileJobSelect").value = target.job || "미지정";
        $("profileFormTitle").textContent = "캐릭터 수정";
        $("profileSubmitBtn").textContent = "저장";
        $("profileCancelEditBtn").hidden = false;
        $("profileNameInput").focus();
      } else if (action === "delete-profile") {
        var prof = global.TWState.getProfiles().find(function (p) { return p.id === id; });
        if (!prof) return;
        if (!global.confirm("'" + prof.name + "' 캐릭터와 모든 진행도를 삭제할까요?")) return;
        if (global.TWState.deleteProfile(id)) {
          renderProfileSelect();
          renderProfileModalList();
          renderAll();
          syncModulesAfterProfileChange();
          showToast("캐릭터가 삭제되었습니다.", "warn");
        }
      }
    });

    $("profileCancelEditBtn").addEventListener("click", resetProfileForm);

    $("profileForm").addEventListener("submit", function (e) {
      e.preventDefault();
      var editId = $("profileEditId").value;
      var name = $("profileNameInput").value.trim();
      var job = $("profileJobSelect").value;
      if (!name) return;

      if (editId) {
        global.TWState.updateProfile(editId, { name: name, job: job });
        showToast("캐릭터 정보가 수정되었습니다.", "success");
      } else {
        global.TWState.addProfile(name, job);
        showToast("새 캐릭터 '" + name + "' 추가 및 전환 완료", "success");
      }
      resetProfileForm();
      renderProfileSelect();
      renderProfileModalList();
      renderAll();
      syncModulesAfterProfileChange();
    });

    // Data & Reset popover menu
    $("dataMenuBtn").addEventListener("click", function (e) {
      e.stopPropagation();
      if (global.TWNav) global.TWNav.closeMegaMenu();
      var pop = $("dataMenuPopover");
      var isOpen = pop.classList.toggle("open");
      $("dataMenuBtn").setAttribute("aria-expanded", String(isOpen));
    });

    document.addEventListener("click", function (e) {
      if (!e.target.closest(".menu-wrap")) closeDataMenu();
    });

    $("exportDbBtn").addEventListener("click", function () {
      downloadJsonFile(_questsDb, "quests.json");
      closeDataMenu();
      showToast("quests.json 내보내기 완료", "success");
    });

    $("jsonImportInput").addEventListener("change", function (e) {
      var file = e.target.files[0];
      e.target.value = "";
      if (!file) return;
      var reader = new FileReader();
      reader.onload = function (ev) {
        try {
          var parsed = JSON.parse(ev.target.result);
          if (!Array.isArray(parsed)) throw new Error("배열 형식이어야 합니다.");
          _questsDb = parsed;
          _selectedId = null;
          _dataSourceLabel = "사용자 JSON";
          updateDataSourceBadge(true);
          rebuildMap();
          if (global.TWItems) global.TWItems.setQuestsMap(_questsMap);
          renderAll();
          closeDataMenu();
          if (global.TWNav) global.TWNav.closeDrawer();
          showToast("퀘스트 DB " + parsed.length + "건을 불러왔습니다.", "success");
        } catch (_) {
          showToast("유효한 quests.json 배열 파일이 아닙니다.", "warn");
        }
      };
      reader.readAsText(file);
    });

    $("exportBackupBtn").addEventListener("click", runExportBackup);

    $("backupImportInput").addEventListener("change", function (e) {
      var file = e.target.files[0];
      e.target.value = "";
      if (!file) return;
      var reader = new FileReader();
      reader.onload = function (ev) {
        try {
          var parsed = JSON.parse(ev.target.result);
          global.TWState.importBackup(parsed);
          applyTheme(global.TWState.getTheme());
          runAutoResetCheck(false);
          renderProfileSelect();
          renderAll();
          syncModulesAfterProfileChange();
          closeDataMenu();
          if (global.TWNav) global.TWNav.closeDrawer();
          showToast("진행도 백업을 복원했습니다.", "success");
        } catch (err) {
          showToast(err.message || "진행도 백업 복원에 실패했습니다.", "warn");
        }
      };
      reader.readAsText(file);
    });

    $("resetDailyBtn").addEventListener("click", runResetDaily);
    $("resetWeeklyBtn").addEventListener("click", runResetWeekly);
    $("resetAllBtn").addEventListener("click", runResetAll);
    if ($("lockAppBtn")) {
      $("lockAppBtn").addEventListener("click", function () {
        closeDataMenu();
        if (global.TWNav) global.TWNav.closeDrawer();
        if (global.TWAuthGate && global.TWAuthGate.lock) global.TWAuthGate.lock();
      });
    }

    // Drawer quick util buttons
    $("mobileDrawer").addEventListener("click", function (e) {
      var btn = e.target.closest("[data-drawer-action]");
      if (!btn) return;
      var act = btn.dataset.drawerAction;
      if (act === "reset-daily") runResetDaily();
      else if (act === "reset-weekly") runResetWeekly();
      else if (act === "reset-all") runResetAll();
      else if (act === "export-backup") runExportBackup();
      else if (act === "lock-app") {
        if (global.TWNav) global.TWNav.closeDrawer();
        if (global.TWAuthGate && global.TWAuthGate.lock) global.TWAuthGate.lock();
      }
    });

    // Home dashboard events
    $("homeContent").addEventListener("click", function (e) {
      if (e.target.closest("#homeProfileBtn")) {
        openProfileModal();
        return;
      }
      var dayBtn = e.target.closest("[data-rt-day]");
      if (dayBtn) {
        var dq = _questsMap.get(dayBtn.dataset.rtDay);
        if (dq) {
          global.TWState.toggleRoutineDailyDay(dq, Number(dayBtn.dataset.dayIdx));
          renderAll();
        }
        return;
      }
      var stepBtn = e.target.closest("[data-rt-step]");
      if (stepBtn) {
        var sq = _questsMap.get(stepBtn.dataset.rtStep);
        if (sq) {
          var rt = global.TWState.getRoutineState();
          var curC = Number(rt.weeklyCounts[sq.id]) || 0;
          var maxC = Number(stepBtn.dataset.max) || 1;
          var delta = Number(stepBtn.dataset.delta) || 0;
          global.TWState.setRoutineWeeklyCount(sq, curC + delta, maxC);
          renderAll();
        }
        return;
      }
      var maxBtn = e.target.closest("[data-rt-max]");
      if (maxBtn) {
        var mq = _questsMap.get(maxBtn.dataset.rtMax);
        if (mq) {
          var rt2 = global.TWState.getRoutineState();
          var cur2 = Number(rt2.weeklyCounts[mq.id]) || 0;
          var max2 = Number(maxBtn.dataset.max) || 1;
          global.TWState.setRoutineWeeklyCount(mq, cur2 >= max2 ? 0 : max2, max2);
          renderAll();
        }
        return;
      }
      var cycBtn = e.target.closest("[data-rt-cycle]");
      if (cycBtn) {
        global.TWState.saveRoutineOptions({ cycleFilter: cycBtn.dataset.rtCycle });
        renderHome();
        return;
      }
      var routeBtn = e.target.closest("[data-home-route]");
      if (routeBtn && global.TWNav) {
        global.TWNav.triggerRouteById(routeBtn.dataset.homeRoute);
        return;
      }
      var guideBossBtn = e.target.closest("[data-home-guide-boss]");
      if (guideBossBtn) {
        openBossGuide(guideBossBtn.dataset.homeGuideBoss);
        return;
      }
      var jumpBtn = e.target.closest("[data-home-jump-quest]");
      if (jumpBtn) {
        if (global.TWNav) global.TWNav.setActiveRoute({ groupKey: "quests", itemId: "quests-graph" });
        showView("quests");
        selectNode(jumpBtn.dataset.homeJumpQuest, true);
      }
    });

    $("homeContent").addEventListener("change", function (e) {
      var optChk = e.target.closest("[data-rt-opt]");
      if (optChk) {
        var patch = {};
        patch[optChk.dataset.rtOpt] = Boolean(optChk.checked);
        global.TWState.saveRoutineOptions(patch);
        renderHome();
        return;
      }
      var chk = e.target.closest("[data-home-toggle]");
      if (!chk) return;
      var q = _questsMap.get(chk.dataset.homeToggle);
      if (q) {
        global.TWState.toggleComplete(q);
        renderAll();
      }
    });

    // Placeholder navigation buttons
    $("placeholderContent").addEventListener("click", function (e) {
      var btn = e.target.closest("[data-placeholder-route]");
      if (btn && global.TWNav) {
        global.TWNav.triggerRouteById(btn.dataset.placeholderRoute);
      }
    });

    // Toolbar filters
    $("searchInput").addEventListener("input", function (e) {
      _filters.searchQuery = e.target.value.trim().toLowerCase();
      renderAll();
    });

    $("reqToggle").addEventListener("click", function () {
      _filters.onlyRequired = !_filters.onlyRequired;
      $("reqToggle").classList.toggle("active", _filters.onlyRequired);
      $("reqToggle").setAttribute("aria-pressed", String(_filters.onlyRequired));
      renderAll();
    });

    $("cycleFilter").addEventListener("change", function (e) {
      setCycleFilter(e.target.value);
    });

    document.querySelectorAll(".cat-chips .chip").forEach(function (chip) {
      chip.addEventListener("click", function () {
        document.querySelectorAll(".cat-chips .chip").forEach(function (c) { c.classList.remove("active"); });
        chip.classList.add("active");
        _filters.activeCategory = chip.dataset.cat;
        renderAll();
      });
    });

    $("statDailyBtn").addEventListener("click", function () {
      setCycleFilter(_filters.activeCycle === "daily" ? "all" : "daily");
    });

    $("statWeeklyBtn").addEventListener("click", function () {
      setCycleFilter(_filters.activeCycle === "weekly" ? "all" : "weekly");
    });

    // Mobile tier quick-jump chips
    $("mobileTierJump").addEventListener("click", function (e) {
      var btn = e.target.closest("[data-tier-jump]");
      if (!btn) return;
      var tierIdx = Number(btn.dataset.tierJump);
      var cols = $("graphStage").querySelectorAll(".tier-col");
      var targetCol = cols[tierIdx];
      if (!targetCol) {
        showToast("현재 필터에 해당 단계가 없습니다.");
        return;
      }
      targetCol.scrollIntoView({ behavior: "smooth", inline: "start", block: "nearest" });
      $("mobileTierJump").querySelectorAll(".tier-jump-chip").forEach(function (c) {
        c.classList.toggle("active", c === btn);
      });
    });

    // Graph area delegation (click + keyboard)
    $("graphScroll").addEventListener("click", function (e) {
      var check = e.target.closest('[data-action="toggle-complete"]');
      if (check) {
        e.stopPropagation();
        var quest = _questsMap.get(check.dataset.id);
        if (quest) {
          global.TWState.toggleComplete(quest);
          renderAll();
        }
        return;
      }
      if (e.target.closest(".stamp-check-label")) {
        e.stopPropagation();
        return;
      }
      var card = e.target.closest(".node-card");
      if (card) {
        e.stopPropagation();
        selectNode(card.dataset.id, false);
        return;
      }
      selectNode(null, false);
    });

    $("graphScroll").addEventListener("keydown", function (e) {
      if (e.key !== "Enter" && e.key !== " ") return;
      var card = e.target.closest(".node-card");
      if (!card || e.target.classList.contains("node-check")) return;
      e.preventDefault();
      selectNode(card.dataset.id, false);
    });

    // Mobile bottom-sheet backdrop
    $("detailSheetBackdrop").addEventListener("click", function () {
      selectNode(null, false);
    });

    // Detail panel delegation
    $("detailPanel").addEventListener("click", function (e) {
      var target = e.target.closest("[data-action]");
      if (!target) return;
      var action = target.dataset.action;
      var id = target.dataset.id;

      if (action === "close-detail") {
        selectNode(null, false);
      } else if (action === "toggle-complete") {
        var q = _questsMap.get(id);
        if (q) {
          global.TWState.toggleComplete(q);
          renderAll();
        }
      } else if (action === "complete-ancestors") {
        var targetNode = _questsMap.get(id);
        if (targetNode) {
          var ancNodes = Array.from(global.TWGraph.getAncestors(id, _questsMap))
            .map(function (aid) { return _questsMap.get(aid); })
            .filter(Boolean);
          global.TWState.completeWithAncestors(targetNode, ancNodes);
          renderAll();
          showToast("선행 퀘스트 일괄 반영 완료 (반복 숙제는 해금 이력만 유지)", "success");
        }
      } else if (action === "toggle-achieved") {
        var achievedNow = global.TWState.toggleAchieved(id);
        renderAll();
        showToast(achievedNow ? "해금 이력을 유지 상태로 변경했습니다." : "해금 이력을 해제했습니다.", achievedNow ? "success" : "warn");
      } else if (action === "toggle-all-steps") {
        var qAll = _questsMap.get(id);
        if (qAll) {
          global.TWState.toggleAllSteps(qAll);
          renderAll();
        }
      } else if (action === "select-node") {
        selectNode(id, true);
      } else if (action === "open-boss-guide") {
        openBossGuide(target.dataset.bossId);
      } else if (action === "preview-item") {
        var itemId = target.dataset.itemId;
        if (global.TWItems && global.TWItems.openItemModalById(itemId)) return;
        var label = global.TWGraph.getRewardItemLabel(itemId);
        showToast(label + " — 아이템 DB에서 해당 ID를 찾지 못했습니다.", "warn");
      }
    });

    $("detailPanel").addEventListener("change", function (e) {
      var stepInput = e.target.closest('[data-action="toggle-step"]');
      if (!stepInput) return;
      var q = _questsMap.get(stepInput.dataset.id);
      if (q) {
        global.TWState.toggleStep(q, Number(stepInput.dataset.step));
        renderAll();
      }
    });

    // Global keyboard shortcuts & resize
    global.addEventListener("keydown", function (e) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        if (_activeView === "items" && global.TWItems) {
          global.TWItems.focusSearch();
        } else {
          if (_activeView !== "quests") {
            if (global.TWNav) global.TWNav.setActiveRoute({ groupKey: "quests", itemId: "quests-graph" });
            showView("quests");
          }
          $("searchInput").focus();
          $("searchInput").select();
        }
      } else if (e.key === "Escape") {
        if (global.TWGuide && global.TWGuide.closeLightbox && global.TWGuide.closeLightbox()) {
          return;
        } else if (global.TWMonCard && global.TWMonCard.closeLightbox()) {
          return;
        } else if (global.TWItems && global.TWItems.hasOpenModal()) {
          global.TWItems.closeAllModals();
        } else if ($("profileModal").classList.contains("open")) {
          closeProfileModal();
        } else if (global.TWNav && global.TWNav.hasOpenOverlay()) {
          global.TWNav.closeAll();
        } else if ($("dataMenuPopover").classList.contains("open")) {
          closeDataMenu();
        } else if (_selectedId) {
          selectNode(null, false);
        }
      }
    });

    global.addEventListener("resize", function () {
      if (_activeView === "quests") {
        global.TWGraph.drawEdges($("graphStage"), _questsDb, _questsMap);
        global.TWGraph.applyHighlight($("graphStage"), _questsDb, _questsMap, _selectedId);
      }
    });

    // Quest Graph Zoom Controls
    var zoomOutBtn = $("zoomOutBtn");
    var zoomFitBtn = $("zoomFitBtn");
    var zoomResetBtn = $("zoomResetBtn");
    var zoomInBtn = $("zoomInBtn");
    function syncZoomLabel(z) {
      if (zoomResetBtn) zoomResetBtn.textContent = Math.round(z * 100) + "%";
    }
    if (global.TWGraph && global.TWGraph.setOnZoomChange) {
      global.TWGraph.setOnZoomChange(syncZoomLabel);
    }
    if (zoomOutBtn) zoomOutBtn.addEventListener("click", function () { global.TWGraph.zoomOut(); });
    if (zoomInBtn) zoomInBtn.addEventListener("click", function () { global.TWGraph.zoomIn(); });
    if (zoomResetBtn) zoomResetBtn.addEventListener("click", function () { global.TWGraph.resetZoom(); });
    if (zoomFitBtn) zoomFitBtn.addEventListener("click", function () { global.TWGraph.fitAll($("graphScroll"), $("graphStage")); });

    document.addEventListener("visibilitychange", function () {
      if (!document.hidden) runAutoResetCheck(true);
    });
  }

  async function init() {
    var phase2Data = await loadAllData();
    global.TWState.load(_questsDb);
    applyTheme(global.TWState.getTheme());
    var logoSlot = $("brandLogoSlot");
    if (logoSlot && global.TWIcons) logoSlot.innerHTML = global.TWIcons.brandLogo;
    populateJobSelect();
    renderProfileSelect();

    if (global.TWCalcBuff) {
      global.TWCalcBuff.init({
        buffData: phase2Data.calcBuffs,
        onToast: showToast
      });
    }

    if (global.TWCalcPhaseA) {
      global.TWCalcPhaseA.init({
        data: phase2Data.calcPhaseA,
        items: phase2Data.items,
        onToast: showToast
      });
    }

    if (global.TWCalcPhaseB) {
      global.TWCalcPhaseB.init({
        data: phase2Data.calcPhaseB,
        items: phase2Data.items,
        onToast: showToast,
        onSwitchSubTab: function (subTabKey) {
          if (global.TWCalc && global.TWCalc.setActiveSubTab) {
            global.TWCalc.setActiveSubTab(subTabKey);
          }
        }
      });
    }

    if (global.TWCalcDamage) {
      global.TWCalcDamage.init({
        data: phase2Data.calcDamage,
        items: phase2Data.items,
        onToast: showToast
      });
    }

    if (global.TWCalcInner) {
      global.TWCalcInner.init({
        innerData: phase2Data.calcInner,
        simData: phase2Data.simData,
        infoPages: phase2Data.infoPages,
        onJumpToQuest: function (questId) {
          if (global.TWNav) global.TWNav.setActiveRoute({ groupKey: "quests", itemId: "quests-graph" });
          showView("quests");
          selectNode(questId, true);
        },
        onOpenInfoTab: function (infoSubTab) {
          if (global.TWNav) global.TWNav.setActiveRoute({ groupKey: "info", itemId: INFO_SUBTAB_TO_NAV_ID[infoSubTab] || "info-skill" });
          showView("info");
          if (global.TWInfo && global.TWInfo.setActiveSubTab) global.TWInfo.setActiveSubTab(infoSubTab || "soul_link");
        },
        onToast: showToast
      });
    }

    if (global.TWInfo) {
      global.TWInfo.init({
        skills: phase2Data.infoSkills,
        infoPages: phase2Data.infoPages,
        eventsUpdates: phase2Data.eventsUpdates,
        onSubTabChange: function (subTab) {
          if (global.TWNav && _activeView === "info") {
            global.TWNav.setActiveRoute({
              groupKey: "info",
              itemId: INFO_SUBTAB_TO_NAV_ID[subTab] || "info-skill"
            });
          }
        },
        onOpenCalcTab: function (calcSubTab) {
          if (global.TWNav) {
            global.TWNav.setActiveRoute({
              groupKey: "calc",
              itemId: CALC_SUBTAB_TO_NAV_ID[calcSubTab] || "calc-acc"
            });
          }
          showView("calc");
          if (global.TWCalc && global.TWCalc.setActiveSubTab) {
            global.TWCalc.setActiveSubTab(calcSubTab || "hit");
          }
        },
        onToast: showToast
      });
    }

    if (global.TWAvatarSim) {
      global.TWAvatarSim.init({
        manifest: phase2Data.avatarSimManifest,
        cosmetics: phase2Data.cosmetics,
        items: phase2Data.items,
        onOpenDbTab: function (dbTab) {
          if (global.TWNav) global.TWNav.setActiveRoute({ groupKey: "db", itemId: SUBTAB_TO_NAV_ID[dbTab] || "db-avatar" });
          showView("items");
          if (global.TWItems && global.TWItems.setActiveSubTab) global.TWItems.setActiveSubTab(dbTab || "avatar");
        },
        onToast: showToast
      });
    }

    if (global.TWSim) {
      global.TWSim.init({
        data: phase2Data.simData,
        onSubTabChange: function (subTab) {
          if (global.TWNav && _activeView === "sim") {
            global.TWNav.setActiveRoute({
              groupKey: "sim",
              itemId: SIM_SUBTAB_TO_NAV_ID[subTab] || "sim-encrypt"
            });
          }
        },
        onToast: showToast
      });
    }

    if (global.TWGuide) {
      global.TWGuide.init({
        data: phase2Data.guideData,
        moncardGuide: phase2Data.moncardGuide,
        onSubTabChange: function (subTab) {
          if (global.TWNav && _activeView === "guide") {
            global.TWNav.setActiveRoute({
              groupKey: "guide",
              itemId: GUIDE_SUBTAB_TO_NAV_ID[subTab] || "guide-specup"
            });
          }
        },
        onJumpToQuest: function (questId) {
          if (global.TWNav) global.TWNav.setActiveRoute({ groupKey: "quests", itemId: "quests-graph" });
          showView("quests");
          selectNode(questId, true);
        },
        onOpenCalcTab: function (calcSubTab) {
          if (global.TWNav) global.TWNav.setActiveRoute({ groupKey: "calc", itemId: CALC_SUBTAB_TO_NAV_ID[calcSubTab] || "calc-acc" });
          showView("calc");
          if (global.TWCalc && global.TWCalc.setActiveSubTab) global.TWCalc.setActiveSubTab(calcSubTab || "hit");
        },
        onOpenInfoTab: function (infoSubTab) {
          if (global.TWNav) global.TWNav.setActiveRoute({ groupKey: "info", itemId: INFO_SUBTAB_TO_NAV_ID[infoSubTab] || "info-skill" });
          showView("info");
          if (global.TWInfo && global.TWInfo.setActiveSubTab) global.TWInfo.setActiveSubTab(infoSubTab || "skill");
        },
        onToast: showToast
      });
    }

    if (global.TWBuild) {
      global.TWBuild.init({
        items: phase2Data.items,
        abilities: phase2Data.abilities,
        options: phase2Data.options,
        damageData: phase2Data.calcDamage,
        hitData: phase2Data.calcHit,
        onSubTabChange: function (subTab) {
          if (global.TWNav && _activeView === "build") {
            global.TWNav.setActiveRoute({
              groupKey: "build",
              itemId: BUILD_SUBTAB_TO_NAV_ID[subTab] || "build-loadout"
            });
          }
        },
        onOpenCalcTab: function (calcSubTab) {
          if (global.TWNav) global.TWNav.setActiveRoute({ groupKey: "calc", itemId: CALC_SUBTAB_TO_NAV_ID[calcSubTab] || "calc-acc" });
          showView("calc");
          if (global.TWCalc && global.TWCalc.setActiveSubTab) global.TWCalc.setActiveSubTab(calcSubTab || "hit");
        },
        onToast: showToast
      });
    }

    if (global.TWCalc) {
      global.TWCalc.init({
        items: phase2Data.items,
        hitData: phase2Data.calcHit,
        onSubTabChange: function (subTab) {
          if (global.TWNav && _activeView === "calc") {
            global.TWNav.setActiveRoute({
              groupKey: "calc",
              itemId: CALC_SUBTAB_TO_NAV_ID[subTab] || "calc-acc"
            });
          }
        },
        onJumpToQuest: function (questId) {
          if (global.TWNav) global.TWNav.setActiveRoute({ groupKey: "quests", itemId: "quests-graph" });
          showView("quests");
          selectNode(questId, true);
        },
        onJumpToItemsSlot: function (slot) {
          if (global.TWNav) global.TWNav.setActiveRoute({ groupKey: "db", itemId: "db-equipment" });
          showView("items");
          if (global.TWItems && global.TWItems.setSlotFilter) {
            global.TWItems.setSlotFilter(slot || "전체");
          }
        },
        onOpenItemModal: function (itemId) {
          if (global.TWItems) global.TWItems.openItemModalById(itemId);
        },
        onEquipChange: function () {
          if (global.TWItems) global.TWItems.render();
          if (_activeView === "home") renderHome();
        },
        onToast: showToast
      });
    }

    if (global.TWItems) {
      global.TWItems.init({
        items: phase2Data.items,
        abilities: phase2Data.abilities,
        options: phase2Data.options,
        cosmetics: phase2Data.cosmetics,
        questsMap: _questsMap,
        onTryInAvatarSim: function (tabKey, item) {
          if (global.TWNav) global.TWNav.setActiveRoute({ groupKey: "sim", itemId: "sim-avatar" });
          if (global.TWAvatarSim) global.TWAvatarSim.equipFromDb(tabKey, item);
          showView("sim");
          if (global.TWSim && global.TWSim.setActiveSubTab) global.TWSim.setActiveSubTab("avatar");
        },
        onJumpToQuest: function (questId) {
          if (global.TWNav) global.TWNav.setActiveRoute({ groupKey: "quests", itemId: "quests-graph" });
          showView("quests");
          selectNode(questId, true);
        },
        onSubTabChange: function (subTab) {
          if (global.TWNav && _activeView === "items") {
            global.TWNav.setActiveRoute({ groupKey: "db", itemId: SUBTAB_TO_NAV_ID[subTab] || "db-equipment" });
          }
        },
        onToggleEquip: function (itemId) {
          return global.TWCalc ? global.TWCalc.toggleEquipItem(itemId) : false;
        },
        onOpenCalc: function () {
          if (global.TWNav) global.TWNav.setActiveRoute({ groupKey: "calc", itemId: "calc-acc" });
          showView("calc");
          if (global.TWCalc && global.TWCalc.setActiveSubTab) global.TWCalc.setActiveSubTab("hit");
        },
        isItemEquipped: function (itemId) {
          return global.TWCalc ? global.TWCalc.isItemEquipped(itemId) : false;
        },
        getEquippedCount: function () {
          return global.TWCalc ? global.TWCalc.getEquippedCount() : 0;
        },
        onItemsChanged: function (nextItems) {
          if (global.TWBuild && global.TWBuild.setItems) global.TWBuild.setItems(nextItems);
          if (global.TWCalc) global.TWCalc.setItems(nextItems);
          if (global.TWCalcPhaseA) global.TWCalcPhaseA.setItems(nextItems);
          if (global.TWCalcPhaseB) global.TWCalcPhaseB.setItems(nextItems);
          if (global.TWCalcDamage) global.TWCalcDamage.setItems(nextItems);
        },
        onToast: showToast
      });
    }

    if (global.TWNav) {
      global.TWNav.init({
        initialGroupKey: "home",
        initialItemId: "home",
        onNavigate: handleRoute
      });
    }

    bindEvents();
    renderAll();
    showView("home");
    runAutoResetCheck(true);

    if (_resetTimer) global.clearInterval(_resetTimer);
    _resetTimer = global.setInterval(function () {
      runAutoResetCheck(true);
    }, 60000);
  }

  function openBossGuide(bossId) {
    if (global.TWNav) global.TWNav.setActiveRoute({ groupKey: "guide", itemId: "guide-boss" });
    showView("guide");
    if (global.TWGuide && typeof global.TWGuide.openBossById === "function") {
      global.TWGuide.openBossById(bossId);
    }
  }

  global.TWApp = {
    init: init,
    selectNode: selectNode,
    switchTab: switchTab,
    openBossGuide: openBossGuide,
    showToast: showToast
  };

  function bootApp() {
    var unlock = function () {
      if (!_initialized) {
        _initialized = true;
        init();
      } else {
        if (global.TWNav) global.TWNav.setActiveRoute({ groupKey: "home", itemId: "home" });
        showView("home");
      }
    };
    if (global.TWAuthGate && typeof global.TWAuthGate.mount === "function") {
      global.TWAuthGate.mount({ onUnlock: unlock });
    } else {
      unlock();
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", bootApp);
  } else {
    bootApp();
  }
})(window);
