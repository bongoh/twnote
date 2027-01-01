/* TalesWeaver DB - Beginner Guide UI Module (Fast Route, 18 Boss Guides, Eclipse Craft & Lightbox)
 * Plain global script (window.TWGuideBeginner) compatible with file:// and static hosting.
 * Zero external image URLs: all screenshots served from ./assets/images/guides/*.webp.
 */
(function (global) {
  "use strict";

  var BRACKET_FILTERS = [
    { key: "all", label: "전체" },
    { key: "1500", label: "1,500~1,600 입문" },
    { key: "eclipse6", label: "이클립스 6보스" },
    { key: "1700", label: "1,700~1,800 중급" },
    { key: "2150", label: "2,150+ 상위/레이드" }
  ];

  var _state = {
    accBracket: "all",
    bossSearch: "",
    highlightedBossId: "",
    craftMode: "magicDef4",
    manualAcc: null,
    onlyReachable: false,
    onlyJackpot: false,
    compactMode: Boolean(typeof global.innerWidth === "number" && global.innerWidth <= 768),
    expandedBossIds: {},
    lightbox: null
  };

  var _focusTimer = null;
  var _lbBound = false;
  var _lbKeyBound = false;
  var ZOOM_STEPS = [1, 1.5, 2, 2.5];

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

  function isValidVideoId(id) {
    return /^[A-Za-z0-9_-]{11}$/.test(String(id || ""));
  }

  function ytThumbUrl(id) {
    return "https://i.ytimg.com/vi/" + encodeURIComponent(String(id || "")) + "/hqdefault.jpg";
  }

  function ytWatchUrl(id, startSec) {
    var sec = Math.max(0, Math.floor(Number(startSec) || 0));
    return "https://www.youtube.com/watch?v=" + encodeURIComponent(String(id || "")) + (sec > 0 ? "&t=" + sec + "s" : "");
  }

  function ytEmbedUrl(id, startSec) {
    var sec = Math.max(0, Math.floor(Number(startSec) || 0));
    return "https://www.youtube-nocookie.com/embed/" + encodeURIComponent(String(id || "")) + "?autoplay=1&rel=0" + (sec > 0 ? "&start=" + sec : "");
  }

  function ytSearchUrl(name) {
    return "https://www.youtube.com/results?search_query=" + encodeURIComponent("테일즈위버 " + String(name || "") + " 공략");
  }

  function formatStartLabel(startSec, customLabel) {
    if (customLabel && String(customLabel).trim()) return String(customLabel).trim();
    var sec = Math.max(0, Math.floor(Number(startSec) || 0));
    if (sec <= 0) return "처음부터 재생";
    var mm = Math.floor(sec / 60);
    var ss = sec % 60;
    return (mm < 10 ? "0" : "") + mm + ":" + (ss < 10 ? "0" : "") + ss + "부터 바로 재생";
  }

  function renderVideosSection(videos, bossName, compact) {
    var list = Array.isArray(videos) ? videos.filter(function (v) {
      return v && isValidVideoId(v.videoId);
    }) : [];
    var searchLink = ytSearchUrl(bossName || "");
    if (list.length === 0) {
      return (
        '<div class="gb-videos-box">' +
          '<div class="gb-videos-head">' +
            '<span class="guide-sub-lbl">실전 공략 영상</span>' +
            '<a class="gb-videos-more" href="' + esc(searchLink) + '" target="_blank" rel="noopener noreferrer">유튜브 검색 ↗</a>' +
          "</div>" +
        "</div>"
      );
    }
    var cards = list.map(function (v) {
      var vid = String(v.videoId);
      var sec = Math.max(0, Math.floor(Number(v.startSec) || 0));
      var title = v.title || ((bossName || "보스") + " 공략 영상");
      var label = formatStartLabel(sec, v.label);
      var watchUrl = ytWatchUrl(vid, sec);
      return (
        '<div class="gb-video-card">' +
          '<button type="button" class="gb-video-trigger" data-gb-video="1" data-video-id="' + esc(vid) + '" data-start-sec="' + sec + '" data-video-title="' + esc(title) + '" title="' + esc(title) + ' (' + esc(label) + ')">' +
            '<span class="gb-video-thumb-wrap">' +
              '<img class="gb-video-thumb" src="' + esc(ytThumbUrl(vid)) + '" alt="' + esc(title) + '" loading="lazy" />' +
              '<span class="gb-video-play" aria-hidden="true">▶</span>' +
              '<span class="gb-video-time">' + esc(label) + "</span>" +
            "</span>" +
          "</button>" +
          '<div class="gb-video-meta">' +
            '<strong class="gb-video-title">' + esc(title) + "</strong>" +
            '<a class="gb-video-ext" href="' + esc(watchUrl) + '" target="_blank" rel="noopener noreferrer" title="새 탭에서 유튜브 열기">유튜브 ↗</a>' +
          "</div>" +
        "</div>"
      );
    }).join("");
    return (
      '<div class="gb-videos-box">' +
        '<div class="gb-videos-head">' +
          '<span class="guide-sub-lbl">실전 공략 영상 (' + list.length + '편)</span>' +
          '<a class="gb-videos-more" href="' + esc(searchLink) + '" target="_blank" rel="noopener noreferrer">유튜브 검색 ↗</a>' +
        "</div>" +
        '<div class="gb-video-grid' + (compact ? " is-compact" : "") + '">' + cards + "</div>" +
      "</div>"
    );
  }

  function fmtNum(n) {
    var v = Number(n) || 0;
    return Number.isFinite(v) ? Math.round(v).toLocaleString("ko-KR") : "0";
  }

  function parseEtaLevel(v, fallback) {
    if (v === "" || v === null || v === undefined) return fallback;
    var n = Number(v);
    return Number.isFinite(n) ? Math.min(100, Math.max(0, Math.round(n))) : fallback;
  }

  function getActiveSpec() {
    var base = { acc: 0, crit: 0, etaLevel: 0, level: 310, sourceLabel: "기본값" };
    if (global.TWRoutine && typeof global.TWRoutine.getActiveSpec === "function") {
      var sp = global.TWRoutine.getActiveSpec();
      if (sp && typeof sp === "object") {
        base.acc = Number(sp.acc) || 0;
        base.crit = Number(sp.crit) || 0;
        base.etaLevel = parseEtaLevel(sp.etaLevel, 0);
        base.level = Number(sp.level) || 310;
        base.sourceLabel = "내 캐릭터 연동";
      }
    }
    var hasOverride = _state.manualAcc !== null && _state.manualAcc !== "" && Number.isFinite(Number(_state.manualAcc));
    return {
      acc: hasOverride ? Math.max(0, Math.round(Number(_state.manualAcc))) : base.acc,
      rawAcc: base.acc,
      etaLevel: base.etaLevel,
      crit: base.crit,
      isManual: hasOverride,
      sourceLabel: hasOverride ? "수동 시뮬레이션" : base.sourceLabel
    };
  }

  /* Registry for click-to-zoom lightbox image galleries */
  var _galleryRegistry = {};

  function resetRegistry() {
    _galleryRegistry = {};
  }

  function renderGalleryStrip(images, galleryKey, compact) {
    var list = Array.isArray(images) ? images : [];
    if (list.length === 0) return "";
    _galleryRegistry[galleryKey] = list;
    var items = list.map(function (im, idx) {
      var url = safeImgSrc(im.src);
      if (!url) return "";
      var cap = im.caption || ("스크린샷 " + (idx + 1));
      return (
        '<button type="button" class="guide-thumb-btn" data-gb-zoom="' + esc(galleryKey) + '" data-gb-idx="' + idx + '" title="' + esc(cap) + ' (클릭 확대)">' +
          '<img class="guide-thumb-img" src="' + esc(url) + '" alt="' + esc(cap) + '" loading="lazy" />' +
          '<span class="guide-thumb-cap">' + esc(cap) + "</span>" +
        "</button>"
      );
    }).join("");
    return '<div class="guide-gallery-grid' + (compact ? " is-compact" : "") + '">' + items + "</div>";
  }

  /* ==========================================================================
   * Tab 1 Top Section: Fast Route + Spec-Aware Milestones + 2,150 Checklist
   * ========================================================================== */

  var BEGINNER_TRAPS_TOP8 = [
    { num: 1, title: "예프넨 다캐릭(예프넨런) 정지 주의", detail: "던전 스킵 시드 반복 수령 목적의 다캐릭 생성은 운영정책 위반입니다. 반드시 1캐릭만 생성하세요." },
    { num: 2, title: "1차 극한 스페셜 스킬 2종 오선택 금지", detail: "반드시 '신속의 미학'과 '약점 간파' 2종만 선택하세요. 잘못 선택 시 초기화 스크롤이 필요합니다." },
    { num: 3, title: "Lv.285 젤리삐 장비 계열 1회 선택 주의", detail: "무기/방어구 계열은 1회 선택 후 변경이 어렵습니다. 본캐 공격 계열(베기/찌르기/마공 등)을 꼭 확인하세요." },
    { num: 4, title: "이벤트 · 버닝 보급 장비 전이/인크립트 불가", detail: "기간제/버닝 보급품에 고가 어빌·인크립트를 바르면 본장비로 옮길 수 없습니다." },
    { num: 5, title: "루나리아 진화 전 어빌/부옵 미계승 치명 주의", detail: "신조의 렐릭을 루나리아로 진화하기 전 어빌리티·부가옵션 계승 여부를 반드시 확인하세요." },
    { num: 6, title: "발굴지 퇴장 시 미조합 광물 소멸", detail: "발굴지에서 얻은 광물은 던전 퇴장 전 내부에서 반드시 조합·처리하고 나가세요." },
    { num: 7, title: "루이노 정수 자동교환 · 목요일 다프니 보상 누락", detail: "네냐플 루이노 정수 자동교환 ON을 켜고, '목요일에는 청소' 클리어 후 다프니 '보상 수령'을 직접 클릭하세요." },
    { num: 8, title: "크라운 일요일 집계 · 회랑 부계정 룬 제한", detail: "일요일 23:31~23:59 크라운 집계 시간은 점수가 미누적됩니다. 루미나의 회랑은 명의당 1개 룬 계정만 등록 가능합니다." }
  ];

  function renderBeginnerTrapsCard() {
    var rows = BEGINNER_TRAPS_TOP8.map(function (t) {
      return (
        '<li class="guide-trap-item">' +
          '<span class="guide-trap-num">' + t.num + "</span>" +
          '<div><strong>' + esc(t.title) + "</strong><p>" + esc(t.detail) + "</p></div>" +
        "</li>"
      );
    }).join("");
    return (
      '<details class="guide-traps-card">' +
        '<summary class="guide-traps-summary">' +
          '<span>⚠ <strong>초보자 절대 금지 함정 TOP 8</strong></span>' +
          '<span class="guide-traps-hint">클릭해서 펼치기</span>' +
        "</summary>" +
        '<ol class="guide-traps-list">' + rows + "</ol>" +
      "</details>"
    );
  }

  function renderFastRouteTopHtml(data, checks) {
    resetRegistry();
    var fr = (data && data.fastRoute) || {};
    var spec = getActiveSpec();
    var milestones = fr.milestones || [];
    var reachableCount = 0;
    var tracker = global.TWRoutine;
    var profile = global.TWState && global.TWState.getActiveProfile();
    var buildSpec = tracker && tracker.getActiveSpec(profile);
    if (buildSpec && spec.isManual) buildSpec.acc = spec.acc;
    var bosses = (data && data.bosses) || [];

    var msCards = milestones.map(function (m) {
      var boss = bosses.filter(function (b) { return b.id === m.targetBossId; })[0] || {};
      var content = tracker && tracker.getContent(m.targetBossId);
      if (content && !content.monster) content = tracker.getContent(boss.advisorTargetId || boss.questId || m.targetBossId);
      var entry = tracker && tracker.evaluateContentEntry(content, profile, buildSpec);
      var ok = entry && entry.status === "solo_ready";
      if (ok) reachableCount++;
      var statusText = entry ? entry.badge : "판정 데이터 부족";
      var listHtml = (m.contents || []).map(function (c) { return "<li>" + esc(c) + "</li>"; }).join("");
      return (
        '<article class="guide-milestone-card' + (ok ? " is-reachable" : "") + '">' +
          '<div class="guide-ms-head">' +
            '<span class="guide-stage-pill">' + esc(m.badge) + "</span>" +
            '<span class="guide-ms-status ' + (ok ? "is-ok" : "is-short") + '">' + esc(statusText) + "</span>" +
          "</div>" +
          "<h4>" + esc(m.title) + "</h4>" +
          '<ul class="guide-bullet-list">' + listHtml + "</ul>" +
          '<div class="guide-ms-reward">보상 · ' + esc(m.weeklyReward) + "</div>" +
          '<p class="guide-ms-tip">' + esc(m.tip) + "</p>" +
          '<div class="guide-link-row">' +
            '<button type="button" class="btn btn-sm btn-soft" data-gb-open-boss="' + esc(m.targetBossId) + '">보스 공략 보기</button>' +
          "</div>" +
        "</article>"
      );
    }).join("");

    var chkBlock = fr.acc2150Checklist || { title: "", summary: "", items: [], images: [] };
    var chkItems = chkBlock.items || [];
    var chkDone = chkItems.filter(function (it) { return Boolean(checks && checks[it.id]); }).length;
    var chkHtml = chkItems.map(function (it) {
      var done = Boolean(checks && checks[it.id]);
      return (
        '<label class="guide-chk-item' + (done ? " is-done" : "") + '">' +
          '<input type="checkbox" data-guide-check="' + esc(it.id) + '"' + (done ? " checked" : "") + " />" +
          '<div><span class="guide-stage-pill">' + esc(it.step) + "</span> <strong>" + esc(it.title) + "</strong><p>" + esc(it.detail) + "</p></div>" +
        "</label>"
      );
    }).join("");

    var intro = fr.eclipseIntroPrep || { title: "", bullets: [], images: [] };
    var lumina = fr.luminaPriority || { title: "", warning: "", bullets: [], images: [] };
    var etaLoop = fr.dailyEtaLoop || { title: "", bullets: [], images: [] };

    var renderCardList = function (arr) {
      return (arr || []).map(function (b) { return "<li>" + esc(b) + "</li>"; }).join("");
    };

    return (
      '<div class="guide-beginner-top">' +
        renderBeginnerTrapsCard() +
        '<section class="guide-spec-banner">' +
          '<div class="guide-spec-left">' +
            '<span class="calc-eyebrow">' + esc(fr.sourceCredit || "초보자 실전 성장 루트") + " · " + esc(spec.sourceLabel) + "</span>" +
            "<h3>자력 도전 가능: <strong>" + reachableCount + " / " + milestones.length + "단계</strong></h3>" +
            '<p class="muted-note">현재 적용 명중 <strong>' + fmtNum(spec.acc) + "</strong> · 에타 <strong>" + (spec.etaLevel > 0 ? ("Lv." + fmtNum(spec.etaLevel)) : "Lv.0 (미개방)") + "</strong>" + (spec.isManual ? ' (내 캐릭터 명중: ' + fmtNum(spec.rawAcc) + ')' : "") + "</p>" +
          "</div>" +
          '<div class="guide-spec-controls">' +
            '<label class="guide-spec-input-wrap"><span>명중 시뮬</span><input type="number" id="guideManualAccInput" class="text-input" min="0" max="9999" placeholder="' + esc(String(spec.rawAcc || 0)) + '" value="' + (spec.isManual ? esc(String(spec.acc)) : "") + '" /></label>' +
            (spec.isManual ? '<button type="button" class="btn btn-sm" data-gb-action="reset-acc">연동 복귀</button>' : "") +
            '<button type="button" class="btn btn-sm btn-soft" data-guide-action="open-calc" data-calc-tab="hit">명중 계산기</button>' +
          "</div>" +
        "</section>" +

        '<div class="guide-milestone-grid">' + msCards + "</div>" +

        '<section class="guide-checklist-card">' +
          '<div class="guide-chk-head">' +
            '<div><span class="calc-eyebrow">핵심 내실 · 도핑 체크리스트</span><h3>' + esc(chkBlock.title) + "</h3><p>" + esc(chkBlock.summary) + "</p></div>" +
            '<span class="tier-pill">' + chkDone + " / " + chkItems.length + " 완료</span>" +
          "</div>" +
          '<div class="guide-chk-grid">' + chkHtml + "</div>" +
          renderGalleryStrip(chkBlock.images, "fast_2150", true) +
        "</section>" +

        '<div class="guide-trio-grid">' +
          '<section class="guide-info-box">' +
            "<h4>" + esc(intro.title) + "</h4>" +
            '<ul class="guide-bullet-list">' + renderCardList(intro.bullets) + "</ul>" +
            renderGalleryStrip(intro.images, "fast_intro", true) +
          "</section>" +
          '<section class="guide-info-box">' +
            "<h4>" + esc(lumina.title) + "</h4>" +
            (lumina.warning ? '<div class="guide-warn-banner">' + esc(lumina.warning) + "</div>" : "") +
            '<ul class="guide-bullet-list">' + renderCardList(lumina.bullets) + "</ul>" +
            renderGalleryStrip(lumina.images, "fast_lumina", true) +
          "</section>" +
          '<section class="guide-info-box">' +
            "<h4>" + esc(etaLoop.title) + "</h4>" +
            '<ul class="guide-bullet-list">' + renderCardList(etaLoop.bullets) + "</ul>" +
            renderGalleryStrip(etaLoop.images, "fast_eta", true) +
          "</section>" +
        "</div>" +
      "</div>"
    );
  }

  /* ==========================================================================
   * Tab 2: 18 Boss & Dungeon Practical Guides
   * ========================================================================== */

  function evaluateBossReadiness(b, spec) {
    var reqAcc = Number(b.minAcc) || 0;
    var reqEta = Number(b.minEta) || 0;
    var accGap = Math.max(0, reqAcc - spec.acc);
    var critGap = 0;
    var etaGap = Math.max(0, reqEta - spec.etaLevel);
    var missingQuests = [];
    var seedShareWarn = false;

    if (b.advisorTargetId && global.TWAdvisorEngine && typeof global.TWAdvisorEngine.diagnoseTarget === "function") {
      try {
        var diag = global.TWAdvisorEngine.diagnoseTarget(b.advisorTargetId);
        if (diag && diag.req && diag.gaps) {
          reqAcc = Number(diag.req.acc) || reqAcc;
          accGap = spec.isManual ? Math.max(0, reqAcc - spec.acc) : (Number(diag.gaps.acc) || 0);
          critGap = Number(diag.gaps.crit) || 0;
          etaGap = Number(diag.gaps.eta) || 0;
          missingQuests = Array.isArray(diag.gaps.missingQuests) ? diag.gaps.missingQuests : [];
          seedShareWarn = Boolean(diag.seedShareWarn);
        }
      } catch (_) {}
    }

    var tracker = global.TWRoutine;
    var profile = global.TWState && global.TWState.getActiveProfile();
    var buildSpec = tracker && tracker.getActiveSpec(profile);
    if (buildSpec && spec.isManual) buildSpec.acc = spec.acc;
    var content = tracker && tracker.getContent(b.id);
    if (content && !content.monster) content = tracker.getContent(b.advisorTargetId || b.questId || b.id);
    var entry = tracker && tracker.evaluateContentEntry(content, profile, buildSpec);
    var ready = Boolean(entry && entry.status === "solo_ready");
    var status = ready ? "ok" : (entry && entry.status === "party_recommended" ? "warn" : "short");
    var label = entry ? entry.badge : "판정 데이터 부족";
    if (entry) missingQuests = entry.missingQuests;

    var pills = [];
    if (reqAcc > 0) {
      pills.push({ cls: accGap === 0 ? "is-ok" : "is-gap", text: accGap === 0 ? ("명중 충족 (" + fmtNum(reqAcc) + ")") : ("명중 -" + fmtNum(accGap)) });
    }
    if (critGap > 0) {
      pills.push({ cls: "is-gap", text: "크리 -" + fmtNum(critGap) });
    }
    if (etaGap > 0) {
      pills.push({ cls: "is-gap", text: "에타 -" + fmtNum(etaGap) + "Lv" });
    } else if (reqEta > 0) {
      pills.push({ cls: "is-ok", text: "에타 충족" });
    }

    return {
      ready: ready,
      verification: tracker ? tracker.verificationLabel(entry && entry.verification) : "재검증 필요",
      status: status,
      label: label,
      pills: pills,
      missingQuests: missingQuests,
      seedShareWarn: seedShareWarn
    };
  }

  function resolveMarketPriceLabel(marketId) {
    if (!marketId) return "";
    var eok = 0;
    var found = false;
    if (global.TWMarket && typeof global.TWMarket.getEffectivePrice === "function") {
      eok = Number(global.TWMarket.getEffectivePrice(marketId)) || 0;
      if (eok > 0) found = true;
    }
    if (!found) {
      var fb = global.TW_FALLBACK_DATA && global.TW_FALLBACK_DATA.marketData;
      var items = (fb && Array.isArray(fb.items)) ? fb.items : [];
      for (var i = 0; i < items.length; i++) {
        if (items[i].id === marketId) {
          eok = Number(items[i].avgEok) || 0;
          if (eok > 0) found = true;
          break;
        }
      }
    }
    if (!found || eok <= 0) return "";
    return eok >= 1 ? (eok.toFixed(1) + "억") : (Math.round(eok * 10000).toLocaleString("ko-KR") + "만");
  }

  var GRADE_META = {
    jackpot: { label: "대박", cls: "is-jackpot" },
    steady: { label: "시드", cls: "is-steady" },
    essential: { label: "필수", cls: "is-essential" }
  };

  function renderBossViewHtml(data, renderCombatButtons) {
    resetRegistry();
    var bosses = (data && data.bosses) || [];
    var spec = getActiveSpec();
    var q = _state.bossSearch.trim().toLowerCase();

    var evalCache = {};
    bosses.forEach(function (b) {
      evalCache[b.id] = evaluateBossReadiness(b, spec);
    });

    var filtered = bosses.filter(function (b) {
      if (_state.accBracket !== "all" && b.accBracket !== _state.accBracket) return false;
      var ev = evalCache[b.id];
      if (_state.onlyReachable && !ev.ready) return false;
      if (_state.onlyJackpot) {
        var hasJackpot = Array.isArray(b.valuableDrops) && b.valuableDrops.some(function (d) { return d.grade === "jackpot"; });
        if (!hasJackpot) return false;
      }
      if (q) {
        var dropText = (b.valuableDrops || []).map(function (d) { return d.name + " " + d.note; }).join(" ");
        var mkText = (b.beginnerMustKnow || []).join(" ");
        var hay = [
          b.name, b.tierTag, b.warpPath, b.weeklyReward, b.quickPattern,
          (b.prepItems || []).join(" "), (b.mechanics || []).join(" "), b.tips || "",
          dropText, mkText
        ].join(" ").toLowerCase();
        if (hay.indexOf(q) < 0) return false;
      }
      return true;
    });

    var filterPills = BRACKET_FILTERS.map(function (f) {
      var act = f.key === _state.accBracket;
      var count = f.key === "all" ? bosses.length : bosses.filter(function (b) { return b.accBracket === f.key; }).length;
      var label = f.key === "all" ? ("전체 (" + count + ")") : f.label;
      return '<button type="button" class="chip' + (act ? " active" : "") + '" data-gb-bracket="' + esc(f.key) + '">' + esc(label) + "</button>";
    }).join("");

    var extraFilterPills =
      '<button type="button" class="chip' + (_state.onlyReachable ? " active" : "") + '" data-gb-action="toggle-reachable">내 스펙 진입 가능만</button>' +
      '<button type="button" class="chip' + (_state.onlyJackpot ? " active" : "") + '" data-gb-action="toggle-jackpot">대박 득템</button>' +
      '<button type="button" class="chip' + (_state.compactMode ? " active" : "") + '" data-gb-action="toggle-compact" aria-pressed="' + String(Boolean(_state.compactMode)) + '">' + (_state.compactMode ? "펼쳐 보기" : "콤팩트 보기") + "</button>";

    var cards = filtered.length === 0
      ? '<div class="items-empty">검색/필터 조건에 맞는 보스 공략이 없습니다.</div>'
      : '<div class="guide-boss-grid is-rich' + (_state.compactMode ? " gb-compact-mode" : "") + '">' + filtered.map(function (b) {
          var c = b.cutline || {};
          var ev = evalCache[b.id];
          var isFocused = _state.highlightedBossId && _state.highlightedBossId === b.id;
          var isCardExpanded = !_state.compactMode || Boolean(_state.expandedBossIds[b.id]) || Boolean(isFocused);
          var isCompactShell = _state.compactMode && !isCardExpanded;

          if (isCompactShell) {
            var topDrops = (Array.isArray(b.valuableDrops) ? b.valuableDrops : []).slice(0, 2);
            var topDropHtml = topDrops.map(function (d) {
              var gm0 = GRADE_META[d.grade] || GRADE_META.essential;
              return '<span class="gb-grade-pill ' + gm0.cls + '">' + esc(gm0.label + " · " + d.name) + "</span>";
            }).join("");
            var tipOne = (Array.isArray(b.beginnerMustKnow) && b.beginnerMustKnow[0])
              ? b.beginnerMustKnow[0]
              : (b.quickPattern || b.tips || "");
            return (
              '<article id="guide-boss-card-' + esc(b.id) + '" class="guide-boss-card is-rich is-compact' + (isFocused ? " is-focused" : "") + '" data-gb-toggle-card="' + esc(b.id) + '" role="button" tabindex="0" aria-expanded="false">' +
                '<div class="gb-compact-head">' +
                  '<div class="gb-compact-title-wrap">' +
                    '<span class="tier-pill">' + esc(b.tierTag) + "</span>" +
                    "<h3>" + esc(b.name) + "</h3>" +
                  "</div>" +
                  '<div class="gb-compact-right">' +
                    '<span class="guide-ms-status ' + (ev.ready ? "is-ok" : "is-short") + '">' + esc(ev.label) + "</span>" +
                    '<span class="tier-pill">' + esc(ev.verification) + "</span>" +
                    '<span class="gb-compact-chevron">▾</span>' +
                  "</div>" +
                "</div>" +
                '<div class="gb-compact-meta">' +
                  '<span>명중 <strong>' + esc(c.acc || "-") + "</strong></span>" +
                  topDropHtml +
                "</div>" +
                (tipOne ? '<p class="gb-compact-tip">' + esc(tipOne) + "</p>" : "") +
              "</article>"
            );
          }
          var prepHtml = (b.prepItems || []).map(function (p) {
            return '<span class="guide-prep-chip">' + esc(p) + "</span>";
          }).join("");
          var mech = (b.mechanics || []).map(function (m) { return "<li>" + esc(m) + "</li>"; }).join("");
          var videosHtml = renderVideosSection(b.videos, b.name, false);
          var galleryHtml = renderGalleryStrip(b.images, "boss_" + b.id, false);

          // ① Live readiness verdict box
          var vPillsHtml = ev.pills.map(function (p) {
            return '<span class="gb-vpill ' + p.cls + '">' + esc(p.text) + "</span>";
          }).join("");
          var qMissHtml = (ev.missingQuests || []).map(function (qid) {
            return '<button type="button" class="gb-vpill is-quest" data-guide-action="jump-quest" data-quest-id="' + esc(qid) + '">선행 미완료 →</button>';
          }).join("");
          var seedWarnHtml = ev.seedShareWarn ? '<span class="gb-vpill is-gap">SEED 28억 공유</span>' : "";
          var verdictBoxHtml =
            '<div class="gb-verdict-box is-' + ev.status + '">' +
              '<div class="gb-verdict-head">' +
                '<strong>' + esc(ev.label) + "</strong>" +
                '<span>' + esc(spec.sourceLabel) + " · 명중 " + fmtNum(spec.acc) + " · 에타 " + (spec.etaLevel > 0 ? ("Lv." + fmtNum(spec.etaLevel)) : "Lv.0 (미개방)") + "</span>" +
              "</div>" +
              '<div class="gb-verdict-pills">' + vPillsHtml + qMissHtml + seedWarnHtml + "</div>" +
            "</div>";

          // ② Beginner 3-line must-know box
          var mustKnow = Array.isArray(b.beginnerMustKnow) ? b.beginnerMustKnow : [];
          var mustKnowHtml = mustKnow.length
            ? ('<div class="gb-mustknow-box">' +
                '<span class="guide-sub-lbl">초보자 핵심 생존 · 진행 3줄 요약</span>' +
                '<ol class="gb-mustknow-list">' +
                  mustKnow.map(function (line) { return "<li>" + esc(line) + "</li>"; }).join("") +
                "</ol>" +
              "</div>")
            : "";

          // ③ Valuable drops & live market price box
          var drops = Array.isArray(b.valuableDrops) ? b.valuableDrops : [];
          var dropsHtml = drops.length
            ? ('<div class="gb-drops-box">' +
                '<span class="guide-sub-lbl">돈 되는 득템 · 버리지 말아야 할 템</span>' +
                '<div class="gb-drop-list">' +
                  drops.map(function (d) {
                    var gm = GRADE_META[d.grade] || GRADE_META.essential;
                    var priceTxt = resolveMarketPriceLabel(d.marketId);
                    var priceBtn = priceTxt
                      ? '<button type="button" class="gb-market-pill" data-gb-market="' + esc(d.marketId) + '" title="시세 탭에서 보기">시세 ~' + esc(priceTxt) + "</button>"
                      : "";
                    return (
                      '<div class="gb-drop-row">' +
                        '<div class="gb-drop-main">' +
                          '<span class="gb-grade-pill ' + gm.cls + '">' + esc(gm.label) + "</span>" +
                          '<strong>' + (global.TWItemEncyclopedia ? global.TWItemEncyclopedia.itemLink(d.name) : esc(d.name)) + "</strong>" +
                          '<span class="gb-action-tag">' + esc(d.action || "") + "</span>" +
                          (global.TWItemEncyclopedia && global.TWItemEncyclopedia.isGoalDrop(d.name) ?
                            '<span class="gb-action-tag">목표 필요</span>' : "") +
                          priceBtn +
                        "</div>" +
                        (d.note ? '<small class="gb-drop-note">' + esc(d.note) + "</small>" : "") +
                      "</div>"
                    );
                  }).join("") +
                "</div>" +
              "</div>")
            : "";

          return (
            '<article id="guide-boss-card-' + esc(b.id) + '" class="guide-boss-card is-rich' + (isFocused ? " is-focused" : "") + '">' +
              '<div class="guide-boss-head">' +
                '<div>' +
                  '<div class="guide-boss-tags">' +
                    '<span class="tier-pill">' + esc(b.tierTag) + "</span>" +
                    '<span class="guide-ms-status ' + (ev.ready ? "is-ok" : "is-short") + '">' + esc(ev.label) + "</span>" +
                    '<span class="tier-pill">' + esc(ev.verification) + "</span>" +
                  "</div>" +
                  "<h3>" + esc(b.name) + "</h3>" +
                "</div>" +
                (_state.compactMode ? '<button type="button" class="btn btn-sm" data-gb-toggle-card="' + esc(b.id) + '" aria-expanded="true">접기 ▴</button>' : "") +
              "</div>" +

              verdictBoxHtml +
              mustKnowHtml +
              dropsHtml +

              '<div class="guide-warp-bar">' +
                '<div><em>진입 경로</em><strong>' + esc(b.warpPath || "-") + "</strong></div>" +
                '<div><em>주간 보상</em><strong>' + esc(b.weeklyReward || "-") + "</strong></div>" +
              "</div>" +

              '<div class="guide-cutline-row">' +
                '<span class="buff-fact-pill"><em>명중</em><b>' + esc(c.acc) + "</b></span>" +
                '<span class="buff-fact-pill"><em>크리</em><b>' + esc(c.crit) + "</b></span>" +
                '<span class="buff-fact-pill is-accent"><em>관통 계수</em><b>' + esc(c.coeff) + "</b></span>" +
                '<span class="buff-fact-pill"><em>권장 에타</em><b>' + esc(c.etaLv) + "</b></span>" +
              "</div>" +

              (prepHtml ? '<div class="guide-prep-wrap"><span class="guide-sub-lbl">준비물 · 도핑</span><div class="guide-prep-chips">' + prepHtml + "</div></div>" : "") +

              (b.quickPattern
                ? '<div class="guide-quick-pattern"><em>10초 핵심 패턴</em><strong>' + esc(b.quickPattern) + "</strong></div>"
                : "") +

              '<ul class="guide-bullet-list">' + mech + "</ul>" +
              (b.tips ? '<p class="guide-boss-tip">' + esc(b.tips) + "</p>" : "") +

              videosHtml +

              (galleryHtml
                ? '<div class="guide-gallery-wrap"><span class="guide-sub-lbl">실전 스크린샷 (' + b.images.length + "장 · 클릭 확대)</span>" + galleryHtml + "</div>"
                : "") +

              '<div class="guide-link-row">' +
                (renderCombatButtons ? renderCombatButtons(b) : "") +
                '<button type="button" class="btn btn-sm btn-soft" data-guide-action="open-calc" data-calc-tab="hit">명중 컷라인 확인</button>' +
                '<button type="button" class="btn btn-sm btn-soft" data-guide-action="open-calc" data-calc-tab="damage">대미지 관통 점검</button>' +
                (b.questId ? '<button type="button" class="btn btn-sm btn-ghost" data-guide-action="jump-quest" data-quest-id="' + esc(b.questId) + '">선행 퀘스트</button>' : "") +
              "</div>" +
            "</article>"
          );
        }).join("") + "</div>";

    return (
      '<div class="guide-shell" data-guide-mode="boss">' +
        '<section class="calc-top-bar buff-top-bar">' +
          '<div class="calc-top-row">' +
            '<div class="calc-top-title">' +
              '<span class="calc-eyebrow">실시간 스펙 판정 · 초보자 3줄 생존 · 대박 득템 시세 연동 (총 ' + bosses.length + "종)</span>" +
              "<h2>보스 · 던전 올인원 실전 공략</h2>" +
            "</div>" +
            '<div class="calc-top-controls">' +
              '<input type="text" id="guideBossSearch" class="search-input info-search-input" value="' + esc(_state.bossSearch) + '" placeholder="보스명, 기믹, 득템, 준비물 검색" />' +
              '<span class="muted-note"><strong>' + filtered.length + "</strong> / " + bosses.length + "종</span>" +
            "</div>" +
          "</div>" +
          '<div class="guide-boss-filter-bar">' + filterPills + extraFilterPills + '<span class="muted-note" style="margin-left:auto;">적용 명중 <strong>' + fmtNum(spec.acc) + "</strong></span></div>" +
        "</section>" +
        cards +
      "</div>"
    );
  }

  /* ==========================================================================
   * Tab 3: Eclipse Equipment Crafting & Gathering/Brewing License
   * ========================================================================== */

  function renderEclipseCraftHtml(data, checks) {
    resetRegistry();
    var ec = (data && data.eclipseCraft) || {};
    var pSets = ec.prioritySets || {};
    var activeSet = pSets[_state.craftMode] || pSets.magicDef4 || { label: "마방 4신기", subtitle: "", order: [] };

    var orderHtml = (activeSet.order || []).map(function (o) {
      return (
        '<div class="guide-order-item">' +
          '<strong>' + esc(o.part) + "</strong>" +
          "<span>" + esc(o.note) + "</span>" +
        "</div>"
      );
    }).join("");

    var basePathsHtml = (ec.basePaths || []).map(function (bp) {
      var pts = (bp.points || []).map(function (pt) { return "<li>" + esc(pt) + "</li>"; }).join("");
      return (
        '<article class="guide-info-box">' +
          '<span class="tier-pill">' + esc(bp.badge) + "</span>" +
          "<h4>" + esc(bp.title) + "</h4>" +
          "<p>" + esc(bp.desc) + "</p>" +
          '<ul class="guide-bullet-list">' + pts + "</ul>" +
        "</article>"
      );
    }).join("");

    var roula = ec.roulaNegotiation || { title: "", steps: [] };
    var roulaStepsHtml = (roula.steps || []).map(function (st, idx) {
      return "<li><strong>" + (idx + 1) + ".</strong> " + esc(st) + "</li>";
    }).join("");

    var licSteps = ec.licenseSteps || [];
    var licDone = licSteps.filter(function (s) { return Boolean(checks && checks[s.id]); }).length;
    var licHtml = licSteps.map(function (s) {
      var done = Boolean(checks && checks[s.id]);
      return (
        '<label class="guide-chk-item' + (done ? " is-done" : "") + '">' +
          '<input type="checkbox" data-guide-check="' + esc(s.id) + '"' + (done ? " checked" : "") + " />" +
          '<div><span class="guide-stage-pill">' + esc(s.level) + "</span> <strong>" + esc(s.title) + "</strong><p>" + esc(s.detail) + "</p></div>" +
        "</label>"
      );
    }).join("");

    var fragRows = (ec.partFragments || []).map(function (f) {
      return "<tr><td><strong>" + esc(f.part) + "</strong></td><td>" + esc(f.fragment) + "</td><td>" + esc(f.note) + "</td></tr>";
    }).join("");

    var enhHtml = (ec.enhanceOrder || []).map(function (e) {
      return (
        '<div class="guide-order-item">' +
          '<span class="guide-stage-pill">' + esc(e.step) + "</span> " +
          "<strong>" + esc(e.title) + "</strong>" +
          "<span>" + esc(e.detail) + "</span>" +
        "</div>"
      );
    }).join("");

    return (
      '<div class="guide-shell" data-guide-mode="eclipse_craft">' +
        '<section class="calc-top-bar buff-top-bar">' +
          '<div class="calc-top-row">' +
            '<div class="calc-top-title">' +
              '<span class="calc-eyebrow">마방 4신기 · 일반 3신기 · 로울라 20% 협상 · 채집/조제 1~6렙</span>' +
              "<h2>" + esc(ec.title || "이클립스 장비 제작 가이드") + "</h2>" +
            "</div>" +
            '<div class="calc-top-controls">' +
              '<div class="view-mode-toggle guide-craft-toggle">' +
                '<button type="button" class="view-mode-btn' + (_state.craftMode === "magicDef4" ? " is-active" : "") + '" data-gb-craft-mode="magicDef4">마방 4신기</button>' +
                '<button type="button" class="view-mode-btn' + (_state.craftMode === "normal3" ? " is-active" : "") + '" data-gb-craft-mode="normal3">일반 3신기</button>' +
              "</div>" +
            "</div>" +
          "</div>" +
          '<p class="muted-note" style="margin-top:6px;"><strong>' + esc(activeSet.label) + "</strong> — " + esc(activeSet.subtitle) + "</p>" +
          '<div class="guide-order-grid">' + orderHtml + "</div>" +
        "</section>" +

        '<div class="guide-craft-grid">' + basePathsHtml + "</div>" +

        '<section class="guide-roula-box">' +
          '<div class="guide-chk-head">' +
            '<div><span class="calc-eyebrow">핵심 절약 루트 (필수 숙지)</span><h3>' + esc(roula.title) + "</h3></div>" +
            '<span class="tier-pill">20% 할인</span>' +
          "</div>" +
          '<ul class="guide-roula-list">' + roulaStepsHtml + "</ul>" +
        "</section>" +

        '<section class="guide-checklist-card">' +
          '<div class="guide-chk-head">' +
            '<div><span class="calc-eyebrow">채집 · 조제 라이센스 체크리스트</span><h3>1~6레벨 단계별 진행표</h3></div>' +
            '<span class="tier-pill">' + licDone + " / " + licSteps.length + " 완료</span>" +
          "</div>" +
          (ec.licenseWarning ? '<div class="guide-warn-banner is-danger">' + esc(ec.licenseWarning) + "</div>" : "") +
          '<div class="guide-chk-grid">' + licHtml + "</div>" +
        "</section>" +

        '<div class="sim-two-col">' +
          '<section class="info-table-card">' +
            "<h3>부위별 가짜 달여왕 파편 (8종)</h3>" +
            '<div class="info-data-table-wrap"><table class="info-data-table"><thead><tr><th>부위</th><th>재료</th><th>비고</th></tr></thead><tbody>' + fragRows + "</tbody></table></div>" +
            (ec.isolletNote ? '<div class="guide-warn-banner" style="margin-top:10px;">' + esc(ec.isolletNote) + "</div>" : "") +
          "</section>" +
          '<section class="info-table-card">' +
            "<h3>제작 완료 후 마감 4단계</h3>" +
            '<div class="guide-order-stack">' + enhHtml + "</div>" +
            '<div class="guide-link-row" style="margin-top:10px;">' +
              '<button type="button" class="btn btn-sm btn-soft" data-guide-action="open-calc" data-calc-tab="equipment">장비 재료 계산기</button>' +
              '<button type="button" class="btn btn-sm btn-soft" data-guide-action="open-calc" data-calc-tab="encrypt">인크립트 최적화</button>' +
            "</div>" +
          "</section>" +
        "</div>" +

        '<section class="info-table-card">' +
          "<h3>제작 · 호감도 · 조제 · 강화 전 과정 스크린샷 (" + ((ec.images || []).length) + "장 · 클릭 확대)</h3>" +
          renderGalleryStrip(ec.images, "eclipse_craft_all", false) +
        "</section>" +

        renderGatheringBrewingHtml(ec.gatheringBrewingFull) +
        renderAquilusPitaHtml(ec.aquilusPitaGuide) +
      "</div>"
    );
  }

  function renderGatheringBrewingHtml(gb) {
    if (!gb) return "";
    var gSteps = (gb.gatherSteps || []).map(function (s) { return "<li>" + esc(s) + "</li>"; }).join("");
    var bSteps = (gb.brewSteps || []).map(function (s) { return "<li>" + esc(s) + "</li>"; }).join("");
    var mapRows = (gb.maps || []).map(function (m) {
      return "<tr><td><strong>" + esc(m.item) + "</strong></td><td>" + esc(m.map) + "</td><td>" + esc(m.warp) + "</td></tr>";
    }).join("");
    return (
      '<section class="guide-checklist-card">' +
        '<div class="guide-chk-head">' +
          '<div><span class="calc-eyebrow">공략 6편 기반 완전판</span><h3>' + esc(gb.title) + "</h3></div>" +
          '<span class="tier-pill">채집맵 7곳</span>' +
        "</div>" +
        '<div class="guide-craft-grid">' +
          '<div class="guide-info-box"><h4>채집 Lv.4~6</h4><ul class="guide-bullet-list">' + gSteps + "</ul></div>" +
          '<div class="guide-info-box"><h4>조제 Lv.1~6</h4><ul class="guide-bullet-list">' + bSteps + "</ul></div>" +
        "</div>" +
        (gb.wolA ? '<div class="guide-warn-banner">' + esc(gb.wolA) + "</div>" : "") +
        '<div class="info-data-table-wrap"><table class="info-data-table"><thead><tr><th>채집 품목</th><th>맵</th><th>이동 경로</th></tr></thead><tbody>' + mapRows + "</tbody></table></div>" +
        renderGalleryStrip(gb.images, "ec_gather_full", true) +
      "</section>"
    );
  }

  function renderAquilusPitaHtml(ap) {
    if (!ap) return "";
    var partRows = (ap.parts || []).map(function (p) {
      return "<tr><td><strong>" + esc(p.part) + "</strong></td><td>" + esc(p.fragment) + "</td><td>" + esc(p.opt) + "</td><td>" + esc(p.ability) + "</td><td>" + esc(p.cost) + "</td></tr>";
    }).join("");
    var pitaSteps = (ap.pitaSteps || []).map(function (s, i) {
      return "<li><strong>" + (i + 1) + ".</strong> " + esc(s) + "</li>";
    }).join("");
    return (
      '<section class="guide-checklist-card">' +
        '<div class="guide-chk-head">' +
          '<div><span class="calc-eyebrow">공략 7편 기반 직작 가이드</span><h3>' + esc(ap.title) + "</h3></div>" +
          '<span class="tier-pill">아퀼 6부위 · 피타</span>' +
        "</div>" +
        (ap.upgradeOrder ? '<div class="guide-quick-pattern"><em>노버닝 스펙업 순서</em><strong>' + esc(ap.upgradeOrder) + "</strong></div>" : "") +
        '<div class="info-data-table-wrap"><table class="info-data-table"><thead><tr><th>부위</th><th>프시키 파편</th><th>필수 부가옵션</th><th>어빌리티</th><th>예상 시드</th></tr></thead><tbody>' + partRows + "</tbody></table></div>" +
        '<div class="guide-roula-box"><h4 style="margin:0 0 6px;">노작 페어리피타 무기 강화 순서</h4><ul class="guide-roula-list">' + pitaSteps + "</ul></div>" +
        renderGalleryStrip(ap.images, "ec_aquilus_pita", true) +
      "</section>"
    );
  }

  /* ==========================================================================
   * Lightbox Overlay (Prev / Next / Close / ESC)
   * ========================================================================== */

  function ensureLightboxEl() {
    var existing = document.getElementById("guideLightbox");
    if (existing) return existing;
    var el = document.createElement("div");
    el.id = "guideLightbox";
    el.className = "guide-lightbox-backdrop";
    el.setAttribute("role", "dialog");
    el.setAttribute("aria-modal", "true");
    el.setAttribute("aria-label", "가이드 스크린샷 확대 보기");
    document.body.appendChild(el);

    if (!_lbBound) {
      _lbBound = true;
      el.addEventListener("click", function (e) {
        if (e.target === el || e.target.closest("[data-gb-lb='close']")) {
          closeLightbox();
        } else if (e.target.closest("[data-gb-lb='prev']")) {
          stepLightbox(-1);
        } else if (e.target.closest("[data-gb-lb='next']")) {
          stepLightbox(1);
        } else if (e.target.closest("[data-gb-lb='zoom-in']")) {
          adjustLightboxZoom(1);
        } else if (e.target.closest("[data-gb-lb='zoom-out']")) {
          adjustLightboxZoom(-1);
        } else if (e.target.closest("[data-gb-lb='zoom-reset']")) {
          setLightboxZoom(1);
        } else if (e.target.closest("[data-gb-lb='zoom-toggle']")) {
          var cur = (_state.lightbox && _state.lightbox.zoom) || 1;
          setLightboxZoom(cur > 1.05 ? 1 : 1.75);
        }
      });
    }
    if (!_lbKeyBound && typeof document.addEventListener === "function") {
      _lbKeyBound = true;
      document.addEventListener("keydown", function (e) {
        if (!_state.lightbox) return;
        if (e.key === "ArrowLeft") {
          e.preventDefault();
          stepLightbox(-1);
        } else if (e.key === "ArrowRight") {
          e.preventDefault();
          stepLightbox(1);
        }
      });
    }
    return el;
  }

  function setLightboxZoom(val) {
    if (!_state.lightbox) return false;
    var num = Math.max(1, Math.min(2.5, Number(val) || 1));
    _state.lightbox.zoom = Math.round(num * 100) / 100;
    renderLightbox();
    return true;
  }

  function adjustLightboxZoom(dir) {
    if (!_state.lightbox) return false;
    var cur = Number(_state.lightbox.zoom) || 1;
    var next = cur;
    if (dir > 0) {
      next = ZOOM_STEPS.find(function (z) { return z > cur + 0.01; }) || ZOOM_STEPS[ZOOM_STEPS.length - 1];
    } else {
      for (var i = ZOOM_STEPS.length - 1; i >= 0; i--) {
        if (ZOOM_STEPS[i] < cur - 0.01) { next = ZOOM_STEPS[i]; break; }
      }
      if (next === cur) next = ZOOM_STEPS[0];
    }
    return setLightboxZoom(next);
  }

  function renderLightbox() {
    var el = ensureLightboxEl();
    var lb = _state.lightbox;
    if (!lb || !lb.list || !lb.list.length) {
      el.classList.remove("open");
      el.innerHTML = "";
      return;
    }
    var item = lb.list[lb.index] || lb.list[0];
    var url = safeImgSrc(item.src);
    var total = lb.list.length;
    var zoom = Number(lb.zoom) || 1;
    var pct = Math.round(zoom * 100);
    var imgStyle = zoom > 1
      ? ' style="width:calc(min(860px, 90vw) * ' + zoom + ');max-width:none;max-height:none;"'
      : "";
    el.innerHTML =
      '<div class="guide-lightbox-dialog">' +
        '<div class="guide-lightbox-head">' +
          "<span>" + (lb.index + 1) + " / " + total + "</span>" +
          '<div class="guide-lightbox-zoom">' +
            '<button type="button" class="btn btn-sm" data-gb-lb="zoom-out" aria-label="축소">−</button>' +
            '<button type="button" class="btn btn-sm" data-gb-lb="zoom-reset" title="100%로 초기화">' + pct + "%</button>" +
            '<button type="button" class="btn btn-sm" data-gb-lb="zoom-in" aria-label="확대">+</button>' +
          "</div>" +
          '<button type="button" class="btn btn-sm" data-gb-lb="close" aria-label="확대 창 닫기">닫기 (ESC)</button>' +
        "</div>" +
        '<div class="guide-lightbox-body' + (zoom > 1 ? " is-zoomed" : "") + '">' +
          '<img class="guide-lightbox-img' + (zoom > 1 ? " is-zoomed" : "") + '" data-gb-lb="zoom-toggle" src="' + esc(url) + '" alt="' + esc(item.caption || "") + '"' + imgStyle + ' title="클릭하여 100% / 175% 전환" />' +
        "</div>" +
        '<div class="guide-lightbox-foot">' +
          '<p class="guide-lightbox-cap">' + esc(item.caption || "") + "</p>" +
          (total > 1
            ? '<div class="guide-lightbox-nav">' +
                '<button type="button" class="btn btn-sm" data-gb-lb="prev">← 이전</button>' +
                '<button type="button" class="btn btn-sm" data-gb-lb="next">다음 →</button>' +
              "</div>"
            : "") +
        "</div>" +
      "</div>";
    el.classList.add("open");
  }

  function openLightbox(galleryKey, idx) {
    var list = _galleryRegistry[galleryKey];
    if (!Array.isArray(list) || !list.length) return false;
    var safeIdx = Math.max(0, Math.min(list.length - 1, Number(idx) || 0));
    _state.lightbox = { galleryKey: galleryKey, list: list, index: safeIdx, zoom: 1 };
    renderLightbox();
    return true;
  }

  function openLightboxList(images, idx) {
    if (!Array.isArray(images) || !images.length) return false;
    var safeIdx = Math.max(0, Math.min(images.length - 1, Number(idx) || 0));
    _state.lightbox = { galleryKey: "_ext", list: images, index: safeIdx, zoom: 1 };
    renderLightbox();
    return true;
  }

  function stepLightbox(delta) {
    var lb = _state.lightbox;
    if (!lb || !lb.list || lb.list.length <= 1) return false;
    lb.index = (lb.index + delta + lb.list.length) % lb.list.length;
    lb.zoom = 1;
    renderLightbox();
    return true;
  }

  var _vmBound = false;
  var _vmOpen = false;

  function ensureVideoModalEl() {
    var existing = document.getElementById("guideVideoModal");
    if (existing) return existing;
    var el = document.createElement("div");
    el.id = "guideVideoModal";
    el.className = "guide-lightbox-backdrop";
    el.setAttribute("role", "dialog");
    el.setAttribute("aria-modal", "true");
    el.setAttribute("aria-label", "실전 공략 영상 재생");
    document.body.appendChild(el);

    if (!_vmBound) {
      _vmBound = true;
      el.addEventListener("click", function (e) {
        if (e.target === el || e.target.closest("[data-gb-vm='close']")) {
          closeVideoModal();
        }
      });
    }
    return el;
  }

  function openVideo(videoId, startSec, title) {
    if (!isValidVideoId(videoId)) return false;
    var sec = Math.max(0, Math.floor(Number(startSec) || 0));
    var watchUrl = ytWatchUrl(videoId, sec);
    if (global.location && global.location.protocol === "file:") {
      global.open(watchUrl, "_blank", "noopener,noreferrer");
      return true;
    }
    var el = ensureVideoModalEl();
    var embedUrl = ytEmbedUrl(videoId, sec);
    var label = formatStartLabel(sec, "");
    var safeTitle = title || "실전 공략 영상";
    el.innerHTML =
      '<div class="guide-lightbox-dialog gb-video-modal-dialog">' +
        '<div class="guide-lightbox-head">' +
          '<strong class="gb-video-modal-title">' + esc(safeTitle) + "</strong>" +
          '<div class="guide-lightbox-zoom">' +
            '<span class="gb-video-time-pill">' + esc(label) + "</span>" +
            '<a class="btn btn-sm btn-soft" href="' + esc(watchUrl) + '" target="_blank" rel="noopener noreferrer">유튜브에서 직접 열기 ↗</a>' +
            '<button type="button" class="btn btn-sm" data-gb-vm="close" aria-label="영상 창 닫기">닫기 (ESC)</button>' +
          "</div>" +
        "</div>" +
        '<div class="gb-video-frame-wrap">' +
          '<iframe src="' + esc(embedUrl) + '" title="' + esc(safeTitle) + '" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe>' +
        "</div>" +
        '<div class="gb-video-modal-foot">' +
          '<span>영상이 재생되지 않으면(퍼가기 제한 영상 포함) 유튜브에서 바로 시청하세요.</span>' +
          '<a class="btn btn-sm btn-soft" href="' + esc(watchUrl) + '" target="_blank" rel="noopener noreferrer">유튜브에서 바로 보기 ↗</a>' +
        "</div>" +
      "</div>";
    el.classList.add("open");
    _vmOpen = true;
    return true;
  }

  function closeVideoModal() {
    var el = document.getElementById("guideVideoModal");
    var wasOpen = _vmOpen || Boolean(el && el.classList && el.classList.contains("open"));
    _vmOpen = false;
    if (el) {
      el.classList.remove("open");
      el.innerHTML = "";
    }
    return wasOpen;
  }

  function closeLightbox() {
    var closedVm = closeVideoModal();
    if (!_state.lightbox) return closedVm;
    _state.lightbox = null;
    var el = document.getElementById("guideLightbox");
    if (el) {
      el.classList.remove("open");
      el.innerHTML = "";
    }
    return true;
  }

  /* ==========================================================================
   * Deep-Jump & Event Delegation Helpers
   * ========================================================================== */

  function focusBoss(bossId, bossesList) {
    var targetId = bossId === "eclipse_6" ? "eclipse_rokagos" : String(bossId || "");
    var target = (bossesList || []).find(function (b) { return b.id === targetId; });
    _state.bossSearch = "";
    if (bossId === "eclipse_6") {
      _state.accBracket = "eclipse6";
    } else if (target && target.accBracket) {
      _state.accBracket = "all";
    } else {
      _state.accBracket = "all";
    }
    _state.highlightedBossId = target ? target.id : "";
    if (target) {
      _state.expandedBossIds[target.id] = true;
    }

    if (_focusTimer) {
      try { global.clearTimeout(_focusTimer); } catch (_) {}
    }
    _focusTimer = global.setTimeout(function () {
      _state.highlightedBossId = "";
      var card = document.getElementById("guide-boss-card-" + (target ? target.id : ""));
      if (card) card.classList.remove("is-focused");
    }, 3000);

    return target ? target.id : "";
  }

  function scrollToBossCard(bossId) {
    if (!bossId || typeof document === "undefined") return;
    global.requestAnimationFrame(function () {
      var card = document.getElementById("guide-boss-card-" + bossId);
      if (card && typeof card.scrollIntoView === "function") {
        card.scrollIntoView({ behavior: "smooth", block: "center" });
      }
    });
  }

  function handleClick(e, hooks) {
    var h = hooks || {};
    if (e.target.closest(".gb-video-ext") || e.target.closest(".gb-videos-more")) {
      return false;
    }
    var toggleCardBtn = e.target.closest("[data-gb-toggle-card]");
    if (toggleCardBtn && !e.target.closest("[data-gb-video]") && !e.target.closest("[data-gb-zoom]") && !e.target.closest("[data-gb-market]") && !e.target.closest("[data-guide-action]")) {
      toggleBossCardExpand(toggleCardBtn.dataset.gbToggleCard);
      if (typeof h.onRefresh === "function") h.onRefresh();
      return true;
    }
    var vidBtn = e.target.closest("[data-gb-video]");
    if (vidBtn) {
      openVideo(vidBtn.dataset.videoId, Number(vidBtn.dataset.startSec) || 0, vidBtn.dataset.videoTitle || "");
      return true;
    }
    var zoomBtn = e.target.closest("[data-gb-zoom]");
    if (zoomBtn) {
      openLightbox(zoomBtn.dataset.gbZoom, zoomBtn.dataset.gbIdx);
      return true;
    }
    var brBtn = e.target.closest("[data-gb-bracket]");
    if (brBtn) {
      _state.accBracket = brBtn.dataset.gbBracket;
      if (typeof h.onRefresh === "function") h.onRefresh();
      return true;
    }
    var cmBtn = e.target.closest("[data-gb-craft-mode]");
    if (cmBtn) {
      _state.craftMode = cmBtn.dataset.gbCraftMode === "normal3" ? "normal3" : "magicDef4";
      if (typeof h.onRefresh === "function") h.onRefresh();
      return true;
    }
    var openBossBtn = e.target.closest("[data-gb-open-boss]");
    if (openBossBtn) {
      if (typeof h.onOpenBoss === "function") h.onOpenBoss(openBossBtn.dataset.gbOpenBoss);
      return true;
    }
    var mkBtn = e.target.closest("[data-gb-market]");
    if (mkBtn) {
      var mid = mkBtn.dataset.gbMarket;
      if (global.TWNav && typeof global.TWNav.triggerRouteById === "function") {
        global.TWNav.triggerRouteById("market-prices");
      }
      if (global.TWMarket && typeof global.TWMarket.focusItem === "function" && mid) {
        global.TWMarket.focusItem(mid);
      }
      return true;
    }
    var actBtn = e.target.closest("[data-gb-action]");
    if (actBtn) {
      var act = actBtn.dataset.gbAction;
      if (act === "reset-acc") {
        _state.manualAcc = null;
        if (typeof h.onRefresh === "function") h.onRefresh();
        return true;
      }
      if (act === "toggle-reachable") {
        _state.onlyReachable = !_state.onlyReachable;
        if (typeof h.onRefresh === "function") h.onRefresh();
        return true;
      }
      if (act === "toggle-jackpot") {
        _state.onlyJackpot = !_state.onlyJackpot;
        if (typeof h.onRefresh === "function") h.onRefresh();
        return true;
      }
      if (act === "toggle-compact") {
        setCompactMode(!_state.compactMode);
        if (typeof h.onRefresh === "function") h.onRefresh();
        return true;
      }
    }
    return false;
  }

  function setCompactMode(on) {
    _state.compactMode = Boolean(on);
    if (!_state.compactMode) _state.expandedBossIds = {};
    return _state.compactMode;
  }

  function toggleBossCardExpand(bossId) {
    if (!bossId) return false;
    if (_state.expandedBossIds[bossId]) {
      delete _state.expandedBossIds[bossId];
      return false;
    }
    _state.expandedBossIds[bossId] = true;
    return true;
  }

  function handleInput(e, hooks) {
    var h = hooks || {};
    if (e.target.id === "guideBossSearch") {
      var pos = e.target.selectionStart;
      _state.bossSearch = e.target.value;
      if (typeof h.onRefresh === "function") h.onRefresh();
      var next = document.getElementById("guideBossSearch");
      if (next) {
        next.focus();
        try { next.setSelectionRange(pos, pos); } catch (_) {}
      }
      return true;
    }
    if (e.target.id === "guideManualAccInput") {
      var raw = String(e.target.value || "").trim();
      _state.manualAcc = raw === "" ? null : Number(raw);
      if (typeof h.onRefresh === "function") h.onRefresh();
      var n2 = document.getElementById("guideManualAccInput");
      if (n2) {
        n2.focus();
        try { var len = n2.value.length; n2.setSelectionRange(len, len); } catch (_) {}
      }
      return true;
    }
    return false;
  }

  function getState() {
    return Object.assign({}, _state);
  }

  global.TWGuideBeginner = {
    BRACKET_FILTERS: BRACKET_FILTERS,
    renderFastRouteTopHtml: renderFastRouteTopHtml,
    renderBossViewHtml: renderBossViewHtml,
    renderEclipseCraftHtml: renderEclipseCraftHtml,
    openLightbox: openLightbox,
    openLightboxList: openLightboxList,
    setLightboxZoom: setLightboxZoom,
    adjustLightboxZoom: adjustLightboxZoom,
    stepLightbox: stepLightbox,
    closeLightbox: closeLightbox,
    openVideo: openVideo,
    closeVideoModal: closeVideoModal,
    renderVideosSection: renderVideosSection,
    ytWatchUrl: ytWatchUrl,
    focusBoss: focusBoss,
    scrollToBossCard: scrollToBossCard,
    handleClick: handleClick,
    handleInput: handleInput,
    setCompactMode: setCompactMode,
    toggleBossCardExpand: toggleBossCardExpand,
    getState: getState
  };
})(window);
