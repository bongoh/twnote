#!/usr/bin/env python3
"""Fix auto-applying item.defaultEnchantMode when switching gear + migrate stale [E] slots."""

import re
import shutil
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent


def patch_my_build() -> None:
    p = ROOT / "js" / "my-build.js"
    src = p.read_text(encoding="utf-8")

    # 1) applyItemToBuildSlot 시그니처 동적 탐색
    sig_re = re.compile(
        r"(function\s+applyItemToBuildSlot\s*\(\s*([^,\s]+)\s*,\s*([^,\s]+)\s*,\s*([^,\s]+)\s*,\s*([^)\s]+)\s*\)\s*\{)"
    )
    m = sig_re.search(src)
    if not m:
        idx = src.find("applyItemToBuildSlot")
        snippet = src[max(0, idx - 80): idx + 320] if idx >= 0 else "(함수 미발견)"
        raise RuntimeError(f"applyItemToBuildSlot 시그니처를 찾지 못했습니다.\n--- 주변 코드 ---\n{snippet}")

    header, slot_v, item_v, type_v, mode_v = m.group(1), m.group(2), m.group(3), m.group(4), m.group(5)
    marker = "/* auto_apply_defaultEnchantMode */"
    if marker not in src:
        inject_top = (
            f"\n    {marker}\n"
            f"    if ({item_v} && {slot_v} && {slot_v}.itemId !== {item_v}.id && {item_v}.defaultEnchantMode) {{\n"
            f"      {mode_v} = {item_v}.defaultEnchantMode;\n"
            f"    }}"
        )
        src = src[: m.end()] + inject_top + src[m.end() :]
        print(f"OK: applyItemToBuildSlot({slot_v}, {item_v}, {type_v}, {mode_v}) 자동 defaultEnchantMode 적용 추가")
    else:
        print("OK: applyItemToBuildSlot already patched")

    # 2) 호출부 중 slot.itemId를 미리 덮어쓰고 applyItemToBuildSlot을 호출하는 패턴 방어 확인
    call_lines = [ln.strip() for ln in src.splitlines() if "applyItemToBuildSlot(" in ln]
    print("INFO: call sites ->", len(call_lines))
    for ln in call_lines:
        print("  ", ln)

    # 3) 구버전 localStorage에 '노작(none) + 300/0'으로 굳어있는 [E] 슬롯 1회 자동 보정 헬퍼 추가
    repair_marker = "/* repairStaleEventSlots */"
    if repair_marker not in src:
        repair_fn = (
            f"\n  {repair_marker}\n"
            "  function repairStaleEventSlots(preset) {\n"
            "    if (!preset || !preset.slots) return false;\n"
            "    var statMap = {\n"
            "      STAB: ['찌르기'], HACK: ['베기'], PHYSICAL_HYBRID: ['찌르기', '베기'],\n"
            "      MBLADE: ['베기', '마법공격'], MATK: ['마법공격'], MR: ['마법방어']\n"
            "    };\n"
            "    var keys = statMap[preset.calcType] || [];\n"
            "    var changed = false;\n"
            "    Object.keys(preset.slots).forEach(function (sk) {\n"
            "      var s = preset.slots[sk];\n"
            "      if (!s || !s.itemId) return;\n"
            "      var it = getItemById(s.itemId);\n"
            "      if (!it || !it.defaultEnchantMode || s.enchantMode !== 'none') return;\n"
            "      if (Number(s.enchP) !== 0 || !it.baseStats || !it.maxStats) return;\n"
            "      for (var i = 0; i < keys.length; i++) {\n"
            "        var k = keys[i];\n"
            "        var bVal = Number(it.baseStats[k]) || 0;\n"
            "        var mVal = Number(it.maxStats[k]) || 0;\n"
            "        if (mVal > bVal && Number(s.baseP) === mVal) {\n"
            "          s.enchantMode = it.defaultEnchantMode;\n"
            "          s.baseP = bVal;\n"
            "          s.enchP = mVal - bVal;\n"
            "          changed = true;\n"
            "          break;\n"
            "        }\n"
            "      }\n"
            "    });\n"
            "    return changed;\n"
            "  }\n"
        )
        m_ev = re.search(r"function\s+evaluateBuild\s*\(\s*([^)\s]+)\s*\)\s*\{", src)
        if not m_ev:
            raise RuntimeError("evaluateBuild 시그니처를 찾지 못했습니다.")
        p_var = m_ev.group(1)
        src = src[: m_ev.start()] + repair_fn + "\n  " + src[m_ev.start() :]
        m_ev2 = re.search(r"function\s+evaluateBuild\s*\(\s*" + re.escape(p_var) + r"\s*\)\s*\{", src)
        src = src[: m_ev2.end()] + f"\n    repairStaleEventSlots({p_var});" + src[m_ev2.end() :]
        print("OK: repairStaleEventSlots() 자동 마이그레이션 연동 완료")
    else:
        print("OK: repairStaleEventSlots already present")

    p.write_text(src, encoding="utf-8")


def run_node_verify() -> None:
    node_bin = shutil.which("node")
    if not node_bin:
        return
    js = r'''
const fs = require("fs");
const vm = require("vm");
const path = require("path");
const root = process.argv[1];
const store = {};
const sandbox = {
  console, Math, Number, String, Boolean, Array, Object, Set, Map, Date, JSON, Intl, RegExp, Error, parseInt, parseFloat, isNaN, isFinite,
  localStorage: { getItem: (k) => store[k] || null, setItem: (k, v) => { store[k] = String(v); }, removeItem: (k) => { delete store[k]; } },
  document: { getElementById: () => null, querySelector: () => null }
};
sandbox.window = sandbox; sandbox.global = sandbox;
for (const rel of ["data/items.data.js", "data/calc-hit.data.js", "data/calc-damage.data.js", "js/char-rules.js", "js/state.js", "js/my-build.js"]) {
  vm.runInNewContext(fs.readFileSync(path.join(root, rel), "utf8"), sandbox, { filename: rel });
}
const fb = sandbox.TW_FALLBACK_DATA;
sandbox.TWState.load([]);
sandbox.TWBuild.init({ items: fb.items, abilities: fb.abilities, options: fb.options, damageData: fb.calcDamage, hitData: fb.calcHit });
const mrCfg = fb.calcDamage.calcTypes.find((t) => t.id === "MR");
const bell = fb.items.find((i) => i.name === "[E] 眞-아퀼루스 핸드벨");

// 1) 이전 슬롯이 'none(노작)'일 때 [E] 핸드벨로 교체하면 자동으로 primary_max (226 / 74)
const p = sandbox.TWState.createDefaultBuildPreset("자동전환검증", "아나이스");
p.calcType = "MR";
p.slots["무기"].itemId = "";
p.slots["무기"].enchantMode = "none";
sandbox.TWBuild.applyItemToBuildSlot(p.slots["무기"], bell, mrCfg, "none");
const t1 = { enchantMode: p.slots["무기"].enchantMode, baseP: p.slots["무기"].baseP, enchP: p.slots["무기"].enchP };

// 2) 같은 장비에서 사용자가 수동으로 'none(노작)'으로 바꾸면 유지
sandbox.TWBuild.applyItemToBuildSlot(p.slots["무기"], bell, mrCfg, "none");
const t2 = { enchantMode: p.slots["무기"].enchantMode, baseP: p.slots["무기"].baseP, enchP: p.slots["무기"].enchP };

// 3) 구버전 저장 데이터(none + 300/0)가 남아 있을 때 evaluateBuild 시 자동 보정
const pStale = sandbox.TWState.createDefaultBuildPreset("구버전보정검증", "아나이스");
pStale.calcType = "MR";
Object.assign(pStale.slots["무기"], { itemId: bell.id, enchantMode: "none", baseP: 300, enchP: 0, baseMr: 300 });
sandbox.TWBuild.evaluateBuild(pStale);
const t3 = { enchantMode: pStale.slots["무기"].enchantMode, baseP: pStale.slots["무기"].baseP, enchP: pStale.slots["무기"].enchP };

console.log(JSON.stringify({
  T1_switchToEventAutoMax: { ...t1, ok: t1.enchantMode === "primary_max" && t1.baseP === 226 && t1.enchP === 74 },
  T2_manualNonePreserved: { ...t2, ok: t2.enchantMode === "none" },
  T3_staleStorageMigrated: { ...t3, ok: t3.enchantMode === "primary_max" && t3.baseP === 226 && t3.enchP === 74 }
}, null, 2));
'''
    res = subprocess.run([node_bin, "-e", js, str(ROOT)], capture_output=True, text=True)
    if res.returncode != 0:
        print("VERIFY ERROR:", res.stderr, file=sys.stderr)
        sys.exit(1)
    print("\n=== 자동 전환 검증 결과 (T1~T3) ===")
    print(res.stdout.strip())


if __name__ == "__main__":
    patch_my_build()
    run_node_verify()
