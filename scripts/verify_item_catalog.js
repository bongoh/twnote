// Run the item catalog against the same generated data used by file previews.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const store = new Map();
const win = {
  localStorage: { getItem: (key) => store.get(key) || null, setItem: (key, value) => store.set(key, value) },
  document: { getElementById: () => null }
};
win.window = win;
vm.createContext(win);
function run(file) {
  vm.runInContext(fs.readFileSync(file, "utf8"), win, { filename: file });
}
for (const file of ["quests", "items", "calc-phase-a", "calc-phase-b", "item-catalog", "guide-data", "glossary-drops", "market-data", "monsters", "info-skills", "calc-inner", "sim-data", "info-pages"]) {
  run("data/" + file + ".data.js");
}
for (const file of ["char-rules", "item-catalog", "item-planner", "state", "calc-phase-a", "calc-inner", "global-search", "item-detail", "item-inventory", "item-encyclopedia"]) {
  run("js/" + file + ".js");
}
const data = win.TW_FALLBACK_DATA;
const catalog = win.TWItemCatalog;
const planner = win.TWItemPlanner;
const state = win.TWState;
catalog.init(data, data.quests);
win.TWGlobalSearch.init(data);
state.load(data.quests);
const generated = JSON.parse(JSON.stringify(data.itemCatalog));
assert.deepEqual(generated, require("../data/item-catalog.json"));
delete generated.generatedIcons;
delete generated.generatedIds;

const materialId = catalog.find("가공된 달의 광물").id;
const abilityId = "ability:ab_상_마력_증폭";
const localIcons = [abilityId, materialId].map((id) => {
  const entry = catalog.get(id);
  assert(entry && fs.existsSync("assets/images/" + entry.icon), id);
  return [entry.icon, entry.iconMatch];
});
assert.equal(localIcons[0][1], "shared");
assert.equal(localIcons[1][1], "exact");
catalog.init({ ...data, itemCatalog: generated }, data.quests);
assert.deepEqual([abilityId, materialId].map((id) => {
  const entry = catalog.get(id);
  return [entry.icon, entry.iconMatch];
}), localIcons);
console.log("PASS generated ability and normalized material icons in file and HTTP catalogs");


const entries = catalog.search("").map((result) => result.entry);
assert.equal(new Set(entries.map((entry) => entry.id)).size, entries.length);
for (const target of catalog.targets()) {
  for (const material of target.materials) {
    assert(catalog.get(material.itemId));
    assert(catalog.get(material.itemId).uses.some((use) => use.target.id === target.id));
  }
}
for (const entry of entries.filter((e) => !e.original || ["ability", "monster", "skill"].includes(e.original.type))) {
  assert(catalog.search(entry.name).some((result) => result.entry.id === entry.id), entry.id);
}
for (const [query, id] of [
  ["융합된 기운", "item:융합된기운"], ["ㅇㅎㄷㄱㅇ", "item:융합된기운"],
  ["고대 기사의 무기 파편", "item:고대기사의무기파편"],
  ["경정", "item:경험의정수"], ["로카고스", "monster:lost_island_p1_lokagos"]
]) {
  assert(win.TWGlobalSearch.search(query).some((result) => result.action.target === id), query);
}
assert(win.TWGlobalSearch.search("디소넌스").some((result) => result.action.target.startsWith("skill:")));
assert(win.TWGlobalSearch.search("아퀼루스 핸드벨").some((result) => result.action.target === "ext_item_31"));
console.log("PASS catalog IDs, reverse relationships, exact search, aliases and initials");

const fused = catalog.find("융합된 기운");
const profile = state.getActiveProfile();
profile.itemPlan = planner.normalize({
  goals: { "quest:awakening_4": 1, "quest:awakening_5": 1 },
  inventory: { [fused.id]: { bag: 1, locked: true, favorite: true, note: "5차 예정" } },
  group: "테스트 룬"
});
let row = planner.requirements(profile, catalog).get(fused.id);
assert.equal(row.need, 4);
let measured = planner.assessment(fused, profile, row);
assert.equal(measured.missing, 3);
assert.equal(measured.cost, null);
assert.equal(measured.action, "보호 잠금");
delete profile.itemPlan.goals["quest:awakening_4"];
assert.equal(planner.requirements(profile, catalog).get(fused.id).need, 4);
profile.completedIds.push("awakening_4");
row = planner.requirements(profile, catalog).get(fused.id);
assert.equal(row.need, 3);
assert.equal(planner.assessment(fused, profile, row).missing, 2);
assert.match(win.TWItemEncyclopedia.advisor("융합된 기운 몇 개 필요해?").html, /부족 2개/);

const era = catalog.find("고대 기사의 무기 파편");
profile.itemPlan.goals["recipe:무기:어비스 무기"] = 1;
profile.itemPlan.inventory[era.id] = { bag: 2 };
const mats = planner.requirements(profile, catalog);
assert.equal(mats.get(era.id).need, 5);
assert.equal(planner.assessment(era, profile, mats.get(era.id), { man: 100 }).cost, 300);
assert.equal(mats.get(catalog.find("아크론 혈투의 증표(100)").id).need, 100);
assert.equal(planner.assessment(era, { itemPlan: planner.normalize() }, mats.get(era.id)).missing, null);
profile.itemPlan.inventory[fused.id].locked = false;
profile.itemPlan.inventory[fused.id].bag = 5;
measured = planner.assessment(fused, profile, row);
assert.equal(measured.surplus, 2);
assert.equal(measured.disposal.length, 0);
const verified = { ...fused, facts: { usageReviewed: true, reacquirable: true, trade: { playerTrade: true } } };
assert.equal(planner.assessment(verified, profile, row).disposal.length, 0);
assert.equal(planner.assessment(verified, { ...profile, completedIds: ["awakening_4", "awakening_5"] }, row).disposal[0], "거래");

state.getState().itemShared = planner.normalizeGroups({ "테스트 룬": { [fused.id]: 2 } });
const clone = state.duplicateProfile(profile.id);
assert.equal(planner.profileItems(clone).inventory[fused.id], undefined);
const backup = JSON.parse(JSON.stringify(state.exportBackup()));
store.clear();
state.importBackup(backup);
assert.equal(state.getProfiles()[0].itemPlan.inventory[fused.id].note, "5차 예정");
assert.equal(state.getState().itemShared["테스트 룬"][fused.id], 2);
assert.equal(state.getProfiles()[0].itemPlan.goals["quest:awakening_5"], 1);
assert.equal(planner.profileItems(state.getActiveProfile()).inventory[fused.id], undefined);
state.importBackup({ schemaVersion: state.getState().schemaVersion, profiles: [{ id: "old", name: "이전 저장" }] });
assert.equal(Object.keys(state.getActiveProfile().itemPlan.inventory).length, 0);
console.log("PASS quest requirements, quantities, pricing, disposal, profile separation and backup");

const recipe = catalog.target("recipe:무기:어비스 무기");
const recipeProfile = { itemPlan: planner.normalize({ inventory: { [era.id]: { bag: 2 } } }) };
const calc = { fromIdx: recipe.index, steps: [{ idx: recipe.index, fromName: recipe.fromName, materials: [{ name: era.name, count: 5, unitMan: 100 }] }] };
const cost = planner.recipeCost(calc, recipeProfile, catalog);
assert.equal(cost.subtotal, 300);
assert.equal(cost.missingStock, 0);
assert.equal(cost.unknown, 0);
assert.equal(planner.recipeCost(calc, { itemPlan: planner.normalize() }, catalog).missingStock, 1);
assert.equal(planner.recipeCost({ fromIdx: 0, steps: [{ idx: 0, materials: [{ name: era.name, count: 5, unitMan: null }] }] }, recipeProfile, catalog).unknown, 1);
console.log("PASS equipment calculator stock and unknown cost");
console.log(entries.length + " catalog entries, " + catalog.targets().length + " goal targets");

const gold = catalog.find("금관장식");
const npc = catalog.get("npc:말콤");
assert(npc.original.data.some((offer) => offer.entry.id === gold.id && offer.source.inputQty === 10));
assert(catalog.find("카타콤 훈장").exchanges.some((link) => link.output === gold.id));
assert(catalog.get("monster:catacomb_nyx").directDrops.has(catalog.find("추천 인퍼널 선택 상자").id));
for (const entry of entries) {
  for (const source of entry.sources) {
    if (source.monsterIds) source.monsterIds.forEach((id) => assert(catalog.get("monster:" + id), id));
    if (source.input) assert(catalog.find(source.input));
  }
}
const emotion = catalog.find("감정의 코어 조각");
assert.equal(planner.shareable(emotion), false);
assert.equal(planner.shareable(catalog.find("소울 포인트")), false);
assert.equal(planner.shareable(catalog.find("발굴지 조합 조각")), false);
console.log("PASS official NPC, exchange ingredients, monster reverse links, and rune restrictions");

const ally = (id, owned, requested) => ({
  id, itemPlan: planner.normalize({
    group: "공유", goals: { "quest:awakening_5": 1 },
    inventory: { [fused.id]: { bag: owned } }, allocations: { [fused.id]: requested }
  })
});
const firstAlly = ally("first", 1, 4);
const secondAlly = ally("second", 0, 4);
const noStock = ally("unentered", null, 3);
const otherGroup = ally("other", 0, 4);
otherGroup.itemPlan.group = "다른 그룹";
const allocationState = {
  profiles: [noStock, firstAlly, secondAlly, otherGroup],
  itemShared: { 공유: { [fused.id]: 5, [emotion.id]: 100 } }
};
let pool = planner.allocate(allocationState, catalog, "공유");
assert.equal(pool.get(fused.id).assigned.get("first"), 3);
assert.equal(pool.get(fused.id).assigned.get("second"), 2);
assert.equal(pool.get(fused.id).assigned.has("unentered"), false);
assert.equal(pool.get(fused.id).assigned.has("other"), false);
assert.equal(pool.get(fused.id).available, 0);
assert.equal(pool.has(emotion.id), false);
const secondNeed = planner.requirements(secondAlly, catalog).get(fused.id);
assert.equal(planner.assessment(fused, secondAlly, secondNeed, { man: 100 }, 2).cost, 200);
firstAlly.completedIds = ["awakening_5"];
pool = planner.allocate(allocationState, catalog, "공유");
assert.equal(pool.get(fused.id).assigned.get("second"), 4);
assert.equal(pool.get(fused.id).available, 1);
allocationState.itemShared.공유[fused.id] = 2;
assert.equal(planner.allocate(allocationState, catalog, "공유").get(fused.id).assigned.get("second"), 2);
assert.equal(secondAlly.itemPlan.inventory[fused.id].bag, 0);
console.log("PASS shared allocation priority, overbooking, group isolation and released stock");

const inner = win.TWCalcInner;
const innerOptions = state.createDefaultInnerCalcState();
innerOptions.enabled = { core: true, relic: true, siena: true, soulLink: true, excavation: true, eta: true, homework: false };
innerOptions.eta = { fromLv: 4, toLv: 6 };
innerOptions.soulLink.items[0] = { enabled: true, from: 1, to: 5 };
innerOptions.excavation = { tier: "mid", statFrom: 0, statTo: 11, accFrom: 0, accTo: 0, critFrom: 0, critTo: 0, dailyPieces: 12 };
const innerGoal = inner.makeItemGoal(innerOptions);
const calculation = inner.calculateAll(innerOptions);
assert.equal(innerGoal.directSeedMan, calculation.totals.directSeedMan);
assert.equal(innerGoal.elso, Math.round(calculation.totals.totalElso));
assert(innerGoal.materials.some((m) => m.name === "발굴지 조합 조각" && m.estimated));
const snapshotProfile = { itemPlan: planner.normalize() };
snapshotProfile.itemPlan.innerGoal = planner.innerSnapshot(innerGoal, catalog);
snapshotProfile.itemPlan.goals["eta:4"] = 1;
const essence = catalog.find("경험의 정수");
assert.equal(planner.requirements(snapshotProfile, catalog).get(essence.id).need, Math.round(calculation.mats.exp_essence));
snapshotProfile.itemPlan.completed["inner:calculator"] = true;
assert.equal(planner.requirements(snapshotProfile, catalog).get(essence.id).need, 100);
secondAlly.itemPlan.innerGoal = planner.innerSnapshot(innerGoal, catalog);
state.importBackup(JSON.parse(JSON.stringify({ profiles: [secondAlly], itemShared: allocationState.itemShared })));
assert.equal(state.getActiveProfile().itemPlan.innerGoal.etaTo, 6);
assert.equal(state.getActiveProfile().itemPlan.allocations[fused.id], 4);
console.log("PASS inner calculator parity, saved range, Eta deduplication, completion and backup");

const owner = ally("bulk", 9, 0);
owner.itemPlan.inventory[fused.id].note = "memo";
const groupStock = { [fused.id]: 7 };
const input = '\uFEFF아이템명\t수량\r\n융합된 기운\t3\r\n경정\t1,000';
let preview = planner.previewBulk(input, catalog, owner, groupStock, "bag");
assert.equal(preview.errors.length, 0);
assert.equal(preview.rows[0].before, 9);
assert.equal(preview.rows[1].quantity, 1000);
assert.equal(owner.itemPlan.inventory[fused.id].bag, 9);
assert(planner.applyBulk(preview, owner.itemPlan, groupStock, "bag", "2027-01-01"));
assert.equal(owner.itemPlan.inventory[fused.id].bag, 3);
assert.equal(owner.itemPlan.inventory[fused.id].note, "memo");
assert.equal(groupStock[fused.id], 7);
preview = planner.previewBulk('"융합된 기운",0\n감정의 코어 조각,3', catalog, owner, groupStock, "shared");
assert.equal(preview.errors.length, 1);
assert.equal(planner.applyBulk(preview, owner.itemPlan, groupStock, "shared", ""), false);
assert.equal(groupStock[fused.id], 7);
preview = planner.previewBulk('"융합된 기운",0', catalog, owner, groupStock, "shared");
assert(planner.applyBulk(preview, owner.itemPlan, groupStock, "shared", "2027-01-01"));
assert.equal(groupStock[fused.id], 0);
assert.equal(planner.previewBulk("경정,1\n경험의 정수,2\n환상초,-1\n시트린,2e2\n아크론 혈투의 증표(100),1", catalog, owner, groupStock, "storage").errors.length, 4);
console.log("PASS CSV/TSV preview, duplicate/invalid/blocked rows, atomic commit, and per-location quantities");
