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
    inner: "calc-inner",
    farming: "calc-farming"
  };

  var INFO_SUBTAB_TO_NAV_ID = {
    boss_timer: "info-boss-timer",
    updates: "info-updates",
    events: "info-events",
    char_compare: "info-char-compare",
    skill: "info-skill",
    seed: "info-seed",
    battle_buff: "info-battle-buff",
    exp_buff: "info-exp-buff",
    rare_buff: "info-rare-buff",
    eta: "info-eta",
    soul_link: "info-soul",
    crown: "info-crown",
    special_title_pet: "info-special-title-pet",
    basic_systems: "info-basic-systems",
    latest_systems: "info-latest-systems",
    official_portal: "info-official-portal"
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
    newbie: "guide-newbie",
    specup: "guide-specup",
    boss: "guide-boss",
    eclipse_craft: "guide-eclipse-craft",
    moncard: "guide-moncard",
    medals_cash: "guide-medals-cash",
    farming_guide: "guide-farming"
  };

  var MARKET_SUBTAB_TO_NAV_ID = {
    prices: "market-prices",
    appraise: "market-appraise",
    parser: "market-prices",
    ledger: "market-prices"
  };

  var ETA_SUBTAB_TO_NAV_ID = {
    ranking: "eta-ranking",
    watch: "eta-ranking",
    newcomers: "eta-ranking",
    population: "eta-ranking",
    breakthrough: "eta-ranking"
  };

  var _questsDb = [];
  var _questsMap = new Map();
  var _multiCharDashboard = null;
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
  var _homeCenterTab = "checklist";
  var _homeRoutineTime = "30분";
  var _homeSearchOrigin = false;
  var _resetTimer = null;
  var _initialized = false;
  var _itemCatalogInputs = null;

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
      var roleLbl = global.TWProfileManager ? global.TWProfileManager.getRoleLabel(p.role) : "";
      var prefix = (p.pinned ? "★ " : "") + (roleLbl ? "[" + roleLbl + "] " : "");
      var stShort = (p.job && p.job !== "미지정" && global.TWCharRules) ? (" (" + (global.TWCharRules.getSpecShortLabel ? global.TWCharRules.getSpecShortLabel(p.job, p.buildSpec, p.attackStyle || p.calcType) : global.TWCharRules.getStyleMeta(p.attackStyle || p.calcType).shortLabel) + ")") : "";
      opt.textContent = prefix + (p.job && p.job !== "미지정" ? (p.name + " · " + p.job + stShort) : p.name);
      if (p.id === active.id) opt.selected = true;
      selectEl.appendChild(opt);
    });
  }

  function renderProfileSelect() {
    syncSelectOptions($("profileSelect"));
    syncSelectOptions($("drawerProfileSelect"));
  }

  function openProfileModal(editProfileId, opts) {
    var active = global.TWState.getActiveProfile();
    var tid = editProfileId !== undefined ? editProfileId : (active ? active.id : "");
    if (global.TWProfileManager && typeof global.TWProfileManager.open === "function") {
      global.TWProfileManager.open(tid, opts);
      return;
    }
    if (global.TWNav) global.TWNav.closeAll();
    $("profileModal").classList.add("open");
  }

  function openPrivacyModal() {
    var modal = $("privacyNoticeModal");
    var body = $("privacyNoticeBody");
    if (!modal || !body) return;
    body.innerHTML = (global.TWAsset && global.TWAsset.renderPrivacyModalBodyHtml)
      ? global.TWAsset.renderPrivacyModalBodyHtml()
      : "<p>본 사이트는 로컬 저장소(localStorage)만 사용합니다.</p>";
    modal.classList.add("open");
  }

  function closePrivacyModal() {
    var modal = $("privacyNoticeModal");
    if (!modal || !modal.classList.contains("open")) return false;
    modal.classList.remove("open");
    return true;
  }

  function renderLegalFooter() {
    var footer = $("appFooter");
    if (!footer || !global.TWAsset || !global.TWAsset.renderFooterHtml) return;
    footer.innerHTML = global.TWAsset.renderFooterHtml();
  }

  function closeProfileModal() {
    if (global.TWProfileManager && typeof global.TWProfileManager.close === "function") {
      global.TWProfileManager.close();
      return;
    }
    $("profileModal").classList.remove("open");
  }

  function computeProgressSummary() {
    var profile = global.TWState.getActiveProfile();
    var permTotal = 0, permDone = 0;
    var dailyTotal = 0, dailyDone = 0;
    var weeklyTotal = 0, weeklyDone = 0;
    var tracker = global.TWRoutine;
    var readyDungeons = 0;
    global.TWState.checkAutoReset(_questsDb);
    var entrySpec = tracker && tracker.getActiveSpec(profile);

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
      if (q.category === "dungeon" && q.cycleType !== "once" && tracker &&
          tracker.evaluateContentEntry(tracker.getContent(q.id, q, tracker.getMeta(q.id)), profile, entrySpec).status === "solo_ready") {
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

  function fmtEokShort(man) {
    return (Number(man || 0) / 10000).toLocaleString("ko-KR", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + "억";
  }

  function renderGrowthTabHtml(profile, s) {
    var list = (_questsDb || []).filter(function (q) {
      return q.cycleType !== "daily" && q.cycleType !== "weekly";
    });
    var items = list.map(function (q, idx) {
      var done = Boolean(global.TWState && global.TWState.isDoneNow && global.TWState.isDoneNow(q, profile));
      var locked = Boolean(global.TWState && global.TWState.getNodeState && global.TWState.getNodeState(q, _questsMap, profile) === "locked");
      return { q: q, idx: idx, done: done, locked: locked };
    });
    items.sort(function (a, b) {
      if (a.done !== b.done) return a.done ? 1 : -1;
      if (a.locked !== b.locked) return a.locked ? 1 : -1;
      return a.idx - b.idx;
    });

    var rowsHtml = items.length
      ? items.map(function (it) {
          var q = it.q;
          var cls = "home-growth-row" + (it.done ? " is-done" : "") + (it.locked ? " is-locked" : "");
          var statusText = it.done ? "완료" : (it.locked ? "선행 필요" : "진행 가능");
          return (
            '<div class="' + cls + '">' +
              '<label class="home-growth-main">' +
                '<input type="checkbox" class="hw-task-chk" data-home-toggle="' + esc(q.id) + '"' + (it.done ? " checked" : "") + " />" +
                '<span class="home-growth-text">' +
                  '<strong>' + esc(q.name) + '</strong>' +
                  '<small>' + esc(statusText) + (q.stage ? " · " + esc(q.stage) : "") + (q.unlocks ? " · " + esc(q.unlocks) : "") + "</small>" +
                "</span>" +
              "</label>" +
              '<button type="button" class="btn btn-sm" data-home-jump-quest="' + esc(q.id) + '">' + (it.locked ? "선행" : "동선") + "</button>" +
            "</div>"
          );
        }).join("")
      : '<div class="hw-empty">등록된 1회성 성장 퀘스트가 없습니다.</div>';

    return (
      '<div class="home-growth-wrap">' +
        '<div class="home-growth-head">' +
          '<div class="home-growth-summary">' +
            '<span>1회성 · 성장 진행률</span>' +
            '<strong>' + s.permDone + " / " + s.permTotal + " (" + s.permPct + "%)</strong>" +
          "</div>" +
          '<button type="button" class="btn btn-sm btn-soft" data-home-route="quests-graph">퀘스트 관계도 전체 열기</button>' +
        "</div>" +
        '<div class="progress-track mini-track"><div class="progress-fill" style="width:' + s.permPct + '%"></div></div>' +
        '<div class="home-growth-list">' + rowsHtml + "</div>" +
      "</div>"
    );
  }

  function renderHomeGoal(goal) {
    if (!goal) return "";
    var checklist = goal.quests.length ? goal.quests.map(function (quest) {
      return "<li>" + (quest.done ? "완료 · " : "확인 필요 · ") + esc(quest.name) + "</li>";
    }).join("") : "<li>선행 퀘스트 · 등록된 조건 없음</li>";
    var badges = goal.badges.join(" · ");
    return '<section class="home-panel home-next-goal" aria-labelledby="homeNextGoalTitle">' +
      '<div class="home-nav-head"><h3 id="homeNextGoalTitle">다음 목표 · ' + esc(goal.name) + '</h3><span>' +
      esc(goal.source + (badges ? " · " + badges : "")) + '</span></div>' +
      '<h4>우선 확인할 항목</h4><ul>' + checklist +
      (goal.conditions.length ? "<li>입장 조건 · " + esc(goal.conditions.join(" · ")) + "</li>" : "") +
      (goal.gimmick ? "<li>생존 기믹 · " + esc(goal.gimmick) + "</li>" : "") +
      (goal.hitTarget ? "<li>도핑 후 명중 재확인 · 목표 기준 " + esc(goal.hitTarget) + "</li>" : "") +
      '</ul><p class="home-goal-steps">' + goal.steps.map(function (step) {
        return esc(step.label) + (step.done ? " (완료)" : "");
      }).join(" → ") + '</p><div class="home-nav-actions">' +
      '<button type="button" class="btn btn-sm"' + (goal.questId ? ' data-home-jump-quest="' + esc(goal.questId) + '"' :
        ' data-home-route="quests-graph"') + '>선행 퀘스트 확인</button>' +
      '<button type="button" class="btn btn-sm btn-primary" data-home-goal-fit="' + esc(goal.monsterId || "") + '">세팅 대보기</button>' +
      (goal.source === "고정 목표" ? '<button type="button" class="btn btn-sm" data-home-unpin>고정 해제</button>' : "") +
      "</div></section>";
  }

  function renderHomePicks(engine, profile, summary) {
    var picks = engine.getHomeRoutine(_homeRoutineTime, profile, summary);
    return '<section class="home-panel home-priority" aria-labelledby="homePriorityTitle">' +
      '<h3 class="home-bento-title" id="homePriorityTitle">오늘 우선 진행할 콘텐츠 3개</h3><div class="home-bento-body"><div class="home-nav-actions" role="group" aria-label="숙제 소요 시간">' +
      ["30분", "1시간", "전체 숙제"].map(function (filter) {
        return '<button type="button" class="btn btn-sm" data-home-routine-time="' + esc(filter) +
          '" aria-pressed="' + esc(filter === _homeRoutineTime) + '">' + esc(filter === "30분" ? "오늘 30분" : filter) + "</button>";
      }).join("") + '</div><div aria-live="polite">' + (picks.length ? '<ol>' + picks.map(function (pick) {
        var label = esc(pick.name) + ' <span class="muted-note">· ' + esc(pick.badge) + "</span>";
        return "<li>" + (pick.questId ? '<button type="button" class="link-btn" data-home-jump-quest="' + esc(pick.questId) + '">' + label + "</button>" : label) + "</li>";
      }).join("") + "</ol>" : '<p class="muted-note">이 시간대에 추천할 미완료 콘텐츠가 없습니다.</p>') +
      '</div></div></section>';
  }

  function renderHomeAccess(profile) {
    var state = global.TWState;
    var history = state.getHomeHistory(profile);
    var catalog = global.TWItemCatalog;
    var inventory = (profile.itemPlan || {}).inventory || {};
    var favorites = Object.keys(inventory).filter(function (id) { return inventory[id] && inventory[id].favorite; })
      .map(function (id) { return catalog && catalog.get(id); }).filter(Boolean).slice(0, 5);
    function group(label, items, empty) {
      return '<details class="home-access-group"><summary>' + esc(label) + ' <span>' + items.length +
        '</span></summary><div class="home-nav-actions">' +
        (items.join("") || '<span class="muted-note">' + esc(empty) + '</span>') + '</div></details>';
    }
    return '<section class="home-panel home-bento-card home-access" aria-labelledby="homeInventoryTitle">' +
      '<h3 class="home-bento-title" id="homeInventoryTitle">핵심 아이템 · 창고</h3><div class="home-bento-body">' +
      '<button type="button" class="link-btn" data-home-route="build-inventory">보유 아이템 · 창고 →</button>' +
      '<button type="button" class="link-btn" data-home-route="build-item-plans">부족 재료 확인 →</button>' +
      group("최근 검색", history.search.map(function (query) {
        return '<button type="button" class="btn btn-sm" data-home-recent-search="' + esc(query) + '">' + esc(query) + "</button>";
      }), "검색 기록 없음") +
      group("즐겨찾기", favorites.map(function (item) {
        return '<button type="button" class="btn btn-sm" data-home-favorite="' + esc(item.id) + '">' + esc(item.name) + "</button>";
      }), "즐겨찾기한 아이템 없음") +
      group("최근 사용 도구", history.tool.map(function (id) {
        var label = global.TWNav.getRouteLabel(id);
        return label ? '<button type="button" class="btn btn-sm" data-home-route="' + esc(id) + '">' + esc(label) + "</button>" : "";
      }).filter(Boolean), "사용 기록 없음") + '</div></section>';
  }

  function openHomeSearch(query) {
    if (!global.TWGlobalSearch || global.TWGlobalSearch.isOpen()) return;
    _homeSearchOrigin = true;
    global.TWGlobalSearch.open(query || undefined, "all");
  }

  function renderHomeQuickCards() {
    var cards = [
      { route: "db-encyclopedia", title: "아이템 · 재료 백과사전", caption: "실전 988종 · 버려도 되나요 판정" },
      { route: "build-loadout", title: "내 캐릭터 · 외형 도감", caption: "스펙 시뮬 · 세팅 공유 · 외형 4,130", extra: ["db-avatar", "외형 도감"] },
      { route: "calc-damage", title: "대미지 · 성장 계산기", caption: "명중·크리·내실·제작·파밍" }
    ];
    return '<div class="home-visual-grid" aria-label="빠른 이동">' + cards.map(function (card, i) {
      return '<div class="home-visual-card home-visual-' + (i + 1) + '">' +
        '<button type="button" class="home-visual-link" data-home-route="' + esc(card.route) + '">' +
        '<strong>' + esc(card.title) + '</strong><span>' + esc(card.caption) + '</span>' +
        '<i aria-hidden="true">↗</i></button>' +
        (card.extra ? '<button type="button" class="home-visual-extra" data-home-route="' + esc(card.extra[0]) + '">' +
          esc(card.extra[1]) + ' <span aria-hidden="true">→</span></button>' : '') + '</div>';
    }).join("") + '</div>';
  }

  function renderHome() {
    var host = $("homeContent");
    if (!host) return;
    var s = computeProgressSummary();
    var resetSummary = global.TWState.getNextResetSummary();
    var active = s.profile;
    var roleId = active.role || (active.id === "main" ? "main" : "sub");
    var roleLabel = global.TWProfileManager ? global.TWProfileManager.getRoleLabel(roleId) : "";
    var calcShort = (global.TWCharRules && global.TWCharRules.getSpecShortLabel && active.job && active.job !== "미지정")
      ? global.TWCharRules.getSpecShortLabel(active.job, active.buildSpec, active.attackStyle || active.calcType)
      : (global.TWProfileManager ? global.TWProfileManager.getCalcTypeLabel(active.calcType, true) : "");
    var tierLabel = global.TWProfileManager ? global.TWProfileManager.getGearTierLabel(active.gearTier) : "";
    var jobPart = active.job && active.job !== "미지정"
      ? (active.job + (calcShort ? " · " + calcShort : ""))
      : (calcShort || "");
    var profileTitle = jobPart ? (active.name + " · " + jobPart) : active.name;
    var activeSpec = (global.TWRoutine && global.TWRoutine.getActiveSpec)
      ? global.TWRoutine.getActiveSpec(active)
      : { level: 310, etaLevel: 1, runeLevel: 1, acc: 0, crit: 0, specSource: "내 캐릭터" };

    var rtSummary = global.TWRoutine && global.TWRoutine.summarizeRoutines
      ? global.TWRoutine.summarizeRoutines(_questsDb, _questsMap, active)
      : null;
    var advisor = global.TWAdvisorEngine;
    var goal = advisor && advisor.getHomeGoal(active);
    var deadline = global.TWBurningExpiry && global.TWBurningExpiry.getDeadline(active);
    var readyDisplayCount = rtSummary ? rtSummary.readyCount : 0;
    var entryCounts = rtSummary ? Object.keys(rtSummary.statusCounts).map(function (status) {
      return esc(global.TWRoutine.entryLabels[status]) + " " + rtSummary.statusCounts[status];
    }).join(" · ") : "판정 데이터 부족";
    var weekSeedEokText = rtSummary ? fmtEokShort(rtSummary.totalEarnedSeedMan) : "0.00억";
    var weekGenEokText = rtSummary ? fmtEokShort(rtSummary.earnedGeneralMan) : "0.00억";
    var weekRubiEokText = rtSummary ? fmtEokShort(rtSummary.earnedRubiconaMan) : "0.00억";
    var weekSeedPct = rtSummary
      ? Math.min(100, Math.round((rtSummary.totalEarnedSeedMan / Math.max(1, rtSummary.potentialSeedMan)) * 100))
      : 0;

    var hwSummary = global.TWHomeChecklist && global.TWHomeChecklist.getActiveSummary
      ? global.TWHomeChecklist.getActiveSummary()
      : null;
    var hwDailyDone = hwSummary ? hwSummary.prog.dailyDone : s.dailyDone;
    var hwDailyTotal = hwSummary ? hwSummary.prog.dailyTotal : s.dailyTotal;
    var hwDailyPct = hwSummary ? hwSummary.prog.dailyPct : s.dailyPct;
    var hwWeeklyDone = hwSummary ? hwSummary.prog.weeklyDone : s.weeklyDone;
    var hwWeeklyTotal = hwSummary ? hwSummary.prog.weeklyTotal : s.weeklyTotal;
    var hwWeeklyPct = hwSummary ? hwSummary.prog.weeklyPct : s.weeklyPct;
    var crown = hwSummary
      ? hwSummary.prog.crown
      : { baseTotal: 0, extra: 0, pct: 0, done: false };
    var hwAllDone = hwDailyDone + hwWeeklyDone;
    var hwAllTotal = hwDailyTotal + hwWeeklyTotal;

    var calcSubText = "명중 · 크리티컬 컷라인 판정";
    if (global.TWCalc && typeof global.TWCalc.calculateSummary === "function") {
      var cs = global.TWCalc.calculateSummary();
      var passLabel = cs.highestPassed ? cs.highestPassed.name + " 달성" : "이클립스 도전 준비";
      calcSubText = "명중 " + cs.totalAcc.toLocaleString("ko-KR") + " · 크리 " + cs.totalCrit.toLocaleString("ko-KR") + " · " + passLabel;
    }

    var centerBodyHtml = "";
    if (_homeCenterTab === "tracker") {
      centerBodyHtml = global.TWRoutine && global.TWRoutine.renderTrackerHtml
        ? global.TWRoutine.renderTrackerHtml(_questsDb, _questsMap, active, { compactMode: true })
        : '<div class="hw-empty">트래커 모듈을 불러오지 못했습니다.</div>';
    } else if (_homeCenterTab === "growth") {
      centerBodyHtml = renderGrowthTabHtml(active, s);
    } else {
      _homeCenterTab = "checklist";
      centerBodyHtml = global.TWHomeChecklist && global.TWHomeChecklist.renderTasksPanelHtml
        ? global.TWHomeChecklist.renderTasksPanelHtml()
        : '<div class="hw-empty">체크리스트 모듈을 불러오지 못했습니다.</div>';
    }

    var crownWidgetHtml = global.TWHomeChecklist && global.TWHomeChecklist.renderCrownWidgetHtml
      ? global.TWHomeChecklist.renderCrownWidgetHtml()
      : "";

    var euHtml = (function () {
      var eu = (global.TWInfoEventsUpdates && global.TWInfoEventsUpdates.getMergedData)
        ? global.TWInfoEventsUpdates.getMergedData()
        : (_eventsUpdates || { events: [], updates: [] });
      var todayIso = global.TWState && global.TWState.getKstDailyKey ? global.TWState.getKstDailyKey() : "2026-12-22";
      var events = (eu.events || []).filter(function (ev) {
        return !ev.isLongTerm;
      });
      var activeEvents = events.filter(function (ev) { return ev.endDate >= todayIso; })
        .sort(function (a, b) { return a.endDate.localeCompare(b.endDate); });
      var endedEvents = events.filter(function (ev) { return ev.endDate < todayIso; })
        .sort(function (a, b) { return b.endDate.localeCompare(a.endDate); });
      var featuredEvents = activeEvents.concat(endedEvents).slice(0, 3);
      var latestUpd = (eu.updates || [])[0];
      var evHtml = featuredEvents.length
        ? featuredEvents.map(function (ev) {
            var st = global.TWInfoEventsUpdates ? global.TWInfoEventsUpdates.getEventStatus(ev, todayIso) : { state: "ongoing", label: "진행 중" };
            var label = { ongoing: "진행", upcoming: "예정", ended: "종료" }[st.state];
            return '<button type="button" class="home-ev-row" data-home-route="info-events" title="' +
              esc(st.label + " · " + ev.endDate + " 마감") + '"><span>' + esc(ev.title) + '</span>' +
              '<em class="home-status is-' + esc(st.state) + '">' + esc(label) + '</em></button>';
          }).join("")
        : '<div class="muted-note">등록된 단기 이벤트가 없습니다.</div>';
      var updHtml = latestUpd
        ? '<button type="button" class="home-ev-row is-upd" data-home-route="info-updates"><span><b class="upd-new-badge" style="margin-right:6px;">UPDATE</b>' + esc(latestUpd.title) + '</span><em class="muted-note">' + esc(latestUpd.date) + "</em></button>"
        : "";
      return '<div class="home-eu-list">' + evHtml + updHtml + "</div>";
    })();

    var crownFootText = (crown.done ? "이번 주 달성 완료" : ("남은 점수 " + Number(50000 - crown.baseTotal).toLocaleString("ko-KR"))) +
      (crown.extra > 0 ? (" · 별도 +" + Number(crown.extra).toLocaleString("ko-KR")) : "");

    var needsOnboarding = (!active.job || active.job === "미지정") || (Number(activeSpec.acc || 0) === 0 && Number(activeSpec.crit || 0) === 0);
    var onboardingHtml = needsOnboarding
      ? (
        '<div class="home-onboard-strip" role="region" aria-label="처음 시작 안내">' +
          '<div class="home-onboard-text">' +
            '<strong>처음 오셨나요?</strong>' +
            '<span>직업·스펙을 한 번만 입력하면 홈 숙제 불빛 · 계산기 · 어드바이저가 모두 자동 연동됩니다.</span>' +
          "</div>" +
          '<div class="home-onboard-actions">' +
            '<button type="button" class="btn btn-sm btn-primary" data-home-quick-spec="1">스펙 10초 입력</button>' +
            '<button type="button" class="btn btn-sm btn-soft" data-home-route="guide-newbie">0→310 쌩뉴비 가이드</button>' +
            '<button type="button" class="btn btn-sm" data-home-open-advisor="1">어드바이저로 단계 진단</button>' +
          "</div>" +
        "</div>"
      )
      : "";

    var materials = global.TWItemEncyclopedia ? global.TWItemEncyclopedia.home() : "";
    host.innerHTML =
      '<div id="homeUnifiedWorkspace" class="home-unified">' +
        '<header class="home-panorama" aria-labelledby="homePanoramaTitle">' +
          '<div class="home-panorama-inner">' +
            '<h1 id="homePanoramaTitle">테일즈위버 통합 DB</h1>' +
            '<div class="home-charbar" aria-label="내 캐릭터 · 현재 스펙">' +
          '<div class="home-charbar-main">' +
            '<div class="home-charbar-top">' +
              (roleLabel ? '<span class="pm-role-badge is-' + esc(roleId) + '">' + esc(roleLabel) + "</span>" : "") +
              '<h2 class="home-charbar-title">' + esc(profileTitle) + "</h2>" +
              (active.element ? '<span class="pm-mini-chip is-el">' + esc(active.element) + "속성</span>" : "") +
              (tierLabel ? '<span class="pm-mini-chip is-tier">' + esc(tierLabel) + "</span>" : "") +
            "</div>" +
            '<div class="home-charbar-spec">' +
              '<span class="home-spec-pill">Lv.<b>' + esc(activeSpec.level) + "</b></span>" +
              '<span class="home-spec-pill">에타 <b>Lv.' + esc(activeSpec.etaLevel) + "</b></span>" +
              '<span class="home-spec-pill">룬 <b>Lv.' + esc(activeSpec.runeLevel) + "</b></span>" +
              '<span class="home-spec-pill">명중 <b>' + Number(activeSpec.acc || 0).toLocaleString("ko-KR") + "</b></span>" +
              '<span class="home-spec-pill">크리 <b>' + Number(activeSpec.crit || 0).toLocaleString("ko-KR") + "</b></span>" +
              (activeSpec.specSource === "빠른 입력" ? '<span class="rt-source-tag">빠른 입력</span>' : "") +
              (active.memo ? '<span class="home-charbar-memo">' + esc(active.memo) + "</span>" : "") +
            "</div>" +
          "</div>" +
            '</div>' +
            '<div class="home-hero-actions">' +
              '<button type="button" class="btn btn-primary" data-home-route="build-loadout">내 캐릭터</button>' +
              '<button type="button" class="btn" data-home-routine-time="30분" data-home-hero-routine>오늘 30분 숙제</button>' +
              '<button type="button" class="btn" data-home-route="db-encyclopedia">아이템 백과사전</button>' +
            '</div>' +
          '</div>' +
        '</header>' +
        '<div class="home-frame">' +
          renderHomeQuickCards() +
          '<div class="home-search-bar" id="homeSearchBar" tabindex="-1">' +
            '<label for="homeSpotlightInput">' +
              '<svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="m16 16 4 4"/></svg>' +
              '테일즈 검색 <span aria-hidden="true">→</span>' +
            '</label>' +
            '<input type="search" id="homeSpotlightInput" placeholder="아이템, 용어, 수급처 검색" autocomplete="off" aria-haspopup="dialog" aria-controls="globalSearchModal" aria-keyshortcuts="/" />' +
            '<kbd aria-hidden="true">/</kbd>' +
            '<button type="button" class="btn" data-home-route="build-loadout">내 캐릭터 입장 →</button>' +
          '</div>' +
          '<section class="home-news" aria-labelledby="homeNewsTitle">' +
            '<h2 id="homeNewsTitle"><span aria-hidden="true">◆</span> 주요 소식 · 바로가기</h2>' +
            '<div class="home-bento">' +
              (advisor ? renderHomePicks(advisor, active, rtSummary) : "") +
              '<section class="home-panel home-bento-card" aria-labelledby="homeEventsTitle">' +
                '<h3 class="home-bento-title" id="homeEventsTitle">행사 · 패치 일정</h3>' +
                '<div class="home-bento-body">' + euHtml +
                  '<button type="button" class="link-btn" data-home-route="info-events">달력 전체 →</button>' +
                '</div>' +
              '</section>' +
              '<section class="home-panel home-bento-card home-growth-brief" aria-labelledby="homeGrowthTitle">' +
                '<h3 class="home-bento-title" id="homeGrowthTitle">내 성장 목표 · 버닝 대비</h3>' +
                '<div class="home-bento-body">' +
                  (goal ? '<details class="home-growth-details"><summary>다음 목표 · ' + esc(goal.name) + '</summary>' + renderHomeGoal(goal) + '</details>' : "") +
                  (deadline ? '<button type="button" class="link-btn" data-home-burning title="' + esc(deadline.date || "") + '">버닝 장비 · ' + esc(deadline.label) + '</button>' : "") +
                  (materials ? '<details class="home-growth-details"><summary>부족 재료 요약</summary>' + materials + '</details>' : "") +
                  '<button type="button" class="link-btn" data-home-route="build-item-plans">재료 수집 →</button>' +
                  '<button type="button" class="link-btn" data-home-route="info-events">이벤트 마감 →</button>' +
                '</div>' +
              '</section>' +
              renderHomeAccess(active) +
            '</div>' +
          '</section>' +
          '<section class="home-execution" aria-labelledby="homeExecutionTitle">' +
            '<div class="home-execution-head">' +
              '<h2 id="homeExecutionTitle">숙제 · 수익 현황</h2>' +
              '<span class="home-reset-pill" title="한국 표준시(KST) 기준 다음 초기화: ' + esc(resetSummary.label) + '">일일 ' + esc(resetSummary.dailyRemaining) + " · 주간 " + esc(resetSummary.weeklyRemaining) + "</span>" +
            '</div>' +
            onboardingHtml +
            '<div class="home-profile-tools">' +
              '<button type="button" class="btn btn-sm btn-soft" data-home-quick-spec="1">스펙 빠른 수정</button>' +
              '<button type="button" class="btn btn-sm" data-home-route="build-loadout">장비 세팅</button>' +
              '<button type="button" class="btn btn-sm" data-home-route="build-multi-char">다캐릭터 통합 관리</button>' +
            '</div>' +

        '<div class="home-kpi-grid home-kpi-grid-4">' +
          '<button type="button" class="home-kpi-card is-clickable" data-home-tab-jump="checklist:daily">' +
            '<div class="home-kpi-top"><span>오늘의 일일 숙제</span><strong>' + hwDailyDone + " / " + hwDailyTotal + "</strong></div>" +
            '<div class="progress-track"><div class="progress-fill is-daily" style="width:' + hwDailyPct + '%"></div></div>' +
            '<div class="home-kpi-foot">완료율 ' + hwDailyPct + "% · 매일 00:00 KST</div>" +
          "</button>" +
          '<button type="button" class="home-kpi-card is-clickable" data-home-tab-jump="checklist:weekly">' +
            '<div class="home-kpi-top"><span>주간 핵심 숙제</span><strong>' + hwWeeklyDone + " / " + hwWeeklyTotal + "</strong></div>" +
            '<div class="progress-track"><div class="progress-fill is-weekly" style="width:' + hwWeeklyPct + '%"></div></div>' +
            '<div class="home-kpi-foot">' + entryCounts + " · 1회성 " + s.permDone + "/" + s.permTotal + "</div>" +
          "</button>" +
          '<button type="button" class="home-kpi-card is-clickable is-crown" data-home-focus-crown="1">' +
            '<div class="home-kpi-top"><span>크라운 5만점</span><strong id="homeKpiCrownVal">' + Number(crown.baseTotal).toLocaleString("ko-KR") + " / 50,000</strong></div>" +
            '<div class="progress-track"><div id="homeKpiCrownFill" class="progress-fill ' + (crown.done ? "is-pass" : "is-crown") + '" style="width:' + crown.pct + '%"></div></div>' +
            '<div class="home-kpi-foot" id="homeKpiCrownFoot">' + esc(crownFootText) + "</div>" +
          "</button>" +
          '<button type="button" class="home-kpi-card is-clickable is-revenue" data-home-tab-jump="tracker">' +
            '<div class="home-kpi-top"><span>이번 주 획득 시드</span><strong>' + esc(weekSeedEokText) + "</strong></div>" +
            '<div class="progress-track"><div class="progress-fill" style="width:' + weekSeedPct + '%"></div></div>' +
            '<div class="home-kpi-foot">일반 ' + esc(weekGenEokText) + "/66억 · 루비 " + esc(weekRubiEokText) + "/28억</div>" +
          "</button>" +
        "</div>" +

        '<div class="home-workspace-grid">' +
          '<section class="home-panel home-main-center" aria-label="통합 숙제 워크스페이스">' +
            '<div class="home-center-head">' +
              '<div class="home-seg-tabs" role="tablist">' +
                '<button type="button" class="home-seg-tab' + (_homeCenterTab === "checklist" ? " is-active" : "") + '" data-home-center-tab="checklist" role="tab" aria-selected="' + (_homeCenterTab === "checklist") + '">오늘의 숙제 <span class="home-tab-pill">' + hwAllDone + "/" + hwAllTotal + "</span></button>" +
                '<button type="button" class="home-seg-tab' + (_homeCenterTab === "tracker" ? " is-active" : "") + '" data-home-center-tab="tracker" role="tab" aria-selected="' + (_homeCenterTab === "tracker") + '">수익 · 입장컷 <span class="home-tab-pill">자력 ' + readyDisplayCount + "</span></button>" +
                '<button type="button" class="home-seg-tab' + (_homeCenterTab === "growth" ? " is-active" : "") + '" data-home-center-tab="growth" role="tab" aria-selected="' + (_homeCenterTab === "growth") + '">1회성 성장 <span class="home-tab-pill">' + s.permPct + "%</span></button>" +
              "</div>" +
            "</div>" +
            centerBodyHtml +
          "</section>" +

          '<aside class="home-side-rail" aria-label="주간 마감 및 브리핑">' +
            crownWidgetHtml +
            (global.TWBossTimer ? global.TWBossTimer.renderHomeMiniBannerHtml() : "") +
            '<section class="home-panel home-side-card">' +
              '<div class="detail-box-title"><h3>핵심 도구</h3><span class="meta-hint">자주 쓰는 6종</span></div>' +
              '<div class="home-quick-grid">' +
                '<button type="button" class="quick-card" data-home-route="quests-graph"><strong>퀘스트 관계도</strong><span>선행 역추적 · 동선</span></button>' +
                '<button type="button" class="quick-card" data-home-route="calc-acc"><strong>명중 · 크리티컬</strong><span>' + esc(calcSubText) + "</span></button>" +
                '<button type="button" class="quick-card" data-home-route="db-equipment"><strong>장비 DB</strong><span>한계작 총합 · 3종 비교</span></button>' +
                '<button type="button" class="quick-card" data-home-route="market-prices"><strong>거래 · 시세</strong><span>기준 시세 · 직작 비교</span></button>' +
                '<button type="button" class="quick-card" data-home-route="eta-ranking"><strong>에타 순위 · 통계</strong><span>순위 · 성장 · 19캐릭</span></button>' +
                '<button type="button" class="quick-card" data-home-route="guide-specup"><strong>스펙업 가이드</strong><span>만렙 육성 · 보스 공략</span></button>' +
              "</div>" +
            "</section>" +
          "</aside>" +
        "</div>" +
        "</section></div></div>";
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
    if (_activeView === "multi-char" && _multiCharDashboard) _multiCharDashboard.render();
    if (_activeView === "episodes" && global.TWQuestEpisodes) global.TWQuestEpisodes.render();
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
    var viewChanged = _activeView !== viewKey;
    _activeView = viewKey;
    if (viewKey !== "sim" && global.TWAvatarSim && global.TWAvatarSim.unmount) {
      global.TWAvatarSim.unmount();
    }
    document.querySelectorAll(".app-view").forEach(function (view) {
      view.hidden = view.id !== "view-" + viewKey;
    });
    if (viewChanged) global.scrollTo(0, 0);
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
    } else if (viewKey === "episodes") {
      if (global.TWQuestEpisodes) global.TWQuestEpisodes.render();
    } else if (viewKey === "calc") {
      if (global.TWBuild && global.TWBuild.syncAllCalculatorsSilent) {
        global.TWBuild.syncAllCalculatorsSilent();
      }
      if (global.TWCalc) global.TWCalc.render();
    } else if (viewKey === "items") {
      if (global.TWItems) global.TWItems.render();
    } else if (viewKey === "info") {
      if (global.TWInfo) global.TWInfo.render();
    } else if (viewKey === "sim") {
      if (global.TWSim && global.TWSim.syncFromActiveProfile) global.TWSim.syncFromActiveProfile();
      if (global.TWSim) global.TWSim.render();
    } else if (viewKey === "build") {
      if (global.TWBuild) global.TWBuild.render();
    } else if (viewKey === "guide") {
      if (global.TWGuide) global.TWGuide.render();
    } else if (viewKey === "market") {
      if (global.TWMarket) global.TWMarket.render();
    } else if (viewKey === "eta") {
      if (global.TWEtaHub) global.TWEtaHub.render();
    } else if (viewKey === "home") {
      renderHome();
    } else if (viewKey === "multi-char" && _multiCharDashboard) {
      _multiCharDashboard.render();
    }
  
    /* inner-guide-view-sync-v2 */
    var _igSec = document.getElementById("view-inner-guide");
    if (_igSec) {
      var _isIg = (viewKey === "inner-guide");
      _igSec.hidden = !_isIg;
      if (_isIg) {
        _igSec.removeAttribute("hidden");
        if (global.TWInnerGuide) {
          if (!global._twInnerGuideWired && global.TWInnerGuide.init) {
            global._twInnerGuideWired = true;
            global.TWInnerGuide.init({
              container: "#innerGuideMount",
              data: global.TW_INNER_GUIDE_DATA || null,
              onNavigate: function (link) {
                if (!link) return;
                var routeMap = {
                  "calc:hit": "calc-acc",
                  "calc:eta": "calc-eta",
                  "calc:exp": "calc-exp",
                  "calc:buff": "calc-exp",
                  "calc:damage": "calc-damage",
                  "calc:inner": "calc-inner",
                  "sim:core": "sim-core",
                  "sim:relic": "sim-relic",
                  "sim:siena": "sim-siena-amp",
                  "sim:siena_amp": "sim-siena-amp",
                  "db:ability": "db-ability",
                  "items:ability": "db-ability",
                  "db:option": "db-options",
                  "db:options": "db-options",
                  "items:options": "db-options",
                  "quest:": "quests-graph",
                  "quests:": "quests-graph"
                };
                var mapKey = (link.view || "") + ":" + (link.subTab || "");
                var navId = routeMap[mapKey] || routeMap[(link.view || "") + ":"];
                if (navId && global.TWNav && global.TWNav.triggerRouteById) {
                  global.TWNav.triggerRouteById(navId);
                } else if (link.view === "calc") {
                  openCalcTab(link.subTab);
                } else {
                  showView(link.view);
                }
                if ((link.view === "quest" || link.view === "quests") && link.questId && typeof selectNode === "function") {
                  setTimeout(function () { selectNode(link.questId, true); }, 60);
                }
                if (link.view === "calc" && link.subTab === "inner" && link.anchor) {
                  setTimeout(function () {
                    var btn = document.querySelector('[data-inner-cat="' + link.anchor + '"], [data-cat="' + link.anchor + '"]');
                    if (btn && btn.click) btn.click();
                  }, 80);
                }
              }
            });
          } else if (global.TWInnerGuide.render) {
            global.TWInnerGuide.render();
          }
        }
      }
    }
    /* /inner-guide-view-sync-v2 */
}

  function handleRoute(route) {
    if (!route) return;
    if (route.id && route.view !== "home") global.TWState.recordHomeHistory("tool", route.id);
    if (route.view === "inner-guide") {
      showView("inner-guide");
      if (global.TWInnerGuide && global.TWInnerGuide.render) global.TWInnerGuide.render();
      return;
    }
    if (route.view === "home") {
      showView("home");
    } else if (route.view === "multi-char") {
      showView("multi-char");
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
    } else if (route.view === "episodes") {
      showView("episodes");
      if (global.TWQuestEpisodes) global.TWQuestEpisodes.render();
    } else if (route.view === "item-catalog") {
      showView("item-catalog");
      global.TWItemEncyclopedia.show(route.subTab);
    } else if (route.view === "items") {
      showView("items");
      if (route.subTab && global.TWItems) {
        global.TWItems.setActiveSubTab(route.subTab);
      }
    } else if (route.view === "calc") {
      var subTab = route.subTab;
      if (["hit", "damage", "onekill", "exp", "rare"].indexOf(subTab) >= 0) {
        if (global.TWNav) global.TWNav.setActiveRoute({ groupKey: "tools", itemId: "build-loadout" });
        showView("build");
        if (global.TWBuild) {
          if (subTab === "exp" || subTab === "rare") global.TWBuild.openDopingModal("exp_rare");
          else global.TWBuild.openBreakdownModal(subTab === "hit" ? "hit" : "damage");
        }
        return;
      }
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
    } else if (route.view === "market") {
      showView("market");
      if (route.subTab && global.TWMarket && global.TWMarket.setActiveSubTab) {
        global.TWMarket.setActiveSubTab(route.subTab, { silent: true });
      }
    } else if (route.view === "eta") {
      showView("eta");
      if (route.subTab && global.TWEtaHub && global.TWEtaHub.setActiveSubTab) {
        global.TWEtaHub.setActiveSubTab(route.subTab, { silent: true });
      }
    } else if (route.view === "placeholder") {
      renderPlaceholder(route);
      showView("placeholder");
    }
  }

  function openCalcTab(subTab) {
    var key = subTab || "weapon";
    var routeId = CALC_SUBTAB_TO_NAV_ID[key];
    if (routeId && global.TWNav && global.TWNav.triggerRouteById(routeId)) return;
    handleRoute({ view: "calc", subTab: key });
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
      var cSub = global.TWCalc && global.TWCalc.getActiveSubTab ? global.TWCalc.getActiveSubTab() : "weapon";
      if (global.TWNav) global.TWNav.setActiveRoute({ groupKey: "calc", itemId: CALC_SUBTAB_TO_NAV_ID[cSub] || "calc-weapon" });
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
    } else if (tabKey === "market") {
      var mSub = global.TWMarket && global.TWMarket.getActiveSubTab ? global.TWMarket.getActiveSubTab() : "prices";
      var mGroup = mSub === "appraise" ? "calc" : "info";
      if (global.TWNav) global.TWNav.setActiveRoute({ groupKey: mGroup, itemId: MARKET_SUBTAB_TO_NAV_ID[mSub] || "market-prices" });
      showView("market");
    } else if (tabKey === "eta") {
      var eSub = global.TWEtaHub && global.TWEtaHub.getActiveSubTab ? global.TWEtaHub.getActiveSubTab() : "ranking";
      if (global.TWNav) global.TWNav.setActiveRoute({ groupKey: "info", itemId: ETA_SUBTAB_TO_NAV_ID[eSub] || "eta-ranking" });
      showView("eta");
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
    if (global.TWState && global.TWState.saveLocalBackup) {
      global.TWState.saveLocalBackup().catch(function () {});
    }
    var stamp = global.TWState.getKstDailyKey();
    downloadJsonFile(backup, "tw_progress_backup_" + stamp + ".json");
    closeDataMenu();
    if (global.TWNav) global.TWNav.closeDrawer();
    showToast("진행도 JSON 파일을 내보내고 로컬 백업도 함께 갱신했습니다.", "success");
  }
  async function runSaveLocalBackup() {
    closeDataMenu();
    if (global.TWNav) global.TWNav.closeDrawer();
    if (!global.TWState || !global.TWState.saveLocalBackup) {
      runExportBackup();
      return;
    }
    var res = await global.TWState.saveLocalBackup();
    if (res && res.fileSaved) {
      showToast("로컬 백업 완료 (" + res.path + " 덮어쓰기 · 다음 실행 시 자동 복원)", "success");
    } else if (res && res.idbSaved) {
      showToast("브라우저 로컬 스냅샷에 백업 저장 완료 (PC 파일 자동저장: start_tw.command 실행)", "success");
    } else {
      showToast("로컬 백업 저장에 실패했습니다. JSON 내보내기를 이용해 주세요.", "warn");
    }
  }

  async function runRestoreLocalBackup() {
    closeDataMenu();
    if (global.TWNav) global.TWNav.closeDrawer();
    if (!global.TWState || !global.TWState.restoreLastBackup) return;
    try {
      var res = await global.TWState.restoreLastBackup();
      applyTheme(global.TWState.getTheme());
      runAutoResetCheck(false);
      renderProfileSelect();
      renderAll();
      syncModulesAfterProfileChange();
      showToast("마지막 로컬 백업(" + res.source + ")을 불러왔습니다.", "success");
    } catch (err) {
      showToast(err.message || "로컬 백업 복원에 실패했습니다.", "warn");
    }
  }

  function injectLocalBackupMenuButtons() {
    var expBtn = $("exportBackupBtn");
    if (expBtn && expBtn.parentNode && !$("localSaveBackupBtn")) {
      var saveBtn = document.createElement("button");
      saveBtn.type = "button";
      saveBtn.id = "localSaveBackupBtn";
      saveBtn.className = expBtn.className || "menu-item";
      saveBtn.textContent = "로컬 백업 저장 (자동복원)";
      saveBtn.addEventListener("click", runSaveLocalBackup);

      var loadBtn = document.createElement("button");
      loadBtn.type = "button";
      loadBtn.id = "localRestoreBackupBtn";
      loadBtn.className = expBtn.className || "menu-item";
      loadBtn.textContent = "마지막 로컬 백업 불러오기";
      loadBtn.addEventListener("click", runRestoreLocalBackup);

      expBtn.parentNode.insertBefore(saveBtn, expBtn);
      expBtn.parentNode.insertBefore(loadBtn, expBtn);
      expBtn.textContent = "JSON 파일로 내보내기 (다른 PC용)";
    }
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
      if (_activeView === "multi-char" && _multiCharDashboard) _multiCharDashboard.refreshDay();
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
      (global.location && /^https?:$/i.test(String(global.location.protocol || "")))
        ? Promise.resolve({ data: null, live: false })
        : fetchJsonObject("./data/cosmetics.json", fb.cosmetics),
      fetchJsonObject("./data/events-updates.json", fb.eventsUpdates),
      fetchJsonObject("./data/avatar-sim-manifest.json", fb.avatarSimManifest),
      fetchJsonObject("./data/moncard-guide.json", fb.moncardGuide),
      fetchJsonObject("./data/newbie-guide.json", fb.newbieGuide),
      fetchJsonObject("./data/market-data.json", fb.marketData),
      fetchJsonObject("./data/glossary-drops.json", fb.glossaryDrops),
      fetchJsonObject("./data/eta-hub.json", fb.etaHub),
      fetchJsonObject("./data/calc-farming.json", fb.calcFarming),
      fetchJsonObject("./data/quest-episodes.json", fb.questEpisodes),
      fetchJsonObject("./data/char-compare.json", fb.charCompare),
      fetchJsonObject("./data/field-boss-timer.json", fb.fieldBossTimer),
      fetchJsonObject("./data/monsters.json", fb.monsters),
      fetchJsonObject("./data/advisor-targets.json", fb.advisorTargets),
      fetchJsonObject("./data/item-catalog.json", fb.itemCatalog)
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
      moncardGuide: results[17].data,
      newbieGuide: results[18].data,
      marketData: results[19].data,
      glossaryDrops: results[20].data,
      etaHub: results[21].data,
      calcFarming: results[22].data,
      questEpisodes: results[23].data,
      charCompare: results[24].data,
      fieldBossTimer: results[25].data,
      monsters: results[26].data,
      advisorTargets: results[27].data,
      itemCatalog: results[28].data
    };
  }

  function handleBuildChange(opts) {
    renderProfileSelect();
    if (!opts || !opts.fromCalc) {
      if (global.TWCalc && global.TWCalc.render) global.TWCalc.render();
    }
    if (global.TWItems && global.TWItems.render) global.TWItems.render();
    if (global.TWSim && global.TWSim.syncFromActiveProfile) global.TWSim.syncFromActiveProfile();
    if (_activeView === "sim" && global.TWSim && global.TWSim.render) global.TWSim.render();
    if (global.TWGuide && global.TWGuide.render) global.TWGuide.render();
    if (global.TWInfo && global.TWInfo.render) global.TWInfo.render();
    if (global.TWAdvisorChat && global.TWAdvisorChat.refresh) global.TWAdvisorChat.refresh();
    if (_activeView === "home") renderHome();
  }

  function syncModulesAfterProfileChange() {
    if (_activeView === "item-catalog" && global.TWItemEncyclopedia) global.TWItemEncyclopedia.render();
    if (global.TWBuild && global.TWBuild.syncAllCalculatorsSilent) {
      global.TWBuild.syncAllCalculatorsSilent();
    }
    if (global.TWSim && global.TWSim.syncFromActiveProfile) {
      global.TWSim.syncFromActiveProfile();
    }
    if (global.TWAdvisorChat && global.TWAdvisorChat.refresh) global.TWAdvisorChat.refresh();
    if (global.TWBuild) global.TWBuild.render();
    if (global.TWCalc) global.TWCalc.render();
    if (global.TWSim && _activeView === "sim") global.TWSim.render();
    if (global.TWItems) global.TWItems.render();
    if (global.TWGuide) global.TWGuide.render();
    if (global.TWInfo) global.TWInfo.render();
    if (global.TWQuestEpisodes) global.TWQuestEpisodes.render();
    if (_activeView === "eta" && global.TWEtaHub) global.TWEtaHub.render();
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
    $("openProfileModalBtn").addEventListener("click", function () { openProfileModal(); });
    if ($("openGlobalSearchBtn")) {
      $("openGlobalSearchBtn").addEventListener("click", function () {
        if (global.TWGlobalSearch) global.TWGlobalSearch.open();
      });
    }
    $("drawerOpenProfileBtn").addEventListener("click", function () { openProfileModal(); });
    $("closeProfileModalBtn").addEventListener("click", closeProfileModal);
    if ($("appFooter")) {
      $("appFooter").addEventListener("click", function (e) {
        if (e.target.closest("#openPrivacyNoticeBtn")) openPrivacyModal();
      });
    }
    if ($("closePrivacyNoticeBtn")) {
      $("closePrivacyNoticeBtn").addEventListener("click", closePrivacyModal);
    }
    if ($("privacyNoticeModal")) {
      $("privacyNoticeModal").addEventListener("click", function (e) {
        if (e.target === $("privacyNoticeModal")) closePrivacyModal();
      });
    }
    $("profileModal").addEventListener("click", function (e) {
      if (e.target === $("profileModal")) closeProfileModal();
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
      var itemEntry = e.target.closest("[data-item-entry]");
      if (itemEntry && global.TWItemEncyclopedia) {
        e.preventDefault();
        if (global.TWAdvisorChat && global.TWAdvisorChat.isOpen() && itemEntry.closest("#advisorDrawer")) global.TWAdvisorChat.close();
        if (global.TWItems && global.TWItems.hasOpenModal()) global.TWItems.closeAllModals();
        global.TWItemEncyclopedia.open(itemEntry.dataset.itemEntry);
        return;
      }
      var itemNav = e.target.closest("[data-item-nav]");
      if (itemNav) {
        if (global.TWAdvisorChat && global.TWAdvisorChat.isOpen() && itemNav.closest("#advisorDrawer")) global.TWAdvisorChat.close();
        if (global.TWItems && global.TWItems.hasOpenModal()) global.TWItems.closeAllModals();
        navigateCatalog(itemNav.dataset.itemNav, itemNav.dataset.itemTarget);
        return;
      }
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
          if (_itemCatalogInputs && global.TWItemCatalog) global.TWItemCatalog.init(_itemCatalogInputs, _questsDb);
          if (global.TWGlobalSearch) global.TWGlobalSearch.init({ quests: _questsDb });
          if (_activeView === "item-catalog") global.TWItemEncyclopedia.render();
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

    injectLocalBackupMenuButtons();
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
    if (global.TWHomeChecklist && global.TWHomeChecklist.bindContainer) {
      global.TWHomeChecklist.bindContainer($("homeContent"), renderHome);
    }
    function launchHomeSearch(e) {
      if (e.target.id === "homeSpotlightInput") openHomeSearch(e.target.value);
    }
    $("homeContent").addEventListener("focus", launchHomeSearch, true);
    $("homeContent").addEventListener("input", launchHomeSearch);
    $("homeContent").addEventListener("click", function (e) {
      launchHomeSearch(e);
      var centerTabBtn = e.target.closest("[data-home-center-tab]");
      if (centerTabBtn) {
        _homeCenterTab = centerTabBtn.dataset.homeCenterTab || "checklist";
        renderHome();
        return;
      }
      var jumpTabBtn = e.target.closest("[data-home-tab-jump]");
      if (jumpTabBtn) {
        var specParts = String(jumpTabBtn.dataset.homeTabJump || "").split(":");
        _homeCenterTab = specParts[0] || "checklist";
        if (_homeCenterTab === "checklist" && global.TWHomeChecklist && global.TWHomeChecklist.setFilter) {
          global.TWHomeChecklist.setFilter(specParts[1] || "all");
        }
        renderHome();
        var mc = document.querySelector(".home-main-center");
        if (mc && mc.scrollIntoView) mc.scrollIntoView({ behavior: "smooth", block: "nearest" });
        return;
      }
      if (e.target.closest("[data-home-focus-crown]")) {
        var cw = document.getElementById("homeCrownWidget");
        if (cw) {
          if (cw.scrollIntoView) cw.scrollIntoView({ behavior: "smooth", block: "center" });
          cw.classList.remove("is-pulse");
          void cw.offsetWidth;
          cw.classList.add("is-pulse");
        }
        return;
      }
      if (e.target.closest("[data-home-open-advisor]")) {
        if (global.TWAdvisorChat && global.TWAdvisorChat.open) global.TWAdvisorChat.open();
        return;
      }
      if (e.target.closest("#homeProfileBtn")) {
        openProfileModal();
        return;
      }
      if (e.target.closest("[data-home-quick-spec]")) {
        var curProf = global.TWState.getActiveProfile();
        openProfileModal(curProf ? curProf.id : "", { focusQuickSpec: true });
        return;
      }
      var dayBtn = e.target.closest("[data-rt-day]");
      if (dayBtn) {
        var rqid = dayBtn.dataset.rtDay;
        var dq = _questsMap.get(rqid) || (rqid && rqid.indexOf("newbie_") === 0 ? { id: rqid, cycleType: "daily" } : null);
        if (dq) {
          global.TWState.toggleRoutineDailyDay(dq, Number(dayBtn.dataset.dayIdx));
          renderAll();
        }
        return;
      }
      var stepBtn = e.target.closest("[data-rt-step]");
      if (stepBtn) {
        var sqid = stepBtn.dataset.rtStep;
        var sq = _questsMap.get(sqid) || (sqid && sqid.indexOf("ext_") === 0 ? { id: sqid, cycleType: "weekly" } : null);
        if (sq) {
          var maxC = Number(stepBtn.dataset.max) || 1;
          var delta = Number(stepBtn.dataset.delta) || 0;
          global.TWState.adjustRoutineWeeklyCount(sq, delta, maxC);
          renderAll();
        }
        return;
      }
      var maxBtn = e.target.closest("[data-rt-max]");
      if (maxBtn) {
        var mqid = maxBtn.dataset.rtMax;
        var mq = _questsMap.get(mqid) || (mqid && mqid.indexOf("ext_") === 0 ? { id: mqid, cycleType: "weekly" } : null);
        if (mq) {
          var max2 = Number(maxBtn.dataset.max) || 1;
          global.TWState.adjustRoutineWeeklyCount(mq, null, max2);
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
      var timeBtn = e.target.closest("[data-home-routine-time]");
      if (timeBtn) {
        _homeRoutineTime = timeBtn.getAttribute("data-home-routine-time");
        renderHome();
        var activeTime = $("homeContent").querySelector(".home-priority [aria-pressed=true]");
        if (activeTime) {
          activeTime.focus({ preventScroll: true });
          if (timeBtn.hasAttribute("data-home-hero-routine")) {
            activeTime.closest(".home-priority").scrollIntoView({ block: "nearest" });
          }
        }
        return;
      }
      if (e.target.closest("[data-home-unpin]")) {
        var plan = global.TWState.getPlanState();
        plan.homeTargetId = "";
        global.TWState.savePlanState(plan);
        renderHome();
        return;
      }
      var fit = e.target.closest("[data-home-goal-fit]");
      if (fit && global.TWNav && global.TWBuild) {
        global.TWNav.triggerRouteById("build-loadout");
        var target = fit.getAttribute("data-home-goal-fit");
        if (target) global.TWBuild.selectTargetMonster(target, false, { keepAdvisorTarget: true });
        global.TWBuild.openSlotDrawer("tobe", "무기");
        return;
      }
      if (e.target.closest("[data-home-burning]") && global.TWNav) {
        global.TWNav.triggerRouteById("build-loadout");
        if (!$("burningExpiryPanel") && global.TWBuild) global.TWBuild.setWorkspaceTab("loadout", { expert: true });
        var expiryPanel = $("burningExpiryPanel");
        if (expiryPanel) {
          expiryPanel.scrollIntoView({ block: "start" });
          expiryPanel.querySelector("input").focus({ preventScroll: true });
        }
        return;
      }
      var recent = e.target.closest("[data-home-recent-search]");
      if (recent && global.TWGlobalSearch) {
        global.TWGlobalSearch.open(recent.getAttribute("data-home-recent-search"), "all");
        return;
      }
      var favorite = e.target.closest("[data-home-favorite]");
      if (favorite && global.TWItemEncyclopedia) {
        global.TWItemEncyclopedia.open(favorite.getAttribute("data-home-favorite"));
        return;
      }
      var routeBtn = e.target.closest("[data-home-route]");
      if (routeBtn && global.TWNav) {
        global.TWNav.triggerRouteById(routeBtn.dataset.homeRoute);
        return;
      }
      if (e.target.closest("[data-home-global-search]")) {
        if (global.TWGlobalSearch) global.TWGlobalSearch.open();
        return;
      }
      var guideBossBtn = e.target.closest("[data-home-guide-boss]");
      if (guideBossBtn) {
        openBossGuide(guideBossBtn.dataset.homeGuideBoss);
        return;
      }
      var guideTabBtn = e.target.closest("[data-home-guide-tab]");
      if (guideTabBtn) {
        var gt = guideTabBtn.dataset.homeGuideTab || "newbie";
        if (global.TWNav) global.TWNav.setActiveRoute({ groupKey: "guide", itemId: GUIDE_SUBTAB_TO_NAV_ID[gt] || "guide-newbie" });
        showView("guide");
        if (global.TWGuide && global.TWGuide.setActiveSubTab) global.TWGuide.setActiveSubTab(gt);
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

    var openEpBtn = $("openEpisodesBtn");
    if (openEpBtn) {
      openEpBtn.addEventListener("click", function () {
        if (global.TWNav && global.TWNav.triggerRouteById) global.TWNav.triggerRouteById("quests-episodes");
        else showView("episodes");
      });
    }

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
      } else if (action === "open-quest-video") {
        if (global.TWGuideBeginner && typeof global.TWGuideBeginner.openVideo === "function") {
          global.TWGuideBeginner.openVideo(target.dataset.videoId, Number(target.dataset.startSec) || 0, target.dataset.videoTitle || "");
        } else if (target.dataset.videoId) {
          var vSec = Math.max(0, Math.floor(Number(target.dataset.startSec) || 0));
          global.open("https://www.youtube.com/watch?v=" + encodeURIComponent(target.dataset.videoId) + (vSec > 0 ? "&t=" + vSec + "s" : ""), "_blank", "noopener,noreferrer");
        }
      } else if (action === "open-quest-lightbox") {
        var lbNode = _questsMap.get(id);
        if (lbNode && global.TWDetail && global.TWDetail.openLightbox) {
          global.TWDetail.openLightbox(lbNode.images || [], Number(target.dataset.imgIdx) || 0, lbNode.name);
        }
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
      if (e.key === "/" && _activeView === "home" && !e.defaultPrevented && !e.ctrlKey && !e.metaKey && !e.altKey &&
          !document.body.classList.contains("is-auth-locked") &&
          !(e.target.closest && e.target.closest("input, textarea, select, [contenteditable], [aria-modal=true], .adv-chat-drawer")) &&
          global.TWGlobalSearch && !global.TWGlobalSearch.isOpen() &&
          !(global.TWAdvisorChat && global.TWAdvisorChat.isOpen()) &&
          !$("profileModal").classList.contains("open") && !(global.TWNav && global.TWNav.hasOpenOverlay())) {
        e.preventDefault();
        openHomeSearch();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        if (global.TWGlobalSearch && typeof global.TWGlobalSearch.open === "function") {
          global.TWGlobalSearch.open();
        } else if (_activeView === "items" && global.TWItems) {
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
        if (closePrivacyModal()) {
          return;
        } else if (global.TWGlobalSearch && global.TWGlobalSearch.isOpen()) {
          global.TWGlobalSearch.close();
          return;
        } else if (global.TWAdvisorChat && global.TWAdvisorChat.close()) {
          return;
        } else if (global.TWEtaHub && global.TWEtaHub.closeModal && global.TWEtaHub.closeModal()) {
          return;
        } else if (global.TWGuide && global.TWGuide.closeLightbox && global.TWGuide.closeLightbox()) {
          return;
        } else if (global.TWDetail && global.TWDetail.closeLightbox && global.TWDetail.closeLightbox()) {
          return;
        } else if (global.TWMonCard && global.TWMonCard.closeLightbox()) {
          return;
        } else if (global.TWItems && global.TWItems.hasOpenModal()) {
          global.TWItems.closeAllModals();
        } else if (_activeView === "item-catalog" && !($("profileModal").classList.contains("open")) &&
            !(global.TWAdvisorChat && global.TWAdvisorChat.isOpen()) && global.TWItemEncyclopedia.closeDetail()) {
          return;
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

  function navigateCatalog(type, id) {
    if (type === "route") {
      if (global.TWNav) global.TWNav.triggerRouteById(id);
    } else if (type === "quest" && _questsMap.has(id)) {
      if (global.TWNav) global.TWNav.setActiveRoute({ groupKey: "play", itemId: "quests-graph" });
      showView("quests");
      selectNode(id, true);
    } else if (type === "boss") {
      openBossGuide(id);
    } else if (type === "gear") {
      global.TWNav.triggerRouteById("db-equipment");
      global.TWItems.openItemModalById(id);
    } else if (type === "market" || type === "ledger") {
      global.TWNav.triggerRouteById("market-prices");
      if (type === "ledger") global.TWMarket.focusLedger(id);
      else global.TWMarket.focusItem(id);
    } else if (type === "item-source" || type === "item-stock") {
      global.TWItemEncyclopedia.focusSection(id, type === "item-stock" ? "stock" : "source");
    } else if (type === "recipe-missing") {
      global.TWItemEncyclopedia.openRecipe(id);
    } else if (type === "add-plan") {
      if (global.TWItemEncyclopedia.addGoal(id)) renderHome();
    } else if (type === "recipe") {
      var target = global.TWItemCatalog.target(id);
      if (!target) return;
      var calc = global.TWState.getCalcState();
      calc.equipment = Object.assign({}, calc.equipment, {
        part: target.part.split("__")[0], isolet: /__isolet$/.test(target.part),
        fromIdx: target.index, toIdx: target.index + 1
      });
      global.TWState.saveCalcState(calc);
      openCalcTab("equipment");
    } else if (type === "skill") {
      var entry = global.TWItemCatalog.get(id);
      if (entry && entry.original && entry.original.type === "skill") {
        global.TWNav.triggerRouteById("info-skill");
        global.TWInfo.focusSkill(entry.original.character.charId, entry.name);
      }
    }
  }

  async function init() {
    var phase2Data = await loadAllData();
    _itemCatalogInputs = phase2Data;
    global.TWItemCatalog.init(_itemCatalogInputs, _questsDb);
    global.TWItemEncyclopedia.init($("itemEncyclopedia"), navigateCatalog);
    global.TWState.load(_questsDb);
    if (global.TWState.tryAutoRestoreBackup) {
      try {
        var autoBk = await global.TWState.tryAutoRestoreBackup();
        if (autoBk && autoBk.restored) {
          global.setTimeout(function () {
            showToast("저장된 로컬 백업(" + autoBk.source + ")을 자동으로 불러왔습니다.", "success");
          }, 300);
        }
      } catch (_) {}
    }
    applyTheme(global.TWState.getTheme());
    var logoSlot = $("brandLogoSlot");
    if (logoSlot && global.TWIcons) logoSlot.innerHTML = global.TWIcons.brandLogo;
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

    if (global.TWCalcFarming) {
      global.TWCalcFarming.init({
        data: phase2Data.calcFarming,
        onToast: showToast
      });
    }

    if (global.TWInfo) {
      global.TWInfo.init({
        skills: phase2Data.infoSkills,
        infoPages: phase2Data.infoPages,
        eventsUpdates: phase2Data.eventsUpdates,
        charCompare: phase2Data.charCompare,
        fieldBossTimer: phase2Data.fieldBossTimer,
        onJumpToQuest: function (questId) {
          if (global.TWNav) global.TWNav.setActiveRoute({ groupKey: "quests", itemId: "quests-graph" });
          showView("quests");
          selectNode(questId, true);
        },
        onSubTabChange: function (subTab) {
          if (global.TWNav && _activeView === "info") {
            global.TWNav.setActiveRoute({
              groupKey: "info",
              itemId: INFO_SUBTAB_TO_NAV_ID[subTab] || "info-skill"
            });
          }
        },
        onOpenCalcTab: openCalcTab,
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
        newbieGuide: phase2Data.newbieGuide,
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
          openCalcTab(calcSubTab || "hit");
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
        buffData: phase2Data.calcBuffs,
        onekillData: phase2Data.calcPhaseB,
        farmingData: phase2Data.calcFarming,
        monstersData: phase2Data.monsters,
        questsData: _questsDb,
        onOpenBossGuide: openBossGuide,
        onJumpToQuest: function (qid) {
          if (global.TWNav) global.TWNav.setActiveRoute({ groupKey: "quests", itemId: "quests-graph" });
          showView("quests");
          selectNode(qid, true);
        },
        onSubTabChange: function (subTab) {
          if (global.TWNav && _activeView === "build") {
            global.TWNav.setActiveRoute({
              groupKey: "build",
              itemId: BUILD_SUBTAB_TO_NAV_ID[subTab] || "build-loadout"
            });
          }
        },
        onOpenCalcTab: function (calcSubTab) {
          openCalcTab(calcSubTab || "hit");
        },
        onOpenMarketPrices: function () {
          if (global.TWNav && global.TWNav.triggerRouteById("market-prices")) return;
          handleRoute({ view: "market", subTab: "prices" });
        },
        onBuildChange: handleBuildChange,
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
        onEquipChange: function (slot, itemId) {
          if (global.TWBuild && global.TWBuild.syncFromCalcEquip) {
            global.TWBuild.syncFromCalcEquip(slot, itemId);
          }
          handleBuildChange({ fromCalc: true });
        },
        onOpenBuild: function () {
          if (global.TWNav) global.TWNav.setActiveRoute({ groupKey: "build", itemId: "build-loadout" });
          showView("build");
        },
        onToast: showToast
      });
      // Re-sync after TWCalc has loaded _items so #1 hit overrides are never polluted on initial boot
      if (global.TWBuild && global.TWBuild.syncAllCalculatorsSilent) {
        global.TWBuild.syncAllCalculatorsSilent();
        global.TWCalc.render();
      }
      if (global.TWSim && global.TWSim.syncFromActiveProfile) {
        global.TWSim.syncFromActiveProfile();
      }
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
          return (global.TWBuild && global.TWBuild.toggleEquipItemFromDb)
            ? global.TWBuild.toggleEquipItemFromDb(itemId)
            : (global.TWCalc ? global.TWCalc.toggleEquipItem(itemId) : false);
        },
        onOpenCalc: function () {
          openCalcTab("hit");
        },
        isItemEquipped: function (itemId) {
          return (global.TWBuild && global.TWBuild.isItemEquipped)
            ? global.TWBuild.isItemEquipped(itemId)
            : (global.TWCalc ? global.TWCalc.isItemEquipped(itemId) : false);
        },
        getEquippedCount: function () {
          return (global.TWBuild && global.TWBuild.getEquippedCount)
            ? global.TWBuild.getEquippedCount()
            : (global.TWCalc ? global.TWCalc.getEquippedCount() : 0);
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

    if (global.TWMarket) {
      global.TWMarket.init({
        data: phase2Data.marketData,
        onSubTabChange: function (subTab) {
          if (global.TWNav && _activeView === "market") {
            var mGrp = subTab === "appraise" ? "calc" : "info";
            global.TWNav.setActiveRoute({
              groupKey: mGrp,
              itemId: MARKET_SUBTAB_TO_NAV_ID[subTab] || "market-prices"
            });
          }
        },
        onOpenCalcTab: function (calcSubTab) {
          openCalcTab(calcSubTab || "equipment");
        },
        onToast: showToast,
        downloadJsonFile: downloadJsonFile
      });
    }

    if (global.TWEtaHub) {
      global.TWEtaHub.init({
        data: phase2Data.etaHub,
        onSubTabChange: function (subTab) {
          if (global.TWNav && _activeView === "eta") {
            global.TWNav.setActiveRoute({ groupKey: "info", itemId: ETA_SUBTAB_TO_NAV_ID[subTab] || "eta-ranking" });
          }
        },
        onOpenInfoEta: function () {
          if (global.TWNav) global.TWNav.setActiveRoute({ groupKey: "info", itemId: "info-eta" });
          showView("info");
          if (global.TWInfo && global.TWInfo.setActiveSubTab) global.TWInfo.setActiveSubTab("eta");
        },
        onOpenCalcEta: function () {
          if (global.TWNav) global.TWNav.setActiveRoute({ groupKey: "calc", itemId: "calc-eta" });
          showView("calc");
          if (global.TWCalc && global.TWCalc.setActiveSubTab) global.TWCalc.setActiveSubTab("eta");
        },
        onToast: showToast
      });
    }

    if (global.TWGlobalSearch) {
      global.TWGlobalSearch.init({
        glossaryDrops: phase2Data.glossaryDrops,
        marketData: phase2Data.marketData,
        quests: _questsDb,
        items: phase2Data.items,
        guideData: phase2Data.guideData,
        newbieGuide: phase2Data.newbieGuide,
        onClose: function () {
          if (_activeView === "home") {
            renderHome();
            if (_homeSearchOrigin && $("homeSearchBar")) $("homeSearchBar").focus({ preventScroll: true });
          }
          _homeSearchOrigin = false;
        },
        onNavigateRoute: function (routeId) {
          if (global.TWNav) global.TWNav.triggerRouteById(routeId);
        },
        onSelectQuest: function (questId) {
          if (global.TWNav) global.TWNav.setActiveRoute({ groupKey: "quests", itemId: "quests-graph" });
          showView("quests");
          selectNode(questId, true);
        },
        onOpenBoss: function (bossId) {
          openBossGuide(bossId);
        },
        onOpenItem: function (itemId) {
          if (global.TWNav) global.TWNav.setActiveRoute({ groupKey: "db", itemId: "db-equipment" });
          showView("items");
          if (global.TWItems && global.TWItems.openItemModalById) global.TWItems.openItemModalById(itemId);
        },
        onOpenMarketItem: function (itemId) {
          if (global.TWNav) global.TWNav.setActiveRoute({ groupKey: "info", itemId: "market-prices" });
          showView("market");
          if (global.TWMarket && global.TWMarket.focusItem) global.TWMarket.focusItem(itemId);
        },
        onOpenGuideTab: function (subTab) {
          var gt = subTab || "newbie";
          if (global.TWNav) global.TWNav.setActiveRoute({ groupKey: "guide", itemId: GUIDE_SUBTAB_TO_NAV_ID[gt] || "guide-newbie" });
          showView("guide");
          if (global.TWGuide && global.TWGuide.setActiveSubTab) global.TWGuide.setActiveSubTab(gt);
        },
        onOpenEtaTab: function (subTab) {
          var et = subTab || "ranking";
          if (global.TWNav) global.TWNav.setActiveRoute({ groupKey: "info", itemId: ETA_SUBTAB_TO_NAV_ID[et] || "eta-ranking" });
          showView("eta");
          if (global.TWEtaHub && global.TWEtaHub.setActiveSubTab) global.TWEtaHub.setActiveSubTab(et, { silent: true });
        }
      });
    }

    if (global.TWProfileManager) {
      global.TWProfileManager.init({
        getQuestsDb: function () { return _questsDb; },
        onMutated: function () {
          renderProfileSelect();
          renderAll();
          syncModulesAfterProfileChange();
        },
        onOpenBuild: function () {
          if (global.TWNav) global.TWNav.triggerRouteById("build-loadout");
          else showView("build");
        },
        onToast: showToast,
        downloadJsonFile: downloadJsonFile
      });
    }

    if (global.TWAdvisorEngine && global.TWAdvisorEngine.init) {
      global.TWAdvisorEngine.init({
        data: phase2Data.advisorTargets
      });
    }

    if (global.TWQuestEpisodes && global.TWQuestEpisodes.init) {
      global.TWQuestEpisodes.init({
        containerId: "episodesWorkspace",
        data: phase2Data.questEpisodes || (global.TW_FALLBACK_DATA && global.TW_FALLBACK_DATA.questEpisodes) || null,
        getQuestsMap: function () { return _questsMap; },
        onOpenGraph: function () {
          if (global.TWNav) global.TWNav.setActiveRoute({ groupKey: "quests", itemId: "quests-graph" });
          showView("quests");
          renderAll();
        },
        onJumpToQuest: function (questId) {
          if (global.TWNav) global.TWNav.setActiveRoute({ groupKey: "quests", itemId: "quests-graph" });
          showView("quests");
          selectNode(questId, true);
        },
        onToggleLinkedQuest: function (questId) {
          var q = _questsMap.get(questId);
          if (q) {
            global.TWState.toggleComplete(q);
            renderAll();
            if (global.TWQuestEpisodes) global.TWQuestEpisodes.render();
          }
        }
      });
    }

    if (global.TWAdvisorChat && global.TWAdvisorChat.init) {
      global.TWAdvisorChat.init({
        onPlanSaved: function () {
          renderHome();
          if (global.TWBuild) global.TWBuild.render();
          if (global.TWCalc) global.TWCalc.render();
        },
        onJumpRoute: function (target) {
          var id = String(target || "").trim();
          if (!id) return;
          if (id === "global-search") {
            if (global.TWGlobalSearch && global.TWGlobalSearch.open) global.TWGlobalSearch.open();
            return;
          }
          if (id === "build-compare") {
            if (global.TWNav) global.TWNav.setActiveRoute({ groupKey: "build", itemId: "build-loadout" });
            showView("build");
            if (global.TWBuild && global.TWBuild.setActiveSubTab) global.TWBuild.setActiveSubTab("compare");
            return;
          }
          if (id === "build-spec" || id === "build-loadout") {
            if (global.TWNav) global.TWNav.setActiveRoute({ groupKey: "build", itemId: "build-loadout" });
            showView("build");
            if (global.TWBuild && global.TWBuild.setActiveSubTab) global.TWBuild.setActiveSubTab("loadout");
            return;
          }
          if (_questsMap && _questsMap.has(id)) {
            if (global.TWNav) global.TWNav.setActiveRoute({ groupKey: "quests", itemId: "quests-graph" });
            showView("quests");
            selectNode(id, true);
            return;
          }
          if (global.TWNav && global.TWNav.triggerRouteById) {
            global.TWNav.triggerRouteById(id);
          }
        },
        onToast: showToast
      });
    }

    _multiCharDashboard = global.TWMultiCharDashboard.init($("multiCharDashboard"), {
      getQuests: function () { return { list: _questsDb, map: _questsMap }; },
      onOpenProfile: function (profileId) {
        handleProfileSwitch(profileId);
        global.TWNav.triggerRouteById("home");
      },
      onGroup: function (profileId) {
        handleProfileSwitch(profileId);
        global.TWNav.triggerRouteById("build-inventory");
        var field = $("itemEncyclopedia").querySelector("[name=group]");
        if (field) field.focus();
      }
    });

    if (global.TWNav) {
      global.TWNav.init({
        initialGroupKey: "home",
        initialItemId: "home",
        onNavigate: handleRoute
      });
    }

    renderLegalFooter();
    bindEvents();
    renderAll();
    showView("home");
    runAutoResetCheck(true);

    if (global.TWBossCombatLog) global.TWBossCombatLog.init();
    if (global.TWBuildShare) global.TWBuildShare.init();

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
