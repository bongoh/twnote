/* TalesWeaver Atlas Full Avatar Simulator (Option A v6 - backed by original TW compose engine) */
(function (global) {
  "use strict";

  var MODE_KEY = "tw_avatar_sim_mode_v2";
  var PAGE_STEP = 120;

  var state = {
    mode: (function () {
      try { return localStorage.getItem(MODE_KEY) || "atlas"; } catch (_) { return "atlas"; }
    })(),
    baseUrl: "./tmp_avatar_dump/",
    loaded: false,
    loading: false,
    loadError: "",
    statusMsg: "",
    statusKind: "info",
    availChars: {},
    localStatus: null,
    ci: 11,
    dir: 10,
    motion: 0,
    playing: true,
    zoom: 2,
    bg: "checker",
    tick: 0,
    lastFrameMs: 0,
    rafId: 0,
    rendering: false,
    panelTab: "equip",
    activeSlot: "hair",
    onlyReady: true,
    search: "",
    pageLimit: PAGE_STEP,
    isComposing: false,
    hairId: null,
    hairMode: "all",
    hairDye: 0,
    bdye: {},
    cdye: {},
    eyeStyle: 0,
    eyeDye: -1,
    lipOn: false,
    lipDye: -1,
    equip: {},
    barEl: null,
    rootEl: null,
    canvasEl: null,
    lastDebug: null,
    observer: null,
    syncing: false,
    syncTimer: 0
  };

  function getTW() {
    return global.TW || (typeof globalThis !== "undefined" ? globalThis.TW : null);
  }

  function resolveBaseUrl() {
    var cfg = global.TWAsset;
    var isLocal = !global.location || global.location.protocol === "file:" ||
      /^(localhost|127\.0\.0\.1)$/i.test(global.location.hostname || "");
    if (!isLocal && cfg && typeof cfg.atlasBaseUrl === "string" && cfg.atlasBaseUrl) {
      return cfg.atlasBaseUrl.replace(/\/+$/, "") + "/";
    }
    return "./tmp_avatar_dump/";
  }

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  function getCharLocalInfo(ci) {
    if (!state.localStatus || !state.localStatus.chars) return null;
    return state.localStatus.chars[String(ci)] || null;
  }

  function isItemLocallyReady(ci, kind, id) {
    var info = getCharLocalInfo(ci);
    if (!info) return true;
    var setKey = kind === "h" ? "_readyHairSet" : "_readyItemSet";
    if (!info[setKey]) {
      var arr = kind === "h" ? (info.readyHairIds || []) : (info.readyItemIds || []);
      info[setKey] = new Set(arr.map(Number));
    }
    return info[setKey].has(Number(id));
  }

  function setStatus(msg, kind) {
    state.statusMsg = msg || "";
    state.statusKind = kind || "info";
    var el = document.getElementById("twAtlasStatus");
    if (el) {
      el.textContent = state.statusMsg;
      el.className = "tw-atlas-status is-" + state.statusKind;
      el.hidden = !state.statusMsg;
    }
  }

  function getEquippedCostumeItem() {
    var it = state.equip.costume || null;
    return it && it.id != null ? it : null;
  }

  function currentPose() {
    var tw = getTW();
    var idx = tw && tw.S && tw.S.index;
    var cMeta = (idx && idx.chars || []).find(function (c) { return c.idx === state.ci; });
    var items = [];
    Object.keys(state.equip).forEach(function (k) {
      var it = state.equip[k];
      if (it && it.id != null) items.push(it.id);
    });
    return {
      char: state.ci,
      motion: state.motion,
      dir: state.dir,
      hair: state.hairMode === "none" ? -1 : (state.hairId != null ? state.hairId : (cMeta ? cMeta.default_hair : -1)),
      hairMode: state.hairMode,
      dye: Number(state.hairDye) > 0 ? Number(state.hairDye) : 0,
      items: items,
      bdye: state.bdye,
      cdye: state.cdye,
      eye: Number(state.eyeStyle) || 0,
      eyeDye: Number(state.eyeDye),
      lip: Boolean(state.lipOn),
      lipDye: Number(state.lipDye)
    };
  }

  function pickBestInitialHair(ci, cMeta) {
    var defHair = cMeta ? cMeta.default_hair : null;
    var info = getCharLocalInfo(ci);
    if (!info) return defHair != null ? defHair : -1;
    if (info.defaultHairOk && defHair != null) return defHair;
    if (info.readyHairIds && info.readyHairIds.length > 0) return info.readyHairIds[0];
    return -1;
  }

  async function ensureEngine() {
    var tw = getTW();
    if (!tw) throw new Error("TW compose 엔진(js/tw-compose.js)이 로드되지 않았습니다.");
    if (state.loaded) return tw.S.index;
    state.baseUrl = resolveBaseUrl();
    var index = await tw.load(state.baseUrl);

    try {
      var sr = await fetch(state.baseUrl + "local_index_status.json?t=" + Date.now(), { cache: "no-store" });
      if (sr.ok) state.localStatus = await sr.json();
    } catch (_) {
      state.localStatus = null;
    }

    var chars = (index && index.chars) || [];
    if (state.localStatus && state.localStatus.chars) {
      chars.forEach(function (ch) {
        var ciInfo = state.localStatus.chars[String(ch.idx)];
        state.availChars[ch.idx] = Boolean(ciInfo && ciInfo.bodyOk);
      });
    } else {
      await Promise.all(chars.map(async function (ch) {
        try {
          var r = await fetch(state.baseUrl + "chars/" + ch.idx + ".json", { method: "HEAD" });
          state.availChars[ch.idx] = r.ok;
        } catch (_) {
          state.availChars[ch.idx] = false;
        }
      }));
    }

    if (!state.availChars[state.ci]) {
      var best = chars.find(function (c) {
        var ciInfo = getCharLocalInfo(c.idx);
        return ciInfo && ciInfo.bodyOk && ciInfo.defaultHairOk;
      }) || chars.find(function (c) { return state.availChars[c.idx]; });
      if (best) state.ci = best.idx;
    }

    var cMeta = chars.find(function (c) { return c.idx === state.ci; });
    await tw.loadChar(state.ci);
    if (state.hairId == null) {
      state.hairId = pickBestInitialHair(state.ci, cMeta);
    }
    state.loaded = true;
    return index;
  }

  function stageBgColor() {
    if (state.bg === "day") return "#dff0ff";
    if (state.bg === "night") return "#1e293b";
    if (state.bg === "white") return "#ffffff";
    return null;
  }

  async function renderFrameNow() {
    var tw = getTW();
    if (state.rendering || !state.loaded || !tw || !state.canvasEl || !state.canvasEl.isConnected) return;
    state.rendering = true;
    try {
      var pose = currentPose();
      await tw.prepare(pose);
      var t = Math.floor(state.tick);
      var layers = tw.compose(pose, t);
      tw.render(state.canvasEl, pose, t, { bg: stageBgColor() });

      if (layers.length === 0) {
        setStatus("현재 선택한 캐릭터/파츠의 로컬 텍스처(tex/*.webp)가 부족해 화면에 그릴 레이어가 없습니다.", "warn");
      } else {
        var ciInfo = getCharLocalInfo(state.ci);
        if (ciInfo && !ciInfo.defaultHairOk && state.hairId === -1) {
          setStatus("이 캐릭터의 기본 헤어 파일이 미수집 상태입니다. scripts/collect_all_avatars.py --essential 실행 후 새로고침하세요.", "info");
        } else if (state.statusKind === "warn" && state.statusMsg.indexOf("그릴 레이어가 없습니다") >= 0) {
          setStatus("", "info");
        }
      }

      state.lastDebug = {
        engine: "TW.compose (v6)",
        ci: state.ci,
        dir: state.dir,
        motion: state.motion,
        tick: t,
        hairId: pose.hair,
        hairMode: pose.hairMode,
        hairDye: pose.dye,
        bdye: pose.bdye,
        cdye: pose.cdye,
        eye: pose.eye,
        eyeDye: pose.eyeDye,
        lip: pose.lip,
        lipDye: pose.lipDye,
        items: pose.items,
        layerCount: layers.length
      };
      var dbg = document.getElementById("twAtlasDbgPre");
      if (dbg && dbg.offsetParent !== null) {
        dbg.textContent = JSON.stringify(state.lastDebug, null, 2);
      }
    } catch (err) {
      console.error("[TWAtlas renderFrameNow]", err);
      setStatus("렌더링 오류: " + (err && err.message ? err.message : String(err)), "warn");
    } finally {
      state.rendering = false;
    }
  }

  function stopTicker() {
    if (state.rafId) {
      cancelAnimationFrame(state.rafId);
      state.rafId = 0;
    }
  }

  function startTicker() {
    stopTicker();
    state.lastFrameMs = performance.now();
    var loop = function (now) {
      if (state.mode !== "atlas" || !state.canvasEl || !state.canvasEl.isConnected || !isAvatarTabActive()) {
        state.rafId = 0;
        return;
      }
      var dt = now - state.lastFrameMs;
      if (dt >= 90) {
        state.lastFrameMs = now;
        if (state.playing) state.tick += Math.max(1, Math.round(dt / 100));
        renderFrameNow();
      }
      state.rafId = requestAnimationFrame(loop);
    };
    state.rafId = requestAnimationFrame(loop);
  }

  function buildIconStyle(kind, id) {
    var tw = getTW();
    if (!tw) return null;
    var cell = tw.iconSheet ? tw.iconSheet(state.ci, kind, id) : null;
    var cols = (tw.S && tw.S.index && tw.S.index.icon && tw.S.index.icon.cols) || 16;
    if (!cell && kind === "i" && tw.tdbCell) {
      var tcell = tw.tdbCell(id);
      if (tcell) {
        cell = tcell;
        cols = (tw.S && tw.S.tdbSheet && tw.S.tdbSheet.cols) || cols;
      }
    }
    if (!cell || !cell.url) return null;
    var cw = cell.w || 64;
    var ch = cell.h || cw;
    var box = 54;
    var scale = box / Math.max(cw, ch);
    var sheetW = cols * cw * scale;
    var bgX = -(cell.x || 0) * scale + (box - cw * scale) / 2;
    var bgY = -(cell.y || 0) * scale + (box - ch * scale) / 2;
    return (
      "background-image:url('" + cell.url + "');" +
      "background-size:" + sheetW.toFixed(2) + "px auto;" +
      "background-position:" + bgX.toFixed(2) + "px " + bgY.toFixed(2) + "px;"
    );
  }

  function renderGridOnly() {
    var grid = document.getElementById("twAtlasGrid");
    var countEl = document.getElementById("twAtlasCount");
    var moreWrap = document.getElementById("twAtlasMoreWrap");
    var tw = getTW();
    var cd = tw && tw.S && tw.S.chars && tw.S.chars[state.ci];
    if (!grid || !cd) return;

    var q = state.search.trim().toLowerCase();
    var rows = [];
    if (state.activeSlot === "hair") {
      rows = (cd.hair || []).map(function (h) {
        return {
          id: h.id,
          name: h.name || ("헤어 " + h.id),
          kind: "h",
          equipped: state.hairId === h.id,
          ready: isItemLocallyReady(state.ci, "h", h.id)
        };
      });
    } else {
      rows = (cd.items || []).filter(function (it) { return it.slot === state.activeSlot; }).map(function (it) {
        return {
          id: it.id,
          name: it.name || ("ID " + it.id),
          kind: "i",
          equipped: Boolean(state.equip[state.activeSlot] && state.equip[state.activeSlot].id === it.id),
          ready: isItemLocallyReady(state.ci, "i", it.id)
        };
      });
    }

    var totalAll = rows.length;
    var totalReady = rows.filter(function (r) { return r.ready; }).length;
    if (state.onlyReady && state.localStatus) {
      rows = rows.filter(function (r) { return r.ready; });
    }
    if (q) {
      rows = rows.filter(function (r) {
        return r.name.toLowerCase().indexOf(q) >= 0 || String(r.id).indexOf(q) >= 0;
      });
    }

    if (!state.onlyReady && state.localStatus) {
      rows.sort(function (a, b) {
        if (a.equipped !== b.equipped) return a.equipped ? -1 : 1;
        if (a.ready !== b.ready) return a.ready ? -1 : 1;
        return 0;
      });
    }

    if (countEl) {
      countEl.textContent = state.localStatus
        ? ("표시 " + rows.length.toLocaleString() + "개 / 전체 " + totalAll.toLocaleString() + "개 (보유 " + totalReady.toLocaleString() + "개)")
        : ("총 " + rows.length.toLocaleString() + "개");
    }

    var capped = rows.slice(0, state.pageLimit);
    grid.innerHTML = capped.map(function (r) {
      var st = buildIconStyle(r.kind, r.id);
      var thumb = st
        ? '<div class="tw-atlas-thumb" style="' + st + '"></div>'
        : '<div class="tw-atlas-thumb tw-atlas-thumb-empty">' + esc(r.id) + "</div>";
      var cls = "tw-atlas-item" + (r.equipped ? " equipped" : "") + (!r.ready ? " is-unready" : "");
      var badge = !r.ready ? '<span class="tw-atlas-unready-dot" title="텍스처 미수집">미수집</span>' : "";
      return '<button type="button" class="' + cls + '" data-pick="' + esc(r.id) + '" data-ready="' + (r.ready ? "1" : "0") + '">' +
        badge + thumb + '<span class="tw-atlas-item-name">' + esc(r.name) + "</span></button>";
    }).join("") || '<div class="tw-atlas-note" style="grid-column:1/-1;padding:12px;">표시할 항목이 없습니다. 상단 "로컬 보유만" 체크를 해제하면 전체 목록을 볼 수 있습니다.</div>';

    if (moreWrap) {
      if (rows.length > state.pageLimit) {
        moreWrap.innerHTML =
          '<button type="button" class="tw-atlas-btn" id="twAtlasLoadMoreBtn">더 보기 (+' + PAGE_STEP + '개 · 남은 ' + (rows.length - state.pageLimit).toLocaleString() + '개)</button>';
        moreWrap.hidden = false;
      } else {
        moreWrap.innerHTML = "";
        moreWrap.hidden = true;
      }
    }
  }

  function renderEquippedChips() {
    var box = document.getElementById("twAtlasEquipped");
    var tw = getTW();
    var cd = tw && tw.S && tw.S.chars && tw.S.chars[state.ci];
    if (!box || !cd) return;
    var chips = [];
    if (state.hairId != null && state.hairId >= 0) {
      var ho = (cd.hair || []).find(function (h) { return h.id === state.hairId; });
      chips.push('<span class="tw-atlas-chip">헤어: ' + esc(ho ? ho.name : state.hairId) + ' <button type="button" data-unequip="hair">×</button></span>');
    }
    Object.keys(state.equip).forEach(function (sk) {
      var it = state.equip[sk];
      if (!it) return;
      chips.push('<span class="tw-atlas-chip">' + esc(sk) + ": " + esc(it.name) + ' <button type="button" data-unequip="' + esc(sk) + '">×</button></span>');
    });
    box.innerHTML = chips.join("") || '<span class="tw-atlas-note">기본 바디 표시 중</span>';
  }

  function renderDyePanel() {
    var box = document.getElementById("twAtlasDyePanel");
    var tw = getTW();
    if (!box || !tw || !tw.S) return;
    var html = [];

    var hStyles = (tw.dyes && state.hairId != null && state.hairId >= 0) ? (tw.dyes(state.hairId) || []) : [];
    html.push(
      '<div class="tw-atlas-dye-group"><div class="tw-atlas-dye-title">' +
        "<span>헤어 염색 (ID: " + esc(state.hairId != null && state.hairId >= 0 ? state.hairId : "-") + ")</span>" +
        '<button type="button" class="tw-atlas-btn" data-dreset="hair">기본색</button>' +
      '</div><div class="tw-atlas-swatches">'
    );
    if (hStyles.length) {
      hStyles.forEach(function (st, idx) {
        var oneBased = idx + 1;
        var act = Number(state.hairDye) === oneBased;
        html.push(
          '<button type="button" class="tw-atlas-swatch' + (act ? " active" : "") + '"' +
            ' title="' + esc(st[0]) + '" style="background:#' + esc(String(st[1]).replace(/^#/, "")) + ';"' +
            ' data-hdye="' + oneBased + '"></button>'
        );
      });
    } else {
      html.push('<span class="tw-atlas-note">이 헤어는 염색 프리셋이 없거나 기본복 머리 염색을 따릅니다.</span>');
    }
    html.push("</div></div>");

    var eqCostume = getEquippedCostumeItem();
    var cParts = (eqCostume && tw.costumeDyes) ? (tw.costumeDyes(eqCostume.id) || []) : [];
    if (cParts.length) {
      html.push('<div class="tw-atlas-dye-section-title">확장 의상 염색 · ' + esc(eqCostume.name) + "</div>");
      cParts.forEach(function (part, pIdx) {
        var curHex = state.cdye[pIdx] ? ("#" + String(state.cdye[pIdx]).replace(/^#/, "")) : "#778899";
        html.push(
          '<div class="tw-atlas-dye-group"><div class="tw-atlas-dye-title">' +
            "<span>의상 · " + esc(part[0]) + "</span>" +
            '<button type="button" class="tw-atlas-btn" data-dreset="costume:' + pIdx + '">초기화</button>' +
          '</div><div class="tw-atlas-swatches">' +
            '<input type="color" data-chex="' + pIdx + '" value="' + esc(curHex) + '" />' +
            '<span class="tw-atlas-note">' + (state.cdye[pIdx] ? ("#" + esc(state.cdye[pIdx])) : "기본색") + "</span>" +
          "</div></div>"
        );
      });
    }

    var bParts = (tw.baseDyes && tw.baseDyes(state.ci)) || [];
    if (bParts.length) {
      html.push('<div class="tw-atlas-dye-section-title">기본 의상 염색' + (eqCostume ? " (확장 의상 해제 시 적용)" : "") + "</div>");
      bParts.forEach(function (part, pIdx) {
        var presets = part[2] || [];
        html.push(
          '<div class="tw-atlas-dye-group"><div class="tw-atlas-dye-title">' +
            "<span>기본복 · " + esc(part[0]) + "</span>" +
            '<button type="button" class="tw-atlas-btn" data-dreset="base:' + pIdx + '">초기화</button>' +
          '</div><div class="tw-atlas-swatches">'
        );
        presets.forEach(function (pmap, prIdx) {
          var keys = Object.keys(pmap || {});
          var hex = keys.length ? pmap[keys[Math.floor(keys.length / 2)]] : "888888";
          var act = state.bdye[pIdx] === prIdx;
          html.push(
            '<button type="button" class="tw-atlas-swatch' + (act ? " active" : "") + '"' +
              ' style="background:#' + esc(String(hex).replace(/^#/, "")) + ';"' +
              ' data-bdye="' + pIdx + ":" + prIdx + '"></button>'
          );
        });
        html.push(
          '<input type="color" data-bhex="' + pIdx + '" value="' +
            esc(typeof state.bdye[pIdx] === "string" ? ("#" + state.bdye[pIdx]) : "#778899") + '" />' +
          "</div></div>"
        );
      });
    }

    var faceInfo = tw.faceAnims ? tw.faceAnims(state.ci) : null;
    if (faceInfo) {
      var eyeKeys = Object.keys(faceInfo.eyes || {});
      var styleNames = (tw.S.face && tw.S.face.styles) || {};
      if (eyeKeys.length) {
        html.push(
          '<div class="tw-atlas-dye-group"><div class="tw-atlas-dye-title">' +
            "<span>컬러렌즈 (얼굴)</span>" +
            '<button type="button" class="tw-atlas-btn" data-dreset="eye">해제</button>' +
          '</div><div class="tw-atlas-row" style="margin-bottom:6px;">' +
            '<button type="button" class="tw-atlas-btn' + (state.eyeStyle === 0 ? " active" : "") + '" data-eyestyle="0">없음</button>' +
            eyeKeys.map(function (ek) {
              var idNum = Number(ek);
              var lbl = styleNames[ek] || ("스타일 " + ek);
              return '<button type="button" class="tw-atlas-btn' + (state.eyeStyle === idNum ? " active" : "") + '" data-eyestyle="' + idNum + '">' + esc(lbl) + "</button>";
            }).join("") +
          "</div>"
        );
        if (state.eyeStyle > 0 && tw.faceDyes) {
          var lensList = tw.faceDyes("lens", state.eyeStyle) || [];
          html.push('<div class="tw-atlas-swatches">');
          lensList.forEach(function (entry, idx) {
            var act = state.eyeDye === idx;
            html.push(
              '<button type="button" class="tw-atlas-swatch' + (act ? " active" : "") + '"' +
                ' title="' + esc(entry[0]) + '" style="background:#' + esc(String(entry[1]).replace(/^#/, "")) + ';"' +
                ' data-eyedye="' + idx + '"></button>'
            );
          });
          html.push("</div>");
        }
        html.push("</div>");
      }

      if (faceInfo.lip && tw.faceDyes) {
        var lipList = tw.faceDyes("lip") || [];
        html.push(
          '<div class="tw-atlas-dye-group"><div class="tw-atlas-dye-title">' +
            "<span>립 메이크업</span>" +
            '<button type="button" class="tw-atlas-btn' + (state.lipOn ? " active" : "") + '" data-liptoggle="1">' + (state.lipOn ? "적용 중 (끄기)" : "켜기") + "</button>" +
          '</div><div class="tw-atlas-swatches">'
        );
        lipList.forEach(function (entry, idx) {
          var act = state.lipOn && state.lipDye === idx;
          html.push(
            '<button type="button" class="tw-atlas-swatch' + (act ? " active" : "") + '"' +
              ' title="' + esc(entry[0]) + '" style="background:#' + esc(String(entry[1]).replace(/^#/, "")) + ';"' +
              ' data-lipdye="' + idx + '"></button>'
          );
        });
        html.push("</div></div>");
      }
    }

    box.innerHTML = html.join("");
  }

  function applyCanvasZoom() {
    if (!state.canvasEl) return;
    state.canvasEl.style.width = Math.round(state.canvasEl.width * state.zoom) + "px";
    state.canvasEl.style.height = Math.round(state.canvasEl.height * state.zoom) + "px";
  }

  function syncMotionButtons() {
    var r = state.rootEl;
    if (!r) return;
    r.querySelectorAll("[data-motion]").forEach(function (el) {
      el.classList.toggle("active", Number(el.getAttribute("data-motion")) === state.motion);
    });
  }

  function renderAtlasUI() {
    if (!state.rootEl || !state.rootEl.isConnected) return;
    if (global.location && global.location.protocol === "file:") {
      state.rootEl.innerHTML = '<div class="tw-atlas-warn">로컬 서버(<code>python3 run_local.py</code>)로 접속해 주세요.</div>';
      return;
    }
    if (state.loadError) {
      state.rootEl.innerHTML = '<div class="tw-atlas-warn">로드 실패: ' + esc(state.loadError) + "</div>";
      return;
    }
    var tw = getTW();
    if (!state.loaded || !tw || !tw.S || !tw.S.index) {
      state.rootEl.innerHTML = '<div class="tw-atlas-card">원본 TW 컴포저 엔진 로딩 중...</div>';
      return;
    }

    var idx = tw.S.index;
    var chars = idx.chars || [];
    var dirOrder = idx.dir_order || [10, 12, 14, 0, 2, 4, 6, 8];
    var dirNames = idx.dir_names || {};
    var motionOrder = idx.motion_order || [0, 14, 1, 2, 3];
    var motionNames = idx.motion_names || {};
    var slots = [{ key: "hair", label: "헤어" }].concat((idx.slots || []).filter(function (s) { return s.key !== "transform"; }));

    state.rootEl.innerHTML =
      '<div class="tw-atlas-root">' +
        '<div class="tw-atlas-card">' +
          '<div class="tw-atlas-row"><span class="tw-atlas-label">캐릭터</span>' +
            '<select class="tw-atlas-select" id="twAtlasCharSelect" style="flex:1;">' +
              chars.map(function (c) {
                var ok = state.availChars[c.idx];
                var info = getCharLocalInfo(c.idx);
                var suffix = "";
                if (!ok) suffix = " (바디 미수집)";
                else if (info) suffix = info.defaultHairOk ? (" (준비됨 · 보유 " + info.readyItemCount + "종)") : (" (바디 OK · 헤어 " + info.readyHairCount + "종)");
                else suffix = " (추출됨)";
                return '<option value="' + c.idx + '"' + (c.idx === state.ci ? " selected" : "") + (ok ? "" : " disabled") + ">" +
                  esc(c.name) + esc(suffix) + "</option>";
              }).join("") +
            "</select></div>" +
          '<div id="twAtlasStatus" class="tw-atlas-status is-' + esc(state.statusKind) + '"' + (state.statusMsg ? "" : " hidden") + ">" + esc(state.statusMsg) + "</div>" +
          '<div class="tw-atlas-stage-wrap bg-' + esc(state.bg) + '" id="twAtlasStageWrap">' +
            '<canvas id="twAtlasCanvas" class="tw-atlas-canvas" width="260" height="260"></canvas>' +
          "</div>" +
          '<div class="tw-atlas-dirs">' +
            dirOrder.map(function (d) {
              return '<button type="button" class="tw-atlas-btn' + (state.dir === d ? " active" : "") + '" data-dir="' + d + '">' + esc(dirNames[String(d)] || d) + "</button>";
            }).join("") +
          "</div>" +
          '<div class="tw-atlas-row">' +
            motionOrder.map(function (m) {
              return '<button type="button" class="tw-atlas-btn' + (state.motion === m ? " active" : "") + '" data-motion="' + m + '">' + esc(motionNames[String(m)] || m) + "</button>";
            }).join("") +
            '<button type="button" class="tw-atlas-btn" id="twAtlasPlayBtn">' + (state.playing ? "⏸" : "▶") + "</button>" +
          "</div>" +
          '<div class="tw-atlas-row"><span class="tw-atlas-label">배경/배율</span>' +
            ["checker", "day", "night", "white"].map(function (b) {
              var lbl = { checker: "격자", day: "낮", night: "밤", white: "흰색" }[b];
              return '<button type="button" class="tw-atlas-btn' + (state.bg === b ? " active" : "") + '" data-bg="' + b + '">' + lbl + "</button>";
            }).join("") +
            '<select class="tw-atlas-select" id="twAtlasZoom">' +
              [1, 1.5, 2, 2.5].map(function (z) { return '<option value="' + z + '"' + (state.zoom === z ? " selected" : "") + ">" + z + "x</option>"; }).join("") +
            "</select>" +
            '<button type="button" class="tw-atlas-btn" id="twAtlasPngBtn">PNG 저장</button>' +
          "</div>" +
          '<div class="tw-atlas-equipped-list" id="twAtlasEquipped"></div>' +
          '<details class="tw-atlas-debug"><summary>렌더 상태/디버그 보기</summary><pre id="twAtlasDbgPre"></pre></details>' +
        "</div>" +
        '<div class="tw-atlas-card">' +
          '<div class="tw-atlas-tabs">' +
            '<button type="button" class="tw-atlas-btn' + (state.panelTab === "equip" ? " active" : "") + '" data-ptab="equip">파츠 착용 / 검색</button>' +
            '<button type="button" class="tw-atlas-btn' + (state.panelTab === "dye" ? " active" : "") + '" data-ptab="dye">실시간 팔레트 염색</button>' +
            '<button type="button" class="tw-atlas-btn" data-clear-all="1" style="margin-left:auto;">전체 벗기</button>' +
          "</div>" +
          '<div id="twAtlasEquipWrap"' + (state.panelTab === "equip" ? "" : " hidden") + ">" +
            '<div class="tw-atlas-slots">' +
              slots.map(function (s) {
                return '<button type="button" class="tw-atlas-btn' + (state.activeSlot === s.key ? " active" : "") + '" data-slot="' + esc(s.key) + '">' + esc(s.label) + "</button>";
              }).join("") +
            "</div>" +
            '<div class="tw-atlas-row">' +
              '<input type="search" class="tw-atlas-input" id="twAtlasSearch" placeholder="아바타/헤어 이름 또는 ID 검색" value="' + esc(state.search) + '" />' +
              (state.localStatus ? '<label class="tw-atlas-check"><input type="checkbox" id="twAtlasOnlyReady"' + (state.onlyReady ? " checked" : "") + " /> 로컬 보유만</label>" : "") +
              '<span class="tw-atlas-note" id="twAtlasCount"></span>' +
            "</div>" +
            '<div class="tw-atlas-row" id="twAtlasHairModeRow"' + (state.activeSlot === "hair" ? "" : " hidden") + ">" +
              '<span class="tw-atlas-label">헤어 표시</span>' +
              [["all", "전체"], ["front", "앞만"], ["back", "뒤만"], ["none", "숨김"]].map(function (p) {
                return '<button type="button" class="tw-atlas-btn' + (state.hairMode === p[0] ? " active" : "") + '" data-hmode="' + p[0] + '">' + p[1] + "</button>";
              }).join("") +
            "</div>" +
            '<div class="tw-atlas-grid" id="twAtlasGrid"></div>' +
            '<div class="tw-atlas-more-wrap" id="twAtlasMoreWrap" hidden></div>' +
          "</div>" +
          '<div id="twAtlasDyePanel"' + (state.panelTab === "dye" ? "" : " hidden") + "></div>" +
        "</div>" +
      "</div>";

    state.canvasEl = document.getElementById("twAtlasCanvas");
    applyCanvasZoom();
    renderEquippedChips();
    renderGridOnly();
    renderDyePanel();
    bindPanelEvents();
    renderFrameNow();
    startTicker();
  }

  function bindPanelEvents() {
    var r = state.rootEl;
    if (!r) return;

    var charSel = document.getElementById("twAtlasCharSelect");
    if (charSel) {
      charSel.addEventListener("change", async function (e) {
        e.stopPropagation();
        var parsedCi = parseInt(charSel.value, 10);
        state.ci = Number.isFinite(parsedCi) ? parsedCi : 11;
        state.equip = {};
        state.bdye = {};
        state.cdye = {};
        state.hairDye = 0;
        state.eyeStyle = 0;
        state.eyeDye = -1;
        state.lipOn = false;
        state.lipDye = -1;
        state.pageLimit = PAGE_STEP;
        setStatus("", "info");
        var tw = getTW();
        var cMeta = (tw.S.index.chars || []).find(function (c) { return c.idx === state.ci; });
        await tw.loadChar(state.ci);
        state.hairId = pickBestInitialHair(state.ci, cMeta);
        renderAtlasUI();
      });
    }

    var zoomSel = document.getElementById("twAtlasZoom");
    if (zoomSel) {
      zoomSel.addEventListener("change", function (e) {
        e.stopPropagation();
        state.zoom = Number(zoomSel.value) || 2;
        applyCanvasZoom();
      });
    }

    var onlyReadyEl = document.getElementById("twAtlasOnlyReady");
    if (onlyReadyEl) {
      onlyReadyEl.addEventListener("change", function (e) {
        e.stopPropagation();
        state.onlyReady = Boolean(onlyReadyEl.checked);
        state.pageLimit = PAGE_STEP;
        renderGridOnly();
      });
    }

    var playBtn = document.getElementById("twAtlasPlayBtn");
    if (playBtn) {
      playBtn.addEventListener("click", function (e) {
        e.stopPropagation();
        state.playing = !state.playing;
        playBtn.textContent = state.playing ? "⏸" : "▶";
      });
    }

    var pngBtn = document.getElementById("twAtlasPngBtn");
    if (pngBtn) {
      pngBtn.addEventListener("click", function (e) {
        e.stopPropagation();
        if (!state.canvasEl) return;
        var a = document.createElement("a");
        a.download = "tw_avatar_" + state.ci + "_d" + state.dir + ".png";
        a.href = state.canvasEl.toDataURL("image/png");
        a.click();
      });
    }

    var searchEl = document.getElementById("twAtlasSearch");
    if (searchEl) {
      searchEl.addEventListener("compositionstart", function () { state.isComposing = true; });
      searchEl.addEventListener("compositionend", function (e) {
        e.stopPropagation();
        state.isComposing = false;
        state.search = searchEl.value;
        state.pageLimit = PAGE_STEP;
        renderGridOnly();
      });
      searchEl.addEventListener("input", function (e) {
        e.stopPropagation();
        if (!state.isComposing) {
          state.search = searchEl.value;
          state.pageLimit = PAGE_STEP;
          renderGridOnly();
        }
      });
    }

    r.onclick = function (e) {
      e.stopPropagation();
      var btn;
      if (e.target && e.target.id === "twAtlasLoadMoreBtn") {
        state.pageLimit += PAGE_STEP;
        renderGridOnly();
        return;
      }
      if ((btn = e.target.closest("[data-clear-all]"))) {
        state.equip = {};
        state.cdye = {};
        setStatus("착용한 아바타 파츠를 모두 해제했습니다.", "info");
        renderGridOnly(); renderEquippedChips(); renderDyePanel(); renderFrameNow();
      } else if ((btn = e.target.closest("[data-dir]"))) {
        state.dir = Number(btn.getAttribute("data-dir"));
        r.querySelectorAll("[data-dir]").forEach(function (el) { el.classList.toggle("active", el === btn); });
        renderFrameNow();
      } else if ((btn = e.target.closest("[data-motion]"))) {
        state.motion = Number(btn.getAttribute("data-motion"));
        state.tick = 0;
        syncMotionButtons();
        renderFrameNow();
      } else if ((btn = e.target.closest("[data-bg]"))) {
        state.bg = btn.getAttribute("data-bg");
        var sw = document.getElementById("twAtlasStageWrap");
        if (sw) sw.className = "tw-atlas-stage-wrap bg-" + state.bg;
        r.querySelectorAll("[data-bg]").forEach(function (el) { el.classList.toggle("active", el === btn); });
        renderFrameNow();
      } else if ((btn = e.target.closest("[data-ptab]"))) {
        state.panelTab = btn.getAttribute("data-ptab");
        r.querySelectorAll("[data-ptab]").forEach(function (el) { el.classList.toggle("active", el === btn); });
        document.getElementById("twAtlasEquipWrap").hidden = state.panelTab !== "equip";
        document.getElementById("twAtlasDyePanel").hidden = state.panelTab !== "dye";
        if (state.panelTab === "dye") renderDyePanel();
      } else if ((btn = e.target.closest("[data-slot]"))) {
        state.activeSlot = btn.getAttribute("data-slot");
        state.pageLimit = PAGE_STEP;
        r.querySelectorAll("[data-slot]").forEach(function (el) { el.classList.toggle("active", el === btn); });
        document.getElementById("twAtlasHairModeRow").hidden = state.activeSlot !== "hair";
        renderGridOnly();
      } else if ((btn = e.target.closest("[data-hmode]"))) {
        state.hairMode = btn.getAttribute("data-hmode");
        r.querySelectorAll("[data-hmode]").forEach(function (el) { el.classList.toggle("active", el === btn); });
        renderFrameNow();
      } else if ((btn = e.target.closest("[data-pick]"))) {
        var id = Number(btn.getAttribute("data-pick"));
        var ready = btn.getAttribute("data-ready") !== "0";
        var cd = getTW().S.chars[state.ci];
        if (!cd) return;
        if (!ready) {
          setStatus("선택한 항목(ID " + id + ")의 텍스처 파일이 로컬에 없어 화면에 보이지 않을 수 있습니다.", "warn");
        } else {
          setStatus("", "info");
        }
        if (state.activeSlot === "hair") {
          state.hairId = state.hairId === id ? -1 : id;
          state.hairDye = 0;
        } else {
          var item = (cd.items || []).find(function (x) { return x.id === id; });
          if (item) {
            if (state.equip[state.activeSlot] && state.equip[state.activeSlot].id === id) {
              delete state.equip[state.activeSlot];
              if (state.activeSlot === "costume") state.cdye = {};
            } else {
              state.equip[state.activeSlot] = item;
              if (state.activeSlot === "costume") state.cdye = {};
              if ((state.activeSlot === "weapon" || state.activeSlot === "sub") && state.motion === 0) {
                state.motion = 1;
                state.tick = 0;
                syncMotionButtons();
                if (ready) setStatus("무기/보조가 보이도록 '필드' 동작으로 자동 전환했습니다.", "info");
              }
            }
          }
        }
        renderGridOnly(); renderEquippedChips(); renderDyePanel(); renderFrameNow();
      } else if ((btn = e.target.closest("[data-unequip]"))) {
        var sk = btn.getAttribute("data-unequip");
        if (sk === "hair") { state.hairId = -1; state.hairDye = 0; }
        else {
          delete state.equip[sk];
          if (sk === "costume") state.cdye = {};
        }
        renderGridOnly(); renderEquippedChips(); renderDyePanel(); renderFrameNow();
      } else if ((btn = e.target.closest("[data-hdye]"))) {
        state.hairDye = Number(btn.getAttribute("data-hdye")) || 0;
        renderDyePanel(); renderFrameNow();
      } else if ((btn = e.target.closest("[data-bdye]"))) {
        var p = btn.getAttribute("data-bdye").split(":");
        state.bdye[Number(p[0])] = Number(p[1]);
        renderDyePanel(); renderFrameNow();
      } else if ((btn = e.target.closest("[data-eyestyle]"))) {
        state.eyeStyle = Number(btn.getAttribute("data-eyestyle")) || 0;
        state.eyeDye = state.eyeStyle > 0 ? 0 : -1;
        renderDyePanel(); renderFrameNow();
      } else if ((btn = e.target.closest("[data-eyedye]"))) {
        state.eyeDye = Number(btn.getAttribute("data-eyedye"));
        renderDyePanel(); renderFrameNow();
      } else if ((btn = e.target.closest("[data-liptoggle]"))) {
        state.lipOn = !state.lipOn;
        if (state.lipOn && state.lipDye < 0) state.lipDye = 0;
        renderDyePanel(); renderFrameNow();
      } else if ((btn = e.target.closest("[data-lipdye]"))) {
        state.lipOn = true;
        state.lipDye = Number(btn.getAttribute("data-lipdye"));
        renderDyePanel(); renderFrameNow();
      } else if ((btn = e.target.closest("[data-dreset]"))) {
        var rk = btn.getAttribute("data-dreset");
        if (rk === "hair") state.hairDye = 0;
        else if (rk === "eye") { state.eyeStyle = 0; state.eyeDye = -1; }
        else if (rk.indexOf("base:") === 0) delete state.bdye[Number(rk.split(":")[1])];
        else if (rk.indexOf("costume:") === 0) delete state.cdye[Number(rk.split(":")[1])];
        renderDyePanel(); renderFrameNow();
      }
    };

    r.oninput = function (e) {
      e.stopPropagation();
      if (e.target && e.target.hasAttribute("data-bhex")) {
        state.bdye[Number(e.target.getAttribute("data-bhex"))] = e.target.value.replace(/^#/, "");
        renderFrameNow();
      } else if (e.target && e.target.hasAttribute("data-chex")) {
        state.cdye[Number(e.target.getAttribute("data-chex"))] = e.target.value.replace(/^#/, "");
        renderFrameNow();
      }
    };

    r.onchange = function (e) {
      e.stopPropagation();
    };
  }

  function isAvatarTabActive() {
    var viewSim = document.getElementById("view-sim");
    var ws = document.getElementById("simWorkspace");
    if (!ws || (viewSim && viewSim.hidden)) return false;
    var subTabs = document.getElementById("simSubTabs");
    if (subTabs) {
      var avBtn = subTabs.querySelector('[data-sim-subtab="avatar"]');
      if (avBtn) {
        return (
          avBtn.classList.contains("is-active") ||
          avBtn.classList.contains("active") ||
          avBtn.getAttribute("aria-pressed") === "true" ||
          avBtn.getAttribute("aria-selected") === "true"
        );
      }
      var activeBtn = subTabs.querySelector(".active, .is-active, [aria-selected='true'], [aria-current='true'], [aria-pressed='true']");
      if (activeBtn) {
        var txt = (activeBtn.textContent || "").trim();
        return txt.indexOf("아바타") >= 0;
      }
    }
    return Boolean(ws.querySelector(".sim-avatar-shell, .av-sim-layout, #avPartSearch"));
  }

  function resumeLegacyIfNeeded(ws) {
    if (!global.TWAvatarSim) return;
    if (ws && !ws.querySelector(".sim-avatar-shell") && global.TWSim && typeof global.TWSim.render === "function") {
      global.TWSim.render();
      return;
    }
    var st = global.TWAvatarSim.getState ? global.TWAvatarSim.getState() : null;
    if (!st) return;
    requestAnimationFrame(function () {
      try {
        if (st.stageMode === "canvas") {
          if (global.TWAvatarSim.attachCanvasEvents && global.TWSim && global.TWSim.render) {
            global.TWAvatarSim.attachCanvasEvents(global.TWSim.render);
          }
          if (global.TWAvatarSim.startLoop) global.TWAvatarSim.startLoop();
        } else if (global.TWAvatarSim.drawBoardPreview) {
          global.TWAvatarSim.drawBoardPreview();
        }
      } catch (err) {
        console.error("[TWAvatarSim legacy resume]", err);
      }
    });
  }

  function applyModeClasses(ws) {
    var isAtlas = state.mode === "atlas";
    if (state.rootEl) {
      state.rootEl.classList.toggle("tw-atlas-legacy-hidden", !isAtlas);
      state.rootEl.hidden = !isAtlas;
    }
    if (state.barEl) {
      state.barEl.querySelectorAll("[data-tw-mode]").forEach(function (b) {
        b.classList.toggle("active", b.getAttribute("data-tw-mode") === state.mode);
      });
    }
    Array.from(ws.children).forEach(function (ch) {
      if (!ch.hasAttribute("data-tw-atlas-ui")) {
        ch.classList.toggle("tw-atlas-legacy-hidden", isAtlas);
        ch.hidden = isAtlas;
      }
    });
  }

  async function bootAndShow() {
    if (global.location && global.location.protocol === "file:") { renderAtlasUI(); return; }
    if (state.loading) return;
    if (!state.loaded) {
      state.loading = true;
      renderAtlasUI();
      try {
        await ensureEngine();
        renderAtlasUI();
      } catch (e) {
        state.loadError = e.message || String(e);
        console.error("[TWAtlas v6]", e);
        renderAtlasUI();
      } finally {
        state.loading = false;
      }
    } else {
      renderAtlasUI();
    }
  }

  function syncMount() {
    if (state.syncing) return;
    var ws = document.getElementById("simWorkspace");
    if (!ws) return;
    state.syncing = true;
    try {
      if (!isAvatarTabActive()) {
        stopTicker();
        if (state.barEl && state.barEl.parentNode === ws) state.barEl.remove();
        if (state.rootEl && state.rootEl.parentNode === ws) state.rootEl.remove();
        state.barEl = null; state.rootEl = null;
        Array.from(ws.children).forEach(function (ch) {
          ch.classList.remove("tw-atlas-legacy-hidden");
          ch.hidden = false;
        });
        return;
      }
      var fresh = false;
      var bar = ws.querySelector("#twAtlasBar");
      var root = ws.querySelector("#twAtlasRoot");
      if (!bar) {
        bar = document.createElement("div");
        bar.id = "twAtlasBar";
        bar.className = "tw-atlas-modebar";
        bar.setAttribute("data-tw-atlas-ui", "1");
        bar.innerHTML =
          '<div class="tw-atlas-modebar-btns">' +
            '<button type="button" class="tw-atlas-modebtn" data-tw-mode="atlas">아틀라스 풀 모드 (원본 TW 엔진)</button>' +
            '<button type="button" class="tw-atlas-modebtn" data-tw-mode="legacy">기존 보드/염색 모드</button>' +
          '</div><span class="tw-atlas-note">엔진: <code>js/tw-compose.js (v6)</code></span>';
        bar.addEventListener("click", function (e) {
          e.stopPropagation();
          var b = e.target.closest("[data-tw-mode]");
          if (!b) return;
          state.mode = b.getAttribute("data-tw-mode");
          try { localStorage.setItem(MODE_KEY, state.mode); } catch (_) {}
          applyModeClasses(ws);
          if (state.mode === "atlas") {
            if (global.TWAvatarSim && global.TWAvatarSim.unmount) global.TWAvatarSim.unmount();
            bootAndShow();
          } else {
            stopTicker();
            resumeLegacyIfNeeded(ws);
          }
        });
        ws.insertBefore(bar, ws.firstChild);
        fresh = true;
      }
      if (!root) {
        root = document.createElement("div");
        root.id = "twAtlasRoot";
        root.setAttribute("data-tw-atlas-ui", "1");
        bar.after(root);
        fresh = true;
      }
      state.barEl = bar;
      state.rootEl = root;
      applyModeClasses(ws);
      if (fresh) {
        if (state.mode === "atlas") bootAndShow();
        else resumeLegacyIfNeeded(ws);
      }
      if (state.observer) state.observer.takeRecords();
    } finally {
      state.syncing = false;
    }
  }

  function scheduleSync() {
    if (state.syncTimer) return;
    state.syncTimer = setTimeout(function () { state.syncTimer = 0; syncMount(); }, 25);
  }

  function installObservers() {
    if (state.observer) return;
    var mo = new MutationObserver(function (muts) {
      if (state.syncing) return;
      for (var i = 0; i < muts.length; i++) {
        var t = muts[i].target;
        if (t && t.closest && t.closest("[data-tw-atlas-ui]")) continue;
        scheduleSync();
        break;
      }
    });
    ["view-sim", "simSubTabs", "simWorkspace"].forEach(function (id) {
      var el = document.getElementById(id);
      if (el) mo.observe(el, { childList: true, subtree: id === "simSubTabs", attributes: true });
    });
    state.observer = mo;
  }

  if (global.TWAvatarSim && !global.TWAvatarSim.__atlasWrappedV6) {
    var origInit = global.TWAvatarSim.init;
    var origUnmount = global.TWAvatarSim.unmount;
    global.TWAvatarSim.init = function (cfg) {
      var r = typeof origInit === "function" ? origInit.call(global.TWAvatarSim, cfg) : undefined;
      scheduleSync();
      return r;
    };
    global.TWAvatarSim.unmount = function () {
      stopTicker();
      if (typeof origUnmount === "function") return origUnmount.call(global.TWAvatarSim);
    };
    global.TWAvatarSim.__atlasWrappedV6 = true;
  }

  function bootHook() {
    installObservers();
    syncMount();
    setTimeout(syncMount, 150);
    setTimeout(syncMount, 600);
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", bootHook);
  else bootHook();

  global.TWAvatarAtlasSim = { sync: syncMount, getDebug: function () { return state.lastDebug; }, stop: stopTicker };
})(window);
