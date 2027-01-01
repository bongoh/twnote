/* TalesWeaver DB - Global Spotlight Search (Ctrl+K) + Glossary + Drop Source Reverse Lookup
 * Searches 7 categories: glossary, drop, market, quest, boss, item, guide.
 * Plain global script (window.TWGlobalSearch) compatible with file:// and static hosting.
 */
(function (global) {
  "use strict";

  var CATS = [
    { id: "all", label: "전체" },
    { id: "glossary", label: "용어·약어" },
    { id: "drop", label: "수급처" },
    { id: "market", label: "거래·시세" },
    { id: "quest", label: "퀘스트" },
    { id: "boss", label: "보스" },
    { id: "item", label: "장비·아이템" },
    { id: "guide", label: "가이드" }
  ];

  var CAT_LABEL = {
    glossary: "용어",
    drop: "수급처",
    market: "시세",
    quest: "퀘스트",
    boss: "보스",
    item: "장비",
    catalog: "도감",
    guide: "가이드"
  };

  var GUIDE_ENTRIES = [
    { id: "g_newbie", title: "0→310 쌩뉴비 육성 가이드", subTab: "newbie", keywords: "뉴비 0 310 레벨업 버닝 도약 네냐플 강의 신뢰작 디르웬", desc: "STEP 1~9, 버닝+도약 트랙, 치트시트, 예산별 장비 로드맵" },
    { id: "g_specup", title: "빠른 성장 · 진입 루트", subTab: "specup", keywords: "스펙업 진입 루트 명중 마일스톤 2150 체크리스트", desc: "내 명중 기준 도달 가능한 던전 · 2,150 5단계 체크리스트" },
    { id: "g_boss", title: "보스 · 던전 실전 공략", subTab: "boss", keywords: "보스 던전 패턴 공략 즉사기 준비물", desc: "26종 보스 패턴 요약 · 스크린샷 확대 뷰어" },
    { id: "g_eclipse", title: "이클립스 · 아퀼 제작법", subTab: "eclipse_craft", keywords: "이클립스 제작 아퀼 제작 재료 조합", desc: "부위별 제작 순서 및 재료 정리" },
    { id: "g_moncard", title: "몬스터카드 제작 가이드", subTab: "moncard", keywords: "몬카 몬스터카드 조합냥이 11랭 금카 재뽑", desc: "19캐릭터 × 4모드 맞춤 옵션 & 확률 계산" }
  ];

  var ETA_ENTRIES = [
    { id: "eta_rank", title: "에타 순위", subTab: "ranking", keywords: "에타 에타순위 랭킹 에타랭킹 하이아칸 네냐플 정수 획득정수", desc: "서버별 에타 랭킹, 순위·정수 변동 및 유저별 성장 이력" },
    { id: "eta_watch", title: "에타 성장 추적 (클럽원 · 내 캐릭터)", subTab: "watch", keywords: "에타 에타성장 성장추적 에타추적 클럽원 엑셀 CSV 수동기록", desc: "다중 아이디 붙여넣기, 기간별 성장량 비교 및 CSV 내려받기" },
    { id: "eta_new", title: "에타 진입 · 이탈 · 닉변 추정", subTab: "newcomers", keywords: "에타 진입이탈 에타진입 에타이탈 에타닉변 닉변 아이디변경 신규 복귀", desc: "전일 대비 닉네임 변경 추정 · 신규 진입 · 순위 이탈 추적" },
    { id: "eta_pop", title: "에타 인구 통계 (19캐릭터)", subTab: "population", keywords: "에타 에타인구 인구통계 점유율 캐릭터순위 메타 직업추천", desc: "서버·에타 구간별 19캐릭터 활성 인구 추이 차트" },
    { id: "eta_brk", title: "에타 돌파 기록 (라피스 · 설계자의 반지)", subTab: "breakthrough", keywords: "에타 에타돌파 돌파 라피스 설계자의반지 21 41 61 81 91", desc: "구간별 돌파 인원 및 라피스·설계자의 반지 소모량 집계" }
  ];

  var _sources = {
    glossaryDrops: null,
    marketData: null,
    quests: [],
    items: [],
    guideData: null,
    newbieGuide: null
  };

  var _cbs = {
    onNavigateRoute: function () {},
    onSelectQuest: function () {},
    onOpenBoss: function () {},
    onOpenItem: function () {},
    onOpenMarketItem: function () {},
    onOpenGuideTab: function () {},
    onOpenEtaTab: function () {},
    onClose: function () {}
  };

  var _ui = {
    query: "",
    cat: "all",
    selectedIdx: 0,
    lastResults: []
  };

  var _bound = false;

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

  function norm(str) {
    return String(str || "").toLowerCase().replace(/\s+/g, "");
  }

  function scoreEntry(qNorm, title, aliases, body, baseBoost) {
    if (!qNorm) return 0;
    var tNorm = norm(title);
    var score = 0;
    if (tNorm === qNorm) score = 170;
    else if (tNorm.indexOf(qNorm) === 0) score = 113;
    else if (tNorm.indexOf(qNorm) >= 0) score = 95;

    if (Array.isArray(aliases)) {
      for (var i = 0; i < aliases.length; i++) {
        var aNorm = norm(aliases[i]);
        if (!aNorm) continue;
        if (aNorm === qNorm) score = Math.max(score, 145);
        else if (aNorm.indexOf(qNorm) === 0) score = Math.max(score, 112);
        else if (aNorm.indexOf(qNorm) >= 0) score = Math.max(score, 94);
      }
    }
    if (score === 0 && norm(body).indexOf(qNorm) >= 0) {
      score = 30;
    }
    return score > 0 ? score + (baseBoost || 0) / 100 : 0;
  }

  function fmtEok(val) {
    var n = Number(val);
    if (!Number.isFinite(n) || n <= 0) return "";
    if (n >= 1) return (Math.round(n * 10) / 10).toLocaleString("ko-KR") + "억";
    return Math.round(n * 10000).toLocaleString("ko-KR") + "만";
  }

  function buildMarketPriceLabel(item) {
    var price = global.TWMarket && typeof global.TWMarket.getEffectivePrice === "function"
      ? global.TWMarket.getEffectivePrice(item.id)
      : item.avgEok;
    return "평균 " + fmtEok(price) + " / " + (item.unit || "개");
  }

  function search(query, categoryFilter) {
    var qNorm = norm(query);
    var cat = categoryFilter || "all";
    var out = [];
    if (!qNorm) return out;

    var gd = _sources.glossaryDrops || (global.TW_FALLBACK_DATA && global.TW_FALLBACK_DATA.glossaryDrops) || {};
    var md = _sources.marketData || (global.TW_FALLBACK_DATA && global.TW_FALLBACK_DATA.marketData) || {};

    if (cat === "all" || cat === "glossary") {
      (gd.glossary || []).forEach(function (g) {
        var s = scoreEntry(qNorm, g.term, g.aliases, g.summary + " " + (g.detail || ""), 18);
        if (s > 0) {
          out.push({
            cat: "glossary",
            score: s,
            title: g.term,
            sub: g.summary,
            extra: g.detail || "",
            badge: g.category || "용어",
            actionLabel: (g.action && g.action.label) || "보기",
            action: g.action || { type: "route", target: "home" }
          });
        }
      });
    }

    if (cat === "all" || cat === "drop") {
      (gd.dropSources || []).forEach(function (dr) {
        var s = scoreEntry(qNorm, dr.itemName, dr.aliases, (dr.sources || []).join(" ") + " " + (dr.weeklyTip || ""), 15);
        if (s > 0) {
          out.push({
            cat: "drop",
            score: s,
            title: dr.itemName,
            sub: (dr.sources || []).slice(0, 3).join(" · "),
            extra: dr.weeklyTip || "",
            sources: dr.sources || [],
            badge: dr.category || "수급처",
            actionLabel: (dr.action && dr.action.label) || "이동",
            action: dr.action || { type: "route", target: "home" }
          });
        }
      });
    }

    if (cat === "all" || cat === "market") {
      (md.items || []).forEach(function (it) {
        var s = scoreEntry(qNorm, it.name, it.aliases, it.note || "", 12);
        if (s > 0) {
          out.push({
            cat: "market",
            score: s,
            title: it.name,
            sub: buildMarketPriceLabel(it) + (it.note ? " · " + it.note : ""),
            badge: "시세",
            actionLabel: "시세표 이동",
            action: { type: "market", target: it.id }
          });
        }
      });
    }

    if (cat === "all" || cat === "quest") {
      (_sources.quests || []).forEach(function (q) {
        var s = scoreEntry(qNorm, q.name, [], (q.summary || "") + " " + (q.reward || ""), 8);
        if (s > 0) {
          out.push({
            cat: "quest",
            score: s,
            title: q.name,
            sub: q.summary || q.reward || "퀘스트 선행 관계도에서 확인",
            badge: q.cycleType === "daily" ? "일일" : (q.cycleType === "weekly" ? "주간" : "성장"),
            actionLabel: "관계도 이동",
            action: { type: "quest", target: q.id }
          });
        }
      });
    }

    if (cat === "all" || cat === "boss") {
      var bosses = (_sources.guideData && _sources.guideData.bosses) || [];
      bosses.forEach(function (b) {
        var body = (b.region || "") + " " + (b.summary || "") + " " + (b.prep || "");
        var s = scoreEntry(qNorm, b.name, b.tags || [], body, 10);
        if (s > 0) {
          out.push({
            cat: "boss",
            score: s,
            title: b.name,
            sub: b.summary || (b.minAcc ? "권장 명중 " + Number(b.minAcc).toLocaleString("ko-KR") : "보스 공략"),
            badge: b.minAcc ? "명중 " + Number(b.minAcc).toLocaleString("ko-KR") : "보스",
            actionLabel: "공략 보기",
            action: { type: "boss", target: b.id }
          });
        }
      });
    }

    if ((cat === "all" || cat === "item" || cat === "drop" || cat === "boss") && global.TWItemCatalog) {
      global.TWItemCatalog.search(query).forEach(function (r) {
        var entry = r.entry;
        if (cat !== "all" && ((cat === "item" && entry.category === "몬스터") ||
            (cat === "boss" && entry.category !== "몬스터") || (cat === "drop" && !entry.sources.length))) return;
        if (entry.original && entry.original.type === "gear") return;
        out.push({
          cat: cat === "all" || cat === "item" ? (entry.category === "몬스터" ? "boss" : "catalog") : cat,
          title: entry.name, score: r.score, badge: entry.category, actionLabel: "상세 보기",
          sub: entry.original && entry.original.character ? entry.original.character.charName
            : (entry.sources[0] ? entry.sources[0].name : entry.category),
          action: { type: "catalog", target: entry.id }
        });
      });
    }

    if (cat === "all" || cat === "item") {
      var allItems = _sources.items || [];
      for (var i = 0; i < allItems.length; i++) {
        var eq = allItems[i];
        var s = scoreEntry(qNorm, eq.name, [], (eq.slot || "") + " " + (eq.subType || "") + " " + (eq.tier || ""), 0);
        if (s > 0) {
          out.push({
            cat: "item",
            score: s,
            title: eq.name,
            sub: [eq.tier, eq.slot, eq.subType].filter(Boolean).join(" · "),
            badge: eq.slot || "장비",
            actionLabel: "상세 보기",
            action: { type: "item", target: eq.id }
          });
        }
      }
    }

    if (cat === "all" || cat === "guide") {
      GUIDE_ENTRIES.forEach(function (ge) {
        var s = scoreEntry(qNorm, ge.title, ge.keywords.split(" "), ge.desc, 6);
        if (s > 0) {
          out.push({
            cat: "guide",
            score: s,
            title: ge.title,
            sub: ge.desc,
            badge: "가이드",
            actionLabel: "가이드 열기",
            action: { type: "guide", target: ge.subTab }
          });
        }
      });
      ETA_ENTRIES.forEach(function (ee) {
        var s = scoreEntry(qNorm, ee.title, ee.keywords.split(" "), ee.desc, 8);
        if (s > 0) {
          out.push({
            cat: "guide",
            score: s,
            title: ee.title,
            sub: ee.desc,
            badge: "에타 허브",
            actionLabel: "에타 열기",
            action: { type: "eta", target: ee.subTab }
          });
        }
      });
    }

    out.sort(function (a, b) { return b.score - a.score; });
    return out.slice(0, Math.max(30, out.filter(function (r) { return r.score >= 145; }).length));
  }

  function runAction(action) {
    if (!action) return;
    close();
    if (action.type === "catalog" && global.TWItemEncyclopedia) global.TWItemEncyclopedia.open(action.target);
    else if (action.type === "route") _cbs.onNavigateRoute(action.target);
    else if (action.type === "quest") _cbs.onSelectQuest(action.target);
    else if (action.type === "boss") _cbs.onOpenBoss(action.target);
    else if (action.type === "item") _cbs.onOpenItem(action.target);
    else if (action.type === "market") _cbs.onOpenMarketItem(action.target);
    else if (action.type === "guide") _cbs.onOpenGuideTab(action.target);
    else if (action.type === "eta") _cbs.onOpenEtaTab(action.target);
  }

  function renderEmptyState() {
    var gd = _sources.glossaryDrops || (global.TW_FALLBACK_DATA && global.TW_FALLBACK_DATA.glossaryDrops) || {};
    var pops = (gd.popularQueries || ["아일단", "경험의 정수", "오방헬", "비스무트", "괴", "직작"]).map(function (kw) {
      return '<button type="button" class="gs-pop-chip" data-gs-pop="' + esc(kw) + '">' + esc(kw) + "</button>";
    }).join("");

    var topGloss = (gd.glossary || []).slice(0, 4).map(function (g) {
      return '<button type="button" class="gs-preview-card" data-gs-pop="' + esc(g.term) + '"><strong>' + esc(g.term) + '</strong><span>' + esc(g.summary) + "</span></button>";
    }).join("");

    var topDrops = (gd.dropSources || []).slice(0, 4).map(function (dr) {
      return '<button type="button" class="gs-preview-card" data-gs-pop="' + esc(dr.itemName) + '"><strong>' + esc(dr.itemName) + '</strong><span>' + esc((dr.sources || []).slice(0, 2).join(" · ")) + "</span></button>";
    }).join("");

    return (
      '<div class="gs-empty-wrap">' +
        '<div class="gs-section-title">자주 찾는 검색어</div>' +
        '<div class="gs-popular-chips">' + pops + "</div>" +
        '<div class="gs-preview-grid">' +
          '<div><div class="gs-section-title">핵심 용어 · 약어 미리보기</div><div class="gs-preview-list">' + topGloss + "</div></div>" +
          '<div><div class="gs-section-title">재료 수급처 역검색 미리보기</div><div class="gs-preview-list">' + topDrops + "</div></div>" +
        "</div>" +
      "</div>"
    );
  }

  function renderResults() {
    var chipsEl = $("gsFilterChips");
    if (chipsEl) {
      chipsEl.innerHTML = CATS.map(function (c) {
        return '<button type="button" class="gs-filter-chip' + (_ui.cat === c.id ? " active" : "") + '" data-gs-cat="' + esc(c.id) + '">' + esc(c.label) + "</button>";
      }).join("");
    }

    var body = $("gsResultsBody");
    if (!body) return;

    if (!_ui.query.trim()) {
      _ui.lastResults = [];
      body.innerHTML = renderEmptyState();
      return;
    }

    var results = search(_ui.query, _ui.cat);
    _ui.lastResults = results;
    if (_ui.selectedIdx >= results.length) _ui.selectedIdx = Math.max(0, results.length - 1);

    if (results.length === 0) {
      body.innerHTML = '<div class="gs-no-res">“<b>' + esc(_ui.query) + '</b>”에 대한 결과가 없습니다. 약어(예: 아일단, 경정, 괴) 또는 다른 카테고리로 검색해 보세요.</div>';
      return;
    }

    body.innerHTML = '<div class="gs-result-list">' + results.map(function (r, idx) {
      var selCls = idx === _ui.selectedIdx ? " is-selected" : "";
      var dropTags = (r.cat === "drop" && Array.isArray(r.sources))
        ? '<div class="gs-drop-tags">' + r.sources.map(function (src) { return "<span>" + esc(src) + "</span>"; }).join("") + "</div>"
        : "";
      return (
        '<button type="button" class="gs-result-item' + selCls + '" data-gs-idx="' + idx + '">' +
          (global.TWItemEncyclopedia && global.TWItemCatalog && r.action.type === "catalog" ? global.TWItemEncyclopedia.iconHtml(global.TWItemCatalog.get(r.action.target)) : "") +
          '<div class="gs-res-main">' +
            '<div class="gs-res-top">' +
              '<span class="gs-cat-badge is-' + esc(r.cat) + '">' + esc(CAT_LABEL[r.cat] || r.cat) + "</span>" +
              '<strong>' + esc(r.title) + "</strong>" +
              (r.badge ? '<em class="gs-sub-badge">' + esc(r.badge) + "</em>" : "") +
            "</div>" +
            '<div class="gs-res-sub">' + esc(r.sub) + "</div>" +
            dropTags +
            (r.extra ? '<div class="gs-res-extra">' + esc(r.extra) + "</div>" : "") +
          "</div>" +
          '<span class="gs-res-go">' + esc(r.actionLabel || "이동") + " →</span>" +
        "</button>"
      );
    }).join("") + "</div>";
  }

  function bindEvents() {
    if (_bound) return;
    var modal = $("globalSearchModal");
    if (!modal) return;
    _bound = true;

    modal.addEventListener("click", function (e) {
      if (e.target === modal || e.target.closest("#closeGlobalSearchBtn")) {
        close();
        return;
      }
      var catBtn = e.target.closest("[data-gs-cat]");
      if (catBtn) {
        _ui.cat = catBtn.dataset.gsCat || "all";
        _ui.selectedIdx = 0;
        renderResults();
        if ($("gsQueryInput")) $("gsQueryInput").focus();
        return;
      }
      var popBtn = e.target.closest("[data-gs-pop]");
      if (popBtn) {
        _ui.query = popBtn.dataset.gsPop || "";
        _ui.selectedIdx = 0;
        if ($("gsQueryInput")) $("gsQueryInput").value = _ui.query;
        renderResults();
        if ($("gsQueryInput")) $("gsQueryInput").focus();
        return;
      }
      var resBtn = e.target.closest("[data-gs-idx]");
      if (resBtn) {
        var r = _ui.lastResults[Number(resBtn.dataset.gsIdx)];
        if (r) runAction(r.action);
      }
    });

    modal.addEventListener("input", function (e) {
      if (e.target.id !== "gsQueryInput") return;
      _ui.query = e.target.value;
      _ui.selectedIdx = 0;
      renderResults();
    });

    modal.addEventListener("keydown", function (e) {
      if (e.key === "ArrowDown") {
        e.preventDefault();
        if (_ui.lastResults.length > 0) {
          _ui.selectedIdx = (_ui.selectedIdx + 1) % _ui.lastResults.length;
          renderResults();
          var sel = modal.querySelector(".gs-result-item.is-selected");
          if (sel && sel.scrollIntoView) sel.scrollIntoView({ block: "nearest" });
        }
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        if (_ui.lastResults.length > 0) {
          _ui.selectedIdx = (_ui.selectedIdx - 1 + _ui.lastResults.length) % _ui.lastResults.length;
          renderResults();
          var selUp = modal.querySelector(".gs-result-item.is-selected");
          if (selUp && selUp.scrollIntoView) selUp.scrollIntoView({ block: "nearest" });
        }
      } else if (e.key === "Enter" && _ui.lastResults.length > 0) {
        e.preventDefault();
        var picked = _ui.lastResults[_ui.selectedIdx];
        if (picked) runAction(picked.action);
      }
    });
  }

  function open(initialQuery, initialCat) {
    if (global.TWNav) global.TWNav.closeAll();
    var modal = $("globalSearchModal");
    if (!modal) return;
    if (typeof initialQuery === "string") _ui.query = initialQuery;
    if (typeof initialCat === "string") _ui.cat = initialCat;
    _ui.selectedIdx = 0;
    bindEvents();
    var inp = $("gsQueryInput");
    if (inp) inp.value = _ui.query;
    modal.classList.add("open");
    renderResults();
    if (inp) {
      inp.focus();
      inp.select();
    }
  }

  function close() {
    var modal = $("globalSearchModal");
    if (modal && modal.classList.contains("open")) {
      if (global.TWState) global.TWState.recordHomeHistory("search", _ui.query);
      modal.classList.remove("open");
      _cbs.onClose();
    }
  }

  function isOpen() {
    var modal = $("globalSearchModal");
    return Boolean(modal && modal.classList.contains("open"));
  }

  function init(cfg) {
    var c = cfg || {};
    if (c.glossaryDrops) _sources.glossaryDrops = c.glossaryDrops;
    if (c.marketData) _sources.marketData = c.marketData;
    if (Array.isArray(c.quests)) _sources.quests = c.quests;
    if (Array.isArray(c.items)) _sources.items = c.items;
    if (c.guideData) _sources.guideData = c.guideData;
    if (c.newbieGuide) _sources.newbieGuide = c.newbieGuide;
    if (typeof c.onNavigateRoute === "function") _cbs.onNavigateRoute = c.onNavigateRoute;
    if (typeof c.onSelectQuest === "function") _cbs.onSelectQuest = c.onSelectQuest;
    if (typeof c.onOpenBoss === "function") _cbs.onOpenBoss = c.onOpenBoss;
    if (typeof c.onOpenItem === "function") _cbs.onOpenItem = c.onOpenItem;
    if (typeof c.onOpenMarketItem === "function") _cbs.onOpenMarketItem = c.onOpenMarketItem;
    if (typeof c.onOpenGuideTab === "function") _cbs.onOpenGuideTab = c.onOpenGuideTab;
    if (typeof c.onOpenEtaTab === "function") _cbs.onOpenEtaTab = c.onOpenEtaTab;
    if (typeof c.onClose === "function") _cbs.onClose = c.onClose;
    bindEvents();
  }

  global.TWGlobalSearch = {
    init: init,
    open: open,
    close: close,
    isOpen: isOpen,
    runAction: runAction,
    search: search
  };
})(window);
