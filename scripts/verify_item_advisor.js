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

const surplusCases = [
  [{ playerTrade: true }, "잉여 거래소 판매 검토"],
  [{ market: true }, "잉여 거래소 판매 검토"],
  [{ playerTrade: false, accountStorage: true }, "잉여 부캐(룬 창고) 이관 권장"],
  [{ playerTrade: false, accountStorage: false }, "본캐 귀속 잉여 — 자체 소모·교환 검토"],
  [{ playerTrade: null, accountStorage: null }, "잉여 2개 — 인게임 툴팁(거래/룬창고) 확인 필요"]
];
for (const [trade, label] of surplusCases) {
  const result = planner.assessment({ ...entry, facts: { trade } }, profile, row, { man: 20 });
  assert.equal(result.excess.label, label);
  assert.equal(result.excess.recovery, trade.playerTrade || trade.market ? 40 : undefined);
}
assert.equal(planner.assessment(entry, profile, { need: 6, unknown: [] }).excess, null);
assert.equal(planner.assessment(entry, profile, { need: 3, unknown: ["미확인"] }).excess, null);
assert.equal(planner.assessment(entry, profile, row, { man: 0 }).excess.recovery, undefined);
profile.itemPlan.inventory[entry.id].locked = true;
assert.equal(planner.assessment(entry, profile, row).excess, null);
profile.itemPlan.inventory[entry.id].locked = false;

profile.itemPlan.group = "공용";
const alt = state.duplicateProfile(profile.id);
alt.name = "보조 루시안";
alt.itemPlan = planner.normalize({ group: "공용", goals: { "eta:1": 1 }, inventory: { [entry.id]: { bag: 0 } } });
state.setActiveProfile(profile.id);
state.setItemTooltip(entry.id, "playerTrade", false);
state.setItemTooltip(entry.id, "accountStorage", true);
assert.match(win.TWItemEncyclopedia.advisor("경험의 정수 팔아도 돼?").html, /보조 루시안/);
alt.itemPlan.group = "다른 룬";
assert.doesNotMatch(win.TWItemEncyclopedia.advisor("경험의 정수 팔아도 돼?").html, /보조 루시안/);

const questItem = catalog.find("정화의 물약");
const linkedQuest = catalog.quest("gaiden_5");
profile.itemPlan.inventory[questItem.id] = { bag: 2 };
assert(questItem.uses.some(use => use.target.quest.id === linkedQuest.id));
assert.equal(planner.assessment(questItem, profile, null).status, "KEEP_REQUIRED");
state.toggleComplete(linkedQuest);
const complete = planner.assessment(questItem, profile, null);
assert.match(win.TWItemDetail.decision(questItem, complete, String), /퀘스트 완료 잉여/);
state.setItemTooltip(questItem.id, "accountStorage", true);
assert.equal(planner.assessment(questItem, profile, null).questSurplus, "부캐 전달 가능");
state.setItemTooltip(questItem.id, "accountStorage", false);
assert.equal(planner.assessment(questItem, profile, null).questSurplus, "퀘스트 완료 후 정리 검토");
const extraQuest = catalog.target("quest:ep3_ch2");
assert.equal(planner.assessment({ ...questItem, uses: questItem.uses.concat({ target: extraQuest }) }, profile, null).status, "KEEP_REQUIRED");
assert.equal(planner.assessment({ ...questItem, exchanges: [{}] }, profile, null).questSurplus, "");
assert.equal(planner.assessment(catalog.find("상실의 조각"), profile, null).status, "KEEP_REQUIRED");
assert(catalog.find("발굴지 광물").facts.warnings.some(warning => /퇴장 시 즉시 소멸/.test(warning)));
assert.equal(catalog.find("딸기 주스").uses[0].target.quest.id, "ep3_ch2");

for (const [name, kind, pattern] of [
  ["신 시오칸하임 코어 재료 상자", "main_char_only", /본캐 고정 수령 필수/],
  ["[E] +14 인챈트 주문서 상자", "hold_timing", /적정 구간 대기[\s\S]*만료 3~7일/],
  ["가공된 광물 선택 상자", "open_for_seed", /즉시 개봉/],
  ["[E] 어비스 코어 강화/진화 1회권(진화 4단계)", "expire_soon", /기간제 만료 주의/]
]) {
  const item = catalog.find(name);
  assert.equal(item.facts.boxAction, kind);
  assert.match(win.TWItemDetail.boxTiming(item), pattern);
}
assert(catalog.marketDrops("mat_exp_essence").some(drop => drop.itemId === entry.id && drop.source.dropGrade === "steady"));
assert(entry.sources.some(source => source.dropMarketId === "mat_exp_essence" && source.dropAction === "직접 사용"));
console.log("PASS Batch 02 surplus split, same-rune shortfall, quest completion, four timing badges and market cross-links");
