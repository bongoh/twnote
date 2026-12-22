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
      minLevel: 310, minEta: 0, minRune: 0, minAcc: 0, minCrit: 0, soloOnly: false
    },
    mercurial: {
      trackType: "daily", weeklyMax: 7, zone: "general",
      seedPerRunMan: 7650, elsoPerRun: 30000, rewardTag: "시드 · 비스무트 · ELSO (주 5.35억)",
      minLevel: 310, minEta: 0, minRune: 0, minAcc: 1000, minCrit: 2000, soloOnly: false,
      bossGuideId: "core_master"
    },
    alecto: {
      trackType: "daily", weeklyMax: 7, zone: "rubicona",
      seedPerRunMan: 2500, elsoPerRun: 0, rewardTag: "하모닉 틴트 · +12 주문서",
      minLevel: 310, minEta: 0, minRune: 0, minAcc: 1200, minCrit: 2200, soloOnly: false
    },
    eta_system: {
      trackType: "daily", weeklyMax: 7, zone: "general",
      seedPerRunMan: 0, elsoPerRun: 0, rewardTag: "라피스 · 경험의 정수",
      minLevel: 310, minEta: 1, minRune: 0, minAcc: 0, minCrit: 0, soloOnly: false,
      bossGuideId: "lumina_corridor"
    },
    eclipse_boss: {
      trackType: "daily", weeklyMax: 7, zone: "general",
      seedPerRunMan: 22000, elsoPerRun: 15000, rewardTag: "매일 2억+ · 경험의 정수 · 코어",
      minLevel: 310, minEta: 1, minRune: 0, minAcc: 1650, minCrit: 3150, soloOnly: false,
      bossGuideId: "eclipse_6"
    },
    rune_agnes: {
      trackType: "weekly_count", weeklyMax: 7, zone: "general",
      seedPerRunMan: 0, elsoPerRun: 0, rewardTag: "룬 경험치(Lv.40) · 코어 상자",
      minLevel: 310, minEta: 0, minRune: 0, minAcc: 0, minCrit: 0, soloOnly: false
    },
    catacomb: {
      trackType: "weekly_count", weeklyMax: 5, zone: "general",
      seedPerRunMan: 1000, elsoPerRun: 0, rewardTag: "주 5천만 시드 · 금관장식 훈장",
      minLevel: 310, minEta: 0, minRune: 0, minAcc: 900, minCrit: 1800, soloOnly: false
    },
    praba_daily: {
      trackType: "weekly_count", weeklyMax: 7, zone: "general",
      seedPerRunMan: 0, elsoPerRun: 0, rewardTag: "백사자 훈장(환상초) · 연마류",
      minLevel: 310, minEta: 0, minRune: 0, minAcc: 0, minCrit: 0, soloOnly: false
    },
    abyss_treasure: {
      trackType: "weekly_count", weeklyMax: 21, zone: "general",
      seedPerRunMan: 4300, elsoPerRun: 5000, rewardTag: "시드 · 어비스 재료 · 코어",
      minLevel: 310, minEta: 0, minRune: 0, minAcc: 1300, minCrit: 2400, soloOnly: false,
      bossGuideId: "core_master"
    },
    shiokan_odin: {
      trackType: "weekly_count", weeklyMax: 7, zone: "general",
      seedPerRunMan: 3000, elsoPerRun: 50000, rewardTag: "경험의 정수 · 시간당 15만 ELSO",
      minLevel: 310, minEta: 5, minRune: 0, minAcc: 1850, minCrit: 3400, soloOnly: false,
      bossGuideId: "siokahn_odin"
    },
    apeteria_normal: {
      trackType: "weekly_count", weeklyMax: 7, zone: "general",
      seedPerRunMan: 15000, elsoPerRun: 20000, rewardTag: "세크리스 진입 재료 · 시드",
      minLevel: 310, minEta: 5, minRune: 0, minAcc: 2150, minCrit: 4000, soloOnly: false,
      bossGuideId: "apeteria_normal"
    },
    emotion_chamber: {
      trackType: "weekly_count", weeklyMax: 3, zone: "rubicona",
      seedPerRunMan: 8000, elsoPerRun: 0, rewardTag: "감정의 코어 조각 (주 15개)",
      minLevel: 310, minEta: 65, minRune: 0, minAcc: 2300, minCrit: 4300, soloOnly: true,
      bossGuideId: "emotion_chamber"
    }
  };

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

  function getActiveSpec(profile) {
    var p = profile || (global.TWState && global.TWState.getActiveProfile ? global.TWState.getActiveProfile() : null);
    if (p && p.build && p.build.presets && global.TWBuild && typeof global.TWBuild.evaluateBuild === "function") {
      var preset = p.build.presets[String(p.build.activePreset || 1)];
      if (preset) {
        var ev = global.TWBuild.evaluateBuild(preset);
        return {
          level: Number(preset.level) || 310,
          etaLevel: Number(preset.etaLevel) || 1,
          runeLevel: Number(preset.runeLevel) || 1,
          acc: Math.round(ev.totals.acc || 0),
          crit: Math.round(ev.totals.crit || 0),
          totalCoeff: Math.round(ev.totals.totalCoeff || 0)
        };
      }
    }
    return { level: 310, etaLevel: 1, runeLevel: 1, acc: 0, crit: 0, totalCoeff: 0 };
  }

  function getMeta(questId) {
    return ROUTINE_META[questId] || {
      trackType: "weekly_count", weeklyMax: 1, zone: "general",
      seedPerRunMan: 0, elsoPerRun: 0, rewardTag: "-",
      minLevel: 310, minEta: 0, minRune: 0, minAcc: 0, minCrit: 0, soloOnly: false
    };
  }

  function evaluateEligibility(meta, spec, allowCarry) {
    var entryMissing = [];
    if (meta.minLevel && spec.level < meta.minLevel) entryMissing.push("Lv." + meta.minLevel);
    if (meta.minEta && spec.etaLevel < meta.minEta) entryMissing.push("에타 Lv." + meta.minEta);
    if (meta.minRune && spec.runeLevel < meta.minRune) entryMissing.push("룬 Lv." + meta.minRune);

    if (entryMissing.length > 0) {
      return {
        status: "locked",
        isLit: false,
        badge: "입장 불가",
        reason: "필요: " + entryMissing.join(" · "),
        entryMissing: entryMissing,
        combatMissing: []
      };
    }

    var combatMissing = [];
    if (meta.minAcc && spec.acc < meta.minAcc) combatMissing.push("명중 -" + (meta.minAcc - spec.acc));
    if (meta.minCrit && spec.crit < meta.minCrit) combatMissing.push("크리 -" + (meta.minCrit - spec.crit));

    if (combatMissing.length === 0) {
      return {
        status: "ready",
        isLit: true,
        badge: "자력 가능",
        reason: meta.soloOnly ? "1인 전용 스펙 충족" : "입장·전투 컷 충족",
        entryMissing: [],
        combatMissing: []
      };
    }

    if (meta.soloOnly) {
      return {
        status: "solo_short",
        isLit: false,
        badge: "1인 전용 부족",
        reason: "클팟·쩔 불가 · " + combatMissing.join(" / "),
        entryMissing: [],
        combatMissing: combatMissing
      };
    }

    if (allowCarry) {
      return {
        status: "carry_ready",
        isLit: true,
        badge: "클팟·쩔 가능",
        reason: "입장 컷 충족 (" + combatMissing.join(" / ") + ")",
        entryMissing: [],
        combatMissing: combatMissing
      };
    }

    return {
      status: "carry_hint",
      isLit: false,
      badge: "전투 스펙 부족",
      reason: combatMissing.join(" / ") + " (클팟·쩔 시 가능)",
      entryMissing: [],
      combatMissing: combatMissing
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
    var readyCount = 0;
    var carryCount = 0;

    (questsDb || []).forEach(function (q) {
      if (!q || (q.cycleType !== "daily" && q.cycleType !== "weekly")) return;
      var meta = getMeta(q.id);
      var elig = evaluateEligibility(meta, spec, allowCarry);
      if (elig.isLit) {
        litCount++;
        if (elig.status === "ready") readyCount++;
        else if (elig.status === "carry_ready") carryCount++;
      }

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

      var prereqLocked = questsMap && global.TWState && global.TWState.getNodeState
        ? (global.TWState.getNodeState(q, questsMap, p) === "locked")
        : false;

      rows.push({
        quest: q,
        meta: meta,
        elig: elig,
        days: days,
        doneCount: doneCount,
        maxCount: maxCount,
        isDoneToday: meta.trackType === "daily" ? (days.indexOf(todayIdx) >= 0) : (doneCount >= maxCount),
        prereqLocked: prereqLocked,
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
      readyCount: readyCount,
      carryCount: carryCount,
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

  function renderTrackerHtml(questsDb, questsMap, profile) {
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
          if (e.status === "ready") rowCls += " is-lit-ready";
          else if (e.status === "carry_ready") rowCls += " is-lit-carry";
          else if (e.status === "locked" || e.status === "solo_short") rowCls += " is-dim";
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
                  '<span class="rt-light-dot is-' + esc(e.status) + '" aria-hidden="true"></span>' +
                  '<span class="cycle-badge cycle-' + esc(m.trackType === "daily" ? "daily" : "weekly") + '">' + (m.trackType === "daily" ? "일일" : "주간") + "</span>" +
                  '<strong class="rt-title">' + esc(q.name) + "</strong>" +
                  '<span class="rt-status-pill is-' + esc(e.status) + '">' + esc(e.badge) + "</span>" +
                "</div>" +
                '<div class="rt-row-meta">' +
                  '<span class="rt-reason">' + esc(e.reason) + (r.prereqLocked ? " · 선행 미체크" : "") + "</span>" +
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

    return (
      '<div class="rt-wrap">' +
        '<div class="rt-spec-bar">' +
          '<div class="rt-spec-info">' +
            '<strong>내 스펙 기준</strong>' +
            '<span>명중 <b>' + fmtNum(spec.acc) + "</b> · 크리 <b>" + fmtNum(spec.crit) + "</b> · 에타 <b>Lv." + spec.etaLevel + "</b> · 룬 <b>Lv." + spec.runeLevel + "</b></span>" +
            '<button type="button" class="btn btn-sm btn-soft" data-home-route="build-loadout">스펙 입력</button>' +
          "</div>" +
          '<div class="rt-spec-toggles">' +
            '<label class="rt-toggle-chip' + (opt.allowCarry ? " active" : "") + '"><input type="checkbox" data-rt-opt="allowCarry"' + (opt.allowCarry ? " checked" : "") + " /><span>클팟 · 쩔 예외 (명중컷 무시)</span></label>" +
            '<label class="rt-toggle-chip' + (opt.onlyPlayable ? " active" : "") + '"><input type="checkbox" data-rt-opt="onlyPlayable"' + (opt.onlyPlayable ? " checked" : "") + " /><span>갈 수 있는 숙제만 (" + sum.litCount + ")</span></label>" +
          "</div>" +
        "</div>" +

        '<div class="rt-revenue-box">' +
          '<div class="rt-rev-kpis">' +
            '<div><span>이번 주 획득 시드</span><strong>' + fmtEok(sum.totalEarnedSeedMan) + "</strong><small>가능 숙제 완주 시 약 " + fmtEok(sum.potentialSeedMan) + "</small></div>" +
            '<div><span>이번 주 획득 엘소</span><strong>' + fmtNum(sum.earnedElso) + "</strong><small>가능 숙제 완주 시 " + fmtNum(sum.potentialElso) + "</small></div>" +
            '<div><span>주간 누적 진행</span><strong>일퀘 ' + sum.dailyWeekDoneDays + "/" + sum.dailyWeekMaxDays + "일 · 주간 " + sum.weeklyTotalDoneRuns + "/" + sum.weeklyTotalMaxRuns + "회</strong><small>자력 " + sum.readyCount + " · 클팟/쩔 " + sum.carryCount + "</small></div>" +
          "</div>" +
          '<div class="rt-cap-bars">' +
            '<div class="rt-cap-item"><div><span>일반 지역 시드 한도</span><b>' + fmtEok(sum.earnedGeneralMan) + " / 66억</b></div><div class=\"rt-cap-track\"><div class=\"rt-cap-fill\" style=\"width:" + sum.genPct + '%"></div></div></div>' +
            '<div class="rt-cap-item"><div><span>루비코나 시드 한도</span><b>' + fmtEok(sum.earnedRubiconaMan) + " / 28억</b></div><div class=\"rt-cap-track\"><div class=\"rt-cap-fill is-rubi\" style=\"width:" + sum.rubiPct + '%"></div></div></div>' +
          "</div>" +
        "</div>" +

        '<div class="rt-filter-row">' +
          '<div class="rt-cycle-tabs">' +
            '<button type="button" class="btn btn-sm ' + (opt.cycleFilter === "all" ? "btn-primary" : "") + '" data-rt-cycle="all">전체</button>' +
            '<button type="button" class="btn btn-sm ' + (opt.cycleFilter === "daily" ? "btn-primary" : "") + '" data-rt-cycle="daily">일일 7일 누적</button>' +
            '<button type="button" class="btn btn-sm ' + (opt.cycleFilter === "weekly" ? "btn-primary" : "") + '" data-rt-cycle="weekly">주간 횟수제</button>' +
          "</div>" +
          '<div class="rt-legend">' +
            '<span><i class="rt-light-dot is-ready"></i>자력 가능</span>' +
            '<span><i class="rt-light-dot is-carry_ready"></i>클팟·쩔</span>' +
            '<span><i class="rt-light-dot is-solo_short"></i>1인 부족</span>' +
          "</div>" +
        "</div>" +

        '<div class="rt-list">' + rowsHtml + "</div>" +
      "</div>"
    );
  }

  global.TWRoutine = {
    DAY_LABELS: DAY_LABELS,
    GENERAL_CAP_MAN: GENERAL_CAP_MAN,
    RUBICONA_CAP_MAN: RUBICONA_CAP_MAN,
    ROUTINE_META: ROUTINE_META,
    getMeta: getMeta,
    getActiveSpec: getActiveSpec,
    evaluateEligibility: evaluateEligibility,
    summarizeRoutines: summarizeRoutines,
    renderTrackerHtml: renderTrackerHtml
  };
})(window);
