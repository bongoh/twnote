"use strict";

var assert = require("node:assert/strict");
var fs = require("node:fs");
var path = require("node:path");
var vm = require("node:vm");

function element() {
  var classes = new Set();
  return {
    innerHTML: "", value: "", handlers: {}, attrs: {},
    classList: {
      add: function (key) { classes.add(key); },
      remove: function (key) { classes.delete(key); },
      contains: function (key) { return classes.has(key); },
      toggle: function (key, on) { if (on) classes.add(key); else classes.delete(key); }
    },
    addEventListener: function (type, callback) {
      this.handlers[type] = (this.handlers[type] || []).concat(callback);
    },
    setAttribute: function (key, value) { this.attrs[key] = value; },
    removeAttribute: function (key) { delete this.attrs[key]; },
    querySelector: function () { return null; },
    querySelectorAll: function () { return []; },
    contains: function () { return true; },
    focus: function () {}
  };
}

var nodes = {};
["buildWorkspace", "homeContent", "advisorFabBtn", "advisorDrawer", "advisorBackdrop", "advDockBtn", "advWideBtn", "advInput", "advCloseBtn", "advMessages"].forEach(function (id) {
  nodes[id] = element();
});
var store = new Map();
var win = {
  innerWidth: 1440,
  Date: Date,
  document: {
    readyState: "loading", body: element(), addEventListener: function () {},
    getElementById: function (id) { return nodes[id] || null; },
    querySelectorAll: function () { return []; }
  },
  localStorage: {
    getItem: function (key) { return store.get(key) || null; },
    setItem: function (key, value) { store.set(key, value); }
  },
  listeners: {},
  addEventListener: function (name, callback) { this.listeners[name] = callback; }
};
win.window = win;
vm.createContext(win);
function load(file, transform) {
  var source = fs.readFileSync(path.resolve(__dirname, "..", file), "utf8");
  vm.runInContext(transform ? transform(source) : source, win, { filename: file });
}
["quests", "items", "monsters", "advisor-targets", "guide-data",
  "calc-damage", "calc-buffs", "calc-hit", "calc-phase-a", "calc-phase-b", "market-data"].forEach(function (name) {
  load("data/" + name + ".data.js");
});
["char-rules", "state", "quests-graph", "calc-phase-a", "routine-tracker", "my-build-engine", "my-build-recommend",
  "my-build-modals", "my-build", "advisor-engine", "advisor-chat", "burning-expiry"].forEach(function (name) {
  load("js/" + name + ".js");
});
load("js/app.js", function (source) {
  return source.replace("  global.TWApp = {", [
    "  global.renderPhase2Home = function (quests) {",
    "    _questsDb = quests;",
    "    rebuildMap();",
    "    renderHome();",
    "  };",
    "  global.TWApp = {"
  ].join("\n"));
});
var state = win.TWState;
var advisor = win.TWAdvisorEngine;
var data = win.TW_FALLBACK_DATA;
var build = win.TWBuild;
var burning = win.TWBurningExpiry;
state.load(data.quests);
state.updateProfile(state.getActiveProfile().id, { job: "아나이스", name: "비호 캐릭터", buildSpec: "anais_guard" });
build.init({
  items: data.items, abilities: data.abilities, options: data.options, damageData: data.calcDamage,
  hitData: data.calcHit, buffData: data.calcBuffs, onekillData: data.calcPhaseB, monstersData: data.monsters
});
assert.ok(build.applySupportAquilusSet().applied >= 5);
function profile() { return state.getActiveProfile(); }
function preset() { return profile().build.presets[profile().build.activePreset]; }
var fmt = function (value) { return JSON.parse(JSON.stringify(value)); };
assert.equal(preset().etaLevel, 0);
assert.equal(preset().calcType, "MR");
assert.equal(advisor.getHomeGoal(profile()).name, "상실의 조각");
assert.equal(advisor.getHomeGoal(profile()).questId, "ep3_ch2");
win.renderPhase2Home(data.quests);
assert.match(nodes.homeContent.innerHTML, /비호 캐릭터 · 아나이스 · 비호/);
assert.match(nodes.homeContent.innerHTML, /다음 목표 · 상실의 조각/);
assert.match(nodes.homeContent.innerHTML, /상실의 조각 → 에타 개방 → 이클립스 진입 준비/);
assert.match(nodes.homeContent.innerHTML, /오늘 30분.*1시간.*전체 숙제/);
assert.match(nodes.homeContent.innerHTML, /선행 퀘스트 확인.*세팅 대보기/);
assert.match(nodes.homeContent.innerHTML, /최근 검색.*즐겨찾기.*최근 사용 도구/);
var map = new Map(data.quests.map(function (q) { return [q.id, q]; }));
var tracker = win.TWRoutine;
var times = ["30분", "1시간", "전체 숙제"];
function picks(time) {
  return advisor.getHomeRoutine(time, profile(), tracker.summarizeRoutines(data.quests, map, profile()));
}
times.forEach(function (time) {
  var tier = advisor.recommendTimeRoutine(time, profile()).tiers[0];
  assert.equal(tier.items.length, 0);
  assert.ok(tier.excluded.some(function (row) { return row.status === "prereq_needed" || row.status === "entry_blocked"; }));
  assert.equal(picks(time).length, 0);
});
assert.equal(state.getPlanState().homeTargetId, "");
assert.match(nodes.homeContent.innerHTML, /오늘 우선 진행할 콘텐츠 3개/);
assert.match(nodes.homeContent.innerHTML, /이 시간대에 추천할 미완료 콘텐츠가 없습니다/);
console.log("PASS 1 — Anais MR, Eta 0, support Aquilus, home navigation and all three time filters");

var now = new Date("2026-12-30T15:01:00Z");
state.saveBurningExpiry({ date: "2027-01-02", replacements: {} });
assert.equal(burning.getDeadline(profile(), now).label, "D-2");
assert.equal(burning.getDeadline(profile(), new Date("2027-01-01T15:01:00Z")).label, "D-day");
assert.equal(burning.getDeadline(profile(), new Date("2027-01-02T15:01:00Z")).label, "만료 · D+1");
var baseline = burning.simulate(profile(), preset(), null, now);
assert.ok(baseline.after.totals.acc < baseline.before.totals.acc);
assert.ok(baseline.after.totals.crit < baseline.before.totals.crit);
assert.ok(baseline.after.totals.totalCoeff < baseline.before.totals.totalCoeff);
assert.ok(baseline.after.totals.def + baseline.after.totals.mr < baseline.before.totals.def + baseline.before.totals.mr);
assert.deepEqual(fmt(baseline.priorities.map(function (row) { return row.key; })).slice(0, 2), ["갑옷", "무기"]);
assert.equal(baseline.priorities.length, 3);
assert.match(burning.render(baseline), /교체 비용 계산.*목표 재료 장바구니/);
var armor = baseline.slots.filter(function (row) { return row.key === "갑옷"; })[0].choices[0];
state.saveBurningExpiry({ date: "2027-01-02", replacements: { "갑옷": armor.id } });
var backup = state.exportBackup();
state.saveBurningExpiry({ date: "2027-02-31" });
assert.equal(burning.getDeadline(profile()).date, "");
state.importBackup(backup, now);
assert.equal(burning.getDeadline(profile(), now).days, 2);
assert.equal(profile().burningExpiry.replacements["갑옷"], armor.id);
assert.equal(burning.simulate(profile(), preset()).preset.slots["갑옷"].itemId, armor.id);

// Isolate a gear-dependent official stat cut, holding quest completion and buffs constant.
profile().completedIds = data.quests.map(function (quest) { return quest.id; });
preset().etaLevel = 41;
preset().inner.coreSum = 100;
preset().runeLevel = 40;
var realistic = burning.simulate(profile(), preset());
assert.equal(realistic.slots.length, baseline.slots.length);
realistic.changes.forEach(function (row) {
  assert.ok(row.before.isLit);
  assert.notEqual(row.before.status, row.after.status);
});
var sharedBoss = data.monsters.monsters.filter(function (monster) { return monster.id === "eclipse_lokagos"; })[0];
var originalReqs = sharedBoss.entryReqs;
var originalCuts = sharedBoss.cuts;
var originalVerification = sharedBoss.verification;
var preStat = realistic.before.totals.equipP + realistic.before.totals.charPrimaryStat;
var postStat = realistic.after.totals.equipP + realistic.after.totals.charPrimaryStat;
assert.ok(preStat > postStat);
sharedBoss.entryReqs = { minLevel: 310, reqQuests: [], statCut: { mr: Math.round(postStat) + 1 } };
sharedBoss.cuts = { accMin: 1 };
sharedBoss.verification = { entry: "official" };
var blocked = burning.simulate(profile(), preset()).changes.filter(function (row) { return row.id === sharedBoss.id; })[0];
assert.equal(blocked.before.status, "solo_ready");
assert.equal(blocked.after.status, "entry_blocked");
assert.ok(picks("30분").some(function (pick) { return pick.id === sharedBoss.id; }));
assert.ok(picks("1시간").some(function (pick) { return pick.id === sharedBoss.id; }));
assert.ok(picks("전체 숙제").some(function (pick) { return pick.id === sharedBoss.id; }));
profile().dailyDoneIds = [sharedBoss.questId];
assert.ok(!picks("전체 숙제").some(function (pick) { return pick.id === sharedBoss.id; }));
profile().dailyDoneIds = [];
sharedBoss.entryReqs = originalReqs;
sharedBoss.cuts = originalCuts;
sharedBoss.verification = originalVerification;
times.forEach(function (time) {
  picks(time).forEach(function (pick) {
    var entry = tracker.evaluateContentEntry(tracker.getContent(pick.id), profile());
    assert.ok(entry.isLit, pick.id);
  });
});

function click(node, selector, value) {
  var target = { dataset: {}, closest: function (arg) {
    if (arg === selector) return { getAttribute: function () { return value; } };
    return null;
  } };
  (node.handlers.click || []).forEach(function (handler) { handler({ type: "click", target: target }); });
}
var beforePreview = JSON.stringify(preset());
click(nodes.buildWorkspace, "[data-burning-preview]");
assert.deepEqual(fmt(build.getTryOnState().virtualPreset.slots), fmt(realistic.preset.slots));
assert.equal(JSON.stringify(preset()), beforePreview);
assert.match(nodes.buildWorkspace.innerHTML, /버닝 장비 만료 대비/);
console.log("PASS 2 — KST deadline, backup, gear deltas, entry transitions, priorities and multi-slot Try-On");

var saved = 0;
win.TWAdvisorChat.init({ onPlanSaved: function () { saved++; } });
win.TWAdvisorChat.open();
assert.ok(win.document.body.classList.contains("adv-docked"));
assert.equal(nodes.advDockBtn.attrs["aria-pressed"], "true");
click(nodes.advisorDrawer, "#advDockBtn");
assert.equal(win.document.body.classList.contains("adv-docked"), false);
click(nodes.advisorDrawer, "#advDockBtn");
assert.ok(win.document.body.classList.contains("adv-docked"));
win.innerWidth = 390;
win.listeners.resize();
assert.equal(win.document.body.classList.contains("adv-docked"), false);
assert.ok(win.document.body.classList.contains("adv-sheet-lock"));
win.TWAdvisorChat.close();
assert.equal(win.document.body.classList.contains("adv-sheet-lock"), false);

var newTarget = "eclipse_lykos";
var chooseTarget = {
  dataset: {}, value: newTarget,
  closest: function (selector) { return selector.indexOf("[data-mb-target-monster]") >= 0 ? this : null; },
  hasAttribute: function (name) { return name === "data-mb-target-monster"; },
  matches: function (selector) { return selector.indexOf("[data-mb-target-monster]") >= 0; }
};
nodes.buildWorkspace.handlers.change.forEach(function (handler) { handler({ type: "change", target: chooseTarget }); });
assert.equal(preset().targetMonsterId, newTarget);
assert.equal(state.getPlanState().targetId, newTarget);
win.TWAdvisorChat.sendPrompt("현재 대상", { targetId: newTarget, intent: "diagnose" });
var pin = nodes.advMessages.innerHTML.match(/data-adv-pin="(\d+)"/);
assert.ok(pin);
click(nodes.advisorDrawer, "[data-adv-pin]", pin[1]);
assert.equal(saved, 1);
assert.equal(state.getPlanState().homeTargetId, newTarget);
build.selectTargetMonster("eclipse_lokagos");
assert.equal(state.getPlanState().targetId, "eclipse_lokagos");
win.renderPhase2Home(data.quests);
assert.equal(advisor.getHomeGoal(profile()).id, newTarget);
assert.match(nodes.homeContent.innerHTML, /고정 목표/);
state.importBackup(state.exportBackup(), now);
assert.equal(state.getPlanState().homeTargetId, newTarget);
console.log("PASS 3 — dock toggle, mobile state, real HUD target handler and pinned home target");
