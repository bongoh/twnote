(function (global) {
  "use strict";

  function quantity(value) {
    return Number.isSafeInteger(value) && value >= 0 && value <= 1000000000 ? value : null;
  }

  function dictionary(object, convert) {
    var result = Object.create(null);
    Object.keys(object || {}).forEach(function (id) {
      if (!id || id.length > 300) return;
      var value = convert(object[id]);
      if (value !== null) result[id] = value;
    });
    return result;
  }

  function normalize(raw) {
    raw = raw && typeof raw === "object" ? raw : {};
    return {
      inventory: dictionary(raw.inventory, function (r) {
        if (!r || typeof r !== "object") return null;
        return {
          bag: quantity(r.bag), storage: quantity(r.storage), locked: r.locked === true,
          favorite: r.favorite === true, note: typeof r.note === "string" ? r.note.slice(0, 160) : "",
          expires: typeof r.expires === "string" && /^\d{4}-\d{2}-\d{2}$/.test(r.expires) ? r.expires : "",
          updatedAt: typeof r.updatedAt === "string" ? r.updatedAt.slice(0, 30) : ""
        };
      }),
      goals: dictionary(raw.goals, function (n) { return quantity(n) > 0 && n <= 999 ? n : null; }),
      completed: dictionary(raw.completed, function (value) { return value === true ? true : null; }),
      allocations: dictionary(raw.allocations, quantity),
      innerGoal: normalizeInnerGoal(raw.innerGoal),
      history: (Array.isArray(raw.history) ? raw.history : []).slice(-100).filter(function (entry) {
        return entry && typeof entry.id === "string" && typeof entry.date === "string" &&
          /^(bag|storage|shared)$/.test(entry.location) && (entry.quantity === null || quantity(entry.quantity) !== null);
      }).map(function (entry) {
        return { id: entry.id.slice(0, 300), date: entry.date.slice(0, 30), location: entry.location, quantity: entry.quantity };
      }),
      group: typeof raw.group === "string" ? raw.group.trim().slice(0, 36) : ""
    };
  }

  function normalizeInnerGoal(raw) {
    if (!raw || typeof raw !== "object") return null;
    return {
      materials: dictionary(raw.materials, function (r) {
        if (!r || !(quantity(r.quantity) > 0)) return null;
        return { quantity: r.quantity, estimated: r.estimated === true,
          unitMan: Number.isFinite(r.unitMan) && r.unitMan > 0 ? r.unitMan : null };
      }),
      etaFrom: Math.min(quantity(raw.etaFrom) || 0, 100),
      etaTo: Math.min(quantity(raw.etaTo) || 0, 100),
      directSeedMan: Number.isFinite(raw.directSeedMan) && raw.directSeedMan > 0 ? raw.directSeedMan : 0,
      elso: quantity(raw.elso) || 0,
      savedAt: typeof raw.savedAt === "string" ? raw.savedAt.slice(0, 30) : "",
      labels: (Array.isArray(raw.labels) ? raw.labels : []).filter(function (s) {
        return typeof s === "string";
      }).slice(0, 12).map(function (s) { return s.slice(0, 80); })
    };
  }

  function innerSnapshot(input, catalog) {
    var materials = Object.create(null);
    input.materials.forEach(function (m) {
      var entry = catalog.find(m.name);
      if (entry) materials[entry.id] = { quantity: m.quantity, estimated: m.estimated, unitMan: m.unitMan };
    });
    return normalizeInnerGoal(Object.assign({}, input, { materials: materials, savedAt: new Date().toISOString() }));
  }

  function normalizeGroups(raw) {
    return dictionary(raw, function (group) {
      return group && typeof group === "object" ? dictionary(group, quantity) : null;
    });
  }

  function profileItems(profile) {
    return profile.itemPlan || normalize();
  }

  function activeGoals(profile, catalog, chosen) {
    var state = profileItems(profile);
    var done = new Set((profile.completedIds || []).concat(profile.achievedIds || []));
    var used = new Map();
    function addQuest(id) {
      var q = catalog.quest(id);
      if (!q || done.has(id) || used.has("quest:" + id)) return;
      var target = catalog.target("quest:" + id);
      used.set("quest:" + id, target ? { target: target, copies: 1 } : null);
      (q.requires || []).forEach(addQuest);
    }

    Object.keys(chosen || state.goals).forEach(function (id) {
      var copies = (chosen || state.goals)[id];
      var target = catalog.target(id);
      if (!target || (!chosen && state.completed[id] && target.kind !== "quest")) return;
      if (target.kind === "quest") addQuest(target.quest.id);
      else used.set(id, { target: target, copies: copies });
    });
    if (!chosen && state.innerGoal && !state.completed["inner:calculator"]) {
      var snapshot = state.innerGoal;
      for (var level = Math.max(1, snapshot.etaFrom); level < snapshot.etaTo; level++) {
        var id = "eta:" + level;
        var step = catalog.target(id);
        if (step) used.set(id, { target: step, copies: 1, innerEta: true });
      }
      used.set("inner:calculator", {
        copies: 1,
        target: {
          name: "내실 계산기 계획", kind: "inner",
          materials: Object.keys(snapshot.materials).map(function (id) {
            return Object.assign({ itemId: id }, snapshot.materials[id]);
          })
        }
      });
    }
    return Array.from(used.values()).filter(Boolean);
  }

  function requirements(profile, catalog, chosen) {
    var rows = new Map();
    var goals = activeGoals(profile, catalog, chosen);
    goals.forEach(function (goal) {
      var target = goal.target;
      target.materials.forEach(function (m) {
        var entry = catalog.get(m.itemId);
        if (!entry) return;
        var count = m.quantity;
        if (target.kind === "recipe" && m.originalName === target.fromName) {
          var prev = goals.find(function (candidate) {
            return candidate.target.kind === "recipe" && candidate.target.part === target.part &&
              candidate.target.index === target.index - 1 && candidate.target.name === target.fromName;
          });
          if (prev) count = Math.max(0, count * goal.copies - prev.copies);
          else count *= goal.copies;
        } else if (quantity(count) !== null) count *= goal.copies;
        if (count === 0) return;
        var row = rows.get(entry.id) || { entry: entry, need: 0, unknown: [], uses: [], fixedPrice: null, originalName: null };
        if (quantity(count) === null) row.unknown.push({ target: target.name, text: m.quantity });
        else row.need += count;
        row.uses.push(target.name);
        if (m.unitPrice != null) row.fixedPrice = m.unitPrice;
        if (m.unitMan != null) row.innerPrice = m.unitMan;
        if (m.estimated) row.estimated = true;
        if (goal.innerEta) row.innerEta = true;
        if (m.originalName) row.originalName = m.originalName;
        rows.set(entry.id, row);
      });
    });
    return rows;
  }

  function owned(record) {
    if (!record || (record.bag == null && record.storage == null)) return null;
    return (record.bag || 0) + (record.storage || 0);
  }

  function effectiveTrade(entry) {
    var state = global.TWState;
    return Object.assign({}, (entry.facts || {}).trade, state && state.getItemTooltip(entry.id));
  }

  function shareable(entry) {
    return !entry.planningOnly && entry.unit !== "P" &&
      effectiveTrade(entry).accountStorage !== false;
  }

  function allocate(state, catalog, group) {
    var byItem = new Map();
    var stock = group && state.itemShared && state.itemShared[group];
    if (!stock) return byItem;
    var members = state.profiles.filter(function (p) { return profileItems(p).group === group; });
    var demands = members.map(function (profile) { return requirements(profile, catalog); });
    Object.keys(stock).forEach(function (id) {
      var entry = catalog.get(id);
      var total = quantity(stock[id]);
      if (!entry || !shareable(entry) || total === null) return;
      var left = total;
      var assigned = new Map();
      members.forEach(function (profile, idx) {
        var plan = profileItems(profile);
        var row = demands[idx].get(id);
        var personal = owned(plan.inventory[id]);
        var requested = (plan.allocations || {})[id] || 0;
        if (!row || personal === null || row.unknown.length || !requested) return;
        var amount = Math.min(left, requested, Math.max(0, row.need - personal));
        if (amount > 0) {
          assigned.set(profile.id, amount);
          left -= amount;
        }
      });
      byItem.set(id, { total: total, assigned: assigned, available: left });
    });
    return byItem;
  }

  function stockAmount(text) {
    var value = String(text == null ? "" : text).trim();
    if (!/^(?:[0-9]+|[0-9]{1,3}(?:,[0-9]{3})+)$/.test(value)) return null;
    return quantity(Number(value.replace(/,/g, "")));
  }

  function csvPair(line) {
    var m = /^\s*(?:"((?:[^"]|"")*)"|([^,]+))\s*,\s*(.*?)\s*$/.exec(line);
    return m ? [m[1] === undefined ? m[2] : m[1].replace(/""/g, '"'), m[3]] : [];
  }

  function previewBulk(input, catalog, profile, shared, location) {
    var lines = String(input || "").replace(/^\uFEFF/, "").split(/\r?\n/);
    var result = { rows: [], errors: [] };
    if (location !== "bag" && location !== "storage" && location !== "shared") {
      result.errors.push("저장 위치를 선택하세요.");
      return result;
    }
    if (location === "shared" && !profileItems(profile).group) {
      result.errors.push("먼저 룬 창고 그룹을 지정하세요.");
      return result;
    }
    if (lines.length > 500 || String(input || "").length > 60000) {
      result.errors.push("한 번에 500줄과 60,000자까지 입력할 수 있습니다.");
      return result;
    }
    var seen = new Set();
    var first = true;
    lines.forEach(function (line, idx) {
      if (!line.trim()) return;
      var columns = line.indexOf("	") >= 0 ? line.split("	") : csvPair(line);
      var name = (columns[0] || "").trim();
      var amount = (columns[1] || "").trim();
      var header = first && /^(아이템(?:명)?|item|name)$/i.test(name) && /^(수량|quantity|count)$/i.test(amount);
      first = false;
      if (header) return;
      var qty = stockAmount(amount);
      var match = catalog.stockMatch(name);
      var message = columns.length !== 2 || !name ? "아이템명과 수량 두 칸이 필요합니다."
        : qty === null ? "수량은 0 이상 10억 이하의 정수여야 합니다."
        : match.length === 0 ? "등록된 아이템을 찾지 못했습니다."
        : match.length > 1 ? "이름이 겹칩니다. 정식 아이템명을 입력하세요."
        : seen.has(match[0].id) ? "같은 아이템이 두 번 입력됐습니다."
        : location === "shared" && !shareable(match[0]) ? "룬 창고에 기록할 수 없는 항목입니다." : "";
      if (message) {
        result.errors.push((idx + 1) + "행 " + (name ? name + " · " : "") + message);
        return;
      }
      var entry = match[0];
      seen.add(entry.id);
      var record = profileItems(profile).inventory[entry.id] || {};
      var before = location === "shared" ? (shared || {})[entry.id] : record[location];
      result.rows.push({ id: entry.id, label: entry.name, before: before == null ? null : before, quantity: qty });
    });
    if (!result.rows.length && !result.errors.length) result.errors.push("등록할 재료가 없습니다.");
    return result;
  }

  function recordChange(plan, id, location, value, date) {
    if (!plan.history) plan.history = [];
    plan.history.push({ id: id, location: location, quantity: value, date: date });
    if (plan.history.length > 100) plan.history.splice(0, plan.history.length - 100);
  }

  function applyBulk(result, plan, shared, location, date) {
    if (!result.rows.length || result.errors.length) return false;
    result.rows.forEach(function (row) {
      if (row.before === row.quantity) return;
      recordChange(plan, row.id, location, row.quantity, date);
      if (location === "shared") shared[row.id] = row.quantity;
      else {
        if (!plan.inventory[row.id]) plan.inventory[row.id] = {};
        plan.inventory[row.id][location] = row.quantity;
        plan.inventory[row.id].updatedAt = date;
      }
    });
    return true;
  }

  function surplusAction(entry, surplus, trade, quote, context) {
    if (trade.playerTrade === true || trade.market === true) {
      return {
        label: "잉여 거래소 판매 검토",
        reason: trade.market === true ? "" : trade.market === false ?
          "거래소 등록 불가 · 개인 거래를 검토하세요." : "거래소 등록 가능 여부를 확인하세요. 개인 거래는 가능합니다.",
        recovery: quote && Number.isFinite(quote.man) && quote.man > 0 ? surplus * quote.man : null
      };
    }
    if (trade.playerTrade === false && trade.accountStorage === true) {
      var recipients = context && context.recipients ? context.recipients(entry) : [];
      return {
        label: "잉여 부캐(룬 창고) 이관 권장",
        reason: recipients.length ? "같은 룬 그룹 부족 캐릭터 " + recipients.join(" · ") : ""
      };
    }
    if (trade.playerTrade === false && trade.accountStorage === false) {
      var uses = (entry.exchanges || []).map(function (link) { return link.name || link.output; }).filter(Boolean)
        .concat((entry.uses || []).filter(function (use) { return !use.target.quest; })
          .map(function (use) { return use.target.name; }));
      return {
        label: "본캐 귀속 잉여 — 자체 소모·교환 검토",
        reason: uses.length ? "교환·강화 사용처 " + uses.join(" · ") : "교환·강화 사용처를 먼저 확인하세요."
      };
    }
    var unknown = [];
    if (typeof trade.playerTrade !== "boolean") unknown.push("거래");
    if (typeof trade.accountStorage !== "boolean") unknown.push("룬창고");
    return { label: "잉여 " + surplus + "개 — 인게임 툴팁(" + unknown.join("/") + ") 확인 필요" };
  }

  function assessment(entry, profile, row, quote, allocated, context) {
    var record = profileItems(profile).inventory[entry.id];
    var have = owned(record);
    var need = row ? row.need : 0;
    var uncertain = !!(row && row.unknown.length);
    var shared = Math.max(0, allocated || 0);
    var missing = have === null || uncertain ? null : Math.max(0, need - have - shared);
    var surplus = have === null || uncertain ? null : Math.max(0, have - need);
    var facts = entry.facts || {};
    var done = (profile.completedIds || []).concat(profile.achievedIds || []);
    var uses = entry.uses || [];
    var questUses = uses.filter(function (use) { return use.target.quest; });
    var questOnly = entry.category === "quest" || entry.category === "퀘스트 준비물" || facts.questOnly === true;
    var otherUses = uses.length !== questUses.length || (entry.exchanges || []).length || facts.hasOtherUses === true;
    var mandatory = questUses.find(function (use) {
      var q = use.target.quest;
      return (questOnly || q.priority === "required") && done.indexOf(q.id) < 0;
    });
    var trade = effectiveTrade(entry);
    var status = "REVIEW_REQUIRED", action = "확인 필요", reason = "사용처, 재획득 또는 처리 조건 확인 필요";
    var disposal = [];
    if (record && record.locked) {
      status = "KEEP_REQUIRED"; action = "보호 잠금"; reason = "사용자가 보호 잠금을 설정했습니다.";
    } else if (facts.criticalQuestItem === true) {
      status = "KEEP_REQUIRED"; action = "보관 필수"; reason = "중요 퀘스트 또는 해금에 필요한 아이템입니다.";
    } else if (mandatory) {
      status = "KEEP_REQUIRED"; action = "필수 퀘스트 재료 보관"; reason = mandatory.target.name + " 진행에 필요합니다.";
    } else if (facts.reacquirable === false) {
      status = "KEEP_RECOMMENDED"; action = "보관 권장";
      reason = "재획득 불가로 확인됐습니다.";
    } else if (need || uncertain) {
      status = "KEEP_FOR_PLAN"; action = "목표 재료 보관"; reason = "현재 선택한 목표에 필요한 재료입니다.";
    }
    if (!uncertain && surplus && !(record && record.locked) && !mandatory && !facts.criticalQuestItem
        && facts.reacquirable === true && facts.usageReviewed === true) {
      if (trade.playerTrade === true || trade.market === true) disposal.push("거래");
      if (trade.npcSell === true) disposal.push("NPC 판매");
      if (trade.dismantle === true) disposal.push("분해");
      if (status === "REVIEW_REQUIRED" && disposal.length) {
        status = { "거래": "TRADE_CANDIDATE", "NPC 판매": "SELL_CANDIDATE", "분해": "DISMANTLE_CANDIDATE" }[disposal[0]];
        action = disposal[0] + " 검토";
        reason = "사용처와 재획득을 확인한 재료의 잉여분 " + surplus + "개입니다.";
      }
    }
    var safe = !mandatory && facts.criticalQuestItem !== true && facts.reacquirable !== false &&
      facts.disposalHint !== "KEEP" && !(record && record.locked) && !entry.planningOnly;
    var questSurplus = safe && questOnly && questUses.length > 0 && !otherUses &&
      questUses.every(function (use) { return done.indexOf(use.target.quest.id) >= 0; });
    var excess = safe && surplus > 0 ? surplusAction(entry, surplus, trade, context ? context.marketQuote : quote, context) : null;
    return {
      questSurplus: questSurplus ? (trade.accountStorage === true ? "부캐 전달 가능" : trade.accountStorage === false ?
        "퀘스트 완료 후 정리 검토" : "퀘스트 완료 후 정리 검토 · 룬 창고 확인 필요") : "",
      excess: excess,
      record: record, have: have, shared: shared, need: need, uncertain: uncertain, missing: missing, surplus: surplus,
      action: action, status: status, reason: reason, disposal: disposal,
      cost: missing === 0 ? 0 : missing !== null && quote ? missing * quote.man : null
    };
  }

  function recipeCost(summary, profile, catalog) {
    var personal = profileItems(profile).inventory;
    var remaining = new Map();
    var subtotal = 0, unknown = new Set(), missingStock = new Set();
    summary.steps.forEach(function (step) {
      step.materials.forEach(function (m) {
        if (step.idx > summary.fromIdx && m.name === step.fromName) return;
        var entry = catalog.find(m.name);
        if (!entry) return;
        var qty = m.count * catalog.units(m.name);
        if (!remaining.has(entry.id)) remaining.set(entry.id, owned(personal[entry.id]));
        var available = remaining.get(entry.id);
        if (available === null) { missingStock.add(entry.id); return; }
        remaining.set(entry.id, Math.max(0, available - qty));
        var stillNeed = Math.max(0, qty - available);
        if (!stillNeed) return;
        if (m.unitMan == null) unknown.add(entry.id);
        else subtotal += stillNeed * m.unitMan / catalog.units(m.name);
      });
    });
    return { subtotal: subtotal, unknown: unknown.size, missingStock: missingStock.size };
  }

  global.TWItemPlanner = {
    normalize: normalize, normalizeGroups: normalizeGroups, profileItems: profileItems, quantity: quantity,
    effectiveTrade: effectiveTrade, owned: owned,
    activeGoals: activeGoals, requirements: requirements, assessment: assessment, recipeCost: recipeCost,
    shareable: shareable, allocate: allocate, innerSnapshot: innerSnapshot, previewBulk: previewBulk, applyBulk: applyBulk, recordChange: recordChange
  };
})(window);
