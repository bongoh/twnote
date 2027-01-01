#!/usr/bin/env python3
"""Step 6-A: Create data/advisor-targets.json (25 bosses + 오방베스 bundle + 주화단), patch state.js/sync_data_js.py/index.html + verify."""

import json
import shutil
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent


def replace_exact(src: str, old: str, new: str, label: str, count: int = 1) -> str:
    found = src.count(old)
    if found != count:
        raise RuntimeError(f"[{label}] 대상 문자열 매칭 실패 (기대 {count}건, 실제 {found}건)")
    return src.replace(old, new, count)


def create_advisor_targets_json() -> None:
    p = ROOT / "data" / "advisor-targets.json"
    data = {
        "version": "2026.12",
        "bundleAliases": {
            "오방베스": {
                "name": "오방베스 (베스티지 + 오를리 방어전 지옥)",
                "aliases": ["오방헬베스", "오방베스파티", "오를리베스티지"],
                "targetIds": ["vestige", "orly_hell"],
            }
        },
        "defaultCostsEok": {
            "aquilus_5set": 70,
            "shinjo_relic": 25,
            "core_master": 40,
            "eclipse_armor": 110,
            "eclipse_weapon": 140,
            "siena_set": 120,
            "sacred_weapon": 250,
        },
        "targets": [
            {"id": "mercurial", "tier": "T1", "name": "머큐리얼 · 루미너스", "aliases": ["머루", "머큐", "머큐리얼", "루미너스"], "acc": 1000, "crit": 1800, "etaMin": 0, "pierceCut": 0, "questId": "mercurial", "statCut": {"single": 800, "mr": 800, "hybrid": 1000}, "note": "주간 시드 5.35억 · 비스무트 훈장(시트린)"},
            {"id": "catacomb_hell", "tier": "T1", "name": "망각의 카타콤 (지옥)", "aliases": ["카헬", "카타콤"], "acc": 1050, "crit": 1800, "etaMin": 0, "pierceCut": 0, "questId": "catacomb", "statCut": {"single": 900, "mr": 900, "hybrid": 1100}, "note": "주 5회 · 카타콤 훈장(금관장식 교환)"},
            {"id": "abyss_normal", "tier": "T1", "name": "어비스 (일반)", "aliases": ["어일", "어비스일반"], "acc": 1100, "crit": 2000, "etaMin": 0, "pierceCut": 0, "questId": "abyss_treasure", "statCut": {"single": 950, "mr": 950, "hybrid": 1200}, "note": "어비스 입문 파밍"},
            {"id": "alecto", "tier": "T1", "name": "분노의 알렉토", "aliases": ["알렉토", "분노의알렉토"], "acc": 1000, "crit": 1800, "etaMin": 0, "pierceCut": 0, "questId": "alecto", "statCut": {"single": 900, "mr": 900, "hybrid": 1100}, "note": "하모닉 틴트 · +12 1회용 주문서"},
            {"id": "abyss_hard", "tier": "T2", "name": "어비스 (어려움)", "aliases": ["어어", "어비스어려움"], "acc": 1250, "crit": 2200, "etaMin": 0, "pierceCut": 0, "questId": "abyss_treasure", "statCut": {"single": 1100, "mr": 1100, "hybrid": 1400}, "note": "2사도 반사 주의 · 6인 팀플"},
            {"id": "shinjo_normal", "tier": "T2", "name": "신조의 둥지 (일반)", "aliases": ["신일", "신조일반"], "acc": 1200, "crit": 2200, "etaMin": 0, "pierceCut": 0, "questId": "shinjo_relic", "statCut": {"single": 1100, "mr": 1100, "hybrid": 1400}, "note": "4인 팀플 · 신조의 기운"},
            {"id": "abyss_hell", "tier": "T2", "name": "어비스 (지옥)", "aliases": ["어헬", "어비스지옥"], "acc": 1350, "crit": 2400, "etaMin": 0, "pierceCut": 0, "questId": "abyss_treasure", "statCut": {"single": 1250, "mr": 1300, "hybrid": 1600}, "note": "5차 각성 심층 증표 파밍"},
            {"id": "shinjo_hard", "tier": "T2", "name": "신조의 둥지 (어려움)", "aliases": ["신어", "신조어려움"], "acc": 1350, "crit": 2400, "etaMin": 0, "pierceCut": 0, "questId": "shinjo_relic", "statCut": {"single": 1250, "mr": 1300, "hybrid": 1600}, "note": "수정석 선파괴 · 주 7회 2.52억"},
            {"id": "eclipse_6", "tier": "T3", "name": "이클립스 6보스", "aliases": ["이클6", "이6", "이클립스6보스", "이클보스"], "acc": 1650, "crit": 3150, "etaMin": 1, "pierceCut": 14500, "questId": "eclipse_boss", "statCut": {"single": 1500, "mr": 1700, "hybrid": 2200}, "note": "HP 60만+ · 5차 각성 + 코어 마스터"},
            {"id": "eclipse_supply", "tier": "T3", "name": "빼앗긴 보급품 탈환", "aliases": ["보급품", "보급품탈환"], "acc": 1650, "crit": 3150, "etaMin": 1, "pierceCut": 14500, "questId": "eclipse_boss", "statCut": {"single": 1500, "mr": 1700, "hybrid": 2200}, "note": "경보장치 4개 · 주 7회 정수1+3천만"},
            {"id": "eclipse_commando", "tier": "T3", "name": "별동대 토벌", "aliases": ["별동대", "별동대토벌"], "acc": 1700, "crit": 3200, "etaMin": 1, "pierceCut": 0, "questId": "eclipse_boss", "statCut": {"single": 1500, "mr": 1600, "hybrid": 2000}, "note": "평타 전용 · 피타 +1강 & 회피의 쿠키"},
            {"id": "siokahn_boss", "tier": "T3", "name": "시오칸하임 보스", "aliases": ["시보", "시오칸보스"], "acc": 1680, "crit": 3200, "etaMin": 5, "pierceCut": 15000, "questId": "shiokan_odin", "statCut": {"single": 1600, "mr": 1700, "hybrid": 2200}, "note": "에타 5+ 구간 보스"},
            {"id": "army_training", "tier": "T3", "name": "달의 여왕 군대 훈련소", "aliases": ["훈련소", "군훈", "군대훈련소"], "acc": 1700, "crit": 3200, "etaMin": 10, "pierceCut": 15000, "questId": "eclipse_boss", "statCut": {"single": 1650, "mr": 1800, "hybrid": 2300}, "note": "주 7회 · 정수 2 + 경험치 50억 + 3천만"},
            {"id": "siokahn_odin", "tier": "T3", "name": "시오칸하임 오딘 전면전", "aliases": ["오딘", "오딘전면전"], "acc": 1700, "crit": 3300, "etaMin": 10, "pierceCut": 15500, "questId": "shiokan_odin", "statCut": {"single": 1700, "mr": 1850, "hybrid": 2400}, "note": "주 7회 · 경험의 정수 1개"},
            {"id": "vestige", "tier": "T3", "name": "베스티지 (성난 빅테디)", "aliases": ["베스", "베스티지", "빅테디"], "acc": 1800, "crit": 3500, "etaMin": 5, "pierceCut": 16500, "questId": "apeteria_normal", "statCut": {"single": 1750, "mr": 1900, "hybrid": 2500}, "note": "7시 2분 대기 → 11시 빅테디 (오방베스 묶음)"},
            {"id": "orly_hell", "tier": "T3", "name": "오를리 방어전 (지옥)", "aliases": ["오방", "오방헬", "오를리지옥"], "acc": 2150, "crit": 4000, "etaMin": 5, "pierceCut": 18000, "questId": "apeteria_normal", "statCut": {"single": 1900, "mr": 2100, "hybrid": 2700}, "note": "주 7회 · 오방베스 묶음 파티 핵심"},
            {"id": "apeteria_normal", "tier": "T4", "name": "아페테리아 (일반)", "aliases": ["아일", "아일단", "아페일반", "아페테리아일반"], "acc": 2150, "crit": 4000, "etaMin": 5, "pierceCut": 19000, "questId": "apeteria_normal", "statCut": {"single": 1900, "mr": 2100, "hybrid": 2800}, "note": "에타 5+ · 고방 5 · 고체 10 · 8인 레이드"},
            {"id": "architect_mine", "tier": "T4", "name": "설계자의 채굴장", "aliases": ["채굴장", "설계자채굴장"], "acc": 2150, "crit": 4000, "etaMin": 10, "pierceCut": 19000, "questId": "apeteria_normal", "statCut": {"single": 2000, "mr": 2200, "hybrid": 2900}, "note": "명중 2,150+ 구간"},
            {"id": "eclipse_raid", "tier": "T4", "name": "이클립스 토벌전", "aliases": ["토벌전", "이토", "이클토벌"], "acc": 2300, "crit": 4300, "etaMin": 21, "pierceCut": 21000, "questId": "apeteria_normal", "statCut": {"single": 2400, "mr": 2600, "hybrid": 3100}, "note": "시에나 8부위 · 필수 내실 완료"},
            {"id": "apeteria_hard", "tier": "T4", "name": "아페테리아 (어려움)", "aliases": ["아어", "아페어려움", "아페테리아어려움"], "acc": 2450, "crit": 4300, "etaMin": 21, "pierceCut": 23000, "questId": "apeteria_normal", "statCut": {"single": 2500, "mr": 2700, "hybrid": 3200}, "note": "아일과 보상 공유 · MR 투구 우선"},
            {"id": "final_battle", "tier": "T5", "name": "최후의 결전", "aliases": ["최결", "최후의결전"], "acc": 2450, "crit": 4500, "etaMin": 30, "pierceCut": 24000, "questId": "apeteria_normal", "statCut": {"single": 2700, "mr": 2900, "hybrid": 3500}, "note": "코어 합 300+ 기준"},
            {"id": "void_realm", "tier": "T5", "name": "공허의 영역", "aliases": ["공허", "공허의영역"], "acc": 2500, "crit": 4300, "etaMin": 41, "pierceCut": 24000, "questId": "gaiden_6_p2", "statCut": {"single": 3000, "mr": 3100, "hybrid": 3800}, "note": "주화단 주력 사냥터 (에타 41+)"},
            {"id": "coin_squad", "tier": "T5", "name": "주화단 (에타 41+ · 환희/슬픔/공허)", "aliases": ["주화단", "세크리드주화단", "주화파밍"], "acc": 2650, "crit": 4300, "etaMin": 41, "pierceCut": 26000, "questId": "gaiden_6_p2", "statCut": {"single": 3100, "mr": 3100, "hybrid": 3900}, "note": "에타 41+ · 마을 스탯 3,100 수준 · 상자깡 드랍률 ~10% (계열·내실별 예산 편차 큼)"},
            {"id": "joy_sorrow_hard", "tier": "T5", "name": "추종하는 환희 · 응시하는 슬픔 (어려움)", "aliases": ["환어", "슬어", "환희어려움", "슬픔어려움"], "acc": 2950, "crit": 4600, "etaMin": 50, "pierceCut": 30000, "questId": "gaiden_6_p2", "statCut": {"single": 3500, "mr": 3800, "hybrid": 4800}, "note": "엔드 세크리드 구간 · 감정 격리실과 주간 SEED 한도 공유"},
            {"id": "emotion_chamber", "tier": "T5", "name": "감정 격리실 (2026.11 최상위 1인)", "aliases": ["격리실", "감격", "감정격리실", "설계자"], "acc": 2950, "crit": 4800, "etaMin": 65, "pierceCut": 30000, "questId": "emotion_chamber", "statCut": {"single": 3900, "mr": 4310, "hybrid": 6080}, "note": "에타 65+ · 테시스 코어 합 210+ · 주 3회 완주"},
        ],
    }
    p.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"OK: data/advisor-targets.json created ({len(data['targets'])} bosses + bundleAliases)")


def patch_state_js() -> None:
    p = ROOT / "js" / "state.js"
    src = p.read_text(encoding="utf-8")
    if "createDefaultPlanState" in src:
        print("OK: js/state.js already has profile.plan")
        return

    plan_helpers = '''  function createDefaultPlanState() {
    return {
      targetId: "",
      budgetEok: 100,
      burningMode: "burning",
      spendStyle: "value",
      pinnedAt: "",
      customCostsEok: {},
      customCuts: {},
      manualDoneIds: []
    };
  }

  function normalizePlanState(raw) {
    var def = createDefaultPlanState();
    var r = raw && typeof raw === "object" ? raw : {};
    var allowedSpend = ["f2p_min", "value", "fast_seed"];
    return {
      targetId: typeof r.targetId === "string" ? r.targetId.trim() : "",
      budgetEok: Math.max(0, toFiniteNumber(r.budgetEok, def.budgetEok)),
      burningMode: r.burningMode === "noburning" ? "noburning" : "burning",
      spendStyle: allowedSpend.indexOf(r.spendStyle) >= 0 ? r.spendStyle : "value",
      pinnedAt: typeof r.pinnedAt === "string" ? r.pinnedAt : "",
      customCostsEok: r.customCostsEok && typeof r.customCostsEok === "object" ? r.customCostsEok : {},
      customCuts: r.customCuts && typeof r.customCuts === "object" ? r.customCuts : {},
      manualDoneIds: uniqueArray(r.manualDoneIds)
    };
  }

'''
    src = replace_exact(src, "  function createDefaultRoutineState() {", plan_helpers + "  function createDefaultRoutineState() {", "state.planHelpers")
    src = replace_exact(
        src,
        "      routine: createDefaultRoutineState()\n    };",
        "      routine: createDefaultRoutineState(),\n      plan: createDefaultPlanState()\n    };",
        "state.createProfile.plan",
    )
    src = replace_exact(
        src,
        "      routine: normalizeRoutineState(p.routine)\n    };",
        "      routine: normalizeRoutineState(p.routine),\n      plan: normalizePlanState(p.plan)\n    };",
        "state.normalizeProfile.plan",
    )
    src = replace_exact(
        src,
        '''  function resetBuildState() {
    var p = getActiveProfile();
    p.build = createDefaultBuildState(p.job);
    save();
    return p.build;
  }''',
        '''  function resetBuildState() {
    var p = getActiveProfile();
    p.build = createDefaultBuildState(p.job);
    save();
    return p.build;
  }

  function getPlanState(profile) {
    var p = profile || getActiveProfile();
    p.plan = normalizePlanState(p.plan);
    return p.plan;
  }

  function savePlanState(nextPlan) {
    var p = getActiveProfile();
    p.plan = normalizePlanState(nextPlan);
    save();
    return p.plan;
  }

  function resetPlanState() {
    var p = getActiveProfile();
    p.plan = createDefaultPlanState();
    save();
    return p.plan;
  }''',
        "state.planApi",
    )
    src = replace_exact(
        src,
        "    resetBuildState: resetBuildState,",
        "    resetBuildState: resetBuildState,\n    getPlanState: getPlanState,\n    savePlanState: savePlanState,\n    resetPlanState: resetPlanState,",
        "state.exports.plan",
    )
    p.write_text(src, encoding="utf-8")
    print("OK: js/state.js patched with profile.plan")


def patch_sync_and_index() -> None:
    sp = ROOT / "scripts" / "sync_data_js.py"
    ssrc = sp.read_text(encoding="utf-8")
    if "advisor-targets.json" not in ssrc:
        ssrc = replace_exact(
            ssrc,
            '''        # Validate calc-farming.json
        calc_farming = load_json_object(DATA_DIR / "calc-farming.json")
        for fk in ("abandonRoad", "elsoCaps", "coinSquad"):
            if fk not in calc_farming:
                raise ValueError(f"calc-farming.json missing '{fk}'")''',
            '''        # Validate calc-farming.json
        calc_farming = load_json_object(DATA_DIR / "calc-farming.json")
        for fk in ("abandonRoad", "elsoCaps", "coinSquad"):
            if fk not in calc_farming:
                raise ValueError(f"calc-farming.json missing '{fk}'")

        # Validate advisor-targets.json
        advisor_targets = load_json_object(DATA_DIR / "advisor-targets.json")
        adv_list = advisor_targets.get("targets") or []
        if len(adv_list) < 20:
            raise ValueError(f"advisor-targets.json targets must have >=20 bosses, got {len(adv_list)}")
        check_unique_ids(adv_list, "advisor-targets.json.targets")''',
            "syncDataJs.validateAdvisor",
        )
        ssrc = replace_exact(
            ssrc,
            '    (DATA_DIR / "calc-farming.data.js").write_text(calc_farming_js, encoding="utf-8")',
            '    (DATA_DIR / "calc-farming.data.js").write_text(calc_farming_js, encoding="utf-8")\n\n'
            '    advisor_targets_js = (\n'
            '        "// Auto-generated from data/advisor-targets.json by scripts/sync_data_js.py for file:// fallback\\n"\n'
            '        "window.TW_FALLBACK_DATA = window.TW_FALLBACK_DATA || {};\\n"\n'
            '        f"window.TW_FALLBACK_DATA.advisorTargets = {json.dumps(advisor_targets, ensure_ascii=False, indent=2)};\\n"\n'
            '    )\n'
            '    (DATA_DIR / "advisor-targets.data.js").write_text(advisor_targets_js, encoding="utf-8")',
            "syncDataJs.writeAdvisor",
        )
        sp.write_text(ssrc, encoding="utf-8")
        print("OK: scripts/sync_data_js.py patched")

    ip = ROOT / "index.html"
    isrc = ip.read_text(encoding="utf-8")
    if "advisor-targets.data.js" not in isrc:
        isrc = replace_exact(
            isrc,
            '  <script src="./data/calc-farming.data.js"></script>',
            '  <script src="./data/calc-farming.data.js"></script>\n  <script src="./data/advisor-targets.data.js"></script>',
            "index.advisorData",
        )
    if "advisor-engine.js" not in isrc:
        isrc = replace_exact(
            isrc,
            '  <script src="./js/app.js"></script>',
            '  <script src="./js/advisor-engine.js"></script>\n  <script src="./js/app.js"></script>',
            "index.advisorEngineScript",
        )
    ip.write_text(isrc, encoding="utf-8")
    print("OK: index.html patched")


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
  "data/calc-farming.data.js",
  "data/advisor-targets.data.js",
  "js/char-rules.js",
  "js/state.js",
  "js/calc.js",
  "js/calc-farming.js",
  "js/my-build.js",
  "js/advisor-engine.js"
]) {
  vm.runInNewContext(fs.readFileSync(path.join(root, rel), "utf8"), sandbox, { filename: rel });
}

const fb = sandbox.TW_FALLBACK_DATA;
sandbox.TWState.load([]);
sandbox.TWCalc.init({ items: fb.items, hitData: fb.calcHit });
sandbox.TWCalcFarming.init({ data: fb.calcFarming });
sandbox.TWBuild.init({ items: fb.items, abilities: fb.abilities, options: fb.options, damageData: fb.calcDamage, hitData: fb.calcHit });
sandbox.TWAdvisorEngine.init({ data: fb.advisorTargets });

const E = sandbox.TWAdvisorEngine;
const r1 = E.resolveTargetFromText("오방베스 최소 버프 알려줘");
const r2 = E.resolveTargetFromText("주화단 진입 진단");
const r3 = E.resolveTargetFromText("아어 스펙업 플랜");

const uF2p = E.recommendCostEffectiveUpgrades("apeteria_normal", 150, { burningMode: "burning", spendStyle: "f2p_min" });
const uFast = E.recommendCostEffectiveUpgrades("apeteria_normal", 150, { burningMode: "burning", spendStyle: "fast_seed" });

console.log(JSON.stringify({
  A1_resolve: {
    obangbes: { isBundle: r1.isBundle, targetIds: r1.targetIds },
    coinSquad: r2.id,
    apeteriaHard: r3.id,
    ok: r1.isBundle && r1.targetIds.join(",") === "vestige,orly_hell" && r2.id === "coin_squad" && r3.id === "apeteria_hard"
  },
  A2_styleDiff: {
    f2pHasElsoRoute: uF2p.recommendations.some((x) => x.id === "upg_f2p_elso_route"),
    fastHasSienaEnch: uFast.recommendations.some((x) => x.id === "upg_fast_siena_ench"),
    f2pSpend: uF2p.estimatedSpendEok,
    fastSpend: uFast.estimatedSpendEok,
    ok: uF2p.recommendations.some((x) => x.id === "upg_f2p_elso_route") && uFast.recommendations.some((x) => x.id === "upg_fast_siena_ench")
  }
}, null, 2));
'''
    res = subprocess.run([node_bin, "-e", verify_js, str(ROOT)], capture_output=True, text=True)
    if res.returncode != 0:
        print("VERIFY ERROR:", res.stderr, file=sys.stderr)
        sys.exit(1)
    print("\n=== Step 6-A 자동 검증 결과 (A1~A2) ===")
    print(res.stdout.strip())


def main() -> int:
    try:
        create_advisor_targets_json()
        patch_state_js()
        patch_sync_and_index()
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