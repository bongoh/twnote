#!/usr/bin/env python3
"""Wire 6대 내실 가이드 (css/guide-inner.css, data/inner-guide.data.js, js/guide-inner.js)
into index.html, js/app.js, and js/nav.js safely with backups & syntax checks.
"""

import re
import shutil
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
BACKUP_DIR = ROOT / ".backup_inner_guide"


def backup_once(path: Path) -> None:
    if not path.exists():
        return
    BACKUP_DIR.mkdir(exist_ok=True)
    dst = BACKUP_DIR / path.name
    if not dst.exists():
        shutil.copy2(path, dst)


def check_required_files() -> None:
    required = [
        "index.html",
        "js/app.js",
        "css/guide-inner.css",
        "data/inner-guide.data.js",
        "js/guide-inner.js",
    ]
    missing = [rel for rel in required if not (ROOT / rel).exists()]
    if missing:
        raise RuntimeError(
            "필수 파일이 없습니다. 프로젝트 루트에서 실행했는지 확인해 주세요:\n  - "
            + "\n  - ".join(missing)
        )


def patch_index_html() -> None:
    p = ROOT / "index.html"
    backup_once(p)
    src = p.read_text(encoding="utf-8")
    changed = False

    # 1) CSS link
    if "./css/guide-inner.css" not in src:
        m = re.search(r"^[ \t]*</head>", src, re.MULTILINE)
        if not m:
            raise RuntimeError("[index.html] </head> 태그를 찾지 못했습니다.")
        css_line = '  <link rel="stylesheet" href="./css/guide-inner.css" />\n'
        src = src[: m.start()] + css_line + src[m.start() :]
        changed = True
        print("OK: index.html -> guide-inner.css 링크 추가")
    else:
        print("SKIP: index.html 이미 guide-inner.css 포함")

    # 2) Section container
    if 'id="view-inner-guide"' not in src:
        sec_html = (
            '\n    <section class="app-view" id="view-inner-guide" hidden aria-label="6대 내실 가이드">\n'
            '      <div id="innerGuideMount"></div>\n'
            '    </section>\n'
        )
        m_main = re.search(r"^[ \t]*</main>", src, re.MULTILINE)
        if m_main:
            src = src[: m_main.start()] + sec_html + src[m_main.start() :]
        else:
            # fallback: 마지막 </section> 뒤에 추가
            matches = list(re.finditer(r"</section>", src))
            if not matches:
                raise RuntimeError("[index.html] </main> 또는 </section>을 찾지 못했습니다.")
            pos = matches[-1].end()
            src = src[:pos] + sec_html + src[pos:]
        changed = True
        print("OK: index.html -> #view-inner-guide 섹션 추가")
    else:
        print("SKIP: index.html 이미 #view-inner-guide 포함")

    # 3) Script tags before js/app.js
    if "./js/guide-inner.js" not in src:
        m_app = re.search(r'^[ \t]*<script\s+src=["\']\.\/js\/app\.js["\'][^>]*></script>', src, re.MULTILINE)
        if not m_app:
            m_app = re.search(r"^[ \t]*</body>", src, re.MULTILINE)
        if not m_app:
            raise RuntimeError("[index.html] js/app.js 또는 </body>를 찾지 못했습니다.")
        scripts_html = (
            '  <script src="./data/inner-guide.data.js"></script>\n'
            '  <script src="./js/guide-inner.js"></script>\n'
        )
        src = src[: m_app.start()] + scripts_html + src[m_app.start() :]
        changed = True
        print("OK: index.html -> inner-guide.data.js & guide-inner.js 스크립트 추가")
    else:
        print("SKIP: index.html 이미 guide-inner.js 포함")

    if changed:
        p.write_text(src, encoding="utf-8")


def patch_app_js() -> None:
    p = ROOT / "js" / "app.js"
    backup_once(p)
    src = p.read_text(encoding="utf-8")
    changed = False

    # 1) VIEWS / VIEW_KEYS 같은 하드코딩 목록이 있으면 "inner-guide" 추가
    m_vkeys = re.search(r'(var\s+(?:VIEW_KEYS|VIEWS|ALL_VIEWS)\s*=\s*\[)([^\]]+)(\])', src)
    if m_vkeys and "inner-guide" not in m_vkeys.group(2):
        new_arr = m_vkeys.group(1) + m_vkeys.group(2).rstrip() + ', "inner-guide"' + m_vkeys.group(3)
        src = src[: m_vkeys.start()] + new_arr + src[m_vkeys.end() :]
        changed = True
        print("OK: js/app.js -> VIEW_KEYS 배열에 'inner-guide' 추가")

    # 2) TWInnerGuide.init 연결 (tw-db 실제 라우팅 함수 showView / TWNav / TWCalc / TWSim / selectNode 사용)
    if "TWInnerGuide.init" not in src:
        init_snippet = """    if (global.TWInnerGuide && global.TWInnerGuide.init) {
      global.TWInnerGuide.init({
        container: "#innerGuideMount",
        data: global.TW_INNER_GUIDE_DATA || (global.TW_FALLBACK_DATA && global.TW_FALLBACK_DATA.innerGuide) || null,
        onNavigate: function (link) {
          if (!link) return;
          var goView = (typeof showView === "function") ? showView : (typeof switchView === "function" ? switchView : null);
          if (link.view === "calc") {
            var cSub = link.subTab || "hit";
            if (global.TWNav && global.TWNav.setActiveRoute) {
              var cNavId = (typeof CALC_SUBTAB_TO_NAV_ID !== "undefined" && CALC_SUBTAB_TO_NAV_ID[cSub]) || "calc-acc";
              global.TWNav.setActiveRoute({ groupKey: "calc", itemId: cNavId });
            }
            if (goView) goView("calc");
            if (global.TWCalc && global.TWCalc.setActiveSubTab) global.TWCalc.setActiveSubTab(cSub);
            if (link.anchor) {
              setTimeout(function () {
                var target = document.querySelector('[data-inner-cat="' + link.anchor + '"], #inner-' + link.anchor);
                if (target && target.click) target.click();
              }, 60);
            }
          } else if (link.view === "sim") {
            var sSub = link.subTab || "core";
            if (global.TWNav && global.TWNav.setActiveRoute) {
              var sNavId = (typeof SIM_SUBTAB_TO_NAV_ID !== "undefined" && SIM_SUBTAB_TO_NAV_ID[sSub]) || "sim-encrypt";
              global.TWNav.setActiveRoute({ groupKey: "sim", itemId: sNavId });
            }
            if (goView) goView("sim");
            if (global.TWSim && global.TWSim.setActiveSubTab) global.TWSim.setActiveSubTab(sSub);
          } else if (link.view === "quest" || link.view === "quests") {
            if (global.TWNav && global.TWNav.setActiveRoute) {
              global.TWNav.setActiveRoute({ groupKey: "quests", itemId: "quests-graph" });
            }
            if (goView) goView(document.getElementById("view-quests") ? "quests" : "quest");
            if (link.questId && typeof selectNode === "function") {
              selectNode(link.questId, true);
            }
          } else if (link.view === "db") {
            var dbViewKey = document.getElementById("view-db") ? "db" : (document.getElementById("view-items") ? "items" : "db");
            if (global.TWNav && global.TWNav.setActiveRoute) {
              global.TWNav.setActiveRoute({ groupKey: dbViewKey, itemId: link.subTab ? (dbViewKey + "-" + link.subTab) : dbViewKey });
            }
            if (goView) goView(dbViewKey);
            if (link.subTab && global.TWItemsDB && global.TWItemsDB.setActiveTab) {
              global.TWItemsDB.setActiveTab(link.subTab);
            }
          } else if (goView) {
            goView(link.view);
          }
        }
      });
    }

"""
        anchor = "    if (global.TWNav) {"
        if anchor in src:
            src = src.replace(anchor, init_snippet + anchor, 1)
            changed = True
            print("OK: js/app.js -> TWInnerGuide.init() 연결 완료 (TWNav 직전)")
        else:
            # fallback: DOMContentLoaded 또는 마지막 })(); 직전
            m_end = re.search(r"\}\)\(window\);\s*$", src)
            if not m_end:
                raise RuntimeError("[js/app.js] 삽입 위치(if (global.TWNav))를 찾지 못했습니다.")
            fallback_wrap = "\n  document.addEventListener('DOMContentLoaded', function () {\n" + init_snippet + "  });\n"
            src = src[: m_end.start()] + fallback_wrap + src[m_end.start() :]
            changed = True
            print("OK: js/app.js -> TWInnerGuide.init() 연결 완료 (DOMContentLoaded)")
    else:
        print("SKIP: js/app.js 이미 TWInnerGuide.init 포함")

    if changed:
        p.write_text(src, encoding="utf-8")


def patch_nav_js() -> None:
    nav_path = ROOT / "js" / "nav.js"
    if not nav_path.exists():
        print("INFO: js/nav.js 파일이 없어 네비게이션 패치를 건너뜁니다.")
        return

    backup_once(nav_path)
    src = nav_path.read_text(encoding="utf-8")
    if "guide-inner" in src or "inner-guide" in src:
        print("SKIP: js/nav.js 이미 'inner-guide' 메뉴 포함")
        return

    # guide 그룹의 기존 항목 패턴 탐색 (예: { id: "guide-...", ..., view: "guide" })
    m_item = re.search(
        r'([ \t]*\{\s*id:\s*"guide-[^"]+"[^\n\}]*\},?)',
        src,
    )
    if m_item:
        sample = m_item.group(1)
        indent = re.match(r"^[ \t]*", sample).group(0)
        has_comma = sample.rstrip().endswith(",")
        # 기존 항목에 view 속성이 있는지 확인
        if "view:" in sample:
            new_item = indent + '{ id: "guide-inner", label: "6대 내실 가이드", view: "inner-guide" },'
        else:
            new_item = indent + '{ id: "guide-inner", label: "6대 내실 가이드", tab: "inner-guide" },'
        replacement = sample + ("" if has_comma else ",") + "\n" + new_item
        src = src[: m_item.start()] + replacement + src[m_item.end() :]
        nav_path.write_text(src, encoding="utf-8")
        print("OK: js/nav.js -> 가이드 메뉴에 '6대 내실 가이드' 자동 추가")
        print("    참고(기존 항목 형식):", sample.strip())
    else:
        print("NOTICE: js/nav.js에서 guide- 메뉴 패턴을 자동 인식하지 못했습니다.")
        print("        아래 줄을 확인해 메뉴 그룹을 알려주시면 1줄로 맞춰드립니다:")
        for i, line in enumerate(src.splitlines(), 1):
            if any(k in line for k in ("guide", "가이드", "view:", "groupKey")):
                print(f"  nav.js:{i}: {line}")


def verify_syntax() -> None:
    node_bin = shutil.which("node")
    if not node_bin:
        print("INFO: node 미설치로 문법 체크 생략")
        return
    targets = ["js/app.js", "js/guide-inner.js", "data/inner-guide.data.js"]
    if (ROOT / "js" / "nav.js").exists():
        targets.append("js/nav.js")
    for rel in targets:
        res = subprocess.run([node_bin, "--check", str(ROOT / rel)], capture_output=True, text=True)
        if res.returncode != 0:
            raise RuntimeError(f"[문법 오류] {rel}:\n{res.stderr}")
    print("OK: Node.js 문법 검증 전체 통과 (" + ", ".join(targets) + ")")


def main() -> int:
    try:
        check_required_files()
        patch_index_html()
        patch_app_js()
        patch_nav_js()
        verify_syntax()
        print("\n=== 패치 완료! 브라우저를 새로고침해 확인하세요. ===")
        print("(되돌리기가 필요하면 .backup_inner_guide/ 폴더의 원본을 복원하세요.)")
    except Exception as exc:
        print(f"ERROR: {exc}", file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
