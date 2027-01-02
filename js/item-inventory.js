(function (global) {
  "use strict";

  var filters = [
    ["keep", "보관 필수"], ["disposal", "처분 검토(거래/판매/분해)"], ["trade", "거래 가능"],
    ["rune", "룬 창고 가능"], ["permanent", "재획득 불가"], ["need", "내 캐릭터 필요"],
    ["owned", "보유 중"], ["verified", "검증 완료"], ["unknown", "정보 미확인"]
  ];

  function matches(entry, selected, row, shared, assess) {
    var facts = entry.facts || {};
    var trade = global.TWItemPlanner.effectiveTrade(entry);
    var result;
    return selected.every(function (filter) {
      if (filter === "trade") return trade.playerTrade === true || trade.market === true;
      if (filter === "rune") return trade.accountStorage === true;
      if (filter === "permanent") return facts.reacquirable === false;
      if (filter === "need") return Boolean(row && (row.need > 0 || row.unknown.length));
      if (filter === "verified" || filter === "unknown") {
        var status = global.TWItemDetail.verification(entry);
        return filter === "verified" ? status === "official" || status === "measured" : status === "unverified" || status === "outdated";
      }
      result = result || assess(entry, row);
      if (filter === "keep") return result.status === "KEEP_REQUIRED";
      if (filter === "disposal") return result.disposal.length > 0;
      return result.have > 0 || shared > 0;
    });
  }

  function chips(selected, button) {
    return '<div class="ic-chip-bar" role="group" aria-label="핵심 필터">' +
      filters.map(function (filter) {
        return button(filter[1], "chip", filter[0], ' aria-pressed="' + (selected.indexOf(filter[0]) >= 0) + '"');
      }).join("") + button("초기화", "clear-filters", "") + '</div>';
  }

  function groupBar(group, esc) {
    return '<form class="ic-group" data-ic-form="group"><label>룬 창고 그룹<input name="group" maxlength="36" value="' +
      esc(group) + '" aria-describedby="ic-group-help"></label><button class="btn btn-sm" type="submit">그룹 저장</button>' +
      '<small id="ic-group-help">공유할 캐릭터끼리 같은 그룹 이름을 입력하세요.</small></form>';
  }

  function empty(button) {
    return '<div class="ic-empty"><h3>조건에 맞는 항목이 없습니다</h3><p>검색어를 지우거나 필터를 해제해 보세요.</p>' +
      '<div class="ic-actions">' + button("검색어 초기화", "clear-query", "") +
      button("필터 해제", "clear-filters", "") + button("+ 일괄 등록", "bulk-toggle", "") + '</div></div>';
  }

  global.TWItemInventory = { matches: matches, chips: chips, groupBar: groupBar, empty: empty };
})(window);
