"use strict";

var assert = require("node:assert/strict");
var fs = require("node:fs");
var path = require("node:path");
var vm = require("node:vm");

function copy(value) { return JSON.parse(JSON.stringify(value)); }

function createEnvironment() {
  var workspace = { innerHTML: "", handlers: {} };
  var advisorTarget = { innerHTML: "" };
  var tierControl = { value: "" };
  var tierButton = { disabled: true };
  var saved = new Map();
  var win = {
    Date: Date,
    innerWidth: 1440,
    document: {
      body: { classList: { toggle: function () {}, remove: function () {} } },
      addEventListener: function () {},
      querySelectorAll: function () { return []; },
      getElementById: function (id) {
        if (id === "buildWorkspace") return workspace;
        if (id === "advTargetSel") return advisorTarget;
        return null;
      }
    },
    localStorage: {
      getItem: function (key) { return saved.get(key) || null; },
      setItem: function (key, value) { saved.set(key, value); }
    }
  };
  workspace.addEventListener = function (name, handler) {
    workspace.handlers[name] = (workspace.handlers[name] || []).concat(handler);
  };
  workspace.querySelector = function (selector) {
    if (selector === "[data-mb-target-monster]") {
      return { value: win.TWState.getBuildState().presets["1"].targetMonsterId };
    }
    if (selector === "[data-mb-quick-tier]") return tierControl;
    if (selector === '[data-mb-simple-action="equip-tier"]') return tierButton;
    return null;
  };
  win.window = win;
  vm.createContext(win);
  function load(file) {
    vm.runInContext(fs.readFileSync(path.resolve(__dirname, "..", file), "utf8"), win, { filename: file });
  }
  ["quests", "items", "monsters", "advisor-targets", "calc-hit", "calc-buffs", "calc-damage", "calc-phase-a", "calc-phase-b"].forEach(function (file) {
    load("data/" + file + ".data.js");
  });
  ["char-rules", "state", "calc-phase-a", "routine-tracker", "my-build-engine", "my-build-recommend",
    "my-build-modals", "burning-expiry", "my-build", "advisor-engine", "advisor-chat"].forEach(function (file) {
    load("js/" + file + ".js");
  });
  var data = win.TW_FALLBACK_DATA;
  win.TWState.load(data.quests);
  return { win: win, state: win.TWState, data: data, workspace: workspace, advisorTarget: advisorTarget, tierControl: tierControl, tierButton: tierButton };
}

var env = createEnvironment();
var state = env.state;
var win = env.win;
var build = win.TWBuild;
var data = env.data;
var host = env.workspace;
state.updateProfile(state.getActiveProfile().id, { job: "아나이스", buildSpec: "anais_guard" });
build.init({ items: data.items, abilities: data.abilities, options: data.options, questsData: data.quests });
assert.ok(build.applySupportAquilusSet().applied >= 5);
state.saveBurningExpiry({ date: "2099-01-02", replacements: {} });

function currentBuild() { return state.getActiveProfile().build; }
function preset() { return currentBuild().presets["1"]; }
function dispatch(type, dataset, attributes, value) {
  var names = Object.keys(attributes || {});
  var target = {
    dataset: dataset || {},
    value: value,
    hasAttribute: function (name) { return names.indexOf(name) >= 0; },
    matches: function (selectors) { return selectors.split(",").some(function (selector) {
      return names.indexOf(selector.trim().slice(1, -1)) >= 0;
    }); },
    closest: function (selector) { return this.matches(selector) ? this : null; }
  };
  host.handlers[type].forEach(function (handler) { handler({ type: type, target: target }); });
}
function setMode(mode) {
  assert.ok(host.innerHTML.includes('data-mb-view-mode="' + mode + '"'));
  dispatch("click", { mbViewMode: mode }, { "data-mb-view-mode": mode });
  assert.equal(state.getBuildViewMode(), mode);
  assert.ok(host.innerHTML.includes('data-mb-view-mode="' + mode + '" aria-pressed="true"'));
}
function extensions(p) {
  var out = {};
  Object.keys(p.slots).forEach(function (slot) {
    out[slot] = { abilities: p.slots[slot].abilities, options: p.slots[slot].options };
  });
  return copy(out);
}

var setup = state.getBuildState();
Object.keys(setup.presets).forEach(function (key) {
  var p = setup.presets[key];
  Object.keys(p.stats).forEach(function (stat, i) { p.stats[stat] = 100 + i * 13 + Number(key); });
  Object.keys(p.slots).forEach(function (slot, i) {
    var s = p.slots[slot];
    s.enhanceLevel = 3 + i;
    s.abilities = [0, 1].map(function (j) {
      return { id: data.abilities[i + j].id, addIdx: j, addVal: i + j + 2 };
    });
    s.options = [0, 1, 2].map(function (j) { return { id: data.options[i + j].id, val: i + j + 1 }; });
  });
  p.inner.extraAcc = 4;
  p.inner.extraCrit = 9;
  p.doping.hitBuffs.trust = true;
  p.doping.trustVal = 51;
  p.doping.expCustom.event_etc = 17;
  p.name = "무손실 <" + key + ">";
});
state.saveBuildState(setup);
// MR lookup can repair this old slot value in place when given a live preset.
preset().slots["무기"].baseMr = 0;
function profileWithoutMode() {
  var profile = copy(state.getActiveProfile());
  delete profile.buildViewMode;
  return profile;
}
var originalProfile = profileWithoutMode();
assert.equal(Object.keys(preset().stats).length, 7);
assert.equal(Object.keys(preset().slots).length, 10);
assert.match(host.innerHTML, /id="mbSideDrawer".*mb-sim-col is-asis.*mb-sim-col is-tobe/s);
setMode("simple");
assert.deepEqual(profileWithoutMode(), originalProfile);
assert.equal((host.innerHTML.match(/class="mb-simple-card"/g) || []).length, 6);
assert.match(host.innerHTML, /버닝 · D-/);
assert.doesNotMatch(host.innerHTML, /mb-workspace-shell|data-mb-opt-field|id="mbSideDrawer"/);
setMode("expert");
assert.match(host.innerHTML, /mb-sim-col is-asis.*mb-sim-col is-tobe/s);
assert.deepEqual(profileWithoutMode(), originalProfile);
console.log("PASS 1 · 실제 보기 전환 이벤트 왕복, 프리셋 3개·7대 스탯·10슬롯·어빌 2칸·부옵 3줄·강화·도핑 무손실");

setMode("simple");
var beforeTarget = copy(currentBuild());
var expected = copy(beforeTarget);
var previousTarget = preset().targetMonsterId;
dispatch("change", {}, { "data-target-region": "eclipse" }, data.monsters.monsters.find(function (m) { return m.id === "eclipse_lykos"; }).groupId);
assert.notEqual(preset().targetMonsterId, previousTarget);
assert.equal(state.getPlanState().targetId, preset().targetMonsterId);
var targetId = preset().targetMonsterId === "eclipse_lykos" ? "eclipse_lokagos" : "eclipse_lykos";
dispatch("change", {}, { "data-mb-target-monster": targetId }, targetId);
assert.equal(preset().targetMonsterId, targetId);
assert.equal(state.getPlanState().targetId, targetId);
assert.match(env.advisorTarget.innerHTML, new RegExp('value="' + targetId + '" selected'));
["targetMonsterId", "bossId", "groundId", "onekillGroundId", "hudMode"].forEach(function (key) {
  expected.presets["1"][key] = preset()[key];
});
assert.deepEqual(copy(currentBuild()), expected);
var ev = build.evaluateBuild(copy(preset()));
var entry = win.TWBuildCtx.engine.evaluateMonsterChecks(ev, preset(), win.TWBuildCtx.engine.getMonsterById(targetId)).entry.eligibility;
assert.ok(host.innerHTML.includes('data-entry-status="' + entry.status + '"'));
console.log("PASS 2 · 지역·몬스터 변경 시 빌드 무손실, 공통 입장 판정과 어드바이저 대상 자동 동기화");

var beforeGear = copy(preset());
var ext = extensions(preset());
var items = build.getItemsForSlot("무기", preset(), true);
var fixed = items.find(function (item) {
  return item.id !== preset().slots["무기"].itemId && item.defaultAbilities && item.defaultAbilities.length;
});
assert.ok(fixed, "fixture needs a compatible item with default extensions");
dispatch("change", { mbQuickSlot: "무기" }, { "data-mb-quick-slot": "무기" }, fixed.id);
assert.equal(preset().slots["무기"].itemId, fixed.id);
assert.deepEqual(extensions(preset()), ext);
var otherSlots = Object.keys(preset().slots).filter(function (slot) { return slot !== "무기"; });
otherSlots.forEach(function (slot) { assert.deepEqual(copy(preset().slots[slot]), beforeGear.slots[slot]); });
var beforeTier = copy(preset());
env.tierControl.value = "이클립스";
dispatch("change", {}, { "data-mb-quick-tier": "" }, env.tierControl.value);
assert.equal(env.tierButton.disabled, false);
dispatch("click", { mbSimpleAction: "equip-tier" }, { "data-mb-simple-action": "equip-tier" });
["무기", "갑옷", "손목", "투구", "머리", "몸", "손", "다리"].forEach(function (slot) {
  assert.equal(data.items.find(function (item) { return item.id === preset().slots[slot].itemId; }).tier, "이클립스");
});
assert.deepEqual(extensions(preset()), ext);
["stats", "inner", "doping", "battleBuffs"].forEach(function (key) {
  assert.deepEqual(copy(preset()[key]), beforeGear[key]);
});
assert.deepEqual(copy(preset().slots["효과"]), beforeTier.slots["효과"]);
assert.deepEqual(copy(preset().slots["아티팩트"]), beforeTier.slots["아티팩트"]);
console.log("PASS 3 · 단일 장비 및 8부위 티어 교체, 어빌·부옵·순수 스탯·내실·도핑 유지");

var backup = copy(state.exportBackup());
var fresh = createEnvironment().state;
assert.equal(fresh.getBuildViewMode(), "expert");
fresh.importBackup(backup);
assert.equal(fresh.getBuildViewMode(), "simple");
assert.deepEqual(copy(fresh.getActiveProfile().build), copy(currentBuild()));
var old = copy(backup);
old.profiles.forEach(function (profile) { delete profile.buildViewMode; });
fresh.importBackup(old);
assert.equal(fresh.getBuildViewMode(), "expert");
assert.deepEqual(copy(fresh.getActiveProfile().build), copy(currentBuild()));
console.log("PASS 4 · JSON 백업 새 환경 복원 및 모드 필드 없는 구버전 expert 기본값");

var statsBefore = copy(preset().stats);
dispatch("change", { mbField: "etaLevel" }, {}, "41");
dispatch("change", { mbInner: "extraAcc" }, {}, "40");
dispatch("change", { mbInner: "extraCrit" }, {}, "45");
assert.equal(preset().etaLevel, 41);
assert.equal(preset().inner.extraAcc, 40);
assert.equal(preset().inner.extraCrit, 45);
assert.deepEqual(copy(preset().stats), statsBefore);
var recId = host.innerHTML.match(/data-mb-simple-action="tryon" data-rec-id="([^"]+)"/)[1];
var beforeTryOn = copy(currentBuild());
dispatch("click", { mbSimpleAction: "tryon", recId: recId }, { "data-mb-simple-action": "tryon" });
assert.equal(state.getBuildViewMode(), "expert");
assert.equal(build.getTryOnState().active, true);
assert.match(host.innerHTML, /class="mb-slot-drawer is-tobe"/);
assert.deepEqual(copy(currentBuild()), beforeTryOn);

setMode("simple");
var defaults = state.getBuildState();
Object.keys(defaults.presets).forEach(function (key) {
  defaults.presets[key].stats = state.createDefaultBuildPreset("기본", "아나이스", defaults.presets[key].calcType).stats;
});
state.saveBuildState(defaults);
var beforeIdentity = copy(currentBuild());
dispatch("change", { mbField: "character" }, {}, "루시안");
assert.equal(preset().character, "루시안");
assert.equal(preset().calcType, win.TWCharRules.getDefaultStyle("루시안"));
assert.equal(build.getIncompatibleSlots(preset(), "루시안").length, 0);
var alternate = Array.from(win.TWCharRules.getAllowedStyles("루시안")).find(function (style) { return style !== preset().calcType; });
assert.ok(alternate);
dispatch("change", { mbField: "calcType" }, {}, alternate);
assert.equal(preset().calcType, alternate);
var skill = data.calcDamage.characters.find(function (character) { return character.name === "루시안"; }).skills[preset().skillIdx];
assert.ok(skill && (!skill.calcType || skill.calcType === alternate));
assert.equal(build.getIncompatibleSlots(preset(), "루시안").length, 0);
Object.keys(beforeIdentity.presets).forEach(function (key) {
  ["stats", "inner", "doping"].forEach(function (field) {
    assert.deepEqual(copy(currentBuild().presets[key][field]), beforeIdentity.presets[key][field]);
  });
});
dispatch("click", { mbSimpleAction: "edit" }, { "data-mb-simple-action": "edit" });
assert.equal(state.getBuildViewMode(), "expert");
assert.match(host.innerHTML, /id="mbSideAccStats"/);
console.log("PASS 5 · 간편 보정·캐릭터/계열 규칙·추천 TO-BE·세부 수치 편집 연결");
