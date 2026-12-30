/* TalesWeaver DB - Episode & Quest Directory (Option 1)
 * Full EP1~EP4, Gaiden 1~6, and Awakening/Entry catalog with skip/required badges,
 * stuck tips, verified source attributions, and direct links to Graph Image Guides.
 * Plain ES5 global script (window.TWQuestEpisodes), 100% file:// compatible.
 */
(function (global) {
  "use strict";

  var STORAGE_KEY = "tw_db_episode_checks_v1";

  var _cfg = {
    containerId: "episodesWorkspace",
    data: null,
    getQuestsMap: function () { return new Map(); },
    onJumpToQuest: function () {},
    onOpenGraph: function () {},
    onToggleLinkedQuest: function () {}
  };

  var _state = {
    search: "",
    statusFilter: "all",   // all | required | recommended | skippable | has_images
    groupFilter: "all",
    openGroups: null
  };

  var _bound = false;

  function esc(str) {
    if (global.TWGraph && global.TWGraph.escapeHtml) return global.TWGraph.escapeHtml(str);
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function safeUrl(url) {
    if (global.TWGraph && global.TWGraph.safeUrl) return global.TWGraph.safeUrl(url);
    var u = String(url || "").trim();
    return /^https?:\/\//i.test(u) ? u : "";
  }

  function loadLocalChecks() {
    try {
      var raw = global.localStorage && global.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        var parsed = JSON.parse(raw);
        if (parsed && typeof parsed === "object") return parsed;
      }
    } catch (_) {}
    return {};
  }

  function saveLocalChecks(map) {
    try {
      if (global.localStorage) {
        global.localStorage.setItem(STORAGE_KEY, JSON.stringify(map));
      }
    } catch (_) {}
  }

  function getActiveProfileId() {
    if (global.TWState && typeof global.TWState.getActiveProfile === "function") {
      var p = global.TWState.getActiveProfile();
      if (p && p.id) return String(p.id);
    }
    return "default";
  }

  function isStandaloneDone(entryId) {
    var store = loadLocalChecks();
    var pid = getActiveProfileId();
    return Boolean(store[pid] && store[pid][entryId]);
  }

  function toggleStandalone(entryId) {
    var store = loadLocalChecks();
    var pid = getActiveProfileId();
    if (!store[pid]) store[pid] = {};
    store[pid][entryId] = !store[pid][entryId];
    saveLocalChecks(store);
  }

  function getData() {
    if (_cfg.data && typeof _cfg.data === "object") return _cfg.data;
    var fb = global.TW_FALLBACK_DATA && global.TW_FALLBACK_DATA.questEpisodes;
    return (fb && typeof fb === "object") ? fb : { version: "2026.12", note: "", groups: [], entries: [] };
  }

  function getLinkedMeta(entry) {
    if (!entry.linkedQuestId) return null;
    var qMap = _cfg.getQuestsMap();
    if (!qMap || !qMap.get) return null;
    var q = qMap.get(entry.linkedQuestId);
    if (!q) return null;
    var profile = global.TWState && global.TWState.getActiveProfile ? global.TWState.getActiveProfile() : null;
    var done = Boolean(profile && global.TWState && global.TWState.isDoneNow && global.TWState.isDoneNow(q, profile));
    var imgCount = Array.isArray(q.images) ? q.images.length : 0;
    return { quest: q, done: done, imgCount: imgCount };
  }

  function statusLabel(st) {
    if (st === "required") return "필수 해금";
    if (st === "recommended") return "권장";
    return "스킵 가능";
  }

  function render() {
    var host = document.getElementById(_cfg.containerId);
    if (!host) return;

    var data = getData();
    var groups = Array.isArray(data.groups) ? data.groups : [];
    var entries = Array.isArray(data.entries) ? data.entries : [];

    if (!_state.openGroups) {
      _state.openGroups = {};
      groups.forEach(function (g) {
        _state.openGroups[g.id] = g.defaultOpen !== false;
      });
    }

    var totalCount = entries.length;
    var reqCount = 0;
    var doneCount = 0;
    var imgQuestCount = 0;

    var enriched = entries.map(function (en) {
      var lm = getLinkedMeta(en);
      var done = lm ? lm.done : isStandaloneDone(en.id);
      var imgCount = lm ? lm.imgCount : 0;
      if (en.status === "required") reqCount++;
      if (done) doneCount++;
      if (imgCount > 0) imgQuestCount++;
      return { entry: en, linked: lm, done: done, imgCount: imgCount };
    });

    var q = _state.search.trim().toLowerCase();
    var filtered = enriched.filter(function (it) {
      var en = it.entry;
      if (_state.groupFilter !== "all" && en.group !== _state.groupFilter) return false;
      if (_state.statusFilter === "has_images" && it.imgCount === 0) return false;
      if (_state.statusFilter !== "all" && _state.statusFilter !== "has_images" && en.status !== _state.statusFilter) return false;
      if (q) {
        var hay = [en.code, en.title, en.prereq, en.unlocks, en.stuckTip, en.sourceLabel].join(" ").toLowerCase();
        if (hay.indexOf(q) < 0) return false;
      }
      return true;
    });

    var byGroup = {};
    filtered.forEach(function (it) {
      var gid = it.entry.group || "other";
      if (!byGroup[gid]) byGroup[gid] = [];
      byGroup[gid].push(it);
    });

    var forceOpen = Boolean(q || _state.statusFilter !== "all" || _state.groupFilter !== "all");

    var groupsHtml = groups.map(function (g) {
      var items = byGroup[g.id] || [];
      if (!items.length && forceOpen) return "";
      var isOpen = forceOpen ? true : Boolean(_state.openGroups[g.id]);
      var gDone = items.filter(function (it) { return it.done; }).length;

      var rowsHtml = items.length
        ? items.map(function (it) {
            var en = it.entry;
            var url = safeUrl(en.sourceUrl || (it.linked && it.linked.quest && ((it.linked.quest.source && it.linked.quest.source.url) || it.linked.quest.guideUrl)) || "");
            var srcLabel = en.sourceLabel || (it.linked && it.linked.quest && it.linked.quest.source && it.linked.quest.source.label) || "";
            return (
              '<article class="ep-row' + (it.done ? " is-done" : "") + '">' +
                '<div class="ep-row-left">' +
                  '<input type="checkbox" class="ep-chk" data-ep-toggle="' + esc(en.id) + '" data-linked-qid="' + esc(en.linkedQuestId || "") + '"' + (it.done ? " checked" : "") + ' aria-label="' + esc(en.title) + ' 완료 체크" />' +
                  '<div class="ep-row-body">' +
                    '<div class="ep-row-top">' +
                      '<span class="ep-code">' + esc(en.code) + "</span>" +
                      '<strong class="ep-title">' + esc(en.title) + "</strong>" +
                      '<span class="ep-status-badge is-' + esc(en.status) + '">' + esc(statusLabel(en.status)) + "</span>" +
                      (it.imgCount > 0 ? '<span class="ep-img-badge">이미지 ' + it.imgCount + "장</span>" : "") +
                    "</div>" +
                    '<div class="ep-meta-line">' +
                      '<span><b>선행</b> ' + esc(en.prereq || "-") + "</span>" +
                      '<span><b>해금</b> ' + esc(en.unlocks || "-") + "</span>" +
                      (en.estTime ? '<span><b>소요</b> ' + esc(en.estTime) + "</span>" : "") +
                    "</div>" +
                    (en.stuckTip ? '<div class="ep-tip">' + esc(en.stuckTip) + "</div>" : "") +
                    (srcLabel
                      ? '<div class="ep-src">출처 · ' + esc(srcLabel) + (url ? ' <a href="' + esc(url) + '" target="_blank" rel="noopener noreferrer">원문 ↗</a>' : "") + "</div>"
                      : "") +
                  "</div>" +
                "</div>" +
                '<div class="ep-row-actions">' +
                  (en.linkedQuestId
                    ? '<button type="button" class="btn btn-sm btn-soft" data-ep-jump="' + esc(en.linkedQuestId) + '">' + (it.imgCount > 0 ? "이미지 · 관계도" : "관계도 보기") + "</button>"
                    : "") +
                "</div>" +
              "</article>"
            );
          }).join("")
        : '<div class="ep-empty">표시할 항목이 없습니다.</div>';

      return (
        '<section class="ep-group' + (isOpen ? " is-open" : "") + '" data-ep-group="' + esc(g.id) + '">' +
          '<button type="button" class="ep-group-head" data-ep-group-toggle="' + esc(g.id) + '" aria-expanded="' + String(isOpen) + '">' +
            '<div class="ep-group-title">' +
              "<h3>" + esc(g.label) + "</h3>" +
              '<span class="ep-group-count">' + gDone + " / " + items.length + "</span>" +
            "</div>" +
            '<span class="ep-group-summary">' + esc(g.summary || "") + "</span>" +
            '<span class="ep-group-chev" aria-hidden="true">' + (isOpen ? "▲" : "▼") + "</span>" +
          "</button>" +
          (isOpen ? '<div class="ep-group-body">' + rowsHtml + "</div>" : "") +
        "</section>"
      );
    }).join("");

    var pct = totalCount > 0 ? Math.round((doneCount / totalCount) * 100) : 0;

    host.innerHTML =
      '<div class="ep-shell">' +
        '<header class="ep-hero">' +
          '<div class="ep-hero-text">' +
            '<div class="ep-eyebrow">방안 1 · 핵심 구간 이미지 가이드 + 전체 에피소드 분류표</div>' +
            "<h2>에피소드 · 퀘스트 도감</h2>" +
            "<p>" + esc(data.note || "") + "</p>" +
          "</div>" +
          '<div class="ep-hero-right">' +
            '<div class="ep-kpis">' +
              '<div><span>전체</span><strong>' + totalCount + "</strong></div>" +
              '<div><span>필수 해금</span><strong>' + reqCount + "</strong></div>" +
              '<div><span>이미지 보유</span><strong>' + imgQuestCount + "</strong></div>" +
              '<div><span>진행률</span><strong>' + pct + "%</strong></div>" +
            "</div>" +
            '<button type="button" class="btn btn-primary" data-ep-open-graph="1">퀘스트 선행 관계도 열기</button>' +
          "</div>" +
        "</header>" +

        '<div class="ep-filters">' +
          '<input type="search" id="epSearchInput" class="text-input ep-search" placeholder="에피소드·외전·해금 콘텐츠·막힘 팁 검색..." value="' + esc(_state.search) + '" />' +
          '<div class="ep-chip-row" role="group" aria-label="중요도 필터">' +
            [
              ["all", "전체"],
              ["required", "필수 해금"],
              ["recommended", "권장"],
              ["skippable", "스킵 가능"],
              ["has_images", "이미지 있음"]
            ].map(function (p) {
              return '<button type="button" class="chip' + (_state.statusFilter === p[0] ? " active" : "") + '" data-ep-status="' + p[0] + '">' + p[1] + "</button>";
            }).join("") +
          "</div>" +
          '<div class="ep-chip-row" role="group" aria-label="구분 필터">' +
            '<button type="button" class="chip' + (_state.groupFilter === "all" ? " active" : "") + '" data-ep-gf="all">전체 구분</button>' +
            groups.map(function (g) {
              var short = g.label.split(" (")[0];
              return '<button type="button" class="chip' + (_state.groupFilter === g.id ? " active" : "") + '" data-ep-gf="' + esc(g.id) + '">' + esc(short) + "</button>";
            }).join("") +
          "</div>" +
        "</div>" +

        '<div class="ep-groups">' +
          (groupsHtml || '<div class="ep-empty">조건에 맞는 에피소드가 없습니다.</div>') +
        "</div>" +
      "</div>";
  }

  function bindEvents() {
    if (_bound) return;
    var host = document.getElementById(_cfg.containerId);
    if (!host) return;
    _bound = true;

    host.addEventListener("click", function (e) {
      if (e.target.closest("[data-ep-open-graph]")) {
        _cfg.onOpenGraph();
        return;
      }
      var jumpBtn = e.target.closest("[data-ep-jump]");
      if (jumpBtn) {
        _cfg.onJumpToQuest(jumpBtn.dataset.epJump);
        return;
      }
      var gToggle = e.target.closest("[data-ep-group-toggle]");
      if (gToggle) {
        var gid = gToggle.dataset.epGroupToggle;
        if (!_state.openGroups) _state.openGroups = {};
        _state.openGroups[gid] = !_state.openGroups[gid];
        render();
        return;
      }
      var stBtn = e.target.closest("[data-ep-status]");
      if (stBtn) {
        _state.statusFilter = stBtn.dataset.epStatus || "all";
        render();
        return;
      }
      var gfBtn = e.target.closest("[data-ep-gf]");
      if (gfBtn) {
        _state.groupFilter = gfBtn.dataset.epGf || "all";
        render();
      }
    });

    host.addEventListener("change", function (e) {
      var chk = e.target.closest("[data-ep-toggle]");
      if (!chk) return;
      var qid = chk.dataset.linkedQid;
      if (qid) {
        _cfg.onToggleLinkedQuest(qid);
      } else {
        toggleStandalone(chk.dataset.epToggle);
        render();
      }
    });

    host.addEventListener("input", function (e) {
      if (e.target && e.target.id === "epSearchInput") {
        _state.search = e.target.value || "";
        var selStart = e.target.selectionStart;
        render();
        var nextInp = document.getElementById("epSearchInput");
        if (nextInp) {
          nextInp.focus();
          try { nextInp.setSelectionRange(selStart, selStart); } catch (_) {}
        }
      }
    });
  }

  function init(cfg) {
    var c = cfg || {};
    if (c.containerId) _cfg.containerId = c.containerId;
    if (c.data) _cfg.data = c.data;
    if (typeof c.getQuestsMap === "function") _cfg.getQuestsMap = c.getQuestsMap;
    if (typeof c.onJumpToQuest === "function") _cfg.onJumpToQuest = c.onJumpToQuest;
    if (typeof c.onOpenGraph === "function") _cfg.onOpenGraph = c.onOpenGraph;
    if (typeof c.onToggleLinkedQuest === "function") _cfg.onToggleLinkedQuest = c.onToggleLinkedQuest;
    bindEvents();
    render();
  }

  global.TWQuestEpisodes = {
    init: init,
    render: render
  };
})(window);
