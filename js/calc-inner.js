/* TalesWeaver DB - #11 Inner Progression Calculator (내실 계산기)
 * Aggregates catalog, daily/weekly homework, upgrade counts, material quantities, and expected costs
 * for Core, Relic, Soul Link (10), Eta (1->100), Excavation Stele, Siena Amp, and Weekly Homework.
 * Build-free plain global script (window.TWCalcInner) compatible with file:// and static hosting.
 */
(function (global) {
  "use strict";

  var MATERIAL_META = [
    { key: "exp_essence", label: "경험의 정수", unit: "개", priceKey: "exp_essence" },
    { key: "hinden_powder", label: "힌덴의 가루", unit: "개", priceKey: "hinden_powder" },
    { key: "shiny_stone", label: "빛나는 장비 강화석", unit: "개", priceKey: "shiny_stone" },
    { key: "soul_point", label: "소울 포인트", unit: "P", priceKey: "soul_point" },
    { key: "core_powder", label: "코어 가루", unit: "개", priceKey: "core_powder" },
    { key: "core_crystal", label: "코어 결정", unit: "개", priceKey: "core_crystal" },
    { key: "ruina_lapis", label: "루이나 라피스", unit: "개", priceKey: "ruina_lapis" },
    { key: "ruina_gemma", label: "루이나 젬마", unit: "개", priceKey: "ruina_gemma" },
    { key: "genero_gemma", label: "제네로 젬마", unit: "개", priceKey: "genero_gemma" },
    { key: "aeonis_lapis", label: "에오니스 라피스", unit: "개", priceKey: "aeonis_lapis" },
    { key: "withered_flower", label: "레이티아의 시든 꽃", unit: "개", priceKey: "withered_flower" },
    { key: "architect_ring", label: "설계자의 반지", unit: "개", priceKey: "architect_ring" }
  ];

  var MAT_NAME_TO_KEY = {
    "경험의 정수": "exp_essence",
    "힌덴의 가루": "hinden_powder",
    "빛나는 장비 강화석": "shiny_stone",
    "소울 포인트": "soul_point",
    "코어 가루": "core_powder",
    "코어 결정": "core_crystal",
    "엘소": "elso",
    "루이나 라피스": "ruina_lapis",
    "루이나 젬마": "ruina_gemma",
    "제네로 젬마": "genero_gemma",
    "에오니스 라피스": "aeonis_lapis",
    "레이티아의 시든 꽃": "withered_flower",
    "설계자의 반지": "architect_ring"
  };

  var _innerData = null;
  var _simData = null;
  var _infoPages = null;
  var _bound = false;
  var _hostEl = null;
  var _callbacks = {
    onJumpToQuest: function () {},
    onOpenInfoTab: function () {},
    onToast: function () {}
  };

  function esc(str) {
    if (global.TWGraph && global.TWGraph.escapeHtml) return global.TWGraph.escapeHtml(str);
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function fmtNum(n) {
    var v = Number(n);
    if (!Number.isFinite(v)) return "0";
    return Math.round(v).toLocaleString("ko-KR");
  }

  function fmtEokFromMan(manVal) {
    var v = Number(manVal) || 0;
    if (!Number.isFinite(v) || Math.abs(v) < 0.01) return "0억";
    var eok = v / 10000;
    if (eok >= 1) return eok.toLocaleString("ko-KR", { minimumFractionDigits: eok >= 100 ? 0 : 2, maximumFractionDigits: 2 }) + "억";
    return fmtNum(v) + "만";
  }

  function parseCleanNum(str) {
    var s = String(str == null ? "" : str).replace(/,/g, "").replace(/개/g, "").replace(/%/g, "").trim();
    if (!s || s === "-") return 0;
    var n = Number(s);
    return Number.isFinite(n) ? n : 0;
  }

  function getInnerData() {
    if (_innerData && typeof _innerData === "object") return _innerData;
    var fb = global.TW_FALLBACK_DATA && global.TW_FALLBACK_DATA.calcInner;
    return fb && typeof fb === "object" ? fb : { catalog: [], excavation: { maxStat: 140, dailyColorPieces: 12, tiers: [] }, homework: {}, defaultPricesMan: {} };
  }

  function getSimData() {
    if (_simData && typeof _simData === "object") return _simData;
    var fb = global.TW_FALLBACK_DATA && global.TW_FALLBACK_DATA.simData;
    return fb && typeof fb === "object" ? fb : {};
  }

  function getInfoPages() {
    if (_infoPages && typeof _infoPages === "object") return _infoPages;
    var fb = global.TW_FALLBACK_DATA && global.TW_FALLBACK_DATA.infoPages;
    return fb && typeof fb === "object" ? fb : {};
  }

  function getCalcState() {
    if (global.TWState && global.TWState.getCalcState) return global.TWState.getCalcState();
    return {};
  }

  function getInnerState() {
    var calc = getCalcState();
    if (calc.inner && typeof calc.inner === "object") return calc.inner;
    return global.TWState && global.TWState.createDefaultInnerCalcState
      ? global.TWState.createDefaultInnerCalcState()
      : {
          payMode: "seed",
          discount20: false,
          enabled: { core: true, relic: true, soulLink: true, eta: false, excavation: true, siena: false, homework: true },
          core: { tier: "mercurial_abyss", count: 6, fromIdx: 0, toIdx: 24 },
          relic: { pendantFrom: 0, pendantTo: 10, braceletFrom: 0, braceletTo: 10 },
          soulLink: { items: [] },
          eta: { fromLv: 1, toLv: 41 },
          excavation: { statFrom: 0, statTo: 140, accFrom: 0, accTo: 140, critFrom: 0, critTo: 140, tier: "mid", dailyPieces: 12 },
          siena: { count: 10, fromLv: 1, toLv: 5 },
          homework: { runeFrom: 1, runeTo: 40, runeTp: true, crownOwned: 0, crownTarget: 5, emotionOwned: 0, emotionTarget: 60 },
          pricesMan: {}
        };
  }

  function saveInnerState(nextInner) {
    var calc = getCalcState();
    calc.inner = nextInner;
    if (global.TWState && global.TWState.saveCalcState) global.TWState.saveCalcState(calc);
    return nextInner;
  }

  function addMat(map, key, qty) {
    if (!key || !qty) return;
    var v = Number(qty) || 0;
    if (!Number.isFinite(v) || v <= 0) return;
    map[key] = (map[key] || 0) + v;
  }

  /* ==========================================================================
   * Individual Inner Calculation Engines
   * ========================================================================== */

  function getCoreStepsForTier(simCore, tierKey) {
    if (simCore && simCore.stepsByTier && Array.isArray(simCore.stepsByTier[tierKey])) {
      return simCore.stepsByTier[tierKey];
    }
    return (simCore && Array.isArray(simCore.steps)) ? simCore.steps : [];
  }

  function calcCore(coreState, discount20) {
    var sim = getSimData().core || { tiers: {}, steps: [] };
    var steps = getCoreStepsForTier(sim, coreState.tier);
    var tierObj = (sim.tiers && sim.tiers[coreState.tier]) || { label: "머큐리얼 / 어비스", seedMult: 1, elsoMult: 1 };
    var disc = discount20 ? (1 - (Number(sim.discountPct) || 20) / 100) : 1;
    var fromIdx = Math.max(0, Math.min(steps.length - 1, Math.round(Number(coreState.fromIdx) || 0)));
    var toIdx = Math.max(0, Math.min(steps.length - 1, Math.round(Number(coreState.toIdx) || 0)));
    var count = Math.max(1, Math.min(10, Math.round(Number(coreState.count) || 1)));

    if (toIdx <= fromIdx) {
      return { attempts: 0, seedMan: 0, elso: 0, perPartAttempts: 0, perPartSeedMan: 0, perPartElso: 0, stepsCount: 0 };
    }

    var perAtt = 0, perSeed = 0, perElso = 0;
    for (var i = fromIdx; i < toIdx; i++) {
      var st = steps[i];
      if (!st || !st.probPct) continue;
      var expTries = 100 / Number(st.probPct);
      perAtt += expTries;
      perSeed += expTries * (Number(st.seedMan) || 0) * (Number(tierObj.seedMult) || 1) * disc;
      perElso += expTries * (Number(st.elso) || 0) * (Number(tierObj.elsoMult) || 1) * disc;
    }

    return {
      attempts: perAtt * count,
      seedMan: perSeed * count,
      elso: perElso * count,
      perPartAttempts: perAtt,
      perPartSeedMan: perSeed,
      perPartElso: perElso,
      stepsCount: (toIdx - fromIdx) * count
    };
  }

  function calcRelicPart(steps, fromIdx, toIdx) {
    var f = Math.max(0, Math.min(steps.length - 1, Math.round(Number(fromIdx) || 0)));
    var t = Math.max(0, Math.min(steps.length - 1, Math.round(Number(toIdx) || 0)));
    if (t <= f) return { attempts: 0, seedMan: 0, elso: 0 };
    var att = 0, seed = 0, elso = 0;
    for (var i = f; i < t; i++) {
      var st = steps[i];
      if (!st || !st.probPct) continue;
      var tries = 100 / Number(st.probPct);
      att += tries;
      seed += tries * (Number(st.seedMan) || 0);
      elso += tries * (Number(st.elso) || 0);
    }
    return { attempts: att, seedMan: seed, elso: elso };
  }

  function calcRelic(relicState) {
    var sim = getSimData().relic || { steps: [] };
    var steps = Array.isArray(sim.steps) ? sim.steps : [];
    var pend = calcRelicPart(steps, relicState.pendantFrom, relicState.pendantTo);
    var brac = calcRelicPart(steps, relicState.braceletFrom, relicState.braceletTo);
    return {
      pendant: pend,
      bracelet: brac,
      attempts: pend.attempts + brac.attempts,
      seedMan: pend.seedMan + brac.seedMan,
      elso: pend.elso + brac.elso
    };
  }

  function calcSoulLink(slState) {
    var slPage = getInfoPages().soul_link || { tables: [] };
    var tables = Array.isArray(slPage.tables) ? slPage.tables : [];
    var cfgItems = (slState && Array.isArray(slState.items)) ? slState.items : [];
    var mats = {};
    var totalAttempts = 0;
    var totalElso = 0;
    var maxEtaReq = 0;
    var maxPowerReq = 0;
    var details = [];

    tables.forEach(function (tbl, idx) {
      var headers = tbl.headers || [];
      var rows = Array.isArray(tbl.rows) ? tbl.rows : [];
      var maxLv = rows.length;
      var mat1Name = headers[5] || "";
      var mat2Name = headers[6] || "";
      var mat1Key = MAT_NAME_TO_KEY[mat1Name] || "";
      var mat2Key = MAT_NAME_TO_KEY[mat2Name] || "";

      var cfg = cfgItems[idx] || { enabled: false, from: 1, to: Math.min(maxLv, 5) };
      var fromLv = Math.max(1, Math.min(maxLv, Math.round(Number(cfg.from) || 1)));
      var toLv = Math.max(1, Math.min(maxLv, Math.round(Number(cfg.to) || 1)));
      var rowAtt = 0, rowM1 = 0, rowM2 = 0, reqEta = 0, reqPow = 0;

      if (cfg.enabled && toLv > fromLv) {
        for (var r = fromLv; r < toLv; r++) {
          var row = rows[r];
          if (!row || !Array.isArray(row.cells)) continue;
          var prob = parseCleanNum(row.cells[1]) || 100;
          var tries = 100 / prob;
          var eta = parseCleanNum(row.cells[2]);
          var pow = parseCleanNum(row.cells[3]);
          var q1 = parseCleanNum(row.cells[5]);
          var q2 = parseCleanNum(row.cells[6]);
          rowAtt += tries;
          rowM1 += tries * q1;
          rowM2 += tries * q2;
          if (eta > reqEta) reqEta = eta;
          if (pow > reqPow) reqPow = pow;
        }
        totalAttempts += rowAtt;
        if (reqEta > maxEtaReq) maxEtaReq = reqEta;
        if (reqPow > maxPowerReq) maxPowerReq = reqPow;

        if (mat1Key === "elso") totalElso += rowM1;
        else addMat(mats, mat1Key, rowM1);
        if (mat2Key === "elso") totalElso += rowM2;
        else addMat(mats, mat2Key, rowM2);
      }

      details.push({
        idx: idx,
        heading: tbl.heading || ("소울 링크 " + (idx + 1)),
        enabled: Boolean(cfg.enabled),
        from: fromLv,
        to: toLv,
        maxLv: maxLv,
        mat1Name: mat1Name,
        mat2Name: mat2Name,
        mat1Qty: rowM1,
        mat2Qty: rowM2,
        attempts: rowAtt,
        reqEta: reqEta,
        reqPow: reqPow
      });
    });

    return { details: details, mats: mats, elso: totalElso, attempts: totalAttempts, maxEtaReq: maxEtaReq, maxPowerReq: maxPowerReq };
  }

  function calcEta(etaState) {
    var etaPage = getInfoPages().eta_info || { tables: [] };
    var t1 = (etaPage.tables && etaPage.tables[1]) || { rows: [] };
    var rows = Array.isArray(t1.rows) ? t1.rows : [];
    var rawFrom = (etaState.fromLv === "" || etaState.fromLv === null || etaState.fromLv === undefined || !Number.isFinite(Number(etaState.fromLv))) ? 1 : Number(etaState.fromLv);
    var rawTo = (etaState.toLv === "" || etaState.toLv === null || etaState.toLv === undefined || !Number.isFinite(Number(etaState.toLv))) ? 1 : Number(etaState.toLv);
    var fromLv = Math.max(0, Math.min(100, Math.round(rawFrom)));
    var toLv = Math.max(1, Math.min(100, Math.round(rawTo)));
    var mats = {};
    var expEok = 0;
    var seedEok = 0;

    // Single source of truth for 7 Eta materials from TWCalcPhaseA (calc-phase-a.json)
    var usedPhaseA = false;
    if (toLv > fromLv && global.TWCalcPhaseA && typeof global.TWCalcPhaseA.calculateEta === "function") {
      var paRes = global.TWCalcPhaseA.calculateEta({ eta: { fromLv: fromLv, toLv: toLv, sources: {} } });
      if (paRes && paRes.totals) {
        Object.keys(paRes.totals).forEach(function (k) { addMat(mats, k, paRes.totals[k]); });
        usedPhaseA = true;
      }
    }

    if (toLv > fromLv) {
      for (var lv = Math.max(1, fromLv); lv < toLv; lv++) {
        var row = rows[lv - 1];
        if (!row || !Array.isArray(row.cells)) continue;
        var c = row.cells;
        expEok += parseCleanNum(String(c[1] || "").replace(/억/g, ""));
        seedEok += parseCleanNum(String(c[2] || "").replace(/억/g, ""));
        if (!usedPhaseA) {
          var specialText = String(c[3] || "");
          if (specialText) {
            var re = /([가-힣\s]+?)\s*([0-9,]+)\s*개/g;
            var m;
            while ((m = re.exec(specialText)) !== null) {
              var nm = m[1].replace(/\+/g, "").trim();
              var key = MAT_NAME_TO_KEY[nm];
              if (key) addMat(mats, key, parseCleanNum(m[2]));
            }
          }
          addMat(mats, "exp_essence", parseCleanNum(c[4]));
        }
      }
    }

    return {
      fromLv: fromLv,
      toLv: toLv,
      levels: Math.max(0, toLv - fromLv),
      expEok: expEok,
      seedEok: seedEok,
      seedMan: seedEok * 10000,
      mats: mats
    };
  }

  function calcExcavation(excState) {
    var cfg = getInnerData().excavation || { maxStat: 140, dailyColorPieces: 12, tiers: [] };
    var tiers = Array.isArray(cfg.tiers) && cfg.tiers.length
      ? cfg.tiers
      : [{ id: "mid", label: "중급 조합 조각 (+1~2, 평균 +1.5)", avgGain: 1.5, piecesPerTry: 1, colorPiecesPerTry: 3 }];
    var tier = tiers.find(function (t) { return t.id === excState.tier; }) || tiers[1] || tiers[0];

    var statRem = Math.max(0, (Number(excState.statTo) || 0) - (Number(excState.statFrom) || 0));
    var accRem = Math.max(0, (Number(excState.accTo) || 0) - (Number(excState.accFrom) || 0));
    var critRem = Math.max(0, (Number(excState.critTo) || 0) - (Number(excState.critFrom) || 0));
    var totalRem = statRem + accRem + critRem;

    var attempts = totalRem > 0 ? Math.ceil(totalRem / (Number(tier.avgGain) || 1.5)) : 0;
    var comboPieces = attempts * (Number(tier.piecesPerTry) || 1);
    var colorPieces = attempts * (Number(tier.colorPiecesPerTry) || 3);
    var daily = Math.max(1, Number(excState.dailyPieces) || Number(cfg.dailyColorPieces) || 12);
    var estDays = colorPieces > 0 ? Math.ceil(colorPieces / daily) : 0;

    return {
      tier: tier,
      statRem: statRem,
      accRem: accRem,
      critRem: critRem,
      totalRem: totalRem,
      attempts: attempts,
      comboPieces: comboPieces,
      colorPieces: colorPieces,
      estDays: estDays
    };
  }

  function calcSiena(sienaState) {
    var sim = getSimData().sienaAmp || { stages: [] };
    var stages = Array.isArray(sim.stages) ? sim.stages : [];
    var fromLv = Math.max(1, Math.min(10, Math.round(Number(sienaState.fromLv) || 1)));
    var toLv = Math.max(1, Math.min(10, Math.round(Number(sienaState.toLv) || 1)));
    var count = Math.max(1, Math.min(10, Math.round(Number(sienaState.count) || 1)));
    if (toLv <= fromLv) return { attempts: 0, seedMan: 0, elso: 0 };

    var att = 0, seed = 0, elso = 0;
    stages.forEach(function (st) {
      if (st.from >= fromLv && st.to <= toLv && st.probPct > 0) {
        var tries = 100 / Number(st.probPct);
        att += tries;
        seed += tries * (Number(st.seedMan) || 0);
        elso += tries * (Number(st.elso) || 0);
      }
    });
    return { attempts: att * count, seedMan: seed * count, elso: elso * count };
  }

  function calcHomework(hwState) {
    var cfg = getInnerData().homework || {
      catacomb: { weeksPerCrown: 1.5, weeklyRuns: 5 },
      emotion: { weeklyRuns: 3, shardsPerRun: 5 },
      rune: { lvPerWeek: 3, lvPerWeekTp: 6 }
    };
    var runeRem = Math.max(0, (Number(hwState.runeTo) || 40) - (Number(hwState.runeFrom) || 1));
    var runeRate = hwState.runeTp ? (cfg.rune.lvPerWeekTp || 6) : (cfg.rune.lvPerWeek || 3);
    var runeWeeks = runeRem > 0 ? Math.ceil(runeRem / runeRate) : 0;

    var crownRem = Math.max(0, (Number(hwState.crownTarget) || 0) - (Number(hwState.crownOwned) || 0));
    var crownWeeks = crownRem > 0 ? Math.ceil(crownRem * (cfg.catacomb.weeksPerCrown || 1.5)) : 0;

    var emoRem = Math.max(0, (Number(hwState.emotionTarget) || 0) - (Number(hwState.emotionOwned) || 0));
    var emoPerWeek = (cfg.emotion.weeklyRuns || 3) * (cfg.emotion.shardsPerRun || 5);
    var emoWeeks = emoRem > 0 ? Math.ceil(emoRem / emoPerWeek) : 0;

    return {
      runeRem: runeRem,
      runeWeeks: runeWeeks,
      crownRem: crownRem,
      crownWeeks: crownWeeks,
      emoRem: emoRem,
      emoPerWeek: emoPerWeek,
      emoWeeks: emoWeeks
    };
  }

  function calculateAll(overrideState) {
    var st = overrideState || getInnerState();
    var en = st.enabled || {};
    var payMode = st.payMode === "elso" ? "elso" : "seed";
    var core = calcCore(st.core || {}, Boolean(st.discount20));
    var relic = calcRelic(st.relic || {});
    var soulLink = calcSoulLink(st.soulLink || {});
    var eta = calcEta(st.eta || {});
    var excavation = calcExcavation(st.excavation || {});
    var siena = calcSiena(st.siena || {});
    var homework = calcHomework(st.homework || {});

    var mats = {};
    var directSeedMan = 0;
    var totalElso = 0;
    var totalAttempts = 0;

    if (en.core) {
      totalAttempts += core.attempts;
      if (payMode === "elso") totalElso += core.elso;
      else directSeedMan += core.seedMan;
    }
    if (en.relic) {
      totalAttempts += relic.attempts;
      if (payMode === "elso") totalElso += relic.elso;
      else directSeedMan += relic.seedMan;
    }
    if (en.siena) {
      totalAttempts += siena.attempts;
      if (payMode === "elso") totalElso += siena.elso;
      else directSeedMan += siena.seedMan;
    }
    if (en.soulLink) {
      totalAttempts += soulLink.attempts;
      totalElso += soulLink.elso;
      Object.keys(soulLink.mats).forEach(function (k) { addMat(mats, k, soulLink.mats[k]); });
    }
    if (en.eta) {
      directSeedMan += eta.seedMan;
      Object.keys(eta.mats).forEach(function (k) { addMat(mats, k, eta.mats[k]); });
    }
    if (en.excavation) {
      totalAttempts += excavation.attempts;
    }

    var prices = st.pricesMan || {};
    var materialSeedMan = 0;
    var basketRows = [];
    MATERIAL_META.forEach(function (mm) {
      var qty = Math.round(mats[mm.key] || 0);
      var unitMan = Math.max(0, Number(prices[mm.priceKey]) || 0);
      var subMan = qty * unitMan;
      if (qty > 0) {
        materialSeedMan += subMan;
        basketRows.push({
          key: mm.key,
          label: mm.label,
          unit: mm.unit,
          priceKey: mm.priceKey,
          qty: qty,
          unitMan: unitMan,
          subMan: subMan
        });
      }
    });

    var elsoUnitMan = Math.max(0, Number(prices.elso_per_10k) || 0);
    var elsoSeedMan = (totalElso / 10000) * elsoUnitMan;
    var grandTotalSeedMan = directSeedMan + materialSeedMan + elsoSeedMan;

    return {
      payMode: payMode,
      core: core,
      relic: relic,
      soulLink: soulLink,
      eta: eta,
      excavation: excavation,
      siena: siena,
      homework: homework,
      mats: mats,
      basketRows: basketRows,
      totals: {
        directSeedMan: directSeedMan,
        totalElso: totalElso,
        totalAttempts: totalAttempts,
        materialSeedMan: materialSeedMan,
        elsoSeedMan: elsoSeedMan,
        grandTotalSeedMan: grandTotalSeedMan
      }
    };
  }

  function makeItemGoal(overrideState) {
    var state = overrideState || getInnerState();
    var result = calculateAll(state);
    var enabled = state.enabled || {};
    var labels = [];
    var materials = [];
    function add(name, amount, estimated, priceKey) {
      var quantity = Math.round(amount || 0);
      if (quantity > 0) materials.push({
        name: name, quantity: quantity, estimated: estimated,
        unitMan: priceKey ? Number((state.pricesMan || {})[priceKey]) || null : null
      });
    }
    if (enabled.core && result.core.attempts) labels.push("테시스 코어");
    if (enabled.relic && result.relic.attempts) labels.push("렐릭");
    if (enabled.siena && result.siena.attempts) labels.push("시에나");
    if (enabled.soulLink && result.soulLink.attempts) {
      labels.push("소울 링크 (기대 재료)");
      MATERIAL_META.forEach(function (material) {
        add(material.label, result.soulLink.mats[material.key], true, material.priceKey);
      });
    }
    if (enabled.excavation && result.excavation.attempts) {
      labels.push("발굴지 비석 · " + result.excavation.tier.label);
      var approximate = Number(result.excavation.tier.avgGain) !== 1;
      add("발굴지 조합 조각", result.excavation.comboPieces, approximate);
      add("발굴지 색상 조각", result.excavation.colorPieces, approximate);
    }
    if (enabled.homework) {
      if (result.homework.emoRem) {
        labels.push("감정 격리실 재료");
        add("감정의 코어 조각", state.homework.emotionTarget, false);
      }
      if (result.homework.crownRem) {
        labels.push("카타콤 교환 재료");
        add("금관장식", state.homework.crownTarget, false);
      }
    }
    var etaFrom = enabled.eta ? result.eta.fromLv : 0;
    var etaTo = enabled.eta ? result.eta.toLv : 0;
    if (etaTo > etaFrom) labels.push("에타 Lv." + etaFrom + " → " + etaTo);
    return {
      materials: materials, labels: labels, etaFrom: etaFrom, etaTo: etaTo,
      directSeedMan: result.totals.directSeedMan,
      elso: Math.round(result.totals.totalElso)
    };
  }

  /* ==========================================================================
   * UI Rendering
   * ========================================================================== */

  function render(hostEl) {
    var host = hostEl || _hostEl;
    if (!host) return;
    _hostEl = host;

    var st = getInnerState();
    var res = calculateAll(st);
    var d = getInnerData();
    var sim = getSimData();
    var coreSteps = getCoreStepsForTier(sim.core, st.core.tier);
    var relicSteps = (sim.relic && sim.relic.steps) || [];
    var excTiers = (d.excavation && d.excavation.tiers) || [];

    var coreStepOpts = function (sel) {
      return coreSteps.map(function (s) {
        return '<option value="' + s.idx + '"' + (Number(sel) === s.idx ? " selected" : "") + ">" + esc(s.label) + "</option>";
      }).join("");
    };
    var relicStepOpts = function (sel) {
      return relicSteps.map(function (s) {
        return '<option value="' + s.idx + '"' + (Number(sel) === s.idx ? " selected" : "") + ">" + esc(s.label) + "</option>";
      }).join("");
    };

    var catalogHtml = (d.catalog || []).map(function (cat) {
      var isOn = Boolean(st.enabled && st.enabled[cat.toggleKey]);
      var linkBtn = cat.questId
        ? '<button type="button" class="btn btn-sm" data-in-action="jump-quest" data-quest-id="' + esc(cat.questId) + '">퀘스트</button>'
        : (cat.infoTab ? '<button type="button" class="btn btn-sm" data-in-action="open-info" data-info-tab="' + esc(cat.infoTab) + '">정보표</button>' : "");
      return (
        '<div class="in-cat-card' + (isOn ? " is-active" : "") + '">' +
          '<div class="in-cat-top">' +
            '<label class="in-cat-check"><input type="checkbox" data-in-toggle="' + esc(cat.toggleKey) + '"' + (isOn ? " checked" : "") + " /><strong>" + esc(cat.name) + "</strong></label>" +
            '<span class="in-cycle-pill is-' + esc(cat.cycleType) + '">' + esc(cat.cycle) + "</span>" +
          "</div>" +
          '<div class="in-cat-body">' +
            '<div class="in-cat-hw"><b>숙제</b> · ' + esc(cat.homework) + "</div>" +
            '<div class="in-cat-eff"><b>효과</b> · ' + esc(cat.effect) + "</div>" +
          "</div>" +
          (linkBtn ? '<div class="in-cat-foot">' + linkBtn + "</div>" : "") +
        "</div>"
      );
    }).join("");

    var slRowsHtml = res.soulLink.details.map(function (sl) {
      var m1 = sl.mat1Qty > 0 ? (esc(sl.mat1Name) + " " + fmtNum(sl.mat1Qty)) : "-";
      var m2 = sl.mat2Qty > 0 ? (esc(sl.mat2Name) + " " + fmtNum(sl.mat2Qty)) : "-";
      return (
        '<tr class="' + (sl.enabled ? "" : "is-muted-row") + '">' +
          '<td><label class="in-inline-check"><input type="checkbox" data-in-sl-idx="' + sl.idx + '" data-in-sl-field="enabled"' + (sl.enabled ? " checked" : "") + " /><strong>" + esc(sl.heading) + "</strong></label></td>" +
          '<td><input type="number" class="in-mini-input" min="1" max="' + sl.maxLv + '" data-in-sl-idx="' + sl.idx + '" data-in-sl-field="from" value="' + sl.from + '" /> → <input type="number" class="in-mini-input" min="1" max="' + sl.maxLv + '" data-in-sl-idx="' + sl.idx + '" data-in-sl-field="to" value="' + sl.to + '" /> <span class="meta-hint">/' + sl.maxLv + "</span></td>" +
          '<td class="in-num">' + (sl.attempts > 0 ? sl.attempts.toFixed(1) + "회" : "-") + "</td>" +
          '<td class="in-num">' + m1 + "</td>" +
          '<td class="in-num">' + m2 + "</td>" +
          '<td class="in-num">' + (sl.reqEta > 0 ? "Lv." + sl.reqEta : "-") + "</td>" +
        "</tr>"
      );
    }).join("");

    var basketHtml = res.basketRows.length > 0
      ? res.basketRows.map(function (row) {
          return (
            "<tr>" +
              "<td><strong>" + esc(row.label) + "</strong></td>" +
              '<td class="in-num">' + fmtNum(row.qty) + row.unit + "</td>" +
              '<td><input type="number" class="in-price-input" min="0" step="10" data-in-price="' + esc(row.priceKey) + '" value="' + (row.unitMan || "") + '" placeholder="만 시드" /></td>' +
              '<td class="in-num"><strong>' + (row.subMan > 0 ? fmtEokFromMan(row.subMan) : "-") + "</strong></td>" +
            "</tr>"
          );
        }).join("")
      : '<tr><td colspan="4" class="in-empty-cell">활성화된 재료 기반 내실 항목이 없습니다.</td></tr>';

    host.innerHTML =
      '<div class="in-wrap">' +
        '<div class="in-toolbar">' +
          '<div class="in-pay-toggle">' +
            '<button type="button" class="btn btn-sm ' + (res.payMode === "seed" ? "btn-primary" : "") + '" data-in-action="set-pay" data-pay="seed">시드(SEED) 기준</button>' +
            '<button type="button" class="btn btn-sm ' + (res.payMode === "elso" ? "btn-primary" : "") + '" data-in-action="set-pay" data-pay="elso">엘소(ELSO) 기준</button>' +
            '<label class="in-chip-check"><input type="checkbox" data-in-bool="discount20"' + (st.discount20 ? " checked" : "") + " />코어 20% 할인</label>" +
          "</div>" +
          '<div class="in-toolbar-actions">' +
            '<button type="button" class="btn btn-sm" data-in-action="enable-all">전체 포함</button>' +
            '<button type="button" class="btn btn-sm" data-in-action="reset-inner">초기화</button>' +
          "</div>" +
        "</div>" +

        '<div class="in-kpi-grid">' +
          '<div class="in-kpi-card is-primary"><span>직접 소모 시드</span><strong>' + fmtEokFromMan(res.totals.directSeedMan) + '</strong><small>' + (res.payMode === "seed" ? "코어·렐릭·시에나" : "에타 강화 시드") + "</small></div>" +
          '<div class="in-kpi-card"><span>총 필요 엘소 (ELSO)</span><strong>' + fmtNum(res.totals.totalElso) + '</strong><small>' + (res.payMode === "elso" ? "코어·렐릭·시에나·소울링크" : "소울 링크 전용 엘소") + "</small></div>" +
          '<div class="in-kpi-card"><span>총 기대 강화 횟수</span><strong>' + fmtNum(res.totals.totalAttempts) + '회</strong><small>기댓값(100/확률) 누적</small></div>' +
          '<div class="in-kpi-card"><span>재료 포함 총 환산 예산</span><strong>' + fmtEokFromMan(res.totals.grandTotalSeedMan) + '</strong><small>단가 입력분 자동 합산</small></div>' +
        "</div>" +

        '<section class="in-section">' +
          '<div class="in-sec-head"><h3>1. 내실 종류 · 내실 숙제 한눈에 보기 (8종)</h3><span class="meta-hint">체크한 내실만 하단 총 비용에 합산됩니다.</span></div>' +
          '<div class="in-catalog-grid">' + catalogHtml + "</div>" +
        "</section>" +

        '<section class="in-section">' +
          '<div class="in-sec-head"><h3>2. 내실별 업그레이드 갯수 · 수량 · 비용 계산기</h3><span class="meta-hint">기존 시뮬레이터(코어·렐릭·시에나) 및 정보표(소울 링크·에타) 수치를 그대로 사용합니다.</span></div>' +
          '<div class="in-calc-grid">' +

            // Core
            '<div class="in-card' + (st.enabled.core ? "" : " is-off") + '">' +
              '<div class="in-card-head"><label class="in-inline-check"><input type="checkbox" data-in-toggle="core"' + (st.enabled.core ? " checked" : "") + " /><h4>테시스 코어</h4></label><span class=\"in-sum-tag\">기대 " + res.core.attempts.toFixed(1) + "회</span></div>" +
              '<div class="in-form-row">' +
                '<label><span>티어</span><select data-in-core="tier"><option value="mercurial_abyss"' + (st.core.tier === "mercurial_abyss" ? " selected" : "") + '>머큐리얼/어비스</option><option value="eclipse_rubicona"' + (st.core.tier === "eclipse_rubicona" ? " selected" : "") + '>이클립스/루비코나</option></select></label>' +
                '<label><span>부위 수</span><input type="number" min="1" max="10" data-in-core="count" value="' + st.core.count + '" /></label>' +
                '<label><span>시작</span><select data-in-core="fromIdx">' + coreStepOpts(st.core.fromIdx) + "</select></label>" +
                '<label><span>목표</span><select data-in-core="toIdx">' + coreStepOpts(st.core.toIdx) + "</select></label>" +
              "</div>" +
              '<div class="in-result-line"><span>총 업그레이드 <b>' + res.core.stepsCount + "단계</b></span><span>시드 <b>" + fmtEokFromMan(res.core.seedMan) + "</b> · 엘소 <b>" + fmtNum(res.core.elso) + "</b></span></div>" +
            "</div>" +

            // Relic
            '<div class="in-card' + (st.enabled.relic ? "" : " is-off") + '">' +
              '<div class="in-card-head"><label class="in-inline-check"><input type="checkbox" data-in-toggle="relic"' + (st.enabled.relic ? " checked" : "") + " /><h4>신조 · 루나 렐릭</h4></label><span class=\"in-sum-tag\">기대 " + res.relic.attempts.toFixed(1) + "회</span></div>" +
              '<div class="in-form-row">' +
                '<label><span>펜던트 시작</span><select data-in-relic="pendantFrom">' + relicStepOpts(st.relic.pendantFrom) + "</select></label>" +
                '<label><span>펜던트 목표</span><select data-in-relic="pendantTo">' + relicStepOpts(st.relic.pendantTo) + "</select></label>" +
                '<label><span>브슬 시작</span><select data-in-relic="braceletFrom">' + relicStepOpts(st.relic.braceletFrom) + "</select></label>" +
                '<label><span>브슬 목표</span><select data-in-relic="braceletTo">' + relicStepOpts(st.relic.braceletTo) + "</select></label>" +
              "</div>" +
              '<div class="in-result-line"><span>펜던트 ' + fmtEokFromMan(res.relic.pendant.seedMan) + " + 브슬 " + fmtEokFromMan(res.relic.bracelet.seedMan) + "</span><span>시드 <b>" + fmtEokFromMan(res.relic.seedMan) + "</b> · 엘소 <b>" + fmtNum(res.relic.elso) + "</b></span></div>" +
            "</div>" +

            // Eta
            '<div class="in-card' + (st.enabled.eta ? "" : " is-off") + '">' +
              '<div class="in-card-head"><label class="in-inline-check"><input type="checkbox" data-in-toggle="eta"' + (st.enabled.eta ? " checked" : "") + " /><h4>에타 (Eta Lv.0~100)</h4></label><span class=\"in-sum-tag\">+" + res.eta.levels + "레벨</span></div>" +
              '<div class="in-form-row">' +
                '<label><span>현재 Lv (0=미개방)</span><input type="number" min="0" max="100" data-in-eta="fromLv" value="' + st.eta.fromLv + '" /></label>' +
                '<label><span>목표 Lv</span><input type="number" min="1" max="100" data-in-eta="toLv" value="' + st.eta.toLv + '" /></label>' +
              "</div>" +
              '<div class="in-result-line"><span>경험치 <b>' + fmtNum(res.eta.expEok) + "억</b> · 시드 <b>" + fmtNum(res.eta.seedEok) + "억</b></span><span>경험의 정수 <b>" + fmtNum(res.eta.mats.exp_essence || 0) + "개</b>" + (st.eta.fromLv === 0 ? " (0→1 퀘스트 개방)" : "") + "</span></div>" +
            "</div>" +

            // Excavation
            '<div class="in-card' + (st.enabled.excavation ? "" : " is-off") + '">' +
              '<div class="in-card-head"><label class="in-inline-check"><input type="checkbox" data-in-toggle="excavation"' + (st.enabled.excavation ? " checked" : "") + " /><h4>발굴지 비석 (최대 140)</h4></label><span class=\"in-sum-tag\">예상 " + res.excavation.estDays + "일</span></div>" +
              '<div class="in-form-row">' +
                '<label><span>주스탯</span><input type="number" class="in-mini-input" min="0" max="140" data-in-exc="statFrom" value="' + st.excavation.statFrom + '" />→<input type="number" class="in-mini-input" min="0" max="140" data-in-exc="statTo" value="' + st.excavation.statTo + '" /></label>' +
                '<label><span>명중</span><input type="number" class="in-mini-input" min="0" max="140" data-in-exc="accFrom" value="' + st.excavation.accFrom + '" />→<input type="number" class="in-mini-input" min="0" max="140" data-in-exc="accTo" value="' + st.excavation.accTo + '" /></label>' +
                '<label><span>크리</span><input type="number" class="in-mini-input" min="0" max="140" data-in-exc="critFrom" value="' + st.excavation.critFrom + '" />→<input type="number" class="in-mini-input" min="0" max="140" data-in-exc="critTo" value="' + st.excavation.critTo + '" /></label>' +
                '<label><span>조각 등급</span><select data-in-exc="tier">' + excTiers.map(function (t) { return '<option value="' + esc(t.id) + '"' + (t.id === st.excavation.tier ? " selected" : "") + ">" + esc(t.label) + "</option>"; }).join("") + "</select></label>" +
                '<label><span>일일 수급</span><input type="number" min="1" max="200" data-in-exc="dailyPieces" value="' + st.excavation.dailyPieces + '" /></label>' +
              "</div>" +
              '<div class="in-result-line"><span>남은 스탯 <b>+' + res.excavation.totalRem + "</b> · 기대 <b>" + res.excavation.attempts + "회</b></span><span>조합 조각 <b>" + fmtNum(res.excavation.comboPieces) + "</b> · 색깔 조각 <b>" + fmtNum(res.excavation.colorPieces) + "</b></span></div>" +
            "</div>" +

            // Siena Amp
            '<div class="in-card' + (st.enabled.siena ? "" : " is-off") + '">' +
              '<div class="in-card-head"><label class="in-inline-check"><input type="checkbox" data-in-toggle="siena"' + (st.enabled.siena ? " checked" : "") + " /><h4>시에나 증폭</h4></label><span class=\"in-sum-tag\">기대 " + res.siena.attempts.toFixed(1) + "회</span></div>" +
              '<div class="in-form-row">' +
                '<label><span>부위 수</span><input type="number" min="1" max="10" data-in-siena="count" value="' + st.siena.count + '" /></label>' +
                '<label><span>시작 단계</span><input type="number" min="1" max="10" data-in-siena="fromLv" value="' + st.siena.fromLv + '" /></label>' +
                '<label><span>목표 단계</span><input type="number" min="1" max="10" data-in-siena="toLv" value="' + st.siena.toLv + '" /></label>' +
              "</div>" +
              '<div class="in-result-line"><span>총 ' + st.siena.count + "부위</span><span>시드 <b>" + fmtEokFromMan(res.siena.seedMan) + "</b> · 엘소 <b>" + fmtNum(res.siena.elso) + "</b></span></div>" +
            "</div>" +

            // Weekly Homework (Rune / Catacomb / Emotion)
            '<div class="in-card' + (st.enabled.homework ? "" : " is-off") + '">' +
              '<div class="in-card-head"><label class="in-inline-check"><input type="checkbox" data-in-toggle="homework"' + (st.enabled.homework ? " checked" : "") + " /><h4>주간 내실 숙제 (룬 · 금관 · 감정)</h4></label><span class=\"in-sum-tag\">기간 산정</span></div>" +
              '<div class="in-form-row">' +
                '<label><span>룬 Lv</span><input type="number" class="in-mini-input" min="1" max="100" data-in-hw="runeFrom" value="' + st.homework.runeFrom + '" />→<input type="number" class="in-mini-input" min="1" max="100" data-in-hw="runeTo" value="' + st.homework.runeTo + '" /></label>' +
                '<label class="in-chip-check"><input type="checkbox" data-in-hw-bool="runeTp"' + (st.homework.runeTp ? " checked" : "") + " />TP 부스팅</label>" +
                '<label><span>금관장식</span><input type="number" class="in-mini-input" min="0" max="50" data-in-hw="crownOwned" value="' + st.homework.crownOwned + '" />→<input type="number" class="in-mini-input" min="0" max="50" data-in-hw="crownTarget" value="' + st.homework.crownTarget + '" /></label>' +
                '<label><span>감정 코어조각</span><input type="number" class="in-mini-input" min="0" max="500" data-in-hw="emotionOwned" value="' + st.homework.emotionOwned + '" />→<input type="number" class="in-mini-input" min="0" max="500" data-in-hw="emotionTarget" value="' + st.homework.emotionTarget + '" /></label>' +
              "</div>" +
              '<div class="in-result-line"><span>룬 <b>약 ' + res.homework.runeWeeks + "주</b> · 금관 <b>" + res.homework.crownRem + "개 (약 " + res.homework.crownWeeks + "주)</b></span><span>감정 조각 <b>" + res.homework.emoRem + "개 (약 " + res.homework.emoWeeks + "주)</b></span></div>" +
            "</div>" +
          "</div>" +

          // Soul Link 10 items full table
          '<div class="in-card in-sl-card' + (st.enabled.soulLink ? "" : " is-off") + '">' +
            '<div class="in-card-head"><label class="in-inline-check"><input type="checkbox" data-in-toggle="soulLink"' + (st.enabled.soulLink ? " checked" : "") + " /><h4>소울 링크 (10종) 기대 재료 · 요구 에타 계산</h4></label><span class=\"in-sum-tag\">기대 " + res.soulLink.attempts.toFixed(1) + "회 · 최대 요구 에타 Lv." + (res.soulLink.maxEtaReq || "-") + "</span></div>" +
            '<div class="mb-table-wrap"><table class="mb-table in-sl-table"><thead><tr><th>항목</th><th>현재 → 목표 등급</th><th>기대 시도</th><th>재료 1</th><th>재료 2</th><th>요구 에타</th></tr></thead><tbody>' +
              slRowsHtml +
            "</tbody></table></div>" +
          "</div>" +
        "</section>" +

        '<section class="in-section">' +
          '<div class="in-sec-head"><h3>3. 종합 필요 재료 장바구니 &amp; 단가 환산</h3><span class="meta-hint">단가(만 시드)를 입력하면 총 예산에 자동 합산됩니다. (엘소 1만당 단가 포함)</span></div>' +
          (global.TWItemEncyclopedia
            ? '<div class="in-goal-actions"><button type="button" class="btn btn-sm btn-primary" data-in-action="save-item-goal">이 계산을 목표 재료에 저장</button><p class="meta-hint">선택한 범위를 저장합니다. 재료 보유량은 보유 아이템에서 관리합니다.</p></div>'
            : "") +
          '<div class="in-elso-rate">' +
            '<label><span>엘소 1만당 환산 시드 (만 시드)</span><input type="number" class="in-price-input" min="0" step="10" data-in-price="elso_per_10k" value="' + (st.pricesMan && st.pricesMan.elso_per_10k ? st.pricesMan.elso_per_10k : "") + '" placeholder="예: 500" /></label>' +
            '<span>총 엘소 ' + fmtNum(res.totals.totalElso) + " → 환산 <b>" + fmtEokFromMan(res.totals.elsoSeedMan) + "</b></span>" +
          "</div>" +
          '<div class="mb-table-wrap"><table class="mb-table in-basket-table"><thead><tr><th>재료명</th><th>총 필요 수량</th><th>단가 (만 시드)</th><th>소계</th></tr></thead><tbody>' +
            basketHtml +
          '</tbody><tfoot><tr><td colspan="3"><strong>총 환산 예산 (직접 시드 ' + fmtEokFromMan(res.totals.directSeedMan) + " + 재료 " + fmtEokFromMan(res.totals.materialSeedMan) + " + 엘소 환산 " + fmtEokFromMan(res.totals.elsoSeedMan) + ')</strong></td><td class="in-num"><strong>' + fmtEokFromMan(res.totals.grandTotalSeedMan) + "</strong></td></tr></tfoot></table></div>" +
        "</section>" +
      "</div>";

    bindHostEvents(host);
  }

  function bindHostEvents(host) {
    if (_bound || !host) return;
    _bound = true;

    host.addEventListener("click", function (e) {
      var btn = e.target.closest("[data-in-action]");
      if (!btn) return;
      var act = btn.dataset.inAction;
      var st = getInnerState();
      if (act === "set-pay") {
        st.payMode = btn.dataset.pay === "elso" ? "elso" : "seed";
        saveInnerState(st);
        render(host);
      } else if (act === "enable-all") {
        Object.keys(st.enabled).forEach(function (k) { st.enabled[k] = true; });
        saveInnerState(st);
        render(host);
        _callbacks.onToast("모든 내실 항목을 계산에 포함했습니다.", "success");
      } else if (act === "reset-inner") {
        if (global.TWState && global.TWState.createDefaultInnerCalcState) {
          saveInnerState(global.TWState.createDefaultInnerCalcState());
          render(host);
          _callbacks.onToast("내실 계산기 설정을 초기화했습니다.", "warn");
        }
      } else if (act === "save-item-goal" && global.TWItemEncyclopedia) {
        if (!global.TWItemEncyclopedia.saveInnerGoal(makeItemGoal(st))) {
          _callbacks.onToast("먼저 내실 항목을 켜고 목표 범위를 입력하세요.", "warn");
        }
      } else if (act === "jump-quest") {
        _callbacks.onJumpToQuest(btn.dataset.questId);
      } else if (act === "open-info") {
        _callbacks.onOpenInfoTab(btn.dataset.infoTab);
      }
    });

    host.addEventListener("change", function (e) {
      var el = e.target;
      var st = getInnerState();
      var changed = false;

      if (el.dataset.inToggle) {
        st.enabled[el.dataset.inToggle] = Boolean(el.checked);
        changed = true;
      } else if (el.dataset.inBool) {
        st[el.dataset.inBool] = Boolean(el.checked);
        changed = true;
      } else if (el.dataset.inCore) {
        var ck = el.dataset.inCore;
        st.core[ck] = ck === "tier" ? el.value : (Number(el.value) || 0);
        changed = true;
      } else if (el.dataset.inRelic) {
        st.relic[el.dataset.inRelic] = Number(el.value) || 0;
        changed = true;
      } else if (el.dataset.inEta) {
        var ekEta = el.dataset.inEta;
        var minEtaIn = ekEta === "fromLv" ? 0 : 1;
        var rawEtaIn = el.value;
        var parsedEtaIn = (rawEtaIn === "" || !Number.isFinite(Number(rawEtaIn))) ? minEtaIn : Number(rawEtaIn);
        st.eta[ekEta] = Math.min(100, Math.max(minEtaIn, Math.round(parsedEtaIn)));
        changed = true;
      } else if (el.dataset.inExc) {
        var ek = el.dataset.inExc;
        st.excavation[ek] = ek === "tier" ? el.value : (Number(el.value) || 0);
        changed = true;
      } else if (el.dataset.inSiena) {
        st.siena[el.dataset.inSiena] = Number(el.value) || 1;
        changed = true;
      } else if (el.dataset.inHw) {
        st.homework[el.dataset.inHw] = Number(el.value) || 0;
        changed = true;
      } else if (el.dataset.inHwBool) {
        st.homework[el.dataset.inHwBool] = Boolean(el.checked);
        changed = true;
      } else if (el.dataset.inSlIdx !== undefined && el.dataset.inSlField) {
        var sIdx = Number(el.dataset.inSlIdx);
        var sf = el.dataset.inSlField;
        if (!Array.isArray(st.soulLink.items)) st.soulLink.items = [];
        while (st.soulLink.items.length <= sIdx) st.soulLink.items.push({ enabled: false, from: 1, to: 5 });
        if (sf === "enabled") st.soulLink.items[sIdx].enabled = Boolean(el.checked);
        else st.soulLink.items[sIdx][sf] = Number(el.value) || 1;
        changed = true;
      } else if (el.dataset.inPrice) {
        if (!st.pricesMan) st.pricesMan = {};
        var pv = Number(el.value);
        st.pricesMan[el.dataset.inPrice] = Number.isFinite(pv) && pv > 0 ? pv : 0;
        saveInnerState(st);
        updatePriceOutputs(host, st);
        return;
      }

      if (changed) {
        saveInnerState(st);
        render(host);
      }
    });

    host.addEventListener("input", function (e) {
      var el = e.target;
      if (!el || !el.dataset.inPrice) return;
      var st = getInnerState();
      if (!st.pricesMan) st.pricesMan = {};
      var pv = el.value === "" ? 0 : Number(el.value);
      if (!Number.isFinite(pv)) return;
      st.pricesMan[el.dataset.inPrice] = pv > 0 ? pv : 0;
      saveInnerState(st);
      updatePriceOutputs(host, st);
    });
  }

  function updatePriceOutputs(host, st) {
    var res = calculateAll(st);
    var kpiCards = host.querySelectorAll(".in-kpi-card strong");
    if (kpiCards[3]) kpiCards[3].textContent = fmtEokFromMan(res.totals.grandTotalSeedMan);
    var elsoSpan = host.querySelector(".in-elso-rate > span b");
    if (elsoSpan) elsoSpan.textContent = fmtEokFromMan(res.totals.elsoSeedMan);
    var rows = host.querySelectorAll(".in-basket-table tbody tr");
    res.basketRows.forEach(function (r, idx) {
      if (rows[idx]) {
        var td = rows[idx].querySelector("td:last-child strong");
        if (td) td.textContent = r.subMan > 0 ? fmtEokFromMan(r.subMan) : "-";
      }
    });
    var tfoot = host.querySelector(".in-basket-table tfoot tr");
    if (tfoot) {
      tfoot.innerHTML =
        '<td colspan="3"><strong>총 환산 예산 (직접 시드 ' + fmtEokFromMan(res.totals.directSeedMan) +
        " + 재료 " + fmtEokFromMan(res.totals.materialSeedMan) +
        " + 엘소 환산 " + fmtEokFromMan(res.totals.elsoSeedMan) +
        ')</strong></td><td class="in-num"><strong>' + fmtEokFromMan(res.totals.grandTotalSeedMan) + "</strong></td>";
    }
  }

  function init(cfg) {
    var c = cfg || {};
    if (c.innerData) _innerData = c.innerData;
    if (c.simData) _simData = c.simData;
    if (c.infoPages) _infoPages = c.infoPages;
    if (typeof c.onJumpToQuest === "function") _callbacks.onJumpToQuest = c.onJumpToQuest;
    if (typeof c.onOpenInfoTab === "function") _callbacks.onOpenInfoTab = c.onOpenInfoTab;
    if (typeof c.onToast === "function") _callbacks.onToast = c.onToast;
  }

  global.TWCalcInner = {
    MATERIAL_META: MATERIAL_META,
    init: init,
    render: render,
    calculateAll: calculateAll,
    makeItemGoal: makeItemGoal,
    calcCore: calcCore,
    calcRelic: calcRelic,
    calcSoulLink: calcSoulLink,
    calcEta: calcEta,
    calcExcavation: calcExcavation,
    calcSiena: calcSiena,
    calcHomework: calcHomework
  };
})(window);
