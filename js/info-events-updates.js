/* TalesWeaver DB - Event Calendar & Update Status Board (Self-hosted, zero CDN images)
 * Plain global script (window.TWInfoEventsUpdates) compatible with file:// and static hosting.
 */
(function (global) {
  "use strict";

  var OVERLAY_KEY = "tw_db_custom_events_updates_v1";
  var WEEKDAYS = ["일", "월", "화", "수", "목", "금", "토"];
  var KIND_META = {
    all: { label: "전체", cls: "" },
    live: { label: "정식 패치", cls: "is-live" },
    test: { label: "테스트", cls: "is-test" },
    ver: { label: "버전", cls: "is-ver" },
    site: { label: "DB·사이트", cls: "is-site" }
  };

  var _base = { schemaVersion: 1, updatedAt: "", syncStatus: {}, events: [], updates: [] };
  var _state = {
    year: 2026,
    month: 12,
    eventSearch: "",
    selectedEventId: null,
    showAddEventForm: false,
    updateKind: "all",
    updateSearch: "",
    selectedUpdateId: null,
    showAddUpdateForm: false
  };
  var _onToast = function () {};
  var _onRefresh = function () {};

  function esc(str) {
    if (global.TWGraph && global.TWGraph.escapeHtml) return global.TWGraph.escapeHtml(str);
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function safeImgSrc(rel) {
    if (!rel || typeof rel !== "string") return "";
    var t = rel.trim().replace(/^\/+/, "");
    if (!t || t.indexOf("..") >= 0 || /^https?:/i.test(t) || /^javascript:/i.test(t)) return "";
    return "./assets/images/" + t.split("/").map(encodeURIComponent).join("/");
  }

  function safeExternalUrl(url) {
    if (!url || typeof url !== "string") return "";
    var t = url.trim();
    return /^https?:\/\//i.test(t) ? t : "";
  }

  function normalizeColorClass(idx) {
    var n = Number(idx);
    if (!Number.isFinite(n) || n < 0) n = 1;
    var bucket = ((Math.round(n) - 1) % 6 + 6) % 6 + 1;
    return "ev-c" + bucket;
  }

  /* ==========================================================================
   * Pure Date / Status / Calendar Helpers (exported for unit tests)
   * ========================================================================== */

  function parseIsoDate(str) {
    var m = String(str || "").match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (!m) return null;
    return new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])));
  }

  function toIsoDate(d) {
    var y = d.getUTCFullYear();
    var m = String(d.getUTCMonth() + 1).padStart(2, "0");
    var day = String(d.getUTCDate()).padStart(2, "0");
    return y + "-" + m + "-" + day;
  }

  function getTodayKstIso() {
    var now = new Date();
    var kst = new Date(now.getTime() + 9 * 3600000);
    return toIsoDate(kst);
  }

  function formatShortDate(iso, withYear) {
    var m = String(iso || "").match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (!m) return String(iso || "");
    var mm = Number(m[2]);
    var dd = Number(m[3]);
    if (withYear) return m[1].slice(2) + "." + mm + "." + dd;
    return mm + "." + dd;
  }

  function getEventStatus(ev, todayIso) {
    var ref = parseIsoDate(todayIso || getTodayKstIso());
    var s = parseIsoDate(ev && ev.startDate);
    var e = parseIsoDate(ev && ev.endDate);
    if (!ref || !s || !e) {
      return { state: "ongoing", daysLeft: 0, progressPct: 50, label: "진행 중" };
    }
    var msDay = 86400000;
    if (ref.getTime() < s.getTime()) {
      var waitDays = Math.round((s.getTime() - ref.getTime()) / msDay);
      return { state: "upcoming", daysLeft: waitDays, progressPct: 0, label: waitDays + "일 후 시작" };
    }
    if (ref.getTime() > e.getTime()) {
      return { state: "ended", daysLeft: -Math.round((ref.getTime() - e.getTime()) / msDay), progressPct: 100, label: "종료" };
    }
    var left = Math.round((e.getTime() - ref.getTime()) / msDay);
    var total = Math.max(1, Math.round((e.getTime() - s.getTime()) / msDay) + 1);
    var elapsed = Math.max(0, Math.round((ref.getTime() - s.getTime()) / msDay) + 1);
    var pct = Math.min(100, Math.max(4, Math.round((elapsed / total) * 100)));
    return {
      state: "ongoing",
      daysLeft: left,
      progressPct: pct,
      label: left === 0 ? "D-Day" : (left + "일 남음")
    };
  }

  function filterEventsForMonth(events, year, month, query) {
    var list = Array.isArray(events) ? events : [];
    var q = String(query || "").trim().toLowerCase();
    var mStart = new Date(Date.UTC(year, month - 1, 1));
    var mEnd = new Date(Date.UTC(year, month, 0));
    var mStartIso = toIsoDate(mStart);
    var mEndIso = toIsoDate(mEnd);

    var matches = function (ev) {
      if (!q) return true;
      var hay = [ev.title, ev.category, ev.summary].join(" ").toLowerCase();
      return hay.indexOf(q) >= 0;
    };

    var longTerm = list.filter(function (ev) {
      return Boolean(ev.isLongTerm) && matches(ev);
    });
    var monthEvents = list.filter(function (ev) {
      if (!matches(ev)) return false;
      return ev.startDate <= mEndIso && ev.endDate >= mStartIso;
    });
    monthEvents.sort(function (a, b) {
      if (a.isLongTerm !== b.isLongTerm) return a.isLongTerm ? 1 : -1;
      if (a.endDate !== b.endDate) return a.endDate < b.endDate ? -1 : 1;
      return a.startDate < b.startDate ? -1 : 1;
    });
    return { longTerm: longTerm, monthEvents: monthEvents, allMatching: list.filter(matches) };
  }

  function buildMonthCalendarWeeks(year, month, events) {
    var list = (Array.isArray(events) ? events : []).filter(function (ev) { return !ev.isLongTerm; });
    var firstDay = new Date(Date.UTC(year, month - 1, 1));
    var lastDay = new Date(Date.UTC(year, month, 0));
    var startOffset = firstDay.getUTCDay();
    var gridStart = new Date(firstDay.getTime() - startOffset * 86400000);
    var weeks = [];
    var cursor = new Date(gridStart.getTime());

    while (cursor.getTime() <= lastDay.getTime() || weeks.length < 5) {
      var days = [];
      for (var c = 0; c < 7; c++) {
        var iso = toIsoDate(cursor);
        days.push({
          iso: iso,
          dayNum: cursor.getUTCDate(),
          inMonth: cursor.getUTCMonth() === month - 1,
          col: c
        });
        cursor = new Date(cursor.getTime() + 86400000);
      }
      var weekStart = days[0].iso;
      var weekEnd = days[6].iso;

      // Collect overlapping events for this week & pack into horizontal tracks
      var overlapping = list.filter(function (ev) {
        return ev.startDate <= weekEnd && ev.endDate >= weekStart;
      });
      overlapping.sort(function (a, b) {
        if (a.startDate !== b.startDate) return a.startDate < b.startDate ? -1 : 1;
        return a.endDate > b.endDate ? -1 : 1;
      });

      var tracks = [];
      var bars = [];
      overlapping.forEach(function (ev) {
        var segStart = ev.startDate < weekStart ? weekStart : ev.startDate;
        var segEnd = ev.endDate > weekEnd ? weekEnd : ev.endDate;
        var startCol = 0;
        var endCol = 6;
        for (var k = 0; k < 7; k++) {
          if (days[k].iso === segStart) startCol = k;
          if (days[k].iso === segEnd) endCol = k;
        }
        var placedTrack = -1;
        for (var t = 0; t < tracks.length; t++) {
          if (tracks[t] < startCol) {
            placedTrack = t;
            break;
          }
        }
        if (placedTrack < 0) {
          placedTrack = tracks.length;
          tracks.push(-1);
        }
        tracks[placedTrack] = endCol;
        bars.push({
          event: ev,
          track: placedTrack,
          startCol: startCol,
          endCol: endCol,
          span: endCol - startCol + 1,
          continuesLeft: ev.startDate < weekStart,
          continuesRight: ev.endDate > weekEnd
        });
      });

      weeks.push({ days: days, bars: bars, trackCount: tracks.length });
      if (weeks.length >= 6) break;
    }
    return weeks;
  }

  function filterUpdates(updates, kind, query) {
    var list = Array.isArray(updates) ? updates : [];
    var k = kind || "all";
    var q = String(query || "").trim().toLowerCase();
    return list.filter(function (u) {
      if (k !== "all" && u.kind !== k) return false;
      if (!q) return true;
      var hay = [
        u.title, u.version, u.summary,
        (u.tags || []).join(" "),
        (u.highlights || []).join(" ")
      ].join(" ").toLowerCase();
      return hay.indexOf(q) >= 0;
    });
  }

  /* ==========================================================================
   * Local Overlay Persistence (for browser-side manual additions + export)
   * ========================================================================== */

  function loadOverlay() {
    try {
      var raw = global.localStorage && global.localStorage.getItem(OVERLAY_KEY);
      if (!raw) return { events: [], updates: [] };
      var parsed = JSON.parse(raw);
      return {
        events: Array.isArray(parsed.events) ? parsed.events : [],
        updates: Array.isArray(parsed.updates) ? parsed.updates : []
      };
    } catch (_) {
      return { events: [], updates: [] };
    }
  }

  function saveOverlay(ov) {
    try {
      if (global.localStorage) {
        global.localStorage.setItem(OVERLAY_KEY, JSON.stringify(ov));
      }
    } catch (_) {}
  }

  function getMergedData() {
    var ov = loadOverlay();
    var events = (Array.isArray(_base.events) ? _base.events : []).concat(
      ov.events.map(function (e) { return Object.assign({}, e, { _isLocal: true }); })
    );
    var updates = ov.updates.map(function (u) { return Object.assign({}, u, { _isLocal: true }); }).concat(
      Array.isArray(_base.updates) ? _base.updates : []
    );
    updates.sort(function (a, b) {
      return String(b.date || "").localeCompare(String(a.date || ""));
    });
    return {
      schemaVersion: _base.schemaVersion || 1,
      updatedAt: _base.updatedAt || getTodayKstIso(),
      syncStatus: _base.syncStatus || {},
      events: events,
      updates: updates
    };
  }

  function addLocalEvent(ev) {
    var title = String(ev && ev.title || "").trim();
    var startDate = String(ev && ev.startDate || "").trim();
    var endDate = String(ev && ev.endDate || "").trim();
    if (!title || !parseIsoDate(startDate) || !parseIsoDate(endDate)) return null;
    if (endDate < startDate) return null;
    var ov = loadOverlay();
    var entry = {
      id: "ev_local_" + Date.now() + "_" + Math.floor(Math.random() * 1000),
      title: title,
      startDate: startDate,
      endDate: endDate,
      isLongTerm: Boolean(ev.isLongTerm),
      category: String(ev.category || (ev.isLongTerm ? "상시" : "시즌")),
      colorIndex: Number(ev.colorIndex) || ((ov.events.length % 6) + 1),
      banner: "",
      officialUrl: safeExternalUrl(ev.officialUrl),
      summary: String(ev.summary || "").trim()
    };
    ov.events.push(entry);
    saveOverlay(ov);
    return entry;
  }

  function addLocalUpdate(upd) {
    var title = String(upd && upd.title || "").trim();
    var date = String(upd && upd.date || getTodayKstIso()).trim();
    if (!title || !parseIsoDate(date)) return null;
    var ov = loadOverlay();
    var highlights = Array.isArray(upd.highlights)
      ? upd.highlights
      : String(upd.highlights || "").split(/\r?\n/).map(function (s) { return s.trim(); }).filter(Boolean);
    var tags = Array.isArray(upd.tags)
      ? upd.tags
      : String(upd.tags || "").split(",").map(function (s) { return s.trim(); }).filter(Boolean);
    var entry = {
      id: "upd_local_" + Date.now() + "_" + Math.floor(Math.random() * 1000),
      kind: KIND_META[upd.kind] && upd.kind !== "all" ? upd.kind : "live",
      date: date,
      version: String(upd.version || "수동 등록").trim(),
      title: title,
      isNew: true,
      tags: tags,
      summary: String(upd.summary || "").trim(),
      highlights: highlights,
      officialUrl: safeExternalUrl(upd.officialUrl)
    };
    ov.updates.unshift(entry);
    saveOverlay(ov);
    return entry;
  }

  function deleteLocalEntry(type, id) {
    var ov = loadOverlay();
    if (type === "event") {
      ov.events = ov.events.filter(function (x) { return x.id !== id; });
    } else if (type === "update") {
      ov.updates = ov.updates.filter(function (x) { return x.id !== id; });
    }
    saveOverlay(ov);
    return true;
  }

  function exportMergedJson() {
    var m = getMergedData();
    var cleanEvents = m.events.map(function (e) {
      var copy = Object.assign({}, e);
      delete copy._isLocal;
      return copy;
    });
    var cleanUpdates = m.updates.map(function (u) {
      var copy = Object.assign({}, u);
      delete copy._isLocal;
      return copy;
    });
    return {
      schemaVersion: 1,
      updatedAt: getTodayKstIso(),
      syncStatus: {
        lastSyncedAt: new Date().toISOString(),
        source: "브라우저 내보내기",
        totalEvents: cleanEvents.length,
        totalUpdates: cleanUpdates.length
      },
      events: cleanEvents,
      updates: cleanUpdates
    };
  }

  function triggerDownload(obj, filename) {
    try {
      var blob = new Blob([JSON.stringify(obj, null, 2)], { type: "application/json;charset=utf-8" });
      var url = URL.createObjectURL(blob);
      var a = document.createElement("a");
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      _onToast(filename + " 내보내기 완료", "success");
    } catch (_) {
      _onToast("JSON 내보내기에 실패했습니다.", "warn");
    }
  }

  /* ==========================================================================
   * Rendering
   * ========================================================================== */

  function renderUpdatesView(ws, tabMeta) {
    var data = getMergedData();
    var sync = data.syncStatus || {};
    var filtered = filterUpdates(data.updates, _state.updateKind, _state.updateSearch);
    if (!filtered.some(function (u) { return u.id === _state.selectedUpdateId; })) {
      _state.selectedUpdateId = filtered[0] ? filtered[0].id : null;
    }
    var selected = filtered.find(function (u) { return u.id === _state.selectedUpdateId; }) || null;

    var kindChips = Object.keys(KIND_META).map(function (k) {
      var active = _state.updateKind === k;
      return '<button type="button" class="chip' + (active ? " active" : "") + '" data-eu-action="filter-upd-kind" data-kind="' + k + '">' + esc(KIND_META[k].label) + "</button>";
    }).join("");

    var listHtml = filtered.length === 0
      ? '<div class="items-empty">조건에 맞는 업데이트 내역이 없습니다.</div>'
      : filtered.map(function (u) {
          var km = KIND_META[u.kind] || KIND_META.live;
          var isAct = selected && selected.id === u.id;
          return (
            '<button type="button" class="upd-list-item' + (isAct ? " is-active" : "") + '" data-eu-action="select-update" data-id="' + esc(u.id) + '">' +
              '<span class="upd-item-title">' +
                (u.isNew ? '<span class="upd-new-badge">NEW</span>' : "") +
                '<span>' + esc(u.title) + "</span>" +
              "</span>" +
              '<span class="upd-item-meta">' +
                '<span class="upd-kind-tag ' + km.cls + '">' + esc(km.label) + "</span>" +
                '<span>' + esc(u.date) + "</span>" +
                (u._isLocal ? '<span class="upd-local-dot">로컬</span>' : "") +
              "</span>" +
            "</button>"
          );
        }).join("");

    var detailHtml = !selected
      ? '<div class="items-empty">좌측 목록에서 업데이트 항목을 선택하세요.</div>'
      : (
          '<article class="upd-detail-card">' +
            '<div class="upd-detail-head">' +
              '<div class="upd-detail-badges">' +
                '<span class="upd-kind-tag ' + ((KIND_META[selected.kind] || KIND_META.live).cls) + '">' + esc((KIND_META[selected.kind] || KIND_META.live).label) + "</span>" +
                (selected.version ? '<span class="cat-tag">' + esc(selected.version) + "</span>" : "") +
                '<span class="muted-note">' + esc(selected.date) + "</span>" +
                (selected.isNew ? '<span class="upd-new-badge">NEW</span>' : "") +
              "</div>" +
              '<div class="upd-detail-actions">' +
                (safeExternalUrl(selected.officialUrl)
                  ? '<a href="' + esc(safeExternalUrl(selected.officialUrl)) + '" target="_blank" rel="noopener" class="btn btn-sm btn-soft">공식 공지 열기</a>'
                  : "") +
                (selected._isLocal
                  ? '<button type="button" class="btn btn-sm btn-danger" data-eu-action="delete-update" data-id="' + esc(selected.id) + '">삭제</button>'
                  : "") +
              "</div>" +
            "</div>" +
            '<h3 class="upd-detail-title">' + esc(selected.title) + "</h3>" +
            ((selected.tags || []).length
              ? '<div class="item-tags" style="margin:8px 0 12px;">' + selected.tags.map(function (t) { return '<span class="item-tag">#' + esc(t) + "</span>"; }).join("") + "</div>"
              : "") +
            '<p class="upd-detail-summary">' + esc(selected.summary || "요약 내용이 없습니다.") + "</p>" +
            ((selected.highlights || []).length
              ? '<div class="detail-box" style="margin-top:14px;"><h4>주요 변경점</h4><ul class="upd-highlights">' +
                  selected.highlights.map(function (h) { return "<li>" + esc(h) + "</li>"; }).join("") +
                "</ul></div>"
              : "") +
          "</article>"
        );

    var addFormHtml = !_state.showAddUpdateForm ? "" : (
      '<form class="eu-add-form" id="euAddUpdateForm">' +
        '<h4>새 업데이트 현황 등록 (브라우저 저장 · JSON 내보내기 지원)</h4>' +
        '<div class="eu-form-grid">' +
          '<input type="text" name="title" class="text-input" placeholder="업데이트 제목 *" required />' +
          '<input type="date" name="date" class="text-input" value="' + esc(getTodayKstIso()) + '" required />' +
          '<select name="kind" class="select-input">' +
            '<option value="live">정식 패치</option>' +
            '<option value="test">테스트 서버</option>' +
            '<option value="ver">버전 업데이트</option>' +
            '<option value="site">DB·사이트 변경</option>' +
          "</select>" +
          '<input type="text" name="version" class="text-input" placeholder="버전 (예: Ver.9.62)" />' +
          '<input type="text" name="tags" class="text-input" placeholder="태그 (쉼표 구분)" />' +
          '<input type="url" name="officialUrl" class="text-input" placeholder="공식 공지 URL (선택)" />' +
        "</div>" +
        '<textarea name="summary" class="text-input" rows="2" placeholder="업데이트 요약 설명"></textarea>' +
        '<textarea name="highlights" class="text-input" rows="3" placeholder="주요 변경점 (줄바꿈으로 구분)"></textarea>' +
        '<div class="eu-form-actions">' +
          '<button type="button" class="btn btn-sm" data-eu-action="toggle-add-update">취소</button>' +
          '<button type="submit" class="btn btn-sm btn-primary">등록</button>' +
        "</div>" +
      "</form>"
    );

    ws.innerHTML =
      '<div class="info-shell" data-info-mode="updates">' +
        '<section class="calc-top-bar">' +
          '<div class="calc-top-row">' +
            '<div class="calc-top-title">' +
              '<span class="calc-eyebrow">' + esc(tabMeta.desc) + "</span>" +
              "<h2>" + esc(tabMeta.title) + "</h2>" +
            "</div>" +
            '<div class="calc-top-controls">' +
              '<span class="eu-sync-pill">마지막 갱신: ' + esc(String(sync.lastSyncedAt || data.updatedAt).slice(0, 10)) + " · 총 " + data.updates.length + "건</span>" +
              '<button type="button" class="btn btn-sm btn-soft" data-eu-action="toggle-add-update">+ 업데이트 등록</button>' +
              '<button type="button" class="btn btn-sm" data-eu-action="export-eu-json">JSON 내보내기</button>' +
            "</div>" +
          "</div>" +
        "</section>" +
        addFormHtml +
        '<div class="upd-layout">' +
          '<aside class="upd-sidebar">' +
            '<input type="text" id="euUpdateSearch" class="search-input" value="' + esc(_state.updateSearch) + '" placeholder="제목 · 본문 · 태그 검색" />' +
            '<div class="cat-chips" style="margin-top:8px;">' + kindChips + "</div>" +
            '<div class="muted-note" style="margin:8px 0;">검색 결과 <strong>' + filtered.length + "</strong>건</div>" +
            '<div class="upd-list">' + listHtml + "</div>" +
          "</aside>" +
          '<main class="upd-main">' + detailHtml + "</main>" +
        "</div>" +
      "</div>";
  }

  function renderEventsView(ws, tabMeta) {
    var data = getMergedData();
    var todayIso = getTodayKstIso();
    var res = filterEventsForMonth(data.events, _state.year, _state.month, _state.eventSearch);
    var weeks = buildMonthCalendarWeeks(_state.year, _state.month, res.monthEvents);
    var monthInputVal = _state.year + "-" + String(_state.month).padStart(2, "0");

    var selectedEv = _state.selectedEventId
      ? data.events.find(function (e) { return e.id === _state.selectedEventId; })
      : null;

    var longHtml = res.longTerm.length === 0 ? "" : (
      '<div class="ev-long-bar">' +
        '<span class="ev-long-label">오래 하는 이벤트</span>' +
        res.longTerm.map(function (ev) {
          var cc = normalizeColorClass(ev.colorIndex);
          return (
            '<button type="button" class="ev-chip ' + cc + '" data-eu-action="select-event" data-id="' + esc(ev.id) + '" title="' + esc(ev.startDate + " ~ " + ev.endDate) + '">' +
              esc(ev.title) + " <small>~" + esc(formatShortDate(ev.endDate, true)) + "</small>" +
            "</button>"
          );
        }).join("") +
      "</div>"
    );

    var cardsHtml = res.monthEvents.length === 0
      ? '<div class="items-empty">이 달에 해당하는 이벤트가 없습니다.</div>'
      : res.monthEvents.map(function (ev) {
          var st = getEventStatus(ev, todayIso);
          var cc = normalizeColorClass(ev.colorIndex);
          var bSrc = safeImgSrc(ev.banner);
          return (
            '<button type="button" class="ev-card' + (st.state === "ended" ? " is-ended" : "") + (selectedEv && selectedEv.id === ev.id ? " is-selected" : "") + '" data-eu-action="select-event" data-id="' + esc(ev.id) + '">' +
              '<span class="ev-card-shot ' + cc + '">' +
                (bSrc ? '<img src="' + esc(bSrc) + '" alt="' + esc(ev.title) + '" loading="lazy" />' : '<span class="ev-shot-fb">' + esc(ev.category || "EVENT") + "</span>") +
              "</span>" +
              '<span class="ev-card-text">' +
                '<strong>' + esc(ev.title) + "</strong>" +
                "<small>" + esc(formatShortDate(ev.startDate, false)) + " ~ " + esc(formatShortDate(ev.endDate, false)) + " · <b>" + esc(st.label) + "</b></small>" +
                '<span class="ev-card-bar"><i style="width:' + st.progressPct + '%"></i></span>' +
              "</span>" +
            "</button>"
          );
        }).join("");

    var calHead = '<div class="ev-cal-head">' + WEEKDAYS.map(function (w, i) {
      return '<div class="ev-cal-dow' + (i === 0 ? " is-sun" : (i === 6 ? " is-sat" : "")) + '">' + w + "</div>";
    }).join("") + "</div>";

    var calBody = weeks.map(function (wk) {
      var daysHtml = wk.days.map(function (d) {
        var isToday = d.iso === todayIso;
        return (
          '<div class="ev-cal-day' + (d.inMonth ? "" : " is-out") + (isToday ? " is-today" : "") + '">' +
            '<span class="ev-day-num">' + d.dayNum + "</span>" +
          "</div>"
        );
      }).join("");
      var barsHtml = wk.bars.map(function (b) {
        var cc = normalizeColorClass(b.event.colorIndex);
        var st = getEventStatus(b.event, todayIso);
        var colStyle = "grid-column:" + (b.startCol + 1) + " / span " + b.span + ";grid-row:" + (b.track + 1) + ";";
        return (
          '<button type="button" class="ev-span-bar ' + cc + (st.state === "ended" ? " is-ended" : "") + (b.continuesLeft ? " cont-l" : "") + (b.continuesRight ? " cont-r" : "") + '" style="' + colStyle + '" data-eu-action="select-event" data-id="' + esc(b.event.id) + '" title="' + esc(b.event.title + " (" + b.event.startDate + " ~ " + b.event.endDate + ")") + '">' +
            esc(b.event.title) +
          "</button>"
        );
      }).join("");
      return (
        '<div class="ev-cal-week">' +
          '<div class="ev-cal-days">' + daysHtml + "</div>" +
          (wk.bars.length ? '<div class="ev-cal-bars">' + barsHtml + "</div>" : "") +
        "</div>"
      );
    }).join("");

    var detailDrawer = !selectedEv ? "" : (function () {
      var st = getEventStatus(selectedEv, todayIso);
      var bSrc = safeImgSrc(selectedEv.banner);
      var extUrl = safeExternalUrl(selectedEv.officialUrl);
      return (
        '<section class="ev-detail-panel">' +
          '<div class="ev-detail-body">' +
            (bSrc ? '<img src="' + esc(bSrc) + '" alt="' + esc(selectedEv.title) + '" class="ev-detail-banner" />' : "") +
            '<div class="ev-detail-info">' +
              '<div class="upd-detail-badges">' +
                '<span class="cat-tag">' + esc(selectedEv.category || "이벤트") + "</span>" +
                '<span class="upd-kind-tag ' + (st.state === "ended" ? "" : "is-live") + '">' + esc(st.label) + "</span>" +
                (selectedEv._isLocal ? '<span class="upd-local-dot">로컬</span>' : "") +
              "</div>" +
              "<h3>" + esc(selectedEv.title) + "</h3>" +
              '<p class="muted-note">기간: ' + esc(selectedEv.startDate) + " ~ " + esc(selectedEv.endDate) + "</p>" +
              '<p style="margin-top:6px;">' + esc(selectedEv.summary || "") + "</p>" +
              '<div class="ev-detail-actions">' +
                (extUrl ? '<a href="' + esc(extUrl) + '" target="_blank" rel="noopener" class="btn btn-sm btn-primary">공식 공지 보기</a>' : "") +
                (selectedEv._isLocal ? '<button type="button" class="btn btn-sm btn-danger" data-eu-action="delete-event" data-id="' + esc(selectedEv.id) + '">삭제</button>' : "") +
                '<button type="button" class="btn btn-sm" data-eu-action="close-event-detail">닫기</button>' +
              "</div>" +
            "</div>" +
          "</div>" +
        "</section>"
      );
    })();

    var addFormHtml = !_state.showAddEventForm ? "" : (
      '<form class="eu-add-form" id="euAddEventForm">' +
        '<h4>새 이벤트 등록 (브라우저 저장 · JSON 내보내기 지원)</h4>' +
        '<div class="eu-form-grid">' +
          '<input type="text" name="title" class="text-input" placeholder="이벤트 이름 *" required />' +
          '<input type="date" name="startDate" class="text-input" value="' + esc(todayIso) + '" required />' +
          '<input type="date" name="endDate" class="text-input" value="' + esc(todayIso) + '" required />' +
          '<select name="category" class="select-input"><option value="시즌">시즌</option><option value="성장·보상">성장·보상</option><option value="콜라보">콜라보</option><option value="상시">상시</option></select>' +
          '<input type="url" name="officialUrl" class="text-input" placeholder="공식 공지 URL (선택)" />' +
          '<label class="eu-check-label"><input type="checkbox" name="isLongTerm" /> 오래 하는 이벤트(상시) 표시</label>' +
        "</div>" +
        '<textarea name="summary" class="text-input" rows="2" placeholder="이벤트 간단 요약"></textarea>' +
        '<div class="eu-form-actions">' +
          '<button type="button" class="btn btn-sm" data-eu-action="toggle-add-event">취소</button>' +
          '<button type="submit" class="btn btn-sm btn-primary">등록</button>' +
        "</div>" +
      "</form>"
    );

    ws.innerHTML =
      '<div class="info-shell" data-info-mode="events">' +
        '<section class="calc-top-bar">' +
          '<div class="calc-top-row">' +
            '<div class="calc-top-title">' +
              '<span class="calc-eyebrow">' + esc(tabMeta.desc) + "</span>" +
              "<h2>" + esc(tabMeta.title) + "</h2>" +
            "</div>" +
            '<div class="calc-top-controls">' +
              '<button type="button" class="btn btn-sm btn-soft" data-eu-action="toggle-add-event">+ 이벤트 등록</button>' +
              '<button type="button" class="btn btn-sm" data-eu-action="export-eu-json">JSON 내보내기</button>' +
            "</div>" +
          "</div>" +
          '<div class="ev-toolbar">' +
            '<div class="ev-month-nav">' +
              '<button type="button" class="btn btn-sm" data-eu-action="prev-month" aria-label="이전 달">‹</button>' +
              '<input type="month" id="euEventMonth" class="text-input ev-month-input" value="' + esc(monthInputVal) + '" aria-label="달 선택" />' +
              '<button type="button" class="btn btn-sm" data-eu-action="next-month" aria-label="다음 달">›</button>' +
              '<button type="button" class="btn btn-sm" data-eu-action="today-month">이번 달</button>' +
            "</div>" +
            '<input type="text" id="euEventSearch" class="search-input" value="' + esc(_state.eventSearch) + '" placeholder="이벤트 이름 검색 (예: 트윈문, 출석)" />' +
          "</div>" +
        "</section>" +
        addFormHtml +
        longHtml +
        detailDrawer +
        '<section class="ev-cards-section">' +
          '<h3 class="ev-section-title">' + _state.year + "년 " + _state.month + '월 이벤트 <small>' + res.monthEvents.length + "개</small></h3>" +
          '<div class="ev-cards-row">' + cardsHtml + "</div>" +
        "</section>" +
        '<section class="ev-cal-card">' +
          calHead +
          '<div class="ev-cal-body">' + calBody + "</div>" +
        "</section>" +
      "</div>";
  }

  function handleClick(e) {
    var btn = e.target.closest("[data-eu-action]");
    if (!btn) return false;
    var act = btn.dataset.euAction;
    if (act === "filter-upd-kind") {
      _state.updateKind = btn.dataset.kind || "all";
    } else if (act === "select-update") {
      _state.selectedUpdateId = btn.dataset.id;
    } else if (act === "toggle-add-update") {
      _state.showAddUpdateForm = !_state.showAddUpdateForm;
    } else if (act === "delete-update") {
      deleteLocalEntry("update", btn.dataset.id);
      _state.selectedUpdateId = null;
      _onToast("로컬 업데이트 항목을 삭제했습니다.");
    } else if (act === "toggle-add-event") {
      _state.showAddEventForm = !_state.showAddEventForm;
    } else if (act === "select-event") {
      _state.selectedEventId = btn.dataset.id;
    } else if (act === "close-event-detail") {
      _state.selectedEventId = null;
    } else if (act === "delete-event") {
      deleteLocalEntry("event", btn.dataset.id);
      _state.selectedEventId = null;
      _onToast("로컬 이벤트 항목을 삭제했습니다.");
    } else if (act === "prev-month") {
      _state.month -= 1;
      if (_state.month < 1) { _state.month = 12; _state.year -= 1; }
    } else if (act === "next-month") {
      _state.month += 1;
      if (_state.month > 12) { _state.month = 1; _state.year += 1; }
    } else if (act === "today-month") {
      var parts = getTodayKstIso().split("-");
      _state.year = Number(parts[0]) || 2026;
      _state.month = Number(parts[1]) || 12;
    } else if (act === "export-eu-json") {
      triggerDownload(exportMergedJson(), "events-updates.json");
      return true;
    } else {
      return false;
    }
    _onRefresh();
    return true;
  }

  function handleInput(e) {
    if (e.target.id === "euUpdateSearch") {
      var p = e.target.selectionStart;
      _state.updateSearch = e.target.value;
      _onRefresh();
      var el = document.getElementById("euUpdateSearch");
      if (el) { el.focus(); try { el.setSelectionRange(p, p); } catch (_) {} }
      return true;
    }
    if (e.target.id === "euEventSearch") {
      var p2 = e.target.selectionStart;
      _state.eventSearch = e.target.value;
      _onRefresh();
      var el2 = document.getElementById("euEventSearch");
      if (el2) { el2.focus(); try { el2.setSelectionRange(p2, p2); } catch (_) {} }
      return true;
    }
    return false;
  }

  function handleChange(e) {
    if (e.target.id === "euEventMonth") {
      var m = String(e.target.value || "").match(/^(\d{4})-(\d{2})$/);
      if (m) {
        _state.year = Number(m[1]);
        _state.month = Number(m[2]);
        _onRefresh();
      }
      return true;
    }
    return false;
  }

  function handleSubmit(e) {
    if (e.target.id === "euAddUpdateForm") {
      e.preventDefault();
      var fd = new FormData(e.target);
      var entry = addLocalUpdate({
        title: fd.get("title"),
        date: fd.get("date"),
        kind: fd.get("kind"),
        version: fd.get("version"),
        tags: fd.get("tags"),
        officialUrl: fd.get("officialUrl"),
        summary: fd.get("summary"),
        highlights: fd.get("highlights")
      });
      if (entry) {
        _state.showAddUpdateForm = false;
        _state.selectedUpdateId = entry.id;
        _onToast("업데이트 현황이 등록되었습니다.", "success");
        _onRefresh();
      }
      return true;
    }
    if (e.target.id === "euAddEventForm") {
      e.preventDefault();
      var fd2 = new FormData(e.target);
      var ev = addLocalEvent({
        title: fd2.get("title"),
        startDate: fd2.get("startDate"),
        endDate: fd2.get("endDate"),
        category: fd2.get("category"),
        officialUrl: fd2.get("officialUrl"),
        isLongTerm: Boolean(fd2.get("isLongTerm")),
        summary: fd2.get("summary")
      });
      if (ev) {
        _state.showAddEventForm = false;
        _state.selectedEventId = ev.id;
        _onToast("이벤트가 등록되었습니다.", "success");
        _onRefresh();
      } else {
        _onToast("날짜를 확인해주세요 (종료일은 시작일 이후).", "warn");
      }
      return true;
    }
    return false;
  }

  function init(cfg) {
    var c = cfg || {};
    var fb = global.TW_FALLBACK_DATA && global.TW_FALLBACK_DATA.eventsUpdates;
    _base = (c.data && typeof c.data === "object") ? c.data : (fb || _base);
    if (typeof c.onToast === "function") _onToast = c.onToast;
    if (typeof c.onRefresh === "function") _onRefresh = c.onRefresh;
    var parts = getTodayKstIso().split("-");
    _state.year = Number(parts[0]) || 2026;
    _state.month = Number(parts[1]) || 12;
  }

  global.TWInfoEventsUpdates = {
    init: init,
    renderUpdatesView: renderUpdatesView,
    renderEventsView: renderEventsView,
    handleClick: handleClick,
    handleInput: handleInput,
    handleChange: handleChange,
    handleSubmit: handleSubmit,
    getMergedData: getMergedData,
    parseIsoDate: parseIsoDate,
    formatShortDate: formatShortDate,
    getEventStatus: getEventStatus,
    filterEventsForMonth: filterEventsForMonth,
    buildMonthCalendarWeeks: buildMonthCalendarWeeks,
    filterUpdates: filterUpdates,
    addLocalEvent: addLocalEvent,
    addLocalUpdate: addLocalUpdate,
    deleteLocalEntry: deleteLocalEntry,
    exportMergedJson: exportMergedJson
  };
})(window);
