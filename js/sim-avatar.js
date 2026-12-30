/* TalesWeaver DB - 2-Mode Avatar Simulator (Coordi Board + Interactive Layer Composer)
 * 100% self-hosted assets. Zero external CDN image URLs.
 * Mode 1: Coordi Board (default) — RPG paper-doll slots + screenshot/portrait + PNG card export.
 * Mode 2: Layer Composer — Draggable wearable sprites, rotation/scale, Z-order, dye tinting.
 * Plain global script (window.TWAvatarSim) compatible with file:// and static hosting.
 */
(function (global) {
  "use strict";

  if (typeof CanvasRenderingContext2D !== "undefined" && !CanvasRenderingContext2D.prototype.roundRect) {
    CanvasRenderingContext2D.prototype.roundRect = function (x, y, w, h, r) {
      var rr = Math.min(Number(r) || 0, Math.abs(w) / 2, Math.abs(h) / 2);
      this.moveTo(x + rr, y); this.arcTo(x + w, y, x + w, y + h, rr);
      this.arcTo(x + w, y + h, x, y + h, rr); this.arcTo(x, y + h, x, y, rr);
      this.arcTo(x, y, x + w, y, rr); this.closePath(); return this;
    };
  }


  var STORAGE_KEY = "tw_db_avatar_sim_v1";
  var LEFT_SLOT_KEYS = ["head", "hair_acc", "body", "back", "foot"];
  var RIGHT_SLOT_KEYS = ["hair", "costume", "weapon_av", "weapon_eq", "sub"];
  var SLOT_DYE_CHANNEL = {
    hair: "헤어",
    costume: "옷",
    body: "옷",
    foot: "벨트·구두"
  };

  var _manifest = null;
  var _cosmetics = { avatar: [], ext_weapon: [], hair: [], ext_costume: [] };
  var _items = [];
  var _localParts = {}; // slotKey -> [{ id, name, icon: dataUrl, simSlot, source, isSprite: true }]
  var _imgCache = {};
  var _tintCanvas = null;
  var _rafId = null;
  var _animStart = 0;
  var _mounted = false;
  var _layerBoxes = {}; // slotKey -> { cx, cy, halfW, halfH, zIndex }
  var _drag = { active: false, slotKey: null, startCanvasX: 0, startCanvasY: 0, origX: 0, origY: 0 };
  var _onToast = function () {};
  var _onOpenDbTab = function () {};

  var _state = {
    stageMode: "board", // "board" | "canvas"
    showIconsOnCanvas: true,
    customBoardPhoto: "",
    charId: "0_Lucian",
    costumeId: "default",
    direction: "S", // "S" (정면) | "N" (후면), extensible to 8-dir in Step 7-B
    dyePresetGroup: "전체",
    localTestBase: "",
    localTestMask: "",
    activeSlot: "head",
    search: "",
    sort: "default",
    onlyNew: false,
    onlyOwned: false,
    showMyOutfits: false,
    motion: "0",
    bg: "dark",
    zoom: 1,
    flipX: false,
    equipped: {}, // slotKey -> item object
    transforms: {}, // slotKey -> { x, y, scale, rot, zIndex, hidden }
    dyes: {}, // channel -> "#RRGGBB"
    activeDyeChannel: "옷",
    colorFinderHex: "#DC6B8E",
    showColorFinder: false,
    ownedIds: [],
    savedOutfits: []
  };

  function esc(str) {
    if (global.TWGraph && global.TWGraph.escapeHtml) return global.TWGraph.escapeHtml(str);
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }

  function safeImgSrc(rel) {
    if (!rel || typeof rel !== "string") return "";
    if (rel.indexOf("data:image/") === 0) return rel;
    if (global.TWAsset && typeof global.TWAsset.resolveImageUrl === "function") {
      return global.TWAsset.resolveImageUrl(rel);
    }
    var t = rel.trim().replace(/^\/+/, "");
    if (!t || t.indexOf("..") >= 0 || /^https?:/i.test(t) || /^javascript:/i.test(t)) return "";
    return "./assets/images/" + t.split("/").map(encodeURIComponent).join("/");
  }

  function clamp(num, min, max, fallback) {
    var v = Number(num);
    if (!Number.isFinite(v)) return fallback;
    return Math.min(max, Math.max(min, v));
  }

  function getManifest() {
    if (_manifest && Array.isArray(_manifest.characters)) return _manifest;
    var fb = global.TW_FALLBACK_DATA && global.TW_FALLBACK_DATA.avatarSimManifest;
    return fb || {
      canvas: { width: 516, height: 600 },
      characters: [{ id: "0_Lucian", name: "루시안", portrait: "", baseSprite: "", weaponTypes: [], dyeChannels: ["옷", "벨트·구두", "바지", "헤어"] }],
      slots: [],
      motions: [{ key: "0", label: "기본" }],
      backgrounds: [{ key: "dark", label: "다크", css: "#3B3F44" }],
      dyePalette: [],
      customSprites: {}
    };
  }

  function getSlotMeta(slotKey) {
    var man = getManifest();
    return (man.slots || []).find(function (s) { return s.key === slotKey; }) || null;
  }

  function getCharMeta(charId) {
    var man = getManifest();
    return (man.characters || []).find(function (c) { return c.id === charId; }) || (man.characters || [])[0] || { id: "0_Lucian", name: "루시안", dyeChannels: ["옷", "벨트·구두", "바지", "헤어"] };
  }

  /* ==========================================================================
   * Storage & Transform Migration
   * ========================================================================== */

  function loadStorage() {
    try {
      var raw = global.localStorage && global.localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      var parsed = JSON.parse(raw);
      if (Array.isArray(parsed.ownedIds)) _state.ownedIds = parsed.ownedIds.slice();
      if (Array.isArray(parsed.savedOutfits)) _state.savedOutfits = parsed.savedOutfits.slice();
    } catch (_) {}
  }

  function saveStorage() {
    try {
      if (global.localStorage) {
        global.localStorage.setItem(STORAGE_KEY, JSON.stringify({
          ownedIds: _state.ownedIds,
          savedOutfits: _state.savedOutfits
        }));
      }
    } catch (_) {}
  }

  function getActiveCostume(ch) {
    var c = ch || getCharMeta(_state.charId);
    var list = (c && Array.isArray(c.costumes) && c.costumes.length) ? c.costumes : null;
    if (!list) {
      return {
        id: "default",
        name: "기본 의상",
        capabilities: { directions: ["S", "N"], motions: ["0"] },
        sprites: {}
      };
    }
    return list.find(function (x) { return x.id === _state.costumeId; }) || list[0];
  }

  function getSupportedDirections() {
    var cost = getActiveCostume();
    var dirs = cost && cost.capabilities && Array.isArray(cost.capabilities.directions)
      ? cost.capabilities.directions
      : ["S", "N"];
    return dirs.length ? dirs : ["S", "N"];
  }

  function getDefaultSlotZ(slotKey, dirOverride) {
    var man = getManifest();
    var dir = dirOverride || _state.direction || "S";
    if (man.layerZOrderByDir && man.layerZOrderByDir[dir] && Number.isFinite(Number(man.layerZOrderByDir[dir][slotKey]))) {
      return Number(man.layerZOrderByDir[dir][slotKey]);
    }
    var sm = getSlotMeta(slotKey);
    return sm && Number.isFinite(Number(sm.zIndex)) ? Number(sm.zIndex) : 50;
  }

  function setDirection(dir) {
    var allowed = getSupportedDirections();
    var next = allowed.indexOf(dir) >= 0 ? dir : "S";
    if (_state.direction === next) return next;
    var prevDir = _state.direction;
    _state.direction = next;
    // Update slots whose zIndex still equals previous direction's default so Z-order flips automatically
    Object.keys(_state.transforms).forEach(function (sk) {
      var cur = _state.transforms[sk];
      if (cur && Number(cur.zIndex) === getDefaultSlotZ(sk, prevDir)) {
        cur.zIndex = getDefaultSlotZ(sk, next);
      }
    });
    return next;
  }

  function getLayerTransform(slotKey) {
    var raw = _state.transforms[slotKey] || {};
    return {
      x: clamp(raw.x, -400, 400, 0),
      y: clamp(raw.y, -400, 400, 0),
      scale: clamp(raw.scale, 0.2, 4, 1),
      rot: clamp(raw.rot, -180, 180, 0),
      zIndex: Number.isFinite(Number(raw.zIndex)) ? Number(raw.zIndex) : getDefaultSlotZ(slotKey),
      hidden: Boolean(raw.hidden)
    };
  }

  function setLayerTransform(slotKey, patch) {
    if (!slotKey || !patch || typeof patch !== "object") return false;
    var cur = getLayerTransform(slotKey);
    if (patch.x !== undefined) cur.x = Math.round(clamp(patch.x, -400, 400, cur.x));
    if (patch.y !== undefined) cur.y = Math.round(clamp(patch.y, -400, 400, cur.y));
    if (patch.scale !== undefined) cur.scale = Math.round(clamp(patch.scale, 0.2, 4, cur.scale) * 100) / 100;
    if (patch.rot !== undefined) cur.rot = Math.round(clamp(patch.rot, -180, 180, cur.rot));
    if (patch.zIndex !== undefined && Number.isFinite(Number(patch.zIndex))) cur.zIndex = Number(patch.zIndex);
    if (patch.hidden !== undefined) cur.hidden = Boolean(patch.hidden);
    _state.transforms[slotKey] = cur;
    return true;
  }

  function resetLayerTransform(slotKey) {
    delete _state.transforms[slotKey];
    return true;
  }

  function migrateTransforms(srcTransforms, legacyOffsets) {
    var out = {};
    if (legacyOffsets && typeof legacyOffsets === "object") {
      Object.keys(legacyOffsets).forEach(function (sk) {
        var o = legacyOffsets[sk] || {};
        out[sk] = {
          x: Math.round(clamp(o.x, -400, 400, 0)),
          y: Math.round(clamp(o.y, -400, 400, 0)),
          scale: Math.round(clamp(o.scale, 0.2, 4, 1) * 100) / 100,
          rot: 0,
          zIndex: getDefaultSlotZ(sk),
          hidden: false
        };
      });
    }
    if (srcTransforms && typeof srcTransforms === "object") {
      Object.keys(srcTransforms).forEach(function (sk) {
        var t = srcTransforms[sk] || {};
        out[sk] = {
          x: Math.round(clamp(t.x, -400, 400, 0)),
          y: Math.round(clamp(t.y, -400, 400, 0)),
          scale: Math.round(clamp(t.scale, 0.2, 4, 1) * 100) / 100,
          rot: Math.round(clamp(t.rot, -180, 180, 0)),
          zIndex: Number.isFinite(Number(t.zIndex)) ? Number(t.zIndex) : getDefaultSlotZ(sk),
          hidden: Boolean(t.hidden)
        };
      });
    }
    return out;
  }

  /* ==========================================================================
   * Mode, Sprite Classification, Layer Order & Hit Testing (Pure / Testable)
   * ========================================================================== */

  function setStageMode(mode) {
    var next = mode === "canvas" ? "canvas" : "board";
    _state.stageMode = next;
    if (next === "board") unmount();
    return next;
  }

  function setCustomBoardPhoto(dataUrl) {
    if (!dataUrl || typeof dataUrl !== "string" || dataUrl.indexOf("data:image/") !== 0) return false;
    _state.customBoardPhoto = dataUrl;
    return true;
  }

  function clearCustomBoardPhoto() {
    _state.customBoardPhoto = "";
    return true;
  }

  function isWearableSprite(slotKey, item) {
    if (!item) return false;
    if (item.isSprite === true) return true;
    var man = getManifest();
    var key = _state.charId + "/" + slotKey + "/" + item.id;
    return Boolean(man.customSprites && man.customSprites[key] && Array.isArray(man.customSprites[key].frames) && man.customSprites[key].frames.length > 0);
  }

  function getAllEquippedLayersDesc() {
    var keys = Object.keys(_state.equipped);
    var list = keys.map(function (sk) {
      var item = _state.equipped[sk];
      return {
        slotKey: sk,
        slotMeta: getSlotMeta(sk) || { key: sk, label: sk, zIndex: 50, anchor: { x: 258, y: 280, scale: 1.5 } },
        item: item,
        transform: getLayerTransform(sk),
        isSprite: isWearableSprite(sk, item)
      };
    });
    list.sort(function (a, b) {
      if (b.transform.zIndex !== a.transform.zIndex) return b.transform.zIndex - a.transform.zIndex;
      return a.slotKey.localeCompare(b.slotKey);
    });
    return list;
  }

  function getVisibleCanvasLayers() {
    var list = getAllEquippedLayersDesc().filter(function (entry) {
      if (entry.transform.hidden) return false;
      return entry.isSprite || Boolean(_state.showIconsOnCanvas);
    });
    list.reverse(); // ascending zIndex for painting back -> front
    return list;
  }

  function moveLayerOrder(slotKey, dir) {
    var list = getAllEquippedLayersDesc().slice().reverse(); // ascending: index 0 = backmost, last = frontmost
    var idx = list.findIndex(function (x) { return x.slotKey === slotKey; });
    if (idx < 0) return false;
    var targetIdx = dir === "up" ? idx + 1 : idx - 1;
    if (targetIdx < 0 || targetIdx >= list.length) return false;

    // Normalize stepped z-indices before swapping so equal values always swap cleanly
    list.forEach(function (entry, i) {
      setLayerTransform(entry.slotKey, { zIndex: (i + 1) * 10 });
    });
    var zA = getLayerTransform(list[idx].slotKey).zIndex;
    var zB = getLayerTransform(list[targetIdx].slotKey).zIndex;
    setLayerTransform(list[idx].slotKey, { zIndex: zB });
    setLayerTransform(list[targetIdx].slotKey, { zIndex: zA });
    return true;
  }

  function computeFallbackBox(entry) {
    var anchor = (entry.slotMeta && entry.slotMeta.anchor) || { x: 258, y: 280, scale: 1.5 };
    var t = entry.transform;
    var baseSize = entry.isSprite ? 96 : 44;
    var w = Math.min(280, baseSize * (anchor.scale || 1.5) * t.scale);
    var h = Math.min(280, baseSize * (anchor.scale || 1.5) * t.scale);
    return {
      cx: anchor.x + t.x,
      cy: anchor.y + t.y,
      halfW: w / 2,
      halfH: h / 2,
      zIndex: t.zIndex
    };
  }

  function hitTestLayer(canvasX, canvasY) {
    var visibleDesc = getVisibleCanvasLayers().slice().reverse(); // topmost first
    for (var i = 0; i < visibleDesc.length; i++) {
      var entry = visibleDesc[i];
      var box = _layerBoxes[entry.slotKey] || computeFallbackBox(entry);
      if (
        canvasX >= box.cx - box.halfW &&
        canvasX <= box.cx + box.halfW &&
        canvasY >= box.cy - box.halfH &&
        canvasY <= box.cy + box.halfH
      ) {
        return entry.slotKey;
      }
    }
    return null;
  }

  function buildBoardSummary() {
    var ch = getCharMeta(_state.charId);
    var mapSlots = function (keys) {
      return keys.map(function (sk) {
        var sm = getSlotMeta(sk) || { key: sk, label: sk };
        return { key: sk, label: sm.label, item: _state.equipped[sk] || null };
      });
    };
    var leftSlots = mapSlots(LEFT_SLOT_KEYS);
    var rightSlots = mapSlots(RIGHT_SLOT_KEYS);
    var equippedList = leftSlots.concat(rightSlots).filter(function (s) { return Boolean(s.item); });
    var dyeList = ((ch && ch.dyeChannels) || ["옷", "벨트·구두", "바지", "헤어"]).map(function (chName) {
      return { channel: chName, hex: _state.dyes[chName] || "" };
    });
    return {
      char: ch,
      leftSlots: leftSlots,
      rightSlots: rightSlots,
      equippedList: equippedList,
      activeDyes: dyeList
    };
  }

  /* ==========================================================================
   * Color Matching & Catalog Filtering
   * ========================================================================== */

  function hexToRgb(hex) {
    var m = String(hex || "").trim().match(/^#?([0-9a-f]{6})$/i);
    if (!m) return null;
    var n = parseInt(m[1], 16);
    return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
  }

  function findNearestDyes(targetHex, palette, topN) {
    var t = hexToRgb(targetHex);
    var list = Array.isArray(palette) ? palette : (getManifest().dyePalette || []);
    if (!t || !list.length) return [];
    var n = Number(topN) > 0 ? Number(topN) : 3;
    var maxDist = Math.sqrt(2 * 255 * 255 + 4 * 255 * 255 + 3 * 255 * 255);
    var scored = list.map(function (sw) {
      var c = hexToRgb(sw.hex);
      if (!c) return null;
      var dr = t.r - c.r;
      var dg = t.g - c.g;
      var db = t.b - c.b;
      var dist = Math.sqrt(2 * dr * dr + 4 * dg * dg + 3 * db * db);
      var matchPct = Math.max(0, Math.min(100, Math.round((1 - dist / maxDist) * 1000) / 10));
      return { swatch: sw, distance: Math.round(dist * 10) / 10, matchPct: matchPct };
    }).filter(Boolean);
    scored.sort(function (a, b) { return a.distance - b.distance; });
    return scored.slice(0, n);
  }

  function getPartsForSlot(slotKey, charId, cosmetics, customLocalParts) {
    var cos = cosmetics || _cosmetics || {};
    var lp = customLocalParts || _localParts || {};
    var ch = getCharMeta(charId);
    var charName = ch ? ch.name : "";
    var out = [];

    if (Array.isArray(lp[slotKey])) {
      out = out.concat(lp[slotKey]);
    }

    if (["head", "hair_acc", "body", "back", "foot"].indexOf(slotKey) >= 0) {
      (cos.avatar || []).forEach(function (it) {
        if (it.simSlot === slotKey) out.push(it);
      });
    } else if (slotKey === "hair") {
      (cos.hair || []).forEach(function (it) {
        var chars = Array.isArray(it.characters) ? it.characters : ["전체"];
        if (chars.indexOf("전체") >= 0 || !charName || chars.indexOf(charName) >= 0) out.push(it);
      });
    } else if (slotKey === "costume") {
      (cos.ext_costume || []).forEach(function (it) {
        var chars = Array.isArray(it.characters) ? it.characters : ["전체"];
        if (chars.indexOf("전체") >= 0 || !charName || chars.indexOf(charName) >= 0) out.push(it);
      });
    } else if (slotKey === "weapon_av") {
      (cos.ext_weapon || []).forEach(function (it) {
        var chars = Array.isArray(it.characters) ? it.characters : [];
        if (!chars.length || chars.indexOf("전체") >= 0 || !charName || chars.indexOf(charName) >= 0) out.push(it);
      });
    } else if (slotKey === "weapon_eq") {
      (_items || []).forEach(function (it) {
        if (it.slot === "무기") {
          out.push({ id: it.id, name: it.name, icon: it.icon, source: it.tier || "장비 DB", simSlot: "weapon_eq", weaponType: it.subType });
        }
      });
    } else if (slotKey === "sub") {
      (_items || []).forEach(function (it) {
        if (it.slot === "손목" || it.isSubWeapon) {
          out.push({ id: it.id, name: it.name, icon: it.icon, source: it.tier || "장비 DB", simSlot: "sub", weaponType: it.subType });
        }
      });
    }

    var q = String(_state.search || "").trim().toLowerCase();
    if (q) {
      out = out.filter(function (it) {
        return [it.name, it.source, it.weaponType, it.slot].join(" ").toLowerCase().indexOf(q) >= 0;
      });
    }
    if (_state.onlyNew) out = out.filter(function (it) { return Boolean(it.isNew); });
    if (_state.onlyOwned) out = out.filter(function (it) { return _state.ownedIds.indexOf(it.id) >= 0; });
    if (_state.sort === "name") {
      out.sort(function (a, b) { return String(a.name || "").localeCompare(String(b.name || ""), "ko"); });
    } else if (_state.sort === "newest") {
      out.sort(function (a, b) {
        if (Boolean(a.isNew) !== Boolean(b.isNew)) return a.isNew ? -1 : 1;
        return String(b.id || "").localeCompare(String(a.id || ""));
      });
    }
    return out;
  }

  function equipItem(slotKey, item) {
    if (!slotKey || !item) return false;
    _state.equipped[slotKey] = item;
    if (!_state.transforms[slotKey]) {
      _state.transforms[slotKey] = getLayerTransform(slotKey);
    }
    return true;
  }

  function unequipSlot(slotKey) {
    delete _state.equipped[slotKey];
    delete _layerBoxes[slotKey];
    return true;
  }

  function clearAllEquipped() {
    _state.equipped = {};
    _layerBoxes = {};
    return true;
  }

  function equipFromDb(tabKey, item) {
    if (!item) {
      if (tabKey === "hair") _state.activeSlot = "hair";
      else if (tabKey === "ext_weapon") _state.activeSlot = "weapon_av";
      else if (tabKey === "ext_costume") _state.activeSlot = "costume";
      else _state.activeSlot = "head";
      return false;
    }
    var targetSlot = item.simSlot || (tabKey === "hair" ? "hair" : (tabKey === "ext_weapon" ? "weapon_av" : (tabKey === "ext_costume" ? "costume" : "head")));
    _state.activeSlot = targetSlot;
    equipItem(targetSlot, item);
    if (!isWearableSprite(targetSlot, item)) {
      _state.stageMode = "board";
    }
    _onToast("'" + item.name + "'을(를) 시뮬레이터에 착용했습니다.", "success");
    return true;
  }

  function setDye(channel, hex) {
    if (!channel || !hexToRgb(hex)) return false;
    _state.dyes[channel] = hex.toUpperCase();
    return true;
  }

  function clearDye(channel) {
    delete _state.dyes[channel];
    return true;
  }

  function clearAllDyes() {
    _state.dyes = {};
    return true;
  }

  function toggleOwned(itemId) {
    var idx = _state.ownedIds.indexOf(itemId);
    if (idx >= 0) _state.ownedIds.splice(idx, 1);
    else _state.ownedIds.push(itemId);
    saveStorage();
    return idx < 0;
  }

  function saveOutfit(name) {
    var label = String(name || "").trim() || ("내 코디 " + (_state.savedOutfits.length + 1));
    var outfit = {
      id: "outfit_" + Date.now() + "_" + Math.floor(Math.random() * 1000),
      name: label,
      charId: _state.charId,
      costumeId: _state.costumeId,
      direction: _state.direction,
      stageMode: _state.stageMode,
      equipped: JSON.parse(JSON.stringify(_state.equipped)),
      transforms: JSON.parse(JSON.stringify(_state.transforms)),
      dyes: Object.assign({}, _state.dyes),
      motion: _state.motion,
      bg: _state.bg,
      createdAt: new Date().toISOString()
    };
    _state.savedOutfits.unshift(outfit);
    saveStorage();
    return outfit;
  }

  function loadOutfit(outfitId) {
    var found = _state.savedOutfits.find(function (o) { return o.id === outfitId; });
    if (!found) return false;
    _state.charId = found.charId || "0_Lucian";
    _state.costumeId = found.costumeId || "default";
    _state.direction = found.direction || "S";
    _state.equipped = JSON.parse(JSON.stringify(found.equipped || {}));
    _state.transforms = migrateTransforms(found.transforms, found.offsets);
    _state.dyes = Object.assign({}, found.dyes || {});
    _state.motion = found.motion || "0";
    _state.bg = found.bg || "dark";
    if (found.stageMode === "board" || found.stageMode === "canvas") _state.stageMode = found.stageMode;
    return true;
  }

  function deleteOutfit(outfitId) {
    _state.savedOutfits = _state.savedOutfits.filter(function (o) { return o.id !== outfitId; });
    saveStorage();
    return true;
  }

  function exportOutfitCode() {
    return JSON.stringify({
      type: "tw-db-outfit",
      version: 2,
      charId: _state.charId,
      costumeId: _state.costumeId,
      direction: _state.direction,
      stageMode: _state.stageMode,
      equipped: _state.equipped,
      transforms: _state.transforms,
      dyes: _state.dyes,
      motion: _state.motion,
      bg: _state.bg
    });
  }

  function importOutfitCode(jsonStr) {
    var parsed = JSON.parse(jsonStr);
    if (!parsed || parsed.type !== "tw-db-outfit") throw new Error("유효한 코디 코드가 아닙니다.");
    _state.charId = parsed.charId || "0_Lucian";
    _state.costumeId = parsed.costumeId || "default";
    _state.direction = parsed.direction || "S";
    _state.equipped = parsed.equipped && typeof parsed.equipped === "object" ? parsed.equipped : {};
    _state.transforms = migrateTransforms(parsed.transforms, parsed.offsets);
    _state.dyes = parsed.dyes && typeof parsed.dyes === "object" ? parsed.dyes : {};
    _state.motion = parsed.motion || "0";
    _state.bg = parsed.bg || "dark";
    if (parsed.stageMode === "board" || parsed.stageMode === "canvas") _state.stageMode = parsed.stageMode;
    return true;
  }

  /* ==========================================================================
   * Canvas Renderer & Pointer Drag Controller
   * ========================================================================== */

  function getCachedImage(src) {
    if (!src) return null;
    if (_imgCache[src]) return _imgCache[src];
    if (typeof Image === "undefined") return null;
    var img = new Image();
    img._loaded = false;
    img._error = false;
    img.onload = function () { img._loaded = true; if (_mounted) drawFrame(performance.now ? performance.now() : Date.now()); };
    img.onerror = function () { img._error = true; };
    if (global.TWAsset && global.TWAsset.needsCors && global.TWAsset.needsCors(src)) {
      img.crossOrigin = "anonymous";
    }
    img.src = src;
    _imgCache[src] = img;
    return img;
  }

  function getMotionTransform(motion, elapsedSec) {
    var t = elapsedSec;
    if (motion === "14") return { dx: 0, dy: 52 + Math.sin(t * 2.2) * 1.5, rot: 0, scaleY: 0.94 };
    if (motion === "field") return { dx: 0, dy: Math.sin(t * 3.0) * 3, rot: -0.02, scaleY: 1 };
    if (motion === "walk") return { dx: Math.sin(t * 4.5) * 4, dy: Math.abs(Math.sin(t * 4.5)) * -7, rot: Math.sin(t * 4.5) * 0.025, scaleY: 1 };
    if (motion === "run") return { dx: Math.sin(t * 9.0) * 5, dy: Math.abs(Math.sin(t * 9.0)) * -12, rot: 0.08 + Math.sin(t * 9.0) * 0.04, scaleY: 0.97 };
    if (motion === "costume_act") return { dx: Math.sin(t * 2.4) * 6, dy: Math.sin(t * 4.8) * -5, rot: Math.sin(t * 2.4) * 0.035, scaleY: 1.01 };
    return { dx: 0, dy: Math.sin(t * 2.1) * 2.2, rot: 0, scaleY: 1 };
  }

  function drawBackground(ctx, w, h, bgKey) {
    ctx.clearRect(0, 0, w, h);
    if (bgKey === "transparent") return;
    if (bgKey === "light_grid") {
      ctx.fillStyle = "#F3F5FA";
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = "rgba(90,108,140,0.12)";
      ctx.lineWidth = 1;
      for (var gx = 0; gx < w; gx += 32) { ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, h); ctx.stroke(); }
      for (var gy = 0; gy < h; gy += 32) { ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(w, gy); ctx.stroke(); }
      return;
    }
    if (bgKey === "night_sky") {
      var grad = ctx.createLinearGradient(0, 0, 0, h);
      grad.addColorStop(0, "#10172A");
      grad.addColorStop(1, "#2A3560");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = "rgba(255,244,196,0.85)";
      ctx.beginPath(); ctx.arc(w - 86, 86, 26, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "rgba(255,255,255,0.6)";
      for (var s = 0; s < 18; s++) ctx.fillRect(((s * 97) % w), ((s * 61) % (h * 0.65)), 2, 2);
      return;
    }
    if (bgKey === "chroma_green") {
      ctx.fillStyle = "#00B140";
      ctx.fillRect(0, 0, w, h);
      return;
    }
    ctx.fillStyle = "#3B3F44";
    ctx.fillRect(0, 0, w, h);
  }

  function drawTintedImage(ctx, img, dx, dy, dw, dh, hexColor) {
    if (!hexColor || typeof document === "undefined") {
      ctx.drawImage(img, dx, dy, dw, dh);
      return;
    }
    if (!_tintCanvas) _tintCanvas = document.createElement("canvas");
    var cw = Math.max(1, Math.round(dw));
    var ch = Math.max(1, Math.round(dh));
    _tintCanvas.width = cw;
    _tintCanvas.height = ch;
    var tctx = _tintCanvas.getContext("2d");
    tctx.clearRect(0, 0, cw, ch);
    tctx.drawImage(img, 0, 0, cw, ch);
    tctx.globalCompositeOperation = "source-atop";
    tctx.fillStyle = hexColor;
    tctx.globalAlpha = 0.42;
    tctx.fillRect(0, 0, cw, ch);
    tctx.globalAlpha = 1;
    tctx.globalCompositeOperation = "source-over";
    ctx.drawImage(_tintCanvas, dx, dy, dw, dh);
  }

  function drawMannequin(ctx, charName) {
    var cloth = _state.dyes["옷"] || "#5D87C9";
    var pants = _state.dyes["바지"] || "#3C4658";
    var boots = _state.dyes["벨트·구두"] || "#6A4E3B";
    var hair = _state.dyes["헤어"] || "#D4A15A";

    ctx.save();
    ctx.fillStyle = hair;
    ctx.beginPath(); ctx.ellipse(258, 178, 46, 48, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#FBE2CF";
    ctx.beginPath(); ctx.ellipse(258, 188, 34, 38, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = hair;
    ctx.beginPath(); ctx.arc(258, 172, 36, Math.PI, 0); ctx.fill();
    if (_state.direction === "N") {
      ctx.fillStyle = hair;
      ctx.beginPath(); ctx.ellipse(258, 188, 38, 42, 0, 0, Math.PI * 2); ctx.fill();
    } else {
      ctx.fillStyle = "#2C3545";
      ctx.beginPath(); ctx.arc(245, 192, 3.5, 0, Math.PI * 2); ctx.arc(271, 192, 3.5, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = cloth;
    ctx.beginPath(); ctx.roundRect(222, 232, 72, 118, 18); ctx.fill();
    ctx.fillStyle = boots;
    ctx.fillRect(220, 336, 76, 12);
    ctx.fillStyle = cloth;
    ctx.beginPath(); ctx.roundRect(194, 240, 26, 92, 12); ctx.fill();
    ctx.beginPath(); ctx.roundRect(296, 240, 26, 92, 12); ctx.fill();
    ctx.fillStyle = "#FBE2CF";
    ctx.beginPath(); ctx.arc(207, 336, 10, 0, Math.PI * 2); ctx.arc(309, 336, 10, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = pants;
    ctx.beginPath(); ctx.roundRect(228, 348, 26, 104, 10); ctx.fill();
    ctx.beginPath(); ctx.roundRect(262, 348, 26, 104, 10); ctx.fill();
    ctx.fillStyle = boots;
    ctx.beginPath(); ctx.roundRect(224, 444, 32, 26, 8); ctx.fill();
    ctx.beginPath(); ctx.roundRect(260, 444, 32, 26, 8); ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.65)";
    ctx.font = "600 12px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(charName + " (" + (_state.direction === "N" ? "후면" : "정면") + " 마네킹)", 258, 512);
    ctx.restore();
  }

  function drawFrame(ts, hideGuides) {
    var canvas = document.getElementById("avatarSimCanvas");
    if (!canvas || !canvas.getContext) return;
    var ctx = canvas.getContext("2d");
    var w = canvas.width;
    var h = canvas.height;
    var man = getManifest();
    var ch = getCharMeta(_state.charId);
    if (!_animStart) _animStart = ts || 0;
    var elapsed = Math.max(0, ((ts || 0) - _animStart) / 1000);
    var mt = _drag.active ? { dx: 0, dy: 0, rot: 0, scaleY: 1 } : getMotionTransform(_state.motion, elapsed);

    drawBackground(ctx, w, h, _state.bg);

    // Shadow
    ctx.save();
    ctx.fillStyle = "rgba(0,0,0,0.22)";
    ctx.beginPath();
    ctx.ellipse(w / 2, h * 0.80, 62 * _state.zoom, 13 * _state.zoom, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.save();
    ctx.translate(w / 2 + mt.dx, h * 0.54 + mt.dy);
    ctx.scale((_state.flipX ? -1 : 1) * _state.zoom, _state.zoom * mt.scaleY);
    ctx.rotate(mt.rot);
    ctx.translate(-w / 2, -h * 0.54);

    var visibleLayers = getVisibleCanvasLayers();
    _layerBoxes = {};

    var drawLayer = function (entry) {
      var slotMeta = entry.slotMeta;
      var eq = entry.item;
      var t = entry.transform;
      var spriteKey = _state.charId + "/" + slotMeta.key + "/" + eq.id;
      var customSp = man.customSprites && man.customSprites[spriteKey];
      var srcPath = eq.icon || "";
      var ox = t.x;
      var oy = t.y;
      if (customSp && Array.isArray(customSp.frames) && customSp.frames.length) {
        var fps = Number(customSp.fps) || 8;
        var fi = Math.floor(elapsed * fps) % customSp.frames.length;
        srcPath = customSp.frames[fi];
        ox += Number(customSp.offsetX) || 0;
        oy += Number(customSp.offsetY) || 0;
      }
      var img = getCachedImage(safeImgSrc(srcPath));
      if (!img || !img._loaded || img._error) return;

      var anchor = slotMeta.anchor || { x: 258, y: 280, scale: 1.5 };
      var dw = Math.min(340, (img.naturalWidth || 40) * anchor.scale * t.scale);
      var dh = Math.min(340, (img.naturalHeight || 40) * anchor.scale * t.scale);
      var cx = anchor.x + ox;
      var cy = anchor.y + oy;

      _layerBoxes[slotMeta.key] = { cx: cx, cy: cy, halfW: dw / 2, halfH: dh / 2, zIndex: t.zIndex };

      var dyeHex = _state.dyes[SLOT_DYE_CHANNEL[slotMeta.key]] || "";
      ctx.save();
      ctx.translate(cx, cy);
      if (t.rot) ctx.rotate((t.rot * Math.PI) / 180);
      drawTintedImage(ctx, img, -dw / 2, -dh / 2, dw, dh, dyeHex);
      ctx.restore();
    };

    visibleLayers.filter(function (e) { return e.transform.zIndex < 42; }).forEach(drawLayer);

    // Character base sprite (supports local Base/Mask test + Step 7-B multi-frame sheet hook + TWDyeEngine)
    var activeCost = getActiveCostume(ch);
    var spMotion = activeCost && activeCost.sprites ? (activeCost.sprites[_state.motion] || activeCost.sprites["0"]) : null;
    var dirSpec = spMotion && spMotion.dirs ? (spMotion.dirs[_state.direction] || spMotion.dirs.S) : null;
    var basePath = _state.localTestBase || (dirSpec && dirSpec.base) || (ch && ch.baseSprite) || "";
    var maskPath = _state.localTestMask || (dirSpec && dirSpec.mask) || "";
    var baseImg = basePath ? getCachedImage(safeImgSrc(basePath)) : null;
    var maskImg = maskPath ? getCachedImage(safeImgSrc(maskPath)) : null;

    if (baseImg && baseImg._loaded && !baseImg._error) {
      var frameCount = Math.max(1, Number(spMotion && spMotion.frameCount) || 1);
      var fpsBase = Math.max(1, Number(spMotion && spMotion.fps) || 8);
      var frameIdx = frameCount > 1 ? (Math.floor(elapsed * fpsBase) % frameCount) : 0;
      var fw = Math.max(1, Math.floor(baseImg.naturalWidth / frameCount));
      var fh = Math.max(1, baseImg.naturalHeight);
      var ratio = Math.min((w * 0.85) / fw, (h * 0.82) / fh);
      var bw = fw * ratio;
      var bh = fh * ratio;
      var renderedBase = (frameCount === 1 && global.TWDyeEngine && typeof global.TWDyeEngine.renderMaskedSprite === "function")
        ? global.TWDyeEngine.renderMaskedSprite(baseImg, maskImg, _state.dyes, { fallbackChannel: "옷" })
        : baseImg;
      if (frameCount > 1) {
        ctx.drawImage(renderedBase, frameIdx * fw, 0, fw, fh, (w - bw) / 2, h * 0.80 - bh, bw, bh);
      } else {
        ctx.drawImage(renderedBase, (w - bw) / 2, h * 0.80 - bh, bw, bh);
      }
    } else {
      drawMannequin(ctx, ch ? ch.name : "캐릭터");
    }

    visibleLayers.filter(function (e) { return e.transform.zIndex >= 42; }).forEach(drawLayer);

    // Selection guide box (omitted during PNG export)
    if (!hideGuides && _layerBoxes[_state.activeSlot]) {
      var b = _layerBoxes[_state.activeSlot];
      var tSel = getLayerTransform(_state.activeSlot);
      ctx.save();
      ctx.translate(b.cx, b.cy);
      if (tSel.rot) ctx.rotate((tSel.rot * Math.PI) / 180);
      ctx.strokeStyle = "#38bdf8";
      ctx.lineWidth = 1.8 / Math.max(0.5, _state.zoom);
      ctx.setLineDash([6, 4]);
      ctx.strokeRect(-b.halfW, -b.halfH, b.halfW * 2, b.halfH * 2);
      ctx.setLineDash([]);
      ctx.fillStyle = "#38bdf8";
      var hs = 4.5 / Math.max(0.5, _state.zoom);
      [[-b.halfW, -b.halfH], [b.halfW, -b.halfH], [b.halfW, b.halfH], [-b.halfW, b.halfH]].forEach(function (pt) {
        ctx.beginPath(); ctx.arc(pt[0], pt[1], hs, 0, Math.PI * 2); ctx.fill();
      });
      ctx.restore();
    }

    ctx.restore();
  }

  function clientToLogicalCanvas(canvas, clientX, clientY) {
    var rect = canvas.getBoundingClientRect();
    var lx = ((clientX - rect.left) / Math.max(1, rect.width)) * canvas.width;
    var ly = ((clientY - rect.top) / Math.max(1, rect.height)) * canvas.height;
    var w = canvas.width;
    var h = canvas.height;
    // Invert zoom/flip around stage center
    var sx = (lx - w / 2) / ((_state.flipX ? -1 : 1) * _state.zoom) + w / 2;
    var sy = (ly - h * 0.54) / _state.zoom + h * 0.54;
    return { x: sx, y: sy };
  }

  function attachCanvasEvents(rerender) {
    var canvas = document.getElementById("avatarSimCanvas");
    if (!canvas || canvas.dataset.avBound === "1") return;
    canvas.dataset.avBound = "1";

    canvas.addEventListener("pointerdown", function (e) {
      var pt = clientToLogicalCanvas(canvas, e.clientX, e.clientY);
      var hitSlot = hitTestLayer(pt.x, pt.y);
      if (!hitSlot) return;
      _state.activeSlot = hitSlot;
      var curT = getLayerTransform(hitSlot);
      _drag = {
        active: true,
        slotKey: hitSlot,
        startCanvasX: pt.x,
        startCanvasY: pt.y,
        origX: curT.x,
        origY: curT.y
      };
      canvas.style.cursor = "grabbing";
      if (canvas.setPointerCapture) {
        try { canvas.setPointerCapture(e.pointerId); } catch (_) {}
      }
      drawFrame(performance.now ? performance.now() : Date.now());
    });

    canvas.addEventListener("pointermove", function (e) {
      var pt = clientToLogicalCanvas(canvas, e.clientX, e.clientY);
      if (!_drag.active) {
        canvas.style.cursor = hitTestLayer(pt.x, pt.y) ? "grab" : "default";
        return;
      }
      var nx = _drag.origX + (pt.x - _drag.startCanvasX);
      var ny = _drag.origY + (pt.y - _drag.startCanvasY);
      setLayerTransform(_drag.slotKey, { x: nx, y: ny });
      drawFrame(performance.now ? performance.now() : Date.now());
    });

    var endDrag = function () {
      if (!_drag.active) return;
      _drag.active = false;
      canvas.style.cursor = "grab";
      if (typeof rerender === "function") rerender();
    };
    canvas.addEventListener("pointerup", endDrag);
    canvas.addEventListener("pointercancel", endDrag);
  }

  function startLoop() {
    if (_state.stageMode !== "canvas") return;
    if (_rafId || typeof global.requestAnimationFrame !== "function") return;
    _mounted = true;
    var tick = function (ts) {
      if (!_mounted || _state.stageMode !== "canvas") { _rafId = null; return; }
      drawFrame(ts);
      _rafId = global.requestAnimationFrame(tick);
    };
    _rafId = global.requestAnimationFrame(tick);
  }

  function unmount() {
    _mounted = false;
    _drag.active = false;
    if (_rafId && typeof global.cancelAnimationFrame === "function") {
      global.cancelAnimationFrame(_rafId);
      _rafId = null;
    }
  }

  /* ==========================================================================
   * Offscreen Coordi Card PNG Exporter (960×640)
   * ========================================================================== */

  function loadImageAsync(src) {
    return new Promise(function (resolve) {
      if (!src || typeof Image === "undefined") return resolve(null);
      var img = new Image();
      img.onload = function () { resolve(img); };
      img.onerror = function () { resolve(null); };
      if (global.TWAsset && global.TWAsset.needsCors && global.TWAsset.needsCors(src)) {
        img.crossOrigin = "anonymous";
      }
      img.src = src;
    });
  }

  function exportBoardPng() {
    if (typeof document === "undefined") return;
    var summary = buildBoardSummary();
    var c = document.createElement("canvas");
    c.width = 960;
    c.height = 640;
    var ctx = c.getContext("2d");

    var bgGrad = ctx.createLinearGradient(0, 0, 960, 640);
    bgGrad.addColorStop(0, "#1E2538");
    bgGrad.addColorStop(1, "#0F172A");
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, 960, 640);

    ctx.fillStyle = "#F8FAFC";
    ctx.font = "bold 24px sans-serif";
    ctx.fillText("테일즈위버 코디 카드 · " + summary.char.name, 36, 48);
    ctx.fillStyle = "#94A3B8";
    ctx.font = "14px sans-serif";
    ctx.fillText(new Date().toISOString().slice(0, 10) + " · tw-db", 36, 72);

    var urls = [];
    var centerSrc = _state.customBoardPhoto || safeImgSrc(summary.char.baseSprite || summary.char.portrait || "");
    urls.push(loadImageAsync(centerSrc));
    var allSlots = summary.leftSlots.concat(summary.rightSlots);
    allSlots.forEach(function (sl) {
      urls.push(loadImageAsync(sl.item ? safeImgSrc(sl.item.icon) : ""));
    });

    Promise.all(urls).then(function (imgs) {
      var centerImg = imgs[0];
      // Center frame
      ctx.fillStyle = "rgba(255,255,255,0.06)";
      ctx.strokeStyle = "rgba(148,163,184,0.35)";
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.roundRect(336, 98, 288, 444, 18); ctx.fill(); ctx.stroke();
      if (centerImg) {
        var r = Math.min(264 / centerImg.naturalWidth, 420 / centerImg.naturalHeight);
        var dw = centerImg.naturalWidth * r;
        var dh = centerImg.naturalHeight * r;
        ctx.drawImage(centerImg, 480 - dw / 2, 320 - dh / 2, dw, dh);
      } else {
        ctx.fillStyle = "#CBD5E1";
        ctx.font = "bold 36px sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(summary.char.name, 480, 326);
        ctx.textAlign = "left";
      }

      var drawSlotBox = function (sl, x, y, img) {
        ctx.fillStyle = sl.item ? "rgba(59,130,246,0.14)" : "rgba(255,255,255,0.04)";
        ctx.strokeStyle = sl.item ? "rgba(96,165,250,0.65)" : "rgba(148,163,184,0.22)";
        ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.roundRect(x, y, 276, 78, 12); ctx.fill(); ctx.stroke();

        ctx.fillStyle = "rgba(15,23,42,0.55)";
        ctx.beginPath(); ctx.roundRect(x + 12, y + 12, 54, 54, 9); ctx.fill();
        if (img) {
          var ir = Math.min(44 / img.naturalWidth, 44 / img.naturalHeight);
          ctx.drawImage(img, x + 39 - (img.naturalWidth * ir) / 2, y + 39 - (img.naturalHeight * ir) / 2, img.naturalWidth * ir, img.naturalHeight * ir);
        }
        ctx.fillStyle = "#94A3B8";
        ctx.font = "bold 12px sans-serif";
        ctx.fillText(sl.label, x + 78, y + 30);
        ctx.fillStyle = sl.item ? "#F8FAFC" : "#64748B";
        ctx.font = "bold 14px sans-serif";
        var nm = sl.item ? String(sl.item.name) : "미착용";
        if (nm.length > 14) nm = nm.slice(0, 14) + "…";
        ctx.fillText(nm, x + 78, y + 54);
      };

      summary.leftSlots.forEach(function (sl, i) { drawSlotBox(sl, 36, 98 + i * 91, imgs[1 + i]); });
      summary.rightSlots.forEach(function (sl, i) { drawSlotBox(sl, 648, 98 + i * 91, imgs[6 + i]); });

      // Dye strip
      ctx.fillStyle = "#94A3B8";
      ctx.font = "bold 13px sans-serif";
      ctx.fillText("염색:", 36, 594);
      summary.activeDyes.forEach(function (d, i) {
        var dx = 86 + i * 214;
        ctx.fillStyle = d.hex || "rgba(148,163,184,0.2)";
        ctx.beginPath(); ctx.roundRect(dx, 576, 20, 20, 5); ctx.fill();
        ctx.fillStyle = "#E2E8F0";
        ctx.font = "11.5px sans-serif";
        var rgbObj = hexToRgb(d.hex);
        var txt = rgbObj
          ? (d.channel + " " + d.hex + " (" + rgbObj.r + "," + rgbObj.g + "," + rgbObj.b + ")")
          : (d.channel + " 기본");
        ctx.fillText(txt, dx + 26, 591);
      });

      var a = document.createElement("a");
      a.href = c.toDataURL("image/png");
      a.download = "tw_coordi_card_" + _state.charId + ".png";
      document.body.appendChild(a); a.click(); document.body.removeChild(a);
      _onToast("코디 카드 PNG를 저장했습니다.", "success");
    });
  }

  /* ==========================================================================
   * HTML Rendering (Left Catalog + Right Mode Switcher + Board / Canvas)
   * ========================================================================== */

  function drawBoardPreview() {
    var canvas = document.getElementById("avBoardPreviewCanvas");
    if (!canvas || !canvas.getContext) return;
    var ctx = canvas.getContext("2d");
    var w = canvas.width;
    var h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    var grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, "#243047");
    grad.addColorStop(1, "#131b2b");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    var ch = getCharMeta(_state.charId);
    var activeCost = getActiveCostume(ch);
    var spMotion = activeCost && activeCost.sprites ? (activeCost.sprites[_state.motion] || activeCost.sprites["0"]) : null;
    var dirSpec = spMotion && spMotion.dirs ? (spMotion.dirs[_state.direction] || spMotion.dirs.S) : null;
    var hasMultiDye = Boolean(_state.dyes["바지"] || _state.dyes["벨트·구두"] || _state.dyes["헤어"]);
    var basePath = _state.localTestBase || (dirSpec && dirSpec.base) || (ch && ch.baseSprite) || "";
    var maskPath = _state.localTestMask || (dirSpec && dirSpec.mask) || "";

    if (basePath && (maskPath || !hasMultiDye)) {
      var img = getCachedImage(safeImgSrc(basePath));
      var maskImg = maskPath ? getCachedImage(safeImgSrc(maskPath)) : null;
      if (img && img._loaded && !img._error) {
        var rendered = (global.TWDyeEngine && typeof global.TWDyeEngine.renderMaskedSprite === "function")
          ? global.TWDyeEngine.renderMaskedSprite(img, maskImg, _state.dyes, { fallbackChannel: "옷" })
          : img;
        var ratio = Math.min((w - 24) / Math.max(1, img.naturalWidth), (h - 24) / Math.max(1, img.naturalHeight));
        var dw = img.naturalWidth * ratio;
        var dh = img.naturalHeight * ratio;
        ctx.drawImage(rendered, (w - dw) / 2, (h - dh) / 2, dw, dh);
        return;
      } else if (img && !img._error) {
        var prevOnload = img.onload;
        img.onload = function () {
          if (typeof prevOnload === "function") prevOnload();
          drawBoardPreview();
        };
      }
    }

    ctx.save();
    var sc = Math.min(w / 320, h / 430);
    ctx.translate(w / 2, h / 2 + 12);
    ctx.scale(sc, sc);
    ctx.translate(-258, -325);
    drawMannequin(ctx, ch ? ch.name : "캐릭터");
    ctx.restore();
  }

  function syncLiveDyeDom(hex) {
    var rgb = hexToRgb(hex);
    if (rgb) {
      var rEl = document.getElementById("avRgbValR");
      var gEl = document.getElementById("avRgbValG");
      var bEl = document.getElementById("avRgbValB");
      if (rEl) rEl.textContent = String(rgb.r);
      if (gEl) gEl.textContent = String(rgb.g);
      if (bEl) bEl.textContent = String(rgb.b);
      var slR = document.querySelector('[data-av-rgb="r"]');
      var slG = document.querySelector('[data-av-rgb="g"]');
      var slB = document.querySelector('[data-av-rgb="b"]');
      if (slR && document.activeElement !== slR) slR.value = String(rgb.r);
      if (slG && document.activeElement !== slG) slG.value = String(rgb.g);
      if (slB && document.activeElement !== slB) slB.value = String(rgb.b);
    }
    var hxEl = document.getElementById("avDyeHexInput");
    if (hxEl && document.activeElement !== hxEl) hxEl.value = hex;
    var cpEl = document.getElementById("avDyeColorPicker");
    if (cpEl && document.activeElement !== cpEl) cpEl.value = hex;

    document.querySelectorAll('.av-dye-ch[data-ch="' + _state.activeDyeChannel + '"] .av-dye-sw').forEach(function (el) {
      el.style.background = hex;
    });
    document.querySelectorAll(".av-board-dye-pill").forEach(function (pill) {
      if ((pill.textContent || "").trim() === _state.activeDyeChannel) {
        var dot = pill.querySelector("i");
        if (dot) dot.style.background = hex;
      }
    });

    if (_state.stageMode === "canvas") drawFrame(performance.now ? performance.now() : Date.now());
    else drawBoardPreview();
  }

  function renderBoardStage(summary) {
    var renderSlotCard = function (sl) {
      var isAct = sl.key === _state.activeSlot;
      var src = sl.item ? safeImgSrc(sl.item.icon) : "";
      return (
        '<div class="av-board-slot' + (isAct ? " is-active" : "") + (sl.item ? " is-filled" : "") + '" data-av-action="select-slot" data-slot="' + esc(sl.key) + '">' +
          '<div class="av-board-thumb">' +
            (src ? '<img src="' + esc(src) + '" alt="' + esc(sl.item.name) + '" loading="lazy" />' : '<span class="slot-emblem">+</span>') +
          "</div>" +
          '<div class="av-board-meta">' +
            '<span class="av-board-label">' + esc(sl.label) + "</span>" +
            '<strong class="av-board-name">' + esc(sl.item ? sl.item.name : "미착용") + "</strong>" +
          "</div>" +
          (sl.item ? '<button type="button" class="av-board-x" data-av-action="unequip-slot" data-slot="' + esc(sl.key) + '" title="해제">×</button>' : "") +
        "</div>"
      );
    };

    var centerImgSrc = _state.customBoardPhoto || safeImgSrc(summary.char.baseSprite || summary.char.portrait || "");
    var dyeBadges = summary.activeDyes.map(function (d) {
      return '<span class="av-board-dye-pill"><i style="' + (d.hex ? "background:" + esc(d.hex) : "") + '"></i>' + esc(d.channel) + "</span>";
    }).join("");

    var sourceRows = summary.equippedList.length === 0
      ? '<span class="muted-note">좌측 목록에서 파츠를 착용하면 이곳에 이름과 획득처가 정리됩니다.</span>'
      : summary.equippedList.map(function (sl) {
          var srcTxt = sl.item.source || "-";
          return (
            '<div class="av-src-row">' +
              '<span class="cat-tag">' + esc(sl.label) + "</span>" +
              '<strong>' + esc(sl.item.name) + "</strong>" +
              '<span class="muted-note">' + esc(srcTxt) + "</span>" +
            "</div>"
          );
        }).join("");

    return (
      '<div class="av-board-grid">' +
        '<div class="av-board-col">' + summary.leftSlots.map(renderSlotCard).join("") + "</div>" +
        '<div class="av-board-center">' +
          '<div class="av-board-frame">' +
            (_state.customBoardPhoto
              ? '<img src="' + esc(_state.customBoardPhoto) + '" alt="' + esc(summary.char.name) + '" class="av-board-photo" />'
              : '<canvas id="avBoardPreviewCanvas" class="av-board-canvas" width="240" height="320" aria-label="' + esc(summary.char.name) + ' 실시간 염색 미리보기"></canvas>') +
          "</div>" +
          '<div class="av-board-dye-row">' + dyeBadges + "</div>" +
          '<div class="av-board-actions">' +
            '<label class="btn btn-sm btn-soft" for="avBoardPhotoInput" style="cursor:pointer;">+ 인게임 스샷 올리기</label>' +
            '<input type="file" id="avBoardPhotoInput" accept="image/*" class="visually-hidden" />' +
            (_state.customBoardPhoto ? '<button type="button" class="btn btn-sm" data-av-action="clear-board-photo">스샷 초기화</button>' : "") +
            '<button type="button" class="btn btn-sm btn-primary" data-av-action="export-board-png">코디 카드 PNG 저장</button>' +
          "</div>" +
        "</div>" +
        '<div class="av-board-col">' + summary.rightSlots.map(renderSlotCard).join("") + "</div>" +
      "</div>" +
      '<div class="av-board-sources">' +
        '<div class="av-board-sources-head"><strong>착용 목록 · 획득처 요약 (' + summary.equippedList.length + '/10)</strong>' +
        '<button type="button" class="btn btn-sm" data-av-action="set-stage-mode" data-mode="canvas">스프라이트 합성으로 이동 →</button></div>' +
        '<div class="av-src-list">' + sourceRows + "</div>" +
      "</div>"
    );
  }

  function renderCanvasStage(man) {
    var motionBtns = man.motions.map(function (m) {
      return '<button type="button" class="av-ov-btn' + (_state.motion === m.key ? " is-active" : "") + '" data-av-action="set-motion" data-val="' + esc(m.key) + '">' + esc(m.label) + "</button>";
    }).join("");

    var bgBtns = man.backgrounds.map(function (b) {
      return '<button type="button" class="av-bg-dot' + (_state.bg === b.key ? " is-active" : "") + '" data-av-action="set-bg" data-val="' + esc(b.key) + '" title="' + esc(b.label) + '" style="background:' + esc(b.css === "transparent" ? "repeating-conic-gradient(#ccc 0% 25%, #fff 0% 50%) 50%/8px 8px" : b.css) + ';"></button>';
    }).join("");

    var allLayersDesc = getAllEquippedLayersDesc();
    var hiddenIconCount = allLayersDesc.filter(function (x) { return !x.isSprite && !_state.showIconsOnCanvas; }).length;
    var activeMeta = getSlotMeta(_state.activeSlot);
    var curT = getLayerTransform(_state.activeSlot);

    var layerRowsHtml = allLayersDesc.length === 0
      ? '<div class="muted-note" style="padding:6px 0;">착용된 레이어가 없습니다. 좌측에서 투명 PNG/WebP 스프라이트를 올려 합성해보세요.</div>'
      : allLayersDesc.map(function (entry) {
          var isAct = entry.slotKey === _state.activeSlot;
          return (
            '<div class="av-layer-row' + (isAct ? " is-active" : "") + (entry.transform.hidden ? " is-hidden" : "") + '" data-av-action="select-slot" data-slot="' + esc(entry.slotKey) + '">' +
              '<span class="av-layer-badge' + (entry.isSprite ? " is-sprite" : "") + '">' + (entry.isSprite ? "스프라이트" : "아이콘") + "</span>" +
              '<span class="av-layer-name"><b>' + esc(entry.slotMeta.label) + "</b> · " + esc(entry.item.name) + "</span>" +
              '<div class="av-layer-btns">' +
                '<button type="button" class="btn btn-sm" data-av-action="layer-up" data-slot="' + esc(entry.slotKey) + '" title="앞으로">▲</button>' +
                '<button type="button" class="btn btn-sm" data-av-action="layer-down" data-slot="' + esc(entry.slotKey) + '" title="뒤로">▼</button>' +
                '<button type="button" class="btn btn-sm" data-av-action="layer-toggle-vis" data-slot="' + esc(entry.slotKey) + '" title="표시/숨김">' + (entry.transform.hidden ? "숨김" : "표시") + "</button>" +
                '<button type="button" class="btn btn-sm btn-danger" data-av-action="unequip-slot" data-slot="' + esc(entry.slotKey) + '" title="해제">×</button>' +
              "</div>" +
            "</div>"
          );
        }).join("");

    return (
      '<div class="av-canvas-banner">' +
        '<div class="av-dir-group" role="group" aria-label="캐릭터 방향">' +
          getSupportedDirections().map(function (dirKey) {
            var dLbl = dirKey === "S" ? "정면(S)" : (dirKey === "N" ? "후면(N)" : dirKey);
            return '<button type="button" class="btn btn-sm' + (_state.direction === dirKey ? " btn-primary" : "") + '" data-av-action="set-dir" data-dir="' + esc(dirKey) + '">' + esc(dLbl) + "</button>";
          }).join("") +
        "</div>" +
        '<label class="av-icon-toggle"><input type="checkbox" id="avShowIconsToggle"' + (_state.showIconsOnCanvas ? " checked" : "") + ' /> <span>아이콘 표시</span></label>' +
        '<label class="btn btn-sm btn-soft" for="avTestBaseInput" style="cursor:pointer;" title="마스크 염색 테스트용 베이스 PNG">+ Base PNG</label><input type="file" id="avTestBaseInput" accept="image/*" class="visually-hidden" />' +
        '<label class="btn btn-sm btn-soft" for="avTestMaskInput" style="cursor:pointer;" title="4채널 RGB 마스크 PNG (R:옷/G:벨트/B:바지/C:헤어)">+ Mask PNG</label><input type="file" id="avTestMaskInput" accept="image/*" class="visually-hidden" />' +
        ((_state.localTestBase || _state.localTestMask) ? '<button type="button" class="btn btn-sm" data-av-action="clear-local-mask">테스트 초기화</button>' : "") +
        '<span class="muted-note">' +
          (hiddenIconCount > 0
            ? ("아이콘 항목 " + hiddenIconCount + "개 숨김 중 · 캔버스에서는 투명 착용 스프라이트를 드래그하세요.")
            : "캔버스 위 레이어를 마우스로 드래그해 이동하세요.") +
        "</span>" +
      "</div>" +
      '<div class="av-stage-wrap">' +
        '<canvas id="avatarSimCanvas" width="' + (man.canvas ? man.canvas.width : 516) + '" height="' + (man.canvas ? man.canvas.height : 600) + '"></canvas>' +
        '<div class="av-ov-left"><span class="av-ov-title">동작</span>' + motionBtns + "</div>" +
        '<div class="av-ov-top-right">' +
          '<div class="av-zoom-row">' +
            '<button type="button" class="av-ov-btn" data-av-action="zoom-out">−</button>' +
            '<span>' + _state.zoom.toFixed(1) + 'x</span>' +
            '<button type="button" class="av-ov-btn" data-av-action="zoom-in">+</button>' +
          "</div>" +
          '<button type="button" class="av-ov-btn' + (_state.flipX ? " is-active" : "") + '" data-av-action="flip-x">좌우 반전</button>' +
          '<div class="av-bg-row">' + bgBtns + "</div>" +
          '<button type="button" class="av-ov-btn is-accent" data-av-action="export-png">합성 PNG 저장</button>' +
        "</div>" +
      "</div>" +
      '<div class="av-layer-panel">' +
        '<div class="av-layer-head"><strong>레이어 순서 (위쪽이 앞)</strong>' +
          '<button type="button" class="btn btn-sm" data-av-action="reset-transform" data-slot="' + esc(_state.activeSlot) + '">선택 레이어 위치 초기화</button>' +
        "</div>" +
        '<div class="av-layer-list">' + layerRowsHtml + "</div>" +
        '<div class="av-transform-bar">' +
          '<span><b>' + esc(activeMeta ? activeMeta.label : _state.activeSlot) + "</b></span>" +
          '<label>X <input type="range" min="-200" max="200" value="' + curT.x + '" data-av-transform="x" /> <em>' + curT.x + "</em></label>" +
          '<label>Y <input type="range" min="-200" max="200" value="' + curT.y + '" data-av-transform="y" /> <em>' + curT.y + "</em></label>" +
          '<label>크기 <input type="range" min="0.2" max="3.5" step="0.05" value="' + curT.scale + '" data-av-transform="scale" /> <em>' + curT.scale + "x</em></label>" +
          '<label>회전 <input type="range" min="-180" max="180" value="' + curT.rot + '" data-av-transform="rot" /> <em>' + curT.rot + "°</em></label>" +
        "</div>" +
      "</div>"
    );
  }

  function renderHtml() {
    var man = getManifest();
    var ch = getCharMeta(_state.charId);
    var parts = getPartsForSlot(_state.activeSlot, _state.charId);
    var equippedCur = _state.equipped[_state.activeSlot];
    var summary = buildBoardSummary();

    var charOpts = man.characters.map(function (c) {
      return '<option value="' + esc(c.id) + '"' + (c.id === _state.charId ? " selected" : "") + ">" + esc(c.name) + "</option>";
    }).join("");

    var slotBtns = man.slots.map(function (s) {
      var isAct = s.key === _state.activeSlot;
      var hasEq = Boolean(_state.equipped[s.key]);
      var icSrc = safeImgSrc(s.icon);
      return (
        '<button type="button" class="av-slot-btn' + (isAct ? " is-active" : "") + (hasEq ? " is-equipped" : "") + '" data-av-action="select-slot" data-slot="' + esc(s.key) + '">' +
          (icSrc ? '<img src="' + esc(icSrc) + '" alt="" class="av-slot-ic" />' : '<span class="av-slot-dot"></span>') +
          "<span>" + esc(s.label) + "</span>" +
        "</button>"
      );
    }).join("");

    var portraitSrc = ch && ch.portrait ? safeImgSrc(ch.portrait) : "";
    var partsHtml = _state.showMyOutfits
      ? renderOutfitsPanel()
      : (parts.length === 0
          ? '<div class="items-empty">이 부위에 표시할 로컬 리소스가 없습니다.<br><small>위 <strong>로컬 스프라이트 업로드</strong> 버튼으로 투명 PNG/WebP를 직접 올려 착용해보세요.</small></div>'
          : '<div class="av-part-grid">' + parts.map(function (it) {
              var isEq = equippedCur && equippedCur.id === it.id;
              var isOwned = _state.ownedIds.indexOf(it.id) >= 0;
              var pSrc = safeImgSrc(it.icon);
              var isSp = isWearableSprite(_state.activeSlot, it);
              return (
                '<div class="av-part-card' + (isEq ? " is-active" : "") + '" data-av-action="equip-part" data-id="' + esc(it.id) + '">' +
                  '<button type="button" class="av-own-btn' + (isOwned ? " is-owned" : "") + '" data-av-action="toggle-own" data-id="' + esc(it.id) + '" title="보유 체크">✔</button>' +
                  '<div class="av-part-img">' +
                    (pSrc ? '<img src="' + esc(pSrc) + '" alt="' + esc(it.name) + '" loading="lazy" />' : '<span class="slot-emblem">◇</span>') +
                    (isSp ? '<span class="av-sprite-tag">SP</span>' : (it.isNew ? '<span class="upd-new-badge cos-card-new">NEW</span>' : "")) +
                  "</div>" +
                  '<div class="av-part-name">' + esc(it.name) + "</div>" +
                "</div>"
              );
            }).join("") + "</div>");

    var dyeChannels = (ch && ch.dyeChannels) || ["옷", "벨트·구두", "바지", "헤어"];
    var channelBtns = dyeChannels.map(function (chName) {
      var curHex = _state.dyes[chName] || "";
      return (
        '<button type="button" class="av-dye-ch' + (_state.activeDyeChannel === chName ? " is-active" : "") + '" data-av-action="set-dye-channel" data-ch="' + esc(chName) + '">' +
          '<span class="av-dye-sw" style="' + (curHex ? "background:" + esc(curHex) : "") + '"></span>' +
          "<span>" + esc(chName) + "</span>" +
          (curHex ? '<span class="av-dye-x" data-av-action="clear-dye" data-ch="' + esc(chName) + '">×</span>' : "") +
        "</button>"
      );
    }).join("");

    var allPal = man.dyePalette || [];
    var presetGroups = ["전체"];
    allPal.forEach(function (sw) {
      var pg = sw.presetGroup || "기본";
      if (presetGroups.indexOf(pg) < 0) presetGroups.push(pg);
    });
    var filteredPal = allPal.filter(function (sw) {
      return _state.dyePresetGroup === "전체" || (sw.presetGroup || "기본") === _state.dyePresetGroup;
    });
    var presetGroupChips = presetGroups.map(function (pg) {
      return '<button type="button" class="av-dye-grp-chip' + (_state.dyePresetGroup === pg ? " is-active" : "") + '" data-av-action="set-dye-group" data-group="' + esc(pg) + '">' + esc(pg) + "</button>";
    }).join("");
    var paletteHtml = filteredPal.map(function (sw) {
      var isOn = _state.dyes[_state.activeDyeChannel] === sw.hex.toUpperCase();
      return '<button type="button" class="av-pal-sw' + (isOn ? " is-active" : "") + '" data-av-action="apply-dye" data-hex="' + esc(sw.hex) + '" title="' + esc(sw.name + " " + sw.hex + (sw.presetGroup ? " [" + sw.presetGroup + "]" : "")) + '" style="background:' + esc(sw.hex) + ';"></button>';
    }).join("");

    var curChHex = _state.dyes[_state.activeDyeChannel] || "#5D87C9";
    var curRgb = hexToRgb(curChHex) || { r: 93, g: 135, b: 201 };
    var compHex = global.TWDyeEngine ? global.TWDyeEngine.getComplementaryHex(curChHex) : "#C99F5D";
    var toneHexes = global.TWDyeEngine ? global.TWDyeEngine.getToneOnToneHexes(curChHex) : [];
    var rgbSlidersHtml =
      '<div class="av-rgb-editor">' +
        '<div class="av-rgb-top">' +
          '<input type="color" id="avDyeColorPicker" value="' + esc(curChHex) + '" aria-label="채널 색상 선택" />' +
          '<input type="text" id="avDyeHexInput" class="text-input av-hex-input" value="' + esc(curChHex) + '" maxlength="7" aria-label="HEX 직접 입력" />' +
          '<span class="av-harmony-row">' +
            '<small>톤온톤</small>' +
            toneHexes.map(function (hx) { return '<button type="button" class="av-pal-sw is-mini" data-av-action="apply-dye" data-hex="' + esc(hx) + '" title="톤온톤 ' + esc(hx) + '" style="background:' + esc(hx) + ';"></button>'; }).join("") +
            '<small>보색</small>' +
            '<button type="button" class="av-pal-sw is-mini" data-av-action="apply-dye" data-hex="' + esc(compHex) + '" title="보색 ' + esc(compHex) + '" style="background:' + esc(compHex) + ';"></button>' +
          "</span>" +
        "</div>" +
        '<div class="av-rgb-sliders">' +
          '<label>R <input type="range" min="0" max="255" value="' + curRgb.r + '" data-av-rgb="r" /> <em id="avRgbValR">' + curRgb.r + "</em></label>" +
          '<label>G <input type="range" min="0" max="255" value="' + curRgb.g + '" data-av-rgb="g" /> <em id="avRgbValG">' + curRgb.g + "</em></label>" +
          '<label>B <input type="range" min="0" max="255" value="' + curRgb.b + '" data-av-rgb="b" /> <em id="avRgbValB">' + curRgb.b + "</em></label>" +
        "</div>" +
      "</div>";

    var finderHtml = !_state.showColorFinder ? "" : (function () {
      var matches = findNearestDyes(_state.colorFinderHex, man.dyePalette, 4);
      return (
        '<div class="av-finder-box">' +
          '<div class="av-finder-row">' +
            '<input type="color" id="avFinderColor" value="' + esc(_state.colorFinderHex) + '" />' +
            '<input type="text" id="avFinderHex" class="text-input" value="' + esc(_state.colorFinderHex) + '" maxlength="7" />' +
          "</div>" +
          '<div class="av-finder-results">' +
            matches.map(function (m) {
              return (
                '<button type="button" class="av-finder-chip" data-av-action="apply-dye" data-hex="' + esc(m.swatch.hex) + '">' +
                  '<span class="av-dye-sw" style="background:' + esc(m.swatch.hex) + '"></span>' +
                  '<span>' + esc(m.swatch.name) + ' <b>' + m.matchPct + '%</b></span>' +
                "</button>"
              );
            }).join("") +
          "</div>" +
        "</div>"
      );
    })();

    return (
      '<div class="av-sim-layout">' +
        '<aside class="av-left-panel">' +
          '<div class="av-char-bar">' +
            '<div class="av-char-avatar">' +
              (portraitSrc ? '<img src="' + esc(portraitSrc) + '" alt="' + esc(ch.name) + '" />' : '<span>' + esc(ch.name.slice(0, 1)) + "</span>") +
            "</div>" +
            '<select id="avCharSelect" class="select-input">' + charOpts + "</select>" +
            '<button type="button" class="btn btn-sm' + (_state.showMyOutfits ? " btn-primary" : "") + '" data-av-action="toggle-outfits">내 코디 (' + _state.savedOutfits.length + ")</button>" +
          "</div>" +
          '<div class="av-slots-wrap">' + slotBtns + "</div>" +
          '<div class="av-filter-bar">' +
            '<input type="text" id="avPartSearch" class="search-input" value="' + esc(_state.search) + '" placeholder="부위 아이템 검색" />' +
            '<select id="avPartSort" class="select-input">' +
              '<option value="default"' + (_state.sort === "default" ? " selected" : "") + '>기본</option>' +
              '<option value="newest"' + (_state.sort === "newest" ? " selected" : "") + '>최신순</option>' +
              '<option value="name"' + (_state.sort === "name" ? " selected" : "") + '>이름순</option>' +
            "</select>" +
            '<button type="button" class="toggle-pill' + (_state.onlyNew ? " active" : "") + '" data-av-action="toggle-new">New</button>' +
            '<button type="button" class="toggle-pill' + (_state.onlyOwned ? " active" : "") + '" data-av-action="toggle-owned-only">보유만</button>' +
          "</div>" +
          '<div class="av-tool-bar">' +
            '<label class="btn btn-sm btn-soft" for="avLocalFileInput" style="cursor:pointer;">+ 로컬 스프라이트 업로드</label>' +
            '<input type="file" id="avLocalFileInput" accept="image/*" class="visually-hidden" />' +
            '<button type="button" class="btn btn-sm" data-av-action="open-db-tab">DB에서 찾기</button>' +
            '<button type="button" class="btn btn-sm" data-av-action="clear-all">착용 해제</button>' +
          "</div>" +
          '<div class="av-parts-scroll">' + partsHtml + "</div>" +
        "</aside>" +
        '<section class="av-right-panel">' +
          '<div class="av-mode-bar">' +
            '<div class="av-mode-tabs" role="tablist" aria-label="시뮬레이터 모드">' +
              '<button type="button" class="av-mode-btn' + (_state.stageMode === "board" ? " is-active" : "") + '" data-av-action="set-stage-mode" data-mode="board">코디 보드</button>' +
              '<button type="button" class="av-mode-btn' + (_state.stageMode === "canvas" ? " is-active" : "") + '" data-av-action="set-stage-mode" data-mode="canvas">레이어 합성</button>' +
            "</div>" +
            '<span class="muted-note">' + (_state.stageMode === "board" ? "아이콘을 슬롯 카드로 깔끔하게 정리" : "착용 스프라이트 드래그 · 회전 · Z순서") + "</span>" +
          "</div>" +
          (_state.stageMode === "board" ? renderBoardStage(summary) : renderCanvasStage(man)) +
          '<div class="av-dye-panel">' +
            '<div class="av-dye-head">' +
              '<strong>염색 · ' + esc(_state.activeDyeChannel) + "</strong>" +
              '<div class="av-dye-actions">' +
                '<button type="button" class="btn btn-sm" data-av-action="copy-rgb-recipe">RGB 레시피 복사</button>' +
                '<button type="button" class="btn btn-sm' + (_state.showColorFinder ? " btn-primary" : "") + '" data-av-action="toggle-finder">색상 찾기</button>' +
                '<button type="button" class="btn btn-sm" data-av-action="clear-all-dyes">전부 지우기</button>' +
              "</div>" +
            "</div>" +
            '<div class="av-dye-channels">' + channelBtns + "</div>" +
            rgbSlidersHtml +
            '<div class="av-dye-grp-bar">' + presetGroupChips + "</div>" +
            '<div class="av-palette-grid">' + paletteHtml + "</div>" +
            finderHtml +
          "</div>" +
          '<div class="av-save-bar">' +
            '<input type="text" id="avOutfitName" class="text-input" placeholder="코디 이름 (예: 트윈문 루시안)" />' +
            '<button type="button" class="btn btn-sm btn-primary" data-av-action="save-outfit">내 코디 저장</button>' +
            '<button type="button" class="btn btn-sm" data-av-action="copy-code">코드 복사</button>' +
            '<button type="button" class="btn btn-sm" data-av-action="import-code">코드 불러오기</button>' +
          "</div>" +
        "</section>" +
      "</div>"
    );
  }

  function buildPartsHtmlOnly() {
    if (_state.showMyOutfits) return renderOutfitsPanel();
    var parts = getPartsForSlot(_state.activeSlot, _state.charId);
    var equippedCur = _state.equipped[_state.activeSlot];
    if (parts.length === 0) {
      return '<div class="items-empty">이 부위에 표시할 로컬 리소스가 없습니다.<br><small>위 <strong>로컬 스프라이트 업로드</strong> 버튼으로 투명 PNG/WebP를 직접 올려 착용해보세요.</small></div>';
    }
    return '<div class="av-part-grid">' + parts.map(function (it) {
      var isEq = equippedCur && equippedCur.id === it.id;
      var isOwned = _state.ownedIds.indexOf(it.id) >= 0;
      var pSrc = safeImgSrc(it.icon);
      var isSp = isWearableSprite(_state.activeSlot, it);
      return (
        '<div class="av-part-card' + (isEq ? " is-active" : "") + '" data-av-action="equip-part" data-id="' + esc(it.id) + '">' +
          '<button type="button" class="av-own-btn' + (isOwned ? " is-owned" : "") + '" data-av-action="toggle-own" data-id="' + esc(it.id) + '" title="보유 체크">✔</button>' +
          '<div class="av-part-img">' +
            (pSrc ? '<img src="' + esc(pSrc) + '" alt="' + esc(it.name) + '" loading="lazy" />' : '<span class="slot-emblem">◇</span>') +
            (isSp ? '<span class="av-sprite-tag">SP</span>' : (it.isNew ? '<span class="upd-new-badge cos-card-new">NEW</span>' : "")) +
          "</div>" +
          '<div class="av-part-name">' + esc(it.name) + "</div>" +
        "</div>"
      );
    }).join("") + "</div>";
  }

  function updatePartsListOnly() {
    if (typeof document === "undefined") return false;
    var scrollEl = document.querySelector(".av-parts-scroll");
    if (!scrollEl) return false;
    scrollEl.innerHTML = buildPartsHtmlOnly();
    return true;
  }

  function renderOutfitsPanel() {
    if (!_state.savedOutfits.length) {
      return '<div class="items-empty">저장된 코디가 없습니다. 우측 하단에서 코디를 저장해보세요.</div>';
    }
    return '<div class="av-outfit-list">' + _state.savedOutfits.map(function (o) {
      var eqCount = Object.keys(o.equipped || {}).length;
      return (
        '<div class="av-outfit-item">' +
          '<div><strong>' + esc(o.name) + '</strong><small>' + esc(o.charId) + " · 착용 " + eqCount + "부위</small></div>" +
          '<div class="av-outfit-actions">' +
            '<button type="button" class="btn btn-sm btn-primary" data-av-action="load-outfit" data-id="' + esc(o.id) + '">불러오기</button>' +
            '<button type="button" class="btn btn-sm btn-danger" data-av-action="delete-outfit" data-id="' + esc(o.id) + '">삭제</button>' +
          "</div>" +
        "</div>"
      );
    }).join("") + "</div>";
  }

  /* ==========================================================================
   * Event Handlers
   * ========================================================================== */

  function handleClick(e, rerender) {
    var btn = e.target.closest("[data-av-action]");
    if (!btn) return false;
    var act = btn.dataset.avAction;

    if (act === "set-stage-mode") { setStageMode(btn.dataset.mode); }
    else if (act === "set-dir") { setDirection(btn.dataset.dir); }
    else if (act === "set-dye-group") { _state.dyePresetGroup = btn.dataset.group || "전체"; }
    else if (act === "clear-local-mask") { _state.localTestBase = ""; _state.localTestMask = ""; _onToast("로컬 Base/Mask 테스트를 초기화했습니다."); }
    else if (act === "copy-rgb-recipe") {
      var chMeta = getCharMeta(_state.charId);
      var recipe = global.TWDyeEngine ? global.TWDyeEngine.formatInGameRecipeText(_state.dyes, chMeta && chMeta.name) : JSON.stringify(_state.dyes);
      if (global.navigator && global.navigator.clipboard && global.navigator.clipboard.writeText) {
        global.navigator.clipboard.writeText(recipe).then(function () { _onToast("RGB 염색 레시피를 복사했습니다.", "success"); }).catch(function () { if (global.prompt) global.prompt("염색 레시피:", recipe); });
      } else if (global.prompt) {
        global.prompt("염색 레시피:", recipe);
      }
      return true;
    }
    else if (act === "select-slot") { _state.activeSlot = btn.dataset.slot; _state.showMyOutfits = false; }
    else if (act === "toggle-own") { e.stopPropagation(); toggleOwned(btn.dataset.id); }
    else if (act === "equip-part") {
      var list = getPartsForSlot(_state.activeSlot, _state.charId);
      var item = list.find(function (x) { return x.id === btn.dataset.id; });
      if (item) {
        if (_state.equipped[_state.activeSlot] && _state.equipped[_state.activeSlot].id === item.id) {
          unequipSlot(_state.activeSlot);
        } else {
          equipItem(_state.activeSlot, item);
        }
      }
    }
    else if (act === "unequip-slot") { e.stopPropagation(); unequipSlot(btn.dataset.slot); }
    else if (act === "clear-all") { clearAllEquipped(); _onToast("모든 착용 파츠를 해제했습니다."); }
    else if (act === "clear-board-photo") { clearCustomBoardPhoto(); }
    else if (act === "export-board-png") { exportBoardPng(); return true; }
    else if (act === "layer-up") { e.stopPropagation(); moveLayerOrder(btn.dataset.slot, "up"); }
    else if (act === "layer-down") { e.stopPropagation(); moveLayerOrder(btn.dataset.slot, "down"); }
    else if (act === "layer-toggle-vis") {
      e.stopPropagation();
      var sk = btn.dataset.slot;
      setLayerTransform(sk, { hidden: !getLayerTransform(sk).hidden });
    }
    else if (act === "reset-transform") { resetLayerTransform(btn.dataset.slot || _state.activeSlot); }
    else if (act === "set-motion") { _state.motion = btn.dataset.val; }
    else if (act === "set-bg") { _state.bg = btn.dataset.val; }
    else if (act === "zoom-in") { _state.zoom = Math.min(3, Math.round((_state.zoom + 0.2) * 10) / 10); }
    else if (act === "zoom-out") { _state.zoom = Math.max(0.6, Math.round((_state.zoom - 0.2) * 10) / 10); }
    else if (act === "flip-x") { _state.flipX = !_state.flipX; }
    else if (act === "toggle-new") { _state.onlyNew = !_state.onlyNew; }
    else if (act === "toggle-owned-only") { _state.onlyOwned = !_state.onlyOwned; }
    else if (act === "toggle-outfits") { _state.showMyOutfits = !_state.showMyOutfits; }
    else if (act === "set-dye-channel") { _state.activeDyeChannel = btn.dataset.ch; }
    else if (act === "apply-dye") { setDye(_state.activeDyeChannel, btn.dataset.hex); }
    else if (act === "clear-dye") { e.stopPropagation(); clearDye(btn.dataset.ch); }
    else if (act === "clear-all-dyes") { clearAllDyes(); }
    else if (act === "toggle-finder") { _state.showColorFinder = !_state.showColorFinder; }
    else if (act === "save-outfit") {
      var nmEl = document.getElementById("avOutfitName");
      var saved = saveOutfit(nmEl ? nmEl.value : "");
      _onToast("'" + saved.name + "' 코디를 저장했습니다.", "success");
    }
    else if (act === "load-outfit") {
      if (loadOutfit(btn.dataset.id)) {
        _state.showMyOutfits = false;
        _onToast("코디를 불러왔습니다.", "success");
      }
    }
    else if (act === "delete-outfit") { deleteOutfit(btn.dataset.id); _onToast("코디를 삭제했습니다."); }
    else if (act === "copy-code") {
      var code = exportOutfitCode();
      if (global.navigator && global.navigator.clipboard && global.navigator.clipboard.writeText) {
        global.navigator.clipboard.writeText(code).then(function () { _onToast("코디 코드를 클립보드에 복사했습니다.", "success"); }).catch(function () { global.prompt("코디 코드를 복사하세요:", code); });
      } else if (global.prompt) {
        global.prompt("코디 코드를 복사하세요:", code);
      }
      return true;
    }
    else if (act === "import-code") {
      var raw = global.prompt ? global.prompt("저장해둔 코디 JSON 코드를 붙여넣으세요:") : "";
      if (!raw) return true;
      try {
        importOutfitCode(raw);
        _onToast("코디 코드를 불러왔습니다.", "success");
      } catch (err) {
        _onToast(err.message || "코드 불러오기 실패", "warn");
      }
    }
    else if (act === "export-png") {
      var canvas = document.getElementById("avatarSimCanvas");
      if (canvas && canvas.toDataURL) {
        drawFrame(performance.now ? performance.now() : Date.now(), true);
        var a = document.createElement("a");
        a.href = canvas.toDataURL("image/png");
        a.download = "tw_avatar_" + _state.charId + ".png";
        document.body.appendChild(a); a.click(); document.body.removeChild(a);
        drawFrame(performance.now ? performance.now() : Date.now(), false);
        _onToast("합성 PNG 이미지를 저장했습니다.", "success");
      }
      return true;
    }
    else if (act === "open-db-tab") {
      var dbTab = _state.activeSlot === "hair" ? "hair" : (_state.activeSlot === "weapon_av" ? "ext_weapon" : (_state.activeSlot === "costume" ? "ext_costume" : (_state.activeSlot === "weapon_eq" || _state.activeSlot === "sub" ? "equipment" : "avatar")));
      _onOpenDbTab(dbTab);
      return true;
    }
    else {
      return false;
    }
    rerender();
    return true;
  }

  function handleInput(e, rerender) {
    if (e.target.id === "avPartSearch") {
      _state.search = e.target.value;
      if (!updatePartsListOnly()) rerender();
      return true;
    }
    if (e.target.id === "avDyeColorPicker") {
      var pickedHex = String(e.target.value || "").toUpperCase();
      if (setDye(_state.activeDyeChannel, pickedHex)) syncLiveDyeDom(pickedHex);
      return true;
    }
    if (e.target.id === "avDyeHexInput") {
      var typedHex = String(e.target.value || "").trim().toUpperCase();
      if (hexToRgb(typedHex) && setDye(_state.activeDyeChannel, typedHex)) {
        syncLiveDyeDom(typedHex);
      }
      return true;
    }
    if (e.target.dataset && e.target.dataset.avRgb) {
      var comp = e.target.dataset.avRgb;
      var curHex = _state.dyes[_state.activeDyeChannel] || "#5D87C9";
      var rgb = hexToRgb(curHex) || { r: 93, g: 135, b: 201 };
      rgb[comp] = Math.max(0, Math.min(255, Math.round(Number(e.target.value) || 0)));
      var nextHex = global.TWDyeEngine ? global.TWDyeEngine.rgbToHex(rgb.r, rgb.g, rgb.b) : curHex;
      setDye(_state.activeDyeChannel, nextHex);
      syncLiveDyeDom(nextHex);
      return true;
    }
    if (e.target.id === "avFinderColor") {
      _state.colorFinderHex = e.target.value.toUpperCase();
      rerender();
      return true;
    }
    if (e.target.id === "avFinderHex") {
      _state.colorFinderHex = e.target.value;
      if (hexToRgb(e.target.value)) rerender();
      return true;
    }
    if (e.target.dataset && e.target.dataset.avTransform) {
      var prop = e.target.dataset.avTransform;
      var patch = {};
      patch[prop] = Number(e.target.value);
      setLayerTransform(_state.activeSlot, patch);
      var tNow = getLayerTransform(_state.activeSlot);
      var em = e.target.parentElement && e.target.parentElement.querySelector("em");
      if (em) em.textContent = prop === "scale" ? (tNow.scale + "x") : (prop === "rot" ? (tNow.rot + "°") : String(tNow[prop]));
      drawFrame(performance.now ? performance.now() : Date.now());
      return true;
    }
    return false;
  }

  function handleChange(e, rerender) {
    if (e.target.id === "avDyeColorPicker") { setDye(_state.activeDyeChannel, e.target.value); rerender(); return true; }
    if (e.target.id === "avCharSelect") { _state.charId = e.target.value; rerender(); return true; }
    if (e.target.id === "avPartSort") { _state.sort = e.target.value; rerender(); return true; }
    if (e.target.id === "avShowIconsToggle") { _state.showIconsOnCanvas = Boolean(e.target.checked); rerender(); return true; }
    if (e.target.id === "avTestBaseInput" || e.target.id === "avTestMaskInput") {
      var tf = e.target.files && e.target.files[0];
      var isMask = e.target.id === "avTestMaskInput";
      e.target.value = "";
      if (!tf) return true;
      var tr = new FileReader();
      tr.onload = function (ev) {
        if (isMask) _state.localTestMask = ev.target.result;
        else _state.localTestBase = ev.target.result;
        _state.stageMode = "canvas";
        if (global.TWDyeEngine) global.TWDyeEngine.clearCache();
        _onToast((isMask ? "4채널 Mask PNG" : "Base PNG") + " 로드 완료 — 염색 슬라이더로 즉시 테스트하세요!", "success");
        rerender();
      };
      tr.readAsDataURL(tf);
      return true;
    }
    if (e.target.id === "avBoardPhotoInput") {
      var pf = e.target.files && e.target.files[0];
      e.target.value = "";
      if (!pf) return true;
      var pr = new FileReader();
      pr.onload = function (ev) {
        if (setCustomBoardPhoto(ev.target.result)) {
          _onToast("인게임 스크린샷을 코디 보드에 적용했습니다.", "success");
          rerender();
        }
      };
      pr.readAsDataURL(pf);
      return true;
    }
    if (e.target.id === "avLocalFileInput") {
      var file = e.target.files && e.target.files[0];
      e.target.value = "";
      if (!file) return true;
      var reader = new FileReader();
      reader.onload = function (ev) {
        var dataUrl = ev.target.result;
        var slot = _state.activeSlot;
        var part = {
          id: "local_" + Date.now(),
          name: file.name.replace(/\.[^.]+$/, ""),
          icon: dataUrl,
          simSlot: slot,
          source: "로컬 스프라이트",
          isNew: true,
          isSprite: true
        };
        if (!_localParts[slot]) _localParts[slot] = [];
        _localParts[slot].unshift(part);
        equipItem(slot, part);
        _state.stageMode = "canvas";
        _onToast("로컬 스프라이트 '" + part.name + "'을(를) 합성 모드에 착용했습니다.", "success");
        rerender();
      };
      reader.readAsDataURL(file);
      return true;
    }
    return false;
  }

  function init(cfg) {
    var c = cfg || {};
    _manifest = c.manifest || (global.TW_FALLBACK_DATA && global.TW_FALLBACK_DATA.avatarSimManifest) || null;
    _cosmetics = c.cosmetics || (global.TW_FALLBACK_DATA && global.TW_FALLBACK_DATA.cosmetics) || _cosmetics;
    _items = Array.isArray(c.items) ? c.items : [];
    if (typeof c.onToast === "function") _onToast = c.onToast;
    if (typeof c.onOpenDbTab === "function") _onOpenDbTab = c.onOpenDbTab;
    loadStorage();
  }

  global.TWAvatarSim = {
    init: init,
    renderHtml: renderHtml,
    attachCanvasEvents: attachCanvasEvents,
    startLoop: startLoop,
    unmount: unmount,
    drawFrame: drawFrame,
    drawBoardPreview: drawBoardPreview,
    exportBoardPng: exportBoardPng,
    handleClick: handleClick,
    handleInput: handleInput,
    handleChange: handleChange,
    setStageMode: setStageMode,
    setDirection: setDirection,
    getSupportedDirections: getSupportedDirections,
    setCustomBoardPhoto: setCustomBoardPhoto,
    clearCustomBoardPhoto: clearCustomBoardPhoto,
    getDefaultSlotZ: getDefaultSlotZ,
    getLayerTransform: getLayerTransform,
    setLayerTransform: setLayerTransform,
    resetLayerTransform: resetLayerTransform,
    isWearableSprite: isWearableSprite,
    getVisibleCanvasLayers: getVisibleCanvasLayers,
    moveLayerOrder: moveLayerOrder,
    hitTestLayer: hitTestLayer,
    buildBoardSummary: buildBoardSummary,
    findNearestDyes: findNearestDyes,
    getPartsForSlot: getPartsForSlot,
    equipItem: equipItem,
    unequipSlot: unequipSlot,
    clearAllEquipped: clearAllEquipped,
    equipFromDb: equipFromDb,
    setDye: setDye,
    clearDye: clearDye,
    clearAllDyes: clearAllDyes,
    toggleOwned: toggleOwned,
    saveOutfit: saveOutfit,
    loadOutfit: loadOutfit,
    deleteOutfit: deleteOutfit,
    exportOutfitCode: exportOutfitCode,
    importOutfitCode: importOutfitCode,
    getState: function () { return _state; }
  };
})(window);
