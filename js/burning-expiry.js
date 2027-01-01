/* Profile-scoped support equipment expiry and read-only loadout forecast. */
(function (global) {
  "use strict";

  var metrics = [
    ["acc", "명중"], ["crit", "크리"], ["totalCoeff", "공격 계수"],
    ["hp", "HP"], ["def", "물리 방어"], ["mr", "마법 방어"],
    ["dmgResPct", "피해 저항", "%"], ["dmgMitigationPct", "피해 완화", "%"]
  ];

  function esc(value) { return global.TWBuildCtx.engine.esc(value); }

  function isSupport(item) {
    return item && (item.isEvent === true || /\[E\]/i.test(item.name || ""));
  }

  function eventSlots(preset) {
    var engine = global.TWBuildCtx.engine;
    return engine.SLOTS.filter(function (key) {
      var slot = preset.slots[key];
      return slot && slot.enabled !== false && isSupport(engine.getItemById(slot.itemId) || { name: slot.itemName || slot.itemId });
    });
  }

  function getDeadline(profile, now) {
    var date = (profile.burningExpiry || {}).date;
    if (!date) return { date: "", days: null, label: "만료일 미설정" };
    var today = global.TWState.getKstDailyKey(now);
    var days = (Date.parse(date + "T00:00:00Z") - Date.parse(today + "T00:00:00Z")) / 86400000;
    return { date: date, days: days, label: days > 0 ? "D-" + days : days === 0 ? "D-day" : "만료 · D+" + Math.abs(days) };
  }

  function permanentChoices(preset, slot) {
    return global.TWBuildCtx.engine.getItemsForSlot(slot, preset, true).filter(function (item) {
      return !isSupport(item);
    });
  }

  function entryChanges(profile, beforePreset, afterPreset, before, after) {
    var tracker = global.TWRoutine;
    var modelProfile = { completedIds: profile.completedIds, achievedIds: profile.achievedIds,
      dailyDoneIds: profile.dailyDoneIds, weeklyDoneIds: profile.weeklyDoneIds };
    var beforeSpec = tracker.getActiveSpec(modelProfile, beforePreset, before);
    var afterSpec = tracker.getActiveSpec(modelProfile, afterPreset, after);
    var data = global.TW_FALLBACK_DATA || {};
    return ((data.monsters || {}).monsters || []).filter(function (monster) {
      return monster.entityType === "boss";
    }).map(function (monster) {
      var content = tracker.getContent(monster.id);
      var was = tracker.evaluateContentEntry(content, modelProfile, beforeSpec);
      var next = tracker.evaluateContentEntry(content, modelProfile, afterSpec);
      if (!was.isLit || was.status === next.status || (was.status === "party_recommended" && next.isLit)) return null;
      return { id: monster.id, name: monster.name, before: was, after: next };
    }).filter(Boolean);
  }

  function simulate(profile, preset, evaluated, now) {
    var engine = global.TWBuildCtx.engine;
    var keys = eventSlots(preset);
    var deadline = getDeadline(profile, now);
    if (!keys.length && !deadline.date) return null;
    var config = profile.burningExpiry || {};
    var replacementIds = config.replacements || {};
    var afterPreset = engine.clone(preset);
    var empty = global.TWState.createDefaultBuildPreset("", preset.character, preset.calcType).slots;
    var type = (engine.getDmgData().calcTypes || []).filter(function (row) { return row.id === preset.calcType; })[0];
    var slots = keys.map(function (key) {
      var choices = permanentChoices(preset, key);
      var item = type && choices.filter(function (candidate) { return candidate.id === replacementIds[key]; })[0];
      var slot = empty[key];
      if (item) engine.applyItemToBuildSlot(slot, item, type, "none");
      afterPreset.slots[key] = slot;
      return { key: key, item: item, choices: choices };
    });
    if (keys.indexOf("무기") >= 0) engine.updateWeaponAddForPreview(afterPreset);
    var before = evaluated || engine.evaluateBuild(preset);
    var after = keys.length ? engine.evaluateBuild(afterPreset) : before;
    var changes = keys.length ? entryChanges(profile, preset, afterPreset, before, after) : [];
    var priorities = slots.filter(function (slot) { return !slot.item; }).map(function (slot) {
      var value = (before.slotBreakdown[slot.key] || {}).acc || 0;
      return { key: slot.key, accLoss: value, reason: slot.key === "갑옷" ? "생존 방어 확보" :
        slot.key === "무기" ? "주력 공격 계수 확보" : value > 0 ? "명중 " + value + " 보완" : "빈 부위 보완" };
    }).sort(function (a, b) {
      function group(key) { return key === "갑옷" ? 0 : key === "무기" ? 1 : 2; }
      return group(a.key) - group(b.key) || b.accLoss - a.accLoss;
    }).slice(0, 3);
    return { deadline: deadline, slots: slots, before: before, after: after, preset: afterPreset,
      changes: changes, priorities: priorities };
  }

  function costHtml(result) {
    var market = global.TWMarket;
    var catalog = global.TWItemCatalog;
    var subtotal = 0;
    var unknown = 0;
    var rows = result.slots.map(function (slot) {
      var item = slot.item;
      var matched = item && market && market.getPriceInfo(item.id).value;
      var benchmark = item && global.TWBuildCtx.recommend.estimateItemCostEok(slot.key, item, result.preset.slots[slot.key].enchantMode);
      var price = matched != null && item ? matched : benchmark > 0 ? benchmark : null;
      if (price === null) unknown++;
      else subtotal += price;
      var part = item && item.isSubWeapon && result.preset.character === "이솔렛" ? "손목__isolet" : slot.key;
      var recipeName = item && item.tier + " " + (part === "손목__isolet" ? "서브검" : slot.key);
      var recipe = item && catalog && catalog.target("recipe:" + part + ":" + recipeName);
      return "<li>" + esc(slot.key) + " · " + esc(item ? item.name : "교체품 미지정") + " · " +
        (price === null ? "시세 미확인" : esc(price) + "억") +
        (recipe ? ' <button type="button" class="btn btn-sm" data-burning-recipe="' + esc(recipe.id) + '">제작 재료</button>' : "") + "</li>";
    }).join("");
    return '<details class="burning-cost"><summary class="btn btn-sm">교체 비용 계산</summary>' +
      '<p>지정한 보유 장비의 추가 구매비 0억 · 교체품 미지정 부위의 구매비 미정</p>' +
      '<p>확인된 교체품 기준 시세 ' + (unknown === result.slots.length ? "미확인" : esc(Math.round(subtotal * 100) / 100) + "억") + " · 미확인 " + esc(unknown) + "부위</p><ul>" + rows + '</ul>' +
      '<div class="burning-actions"><button type="button" class="btn btn-sm" data-burning-route="market-prices">기준 시세 열기</button>' +
      '<button type="button" class="btn btn-sm" data-burning-route="build-item-plans">목표 재료 장바구니</button></div></details>';
  }

  function render(result) {
    var date = result ? result.deadline : { date: "", label: "만료일 미설정" };
    var slots = result && result.slots;
    var forecast = slots && slots.length ? '<div class="burning-forecast">' +
      '<dl class="burning-metrics">' + metrics.map(function (metric) {
        var before = result.before.totals[metric[0]] || 0;
        var after = result.after.totals[metric[0]] || 0;
        var delta = Math.round((after - before) * 100) / 100;
        return "<div><dt>" + esc(metric[1]) + "</dt><dd>" + esc(Math.round(before * 100) / 100) + " → " +
          esc(Math.round(after * 100) / 100) + esc(metric[2] || "") + " (" + (delta > 0 ? "+" : "") +
          esc(delta) + esc(metric[2] ? "%p" : "") + ")</dd></div>";
      }).join("") + '</dl><p class="muted-note">장비 계산값 기준 · 현재 버프 유지 · 교체 장비는 기본 스펙</p>' +
      '<details' + (result.changes.length ? ' open' : '') + '><summary>진입이 어려워지는 던전 ' + esc(result.changes.length) + '곳</summary><ul>' +
      (result.changes.length ? result.changes.map(function (row) {
        return "<li>" + esc(row.name) + " · " + esc(row.before.badge) + " → " + esc(row.after.badge) +
          " · " + esc(row.after.reason) + "</li>";
      }).join("") : "<li>현재 계산에서 하향된 입장 판정이 없습니다.</li>") + "</ul></details>" +
      '<h4>우선 준비할 장비</h4>' + (result.priorities.length ? '<ol>' + result.priorities.map(function (row) {
        return "<li>" + esc(row.key) + " · " + esc(row.reason) + "</li>";
      }).join("") + "</ol>" : "<p>모든 기간제 부위에 교체 장비를 지정했습니다.</p>") +
      '<div class="burning-slots">' + slots.map(function (slot) {
        return '<label>' + esc(slot.key) + ' <select class="select-input" data-burning-slot="' + esc(slot.key) + '">' +
          '<option value="">빈 슬롯</option>' + slot.choices.map(function (item) {
            return '<option value="' + esc(item.id) + '"' + (slot.item && slot.item.id === item.id ? " selected" : "") + ">" + esc(item.name) + "</option>";
          }).join("") + "</select></label>";
      }).join("") + '</div><button type="button" class="btn btn-sm btn-primary" data-burning-preview>만료 후 세팅 대보기</button>' +
      costHtml(result) + "</div>" : '<p class="muted-note">현재 세팅에 장착된 기간제 장비가 없습니다.</p>';
    return '<section class="burning-expiry" id="burningExpiryPanel" aria-label="버닝 장비 만료 대비"><h3>버닝 장비 만료 대비 <span>' +
      esc(date.label) + '</span></h3><label>만료일 (KST) <input type="date" data-burning-date class="text-input" value="' +
      esc(date.date) + '"></label>' + forecast + "</section>";
  }

  global.TWBurningExpiry = { getDeadline: getDeadline, simulate: simulate, render: render };
})(window);
