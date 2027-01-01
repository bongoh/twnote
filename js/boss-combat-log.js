/* Phase 4: One combat log editor shared by the build and boss guide. */
(function (global) {
  "use strict";

  function esc(value) { return global.TWBuildCtx.engine.esc(value); }

  function parseDuration(input) {
    var match = /^(\d{1,5})(?::([0-5]\d))?$/.exec(String(input).trim());
    if (!match) return null;
    var seconds = match[2] === undefined ? Number(match[1]) : Number(match[1]) * 60 + Number(match[2]);
    return seconds > 0 && seconds <= 86400 ? seconds : null;
  }

  function rows(logs) {
    var chronological = logs.map(function (log, i) { return { log: log, index: i, delta: null }; });
    chronological.sort(function (a, b) { return a.log.date.localeCompare(b.log.date) || a.index - b.index; });
    var previous = Object.create(null);
    chronological.forEach(function (row) {
      var log = row.log;
      if (!log.cleared) return;
      if (previous[log.bossId] !== undefined) row.delta = log.durationSec - previous[log.bossId];
      previous[log.bossId] = log.durationSec;
    });
    return chronological.reverse();
  }

  function deltaLabel(delta) {
    if (delta === null) return "";
    if (delta === 0) return "직전 클리어와 동일";
    return delta < 0 ? delta + "초 단축" : "+" + delta + "초 증가";
  }

  function durationLabel(seconds) {
    return Math.floor(seconds / 60) + ":" + ("0" + seconds % 60).slice(-2);
  }

  function currentSpec() {
    var build = global.TWState.getActiveProfile().build;
    var engine = global.TWBuildCtx.engine;
    var preset = engine.clone(build.presets[String(build.activePreset)]);
    var totals = engine.evaluateBuild(preset).totals;
    return { acc: totals.acc, crit: totals.crit, totalCoeff: totals.totalCoeff, etaLevel: preset.etaLevel };
  }

  function button(boss, detailed) {
    if (!boss || (boss.entityType && boss.entityType !== "boss")) return "";
    return '<button type="button" class="btn btn-sm btn-soft" data-combat-boss="' + esc(boss.id) +
      '" data-combat-name="' + esc(boss.name) + '">' + (detailed ? esc(boss.name) + " 기록" : "실전 전투 기록") + '</button>';
  }

  function guideButtons(guide) {
    var matches = global.TWState.getCombatBosses().filter(function (boss) {
      return boss.id === guide.id || boss.bossGuideId === guide.id;
    });
    if (!matches.length) return button(guide);
    return matches.map(function (boss) { return button(boss, matches.length > 1); }).join("");
  }

  function open(bossId, bossName) {
    var state = global.TWState;
    if (!state.isCombatBossId(bossId)) return;
    var profile = state.getActiveProfile();
    var doc = global.document;
    var dialog = doc.createElement("dialog");
    var editing = null;
    dialog.className = "tw-phase4-dialog";
    dialog.setAttribute("aria-labelledby", "tw-combat-title");
    dialog.innerHTML = '<div class="tw-phase4-heading"><h2 id="tw-combat-title">' + esc(bossName) + ' · 실전 전투 기록</h2>' +
      '<button type="button" class="btn btn-sm" data-combat-action="close">닫기</button></div>' +
      '<form><div class="tw-phase4-fields">' +
      '<label>날짜 (KST)<input type="date" name="date" required></label>' +
      '<label>결과<select name="result"><option value="clear">성공</option><option value="fail">실패</option></select></label>' +
      '<label>소요 시간 (초 또는 분:초)<input type="text" name="duration" placeholder="예) 4:18" maxlength="8" required></label>' +
      '<label>인원<select name="party"><option value="solo">솔로</option><option value="party">파티</option></select></label>' +
      '</div><label>한 줄 메모<input type="text" name="memo" maxlength="120"></label>' +
      '<div class="tw-phase4-actions"><button type="submit" class="btn btn-primary">기록 저장</button>' +
      '<button type="button" class="btn" data-combat-action="cancel" hidden>수정 취소</button></div></form>' +
      '<p role="status"></p><h3>최근 기록</h3><div data-combat-list></div>';
    var form = dialog.querySelector("form");
    var status = dialog.querySelector("[role=status]");
    var list = dialog.querySelector("[data-combat-list]");
    var cancel = dialog.querySelector('[data-combat-action="cancel"]');

    function field(name) { return form.elements.namedItem(name); }

    function renderList() {
      var recent = rows(state.getBossCombatLogs(bossId));
      list.innerHTML = recent.length ? '<ul class="tw-combat-list">' + recent.map(function (row) {
        var log = row.log;
        var spec = log.specSnapshot;
        var fmt = global.TWBuildCtx.engine.fmtNum;
        var change = deltaLabel(row.delta);
        return '<li class="tw-phase4-card"><strong>' + esc(log.date + " · " + (log.cleared ? "성공" : "실패") + " · " +
          (log.partyType === "solo" ? "솔로" : "파티") + " · " + durationLabel(log.durationSec)) + '</strong>' +
          (change ? ' <span class="tw-combat-change">' + esc(change) + '</span>' : '') +
          '<p>' + esc("명중 " + fmt(spec.acc) + " · 크리 " + fmt(spec.crit) + " · 총 계수 " + fmt(spec.totalCoeff) + " · 에타 " + spec.etaLevel) + '</p>' +
          (log.memo ? '<p>' + esc(log.memo) + '</p>' : '') +
          '<div class="tw-phase4-actions"><button type="button" class="btn btn-sm" data-combat-action="edit" data-log-id="' + esc(log.id) +
          '">수정</button><button type="button" class="btn btn-sm" data-combat-action="delete" data-log-id="' + esc(log.id) + '">삭제</button></div></li>';
      }).join("") + '</ul>' : '<p>아직 전투 기록이 없습니다.</p>';
    }

    function reset() {
      editing = null;
      form.reset();
      cancel.hidden = true;
      field("date").value = state.getKstDailyKey(new Date());
    }

    function sameProfile() {
      if (state.getActiveProfile() === profile) return true;
      status.textContent = "캐릭터가 바뀌었습니다. 전투 기록 창을 다시 열어 주세요.";
      return false;
    }

    form.addEventListener("submit", function (event) {
      event.preventDefault();
      if (!sameProfile()) return;
      var duration = parseDuration(field("duration").value);
      if (duration === null) {
        status.textContent = "소요 시간을 1~86400초 또는 분:초 형식으로 입력해 주세요.";
        field("duration").focus();
        return;
      }
      var saved = state.saveBossCombatLog({
        bossId: bossId,
        date: field("date").value,
        cleared: field("result").value === "clear",
        durationSec: duration,
        partyType: field("party").value,
        specSnapshot: editing ? editing.specSnapshot : currentSpec(),
        memo: field("memo").value
      }, editing ? editing.id : undefined);
      if (!saved) {
        status.textContent = "날짜와 입력값을 확인해 주세요.";
        return;
      }
      status.textContent = editing ? "기록을 수정했습니다." : "전투 기록을 저장했습니다.";
      reset();
      renderList();
    });

    dialog.addEventListener("click", function (event) {
      var control = event.target.closest("[data-combat-action]");
      if (!control) return;
      var action = control.getAttribute("data-combat-action");
      if (action === "close") { dialog.close(); return; }
      if (!sameProfile()) return;
      if (action === "cancel") { reset(); status.textContent = ""; return; }
      var id = control.getAttribute("data-log-id");
      var log = state.getBossCombatLogs(bossId).filter(function (entry) { return entry.id === id; })[0];
      if (!log) return;
      if (action === "edit") {
        editing = log;
        field("date").value = log.date;
        field("result").value = log.cleared ? "clear" : "fail";
        field("duration").value = durationLabel(log.durationSec);
        field("party").value = log.partyType;
        field("memo").value = log.memo;
        cancel.hidden = false;
        status.textContent = "기록 수정 중";
        field("date").focus();
      } else if (action === "delete" && global.confirm("이 전투 기록을 삭제할까요?")) {
        state.deleteBossCombatLog(id);
        if (editing && editing.id === id) reset();
        renderList();
        status.textContent = "기록을 삭제했습니다.";
      }
    });

    dialog.addEventListener("close", function () { doc.body.removeChild(dialog); });
    doc.body.appendChild(dialog);
    reset();
    renderList();
    dialog.showModal();
  }

  function init() {
    global.document.addEventListener("click", function (event) {
      var control = event.target.closest("[data-combat-boss]");
      if (control) open(control.getAttribute("data-combat-boss"), control.getAttribute("data-combat-name"));
    });
  }

  global.TWBossCombatLog = {
    init: init, button: button, guideButtons: guideButtons, parseDuration: parseDuration,
    rows: rows, deltaLabel: deltaLabel, currentSpec: currentSpec
  };
})(window);
