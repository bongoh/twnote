#!/usr/bin/env python3
"""All-in-one Patch:
1. Fix 3 bugs in my-build.js & state.js (MR baseMr enchant sync, calcType->skill sync, [E] default ability shift)
2. Expand bonus option slots from 1 line -> 3 lines (with backward-compatible migration)
3. Add In-Game '장착 능력치' 1:1 Diagnostic Bar (MR / DEF / ACC / EVA diff + 10-slot breakdown)
4. Add Local One-Click Backup & Auto-Restore (scripts/run_local.py, start_tw.command, saves/tw_backup.json + IndexedDB fallback)
"""

import os
import re
import shutil
import stat
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent


def replace_exact(src: str, old: str, new: str, label: str, count: int = 1) -> str:
    found = src.count(old)
    if found != count:
        raise RuntimeError(f"[{label}] 매칭 실패 (기대 {count}건, 실제 {found}건)")
    return src.replace(old, new, count)


def patch_state_js() -> None:
    p = ROOT / "js" / "state.js"
    src = p.read_text(encoding="utf-8")

    # 1) Add _wasFreshLoad & local backup constants
    if "_wasFreshLoad" not in src:
        src = replace_exact(
            src,
            "  var _state = null;",
            '  var _state = null;\n  var _wasFreshLoad = false;\n  var LOCAL_BACKUP_API = "/api/local-backup";\n  var IDB_NAME = "tw_db_local_backup_v1";\n  var IDB_STORE = "snapshots";\n  var IDB_KEY = "latest";',
            "state.vars",
        )

    # 2) createDefaultBuildPreset: 3-line options + ingameCheck + 0 default dex/agi flat
    if "options: [" not in src:
        src = replace_exact(
            src,
            '''        abilities: [
          { id: "", addIdx: -1, addVal: 0 },
          { id: "", addIdx: -1, addVal: 0 }
        ],
        optionId: "",
        optionVal: 0''',
            '''        abilities: [
          { id: "", addIdx: -1, addVal: 0 },
          { id: "", addIdx: -1, addVal: 0 }
        ],
        options: [
          { id: "", val: 0 },
          { id: "", val: 0 },
          { id: "", val: 0 }
        ],
        optionId: "",
        optionVal: 0''',
            "state.createDefaultBuildPreset.options3",
        )

    src = src.replace("        dexFlat: 200,", "        dexFlat: 0,", 1)
    src = src.replace("        agiFlat: 200,", "        agiFlat: 0,", 1)

    if "ingameCheck:" not in src:
        src = replace_exact(
            src,
            '''      extra: {
        atk: 0,
        series: 0,
        add: 0,
        siena: 0,
        crit: 0,
        final: 0,
        taken: 0,
        statRed: 0
      },
      slots: slots''',
            '''      extra: {
        atk: 0,
        series: 0,
        add: 0,
        siena: 0,
        crit: 0,
        final: 0,
        taken: 0,
        statRed: 0
      },
      ingameCheck: {
        open: false,
        mr: 0,
        def: 0,
        acc: 0,
        eva: 0
      },
      slots: slots''',
            "state.createDefaultBuildPreset.ingameCheck",
        )

    # 3) normalizeBuildPreset: 3-line options migration + ingameCheck
    if "var optRawArr = Array.isArray(s.options)" not in src:
        src = replace_exact(
            src,
            '''      slots[sk] = {
        enabled: typeof s.enabled === "boolean" ? s.enabled : true,
        itemId: typeof s.itemId === "string" ? s.itemId.trim() : "",
        enchantMode: TW_ENCHANT_MODES.indexOf(s.enchantMode) >= 0 ? s.enchantMode : "primary_max",
        polished: Boolean(s.polished),
        baseP: Math.max(0, toFiniteNumber(s.baseP, 0)),
        enchP: Math.max(0, toFiniteNumber(s.enchP, 0)),
        baseS: Math.max(0, toFiniteNumber(s.baseS, 0)),
        enchS: Math.max(0, toFiniteNumber(s.enchS, 0)),
        enhanceLevel: Math.min(15, Math.max(0, toFiniteNumber(s.enhanceLevel, 0))),
        baseAcc: Math.max(0, toFiniteNumber(s.baseAcc, 0)),
        baseCrit: Math.max(0, toFiniteNumber(s.baseCrit, 0)),
        baseDef: Math.max(0, toFiniteNumber(s.baseDef, 0)),
        baseMr: Math.max(0, toFiniteNumber(s.baseMr, 0)),
        baseEva: Math.max(0, toFiniteNumber(s.baseEva, 0)),
        sienaPct: Math.max(0, toFiniteDec(s.sienaPct, 0, 2)),
        abilities: abilities,
        optionId: typeof s.optionId === "string" ? s.optionId.trim() : "",
        optionVal: Math.max(0, toFiniteDec(s.optionVal, 0, 2))
      };''',
            '''      var optRawArr = Array.isArray(s.options) ? s.options : null;
      var normOpts = [];
      for (var oi = 0; oi < 3; oi++) {
        if (optRawArr && optRawArr[oi] && typeof optRawArr[oi] === "object") {
          normOpts.push({
            id: typeof optRawArr[oi].id === "string" ? optRawArr[oi].id.trim() : "",
            val: Math.max(0, toFiniteDec(optRawArr[oi].val, 0, 2))
          });
        } else if (!optRawArr && oi === 0 && typeof s.optionId === "string" && s.optionId.trim()) {
          normOpts.push({
            id: s.optionId.trim(),
            val: Math.max(0, toFiniteDec(s.optionVal, 0, 2))
          });
        } else {
          normOpts.push({ id: "", val: 0 });
        }
      }
      slots[sk] = {
        enabled: typeof s.enabled === "boolean" ? s.enabled : true,
        itemId: typeof s.itemId === "string" ? s.itemId.trim() : "",
        enchantMode: TW_ENCHANT_MODES.indexOf(s.enchantMode) >= 0 ? s.enchantMode : "primary_max",
        polished: Boolean(s.polished),
        baseP: Math.max(0, toFiniteNumber(s.baseP, 0)),
        enchP: Math.max(0, toFiniteNumber(s.enchP, 0)),
        baseS: Math.max(0, toFiniteNumber(s.baseS, 0)),
        enchS: Math.max(0, toFiniteNumber(s.enchS, 0)),
        enhanceLevel: Math.min(15, Math.max(0, toFiniteNumber(s.enhanceLevel, 0))),
        baseAcc: Math.max(0, toFiniteNumber(s.baseAcc, 0)),
        baseCrit: Math.max(0, toFiniteNumber(s.baseCrit, 0)),
        baseDef: Math.max(0, toFiniteNumber(s.baseDef, 0)),
        baseMr: Math.max(0, toFiniteNumber(s.baseMr, 0)),
        baseEva: Math.max(0, toFiniteNumber(s.baseEva, 0)),
        sienaPct: Math.max(0, toFiniteDec(s.sienaPct, 0, 2)),
        abilities: abilities,
        options: normOpts,
        optionId: normOpts[0].id,
        optionVal: normOpts[0].val
      };''',
            "state.normalizeBuildPreset.options3",
        )

    if "var igRaw = p.ingameCheck" not in src:
        src = replace_exact(
            src,
            '    var petSkRaw = petRaw.skills && typeof petRaw.skills === "object" ? petRaw.skills : {};\n'
            '    var psRaw = p.passives && typeof p.passives === "object" ? p.passives : {};\n'
            '    var exRaw = p.extra && typeof p.extra === "object" ? p.extra : {};\n'
            '    var slRaw = p.slots && typeof p.slots === "object" ? p.slots : {};',
            '    var petSkRaw = petRaw.skills && typeof petRaw.skills === "object" ? petRaw.skills : {};\n'
            '    var psRaw = p.passives && typeof p.passives === "object" ? p.passives : {};\n'
            '    var exRaw = p.extra && typeof p.extra === "object" ? p.extra : {};\n'
            '    var igRaw = p.ingameCheck && typeof p.ingameCheck === "object" ? p.ingameCheck : {};\n'
            '    var slRaw = p.slots && typeof p.slots === "object" ? p.slots : {};',
            "state.normalizeBuildPreset.igRaw",
        )
        src = replace_exact(
            src,
            '''        taken: toFiniteDec(exRaw.taken, 0, 2),
        statRed: toFiniteDec(exRaw.statRed, 0, 2)
      },
      slots: slots''',
            '''        taken: toFiniteDec(exRaw.taken, 0, 2),
        statRed: toFiniteDec(exRaw.statRed, 0, 2)
      },
      ingameCheck: {
        open: Boolean(igRaw.open),
        mr: Math.max(0, toFiniteNumber(igRaw.mr, 0)),
        def: Math.max(0, toFiniteNumber(igRaw.def, 0)),
        acc: Math.max(0, toFiniteNumber(igRaw.acc, 0)),
        eva: Math.max(0, toFiniteNumber(igRaw.eva, 0))
      },
      slots: slots''',
            "state.normalizeBuildPreset.igReturn",
        )

    # 4) rankOptIdx in build state
    if "rankOptIdx:" not in src:
        src = replace_exact(
            src,
            "      rankSlotIdx: 0,",
            "      rankSlotIdx: 0,\n      rankOptIdx: 0,",
            "state.createDefaultBuildState.rankOptIdx",
        )
        src = replace_exact(
            src,
            "      rankSlotIdx: Number(b.rankSlotIdx) === 1 ? 1 : 0,",
            "      rankSlotIdx: Number(b.rankSlotIdx) === 1 ? 1 : 0,\n      rankOptIdx: [0, 1, 2].indexOf(Number(b.rankOptIdx)) >= 0 ? Number(b.rankOptIdx) : 0,",
            "state.normalizeBuildState.rankOptIdx",
        )

    # 5) Track updatedAt in save() / load() / importBackup() + IndexedDB & Local Server Backup API
    if "function saveLocalBackup" not in src:
        src = replace_exact(
            src,
            '''  function save() {
    if (!_state) return;
    try {
      global.localStorage.setItem(STORAGE_KEY, JSON.stringify(_state));
    } catch (_) {
      // Ignore quota or private-mode errors safely
    }
  }''',
            '''  function save(opts) {
    if (!_state) return;
    if (!opts || !opts.preserveTimestamp) {
      _state.updatedAt = new Date().toISOString();
    }
    try {
      global.localStorage.setItem(STORAGE_KEY, JSON.stringify(_state));
    } catch (_) {
      // Ignore quota or private-mode errors safely
    }
  }''',
            "state.save.timestamp",
        )

        src = replace_exact(
            src,
            '''      _state = {
        schemaVersion: SCHEMA_VERSION,
        activeProfileId: activeExists ? raw.activeProfileId : profiles[0].id,
        theme: raw.theme === "dark" ? "dark" : "light",
        profiles: profiles
      };
    } else {
      _state = migrateFromV3(questsDb, refDate);
      save();
    }''',
            '''      _wasFreshLoad = false;
      _state = {
        schemaVersion: SCHEMA_VERSION,
        updatedAt: typeof raw.updatedAt === "string" ? raw.updatedAt : "",
        activeProfileId: activeExists ? raw.activeProfileId : profiles[0].id,
        theme: raw.theme === "dark" ? "dark" : "light",
        profiles: profiles
      };
    } else {
      _wasFreshLoad = true;
      _state = migrateFromV3(questsDb, refDate);
      save({ preserveTimestamp: true });
    }''',
            "state.load.freshTrack",
        )

        src = replace_exact(
            src,
            '''    _state = {
      schemaVersion: SCHEMA_VERSION,
      activeProfileId: activeExists ? jsonObj.activeProfileId : profiles[0].id,
      theme: jsonObj.theme === "dark" ? "dark" : "light",
      profiles: profiles
    };
    save();''',
            '''    _wasFreshLoad = false;
    _state = {
      schemaVersion: SCHEMA_VERSION,
      updatedAt: typeof jsonObj.exportedAt === "string" && jsonObj.exportedAt ? jsonObj.exportedAt : new Date().toISOString(),
      activeProfileId: activeExists ? jsonObj.activeProfileId : profiles[0].id,
      theme: jsonObj.theme === "dark" ? "dark" : "light",
      profiles: profiles
    };
    save({ preserveTimestamp: true });''',
            "state.importBackup.timestamp",
        )

        local_backup_code = r'''
  function openBackupIdb() {
    return new Promise(function (resolve, reject) {
      if (!global.indexedDB) return reject(new Error("indexedDB unavailable"));
      try {
        var req = global.indexedDB.open(IDB_NAME, 1);
        req.onupgradeneeded = function () {
          var db = req.result;
          if (!db.objectStoreNames.contains(IDB_STORE)) {
            db.createObjectStore(IDB_STORE);
          }
        };
        req.onsuccess = function () { resolve(req.result); };
        req.onerror = function () { reject(req.error || new Error("idb open failed")); };
      } catch (err) {
        reject(err);
      }
    });
  }

  function idbWriteSnapshot(payload) {
    return openBackupIdb().then(function (db) {
      return new Promise(function (resolve, reject) {
        try {
          var tx = db.transaction(IDB_STORE, "readwrite");
          tx.objectStore(IDB_STORE).put(payload, IDB_KEY);
          tx.oncomplete = function () { db.close(); resolve(true); };
          tx.onerror = function () { db.close(); reject(tx.error || new Error("idb write failed")); };
        } catch (err) {
          db.close();
          reject(err);
        }
      });
    }).catch(function () { return false; });
  }

  function idbReadSnapshot() {
    return openBackupIdb().then(function (db) {
      return new Promise(function (resolve) {
        try {
          var tx = db.transaction(IDB_STORE, "readonly");
          var req = tx.objectStore(IDB_STORE).get(IDB_KEY);
          req.onsuccess = function () { db.close(); resolve(req.result || null); };
          req.onerror = function () { db.close(); resolve(null); };
        } catch (_) {
          db.close();
          resolve(null);
        }
      });
    }).catch(function () { return null; });
  }

  function canUseLocalBackupApi() {
    try {
      return Boolean(global.fetch && global.location && /^https?:$/i.test(global.location.protocol));
    } catch (_) {
      return false;
    }
  }

  function fetchWithTimeout(url, options, ms) {
    return new Promise(function (resolve, reject) {
      var done = false;
      var timer = global.setTimeout ? global.setTimeout(function () {
        if (!done) { done = true; reject(new Error("timeout")); }
      }, ms || 1500) : null;
      global.fetch(url, options).then(function (res) {
        if (timer && global.clearTimeout) global.clearTimeout(timer);
        if (!done) { done = true; resolve(res); }
      }).catch(function (err) {
        if (timer && global.clearTimeout) global.clearTimeout(timer);
        if (!done) { done = true; reject(err); }
      });
    });
  }

  function parseIsoMs(str) {
    if (!str || typeof str !== "string") return 0;
    var t = Date.parse(str);
    return Number.isFinite(t) ? t : 0;
  }

  async function saveLocalBackup() {
    var payload = exportBackup();
    if (_state) {
      _state.updatedAt = payload.exportedAt;
      save({ preserveTimestamp: true });
    }
    var idbOk = await idbWriteSnapshot(payload);
    var fileOk = false;
    var savedPath = "";
    if (canUseLocalBackupApi()) {
      try {
        var res = await fetchWithTimeout(LOCAL_BACKUP_API, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload)
        }, 2000);
        if (res && res.ok) {
          var j = await res.json();
          if (j && j.ok) {
            fileOk = true;
            savedPath = j.path || "saves/tw_backup.json";
          }
        }
      } catch (_) {
        // Static host or no local server -> IndexedDB snapshot still saved
      }
    }
    return {
      ok: fileOk || idbOk,
      fileSaved: fileOk,
      idbSaved: idbOk,
      path: savedPath,
      exportedAt: payload.exportedAt
    };
  }

  async function readBestLocalBackup() {
    if (canUseLocalBackupApi()) {
      try {
        var res = await fetchWithTimeout(LOCAL_BACKUP_API, { cache: "no-store" }, 1500);
        if (res && res.ok) {
          var j = await res.json();
          if (j && j.exists && j.data && Array.isArray(j.data.profiles) && j.data.profiles.length > 0) {
            return { data: j.data, source: j.path || "saves/tw_backup.json", isFile: true };
          }
        }
      } catch (_) {}
    }
    var snap = await idbReadSnapshot();
    if (snap && Array.isArray(snap.profiles) && snap.profiles.length > 0) {
      return { data: snap, source: "브라우저 로컬 스냅샷", isFile: false };
    }
    return null;
  }

  async function tryAutoRestoreBackup() {
    var best = await readBestLocalBackup();
    if (!best || !best.data) return { restored: false };
    var curMs = parseIsoMs(_state && _state.updatedAt);
    var bkMs = parseIsoMs(best.data.exportedAt);
    // Restore automatically if localStorage was empty/fresh OR local file backup is strictly newer (> 2s)
    var shouldRestore = _wasFreshLoad || (best.isFile && bkMs > curMs + 2000);
    if (!shouldRestore) return { restored: false, availableSource: best.source, exportedAt: best.data.exportedAt || "" };
    importBackup(best.data);
    return { restored: true, source: best.source, exportedAt: best.data.exportedAt || "" };
  }

  async function restoreLastBackup() {
    var best = await readBestLocalBackup();
    if (!best || !best.data) {
      throw new Error("저장된 로컬 백업이 없습니다. 먼저 [로컬 백업 저장]을 눌러 백업을 만들어 주세요.");
    }
    importBackup(best.data);
    return { restored: true, source: best.source, exportedAt: best.data.exportedAt || "" };
  }
'''
        src = replace_exact(
            src,
            "  global.TWState = {",
            local_backup_code + "\n  global.TWState = {",
            "state.insertLocalBackupFns",
        )
        src = replace_exact(
            src,
            "    exportBackup: exportBackup,\n    importBackup: importBackup",
            "    exportBackup: exportBackup,\n    importBackup: importBackup,\n    saveLocalBackup: saveLocalBackup,\n    restoreLastBackup: restoreLastBackup,\n    tryAutoRestoreBackup: tryAutoRestoreBackup",
            "state.exportLocalBackupFns",
        )

    p.write_text(src, encoding="utf-8")
    print("OK: js/state.js patched (3-line options + ingameCheck + Local Backup/Auto-Restore API)")


def patch_my_build_js() -> None:
    p = ROOT / "js" / "my-build.js"
    src = p.read_text(encoding="utf-8")

    # 1) Add getSlotOptions helper
    if "function getSlotOptions(" not in src:
        helper = '''
  function getSlotOptions(slotObj) {
    if (!slotObj) return [{ id: "", val: 0 }, { id: "", val: 0 }, { id: "", val: 0 }];
    if (!Array.isArray(slotObj.options) || slotObj.options.length < 3) {
      var prev = Array.isArray(slotObj.options) ? slotObj.options : [];
      var out = [];
      for (var i = 0; i < 3; i++) {
        if (prev[i] && typeof prev[i] === "object") {
          out.push({ id: String(prev[i].id || ""), val: Number(prev[i].val) || 0 });
        } else if (i === 0 && slotObj.optionId) {
          out.push({ id: String(slotObj.optionId), val: Number(slotObj.optionVal) || 0 });
        } else {
          out.push({ id: "", val: 0 });
        }
      }
      slotObj.options = out;
    }
    return slotObj.options;
  }
'''
        src = replace_exact(
            src,
            "  function getOptionById(id) {",
            helper + "\n  function getOptionById(id) {",
            "mybuild.getSlotOptions",
        )

    # 2) applyItemToBuildSlot: fix isNewItem defaultAbility shift & MR baseMr enchant sync
    old_apply = '''  function applyItemToBuildSlot(slotObj, item, typeCfg, mode) {
    /* auto_apply_defaultEnchantMode */
    if (item && slotObj && slotObj.itemId !== item.id && item.defaultEnchantMode) {
      mode = item.defaultEnchantMode;
    }
    if (!slotObj || !item || !typeCfg) return;
    if (item.fixedSpec) mode = "none";
    var resolvedMode = ENCHANT_PRESET_KEYS.indexOf(mode) >= 0
      ? mode
      : (ENCHANT_PRESET_KEYS.indexOf(slotObj.enchantMode) >= 0 ? slotObj.enchantMode : "primary_max");

    var base = item.baseStats || {};
    var max = item.maxStats || base;
    function readBase(k) { return Math.max(0, Math.round(Number(base[k]) || 0)); }
    function readMax(k) {
      var bVal = readBase(k);
      var mRaw = max[k] !== undefined ? Number(max[k]) : bVal;
      return Math.max(bVal, Math.round(Number.isFinite(mRaw) ? mRaw : bVal));
    }

    var b1 = readBase(typeCfg.primaryKey);
    var b2 = readBase(typeCfg.secondaryKey);
    var m1 = readMax(typeCfg.primaryKey);
    var m2 = readMax(typeCfg.secondaryKey);
    var bAcc = readBase("명중"), mAcc = readMax("명중");
    var bCrit = readBase("크리티컬"), mCrit = readMax("크리티컬");
    var bDef = readBase("물리방어"), mDef = readMax("물리방어");
    var bMr = readBase("마법방어"), mMr = readMax("마법방어");
    var bEva = readBase("회피"), mEva = readMax("회피");

    slotObj.itemId = item.id;
    if (Number(item.defaultEnhance) > 0) {
      slotObj.enhanceLevel = Math.min(15, Math.max(0, Math.round(Number(item.defaultEnhance))));
    } else if (!Number.isFinite(Number(slotObj.enhanceLevel))) {
      slotObj.enhanceLevel = 0;
    }
    if (Array.isArray(item.defaultAbilities) && item.defaultAbilities.length && Array.isArray(slotObj.abilities)) {
      if (!slotObj.abilities[0] || !slotObj.abilities[0].id) {
        var defAbObj = _abilities.find(function (a) { return a.id === item.defaultAbilities[0]; });
        if (defAbObj) {
          var b0 = defAbObj.parsedBase && defAbObj.parsedBase[0] ? defAbObj.parsedBase[0].max : 0;
          var a0 = defAbObj.parsedAdd && defAbObj.parsedAdd[0] ? defAbObj.parsedAdd[0].max : 0;
          slotObj.abilities[0] = { id: defAbObj.id, baseVal: b0, addIdx: (defAbObj.parsedAdd && defAbObj.parsedAdd.length ? 0 : -1), addVal: a0 };
        }
      }
    }
    slotObj.enchantMode = resolvedMode;
    slotObj.baseP = b1;
    slotObj.baseS = b2;

    if (resolvedMode === "none") {
      slotObj.enchP = 0;
      slotObj.enchS = 0;
      slotObj.baseAcc = bAcc;
      slotObj.baseCrit = bCrit;
      slotObj.baseDef = bDef;
      slotObj.baseMr = bMr;
      slotObj.baseEva = bEva;
    } else if (resolvedMode === "primary_max") {
      slotObj.enchP = Math.max(0, m1 - b1);
      slotObj.enchS = 0;
      slotObj.baseAcc = bAcc;
      slotObj.baseCrit = bCrit;
      slotObj.baseDef = bDef;
      slotObj.baseMr = bMr;
      slotObj.baseEva = bEva;
    } else if (resolvedMode === "hybrid_max") {
      slotObj.enchP = Math.max(0, m1 - b1);
      slotObj.enchS = Math.max(0, m2 - b2);
      slotObj.baseAcc = bAcc;
      slotObj.baseCrit = bCrit;
      slotObj.baseDef = bDef;
      slotObj.baseMr = bMr;
      slotObj.baseEva = bEva;
    } else if (resolvedMode === "acc_crit_max") {
      slotObj.enchP = Math.max(0, m1 - b1);
      slotObj.enchS = 0;
      slotObj.baseAcc = mAcc;
      slotObj.baseCrit = mCrit;
      slotObj.baseDef = bDef;
      slotObj.baseMr = bMr;
      slotObj.baseEva = bEva;
    } else {
      // full_max
      slotObj.enchP = Math.max(0, m1 - b1);
      slotObj.enchS = Math.max(0, m2 - b2);
      slotObj.baseAcc = mAcc;
      slotObj.baseCrit = mCrit;
      slotObj.baseDef = mDef;
      slotObj.baseMr = mMr;
      slotObj.baseEva = mEva;
    }
  }'''

    new_apply = '''  function applyItemToBuildSlot(slotObj, item, typeCfg, mode) {
    if (!slotObj || !item || !typeCfg) return;
    var isNewItem = slotObj.itemId !== item.id;
    /* auto_apply_defaultEnchantMode */
    if (isNewItem && item.defaultEnchantMode) {
      mode = item.defaultEnchantMode;
    }
    if (item.fixedSpec) mode = "none";
    var resolvedMode = ENCHANT_PRESET_KEYS.indexOf(mode) >= 0
      ? mode
      : (ENCHANT_PRESET_KEYS.indexOf(slotObj.enchantMode) >= 0 ? slotObj.enchantMode : "primary_max");

    var base = item.baseStats || {};
    var max = item.maxStats || base;
    function readBase(k) { return Math.max(0, Math.round(Number(base[k]) || 0)); }
    function readMax(k) {
      var bVal = readBase(k);
      var mRaw = max[k] !== undefined ? Number(max[k]) : bVal;
      return Math.max(bVal, Math.round(Number.isFinite(mRaw) ? mRaw : bVal));
    }

    var b1 = readBase(typeCfg.primaryKey);
    var b2 = readBase(typeCfg.secondaryKey);
    var m1 = readMax(typeCfg.primaryKey);
    var m2 = readMax(typeCfg.secondaryKey);
    var bAcc = readBase("명중"), mAcc = readMax("명중");
    var bCrit = readBase("크리티컬"), mCrit = readMax("크리티컬");
    var bDef = readBase("물리방어"), mDef = readMax("물리방어");
    var bMr = readBase("마법방어"), mMr = readMax("마법방어");
    var bEva = readBase("회피"), mEva = readMax("회피");

    slotObj.itemId = item.id;
    if (Number(item.defaultEnhance) > 0) {
      slotObj.enhanceLevel = Math.min(15, Math.max(0, Math.round(Number(item.defaultEnhance))));
    } else if (!Number.isFinite(Number(slotObj.enhanceLevel))) {
      slotObj.enhanceLevel = 0;
    }
    if (Array.isArray(item.defaultAbilities) && item.defaultAbilities.length && Array.isArray(slotObj.abilities)) {
      var defAbId = item.defaultAbilities[0];
      var hasAlready = slotObj.abilities.some(function (a) { return a && a.id === defAbId; });
      if (!hasAlready) {
        var defAbObj = _abilities.find(function (a) { return a.id === defAbId; });
        if (defAbObj) {
          var b0 = defAbObj.parsedBase && defAbObj.parsedBase[0] ? defAbObj.parsedBase[0].max : 0;
          var a0 = defAbObj.parsedAdd && defAbObj.parsedAdd[0] ? defAbObj.parsedAdd[0].max : 0;
          var newAbEntry = { id: defAbObj.id, baseVal: b0, addIdx: (defAbObj.parsedAdd && defAbObj.parsedAdd.length ? 0 : -1), addVal: a0 };
          if (!slotObj.abilities[0] || !slotObj.abilities[0].id) {
            slotObj.abilities[0] = newAbEntry;
          } else if (isNewItem && (!slotObj.abilities[1] || !slotObj.abilities[1].id)) {
            slotObj.abilities[1] = slotObj.abilities[0];
            slotObj.abilities[0] = newAbEntry;
          }
        }
      }
    }
    slotObj.enchantMode = resolvedMode;
    slotObj.baseP = b1;
    slotObj.baseS = b2;

    if (resolvedMode === "none") {
      slotObj.enchP = 0;
      slotObj.enchS = 0;
      slotObj.baseAcc = bAcc;
      slotObj.baseCrit = bCrit;
      slotObj.baseDef = bDef;
      slotObj.baseMr = bMr;
      slotObj.baseEva = bEva;
    } else if (resolvedMode === "primary_max") {
      slotObj.enchP = Math.max(0, m1 - b1);
      slotObj.enchS = 0;
      slotObj.baseAcc = bAcc;
      slotObj.baseCrit = bCrit;
      slotObj.baseDef = bDef;
      slotObj.baseMr = bMr;
      slotObj.baseEva = bEva;
    } else if (resolvedMode === "hybrid_max") {
      slotObj.enchP = Math.max(0, m1 - b1);
      slotObj.enchS = Math.max(0, m2 - b2);
      slotObj.baseAcc = bAcc;
      slotObj.baseCrit = bCrit;
      slotObj.baseDef = bDef;
      slotObj.baseMr = bMr;
      slotObj.baseEva = bEva;
    } else if (resolvedMode === "acc_crit_max") {
      slotObj.enchP = Math.max(0, m1 - b1);
      slotObj.enchS = 0;
      slotObj.baseAcc = mAcc;
      slotObj.baseCrit = mCrit;
      slotObj.baseDef = bDef;
      slotObj.baseMr = bMr;
      slotObj.baseEva = bEva;
    } else {
      // full_max
      slotObj.enchP = Math.max(0, m1 - b1);
      slotObj.enchS = Math.max(0, m2 - b2);
      slotObj.baseAcc = mAcc;
      slotObj.baseCrit = mCrit;
      slotObj.baseDef = mDef;
      slotObj.baseMr = mMr;
      slotObj.baseEva = mEva;
    }

    // Keep baseMr display consistent with enchanted MR when MR is primary or secondary
    if (typeCfg.primaryKey === "마법방어") {
      slotObj.baseMr = Math.max(slotObj.baseMr, b1 + slotObj.enchP);
    } else if (typeCfg.secondaryKey === "마법방어") {
      slotObj.baseMr = Math.max(slotObj.baseMr, b2 + slotObj.enchS);
    }
  }'''

    src = replace_exact(src, old_apply, new_apply, "mybuild.applyItemToBuildSlot")

    # 3) repairStaleEventSlots: also sync stale MR display (baseMr < baseP + enchP)
    old_repair = '''      if (!it || !it.defaultEnchantMode || s.enchantMode !== 'none') return;
      if (Number(s.enchP) !== 0 || !it.baseStats || !it.maxStats) return;
      for (var i = 0; i < keys.length; i++) {
        var k = keys[i];
        var bVal = Number(it.baseStats[k]) || 0;
        var mVal = Number(it.maxStats[k]) || 0;
        if (mVal > bVal && Number(s.baseP) === mVal) {
          s.enchantMode = it.defaultEnchantMode;
          s.baseP = bVal;
          s.enchP = mVal - bVal;
          changed = true;
          break;
        }
      }'''
    new_repair = '''      if (!it) return;
      if (it.defaultEnchantMode && s.enchantMode === 'none' && Number(s.enchP) === 0 && it.baseStats && it.maxStats) {
        for (var i = 0; i < keys.length; i++) {
          var k = keys[i];
          var bVal = Number(it.baseStats[k]) || 0;
          var mVal = Number(it.maxStats[k]) || 0;
          if (mVal > bVal && Number(s.baseP) === mVal) {
            s.enchantMode = it.defaultEnchantMode;
            s.baseP = bVal;
            s.enchP = mVal - bVal;
            changed = true;
            break;
          }
        }
      }
      if (preset.calcType === "MR" && s.enchantMode !== "custom") {
        var mrTarget = (Number(s.baseP) || 0) + (Number(s.enchP) || 0);
        if (mrTarget > 0 && Number(s.baseMr) < mrTarget) {
          s.baseMr = mrTarget;
          changed = true;
        }
      }'''
    src = replace_exact(src, old_repair, new_repair, "mybuild.repairStaleEventSlots")

    # 4) evaluateBuild: 3-line bonus options + equipOnly totals for 1:1 in-game diagnostic
    old_opt_eval = '''      var sOpt = {};
      if (s.optionId) {
        var opt = getOptionById(s.optionId);
        if (opt) {
          var pm = parseOptionMeta(opt);
          var userVal = Number(s.optionVal) > 0 ? Number(s.optionVal) : 0;
          (pm.effects || []).forEach(function (eff, effIdx) {
            var mag = (effIdx === 0 && userVal > 0) ? userVal : eff.max;
            applyStatDelta(sOpt, eff.stat, mag * (eff.sign || 1));
          });
        }
      }'''
    new_opt_eval = '''      var sOpt = {};
      var slotOptArr = getSlotOptions(s);
      for (var oi = 0; oi < slotOptArr.length; oi++) {
        var optEntry = slotOptArr[oi];
        if (!optEntry || !optEntry.id) continue;
        var opt = getOptionById(optEntry.id);
        if (!opt) continue;
        var pm = parseOptionMeta(opt);
        var userVal = Number(optEntry.val) > 0 ? Number(optEntry.val) : 0;
        (pm.effects || []).forEach(function (eff, effIdx) {
          var mag = (effIdx === 0 && userVal > 0) ? userVal : eff.max;
          applyStatDelta(sOpt, eff.stat, mag * (eff.sign || 1));
        });
      }'''
    src = replace_exact(src, old_opt_eval, new_opt_eval, "mybuild.eval.options3")

    old_slot_bd = '''      slotBreakdown[sk] = {
        enabled: enabled,
        effP: sP,
        effS: sS,
        acc: sAcc,
        crit: sCrit,
        coeff: sCoeff,
        abilStats: sAbil,
        optStats: sOpt
      };'''
    new_slot_bd = '''      var sMrDisp = Number(s.baseMr) || 0;
      if (typeCfg.primaryKey === "마법방어") sMrDisp = Math.max(sMrDisp, bp + ep);
      else if (typeCfg.secondaryKey === "마법방어") sMrDisp = Math.max(sMrDisp, bs + es);
      sMrDisp += (sAbil.mr || 0) + (sOpt.mr || 0);
      var sDefDisp = (Number(s.baseDef) || 0) + (sAbil.def || 0) + (sOpt.def || 0);
      var sEvaDisp = (Number(s.baseEva) || 0) + (sAbil.eva || 0) + (sOpt.eva || 0);
      slotBreakdown[sk] = {
        enabled: enabled,
        effP: sP,
        effS: sS,
        acc: sAcc,
        crit: sCrit,
        mr: sMrDisp,
        def: sDefDisp,
        eva: sEvaDisp,
        coeff: sCoeff,
        abilStats: sAbil,
        optStats: sOpt
      };'''
    src = replace_exact(src, old_slot_bd, new_slot_bd, "mybuild.eval.slotBreakdown")

    src = replace_exact(
        src,
        '''        equipTotalAcc: equipTotalAcc,
        equipTotalCrit: equipTotalCrit,
        innerAcc: innerAcc,
        innerCrit: innerCrit''',
        '''        equipTotalAcc: equipTotalAcc,
        equipTotalCrit: equipTotalCrit,
        equipOnlyMr: equipMr + (abilTotals.mr || 0) + (optTotals.mr || 0),
        equipOnlyDef: equipDef + (abilTotals.def || 0) + (optTotals.def || 0),
        equipOnlyAcc: equipTotalAcc + innerAcc + (Number(sb.accFlat) || 0),
        equipOnlyEva: equipEva + (abilTotals.eva || 0) + (optTotals.eva || 0) + (petTotals.eva || 0),
        innerAcc: innerAcc,
        innerCrit: innerCrit''',
        "mybuild.eval.equipOnlyTotals",
    )

    # 5) rankOptionsForSlot: support optIdx (0/1/2)
    old_rank_opt = '''  function rankOptionsForSlot(preset, slotKey, sortBy) {
    var baseEval = evaluateBuild(preset);
    var baseRaw = Math.max(1, baseEval.damage.rawTotalSkillDmg);
    var curOptId = (preset.slots && preset.slots[slotKey] && preset.slots[slotKey].optionId) || "";
    var candidates = getOptionsForSlot(slotKey);

    var rows = candidates.map(function (op) {
      var sim = clone(preset);
      var targetSlot = sim.slots[slotKey];
      targetSlot.enabled = true;
      var pm = parseOptionMeta(op);
      targetSlot.optionId = op.id;
      targetSlot.optionVal = pm.max;'''
    new_rank_opt = '''  function rankOptionsForSlot(preset, slotKey, sortBy, optIdx) {
    var oIdx = [0, 1, 2].indexOf(Number(optIdx)) >= 0 ? Number(optIdx) : 0;
    var baseEval = evaluateBuild(preset);
    var baseRaw = Math.max(1, baseEval.damage.rawTotalSkillDmg);
    var curSlot = preset.slots && preset.slots[slotKey];
    var curArr = getSlotOptions(curSlot);
    var curOptId = (curArr[oIdx] && curArr[oIdx].id) || "";
    var candidates = getOptionsForSlot(slotKey);

    var rows = candidates.map(function (op) {
      var sim = clone(preset);
      var targetSlot = sim.slots[slotKey];
      targetSlot.enabled = true;
      var pm = parseOptionMeta(op);
      var simOpts = getSlotOptions(targetSlot);
      simOpts[oIdx] = { id: op.id, val: pm.max };
      targetSlot.optionId = simOpts[0].id;
      targetSlot.optionVal = simOpts[0].val;'''
    src = replace_exact(src, old_rank_opt, new_rank_opt, "mybuild.rankOptionsForSlot")

    # 6) renderLoadoutView: 3-line bonus options UI + In-Game 1:1 Diagnostic Bar
    old_opt_ui = '''      var slotOptions = getOptionsForSlot(sk);
      var optOpts = '<option value="">부가옵션 없음</option>' + slotOptions.map(function (op) {
        return '<option value="' + esc(op.id) + '"' + (op.id === s.optionId ? " selected" : "") + ">[" + esc(op.grade) + "] " + esc(op.text) + "</option>";
      }).join("");
      var curOpt = getOptionById(s.optionId);
      var optValHtml = "";
      if (curOpt) {
        var pm = parseOptionMeta(curOpt);
        optValHtml = '<input type="number" step="1" class="mb-mini-num" title="부가옵션 실제 수치" data-mb-slot="' + esc(sk) + '" data-mb-slot-field="optionVal" value="' + esc(Number(s.optionVal) > 0 ? s.optionVal : pm.max) + '" />';
      }'''
    new_opt_ui = '''      var slotOptions = getOptionsForSlot(sk);
      var curOptArr = getSlotOptions(s);
      var optRowsHtml = [0, 1, 2].map(function (oIdx) {
        var curE = curOptArr[oIdx] || { id: "", val: 0 };
        var optsHtml = '<option value="">부가옵션 ' + (oIdx + 1) + ' 없음</option>' + slotOptions.map(function (op) {
          return '<option value="' + esc(op.id) + '"' + (op.id === curE.id ? " selected" : "") + ">[" + esc(op.grade) + "] " + esc(op.text) + "</option>";
        }).join("");
        var cOpt = getOptionById(curE.id);
        var valInput = "";
        if (cOpt) {
          var pm3 = parseOptionMeta(cOpt);
          valInput = '<input type="number" step="1" class="mb-mini-num" title="부가옵션 ' + (oIdx + 1) + ' 실제 수치" data-mb-slot="' + esc(sk) + '" data-mb-opt-idx="' + oIdx + '" data-mb-opt-field="val" value="' + esc(Number(curE.val) > 0 ? curE.val : pm3.max) + '" />';
        }
        return (
          '<div class="mb-opt-row">' +
            '<span class="mb-opt-idx">' + (oIdx + 1) + '</span>' +
            '<select class="mb-select is-sm" data-mb-slot="' + esc(sk) + '" data-mb-opt-idx="' + oIdx + '" data-mb-opt-field="id">' + optsHtml + "</select>" +
            valInput +
          "</div>"
        );
      }).join("");'''
    src = replace_exact(src, old_opt_ui, new_opt_ui, "mybuild.render.opt3Prep")

    src = replace_exact(
        src,
        '''            '<div class="mb-opt-col">' +
              '<select class="mb-select" data-mb-slot="' + esc(sk) + '" data-mb-slot-field="optionId">' + optOpts + "</select>" +
              optValHtml +
            "</div>" +''',
        '''            '<div class="mb-opt-col">' + optRowsHtml + "</div>" +''',
        "mybuild.render.opt3Dom",
    )

    # In-Game 1:1 Diagnostic Bar inside Section 2
    diag_prep = '''    var ig = p.ingameCheck || { open: false, mr: 0, def: 0, acc: 0, eva: 0 };
    var diagMetrics = [
      { key: "mr", label: "마법 방어 (장착)", ingame: Number(ig.mr) || 0, tool: Math.round(ev.totals.equipOnlyMr || 0), breakdown: SLOTS.map(function (sk) { var b0 = ev.slotBreakdown[sk]; return b0 && b0.enabled && b0.mr > 0 ? (sk + " " + Math.round(b0.mr)) : ""; }).filter(Boolean).join(" · ") },
      { key: "def", label: "물리 방어 (장착)", ingame: Number(ig.def) || 0, tool: Math.round(ev.totals.equipOnlyDef || 0), breakdown: SLOTS.map(function (sk) { var b0 = ev.slotBreakdown[sk]; return b0 && b0.enabled && b0.def > 0 ? (sk + " " + Math.round(b0.def)) : ""; }).filter(Boolean).join(" · ") },
      { key: "acc", label: "명중 보정 (장착+내실)", ingame: Number(ig.acc) || 0, tool: Math.round(ev.totals.equipOnlyAcc || 0), breakdown: "장비/어빌/펫 " + fmtNum(ev.totals.equipTotalAcc) + " + 내실 " + fmtNum(ev.totals.innerAcc) + (Number(p.statBuffs.accFlat) ? (" + 추가 " + fmtNum(p.statBuffs.accFlat)) : "") },
      { key: "eva", label: "회피 보정 (장착)", ingame: Number(ig.eva) || 0, tool: Math.round(ev.totals.equipOnlyEva || 0), breakdown: SLOTS.map(function (sk) { var b0 = ev.slotBreakdown[sk]; return b0 && b0.enabled && b0.eva > 0 ? (sk + " " + Math.round(b0.eva)) : ""; }).filter(Boolean).join(" · ") }
    ];
    var diagAccDiff = (Number(ig.acc) || 0) > 0 ? ((Number(ig.acc) || 0) - Math.round(ev.totals.equipOnlyAcc || 0)) : 0;
    var diagBodyHtml = ig.open
      ? (
          '<div class="mb-diag-inputs">' +
            '<label><span>인게임 마방(장착)</span><input type="number" min="0" data-mb-diag="mr" value="' + esc(ig.mr || 0) + '" placeholder="예: 1568" /></label>' +
            '<label><span>인게임 물방(장착)</span><input type="number" min="0" data-mb-diag="def" value="' + esc(ig.def || 0) + '" placeholder="예: 701" /></label>' +
            '<label><span>인게임 명중 보정</span><input type="number" min="0" data-mb-diag="acc" value="' + esc(ig.acc || 0) + '" placeholder="예: 634" /></label>' +
            '<label><span>인게임 회피 보정</span><input type="number" min="0" data-mb-diag="eva" value="' + esc(ig.eva || 0) + '" placeholder="예: 563" /></label>' +
            (diagAccDiff !== 0 ? '<button type="button" class="btn btn-sm btn-soft" data-mb-action="apply-acc-diff" data-diff="' + diagAccDiff + '">명중 오차(' + fmtSigned(diagAccDiff) + ') 기타 명중에 반영</button>' : "") +
          "</div>" +
          '<div class="mb-table-wrap"><table class="mb-table mb-diag-table"><thead><tr><th>항목</th><th>인게임 장착값</th><th>툴 합계</th><th>오차 (인게임-툴)</th><th>부위별 세부 합산 내역</th></tr></thead><tbody>' +
            diagMetrics.map(function (dm) {
              var diff = dm.ingame > 0 ? (dm.ingame - dm.tool) : null;
              var diffTxt = diff === null ? '<span class="meta-hint">미입력</span>' : (diff === 0 ? '<span class="mb-pill is-ok">일치 (0)</span>' : '<strong class="' + (diff > 0 ? "is-pos" : "is-neg") + '">' + fmtSigned(diff) + "</strong>");
              return "<tr><td><strong>" + dm.label + "</strong></td><td>" + (dm.ingame > 0 ? fmtNum(dm.ingame) : "-") + "</td><td>" + fmtNum(dm.tool) + "</td><td>" + diffTxt + '</td><td class="mb-diag-bd">' + esc(dm.breakdown || "-") + "</td></tr>";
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
'''
    src = replace_exact(
        src,
        "    // Pet Presets & Skills",
        diag_prep + "\n    // Pet Presets & Skills",
        "mybuild.render.diagPrep",
    )
    src = replace_exact(
        src,
        '''        '<div class="mb-slot-list">' + slotRowsHtml + "</div>" +''',
        '''        diagPanelHtml +
        '<div class="mb-slot-list">' + slotRowsHtml + "</div>" +''',
        "mybuild.render.diagInsert",
    )

    # 7) Option compare mode: add rankOptIdx (1/2/3줄) selector
    old_opt_cmp = '''    if (b.compareMode === "option") {
      var opRank = rankOptionsForSlot(p, b.rankSlot, b.rankSort);'''
    new_opt_cmp = '''    if (b.compareMode === "option") {
      var curOptIdx = [0, 1, 2].indexOf(Number(b.rankOptIdx)) >= 0 ? Number(b.rankOptIdx) : 0;
      var opRank = rankOptionsForSlot(p, b.rankSlot, b.rankSort, curOptIdx);'''
    src = replace_exact(src, old_opt_cmp, new_opt_cmp, "mybuild.compare.optIdx")

    src = replace_exact(
        src,
        '''      return (
        '<div class="mb-section-head"><h3>부가옵션 교체 효율 순위표 (' + esc(b.rankSlot) + " · " + opRank.rows.length + '종)</h3><span class="meta-hint">각 부가옵션의 최대 수치 기준으로 현재 스펙 대비 상승률을 계산합니다.</span></div>' +
        '<div class="mb-filter-bar">' +
          '<label><span>대상 부위</span><select class="mb-select" data-mb-rank="rankSlot">' + slotOpts + "</select></label>" +
          sortSelect +
        "</div>" +''',
        '''      return (
        '<div class="mb-section-head"><h3>부가옵션 교체 효율 순위표 (' + esc(b.rankSlot) + " · " + (curOptIdx + 1) + "번 줄 · " + opRank.rows.length + '종)</h3><span class="meta-hint">각 부가옵션의 최대 수치 기준으로 현재 스펙 대비 상승률을 계산합니다.</span></div>' +
        '<div class="mb-filter-bar">' +
          '<label><span>대상 부위</span><select class="mb-select" data-mb-rank="rankSlot">' + slotOpts + "</select></label>" +
          '<label><span>부가옵션 줄</span><select class="mb-select" data-mb-rank="rankOptIdx">' +
            '<option value="0"' + (curOptIdx === 0 ? " selected" : "") + ">1번 줄</option>" +
            '<option value="1"' + (curOptIdx === 1 ? " selected" : "") + ">2번 줄</option>" +
            '<option value="2"' + (curOptIdx === 2 ? " selected" : "") + ">3번 줄</option>" +
          "</select></label>" +
          sortSelect +
        "</div>" +''',
        "mybuild.compare.optIdxSelect",
    )

    # 8) Click actions: toggle-ingame-diag, apply-acc-diff, apply-option (3-line aware)
    old_apply_opt_act = '''      } else if (action === "apply-option") {
        var opObj = getOptionById(btn.dataset.optionId);
        if (!opObj) return;
        p.slots[b.rankSlot].enabled = true;
        p.slots[b.rankSlot].optionId = opObj.id;
        p.slots[b.rankSlot].optionVal = Number(btn.dataset.optionVal) || parseOptionMeta(opObj).max;
        saveBuildState(b);
        render();
        _callbacks.onToast(b.rankSlot + " 부가옵션 교체 완료", "success");
      }'''
    new_apply_opt_act = '''      } else if (action === "toggle-ingame-diag") {
        if (!p.ingameCheck || typeof p.ingameCheck !== "object") p.ingameCheck = { open: false, mr: 0, def: 0, acc: 0, eva: 0 };
        p.ingameCheck.open = !p.ingameCheck.open;
        saveBuildState(b);
        render();
      } else if (action === "apply-acc-diff") {
        var dAcc = Math.round(Number(btn.dataset.diff) || 0);
        if (dAcc !== 0) {
          p.inner.extraAcc = (Number(p.inner.extraAcc) || 0) + dAcc;
          saveBuildState(b);
          render();
          _callbacks.onToast("기타 명중에 " + fmtSigned(dAcc) + " 반영 완료 (인게임 명중 보정과 일치)", "success");
        }
      } else if (action === "apply-option") {
        var opObj = getOptionById(btn.dataset.optionId);
        if (!opObj) return;
        var tgtOptIdx = [0, 1, 2].indexOf(Number(b.rankOptIdx)) >= 0 ? Number(b.rankOptIdx) : 0;
        var tgtSlot = p.slots[b.rankSlot];
        tgtSlot.enabled = true;
        var tgtArr = getSlotOptions(tgtSlot);
        tgtArr[tgtOptIdx] = { id: opObj.id, val: Number(btn.dataset.optionVal) || parseOptionMeta(opObj).max };
        tgtSlot.optionId = tgtArr[0].id;
        tgtSlot.optionVal = tgtArr[0].val;
        saveBuildState(b);
        render();
        _callbacks.onToast(b.rankSlot + " 부가옵션 " + (tgtOptIdx + 1) + "번 줄 교체 완료", "success");
      }'''
    src = replace_exact(src, old_apply_opt_act, new_apply_opt_act, "mybuild.click.actions")

    # 9) Change handlers: rankOptIdx, mbDiag, mbOptField, calcType->skill sync, MR manual edit sync
    src = replace_exact(
        src,
        'if (rk === "rankSlotIdx" || rk === "compareA" || rk === "compareB") b[rk] = Number(el.value);',
        'if (rk === "rankSlotIdx" || rk === "rankOptIdx" || rk === "compareA" || rk === "compareB") b[rk] = Number(el.value);',
        "mybuild.change.rankOptIdx",
    )

    old_calc_change = '''        } else if (fk === "calcType") {
          p.calcType = el.value;
          var nextTypeCfg = types.find(function (t) { return t.id === p.calcType; }) || typeCfg;
          SLOTS.forEach(function (skR2) {
            var sR2 = p.slots[skR2];
            if (sR2 && sR2.itemId && sR2.enchantMode !== "custom") {
              var itR2 = getItemById(sR2.itemId);
              if (itR2) applyItemToBuildSlot(sR2, itR2, nextTypeCfg, sR2.enchantMode);
            }
          });'''
    new_calc_change = '''        } else if (fk === "calcType") {
          p.calcType = el.value;
          var nextTypeCfg = types.find(function (t) { return t.id === p.calcType; }) || typeCfg;
          var chForType = (d.characters || []).find(function (c) { return c.name === p.character; });
          if (chForType && Array.isArray(chForType.skills)) {
            var matchIdx = -1;
            for (var si = 0; si < chForType.skills.length; si++) {
              if (!chForType.skills[si].calcType || chForType.skills[si].calcType === p.calcType) {
                matchIdx = si; break;
              }
            }
            if (matchIdx >= 0) {
              var mSk = chForType.skills[matchIdx];
              p.skillIdx = matchIdx;
              p.skillPct = Number(mSk.skillPct) || p.skillPct;
              p.critPct = Number(mSk.critPct) || p.critPct;
              p.hits = Number(mSk.hits) || p.hits;
            }
          }
          SLOTS.forEach(function (skR2) {
            var sR2 = p.slots[skR2];
            if (sR2 && sR2.itemId && sR2.enchantMode !== "custom") {
              var itR2 = getItemById(sR2.itemId);
              if (itR2) applyItemToBuildSlot(sR2, itR2, nextTypeCfg, sR2.enchantMode);
            }
          });'''
    src = replace_exact(src, old_calc_change, new_calc_change, "mybuild.change.calcTypeSkillSync")

    src = replace_exact(
        src,
        '''      } else if (el.dataset.mbExtra) {
        p.extra[el.dataset.mbExtra] = Number(el.value) || 0;
        changed = true;''',
        '''      } else if (el.dataset.mbDiag) {
        if (!p.ingameCheck || typeof p.ingameCheck !== "object") p.ingameCheck = { open: true, mr: 0, def: 0, acc: 0, eva: 0 };
        p.ingameCheck[el.dataset.mbDiag] = Math.max(0, Math.round(Number(el.value) || 0));
        changed = true;
      } else if (el.dataset.mbSlot && el.dataset.mbOptField) {
        var osk = el.dataset.mbSlot;
        var oIdx2 = [0, 1, 2].indexOf(Number(el.dataset.mbOptIdx)) >= 0 ? Number(el.dataset.mbOptIdx) : 0;
        var ofield = el.dataset.mbOptField;
        var sOptSlot = p.slots[osk];
        var arr3 = getSlotOptions(sOptSlot);
        if (ofield === "id") {
          var chosenOp = getOptionById(el.value);
          arr3[oIdx2] = { id: el.value, val: chosenOp ? parseOptionMeta(chosenOp).max : 0 };
        } else if (ofield === "val") {
          arr3[oIdx2].val = Math.max(0, Number(el.value) || 0);
        }
        sOptSlot.optionId = arr3[0].id;
        sOptSlot.optionVal = arr3[0].val;
        changed = true;
      } else if (el.dataset.mbExtra) {
        p.extra[el.dataset.mbExtra] = Number(el.value) || 0;
        changed = true;''',
        "mybuild.change.diagAndOpt3",
    )

    src = replace_exact(
        src,
        '''        } else {
          sObj[sf] = Number(el.value) || 0;
          if (sf !== "sienaPct" && sf !== "optionVal") {
            sObj.enchantMode = "custom";
          }
        }''',
        '''        } else {
          sObj[sf] = Number(el.value) || 0;
          if (typeCfg.primaryKey === "마법방어" && (sf === "baseP" || sf === "enchP")) {
            sObj.baseMr = (Number(sObj.baseP) || 0) + (Number(sObj.enchP) || 0);
          }
          if (sf !== "sienaPct" && sf !== "optionVal") {
            sObj.enchantMode = "custom";
          }
        }''',
        "mybuild.change.mrManualSync",
    )

    p.write_text(src, encoding="utf-8")
    print("OK: js/my-build.js patched (bugs fixed + 3-line options + 1:1 in-game diagnostic bar)")


def patch_app_js() -> None:
    p = ROOT / "js" / "app.js"
    src = p.read_text(encoding="utf-8")

    # 1) Add local backup actions & auto-inject menu buttons
    if "runSaveLocalBackup" not in src:
        local_handlers = '''
  async function runSaveLocalBackup() {
    closeDataMenu();
    if (global.TWNav) global.TWNav.closeDrawer();
    if (!global.TWState || !global.TWState.saveLocalBackup) {
      runExportBackup();
      return;
    }
    var res = await global.TWState.saveLocalBackup();
    if (res && res.fileSaved) {
      showToast("로컬 백업 완료 (" + res.path + " 덮어쓰기 · 다음 실행 시 자동 복원)", "success");
    } else if (res && res.idbSaved) {
      showToast("브라우저 로컬 스냅샷에 백업 저장 완료 (PC 파일 자동저장: start_tw.command 실행)", "success");
    } else {
      showToast("로컬 백업 저장에 실패했습니다. JSON 내보내기를 이용해 주세요.", "warn");
    }
  }

  async function runRestoreLocalBackup() {
    closeDataMenu();
    if (global.TWNav) global.TWNav.closeDrawer();
    if (!global.TWState || !global.TWState.restoreLastBackup) return;
    try {
      var res = await global.TWState.restoreLastBackup();
      applyTheme(global.TWState.getTheme());
      runAutoResetCheck(false);
      renderProfileSelect();
      renderAll();
      syncModulesAfterProfileChange();
      showToast("마지막 로컬 백업(" + res.source + ")을 불러왔습니다.", "success");
    } catch (err) {
      showToast(err.message || "로컬 백업 복원에 실패했습니다.", "warn");
    }
  }

  function injectLocalBackupMenuButtons() {
    var expBtn = $("exportBackupBtn");
    if (expBtn && expBtn.parentNode && !$("localSaveBackupBtn")) {
      var saveBtn = document.createElement("button");
      saveBtn.type = "button";
      saveBtn.id = "localSaveBackupBtn";
      saveBtn.className = expBtn.className || "menu-item";
      saveBtn.textContent = "로컬 백업 저장 (자동복원)";
      saveBtn.addEventListener("click", runSaveLocalBackup);

      var loadBtn = document.createElement("button");
      loadBtn.type = "button";
      loadBtn.id = "localRestoreBackupBtn";
      loadBtn.className = expBtn.className || "menu-item";
      loadBtn.textContent = "마지막 로컬 백업 불러오기";
      loadBtn.addEventListener("click", runRestoreLocalBackup);

      expBtn.parentNode.insertBefore(saveBtn, expBtn);
      expBtn.parentNode.insertBefore(loadBtn, expBtn);
      expBtn.textContent = "JSON 파일로 내보내기 (다른 PC용)";
    }
  }
'''
        src = replace_exact(
            src,
            '''  function runExportBackup() {
    var backup = global.TWState.exportBackup();
    var stamp = global.TWState.getKstDailyKey();
    downloadJsonFile(backup, "tw_progress_backup_" + stamp + ".json");
    closeDataMenu();
    if (global.TWNav) global.TWNav.closeDrawer();
    showToast("전체 진행도 백업 파일을 저장했습니다.", "success");
  }''',
            '''  function runExportBackup() {
    var backup = global.TWState.exportBackup();
    if (global.TWState && global.TWState.saveLocalBackup) {
      global.TWState.saveLocalBackup().catch(function () {});
    }
    var stamp = global.TWState.getKstDailyKey();
    downloadJsonFile(backup, "tw_progress_backup_" + stamp + ".json");
    closeDataMenu();
    if (global.TWNav) global.TWNav.closeDrawer();
    showToast("진행도 JSON 파일을 내보내고 로컬 백업도 함께 갱신했습니다.", "success");
  }''' + local_handlers,
            "app.runExportBackup",
        )

        src = replace_exact(
            src,
            '    $("exportBackupBtn").addEventListener("click", runExportBackup);',
            '    injectLocalBackupMenuButtons();\n    $("exportBackupBtn").addEventListener("click", runExportBackup);',
            "app.bindLocalBackup",
        )

        src = replace_exact(
            src,
            '''  async function init() {
    var phase2Data = await loadAllData();
    global.TWState.load(_questsDb);
    applyTheme(global.TWState.getTheme());''',
            '''  async function init() {
    var phase2Data = await loadAllData();
    global.TWState.load(_questsDb);
    if (global.TWState.tryAutoRestoreBackup) {
      try {
        var autoBk = await global.TWState.tryAutoRestoreBackup();
        if (autoBk && autoBk.restored) {
          global.setTimeout(function () {
            showToast("저장된 로컬 백업(" + autoBk.source + ")을 자동으로 불러왔습니다.", "success");
          }, 300);
        }
      } catch (_) {}
    }
    applyTheme(global.TWState.getTheme());''',
            "app.init.autoRestore",
        )

        p.write_text(src, encoding="utf-8")
        print("OK: js/app.js patched (Local Backup menu + auto-restore on startup)")
    else:
        print("OK: js/app.js already patched")


def patch_style_css() -> None:
    p = ROOT / "css" / "style.css"
    src = p.read_text(encoding="utf-8")
    marker = "/* === Build 3-Line Options & In-Game 1:1 Diagnostic === */"
    if marker in src:
        print("OK: css/style.css already has 3-line & diag styles")
        return

    css_add = f"""

{marker}
.mb-opt-col {{
  display: flex;
  flex-direction: column;
  gap: 6px;
}}
.mb-opt-row {{
  display: flex;
  align-items: center;
  gap: 6px;
}}
.mb-opt-idx {{
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 20px;
  height: 20px;
  border-radius: 999px;
  font-size: 11px;
  font-weight: 800;
  background: var(--surface-2, rgba(148, 163, 184, 0.16));
  color: var(--text-muted, #64748b);
  flex: 0 0 auto;
}}
.mb-opt-row .mb-select {{
  flex: 1 1 auto;
  min-width: 0;
}}
.mb-diag-box {{
  margin: 10px 0 12px;
  padding: 10px 12px;
  border-radius: 12px;
  border: 1px dashed var(--border, rgba(148, 163, 184, 0.35));
  background: var(--surface-2, rgba(148, 163, 184, 0.06));
}}
.mb-diag-head {{
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  flex-wrap: wrap;
}}
.mb-diag-inputs {{
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  gap: 8px;
  margin: 10px 0;
}}
.mb-diag-inputs label {{
  display: flex;
  flex-direction: column;
  gap: 3px;
  font-size: 11.5px;
  color: var(--text-muted, #64748b);
}}
.mb-diag-inputs input {{
  width: 118px;
  padding: 6px 8px;
  border-radius: 8px;
  border: 1px solid var(--border, rgba(148, 163, 184, 0.35));
  background: var(--surface-1, #fff);
  color: var(--text, #111827);
  font-size: 13px;
  font-weight: 700;
}}
.mb-diag-table .mb-diag-bd {{
  font-size: 11.5px;
  color: var(--text-muted, #64748b);
}}
"""
    p.write_text(src + css_add, encoding="utf-8")
    print("OK: css/style.css appended 3-line option & diagnostic styles")


def write_local_server_and_launcher() -> None:
    server_path = ROOT / "scripts" / "run_local.py"
    server_code = '''#!/usr/bin/env python3
"""TalesWeaver DB Local Server with One-Click Backup (saves/tw_backup.json).
Zero external dependencies — uses Python 3 standard library only.
"""

import json
import os
import socket
import sys
import threading
import webbrowser
from datetime import datetime, timezone
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SAVES_DIR = ROOT / "saves"
BACKUP_FILE = SAVES_DIR / "tw_backup.json"


class TWLocalHandler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(ROOT), **kwargs)

    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        super().end_headers()

    def _send_json(self, code: int, obj: dict) -> None:
        raw = json.dumps(obj, ensure_ascii=False, indent=2).encode("utf-8")
        self.send_response(code)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(raw)))
        self.end_headers()
        self.wfile.write(raw)

    def do_GET(self):
        if self.path.split("?", 1)[0] == "/api/local-backup":
            if not BACKUP_FILE.exists():
                self._send_json(200, {"exists": False, "path": "saves/tw_backup.json"})
                return
            try:
                data = json.loads(BACKUP_FILE.read_text(encoding="utf-8"))
                self._send_json(200, {"exists": True, "path": "saves/tw_backup.json", "data": data})
            except Exception as exc:
                self._send_json(500, {"exists": False, "error": str(exc)})
            return
        super().do_GET()

    def do_POST(self):
        if self.path.split("?", 1)[0] == "/api/local-backup":
            try:
                length = int(self.headers.get("Content-Length", "0"))
                if length <= 0 or length > 20 * 1024 * 1024:
                    self._send_json(400, {"ok": False, "error": "invalid payload size"})
                    return
                body = self.rfile.read(length).decode("utf-8")
                parsed = json.loads(body)
                if not isinstance(parsed, dict) or not isinstance(parsed.get("profiles"), list):
                    self._send_json(400, {"ok": False, "error": "invalid backup format"})
                    return
                SAVES_DIR.mkdir(parents=True, exist_ok=True)
                tmp = BACKUP_FILE.with_suffix(".json.tmp")
                tmp.write_text(json.dumps(parsed, ensure_ascii=False, indent=2) + "\\n", encoding="utf-8")
                tmp.replace(BACKUP_FILE)
                self._send_json(200, {
                    "ok": True,
                    "path": "saves/tw_backup.json",
                    "savedAt": datetime.now(timezone.utc).isoformat()
                })
            except Exception as exc:
                self._send_json(500, {"ok": False, "error": str(exc)})
            return
        self._send_json(404, {"ok": False, "error": "not found"})

    def log_message(self, fmt, *args):
        # Keep console tidy
        if args and "/api/local-backup" in str(args[0]):
            sys.stdout.write("[TW-LOCAL] " + (fmt % args) + "\\n")


def find_free_port(preferred: int = 8765) -> int:
    for port in range(preferred, preferred + 20):
        with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
            if s.connect_ex(("127.0.0.1", port)) != 0:
                return port
    return preferred


def main() -> int:
    port = int(sys.argv[1]) if len(sys.argv) > 1 and sys.argv[1].isdigit() else find_free_port(8765)
    no_browser = "--no-browser" in sys.argv
    httpd = ThreadingHTTPServer(("127.0.0.1", port), TWLocalHandler)
    url = f"http://127.0.0.1:{port}/"
    print(f"==========================================")
    print(f" TalesWeaver DB 로컬 서버 실행 중")
    print(f" 주소: {url}")
    print(f" 백업 파일: {BACKUP_FILE}")
    print(f" 종료하려면 이 창에서 Ctrl+C 를 누르세요.")
    print(f"==========================================")
    if not no_browser:
        threading.Timer(0.4, lambda: webbrowser.open(url)).start()
    try:
        httpd.serve_forever()
    except KeyboardInterrupt:
        print("\\n서버를 종료합니다.")
    finally:
        httpd.server_close()
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
'''
    server_path.write_text(server_code, encoding="utf-8")
    print("OK: scripts/run_local.py created")

    # macOS Finder double-click launcher
    cmd_path = ROOT / "start_tw.command"
    cmd_path.write_text(
        '#!/bin/bash\ncd "$(dirname "$0")"\npython3 scripts/run_local.py\n',
        encoding="utf-8",
    )
    os.chmod(cmd_path, os.stat(cmd_path).st_mode | stat.S_IXUSR | stat.S_IXGRP | stat.S_IXOTH)
    print("OK: start_tw.command created (executable)")

    # Add saves/ to .gitignore
    gi = ROOT / ".gitignore"
    if gi.exists():
        gtxt = gi.read_text(encoding="utf-8")
        if "saves/" not in gtxt.splitlines():
            gi.write_text(gtxt.rstrip() + "\nsaves/\n", encoding="utf-8")
            print("OK: added saves/ to .gitignore")
    else:
        gi.write_text("saves/\n", encoding="utf-8")
        print("OK: created .gitignore with saves/")


def run_verifications() -> None:
    node_bin = shutil.which("node")
    if not node_bin:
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
sandbox.window = sandbox; sandbox.global = sandbox;

for (const rel of [
  "data/items.data.js",
  "data/calc-hit.data.js",
  "data/calc-damage.data.js",
  "js/char-rules.js",
  "js/state.js",
  "js/my-build.js"
]) {
  vm.runInNewContext(fs.readFileSync(path.join(root, rel), "utf8"), sandbox, { filename: rel });
}

const fb = sandbox.TW_FALLBACK_DATA;
sandbox.TWState.load([]);
sandbox.TWBuild.init({ items: fb.items, abilities: fb.abilities, options: fb.options, damageData: fb.calcDamage, hitData: fb.calcHit });

const mrCfg = fb.calcDamage.calcTypes.find((t) => t.id === "MR");
const bell = fb.items.find((i) => i.name === "[E] 眞-아퀼루스 핸드벨");
const robe = fb.items.find((i) => i.name === "[E] 眞-아퀼루스 로브");
const armlet = fb.items.find((i) => i.name === "[E] 眞-아퀼루스 암릿");
const helm = fb.items.find((i) => i.name === "[E] 眞-아퀼루스 헬름");

// V1: baseMr syncs with primary_max enchant across 무기/갑옷/손목/투구
const p = sandbox.TWState.createDefaultBuildPreset("비호검증", "아나이스");
p.calcType = "MR";
p.slots["갑옷"].abilities[0] = { id: "ab_고대_정령의_생명력", addIdx: -1, addVal: 0 };
sandbox.TWBuild.applyItemToBuildSlot(p.slots["무기"], bell, mrCfg, "primary_max");
sandbox.TWBuild.applyItemToBuildSlot(p.slots["갑옷"], robe, mrCfg, "primary_max");
sandbox.TWBuild.applyItemToBuildSlot(p.slots["손목"], armlet, mrCfg, "primary_max");
sandbox.TWBuild.applyItemToBuildSlot(p.slots["투구"], helm, mrCfg, "primary_max");

// V2: [E] 로브 교체 시 기존 어빌이 슬롯2로 보존되고 슬롯1에 초월 마법 갑옷 연마 장착
const v2 = {
  ab0: p.slots["갑옷"].abilities[0].id,
  ab1: p.slots["갑옷"].abilities[1].id,
  ok: p.slots["갑옷"].abilities[0].id === "ab_초월_마법_갑옷_연마" && p.slots["갑옷"].abilities[1].id === "ab_고대_정령의_생명력"
};

// V3: 3-line bonus options accumulation (boss +17% & enhance-stone +46% => addPct +63%)
const bossOpt = fb.options.find((o) => o.slot === "무기" && /일반 보스/.test(o.text) && /추가 피해/.test(o.text));
const stoneOpt = fb.options.find((o) => o.slot === "무기" && /장비 강화석/.test(o.text) && /추가 피해/.test(o.text));
const accOpt = fb.options.find((o) => o.slot === "손" && /명중률이/.test(o.text));
p.slots["무기"].options = [
  { id: bossOpt ? bossOpt.id : "", val: 17 },
  { id: stoneOpt ? stoneOpt.id : "", val: 46 },
  { id: "", val: 0 }
];
if (accOpt) p.slots["손"].options = [{ id: accOpt.id, val: 15 }, { id: "", val: 0 }, { id: "", val: 0 }];
const ev = sandbox.TWBuild.evaluateBuild(p);

// V4: equipOnly diagnostic totals match slot sums
const expectedMr = (300 + 15) + (241 + 34) + (147 + 15) + 121; // bell+초월15, robe+초월34, armlet+초월15, helm
const v4 = {
  equipOnlyMr: ev.totals.equipOnlyMr,
  expectedMr,
  ok: ev.totals.equipOnlyMr === expectedMr
};

// V5: legacy 1-line optionId migrates to options[0]
const legacy = sandbox.TWState.normalizeBuildPreset({
  slots: { "손": { optionId: accOpt ? accOpt.id : "opt_1", optionVal: 12 } }
}, "레거시", "아나이스");
const v5 = {
  migratedId: legacy.slots["손"].options[0].id,
  migratedVal: legacy.slots["손"].options[0].val,
  ok: legacy.slots["손"].options.length === 3 && legacy.slots["손"].options[0].val === 12
};

console.log(JSON.stringify({
  V1_mrEnchantSync: {
    bellMr: p.slots["무기"].baseMr,
    robeMr: p.slots["갑옷"].baseMr,
    armletMr: p.slots["손목"].baseMr,
    helmMr: p.slots["투구"].baseMr,
    ok: p.slots["무기"].baseMr === 300 && p.slots["갑옷"].baseMr === 241 && p.slots["손목"].baseMr === 147 && p.slots["투구"].baseMr === 121
  },
  V2_eventAbilityShift: v2,
  V3_threeLineOptions: {
    bossOptFound: Boolean(bossOpt),
    stoneOptFound: Boolean(stoneOpt),
    addPct: ev.mults.addPct,
    optAcc: ev.optTotals.acc || 0,
    ok: ev.mults.addPct === 63 && (accOpt ? ev.optTotals.acc === 15 : true)
  },
  V4_diagnosticTotals: v4,
  V5_legacyMigration: v5
}, null, 2));
'''
    res = subprocess.run([node_bin, "-e", verify_js, str(ROOT)], capture_output=True, text=True)
    if res.returncode != 0:
        print("VERIFY ERROR:", res.stderr, file=sys.stderr)
        sys.exit(1)
    print("\n=== 통합 패치 자동 검증 결과 (V1~V5) ===")
    print(res.stdout.strip())


def main() -> int:
    try:
        patch_state_js()
        patch_my_build_js()
        patch_app_js()
        patch_style_css()
        write_local_server_and_launcher()
        run_verifications()
    except Exception as exc:
        print(f"ERROR: {exc}", file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main())