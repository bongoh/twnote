/* TalesWeaver DB - Unified Info Hub (Skills 19 Chars · 597 Skills + 7 Info Pages)
 * Build-free plain global script (window.TWInfo) compatible with file:// and static hosting.
 */
(function (global) {
  "use strict";

  var SEED_STORAGE_KEY = "tw_db_info_seed_v1";

  var SUB_TABS = [
    { key: "boss_timer", label: "필드보스 알리미", title: "실시간 필드보스 알리미 · 생일 캘린더", desc: "KST 실시간 필드보스 5종 카운트다운·알림, 프라바 정시 안내 및 19캐릭터 생일 달력입니다." },
    { key: "updates", label: "업데이트 현황", title: "테일즈위버 업데이트 현황", desc: "공식 패치노트와 내 서버 DB 업데이트 이력을 한눈에 관리합니다." },
    { key: "events", label: "이벤트 달력", title: "이벤트 달력", desc: "월간 이벤트 일정, D-day, 상시 이벤트를 로컬 배너와 함께 확인합니다." },
    { key: "char_compare", label: "캐릭터 성능 비교", title: "동일 장비 · 실제 스탯 19캐릭터 비교", desc: "보스 DPS · 사냥속도 · 가성비 그래프 · 산점도 · 6축 레이더 실측 비교", calcTab: "damage", calcLabel: "계수 · 대미지 계산기" },
    { key: "skill", label: "스킬 정보", title: "스킬 정보", desc: "캐릭터 19종 극한 스킬 계수표 및 스킬 설명을 조회합니다." },
    { key: "seed", label: "주간 시드 한도", title: "주간 시드 한도", desc: "일반 지역(66억) 및 루비코나 지역(28억) 주간 시드 한도를 계산합니다." },
    { key: "battle_buff", label: "전투 버프 한도", title: "전투 버프 한도", desc: "공격 피해량·피해 흡수 등 전투 버프 카테고리별 및 그룹별 상한선입니다." },
    { key: "exp_buff", label: "경험치 버프", title: "경험치 버프 정리", desc: "곱연산·접속 종료 소진·미소진 경험치 버프와 중복 불가 규칙표입니다.", calcTab: "exp", calcLabel: "경험치 버프 계산기" },
    { key: "rare_buff", label: "레어 버프", title: "레어 버프 정리", desc: "해피아워 및 레어 획득 확률 버프와 중복 불가 규칙표입니다.", calcTab: "rare", calcLabel: "레어 버프 계산기" },
    { key: "eta", label: "에타 정보", title: "에타 정보", desc: "에타 레벨 구간별 · 단계별 필요 경험치, 시드 및 재료표입니다.", calcTab: "eta", calcLabel: "에타 계산기" },
    { key: "soul_link", label: "소울 링크", title: "소울 링크", desc: "링크 스탯·크리티컬 배율·최종 대미지·장비강화 효과 단계별 표입니다." },
    { key: "crown", label: "크라운", title: "크라운", desc: "크라운 등급 기준표, 시즌 보상, 명성 점수 획득처 및 상점 정보입니다." },
    { key: "special_title_pet", label: "스페셜·칭호·펫", title: "스페셜 스킬 · 칭호 · 펫 도감", desc: "연마류·서드시엔 체크표, 명예의 서 비교, 공식 N-펫 10종 & 펫 S스킬 가이드입니다." },
    { key: "basic_systems", label: "기초 시스템", title: "육성 필수 기초 시스템 도감", desc: "재분배 3경로, 네냐플 강의·호감도, 클럽·라이센스, 8속성(0.625%)·상속 공식입니다." },
    { key: "latest_systems", label: "최신 시스템", title: "2025.11~2026.12 최신 시스템 가이드", desc: "버프 연구(룬 통합), 에테리얼 튜브·改-세크리드 주의사항, 멜카르트 랭킹전 안내입니다." },
    { key: "official_portal", label: "공홈·확률 포털", title: "공식 홈페이지 · 18종 확률표 포털", desc: "공식 게임가이드, 확률형 아이템 1~18종, 업데이트·이벤트·실시간 에타 랭킹 바로가기입니다." }
  ];

  var PAGE_KEY_MAP = {
    seed: "weekly_seed_limit",
    battle_buff: "battle_buff_limit",
    exp_buff: "exp_buff",
    rare_buff: "rare_buff",
    eta: "eta_info",
    soul_link: "soul_link",
    crown: "crown",
    special_title_pet: "special_title_pet",
    basic_systems: "basic_systems",
    latest_systems: "latest_systems",
    official_portal: "official_portal"
  };

  var _skills = [];
  var _mastery = null;
  var _pages = {};
  var _callbacks = {
    onSubTabChange: function () {},
    onOpenCalcTab: function () {},
    onToast: function () {}
  };
  var _state = {
    activeSubTab: "skill",
    activeCharId: "0_Lucian",
    userPickedChar: false,
    masteryMode: "both",
    skillSearch: "",
    onlyWithTable: false,
    infoSearch: {},
    infoSectionFilter: {},
    seedSelected: null
  };
  var _bound = false;
  var _tabsBound = false;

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

  function fmtSeedMan(man) {
    var v = Math.round(Number(man) || 0);
    if (v <= 0) return "0";
    if (v < 10000) return v.toLocaleString("ko-KR") + "만";
    var eok = Math.floor(v / 10000);
    var rem = v % 10000;
    if (rem === 0) return eok.toLocaleString("ko-KR") + "억";
    return eok.toLocaleString("ko-KR") + "억 " + rem.toLocaleString("ko-KR") + "만";
  }

  function safeImgSrc(rel) {
    if (!rel || typeof rel !== "string") return "";
    var trimmed = rel.trim().replace(/^\/+/, "");
    if (!trimmed || trimmed.indexOf("..") >= 0 || /^https?:/i.test(trimmed) || /^javascript:/i.test(trimmed)) return "";
    return "./assets/images/" + trimmed.split("/").map(encodeURIComponent).join("/");
  }

  function renderImgWrap(rel, fallbackText, wrapClass) {
    var cls = wrapClass || "info-icon-wrap";
    var src = safeImgSrc(rel);
    var fb = '<span class="info-icon-fb">' + esc(fallbackText || "•") + "</span>";
    if (!src) {
      return '<span class="' + cls + ' is-fallback" aria-hidden="true">' + fb + "</span>";
    }
    return (
      '<span class="' + cls + '" aria-hidden="true">' +
        '<img src="' + esc(src) + '" alt="" class="info-img" loading="lazy" decoding="async" />' +
        fb +
      "</span>"
    );
  }

  function getSkillsData() {
    if (Array.isArray(_skills) && _skills.length) return _skills;
    var fb = global.TW_FALLBACK_DATA && global.TW_FALLBACK_DATA.infoSkills;
    return Array.isArray(fb) ? fb : [];
  }

  function getMasteryData() {
    if (_mastery && Array.isArray(_mastery.characters)) return _mastery;
    var fb = global.TW_FALLBACK_DATA && global.TW_FALLBACK_DATA.infoMastery;
    return (fb && Array.isArray(fb.characters)) ? fb : { characters: [] };
  }

  function getStyleShortLabel(styleId) {
    var map = { STAB: "찌르기", HACK: "베기", PHYSICAL_HYBRID: "물복", MBLADE: "마검", MATK: "마공", MR: "마방" };
    return map[styleId] || styleId;
  }

  function resolveProfileCharId() {
    var prof = (global.TWState && typeof global.TWState.getActiveProfile === "function")
      ? global.TWState.getActiveProfile()
      : null;
    if (!prof || !prof.job) return null;
    var chars = getSkillsData();
    for (var i = 0; i < chars.length; i++) {
      if (chars[i].charName === prof.job) {
        return {
          charId: chars[i].charId,
          job: prof.job,
          style: prof.attackStyle || prof.calcType || ""
        };
      }
    }
    return null;
  }

  function syncActiveCharFromProfile(force) {
    if (!force && _state.userPickedChar) return false;
    var p = resolveProfileCharId();
    if (p && p.charId) {
      _state.activeCharId = p.charId;
      return true;
    }
    return false;
  }

  function renderMasteryPanelHtml(activeChar, profInfo) {
    var list = getMasteryData().characters || [];
    var entry = null;
    for (var i = 0; i < list.length; i++) {
      if (list[i].charId === activeChar.charId || list[i].charName === activeChar.charName) {
        entry = list[i];
        break;
      }
    }
    if (!entry) return "";

    var allowed = (global.TWCharRules && typeof global.TWCharRules.getAllowedStyles === "function")
      ? global.TWCharRules.getAllowedStyles(activeChar.charName)
      : (entry.allowedStyles || []);
    var isMyChar = Boolean(profInfo && profInfo.charId === activeChar.charId);
    var stylePills = (allowed || []).map(function (st) {
      var isActStyle = isMyChar && profInfo.style === st;
      return '<span class="info-mastery-style-pill' + (isActStyle ? " is-active" : "") + '">' + esc(getStyleShortLabel(st)) + "</span>";
    }).join("");

    var mode = _state.masteryMode || "both";
    var showHunt = mode === "both" || mode === "hunting";
    var showBoss = mode === "both" || mode === "boss";

    function buildCard(cls, badgeTxt, block) {
      if (!block) return "";
      var picks = (block.picks || []).map(function (pk) {
        return '<li class="info-mastery-pick">' + esc(pk) + "</li>";
      }).join("");
      return (
        '<article class="info-mastery-card ' + cls + '">' +
          '<div class="info-mastery-card-head">' +
            '<span class="info-mastery-kind">' + esc(badgeTxt) + "</span>" +
            '<strong>' + esc(block.title || "") + "</strong>" +
          "</div>" +
          '<ul class="info-mastery-picks">' + picks + "</ul>" +
          (block.reason ? '<p class="info-mastery-reason">' + esc(block.reason) + "</p>" : "") +
        "</article>"
      );
    }

    var syncBtn = (!isMyChar && profInfo && profInfo.charId)
      ? '<button type="button" class="btn btn-sm btn-soft" data-info-action="sync-profile-char">내 캐릭터(' + esc(profInfo.job) + ')로 맞춤</button>'
      : "";

    var verifyBadge = entry.verified
      ? '<span class="info-mastery-badge is-verified">실전 검증</span>'
      : '<span class="info-mastery-badge is-unverified">인게임 세부 확인 권장</span>';

    return (
      '<section class="info-mastery-panel" aria-label="마스터리 선택 가이드">' +
        '<div class="info-mastery-head">' +
          '<div class="info-mastery-title-wrap">' +
            "<h3>" + esc(activeChar.charName) + " 마스터리 선택 가이드</h3>" +
            '<div class="info-mastery-meta">' + verifyBadge + stylePills + "</div>" +
          "</div>" +
          '<div class="info-mastery-controls">' +
            syncBtn +
            '<div class="view-mode-toggle info-mastery-toggle" role="group" aria-label="마스터리 보기 모드">' +
              '<button type="button" class="view-mode-btn' + (mode === "both" ? " is-active" : "") + '" data-info-action="mastery-mode" data-mode="both">전체 비교</button>' +
              '<button type="button" class="view-mode-btn' + (mode === "hunting" ? " is-active" : "") + '" data-info-action="mastery-mode" data-mode="hunting">사냥용</button>' +
              '<button type="button" class="view-mode-btn' + (mode === "boss" ? " is-active" : "") + '" data-info-action="mastery-mode" data-mode="boss">보스용</button>' +
            "</div>" +
          "</div>" +
        "</div>" +
        '<div class="info-mastery-grid' + (mode !== "both" ? " is-single" : "") + '">' +
          (showHunt ? buildCard("is-hunting", "사냥", entry.hunting) : "") +
          (showBoss ? buildCard("is-boss", "보스", entry.boss) : "") +
        "</div>" +
        (entry.coreTip ? '<div class="info-mastery-tip"><strong>핵심 주의</strong> · ' + esc(entry.coreTip) + "</div>" : "") +
        (!entry.verified && entry.verifyNote ? '<div class="info-mastery-verify-note">※ ' + esc(entry.verifyNote) + "</div>" : "") +
      "</section>"
    );
  }

  function getPageData(pageKey) {
    if (_pages && _pages[pageKey]) return _pages[pageKey];
    var fb = global.TW_FALLBACK_DATA && global.TW_FALLBACK_DATA.infoPages;
    return (fb && fb[pageKey]) ? fb[pageKey] : null;
  }

  /* ==========================================================================
   * Weekly Seed State & Pure Calculation Engine
   * ========================================================================== */

  function buildDefaultSeedSelection(seedData) {
    var sel = {};
    var zones = (seedData && seedData.zones) || [];
    zones.forEach(function (z) {
      (z.groups || []).forEach(function (g) {
        (g.items || []).forEach(function (it) {
          sel[it.name] = Boolean(it.defaultSelected);
        });
      });
    });
    return sel;
  }

  function loadSeedSelection() {
    var seedData = getPageData("weekly_seed_limit");
    if (_state.seedSelected && typeof _state.seedSelected === "object") return _state.seedSelected;
    try {
      var raw = global.localStorage && global.localStorage.getItem(SEED_STORAGE_KEY);
      if (raw) {
        var parsed = JSON.parse(raw);
        if (parsed && typeof parsed === "object") {
          _state.seedSelected = parsed;
          return _state.seedSelected;
        }
      }
    } catch (_) {}
    _state.seedSelected = buildDefaultSeedSelection(seedData);
    return _state.seedSelected;
  }

  function saveSeedSelection(sel) {
    _state.seedSelected = sel;
    try {
      if (global.localStorage) global.localStorage.setItem(SEED_STORAGE_KEY, JSON.stringify(sel));
    } catch (_) {}
  }

  function calculateSeedSummary(overrideSelected) {
    var seedData = getPageData("weekly_seed_limit");
    var sel = overrideSelected && typeof overrideSelected === "object" ? overrideSelected : loadSeedSelection();
    var zones = (seedData && seedData.zones) || [];

    var zoneResults = zones.map(function (z) {
      var zoneGroupSumMan = 0;
      var groupResults = (z.groups || []).map(function (g) {
        var capMan = Number(g.capMan) || 0;
        var partialList = Array.isArray(g.partialCapItems) ? g.partialCapItems : [];
        var rawSumMan = 0;
        var cappedSumMan = 0;

        if (partialList.length > 0 && capMan > 0) {
          var partSum = 0;
          var otherSum = 0;
          (g.items || []).forEach(function (it) {
            if (!sel[it.name]) return;
            var r = Number(it.rewardMan) || 0;
            rawSumMan += r;
            if (partialList.indexOf(it.name) >= 0) partSum += r;
            else otherSum += r;
          });
          cappedSumMan = Math.min(partSum, capMan) + otherSum;
        } else {
          (g.items || []).forEach(function (it) {
            if (!sel[it.name]) return;
            rawSumMan += Number(it.rewardMan) || 0;
          });
          cappedSumMan = capMan > 0 ? Math.min(rawSumMan, capMan) : rawSumMan;
        }

        zoneGroupSumMan += cappedSumMan;
        return {
          name: g.name,
          capText: g.capText || "",
          capMan: capMan,
          rawSumMan: rawSumMan,
          cappedSumMan: cappedSumMan,
          isCapped: capMan > 0 && rawSumMan > capMan,
          items: g.items || []
        };
      });

      var zCap = Number(z.capMan) || 0;
      var zCapped = zCap > 0 ? Math.min(zoneGroupSumMan, zCap) : zoneGroupSumMan;
      return {
        zoneKey: z.zoneKey,
        zoneName: z.zoneName,
        capMan: zCap,
        rawMan: zoneGroupSumMan,
        cappedMan: zCapped,
        isCapped: zCap > 0 && zoneGroupSumMan > zCap,
        pct: zCap > 0 ? Math.min(100, Math.round((zCapped / zCap) * 100)) : 0,
        groups: groupResults
      };
    });

    var grandCapMan = 0;
    var grandRawMan = 0;
    var grandCappedMan = 0;
    zoneResults.forEach(function (zr) {
      grandCapMan += zr.capMan;
      grandRawMan += zr.rawMan;
      grandCappedMan += zr.cappedMan;
    });

    return {
      zones: zoneResults,
      grandCapMan: grandCapMan,
      grandRawMan: grandRawMan,
      grandCappedMan: grandCappedMan,
      grandPct: grandCapMan > 0 ? Math.min(100, Math.round((grandCappedMan / grandCapMan) * 100)) : 0
    };
  }

  /* ==========================================================================
   * Renderers
   * ========================================================================== */

  function renderSubTabs() {
    var nav = $("infoSubTabs");
    if (!nav) return;
    nav.innerHTML = SUB_TABS.map(function (t) {
      var isAct = t.key === _state.activeSubTab;
      return (
        '<button type="button" class="calc-subtab' + (isAct ? " is-active" : "") + '" data-info-subtab="' + esc(t.key) + '" aria-pressed="' + String(isAct) + '">' +
          "<span>" + esc(t.label) + "</span>" +
        "</button>"
      );
    }).join("");
  }

  function renderSkillView(ws) {
    var chars = getSkillsData();
    if (!chars.length) {
      ws.innerHTML = '<div class="items-empty">스킬 데이터가 비어 있습니다. <code>scripts/apply_extracted_info.py</code>를 실행하세요.</div>';
      return;
    }
    var activeChar = chars.find(function (c) { return c.charId === _state.activeCharId; }) || chars[0];
    _state.activeCharId = activeChar.charId;
    var profInfo = resolveProfileCharId();
    var masteryHtml = renderMasteryPanelHtml(activeChar, profInfo);

    var q = _state.skillSearch.trim().toLowerCase();
    var filtered = (activeChar.skills || []).filter(function (s) {
      var hasTable = Array.isArray(s.tables) && s.tables.length > 0;
      if (_state.onlyWithTable && !hasTable) return false;
      if (!q) return true;
      var hay = [s.name, s.skillCode, s.description].join(" ").toLowerCase();
      if (hay.indexOf(q) >= 0) return true;
      if (hasTable) {
        return s.tables.some(function (t) {
          return (t.rows || []).some(function (r) {
            return (r.cells || []).join(" ").toLowerCase().indexOf(q) >= 0;
          });
        });
      }
      return false;
    });

    var charChips = chars.map(function (c) {
      var isAct = c.charId === activeChar.charId;
      return (
        '<button type="button" class="chip' + (isAct ? " active" : "") + '" data-info-action="select-char" data-char-id="' + esc(c.charId) + '">' +
          esc(c.charName) + ' <em class="info-chip-cnt">' + c.skillCount + "</em>" +
        "</button>"
      );
    }).join("");

    var cardsHtml = filtered.length === 0
      ? '<div class="items-empty">조건에 맞는 스킬이 없습니다.</div>'
      : '<div class="info-skill-grid">' + filtered.map(function (s) {
          var tablesHtml = (s.tables || []).map(function (t) {
            var headers = t.headers || [];
            var thead = headers.length ? ("<thead><tr>" + headers.map(function (h) { return "<th>" + esc(h) + "</th>"; }).join("") + "</tr></thead>") : "";
            var tbody = (t.rows || []).map(function (r) {
              var cells = (r.cells || []).map(function (val, idx) {
                var isCoef = headers[idx] && headers[idx].indexOf("계수") >= 0;
                return '<td class="' + (isCoef ? "is-coef" : "") + '">' + esc(val) + "</td>";
              }).join("");
              return "<tr>" + cells + "</tr>";
            }).join("");
            return '<div class="info-skill-table-wrap"><table class="info-skill-table">' + thead + "<tbody>" + tbody + "</tbody></table></div>";
          }).join("");

          return (
            '<article class="info-skill-card">' +
              '<div class="info-skill-head">' +
                renderImgWrap(s.icon, String(s.name || "?").slice(0, 1), "info-icon-wrap info-skill-icon") +
                '<div class="info-skill-title-wrap">' +
                  "<h4>" + esc(s.name) + "</h4>" +
                  (s.skillCode ? '<span class="info-code-pill">#' + esc(s.skillCode) + "</span>" : "") +
                "</div>" +
              "</div>" +
              (s.description ? '<p class="info-skill-desc">' + esc(s.description) + "</p>" : "") +
              tablesHtml +
            "</article>"
          );
        }).join("") + "</div>";

    ws.innerHTML =
      '<div class="info-shell" data-info-mode="skill">' +
        '<section class="calc-top-bar buff-top-bar">' +
          '<div class="calc-top-row">' +
            '<div class="calc-top-title">' +
              '<span class="calc-eyebrow">19캐릭터 극한 스킬 · 계수 · 딜레이 · 타격 횟수</span>' +
              "<h2>스킬 정보 — " + esc(activeChar.charName) + "</h2>" +
            "</div>" +
            '<div class="calc-top-controls">' +
              '<input type="text" id="infoSkillSearch" class="search-input info-search-input" value="' + esc(_state.skillSearch) + '" placeholder="스킬명, 설명, 계수 검색" aria-label="스킬 검색" />' +
              '<label class="pa-check-row pa-inline-check">' +
                '<input type="checkbox" data-info-check="only-table"' + (_state.onlyWithTable ? " checked" : "") + " />" +
                "<span>계수표만</span>" +
              "</label>" +
              '<span class="muted-note"><strong>' + filtered.length + "</strong> / " + activeChar.skillCount + "개</span>" +
            "</div>" +
          "</div>" +
          '<div class="info-char-chips" role="group" aria-label="캐릭터 선택">' + charChips + "</div>" +
        "</section>" +
        masteryHtml +
        cardsHtml +
      "</div>";
  }

  function renderSeedView(ws) {
    var seedData = getPageData("weekly_seed_limit");
    if (!seedData || !Array.isArray(seedData.zones)) {
      ws.innerHTML = '<div class="items-empty">주간 시드 한도 데이터가 비어 있습니다.</div>';
      return;
    }
    var sel = loadSeedSelection();
    var sum = calculateSeedSummary(sel);
    var genZone = sum.zones.find(function (z) { return z.zoneKey === "general"; }) || { capMan: 660000, rawMan: 0, cappedMan: 0, pct: 0 };
    var rubZone = sum.zones.find(function (z) { return z.zoneKey === "rubicona"; }) || { capMan: 280000, rawMan: 0, cappedMan: 0, pct: 0 };

    var summaryHtml =
      '<div class="seed-summary-grid">' +
        '<div class="seed-kpi-card">' +
          '<span class="seed-kpi-label">일반 지역</span>' +
          '<strong>' + fmtSeedMan(genZone.cappedMan) + '</strong>' +
          '<small>선택 ' + fmtSeedMan(genZone.rawMan) + " / 한도 " + fmtSeedMan(genZone.capMan) + "</small>" +
          '<div class="progress-track mini-track"><div class="progress-fill is-quest" style="width:' + genZone.pct + '%"></div></div>' +
        "</div>" +
        '<div class="seed-kpi-card">' +
          '<span class="seed-kpi-label">루비코나 지역</span>' +
          '<strong>' + fmtSeedMan(rubZone.cappedMan) + '</strong>' +
          '<small>선택 ' + fmtSeedMan(rubZone.rawMan) + " / 한도 " + fmtSeedMan(rubZone.capMan) + "</small>" +
          '<div class="progress-track mini-track"><div class="progress-fill is-quest" style="width:' + rubZone.pct + '%"></div></div>' +
        "</div>" +
        '<div class="seed-kpi-card is-grand">' +
          '<span class="seed-kpi-label">이번 주 합계</span>' +
          '<strong>' + fmtSeedMan(sum.grandCappedMan) + '</strong>' +
          '<small>주간 총 한도 ' + fmtSeedMan(sum.grandCapMan) + " (" + sum.grandPct + "%)</small>" +
          '<div class="progress-track mini-track"><div class="progress-fill is-quest" style="width:' + sum.grandPct + '%"></div></div>' +
        "</div>" +
      "</div>";

    var zonesHtml = sum.zones.map(function (z) {
      var groupsHtml = z.groups.map(function (g) {
        var cardsHtml = g.items.map(function (it) {
          var isOn = Boolean(sel[it.name]);
          return (
            '<button type="button" class="seed-card' + (isOn ? " is-active" : "") + '"' +
              ' data-info-action="toggle-seed-item" data-seed-name="' + esc(it.name) + '"' +
              ' data-exclude="' + esc(it.excludeGroup || "") + '" aria-pressed="' + String(isOn) + '">' +
              renderImgWrap(it.icon, String(it.name || "?").slice(0, 1), "seed-card-art-wrap") +
              '<div class="seed-card-meta">' +
                '<strong>' + esc(it.name) + "</strong>" +
                '<span>' + esc(it.rewardText) + (it.note ? ' <em>(' + esc(it.note) + ")</em>" : "") + "</span>" +
              "</div>" +
              '<span class="seed-card-check" aria-hidden="true">' + (isOn ? "✓" : "") + "</span>" +
            "</button>"
          );
        }).join("");

        return (
          '<section class="seed-group-box' + (g.isCapped ? " is-capped" : "") + '">' +
            '<div class="seed-group-head">' +
              "<h4>" + esc(g.name) + "</h4>" +
              (g.capText ? '<span class="seed-cap-pill">' + esc(g.capText) + "</span>" : "") +
              '<strong class="seed-group-sum">' + fmtSeedMan(g.cappedSumMan) + (g.isCapped ? (' <small>(선택 ' + fmtSeedMan(g.rawSumMan) + ")</small>") : "") + "</strong>" +
            "</div>" +
            '<div class="seed-card-grid">' + cardsHtml + "</div>" +
          "</section>"
        );
      }).join("");

      return (
        '<section class="seed-zone-card">' +
          '<div class="seed-zone-head">' +
            '<div><h3>' + esc(z.zoneName) + '</h3><small>주간 한도 ' + fmtSeedMan(z.capMan) + " · 현재 " + fmtSeedMan(z.cappedMan) + (z.isCapped ? " (한도 도달)" : "") + "</small></div>" +
            '<div class="seed-zone-actions">' +
              '<button type="button" class="btn btn-sm btn-ghost" data-info-action="seed-zone-all" data-zone="' + esc(z.zoneKey) + '">전체 선택</button>' +
              '<button type="button" class="btn btn-sm btn-ghost" data-info-action="seed-zone-none" data-zone="' + esc(z.zoneKey) + '">전체 해제</button>' +
            "</div>" +
          "</div>" +
          groupsHtml +
        "</section>"
      );
    }).join("");

    ws.innerHTML =
      '<div class="info-shell" data-info-mode="seed">' +
        '<section class="calc-top-bar buff-top-bar">' +
          '<div class="calc-top-row">' +
            '<div class="calc-top-title">' +
              '<span class="calc-eyebrow">일반 지역 66억 · 루비코나 지역 28억 · 그룹별 한도 자동 적용</span>' +
              "<h2>주간 시드 한도</h2>" +
            "</div>" +
            '<div class="calc-top-controls">' +
              '<button type="button" class="btn btn-sm btn-ghost" data-info-action="seed-reset">기본 추천값 복원</button>' +
            "</div>" +
          "</div>" +
          summaryHtml +
        "</section>" +
        zonesHtml +
      "</div>";
  }

  function renderInfoTableView(ws, tabMeta) {
    var pageKey = PAGE_KEY_MAP[tabMeta.key];
    var data = getPageData(pageKey);
    if (!data || !Array.isArray(data.tables)) {
      ws.innerHTML = '<div class="items-empty">' + esc(tabMeta.title) + " 데이터가 비어 있습니다.</div>";
      return;
    }

    var q = String(_state.infoSearch[tabMeta.key] || "").trim().toLowerCase();
    var secFilter = _state.infoSectionFilter[tabMeta.key] || "all";

    var jumpChips = "";
    if (data.tables.length >= 2) {
      jumpChips =
        '<div class="info-jump-chips" role="group" aria-label="섹션 필터">' +
          '<button type="button" class="chip' + (secFilter === "all" ? " active" : "") + '" data-info-action="filter-section" data-section="all">전체 (' + data.tables.length + ")</button>" +
          data.tables.map(function (t) {
            var lbl = t.heading || ("표 " + t.index);
            var key = String(t.index);
            return '<button type="button" class="chip' + (secFilter === key ? " active" : "") + '" data-info-action="filter-section" data-section="' + esc(key) + '">' + esc(lbl) + "</button>";
          }).join("") +
        "</div>";
    }

    var visibleTables = data.tables.filter(function (t) {
      return secFilter === "all" || String(t.index) === secFilter;
    });

    var renderedCount = 0;
    var tablesHtml = visibleTables.map(function (t) {
      var rows = (t.rows || []).filter(function (r) {
        if (!q) return true;
        return (r.cells || []).join(" ").toLowerCase().indexOf(q) >= 0 || (t.heading || "").toLowerCase().indexOf(q) >= 0;
      });
      if (!rows.length) return "";
      renderedCount += rows.length;

      var headers = t.headers || [];
      var thead = headers.length ? ("<thead><tr>" + headers.map(function (h) { return "<th>" + esc(h) + "</th>"; }).join("") + "</tr></thead>") : "";
      var tbody = rows.map(function (r) {
        var icons = Array.isArray(r.icons) ? r.icons : [];
        var rowUrl = (r.url && /^https?:\/\//i.test(String(r.url))) ? String(r.url) : "";
        var cells = (r.cells || []).map(function (txt, idx) {
          var iconStrip = "";
          if (idx === 0 && icons.length > 0 && icons.length <= 2) {
            iconStrip = '<span class="info-row-icons">' + icons.map(function (ic) { return renderImgWrap(ic, "•", "info-icon-wrap info-inline-icon"); }).join("") + "</span>";
          } else if (idx === 2 && icons.length > 2) {
            iconStrip = '<div class="info-row-icons is-wrap">' + icons.slice(0, 8).map(function (ic) { return renderImgWrap(ic, "•", "info-icon-wrap info-inline-icon"); }).join("") + "</div>";
          } else if (idx === (r.cells.length - 1) && icons.length > 0 && !headers[0].indexOf("레벨") && icons.length === 1) {
            iconStrip = '<span class="info-row-icons">' + renderImgWrap(icons[0], "•", "info-icon-wrap info-inline-icon") + "</span>";
          }
          if (rowUrl && idx === (r.cells.length - 1)) {
            return '<td><a class="info-ext-link" href="' + esc(rowUrl) + '" target="_blank" rel="noopener noreferrer">' + esc(txt) + " ↗</a></td>";
          }
          return "<td>" + iconStrip + '<span class="info-cell-text">' + esc(txt) + "</span></td>";
        }).join("");
        return "<tr>" + cells + "</tr>";
      }).join("");

      return (
        '<section class="info-table-card" id="infoTbl_' + t.index + '">' +
          '<div class="info-table-head">' +
            "<h3>" + esc(t.heading || (tabMeta.title + " #" + t.index)) + "</h3>" +
            '<span class="meta-hint">' + rows.length + "행</span>" +
          "</div>" +
          '<div class="info-data-table-wrap">' +
            '<table class="info-data-table">' + thead + "<tbody>" + tbody + "</tbody></table>" +
          "</div>" +
        "</section>"
      );
    }).join("");

    if (!tablesHtml) {
      tablesHtml = '<div class="items-empty">검색 조건에 맞는 항목이 없습니다.</div>';
    }

    ws.innerHTML =
      '<div class="info-shell" data-info-mode="' + esc(tabMeta.key) + '">' +
        '<section class="calc-top-bar buff-top-bar">' +
          '<div class="calc-top-row">' +
            '<div class="calc-top-title">' +
              '<span class="calc-eyebrow">' + esc(tabMeta.desc) + "</span>" +
              "<h2>" + esc(tabMeta.title) + "</h2>" +
            "</div>" +
            '<div class="calc-top-controls">' +
              '<input type="text" id="infoTableSearch" class="search-input info-search-input" value="' + esc(_state.infoSearch[tabMeta.key] || "") + '" placeholder="표 내용 검색" aria-label="정보 표 검색" />' +
              (tabMeta.key === "eta"
                ? '<button type="button" class="btn btn-sm btn-primary" data-info-action="open-eta-hub">에타 순위 · 통계 허브 →</button>'
                : "") +
              (tabMeta.calcTab
                ? '<button type="button" class="btn btn-sm btn-soft" data-info-action="open-calc" data-calc-tab="' + esc(tabMeta.calcTab) + '">' + esc(tabMeta.calcLabel || "계산기 이동") + "</button>"
                : "") +
              '<span class="muted-note"><strong>' + renderedCount + "</strong>행</span>" +
            "</div>" +
          "</div>" +
          jumpChips +
        "</section>" +
        tablesHtml +
      "</div>";
  }

  function renderBattleBuffView(ws, tabMeta) {
    var data = getPageData("battle_buff_limit");
    if (!data || !Array.isArray(data.tables)) {
      ws.innerHTML = '<div class="items-empty">' + esc(tabMeta.title) + " 데이터가 비어 있습니다.</div>";
      return;
    }

    var q = String(_state.infoSearch[tabMeta.key] || "").trim().toLowerCase();
    var secFilter = _state.infoSectionFilter[tabMeta.key] || "all";

    var jumpChips = data.tables.length >= 2
      ? ('<div class="info-jump-chips" role="group" aria-label="섹션 필터">' +
          '<button type="button" class="chip' + (secFilter === "all" ? " active" : "") + '" data-info-action="filter-section" data-section="all">전체 (' + data.tables.length + ")</button>" +
          data.tables.map(function (t) {
            var lbl = t.heading || ("표 " + t.index);
            var key = String(t.index);
            return '<button type="button" class="chip' + (secFilter === key ? " active" : "") + '" data-info-action="filter-section" data-section="' + esc(key) + '">' + esc(lbl) + "</button>";
          }).join("") +
        "</div>")
      : "";

    var visibleTables = data.tables.filter(function (t) {
      return secFilter === "all" || String(t.index) === secFilter;
    });

    var renderedCount = 0;
    var tablesHtml = visibleTables.map(function (t) {
      var rawRows = t.rows || [];
      var filteredRows = q
        ? rawRows.filter(function (r) {
            var chipTxt = (r.chips || []).map(function (c) { return c.name + " " + c.value; }).join(" ");
            return (r.group + " " + r.category + " " + chipTxt + " " + r.catLimit + " " + r.groupLimit + " " + (t.heading || "")).toLowerCase().indexOf(q) >= 0;
          })
        : rawRows;
      if (!filteredRows.length) return "";
      renderedCount += filteredRows.length;

      var headers = t.headers || ["그룹", "카테고리", "주요 버프", "카테고리 한도", "그룹 한도"];
      var thead = "<thead><tr>" + headers.map(function (h) { return "<th>" + esc(h) + "</th>"; }).join("") + "</tr></thead>";

      var bodyRows = filteredRows.map(function (r) {
        var chipsHtml = (r.chips || []).map(function (c) {
          var iconHtml = c.icon
            ? renderImgWrap(c.icon, String(c.name || "?").slice(0, 1), "info-icon-wrap bb-chip-icon")
            : "";
          return (
            '<span class="bb-chip">' +
              iconHtml +
              '<span class="bb-chip-name">' + esc(c.name) + "</span>" +
              (c.value ? ('<b class="bb-chip-val">' + esc(c.value) + "</b>") : "") +
            "</span>"
          );
        }).join("");

        var showGroup = q ? true : Boolean(r.groupStart);
        var rsAttr = (!q && r.groupStart && r.groupRowspan > 1) ? (' rowspan="' + r.groupRowspan + '"') : "";
        return (
          '<tr class="' + (r.groupStart ? "bb-group-start" : "bb-group-cont") + '">' +
            (showGroup ? ('<th class="bb-group-cell" scope="rowgroup"' + rsAttr + ">" + esc(r.group) + "</th>") : "") +
            '<td class="bb-cat-cell">' + esc(r.category) + "</td>" +
            '<td class="bb-list-cell"><div class="bb-chips">' + (chipsHtml || '<span class="muted-note">-</span>') + "</div></td>" +
            '<td class="bb-limit-cell">' + esc(r.catLimit || "-") + "</td>" +
            (showGroup ? ('<td class="bb-limit-cell is-group-limit"' + rsAttr + ">" + esc(r.groupLimit || "-") + "</td>") : "") +
          "</tr>"
        );
      }).join("");

      return (
        '<section class="info-table-card" id="infoTbl_' + t.index + '">' +
          '<div class="info-table-head">' +
            "<div><h3>" + esc(t.heading || tabMeta.title) + "</h3>" + (t.description ? '<p class="bb-desc">' + esc(t.description) + "</p>" : "") + "</div>" +
            '<span class="meta-hint">' + filteredRows.length + "행</span>" +
          "</div>" +
          '<div class="info-data-table-wrap">' +
            '<table class="info-data-table bb-table">' + thead + "<tbody>" + bodyRows + "</tbody></table>" +
          "</div>" +
        "</section>"
      );
    }).join("");

    if (!tablesHtml) {
      tablesHtml = '<div class="items-empty">검색 조건에 맞는 항목이 없습니다.</div>';
    }

    ws.innerHTML =
      '<div class="info-shell" data-info-mode="battle_buff">' +
        '<section class="calc-top-bar buff-top-bar">' +
          '<div class="calc-top-row">' +
            '<div class="calc-top-title">' +
              '<span class="calc-eyebrow">' + esc(tabMeta.desc) + "</span>" +
              "<h2>" + esc(tabMeta.title) + "</h2>" +
            "</div>" +
            '<div class="calc-top-controls">' +
              '<input type="text" id="infoTableSearch" class="search-input info-search-input" value="' + esc(_state.infoSearch[tabMeta.key] || "") + '" placeholder="버프명, 카테고리 검색" aria-label="전투 버프 검색" />' +
              '<span class="muted-note"><strong>' + renderedCount + "</strong>행</span>" +
            "</div>" +
          "</div>" +
          jumpChips +
        "</section>" +
        tablesHtml +
      "</div>";
  }

  function render() {
    renderSubTabs();
    var ws = $("infoWorkspace");
    if (!ws) return;
    var tabMeta = SUB_TABS.find(function (t) { return t.key === _state.activeSubTab; }) || SUB_TABS[0];
    if (tabMeta.key === "boss_timer" && global.TWBossTimer) {
      global.TWBossTimer.renderView(ws, tabMeta);
    } else if (tabMeta.key === "updates" && global.TWInfoEventsUpdates) {
      global.TWInfoEventsUpdates.renderUpdatesView(ws, tabMeta);
    } else if (tabMeta.key === "events" && global.TWInfoEventsUpdates) {
      global.TWInfoEventsUpdates.renderEventsView(ws, tabMeta);
    } else if (tabMeta.key === "char_compare" && global.TWCharCompare) {
      ws.innerHTML = '<div class="info-shell">' + global.TWCharCompare.renderHtml() + "</div>";
    } else if (tabMeta.key === "skill") renderSkillView(ws);
    else if (tabMeta.key === "seed") renderSeedView(ws);
    else if (tabMeta.key === "battle_buff") renderBattleBuffView(ws, tabMeta);
    else renderInfoTableView(ws, tabMeta);
  }

  function bindEvents() {
    if (!_tabsBound) {
      var tabs = $("infoSubTabs");
      if (tabs) {
        _tabsBound = true;
        tabs.addEventListener("click", function (e) {
          var btn = e.target.closest("[data-info-subtab]");
          if (!btn) return;
          setActiveSubTab(btn.dataset.infoSubtab);
        });
      }
    }

    if (_bound) return;
    var ws = $("infoWorkspace");
    if (!ws) return;
    _bound = true;

    // CSP-safe capture-phase image error fallback
    ws.addEventListener("error", function (e) {
      var img = e.target;
      if (!img || img.tagName !== "IMG") return;
      if (img.parentElement) img.parentElement.classList.add("is-fallback");
    }, true);

    ws.addEventListener("input", function (e) {
      if (_state.activeSubTab === "boss_timer" && global.TWBossTimer && global.TWBossTimer.handleInput(e)) return;
      if (_state.activeSubTab === "char_compare" && global.TWCharCompare && global.TWCharCompare.handleInput(e)) return;
      if (global.TWInfoEventsUpdates && global.TWInfoEventsUpdates.handleInput(e)) return;
      if (e.target.id === "infoSkillSearch") {
        var pos = e.target.selectionStart;
        _state.skillSearch = e.target.value;
        render();
        var next = $("infoSkillSearch");
        if (next) {
          next.focus();
          try { next.setSelectionRange(pos, pos); } catch (_) {}
        }
      } else if (e.target.id === "infoTableSearch") {
        var pos2 = e.target.selectionStart;
        _state.infoSearch[_state.activeSubTab] = e.target.value;
        render();
        var next2 = $("infoTableSearch");
        if (next2) {
          next2.focus();
          try { next2.setSelectionRange(pos2, pos2); } catch (_) {}
        }
      }
    });

    ws.addEventListener("change", function (e) {
      if (_state.activeSubTab === "boss_timer" && global.TWBossTimer && global.TWBossTimer.handleChange(e)) return;
      if (_state.activeSubTab === "char_compare" && global.TWCharCompare && global.TWCharCompare.handleChange(e)) return;
      if (global.TWInfoEventsUpdates && global.TWInfoEventsUpdates.handleChange(e)) return;
      if (e.target.dataset && e.target.dataset.infoCheck === "only-table") {
        _state.onlyWithTable = Boolean(e.target.checked);
        render();
      }
    });

    ws.addEventListener("submit", function (e) {
      if (global.TWInfoEventsUpdates && global.TWInfoEventsUpdates.handleSubmit(e)) return;
    });

    ws.addEventListener("click", function (e) {
      if (_state.activeSubTab === "boss_timer" && global.TWBossTimer && global.TWBossTimer.handleClick(e)) return;
      if (_state.activeSubTab === "char_compare" && global.TWCharCompare && global.TWCharCompare.handleClick(e)) return;
      if (global.TWInfoEventsUpdates && global.TWInfoEventsUpdates.handleClick(e)) return;
      var btn = e.target.closest("[data-info-action]");
      if (!btn) return;
      var action = btn.dataset.infoAction;

      if (action === "select-char") {
        _state.userPickedChar = true;
        _state.activeCharId = btn.dataset.charId;
        render();
      } else if (action === "sync-profile-char") {
        _state.userPickedChar = false;
        syncActiveCharFromProfile(true);
        render();
      } else if (action === "mastery-mode") {
        _state.masteryMode = btn.dataset.mode || "both";
        render();
      } else if (action === "filter-section") {
        _state.infoSectionFilter[_state.activeSubTab] = btn.dataset.section || "all";
        render();
      } else if (action === "open-calc") {
        _callbacks.onOpenCalcTab(btn.dataset.calcTab || "hit");
      } else if (action === "open-eta-hub") {
        if (global.TWNav && global.TWNav.triggerRouteById) global.TWNav.triggerRouteById("eta-ranking");
      } else if (action === "toggle-seed-item") {
        var sel = Object.assign({}, loadSeedSelection());
        var name = btn.dataset.seedName;
        var exGrp = btn.dataset.exclude || "";
        var nextOn = !sel[name];
        if (nextOn && exGrp) {
          var sd = getPageData("weekly_seed_limit");
          ((sd && sd.zones) || []).forEach(function (z) {
            (z.groups || []).forEach(function (g) {
              (g.items || []).forEach(function (it) {
                if (it.excludeGroup === exGrp && it.name !== name) sel[it.name] = false;
              });
            });
          });
        }
        sel[name] = nextOn;
        saveSeedSelection(sel);
        render();
      } else if (action === "seed-zone-all" || action === "seed-zone-none") {
        var zKey = btn.dataset.zone;
        var sel2 = Object.assign({}, loadSeedSelection());
        var sd2 = getPageData("weekly_seed_limit");
        var turnOn = action === "seed-zone-all";
        var usedEx = {};
        ((sd2 && sd2.zones) || []).forEach(function (z) {
          if (z.zoneKey !== zKey) return;
          (z.groups || []).forEach(function (g) {
            (g.items || []).forEach(function (it) {
              if (!turnOn) {
                sel2[it.name] = false;
              } else if (it.excludeGroup) {
                if (!usedEx[it.excludeGroup] && it.defaultSelected) {
                  sel2[it.name] = true;
                  usedEx[it.excludeGroup] = true;
                } else {
                  sel2[it.name] = false;
                }
              } else {
                sel2[it.name] = true;
              }
            });
          });
        });
        saveSeedSelection(sel2);
        render();
      } else if (action === "seed-reset") {
        saveSeedSelection(buildDefaultSeedSelection(getPageData("weekly_seed_limit")));
        render();
        _callbacks.onToast("주간 시드 한도 선택을 기본값으로 복원했습니다.");
      }
    });
  }

  function setActiveSubTab(tabKey) {
    var exists = SUB_TABS.some(function (t) { return t.key === tabKey; });
    if (!exists) return false;
    _state.activeSubTab = tabKey;
    if (tabKey === "skill") syncActiveCharFromProfile(false);
    render();
    _callbacks.onSubTabChange(tabKey);
    return true;
  }

  function getActiveSubTab() {
    return _state.activeSubTab;
  }

  function setSkillChar(charId) {
    _state.activeCharId = charId;
    if (_state.activeSubTab === "skill") render();
  }

  function init(config) {
    var cfg = config || {};
    _skills = Array.isArray(cfg.skills) ? cfg.skills : [];
    _mastery = cfg.mastery && typeof cfg.mastery === "object" ? cfg.mastery : null;
    _pages = cfg.infoPages && typeof cfg.infoPages === "object" ? cfg.infoPages : {};
    if (!syncActiveCharFromProfile(false) && _skills.length && !_skills.some(function (c) { return c.charId === _state.activeCharId; })) {
      _state.activeCharId = _skills[0].charId;
    }
    if (typeof cfg.onSubTabChange === "function") _callbacks.onSubTabChange = cfg.onSubTabChange;
    if (typeof cfg.onOpenCalcTab === "function") _callbacks.onOpenCalcTab = cfg.onOpenCalcTab;
    if (typeof cfg.onToast === "function") _callbacks.onToast = cfg.onToast;
    if (global.TWBossTimer) {
      global.TWBossTimer.init({
        data: cfg.fieldBossTimer,
        onJumpToQuest: typeof cfg.onJumpToQuest === "function" ? cfg.onJumpToQuest : function () {},
        onToast: _callbacks.onToast,
        onRefresh: render
      });
    }
    if (global.TWInfoEventsUpdates) {
      global.TWInfoEventsUpdates.init({
        data: cfg.eventsUpdates,
        onToast: _callbacks.onToast,
        onRefresh: render
      });
    }
    if (global.TWCharCompare) {
      global.TWCharCompare.init({
        data: cfg.charCompare,
        onRefresh: render,
        onOpenSkillChar: function (cid) {
          _state.activeCharId = cid;
          setActiveSubTab("skill");
        },
        onOpenCalcDamage: function () {
          _callbacks.onOpenCalcTab("damage");
        },
        onOpenEta: function () {
          if (global.TWNav && global.TWNav.triggerRouteById) global.TWNav.triggerRouteById("eta-ranking");
        },
        onToast: _callbacks.onToast
      });
    }
    bindEvents();
    render();
  }

  global.TWInfo = {
    SUB_TABS: SUB_TABS,
    init: init,
    render: render,
    setActiveSubTab: setActiveSubTab,
    getActiveSubTab: getActiveSubTab,
    setSkillChar: setSkillChar,
    calculateSeedSummary: calculateSeedSummary,
    fmtSeedMan: fmtSeedMan
  };
})(window);
