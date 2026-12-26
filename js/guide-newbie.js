/* TalesWeaver DB - 0->310 Newbie Leveling, 10-Step Max-Level & Money Makers Module
 * Plain global script (window.TWGuideNewbie) compatible with file:// and static hosting.
 * Zero external image URLs: all screenshots served from ./assets/images/newbie/*.webp.
 */
(function (global) {
  "use strict";

  var SECTION_FILTERS = [
    { key: "all", label: "전체 보기" },
    { key: "burning", label: "버닝+도약 (6단계)" },
    { key: "leveling", label: "노버닝 1→310 (9단계)" },
    { key: "maxlevel", label: "만렙 정착 (10단계)" },
    { key: "roadmap", label: "자본·계열 장비표" },
    { key: "essentials", label: "단축키·도핑·돈벌이" }
  ];

  var _data = null;
  var _state = {
    section: "all",
    selectedJob: "",
    showArmorTable: false,
    roadmapBranch: "single",
    expandedStep: null,
    fallbackLightbox: null
  };
  var _galleryRegistry = {};
  var _modalBound = false;
  var _fbLbBound = false;
  var _lastChecks = {};
  var _hooksRef = { onToggleCheck: null, onOpenTab: null, onRefresh: null };

  function esc(str) {
    if (global.TWGraph && global.TWGraph.escapeHtml) return global.TWGraph.escapeHtml(str);
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }

  function safeImgSrc(rel) {
    if (!rel || typeof rel !== "string") return "";
    var t = rel.trim().replace(/^\/+/, "");
    if (!t || t.indexOf("..") >= 0 || /^https?:/i.test(t) || /^javascript:/i.test(t)) return "";
    return "./assets/images/" + t.split("/").map(encodeURIComponent).join("/");
  }

  function getData() {
    if (_data && typeof _data === "object") return _data;
    var fb = global.TW_FALLBACK_DATA && global.TW_FALLBACK_DATA.newbieGuide;
    return (fb && typeof fb === "object")
      ? fb
      : { warnings: [], charLevelingTable: [], levelingSteps: [], maxLevelSteps: [], refinementChecklist: [], moneyMakers: [] };
  }

  function getActiveJobName() {
    if (_state.selectedJob) return _state.selectedJob;
    if (global.TWState && global.TWState.getActiveProfile) {
      var p = global.TWState.getActiveProfile();
      if (p && p.job && p.job !== "미지정") return p.job;
    }
    return "티치엘";
  }

  function renderGalleryStrip(images, galleryKey) {
    var list = Array.isArray(images) ? images : [];
    if (!list.length) return "";
    _galleryRegistry[galleryKey] = list;
    var items = list.map(function (im, idx) {
      var url = safeImgSrc(im.src);
      if (!url) return "";
      var cap = im.caption || ("스크린샷 " + (idx + 1));
      return (
        '<button type="button" class="guide-thumb-btn" data-nb-zoom="' + esc(galleryKey) + '" data-nb-idx="' + idx + '" title="' + esc(cap) + ' (클릭 확대)">' +
          '<img class="guide-thumb-img" src="' + esc(url) + '" alt="' + esc(cap) + '" loading="lazy" />' +
          '<span class="guide-thumb-cap">' + esc(cap) + "</span>" +
        "</button>"
      );
    }).join("");
    return '<div class="guide-gallery-grid is-compact">' + items + "</div>";
  }

  function renderStepCard(st, checks, keyPrefix, groupKey, idx) {
    var done = Boolean(checks && checks[st.id]);
    var bullets = (st.bullets || []).map(function (b) { return "<li>" + esc(b) + "</li>"; }).join("");
    var actionBtn = st.actionTab
      ? '<div class="guide-link-row"><button type="button" class="btn btn-sm btn-soft" data-nb-open-tab="' + esc(st.actionTab) + '">' + esc(st.actionLabel || "관련 탭 열기") + "</button></div>"
      : "";
    return (
      '<article class="guide-step-card' + (done ? " is-done" : "") + '">' +
        '<div class="guide-step-head">' +
          '<label class="guide-check-label">' +
            '<input type="checkbox" data-guide-check="' + esc(st.id) + '"' + (done ? " checked" : "") + " />" +
            '<span class="guide-stage-pill">' + esc(st.stage) + "</span>" +
            "<strong>" + esc(st.title) + "</strong>" +
          "</label>" +
          '<button type="button" class="btn btn-sm btn-soft guide-expand-btn" data-nb-expand-group="' + esc(groupKey) + '" data-nb-expand-idx="' + idx + '">크게 보기</button>' +
        "</div>" +
        '<p class="guide-step-summary">' + esc(st.summary) + "</p>" +
        '<ul class="guide-bullet-list">' + bullets + "</ul>" +
        renderGalleryStrip(st.images, keyPrefix + "_" + st.id) +
        actionBtn +
      "</article>"
    );
  }

  /* ==========================================================================
   * Fallback Lightbox (if TWGuideBeginner.openLightboxList is unavailable)
   * ========================================================================== */

  function ensureFallbackLightboxEl() {
    var el = document.getElementById("guideLightbox");
    if (!el) {
      el = document.createElement("div");
      el.id = "guideLightbox";
      el.className = "guide-lightbox-backdrop";
      el.setAttribute("role", "dialog");
      el.setAttribute("aria-modal", "true");
      el.setAttribute("aria-label", "가이드 스크린샷 확대 보기");
      document.body.appendChild(el);
    }
    if (!_fbLbBound) {
      _fbLbBound = true;
      el.addEventListener("click", function (e) {
        if (!_state.fallbackLightbox) return;
        if (e.target === el || e.target.closest("[data-gb-lb='close']")) {
          closeFallbackLightbox();
        } else if (e.target.closest("[data-gb-lb='prev']")) {
          stepFallbackLightbox(-1);
        } else if (e.target.closest("[data-gb-lb='next']")) {
          stepFallbackLightbox(1);
        }
      });
    }
    return el;
  }

  function renderFallbackLightbox() {
    var el = ensureFallbackLightboxEl();
    var lb = _state.fallbackLightbox;
    if (!lb || !lb.list || !lb.list.length) {
      el.classList.remove("open");
      el.innerHTML = "";
      return;
    }
    var item = lb.list[lb.index] || lb.list[0];
    var url = safeImgSrc(item.src);
    var total = lb.list.length;
    el.innerHTML =
      '<div class="guide-lightbox-dialog">' +
        '<div class="guide-lightbox-head">' +
          "<span>" + (lb.index + 1) + " / " + total + "</span>" +
          '<button type="button" class="btn btn-sm" data-gb-lb="close" aria-label="확대 창 닫기">닫기 (ESC)</button>' +
        "</div>" +
        '<div class="guide-lightbox-body">' +
          '<img class="guide-lightbox-img" src="' + esc(url) + '" alt="' + esc(item.caption || "") + '" />' +
        "</div>" +
        '<div class="guide-lightbox-foot">' +
          '<p class="guide-lightbox-cap">' + esc(item.caption || "") + "</p>" +
          (total > 1
            ? '<div class="guide-lightbox-nav">' +
                '<button type="button" class="btn btn-sm" data-gb-lb="prev">← 이전</button>' +
                '<button type="button" class="btn btn-sm" data-gb-lb="next">다음 →</button>' +
              "</div>"
            : "") +
        "</div>" +
      "</div>";
    el.classList.add("open");
  }

  function stepFallbackLightbox(delta) {
    var lb = _state.fallbackLightbox;
    if (!lb || !lb.list || lb.list.length <= 1) return false;
    lb.index = (lb.index + delta + lb.list.length) % lb.list.length;
    renderFallbackLightbox();
    return true;
  }

  function closeFallbackLightbox() {
    if (!_state.fallbackLightbox) return false;
    _state.fallbackLightbox = null;
    var el = document.getElementById("guideLightbox");
    if (el) {
      el.classList.remove("open");
      el.innerHTML = "";
    }
    return true;
  }

  function openImageLightbox(images, idx) {
    if (!Array.isArray(images) || !images.length) return false;
    if (global.TWGuideBeginner && typeof global.TWGuideBeginner.openLightboxList === "function") {
      return global.TWGuideBeginner.openLightboxList(images, idx);
    }
    var safeIdx = Math.max(0, Math.min(images.length - 1, Number(idx) || 0));
    _state.fallbackLightbox = { list: images, index: safeIdx };
    renderFallbackLightbox();
    return true;
  }

  /* ==========================================================================
   * STEP 1~9 & Max-Level 1~10 Expanded Modal
   * ========================================================================== */

  function getStepGroupList(groupKey) {
    var d = getData();
    if (groupKey === "burning") return ((d.burningLeapTrack || {}).steps) || [];
    return groupKey === "maxlevel" ? (d.maxLevelSteps || []) : (d.levelingSteps || []);
  }

  function ensureModalEl() {
    var el = document.getElementById("guideNewbieStepModal");
    if (!el) {
      el = document.createElement("div");
      el.id = "guideNewbieStepModal";
      el.className = "guide-step-modal-backdrop";
      el.setAttribute("role", "dialog");
      el.setAttribute("aria-modal", "true");
      el.setAttribute("aria-label", "육성 단계 크게 보기");
      document.body.appendChild(el);
    }
    if (!_modalBound) {
      _modalBound = true;
      el.addEventListener("click", function (e) {
        if (e.target === el || e.target.closest("[data-nb-modal='close']")) {
          closeModal();
          return;
        }
        var prevBtn = e.target.closest("[data-nb-modal='prev']");
        if (prevBtn) {
          stepExpandedModal(-1);
          return;
        }
        var nextBtn = e.target.closest("[data-nb-modal='next']");
        if (nextBtn) {
          stepExpandedModal(1);
          return;
        }
        var shotBtn = e.target.closest("[data-nb-modal-shot]");
        if (shotBtn && _state.expandedStep) {
          var list = getStepGroupList(_state.expandedStep.group);
          var st = list[_state.expandedStep.index];
          if (st && Array.isArray(st.images)) {
            openImageLightbox(st.images, Number(shotBtn.dataset.nbModalShot) || 0);
          }
          return;
        }
        var tabBtn = e.target.closest("[data-nb-modal-tab]");
        if (tabBtn) {
          var targetTab = tabBtn.dataset.nbModalTab;
          closeModal();
          if (typeof _hooksRef.onOpenTab === "function") _hooksRef.onOpenTab(targetTab);
        }
      });
      el.addEventListener("change", function (e) {
        var chkId = e.target && e.target.dataset && e.target.dataset.nbModalCheck;
        if (!chkId) return;
        _lastChecks[chkId] = Boolean(e.target.checked);
        if (typeof _hooksRef.onToggleCheck === "function") {
          _hooksRef.onToggleCheck(chkId, Boolean(e.target.checked));
        } else if (typeof _hooksRef.onRefresh === "function") {
          _hooksRef.onRefresh();
        }
        renderExpandedModal(_lastChecks);
      });
    }
    return el;
  }

  function renderExpandedModal(checks) {
    var el = ensureModalEl();
    var exp = _state.expandedStep;
    if (!exp) {
      el.classList.remove("open");
      el.innerHTML = "";
      return;
    }
    var list = getStepGroupList(exp.group);
    if (!list.length) {
      closeModal();
      return;
    }
    var safeIdx = Math.max(0, Math.min(list.length - 1, exp.index));
    exp.index = safeIdx;
    var st = list[safeIdx];
    var done = Boolean(checks && checks[st.id]);
    var bullets = (st.bullets || []).map(function (b) { return "<li>" + esc(b) + "</li>"; }).join("");
    var shots = (st.images || []).map(function (im, i) {
      var url = safeImgSrc(im.src);
      if (!url) return "";
      var cap = im.caption || ("스크린샷 " + (i + 1));
      return (
        '<button type="button" class="guide-step-shot-card" data-nb-modal-shot="' + i + '" title="' + esc(cap) + ' (클릭 시 더 크게 확대)">' +
          '<img src="' + esc(url) + '" alt="' + esc(cap) + '" />' +
          '<span><strong>' + (i + 1) + ".</strong> " + esc(cap) + "</span>" +
        "</button>"
      );
    }).join("");
    var groupLabel = exp.group === "burning" ? "버닝+도약" : (exp.group === "maxlevel" ? "만렙 정착" : "1→310 육성");
    el.innerHTML =
      '<div class="guide-step-modal-dialog">' +
        '<div class="guide-step-modal-head">' +
          '<div class="guide-step-modal-title">' +
            '<span class="guide-stage-pill">' + esc(groupLabel) + " · " + esc(st.stage) + "</span>" +
            "<h3>" + esc(st.title) + "</h3>" +
          "</div>" +
          '<button type="button" class="btn btn-sm" data-nb-modal="close" aria-label="단계 창 닫기">닫기 (ESC)</button>' +
        "</div>" +
        '<div class="guide-step-modal-body">' +
          '<label class="guide-step-modal-check' + (done ? " is-done" : "") + '">' +
            '<input type="checkbox" data-nb-modal-check="' + esc(st.id) + '"' + (done ? " checked" : "") + " />" +
            "<span>" + (done ? "완료됨 (클릭 시 해제)" : "이 단계 완료 체크") + "</span>" +
          "</label>" +
          '<p class="guide-step-modal-summary">' + esc(st.summary) + "</p>" +
          '<ul class="guide-bullet-list guide-step-modal-list">' + bullets + "</ul>" +
          (shots
            ? '<div class="guide-step-modal-shots-wrap"><div class="guide-sub-lbl">단계 스크린샷 (' + st.images.length + '장 · 클릭 시 배율 확대)</div><div class="guide-step-modal-shots">' + shots + "</div></div>"
            : "") +
          (st.actionTab
            ? '<div class="guide-link-row"><button type="button" class="btn btn-sm btn-soft" data-nb-modal-tab="' + esc(st.actionTab) + '">' + esc(st.actionLabel || "관련 탭 열기") + "</button></div>"
            : "") +
        "</div>" +
        '<div class="guide-step-modal-foot">' +
          '<button type="button" class="btn btn-sm" data-nb-modal="prev"' + (safeIdx <= 0 ? " disabled" : "") + ">← 이전 단계</button>" +
          '<span class="muted-note">' + (safeIdx + 1) + " / " + list.length + "</span>" +
          '<button type="button" class="btn btn-sm btn-primary" data-nb-modal="next"' + (safeIdx >= list.length - 1 ? " disabled" : "") + ">다음 단계 →</button>" +
        "</div>" +
      "</div>";
    el.classList.add("open");
  }

  function openStepModal(groupKey, idx, checks) {
    var list = getStepGroupList(groupKey);
    if (!list.length) return false;
    var safeIdx = Math.max(0, Math.min(list.length - 1, Number(idx) || 0));
    if (checks && typeof checks === "object") _lastChecks = checks;
    _state.expandedStep = { group: (groupKey === "burning" || groupKey === "maxlevel") ? groupKey : "leveling", index: safeIdx };
    renderExpandedModal(_lastChecks);
    return true;
  }

  function stepExpandedModal(delta) {
    var exp = _state.expandedStep;
    if (!exp) return false;
    var list = getStepGroupList(exp.group);
    var next = exp.index + delta;
    if (next < 0 || next >= list.length) return false;
    exp.index = next;
    renderExpandedModal(_lastChecks);
    return true;
  }

  function closeModal() {
    if (closeFallbackLightbox()) return true;
    if (!_state.expandedStep) return false;
    _state.expandedStep = null;
    var el = document.getElementById("guideNewbieStepModal");
    if (el) {
      el.classList.remove("open");
      el.innerHTML = "";
    }
    return true;
  }

  /* ==========================================================================
   * Main View Render
   * ========================================================================== */

  function renderHtml(checks) {
    _galleryRegistry = {};
    _lastChecks = checks || {};
    var d = getData();
    var ch = _lastChecks;

    var warnHtml = (d.warnings || []).map(function (w) {
      return '<div class="guide-warn-banner' + (w.level === "danger" ? " is-danger" : "") + '"><strong>' + esc(w.title) + ":</strong> " + esc(w.text) + "</div>";
    }).join("");

    var charList = d.charLevelingTable || [];
    var activeJob = getActiveJobName();
    var charObj = charList.find(function (c) { return c.job === activeJob; }) || charList[0] || {
      job: "티치엘", recommendedBranch: "-", aoeSkill: "-", singleSkill: "-", weapon: "-",
      mainStat: "-", subStat: "-", recommendedArmor: "-", mainElement: "-", startNote: ""
    };
    var charOpts = charList.map(function (c) {
      return '<option value="' + esc(c.job) + '"' + (c.job === charObj.job ? " selected" : "") + ">" + esc(c.job) + "</option>";
    }).join("");

    var secPills = SECTION_FILTERS.map(function (f) {
      var act = _state.section === f.key;
      return '<button type="button" class="chip' + (act ? " active" : "") + '" data-nb-section="' + esc(f.key) + '">' + esc(f.label) + "</button>";
    }).join("");

    var lvSteps = d.levelingSteps || [];
    var lvDone = lvSteps.filter(function (s) { return Boolean(ch[s.id]); }).length;
    var lvPct = lvSteps.length ? Math.round((lvDone / lvSteps.length) * 100) : 0;

    var maxSteps = d.maxLevelSteps || [];
    var maxDone = maxSteps.filter(function (s) { return Boolean(ch[s.id]); }).length;
    var maxPct = maxSteps.length ? Math.round((maxDone / maxSteps.length) * 100) : 0;

    var refList = d.refinementChecklist || [];
    var refDone = refList.filter(function (r) { return Boolean(ch[r.id]); }).length;

    var showBurning = _state.section === "all" || _state.section === "burning";
    var showLeveling = _state.section === "all" || _state.section === "leveling";
    var showMax = _state.section === "all" || _state.section === "maxlevel";
    var showRoadmap = _state.section === "all" || _state.section === "roadmap";
    var showEssentials = _state.section === "all" || _state.section === "essentials";

    var bl = d.burningLeapTrack || {};
    var blSteps = bl.steps || [];
    var blDone = blSteps.filter(function (s) { return Boolean(ch[s.id]); }).length;
    var blPct = blSteps.length ? Math.round((blDone / blSteps.length) * 100) : 0;
    var burningHtml = (showBurning && blSteps.length)
      ? (
        '<section class="guide-checklist-card">' +
          '<div class="guide-chk-head">' +
            '<div><span class="calc-eyebrow">ver.261105 버닝+도약 스타터 트랙</span><h3>' + esc(bl.title || "버닝 + 도약 핵심 루트") + '</h3><p>' + esc(bl.summary || "") + "</p></div>" +
            '<span class="tier-pill">' + blDone + " / " + blSteps.length + " (" + blPct + "%)</span>" +
          "</div>" +
          '<div class="progress-track mini-track"><div class="progress-fill is-quest" style="width:' + blPct + '%"></div></div>' +
          '<div class="nb-warn-stack">' + (bl.traps || []).map(function (t) {
            return '<div class="guide-warn-banner' + (t.level === "danger" ? " is-danger" : "") + '"><strong>' + esc(t.title) + ":</strong> " + esc(t.text) + "</div>";
          }).join("") + "</div>" +
          '<div class="guide-step-grid">' + blSteps.map(function (s, idx) { return renderStepCard(s, ch, "nb_bl", "burning", idx); }).join("") + "</div>" +
        "</section>"
      )
      : "";

    var rm = d.gearRoadmap || {};
    var mats = rm.matrices || {};
    var activeBranch = mats[_state.roadmapBranch] ? _state.roadmapBranch : "single";
    var activeMat = mats[activeBranch] || { label: "", rows: [] };
    var roadmapHtml = (showRoadmap && rm.budgetTiers)
      ? (
        '<section class="guide-checklist-card">' +
          '<div class="guide-chk-head">' +
            '<div><span class="calc-eyebrow">ver.261105 자본별 · 계열별 종결 로드맵</span><h3>' + esc(rm.title || "자본별 · 계열별 장비 세팅 로드맵") + "</h3></div>" +
            '<div class="view-mode-toggle">' +
              Object.keys(mats).map(function (bk) {
                return '<button type="button" class="view-mode-btn' + (bk === activeBranch ? " is-active" : "") + '" data-nb-branch="' + esc(bk) + '">' + esc(mats[bk].label) + "</button>";
              }).join("") +
            "</div>" +
          "</div>" +
          '<div class="nb-budget-grid">' + (rm.budgetTiers || []).map(function (bt) {
            return '<div class="guide-info-box"><div class="guide-ms-head"><span class="guide-stage-pill">' + esc(bt.tier) + '</span><span class="guide-ms-reward">' + esc(bt.goal) + '</span></div><p>' + esc(bt.summary) + "</p></div>";
          }).join("") + "</div>" +
          '<div class="info-data-table-wrap"><table class="info-data-table"><thead><tr><th>부위</th><th>4각</th><th>5각 에타1 (이클6보)</th><th>5각 에타5 (아일단)</th><th>5각 에타10 (아어단)</th><th>5각 에타41 (주화단)</th></tr></thead><tbody>' +
            (activeMat.rows || []).map(function (r) {
              return "<tr>" + r.map(function (cell, ci) { return ci === 0 ? "<td><strong>" + esc(cell) + "</strong></td>" : "<td>" + esc(cell) + "</td>"; }).join("") + "</tr>";
            }).join("") +
          "</tbody></table></div>" +
          '<div class="nb-rules-grid">' + (rm.craftRules || []).map(function (cr) {
            return '<div class="guide-warn-banner"><strong>' + esc(cr.title) + ":</strong> " + esc(cr.detail) + "</div>";
          }).join("") + "</div>" +
        "</section>"
      )
      : "";

    var es = d.essentialsCheatSheet || {};
    var essentialsHtml = (showEssentials && es.shortcuts)
      ? (
        '<section class="guide-checklist-card">' +
          '<div class="guide-chk-head">' +
            '<div><span class="calc-eyebrow">뉴비 필수 세팅 · 시간 절약 치트시트</span><h3>' + esc(es.title || "필수 설정 · 도핑 · 코인 우선순위") + "</h3></div>" +
            '<span class="tier-pill">7+1 도핑</span>' +
          "</div>" +
          '<div class="guide-craft-grid">' +
            '<div class="guide-info-box"><h4>필수 단축키 &amp; 게임 설정</h4><ul class="guide-bullet-list">' +
              (es.shortcuts || []).map(function (sc) { return "<li><strong>" + esc(sc.key) + ":</strong> " + esc(sc.desc) + "</li>"; }).join("") +
            "</ul></div>" +
            '<div class="guide-info-box"><h4>물약 2단계 &amp; 기본 도핑 7+1</h4><ul class="guide-bullet-list">' +
              (es.potions || []).map(function (pt) { return "<li><strong>" + esc(pt.tier) + ":</strong> " + esc(pt.item) + " — " + esc(pt.note) + "</li>"; }).join("") +
              (es.doping7plus1 || []).map(function (dp) { return "<li>" + esc(dp) + "</li>"; }).join("") +
            "</ul>" + (es.explorationNote ? '<div class="guide-warn-banner">' + esc(es.explorationNote) + "</div>" : "") + "</div>" +
          "</div>" +
          '<div class="guide-craft-grid">' +
            '<div class="info-data-table-wrap"><table class="info-data-table"><thead><tr><th>구분</th><th>추천 칭호</th><th>효과</th><th>입수처</th></tr></thead><tbody>' +
              (es.titlesByBudget || []).map(function (tb) { return "<tr><td><strong>" + esc(tb.budget) + "</strong></td><td>" + esc(tb.title) + "</td><td>" + esc(tb.stats) + "</td><td>" + esc(tb.where) + "</td></tr>"; }).join("") +
            "</tbody></table></div>" +
            '<div class="guide-info-box"><h4>이벤트 · 패스 코인 우선순위</h4><ul class="guide-bullet-list">' +
              (es.coinPriorities || []).map(function (cp) { return "<li><strong>" + esc(cp.kind) + ":</strong> " + esc(cp.order) + "</li>"; }).join("") +
            "</ul></div>" +
          "</div>" +
        "</section>"
      )
      : "";

    var showMoney = showEssentials;

    var armorRows = _state.showArmorTable
      ? charList.map(function (c) {
          return "<tr><td><strong>" + esc(c.job) + "</strong></td><td>" + esc(c.recommendedBranch) + "</td><td>" + esc(c.mainStat) + "</td><td>" + esc(c.recommendedArmor) + "</td><td>" + esc(c.mainElement) + "</td></tr>";
        }).join("")
      : "";

    var levelingHtml = showLeveling
      ? (
        '<section class="guide-checklist-card">' +
          '<div class="guide-chk-head">' +
            '<div><span class="calc-eyebrow">2026 최신 노버닝 최단 동선 · 각 STEP "크게 보기"로 확대 가능</span><h3>1→310 육성 체크리스트 (9단계)</h3></div>' +
            '<span class="tier-pill">' + lvDone + " / " + lvSteps.length + " (" + lvPct + "%)</span>" +
          "</div>" +
          '<div class="progress-track mini-track"><div class="progress-fill is-quest" style="width:' + lvPct + '%"></div></div>' +
          '<div class="guide-step-grid">' + lvSteps.map(function (s, idx) { return renderStepCard(s, ch, "nb_lv", "leveling", idx); }).join("") + "</div>" +
        "</section>"
      )
      : "";

    var maxHtml = showMax
      ? (
        '<section class="guide-checklist-card">' +
          '<div class="guide-chk-head">' +
            '<div><span class="calc-eyebrow">2026.07.23 ~ 10.29 패치 반영 · 각 단계 "크게 보기" 지원</span><h3>만렙 직후 10단계 정착 체크리스트</h3></div>' +
            '<span class="tier-pill">' + maxDone + " / " + maxSteps.length + " (" + maxPct + "%)</span>" +
          "</div>" +
          '<div class="progress-track mini-track"><div class="progress-fill is-quest" style="width:' + maxPct + '%"></div></div>' +
          '<div class="guide-step-grid">' + maxSteps.map(function (s, idx) { return renderStepCard(s, ch, "nb_max", "maxlevel", idx); }).join("") + "</div>" +
          '<div class="nb-ref-box">' +
            '<div class="guide-chk-head"><h4>스페셜 연마 스킬 11종 체크리스트</h4><span class="tier-pill">' + refDone + " / " + refList.length + "</span></div>" +
            '<div class="guide-chk-grid">' + refList.map(function (r) {
              var rd = Boolean(ch[r.id]);
              return (
                '<label class="guide-chk-item' + (rd ? " is-done" : "") + '">' +
                  '<input type="checkbox" data-guide-check="' + esc(r.id) + '"' + (rd ? " checked" : "") + " />" +
                  '<div><strong>' + esc(r.name) + '</strong> <span class="guide-stage-pill">' + esc(r.qty) + "</span><p>" + esc(r.source) + "</p></div>" +
                "</label>"
              );
            }).join("") + "</div>" +
          "</div>" +
        "</section>"
      )
      : "";

    var moneyHtml = showMoney
      ? (
        '<section class="guide-checklist-card">' +
          '<div class="guide-chk-head">' +
            '<div><span class="calc-eyebrow">공략 6편 기반 뉴비 시드 수급</span><h3>뉴비 돈벌이 6종 핵심 루트</h3></div>' +
            '<span class="tier-pill">6종</span>' +
          "</div>" +
          '<div class="nb-money-grid">' + (d.moneyMakers || []).map(function (mm) {
            var btns = [];
            if (mm.bossGuideId) btns.push('<button type="button" class="btn btn-sm btn-soft" data-gb-open-boss="' + esc(mm.bossGuideId) + '">실전 공략</button>');
            if (mm.actionTab) btns.push('<button type="button" class="btn btn-sm btn-soft" data-nb-open-tab="' + esc(mm.actionTab) + '">' + esc(mm.actionLabel || "상세 보기") + "</button>");
            return (
              '<article class="guide-info-box">' +
                '<div class="guide-ms-head"><span class="guide-stage-pill">' + esc(mm.cycle) + '</span><span class="guide-ms-reward">' + esc(mm.estValue) + "</span></div>" +
                "<h4>" + esc(mm.title) + "</h4>" +
                "<p>" + esc(mm.summary) + "</p>" +
                '<p class="guide-boss-tip">' + esc(mm.tips) + "</p>" +
                renderGalleryStrip(mm.images, "nb_mm_" + mm.id) +
                (btns.length ? '<div class="guide-link-row">' + btns.join("") + "</div>" : "") +
              "</article>"
            );
          }).join("") + "</div>" +
        "</section>"
      )
      : "";

    return (
      '<div class="guide-shell" data-guide-mode="newbie">' +
        '<section class="calc-top-bar buff-top-bar">' +
          '<div class="calc-top-row">' +
            '<div class="calc-top-title">' +
              '<span class="calc-eyebrow">' + esc(d.sourceCredit || "0→310 쌩뉴비 육성") + "</span>" +
              "<h2>0→310 쌩뉴비 육성 &amp; 만렙 정착</h2>" +
            "</div>" +
            '<div class="calc-top-controls">' +
              '<span class="muted-note">육성 <strong>' + lvDone + "/" + lvSteps.length + "</strong> · 정착 <strong>" + maxDone + "/" + maxSteps.length + "</strong></span>" +
            "</div>" +
          "</div>" +
          '<div class="nb-sub-pills">' + secPills + "</div>" +
        "</section>" +

        '<div class="nb-warn-stack">' + warnHtml + "</div>" +

        '<section class="nb-char-card">' +
          '<div class="guide-job-head">' +
            '<div><span class="calc-eyebrow">19캐릭 육성 스킬 · 주속성 · 갑옷 추천 셀렉터 (프로필 자동 연동)</span><h3>' + esc(charObj.job) + " 맞춤 육성 &amp; 장비</h3></div>" +
            '<div class="nb-char-controls">' +
              '<select class="select-input guide-job-select" data-nb-select="job" aria-label="직업 선택">' + charOpts + "</select>" +
              '<button type="button" class="btn btn-sm" data-nb-action="toggle-armor-table">' + (_state.showArmorTable ? "19캐릭 표 닫기" : "19캐릭 갑옷 전체표") + "</button>" +
            "</div>" +
          "</div>" +
          '<div class="nb-char-grid">' +
            '<div class="mc-info-pill"><em>추천 계열</em><strong>' + esc(charObj.recommendedBranch) + "</strong><small>" + esc(charObj.weapon) + "</small></div>" +
            '<div class="mc-info-pill"><em>1~285 범위 / 1:1</em><strong>' + esc(charObj.aoeSkill) + "</strong><small>단일: " + esc(charObj.singleSkill) + "</small></div>" +
            '<div class="mc-info-pill"><em>주 / 부스탯 · 속성</em><strong>' + esc(charObj.mainStat) + "</strong><small>부: " + esc(charObj.subStat) + " · " + esc(charObj.mainElement) + "</small></div>" +
            '<div class="mc-info-pill is-tip"><em>추천 갑옷 (핵심)</em><strong>' + esc(charObj.recommendedArmor) + "</strong><small>" + esc(charObj.startNote || "") + "</small></div>" +
          "</div>" +
          (_state.showArmorTable
            ? '<div class="info-data-table-wrap" style="margin-top:10px;"><table class="info-data-table"><thead><tr><th>캐릭터</th><th>추천 계열</th><th>주스탯</th><th>추천 갑옷 (왕국/네냐플 vs 아퀼 리플렉트)</th><th>주속성</th></tr></thead><tbody>' + armorRows + "</tbody></table></div>"
            : "") +
        "</section>" +

        burningHtml +
        levelingHtml +
        maxHtml +
        roadmapHtml +
        essentialsHtml +
        moneyHtml +
      "</div>"
    );
  }

  function handleClick(e, hooks) {
    var h = hooks || {};
    if (h.onToggleCheck) _hooksRef.onToggleCheck = h.onToggleCheck;
    if (h.onOpenTab) _hooksRef.onOpenTab = h.onOpenTab;
    if (h.onRefresh) _hooksRef.onRefresh = h.onRefresh;

    var expBtn = e.target.closest("[data-nb-expand-group]");
    if (expBtn) {
      openStepModal(expBtn.dataset.nbExpandGroup, Number(expBtn.dataset.nbExpandIdx) || 0, _lastChecks);
      return true;
    }
    var zoomBtn = e.target.closest("[data-nb-zoom]");
    if (zoomBtn) {
      var list = _galleryRegistry[zoomBtn.dataset.nbZoom];
      openImageLightbox(list, Number(zoomBtn.dataset.nbIdx) || 0);
      return true;
    }
    var secBtn = e.target.closest("[data-nb-section]");
    if (secBtn) {
      _state.section = secBtn.dataset.nbSection;
      if (typeof h.onRefresh === "function") h.onRefresh();
      return true;
    }
    var brBtn = e.target.closest("[data-nb-branch]");
    if (brBtn) {
      _state.roadmapBranch = brBtn.dataset.nbBranch;
      if (typeof h.onRefresh === "function") h.onRefresh();
      return true;
    }
    var tabBtn = e.target.closest("[data-nb-open-tab]");
    if (tabBtn) {
      if (typeof h.onOpenTab === "function") h.onOpenTab(tabBtn.dataset.nbOpenTab);
      return true;
    }
    var actBtn = e.target.closest("[data-nb-action]");
    if (actBtn && actBtn.dataset.nbAction === "toggle-armor-table") {
      _state.showArmorTable = !_state.showArmorTable;
      if (typeof h.onRefresh === "function") h.onRefresh();
      return true;
    }
    return false;
  }

  function handleChange(e, hooks) {
    var h = hooks || {};
    if (e.target.dataset && e.target.dataset.nbSelect === "job") {
      _state.selectedJob = e.target.value;
      if (typeof h.onRefresh === "function") h.onRefresh();
      return true;
    }
    return false;
  }

  function init(config) {
    var cfg = config || {};
    _data = cfg.data && typeof cfg.data === "object" ? cfg.data : null;
  }

  function getState() {
    return Object.assign({}, _state);
  }

  global.TWGuideNewbie = {
    SECTION_FILTERS: SECTION_FILTERS,
    init: init,
    renderHtml: renderHtml,
    handleClick: handleClick,
    handleChange: handleChange,
    openStepModal: openStepModal,
    stepExpandedModal: stepExpandedModal,
    closeModal: closeModal,
    openImageLightbox: openImageLightbox,
    getState: getState
  };
})(window);
