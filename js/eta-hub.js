/* TalesWeaver DB - Eta Hub (5 Tabs: Ranking, Watchlist, Newcomers, Population, Breakthrough)
 * Plain global script (window.TWEtaHub) compatible with file:// and static hosting.
 * Zero external CDN image URLs (uses local assets/images/eta/chars/*.png and calc/eta/*.png).
 */
(function (global) {
  "use strict";

  var WATCH_KEY = "tw_db_eta_watch_v1";
  var MANUAL_KEY = "tw_db_eta_manual_logs_v1";
  var CUSTOM_SNAP_KEY = "tw_db_eta_custom_v1";

  var SUB_TABS = [
    { key: "ranking", label: "에타 순위" },
    { key: "watch", label: "성장 추적" },
    { key: "newcomers", label: "진입 · 이탈" },
    { key: "population", label: "인구 통계" },
    { key: "breakthrough", label: "에타 돌파" }
  ];

  var RANGE_PRESETS = [
    { id: "1d", label: "1일", days: 1 },
    { id: "1w", label: "1주", days: 7 },
    { id: "1m", label: "1개월", days: 30 },
    { id: "3m", label: "3개월", days: 90 },
    { id: "6m", label: "6개월", days: 180 },
    { id: "1y", label: "1년", days: 365 },
    { id: "all", label: "전체", days: 0 }
  ];

  var LEVEL_BANDS_DEFAULT = [
    { id: 0, label: "1-20", min: 1, max: 20 },
    { id: 1, label: "21-40", min: 21, max: 40 },
    { id: 2, label: "41-60", min: 41, max: 60 },
    { id: 3, label: "61-80", min: 61, max: 80 },
    { id: 4, label: "81-90", min: 81, max: 90 },
    { id: 5, label: "91-100", min: 91, max: 100 }
  ];

  var MILESTONES = [
    { lv: 21, lapis: 1, ring: 0 },
    { lv: 41, lapis: 3, ring: 0 },
    { lv: 61, lapis: 3, ring: 0 },
    { lv: 81, lapis: 3, ring: 0 },
    { lv: 91, lapis: 5, ring: 1 },
    { lv: 100, lapis: 0, ring: 0 }
  ];

  var ICON_LAPIS = "./assets/images/calc/eta/" + encodeURIComponent("에오니스_라피스.png");
  var ICON_RING = "./assets/images/calc/eta/" + encodeURIComponent("설계자의_반지.png");
  var ICON_ESSENCE = "./assets/images/calc/eta/" + encodeURIComponent("경험의_정수.png");

  // Official per-level essence cost (verified from data/info-pages.json, total 1->100 = 23,000)
  function essenceForStep(lv) {
    if (lv < 1 || lv >= 100) return 0;
    if (lv <= 20) return 100;
    if (lv <= 40) return 125;
    if (lv <= 60) return 175;
    if (lv <= 70) return 250;
    if (lv <= 80) return 300;
    return 500;
  }

  var CUM_ESSENCE = [0, 0];
  for (var _i = 1; _i < 100; _i++) {
    CUM_ESSENCE.push(CUM_ESSENCE[_i] + essenceForStep(_i));
  }

  function cumEssence(level) {
    var lv = Math.max(1, Math.min(100, parseInt(level, 10) || 1));
    return CUM_ESSENCE[lv];
  }

  function computeGainedEssence(prevLv, prevEss, currLv, currEss) {
    return (cumEssence(currLv) + (Number(currEss) || 0)) - (cumEssence(prevLv) + (Number(prevEss) || 0));
  }

  function nextMilestoneInfo(level, essence) {
    var lv = Math.max(1, Math.min(100, parseInt(level, 10) || 1));
    var ess = Math.max(0, parseInt(essence, 10) || 0);
    for (var i = 0; i < MILESTONES.length; i++) {
      var m = MILESTONES[i];
      if (lv < m.lv) {
        var needed = Math.max(0, (cumEssence(m.lv) - (cumEssence(lv) + ess)));
        return { lv: m.lv, remainingEssence: needed, lapis: m.lapis, ring: m.ring };
      }
    }
    return null;
  }

  var _baseData = null;
  var _mergedData = null;
  var _cbs = {
    onSubTabChange: function () {},
    onOpenInfoEta: function () {},
    onOpenCalcEta: function () {},
    onToast: function () {}
  };

  var _state = {
    activeSubTab: "ranking",
    server: "하이아칸",
    date: "",
    compareDate: "",
    charFilter: "all",
    bandFilter: "all",
    search: "",
    page: 1,
    pageSize: 25,
    modalUser: null,
    // Watchlist
    watchServer: "하이아칸",
    watchRange: "1d",
    watchFrom: "",
    watchTo: "",
    watchSort: "list",
    watchDir: "desc",
    watchMsg: "",
    manualOpen: true,
    // Newcomers
    newServer: "하이아칸",
    newDate: "",
    newSearch: "",
    // Population
    popServer: "하이아칸",
    popRange: "all",
    popFrom: "",
    popTo: "",
    popBands: [true, true, true, true, true, true],
    popMode: "count",
    popVisible: null, // Set or object { code: true }
    // Breakthrough
    brkServer: "하이아칸",
    brkRange: "all",
    brkFrom: "",
    brkTo: "",
    brkLevel: "all",
    brkCode: "all",
    brkSearch: ""
  };

  var _tabsBound = false;
  var _wsBound = false;

  function $(id) {
    return document.getElementById(id);
  }

  function esc(str) {
    if (global.TWGraph && global.TWGraph.escapeHtml) return global.TWGraph.escapeHtml(str);
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function fmt(n) {
    var v = Number(n) || 0;
    return v.toLocaleString("ko-KR");
  }

  function safeStorageGet(key, fallback) {
    try {
      var raw = global.localStorage && global.localStorage.getItem(key);
      if (!raw) return fallback;
      var parsed = JSON.parse(raw);
      return parsed != null ? parsed : fallback;
    } catch (_) {
      return fallback;
    }
  }

  function safeStorageSet(key, val) {
    try {
      if (global.localStorage) global.localStorage.setItem(key, JSON.stringify(val));
    } catch (_) {}
  }

  function cloneObj(o) {
    return JSON.parse(JSON.stringify(o));
  }

  function getBaseData() {
    if (_baseData) return _baseData;
    var fb = global.TW_FALLBACK_DATA && global.TW_FALLBACK_DATA.etaHub;
    return fb || {
      schemaVersion: 1,
      source: "snapshot",
      updatedAt: "-",
      latestDate: "",
      servers: ["하이아칸", "네냐플"],
      characters: [],
      levelBands: LEVEL_BANDS_DEFAULT,
      dates: [],
      totals: {},
      rankings: {},
      population: {},
      movements: {},
      breakthroughs: {},
      lapisDaily: {}
    };
  }

  function loadCustomSnaps() {
    var obj = safeStorageGet(CUSTOM_SNAP_KEY, {});
    return obj && typeof obj === "object" ? obj : {};
  }

  function rebuildMergedData() {
    var base = cloneObj(getBaseData());
    var custom = loadCustomSnaps();
    var hasCustom = false;
    var dateSet = {};
    (base.dates || []).forEach(function (d) { dateSet[d] = true; });

    Object.keys(custom).forEach(function (key) {
      var entry = custom[key];
      if (!entry || !entry.server || !entry.date || !Array.isArray(entry.rows)) return;
      hasCustom = true;
      var sv = entry.server;
      var dt = entry.date;
      dateSet[dt] = true;
      base.rankings[sv] = base.rankings[sv] || {};
      base.rankings[sv][dt] = entry.rows;
      base.totals[sv] = base.totals[sv] || {};
      base.totals[sv][dt] = entry.rows.length;

      // Build exact population from imported rows
      var byChar = {};
      var byCharBand = {};
      for (var c = 0; c < 19; c++) {
        byChar[String(c)] = 0;
        byCharBand[String(c)] = [0, 0, 0, 0, 0, 0];
      }
      entry.rows.forEach(function (r) {
        var ck = String(r.code);
        if (!byChar.hasOwnProperty(ck)) return;
        byChar[ck]++;
        var bid = levelToBand(r.level);
        byCharBand[ck][bid]++;
      });
      base.population[sv] = base.population[sv] || {};
      base.population[sv][dt] = {
        total: entry.rows.length,
        byChar: byChar,
        byCharBand: byCharBand,
        bandEstimated: false
      };
    });

    if (hasCustom) {
      base.dates = Object.keys(dateSet).sort();
      base.latestDate = base.dates[base.dates.length - 1] || base.latestDate;
      base.hasCustomSnapshots = true;
    } else {
      base.hasCustomSnapshots = false;
    }
    _mergedData = base;
    return base;
  }

  function getData() {
    if (!_mergedData) return rebuildMergedData();
    return _mergedData;
  }

  function getChars() {
    return (getData().characters || []);
  }

  function getCharByCode(code) {
    var c = Number(code);
    var chars = getChars();
    for (var i = 0; i < chars.length; i++) {
      if (chars[i].code === c) return chars[i];
    }
    return { code: c, name: "알수없음", color: "#64748b", icon: "" };
  }

  function parseCharCode(val) {
    if (typeof val === "number" && val >= 0 && val <= 18) return val;
    var s = String(val == null ? "" : val).trim();
    if (/^\d+$/.test(s)) {
      var n = parseInt(s, 10);
      if (n >= 0 && n <= 18) return n;
    }
    var chars = getChars();
    for (var i = 0; i < chars.length; i++) {
      if (chars[i].name === s || s.indexOf(chars[i].name) >= 0) return chars[i].code;
    }
    return 0;
  }

  function charIconSrc(code) {
    var ch = getCharByCode(code);
    return ch && ch.icon ? "./assets/images/" + ch.icon : "";
  }

  function charThumbHtml(code, sizeCls) {
    var ch = getCharByCode(code);
    var src = charIconSrc(code);
    var cls = "eta-char-thumb" + (sizeCls ? " " + sizeCls : "");
    if (!src) return '<span class="' + cls + '" style="background:' + esc(ch.color) + '"></span>';
    return '<span class="' + cls + '"><img src="' + esc(src) + '" alt="' + esc(ch.name) + '" title="' + esc(ch.name) + '" loading="lazy" decoding="async" /></span>';
  }

  function levelToBand(lv) {
    var n = Number(lv) || 1;
    if (n <= 20) return 0;
    if (n <= 40) return 1;
    if (n <= 60) return 2;
    if (n <= 80) return 3;
    if (n <= 90) return 4;
    return 5;
  }

  function initDatesIfNeeded() {
    var d = getData();
    var dates = d.dates || [];
    var latest = dates[dates.length - 1] || "";
    var earliest = dates[0] || "";
    var prev = dates.length >= 2 ? dates[dates.length - 2] : earliest;

    if (!_state.date || dates.indexOf(_state.date) < 0) _state.date = latest;
    if (!_state.compareDate || dates.indexOf(_state.compareDate) < 0) _state.compareDate = prev;
    if (!_state.newDate || dates.indexOf(_state.newDate) < 0) _state.newDate = latest;
    if (!_state.watchFrom || dates.indexOf(_state.watchFrom) < 0) _state.watchFrom = prev;
    if (!_state.watchTo || dates.indexOf(_state.watchTo) < 0) _state.watchTo = latest;
    if (!_state.popFrom || dates.indexOf(_state.popFrom) < 0) _state.popFrom = earliest;
    if (!_state.popTo || dates.indexOf(_state.popTo) < 0) _state.popTo = latest;
    if (!_state.brkFrom || dates.indexOf(_state.brkFrom) < 0) _state.brkFrom = earliest;
    if (!_state.brkTo || dates.indexOf(_state.brkTo) < 0) _state.brkTo = latest;
    if (!_state.popVisible) {
      var vis = {};
      getChars().forEach(function (ch) { vis[ch.code] = true; });
      _state.popVisible = vis;
    }
  }

  function applyRangePreset(rangeId, fromKey, toKey) {
    var dates = getData().dates || [];
    if (!dates.length) return;
    var latest = dates[dates.length - 1];
    _state[toKey] = latest;
    if (rangeId === "all") {
      _state[fromKey] = dates[0];
      return;
    }
    var preset = null;
    for (var i = 0; i < RANGE_PRESETS.length; i++) {
      if (RANGE_PRESETS[i].id === rangeId) preset = RANGE_PRESETS[i];
    }
    var days = preset ? preset.days : 1;
    var endMs = Date.parse(latest + "T00:00:00Z");
    var targetMs = endMs - days * 86400000;
    var chosen = dates[0];
    for (var j = 0; j < dates.length; j++) {
      if (Date.parse(dates[j] + "T00:00:00Z") <= targetMs) chosen = dates[j];
    }
    _state[fromKey] = chosen;
  }

  function deltaSpan(val, opts) {
    var n = Number(val) || 0;
    var o = opts || {};
    var suffix = o.suffix || "";
    var titleAttr = o.title ? ' title="' + esc(o.title) + '"' : "";
    if (n > 0) return '<span class="eta-delta up"' + titleAttr + ">▲" + esc(fmt(n) + suffix) + "</span>";
    if (n < 0) return '<span class="eta-delta down"' + titleAttr + ">▼" + esc(fmt(Math.abs(n)) + suffix) + "</span>";
    return '<span class="eta-delta same"' + titleAttr + ">-</span>";
  }

  function getServerRows(server, date) {
    var d = getData();
    var sr = d.rankings && d.rankings[server];
    return (sr && Array.isArray(sr[date])) ? sr[date] : [];
  }

  function getRowsWithCompare(server, currDate, prevDate) {
    var currRows = getServerRows(server, currDate);
    if (!currRows.length) return [];
    if (!prevDate || prevDate === currDate) {
      return currRows.map(function (r) {
        return {
          rank: r.rank, id: r.id, code: r.code, level: r.level, essence: r.essence,
          rankDelta: 0, levelDelta: 0, essenceDelta: 0, gain: 0
        };
      });
    }
    var prevRows = getServerRows(server, prevDate);
    if (!prevRows.length) return currRows.slice();
    var prevMap = {};
    prevRows.forEach(function (r) { prevMap[r.id] = r; });
    return currRows.map(function (r) {
      var p = prevMap[r.id];
      if (!p) {
        return {
          rank: r.rank, id: r.id, code: r.code, level: r.level, essence: r.essence,
          rankDelta: 0, levelDelta: 0, essenceDelta: 0, gain: 0, isNew: true
        };
      }
      return {
        rank: r.rank, id: r.id, code: r.code, level: r.level, essence: r.essence,
        rankDelta: (p.rank - r.rank),
        levelDelta: (r.level - p.level),
        essenceDelta: (r.essence - p.essence),
        gain: computeGainedEssence(p.level, p.essence, r.level, r.essence)
      };
    });
  }

  /* ==========================================================================
   * Watchlist & Manual Logs Persistence
   * ========================================================================== */

  function loadWatch() {
    var obj = safeStorageGet(WATCH_KEY, null);
    if (!obj || typeof obj !== "object") obj = { "하이아칸": [], "네냐플": [] };
    if (!Array.isArray(obj["하이아칸"])) obj["하이아칸"] = [];
    if (!Array.isArray(obj["네냐플"])) obj["네냐플"] = [];
    return obj;
  }

  function saveWatch(obj) {
    safeStorageSet(WATCH_KEY, obj);
  }

  function isWatched(server, userId) {
    var w = loadWatch();
    var list = w[server] || [];
    return list.indexOf(userId) >= 0;
  }

  function toggleWatch(server, userId) {
    var w = loadWatch();
    var list = w[server] || [];
    var idx = list.indexOf(userId);
    var added = false;
    if (idx >= 0) {
      list.splice(idx, 1);
    } else {
      list.push(userId);
      added = true;
    }
    w[server] = list;
    saveWatch(w);
    return added;
  }

  function parseMultiIds(rawText) {
    var parts = String(rawText || "").split(/[\s,;\t\r\n]+/);
    var out = [];
    var seen = {};
    for (var i = 0; i < parts.length; i++) {
      var s = parts[i].trim();
      if (!s || seen[s]) continue;
      seen[s] = true;
      out.push(s);
    }
    return out;
  }

  function addWatchIds(server, ids) {
    var w = loadWatch();
    var list = w[server] || [];
    var added = 0;
    ids.forEach(function (id) {
      var clean = String(id || "").trim();
      if (!clean || list.indexOf(clean) >= 0) return;
      list.push(clean);
      added++;
    });
    w[server] = list;
    saveWatch(w);
    return added;
  }

  function loadManualLogs() {
    var arr = safeStorageGet(MANUAL_KEY, []);
    return Array.isArray(arr) ? arr : [];
  }

  function saveManualLogs(arr) {
    safeStorageSet(MANUAL_KEY, arr);
  }

  function buildWatchEntries(server, fromDate, toDate) {
    var w = loadWatch();
    var ids = w[server] || [];
    var toRows = getServerRows(server, toDate);
    var fromRows = getServerRows(server, fromDate);
    var toMap = {};
    var fromMap = {};
    toRows.forEach(function (r) { toMap[r.id] = r; });
    fromRows.forEach(function (r) { fromMap[r.id] = r; });

    // Also index latest manual logs in date range as fallback for non-Top20 players
    var manual = loadManualLogs().filter(function (m) {
      return m.server === server && (!toDate || m.date <= toDate);
    }).sort(function (a, b) { return a.date.localeCompare(b.date); });

    return ids.map(function (uid, idx) {
      var curr = toMap[uid] || null;
      var prev = fromMap[uid] || null;
      var source = curr ? "ranking" : "missing";

      if (!curr) {
        var mList = manual.filter(function (m) { return m.id === uid; });
        if (mList.length > 0) {
          var lastM = mList[mList.length - 1];
          var firstM = mList.find(function (m) { return !fromDate || m.date >= fromDate; }) || mList[0];
          curr = { rank: null, id: uid, code: lastM.code, level: lastM.level, essence: lastM.essence };
          prev = firstM !== lastM ? { rank: null, id: uid, code: firstM.code, level: firstM.level, essence: firstM.essence } : null;
          source = "manual";
        }
      }

      if (!curr) {
        return {
          listIdx: idx, id: uid, code: null, level: null, essence: null,
          rank: null, levelDelta: 0, essenceDelta: 0, gain: 0, rankDelta: 0, source: "missing"
        };
      }
      var hasPrev = Boolean(prev && curr.level != null && prev.level != null);
      return {
        listIdx: idx,
        id: uid,
        code: curr.code,
        level: curr.level,
        essence: curr.essence,
        rank: curr.rank,
        levelDelta: hasPrev ? (curr.level - prev.level) : 0,
        essenceDelta: hasPrev ? (curr.essence - prev.essence) : 0,
        gain: hasPrev ? computeGainedEssence(prev.level, prev.essence, curr.level, curr.essence) : 0,
        rankDelta: (hasPrev && prev.rank != null && curr.rank != null) ? (prev.rank - curr.rank) : 0,
        source: source
      };
    });
  }

  function buildWatchCsv(server, fromDate, toDate) {
    var entries = buildWatchEntries(server, fromDate, toDate);
    var header = ["순번", "아이디", "캐릭터", "에타레벨", "레벨변동", "보유정수", "정수변동", "획득정수", "전체순위", "순위변동", "데이터구분"];
    var lines = [header.join(",")];
    entries.forEach(function (e, i) {
      var charName = e.code != null ? getCharByCode(e.code).name : "";
      var row = [
        i + 1,
        '"' + String(e.id).replace(/"/g, '""') + '"',
        '"' + charName + '"',
        e.level != null ? e.level : "",
        e.levelDelta,
        e.essence != null ? e.essence : "",
        e.essenceDelta,
        e.gain,
        e.rank != null ? e.rank : "",
        e.rankDelta,
        e.source === "ranking" ? "랭킹" : (e.source === "manual" ? "수동기록" : "미확인")
      ];
      lines.push(row.join(","));
    });
    return "\uFEFF" + lines.join("\n");
  }

  /* ==========================================================================
   * CSV / JSON Snapshot Client-Side Import
   * ========================================================================== */

  function parseImportCsv(csvText) {
    var clean = String(csvText || "").replace(/^\uFEFF/, "");
    var lines = clean.split(/\r?\n/).filter(function (l) { return l.trim().length > 0; });
    if (!lines.length) return [];
    var first = lines[0].toLowerCase();
    var start = (first.indexOf("rank") >= 0 || first.indexOf("순위") >= 0 || first.indexOf("아이디") >= 0 || first.indexOf("id") >= 0) ? 1 : 0;
    var rows = [];
    var autoRank = 1;
    for (var i = start; i < lines.length; i++) {
      var cols = lines[i].split(",").map(function (c) { return c.replace(/^"|"$/g, "").trim(); });
      var rank, uid, code, lv, ess;
      if (cols.length >= 5 && /^\d+$/.test(cols[0])) {
        rank = parseInt(cols[0], 10);
        uid = cols[1];
        code = parseCharCode(cols[2]);
        lv = parseInt(cols[3].replace(/,/g, ""), 10);
        ess = parseInt(cols[4].replace(/,/g, ""), 10) || 0;
      } else if (cols.length >= 4) {
        rank = autoRank;
        uid = cols[0];
        code = parseCharCode(cols[1]);
        lv = parseInt(cols[2].replace(/,/g, ""), 10);
        ess = parseInt(cols[3].replace(/,/g, ""), 10) || 0;
      } else {
        continue;
      }
      if (uid && lv >= 1 && lv <= 100) {
        rows.push({
          rank: rank, id: uid, code: code, level: lv, essence: ess,
          rankDelta: 0, levelDelta: 0, essenceDelta: 0, gain: 0
        });
        autoRank++;
      }
    }
    rows.sort(function (a, b) { return a.rank - b.rank; });
    return rows;
  }

  function handleSnapshotImportFile(file) {
    if (!file) return;
    var reader = new FileReader();
    reader.onload = function (ev) {
      try {
        var text = String(ev.target.result || "");
        var custom = loadCustomSnaps();
        var server = _state.server;
        var date = _state.date || getData().latestDate || "2026-12-22";
        var importedCount = 0;

        if (/\.json$/i.test(file.name) || text.trim().charAt(0) === "{" || text.trim().charAt(0) === "[") {
          var parsed = JSON.parse(text);
          if (Array.isArray(parsed)) {
            var rows = parsed.map(function (r, idx) {
              if (Array.isArray(r)) {
                return {
                  rank: Number(r[0]) || (idx + 1), id: String(r[1] || ""), code: parseCharCode(r[2]),
                  level: Number(r[3]) || 1, essence: Number(r[4]) || 0,
                  rankDelta: 0, levelDelta: 0, essenceDelta: 0, gain: 0
                };
              }
              return {
                rank: Number(r.rank) || (idx + 1), id: String(r.id || ""), code: parseCharCode(r.code != null ? r.code : r.char),
                level: Number(r.level) || 1, essence: Number(r.essence) || 0,
                rankDelta: Number(r.rankDelta) || 0, levelDelta: Number(r.levelDelta) || 0,
                essenceDelta: Number(r.essenceDelta) || 0, gain: Number(r.gain) || 0
              };
            }).filter(function (r) { return r.id; });
            if (!rows.length) throw new Error("유효한 랭킹 행이 없습니다.");
            custom[server + "_" + date] = { server: server, date: date, rows: rows };
            importedCount = rows.length;
          } else if (parsed && parsed.rankings) {
            Object.keys(parsed.rankings).forEach(function (sv) {
              Object.keys(parsed.rankings[sv]).forEach(function (dt) {
                var arr = parsed.rankings[sv][dt];
                if (Array.isArray(arr) && arr.length) {
                  custom[sv + "_" + dt] = { server: sv, date: dt, rows: arr };
                  importedCount += arr.length;
                }
              });
            });
            if (!importedCount) throw new Error("JSON 내 rankings 데이터가 비어 있습니다.");
          } else {
            throw new Error("지원하지 않는 JSON 구조입니다.");
          }
        } else {
          var csvRows = parseImportCsv(text);
          if (!csvRows.length) throw new Error("CSV에서 유효한 랭킹 행을 찾지 못했습니다.");
          custom[server + "_" + date] = { server: server, date: date, rows: csvRows };
          importedCount = csvRows.length;
        }

        safeStorageSet(CUSTOM_SNAP_KEY, custom);
        rebuildMergedData();
        initDatesIfNeeded();
        render();
        _cbs.onToast("스냅샷 " + fmt(importedCount) + "건을 반영했습니다 (" + server + " · " + date + ").", "success");
      } catch (err) {
        _cbs.onToast("스냅샷 가져오기 실패: " + (err.message || err), "warn");
      }
    };
    reader.readAsText(file);
  }

  /* ==========================================================================
   * Helpers for Population & Breakthrough Aggregation
   * ========================================================================== */

  function getPopDatesInRange(fromDate, toDate) {
    var dates = getData().dates || [];
    return dates.filter(function (d) {
      return (!fromDate || d >= fromDate) && (!toDate || d <= toDate);
    });
  }

  function getPopPointForChar(server, date, code, bandFlags) {
    var d = getData();
    var servers = server === "통합" ? (d.servers || ["하이아칸", "네냐플"]) : [server];
    var sum = 0;
    var anyBandEst = false;
    servers.forEach(function (sv) {
      var snap = d.population && d.population[sv] && d.population[sv][date];
      if (!snap) return;
      if (snap.bandEstimated) anyBandEst = true;
      var ck = String(code);
      var bandArr = snap.byCharBand && snap.byCharBand[ck];
      var allOn = bandFlags.every(Boolean);
      if (allOn || !Array.isArray(bandArr)) {
        sum += Number((snap.byChar && snap.byChar[ck]) || 0);
      } else {
        for (var b = 0; b < 6; b++) {
          if (bandFlags[b]) sum += Number(bandArr[b] || 0);
        }
      }
    });
    return { value: sum, bandEstimated: anyBandEst };
  }

  function sumLapisInRange(server, fromDate, toDate) {
    var d = getData();
    var servers = server === "통합" ? (d.servers || ["하이아칸", "네냐플"]) : [server];
    var dates = getPopDatesInRange(fromDate, toDate);
    var lapis = 0;
    var ring = 0;
    servers.forEach(function (sv) {
      var m = d.lapisDaily && d.lapisDaily[sv];
      if (!m) return;
      dates.forEach(function (dt) {
        if (m[dt]) {
          lapis += Number(m[dt].lapis || 0);
          ring += Number(m[dt].ring || 0);
        }
      });
    });
    return { lapis: lapis, ring: ring };
  }

  function getBreakthroughsInRange(server, fromDate, toDate) {
    var d = getData();
    var servers = server === "통합" ? (d.servers || ["하이아칸", "네냐플"]) : [server];
    var dates = getPopDatesInRange(fromDate, toDate);
    var out = [];
    servers.forEach(function (sv) {
      var bm = d.breakthroughs && d.breakthroughs[sv];
      if (!bm) return;
      dates.forEach(function (dt) {
        var list = bm[dt];
        if (!Array.isArray(list)) return;
        list.forEach(function (item) {
          out.push(Object.assign({ date: dt, server: sv }, item));
        });
      });
    });
    return out;
  }

  /* ==========================================================================
   * Renderers
   * ========================================================================== */

  function renderSubTabs() {
    var nav = $("etaSubTabs");
    if (!nav) return;
    var tabsHtml = SUB_TABS.map(function (t) {
      var act = _state.activeSubTab === t.key;
      return (
        '<button type="button" class="calc-subtab' + (act ? " is-active" : "") + '" data-eta-subtab="' + esc(t.key) + '" aria-pressed="' + String(act) + '">' +
          "<span>" + esc(t.label) + "</span>" +
        "</button>"
      );
    }).join("");
    nav.innerHTML =
      tabsHtml +
      '<span class="eta-subtab-spacer"></span>' +
      '<button type="button" class="calc-subtab eta-shortcut-tab" data-eta-shortcut="info"><span>에타 정보표 →</span></button>' +
      '<button type="button" class="calc-subtab eta-shortcut-tab" data-eta-shortcut="calc"><span>에타 계산기 →</span></button>';
  }

  function renderServerTabs(activeServer, includeCombined, dataAttr) {
    var list = includeCombined ? ["통합", "하이아칸", "네냐플"] : ["하이아칸", "네냐플"];
    return (
      '<div class="eta-server-tabs" role="radiogroup" aria-label="서버 선택">' +
        list.map(function (sv) {
          var act = activeServer === sv;
          return '<button type="button" class="eta-server-tab' + (act ? " is-active" : "") + '" role="radio" aria-checked="' + String(act) + '" data-' + dataAttr + '="' + esc(sv) + '">' + esc(sv) + "</button>";
        }).join("") +
      "</div>"
    );
  }

  function renderSyncBanner(extraNote) {
    var d = getData();
    var srcLabel = d.source === "nexon_live" ? "GitHub Actions 자동 수집" : "스냅샷 시드 (2026-12-22)";
    var badgeCls = d.source === "nexon_live" ? "is-live" : "is-snap";
    return (
      '<div class="eta-sync-banner">' +
        '<span class="eta-src-badge ' + badgeCls + '">' + esc(srcLabel) + "</span>" +
        (d.hasCustomSnapshots ? '<span class="eta-src-badge is-custom">사용자 스냅샷 병합됨</span>' : "") +
        '<span class="eta-sync-text">최신 갱신: <b>' + esc(d.updatedAt || "-") + "</b>" + (extraNote ? " · " + esc(extraNote) : "") + "</span>" +
      "</div>"
    );
  }

  function renderRangeControls(activeRange, fromVal, toVal, prefix) {
    var dates = getData().dates || [];
    var minD = dates[0] || "";
    var maxD = dates[dates.length - 1] || "";
    var attrPrefix = prefix.toLowerCase();
    return (
      '<div class="eta-range-row">' +
        '<div class="eta-range-btns">' +
          RANGE_PRESETS.map(function (p) {
            return '<button type="button" class="eta-range-btn' + (activeRange === p.id ? " is-active" : "") + '" data-' + attrPrefix + '-range="' + esc(p.id) + '">' + esc(p.label) + "</button>";
          }).join("") +
        "</div>" +
        '<div class="eta-date-pair">' +
          '<input type="date" class="eta-date-input" id="' + prefix + 'FromInput" value="' + esc(fromVal) + '" min="' + esc(minD) + '" max="' + esc(maxD) + '" aria-label="시작 날짜" />' +
          '<span>~</span>' +
          '<input type="date" class="eta-date-input" id="' + prefix + 'ToInput" value="' + esc(toVal) + '" min="' + esc(minD) + '" max="' + esc(maxD) + '" aria-label="종료 날짜" />' +
        "</div>" +
      "</div>"
    );
  }

  /* ---------- Tab 1: Ranking ---------- */
  function renderRankingTab() {
    var d = getData();
    var dates = d.dates || [];
    var sv = _state.server;
    var currDate = _state.date;
    var cmpDate = _state.compareDate;
    var totalCount = (d.totals && d.totals[sv] && d.totals[sv][currDate]) || 0;
    var rowsAll = getRowsWithCompare(sv, currDate, cmpDate);
    var isPartialSeed = totalCount > 0 && rowsAll.length < totalCount;
    var lapisDay = (d.lapisDaily && d.lapisDaily[sv] && d.lapisDaily[sv][currDate]) || { lapis: 0, ring: 0 };

    // Filter
    var q = _state.search.trim().toLowerCase();
    var filtered = rowsAll.filter(function (r) {
      if (_state.charFilter !== "all" && String(r.code) !== String(_state.charFilter)) return false;
      if (_state.bandFilter !== "all" && String(levelToBand(r.level)) !== String(_state.bandFilter)) return false;
      if (q && r.id.toLowerCase().indexOf(q) < 0) return false;
      return true;
    });

    var totalPages = Math.max(1, Math.ceil(filtered.length / _state.pageSize));
    if (_state.page > totalPages) _state.page = totalPages;
    var startIdx = (_state.page - 1) * _state.pageSize;
    var pageRows = filtered.slice(startIdx, startIdx + _state.pageSize);

    var dateOpts = dates.slice().reverse().map(function (dt) {
      return '<option value="' + esc(dt) + '"' + (dt === currDate ? " selected" : "") + ">" + esc(dt) + "</option>";
    }).join("");
    var cmpOpts = dates.slice().reverse().map(function (dt) {
      return '<option value="' + esc(dt) + '"' + (dt === cmpDate ? " selected" : "") + ">" + esc(dt) + "</option>";
    }).join("");
    var charOpts = '<option value="all">전체 캐릭터</option>' + getChars().map(function (ch) {
      return '<option value="' + ch.code + '"' + (String(_state.charFilter) === String(ch.code) ? " selected" : "") + ">" + esc(ch.name) + "</option>";
    }).join("");
    var bandOpts = '<option value="all">전체 구간</option>' + (d.levelBands || LEVEL_BANDS_DEFAULT).map(function (b) {
      return '<option value="' + b.id + '"' + (String(_state.bandFilter) === String(b.id) ? " selected" : "") + ">Lv." + esc(b.label) + "</option>";
    }).join("");

    var charChips = '<button type="button" class="eta-char-chip' + (_state.charFilter === "all" ? " is-active" : "") + '" data-eta-char="all">전체</button>' +
      getChars().map(function (ch) {
        var act = String(_state.charFilter) === String(ch.code);
        return '<button type="button" class="eta-char-chip' + (act ? " is-active" : "") + '" data-eta-char="' + ch.code + '" title="' + esc(ch.name) + '">' +
          charThumbHtml(ch.code, "is-xs") + "<span>" + esc(ch.name) + "</span></button>";
      }).join("");

    var tbodyHtml;
    if (!rowsAll.length) {
      tbodyHtml = '<tr><td colspan="7"><div class="eta-empty"><strong>' + esc(sv) + " · " + esc(currDate) + ' 랭킹 데이터가 없습니다.</strong><span>GitHub Actions 자동 수집 실행 또는 우측 상단 [스냅샷 가져오기]로 CSV/JSON을 추가할 수 있습니다.</span></div></td></tr>';
    } else if (!pageRows.length) {
      tbodyHtml = '<tr><td colspan="7"><div class="eta-empty"><strong>필터 조건에 맞는 캐릭터가 없습니다.</strong><span>검색어나 캐릭터/구간 필터를 초기화해 보세요.</span></div></td></tr>';
    } else {
      tbodyHtml = pageRows.map(function (r) {
        var watched = isWatched(sv, r.id);
        return (
          '<tr class="eta-row" data-eta-user-row="' + esc(r.id) + '" title="누르면 날짜별 이력과 다음 돌파 목표를 확인합니다">' +
            '<td class="eta-rank"><b>' + fmt(r.rank) + "</b>" + deltaSpan(r.rankDelta, { title: cmpDate + " 대비" }) + "</td>" +
            '<td class="eta-char-cell">' + charThumbHtml(r.code) + '<span class="eta-char-name">' + esc(getCharByCode(r.code).name) + "</span></td>" +
            '<td class="eta-userid">' + esc(r.id) + (r.isNew ? ' <em class="eta-new-tag">NEW</em>' : "") + "</td>" +
            '<td class="eta-level"><b>' + fmt(r.level) + "</b>" + deltaSpan(r.levelDelta, { title: cmpDate + " 대비" }) + "</td>" +
            '<td class="eta-essence"><b>' + fmt(r.essence) + "</b>" + deltaSpan(r.essenceDelta, { title: cmpDate + " 대비" }) + "</td>" +
            '<td class="eta-gain" title="' + esc(cmpDate + " 대비 레벨업 소모 포함") + '">' + fmt(r.gain) + "</td>" +
            '<td class="eta-star-cell"><button type="button" class="eta-star-btn' + (watched ? " is-watched" : "") + '" data-eta-toggle-watch="' + esc(r.id) + '" aria-label="성장 추적 토글" title="' + (watched ? "추적 해제" : "성장 추적 추가") + '">' + (watched ? "★" : "☆") + "</button></td>" +
          "</tr>"
        );
      }).join("");
    }

    var pagerHtml = totalPages > 1
      ? ('<div class="eta-pager">' +
          '<button type="button" class="btn btn-sm" data-eta-page="' + (_state.page - 1) + '"' + (_state.page <= 1 ? " disabled" : "") + ">‹ 이전</button>" +
          '<span class="eta-pager-info">' + _state.page + " / " + totalPages + " (" + fmt(filtered.length) + "명)</span>" +
          '<button type="button" class="btn btn-sm" data-eta-page="' + (_state.page + 1) + '"' + (_state.page >= totalPages ? " disabled" : "") + ">다음 ›</button>" +
        "</div>")
      : "";

    return (
      '<section class="eta-card">' +
        '<div class="eta-head-row">' +
          '<div><p class="eta-eyebrow">NEXON OFFICIAL RANKING TRACKER</p><h2>에타 순위</h2></div>' +
          '<div class="eta-head-actions">' +
            '<input type="file" id="etaImportInput" accept=".json,.csv" class="visually-hidden" />' +
            '<button type="button" class="btn btn-sm" id="etaImportBtn">스냅샷 가져오기 (JSON/CSV)</button>' +
            (d.hasCustomSnapshots ? '<button type="button" class="btn btn-sm" id="etaResetCustomBtn">사용자 스냅샷 초기화</button>' : "") +
          "</div>" +
        "</div>" +
        renderSyncBanner(isPartialSeed ? ("현재 시드 스냅샷 상위 " + rowsAll.length + "명 표시 · GitHub Actions 자동 수집 시 전체 랭킹 자동 누적") : "") +
        '<div class="eta-controls-grid">' +
          '<label class="eta-field"><span>기준일</span><select id="etaRankDate">' + dateOpts + "</select></label>" +
          '<label class="eta-field"><span>비교 기준일</span><select id="etaRankCompare">' + cmpOpts + "</select></label>" +
          '<label class="eta-field"><span>캐릭터</span><select id="etaRankChar">' + charOpts + "</select></label>" +
          '<label class="eta-field"><span>레벨 구간</span><select id="etaRankBand">' + bandOpts + "</select></label>" +
          '<label class="eta-field eta-field-search"><span>아이디 검색</span><input type="search" id="etaRankSearch" value="' + esc(_state.search) + '" placeholder="아이디 입력" autocomplete="off" /></label>' +
        "</div>" +
        '<div class="eta-char-chip-strip">' + charChips + "</div>" +
      "</section>" +
      '<div class="eta-meta-bar">' +
        renderServerTabs(sv, false, "eta-rank-server") +
        '<strong class="eta-meta-total">' + fmt(totalCount) + "명</strong>" +
        '<span class="eta-meta-sub">' + esc(currDate) + " 기준 · " + esc(cmpDate) + " 대비</span>" +
        '<span class="eta-lapis-pill" title="해당 날짜 서버 레벨업 소모량">' +
          '<img src="' + ICON_LAPIS + '" alt="" class="eta-mat-icon" />라피스 <b>' + fmt(lapisDay.lapis) + "개</b> · " +
          '<img src="' + ICON_RING + '" alt="" class="eta-mat-icon" />설계자의 반지 <b>' + fmt(lapisDay.ring) + "개</b>" +
        "</span>" +
      "</div>" +
      '<section class="eta-card eta-table-card">' +
        '<div class="eta-table-wrap">' +
          '<table class="eta-table" aria-label="에타 순위표">' +
            "<thead><tr><th>순위</th><th>캐릭터</th><th>아이디</th><th>에타레벨</th><th>보유 정수</th><th>획득 정수</th><th>추적</th></tr></thead>" +
            "<tbody>" + tbodyHtml + "</tbody>" +
          "</table>" +
        "</div>" +
        pagerHtml +
      "</section>"
    );
  }

  /* ---------- Tab 2: Watchlist & Personal Manual Log ---------- */
  function renderWatchTab() {
    var sv = _state.watchServer;
    var entries = buildWatchEntries(sv, _state.watchFrom, _state.watchTo);
    var dir = _state.watchDir === "asc" ? 1 : -1;
    var key = _state.watchSort;

    entries.sort(function (a, b) {
      if (key === "id") return a.id.localeCompare(b.id) * dir;
      if (key === "list") return (a.listIdx - b.listIdx) * dir;
      if (key === "rank") {
        var ar = a.rank == null ? 9999999 : a.rank;
        var br = b.rank == null ? 9999999 : b.rank;
        return (ar - br) * -dir;
      }
      var av = a[key] == null ? -1 : Number(a[key]);
      var bv = b[key] == null ? -1 : Number(b[key]);
      return (av - bv) * dir;
    });

    function sortHead(colKey, label, title) {
      var sorted = _state.watchSort === colKey;
      var arrow = sorted ? (_state.watchDir === "asc" ? " ▲" : " ▼") : "";
      return '<th class="eta-sort-th' + (sorted ? " is-sorted" : "") + '" data-eta-watch-sort="' + colKey + '" title="' + esc(title) + '">' + esc(label + arrow) + "</th>";
    }

    var tbody = entries.length
      ? entries.map(function (e, i) {
          var srcTag = e.source === "manual" ? ' <em class="eta-new-tag is-manual">수동</em>' : (e.source === "missing" ? ' <em class="eta-new-tag is-muted">미수집</em>' : "");
          return (
            "<tr>" +
              "<td>" + (i + 1) + "</td>" +
              '<td class="eta-userid">' + esc(e.id) + srcTag + "</td>" +
              '<td class="eta-char-cell">' + (e.code != null ? (charThumbHtml(e.code) + '<span class="eta-char-name">' + esc(getCharByCode(e.code).name) + "</span>") : "-") + "</td>" +
              "<td>" + (e.level != null ? ("<b>" + fmt(e.level) + "</b>" + deltaSpan(e.levelDelta)) : "-") + "</td>" +
              "<td>" + (e.essence != null ? ("<b>" + fmt(e.essence) + "</b>" + deltaSpan(e.essenceDelta)) : "-") + "</td>" +
              '<td class="eta-gain">' + (e.level != null ? fmt(e.gain) : "-") + "</td>" +
              "<td>" + (e.rank != null ? ("<b>" + fmt(e.rank) + "</b>" + deltaSpan(e.rankDelta)) : "-") + "</td>" +
              '<td><button type="button" class="btn btn-sm eta-del-btn" data-eta-watch-del="' + esc(e.id) + '">삭제</button></td>' +
            "</tr>"
          );
        }).join("")
      : '<tr><td colspan="8"><div class="eta-empty"><strong>추적 중인 아이디가 없습니다.</strong><span>위 입력창에 클럽원·내 캐릭터 아이디를 붙여넣고 [추가]를 눌러보세요.</span></div></td></tr>';

    var manualLogs = loadManualLogs().filter(function (m) { return m.server === sv; }).sort(function (a, b) {
      return b.date.localeCompare(a.date) || a.id.localeCompare(b.id);
    });
    var activeProf = global.TWState && global.TWState.getActiveProfile ? global.TWState.getActiveProfile() : null;
    var defaultName = activeProf ? activeProf.name : "";
    var defaultCharCode = activeProf && activeProf.job ? parseCharCode(activeProf.job) : 1;
    var todayIso = global.TWState && global.TWState.getKstDailyKey ? global.TWState.getKstDailyKey() : (getData().latestDate || "2026-12-22");

    var manualRowsHtml = manualLogs.length
      ? manualLogs.map(function (m, idx) {
          var nextM = nextMilestoneInfo(m.level, m.essence);
          var nextText = nextM
            ? ("Lv." + nextM.lv + "까지 정수 " + fmt(nextM.remainingEssence) + (nextM.lapis ? " · 라피스 " + nextM.lapis : "") + (nextM.ring ? " · 반지 " + nextM.ring : ""))
            : "만렙(100) 달성";
          return (
            "<tr>" +
              "<td>" + esc(m.date) + "</td>" +
              '<td class="eta-userid">' + esc(m.id) + "</td>" +
              '<td class="eta-char-cell">' + charThumbHtml(m.code, "is-xs") + '<span>' + esc(getCharByCode(m.code).name) + "</span></td>" +
              "<td><b>Lv." + fmt(m.level) + "</b></td>" +
              "<td>" + fmt(m.essence) + "</td>" +
              '<td class="eta-next-cell">' + esc(nextText) + "</td>" +
              '<td><button type="button" class="btn btn-sm eta-del-btn" data-eta-manual-del="' + esc(m.date + "|" + m.id + "|" + m.server) + '">삭제</button></td>' +
            "</tr>"
          );
        }).join("")
      : '<tr><td colspan="7"><div class="eta-empty-sm">저장된 수동 기록이 없습니다. 시드 상위 20명 밖의 내 캐릭터/부캐도 직접 기록하여 성장 추적과 돌파 D-day에 활용할 수 있습니다.</div></td></tr>';

    return (
      '<section class="eta-card">' +
        '<div class="eta-head-row">' +
          '<div><p class="eta-eyebrow">CLUB &amp; PERSONAL WATCHLIST</p><h2>성장 추적</h2></div>' +
          '<button type="button" class="btn btn-sm btn-primary" id="etaWatchCsvBtn"' + (entries.length ? "" : " disabled") + ">CSV 내려받기</button>" +
        "</div>" +
        renderRangeControls(_state.watchRange, _state.watchFrom, _state.watchTo, "etaWatch") +
        '<div class="eta-watch-inputs">' +
          '<label class="eta-field"><span>단일 아이디 추가</span><input type="search" id="etaWatchOne" placeholder="예: 9범" autocomplete="off" /></label>' +
          '<label class="eta-field eta-field-grow"><span>다중 붙여넣기 (공백 · 탭 · 줄바꿈 · 쉼표 구분 / 엑셀 열 붙여넣기 지원)</span><textarea id="etaWatchPaste" rows="2" placeholder="9범 백원만\n모쿠모"></textarea></label>' +
          '<div class="eta-watch-btns">' +
            '<button type="button" class="btn btn-primary" id="etaWatchAddBtn">추가</button>' +
            '<button type="button" class="btn" id="etaWatchAddMeBtn">내 캐릭터 이름 추가</button>' +
            '<button type="button" class="btn" id="etaWatchClearBtn">전체 비우기</button>' +
          "</div>" +
        "</div>" +
        (_state.watchMsg ? '<p class="eta-watch-msg">' + esc(_state.watchMsg) + "</p>" : "") +
      "</section>" +
      '<div class="eta-meta-bar">' +
        renderServerTabs(sv, false, "eta-watch-server") +
        '<strong class="eta-meta-total">추적 ' + fmt(entries.length) + "명</strong>" +
        '<span class="eta-meta-sub">' + esc(_state.watchFrom) + " ~ " + esc(_state.watchTo) + " 변동</span>" +
      "</div>" +
      '<section class="eta-card eta-table-card">' +
        '<div class="eta-table-wrap">' +
          '<table class="eta-table" aria-label="성장 추적 표">' +
            "<thead><tr>" +
              sortHead("list", "#", "추가한 순") +
              sortHead("id", "아이디", "아이디 순") +
              "<th>캐릭터</th>" +
              sortHead("level", "에타 레벨", "에타 레벨 순") +
              sortHead("essence", "보유 정수", "보유 정수 순") +
              sortHead("gain", "획득 정수", "레벨업 소모 포함 획득 정수 순") +
              sortHead("rank", "전체 순위", "서버 순위 순") +
              "<th>관리</th>" +
            "</tr></thead>" +
            "<tbody>" + tbody + "</tbody>" +
          "</table>" +
        "</div>" +
      "</section>" +
      '<section class="eta-card eta-manual-card">' +
        '<div class="eta-head-row">' +
          '<div><h3>내 캐릭터 · 클럽원 수동 기록장</h3><p class="eta-meta-sub">랭킹 상위 20위 밖 캐릭터도 날짜별 에타/정수를 로컬에 저장해 추이·돌파까지 남은 정수를 계산합니다.</p></div>' +
        "</div>" +
        '<form id="etaManualForm" class="eta-manual-form">' +
          '<label class="eta-field"><span>날짜</span><input type="date" id="etaManualDate" value="' + esc(todayIso) + '" required /></label>' +
          '<label class="eta-field"><span>아이디</span><input type="text" id="etaManualId" value="' + esc(defaultName) + '" placeholder="캐릭터명" required /></label>' +
          '<label class="eta-field"><span>캐릭터</span><select id="etaManualChar">' + getChars().map(function (c) {
            return '<option value="' + c.code + '"' + (c.code === defaultCharCode ? " selected" : "") + ">" + esc(c.name) + "</option>";
          }).join("") + "</select></label>" +
          '<label class="eta-field"><span>에타 레벨</span><input type="number" id="etaManualLevel" min="1" max="100" value="1" required /></label>' +
          '<label class="eta-field"><span>보유 정수</span><input type="number" id="etaManualEss" min="0" value="0" required /></label>' +
          '<button type="submit" class="btn btn-primary">기록 저장</button>' +
        "</form>" +
        '<div class="eta-table-wrap"><table class="eta-table eta-table-compact"><thead><tr><th>날짜</th><th>아이디</th><th>캐릭터</th><th>에타레벨</th><th>보유 정수</th><th>다음 돌파 목표</th><th>관리</th></tr></thead><tbody>' + manualRowsHtml + "</tbody></table></div>" +
      "</section>"
    );
  }

  /* ---------- Tab 3: Newcomers / Rename / Exit ---------- */
  function renderNewcomersTab() {
    var d = getData();
    var dates = d.dates || [];
    var sv = _state.newServer;
    var dt = _state.newDate;
    var mv = (d.movements && d.movements[sv] && d.movements[sv][dt]) || { prevDate: "", renamed: [], entered: [], left: [] };
    var q = _state.newSearch.trim().toLowerCase();

    var dateOpts = dates.slice().reverse().map(function (x) {
      return '<option value="' + esc(x) + '"' + (x === dt ? " selected" : "") + ">" + esc(x) + "</option>";
    }).join("");

    // Cross-date ID history search result
    var historyHtml = "";
    if (q) {
      var hits = [];
      var svMoves = (d.movements && d.movements[sv]) || {};
      Object.keys(svMoves).sort().reverse().forEach(function (dateKey) {
        var m = svMoves[dateKey];
        (m.renamed || []).forEach(function (r) {
          if (r.oldId.toLowerCase().indexOf(q) >= 0 || r.newId.toLowerCase().indexOf(q) >= 0) {
            hits.push({ date: dateKey, kind: "닉변 추정", text: r.oldId + " → " + r.newId, code: r.code, level: r.level, essence: r.essence });
          }
        });
        (m.entered || []).forEach(function (r) {
          if (r.id.toLowerCase().indexOf(q) >= 0) {
            hits.push({ date: dateKey, kind: "순위 진입", text: r.id, code: r.code, level: r.level, essence: r.essence });
          }
        });
        (m.left || []).forEach(function (r) {
          if (r.id.toLowerCase().indexOf(q) >= 0) {
            hits.push({ date: dateKey, kind: "순위 이탈", text: r.id, code: r.code, level: r.level, essence: r.essence });
          }
        });
      });
      historyHtml =
        '<section class="eta-card eta-move-hit-card">' +
          '<div class="eta-group-head"><h3>“' + esc(_state.newSearch) + '” 전체 기간 이력 검색</h3><strong>' + hits.length + "건</strong></div>" +
          (hits.length
            ? '<div class="eta-table-wrap"><table class="eta-table eta-table-compact"><thead><tr><th>날짜</th><th>구분</th><th>아이디</th><th>캐릭터</th><th>레벨</th><th>정수</th></tr></thead><tbody>' +
                hits.map(function (h) {
                  return '<tr><td>' + esc(h.date) + '</td><td><span class="eta-move-tag">' + esc(h.kind) + '</span></td><td class="eta-userid">' + esc(h.text) + '</td><td class="eta-char-cell">' + charThumbHtml(h.code, "is-xs") + '<span>' + esc(getCharByCode(h.code).name) + '</span></td><td>' + fmt(h.level) + '</td><td>' + fmt(h.essence) + "</td></tr>";
                }).join("") +
              "</tbody></table></div>"
            : '<div class="eta-empty-sm">일치하는 진입·이탈·닉변 이력이 없습니다.</div>') +
        "</section>";
    }

    function renderMoveTable(list, isRename) {
      if (!list || !list.length) {
        return '<div class="eta-empty-sm">해당 날짜에 기록된 항목이 없습니다.</div>';
      }
      return (
        '<div class="eta-table-wrap"><table class="eta-table eta-table-compact"><thead><tr><th>아이디</th><th>캐릭터</th><th>에타레벨</th><th>정수</th></tr></thead><tbody>' +
          list.map(function (item) {
            var idCell = isRename
              ? '<span class="eta-rename"><s>' + esc(item.oldId) + '</s><i aria-hidden="true">→</i><b>' + esc(item.newId) + "</b></span>"
              : esc(item.id);
            return (
              "<tr>" +
                '<td class="eta-userid">' + idCell + "</td>" +
                '<td class="eta-char-cell">' + charThumbHtml(item.code, "is-xs") + "<span>" + esc(getCharByCode(item.code).name) + "</span></td>" +
                "<td>" + fmt(item.level) + "</td>" +
                "<td>" + fmt(item.essence) + "</td>" +
              "</tr>"
            );
          }).join("") +
        "</tbody></table></div>"
      );
    }

    return (
      '<section class="eta-card">' +
        '<div class="eta-head-row"><div><p class="eta-eyebrow">DAILY RANKING DIFF</p><h2>진입 · 이탈 · 닉네임 변경 추정</h2></div></div>' +
        '<div class="eta-controls-grid eta-controls-2">' +
          '<label class="eta-field"><span>기준일</span><select id="etaNewDate">' + dateOpts + "</select></label>" +
          '<label class="eta-field eta-field-search"><span>아이디 전체 기간 검색</span><input type="search" id="etaMoveSearch" value="' + esc(_state.newSearch) + '" placeholder="아이디 입력 (예: 베베꼼, ERD)" autocomplete="off" /></label>' +
        "</div>" +
      "</section>" +
      '<div class="eta-meta-bar">' +
        renderServerTabs(sv, false, "eta-new-server") +
        '<span class="eta-meta-sub">' + esc(mv.prevDate ? (mv.prevDate + " → " + dt + " 변동") : (dt + " 기준 변동 데이터 없음")) + "</span>" +
      "</div>" +
      historyHtml +
      '<div class="eta-move-grid">' +
        '<section class="eta-card eta-move-group is-renamed">' +
          '<div class="eta-group-head"><h3>아이디 변경 추정</h3><strong>' + (mv.renamed || []).length + "명</strong></div>" +
          '<p class="eta-group-hint">동일 캐릭터·유사 레벨/정수 패턴으로 1:1 추정된 항목입니다.</p>' +
          renderMoveTable(mv.renamed, true) +
        "</section>" +
        '<section class="eta-card eta-move-group is-entered">' +
          '<div class="eta-group-head"><h3>순위 진입</h3><strong>' + (mv.entered || []).length + "명</strong></div>" +
          '<p class="eta-group-hint">전날 순위에 없다가 진입한 신규·복귀 캐릭터입니다.</p>' +
          renderMoveTable(mv.entered, false) +
        "</section>" +
        '<section class="eta-card eta-move-group is-left">' +
          '<div class="eta-group-head"><h3>순위 이탈</h3><strong>' + (mv.left || []).length + "명</strong></div>" +
          '<p class="eta-group-hint">전날 순위에 있다가 이탈한 캐릭터입니다.</p>' +
          renderMoveTable(mv.left, false) +
        "</section>" +
      "</div>"
    );
  }

  /* ---------- Tab 4: Population Statistics ---------- */
  function buildSparkSvg(values, color) {
    if (!values.length) return '<svg class="eta-spark" viewBox="0 0 120 32" preserveAspectRatio="none"></svg>';
    var minV = Math.min.apply(null, values);
    var maxV = Math.max.apply(null, values);
    var span = maxV - minV;
    var pts = values.map(function (v, idx) {
      var x = values.length === 1 ? 60 : (idx / (values.length - 1)) * 120;
      var y = span === 0 ? 16 : (29 - ((v - minV) / span) * 26);
      return [x.toFixed(1), y.toFixed(1)];
    });
    if (pts.length === 1) {
      pts = [["0.0", pts[0][1]], ["120.0", pts[0][1]]];
    }
    var lineD = pts.map(function (p, idx) { return (idx === 0 ? "M" : "L") + p[0] + " " + p[1]; }).join(" ");
    var areaD = lineD + " L120.0 32 L0.0 32 Z";
    return (
      '<svg class="eta-spark" viewBox="0 0 120 32" preserveAspectRatio="none" aria-hidden="true">' +
        '<path class="eta-spark-area" d="' + areaD + '" fill="' + esc(color) + '"></path>' +
        '<path class="eta-spark-line" d="' + lineD + '" stroke="' + esc(color) + '"></path>' +
      "</svg>"
    );
  }

  function renderPopulationTab() {
    var d = getData();
    var sv = _state.popServer;
    var dates = getPopDatesInRange(_state.popFrom, _state.popTo);
    var chars = getChars();
    var bands = d.levelBands || LEVEL_BANDS_DEFAULT;
    var anyBandEst = false;

    var seriesList = chars.map(function (ch) {
      var rawVals = dates.map(function (dt) {
        var pt = getPopPointForChar(sv, dt, ch.code, _state.popBands);
        if (pt.bandEstimated) anyBandEst = true;
        return pt.value;
      });
      var startVal = rawVals.length ? rawVals[0] : 0;
      var endVal = rawVals.length ? rawVals[rawVals.length - 1] : 0;
      var diff = endVal - startVal;
      var rate = startVal > 0 ? (diff / startVal) * 100 : 0;
      var plotVals = _state.popMode === "delta"
        ? rawVals.map(function (v) { return v - startVal; })
        : rawVals;
      return {
        ch: ch,
        rawVals: rawVals,
        plotVals: plotVals,
        startVal: startVal,
        endVal: endVal,
        diff: diff,
        rate: rate,
        visible: Boolean(_state.popVisible && _state.popVisible[ch.code])
      };
    });

    seriesList.sort(function (a, b) { return b.endVal - a.endVal; });

    var totalEnd = 0;
    var totalStart = 0;
    seriesList.forEach(function (s) { totalEnd += s.endVal; totalStart += s.startVal; });
    var totalDiff = totalEnd - totalStart;
    var lapRange = sumLapisInRange(sv, _state.popFrom, _state.popTo);

    // SVG Multi-line chart
    var visibleSeries = seriesList.filter(function (s) { return s.visible; });
    var svgW = 1200, svgH = 340, padL = 56, padR = 86, padT = 18, padB = 34;
    var plotW = svgW - padL - padR;
    var plotH = svgH - padT - padB;
    var allPlotVals = [];
    visibleSeries.forEach(function (s) {
      s.plotVals.forEach(function (v) { allPlotVals.push(v); });
    });

    var chartHtml;
    if (!dates.length || !visibleSeries.length) {
      chartHtml = '<div class="eta-empty"><strong>표시할 데이터가 없습니다.</strong><span>기간을 조정하거나 아래 캐릭터 카드를 선택해 주세요.</span></div>';
    } else {
      var minY = _state.popMode === "delta" ? Math.min(0, Math.min.apply(null, allPlotVals)) : 0;
      var maxY = _state.popMode === "delta" ? Math.max(1, Math.max.apply(null, allPlotVals)) : Math.max(10, Math.ceil(Math.max.apply(null, allPlotVals) * 1.06));
      if (minY === maxY) maxY = minY + 1;
      var yRange = maxY - minY;
      var toX = function (i) { return dates.length <= 1 ? (padL + plotW / 2) : (padL + (i / (dates.length - 1)) * plotW); };
      var toY = function (v) { return padT + plotH - ((v - minY) / yRange) * plotH; };

      var grids = [];
      for (var gi = 0; gi <= 4; gi++) {
        var gv = minY + (yRange * gi) / 4;
        var gy = toY(gv).toFixed(1);
        grids.push('<line class="eta-pop-grid" x1="' + padL + '" y1="' + gy + '" x2="' + (svgW - padR) + '" y2="' + gy + '"></line>');
        grids.push('<text class="eta-pop-axis" x="' + (padL - 8) + '" y="' + (parseFloat(gy) + 4) + '" text-anchor="end">' + fmt(Math.round(gv)) + "</text>");
      }

      var xLabels = [];
      var labelIndices = dates.length <= 2 ? dates.map(function (_, i) { return i; }) : [0, Math.floor(dates.length / 2), dates.length - 1];
      labelIndices.forEach(function (idx) {
        var anchor = idx === 0 ? "start" : (idx === dates.length - 1 ? "end" : "middle");
        xLabels.push('<text class="eta-pop-axis" x="' + toX(idx).toFixed(1) + '" y="' + (svgH - 10) + '" text-anchor="' + anchor + '">' + esc(dates[idx].slice(5)) + "</text>");
      });

      var lines = visibleSeries.map(function (s) {
        var dStr = s.plotVals.map(function (v, i) {
          return (i === 0 ? "M" : "L") + toX(i).toFixed(1) + " " + toY(v).toFixed(1);
        }).join(" ");
        return '<path class="eta-pop-line" d="' + dStr + '" stroke="' + esc(s.ch.color) + '" data-pop-line="' + s.ch.code + '"></path>';
      }).join("");

      // End labels (top 10 spaced to avoid heavy collision)
      var endLabels = visibleSeries.slice(0, 12).map(function (s) {
        var lastY = toY(s.plotVals[s.plotVals.length - 1]).toFixed(1);
        return '<text class="eta-pop-end-lbl" x="' + (svgW - padR + 6) + '" y="' + (parseFloat(lastY) + 4) + '" fill="' + esc(s.ch.color) + '">' + esc(s.ch.name) + "</text>";
      }).join("");

      chartHtml =
        '<div class="eta-pop-chart" id="etaPopChart">' +
          '<svg class="eta-pop-svg" viewBox="0 0 ' + svgW + " " + svgH + '" role="img" aria-label="캐릭터별 에타 인원 추이">' +
            grids.join("") + xLabels.join("") + lines + endLabels +
            '<line class="eta-pop-cursor" id="etaPopCursor" x1="0" y1="' + padT + '" x2="0" y2="' + (padT + plotH) + '" hidden></line>' +
            '<rect class="eta-pop-hit" id="etaPopHit" x="' + padL + '" y="' + padT + '" width="' + plotW + '" height="' + plotH + '" fill="transparent"></rect>' +
          "</svg>" +
          '<div class="eta-pop-tooltip" id="etaPopTooltip" hidden></div>' +
        "</div>";
    }

    var cardsHtml = seriesList.map(function (s) {
      var share = totalEnd > 0 ? ((s.endVal / totalEnd) * 100).toFixed(1) + "%" : "0%";
      var diffCls = s.diff > 0 ? "is-up" : (s.diff < 0 ? "is-down" : "");
      var diffTxt = s.diff > 0 ? ("+" + fmt(s.diff) + "명") : (s.diff < 0 ? (fmt(s.diff) + "명") : "변화 없음");
      var rateTxt = s.diff !== 0 ? ((s.rate > 0 ? "+" : "") + s.rate.toFixed(1) + "%") : "";
      return (
        '<button type="button" class="eta-pop-card' + (s.visible ? " is-active" : "") + '" data-eta-pop-toggle="' + s.ch.code + '" aria-pressed="' + String(s.visible) + '">' +
          '<span class="eta-pop-card-head">' +
            '<span class="eta-swatch" style="background:' + esc(s.ch.color) + '"></span>' +
            charThumbHtml(s.ch.code, "is-xs") +
            '<span class="eta-pop-name">' + esc(s.ch.name) + "</span>" +
            '<strong class="eta-pop-val">' + fmt(s.endVal) + "</strong>" +
          "</span>" +
          buildSparkSvg(s.plotVals, s.ch.color) +
          '<span class="eta-pop-card-foot">' +
            '<span class="eta-pop-diff ' + diffCls + '">' + esc(diffTxt) + "</span>" +
            '<span class="eta-pop-share">' + esc(rateTxt ? (rateTxt + " · ") : "") + esc(share) + "</span>" +
          "</span>" +
        "</button>"
      );
    }).join("");

    var allBandsOn = _state.popBands.every(Boolean);

    return (
      '<section class="eta-card">' +
        '<div class="eta-head-row"><div><p class="eta-eyebrow">POPULATION &amp; META ANALYTICS</p><h2>인구 통계 (19캐릭터)</h2></div></div>' +
        renderRangeControls(_state.popRange, _state.popFrom, _state.popTo, "etaPop") +
        '<div class="eta-filter-strip">' +
          '<span class="eta-strip-label">에타 구간</span>' +
          '<div class="eta-range-btns">' +
            bands.map(function (b, idx) {
              var on = Boolean(_state.popBands[idx]);
              return '<button type="button" class="eta-range-btn' + (on ? " is-active" : "") + '" data-eta-pop-band="' + idx + '" aria-pressed="' + String(on) + '">' + esc(b.label) + "</button>";
            }).join("") +
          "</div>" +
          '<span class="eta-strip-label" style="margin-left:8px;">세로 기준</span>' +
          '<div class="eta-range-btns">' +
            '<button type="button" class="eta-range-btn' + (_state.popMode === "count" ? " is-active" : "") + '" data-eta-pop-mode="count">인원</button>' +
            '<button type="button" class="eta-range-btn' + (_state.popMode === "delta" ? " is-active" : "") + '" data-eta-pop-mode="delta">증감</button>' +
          "</div>" +
        "</div>" +
        (anyBandEst && !allBandsOn ? '<p class="eta-note-warn">※ 현재 시드 스냅샷의 레벨 구간별 인원은 추정 비율로 분할되어 있습니다. GitHub Actions 전체 수집 완료 후 실측치로 자동 전환됩니다.</p>' : "") +
      "</section>" +
      '<div class="eta-meta-bar">' +
        renderServerTabs(sv, true, "eta-pop-server") +
        '<strong class="eta-meta-total">총 ' + fmt(totalEnd) + "명 " + (totalDiff !== 0 ? ('<em class="eta-pop-diff ' + (totalDiff > 0 ? "is-up" : "is-down") + '">' + (totalDiff > 0 ? "+" : "") + fmt(totalDiff) + "명</em>") : "") + "</strong>" +
        '<span class="eta-meta-sub">' + esc(_state.popFrom) + " ~ " + esc(_state.popTo) + "</span>" +
        '<span class="eta-lapis-pill"><img src="' + ICON_LAPIS + '" alt="" class="eta-mat-icon" />라피스 <b>' + fmt(lapRange.lapis) + '개</b> · <img src="' + ICON_RING + '" alt="" class="eta-mat-icon" />설계자의 반지 <b>' + fmt(lapRange.ring) + "개</b></span>" +
      "</div>" +
      '<section class="eta-card">' + chartHtml + "</section>" +
      '<section class="eta-card">' +
        '<div class="eta-head-row">' +
          "<h3>캐릭터별 인원 (클릭하여 차트 표시 토글)</h3>" +
          '<div class="eta-head-actions">' +
            '<button type="button" class="btn btn-sm" id="etaPopAllBtn">전체 선택</button>' +
            '<button type="button" class="btn btn-sm" id="etaPopNoneBtn">전체 해제</button>' +
          "</div>" +
        "</div>" +
        '<div class="eta-pop-grid">' + cardsHtml + "</div>" +
      "</section>"
    );
  }

  /* ---------- Tab 5: Breakthrough ---------- */
  function renderBreakthroughTab() {
    var sv = _state.brkServer;
    var allEntries = getBreakthroughsInRange(sv, _state.brkFrom, _state.brkTo);
    var q = _state.brkSearch.trim().toLowerCase();

    // Milestone counts (before level/code filter so buttons show accurate totals)
    var lvTargets = [21, 41, 61, 81, 91];
    var lvCounts = { all: 0, 21: 0, 41: 0, 61: 0, 81: 0, 91: 0 };
    var charCounts = {};
    allEntries.forEach(function (e) {
      lvCounts.all++;
      (e.levels || []).forEach(function (lv) {
        if (lvCounts.hasOwnProperty(lv)) lvCounts[lv]++;
      });
      charCounts[e.code] = (charCounts[e.code] || 0) + 1;
    });

    var filtered = allEntries.filter(function (e) {
      if (_state.brkLevel !== "all") {
        var target = parseInt(_state.brkLevel, 10);
        if ((e.levels || []).indexOf(target) < 0) return false;
      }
      if (_state.brkCode !== "all" && String(e.code) !== String(_state.brkCode)) return false;
      if (q && e.id.toLowerCase().indexOf(q) < 0) return false;
      return true;
    });

    // Group by character code & merge same user across multiple dates in range
    var groupsMap = {};
    var sumLapis = 0;
    var sumRing = 0;
    filtered.forEach(function (e) {
      sumLapis += Number(e.lapis || 0);
      sumRing += Number(e.ring || 0);
      if (!groupsMap[e.code]) groupsMap[e.code] = {};
      var ukey = e.id + "|" + e.server;
      if (!groupsMap[e.code][ukey]) {
        groupsMap[e.code][ukey] = { id: e.id, server: e.server, datesByLv: {}, lapis: 0, ring: 0 };
      }
      var rec = groupsMap[e.code][ukey];
      (e.levels || []).forEach(function (lv) { rec.datesByLv[lv] = e.date; });
      rec.lapis += Number(e.lapis || 0);
      rec.ring += Number(e.ring || 0);
    });

    var groupCodes = Object.keys(groupsMap).map(Number).sort(function (a, b) { return a - b; });
    var uniqueUsers = 0;
    var sectionsHtml = groupCodes.map(function (code) {
      var ch = getCharByCode(code);
      var rows = Object.keys(groupsMap[code]).map(function (k) { return groupsMap[code][k]; });
      rows.sort(function (a, b) {
        var am = Math.max.apply(null, Object.keys(a.datesByLv).map(Number));
        var bm = Math.max.apply(null, Object.keys(b.datesByLv).map(Number));
        return (bm - am) || a.id.localeCompare(b.id);
      });
      uniqueUsers += rows.length;
      var gLapis = rows.reduce(function (s, r) { return s + r.lapis; }, 0);
      var gRing = rows.reduce(function (s, r) { return s + r.ring; }, 0);
      return (
        '<section class="eta-card eta-brk-section" id="etaBrkSec_' + code + '">' +
          '<div class="eta-group-head">' +
            '<div class="eta-char-cell">' + charThumbHtml(code) + "<h3>" + esc(ch.name) + "</h3></div>" +
            '<strong>' + rows.length + "명 · 라피스 " + fmt(gLapis) + "개" + (gRing ? (" · 반지 " + fmt(gRing) + "개") : "") + "</strong>" +
          "</div>" +
          '<div class="eta-table-wrap"><table class="eta-table eta-brk-table">' +
            "<thead><tr><th>아이디</th><th>21</th><th>41</th><th>61</th><th>81</th><th>91</th><th>라피스</th></tr></thead>" +
            "<tbody>" +
              rows.map(function (r) {
                return (
                  "<tr>" +
                    '<td class="eta-userid">' + esc(r.id) + (sv === "통합" ? (' <em class="eta-new-tag is-muted">' + esc(r.server) + "</em>") : "") + "</td>" +
                    lvTargets.map(function (lv) {
                      var dt = r.datesByLv[lv];
                      return '<td class="eta-brk-lv">' + (dt ? ('<span class="eta-brk-day" title="' + esc(dt) + '">' + esc(dt.slice(5)) + "</span>") : '<span class="eta-brk-none">·</span>') + "</td>";
                    }).join("") +
                    '<td class="eta-brk-cost"><b>' + fmt(r.lapis) + "</b>" + (r.ring ? (' <span class="eta-ring-tag">+' + fmt(r.ring) + "반지</span>") : "") + "</td>" +
                  "</tr>"
                );
              }).join("") +
            "</tbody>" +
          "</table></div>" +
        "</section>"
      );
    }).join("");

    if (!sectionsHtml) {
      sectionsHtml = '<section class="eta-card"><div class="eta-empty"><strong>선택한 조건의 돌파 기록이 없습니다.</strong><span>기간·구간·캐릭터 필터를 조정해 보세요.</span></div></section>';
    }

    var lvButtons = ['<button type="button" class="eta-range-btn' + (_state.brkLevel === "all" ? " is-active" : "") + '" data-eta-brk-lv="all">전체 <small>' + lvCounts.all + "</small></button>"]
      .concat(lvTargets.map(function (lv) {
        var cnt = lvCounts[lv] || 0;
        return '<button type="button" class="eta-range-btn' + (String(_state.brkLevel) === String(lv) ? " is-active" : "") + '" data-eta-brk-lv="' + lv + '"' + (cnt === 0 ? " disabled" : "") + ">" + lv + " <small>" + cnt + "</small></button>";
      })).join("");

    var charButtons = ['<button type="button" class="eta-char-chip' + (_state.brkCode === "all" ? " is-active" : "") + '" data-eta-brk-code="all">전체</button>']
      .concat(getChars().map(function (ch) {
        var cnt = charCounts[ch.code] || 0;
        return '<button type="button" class="eta-char-chip' + (String(_state.brkCode) === String(ch.code) ? " is-active" : "") + '" data-eta-brk-code="' + ch.code + '"' + (cnt === 0 ? " disabled" : "") + ">" +
          charThumbHtml(ch.code, "is-xs") + "<span>" + esc(ch.name) + "</span><small>" + cnt + "</small></button>";
      })).join("");

    var jumpBar = groupCodes.length > 1
      ? ('<div class="eta-jump-bar">' +
          groupCodes.map(function (code) {
            return '<button type="button" class="eta-char-chip" data-eta-brk-jump="etaBrkSec_' + code + '">' + charThumbHtml(code, "is-xs") + "<span>" + esc(getCharByCode(code).name) + "</span></button>";
          }).join("") +
        "</div>")
      : "";

    return (
      '<section class="eta-card">' +
        '<div class="eta-head-row"><div><p class="eta-eyebrow">LAPIS &amp; ARCHITECT RING LOG</p><h2>에타 돌파 기록</h2></div></div>' +
        renderRangeControls(_state.brkRange, _state.brkFrom, _state.brkTo, "etaBrk") +
        '<div class="eta-filter-strip">' +
          '<span class="eta-strip-label">구간</span><div class="eta-range-btns">' + lvButtons + "</div>" +
          '<label class="eta-field eta-field-inline"><span>검색</span><input type="search" id="etaBrkSearch" value="' + esc(_state.brkSearch) + '" placeholder="아이디 입력" autocomplete="off" /></label>' +
        "</div>" +
        '<div class="eta-char-chip-strip">' + charButtons + "</div>" +
      "</section>" +
      '<div class="eta-meta-bar">' +
        renderServerTabs(sv, true, "eta-brk-server") +
        '<strong class="eta-meta-total">' + fmt(uniqueUsers) + "명</strong>" +
        '<span class="eta-meta-sub">' + esc(_state.brkFrom) + " ~ " + esc(_state.brkTo) + "</span>" +
        '<span class="eta-lapis-pill"><img src="' + ICON_LAPIS + '" alt="" class="eta-mat-icon" />라피스 <b>' + fmt(sumLapis) + '개</b> · <img src="' + ICON_RING + '" alt="" class="eta-mat-icon" />설계자의 반지 <b>' + fmt(sumRing) + "개</b></span>" +
      "</div>" +
      jumpBar +
      '<div class="eta-brk-body">' + sectionsHtml + "</div>"
    );
  }

  /* ---------- User History Modal ---------- */
  function renderUserModal() {
    var uid = _state.modalUser;
    if (!uid) return "";
    var sv = _state.server;
    var d = getData();
    var dates = (d.dates || []).slice().sort();
    var history = [];
    dates.forEach(function (dt) {
      var rows = getServerRows(sv, dt);
      var hit = rows.find(function (r) { return r.id === uid; });
      if (hit) history.push(Object.assign({ date: dt }, hit));
    });
    var latest = history.length ? history[history.length - 1] : null;
    var nextM = latest ? nextMilestoneInfo(latest.level, latest.essence) : null;
    var watched = isWatched(sv, uid);

    var histRows = history.slice().reverse().map(function (h, idx, arr) {
      var prev = arr[idx + 1];
      var gain = prev ? computeGainedEssence(prev.level, prev.essence, h.level, h.essence) : h.gain || 0;
      return (
        "<tr>" +
          "<td>" + esc(h.date) + "</td>" +
          "<td>" + fmt(h.rank) + "위</td>" +
          "<td><b>Lv." + fmt(h.level) + "</b></td>" +
          "<td>" + fmt(h.essence) + "</td>" +
          '<td class="eta-gain">' + fmt(gain) + "</td>" +
        "</tr>"
      );
    }).join("");

    return (
      '<div class="modal-backdrop open eta-modal-backdrop" id="etaUserModal" role="dialog" aria-modal="true">' +
        '<div class="modal-dialog modal-lg eta-modal-dialog">' +
          '<div class="modal-header">' +
            '<div class="eta-char-cell">' +
              (latest ? charThumbHtml(latest.code) : "") +
              '<h3>' + esc(uid) + ' <span class="eta-meta-sub">(' + esc(sv) + ")</span></h3>" +
            "</div>" +
            '<div class="eta-head-actions">' +
              '<button type="button" class="btn btn-sm ' + (watched ? "" : "btn-primary") + '" data-eta-modal-watch="' + esc(uid) + '">' + (watched ? "★ 추적 중 (해제)" : "☆ 성장 추적 추가") + "</button>" +
              '<button type="button" class="btn btn-sm" id="etaCloseUserModal">닫기</button>' +
            "</div>" +
          "</div>" +
          '<div class="modal-body">' +
            (latest
              ? ('<div class="eta-user-kpis">' +
                  '<div class="eta-user-kpi"><span>현재 순위</span><strong>' + fmt(latest.rank) + "위</strong></div>" +
                  '<div class="eta-user-kpi"><span>에타 레벨</span><strong>Lv.' + fmt(latest.level) + "</strong></div>" +
                  '<div class="eta-user-kpi"><span>보유 정수</span><strong>' + fmt(latest.essence) + "</strong></div>" +
                  '<div class="eta-user-kpi"><span>다음 돌파</span><strong>' + (nextM ? ("Lv." + nextM.lv + " (정수 " + fmt(nextM.remainingEssence) + ")") : "만렙 달성") + "</strong></div>" +
                "</div>" +
                (nextM
                  ? '<p class="eta-meta-sub" style="margin:8px 0 12px;"><img src="' + ICON_ESSENCE + '" alt="" class="eta-mat-icon" /> 다음 돌파 필요 정수 <b>' + fmt(nextM.remainingEssence) + "개</b>" + (nextM.lapis ? (" · 라피스 <b>" + nextM.lapis + "개</b>") : "") + (nextM.ring ? (" · 설계자의 반지 <b>" + nextM.ring + "개</b>") : "") + "</p>"
                  : ""))
              : '<p class="eta-empty-sm">상세 이력이 없습니다.</p>') +
            '<div class="eta-table-wrap"><table class="eta-table eta-table-compact"><thead><tr><th>날짜</th><th>순위</th><th>레벨</th><th>보유 정수</th><th>획득 정수</th></tr></thead><tbody>' + histRows + "</tbody></table></div>" +
          "</div>" +
        "</div>" +
      "</div>"
    );
  }

  function render() {
    initDatesIfNeeded();
    renderSubTabs();
    var ws = $("etaWorkspace");
    if (!ws) return;
    var tab = _state.activeSubTab;
    var body = "";
    if (tab === "ranking") body = renderRankingTab();
    else if (tab === "watch") body = renderWatchTab();
    else if (tab === "newcomers") body = renderNewcomersTab();
    else if (tab === "population") body = renderPopulationTab();
    else if (tab === "breakthrough") body = renderBreakthroughTab();
    ws.innerHTML = body + renderUserModal();
    bindPopHover();
  }

  function bindPopHover() {
    var hit = $("etaPopHit");
    var cursor = $("etaPopCursor");
    var tip = $("etaPopTooltip");
    if (!hit || !cursor || !tip || _state.activeSubTab !== "population") return;

    var dates = getPopDatesInRange(_state.popFrom, _state.popTo);
    if (!dates.length) return;
    var chars = getChars().filter(function (ch) { return _state.popVisible && _state.popVisible[ch.code]; });
    var padL = 56, plotW = 1200 - 56 - 86;

    hit.addEventListener("mousemove", function (e) {
      var rect = hit.getBoundingClientRect();
      var relX = (e.clientX - rect.left) / Math.max(1, rect.width);
      var idx = Math.max(0, Math.min(dates.length - 1, Math.round(relX * (dates.length - 1))));
      var svgX = dates.length <= 1 ? (padL + plotW / 2) : (padL + (idx / (dates.length - 1)) * plotW);
      cursor.setAttribute("x1", svgX.toFixed(1));
      cursor.setAttribute("x2", svgX.toFixed(1));
      cursor.removeAttribute("hidden");

      var dt = dates[idx];
      var rows = chars.map(function (ch) {
        return { ch: ch, v: getPopPointForChar(_state.popServer, dt, ch.code, _state.popBands).value };
      }).sort(function (a, b) { return b.v - a.v; }).slice(0, 6);

      tip.innerHTML =
        '<div class="eta-tip-date">' + esc(dt) + " (" + esc(_state.popServer) + ")</div>" +
        rows.map(function (r) {
          return '<div class="eta-tip-row"><span class="eta-swatch" style="background:' + esc(r.ch.color) + '"></span><span>' + esc(r.ch.name) + "</span><b>" + fmt(r.v) + "명</b></div>";
        }).join("");
      tip.removeAttribute("hidden");
      var leftPct = Math.min(72, Math.max(6, relX * 100 + 2));
      tip.style.left = leftPct + "%";
    });

    hit.addEventListener("mouseleave", function () {
      cursor.setAttribute("hidden", "");
      tip.setAttribute("hidden", "");
    });
  }

  /* ==========================================================================
   * Events
   * ========================================================================== */

  function bindTabs() {
    if (_tabsBound) return;
    var nav = $("etaSubTabs");
    if (!nav) return;
    _tabsBound = true;
    nav.addEventListener("click", function (e) {
      var sc = e.target.closest("[data-eta-shortcut]");
      if (sc) {
        var kind = sc.dataset.etaShortcut;
        if (kind === "info") _cbs.onOpenInfoEta();
        else if (kind === "calc") _cbs.onOpenCalcEta();
        return;
      }
      var btn = e.target.closest("[data-eta-subtab]");
      if (btn) {
        setActiveSubTab(btn.dataset.etaSubtab);
      }
    });
  }

  function bindWorkspace() {
    if (_wsBound) return;
    var ws = $("etaWorkspace");
    if (!ws) return;
    _wsBound = true;

    ws.addEventListener("click", function (e) {
      // User modal close / backdrop
      if (e.target.id === "etaUserModal" || e.target.closest("#etaCloseUserModal")) {
        _state.modalUser = null;
        render();
        return;
      }
      var mw = e.target.closest("[data-eta-modal-watch]");
      if (mw) {
        var addedM = toggleWatch(_state.server, mw.dataset.etaModalWatch);
        _cbs.onToast(addedM ? "성장 추적 목록에 추가했습니다." : "성장 추적 목록에서 제거했습니다.", "success");
        render();
        return;
      }

      // Ranking controls
      var rSv = e.target.closest("[data-eta-rank-server]");
      if (rSv) { _state.server = rSv.dataset.etaRankServer; _state.page = 1; render(); return; }
      var cBtn = e.target.closest("[data-eta-char]");
      if (cBtn) { _state.charFilter = cBtn.dataset.etaChar; _state.page = 1; render(); return; }
      var pgBtn = e.target.closest("[data-eta-page]");
      if (pgBtn && !pgBtn.disabled) { _state.page = Math.max(1, parseInt(pgBtn.dataset.etaPage, 10) || 1); render(); return; }
      var twBtn = e.target.closest("[data-eta-toggle-watch]");
      if (twBtn) {
        e.stopPropagation();
        var uid = twBtn.dataset.etaToggleWatch;
        var added = toggleWatch(_state.server, uid);
        _cbs.onToast((added ? "성장 추적 추가: " : "성장 추적 해제: ") + uid, "success");
        render();
        return;
      }
      if (e.target.closest("#etaImportBtn")) {
        var inp = $("etaImportInput");
        if (inp) inp.click();
        return;
      }
      if (e.target.closest("#etaResetCustomBtn")) {
        safeStorageSet(CUSTOM_SNAP_KEY, {});
        rebuildMergedData();
        initDatesIfNeeded();
        render();
        _cbs.onToast("사용자 스냅샷을 초기화하고 기본 시드로 복귀했습니다.", "success");
        return;
      }
      var uRow = e.target.closest("[data-eta-user-row]");
      if (uRow) {
        _state.modalUser = uRow.dataset.etaUserRow;
        render();
        return;
      }

      // Watch controls
      var wSv = e.target.closest("[data-eta-watch-server]");
      if (wSv) { _state.watchServer = wSv.dataset.etaWatchServer; render(); return; }
      var wRng = e.target.closest("[data-etawatch-range]");
      if (wRng) { _state.watchRange = wRng.dataset.etawatchRange; applyRangePreset(_state.watchRange, "watchFrom", "watchTo"); render(); return; }
      var wSort = e.target.closest("[data-eta-watch-sort]");
      if (wSort) {
        var sk = wSort.dataset.etaWatchSort;
        if (_state.watchSort === sk) _state.watchDir = _state.watchDir === "desc" ? "asc" : "desc";
        else { _state.watchSort = sk; _state.watchDir = (sk === "id" || sk === "rank") ? "asc" : "desc"; }
        render();
        return;
      }
      var wDel = e.target.closest("[data-eta-watch-del]");
      if (wDel) {
        var wObj = loadWatch();
        wObj[_state.watchServer] = (wObj[_state.watchServer] || []).filter(function (x) { return x !== wDel.dataset.etaWatchDel; });
        saveWatch(wObj);
        render();
        return;
      }
      if (e.target.closest("#etaWatchAddBtn")) {
        var one = ($("etaWatchOne") && $("etaWatchOne").value) || "";
        var paste = ($("etaWatchPaste") && $("etaWatchPaste").value) || "";
        var ids = parseMultiIds(one + "\n" + paste);
        if (!ids.length) {
          _state.watchMsg = "추가할 아이디를 입력해 주세요.";
          render();
          return;
        }
        var nAdded = addWatchIds(_state.watchServer, ids);
        _state.watchMsg = nAdded + "명 추가 완료 (중복 제외, 총 " + (loadWatch()[_state.watchServer] || []).length + "명 추적 중)";
        render();
        return;
      }
      if (e.target.closest("#etaWatchAddMeBtn")) {
        var prof = global.TWState && global.TWState.getActiveProfile ? global.TWState.getActiveProfile() : null;
        if (!prof || !prof.name) {
          _cbs.onToast("활성 캐릭터 이름을 찾을 수 없습니다.", "warn");
          return;
        }
        var addedMe = addWatchIds(_state.watchServer, [prof.name]);
        _state.watchMsg = addedMe ? ("내 캐릭터 '" + prof.name + "' 추가 완료") : ("'" + prof.name + "' 은(는) 이미 추적 중입니다.");
        render();
        return;
      }
      if (e.target.closest("#etaWatchClearBtn")) {
        var wClr = loadWatch();
        wClr[_state.watchServer] = [];
        saveWatch(wClr);
        _state.watchMsg = "추적 목록을 비웠습니다.";
        render();
        return;
      }
      if (e.target.closest("#etaWatchCsvBtn")) {
        var csv = buildWatchCsv(_state.watchServer, _state.watchFrom, _state.watchTo);
        var blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
        var url = URL.createObjectURL(blob);
        var a = document.createElement("a");
        a.href = url;
        a.download = "eta_watch_" + _state.watchServer + "_" + _state.watchFrom + "_" + _state.watchTo + ".csv";
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        _cbs.onToast("성장 추적 CSV를 내려받았습니다.", "success");
        return;
      }
      var mDel = e.target.closest("[data-eta-manual-del]");
      if (mDel) {
        var parts = mDel.dataset.etaManualDel.split("|");
        var logs = loadManualLogs().filter(function (m) {
          return !(m.date === parts[0] && m.id === parts[1] && m.server === parts[2]);
        });
        saveManualLogs(logs);
        render();
        return;
      }

      // Newcomers controls
      var nSv = e.target.closest("[data-eta-new-server]");
      if (nSv) { _state.newServer = nSv.dataset.etaNewServer; render(); return; }

      // Population controls
      var pSv = e.target.closest("[data-eta-pop-server]");
      if (pSv) { _state.popServer = pSv.dataset.etaPopServer; render(); return; }
      var pRng = e.target.closest("[data-etapop-range]");
      if (pRng) { _state.popRange = pRng.dataset.etapopRange; applyRangePreset(_state.popRange, "popFrom", "popTo"); render(); return; }
      var pBand = e.target.closest("[data-eta-pop-band]");
      if (pBand) {
        var bi = parseInt(pBand.dataset.etaPopBand, 10);
        var nextB = _state.popBands.slice();
        nextB[bi] = !nextB[bi];
        if (!nextB.some(Boolean)) return; // keep at least 1 band active
        _state.popBands = nextB;
        render();
        return;
      }
      var pMode = e.target.closest("[data-eta-pop-mode]");
      if (pMode) { _state.popMode = pMode.dataset.etaPopMode; render(); return; }
      var pCard = e.target.closest("[data-eta-pop-toggle]");
      if (pCard) {
        var pCode = parseInt(pCard.dataset.etaPopToggle, 10);
        _state.popVisible[pCode] = !_state.popVisible[pCode];
        render();
        return;
      }
      if (e.target.closest("#etaPopAllBtn")) {
        getChars().forEach(function (ch) { _state.popVisible[ch.code] = true; });
        render();
        return;
      }
      if (e.target.closest("#etaPopNoneBtn")) {
        getChars().forEach(function (ch) { _state.popVisible[ch.code] = false; });
        render();
        return;
      }

      // Breakthrough controls
      var bSv = e.target.closest("[data-eta-brk-server]");
      if (bSv) { _state.brkServer = bSv.dataset.etaBrkServer; render(); return; }
      var bRng = e.target.closest("[data-etabrk-range]");
      if (bRng) { _state.brkRange = bRng.dataset.etabrkRange; applyRangePreset(_state.brkRange, "brkFrom", "brkTo"); render(); return; }
      var bLv = e.target.closest("[data-eta-brk-lv]");
      if (bLv && !bLv.disabled) { _state.brkLevel = bLv.dataset.etaBrkLv; render(); return; }
      var bCode = e.target.closest("[data-eta-brk-code]");
      if (bCode && !bCode.disabled) { _state.brkCode = bCode.dataset.etaBrkCode; render(); return; }
      var bJump = e.target.closest("[data-eta-brk-jump]");
      if (bJump) {
        var sec = document.getElementById(bJump.dataset.etaBrkJump);
        if (sec && sec.scrollIntoView) sec.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    });

    ws.addEventListener("change", function (e) {
      var id = e.target.id;
      if (id === "etaImportInput") {
        var f = e.target.files && e.target.files[0];
        e.target.value = "";
        handleSnapshotImportFile(f);
      } else if (id === "etaRankDate") { _state.date = e.target.value; _state.page = 1; render(); }
      else if (id === "etaRankCompare") { _state.compareDate = e.target.value; render(); }
      else if (id === "etaRankChar") { _state.charFilter = e.target.value; _state.page = 1; render(); }
      else if (id === "etaRankBand") { _state.bandFilter = e.target.value; _state.page = 1; render(); }
      else if (id === "etaNewDate") { _state.newDate = e.target.value; render(); }
      else if (id === "etaWatchFromInput") { _state.watchFrom = e.target.value; _state.watchRange = "custom"; render(); }
      else if (id === "etaWatchToInput") { _state.watchTo = e.target.value; _state.watchRange = "custom"; render(); }
      else if (id === "etaPopFromInput") { _state.popFrom = e.target.value; _state.popRange = "custom"; render(); }
      else if (id === "etaPopToInput") { _state.popTo = e.target.value; _state.popRange = "custom"; render(); }
      else if (id === "etaBrkFromInput") { _state.brkFrom = e.target.value; _state.brkRange = "custom"; render(); }
      else if (id === "etaBrkToInput") { _state.brkTo = e.target.value; _state.brkRange = "custom"; render(); }
    });

    ws.addEventListener("input", function (e) {
      var id = e.target.id;
      var pos = e.target.selectionStart;
      if (id === "etaRankSearch") {
        _state.search = e.target.value;
        _state.page = 1;
        render();
        var n1 = $("etaRankSearch");
        if (n1) { n1.focus(); try { n1.setSelectionRange(pos, pos); } catch (_) {} }
      } else if (id === "etaMoveSearch") {
        _state.newSearch = e.target.value;
        render();
        var n2 = $("etaMoveSearch");
        if (n2) { n2.focus(); try { n2.setSelectionRange(pos, pos); } catch (_) {} }
      } else if (id === "etaBrkSearch") {
        _state.brkSearch = e.target.value;
        render();
        var n3 = $("etaBrkSearch");
        if (n3) { n3.focus(); try { n3.setSelectionRange(pos, pos); } catch (_) {} }
      }
    });

    ws.addEventListener("submit", function (e) {
      if (e.target.id !== "etaManualForm") return;
      e.preventDefault();
      var date = ($("etaManualDate") && $("etaManualDate").value) || "";
      var uid = (($("etaManualId") && $("etaManualId").value) || "").trim();
      var code = parseInt(($("etaManualChar") && $("etaManualChar").value) || "1", 10);
      var lv = Math.max(1, Math.min(100, parseInt(($("etaManualLevel") && $("etaManualLevel").value) || "1", 10)));
      var ess = Math.max(0, parseInt(($("etaManualEss") && $("etaManualEss").value) || "0", 10));
      if (!date || !uid) return;

      var logs = loadManualLogs().filter(function (m) {
        return !(m.date === date && m.id === uid && m.server === _state.watchServer);
      });
      logs.push({ date: date, server: _state.watchServer, id: uid, code: code, level: lv, essence: ess });
      saveManualLogs(logs);
      addWatchIds(_state.watchServer, [uid]);
      _cbs.onToast("수동 기록 저장 및 추적 목록 반영 완료 (" + uid + " · Lv." + lv + ")", "success");
      render();
    });
  }

  function setActiveSubTab(tabKey, opts) {
    var exists = SUB_TABS.some(function (t) { return t.key === tabKey; });
    if (!exists) return false;
    _state.activeSubTab = tabKey;
    _state.modalUser = null;
    render();
    if (!(opts && opts.silent)) _cbs.onSubTabChange(tabKey);
    return true;
  }

  function getActiveSubTab() {
    return _state.activeSubTab;
  }

  function focusUser(server, userId) {
    if (server) _state.server = server;
    _state.activeSubTab = "ranking";
    _state.modalUser = userId || null;
    render();
  }

  function init(config) {
    var cfg = config || {};
    _baseData = cfg.data || null;
    if (typeof cfg.onSubTabChange === "function") _cbs.onSubTabChange = cfg.onSubTabChange;
    if (typeof cfg.onOpenInfoEta === "function") _cbs.onOpenInfoEta = cfg.onOpenInfoEta;
    if (typeof cfg.onOpenCalcEta === "function") _cbs.onOpenCalcEta = cfg.onOpenCalcEta;
    if (typeof cfg.onToast === "function") _cbs.onToast = cfg.onToast;
    rebuildMergedData();
    initDatesIfNeeded();
    bindTabs();
    bindWorkspace();
    render();
  }

  global.TWEtaHub = {
    SUB_TABS: SUB_TABS,
    init: init,
    render: render,
    setActiveSubTab: setActiveSubTab,
    getActiveSubTab: getActiveSubTab,
    focusUser: focusUser,
    getData: getData,
    // Pure helpers for testing
    cumEssence: cumEssence,
    computeGainedEssence: computeGainedEssence,
    nextMilestoneInfo: nextMilestoneInfo,
    parseImportCsv: parseImportCsv,
    buildWatchCsv: buildWatchCsv,
    addWatchIds: addWatchIds,
    parseMultiIds: parseMultiIds,
    closeModal: function () {
      if (!_state.modalUser) return false;
      _state.modalUser = null;
      render();
      return true;
    }
  };
})(window);
