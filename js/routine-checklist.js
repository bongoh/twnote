/* TalesWeaver DB - Home Dashboard Daily/Weekly Homework & Crown 50k Checklist
 * Supports unified Option 2 dashboard (left tasks pane + right sticky Crown widget)
 * while keeping legacy fallback APIs intact. 100% file:// compatible.
 */
(function (global) {
  "use strict";


  var DEFAULT_TASKS = [
    // 1) 일일 / 수시 (daily)
    { id: "d_eta_lapis", group: "daily", name: "에타 라피스 일퀘", sub: "기억의 숲 모르페우스 · 필요 시 의뢰서(TP 1,000)", badge: "필수" },
    { id: "d_abyss_vault", group: "daily", name: "어비스 심연의 보물창고", sub: "아르카디아 중심부 리라 · 매일 기본 보상 상자", badge: "필수" },
    { id: "d_excavation", group: "daily", name: "발굴지 일퀘 (커프 0~140)", sub: "아르카디아 2시 포탈 · 커프 조합 조각 수급", badge: "내실" },
    { id: "d_mining", group: "daily", name: "설계자의 채굴장 (커프 141~200)", sub: "외전 6-1 + 커프 140+ 달성 시 · 상위 커프 재료", badge: "내실", accountShared: true },
    { id: "d_supply", group: "daily", name: "보급품 탈환", sub: "데스포이나 · 3,000만 시드 + 경험의 정수 1개", badge: "시드/정수" },
    { id: "d_taskforce", group: "daily", name: "별동대 토벌", sub: "평타 콘텐츠 · 금화주머니 80개(4,000만 시드)", badge: "시드" },
    { id: "d_apple_island", group: "daily", name: "사과섬 (머큐·이터널·허상·루미너스)", sub: "머큐리얼 케이브 · 이터널 케이브 · 프시키의 허상", badge: "파밍" },

    // 2) 주간 핵심 (weekly)
    {
      id: "w_abyss_deep",
      group: "weekly",
      name: "어비스",
      badge: "핵심",
      difficulties: [
        { key: "normal", label: "일반", acc: 1100, etaMin: 0, sub: "명중 1,100 / 크리 2,000 · 어비스 입문 파밍", badge: "입문" },
        { key: "hard", label: "어려움", acc: 1250, etaMin: 0, sub: "명중 1,250 / 크리 2,200 · 2사도 반사 주의 · 6인 팀플", badge: "반사주의" },
        { key: "hell", label: "지옥", acc: 1350, etaMin: 0, sub: "명중 1,350 / 크리 2,400 · 5차 각성 심층 증표 파밍", badge: "핵심" },
        { key: "ex", label: "EX", acc: 1550, etaMin: 0, sub: "명중 1,500~1,550 · 상위 어비스 심층 파밍", badge: "상위" }
      ]
    },
    { id: "w_coremaster", group: "weekly", name: "어비스 코어마스터 던전", sub: "명중 1,450~1,500 · 코어 강화 재료 수급", badge: "코어" },
    { id: "w_eclipse6", group: "weekly", name: "이클립스 6보스", sub: "명중 1,650 / 크리 3,150 · 에타 1+ · 핵심 보스", badge: "보스" },
    { id: "w_eclipse_raid", group: "weekly", name: "이클립스 토벌전", sub: "명중 2,450 / 크리 4,300 · 에타 21+ · 상위 주간 보스", badge: "보스" },
    { id: "w_vestige", group: "weekly", name: "베스티지 (성난 빅테디)", sub: "명중 1,800~1,850 / 크리 3,500 · 에타 5+ · 오방 일반 선행 불필요 · 리모나드 거울 단독 진입", maxCount: 7, badge: "주 7회" },
    {
      id: "w_orly",
      group: "weekly",
      name: "오를리 방어전",
      maxCount: 7,
      badge: "주 7회",
      difficulties: [
        { key: "normal", label: "일반", acc: 0, etaMin: 0, sub: "입문 · 오방헬 선행 1회 클리어 조건", badge: "선행" },
        { key: "hell", label: "지옥", acc: 2150, etaMin: 5, sub: "명중 2,150 / 크리 4,000 · 에타 5+ · 주 7회 · 회당 정수 1+3,000만 시드", badge: "주 7회" }
      ]
    },
    { id: "w_army_train", group: "weekly", name: "달의 여왕 군대 훈련소", sub: "명중 1,700 / 크리 3,200 · 에타 10+ · 주 7회 · 회당 정수 2개+3,000만 시드", maxCount: 7, badge: "주 7회" },
    { id: "w_siokahn_boss", group: "weekly", name: "시오칸하임 보스 토벌전", sub: "명중 1,680 / 크리 3,200 · 에타 5+ · 주 7회 · 회당 경험의 정수 1개", maxCount: 7, badge: "주 7회" },
    { id: "w_siokahn_odin", group: "weekly", name: "시오칸하임 오딘 토벌전", sub: "명중 1,700 / 크리 3,300 · 에타 10+ · 주 7회 · 회당 경험의 정수 1개", maxCount: 7, badge: "주 7회" },
    {
      id: "w_shinjo",
      group: "weekly",
      name: "신조의 둥지",
      maxCount: 7,
      badge: "주 7회",
      difficulties: [
        { key: "normal", label: "일반", acc: 1200, etaMin: 0, sub: "명중 1,200 / 크리 2,200 · 4인 팀플 · 신조의 기운", badge: "주 7회" },
        { key: "hard", label: "어려움", acc: 1350, etaMin: 0, sub: "명중 1,350 / 크리 2,400 · 수정석 선파괴 · 주 7회 2.52억", badge: "주 7회" }
      ]
    },
    {
      id: "w_relic_sanc",
      group: "weekly",
      name: "고대 렐릭의 성소",
      badge: "렐릭",
      difficulties: [
        { key: "t1_10", label: "1~10단", acc: 1700, etaMin: 1, sub: "명중 1,700 이하 · 신조 렐릭 입문/초반 성장", badge: "렐릭" },
        { key: "t11_13", label: "11~13단", acc: 2450, etaMin: 5, sub: "명중 2,400~2,450 · 루나리아 초반 파밍", badge: "렐릭" },
        { key: "t14_16", label: "14~16단", acc: 2500, etaMin: 10, sub: "명중 2,450~2,500 · 루나리아 중반 파밍", badge: "렐릭" },
        { key: "t17_20", label: "17~20단", acc: 2500, etaMin: 21, sub: "명중 2,450~2,500 · 최상위 성소 파밍", badge: "상위" }
      ]
    },
    { id: "w_lumina", group: "weekly", name: "루미나의 회랑", sub: "룬 계정 단위 · 5각+2극+에타1+룬40 · 주간 보상", badge: "룬공유", accountShared: true },
    {
      id: "w_apeteria",
      group: "weekly",
      name: "아페테리아",
      badge: "레이드",
      difficulties: [
        { key: "normal", label: "일반", acc: 2150, etaMin: 5, sub: "명중 2,150 / 크리 4,000 · 에타 5+ · 어려움과 보상 공유", badge: "레이드" },
        { key: "hard", label: "어려움", acc: 2450, etaMin: 21, sub: "명중 2,450 / 크리 4,300 · 에타 21+ · 크라운 별도 +3,500", badge: "레이드" },
        { key: "ex", label: "EX", acc: 2500, etaMin: 35, sub: "명중 2,450~2,500 · 최상위 레이드", badge: "최상위" }
      ]
    },
    {
      id: "w_rubicona_joy",
      group: "weekly",
      name: "루비코나 · 추종하는 환희",
      badge: "SEED공유",
      warn: true,
      difficulties: [
        { key: "normal", label: "일반", acc: 2650, etaMin: 41, sub: "명중 2,650 / 크리 4,300 · 에타 41+ · 격리실·슬픔과 SEED 한도 공유", badge: "SEED공유", warn: true },
        { key: "hard", label: "어려움", acc: 2950, etaMin: 50, sub: "명중 2,950 / 크리 4,600 · 에타 50+ · 격리실·슬픔과 SEED 한도 공유", badge: "SEED공유", warn: true }
      ]
    },
    {
      id: "w_rubicona_sorrow",
      group: "weekly",
      name: "루비코나 · 응시하는 슬픔",
      badge: "SEED공유",
      warn: true,
      difficulties: [
        { key: "normal", label: "일반", acc: 2650, etaMin: 41, sub: "명중 2,650 / 크리 4,300 · 에타 41+ · 격리실·환희와 SEED 한도 공유", badge: "SEED공유", warn: true },
        { key: "hard", label: "어려움", acc: 2950, etaMin: 50, sub: "명중 2,950 / 크리 4,600 · 에타 50+ · 격리실·환희와 SEED 한도 공유", badge: "SEED공유", warn: true }
      ]
    },
    { id: "w_void_realm", group: "weekly", name: "루비코나 · 공허의 영역", sub: "명중 2,500 / 크리 4,300 · 에타 41+ · 주화단 주력 사냥터", badge: "주화단" },
    { id: "w_emotion_chamber", group: "weekly", name: "루비코나 · 감정 격리실", sub: "주 3회 · 명중 2,950 / 크리 4,800 · 에타 65+ · 코어 210+ · 환희/슬픔과 SEED 한도 공유", maxCount: 3, badge: "주 3회·SEED공유", warn: true },
    {
      id: "w_abandon",
      group: "weekly",
      name: "어밴던 로드",
      badge: "파밍",
      difficulties: [
        { key: "4", label: "4단계", acc: 0, etaMin: 0, sub: "저스펙 고속 · 하급(50만)~상급(5,000만) 마정석", badge: "파밍" },
        { key: "5", label: "5단계", acc: 1050, etaMin: 0, sub: "명중 1,050+ · 최상급(5억) 드랍 · 지역별 주 10회 권장", badge: "파밍" },
        { key: "6", label: "6단계", acc: 1650, etaMin: 1, sub: "명중 1,600~1,650 · 상위 어밴던 파밍", badge: "상위" }
      ]
    },
    { id: "w_excavation_wk", group: "weekly", name: "발굴지 주간 퀘스트", sub: "커프 대량 강화 재료 및 주간 보상", badge: "내실" },

    // 3) 육성 / 보조 (optional)
    { id: "o_agnes", group: "optional", name: "아그네스 소환 웨이브", sub: "주간 룬 경험치 풀 파밍 (룬 Lv.40 미만 필수)", badge: "룬" },
    { id: "o_tesis", group: "optional", name: "테시스 코어 던전", sub: "테시스 코어 상자 파밍", badge: "코어" },
    {
      id: "o_catacomb",
      group: "optional",
      name: "망각의 카타콤",
      maxCount: 5,
      badge: "훈장",
      difficulties: [
        { key: "normal", label: "일반", acc: 0, etaMin: 0, sub: "입문 · 주 5회 · 카타콤 훈장(금관장식 교환)", badge: "훈장" },
        { key: "hard", label: "어려움", acc: 900, etaMin: 0, sub: "중위 · 주 5회 · 카타콤 훈장 · 연마 재료", badge: "훈장" },
        { key: "hell", label: "지옥", acc: 1050, etaMin: 0, sub: "명중 1,050 / 크리 1,800 · 주 5회 · 금관장식 효율 최상", badge: "훈장" }
      ]
    },
    { id: "o_prava", group: "optional", name: "프라바 방어전 · 힘의 근원", sub: "백사자 훈장 · 환상초 수급", badge: "훈장" },
    { id: "o_final_battle", group: "optional", name: "최후의 결전", sub: "명중 2,450~2,500 · 에타 30+ · 크라운 별도 한도 +4,000", badge: "상위" },
    {
      id: "o_golgoda",
      group: "optional",
      name: "골고다 협곡",
      badge: "상위",
      difficulties: [
        { key: "defense", label: "방어전", acc: 2400, etaMin: 30, sub: "명중 2,400~2,450 · 잡몹 파밍 구간", badge: "상위" },
        { key: "vanguard", label: "선봉대", acc: 2450, etaMin: 30, sub: "명중 2,450 · 상위 선봉대 구간", badge: "상위" }
      ]
    }
  ];

  var _ui = {
    filter: "all",
    onlyUndone: false,
    showOptional: false,
    collapsed: false
  };
  var _observer = null;
  var _syncTimer = 0;

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  function fmt(n) {
    return Number(n || 0).toLocaleString("ko-KR");
  }

  function getKstDayKey() {
    return global.TWState.getKstDailyKey();
  }

  function getKstWeekKey() {
    return global.TWState.getKstWeeklyKey();
  }

  function getActiveProfileMeta() {
    if (global.TWState && typeof global.TWState.getActiveProfile === "function") {
      var p = global.TWState.getActiveProfile();
      if (p && p.id) {
        return {
          id: String(p.id),
          label: p.name + (p.job && p.job !== "미지정" ? " · " + p.job : "")
        };
      }
    }
    return { id: "default", label: "기본 프로필" };
  }

  function defaultProfileData() {
    return {
      dayKey: getKstDayKey(),
      weekKey: getKstWeekKey(),
      done: {},
      counts: {},
      hidden: {},
      difficulties: {},
      customTasks: [],
      crown: {
        content: 0,
        item: 0,
        exp: 0,
        apeteriaHard: false,
        finalBattle: false
      },
      closing: {
        elsoCap: false,
        essenceBuff: false
      }
    };
  }

  function migrateProfileData(p) {
    if (!p.done) p.done = {};
    if (!p.counts) p.counts = {};
    if (!p.hidden) p.hidden = {};
    if (!p.difficulties || typeof p.difficulties !== "object") p.difficulties = {};
    if (!Array.isArray(p.customTasks)) p.customTasks = [];
    if (!p.crown) p.crown = defaultProfileData().crown;
    if (!p.closing) p.closing = defaultProfileData().closing;

    var dirty = false;
    // Migrate w_obang_bes -> w_orly & w_vestige
    if (p.done.w_obang_bes !== undefined || p.counts.w_obang_bes !== undefined || p.hidden.w_obang_bes !== undefined) {
      if (p.done.w_obang_bes) { p.done.w_orly = true; p.done.w_vestige = true; p.difficulties.w_orly = p.difficulties.w_orly || "hell"; }
      if (p.counts.w_obang_bes !== undefined) { p.counts.w_orly = p.counts.w_obang_bes; p.counts.w_vestige = p.counts.w_obang_bes; }
      if (p.hidden.w_obang_bes) { p.hidden.w_orly = true; p.hidden.w_vestige = true; }
      delete p.done.w_obang_bes; delete p.counts.w_obang_bes; delete p.hidden.w_obang_bes;
      dirty = true;
    }
    // Migrate w_apeteria_norm / w_apeteria_hard -> w_apeteria
    if (p.done.w_apeteria_norm !== undefined || p.done.w_apeteria_hard !== undefined || p.hidden.w_apeteria_norm !== undefined || p.hidden.w_apeteria_hard !== undefined) {
      if (p.done.w_apeteria_hard) { p.done.w_apeteria = true; p.difficulties.w_apeteria = "hard"; }
      else if (p.done.w_apeteria_norm) { p.done.w_apeteria = true; p.difficulties.w_apeteria = p.difficulties.w_apeteria || "normal"; }
      if (p.hidden.w_apeteria_norm && p.hidden.w_apeteria_hard) p.hidden.w_apeteria = true;
      delete p.done.w_apeteria_norm; delete p.done.w_apeteria_hard;
      delete p.hidden.w_apeteria_norm; delete p.hidden.w_apeteria_hard;
      dirty = true;
    }
    // Migrate w_rubicona_coin -> w_rubicona_joy & w_rubicona_sorrow
    if (p.done.w_rubicona_coin !== undefined || p.hidden.w_rubicona_coin !== undefined) {
      if (p.done.w_rubicona_coin) { p.done.w_rubicona_joy = true; p.done.w_rubicona_sorrow = true; }
      if (p.hidden.w_rubicona_coin) { p.hidden.w_rubicona_joy = true; p.hidden.w_rubicona_sorrow = true; }
      delete p.done.w_rubicona_coin; delete p.hidden.w_rubicona_coin;
      dirty = true;
    }
    return dirty;
  }

  function getProfileData(profileId) {
    var home = global.TWState.getHomeRoutine(profileId);
    if (migrateProfileData(home)) saveProfileData(profileId, home);
    return home;
  }

  function saveProfileData(profileId, pdata) {
    return global.TWState.saveHomeRoutine(profileId, pdata);
  }

  function getAllTasks(pdata) {
    return DEFAULT_TASKS.concat(pdata.customTasks || []);
  }

  function isTaskDone(task, pdata) {
    if (task.maxCount && task.maxCount > 1) {
      return (Number(pdata.counts[task.id]) || 0) >= task.maxCount || Boolean(pdata.done[task.id]);
    }
    return Boolean(pdata.done[task.id]);
  }

  function setTaskDone(profileId, taskId, checked) {
    var pdata = getProfileData(profileId);
    var task = getAllTasks(pdata).find(function (entry) { return entry.id === taskId; });
    if (!task) return false;
    pdata.done[taskId] = Boolean(checked);
    if (!checked || task.maxCount > 1) pdata.counts[taskId] = checked ? task.maxCount : 0;
    return saveProfileData(profileId, pdata);
  }

  function getCrownStats(pdata) {
    var c = pdata.crown || {};
    var content = Math.max(0, Math.min(30000, Math.round(Number(c.content) || 0)));
    var item = Math.max(0, Math.min(10000, Math.round(Number(c.item) || 0)));
    var exp = Math.max(0, Math.min(10000, Math.round(Number(c.exp) || 0)));
    var baseTotal = content + item + exp;
    var extra = (c.apeteriaHard ? 3500 : 0) + (c.finalBattle ? 4000 : 0);
    var pct = Math.min(100, Math.round((baseTotal / 50000) * 100));
    return {
      content: content,
      item: item,
      exp: exp,
      baseTotal: baseTotal,
      extra: extra,
      pct: pct,
      done: baseTotal >= 50000
    };
  }

  function computeProgress(pdata) {
    var all = getAllTasks(pdata).filter(function (t) { return !pdata.hidden[t.id]; });
    var daily = all.filter(function (t) { return t.group === "daily"; });
    var weekly = all.filter(function (t) { return t.group === "weekly"; });
    var optional = all.filter(function (t) { return t.group === "optional"; });
    var dDone = daily.filter(function (t) { return isTaskDone(t, pdata); }).length;
    var wDone = weekly.filter(function (t) { return isTaskDone(t, pdata); }).length;
    var oDone = optional.filter(function (t) { return isTaskDone(t, pdata); }).length;
    return {
      dailyDone: dDone,
      dailyTotal: daily.length,
      dailyPct: daily.length ? Math.round((dDone / daily.length) * 100) : 100,
      weeklyDone: wDone,
      weeklyTotal: weekly.length,
      weeklyPct: weekly.length ? Math.round((wDone / weekly.length) * 100) : 100,
      optDone: oDone,
      optTotal: optional.length,
      crown: getCrownStats(pdata)
    };
  }

  function getActiveSummary() {
    var prof = getActiveProfileMeta();
    var pdata = getProfileData(prof.id);
    var prog = computeProgress(pdata);
    var todayKey = getKstDayKey();
    var weekKey = getKstWeekKey();
    return {
      prof: prof,
      pdata: pdata,
      prog: prog,
      todayKey: todayKey,
      weekKey: weekKey,
      dayStale: Boolean(pdata.dayKey && pdata.dayKey !== todayKey),
      weekStale: Boolean(pdata.weekKey && pdata.weekKey !== weekKey)
    };
  }

  function setFilter(filterKey) {
    var allowed = { all: true, daily: true, weekly: true, optional: true };
    _ui.filter = allowed[filterKey] ? filterKey : "all";
    if (_ui.filter === "optional") _ui.showOptional = true;
  }

  function getActiveCharSpec() {
    return global.TWRoutine ? global.TWRoutine.getActiveSpec() : { acc: 0, etaLevel: 0 };
  }

  function resolveTaskDifficulty(task, pdata, spec) {
    if (!task || !Array.isArray(task.difficulties) || !task.difficulties.length) return null;
    var diffs = task.difficulties;
    var savedKey = pdata && pdata.difficulties && pdata.difficulties[task.id];
    if (savedKey) {
      for (var i = 0; i < diffs.length; i++) {
        if (diffs[i].key === savedKey) return diffs[i];
      }
    }
    var sp = spec || getActiveCharSpec();
    var picked = diffs[0];
    if (sp.acc > 0 || sp.etaLevel > 0) {
      for (var j = 0; j < diffs.length; j++) {
        var d = diffs[j];
        var reqAcc = Number(d.acc) || 0;
        var reqEta = Number(d.etaMin) || 0;
        if (sp.acc >= reqAcc && sp.etaLevel >= reqEta) {
          picked = d;
        }
      }
    }
    return picked;
  }

  var TASK_ENTRY_IDS = {
    d_eta_lapis: "eta_system", d_abyss_vault: "abyss_treasure", d_excavation: "excavation",
    d_mining: "architect_mine", w_coremaster: "abyss_coremaster", w_eclipse6: "eclipse_lokagos",
    w_eclipse_raid: "eclipse_raid", w_vestige: "vestige_bigteddy", w_army_train: "army_training",
    w_siokahn_boss: "siokahn_boss_subjugation", w_siokahn_odin: "siokahn_odin", w_lumina: "lumina_normal",
    w_void_realm: "void_realm_mob", w_emotion_chamber: "emotion_chamber",
    w_abandon: "abandon_road", o_final_battle: "final_battle"
  };

  var TASK_DIFFICULTY_ENTRY_IDS = {
    w_abyss_deep: { normal: "abyss_normal_boss", hard: "abyss_hard_apostle2", hell: "abyss_hell_apostle2", ex: "abyss_ex_mob" },
    w_orly: { normal: "orly_normal_boss", hell: "orly_hell_boss" },
    w_shinjo: { normal: "shinjo_normal", hard: "shinjo_hard" },
    w_apeteria: { normal: "apeteria_normal", hard: "apeteria_hard", ex: "apeteria_ex" },
    w_rubicona_joy: { normal: "joy_normal_boss", hard: "joy_hard_boss" },
    w_rubicona_sorrow: { normal: "sorrow_normal_boss", hard: "sorrow_hard_boss" },
    o_catacomb: { hell: "catacomb_hekate" }
  };

  function renderTaskRow(task, pdata, spec) {
    var done = isTaskDone(task, pdata);
    var cnt = Number(pdata.counts[task.id]) || (done && task.maxCount ? task.maxCount : 0);
    var activeDiff = resolveTaskDifficulty(task, pdata, spec);
    var tracker = global.TWRoutine;
    var byDifficulty = TASK_DIFFICULTY_ENTRY_IDS[task.id] || {};
    var entryId = (activeDiff && byDifficulty[activeDiff.key]) || TASK_ENTRY_IDS[task.id];
    var eligibility = tracker && entryId && tracker.evaluateContentEntry(tracker.getContent(entryId), null, spec);
    var dispBadge = (activeDiff && activeDiff.badge) ? activeDiff.badge : task.badge;
    var dispWarn = activeDiff ? Boolean(activeDiff.warn) : Boolean(task.warn);
    var dispSub = (activeDiff && activeDiff.sub) ? activeDiff.sub : task.sub;
    var badgeCls = "hw-badge" + (dispWarn ? " is-warn" : (dispBadge === "필수" || dispBadge === "핵심" ? " is-core" : ""));
    var countCtrl = task.maxCount && task.maxCount > 1
      ? (
        '<div class="hw-counter">' +
          '<button type="button" class="hw-cnt-btn" data-hw-step="' + esc(task.id) + '" data-delta="-1" aria-label="감소">−</button>' +
          '<span class="hw-cnt-val">' + cnt + "/" + task.maxCount + "</span>" +
          '<button type="button" class="hw-cnt-btn" data-hw-step="' + esc(task.id) + '" data-delta="1" aria-label="증가">+</button>' +
        "</div>"
      )
      : "";
    var diffChipsHtml = (Array.isArray(task.difficulties) && task.difficulties.length > 0)
      ? (
        '<div class="hw-diff-chips" role="group" aria-label="' + esc(task.name) + ' 난이도 선택">' +
          task.difficulties.map(function (d) {
            var isAct = activeDiff && activeDiff.key === d.key;
            return '<button type="button" class="hw-diff-chip' + (isAct ? " is-active" : "") + '" data-hw-diff="' + esc(task.id) + '" data-diff-key="' + esc(d.key) + '" aria-pressed="' + String(isAct) + '">' + esc(d.label) + "</button>";
          }).join("") +
        "</div>"
      )
      : "";
    var isCustom = task.id.indexOf("custom_") === 0;
    return (
      '<div class="hw-task-item' + (done ? " is-done" : "") + (diffChipsHtml ? " has-diffs" : "") + '">' +
        '<div class="hw-task-top">' +
          '<label class="hw-task-main">' +
            '<input type="checkbox" class="hw-task-chk" data-hw-toggle="' + esc(task.id) + '"' + (done ? " checked" : "") + " />" +
            '<span class="hw-task-text">' +
              '<span class="hw-task-title-row">' +
                "<strong>" + esc(task.name) + "</strong>" +
                (dispBadge ? '<span class="' + badgeCls + '">' + esc(dispBadge) + "</span>" : "") +
              "</span>" +
              (dispSub ? '<small class="hw-task-sub">' + esc(dispSub) + "</small>" : "") +
              (eligibility ? '<small class="hw-task-sub" data-entry-status="' + esc(eligibility.status) +
                '" title="' + esc(eligibility.reason) + '">' + esc(eligibility.badge) + '</small>' : "") +
            "</span>" +
          "</label>" +
          '<div class="hw-task-right">' +
            countCtrl +
            (isCustom
              ? '<button type="button" class="hw-mini-x" data-hw-del-custom="' + esc(task.id) + '" title="커스텀 숙제 삭제">삭제</button>'
              : '<button type="button" class="hw-mini-x" data-hw-hide="' + esc(task.id) + '" title="이 캐릭터 목록에서 숨기기">×</button>') +
          "</div>" +
        "</div>" +
        diffChipsHtml +
      "</div>"
    );
  }

  function renderSectionHtml(groupKey, title, hint, tasks, pdata, collapsible, activeFilter) {
    var visible = tasks.filter(function (t) {
      if (pdata.hidden[t.id]) return false;
      if (_ui.onlyUndone && isTaskDone(t, pdata)) return false;
      return true;
    });
    var totalUnHidden = tasks.filter(function (t) { return !pdata.hidden[t.id]; });
    var doneCnt = totalUnHidden.filter(function (t) { return isTaskDone(t, pdata); }).length;

    if (collapsible && !_ui.showOptional && activeFilter === "all") {
      return (
        '<div class="hw-section hw-section-collapsed">' +
          '<div class="hw-section-head">' +
            "<h4>" + esc(title) + ' <span class="hw-sec-count">' + doneCnt + "/" + totalUnHidden.length + "</span></h4>" +
            '<button type="button" class="btn btn-sm" data-hw-action="toggle-optional">펼치기</button>' +
          "</div>" +
        "</div>"
      );
    }

    var spec = getActiveCharSpec();
    return (
      '<div class="hw-section" data-hw-group="' + esc(groupKey) + '">' +
        '<div class="hw-section-head">' +
          "<div><h4>" + esc(title) + ' <span class="hw-sec-count">' + doneCnt + "/" + totalUnHidden.length + "</span></h4>" +
          (hint ? '<span class="hw-sec-hint">' + esc(hint) + "</span>" : "") + "</div>" +
          (collapsible && activeFilter === "all"
            ? '<button type="button" class="btn btn-sm" data-hw-action="toggle-optional">접기</button>'
            : "") +
        "</div>" +
        '<div class="hw-task-grid">' +
          (visible.length
            ? visible.map(function (t) { return renderTaskRow(t, pdata, spec); }).join("")
            : '<div class="hw-empty">표시할 숙제가 없습니다.' + (_ui.onlyUndone ? " (모두 완료됨)" : "") + "</div>") +
        "</div>" +
      "</div>"
    );
  }

  function renderCrownWidgetHtml() {
    var s = getActiveSummary();
    var pdata = s.pdata;
    var cr = s.prog.crown;
    var c = pdata.crown;
    var cl = pdata.closing;

    return (
      '<section class="home-panel home-side-card hw-crown-panel" id="homeCrownWidget" aria-label="크라운 5만점 및 주간 마감">' +
        '<div class="detail-box-title hw-crown-head">' +
          "<h3>크라운 5만점 · 주간 마감</h3>" +
          '<button type="button" class="btn btn-sm btn-soft" data-hw-action="crown-fill-all">' + (cr.done ? "완료됨" : "5만점 일괄") + "</button>" +
        "</div>" +

        '<div class="hw-crown-summary">' +
          '<div class="hw-crown-score">' +
            "<strong>" + fmt(cr.baseTotal) + " / 50,000</strong>" +
            '<span class="hw-crown-extra-badge"' + (cr.extra > 0 ? "" : " hidden") + '>별도 +' + fmt(cr.extra) + "</span>" +
            (cr.done
              ? '<span class="hw-badge is-pass hw-crown-status">달성 완료</span>'
              : '<span class="hw-crown-rem hw-crown-status">남은 점수 ' + fmt(50000 - cr.baseTotal) + "</span>") +
          "</div>" +
          '<div class="progress-track mini-track hw-crown-track"><div class="progress-fill ' + (cr.done ? "is-pass" : "is-crown") + '" style="width:' + cr.pct + '%"></div></div>' +
        "</div>" +

        '<div class="hw-crown-rows">' +
          '<div class="hw-crown-row' + (cr.content >= 30000 ? " is-done" : "") + '">' +
            '<label class="hw-crown-chk"><input type="checkbox" data-hw-crown-max="content"' + (cr.content >= 30000 ? " checked" : "") + ' /><span>콘텐츠 완료 <small>(3만)</small></span></label>' +
            '<input type="number" min="0" max="30000" step="500" class="text-input hw-crown-inp" data-hw-crown-num="content" value="' + cr.content + '" aria-label="콘텐츠 완료 점수" />' +
          "</div>" +
          '<div class="hw-crown-row' + (cr.item >= 10000 ? " is-done" : "") + '">' +
            '<label class="hw-crown-chk"><input type="checkbox" data-hw-crown-max="item"' + (cr.item >= 10000 ? " checked" : "") + ' /><span>아이템 전환 <small>(1만)</small></span></label>' +
            '<input type="number" min="0" max="10000" step="500" class="text-input hw-crown-inp" data-hw-crown-num="item" value="' + cr.item + '" aria-label="아이템 전환 점수" />' +
          "</div>" +
          '<div class="hw-crown-row' + (cr.exp >= 10000 ? " is-done" : "") + '">' +
            '<label class="hw-crown-chk"><input type="checkbox" data-hw-crown-max="exp"' + (cr.exp >= 10000 ? " checked" : "") + ' /><span>경험치 전환 <small>(1만)</small></span></label>' +
            '<input type="number" min="0" max="10000" step="500" class="text-input hw-crown-inp" data-hw-crown-num="exp" value="' + cr.exp + '" aria-label="경험치 전환 점수" />' +
          "</div>" +
        "</div>" +

        '<div class="hw-crown-extras">' +
          '<label class="hw-chip-chk' + (c.apeteriaHard ? " is-on" : "") + '"><input type="checkbox" data-hw-crown-extra="apeteriaHard"' + (c.apeteriaHard ? " checked" : "") + " /> 아페어 +3,500</label>" +
          '<label class="hw-chip-chk' + (c.finalBattle ? " is-on" : "") + '"><input type="checkbox" data-hw-crown-extra="finalBattle"' + (c.finalBattle ? " checked" : "") + " /> 최결 +4,000</label>" +
        "</div>" +

        '<div class="hw-closing-checks">' +
          '<div class="hw-closing-item' + (cl.elsoCap ? " is-done" : "") + '">' +
            '<label class="hw-closing-label">' +
              '<input type="checkbox" data-hw-closing="elsoCap"' + (cl.elsoCap ? " checked" : "") + " />" +
              '<span><strong>주간 ELSO 획득 한계량 확인</strong><small>에타 구간별 상한 · 소지 1,000만</small></span>' +
            "</label>" +
            '<button type="button" class="btn btn-sm" data-home-route="calc-farming">파밍</button>' +
          "</div>" +
          '<label class="hw-closing-item' + (cl.essenceBuff ? " is-done" : "") + '" title="클라드 플리마켓 NPC 루이노 (TP 구매 · 더블클릭 활성화 필수)">' +
            '<input type="checkbox" data-hw-closing="essenceBuff"' + (cl.essenceBuff ? " checked" : "") + " />" +
            '<span><strong>경험의 정수 자동교환 버프</strong><small>클라드 플리마켓 루이노 · TP</small></span>' +
          "</label>" +
        "</div>" +
      "</section>"
    );
  }

  function renderTasksPanelHtml() {
    var s = getActiveSummary();
    var pdata = s.pdata;
    var prog = s.prog;
    var all = getAllTasks(pdata);
    var activeFilter = _ui.filter === "closing" ? "all" : _ui.filter;

    var hiddenTasks = all.filter(function (t) { return Boolean(pdata.hidden[t.id]); });
    var dailyTasks = all.filter(function (t) { return t.group === "daily"; });
    var weeklyTasks = all.filter(function (t) { return t.group === "weekly"; });
    var optTasks = all.filter(function (t) { return t.group === "optional"; });

    var staleBanner = (s.dayStale || s.weekStale)
      ? (
        '<div class="hw-stale-banner">' +
          "<span>날짜/주차가 변경되었습니다. (" +
            (s.dayStale ? "일일 마지막: " + esc(pdata.dayKey) : "") +
            (s.dayStale && s.weekStale ? " · " : "") +
            (s.weekStale ? "주간 마지막: " + esc(pdata.weekKey) : "") +
          ")</span>" +
          '<div class="hw-stale-btns">' +
            (s.dayStale ? '<button type="button" class="btn btn-sm btn-primary" data-hw-action="reset-daily">일일 초기화</button>' : "") +
            (s.weekStale ? '<button type="button" class="btn btn-sm btn-primary" data-hw-action="reset-weekly">주간+크라운 초기화</button>' : "") +
          "</div>" +
        "</div>"
      )
      : "";

    return (
      '<div class="hw-unified-body">' +
        staleBanner +
        '<div class="hw-toolbar">' +
          '<div class="hw-tabs" role="tablist">' +
            [
              ["all", "전체"],
              ["daily", "일일 (" + prog.dailyDone + "/" + prog.dailyTotal + ")"],
              ["weekly", "주간 (" + prog.weeklyDone + "/" + prog.weeklyTotal + ")"],
              ["optional", "육성/보조"]
            ].map(function (pair) {
              return '<button type="button" class="hw-tab' + (activeFilter === pair[0] ? " is-active" : "") + '" data-hw-filter="' + pair[0] + '">' + esc(pair[1]) + "</button>";
            }).join("") +
          "</div>" +
          '<div class="hw-toolbar-actions">' +
            '<label class="hw-chk-inline"><input type="checkbox" data-hw-ui="onlyUndone"' + (_ui.onlyUndone ? " checked" : "") + " /> 미완료만</label>" +
            '<button type="button" class="btn btn-sm" data-hw-action="reset-daily">일일 리셋</button>' +
            '<button type="button" class="btn btn-sm" data-hw-action="reset-weekly">주간 리셋</button>' +
          "</div>" +
        "</div>" +

        ((activeFilter === "all" || activeFilter === "daily") ? renderSectionHtml("daily", "일일 · 수시 숙제", "매일 갱신 · 라피스 / 보물창고 / 발굴지·채굴장 / 시드 일퀘", dailyTasks, pdata, false, activeFilter) : "") +
        ((activeFilter === "all" || activeFilter === "weekly") ? renderSectionHtml("weekly", "주간 핵심 숙제", "주간 보스 · 오방베스 · 시오칸 · 신조 · 루미나의 회랑 · 루비코나", weeklyTasks, pdata, false, activeFilter) : "") +
        ((activeFilter === "all" || activeFilter === "optional") ? renderSectionHtml("optional", "육성 · 보조 숙제 (해당 시)", "룬 40 미만 · 코어/훈장 미완성 · 최상위 선택 구간", optTasks, pdata, true, activeFilter) : "") +

        '<div class="hw-footer-bar">' +
          '<div class="hw-add-form">' +
            '<select id="hwAddGroup" class="select-input hw-add-sel">' +
              '<option value="daily">일일</option><option value="weekly" selected>주간</option><option value="optional">보조</option>' +
            "</select>" +
            '<input type="text" id="hwAddName" class="text-input hw-add-inp" placeholder="커스텀 숙제 추가 (예: 클럽 레이드)" />' +
            '<button type="button" class="btn btn-sm btn-soft" data-hw-action="add-custom">+ 추가</button>' +
          "</div>" +
          (hiddenTasks.length
            ? '<button type="button" class="btn btn-sm" data-hw-action="restore-hidden">숨긴 숙제 복원 (' + hiddenTasks.length + ")</button>"
            : "") +
        "</div>" +
      "</div>"
    );
  }

  function renderHtml() {
    var s = getActiveSummary();
    var prog = s.prog;
    if (_ui.collapsed) {
      return (
        '<section class="home-panel hw-panel" id="homeHomeworkPanel" aria-label="주요 숙제 체크리스트">' +
          '<div class="detail-box-title hw-panel-head">' +
            "<div><h3>주요 숙제 체크리스트</h3>" +
            '<span class="meta-hint">' + esc(s.prof.label) + " · 일일 " + prog.dailyDone + "/" + prog.dailyTotal + " · 주간 " + prog.weeklyDone + "/" + prog.weeklyTotal + " · 크라운 " + fmt(prog.crown.baseTotal) + "/50,000</span></div>" +
            '<button type="button" class="btn btn-sm" data-hw-action="toggle-collapse">펼치기</button>' +
          "</div>" +
        "</section>"
      );
    }
    return (
      '<section class="home-panel hw-panel" id="homeHomeworkPanel" aria-label="주요 숙제 체크리스트">' +
        '<div class="detail-box-title hw-panel-head">' +
          "<div><h3>주요 숙제 체크리스트</h3>" +
          '<span class="meta-hint">' + esc(s.prof.label) + " · 일일 " + prog.dailyDone + "/" + prog.dailyTotal + " · 주간 " + prog.weeklyDone + "/" + prog.weeklyTotal + "</span></div>" +
          '<button type="button" class="btn btn-sm" data-hw-action="toggle-collapse">접기</button>' +
        "</div>" +
        renderTasksPanelHtml() +
        renderCrownWidgetHtml() +
      "</section>"
    );
  }

  function updateCrownDomInPlace(rootEl, cr) {
    var widget = rootEl.querySelector("#homeCrownWidget") || rootEl;
    var box = widget.querySelector(".hw-crown-summary");
    if (box) {
      var stEl = box.querySelector(".hw-crown-score strong");
      if (stEl) stEl.textContent = fmt(cr.baseTotal) + " / 50,000";
      var statusEl = box.querySelector(".hw-crown-status");
      if (statusEl) {
        if (cr.done) {
          statusEl.className = "hw-badge is-pass hw-crown-status";
          statusEl.textContent = "달성 완료";
        } else {
          statusEl.className = "hw-crown-rem hw-crown-status";
          statusEl.textContent = "남은 점수 " + fmt(50000 - cr.baseTotal);
        }
      }
      var fill = box.querySelector(".progress-fill");
      if (fill) {
        fill.style.width = cr.pct + "%";
        fill.className = "progress-fill " + (cr.done ? "is-pass" : "is-crown");
      }
    }

    var fillAllBtn = widget.querySelector('[data-hw-action="crown-fill-all"]');
    if (fillAllBtn) fillAllBtn.textContent = cr.done ? "완료됨" : "5만점 일괄";

    var kpiVal = document.getElementById("homeKpiCrownVal");
    if (kpiVal) kpiVal.textContent = fmt(cr.baseTotal) + " / 50,000";
    var kpiFill = document.getElementById("homeKpiCrownFill");
    if (kpiFill) {
      kpiFill.style.width = cr.pct + "%";
      kpiFill.className = "progress-fill " + (cr.done ? "is-pass" : "is-crown");
    }
    var kpiFoot = document.getElementById("homeKpiCrownFoot");
    if (kpiFoot) {
      kpiFoot.textContent = (cr.done ? "이번 주 달성 완료" : "남은 점수 " + fmt(50000 - cr.baseTotal)) + (cr.extra > 0 ? " · 별도 +" + fmt(cr.extra) : "");
    }
  }

  function refresh() {
    var mount = document.getElementById("homeChecklistMount");
    if (!mount) return;
    mount.innerHTML = renderHtml();
  }

  function ensureMounted() {
    var hc = document.getElementById("homeContent");
    if (!hc || !hc.children.length) return;
    if (hc.querySelector("#homeUnifiedWorkspace")) {
      var staleMount = document.getElementById("homeChecklistMount");
      if (staleMount && staleMount.parentNode) staleMount.parentNode.removeChild(staleMount);
      return;
    }
    var mount = document.getElementById("homeChecklistMount");
    if (!mount) {
      mount = document.createElement("div");
      mount.id = "homeChecklistMount";
      var gridEl = hc.querySelector(".home-section-grid");
      if (gridEl && gridEl.parentNode === hc) hc.insertBefore(mount, gridEl);
      else hc.appendChild(mount);
      bindContainer(mount, refresh);
    }
    var curProfId = getActiveProfileMeta().id;
    if (!mount.innerHTML.trim() || mount.dataset.profId !== curProfId) {
      mount.dataset.profId = curProfId;
      mount.innerHTML = renderHtml();
    }
  }

  function bindContainer(rootEl, onChange) {
    if (!rootEl || rootEl.dataset.hwUnifiedBound === "1") return;
    rootEl.dataset.hwUnifiedBound = "1";
    var notify = typeof onChange === "function" ? onChange : refresh;

    rootEl.addEventListener("click", function (e) {
      var filterBtn = e.target.closest("[data-hw-filter]");
      if (filterBtn) {
        setFilter(filterBtn.getAttribute("data-hw-filter") || "all");
        notify();
        return;
      }

      var prof = getActiveProfileMeta();
      var pdata = getProfileData(prof.id);

      var diffBtn = e.target.closest("[data-hw-diff]");
      if (diffBtn) {
        e.preventDefault();
        e.stopPropagation();
        var diffTaskId = diffBtn.getAttribute("data-hw-diff");
        var diffKey = diffBtn.getAttribute("data-diff-key");
        if (!pdata.difficulties) pdata.difficulties = {};
        pdata.difficulties[diffTaskId] = diffKey;
        saveProfileData(prof.id, pdata);
        notify();
        return;
      }

      var stepBtn = e.target.closest("[data-hw-step]");
      if (stepBtn) {
        var sid = stepBtn.getAttribute("data-hw-step");
        var delta = Number(stepBtn.getAttribute("data-delta")) || 0;
        var task = getAllTasks(pdata).find(function (t) { return t.id === sid; });
        var maxC = (task && task.maxCount) || 7;
        var cur = Number(pdata.counts[sid]) || 0;
        var next = Math.max(0, Math.min(maxC, cur + delta));
        pdata.counts[sid] = next;
        pdata.done[sid] = next >= maxC;
        saveProfileData(prof.id, pdata);
        notify();
        return;
      }

      var hideBtn = e.target.closest("[data-hw-hide]");
      if (hideBtn) {
        pdata.hidden[hideBtn.getAttribute("data-hw-hide")] = true;
        saveProfileData(prof.id, pdata);
        notify();
        return;
      }

      var delBtn = e.target.closest("[data-hw-del-custom]");
      if (delBtn) {
        var did = delBtn.getAttribute("data-hw-del-custom");
        pdata.customTasks = (pdata.customTasks || []).filter(function (t) { return t.id !== did; });
        delete pdata.done[did];
        delete pdata.counts[did];
        saveProfileData(prof.id, pdata);
        notify();
        return;
      }

      var actBtn = e.target.closest("[data-hw-action]");
      if (!actBtn) return;
      var act = actBtn.getAttribute("data-hw-action");

      if (act === "toggle-collapse") {
        _ui.collapsed = !_ui.collapsed;
        notify();
      } else if (act === "toggle-optional") {
        _ui.showOptional = !_ui.showOptional;
        notify();
      } else if (act === "crown-fill-all") {
        var cr = getCrownStats(pdata);
        if (cr.done) {
          pdata.crown.content = 0; pdata.crown.item = 0; pdata.crown.exp = 0;
        } else {
          pdata.crown.content = 30000; pdata.crown.item = 10000; pdata.crown.exp = 10000;
        }
        saveProfileData(prof.id, pdata);
        notify();
      } else if (act === "reset-daily") {
        getAllTasks(pdata).forEach(function (t) {
          if (t.group === "daily") { delete pdata.done[t.id]; delete pdata.counts[t.id]; }
        });
        saveProfileData(prof.id, pdata);
        notify();
      } else if (act === "reset-weekly") {
        getAllTasks(pdata).forEach(function (t) {
          if (t.group === "weekly" || t.group === "optional") {
            delete pdata.done[t.id];
            delete pdata.counts[t.id];
          }
        });
        pdata.crown = defaultProfileData().crown;
        pdata.closing.elsoCap = false;
        saveProfileData(prof.id, pdata);
        notify();
      } else if (act === "add-custom") {
        var nmEl = document.getElementById("hwAddName");
        var grpEl = document.getElementById("hwAddGroup");
        var nm = nmEl ? nmEl.value.trim() : "";
        if (!nm) return;
        pdata.customTasks.push({
          id: "custom_" + Date.now(),
          group: grpEl ? grpEl.value : "weekly",
          name: nm,
          sub: "직접 추가한 숙제",
          badge: "커스텀"
        });
        saveProfileData(prof.id, pdata);
        notify();
      } else if (act === "restore-hidden") {
        pdata.hidden = {};
        saveProfileData(prof.id, pdata);
        notify();
      }
    });

    rootEl.addEventListener("change", function (e) {
      var target = e.target;
      if (!target || !target.dataset) return;
      var prof = getActiveProfileMeta();
      if (target.dataset.hwUi === "onlyUndone") {
        _ui.onlyUndone = Boolean(target.checked);
        notify();
        return;
      }

      if (target.dataset.hwToggle) {
        setTaskDone(prof.id, target.dataset.hwToggle, target.checked);
        notify();
        return;
      }

      var pdata = getProfileData(prof.id);
      if (target.dataset.hwCrownMax) {
        var field = target.dataset.hwCrownMax;
        var maxV = field === "content" ? 30000 : 10000;
        pdata.crown[field] = target.checked ? maxV : 0;
        saveProfileData(prof.id, pdata);
        notify();
        return;
      }

      if (target.dataset.hwCrownExtra) {
        pdata.crown[target.dataset.hwCrownExtra] = Boolean(target.checked);
        saveProfileData(prof.id, pdata);
        notify();
        return;
      }

      if (target.dataset.hwClosing) {
        pdata.closing[target.dataset.hwClosing] = Boolean(target.checked);
        saveProfileData(prof.id, pdata);
        notify();
        return;
      }

      if (target.dataset.hwCrownNum) {
        var nField = target.dataset.hwCrownNum;
        var nMax = nField === "content" ? 30000 : 10000;
        var nVal = Math.max(0, Math.min(nMax, Math.round(Number(target.value) || 0)));
        if (String(target.value) !== String(nVal)) target.value = String(nVal);
        pdata.crown[nField] = nVal;
        saveProfileData(prof.id, pdata);
        var rowEl = target.closest(".hw-crown-row");
        if (rowEl) {
          rowEl.classList.toggle("is-done", nVal >= nMax);
          var chkEl = rowEl.querySelector('input[data-hw-crown-max="' + nField + '"]');
          if (chkEl) chkEl.checked = nVal >= nMax;
        }
        updateCrownDomInPlace(rootEl, getCrownStats(pdata));
      }
    });

    rootEl.addEventListener("input", function (e) {
      var target = e.target;
      if (!target || !target.dataset || !target.dataset.hwCrownNum) return;
      var prof = getActiveProfileMeta();
      var pdata = getProfileData(prof.id);
      var field = target.dataset.hwCrownNum;
      var maxV = field === "content" ? 30000 : 10000;
      var val = Math.max(0, Math.min(maxV, Math.round(Number(target.value) || 0)));
      pdata.crown[field] = val;
      saveProfileData(prof.id, pdata);
      var rowEl = target.closest(".hw-crown-row");
      if (rowEl) {
        rowEl.classList.toggle("is-done", val >= maxV);
        var chkEl = rowEl.querySelector('input[data-hw-crown-max="' + field + '"]');
        if (chkEl) chkEl.checked = val >= maxV;
      }
      updateCrownDomInPlace(rootEl, getCrownStats(pdata));
    });
  }

  function scheduleEnsure() {
    if (_syncTimer) return;
    _syncTimer = setTimeout(function () {
      _syncTimer = 0;
      ensureMounted();
    }, 30);
  }

  function boot() {
    ensureMounted();
    var hc = document.getElementById("homeContent");
    if (hc && !_observer && typeof MutationObserver !== "undefined") {
      _observer = new MutationObserver(function (muts) {
        for (var i = 0; i < muts.length; i++) {
          var t = muts[i].target;
          if (t && t.closest && t.closest("#homeChecklistMount")) continue;
          scheduleEnsure();
          break;
        }
      });
      _observer.observe(hc, { childList: true });
    }
    setTimeout(ensureMounted, 250);
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();

  global.TWHomeChecklist = {
    DEFAULT_TASKS: DEFAULT_TASKS,
    renderHtml: renderHtml,
    renderTasksPanelHtml: renderTasksPanelHtml,
    renderCrownWidgetHtml: renderCrownWidgetHtml,
    bindContainer: bindContainer,
    getActiveSummary: getActiveSummary,
    setFilter: setFilter,
    refresh: refresh,
    ensureMounted: ensureMounted,
    getProfileData: getProfileData,
    getAllTasks: getAllTasks,
    isTaskDone: isTaskDone,
    setTaskDone: setTaskDone,
    getCrownStats: getCrownStats,
    computeProgress: computeProgress,
    resolveTaskDifficulty: resolveTaskDifficulty
  };
})(window);
