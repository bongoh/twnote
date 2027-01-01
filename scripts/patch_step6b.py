#!/usr/bin/env python3
"""Step 6-B: Wire js/advisor-chat.js into index.html, js/app.js (Home Plan Widget), and css/style.css + verify."""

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


def patch_index_html() -> None:
    p = ROOT / "index.html"
    src = p.read_text(encoding="utf-8")
    if "./js/advisor-chat.js" in src:
        print("OK: index.html already loads js/advisor-chat.js")
        return
    if "./js/advisor-engine.js" in src:
        src = replace_exact(
            src,
            '  <script src="./js/advisor-engine.js"></script>',
            '  <script src="./js/advisor-engine.js"></script>\n  <script src="./js/advisor-chat.js"></script>',
            "index.advisorChatAfterEngine",
        )
    else:
        src = replace_exact(
            src,
            '  <script src="./js/app.js"></script>',
            '  <script src="./js/advisor-engine.js"></script>\n  <script src="./js/advisor-chat.js"></script>\n  <script src="./js/app.js"></script>',
            "index.advisorChatBeforeApp",
        )
    p.write_text(src, encoding="utf-8")
    print("OK: index.html patched")


def patch_app_js() -> None:
    p = ROOT / "js" / "app.js"
    src = p.read_text(encoding="utf-8")

    # 1) Home widget injection in renderHome()
    if "renderHomeWidgetHtml" not in src:
        src = replace_exact(
            src,
            '''      '<div class="home-section-grid home-section-grid-wide">' +''',
            '''      (global.TWAdvisorChat && global.TWAdvisorChat.renderHomeWidgetHtml ? global.TWAdvisorChat.renderHomeWidgetHtml() : "") +
      '<div class="home-section-grid home-section-grid-wide">' +''',
            "app.renderHome.planWidget",
        )

    # 2) Refresh advisor chat on profile switch / mutation
    if "global.TWAdvisorChat.refresh" not in src:
        src = replace_exact(
            src,
            '  function syncModulesAfterProfileChange() {',
            '  function syncModulesAfterProfileChange() {\n    if (global.TWAdvisorChat && global.TWAdvisorChat.refresh) global.TWAdvisorChat.refresh();',
            "app.syncModules.advisorRefresh",
        )

    # 3) Bind home widget events in bindEvents()
    if "bindHomeWidgetEvents" not in src:
        src = replace_exact(
            src,
            '    // Home dashboard events\n    $("homeContent").addEventListener("click", function (e) {',
            '    // Home dashboard events\n    if (global.TWAdvisorChat && global.TWAdvisorChat.bindHomeWidgetEvents) {\n      global.TWAdvisorChat.bindHomeWidgetEvents($("homeContent"));\n    }\n    $("homeContent").addEventListener("click", function (e) {',
            "app.bindEvents.homePlan",
        )

    # 4) Initialize TWAdvisorEngine & TWAdvisorChat in init()
    if "global.TWAdvisorChat.init" not in src:
        init_block = '''    if (global.TWAdvisorEngine && global.TWAdvisorEngine.init) {
      global.TWAdvisorEngine.init({
        data: (global.TW_FALLBACK_DATA && global.TW_FALLBACK_DATA.advisorTargets) || null
      });
    }

    if (global.TWAdvisorChat && global.TWAdvisorChat.init) {
      global.TWAdvisorChat.init({
        onPlanUpdated: function () {
          renderHome();
          if (global.TWBuild) global.TWBuild.render();
          if (global.TWCalc) global.TWCalc.render();
        },
        onJumpToQuest: function (questId) {
          if (global.TWNav) global.TWNav.setActiveRoute({ groupKey: "quests", itemId: "quests-graph" });
          showView("quests");
          selectNode(questId, true);
        },
        onOpenCalcTab: function (calcSubTab) {
          if (global.TWNav) {
            global.TWNav.setActiveRoute({
              groupKey: "calc",
              itemId: CALC_SUBTAB_TO_NAV_ID[calcSubTab] || "calc-acc"
            });
          }
          showView("calc");
          if (global.TWCalc && global.TWCalc.setActiveSubTab) {
            global.TWCalc.setActiveSubTab(calcSubTab || "hit");
          }
        },
        onOpenBuildCompare: function () {
          if (global.TWNav) global.TWNav.setActiveRoute({ groupKey: "build", itemId: "build-compare" });
          showView("build");
          if (global.TWBuild && global.TWBuild.setActiveSubTab) global.TWBuild.setActiveSubTab("compare");
        },
        onToast: showToast
      });
    }

    if (global.TWNav) {
      global.TWNav.init({'''
        src = replace_exact(src, "    if (global.TWNav) {\n      global.TWNav.init({", init_block, "app.init.advisorChat")

    p.write_text(src, encoding="utf-8")
    print("OK: js/app.js patched")


def patch_style_css() -> None:
    p = ROOT / "css" / "style.css"
    src = p.read_text(encoding="utf-8")
    marker = "/* === Step 6-B: Advisor Chat & Home Plan Widget === */"
    if marker in src:
        print("OK: css/style.css already has Step 6-B styles")
        return

    css_add = f"""

{marker}
.adv-home-plan-card {{
  margin-bottom: 16px;
  border: 1px solid var(--border, #d8e1ee);
}}
.adv-plan-head {{
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 10px;
  flex-wrap: wrap;
  margin-bottom: 12px;
}}
.adv-plan-head h3 {{
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
  margin: 0 0 4px;
}}
.adv-progress-pill, .adv-elso-pill, .adv-bundle-tag {{
  font-size: 11px;
  font-weight: 700;
  padding: 2px 8px;
  border-radius: 999px;
  background: rgba(56, 189, 248, 0.14);
  color: var(--primary, #2563eb);
}}
.adv-elso-pill {{
  background: rgba(16, 185, 129, 0.14);
  color: #059669;
  margin-left: 6px;
}}
.adv-plan-sub {{
  font-size: 12.6px;
  color: var(--muted, #64748b);
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
}}
.adv-status-ok {{ color: #10b981; font-weight: 700; }}
.adv-status-gap {{ color: #d97706; font-weight: 700; }}
.adv-plan-head-actions {{ display: flex; gap: 6px; flex-wrap: wrap; }}
.adv-plan-controls {{
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
  margin-bottom: 12px;
}}
.adv-target-select {{ min-width: 220px; flex: 1; }}
.adv-budget-field {{
  display: inline-flex;
  align-items: center;
  gap: 5px;
  font-size: 12px;
  font-weight: 600;
}}
.adv-budget-field input {{ width: 82px; text-align: right; }}
.adv-seg-mini {{
  display: inline-flex;
  border: 1px solid var(--border, #cbd5e1);
  border-radius: 8px;
  overflow: hidden;
}}
.adv-seg-btn {{
  background: transparent;
  color: var(--muted, #64748b);
  border: none;
  padding: 5px 9px;
  font-size: 11.8px;
  font-weight: 700;
  cursor: pointer;
}}
.adv-seg-btn.active {{
  background: var(--primary, #2563eb);
  color: #fff;
}}
.adv-custom-cut-box {{
  display: flex;
  align-items: flex-end;
  gap: 10px;
  flex-wrap: wrap;
  padding: 10px 12px;
  margin-bottom: 12px;
  border-radius: 10px;
  background: var(--soft, rgba(148, 163, 184, 0.08));
  border: 1px dashed var(--border, #cbd5e1);
}}
.adv-custom-cut-box label {{
  display: flex;
  flex-direction: column;
  gap: 3px;
  font-size: 11.5px;
  font-weight: 600;
}}
.adv-custom-cut-box input {{ width: 105px; }}
.adv-gauge-grid {{
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(195px, 1fr));
  gap: 10px;
  margin-bottom: 12px;
}}
.adv-gauge-card {{
  padding: 10px 12px;
  border-radius: 10px;
  background: var(--soft, rgba(148, 163, 184, 0.08));
  border: 1px solid var(--border, #e2e8f0);
}}
.adv-gauge-top {{
  display: flex;
  justify-content: space-between;
  gap: 6px;
  font-size: 12px;
  margin-bottom: 6px;
}}
.adv-step-list {{
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 6px;
}}
.adv-step-row {{
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 10px;
  padding: 8px 10px;
  border-radius: 9px;
  border: 1px solid var(--border, #e2e8f0);
  background: var(--surface, transparent);
}}
.adv-step-row.is-done .adv-step-title {{
  text-decoration: line-through;
  opacity: 0.6;
}}
.adv-step-main {{
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
  font-size: 12.6px;
  cursor: pointer;
}}
.adv-phase-tag {{
  font-size: 10.5px;
  font-weight: 800;
  padding: 2px 6px;
  border-radius: 6px;
  background: rgba(56, 189, 248, 0.16);
  color: var(--primary, #2563eb);
}}
.adv-phase-tag.is-p2 {{ background: rgba(245, 158, 11, 0.16); color: #d97706; }}
.adv-phase-tag.is-p3 {{ background: rgba(139, 92, 246, 0.16); color: #7c3aed; }}
.adv-auto-tag {{ font-style: normal; font-size: 11px; color: #10b981; font-weight: 700; }}

/* Floating Chat Button & Drawer */
.adv-fab {{
  position: fixed;
  right: 20px;
  bottom: 22px;
  z-index: 85;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 11px 16px;
  border-radius: 999px;
  border: 1px solid rgba(56, 189, 248, 0.45);
  background: var(--primary, #2563eb);
  color: #fff;
  font-size: 13px;
  font-weight: 800;
  box-shadow: 0 8px 24px rgba(15, 23, 42, 0.28);
  cursor: pointer;
}}
.adv-drawer-backdrop {{
  position: fixed;
  inset: 0;
  background: rgba(15, 23, 42, 0.45);
  z-index: 89;
  display: none;
}}
.adv-chat-drawer {{
  position: fixed;
  top: 0;
  right: 0;
  bottom: 0;
  width: min(430px, 100vw);
  z-index: 90;
  background: var(--surface, #ffffff);
  color: var(--text, #0f172a);
  border-left: 1px solid var(--border, #e2e8f0);
  box-shadow: -10px 0 30px rgba(15, 23, 42, 0.24);
  display: none;
  flex-direction: column;
}}
.adv-chat-root.is-open .adv-drawer-backdrop {{ display: block; }}
.adv-chat-root.is-open .adv-chat-drawer {{ display: flex; }}
.adv-drawer-head {{
  padding: 14px 16px;
  border-bottom: 1px solid var(--border, #e2e8f0);
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 10px;
}}
.adv-ctx-badge {{ font-size: 11.4px; color: var(--muted, #64748b); margin-top: 2px; }}
.adv-drawer-stylebar {{
  padding: 9px 14px;
  border-bottom: 1px solid var(--border, #e2e8f0);
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}}
.adv-quick-bar {{
  padding: 8px 14px;
  display: flex;
  gap: 6px;
  flex-wrap: wrap;
  border-bottom: 1px solid var(--border, #e2e8f0);
}}
.adv-quick-chip {{
  font-size: 11.4px;
  font-weight: 600;
  padding: 4px 9px;
  border-radius: 999px;
  border: 1px solid var(--border, #cbd5e1);
  background: var(--soft, rgba(148, 163, 184, 0.1));
  color: var(--text, inherit);
  cursor: pointer;
}}
.adv-quick-chip:hover {{ border-color: var(--primary, #2563eb); color: var(--primary, #2563eb); }}
.adv-msg-scroll {{
  flex: 1;
  overflow-y: auto;
  padding: 14px;
  display: flex;
  flex-direction: column;
  gap: 10px;
}}
.adv-welcome {{
  font-size: 12.6px;
  line-height: 1.6;
  padding: 12px;
  border-radius: 10px;
  background: var(--soft, rgba(148, 163, 184, 0.1));
  color: var(--muted, #64748b);
}}
.adv-bubble.is-user {{
  align-self: flex-end;
  max-width: 85%;
  padding: 8px 12px;
  border-radius: 12px 12px 2px 12px;
  background: var(--primary, #2563eb);
  color: #fff;
  font-size: 12.8px;
  font-weight: 600;
}}
.adv-bubble.is-bot {{ align-self: stretch; }}
.adv-msg-card {{
  border: 1px solid var(--border, #cbd5e1);
  border-radius: 12px;
  padding: 12px;
  background: var(--soft, rgba(148, 163, 184, 0.08));
  font-size: 12.4px;
}}
.adv-msg-card-head {{
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
  margin-bottom: 6px;
}}
.adv-gap-summary {{
  padding: 6px 8px;
  border-radius: 7px;
  background: var(--surface, rgba(255, 255, 255, 0.5));
  margin-bottom: 8px;
  font-size: 12px;
}}
.adv-sub-sec {{ margin-top: 8px; }}
.adv-sub-title {{ font-size: 11.4px; font-weight: 800; color: var(--muted, #64748b); margin-bottom: 4px; }}
.adv-card-row {{
  display: flex;
  justify-content: space-between;
  gap: 8px;
  padding: 3px 0;
  border-bottom: 1px dashed var(--border, rgba(148, 163, 184, 0.25));
}}
.adv-card-row:last-child {{ border-bottom: none; }}
.adv-msg-actions {{
  display: flex;
  gap: 6px;
  flex-wrap: wrap;
  margin-top: 10px;
}}
.adv-input-bar {{
  padding: 10px 12px;
  border-top: 1px solid var(--border, #e2e8f0);
  display: flex;
  gap: 8px;
}}
.adv-input-bar input {{ flex: 1; }}

@media (max-width: 768px) {{
  .adv-fab {{ bottom: 76px; right: 14px; padding: 9px 13px; }}
}}
"""
    p.write_text(src + css_add, encoding="utf-8")
    print("OK: css/style.css appended Step 6-B styles")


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
  document: { getElementById: () => null, querySelector: () => null, body: null }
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
  "js/advisor-engine.js",
  "js/advisor-chat.js"
]) {
  vm.runInNewContext(fs.readFileSync(path.join(root, rel), "utf8"), sandbox, { filename: rel });
}

const fb = sandbox.TW_FALLBACK_DATA;
sandbox.TWState.load([]);
sandbox.TWCalc.init({ items: fb.items, hitData: fb.calcHit });
sandbox.TWCalcFarming.init({ data: fb.calcFarming });
sandbox.TWBuild.init({ items: fb.items, abilities: fb.abilities, options: fb.options, damageData: fb.calcDamage, hitData: fb.calcHit });
sandbox.TWAdvisorEngine.init({ data: fb.advisorTargets });
sandbox.TWAdvisorChat.init({});

const C = sandbox.TWAdvisorChat;

// B1: Korean local intent & entity parsing
const q1 = C.parseUserQuery("노버닝 무과금으로 어헬 가려면 뭐부터 해야 해?");
const q2 = C.parseUserQuery("200억으로 아일 플랜 짜줘");
const q3 = C.parseUserQuery("오방베스 최소 버프 알려줘");
const q4 = C.parseUserQuery("내 세팅 구멍 부위 찾기");

// B2: Save plan & render Home MyPage widget HTML
sandbox.TWState.savePlanState({
  targetId: q2.targetId,
  budgetEok: q2.budgetEok,
  burningMode: q1.burningMode,
  spendStyle: q1.spendStyle
});
const widgetHtml = C.renderHomeWidgetHtml();

// B3: Toggle manual step & verify persistence
const firstStepId = q2.plan.steps[0].id;
const toggledOn = C.togglePlanStep(firstStepId);
const evaluated = sandbox.TWAdvisorEngine.evaluateSavedPlan(sandbox.TWState.getPlanState());
const stepAfter = evaluated.steps.find((s) => s.id === firstStepId);

console.log(JSON.stringify({
  B1_parse: {
    q1: { targetId: q1.targetId, burning: q1.burningMode, spend: q1.spendStyle },
    q2: { targetId: q2.targetId, budgetEok: q2.budgetEok },
    q3: { intent: q3.intent, targetId: q3.targetId, isBundle: q3.isBundle },
    q4: { intent: q4.intent, weakCount: q4.weakSlots.length },
    ok: q1.targetId === "abyss_hell" && q1.burningMode === "noburning" && q1.spendStyle === "f2p_min" &&
        q2.targetId === "apeteria_normal" && q2.budgetEok === 200 &&
        q3.intent === "buff" && q3.isBundle === true && q4.intent === "weak"
  },
  B2_homeWidget: {
    hasTargetTitle: widgetHtml.includes("아페테리아 (일반)"),
    has4Gauges: (widgetHtml.match(/adv-gauge-card/g) || []).length === 4,
    hasSteps: widgetHtml.includes("adv-step-row"),
    ok: widgetHtml.includes("아페테리아 (일반)") && (widgetHtml.match(/adv-gauge-card/g) || []).length === 4
  },
  B3_manualStepToggle: {
    stepId: firstStepId,
    toggledOn,
    doneAfterEval: Boolean(stepAfter && stepAfter.done),
    ok: toggledOn === true && Boolean(stepAfter && stepAfter.done)
  }
}, null, 2));
'''
    res = subprocess.run([node_bin, "-e", verify_js, str(ROOT)], capture_output=True, text=True)
    if res.returncode != 0:
        print("VERIFY ERROR:", res.stderr, file=sys.stderr)
        sys.exit(1)
    print("\n=== Step 6-B 자동 검증 결과 (B1~B3) ===")
    print(res.stdout.strip())


def main() -> int:
    try:
        patch_index_html()
        patch_app_js()
        patch_style_css()
        run_node_verifications()
    except Exception as exc:
        print(f"ERROR: {exc}", file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main())