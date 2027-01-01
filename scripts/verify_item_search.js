const { assert, win, data, catalog } = require("./item-test-fixture");
const search = win.TWGlobalSearch;
let opened;
win.TWItemEncyclopedia.open = id => { opened = id; };
search.init({ ...data, onOpenItem: id => { opened = id; }, onSelectQuest: id => { opened = id; } });
const recipeNames = new Set(Object.values(data.calcPhaseB.equipment.recipes).flatMap(rows => rows.flatMap(row => row.materials.map(m => m.name))));
const questNames = new Set(data.quests.flatMap(q => q.requiredItems.map(m => m.name)));
const skillNames = new Map();
for (const c of data.infoSkills) c.skills.forEach((s, i) => {
  if (!skillNames.has(s.name)) skillNames.set(s.name, []);
  skillNames.get(s.name).push("skill:" + c.charId + ":" + (s.skillCode || i) + ":" + catalog.key(s.name));
});
const groups = {
  제작재료: [...recipeNames].map(name => [name, [catalog.find(name).id]]),
  퀘스트준비물: [...questNames].map(name => [name, [catalog.find(name).id]]),
  어빌리티: data.abilities.map(e => [e.name, ["ability:" + e.id]]),
  스킬고유명: [...skillNames],
  몬스터: data.monsters.monsters.map(e => [e.name, ["monster:" + e.id]])
};
for (const [label, cases] of Object.entries(groups)) {
  let links = 0;
  for (const [name, ids] of cases) {
    const results = search.search(name, "all");
    for (const id of new Set(ids)) {
      const found = results.find(r => r.action.type === "catalog" && r.action.target === id);
      assert(found, label + " " + name + " → " + id);
      opened = null;
      search.runAction(found.action);
      assert.equal(opened, id);
      links++;
    }
  }
  console.log("PASS", label, cases.length + "/" + cases.length, links + " IDs");
}
const words = ["융합된 기운","변질된 겨울의 핵","차가운 열기의 돌","수호자의 영혼석","심연의 핵","고대 기사의 무기 파편","요새 수호자의 보석 파편","아크론 혈투의 증표","경험의 정수","경정","환상초","시트린","고대 정령의 예리한 칼날","디소넌스","로카고스"];
for (const query of words) {
  const name = query === "경정" ? "경험의 정수" : query;
  assert(search.search(query, "all").some(r => r.action.type === "catalog" && r.title.includes(name)), query);
}
for (const [entry, cat] of [[data.items[30], "item"], [data.quests[0], "quest"]]) {
  const hit = search.search(entry.name, cat).find(r => r.action.target === entry.id);
  assert(hit);
  search.runAction(hit.action);
  assert.equal(opened, entry.id);
}
console.log("PASS 15 keywords and legacy routes");
win.TWAsset = { resolveImageUrl: path => "./assets/images/" + encodeURI(path) };
assert.match(win.TWItemEncyclopedia.iconHtml(catalog.find("시트린")), /<img alt=""/);
assert.match(win.TWItemEncyclopedia.iconHtml({ icon: "https://example.com/image.png" }), /ic-icon-fallback/);
assert(catalog.get("npc:키키").original.data.some(offer => offer.entry.name === "시트린"));
assert(catalog.get("monster:emotion_chamber").directDrops.has(catalog.find("힌덴의 가루").id));
console.log("PASS local icon rendering, fallback, NPC and monster links");
