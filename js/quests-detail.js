/* TalesWeaver DB - Cozy Storybook Detail Panel Renderer
 * Safe escaping, custom pastel icons, interactive route checklist, achieved milestone toggle,
 * rewardItemIds links to Phase 2 Item Detail Modal.
 */
(function (global) {
  "use strict";

  var QUEST_TO_BOSS_GUIDE = {
    excavation: "excavation_dungeon",
    gaiden_5: "tir_kalag_ss",
    shinjo_relic: "shinjo_nest",
    mercurial: "core_master",
    abyss_treasure: "core_master",
    eta_system: "lumina_corridor",
    eclipse_boss: "eclipse_6",
    shiokan_odin: "siokahn_odin",
    apeteria_normal: "apeteria_normal",
    emotion_chamber: "emotion_chamber"
  };

  function renderEmpty(panelEl) {
    var heroIcon = global.TWIcons ? global.TWIcons.getCategoryIcon("story", 44) : "";
    panelEl.innerHTML =
      '<div class="empty-state">' +
        '<div class="empty-icon-wrap" aria-hidden="true">' + heroIcon + "</div>" +
        "<strong>퀘스트 카드를 눌러 동선을 펼쳐보세요</strong>" +
        '<ul class="empty-tips">' +
          '<li><span class="tip-req">필수만 보기</span>: 필수 루트의 선행 체인만 깔끔하게</li>' +
          '<li><span class="tip-anc">살구색 곡선</span>: 먼저 달성할 선행 퀘스트</li>' +
          '<li><span class="tip-desc">민트색 점선</span>: 완료 시 열리는 후행 콘텐츠</li>' +
          '<li><span class="tip-reset">리셋 분리</span>: 일일·주간 초기화 뒤에도 해금 유지</li>' +
        "</ul>" +
      "</div>";
  }

  function render(options) {
    var panelEl = options.panel;
    var node = options.node;
    var questsDb = options.questsDb || [];
    var questsMap = options.questsMap || global.TWGraph.buildQuestsMap(questsDb);
    var esc = global.TWGraph.escapeHtml;
    var safeUrl = global.TWGraph.safeUrl;

    if (!node) {
      renderEmpty(panelEl);
      return;
    }

    var profile = global.TWState.getActiveProfile();
    var state = global.TWState.getNodeState(node, questsMap, profile);
    var isDone = state === "done";
    var isAchieved = global.TWState.isAchieved(node.id, profile);
    var isRepeatable = node.cycleType === "daily" || node.cycleType === "weekly";

    var ancestorIds = Array.from(global.TWGraph.getAncestors(node.id, questsMap));
    var ancestors = ancestorIds.map(function (aid) { return questsMap.get(aid); }).filter(Boolean);
    var unlocks = questsDb.filter(function (q) {
      return Array.isArray(q.requires) && q.requires.indexOf(node.id) >= 0;
    });

    var routes = Array.isArray(node.route) ? node.route : [];
    var stepProg = global.TWState.getStepProgress(node, profile);
    var reqItems = Array.isArray(node.requiredItems) ? node.requiredItems : [];
    var rewardItemIds = Array.isArray(node.rewardItemIds) ? node.rewardItemIds : [];
    var conditions = Array.isArray(node.conditions) ? node.conditions : [];
    var tips = Array.isArray(node.tips) ? node.tips : [];
    var patchNote = node.patchNote ? String(node.patchNote) : "";
    var guideUrl = safeUrl(node.guideUrl);
    var prio = node.priority || "recommended";
    var catIcon = global.TWIcons ? global.TWIcons.getCategoryIcon(node.category, 38) : "";

    var primaryBtnLabel = isDone
      ? (node.cycleType === "daily" ? "오늘 완료 해제" : (node.cycleType === "weekly" ? "주간 완료 해제" : "완료 해제"))
      : (node.cycleType === "daily" ? "오늘 완료 체크" : (node.cycleType === "weekly" ? "주간 완료 체크" : "완료 스탬프 찍기"));

    var achievedBoxHtml = "";
    if (isRepeatable && (unlocks.length > 0 || isAchieved)) {
      achievedBoxHtml =
        '<div class="detail-box milestone-box">' +
          '<div class="milestone-row">' +
            '<div class="milestone-text">' +
              "<strong>해금 이력 " + (isAchieved ? "유지 중" : "미달성") + "</strong>" +
              "<span>" + (isAchieved
                ? "숙제가 초기화되어도 후행 콘텐츠(" + unlocks.length + "개)가 계속 열려 있습니다."
                : "1회 이상 완료하면 후행 콘텐츠가 영구 해금됩니다.") + "</span>" +
            "</div>" +
            '<button type="button" class="btn btn-sm ' + (isAchieved ? "" : "btn-soft") + '" data-action="toggle-achieved" data-id="' + esc(node.id) + '">' +
              (isAchieved ? "이력 해제" : "해금 처리") +
            "</button>" +
          "</div>" +
        "</div>";
    }

    var reqItemsListHtml = reqItems.length > 0
      ? ('<div class="item-tags">' +
          reqItems.map(function (it) {
            var label = typeof it.qty === "number"
              ? esc(it.name) + " × " + esc(it.qty)
              : esc(it.name) + (it.qty ? " (" + esc(it.qty) + ")" : "");
            return '<span class="item-tag">' + label + "</span>";
          }).join("") +
        "</div>")
      : '<span class="meta-empty-pill">사전 필요 재료 없음</span>';

    var orderSteps = Array.isArray(node.orderSummary) && node.orderSummary.length > 0
      ? node.orderSummary
      : routes.map(function (r) { return r.location || ("STEP " + r.step); });

    var orderFlowHtml = orderSteps.length > 0
      ? ('<div class="quest-order-flow">' +
          orderSteps.map(function (stepLabel, idx) {
            var arrow = idx < orderSteps.length - 1 ? '<span class="quest-order-arrow" aria-hidden="true">→</span>' : "";
            return (
              '<span class="quest-order-chip">' +
                '<span class="quest-order-num">' + (idx + 1) + "</span>" +
                '<span>' + esc(stepLabel) + "</span>" +
              "</span>" + arrow
            );
          }).join("") +
        "</div>")
      : '<span class="meta-empty-pill">하단 동선 체크리스트 참고</span>';

    var startWarpHtml = node.startWarp
      ? '<span class="warp-tag">' + esc(node.startWarp) + "</span>"
      : "";

    var startLocHtml = node.startLocation
      ? '<div class="quest-meta-sub">' + esc(node.startLocation) + "</div>"
      : "";

    var metaCardHtml =
      '<div class="quest-meta-card">' +
        '<div class="quest-meta-row">' +
          '<span class="quest-meta-label">시작 NPC</span>' +
          '<div class="quest-meta-val">' + esc(node.npc || "-") + "</div>" +
        "</div>" +
        '<div class="quest-meta-row">' +
          '<span class="quest-meta-label">위치 · 이동</span>' +
          '<div class="quest-meta-val">' + startWarpHtml + startLocHtml + "</div>" +
        "</div>" +
        '<div class="quest-meta-row">' +
          '<span class="quest-meta-label">필요 재료</span>' +
          '<div class="quest-meta-val">' + reqItemsListHtml + "</div>" +
        "</div>" +
        '<div class="quest-meta-row is-order">' +
          '<span class="quest-meta-label">진행 순서</span>' +
          '<div class="quest-meta-val">' + orderFlowHtml + "</div>" +
        "</div>" +
      "</div>";

    var rewardItemsHtml = "";
    if (rewardItemIds.length > 0) {
      rewardItemsHtml =
        '<div class="detail-box">' +
          '<div class="detail-box-title">' +
            "<h4>주요 보상 장비</h4>" +
            '<span class="meta-hint">클릭 시 장비 상세</span>' +
          "</div>" +
          '<div class="item-tags">' +
            rewardItemIds.map(function (itemId) {
              var linked = global.TWItems && global.TWItems.getItemById(itemId);
              var label = linked ? linked.name : global.TWGraph.getRewardItemLabel(itemId);
              var tinySlotIcon = linked && global.TWIcons ? global.TWIcons.getSlotIcon(linked.slot, 18) : "";
              return '<button type="button" class="item-tag item-tag-link" data-action="preview-item" data-item-id="' + esc(itemId) + '">' + tinySlotIcon + '<span>' + esc(label) + "</span></button>";
            }).join("") +
          "</div>" +
        "</div>";
    }

    var routeHtml = "";
    if (routes.length === 0) {
      routeHtml = '<div class="muted-note">등록된 이동 경로가 없습니다.</div>';
    } else {
      routeHtml =
        '<div class="route-list">' +
          routes.map(function (r) {
            var sDone = global.TWState.isStepDone(node.id, r.step, profile);
            var stepItems = Array.isArray(r.items) && r.items.length > 0
              ? '<div class="step-items">준비물: ' + esc(r.items.join(", ")) + "</div>"
              : "";
            var stepTip = r.tip
              ? '<div class="step-tip">💡 ' + esc(r.tip) + "</div>"
              : "";
            var warpTag = r.warp ? '<span class="warp-tag">' + esc(r.warp) + "</span>" : "";
            var locHtml = r.location ? '<span class="step-loc-text">' + esc(r.location) + "</span>" : "";
            var npcBadge = r.npc && r.npc !== "-" ? '<span class="step-npc-badge">NPC · ' + esc(r.npc) + "</span>" : "";
            return (
              '<label class="route-step' + (sDone ? " step-done" : "") + '">' +
                '<input type="checkbox" class="step-check" data-action="toggle-step" data-id="' + esc(node.id) + '" data-step="' + esc(r.step) + '"' + (sDone ? " checked" : "") + " />" +
                '<div class="step-body">' +
                  '<div class="step-top">' +
                    '<span class="step-num">STEP ' + esc(r.step) + "</span>" +
                    warpTag +
                  "</div>" +
                  '<div class="step-loc">' + locHtml + npcBadge + "</div>" +
                  '<div class="step-action">' + esc(r.action || "") + "</div>" +
                  stepItems +
                  stepTip +
                "</div>" +
              "</label>"
            );
          }).join("") +
        "</div>";
    }

    var conditionsHtml = conditions.length > 0
      ? conditions.map(function (c) { return "<li><span>•</span><span>" + esc(c) + "</span></li>"; }).join("")
      : '<li class="muted-note">별도 조건 없음</li>';

    var ancestorsHtml = ancestors.length === 0
      ? '<div class="muted-note">선행 퀘스트 없음</div>'
      : ancestors.map(function (a) {
          var satisfied = global.TWState.isPrereqSatisfied(a.id, questsMap, profile);
          return (
            '<button type="button" class="req-item" data-action="select-node" data-id="' + esc(a.id) + '">' +
              '<span><em class="req-dot ' + (satisfied ? "is-done" : "") + '"></em>' + esc(a.name) + "</span>" +
              '<span class="req-link-hint">이동</span>' +
            "</button>"
          );
        }).join("");

    var unlocksHtml = unlocks.length === 0
      ? '<div class="muted-note">최종 목표 콘텐츠입니다.</div>'
      : unlocks.map(function (u) {
          var uDone = global.TWState.isDoneNow(u, profile);
          return (
            '<button type="button" class="req-item" data-action="select-node" data-id="' + esc(u.id) + '">' +
              '<span><em class="req-dot ' + (uDone ? "is-done" : "is-open") + '"></em>' + esc(u.name) + "</span>" +
              '<span class="req-link-hint">이동</span>' +
            "</button>"
          );
        }).join("");

    var patchBannerHtml = patchNote
      ? '<div class="quest-patch-banner"><strong>최신 기준</strong><span>' + esc(patchNote) + "</span></div>"
      : "";

    var tipsBoxHtml = tips.length > 0
      ? ('<div class="detail-box quest-tips-box">' +
          '<div class="detail-box-title"><h4>최신 진행 팁 &amp; 주의사항</h4></div>' +
          '<ul class="detail-list">' +
            tips.map(function (t) { return "<li><span>💡</span><span>" + esc(t) + "</span></li>"; }).join("") +
          "</ul>" +
        "</div>")
      : "";

    panelEl.innerHTML =
      '<div class="sheet-top-bar">' +
        '<span class="sheet-handle" aria-hidden="true"></span>' +
        '<button type="button" class="btn btn-sm sheet-close-btn" id="closeDetailSheetBtn" data-action="close-detail" aria-label="상세 패널 닫기">닫기</button>' +
      "</div>" +
      '<div class="detail-header">' +
        '<div class="detail-hero">' +
          '<div class="detail-icon-wrap cat-bg-' + esc(node.category) + '" aria-hidden="true">' + catIcon + "</div>" +
          '<div class="detail-hero-text">' +
            '<div class="detail-badges">' +
              '<span class="prio-badge prio-' + esc(prio) + '">' + esc(global.TWGraph.PRIO_LABELS[prio] || prio) + "</span>" +
              '<span class="cat-tag cat-' + esc(node.category) + '">' + esc(global.TWGraph.CAT_LABELS[node.category] || node.category) + " · " + esc(node.cycleLabel || "1회성") + "</span>" +
            "</div>" +
            "<h2>" + esc(node.name) + "</h2>" +
            '<div class="detail-npc">' + esc(node.npc || "-") + "</div>" +
          "</div>" +
        "</div>" +
        (guideUrl
          ? '<a class="btn btn-guide" href="' + esc(guideUrl) + '" target="_blank" rel="noopener noreferrer">' + esc(node.guideLabel || "상세 공략 원문 보기") + " ↗</a>"
          : "") +
        '<div class="detail-actions">' +
          '<button type="button" class="btn btn-primary" data-action="toggle-complete" data-id="' + esc(node.id) + '">' + primaryBtnLabel + "</button>" +
          (QUEST_TO_BOSS_GUIDE[node.id]
            ? '<button type="button" class="btn btn-soft" data-action="open-boss-guide" data-boss-id="' + esc(QUEST_TO_BOSS_GUIDE[node.id]) + '">실전 공략 보기</button>'
            : "") +
          (ancestors.length > 0
            ? '<button type="button" class="btn" data-action="complete-ancestors" data-id="' + esc(node.id) + '" title="1회성은 완료 체크, 일일/주간 선행은 해금 이력만 반영">선행 일괄 완료</button>'
            : "") +
        "</div>" +
      "</div>" +
      patchBannerHtml +
      metaCardHtml +
      achievedBoxHtml +
      rewardItemsHtml +
      '<div class="detail-box">' +
        '<div class="detail-box-title">' +
          "<h4>동선 체크리스트 (" + stepProg.done + "/" + stepProg.total + ")</h4>" +
          (routes.length > 0
            ? '<button type="button" class="btn btn-sm" data-action="toggle-all-steps" data-id="' + esc(node.id) + '">' + (stepProg.done === stepProg.total ? "전체 해제" : "전체 체크") + "</button>"
            : "") +
        "</div>" +
        routeHtml +
      "</div>" +
      tipsBoxHtml +
      '<div class="detail-box">' +
        '<div class="detail-box-title"><h4>입장 조건 &amp; 보상</h4></div>' +
        '<ul class="detail-list">' + conditionsHtml + "</ul>" +
        (node.reward ? '<div class="detail-reward">보상 · ' + esc(node.reward) + "</div>" : "") +
      "</div>" +
      '<div class="detail-box">' +
        '<div class="detail-box-title"><h4>선행 퀘스트 (' + ancestors.length + "개)</h4></div>" +
        '<div class="req-list">' + ancestorsHtml + "</div>" +
      "</div>" +
      '<div class="detail-box">' +
        '<div class="detail-box-title"><h4>해금되는 콘텐츠 (' + unlocks.length + "개)</h4></div>" +
        '<div class="req-list">' + unlocksHtml + "</div>" +
      "</div>";
  }

  global.TWDetail = {
    renderEmpty: renderEmpty,
    render: render
  };
})(window);
