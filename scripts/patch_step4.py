#!/usr/bin/env python3
"""Step 4: Wire js/char-rules.js into index.html, state.js, app.js, items-db.js, calc.js, and my-build.js."""

import shutil
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent


def replace_exact(src: str, old: str, new: str, label: str, count: int = 1) -> str:
    found = src.count(old)
    if found != count:
        raise RuntimeError(f"[{label}] 대상 문자열 매칭 실패 (기대 {count}건, 실제 {found}건)")
    return src.replace(old, new, count)


def patch_index_html() -> None:
    p = ROOT / "index.html"
    src = p.read_text(encoding="utf-8")
    if "./js/char-rules.js" in src:
        print("OK: index.html already loads js/char-rules.js")
        return
    src = replace_exact(
        src,
        '  <script src="./js/icons.js"></script>\n  <script src="./js/state.js"></script>',
        '  <script src="./js/icons.js"></script>\n  <script src="./js/char-rules.js"></script>\n  <script src="./js/state.js"></script>',
        "index.charRulesScript",
    )
    p.write_text(src, encoding="utf-8")
    print("OK: index.html patched")


def patch_state_js() -> None:
    p = ROOT / "js" / "state.js"
    src = p.read_text(encoding="utf-8")

    src = replace_exact(
        src,
        '''  function getDefaultCalcTypeForJob(job) {
    if (job && CHAR_DEFAULT_CALC_TYPE[job]) return CHAR_DEFAULT_CALC_TYPE[job];
    return "STAB";
  }''',
        '''  function getDefaultCalcTypeForJob(job) {
    if (global.TWCharRules && typeof global.TWCharRules.getDefaultStyle === "function" && job && job !== "미지정") {
      return global.TWCharRules.getDefaultStyle(job);
    }
    if (job && CHAR_DEFAULT_CALC_TYPE[job]) return CHAR_DEFAULT_CALC_TYPE[job];
    return "STAB";
  }

  function resolveProfileStyle(job, rawStyle, fallbackStyle) {
    if (!job || job === "미지정") return "";
    if (global.TWCharRules && typeof global.TWCharRules.resolveStyle === "function") {
      var cand = rawStyle || fallbackStyle;
      return global.TWCharRules.resolveStyle(job, cand);
    }
    if (ALLOWED_BUILD_CALC_TYPES.indexOf(rawStyle) >= 0) return rawStyle;
    if (ALLOWED_BUILD_CALC_TYPES.indexOf(fallbackStyle) >= 0) return fallbackStyle;
    return getDefaultCalcTypeForJob(job);
  }

  function styleToHitCalcType(style) {
    if (global.TWCharRules && typeof global.TWCharRules.getHitCalcLabel === "function") {
      return global.TWCharRules.getHitCalcLabel(style);
    }
    var map = { STAB: "찌르기", HACK: "베기", PHYSICAL_HYBRID: "물리 복합", MBLADE: "마법 베기", MATK: "마법 공격", MR: "마법 방어" };
    return map[style] || "찌르기";
  }''',
        "state.helpers",
    )

    src = replace_exact(
        src,
        '''    var safeCalcType = ALLOWED_BUILD_CALC_TYPES.indexOf(ex.calcType) >= 0 ? ex.calcType : getDefaultCalcTypeForJob(safeJob);
    var safeElement = TW_PROFILE_ELEMENTS.indexOf(ex.element) >= 0 ? ex.element : "";
    var safeGearTier = TW_GEAR_TIER_IDS.indexOf(ex.gearTier) >= 0 ? ex.gearTier : "";
    var build = createDefaultBuildState(safeJob);
    var ap = build.presets["1"];
    ap.calcType = safeCalcType;
    if (safeJob !== "미지정") ap.character = safeJob;''',
        '''    var rawStyle = ex.attackStyle || ex.calcType;
    var safeAttackStyle = resolveProfileStyle(safeJob, rawStyle, getDefaultCalcTypeForJob(safeJob));
    var safeCalcType = safeAttackStyle || (ALLOWED_BUILD_CALC_TYPES.indexOf(rawStyle) >= 0 ? rawStyle : getDefaultCalcTypeForJob(safeJob));
    var safeElement = TW_PROFILE_ELEMENTS.indexOf(ex.element) >= 0 ? ex.element : "";
    var safeGearTier = TW_GEAR_TIER_IDS.indexOf(ex.gearTier) >= 0 ? ex.gearTier : "";
    var build = createDefaultBuildState(safeJob);
    ["1", "2", "3"].forEach(function (pk) {
      if (!build.presets[pk]) return;
      build.presets[pk].calcType = safeCalcType;
      if (safeJob !== "미지정") build.presets[pk].character = safeJob;
    });
    var ap = build.presets["1"];
    var initCalc = createDefaultCalcState();
    initCalc.calcType = styleToHitCalcType(safeCalcType);''',
        "state.createProfile.top",
    )

    src = replace_exact(
        src,
        '''      calcType: safeCalcType,
      element: safeElement,
      gearTier: safeGearTier,
      memo: typeof ex.memo === "string" ? ex.memo.trim().slice(0, 120) : "",
      quickSpec: normalizeQuickSpec(ex.quickSpec),
      completedIds: [],
      achievedIds: [],
      dailyDoneIds: [],
      weeklyDoneIds: [],
      completedSteps: [],
      lastDailyKey: getKstDailyKey(now),
      lastWeeklyKey: getKstWeeklyKey(now),
      calc: createDefaultCalcState(),''',
        '''      calcType: safeCalcType,
      attackStyle: safeAttackStyle,
      element: safeElement,
      gearTier: safeGearTier,
      memo: typeof ex.memo === "string" ? ex.memo.trim().slice(0, 120) : "",
      quickSpec: normalizeQuickSpec(ex.quickSpec),
      completedIds: [],
      achievedIds: [],
      dailyDoneIds: [],
      weeklyDoneIds: [],
      completedSteps: [],
      lastDailyKey: getKstDailyKey(now),
      lastWeeklyKey: getKstWeeklyKey(now),
      calc: initCalc,''',
        "state.createProfile.return",
    )

    src = replace_exact(
        src,
        '''    var safeCalcType = ALLOWED_BUILD_CALC_TYPES.indexOf(p.calcType) >= 0 ? p.calcType : fallbackCalcType;
    var safeElement = TW_PROFILE_ELEMENTS.indexOf(p.element) >= 0 ? p.element : "";
    var safeGearTier = TW_GEAR_TIER_IDS.indexOf(p.gearTier) >= 0 ? p.gearTier : "";
    return {
      id: safeId,
      name: typeof p.name === "string" && p.name.trim() ? p.name.trim().slice(0, 24) : "캐릭터",
      job: safeJob,
      role: safeRole,
      pinned: Boolean(p.pinned),
      calcType: safeCalcType,''',
        '''    var rawNormStyle = p.attackStyle || p.calcType;
    var safeAttackStyle = resolveProfileStyle(safeJob, rawNormStyle, fallbackCalcType);
    var safeCalcType = safeAttackStyle || (ALLOWED_BUILD_CALC_TYPES.indexOf(p.calcType) >= 0 ? p.calcType : fallbackCalcType);
    var safeElement = TW_PROFILE_ELEMENTS.indexOf(p.element) >= 0 ? p.element : "";
    var safeGearTier = TW_GEAR_TIER_IDS.indexOf(p.gearTier) >= 0 ? p.gearTier : "";
    return {
      id: safeId,
      name: typeof p.name === "string" && p.name.trim() ? p.name.trim().slice(0, 24) : "캐릭터",
      job: safeJob,
      role: safeRole,
      pinned: Boolean(p.pinned),
      calcType: safeCalcType,
      attackStyle: safeAttackStyle,''',
        "state.normalizeProfile",
    )

    src = replace_exact(
        src,
        '''      if (TW_CHARACTERS.indexOf(pt.job) >= 0 && pt.job !== "미지정") {
        if (ap) ap.character = pt.job;
        ["1", "2", "3"].forEach(function (pk) {
          if (pk === activeKey || !p.build.presets[pk]) return;
          if (!p.build.presets[pk].character || p.build.presets[pk].character === prevJob) {
            p.build.presets[pk].character = pt.job;
          }
        });
      }
      if (ALLOWED_BUILD_CALC_TYPES.indexOf(pt.calcType) >= 0) {
        p.calcType = pt.calcType;
        if (ap) ap.calcType = pt.calcType;
      }''',
        '''      var jobChanged = TW_CHARACTERS.indexOf(pt.job) >= 0 && pt.job !== prevJob;
      var reqStyle = pt.attackStyle !== undefined ? pt.attackStyle : pt.calcType;
      if (TW_CHARACTERS.indexOf(pt.job) >= 0 && pt.job !== "미지정") {
        if (ap) ap.character = pt.job;
        ["1", "2", "3"].forEach(function (pk) {
          if (pk === activeKey || !p.build.presets[pk]) return;
          if (!p.build.presets[pk].character || p.build.presets[pk].character === prevJob) {
            p.build.presets[pk].character = pt.job;
          }
        });
      }
      if (jobChanged || reqStyle !== undefined) {
        var resolvedStyle = resolveProfileStyle(p.job, reqStyle || p.calcType, getDefaultCalcTypeForJob(p.job));
        p.attackStyle = resolvedStyle;
        if (resolvedStyle) {
          p.calcType = resolvedStyle;
        } else if (ALLOWED_BUILD_CALC_TYPES.indexOf(reqStyle) >= 0) {
          p.calcType = reqStyle;
        }
        ["1", "2", "3"].forEach(function (pk) {
          if (!p.build.presets[pk]) return;
          if (pk === activeKey || jobChanged || p.build.presets[pk].character === p.job) {
            p.build.presets[pk].calcType = p.calcType;
          }
        });
        p.calc = normalizeCalcState(p.calc);
        p.calc.calcType = styleToHitCalcType(p.calcType);
      }''',
        "state.updateProfile",
    )

    p.write_text(src, encoding="utf-8")
    print("OK: js/state.js patched")


def patch_app_js() -> None:
    p = ROOT / "js" / "app.js"
    src = p.read_text(encoding="utf-8")
    src = replace_exact(
        src,
        '      opt.textContent = prefix + (p.job && p.job !== "미지정" ? (p.name + " · " + p.job) : p.name);',
        '      var stShort = (p.job && p.job !== "미지정" && global.TWCharRules) ? (" (" + global.TWCharRules.getStyleMeta(p.attackStyle || p.calcType).shortLabel + ")") : "";\n'
        '      opt.textContent = prefix + (p.job && p.job !== "미지정" ? (p.name + " · " + p.job + stShort) : p.name);',
        "app.syncSelectOptions",
    )
    p.write_text(src, encoding="utf-8")
    print("OK: js/app.js patched")


def patch_items_db_js() -> None:
    p = ROOT / "js" / "items-db.js"
    src = p.read_text(encoding="utf-8")

    src = replace_exact(
        src,
        '    equipFilters: { search: "", slot: "전체", tier: "전체", attackType: "전체" },',
        '    equipFilters: { search: "", slot: "전체", tier: "전체", attackType: "전체", onlyMyJob: false, strictStyle: true },',
        "itemsdb.equipFilters",
    )

    src = replace_exact(
        src,
        '''  function getFilteredEquipment() {
    var f = _state.equipFilters;
    var q = f.search.trim().toLowerCase();
    return _data.equipment.filter(function (item) {
      if (f.slot !== "전체" && item.slot !== f.slot) return false;
      if (f.tier !== "전체" && item.tier !== f.tier) return false;
      if (f.attackType !== "전체" && item.attackType !== f.attackType) return false;''',
        '''  function getActiveCharContext() {
    if (!global.TWState || !global.TWState.getActiveProfile) return { job: "미지정", style: "" };
    var prof = global.TWState.getActiveProfile();
    if (!prof || !prof.job || prof.job === "미지정") return { job: "미지정", style: "" };
    var st = prof.attackStyle || prof.calcType || "";
    if (global.TWCharRules) st = global.TWCharRules.resolveStyle(prof.job, st);
    return { job: prof.job, style: st };
  }

  function getFilteredEquipment() {
    var f = _state.equipFilters;
    var q = f.search.trim().toLowerCase();
    var ctx = f.onlyMyJob ? getActiveCharContext() : null;
    return _data.equipment.filter(function (item) {
      if (f.slot !== "전체" && item.slot !== f.slot) return false;
      if (f.tier !== "전체" && item.tier !== f.tier) return false;
      if (f.attackType !== "전체" && item.attackType !== f.attackType) return false;
      if (f.onlyMyJob && ctx && ctx.job !== "미지정" && global.TWCharRules) {
        if (!global.TWCharRules.canEquipItem(item, ctx.job, ctx.style, { strictStyle: f.strictStyle })) return false;
      }''',
        "itemsdb.getFilteredEquipment",
    )

    src = replace_exact(
        src,
        '''    var eqCount = _callbacks.getEquippedCount();
    ws.innerHTML =
      '<div class="items-toolbar">' +
        '<div class="items-toolbar-row">' +''',
        '''    var eqCount = _callbacks.getEquippedCount();
    var charCtx = getActiveCharContext();
    var hasChar = charCtx.job !== "미지정";
    var jobBtnLabel = hasChar
      ? ("내 캐릭터만 (" + charCtx.job + (charCtx.style && global.TWCharRules ? "·" + global.TWCharRules.getStyleMeta(charCtx.style).shortLabel : "") + ")")
      : "내 캐릭터만 (미지정)";
    var jobFilterHtml =
      '<button type="button" class="toggle-pill' + (f.onlyMyJob ? " active" : "") + '" data-action="toggle-my-job"' + (!hasChar ? ' title="상단 캐릭터 관리에서 캐릭터를 먼저 선택하세요"' : "") + ">" + esc(jobBtnLabel) + "</button>" +
      (f.onlyMyJob && hasChar ? '<button type="button" class="toggle-pill' + (f.strictStyle ? " active" : "") + '" data-action="toggle-strict-style" title="선택한 공격 계열의 전용 무기·손목·갑옷·아티팩트만 표시">계열 엄격</button>' : "");
    ws.innerHTML =
      '<div class="items-toolbar">' +
        '<div class="items-toolbar-row">' +''',
        "itemsdb.renderEquipmentView.prep",
    )

    src = replace_exact(
        src,
        '''        '<div class="cat-chips" role="group" aria-label="부위 필터">' + slotChips + "</div>" +''',
        '''        '<div class="cat-chips" role="group" aria-label="부위 필터">' + slotChips + jobFilterHtml + "</div>" +''',
        "itemsdb.renderEquipmentView.chips",
    )

    src = replace_exact(
        src,
        '''        if (action === "filter-slot") {
          _state.equipFilters.slot = btn.dataset.slot;
          _state.equipPage = 1;
          render();''',
        '''        if (action === "filter-slot") {
          _state.equipFilters.slot = btn.dataset.slot;
          _state.equipPage = 1;
          render();
        } else if (action === "toggle-my-job") {
          var cNow = getActiveCharContext();
          if (cNow.job === "미지정") {
            _callbacks.onToast("먼저 상단 캐릭터 관리에서 캐릭터를 선택해 주세요.", "warn");
            return;
          }
          _state.equipFilters.onlyMyJob = !_state.equipFilters.onlyMyJob;
          _state.equipPage = 1;
          render();
        } else if (action === "toggle-strict-style") {
          _state.equipFilters.strictStyle = !_state.equipFilters.strictStyle;
          _state.equipPage = 1;
          render();''',
        "itemsdb.actions",
    )

    p.write_text(src, encoding="utf-8")
    print("OK: js/items-db.js patched")


def patch_calc_js() -> None:
    p = ROOT / "js" / "calc.js"
    src = p.read_text(encoding="utf-8")

    src = replace_exact(
        src,
        '  var _bound = false;\n  var _tabsBound = false;',
        '  var _bound = false;\n  var _tabsBound = false;\n  var _filterByJob = true;',
        "calc.filterState",
    )

    src = replace_exact(
        src,
        '''  function renderSlotOptions(slot, selectedId) {
    var candidates = _items.filter(function (it) {
      return resolveEquipSlot(it) === slot;
    });
    var html = '<option value="">미장착 (0 / 0)</option>';''',
        '''  function getActiveCharFilterCtx() {
    if (!global.TWState || !global.TWState.getActiveProfile) return { job: "미지정", style: "" };
    var prof = global.TWState.getActiveProfile();
    if (!prof || !prof.job || prof.job === "미지정") return { job: "미지정", style: "" };
    var st = prof.attackStyle || prof.calcType || "";
    if (global.TWCharRules) st = global.TWCharRules.resolveStyle(prof.job, st);
    return { job: prof.job, style: st };
  }

  function renderSlotOptions(slot, selectedId) {
    var ctx = _filterByJob ? getActiveCharFilterCtx() : null;
    var candidates = _items.filter(function (it) {
      if (resolveEquipSlot(it) !== slot) return false;
      if (selectedId && it.id === selectedId) return true;
      if (_filterByJob && ctx && ctx.job !== "미지정" && global.TWCharRules) {
        return global.TWCharRules.canEquipItem(it, ctx.job, ctx.style, { strictStyle: true, targetSlot: slot });
      }
      return true;
    });
    var html = '<option value="">미장착 (0 / 0)</option>';''',
        "calc.renderSlotOptions",
    )

    src = replace_exact(
        src,
        '''              '<button type="button" class="btn btn-sm" data-action="open-db-equipment">장비 DB</button>' +''',
        '''              '<button type="button" class="toggle-pill' + (_filterByJob ? " active" : "") + '" data-action="toggle-calc-job-filter" title="활성 캐릭터·계열이 착용 가능한 장비만 드롭다운에 표시">내 캐릭터 장비만</button>' +
              '<button type="button" class="btn btn-sm" data-action="open-db-equipment">장비 DB</button>' +''',
        "calc.topControls.jobToggle",
    )

    src = replace_exact(
        src,
        '''      if (action === "apply-preset") {
        applySetPreset(btn.dataset.preset);''',
        '''      if (action === "toggle-calc-job-filter") {
        _filterByJob = !_filterByJob;
        render();
      } else if (action === "apply-preset") {
        applySetPreset(btn.dataset.preset);''',
        "calc.toggleHandler",
    )

    p.write_text(src, encoding="utf-8")
    print("OK: js/calc.js patched")


def patch_my_build_js() -> None:
    p = ROOT / "js" / "my-build.js"
    src = p.read_text(encoding="utf-8")

    # 1) getItemsForSlot delegates to TWCharRules.canEquipItem
    src = replace_exact(
        src,
        '''    if (!filterByJob || !preset) return baseList;

    var charName = preset.character || "";
    var rule = CHAR_EQUIP_RULES[charName];
    if ((slotKey === "무기" || slotKey === "손목" || slotKey === "갑옷") && rule && Array.isArray(rule[slotKey])) {
      var allowed = rule[slotKey];
      return baseList.filter(function (it) {
        return allowed.indexOf(it.subType || "") >= 0;
      });
    }
    if (slotKey === "아티팩트") {
      var artAllowed = ARTIFACT_TYPE_RULES[preset.calcType] || ARTIFACT_TYPE_RULES.STAB;
      return baseList.filter(function (it) {
        return artAllowed.indexOf(it.subType || "") >= 0;
      });
    }
    return baseList;''',
        '''    if (!filterByJob || !preset) return baseList;

    var charName = preset.character || "";
    if (global.TWCharRules && typeof global.TWCharRules.canEquipItem === "function") {
      return baseList.filter(function (it) {
        return global.TWCharRules.canEquipItem(it, charName, preset.calcType, { strictStyle: true, targetSlot: slotKey });
      });
    }
    var rule = CHAR_EQUIP_RULES[charName];
    if ((slotKey === "무기" || slotKey === "손목" || slotKey === "갑옷") && rule && Array.isArray(rule[slotKey])) {
      var allowed = rule[slotKey];
      return baseList.filter(function (it) {
        return allowed.indexOf(it.subType || "") >= 0;
      });
    }
    if (slotKey === "아티팩트") {
      var artAllowed = ARTIFACT_TYPE_RULES[preset.calcType] || ARTIFACT_TYPE_RULES.STAB;
      return baseList.filter(function (it) {
        return artAllowed.indexOf(it.subType || "") >= 0;
      });
    }
    return baseList;''',
        "build.getItemsForSlot.charRules",
    )

    # 2) getIncompatibleSlots delegates to TWCharRules
    src = replace_exact(
        src,
        '''    var checkSlots = ["무기", "손목", "갑옷"];
    var bad = [];
    for (var j = 0; j < checkSlots.length; j++) {
      var sk = checkSlots[j];
      var allowed = rule[sk];
      var sl = preset.slots[sk];
      if (!allowed || !sl || !sl.itemId) continue;
      var item = itemMap[sl.itemId];
      if (!item) continue;
      var subType = item.subType || "";
      if (allowed.indexOf(subType) < 0) {
        bad.push({ slot: sk, itemId: item.id, itemName: item.name || item.id, subType: subType });
      }
    }''',
        '''    var checkSlots = ["무기", "손목", "갑옷"];
    var bad = [];
    for (var j = 0; j < checkSlots.length; j++) {
      var sk = checkSlots[j];
      var sl = preset.slots[sk];
      if (!sl || !sl.itemId) continue;
      var item = itemMap[sl.itemId];
      if (!item) continue;
      var ok = (global.TWCharRules && typeof global.TWCharRules.canEquipItem === "function")
        ? global.TWCharRules.canEquipItem(item, targetJob, preset.calcType, { strictStyle: false, targetSlot: sk })
        : (rule[sk] && rule[sk].indexOf(item.subType || "") >= 0);
      if (!ok) {
        bad.push({ slot: sk, itemId: item.id, itemName: item.name || item.id, subType: item.subType || "" });
      }
    }''',
        "build.getIncompatibleSlots.charRules",
    )

    # 3) Restrict calcType dropdown to allowed styles for current character + weaponHint via TWCharRules
    src = replace_exact(
        src,
        '''    var typeOpts = types.map(function (t) {
      return '<option value="' + esc(t.id) + '"' + (t.id === p.calcType ? " selected" : "") + ">" + esc(t.label) + " (" + esc(t.stat1Label) + "/" + esc(t.stat2Label) + ")</option>";
    }).join("");''',
        '''    var allowedStyleIds = (global.TWCharRules && typeof global.TWCharRules.getAllowedStyles === "function")
      ? global.TWCharRules.getAllowedStyles(p.character)
      : types.map(function (t) { return t.id; });
    var visibleTypes = types.filter(function (t) { return allowedStyleIds.indexOf(t.id) >= 0 || t.id === p.calcType; });
    var typeOpts = visibleTypes.map(function (t) {
      return '<option value="' + esc(t.id) + '"' + (t.id === p.calcType ? " selected" : "") + ">" + esc(t.label) + " (" + esc(t.stat1Label) + "/" + esc(t.stat2Label) + ")</option>";
    }).join("");''',
        "build.typeOpts.allowedStyles",
    )

    src = replace_exact(
        src,
        '''    var charRule = CHAR_EQUIP_RULES[p.character];
    var weaponHint = charRule ? charRule["무기"].filter(function (w) { return w !== "대검/스태프 계열"; }).join(" · ") : "전체";''',
        '''    var weaponHint = (global.TWCharRules && typeof global.TWCharRules.getWeaponsForStyle === "function")
      ? (global.TWCharRules.getWeaponsForStyle(p.character, p.calcType).join(" · ") || "전체")
      : (CHAR_EQUIP_RULES[p.character] ? CHAR_EQUIP_RULES[p.character]["무기"].filter(function (w) { return w !== "대검/스태프 계열"; }).join(" · ") : "전체");''',
        "build.weaponHint",
    )

    # 4) When character changes in my-build, resolve valid style via TWCharRules
    src = replace_exact(
        src,
        '''            if (ch.defaultType && ch.defaultType !== p.calcType) {
              p.calcType = ch.defaultType;''',
        '''            var nextDefStyle = (global.TWCharRules && global.TWCharRules.getDefaultStyle)
              ? global.TWCharRules.getDefaultStyle(el.value)
              : ch.defaultType;
            if (nextDefStyle && nextDefStyle !== p.calcType) {
              p.calcType = nextDefStyle;''',
        "build.charChangeDefaultStyle",
    )

    p.write_text(src, encoding="utf-8")
    print("OK: js/my-build.js patched")


def run_node_verifications() -> None:
    node_bin = shutil.which("node")
    if not node_bin:
        print("INFO: node 미설치 -> 자동 검증 스킵")
        return

    verify_js = r'''
const fs = require("fs");
const vm = require("vm");
const path = require("path");

const root = process.argv[1];
const store = {};
const sandbox = {
  console, Math, Number, String, Boolean, Array, Object, Set, Map, Date, JSON, Intl, RegExp, Error, parseInt, parseFloat, isNaN, isFinite,
  localStorage: {
    getItem: (k) => (k in store ? store[k] : null),
    setItem: (k, v) => { store[k] = String(v); },
    removeItem: (k) => { delete store[k]; }
  },
  document: { getElementById: () => null, querySelector: () => null }
};
sandbox.window = sandbox;
sandbox.global = sandbox;

for (const rel of [
  "data/items.data.js",
  "data/calc-hit.data.js",
  "data/calc-damage.data.js",
  "js/char-rules.js",
  "js/state.js",
  "js/items-db.js",
  "js/calc.js",
  "js/my-build.js"
]) {
  vm.runInNewContext(fs.readFileSync(path.join(root, rel), "utf8"), sandbox, { filename: rel });
}

const R = sandbox.TWCharRules;
const items = sandbox.TW_FALLBACK_DATA.items;

// 시나리오 1: 보리스 / 녹턴 / 로아미니 가능 계열
const s1 = {
  boris: R.getAllowedStyles("보리스"),
  nocturne: R.getAllowedStyles("녹턴"),
  roamini: R.getAllowedStyles("로아미니")
};

// 시나리오 2: 티치엘(마공) / 이솔렛(마방) 장비 필터링
const tichielWeapons = items.filter((it) => it.slot === "무기" && R.canEquipItem(it, "티치엘", "MATK", { strictStyle: true, targetSlot: "무기" })).map((i) => i.subType);
const tichielArmors = items.filter((it) => it.slot === "갑옷" && it.tier === "왕국/공화국" && R.canEquipItem(it, "티치엘", "MATK", { strictStyle: true, targetSlot: "갑옷" })).map((i) => i.name.slice(0, 3));
const isoletWrists = items.filter((it) => (it.slot === "손목" || it.isSubWeapon) && R.canEquipItem(it, "이솔렛", "MR", { strictStyle: true, targetSlot: "손목" })).map((i) => i.subType);
const isoletWeapons = items.filter((it) => it.slot === "무기" && R.canEquipItem(it, "이솔렛", "MR", { strictStyle: true, targetSlot: "무기" })).map((i) => i.subType);

// 시나리오 3: 구버전 v4 백업(attackStyle 없음) 복원 마이그레이션
sandbox.TWState.importBackup({
  schemaVersion: 4,
  activeProfileId: "legacy_boris",
  theme: "dark",
  profiles: [{ id: "legacy_boris", name: "구보리스", job: "보리스", calcType: "MATK" }]
});
const restored = sandbox.TWState.getActiveProfile();

console.log(JSON.stringify({
  S1_allowedStyles: s1,
  S2_tichielMatk: {
    weaponSubTypes: Array.from(new Set(tichielWeapons)),
    kingdomPrefixes: Array.from(new Set(tichielArmors)),
    ok: Array.from(new Set(tichielWeapons)).join(",") === "스태프" && Array.from(new Set(tichielArmors)).join(",") === "총명한"
  },
  S2_isoletMr: {
    weaponSubTypes: Array.from(new Set(isoletWeapons)),
    wristSubTypes: Array.from(new Set(isoletWrists)),
    ok: Array.from(new Set(isoletWeapons)).join(",") === "마법검" && Array.from(new Set(isoletWrists)).join(",") === "마법검(sub)"
  },
  S3_legacyBackupMigration: {
    job: restored.job,
    attackStyle: restored.attackStyle,
    calcType: restored.calcType,
    ok: restored.attackStyle === "MBLADE" && restored.calcType === "MBLADE"
  }
}, null, 2));
'''
    res = subprocess.run([node_bin, "-e", verify_js, str(ROOT)], capture_output=True, text=True)
    if res.returncode != 0:
        print("VERIFY ERROR:", res.stderr, file=sys.stderr)
        sys.exit(1)
    print("\n=== Step 4 시나리오 1~3 자동 검증 결과 ===")
    print(res.stdout.strip())


def main() -> int:
    try:
        patch_index_html()
        patch_state_js()
        patch_app_js()
        patch_items_db_js()
        patch_calc_js()
        patch_my_build_js()
        run_node_verifications()
    except Exception as exc:
        print(f"ERROR: {exc}", file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main())