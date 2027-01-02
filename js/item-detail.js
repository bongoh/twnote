(function (global) {
  "use strict";

  var shapes = {
    aura: '<path d="M13 2c1 5 7 7 7 13a8 8 0 0 1-16 0c0-4 3-7 5-9 0 3 1 4 2 4 1-3 2-5 2-8Z"/><path class="ic-icon-accent" d="M12 11c3 2 4 4 4 6a4 4 0 1 1-8 0c0-2 2-4 4-6Z"/>',
    core: '<path d="m12 2 9 6-4 12-5 2-5-2L3 8Z"/><path class="ic-icon-accent" d="m12 2 4 7-4 13L8 9Z"/>',
    shard: '<path d="m4 22 4-16 12-4-4 14Z"/><path class="ic-icon-accent" d="m8 6 12-4-9 10-7 10Z"/>',
    ore: '<path d="m7 4-5 6 10 11 10-11-5-6Z"/><path class="ic-icon-accent" d="M2 10h20l-5-6H7Z M12 21l4-10H8Z"/>',
    herb: '<path d="M3 18C1 11 4 8 8 7c3 3 3 6 1 10C9 7 14 3 22 2c0 8-4 13-12 14l-4 6-2-1 3-4Z"/><path class="ic-icon-accent" d="M9 17c3-6 6-8 11-12-3 5-6 8-11 12Z"/>',
    potion: '<path d="M8 2h8v3h-1v4l5 7v4a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-4l5-7V5H8Z"/><path class="ic-icon-accent" d="M5 16h14v4H5Z M10 5h4v4h-4Z"/>',
    scroll: '<path d="M5 3h13a3 3 0 0 1 3 3v12h-3a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3V5Z"/><path class="ic-icon-accent" d="M7 7h10v2H7Zm0 4h10v2H7Zm0 4h7v2H7Z"/>',
    token: '<circle cx="12" cy="12" r="10"/><path class="ic-icon-accent" d="m12 5 2 4 5 1-3.5 3 1 5-4.5-2.5L7.5 18l1-5L5 10l5-1Z"/>',
    ring: '<path fill-rule="evenodd" d="M12 6a8 8 0 1 1 0 16 8 8 0 0 1 0-16Zm0 4a4 4 0 1 0 0 8 4 4 0 0 0 0-8Z"/><path class="ic-icon-accent" d="m7 5 2-3h6l2 3-5 5Z"/>',
    box: '<path d="M3 8h18v13H3Z M2 4h20v5H2Z"/><path class="ic-icon-accent" d="M10 4h4v17h-4Z M3 9h18v1H3Z"/>',
    weapon: '<path d="m20 2-1 7-8 8 2 2-2 2-3-3-4 4-2-2 4-4-3-3 2-2 2 2 8-9Z"/><path class="ic-icon-accent" d="m20 2-3 6-8 8-2-3 8-9Z"/>',
    armor: '<path d="m7 3 5 2 5-2 5 5-3 5-3-2v10H8V11l-3 2-3-5Z"/><path class="ic-icon-accent" d="m8 5 4 2 4-2v7l-4 4-4-4Z"/>',
    ability: '<path d="m12 2 3 5 6 2-4 5 1 7-6-3-6 3 1-7-4-5 6-2Z"/><path class="ic-icon-accent" d="m13 6-5 7h4l-1 5 5-7h-4Z"/>',
    misc: '<path d="m12 2 10 10-10 10L2 12Z"/><path class="ic-icon-accent" d="m12 6 6 6-6 6-6-6Z"/>'
  };
  var actions = {
    KEEP_REQUIRED: ["보관 필수", "yes"], KEEP_RECOMMENDED: ["보관 추천", "yes"],
    KEEP_FOR_PLAN: ["목표 보관", "plan"], TRADE_CANDIDATE: ["거래 검토", "conditional"],
    SELL_CANDIDATE: ["판매 검토", "conditional"], DISMANTLE_CANDIDATE: ["분해 검토", "conditional"],
    REVIEW_REQUIRED: ["정보 확인 필요", "unknown"]
  };
  var verificationLabels = {
    official: "공식 확인", measured: "실측 확인", community: "커뮤니티 참고",
    estimated: "추정", unverified: "미확인", outdated: "재검토 필요"
  };
  var capabilities = [
    ["playerTrade", "개인 거래"], ["market", "거래소 등록"], ["personalStorage", "개인 창고"],
    ["accountStorage", "룬 창고"], ["clubStorage", "클럽 창고"], ["npcSell", "NPC 판매"],
    ["dismantle", "분해"], ["discard", "버리기"], ["reacquirable", "재획득"]
  ];

  function esc(value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, function (ch) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch];
    });
  }

  function fallbackIcon(shape) {
    return '<svg class="ic-icon-fallback" viewBox="0 0 24 24" aria-hidden="true">' + shapes[shape] + '</svg>';
  }

  function iconHtml(entry, imageUrl) {
    var path = entry.icon || "";
    var valid = /^(?:items|calc|equipment|ability|skills|info)\/[^<>:"\\?#]+\.(?:png|webp)$/i.test(path) && path.indexOf("..") < 0;
    var src = imageUrl || (valid ? "./assets/images/" + path.split("/").map(encodeURIComponent).join("/") : "");
    var shape = Object.prototype.hasOwnProperty.call(shapes, entry.iconShape) ? entry.iconShape : "misc";
    var category = entry.category;
    var tone = /각성/.test(category) ? "awakening" : /어빌리티|부가옵션/.test(category) ? "ability" :
      /제작|강화/.test(category) ? "craft" : /내실/.test(category) ? "growth" : (category === "quest" || /퀘스트/.test(category)) ? "quest" :
      /재화/.test(category) ? "currency" : /장비/.test(category) ? "gear" : /소비|버프|물약/.test(category) ? "buff" : shape;
    return '<span class="ic-icon" aria-hidden="true" data-icon-tone="' + esc(tone) + '">' + fallbackIcon(shape) +
      (src ? '<img alt="" width="56" height="56" loading="lazy" src="' + esc(src) + '">' : "") + '</span>';
  }

  function verification(entry) {
    var status = ((entry.facts || {}).verification || {}).status;
    return Object.prototype.hasOwnProperty.call(verificationLabels, status) ? status : "unverified";
  }

  function statusTone(value) {
    return value === true ? "yes" : value === false ? "no" : value === "conditional" ? "conditional" : "unknown";
  }

  function statusLabel(value) {
    return { yes: "가능", no: "불가", conditional: "조건부", unknown: "미확인" }[statusTone(value)];
  }

  function badge(label, tone) {
    return '<span class="ic-badge" data-tone="' + esc(tone || "unknown") + '">' + esc(label) + '</span>';
  }

  function capabilityBadge(label, value) {
    return badge(label + " " + statusLabel(value), statusTone(value));
  }

  function actionBadge(result) {
    var action = actions[result.status];
    return badge(action[0], action[1]);
  }

  function verificationBadge(entry) {
    var status = verification(entry);
    return badge(verificationLabels[status], status === "official" || status === "measured" ? "yes" : "unknown");
  }

  var boxActions = {
    main_char_only: ["본캐 고정 수령 필수", "no"],
    hold_timing: ["지금 열면 손해 — 적정 구간 대기", "conditional"],
    open_for_seed: ["즉시 개봉 · 시드화/판매 추천", "yes"],
    expire_soon: ["기간제 만료 주의 — 소모 우선", "conditional"]
  };

  function boxTiming(entry) {
    var facts = entry.facts || {};
    if (!Object.prototype.hasOwnProperty.call(boxActions, facts.boxAction)) return "";
    var action = boxActions[facts.boxAction];
    return '<aside class="ic-warning">' + badge(action[0], action[1]) +
      (facts.boxTiming ? '<p>' + esc(facts.boxTiming) + '</p>' : "") +
      (facts.boxAction === "hold_timing" ? '<p>기간제라면 만료 3~7일 전까지 사용하세요. 3일 미만이면 만료 전에 즉시 소모하세요.</p>' : "") + '</aside>';
  }

  function tooltipJson(entry) {
    var trade = global.TWState.getItemTooltip(entry.id);
    if (!Object.keys(trade).length) return "";
    var manual = Object.create(null);
    manual[entry.id] = { name: entry.name, trade: trade };
    return JSON.stringify({ manual: manual }, null, 2);
  }

  function tooltipEditor(entry, opened) {
    var recorded = global.TWState.getItemTooltip(entry.id);
    var html = '<details class="ic-tooltip"' + (opened ? " open" : "") +
      '><summary>인게임 툴팁 직접 확인 기록</summary><p>게임에서 확인한 속성만 기록하세요.</p>';
    capabilities.forEach(function (cell) {
      if (["playerTrade", "market", "accountStorage", "dismantle", "discard"].indexOf(cell[0]) < 0) return;
      html += '<div class="ic-actions" role="group" aria-label="' + esc(cell[1]) + '"><strong>' + esc(cell[1]) + '</strong>' +
        [[true, "가능"], [false, "불가"], [null, "기록 해제"]].map(function (value) {
          var id = cell[0] + ":" + value[0];
          var pressed = value[0] === null ? recorded[cell[0]] === undefined : recorded[cell[0]] === value[0];
          return '<button type="button" class="link-btn" data-ic="tooltip" data-id="' + esc(id) +
            '" aria-pressed="' + esc(pressed) + '">' + esc(value[1]) + '</button>';
        }).join("") + '</div>';
    });
    var json = tooltipJson(entry);
    return html + '<button type="button" class="link-btn" data-ic="tooltip-copy"' + (json ? "" : " disabled") +
      '>오버라이드 JSON 복사</button><textarea class="ic-tooltip-json" aria-label="오버라이드 JSON" readonly hidden>' +
      esc(json) + '</textarea></details>';
  }

  function statuses(entry, opened) {
    var facts = entry.facts || {};
    var trade = global.TWItemPlanner.effectiveTrade(entry);
    var recorded = global.TWState.getItemTooltip(entry.id);
    return '<section><h3>거래 · 창고 · 재획득</h3><dl class="ic-facts">' +
      capabilities.map(function (cell) {
        var value = cell[0] === "reacquirable" ? facts.reacquirable : trade[cell[0]];
        return '<div><dt>' + esc(cell[1]) + '</dt><dd>' + badge(statusLabel(value), statusTone(value)) +
          (Object.prototype.hasOwnProperty.call(recorded, cell[0]) ? '<small>실측(내 기록)</small>' : "") + '</dd></div>';
      }).join("") + '</dl>' + tooltipEditor(entry, opened) + '</section>';
  }

  function decision(entry, result, count, seed) {
    var facts = entry.facts || {};
    var warnings = [].concat(facts.warnings || [], facts.warning || [])
      .filter(function (warning) { return typeof warning === "string" && warning.trim(); });
    if (facts.disposalHint === "KEEP") warnings.push("검수 자료에 보관 필요성이 명시되어 있습니다.");
    if (!warnings.length) warnings.push("분해·판매 전에 재획득 가능 여부와 다른 사용처를 게임에서 확인하세요.");
    var primary = result.questSurplus ? badge("퀘스트 완료 잉여", "yes") :
      result.status === "REVIEW_REQUIRED" && result.excess ? "" : actionBadge(result);
    var explanation = result.questSurplus || (primary ? result.reason : "");
    return '<section class="ic-decision"><div class="ic-actions"><h3>이거 버려도 되나요?</h3>' + primary + '</div>' +
      (explanation ? '<p>' + esc(explanation) + '</p>' : "") + '<dl class="ic-kpis">' +
      [["보유", result.have], ["필요", result.need], ["부족", result.missing], ["잉여", result.surplus]].map(function (value, i) {
        var label = value[1] == null && i >= 2 ? "계산 대기" : count(value[1], entry.unit);
        if (i === 1 && result.uncertain) label += " + 미확인";
        return '<div><dt>' + esc(value[0]) + '</dt><dd>' + esc(label) + '</dd></div>';
      }).join("") + '</dl>' +
      (result.shared ? '<p><small>룬 창고 배정 ' + esc(count(result.shared, entry.unit)) + '</small></p>' : "") +
      (result.excess ? '<p><strong>' + esc(result.excess.label) + '</strong>' +
        (result.excess.reason ? ' · ' + esc(result.excess.reason) : "") +
        (result.excess.recovery != null && seed ? ' · 예상 회수 ' + esc(seed(result.excess.recovery)) : "") + '</p>' : "") +
      (result.disposal.length ? '<p>잉여분 ' + esc(result.disposal.join(" · ")) + ' 검토 가능</p>' : "") +
      '<aside class="ic-warning"><strong>분해 · 판매 주의사항</strong><ul>' +
      warnings.map(function (warning) { return '<li>' + esc(warning) + '</li>'; }).join("") + '</ul></aside></section>';
  }

  function conditions(entry) {
    var facts = entry.facts || {};
    var data = entry.original && entry.original.data || {};
    var level = facts.minLevel || data.minLevel || (entry.original && entry.original.type === "gear" && data.level);
    var prereq = facts.prereq || data.prereq;
    var location = facts.npcLocation || data.npcLocation;
    if (!location) location = entry.sources.filter(function (source) {
      return source.npc;
    }).map(function (source) {
      return source.npc + " · " + (source.location || "위치 미확인");
    }).filter(function (name, index, all) { return all.indexOf(name) === index; });
    return '<section><h3>사용 조건 · 관련 NPC</h3><dl class="ic-conditions">' +
      [["사용 레벨", level ? "Lv. " + level : ""], ["선행 조건", prereq], ["관련 NPC 및 위치", location], ["기간제", facts.timeLimited === true ? "기간제" : facts.timeLimited === false ? "무기한" : ""]].map(function (pair) {
        var value = Array.isArray(pair[1]) ? pair[1].join(" · ") : pair[1];
        return '<div><dt>' + esc(pair[0]) + '</dt><dd>' + esc(value || "미확인") + '</dd></div>';
      }).join("") + '</dl></section>';
  }

  function trust(entry) {
    var facts = entry.facts || {};
    var check = facts.verification || {};
    var urls = Object.create(null);
    var sources = [].concat(check.sources || [], facts.sources || [], entry.sources, facts.tradeSource || [])
      .map(function (source) {
        var url = typeof source === "string" ? source : source && source.url;
        if (!/^https:\/\/[^\s]+$/i.test(url || "") || urls[url]) return "";
        urls[url] = true;
        var label = source.name || source.title || source.label || url;
        return '<li><a href="' + esc(url) + '" target="_blank" rel="noopener noreferrer">' + esc(label) + '</a></li>';
      }).filter(Boolean);
    var evidence = (facts.evidence || []).concat(facts.datasetEvidence || []);
    var excerpts = evidence.map(function (row) {
      var url = /^https:\/\/[^\s]+$/i.test(row.sourceUrl || "") ? row.sourceUrl : "";
      return "<li>" + (url ? '<a href="' + esc(url) + '" target="_blank" rel="noopener noreferrer">' +
        esc(row.field) + "</a>" : esc(row.dataset)) + " · " + esc(row.evidence) + "</li>";
    }).join("");
    return '<footer class="ic-trust"><h3>데이터 신뢰도</h3><div class="ic-actions">' + verificationBadge(entry) +
      '<small>최종 확인일 ' + esc(check.lastVerifiedAt || facts.lastVerifiedAt || "미확인") + '</small></div>' +
      '<p>출처 링크</p>' + (sources.length ? '<ul>' + sources.join("") + '</ul>' : '<small>미확인</small>') +
      (excerpts ? "<details><summary>검증 근거</summary><ul>" + excerpts + "</ul></details>" : "") + '</footer>';
  }

  global.TWItemDetail = {
    iconHtml: iconHtml, verification: verification, verificationBadge: verificationBadge,
    boxTiming: boxTiming, tooltipJson: tooltipJson,
    badge: badge, capabilityBadge: capabilityBadge, actionBadge: actionBadge, statuses: statuses, decision: decision, conditions: conditions, trust: trust
  };
})(window);
