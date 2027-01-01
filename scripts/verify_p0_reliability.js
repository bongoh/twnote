"use strict";

var assert = require("node:assert/strict");
var fs = require("node:fs");
var path = require("node:path");
var vm = require("node:vm");

function runtime(initialTime, seed) {
  var now = Date.parse(initialTime);
  var values = Object.assign({}, seed);
  function Clock() {
    var args = arguments.length ? Array.prototype.slice.call(arguments) : [now];
    var Constructor = Function.prototype.bind.apply(Date, [null].concat(args));
    return new Constructor();
  }
  Clock.prototype = Date.prototype;
  Clock.now = function () { return now; };
  Clock.UTC = Date.UTC;
  var win = {
    Date: Clock,
    document: { readyState: "loading", addEventListener: function () {}, getElementById: function () { return null; } },
    localStorage: {
      getItem: function (key) { return values[key] || null; },
      setItem: function (key, value) { values[key] = value; }
    }
  };
  win.window = win;
  vm.createContext(win);
  ["data/quests.data.js", "data/monsters.data.js", "data/advisor-targets.data.js", "data/guide-data.data.js",
    "js/char-rules.js", "js/state.js", "js/routine-tracker.js", "js/routine-checklist.js",
    "js/my-build-engine.js", "js/advisor-engine.js"].forEach(function (file) {
    vm.runInContext(fs.readFileSync(path.join(__dirname, "..", file), "utf8"), win, { filename: file });
  });
  var data = win.TW_FALLBACK_DATA;
  win.TWState.load(data.quests);
  return {
    win: win, state: win.TWState, routines: win.TWRoutine, home: win.TWHomeChecklist,
    data: data, entries: new Map(data.quests.map(function (q) { return [q.id, q]; })),
    setTime: function (value) { now = Date.parse(value); }
  };
}

function bindHome(env) {
  var handlers = {};
  env.home.bindContainer({
    dataset: {}, querySelectorAll: function () { return []; },
    querySelector: function () { return null; },
    addEventListener: function (event, handler) { handlers[event] = handler; }
  }, function () {});
  return handlers;
}

function chooseTask(handlers, id, checked) {
  handlers.change({ target: { dataset: { hwToggle: id }, checked: checked } });
}

function trackerRow(env, id) {
  return env.routines.summarizeRoutines(env.data.quests, env.entries).rows.filter(function (row) {
    return row.quest.id === id;
  })[0];
}

// 2026-12-27 23:59 KST, just before the weekly boundary.
var at = "2026-12-27T14:59:00Z";
var env = runtime(at);
var profile = env.state.getActiveProfile();
var preset = profile.build.presets[String(profile.build.activePreset)];
preset.calcType = "MR";
preset.level = 310;
preset.etaLevel = 0;
preset.runeLevel = 40;
profile.job = "아나이스";
profile.attackStyle = "MR";
profile.buildSpec = "보호";
profile.quickSpec = { useOverride: true, acc: 1063, crit: 1687 };

var tracker = env.routines;
var summary = tracker.summarizeRoutines(env.data.quests, env.entries, profile);
assert.equal(summary.spec.acc, 1063);
assert.equal(summary.spec.crit, 1687);
assert.equal(summary.spec.runeLevel, 40);
assert.equal(summary.readyCount, 0);
assert.equal(summary.litCount, 0);
assert.equal(summary.statusCounts.prereq_needed + summary.statusCounts.entry_blocked +
  summary.statusCounts.data_missing, summary.rows.length);
assert.ok(summary.statusCounts.prereq_needed >= 11);
summary.rows.filter(function (row) { return row.elig.missingQuests.length > 0; }).forEach(function (row) {
  assert.equal(row.elig.isLit, false, row.quest.id);
});
var sample = { verification: { entry: "official" }, entryReqs: { minLevel: 310, reqQuests: ["unlock"] },
  cuts: { accMin: 1050, critMin: 1700 } };
var sampleProfile = { completedIds: ["unlock"] };
assert.equal(tracker.evaluateContentEntry(sample, sampleProfile, { level: 310, acc: 1063, crit: 1700 }).status, "solo_ready");
assert.equal(tracker.evaluateContentEntry(sample, sampleProfile, summary.spec).status, "party_recommended");
assert.equal(tracker.evaluateContentEntry(sample, profile, summary.spec).status, "prereq_needed");
assert.equal(tracker.evaluateContentEntry(sample, sampleProfile, { level: 309 }).status, "entry_blocked");
assert.equal(tracker.evaluateContentEntry({}, profile, {}).status, "data_missing");
var emotion = env.data.monsters.monsters.find(function (m) { return m.id === "emotion_chamber"; });
var hud = env.win.TWBuildCtx.engine.evaluateMonsterChecks({ totals: { acc: 1063, crit: 1687 } }, preset, emotion);
assert.equal(hud.entry.eligibility.status, trackerRow(env, "emotion_chamber").elig.status);
console.log("PASS 1 — Anais " + JSON.stringify(summary.statusCounts) + "; all five statuses exercised");

var handlers = bindHome(env);
chooseTask(handlers, "w_emotion_chamber", true);
assert.equal(env.home.getActiveSummary().pdata.counts.w_emotion_chamber, 3);
assert.equal(trackerRow(env, "emotion_chamber").doneCount, 3);
assert.match(tracker.renderTrackerHtml(env.data.quests, env.entries, profile), /rt-step-val">3 \/ 3/);
env.state.adjustRoutineWeeklyCount(env.entries.get("emotion_chamber"), -1, 3);
assert.equal(env.home.getActiveSummary().pdata.counts.w_emotion_chamber, 2);
chooseTask(handlers, "w_emotion_chamber", true);
assert.equal(env.state.toggleComplete(env.entries.get("emotion_chamber")), false);
assert.equal(env.home.getActiveSummary().pdata.counts.w_emotion_chamber, 0);
assert.equal(env.state.toggleComplete(env.entries.get("emotion_chamber")), true);
assert.equal(env.home.getActiveSummary().pdata.counts.w_emotion_chamber, 3);
console.log("PASS 2 — home ↔ tracker 3/3, reverse change 2/3");

handlers.input({ target: { dataset: { hwCrownNum: "content" }, value: "30000", closest: function () { return null; } } });
var backup = JSON.parse(JSON.stringify(env.state.exportBackup()));
var restored = runtime(at);
restored.state.importBackup(backup);
assert.equal(restored.home.getActiveSummary().prog.crown.baseTotal, 30000);
assert.equal(trackerRow(restored, "emotion_chamber").doneCount, 3);
var legacy = { version: 1, profiles: {} };
legacy.profiles[profile.id] = {
  dayKey: "2026-12-27", weekKey: "2026-W52", counts: { w_emotion_chamber: 2 },
  hidden: { w_lumina: true }, difficulties: { w_shinjo: "hard" },
  customTasks: [{ id: "custom_daily", name: "개인 숙제", group: "daily" }], done: { custom_daily: true },
  crown: { content: 15000 }, closing: { essenceBuff: true }
};
var legacyBackup = JSON.parse(JSON.stringify(backup));
delete legacyBackup.profiles[0].homeRoutine;
var seeded = {};
seeded[env.state.STORAGE_KEY] = JSON.stringify(legacyBackup);
seeded.tw_db_home_checklist_v1 = JSON.stringify(legacy);
var migrated = runtime(at, seeded);
var migratedHome = migrated.home.getActiveSummary().pdata;
assert.equal(migratedHome.counts.w_emotion_chamber, 3);
assert.equal(migratedHome.crown.content, 15000);
assert.equal(migratedHome.hidden.w_lumina, true);
assert.equal(migratedHome.difficulties.w_shinjo, "hard");
assert.equal(migratedHome.done.custom_daily, true);
assert.equal(migratedHome.closing.essenceBuff, true);
console.log("PASS 3 — 30,000 crown backup and legacy data merge");

chooseTask(handlers, "d_excavation", true);
env.setTime("2026-12-27T15:00:00Z");
chooseTask(handlers, "w_army_train", true);
var fresh = env.home.getActiveSummary();
assert.equal(fresh.pdata.counts.w_emotion_chamber, 0);
assert.equal(fresh.pdata.counts.w_army_train, 7);
assert.equal(fresh.pdata.done.d_excavation, false);
assert.equal(fresh.prog.crown.baseTotal, 0);
assert.equal(trackerRow(env, "emotion_chamber").doneCount, 0);
assert.equal(trackerRow(env, "army_training").doneCount, 7);
chooseTask(handlers, "d_excavation", true);
env.setTime("2026-12-28T15:00:00Z");
assert.equal(env.home.getActiveSummary().pdata.done.d_excavation, false);
assert.equal(trackerRow(env, "excavation").doneCount, 1);
assert.equal(trackerRow(env, "army_training").doneCount, 7);
console.log("PASS 4 — KST Monday write and next-day read automatically reset the appropriate cycle");

preset.etaLevel = 41;
preset.inner.coreSum = 0;
["30분", "1시간", "2시간"].forEach(function (duration) {
  var rec = env.win.TWAdvisorEngine.recommendTimeRoutine(duration + " 숙제 추천", profile);
  assert.equal(rec.tiers.length, 1);
  assert.equal(rec.etaLv, 41);
  assert.ok(rec.tiers[0].items.every(function (item) { return item.indexOf("감정 격리실") < 0; }));
  if (duration === "2시간") {
    var rejected = rec.tiers[0].excluded.find(function (item) { return item.name === "감정 격리실"; });
    assert.equal(rejected.status, "entry_blocked");
    assert.match(rejected.reason, /에타 65\+.*테시스 코어 합계 210\+/);
  }
});
console.log("PASS 5 — Eta 41, all time tiers; 2h exclusion shows official reasons");

var catacomb = env.entries.get("catacomb");
var unlock = env.entries.get("catacomb_entry");
assert.equal(catacomb.minLevel, 310);
assert.equal(unlock.minLevel, 310);
assert.equal(unlock.requires.length, 0);
assert.equal(catacomb.requires.join(","), unlock.id);
assert.ok(env.data.monsters.monsters.filter(function (m) { return m.questId === "catacomb"; }).every(function (m) {
  return m.entryReqs.minLevel === 310 && m.entryReqs.reqQuests.join(",") === unlock.id;
}));
assert.equal(env.data.advisorTargets.targets.find(function (t) { return t.id === "catacomb_hell"; }).verification.entry, "official");
assert.equal(env.data.guideData.bosses.find(function (b) { return b.id === "catacomb_hell"; }).verification.entry, "official");
assert.equal(tracker.verificationLabel("measured"), "실측 확인");
assert.equal(tracker.verificationLabel("estimated"), "추정값");
assert.equal(tracker.verificationLabel(), "재검증 필요");
console.log("PASS 6 — Catacomb 310, no EP3 Ch.7 predecessor, matching quest/monster/advisor/guide");
