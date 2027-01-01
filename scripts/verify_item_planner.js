const { assert, win, data, catalog, planner, state } = require("./item-test-fixture");
const profile = state.getActiveProfile();
const fused = catalog.find("융합된 기운");
const part = catalog.find("고대 기사의 무기 파편");
const sourceId = "recipe:무기:어비스 무기";
profile.itemPlan = planner.normalize({
 goals: { "quest:awakening_4": 1, "quest:awakening_5": 1, [sourceId]: 1 },
 inventory: { [fused.id]: { bag: 1 }, [part.id]: { bag: 2 } }
});
let rows = planner.requirements(profile, catalog);
assert.equal(rows.get(fused.id).need, 4);
assert.equal(planner.assessment(fused, profile, rows.get(fused.id)).missing, 3);
profile.completedIds.push("awakening_4");
rows = planner.requirements(profile, catalog);
assert.equal(rows.get(fused.id).need, 3);
assert.equal(planner.assessment(fused, profile, rows.get(fused.id)).missing, 2);
assert.equal(planner.assessment(fused, profile, rows.get(fused.id)).cost, null);
win.TWCalcPhaseB.setData(data.calcPhaseB);
const cost = win.TWCalcPhaseB.calculateEquipment({ equipment: { part: "무기", fromIdx: 2, toIdx: 3, prices: { [part.name]: 100 } } });
const material = cost.steps[0].materials.find(m => m.name === part.name);
assert.equal(material.count, rows.get(part.id).need);
assert.equal(planner.assessment(part, profile, rows.get(part.id), { man: material.unitMan }).missing, 3);
assert.equal(planner.recipeCost(cost, profile, catalog).subtotal, 300);
console.log("PASS CASE 1–3, completed quests, actual equipment calculator and unknown price");
