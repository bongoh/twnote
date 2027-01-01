/* TalesWeaver DB - My Build rankings and upgrade recommendations. */
(function (global) {
  "use strict";

  var ctx = global.TWBuildCtx;
  var engine = ctx.engine;

  /* ==========================================================================
   * Efficiency Ranking Simulators (Abilities / Equipment / Bonus Options)
   * ========================================================================== */
  function collectCutChanges(baseEval, nextEval) {
    var cutChanges = [];
    for (var c = 0; c < baseEval.cutlineChecks.length; c++) {
      var bc = baseEval.cutlineChecks[c];
      var nc = nextEval.cutlineChecks[c];
      if (!bc.accOk && nc.accOk) cutChanges.push(nc.name + " 명중 달성");
      if (bc.accOk && !nc.accOk) cutChanges.push(nc.name + " 명중 하락");
      if (!bc.critOk && nc.critOk) cutChanges.push(nc.name + " 크리 달성");
      if (bc.critOk && !nc.critOk) cutChanges.push(nc.name + " 크리 하락");
    }
    return cutChanges;
  }

  function calcSurvScore(baseEval, nextEval) {
    return (
      (nextEval.totals.dmgResPct - baseEval.totals.dmgResPct) * 1000 +
      (nextEval.totals.hp - baseEval.totals.hp) * 0.1 +
      (nextEval.totals.def - baseEval.totals.def) * 5 +
      (nextEval.totals.mr - baseEval.totals.mr) * 5 +
      (nextEval.totals.eva - baseEval.totals.eva) * 4
    );
  }

  function sortRankRows(rows, sortBy) {
    rows.sort(function (a, b) {
      if (sortBy === "acc") return (b.accDelta - a.accDelta) || (b.dmgPctDelta - a.dmgPctDelta);
      if (sortBy === "crit") return (b.critDelta - a.critDelta) || (b.dmgPctDelta - a.dmgPctDelta);
      if (sortBy === "surv") return (b.survScore - a.survScore) || (b.dmgPctDelta - a.dmgPctDelta);
      return (b.dmgPctDelta - a.dmgPctDelta) || (b.accDelta - a.accDelta);
    });
  }

  function pickAddIdxForMode(ab, mode, basePreset) {
    var pAdd = ab && Array.isArray(ab.parsedAdd) ? ab.parsedAdd : [];
    if (mode === "none" || pAdd.length === 0) return { addIdx: -1, addVal: 0, label: "기본 효과만" };
    if (mode === "maxStat") {
      var km = engine.getTypeStatKeys(basePreset.calcType);
      var bestS = -1, bestVal = -1;
      for (var i = 0; i < pAdd.length; i++) {
        if (pAdd[i].stat === km.pKey && pAdd[i].max > bestVal) {
          bestVal = pAdd[i].max; bestS = i;
        }
      }
      if (bestS >= 0) return { addIdx: bestS, addVal: pAdd[bestS].max, label: pAdd[bestS].raw };
      return { addIdx: 0, addVal: pAdd[0].max, label: pAdd[0].raw };
    }
    if (mode === "bestAcc") {
      var bestA = -1, bestAVal = -1;
      for (var j = 0; j < pAdd.length; j++) {
        if (pAdd[j].stat === "acc" && pAdd[j].max > bestAVal) {
          bestAVal = pAdd[j].max; bestA = j;
        }
      }
      if (bestA >= 0) return { addIdx: bestA, addVal: pAdd[bestA].max, label: pAdd[bestA].raw };
      return { addIdx: -1, addVal: 0, label: "기본 효과만" };
    }
    return null;
  }

  function rankAbilitiesForSlot(preset, slotKey, slotIdx, options) {
    var opts = options || {};
    var addMode = opts.addMode || "bestDmg";
    var groupFilter = opts.groupFilter || "전체";
    var sortBy = opts.sortBy || "dmgPct";

    var baseEval = engine.evaluateBuild(preset);
    var baseRaw = Math.max(1, baseEval.damage.rawTotalSkillDmg);
    var curAbSlot = preset.slots && preset.slots[slotKey] && Array.isArray(preset.slots[slotKey].abilities)
      ? preset.slots[slotKey].abilities[slotIdx]
      : { id: "", addIdx: -1, addVal: 0 };

    var otherAbSlot = preset.slots && preset.slots[slotKey] && Array.isArray(preset.slots[slotKey].abilities)
      ? preset.slots[slotKey].abilities[slotIdx === 0 ? 1 : 0]
      : null;
    var otherAbId = (otherAbSlot && otherAbSlot.id) || "";

    var candidates = ctx.abilities.filter(function (ab) {
      if (!ab) return false;
      if (!engine.isAbilityAllowedForSlot(ab, slotKey)) return false;
      if (otherAbId && ab.id === otherAbId) return false;
      if (groupFilter !== "전체" && ab.group !== groupFilter) return false;
      return true;
    });

    var rows = candidates.map(function (ab) {
      var sim = engine.clone(preset);
      var targetSlot = sim.slots[slotKey];
      targetSlot.enabled = true;
      if (!Array.isArray(targetSlot.abilities)) targetSlot.abilities = [{ id: "", addIdx: -1, addVal: 0 }, { id: "", addIdx: -1, addVal: 0 }];

      var chosen = pickAddIdxForMode(ab, addMode, preset);
      var bestEval = null;
      if (chosen) {
        targetSlot.abilities[slotIdx] = { id: ab.id, addIdx: chosen.addIdx, addVal: chosen.addVal };
        bestEval = engine.evaluateBuild(sim);
      } else {
        var bestRaw = -1;
        var pAdd = Array.isArray(ab.parsedAdd) ? ab.parsedAdd : [];
        targetSlot.abilities[slotIdx] = { id: ab.id, addIdx: -1, addVal: 0 };
        var eNone = engine.evaluateBuild(sim);
        bestEval = eNone;
        bestRaw = eNone.damage.rawTotalSkillDmg;
        chosen = { addIdx: -1, addVal: 0, label: "기본 효과만" };
        for (var i = 0; i < pAdd.length; i++) {
          targetSlot.abilities[slotIdx] = { id: ab.id, addIdx: i, addVal: pAdd[i].max };
          var ei = engine.evaluateBuild(sim);
          if (ei.damage.rawTotalSkillDmg > bestRaw) {
            bestRaw = ei.damage.rawTotalSkillDmg;
            bestEval = ei;
            chosen = { addIdx: i, addVal: pAdd[i].max, label: pAdd[i].raw };
          }
        }
      }

      var rawDelta = bestEval.damage.rawTotalSkillDmg - baseEval.damage.rawTotalSkillDmg;
      return {
        ability: ab,
        isCurrent: Boolean(curAbSlot && curAbSlot.id === ab.id),
        addIdx: chosen.addIdx,
        addVal: chosen.addVal,
        addLabel: chosen.label,
        dmgPctDelta: (rawDelta / baseRaw) * 100,
        rawDelta: rawDelta,
        coeffDelta: bestEval.totals.totalCoeff - baseEval.totals.totalCoeff,
        accDelta: bestEval.totals.acc - baseEval.totals.acc,
        critDelta: bestEval.totals.crit - baseEval.totals.crit,
        hpDelta: bestEval.totals.hp - baseEval.totals.hp,
        defDelta: bestEval.totals.def - baseEval.totals.def,
        mrDelta: bestEval.totals.mr - baseEval.totals.mr,
        dmgResDelta: bestEval.totals.dmgResPct - baseEval.totals.dmgResPct,
        survScore: calcSurvScore(baseEval, bestEval),
        isCappedAfter: bestEval.damage.isCapped,
        cutChanges: collectCutChanges(baseEval, bestEval)
      };
    });

    sortRankRows(rows, sortBy);
    return { baseEval: baseEval, rows: rows };
  }

  function rankItemsForSlot(preset, slotKey, filterByJob, sortBy, enchantMode) {
    var baseEval = engine.evaluateBuild(preset);
    var baseRaw = Math.max(1, baseEval.damage.rawTotalSkillDmg);
    var d = engine.getDmgData();
    var types = Array.isArray(d.calcTypes) ? d.calcTypes : [];
    var typeCfg = types.find(function (t) { return t.id === preset.calcType; }) || types[0];
    var curItemId = (preset.slots && preset.slots[slotKey] && preset.slots[slotKey].itemId) || "";
    var targetMode = engine.ENCHANT_PRESET_KEYS.indexOf(enchantMode) >= 0 ? enchantMode : "primary_max";
    var candidates = engine.getItemsForSlot(slotKey, preset, filterByJob !== false);

    var rows = candidates.map(function (it) {
      var sim = engine.clone(preset);
      var targetSlot = sim.slots[slotKey];
      targetSlot.enabled = true;
      // Preserve abilities, option, polish, sienaPct; replace only equipment stats at targetMode
      engine.applyItemToBuildSlot(targetSlot, it, typeCfg, targetMode);
      var ev = engine.evaluateBuild(sim);
      var rawDelta = ev.damage.rawTotalSkillDmg - baseEval.damage.rawTotalSkillDmg;
      return {
        item: it,
        enchantMode: targetMode,
        isCurrent: it.id === curItemId,
        dmgPctDelta: (rawDelta / baseRaw) * 100,
        rawDelta: rawDelta,
        coeffDelta: ev.totals.totalCoeff - baseEval.totals.totalCoeff,
        accDelta: ev.totals.acc - baseEval.totals.acc,
        critDelta: ev.totals.crit - baseEval.totals.crit,
        defDelta: ev.totals.def - baseEval.totals.def,
        mrDelta: ev.totals.mr - baseEval.totals.mr,
        evaDelta: ev.totals.eva - baseEval.totals.eva,
        survScore: calcSurvScore(baseEval, ev),
        isCappedAfter: ev.damage.isCapped,
        cutChanges: collectCutChanges(baseEval, ev)
      };
    });

    sortRankRows(rows, sortBy || "dmgPct");
    return { baseEval: baseEval, rows: rows, enchantMode: targetMode };
  }

  function compareEnchantStagesForSlot(preset, slotKey) {
    var s = preset && preset.slots && preset.slots[slotKey];
    if (!s || !s.itemId) return [];
    var item = engine.getItemById(s.itemId);
    if (!item) return [];
    var d = engine.getDmgData();
    var types = Array.isArray(d.calcTypes) ? d.calcTypes : [];
    var typeCfg = types.find(function (t) { return t.id === preset.calcType; }) || types[0];
    var baseEval = engine.evaluateBuild(preset);
    var baseRaw = Math.max(1, baseEval.damage.rawTotalSkillDmg);

    return engine.ENCHANT_PRESET_KEYS.map(function (mk) {
      var meta = engine.ENCHANT_MODES.find(function (m) { return m.key === mk; }) || { key: mk, label: mk, shortLabel: mk };
      var sim = engine.clone(preset);
      sim.slots[slotKey].enabled = true;
      engine.applyItemToBuildSlot(sim.slots[slotKey], item, typeCfg, mk);
      var ev = engine.evaluateBuild(sim);
      var rawDelta = ev.damage.rawTotalSkillDmg - baseEval.damage.rawTotalSkillDmg;
      return {
        key: mk,
        label: meta.label,
        shortLabel: meta.shortLabel,
        isCurrent: s.enchantMode === mk,
        dmgPctDelta: (rawDelta / baseRaw) * 100,
        coeffDelta: ev.totals.totalCoeff - baseEval.totals.totalCoeff,
        accDelta: ev.totals.acc - baseEval.totals.acc,
        critDelta: ev.totals.crit - baseEval.totals.crit
      };
    });
  }

  function rankOptionsForSlot(preset, slotKey, sortBy, optIdx) {
    var oIdx = [0, 1, 2].indexOf(Number(optIdx)) >= 0 ? Number(optIdx) : 0;
    var baseEval = engine.evaluateBuild(preset);
    var baseRaw = Math.max(1, baseEval.damage.rawTotalSkillDmg);
    var curSlot = preset.slots && preset.slots[slotKey];
    var curArr = engine.getSlotOptions(curSlot);
    var curOptId = (curArr[oIdx] && curArr[oIdx].id) || "";
    var candidates = engine.getOptionsForSlot(slotKey);

    var rows = candidates.map(function (op) {
      var sim = engine.clone(preset);
      var targetSlot = sim.slots[slotKey];
      targetSlot.enabled = true;
      var pm = engine.parseOptionMeta(op);
      var simOpts = engine.getSlotOptions(targetSlot);
      simOpts[oIdx] = { id: op.id, val: pm.max };
      targetSlot.optionId = simOpts[0].id;
      targetSlot.optionVal = simOpts[0].val;
      var ev = engine.evaluateBuild(sim);
      var rawDelta = ev.damage.rawTotalSkillDmg - baseEval.damage.rawTotalSkillDmg;
      return {
        option: op,
        maxVal: pm.max,
        unit: pm.unit,
        isCurrent: op.id === curOptId,
        dmgPctDelta: (rawDelta / baseRaw) * 100,
        rawDelta: rawDelta,
        coeffDelta: ev.totals.totalCoeff - baseEval.totals.totalCoeff,
        accDelta: ev.totals.acc - baseEval.totals.acc,
        critDelta: ev.totals.crit - baseEval.totals.crit,
        hpDelta: ev.totals.hp - baseEval.totals.hp,
        defDelta: ev.totals.def - baseEval.totals.def,
        mrDelta: ev.totals.mr - baseEval.totals.mr,
        dmgResDelta: ev.totals.dmgResPct - baseEval.totals.dmgResPct,
        survScore: calcSurvScore(baseEval, ev),
        isCappedAfter: ev.damage.isCapped,
        cutChanges: collectCutChanges(baseEval, ev)
      };
    });

    sortRankRows(rows, sortBy || "dmgPct");
    return { baseEval: baseEval, rows: rows };
  }

  var BENCHMARK_TIERS = { 6: "어비스", 7: "이클립스", 8: "세크리드", 9: "改-세크리드" };

  function estimateItemCostEok(slotKey, item, enchantMode) {
    var market = global.TWMarket;
    if (!market || typeof market.getGearBenchmarkPriceEok !== "function" || engine.isEventLikeItem(item)) return 0;
    var tierName = BENCHMARK_TIERS[engine.getItemTierRank(item)];
    var grade = enchantMode === "none" ? "base" : "max";
    return market.getGearBenchmarkPriceEok(tierName, slotKey, grade);
  }

  function upgradeCost(key) {
    var market = global.TWMarket;
    return market && typeof market.getUpgradeCostEok === "function" ? market.getUpgradeCostEok(key) : 0;
  }

  function cutContribution(cut, before, after) {
    if (cut == null) return 0;
    return Math.max(0, cut - before) - Math.max(0, cut - after);
  }

  function getSlotRecommendations(preset, slotKey, options) {
    if (!preset || engine.SLOTS.indexOf(slotKey) < 0) return [];
    var d = engine.getDmgData();
    var types = Array.isArray(d.calcTypes) ? d.calcTypes : [];
    var typeCfg = types.find(function (t) { return t.id === preset.calcType; }) || types[0];
    if (!typeCfg) return [];

    var curSlot = (preset.slots && preset.slots[slotKey]) || {};
    var curItem = engine.getItemById(curSlot.itemId);
    var curTier = engine.getItemTierRank(curItem);
    var curIsEvent = engine.isEventLikeItem(curItem);
    var baseEval = engine.evaluateBuild(preset);
    var baseRaw = Math.max(1, baseEval.damage.rawTotalSkillDmg);
    var monster = engine.resolveSelectedMonster(preset);
    var cuts = (monster && monster.cuts) || {};
    var recs = [];

    function pushCandidate(kind, title, badge, costEok, simPreset, bonusScore, extraMeta) {
      var ev = engine.evaluateBuild(simPreset);
      var rawDelta = ev.damage.rawTotalSkillDmg - baseEval.damage.rawTotalSkillDmg;
      var deltaCoeff = ev.totals.totalCoeff - baseEval.totals.totalCoeff;
      var dAcc = ev.totals.acc - baseEval.totals.acc;
      var dCrit = ev.totals.crit - baseEval.totals.crit;
      var isUnpierced = baseEval.activeBoss && (baseEval.totals.totalCoeff <= baseEval.activeBoss.effDef);
      var isAfterUnpierced = ev.activeBoss && (ev.totals.totalCoeff <= ev.activeBoss.effDef);
      var isCoeffBasis = Boolean(isUnpierced && isAfterUnpierced);
      var rawDmgPct = (rawDelta / baseRaw) * 100;
      var dmgPct = isCoeffBasis
        ? (deltaCoeff / Math.max(1, baseEval.totals.totalCoeff)) * 100
        : (isUnpierced ? Math.min(500, rawDmgPct) : rawDmgPct);
      if (kind !== "item" && dmgPct <= 0.05 && deltaCoeff <= 0 && dAcc <= 0 && dCrit <= 0) return;
      var safeCost = Math.max(0.2, costEok);
      var accGain = cutContribution(cuts.accMin, baseEval.totals.acc, ev.totals.acc);
      var critGain = cutContribution(cuts.critMin, baseEval.totals.crit, ev.totals.crit);
      var value = dmgPct * 10 + dAcc * 0.15 + dCrit * 0.08 + accGain * 0.45 + critGain * 0.25;
      var score = value / Math.pow(safeCost, 0.35) + (bonusScore || 0);
      var effPer10 = (dmgPct / safeCost) * 10;
      var em = extraMeta || {};
      recs.push({
        id: kind + "_" + recs.length,
        kind: kind,
        title: title,
        badge: badge,
        costEok: costEok,
        tierRank: em.tierRank || 0,
        preferredIndex: em.preferredIndex,
        isCorrection: Boolean(em.isCorrection),
        itemId: em.itemId || "",
        enchantMode: em.enchantMode || "primary_max",
        dmgPct: dmgPct,
        deltaCoeff: deltaCoeff,
        isCoeffBasis: isCoeffBasis,
        deltaAcc: dAcc,
        deltaCrit: dCrit,
        effPer10Eok: effPer10,
        score: score,
        virtualPreset: simPreset
      });
    }

    // 1. Current item primary max if under limit
    if (curItem && !curIsEvent) {
      var lim = engine.getSlotLimitStatus(curSlot, curItem, typeCfg);
      if (lim.key === "under") {
        var simMax = engine.clone(preset);
        simMax.slots[slotKey].enabled = true;
        engine.applyItemToBuildSlot(simMax.slots[slotKey], curItem, typeCfg, "primary_max");
        pushCandidate("limit_max", curItem.name + " 주스탯 한계작", "한계작 -" + lim.deficit, upgradeCost("primaryMax"), simMax, 12, { itemId: curItem.id, enchantMode: "primary_max" });
      }
    }

    // 2. Polish / luster OFF -> ON
    if (curItem && curSlot.enabled !== false && !curSlot.polished) {
      var simPol = engine.clone(preset);
      simPol.slots[slotKey].polished = true;
      pushCandidate("polish", slotKey + " 연마/광택 (+10)", "연마 / 광택", upgradeCost("polish"), simPol, 10);
    }

    // 3. Higher tier items (strict job/style + preferred subType rule)
    var curMismatch = engine.getSlotStyleMismatch(slotKey, curItem, preset);
    var preferredSubs = (global.TWCharRules && typeof global.TWCharRules.getPreferredSubTypes === "function" && (slotKey === "손목" || slotKey === "갑옷" || slotKey === "무기"))
      ? global.TWCharRules.getPreferredSubTypes(preset.character, preset.calcType, slotKey)
      : [];
    var compatibleItems = engine.getItemsForSlot(slotKey, preset, true);
    for (var i = 0; i < compatibleItems.length; i++) {
      var it = compatibleItems[i];
      if (!it || it.id === (curItem && curItem.id)) continue;
      var isEvent = engine.isEventLikeItem(it);
      var itTier = engine.getItemTierRank(it);
      var isCorrection = curMismatch.mismatch && !engine.getSlotStyleMismatch(slotKey, it, preset).mismatch;
      if (itTier >= 9 && curTier < 7) continue;
      if (!isCorrection && (isEvent || (curItem && itTier <= curTier))) continue;
      if (curMismatch.mismatch && !isCorrection) continue;

      var preferredIndex = preferredSubs.indexOf(String(it.subType || ""));
      var simIt = engine.clone(preset);
      var simSlot = simIt.slots[slotKey];
      simSlot.enabled = true;
      engine.applyItemToBuildSlot(simSlot, it, typeCfg, "full_max");
      var estCost = estimateItemCostEok(slotKey, it, simSlot.enchantMode);
      var eventExitBonus = curIsEvent && !isEvent ? 14 : 0;
      var tagTxt = isCorrection ? "계열 교정 추천" : (BENCHMARK_TIERS[itTier] || it.tier || "장비 교체");
      var suffix = isEvent ? " (지원)" : (simSlot.enchantMode === "none" ? " (노작)" : " (한계작)");
      pushCandidate("item", it.name + suffix, tagTxt, estCost, simIt, eventExitBonus, {
        itemId: it.id, enchantMode: simSlot.enchantMode, tierRank: itTier,
        preferredIndex: preferredIndex < 0 ? preferredSubs.length : preferredIndex,
        isCorrection: isCorrection
      });
    }

    // 4. Ability upgrade (empty or lower ability slot -> best compatible ability)
    var abSlots = Array.isArray(curSlot.abilities) ? curSlot.abilities : [{ id: "", addIdx: -1, addVal: 0 }, { id: "", addIdx: -1, addVal: 0 }];
    var abRankIdx = !abSlots[0] || !abSlots[0].id ? 0 : (!abSlots[1] || !abSlots[1].id ? 1 : 0);
    var abRanked = options && options.equipmentOnly ? { rows: [] } : rankAbilitiesForSlot(preset, slotKey, abRankIdx, { addMode: "bestDmg", groupFilter: "전체", sortBy: "dmgPct" });
    abRanked.rows.forEach(function (row) {
      if (row.isCurrent || (row.coeffDelta <= 0 && row.dmgPctDelta <= 0.1 && row.accDelta <= 0 && row.critDelta <= 0)) return;
      var simAb = engine.clone(preset);
      simAb.slots[slotKey].enabled = true;
      if (!Array.isArray(simAb.slots[slotKey].abilities)) simAb.slots[slotKey].abilities = engine.clone(abSlots);
      simAb.slots[slotKey].abilities[abRankIdx] = { id: row.ability.id, addIdx: row.addIdx, addVal: row.addVal };
      var costKey = row.ability.group === "전설" ? "abilityBis" : "abilityMid";
      pushCandidate("ability", row.ability.name + " (어빌 " + (abRankIdx + 1) + ")", "어빌리티", upgradeCost(costKey), simAb, 2);
    });

    recs.sort(function (a, b) { return b.score - a.score || b.dmgPct - a.dmgPct; });
    var tierReps = {};
    recs.forEach(function (rec) {
      if (rec.kind !== "item") return;
      var best = tierReps[rec.tierRank];
      if (!best || rec.preferredIndex < best.preferredIndex) tierReps[rec.tierRank] = rec;
    });
    var candidates = recs.filter(function (rec) { return rec.kind !== "item" || rec === tierReps[rec.tierRank]; });

    var first = curMismatch.mismatch && (tierReps[curTier] || candidates.find(function (rec) { return rec.isCorrection; }));
    var nextRank = curTier >= 6 ? curTier + 1 : (curIsEvent ? 7 : 6);
    var next = tierReps[nextRank] || (curIsEvent && curTier < 6 ? tierReps[6] : null);
    var final = curTier >= 7 ? tierReps[9] || tierReps[8] : tierReps[8];
    if (next === first) next = null;
    if (final === first) final = null;
    if (next && next === final) {
      if (curTier >= 8) next = null;
      else final = null;
    }
    if (!first) {
      first = candidates.find(function (rec) {
        return rec !== next && rec !== final && (rec.kind !== "item" || rec.tierRank === 6);
      });
    }

    var roles = ["가성비", "다음 단계", "최종 목표"];
    var selected = [first, next, final];
    return selected.map(function (rec, index) {
      var picked = rec || candidates.find(function (candidate) { return selected.indexOf(candidate) < 0; });
      if (!picked) return null;
      selected[index] = picked;
      picked.role = roles[index];
      return picked;
    }).filter(Boolean);
  }

  ctx.recommend = {
    rankAbilitiesForSlot: rankAbilitiesForSlot,
    rankItemsForSlot: rankItemsForSlot,
    compareEnchantStagesForSlot: compareEnchantStagesForSlot,
    rankOptionsForSlot: rankOptionsForSlot,
    estimateItemCostEok: estimateItemCostEok,
    getSlotRecommendations: getSlotRecommendations
  };
})(window);
