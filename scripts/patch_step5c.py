#!/usr/bin/env python3
"""Step 5-C: Create data/calc-farming.json, wire #12 Farming Calc, #7 onekill presets, Farming Guide, and MegaMenu."""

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


def create_calc_farming_json() -> None:
    p = ROOT / "data" / "calc-farming.json"
    data = {
        "version": "2026.12",
        "abandonRoad": {
            "npc": "켈티카 왕성가 NPC 아크레아",
            "gemValues": {"low": 50, "mid": 500, "high": 5000, "top": 50000},
            "stageNotes": [
                {"stage": "4단계 (4밴던)", "drops": "하급(50만) ~ 상급(5,000만)", "feature": "최상급 미드랍 · 클리어 빠르고 수익 편차 적음", "recommend": "안정적 고속 순회 / 중스펙"},
                {"stage": "5단계 (5밴던)", "drops": "하급(50만) ~ 최상급(5억)", "feature": "최상급(5억) 드랍으로 평균 순익 우위 · 단기 편차 큼", "recommend": "명중 1,050+ & 클리어 타임 유지 시 추천"},
                {"stage": "회차 손익분기", "drops": "3지역(필멸·카디프·오를란느) 각 10회", "feature": "회차마다 입장료 상승 · 11회차부터 입장료 급등", "recommend": "지역별 주 10회 컷 권장"},
            ],
        },
        "elsoCaps": {
            "maxWallet": 10000000,
            "resetNote": "매주 월요일 00:00 초기화 (명의당 1개 룬 계정 · 계정 내 공유)",
            "tiers": [
                {"label": "1 ~ 310 레벨", "etaMin": -1, "cap": 140000},
                {"label": "310 레벨 / 4차 각성", "etaMin": 0, "cap": 280000},
                {"label": "에타 1레벨", "etaMin": 1, "cap": 420000},
                {"label": "에타 11레벨", "etaMin": 11, "cap": 437500},
                {"label": "에타 21레벨", "etaMin": 21, "cap": 455000},
                {"label": "에타 31레벨", "etaMin": 31, "cap": 472500},
                {"label": "에타 41레벨 (주화단)", "etaMin": 41, "cap": 490000},
                {"label": "에타 51레벨", "etaMin": 51, "cap": 507500},
                {"label": "에타 61레벨", "etaMin": 61, "cap": 525000},
                {"label": "에타 71레벨+", "etaMin": 71, "cap": 542500},
            ],
            "capBuffs": [
                {"id": "elso_plus_200k", "label": "[ELSO] 주간 획득 상한 증가 (+200,000)", "type": "flat", "value": 200000, "note": "다이어리/패스 보상 · 사용 시 다다음 주 월 00시까지 2주 적용"},
                {"id": "tales_pass_elso", "label": "테일즈 패스 엘소 효과 (+10% · 레어 +200%)", "type": "pct", "value": 10, "note": "엘소 사냥터 레어·스페셜 드랍률 +200% 동시 적용"},
                {"id": "vianu_blessing", "label": "비아누의 축복 (+20%)", "type": "pct", "value": 20, "note": "최상위 사냥터 주간 상한 +20%"},
            ],
            "spots": [
                {"name": "사과의 섬 - 프시키의 허상", "gearReq": "칼라그 ~ 아퀼루스 (뉴비)", "rateText": "일 최대 2시간 · 안정 입문", "tip": "뉴비 엘소 자급 및 태청금액신단(투투 교환) 기반"},
                {"name": "시오칸하임 - 형제의 대장간", "gearReq": "어비스 세트 이상 (1~2킬)", "rateText": "시간당 약 15만 ELSO", "tip": "에타 Lv.5~80+ 사냥과 엘소 파밍 동시 진행"},
                {"name": "루비코나 - 팔색조의 꿈", "gearReq": "어비스 세트 이상 (방구차)", "rateText": "풀 레어 30분 약 15만 / 30회 ~18만 (추입 포함 ~41만)", "tip": "파괴정령 아나이스 등 이속·장판 방구차 최고 효율"},
            ],
            "rareDopingChecklist": [
                {"id": "rd_pass", "name": "테일즈 패스 엘소 효과 (+200%)", "source": "시즌 패스"},
                {"id": "rd_loto", "name": "로토의 문장", "source": "엘티보 눈사람 족장"},
                {"id": "rd_clover", "name": "행운의 네잎클로버 상자", "source": "엘티보 눈사람 족장"},
                {"id": "rd_goodjob", "name": "참 잘했어요 훈장", "source": "도전 과제"},
                {"id": "rd_explore", "name": "탐험 버프 (레어)", "source": "Alt+S 소울링크 탐험"},
                {"id": "rd_club", "name": "클럽 버프", "source": "액시피터 클럽보스"},
                {"id": "rd_illumi", "name": "일루미네이션 음료", "source": "이벤트"},
                {"id": "rd_title", "name": "룬의 아이들 V / 빙고 칭호", "source": "만렙 8캐릭 / 거래소 2~3억"},
                {"id": "rd_helm", "name": "투구 부가옵션 (레어 +50%)", "source": "거래소 / 부여석"},
                {"id": "rd_card", "name": "몬스터 카드 (+4 레어 / +4 이속)", "source": "8스킬 금카드"},
                {"id": "rd_pet", "name": "펫 S 보물찾기 + N-리브리오 자동 줍기", "source": "눈사람 족장 / 캐시샵"},
            ],
        },
        "coinSquad": {
            "entryCriteria": {"etaLv": 41, "townStat": 3100, "voidAcc": 2500, "bossAcc": 2650},
            "boxDropRatePct": 10,
            "defaultCoinPriceEok": 50,
            "craftCoinsPerItem": 50,
            "note": "단일/마방/물복·마검 계열 및 마갑·아뮬렛·렐릭·내실 유무에 따라 최소 세팅 예산 편차가 큼",
        },
    }
    p.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print("OK: data/calc-farming.json created")


def patch_calc_phase_b_json() -> None:
    p = ROOT / "data" / "calc-phase-b.json"
    d = json.loads(p.read_text(encoding="utf-8"))
    grounds = d.get("onekill", {}).get("grounds", [])
    existing = {g.get("id") for g in grounds}
    to_add = [
        {"id": "psyche_illusion", "name": "사과의 섬 - 허상", "hp": 12000000, "isUndead": False, "note": "뉴비 엘소(ELSO) 파밍 사냥터 (HP는 참고치 · 직접 입력 탭에서 조정 가능)"},
        {"id": "palsaek_dream", "name": "루비코나 - 팔색조의 꿈", "hp": 32000000, "isUndead": False, "note": "방구차 엘소 고속 파밍 사냥터 (풀 레어 30분 ~15만 ELSO)"},
        {"id": "void_realm_ok", "name": "공허의 영역 (주화단)", "hp": 75000000, "isUndead": False, "note": "에타 41+ 주화단 사냥터 (명중 2,500+ 요구)"},
    ]
    custom_idx = next((i for i, g in enumerate(grounds) if g.get("id") == "custom"), len(grounds))
    added = 0
    for g in to_add:
        if g["id"] not in existing:
            grounds.insert(custom_idx + added, g)
            added += 1
    d["onekill"]["grounds"] = grounds
    p.write_text(json.dumps(d, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"OK: data/calc-phase-b.json onekill grounds +{added}건 (총 {len(grounds)}건)")


def patch_guide_data_json() -> None:
    p = ROOT / "data" / "guide-data.json"
    d = json.loads(p.read_text(encoding="utf-8"))
    d["farmingGuide"] = {
        "abandonTips": [
            "켈티카 왕성가 NPC 아크레아에게 마정석을 금화(시드) 주머니(개당 50만 시드)로 교환합니다. (하급 50만 / 중급 500만 / 상급 5,000만 / 최상급 5억)",
            "4밴던은 하~상급 위주로 빠르고 수익 편차가 적으며, 5밴던은 최상급(5억)이 드랍되어 평균 순이익이 높습니다.",
            "3개 지역(필멸·카디프·오를란느) 모두 회차마다 입장료가 증가하므로 지역당 주 10회까지만 도는 것이 정석입니다.",
        ],
        "coinSquadTips": [
            "한국 테일즈위버 기준 '주화단'은 에타 Lv.41 달성 및 마을 스탯 3,100 수준부터 진입하는 상위 파밍 구간입니다.",
            "주요 콘텐츠: 루비코나 '추종하는 환희' · '응시하는 슬픔'(명중 2,650+) 및 '공허의 영역'(명중 2,500+) 사냥을 통해 주화 상자와 성장 재료를 파밍합니다.",
            "상자깡 주화 드랍률은 누적 체감 약 10% 안팎이지만 단기 편차가 매우 크므로, #12 파밍 계산기의 하위 20%/상위 20% 구간을 참고해 예산을 잡으세요.",
            "최소 진입 세팅은 캐릭터 타입(단일·마방·물복/마검)과 마갑·아뮬렛·렐릭·내실 유무에 따라 난이도와 예산 차이가 크게 갈립니다.",
        ],
        "bangguchaTips": [
            "'방구차'는 중복 투자를 최소화하고 이동속도 + 장판/설치기 + N-리브리오 자동 줍기로 사냥 피로도를 줄여 ELSO를 고속 파밍하는 세팅입니다. (대표: 파괴정령 아나이스 등)",
            "ELSO는 매주 월요일 00:00 주간 상한이 초기화되며(계정 공유), 최대 소지 한도는 1,000만 ELSO입니다.",
            "기본 주간 한계량은 14만(1~310Lv) → 28만(4각) → 42만(에타 1)부터 에타 10레벨마다 +17,500씩 증가해 에타 41(주화단) 490,000, 에타 71+ 542,500입니다.",
            "테일즈 다이어리([ELSO] 주간 상한 +200,000 · 2주 적용), 테일즈 패스(+10% & 레어 +200%), 비아누의 축복(+20%)으로 주간 상한을 크게 늘릴 수 있습니다.",
            "우선 사용처: 룬의 정원 투투 태청금액신단 → 어비스/머큐리얼 코어 강화 → 비아누 인크립트 순으로 시드를 아끼세요.",
        ],
    }
    p.write_text(json.dumps(d, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print("OK: data/guide-data.json farmingGuide 추가")


def patch_guide_hub_js() -> None:
    p = ROOT / "js" / "guide-hub.js"
    src = p.read_text(encoding="utf-8")
    if '"farming_guide"' in src:
        print("OK: js/guide-hub.js already has farming_guide")
        return

    src = replace_exact(
        src,
        '''    { key: "medals_cash", label: "훈장 도감 · 추천 캐시" }
  ];''',
        '''    { key: "medals_cash", label: "훈장 도감 · 추천 캐시" },
    { key: "farming_guide", label: "파밍 · 주화단 · 방구차" }
  ];''',
        "guideHub.SUB_TABS.farming",
    )

    farming_fn = '''  function renderFarmingGuideView(ws) {
    var fg = (getData().farmingGuide) || { abandonTips: [], coinSquadTips: [], bangguchaTips: [] };
    function listHtml(arr) {
      return '<ul class="guide-bullet-list">' + (arr || []).map(function (t) { return "<li>" + esc(t) + "</li>"; }).join("") + "</ul>";
    }
    ws.innerHTML =
      '<div class="guide-shell" data-guide-mode="farming_guide">' +
        '<section class="calc-top-bar buff-top-bar">' +
          '<div class="calc-top-row">' +
            '<div class="calc-top-title">' +
              '<span class="calc-eyebrow">2026.12 시드 · ELSO · 주화단(에타 41+) 핵심 공략</span>' +
              "<h2>어밴던 로드 · 주화단 · 엘소 방구차 가이드</h2>" +
            "</div>" +
            '<div class="calc-top-controls">' +
              '<button type="button" class="btn btn-sm btn-primary" data-guide-action="open-calc" data-calc-tab="farming">#12 파밍·ELSO·주화단 계산기 열기 →</button>' +
            "</div>" +
          "</div>" +
        "</section>" +
        '<div class="guide-step-grid">' +
          '<article class="guide-step-card"><div class="guide-step-head"><span class="guide-stage-pill">시드 수급</span><strong>어밴던 로드 (4/5단계) &amp; 마정석 변환</strong></div>' + listHtml(fg.abandonTips) + "</article>" +
          '<article class="guide-step-card"><div class="guide-step-head"><span class="guide-stage-pill">에타 41+ 엔드</span><strong>주화단 (환희 · 슬픔 · 공허) 진입 가이드</strong></div>' + listHtml(fg.coinSquadTips) + "</article>" +
          '<article class="guide-step-card"><div class="guide-step-head"><span class="guide-stage-pill">ELSO 고속 파밍</span><strong>엘소 파밍용 방구차 &amp; 주간 한계량</strong></div>' + listHtml(fg.bangguchaTips) + "</article>" +
        "</div>" +
      "</div>";
  }

'''
    src = replace_exact(src, '  function render() {', farming_fn + '  function render() {', "guideHub.addFarmingFn")
    src = replace_exact(
        src,
        '''    } else if (_state.activeSubTab === "medals_cash") {
      renderMedalsCashView(ws);
    } else {''',
        '''    } else if (_state.activeSubTab === "medals_cash") {
      renderMedalsCashView(ws);
    } else if (_state.activeSubTab === "farming_guide") {
      renderFarmingGuideView(ws);
    } else {''',
        "guideHub.renderRoute.farming",
    )
    p.write_text(src, encoding="utf-8")
    print("OK: js/guide-hub.js patched")


def patch_wiring_files() -> None:
    # 1) scripts/sync_data_js.py
    sp = ROOT / "scripts" / "sync_data_js.py"
    ssrc = sp.read_text(encoding="utf-8")
    if "calc-farming.json" not in ssrc:
        ssrc = replace_exact(
            ssrc,
            '''        for ch in eta_chars:
            ic = ch.get("icon") or ""
            if ic and not (ROOT_DIR / "assets" / "images" / ic).exists():
                raise ValueError(f"eta-hub.json character icon missing: assets/images/{ic}")''',
            '''        for ch in eta_chars:
            ic = ch.get("icon") or ""
            if ic and not (ROOT_DIR / "assets" / "images" / ic).exists():
                raise ValueError(f"eta-hub.json character icon missing: assets/images/{ic}")

        # Validate calc-farming.json
        calc_farming = load_json_object(DATA_DIR / "calc-farming.json")
        for fk in ("abandonRoad", "elsoCaps", "coinSquad"):
            if fk not in calc_farming:
                raise ValueError(f"calc-farming.json missing '{fk}'")''',
            "syncDataJs.validateFarming",
        )
        ssrc = replace_exact(
            ssrc,
            '    (DATA_DIR / "eta-hub.data.js").write_text(eta_hub_js, encoding="utf-8")',
            '    (DATA_DIR / "eta-hub.data.js").write_text(eta_hub_js, encoding="utf-8")\n\n'
            '    calc_farming_js = (\n'
            '        "// Auto-generated from data/calc-farming.json by scripts/sync_data_js.py for file:// fallback\\n"\n'
            '        "window.TW_FALLBACK_DATA = window.TW_FALLBACK_DATA || {};\\n"\n'
            '        f"window.TW_FALLBACK_DATA.calcFarming = {json.dumps(calc_farming, ensure_ascii=False, indent=2)};\\n"\n'
            '    )\n'
            '    (DATA_DIR / "calc-farming.data.js").write_text(calc_farming_js, encoding="utf-8")',
            "syncDataJs.writeFarming",
        )
        sp.write_text(ssrc, encoding="utf-8")
        print("OK: scripts/sync_data_js.py patched")

    # 2) index.html
    ip = ROOT / "index.html"
    isrc = ip.read_text(encoding="utf-8")
    if "calc-farming.data.js" not in isrc:
        isrc = replace_exact(
            isrc,
            '  <script src="./data/eta-hub.data.js"></script>',
            '  <script src="./data/eta-hub.data.js"></script>\n  <script src="./data/calc-farming.data.js"></script>',
            "index.farmingData",
        )
    if "calc-farming.js" not in isrc:
        isrc = replace_exact(
            isrc,
            '  <script src="./js/calc-inner.js"></script>',
            '  <script src="./js/calc-inner.js"></script>\n  <script src="./js/calc-farming.js"></script>',
            "index.farmingScript",
        )
    ip.write_text(isrc, encoding="utf-8")
    print("OK: index.html patched")

    # 3) js/state.js
    stp = ROOT / "js" / "state.js"
    stsrc = stp.read_text(encoding="utf-8")
    if '"farming"' not in stsrc:
        stsrc = replace_exact(
            stsrc,
            'var CALC_SUB_TABS = ["hit", "inherit", "eta", "exp", "rare", "weapon", "onekill", "equipment", "encrypt", "damage", "inner"];',
            'var CALC_SUB_TABS = ["hit", "inherit", "eta", "exp", "rare", "weapon", "onekill", "equipment", "encrypt", "damage", "inner", "farming"];',
            "state.CALC_SUB_TABS.farming",
        )
        stp.write_text(stsrc, encoding="utf-8")
        print("OK: js/state.js patched")

    # 4) js/calc.js
    cp = ROOT / "js" / "calc.js"
    csrc = cp.read_text(encoding="utf-8")
    if 'key: "farming"' not in csrc:
        csrc = replace_exact(
            csrc,
            '''    {
      key: "inner",
      label: "내실",
      ready: true,
      desc: "코어·렐릭·소울 링크(10종)·에타·발굴지 비석·시에나 증폭·주간 숙제의 업그레이드 수량·재료·예상 비용을 한 번에 계산합니다."
    }
  ];''',
            '''    {
      key: "inner",
      label: "내실",
      ready: true,
      desc: "코어·렐릭·소울 링크(10종)·에타·발굴지 비석·시에나 증폭·주간 숙제의 업그레이드 수량·재료·예상 비용을 한 번에 계산합니다."
    },
    {
      key: "farming",
      label: "파밍 · ELSO · 주화단",
      ready: true,
      desc: "어밴던 로드 마정석 시드 변환, 에타별 ELSO 주간 한계량·방구차 도핑, 주화단(에타 41+) 상자깡 기대 수익을 계산합니다."
    }
  ];''',
            "calc.SUB_TABS.farming",
        )
        csrc = replace_exact(
            csrc,
            '''    } else if (tab.ready && tab.key === "inner" && global.TWCalcInner) {
      global.TWCalcInner.render($("calcWorkspace"));
    } else {''',
            '''    } else if (tab.ready && tab.key === "inner" && global.TWCalcInner) {
      global.TWCalcInner.render($("calcWorkspace"));
    } else if (tab.ready && tab.key === "farming" && global.TWCalcFarming) {
      global.TWCalcFarming.render($("calcWorkspace"));
    } else {''',
            "calc.render.farming",
        )
        cp.write_text(csrc, encoding="utf-8")
        print("OK: js/calc.js patched")

    # 5) js/nav.js
    np = ROOT / "js" / "nav.js"
    nsrc = np.read_text(encoding="utf-8")
    if "calc-farming" not in nsrc:
        nsrc = replace_exact(
            nsrc,
            '{ id: "guide-moncard", label: "몬스터카드 제작", view: "guide", subTab: "moncard", status: "ready" }',
            '{ id: "guide-moncard", label: "몬스터카드 제작", view: "guide", subTab: "moncard", status: "ready" },\n'
            '        { id: "guide-medals-cash", label: "훈장 도감 · 추천 캐시", view: "guide", subTab: "medals_cash", status: "ready" },\n'
            '        { id: "guide-farming", label: "파밍 · 주화단 · 방구차", view: "guide", subTab: "farming_guide", status: "ready" }',
            "nav.guideLinks",
        )
        nsrc = replace_exact(
            nsrc,
            '{ id: "calc-inner", label: "내실", view: "calc", subTab: "inner", status: "ready" },',
            '{ id: "calc-inner", label: "내실", view: "calc", subTab: "inner", status: "ready" },\n'
            '        { id: "calc-farming", label: "파밍 · 어밴던 · ELSO · 주화단", view: "calc", subTab: "farming", status: "ready" },',
            "nav.calcFarmingLink",
        )
        np.write_text(nsrc, encoding="utf-8")
        print("OK: js/nav.js patched")

    # 6) js/app.js
    ap = ROOT / "js" / "app.js"
    asrc = ap.read_text(encoding="utf-8")
    if 'farming: "calc-farming"' not in asrc:
        asrc = replace_exact(
            asrc,
            '    inner: "calc-inner"\n  };',
            '    inner: "calc-inner",\n    farming: "calc-farming"\n  };',
            "app.CALC_SUBTAB_TO_NAV_ID",
        )
        asrc = replace_exact(
            asrc,
            '    moncard: "guide-moncard"\n  };',
            '    moncard: "guide-moncard",\n    medals_cash: "guide-medals-cash",\n    farming_guide: "guide-farming"\n  };',
            "app.GUIDE_SUBTAB_TO_NAV_ID",
        )
        asrc = replace_exact(
            asrc,
            '      fetchJsonObject("./data/eta-hub.json", fb.etaHub)\n    ]);',
            '      fetchJsonObject("./data/eta-hub.json", fb.etaHub),\n      fetchJsonObject("./data/calc-farming.json", fb.calcFarming)\n    ]);',
            "app.loadAllData.fetch",
        )
        asrc = replace_exact(
            asrc,
            '      etaHub: results[21].data\n    };',
            '      etaHub: results[21].data,\n      calcFarming: results[22].data\n    };',
            "app.loadAllData.return",
        )
        asrc = replace_exact(
            asrc,
            '    if (global.TWInfo) {',
            '    if (global.TWCalcFarming) {\n'
            '      global.TWCalcFarming.init({\n'
            '        data: phase2Data.calcFarming,\n'
            '        onToast: showToast\n'
            '      });\n'
            '    }\n\n'
            '    if (global.TWInfo) {',
            "app.init.calcFarming",
        )
        ap.write_text(asrc, encoding="utf-8")
        print("OK: js/app.js patched")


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
  "data/calc-phase-b.data.js",
  "data/calc-damage.data.js",
  "data/calc-farming.data.js",
  "data/guide-data.data.js",
  "js/char-rules.js",
  "js/state.js",
  "js/calc-phase-b.js",
  "js/calc-damage.js",
  "js/calc-farming.js"
]) {
  vm.runInNewContext(fs.readFileSync(path.join(root, rel), "utf8"), sandbox, { filename: rel });
}

const fb = sandbox.TW_FALLBACK_DATA;
sandbox.TWState.load([]);
sandbox.TWCalcPhaseB.init({ data: fb.calcPhaseB, items: fb.items });
sandbox.TWCalcDamage.init({ data: fb.calcDamage, items: fb.items });
sandbox.TWCalcFarming.init({ data: fb.calcFarming });

// 1) ELSO Cap: 에타 41(490,000) + 패스(+10% -> 539,000) + 다이어리(+200,000) = 739,000
const elsoRes = sandbox.TWCalcFarming.calcElso({
  useProfileEta: false, tierCap: 490000, buff200k: true, buffPass10: true, buffVianu20: false,
  weeklyEarned: 150000, walletOwned: 2000000, rareChecks: {}
});

// 2) Abandon Road: 하급 100(5000만) + 중급 20(1억) + 상급 4(2억) + 최상급 1(5억) = 8.5억 - 입장료 3000만 = 8.2억
const abRes = sandbox.TWCalcFarming.calcAbandon({ stage: 5, low: 100, mid: 20, high: 4, top: 1, feeMan: 3000 });

// 3) Coin Squad: 상자 30개, 10%, 50억 -> 평균 3개(150억), 하위20% ~ 상위20% 편차
const csRes = sandbox.TWCalcFarming.calcCoinSquad({ boxes: 30, dropRatePct: 10, priceEok: 50, ownedCoins: 20 });

// 4) True Cap confirmation for Step 5 V2 (primary 200,000 -> exceeds 3,160,000 cap per hit)
const c = sandbox.TWState.getCalcState();
const dp = c.damage.presets["1"];
dp.etaLevel = 1; dp.hits = 10; dp.weaponAdd = 0; dp.stats = { primary: 200000, secondary: 1000, dex: 1000 };
dp.passives.sniper = 0;
const dCap0 = sandbox.TWCalcDamage.calculateDamage(c);
dp.passives.sniper = 5; // +25%
const dCap25 = sandbox.TWCalcDamage.calculateDamage(c);

console.log(JSON.stringify({
  F1_elsoEta41DiaryPass: {
    baseCap: elsoRes.baseCap,
    finalWeeklyCap: elsoRes.finalWeeklyCap,
    remainingWeekly: elsoRes.remainingWeekly,
    walletRoom: elsoRes.walletRoom,
    ok: elsoRes.finalWeeklyCap === 739000 && elsoRes.remainingWeekly === 589000
  },
  F2_abandonNet: {
    grossMan: abRes.grossMan,
    netMan: abRes.netMan,
    pouches: abRes.pouches,
    ok: abRes.grossMan === 85000 && abRes.netMan === 82000
  },
  F3_coinSquad30Boxes: {
    expectedCoins: csRes.expectedCoins,
    expectedEok: csRes.expectedEok,
    rangeCoins: csRes.unluckyCoins + "~" + csRes.luckyCoins,
    remainCraft: csRes.remainCraft,
    estCycles: csRes.estCycles,
    ok: csRes.expectedCoins === 3 && csRes.expectedEok === 150 && csRes.unluckyCoins < csRes.luckyCoins
  },
  V2_TrueCapPostSniper: {
    isCapped: dCap0.damage.isCapped,
    noSniper: dCap0.damage.totalSkillDmg,
    withSniper25: dCap25.damage.totalSkillDmg,
    ok: dCap0.damage.isCapped && dCap0.damage.totalSkillDmg === 31600000 && dCap25.damage.totalSkillDmg === 39500000
  }
}, null, 2));
'''
    res = subprocess.run([node_bin, "-e", verify_js, str(ROOT)], capture_output=True, text=True)
    if res.returncode != 0:
        print("VERIFY ERROR:", res.stderr, file=sys.stderr)
        sys.exit(1)
    print("\n=== Step 5-C 자동 검증 결과 (F1~F3 + V2 TrueCap) ===")
    print(res.stdout.strip())


def main() -> int:
    try:
        create_calc_farming_json()
        patch_calc_phase_b_json()
        patch_guide_data_json()
        patch_guide_hub_js()
        patch_wiring_files()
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