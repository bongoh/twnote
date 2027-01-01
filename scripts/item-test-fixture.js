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
for (const file of ["char-rules", "item-catalog", "item-planner", "state", "calc-phase-a", "calc-inner", "global-search", "item-detail", "item-inventory", "item-encyclopedia", "market-hub", "calc-phase-b"]) {
  run("js/" + file + ".js");
}
const data = win.TW_FALLBACK_DATA;
const catalog = win.TWItemCatalog;
const planner = win.TWItemPlanner;
const state = win.TWState;
catalog.init(data, data.quests);
win.TWGlobalSearch.init(data);
state.load(data.quests);
module.exports = { assert, win, data, catalog, planner, state, store };
