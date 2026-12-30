/* TalesWeaver DB - Cozy Pastel Quest Dependency Graph Renderer
 * Tier 0~5 columns, Zoom + Fit-All with zoom-safe SVG bezier coordinates,
 * ancestor closure for required filter, and CSS-class dimming.
 */
(function (global) {
  "use strict";

  var TIER_LABELS = [
    "1단계 · 기초 / 사전 에피소드·외전",
    "2단계 · 2극·3각 / 지역 진입·초반 숙제",
    "3단계 · 4각 / 어비스·발굴·상실 P1",
    "4단계 · 5각 / 코어 마스터·신조 렐릭",
    "5단계 · 에타 개방 / 상실 P2(피넛)",
    "6단계 · 에타 육성 / 오방헬·이클·아페",
    "7단계 · 상위 레이드 / 최상위 엔드"
  ];

  var CAT_LABELS = {
    story: "스토리",
    limit: "각성/극한",
    system: "성장/내실",
    dungeon: "숙제/던전"
  };

  var PRIO_LABELS = {
    required: "필수",
    recommended: "권장",
    optional: "선택"
  };

  var CYCLE_SHORT_LABELS = {
    once: "1회성",
    daily: "일일",
    weekly: "주간",
    ongoing: "상시"
  };

  var REWARD_ITEM_LABELS = {
    psyche_defensio: "프시키의 디펜시오",
    fairy_pita_weapon: "페어리 피타 무기",
    abyss_helm: "어비스 헬름",
    abyss_wing: "어비스 윙",
    eclipse_wing: "이클립스 윙",
    eclipse_wrist: "이클립스 손목",
    secris_helm: "세크리드 헬름",
    secris_weapon: "세크리드 무기"
  };

  var MIN_ZOOM = 0.45;
  var MAX_ZOOM = 1.25;
  var _zoom = 1;
  var _resizeObserver = null;
  var _lastRenderArgs = null;
  var _onZoomChange = null;

  function escapeHtml(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function safeUrl(url) {
    if (!url || typeof url !== "string") return "";
    var trimmed = url.trim();
    if (/^https?:\/\//i.test(trimmed)) return trimmed;
    return "";
  }

  function getRewardItemLabel(itemId) {
    return REWARD_ITEM_LABELS[itemId] || itemId;
  }

  function buildQuestsMap(questsDb) {
    var map = new Map();
    if (Array.isArray(questsDb)) {
      for (var i = 0; i < questsDb.length; i++) {
        map.set(questsDb[i].id, questsDb[i]);
      }
    }
    return map;
  }

  function getAncestors(id, questsMap, visited) {
    var seen = visited || new Set();
    var node = questsMap.get(id);
    if (!node || !Array.isArray(node.requires)) return seen;
    for (var i = 0; i < node.requires.length; i++) {
      var reqId = node.requires[i];
      if (questsMap.has(reqId) && !seen.has(reqId)) {
        seen.add(reqId);
        getAncestors(reqId, questsMap, seen);
      }
    }
    return seen;
  }

  function getDescendants(id, questsDb, visited) {
    var seen = visited || new Set();
    for (var i = 0; i < questsDb.length; i++) {
      var q = questsDb[i];
      if (Array.isArray(q.requires) && q.requires.indexOf(id) >= 0 && !seen.has(q.id)) {
        seen.add(q.id);
        getDescendants(q.id, questsDb, seen);
      }
    }
    return seen;
  }

  function getRequiredClosure(questsDb, questsMap) {
    var visible = new Set();
    var transitive = new Set();
    for (var i = 0; i < questsDb.length; i++) {
      var q = questsDb[i];
      if (q.priority === "required") {
        visible.add(q.id);
        var ancs = getAncestors(q.id, questsMap);
        ancs.forEach(function (aid) {
          visible.add(aid);
          var ancNode = questsMap.get(aid);
          if (ancNode && ancNode.priority !== "required") {
            transitive.add(aid);
          }
        });
      }
    }
    return { visible: visible, transitive: transitive };
  }

  function matchesSearch(node, query) {
    if (!query) return true;
    var itemText = (node.requiredItems || []).map(function (it) { return it.name || ""; }).join(" ");
    var rewardItemText = (node.rewardItemIds || []).map(function (id) {
      return id + " " + getRewardItemLabel(id);
    }).join(" ");
    var routeText = (node.route || []).map(function (r) {
      return [r.subQuest, r.checkpoint, r.warp, r.location, r.npc, r.action].concat(r.items || []).join(" ");
    }).join(" ");
    var csText = node.combatSpec ? [node.combatSpec.warning, node.combatSpec.minGear, node.combatSpec.bypassTip].join(" ") : "";
    var haystack = [
      node.name,
      node.npc,
      node.reward,
      node.cycleLabel,
      itemText,
      rewardItemText,
      routeText,
      csText
    ].concat(node.conditions || []).join(" ").toLowerCase();
    return haystack.indexOf(query) >= 0;
  }

  function buildSinglePill(node, isTransitiveReq) {
    if (isTransitiveReq) {
      return '<span class="node-pill pill-transitive">필수 선행</span>';
    }
    if (node.cycleType === "daily") {
      return '<span class="node-pill pill-daily">일일 숙제</span>';
    }
    if (node.cycleType === "weekly") {
      return '<span class="node-pill pill-weekly">주간 숙제</span>';
    }
    if (node.priority === "required") {
      return '<span class="node-pill pill-req">필수 · ' + escapeHtml(CAT_LABELS[node.category] || node.category) + "</span>";
    }
    return '<span class="node-pill pill-cat-' + escapeHtml(node.category) + '">' + escapeHtml(PRIO_LABELS[node.priority] || "권장") + " · " + escapeHtml(CAT_LABELS[node.category] || node.category) + "</span>";
  }

  function formatStatusBadge(node, state, missingCount) {
    if (state === "done") {
      if (node.cycleType === "daily") return { cls: "status-done", text: "오늘 완료" };
      if (node.cycleType === "weekly") return { cls: "status-done", text: "주간 완료" };
      return { cls: "status-done", text: "DONE" };
    }
    if (state === "ready-achieved") {
      return { cls: "status-achieved", text: "해금됨" };
    }
    if (state === "ready") {
      return { cls: "status-ready", text: "가능" };
    }
    return { cls: "status-locked", text: "선행 " + missingCount };
  }

  function syncZoomDom(stageEl) {
    var stage = stageEl || (_lastRenderArgs && _lastRenderArgs.stage);
    if (!stage) return;
    var sizer = document.getElementById("graphZoomSizer");
    stage.style.transform = _zoom === 1 ? "" : ("scale(" + _zoom + ")");
    stage.style.transformOrigin = "top left";
    if (sizer) {
      var rawW = stage.offsetWidth;
      var rawH = stage.offsetHeight;
      if (_zoom === 1) {
        sizer.style.width = "";
        sizer.style.height = "";
      } else {
        sizer.style.width = Math.ceil(rawW * _zoom) + "px";
        sizer.style.height = Math.ceil(rawH * _zoom) + "px";
      }
    }
  }

  function setZoom(nextZoom) {
    var clamped = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, Math.round(nextZoom * 100) / 100));
    _zoom = clamped;
    if (_lastRenderArgs && _lastRenderArgs.stage) {
      syncZoomDom(_lastRenderArgs.stage);
      global.requestAnimationFrame(function () {
        if (!_lastRenderArgs) return;
        drawEdges(_lastRenderArgs.stage, _lastRenderArgs.questsDb, _lastRenderArgs.questsMap);
        applyHighlight(_lastRenderArgs.stage, _lastRenderArgs.questsDb, _lastRenderArgs.questsMap, _lastRenderArgs.selectedId);
      });
    }
    if (typeof _onZoomChange === "function") _onZoomChange(_zoom);
    return _zoom;
  }

  function zoomIn() { return setZoom(_zoom + 0.12); }
  function zoomOut() { return setZoom(_zoom - 0.12); }
  function resetZoom() { return setZoom(1); }
  function getZoom() { return _zoom; }

  function fitAll(scrollEl, stageEl) {
    if (!scrollEl || !stageEl) return _zoom;
    var rawW = stageEl.offsetWidth;
    if (rawW <= 0) return _zoom;
    var availW = Math.max(240, scrollEl.clientWidth - 48);
    var scale = Math.max(MIN_ZOOM, Math.min(1, availW / rawW));
    setZoom(scale);
    scrollEl.scrollTo({ left: 0, top: 0, behavior: "smooth" });
    return _zoom;
  }

  function setOnZoomChange(fn) {
    _onZoomChange = typeof fn === "function" ? fn : null;
  }

  function ensureResizeObserver(stageEl) {
    if (_resizeObserver || typeof global.ResizeObserver !== "function" || !stageEl) return;
    _resizeObserver = new global.ResizeObserver(function () {
      if (_lastRenderArgs) {
        syncZoomDom(_lastRenderArgs.stage);
        drawEdges(_lastRenderArgs.stage, _lastRenderArgs.questsDb, _lastRenderArgs.questsMap);
        applyHighlight(_lastRenderArgs.stage, _lastRenderArgs.questsDb, _lastRenderArgs.questsMap, _lastRenderArgs.selectedId);
      }
    });
    _resizeObserver.observe(stageEl);
  }

  function render(options) {
    var stage = options.stage;
    var questsDb = options.questsDb || [];
    var questsMap = buildQuestsMap(questsDb);
    var filters = options.filters || {};
    var selectedId = options.selectedId || null;
    var profile = global.TWState.getActiveProfile();

    _lastRenderArgs = {
      stage: stage,
      questsDb: questsDb,
      questsMap: questsMap,
      selectedId: selectedId
    };

    stage.innerHTML = '<svg class="svg-layer" id="svgLayer" aria-hidden="true"></svg>';

    if (questsDb.length === 0) {
      stage.classList.remove("has-selection");
      return;
    }

    var closure = filters.onlyRequired ? getRequiredClosure(questsDb, questsMap) : null;

    var visibleDb = questsDb.filter(function (q) {
      if (closure && !closure.visible.has(q.id)) return false;
      if (filters.activeCycle && filters.activeCycle !== "all" && q.cycleType !== filters.activeCycle) return false;
      return true;
    });

    if (visibleDb.length === 0) {
      stage.classList.remove("has-selection");
      var emptyMsg = document.createElement("div");
      emptyMsg.className = "graph-empty";
      emptyMsg.textContent = "선택한 필터 조건에 맞는 퀘스트가 없습니다.";
      stage.appendChild(emptyMsg);
      return;
    }

    var maxTier = 0;
    for (var i = 0; i < questsDb.length; i++) {
      if (questsDb[i].tier > maxTier) maxTier = questsDb[i].tier;
    }

    var query = (filters.searchQuery || "").trim().toLowerCase();
    var activeCat = filters.activeCategory || "all";

    for (var t = 0; t <= maxTier; t++) {
      var tierNodes = visibleDb.filter(function (q) { return q.tier === t; });
      if (tierNodes.length === 0) continue;

      var col = document.createElement("section");
      col.className = "tier-col tier-col-" + t;
      col.setAttribute("aria-label", TIER_LABELS[t] || ("Tier " + (t + 1)));

      var header = document.createElement("div");
      header.className = "tier-header";
      header.innerHTML =
        '<span>' + escapeHtml(TIER_LABELS[t] || ("Tier " + (t + 1))) + "</span>" +
        '<span class="tier-count">' + tierNodes.length + "</span>";
      col.appendChild(header);

      tierNodes.forEach(function (node) {
        var state = global.TWState.getNodeState(node, questsMap, profile);
        var missingCount = global.TWState.getMissingPrereqs(node, questsMap, profile).length;
        var stepProg = global.TWState.getStepProgress(node, profile);
        var isTransitiveReq = closure && closure.transitive.has(node.id);
        var status = formatStatusBadge(node, state, missingCount);
        var catIcon = global.TWIcons ? global.TWIcons.getCategoryIcon(node.category, 30) : "";

        var card = document.createElement("article");
        card.className = "node-card state-" + state;
        card.setAttribute("tabindex", "0");
        card.setAttribute("role", "button");
        card.dataset.id = node.id;
        card.dataset.cat = node.category;

        var catMatch = activeCat === "all" || node.category === activeCat;
        var searchMatch = matchesSearch(node, query);
        if (!catMatch || !searchMatch) {
          card.classList.add("is-filtered-out");
        }

        var isChecked = state === "done";
        var pillHtml = buildSinglePill(node, isTransitiveReq);
        var transitiveHiddenTag = isTransitiveReq ? "" : "";
        var stepHtml = stepProg.total > 0 ? ('<span class="node-step-chip">' + stepProg.done + "/" + stepProg.total + "</span>") : "";
        var csDiff = node.combatSpec && node.combatSpec.difficulty;
        var diffChip = csDiff === "wall"
          ? '<span class="node-diff-chip is-wall">벽 주의</span>'
          : (csDiff === "end" ? '<span class="node-diff-chip is-end">엔드</span>' : "");
        var etaChip = (node.minEtaLv && node.minEtaLv > 0)
          ? '<span class="node-diff-chip is-eta">에타' + node.minEtaLv + "+</span>"
          : "";
        var guideDot = safeUrl(node.guideUrl) ? '<span class="guide-dot" title="상세 공략 링크 포함">공략</span>' : "";
        var checkMarkSvg = global.TWIcons ? global.TWIcons.checkIcon(13) : "✓";

        card.innerHTML =
          '<div class="node-card-inner">' +
            '<div class="node-icon-wrap cat-bg-' + escapeHtml(node.category) + '" aria-hidden="true">' + catIcon + "</div>" +
            '<div class="node-content">' +
              '<div class="node-title">' + escapeHtml(node.name) + "</div>" +
              '<div class="node-sub-row">' +
                pillHtml +
                transitiveHiddenTag +
                etaChip +
                diffChip +
                stepHtml +
                guideDot +
              "</div>" +
            "</div>" +
            '<div class="node-right">' +
              '<label class="stamp-check-label" title="' + escapeHtml(node.name) + ' 완료 체크">' +
                '<input type="checkbox" class="node-check" data-action="toggle-complete" data-id="' + escapeHtml(node.id) + '" aria-label="' + escapeHtml(node.name) + ' 완료 체크"' + (isChecked ? " checked" : "") + " />" +
                '<span class="stamp-circle" aria-hidden="true">' + checkMarkSvg + "</span>" +
              "</label>" +
              '<span class="status-badge ' + status.cls + '">' + escapeHtml(status.text) + "</span>" +
            "</div>" +
          "</div>";

        col.appendChild(card);
      });

      stage.appendChild(col);
    }

    ensureResizeObserver(stage);
    global.requestAnimationFrame(function () {
      syncZoomDom(stage);
      drawEdges(stage, questsDb, questsMap);
      applyHighlight(stage, questsDb, questsMap, selectedId);
    });
  }

  function drawEdges(stage, questsDb, questsMap) {
    var svg = stage.querySelector("#svgLayer");
    if (!svg) return;
    var z = _zoom || 1;
    var stageRect = stage.getBoundingClientRect();
    var w = Math.max(stage.offsetWidth, stage.scrollWidth);
    var h = Math.max(stage.offsetHeight, stage.scrollHeight);
    svg.setAttribute("width", w);
    svg.setAttribute("height", h);
    svg.setAttribute("viewBox", "0 0 " + w + " " + h);

    svg.innerHTML =
      "<defs>" +
        '<marker id="arrow-default" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M 0 1 L 10 5 L 0 9 z" fill="var(--edge-default)" /></marker>' +
        '<marker id="arrow-done" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M 0 1 L 10 5 L 0 9 z" fill="var(--edge-done)" /></marker>' +
        '<marker id="arrow-ancestor" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M 0 1 L 10 5 L 0 9 z" fill="var(--edge-ancestor)" /></marker>' +
        '<marker id="arrow-descendant" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M 0 1 L 10 5 L 0 9 z" fill="var(--edge-descendant)" /></marker>' +
      "</defs>";

    var profile = global.TWState.getActiveProfile();
    var elMap = {};
    var nodeEls = stage.querySelectorAll(".node-card");
    for (var i = 0; i < nodeEls.length; i++) {
      elMap[nodeEls[i].dataset.id] = nodeEls[i];
    }

    for (var t = 0; t < questsDb.length; t++) {
      var target = questsDb[t];
      var targetEl = elMap[target.id];
      if (!targetEl) continue;
      var tRect = targetEl.getBoundingClientRect();
      var x2 = (tRect.left - stageRect.left) / z;
      var y2 = (tRect.top - stageRect.top + tRect.height / 2) / z;
      var reqs = target.requires || [];

      for (var r = 0; r < reqs.length; r++) {
        var srcId = reqs[r];
        var srcEl = elMap[srcId];
        if (!srcEl) continue;
        var sRect = srcEl.getBoundingClientRect();
        var x1 = (sRect.right - stageRect.left) / z;
        var y1 = (sRect.top - stageRect.top + sRect.height / 2) / z;
        var dx = Math.max(40, Math.abs(x2 - x1) * 0.5);

        var satisfied = global.TWState.isPrereqSatisfied(srcId, questsMap, profile);
        var path = document.createElementNS("http://www.w3.org/2000/svg", "path");
        path.setAttribute("d", "M " + x1 + " " + y1 + " C " + (x1 + dx) + " " + y1 + ", " + (x2 - dx) + " " + y2 + ", " + (x2 - 4) + " " + y2);
        path.setAttribute("class", "edge-path" + (satisfied ? " edge-done" : ""));
        path.setAttribute("marker-end", "url(#" + (satisfied ? "arrow-done" : "arrow-default") + ")");
        path.dataset.from = srcId;
        path.dataset.to = target.id;
        svg.appendChild(path);
      }
    }
  }

  function applyHighlight(stage, questsDb, questsMap, selectedId) {
    if (_lastRenderArgs) _lastRenderArgs.selectedId = selectedId;
    var cards = stage.querySelectorAll(".node-card");
    var edges = stage.querySelectorAll(".edge-path");
    var profile = global.TWState.getActiveProfile();

    for (var i = 0; i < cards.length; i++) {
      cards[i].classList.remove("hl-selected", "hl-ancestor", "hl-descendant");
    }
    for (var j = 0; j < edges.length; j++) {
      var e = edges[j];
      e.classList.remove("hl-ancestor", "hl-descendant");
      var satisfied = global.TWState.isPrereqSatisfied(e.dataset.from, questsMap, profile);
      e.setAttribute("marker-end", "url(#" + (satisfied ? "arrow-done" : "arrow-default") + ")");
    }

    if (!selectedId || !stage.querySelector('.node-card[data-id="' + selectedId + '"]')) {
      stage.classList.remove("has-selection");
      return;
    }

    stage.classList.add("has-selection");
    var ancestors = getAncestors(selectedId, questsMap);
    var descendants = getDescendants(selectedId, questsDb);

    for (var k = 0; k < cards.length; k++) {
      var c = cards[k];
      var id = c.dataset.id;
      if (id === selectedId) c.classList.add("hl-selected");
      else if (ancestors.has(id)) c.classList.add("hl-ancestor");
      else if (descendants.has(id)) c.classList.add("hl-descendant");
    }

    for (var m = 0; m < edges.length; m++) {
      var edge = edges[m];
      var fromId = edge.dataset.from;
      var toId = edge.dataset.to;
      if ((toId === selectedId || ancestors.has(toId)) && ancestors.has(fromId)) {
        edge.classList.add("hl-ancestor");
        edge.setAttribute("marker-end", "url(#arrow-ancestor)");
      } else if ((fromId === selectedId || descendants.has(fromId)) && descendants.has(toId)) {
        edge.classList.add("hl-descendant");
        edge.setAttribute("marker-end", "url(#arrow-descendant)");
      }
    }
  }

  function scrollToNode(stage, nodeId) {
    var el = stage.querySelector('.node-card[data-id="' + nodeId + '"]');
    if (el && typeof el.scrollIntoView === "function") {
      el.scrollIntoView({ behavior: "smooth", block: "center", inline: "center" });
    }
  }

  global.TWGraph = {
    TIER_LABELS: TIER_LABELS,
    CAT_LABELS: CAT_LABELS,
    PRIO_LABELS: PRIO_LABELS,
    CYCLE_SHORT_LABELS: CYCLE_SHORT_LABELS,
    REWARD_ITEM_LABELS: REWARD_ITEM_LABELS,
    escapeHtml: escapeHtml,
    safeUrl: safeUrl,
    getRewardItemLabel: getRewardItemLabel,
    buildQuestsMap: buildQuestsMap,
    getAncestors: getAncestors,
    getDescendants: getDescendants,
    getRequiredClosure: getRequiredClosure,
    setZoom: setZoom,
    zoomIn: zoomIn,
    zoomOut: zoomOut,
    resetZoom: resetZoom,
    fitAll: fitAll,
    getZoom: getZoom,
    setOnZoomChange: setOnZoomChange,
    render: render,
    drawEdges: drawEdges,
    applyHighlight: applyHighlight,
    scrollToNode: scrollToNode
  };
})(window);
