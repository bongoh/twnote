#!/usr/bin/env python3
"""Hotfix v2 Finish:
Completes items-db.js (효과 슬롯 + +10강/특수효과 배지), state.js & my-build.js (+0~+15강, 디펜시오 피해완화),
calc.js (Aquilus preset artifact), css/style.css, sync_data_js.py, and H1~H5 Node verification.
"""

import re
import shutil
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent


def patch_items_db_js() -> None:
    p = ROOT / "js" / "items-db.js"
    src = p.read_text(encoding="utf-8")

    # 1) Add "효과" to SLOTS, TIERS, SLOT_EMBLEMS, TIER_CLASS_MAP, SLOT_STAT_PRIORITY
    slots_line = src.split("var SLOTS =")[1].split(";")[0]
    if '"효과"' not in slots_line:
        src = src.replace(
            'var SLOTS = ["전체", "무기", "갑옷", "손목", "투구", "머리", "몸", "손", "다리", "아티팩트"];',
            'var SLOTS = ["전체", "무기", "갑옷", "손목", "투구", "머리", "몸", "손", "다리", "효과", "아티팩트"];',
            1,
        )

    tiers_line = src.split("var TIERS =")[1].split(";")[0]
    if '"효과"' not in tiers_line:
        src = src.replace('"아티팩트", "베베정령"', '"효과", "아티팩트", "베베정령"', 1)

    emblems_blk = src.split("var SLOT_EMBLEMS =")[1].split("};")[0]
    if '"효과":' not in emblems_blk:
        src = src.replace('    "아티팩트": "◆"', '    "효과": "✧",\n    "아티팩트": "◆"', 1)

    tier_cls_blk = src.split("var TIER_CLASS_MAP =")[1].split("};")[0]
    if '"효과":' not in tier_cls_blk:
        src = src.replace('    "아티팩트": "artifact",', '    "효과": "artifact",\n    "아티팩트": "artifact",', 1)

    prio_blk = src.split("var SLOT_STAT_PRIORITY =")[1].split("};")[0]
    if '"효과":' not in prio_blk:
        src = src.replace(
            '    "아티팩트": ["마법방어", "찌르기", "명중", "크리티컬"]',
            '    "효과": ["찌르기", "베기", "마법공격", "마법방어"],\n    "아티팩트": ["마법방어", "찌르기", "명중", "크리티컬"]',
            1,
        )

    # 2) Show +10강 & specialEffect badges in table, card, and detail modal
    if "defaultEnhance" not in src:
        enh_expr = ' + (item.defaultEnhance > 0 ? (\' <span class="db-enh-badge">+\' + item.defaultEnhance + \'강</span>\') : "")'
        eff_expr = ' + (item.specialEffect ? (\' <span class="db-eff-badge">\' + esc(item.specialEffect) + \'</span>\') : "")'

        src, n1 = re.subn(
            r"('<strong>'\s*\+\s*esc\(item\.name\))",
            lambda m: m.group(1) + enh_expr + eff_expr,
            src,
            count=1,
        )
        if n1 != 1:
            raise RuntimeError(f"[itemsdb.table.enhBadge] 매칭 실패 ({n1})")

        src, n2 = re.subn(
            r"('<h3 class=\"equip-card-title\">'\s*\+\s*esc\(item\.name\))",
            lambda m: m.group(1) + enh_expr,
            src,
            count=1,
        )
        if n2 != 1:
            raise RuntimeError(f"[itemsdb.card.enhBadge] 매칭 실패 ({n2})")

        src, n2b = re.subn(
            r"(<div class=\"equip-wear-line\">)",
            lambda m: '<div class="db-eff-line">\' + (item.specialEffect ? esc(item.specialEffect) : "") + \'</div>\' +\n              \'' + m.group(1),
            src,
            count=1,
        )
        # Keep card clean when specialEffect is empty
        if n2b == 1:
            src = src.replace(
                '\'<div class="db-eff-line">\' + (item.specialEffect ? esc(item.specialEffect) : "") + \'</div>\' +',
                '(item.specialEffect ? (\'<div class="db-eff-line">\' + esc(item.specialEffect) + \'</div>\') : "") +',
                1,
            )

        modal_enh = ' + (item.defaultEnhance > 0 ? (\' · 기본 강화 <strong>+\' + item.defaultEnhance + \'강</strong>\') : "")'
        modal_eff = '\n          (item.specialEffect ? (\'<div class="detail-npc">고유 특수 효과: <strong>\' + esc(item.specialEffect) + \'</strong></div>\') : "") +'
        src, n3 = re.subn(
            r"('<div class=\"detail-npc\">착용 조건: '\s*\+\s*esc\(item\.wear \|\| \(\"Lv \" \+ item\.level\)\))(\s*\+\s*\"</div>\"\s*\+)",
            lambda m: m.group(1) + modal_enh + m.group(2) + modal_eff,
            src,
            count=1,
        )
        if n3 != 1:
            raise RuntimeError(f"[itemsdb.modal.enhBadge] 매칭 실패 ({n3})")

    p.write_text(src, encoding="utf-8")
    print("OK: js/items-db.js patched (효과 슬롯 + +10강/특수효과 배지)")


def patch_state_js() -> None:
    p = ROOT / "js" / "state.js"
    src = p.read_text(encoding="utf-8")
    if "enhanceLevel:" in src:
        print("OK: js/state.js already has enhanceLevel")
        return

    src, n1 = re.subn(
        r"(baseAcc:\s*0,)",
        "enhanceLevel: 0,\n        \\1",
        src,
        count=1,
    )
    if n1 != 1:
        raise RuntimeError(f"[state.createDefaultBuildPreset.enhanceLevel] 매칭 실패 ({n1})")

    src, n2 = re.subn(
        r"(baseAcc:\s*Math\.max\(0,\s*toFiniteNumber\(s\.baseAcc,\s*0\)\),)",
        "enhanceLevel: Math.min(15, Math.max(0, toFiniteNumber(s.enhanceLevel, 0))),\n        \\1",
        src,
        count=1,
    )
    if n2 != 1:
        raise RuntimeError(f"[state.normalizeBuildPreset.enhanceLevel] 매칭 실패 ({n2})")

    p.write_text(src, encoding="utf-8")
    print("OK: js/state.js patched with slot enhanceLevel (0~15)")


def patch_my_build_js() -> None:
    p = ROOT / "js" / "my-build.js"
    src = p.read_text(encoding="utf-8")

    # 1) BUFF_CAPS.dmgMitigation
    if "dmgMitigation:" not in src:
        src, n = re.subn(
            r"(dmgRes:\s*62,)",
            "\\1\n    dmgMitigation: 40,",
            src,
            count=1,
        )
        if n != 1:
            raise RuntimeError(f"[build.BUFF_CAPS.dmgMitigation] 매칭 실패 ({n})")

    # 2) applyItemToBuildSlot: auto-apply defaultEnhance
    if "slotObj.enhanceLevel" not in src:
        inject_enh = (
            "slotObj.itemId = item.id;\n"
            "    if (Number(item.defaultEnhance) > 0) {\n"
            "      slotObj.enhanceLevel = Math.min(15, Math.max(0, Math.round(Number(item.defaultEnhance))));\n"
            "    } else if (!Number.isFinite(Number(slotObj.enhanceLevel))) {\n"
            "      slotObj.enhanceLevel = 0;\n"
            "    }"
        )
        src, n = re.subn(r"slotObj\.itemId\s*=\s*item\.id;", lambda _: inject_enh, src, count=1)
        if n != 1:
            raise RuntimeError(f"[build.applyItemToBuildSlot.enhanceLevel] 매칭 실패 ({n})")

    # 3) evaluateBuild: Defensio dmgMitigationPct & artifactDmgResPct
    if "equipDmgMitigation" not in src:
        src, n1 = re.subn(
            r"(var equipAcc = 0, equipCrit = 0, equipDef = 0, equipMr = 0, equipEva = 0;)",
            "\\1\n    var equipDmgMitigation = 0, equipArtDmgRes = 0;",
            src,
            count=1,
        )
        if n1 != 1:
            raise RuntimeError(f"[build.eval.mitVars] 매칭 실패 ({n1})")

        collect_code = (
            "equipEva += Number(s.baseEva) || 0;\n"
            "        var sItemObj = s.itemId ? getItemById(s.itemId) : null;\n"
            "        if (sItemObj) {\n"
            "          if (Number(sItemObj.dmgMitigationPct) > 0) equipDmgMitigation += Number(sItemObj.dmgMitigationPct);\n"
            "          if (Number(sItemObj.artifactDmgResPct) > 0) equipArtDmgRes += Number(sItemObj.artifactDmgResPct);\n"
            "        }"
        )
        src, n2 = re.subn(r"equipEva \+= Number\(s\.baseEva\) \|\| 0;", lambda _: collect_code, src, count=1)
        if n2 != 1:
            raise RuntimeError(f"[build.eval.collectMit] 매칭 실패 ({n2})")

        src, n3 = re.subn(
            r"(var rawDmgResPct\s*=\s*[^;]+);",
            lambda m: m.group(1) + " + equipArtDmgRes;",
            src,
            count=1,
        )
        if n3 != 1:
            raise RuntimeError(f"[build.eval.addArtDmgRes] 매칭 실패 ({n3})")

        src, n4 = re.subn(
            r'(var limDmgRes = makeLimitEntry\("dmgRes"[^;]+;)',
            lambda m: m.group(1) + '\n    var limDmgMit = makeLimitEntry("dmgMitigation", "피해 완화 (디펜시오)", equipDmgMitigation, BUFF_CAPS.dmgMitigation);',
            src,
            count=1,
        )
        if n4 != 1:
            raise RuntimeError(f"[build.eval.limDmgMit] 매칭 실패 ({n4})")

        src, n5 = re.subn(
            r"(var limitList\s*=\s*\[[^\]]*?)(limStatRed\];)",
            r"\1limDmgMit, \2",
            src,
            count=1,
        )
        if n5 != 1:
            raise RuntimeError(f"[build.eval.limitList] 매칭 실패 ({n5})")

        src, n6 = re.subn(
            r"(rawDmgResPct:\s*rawDmgResPct,)",
            "\\1\n        dmgMitigationPct: limDmgMit.eff,",
            src,
            count=1,
        )
        if n6 != 1:
            raise RuntimeError(f"[build.eval.returnMit] 매칭 실패 ({n6})")

    # 4) UI: +0강~+15강 select & specialEffect pill + change handler
    if 'data-mb-slot-field="enhanceLevel"' not in src:
        enh_prep = (
            '      var curEnhLv = Math.min(15, Math.max(0, Math.round(Number(s.enhanceLevel) || 0)));\n'
            '      var enhLvOpts = "";\n'
            '      for (var elv = 0; elv <= 15; elv++) {\n'
            '        enhLvOpts += \'<option value="\' + elv + \'"\' + (elv === curEnhLv ? " selected" : "") + ">+" + elv + "강</option>";\n'
            '      }\n'
            '      var showEnhSel = sk === "무기" || sk === "갑옷" || curEnhLv > 0;\n'
        )
        src, n1 = re.subn(
            r'(      var curEnch = s\.enchantMode \|\| "primary_max";)',
            lambda m: enh_prep + m.group(1),
            src,
            count=1,
        )
        if n1 != 1:
            raise RuntimeError(f"[build.render.enhPrep] 매칭 실패 ({n1})")

        enh_select = (
            '            (showEnhSel ? (\'<select class="mb-select is-sm mb-enh-lv-select" title="장비 강화 단계 (+0~+15)" data-mb-slot="\' + esc(sk) + \'" data-mb-slot-field="enhanceLevel">\' + enhLvOpts + "</select>") : "") +\n'
        )
        eff_pill = (
            '\n            (selItem && selItem.specialEffect ? (\'<span class="mb-pill is-ok">\' + esc(selItem.specialEffect) + "</span>") : "") +'
        )
        src, n2 = re.subn(
            r'(            \'<select class="mb-select is-sm mb-ench-select"[^\n]+)',
            lambda m: enh_select + m.group(1) + eff_pill,
            src,
            count=1,
        )
        if n2 != 1:
            raise RuntimeError(f"[build.render.enhSelect] 매칭 실패 ({n2})")

        enh_change = (
            '        } else if (sf === "enhanceLevel") {\n'
            '          sObj.enhanceLevel = Math.min(15, Math.max(0, Math.round(Number(el.value) || 0)));\n'
            '          if (sk2 === "무기" && global.TWCalcPhaseA && global.TWCalcPhaseA.calculateWeapon) {\n'
            '            var wP = (Number(sObj.baseP) || 0) + (Number(sObj.enchP) || 0);\n'
            '            var wS = (Number(sObj.baseS) || 0) + (Number(sObj.enchS) || 0);\n'
            '            var grpMap = { STAB: "stab", HACK: "hack", PHYSICAL_HYBRID: "phys_hybrid", MBLADE: "magic_hack", MATK: "matk", MR: "mr" };\n'
            '            var estRes = global.TWCalcPhaseA.calculateWeapon({\n'
            '              weapon: { groupKey: grpMap[p.calcType] || "stab", level: sObj.enhanceLevel, stat1: wP, stat2: wS, myDamage: "" }\n'
            '            });\n'
            '            if (estRes && (estRes.expectedDamage || estRes.fixedDamage) > 0) {\n'
            '              p.weaponAdd = Math.round(estRes.expectedDamage || estRes.fixedDamage);\n'
            '            }\n'
            '          }\n'
        )
        src, n3 = re.subn(
            r'(        \} else if \(sf === "optionId"\) \{)',
            lambda m: enh_change + m.group(1),
            src,
            count=1,
        )
        if n3 != 1:
            raise RuntimeError(f"[build.change.enhanceLevel] 매칭 실패 ({n3})")

    p.write_text(src, encoding="utf-8")
    print("OK: js/my-build.js patched (+0~+15강 + 무기 추뎀 자동 계산 + 디펜시오 피해완화 연동)")


def patch_calc_and_css() -> None:
    cp = ROOT / "js" / "calc.js"
    csrc = cp.read_text(encoding="utf-8")
    if '"아티팩트": "psyche_defensio"' in csrc:
        csrc = csrc.replace('"아티팩트": "psyche_defensio"', '"아티팩트": "ext_item_311"', 1)
        cp.write_text(csrc, encoding="utf-8")
        print("OK: js/calc.js Aquilus preset artifact -> ext_item_311 (프시키의 힘 - 디펜시오)")

    sp = ROOT / "css" / "style.css"
    ssrc = sp.read_text(encoding="utf-8")
    marker = "/* === Hotfix v2: Enhance & SpecialEffect Badges === */"
    if marker not in ssrc:
        css_add = (
            f"\n\n{marker}\n"
            ".db-enh-badge {\n"
            "  display: inline-block; padding: 1px 6px; border-radius: 6px;\n"
            "  font-size: 10.5px; font-weight: 800; background: rgba(245, 158, 11, 0.18);\n"
            "  color: #d97706; vertical-align: middle;\n"
            "}\n"
            ".db-eff-badge {\n"
            "  display: inline-block; padding: 1px 6px; border-radius: 6px;\n"
            "  font-size: 10.5px; font-weight: 700; background: rgba(16, 185, 129, 0.16);\n"
            "  color: #059669; vertical-align: middle;\n"
            "}\n"
            ".db-eff-line { margin-top: 3px; font-size: 11px; font-weight: 700; color: #059669; }\n"
            ".mb-enh-lv-select { width: 74px !important; flex: 0 0 auto !important; font-weight: 700; }\n"
        )
        sp.write_text(ssrc + css_add, encoding="utf-8")
        print("OK: css/style.css appended enhance/specialEffect styles")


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
  "data/calc-phase-a.data.js",
  "js/char-rules.js",
  "js/state.js",
  "js/calc-phase-a.js",
  "js/my-build.js"
]) {
  vm.runInNewContext(fs.readFileSync(path.join(root, rel), "utf8"), sandbox, { filename: rel });
}

const items = sandbox.TW_FALLBACK_DATA.items;
const R = sandbox.TWCharRules;

const effectItems = items.filter((i) => i.slot === "효과");
const psycheDef = items.find((i) => i.id === "psyche_defensio");
const akronDef = items.find((i) => i.name.includes("아크론의 신성 - 디펜시오"));
const evAqBell = items.find((i) => i.name === "[E] 眞-아퀼루스 핸드벨");
const evAqDagger = items.find((i) => i.name === "[E] 眞-아퀼루스 대거");
const evAqRobe = items.find((i) => i.name === "[E] 眞-아퀼루스 로브");
const evAqSuits = items.find((i) => i.name === "[E] 眞-아퀼루스 슈츠");
const evInfBell = items.find((i) => i.name === "[E] 眞-인퍼널 핸드벨");

const anaisCanBell = evAqBell ? R.canEquipItem(evAqBell, "아나이스", "MR", { strictStyle: true, targetSlot: "무기" }) : false;
const anaisCanDagger = evAqDagger ? R.canEquipItem(evAqDagger, "아나이스", "MR", { strictStyle: true, targetSlot: "무기" }) : true;

sandbox.TWState.load([]);
sandbox.TWBuild.init({
  items,
  abilities: sandbox.TW_FALLBACK_DATA.abilities,
  options: sandbox.TW_FALLBACK_DATA.options,
  damageData: sandbox.TW_FALLBACK_DATA.calcDamage,
  hitData: sandbox.TW_FALLBACK_DATA.calcHit
});
const p = sandbox.TWState.createDefaultBuildPreset("비호테스트", "아나이스");
p.calcType = "MR";
const mrCfg = sandbox.TW_FALLBACK_DATA.calcDamage.calcTypes.find((t) => t.id === "MR");
sandbox.TWBuild.applyItemToBuildSlot(p.slots["무기"], evAqBell, mrCfg, "primary_max");
sandbox.TWBuild.applyItemToBuildSlot(p.slots["아티팩트"], psycheDef, mrCfg, "none");
const ev = sandbox.TWBuild.evaluateBuild(p);

console.log(JSON.stringify({
  H1_effectSlot: { count: effectItems.length, sample: effectItems.slice(0, 3).map((x) => x.name), ok: effectItems.length === 16 },
  H2_defensio: {
    psyche: psycheDef && { name: psycheDef.name, mit: psycheDef.dmgMitigationPct, eff: psycheDef.specialEffect },
    akron: akronDef && { name: akronDef.name, mit: akronDef.dmgMitigationPct, eff: akronDef.specialEffect },
    ok: Boolean(psycheDef && psycheDef.dmgMitigationPct === 15 && akronDef && akronDef.dmgMitigationPct === 30)
  },
  H3_eventVariantsAndEnhance: {
    evAqCount: items.filter((i) => i.id.startsWith("ev_true_aquilus_")).length,
    evInfCount: items.filter((i) => i.id.startsWith("ev_true_infernal_")).length,
    bellMr: evAqBell && evAqBell.baseStats["마법방어"],
    bellEnh: evAqBell && evAqBell.defaultEnhance,
    daggerStab: evAqDagger && evAqDagger.baseStats["찌르기"],
    robeMr: evAqRobe && evAqRobe.baseStats["마법방어"],
    suitsEva: evAqSuits && evAqSuits.baseStats["회피"],
    infBellMr: evInfBell && evInfBell.baseStats["마법방어"],
    infBellEnh: evInfBell && evInfBell.defaultEnhance,
    ok: Boolean(evAqBell && evAqDagger && evInfBell && evAqBell.defaultEnhance === 10 && evInfBell.defaultEnhance === 10 && evAqBell.subType !== evAqDagger.subType && evAqBell.baseStats["마법방어"] !== evInfBell.baseStats["마법방어"])
  },
  H4_eventJobFilter: { anaisCanBell, anaisCanDagger, ok: anaisCanBell === true && anaisCanDagger === false },
  H5_buildEnhanceAndMit: { weaponEnhanceLv: p.slots["무기"].enhanceLevel, dmgMitigationPct: ev.totals.dmgMitigationPct, ok: p.slots["무기"].enhanceLevel === 10 && ev.totals.dmgMitigationPct === 15 }
}, null, 2));
'''
    res = subprocess.run([node_bin, "-e", verify_js, str(ROOT)], capture_output=True, text=True)
    if res.returncode != 0:
        print("VERIFY ERROR:", res.stderr, file=sys.stderr)
        sys.exit(1)
    print("\n=== 핫픽스 v2 자동 검증 결과 (H1~H5) ===")
    print(res.stdout.strip())


def main() -> int:
    try:
        patch_items_db_js()
        patch_state_js()
        patch_my_build_js()
        patch_calc_and_css()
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