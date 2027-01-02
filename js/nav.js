/* TalesWeaver DB - Unified Navigation (6 Purpose-Driven Menus + 2-Column Contextual Dropdown + Mobile Drawer + Bottom Nav)
 * Plain global script (window.TWNav) compatible with file:// and static hosting.
 */
(function (global) {
  "use strict";

  var ICONS = {
    home: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 10.5L12 3l9 7.5"/><path d="M5 9.5V20a1 1 0 0 0 1 1h4.5v-6h3v6H18a1 1 0 0 0 1-1V9.5"/></svg>',
    build: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4.5 20a7.5 7.5 0 0 1 15 0"/></svg>',
    play: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><polygon points="15.5 8.5 13.5 13.5 8.5 15.5 10.5 10.5 15.5 8.5"/></svg>',
    live: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><polyline points="12 7 12 12 15.5 14"/></svg>',
    db: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 5.5A2.5 2.5 0 0 1 4.5 3H10a2 2 0 0 1 2 2v14.5a1.5 1.5 0 0 0-1.5-1.5H2z"/><path d="M22 5.5A2.5 2.5 0 0 0 19.5 3H14a2 2 0 0 0-2 2v14.5a1.5 1.5 0 0 1 1.5-1.5H22z"/></svg>',
    tools: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="2.5" width="16" height="19" rx="2.5"/><rect x="7.5" y="6" width="9" height="4" rx="1"/><circle cx="8.5" cy="14" r="1"/><circle cx="12" cy="14" r="1"/><circle cx="15.5" cy="14" r="1"/><circle cx="8.5" cy="17.5" r="1"/><circle cx="12" cy="17.5" r="1"/><circle cx="15.5" cy="17.5" r="1"/></svg>',
    menu: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" aria-hidden="true"><line x1="4" y1="6.5" x2="20" y2="6.5"/><line x1="4" y1="12" x2="20" y2="12"/><line x1="4" y1="17.5" x2="20" y2="17.5"/></svg>',
    chevron: '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="6 9 12 15 18 9"/></svg>'
  };

  var MENU_CONFIG = [
    {
      key: "home",
      label: "홈",
      icon: "home",
      direct: true,
      route: { id: "home", groupKey: "home", view: "home", label: "홈" }
    },
    {
      key: "build",
      label: "내 캐릭터",
      icon: "build",
      tagline: "장비 세팅 · 효율 비교 · 19캐릭터 스킬",
      sections: [
        {
          title: "세팅 · 분석",
          items: [
            { id: "build-multi-char", label: "다캐릭터 통합 관리", desc: "모든 캐릭터의 숙제·수익·성장 목표", view: "multi-char", status: "ready" },
            { id: "build-loadout", label: "내 스펙 · 장비 세팅", desc: "스탯·장비·어빌리티·내실 통합 관리", view: "build", subTab: "loadout", status: "ready" },
            { id: "build-inventory", label: "보유 아이템 · 창고", desc: "보유량과 창고 기록", view: "item-catalog", subTab: "inventory", status: "ready" },
            { id: "build-item-plans", label: "목표 재료", desc: "각성·제작에 필요한 재료", view: "item-catalog", subTab: "plans", status: "ready" },
            { id: "build-compare", label: "어빌 · 세팅 효율 비교", desc: "교체 전후 딜·명중·크리 증감 비교", view: "build", subTab: "compare", status: "ready" }
          ]
        },
        {
          title: "캐릭터 분석",
          items: [
            { id: "info-char-compare", label: "19캐릭터 성능 비교", desc: "동일 장비 보스·사냥·가성비 그래프", view: "info", subTab: "char_compare", status: "ready" },
            { id: "info-skill", label: "스킬 · 마스터리 가이드", desc: "극한 계수표 및 사냥/보스 마스터리", view: "info", subTab: "skill", status: "ready" }
          ]
        }
      ]
    },
    {
      key: "play",
      label: "육성 · 공략",
      icon: "play",
      tagline: "퀘스트 동선 · 일일/주간 숙제 · 쌩뉴비부터 보스까지",
      sections: [
        {
          title: "퀘스트 · 숙제",
          items: [
            { id: "quests-graph", label: "퀘스트 선행 관계도", desc: "50개 노드 선행 역추적 · 동선 체크", view: "quests", cycle: "all", status: "ready" },
            { id: "quests-daily", label: "일일 · 주간 숙제", desc: "KST 자동 리셋 · 입장 컷라인 판정", view: "quests", cycle: "daily", status: "ready" },
            { id: "quests-episodes", label: "에피소드 · 퀘스트 도감", desc: "챕터·외전 전체 스토리 정리", view: "episodes", status: "ready" },
            { id: "guide-inner", label: "6대 내실 가이드", desc: "룬·코어·렐릭·커프·아그네스 정리", view: "inner-guide", status: "ready" }
          ]
        },
        {
          title: "실전 가이드",
          items: [
            { id: "guide-newbie", label: "0→310 쌩뉴비 육성", desc: "버닝·노버닝 단계별 육성 로드맵", view: "guide", subTab: "newbie", status: "ready" },
            { id: "guide-specup", label: "빠른 성장 · 진입 루트", desc: "만렙 이후 던전 진입 순서 · 체크", view: "guide", subTab: "specup", status: "ready" },
            { id: "guide-boss", label: "보스 · 던전 실전 공략", desc: "36종 보스 컷·핵심 패턴·득템·영상", view: "guide", subTab: "boss", status: "ready" },
            { id: "guide-eclipse-craft", label: "장비 제작 · 훈장 · 파밍", desc: "이클립스·아퀼 제작 · 훈장 · 주화단", view: "guide", subTab: "eclipse_craft", status: "ready" },
            { id: "guide-moncard", label: "몬스터카드 제작", desc: "조합냥이 · 11랭 8스킬 금카 · 재뽑", view: "guide", subTab: "moncard", status: "ready" }
          ]
        }
      ]
    },
    {
      key: "live",
      label: "라이브 · 시세",
      icon: "live",
      tagline: "실시간 보스 타이머 · 이벤트 · 시세 · 랭킹",
      sections: [
        {
          title: "실시간 · 일정",
          items: [
            { id: "info-boss-timer", label: "필드보스 알리미 · 생일", desc: "5종 KST 알림 · 19캐릭 생일 달력", view: "info", subTab: "boss_timer", status: "ready" },
            { id: "info-events", label: "이벤트 달력", desc: "진행 중 이벤트 D-day · 월간 일정", view: "info", subTab: "events", status: "ready" },
            { id: "info-updates", label: "업데이트 현황", desc: "최신 패치노트 및 DB 반영 이력", view: "info", subTab: "updates", status: "ready" }
          ]
        },
        {
          title: "경제 · 랭킹 · 공식",
          items: [
            { id: "market-prices", label: "거래 · 시세 · 적정가", desc: "기준 시세 55종 · 직작/완제품 비교", view: "market", subTab: "prices", status: "ready" },
            { id: "eta-ranking", label: "에타 순위 · 인구 통계", desc: "직업별 에타 순위 · 성장 · 돌파 추적", view: "eta", subTab: "ranking", status: "ready" },
            { id: "info-official-portal", label: "공홈 · 18종 확률 포털", desc: "공식 가이드 · 확률표 · 랭킹 바로가기", view: "info", subTab: "official_portal", status: "ready" }
          ]
        }
      ]
    },
    {
      key: "db",
      label: "도감 · DB",
      icon: "db",
      tagline: "장비·어빌·외형 카탈로그 및 핵심 시스템 백과",
      sections: [
        {
          title: "장비·외형 DB",
          items: [
            { id: "db-equipment", label: "장비 DB", catalogLabel: "장비", desc: "501종 스탯·한계작·최대 3종 비교", view: "items", subTab: "equipment", status: "ready" },
            { id: "db-encyclopedia", label: "아이템 백과사전", catalogLabel: "아이템 백과사전", desc: "재료 획득처·사용처·보유량", view: "item-catalog", subTab: "catalog", status: "ready" },
            { id: "db-ability", label: "어빌리티 DB", catalogLabel: "어빌리티", desc: "부위·계열별 어빌리티 효과 검색", view: "items", subTab: "ability", status: "ready" },
            { id: "db-options", label: "공식 부가옵션 DB", catalogLabel: "공식 부가옵션", desc: "부위·등급별 옵션 및 이솔렛 예외", view: "items", subTab: "options", status: "ready" },
            { id: "db-avatar", label: "외형 DB (아바타·무기·의상·헤어)", catalogLabel: "외형", children: ["db-avatar", "db-ext-weapon", "db-ext-costume", "db-hair"], desc: "4,130종 통합 카탈로그 · 60개 페이징", view: "items", subTab: "avatar", status: "ready" }
          ]
        },
        {
          title: "시스템 백과",
          items: [
            { id: "info-seed", label: "주간 보상·성장", catalogLabel: "주간 보상·성장", children: ["info-seed", "info-crown", "info-soul"], desc: "주간 시드 한도 · 크라운 · 소울 링크", view: "info", subTab: "seed", status: "ready" },
            { id: "info-battle-buff", label: "전투 · 경험치 · 레어 버프", catalogLabel: "버프", children: ["info-battle-buff", "info-exp-buff", "info-rare-buff"], desc: "버프 한도 및 중복 불가 규칙표", view: "info", subTab: "battle_buff", status: "ready" },
            { id: "info-special-title-pet", label: "스페셜 · 칭호 · 펫 도감", catalogLabel: "스페셜·칭호·펫", desc: "연마류·명예의 서·N-펫 10종·S스킬", view: "info", subTab: "special_title_pet", status: "ready" },
            { id: "info-basic-systems", label: "기초 · 최신 시스템 · 에타", catalogLabel: "기초·최신 시스템", children: ["info-basic-systems", "info-latest-systems", "info-eta"], desc: "재분배·8속성·상속·버프 연구·改-세크리드", view: "info", subTab: "basic_systems", status: "ready" }
          ]
        }
      ]
    },
    {
      key: "tools",
      label: "계산 · 시뮬",
      icon: "tools",
      tagline: "독립형 장비 시뮬레이터 · 육성·파밍 비용 플래너 (실시간 스펙 계산은 내 캐릭터 HUD 통합)",
      sections: [
        {
          title: "장비 시뮬레이터",
          items: [
            { id: "calc-weapon", label: "무기 강화 대미지", desc: "+0~+15 5등급 추가 대미지 구간", view: "calc", subTab: "weapon", status: "ready" },
            { id: "calc-encrypt", label: "인크립트 최적화", desc: "기대비용 최소 조합(DP) 탐색", view: "calc", subTab: "encrypt", status: "ready" },
            { id: "calc-inherit", label: "상속서 계산기", desc: "필요 주문서 수 · 70% 상속치 계산", view: "calc", subTab: "inherit", status: "ready" },
            { id: "sim-encrypt", label: "확률 · 강화 시뮬", desc: "인크립트·강화·코어·시에나·재분배 체험", view: "sim", subTab: "encrypt", status: "ready" },
            { id: "sim-avatar", label: "아바타 시뮬레이터", desc: "코디 보드 · 레이어 조합 · 염색", view: "sim", subTab: "avatar", status: "ready" }
          ]
        },
        {
          title: "육성 · 파밍 플래너",
          items: [
            { id: "calc-eta", label: "에타 성장 플래너", desc: "목표 레벨 소요일 · 누적 재료 계산", view: "calc", subTab: "eta", status: "ready" },
            { id: "calc-equipment", label: "장비 제작 재료", desc: "아카드~이클립스 티어업 제작 비용", view: "calc", subTab: "equipment", status: "ready" },
            { id: "calc-inner", label: "내실 업그레이드", desc: "코어·렐릭·소울링크·발굴지 총비용", view: "calc", subTab: "inner", status: "ready" },
            { id: "calc-farming", label: "파밍 · ELSO · 주화단", desc: "어밴던·주간 ELSO·주화단 기대 수익", view: "calc", subTab: "farming", status: "ready" },
            { id: "build-loadout", label: "내 캐릭터 스펙 HUD", desc: "명중·크리·계수·딜·1킬·도핑 통합", view: "build", subTab: "loadout", status: "ready" }
          ]
        }
      ]
    }
  ];

  // Backward-compatibility map for consolidated legacy route IDs
  var LEGACY_ROUTES = {
    "db-ext-weapon": { id: "db-ext-weapon", activeItemId: "db-avatar", groupKey: "db", label: "확장 무기 DB", view: "items", subTab: "ext_weapon" },
    "db-ext-costume": { id: "db-ext-costume", activeItemId: "db-avatar", groupKey: "db", label: "확장 의상 DB", view: "items", subTab: "ext_costume" },
    "db-hair": { id: "db-hair", activeItemId: "db-avatar", groupKey: "db", label: "헤어 DB", view: "items", subTab: "hair" },
    "quests-inner": { id: "quests-inner", activeItemId: "calc-inner", groupKey: "tools", label: "내실 현황 · 계산", view: "calc", subTab: "inner" },
    "guide-medals-cash": { id: "guide-medals-cash", activeItemId: "guide-eclipse-craft", groupKey: "play", label: "훈장 도감 · 추천 캐시", view: "guide", subTab: "medals_cash" },
    "guide-farming": { id: "guide-farming", activeItemId: "guide-eclipse-craft", groupKey: "play", label: "파밍 · 주화단 · 방구차", view: "guide", subTab: "farming_guide" },
    "info-exp-buff": { id: "info-exp-buff", activeItemId: "info-battle-buff", groupKey: "db", label: "경험치 버프", view: "info", subTab: "exp_buff" },
    "info-rare-buff": { id: "info-rare-buff", activeItemId: "info-battle-buff", groupKey: "db", label: "레어 버프", view: "info", subTab: "rare_buff" },
    "info-eta": { id: "info-eta", activeItemId: "info-basic-systems", groupKey: "db", label: "에타 정보", view: "info", subTab: "eta" },
    "info-latest-systems": { id: "info-latest-systems", activeItemId: "info-basic-systems", groupKey: "db", label: "최신 시스템", view: "info", subTab: "latest_systems" },
    "info-crown": { id: "info-crown", activeItemId: "info-seed", groupKey: "db", label: "크라운", view: "info", subTab: "crown" },
    "info-soul": { id: "info-soul", activeItemId: "info-seed", groupKey: "db", label: "소울 링크", view: "info", subTab: "soul_link" },
    "market-appraise": { id: "market-appraise", activeItemId: "market-prices", groupKey: "live", label: "장비 적정가 · 직작", view: "market", subTab: "appraise" },
    "calc-acc": { id: "calc-acc", activeItemId: "build-loadout", groupKey: "tools", label: "명중 · 크리티컬 (상세)", view: "calc", subTab: "hit" },
    "calc-damage": { id: "calc-damage", activeItemId: "build-loadout", groupKey: "tools", label: "계수 · 대미지 (상세)", view: "calc", subTab: "damage" },
    "calc-exp": { id: "calc-exp", activeItemId: "build-loadout", groupKey: "tools", label: "경험치 버프 계산기", view: "calc", subTab: "exp" },
    "calc-rare": { id: "calc-rare", activeItemId: "build-loadout", groupKey: "tools", label: "레어 버프 계산기", view: "calc", subTab: "rare" },
    "calc-onekill": { id: "calc-onekill", activeItemId: "build-loadout", groupKey: "tools", label: "사냥터 1킬 (상세)", view: "calc", subTab: "onekill" },
    "sim-enhance": { id: "sim-enhance", activeItemId: "sim-encrypt", groupKey: "tools", label: "장비 강화", view: "sim", subTab: "enhance" },
    "sim-core": { id: "sim-core", activeItemId: "sim-encrypt", groupKey: "tools", label: "코어 · 신조 렐릭", view: "sim", subTab: "core" },
    "sim-relic": { id: "sim-relic", activeItemId: "sim-encrypt", groupKey: "tools", label: "신조 렐릭", view: "sim", subTab: "relic" },
    "sim-siena-aura": { id: "sim-siena-aura", activeItemId: "sim-encrypt", groupKey: "tools", label: "시에나 · 에이라의 망치", view: "sim", subTab: "siena_aura" },
    "sim-siena-amp": { id: "sim-siena-amp", activeItemId: "sim-encrypt", groupKey: "tools", label: "시에나 증폭", view: "sim", subTab: "siena_amp" },
    "sim-hammer": { id: "sim-hammer", activeItemId: "sim-encrypt", groupKey: "tools", label: "에이라의 망치", view: "sim", subTab: "eira_hammer" },
    "sim-restat": { id: "sim-restat", activeItemId: "sim-encrypt", groupKey: "tools", label: "재분배 · 누적 확률", view: "sim", subTab: "restat" },
    "sim-rates": { id: "sim-rates", activeItemId: "sim-encrypt", groupKey: "tools", label: "누적 확률", view: "sim", subTab: "rates" }
  };

  var LEGACY_GROUP_MAP = {
    home: "home",
    build: "build",
    quests: "play",
    guide: "play",
    "inner-guide": "play",
    episodes: "play",
    play: "play",
    info: "live",
    market: "live",
    eta: "live",
    live: "live",
    db: "db",
    items: "db",
    calc: "tools",
    sim: "tools",
    tools: "tools"
  };

  var _activeGroupKey = "home";
  var _activeItemId = "home";
  var _hoveredGroupKey = null;
  var _megaOpen = false;
  var _drawerOpen = false;
  var _expandedDrawerGroups = new Set(["play", "live", "db"]);
  var _closeTimer = null;
  var _onNavigate = function () {};
  var _bound = false;
  var _catalogRoutes = {};
  var _catalogMarkup = new WeakMap();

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

  function findGroup(groupKey) {
    var norm = LEGACY_GROUP_MAP[groupKey] || groupKey;
    for (var i = 0; i < MENU_CONFIG.length; i++) {
      if (MENU_CONFIG[i].key === norm) return MENU_CONFIG[i];
    }
    return null;
  }

  function findItem(itemId) {
    if (!itemId) return null;
    for (var i = 0; i < MENU_CONFIG.length; i++) {
      var g = MENU_CONFIG[i];
      if (g.direct && g.route && g.route.id === itemId) {
        return { group: g, item: g.route, activeItemId: g.route.id };
      }
      var secs = g.sections || [];
      for (var s = 0; s < secs.length; s++) {
        var items = secs[s].items || [];
        for (var j = 0; j < items.length; j++) {
          if (items[j].id === itemId) {
            return { group: g, item: items[j], activeItemId: items[j].id };
          }
        }
      }
    }
    var leg = LEGACY_ROUTES[itemId];
    if (leg) {
      var lg = findGroup(leg.groupKey);
      if (lg) {
        return { group: lg, item: leg, activeItemId: leg.activeItemId || leg.id };
      }
    }
    return null;
  }

  function catalogButton(routeId, label, active, level) {
    return '<button type="button" class="catalog-button" data-catalog-route="' + esc(routeId) +
      '" data-catalog-focus="' + esc(level + "-" + routeId) + '"' + (active ? ' aria-current="true"' : "") +
      ">" + esc(label) + "</button>";
  }

  function renderCatalogNavigation(mount, view, activeTab, tabs) {
    if (!mount) return;
    var sections = findGroup("db").sections;
    var section = sections.find(function (entry) { return entry.items[0].view === view; });
    var groups = section.items.filter(function (item) { return item.catalogLabel; });
    var selected = groups.find(function (group) {
      return (group.children || [group.id]).some(function (id) { return findItem(id).item.subTab === activeTab; });
    });
    var markup;

    function pageButton(item) {
      var tab = tabs.find(function (entry) { return entry.key === item.subTab; });
      return catalogButton(item.id, tab.navLabel || tab.label, item.subTab === activeTab, "page");
    }

    if (selected) {
      var activeId = (selected.children || [selected.id]).find(function (id) {
        return findItem(id).item.subTab === activeTab;
      });
      _catalogRoutes[view] = activeId;
      markup = '<div class="catalog-domains" role="group" aria-label="도감 · DB">' + sections.map(function (entry) {
        var first = entry.items[0];
        var isActive = first.view === view;
        return '<button type="button" class="catalog-button" data-catalog-domain="' + esc(first.view) +
          '" data-catalog-focus="domain-' + esc(first.view) + '"' + (isActive ? ' aria-current="true"' : "") +
          ">" + esc(entry.title) + "</button>";
      }).join("") + "</div>" +
        '<div class="catalog-groups" role="group" aria-label="' + esc(section.title) + ' 분류">' +
        groups.map(function (group) {
          return catalogButton(group.id, group.catalogLabel, group === selected, "group");
        }).join("") + "</div>" +
        '<select class="catalog-group-select select-input" aria-label="' + esc(section.title) +
        ' 분류" data-catalog-focus="group-select">' + groups.map(function (group) {
          return '<option value="' + esc(group.id) + '"' + (group === selected ? " selected" : "") +
            ">" + esc(group.catalogLabel) + "</option>";
        }).join("") + "</select>";
      if (selected.children) {
        markup += '<div class="catalog-pages" role="group" aria-label="' + esc(selected.catalogLabel) + ' 항목">' +
          selected.children.map(function (id) { return pageButton(findItem(id).item); }).join("") + "</div>";
      }
    } else {
      // Info also hosts pages reached from the live and character menus.
      var area = ["live", "build"].map(findGroup).find(function (group) {
        return group.sections.some(function (entry) {
          return entry.items.some(function (item) { return item.view === view && item.subTab === activeTab; });
        });
      });
      markup = area ? '<div class="catalog-pages" role="group" aria-label="' + esc(area.label) + '">' +
        area.sections.map(function (entry) {
          return entry.items.filter(function (item) { return item.view === view; }).map(pageButton).join("");
        }).join("") + "</div>" : "";
    }

    if (_catalogMarkup.get(mount) === markup) return;
    var focused = mount.contains(document.activeElement) && document.activeElement.dataset.catalogFocus;
    mount.innerHTML = markup;
    _catalogMarkup.set(mount, markup);
    if (focused) {
      var replacement = mount.querySelector('[data-catalog-focus="' + focused + '"]');
      if (replacement) replacement.focus({ preventScroll: true });
    }
  }

  function bindCatalogNavigation(mount) {
    mount.addEventListener("click", function (e) {
      var button = e.target.closest("[data-catalog-route], [data-catalog-domain]");
      if (!button || button.hasAttribute("aria-current")) return;
      if (button.dataset.catalogRoute) {
        triggerRouteById(button.dataset.catalogRoute, button);
      } else {
        var view = button.dataset.catalogDomain;
        var section = findGroup("db").sections.find(function (entry) { return entry.items[0].view === view; });
        triggerRouteById(_catalogRoutes[view] || section.items[0].id, button);
      }
    });
    mount.addEventListener("change", function (e) {
      if (e.target.matches(".catalog-group-select")) triggerRouteById(e.target.value, e.target);
    });
  }

  function renderDesktopNav() {
    var nav = $("desktopNav");
    var shortcuts = $("headerShortcuts");
    if (!nav || !shortcuts) return;
    var menuButtons = [];
    var shortcutButtons = [];
    MENU_CONFIG.forEach(function (g) {
      var isShortcut = g.key === "build" || g.key === "tools";
      var isActive = g.key === _activeGroupKey;
      var isHover = g.key === _hoveredGroupKey && _megaOpen;
      var label = g.key === "tools" ? "계산기" : g.label;
      (isShortcut ? shortcutButtons : menuButtons).push(
        '<button type="button" class="nav-top-btn' + (isActive ? " active" : "") + (isHover ? " is-hovered" : "") + '"' +
          ' data-nav-group="' + esc(g.key) + '"' +
          ' aria-expanded="' + (g.direct ? "false" : String(Boolean(_megaOpen && _hoveredGroupKey === g.key))) + '">' +
          '<span class="nav-icon">' + (ICONS[g.icon] || "") + "</span>" +
          "<span>" + esc(label) + "</span>" +
          (g.direct ? "" : '<span class="nav-caret" aria-hidden="true">' + ICONS.chevron + "</span>") +
        "</button>"
      );
    });
    nav.innerHTML = menuButtons.join("");
    shortcuts.innerHTML = shortcutButtons.join("");
  }

  function renderMegaMenu() {
    var grid = $("megaMenuGrid");
    var panel = $("megaMenuPanel");
    if (!grid || !panel) return;

    var g = _megaOpen ? findGroup(_hoveredGroupKey || _activeGroupKey) : null;
    if (!g || g.direct || !Array.isArray(g.sections) || !g.sections.length) {
      panel.classList.remove("open");
      panel.setAttribute("aria-hidden", "true");
      grid.innerHTML = "";
      return;
    }

    var sectionsHtml = g.sections.map(function (sec) {
      var links = (sec.items || []).map(function (it) {
        var isActiveLink = it.id === _activeItemId;
        return (
          '<button type="button" class="mega-card-link' + (isActiveLink ? " is-active-link" : "") + '"' +
            ' data-nav-group="' + esc(g.key) + '" data-nav-item="' + esc(it.id) + '">' +
            '<span class="mega-card-title">' + esc(it.label) + "</span>" +
            (it.desc ? '<span class="mega-card-desc">' + esc(it.desc) + "</span>" : "") +
          "</button>"
        );
      }).join("");
      return (
        '<div class="mega-section">' +
          '<div class="mega-section-title">' + esc(sec.title) + "</div>" +
          '<div class="mega-section-list">' + links + "</div>" +
        "</div>"
      );
    }).join("");

    grid.innerHTML =
      '<div class="mega-panel-head">' +
        '<div class="mega-panel-head-left">' +
          '<span class="mega-panel-icon">' + (ICONS[g.icon] || "") + "</span>" +
          "<strong>" + esc(g.label) + "</strong>" +
          (g.tagline ? '<span class="mega-panel-tagline">' + esc(g.tagline) + "</span>" : "") +
        "</div>" +
        '<button type="button" class="mega-search-hint" data-mega-search="1">통합 검색 <kbd>⌘K</kbd></button>' +
      "</div>" +
      '<div class="mega-sections-grid">' + sectionsHtml + "</div>";

    panel.classList.add("open");
    panel.setAttribute("aria-hidden", "false");
  }

  function renderMobileDrawer() {
    var nav = $("mobileDrawerNav");
    if (!nav) return;
    nav.innerHTML = MENU_CONFIG.map(function (g) {
      var isActive = g.key === _activeGroupKey;
      if (g.direct) {
        return (
          '<button type="button" class="drawer-direct-btn' + (isActive ? " active" : "") + '"' +
            ' data-drawer-group="' + esc(g.key) + '" data-drawer-item="' + esc(g.route.id) + '">' +
            '<span class="nav-icon">' + (ICONS[g.icon] || "") + "</span>" +
            "<span>" + esc(g.label) + "</span>" +
          "</button>"
        );
      }
      var isExpanded = _expandedDrawerGroups.has(g.key);
      var subHtml = (g.sections || []).map(function (sec) {
        var links = (sec.items || []).map(function (it) {
          var isActItem = it.id === _activeItemId;
          return (
            '<button type="button" class="drawer-sub-link' + (isActItem ? " active" : "") + '"' +
              ' data-drawer-group="' + esc(g.key) + '" data-drawer-item="' + esc(it.id) + '">' +
              "<span>" + esc(it.label) + "</span>" +
            "</button>"
          );
        }).join("");
        return '<div class="drawer-section-title">' + esc(sec.title) + "</div>" + links;
      }).join("");
      return (
        '<div class="drawer-group' + (isExpanded ? " expanded" : "") + '">' +
          '<button type="button" class="drawer-group-btn' + (isActive ? " active" : "") + '" data-drawer-toggle="' + esc(g.key) + '" aria-expanded="' + String(isExpanded) + '">' +
            '<span class="drawer-group-label"><span class="nav-icon">' + (ICONS[g.icon] || "") + "</span><span>" + esc(g.label) + "</span></span>" +
            '<span class="drawer-chevron">' + ICONS.chevron + "</span>" +
          "</button>" +
          '<div class="drawer-sub-list">' + subHtml + "</div>" +
        "</div>"
      );
    }).join("");
  }

  function renderMobileBottomNav() {
    var nav = $("mobileBottomNav");
    if (!nav) return;
    var tabs = [
      { key: "home", label: "홈", icon: "home", itemId: "home" },
      { key: "play", label: "공략", icon: "play", itemId: "quests-graph" },
      { key: "db", label: "도감", icon: "db", itemId: "db-equipment" },
      { key: "tools", label: "계산", icon: "tools", itemId: "calc-acc" },
      { key: "menu", label: "메뉴", icon: "menu", isMenu: true }
    ];
    nav.innerHTML = tabs.map(function (t) {
      var isAct = t.isMenu
        ? (_drawerOpen || _activeGroupKey === "build" || _activeGroupKey === "live")
        : (!_drawerOpen && _activeGroupKey === t.key);
      return (
        '<button type="button" class="bottom-nav-btn' + (isAct ? " active" : "") + '"' +
          (t.isMenu ? ' data-bottom-menu="1"' : ' data-bottom-group="' + esc(t.key) + '" data-bottom-item="' + esc(t.itemId) + '"') +
          ' aria-current="' + (isAct ? "page" : "false") + '">' +
          '<span class="bottom-nav-icon">' + (ICONS[t.icon] || "") + "</span>" +
          '<span class="bottom-nav-label">' + esc(t.label) + "</span>" +
        "</button>"
      );
    }).join("");
  }

  function syncDesktopStates() {
    var shell = document.querySelector(".header-shell");
    if (shell) {
      shell.querySelectorAll(".nav-top-btn[data-nav-group]").forEach(function (btn) {
        var key = btn.dataset.navGroup;
        var g = findGroup(key);
        btn.classList.toggle("active", key === _activeGroupKey);
        btn.classList.toggle("is-hovered", Boolean(_megaOpen && key === _hoveredGroupKey));
        btn.setAttribute("aria-expanded", g && g.direct ? "false" : String(Boolean(_megaOpen && key === _hoveredGroupKey)));
      });
    }
  }

  function openMegaMenu(groupKey) {
    if (_closeTimer) {
      global.clearTimeout(_closeTimer);
      _closeTimer = null;
    }
    var g = findGroup(groupKey || _activeGroupKey);
    if (!g || g.direct) {
      closeMegaMenu();
      return;
    }
    _hoveredGroupKey = g.key;
    _megaOpen = true;
    syncDesktopStates();
    renderMegaMenu();
  }

  function closeMegaMenu() {
    if (_closeTimer) {
      global.clearTimeout(_closeTimer);
      _closeTimer = null;
    }
    _megaOpen = false;
    _hoveredGroupKey = null;
    syncDesktopStates();
    renderMegaMenu();
  }

  function scheduleCloseMega() {
    if (_closeTimer) global.clearTimeout(_closeTimer);
    _closeTimer = global.setTimeout(function () {
      closeMegaMenu();
    }, 160);
  }

  function openDrawer() {
    _drawerOpen = true;
    if (_activeGroupKey && _activeGroupKey !== "home") {
      _expandedDrawerGroups.add(_activeGroupKey);
    }
    renderMobileDrawer();
    renderMobileBottomNav();
    var drawer = $("mobileDrawer");
    var backdrop = $("mobileDrawerBackdrop");
    if (drawer) drawer.classList.add("open");
    if (backdrop) backdrop.classList.add("open");
    document.body.classList.add("drawer-locked");
  }

  function closeDrawer() {
    _drawerOpen = false;
    var drawer = $("mobileDrawer");
    var backdrop = $("mobileDrawerBackdrop");
    if (drawer) drawer.classList.remove("open");
    if (backdrop) backdrop.classList.remove("open");
    document.body.classList.remove("drawer-locked");
    renderMobileBottomNav();
  }

  function closeAll() {
    closeMegaMenu();
    closeDrawer();
  }

  function triggerRouteById(itemId, source) {
    var found = findItem(itemId);
    if (!found) return false;
    var route = Object.assign({ groupKey: found.group.key }, found.item);
    var origin = source || document.activeElement;
    var previousCatalog = origin && origin.closest(".catalog-navigation");
    var fromOverlay = origin && origin.closest("#megaMenuPanel, #mobileDrawer, #mobileBottomNav");
    closeAll();
    setActiveRoute({ groupKey: found.group.key, itemId: found.activeItemId || found.item.id });
    _onNavigate(route);
    var catalog = document.querySelector("#view-" + route.view + " .catalog-navigation");
    if (catalog) {
      if (route.groupKey === "db") global.scrollTo(0, 0);
      if ((previousCatalog || fromOverlay) && !catalog.contains(document.activeElement)) {
        var target = previousCatalog && previousCatalog !== catalog && catalog.querySelector(".catalog-domains [aria-current]");
        if (!target) target = catalog.querySelector(".catalog-pages [aria-current]");
        if (!target) {
          var select = catalog.querySelector(".catalog-group-select");
          target = select && select.getClientRects().length ? select : catalog.querySelector(".catalog-groups [aria-current]");
        }
        if (target) target.focus({ preventScroll: true });
      }
    }
    return true;
  }

  function setActiveRoute(info) {
    if (info && info.itemId) {
      var found = findItem(info.itemId);
      if (found) {
        _activeGroupKey = found.group.key;
        _activeItemId = found.activeItemId || found.item.id;
      } else {
        if (info.groupKey) _activeGroupKey = LEGACY_GROUP_MAP[info.groupKey] || info.groupKey;
        _activeItemId = info.itemId;
      }
    } else if (info && info.groupKey) {
      _activeGroupKey = LEGACY_GROUP_MAP[info.groupKey] || info.groupKey;
    }
    renderDesktopNav();
    if (_megaOpen) renderMegaMenu();
    renderMobileDrawer();
    renderMobileBottomNav();
  }

  function bindEvents() {
    if (_bound) return;
    _bound = true;

    document.querySelectorAll(".catalog-navigation").forEach(bindCatalogNavigation);

    var shell = document.querySelector(".header-shell");
    var megaPanel = $("megaMenuPanel");

    if (shell) {
      shell.addEventListener("mouseleave", function () {
        if (_megaOpen) scheduleCloseMega();
      });
      shell.addEventListener("mouseenter", function () {
        if (_closeTimer) {
          global.clearTimeout(_closeTimer);
          _closeTimer = null;
        }
      });

      shell.addEventListener("mouseover", function (e) {
        var btn = e.target.closest(".nav-top-btn[data-nav-group]");
        if (!btn) return;
        var key = btn.dataset.navGroup;
        var g = findGroup(key);
        if (!g || g.direct) {
          if (_megaOpen) scheduleCloseMega();
          return;
        }
        openMegaMenu(key);
      });

      shell.addEventListener("click", function (e) {
        var btn = e.target.closest(".nav-top-btn[data-nav-group]");
        if (!btn) return;
        var key = btn.dataset.navGroup;
        var g = findGroup(key);
        if (!g) return;
        if (g.direct) {
          triggerRouteById(g.route.id);
          return;
        }
        if (_megaOpen && _hoveredGroupKey === key) {
          closeMegaMenu();
        } else {
          openMegaMenu(key);
        }
      });
    }

    if (megaPanel) {
      megaPanel.addEventListener("click", function (e) {
        if (e.target.closest("[data-mega-search]")) {
          closeMegaMenu();
          if (global.TWGlobalSearch && typeof global.TWGlobalSearch.open === "function") {
            global.TWGlobalSearch.open();
          }
          return;
        }
        var link = e.target.closest("[data-nav-item]");
        if (!link) return;
        triggerRouteById(link.dataset.navItem, link);
      });
    }

    var menuBtn = $("mobileMenuBtn");
    if (menuBtn) menuBtn.addEventListener("click", openDrawer);

    var closeBtn = $("closeMobileDrawerBtn");
    if (closeBtn) closeBtn.addEventListener("click", closeDrawer);

    var backdrop = $("mobileDrawerBackdrop");
    if (backdrop) backdrop.addEventListener("click", closeDrawer);

    var drawerNav = $("mobileDrawerNav");
    if (drawerNav) {
      drawerNav.addEventListener("click", function (e) {
        var toggle = e.target.closest("[data-drawer-toggle]");
        if (toggle) {
          var gKey = toggle.dataset.drawerToggle;
          if (_expandedDrawerGroups.has(gKey)) _expandedDrawerGroups.delete(gKey);
          else _expandedDrawerGroups.add(gKey);
          renderMobileDrawer();
          return;
        }
        var link = e.target.closest("[data-drawer-item]");
        if (link) {
          triggerRouteById(link.dataset.drawerItem, link);
        }
      });
    }

    var bottomNav = $("mobileBottomNav");
    if (bottomNav) {
      bottomNav.addEventListener("click", function (e) {
        var btn = e.target.closest("button");
        if (!btn) return;
        if (btn.dataset.bottomMenu) {
          if (_drawerOpen) closeDrawer();
          else openDrawer();
          return;
        }
        if (btn.dataset.bottomItem) {
          triggerRouteById(btn.dataset.bottomItem, btn);
        }
      });
    }

    document.addEventListener("click", function (e) {
      if (_megaOpen && !e.target.closest(".header-shell")) {
        closeMegaMenu();
      }
    });
  }

  function init(config) {
    var cfg = config || {};
    if (typeof cfg.onNavigate === "function") _onNavigate = cfg.onNavigate;
    if (cfg.initialGroupKey) _activeGroupKey = LEGACY_GROUP_MAP[cfg.initialGroupKey] || cfg.initialGroupKey;
    if (cfg.initialItemId) _activeItemId = cfg.initialItemId;
    renderDesktopNav();
    renderMegaMenu();
    renderMobileDrawer();
    renderMobileBottomNav();
    bindEvents();
  }

  global.TWNav = {
    MENU_CONFIG: MENU_CONFIG,
    LEGACY_ROUTES: LEGACY_ROUTES,
    LEGACY_GROUP_MAP: LEGACY_GROUP_MAP,
    init: init,
    setActiveRoute: setActiveRoute,
    triggerRouteById: triggerRouteById,
    getRouteLabel: function (id) {
      var found = findItem(id);
      return found ? found.item.label : "";
    },
    renderCatalogNavigation: renderCatalogNavigation,
    openMegaMenu: openMegaMenu,
    closeMegaMenu: closeMegaMenu,
    openDrawer: openDrawer,
    closeDrawer: closeDrawer,
    closeAll: closeAll,
    hasOpenOverlay: function () { return _megaOpen || _drawerOpen; }
  };
})(window);
