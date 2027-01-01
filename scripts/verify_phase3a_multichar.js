"use strict";

var fixture = require("./item-test-fixture");
var fs = require("node:fs");
var vm = require("node:vm");
var path = require("node:path");
var assert = fixture.assert;
var win = fixture.win;
var state = fixture.state;
var data = fixture.data;
var catalog = fixture.catalog;
var planner = fixture.planner;

win.Date = Date;
win.document.readyState = "loading";
win.document.addEventListener = function () {};
[
  "data/advisor-targets.data.js", "data/calc-farming.data.js",
  "js/routine-tracker.js", "js/routine-checklist.js", "js/advisor-engine.js",
  "js/calc-farming.js", "js/burning-expiry.js", "js/nav.js", "js/multi-char-dashboard.js"
].forEach(function (file) {
  vm.runInContext(fs.readFileSync(path.resolve(__dirname, "..", file), "utf8"), win, { filename: file });
});
var checklist = win.TWHomeChecklist;
var dashboard = win.TWMultiCharDashboard;
var quests = data.quests;
var map = new Map(quests.map(function (quest) { return [quest.id, quest]; }));
var now = new Date("2026-12-30T15:01:00Z");
var profiles = [state.getActiveProfile()];
var materials = catalog.find("융합된 기운");
win.TWBuild = {
  evaluateBuild: function () { return { totals: { totalCoeff: 9000 } }; }
};

profiles.push(state.addProfile("부캐 <테스트>", "아나이스"));
profiles.push(state.addProfile("다른 계정", "아나이스"));
profiles.push(state.addProfile("그룹 미지정", "아나이스"));

profiles.forEach(function (profile, i) {
  profile.name = ["본캐", "부캐 <테스트>", "다른 계정", "그룹 미지정"][i];
  state.setActiveProfile(profile.id);
  var preset = profile.build.presets[profile.build.activePreset];
  preset.level = 310;
  preset.etaLevel = [1, 41, 8, 0][i];
  profile.quickSpec = { useOverride: true, acc: 3500, crit: 5000 };
  var date = ["2027-01-03", "2027-01-01", "2026-12-29", ""][i];
  state.saveBurningExpiry({ date: date });
  var plan = {
    group: ["룬 A", "룬 A", "룬 B", ""][i],
    inventory: {}, allocations: {}
  };
  if (i !== 3) {
    plan.innerGoal = planner.innerSnapshot({ labels: ["테스트 목표"], materials: [{ name: materials.name, quantity: 1 }] }, catalog);
    plan.inventory[materials.id] = { bag: i === 2 ? 1 : 0 };
    plan.allocations[materials.id] = i < 2 ? 1 : 0;
  }
  profile.itemPlan = planner.normalize(plan);
  var home = checklist.getProfileData(profile.id);
  home.crown = { content: [30000, 15000, 5000, 0][i], item: i ? 0 : 10000, exp: i ? 0 : 10000, apeteriaHard: !i };
  home.closing.elsoCap = i === 1;
  assert.equal(state.saveHomeRoutine(profile.id, home), true);
});
state.getState().itemShared = { "룬 A": {} };
state.getState().itemShared["룬 A"][materials.id] = 1;
state.setActiveProfile(profiles[0].id);
profiles[1].plan.homeTargetId = "lost_island_p1_lokagos";
profiles[1].completedIds.push("catacomb_entry");

function model() { return dashboard.buildModel(quests, map, now); }
var current = model();
assert.equal(current.rows.length, 4);
assert.deepEqual(Array.from(current.rows, function (row) { return row.eta; }), [1, 41, 8, 0]);
assert.deepEqual(Array.from(current.rows, function (row) { return row.burning.label; }), ["D-3", "D-1", "만료 · D+2", "만료일 미설정"]);
assert.deepEqual(Array.from(current.rows, function (row) { return row.progress.crown.baseTotal; }), [50000, 15000, 5000, 0]);
assert.equal(current.rows[0].progress.crown.done, true);
assert.equal(current.rows[0].progress.crown.extra, 3500);
assert.equal(current.rows[1].goal.source, "고정 목표");
assert.equal(current.rows[0].goal.source, "자동 목표");
assert.deepEqual(Array.from(current.rows, function (row) { return row.materials.missing; }), [0, 1, 0, 0]);
assert.deepEqual(Array.from(dashboard.shownRows(current, false, "burning"), function (row) { return row.eta; }), [41, 1, 8, 0]);
assert.deepEqual(Array.from(dashboard.shownRows(current, false, "eta"), function (row) { return row.eta; }), [41, 8, 1, 0]);
current.rows.forEach(function (row) {
  var home = checklist.getProfileData(row.profile.id);
  assert.equal(row.progress.dailyTotal, checklist.computeProgress(home).dailyTotal);
  assert.equal(row.progress.weeklyTotal, checklist.computeProgress(home).weeklyTotal);
});
var expectedSeed = profiles.reduce(function (sum, profile) {
  return sum + win.TWRoutine.summarizeRoutines(quests, map, profile).potentialSeedMan;
}, 0);
assert.equal(current.potentialSeed, expectedSeed);
assert.ok(expectedSeed > 0);
assert.equal(dashboard.shownRows(current, false, "seed")[0].profile.id, profiles[1].id);
console.log("PASS 1 · 4캐릭터 홈 진행·크라운·에타·시드·목표·버닝·룬 배분 재료");

assert.equal(current.groups.length, 3);
assert.equal(current.ungrouped[0].id, profiles[3].id);
assert.equal(current.rows[0].group, current.rows[1].group);
assert.equal(current.groups[0].elsoChecked, true);
assert.equal(current.groups[0].elsoCap, win.TWCalcFarming.calcElso({ useProfileEta: true }, profiles[1]).finalWeeklyCap);
var undone = { daily: current.undone.daily, weekly: current.undone.weekly };
assert.equal(undone.daily, current.rows.reduce(function (sum, row) { return sum + row.progress.dailyTotal; }, 0) - 1);
assert.equal(undone.weekly, current.rows.reduce(function (sum, row) { return sum + row.progress.weeklyTotal; }, 0) - 1);
profiles.slice(0, 2).forEach(function (profile) {
  assert.equal(checklist.setTaskDone(profile.id, "d_mining", true), true);
  assert.equal(checklist.setTaskDone(profile.id, "w_lumina", true), true);
});
assert.equal(checklist.setTaskDone(profiles[0].id, "w_lumina", false), true);
current = model();
assert.equal(current.undone.daily, undone.daily - 1);
assert.equal(current.undone.weekly, undone.weekly - 1);
assert.equal(current.groups[0].tasks.d_mining.count, 1);
assert.equal(current.groups[0].tasks.w_lumina.count, 1);
assert.equal(current.groups[1].tasks.w_lumina.count, 0);
assert.equal(current.rows[0].progress.weeklyDone, 0);
console.log("PASS 2 · 명의·룬 계정 제한 중복 제거, ELSO 그룹별 확인");

var events = {};
var root = {
  innerHTML: "",
  addEventListener: function (name, fn) { events[name] = fn; },
  querySelectorAll: function () { return []; },
  querySelector: function () { return null; }
};
var opened, groupOpened;
var controller = dashboard.init(root, {
  getQuests: function () { return { list: quests, map: map }; },
  onOpenProfile: function (id) { opened = id; },
  onGroup: function (id) { groupOpened = id; }
});
controller.render();
assert.ok(root.innerHTML.includes("부캐 &lt;테스트&gt;"));
assert.ok(root.innerHTML.includes("미지정(개별 계산)"));
assert.equal(win.TWNav.getRouteLabel("build-multi-char"), "다캐릭터 통합 관리");
var elsoForm = {
  getAttribute: function () { return "group:룬 A"; },
  elements: { cap: { valueAsNumber: 550000 }, earned: { valueAsNumber: 125000 } }
};
events.submit({ target: elsoForm, preventDefault: function () {} });
assert.match(root.innerHTML, /ELSO 잔여 425,000 \(125,000\/550,000\)/);
assert.equal((root.innerHTML.match(/ELSO 잔여 425,000/g) || []).length, 1);
assert.equal(model().groups[1].elso, null);

function element(attrs, ancestors) {
  return {
    checked: false,
    getAttribute: function (key) { return attrs[key]; },
    hasAttribute: function (key) { return Object.prototype.hasOwnProperty.call(attrs, key); },
    closest: function (selector) { return ancestors && ancestors[selector]; }
  };
}
function toggleTask(id, checked) {
  var target = element({ "data-mc-task": id }, {
    "[data-mc-profile]": element({ "data-mc-profile": profiles[1].id }),
    "[data-mc-lane]": element({ "data-mc-lane": profiles[1].id + ":weekly" })
  });
  target.checked = checked;
  events.change({ target: target });
}
function rowMarkup(profile) {
  return root.innerHTML.split('<tr data-mc-profile="' + profile.id + '">')[1].split("</tr>")[0];
}
assert.equal(model().rows[1].earnedSeed, 0);
toggleTask("w_siokahn_odin", true);
assert.equal(state.getActiveProfile().id, profiles[0].id);
assert.equal(checklist.getProfileData(profiles[0].id).done.w_siokahn_odin, false);
assert.equal(checklist.getProfileData(profiles[1].id).done.w_siokahn_odin, true);
assert.equal(model().rows[1].earnedSeed, 21000);
assert.equal(model().rows[0].earnedSeed, 0);
assert.equal(win.TWRoutine.summarizeRoutines(quests, map, profiles[1]).totalEarnedSeedMan, 21000);
assert.match(rowMarkup(profiles[1]), /data-mc-task="w_siokahn_odin" checked/);
state.setActiveProfile(profiles[1].id);
assert.equal(checklist.getActiveSummary().prog.weeklyDone, model().rows[1].progress.weeklyDone);
state.setActiveProfile(profiles[0].id);
var filter = element({ "data-mc-filter": "" });
filter.checked = true;
events.change({ target: filter });
assert.doesNotMatch(rowMarkup(profiles[1]), /data-mc-task="w_siokahn_odin"/);
assert.doesNotMatch(root.innerHTML, /data-mc-task="w_siokahn_odin" checked/);
assert.doesNotMatch(rowMarkup(profiles[1]), /data-mc-task="w_lumina"/);
filter.checked = false;
events.change({ target: filter });
toggleTask("w_siokahn_odin", false);
assert.equal(checklist.getProfileData(profiles[1].id).done.w_siokahn_odin, false);
assert.equal(model().rows[1].earnedSeed, 0);
assert.equal(win.TWRoutine.summarizeRoutines(quests, map, profiles[1]).totalEarnedSeedMan, 0);

events.click({ target: element({}, {
  "[data-mc-profile]": element({ "data-mc-profile": profiles[1].id }), "[data-mc-open]": true
}) });
assert.equal(opened, profiles[1].id);
events.click({ target: element({}, {
  "[data-mc-group]": element({ "data-mc-group": profiles[3].id })
}) });
assert.equal(groupOpened, profiles[3].id);
state.load(quests);
assert.equal(checklist.getProfileData(profiles[1].id).done.w_siokahn_odin, false);
assert.equal(checklist.getProfileData(profiles[1].id).done.w_lumina, true);
assert.equal(model().groups[0].elso.earned, 125000);
var completed = profiles[3].id;
var allTasks = checklist.getAllTasks(checklist.getProfileData(completed));
allTasks.filter(function (task) { return task.group === "daily" || task.group === "weekly"; }).forEach(function (task) {
  checklist.setTaskDone(completed, task.id, true);
});
assert.equal(dashboard.shownRows(model(), true, "undone").some(function (row) { return row.profile.id === completed; }), false);
state.checkAutoReset(quests, new Date(Date.now() + 7 * 86400000));
assert.equal(state.getProfiles()[0].homeRoutine.closing.elsoProgress, undefined);
assert.equal(state.getProfiles()[1].dailyDoneIds.indexOf("architect_mine"), -1);
assert.equal(state.getProfiles()[1].weeklyDoneIds.indexOf("lumina_corridor"), -1);
console.log("PASS 3 · 대시보드 부캐 체크·해제, 홈·수익 SSOT 일치, 미완료 필터·라우팅");
