"""Index item identity and provenance from structured repository data."""
import json
import re

from item_intel import item_key, official_url

BUFF_ITEM = re.compile(r"포션|비약|물약|음료|신단|선령지채|이자벨|스크롤|에오스의 파편|심장|군고구마|증표|도장|참 잘했어요|부스터|조언의 꽃|부적|네잎클로버|윙 크리스탈|치료제|회피의 쿠키")
NON_ITEM = re.compile(r"^펫 스킬|^룬 스킬|^몬스터 카드|^칭호\(|^카드\s*\(|^투구 부가")
PROSE_ITEMS = {
    "calc-phase-a": ("상속서",),
    "calc-phase-b": ("장비 강화석",),
    "guide-data": ("특별한 긴급 치료제", "회피의 쿠키", "초보자용 부활 포션(100%)", "하얀 외치기 뿔피리", "회랑의 인장", "식물 상자",
                   "에타 인크립트", "신조의 눈물", "이클립스 코어 상자", "신조 강화권",
                   "카오스 포션", "바이올렛 허브", "정복의 훈장", "승리의 훈장"),
    "newbie-guide": ("장비 강화석", "정제된 주속성 앰플",
                    "프로즌 무기 상자", "황금 경단", "신속 포션", "불완전 시엔", "퇴마사의 은총"),
}


def build_intel(data, catalog, items, abilities):
    records = {}
    facts = {}
    names = {}
    known = set()
    labels = {}
    for row in catalog["facts"]:
        names[row["id"]] = row["name"]
        known.add(row["id"])
    for prefix, rows in (("gear:", items), ("ability:", abilities)):
        for row in rows:
            key = item_key(row["name"])
            item_id = prefix + row["id"]
            names[item_id] = row["name"]
            labels[key] = item_id
            known.add(item_id)

    def add(name, category, source, evidence, measured=False, register=False, icon=None):
        if not isinstance(name, str) or not name.strip() or " / " in name or name == "능력 강화":
            return
        key = item_key(name)
        item_id = labels.get(key, "item:" + key) if register else "item:" + key
        names.setdefault(item_id, name)
        record = {"dataset": source, "evidence": evidence}
        existing = facts.setdefault(item_id, {})
        refs = existing.setdefault("datasetEvidence", [])
        if record not in refs:
            refs.append(record)
        if measured:
            existing.setdefault("verification", {"status": "measured"})
        if register and item_id not in known:
            records.setdefault(item_id, {"id": item_id, "name": name, "category": category})
            if icon and (data.parent / "assets" / "images" / icon).is_file() and not records[item_id].get("icon"):
                records[item_id]["icon"] = icon
        else:
            known.add(item_id)

    def load(name, fallback=None):
        path = data / (name + ".json")
        return json.loads(path.read_text(encoding="utf-8")) if path.exists() else fallback

    for row in items:
        item_id = "gear:" + row["id"]
        event = row.get("isEvent") is True or row["name"].startswith("[E]")
        if "unverifiedMaxStats" not in row:
            facts[item_id] = {"verification": {"status": "measured"},
                              "datasetEvidence": [{"dataset": "items.json", "evidence": row["name"] + " — 장비 스탯 레코드"}]}
        if event:
            props = facts.setdefault(item_id, {})
            props.update({"trade": {"playerTrade": False, "market": False}, "timeLimited": True,
                          "warnings": ["기간제 지원·이벤트 장비입니다. 만료 시점을 게임에서 확인하세요."]})
            props.setdefault("datasetEvidence", []).append({
                "dataset": "items.json", "evidence": row["name"] + " — [E] / isEvent 적용 범위"})

    for row in catalog["facts"]:
        sources = [s for s in row["sources"] if official_url(s.get("url", "")) and s.get("evidence")]
        if official_url(row.get("tradeSource", "")):
            sources.append({"url": row["tradeSource"], "date": row.get("lastVerifiedAt")})
        if sources:
            checks = [s["date"] for s in sources if s.get("date")]
            check = {"status": "official", "sources": [{"url": url} for url in sorted({s["url"] for s in sources})]}
            if checks:
                check["lastVerifiedAt"] = max(checks)
            facts[row["id"]] = {"verification": check}
        for source in row["sources"]:
            if source.get("input"):
                name = source["input"]
                names.setdefault("item:" + item_key(name), name)
                known.add("item:" + item_key(name))

    phase_a = load("calc-phase-a")
    phase_b = load("calc-phase-b")
    guide = load("guide-data")
    for quest in load("quests"):
        for row in quest.get("requiredItems", []):
            add(row["name"], "퀘스트 준비물", "quests.json", quest["name"] + " — " + row["name"], True)
    for row in phase_a["eta"]["materials"]:
        add(row["name"], "에타 재료", "calc-phase-a.json", row["name"], True)
    for steps in phase_b["equipment"]["recipes"].values():
        for step in steps:
            for row in step["materials"]:
                name = row["name"]
                add(name, "장비 제작 재료", "calc-phase-b.json", name, True)
                unit = catalog.get("recipeUnits", {}).get(name)
                if unit:
                    add(unit["name"], "장비 제작 재료", "calc-phase-b.json", name, True)
    inner = load("calc-inner")
    inner_js = (data.parent / "js" / "calc-inner.js").read_text(encoding="utf-8")
    for key, name in re.findall(r'\{ key: "([^"]+)", label: "([^"]+)", unit:', inner_js):
        if key in inner["defaultPricesMan"]:
            add(name, "내실 성장 재료", "calc-inner.json", f"{key} — {name} (calc-inner.js MATERIAL_META)", True)
    for name in ("발굴지 조합 조각", "발굴지 색상 조각"):
        add(name, "내실 성장 재료", "calc-inner.json", "excavation.tiers — " + name, True)
    for row in load("market-data")["items"]:
        names.setdefault("item:" + item_key(row["name"]), row["name"])
        known.add("item:" + item_key(row["name"]))
    for row in load("glossary-drops")["dropSources"]:
        names.setdefault("item:" + item_key(row["itemName"]), row["itemName"])
        known.add("item:" + item_key(row["itemName"]))
    for boss in guide["bosses"]:
        for row in boss.get("valuableDrops", []):
            names.setdefault("item:" + item_key(row["name"]), row["name"])
            known.add("item:" + item_key(row["name"]))

    def buff(name, dataset, evidence, icon=None):
        if BUFF_ITEM.search(name) and not NON_ITEM.search(name):
            add(name, "버프 · 도핑", dataset, evidence, register=True, icon=icon)

    info = load("info-pages")
    info_names = set()
    for key in ("battle_buff_limit", "exp_buff", "rare_buff"):
        for table in info[key]["tables"]:
            for row in table["rows"]:
                for chip in row.get("chips", []):
                    buff(chip["name"], "info-pages.json", key + " — " + chip["name"], chip.get("icon"))
                if row.get("cells") and row.get("icons"):
                    name = row["cells"][0]
                    info_names.add(item_key(name))
                    buff(name, "info-pages.json", key + " — " + name, row["icons"][0])

    buffs = load("calc-buffs")
    for key in ("exp", "rare"):
        separate = load("calc-" + key)
        for dataset, rows in (
            (f"calc-{key}.json", separate if isinstance(separate, list) else (separate or {}).get("buffs", [])),
            ("calc-buffs.json", buffs[key]["buffs"]),
        ):
            for row in rows:
                name = row["name"]
                # Calculator UI aliases should not duplicate the named item in the reference tables.
                if item_key(name) in info_names or not re.search(r"클럽 스크롤|일루미네이션 음료|얼리버드 부스터", name):
                    buff(name, dataset, key + " — " + name)
    for row in load("calc-hit")["dexBuffs"]:
        name = row["name"]
        if " · " not in name:
            buff(name, "calc-hit.json", name + " — " + row.get("note", ""))

    for row in phase_b["equipment"].get("fixedNpcItems", {}).values():
        if isinstance(row, dict) and row.get("name"):
            add(row["name"], "장비 제작 재료", "calc-phase-b.json", row["name"], True, True)
    for row in guide["medalsDirectory"]:
        add(row["name"], "교환 재화", "guide-data.json", row["name"], register=True)
    for row in guide["eclipseCraft"]["partFragments"]:
        add(row["fragment"], "장비 제작 재료", "guide-data.json", row["fragment"], register=True)
    newbie = load("newbie-guide")
    for row in newbie["refinementChecklist"]:
        add(row["name"], "강화 재료", "newbie-guide.json", row["name"], register=True)
    for row in newbie["essentialsCheatSheet"]["potions"]:
        buff(row["item"].split(" [", 1)[0], "newbie-guide.json", row["item"])
    def strings(node):
        if isinstance(node, str):
            yield node
        elif isinstance(node, list):
            for value in node:
                yield from strings(value)
        elif isinstance(node, dict):
            for value in node.values():
                yield from strings(value)

    for dataset, doc in (("calc-phase-a", phase_a), ("calc-phase-b", phase_b),
                         ("guide-data", guide), ("newbie-guide", newbie)):
        evidence_by_name = {}
        for excerpt in strings(doc):
            if len(excerpt) > 500:
                continue
            for name in PROSE_ITEMS[dataset]:
                if name in excerpt:
                    evidence_by_name.setdefault(name, excerpt)
        for name, excerpt in evidence_by_name.items():
            if BUFF_ITEM.search(name) or name == "퇴마사의 은총":
                category = "버프 · 도핑"
            elif name.endswith(("훈장", "인장")):
                category = "교환 재화"
            elif name.endswith("상자") and name != "식물 상자":
                category = "보스 보상"
            else:
                category = "강화 재료"
            add(name, category, dataset + ".json", excerpt, dataset.startswith("calc-phase"), True)

    encrypt_js = (data.parent / "js" / "calc-phase-b.js").read_text(encoding="utf-8")
    scroll = "에타 인크립트 주문서"
    if phase_b["encrypt"]["kinds"]["eta"].get("scrollPresets") and scroll in encrypt_js:
        add(scroll, "강화 재료", "calc-phase-b.json", "encrypt.kinds.eta.scrollPresets — " + scroll + " (calc-phase-b.js)", True, True)

    cosmetics = load("cosmetics", {})
    cosmetic_total = sum(len(cosmetics.get(key, [])) for key in ("avatar", "ext_weapon", "hair", "ext_costume"))
    return {"cosmeticTotal": cosmetic_total, "items": [records[key] for key in sorted(records)], "facts": facts, "names": names}
