/* TalesWeaver DB - My Build workspace controller and public API. */
(function (global) {
  "use strict";

  var ctx = global.TWBuildCtx;
  var engine = ctx.engine;
  var modals = ctx.modals;
  var recommend = ctx.recommend;

  var SUB_TABS = [
    { key: "loadout", label: "통합 스펙 세팅" },
    { key: "compare", label: "세팅 비교 (P1 vs P2/P3)" }
  ];

  var QUICK_TIERS = ["어비스", "이클립스", "세크리드"];
  var SET_SLOTS = ["투구", "머리", "몸", "손", "다리"];
  var CORE_SLOTS = ["무기", "갑옷", "손목"];

  var DRAWER_STORAGE_KEY = "tw_mb_drawer_open";
  var sharedComparison = null;

  function loadInitialDrawerOpen() {
    try {
      var saved = global.localStorage && global.localStorage.getItem(DRAWER_STORAGE_KEY);
      if (saved === "1" || saved === "true") return true;
      if (saved === "0" || saved === "false") return false;
    } catch (_) {}
    var w = typeof global.innerWidth === "number" ? global.innerWidth : 1600;
    return w >= 1024;
  }

  function persistDrawerOpen(val) {
    try {
      if (global.localStorage) {
        global.localStorage.setItem(DRAWER_STORAGE_KEY, val ? "1" : "0");
      }
    } catch (_) {}
  }

  function syncDrawerBodyLock() {
    if (!global.document || !global.document.body || !global.document.body.classList) return;
    if (global.TWState.getBuildViewMode() === "simple") {
      global.document.body.classList.remove("mb-drawer-lock");
      return;
    }
    var w = typeof global.innerWidth === "number" ? global.innerWidth : 1600;
    var lockRight = Boolean(_ui.slotDrawer && _ui.slotDrawer.open && w <= 768);
    var lockModal = w <= 768 && (_ui.specModal.open || _ui.presetTryOnModal.open || _ui.extPickerModal.open);
    global.document.body.classList.toggle("mb-drawer-lock", lockRight || lockModal);
  }

  // Runtime UI-only state (never persisted in localStorage except drawer toggle key)
  var _ui = ctx.ui = {
    wsTab: "loadout",
    simpleRecSlot: "무기",
    sideDrawerOpen: loadInitialDrawerOpen(),
    sideAcc: {
      char: true,
      stats: true
    },
    tobe: {
      slots: {},
      costBySlot: {}
    },
    slotDrawer: {
      open: false,
      mode: "tobe",
      slot: "무기"
    },
    equipLayout: "grid",
    selectedSlot: "무기",
    highlightUnderLimit: false,
    previewMode: false,
    keepExtOnTryOn: true,
    prevEvalSnap: null,
    dopingModal: { open: false, tab: "hit", baseDmg: 0, baseRawDmg: 0, baseAcc: 0, baseCrit: 0 },
    breakdownModal: { open: false, tab: "hit" },
    specModal: { open: false, tab: "pet_inner" },
    presetTryOnModal: { open: false, tier: "이클립스", includeCore: false, enchantMode: "primary_max", keepExt: true },
    extPickerModal: { open: false, kind: "ability", slot: "무기", index: 0, q: "", group: "전체", grade: "전체", effect: "전체" },
    matrixFilter: { q: "", kind: "all", groupId: "all", status: "all" },
    tryOn: {
      active: false,
      slot: "",
      label: "",
      costNote: "",
      costEok: 0,
      itemId: "",
      enchantMode: "primary_max",
      virtualPreset: null
    }
  };

  var COMPARE_MODES = [
    { key: "ability", label: "어빌리티 교체 순위" },
    { key: "equipment", label: "장비 교체 순위" },
    { key: "option", label: "부가옵션 교체 순위" }
  ];

  var _bound = false;

  var _tabsBound = false;

  var _escBound = false;

  function tierToPillHtml(chk, overrideText) {
    if (!chk) return '<span class="mb-pill is-neutral">기믹/장비 기준</span>';
    var cls = chk.tier === "green" ? "is-ok" : (chk.tier === "yellow" ? "is-warn" : (chk.tier === "red" ? "is-bad" : "is-neutral"));
    return '<span class="mb-pill ' + cls + '">' + engine.esc(overrideText || chk.label || "기믹/장비 기준") + "</span>";
  }

  function $(id) {
    return document.getElementById(id);
  }

  function encodeRelPath(rel) {
    return String(rel || "").split("/").map(encodeURIComponent).join("/");
  }

  function safeAssetSrc(icon) {
    if (!icon || typeof icon !== "string") return "";
    if (global.TWAsset && typeof global.TWAsset.resolveImageUrl === "function") {
      return global.TWAsset.resolveImageUrl(icon);
    }
    var trimmed = icon.trim().replace(/^\/+/, "");
    if (!trimmed || trimmed.indexOf("..") >= 0 || /^https?:/i.test(trimmed) || /^javascript:/i.test(trimmed)) return "";
    return "./assets/images/" + encodeRelPath(trimmed);
  }

  function renderThumb(icon, fallbackText, cls) {
    var src = safeAssetSrc(icon);
    var c = cls || "mb-thumb";
    if (!src) return '<span class="' + c + ' is-fb" aria-hidden="true">' + engine.esc(fallbackText || "◇") + "</span>";
    return (
      '<span class="' + c + '" aria-hidden="true">' +
        '<img src="' + engine.esc(src) + '" alt="" class="mb-thumb-img" loading="lazy" decoding="async" />' +
        '<span class="mb-thumb-fb">' + engine.esc(fallbackText || "◇") + "</span>" +
      "</span>"
    );
  }

  function getActiveSubTab() {
    var b = engine.getBuildState();
    return b.activeSubTab === "compare" ? "compare" : "loadout";
  }

  function getActiveWorkspaceTab() {
    var b = engine.getBuildState();
    return b.activeSubTab === "compare" ? "compare" : "loadout";
  }

  function isSideDrawerOpen() {
    return Boolean(_ui.sideDrawerOpen);
  }

  function setSideDrawerOpen(nextOpen, options) {
    var o = options || {};
    _ui.sideDrawerOpen = Boolean(nextOpen);
    persistDrawerOpen(_ui.sideDrawerOpen);
    syncDrawerBodyLock();
    if (!o.skipRender) render();
    return _ui.sideDrawerOpen;
  }

  function scrollToSideAccordion(id) {
    if (!global.document || typeof global.document.getElementById !== "function") return;
    var el = global.document.getElementById(id);
    if (el && typeof el.scrollIntoView === "function") {
      try { el.scrollIntoView({ behavior: "smooth", block: "nearest" }); } catch (_) {}
    }
  }

  function showExpertMode() {
    if (global.TWState.getBuildViewMode() === "simple") global.TWState.setBuildViewMode("expert");
  }

  function setWorkspaceTab(wsKey, options) {
    var b = engine.getBuildState();
    var scrollId = "";
    if (wsKey === "compare") {
      _ui.wsTab = "compare";
      b.activeSubTab = "compare";
    } else if (wsKey === "stats" || wsKey === "spec") {
      _ui.wsTab = "loadout";
      b.activeSubTab = "loadout";
      _ui.sideDrawerOpen = true;
      _ui.sideAcc.char = true;
      _ui.sideAcc.stats = true;
      persistDrawerOpen(true);
      scrollId = "mbSideAccStats";
    } else if (wsKey === "buffs" || wsKey === "doping") {
      _ui.wsTab = "loadout";
      b.activeSubTab = "loadout";
      _ui.sideDrawerOpen = true;
      _ui.specModal = { open: true, tab: "passive_cap" };
      persistDrawerOpen(true);
    } else if (wsKey === "loadout" || wsKey === "equip") {
      _ui.wsTab = "loadout";
      b.activeSubTab = "loadout";
    } else {
      return false;
    }
    if ((wsKey !== "loadout" && wsKey !== "equip") || (options && options.expert)) showExpertMode();
    syncDrawerBodyLock();
    engine.saveBuildState(b, { skipSync: true });
    render();
    if (scrollId) {
      scrollToSideAccordion(scrollId);
    }
    if (!options || !options.silent) {
      ctx.callbacks.onSubTabChange(b.activeSubTab);
    }
    return true;
  }

  function setActiveSubTab(tabKey, options) {
    return setWorkspaceTab(tabKey, options);
  }

  function selectSlot(slotKey) {
    if (engine.SLOTS.indexOf(slotKey) < 0) return false;
    _ui.selectedSlot = slotKey;
    render();
    return true;
  }

  function isSlotDifferent(a, b) {
    if (!a && !b) return false;
    if (!a || !b) return true;
    var keys = ["itemId", "enabled", "polished", "enhanceLevel", "enchantMode", "baseP", "enchP", "baseS", "enchS", "baseAcc", "baseCrit", "baseDef", "baseMr", "baseEva", "sienaPct"];
    for (var i = 0; i < keys.length; i++) {
      var k = keys[i];
      if (String(a[k] == null ? "" : a[k]) !== String(b[k] == null ? "" : b[k])) return true;
    }
    var abA = JSON.stringify(a.abilities || []);
    var abB = JSON.stringify(b.abilities || []);
    if (abA !== abB) return true;
    var opA = JSON.stringify(engine.getSlotOptions(a));
    var opB = JSON.stringify(engine.getSlotOptions(b));
    return opA !== opB;
  }

  function getToBeChangedKeys(preset) {
    var p = preset;
    if (!p) {
      var b = engine.getBuildState();
      p = b && b.presets && b.presets[String(b.activePreset)];
    }
    if (!p || !p.slots) return [];
    var out = [];
    for (var i = 0; i < engine.SLOTS.length; i++) {
      var sk = engine.SLOTS[i];
      var tb = _ui.tobe.slots[sk];
      if (tb && isSlotDifferent(p.slots[sk], tb)) out.push(sk);
    }
    return out;
  }

  function buildToBePreset(p) {
    var changed = getToBeChangedKeys(p);
    if (!changed.length) return null;
    var sim = engine.clone(p);
    for (var i = 0; i < changed.length; i++) {
      var sk = changed[i];
      sim.slots[sk] = engine.clone(_ui.tobe.slots[sk]);
    }
    if (changed.indexOf("무기") >= 0) engine.updateWeaponAddForPreview(sim);
    return sim;
  }

  function getToBeTotalCostEok(p) {
    var changed = getToBeChangedKeys(p);
    var sum = 0;
    for (var i = 0; i < changed.length; i++) {
      var sk = changed[i];
      if (typeof _ui.tobe.costBySlot[sk] === "number" && Number.isFinite(_ui.tobe.costBySlot[sk])) {
        sum += Math.max(0, _ui.tobe.costBySlot[sk]);
      } else {
        var tbIt = _ui.tobe.slots[sk] && engine.getItemById(_ui.tobe.slots[sk].itemId);
        var asIt = p.slots[sk] && engine.getItemById(p.slots[sk].itemId);
        if (tbIt && (!asIt || tbIt.id !== asIt.id)) {
          sum += recommend.estimateItemCostEok(sk, tbIt, _ui.tobe.slots[sk].enchantMode);
        } else if (tbIt && _ui.tobe.slots[sk].enchantMode !== (p.slots[sk] && p.slots[sk].enchantMode)) {
          sum += global.TWMarket ? global.TWMarket.getUpgradeCostEok("primaryMax") : 0;
        }
      }
    }
    return Math.round(sum * 10) / 10;
  }

  function computeSlotMarginalPct(p, baseEv, sk) {
    var tb = _ui.tobe.slots[sk];
    if (!tb) return { dmgPct: 0, rawDmgPct: 0, coeffPct: 0, deltaCoeff: 0, deltaPrim: 0, isCapLocked: false, isUnpiercedLocked: false };
    var simOne = engine.clone(p);
    simOne.slots[sk] = engine.clone(tb);
    var evOne = engine.evaluateBuild(simOne);
    var useHunt = engine.isHuntingMode(p);
    var bD = (useHunt && baseEv.huntDamage) ? baseEv.huntDamage : baseEv.damage;
    var aD = (useHunt && evOne.huntDamage) ? evOne.huntDamage : evOne.damage;
    var baseCoeff = Math.max(1, (baseEv.totals && baseEv.totals.totalCoeff) || 1);
    var coeffPct = (((evOne.totals.totalCoeff || 0) - (baseEv.totals.totalCoeff || 0)) / baseCoeff) * 100;
    var bDisp = Math.max(1, (bD && bD.totalSkillDmg) || 1);
    var dmgPct = (((aD.totalSkillDmg || 0) - (bD.totalSkillDmg || 0)) / bDisp) * 100;
    var bRaw = Math.max(1, (bD && bD.rawTotalSkillDmg) || 1);
    var rawDmgPct = (((aD.rawTotalSkillDmg || 0) - (bD.rawTotalSkillDmg || 0)) / bRaw) * 100;
    var isCapLocked = Boolean(bD && aD && bD.isCapped && aD.isCapped && Math.abs(dmgPct) < 0.05);
    var isUnpiercedLocked = Boolean(bD && aD && bD.netCoeff <= 1 && aD.netCoeff <= 1 && Math.abs(dmgPct) < 0.05);
    return {
      dmgPct: dmgPct,
      rawDmgPct: rawDmgPct,
      coeffPct: coeffPct,
      deltaCoeff: Math.round(evOne.totals.totalCoeff || 0) - Math.round(baseEv.totals.totalCoeff || 0),
      deltaPrim: Math.round(evOne.totals.equipP || 0) - Math.round(baseEv.totals.equipP || 0),
      isCapLocked: isCapLocked,
      isUnpiercedLocked: isUnpiercedLocked
    };
  }

  function syncTryOnMirror(p) {
    var changed = getToBeChangedKeys(p);
    if (!changed.length) {
      _ui.tryOn = { active: false, slot: "", label: "", costNote: "", costEok: 0, itemId: "", enchantMode: "primary_max", virtualPreset: null };
      return;
    }
    var lastSk = changed[changed.length - 1];
    var tbSlot = _ui.tobe.slots[lastSk];
    var tbItem = tbSlot && engine.getItemById(tbSlot.itemId);
    var totalCost = getToBeTotalCostEok(p);
    _ui.tryOn = {
      active: true,
      slot: lastSk,
      label: changed.length > 1 ? ("변경안 " + changed.length + "부위") : (tbItem ? tbItem.name : (lastSk + " 변경안")),
      costNote: totalCost > 0 ? ("추정 ~" + totalCost + "억") : "",
      costEok: totalCost,
      itemId: (tbItem && tbItem.id) || "",
      enchantMode: (tbSlot && tbSlot.enchantMode) || "primary_max",
      virtualPreset: buildToBePreset(p)
    };
  }

  function setToBeSlot(sk, slotObj, costEok) {
    if (!sk || engine.SLOTS.indexOf(sk) < 0 || !slotObj) return false;
    var b = engine.getBuildState();
    var p = b.presets[String(b.activePreset)];
    _ui.tobe.slots[sk] = engine.clone(slotObj);
    if (typeof costEok === "number" && Number.isFinite(costEok)) {
      _ui.tobe.costBySlot[sk] = Math.max(0, costEok);
    } else {
      delete _ui.tobe.costBySlot[sk];
    }
    if (!isSlotDifferent(p.slots[sk], _ui.tobe.slots[sk])) {
      delete _ui.tobe.slots[sk];
      delete _ui.tobe.costBySlot[sk];
    }
    _ui.selectedSlot = sk;
    syncTryOnMirror(p);
    return true;
  }

  function resetToBe(slotKey) {
    var b = engine.getBuildState();
    var p = b.presets[String(b.activePreset)];
    if (slotKey && engine.SLOTS.indexOf(slotKey) >= 0) {
      delete _ui.tobe.slots[slotKey];
      delete _ui.tobe.costBySlot[slotKey];
    } else {
      _ui.tobe = { slots: {}, costBySlot: {} };
    }
    syncTryOnMirror(p);
    render();
    return true;
  }

  function commitToBe() {
    var b = engine.getBuildState();
    var pKey = String(b.activePreset);
    var p = b.presets[pKey];
    var changed = getToBeChangedKeys(p);
    if (!changed.length) return false;
    _ui.prevEvalSnap = engine.evaluateBuild(p);
    var appliedPreset = buildToBePreset(p);
    if (appliedPreset) {
      b.presets[pKey] = appliedPreset;
    }
    _ui.tobe = { slots: {}, costBySlot: {} };
    syncTryOnMirror(b.presets[pKey]);
    engine.saveBuildState(b);
    render();
    ctx.callbacks.onToast("TO-BE 변경안 " + changed.length + "부위를 현장비에 확정 적용했습니다!", "success");
    return true;
  }

  function openSlotDrawer(mode, slotKey) {
    showExpertMode();
    var m = mode === "asis" ? "asis" : "tobe";
    var sk = engine.SLOTS.indexOf(slotKey) >= 0 ? slotKey : (_ui.selectedSlot || "무기");
    _ui.selectedSlot = sk;
    _ui.slotDrawer = { open: true, mode: m, slot: sk };
    syncDrawerBodyLock();
    render();
    return true;
  }

  function closeSlotDrawer() {
    _ui.slotDrawer.open = false;
    syncDrawerBodyLock();
    render();
    return true;
  }

  function startTryOn(slotKey, virtualPreset, label, costNote, meta) {
    if (!virtualPreset) return false;
    var m = meta || {};
    var targetSlot = slotKey || _ui.selectedSlot || "무기";
    var vSlot = virtualPreset.slots && virtualPreset.slots[targetSlot];
    if (vSlot) {
      showExpertMode();
      setToBeSlot(targetSlot, vSlot, typeof m.costEok === "number" ? m.costEok : undefined);
      if (label) _ui.tryOn.label = label;
      if (costNote) _ui.tryOn.costNote = costNote;
      render();
      return true;
    }
    return false;
  }

  function previewBurningExpiry() {
    var profile = global.TWState.getActiveProfile();
    var preset = profile.build.presets[String(profile.build.activePreset)];
    var result = global.TWBurningExpiry.simulate(profile, preset);
    if (!result || !result.slots.length) return false;
    _ui.tobe = { slots: {}, costBySlot: {}, expiryOwner: profile };
    result.slots.forEach(function (slot) {
      _ui.tobe.slots[slot.key] = engine.clone(result.preset.slots[slot.key]);
      _ui.tobe.costBySlot[slot.key] = 0;
    });
    _ui.selectedSlot = result.priorities.length ? result.priorities[0].key : result.slots[0].key;
    syncTryOnMirror(preset);
    _ui.tryOn.label = "만료 후 세팅";
    render();
    var hud = $("mbStickyHudSlot");
    if (hud && hud.scrollIntoView) hud.scrollIntoView({ block: "start" });
    return true;
  }

  function rebuildTryOnVirtual(itemId, enchMode, keepExt) {
    var b = engine.getBuildState();
    var p = b.presets[String(b.activePreset)];
    var sk = (_ui.slotDrawer.open ? _ui.slotDrawer.slot : "") || _ui.tryOn.slot || _ui.selectedSlot || "무기";
    var it = engine.getItemById(itemId);
    if (!p || !it) return false;
    var d = engine.getDmgData();
    var types = Array.isArray(d.calcTypes) ? d.calcTypes : [];
    var typeCfg = types.find(function (t) { return t.id === p.calcType; }) || types[0];
    var sObj = engine.clone(_ui.tobe.slots[sk] || p.slots[sk]);
    sObj.enabled = true;
    if (!keepExt) {
      sObj.abilities = [{ id: "", addIdx: -1, addVal: 0 }, { id: "", addIdx: -1, addVal: 0 }];
      sObj.options = [{ id: "", val: 0 }, { id: "", val: 0 }, { id: "", val: 0 }];
      sObj.optionId = "";
      sObj.optionVal = 0;
    }
    var useMode = engine.ENCHANT_PRESET_KEYS.indexOf(enchMode) >= 0 ? enchMode : "primary_max";
    engine.applyItemToBuildSlot(sObj, it, typeCfg, useMode);
    setToBeSlot(sk, sObj, recommend.estimateItemCostEok(sk, it, sObj.enchantMode));
    render();
    return true;
  }

  function updateTryOnEnchantMode(enchMode) {
    if (!_ui.tryOn.active || !_ui.tryOn.itemId) return false;
    return rebuildTryOnVirtual(_ui.tryOn.itemId, enchMode, _ui.keepExtOnTryOn);
  }

  function commitTryOn() {
    return commitToBe();
  }

  function cancelTryOn() {
    if (!getToBeChangedKeys().length && !_ui.tryOn.active) return false;
    return resetToBe();
  }

  function getTryOnState() {
    var changed = getToBeChangedKeys();
    return {
      active: changed.length > 0 || _ui.tryOn.active,
      changedSlots: changed,
      slot: _ui.tryOn.slot,
      label: _ui.tryOn.label,
      costNote: _ui.tryOn.costNote,
      costEok: _ui.tryOn.costEok,
      itemId: _ui.tryOn.itemId,
      enchantMode: _ui.tryOn.enchantMode,
      virtualPreset: _ui.tryOn.virtualPreset ? engine.clone(_ui.tryOn.virtualPreset) : null
    };
  }

  /* ==========================================================================
   * Rendering Helpers
   * ========================================================================== */
  function renderSubTabs(active) {
    var host = $("buildSubTabs");
    if (!host) return;
    host.innerHTML = SUB_TABS.map(function (t) {
      return (
        '<button type="button" class="calc-subtab mb-subtab-btn' + (t.key === active ? " active" : "") + '" data-build-subtab="' + engine.esc(t.key) + '">' +
          engine.esc(t.label) +
        "</button>"
      );
    }).join("");
  }

  function formatDeltaChip(delta, suffix) {
    var d = Number(delta) || 0;
    if (Math.abs(d) < 0.01) return "";
    var cls = d > 0 ? "is-up" : "is-down";
    var arrow = d > 0 ? " ▲" : " ▼";
    var txt = suffix === "%" ? (d > 0 ? "+" : "") + d.toFixed(1) + "%" : engine.fmtSigned(d, suffix);
    return '<span class="mb-hud-delta ' + cls + '">' + engine.esc(txt + arrow) + "</span>";
  }

  function buildBossOptionsHtml(bosses, selectedBossId) {
    var list = Array.isArray(bosses) ? bosses : [];
    var groups = {};
    var order = [];
    list.forEach(function (b) {
      if (!b) return;
      var grp = b.group || "기타 보스";
      if (!groups[grp]) {
        groups[grp] = [];
        order.push(grp);
      }
      groups[grp].push(b);
    });
    return order.map(function (grp) {
      var opts = groups[grp].map(function (b) {
        var accTxt = Number(b.acc) > 0 ? ("명 " + engine.fmtNum(b.acc)) : "";
        var critTxt = Number(b.crit) > 0 ? ("크 " + engine.fmtNum(b.crit)) : "";
        var meta = (accTxt || critTxt) ? (" (" + [accTxt, critTxt].filter(Boolean).join(" · ") + ")") : "";
        return '<option value="' + engine.esc(b.id) + '"' + (b.id === selectedBossId ? " selected" : "") + ">" + engine.esc(b.name) + meta + "</option>";
      }).join("");
      return '<optgroup label="' + engine.esc(grp) + '">' + opts + "</optgroup>";
    }).join("");
  }

  function buildHudGroundOptions(selectedGroundId) {
    var grounds = (engine.getHitData().huntingGrounds || []);
    var groups = {};
    var order = [];
    grounds.forEach(function (g) {
      if (!g) return;
      var grp = g.group || "기타";
      if (!groups[grp]) {
        groups[grp] = [];
        order.push(grp);
      }
      groups[grp].push(g);
    });
    var html = '<option value=""' + (!selectedGroundId ? " selected" : "") + ">보스 기준 사용</option>";
    order.forEach(function (grp) {
      html += '<optgroup label="' + engine.esc(grp) + '">';
      groups[grp].forEach(function (g) {
        var accTxt = g.minAcc === g.maxAcc ? engine.fmtNum(g.maxAcc) : (engine.fmtNum(g.minAcc) + "~" + engine.fmtNum(g.maxAcc));
        html += '<option value="' + engine.esc(g.id) + '"' + (g.id === selectedGroundId ? " selected" : "") + ">" + engine.esc(g.name) + " (명 " + accTxt + ")</option>";
      });
      html += "</optgroup>";
    });
    return html;
  }

  function fmtCompactDmg(n) {
    var v = Number(n) || 0;
    if (v >= 100000000) return (v / 100000000).toFixed(2).replace(/\.?0+$/, "") + "억";
    if (v >= 10000) {
      return Number((v / 10000).toFixed(1)).toLocaleString("ko-KR", { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + "만";
    }
    return engine.fmtNum(v);
  }

  function renderHudPairHtml(beforeTxt, afterTxt, deltaVal, suffix) {
    var d = Number(deltaVal) || 0;
    var deltaCls = d > 0.005 ? "is-up" : (d < -0.005 ? "is-down" : "");
    var dTxt = Math.abs(d) < 0.005 ? "동일" : (suffix === "%" ? ((d > 0 ? "+" : "") + d.toFixed(1) + "%" + (d > 0 ? " ▲" : " ▼")) : (engine.fmtSigned(d, suffix) + (d > 0 ? " ▲" : " ▼")));
    return (
      '<div class="mb-hud-pair">' +
        '<span class="mb-hud-before">' + engine.esc(beforeTxt) + " →</span>" +
        '<div class="mb-hud-after-row"><strong>' + engine.esc(afterTxt) + '</strong><span class="mb-hud-delta ' + deltaCls + '">' + engine.esc(dTxt) + "</span></div>" +
      "</div>"
    );
  }

  function hudCutBadge(check) {
    var minimum = check.min != null ? check.min : check.cut;
    if (minimum == null) return tierToPillHtml(check);
    var text = check.tier === "red" ? engine.fmtSigned(check.gap) + " 부족" : check.label;
    var detail = "최소 " + engine.fmtNum(minimum);
    if (check.rec != null && check.rec > minimum) detail += " · 쾌적 " + engine.fmtNum(check.rec);
    return tierToPillHtml(check, text) +
      '<span class="mb-hud-threshold">' + engine.esc(detail) + '</span>';
  }

  function hudLevelChip(label, min, current, ok) {
    if (!min) return '<span class="mb-entry-req is-done">✓ ' + label + ' 무관</span>';
    return '<span class="mb-entry-req ' + (ok ? 'is-done">✓ ' : 'is-todo">✗ ') +
      label + (label === "코어 합" ? " " : " Lv.") + min + "+" + (ok ? "" : " (현재 " + current + ")") + "</span>";
  }

  var NO_TARGET_DAMAGE = "기믹/장비 기준";

  function targetConditions(selMon, monChk, p) {
    var gimmickBarHtml = "";
    if (selMon && monChk) {
      var qChips = monChk.entry.quests.map(function (qi) {
        return '<button type="button" class="mb-entry-chip' + (qi.done ? " is-done" : " is-todo") + '" data-mb-action="jump-quest" data-quest-id="' + engine.esc(qi.id) + '" title="클릭해 퀘스트 관계도에서 확인">' + (qi.done ? "✓ 선행 · " : "✗ 선행 · ") + engine.esc(qi.name.replace(/^\[[^\]]+\]\s*/, "")) + "</button>";
      }).join("");
      var entry = monChk.entry;
      var reqChips = hudLevelChip("에타", entry.etaReq, monChk.eta.val, entry.etaOk) +
        hudLevelChip("룬", entry.runeReq, Number(p.runeLevel) || 0, entry.runeOk);
      if (entry.levelReq > 0) reqChips += hudLevelChip("캐릭터", entry.levelReq, Number(p.level) || 0, Number(p.level) >= entry.levelReq);
      if (entry.coreReq > 0) reqChips += hudLevelChip("코어 합", entry.coreReq, entry.coreVal, entry.coreVal >= entry.coreReq);
      var e = entry.eligibility;
      var badge = '<span class="mb-entry-req" data-entry-status="' + engine.esc(e.status) +
        '" title="' + engine.esc(e.reason) + '">' + engine.esc(e.badge) + '</span>';
      if (global.TWRoutine) badge += '<span class="mb-entry-req">' +
        engine.esc(global.TWRoutine.verificationLabel(e.verification)) + '</span>';
      var hzHtml = (Array.isArray(selMon.hazardTags) ? selMon.hazardTags : []).map(function (tk) {
        var meta = engine.HAZARD_TAG_META[tk] || { label: tk, cls: "" };
        return '<span class="mb-hazard-pill ' + meta.cls + '">' + engine.esc(meta.label) + "</span>";
      }).join("");
      var hp = selMon.cuts && selMon.cuts.hpMin;
      var survival = hp ? '<span class="mb-hazard-pill is-qte">⚠ HP ' +
        (hp % 10000 === 0 ? engine.fmtNum(hp / 10000) + "만" : engine.fmtNum(hp)) + '+</span>' : "";
      gimmickBarHtml =
        '<div class="mb-target-gimmick-bar">' +
          '<div class="mb-condition-row"><b>입장 조건</b><div>' + badge + qChips + reqChips + '</div></div>' +
          '<div class="mb-condition-row"><b>생존·기믹</b><div>' + survival + hzHtml +
            '<span class="mb-gimmick-text">' + engine.esc(selMon.gimmickOneLiner || (!survival && !hzHtml ? "등록된 정보 없음" : "")) + '</span>' +
          '</div></div>' +
        '</div>';
    }

    return gimmickBarHtml;
  }

  var targetFilter = "all";

  var targetKinds = { all: "전체", boss: "보스", mob: "사냥 몹", wall: "퀘스트·뉴비벽", field: "필드보스" };

  function matchesKind(m, kind) {
    if (kind === "wall") return m.isNewbieWall || m.groupId === "quest_gate";
    if (kind === "field") return m.groupId === "field_bosses";
    return kind === "all" || m.entityType === kind;
  }

  function targetPicker(current) {
    current = current || { id: "", groupId: "" };
    var db = engine.getMonstersData();
    if (!matchesKind(current, targetFilter)) targetFilter = "all";
    var matching = db.monsters.filter(function (m) { return matchesKind(m, targetFilter); });
    function option(id, label, selected) {
      return '<option value="' + engine.esc(id) + '"' + (selected ? " selected" : "") + ">" + engine.esc(label) + "</option>";
    }
    var groups = db.groups.filter(function (g) { return matching.some(function (m) { return g.id === m.groupId; }); });
    var chips = Object.keys(targetKinds).map(function (key) {
      return '<button type="button" class="mb-target-chip' + (key === targetFilter ? ' is-active' : '') + '" aria-pressed="' + (key === targetFilter) +
        '" data-target-kind="' + key + '">' + targetKinds[key] + '</button>';
    });
    var targets = matching.filter(function (m) { return m.groupId === current.groupId; }).map(function (m) {
      var hints = m.hazardTags.map(function (tag) { return (engine.HAZARD_TAG_META[tag] || {label:""}).label.split(" ")[0]; });
      var difficulty = m.difficulty && !m.name.includes(m.difficulty) ? " · " + m.difficulty : "";
      return option(m.id, m.name + difficulty + " " + hints.join(" "), m.id === current.id);
    });
    return '<div class="mb-target-chips">' + chips.join("") + '</div><div class="mb-target-selects">' +
      '<label class="mb-hud-target-field">지역 / 던전<select class="mb-select mb-hud-sel" data-target-region>' +
      (current.id ? "" : '<option value="" selected disabled>지역 선택</option>') + groups.map(function (g) { return option(g.id, g.name, current.groupId === g.id); }).join("") + '</select></label>' +
      '<label class="mb-hud-target-field">개별 보스 / 몬스터<select class="mb-select mb-hud-sel" data-mb-target-monster="1">' + targets.join("") + '</select></label></div>';
  }

  function bindTargetPicker(container, onSelect) {
    function choose(e) {
      var el = e.target.closest("[data-target-kind],[data-target-region],[data-mb-target-monster]");
      if (!el || (e.type === "click") !== el.hasAttribute("data-target-kind")) return;
      var b = engine.getBuildState();
      var selected = container.querySelector("[data-mb-target-monster]");
      var current = selected ? engine.getMonsterById(selected.value) : engine.resolveSelectedMonster(b.presets[b.activePreset]);
      if (el.dataset.targetKind) targetFilter = el.dataset.targetKind;
      var m = el.hasAttribute("data-mb-target-monster") ? engine.getMonsterById(el.value) :
        (el.dataset.targetKind && current && matchesKind(current, targetFilter) ? current : engine.getMonstersData().monsters.find(function (item) {
          return matchesKind(item, targetFilter) && (!el.hasAttribute("data-target-region") || item.groupId === el.value);
        }));
      if (m) onSelect(m.id);
    }
    container.addEventListener("click", choose);
    container.addEventListener("change", choose);
  }

  function renderStickyHud(baseEv, displayEv, p, isTryOn, diffObj) {
    var hudMode = engine.isHuntingMode(p) ? "hunting" : "boss";
    var baseDmgObj = engine.getActiveDamageObj(baseEv, p);
    var dispDmgObj = engine.getActiveDamageObj(displayEv, p);
    var dCoeff = isTryOn ? diffObj.deltaCoeff : 0;
    var dPrim = isTryOn ? Math.round(displayEv.totals.equipP) - Math.round(baseEv.totals.equipP) : 0;
    var dAcc = isTryOn ? diffObj.deltaAcc : 0;
    var dCrit = isTryOn ? diffObj.deltaCrit : 0;

    var ab = displayEv.activeBoss;
    var selMon = engine.resolveSelectedMonster(p);
    var monChk = selMon ? engine.evaluateMonsterChecks(displayEv, p, selMon) : null;
    var pierceStatus = hudMode === "hunting" ? dispDmgObj.status : ab.status;
    var pierceBadge = monChk
      ? hudCutBadge(monChk.pierce)
      : (pierceStatus === "ok"
        ? '<span class="mb-pill is-ok">관통 달성</span>'
        : (pierceStatus === "warn" ? '<span class="mb-pill is-warn">부분 관통</span>' : '<span class="mb-pill is-bad">관통 부족</span>'));
    var primBadge = monChk
      ? hudCutBadge(monChk.primaryStat)
      : ('<span class="mb-hud-subk">' + engine.esc(displayEv.typeCfg.primaryKey) + "</span>");
    var targetCut = engine.resolveBossCutline(ab, displayEv.cutlineChecks, displayEv.totals.acc, displayEv.totals.crit);
    var activeGround = engine.resolveHuntingGround(p.groundId);
    var okActive = displayEv.onekill && displayEv.onekill.active;

    var accBadge = "", critBadge = "";
    if (monChk) {
      accBadge = hudCutBadge(monChk.acc);
      critBadge = hudMode === "hunting" && monChk.crit.tier === "neutral"
        ? '<span class="mb-pill is-cur">사냥 기준</span>'
        : hudCutBadge(monChk.crit);
    } else if (hudMode === "hunting") {
      var gUse = activeGround || (engine.getHitData().huntingGrounds || [])[0] || null;
      var gReq = gUse ? (Number(gUse.maxAcc) || 0) : 0;
      var gDiff = displayEv.totals.acc - gReq;
      accBadge = gReq > 0
        ? (gDiff >= 0 ? '<span class="mb-pill is-ok">+' + engine.fmtNum(gDiff) + " 통과</span>" : '<span class="mb-pill is-bad">' + engine.fmtSigned(gDiff) + " 부족</span>")
        : "";
      critBadge = '<span class="mb-pill is-cur">사냥 기준</span>';
    } else {
      accBadge = targetCut
        ? (targetCut.accOk ? '<span class="mb-pill is-ok">+' + engine.fmtNum(targetCut.accGap) + " 통과</span>" : '<span class="mb-pill is-bad">' + engine.fmtSigned(targetCut.accGap) + " 부족</span>")
        : "";
      critBadge = targetCut
        ? (targetCut.critOk ? '<span class="mb-pill is-ok">+' + engine.fmtNum(targetCut.critGap) + " 통과</span>" : '<span class="mb-pill is-bad">' + engine.fmtSigned(targetCut.critGap) + " 부족</span>")
        : "";
    }

    var capNote = dispDmgObj.isCapped ? ' <span class="mb-pill is-warn">에타 캡</span>' : "";
    var overBadge = displayEv.buffLimits.warnings.length > 0
      ? ' <span class="mb-pill is-bad">한도 초과 ' + displayEv.buffLimits.warnings.length + "</span>"
      : "";
    var okBadge = "";
    if (hudMode === "hunting" && okActive) {
      okBadge = okActive.isOneKill
        ? '<span class="mb-pill is-ok">1킬 가능</span>'
        : '<span class="mb-pill is-bad">' + okActive.kills + "킬 (-" + Math.round(okActive.shortPct) + "%)</span>";
    }

    var ut = displayEv.utility || { expTotalMult: 1, rareAddPct: 0, weeklyElso: 280000, activeDopingCount: 0 };
    var elsoManTxt = (ut.weeklyElso / 10000).toFixed(ut.weeklyElso % 10000 === 0 ? 0 : 2) + "만";
    var expTxt = ut.expTotalMult >= 10 ? ut.expTotalMult.toFixed(1) : ut.expTotalMult.toFixed(2);

    var gimmickBarHtml = targetConditions(selMon, monChk, p);
    var dmgCardPct = isTryOn && diffObj ? diffObj.deltaDmgPct : 0;
    var c1Body = isTryOn
      ? renderHudPairHtml(engine.fmtNum(baseEv.totals.totalCoeff), engine.fmtNum(displayEv.totals.totalCoeff), dCoeff, "")
      : ('<div class="mb-hud-val-row"><strong>' + engine.fmtNum(displayEv.totals.totalCoeff) + "</strong>" + pierceBadge + "</div>");
    var c2Body = isTryOn
      ? renderHudPairHtml(engine.fmtNum(baseEv.totals.equipP), engine.fmtNum(displayEv.totals.equipP), dPrim, "")
      : ('<div class="mb-hud-val-row"><strong>' + engine.fmtNum(displayEv.totals.equipP) + "</strong>" + primBadge + "</div>");
    var c3Body = isTryOn
      ? renderHudPairHtml(engine.fmtNum(baseEv.totals.acc), engine.fmtNum(displayEv.totals.acc), dAcc, "")
      : ('<div class="mb-hud-val-row"><strong>' + engine.fmtNum(displayEv.totals.acc) + "</strong>" + accBadge + "</div>");
    var c4Body = isTryOn
      ? renderHudPairHtml(engine.fmtNum(baseEv.totals.crit), engine.fmtNum(displayEv.totals.crit), dCrit, "")
      : ('<div class="mb-hud-val-row"><strong>' + engine.fmtNum(displayEv.totals.crit) + "</strong>" + critBadge + "</div>");
    var damageKnown = !selMon || engine.hasDamageModel(selMon);
    var c5Body = isTryOn
      ? (diffObj && diffObj.isCapLocked
          ? ('<div class="mb-hud-pair"><span class="mb-hud-before">' + engine.esc(fmtCompactDmg(baseDmgObj.totalSkillDmg)) + ' →</span><div class="mb-hud-after-row"><strong>' + engine.esc(fmtCompactDmg(dispDmgObj.totalSkillDmg)) + '</strong><span class="mb-hud-delta">동일 (맥뎀 도달)</span></div></div>')
          : renderHudPairHtml(fmtCompactDmg(baseDmgObj.totalSkillDmg), fmtCompactDmg(dispDmgObj.totalSkillDmg), dmgCardPct, "%"))
      : ('<div class="mb-hud-val-row"><strong>' + engine.fmtNum(dispDmgObj.totalSkillDmg) + "</strong>" + (hudMode === "hunting" ? okBadge : (capNote + overBadge)) + "</div>");
    var hudChgCls = function (dVal) {
      if (!isTryOn) return "";
      return Math.abs(Number(dVal) || 0) < 0.005 ? " is-unchanged" : " is-changed";
    };

    if (isTryOn) {
      c1Body += pierceBadge;
      c2Body += primBadge;
      c3Body += accBadge;
      c4Body += critBadge;
    }
    var guideBtnHtml = (selMon && selMon.bossGuideId)
      ? '<button type="button" class="btn btn-sm btn-soft" data-mb-action="open-target-guide" data-guide-id="' + engine.esc(selMon.bossGuideId) + '">공략 보기 ↗</button>'
      : "";
    if (!damageKnown) c5Body = '<span class="mb-pill is-neutral">' + NO_TARGET_DAMAGE + '</span>';
    return (
      '<div class="mb-sticky-hud' + (isTryOn ? " is-tryon" : "") + '">' +
        '<div class="mb-target-picker">' + targetPicker(selMon) +
          '<div class="mb-target-selects">' + guideBtnHtml +
            (global.TWBossCombatLog ? global.TWBossCombatLog.button(selMon) : "") +
            '<button type="button" class="btn btn-sm mb-hud-matrix-btn" data-mb-action="open-breakdown" data-bd-tab="matrix">전체 보스·몬스터 검색 표</button>' +
          "</div>" +
        "</div>" +
        gimmickBarHtml +
        '<div class="mb-hud-metrics">' +
          '<button type="button" class="mb-hud-item is-clickable' + hudChgCls(dCoeff) + '" data-mb-action="open-breakdown" data-bd-tab="damage" title="클릭해 계수·관통 공식 분해 보기"><span class="mb-hud-k">총 계수 (관통) <span class="mb-hud-zoom">상세</span></span>' + c1Body + "</button>" +
          '<div class="mb-hud-item' + hudChgCls(dPrim) + '"><span class="mb-hud-k">주스탯 (' + engine.esc(p.calcType === "MR" ? "마방" : displayEv.typeCfg.primaryKey) + " 컷)</span>" + c2Body + "</div>" +
          '<button type="button" class="mb-hud-item is-clickable' + hudChgCls(dAcc) + '" data-mb-action="open-breakdown" data-bd-tab="hit" title="클릭해 명중 단계별 계산 과정 보기"><span class="mb-hud-k">명중 <span class="mb-hud-zoom">상세</span></span>' + c3Body + "</button>" +
          '<button type="button" class="mb-hud-item is-clickable' + hudChgCls(dCrit) + '" data-mb-action="open-breakdown" data-bd-tab="hit" title="클릭해 크리티컬 단계별 계산 과정 보기"><span class="mb-hud-k">크리티컬 <span class="mb-hud-zoom">상세</span></span>' + c4Body + "</button>" +
          '<button type="button" class="mb-hud-item is-accent is-clickable' + hudChgCls(damageKnown ? dmgCardPct : 0) + '" ' + (damageKnown ? "" : "disabled ") + 'data-mb-action="open-breakdown" data-bd-tab="damage" title="클릭해 딜 분해 및 사냥터 1킬 표 보기"><span class="mb-hud-k">예상딜' + (damageKnown ? ' (' + dispDmgObj.hits + '타)' : '') + ' <span class="mb-hud-zoom">상세</span></span>' + c5Body + "</button>" +
        "</div>" +
        '<div class="mb-hud-util-bar">' +
          '<button type="button" class="mb-util-chip is-doping" data-mb-action="open-doping" data-doping-tab="hit">도핑 선택 · <b>' + ut.activeDopingCount + "개</b></button>" +
          '<button type="button" class="mb-util-chip" data-spec-modal-tab="passive_cap">패시브 · 시너지</button>' +
          '<button type="button" class="mb-util-chip" data-spec-modal-tab="pet_inner">펫 · 내실</button>' +
          '<button type="button" class="mb-util-chip is-exp" data-mb-action="open-doping" data-doping-tab="exp_rare">경치 <b>×' + engine.esc(expTxt) + "</b></button>" +
          '<button type="button" class="mb-util-chip is-rare" data-mb-action="open-doping" data-doping-tab="exp_rare">레어 <b>+' + engine.fmtNum(ut.rareAddPct) + "%</b>" + (ut.rareMultProd > 1 ? (" (×" + ut.rareMultProd.toFixed(1) + ")") : "") + "</button>" +
          '<button type="button" class="mb-util-chip is-elso" data-mb-action="open-calc-tab" data-calc-tab="farming">ELSO <b>' + engine.esc(elsoManTxt) + "</b></button>" +
        "</div>" +
      "</div>"
    );
  }

  function renderMobileTryOnBar(isTryOn, diffObj) {
    if (!isTryOn || !diffObj) return "";
    return (
      '<div class="mb-tryon-mobile-bar" role="region" aria-label="미리보기 적용 바">' +
        '<div class="mb-tryon-mob-info">' +
          '<strong>' + engine.esc(_ui.tryOn.label) + "</strong>" +
          "<span>Δ딜 " + engine.fmtSigned(diffObj.deltaDmgPct, "%") + " · 명 " + engine.fmtSigned(diffObj.deltaAcc) + " · 크 " + engine.fmtSigned(diffObj.deltaCrit) + "</span>" +
        "</div>" +
        '<div class="mb-tryon-mob-btns">' +
          '<button type="button" class="btn btn-sm btn-primary" data-mb-action="apply-tryon">적용</button>' +
          '<button type="button" class="btn btn-sm" data-mb-action="cancel-tryon">취소</button>' +
        "</div>" +
      "</div>"
    );
  }

  function renderBalanceRadarSvg(baseEv, tobeEv, baseDamage, tobeDamage, cuts) {
    var bRaw = Math.max(0, baseDamage.totalSkillDmg);
    var aRaw = Math.max(0, tobeDamage.totalSkillDmg);
    var dmgScaleMax = Math.max(bRaw * 1.35, aRaw * 1.08, 1);

    var clampR = function (v) {
      return Math.max(0.12, Math.min(1.0, Number(v) || 0));
    };
    var cutRatio = function (value, cut) { return cut > 0 ? clampR(value / cut) : 0; };
    var calcSurv = function (evX) {
      var res = Math.min(1, ((evX && evX.totals && evX.totals.dmgResPct) || 0) / 62);
      var hp = Math.min(1, ((evX && evX.totals && evX.totals.hp) || 0) / (cuts.hp || 100000));
      return clampR(res * 0.65 + hp * 0.35);
    };

    var labels = ["딜", cuts.coeff > 0 ? "관통" : "관통 —", cuts.acc > 0 ? "명중" : "명중 —", cuts.crit > 0 ? "크리" : "크리 —", "생존"];
    var asisVals = [
      clampR(bRaw / dmgScaleMax),
      cutRatio(baseEv.totals.totalCoeff, cuts.coeff),
      cutRatio(baseEv.totals.acc, cuts.acc),
      cutRatio(baseEv.totals.crit, cuts.crit),
      calcSurv(baseEv)
    ];
    var tobeVals = [
      clampR(aRaw / dmgScaleMax),
      cutRatio(tobeEv.totals.totalCoeff, cuts.coeff),
      cutRatio(tobeEv.totals.acc, cuts.acc),
      cutRatio(tobeEv.totals.crit, cuts.crit),
      calcSurv(tobeEv)
    ];

    var cx = 110, cy = 94, radius = 58;
    var angles = [-90, -18, 54, 126, 198];
    var ptAt = function (angDeg, ratio) {
      var rad = (angDeg * Math.PI) / 180;
      return (cx + Math.cos(rad) * radius * ratio).toFixed(1) + "," + (cy + Math.sin(rad) * radius * ratio).toFixed(1);
    };
    var ringPath = function (r) {
      var pts = [];
      for (var i = 0; i < 5; i++) {
        pts.push((i === 0 ? "M" : "L") + ptAt(angles[i], r));
      }
      return pts.join(" ") + " Z";
    };
    var ringsHtml = [0.33, 0.66, 1.0].map(function (r) {
      return '<path class="mb-radar-grid" d="' + ringPath(r) + '" />';
    }).join("");
    var spokesHtml = angles.map(function (ang) {
      var endPt = ptAt(ang, 1.0).split(",");
      return '<line class="mb-radar-axis" x1="' + cx + '" y1="' + cy + '" x2="' + endPt[0] + '" y2="' + endPt[1] + '" />';
    }).join("");
    var lblHtml = angles.map(function (ang, idx) {
      var rad = (ang * Math.PI) / 180;
      var lx = cx + Math.cos(rad) * (radius + 17);
      var ly = cy + Math.sin(rad) * (radius + 15) + 4;
      return '<text class="mb-radar-lbl" x="' + lx.toFixed(1) + '" y="' + ly.toFixed(1) + '" text-anchor="middle">' + engine.esc(labels[idx]) + "</text>";
    }).join("");
    var asisPts = angles.map(function (ang, idx) { return ptAt(ang, asisVals[idx]); }).join(" ");
    var tobePts = angles.map(function (ang, idx) { return ptAt(ang, tobeVals[idx]); }).join(" ");

    return (
      '<div class="mb-radar-wrap">' +
        '<svg class="mb-radar-svg" viewBox="0 0 220 186" role="img" aria-label="AS-IS 대 TO-BE 5각 밸런스 비교 레이더">' +
          ringsHtml +
          spokesHtml +
          '<polygon class="mb-radar-poly is-asis" points="' + asisPts + '" />' +
          '<polygon class="mb-radar-poly is-tobe" points="' + tobePts + '" />' +
          lblHtml +
        "</svg>" +
        '<div class="mb-radar-legend">' +
          '<span><i class="is-asis"></i>AS-IS</span>' +
          '<span><i class="is-tobe"></i>TO-BE</span>' +
        "</div>" +
      "</div>"
    );
  }

  function renderPresetBar(b, p) {
    var activeTab = b.activeSubTab;
    var presetBtns = [1, 2, 3].map(function (idx) {
      var pr = b.presets[String(idx)];
      var act = b.activePreset === idx;
      return (
        '<button type="button" class="mb-preset-btn' + (act ? " active" : "") + '" data-mb-action="select-preset" data-preset="' + idx + '">' +
          '<span class="mb-preset-num">P' + idx + "</span>" +
          "<span>" + engine.esc(pr ? pr.name : ("세팅 " + idx)) + "</span>" +
        "</button>"
      );
    }).join("");

    return (
      '<div class="mb-top-bar">' +
        '<div class="mb-top-left">' +
          '<div class="mb-top-mode-seg" role="tablist" aria-label="내 캐릭터 모드 전환">' +
            '<button type="button" role="tab" aria-selected="' + String(activeTab === "loadout") + '" class="mb-top-mode-btn' + (activeTab === "loadout" ? " is-active" : "") + '" data-build-subtab="loadout">통합 스펙</button>' +
            '<button type="button" role="tab" aria-selected="' + String(activeTab === "compare") + '" class="mb-top-mode-btn' + (activeTab === "compare" ? " is-active" : "") + '" data-build-subtab="compare">세팅 비교</button>' +
          "</div>" +
          (activeTab !== "compare" && !_ui.sideDrawerOpen
            ? '<button type="button" class="btn btn-sm btn-primary mb-drawer-toolbar-btn" data-mb-action="toggle-side-drawer" aria-expanded="false">▶ 스탯 · 내실 펼치기</button>'
            : "") +
        "</div>" +
        '<div class="mb-preset-group">' +
          presetBtns +
          '<label class="mb-preset-name-wrap" title="현재 프리셋 이름 수정">' +
            '<input type="text" class="text-input mb-preset-name" data-mb-field="name" value="' + engine.esc(p.name) + '" maxlength="24" aria-label="현재 프리셋 이름" placeholder="프리셋명" />' +
          "</label>" +
        "</div>" +
        '<div class="mb-top-actions">' +
          (b.activePreset === 1 ? '<button type="button" class="btn btn-sm" data-mb-action="clone-to-p2" title="현재 보스 세팅을 P2(사냥 세팅)로 복제">P2 복사</button>' : "") +
          '<button type="button" class="btn btn-sm" data-mb-action="clone-to-p3" title="비교를 위해 현재 세팅을 P3에 복제">P3 복제</button>' +
          '<button type="button" class="btn btn-sm" data-mb-action="reset-preset">초기화</button>' +
        "</div>" +
      "</div>"
    );
  }

  function renderKpiCards(ev) {
    var ab = ev.activeBoss;
    var pierceBadge = ab.status === "ok"
      ? '<span class="mb-pill is-ok">관통 달성</span>'
      : (ab.status === "warn" ? '<span class="mb-pill is-warn">부분 관통</span>' : '<span class="mb-pill is-bad">관통 부족</span>');
    var targetCut = ev.cutlineChecks.find(function (c) { return c.id === ab.id; }) || ev.cutlineChecks[0];
    var accBadge = targetCut
      ? (targetCut.accOk ? '<span class="mb-pill is-ok">컷 달성</span>' : '<span class="mb-pill is-bad">' + engine.fmtSigned(targetCut.accGap) + " 부족</span>")
      : "";
    var critBadge = targetCut
      ? (targetCut.critOk ? '<span class="mb-pill is-ok">컷 달성</span>' : '<span class="mb-pill is-bad">' + engine.fmtSigned(targetCut.critGap) + " 부족</span>")
      : "";
    var capNote = ev.damage.isCapped ? ' <span class="mb-pill is-warn">에타 캡</span>' : "";
    var overBadge = ev.buffLimits.warnings.length > 0
      ? ' <span class="mb-pill is-bad">한도 초과 ' + ev.buffLimits.warnings.length + "</span>"
      : "";

    return (
      '<div class="mb-kpi-grid">' +
        '<div class="mb-kpi-card">' +
          '<div class="mb-kpi-label">총 계수 · ' + engine.esc(ab.name) + "</div>" +
          '<div class="mb-kpi-value">' + engine.fmtNum(ev.totals.totalCoeff) + " " + pierceBadge + "</div>" +
          '<div class="mb-kpi-sub">장비 ' + engine.fmtNum(ev.totals.equipCoeff) + " + 스탯 " + engine.fmtNum(ev.totals.statCoeff) + "</div>" +
        "</div>" +
        '<div class="mb-kpi-card is-primary">' +
          '<div class="mb-kpi-label">1스킬 총 예상딜 (' + ev.damage.hits + "타)</div>" +
          '<div class="mb-kpi-value">' + engine.fmtNum(ev.damage.totalSkillDmg) + capNote + overBadge + "</div>" +
          '<div class="mb-kpi-sub">캡 전 타당 ' + engine.fmtNum(ev.damage.rawCritHit) + " · 캡 " + engine.fmtNum(ev.damage.etaCap) + "</div>" +
        "</div>" +
        '<div class="mb-kpi-card">' +
          '<div class="mb-kpi-label">최종 명중</div>' +
          '<div class="mb-kpi-value">' + engine.fmtNum(ev.totals.acc) + " " + accBadge + "</div>" +
          '<div class="mb-kpi-sub">DEX ' + engine.fmtNum(ev.effStats.DEX) + " + 장비/어빌 " + engine.fmtNum(ev.totals.equipTotalAcc) + " + 내실 " + engine.fmtNum(ev.totals.innerAcc) + "</div>" +
        "</div>" +
        '<div class="mb-kpi-card">' +
          '<div class="mb-kpi-label">최종 크리티컬</div>' +
          '<div class="mb-kpi-value">' + engine.fmtNum(ev.totals.crit) + " " + critBadge + "</div>" +
          '<div class="mb-kpi-sub">AGI×2 ' + engine.fmtNum(ev.effStats.AGI * 2) + " + 장비/내실×3 " + engine.fmtNum((ev.totals.equipTotalCrit + ev.totals.innerCrit) * 3) + "</div>" +
        "</div>" +
        '<div class="mb-kpi-card">' +
          '<div class="mb-kpi-label">생존 · 속성 · 유틸</div>' +
          '<div class="mb-kpi-value">HP +' + engine.fmtNum(ev.totals.hp) + " · 피저 " + engine.fmtNum(ev.totals.dmgResPct) + "%</div>" +
          '<div class="mb-kpi-sub">물방 ' + engine.fmtNum(ev.totals.def) + " · 마방 " + engine.fmtNum(ev.totals.mr) + " · 회피 " + engine.fmtNum(ev.totals.eva) + " · 속성 " + engine.fmtNum(ev.totals.element) + (ev.totals.defIgnPct > 0 ? (" · 방무 " + ev.totals.defIgnPct + "%") : "") + (ev.totals.atkSpeedPct > 0 ? (" · 공속 +" + ev.totals.atkSpeedPct + "%") : "") + "</div>" +
        "</div>" +
      "</div>"
    );
  }

  function buildIdentityOptions(p, d) {
    var chars = Array.isArray(d.characters) ? d.characters : [];
    var types = Array.isArray(d.calcTypes) ? d.calcTypes : [];
    var charOpts = chars.map(function (c) {
      return '<option value="' + engine.esc(c.name) + '"' + (c.name === p.character ? " selected" : "") + ">" + engine.esc(c.name) + "</option>";
    }).join("");
    var allowedStyleIds = (global.TWCharRules && typeof global.TWCharRules.getAllowedStyles === "function")
      ? global.TWCharRules.getAllowedStyles(p.character)
      : types.map(function (t) { return t.id; });
    var visibleTypes = types.filter(function (t) { return allowedStyleIds.indexOf(t.id) >= 0 || t.id === p.calcType; });
    var typeOpts = visibleTypes.map(function (t) {
      return '<option value="' + engine.esc(t.id) + '"' + (t.id === p.calcType ? " selected" : "") + ">" + engine.esc(t.label) + " (" + engine.esc(t.stat1Label) + "/" + engine.esc(t.stat2Label) + ")</option>";
    }).join("");
    return { characters: charOpts, types: typeOpts };
  }

  function renderLoadoutView(b, p, ev, displayEv, isTryOn, diffObj) {
    var d = engine.getDmgData();
    var hd = engine.getHitData();
    var bosses = Array.isArray(d.bosses) ? d.bosses : [];
    var titles = Array.isArray(hd.titles) ? hd.titles : [];
    var passivesMeta = Array.isArray(d.passives) ? d.passives : [];
    var partyMeta = Array.isArray(d.partySynergies) ? d.partySynergies : [];

    var identity = buildIdentityOptions(p, d);
    var curSkills = Array.isArray(ev.charCfg.skills) ? ev.charCfg.skills : [];
    var indexedSkills = curSkills.map(function (skItem, idx) { return { sk: skItem, idx: idx }; });
    var typeSkills = indexedSkills.filter(function (x) { return !x.sk.calcType || x.sk.calcType === p.calcType; });
    var shownSkills = typeSkills.length > 0 ? typeSkills : indexedSkills;
    var skillOpts = shownSkills.length > 0
      ? shownSkills.map(function (entry) {
          var skItem = entry.sk;
          var roleTag = skItem.role ? ("[" + skItem.role + "] ") : "";
          return '<option value="' + entry.idx + '"' + (Number(p.skillIdx) === entry.idx ? " selected" : "") + ">" + engine.esc(roleTag + skItem.name) + " (" + skItem.skillPct + "% / " + skItem.hits + "타)</option>";
        }).join("")
      : '<option value="0">기본 스킬</option>';
    var bossOpts = buildBossOptionsHtml(bosses, p.bossId);
    var titleOpts = titles.map(function (t) {
      return '<option value="' + engine.esc(t.id) + '"' + (t.id === p.inner.titleId ? " selected" : "") + ">" + engine.esc(t.name) + " (명중+" + (t.acc || 0) + "/크리+" + (t.crit || 0) + ")</option>";
    }).join("");

    // Job filter summary text
    var weaponHint = (global.TWCharRules && typeof global.TWCharRules.getWeaponsForStyle === "function")
      ? (global.TWCharRules.getWeaponsForStyle(p.character, p.calcType).join(" · ") || "전체")
      : (engine.CHAR_EQUIP_RULES[p.character] ? engine.CHAR_EQUIP_RULES[p.character]["무기"].filter(function (w) { return w !== "대검/스태프 계열"; }).join(" · ") : "전체");

    // 7 Stats Grid (+ 8th summary cell to fill 2x4 rectangle)
    var pureStatSum = engine.STAT_META.reduce(function (accSum, smItem) {
      return accSum + (Number(p.stats[smItem.key]) || 0);
    }, 0);
    var statGridHtml = engine.STAT_META.map(function (sm) {
      var baseV = p.stats[sm.key] || 0;
      var effV = ev.effStats[sm.key] || 0;
      var isPrimary = sm.key === ev.keyMap.pChar;
      var isSecondary = sm.key === ev.keyMap.sChar;
      var roleTag = isPrimary ? '<span class="mb-stat-role is-p">주스탯</span>' : (isSecondary ? '<span class="mb-stat-role is-s">부스탯</span>' : "");
      return (
        '<div class="mb-stat-cell' + (isPrimary ? " is-primary" : "") + '">' +
          '<div class="mb-stat-head"><strong>' + sm.label + "</strong>" + roleTag + "</div>" +
          '<input type="number" min="0" max="9999" class="mb-num-input" data-mb-stat="' + sm.key + '" value="' + engine.esc(baseV) + '" />' +
          '<div class="mb-stat-foot"><span>' + sm.desc + '</span><em data-mb-eff-stat="' + sm.key + '">실효 ' + engine.fmtNum(effV) + "</em></div>" +
        "</div>"
      );
    }).join("") +
    '<div class="mb-stat-cell is-summary-cell">' +
      '<div class="mb-stat-head"><strong>순수 합계</strong><span class="mb-stat-role">7대 스탯</span></div>' +
      '<strong class="mb-stat-total-num" data-mb-sum-pure-total="1">' + engine.fmtNum(pureStatSum) + "</strong>" +
      '<button type="button" class="mb-stat-subbtn" data-spec-modal-tab="pet_inner">수동 보정 ↗</button>' +
    "</div>";

    // Build shared slot editor helper (reused by grid master-detail and full list view)
    var groups = engine.getAbilityGroups();
    function buildSlotEditorHtml(sk, isCompactDetail, editPreset, editEv) {
      var ep = editPreset || p;
      var ee = editEv || ev;
      var s = ep.slots[sk] || {};
      var sb = ee.slotBreakdown[sk] || {};
      var slotItems = engine.getItemsForSlot(sk, ep, b.filterByJob);
      var selItem = engine.getItemById(s.itemId);
      var isTryOnThisSlot = getToBeChangedKeys(p).indexOf(sk) >= 0;
      var limSt = engine.getSlotLimitStatus(s, selItem, ee.typeCfg);
      var mmInfo = engine.getSlotStyleMismatch(sk, selItem, ep);
      var tooltipInfo = engine.buildIngameTooltipCheck(s, selItem, ee.typeCfg);
      var extraKeep = "";
      if (selItem && !slotItems.some(function (it) { return it.id === selItem.id; })) {
        extraKeep = '<option value="' + engine.esc(selItem.id) + '" selected>' + engine.esc(selItem.name) + " (⚠ 계열 불일치 · 타 계열 장비)</option>";
      }
      var emptyOptLabel = sk === "효과" && slotItems.length === 0
        ? "— 직접 입력 전용 (커프 · 이펙트) —"
        : ("— 장비 선택 / 직접 입력 (" + slotItems.length + "종) —");
      var itemOpts = '<option value="">' + emptyOptLabel + "</option>" + extraKeep + slotItems.map(function (it) {
        var subLabel = it.subType ? " · " + it.subType : "";
        var nonPrefTag = ((sk === "갑옷" || sk === "손목") && global.TWCharRules && !global.TWCharRules.isItemPreferredForStyle(it, p.character, p.calcType, sk))
          ? " (비추천 · 타 계열)"
          : "";
        return '<option value="' + engine.esc(it.id) + '"' + (it.id === s.itemId ? " selected" : "") + ">" + engine.esc(it.name) + (it.tier ? " [" + engine.esc(it.tier) + "]" : "") + engine.esc(subLabel + nonPrefTag) + "</option>";
      }).join("");

      var curEnhLv = Math.min(15, Math.max(0, Math.round(Number(s.enhanceLevel) || 0)));
      var enhLvOpts = "";
      for (var elv = 0; elv <= 15; elv++) {
        enhLvOpts += '<option value="' + elv + '"' + (elv === curEnhLv ? " selected" : "") + ">+" + elv + "강</option>";
      }
      var showEnhSel = sk === "무기" || sk === "갑옷" || curEnhLv > 0;
      var curEnch = s.enchantMode || "primary_max";
      var enchOpts = engine.ENCHANT_MODES.map(function (em) {
        return '<option value="' + engine.esc(em.key) + '"' + (em.key === curEnch ? " selected" : "") + ">" + engine.esc(em.label) + "</option>";
      }).join("");
      var limitHint = selItem ? engine.getItemLimitHint(selItem, ev.typeCfg) : "";

      var slotAllowedAbilities = isCompactDetail ? [] : ctx.abilities.filter(function (a) { return engine.isAbilityAllowedForSlot(a, sk); });
      var abilSelectHtml = [0, 1].map(function (idx) {
        var cur = (s.abilities && s.abilities[idx]) || { id: "", addIdx: -1, addVal: 0 };
        var other = (s.abilities && s.abilities[idx === 0 ? 1 : 0]) || { id: "" };
        var otherId = other.id || "";
        var curAb = engine.getAbilityById(cur.id);
        var emptyAbLabel = slotAllowedAbilities.length === 0
          ? ("어빌리티 " + (idx + 1) + " (해당 부위 없음)")
          : ("어빌리티 " + (idx + 1) + " 없음");
        var abOpts = isCompactDetail ? "" : '<option value="">' + emptyAbLabel + "</option>" + groups.slice(1).map(function (g) {
          var gAbs = slotAllowedAbilities.filter(function (a) {
            if (a.group !== g) return false;
            if (otherId && a.id === otherId && a.id !== cur.id) return false;
            return true;
          });
          if (!gAbs.length) return "";
          return '<optgroup label="' + engine.esc(g) + '">' + gAbs.map(function (a) {
            return '<option value="' + engine.esc(a.id) + '"' + (a.id === cur.id ? " selected" : "") + ">" + engine.esc(a.name) + "</option>";
          }).join("") + "</optgroup>";
        }).join("");

        var addOpts = '<option value="-1">기본 효과만</option>';
        var addValInput = "";
        if (curAb && Array.isArray(curAb.parsedAdd) && curAb.parsedAdd.length > 0) {
          addOpts += curAb.parsedAdd.map(function (ae, ai) {
            return '<option value="' + ai + '"' + (Number(cur.addIdx) === ai ? " selected" : "") + ">" + engine.esc(ae.raw) + "</option>";
          }).join("");
          if (Number(cur.addIdx) >= 0 && curAb.parsedAdd[Number(cur.addIdx)]) {
            var chosenAdd = curAb.parsedAdd[Number(cur.addIdx)];
            var valShow = Number(cur.addVal) > 0 ? Number(cur.addVal) : chosenAdd.max;
            addValInput = '<input type="number" step="0.5" class="mb-mini-num" title="추가옵션 실제 수치" data-mb-slot="' + engine.esc(sk) + '" data-mb-abil-idx="' + idx + '" data-mb-abil-field="addVal" value="' + engine.esc(valShow) + '" />';
          }
        }
        return (
          '<div class="mb-abil-pair">' +
            (isCompactDetail
              ? '<div class="mb-ext-row">' + modals.renderExtPickerControl("ability", sk, idx, curAb && curAb.name, "어빌리티 " + (idx + 1) + " 없음") + "</div>"
              : '<select class="mb-select" data-mb-slot="' + engine.esc(sk) + '" data-mb-abil-idx="' + idx + '" data-mb-abil-field="id">' + abOpts + "</select>") +
            (curAb ? '<div class="mb-abil-add-row"><select class="mb-select is-sm" data-mb-slot="' + engine.esc(sk) + '" data-mb-abil-idx="' + idx + '" data-mb-abil-field="addIdx">' + addOpts + "</select>" + addValInput + "</div>" : "") +
          "</div>"
        );
      }).join("");

      var slotOptions = isCompactDetail ? [] : engine.getOptionsForSlot(sk);
      var curOptArr = engine.getSlotOptions(s);
      var optRowsHtml = [0, 1, 2].map(function (oIdx) {
        var curE = curOptArr[oIdx] || { id: "", val: 0 };
        var optsHtml = '<option value="">부가옵션 ' + (oIdx + 1) + ' 없음</option>' + slotOptions.map(function (op) {
          return '<option value="' + engine.esc(op.id) + '"' + (op.id === curE.id ? " selected" : "") + ">[" + engine.esc(op.grade) + "] " + engine.esc(op.text) + "</option>";
        }).join("");
        var cOpt = engine.getOptionById(curE.id);
        var valInput = "";
        if (cOpt) {
          var pm3 = engine.parseOptionMeta(cOpt);
          valInput = '<input type="number" step="1" class="mb-mini-num" title="부가옵션 ' + (oIdx + 1) + ' 실제 수치" data-mb-slot="' + engine.esc(sk) + '" data-mb-opt-idx="' + oIdx + '" data-mb-opt-field="val" value="' + engine.esc(Number(curE.val) > 0 ? curE.val : pm3.max) + '" />';
        }
        if (isCompactDetail) {
          var compactVal = valInput || '<input type="number" class="mb-mini-num" aria-label="부가옵션 ' + (oIdx + 1) + ' 수치" disabled>';
          return '<div class="mb-ext-row"><span class="mb-opt-idx">' + (oIdx + 1) + "</span>" +
            modals.renderExtPickerControl("option", sk, oIdx, cOpt && cOpt.text, "부가옵션 " + (oIdx + 1) + " 없음", compactVal) + "</div>";
        }
        return (
          '<div class="mb-opt-row">' +
            '<span class="mb-opt-idx">' + (oIdx + 1) + '</span>' +
            '<select class="mb-select is-sm" data-mb-slot="' + engine.esc(sk) + '" data-mb-opt-idx="' + oIdx + '" data-mb-opt-field="id">' + optsHtml + "</select>" +
            valInput +
          "</div>"
        );
      }).join("");

      var quickMaxBtn = limSt.key === "under"
        ? '<button type="button" class="btn btn-sm btn-soft" data-mb-action="quick-max-slot" data-slot="' + engine.esc(sk) + '">한계작 맞추기</button>'
        : "";
      var tryOnToolbar = isCompactDetail
        ? (
            '<div class="mb-tryon-controls">' +
              '<button type="button" class="btn btn-sm ' + (_ui.previewMode ? "btn-primary" : "") + '" data-mb-action="toggle-preview-mode" aria-pressed="' + String(_ui.previewMode) + '">' +
                (_ui.previewMode ? "대보기 ON (미리보기)" : "대보기(미리보기)") +
              "</button>" +
              '<label class="mb-chip-toggle' + (_ui.keepExtOnTryOn ? " active" : "") + '">' +
                '<input type="checkbox" data-mb-ui-check="keepExtOnTryOn"' + (_ui.keepExtOnTryOn ? " checked" : "") + " />" +
                "<span>현재 어빌·부옵 유지</span>" +
              "</label>" +
              quickMaxBtn +
            "</div>"
          )
        : "";

      var recsHtml = "";
      if (isCompactDetail) {
        var recs = recommend.getSlotRecommendations(p, sk);
        _ui.lastRecs = recs;
        recsHtml =
          '<div class="mb-slot-recs">' +
            '<div class="mb-recs-head"><strong>이 부위 추천 업그레이드 TOP 3</strong><button type="button" class="btn btn-sm btn-soft" data-mb-action="open-market-prices">⚙ 시세 수정</button></div>' +
            (recs.length === 0
              ? '<div class="muted-note">현재 부위에서 바로 추천할 상위 업그레이드 후보가 없습니다.</div>'
              : '<div class="mb-recs-grid">' + recs.map(function (rc) {
                  return (
                    '<div class="mb-rec-card">' +
                      '<div class="mb-rec-top">' +
                        '<span class="mb-pill is-cur" title="' + engine.esc(rc.badge) + '">' + engine.esc(rc.role) + "</span>" +
                        '<span class="mb-rec-cost">추정 ~' + engine.esc(String(rc.costEok)) + "억</span>" +
                      "</div>" +
                      '<div class="mb-rec-title">' + (rc.isCorrection ? '계열 교정 · ' : '') + engine.esc(rc.title) + "</div>" +
                      '<div class="mb-rec-stats">' +
                        (rc.isCoeffBasis
                          ? ('<strong class="' + (rc.deltaCoeff > 0 ? "is-pos" : "") + '">계수 ' + engine.fmtSigned(rc.deltaCoeff) + " (" + engine.fmtSigned(rc.dmgPct, "%") + ")</strong>")
                          : ('<strong class="' + (rc.dmgPct > 0 ? "is-pos" : "") + '">Δ딜 ' + engine.fmtSigned(rc.dmgPct, "%") + "</strong>" + (rc.deltaCoeff ? ('<span>계수 ' + engine.fmtSigned(rc.deltaCoeff) + "</span>") : ""))) +
                        '<span>명 ' + engine.fmtSigned(rc.deltaAcc) + " · 크 " + engine.fmtSigned(rc.deltaCrit) + "</span>" +
                      "</div>" +
                      '<div class="mb-rec-foot">' +
                        '<span class="meta-hint">10억당 ' + (rc.effPer10Eok >= 0 ? "+" : "") + rc.effPer10Eok.toFixed(1) + "%</span>" +
                        '<button type="button" class="btn btn-sm btn-soft" data-mb-action="tryon-rec" data-rec-id="' + engine.esc(rc.id) + '" data-slot="' + engine.esc(sk) + '">대보기</button>' +
                      "</div>" +
                    "</div>"
                  );
                }).join("") + "</div>") +
          "</div>";
      }

      var headHtml = isCompactDetail
        ? (
            '<div class="mb-slot-head is-editor-head">' +
              '<div class="mb-slot-head-row1">' +
                '<label class="mb-slot-check">' +
                  '<input type="checkbox" data-mb-slot="' + engine.esc(sk) + '" data-mb-slot-field="enabled"' + (s.enabled !== false ? " checked" : "") + " />" +
                  "<strong>" + engine.esc(sk) + "</strong>" +
                "</label>" +
                renderThumb(selItem && selItem.icon, sk.slice(0, 1)) +
                '<span class="limit-badge ' + limSt.badgeCls + '" title="' + engine.esc(limSt.tooltip) + '">' + engine.esc(limSt.shortLabel) + "</span>" +
                (mmInfo.mismatch ? '<span class="mb-pill is-mismatch" title="' + engine.esc(mmInfo.reason) + '">⚠ 계열 불일치</span>' : "") +
                (isTryOnThisSlot ? '<span class="mb-pill is-tryon-pill">미리보기</span>' : "") +
                (selItem && selItem.specialEffect ? ('<span class="mb-pill is-ok">' + engine.esc(selItem.specialEffect) + "</span>") : "") +
                '<span class="mb-slot-sum">계수 ' + engine.fmtNum(sb.coeff) + " · 명중 " + engine.fmtNum(sb.acc) + " · 크리 " + engine.fmtNum(sb.crit) + "</span>" +
              "</div>" +
              '<div class="mb-slot-head-row2">' +
                '<select class="mb-select mb-item-select" data-mb-slot="' + engine.esc(sk) + '" data-mb-slot-field="itemId">' + itemOpts + "</select>" +
                (showEnhSel ? ('<select class="mb-select is-sm mb-enh-lv-select" title="장비 강화 단계 (+0~+15)" data-mb-slot="' + engine.esc(sk) + '" data-mb-slot-field="enhanceLevel">' + enhLvOpts + "</select>") : "") +
                '<select class="mb-select is-sm mb-ench-select" title="작 단계 선택" data-mb-slot="' + engine.esc(sk) + '" data-mb-slot-field="enchantMode">' + enchOpts + "</select>" +
                '<label class="mb-polish-toggle"><input type="checkbox" data-mb-slot="' + engine.esc(sk) + '" data-mb-slot-field="polished"' + (s.polished ? " checked" : "") + " />연마/광택(+10)</label>" +
                (limitHint ? '<span class="mb-limit-hint">' + engine.esc(limitHint) + "</span>" : "") +
              "</div>" +
            "</div>"
          )
        : (
            '<div class="mb-slot-head">' +
              '<label class="mb-slot-check">' +
                '<input type="checkbox" data-mb-slot="' + engine.esc(sk) + '" data-mb-slot-field="enabled"' + (s.enabled !== false ? " checked" : "") + " />" +
                "<strong>" + engine.esc(sk) + "</strong>" +
              "</label>" +
              renderThumb(selItem && selItem.icon, sk.slice(0, 1)) +
              '<span class="limit-badge ' + limSt.badgeCls + '" title="' + engine.esc(limSt.tooltip) + '">' + engine.esc(limSt.shortLabel) + "</span>" +
              (isTryOnThisSlot ? '<span class="mb-pill is-tryon-pill">미리보기</span>' : "") +
              '<select class="mb-select mb-item-select" data-mb-slot="' + engine.esc(sk) + '" data-mb-slot-field="itemId">' + itemOpts + "</select>" +
              (showEnhSel ? ('<select class="mb-select is-sm mb-enh-lv-select" title="장비 강화 단계 (+0~+15)" data-mb-slot="' + engine.esc(sk) + '" data-mb-slot-field="enhanceLevel">' + enhLvOpts + "</select>") : "") +
              '<select class="mb-select is-sm mb-ench-select" title="작 단계 선택" data-mb-slot="' + engine.esc(sk) + '" data-mb-slot-field="enchantMode">' + enchOpts + "</select>" +
              (selItem && selItem.specialEffect ? ('<span class="mb-pill is-ok">' + engine.esc(selItem.specialEffect) + "</span>") : "") +
              '<label class="mb-polish-toggle"><input type="checkbox" data-mb-slot="' + engine.esc(sk) + '" data-mb-slot-field="polished"' + (s.polished ? " checked" : "") + " />연마/광택(+10)</label>" +
              (limitHint ? '<span class="mb-limit-hint">' + engine.esc(limitHint) + "</span>" : "") +
              '<span class="mb-slot-sum">계수 ' + engine.fmtNum(sb.coeff) + " · 명중 " + engine.fmtNum(sb.acc) + " · 크리 " + engine.fmtNum(sb.crit) + "</span>" +
            "</div>"
          );

      var tryOnCompareCardHtml = "";
      if (isCompactDetail && isTryOnThisSlot && _ui.tryOn.virtualPreset) {
        var vPreset = _ui.tryOn.virtualPreset;
        var vSlot = (vPreset.slots && vPreset.slots[sk]) || {};
        var vItem = engine.getItemById(vSlot.itemId);
        var bEvCmp = engine.evaluateBuild(p);
        var vEvCmp = engine.evaluateBuild(vPreset);
        var dCmp = engine.computeTryOnDiff(bEvCmp, vEvCmp, p.etaLevel, vPreset.etaLevel);
        var curTt = engine.buildIngameTooltipCheck(s, selItem, ev.typeCfg);
        var nxtTt = engine.buildIngameTooltipCheck(vSlot, vItem, ev.typeCfg);
        var dPrimStat = nxtTt.total - curTt.total;
        var isUnpCmp = bEvCmp.activeBoss && (bEvCmp.totals.totalCoeff <= bEvCmp.activeBoss.effDef) && (vEvCmp.totals.totalCoeff <= vEvCmp.activeBoss.effDef);
        var effPctVal = isUnpCmp ? ((dCmp.deltaCoeff / Math.max(1, bEvCmp.totals.totalCoeff)) * 100) : dCmp.deltaDmgPct;
        var effCost = Math.max(0.2, Number(_ui.tryOn.costEok) || 0);
        var effPer10Txt = effCost > 0 ? (engine.fmtSigned((effPctVal / effCost) * 10, "%")) : "-";
        var tryOnEnchSel = _ui.tryOn.itemId
          ? ('<select class="mb-select is-sm mb-tryon-ench-sel" data-mb-tryon-ench="1" aria-label="미리보기 작 모드">' +
              engine.ENCHANT_PRESET_KEYS.map(function (mk) {
                var em = engine.ENCHANT_MODES.find(function (x) { return x.key === mk; });
                return '<option value="' + engine.esc(mk) + '"' + (mk === _ui.tryOn.enchantMode ? " selected" : "") + ">" + engine.esc(em ? em.shortLabel : mk) + "</option>";
              }).join("") +
            "</select>")
          : "";
        tryOnCompareCardHtml =
          '<div class="mb-tryon-slot-card">' +
            '<div class="mb-tryon-slot-head">' +
              '<strong>[선택 슬롯: ' + engine.esc(sk) + ' · 가상 비교 중]</strong>' +
              '<div class="mb-tryon-actions">' +
                '<button type="button" class="btn btn-sm btn-primary" data-mb-action="apply-tryon">적용</button>' +
                '<button type="button" class="btn btn-sm" data-mb-action="cancel-tryon">↩ 취소</button>' +
              "</div>" +
            "</div>" +
            '<div class="mb-tryon-compare-rows">' +
              '<div class="mb-tc-row"><span class="mb-tc-lbl">현재:</span><strong>' + engine.esc(selItem ? selItem.name : "미장착") + '</strong><span class="mb-tc-val">(' + engine.esc(curTt.statName) + " " + curTt.total + ")</span></div>" +
              '<div class="mb-tc-row is-next"><span class="mb-tc-lbl">변경:</span><strong>' + engine.esc(vItem ? vItem.name : _ui.tryOn.label) + "</strong>" + tryOnEnchSel + '<span class="mb-tc-val">(' + engine.esc(nxtTt.statName) + " " + nxtTt.total + ")</span></div>" +
            "</div>" +
            '<div class="mb-tryon-bullets">' +
              '<div>• ' + engine.esc(nxtTt.statName) + ' <strong>' + engine.fmtSigned(dPrimStat) + '</strong> · 명중 <strong>' + engine.fmtSigned(dCmp.deltaAcc) + '</strong> · 크리 <strong>' + engine.fmtSigned(dCmp.deltaCrit) + '</strong> · 계수 <strong>' + engine.fmtSigned(dCmp.deltaCoeff) + "</strong></div>" +
              '<div>• ' + (isUnpCmp ? "계수 성장" : "딜 변화") + ' <strong class="' + (effPctVal >= 0 ? "is-pos" : "is-neg") + '">' + engine.fmtSigned(effPctVal, "%") + '</strong>' + (effCost > 0 ? (' · 추정 ~' + effCost + '억 · 10억당 효율 <strong>' + effPer10Txt + '</strong>') : "") + "</div>" +
              '<div>• 어빌/부옵: <label class="mb-inline-keep"><input type="checkbox" data-mb-ui-check="keepExtOnTryOn"' + (_ui.keepExtOnTryOn ? " checked" : "") + " /> 현재 슬롯 그대로 유지</label></div>" +
            "</div>" +
          "</div>";
      }

      return (
        '<div class="mb-slot-card' + (s.enabled === false ? " is-disabled" : "") + (isCompactDetail ? " mb-slot-editor" : "") + (isTryOnThisSlot ? " is-tryon-slot" : "") + (mmInfo.mismatch ? " is-mismatch-slot" : "") + '">' +
          (mmInfo.mismatch ? ('<div class="mb-mismatch-bar"><span>⚠ ' + engine.esc(mmInfo.reason) + '</span><button type="button" class="btn btn-sm" data-mb-action="fix-slot-mismatch" data-slot="' + engine.esc(sk) + '">정석 장비로 교체</button></div>') : "") +
          tryOnCompareCardHtml +
          (isCompactDetail ? '<div class="mb-tooltip-check">' + engine.esc(tooltipInfo.text) + "</div>" : "") +
          headHtml +
          tryOnToolbar +
          '<div class="mb-slot-nums">' +
            '<label><span>주 기본</span><input type="number" data-mb-slot="' + engine.esc(sk) + '" data-mb-slot-field="baseP" value="' + engine.esc(s.baseP || 0) + '" /></label>' +
            '<label><span>주 인챈</span><input type="number" data-mb-slot="' + engine.esc(sk) + '" data-mb-slot-field="enchP" value="' + engine.esc(s.enchP || 0) + '" /></label>' +
            '<label><span>부 기본</span><input type="number" data-mb-slot="' + engine.esc(sk) + '" data-mb-slot-field="baseS" value="' + engine.esc(s.baseS || 0) + '" /></label>' +
            '<label><span>부 인챈</span><input type="number" data-mb-slot="' + engine.esc(sk) + '" data-mb-slot-field="enchS" value="' + engine.esc(s.enchS || 0) + '" /></label>' +
            '<label><span>명중</span><input type="number" data-mb-slot="' + engine.esc(sk) + '" data-mb-slot-field="baseAcc" value="' + engine.esc(s.baseAcc || 0) + '" /></label>' +
            '<label><span>크리</span><input type="number" data-mb-slot="' + engine.esc(sk) + '" data-mb-slot-field="baseCrit" value="' + engine.esc(s.baseCrit || 0) + '" /></label>' +
            '<label><span>물방</span><input type="number" data-mb-slot="' + engine.esc(sk) + '" data-mb-slot-field="baseDef" value="' + engine.esc(s.baseDef || 0) + '" /></label>' +
            '<label><span>마방</span><input type="number" data-mb-slot="' + engine.esc(sk) + '" data-mb-slot-field="baseMr" value="' + engine.esc(s.baseMr || 0) + '" /></label>' +
            '<label><span>회피</span><input type="number" data-mb-slot="' + engine.esc(sk) + '" data-mb-slot-field="baseEva" value="' + engine.esc(s.baseEva || 0) + '" /></label>' +
            '<label><span>시에나%</span><input type="number" step="0.5" data-mb-slot="' + engine.esc(sk) + '" data-mb-slot-field="sienaPct" value="' + engine.esc(s.sienaPct || 0) + '" /></label>' +
          "</div>" +
          '<div class="mb-slot-ext">' +
            '<div class="mb-ext-group">' +
              (isCompactDetail ? '<div class="mb-ext-label">어빌리티 (최대 2개)</div>' : "") +
              '<div class="mb-abil-col">' + abilSelectHtml + "</div>" +
            "</div>" +
            '<div class="mb-ext-group">' +
              (isCompactDetail ? '<div class="mb-ext-label">부가옵션 (최대 3줄)</div>' : "") +
              '<div class="mb-opt-col">' + optRowsHtml + "</div>" +
            "</div>" +
          "</div>" +
          recsHtml +
        "</div>"
      );
    }

    var changedKeys = getToBeChangedKeys(p);
    var tobePresetObj = changedKeys.length > 0 ? (buildToBePreset(p) || p) : p;
    var tobeEvObj = changedKeys.length > 0 ? (displayEv || engine.evaluateBuild(tobePresetObj)) : ev;
    var totalCostEok = changedKeys.length > 0 ? getToBeTotalCostEok(p) : 0;
    var drawerMode = _ui.slotDrawer.mode === "asis" ? "asis" : "tobe";
    var activeDrawerSlot = engine.SLOTS.indexOf(_ui.slotDrawer.slot) >= 0 ? _ui.slotDrawer.slot : "무기";

    var asisCardsHtml = engine.SLOTS.map(function (sk) {
      var s = p.slots[sk] || {};
      var selItem = engine.getItemById(s.itemId);
      var limSt = engine.getSlotLimitStatus(s, selItem, ev.typeCfg);
      var pdMm = engine.getSlotStyleMismatch(sk, selItem, p);
      var isSel = _ui.slotDrawer.open && drawerMode === "asis" && activeDrawerSlot === sk;
      var isUnderHi = _ui.highlightUnderLimit && limSt.key === "under";
      var enhTag = Number(s.enhanceLevel) > 0 ? (" +" + Math.round(Number(s.enhanceLevel))) : "";
      var displayName = selItem ? (selItem.name + enhTag) : "미장착";
      return (
        '<button type="button" class="mb-mini-slot is-asis' +
          (s.enabled === false ? " is-disabled" : "") +
          (isSel ? " is-selected" : "") +
          (pdMm.mismatch ? " is-mismatch-slot" : "") +
          (isUnderHi ? " is-under-highlight" : "") +
          '" data-mb-action="open-slot-drawer" data-drawer-mode="asis" data-slot="' + engine.esc(sk) + '" title="' + engine.esc(limSt.tooltip || "") + '">' +
          '<div class="mb-mini-top"><span>' + engine.esc(sk) + "</span>" +
            (pdMm.mismatch ? '<span class="mb-mini-badge is-bad">⚠</span>' : ('<span class="limit-badge ' + limSt.badgeCls + '">' + engine.esc(limSt.shortLabel) + "</span>")) +
          "</div>" +
          '<div class="mb-mini-body">' +
            renderThumb(selItem && selItem.icon, sk.slice(0, 1), "mb-thumb is-sm") +
            '<strong>' + engine.esc(displayName) + "</strong>" +
          "</div>" +
        "</button>"
      );
    }).join("");

    var tobeCardsHtml = engine.SLOTS.map(function (sk) {
      var isChg = changedKeys.indexOf(sk) >= 0;
      var s = isChg ? _ui.tobe.slots[sk] : (p.slots[sk] || {});
      var selItem = engine.getItemById(s.itemId);
      var isSel = _ui.slotDrawer.open && drawerMode === "tobe" && activeDrawerSlot === sk;
      var enhTag = Number(s.enhanceLevel) > 0 ? (" +" + Math.round(Number(s.enhanceLevel))) : "";
      var isEmptyUnchg = !isChg && (!selItem || !s.itemId);
      var displayName = isChg ? (selItem ? (selItem.name + enhTag) : "미장착") : (isEmptyUnchg ? "(빈 슬롯)" : "(동일)");
      var marginalHtml = "";
      var subHtml = "";
      var cardTitle = "";
      if (isChg) {
        var mp = computeSlotMarginalPct(p, ev, sk);
        var tbLim = engine.getSlotLimitStatus(s, selItem, tobeEvObj.typeCfg);
        var useCoeffFallback = Math.abs(mp.dmgPct) < 0.05 && Math.abs(mp.coeffPct) >= 0.05;
        var badgeVal = useCoeffFallback ? mp.coeffPct : mp.dmgPct;
        var mpCls = badgeVal > 0.05 ? "is-pos" : (badgeVal < -0.05 ? "is-neg" : "");
        var badgePrefix = useCoeffFallback ? "계수 " : "딜 ";
        var lockSuffix = useCoeffFallback ? (mp.isCapLocked ? " (맥뎀)" : (mp.isUnpiercedLocked ? " (미관통)" : "")) : "";
        var arrow = (!lockSuffix) ? (badgeVal > 0.05 ? " ▲" : (badgeVal < -0.05 ? " ▼" : "")) : "";
        marginalHtml = '<span class="mb-mini-delta ' + mpCls + '">' + badgePrefix + (badgeVal >= 0 ? "+" : "") + badgeVal.toFixed(1) + "%" + arrow + lockSuffix + "</span>";
        cardTitle = (mp.isCapLocked ? "에타 맥뎀 도달 · " : (mp.isUnpiercedLocked ? "방어 미관통 · " : "")) +
          "계수 " + (mp.coeffPct >= 0 ? "+" : "") + mp.coeffPct.toFixed(1) + "% · 딜 " + (mp.dmgPct >= 0 ? "+" : "") + mp.dmgPct.toFixed(1) + "%" +
          (mp.isCapLocked ? (" · 캡전 원시딜 " + (mp.rawDmgPct >= 0 ? "+" : "") + mp.rawDmgPct.toFixed(1) + "%") : "");
        subHtml = '<div class="mb-mini-sub">' +
          '<span class="limit-badge ' + tbLim.badgeCls + '">' + engine.esc(tbLim.shortLabel) + "</span>" +
          ((!useCoeffFallback && Math.abs(mp.coeffPct) >= 0.05) ? ('<span class="mb-mini-sub-stat">계수 ' + (mp.coeffPct >= 0 ? "+" : "") + mp.coeffPct.toFixed(1) + "%</span>") : "") +
        "</div>";
      }
      return (
        '<button type="button" class="mb-mini-slot is-tobe' +
          (isChg ? " is-changed" : " is-unchanged") +
          (isSel ? " is-selected" : "") +
          '" data-mb-action="open-slot-drawer" data-drawer-mode="tobe" data-slot="' + engine.esc(sk) + '"' + (cardTitle ? (' title="' + engine.esc(cardTitle) + '"') : "") + ">" +
          '<div class="mb-mini-top"><span>' + engine.esc(sk) + (isChg ? " " : "") + "</span>" + marginalHtml + "</div>" +
          '<div class="mb-mini-body">' +
            renderThumb(selItem && selItem.icon, sk.slice(0, 1), "mb-thumb is-sm") +
            '<strong>' + engine.esc(displayName) + "</strong>" +
          "</div>" +
          subHtml +
        "</button>"
      );
    }).join("");

    // Column 3: Analytics Panel (① 변화량 막대 ② 목표 컷 게이지 ③ 새 던전 & 비용 ④ 5각 레이더 ⑤ Diff 요약)
    var effDiff = diffObj || engine.computeTryOnDiff(ev, tobeEvObj, p.etaLevel, tobePresetObj.etaLevel, p.hudMode);
    var activeMonster = engine.resolveSelectedMonster(p);
    var isHuntMode = activeMonster && activeMonster.entityType === "mob";
    var damageBossId = activeMonster && activeMonster.calcDamageBossId;
    var oneKillId = activeMonster && activeMonster.onekillGroundId;
    var okB = oneKillId && ev.onekill.rows.find(function (row) { return row.id === oneKillId; });
    var okA = oneKillId && tobeEvObj.onekill.rows.find(function (row) { return row.id === oneKillId; });
    var anBaseD = isHuntMode ? (okB && okB.huntDamage) : (ev.activeBoss.id === damageBossId && ev.damage);
    var anTobeD = isHuntMode ? (okA && okA.huntDamage) : (tobeEvObj.activeBoss.id === damageBossId && tobeEvObj.damage);
    var damageKnown = activeMonster && engine.hasDamageModel(activeMonster) && anBaseD && anTobeD;
    var monsterCuts = (activeMonster && activeMonster.cuts) || {};
    var targetCuts = {
      coeff: damageKnown ? (isHuntMode ? anTobeD.effCut : tobeEvObj.activeBoss.effCut) : null,
      acc: monsterCuts.accMin,
      crit: monsterCuts.critMin,
      hp: monsterCuts.hpMin
    };
    var dmgDeltaPct = damageKnown ? ((anTobeD.totalSkillDmg / Math.max(1, anBaseD.totalSkillDmg)) - 1) * 100 : 0;
    var dCoeffPct = ev.totals.totalCoeff > 0 ? ((effDiff.deltaCoeff / ev.totals.totalCoeff) * 100) : 0;
    var dDmgRes = Math.round(tobeEvObj.totals.dmgResPct || 0) - Math.round(ev.totals.dmgResPct || 0);
    var dHp = Math.round(tobeEvObj.totals.hp || 0) - Math.round(ev.totals.hp || 0);
    var makeDeltaBar = function (label, pctNum, textLabel, subPairText) {
      var absP = Math.abs(Number(pctNum) || 0);
      var w = (changedKeys.length && absP >= 0.05) ? Math.min(100, Math.max(12, Math.sqrt(absP) * 12)) : 0;
      var cls = (Number(pctNum) || 0) > 0.05 ? "is-pos" : ((Number(pctNum) || 0) < -0.05 ? "is-neg" : "is-flat");
      return (
        '<div class="mb-an-bar-row">' +
          '<span class="mb-an-lbl">' + engine.esc(label) + "</span>" +
          '<div class="mb-an-track"><div class="mb-an-fill ' + cls + '" style="width:' + w.toFixed(1) + '%"></div></div>' +
          '<strong class="mb-an-val ' + cls + '">' + engine.esc(textLabel) + "</strong>" +
          (subPairText ? ('<span class="mb-an-sub">' + engine.esc(subPairText) + "</span>") : "") +
        "</div>"
      );
    };
    var isDmgCapLocked = damageKnown && anBaseD.isCapped && anTobeD.isCapped && Math.abs(dmgDeltaPct) < 0.05;
    var dmgBarLabel = isDmgCapLocked ? "0.0% (맥뎀)" : ((dmgDeltaPct >= 0 ? "+" : "") + dmgDeltaPct.toFixed(1) + "%");
    var specBarsHtml =
      (damageKnown
        ? makeDeltaBar("예상딜", dmgDeltaPct, dmgBarLabel, fmtCompactDmg(anBaseD.totalSkillDmg) + " → " + fmtCompactDmg(anTobeD.totalSkillDmg))
        : makeDeltaBar("예상딜", 0, NO_TARGET_DAMAGE, "")) +
      makeDeltaBar("총 계수", dCoeffPct, (dCoeffPct >= 0 ? "+" : "") + dCoeffPct.toFixed(1) + "%", engine.fmtNum(ev.totals.totalCoeff) + " → " + engine.fmtNum(tobeEvObj.totals.totalCoeff)) +
      makeDeltaBar("명중", effDiff.deltaAcc * 0.6, engine.fmtSigned(effDiff.deltaAcc), engine.fmtNum(ev.totals.acc) + " → " + engine.fmtNum(tobeEvObj.totals.acc)) +
      makeDeltaBar("크리", effDiff.deltaCrit * 0.4, engine.fmtSigned(effDiff.deltaCrit), engine.fmtNum(ev.totals.crit) + " → " + engine.fmtNum(tobeEvObj.totals.crit)) +
      makeDeltaBar("생존/피저", dDmgRes !== 0 ? dDmgRes * 6 : (dHp / 2000), dDmgRes !== 0 ? (engine.fmtSigned(dDmgRes, "%") + (dDmgRes < 0 ? " ▼" : "")) : (dHp !== 0 ? ("HP " + engine.fmtSigned(dHp)) : "0"), "피저 " + Math.round(ev.totals.dmgResPct || 0) + "% → " + Math.round(tobeEvObj.totals.dmgResPct || 0) + "%");

    var makeGauge = function (label, beforeVal, afterVal, targetVal) {
      var tgt = Number(targetVal);
      if (!(tgt > 0)) return "";
      var bp = Math.min(100, Math.round((beforeVal / tgt) * 100));
      var ap = Math.min(100, Math.round((afterVal / tgt) * 100));
      var txt = ap >= 100 ? (bp >= 100 ? "100% 돌파!" : (bp + "% → 100% 돌파!")) : (bp + "% → " + ap + "%");
      return (
        '<div class="mb-an-bar-row">' +
          '<span class="mb-an-lbl">' + engine.esc(label) + "</span>" +
          '<div class="mb-an-track is-gauge">' +
            '<div class="mb-an-gauge-before" style="width:' + bp + '%"></div>' +
            '<div class="mb-an-fill ' + (ap >= 100 ? "is-ok" : "is-tobe") + '" style="width:' + ap + '%"></div>' +
          "</div>" +
          '<strong class="mb-an-val' + (ap >= 100 ? " is-pos" : "") + '">' + engine.esc(txt) + "</strong>" +
        "</div>"
      );
    };
    var makeOneKillGauge = function () {
      var killsB = okB ? Number(okB.kills) || 0 : 0;
      var killsA = okA ? Number(okA.kills) || 0 : 0;
      var pctB = (okB && okB.hp > 0) ? Math.min(100, (okB.dmg / okB.hp) * 100) : 0;
      var pctA = (okA && okA.hp > 0) ? Math.min(100, (okA.dmg / okA.hp) * 100) : 0;
      var kDiff = killsB - killsA;
      var kTxt = "";
      if (okA && okA.isOneKill) {
        kTxt = (okB && okB.isOneKill) ? "1킬 달성! (100%)" : (killsB + "킬 → 1킬 달성!");
      } else if (changedKeys.length === 0) {
        kTxt = killsB + "킬 (" + pctB.toFixed(1) + "%)";
      } else if (kDiff > 0) {
        kTxt = killsB + "킬 → " + killsA + "킬 (-" + kDiff + "킬 단축 · " + pctA.toFixed(1) + "%)";
      } else if (kDiff < 0) {
        kTxt = killsB + "킬 → " + killsA + "킬 (+" + Math.abs(kDiff) + "킬 · " + pctA.toFixed(1) + "%)";
      } else {
        kTxt = killsB + "킬 → " + killsA + "킬 (" + pctB.toFixed(1) + "% → " + pctA.toFixed(1) + "%)";
      }
      var bw = pctB > 0 ? Math.max(2, pctB) : 0;
      var aw = pctA > 0 ? Math.max(2, pctA) : 0;
      return (
        '<div class="mb-an-bar-row is-wide-val">' +
          '<span class="mb-an-lbl">1킬 달성</span>' +
          '<div class="mb-an-track is-gauge">' +
            '<div class="mb-an-gauge-before" style="width:' + bw.toFixed(1) + '%"></div>' +
            '<div class="mb-an-fill ' + (okA && okA.isOneKill ? "is-ok" : "is-tobe") + '" style="width:' + aw.toFixed(1) + '%"></div>' +
          "</div>" +
          '<strong class="mb-an-val' + ((okA && okA.isOneKill) || kDiff > 0 ? " is-pos" : "") + '">' + engine.esc(kTxt) + "</strong>" +
        "</div>"
      );
    };
    var gaugesHtml = damageKnown
      ? makeGauge("관통", ev.totals.totalCoeff, tobeEvObj.totals.totalCoeff, targetCuts.coeff) +
        makeGauge("명중", ev.totals.acc, tobeEvObj.totals.acc, targetCuts.acc) +
        makeGauge("크리", ev.totals.crit, tobeEvObj.totals.crit, targetCuts.crit) +
        (isHuntMode ? makeOneKillGauge() : "")
      : "";
    var targetSummaryHtml = activeMonster
      ? targetConditions(activeMonster, engine.evaluateMonsterChecks(tobeEvObj, tobePresetObj, activeMonster), tobePresetObj)
      : '<p class="meta-hint">선택 대상 없음</p>';

    var unlockChips = (damageKnown ? (effDiff.cutTransitions || []).filter(function (ct) { return ct.id === damageBossId; }) : []).map(function (ct) {
      return '<span class="mb-tryon-badge is-' + ct.dir + '">' + engine.esc(ct.text) + "</span>";
    }).join("") + (effDiff.capWarnings || []).map(function (w) {
      return '<span class="mb-tryon-badge is-' + w.level + '">' + engine.esc(w.text) + "</span>";
    }).join("");
    var effPer10 = totalCostEok > 0 ? ((dmgDeltaPct / totalCostEok) * 10) : 0;

    var diffSummaryHtml = "";
    if (changedKeys.length === 0) {
      var eqCnt = 0, fixedCnt = 0, underCnt = 0;
      engine.SLOTS.forEach(function (skSum) {
        var sSum = p.slots[skSum] || {};
        var itSum = engine.getItemById(sSum.itemId);
        if (itSum) {
          eqCnt++;
          var stSum = engine.getSlotLimitStatus(sSum, itSum, ev.typeCfg);
          if (stSum.key === "fixed") fixedCnt++;
          else if (stSum.key === "under") underCnt++;
        }
      });
      diffSummaryHtml =
        '<div class="mb-an-diff-box is-empty">' +
          "<strong>현장비 요약:</strong> 장착 " + eqCnt + "/10부위 · [E] 고정 " + fixedCnt + "부위 · 한계 미달 " + underCnt + "부위" +
        "</div>";
    } else {
      diffSummaryHtml =
        '<div class="mb-an-diff-box">' +
          changedKeys.map(function (skD) {
            var aSl = p.slots[skD] || {};
            var tSl = _ui.tobe.slots[skD] || {};
            var aIt = engine.getItemById(aSl.itemId);
            var tIt = engine.getItemById(tSl.itemId);
            var aNm = aIt ? (aIt.name + (Number(aSl.enhanceLevel) > 0 ? (" +" + Math.round(Number(aSl.enhanceLevel))) : "")) : "미장착";
            var tNm = tIt ? (tIt.name + (Number(tSl.enhanceLevel) > 0 ? (" +" + Math.round(Number(tSl.enhanceLevel))) : "")) : "미장착";
            var emD = engine.ENCHANT_MODES.find(function (m) { return m.key === tSl.enchantMode; });
            var tbLimD = engine.getSlotLimitStatus(tSl, tIt, tobeEvObj.typeCfg);
            var enchNote = tbLimD.key === "fixed" ? "[E] 고정" : (emD ? emD.label : "작 변경");
            var extKept = (JSON.stringify(aSl.abilities || []) === JSON.stringify(tSl.abilities || [])) &&
              (JSON.stringify(engine.getSlotOptions(aSl)) === JSON.stringify(engine.getSlotOptions(tSl)));
            var sbA = ev.slotBreakdown[skD] || {};
            var sbT = tobeEvObj.slotBreakdown[skD] || {};
            var dP = Math.round(sbT.effP || 0) - Math.round(sbA.effP || 0);
            var dC = Math.round(sbT.coeff || 0) - Math.round(sbA.coeff || 0);
            var dAc = Math.round(sbT.acc || 0) - Math.round(sbA.acc || 0);
            var dCr = Math.round(sbT.crit || 0) - Math.round(sbA.crit || 0);
            var chips = [];
            if (dP !== 0) chips.push(engine.esc(ev.typeCfg.primaryKey) + " " + engine.fmtSigned(dP));
            if (dC !== 0) chips.push("계수 " + engine.fmtSigned(dC));
            if (dAc !== 0) chips.push("명중 " + engine.fmtSigned(dAc));
            if (dCr !== 0) chips.push("크리 " + engine.fmtSigned(dCr));
            return (
              '<div class="mb-an-diff-item">' +
                '<div class="mb-an-diff-line"><strong>' + engine.esc(skD) + ":</strong> " + engine.esc(aNm) + " → <b>" + engine.esc(tNm) + '</b> <span class="mb-an-diff-meta">(' + engine.esc(enchNote) + " · " + (extKept ? "어빌/부옵 유지" : "어빌/부옵 변경") + ")</span></div>" +
                (chips.length ? ('<div class="mb-an-diff-chips">' + chips.map(function (c) { return "<span>" + c + "</span>"; }).join("") + "</div>") : "") +
              "</div>"
            );
          }).join("") +
        "</div>";
    }

    var analyticsColHtml =
      '<div class="mb-sim-col is-analytics">' +
        '<div class="mb-sim-col-head"><strong>변경 시 수치 분석 그래프</strong></div>' +
        '<div class="mb-an-block">' +
          '<div class="mb-an-title">① 스펙 변화량 막대 (Before / After)</div>' +
          specBarsHtml +
        "</div>" +
        '<div class="mb-an-block">' +
          '<div class="mb-an-title">② ' + (activeMonster ? engine.esc(activeMonster.name) : "목표") + (gaugesHtml ? " 컷 달성 게이지" : "") + "</div>" +
          (gaugesHtml || targetSummaryHtml) +
        "</div>" +
        '<div class="mb-an-block">' +
          '<div class="mb-an-title">③ 목표 진입 변화 &amp; 비용</div>' +
          (changedKeys.length === 0
            ? ('<p class="meta-hint mb-an-empty">TO-BE(변경안) 슬롯을 클릭해 장비를 대보면 변화량 그래프·던전 컷·가성비가 실시간 계산됩니다.</p>' +
               '<button type="button" class="btn btn-sm btn-primary mb-side-doping-btn" data-mb-action="quick-tobe-best">추천 업그레이드 1순위 대보기</button>')
            : (
                (unlockChips ? ('<div class="mb-tryon-badges">' + unlockChips + "</div>") : '<p class="meta-hint">목표 진입 변화 없음</p>') +
                '<div class="mb-an-cost-grid">' +
                  '<div><span>예상 비용</span><strong>약 ' + engine.fmtNum(totalCostEok) + "억</strong></div>" +
                  (damageKnown ? '<div><span>10억당 딜</span><strong class="' + (effPer10 >= 0 ? "is-pos" : "is-neg") + '">' + (effPer10 >= 0 ? "+" : "") + effPer10.toFixed(1) + "%</strong></div>" : "") +
                "</div>"
              )) +
        "</div>" +
        '<div class="mb-an-block">' +
          '<div class="mb-an-title">④ 5각 밸런스 레이더</div>' +
          (damageKnown ? renderBalanceRadarSvg(ev, tobeEvObj, anBaseD, anTobeD, targetCuts) : '<p class="meta-hint">' + NO_TARGET_DAMAGE + '</p>') +
        "</div>" +
        '<div class="mb-an-block">' +
          '<div class="mb-an-title">⑤ 변경 내역 Diff 요약</div>' +
          diffSummaryHtml +
        "</div>" +
      "</div>";

    var sim3Html =
      '<div class="mb-sim3-grid">' +
        '<div class="mb-sim-col is-asis">' +
          '<div class="mb-sim-col-head"><strong>AS-IS · 현장비</strong><span class="mb-pill is-cur">클릭 수정</span></div>' +
          '<div class="mb-mini-pd-grid">' + asisCardsHtml + "</div>" +
        "</div>" +
        '<div class="mb-sim-col is-tobe">' +
          '<div class="mb-sim-col-head">' +
            '<strong>TO-BE · 변경안 (' + changedKeys.length + "부위)</strong>" +
            '<div class="mb-sim-col-btns">' +
              '<button type="button" class="btn btn-sm" data-mb-action="open-preset-tryon">세트 대보기</button>' +
              '<button type="button" class="btn btn-sm" data-mb-action="reset-tobe"' + (changedKeys.length ? "" : " disabled") + ">↺ 원복</button>" +
              '<button type="button" class="btn btn-sm btn-primary" data-mb-action="commit-tobe"' + (changedKeys.length ? "" : " disabled") + ">확정적용</button>" +
            "</div>" +
          "</div>" +
          '<div class="mb-mini-pd-grid">' + tobeCardsHtml + "</div>" +
        "</div>" +
        analyticsColHtml +
      "</div>";

    var slotRowsHtml = _ui.equipLayout === "list"
      ? engine.SLOTS.map(function (sk) { return buildSlotEditorHtml(sk, false, p, ev); }).join("")
      : sim3Html;

    var drawerEditPreset = drawerMode === "tobe" ? tobePresetObj : p;
    var drawerEditEv = drawerMode === "tobe" ? tobeEvObj : ev;
    var isDrawerSlotChanged = changedKeys.indexOf(activeDrawerSlot) >= 0;
    var slotDrawerHtml = _ui.slotDrawer.open
      ? (
          '<div class="mb-slot-drawer-backdrop open" data-mb-action="close-slot-drawer" aria-hidden="true"></div>' +
          '<aside class="mb-slot-drawer is-' + drawerMode + '" id="mbSlotDrawer" role="dialog" aria-modal="true" aria-label="슬롯 상세 편집기">' +
            '<div class="mb-slot-drawer-head">' +
              '<div>' +
                '<span class="mb-pill ' + (drawerMode === "tobe" ? "is-tryon-pill" : "is-cur") + '">' + (drawerMode === "tobe" ? "TO-BE 변경안" : "AS-IS 현장비") + "</span> " +
                "<strong>" + engine.esc(activeDrawerSlot) + " 상세 편집</strong>" +
              "</div>" +
              '<div class="mb-slot-drawer-actions">' +
                '<div class="mb-hud-mode-seg">' +
                  '<button type="button" class="mb-hud-mode-btn' + (drawerMode === "asis" ? " is-active" : "") + '" data-mb-action="switch-slot-drawer-mode" data-drawer-mode="asis">현장비</button>' +
                  '<button type="button" class="mb-hud-mode-btn' + (drawerMode === "tobe" ? " is-active" : "") + '" data-mb-action="switch-slot-drawer-mode" data-drawer-mode="tobe">변경안</button>' +
                "</div>" +
                ((drawerMode === "tobe" && isDrawerSlotChanged) ? '<button type="button" class="btn btn-sm" data-mb-action="reset-tobe-slot" data-slot="' + engine.esc(activeDrawerSlot) + '">↺ 원복</button>' : "") +
                '<button type="button" class="btn btn-sm" data-mb-action="close-slot-drawer" aria-label="편집기 닫기">✕</button>' +
              "</div>" +
            "</div>" +
            '<div class="mb-slot-drawer-body">' +
              buildSlotEditorHtml(activeDrawerSlot, true, drawerEditPreset, drawerEditEv) +
            "</div>" +
          "</aside>"
        )
      : "";

    var ig = p.ingameCheck || { open: false, mr: 0, def: 0, acc: 0, eva: 0 };
    var diagMetrics = [
      { key: "mr", label: "마법 방어 (장착)", ingame: Number(ig.mr) || 0, tool: Math.round(ev.totals.equipOnlyMr || 0), breakdown: engine.SLOTS.map(function (sk) { var b0 = ev.slotBreakdown[sk]; return b0 && b0.enabled && b0.mr > 0 ? (sk + " " + Math.round(b0.mr)) : ""; }).filter(Boolean).join(" · ") },
      { key: "def", label: "물리 방어 (장착)", ingame: Number(ig.def) || 0, tool: Math.round(ev.totals.equipOnlyDef || 0), breakdown: engine.SLOTS.map(function (sk) { var b0 = ev.slotBreakdown[sk]; return b0 && b0.enabled && b0.def > 0 ? (sk + " " + Math.round(b0.def)) : ""; }).filter(Boolean).join(" · ") },
      { key: "acc", label: "명중 보정 (장착+내실)", ingame: Number(ig.acc) || 0, tool: Math.round(ev.totals.equipOnlyAcc || 0), breakdown: "장비/어빌/펫 " + engine.fmtNum(ev.totals.equipTotalAcc) + " + 내실 " + engine.fmtNum(ev.totals.innerAcc) + (Number(p.statBuffs.accFlat) ? (" + 추가 " + engine.fmtNum(p.statBuffs.accFlat)) : "") },
      { key: "eva", label: "회피 보정 (장착)", ingame: Number(ig.eva) || 0, tool: Math.round(ev.totals.equipOnlyEva || 0), breakdown: engine.SLOTS.map(function (sk) { var b0 = ev.slotBreakdown[sk]; return b0 && b0.enabled && b0.eva > 0 ? (sk + " " + Math.round(b0.eva)) : ""; }).filter(Boolean).join(" · ") }
    ];
    var diagAccDiff = (Number(ig.acc) || 0) > 0 ? ((Number(ig.acc) || 0) - Math.round(ev.totals.equipOnlyAcc || 0)) : 0;
    var diagBodyHtml = ig.open
      ? (
          '<div class="mb-diag-inputs">' +
            '<label><span>인게임 마방(장착)</span><input type="number" min="0" data-mb-diag="mr" value="' + engine.esc(ig.mr || 0) + '" placeholder="예: 1568" /></label>' +
            '<label><span>인게임 물방(장착)</span><input type="number" min="0" data-mb-diag="def" value="' + engine.esc(ig.def || 0) + '" placeholder="예: 701" /></label>' +
            '<label><span>인게임 명중 보정</span><input type="number" min="0" data-mb-diag="acc" value="' + engine.esc(ig.acc || 0) + '" placeholder="예: 634" /></label>' +
            '<label><span>인게임 회피 보정</span><input type="number" min="0" data-mb-diag="eva" value="' + engine.esc(ig.eva || 0) + '" placeholder="예: 563" /></label>' +
            (diagAccDiff !== 0 ? '<button type="button" class="btn btn-sm btn-soft" data-mb-action="apply-acc-diff" data-diff="' + diagAccDiff + '">명중 오차(' + engine.fmtSigned(diagAccDiff) + ') 기타 명중에 반영</button>' : "") +
          "</div>" +
          '<div class="mb-table-wrap"><table class="mb-table mb-diag-table"><thead><tr><th>항목</th><th>인게임 장착값</th><th>툴 합계</th><th>오차 (인게임-툴)</th><th>부위별 세부 합산 내역</th></tr></thead><tbody>' +
            diagMetrics.map(function (dm) {
              var diff = dm.ingame > 0 ? (dm.ingame - dm.tool) : null;
              var diffTxt = diff === null ? '<span class="meta-hint">미입력</span>' : (diff === 0 ? '<span class="mb-pill is-ok">일치 (0)</span>' : '<strong class="' + (diff > 0 ? "is-pos" : "is-neg") + '">' + engine.fmtSigned(diff) + "</strong>");
              return "<tr><td><strong>" + dm.label + "</strong></td><td>" + (dm.ingame > 0 ? engine.fmtNum(dm.ingame) : "-") + "</td><td>" + engine.fmtNum(dm.tool) + "</td><td>" + diffTxt + '</td><td class="mb-diag-bd">' + engine.esc(dm.breakdown || "-") + "</td></tr>";
            }).join("") +
          "</tbody></table></div>"
        )
      : "";
    var diagPanelHtml =
      '<div class="mb-diag-box">' +
        '<div class="mb-diag-head">' +
          '<div><strong>인게임 장착 능력치 1:1 오차 진단</strong> <span class="meta-hint">캐릭터 정보창(장착 능력치) 4개 숫자를 넣으면 어느 부위가 얼마나 다른지 자동 대조합니다.</span></div>' +
          '<button type="button" class="btn btn-sm" data-mb-action="toggle-ingame-diag">' + (ig.open ? "접기 ▲" : "오차 진단 열기 ▼") + "</button>" +
        "</div>" +
        diagBodyHtml +
      "</div>";

    // Pet Presets & Skills
    var petPresetBtns = engine.PET_PRESETS.map(function (pp) {
      var act = (p.pet.presetId || "custom") === pp.id;
      return '<button type="button" class="btn btn-sm ' + (act ? "btn-primary" : "") + '" data-mb-action="apply-pet-preset" data-pet-preset="' + engine.esc(pp.id) + '">' + engine.esc(pp.label) + "</button>";
    }).join("");

    var petSkillsHtml = engine.PET_SKILLS.map(function (ps) {
      var on = Boolean(p.pet.skills && p.pet.skills[ps.key]);
      return (
        '<label class="mb-chip-toggle' + (on ? " active" : "") + '">' +
          '<input type="checkbox" data-mb-pet-skill="' + ps.key + '"' + (on ? " checked" : "") + " />" +
          "<strong>" + engine.esc(ps.label) + "</strong><span>" + engine.esc(ps.note) + "</span>" +
        "</label>"
      );
    }).join("");

    // Battle Buff Checklist
    var bb = p.battleBuffs || {};
    var isabelBuffHtml = engine.BATTLE_BUFF_ITEMS.filter(function (x) { return x.bucket === "isabel"; }).map(function (x) {
      var on = Boolean(bb[x.id]);
      return (
        '<label class="mb-chip-toggle' + (on ? " active" : "") + '">' +
          '<input type="checkbox" data-mb-bb="' + engine.esc(x.id) + '"' + (on ? " checked" : "") + " />" +
          "<strong>" + engine.esc(x.label) + "</strong><span>+" + x.pct + "%</span>" +
        "</label>"
      );
    }).join("");
    var normalBuffHtml = engine.BATTLE_BUFF_ITEMS.filter(function (x) { return x.bucket === "normal"; }).map(function (x) {
      var on = Boolean(bb[x.id]);
      return (
        '<label class="mb-chip-toggle' + (on ? " active" : "") + '">' +
          '<input type="checkbox" data-mb-bb="' + engine.esc(x.id) + '"' + (on ? " checked" : "") + " />" +
          "<strong>" + engine.esc(x.label) + "</strong><span>+" + x.pct + "%</span>" +
        "</label>"
      );
    }).join("");
    var extraBuffHtml = engine.BATTLE_BUFF_ITEMS.filter(function (x) { return x.bucket === "base" || x.bucket === "special"; }).map(function (x) {
      var on = Boolean(bb[x.id]);
      var bLabel = x.bucket === "base" ? "기본" : "특수";
      return (
        '<label class="mb-chip-toggle' + (on ? " active" : "") + '">' +
          '<input type="checkbox" data-mb-bb="' + engine.esc(x.id) + '"' + (on ? " checked" : "") + " />" +
          "<strong>" + engine.esc(x.label) + "</strong><span>" + bLabel + " +" + x.pct + "%</span>" +
        "</label>"
      );
    }).join("");

    // Passives & Party
    var passivesHtml = passivesMeta.map(function (pm) {
      if (pm.kind === "toggle") {
        var on = Boolean(p.passives && p.passives[pm.id]);
        return (
          '<label class="mb-chip-toggle' + (on ? " active" : "") + '">' +
            '<input type="checkbox" data-mb-passive="' + engine.esc(pm.id) + '"' + (on ? " checked" : "") + " />" +
            "<strong>" + engine.esc(pm.name) + "</strong>" +
          "</label>"
        );
      }
      var maxLv = Number(pm.maxLv) || (Array.isArray(pm.values) ? pm.values.length - 1 : 10);
      var curLv = Number(p.passives && p.passives[pm.id]) || 0;
      return (
        '<label class="mb-inline-field"><span>' + engine.esc(pm.name) + '</span><input type="number" min="0" max="' + maxLv + '" data-mb-passive-num="' + engine.esc(pm.id) + '" value="' + curLv + '" /></label>'
      );
    }).join("");

    var partyHtml = partyMeta.map(function (sy) {
      var on = Boolean(p.party && p.party[sy.id]);
      return (
        '<label class="mb-chip-toggle' + (on ? " active" : "") + '">' +
          '<input type="checkbox" data-mb-party="' + engine.esc(sy.id) + '"' + (on ? " checked" : "") + " />" +
          "<strong>" + engine.esc(sy.name) + "</strong>" +
        "</label>"
      );
    }).join("");

    var utSide = ev.utility || { activeDopingCount: 0, expTotalMult: 1, rareAddPct: 0, hitBuffCount: 0, bbCount: 0, expCount: 0, rareCount: 0 };
    var activePetSkillsCnt = engine.PET_SKILLS.filter(function (ps) { return Boolean(p.pet && p.pet.skills && p.pet.skills[ps.key]); }).length;
    var petSumTxt = "펫 " + activePetSkillsCnt + " · 렐릭 +" + engine.fmtNum(p.inner.relicAcc) + (p.inner.excavation ? " · 발굴지 ✓" : "");
    var diagInfo = engine.buildSpecDiagMetrics(p, ev);
    var atkWarn = ev.buffLimits.warnings.length > 0;
    var sideAcc = _ui.sideAcc || { char: true, stats: true };

    var sideDrawerHtml =
      '<aside class="mb-side-drawer' + (_ui.sideDrawerOpen ? "" : " is-collapsed") + '" id="mbSideDrawer" aria-label="스탯 · 스킬 · 내실 패널">' +
        '<div class="mb-side-drawer-head">' +
          '<strong>내 스펙 · 내실</strong>' +
          '<button type="button" class="btn btn-sm" data-mb-action="close-side-drawer" aria-label="패널 접기">◀ 접기</button>' +
        "</div>" +
        '<div class="mb-side-drawer-body">' +
          // Accordion 1: Character, Main Skill, Eta
          '<details class="mb-side-acc" id="mbSideAccChar" data-mb-acc="char"' + (sideAcc.char ? " open" : "") + ">" +
            '<summary><span>① 캐릭터 · 주력 스킬 · 에타</span><span class="mb-pill is-cur" data-mb-sum-char="1">' + engine.esc(p.character) + " · 에타 " + engine.esc(p.etaLevel) + "</span></summary>" +
            '<div class="mb-side-acc-body">' +
              '<div class="mb-side-grid-2">' +
                '<label><span>캐릭터</span><select class="mb-select" data-mb-field="character">' + identity.characters + "</select></label>" +
                '<label><span>공격 타입</span><select class="mb-select" data-mb-field="calcType">' + identity.types + "</select></label>" +
                '<label class="is-span2"><span>주력 스킬</span><select class="mb-select" data-mb-field="skillIdx">' + skillOpts + "</select></label>" +
                '<label><span>에타 Lv (0=미개방)</span><input type="number" min="0" max="100" data-mb-field="etaLevel" value="' + engine.esc(p.etaLevel) + '" /></label>' +
                '<label><span>룬 Lv</span><input type="number" min="1" max="100" data-mb-field="runeLevel" value="' + engine.esc(p.runeLevel) + '" /></label>' +
                '<label><span>속성 수치</span><input type="number" min="0" max="999" data-mb-field="element" value="' + engine.esc(p.element) + '" /></label>' +
                '<label><span>스킬 계수%</span><input type="number" min="1" data-mb-field="skillPct" value="' + engine.esc(p.skillPct) + '" /></label>' +
                '<label><span>크리 배율%</span><input type="number" min="1" data-mb-field="critPct" value="' + engine.esc(p.critPct) + '" /></label>' +
                '<label><span>타수</span><input type="number" min="1" max="50" data-mb-field="hits" value="' + engine.esc(p.hits) + '" /></label>' +
                '<label class="is-span2"><span>(연격) 시에나 중딜 감소</span><select class="mb-select" data-mb-field="sienaDelayPct">' +
                  [0, 2, 6, 12, 16].map(function (pct) {
                    return '<option value="' + pct + '"' + (Number(p.sienaDelayPct) === pct ? " selected" : "") + ">" + pct + "%</option>";
                  }).join("") + "</select></label>" +
                '<label class="is-span2"><span>무기 추뎀</span><input type="number" min="0" data-mb-field="weaponAdd" value="' + engine.esc(p.weaponAdd) + '" /></label>' +
                '<label class="mb-chip-toggle is-span2' + (p.combo ? " active" : "") + '"><input type="checkbox" data-mb-field="combo"' + (p.combo ? " checked" : "") + " /><strong>콤보(+15%)</strong></label>" +
              "</div>" +
            "</div>" +
          "</details>" +

          // Accordion 2: 7 Pure Stats (+ 8th summary cell linking to modal)
          '<details class="mb-side-acc" id="mbSideAccStats" data-mb-acc="stats"' + (sideAcc.stats ? " open" : "") + ">" +
            '<summary><span>② 7대 순수 스탯</span><span class="mb-pill is-cur" data-mb-sum-stats="1">' + engine.esc(ev.keyMap.pChar) + " " + engine.fmtNum(ev.effStats[ev.keyMap.pChar]) + " · DEX " + engine.fmtNum(ev.effStats.DEX) + "</span></summary>" +
            '<div class="mb-side-acc-body">' +
              '<div class="mb-side-stat-grid">' + statGridHtml + "</div>" +
              ((Number(p.stats[ev.keyMap.pChar]) || 0) < (Number(p.stats[ev.keyMap.sChar]) || 0) ? '<div class="mb-stat-inversion">⚠ ' + engine.esc(ev.keyMap.pChar) + ' 주스탯이 ' + engine.esc(ev.keyMap.sChar) + ' 부스탯보다 낮습니다. <button type="button" data-mb-action="apply-default-stats">권장 스탯 맞추기</button></div>' : '') +
              '<div data-mb-pure-stat-warning' + (engine.hasPureStatOverCap(p.stats) ? '' : ' hidden') + '><p class="meta-hint"><strong>⚠ 순수 스탯 상한(310) 초과 — 버프·성물·크라운 스탯은 도핑/내실에 입력하세요</strong></p></div>' +
            "</div>" +
          "</details>" +

          // ③ ④ ⑤ Modal Launcher Buttons (replace <details> accordions)
          '<button type="button" class="mb-side-modal-trigger" data-spec-modal-tab="pet_inner">' +
            '<span class="mb-side-trigger-lbl">③ 펫 · 영구 내실</span>' +
            '<span class="mb-side-trigger-right"><span class="mb-pill is-cur" data-mb-sum-pet="1">' + engine.esc(petSumTxt) + '</span><em class="mb-side-acc-ico" aria-hidden="true">↗</em></span>' +
          "</button>" +
          '<button type="button" class="mb-side-modal-trigger" data-spec-modal-tab="passive_cap">' +
            '<span class="mb-side-trigger-lbl">④ 패시브 · 시너지 · 6대 한도</span>' +
            '<span class="mb-side-trigger-right"><span class="mb-pill ' + (atkWarn ? "is-warn" : "is-cur") + '" data-mb-sum-atk="1">공피 ' + ev.buffLimits.atkGroup.raw.toFixed(0) + "/" + engine.BUFF_CAPS.atkGroup + '%</span><em class="mb-side-acc-ico" aria-hidden="true">↗</em></span>' +
          "</button>" +
          '<button type="button" class="mb-side-modal-trigger" data-spec-modal-tab="diff_diag">' +
            '<span class="mb-side-trigger-lbl">⑤ 인게임 능력치 오차 진단</span>' +
            '<span class="mb-side-trigger-right"><span class="mb-pill ' + (diagInfo.mismatchCnt > 0 ? "is-warn" : "is-cur") + '" data-mb-sum-diag="1">' + engine.esc(diagInfo.summaryText) + '</span><em class="mb-side-acc-ico" aria-hidden="true">↗</em></span>' +
          "</button>" +
        "</div>" +
      "</aside>";

    var equipCardHtml =
      '<div class="mb-section-card">' +
        '<div class="mb-section-head">' +
          '<h3>10부위 장비 · 한계작 · 어빌리티(' + ctx.abilities.length + '종) · 부가옵션(' + ctx.options.length + '종)</h3>' +
          '<div class="mb-job-filter-bar">' +
            '<div class="view-mode-toggle" role="group" aria-label="장비 편집 보기 전환">' +
              '<button type="button" class="view-mode-btn' + (_ui.equipLayout === "grid" ? " is-active" : "") + '" data-mb-action="set-equip-layout" data-layout="grid">그리드 편집</button>' +
              '<button type="button" class="view-mode-btn' + (_ui.equipLayout === "list" ? " is-active" : "") + '" data-mb-action="set-equip-layout" data-layout="list">전체 목록</button>' +
            "</div>" +
            '<label class="mb-chip-toggle' + (b.filterByJob ? " active" : "") + '"><input type="checkbox" data-mb-rank-bool="filterByJob"' + (b.filterByJob ? " checked" : "") + " /><strong>직업·계열 필터</strong></label>" +
            '<span class="mb-pill is-cur">' + engine.esc(p.character) + " · " + engine.esc(weaponHint) + "</span>" +
          "</div>" +
        "</div>" +
        '<div class="mb-ench-batch-bar">' +
          '<span class="mb-ench-batch-label is-asis-tag">현장비(AS-IS) 적용:</span>' +
          '<button type="button" class="btn btn-sm btn-primary" data-mb-action="apply-support-aquilus" title="캐릭터·계열에 맞는 [E] 眞-아퀼루스 8부위 + 아카드 오브 + 초월/(上)/전설 어빌 + 부가옵션 3줄 자동 장착">지원 아퀼 풀세트 장착</button>' +
          '<button type="button" class="btn btn-sm" data-mb-action="apply-all-enchant" data-ench-mode="primary_max">전체 주스탯 한계작</button>' +
          '<button type="button" class="btn btn-sm" data-mb-action="apply-all-enchant" data-ench-mode="none">전체 떡작</button>' +
          '<button type="button" class="btn btn-sm ' + (_ui.highlightUnderLimit ? "btn-primary" : "") + '" data-mb-action="toggle-under-highlight">미달 부위 강조</button>' +
          '<button type="button" class="btn btn-sm" data-mb-action="apply-all-enchant" data-ench-mode="full_max">전체 풀 한계작</button>' +
        "</div>" +
        slotRowsHtml +
      "</div>";

    return (
      '<div class="mb-workspace-shell' + (_ui.sideDrawerOpen ? "" : " is-drawer-collapsed") + '">' +
        sideDrawerHtml +
        (!_ui.sideDrawerOpen ? '<button type="button" class="mb-side-toggle-tab" data-mb-action="toggle-side-drawer" aria-label="스탯·내실 패널 펼치기">▶ 스탯 · 내실 펼치기</button>' : "") +
        '<div class="mb-main-col">' +
          '<div id="mbStickyHudSlot">' + renderStickyHud(ev, displayEv || ev, p, Boolean(isTryOn), diffObj || null) + "</div>" +
          equipCardHtml +
          (global.TWBurningExpiry ? global.TWBurningExpiry.render(global.TWBurningExpiry.simulate(global.TWState.getActiveProfile(), p, ev)) : "") +
        "</div>" +
        slotDrawerHtml +
      "</div>"
    );
  }

  function renderCompareModeTable(b, p) {
    var slotOpts = engine.SLOTS.map(function (sk) {
      return '<option value="' + engine.esc(sk) + '"' + (sk === b.rankSlot ? " selected" : "") + ">" + engine.esc(sk) + "</option>";
    }).join("");
    var sortSelect =
      '<label><span>정렬 기준</span><select class="mb-select" data-mb-rank="rankSort">' +
        '<option value="dmgPct"' + (b.rankSort === "dmgPct" ? " selected" : "") + ">실효 딜 상승률순</option>" +
        '<option value="acc"' + (b.rankSort === "acc" ? " selected" : "") + ">명중 증가순</option>" +
        '<option value="crit"' + (b.rankSort === "crit" ? " selected" : "") + ">크리 증가순</option>" +
        '<option value="surv"' + (b.rankSort === "surv" ? " selected" : "") + ">생존력순</option>" +
      "</select></label>";

    if (b.compareMode === "equipment") {
      var cmpEnch = b.compareEnchantMode || "primary_max";
      var enchOptsCmp = engine.ENCHANT_PRESET_KEYS.map(function (mk) {
        var em = engine.ENCHANT_MODES.find(function (x) { return x.key === mk; });
        return '<option value="' + engine.esc(mk) + '"' + (mk === cmpEnch ? " selected" : "") + ">" + engine.esc(em.label) + "</option>";
      }).join("");
      var eqRank = recommend.rankItemsForSlot(p, b.rankSlot, b.filterByJob, b.rankSort, cmpEnch);
      var stageCards = recommend.compareEnchantStagesForSlot(p, b.rankSlot);
      var stageHtml = "";
      if (stageCards.length > 0) {
        var curSlotItem = engine.getItemById(p.slots[b.rankSlot].itemId);
        stageHtml =
          '<div class="mb-stage-wrap">' +
            '<div class="mb-section-head"><strong>현재 장착 장비 한계작 단계 비교 · ' + engine.esc(curSlotItem ? curSlotItem.name : b.rankSlot) + '</strong><span class="meta-hint">카드를 클릭하면 해당 한계작 단계를 즉시 적용합니다.</span></div>' +
            '<div class="mb-stage-grid">' +
              stageCards.map(function (st) {
                var dCls = st.dmgPctDelta > 0.005 ? "is-pos" : (st.dmgPctDelta < -0.005 ? "is-neg" : "");
                return (
                  '<button type="button" class="mb-stage-card' + (st.isCurrent ? " is-current" : "") + '" data-mb-action="apply-slot-enchant" data-ench-mode="' + engine.esc(st.key) + '">' +
                    '<div class="mb-stage-title"><span>' + engine.esc(st.shortLabel) + "</span>" + (st.isCurrent ? '<span class="mb-pill is-cur">현재</span>' : "") + "</div>" +
                    '<div class="mb-stage-dmg ' + dCls + '">' + engine.fmtSigned(st.dmgPctDelta, "%") + "</div>" +
                    '<div class="mb-stage-meta">계수 ' + engine.fmtSigned(st.coeffDelta) + " · 명 " + engine.fmtSigned(st.accDelta) + " · 크 " + engine.fmtSigned(st.critDelta) + "</div>" +
                  "</button>"
                );
              }).join("") +
            "</div>" +
          "</div>";
      }

      var eqRows = eqRank.rows.map(function (r, idx) {
        var dmgCls = r.dmgPctDelta > 0.005 ? "is-pos" : (r.dmgPctDelta < -0.005 ? "is-neg" : "");
        var cutHtml = r.cutChanges.map(function (ct) {
          return '<span class="mb-pill ' + (ct.indexOf("달성") >= 0 ? "is-ok" : "is-bad") + '">' + engine.esc(ct) + "</span>";
        }).join(" ");
        return (
          '<tr class="' + (r.isCurrent ? "is-current-row" : "") + '">' +
            '<td class="mb-rank-num">' + (idx + 1) + "</td>" +
            "<td>" +
              '<div class="mb-ab-cell">' +
                renderThumb(r.item.icon, b.rankSlot.slice(0, 1), "mb-thumb is-sm") +
                "<div><strong>" + engine.esc(r.item.name) + "</strong>" + (r.isCurrent ? ' <span class="mb-pill is-cur">현재</span>' : "") +
                '<div class="mb-ab-sub">' + engine.esc(r.item.tier || "") + (r.item.subType ? " · " + engine.esc(r.item.subType) : "") + "</div></div>" +
              "</div>" +
            "</td>" +
            '<td class="mb-num-col ' + dmgCls + '"><strong>' + engine.fmtSigned(r.dmgPctDelta, "%") + "</strong>" + (r.isCappedAfter ? ' <span class="mb-pill is-warn">캡</span>' : "") + '<div class="mb-ab-sub">' + engine.fmtSigned(r.rawDelta) + "</div></td>" +
            '<td class="mb-num-col">' + engine.fmtSigned(r.coeffDelta) + "</td>" +
            '<td class="mb-num-col">' + engine.fmtSigned(r.accDelta) + " / " + engine.fmtSigned(r.critDelta) + "</td>" +
            '<td class="mb-num-col">방 ' + engine.fmtSigned(r.defDelta) + " · 마방 " + engine.fmtSigned(r.mrDelta) + " · 회피 " + engine.fmtSigned(r.evaDelta) + "</td>" +
            "<td>" + (cutHtml || '<span class="meta-hint">-</span>') + "</td>" +
            '<td><button type="button" class="btn btn-sm ' + (r.isCurrent ? "" : "btn-soft") + '" data-mb-action="apply-item" data-item-id="' + engine.esc(r.item.id) + '">' + (r.isCurrent ? "적용중" : "장착") + "</button></td>" +
          "</tr>"
        );
      }).join("");

      return (
        '<div class="mb-section-head"><h3>장비 교체 효율 순위표 (' + engine.esc(p.character) + " · " + engine.esc(b.rankSlot) + " · " + eqRank.rows.length + '종)</h3><span class="meta-hint">비교 작 기준을 바꿔 노작 vs 한계작 업그레이드 효율을 정확히 비교할 수 있습니다.</span></div>' +
        '<div class="mb-filter-bar">' +
          '<label><span>대상 부위</span><select class="mb-select" data-mb-rank="rankSlot">' + slotOpts + "</select></label>" +
          '<label><span>비교 작 기준</span><select class="mb-select" data-mb-rank="compareEnchantMode">' + enchOptsCmp + "</select></label>" +
          '<label class="mb-chip-toggle' + (b.filterByJob ? " active" : "") + '"><input type="checkbox" data-mb-rank-bool="filterByJob"' + (b.filterByJob ? " checked" : "") + " /><strong>직업·계열 맞춤 필터</strong></label>" +
          sortSelect +
        "</div>" +
        stageHtml +
        '<div class="mb-table-wrap"><table class="mb-table"><thead><tr><th>#</th><th>장비</th><th>실효 딜 변화</th><th>계수</th><th>명중 / 크리</th><th>방어 · 회피</th><th>보스 컷 변화</th><th>적용</th></tr></thead><tbody>' +
          eqRows +
        "</tbody></table></div>"
      );
    }

    if (b.compareMode === "option") {
      var curOptIdx = [0, 1, 2].indexOf(Number(b.rankOptIdx)) >= 0 ? Number(b.rankOptIdx) : 0;
      var opRank = recommend.rankOptionsForSlot(p, b.rankSlot, b.rankSort, curOptIdx);
      var opRows = opRank.rows.map(function (r, idx) {
        var dmgCls = r.dmgPctDelta > 0.005 ? "is-pos" : (r.dmgPctDelta < -0.005 ? "is-neg" : "");
        var cutHtml = r.cutChanges.map(function (ct) {
          return '<span class="mb-pill ' + (ct.indexOf("달성") >= 0 ? "is-ok" : "is-bad") + '">' + engine.esc(ct) + "</span>";
        }).join(" ");
        return (
          '<tr class="' + (r.isCurrent ? "is-current-row" : "") + '">' +
            '<td class="mb-rank-num">' + (idx + 1) + "</td>" +
            '<td><strong>[' + engine.esc(r.option.grade) + "] " + engine.esc(r.option.text) + "</strong>" + (r.isCurrent ? ' <span class="mb-pill is-cur">현재</span>' : "") + "</td>" +
            '<td class="mb-num-col ' + dmgCls + '"><strong>' + engine.fmtSigned(r.dmgPctDelta, "%") + "</strong>" + (r.isCappedAfter ? ' <span class="mb-pill is-warn">캡</span>' : "") + '<div class="mb-ab-sub">' + engine.fmtSigned(r.rawDelta) + "</div></td>" +
            '<td class="mb-num-col">' + engine.fmtSigned(r.coeffDelta) + "</td>" +
            '<td class="mb-num-col">' + engine.fmtSigned(r.accDelta) + " / " + engine.fmtSigned(r.critDelta) + "</td>" +
            '<td class="mb-num-col">HP ' + engine.fmtSigned(r.hpDelta) + '<div class="mb-ab-sub">방 ' + engine.fmtSigned(r.defDelta) + " · 마방 " + engine.fmtSigned(r.mrDelta) + " · 피저 " + engine.fmtSigned(r.dmgResDelta, "%") + "</div></td>" +
            "<td>" + (cutHtml || '<span class="meta-hint">-</span>') + "</td>" +
            '<td><button type="button" class="btn btn-sm ' + (r.isCurrent ? "" : "btn-soft") + '" data-mb-action="apply-option" data-option-id="' + engine.esc(r.option.id) + '" data-option-val="' + r.maxVal + '">' + (r.isCurrent ? "적용중" : "장착") + "</button></td>" +
          "</tr>"
        );
      }).join("");

      return (
        '<div class="mb-section-head"><h3>부가옵션 교체 효율 순위표 (' + engine.esc(b.rankSlot) + " · " + (curOptIdx + 1) + "번 줄 · " + opRank.rows.length + '종)</h3><span class="meta-hint">각 부가옵션의 최대 수치 기준으로 현재 스펙 대비 상승률을 계산합니다.</span></div>' +
        '<div class="mb-filter-bar">' +
          '<label><span>대상 부위</span><select class="mb-select" data-mb-rank="rankSlot">' + slotOpts + "</select></label>" +
          '<label><span>부가옵션 줄</span><select class="mb-select" data-mb-rank="rankOptIdx">' +
            '<option value="0"' + (curOptIdx === 0 ? " selected" : "") + ">1번 줄</option>" +
            '<option value="1"' + (curOptIdx === 1 ? " selected" : "") + ">2번 줄</option>" +
            '<option value="2"' + (curOptIdx === 2 ? " selected" : "") + ">3번 줄</option>" +
          "</select></label>" +
          sortSelect +
        "</div>" +
        '<div class="mb-table-wrap"><table class="mb-table"><thead><tr><th>#</th><th>부가옵션</th><th>실효 딜 변화</th><th>계수</th><th>명중 / 크리</th><th>생존 · 유틸</th><th>보스 컷 변화</th><th>적용</th></tr></thead><tbody>' +
          opRows +
        "</tbody></table></div>"
      );
    }

    // Default: Ability ranking
    var groups = engine.getAbilityGroups();
    var groupOpts = groups.map(function (g) {
      return '<option value="' + engine.esc(g) + '"' + (g === b.rankGroupFilter ? " selected" : "") + ">" + engine.esc(g) + "</option>";
    }).join("");
    var ranked = recommend.rankAbilitiesForSlot(p, b.rankSlot, b.rankSlotIdx, {
      addMode: b.rankAddMode,
      groupFilter: b.rankGroupFilter,
      sortBy: b.rankSort
    });
    var rowsHtml = ranked.rows.map(function (r, idx) {
      var dmgCls = r.dmgPctDelta > 0.005 ? "is-pos" : (r.dmgPctDelta < -0.005 ? "is-neg" : "");
      var cutHtml = r.cutChanges.map(function (ct) {
        return '<span class="mb-pill ' + (ct.indexOf("달성") >= 0 ? "is-ok" : "is-bad") + '">' + engine.esc(ct) + "</span>";
      }).join(" ");
      return (
        '<tr class="' + (r.isCurrent ? "is-current-row" : "") + '">' +
          '<td class="mb-rank-num">' + (idx + 1) + "</td>" +
          "<td>" +
            '<div class="mb-ab-cell">' +
              renderThumb(r.ability.icon, r.ability.group.slice(0, 1), "mb-thumb is-sm") +
              "<div><strong>" + engine.esc(r.ability.name) + "</strong>" + (r.isCurrent ? ' <span class="mb-pill is-cur">현재</span>' : "") +
              '<div class="mb-ab-sub">' + engine.esc(r.ability.group) + " · 추가: " + engine.esc(r.addLabel) + "</div></div>" +
            "</div>" +
          "</td>" +
          '<td class="mb-num-col ' + dmgCls + '"><strong>' + engine.fmtSigned(r.dmgPctDelta, "%") + "</strong>" + (r.isCappedAfter ? ' <span class="mb-pill is-warn">캡</span>' : "") + '<div class="mb-ab-sub">' + engine.fmtSigned(r.rawDelta) + "</div></td>" +
          '<td class="mb-num-col">' + engine.fmtSigned(r.coeffDelta) + "</td>" +
          '<td class="mb-num-col">' + engine.fmtSigned(r.accDelta) + " / " + engine.fmtSigned(r.critDelta) + "</td>" +
          '<td class="mb-num-col">HP ' + engine.fmtSigned(r.hpDelta) + '<div class="mb-ab-sub">방 ' + engine.fmtSigned(r.defDelta) + " · 마방 " + engine.fmtSigned(r.mrDelta) + " · 피저 " + engine.fmtSigned(r.dmgResDelta, "%") + "</div></td>" +
          "<td>" + (cutHtml || '<span class="meta-hint">-</span>') + "</td>" +
          '<td><button type="button" class="btn btn-sm ' + (r.isCurrent ? "" : "btn-soft") + '" data-mb-action="apply-ability" data-ab-id="' + engine.esc(r.ability.id) + '" data-add-idx="' + r.addIdx + '" data-add-val="' + r.addVal + '">' + (r.isCurrent ? "적용중" : "장착") + "</button></td>" +
        "</tr>"
      );
    }).join("");

    return (
      '<div class="mb-section-head"><h3>어빌리티 교체 효율 자동 순위표 (' + engine.esc(b.rankSlot) + " · 슬롯 " + (b.rankSlotIdx + 1) + ')</h3><span class="meta-hint">현재 내 7스탯·장비·전투 버프 한도를 기준으로 71종을 시뮬레이션합니다.</span></div>' +
      '<div class="mb-filter-bar">' +
        '<label><span>대상 부위</span><select class="mb-select" data-mb-rank="rankSlot">' + slotOpts + "</select></label>" +
        '<label><span>어빌 슬롯</span><select class="mb-select" data-mb-rank="rankSlotIdx">' +
          '<option value="0"' + (b.rankSlotIdx === 0 ? " selected" : "") + ">슬롯 1</option>" +
          '<option value="1"' + (b.rankSlotIdx === 1 ? " selected" : "") + ">슬롯 2</option>" +
        "</select></label>" +
        '<label><span>어빌 그룹</span><select class="mb-select" data-mb-rank="rankGroupFilter">' + groupOpts + "</select></label>" +
        '<label><span>추가옵션 모드</span><select class="mb-select" data-mb-rank="rankAddMode">' +
          '<option value="bestDmg"' + (b.rankAddMode === "bestDmg" ? " selected" : "") + ">최고 딜 조합</option>" +
          '<option value="maxStat"' + (b.rankAddMode === "maxStat" ? " selected" : "") + ">주스탯 최대</option>" +
          '<option value="bestAcc"' + (b.rankAddMode === "bestAcc" ? " selected" : "") + ">명중 최대</option>" +
          '<option value="none"' + (b.rankAddMode === "none" ? " selected" : "") + ">기본 효과만</option>" +
        "</select></label>" +
        sortSelect +
      "</div>" +
      '<div class="mb-table-wrap"><table class="mb-table"><thead><tr><th>#</th><th>어빌리티</th><th>실효 딜 변화</th><th>계수</th><th>명중 / 크리</th><th>생존 · 유틸</th><th>보스 컷 변화</th><th>적용</th></tr></thead><tbody>' +
        rowsHtml +
      "</tbody></table></div>"
    );
  }

  function renderCompareView(b, p, ev) {
    var modeBar =
      '<div class="mb-mode-bar">' +
        COMPARE_MODES.map(function (m) {
          return '<button type="button" class="mb-mode-btn' + (b.compareMode === m.key ? " active" : "") + '" data-mb-action="set-compare-mode" data-mode="' + engine.esc(m.key) + '">' + engine.esc(m.label) + "</button>";
        }).join("") +
      "</div>";

    var pA = b.presets[String(b.compareA)];
    var pB = b.presets[String(b.compareB)];
    var pOptsA = [1, 2, 3].map(function (i) { return '<option value="' + i + '"' + (b.compareA === i ? " selected" : "") + ">P" + i + " · " + engine.esc(b.presets[String(i)].name) + "</option>"; }).join("");
    var pOptsB = [1, 2, 3].map(function (i) { return '<option value="' + i + '"' + (b.compareB === i ? " selected" : "") + ">P" + i + " · " + engine.esc(b.presets[String(i)].name) + "</option>"; }).join("");

    return (
      modals.renderLimitBanner(ev) +
      '<div class="mb-section-card">' + modeBar + renderCompareModeTable(b, p) + "</div>" +
      '<div class="mb-section-card">' +
        '<div class="mb-section-head"><h3>프리셋 비교 (A vs B)</h3><span class="meta-hint">장비·7스탯·어빌·부가옵션·펫·버프가 다른 두 세팅을 나란히 비교합니다.</span></div>' +
        '<div class="mb-filter-bar">' +
          '<label><span>기준 세팅 A</span><select class="mb-select" data-mb-rank="compareA">' + pOptsA + "</select></label>" +
          '<label><span>비교 세팅 B</span><select class="mb-select" data-mb-rank="compareB">' + pOptsB + "</select></label>" +
        "</div>" +
        renderPresetComparisonTable(pA, pB, "A", "B") +
      "</div>"
    );
  }

  function renderPresetComparisonTable(pA, pB, labelA, labelB) {
    var evA = engine.evaluateBuild(engine.clone(pA));
    var evB = engine.evaluateBuild(engine.clone(pB));
    var rawPctAB = evA.damage.rawTotalSkillDmg > 0 ? ((evB.damage.rawTotalSkillDmg - evA.damage.rawTotalSkillDmg) / evA.damage.rawTotalSkillDmg) * 100 : 0;
    var diffMetrics = [
      { label: "총 계수", a: engine.fmtNum(evA.totals.totalCoeff), b: engine.fmtNum(evB.totals.totalCoeff), d: engine.fmtSigned(evB.totals.totalCoeff - evA.totals.totalCoeff) },
      { label: "캡 전 1스킬 총딜", a: engine.fmtNum(evA.damage.rawTotalSkillDmg), b: engine.fmtNum(evB.damage.rawTotalSkillDmg), d: engine.fmtSigned(rawPctAB, "%") },
      { label: "캡 적용 1스킬 총딜", a: engine.fmtNum(evA.damage.totalSkillDmg), b: engine.fmtNum(evB.damage.totalSkillDmg), d: engine.fmtSigned(evB.damage.totalSkillDmg - evA.damage.totalSkillDmg) },
      { label: "최종 명중", a: engine.fmtNum(evA.totals.acc), b: engine.fmtNum(evB.totals.acc), d: engine.fmtSigned(evB.totals.acc - evA.totals.acc) },
      { label: "최종 크리티컬", a: engine.fmtNum(evA.totals.crit), b: engine.fmtNum(evB.totals.crit), d: engine.fmtSigned(evB.totals.crit - evA.totals.crit) },
      { label: "최종 DEX / AGI", a: engine.fmtNum(evA.effStats.DEX) + " / " + engine.fmtNum(evA.effStats.AGI), b: engine.fmtNum(evB.effStats.DEX) + " / " + engine.fmtNum(evB.effStats.AGI), d: engine.fmtSigned(evB.effStats.DEX - evA.effStats.DEX) + " / " + engine.fmtSigned(evB.effStats.AGI - evA.effStats.AGI) },
      { label: "물방 / 마방", a: engine.fmtNum(evA.totals.def) + " / " + engine.fmtNum(evA.totals.mr), b: engine.fmtNum(evB.totals.def) + " / " + engine.fmtNum(evB.totals.mr), d: engine.fmtSigned(evB.totals.def - evA.totals.def) + " / " + engine.fmtSigned(evB.totals.mr - evA.totals.mr) },
      { label: "피해저항 / 속성", a: engine.fmtNum(evA.totals.dmgResPct) + "% / " + engine.fmtNum(evA.totals.element), b: engine.fmtNum(evB.totals.dmgResPct) + "% / " + engine.fmtNum(evB.totals.element), d: engine.fmtSigned(evB.totals.dmgResPct - evA.totals.dmgResPct, "%") + " / " + engine.fmtSigned(evB.totals.element - evA.totals.element) }
    ].map(function (m) {
      var cls = String(m.d).startsWith("+") ? "is-pos" : (String(m.d).startsWith("-") ? "is-neg" : "");
      return "<tr><td><strong>" + m.label + "</strong></td><td>" + m.a + "</td><td>" + m.b + '</td><td class="' + cls + '"><strong>' + m.d + "</strong></td></tr>";
    }).join("");

    return '<div class="mb-table-wrap"><table class="mb-table"><thead><tr><th>항목</th><th>' +
      engine.esc(labelA + " · " + pA.name) + "</th><th>" + engine.esc(labelB + " · " + pB.name) +
      "</th><th>변화 (B - A)</th></tr></thead><tbody>" + diffMetrics + "</tbody></table></div>";
  }

  function showSharedComparison(preset) {
    sharedComparison = { profile: global.TWState.getActiveProfile(), preset: preset };
    render();
    var heading = $("mbSharedComparison");
    if (heading) {
      heading.focus();
      scrollToSideAccordion("mbSharedComparison");
    }
  }

  function renderBuildViewModes(active) {
    return '<div class="mb-view-toolbar"><div class="mb-view-segments" role="group" aria-label="내 캐릭터 보기 모드">' +
      [["simple", "간편 모드"], ["expert", "전문가 모드"]].map(function (mode) {
        return '<button type="button" data-mb-view-mode="' + engine.esc(mode[0]) + '" aria-pressed="' +
          (mode[0] === active) + '">' + engine.esc(mode[1]) + '</button>';
      }).join("") + '</div>' +
      (global.TWBuildShare ? '<button type="button" class="btn btn-sm" data-mb-share>세팅 공유 · 불러오기</button>' : "") + '</div>';
  }

  function simpleCard(id, title, content) {
    return '<section class="mb-simple-card" aria-labelledby="' + engine.esc(id) + '">' +
      '<h3 id="' + engine.esc(id) + '">' + engine.esc(title) + '</h3>' + content + '</section>';
  }

  function simpleOption(value, label, selected) {
    return '<option value="' + engine.esc(value) + '"' + (selected ? ' selected' : '') + '>' + engine.esc(label) + '</option>';
  }

  function renderSimpleGear(p) {
    var fields = CORE_SLOTS.concat(["투구"]).map(function (sk) {
      var current = p.slots[sk];
      var items = engine.getItemsForSlot(sk, p, true);
      var missing = current.itemId && !items.some(function (item) { return item.id === current.itemId; });
      var options = simpleOption("", "장착 안 함", !current.itemId);
      if (missing) {
        var equipped = engine.getItemById(current.itemId);
        options += simpleOption(current.itemId, (equipped ? equipped.name : current.itemId) + " (현재 장비)", true);
      }
      options += items.map(function (item) {
        return simpleOption(item.id, item.name, current.itemId === item.id);
      }).join("");
      return '<label>' + engine.esc(sk) + '<select class="mb-select" data-mb-quick-slot="' + engine.esc(sk) + '">' + options + '</select></label>';
    }).join("");
    return '<div class="mb-simple-tier"><label>장비 세트 (핵심 부위 포함 8부위)' +
      '<select class="mb-select" data-mb-quick-tier>' + simpleOption("", "티어를 선택하세요", true) +
      QUICK_TIERS.map(function (tier) { return simpleOption(tier, tier, false); }).join("") +
      '</select></label><button type="button" class="btn btn-primary" data-mb-simple-action="equip-tier" disabled>현재 장비에 적용</button></div>' +
      '<div class="mb-simple-fields">' + fields + '</div><p class="meta-hint">장비를 바꿔도 어빌리티와 부가옵션은 유지됩니다.</p>';
  }

  function renderSimpleMetrics(p, ev) {
    var totals = [["최종 명중", ev.totals.acc], ["최종 크리", ev.totals.crit], ["총 계수", ev.totals.totalCoeff]];
    return '<dl class="mb-simple-metrics">' + totals.map(function (metric) {
      return '<div><dt>' + engine.esc(metric[0]) + '</dt><dd>' + engine.esc(engine.fmtNum(metric[1])) + '</dd></div>';
    }).join("") + '</dl><div class="mb-simple-fields">' +
      '<label>에타 Lv<input class="text-input" type="number" min="0" max="100" data-mb-field="etaLevel" value="' + engine.esc(p.etaLevel) + '"></label>' +
      '<label>추가 명중<input class="text-input" type="number" step="any" data-mb-inner="extraAcc" value="' + engine.esc(p.inner.extraAcc) + '"></label>' +
      '<label>추가 크리<input class="text-input" type="number" step="any" data-mb-inner="extraCrit" value="' + engine.esc(p.inner.extraCrit) + '"></label></div>';
  }

  function renderSimpleEntry(p, ev, monster, profile) {
    var checks = engine.evaluateMonsterChecks(ev, p, monster);
    var entry = checks.entry.eligibility;
    var deadline = global.TWBurningExpiry && global.TWBurningExpiry.getDeadline(profile);
    var gaps = [["명중", checks.acc], ["크리", checks.crit], ["관통", checks.pierce]];
    return '<div class="mb-simple-badges"><strong class="mb-simple-status" data-entry-status="' + engine.esc(entry.status) + '">' +
      engine.esc(entry.badge) + '</strong>' + (deadline ? '<span class="mb-simple-status mb-simple-burning">버닝 · ' +
      engine.esc(deadline.label) + '</span>' : '') + '</div>' +
      (entry.reason ? '<p class="meta-hint">' + engine.esc(entry.reason) + '</p>' : '') +
      '<dl class="mb-simple-metrics">' + gaps.map(function (metric) {
        var check = metric[1];
        var recommendedOnly = check.min === null && check.rec !== null;
        var gap = recommendedOnly ? check.val - check.rec : check.gap;
        var met = recommendedOnly ? "권장 기준 충족" : "최소 기준 충족";
        var label = gap === null ? "기준 미확인" : gap < 0 ? engine.fmtNum(Math.ceil(-gap)) + " 부족" : met;
        return '<div><dt>' + engine.esc(metric[0]) + '</dt><dd>' + engine.esc(label) + '</dd></div>';
      }).join("") + '</dl>';
  }

  function renderSimpleRecommendations(p) {
    var sk = _ui.simpleRecSlot;
    _ui.simpleRecs = recommend.getSlotRecommendations(p, sk, { equipmentOnly: true });
    return '<label class="mb-simple-recommend-slot">추천 부위<select class="mb-select" data-mb-simple-rec-slot>' +
      engine.SLOTS.map(function (key) { return simpleOption(key, key, sk === key); }).join("") +
      '</select></label>' + (_ui.simpleRecs.length ? '<ol class="mb-simple-recs">' + _ui.simpleRecs.map(function (rec) {
        return '<li><div><strong>' + engine.esc(rec.title) + '</strong><small>' + engine.esc(rec.role) +
          ' · 명중 ' + engine.esc(engine.fmtSigned(rec.deltaAcc)) + ' · 크리 ' +
          engine.esc(engine.fmtSigned(rec.deltaCrit)) + ' · 계수 ' + engine.esc(engine.fmtSigned(rec.deltaCoeff)) +
          '</small></div><button type="button" class="btn btn-sm btn-soft" data-mb-simple-action="tryon" data-rec-id="' +
          engine.esc(rec.id) + '">대보기</button></li>';
      }).join("") + '</ol>' : '<p class="meta-hint">이 부위에 표시할 장비 추천이 없습니다.</p>') +
      '<button type="button" class="btn btn-sm" data-mb-simple-action="edit">세부 수치 편집 → 전문가 모드</button>';
  }

  function renderSimpleView(p, ev, profile) {
    var identity = buildIdentityOptions(p, engine.getDmgData());
    var monster = engine.resolveSelectedMonster(p);
    return '<div class="mb-simple-grid">' +
      simpleCard("mbSimpleIdentity", "캐릭터 · 공격 계열", '<div class="mb-simple-fields">' +
        '<label>캐릭터<select class="mb-select" aria-describedby="mbSimpleIdentityNote" data-mb-field="character">' + identity.characters + '</select></label>' +
        '<label>공격 계열<select class="mb-select" aria-describedby="mbSimpleIdentityNote" data-mb-field="calcType">' + identity.types + '</select></label></div>' +
        '<p class="meta-hint" id="mbSimpleIdentityNote">캐릭터·계열 변경 시 비호환 무기·스킬이 직업 규칙에 맞게 자동 조정됩니다</p>') +
      simpleCard("mbSimpleGear", "현재 장비 빠른 선택", renderSimpleGear(p)) +
      simpleCard("mbSimpleMetrics", "핵심 스펙과 보정", renderSimpleMetrics(p, ev)) +
      simpleCard("mbSimpleTarget", "목표 던전", '<div class="mb-target-picker">' + targetPicker(monster) +
        (global.TWBossCombatLog ? global.TWBossCombatLog.button(monster) : "") + '</div>') +
      simpleCard("mbSimpleEntry", "입장 판정과 부족 스펙", renderSimpleEntry(p, ev, monster, profile)) +
      simpleCard("mbSimpleRecommendations", "추천 장비 TOP 3", renderSimpleRecommendations(p)) + '</div>';
  }

  function getQuickTierItem(sk, preset, tier) {
    // The job-filtered list ranks TWCharRules style preferences first.
    return engine.getItemsForSlot(sk, preset, true).filter(function (item) {
      return item.tier === tier && !engine.isEventLikeItem(item) && String(item.name || "").indexOf("改-") !== 0;
    })[0];
  }

  function applyItemKeepingExtensions(slot, item, typeCfg, mode, useSelectedEnchant) {
    var equip = Object.create(item);
    if (useSelectedEnchant) equip.defaultEnchantMode = "";
    equip.defaultAbilities = null;
    equip.defaultOptions = null;
    slot.enabled = true;
    engine.applyItemToBuildSlot(slot, equip, typeCfg, mode);
  }

  function saveQuickGear(b, p, slots) {
    if (slots.indexOf("무기") >= 0) engine.updateWeaponAddForPreview(p);
    engine.saveBuildState(b, { preserveBuild: true });
    render();
  }

  function applyQuickTier(tier) {
    if (QUICK_TIERS.indexOf(tier) < 0) return;
    var b = engine.getBuildState();
    var p = b.presets[String(b.activePreset)];
    var typeCfg = engine.evaluateBuild(engine.clone(p)).typeCfg;
    var slots = CORE_SLOTS.concat(SET_SLOTS);
    var updated = slots.filter(function (sk) {
      var picked = getQuickTierItem(sk, p, tier);
      if (!picked) return false;
      applyItemKeepingExtensions(p.slots[sk], picked, typeCfg, "primary_max", true);
      return true;
    });
    if (updated.length) saveQuickGear(b, p, updated);
    ctx.callbacks.onToast(tier + " " + updated.length + "/" + slots.length + "부위를 현재 장비에 적용했습니다.", updated.length === slots.length ? "success" : "warn");
  }

  function applyQuickSlot(sk, id) {
    if (CORE_SLOTS.indexOf(sk) < 0 && sk !== "투구") return;
    var b = engine.getBuildState();
    var p = b.presets[String(b.activePreset)];
    var slot = p.slots[sk];
    if (slot.itemId === id && slot.enabled !== false) return;
    var picked = engine.getItemsForSlot(sk, p, true).filter(function (item) { return item.id === id; })[0];
    if (id && !picked) return;
    if (picked) {
      var typeCfg = engine.evaluateBuild(engine.clone(p)).typeCfg;
      applyItemKeepingExtensions(slot, picked, typeCfg, slot.enchantMode === "custom" ? "primary_max" : slot.enchantMode);
    } else {
      clearItemKeepingExtensions(p, sk);
    }
    saveQuickGear(b, p, [sk]);
  }

  function clearItemKeepingExtensions(p, sk) {
    var old = p.slots[sk];
    var blank = global.TWState.createDefaultBuildPreset(p.name, p.character, p.calcType).slots[sk];
    blank.abilities = old.abilities;
    blank.options = old.options;
    blank.optionId = old.optionId;
    blank.optionVal = old.optionVal;
    p.slots[sk] = blank;
  }

  function adjustSimpleIdentity(b, previousIdentity, types) {
    Object.keys(b.presets).forEach(function (key) {
      var preset = b.presets[key];
      var previous = previousIdentity[key];
      preset.stats = previous.stats;
      if (preset.character === previous.character && preset.calcType === previous.calcType) return;
      var typeCfg = types.filter(function (type) { return type.id === preset.calcType; })[0];
      var incompatible = engine.getIncompatibleSlots(preset, preset.character);
      incompatible.forEach(function (entry) {
        var oldItem = engine.getItemById(entry.itemId);
        var replacement = oldItem && getQuickTierItem(entry.slot, preset, oldItem.tier);
        if (replacement && typeCfg) {
          applyItemKeepingExtensions(preset.slots[entry.slot], replacement, typeCfg, "primary_max", true);
        } else {
          clearItemKeepingExtensions(preset, entry.slot);
        }
      });
      if (incompatible.some(function (entry) { return entry.slot === "무기"; })) engine.updateWeaponAddForPreview(preset);
    });
  }

  function handleSimpleAction(button, host) {
    var action = button.dataset.mbSimpleAction;
    if (action === "equip-tier") {
      applyQuickTier(host.querySelector("[data-mb-quick-tier]").value);
    } else if (action === "edit") {
      _ui.slotDrawer.open = false;
      setWorkspaceTab("stats");
    } else if (action === "tryon") {
      var picked = _ui.simpleRecs.filter(function (rec) { return rec.id === button.dataset.recId; })[0];
      if (!picked) return;
      var sk = _ui.simpleRecSlot;
      setToBeSlot(sk, picked.virtualPreset.slots[sk], picked.costEok);
      _ui.slotDrawer = { open: true, mode: "tobe", slot: sk };
      setWorkspaceTab("loadout", { expert: true });
    }
  }

  function render() {
    var host = $("buildWorkspace");
    if (!host) return;
    var prevMain = host.querySelector(".mb-main-col");
    var prevMainScroll = prevMain ? prevMain.scrollTop : 0;
    var prevDrawer = host.querySelector(".mb-side-drawer-body");
    var prevDrawerScroll = prevDrawer ? (prevDrawer.scrollTop || 0) : 0;
    var prevSlotDrawer = $("mbSlotDrawer");
    var prevSlotScroll = prevSlotDrawer ? (prevSlotDrawer.scrollTop || 0) : 0;
    var prevSpecBody = $("mbSpecModalBody");
    var prevSpecScroll = prevSpecBody ? (prevSpecBody.scrollTop || 0) : 0;
    var profile = global.TWState.getActiveProfile();
    var b = engine.clone(profile.build || engine.getBuildState());
    var p = b.presets[String(b.activePreset)];
    var mode = global.TWState.getBuildViewMode();
    var modeBar = renderBuildViewModes(mode);
    if (sharedComparison && sharedComparison.profile !== profile) sharedComparison = null;
    if (sharedComparison) {
      modeBar += '<section class="mb-section-card tw-shared-comparison" aria-labelledby="mbSharedComparison">' +
        '<div class="tw-phase4-heading"><h3 id="mbSharedComparison" tabindex="-1">내 P1과 공유 세팅 비교</h3>' +
        '<button type="button" class="btn btn-sm" data-mb-close-shared>비교 닫기</button></div>' +
        '<p class="meta-hint">가상 P3는 공유에 포함된 장비·스탯·내실로 계산합니다.</p>' +
        renderPresetComparisonTable(b.presets["1"], sharedComparison.preset, "내 P1", "가상 P3") + '</section>';
    }
    renderSubTabs(b.activeSubTab);
    if (mode === "simple") {
      syncDrawerBodyLock();
      host.innerHTML = modeBar + renderSimpleView(p, engine.evaluateBuild(p), profile);
      return;
    }
    if (_ui.tobe.expiryOwner && _ui.tobe.expiryOwner !== global.TWState.getActiveProfile()) {
      _ui.tobe = { slots: {}, costBySlot: {} };
      syncTryOnMirror(p);
    }
    var baseEv = engine.evaluateBuild(p);
    var tobePreset = buildToBePreset(p);
    var isTryOn = Boolean(tobePreset);
    var displayEv = isTryOn ? engine.evaluateBuild(tobePreset) : baseEv;
    var diffObj = isTryOn ? engine.computeTryOnDiff(baseEv, displayEv, p.etaLevel, tobePreset.etaLevel, p.hudMode) : null;
    syncDrawerBodyLock();
    var mainHtml = modeBar + renderPresetBar(b, p) + (b.activeSubTab === "compare"
      ? (
          '<div id="mbStickyHudSlot">' + renderStickyHud(baseEv, displayEv, p, isTryOn, diffObj) + "</div>" +
          renderCompareView(b, p, baseEv)
        )
      : renderLoadoutView(b, p, baseEv, displayEv, isTryOn, diffObj));
    host.innerHTML =
      mainHtml +
      renderMobileTryOnBar(isTryOn, diffObj) +
      modals.renderDopingModal(p, displayEv) +
      modals.renderBreakdownModal(p, displayEv) +
      modals.renderSpecModal(p, displayEv) +
      modals.renderPresetTryOnModal(p) +
      modals.renderExtPickerModal(p, _ui.slotDrawer.mode === "tobe" ? (tobePreset || p) : p);
    var nextMain = host.querySelector(".mb-main-col");
    if (nextMain && prevMainScroll > 0) nextMain.scrollTop = prevMainScroll;
    var nextDrawer = host.querySelector(".mb-side-drawer-body");
    if (nextDrawer && prevDrawerScroll > 0) nextDrawer.scrollTop = prevDrawerScroll;
    var nextSlotDrawer = $("mbSlotDrawer");
    if (nextSlotDrawer && prevSlotScroll > 0) nextSlotDrawer.scrollTop = prevSlotScroll;
    var nextSpecBody = $("mbSpecModalBody");
    if (nextSpecBody && prevSpecScroll > 0) nextSpecBody.scrollTop = prevSpecScroll;
  }

  function applyPresetToBe(p, typeCfg) {
    var picker = _ui.presetTryOnModal;
    var slots = picker.includeCore ? CORE_SLOTS.concat(SET_SLOTS) : SET_SLOTS;
    var applied = 0;
    slots.forEach(function (sk) {
      var picked = getQuickTierItem(sk, p, picker.tier);
      if (!picked) return;
      var sObj = engine.clone(p.slots[sk]);
      sObj.enabled = true;
      if (!picker.keepExt) {
        sObj.abilities = [{ id: "", addIdx: -1, addVal: 0 }, { id: "", addIdx: -1, addVal: 0 }];
        sObj.options = [{ id: "", val: 0 }, { id: "", val: 0 }, { id: "", val: 0 }];
        sObj.optionId = "";
        sObj.optionVal = 0;
      }
      applyItemKeepingExtensions(sObj, picked, typeCfg, picker.enchantMode, true);
      setToBeSlot(sk, sObj, recommend.estimateItemCostEok(sk, picked, sObj.enchantMode));
      applied++;
    });
    closePicker("preset-tryon");
    ctx.callbacks.onToast(picker.tier + " " + applied + "/" + slots.length + "부위를 TO-BE에 대봤습니다.", applied === slots.length ? "success" : "warn");
  }

  function closePicker(kind) {
    var isExt = kind === "ext-picker";
    var picker = isExt ? _ui.extPickerModal : _ui.presetTryOnModal;
    picker.open = false;
    render();
    var selector = isExt
      ? '#mbSlotDrawer [data-mb-action="open-ext-picker"][data-picker-kind="' + picker.kind + '"][data-idx="' + picker.index + '"]'
      : '[data-mb-action="open-preset-tryon"]';
    var trigger = $("buildWorkspace").querySelector(selector);
    if (trigger) trigger.focus();
  }

  function refreshExtPickerList(p) {
    var list = $("mbExtPickerList");
    if (!_ui.extPickerModal.open || !list) return;
    if (!p) {
      var b = engine.getBuildState();
      p = b.presets[String(b.activePreset)];
    }
    var edit = _ui.slotDrawer.mode === "tobe" ? buildToBePreset(p) || p : p;
    list.innerHTML = modals.renderExtPickerList(edit);
    list.scrollTop = 0;
  }

  function setPickerChip(btn) {
    var fields = [
      ["mbPtTier", "tier"], ["mbPtScope", "includeCore"], ["mbPtEnch", "enchantMode"],
      ["mbExtGroup", "group"], ["mbExtGrade", "grade"], ["mbExtEffect", "effect"]
    ];
    for (var i = 0; i < fields.length; i++) {
      var value = btn.dataset[fields[i][0]];
      if (!value) continue;
      var picker = i < 3 ? _ui.presetTryOnModal : _ui.extPickerModal;
      if (!picker.open) return;
      picker[fields[i][1]] = i === 1 ? value === "full" : value;
      if (btn.parentNode) {
        Array.prototype.forEach.call(btn.parentNode.querySelectorAll("button"), function (chip) {
          chip.setAttribute("aria-pressed", String(chip === btn));
        });
      }
      if (i >= 3) refreshExtPickerList();
      return;
    }
  }

  function updateDrawerExt(b, p, kind, sk, index, picked) {
    var isAbility = kind === "ability";
    if ((!isAbility && kind !== "option") || !_ui.slotDrawer.open || _ui.slotDrawer.slot !== sk || !p.slots[sk] ||
        (isAbility ? [0, 1] : [0, 1, 2]).indexOf(index) < 0) return false;
    var tobe = _ui.slotDrawer.mode === "tobe";
    var slot = tobe ? engine.clone(_ui.tobe.slots[sk] || p.slots[sk]) : p.slots[sk];
    if (isAbility) {
      slot.abilities[index] = { id: picked ? picked.id : "", addIdx: -1, addVal: 0 };
    } else {
      var options = engine.getSlotOptions(slot);
      options[index] = { id: picked ? picked.id : "", val: picked ? engine.parseOptionMeta(picked).max : 0 };
      slot.optionId = options[0].id;
      slot.optionVal = options[0].val;
    }
    if (tobe) setToBeSlot(sk, slot, _ui.tobe.costBySlot[sk]);
    else engine.saveBuildState(b);
    return true;
  }

  function bindEvents() {
    if (!_tabsBound && $("buildSubTabs")) {
      _tabsBound = true;
      $("buildSubTabs").addEventListener("click", function (e) {
        var btn = e.target.closest("[data-build-subtab]");
        if (!btn) return;
        setActiveSubTab(btn.dataset.buildSubtab);
      });
    }
    if (_bound || !$("buildWorkspace")) return;
    _bound = true;

    bindTargetPicker($("buildWorkspace"), function (id) {
      engine.selectTargetMonster(id, false, { preserveBuild: global.TWState.getBuildViewMode() === "simple" });
    });
    $("buildWorkspace").addEventListener("error", function (e) {
      if (e.target && e.target.tagName === "IMG" && e.target.parentElement) {
        e.target.parentElement.classList.add("is-fb");
      }
    }, true);

    $("buildWorkspace").addEventListener("click", function (e) {
      if (e.target.closest("[data-mb-share]") && global.TWBuildShare) {
        global.TWBuildShare.open();
        return;
      }
      if (e.target.closest("[data-mb-close-shared]")) {
        sharedComparison = null;
        render();
        var shareButton = $("buildWorkspace").querySelector("[data-mb-share]");
        if (shareButton) shareButton.focus();
        return;
      }
      var mode = e.target.closest("[data-mb-view-mode]");
      if (mode) {
        var next = mode.dataset.mbViewMode;
        if (next !== global.TWState.getBuildViewMode() && global.TWState.setBuildViewMode(next)) {
          render();
          var activeMode = $("buildWorkspace").querySelector('[data-mb-view-mode][aria-pressed="true"]');
          if (activeMode) activeMode.focus();
        }
        return;
      }
      var simpleAction = e.target.closest("[data-mb-simple-action]");
      if (simpleAction) {
        handleSimpleAction(simpleAction, $("buildWorkspace"));
        return;
      }
      if (e.target.closest("[data-burning-preview]")) {
        previewBurningExpiry();
        return;
      }
      var burningRoute = e.target.closest("[data-burning-route]");
      if (burningRoute && global.TWNav) {
        global.TWNav.triggerRouteById(burningRoute.getAttribute("data-burning-route"));
        return;
      }
      var burningRecipe = e.target.closest("[data-burning-recipe]");
      if (burningRecipe && global.TWItemEncyclopedia) {
        global.TWItemEncyclopedia.openRecipe(burningRecipe.getAttribute("data-burning-recipe"));
        return;
      }
      if (e.target && e.target.dataset && e.target.dataset.mbModalClose) {
        var mKind = e.target.dataset.mbModalClose;
        if (mKind === "doping") { _ui.dopingModal.open = false; render(); }
        else if (mKind === "breakdown") { _ui.breakdownModal.open = false; render(); }
        else if (mKind === "spec") { closeSpecModal(); }
        else if (mKind === "ext-picker" || mKind === "preset-tryon") { closePicker(mKind); }
        return;
      }
      var pickerChip = e.target.closest("[data-mb-pt-tier], [data-mb-pt-scope], [data-mb-pt-ench], [data-mb-ext-group], [data-mb-ext-grade], [data-mb-ext-effect]");
      if (pickerChip) { setPickerChip(pickerChip); return; }
      var specTrigBtn = e.target.closest("[data-spec-modal-tab]");
      if (specTrigBtn) {
        openSpecModal(specTrigBtn.dataset.specModalTab || "pet_inner");
        return;
      }
      var sTabBtn = e.target.closest("[data-mb-spec-tab]");
      if (sTabBtn) {
        _ui.specModal.tab = sTabBtn.dataset.mbSpecTab || "pet_inner";
        render();
        return;
      }
      var dTabBtn = e.target.closest("[data-mb-doping-tab]");
      if (dTabBtn) {
        _ui.dopingModal.tab = dTabBtn.dataset.mbDopingTab || "hit";
        render();
        return;
      }
      var bdTabBtn = e.target.closest("[data-mb-bd-tab]");
      if (bdTabBtn) {
        _ui.breakdownModal.tab = bdTabBtn.dataset.mbBdTab || "hit";
        render();
        return;
      }
      var presetBtn = e.target.closest("[data-mb-doping-preset]");
      if (presetBtn) {
        var bP = engine.getBuildState();
        var pP = bP.presets[String(bP.activePreset)];
        var msg = engine.applyDopingPreset(pP, presetBtn.dataset.mbDopingPreset);
        engine.saveBuildState(bP);
        render();
        if (msg) ctx.callbacks.onToast(msg, "success");
        return;
      }
      var groundFilter = e.target.closest("[data-mb-ground-filter]");
      if (groundFilter) {
        _ui.groundHitFilter = groundFilter.dataset.mbGroundFilter;
        var groundInput = $("mbGroundHitSearch"), groundWrap = $("mbGroundHitTable"), groundState = engine.getBuildState();
        if (groundWrap) groundWrap.innerHTML = modals.renderGroundHitTable(engine.evaluateBuild(groundState.presets[String(groundState.activePreset)]), groundInput ? groundInput.value : "", _ui.groundHitFilter);
        return;
      }
      var topSubTabBtn = e.target.closest("[data-build-subtab]");
      if (topSubTabBtn) {
        setActiveSubTab(topSubTabBtn.dataset.buildSubtab);
        return;
      }
      var btn = e.target.closest("[data-mb-action]");
      if (!btn) return;
      var action = btn.dataset.mbAction;
      var b = engine.getBuildState();
      var pKey = String(b.activePreset);
      var p = b.presets[pKey];
      var d = engine.getDmgData();
      var types = Array.isArray(d.calcTypes) ? d.calcTypes : [];
      var typeCfg = types.find(function (t) { return t.id === p.calcType; }) || types[0];

      if (action === "apply-default-stats") {
        if (typeof global.TWState.createDefaultStatsForType === "function") p.stats = global.TWState.createDefaultStatsForType(p.calcType);
        else { var km = engine.evaluateBuild(p).keyMap; p.stats[km.pChar] = 310; p.stats[km.sChar] = 200; }
        engine.saveBuildState(b);
        render();
      } else if (action === "toggle-side-drawer") {
        setSideDrawerOpen(!_ui.sideDrawerOpen);
      } else if (action === "close-side-drawer") {
        setSideDrawerOpen(false);
      } else if (action === "close-spec-modal") {
        closeSpecModal();
      } else if (action === "switch-spec-to-doping") {
        _ui.specModal.open = false;
        syncDrawerBodyLock();
        openDopingModal("hit");
      } else if (action === "open-slot-drawer") {
        openSlotDrawer(btn.dataset.drawerMode || "tobe", btn.dataset.slot || _ui.selectedSlot);
      } else if (action === "close-slot-drawer") {
        closeSlotDrawer();
      } else if (action === "switch-slot-drawer-mode") {
        _ui.slotDrawer.mode = btn.dataset.drawerMode === "asis" ? "asis" : "tobe";
        render();
      } else if (action === "open-preset-tryon") {
        _ui.presetTryOnModal.open = true;
        render();
        var presetClose = $("buildWorkspace").querySelector('#mbPresetTryOnModal button');
        if (presetClose) presetClose.focus();
      } else if (action === "apply-preset-tryon" && _ui.presetTryOnModal.open) {
        applyPresetToBe(p, typeCfg);
      } else if (action === "open-ext-picker" && _ui.slotDrawer.open && btn.dataset.slot === _ui.slotDrawer.slot) {
        _ui.extPickerModal = {
          open: true, kind: btn.dataset.pickerKind, slot: btn.dataset.slot, index: Number(btn.dataset.idx),
          q: "", group: "전체", grade: "전체", effect: "전체"
        };
        render();
        var pickerSearch = $("mbExtPickerSearch");
        if (pickerSearch) pickerSearch.focus();
      } else if (action === "pick-ext-item" && _ui.extPickerModal.open) {
        var picker = _ui.extPickerModal;
        var pickerPreset = _ui.slotDrawer.mode === "tobe" ? buildToBePreset(p) || p : p;
        var pickedExt = modals.getExtPickerChoices(pickerPreset).find(function (it) { return it.id === btn.dataset.pickerId; });
        if (pickedExt && updateDrawerExt(b, p, picker.kind, picker.slot, picker.index, pickedExt)) closePicker("ext-picker");
      } else if (action === "clear-slot-ext") {
        if (updateDrawerExt(b, p, btn.dataset.pickerKind, btn.dataset.slot, Number(btn.dataset.idx), null)) render();
      } else if (action === "reset-tobe") {
        resetToBe();
        ctx.callbacks.onToast("TO-BE 변경안을 모두 원복했습니다.", "warn");
      } else if (action === "reset-tobe-slot") {
        resetToBe(btn.dataset.slot || _ui.slotDrawer.slot);
        ctx.callbacks.onToast((btn.dataset.slot || _ui.slotDrawer.slot) + " 변경안을 원복했습니다.", "warn");
      } else if (action === "commit-tobe") {
        commitToBe();
      } else if (action === "quick-tobe-best") {
        var bestOrder = ["무기", "손목", "투구", "갑옷"];
        var foundBest = null;
        var foundSk = "무기";
        for (var bi = 0; bi < bestOrder.length; bi++) {
          var candRecs = recommend.getSlotRecommendations(p, bestOrder[bi]);
          if (candRecs && candRecs[0] && candRecs[0].virtualPreset) {
            if (!foundBest || candRecs[0].score > foundBest.score) {
              foundBest = candRecs[0];
              foundSk = bestOrder[bi];
            }
          }
        }
        if (foundBest) {
          setToBeSlot(foundSk, foundBest.virtualPreset.slots[foundSk], foundBest.costEok);
          openSlotDrawer("tobe", foundSk);
          ctx.callbacks.onToast(foundSk + " 추천 1순위('" + foundBest.title + "')를 TO-BE에 담았습니다.", "success");
        } else {
          ctx.callbacks.onToast("추가 추천 업그레이드가 없습니다.", "warn");
        }
      } else if (action === "set-matrix-kind") {
        _ui.matrixFilter.kind = btn.dataset.matrixKind || "all";
        render();
      } else if (action === "select-matrix-monster") {
        var smId = btn.dataset.monsterId || "";
        _ui.breakdownModal.open = false;
        var chosenM = engine.selectTargetMonster(smId);
        if (chosenM) ctx.callbacks.onToast("'" + chosenM.name + "' 대상으로 전환했습니다.", "success");
      } else if (action === "open-target-guide") {
        var gid = btn.dataset.guideId || "";
        if (gid && typeof ctx.callbacks.onOpenBossGuide === "function") {
          ctx.callbacks.onOpenBossGuide(gid);
        }
      } else if (action === "jump-quest") {
        var qidJump = btn.dataset.questId || "";
        if (qidJump && typeof ctx.callbacks.onJumpToQuest === "function") {
          ctx.callbacks.onJumpToQuest(qidJump);
        }
      } else if (action === "open-doping") {
        var baseSnap = engine.evaluateBuild(p);
        var baseSnapD = engine.getActiveDamageObj(baseSnap, p);
        _ui.dopingModal.open = true;
        _ui.dopingModal.tab = btn.dataset.dopingTab || "hit";
        _ui.dopingModal.baseDmg = baseSnapD.totalSkillDmg;
        _ui.dopingModal.baseRawDmg = baseSnapD.rawTotalSkillDmg;
        _ui.dopingModal.baseAcc = baseSnap.totals.acc;
        _ui.dopingModal.baseCrit = baseSnap.totals.crit;
        render();
      } else if (action === "close-doping") {
        _ui.dopingModal.open = false;
        render();
      } else if (action === "open-breakdown") {
        _ui.breakdownModal.open = true;
        _ui.breakdownModal.tab = btn.dataset.bdTab || "hit";
        render();
      } else if (action === "close-breakdown") {
        _ui.breakdownModal.open = false;
        render();
      } else if (action === "open-calc-tab") {
        _ui.dopingModal.open = false;
        _ui.breakdownModal.open = false;
        if (typeof ctx.callbacks.onOpenCalcTab === "function") {
          ctx.callbacks.onOpenCalcTab(btn.dataset.calcTab || "farming");
        }
      } else if (action === "open-market-prices") {
        closeSlotDrawer();
        if (typeof ctx.callbacks.onOpenMarketPrices === "function") ctx.callbacks.onOpenMarketPrices();
      } else if (action === "set-equip-layout") {
        _ui.equipLayout = btn.dataset.layout === "list" ? "list" : "grid";
        render();
      } else if (action === "select-slot") {
        selectSlot(btn.dataset.slot);
      } else if (action === "toggle-under-highlight") {
        _ui.highlightUnderLimit = !_ui.highlightUnderLimit;
        render();
      } else if (action === "toggle-preview-mode") {
        _ui.previewMode = !_ui.previewMode;
        if (!_ui.previewMode && _ui.tryOn.active) cancelTryOn();
        else render();
      } else if (action === "apply-tryon") {
        commitTryOn();
      } else if (action === "cancel-tryon") {
        cancelTryOn();
      } else if (action === "tryon-rec") {
        var recId = btn.dataset.recId;
        var recList = Array.isArray(_ui.lastRecs) ? _ui.lastRecs : [];
        var picked = recList.find(function (r) { return r.id === recId; });
        if (picked && picked.virtualPreset) {
          startTryOn(
            btn.dataset.slot || _ui.selectedSlot,
            picked.virtualPreset,
            picked.title,
            "추정 ~" + picked.costEok + "억",
            { costEok: picked.costEok, itemId: picked.itemId || "", enchantMode: picked.enchantMode || "primary_max" }
          );
        }
      } else if (action === "quick-max-slot") {
        var qSk = btn.dataset.slot || _ui.selectedSlot;
        var useTobeQuick = _ui.slotDrawer.open && _ui.slotDrawer.mode === "tobe";
        var qSlot = useTobeQuick ? engine.clone(_ui.tobe.slots[qSk] || p.slots[qSk]) : p.slots[qSk];
        var qItem = qSlot && engine.getItemById(qSlot.itemId);
        if (qSlot && qItem) {
          if (useTobeQuick) {
            engine.applyItemToBuildSlot(qSlot, qItem, typeCfg, "primary_max");
            setToBeSlot(qSk, qSlot, global.TWMarket ? global.TWMarket.getUpgradeCostEok("primaryMax") : 0);
            render();
            ctx.callbacks.onToast(qSk + " 주스탯 한계작을 TO-BE에 담았습니다.", "success");
          } else {
            _ui.prevEvalSnap = engine.evaluateBuild(p);
            engine.applyItemToBuildSlot(qSlot, qItem, typeCfg, "primary_max");
            engine.saveBuildState(b);
            render();
            ctx.callbacks.onToast(qSk + " 주스탯 한계작 적용 완료", "success");
          }
        }
      } else if (action === "select-preset") {
        _ui.tobe = { slots: {}, costBySlot: {} };
        _ui.tryOn = { active: false, slot: "", label: "", costNote: "", costEok: 0, itemId: "", enchantMode: "primary_max", virtualPreset: null };
        b.activePreset = Number(btn.dataset.preset) || 1;
        engine.saveBuildState(b);
        var presetTarget = engine.resolveSelectedMonster(b.presets[String(b.activePreset)]);
        if (presetTarget && global.TWAdvisorChat) global.TWAdvisorChat.syncHudTarget(presetTarget.id);
        render();
      } else if (action === "set-compare-mode") {
        b.compareMode = btn.dataset.mode || "ability";
        engine.saveBuildState(b, { skipSync: true });
        render();
      } else if (action === "clone-to-p2") {
        var copyP2 = engine.clone(p);
        copyP2.name = "사냥 세팅";
        b.presets["2"] = copyP2;
        engine.saveBuildState(b, { skipSync: true });
        render();
        ctx.callbacks.onToast("보스 세팅(P1)을 P2(사냥 세팅)로 복사했습니다.", "success");
      } else if (action === "clone-to-p3") {
        var copy = engine.clone(p);
        copy.name = (p.name || "세팅") + " (비교)";
        b.presets["3"] = copy;
        b.compareA = b.activePreset;
        b.compareB = 3;
        engine.saveBuildState(b, { skipSync: true });
        render();
        ctx.callbacks.onToast("현재 세팅을 P3(비교용)로 복제했습니다.", "success");
      } else if (action === "push-hit") {
        engine.pushToHitCalc();
      } else if (action === "push-damage") {
        engine.pushToDamageCalc();
      } else if (action === "reset-preset") {
        if (typeof global.confirm === "function" && !global.confirm("현재 프리셋의 장비·스탯·도핑을 초기값으로 되돌릴까요?")) return;
        _ui.tobe = { slots: {}, costBySlot: {} };
        _ui.tryOn = { active: false, slot: "", label: "", costNote: "", costEok: 0, itemId: "", enchantMode: "primary_max", virtualPreset: null };
        var prof = global.TWState.getActiveProfile();
        b.presets[pKey] = global.TWState.createDefaultBuildPreset(p.name || ("세팅 " + pKey), prof.job);
        engine.saveBuildState(b);
        render();
        ctx.callbacks.onToast("현재 프리셋을 초기화했습니다.", "warn");
      } else if (action === "apply-pet-preset") {
        var pid = btn.dataset.petPreset;
        var pp = engine.PET_PRESETS.find(function (x) { return x.id === pid; });
        if (!pp) return;
        p.pet.presetId = pp.id;
        if (pp.skills) {
          engine.PET_SKILLS.forEach(function (ps) {
            p.pet.skills[ps.key] = pp.skills.indexOf(ps.key) >= 0;
          });
        }
        if (pp.stats) {
          p.pet.primaryStat = pp.stats.primaryStat;
          p.pet.acc = pp.stats.acc;
          p.pet.crit = pp.stats.crit;
          p.pet.dmgPct = pp.stats.dmgPct;
          p.pet.hp = pp.stats.hp;
        }
        engine.saveBuildState(b);
        render();
        ctx.callbacks.onToast("펫 프리셋 '" + pp.label + "' 적용 완료", "success");
      } else if (action === "apply-ability") {
        var abId = btn.dataset.abId;
        var addIdx = Number(btn.dataset.addIdx);
        var addVal = Number(btn.dataset.addVal) || 0;
        var sk = b.rankSlot;
        var sIdx = b.rankSlotIdx;
        p.slots[sk].enabled = true;
        if (!Array.isArray(p.slots[sk].abilities)) p.slots[sk].abilities = [{ id: "", addIdx: -1, addVal: 0 }, { id: "", addIdx: -1, addVal: 0 }];
        p.slots[sk].abilities[sIdx] = { id: abId, addIdx: Number.isFinite(addIdx) ? addIdx : -1, addVal: addVal };
        engine.saveBuildState(b);
        render();
        var ab = engine.getAbilityById(abId);
        ctx.callbacks.onToast(sk + " 슬롯 " + (sIdx + 1) + "에 '" + (ab ? ab.name : "어빌리티") + "' 장착 완료", "success");
      } else if (action === "apply-support-aquilus") {
        engine.applySupportAquilusSet();
      } else if (action === "fix-slot-mismatch") {
        var fixSk = btn.dataset.slot;
        var fixRecs = recommend.getSlotRecommendations(p, fixSk).filter(function (r) { return r.kind === "item" && r.itemId; });
        if (fixRecs.length > 0) {
          var fixItem = engine.getItemById(fixRecs[0].itemId);
          if (fixItem) {
            p.slots[fixSk].enabled = true;
            engine.applyItemToBuildSlot(p.slots[fixSk], fixItem, typeCfg, fixRecs[0].enchantMode || "primary_max");
            engine.saveBuildState(b);
            render();
            ctx.callbacks.onToast(fixSk + " 슬롯을 정석 장비 '" + fixItem.name + "'(으)로 교체했습니다.", "success");
          }
        } else {
          ctx.callbacks.onToast("추천 가능한 정석 장비를 찾지 못했습니다.", "warn");
        }
      } else if (action === "apply-all-enchant") {
        var batchMode = btn.dataset.enchMode;
        if (engine.ENCHANT_PRESET_KEYS.indexOf(batchMode) < 0) return;
        if (batchMode === "none" && typeof global.confirm === "function" && !global.confirm("현재 현장비(AS-IS) 10부위를 모두 떡작(노인챈트)으로 변경할까요?")) return;
        var appliedCount = 0;
        engine.SLOTS.forEach(function (skAll) {
          var sAll = p.slots[skAll];
          if (!sAll) return;
          sAll.enchantMode = batchMode;
          if (sAll.itemId) {
            var itAll = engine.getItemById(sAll.itemId);
            if (itAll) {
              engine.applyItemToBuildSlot(sAll, itAll, typeCfg, batchMode);
              appliedCount++;
            }
          }
        });
        b.compareEnchantMode = batchMode;
        engine.saveBuildState(b);
        render();
        var emMeta = engine.ENCHANT_MODES.find(function (x) { return x.key === batchMode; });
        ctx.callbacks.onToast("전체 장비 '" + (emMeta ? emMeta.label : batchMode) + "' 일괄 적용 (" + appliedCount + "부위)", "success");
      } else if (action === "apply-slot-enchant") {
        var slotEnchMode = btn.dataset.enchMode;
        var targetSk = b.rankSlot;
        var targetS = p.slots[targetSk];
        if (!targetS || !targetS.itemId || engine.ENCHANT_PRESET_KEYS.indexOf(slotEnchMode) < 0) return;
        var targetIt = engine.getItemById(targetS.itemId);
        if (!targetIt) return;
        engine.applyItemToBuildSlot(targetS, targetIt, typeCfg, slotEnchMode);
        engine.saveBuildState(b);
        render();
        var emOne = engine.ENCHANT_MODES.find(function (x) { return x.key === slotEnchMode; });
        ctx.callbacks.onToast(targetSk + " '" + (emOne ? emOne.label : slotEnchMode) + "' 적용 완료", "success");
      } else if (action === "apply-item") {
        var itObj = engine.getItemById(btn.dataset.itemId);
        if (!itObj) return;
        p.slots[b.rankSlot].enabled = true;
        engine.applyItemToBuildSlot(p.slots[b.rankSlot], itObj, typeCfg, b.compareEnchantMode || "primary_max");
        engine.saveBuildState(b);
        render();
        ctx.callbacks.onToast(b.rankSlot + "에 '" + itObj.name + "' 장착 완료", "success");
      } else if (action === "toggle-ingame-diag") {
        if (!p.ingameCheck || typeof p.ingameCheck !== "object") p.ingameCheck = { open: false, mr: 0, def: 0, acc: 0, eva: 0 };
        p.ingameCheck.open = !p.ingameCheck.open;
        engine.saveBuildState(b, { skipSync: true });
        render();
      } else if (action === "apply-acc-diff") {
        var dAcc = Math.round(Number(btn.dataset.diff) || 0);
        if (dAcc !== 0) {
          p.inner.extraAcc = (Number(p.inner.extraAcc) || 0) + dAcc;
          engine.saveBuildState(b);
          render();
          ctx.callbacks.onToast("기타 명중에 " + engine.fmtSigned(dAcc) + " 반영 완료 (인게임 명중 보정과 일치)", "success");
        }
      } else if (action === "apply-option") {
        var opObj = engine.getOptionById(btn.dataset.optionId);
        if (!opObj) return;
        var tgtOptIdx = [0, 1, 2].indexOf(Number(b.rankOptIdx)) >= 0 ? Number(b.rankOptIdx) : 0;
        var tgtSlot = p.slots[b.rankSlot];
        tgtSlot.enabled = true;
        var tgtArr = engine.getSlotOptions(tgtSlot);
        tgtArr[tgtOptIdx] = { id: opObj.id, val: Number(btn.dataset.optionVal) || engine.parseOptionMeta(opObj).max };
        tgtSlot.optionId = tgtArr[0].id;
        tgtSlot.optionVal = tgtArr[0].val;
        engine.saveBuildState(b);
        render();
        ctx.callbacks.onToast(b.rankSlot + " 부가옵션 " + (tgtOptIdx + 1) + "번 줄 교체 완료", "success");
      }
    });

    $("buildWorkspace").addEventListener("change", function (e) {
      var el = e.target;
      var simple = global.TWState.getBuildViewMode() === "simple";
      if (simple && el.hasAttribute("data-mb-quick-tier")) {
        $("buildWorkspace").querySelector('[data-mb-simple-action="equip-tier"]').disabled = QUICK_TIERS.indexOf(el.value) < 0;
        return;
      }
      if (simple && el.dataset.mbQuickSlot) {
        applyQuickSlot(el.dataset.mbQuickSlot, el.value);
        return;
      }
      if (simple && el.hasAttribute("data-mb-simple-rec-slot")) {
        if (engine.SLOTS.indexOf(el.value) >= 0) {
          _ui.simpleRecSlot = el.value;
          render();
          $("buildWorkspace").querySelector("[data-mb-simple-rec-slot]").focus();
        }
        return;
      }
      if (el.hasAttribute("data-burning-date") || el.hasAttribute("data-burning-slot")) {
        var expiry = global.TWState.getActiveProfile().burningExpiry || { date: "", replacements: {} };
        var burningSlot = el.getAttribute("data-burning-slot");
        if (burningSlot) expiry.replacements[burningSlot] = el.value;
        else expiry.date = el.value;
        global.TWState.saveBurningExpiry(expiry);
        render();
        var panel = $("burningExpiryPanel");
        var controls = panel.querySelectorAll("[data-burning-date], [data-burning-slot]");
        Array.prototype.some.call(controls, function (control) {
          if (control.getAttribute("data-burning-slot") !== burningSlot) return false;
          control.focus({ preventScroll: true });
          return true;
        });
        return;
      }
      if (el.hasAttribute("data-mb-pt-keep")) {
        _ui.presetTryOnModal.keepExt = Boolean(el.checked);
        return;
      }
      if (el.dataset.mbUiCheck === "keepExtOnTryOn") {
        _ui.keepExtOnTryOn = Boolean(el.checked);
        if (_ui.tryOn.active && _ui.tryOn.itemId) {
          rebuildTryOnVirtual(_ui.tryOn.itemId, _ui.tryOn.enchantMode, _ui.keepExtOnTryOn);
        } else {
          render();
        }
        return;
      }
      if (el.dataset.mbTryonEnch) {
        updateTryOnEnchantMode(el.value);
        return;
      }
      if (el.id === "mbMatrixGroupSel") {
        _ui.matrixFilter.groupId = el.value || "all";
        render();
        return;
      }
      if (el.id === "mbMatrixStatusSel") {
        _ui.matrixFilter.status = el.value || "all";
        render();
        return;
      }
      if (el.matches("[data-target-region],[data-mb-target-monster]")) return;
      var b = engine.getBuildState();
      var p = b.presets[String(b.activePreset)];
      var d = engine.getDmgData();
      var types = Array.isArray(d.calcTypes) ? d.calcTypes : [];
      var typeCfg = types.find(function (t) { return t.id === p.calcType; }) || types[0];
      var changed = false;
      var beforeEditSnap = null;
      var previousIdentity = null;
      if (simple && (el.dataset.mbField === "character" || el.dataset.mbField === "calcType")) {
        previousIdentity = {};
        Object.keys(b.presets).forEach(function (key) {
          var original = b.presets[key];
          previousIdentity[key] = { stats: original.stats, character: original.character, calcType: original.calcType };
        });
      }
      if (!el.dataset.mbRank && !el.dataset.mbRankBool) {
        beforeEditSnap = engine.evaluateBuild(simple ? engine.clone(p) : p);
      }

      if (el.dataset.mbRankBool) {
        b[el.dataset.mbRankBool] = Boolean(el.checked);
        changed = true;
      } else if (el.dataset.mbDopingHit) {
        var dpH = engine.ensureDopingObj(p);
        var hId = el.dataset.mbDopingHit;
        var hGrp = el.dataset.dopingGroup || "";
        if (el.checked) {
          if (hGrp) {
            engine.getAllHitBuffs().forEach(function (bf) {
              if (bf.group === hGrp && bf.id !== hId) delete dpH.hitBuffs[bf.id];
            });
          }
          dpH.hitBuffs[hId] = true;
        } else {
          delete dpH.hitBuffs[hId];
        }
        if (hId === "excavation" && p.inner) {
          p.inner.excavation = Boolean(el.checked);
        }
        if (engine.DUAL_HIT_TO_BB[hId]) {
          if (!p.battleBuffs) p.battleBuffs = {};
          if (el.checked) p.battleBuffs[engine.DUAL_HIT_TO_BB[hId]] = true;
          else delete p.battleBuffs[engine.DUAL_HIT_TO_BB[hId]];
        }
        changed = true;
      } else if (el.dataset.mbDopingTrust) {
        var dpT = engine.ensureDopingObj(p);
        var tv = Math.round(Number(el.value) || 6);
        dpT.trustVal = Math.min(34, Math.max(6, tv));
        el.value = String(dpT.trustVal);
        changed = true;
      } else if (el.dataset.mbErMode && el.dataset.mbErId) {
        var dpE = engine.ensureDopingObj(p);
        var erMode = el.dataset.mbErMode === "rare" ? "rare" : "exp";
        var erId = el.dataset.mbErId;
        var erGrp = el.dataset.mbErGroup || "";
        var erMap = erMode === "rare" ? dpE.rareChecked : dpE.expChecked;
        if (el.checked) {
          if (erGrp) {
            var erList = ((engine.getBuffData()[erMode] || {}).buffs) || [];
            erList.forEach(function (bf) {
              if (bf.excludeGroup === erGrp && bf.id !== erId) delete erMap[bf.id];
            });
          }
          erMap[erId] = true;
        } else {
          delete erMap[erId];
        }
        changed = true;
      } else if (el.dataset.mbRank) {
        var rk = el.dataset.mbRank;
        if (rk === "rankSlotIdx" || rk === "rankOptIdx" || rk === "compareA" || rk === "compareB") b[rk] = Number(el.value);
        else b[rk] = el.value;
        changed = true;
      } else if (el.dataset.mbBb) {
        var bbId = el.dataset.mbBb;
        if (!p.battleBuffs) p.battleBuffs = {};
        if (el.checked) p.battleBuffs[bbId] = true;
        else delete p.battleBuffs[bbId];
        if (engine.DUAL_BB_TO_HIT[bbId]) {
          var dpDual = engine.ensureDopingObj(p);
          if (el.checked) dpDual.hitBuffs[engine.DUAL_BB_TO_HIT[bbId]] = true;
          else delete dpDual.hitBuffs[engine.DUAL_BB_TO_HIT[bbId]];
        }
        changed = true;
      } else if (el.dataset.mbField) {
        var fk = el.dataset.mbField;
        if (["skillPct", "critPct", "hits"].indexOf(fk) >= 0) p.skillCustomized = true;
        if (fk === "combo") p.combo = Boolean(el.checked);
        else if (fk === "character") {
          var nextChar = el.value;
          var ch = (d.characters || []).find(function (c) { return c.name === nextChar; });
          if (ch) {
            var nextDefStyle = (global.TWCharRules && global.TWCharRules.getDefaultStyle)
              ? global.TWCharRules.getDefaultStyle(nextChar)
              : ch.defaultType;
            if (nextDefStyle && nextDefStyle !== p.calcType) {
              global.TWState.setBuildCalcType(p, nextDefStyle);
              var newTypeCfg = types.find(function (t) { return t.id === p.calcType; }) || typeCfg;
              engine.SLOTS.forEach(function (skR) {
                var sR = p.slots[skR];
                if (sR && sR.itemId && sR.enchantMode !== "custom") {
                  var itR = engine.getItemById(sR.itemId);
                  if (itR) engine.applyItemToBuildSlot(sR, itR, newTypeCfg, sR.enchantMode);
                }
              });
            }
          }
          // Sync character & compatible style across P1/P2/P3 and active profile
          ["1", "2", "3"].forEach(function (pkAll) {
            var prAll = b.presets[pkAll];
            if (!prAll) return;
            global.TWState.setBuildCharacter(prAll, nextChar);
            if (pkAll !== String(b.activePreset) && global.TWCharRules && typeof global.TWCharRules.resolveStyle === "function") {
              global.TWState.setBuildCalcType(prAll, global.TWCharRules.resolveStyle(nextChar, prAll.calcType));
            }
          });
          if (global.TWState && global.TWState.getActiveProfile) {
            var actP1 = global.TWState.getActiveProfile();
            if (actP1) {
              if (typeof global.TWState.syncProfileStyle === "function") {
                global.TWState.syncProfileStyle(actP1, { job: nextChar, buildSpec: "", attackStyle: p.calcType, calcType: p.calcType, syncAllPresets: true });
              } else {
                actP1.job = nextChar;
                actP1.calcType = p.calcType;
                actP1.attackStyle = p.calcType;
              }
            }
          }
          ctx.callbacks.onToast("프로필 캐릭터(" + nextChar + ")와 P1~P3 전체에 반영했습니다.", "success");
        } else if (fk === "skillIdx") {
          var sIdxNew = Math.max(0, Number(el.value) || 0);
          p.skillIdx = sIdxNew;
          p.skillCustomized = false;
          var chSk = (d.characters || []).find(function (c) { return c.name === p.character; });
          if (chSk && Array.isArray(chSk.skills) && chSk.skills[sIdxNew]) {
            p.skillPct = Number(chSk.skills[sIdxNew].skillPct) || p.skillPct;
            p.critPct = Number(chSk.skills[sIdxNew].critPct) || p.critPct;
            p.hits = Number(chSk.skills[sIdxNew].hits) || p.hits;
          }
        } else if (fk === "calcType") {
          global.TWState.setBuildCalcType(p, el.value);
          var nextTypeCfg = types.find(function (t) { return t.id === p.calcType; }) || typeCfg;
          engine.SLOTS.forEach(function (skR2) {
            var sR2 = p.slots[skR2];
            if (sR2 && sR2.itemId && sR2.enchantMode !== "custom") {
              var itR2 = engine.getItemById(sR2.itemId);
              if (itR2) engine.applyItemToBuildSlot(sR2, itR2, nextTypeCfg, sR2.enchantMode);
            }
          });
          if (global.TWState && global.TWState.getActiveProfile) {
            var actP2 = global.TWState.getActiveProfile();
            if (actP2) {
              if (typeof global.TWState.syncProfileStyle === "function") {
                global.TWState.syncProfileStyle(actP2, { job: actP2.job, buildSpec: "", attackStyle: p.calcType, calcType: p.calcType });
              } else {
                actP2.calcType = p.calcType;
                actP2.attackStyle = p.calcType;
              }
            }
          }
        } else if (fk === "name" || fk === "bossId" || fk === "groundId" || fk === "onekillGroundId") {
          p[fk] = el.value;
          if (fk === "bossId" || fk === "groundId") {
            engine.syncTargetMonsterFromLegacyFields(p, fk);
          }
        } else if (fk === "etaLevel") {
          p.etaLevel = engine.parseEtaLevel(el.value, 0);
        } else {
          p[fk] = Number(el.value) || 0;
        }
        changed = true;
      } else if (el.dataset.mbStat) {
        p.stats[el.dataset.mbStat] = Math.max(0, Number(el.value) || 0);
        changed = true;
      } else if (el.dataset.mbSb) {
        p.statBuffs[el.dataset.mbSb] = Number(el.value) || 0;
        changed = true;
      } else if (el.dataset.mbInner) {
        var ik = el.dataset.mbInner;
        p.inner[ik] = ik === "titleId" ? el.value : (Number(el.value) || 0);
        changed = true;
      } else if (el.dataset.mbInnerBool) {
        p.inner[el.dataset.mbInnerBool] = Boolean(el.checked);
        if (el.dataset.mbInnerBool === "excavation") {
          var dpExc = engine.ensureDopingObj(p);
          if (el.checked) dpExc.hitBuffs.excavation = true;
          else delete dpExc.hitBuffs.excavation;
        }
        changed = true;
      } else if (el.dataset.mbPetSkill) {
        p.pet.presetId = "custom";
        p.pet.skills[el.dataset.mbPetSkill] = Boolean(el.checked);
        changed = true;
      } else if (el.dataset.mbPet) {
        p.pet.presetId = "custom";
        p.pet[el.dataset.mbPet] = Number(el.value) || 0;
        changed = true;
      } else if (el.dataset.mbPassive) {
        p.passives[el.dataset.mbPassive] = Boolean(el.checked);
        changed = true;
      } else if (el.dataset.mbPassiveNum) {
        p.passives[el.dataset.mbPassiveNum] = Math.max(0, Number(el.value) || 0);
        changed = true;
      } else if (el.dataset.mbParty) {
        if (el.checked) p.party[el.dataset.mbParty] = true;
        else delete p.party[el.dataset.mbParty];
        changed = true;
      } else if (el.dataset.mbDiag) {
        if (!p.ingameCheck || typeof p.ingameCheck !== "object") p.ingameCheck = { open: true, mr: 0, def: 0, acc: 0, eva: 0 };
        p.ingameCheck[el.dataset.mbDiag] = Math.max(0, Math.round(Number(el.value) || 0));
        changed = true;
      } else if (el.dataset.mbSlot && el.dataset.mbOptField) {
        var osk = el.dataset.mbSlot;
        var oIdx2 = [0, 1, 2].indexOf(Number(el.dataset.mbOptIdx)) >= 0 ? Number(el.dataset.mbOptIdx) : 0;
        var ofield = el.dataset.mbOptField;
        var useTobeOpt = _ui.slotDrawer.open && _ui.slotDrawer.mode === "tobe" && (_ui.equipLayout !== "list" || el.closest("#mbSlotDrawer"));
        var sOptSlot = useTobeOpt ? engine.clone(_ui.tobe.slots[osk] || p.slots[osk]) : p.slots[osk];
        var arr3 = engine.getSlotOptions(sOptSlot);
        if (ofield === "id") {
          var chosenOp = engine.getOptionById(el.value);
          arr3[oIdx2] = { id: el.value, val: chosenOp ? engine.parseOptionMeta(chosenOp).max : 0 };
        } else if (ofield === "val") {
          arr3[oIdx2].val = Math.max(0, Number(el.value) || 0);
        }
        sOptSlot.optionId = arr3[0].id;
        sOptSlot.optionVal = arr3[0].val;
        if (useTobeOpt) { setToBeSlot(osk, sOptSlot, _ui.tobe.costBySlot[osk]); render(); return; }
        changed = true;
      } else if (el.dataset.mbExtra) {
        p.extra[el.dataset.mbExtra] = Number(el.value) || 0;
        changed = true;
      } else if (el.dataset.mbSlot && el.dataset.mbAbilField) {
        var ask = el.dataset.mbSlot;
        var aIdx = Number(el.dataset.mbAbilIdx) === 1 ? 1 : 0;
        var af = el.dataset.mbAbilField;
        var useTobeAb = _ui.slotDrawer.open && _ui.slotDrawer.mode === "tobe" && (_ui.equipLayout !== "list" || el.closest("#mbSlotDrawer"));
        var abHostSlot = useTobeAb ? engine.clone(_ui.tobe.slots[ask] || p.slots[ask]) : p.slots[ask];
        if (!Array.isArray(abHostSlot.abilities)) abHostSlot.abilities = [{ id: "", addIdx: -1, addVal: 0 }, { id: "", addIdx: -1, addVal: 0 }];
        var targetAb = abHostSlot.abilities[aIdx];
        var otherAb = abHostSlot.abilities[aIdx === 0 ? 1 : 0];
        if (af === "id") {
          if (el.value && otherAb && otherAb.id === el.value) {
            ctx.callbacks.onToast("같은 부위에 동일한 어빌리티를 중복 장착할 수 없습니다.", "warn");
            render();
            return;
          }
          targetAb.id = el.value;
          targetAb.addIdx = -1;
          targetAb.addVal = 0;
        } else if (af === "addIdx") {
          targetAb.addIdx = Number(el.value);
          var abObj = engine.getAbilityById(targetAb.id);
          if (abObj && abObj.parsedAdd && abObj.parsedAdd[targetAb.addIdx]) {
            targetAb.addVal = abObj.parsedAdd[targetAb.addIdx].max;
          } else {
            targetAb.addVal = 0;
          }
        } else if (af === "addVal") {
          targetAb.addVal = Math.max(0, Number(el.value) || 0);
        }
        if (useTobeAb) { setToBeSlot(ask, abHostSlot, _ui.tobe.costBySlot[ask]); render(); return; }
        changed = true;
      } else if (el.dataset.mbSlot && el.dataset.mbSlotField) {
        var sk2 = el.dataset.mbSlot;
        var sf = el.dataset.mbSlotField;
        var useTobeSlot = _ui.slotDrawer.open && _ui.slotDrawer.mode === "tobe" && _ui.equipLayout !== "list";
        var sObj = useTobeSlot ? engine.clone(_ui.tobe.slots[sk2] || p.slots[sk2]) : p.slots[sk2];
        var nextCostEok = undefined;
        if (sf === "enabled" || sf === "polished") {
          sObj[sf] = Boolean(el.checked);
        } else if (sf === "itemId") {
          var item = engine.getItemById(el.value);
          if (useTobeSlot || (_ui.previewMode && item)) {
            if (item) {
              sObj.enabled = true;
              if (!_ui.keepExtOnTryOn) {
                sObj.abilities = [{ id: "", addIdx: -1, addVal: 0 }, { id: "", addIdx: -1, addVal: 0 }];
                sObj.options = [{ id: "", val: 0 }, { id: "", val: 0 }, { id: "", val: 0 }];
                sObj.optionId = "";
                sObj.optionVal = 0;
              }
              engine.applyItemToBuildSlot(sObj, item, typeCfg, sObj.enchantMode === "custom" ? "primary_max" : sObj.enchantMode);
              nextCostEok = recommend.estimateItemCostEok(sk2, item, sObj.enchantMode);
            } else {
              sObj.itemId = "";
              nextCostEok = 0;
            }
            setToBeSlot(sk2, sObj, nextCostEok);
            render();
            return;
          }
          if (item) engine.applyItemToBuildSlot(sObj, item, typeCfg, sObj.enchantMode === "custom" ? "primary_max" : sObj.enchantMode);
          else sObj.itemId = "";
        } else if (sf === "enchantMode") {
          sObj.enchantMode = el.value;
          if (el.value !== "custom" && sObj.itemId) {
            var itEnch = engine.getItemById(sObj.itemId);
            if (itEnch) engine.applyItemToBuildSlot(sObj, itEnch, typeCfg, el.value);
          }
        } else if (sf === "enhanceLevel") {
          sObj.enhanceLevel = Math.min(15, Math.max(0, Math.round(Number(el.value) || 0)));
          if (!useTobeSlot && sk2 === "무기" && global.TWCalcPhaseA && global.TWCalcPhaseA.calculateWeapon) {
            var wP = (Number(sObj.baseP) || 0) + (Number(sObj.enchP) || 0);
            var wS = (Number(sObj.baseS) || 0) + (Number(sObj.enchS) || 0);
            var grpMap = { STAB: "stab", HACK: "hack", PHYSICAL_HYBRID: "phys_hybrid", MBLADE: "magic_hack", MATK: "matk", MR: "mr" };
            var estRes = global.TWCalcPhaseA.calculateWeapon({
              weapon: { groupKey: grpMap[p.calcType] || "stab", level: sObj.enhanceLevel, stat1: wP, stat2: wS, myDamage: "" }
            });
            if (estRes && (estRes.expectedDamage || estRes.fixedDamage) > 0) {
              p.weaponAdd = Math.round(estRes.expectedDamage || estRes.fixedDamage);
            }
          }
        } else if (sf === "optionId") {
          sObj.optionId = el.value;
          var optObj = engine.getOptionById(el.value);
          sObj.optionVal = optObj ? engine.parseOptionMeta(optObj).max : 0;
        } else {
          sObj[sf] = Number(el.value) || 0;
          if (typeCfg.primaryKey === "마법방어" && (sf === "baseP" || sf === "enchP")) {
            sObj.baseMr = (Number(sObj.baseP) || 0) + (Number(sObj.enchP) || 0);
          }
          if (sf !== "sienaPct" && sf !== "optionVal") {
            sObj.enchantMode = "custom";
          }
        }
        if (useTobeSlot) {
          setToBeSlot(sk2, sObj, nextCostEok);
          render();
          return;
        }
        changed = true;
      }

      if (changed) {
        if (beforeEditSnap) _ui.prevEvalSnap = beforeEditSnap;
        var isUiOnlyChange = Boolean(el.dataset.mbRank || el.dataset.mbRankBool);
        if (previousIdentity) adjustSimpleIdentity(b, previousIdentity, types);
        engine.saveBuildState(b, { skipSync: isUiOnlyChange, preserveBuild: simple });
        render();
      }
    });

    $("buildWorkspace").addEventListener("toggle", function (e) {
      var tgt = e.target;
      if (tgt && tgt.dataset && tgt.dataset.mbAcc) {
        _ui.sideAcc[tgt.dataset.mbAcc] = Boolean(tgt.open);
      }
    }, true);

    $("buildWorkspace").addEventListener("input", function (e) {
      var el = e.target;
      if (!el) return;
      if (el.id === "mbExtPickerSearch" && _ui.extPickerModal.open) {
        _ui.extPickerModal.q = el.value;
        refreshExtPickerList();
        return;
      }
      if (el.id === "mbGroundHitSearch") {
        var ghState = engine.getBuildState(), ghWrap = $("mbGroundHitTable");
        if (ghWrap) ghWrap.innerHTML = modals.renderGroundHitTable(engine.evaluateBuild(ghState.presets[String(ghState.activePreset)]), el.value, _ui.groundHitFilter || "all");
        return;
      }
      if (el.id === "mbCustomOnekillHp") {
        var hpResult = $("mbCustomOnekillResult");
        if (hpResult) hpResult.textContent = modals.customHpResult(Number(String(el.value).replace(/[^0-9]/g, "")), Number(el.dataset.damage));
        return;
      }
      if (el.id === "mbMatrixSearchInput") {
        _ui.matrixFilter.q = el.value || "";
        var wrapEl = $("mbMatrixTableWrap");
        if (wrapEl) {
          var bM = engine.getBuildState();
          var pM = bM.presets[String(bM.activePreset)];
          var evM = engine.evaluateBuild(pM);
          wrapEl.innerHTML = modals.renderMatrixTableHtml(pM, evM);
        }
        return;
      }
      if (!el.dataset) return;
      var inScope = typeof el.closest === "function" && (el.closest("#mbSideDrawer") || el.closest("#mbSpecModal"));
      if (!inScope) return;
      var b = engine.getBuildState();
      var p = b.presets[String(b.activePreset)];
      var raw = el.value;
      var touched = false;
      if (el.dataset.mbStat) {
        p.stats[el.dataset.mbStat] = Math.max(0, Number(raw) || 0);
        var pureWarning = inScope.querySelector("[data-mb-pure-stat-warning]");
        if (pureWarning) {
          var overCap = engine.hasPureStatOverCap(p.stats);
          var revealWarning = overCap && pureWarning.hidden;
          pureWarning.hidden = !overCap;
          if (revealWarning) pureWarning.scrollIntoView({ block: "nearest", inline: "nearest" });
        }
        touched = true;
      } else if (el.dataset.mbSb) {
        p.statBuffs[el.dataset.mbSb] = Number(raw) || 0;
        touched = true;
      } else if (el.dataset.mbInner && el.dataset.mbInner !== "titleId") {
        p.inner[el.dataset.mbInner] = Number(raw) || 0;
        touched = true;
      } else if (el.dataset.mbPet) {
        p.pet.presetId = "custom";
        p.pet[el.dataset.mbPet] = Number(raw) || 0;
        touched = true;
      } else if (el.dataset.mbExtra) {
        p.extra[el.dataset.mbExtra] = Number(raw) || 0;
        touched = true;
      } else if (el.dataset.mbPassiveNum) {
        p.passives[el.dataset.mbPassiveNum] = Math.max(0, Number(raw) || 0);
        touched = true;
      } else if (el.dataset.mbDiag) {
        if (!p.ingameCheck || typeof p.ingameCheck !== "object") p.ingameCheck = { open: true, mr: 0, def: 0, acc: 0, eva: 0 };
        p.ingameCheck[el.dataset.mbDiag] = Math.max(0, Math.round(Number(raw) || 0));
        touched = true;
      } else if (el.dataset.mbField && ["etaLevel", "runeLevel", "element", "skillPct", "critPct", "hits", "weaponAdd"].indexOf(el.dataset.mbField) >= 0) {
        var fk = el.dataset.mbField;
        p[fk] = fk === "etaLevel" ? engine.parseEtaLevel(raw, 0) : (Number(raw) || 0);
        if (["skillPct", "critPct", "hits"].indexOf(fk) >= 0) p.skillCustomized = true;
        touched = true;
      }
      if (!touched) return;
      engine.saveBuildState(b);
      var evNow = engine.evaluateBuild(p);
      var tobePNow = buildToBePreset(p);
      var isTryOnNow = Boolean(tobePNow);
      var displayEvNow = isTryOnNow ? engine.evaluateBuild(tobePNow) : evNow;
      var diffNow = isTryOnNow ? engine.computeTryOnDiff(evNow, displayEvNow, p.etaLevel, tobePNow.etaLevel, p.hudMode) : null;
      var hudSlot = $("mbStickyHudSlot");
      if (hudSlot) hudSlot.innerHTML = renderStickyHud(evNow, displayEvNow, p, isTryOnNow, diffNow);
      var specHud = $("mbSpecModalHud");
      if (specHud) specHud.innerHTML = modals.renderSpecModalHudInner(displayEvNow, p);
      var specLim = $("mbSpecLimitMonitor");
      if (specLim) specLim.innerHTML = modals.renderLimitMonitor(evNow);
      var specDiag = $("mbSpecDiagTable");
      if (specDiag) specDiag.innerHTML = modals.renderSpecDiagTableHtml(p, evNow);
      var wsEl = $("buildWorkspace");
      if (wsEl && typeof wsEl.querySelectorAll === "function") {
        wsEl.querySelectorAll("[data-mb-eff-stat]").forEach(function (em) {
          var sk = em.dataset.mbEffStat;
          if (sk && evNow.effStats[sk] !== undefined) em.textContent = "실효 " + engine.fmtNum(evNow.effStats[sk]);
        });
        var sChar = wsEl.querySelector("[data-mb-sum-char]");
        if (sChar) sChar.textContent = p.character + " · 에타 " + p.etaLevel;
        var sStats = wsEl.querySelector("[data-mb-sum-stats]");
        if (sStats) sStats.textContent = evNow.keyMap.pChar + " " + engine.fmtNum(evNow.effStats[evNow.keyMap.pChar]) + " · DEX " + engine.fmtNum(evNow.effStats.DEX);
        var sPure = wsEl.querySelector("[data-mb-sum-pure-total]");
        if (sPure) {
          var newSum = engine.STAT_META.reduce(function (accS, smI) { return accS + (Number(p.stats[smI.key]) || 0); }, 0);
          sPure.textContent = engine.fmtNum(newSum);
        }
        var sPet = wsEl.querySelector("[data-mb-sum-pet]");
        if (sPet) {
          var pCnt = engine.PET_SKILLS.filter(function (ps) { return Boolean(p.pet && p.pet.skills && p.pet.skills[ps.key]); }).length;
          sPet.textContent = "펫 " + pCnt + " · 렐릭 +" + engine.fmtNum(p.inner.relicAcc) + (p.inner.excavation ? " · 발굴지 ✓" : "");
        }
        var sAtk = wsEl.querySelector("[data-mb-sum-atk]");
        if (sAtk) sAtk.textContent = "공피 " + evNow.buffLimits.atkGroup.raw.toFixed(0) + "/" + engine.BUFF_CAPS.atkGroup + "%";
        var sDiag = wsEl.querySelector("[data-mb-sum-diag]");
        if (sDiag) {
          var dNow = engine.buildSpecDiagMetrics(p, evNow);
          sDiag.textContent = dNow.summaryText;
        }
      }
    });

    if (!_escBound) {
      _escBound = true;
      document.addEventListener("keydown", function (e) {
        if (e.key !== "Escape" || global.TWState.getBuildViewMode() === "simple") return;
        if (e.isComposing || e.keyCode === 229) return;
        if (_ui.extPickerModal.open || _ui.presetTryOnModal.open) {
          e.preventDefault();
          closePicker(_ui.extPickerModal.open ? "ext-picker" : "preset-tryon");
        } else if (_ui.specModal.open || _ui.dopingModal.open || _ui.breakdownModal.open) {
          _ui.specModal.open = false;
          _ui.dopingModal.open = false;
          _ui.breakdownModal.open = false;
          syncDrawerBodyLock();
          render();
        } else if (_ui.slotDrawer.open) {
          closeSlotDrawer();
        } else if (_ui.sideDrawerOpen && getActiveSubTab() !== "compare") {
          setSideDrawerOpen(false);
        }
      });
    }
  }

  function openSpecModal(tabKey) {
    var allowed = ["pet_inner", "passive_cap", "diff_diag"];
    _ui.specModal.open = true;
    _ui.specModal.tab = allowed.indexOf(tabKey) >= 0 ? tabKey : "pet_inner";
    syncDrawerBodyLock();
    render();
    return true;
  }

  function closeSpecModal() {
    _ui.specModal.open = false;
    syncDrawerBodyLock();
    render();
    return true;
  }

  function openDopingModal(tab) {
    showExpertMode();
    var b = engine.getBuildState();
    var p = b.presets[String(b.activePreset)];
    var snap = engine.evaluateBuild(p);
    var snapD = engine.getActiveDamageObj(snap, p);
    _ui.breakdownModal.open = false;
    _ui.dopingModal.open = true;
    _ui.dopingModal.tab = tab || "hit";
    _ui.dopingModal.baseDmg = snapD.totalSkillDmg;
    _ui.dopingModal.baseRawDmg = snapD.rawTotalSkillDmg;
    _ui.dopingModal.baseAcc = snap.totals.acc;
    _ui.dopingModal.baseCrit = snap.totals.crit;
    render();
  }

  function openBreakdownModal(tab) {
    _ui.dopingModal.open = false;
    _ui.breakdownModal.open = true;
    _ui.breakdownModal.tab = tab || "hit";
    render();
  }

  function init(cfg) {
    var c = cfg || {};
    ctx.items = Array.isArray(c.items) ? c.items : [];
    ctx.abilities = Array.isArray(c.abilities) ? c.abilities : [];
    ctx.options = Array.isArray(c.options) ? c.options : [];
    var fbAll = global.TW_FALLBACK_DATA || {};
    ctx.dmgData = (c.damageData && typeof c.damageData === "object") ? c.damageData : (fbAll.calcDamage || ctx.dmgData);
    ctx.hitData = (c.hitData && Array.isArray(c.hitData.dexBuffs) && c.hitData.dexBuffs.length > 0) ? c.hitData : (fbAll.calcHit || c.hitData || ctx.hitData);
    var normBuffIn = engine.normalizeBuffDataShape(c.buffData);
    ctx.buffData = (normBuffIn && (normBuffIn.exp.buffs.length > 0 || normBuffIn.rare.buffs.length > 0)) ? c.buffData : (fbAll.calcBuffs || c.buffData || ctx.buffData);
    ctx.onekillData = (c.onekillData && typeof c.onekillData === "object") ? c.onekillData : (fbAll.calcPhaseB || ctx.onekillData);
    ctx.farmingData = (c.farmingData && typeof c.farmingData === "object") ? c.farmingData : (fbAll.calcFarming || ctx.farmingData);
    ctx.monstersData = (c.monstersData && typeof c.monstersData === "object") ? c.monstersData : (fbAll.monsters || ctx.monstersData);
    ctx.questsData = Array.isArray(c.questsData) ? c.questsData : (fbAll.quests || ctx.questsData);
    if (typeof c.onSubTabChange === "function") ctx.callbacks.onSubTabChange = c.onSubTabChange;
    if (typeof c.onOpenCalcTab === "function") ctx.callbacks.onOpenCalcTab = c.onOpenCalcTab;
    if (typeof c.onOpenMarketPrices === "function") ctx.callbacks.onOpenMarketPrices = c.onOpenMarketPrices;
    if (typeof c.onBuildChange === "function") ctx.callbacks.onBuildChange = c.onBuildChange;
    if (typeof c.onToast === "function") ctx.callbacks.onToast = c.onToast;
    if (typeof c.onOpenBossGuide === "function") ctx.callbacks.onOpenBossGuide = c.onOpenBossGuide;
    if (typeof c.onJumpToQuest === "function") ctx.callbacks.onJumpToQuest = c.onJumpToQuest;
    bindEvents();
    if (engine.getEquippedCount() > 0) {
      engine.syncAllCalculatorsSilent();
    }
    render();
  }

  function setItems(nextItems) {
    ctx.items = Array.isArray(nextItems) ? nextItems : [];
    render();
  }

  ctx.view = {
    $: $,
    tierToPillHtml: tierToPillHtml,
    safeAssetSrc: safeAssetSrc,
    fmtCompactDmg: fmtCompactDmg,
    render: render
  };

  global.TWBuild = {
    showSharedComparison: showSharedComparison,
    CHAR_EQUIP_RULES: engine.CHAR_EQUIP_RULES,
    ARTIFACT_TYPE_RULES: engine.ARTIFACT_TYPE_RULES,
    BATTLE_BUFF_ITEMS: engine.BATTLE_BUFF_ITEMS,
    BUFF_CAPS: engine.BUFF_CAPS,
    PET_SKILLS: engine.PET_SKILLS,
    PET_PRESETS: engine.PET_PRESETS,
    ENCHANT_MODES: engine.ENCHANT_MODES,
    init: init,
    setItems: setItems,
    render: render,
    getActiveSubTab: getActiveSubTab,
    setActiveSubTab: setActiveSubTab,
    getActiveWorkspaceTab: getActiveWorkspaceTab,
    setWorkspaceTab: setWorkspaceTab,
    selectSlot: selectSlot,
    getSlotLimitStatus: engine.getSlotLimitStatus,
    buildIngameTooltipCheck: engine.buildIngameTooltipCheck,
    getSlotRecommendations: recommend.getSlotRecommendations,
    getRecommendedUpgradesForSlot: recommend.getSlotRecommendations,
    getSlotStyleMismatch: engine.getSlotStyleMismatch,
    computeTryOnDiff: engine.computeTryOnDiff,
    startTryOn: startTryOn,
    updateTryOnEnchantMode: updateTryOnEnchantMode,
    commitTryOn: commitTryOn,
    cancelTryOn: cancelTryOn,
    getTryOnState: getTryOnState,
    getItemsForSlot: engine.getItemsForSlot,
    getIncompatibleSlots: engine.getIncompatibleSlots,
    applyItemToBuildSlot: engine.applyItemToBuildSlot,
    compareEnchantStagesForSlot: recommend.compareEnchantStagesForSlot,
    evaluateBuild: function (preset) {
      return engine.evaluateBuild(preset && global.TWState.getBuildViewMode() === "simple" ? engine.clone(preset) : preset);
    },
    rankAbilitiesForSlot: recommend.rankAbilitiesForSlot,
    rankItemsForSlot: recommend.rankItemsForSlot,
    rankOptionsForSlot: recommend.rankOptionsForSlot,
    pushToHitCalc: engine.pushToHitCalc,
    pushToDamageCalc: engine.pushToDamageCalc,
    syncAllCalculatorsSilent: engine.syncAllCalculatorsSilent,
    toggleEquipItemFromDb: engine.toggleEquipItemFromDb,
    isItemEquipped: engine.isItemEquipped,
    getEquippedCount: engine.getEquippedCount,
    syncFromCalcEquip: engine.syncFromCalcEquip,
    applySupportAquilusSet: engine.applySupportAquilusSet,
    isAbilityAllowedForSlot: engine.isAbilityAllowedForSlot,
    parseOptionMeta: engine.parseOptionMeta,
    openDopingModal: openDopingModal,
    openBreakdownModal: openBreakdownModal,
    openSpecModal: openSpecModal,
    closeSpecModal: closeSpecModal,
    applyDopingPreset: engine.applyDopingPreset,
    setSideDrawerOpen: setSideDrawerOpen,
    isSideDrawerOpen: isSideDrawerOpen,
    openSlotDrawer: openSlotDrawer,
    closeSlotDrawer: closeSlotDrawer,
    commitToBe: commitToBe,
    resetToBe: resetToBe,
    getToBeChangedKeys: getToBeChangedKeys,
    bindTargetPicker: bindTargetPicker,
    calculatorTarget: function (mode, calc) {
      var b = engine.getBuildState();
      var p = b.presets[b.activePreset];
      var m = engine.resolveSelectedMonster(p);
      var hunt = mode === "onekill";
      if (calc && m) {
        var damage = calc.damage;
        var key = hunt ? "onekillGroundId" : "calcDamageBossId";
        var activeId = hunt ? calc.onekill.groundId : damage.presets[damage.activePreset].bossId;
        if ((m.entityType === "mob") !== hunt || (m[key] && m[key] !== activeId)) {
          m = engine.getMonstersData().monsters.find(function (candidate) {
            return (candidate.entityType === "mob") === hunt && candidate[key] === activeId;
          });
        }
      }
      if (!m) return { monster: null, mapped: true, html: targetPicker(null) };
      var ck = engine.evaluateMonsterChecks(engine.evaluateBuild(p), p, m);
      return { monster: m, mapped: engine.hasDamageModel(m), html: targetPicker(m) + targetConditions(m, ck, p) +
        [ ["관통", ck.pierce], ["주스탯", ck.primaryStat], ["명중", ck.acc], ["크리", ck.crit] ].map(function (pair) {
          return '<span class="mb-entry-req">' + pair[0] + ' ' + hudCutBadge(pair[1]) + '</span>';
        }).join("") };
    },
    jumpToTargetQuest: function (id) { ctx.callbacks.onJumpToQuest(id); },
    selectTargetMonster: engine.selectTargetMonster,
    getMonstersData: engine.getMonstersData,
    evaluateMonsterChecks: engine.evaluateMonsterChecks
  };
})(window);
