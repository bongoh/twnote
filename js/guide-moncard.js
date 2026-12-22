/* TalesWeaver DB - 19-Character x 4-Mode Monster Card Crafting Wizard & Cost/Probability Calculator
 * 100% self-hosted local screenshots under assets/images/moncard/.
 * Plain global script (window.TWMonCard) compatible with file:// and static hosting.
 */
(function (global) {
  "use strict";

  var STORAGE_KEY = "tw_db_moncard_state_v1";
  var ELEMENT_RULE_LABEL = {
    fixed: "고정 추천",
    branch: "트리별 선택",
    free: "자유 (앰플 통일)"
  };

  var _data = null;
  var _state = {
    stageFilter: "all", // all | stage_cat | stage_gold11 | stage_reroll | calc
    lightbox: null
  };
  var _onToast = function () {};
  var _onRefresh = function () {};

  function esc(str) {
    if (global.TWGraph && global.TWGraph.escapeHtml) return global.TWGraph.escapeHtml(str);
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }

  function safeImgSrc(rel) {
    if (!rel || typeof rel !== "string") return "";
    var t = rel.trim().replace(/^\/+/, "");
    if (!t || t.indexOf("..") >= 0 || /^https?:/i.test(t) || /^javascript:/i.test(t)) return "";
    return "./assets/images/" + t.split("/").map(encodeURIComponent).join("/");
  }

  function fmtSeed(num) {
    var v = Math.round(Number(num) || 0);
    if (v <= 0) return "0";
    if (v < 10000) return v.toLocaleString("ko-KR") + " 시드";
    var man = v / 10000;
    if (man < 10000) return (Math.round(man * 10) / 10).toLocaleString("ko-KR") + "만";
    var eok = man / 10000;
    return (Math.round(eok * 100) / 100).toLocaleString("ko-KR") + "억";
  }

  function fmtSeedMan(man) {
    var v = Math.round((Number(man) || 0) * 10) / 10;
    if (v <= 0) return "0";
    if (v < 10000) return v.toLocaleString("ko-KR") + "만";
    var eok = v / 10000;
    return (Math.round(eok * 100) / 100).toLocaleString("ko-KR") + "억";
  }

  function getData() {
    if (_data && Array.isArray(_data.stages)) return _data;
    var fb = global.TW_FALLBACK_DATA && global.TW_FALLBACK_DATA.moncardGuide;
    return fb || {
      sourceCredit: "", elements: [], cpMaterials: { cat: [], gold11: [] },
      stages: [], skillCatalog: [], buildModes: [], characterGuides: []
    };
  }

  /* ==========================================================================
   * Pure Hypergeometric Probability & Substitution Helpers
   * ========================================================================== */

  function comb(n, k) {
    if (k < 0 || k > n) return 0;
    if (k === 0 || k === n) return 1;
    var r = Math.min(k, n - k);
    var res = 1;
    for (var i = 1; i <= r; i++) res = (res * (n - r + i)) / i;
    return Math.round(res);
  }

  function calcSkillKeepProb(totalPool, keepCount, pickCount) {
    var n = Math.round(Number(totalPool) || 0);
    var k = Math.round(Number(keepCount) || 0);
    var m = Math.round(Number(pickCount) || 0);
    if (n <= 0 || m <= 0 || m > n) return 0;
    if (k <= 0) return 1;
    if (k > m) return 0;
    var denom = comb(n, m);
    if (!denom) return 0;
    return comb(n - k, m - k) / denom;
  }

  function calcExpectedTries(prob) {
    var p = Number(prob) || 0;
    return p > 0 ? 1 / p : 0;
  }

  function calcTrialsForConfidence(prob, conf) {
    var p = Number(prob) || 0;
    var c = Number(conf);
    if (!Number.isFinite(c) || c <= 0 || c >= 1) c = 0.9;
    if (p <= 0) return 0;
    if (p >= 1) return 1;
    return Math.ceil(Math.log(1 - c) / Math.log(1 - p));
  }

  function resolveElementText(text, elObj) {
    if (!elObj) return String(text || "");
    return String(text || "")
      .replace(/\{EL_CARD\}/g, elObj.cardName || "")
      .replace(/\{EL_SKILL\}/g, elObj.skillLabel || "")
      .replace(/\{EL_LABEL\}/g, elObj.label || "")
      .replace(/\{EL_RANK\}/g, elObj.rank || "");
  }

  /* ==========================================================================
   * Dynamic 19-Character x 4-Mode Recipe Generator
   * ========================================================================== */

  function getActiveProfileJob() {
    if (global.TWState && global.TWState.getActiveProfile) {
      var p = global.TWState.getActiveProfile();
      if (p && p.job && p.job !== "미지정") return p.job;
    }
    return "보리스";
  }

  function getCharacterGuide(jobName) {
    var list = getData().characterGuides || [];
    var target = jobName || getActiveProfileJob();
    return list.find(function (c) { return c.job === target; }) || list[0] || {
      job: "보리스", attackType: "베기", mainStat: "HACK", subStats: "DEX / AGI",
      elementRule: "fixed", recommendedElement: "water", altElements: [],
      elementReason: "", recommendedMode: "general",
      bossSwap: { jelly1: "sp_drain", lum4: "iron_skin" }, supportLum4: "curiosity",
      rerollTarget: { primary: "주스탯 10+", goal: "총합 70+", priorityStats: ["HACK"], tip: "" },
      guideTip: ""
    };
  }

  function getBuildModeObj(modeKey) {
    var modes = getData().buildModes || [];
    return modes.find(function (m) { return m.id === modeKey; }) || modes[0] || {
      id: "general", label: "① 뉴비 범용 정석", shortLabel: "범용 정석", desc: "",
      jellySkills: ["gluttony", "move_speed", "battle_prep", "rare"],
      lumSkills: ["el_attr", "weak_spot", "last_will", "curiosity"]
    };
  }

  function getSkillById(skillId) {
    var cat = getData().skillCatalog || [];
    return cat.find(function (s) { return s.id === skillId; }) || null;
  }

  function getElementObj(elementId) {
    var els = getData().elements || [];
    return els.find(function (e) { return e.id === elementId; }) || els[0] || {
      id: "fire", label: "화속성", skillLabel: "3화속성", cardName: "마그마버블", rank: "7랭크", color: "#ef4444"
    };
  }

  function resolveTokenSkill(tok, charGuide) {
    if (tok === "$bossJelly1") return (charGuide.bossSwap && charGuide.bossSwap.jelly1) || "gluttony";
    if (tok === "$bossLum4") return (charGuide.bossSwap && charGuide.bossSwap.lum4) || "curiosity";
    if (tok === "$supportLum4") return charGuide.supportLum4 || "curiosity";
    return tok;
  }

  function buildDynamicRecipeSet(charGuide, buildModeKey, elObj) {
    var cg = charGuide || getCharacterGuide();
    var bm = getBuildModeObj(buildModeKey);
    var el = elObj || getElementObj(cg.recommendedElement);

    var jellyIds = (bm.jellySkills || []).map(function (tok) { return resolveTokenSkill(tok, cg); });
    var lumIds = (bm.lumSkills || []).map(function (tok) { return resolveTokenSkill(tok, cg); });

    // Strict uniqueness guard across all 8 slots (e.g., light element + light_attr -> replace with curiosity / exp_up / glutttony)
    var fallbacks = ["curiosity", "exp_up", "iron_skin", "gluttony", "weak_spot", "mp_drain", "sp_drain"];
    var seen = {};
    var dedupList = function (arr) {
      return arr.map(function (id) {
        var effectiveId = id;
        // Treat light element el_attr and light_attr as same attribute skill
        var canonKey = (id === "light_attr" && el.id === "light") ? "el_attr" : id;
        if (seen[canonKey] || !getSkillById(effectiveId)) {
          for (var i = 0; i < fallbacks.length; i++) {
            var fb = fallbacks[i];
            if (!seen[fb] && getSkillById(fb)) {
              effectiveId = fb;
              canonKey = fb;
              break;
            }
          }
        }
        seen[canonKey] = true;
        return effectiveId;
      });
    };

    jellyIds = dedupList(jellyIds);
    lumIds = dedupList(lumIds);

    var mapSkillObj = function (id, group) {
      var raw = getSkillById(id) || { id: id, name: id, shortLabel: id, category: "-", effect: "", whenToPick: "", whenToDrop: "", sourceRank: "-", sourceCard: "-", poolSize: 4 };
      return {
        id: raw.id,
        name: resolveElementText(raw.name, el),
        shortLabel: resolveElementText(raw.shortLabel || raw.name, el),
        category: raw.category,
        effect: raw.effect,
        whenToPick: raw.whenToPick,
        whenToDrop: raw.whenToDrop,
        sourceRank: resolveElementText(raw.sourceRank, el),
        sourceCard: resolveElementText(raw.sourceCard, el),
        poolSize: Number(raw.poolSize) || 4,
        slotGroup: group
      };
    };

    var jellySkills = jellyIds.map(function (id) { return mapSkillObj(id, "jelly"); });
    var lumSkills = lumIds.map(function (id) { return mapSkillObj(id, "luminous"); });
    var skills8 = jellySkills.concat(lumSkills);

    // Dynamic CP materials checklist (deduplicated by monster card name)
    var cpByMonster = {};
    var cpGold11 = [];
    skills8.forEach(function (sk) {
      var monKey = sk.sourceCard.replace(/\s*\(.*?\)\s*/g, "").trim();
      if (cpByMonster[monKey]) {
        cpByMonster[monKey].skill += " · " + sk.shortLabel;
      } else {
        var entry = {
          id: "cp_dyn_" + sk.id,
          rank: sk.sourceRank.replace("랭크", "랭"),
          name: sk.sourceCard,
          skill: sk.shortLabel,
          optional: false
        };
        cpByMonster[monKey] = entry;
        cpGold11.push(entry);
      }
    });
    cpGold11.push({
      id: "cp_g_bomberman",
      rank: "9랭",
      name: "봄버맨",
      skill: "스킬 없음 (부전자전/재뽑용)",
      optional: false
    });

    // Dynamic 4-step recipes for 1-rank Jellyppi (1,000 seed/try)
    var makeChain = function (skills, baseName, costSeed, prefix) {
      var acc = [];
      return skills.map(function (sk, idx) {
        var prevSkills = acc.length === 0 ? ["기본"] : acc.concat(Array(Math.max(0, 4 - acc.length)).fill("?"));
        var nextAcc = acc.concat([sk.shortLabel]);
        var nextSkills = nextAcc.concat(Array(Math.max(0, 4 - nextAcc.length)).fill("?"));
        var keep = idx + 1;
        var pool = Math.min(8, Math.max(4, (idx === 0 ? 4 : 4) + sk.poolSize));
        var p = calcSkillKeepProb(pool, keep, 4);
        var pctTxt = p < 1 ? (p * 100).toFixed(1) + "%" : "확정";
        acc = nextAcc;
        return {
          id: prefix + "_" + (idx + 1),
          label: (idx + 1) + "차 · " + pctTxt,
          shortTitle: baseName + " " + (idx + 1) + "차 (" + sk.shortLabel + ")",
          main: { grade: "동", name: baseName, skills: prevSkills },
          sub: { grade: "동", name: sk.sourceRank + " " + sk.sourceCard, skills: [sk.shortLabel] },
          result: { grade: "동", name: baseName + (idx === 3 ? " (완성)" : ""), skills: nextSkills },
          totalPool: pool,
          keepCount: keep,
          pickCount: 4,
          costSeed: costSeed
        };
      });
    };

    var jellyRecipes = makeChain(jellySkills, "1랭 젤리삐", 1000, "dyn_jelly");
    var lumRecipes = makeChain(lumSkills, "11랭 루미너스", 1000000, "dyn_lum");

    var finalRecipe = {
      id: "dyn_final",
      label: "최종 조합",
      main: { grade: "동", name: "11랭 루미너스", skills: lumSkills.map(function (s) { return s.shortLabel; }) },
      sub: { grade: "금", name: "1랭 금카 젤리삐 (Lv.10)", skills: jellySkills.map(function (s) { return s.shortLabel; }) },
      result: { grade: "금", name: "11랭 금카 루미너스", skills: skills8.map(function (s) { return s.shortLabel; }) },
      totalPool: 8, keepCount: 8, pickCount: 8, costSeed: 1000000
    };

    return {
      charGuide: cg,
      buildMode: bm,
      element: el,
      jellySkills: jellySkills,
      lumSkills: lumSkills,
      skills8: skills8,
      cpGold11: cpGold11,
      jellyRecipes: jellyRecipes,
      lumRecipes: lumRecipes,
      finalRecipe: finalRecipe
    };
  }

  function calcTotalCraftingBudget(opts, dynamicLumRecipes) {
    var o = opts || {};
    var includeGoldJelly = o.includeGoldJelly !== undefined ? Boolean(o.includeGoldJelly) : true;
    var hasEncyclopedia = o.hasEncyclopedia !== undefined ? Boolean(o.hasEncyclopedia) : true;
    var hasGrowthLv10 = o.hasGrowthLv10 !== undefined ? Boolean(o.hasGrowthLv10) : true;
    var hasGodTitle = o.hasGodTitle !== undefined ? Boolean(o.hasGodTitle) : true;
    var baseGoldRatePct = Math.max(0.5, Math.min(50, Number(o.baseGoldRatePct) || 3.0));
    var rerollCount = Math.max(0, Math.min(50, Math.round(Number(o.rerollCount) || 0)));

    var jellySteps = [
      { p: calcSkillKeepProb(8, 1, 4), costMan: 0.1 },
      { p: calcSkillKeepProb(8, 2, 4), costMan: 0.1 },
      { p: calcSkillKeepProb(8, 3, 4), costMan: 0.1 },
      { p: calcSkillKeepProb(8, 4, 4), costMan: 0.1 }
    ];
    var jellyAvgTries = 0, jellyP90Tries = 0, jellyAvgMan = 0, jellyP90Man = 0;
    jellySteps.forEach(function (st) {
      var avg = calcExpectedTries(st.p);
      var p90 = calcTrialsForConfidence(st.p, 0.9);
      jellyAvgTries += avg; jellyP90Tries += p90;
      jellyAvgMan += avg * st.costMan; jellyP90Man += p90 * st.costMan;
    });

    var lumDefs = Array.isArray(dynamicLumRecipes) && dynamicLumRecipes.length === 4
      ? dynamicLumRecipes.map(function (r) {
          return { label: r.shortTitle || r.label, p: calcSkillKeepProb(r.totalPool, r.keepCount, r.pickCount), costMan: 100 };
        })
      : [
          { label: "루미너스 1차 (속성)", p: calcSkillKeepProb(8, 1, 4), costMan: 100 },
          { label: "루미너스 2차 (3약포)", p: calcSkillKeepProb(8, 2, 4), costMan: 100 },
          { label: "루미너스 3차 (3최후)", p: calcSkillKeepProb(7, 3, 4), costMan: 100 },
          { label: "루미너스 4차 (3호기심)", p: calcSkillKeepProb(5, 4, 4), costMan: 100 }
        ];

    var lumAvgTries = 0, lumP90Tries = 0, lumAvgMan = 0, lumP90Man = 0;
    var lumRows = lumDefs.map(function (st) {
      var avg = calcExpectedTries(st.p);
      var p90 = calcTrialsForConfidence(st.p, 0.9);
      lumAvgTries += avg; lumP90Tries += p90;
      lumAvgMan += avg * st.costMan; lumP90Man += p90 * st.costMan;
      return {
        label: st.label,
        probPct: Math.round(st.p * 10000) / 100,
        avgTries: Math.round(avg * 100) / 100,
        p90Tries: p90,
        avgCostMan: Math.round(avg * st.costMan),
        p90CostMan: Math.round(p90 * st.costMan)
      };
    });

    var goldJellyAvgMan = includeGoldJelly ? 35 : 0;
    var goldJellyP90Man = includeGoldJelly ? 65 : 0;
    var bonusPct = (hasEncyclopedia ? 1 : 0) + (includeGoldJelly ? 3 : 1) + (hasGrowthLv10 ? 1 : 0) + (hasGodTitle ? 2 : 0);
    var effectiveGoldPct = Math.min(50, Math.max(1, baseGoldRatePct + bonusPct));
    var finalProb = effectiveGoldPct / 100;
    var finalAvgTries = calcExpectedTries(finalProb);
    var finalP90Tries = calcTrialsForConfidence(finalProb, 0.9);
    var finalAvgMan = finalAvgTries * 100;
    var finalP90Man = finalP90Tries * 100;
    var rerollMan = rerollCount * 130;

    var rows = [
      { label: "1단계 조합냥이 제작 (5회 × 1시드)", probPct: 100, avgTries: 5, p90Tries: 5, avgCostMan: 0, p90CostMan: 0 },
      { label: "2-1) 1랭 젤리삐 4스킬 (1,000시드/회)", probPct: null, avgTries: Math.round(jellyAvgTries), p90Tries: jellyP90Tries, avgCostMan: Math.round(jellyAvgMan * 10) / 10, p90CostMan: Math.round(jellyP90Man * 10) / 10 }
    ].concat(lumRows).concat([
      { label: "2-3) 1랭 금카 젤리삐 (봄버맨 보정)", probPct: null, avgTries: includeGoldJelly ? 1 : 0, p90Tries: includeGoldJelly ? 2 : 0, avgCostMan: goldJellyAvgMan, p90CostMan: goldJellyP90Man },
      { label: "2-4) 최종 11랭 금카 조합 (보정 " + effectiveGoldPct.toFixed(1) + "%)", probPct: effectiveGoldPct, avgTries: Math.round(finalAvgTries * 10) / 10, p90Tries: finalP90Tries, avgCostMan: Math.round(finalAvgMan), p90CostMan: Math.round(finalP90Man) },
      { label: "3단계 스탯 재뽑 (" + rerollCount + "회 × 130만)", probPct: null, avgTries: rerollCount, p90Tries: rerollCount, avgCostMan: rerollMan, p90CostMan: rerollMan }
    ]);

    return {
      effectiveGoldPct: effectiveGoldPct,
      bonusPct: bonusPct,
      luminousAvgTries: Math.round(lumAvgTries * 100) / 100,
      luminousAvgMan: Math.round(lumAvgMan),
      luminousP90Man: Math.round(lumP90Man),
      finalAvgTries: Math.round(finalAvgTries * 10) / 10,
      finalP90Tries: finalP90Tries,
      rerollMan: rerollMan,
      totalAvgSeedMan: Math.round(jellyAvgMan + lumAvgMan + goldJellyAvgMan + finalAvgMan + rerollMan),
      totalP90SeedMan: Math.round(jellyP90Man + lumP90Man + goldJellyP90Man + finalP90Man + rerollMan),
      rows: rows
    };
  }

  /* ==========================================================================
   * Character-Scoped State Persistence
   * ========================================================================== */

  function getActiveProfileId() {
    if (global.TWState && global.TWState.getActiveProfile) {
      var p = global.TWState.getActiveProfile();
      if (p && p.id) return p.id;
    }
    return "default";
  }

  function loadAllStore() {
    try {
      var raw = global.localStorage && global.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        var parsed = JSON.parse(raw);
        if (parsed && typeof parsed === "object") return parsed;
      }
    } catch (_) {}
    return {};
  }

  function saveAllStore(store) {
    try {
      if (global.localStorage) global.localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
    } catch (_) {}
  }

  function getProfileState() {
    var store = loadAllStore();
    var pid = getActiveProfileId();
    var s = store[pid] || {};
    var cg = getCharacterGuide(s.jobName || getActiveProfileJob());
    return {
      jobName: cg.job,
      buildMode: s.buildMode || cg.recommendedMode || "general",
      elementId: s.elementId || cg.recommendedElement || "fire",
      showSkillGuide: Boolean(s.showSkillGuide),
      checkedIds: s.checkedIds && typeof s.checkedIds === "object" ? s.checkedIds : {},
      calcOpts: Object.assign({
        includeGoldJelly: true,
        hasEncyclopedia: true,
        hasGrowthLv10: true,
        hasGodTitle: true,
        baseGoldRatePct: 3.0,
        rerollCount: 3
      }, s.calcOpts || {})
    };
  }

  function updateProfileState(patch) {
    var store = loadAllStore();
    var pid = getActiveProfileId();
    var cur = getProfileState();
    store[pid] = Object.assign({}, cur, patch);
    saveAllStore(store);
    return store[pid];
  }

  /* ==========================================================================
   * HTML Rendering
   * ========================================================================== */

  function renderGradeBadge(grade) {
    var cls = grade === "금" ? "is-gold" : (grade === "은" ? "is-silver" : (grade === "동" ? "is-bronze" : ""));
    return '<span class="mc-grade-pill ' + cls + '">' + esc(grade) + "</span>";
  }

  function renderRecipeFlow(rec, elObj) {
    var p = calcSkillKeepProb(rec.totalPool, rec.keepCount, rec.pickCount);
    var pctTxt = p < 1 ? (p * 100).toFixed(1) + "%" : "확정";
    var avg = p > 0 ? calcExpectedTries(p).toFixed(1) : "-";
    var renderNode = function (node, cls) {
      var skills = (node.skills || []).map(function (sk) {
        return '<span class="mc-skill-chip">' + esc(resolveElementText(sk, elObj)) + "</span>";
      }).join("");
      return (
        '<div class="mc-rec-node ' + cls + '">' +
          '<div class="mc-rec-node-head">' + renderGradeBadge(node.grade) + "<strong>" + esc(resolveElementText(node.name, elObj)) + "</strong></div>" +
          '<div class="mc-rec-skills">' + skills + "</div>" +
        "</div>"
      );
    };
    return (
      '<div class="mc-recipe-flow">' +
        '<div class="mc-recipe-meta">' +
          '<span class="mc-rec-label">' + esc(rec.label) + "</span>" +
          '<span class="mc-rec-prob">' + esc(pctTxt) + (p < 1 ? " · 평균 " + avg + "회" : "") + "</span>" +
          '<span class="muted-note">' + esc(fmtSeed(rec.costSeed)) + "/회</span>" +
        "</div>" +
        '<div class="mc-recipe-row">' +
          renderNode(rec.main, "is-main") +
          '<span class="mc-op">+</span>' +
          renderNode(rec.sub, "is-sub") +
          '<span class="mc-op">→</span>' +
          renderNode(rec.result, "is-result") +
        "</div>" +
      "</div>"
    );
  }

  function renderImagesStrip(images) {
    var valid = (images || []).filter(function (im) { return im && im.src; });
    if (!valid.length) return "";
    return (
      '<div class="mc-shots-grid">' +
        valid.map(function (im) {
          var src = safeImgSrc(im.src);
          return (
            '<button type="button" class="mc-shot-thumb" data-mc-action="open-lightbox" data-src="' + esc(src) + '" data-caption="' + esc(im.caption) + '">' +
              '<img src="' + esc(src) + '" alt="' + esc(im.caption) + '" loading="lazy" />' +
              "<span>" + esc(im.caption) + "</span>" +
            "</button>"
          );
        }).join("") +
      "</div>"
    );
  }

  function renderCharCustomPanel(d, ps, cg, dyn) {
    var elObj = dyn.element;
    var charOpts = (d.characterGuides || []).map(function (c) {
      return '<option value="' + esc(c.job) + '"' + (c.job === cg.job ? " selected" : "") + ">" + esc(c.job) + " (" + esc(c.attackType) + " · " + esc(c.mainStat) + ")</option>";
    }).join("");

    var modeTabs = (d.buildModes || []).map(function (m) {
      var act = m.id === dyn.buildMode.id;
      var isRec = m.id === cg.recommendedMode;
      return (
        '<button type="button" class="mc-mode-btn' + (act ? " is-active" : "") + '" data-mc-action="select-mode" data-mode="' + esc(m.id) + '">' +
          esc(m.label) + (isRec ? ' <span class="mc-rec-dot">추천</span>' : "") +
        "</button>"
      );
    }).join("");

    var skill8Html =
      '<div class="mc-skill8-preview">' +
        '<div class="mc-skill8-group"><span class="mc-grp-lbl is-jelly">1랭 젤리삐 (1,000시드)</span>' +
          dyn.jellySkills.map(function (s) { return '<span class="mc-skill-chip is-jelly">' + esc(s.shortLabel) + "</span>"; }).join("") +
        "</div>" +
        '<div class="mc-skill8-group"><span class="mc-grp-lbl is-lum">11랭 루미너스 (100만 시드)</span>' +
          dyn.lumSkills.map(function (s) { return '<span class="mc-skill-chip is-lum">' + esc(s.shortLabel) + "</span>"; }).join("") +
        "</div>" +
      "</div>";

    var ruleLabel = ELEMENT_RULE_LABEL[cg.elementRule] || "자유";
    var refTable = !ps.showSkillGuide ? "" : (
      '<div class="mc-skill-ref">' +
        '<div class="mc-alert is-info">2021.05+ 개편 규칙: 고정 조합식이 없으며 <b>메인(왼쪽) 고정 + 서브(오른쪽) 랜덤 계승</b> 구조입니다. 게임 내 <b>Alt + K 몬스터 카드 도감</b>에서 스킬명으로 재료 카드를 검색하세요. 추가 대미지 스킬(몰입·돈의힘·속성공격)은 <b>중복 불가 &amp; 3,000 상한</b> 제한이 있어 <b>4전투준비</b>를 우선합니다.</div>' +
        '<div class="info-data-table-wrap"><table class="info-data-table">' +
          "<thead><tr><th>스킬</th><th>구분</th><th>효과</th><th>추천 상황</th><th>교체·제외 시점</th><th>대표 재료 카드</th></tr></thead>" +
          "<tbody>" + (d.skillCatalog || []).map(function (sk) {
            return "<tr><td><strong>" + esc(resolveElementText(sk.name, elObj)) + '</strong></td><td><span class="cat-tag">' + esc(sk.category) + "</span></td><td>" + esc(sk.effect) + "</td><td>" + esc(sk.whenToPick) + "</td><td>" + esc(sk.whenToDrop) + "</td><td>" + esc(resolveElementText(sk.sourceRank + " " + sk.sourceCard, elObj)) + "</td></tr>";
          }).join("") + "</tbody>" +
        "</table></div>" +
      "</div>"
    );

    return (
      '<section class="mc-char-panel">' +
        '<div class="mc-char-head">' +
          '<div><span class="calc-eyebrow">19캐릭터 × 4대 용도 동적 맞춤 가이드</span><h3>' + esc(cg.job) + " · " + esc(dyn.buildMode.shortLabel) + " · " + esc(elObj.label) + " 레시피</h3></div>" +
          '<div class="mc-char-controls">' +
            '<select id="mcCharSelect" class="select-input" aria-label="캐릭터 선택">' + charOpts + "</select>" +
            '<button type="button" class="btn btn-sm btn-primary" data-mc-action="apply-char-preset">추천 세팅 적용</button>' +
            '<button type="button" class="btn btn-sm" data-mc-action="toggle-skill-guide">' + (ps.showSkillGuide ? "해설·재료표 닫기" : "옵션 해설 · 교체 재료표") + "</button>" +
          "</div>" +
        "</div>" +
        '<div class="mc-mode-tabs">' + modeTabs + "</div>" +
        '<div class="mc-char-pills">' +
          '<div class="mc-info-pill"><em>추천 속성 · ' + esc(ruleLabel) + '</em><strong>' + esc(getElementObj(cg.recommendedElement).label) + ' (' + esc(getElementObj(cg.recommendedElement).cardName) + ')</strong><small>' + esc(cg.elementReason) + "</small></div>" +
          '<div class="mc-info-pill"><em>11랭 재뽑 목표</em><strong>' + esc(cg.rerollTarget.primary) + '</strong><small>' + esc(cg.rerollTarget.goal) + "</small></div>" +
          '<div class="mc-info-pill"><em>보조 우선 스탯</em><strong>' + esc(cg.subStats) + '</strong><small>' + esc(cg.rerollTarget.tip) + "</small></div>" +
          '<div class="mc-info-pill is-tip"><em>캐릭터 핵심 팁</em><strong>' + esc(cg.attackType) + " · " + esc(cg.mainStat) + '</strong><small>' + esc(cg.guideTip) + "</small></div>" +
        "</div>" +
        skill8Html +
        refTable +
      "</section>"
    );
  }

  function renderHtml() {
    var d = getData();
    var ps = getProfileState();
    var cg = getCharacterGuide(ps.jobName);
    var elObj = getElementObj(ps.elementId);
    var dyn = buildDynamicRecipeSet(cg, ps.buildMode, elObj);
    var checked = ps.checkedIds;

    var cpCat = (d.cpMaterials && d.cpMaterials.cat) || [];
    var cpGold = dyn.cpGold11;
    var allSteps = [];
    (d.stages || []).forEach(function (st) { (st.steps || []).forEach(function (sp) { allSteps.push(sp); }); });
    var totalChecks = cpCat.length + cpGold.length + allSteps.length;
    var doneChecks = cpCat.concat(cpGold).concat(allSteps).filter(function (x) { return Boolean(checked[x.id]); }).length;
    var pct = totalChecks ? Math.round((doneChecks / totalChecks) * 100) : 0;

    var elChips = (d.elements || []).map(function (el) {
      var act = el.id === elObj.id;
      var isRec = el.id === cg.recommendedElement;
      return (
        '<button type="button" class="mc-el-chip' + (act ? " is-active" : "") + '" data-mc-action="select-el" data-el="' + esc(el.id) + '" style="--el-color:' + esc(el.color) + ';">' +
          '<i class="mc-el-dot"></i>' +
          '<span>' + esc(el.label) + (isRec ? "★" : "") + "</span>" +
          '<small>' + esc(el.cardName) + "</small>" +
        "</button>"
      );
    }).join("");

    var filterTabs = [
      { key: "all", label: "전체 보기" },
      { key: "stage_cat", label: "1. 조합냥이" },
      { key: "stage_gold11", label: "2. 11랭 금카" },
      { key: "stage_reroll", label: "3. 금카 재뽑" },
      { key: "calc", label: "비용 계산기" }
    ].map(function (f) {
      return '<button type="button" class="chip' + (_state.stageFilter === f.key ? " active" : "") + '" data-mc-action="filter-stage" data-stage="' + f.key + '">' + esc(f.label) + "</button>";
    }).join("");

    var renderCpGroup = function (title, items) {
      var done = items.filter(function (x) { return Boolean(checked[x.id]); }).length;
      return (
        '<div class="mc-cp-box">' +
          '<div class="mc-cp-head"><strong>' + esc(title) + '</strong><span>' + done + " / " + items.length + "</span></div>" +
          '<div class="mc-cp-list">' +
            items.map(function (it) {
              var on = Boolean(checked[it.id]);
              return (
                '<label class="mc-cp-item' + (on ? " is-done" : "") + (it.optional ? " is-opt" : "") + '">' +
                  '<input type="checkbox" data-mc-check="' + esc(it.id) + '"' + (on ? " checked" : "") + " />" +
                  '<span class="mc-rank-tag">' + esc(resolveElementText(it.rank, elObj)) + "</span>" +
                  '<strong class="mc-cp-name">' + esc(resolveElementText(it.name, elObj)) + "</strong>" +
                  '<span class="mc-cp-skill">' + esc(resolveElementText(it.skill, elObj)) + "</span>" +
                "</label>"
              );
            }).join("") +
          "</div>" +
        "</div>"
      );
    };

    var showCp = _state.stageFilter === "all" || _state.stageFilter === "stage_cat" || _state.stageFilter === "stage_gold11";
    var cpHtml = !showCp ? "" : (
      '<section class="mc-cp-grid">' +
        ((_state.stageFilter === "all" || _state.stageFilter === "stage_cat") ? renderCpGroup("1단계 준비 · 조합냥이 CP 재료", cpCat) : "") +
        ((_state.stageFilter === "all" || _state.stageFilter === "stage_gold11") ? renderCpGroup("2단계 준비 · " + cg.job + " (" + dyn.buildMode.shortLabel + ") CP 재료", cpGold) : "") +
      "</section>"
    );

    var stagesHtml = (d.stages || []).filter(function (st) {
      return _state.stageFilter === "all" || _state.stageFilter === st.id;
    }).map(function (st) {
      var stepsHtml = (st.steps || []).map(function (sp) {
        var done = Boolean(checked[sp.id]);
        var alertCls = sp.equipAlert ? (sp.equipAlert.type === "unequip" ? "is-unequip" : (sp.equipAlert.type === "equip" ? "is-equip" : "is-info")) : "";

        // Swap in dynamic recipes for Stage 2 crafting steps
        var activeRecipes = sp.recipes || [];
        if (sp.id === "gold_step_1") activeRecipes = dyn.jellyRecipes;
        else if (sp.id === "gold_step_2") activeRecipes = dyn.lumRecipes;
        else if (sp.id === "gold_step_4") activeRecipes = [dyn.finalRecipe];

        var recipesHtml = activeRecipes.map(function (r) { return renderRecipeFlow(r, elObj); }).join("");
        var rerollCallout = sp.id === "rr_step_1"
          ? '<div class="mc-reroll-callout"><strong>' + esc(cg.job) + " 재뽑 기준:</strong> " + esc(cg.rerollTarget.goal) + " · 우선 스탯 <b>" + esc(cg.rerollTarget.priorityStats.join(" > ")) + "</b> — " + esc(cg.rerollTarget.tip) + "</div>"
          : "";

        return (
          '<article class="mc-step-card' + (done ? " is-done" : "") + '">' +
            '<div class="mc-step-head">' +
              '<label class="guide-check-label">' +
                '<input type="checkbox" data-mc-check="' + esc(sp.id) + '"' + (done ? " checked" : "") + " />" +
                "<strong>" + esc(resolveElementText(sp.title, elObj)) + "</strong>" +
              "</label>" +
            "</div>" +
            (sp.equipAlert ? '<div class="mc-alert ' + alertCls + '">' + esc(resolveElementText(sp.equipAlert.text, elObj)) + "</div>" : "") +
            rerollCallout +
            '<p class="mc-step-body">' + esc(resolveElementText(sp.body, elObj)) + "</p>" +
            (recipesHtml ? '<div class="mc-recipes-wrap">' + recipesHtml + "</div>" : "") +
            renderImagesStrip(sp.images) +
          "</article>"
        );
      }).join("");

      var proofHtml = (st.proofGallery && st.proofGallery.length)
        ? '<div class="mc-proof-box"><h4>실전 인증 &amp; 댓글 꿀팁</h4>' + renderImagesStrip(st.proofGallery) + "</div>"
        : "";

      return (
        '<section class="mc-stage-section">' +
          '<div class="mc-stage-head">' +
            '<div><span class="tier-pill">' + esc(st.badge) + "</span><h3>" + st.num + "단계. " + esc(resolveElementText(st.title, elObj)) + '</h3><p class="muted-note">' + esc(resolveElementText(st.subtitle, elObj)) + "</p></div>" +
          "</div>" +
          stepsHtml +
          proofHtml +
        "</section>"
      );
    }).join("");

    var showCalc = _state.stageFilter === "all" || _state.stageFilter === "calc";
    var calc = calcTotalCraftingBudget(ps.calcOpts, dyn.lumRecipes);
    var opts = ps.calcOpts;
    var calcHtml = !showCalc ? "" : (
      '<section class="mc-calc-panel">' +
        '<div class="mc-calc-head">' +
          '<div><span class="calc-eyebrow">' + esc(cg.job + " · " + dyn.buildMode.shortLabel) + ' 기준 초기하 확률 계산</span><h3>몬카 제작 예상 시드 &amp; 보수적 예산</h3></div>' +
        "</div>" +
        '<div class="mc-calc-controls">' +
          '<label class="eu-check-label"><input type="checkbox" data-mc-opt="hasEncyclopedia"' + (opts.hasEncyclopedia ? " checked" : "") + " /> 도감박사 (+1%)</label>" +
          '<label class="eu-check-label"><input type="checkbox" data-mc-opt="includeGoldJelly"' + (opts.includeGoldJelly ? " checked" : "") + " /> 부전자전 1랭 금카 젤리삐 (+3% / 해제 시 동카 +1%)</label>" +
          '<label class="eu-check-label"><input type="checkbox" data-mc-opt="hasGrowthLv10"' + (opts.hasGrowthLv10 ? " checked" : "") + " /> 성장의 보람 Lv.10 (+1%)</label>" +
          '<label class="eu-check-label"><input type="checkbox" data-mc-opt="hasGodTitle"' + (opts.hasGodTitle ? " checked" : "") + " /> 칭호 뽑기의 신 (+2%)</label>" +
          '<label class="mc-inline-num">기본 금카 확률(%) <input type="number" step="0.5" min="0.5" max="30" class="text-input" data-mc-num="baseGoldRatePct" value="' + esc(opts.baseGoldRatePct) + '" /></label>' +
          '<label class="mc-inline-num">재뽑 횟수 <input type="number" step="1" min="0" max="50" class="text-input" data-mc-num="rerollCount" value="' + esc(opts.rerollCount) + '" /></label>' +
        "</div>" +
        '<div class="mc-kpi-grid">' +
          '<div class="seed-kpi-card is-grand"><span class="seed-kpi-label">평균 예상 총 시드</span><strong>' + esc(fmtSeedMan(calc.totalAvgSeedMan)) + '</strong><small>최종 금카 확률 약 ' + calc.effectiveGoldPct.toFixed(1) + "%</small></div>" +
          '<div class="seed-kpi-card"><span class="seed-kpi-label">90% 보수적 예산</span><strong>' + esc(fmtSeedMan(calc.totalP90SeedMan)) + '</strong><small>루미너스 평균 ' + calc.luminousAvgTries + "트</small></div>" +
          '<div class="seed-kpi-card"><span class="seed-kpi-label">최종 금카 기대 트라이</span><strong>' + calc.finalAvgTries + '회</strong><small>90% 기준 ' + calc.finalP90Tries + "회</small></div>" +
        "</div>" +
        '<div class="info-data-table-wrap"><table class="info-data-table">' +
          "<thead><tr><th>단계</th><th>확률</th><th>평균 트라이</th><th>90% 트라이</th><th>평균 시드</th><th>90% 예산</th></tr></thead>" +
          "<tbody>" + calc.rows.map(function (r) {
            return "<tr><td><strong>" + esc(r.label) + "</strong></td><td>" + (r.probPct != null ? r.probPct.toFixed(2) + "%" : "-") + "</td><td>" + r.avgTries + "회</td><td>" + r.p90Tries + "회</td><td>" + esc(fmtSeedMan(r.avgCostMan)) + "</td><td>" + esc(fmtSeedMan(r.p90CostMan)) + "</td></tr>";
          }).join("") + "</tbody>" +
        "</table></div>" +
      "</section>"
    );

    var lbHtml = !_state.lightbox ? "" : (
      '<div class="mc-lightbox" data-mc-action="close-lightbox" role="dialog" aria-modal="true">' +
        '<div class="mc-lightbox-inner">' +
          '<button type="button" class="btn btn-sm mc-lb-close" data-mc-action="close-lightbox">닫기</button>' +
          '<img src="' + esc(_state.lightbox.src) + '" alt="' + esc(_state.lightbox.caption) + '" />' +
          '<p>' + esc(_state.lightbox.caption) + "</p>" +
        "</div>" +
      "</div>"
    );

    return (
      '<div class="guide-shell mc-shell" data-guide-mode="moncard">' +
        '<section class="calc-top-bar buff-top-bar">' +
          '<div class="calc-top-row">' +
            '<div class="calc-top-title">' +
              '<span class="calc-eyebrow">출처: ' + esc(d.sourceCredit || "매직위버 공략") + " · 19캐릭터 × 4용도 맞춤</span>" +
              "<h2>몬스터카드 제작 가이드 (조합냥이 → 11랭 금카 → 재뽑)</h2>" +
            "</div>" +
            '<div class="calc-top-controls">' +
              '<span class="muted-note">진행률 <strong>' + doneChecks + " / " + totalChecks + " (" + pct + "%)</strong></span>" +
              '<button type="button" class="btn btn-sm" data-mc-action="reset-checks">진행 초기화</button>' +
            "</div>" +
          "</div>" +
          '<div class="progress-track mini-track" style="margin-top:8px;"><div class="progress-fill is-quest" style="width:' + pct + '%"></div></div>' +
          '<div class="mc-el-bar"><span class="mc-el-label">내 속성 선택 (★ 추천):</span>' + elChips + "</div>" +
          '<div class="cat-chips" style="margin-top:8px;">' + filterTabs + "</div>" +
        "</section>" +
        renderCharCustomPanel(d, ps, cg, dyn) +
        cpHtml +
        stagesHtml +
        calcHtml +
        lbHtml +
      "</div>"
    );
  }

  function handleClick(e) {
    var btn = e.target.closest("[data-mc-action]");
    if (!btn) return false;
    var act = btn.dataset.mcAction;
    if (act === "select-el") {
      updateProfileState({ elementId: btn.dataset.el });
    } else if (act === "select-mode") {
      updateProfileState({ buildMode: btn.dataset.mode });
    } else if (act === "apply-char-preset") {
      var cg = getCharacterGuide(getProfileState().jobName);
      updateProfileState({ elementId: cg.recommendedElement, buildMode: cg.recommendedMode });
      _onToast(cg.job + " 추천 세팅(" + getElementObj(cg.recommendedElement).label + " · " + getBuildModeObj(cg.recommendedMode).shortLabel + ")을 적용했습니다.", "success");
    } else if (act === "toggle-skill-guide") {
      updateProfileState({ showSkillGuide: !getProfileState().showSkillGuide });
    } else if (act === "filter-stage") {
      _state.stageFilter = btn.dataset.stage || "all";
    } else if (act === "reset-checks") {
      updateProfileState({ checkedIds: {} });
      _onToast("현재 캐릭터의 몬카 제작 체크리스트를 초기화했습니다.");
    } else if (act === "open-lightbox") {
      _state.lightbox = { src: btn.dataset.src, caption: btn.dataset.caption || "" };
    } else if (act === "close-lightbox") {
      if (e.target.classList.contains("mc-lightbox") || btn.classList.contains("mc-lb-close")) {
        _state.lightbox = null;
      } else {
        return true;
      }
    } else {
      return false;
    }
    _onRefresh();
    return true;
  }

  function handleChange(e) {
    var t = e.target;
    if (t.id === "mcCharSelect") {
      var cg = getCharacterGuide(t.value);
      updateProfileState({ jobName: cg.job, elementId: cg.recommendedElement, buildMode: cg.recommendedMode });
      _onRefresh();
      return true;
    }
    if (t.dataset && t.dataset.mcCheck) {
      var ps = getProfileState();
      var nextChecked = Object.assign({}, ps.checkedIds);
      nextChecked[t.dataset.mcCheck] = Boolean(t.checked);
      updateProfileState({ checkedIds: nextChecked });
      _onRefresh();
      return true;
    }
    if (t.dataset && t.dataset.mcOpt) {
      var ps2 = getProfileState();
      var nextOpts = Object.assign({}, ps2.calcOpts);
      nextOpts[t.dataset.mcOpt] = Boolean(t.checked);
      updateProfileState({ calcOpts: nextOpts });
      _onRefresh();
      return true;
    }
    if (t.dataset && t.dataset.mcNum) {
      var ps3 = getProfileState();
      var nextOpts3 = Object.assign({}, ps3.calcOpts);
      nextOpts3[t.dataset.mcNum] = Number(t.value);
      updateProfileState({ calcOpts: nextOpts3 });
      _onRefresh();
      return true;
    }
    return false;
  }

  function closeLightbox() {
    if (!_state.lightbox) return false;
    _state.lightbox = null;
    _onRefresh();
    return true;
  }

  function init(cfg) {
    var c = cfg || {};
    _data = (c.data && typeof c.data === "object") ? c.data : ((global.TW_FALLBACK_DATA && global.TW_FALLBACK_DATA.moncardGuide) || null);
    if (typeof c.onToast === "function") _onToast = c.onToast;
    if (typeof c.onRefresh === "function") _onRefresh = c.onRefresh;
  }

  global.TWMonCard = {
    init: init,
    renderHtml: renderHtml,
    handleClick: handleClick,
    handleChange: handleChange,
    closeLightbox: closeLightbox,
    comb: comb,
    calcSkillKeepProb: calcSkillKeepProb,
    calcExpectedTries: calcExpectedTries,
    calcTrialsForConfidence: calcTrialsForConfidence,
    resolveElementText: resolveElementText,
    getCharacterGuide: getCharacterGuide,
    buildDynamicRecipeSet: buildDynamicRecipeSet,
    calcTotalCraftingBudget: calcTotalCraftingBudget,
    getProfileState: getProfileState,
    updateProfileState: updateProfileState
  };
})(window);
