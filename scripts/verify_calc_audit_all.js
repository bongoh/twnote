// Exercise the public calculators and the delegated HUD event handlers in a local-only VM.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const listeners = {};
const pureStatWarning = { hidden: true, scrollCount: 0, scrollIntoView() { this.scrollCount++; } };
const host = {
  innerHTML: "",
  addEventListener(type, callback) { (listeners[type] ||= []).push(callback); },
  querySelector(selector) { return selector === "[data-mb-pure-stat-warning]" ? pureStatWarning : null; },
  querySelectorAll() { return []; }
};
const calcEvents = {};
const calcPicker = { ...host, addEventListener(type, fn) { (calcEvents[type] ||= []).push(fn); } };
const calcWorkspaceEvents = {};
const calcWorkspace = { ...host, addEventListener(type, fn) { (calcWorkspaceEvents[type] ||= []).push(fn); } };
const matrix = { innerHTML: "" };
const store = new Map();
const storage = { getItem: k => store.get(k) || null, setItem: (k,v) => store.set(k,v), removeItem: k => store.delete(k) };
const sandbox = { console, localStorage: storage, sessionStorage: storage, location: {protocol:"file:",hostname:""},
  document: { addEventListener() {}, getElementById: id => id === "buildWorkspace" ? host : id === "mbMatrixTableWrap" ? matrix : id === "calcMonsterPicker" ? calcPicker : id === "calcWorkspace" ? calcWorkspace : null, querySelectorAll: () => [], querySelector: () => null },
  setTimeout: () => 0, clearTimeout() {} };
sandbox.window = sandbox;
vm.createContext(sandbox);
function load(path) { vm.runInContext(fs.readFileSync(path,"utf8"),sandbox,{filename:path}); }
for (const file of ["items","monsters","quests","calc-damage","calc-phase-b","calc-hit","calc-buffs"]) load("data/"+file+".data.js");
for (const file of ["char-rules","state","calc-phase-b","calc-damage","calc","my-build"]) load("js/"+file+".js");
const { TWBuild: build, TWState: state, TW_FALLBACK_DATA: db } = sandbox;
state.load(db.quests);
build.init(db);
const current = () => state.getBuildState().presets[state.getBuildState().activePreset];
function event(type, attribute, value, dataset = {}) {
  const el = { dataset, value, closest: selector => dataset.mbStat && selector === "#mbSideDrawer" ? host : selector.includes("["+attribute+"]") ? el : null,
    hasAttribute: name => name === attribute, matches: selector => selector.includes("["+attribute+"]") };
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
function chooseInCalculator(id, mode) {
  const el = { dataset:{mbTargetMonster:"1"},value:id,closest:()=>el,hasAttribute:attr=>attr==="data-mb-target-monster" };
  calcEvents.change.forEach(handler=>handler({type:"change",target:el}));
  assert.equal(state.getCalcState().activeSubTab,mode);
  assert(calcPicker.innerHTML.includes('value="'+id+'" selected'));
}
chooseInCalculator("siokahn_forge_mob","onekill");
chooseInCalculator("siokahn_odin","damage");
chooseInCalculator("abandon_titan","damage");
assert(calcWorkspace.innerHTML.includes("계산 기준 미등록"));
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
sandbox.TWCalc.setActiveSubTab("hit");
assert(calcWorkspace.innerHTML.includes(db.calcHit.huntingGrounds.length + "종 프리셋"));
const expectedHit = build.evaluateBuild(current()).totals;
for (const mode of ["direct", "buff", "direct"]) {
  const button = { dataset: { action: "set-dex-mode", mode } };
  calcWorkspaceEvents.click.forEach(handler => handler({ target: { closest: selector => selector === "[data-action]" ? button : null } }));
  assert.equal(state.getCalcState().dexMode, mode);
  assert.equal(state.getCalcState().relicStat, 28);
  const summary = sandbox.TWCalc.calculateSummary();
  assert.equal(summary.totalAcc, expectedHit.acc, mode);
  assert.equal(summary.totalCrit, expectedHit.crit, mode);
}
console.log("PASS #1 dynamic preset count and HUD parity in both modes with relic, excavation and active buffs");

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
