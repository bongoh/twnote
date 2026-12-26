/* TalesWeaver DB - Unified Navigation (Desktop Mega Menu + Mobile Drawer + Bottom Nav)
 * Plain global script (window.TWNav) compatible with file:// and static hosting.
 */
(function (global) {
  "use strict";

  var ICONS = {
    home: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 10.5L12 3l9 7.5"/><path d="M5 9.5V20a1 1 0 0 0 1 1h4.5v-6h3v6H18a1 1 0 0 0 1-1V9.5"/></svg>',
    build: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4.5 20a7.5 7.5 0 0 1 15 0"/></svg>',
    quests: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><polygon points="15.5 8.5 13.5 13.5 8.5 15.5 10.5 10.5 15.5 8.5"/></svg>',
    guide: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/><path d="M12 6v5l2-1.2L16 11V6"/></svg>',
    info: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 5.5A2.5 2.5 0 0 1 4.5 3H10a2 2 0 0 1 2 2v14.5a1.5 1.5 0 0 0-1.5-1.5H2z"/><path d="M22 5.5A2.5 2.5 0 0 0 19.5 3H14a2 2 0 0 0-2 2v14.5a1.5 1.5 0 0 1 1.5-1.5H22z"/></svg>',
    db: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14.5 4l5.5 5.5-8.5 8.5L6 12.5 14.5 4z"/><path d="M5 19l3.5-3.5"/><path d="M4 14l6 6"/></svg>',
    calc: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="2.5" width="16" height="19" rx="2.5"/><rect x="7.5" y="6" width="9" height="4" rx="1"/><circle cx="8.5" cy="14" r="1"/><circle cx="12" cy="14" r="1"/><circle cx="15.5" cy="14" r="1"/><circle cx="8.5" cy="17.5" r="1"/><circle cx="12" cy="17.5" r="1"/><circle cx="15.5" cy="17.5" r="1"/></svg>',
    sim: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 3h6"/><path d="M10 3v6.5L4.8 18.2A2 2 0 0 0 6.5 21h11a2 2 0 0 0 1.7-2.8L14 9.5V3"/><path d="M7.5 15h9"/></svg>',
    menu: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" aria-hidden="true"><line x1="4" y1="6.5" x2="20" y2="6.5"/><line x1="4" y1="12" x2="20" y2="12"/><line x1="4" y1="17.5" x2="20" y2="17.5"/></svg>',
    chevron: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="6 9 12 15 18 9"/></svg>'
  };

  var MENU_CONFIG = [
    {
      key: "home",
      label: "홈",
      icon: "home",
      direct: true,
      route: { id: "home", groupKey: "home", view: "home", label: "홈" }
    },
    {
      key: "build",
      label: "내 캐릭터",
      icon: "build",
      direct: true,
      route: { id: "build-loadout", groupKey: "build", view: "build", label: "내 캐릭터" }
    },
    {
      key: "quests",
      label: "퀘스트·숙제",
      icon: "quests",
      items: [
        { id: "quests-graph", label: "퀘스트 선행 관계도", view: "quests", cycle: "all", status: "ready" },
        { id: "quests-daily", label: "일일 · 주간 숙제", view: "quests", cycle: "daily", status: "ready" },
        { id: "quests-inner", label: "내실 현황 · 계산", view: "calc", subTab: "inner", status: "ready" }
      ]
    },
    {
      key: "guide",
      label: "가이드",
      icon: "guide",
      items: [
        { id: "guide-newbie", label: "0→310 쌩뉴비 육성", view: "guide", subTab: "newbie", status: "ready" },
        { id: "guide-inner", label: "6대 내실 가이드", view: "inner-guide", status: "ready" },
        { id: "guide-specup", label: "빠른 성장 · 진입 루트", view: "guide", subTab: "specup", status: "ready" },
        { id: "guide-boss", label: "보스 · 던전 실전 공략", view: "guide", subTab: "boss", status: "ready" },
        { id: "guide-eclipse-craft", label: "이클립스 · 아퀼 제작", view: "guide", subTab: "eclipse_craft", status: "ready" },
        { id: "guide-moncard", label: "몬스터카드 제작", view: "guide", subTab: "moncard", status: "ready" },
        { id: "guide-medals-cash", label: "훈장 도감 · 추천 캐시", view: "guide", subTab: "medals_cash", status: "ready" },
        { id: "guide-farming", label: "파밍 · 주화단 · 방구차", view: "guide", subTab: "farming_guide", status: "ready" }
      ]
    },
    {
      key: "info",
      label: "정보",
      icon: "info",
      items: [
        { id: "market-prices", label: "거래 · 시세", view: "market", subTab: "prices", status: "ready" },
        { id: "eta-ranking", label: "에타 순위 · 통계", view: "eta", subTab: "ranking", status: "ready" },
        { id: "info-updates", label: "업데이트 현황", view: "info", subTab: "updates", status: "ready" },
        { id: "info-events", label: "이벤트 달력", view: "info", subTab: "events", status: "ready" },
        { id: "info-skill", label: "스킬 정보", view: "info", subTab: "skill", status: "ready" },
        { id: "info-seed", label: "주간 시드 한도", view: "info", subTab: "seed", status: "ready" },
        { id: "info-battle-buff", label: "전투 버프 한도", view: "info", subTab: "battle_buff", status: "ready" },
        { id: "info-exp-buff", label: "경험치 버프", view: "info", subTab: "exp_buff", status: "ready" },
        { id: "info-rare-buff", label: "레어 버프", view: "info", subTab: "rare_buff", status: "ready" },
        { id: "info-eta", label: "에타 정보", view: "info", subTab: "eta", status: "ready" },
        { id: "info-soul", label: "소울 링크", view: "info", subTab: "soul_link", status: "ready" },
        { id: "info-crown", label: "크라운", view: "info", subTab: "crown", status: "ready" }
      ]
    },
    {
      key: "db",
      label: "DB",
      icon: "db",
      items: [
        { id: "db-equipment", label: "장비 DB", view: "items", subTab: "equipment", status: "ready" },
        { id: "db-ability", label: "어빌리티 DB", view: "items", subTab: "ability", status: "ready" },
        { id: "db-avatar", label: "아바타 DB", view: "items", subTab: "avatar", status: "ready" },
        { id: "db-ext-weapon", label: "확장 무기 DB", view: "items", subTab: "ext_weapon", status: "ready" },
        { id: "db-ext-costume", label: "확장 의상 DB", view: "items", subTab: "ext_costume", status: "ready" },
        { id: "db-hair", label: "헤어 DB", view: "items", subTab: "hair", status: "ready" },
        { id: "db-options", label: "부가옵션 DB", view: "items", subTab: "options", status: "ready" }
      ]
    },
    {
      key: "calc",
      label: "계산기",
      icon: "calc",
      items: [
        { id: "calc-acc", label: "명중 · 크리티컬", view: "calc", subTab: "hit", status: "ready" },
        { id: "calc-inherit", label: "상속서", view: "calc", subTab: "inherit", status: "ready" },
        { id: "calc-eta", label: "에타", view: "calc", subTab: "eta", status: "ready" },
        { id: "calc-exp", label: "경험치 버프", view: "calc", subTab: "exp", status: "ready" },
        { id: "calc-rare", label: "레어 버프", view: "calc", subTab: "rare", status: "ready" },
        { id: "calc-weapon", label: "무기 강화 대미지", view: "calc", subTab: "weapon", status: "ready" },
        { id: "calc-onekill", label: "사냥터 1킬", view: "calc", subTab: "onekill", status: "ready" },
        { id: "calc-equipment", label: "장비 재료", view: "calc", subTab: "equipment", status: "ready" },
        { id: "calc-encrypt", label: "인크립트 최적화", view: "calc", subTab: "encrypt", status: "ready" },
        { id: "calc-damage", label: "계수 · 대미지", view: "calc", subTab: "damage", status: "ready" },
        { id: "calc-inner", label: "내실", view: "calc", subTab: "inner", status: "ready" },
        { id: "calc-farming", label: "파밍 · 어밴던 · ELSO · 주화단", view: "calc", subTab: "farming", status: "ready" },
        { id: "market-appraise", label: "장비 적정가 · 직작", view: "market", subTab: "appraise", status: "ready" }
      ]
    },
    {
      key: "sim",
      label: "시뮬레이터",
      icon: "sim",
      items: [
        { id: "sim-avatar", label: "아바타 시뮬레이터", view: "sim", subTab: "avatar", status: "ready" },
        { id: "sim-encrypt", label: "인크립트", view: "sim", subTab: "encrypt", status: "ready" },
        { id: "sim-enhance", label: "장비 강화", view: "sim", subTab: "enhance", status: "ready" },
        { id: "sim-core", label: "코어 강화", view: "sim", subTab: "core", status: "ready" },
        { id: "sim-relic", label: "신조 렐릭", view: "sim", subTab: "relic", status: "ready" },
        { id: "sim-siena-aura", label: "시에나 기운", view: "sim", subTab: "siena_aura", status: "ready" },
        { id: "sim-siena-amp", label: "시에나 증폭", view: "sim", subTab: "siena_amp", status: "ready" },
        { id: "sim-hammer", label: "에이라의 망치", view: "sim", subTab: "eira_hammer", status: "ready" },
        { id: "sim-restat", label: "재분배", view: "sim", subTab: "restat", status: "ready" },
        { id: "sim-rates", label: "누적 확률", view: "sim", subTab: "rates", status: "ready" }
      ]
    }
  ];

  var _activeGroupKey = "quests";
  var _activeItemId = "quests-graph";
  var _hoveredGroupKey = null;
  var _megaOpen = false;
  var _drawerOpen = false;
  var _expandedDrawerGroups = new Set(["quests", "guide", "db"]);
  var _closeTimer = null;
  var _onNavigate = function () {};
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

  function findGroup(groupKey) {
    for (var i = 0; i < MENU_CONFIG.length; i++) {
      if (MENU_CONFIG[i].key === groupKey) return MENU_CONFIG[i];
    }
    return null;
  }

  function findItem(itemId) {
    for (var i = 0; i < MENU_CONFIG.length; i++) {
      var g = MENU_CONFIG[i];
      if (g.direct && g.route && g.route.id === itemId) return { group: g, item: g.route };
      var items = g.items || [];
      for (var j = 0; j < items.length; j++) {
        if (items[j].id === itemId) return { group: g, item: items[j] };
      }
    }
    return null;
  }

  function renderDesktopNav() {
    var nav = $("desktopNav");
    if (!nav) return;
    nav.innerHTML = MENU_CONFIG.map(function (g) {
      var isActive = g.key === _activeGroupKey;
      var isHover = g.key === _hoveredGroupKey && _megaOpen;
      return (
        '<button type="button" class="nav-top-btn' + (isActive ? " active" : "") + (isHover ? " is-hovered" : "") + '"' +
          ' data-nav-group="' + esc(g.key) + '"' +
          ' aria-expanded="' + (g.direct ? "false" : String(Boolean(_megaOpen && _hoveredGroupKey === g.key))) + '">' +
          '<span class="nav-icon">' + (ICONS[g.icon] || "") + "</span>" +
          "<span>" + esc(g.label) + "</span>" +
        "</button>"
      );
    }).join("");
  }

  function renderMegaMenu() {
    var grid = $("megaMenuGrid");
    var panel = $("megaMenuPanel");
    if (!grid || !panel) return;

    var cols = MENU_CONFIG.filter(function (g) { return Array.isArray(g.items) && g.items.length > 0; });
    grid.innerHTML = cols.map(function (g) {
      var isActiveCol = g.key === _activeGroupKey;
      var isHoveredCol = g.key === _hoveredGroupKey;
      var links = g.items.map(function (it) {
        var isActiveLink = it.id === _activeItemId;
        var soonCls = it.status === "soon" ? " is-soon" : "";
        return (
          '<button type="button" class="mega-link' + (isActiveLink ? " is-active-link" : "") + soonCls + '"' +
            ' data-nav-group="' + esc(g.key) + '" data-nav-item="' + esc(it.id) + '">' +
            esc(it.label) +
            (it.status === "soon" ? '<span class="mega-soon-dot" title="' + esc(it.badge || "예정") + '"></span>' : "") +
          "</button>"
        );
      }).join("");
      return (
        '<div class="mega-col' + (isActiveCol ? " is-active-col" : "") + (isHoveredCol ? " is-hovered" : "") + '" data-col-key="' + esc(g.key) + '">' +
          '<div class="mega-col-title">' + esc(g.label) + "</div>" +
          links +
        "</div>"
      );
    }).join("");

    panel.classList.toggle("open", _megaOpen);
    panel.setAttribute("aria-hidden", String(!_megaOpen));
  }

  function renderMobileDrawer() {
    var nav = $("mobileDrawerNav");
    if (!nav) return;
    nav.innerHTML = MENU_CONFIG.map(function (g) {
      var isActive = g.key === _activeGroupKey;
      if (g.direct) {
        return (
          '<button type="button" class="drawer-direct-btn' + (isActive ? " active" : "") + '"' +
            ' data-drawer-group="' + esc(g.key) + '" data-drawer-item="' + esc(g.route.id) + '">' +
            '<span class="nav-icon">' + (ICONS[g.icon] || "") + "</span>" +
            "<span>" + esc(g.label) + "</span>" +
          "</button>"
        );
      }
      var isExpanded = _expandedDrawerGroups.has(g.key);
      var subHtml = (g.items || []).map(function (it) {
        var isActItem = it.id === _activeItemId;
        return (
          '<button type="button" class="drawer-sub-link' + (isActItem ? " active" : "") + (it.status === "soon" ? " is-soon" : "") + '"' +
            ' data-drawer-group="' + esc(g.key) + '" data-drawer-item="' + esc(it.id) + '">' +
            "<span>" + esc(it.label) + "</span>" +
            (it.status === "soon" ? '<span class="drawer-soon-pill">' + esc(it.badge || "예정") + "</span>" : "") +
          "</button>"
        );
      }).join("");
      return (
        '<div class="drawer-group' + (isExpanded ? " expanded" : "") + '">' +
          '<button type="button" class="drawer-group-btn' + (isActive ? " active" : "") + '" data-drawer-toggle="' + esc(g.key) + '" aria-expanded="' + String(isExpanded) + '">' +
            '<span class="drawer-group-label"><span class="nav-icon">' + (ICONS[g.icon] || "") + "</span><span>" + esc(g.label) + "</span></span>" +
            '<span class="drawer-chevron">' + ICONS.chevron + "</span>" +
          "</button>" +
          '<div class="drawer-sub-list">' + subHtml + "</div>" +
        "</div>"
      );
    }).join("");
  }

  function renderMobileBottomNav() {
    var nav = $("mobileBottomNav");
    if (!nav) return;
    var tabs = [
      { key: "home", label: "홈", icon: "home", itemId: "home" },
      { key: "quests", label: "퀘스트", icon: "quests", itemId: "quests-graph" },
      { key: "db", label: "DB", icon: "db", itemId: "db-equipment" },
      { key: "calc", label: "계산기", icon: "calc", itemId: "calc-acc" },
      { key: "menu", label: "메뉴", icon: "menu", isMenu: true }
    ];
    nav.innerHTML = tabs.map(function (t) {
      var isAct = t.isMenu
        ? (_drawerOpen || _activeGroupKey === "build" || _activeGroupKey === "guide")
        : (!_drawerOpen && (_activeGroupKey === t.key || (t.key === "calc" && (_activeGroupKey === "info" || _activeGroupKey === "sim"))));
      return (
        '<button type="button" class="bottom-nav-btn' + (isAct ? " active" : "") + '"' +
          (t.isMenu ? ' data-bottom-menu="1"' : ' data-bottom-group="' + esc(t.key) + '" data-bottom-item="' + esc(t.itemId) + '"') +
          ' aria-current="' + (isAct ? "page" : "false") + '">' +
          '<span class="bottom-nav-icon">' + (ICONS[t.icon] || "") + "</span>" +
          '<span class="bottom-nav-label">' + esc(t.label) + "</span>" +
        "</button>"
      );
    }).join("");
  }

  function syncMegaClasses() {
    var nav = $("desktopNav");
    var panel = $("megaMenuPanel");
    if (nav) {
      nav.querySelectorAll("[data-nav-group]").forEach(function (btn) {
        var key = btn.dataset.navGroup;
        var g = findGroup(key);
        btn.classList.toggle("active", key === _activeGroupKey);
        btn.classList.toggle("is-hovered", Boolean(_megaOpen && key === _hoveredGroupKey));
        btn.setAttribute("aria-expanded", g && g.direct ? "false" : String(Boolean(_megaOpen && key === _hoveredGroupKey)));
      });
    }
    if (panel) {
      panel.classList.toggle("open", _megaOpen);
      panel.setAttribute("aria-hidden", String(!_megaOpen));
      panel.querySelectorAll(".mega-col").forEach(function (col) {
        col.classList.toggle("is-active-col", col.dataset.colKey === _activeGroupKey);
        col.classList.toggle("is-hovered", Boolean(_megaOpen && col.dataset.colKey === _hoveredGroupKey));
      });
      panel.querySelectorAll(".mega-link").forEach(function (link) {
        link.classList.toggle("is-active-link", link.dataset.navItem === _activeItemId);
      });
    }
  }

  function openMegaMenu(groupKey) {
    if (_closeTimer) {
      global.clearTimeout(_closeTimer);
      _closeTimer = null;
    }
    _hoveredGroupKey = groupKey || _activeGroupKey;
    _megaOpen = true;
    syncMegaClasses();
  }

  function closeMegaMenu() {
    if (_closeTimer) {
      global.clearTimeout(_closeTimer);
      _closeTimer = null;
    }
    _megaOpen = false;
    _hoveredGroupKey = null;
    syncMegaClasses();
  }

  function scheduleCloseMega() {
    if (_closeTimer) global.clearTimeout(_closeTimer);
    _closeTimer = global.setTimeout(function () {
      closeMegaMenu();
    }, 150);
  }

  function openDrawer() {
    _drawerOpen = true;
    if (_activeGroupKey && _activeGroupKey !== "home") {
      _expandedDrawerGroups.add(_activeGroupKey);
    }
    renderMobileDrawer();
    renderMobileBottomNav();
    var drawer = $("mobileDrawer");
    var backdrop = $("mobileDrawerBackdrop");
    if (drawer) drawer.classList.add("open");
    if (backdrop) backdrop.classList.add("open");
    document.body.classList.add("drawer-locked");
  }

  function closeDrawer() {
    _drawerOpen = false;
    var drawer = $("mobileDrawer");
    var backdrop = $("mobileDrawerBackdrop");
    if (drawer) drawer.classList.remove("open");
    if (backdrop) backdrop.classList.remove("open");
    document.body.classList.remove("drawer-locked");
    renderMobileBottomNav();
  }

  function closeAll() {
    closeMegaMenu();
    closeDrawer();
  }

  function triggerRouteById(itemId) {
    var found = findItem(itemId);
    if (!found) return;
    var route = Object.assign({ groupKey: found.group.key }, found.item);
    closeAll();
    setActiveRoute({ groupKey: route.groupKey, itemId: route.id });
    _onNavigate(route);
  }

  function setActiveRoute(info) {
    if (info && info.groupKey) _activeGroupKey = info.groupKey;
    if (info && info.itemId) _activeItemId = info.itemId;
    renderDesktopNav();
    renderMegaMenu();
    renderMobileDrawer();
    renderMobileBottomNav();
  }

  function bindEvents() {
    if (_bound) return;
    _bound = true;

    var shell = document.querySelector(".header-shell");
    var desktopNav = $("desktopNav");
    var megaPanel = $("megaMenuPanel");

    if (shell) {
      shell.addEventListener("mouseleave", function () {
        if (_megaOpen) scheduleCloseMega();
      });
      shell.addEventListener("mouseenter", function () {
        if (_closeTimer) {
          global.clearTimeout(_closeTimer);
          _closeTimer = null;
        }
      });
    }

    if (desktopNav) {
      desktopNav.addEventListener("mouseover", function (e) {
        var btn = e.target.closest("[data-nav-group]");
        if (!btn) return;
        var key = btn.dataset.navGroup;
        var g = findGroup(key);
        if (!g || g.direct) {
          if (_megaOpen) scheduleCloseMega();
          return;
        }
        openMegaMenu(key);
      });

      desktopNav.addEventListener("click", function (e) {
        var btn = e.target.closest("[data-nav-group]");
        if (!btn) return;
        var key = btn.dataset.navGroup;
        var g = findGroup(key);
        if (!g) return;
        if (g.direct) {
          triggerRouteById(g.route.id);
          return;
        }
        if (_megaOpen && _hoveredGroupKey === key) {
          closeMegaMenu();
        } else {
          openMegaMenu(key);
        }
      });
    }

    if (megaPanel) {
      megaPanel.addEventListener("mouseover", function (e) {
        var col = e.target.closest("[data-col-key]");
        if (!col) return;
        var key = col.dataset.colKey;
        if (key !== _hoveredGroupKey) {
          _hoveredGroupKey = key;
          syncMegaClasses();
        }
      });

      megaPanel.addEventListener("click", function (e) {
        var link = e.target.closest("[data-nav-item]");
        if (!link) return;
        triggerRouteById(link.dataset.navItem);
      });
    }

    var menuBtn = $("mobileMenuBtn");
    if (menuBtn) menuBtn.addEventListener("click", openDrawer);

    var closeBtn = $("closeMobileDrawerBtn");
    if (closeBtn) closeBtn.addEventListener("click", closeDrawer);

    var backdrop = $("mobileDrawerBackdrop");
    if (backdrop) backdrop.addEventListener("click", closeDrawer);

    var drawerNav = $("mobileDrawerNav");
    if (drawerNav) {
      drawerNav.addEventListener("click", function (e) {
        var toggle = e.target.closest("[data-drawer-toggle]");
        if (toggle) {
          var gKey = toggle.dataset.drawerToggle;
          if (_expandedDrawerGroups.has(gKey)) _expandedDrawerGroups.delete(gKey);
          else _expandedDrawerGroups.add(gKey);
          renderMobileDrawer();
          return;
        }
        var link = e.target.closest("[data-drawer-item]");
        if (link) {
          triggerRouteById(link.dataset.drawerItem);
        }
      });
    }

    var bottomNav = $("mobileBottomNav");
    if (bottomNav) {
      bottomNav.addEventListener("click", function (e) {
        var btn = e.target.closest("button");
        if (!btn) return;
        if (btn.dataset.bottomMenu) {
          if (_drawerOpen) closeDrawer();
          else openDrawer();
          return;
        }
        if (btn.dataset.bottomItem) {
          triggerRouteById(btn.dataset.bottomItem);
        }
      });
    }

    document.addEventListener("click", function (e) {
      if (_megaOpen && !e.target.closest(".header-shell")) {
        closeMegaMenu();
      }
    });
  }

  function init(config) {
    var cfg = config || {};
    if (typeof cfg.onNavigate === "function") _onNavigate = cfg.onNavigate;
    if (cfg.initialGroupKey) _activeGroupKey = cfg.initialGroupKey;
    if (cfg.initialItemId) _activeItemId = cfg.initialItemId;
    renderDesktopNav();
    renderMegaMenu();
    renderMobileDrawer();
    renderMobileBottomNav();
    bindEvents();
  }

  global.TWNav = {
    MENU_CONFIG: MENU_CONFIG,
    init: init,
    setActiveRoute: setActiveRoute,
    triggerRouteById: triggerRouteById,
    openMegaMenu: openMegaMenu,
    closeMegaMenu: closeMegaMenu,
    openDrawer: openDrawer,
    closeDrawer: closeDrawer,
    closeAll: closeAll,
    hasOpenOverlay: function () { return _megaOpen || _drawerOpen; }
  };
})(window);
