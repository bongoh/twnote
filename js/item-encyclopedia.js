(function (global) {
  "use strict";

  var catalog = global.TWItemCatalog;
  var planner = global.TWItemPlanner;
  var root, navigate, profile, plan, rows, allocations;
  var bulkPreview = null;
  var recipePreview = "";
  var ui = { mode: "catalog", selected: "", query: "", category: "", filter: "", order: "", page: 0, scope: "items", chips: [] };

  function isReference(entry) {
    return entry.original && /^(skill|option|monster|npc)$/.test(entry.original.type);
  }

  function inScope(entry) {
    return Boolean(isReference(entry)) === (ui.mode === "catalog" && ui.scope === "references");
  }

  function esc(value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, function (ch) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch];
    });
  }

  function button(label, action, id, extra) {
    return '<button type="button" class="btn btn-sm" data-ic="' + action + '" data-id="' + esc(id) + '"' +
      (extra || "") + ">" + esc(label) + "</button>";
  }

  function reference(label, action, id) {
    return button(label, "nav", action + "|" + id);
  }

  function iconHtml(entry) {
    return global.TWItemDetail.iconHtml(entry);
  }

  function itemLink(name, label) {
    var entry = catalog.find(name);
    return entry ? entryLink(entry.id, label || name) : esc(label || name);
  }

  function entryLink(id, label) {
    var entry = catalog.get(id);
    return '<button type="button" class="link-btn" data-item-entry="' + esc(id) + '">' + (entry ? iconHtml(entry) : "") + esc(label) + "</button>";
  }

  function sync() {
    profile = global.TWState.getActiveProfile();
    if (!profile.itemPlan) profile.itemPlan = planner.normalize();
    plan = profile.itemPlan;
    rows = planner.requirements(profile, catalog);
    allocations = planner.allocate(global.TWState.getState(), catalog, plan.group);
  }

  function transferRecipients(entry) {
    if (!plan.group) return [];
    var allocation = allocations.get(entry.id);
    return global.TWState.getProfiles().filter(function (member) {
      if (member.id === profile.id || !member.itemPlan || member.itemPlan.group !== plan.group) return false;
      var demand = planner.requirements(member, catalog).get(entry.id);
      if (!demand || demand.unknown.length) return false;
      var stock = planner.owned(member.itemPlan.inventory[entry.id]);
      var shared = allocation && allocation.assigned.get(member.id) || 0;
      return stock !== null && demand.need > stock + shared;
    }).map(function (member) { return member.name; });
  }

  function assess(entry, row, unit, advise) {
    var allocation = !recipePreview && allocations.get(entry.id);
    return planner.assessment(entry, profile, row, unit, allocation && allocation.assigned.get(profile.id), {
      marketQuote: advise ? quote(entry) : null,
      recipients: advise ? transferRecipients : null
    });
  }

  function quote(entry, row) {
    var market = global.TWMarket;
    if (row && row.originalName && global.TWCalcPhaseB) {
      var calc = (profile.calc || {}).equipment || {};
      var prices = calc.prices || {};
      var raw = prices[row.originalName];
      if (row.fixedPrice != null) {
        var haggle = (calc.haggle || {})[row.originalName];
        return { man: haggle ? Math.round(row.fixedPrice * catalog.units(row.originalName) * 0.9) / catalog.units(row.originalName) : row.fixedPrice,
          label: haggle ? "NPC 정가 · 흥정 적용" : "NPC 정가" };
      }
      if (raw !== "" && raw != null && Number.isFinite(Number(raw)) && Number(raw) >= 0) {
        return { man: Number(raw) / catalog.units(row.originalName), label: "제작 계산기 입력가" };
      }
    }
    if (row && row.innerPrice != null) return { man: row.innerPrice, label: "저장한 내실 계산기 입력가" };
    if (row && row.innerEta && global.TWCalcInner) {
      var field = global.TWCalcInner.MATERIAL_META.find(function (m) { return m.label === entry.name; });
      var inner = (profile.calc || {}).inner || {};
      var innerPrice = field && (inner.pricesMan || {})[field.priceKey];
      if (Number.isFinite(innerPrice) && innerPrice > 0) return { man: innerPrice, label: "내실 계산기 입력가" };
    }
    var m = entry.market;
    if (!m) return null;
    var units = /^(\d+)(?:개|장|권|자루|벌)$/.exec(m.unit);
    if (!units) return null;
    var meta = market && market.getPriceInfo ? market.getPriceInfo(m.id) : null;
    var price = meta ? meta.value : m.avgEok;
    return Number.isFinite(price) && price >= 0
      ? { man: price * 10000 / Number(units[1]), label: meta && meta.override ? "내 입력가" : "기준 추정가" } : null;
  }

  function seed(man) {
    return man == null ? "미확인" : man >= 10000
      ? (man / 10000).toLocaleString("ko-KR", { maximumFractionDigits: 2 }) + "억 시드"
      : man.toLocaleString("ko-KR", { maximumFractionDigits: 2 }) + "만 시드";
  }

  function count(value, unit) {
    return value == null ? "미입력" : value.toLocaleString("ko-KR") + (unit || "개");
  }

  function selectedStock() {
    var groups = global.TWState.getState().itemShared;
    return plan.group && groups && groups[plan.group];
  }

  function evaluateSource(source) {
    var q = catalog.quest(source.questId);
    var activeBuild = profile.build && profile.build.presets[String(profile.build.activePreset || 1)];
    if (!q || !activeBuild) return "입장 조건 미확인";
    var achieved = new Set(profile.completedIds.concat(profile.achievedIds));
    if (source.questId === "catacomb") return "입장 퀘스트 조건 패치 재확인 필요";
    if ((q.requires || []).some(function (id) { return !achieved.has(id); })) return "선행 확인 필요";
    var spec = global.TWRoutine && global.TWRoutine.getActiveSpec(profile);
    var guide = catalog.monstersForQuest(q.id).filter(function(m) { return m.bossGuideId && source.action && m.bossGuideId === source.action.target; });
    if (spec && ((q.minLevel && spec.level < q.minLevel) || (q.minEtaLv && spec.etaLevel < q.minEtaLv))) return "입장 조건 부족";
    if (spec && guide.length === 1) {
      var req = guide[0].entryReqs || {};
      var inner = activeBuild.inner || {};
      if ((req.etaLv && spec.etaLevel < req.etaLv) || (req.runeLv && spec.runeLevel < req.runeLv)
          || (req.coreSum && Number(inner.coreSum || 0) < req.coreSum)) return "입장 조건 부족";
      if ((req.reqQuests || []).some(function (id) { return !achieved.has(id); })) return "선행 확인 필요";
    }
    if (global.TWRoutine && global.TWRoutine.ROUTINE_META[q.id]) {
      var meta = global.TWRoutine.ROUTINE_META[q.id];
      var routine = global.TWState.getRoutineState(profile);
      var done = meta.trackType === "daily" ? ((routine.dailyDays[q.id] || []).indexOf(global.TWState.getKstWeekdayIndex()) >= 0 ? 1 : 0)
        : (routine.weeklyCounts[q.id] || 0);
      return meta.trackType === "daily" ? "오늘 기록 " + done + "/1회 · 입장 조건은 공략에서 확인"
        : "주간 기록 " + done + "/" + meta.weeklyMax + "회 · 입장 조건은 공략에서 확인";
    }
    return "입장 조건은 공략에서 확인";
  }

  function sourcesHtml(entry) {
    return '<section id="ic-sources"><h3>획득처</h3>' +
      (entry.sources.length ? '<ul class="ic-lines">' + entry.sources.map(function (s) {
        var q = catalog.quest(s.questId);
        var validAction = s.action && (s.action.type !== "quest" || catalog.quest(s.action.target));
        return "<li><strong>" + esc(s.kind + " · " + s.name) + "</strong>" +
          '<small>' + esc([s.location, s.detail, s.evidence, s.patchDate && "적용 " + s.patchDate, s.date && "문서 확인 " + s.date].filter(Boolean).join(" · ")) + "</small>" +
          (q ? '<small>' + esc(evaluateSource(s)) + '</small>' : "") +
          (q && q.startWarp ? '<small>' + esc(q.startWarp) + '</small>' : "") +
          (s.dropGrade || s.dropAction ? '<small>' + esc([
            { jackpot: "고가 보상", steady: "꾸준한 수급", essential: "육성 필수" }[s.dropGrade],
            s.dropAction, s.dropNote
          ].filter(Boolean).join(" · ")) + '</small>' : "") +
          (s.dropMarketId && catalog.marketDrops(s.dropMarketId).length ?
            reference("관련 시세", "market", s.dropMarketId) : "") +
          (q ? reference("선행 및 이동", "quest", q.id) : "") +
          (validAction ? reference(s.action.label || "관련 공략", s.action.type, s.action.target) : "") +
          (s.route ? reference("계산기", "route", s.route) : "") +
          (s.input ? itemLink(s.input, "교환 재화 · " + s.input) : "") +
          (s.monsterIds || []).map(function (id) {
            var monster = catalog.get("monster:" + id);
            return monster ? entryLink(monster.id, monster.name) : "";
          }).join(" ") +
          (s.npc ? '<button type="button" class="link-btn" data-item-entry="' + esc("npc:" + catalog.key(s.npc)) + '">' + esc(s.npc) + '</button>' : "") +
          (s.url && /^https:\/\//.test(s.url) ? ' <a href="' + esc(s.url) + '" target="_blank" rel="noopener noreferrer">원문</a>' : "") +
          "</li>";
      }).join("") + "</ul>" : '<p>등록된 획득처가 없습니다.</p>') + "</section>";
  }

  function targetLink(target) {
    return target.kind === "quest" ? reference("퀘스트", "quest", target.quest.id)
      : target.kind === "recipe" ? reference("제작 계산기", "recipe", target.id)
      : reference("성장 계산기", "route", target.route);
  }

  function useRow(use) {
    var target = use.target;
    var q = target.quest;
    var reqs = q ? (q.requires || []).map(function (id) { return catalog.quest(id); }).filter(Boolean) : [];
    var selected = Boolean(plan.goals[target.id]);
    var done = q && (profile.completedIds.indexOf(q.id) >= 0 || profile.achievedIds.indexOf(q.id) >= 0);
    var metadata = q ? [q.minLevel ? "Lv." + q.minLevel + "+" : "", q.npc, q.startLocation,
      reqs.length ? "선행 " + reqs.map(function (r) { return r.name; }).join(" · ") : ""
    ].filter(Boolean).join(" · ") : (target.fromName ? "시작 장비 " + target.fromName : "");
    var src = q && (q.source || {});
    return '<li><strong>' + esc(target.name) + '</strong> · ' + esc(typeof use.quantity === "number" ? count(use.quantity) : use.quantity || "수량 미확인") +
      (done ? " · 완료" : "") + (metadata ? "<small>" + esc(metadata) + "</small>" : "") +
      "<small>" + (q ? "저장소 퀘스트 데이터" : "저장소 계산기") +
      (src && src.url && /^https:\/\//.test(src.url) ? ' · <a href="' + esc(src.url) + '" target="_blank" rel="noopener noreferrer">공략 출처</a>' : "") +
      " · 최종 실측일 미확인</small>" + targetLink(target) +
      (done ? "" : button(selected ? "목표 제거" : "목표 추가", "goal", target.id, ' aria-pressed="' + selected + '"')) + "</li>";
  }

  function referenceDetail(entry) {
    var original = entry.original;
    var d = original.data;
    if (original.type === "npc") return '<h3>상점 · 교환 자료</h3><ul class="ic-lines">' + d.map(function (offer) {
      return "<li>" + itemLink(offer.entry.name) +
        "<small>" + esc([offer.source.location, offer.source.detail || offer.source.name].filter(Boolean).join(" · ")) + "</small>" +
        (offer.source.input ? itemLink(offer.source.input) : "") +
        (offer.source.url && /^https:\/\//.test(offer.source.url) ? ' <a href="' + esc(offer.source.url) + '" target="_blank" rel="noopener noreferrer">원문</a>' : "") + "</li>";
    }).join("") + "</ul>";
    if (original.type === "gear") return reference("장비 상세 · 장착 · 비교", "gear", d.id);
    if (original.type === "ability") return "<p>" + esc([d.slot, d.group, (d.baseEffects || []).join(" · ")].filter(Boolean).join(" · ")) +
      "</p><p>" + esc((d.addEffects || []).join(" · ")) + "</p>" + reference("어빌리티 DB", "route", "db-ability");
    if (original.type === "option") return "<p>" + esc([d.slot, d.grade, d.level, d.text].filter(Boolean).join(" · ")) +
      "</p>" + reference("부가옵션 DB", "route", "db-options");
    if (original.type === "skill") return "<p>" + esc(original.character.charName + " · " + (d.description || "")) +
      "</p>" + reference("스킬 계수표", "skill", entry.id);
    return "<p>" + esc([d.difficulty, d.gimmickOneLiner].filter(Boolean).join(" · ")) + "</p>" +
      (d.bossGuideId ? reference("공략 열기", "boss", d.bossGuideId) : "") +
      (catalog.quest(d.questId) ? reference("선행 퀘스트", "quest", d.questId) : "") +
      lootLinks("이 개체와 직접 연결된 획득처", Array.from(entry.directDrops || [])) +
      lootLinks("관련 공략에 등록된 보상", entry.drops || []);
  }

  function lootLinks(title, ids) {
    if (!ids.length) return "";
    return "<h3>" + title + '</h3><ul class="ic-lines">' + ids.map(function (id) {
      var item = catalog.get(id);
      return item ? "<li>" + entryLink(id, item.name) + "</li>" : "";
    }).join("") + "</ul>";
  }

  function allocationHtml(entry, row) {
    if (!plan.group) return "";
    if (!planner.shareable(entry)) return "<p><small>룬 창고 배분 대상에서 제외된 항목입니다.</small></p>";
    var info = allocations.get(entry.id);
    var assigned = info && Array.from(info.assigned.entries()).map(function (pair) {
      var recipient = global.TWState.getProfiles().find(function (p) { return p.id === pair[0]; });
      return (recipient ? recipient.name : "캐릭터") + " " + count(pair[1]);
    });
    var request = (plan.allocations || {})[entry.id];
    return '<section><h3>룬 창고 배분 · ' + esc(plan.group) + '</h3><p>공유 재고 ' + count(info && info.total) +
      ' · 미배정 ' + count(info && info.available) + '</p>' +
      (assigned && assigned.length ? "<p>" + esc(assigned.join(" · ")) + "</p>" : "") +
      '<small>부족량과 창고 잔량 범위에서 캐릭터 목록 순서대로 배분합니다. 개인 보유량을 0개 이상 입력해야 배분을 계산할 수 있습니다.</small>' +
      (row || request ? '<form class="ic-actions" data-ic-form="allocation"><input type="hidden" name="id" value="' + esc(entry.id) +
        '"><label>이 캐릭터의 배분 요청 수량<input type="number" name="request" min="0" max="1000000000" step="1" value="' + (request || 0) +
        '" required></label><button type="submit" class="btn btn-sm">배분 요청 저장</button></form>' : "") + "</section>";
  }

  function exchangesHtml(entry) {
    return entry.exchanges.length ? '<section><h3>교환 사용처</h3><ul class="ic-lines">' + entry.exchanges.map(function (link) {
      var result = catalog.get(link.output);
      return "<li>" + entryLink(result.id, result.name) + "<small>" +
        esc([link.source.npc, link.source.location, link.source.detail].filter(Boolean).join(" · ")) + "</small></li>";
    }).join("") + "</ul></section>" : "";
  }

  function historyHtml(entry) {
    var changes = (plan.history || []).filter(function (change) { return change.id === entry.id; }).slice(-10).reverse();
    var locations = { bag: "인벤토리", storage: "개인 창고", shared: "룬 창고" };
    return changes.length ? '<details><summary>보유량 변경 기록</summary><ul class="ic-lines">' + changes.map(function (change) {
      return "<li>" + esc(change.date.slice(0, 10) + " · " + locations[change.location] + " · " + count(change.quantity, entry.unit)) + "</li>";
    }).join("") + "</ul></details>" : "";
  }

  var openTooltipId = "";

  function detail(entry) {
    if (!entry) return '<p class="items-empty">목록에서 아이템을 선택하세요.</p>';
    var view = global.TWItemDetail;
    var row = rows.get(entry.id);
    var unit = quote(entry, row);
    var result = assess(entry, row, unit, true);
    var r = result.record || {};
    var heading = '<header class="ic-head ic-detail-head">' + iconHtml(entry) + '<div class="ic-detail-title"><h2>' + esc(entry.name) +
      '</h2><div class="ic-actions">' + view.badge(entry.category, "plan") + view.verificationBadge(entry) +
      (entry.iconMatch === "shared" ? '<small>계열 대표 아이콘</small>' : "") + '</div></div>' +
      '<div class="ic-actions">' + (isReference(entry) ? "" :
        button(r.favorite ? "즐겨찾기 해제" : "즐겨찾기", "favorite", entry.id, ' aria-pressed="' + Boolean(r.favorite) + '"') +
        button(r.locked ? "보호 잠금 해제" : "보호 잠금", "lock", entry.id, ' aria-pressed="' + Boolean(r.locked) + '"')) +
      button("상세 닫기", "close", "") + '</div></header>';
    if (isReference(entry)) return heading + referenceDetail(entry) + view.trust(entry);
    var m = entry.market;
    var trades = m && global.TWMarket && global.TWMarket.getRecordedTrades ? global.TWMarket.getRecordedTrades(m.id) : [];
    var shared = selectedStock();
    var usage = entry.uses.filter(function (u) { return u.target.kind !== "growth"; });
    var growth = entry.uses.filter(function (u) { return u.target.kind === "growth"; });
    return heading + view.boxTiming(entry) + view.decision(entry, result, count, seed) +
      view.statuses(entry, openTooltipId === entry.id) + view.conditions(entry) +
      '<section><h3>사용처</h3>' + (usage.length ? '<ul class="ic-lines">' + usage.map(useRow).join("") + "</ul>" : "") +
      (growth.length ? '<details><summary>에타 레벨별 사용처 ' + growth.length + '단계</summary><ul class="ic-lines">' + growth.map(useRow).join("") + "</ul></details>" : "") +
      (!entry.uses.length ? "<p>등록된 사용처가 없습니다.</p>" : "") + "</section>" + exchangesHtml(entry) + sourcesHtml(entry) +
      (entry.original ? '<section><h3>관련 DB</h3>' + referenceDetail(entry) + "</section>" : "") + allocationHtml(entry, row) +
      '<form data-ic-form="stock" class="ic-stock"><h3>보유량 수정</h3><small>직접 입력 · 공란은 미입력입니다.</small><div class="ic-fields">' +
      '<label>캐릭터 인벤토리<input class="input" name="bag" type="number" min="0" max="1000000000" step="1" value="' + esc(r.bag) + '"></label>' +
      '<label>개인 창고<input class="input" name="storage" type="number" min="0" max="1000000000" step="1" value="' + esc(r.storage) + '"></label>' +
      (plan.group && planner.shareable(entry) ? '<label>룬 창고 · ' + esc(plan.group) + '<input class="input" name="shared" type="number" min="0" max="1000000000" step="1" value="' + esc(shared && shared[entry.id]) + '"></label>' : "") +
      '<label>만료일<input name="expires" type="date" value="' + esc(r.expires) + '"></label>' +
      '<label>메모<input name="note" maxlength="160" value="' + esc(r.note) + '"></label></div>' +
      '<input type="hidden" name="id" value="' + esc(entry.id) + '"><button class="btn btn-sm btn-primary" type="submit">기록 저장</button>' +
      (r.updatedAt ? ' <small>수정 ' + esc(r.updatedAt.slice(0, 10)) + '</small>' : "") + '</form>' + historyHtml(entry) +
      '<section><h3>시세</h3>' + (unit ? '<p>1개당 ' + seed(unit.man) + " · " + esc(unit.label) + "</p>" : "<p>단가 미확인</p>") +
      '<p>예상 구매비 ' + seed(result.cost) + '</p>' +
      (row ? '<small>포함 목표 ' + esc(Array.from(new Set(row.uses)).join(" · ")) + '</small>' : "") +
      (m ? '<small>등록 단위 ' + esc(m.unit) + ' · 기준일 ' + esc(entry.marketDate || "미확인") +
        ' · 기준 범위 ' + seed(Number.isFinite(m.minEok) ? m.minEok * 10000 : null) + " ~ " +
        seed(Number.isFinite(m.maxEok) ? m.maxEok * 10000 : null) + '</small><div class="ic-actions">' +
        reference("기준 시세 및 가격 수정", "market", m.id) + reference("실거래 장부", "ledger", m.id) + "</div>" +
        (trades.length ? '<ul class="ic-lines">' + trades.map(function (t) {
          return "<li>" + esc([t.date, t.server || "서버 미기록", t.tradeType === "buy" ? "구매" : "판매", seed(t.priceEok * 10000)].join(" · ")) + "</li>";
        }).join("") + "</ul>" : "<small>해당 품목의 장부 기록이 없습니다.</small>") : "") + "</section>" + view.trust(entry);
  }

  function matchesFilter(entry) {
    var record = plan.inventory[entry.id];
    var row = rows.get(entry.id);
    var facts = entry.facts || {};
    var trade = planner.effectiveTrade(entry);
    switch (ui.filter) {
      case "stock": return Boolean(record && (record.bag != null || record.storage != null));
      case "favorite": return Boolean(record && record.favorite);
      case "need": return Boolean(row);
      case "missing": return (assess(entry, row).missing || 0) > 0;
      case "source": return entry.sources.length > 0;
      case "trade": return trade.playerTrade === true || trade.market === true;
      case "storage": return trade.personalStorage === true || trade.accountStorage === true;
      case "reacquire": return facts.reacquirable === true;
      case "unverified": return !facts.lastVerifiedAt;
      default: return true;
    }
  }

  function rowHtml(entry) {
    var view = global.TWItemDetail;
    var trade = planner.effectiveTrade(entry);
    var result = !isReference(entry) && assess(entry, rows.get(entry.id));
    var canTrade = trade.playerTrade === true || trade.market === true ? true :
      trade.playerTrade === "conditional" || trade.market === "conditional" ? "conditional" :
        trade.playerTrade === false && trade.market === false ? false : null;
    var label = entry.name + (entry.original && entry.original.character ? " · " + entry.original.character.charName : "");
    return '<li><button class="ic-row" type="button" data-ic="select" data-id="' + esc(entry.id) + '" aria-pressed="' +
      (entry.id === ui.selected) + '">' + iconHtml(entry) + '<span class="ic-row-main"><strong>' + esc(label) + '</strong>' +
      (result ? '<span class="ic-row-badges">' + view.actionBadge(result) + view.capabilityBadge("거래", canTrade) +
        view.capabilityBadge("룬 창고", trade.accountStorage) + '</span>' : "") +
      '</span><span class="ic-row-meta">' + esc(entry.category) +
      (result ? '<small>보유 ' + esc(count(result.have, entry.unit)) +
        (result.need || result.uncertain ? '<br>부족 ' + esc(result.missing == null ? "계산 대기" : count(result.missing, entry.unit)) : "") +
        '</small>' : "") + '</span></button></li>';
  }

  function renderBrowse(keepSelection) {
    var stock = selectedStock();
    var inventory = global.TWItemInventory;
    var entries = catalog.search(ui.query, ui.category).map(function (r) { return r.entry; }).filter(function (entry) {
      if (!inScope(entry) || !matchesFilter(entry)) return false;
      if (ui.mode === "inventory" && !ui.query && !ui.category && !plan.inventory[entry.id] && !(stock && stock[entry.id] != null)) return false;
      return inventory.matches(entry, ui.chips, rows.get(entry.id), stock && stock[entry.id], assess);
    });
    var selected = entries.find(function (entry) { return entry.id === ui.selected; });
    if (!selected && keepSelection === true) selected = catalog.get(ui.selected);
    if (!selected) ui.selected = "";
    if (ui.order === "recent") entries.sort(function (a, b) {
      return String((b.facts || {}).lastVerifiedAt || "").localeCompare((a.facts || {}).lastVerifiedAt || "");
    });
    if (ui.order === "favorite") entries.sort(function (a, b) {
      return Number(Boolean((plan.inventory[b.id] || {}).favorite)) - Number(Boolean((plan.inventory[a.id] || {}).favorite));
    });
    if (ui.order === "need" || ui.order === "missing") entries.sort(function (a, b) {
      function value(entry) {
        var row = rows.get(entry.id);
        return ui.order === "need" ? (row && row.need || 0) : (assess(entry, row).missing || 0);
      }
      return value(b) - value(a);
    });
    var start = ui.page * 35;
    if (start >= entries.length && ui.page) { ui.page = 0; start = 0; }
    root.querySelector(".ic-results").innerHTML = '<p>' + entries.length + '건</p><ul class="ic-list">' +
      entries.slice(start, start + 35).map(rowHtml).join("") + "</ul>" + '<div class="ic-actions">' +
      (ui.page ? button("이전", "page", -1) : "") + (start + 35 < entries.length ? button("다음", "page", 1) : "") + "</div>";
    root.querySelector(".ic-detail").innerHTML = selected || entries.length ? detail(selected) : inventory.empty(button);
    var layout = root.querySelector(".ic-layout");
    layout.classList.toggle("ic-detail-open", Boolean(selected));
    layout.classList.toggle("ic-no-results", !entries.length && !selected);
  }

  function goalSummary() {
    var known = 0, unpriced = 0, uncounted = 0;
    rows.forEach(function (row) {
      var result = assess(row.entry, row, quote(row.entry, row));
      if (result.cost != null) known += result.cost;
      else if (result.missing == null) uncounted++;
      else unpriced++;
    });
    var amount = known || (!uncounted && !unpriced) ? seed(known) : "미확인";
    return "재료 " + rows.size + "종 · 확인된 구매 비용 " + amount +
      (uncounted ? " · 부족량 미확인 " + uncounted + "종" : "") + (unpriced ? " · 단가 미확인 " + unpriced + "종" : "");
  }

  function innerGoalHtml() {
    if (!plan.innerGoal) return "";
    var goal = plan.innerGoal;
    var done = plan.completed["inner:calculator"];
    return "<li><strong>내실 계산기 계획" + (done ? " · 완료" : "") + "</strong><small>" +
      esc(goal.labels.join(" · ")) + "</small><small>직접 소모 시드 " + seed(goal.directSeedMan) +
      " · ELSO " + goal.elso.toLocaleString("ko-KR") + " · 저장 " + esc(goal.savedAt.slice(0, 10)) + "</small>" +
      reference("내실 계산기", "route", "calc-inner") + button(done ? "완료 취소" : "완료 표시", "complete", "inner:calculator") +
      button("내실 목표 제거", "remove-inner", "") + "</li>";
  }

  function renderPlans() {
    var preview = recipePreview && catalog.target(recipePreview);
    return (preview ? '<section><h3>' + esc(preview.name) + ' 부족 재료</h3><p>개인 보유 기준</p>' +
      adviceLink("목표 장비 등록", "add-plan", preview.id) + '</section>' : "") +
      '<section><h3>목표 추가</h3><form class="ic-actions" data-ic-form="goal"><label>퀘스트 · 제작 · 에타<select name="target">' +
      catalog.targets().map(function (t) { return '<option value="' + esc(t.id) + '">' + esc(t.name + (t.part && /__isolet/.test(t.part) ? " · 이솔렛" : "")) + "</option>"; }).join("") +
      '</select></label><label>제작 수량<input type="number" name="copies" min="1" max="999" value="1"></label><button class="btn btn-primary" type="submit">목표 저장</button></form></section>' +
      '<section><h3>저장 목표</h3><ul class="ic-lines">' + innerGoalHtml() + Object.keys(plan.goals).map(function (id) {
        var t = catalog.target(id);
        if (!t) return "<li>현재 데이터에 없는 목표 " + button("제거", "goal", id) + "</li>";
        var done = t.kind === "quest" ? profile.completedIds.indexOf(t.quest.id) >= 0 : plan.completed[id];
        return '<li><strong>' + esc(t.name) + '</strong>' + (t.kind === "recipe" ? " × " + plan.goals[id] : "") +
          (done ? " · 완료" : "") + " " + targetLink(t) +
          (t.kind === "quest" ? "" : button(done ? "완료 취소" : "완료 표시", "complete", t.id)) + button("목표 제거", "goal", t.id) + "</li>";
      }).join("") + '</ul></section><section><h3>남은 재료</h3><p>' + esc(goalSummary()) + '</p>' +
      '<p><small>부족량에 룬 창고 배정분을 반영합니다. 실제 사용 후 개인 보유량과 공유 재고를 갱신하세요.</small></p>' +
      '<div class="ic-table"><table><thead><tr><th>재료</th><th>필요</th><th>보유</th><th>룬 배정</th><th>부족</th><th>구매비</th></tr></thead><tbody>' +
      Array.from(rows.values()).map(function (row) {
        var r = assess(row.entry, row, quote(row.entry, row));
        return "<tr><td>" + itemLink(row.entry.name) + "</td><td>" + count(r.need, row.entry.unit) + (row.estimated ? " (기대)" : "") + (r.uncertain ? " + 미확인" : "") +
          "</td><td>" + count(r.have, row.entry.unit) + "</td><td>" + count(r.shared) + "</td><td>" + (r.missing === null ? "미확인" : count(r.missing, row.entry.unit)) + "</td><td>" + seed(r.cost) + "</td></tr>";
      }).join("") + "</tbody></table></div></section>";
  }

  function option(value, label, selected) {
    return '<option value="' + esc(value) + '"' + (value === selected ? " selected" : "") + ">" + esc(label) + "</option>";
  }

  function bulkHtml() {
    return '<section class="ic-bulk" id="ic-bulk" aria-labelledby="ic-bulk-title" hidden><div class="ic-head">' +
      '<h2 id="ic-bulk-title">보유량 일괄 등록</h2>' + button("닫기", "bulk-toggle", "") + '</div><form data-ic-form="bulk">' +
      '<p>한 줄에 아이템 이름과 수량을 입력하세요. 스프레드시트 두 열 또는 CSV를 붙여넣을 수 있습니다.</p>' +
      '<label>보관 위치<select name="location"><option value="bag">캐릭터 인벤토리</option><option value="storage">개인 창고</option>' +
      (plan.group ? '<option value="shared">룬 창고 · ' + esc(plan.group) + '</option>' : "") +
      '</select></label><label>아이템 이름과 수량<textarea name="items" rows="4" maxlength="60000" required placeholder="융합된 기운,3"></textarea></label>' +
      '<div class="ic-actions"><button type="submit" name="operation" value="preview" class="btn btn-sm">미리보기</button>' +
      '<button type="submit" name="operation" value="apply" class="btn btn-sm btn-primary" disabled>수량 적용</button></div>' +
      '<div class="ic-bulk-result" aria-live="polite"></div></form></section>';
  }

  function ensureShared() {
    var state = global.TWState.getState();
    if (!state.itemShared) state.itemShared = Object.create(null);
    if (!state.itemShared[plan.group]) state.itemShared[plan.group] = Object.create(null);
    return state.itemShared[plan.group];
  }

  function showBulkPreview(form, result, message) {
    var out = form.querySelector(".ic-bulk-result");
    out.innerHTML = (message ? "<p>" + esc(message) + "</p>" : "") +
      (result.errors.length ? '<ul>' + result.errors.map(function (error) {
        return "<li>" + esc(error) + "</li>";
      }).join("") + "</ul>" : "") +
      (result.rows.length ? '<div class="ic-table"><table><thead><tr><th>아이템</th><th>기존</th><th>적용 후</th></tr></thead><tbody>' +
        result.rows.map(function (row) {
          var item = catalog.get(row.id);
          return "<tr><td>" + esc(row.label) + "</td><td>" + count(row.before, item.unit) + "</td><td>" +
            count(row.quantity, item.unit) + "</td></tr>";
        }).join("") + "</tbody></table></div>" : "");
    form.querySelector('[value="apply"]').disabled = Boolean(result.errors.length || !result.rows.length);
  }

  function handleBulk(form, values, apply) {
    sync();
    var location = values.get("location");
    var text = values.get("items");
    var current = planner.previewBulk(text, catalog, profile, selectedStock(), location);
    var fingerprint = JSON.stringify([profile.id, plan.group, location, text, current]);
    if (!apply || current.errors.length || bulkPreview !== fingerprint) {
      var warning = apply ? "입력 또는 보유량이 바뀌었습니다. 미리보기를 확인하고 적용하세요." : "";
      showBulkPreview(form, current, warning);
      bulkPreview = fingerprint;
      return;
    }
    if (planner.applyBulk(current, plan, location === "shared" ? ensureShared() : null, location, new Date().toISOString())) {
      global.TWState.save();
      bulkPreview = null;
      form.reset();
      form.querySelector('[value="apply"]').disabled = true;
      form.querySelector(".ic-bulk-result").textContent = current.rows.length + "건의 보유량을 저장했습니다.";
      sync();
      renderBrowse();
    }
  }

  var cosmeticGroups = { avatar: "아바타", ext_weapon: "무기 외형", hair: "헤어", ext_costume: "변신 아바타" };
  var cosmetics = { query: "", group: "", page: 0, load: "" };

  function cosmeticResults() {
    var container = root.querySelector(".ic-cos-results");
    if (!container) return;
    if (cosmetics.load !== "ready") {
      container.innerHTML = cosmetics.load === "error" ?
        '<p>외형 데이터를 불러오지 못했습니다.</p>' + button("다시 불러오기", "cos-retry", "") :
        '<p role="status">외형 데이터를 불러오는 중입니다.</p>';
      return;
    }
    var db = global.TWItems;
    var query = catalog.key(cosmetics.query);
    var matches = [];
    Object.keys(cosmeticGroups).forEach(function (key) {
      if (cosmetics.group && cosmetics.group !== key) return;
      db.cosmeticRows(key).forEach(function (row) {
        var terms = [row.name, row.source, row.slot, row.weaponType, row.kind].concat(row.characters || []);
        if (!query || catalog.key(terms.join(" ")).indexOf(query) !== -1) matches.push({ key: key, row: row });
      });
    });
    var pageSize = 36;
    var pages = Math.max(1, Math.ceil(matches.length / pageSize));
    cosmetics.page = Math.min(Math.max(cosmetics.page, 0), pages - 1);
    var cards = matches.slice(cosmetics.page * pageSize, (cosmetics.page + 1) * pageSize);
    container.innerHTML = '<p role="status">' + matches.length.toLocaleString("ko-KR") + '건 · ' +
      (cosmetics.page + 1) + " / " + pages + " 페이지</p><ul class=\"ic-cos-grid\">" + cards.map(function (card) {
        var row = card.row;
        var id = card.key + "|" + row.id;
        var src = db.cosmeticIconUrl(row.icon);
        return '<li><button type="button" class="ic-cos-card" data-ic="cos-detail" data-id="' + esc(id) + '">' +
          global.TWItemDetail.iconHtml({ iconShape: "armor", category: "외형" }, src) +
          '<strong>' + esc(row.name) + '</strong><small>' + esc(cosmeticGroups[card.key]) + '</small></button>' +
          button("시뮬레이터 착용", "cos-equip", id, ' aria-label="' + esc(row.name + " 시뮬레이터 착용") + '"') + '</li>';
      }).join("") + "</ul>" + (matches.length ? '<div class="ic-actions">' +
        button("이전", "cos-page", "-1", cosmetics.page === 0 ? " disabled" : "") +
        button("다음", "cos-page", "1", cosmetics.page + 1 >= pages ? " disabled" : "") + "</div>" : "");
  }

  function loadCosmetics() {
    if (cosmetics.load === "loading" || cosmetics.load === "ready") return;
    cosmetics.load = "loading";
    cosmeticResults();
    if (!global.TWItems) {
      cosmetics.load = "error";
      cosmeticResults();
      return;
    }
    Promise.resolve(global.TWItems.ensureCosmeticsLoaded()).then(function (ok) {
      cosmetics.load = ok ? "ready" : "error";
      cosmeticResults();
    });
  }

  function cosmeticBrowse() {
    return '<label class="ic-search">외형 검색<input type="search" data-ic-control="cos-query" value="' +
      esc(cosmetics.query) + '" placeholder="이름 · 획득처 · 착용 캐릭터"></label>' +
      '<div class="ic-controls"><label>외형 분류<select data-ic-control="cos-group">' +
      option("", "전체", cosmetics.group) + Object.keys(cosmeticGroups).map(function (key) {
        return option(key, cosmeticGroups[key], cosmetics.group);
      }).join("") + '</select></label></div><section class="ic-cos-results" aria-label="외형 검색 결과"></section>';
  }

  function render() {
    if (!root || root.closest("[hidden]")) return;
    sync();
    if (ui.mode === "plans" && recipePreview) {
      var chosen = Object.create(null);
      chosen[recipePreview] = 1;
      rows = planner.requirements(profile, catalog, chosen);
    }
    bulkPreview = null;
    var labels = { catalog: "아이템 백과사전", inventory: "보유 아이템 · 창고", plans: "목표 재료" };
    var inventory = global.TWItemInventory;
    var isCosmetics = ui.mode === "catalog" && ui.scope === "cosmetics";
    var counts = ui.mode === "catalog" ? catalog.search("").reduce(function (total, result) {
      total[isReference(result.entry) ? 1 : 0]++;
      return total;
    }, [0, 0]) : null;
    var cosmeticCount = catalog.cosmeticTotal().toLocaleString("ko-KR");
    var summary = counts ? "실전 아이템 " + counts[0].toLocaleString("ko-KR") + "건 · 외형 " + cosmeticCount +
      "건 · 스킬/부옵/몬스터/NPC " + counts[1].toLocaleString("ko-KR") + "건" : profile.name;
    root.innerHTML = '<div class="ic-head ic-page-head"><div><h1>' + labels[ui.mode] + "</h1><small>" + esc(summary) + '</small></div>' +
      (ui.mode === "inventory" ? button("+ 일괄 등록", "bulk-toggle", "", ' aria-controls="ic-bulk" aria-expanded="false"') : "") + '</div>' +
      '<nav class="ic-actions" aria-label="아이템 관리">' + Object.keys(labels).map(function (mode) {
        return button(labels[mode], "mode", mode, ui.mode === mode ? ' aria-current="page"' : "");
      }).join("") + '</nav><div class="sr-only" role="status" id="ic-message"></div>' +
      (ui.mode === "plans" ? renderPlans() :
        (ui.mode === "inventory" ? inventory.groupBar(plan.group, esc) + bulkHtml() :
          '<nav class="ic-actions ic-scopes" aria-label="백과사전 범위">' +
          button("전체 아이템", "scope", "items", ' aria-pressed="' + (ui.scope === "items") + '"') +
          button("스킬 · 부가옵션 · 몬스터 · NPC", "scope", "references", ' aria-pressed="' + (ui.scope === "references") + '"') +
          button("외형 도감 (" + cosmeticCount + ")", "scope", "cosmetics", ' aria-pressed="' + isCosmetics + '"') + '</nav>') +
        (isCosmetics ? cosmeticBrowse() : '<label class="ic-search">아이템 검색<input type="search" data-ic-control="query" value="' + esc(ui.query) +
        '" placeholder="이름 · 초성 · 획득처 · 사용처"></label>' + inventory.chips(ui.chips, button) +
        '<div class="ic-controls"><label>분류<select data-ic-control="category">' +
        option("", "전체", ui.category) + Array.from(new Set(catalog.search("").filter(function (r) { return inScope(r.entry); }).map(function (r) { return r.entry.category; }))).sort().map(function (c) {
          return option(c, c, ui.category);
        }).join("") + '</select></label><label>필터<select data-ic-control="filter">' +
        [["","전체"],["source","획득처 있음"],["trade","거래 가능"],["storage","창고 이동 가능"],["reacquire","재획득 가능"],["stock","보유 기록"],["need","목표 재료"],["missing","부족 재료"],["favorite","즐겨찾기"],["unverified","속성 확인 필요"]].map(function (f) {
          return option(f[0], f[1], ui.filter);
        }).join("") + '</select></label><label>정렬<select data-ic-control="order">' +
        option("", "검색 관련도 · 이름순", ui.order) + option("need", "필요 수량순", ui.order) +
        option("missing", "부족 수량순", ui.order) + option("recent", "최근 확인순", ui.order) + option("favorite", "즐겨찾기 우선", ui.order) + '</select></label></div>' +
        '<div class="ic-layout"><aside class="ic-results" aria-label="검색 결과"></aside><article class="ic-detail" aria-label="아이템 상세"></article></div>'));
    if (isCosmetics) {
      cosmeticResults();
      loadCosmetics();
    } else if (ui.mode !== "plans") renderBrowse();
  }

  function clearFilters() {
    ui.category = "";
    ui.filter = "";
    ui.chips = [];
    ui.page = 0;
  }

  function setMode(mode) {
    if (mode === ui.mode) return;
    ui.selected = "";
    ui.mode = mode;
    clearFilters();
  }

  function open(id, mode, preview) {
    recipePreview = preview || "";
    var entry = id && catalog.get(id);
    if (id && !entry) return false;
    setMode(mode || "catalog");
    if (entry) {
      ui.query = "";
      clearFilters();
      ui.scope = isReference(entry) ? "references" : "items";
      ui.selected = id;
    }
    navigate("route", { catalog: "db-encyclopedia", inventory: "build-inventory", plans: "build-item-plans" }[ui.mode]);
    if (id) focusDetail();
    return true;
  }

  function toggleBulk() {
    if (ui.mode !== "inventory") open("", "inventory");
    var drawer = root.querySelector("#ic-bulk");
    var trigger = root.querySelector('.ic-page-head [data-ic="bulk-toggle"]');
    if (!drawer || !trigger) return;
    drawer.hidden = !drawer.hidden;
    trigger.setAttribute("aria-expanded", String(!drawer.hidden));
    (drawer.hidden ? trigger : drawer.querySelector("textarea")).focus();
  }

  function focusDetail() {
    var first = root.querySelector(".ic-detail [data-ic=close]");
    if (first) first.focus({ preventScroll: true });
    if (global.matchMedia && global.matchMedia("(max-width: 760px)").matches) {
      var detailNode = root.querySelector(".ic-detail");
      if (detailNode) detailNode.scrollIntoView({ block: "start" });
    }
  }

  function closeDetail() {
    var id = ui.selected;
    if (!id || ui.mode === "plans") return false;
    ui.selected = "";
    renderBrowse();
    var selected = Array.from(root.querySelectorAll("[data-ic=select]")).find(function (el) { return el.dataset.id === id; });
    (selected || root.querySelector("[data-ic-control=query]")).focus();
    return true;
  }

  function stash(entry) {
    if (!plan.inventory[entry]) plan.inventory[entry] = {};
    return plan.inventory[entry];
  }

  function updateRegion(command, id) {
    if (command !== "tooltip") global.TWState.save();
    sync();
    if (ui.mode === "plans") render();
    else renderBrowse(command === "tooltip");
    var focused = Array.from(root.querySelectorAll("[data-ic], [data-ic-form] button[type=submit]")).find(function (el) {
      return command === "stock" || command === "allocation" ? el.closest('[data-ic-form="' + command + '"]') && el.type === "submit"
        : el.dataset.ic === command && el.dataset.id === id;
    });
    if (focused) focused.focus({ preventScroll: true });
    root.querySelector("#ic-message").textContent = "저장했습니다.";
  }

  function handleClick(event) {
    var b = event.target.closest("[data-ic]");
    if (!b) return;
    var action = b.dataset.ic;
    var id = b.dataset.id;
    if (action === "mode") { open("", id); return; }
    if (action === "bulk-toggle") { toggleBulk(); return; }
    if (action === "scope") {
      ui.scope = id;
      ui.selected = "";
      clearFilters();
      render();
      root.querySelector('[data-ic="scope"][aria-pressed="true"]').focus();
      return;
    }
    if (action === "cos-retry") { loadCosmetics(); return; }
    if (action === "cos-page") {
      cosmetics.page += Number(id);
      cosmeticResults();
      var firstCard = root.querySelector('[data-ic="cos-detail"]');
      if (firstCard) firstCard.focus();
      return;
    }
    if (action === "cos-detail" || action === "cos-equip") {
      var parts = id.split("|");
      if (action === "cos-detail") global.TWItems.openCosmeticModal(parts[0], parts[1]);
      else global.TWItems.tryCosmetic(parts[0], parts[1]);
      return;
    }
    if (action === "chip") {
      var index = ui.chips.indexOf(id);
      if (index < 0) ui.chips.push(id);
      else ui.chips.splice(index, 1);
      ui.page = 0;
      b.setAttribute("aria-pressed", String(index < 0));
      renderBrowse();
      return;
    }
    if (action === "clear-query" || action === "clear-filters") {
      var field = root.querySelector("[data-ic-control=query]");
      if (action === "clear-query") {
        ui.query = field.value = "";
        ui.page = 0;
      } else {
        clearFilters();
        root.querySelector("[data-ic-control=category]").value = "";
        root.querySelector("[data-ic-control=filter]").value = "";
        Array.prototype.forEach.call(root.querySelectorAll('[data-ic="chip"]'), function (chip) {
          chip.setAttribute("aria-pressed", "false");
        });
      }
      renderBrowse();
      field.focus();
      return;
    }
    if (action === "close") { closeDetail(); return; }
    if (action === "page") {
      ui.page += Number(id);
      renderBrowse();
      var next = root.querySelector(".ic-results [data-ic=select]");
      if (next) next.focus();
      return;
    }
    if (action === "select") { ui.selected = id; renderBrowse(); focusDetail(); return; }
    if (action === "nav") {
      var delimiter = id.indexOf("|");
      navigate(id.slice(0, delimiter), id.slice(delimiter + 1));
      return;
    }
    if (action === "tooltip") {
      var record = id.split(":");
      if (global.TWState.setItemTooltip(ui.selected, record[0], record[1] === "null" ? null : record[1] === "true")) {
        openTooltipId = ui.selected;
        updateRegion(action, id);
      }
      return;
    }
    if (action === "tooltip-copy") {
      var field = b.parentNode.querySelector(".ic-tooltip-json");
      var message = root.querySelector("#ic-message");
      function fallback() {
        field.hidden = false;
        field.focus();
        field.select();
        var copied = false;
        try { copied = document.execCommand && document.execCommand("copy"); } catch (error) { /* Keep the selected text available. */ }
        message.textContent = copied ? "복사했습니다." : "선택된 JSON을 직접 복사하세요.";
      }
      if (global.navigator && global.navigator.clipboard && global.navigator.clipboard.writeText) {
        global.navigator.clipboard.writeText(field.value).then(function () {
          message.textContent = "복사했습니다.";
        }, fallback);
      } else fallback();
      return;
    }
    if (action === "goal") {
      if (plan.goals[id]) { delete plan.goals[id]; delete plan.completed[id]; }
      else if (catalog.target(id)) plan.goals[id] = 1;
    } else if (action === "favorite") {
      stash(id).favorite = !stash(id).favorite;
    } else if (action === "lock") {
      stash(id).locked = !stash(id).locked;
    } else if (action === "remove-inner") {
      plan.innerGoal = null;
      delete plan.completed["inner:calculator"];
    } else if (action === "complete") {
      if (plan.completed[id]) delete plan.completed[id];
      else plan.completed[id] = true;
    } else return;
    updateRegion(action, id);
  }

  function handleSubmit(event) {
    var form = event.target;
    if (!form.dataset.icForm) return;
    event.preventDefault();
    var values = new FormData(form);
    var command = form.dataset.icForm;
    var id = values.get("id");
    if (command === "bulk") {
      handleBulk(form, values, event.submitter && event.submitter.value === "apply");
      return;
    }
    if (command === "group") {
      var group = values.get("group").trim().slice(0, 36);
      if (group !== plan.group) plan.allocations = Object.create(null);
      plan.group = group;
      global.TWState.save();
      render();
      root.querySelector("[name=group]").focus();
      return;
    }
    if (command === "goal") {
      var target = catalog.target(values.get("target"));
      if (!target) return;
      plan.goals[target.id] = target.kind === "recipe" ? Number(values.get("copies")) : 1;
      delete plan.completed[target.id];
    } else if (command === "allocation") {
      var item = catalog.get(id);
      if (!item || !plan.group || !planner.shareable(item)) return;
      if (!plan.allocations) plan.allocations = Object.create(null);
      var request = planner.quantity(Number(values.get("request")));
      if (request === null) return;
      if (request) plan.allocations[id] = request;
      else delete plan.allocations[id];
    } else if (command === "stock") {
      if (!catalog.get(id)) return;
      var record = stash(id);
      ["bag", "storage"].forEach(function (part) {
        var amount = values.get(part) === "" ? null : planner.quantity(Number(values.get(part)));
        if ((record[part] == null ? null : record[part]) !== amount) {
          planner.recordChange(plan, id, part, amount, new Date().toISOString());
        }
        record[part] = amount;
      });
      record.note = values.get("note");
      record.expires = values.get("expires");
      record.updatedAt = new Date().toISOString();
      if (plan.group && values.has("shared") && planner.shareable(catalog.get(id))) {
        var shared = ensureShared();
        var sharedAmount = values.get("shared") === "" ? null : planner.quantity(Number(values.get("shared")));
        if ((shared[id] == null ? null : shared[id]) !== sharedAmount) {
          planner.recordChange(plan, id, "shared", sharedAmount, new Date().toISOString());
        }
        if (sharedAmount === null) delete shared[id];
        else shared[id] = sharedAmount;
      }
    } else return;
    updateRegion(command, id);
  }

  function advisor(text) {
    var intent = /버려|팔아|분해|보관/.test(text) ? "item_keep_or_sell"
      : /시세|가격|구매|얼마/.test(text) ? "item_purchase"
      : /파밍|루트/.test(text) ? "item_farming"
      : /어디서|획득|수급|드랍|교환처/.test(text) ? "item_source"
      : /사용처|어디에|어디서.*사용|어디 쓰|쓰이나/.test(text) ? "item_usage"
      : /부족|모자라|몇 개 필요/.test(text) ? "item_missing"
      : /내 보유|보유량|인벤토리|창고/.test(text) ? "item_inventory"
      : /제작|장바구니/.test(text) ? "item_craft_plan"
      : "item_lookup";
    sync();
    var q = catalog.key(text);
    var match, ambiguous = false;
    catalog.search("").forEach(function (result) {
      var entry = result.entry;
      if (entry.original) return;
      [entry.name].concat(entry.aliases).forEach(function (name) {
        var normalized = catalog.key(name);
        if (normalized.length < 2 || q.indexOf(normalized) < 0) return;
        if (!match || normalized.length > match.length) {
          match = { entry: entry, length: normalized.length };
          ambiguous = false;
        } else if (normalized.length === match.length && match.entry !== entry) ambiguous = true;
      });
    });
    if (!match && !ambiguous && /이\s*아이템|이\s*재료/.test(text)) {
      var selected = catalog.get(ui.selected);
      if (selected && !selected.original) match = { entry: selected };
    }
    var requestedGoal = /재료|제작|부족|만들|필요/.test(text) && catalog.targets().find(function (target) {
      var name = catalog.key(target.name.split(" (")[0]);
      return (target.kind === "recipe" || target.kind === "quest") && name.length >= 3 &&
        (!match || ambiguous || name.length > match.length) && q.indexOf(name) >= 0;
    });
    if (requestedGoal) {
      var chosen = Object.create(null);
      chosen[requestedGoal.id] = 1;
      var materials = Array.from(planner.requirements(profile, catalog, chosen).values());
      var details = materials.slice(0, 8).map(function (material) {
        var amount = planner.assessment(material.entry, profile, material);
        return material.entry.name + " " + count(amount.need, material.entry.unit) +
          " · 부족 " + (amount.missing == null ? "미확인" : count(amount.missing, material.entry.unit));
      });
      return { intent: intent === "item_missing" ? intent : "item_craft_plan", html: "<strong>" + esc(requestedGoal.name) +
        "</strong><p>" + esc(details.join(" / ") || "남은 준비물 없음") + "</p>" +
        adviceLink("장바구니 추가", "add-plan", requestedGoal.id) };
    }
    if (!match || ambiguous) {
      if (!ambiguous && /내 (?:창고|재료)|부족한 재료|목표 재료/.test(text)) {
        return { intent: intent, html: "<p>" + esc(goalSummary()) + "</p>" + adviceLink("목표 재료", "route", "build-item-plans") };
      }
      return null;
    }
    var entry = match.entry;
    if (intent === "item_lookup" && q !== catalog.key(entry.name) && !entry.aliases.some(function (alias) { return catalog.key(alias) === q; }) && !/뭐|정보|아이템|재료/.test(text)) return null;
    var row = rows.get(entry.id);
    var price = quote(entry, row);
    var result = assess(entry, row, price, true);
    var target = entry.uses.find(function (use) { return use.target.kind === "recipe"; }) || entry.uses[0];
    var sources = entry.sources.slice(0, 3).map(function (source) { return source.name; });
    var uses = entry.uses.slice(0, 3).map(function (use) { return use.target.name; });
    var summary = "보유 " + count(result.have) + " · 목표 필요 " + count(result.need) +
      " · 부족 " + (result.missing == null ? "미확인" : count(result.missing, entry.unit));
    var answer = {
      item_source: sources.length ? sources.join(" · ") : "획득처 미확인",
      item_usage: uses.length ? uses.join(" · ") : "사용처 미확인",
      item_farming: sources.length ? sources.join(" · ") + " · 입장 조건은 획득처에서 확인" : "파밍 경로 미확인",
      item_keep_or_sell: [
        result.questSurplus ? "퀘스트 완료 잉여 · " + result.questSurplus :
          result.status === "REVIEW_REQUIRED" && result.excess ? "" : result.action + " · " + result.reason,
        result.excess && result.excess.label, result.excess && result.excess.reason,
        result.excess && result.excess.recovery != null ? "예상 회수 " + seed(result.excess.recovery) : ""
      ].filter(Boolean).join(" · "),
      item_purchase: "개당 " + seed(price && price.man) + " · 예상 구매비 " + seed(result.cost),
      item_craft_plan: target ? "연결 목표 " + target.target.name : "연결된 제작 목표 없음"
    };
    return { intent: intent, html: "<strong>" + esc(entry.name) + "</strong><p>" + esc(answer[intent] || summary) +
      (answer[intent] ? "</p><p>" + esc(summary) : "") + "</p>" +
      itemLink(entry.name, "아이템 상세") + adviceLink("보유량 수정", "item-stock", entry.id) +
      (sources.length ? adviceLink("파밍 경로", "item-source", entry.id) : "") +
      (target ? adviceLink("장바구니 추가", "add-plan", target.target.id) : "") +
      (entry.market ? adviceLink("시세 확인", "market", entry.market.id) : "") };
  }

  function adviceLink(label, type, id) {
    return '<button type="button" class="link-btn" data-item-nav="' + esc(type) +
      '" data-item-target="' + esc(id) + '">' + esc(label) + "</button>";
  }

  global.TWItemEncyclopedia = {
    init: function (host, onNavigate) {
      root = host;
      navigate = onNavigate;
      root.addEventListener("click", handleClick);
      document.addEventListener("error", function (event) {
        var image = event.target;
        if (image.tagName === "IMG" && image.parentNode && image.parentNode.classList.contains("ic-icon")) {
          image.parentNode.removeChild(image);
        }
      }, true);
      root.addEventListener("keydown", function (event) {
        var drawer = root.querySelector("#ic-bulk");
        if (event.key === "Escape" && drawer && !drawer.hidden) {
          event.stopPropagation();
          toggleBulk();
        }
      });
      root.addEventListener("submit", handleSubmit);
      function update(event) {
        var bulk = event.target.closest('[data-ic-form="bulk"]');
        if (bulk && /^(items|location)$/.test(event.target.name)) {
          bulkPreview = null;
          bulk.querySelector('[value="apply"]').disabled = true;
          bulk.querySelector(".ic-bulk-result").textContent = "";
          return;
        }
        var key = event.target.dataset.icControl;
        if (key === "cos-query" || key === "cos-group") {
          cosmetics[key === "cos-query" ? "query" : "group"] = event.target.value;
          cosmetics.page = 0;
          cosmeticResults();
          return;
        }
        if (!key || (event.type === "input" && key !== "query")) return;
        ui[key] = event.target.value;
        ui.page = 0;
        renderBrowse();
      }
      root.addEventListener("input", update);
      root.addEventListener("change", update);
    },
    show: function (mode) { setMode(mode || "catalog"); render(); },
    render: render, iconHtml: iconHtml, renderItemIconHtml: iconHtml, open: open, closeDetail: closeDetail, itemLink: itemLink, advisor: advisor,
    focusSection: function (id, section) {
      if (!open(id)) return;
      var target = root.querySelector(section === "stock" ? ".ic-stock" : "#ic-sources");
      if (target) target.scrollIntoView({ block: "start" });
    },
    quantityLabel: function (name, quantity, profileArg, quest) {
      var entry = catalog.find(name);
      if (!entry || typeof quantity !== "number") return "";
      var active = profileArg || global.TWState.getActiveProfile();
      var need = quest && ((active.completedIds || []).indexOf(quest.id) >= 0) ? 0 : quantity;
      var result = planner.assessment(entry, active, { need: need, unknown: [] });
      return "필요 " + count(need) + " · 보유 " + count(result.have) + " · 부족 " +
        (result.missing == null ? "미확인" : count(result.missing));
    },
    isGoalDrop: function (name) {
      var entry = catalog.find(name);
      if (!entry) return false;
      sync();
      var row = rows.get(entry.id);
      return !!row && assess(entry, row).missing !== 0;
    },
    openRecipe: function (id) {
      if (!catalog.target(id)) return false;
      return open("", "plans", id);
    },
    addGoal: function (id) {
      if (!catalog.target(id)) return false;
      sync();
      if (!plan.goals[id]) {
        plan.goals[id] = 1;
        global.TWState.save();
      }
      open("", "plans");
      return true;
    },
    saveInnerGoal: function (input) {
      if (!input.labels.length) return false;
      sync();
      plan.innerGoal = planner.innerSnapshot(input, catalog);
      delete plan.completed["inner:calculator"];
      global.TWState.save();
      open("", "plans");
      return true;
    },
    home: function () {
      if (!catalog.targets().length) return "";
      sync();
      if (!Object.keys(plan.goals).length && !plan.innerGoal) return "";
      var labels = Array.from(new Set(planner.activeGoals(profile, catalog).map(function (goal) { return goal.target.name; })));
      var remaining = 0, required = 0, filled = 0, incomplete = 0, farming = [];
      rows.forEach(function (row) {
        var result = assess(row.entry, row);
        if (result.missing !== 0) remaining++;
        if (result.missing === null) incomplete++;
        required += row.need;
        if (result.missing !== null) filled += row.need - result.missing;
        if (result.missing > 0 && row.entry.sources.some(function (source) {
          return /^오늘 기록 0\/1회/.test(evaluateSource(source));
        })) farming.push(row.entry.name);
      });
      var progress = incomplete ? "보유량·필요량 확인 후 계산" : (required ? Math.round(filled * 100 / required) : 100) + "%";
      return '<section class="home-panel"><h3>목표 재료</h3><p>현재 목표 ' + esc(labels.slice(0, 3).join(" · ") || "완료") +
        (labels.length > 3 ? " 외 " + (labels.length - 3) + "개" : "") + '</p><p>남은 재료 ' + remaining +
        '종 · 진행률 ' + esc(progress) + '</p><p>' + esc(goalSummary()) + '</p><p>오늘 획득 후보 ' +
        esc(farming.slice(0, 3).join(" · ") || "확인된 미완료 일일 경로 없음") + '</p><p>다음 행동 ' +
        (incomplete ? "보유량과 미확인 수량 확인" : remaining ? "부족 재료의 획득처 확인" : "목표 완료 상태 확인") +
        '</p><button type="button" class="btn btn-sm" data-home-route="build-item-plans">목표 재료 확인</button></section>';
    },
    equipment: function (summary) {
      if (!catalog.targets().length) return "";
      var result = planner.recipeCost(summary, global.TWState.getActiveProfile(), catalog);
      var partial = result.unknown || result.missingStock;
    var label = partial ? "확인된 구매비 소계 " : "보유량 반영 추가 구매비 ";
    var value = result.subtotal || !partial ? seed(result.subtotal) : "미확인";
    return '<p id="eqCatalogCost" class="meta-hint">' + label + value + " · 개인 보유 기준" +
        (result.missingStock ? " · 보유량 미입력 " + result.missingStock + "종" : "") +
        (result.unknown ? " · 단가 미확인 " + result.unknown + "종" : "") + '</p>';
    }
  };
})(window);
