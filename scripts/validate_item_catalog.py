#!/usr/bin/env python3
"""Validate the curated catalog, links and published assets."""
import json
from pathlib import Path
ROOT = Path(__file__).resolve().parents[1]

def load(name):
    return json.loads((ROOT / "data" / (name + ".json")).read_text(encoding="utf-8"))

catalog = load("item-catalog")
quests = {q["id"] for q in load("quests")}
monsters = {m["id"] for m in load("monsters")["monsters"]}
ids = set()
for item in catalog["facts"]:
    assert item["id"] not in ids, item["id"]
    ids.add(item["id"])
    flags = list(item.get("trade", {}).values())
    flags.extend(item.get(k) for k in ("reacquirable", "usageReviewed", "criticalQuestItem"))
    assert all(v is None or type(v) is bool for v in flags), item["id"]
    for source in item["sources"]:
        assert source["url"].startswith("https://"), source
        assert source.get("questId", "") in quests | {""}, source
        assert set(source.get("monsterIds", ())) <= monsters, source
        assert "inputQty" not in source or (source.get("input") and type(source["inputQty"]) is int and source["inputQty"] > 0), source
for icon in catalog["icons"].values():
    path = Path(icon)
    assert not path.is_absolute() and ".." not in path.parts, icon
    if not (ROOT / "assets/images" / path).is_file():
        if path.parts[0] == "calc":
            print("INFO optional local icon missing:", icon)
        else:
            raise AssertionError(icon)
print(f"PASS {len(ids)} curated IDs, {len(catalog['icons'])} icons, 0 broken references")
