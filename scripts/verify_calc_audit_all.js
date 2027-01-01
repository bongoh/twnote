// Exercise the public calculators and the delegated HUD event handlers in a local-only VM.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const listeners = {};
var documentListeners = {};
const pureStatWarning = { hidden: true, scrollCount: 0, scrollIntoView() { this.scrollCount++; } };
const host = {
  innerHTML: "",
  addEventListener(type, callback) { (listeners[type] ||= []).push(callback); },
  querySelector(selector) { return selector === "[data-mb-pure-stat-warning]" ? pureStatWarning : null; },
  querySelectorAll() { return []; }
};
var calcPicker = { innerHTML: "legacy picker", hidden: false, addEventListener: function () {} };
var calcTabs = { innerHTML: "", addEventListener: function () {} };
var views = [{ id: "view-build", hidden: true }, { id: "view-calc", hidden: false }];
var advisorListeners = {};
var advisorMessages = { innerHTML: "" };
var classList = { toggle: function () {}, add: function () {}, remove: function () {} };
var extraElements = {
  calcSubTabs: calcTabs,
  calcWorkspace: { innerHTML: "", addEventListener: function () {} },
  calcMonsterPicker: calcPicker,
  advisorFabBtn: { addEventListener: function () {} },
  advisorDrawer: {
    classList: classList,
    addEventListener: function (type, handler) { advisorListeners[type] = handler; }
  },
  advMessages: advisorMessages
};
const matrix = { innerHTML: "" };
const store = new Map();
const storage = { getItem: k => store.get(k) || null, setItem: (k,v) => store.set(k,v), removeItem: k => store.delete(k) };
const sandbox = { console, localStorage: storage, sessionStorage: storage, location: {protocol:"file:",hostname:""},
  document: {
    readyState: "loading",
    body: { classList: classList },
    addEventListener: function (type, handler) {
      if (!documentListeners[type]) documentListeners[type] = [];
      documentListeners[type].push(handler);
    },
    getElementById: function (id) {
      if (id === "buildWorkspace") return host;
      if (id === "mbMatrixTableWrap") return matrix;
      return extraElements[id] || null;
    },
    querySelectorAll: function (selector) { return selector === ".app-view" ? views : []; },
    querySelector: function () { return null; }
  },
  scrollTo: function () {},
  setTimeout: () => 0, clearTimeout() {} };
sandbox.window = sandbox;
vm.createContext(sandbox);
function load(path) { vm.runInContext(fs.readFileSync(path,"utf8"),sandbox,{filename:path}); }
for (const file of ["items","monsters","quests","calc-damage","calc-phase-b","calc-hit","calc-buffs","advisor-targets","market-data"]) load("data/"+file+".data.js");
for (const file of [
  "char-rules", "state", "calc-phase-b", "calc-damage", "calc",
  "my-build-engine", "my-build-recommend", "my-build-modals", "my-build", "nav", "routine-tracker", "advisor-engine", "advisor-chat"
]) load("js/"+file+".js");
const { TWBuild: build, TWState: state, TW_FALLBACK_DATA: db } = sandbox;
state.load(db.quests);
build.init(db);
const current = () => state.getBuildState().presets[state.getBuildState().activePreset];
function event(type, attribute, value, dataset = {}, properties) {
  const el = { dataset, value, closest: selector => dataset.mbStat && selector === "#mbSideDrawer" ? host : selector.includes("["+attribute+"]") ? el : null,
    hasAttribute: name => name === attribute, matches: selector => selector.includes("["+attribute+"]") };
  Object.assign(el, properties);
  listeners[type].forEach(handler => handler({type, target:el}));
}
function change(id) { event("change","data-mb-target-monster",id,{mbTargetMonster:"1"}); assert.equal(current().targetMonsterId,id); }
const mons=db.monsters.monsters;
console.log("groups",db.monsters.groups.length,"boss",mons.filter(m=>m.entityType==="boss").length,"mob",mons.filter(m=>m.entityType==="mob").length,"wall",mons.filter(m=>m.isNewbieWall).length);
assert.equal(state.normalizeBuildPreset({targetBoss:"eclipse_6"}).targetMonsterId,"eclipse_lokagos");
event("change","data-target-region","eclipse_boss");
for(const id of ["eclipse_lokagos","eclipse_lykos"]){
  change(id);
  const m=mons.find(x=>x.id===id);
  assert(host.innerHTML.includes(m.gimmickOneLiner));
  assert(host.innerHTML.includes('value="eclipse_boss" selected'));
  for(const [equipP,tier] of [[1447,"red"],[1750,"yellow"],[1950,"green"]]){
    const check=build.evaluateMonsterChecks({totals:{equipP}}, {calcType:"MR"},m).primaryStat;
    assert.equal(check.tier,tier);
    if(tier==="red")assert.equal(check.gap,-253);
  }
}
const fixture = state.getBuildState();
const weapon = fixture.presets[fixture.activePreset].slots["무기"];
weapon.enabled = true;
weapon.options = [{id:"opt_wep_033",val:3}];
state.saveBuildState(fixture);
change("siokahn_forge_mob");
assert.equal(current().hudMode,"hunting");
let ev=build.evaluateBuild(current());
assert.equal(sandbox.TWCalc.calculateSummary().totalAcc,ev.totals.acc);
assert.equal(sandbox.TWCalc.calculateSummary().totalCrit,ev.totals.crit);
assert.equal(ev.mults.bossOnlyAddPct,3);
assert.equal(ev.mults.bossAddPct-ev.mults.huntAddPct,3);
assert.equal(sandbox.TWCalcPhaseB.calculateOnekill().totalDmg,ev.huntDamage.totalSkillDmg);
change("siokahn_odin");
assert.equal(current().hudMode,"boss");
ev=build.evaluateBuild(current());
assert.equal(sandbox.TWCalcDamage.calculateDamage().damage.totalSkillDmg,ev.damage.totalSkillDmg);
change("abandon_titan");
assert(host.innerHTML.includes('>반사·딜중지</span>'));
assert.equal(mons.find(m=>m.id==="abandon_titan").cuts.effCut,null);
assert.equal(mons.find(m=>m.id==="abandon_titan").cuts.accMin,null);
change("lumina_normal");
assert(host.innerHTML.includes("룬 Lv.40+"));
for(const [query,id] of [["타이탄","abandon_titan"],["아일","apeteria_normal"]]){
  event("click","data-mb-action","",{mbAction:"open-breakdown",bdTab:"matrix"});
  const el={id:"mbMatrixSearchInput",value:query,dataset:{}};
  listeners.input.forEach(handler=>handler({target:el}));
  assert(matrix.innerHTML.includes('data-monster-id="'+id+'"'));
  assert(!matrix.innerHTML.includes('data-monster-id="siokahn_odin"'));
  event("click","data-mb-action","",{mbAction:"select-matrix-monster",monsterId:id});
  assert.equal(current().targetMonsterId,id);
  assert(!host.innerHTML.includes('id="mbMatrixSearchInput"'));
  assert(host.innerHTML.includes('value="'+id+'" selected'));
}
sandbox.TWCalc.init({ items:db.items, hitData:db.calcHit });
var legacyCalc = state.getCalcState();
legacyCalc.activeSubTab = "damage";
state.saveCalcState(legacyCalc);
sandbox.TWCalc.render();
assert.equal(sandbox.TWCalc.getActiveSubTab(), "weapon");
assert.equal(calcPicker.hidden, true);
assert.equal(calcPicker.innerHTML, "");
assert.deepEqual(Array.from(calcTabs.innerHTML.matchAll(/data-calc-subtab="([^"]+)"/g), function (match) {
  return match[1];
}), ["weapon", "encrypt", "inherit", "eta", "equipment", "inner", "farming"]);
assert.doesNotMatch(calcTabs.innerHTML, /HUD 통합/);

// Bind the real navigation callback without booting unrelated app modules in the VM.
var appSource = fs.readFileSync("js/app.js", "utf8");
vm.runInContext(appSource.replace("  global.TWApp = {",
  "  global.auditHandleRoute = handleRoute;\n  global.auditLoadAllData = loadAllData;\n  global.TWApp = {"), sandbox, { filename: "js/app.js" });
sandbox.TWNav.init({ onNavigate: sandbox.auditHandleRoute });
[
  ["calc-acc", "bd", "hit"],
  ["calc-damage", "bd", "damage"],
  ["calc-onekill", "bd", "damage"],
  ["calc-exp", "doping", "exp_rare"],
  ["calc-rare", "doping", "exp_rare"]
].forEach(function (route) {
  assert.equal(sandbox.TWNav.triggerRouteById(route[0]), true);
  assert.equal(views[0].hidden, false);
  assert.equal(views[1].hidden, true);
  assert(host.innerHTML.includes('class="mb-modal-tab is-active" data-mb-' + route[1] + '-tab="' + route[2] + '"'));
  var otherModal = route[1] === "bd" ? "doping" : "bd";
  assert(!host.innerHTML.includes('class="mb-modal-tab is-active" data-mb-' + otherModal + '-tab='));
});
event("click", "data-mb-action", "", { mbAction: "close-doping" });
console.log("PASS seven planner tabs and five legacy calculation routes");
console.log("PASS linked targets, MR tiers, one-kill and boss parity, mechanics and matrix selection");

const customMrStats = { STAB:310, HACK:77, INT:7, DEF:143, MR:80, DEX:222, AGI:211 };
const legacyStats = { STAB:310, HACK:200, INT:1, DEF:200, MR:100, DEX:310, AGI:310 };
const mrDefaults = { STAB:1, HACK:1, INT:200, DEF:200, MR:310, DEX:310, AGI:310 };
const backup = state.exportBackup();
const mrProfile = backup.profiles.find(profile => profile.id === backup.activeProfileId);
mrProfile.job = "티치엘";
mrProfile.build = state.createDefaultBuildState(mrProfile.job);
mrProfile.build.presets[1].calcType = "MR";

function loadMrPreset(version, stats) {
  mrProfile.build.presets[1].stats = stats;
  storage.setItem(state.STORAGE_KEY, JSON.stringify({ ...backup, schemaVersion:version }));
  state.load(db.quests);
  return { ...current().stats };
}
assert.deepEqual(loadMrPreset(backup.schemaVersion, legacyStats), legacyStats);
assert.deepEqual(loadMrPreset(backup.schemaVersion - 1, legacyStats), mrDefaults);
assert.deepEqual(loadMrPreset(backup.schemaVersion - 1, { ...legacyStats, AGI:309 }), { ...legacyStats, AGI:309 });
assert.deepEqual(loadMrPreset(backup.schemaVersion - 1, customMrStats), customMrStats);
assert.deepEqual(loadMrPreset(backup.schemaVersion, customMrStats), customMrStats);
assert(build.applySupportAquilusSet().applied > 0, "지원 장비가 실제로 장착되어야 함");
assert.deepEqual({ ...current().stats }, customMrStats);
state.load(db.quests);
assert.deepEqual({ ...current().stats }, customMrStats);
console.log("PASS MR preset reload, exact legacy migration, and support gear stat preservation");

const lucian = db.calcDamage.characters.find(character => character.name === "루시안");
const yeonIdx = lucian.skills.findIndex(skill => /원무.*연격/.test(skill.name));
assert(yeonIdx >= 0);
const yeon = lucian.skills[yeonIdx];
const lucianBuild = state.createDefaultBuildState("루시안");
Object.assign(lucianBuild.presets[1], {
  calcType: yeon.calcType || lucian.defaultType,
  skillIdx: yeonIdx, skillPct: 1e9, critPct: 100, etaLevel: 0, weaponAdd: 10000
});
const lucianProfile = state.exportBackup();
Object.assign(lucianProfile.profiles.find(profile => profile.id === lucianProfile.activeProfileId), {
  job: "루시안", build: lucianBuild
});
state.importBackup(lucianProfile);
change("siokahn_forge_mob");
for (const input of [20, 21, 30, 50, 51]) {
  const hits = Math.min(input, 50);
  event("change", "data-mb-field", String(input), { mbField:"hits" });
  const hud = build.evaluateBuild(current()).huntDamage;
  const oneKill = sandbox.TWCalcPhaseB.calculateOnekill();
  const damage = hits * 3000000 + 10000;
  assert.equal(hud.hits, hits);
  assert.equal(hud.totalSkillDmg, damage);
  assert.equal(state.getCalcState().onekill.hits, hits);
  assert.equal(oneKill.hits, hits);
  assert.equal(oneKill.totalDmg, damage);
}
console.log("PASS HUD and #7 hit and damage parity for 20/21/30/50 hits plus overflow");

change("siokahn_odin");
event("change", "data-mb-field", String(yeonIdx), { mbField:"skillIdx" });
event("change", "data-mb-field", "0", { mbField:"weaponAdd" });
for (const [delay, bonusPct, bonusHits] of [[0,0,0],[2,10,0],[6,15,0],[12,20,1],[16,20,1]]) {
  event("change", "data-mb-field", String(delay), { mbField:"sienaDelayPct" });
  const preset = current();
  const hud = build.evaluateBuild(preset).damage;
  const calc = sandbox.TWCalcDamage.calculateDamage().damage;
  assert.equal(preset.sienaDelayPct, delay);
  assert.equal(hud.hits, yeon.hits + bonusHits, `HUD hits at Siena ${delay}%`);
  assert.equal(calc.hits, hud.hits, `#10 hits at Siena ${delay}%`);
  assert.equal(calc.totalSkillDmg, hud.totalSkillDmg, `#10 damage at Siena ${delay}%`);
  assert.equal(sandbox.TWCalcDamage.resolveSkillDamage(preset, yeon).skillPct, yeon.skillPct + bonusPct);
}
event("change", "data-mb-field", "50", { mbField:"hits" });
assert.equal(build.evaluateBuild(current()).damage.hits, 50);
assert.equal(sandbox.TWCalcDamage.calculateDamage().damage.hits, 50);
console.log("PASS HUD and #10 Lucian Siena hit and damage parity for 0/2/6/12/16% plus the 50-hit cap");

function analyticsHtml() {
  const opening = '<div class="mb-sim-col is-analytics">';
  const start = host.innerHTML.indexOf(opening);
  assert(start >= 0, "우측 분석 패널이 렌더링되어야 함");
  const html = host.innerHTML.slice(start);
  let depth = 0;
  for (const tag of html.matchAll(/<div\b[^>]*>|<\/div>/g)) {
    depth += tag[0] === "</div>" ? -1 : 1;
    if (depth === 0) return html.slice(0, tag.index + tag[0].length);
  }
  assert.fail("우측 분석 패널의 닫는 태그가 필요함");
}

const lokagos = mons.find(monster => monster.id === "eclipse_lokagos");
assert.match(analyticsHtml(), /② [^<]*오딘[^<]*컷 달성 게이지/);
change(lokagos.id);
assert.doesNotMatch(analyticsHtml(), /오딘/);
assert.match(analyticsHtml(), /② [^<]*로카고스[^<]*컷 달성 게이지/);

// Reproduce the missing model without changing the registered Lokagos data.
const originalLokagos = { cuts: lokagos.cuts, calcDamageBossId: lokagos.calcDamageBossId };
try {
  lokagos.cuts = { ...lokagos.cuts, effDef: null };
  lokagos.calcDamageBossId = "";
  change("siokahn_odin");
  change(lokagos.id);
  const panel = analyticsHtml();
  assert.equal((panel.match(/오딘/g) || []).length, 0);
  assert.match(panel, /② [^<]*로카고스/);
  assert.match(panel, /입장 조건/);
  assert.match(panel, /생존·기믹/);
  assert(panel.includes(lokagos.gimmickOneLiner));
  assert.match(panel, /예상딜<\/span>[^]*?기믹\/장비 기준/);
  assert.match(host.innerHTML, /예상딜[^<]*<span class="mb-hud-zoom">상세<\/span><\/span><span class="mb-pill is-neutral">기믹\/장비 기준/);
  assert.doesNotMatch(panel, /컷 달성 게이지|is-gauge|mb-radar-svg/);
} finally {
  Object.assign(lokagos, originalLokagos);
}
let panel = "";
change("siokahn_odin");
change("abandon_titan");
panel = analyticsHtml();
assert.doesNotMatch(panel, /오딘|is-gauge|mb-radar-svg/);
assert.match(panel, /② [^<]*타이탄/);
console.log("PASS ④ Odin → Lokagos (registered and unpublished fixture) and Titan panel target");

const warningText = "⚠ 순수 스탯 상한(310) 초과 — 버프·성물·크라운 스탯은 도핑/내실에 입력하세요";
event("change", "data-mb-stat", "310", { mbStat: "DEX" });
assert(host.innerHTML.includes("data-mb-pure-stat-warning hidden"));
event("input", "data-mb-stat", "311", { mbStat: "DEX" });
assert.equal(pureStatWarning.hidden, false);
assert.equal(pureStatWarning.scrollCount, 1);
assert.equal(current().stats.DEX, 311);
event("change", "data-mb-stat", "311", { mbStat: "DEX" });
assert(host.innerHTML.includes('data-mb-pure-stat-warning><p class="meta-hint"><strong>' + warningText));
state.load(db.quests);
assert.equal(current().stats.DEX, 311);
event("input", "data-mb-stat", "310", { mbStat: "DEX" });
assert.equal(pureStatWarning.hidden, true);
console.log("PASS ⑤ DEX 311 persists and the inline warning toggles at 310");

const clickBuild = (mbAction, extra = {}) => event("click", "data-mb-action", "", { mbAction, ...extra });
const changeField = (mbField, value) => event("change", "data-mb-field", String(value), { mbField });
change("siokahn_odin");
event("change", "data-mb-stat", "891", { mbStat: "DEX" });
const hudMarkup = () => host.innerHTML.split('class="mb-hud-metrics">')[1].split('class="mb-hud-util-bar">')[0];
assert.doesNotMatch(hudMarkup(), /mb-hud-delta/);
build.openSlotDrawer("tobe", "갑옷");
const armor = db.items.find(item => item.slot === "갑옷" && item.baseStats.명중 > 0);
event("change", "data-mb-slot", armor.id, { mbSlot: "갑옷", mbSlotField: "itemId" });
assert.match(hudMarkup(), /mb-hud-pair/);
assert.match(hudMarkup(), /mb-hud-delta/);
assert(build.commitToBe());
assert.doesNotMatch(hudMarkup(), /mb-hud-delta/);
build.closeSlotDrawer();
clickBuild("open-breakdown", { bdTab: "hit" });
const cutBosses = mons.filter(m => m.entityType === "boss" && (m.cuts.accMin != null || m.cuts.critMin != null));
assert(host.innerHTML.includes("전체 보스 명중 · 크리 통과 표 (" + cutBosses.length + "종)"));
assert.match(host.innerHTML, /<tr><td>오딘 \(시오칸하임 전면전\)<\/td><td[^>]+>1,700 \([^<]+<\/td><td[^>]+>3,300/);
const partial = cutBosses.find(m => m.cuts.accMin != null && m.cuts.critMin == null);
assert(partial);
assert(host.innerHTML.includes('<td class="num">—</td></tr>'));
assert(!host.innerHTML.includes("<tr><td>" + mons.find(m => m.id === "abandon_titan").name + "</td>"));
clickBuild("close-breakdown");
console.log("PASS HUD delta visibility and monster-backed boss cuts including Odin and partial data");

const hitSetup = state.getBuildState();
const hitPreset = hitSetup.presets[hitSetup.activePreset];
Object.assign(hitPreset.inner, { relicStat: 28, shinjoStat: 13, crownStat: 21, excavation: true });
Object.assign(hitPreset.statBuffs, { dexPct: -3, dexFlat: 11, agiPct: 4, agiFlat: 8, accFlat: 10, critFlat: 3 });
hitPreset.doping.hitBuffs = { twAuraMult: true, abilityMult: true, trust: true, runeHit: true, isabelHitSpecial: true, excavation: true };
state.saveBuildState(hitSetup);
change("siokahn_odin");
const expectedHit = build.evaluateBuild(current()).totals;
for (const mode of ["direct", "buff", "direct"]) {
  var modeCalc = state.getCalcState();
  modeCalc.dexMode = mode;
  state.saveCalcState(modeCalc);
  assert.equal(state.getCalcState().dexMode, mode);
  assert.equal(state.getCalcState().relicStat, 28);
  const summary = sandbox.TWCalc.calculateSummary();
  assert.equal(summary.totalAcc, expectedHit.acc, mode);
  assert.equal(summary.totalCrit, expectedHit.crit, mode);
}
db.calcHit.huntingGrounds.forEach(function (ground) {
  var groundCalc = state.getCalcState();
  groundCalc.selectedGroundId = ground.id;
  assert(sandbox.TWCalc.calculateSummary(groundCalc).groundEval, ground.id);
});
console.log("PASS #1 hunting-ground presets and HUD parity in both modes with relic, excavation and active buffs");

const firstSkillFields = p => [p.skillPct, p.critPct, p.hits];
const tichiel = db.calcDamage.characters.find(c => c.name === "티치엘");
const tichielBuild = state.createDefaultBuildState(tichiel.name);
assert.deepEqual(firstSkillFields(tichielBuild.presets[1]), firstSkillFields(tichiel.skills[0]));
const legacySkill = { ...tichielBuild.presets[1], skillPct: 560, hits: 10, critPct: 250 };
assert.deepEqual(firstSkillFields(state.normalizeBuildPreset(legacySkill)), firstSkillFields(tichiel.skills[0]));
assert.deepEqual(firstSkillFields(state.normalizeBuildPreset({ ...legacySkill, critPct: 251 })), [560, 251, 10]);
assert.deepEqual(firstSkillFields(state.normalizeBuildPreset({ ...legacySkill, skillCustomized: true })), [560, 250, 10]);
changeField("character", "나야트레이");
changeField("skillIdx", 0);
changeField("skillPct", 560);
changeField("character", "티치엘");
assert.deepEqual(firstSkillFields(current()), [560, 250, 10]);
assert.deepEqual(firstSkillFields(current()), firstSkillFields(state.normalizeBuildPreset(current())));
const typeFixture = state.exportBackup();
const typeProfile = typeFixture.profiles.find(p => p.id === typeFixture.activeProfileId);
Object.assign(typeProfile, { job: tichiel.name, calcType: "MATK", attackStyle: "MATK", buildSpec: "tichiel_black", build: tichielBuild });
Object.assign(tichielBuild.presets[1], { calcType: "MATK", stats: { ...mrDefaults, INT: 310, MR: 200 } });
state.importBackup(typeFixture);
changeField("calcType", "MR");
assert.deepEqual({ ...current().stats }, mrDefaults);
changeField("calcType", "MATK");
event("change", "data-mb-stat", "309", { mbStat: "AGI" });
const manuallyEditedStats = { ...current().stats };
changeField("calcType", "MR");
assert.deepEqual({ ...current().stats }, manuallyEditedStats);
console.log("PASS first-skill defaults and custom values, exact MATK → MR defaults and manual stat preservation");

var anaisName = "아나이스";
var anaisMatk = state.createDefaultBuildPreset("마공", anaisName);
var anaisMr = state.createDefaultBuildPreset("마방", anaisName, "MR");
function assertDissonance(preset) {
  assert.equal(preset.calcType, "MR");
  assert.equal(preset.skillIdx, 6);
  assert.deepEqual(firstSkillFields(preset), [460, 250, 11]);
}
assertDissonance(anaisMr);
assertDissonance(state.normalizeBuildPreset({ character: anaisName, calcType: "MR" }, "", anaisName));
assertDissonance(state.normalizeBuildPreset(Object.assign({}, anaisMatk, { calcType: "MR" }), "", anaisName));
state.setBuildCalcType(anaisMatk, "MR");
assertDissonance(anaisMatk);
changeField("character", anaisName);
changeField("calcType", "MATK");
changeField("skillIdx", 0);
changeField("calcType", "MR");
assertDissonance(current());
changeField("calcType", "MATK");
changeField("skillPct", 531);
changeField("calcType", "MR");
assert.equal(current().skillPct, 531);
assert.equal(current().skillCustomized, true);
var unflaggedSkill = Object.assign({}, anaisMr, { skillIdx: 0, skillPct: 531, hits: 10 });
assert.equal(state.normalizeBuildPreset(unflaggedSkill, "", anaisName).skillPct, 531);
state.setBuildCalcType(unflaggedSkill, "MATK");
assert.equal(unflaggedSkill.skillPct, 531);
console.log("PASS (a) Anais MR creation, legacy correction, UI style transition and custom skill preservation");

var coeffBuild = state.getBuildState();
var coeffPreset = coeffBuild.presets[coeffBuild.activePreset];
var oldCoeff = build.evaluateBuild(coeffPreset).totals.totalCoeff;
coeffPreset.inner.innerCoeff = 500;
state.saveBuildState(coeffBuild);
build.syncAllCalculatorsSilent();
assert.equal(current().inner.innerCoeff, 500);
var hudCoeff = build.evaluateBuild(current()).totals;
var damageCoeff = sandbox.TWCalcDamage.calculateDamage().totals;
assert.equal(hudCoeff.innerCoeff, 500);
assert.equal(damageCoeff.innerCoeff, 500);
assert.equal(Math.round(hudCoeff.totalCoeff), Math.round(oldCoeff + 500));
assert.equal(Math.round(hudCoeff.totalCoeff), Math.round(damageCoeff.totalCoeff));
console.log("PASS (b) persistent 500 inner coefficient and HUD/#10 total coefficient parity");

var engine = sandbox.TWBuildCtx.engine;
var mitigationItem = db.items.find(function (item) { return item.dmgMitigationPct > 0; });
var tryOn = state.createDefaultBuildPreset("미리보기", anaisName);
tryOn.slots[mitigationItem.slot].itemId = mitigationItem.id;
tryOn.extra.series = 999;
var tryBefore = build.evaluateBuild(tryOn);
tryOn.slots[mitigationItem.slot].itemId = "";
tryOn.extra.final = 999;
var tryAfter = build.evaluateBuild(tryOn);
assert(tryBefore.buffLimits.series.over > 0);
assert(tryAfter.buffLimits.final.over > 0);
assert.equal(tryBefore.buffLimits.dmgMitigation.eff, mitigationItem.dmgMitigationPct);
var tryWarnings = engine.computeTryOnDiff(tryBefore, tryAfter, 0, 0, "boss").capWarnings;
assert(tryWarnings.some(function (warning) { return /최종 대미지.*상한 초과/.test(warning.text); }));
assert(!tryWarnings.some(function (warning) { return /계열 공격력.*상한 초과/.test(warning.text); }));
assert(tryWarnings.some(function (warning) { return warning.level === "danger" && warning.text.includes(mitigationItem.dmgMitigationPct.toFixed(2) + "% 하락") && warning.text.includes("피해 완화"); }), JSON.stringify(tryWarnings));
tryOn.extra.series++;
var increasedWarnings = engine.computeTryOnDiff(tryBefore, build.evaluateBuild(tryOn), 0, 0, "boss").capWarnings;
assert(increasedWarnings.some(function (warning) { return /계열 공격력.*상한 초과/.test(warning.text); }));
console.log("PASS (c) cap comparisons by ID, increased overflow, and mitigation loss warning");

var isabelPreset = state.createDefaultBuildPreset("도핑", anaisName);
var baseStats = build.evaluateBuild(isabelPreset).effStats;
isabelPreset.doping.hitBuffs = { isabelFixed: true, isabelStatSpecial: true };
var summedStats = build.evaluateBuild(isabelPreset).effStats;
Object.keys(baseStats).forEach(function (key) { assert.equal(summedStats[key] - baseStats[key], 120, key); });
["isabelFixed", "isabelStatSpecial"].forEach(function (id) {
  assert.equal(engine.getAllHitBuffs().find(function (buff) { return buff.id === id; }).group, "");
});
console.log("PASS (d) Isabel fixed-stat buffs stack for +120 across all stats");

var weaponItem = db.items.find(function (item) { return item.slot === "무기" && !item.isSubWeapon; });
assert.equal(build.syncFromCalcEquip("무기", weaponItem), true);
assert.equal(current().slots["무기"].itemId, weaponItem.id);
build.syncAllCalculatorsSilent();
var bulkCalc = state.getCalcState();
bulkCalc.equipped["갑옷"] = armor.id;
state.saveCalcState(bulkCalc);
assert.equal(build.syncFromCalcEquip(null, null), true);
assert.equal(current().slots["무기"].itemId, weaponItem.id);
assert.equal(current().slots["갑옷"].itemId, armor.id);
state.resetCalcState();
assert.equal(build.syncFromCalcEquip(null, null), true);
engine.SLOTS.forEach(function (slot) { assert.equal(current().slots[slot].itemId, ""); });
console.log("PASS (e) item-object equip, full-slot sync and reset");

var advBuild = state.getBuildState();
var advPreset = advBuild.presets[advBuild.activePreset];
advPreset.inner.excavation = false;
advPreset.stats.DEX = 310;
advPreset.stats.AGI = 310;
advPreset.doping.hitBuffs = { runeHit: true };
advPreset.extra.final = 999;
state.saveBuildState(advBuild);
var advisor = sandbox.TWAdvisorEngine;
advisor.init({ data: db.advisorTargets });
var audit = advisor.diagnoseWeakestSlots();
var warningIssue = audit.issues.find(function (issue) { return issue.slot === "버프 상한"; });
assert.match(warningIssue.detail, /최종 대미지 \d+%\/\d+% \(\+\d+%\)/);
assert.doesNotMatch(JSON.stringify(audit.issues), /\[object Object\]/);
var advisorTarget = "coin_squad";
var rec = advisor.recommendBuffsForTarget(advisorTarget);
assert(rec.alreadyOn.some(function (buff) { return buff.id === "runeHit"; }));
assert.equal(rec.buffs.find(function (buff) { return buff.id === "insightXL"; }).acc, 200);
assert.equal(rec.buffs.find(function (buff) { return buff.id === "isabelBless"; }).crit, 62);
assert.equal(rec.buffs.find(function (buff) { return buff.id === "isabelRatioSpecial"; }).acc, 155);
assert.equal(rec.buffs.find(function (buff) { return buff.id === "isabelStatSpecial"; }).crit, 200);
sandbox.TWAdvisorChat.init({ onJumpRoute: sandbox.TWNav.triggerRouteById });
assert.equal(typeof sandbox.TWAdvisorChat.refresh, "function");
sandbox.TWAdvisorChat.sendPrompt("최소 버프", { intent: "buff", targetId: advisorTarget });
assert.match(advisorMessages.innerHTML, /최종 대미지 \d+%\/\d+% \(\+\d+%\)/);
assert.doesNotMatch(advisorMessages.innerHTML, /\[object Object\]/);
var buffButton = advisorMessages.innerHTML.match(/data-adv-apply-buff="(\d+)"/);
assert(buffButton);
advisorListeners.click({ target: {
  closest: function (selector) {
    return selector === "[data-adv-apply-buff]" ? { getAttribute: function () { return buffButton[1]; } } : null;
  }
} });
assert(current().inner.excavation);
assert(current().doping.hitBuffs.runeHit);
rec.buffs.forEach(function (buff) {
  assert.equal(current().doping.hitBuffs[buff.hitBuffId], true);
});
assert(state.getCalcState().hitBuffs.insightXL);
assert(host.innerHTML.includes('class="mb-modal-tab is-active" data-mb-doping-tab="hit"'));
console.log("PASS (f) advisor cap labels, live buff recommendations, apply button and persisted build/calc state");

var marketListeners = {};
var marketHost = {
  innerHTML: "",
  addEventListener: function (type, handler) { marketListeners[type] = handler; }
};
extraElements.marketWorkspace = marketHost;
views.push({ id: "view-market", hidden: true });
load("js/market-hub.js");
var market = sandbox.TWMarket;
var marketStorageKey = "tw_db_market_state_v1";
storage.setItem(marketStorageKey, JSON.stringify({ overrides: { mat_eclipse_stone: 99 } }));
market.init({ data: db.marketData });
assert.match(marketHost.innerHTML, /새 공용 시세가 반영되었습니다.*공용 최신 시세로 초기화/);

var marketProfile = state.exportBackup();
var anais = marketProfile.profiles.find(function (profile) { return profile.id === marketProfile.activeProfileId; });
anais.job = "아나이스";
anais.build = state.createDefaultBuildState(anais.job);
anais.build.presets[1].calcType = "MR";
storage.setItem(state.STORAGE_KEY, JSON.stringify(marketProfile));
state.load(db.quests);
assert(build.applySupportAquilusSet().applied > 0);
var buildCtx = sandbox.TWBuildCtx;
function eclipseRecommendation(slot) {
  var equipped = buildCtx.engine.getItemById(current().slots[slot].itemId);
  assert.match(equipped.name, /^\[E\] 眞-아퀼루스/);
  var recommendations = buildCtx.recommend.getSlotRecommendations(current(), slot);
  var gear = recommendations.filter(function (row) { return row.kind === "item"; });
  assert.equal(recommendations.length, 3, slot);
  assert(gear.filter(function (row) { return row.tierRank === 8; }).length <= 1, slot);
  assert(!gear.some(function (row) { return row.tierRank === 9; }), slot);
  var eclipse = gear.filter(function (row) { return row.tierRank === 7; });
  assert.equal(eclipse.length, 1, slot);
  assert.equal(recommendations[1], eclipse[0], slot);
  assert.equal(eclipse[0].role, "다음 단계", slot);
  assert.equal(eclipse[0].costEok, market.getGearBenchmarkPriceEok("이클립스", slot, "max"), slot);
  return eclipse[0];
}
["손목", "머리", "몸", "손", "다리"].forEach(eclipseRecommendation);
console.log("PASS market (a) Anais MR support gear: unique tiers, Eclipse in the next role, shared prices across five slots");

function changeMarketPrice(kind, key, value) {
  marketListeners.change({ target: { dataset: { mkBenchmark: kind, mkPriceKey: key }, value: value } });
}
var initialWrist = eclipseRecommendation("손목").costEok;
var revisedWrist = initialWrist + 17.25;
var refreshes = 0;
var buildRenders = 0;
var originalRefresh = sandbox.TWAdvisorChat.refresh;
var originalBuildRender = build.render;
sandbox.TWAdvisorChat.refresh = function () { refreshes++; return originalRefresh(); };
build.render = function () { buildRenders++; return originalBuildRender(); };
changeMarketPrice("gear", "이클립스|손목|max", String(revisedWrist));
assert.equal(JSON.parse(storage.getItem(marketStorageKey)).gearOverrides["이클립스|손목|max"], revisedWrist);
assert.equal(eclipseRecommendation("손목").costEok, revisedWrist);
assert.equal(advisor.getEffectiveCostsEok().eclipse_wrist, revisedWrist);
assert.equal(refreshes, 1);
assert.equal(buildRenders, 1);
assert.equal(advisor.getEffectiveCostsEok({ eclipse_wrist: 0 }).eclipse_wrist, 0);
assert.equal(advisor.getEffectiveCostsEok().eclipse_armor, market.getGearBenchmarkPriceEok("이클립스", "갑옷", "max"));
assert.equal(advisor.getEffectiveCostsEok().sacred_weapon, market.getGearBenchmarkPriceEok("세크리드", "무기", "max"));
changeMarketPrice("upgrade", "polish", "0.64");
assert.equal(market.getUpgradeCostEok("polish"), 0.64);
build.render = originalBuildRender;
sandbox.TWAdvisorChat.refresh = originalRefresh;
console.log("PASS market (b) live gear and upgrade overrides, advisor prices and custom price precedence");

market.setActiveSubTab("ledger");
build.init(Object.assign({}, db, { onOpenMarketPrices: function () { sandbox.TWNav.triggerRouteById("market-prices"); } }));
build.setActiveSubTab("loadout");
event("click", "data-mb-action", "", { mbAction: "open-slot-drawer", slot: "손목" });
assert.match(host.innerHTML, /data-mb-action="open-market-prices"/);
assert(host.innerHTML.includes("추정 ~" + revisedWrist + "억"));
event("click", "data-mb-action", "", { mbAction: "open-market-prices" });
assert.equal(market.getActiveSubTab(), "prices");
assert.equal(views[2].hidden, false);
assert.match(marketHost.innerHTML, /장비 완제품 기준가.*id="mkGearBenchmarkTable"/);
assert.match(marketHost.innerHTML, /id="mkDiscordSyncBadge"[^>]*>최근 디스코드 동기화 · 기록 없음/);
var resetButton = { dataset: { mkAction: "reset-overrides" }, closest: function (selector) {
  return selector === "[data-mk-action]" ? this : null;
} };
marketListeners.click({ target: resetButton });
assert.equal(market.getGearBenchmarkPriceEok("이클립스", "손목", "max"), initialWrist);
assert.equal(market.getUpgradeCostEok("polish"), db.marketData.upgradeCosts.polish);
assert.equal(JSON.parse(storage.getItem(marketStorageKey)).baseUpdatedAt, db.marketData.updatedAt);
assert.doesNotMatch(marketHost.innerHTML, /공용 최신 시세로 초기화/);
console.log("PASS market (c) Top 3 route, editable tables and Discord badge, version notice and reset");


// Use the same app loader with blocked file fetches and with live JSON.
sandbox.TWGraph = { buildQuestsMap: function () { return new Map(); } };
sandbox.auditLoadAllData().then(function (fileData) {
  assert.equal(fileData.advisorTargets, db.advisorTargets);
  var liveTargets = { targets: [{ id: "live-advisor-fixture" }] };
  sandbox.location.protocol = "https:";
  sandbox.fetch = function (url) {
    if (url !== "./data/advisor-targets.json") return Promise.reject(new Error("Fixture fetch blocked"));
    return Promise.resolve({ ok: true, json: function () { return Promise.resolve(liveTargets); } });
  };
  return sandbox.auditLoadAllData().then(function (liveData) {
    assert.equal(liveData.advisorTargets, liveTargets);
    console.log("PASS advisor-targets file fallback and HTTPS JSON data loading");
  });
}).catch(function (error) {
  console.error(error);
  process.exitCode = 1;
});

// Modal render contracts and coefficient integration.
var modalPreset = current();
var modalEval = build.evaluateBuild(modalPreset);
sandbox.TWBuildCtx.ui.specModal.open = true;
sandbox.TWBuildCtx.ui.specModal.tab = "pet_inner";
assert(sandbox.TWBuildCtx.modals.renderSpecModal(modalPreset, modalEval).includes('data-mb-inner="innerCoeff"'));
var prevInnerCoeff = modalPreset.inner.innerCoeff || 0;
modalPreset.inner.innerCoeff = prevInnerCoeff + 500;
assert.equal(build.evaluateBuild(modalPreset).totals.totalCoeff, modalEval.totals.totalCoeff + 500);
modalPreset.inner.innerCoeff = prevInnerCoeff;
sandbox.TWBuildCtx.ui.breakdownModal.open = true;
sandbox.TWBuildCtx.ui.breakdownModal.tab = "hit";
assert(sandbox.TWBuildCtx.modals.renderBreakdownModal(modalPreset, modalEval).includes('id="mbGroundHitTable"'));
assert.equal(db.calcHit.huntingGrounds.length, 41);
sandbox.TWBuildCtx.ui.breakdownModal.tab = "damage";
var modalDamageHtml = sandbox.TWBuildCtx.modals.renderBreakdownModal(modalPreset, modalEval);
assert(modalDamageHtml.includes('10부위 장비 계수 요약'));
assert(modalDamageHtml.includes('8대 배율 요약'));
assert(modalDamageHtml.includes('id="mbCustomOnekillHp"'));
assert.equal(sandbox.TWBuildCtx.modals.customHpResult(100, 100), '1킬 가능 ✓');
assert.equal(sandbox.TWBuildCtx.modals.customHpResult(100, 60), '2킬 (-40%)');
console.log('PASS modal coefficient, hunting table, damage summaries and custom HP');

var modalUi = sandbox.TWBuildCtx.ui;
var gearBefore;
var equipSlots = ["무기", "갑옷", "손목", "투구", "머리", "몸", "손", "다리"];
function clickBuildAction(action, details) {
  event("click", "data-mb-action", "", Object.assign({ mbAction: action }, details));
}
function clickPickerChip(attribute, key, value) {
  var data = {};
  data[key] = value;
  event("click", attribute, "", data);
}
function pressEscape() {
  var handled = false;
  documentListeners.keydown.forEach(function (handler) {
    handler({ key: "Escape", preventDefault: function () { handled = true; } });
  });
  assert(handled);
}

clickBuildAction("set-equip-layout", { layout: "grid" });
clickBuildAction("reset-tobe");
changeField("character", "아나이스");
changeField("calcType", "MR");
assert.equal(current().character, "아나이스");
assert.equal(current().calcType, "MR");
var presetFixture = state.getBuildState();
var fixtureSlot = presetFixture.presets[presetFixture.activePreset].slots["무기"];
var testAbilities = sandbox.TWBuildCtx.abilities.filter(function (ability) {
  return engine.isAbilityAllowedForSlot(ability, "무기");
});
var equippedAbility = testAbilities[0];
var selectableAbility = testAbilities.find(function (ability) {
  return ability.id !== equippedAbility.id && ability.group && ability.parsedAdd.length;
});
fixtureSlot.abilities[1] = { id: equippedAbility.id, addIdx: -1, addVal: 0 };
state.saveBuildState(presetFixture);
gearBefore = JSON.stringify(current().slots);
clickBuildAction("open-preset-tryon");
assert.equal(modalUi.presetTryOnModal.tier, "이클립스");
assert.equal(modalUi.presetTryOnModal.enchantMode, "primary_max");
assert(host.innerHTML.includes('id="mbPresetTryOnModal"'));
clickPickerChip("data-mb-pt-ench", "mbPtEnch", "none");
event("change", "data-mb-pt-keep", "", {}, { checked: false });
clickBuildAction("apply-preset-tryon");
assert.deepEqual(Object.keys(modalUi.tobe.slots), equipSlots.slice(3));
equipSlots.slice(3).forEach(function (slot) {
  var appliedSlot = modalUi.tobe.slots[slot];
  assert.equal(appliedSlot.enchantMode, "none");
  assert(appliedSlot.abilities.every(function (ab) { return ab.id === ""; }));
  assert(appliedSlot.options.every(function (op) { return op.id === ""; }));
});
assert.equal(JSON.stringify(current().slots), gearBefore);
clickBuildAction("reset-tobe");
clickBuildAction("open-preset-tryon");
clickPickerChip("data-mb-pt-ench", "mbPtEnch", "primary_max");
event("change", "data-mb-pt-keep", "", {}, { checked: true });
clickPickerChip("data-mb-pt-scope", "mbPtScope", "full");
clickBuildAction("apply-preset-tryon");
assert.equal(modalUi.presetTryOnModal.open, false);
assert.deepEqual(Object.keys(modalUi.tobe.slots), equipSlots);
equipSlots.forEach(function (slot) {
  var tobeSlot = modalUi.tobe.slots[slot];
  var item = engine.getItemById(tobeSlot.itemId);
  assert.equal(item.tier, "이클립스", slot);
  assert.equal(tobeSlot.enchantMode, "primary_max", slot);
  assert.equal(tobeSlot.enchP, item.maxStats["마법방어"] - item.baseStats["마법방어"], slot);
  assert(tobeSlot.enabled, slot);
  assert(!engine.isEventLikeItem(item) && item.name.indexOf("改-") !== 0, item.name);
});
assert.equal(engine.getItemById(modalUi.tobe.slots["무기"].itemId).subType, "핸드벨");
assert.equal(engine.getItemById(modalUi.tobe.slots["갑옷"].itemId).subType, "로브");
assert.equal(JSON.stringify(modalUi.tobe.slots["무기"].abilities), JSON.stringify(current().slots["무기"].abilities));
assert.equal(JSON.stringify(current().slots), gearBefore);
clickBuildAction("open-preset-tryon");
pressEscape();
assert.equal(modalUi.presetTryOnModal.open, false);
console.log("PASS Anais MR Eclipse eight-slot try-on, primary max, retained extensions and unchanged AS-IS");

var pickerList = { innerHTML: "", scrollTop: 0 };
var pickerSearch = { value: "", focusCount: 0, focus: function () { this.focusCount++; } };
extraElements.mbExtPickerList = pickerList;
extraElements.mbExtPickerSearch = pickerSearch;
var pickerOption = engine.getOptionById("opt_wep_033");
function openExt(kind, index) {
  clickBuildAction("open-ext-picker", { pickerKind: kind, slot: "무기", idx: String(index) });
  assert(host.innerHTML.includes('id="mbExtPickerSearch"'));
  assert(host.innerHTML.includes('id="mbSlotDrawer"'));
}
function searchExt(query) {
  pickerSearch.value = query;
  event("input", "id", query, {}, { id: "mbExtPickerSearch" });
}
function hasPick(html, id) {
  return html.includes('data-picker-id="' + id + '"');
}
["tobe", "asis"].forEach(function (mode) {
  clickBuildAction("open-slot-drawer", { slot: "무기", drawerMode: mode });
  assert(host.innerHTML.includes('data-picker-kind="ability"'));
  assert(!host.innerHTML.includes('data-mb-abil-field="id"'));
  assert(!host.innerHTML.includes('data-mb-opt-field="id"'));
  function editedSlot() {
    return mode === "tobe" ? modalUi.tobe.slots["무기"] : current().slots["무기"];
  }
  var untouched = mode === "tobe" ? JSON.stringify(current().slots) : JSON.stringify(modalUi.tobe.slots);
  var focusBefore = pickerSearch.focusCount;
  openExt("ability", 0);
  assert.equal(pickerSearch.focusCount, focusBefore + 1);
  assert(!hasPick(host.innerHTML, equippedAbility.id));
  var beforeSearch = host.innerHTML;
  searchExt("검색 결과 없음 테스트");
  assert(pickerList.innerHTML.includes("조건에 맞는 항목이 없습니다."));
  searchExt(selectableAbility.name);
  assert(hasPick(pickerList.innerHTML, selectableAbility.id));
  clickPickerChip("data-mb-ext-group", "mbExtGroup", selectableAbility.group);
  assert(hasPick(pickerList.innerHTML, selectableAbility.id));
  assert.equal(host.innerHTML, beforeSearch);
  assert.equal(pickerSearch.focusCount, focusBefore + 1);
  clickBuildAction("pick-ext-item", { pickerId: selectableAbility.id });
  assert.equal(editedSlot().abilities[0].id, selectableAbility.id);
  assert.equal(modalUi.extPickerModal.open, false);
  event("change", "data-mb-abil-field", "0", { mbSlot: "무기", mbAbilIdx: "0", mbAbilField: "addIdx" });
  assert.equal(editedSlot().abilities[0].addVal, selectableAbility.parsedAdd[0].max);
  assert(host.innerHTML.includes('data-mb-abil-field="addVal"'));
  clickBuildAction("clear-slot-ext", { pickerKind: "ability", slot: "무기", idx: "0" });
  assert.equal(editedSlot().abilities[0].id, "");
  assert.equal(editedSlot().abilities[1].id, equippedAbility.id);

  openExt("option", 0);
  beforeSearch = host.innerHTML;
  searchExt("일반 보스 몬스터");
  assert(hasPick(pickerList.innerHTML, pickerOption.id));
  clickPickerChip("data-mb-ext-grade", "mbExtGrade", "Normal");
  assert(!hasPick(pickerList.innerHTML, pickerOption.id));
  clickPickerChip("data-mb-ext-grade", "mbExtGrade", "Valuable");
  clickPickerChip("data-mb-ext-effect", "mbExtEffect", "명중");
  assert(!hasPick(pickerList.innerHTML, pickerOption.id));
  clickPickerChip("data-mb-ext-effect", "mbExtEffect", "딜·추피");
  assert(hasPick(pickerList.innerHTML, pickerOption.id));
  assert.equal(pickerSearch.value, "일반 보스 몬스터");
  assert.equal(host.innerHTML, beforeSearch);
  clickBuildAction("pick-ext-item", { pickerId: pickerOption.id });
  assert.equal(editedSlot().options[0].id, pickerOption.id);
  assert.equal(editedSlot().options[0].val, engine.parseOptionMeta(pickerOption).max);
  assert.equal(editedSlot().optionVal, editedSlot().options[0].val);
  assert.equal(modalUi.extPickerModal.open, false);
  event("change", "data-mb-opt-field", "2", { mbSlot: "무기", mbOptIdx: "0", mbOptField: "val" });
  assert.equal(editedSlot().options[0].val, 2);
  clickBuildAction("clear-slot-ext", { pickerKind: "option", slot: "무기", idx: "0" });
  assert.equal(editedSlot().options[0].id, "");
  assert.equal(editedSlot().optionId, "");
  assert.equal(editedSlot().optionVal, 0);
  openExt("option", 2);
  pressEscape();
  assert.equal(modalUi.extPickerModal.open, false);
  assert.equal(modalUi.slotDrawer.open, true);
  assert.equal(modalUi.slotDrawer.mode, mode);
  assert(host.innerHTML.includes('id="mbSlotDrawer"'));
  assert(!host.innerHTML.includes('id="mbExtPickerModal"'));
  assert.equal(mode === "tobe" ? JSON.stringify(current().slots) : JSON.stringify(modalUi.tobe.slots), untouched);
  clickBuildAction("close-slot-drawer");
});
clickBuildAction("set-equip-layout", { layout: "list" });
assert(host.innerHTML.includes('data-mb-abil-field="id"'));
assert(host.innerHTML.includes('data-mb-opt-field="id"'));
console.log("PASS AS-IS and TO-BE drawer search and partial filtering, select, edit, clear, ESC priority and legacy list");
