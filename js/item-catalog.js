(function (global) {
  "use strict";

  var items, targets, quests, monsters, byName, searchRows, recipeUnits;
  var cosmeticTotal = 0;
  var marketDrops;
  var initials = "ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ";

  function key(value) {
    return String(value || "").normalize("NFKC").toLowerCase().replace(/\s+/g, "");
  }

  function phonetic(value) {
    return key(value).normalize("NFKD").replace(/[\u1100-\u1112]/g, function (ch) {
      return initials[ch.charCodeAt(0) - 0x1100];
    }).replace(/[\u1160-\u11ff]/g, "");
  }

  function item(name, category, original) {
    var id = original && original.id || "item:" + key(name);
    if (!items.has(id)) items.set(id, {
      id: id, name: name, category: category, aliases: [], sources: [], uses: [], exchanges: [], original: original || null
    });
    var entry = items.get(id);
    if (!original) byName.set(key(name), entry);
    return entry;
  }

  function relation(entry, target, quantity, unitPrice, originalName) {
    entry.uses.push({ target: target, quantity: quantity });
    if (target.materials) target.materials.push({
      itemId: entry.id, quantity: quantity, unitPrice: unitPrice, originalName: originalName
    });
  }

  function shape(name, category) {
    var text = name + " " + category;
    var rules = [
      ["ability", /어빌리티|부가옵션/], ["box", /상자|주머니|꾸러미/],
      ["scroll", /주문서|상속서|스크롤/], ["token", /증표|훈장|주화|인장|도장|카드/],
      ["ring", /반지|렐릭|펜던트|아뮬렛/], ["potion", /포션|비약|음료|신단|비법|선약|묘약/],
      ["herb", /약초|환상초|꽃/], ["shard", /파편|조각/], ["core", /핵|결정|코어/],
      ["ore", /광물|광석|보석|시트린/], ["aura", /기운|영혼/],
      ["armor", /갑옷|방패|부츠|건틀렛|투구|망토|날개/], ["weapon", /무기|칼날/]
    ];
    for (var i = 0; i < rules.length; i++) if (rules[i][1].test(text)) return rules[i][0];
    return "misc";
  }

  function mergeFacts(base, patch) {
    var merged = Object.assign({}, base, patch);
    merged.trade = Object.assign({}, base.trade, patch.trade);
    merged.warnings = (base.warnings || []).concat(patch.warnings || []).filter(function (text, i, all) {
      return all.indexOf(text) === i;
    });
    if (base.verification && patch.verification) {
      var strongest = base.verification.status === "official" && patch.verification.status !== "official" ?
        base.verification : patch.verification;
      merged.verification = Object.assign({}, strongest, {
        sources: (base.verification.sources || []).concat(patch.verification.sources || [])
      });
    }
    return merged;
  }

  function init(data, questRows) {
    items = new Map();
    targets = new Map();
    quests = new Map(questRows.map(function (q) { return [q.id, q]; }));
    monsters = new Map();
    byName = new Map();
    searchRows = [];
    marketDrops = new Map();
    var facts = data.itemCatalog || {};
    recipeUnits = facts.recipeUnits || {};
    (facts.facts || []).forEach(function (f) {
      var entry = item(f.name, f.category);
      if (entry.id !== f.id) throw new Error("Invalid item catalog ID " + f.id);
      entry.facts = f;
      entry.sources = (f.sources || []).slice();
      entry.sources.forEach(function (source) {
        if (!source.input || source.input === f.name) return;
        item(source.input, "교환 재화").exchanges.push({ output: entry.id, name: entry.name, source: source });
      });
    });

    questRows.forEach(function (q) {
      var materials = q.requiredItems || [];
      if (materials.length) {
        var target = { id: "quest:" + q.id, name: q.name, kind: "quest", quest: q, materials: [] };
        targets.set(target.id, target);
        materials.forEach(function (m) {
          relation(item(m.name, q.id.indexOf("awakening") === 0 ? "각성 재료" : "퀘스트 준비물"), target, m.qty);
        });
      }
    });

    var equipment = (data.calcPhaseB || {}).equipment || {};
    Object.keys(equipment.recipes || {}).forEach(function (part) {
      equipment.recipes[part].forEach(function (step, index) {
        var target = {
          id: "recipe:" + part + ":" + step.toName, name: step.toName, kind: "recipe",
          part: part, index: index, fromName: step.fromName, materials: []
        };
        targets.set(target.id, target);
        step.materials.forEach(function (m) {
          var unit = recipeUnits[m.name];
          var fixed = (equipment.fixedNpcItems || {})[m.name];
          var entry = item(unit ? unit.name : m.name, "장비 제작 재료");
          if (unit && entry.aliases.indexOf(m.name) < 0) entry.aliases.push(m.name);
          byName.set(key(m.name), entry);
          relation(entry, target, m.count * (unit ? unit.units : 1), fixed ? fixed.priceMan / (unit ? unit.units : 1) : null, m.name);
          if (fixed && !entry.sources.some(function (s) { return s.name === fixed.note; })) {
            entry.sources.push({ kind: "NPC 상점", name: fixed.note, evidence: "저장소 제작 계산기", npc: /^NPC 로울라/.test(fixed.note) ? "로울라" : "", route: "calc-equipment" });
          }
        });
      });
    });

    function registerSteps(id, name, materials, quantities, route) {
      var parsed = materials.filter(function (m) { return Number.isSafeInteger(quantities[m.id]) && quantities[m.id] > 0; });
      if (!parsed.length) return;
      var target = { id: id, name: name, kind: "growth", route: route, materials: [] };
      targets.set(id, target);
      parsed.forEach(function (m) { relation(item(m.name, "내실 성장 재료"), target, quantities[m.id]); });
    }

    var eta = (data.calcPhaseA || {}).eta || {};
    var levels = new Map();
    (eta.tiers || []).forEach(function (tier) {
      for (var lv = tier.from; lv <= tier.to; lv++) levels.set(lv, Object.assign({}, tier));
    });
    (eta.milestones || []).forEach(function (milestone) {
      levels.set(milestone.lv, Object.assign({}, levels.get(milestone.lv), milestone));
    });
    levels.forEach(function (quantities, lv) {
      registerSteps("eta:" + lv, "에타 " + lv + " → " + (lv + 1), eta.materials, quantities, "calc-eta");
    });

    ((global.TWCalcInner || {}).MATERIAL_META || []).forEach(function (m) {
      var entry = item(m.label, "내실 성장 재료");
      entry.unit = m.unit;
    });
    ["발굴지 조합 조각", "발굴지 색상 조각"].forEach(function (name) {
      item(name, "내실 성장 재료").planningOnly = true;
    });

    var market = data.marketData || {};
    (market.items || []).forEach(function (m) {
      var existing = byName.get(key(m.name));
      if (!existing && (!/^(material|enhance|ability)$/.test(m.category) || /[\/·]|묶음|세트|급\)/.test(m.name))) return;
      var entry = existing || item(m.name, m.category === "enhance" ? "강화 재료" : "시세 등록 재료");
      entry.aliases = entry.aliases.concat(m.aliases || []);
      entry.market = m;
      entry.marketDate = market.updatedAt;
    });

    ((data.glossaryDrops || {}).dropSources || []).forEach(function (row) {
      if (/\s[\/·]\s/.test(row.itemName)) return;
      var entry = item(row.itemName, row.category || "수급처 등록");
      entry.aliases = entry.aliases.concat(row.aliases || []);
      (row.sources || []).forEach(function (label) {
        entry.sources.push({
          kind: "수급 참고", name: label, evidence: "저장소 수급처 목록",
          action: row.action
        });
      });
    });

    ((data.guideData || {}).bosses || []).forEach(function (boss) {
      (boss.valuableDrops || []).forEach(function (drop) {
        if (!drop.name) return;
        var source = {
          kind: "공략에 등록된 보상", name: boss.name, evidence: "저장소 보스 공략",
          detail: boss.warpPath, questId: boss.questId, action: { type: "boss", target: boss.id },
          dropGrade: drop.grade, dropAction: drop.action, dropNote: drop.note, dropMarketId: drop.marketId
        };
        var entry = /\s[\/·]\s/.test(drop.name) ? null : item(drop.name, "보스 보상");
        if (entry) entry.sources.push(source);
        if (drop.marketId && (market.items || []).some(function (row) { return row.id === drop.marketId; })) {
          if (!marketDrops.has(drop.marketId)) marketDrops.set(drop.marketId, []);
          marketDrops.get(drop.marketId).push({ source: source, itemId: entry && entry.id, dropName: drop.name });
        }
      });
    });

    (data.items || []).forEach(function (gear) {
      var entry = item(gear.name, "장비", { id: "gear:" + gear.id, type: "gear", data: gear });
      (gear.sourceQuestIds || []).forEach(function (id) {
        var q = quests.get(id);
        if (q) entry.sources.push({ kind: "퀘스트", name: q.name, evidence: "저장소 장비 DB", questId: id });
      });
    });
    (data.abilities || []).forEach(function (ab) { item(ab.name, "어빌리티", { id: "ability:" + ab.id, type: "ability", data: ab }); });
    (data.options || []).forEach(function (opt) { item(opt.text, "부가옵션", { id: "option:" + opt.id, type: "option", data: opt }); });
    (data.infoSkills || []).forEach(function (character) {
      (character.skills || []).forEach(function (skill, index) {
        var id = "skill:" + character.charId + ":" + (skill.skillCode || index) + ":" + key(skill.name);
        item(skill.name, "스킬", { id: id, type: "skill", data: skill, character: character });
      });
    });
    ((data.monsters || {}).monsters || []).forEach(function (monster) {
      monsters.set(monster.id, monster);
      var entry = item(monster.name, "몬스터", { id: "monster:" + monster.id, type: "monster", data: monster });
      entry.aliases = monster.aliases || [];
    });
    var guidesToDrops = new Map();
    items.forEach(function (material) {
      material.sources.forEach(function (source) {
        if (source.kind === "공략에 등록된 보상" && source.action) {
          var guide = source.action.target;
          if (!guidesToDrops.has(guide)) guidesToDrops.set(guide, new Set());
          guidesToDrops.get(guide).add(material.id);
        }
        (source.monsterIds || []).forEach(function (id) {
          var monster = items.get("monster:" + id);
          if (!monster) return;
          if (!monster.directDrops) monster.directDrops = new Set();
          monster.directDrops.add(material.id);
        });
      });
    });
    monsters.forEach(function (m) {
      var entry = items.get("monster:" + m.id);
      entry.drops = Array.from(guidesToDrops.get(m.bossGuideId) || []).filter(function (id) {
        return !entry.directDrops || !entry.directDrops.has(id);
      });
    });
    var shops = new Map();
    items.forEach(function (entry) {
      entry.sources.forEach(function (s) {
        if (!s.npc) return;
        if (!shops.has(s.npc)) shops.set(s.npc, []);
        shops.get(s.npc).push({ entry: entry, source: s });
      });
    });
    shops.forEach(function (offers, name) {
      item(name, "NPC · 교환 상점", { id: "npc:" + key(name), type: "npc", data: offers });
    });
    var bundledIcons = (global.TW_FALLBACK_DATA || {}).itemCatalog || {};
    var intel = facts.generatedIntel || {};
    cosmeticTotal = intel.cosmeticTotal || 0;
    (intel.items || []).forEach(function (row) {
      var entry = items.get(row.id) || item(row.name, row.category);
      if (row.icon && !entry.original) entry.researchIcon = row.icon;
    });
    Object.keys(intel.facts || {}).forEach(function (id) {
      var entry = items.get(id);
      if (entry) entry.facts = mergeFacts(entry.facts || {}, intel.facts[id]);
    });
    [intel.approved || {}, intel.manual || {}].forEach(function (layer) {
      Object.keys(layer).forEach(function (id) {
        var patch = layer[id];
        var entry = items.get(id);
        if (!entry && id === "item:" + key(patch.name)) entry = item(patch.name, patch.category || "기타 아이템");
        if (entry) {
          entry.facts = mergeFacts(entry.facts || {}, patch);
          if (patch.category && !entry.original) entry.category = patch.category;
          if (patch.planningOnly === true) entry.planningOnly = true;
          (patch.questLinks || []).forEach(function (link) {
            var quest = quests.get(link.id);
            var targetId = "quest:" + link.id;
            if (!quest) return;
            var target = targets.get(targetId);
            if (!target) {
              target = { id: targetId, name: quest.name, kind: "quest", quest: quest, materials: [] };
              targets.set(targetId, target);
            }
            if (!target.materials.some(function (material) { return material.itemId === entry.id; })) {
              relation(entry, target, link.quantity == null ? null : link.quantity);
            }
          });
          (patch.aliases || []).forEach(function (alias) {
            if (!byName.has(key(alias))) byName.set(key(alias), entry);
            if (byName.get(key(alias)) === entry && entry.aliases.indexOf(alias) < 0) entry.aliases.push(alias);
          });
        }
      });
    });
    var iconsById = facts.generatedIds || bundledIcons.generatedIds || {};
    var iconsByName = facts.generatedIcons || bundledIcons.generatedIcons || {};
    items.forEach(function (entry) {
      var manual = entry.facts && entry.facts.icon || (facts.icons || {})[entry.name] || entry.researchIcon;
      var direct = iconsById[entry.id];
      var auto = iconsByName[entry.name];
      var icon = manual || (direct && direct.icon) || (entry.original && entry.original.data.icon) || (auto && auto.icon);
      entry.iconMatch = manual ? "exact" : direct ? direct.iconMatch :
        entry.original && entry.original.data.icon ? "exact" : auto ? auto.iconMatch : "fallback";
      entry.iconShape = shape(entry.name, entry.category);
      if (typeof icon === "string") entry.icon = icon;
      var use = entry.uses.map(function (u) {
        if (u.target.kind === "growth") return "에타 성장";
        return u.target.name + (u.target.quest && u.target.quest.npc ? " " + u.target.quest.npc : "");
      });
      var sources = entry.sources.map(function (s) { return [s.name, s.npc, s.location, s.input].filter(Boolean).join(" "); });
      sources = sources.concat(entry.exchanges.map(function (link) { return items.get(link.output).name; }));
      searchRows.push({
        entry: entry, name: key(entry.name), initial: phonetic(entry.name),
        aliases: entry.aliases.map(key), body: key(use.concat(sources).join(" ")),
        description: key((entry.original && entry.original.data.description) || (entry.facts && entry.facts.warning))
      });
    });
  }

  function oneEdit(a, b) {
    if (Math.abs(a.length - b.length) > 1) return false;
    if (a.length > b.length) return oneEdit(b, a);
    var first = 0;
    while (first < a.length && a[first] === b[first]) first++;
    if (first === a.length) return b.length === a.length + 1;
    return a.slice(first + (a.length === b.length ? 1 : 0)) === b.slice(first + 1)
      || (a.length === b.length && a[first] === b[first + 1] && b[first] === a[first + 1] &&
        a.slice(first + 2) === b.slice(first + 2));
  }

  function search(query, category) {
    var q = key(query);
    var isInitial = /^[ㄱ-ㅎ]+$/.test(phonetic(query)) && /^[ㄱ-ㅎ\u1100-\u1112\s]+$/.test(query);
    var short = phonetic(query);
    var results = [];
    (searchRows || []).forEach(function (row) {
      if (category && row.entry.category !== category) return;
      var score = !q ? 1 : row.name === q ? 170 : row.aliases.indexOf(q) >= 0 ? 145
        : row.name.indexOf(q) === 0 ? 113 : row.name.indexOf(q) >= 0 ? 95
        : row.aliases.some(function (alias) { return alias.indexOf(q) === 0; }) ? 94
        : isInitial && row.initial.indexOf(short) === 0 ? 76
        : row.body.indexOf(q) >= 0 ? 55 : row.description.indexOf(q) >= 0 ? 30 : 0;
      if (score) results.push({ entry: row.entry, score: score });
    });
    if (q.length >= 4 && !results.some(function (r) { return r.score >= 76; })) {
      searchRows.forEach(function (row) {
        if (category && row.entry.category !== category) return;
        if (oneEdit(q, row.name)) results.push({ entry: row.entry, score: 65 });
      });
    }
    return results.sort(function (a, b) {
      return b.score - a.score || a.entry.name.localeCompare(b.entry.name, "ko")
        || a.entry.id.localeCompare(b.entry.id);
    });
  }

  global.TWItemCatalog = {
    init: init, search: search, key: key,
    marketDrops: function (id) { return marketDrops && marketDrops.get(id) || []; },
    cosmeticTotal: function () { return cosmeticTotal; },
    get: function (id) { return items && items.get(id); },
    find: function (name) { return byName && byName.get(key(name)); },
    target: function (id) { return targets && targets.get(id); },
    targets: function () { return targets ? Array.from(targets.values()) : []; },
    quest: function (id) { return quests && quests.get(id); },
    monstersForQuest: function (id) {
      return monsters ? Array.from(monsters.values()).filter(function (m) { return m.questId === id; }) : [];
    },
    stockMatch: function (name) {
      var normalized = key(name);
      if (!normalized || !searchRows || Object.keys(recipeUnits).some(function (alias) {
        return key(alias) === normalized && recipeUnits[alias].units !== 1;
      })) return [];
      var exact = byName.get(normalized);
      if (exact && key(exact.name) === normalized && !exact.planningOnly) return [exact];
      return searchRows.filter(function (row) {
        return !row.entry.original && !row.entry.planningOnly &&
          (row.name === normalized || row.aliases.indexOf(normalized) >= 0) &&
          !(recipeUnits[name] && recipeUnits[name].units !== 1);
      }).map(function (row) { return row.entry; });
    },
    recipeForGear: function (gear) {
      if (!targets || !gear || !gear.tier || /^\[E\]/.test(gear.name) || /^ev_/.test(gear.id)) return null;
      var part = /서브검/.test(gear.subType || "") ? "손목__isolet" : gear.slot;
      var name = gear.tier + " " + (part === "손목__isolet" ? "서브검" : part);
      return targets.get("recipe:" + part + ":" + name);
    },
    units: function (name) { return recipeUnits && recipeUnits[name] ? recipeUnits[name].units : 1; }
  };
})(window);
