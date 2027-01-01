/* TalesWeaver DB - multi-character dashboard */
(function (global) {
  "use strict";

  var unsetGroup = "미지정(개별 계산)";
  var orders = [
    ["burning", "버닝 만료 임박"], ["undone", "미완료 숙제 많은 순"],
    ["seed", "잔여 주간 수익 순"], ["eta", "에타 순"]
  ];

  function esc(value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, function (ch) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch];
    });
  }

  function number(value) {
    return Number(value).toLocaleString("ko-KR");
  }

  function seed(value) {
    return (value / 10000).toFixed(2) + "억 시드";
  }

  function taskRows(pdata) {
    var checklist = global.TWHomeChecklist;
    return checklist.getAllTasks(pdata).filter(function (task) {
      return !pdata.hidden[task.id] && (task.group === "daily" || task.group === "weekly");
    }).map(function (task) {
      var max = task.maxCount || 1;
      var done = checklist.isTaskDone(task, pdata);
      return {
        id: task.id, name: task.name, cycle: task.group, done: done, max: max,
        count: done ? max : Math.max(0, Math.min(max, Number(pdata.counts[task.id]) || 0)),
        shared: task.accountShared === true && checklist.DEFAULT_TASKS.indexOf(task) >= 0
      };
    });
  }

  function materialSummary(profile, allocations) {
    var planner = global.TWItemPlanner;
    var catalog = global.TWItemCatalog;
    var result = { missing: 0, unknown: 0 };
    planner.requirements(profile, catalog).forEach(function (row) {
      var allocation = allocations.get(row.entry.id);
      var assessment = planner.assessment(row.entry, profile, row, null, allocation && allocation.assigned.get(profile.id));
      if (assessment.missing === null) result.unknown++;
      else if (assessment.missing > 0) result.missing++;
    });
    return result;
  }

  function remainingSeed(revenue) {
    var tracker = global.TWRoutine;
    var remaining = { general: 0, rubicona: 0 };
    revenue.rows.forEach(function (row) {
      if (!row.elig.isLit) return;
      var zone = row.meta.zone === "rubicona" ? "rubicona" : "general";
      remaining[zone] += (row.maxCount - row.doneCount) * row.meta.seedPerRunMan;
    });
    return Math.min(remaining.general, tracker.GENERAL_CAP_MAN - revenue.earnedGeneralMan) +
      Math.min(remaining.rubicona, tracker.RUBICONA_CAP_MAN - revenue.earnedRubiconaMan);
  }

  function validElsoAmount(value) {
    return typeof value === "number" && isFinite(value) && value >= 0 && value <= 10000000 && Math.floor(value) === value;
  }

  function buildModel(quests, questsMap, now) {
    var state = global.TWState.getState();
    var planner = global.TWItemPlanner;
    var checklist = global.TWHomeChecklist;
    var groups = Object.create(null);
    var model = { rows: [], groups: [], ungrouped: [], potentialSeed: 0, undone: { daily: 0, weekly: 0 } };
    state.profiles.forEach(function (profile) {
      var name = planner.profileItems(profile).group;
      var key = name ? "group:" + name : "profile:" + profile.id;
      var group = groups[key];
      if (!group) {
        group = groups[key] = {
          key: key, name: name, profile: profile, recordOwner: profile, tasks: Object.create(null),
          elsoChecked: false, elso: null, eta: -1,
          allocations: planner.allocate(state, global.TWItemCatalog, name)
        };
        model.groups.push(group);
      }

      var pdata = checklist.getProfileData(profile.id);
      var revenue = global.TWRoutine.summarizeRoutines(quests, questsMap, profile);
      var row = {
        profile: profile, group: group, tasks: taskRows(pdata), progress: checklist.computeProgress(pdata),
        eta: revenue.spec.etaLevel, earnedSeed: revenue.totalEarnedSeedMan, remainingSeed: remainingSeed(revenue),
        goal: global.TWAdvisorEngine.getHomeGoal(profile), burning: global.TWBurningExpiry.getDeadline(profile, now),
        materials: materialSummary(profile, group.allocations)
      };
      model.rows.push(row);
      if (!name) model.ungrouped.push(profile);
      model.potentialSeed += revenue.potentialSeedMan;
      if (Number(row.eta) > group.eta) {
        group.profile = profile;
        group.eta = Number(row.eta);
      }
      group.elsoChecked = group.elsoChecked || pdata.closing.elsoCap;
      var elso = pdata.closing.elsoProgress;
      if (elso && elso.scope === key && elso.week === pdata.weekKey &&
          validElsoAmount(elso.earned) && validElsoAmount(elso.cap) && elso.cap > 0 &&
          (!group.elso || elso.updated > group.elso.updated)) {
        group.elso = elso;
        group.recordOwner = profile;
      }
      row.tasks.forEach(function (task) {
        if (!task.shared) {
          if (!task.done) model.undone[task.cycle]++;
          return;
        }
        var previous = group.tasks[task.id];
        if (!previous || task.count > previous.count) group.tasks[task.id] = task;
      });
    });

    model.groups.forEach(function (group) {
      Object.keys(group.tasks).forEach(function (id) {
        var task = group.tasks[id];
        if (!task.done) model.undone[task.cycle]++;
      });
      group.elsoCap = global.TWCalcFarming.calcElso({ useProfileEta: true }, group.profile).finalWeeklyCap;
    });
    return model;
  }

  function pending(row, task) {
    return !task.done && (!task.shared || !row.group.tasks[task.id].done);
  }

  function shownRows(model, onlyUndone, sort) {
    return model.rows.map(function (row, index) {
      return { row: row, index: index, undone: row.tasks.filter(function (task) { return pending(row, task); }).length };
    }).filter(function (item) {
      return !onlyUndone || item.undone > 0;
    }).sort(function (a, b) {
      var left = a.row, right = b.row, difference;
      if (sort === "undone") difference = b.undone - a.undone;
      else if (sort === "seed") difference = right.remainingSeed - left.remainingSeed;
      else if (sort === "eta") difference = right.eta - left.eta;
      else {
        var leftDays = left.burning.days, rightDays = right.burning.days;
        difference = (leftDays == null || leftDays < 0 ? Infinity : leftDays) -
          (rightDays == null || rightDays < 0 ? Infinity : rightDays);
      }
      return difference || a.index - b.index;
    }).map(function (item) { return item.row; });
  }

  function groupHtml(group) {
    var limits = Object.keys(group.tasks).map(function (id) {
      var task = group.tasks[id];
      return esc(task.name) + " 잔여 " + number(task.max - task.count) + "회 (" + number(task.count) + "/" + number(task.max) + ")";
    });
    limits.push(group.elso
      ? "ELSO 잔여 " + number(Math.max(0, group.elso.cap - group.elso.earned)) +
        " (" + number(group.elso.earned) + "/" + number(group.elso.cap) + ")"
      : "ELSO 기본 상한 " + number(group.elsoCap) + " · 잔여량 미확인 · " +
        (group.elsoChecked ? "상한 확인 완료" : "상한 확인 전"));
    return "<li><b>" + esc(group.name || group.profile.name + " · " + unsetGroup) + "</b><ul>" +
      limits.map(function (limit) { return "<li>" + limit + "</li>"; }).join("") +
      '</ul><details data-mc-lane="' + esc("elso:" + group.key) + '"><summary>주간 ELSO 기록</summary>' +
      '<form class="mc-elso-form" data-mc-elso="' + esc(group.key) + '">' +
      '<label>이번 주 상한<input name="cap" type="number" min="1" max="10000000" required value="' +
      esc(group.elso ? group.elso.cap : group.elsoCap) + '"></label>' +
      '<label>이번 주 획득량<input name="earned" type="number" min="0" max="10000000" required value="' +
      esc(group.elso ? group.elso.earned : "") + '"></label><button class="btn btn-sm" type="submit">저장</button></form></details></li>';
  }

  function checklistHtml(row, cycle, onlyUndone) {
    var info = row.progress;
    var tasks = row.tasks.filter(function (task) {
      return task.cycle === cycle && (!onlyUndone || pending(row, task));
    });
    var key = row.profile.id + ":" + cycle;
    var label = cycle === "daily" ? "일일" : "주간";
    return '<details data-mc-lane="' + esc(key) + '"><summary aria-label="' +
      esc(row.profile.name + " " + label + " 숙제 " + info[cycle + "Done"] + "/" + info[cycle + "Total"]) + '">' +
      info[cycle + "Done"] + "/" + info[cycle + "Total"] + '</summary><div class="mc-checklist">' +
      (tasks.length ? tasks.map(function (task) {
        var hint = task.shared ? (pending(row, task) || task.done ? "공유" : "그룹 완료") : "";
        if (task.max > 1) hint = (hint ? hint + " · " : "") + task.count + "/" + task.max + "회";
        return '<label><input type="checkbox" data-mc-task="' + esc(task.id) + '"' +
          (task.done ? " checked" : "") + '><span>' + esc(task.name) + (hint ? '<small>' + esc(hint) + "</small>" : "") +
          "</span></label>";
      }).join("") : "<small>표시할 숙제가 없습니다.</small>") + "</div></details>";
  }

  function rowHtml(row, onlyUndone) {
    var profile = row.profile;
    var spec = global.TWCharRules.getSpecShortLabel(profile.job, profile.buildSpec, profile.attackStyle || profile.calcType);
    var crown = row.progress.crown;
    return '<tr data-mc-profile="' + esc(profile.id) + '"><th scope="row"><button type="button" class="link-btn" data-mc-open>' +
      esc(profile.name) + '</button><small>' + esc((profile.job || "미지정") + (spec ? " · " + spec : "")) +
      '</small><small>' + esc(row.group.name || unsetGroup) + "</small></th><td>" +
      checklistHtml(row, "daily", onlyUndone) + "</td><td>" + checklistHtml(row, "weekly", onlyUndone) + "</td><td>" +
      (crown.done ? "완료" : "진행 중") + " / " + number(crown.baseTotal) + "점" +
      (crown.extra ? "<small>별도 +" + number(crown.extra) + "점</small>" : "") + "</td><td>" +
      (row.eta == null ? "미확인" : "Lv." + number(row.eta)) + "</td><td>" + esc(seed(row.earnedSeed)) +
      "<small>잔여 " + esc(seed(row.remainingSeed)) + "</small></td><td>" +
      (row.goal ? esc(row.goal.name) + "<small>" + esc(row.goal.source) + "</small>" : "미설정") +
      '</td><td title="' + esc(row.burning.date) + '">' + esc(row.burning.label) + "</td><td>" +
      number(row.materials.missing) + "종" + (row.materials.unknown ? "<small>미확인 " + number(row.materials.unknown) + "종</small>" : "") +
      "</td></tr>";
  }

  function init(root, options) {
    var onlyUndone = false, sort = "burning", dayKey = "", weekKey = "";
    var model;

    function render(reuseModel) {
      var open = Object.create(null);
      var table = root.querySelector(".mc-table-wrap");
      var groups = root.querySelector(".mc-groups");
      var scrollLeft = table ? table.scrollLeft : 0;
      var scrollTop = groups ? groups.scrollTop : 0;
      Array.prototype.forEach.call(root.querySelectorAll("[data-mc-lane][open]"), function (el) {
        open[el.getAttribute("data-mc-lane")] = true;
      });
      if (!reuseModel || dayKey !== global.TWState.getKstDailyKey()) {
        var quests = options.getQuests();
        model = buildModel(quests.list, quests.map);
        dayKey = global.TWState.getKstDailyKey();
        weekKey = global.TWState.getKstWeeklyKey();
      }
      var visible = shownRows(model, onlyUndone, sort);
      root.innerHTML = '<header class="mc-header"><h2>다캐릭터 통합 관리</h2></header>' +
        (model.ungrouped.length ? '<section class="mc-ungrouped"><p>룬 창고 그룹을 지정하면 계정·명의 공유 항목을 함께 집계합니다.</p>' +
          model.ungrouped.map(function (profile) {
            return '<button type="button" class="btn btn-sm" data-mc-group="' + esc(profile.id) + '">' +
              esc(profile.name) + " 그룹 설정</button>";
          }).join("") + "</section>" : "") +
        '<div class="mc-kpis"><section><h3>예상 주간 수익 합계</h3><strong>' + esc(seed(model.potentialSeed)) +
        '</strong></section><section><h3>미완료 일일·주간 숙제</h3><strong>' + number(model.undone.daily + model.undone.weekly) +
        "개</strong><small>일일 " + number(model.undone.daily) + " · 주간 " + number(model.undone.weekly) +
        '</small></section><section><h3>계정 그룹별 공유·명의 제한</h3><ul class="mc-groups">' +
        model.groups.map(groupHtml).join("") + '</ul></section></div>' +
        '<div class="mc-controls"><label><input type="checkbox" data-mc-filter' + (onlyUndone ? " checked" : "") +
        '> 아직 안 한 숙제만 보기</label><label>성장 우선순위 <select class="select-input" data-mc-sort>' +
        orders.map(function (order) {
          return '<option value="' + esc(order[0]) + '"' + (sort === order[0] ? " selected" : "") + ">" + esc(order[1]) + "</option>";
        }).join("") + '</select></label></div>' +
        '<p class="mc-note">표의 완료/전체는 캐릭터 기록입니다. 공유 숙제는 그룹에서 완료하면 미완료 집계와 필터에 반영됩니다.</p>' +
        '<div class="mc-table-wrap" tabindex="0" role="region" aria-label="캐릭터별 진행 현황">' +
        '<table><thead><tr>' + ["캐릭터", "일일 숙제", "주간 숙제", "크라운", "에타 레벨", "획득 시드", "현재 목표", "버닝 만료", "부족 목표 재료"].map(function (heading) {
          return '<th scope="col">' + esc(heading) + "</th>";
        }).join("") + "</tr></thead><tbody>" + visible.map(function (row) {
          return rowHtml(row, onlyUndone);
        }).join("") + (visible.length ? "" : '<tr><td colspan="9">조건에 맞는 캐릭터가 없습니다.</td></tr>') + "</tbody></table></div>";
      Array.prototype.forEach.call(root.querySelectorAll("[data-mc-lane]"), function (el) {
        el.open = Boolean(open[el.getAttribute("data-mc-lane")]);
      });
      table = root.querySelector(".mc-table-wrap");
      groups = root.querySelector(".mc-groups");
      if (table) table.scrollLeft = scrollLeft;
      if (groups) groups.scrollTop = scrollTop;
    }

    root.addEventListener("change", function (event) {
      var target = event.target;
      var focusSelector;
      var laneKey, taskId, profileId;
      if (target.hasAttribute("data-mc-filter")) {
        onlyUndone = target.checked;
        focusSelector = "[data-mc-filter]";
      } else if (target.hasAttribute("data-mc-sort")) {
        sort = target.value;
        focusSelector = "[data-mc-sort]";
      } else if (target.hasAttribute("data-mc-task")) {
        profileId = target.closest("[data-mc-profile]").getAttribute("data-mc-profile");
        laneKey = target.closest("[data-mc-lane]").getAttribute("data-mc-lane");
        taskId = target.getAttribute("data-mc-task");
        var row = model.rows.filter(function (entry) { return entry.profile.id === profileId; })[0];
        if (!row || !row.tasks.some(function (task) { return task.id === taskId; })) return;
        global.TWHomeChecklist.setTaskDone(profileId, taskId, target.checked);
        focusSelector = "[data-mc-filter]";
      } else return;

      render(!taskId);
      var focus = root.querySelector(focusSelector);
      if (laneKey) {
        Array.prototype.forEach.call(root.querySelectorAll("[data-mc-lane]"), function (lane) {
          if (lane.getAttribute("data-mc-lane") !== laneKey) return;
          focus = lane.querySelector("summary");
          Array.prototype.forEach.call(lane.querySelectorAll("[data-mc-task]"), function (input) {
            if (input.getAttribute("data-mc-task") === taskId) focus = input;
          });
        });
      }
      if (focus) focus.focus({ preventScroll: true });
    });

    root.addEventListener("click", function (event) {
      var groupButton = event.target.closest("[data-mc-group]");
      if (groupButton) {
        options.onGroup(groupButton.getAttribute("data-mc-group"));
        return;
      }
      var row = event.target.closest("[data-mc-profile]");
      if (row && (event.target.closest("[data-mc-open]") || !event.target.closest("details, button, input, label"))) {
        options.onOpenProfile(row.getAttribute("data-mc-profile"));
      }
    });

    root.addEventListener("submit", function (event) {
      var form = event.target;
      var key = form.getAttribute("data-mc-elso");
      if (!key) return;
      event.preventDefault();
      var group = model.groups.filter(function (entry) { return entry.key === key; })[0];
      var cap = form.elements.cap.valueAsNumber, earned = form.elements.earned.valueAsNumber;
      if (!group || !validElsoAmount(cap) || !cap || !validElsoAmount(earned)) return;
      var profileId = group.recordOwner.id;
      var home = global.TWState.getHomeRoutine(profileId);
      if (home.weekKey !== weekKey) {
        render();
        return;
      }
      home.closing.elsoProgress = { scope: key, week: home.weekKey, cap: cap, earned: earned, updated: Date.now() };
      home.closing.elsoCap = true;
      global.TWState.saveHomeRoutine(profileId, home);
      render();
      Array.prototype.forEach.call(root.querySelectorAll("[data-mc-elso]"), function (element) {
        if (element.getAttribute("data-mc-elso") === key) element.elements.earned.focus({ preventScroll: true });
      });
    });

    return {
      render: render,
      refreshDay: function () {
        if (dayKey !== global.TWState.getKstDailyKey()) render();
      }
    };
  }

  global.TWMultiCharDashboard = { init: init, buildModel: buildModel, shownRows: shownRows };
})(window);
