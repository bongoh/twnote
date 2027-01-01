#!/usr/bin/env python3
"""Patch:
1. Add 20 missing real-game abilities to data/abilities.json (초월 14종 Lv285, (上) 4종 Lv100, 전설 2종)
   matching exact existing abilities.json schema dynamically.
2. Attach defaultAbilities (초월 어빌리티) & defaultOptionNote (부가옵션 3줄) to all [E] 眞-아퀼루스 & [E] 眞-인퍼널 items.
3. Display defaultAbilities in items-db.js detail modal & auto-equip defaultAbilities[0] into slot 1 in my-build.js.
4. Verify exact in-game tooltip math: 핸드벨 318(+92) & 로브 275(+64).
"""

import json
import re
import shutil
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent


def detect_stat_key(abilities: list[dict], keyword: str, fallback: str) -> str:
    """Inspect existing abilities.json parsedBase/parsedAdd so our new entries use identical stat keys."""
    for ab in abilities:
        for arr_key in ("parsedBase", "parsedAdd"):
            for entry in ab.get(arr_key) or []:
                if not isinstance(entry, dict):
                    continue
                txt = json.dumps(ab.get("baseEffects") or [], ensure_ascii=False) + json.dumps(ab.get("addEffects") or [], ensure_ascii=False)
                if keyword in txt and entry.get("stat"):
                    return str(entry["stat"])
    return fallback


def patch_abilities_json() -> None:
    p = ROOT / "data" / "abilities.json"
    abilities = json.loads(p.read_text(encoding="utf-8"))
    existing_ids = {a.get("id") for a in abilities}

    # Inspect sample keys from existing file to guarantee 100% schema match
    sample = abilities[0] if abilities else {}
    has_base_prob = "baseProb" in sample

    # Inspect stat key names used by my-build.js in existing abilities.json
    stat_keys = {}
    for ab in abilities:
        nm = str(ab.get("name", ""))
        pb = ab.get("parsedBase") or []
        pa = ab.get("parsedAdd") or []
        if "매서운 칼날" in nm:
            for e in pb + pa:
                if e.get("unit") == "%" and e.get("stat"):
                    stat_keys["dmgPct"] = e["stat"]
                elif e.get("unit") != "%" and e.get("stat") and "stab" in str(e["stat"]).lower():
                    stat_keys["stab"] = e["stat"]
        if "예리한 칼날" in nm:
            for e in pb + pa:
                if e.get("unit") != "%" and e.get("stat") and "hack" in str(e["stat"]).lower():
                    stat_keys["hack"] = e["stat"]
        if "마력 증폭" in nm:
            for e in pb + pa:
                if e.get("unit") != "%" and e.get("stat") and ("matk" in str(e["stat"]).lower() or "int" in str(e["stat"]).lower()):
                    stat_keys["matk"] = e["stat"]
        if "백마법 증폭" in nm:
            for e in pb + pa:
                if e.get("unit") != "%" and e.get("stat") and "mr" in str(e["stat"]).lower():
                    stat_keys["mr"] = e["stat"]
        if "갑옷 연마" in nm:
            for e in pb + pa:
                if e.get("unit") != "%" and e.get("stat") and "def" in str(e["stat"]).lower():
                    stat_keys["def"] = e["stat"]
        if "마법 보호(갑옷)" in nm:
            for e in pb + pa:
                if e.get("unit") == "%" and e.get("stat"):
                    stat_keys["dmgResPct"] = e["stat"]
        if "적중검" in nm:
            for e in pb + pa:
                if e.get("unit") != "%" and e.get("stat") and "acc" in str(e["stat"]).lower():
                    stat_keys["acc"] = e["stat"]
        if "치명타" in nm:
            for e in pb + pa:
                if e.get("unit") != "%" and e.get("stat") and "crit" in str(e["stat"]).lower():
                    stat_keys["crit"] = e["stat"]
        if "기민함" in nm:
            for e in pb + pa:
                if e.get("unit") != "%" and e.get("stat") and "eva" in str(e["stat"]).lower():
                    stat_keys["eva"] = e["stat"]
        if "생명력" in nm:
            for e in pb + pa:
                if e.get("unit") != "%" and e.get("stat") and "hp" in str(e["stat"]).lower():
                    stat_keys["hp"] = e["stat"]
        if "룬석" in nm:
            for e in pb + pa:
                if e.get("stat"):
                    stat_keys["element"] = e["stat"]

    SK = {
        "stab": stat_keys.get("stab", "stab"),
        "hack": stat_keys.get("hack", "hack"),
        "matk": stat_keys.get("matk", "matk"),
        "mr": stat_keys.get("mr", "mr"),
        "def": stat_keys.get("def", "def"),
        "acc": stat_keys.get("acc", "acc"),
        "crit": stat_keys.get("crit", "crit"),
        "eva": stat_keys.get("eva", "eva"),
        "hp": stat_keys.get("hp", "hp"),
        "dmgPct": stat_keys.get("dmgPct", "dmgPct"),
        "dmgResPct": stat_keys.get("dmgResPct", "dmgResPct"),
        "element": stat_keys.get("element", "element"),
    }

    def mk_ab(aid, name, group, slot, base_eff, add_eff, p_base, p_add, note=""):
        obj = {
            "id": aid,
            "name": name,
            "group": group,
            "slot": slot,
            "baseEffects": base_eff,
            "addEffects": add_eff,
            "parsedBase": p_base,
            "parsedAdd": p_add,
            "note": note,
        }
        if has_base_prob:
            obj["baseProb"] = "고정"
        return obj

    new_abilities = [
        # === 초월 어빌리티 (Lv 285 · 버닝 [E] 眞-아퀼루스/眞-인퍼널 기본 지급) ===
        mk_ab("ab_초월_매서운_칼날", "초월 매서운 칼날 (Lv 285)", "초월", "무기",
              ["찌르기 공격력 +9", "찌르기 공격력 +6 (총 +15)"], ["대미지 증가 +7%"],
              [{"stat": SK["stab"], "min": 15, "max": 15, "unit": ""}],
              [{"stat": SK["dmgPct"], "min": 7, "max": 7, "unit": "%"}],
              "v7.80 기준 · [E] 眞-아퀼루스/인퍼널 찌르기 무기 기본 부착"),
        mk_ab("ab_초월_예리한_칼날", "초월 예리한 칼날 (Lv 285)", "초월", "무기",
              ["베기 공격력 +9", "베기 공격력 +6 (총 +15)"], ["대미지 증가 +7%"],
              [{"stat": SK["hack"], "min": 15, "max": 15, "unit": ""}],
              [{"stat": SK["dmgPct"], "min": 7, "max": 7, "unit": "%"}],
              "v7.80 기준 · [E] 眞-아퀼루스/인퍼널 베기 무기 기본 부착"),
        mk_ab("ab_초월_마력_증폭", "초월 마력 증폭 (Lv 285)", "초월", "무기",
              ["마법 공격력 +9", "마법 공격력 +6 (총 +15)"], ["대미지 증가 +7%"],
              [{"stat": SK["matk"], "min": 15, "max": 15, "unit": ""}],
              [{"stat": SK["dmgPct"], "min": 7, "max": 7, "unit": "%"}],
              "v7.80 기준 · [E] 眞-아퀼루스/인퍼널 마공 무기 기본 부착"),
        mk_ab("ab_초월_백마법_증폭", "초월 백마법 증폭 (Lv 285)", "초월", "무기",
              ["마법 방어력 +9", "마법 방어력 +6 (총 +15)"], ["대미지 증가 +7%"],
              [{"stat": SK["mr"], "min": 15, "max": 15, "unit": ""}],
              [{"stat": SK["dmgPct"], "min": 7, "max": 7, "unit": "%"}],
              "v7.80 기준 · [E] 眞-아퀼루스/인퍼널 마방 무기 기본 부착"),
        mk_ab("ab_초월_마법_갑옷_연마", "초월 마법 갑옷 연마 (Lv 285)", "초월", "갑옷",
              ["마법 방어력 +30", "마법 방어력 +4 (총 +34)"], [],
              [{"stat": SK["mr"], "min": 34, "max": 34, "unit": ""}], [],
              "v7.80 기준 · [E] 眞-아퀼루스 로브 등 마방 갑옷 기본 부착"),
        mk_ab("ab_초월_갑옷_연마", "초월 갑옷 연마 (Lv 285)", "초월", "갑옷",
              ["물리 방어력 +30", "물리 방어력 +4 (총 +34)"], [],
              [{"stat": SK["def"], "min": 34, "max": 34, "unit": ""}], [],
              "v7.80 기준 · 물리 방어 갑옷 기본 부착"),
        mk_ab("ab_초월_마법_보호_갑옷", "초월 마법 보호(갑옷) (Lv 285)", "초월", "갑옷",
              ["마법 방어력 +15"], ["피해 저항 +5%"],
              [{"stat": SK["mr"], "min": 15, "max": 15, "unit": ""}],
              [{"stat": SK["dmgResPct"], "min": 5, "max": 5, "unit": "%"}],
              "갑옷 초월 마법 보호"),
        mk_ab("ab_초월_생명력", "초월 생명력 (Lv 285)", "초월", "갑옷",
              ["최대 HP +7,500"], [],
              [{"stat": SK["hp"], "min": 7500, "max": 7500, "unit": ""}], [],
              "갑옷 초월 생명력"),
        mk_ab("ab_초월_마법_보호_손목", "초월 마법 보호(손목) (Lv 285)", "초월", "손목",
              ["마법 방어력 +15"], [],
              [{"stat": SK["mr"], "min": 15, "max": 15, "unit": ""}], [],
              "손목 초월 마법 보호"),
        mk_ab("ab_초월_방어_연마", "초월 방어 연마 (Lv 285)", "초월", "손목",
              ["물리 방어력 +15"], [],
              [{"stat": SK["def"], "min": 15, "max": 15, "unit": ""}], [],
              "손목 초월 방어 연마"),
        mk_ab("ab_초월_기민함", "초월 기민함 (Lv 285)", "초월", "손목",
              ["회피율 보정 +7"], ["회피율 +6%"],
              [{"stat": SK["eva"], "min": 7, "max": 7, "unit": ""}], [],
              "손목/갑옷 초월 기민함"),
        mk_ab("ab_초월_적중검", "초월 적중검 (Lv 285)", "초월", "손",
              ["명중률 보정 +10"], ["공격 피해량 +4%"],
              [{"stat": SK["acc"], "min": 10, "max": 10, "unit": ""}],
              [{"stat": SK["dmgPct"], "min": 4, "max": 4, "unit": "%"}],
              "손(건틀렛) 초월 적중검"),
        mk_ab("ab_초월_치명타", "초월 치명타 (Lv 285)", "초월", "손",
              ["크리티컬 +8"], [],
              [{"stat": SK["crit"], "min": 8, "max": 8, "unit": ""}], [],
              "손(건틀렛) 초월 치명타"),
        mk_ab("ab_초월_민첩함", "초월 민첩함 (Lv 285)", "초월", "다리",
              ["민첩성 +10"], [],
              [{"stat": SK["eva"], "min": 10, "max": 10, "unit": ""}], [],
              "다리(부츠) 초월 민첩함"),

        # === (上) 일반 어빌리티 (Lv 100 · 무기 2번 슬롯 중첩 장착용) ===
        mk_ab("ab_상_매서운_칼날", "(上)매서운 칼날 (Lv 100)", "(上) 일반", "무기",
              ["찌르기 공격력 +3"], ["공격 피해량 +3%"],
              [{"stat": SK["stab"], "min": 3, "max": 3, "unit": ""}],
              [{"stat": SK["dmgPct"], "min": 3, "max": 3, "unit": "%"}],
              "무기 2번 슬롯 필수 (초월/상실/심연 어빌리티와 중첩 가능)"),
        mk_ab("ab_상_예리한_칼날", "(上)예리한 칼날 (Lv 100)", "(上) 일반", "무기",
              ["베기 공격력 +3"], ["공격 피해량 +3%"],
              [{"stat": SK["hack"], "min": 3, "max": 3, "unit": ""}],
              [{"stat": SK["dmgPct"], "min": 3, "max": 3, "unit": "%"}],
              "무기 2번 슬롯 필수 (초월/상실/심연 어빌리티와 중첩 가능)"),
        mk_ab("ab_상_마력_증폭", "(上)마력 증폭 (Lv 100)", "(上) 일반", "무기",
              ["마법 공격력 +3"], ["공격 피해량 +3%"],
              [{"stat": SK["matk"], "min": 3, "max": 3, "unit": ""}],
              [{"stat": SK["dmgPct"], "min": 3, "max": 3, "unit": "%"}],
              "무기 2번 슬롯 필수 (초월/상실/심연 어빌리티와 중첩 가능)"),
        mk_ab("ab_상_백마법_증폭", "(上)백마법 증폭 (Lv 100)", "(上) 일반", "무기",
              ["마법 방어력 +3"], ["공격 피해량 +3%"],
              [{"stat": SK["mr"], "min": 3, "max": 3, "unit": ""}],
              [{"stat": SK["dmgPct"], "min": 3, "max": 3, "unit": "%"}],
              "무기 2번 슬롯 필수 (초월/상실/심연 어빌리티와 중첩 가능)"),

        # === 투구/머리 전설 어빌리티 ===
        mk_ab("ab_전설_스킬공격력", "전설의 스킬 공격력 증가", "전설", "투구",
              ["스킬 공격 피해량 +5%"], [],
              [{"stat": SK["dmgPct"], "min": 5, "max": 5, "unit": "%"}], [],
              "투구(헬름) 인벤토리 강화창 장착용 전설 어빌리티"),
        mk_ab("ab_전설_속성룬석", "전설의 속성 룬석", "전설", "머리",
              ["주속성 +15"], [],
              [{"stat": SK["element"], "min": 15, "max": 15, "unit": ""}], [],
              "머리(아뮬렛) 인벤토리 강화창 장착용 전설 속성 룬석"),
    ]

    added = 0
    for ab in new_abilities:
        if ab["id"] not in existing_ids:
            abilities.append(ab)
            existing_ids.add(ab["id"])
            added += 1

    p.write_text(json.dumps(abilities, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"OK: data/abilities.json updated (+{added}종 -> 총 {len(abilities)}종 | statKeys={SK})")


def default_ability_for_event_item(it: dict) -> list[str]:
    slot = it.get("slot", "")
    sub = str(it.get("subType", ""))
    atk = str(it.get("attackType", ""))
    if slot == "무기":
        if atk == "찌르기":
            return ["ab_초월_매서운_칼날"]
        if atk in ("베기", "물복", "마검"):
            return ["ab_초월_예리한_칼날"]
        if atk == "마공":
            return ["ab_초월_마력_증폭"]
        if atk == "마방":
            return ["ab_초월_백마법_증폭"]
        return ["ab_초월_매서운_칼날"]
    if slot == "갑옷":
        if sub in ("로브", "마법갑옷"):
            return ["ab_초월_마법_갑옷_연마"]
        if sub == "슈츠":
            return ["ab_초월_기민함"]
        return ["ab_초월_갑옷_연마"]
    if slot == "손목":
        if sub in ("수정구", "방패", "암릿", "스펠북", "마법탄창", "마법검(sub)"):
            return ["ab_초월_마법_보호_손목"]
        return ["ab_초월_방어_연마"]
    if slot == "손":
        return ["ab_초월_적중검"]
    if slot == "다리":
        return ["ab_초월_민첩함"]
    return []


def default_option_note_for_event_item(it: dict) -> str:
    slot = it.get("slot", "")
    if slot == "무기":
        return "지급 부가옵션(최대 3줄): 적중 시 피해 증폭(10%) · 일반 보스 추가 피해(17% 등) · 장비 강화석 소모 추가 피해(45~46% 등)"
    if slot == "갑옷":
        return "지급 부가옵션(최대 3줄): HP 증가(약 19,000) · 경직 무시 상태 등"
    if slot == "투구":
        return "지급 부가옵션(최대 3줄): 경험치/레어/주기 스탯 증가 등"
    if slot == "손":
        return "지급 부가옵션(최대 3줄): 명중률/회피율 증가 · 부활 등"
    if slot == "다리":
        return "지급 부가옵션(최대 3줄): 이동속도 증가 / 피해저항 등"
    return "지급 시 최초 부가옵션(최대 3줄) 적용 · 전이 불가"


def patch_event_items_default_abilities() -> None:
    p = ROOT / "data" / "items.json"
    items = json.loads(p.read_text(encoding="utf-8"))
    updated = 0
    for it in items:
        iid = str(it.get("id", ""))
        if iid.startswith("ev_true_aquilus_") or iid.startswith("ev_true_infernal_"):
            def_abs = default_ability_for_event_item(it)
            it["defaultAbilities"] = def_abs
            it["defaultOptionNote"] = default_option_note_for_event_item(it)
            updated += 1
    p.write_text(json.dumps(items, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"OK: data/items.json attached defaultAbilities & defaultOptionNote to {updated} [E] items")


def patch_items_db_and_my_build() -> None:
    # 1) items-db.js: show defaultAbilities & defaultOptionNote in detail modal
    ip = ROOT / "js" / "items-db.js"
    isrc = ip.read_text(encoding="utf-8")
    if "defaultOptionNote" not in isrc:
        extra_modal = (
            '\n          (Array.isArray(item.defaultAbilities) && item.defaultAbilities.length ? (\'<div class="detail-npc">기본 부착 어빌리티: <strong>\' + esc(item.defaultAbilities.map(function (aid) { var f = (_data.abilities || []).find(function (a) { return a.id === aid; }); return f ? f.name : aid; }).join(", ")) + \'</strong> <small>(인게임 노란 +수치에 합산 표시됨)</small></div>\') : "") +'
            '\n          (item.defaultOptionNote ? (\'<div class="detail-npc">기본 부가옵션: \' + esc(item.defaultOptionNote) + \'</div>\') : "") +'
        )
        isrc, n = re.subn(
            r"(\(item\.specialEffect \? \('<div class=\"detail-npc\">고유 특수 효과:[^\n]+\+)",
            lambda m: m.group(1) + extra_modal,
            isrc,
            count=1,
        )
        if n != 1:
            raise RuntimeError(f"[itemsdb.modal.defaultAbilities] 매칭 실패 ({n})")
        ip.write_text(isrc, encoding="utf-8")
        print("OK: js/items-db.js shows defaultAbilities & defaultOptionNote in modal")

    # 2) my-build.js: auto-equip item.defaultAbilities into slot abilities[0] if empty when equipping [E] gear
    bp = ROOT / "js" / "my-build.js"
    bsrc = bp.read_text(encoding="utf-8")
    if "item.defaultAbilities" not in bsrc:
        inject_ab = (
            '    if (Array.isArray(item.defaultAbilities) && item.defaultAbilities.length && Array.isArray(slotObj.abilities)) {\n'
            '      if (!slotObj.abilities[0] || !slotObj.abilities[0].id) {\n'
            '        var defAbObj = _abilities.find(function (a) { return a.id === item.defaultAbilities[0]; });\n'
            '        if (defAbObj) {\n'
            '          var b0 = defAbObj.parsedBase && defAbObj.parsedBase[0] ? defAbObj.parsedBase[0].max : 0;\n'
            '          var a0 = defAbObj.parsedAdd && defAbObj.parsedAdd[0] ? defAbObj.parsedAdd[0].max : 0;\n'
            '          slotObj.abilities[0] = { id: defAbObj.id, baseVal: b0, addVal: a0 };\n'
            '        }\n'
            '      }\n'
            '    }\n'
        )
        bsrc, n = re.subn(
            r"(    if \(Number\(item\.defaultEnhance\) > 0\) \{[\s\S]*?slotObj\.enhanceLevel = 0;\n    \}\n)",
            lambda m: m.group(1) + inject_ab,
            bsrc,
            count=1,
        )
        if n != 1:
            raise RuntimeError(f"[mybuild.applyItem.defaultAbilities] 매칭 실패 ({n})")
        bp.write_text(bsrc, encoding="utf-8")
        print("OK: js/my-build.js auto-equips default 초월 어빌리티 on [E] gear")


def run_node_verifications() -> None:
    node_bin = shutil.which("node")
    if not node_bin:
        return
    verify_js = r'''
const fs = require("fs");
const vm = require("vm");
const path = require("path");

const root = process.argv[1];
const store = {};
const sandbox = {
  console, Math, Number, String, Boolean, Array, Object, Set, Map, Date, JSON, Intl, RegExp, Error, parseInt, parseFloat, isNaN, isFinite,
  localStorage: {
    getItem: (k) => (k in store ? store[k] : null),
    setItem: (k, v) => { store[k] = String(v); },
    removeItem: (k) => { delete store[k]; }
  },
  document: { getElementById: () => null, querySelector: () => null }
};
sandbox.window = sandbox;
sandbox.global = sandbox;

for (const rel of [
  "data/items.data.js",
  "data/calc-hit.data.js",
  "data/calc-damage.data.js",
  "js/char-rules.js",
  "js/state.js",
  "js/my-build.js"
]) {
  vm.runInNewContext(fs.readFileSync(path.join(root, rel), "utf8"), sandbox, { filename: rel });
}

const fb = sandbox.TW_FALLBACK_DATA;
sandbox.TWState.load([]);
sandbox.TWBuild.init({ items: fb.items, abilities: fb.abilities, options: fb.options, damageData: fb.calcDamage, hitData: fb.calcHit });

const bell = fb.items.find((i) => i.name === "[E] 眞-아퀼루스 핸드벨");
const robe = fb.items.find((i) => i.name === "[E] 眞-아퀼루스 로브");
const mrCfg = fb.calcDamage.calcTypes.find((t) => t.id === "MR");

const p = sandbox.TWState.createDefaultBuildPreset("비호검산", "아나이스");
p.calcType = "MR";
sandbox.TWBuild.applyItemToBuildSlot(p.slots["무기"], bell, mrCfg, "primary_max");
// Also equip (上)백마법 증폭 in weapon ability slot 2 just like user's screenshot!
p.slots["무기"].abilities[1] = { id: "ab_상_백마법_증폭", baseVal: 3, addVal: 3 };
sandbox.TWBuild.applyItemToBuildSlot(p.slots["갑옷"], robe, mrCfg, "primary_max");

const bellTotalMr = (p.slots["무기"].baseP + p.slots["무기"].enchP) + (p.slots["무기"].abilities[0].baseVal || 0) + (p.slots["무기"].abilities[1].baseVal || 0);
const robeTotalMr = (p.slots["갑옷"].baseP + p.slots["갑옷"].enchP) + (p.slots["갑옷"].abilities[0].baseVal || 0);

console.log(JSON.stringify({
  I1_abilitiesCount: fb.abilities.length,
  I2_handbellScreenshotMatch: {
    autoAb1: p.slots["무기"].abilities[0].id,
    ab2: p.slots["무기"].abilities[1].id,
    totalMr: bellTotalMr,
    expectedFromScreenshot: 318,
    ok: bellTotalMr === 318
  },
  I3_robeScreenshotMatch: {
    autoAb1: p.slots["갑옷"].abilities[0].id,
    totalMr: robeTotalMr,
    expectedFromScreenshot: 275,
    ok: robeTotalMr === 275
  }
}, null, 2));
'''
    res = subprocess.run([node_bin, "-e", verify_js, str(ROOT)], capture_output=True, text=True)
    if res.returncode != 0:
        print("VERIFY ERROR:", res.stderr, file=sys.stderr)
        sys.exit(1)
    print("\n=== 스샷 수치 대조 검증 결과 (I1~I3) ===")
    print(res.stdout.strip())


def main() -> int:
    try:
        patch_abilities_json()
        patch_event_items_default_abilities()
        patch_items_db_and_my_build()
        sync_res = subprocess.run([sys.executable, str(ROOT / "scripts" / "sync_data_js.py")], capture_output=True, text=True)
        if sync_res.returncode != 0:
            print("SYNC ERROR:", sync_res.stderr, file=sys.stderr)
            return 1
        print(sync_res.stdout.strip())
        run_node_verifications()
    except Exception as exc:
        print(f"ERROR: {exc}", file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
