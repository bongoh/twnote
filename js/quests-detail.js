/* TalesWeaver DB - Cozy Storybook Detail Panel Renderer
 * Safe escaping, custom pastel icons, interactive route checklist, achieved milestone toggle,
 * rewardItemIds links to Phase 2 Item Detail Modal.
 */
(function (global) {
  "use strict";

  var QUEST_TO_BOSS_GUIDE = {
    gaiden_4: "sealed_palace_hell",
    gaiden_5: "tir_kalag_ss",
    extreme_2: "extreme2_akan",
    awakening_3: "spirit_temple_3rd",
    awakening_4: "field_boss_golon",
    praba_entry: "field_boss_ruin",
    praba_daily: "field_boss_ruin",
    orly_normal: "orly_hell",
    shinjo_nest: "shinjo_nest",
    catacomb: "catacomb_hell",
    abandon_road: "abandon_road",
    abyss_treasure: "abyss_bosses",
    excavation: "excavation_dungeon",
    lost_island_p1: "lost_island_bosses",
    lost_island_p2: "lost_island_bosses",
    mercurial: "mercurial_cave",
    alecto: "alecto_boss",
    core_master: "core_master",
    shinjo_relic: "ancient_relic_sanctuary",
    architect_mine: "architect_mine",
    orly_hell_vestige: "orly_hell",
    lumina_corridor: "lumina_corridor",
    shiokan_odin: "siokahn_odin",
    eclipse_boss: "eclipse_rokagos",
    army_training: "army_training",
    apeteria_normal: "apeteria_normal",
    apeteria_hard: "apeteria_hard",
    eclipse_raid: "eclipse_raid",
    final_battle: "final_battle",
    rubicona_end: "joy_sorrow",
    emotion_chamber: "emotion_chamber"
  };

  var DIFF_LABELS = {
    none: "전투 없음",
    low: "쉬움",
    mid: "보통",
    high: "높음",
    wall: "스펙 벽 주의",
    end: "최상위 엔드"
  };

  var PARTY_LABELS = {
    solo: "1인 솔로",
    solo_or_skip: "솔로 / 스킵 가능",
    party_recommended: "파티 권장",
    party_required: "파티 필수"
  };

  function individualGuideButtons(questId) {
    var db = global.TW_FALLBACK_DATA && global.TW_FALLBACK_DATA.monsters;
    var seen = new Set([QUEST_TO_BOSS_GUIDE[questId]]);
    return ((db && db.monsters) || []).filter(function (m) {
      if (m.questId !== questId || !m.bossGuideId || seen.has(m.bossGuideId)) return false;
      seen.add(m.bossGuideId);
      return true;
    }).map(function (m) {
      return '<button type="button" class="btn btn-soft" data-action="open-boss-guide" data-boss-id="' +
        esc(m.bossGuideId) + '">' + esc(m.name) + ' 공략</button>';
    }).join("");
  }

  function getLinkedBoss(questId) {
    var bossId = QUEST_TO_BOSS_GUIDE[questId];
    if (!bossId) return null;
    var bosses = [];
    if (global.TWGuide && typeof global.TWGuide.getData === "function") {
      var gData = global.TWGuide.getData();
      if (gData && Array.isArray(gData.bosses)) bosses = gData.bosses;
    }
    if (!bosses.length && global.TW_FALLBACK_DATA && global.TW_FALLBACK_DATA.guideData && Array.isArray(global.TW_FALLBACK_DATA.guideData.bosses)) {
      bosses = global.TW_FALLBACK_DATA.guideData.bosses;
    }
    for (var i = 0; i < bosses.length; i++) {
      if (bosses[i] && bosses[i].id === bossId) return bosses[i];
    }
    return null;
  }

  function renderQuestVideoBox(linkedBoss, esc) {
    if (!linkedBoss || !Array.isArray(linkedBoss.videos)) return "";
    var vids = linkedBoss.videos.filter(function (v) {
      return v && /^[A-Za-z0-9_-]{11}$/.test(String(v.videoId || ""));
    }).slice(0, 2);
    if (!vids.length) return "";
    var cardsHtml = vids.map(function (v) {
      var vid = String(v.videoId);
      var sec = Math.max(0, Math.floor(Number(v.startSec) || 0));
      var title = v.title || (linkedBoss.name + " 공략 영상");
      var label = v.label || (sec > 0 ? (Math.floor(sec / 60) + ":" + ((sec % 60) < 10 ? "0" : "") + (sec % 60) + "부터 재생") : "처음부터 재생");
      var watchUrl = "https://www.youtube.com/watch?v=" + encodeURIComponent(vid) + (sec > 0 ? "&t=" + sec + "s" : "");
      var thumbUrl = "https://i.ytimg.com/vi/" + encodeURIComponent(vid) + "/hqdefault.jpg";
      return (
        '<div class="gb-video-card is-quest">' +
          '<button type="button" class="gb-video-trigger" data-action="open-quest-video" data-video-id="' + esc(vid) + '" data-start-sec="' + sec + '" data-video-title="' + esc(title) + '" title="' + esc(title) + '">' +
            '<span class="gb-video-thumb-wrap">' +
              '<img class="gb-video-thumb" src="' + esc(thumbUrl) + '" alt="' + esc(title) + '" loading="lazy" />' +
              '<span class="gb-video-play" aria-hidden="true">▶</span>' +
              '<span class="gb-video-time">' + esc(label) + "</span>" +
            "</span>" +
          "</button>" +
          '<div class="gb-video-meta">' +
            '<strong class="gb-video-title">' + esc(title) + "</strong>" +
            '<a class="gb-video-ext" href="' + esc(watchUrl) + '" target="_blank" rel="noopener noreferrer">유튜브 ↗</a>' +
          "</div>" +
        "</div>"
      );
    }).join("");
    return (
      '<div class="detail-box quest-video-box">' +
        '<div class="detail-box-title">' +
          "<h4>실전 공략 영상 (" + vids.length + "편)</h4>" +
          '<button type="button" class="btn btn-sm btn-ghost" data-action="open-boss-guide" data-boss-id="' + esc(linkedBoss.id) + '">보스 공략 전체 →</button>' +
        "</div>" +
        '<div class="gb-video-grid is-compact quest-video-grid">' + cardsHtml + "</div>" +
      "</div>"
    );
  }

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
            return global.TWItemEncyclopedia && global.TWItemCatalog.find(it.name)
              ? global.TWItemEncyclopedia.itemLink(it.name, it.name + (it.qty ? " × " + it.qty : "")) +
                " " + esc(global.TWItemEncyclopedia.quantityLabel(it.name, it.qty, profile, node))
              : '<span class="item-tag">' + label + "</span>";
          }).join("") +
          (global.TWItemCatalog && global.TWItemCatalog.target("quest:" + node.id) ?
            '<button type="button" class="btn btn-sm" data-item-nav="add-plan" data-item-target="' +
            esc("quest:" + node.id) + '">전체 준비물 목표 추가</button>' : "") +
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
              ? '<div class="step-tip">' + esc(r.tip) + "</div>"
              : "";
            var warpTag = r.warp ? '<span class="warp-tag">' + esc(r.warp) + "</span>" : "";
            var subQuestTag = r.subQuest ? '<span class="step-subquest">' + esc(r.subQuest) + "</span>" : "";
            var checkpointHtml = r.checkpoint ? '<div class="step-checkpoint">★ 해금 분기 · ' + esc(r.checkpoint) + "</div>" : "";
            var locHtml = r.location ? '<span class="step-loc-text">' + esc(r.location) + "</span>" : "";
            var npcBadge = r.npc && r.npc !== "-" ? '<span class="step-npc-badge">NPC · ' + esc(r.npc) + "</span>" : "";
            return (
              '<label class="route-step' + (sDone ? " step-done" : "") + '">' +
                '<input type="checkbox" class="step-check" data-action="toggle-step" data-id="' + esc(node.id) + '" data-step="' + esc(r.step) + '"' + (sDone ? " checked" : "") + " />" +
                '<div class="step-body">' +
                  '<div class="step-top">' +
                    '<span class="step-num">STEP ' + esc(r.step) + "</span>" +
                    subQuestTag +
                    warpTag +
                  "</div>" +
                  '<div class="step-loc">' + locHtml + npcBadge + "</div>" +
                  '<div class="step-action">' + esc(r.action || "") + "</div>" +
                  stepItems +
                  stepTip +
                  checkpointHtml +
                "</div>" +
              "</label>"
            );
          }).join("") +
        "</div>";
    }

    var conditionsHtml = conditions.length > 0
      ? conditions.map(function (c) { return "<li><span>•</span><span>" + esc(c) + "</span></li>"; }).join("")
      : '<li class="muted-note">별도 조건 없음</li>';

    var directReqs = Array.isArray(node.requires) ? node.requires : [];
    var sortedAncestors = ancestors.slice().sort(function (a, b) {
      var ai = directReqs.indexOf(a.id);
      var bi = directReqs.indexOf(b.id);
      var aDirect = ai >= 0;
      var bDirect = bi >= 0;
      if (aDirect && bDirect) return ai - bi;
      if (aDirect) return -1;
      if (bDirect) return 1;
      var tDiff = (Number(b.tier) || 0) - (Number(a.tier) || 0);
      if (tDiff !== 0) return tDiff;
      return String(a.name || "").localeCompare(String(b.name || ""), "ko");
    });

    var ancestorsHtml = sortedAncestors.length === 0
      ? '<div class="muted-note">선행 퀘스트 없음</div>'
      : sortedAncestors.map(function (a) {
          var satisfied = global.TWState.isPrereqSatisfied(a.id, questsMap, profile);
          var isDirect = directReqs.indexOf(a.id) >= 0;
          return (
            '<button type="button" class="req-item' + (isDirect ? " is-direct" : "") + '" data-action="select-node" data-id="' + esc(a.id) + '">' +
              '<span><em class="req-dot ' + (satisfied ? "is-done" : "") + '"></em>' + esc(a.name) + "</span>" +
              '<span class="req-item-right">' +
                (isDirect ? '<em class="req-direct-badge">직접 선행</em>' : "") +
                '<span class="req-link-hint">이동</span>' +
              "</span>" +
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

    var verification = (node.verification || {}).entry;
    var verificationLabel = global.TWRoutine ? global.TWRoutine.verificationLabel(verification) : "재검증 필요";
    var patchBannerHtml = '<div class="quest-patch-banner"><strong>' + esc(verificationLabel) +
      '</strong>' + (patchNote ? '<span>' + esc(patchNote) + '</span>' : '') + '</div>';

    var images = Array.isArray(node.images) ? node.images : [];
    var sourceObj = node.source && typeof node.source === "object" ? node.source : null;
    var srcLabel = sourceObj && sourceObj.label ? String(sourceObj.label) : "";
    var srcUrl = safeUrl((sourceObj && sourceObj.url) || node.guideUrl || "");
    var galleryHtml = "";
    if (images.length > 0 || srcLabel) {
      var cardsHtml = images.map(function (img, idx) {
        var resolved = (global.TWAsset && typeof global.TWAsset.resolveImageUrl === "function")
          ? global.TWAsset.resolveImageUrl(img.src)
          : ("./assets/images/" + String(img.src || "").replace(/^\/+/, ""));
        return (
          '<button type="button" class="quest-img-card" data-action="open-quest-lightbox" data-id="' + esc(node.id) + '" data-img-idx="' + idx + '" title="클릭하여 확대 보기">' +
            '<img src="' + esc(resolved) + '" alt="' + esc(img.caption || node.name) + '" loading="lazy" />' +
            '<span>' + esc(img.caption || ("이미지 " + (idx + 1))) + "</span>" +
          "</button>"
        );
      }).join("");
      var srcHtml = srcLabel
        ? ('<div class="quest-source-note">' +
            '<span>출처 · ' + esc(srcLabel) + "</span>" +
            (srcUrl ? '<a href="' + esc(srcUrl) + '" target="_blank" rel="noopener noreferrer">원문 ↗</a>' : "") +
          "</div>")
        : "";
      galleryHtml =
        '<div class="detail-box">' +
          '<div class="detail-box-title"><h4>핵심 공략 이미지' + (images.length ? " (" + images.length + "장)" : "") + '</h4>' +
            (images.length ? '<span class="meta-hint">클릭 시 확대</span>' : "") +
          "</div>" +
          (images.length ? '<div class="quest-img-grid">' + cardsHtml + "</div>" : "") +
          srcHtml +
        "</div>";
    }

    var tipsBoxHtml = tips.length > 0
      ? ('<div class="detail-box quest-tips-box">' +
          '<div class="detail-box-title"><h4>최신 진행 팁 &amp; 주의사항</h4></div>' +
          '<ul class="detail-list">' +
            tips.map(function (t) { return "<li><span>" + esc(t) + "</span></li>"; }).join("") +
          "</ul>" +
        "</div>")
      : "";

    var csObj = node.combatSpec && typeof node.combatSpec === "object" ? node.combatSpec : null;
    var combatSpecHtml = "";
    if (csObj && csObj.hasCombat) {
      var diffKey = String(csObj.difficulty || "low");
      var partyKey = String(csObj.partyMode || "solo");
      var cuts = csObj.cuts && typeof csObj.cuts === "object" ? csObj.cuts : {};
      var cutPills = [];
      if (cuts.acc) cutPills.push(["명중", Number(cuts.acc).toLocaleString("ko-KR") + "+"]);
      if (cuts.crit) cutPills.push(["크리", Number(cuts.crit).toLocaleString("ko-KR") + "+"]);
      if (cuts.hp) cutPills.push(["HP", Math.round(Number(cuts.hp) / 10000).toLocaleString("ko-KR") + "만+"]);
      if (cuts.equipPrimary) cutPills.push(["장비 주스탯", String(cuts.equipPrimary)]);
      if (cuts.etaLv) cutPills.push(["에타 Lv", String(cuts.etaLv) + "+"]);
      if (cuts.coreSum) cutPills.push(["코어 합", String(cuts.coreSum) + "+"]);
      var dopingList = Array.isArray(csObj.doping) ? csObj.doping : [];
      combatSpecHtml =
        '<div class="detail-box combat-spec-box is-' + esc(diffKey) + '">' +
          '<div class="cs-head">' +
            "<h4>전투 스펙 &amp; 주의</h4>" +
            '<div class="cs-badges">' +
              '<span class="cs-diff-badge is-' + esc(diffKey) + '">' + esc(DIFF_LABELS[diffKey] || diffKey) + "</span>" +
              '<span class="cs-party-pill">' + esc(PARTY_LABELS[partyKey] || partyKey) + "</span>" +
            "</div>" +
          "</div>" +
          (csObj.warning ? '<div class="cs-warning">⚠ ' + esc(csObj.warning) + "</div>" : "") +
          (csObj.minGear ? '<div class="cs-gear"><strong>권장 세팅</strong> · ' + esc(csObj.minGear) + "</div>" : "") +
          (cutPills.length
            ? '<div class="cs-cuts-grid">' + cutPills.map(function (cp) {
                return '<div class="cs-cut-pill"><span>' + esc(cp[0]) + "</span><b>" + esc(cp[1]) + "</b></div>";
              }).join("") + "</div>"
            : "") +
          (dopingList.length
            ? '<div class="cs-doping-row"><span>도핑</span>' + dopingList.map(function (dp) {
                return '<em class="item-tag">' + esc(dp) + "</em>";
              }).join("") + "</div>"
            : "") +
          (csObj.bypassTip ? '<div class="cs-bypass">↪ 우회 팁 · ' + esc(csObj.bypassTip) + "</div>" : "") +
        "</div>";
    }

    var linkedBoss = getLinkedBoss(node.id);
    var questVideoHtml = renderQuestVideoBox(linkedBoss, esc);

    var levelBadgeHtml = (node.minLevel && node.minLevel > 1)
      ? '<span class="level-badge">Lv.' + esc(node.minLevel) + "+</span>"
      : "";
    var etaBadgeHtml = (node.minEtaLv && node.minEtaLv > 0)
      ? '<span class="level-badge is-eta">에타 Lv.' + esc(node.minEtaLv) + "+</span>"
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
              levelBadgeHtml +
              etaBadgeHtml +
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
          individualGuideButtons(node.id) +
          (ancestors.length > 0
            ? '<button type="button" class="btn" data-action="complete-ancestors" data-id="' + esc(node.id) + '" title="1회성은 완료 체크, 일일/주간 선행은 해금 이력만 반영">선행 일괄 완료</button>'
            : "") +
        "</div>" +
      "</div>" +
      patchBannerHtml +
      combatSpecHtml +
      metaCardHtml +
      galleryHtml +
      questVideoHtml +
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

  var _lbState = { open: false, images: [], idx: 0, title: "" };

  function resolveImgUrl(src) {
    if (!src) return "";
    if (global.TWAsset && typeof global.TWAsset.resolveImageUrl === "function") {
      return global.TWAsset.resolveImageUrl(src);
    }
    return "./assets/images/" + String(src).replace(/^\/+/, "");
  }

  function renderLightbox() {
    var el = document.getElementById("questDetailLightbox");
    if (!el) {
      el = document.createElement("div");
      el.id = "questDetailLightbox";
      el.className = "guide-lightbox-backdrop";
      el.setAttribute("role", "dialog");
      el.setAttribute("aria-modal", "true");
      el.addEventListener("click", function (e) {
        if (e.target === el || e.target.closest("[data-qlb-close]")) {
          closeLightbox();
        } else if (e.target.closest("[data-qlb-prev]")) {
          if (_lbState.images.length > 1) {
            _lbState.idx = (_lbState.idx - 1 + _lbState.images.length) % _lbState.images.length;
            renderLightbox();
          }
        } else if (e.target.closest("[data-qlb-next]")) {
          if (_lbState.images.length > 1) {
            _lbState.idx = (_lbState.idx + 1) % _lbState.images.length;
            renderLightbox();
          }
        }
      });
      document.body.appendChild(el);
    }
    if (!_lbState.open || !_lbState.images.length) {
      el.classList.remove("open");
      el.innerHTML = "";
      return;
    }
    var item = _lbState.images[_lbState.idx] || _lbState.images[0];
    var esc = global.TWGraph.escapeHtml;
    var url = resolveImgUrl(item.src);
    var total = _lbState.images.length;
    el.innerHTML =
      '<div class="guide-lightbox-dialog">' +
        '<div class="guide-lightbox-head">' +
          "<strong>" + esc(_lbState.title || "퀘스트 공략 이미지") + " (" + (_lbState.idx + 1) + " / " + total + ")</strong>" +
          '<button type="button" class="btn btn-sm" data-qlb-close="1">닫기</button>' +
        "</div>" +
        '<div class="guide-lightbox-body">' +
          '<img class="guide-lightbox-img" src="' + esc(url) + '" alt="' + esc(item.caption || "") + '" />' +
        "</div>" +
        '<div class="guide-lightbox-foot">' +
          '<p class="guide-lightbox-cap">' + esc(item.caption || "") + "</p>" +
          (total > 1
            ? '<div class="guide-lightbox-nav">' +
                '<button type="button" class="btn btn-sm" data-qlb-prev="1">← 이전</button>' +
                '<button type="button" class="btn btn-sm" data-qlb-next="1">다음 →</button>' +
              "</div>"
            : "") +
        "</div>" +
      "</div>";
    el.classList.add("open");
  }

  function openLightbox(images, startIndex, title) {
    if (!Array.isArray(images) || !images.length) return;
    _lbState.images = images;
    _lbState.idx = Math.max(0, Math.min(images.length - 1, Number(startIndex) || 0));
    _lbState.title = title || "";
    _lbState.open = true;
    renderLightbox();
  }

  function closeLightbox() {
    if (!_lbState.open) return false;
    _lbState.open = false;
    renderLightbox();
    return true;
  }

  function handleLightboxKey(e) {
    if (!_lbState.open) return;
    if (e.key === "ArrowLeft" && _lbState.images.length > 1) {
      _lbState.idx = (_lbState.idx - 1 + _lbState.images.length) % _lbState.images.length;
      renderLightbox();
    } else if (e.key === "ArrowRight" && _lbState.images.length > 1) {
      _lbState.idx = (_lbState.idx + 1) % _lbState.images.length;
      renderLightbox();
    }
  }

  global.addEventListener("keydown", handleLightboxKey);

  global.TWDetail = {
    renderEmpty: renderEmpty,
    render: render,
    openLightbox: openLightbox,
    closeLightbox: closeLightbox
  };
})(window);
