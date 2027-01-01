const { assert, win, catalog, planner, state } = require("./item-test-fixture");
const entry = catalog.find("경험의 정수");
const profile = state.getActiveProfile();
profile.itemPlan = planner.normalize({ inventory: { [entry.id]: { bag: 5 } } });
const row = { need: 3, unknown: [] };
assert.equal(planner.assessment(entry, profile, row).surplus, 2);
assert.equal(planner.assessment(entry, profile, row).disposal.length, 0);
for (const [flag, expected] of [["playerTrade","TRADE_CANDIDATE"],["npcSell","SELL_CANDIDATE"],["dismantle","DISMANTLE_CANDIDATE"]]) {
  const verified = { ...entry, facts: { trade: { [flag]: true }, reacquirable: true, usageReviewed: true } };
  assert.equal(planner.assessment(verified, profile, null).status, expected);
  verified.facts.reacquirable = null;
  assert.equal(planner.assessment(verified, profile, null).status, "REVIEW_REQUIRED");
  assert.equal(planner.assessment(verified, profile, null).disposal.length, 0);
}
const fused = catalog.find("융합된 기운");
assert.equal(planner.assessment(fused, profile, null).status, "KEEP_REQUIRED");
assert.equal(planner.assessment(entry, profile, row).status, "KEEP_FOR_PLAN");
assert.equal(planner.assessment({ ...entry, facts: { reacquirable: false } }, profile, null).status, "KEEP_RECOMMENDED");
const patterns = {
 item_lookup: "경험의 정수", item_source: "경험의 정수 어디서 나와?", item_usage: "경험의 정수 사용처",
 item_keep_or_sell: "경험의 정수 팔아도 돼?", item_inventory: "경험의 정수 보유량",
 item_missing: "경험의 정수 부족량", item_farming: "경험의 정수 파밍",
 item_purchase: "경험의 정수 시세", item_craft_plan: "고대 기사의 무기 파편 제작"
};
for (const [intent, query] of Object.entries(patterns)) {
  const reply = win.TWItemEncyclopedia.advisor(query);
  assert.equal(reply.intent, intent);
  assert.match(reply.html, /data-item-entry=/);
  assert.match(reply.html, /data-item-nav="item-stock"/);
  assert.match(reply.html, /data-item-nav="add-plan"/);
  if (query.includes("경험의 정수")) {
    assert.match(reply.html, /data-item-nav="market" data-item-target="mat_exp_essence"/);
    assert.match(reply.html, /data-item-nav="item-source"/);
  }
}
console.log("PASS CASE 4–5, seven decision codes, nine intents and routed buttons");
assert.match(win.TWItemEncyclopedia.advisor("어비스 무기 만들려면 뭐가 필요해?").html, /recipe:무기:어비스 무기/);
