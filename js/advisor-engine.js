/* TalesWeaver DB - Local Advisor & Spec-Up Plan Engine v2
 * Supports: 25 Bosses, Bundle Aliases (오방베스), 2-Axis Playstyle, 5-Intent Analysis,
 * 10-Slot + Inner Setting Audit, Real Buff Mapping, What-If P3 Virtual Upgrade Simulation.
 * Build-free ES5-friendly global script (window.TWAdvisorEngine).
 */
(function (global) {
  "use strict";

  var _data = null;

  var BUFF_CAPS = {
    atkPct: 290,
    seriesPct: 73,
    finalPct: 45,
    dmgResPct: 62,
    dmgMitigation: 40,
    statRedPct: 60
  };

  var TIER_RANK = {
    "아카드": 1,
    "인퍼널": 2,
    "아퀼루스": 3,
    "어비스": 4,
    "이클립스": 5,
    "세크리드": 6
  };

  var CORE_SLOTS = ["무기", "갑옷", "손목", "투구", "머리", "몸", "손", "다리", "효과", "아티팩트"];
  var FIVE_SET_SLOTS = ["투구", "머리", "몸", "손", "다리"];

  var DEFAULT_COST_LABELS = {
    aquilus_5set: "아퀼 5셋 떡작",
    shinjo_relic: "신조 렐릭 성장",
    core_master: "코어 6부위 강화",
    eclipse_armor: "이클 방어구/투구",
    eclipse_weapon: "이클 무기 떡작",
    siena_set: "시에나 8부위+한계작",
    sacred_weapon: "세크리드 완제/주화"
  };

  function getData() {
    if (_data && typeof _data === "object") return _data;
    var fb = global.TW_FALLBACK_DATA && global.TW_FALLBACK_DATA.advisorTargets;
    return (fb && typeof fb === "object")
      ? fb
      : { targets: [], bundleAliases: {}, defaultCostsEok: {} };
  }

  function getItemsDb() {
    if (global.TW_FALLBACK_DATA && Array.isArray(global.TW_FALLBACK_DATA.items)) {
      return global.TW_FALLBACK_DATA.items;
    }
    return [];
  }

  function getItemById(id) {
    if (!id) return null;
    var items = getItemsDb();
    for (var i = 0; i < items.length; i++) {
      if (items[i].id === id) return items[i];
    }
    return null;
  }

  function getQuestName(qid) {
    var qs = (global.TW_FALLBACK_DATA && Array.isArray(global.TW_FALLBACK_DATA.quests)) ? global.TW_FALLBACK_DATA.quests : [];
    for (var i = 0; i < qs.length; i++) {
      if (qs[i].id === qid) return qs[i].name || qid;
    }
    return qid;
  }

  function normText(str) {
    return String(str || "").toLowerCase().replace(/[\s·\-_()\[\],.!?]+/g, "");
  }

  function getTargetById(id) {
    var list = getData().targets || [];
    for (var i = 0; i < list.length; i++) {
      if (list[i].id === id) return list[i];
    }
    var tracker = global.TWRoutine;
    var content = tracker && tracker.getContent(id);
    var monster = content && content.monster;
    if (monster && monster.id === id) {
      var cuts = monster.cuts || {};
      var requirements = monster.entryReqs || {};
      return { id: id, name: monster.name, tier: monster.groupId, questId: monster.questId,
        acc: cuts.accMin || cuts.accRec, crit: cuts.critMin || cuts.critRec,
        pierceCut: cuts.effCut, etaMin: requirements.etaLv, statCut: requirements.statCut };
    }
    return null;
  }

  function getActiveProfile(overrideProfile) {
    if (overrideProfile) return overrideProfile;
    return (global.TWState && global.TWState.getActiveProfile) ? global.TWState.getActiveProfile() : null;
  }

  function detectItemTierRank(item) {
    if (!item) return 0;
    var t = String(item.tier || item.name || "");
    if (t.indexOf("세크리드") >= 0 || t.indexOf("세크리스") >= 0) return 6;
    if (t.indexOf("이클립스") >= 0) return 5;
    if (t.indexOf("어비스") >= 0) return 4;
    if (t.indexOf("아퀼") >= 0) return 3;
    if (t.indexOf("인퍼널") >= 0) return 2;
    if (t.indexOf("아카드") >= 0) return 1;
    return 2;
  }

  function getCharSnapshot(overrideProfile) {
    var prof = getActiveProfile(overrideProfile);
    var job = (prof && prof.job) || "미지정";
    var rawStyle = (prof && (prof.attackStyle || prof.calcType)) || "STAB";
    var specObj = (job !== "미지정" && global.TWCharRules && typeof global.TWCharRules.resolveSpec === "function")
      ? global.TWCharRules.resolveSpec(job, prof && prof.buildSpec, rawStyle)
      : null;
    var style = specObj ? specObj.calcType : rawStyle;
    var preset = (prof && prof.build && prof.build.presets)
      ? prof.build.presets[String(prof.build.activePreset || 1)]
      : null;

    var etaLv = preset ? Math.max(0, Number(preset.etaLevel) || 0) : 0;
    var runeLv = preset ? Math.max(1, Number(preset.runeLevel) || 1) : 1;
    var acc = 0, crit = 0, totalCoeff = 0, townStat = 0, equipP = 0, coreSum = 0, hp = 0;
    var hasEventAquilus = false;
    var buffWarnings = [];
    var buffLimits = null;
    var hitBaseDex = Number(preset && preset.stats && preset.stats.DEX) || 0;
    var hitBaseAgi = Number(preset && preset.stats && preset.stats.AGI) || 0;
    var equippedCount = 0;
    var slotTiers = {};

    if (preset && global.TWBuild && typeof global.TWBuild.evaluateBuild === "function") {
      try {
        var ev = global.TWBuild.evaluateBuild(preset);
        acc = Math.round((ev.totals && ev.totals.acc) || 0);
        crit = Math.round((ev.totals && ev.totals.crit) || 0);
        totalCoeff = Math.round((ev.totals && ev.totals.totalCoeff) || 0);
        equipP = Math.round((ev.totals && ev.totals.equipP) || 0);
        townStat = Math.round(equipP + ((ev.totals && ev.totals.charPrimaryStat) || 0));
        hp = Math.round((ev.totals && (ev.totals.hp || ev.totals.totalHp)) || 0);
        var options = ev.optTotals || {};
        hitBaseDex += Number(options.allStats) || 0;
        hitBaseAgi += (Number(options.allStats) || 0) + (Number(options.agi) || 0);
        buffLimits = ev.buffLimits || null;
        buffWarnings = (ev.buffLimits && Array.isArray(ev.buffLimits.warnings)) ? ev.buffLimits.warnings : [];
      } catch (_) {}
    }
    if ((acc === 0 && crit === 0) && global.TWCalc && typeof global.TWCalc.calculateSummary === "function") {
      try {
        var cs = global.TWCalc.calculateSummary();
        acc = Math.round(cs.totalAcc || 0);
        crit = Math.round(cs.totalCrit || 0);
      } catch (_) {}
    }

    if (preset && preset.slots) {
      CORE_SLOTS.forEach(function (sk) {
        var s = preset.slots[sk];
        if (!s || !s.itemId) return;
        equippedCount++;
        var iid = String(s.itemId);
        if (iid.indexOf("ev_true_aquilus_") === 0 || iid.indexOf("ev_aquilus") === 0) hasEventAquilus = true;
        var it = getItemById(iid);
        slotTiers[sk] = detectItemTierRank(it || { name: s.itemName || iid });
      });
    }

    if (preset && preset.inner) {
      var inn = preset.inner;
      coreSum = (Number(inn.coreSum) || 0) ||
        ((Number(inn.abyssCore) || 0) + (Number(inn.eclipseCore) || 0) + (Number(inn.tesisCore) || 0));
    }

    if (prof && prof.quickSpec && prof.quickSpec.useOverride) {
      if (Number(prof.quickSpec.acc) > 0) acc = Number(prof.quickSpec.acc);
      if (Number(prof.quickSpec.crit) > 0) crit = Number(prof.quickSpec.crit);
    }

    var completed = (prof && Array.isArray(prof.completedIds)) ? prof.completedIds : [];
    var achieved = (prof && Array.isArray(prof.achievedIds)) ? prof.achievedIds : [];
    var doneQuests = [];
    var doneSeen = {};
    completed.concat(achieved).forEach(function (qid) {
      if (qid && !doneSeen[qid]) {
        doneSeen[qid] = true;
        doneQuests.push(qid);
      }
    });

    var farming = (global.TWCalcFarming && typeof global.TWCalcFarming.getFarmingSummary === "function")
      ? global.TWCalcFarming.getFarmingSummary(prof)
      : null;

    var weeklySeedEok = 15;
    if (farming && Number(farming.weeklySeedEok) > 0) weeklySeedEok = Number(farming.weeklySeedEok);
    else if (prof && prof.routine && Number(prof.routine.weeklySeedEok) > 0) weeklySeedEok = Number(prof.routine.weeklySeedEok);

    return {
      profile: prof,
      preset: preset,
      entrySpec: global.TWRoutine && global.TWRoutine.getActiveSpec(prof, preset, ev || null),
      job: job,
      style: style,
      isMr: style === "MR",
      isHybrid: style === "PHYSICAL_HYBRID" || style === "MBLADE",
      etaLv: etaLv,
      runeLv: runeLv,
      acc: acc,
      crit: crit,
      totalCoeff: totalCoeff,
      equipP: equipP,
      townStat: townStat,
      coreSum: coreSum,
      hp: hp,
      equippedCount: equippedCount,
      slotTiers: slotTiers,
      hasEventAquilus: hasEventAquilus,
      buffWarnings: buffWarnings,
      hitBaseDex: hitBaseDex,
      hitBaseAgi: hitBaseAgi,
      buffLimits: buffLimits,
      doneQuests: doneQuests,
      farming: farming,
      weeklySeedEok: weeklySeedEok
    };
  }

  function getMarketRatio(itemId) {
    if (!global.TWMarket || typeof global.TWMarket.getEffectivePrice !== "function") return 1;
    var fbItems = (global.TW_FALLBACK_DATA && global.TW_FALLBACK_DATA.marketData && global.TW_FALLBACK_DATA.marketData.items) || [];
    var baseItem = null;
    for (var i = 0; i < fbItems.length; i++) {
      if (fbItems[i].id === itemId) { baseItem = fbItems[i]; break; }
    }
    var baseAvg = baseItem ? Number(baseItem.avgEok) || 0 : 0;
    if (baseAvg <= 0) return 1;
    var cur = Number(global.TWMarket.getEffectivePrice(itemId));
    if (!Number.isFinite(cur) || cur <= 0) return 1;
    var ratio = cur / baseAvg;
    if (ratio < 0.25) ratio = 0.25;
    if (ratio > 4) ratio = 4;
    return ratio;
  }

  function getEffectiveCostsEok(customCostsEok) {
    var defs = getData().defaultCostsEok || {};
    var out = {};
    var synced = false;
    var market = global.TWMarket;
    var hasItemPrices = Boolean(market && typeof market.getEffectivePrice === "function");
    var hasGearPrices = Boolean(market && typeof market.getGearBenchmarkPriceEok === "function");
    var gearMap = {
      eclipse_armor: ["이클립스", "갑옷", "max"],
      eclipse_helm: ["이클립스", "투구", "max"],
      eclipse_wrist: ["이클립스", "손목", "max"],
      eclipse_weapon: ["이클립스", "무기", "base"],
      sacred_weapon: ["세크리드", "무기", "max"]
    };
    var scaleMap = {
      aquilus_5set: "mat_aquilus_mat",
      shinjo_relic: "mat_shinjo_relic",
      core_master: "enh_core_up",
      eclipse_weapon: "mat_eclipse_stone"
    };
    var keys = Object.keys(defs);
    ["eclipse_helm", "eclipse_wrist"].forEach(function (key) {
      if (keys.indexOf(key) < 0) keys.push(key);
    });
    keys.forEach(function (k) {
      var baseVal = Number(k === "eclipse_helm" && defs[k] == null ? defs.eclipse_armor : defs[k]) || 0;
      var custom = customCostsEok && customCostsEok[k];
      if (custom == null && k === "eclipse_helm" && customCostsEok) custom = customCostsEok.eclipse_armor;
      if (custom != null) {
        out[k] = Math.max(0, Number(custom) || 0);
        return;
      }
      if (hasGearPrices && gearMap[k]) {
        var benchmark = market.getGearBenchmarkPriceEok.apply(market, gearMap[k]);
        if (typeof benchmark === "number" && isFinite(benchmark) && benchmark >= 0) {
          out[k] = benchmark;
          synced = true;
          return;
        }
      }
      if (hasItemPrices && scaleMap[k]) {
        var r = getMarketRatio(scaleMap[k]);
        if (Math.abs(r - 1) > 0.001) {
          out[k] = Math.max(1, Math.round(baseVal * r));
          synced = true;
          return;
        }
      } else if (hasItemPrices && k === "siena_set") {
        var rS = (getMarketRatio("enh_siena_aura") + getMarketRatio("enh_siena_amp")) / 2;
        if (Math.abs(rS - 1) > 0.001) {
          out[k] = Math.max(1, Math.round(baseVal * rS));
          synced = true;
          return;
        }
      }
      out[k] = baseVal;
    });
    out._marketSynced = synced;
    out._hasMarket = hasItemPrices || hasGearPrices;
    return out;
  }

  function classifyIntent(text) {
    var t = String(text || "").trim();
    if (!t) return "plan";
    if (/크라운|5만점|5만\s*채|주간\s*명성/.test(t)) return "crown";
    if (/직업\s*추천|캐릭(?:터)?\s*추천|무자본\s*(?:직업|캐릭)|입문\s*(?:직업|캐릭)|부캐\s*추천|직업\s*티어/.test(t)) return "job_guide";
    if (/어빌(?:리티)?|부가\s*옵션|부옵|옵션\s*추천|몬(?:스터)?카|칭호\s*추천/.test(t)) return "ability_option";
    if (/30분|1시간|2시간|직장인|시간별|파밍\s*루트|숙제\s*추천|어디\s*돌|시드\s*벌|돈\s*벌|효율\s*루트/.test(t)) return "farming_time";
    if (/어디서\s*(?:캐|얻|구하|나와|드랍)|수급처|드랍처|뭐야|무슨\s*뜻|약어|용어/.test(t)) return "glossary_drop";
    if (/구멍|약점|부족한\s*부위|점검|감사|문제점|어디부터/.test(t)) return "weakest";
    if (/버프|도핑|물약|비약|비석/.test(t)) return "buff";
    if (/(\d+(?:\.\d+)?)\s*억|예산|시드|가성비|스펙업|뭐\s*사|뭐부터\s*맞/.test(t)) return "budget";
    if (/진입|진단|가능|컷|갈\s*수|되나|스펙\s*확인/.test(t)) return "diagnose";
    return "plan";
  }

  function resolveTargetFromText(text) {
    var raw = String(text || "").trim();
    if (!raw) return null;
    var n = normText(raw);
    var data = getData();

    var bundles = data.bundleAliases || {};
    var bKeys = Object.keys(bundles);
    for (var bi = 0; bi < bKeys.length; bi++) {
      var bk = bKeys[bi];
      var bObj = bundles[bk];
      var bAliases = [bk].concat(bObj.aliases || []);
      for (var ba = 0; ba < bAliases.length; ba++) {
        var na = normText(bAliases[ba]);
        if (na && n.indexOf(na) >= 0) {
          var subTargets = (bObj.targetIds || []).map(getTargetById).filter(Boolean);
          return {
            isBundle: true,
            id: bk,
            name: bObj.name || bk,
            targetIds: bObj.targetIds || [],
            targets: subTargets
          };
        }
      }
    }

    var targets = data.targets || [];
    var best = null;
    var bestLen = 0;
    for (var ti = 0; ti < targets.length; ti++) {
      var t = targets[ti];
      var cands = [t.id, t.name].concat(t.aliases || []);
      for (var ci = 0; ci < cands.length; ci++) {
        var nc = normText(cands[ci]);
        if (nc && n.indexOf(nc) >= 0 && nc.length > bestLen) {
          best = t;
          bestLen = nc.length;
        }
      }
    }
    if (!best) return null;
    return {
      isBundle: false,
      id: best.id,
      name: best.name,
      targetIds: [best.id],
      targets: [best]
    };
  }

  function evaluateTargetEntry(id, snap, meta) {
    var tracker = global.TWRoutine;
    if (!tracker) return { status: "data_missing", badge: "판정 데이터 부족", reason: "입장 판정 모듈 미로드", missingQuests: [] };
    var content = tracker.getContent(id, null, meta || tracker.getMeta(id));
    return tracker.evaluateContentEntry(content, snap.profile, snap.entrySpec);
  }

  function evaluateSingleTarget(t, snap, customCuts) {
    var cc = (customCuts && customCuts[t.id]) || {};
    var reqAcc = Number(cc.acc != null ? cc.acc : t.acc) || 0;
    var reqCrit = Number(cc.crit != null ? cc.crit : t.crit) || 0;
    var reqEta = Number(t.etaMin) || 0;
    var reqCoeff = Number(t.pierceCut) || 0;
    var statCutObj = t.statCut || {};
    var reqStat = snap.isHybrid
      ? (Number(statCutObj.hybrid) || Number(statCutObj.single) || 0)
      : (snap.isMr ? (Number(statCutObj.mr) || Number(statCutObj.single) || 0) : (Number(statCutObj.single) || 0));

    var accGap = Math.max(0, reqAcc - snap.acc);
    var critGap = Math.max(0, reqCrit - snap.crit);
    var etaGap = Math.max(0, reqEta - snap.etaLv);
    var coeffGap = Math.max(0, reqCoeff - snap.totalCoeff);
    var statGap = Math.max(0, reqStat - snap.townStat);
    var entry = evaluateTargetEntry(t.id, snap, t);

    return {
      id: t.id,
      tier: t.tier || "",
      name: t.name,
      note: t.note || "",
      questId: t.questId || "",
      req: { acc: reqAcc, crit: reqCrit, eta: reqEta, coeff: reqCoeff, stat: reqStat },
      gaps: { acc: accGap, crit: critGap, eta: etaGap, coeff: coeffGap, stat: statGap, questMissing: entry.missingQuests.length > 0 },
      entry: entry,
      ready: entry.status === "solo_ready"
    };
  }

  function diagnoseTarget(targetIdOrResolved, opts) {
    var options = opts || {};
    var snap = options.snapshot || getCharSnapshot(options.profile);
    var resolved = null;
    if (typeof targetIdOrResolved === "string") {
      var bundles = getData().bundleAliases || {};
      if (bundles[targetIdOrResolved]) {
        var bObj = bundles[targetIdOrResolved];
        resolved = {
          isBundle: true,
          id: targetIdOrResolved,
          name: bObj.name || targetIdOrResolved,
          targetIds: bObj.targetIds || [],
          targets: (bObj.targetIds || []).map(getTargetById).filter(Boolean)
        };
      } else {
        var single = getTargetById(targetIdOrResolved);
        if (single) {
          resolved = { isBundle: false, id: single.id, name: single.name, targetIds: [single.id], targets: [single] };
        }
      }
    } else if (targetIdOrResolved && Array.isArray(targetIdOrResolved.targets)) {
      resolved = targetIdOrResolved;
    }

    if (!resolved || !resolved.targets.length) return null;

    var customCuts = options.customCuts || {};
    var reqAcc = 0, reqCrit = 0, reqEta = 0, reqCoeff = 0, reqStat = 0;
    var reqQuests = [];
    var notes = [];
    var subDiagnoses = [];

    resolved.targets.forEach(function (t) {
      var sub = evaluateSingleTarget(t, snap, customCuts);
      subDiagnoses.push(sub);
      if (sub.req.acc > reqAcc) reqAcc = sub.req.acc;
      if (sub.req.crit > reqCrit) reqCrit = sub.req.crit;
      if (sub.req.eta > reqEta) reqEta = sub.req.eta;
      if (sub.req.coeff > reqCoeff) reqCoeff = sub.req.coeff;
      if (sub.req.stat > reqStat) reqStat = sub.req.stat;
      sub.entry.missingQuests.forEach(function (id) { if (reqQuests.indexOf(id) < 0) reqQuests.push(id); });
      if (t.note) notes.push(t.note);
    });

    var accGap = Math.max(0, reqAcc - snap.acc);
    var critGap = Math.max(0, reqCrit - snap.crit);
    var etaGap = Math.max(0, reqEta - snap.etaLv);
    var coeffGap = Math.max(0, reqCoeff - snap.totalCoeff);
    var statGap = Math.max(0, reqStat - snap.townStat);
    var missingQuests = reqQuests;

    var accPct = reqAcc > 0 ? Math.min(100, Math.round((snap.acc / reqAcc) * 100)) : 100;
    var critPct = reqCrit > 0 ? Math.min(100, Math.round((snap.crit / reqCrit) * 100)) : 100;
    var etaPct = reqEta > 0 ? Math.min(100, Math.round((snap.etaLv / reqEta) * 100)) : 100;
    var statPct = reqStat > 0 ? Math.min(100, Math.round((snap.townStat / reqStat) * 100)) : 100;
    var coeffPct = reqCoeff > 0 ? Math.min(100, Math.round((snap.totalCoeff / reqCoeff) * 100)) : 100;

    var seedShareWarn = ["coin_squad", "joy_sorrow_hard", "emotion_chamber"].indexOf(resolved.id) >= 0;

    return {
      isBundle: resolved.isBundle,
      id: resolved.id,
      name: resolved.name,
      targets: resolved.targets,
      subDiagnoses: subDiagnoses,
      snapshot: snap,
      req: { acc: reqAcc, crit: reqCrit, eta: reqEta, coeff: reqCoeff, stat: reqStat },
      gaps: { acc: accGap, crit: critGap, eta: etaGap, coeff: coeffGap, stat: statGap, missingQuests: missingQuests },
      readiness: { accPct: accPct, critPct: critPct, etaPct: etaPct, statPct: statPct, coeffPct: coeffPct },
      ready: subDiagnoses.every(function (sub) { return sub.ready; }),
      seedShareWarn: seedShareWarn,
      notes: notes
    };
  }

  function detectNextTarget(profile) {
    var targets = getData().targets || [];
    var snap = getCharSnapshot(profile);
    for (var i = 0; i < targets.length; i++) {
      var diag = diagnoseTarget(targets[i].id, { snapshot: snap });
      if (diag && !diag.ready) return diag;
    }
    return targets.length ? diagnoseTarget(targets[targets.length - 1].id, { snapshot: snap }) : null;
  }

  function getHomeGoal(profile) {
    var tracker = global.TWRoutine;
    if (!tracker) return null;
    var snap = getCharSnapshot(profile);
    if (!snap.profile) return null;
    var plan = snap.profile.plan || {};
    var diag = diagnoseTarget(plan.homeTargetId, { snapshot: snap }) ||
      diagnoseTarget(plan.targetId, { snapshot: snap });
    var source = diag && diag.id === plan.homeTargetId ? "고정 목표" : diag ? "선택 목표" : "자동 목표";
    var steps = [
      { quest: "lost_island_p1", target: "lost_island_p1_lokagos", label: "상실의 조각" },
      { quest: "eta_unlock", target: "lost_island_p1_lokagos", label: "에타 개방" },
      { quest: "lost_island_p2", target: "lost_island_p2_peanut", label: "이클립스 진입 준비" }
    ];
    var pending = steps.filter(function (step) {
      return snap.doneQuests.indexOf(step.quest) < 0;
    });
    var milestone = !diag && snap.entrySpec && snap.entrySpec.level >= 310 && pending[0];
    if (milestone) diag = diagnoseTarget(milestone.target, { snapshot: snap });
    if (!diag) diag = detectNextTarget(profile);
    if (!diag) return null;
    var sub = diag.subDiagnoses[0];
    var content = tracker.getContent(sub.id);
    var monster = content.monster;
    var questIds = [];
    diag.subDiagnoses.forEach(function (part) {
      part.entry.questIds.forEach(function (id) {
        if (questIds.indexOf(id) < 0) questIds.push(id);
      });
    });
    var quests = (global.TW_FALLBACK_DATA || {}).quests || [];
    return {
      id: diag.id, monsterId: monster && monster.id, name: milestone ? milestone.label : diag.name,
      source: source, badges: diag.subDiagnoses.map(function (part) { return part.entry.badge; }).filter(function (label, index, labels) {
        return labels.indexOf(label) === index;
      }),
      questId: diag.gaps.missingQuests[0] || (milestone && milestone.quest) || sub.questId || (content.quest && content.quest.id),
      quests: questIds.map(function (id) {
        var quest = quests.filter(function (q) { return q.id === id; })[0];
        return { name: quest ? quest.name : id, done: diag.gaps.missingQuests.indexOf(id) < 0 };
      }),
      conditions: sub.entry.entryMissing,
      gimmick: monster && monster.gimmickOneLiner,
      hitTarget: diag.req.acc,
      steps: steps.map(function (step) {
        return { label: step.label, done: pending.indexOf(step) < 0 };
      })
    };
  }

  function diagnoseWeakestSlots(profile) {
    var snap = getCharSnapshot(profile);
    var preset = snap.preset;
    var issues = [];
    var score = 100;

    if (snap.job === "미지정") {
      score -= 15;
      issues.push({
        severity: "critical",
        slot: "프로필",
        title: "캐릭터 직업이 '미지정' 상태입니다",
        detail: "직업과 공격 계열을 지정해야 착용 가능 장비·MR/복합 가중치·스탯 컷이 정확히 판정됩니다.",
        route: "build-loadout"
      });
    }

    if (!preset || !preset.slots) {
      return {
        healthScore: Math.max(0, score - 40),
        equippedCount: 0,
        issues: issues.concat([{
          severity: "critical",
          slot: "전체",
          title: "장착된 세팅 데이터가 없습니다",
          detail: "[내 캐릭터 스펙] 탭에서 장비 10부위를 먼저 선택해 주세요.",
          route: "build-loadout"
        }]),
        snapshot: snap
      };
    }

    var emptyCore = [];
    var polishOff = [];
    var noEnchant = [];
    var emptyAbil = [];
    var emptyOpt = [];
    var wrongJob = [];
    var lowestTierSlot = null;
    var lowestRank = 99;

    CORE_SLOTS.forEach(function (sk) {
      var s = preset.slots[sk];
      var hasItem = Boolean(s && s.itemId);
      if (!hasItem) {
        if (sk !== "효과") emptyCore.push(sk);
        return;
      }
      var it = getItemById(s.itemId);
      var rank = detectItemTierRank(it || { name: s.itemName || s.itemId });
      if (sk !== "아티팩트" && sk !== "효과" && rank < lowestRank) {
        lowestRank = rank;
        lowestTierSlot = { slot: sk, name: (it && it.name) || s.itemName || s.itemId, rank: rank };
      }

      if (it && snap.job !== "미지정" && global.TWCharRules && typeof global.TWCharRules.canEquipItem === "function") {
        if (!global.TWCharRules.canEquipItem(it, snap.job, snap.style, { strictStyle: true, targetSlot: sk })) {
          wrongJob.push(sk + "(" + it.name + ")");
        } else if ((sk === "갑옷" || sk === "손목") && typeof global.TWCharRules.isItemPreferredForStyle === "function" && !global.TWCharRules.isItemPreferredForStyle(it, snap.job, snap.style, sk)) {
          wrongJob.push(sk + "(" + it.name + " · 비정석)");
        }
      }

      if (sk !== "아티팩트" && sk !== "효과") {
        if (!s.polished) polishOff.push(sk);
        if ((!it || !it.fixedSpec) && (!s.enchantMode || s.enchantMode === "none")) noEnchant.push(sk);
      }

      var abs = Array.isArray(s.abilities) ? s.abilities.filter(function (a) { return a && a.id; }) : [];
      if (["무기", "갑옷", "손목", "투구", "머리", "손", "다리"].indexOf(sk) >= 0 && abs.length === 0) {
        emptyAbil.push(sk);
      }

      var opts = Array.isArray(s.options) ? s.options.filter(function (o) { return o && (o.id || o.text || o.label); }) : [];
      var hasLegacyOpt = Boolean(s.optionId || s.optionText);
      if (["무기", "갑옷", "손목", "투구", "머리", "몸", "손", "다리"].indexOf(sk) >= 0 && opts.length === 0 && !hasLegacyOpt) {
        emptyOpt.push(sk);
      }
    });

    if (emptyCore.length) {
      score -= Math.min(35, emptyCore.length * 6);
      issues.push({
        severity: "critical",
        slot: emptyCore[0],
        title: "미장착 핵심 슬롯 " + emptyCore.length + "부위 (" + emptyCore.slice(0, 4).join(" · ") + (emptyCore.length > 4 ? " 외" : "") + ")",
        detail: "빈 부위를 채우는 것만으로 명중·크리·계수가 가장 크게 상승합니다.",
        route: "build-loadout"
      });
    }

    if (wrongJob.length) {
      score -= 15;
      issues.push({
        severity: "critical",
        slot: "직업 규칙",
        title: "현재 직업(" + snap.job + ")과 맞지 않는 장비 " + wrongJob.length + "건",
        detail: wrongJob.slice(0, 3).join(", ") + " — 계열에 맞는 장비로 교체가 필요합니다.",
        route: "build-loadout"
      });
    }

    if (polishOff.length) {
      score -= 10;
      issues.push({
        severity: "high",
        slot: polishOff[0],
        title: "0원~저비용 보완: 연마/광택 미적용 부위 발견",
        detail: "연마/광택 OFF: " + polishOff.slice(0, 4).join(", ") + " — 누락된 연마·광택만 켜도 즉시 계수가 상승합니다.",
        route: "build-loadout"
      });
    }

    if (noEnchant.length) {
      score -= Math.min(18, noEnchant.length * 3);
      issues.push({
        severity: "high",
        slot: noEnchant[0],
        title: "노작(미인챈트) 방치 부위 " + noEnchant.length + "곳",
        detail: noEnchant.slice(0, 5).join(" · ") + " — 주스탯 한계작 적용 시 계수·명중 체감이 큽니다.",
        route: "build-loadout"
      });
    }

    if (emptyAbil.length) {
      score -= Math.min(12, emptyAbil.length * 2);
      issues.push({
        severity: "medium",
        slot: emptyAbil[0],
        title: "어빌리티 미장착 " + emptyAbil.length + "부위",
        detail: emptyAbil.slice(0, 5).join(" · ") + " — 상실/야성/전설 어빌리티 세팅 권장.",
        route: "build-loadout"
      });
    }

    if (emptyOpt.length) {
      score -= Math.min(10, emptyOpt.length * 2);
      issues.push({
        severity: "medium",
        slot: emptyOpt[0],
        title: "부가옵션 미설정 " + emptyOpt.length + "부위",
        detail: emptyOpt.slice(0, 5).join(" · ") + " — 손(명중)·다리(피저/추피)·투구(스탯/경험치) 부가작 확인.",
        route: "build-loadout"
      });
    }

    if (lowestTierSlot && lowestTierSlot.rank <= 3) {
      issues.push({
        severity: "tip",
        slot: lowestTierSlot.slot,
        title: "티어 병목 부위: [" + lowestTierSlot.slot + "] " + lowestTierSlot.name,
        detail: "장착 부위 중 티어가 가장 낮아 다음 티어업 1순위 후보입니다.",
        route: "calc-equipment"
      });
    }

    if (snap.buffWarnings && snap.buffWarnings.length) {
      score -= 6;
      issues.push({
        severity: "high",
        slot: "버프 상한",
        title: "버프 상한(CAP) 초과 낭비 " + snap.buffWarnings.length + "건",
        detail: snap.buffWarnings.slice(0, 2).map(function (w) {
          return typeof w === "string" ? w : (w.label + " " + w.raw + "%/" + w.cap + "% (+" + w.over + "%)");
        }).join(" / "),
        route: "build-loadout"
      });
    }

    if (!issues.length) {
      issues.push({
        severity: "tip",
        slot: "양호",
        title: "10부위 기본 세팅·연마·어빌에 뚜렷한 구멍이 없습니다!",
        detail: "이제 에타 레벨업·코어 마스터·시에나 증폭·상위 티어업 구간에 집중하시면 됩니다.",
        route: "calc-inner"
      });
    }

    return {
      healthScore: Math.max(0, Math.min(100, Math.round(score))),
      equippedCount: snap.equippedCount,
      issues: issues,
      polishOff: polishOff,
      noEnchant: noEnchant,
      emptyCore: emptyCore,
      snapshot: snap
    };
  }

  function recommendBuffsForTarget(targetId, opts) {
    var diag = diagnoseTarget(targetId, opts);
    if (!diag) return null;
    var needAcc = diag.gaps.acc;
    var needCrit = diag.gaps.crit;
    var picks = [];
    var alreadyOn = [];
    var coverAcc = 0;
    var coverCrit = 0;

    var calcState = (global.TWState && global.TWState.getCalcState) ? global.TWState.getCalcState() : null;
    var preset = diag.snapshot.preset;
    var inner = (preset && preset.inner) || {};
    var activeHitBuffs = (preset && preset.doping && preset.doping.hitBuffs) || (calcState && calcState.hitBuffs) || {};
    var excavationOn = preset ? inner.excavation : calcState && calcState.bonuses && calcState.bonuses.excavation;
    var baseDex = preset ? diag.snapshot.hitBaseDex : Number(calcState && calcState.baseDex) || 310;
    var baseAgi = preset ? diag.snapshot.hitBaseAgi : Number(calcState && calcState.baseAgi) || 310;
    var pool = [
      { id: "excavation", bonusKey: "excavation", hitBuffId: "excavation", name: "발굴지 중앙 비석", acc: 140, crit: 140, critScale: "final", cost: "무료(일퀘)", tier: 1 },
      { id: "runeHit", hitBuffId: "runeHit", name: "룬 스킬 · 예리한 눈", acc: 30, crit: 0, critScale: "stat", cost: "무료(룬)", tier: 1 },
      { id: "crown", hitBuffId: "crown", name: "크라운 내실 (DEX +20)", acc: 20, crit: 0, critScale: "stat", cost: "어비스 훈장", tier: 1 },
      { id: "isabelHitSpecial", hitBuffId: "isabelHitSpecial", name: "이자벨의 특선 묘약 · 명중", acc: 80, crit: 0, critScale: "stat", cost: "저가 도핑", tier: 2 },
      { id: "insightXL", hitBuffId: "insightXL", name: "통찰의 비약 · 특대 (DEX +200)", acc: 200, crit: 0, critScale: "stat", cost: "저가 도핑", tier: 2 },
      { id: "trust", hitBuffId: "trust", name: "改-신뢰의 물약 (올스탯 +34)", acc: 34, crit: 68, critScale: "final", cost: "신뢰작", tier: 2 },
      { id: "isabelBless", hitBuffId: "isabelBless", name: "이자벨의 비법 · 비율 능력치 (DEX/AGI +10%)", acc: Math.floor(baseDex * 0.1), crit: Math.floor(baseAgi * 0.1) * 2, critScale: "final", cost: "저가 도핑", tier: 2 },
      { id: "isabelRatioSpecial", hitBuffId: "isabelRatioSpecial", name: "이자벨의 특선 묘약 · 비율 능력치 (DEX/AGI +50%)", acc: Math.floor(baseDex * 0.5), crit: Math.floor(baseAgi * 0.5) * 2, critScale: "final", cost: "도핑", tier: 3 },
      { id: "isabelStatSpecial", hitBuffId: "isabelStatSpecial", name: "이자벨의 특선 묘약 · 고정 능력치 (올스탯 +100)", acc: 100, crit: 200, critScale: "final", cost: "도핑", tier: 3 }
    ];

    for (var i = 0; i < pool.length; i++) {
      var item = pool[i];
      var isOn = activeHitBuffs[item.hitBuffId] ||
        (item.id === "excavation" && excavationOn) ||
        (item.id === "crown" && Number(inner.crownStat) > 0);
      if (isOn) {
        alreadyOn.push(item);
        continue;
      }
      if (coverAcc >= needAcc && coverCrit >= needCrit) break;
      if ((needAcc > coverAcc && item.acc > 0) || (needCrit > coverCrit && item.crit > 0)) {
        coverAcc += item.acc;
        coverCrit += item.crit;
        picks.push(Object.assign({}, item, { cumAcc: coverAcc, cumCrit: coverCrit }));
      }
    }

    var remAcc = Math.max(0, needAcc - coverAcc);
    var remCrit = Math.max(0, needCrit - coverCrit);

    return {
      targetId: diag.id,
      targetName: diag.name,
      needAcc: needAcc,
      needCrit: needCrit,
      coverAcc: coverAcc,
      coverCrit: coverCrit,
      remainingAcc: remAcc,
      remainingCrit: remCrit,
      solvableByBuffsOnly: remAcc === 0 && remCrit === 0,
      buffs: picks,
      alreadyOn: alreadyOn,
      capWarnings: diag.snapshot.buffWarnings,
      caps: BUFF_CAPS
    };
  }

  function recommendCostEffectiveUpgrades(targetId, budgetEok, opts) {
    var options = opts || {};
    var burningMode = options.burningMode === "noburning" ? "noburning" : "burning";
    var spendStyle = ["f2p_min", "value", "fast_seed"].indexOf(options.spendStyle) >= 0 ? options.spendStyle : "value";
    var budget = Math.max(0, Number(budgetEok) || 0);
    var diag = diagnoseTarget(targetId, options);
    if (!diag) return null;

    var snap = diag.snapshot;
    var audit = diagnoseWeakestSlots(options.profile);
    var costs = getEffectiveCostsEok(options.customCostsEok);
    var candidates = [];

    if (audit.polishOff && audit.polishOff.length) {
      candidates.push({
        id: "upg_polish_all",
        title: "미적용 슬롯 연마/광택 켜기 (" + audit.polishOff.slice(0, 3).join("·") + ")",
        costEok: 0,
        gainText: "시드 최소 · 즉시 장비 스탯 및 계수 상승",
        score: 102,
        tag: "0원 즉시",
        actionTab: "build-loadout",
        p3Op: { type: "polish_all" }
      });
    }

    if (audit.noEnchant && audit.noEnchant.length) {
      candidates.push({
        id: "upg_primary_max",
        title: "노작 부위 주스탯 한계작 전환 (" + audit.noEnchant.slice(0, 3).join("·") + ")",
        costEok: spendStyle === "f2p_min" ? 0 : 15,
        gainText: "장비 주스탯·명중·크리 대폭 상승",
        score: 96,
        tag: "효율 최상",
        actionTab: "build-loadout",
        p3Op: { type: "primary_max", slots: audit.noEnchant }
      });
    }

    if (diag.gaps.acc > 0 || diag.gaps.crit > 0) {
      candidates.push({
        id: "upg_excavation_crown",
        title: "발굴지 비석(+140) & 주간 크라운(DEX/AGI +100)",
        costEok: 0,
        gainText: "명중 +240 / 크리 +340 (시드 0원)",
        score: 100,
        tag: "무자본 1순위",
        actionTab: "calc-inner"
      });
    }

    if (spendStyle === "f2p_min") {
      var elsoInfo = snap.farming && snap.farming.elso
        ? ("이번 주 잔여 " + snap.farming.elso.remainingWeekly.toLocaleString("ko-KR") + " ELSO")
        : "주간 ELSO 상한 확보";
      candidates.push({
        id: "upg_f2p_elso_route",
        title: "ELSO 방구차(팔색조/대장간) + 어밴던 5밴던 자급 루트",
        costEok: 0,
        gainText: elsoInfo + " · 코어/태청금액신단 자급으로 시드 절감",
        score: 98,
        tag: "시드 최소",
        actionTab: "calc-farming"
      });
    }

    var minSetRank = 99;
    FIVE_SET_SLOTS.forEach(function (sk) {
      var r = snap.slotTiers[sk] || 0;
      if (r < minSetRank) minSetRank = r;
    });

    if (burningMode === "noburning" && !snap.hasEventAquilus && minSetRank < 3) {
      candidates.push({
        id: "upg_aquilus_5set",
        title: "아퀼루스 5셋 떡작 + +12 왕국/네냐플 갑옷",
        costEok: Number(costs.aquilus_5set) || 70,
        gainText: "노버닝 기본 생존/명중 기반 완성",
        score: 88,
        tag: "노버닝 필수",
        actionTab: "calc-equipment"
      });
    } else if (snap.hasEventAquilus) {
      candidates.push({
        id: "upg_skip_aquilus",
        title: "[E] 眞-아퀼루스 유지 (일반 아퀼 중복 제작 스킵)",
        costEok: 0,
        gainText: "지원 고정 장비로 이클6까지 직행 → 시드 약 70억 절약",
        score: 95,
        tag: "버닝 절약",
        actionTab: "calc-acc"
      });
    }

    if (snap.isMr && (snap.slotTiers["투구"] || 0) < 5) {
      candidates.push({
        id: "upg_eclipse_helm_mr",
        title: "이클립스 헬름(투구) 우선 제작 (MR 계열 1순위)",
        costEok: costs.eclipse_helm,
        gainText: "마방(MR) +100 이상 대폭 상승 · 아페테리아 컷 직결",
        score: 92,
        tag: "MR 최우선",
        actionTab: "calc-equipment",
        p3Op: { type: "tier_slot", slot: "투구", tierName: "이클립스" }
      });
    }

    if (snap.isHybrid && (snap.slotTiers["무기"] || 0) < 5) {
      candidates.push({
        id: "upg_hybrid_weapon",
        title: (snap.style === "MBLADE" ? "마검" : "물복") + " 상위 무기(이클립스/세크리드) 떡작 우선",
        costEok: costs.eclipse_weapon,
        gainText: "복합 4.2/4.2 가중치로 무기 업그레이드 딜 체감 최상",
        score: 91,
        tag: "복합 1순위",
        actionTab: "calc-damage",
        p3Op: { type: "tier_slot", slot: "무기", tierName: "이클립스" }
      });
    }

    if (diag.gaps.acc > 0 || diag.gaps.crit > 0) {
      candidates.push({
        id: "upg_shinjo_relic",
        title: "신조의 렐릭 DEX/AGI 150~200 강화 (주간 상승권)",
        costEok: Number(costs.shinjo_relic) || 25,
        gainText: "명중 +150~200 / 크리 +300~400",
        score: 90,
        tag: "명중 가성비",
        actionTab: "calc-inner"
      });
    }

    if (snap.coreSum < 210) {
      candidates.push({
        id: "upg_core_master",
        title: "어비스/이클립스 주스탯 코어 6부위 강화 (ELSO 병행)",
        costEok: spendStyle === "f2p_min" ? 0 : (Number(costs.core_master) || 40),
        gainText: "최종 대미지 +5% · 감정 격리실 코어 합 210+ 기반",
        score: 86,
        tag: "내실 핵심",
        actionTab: "calc-inner"
      });
    }

    if (spendStyle === "fast_seed") {
      candidates.push({
        id: "upg_fast_siena_ench",
        title: "시에나 8부위 증폭 + 주스탯 한계작 (+14/+14 주문서)",
        costEok: Number(costs.siena_set) || 120,
        gainText: "시간 단축 · 즉시 딜·계수 컷 돌파 (시드 투자형)",
        score: 94,
        tag: "빠른 진입",
        actionTab: "calc-encrypt"
      });
      candidates.push({
        id: "upg_fast_sacred_coin",
        title: "세크리드 완제/주화 구매 (에타 41+ 주화단 가속)",
        costEok: costs.sacred_weapon,
        gainText: "주화 50개 대기 없이 즉시 세크리드 구간 진입",
        score: 89,
        tag: "빠른 진입",
        actionTab: "calc-farming"
      });
    }

    if (diag.gaps.eta > 0) {
      candidates.push({
        id: "upg_eta_leveling",
        title: "에타 Lv." + snap.etaLv + " → Lv." + diag.req.eta + " 육성 (대장간·라피스·의뢰서)",
        costEok: spendStyle === "fast_seed" ? 30 : 0,
        gainText: "입장 조건 충족 + 에타 맥뎀 캡 확장 + 주간 ELSO 상한 상승",
        score: 93,
        tag: "입장 필수",
        actionTab: "calc-eta"
      });
    }

    candidates.forEach(function (c) {
      if (spendStyle === "f2p_min" && c.costEok > 0) c.score -= 12;
      if (spendStyle === "fast_seed" && c.costEok > 0 && c.tag === "빠른 진입") c.score += 6;
    });

    candidates.sort(function (a, b) { return b.score - a.score; });

    var picked = [];
    var overBudget = [];
    var spent = 0;
    for (var i = 0; i < candidates.length; i++) {
      var item = candidates[i];
      if (item.costEok === 0 || (budget > 0 && spent + item.costEok <= budget)) {
        picked.push(item);
        spent += item.costEok;
      } else if (budget === 0 && item.costEok > 0) {
        overBudget.push(item);
      } else {
        overBudget.push(item);
      }
    }

    var nextOverCost = overBudget.length ? overBudget[0].costEok : 0;
    var remainBudget = Math.max(0, budget - spent);
    var shortfall = Math.max(0, nextOverCost - remainBudget);
    var weeksNeeded = shortfall > 0 ? Math.ceil(shortfall / Math.max(1, snap.weeklySeedEok)) : 0;

    return {
      targetName: diag.name,
      budgetEok: budget,
      burningMode: burningMode,
      spendStyle: spendStyle,
      estimatedSpendEok: spent,
      remainingBudgetEok: remainBudget,
      weeklySeedEok: snap.weeklySeedEok,
      weeksForNext: weeksNeeded,
      recommendations: picked,
      overBudget: overBudget.slice(0, 3)
    };
  }

  function simulateVirtualUpgradeToP3(targetId, opts) {
    if (!global.TWState || !global.TWState.getBuildState) {
      return { ok: false, reason: "TWState가 로드되지 않았습니다." };
    }
    var b = global.TWState.getBuildState();
    var base = b.presets && b.presets[String(b.activePreset || 1)];
    if (!base) return { ok: false, reason: "현재 활성 세팅(P1)을 찾지 못했습니다." };

    var before = (global.TWBuild && global.TWBuild.evaluateBuild) ? global.TWBuild.evaluateBuild(base) : null;
    var copy = JSON.parse(JSON.stringify(base));
    var appliedDesc = [];

    // 1) Turn ON polish & luster on equipped slots
    var polished = 0;
    var maxed = 0;
    if (copy.slots) {
      CORE_SLOTS.forEach(function (sk) {
        var s = copy.slots[sk];
        if (!s || !s.itemId || sk === "아티팩트" || sk === "효과") return;
        if (!s.polished) { s.polished = true; polished++; }
        if (!s.enchantMode || s.enchantMode === "none") {
          var it = getItemById(s.itemId);
          if (it && !it.fixedSpec) {
            s.enchantMode = "primary_max";
            maxed++;
            if (global.TWBuild && typeof global.TWBuild.applyItemToBuildSlot === "function") {
              var calcTypes = (global.TW_FALLBACK_DATA && global.TW_FALLBACK_DATA.calcDamage && global.TW_FALLBACK_DATA.calcDamage.calcTypes) || [];
              var cfg = calcTypes.find(function (t) { return t.id === copy.calcType; }) || calcTypes[0];
              if (cfg) {
                try { global.TWBuild.applyItemToBuildSlot(s, it, cfg, "primary_max"); } catch (_) {}
              }
            }
          }
        }
      });
    }
    if (polished > 0) appliedDesc.push("연마/광택 ON (" + polished + "부위)");
    if (maxed > 0) appliedDesc.push("주스탯 한계작 (" + maxed + "부위)");

    // 2) If nothing was upgraded via polish/enchant, simulate bumping shinjo relic stats (real schema keys)
    if (!appliedDesc.length) {
      if (copy.inner) {
        copy.inner.relicStat = Math.max(Number(copy.inner.relicStat) || 0, 150);
        copy.inner.relicAcc = Math.max(Number(copy.inner.relicAcc) || 0, 17);
        appliedDesc.push("신조 렐릭 스탯 +150 / 기본 명중 +17 가상 적용");
      } else {
        appliedDesc.push("현재 세팅 복제 (" + (targetId || "비교용") + ")");
      }
    }

    copy.name = (base.name || "내 세팅") + " → 가상(" + (targetId || "업글") + ")";
    b.presets["3"] = copy;
    b.compareA = Number(b.activePreset || 1);
    if (b.compareA === 3) b.compareA = 1;
    b.compareB = 3;
    global.TWState.saveBuildState(b);

    var after = (global.TWBuild && global.TWBuild.evaluateBuild) ? global.TWBuild.evaluateBuild(copy) : null;
    var dAcc = (before && after) ? Math.round((after.totals.acc || 0) - (before.totals.acc || 0)) : 0;
    var dCrit = (before && after) ? Math.round((after.totals.crit || 0) - (before.totals.crit || 0)) : 0;
    var dCoeff = (before && after) ? Math.round((after.totals.totalCoeff || 0) - (before.totals.totalCoeff || 0)) : 0;

    return {
      ok: true,
      appliedDesc: appliedDesc,
      delta: { acc: dAcc, crit: dCrit, coeff: dCoeff }
    };
  }

  function buildActionPlan(targetId, opts) {
    var options = opts || {};
    var diag = diagnoseTarget(targetId, options) || detectNextTarget(options.profile);
    if (!diag) return null;
    var buffRec = recommendBuffsForTarget(diag.id, options);
    var upgRec = recommendCostEffectiveUpgrades(diag.id, options.budgetEok != null ? options.budgetEok : 100, options);
    var audit = diagnoseWeakestSlots(options.profile);

    var steps = [];
    // Phase 1: 선행 퀘스트 · 에타 레벨
    diag.gaps.missingQuests.forEach(function (qid) {
      steps.push({
        id: "q_" + qid,
        phase: 1,
        title: "선행 퀘스트 완료: " + getQuestName(qid),
        autoDone: false,
        linkType: "quest",
        linkTarget: qid
      });
    });
    if (diag.req.eta > 0) {
      steps.push({
        id: "eta_" + diag.req.eta,
        phase: 1,
        title: "에타 Lv." + diag.req.eta + " 달성 (현재 Lv." + diag.snapshot.etaLv + ")",
        autoDone: diag.gaps.eta === 0,
        linkType: "calc",
        linkTarget: "calc-eta"
      });
    }
    // Phase 2: 0원/저비용 즉시 보완 + 명중/크리 컷
    if (audit.polishOff && audit.polishOff.length) {
      steps.push({
        id: "p2_polish",
        phase: 2,
        title: "연마/광택 누락 " + audit.polishOff.length + "부위 켜기 (" + audit.polishOff.slice(0, 3).join("·") + ")",
        autoDone: false,
        linkType: "build",
        linkTarget: "build-loadout"
      });
    }
    if (diag.req.acc > 0) {
      steps.push({
        id: "acc_" + diag.req.acc,
        phase: 2,
        title: "명중 " + diag.req.acc.toLocaleString("ko-KR") + " 달성 (현재 " + diag.snapshot.acc.toLocaleString("ko-KR") + ")",
        autoDone: diag.gaps.acc === 0,
        linkType: "calc",
        linkTarget: "calc-acc"
      });
    }
    if (diag.req.crit > 0) {
      steps.push({
        id: "crit_" + diag.req.crit,
        phase: 2,
        title: "크리티컬 " + diag.req.crit.toLocaleString("ko-KR") + " 달성 (현재 " + diag.snapshot.crit.toLocaleString("ko-KR") + ")",
        autoDone: diag.gaps.crit === 0,
        linkType: "calc",
        linkTarget: "calc-acc"
      });
    }
    // Phase 3: 예산 내 핵심 업그레이드 TOP 3
    (upgRec ? upgRec.recommendations.slice(0, 3) : []).forEach(function (u) {
      steps.push({
        id: u.id,
        phase: 3,
        title: u.title + (u.costEok > 0 ? (" (약 " + u.costEok + "억)") : " (무자본)"),
        autoDone: false,
        linkType: "calc",
        linkTarget: u.actionTab || "calc-inner"
      });
    });
    // Phase 4: 장기 육성 / 예산 초과분 파밍 기간
    if (upgRec && upgRec.overBudget && upgRec.overBudget.length) {
      var nxt = upgRec.overBudget[0];
      steps.push({
        id: "p4_farm_" + nxt.id,
        phase: 4,
        title: "장기 목표: " + nxt.title + " (약 " + nxt.costEok + "억" + (upgRec.weeksForNext > 0 ? (" · 주 " + upgRec.weeklySeedEok + "억 기준 약 " + upgRec.weeksForNext + "주") : "") + ")",
        autoDone: false,
        linkType: "calc",
        linkTarget: "calc-farming"
      });
    }

    return {
      targetId: diag.id,
      targetName: diag.name,
      diagnosis: diag,
      buffs: buffRec,
      upgrades: upgRec,
      audit: audit,
      steps: steps
    };
  }

  function evaluateSavedPlan(plan, profile) {
    if (!plan || !plan.targetId) return buildActionPlan(null, { profile: profile });
    var built = buildActionPlan(plan.targetId, {
      profile: profile,
      budgetEok: plan.budgetEok,
      burningMode: plan.burningMode,
      spendStyle: plan.spendStyle,
      customCostsEok: plan.customCostsEok,
      customCuts: plan.customCuts
    });
    if (!built) return null;
    var manualDone = Array.isArray(plan.manualDoneIds) ? plan.manualDoneIds : [];
    built.steps.forEach(function (st) {
      st.done = Boolean(st.autoDone || manualDone.indexOf(st.id) >= 0);
    });
    return built;
  }

  function recommendAbilitiesAndOptions(profile) {
    var snap = getCharSnapshot(profile);
    var style = snap.style || "STAB";
    var styleMap = {
      STAB: { label: "찌르기 (STAB)", primary: "STAB", wpnAbil: ["초월-예리한 칼날", "초월-날카로움"], optKey: "찌르기 공격력" },
      HACK: { label: "베기 (HACK)", primary: "HACK", wpnAbil: ["초월-강인한 칼날", "초월-파괴"], optKey: "베기 공격력" },
      PHYSICAL_HYBRID: { label: "물리 복합 (STAB+HACK)", primary: "STAB+HACK", wpnAbil: ["초월-예리·강인", "초월-균형"], optKey: "찌르기/베기 복합" },
      MBLADE: { label: "마법 베기 (HACK+INT)", primary: "HACK+INT", wpnAbil: ["초월-마검의 힘", "초월-파괴"], optKey: "베기/마법공격력" },
      MATK: { label: "마법 공격 (INT)", primary: "INT", wpnAbil: ["초월-마법의 힘", "초월-지혜"], optKey: "마법 공격력" },
      MR: { label: "마법 방어 (MR)", primary: "MR", wpnAbil: ["초월-신성한 힘", "초월-수호"], optKey: "마법 방어력" }
    };
    var meta = styleMap[style] || styleMap.STAB;
    return {
      job: snap.job,
      styleLabel: meta.label,
      primaryStat: meta.primary,
      abilities: [
        { slot: "무기", picks: meta.wpnAbil.concat(["(上) 가성비 대체"]) },
        { slot: "갑옷·투구", picks: ["초월-수호(생존)", "초월-정확(명중 보완)"] },
        { slot: "아티팩트·손목", picks: ["초월-치명(크리티컬)", "전설 어빌리티(최종)"] }
      ],
      options: [
        { slot: "무기 · 손목", detail: meta.optKey + " · 명중 · 크리티컬 우선" },
        { slot: "투구 · 머리 · 손", detail: "주스탯(" + meta.primary + ") + 명중/크리 보정 (이솔렛은 서브무기 예외 적용)" },
        { slot: "갑옷 · 몸 · 다리 · 효과", detail: "생존력(HP/방어) + 추가 대미지/스탯 유효 3줄" }
      ],
      moncard: "11랭 금카 기준: 3특정속성 · 3호기심 · 3약점포착 · 3최후의일격 · 2식탐 · 4이속 · 4전투준비 · 4레어"
    };
  }

  function recommendTimeRoutine(text, profile) {
    var snap = getCharSnapshot(profile);
    var t = String(text || "");
    var focus = "all";
    if (/30분/.test(t)) focus = "30m";
    else if (/1시간/.test(t)) focus = "1h";
    else if (/2시간|풀숙제|풀\s*숙제|전체/.test(t)) focus = "full";

    var tiers = [
      { key: "30m", title: "30분 압축 루트", est: "약 25~30분", reward: "일일 재료 · 시드",
        candidates: [["eta_system", "에타 라피스 일퀘"], ["mercurial_selion", "머큐리얼 케이브"],
          ["eclipse_lokagos", "이클립스 6보스"], ["excavation", "발굴지 일퀘"]] },
      { key: "1h", title: "1시간 표준 루트", est: "약 55~70분", reward: "일일 재료 · 주간 보스",
        candidates: [["catacomb_hekate", "망각의 카타콤"], ["abyss_deep_vi", "어비스 심층"],
          ["shinjo_hard", "신조의 둥지 (어려움)"], ["orly_hell_boss", "오를리 방어전 (지옥)"],
          ["army_training", "군대 훈련소"], ["apeteria_normal", "아페테리아 (일반)"]] },
      { key: "full", title: "2시간 주간 루트", est: "약 2시간", reward: "주간 보상 · 코어 재료",
        candidates: [["emotion_chamber", "감정 격리실"], ["siokahn_odin", "시오칸하임 오딘 토벌전"],
          ["abyss_coremaster", "어비스 코어마스터"], ["joy_normal_boss", "추종하는 환희"],
          ["sorrow_normal_boss", "응시하는 슬픔"], ["void_realm_mob", "공허의 영역"]] }
    ];
    var selected = [];
    var recommendations = [];
    var items = [];
    var excluded = [];
    tiers.some(function (tier) {
      tier.candidates.forEach(function (candidate) {
        var entry = evaluateTargetEntry(candidate[0], snap);
        if (entry.status === "solo_ready" || entry.status === "party_recommended") {
          var content = global.TWRoutine.getContent(candidate[0]);
          recommendations.push({ id: candidate[0], questId: content.quest && content.quest.id,
            name: candidate[1], status: entry.status, badge: entry.badge });
          items.push(candidate[1] + (entry.status === "party_recommended" ? " (파티 도움 권장)" : ""));
        } else {
          excluded.push({ name: candidate[1], status: entry.status, badge: entry.badge, reason: entry.reason });
        }
      });
      tier.items = items.slice();
      tier.recommendations = recommendations.slice();
      tier.excluded = excluded.slice();
      if (focus === "all" || focus === tier.key) selected.push(tier);
      return focus === tier.key;
    });
    tiers = selected;
    return {
      acc: snap.acc,
      etaLv: snap.etaLv,
      focus: focus,
      tiers: tiers
    };
  }

  function getHomeRoutine(text, profile, summary) {
    var result = recommendTimeRoutine(text, profile);
    var tier = result.tiers[result.tiers.length - 1];
    var seen = {};
    var rows = (summary && summary.rows) || [];
    function isDone(id) {
      if (!id) return false;
      var row = rows.filter(function (candidate) { return candidate.quest.id === id; })[0];
      if (row) return row.isDoneToday;
      return (profile.dailyDoneIds || []).indexOf(id) >= 0 || (profile.weeklyDoneIds || []).indexOf(id) >= 0;
    }
    var picks = tier ? tier.recommendations.slice() : [];
    if (result.focus === "full") {
      rows.forEach(function (row) {
        if (row.elig.status === "solo_ready" || row.elig.status === "party_recommended") {
          picks.push({ id: row.quest.id, questId: row.quest.id, name: row.quest.name,
            status: row.elig.status, badge: row.elig.badge });
        }
      });
    }
    var allowCarry = global.TWState.getRoutineState(profile).allowCarry !== false;
    return picks.filter(function (pick) {
      var id = pick.questId || pick.id;
      if (seen[id] || isDone(id) || (!allowCarry && pick.status === "party_recommended")) return false;
      seen[id] = true;
      return true;
    }).slice(0, 3);
  }

  function analyzeCrownFastRoute(profile) {
    var base = { content: 0, item: 0, exp: 0, baseTotal: 0, extra: 0, done: false };
    if (global.TWHomeChecklist && typeof global.TWHomeChecklist.getActiveSummary === "function") {
      try {
        var hs = global.TWHomeChecklist.getActiveSummary();
        if (hs && hs.prog && hs.prog.crown) base = hs.prog.crown;
      } catch (_) {}
    }
    var remContent = Math.max(0, 30000 - (base.content || 0));
    var remItem = Math.max(0, 10000 - (base.item || 0));
    var remExp = Math.max(0, 10000 - (base.exp || 0));
    return {
      crown: base,
      remainingTotal: Math.max(0, 50000 - (base.baseTotal || 0)),
      buckets: [
        { label: "콘텐츠 완료 (한도 30,000)", cur: base.content || 0, max: 30000, rem: remContent, tip: "일일·주간 보스(이클6·아페·오방베스·신조) 클리어 누적" },
        { label: "아이템 전환 (한도 10,000)", cur: base.item || 0, max: 10000, rem: remItem, tip: "남는 던전 재료/잡템을 주간 전환 UI(Alt+W)로 제출" },
        { label: "경험치 전환 (한도 10,000)", cur: base.exp || 0, max: 10000, rem: remExp, tip: "경험의 정수 · 훈련소 보상 등으로 100억 경험치 전환" }
      ],
      extras: "별도 한도: 아페테리아(어려움) +3,500 · 최후의 결전 +4,000"
    };
  }

  function lookupGlossaryOrDrop(text) {
    var raw = String(text || "").trim();
    var cleaned = raw
      .replace(/어디서\s*(?:캐|얻|구하|나와|드랍)\??|수급처|드랍처|뭐야|무슨\s*뜻|약어|용어|알려줘|찾아줘|\?/g, "")
      .trim();
    var q = normText(cleaned || raw);
    var gd = (global.TW_FALLBACK_DATA && global.TW_FALLBACK_DATA.glossaryDrops) || {};
    var gList = Array.isArray(gd.glossary) ? gd.glossary : [];
    var dList = Array.isArray(gd.dropSources) ? gd.dropSources : [];
    var matches = [];

    function scoreText(arr) {
      for (var i = 0; i < arr.length; i++) {
        var n = normText(arr[i]);
        if (!n || !q) continue;
        if (n === q) return 100;
        if (n.indexOf(q) >= 0) return 80;
        if (q.indexOf(n) >= 0 && n.length >= 2) return 60;
      }
      return 0;
    }

    dList.forEach(function (d) {
      var sc = scoreText([d.itemName].concat(d.aliases || []));
      if (sc > 0) {
        matches.push({
          score: sc + 5,
          kind: "수급처",
          title: d.itemName,
          summary: (d.sources || []).join(" · "),
          note: d.tip || d.note || ""
        });
      }
    });
    gList.forEach(function (g) {
      var sc = scoreText([g.term].concat(g.aliases || []));
      if (sc > 0) {
        matches.push({
          score: sc,
          kind: "용어",
          title: g.term,
          summary: g.summary || "",
          note: g.detail || ""
        });
      }
    });
    matches.sort(function (a, b) { return b.score - a.score; });

    return {
      query: cleaned || raw,
      matches: matches.slice(0, 4),
      popular: (gd.popularQueries || []).slice(0, 6)
    };
  }

  function recommendJobs(text) {
    return {
      groups: [
        { role: "무자본 · 쌩뉴비 입문", picks: ["이스핀", "보리스", "티치엘", "나야트레이"], tip: "조작이 단순하고 범위기·생존기가 안정적인 캐릭터부터 시작하세요." },
        { role: "사냥 · 광역 파밍", picks: ["루시안", "벤야", "시벨린", "막시민"], tip: "범위 타격과 기동력이 좋아 일일 파밍 · ELSO 사냥 효율이 높습니다." },
        { role: "보스 · 엔드 고점", picks: ["보리스", "란지에", "예프넨", "리체"], tip: "이클립스 이후 단일 딜 고점과 연마 효율을 중시할 때 유리합니다." },
        { role: "파티 시너지 · 마방/서폿", picks: ["티치엘", "아나이스", "조슈아", "클로에"], tip: "주화단·아페테리아 파티에서 디버프/유틸/마방 역할 수요가 꾸준합니다." }
      ],
      note: "공격 타입(물리 단일/복합 · 마법 · 마방)에 따라 무기/부가옵션 예산 편차가 크므로, 에타 순위·통계에서 최근 인구 추이도 함께 확인하세요."
    };
  }

  function init(cfg) {
    if (cfg && cfg.data && typeof cfg.data === "object") _data = cfg.data;
  }

  global.TWAdvisorEngine = {
    BUFF_CAPS: BUFF_CAPS,
    DEFAULT_COST_LABELS: DEFAULT_COST_LABELS,
    init: init,
    getData: getData,
    getEffectiveCostsEok: getEffectiveCostsEok,
    getCharSnapshot: getCharSnapshot,
    classifyIntent: classifyIntent,
    getTargetById: getTargetById,
    resolveTargetFromText: resolveTargetFromText,
    diagnoseTarget: diagnoseTarget,
    diagnoseWeakestSlots: diagnoseWeakestSlots,
    detectNextTarget: detectNextTarget,
    getHomeGoal: getHomeGoal,
    getHomeRoutine: getHomeRoutine,
    recommendBuffsForTarget: recommendBuffsForTarget,
    recommendCostEffectiveUpgrades: recommendCostEffectiveUpgrades,
    recommendAbilitiesAndOptions: recommendAbilitiesAndOptions,
    recommendTimeRoutine: recommendTimeRoutine,
    analyzeCrownFastRoute: analyzeCrownFastRoute,
    lookupGlossaryOrDrop: lookupGlossaryOrDrop,
    recommendJobs: recommendJobs,
    simulateVirtualUpgradeToP3: simulateVirtualUpgradeToP3,
    buildActionPlan: buildActionPlan,
    evaluateSavedPlan: evaluateSavedPlan
  };
})(window);
