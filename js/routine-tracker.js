/* TalesWeaver DB - Routine & Revenue Tracker (방안 2)
 * Tracks daily quests across Mon-Sun (7-day weekly log), multi-run weekly counts,
 * weekly seed cap revenue (General 66억 / Rubicona 28억), and spec-based lighting
 * with optional Carry/Party exception (ignore acc/crit cuts if entry cuts are met).
 * Build-free plain global script (window.TWRoutine) compatible with file:// and static hosting.
 */
(function (global) {
  "use strict";

  var DAY_LABELS = ["월", "화", "수", "목", "금", "토", "일"];
  var GENERAL_CAP_MAN = 660000;   // 66억
  var RUBICONA_CAP_MAN = 280000;  // 28억

  // 12개 일일/주간 숙제 메타데이터 (수익성 · 횟수 · 입장 컷 · 전투 컷 · 솔로 여부)
  var ROUTINE_META = {
    excavation: {
      trackType: "daily", weeklyMax: 7, zone: "general",
      seedPerRunMan: 0, elsoPerRun: 0, rewardTag: "비석 조각 · 커프 · 적중검",
      minLevel: 310, minEta: 0, minRune: 0, minAcc: 0, minCrit: 0, soloOnly: false,
      bossGuideId: "excavation_dungeon"
    },
    mercurial: {
      trackType: "daily", weeklyMax: 7, zone: "general",
      seedPerRunMan: 7650, elsoPerRun: 30000, rewardTag: "시드 · 비스무트 · ELSO (주 5.35억)",
      minLevel: 310, minEta: 0, minRune: 0, minAcc: 1000, minCrit: 1800, soloOnly: false,
      bossGuideId: "mercurial_cave"
    },
    alecto: {
      trackType: "daily", weeklyMax: 7, zone: "rubicona",
      seedPerRunMan: 2500, elsoPerRun: 0, rewardTag: "하모닉 틴트 · +12 주문서",
      minLevel: 310, minEta: 0, minRune: 0, minAcc: 1000, minCrit: 1800, soloOnly: false,
      bossGuideId: "alecto_boss"
    },
    eta_system: {
      trackType: "daily", weeklyMax: 7, zone: "general",
      seedPerRunMan: 0, elsoPerRun: 0, rewardTag: "라피스 · 경험의 정수",
      minLevel: 310, minEta: 1, minRune: 0, minAcc: 0, minCrit: 0, soloOnly: false
    },
    eclipse_boss: {
      trackType: "daily", weeklyMax: 7, zone: "general",
      seedPerRunMan: 22000, elsoPerRun: 15000, rewardTag: "매일 2억+ · 경험의 정수 · 코어",
      minLevel: 310, minEta: 1, minRune: 0, minAcc: 1650, minCrit: 3150, soloOnly: false,
      bossGuideId: "eclipse_rokagos"
    },
    rune_agnes: {
      trackType: "weekly_count", weeklyMax: 7, zone: "general",
      seedPerRunMan: 0, elsoPerRun: 0, rewardTag: "룬 경험치(Lv.40) · 코어 상자",
      minLevel: 310, minEta: 0, minRune: 0, minAcc: 0, minCrit: 0, soloOnly: false
    },
    catacomb: {
      trackType: "weekly_count", weeklyMax: 5, zone: "general",
      seedPerRunMan: 1000, elsoPerRun: 0, rewardTag: "주 5천만 시드 · 금관장식 훈장",
      minLevel: 310, minEta: 0, minRune: 0, minAcc: 1050, minCrit: 1800, soloOnly: false,
      bossGuideId: "catacomb_hell"
    },
    praba_daily: {
      trackType: "weekly_count", weeklyMax: 7, zone: "general",
      seedPerRunMan: 0, elsoPerRun: 0, rewardTag: "백사자 훈장(환상초) · 연마류",
      minLevel: 310, minEta: 0, minRune: 0, minAcc: 0, minCrit: 0, soloOnly: false
    },
    abyss_treasure: {
      trackType: "weekly_count", weeklyMax: 21, zone: "general",
      seedPerRunMan: 4300, elsoPerRun: 5000, rewardTag: "시드 · 어비스 재료 · 코어",
      minLevel: 310, minEta: 0, minRune: 0, minAcc: 1350, minCrit: 2400, soloOnly: false,
      bossGuideId: "abyss_bosses"
    },
    shiokan_odin: {
      trackType: "weekly_count", weeklyMax: 7, zone: "general",
      seedPerRunMan: 3000, elsoPerRun: 50000, rewardTag: "경험의 정수 · 시간당 15만 ELSO",
      minLevel: 310, minEta: 5, minRune: 0, minAcc: 1700, minCrit: 3300, soloOnly: false,
      bossGuideId: "siokahn_odin"
    },
    apeteria_normal: {
      trackType: "weekly_count", weeklyMax: 7, zone: "general",
      seedPerRunMan: 15000, elsoPerRun: 20000, rewardTag: "세크리드 진입 재료 · 시드",
      minLevel: 310, minEta: 5, minRune: 0, minAcc: 2150, minCrit: 4000, soloOnly: false,
      bossGuideId: "apeteria_normal"
    },
    emotion_chamber: {
      trackType: "weekly_count", weeklyMax: 3, zone: "rubicona",
      seedPerRunMan: 8000, elsoPerRun: 0, rewardTag: "감정의 코어 조각 (주 15개)",
      minLevel: 310, minEta: 65, minRune: 0, minAcc: 2950, minCrit: 4800, soloOnly: true,
      bossGuideId: "emotion_chamber"
    },
    orly_hell_vestige: {
      trackType: "weekly_count", weeklyMax: 7, zone: "general",
      seedPerRunMan: 3000, elsoPerRun: 0, rewardTag: "경험의 정수 7 · 2.1억 · 잔류사념",
      minLevel: 310, minEta: 1, minRune: 0, minAcc: 2150, minCrit: 4000, soloOnly: false,
      bossGuideId: "orly_hell"
    },
    army_training: {
      trackType: "weekly_count", weeklyMax: 7, zone: "general",
      seedPerRunMan: 3000, elsoPerRun: 0, rewardTag: "정수 2+50억경+3,000만×7",
      minLevel: 310, minEta: 10, minRune: 0, minAcc: 1700, minCrit: 3150, soloOnly: false,
      bossGuideId: "army_training"
    },
    shinjo_nest: {
      trackType: "weekly_count", weeklyMax: 7, zone: "general",
      seedPerRunMan: 3600, elsoPerRun: 0, rewardTag: "약 2.52억 · 신조의 기운",
      minLevel: 310, minEta: 0, minRune: 0, minAcc: 1350, minCrit: 2400, soloOnly: false,
      bossGuideId: "shinjo_nest"
    },
    abandon_road: {
      trackType: "weekly_count", weeklyMax: 30, zone: "general",
      seedPerRunMan: 50, elsoPerRun: 0, rewardTag: "마정석 → 금화(50만/개)",
      minLevel: 310, minEta: 0, minRune: 0, minAcc: 1050, minCrit: 0, soloOnly: false,
      bossGuideId: "abandon_road"
    },
    crown_weekly: {
      trackType: "weekly_count", weeklyMax: 3, zone: "general",
      seedPerRunMan: 0, elsoPerRun: 0, rewardTag: "콘텐츠3만·아이템1만·경험치1만",
      minLevel: 310, minEta: 0, minRune: 0, minAcc: 0, minCrit: 0, soloOnly: false,
      guideTab: "specup"
    },
    architect_mine: {
      trackType: "daily", weeklyMax: 7, zone: "general",
      seedPerRunMan: 0, elsoPerRun: 0, rewardTag: "커프 141~200 확장 재료",
      minLevel: 310, minEta: 0, minRune: 0, minAcc: 2150, minCrit: 0, soloOnly: false,
      bossGuideId: "architect_mine"
    },
    lumina_corridor: {
      trackType: "weekly_count", weeklyMax: 1, zone: "general",
      seedPerRunMan: 0, elsoPerRun: 0, rewardTag: "최종 대미지 내실(회랑)",
      minLevel: 310, minEta: 1, minRune: 40, minAcc: 0, minCrit: 0, soloOnly: false,
      bossGuideId: "lumina_corridor"
    },
    thursday_clean: {
      trackType: "weekly_count", weeklyMax: 1, zone: "general",
      seedPerRunMan: 0, elsoPerRun: 0, rewardTag: "경험의 정수 (다프니 수령)",
      minLevel: 310, minEta: 1, minRune: 0, minAcc: 0, minCrit: 0, soloOnly: false,
      guideTab: "specup"
    },
    apeteria_hard: {
      trackType: "weekly_count", weeklyMax: 7, zone: "general",
      seedPerRunMan: 0, elsoPerRun: 0, rewardTag: "세크리드 최상위 · 크라운 +3,500",
      minLevel: 310, minEta: 10, minRune: 0, minAcc: 2450, minCrit: 4300, soloOnly: false,
      bossGuideId: "apeteria_hard"
    },
    eclipse_raid: {
      trackType: "weekly_count", weeklyMax: 7, zone: "general",
      seedPerRunMan: 0, elsoPerRun: 0, rewardTag: "최상위 이클립스 토벌 보상",
      minLevel: 310, minEta: 10, minRune: 0, minAcc: 2450, minCrit: 4300, soloOnly: false,
      bossGuideId: "eclipse_raid"
    },
    final_battle: {
      trackType: "weekly_count", weeklyMax: 1, zone: "general",
      seedPerRunMan: 0, elsoPerRun: 0, rewardTag: "코어 300+ · 크라운 +4,000",
      minLevel: 310, minEta: 10, minRune: 0, minAcc: 2450, minCrit: 4300, soloOnly: false,
      bossGuideId: "final_battle"
    },
    rubicona_end: {
      trackType: "weekly_count", weeklyMax: 7, zone: "rubicona",
      seedPerRunMan: 0, elsoPerRun: 0, rewardTag: "루비코나 28억 한도 공유",
      minLevel: 310, minEta: 41, minRune: 0, minAcc: 2650, minCrit: 4300, soloOnly: false,
      bossGuideId: "joy_sorrow"
    }
  };

  var EXTENDED_ROUTINES = [
    { id: "ext_relic_sanctuary", name: "고대 렐릭의 성소 (신조)", weeklyMax: 7, minAcc: 1350, minEta: 0, rewardTag: "신조의 렐릭 강화 재료", bossGuideId: "ancient_relic_sanctuary" },
    { id: "ext_palsaek", name: "팔색조의 꿈 (필드 엘소)", weeklyMax: 30, minAcc: 1000, minEta: 0, rewardTag: "필드 엘소 (에타 구간별 주 14만~54.25만 상한 · 4각 28만)", guideTab: "specup" },
    { id: "ext_praba_solo", name: "프라바 방어전 (1인 모드)", weeklyMax: 5, minAcc: 0, minEta: 0, rewardTag: "백사자 훈장 1,250개 (환상초)", guideTab: "newbie" },
    { id: "ext_core_masters", name: "코어 마스터 3종 (머큐6·어비스7·이클8)", weeklyMax: 21, minAcc: 1500, minEta: 0, rewardTag: "주 최대 21억 시드!", bossGuideId: "core_master" }
  ];

  var NEWBIE_ROUTINES = [
    {
      id: "newbie_lecture",
      name: "네냐플 강의 (LP · 신뢰작 친밀도 Lv.10)",
      rewardTag: "전캐릭 Lv.10 → 改-신뢰의 물약 올스탯 +34",
      guideTab: "newbie"
    },
    {
      id: "newbie_dirwen",
      name: "디르웬 렐릭 일퀘 (림보 100마리)",
      rewardTag: "응축된 생체 에너지 (태양 렐릭 풀강)",
      guideTab: "newbie"
    },
    {
      id: "newbie_siokan_frozen",
      name: "시오칸하임 프로즌/태극신단 훈장 (고반논 10 + 오딘)",
      rewardTag: "태극신단 1,000~1,500만 · 프로즌 900만",
      guideTab: "newbie"
    },
    {
      id: "newbie_tir_enkira",
      name: "티르칼라그 SS 아브리 엔키라 (일 1회)",
      rewardTag: "아브리 엔키라 훈장 3,000개 (엔키라 교환)",
      bossGuideId: "tir_kalag_ss"
    }
  ];

  function esc(str) {
    if (global.TWGraph && global.TWGraph.escapeHtml) return global.TWGraph.escapeHtml(str);
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function fmtEok(manVal) {
    var v = Number(manVal) || 0;
    if (!Number.isFinite(v) || Math.abs(v) < 0.01) return "0억";
    var eok = v / 10000;
    if (eok >= 1) return eok.toLocaleString("ko-KR", { minimumFractionDigits: eok >= 100 ? 0 : 2, maximumFractionDigits: 2 }) + "억";
    return Math.round(v).toLocaleString("ko-KR") + "만";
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

  function getActiveSpec(profile, presetOverride, evaluated) {
    var p = profile || (global.TWState && global.TWState.getActiveProfile());
    var build = p && p.build;
    var preset = presetOverride || (build && build.presets && build.presets[String(build.activePreset || 1)]);
    if (evaluated === undefined && preset && global.TWBuild && typeof global.TWBuild.evaluateBuild === "function") evaluated = global.TWBuild.evaluateBuild(preset);
    var totals = (evaluated && evaluated.totals) || {};
    var inner = preset && preset.inner;
    var calcType = preset && preset.calcType;
    var quick = p && p.quickSpec;
    var override = Boolean(quick && quick.useOverride);
    var buildAcc = totals.acc == null ? null : Math.round(totals.acc);
    var buildCrit = totals.crit == null ? null : Math.round(totals.crit);
    return {
      level: preset && preset.level != null ? Number(preset.level) : null,
      etaLevel: preset && preset.etaLevel != null ? parseEtaLevel(preset.etaLevel, null) : null,
      runeLevel: preset && preset.runeLevel != null ? Number(preset.runeLevel) : null,
      acc: override ? Math.round(Number(quick.acc) || 0) : buildAcc,
      crit: override ? Math.round(Number(quick.crit) || 0) : buildCrit,
      totalCoeff: totals.totalCoeff == null ? null : Math.round(totals.totalCoeff),
      townStat: totals.equipP == null || totals.charPrimaryStat == null ? null :
        Math.round(Number(totals.equipP) + Number(totals.charPrimaryStat)),
      coreSum: inner ? Number(inner.coreSum) || ((Number(inner.abyssCore) || 0) +
        (Number(inner.eclipseCore) || 0) + (Number(inner.tesisCore) || 0)) : null,
      isMr: calcType === "MR", isHybrid: calcType === "PHYSICAL_HYBRID" || calcType === "MBLADE",
      specSource: override ? "빠른 입력" : "내 캐릭터",
      buildAcc: buildAcc,
      buildCrit: buildCrit
    };
  }

  function getMeta(questId) {
    return ROUTINE_META[questId] || {
      trackType: "weekly_count", weeklyMax: 1, zone: "general",
      seedPerRunMan: 0, elsoPerRun: 0, rewardTag: "-",
      minLevel: 310, minEta: 0, minRune: 0, minAcc: 0, minCrit: 0, soloOnly: false
    };
  }

  var ENTRY_LABELS = {
    solo_ready: "자력 도전 가능",
    party_recommended: "파티 도움 권장",
    prereq_needed: "선행 퀘스트 확인 필요",
    entry_blocked: "입장 조건 부족",
    data_missing: "판정 데이터 부족"
  };

  var VERIFICATION_LABELS = {
    official: "공식 확인", measured: "실측 확인", community: "커뮤니티 권장",
    estimated: "추정값", reverify: "재검증 필요"
  };

  function verificationLabel(status) {
    return VERIFICATION_LABELS[status] || VERIFICATION_LABELS.reverify;
  }

  function getContent(id, quest, meta) {
    var data = global.TW_FALLBACK_DATA || {};
    var quests = data.quests || [];
    var monsters = (data.monsters || {}).monsters || [];
    var monster = monsters.filter(function (m) { return m.id === id; })[0];
    if (!monster && !quest) {
      monster = monsters.filter(function (m) { return m.advisorTargetId === id; })[0];
    }
    if (!quest) {
      quest = quests.filter(function (q) { return q.id === (monster && monster.questId || id); })[0];
    }
    if (!monster && quest) {
      var preferred = {
        mercurial: "mercurial_selion", abyss_treasure: "abyss_hell_apostle2",
        shinjo_nest: "shinjo_hard", orly_hell_vestige: "orly_hell_boss", eclipse_boss: "eclipse_lokagos",
        rubicona_end: "joy_normal_boss"
      };
      monster = monsters.filter(function (m) {
        return m.id === preferred[quest.id] || (!preferred[quest.id] && m.questId === quest.id);
      })[0];
    }
    return { monster: monster, quest: quest, meta: meta || {} };
  }

  function evaluateContentEntry(content, profile, evalResult) {
    var c = content || {};
    if (c.entryReqs) {
      var monsterRecord = c;
      c = getContent(monsterRecord.id);
      c.monster = monsterRecord;
    }
    var monster = c.monster || {};
    var quest = c.quest || {};
    var meta = c.meta || {};
    var p = profile || (global.TWState && global.TWState.getActiveProfile()) || {};
    var spec = evalResult || getActiveSpec(p);
    var source = monster.entryReqs || {};
    var verified = (monster.verification || quest.verification || {}).entry;
    var official = verified === "official";
    var reqs = Array.isArray(source.reqQuests) ? source.reqQuests.slice() : (quest.requires || []).slice();
    if (!official) {
      // The guide may point at the routine itself. Its DAG dependencies are the actual prerequisites.
      if (quest.cycleType === "weekly" || quest.cycleType === "daily") {
        reqs = reqs.filter(function (id) { return id !== quest.id; });
      }
      (quest.requires || []).forEach(function (id) { if (reqs.indexOf(id) < 0) reqs.push(id); });
    }
    var completed = (p.completedIds || []).concat(p.achievedIds || [], p.dailyDoneIds || [], p.weeklyDoneIds || [], spec.doneQuests || []);
    var missingQuests = reqs.filter(function (id) { return completed.indexOf(id) < 0; });
    var cuts = monster.cuts || {};
    var combat = {
      acc: cuts.accMin || cuts.accRec || meta.minAcc || meta.acc,
      crit: cuts.critMin || cuts.critRec || meta.minCrit || meta.crit,
      totalCoeff: cuts.effCut || meta.pierceCut
    };
    var entryMissing = [], combatMissing = [], unknown = [], provisional = [];
    function check(value, min, label, gaps, missing) {
      if (!(Number(min) > 0)) return;
      if (value == null || !isFinite(Number(value))) missing.push(label);
      else if (Number(value) < Number(min)) gaps.push(label + " " + min + "+");
    }
    check(spec.level, source.minLevel || quest.minLevel, "레벨", official ? entryMissing : provisional, unknown);
    check(spec.etaLevel, source.etaLv, "에타", official ? entryMissing : provisional, unknown);
    check(spec.runeLevel, source.runeLv, "룬", official ? entryMissing : provisional, unknown);
    check(spec.coreSum, source.coreSum, "테시스 코어 합계", official ? entryMissing : provisional, unknown);
    if (source.statCut) {
      var statKey = spec.isHybrid ? "hybrid" : (spec.isMr ? "mr" : "single");
      check(spec.townStat, source.statCut[statKey], "계열 능력치", entryMissing, unknown);
    }
    var entryMet = official && !entryMissing.length && !missingQuests.length && !unknown.length;
    check(spec.acc, combat.acc, "명중", combatMissing, unknown);
    check(spec.crit, combat.crit, "크리", combatMissing, unknown);
    check(spec.totalCoeff, combat.totalCoeff, "계수", combatMissing, unknown);
    check(spec.townStat, combat.townStat, "마을 스탯", combatMissing, unknown);
    var hasCombatCut = Object.keys(combat).some(function (key) { return Number(combat[key]) > 0; });
    if (monster.entityType === "boss" && !hasCombatCut) unknown.push("전투 권장 스펙");
    var soloOnly = monster.soloOnly === true || meta.soloOnly === true || (quest.combatSpec || {}).partyMode === "solo";
    var status = "solo_ready";
    var reason = "입장 조건 및 권장 스펙 충족";
    if (entryMissing.length) {
      status = "entry_blocked";
      reason = "공식 조건: " + entryMissing.join(" · ");
    } else if (missingQuests.length) {
      status = "prereq_needed";
      var quests = (global.TW_FALLBACK_DATA || {}).quests || [];
      reason = missingQuests.map(function (id) {
        var q = quests.filter(function (row) { return row.id === id; })[0];
        return q ? q.name : id;
      }).join(" · ");
    } else if (unknown.length || provisional.length || !official) {
      status = "data_missing";
      reason = provisional.length ? "재검증 필요: " + provisional.join(" · ") :
        (unknown.length ? "입력 확인: " + unknown.join(" · ") : "공식 입장 조건 재검증 필요");
    } else if (combatMissing.length) {
      status = soloOnly ? "data_missing" : "party_recommended";
      reason = (soloOnly ? "1인 전용 · 자력 추천 보류: " : "커뮤니티 권장: ") + combatMissing.join(" · ");
    }
    return {
      status: status, badge: ENTRY_LABELS[status], reason: reason,
      verification: verified || "reverify",
      combatVerification: (monster.verification || {}).combat || (hasCombatCut ? "community" : "reverify"),
      missingQuests: missingQuests, questIds: reqs, entryMissing: entryMissing, combatMissing: combatMissing,
      entryMet: entryMet,
      isLit: status === "solo_ready" || status === "party_recommended"
    };
  }

  function summarizeRoutines(questsDb, questsMap, profile, overrideSpec) {
    var p = profile || (global.TWState && global.TWState.getActiveProfile ? global.TWState.getActiveProfile() : {});
    var rt = global.TWState && global.TWState.getRoutineState ? global.TWState.getRoutineState(p) : { dailyDays: {}, weeklyCounts: {}, allowCarry: true, onlyPlayable: false, cycleFilter: "all" };
    var spec = overrideSpec || getActiveSpec(p);
    var allowCarry = rt.allowCarry !== false;
    var todayIdx = global.TWState && global.TWState.getKstWeekdayIndex ? global.TWState.getKstWeekdayIndex() : 0;

    var rows = [];
    var rawEarnedGen = 0, rawEarnedRubi = 0;
    var rawPotGen = 0, rawPotRubi = 0;
    var earnedElso = 0, potentialElso = 0;
    var dailyWeekDoneDays = 0, dailyWeekMaxDays = 0;
    var weeklyTotalDoneRuns = 0, weeklyTotalMaxRuns = 0;
    var litCount = 0;
    var statusCounts = { solo_ready: 0, party_recommended: 0, prereq_needed: 0, entry_blocked: 0, data_missing: 0 };

    (questsDb || []).forEach(function (q) {
      if (!q || (q.cycleType !== "daily" && q.cycleType !== "weekly")) return;
      var meta = getMeta(q.id);
      var elig = evaluateContentEntry(getContent(q.id, q, meta), p, spec);
      statusCounts[elig.status]++;
      if (elig.status === "party_recommended" && !allowCarry) elig.isLit = false;
      if (elig.isLit) litCount++;

      var doneCount = 0;
      var maxCount = meta.weeklyMax || 1;
      var days = [];
      if (meta.trackType === "daily") {
        days = Array.isArray(rt.dailyDays[q.id]) ? rt.dailyDays[q.id].slice() : [];
        if (p.dailyDoneIds && p.dailyDoneIds.indexOf(q.id) >= 0 && days.indexOf(todayIdx) < 0) {
          days.push(todayIdx);
        }
        doneCount = days.length;
        dailyWeekDoneDays += doneCount;
        dailyWeekMaxDays += maxCount;
      } else {
        doneCount = Math.min(maxCount, Math.max(0, Number(rt.weeklyCounts[q.id]) || 0));
        if (p.weeklyDoneIds && p.weeklyDoneIds.indexOf(q.id) >= 0 && doneCount < maxCount) {
          doneCount = maxCount;
        }
        weeklyTotalDoneRuns += doneCount;
        weeklyTotalMaxRuns += maxCount;
      }

      var earnedSeedMan = doneCount * meta.seedPerRunMan;
      var potSeedMan = elig.isLit ? (maxCount * meta.seedPerRunMan) : 0;
      if (meta.zone === "rubicona") {
        rawEarnedRubi += earnedSeedMan;
        rawPotRubi += potSeedMan;
      } else {
        rawEarnedGen += earnedSeedMan;
        rawPotGen += potSeedMan;
      }
      var rowEarnedElso = doneCount * meta.elsoPerRun;
      var rowPotElso = elig.isLit ? (maxCount * meta.elsoPerRun) : 0;
      earnedElso += rowEarnedElso;
      potentialElso += rowPotElso;

      rows.push({
        quest: q,
        meta: meta,
        elig: elig,
        days: days,
        doneCount: doneCount,
        maxCount: maxCount,
        isDoneToday: meta.trackType === "daily" ? (days.indexOf(todayIdx) >= 0) : (doneCount >= maxCount),
        prereqLocked: elig.missingQuests.length > 0,
        earnedSeedMan: earnedSeedMan,
        earnedElso: rowEarnedElso,
        maxSeedMan: maxCount * meta.seedPerRunMan
      });
    });

    var earnedGeneralMan = Math.min(GENERAL_CAP_MAN, rawEarnedGen);
    var earnedRubiconaMan = Math.min(RUBICONA_CAP_MAN, rawEarnedRubi);
    var potGeneralMan = Math.min(GENERAL_CAP_MAN, rawPotGen);
    var potRubiconaMan = Math.min(RUBICONA_CAP_MAN, rawPotRubi);

    return {
      spec: spec,
      options: rt,
      todayIdx: todayIdx,
      rows: rows,
      litCount: litCount,
      readyCount: statusCounts.solo_ready,
      carryCount: statusCounts.party_recommended,
      statusCounts: statusCounts,
      dailyWeekDoneDays: dailyWeekDoneDays,
      dailyWeekMaxDays: dailyWeekMaxDays,
      weeklyTotalDoneRuns: weeklyTotalDoneRuns,
      weeklyTotalMaxRuns: weeklyTotalMaxRuns,
      earnedGeneralMan: earnedGeneralMan,
      earnedRubiconaMan: earnedRubiconaMan,
      rawEarnedGen: rawEarnedGen,
      rawEarnedRubi: rawEarnedRubi,
      totalEarnedSeedMan: earnedGeneralMan + earnedRubiconaMan,
      potentialSeedMan: potGeneralMan + potRubiconaMan,
      earnedElso: earnedElso,
      potentialElso: potentialElso,
      genPct: Math.min(100, Math.round((earnedGeneralMan / GENERAL_CAP_MAN) * 100)),
      rubiPct: Math.min(100, Math.round((earnedRubiconaMan / RUBICONA_CAP_MAN) * 100))
    };
  }

  function statusClass(status) {
    if (status === "solo_ready") return "ready";
    if (status === "party_recommended") return "carry_ready";
    if (status === "prereq_needed") return "carry_hint";
    return status === "entry_blocked" ? "locked" : "";
  }

  function renderTrackerHtml(questsDb, questsMap, profile, opts) {
    var isCompact = Boolean(opts && opts.compactMode);
    var sum = summarizeRoutines(questsDb, questsMap, profile);
    var opt = sum.options;
    var spec = sum.spec;

    var visibleRows = sum.rows.filter(function (r) {
      if (opt.onlyPlayable && !r.elig.isLit) return false;
      if (opt.cycleFilter === "daily" && r.meta.trackType !== "daily") return false;
      if (opt.cycleFilter === "weekly" && r.meta.trackType !== "weekly_count") return false;
      return true;
    });

    var rowsHtml = visibleRows.length > 0
      ? visibleRows.map(function (r) {
          var q = r.quest;
          var m = r.meta;
          var e = r.elig;
          var rowCls = "rt-row";
          if (e.status === "solo_ready") rowCls += " is-lit-ready";
          else if (e.status === "party_recommended") rowCls += " is-lit-carry";
          else if (!e.isLit) rowCls += " is-dim";
          if (r.isDoneToday) rowCls += " is-done";

          var revChip = r.maxSeedMan > 0
            ? '<span class="rt-rev-chip">시드 ' + fmtEok(r.earnedSeedMan) + " / " + fmtEok(r.maxSeedMan) + (m.zone === "rubicona" ? " (루비)" : "") + "</span>"
            : '<span class="rt-rev-chip is-mat">' + esc(m.rewardTag) + "</span>";
          var elsoChip = m.elsoPerRun > 0 ? '<span class="rt-rev-chip is-elso">ELSO ' + fmtNum(r.earnedElso) + "</span>" : "";

          var controlHtml = "";
          if (m.trackType === "daily") {
            var dots = DAY_LABELS.map(function (dl, dIdx) {
              var on = r.days.indexOf(dIdx) >= 0;
              var isToday = dIdx === sum.todayIdx;
              return '<button type="button" class="rt-day-dot' + (on ? " is-on" : "") + (isToday ? " is-today" : "") + '" data-rt-day="' + esc(q.id) + '" data-day-idx="' + dIdx + '" title="' + dl + '요일 ' + (on ? "완료 해제" : "완료 체크") + '">' + dl + "</button>";
            }).join("");
            controlHtml =
              '<div class="rt-day-wrap">' +
                '<div class="rt-day-dots">' + dots + "</div>" +
                '<span class="rt-count-badge">' + r.doneCount + "/7일</span>" +
              "</div>";
          } else {
            controlHtml =
              '<div class="rt-stepper">' +
                '<button type="button" class="rt-step-btn" data-rt-step="' + esc(q.id) + '" data-delta="-1" data-max="' + r.maxCount + '" aria-label="횟수 감소">−</button>' +
                '<span class="rt-step-val">' + r.doneCount + " / " + r.maxCount + "</span>" +
                '<button type="button" class="rt-step-btn" data-rt-step="' + esc(q.id) + '" data-delta="1" data-max="' + r.maxCount + '" aria-label="횟수 증가">+</button>' +
                '<button type="button" class="btn btn-sm" data-rt-max="' + esc(q.id) + '" data-max="' + r.maxCount + '">' + (r.doneCount >= r.maxCount ? "초기화" : "완료") + "</button>" +
              "</div>";
          }

          return (
            '<div class="' + rowCls + '">' +
              '<div class="rt-row-main">' +
                '<div class="rt-row-top">' +
                  '<span class="rt-light-dot is-' + esc(statusClass(e.status)) + '" aria-hidden="true"></span>' +
                  '<span class="cycle-badge cycle-' + esc(m.trackType === "daily" ? "daily" : "weekly") + '">' + (m.trackType === "daily" ? "일일" : "주간") + "</span>" +
                  '<strong class="rt-title">' + esc(q.name) + "</strong>" +
                  '<span class="rt-status-pill is-' + esc(statusClass(e.status)) + '" data-entry-status="' + esc(e.status) + '">' + esc(e.badge) + "</span>" +
                "</div>" +
                '<div class="rt-row-meta">' +
                  '<span class="rt-reason">' + esc(e.reason) + " · 입장 " + esc(verificationLabel(e.verification)) + " · 전투 " + esc(verificationLabel(e.combatVerification)) + "</span>" +
                  revChip + elsoChip +
                "</div>" +
              "</div>" +
              '<div class="rt-row-right">' +
                controlHtml +
                (m.bossGuideId ? '<button type="button" class="btn btn-sm btn-soft" data-home-guide-boss="' + esc(m.bossGuideId) + '">실전 공략</button>' : "") +
                '<button type="button" class="btn btn-sm" data-home-jump-quest="' + esc(q.id) + '">' + (r.prereqLocked ? "선행" : "동선") + "</button>" +
              "</div>" +
            "</div>"
          );
        }).join("")
      : '<div class="in-empty-cell">현재 조건에 맞는 숙제가 없습니다. 필터를 조정해보세요.</div>';

    var specBarHtml = isCompact
      ? (
        '<div class="rt-spec-bar is-compact">' +
          '<div class="rt-spec-toggles">' +
            '<label class="rt-toggle-chip' + (opt.allowCarry ? " active" : "") + '"><input type="checkbox" data-rt-opt="allowCarry"' + (opt.allowCarry ? " checked" : "") + " /><span>파티 권장 포함</span></label>" +
            '<label class="rt-toggle-chip' + (opt.onlyPlayable ? " active" : "") + '"><input type="checkbox" data-rt-opt="onlyPlayable"' + (opt.onlyPlayable ? " checked" : "") + " /><span>자력·파티 추천만 (" + sum.litCount + ")</span></label>" +
            '<label class="rt-toggle-chip' + (opt.showExtendedRoutines ? " active" : "") + '"><input type="checkbox" data-rt-opt="showExtendedRoutines"' + (opt.showExtendedRoutines ? " checked" : "") + " /><span>확장 주간 숙제 (" + EXTENDED_ROUTINES.length + ")</span></label>" +
            '<label class="rt-toggle-chip' + (opt.showNewbieRoutines ? " active" : "") + '"><input type="checkbox" data-rt-opt="showNewbieRoutines"' + (opt.showNewbieRoutines ? " checked" : "") + " /><span>뉴비 육성·내실 (" + NEWBIE_ROUTINES.length + ")</span></label>" +
          "</div>" +
        "</div>"
      )
      : (
        '<div class="rt-spec-bar">' +
          '<div class="rt-spec-info">' +
            '<strong>내 스펙 기준</strong>' +
            (spec.specSource === "빠른 입력" ? '<span class="rt-source-tag">빠른 입력</span>' : "") +
            '<span>명중 <b>' + fmtNum(spec.acc) + "</b> · 크리 <b>" + fmtNum(spec.crit) + "</b> · 에타 <b>" + (spec.etaLevel > 0 ? ("Lv." + spec.etaLevel) : "Lv.0 (미개방)") + "</b> · 룬 <b>Lv." + spec.runeLevel + "</b></span>" +
            '<button type="button" class="btn btn-sm btn-soft" data-home-quick-spec="1">스펙 빠른 수정</button>' +
            '<button type="button" class="btn btn-sm" data-home-route="build-loadout">장비 세팅</button>' +
          "</div>" +
          '<div class="rt-spec-toggles">' +
            '<label class="rt-toggle-chip' + (opt.allowCarry ? " active" : "") + '"><input type="checkbox" data-rt-opt="allowCarry"' + (opt.allowCarry ? " checked" : "") + " /><span>파티 권장 포함</span></label>" +
            '<label class="rt-toggle-chip' + (opt.onlyPlayable ? " active" : "") + '"><input type="checkbox" data-rt-opt="onlyPlayable"' + (opt.onlyPlayable ? " checked" : "") + " /><span>자력·파티 추천만 (" + sum.litCount + ")</span></label>" +
            '<label class="rt-toggle-chip' + (opt.showExtendedRoutines ? " active" : "") + '"><input type="checkbox" data-rt-opt="showExtendedRoutines"' + (opt.showExtendedRoutines ? " checked" : "") + " /><span>확장 주간 숙제 (" + EXTENDED_ROUTINES.length + ")</span></label>" +
            '<label class="rt-toggle-chip' + (opt.showNewbieRoutines ? " active" : "") + '"><input type="checkbox" data-rt-opt="showNewbieRoutines"' + (opt.showNewbieRoutines ? " checked" : "") + " /><span>뉴비 육성·내실 (" + NEWBIE_ROUTINES.length + ")</span></label>" +
          "</div>" +
        "</div>"
      );

    var revenueHtml = isCompact
      ? (
        '<div class="rt-cap-strip">' +
          '<div class="rt-cap-bars">' +
            '<div class="rt-cap-item"><div><span>일반 지역 시드 한도</span><b>' + fmtEok(sum.earnedGeneralMan) + " / 66억</b></div><div class=\"rt-cap-track\"><div class=\"rt-cap-fill\" style=\"width:" + sum.genPct + '%"></div></div></div>' +
            '<div class="rt-cap-item"><div><span>루비코나 시드 한도</span><b>' + fmtEok(sum.earnedRubiconaMan) + " / 28억</b></div><div class=\"rt-cap-track\"><div class=\"rt-cap-fill is-rubi\" style=\"width:" + sum.rubiPct + '%"></div></div></div>' +
          "</div>" +
          '<div class="rt-cap-meta">' +
            '<span class="rt-elso-sum">주간 획득 ELSO <b>' + fmtNum(sum.earnedElso) + "</b> / 최대 " + fmtNum(sum.potentialElso) + "</span>" +
            '<span class="rt-elso-sum">자력 <b>' + sum.readyCount + "</b> · 파티 권장 <b>" + sum.carryCount + "</b></span>" +
            '<details class="rt-elso-details">' +
              '<summary>ELSO 구분 안내</summary>' +
              '<div class="rt-elso-types">' +
                '<span class="rt-elso-pill is-field"><b>필드 엘소</b> (에타 구간별 주 14만~54.25만 상한 · 4각 28만 / 에타1+ 42만~): 팔색조(주 30) · 프시키의 허상(일 2h)</span>' +
                '<span class="rt-elso-pill is-content"><b>콘텐츠 엘소</b> (무제한): 카타콤 지옥 · 머루 · 혼대 · 색잃땅</span>' +
                '<span class="rt-elso-pill is-scroll"><b>스크롤 엘소</b> (무제한): 보관 기한 없음</span>' +
              "</div>" +
            "</details>" +
          "</div>" +
        "</div>"
      )
      : (
        '<div class="rt-revenue-box">' +
          '<div class="rt-rev-kpis">' +
            '<div><span>이번 주 획득 시드</span><strong>' + fmtEok(sum.totalEarnedSeedMan) + "</strong><small>가능 숙제 완주 시 약 " + fmtEok(sum.potentialSeedMan) + "</small></div>" +
            '<div><span>이번 주 획득 엘소</span><strong>' + fmtNum(sum.earnedElso) + "</strong><small>가능 숙제 완주 시 " + fmtNum(sum.potentialElso) + "</small></div>" +
            '<div><span>주간 누적 진행</span><strong>일퀘 ' + sum.dailyWeekDoneDays + "/" + sum.dailyWeekMaxDays + "일 · 주간 " + sum.weeklyTotalDoneRuns + "/" + sum.weeklyTotalMaxRuns + "회</strong><small>자력 " + sum.readyCount + " · 파티 권장 " + sum.carryCount + "</small></div>" +
          "</div>" +
          '<div class="rt-cap-bars">' +
            '<div class="rt-cap-item"><div><span>일반 지역 시드 한도</span><b>' + fmtEok(sum.earnedGeneralMan) + " / 66억</b></div><div class=\"rt-cap-track\"><div class=\"rt-cap-fill\" style=\"width:" + sum.genPct + '%"></div></div></div>' +
            '<div class="rt-cap-item"><div><span>루비코나 시드 한도</span><b>' + fmtEok(sum.earnedRubiconaMan) + " / 28억</b></div><div class=\"rt-cap-track\"><div class=\"rt-cap-fill is-rubi\" style=\"width:" + sum.rubiPct + '%"></div></div></div>' +
          "</div>" +
        "</div>"
      );

    var elsoTypesHtml = isCompact
      ? ""
      : (
        '<div class="rt-elso-types">' +
          '<span class="rt-elso-pill is-field"><b>필드 엘소</b> (에타 구간별 주 14만~54.25만 상한 · 4각 28만 / 에타1+ 42만~): 팔색조(주 30) · 프시키의 허상(일 2h)</span>' +
          '<span class="rt-elso-pill is-content"><b>콘텐츠 엘소</b> (무제한): 카타콤 지옥 · 머루 · 혼대 · 색잃땅</span>' +
          '<span class="rt-elso-pill is-scroll"><b>스크롤 엘소</b> (무제한): 보관 기한 없음</span>' +
        "</div>"
      );

    return (
      '<div class="rt-wrap">' +
        specBarHtml +
        revenueHtml +
        '<div class="rt-filter-row">' +
          '<div class="rt-cycle-tabs">' +
            '<button type="button" class="btn btn-sm ' + (opt.cycleFilter === "all" ? "btn-primary" : "") + '" data-rt-cycle="all">전체</button>' +
            '<button type="button" class="btn btn-sm ' + (opt.cycleFilter === "daily" ? "btn-primary" : "") + '" data-rt-cycle="daily">일일 7일 누적</button>' +
            '<button type="button" class="btn btn-sm ' + (opt.cycleFilter === "weekly" ? "btn-primary" : "") + '" data-rt-cycle="weekly">주간 횟수제</button>' +
          "</div>" +
          '<div class="rt-legend">' +
            Object.keys(ENTRY_LABELS).map(function (status) {
              return '<span><i class="rt-light-dot is-' + esc(statusClass(status)) + '"></i>' +
                esc(ENTRY_LABELS[status]) + ' ' + sum.statusCounts[status] + '</span>';
            }).join("") +
          "</div>" +
        "</div>" +
        elsoTypesHtml +
        '<div class="rt-list">' + rowsHtml + "</div>" +
        (opt.showExtendedRoutines ? renderExtendedRoutinesHtml(opt, spec) : "") +
        (opt.showNewbieRoutines ? renderNewbieRoutinesHtml(opt, sum.todayIdx) : "") +
      "</div>"
    );
  }

  function renderExtendedRoutinesHtml(rtState, spec) {
    var wc = (rtState && rtState.weeklyCounts) || {};
    var rows = EXTENDED_ROUTINES.map(function (er) {
      var doneCount = Math.min(er.weeklyMax, Math.max(0, Number(wc[er.id]) || 0));
      var elig = evaluateContentEntry(getContent(er.id, null, er), null, spec);
      var rowCls = "rt-row is-extended";
      if (elig.status === "solo_ready") rowCls += " is-lit-ready";
      else if (elig.status === "party_recommended") rowCls += " is-lit-carry";
      else if (!elig.isLit) rowCls += " is-dim";
      if (doneCount >= er.weeklyMax) rowCls += " is-done";

      var actionBtn = er.bossGuideId
        ? '<button type="button" class="btn btn-sm btn-soft" data-home-guide-boss="' + esc(er.bossGuideId) + '">실전 공략</button>'
        : '<button type="button" class="btn btn-sm btn-soft" data-home-guide-tab="' + esc(er.guideTab || "specup") + '">가이드</button>';

      return (
        '<div class="' + rowCls + '">' +
          '<div class="rt-row-main">' +
            '<div class="rt-row-top">' +
              '<span class="rt-light-dot is-' + esc(statusClass(elig.status)) + '" aria-hidden="true"></span>' +
              '<span class="cycle-badge cycle-weekly">확장</span>' +
              '<strong class="rt-title">' + esc(er.name) + "</strong>" +
              '<span class="rt-status-pill is-' + esc(statusClass(elig.status)) + '">' + esc(elig.badge) + "</span>" +
            "</div>" +
            '<div class="rt-row-meta"><span class="rt-rev-chip is-mat">' + esc(er.rewardTag) + "</span></div>" +
          "</div>" +
          '<div class="rt-row-right">' +
            '<div class="rt-stepper">' +
              '<button type="button" class="rt-step-btn" data-rt-step="' + esc(er.id) + '" data-delta="-1" data-max="' + er.weeklyMax + '" aria-label="횟수 감소">−</button>' +
              '<span class="rt-step-val">' + doneCount + " / " + er.weeklyMax + "</span>" +
              '<button type="button" class="rt-step-btn" data-rt-step="' + esc(er.id) + '" data-delta="1" data-max="' + er.weeklyMax + '" aria-label="횟수 증가">+</button>' +
              '<button type="button" class="btn btn-sm" data-rt-max="' + esc(er.id) + '" data-max="' + er.weeklyMax + '">' + (doneCount >= er.weeklyMax ? "초기화" : "완료") + "</button>" +
            "</div>" +
            actionBtn +
          "</div>" +
        "</div>"
      );
    }).join("");
    return (
      '<div class="rt-newbie-divider">' +
        '<div class="rt-newbie-head"><strong>확장 주간 숙제 · 내실 체크 (ver.261105 · 10종)</strong><span class="muted-note">기존 12숙제 · 66억/28억 한도 집계와 분리 관리됩니다.</span></div>' +
        '<div class="rt-list">' + rows + "</div>" +
      "</div>"
    );
  }

  function renderNewbieRoutinesHtml(rtState, todayIdx) {
    var dd = (rtState && rtState.dailyDays) || {};
    var nbRows = NEWBIE_ROUTINES.map(function (nr) {
      var days = Array.isArray(dd[nr.id]) ? dd[nr.id] : [];
      var doneCount = days.length;
      var dots = DAY_LABELS.map(function (dl, dIdx) {
        var on = days.indexOf(dIdx) >= 0;
        var isToday = dIdx === todayIdx;
        return '<button type="button" class="rt-day-dot' + (on ? " is-on" : "") + (isToday ? " is-today" : "") + '" data-rt-day="' + esc(nr.id) + '" data-day-idx="' + dIdx + '" title="' + dl + '요일 ' + (on ? "완료 해제" : "완료 체크") + '">' + dl + "</button>";
      }).join("");
      var actionBtn = nr.bossGuideId
        ? '<button type="button" class="btn btn-sm btn-soft" data-home-guide-boss="' + esc(nr.bossGuideId) + '">실전 공략</button>'
        : '<button type="button" class="btn btn-sm btn-soft" data-home-guide-tab="' + esc(nr.guideTab || "newbie") + '">육성 가이드</button>';
      return (
        '<div class="rt-row is-newbie">' +
          '<div class="rt-row-main">' +
            '<div class="rt-row-top">' +
              '<span class="cycle-badge cycle-daily">뉴비 일일</span>' +
              '<strong class="rt-title">' + esc(nr.name) + "</strong>" +
            "</div>" +
            '<div class="rt-row-meta"><span class="rt-rev-chip is-mat">' + esc(nr.rewardTag) + "</span></div>" +
          "</div>" +
          '<div class="rt-row-right">' +
            '<div class="rt-day-wrap"><div class="rt-day-dots">' + dots + '</div><span class="rt-count-badge">' + doneCount + "/7일</span></div>" +
            actionBtn +
          "</div>" +
        "</div>"
      );
    }).join("");
    return (
      '<div class="rt-newbie-divider">' +
        '<div class="rt-newbie-head"><strong>뉴비 육성 · 내실 일일 루틴</strong><span class="muted-note">기존 주간 시드 한도 집계에는 영향을 주지 않습니다.</span></div>' +
        '<div class="rt-list">' + nbRows + "</div>" +
      "</div>"
    );
  }

  global.TWRoutine = {
    DAY_LABELS: DAY_LABELS,
    GENERAL_CAP_MAN: GENERAL_CAP_MAN,
    RUBICONA_CAP_MAN: RUBICONA_CAP_MAN,
    ROUTINE_META: ROUTINE_META,
    EXTENDED_ROUTINES: EXTENDED_ROUTINES,
    NEWBIE_ROUTINES: NEWBIE_ROUTINES,
    getMeta: getMeta,
    getActiveSpec: getActiveSpec,
    evaluateContentEntry: evaluateContentEntry,
    getContent: getContent,
    entryLabels: ENTRY_LABELS,
    verificationLabel: verificationLabel,
    summarizeRoutines: summarizeRoutines,
    renderTrackerHtml: renderTrackerHtml
  };
})(window);
