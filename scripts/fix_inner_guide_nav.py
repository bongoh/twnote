#!/usr/bin/env python3
"""Fix navigation routing for 6대 내실 가이드 in js/nav.js, js/app.js, and data/inner-guide.*"""

import re
import shutil
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent


def fix_nav_js() -> None:
    p = ROOT / "js" / "nav.js"
    src = p.read_text(encoding="utf-8")
    old = '{ id: "guide-inner", label: "6대 내실 가이드", view: "inner-guide" }'
    new = '{ id: "guide-inner", label: "6대 내실 가이드", view: "inner-guide", status: "ready" }'
    if old in src:
        src = src.replace(old, new, 1)
        p.write_text(src, encoding="utf-8")
        print("OK: js/nav.js -> guide-inner에 status: 'ready' 추가")
    elif new in src:
        print("SKIP: js/nav.js 이미 status: 'ready' 포함")
    else:
        print("WARN: js/nav.js에서 guide-inner 항목을 찾지 못했습니다.")


def fix_quicklinks_data() -> None:
    """nav.js 실제 subTab ID에 맞춰 바로가기 링크 ID 정합성 교정"""
    replacements = [
        ('"subTab": "buff"', '"subTab": "exp"'),
        ('"subTab": "siena"', '"subTab": "siena_amp"'),
        ('"view": "db", "subTab": "ability"', '"view": "items", "subTab": "ability"'),
        ('"view": "db", "subTab": "option"', '"view": "items", "subTab": "options"'),
        ('"view": "db",\n          "subTab": "ability"', '"view": "items",\n          "subTab": "ability"'),
        ('"view": "db",\n          "subTab": "option"', '"view": "items",\n          "subTab": "options"'),
    ]
    for rel in ("data/inner-guide.json", "data/inner-guide.data.js"):
        p = ROOT / rel
        if not p.exists():
            continue
        src = p.read_text(encoding="utf-8")
        orig = src
        for a, b in replacements:
            src = src.replace(a, b)
        if src != orig:
            p.write_text(src, encoding="utf-8")
            print(f"OK: {rel} -> nav.js 기준 subTab ID(exp / siena_amp / items·options) 동기화")


def patch_app_js() -> None:
    p = ROOT / "js" / "app.js"
    src = p.read_text(encoding="utf-8")
    changed = False

    # 1) showView() 내부의 뷰 목록/맵에 "inner-guide" 추가
    # 패턴 A: ["home", "build", ..., "guide", ...] 또는 { home: ..., guide: ..., sim: ... }
    if '"inner-guide"' not in src.split("TWInnerGuide.init")[0]:
        # 배열형 뷰 리스트 패턴 탐색 ("guide"와 "sim"이 함께 있는 배열)
        def add_to_array(m):
            body = m.group(0)
            if "inner-guide" in body:
                return body
            return re.sub(r'(["\']guide["\'])', r'\1, "inner-guide"', body, count=1)

        new_src, n_arr = re.subn(
            r'\[[^\]]*["\']guide["\'][^\]]*["\']sim["\'][^\]]*\]',
            add_to_array,
            src,
        )
        if n_arr > 0 and new_src != src:
            src = new_src
            changed = True
            print(f"OK: js/app.js -> 뷰 배열 {n_arr}곳에 'inner-guide' 추가")

        # 객체 맵 패턴 탐색: guide: $("view-guide") 또는 guide: "view-guide"
        m_map = re.search(
            r'^([ \t]*guide\s*:\s*)(?:(\$\(\s*["\']view-guide["\']\s*\))|(["\']view-guide["\']))(,?)',
            src,
            re.MULTILINE,
        )
        if m_map and '"inner-guide"' not in src[m_map.start():m_map.end() + 120]:
            indent = re.match(r"^[ \t]*", m_map.group(1)).group(0)
            if m_map.group(2):
                val = '$("view-inner-guide")'
            else:
                val = '"view-inner-guide"'
            comma = m_map.group(4) or ","
            inserted = (
                m_map.group(0).rstrip(",")
                + comma
                + f'\n{indent}"inner-guide": {val}'
                + ("," if m_map.group(4) else "")
            )
            src = src[: m_map.start()] + inserted + src[m_map.end() :]
            changed = True
            print("OK: js/app.js -> 뷰 맵 객체에 'inner-guide' 추가")

        # 개별 hidden 토글 패턴: $("view-guide").hidden = ...
        m_hid = re.search(
            r'^([ \t]*)(?:\$\(|document\.getElementById\()["\']view-guide["\']\)\.hidden\s*=\s*([^;\n]+);',
            src,
            re.MULTILINE,
        )
        if m_hid and 'view-inner-guide' not in src[m_hid.start():m_hid.end() + 200]:
            indent = m_hid.group(1)
            cond = m_hid.group(2).replace('"guide"', '"inner-guide"').replace("'guide'", "'inner-guide'")
            add_line = f'\n{indent}if ($("view-inner-guide")) $("view-inner-guide").hidden = {cond};'
            src = src[: m_hid.end()] + add_line + src[m_hid.end() :]
            changed = True
            print("OK: js/app.js -> view-inner-guide hidden 토글 추가")

    # 2) showView() 본문 시작 직후에 안전장치: .app-view 전체 순회 방식이 아닐 때도 확실히 보이게 처리
    if "/* inner-guide-view-sync */" not in src:
        m_sv = re.search(r'(function\s+showView\s*\(\s*(\w+)\s*\)\s*\{)', src)
        if m_sv:
            param = m_sv.group(2)
            hook = (
                f"\n    /* inner-guide-view-sync */\n"
                f"    var _igSec = document.getElementById('view-inner-guide');\n"
                f"    if (_igSec) {{\n"
                f"      _igSec.hidden = ({param} !== 'inner-guide');\n"
                f"      _igSec.classList.toggle('active', {param} === 'inner-guide');\n"
                f"    }}\n"
                f"    if ({param} === 'inner-guide' && global.TWInnerGuide && global.TWInnerGuide.render) {{\n"
                f"      global.TWInnerGuide.render();\n"
                f"    }}"
            )
            src = src[: m_sv.end()] + hook + src[m_sv.end() :]
            changed = True
            print(f"OK: js/app.js -> showView({param})에 view-inner-guide 표시 훅 추가")

    # 3) onNavigate(route) 핸들러에 route.view === "inner-guide" 분기 추가
    if 'route.view === "inner-guide"' not in src:
        m_nav = re.search(
            r'(onNavigate\s*:\s*function\s*\(\s*(\w+)\s*\)\s*\{)',
            src,
        )
        # TWNav.init 안의 onNavigate 찾기 (TWInnerGuide.init의 onNavigate와 구분)
        twnav_pos = src.find("global.TWNav.init")
        if twnav_pos < 0:
            twnav_pos = src.find("TWNav.init")
        m_nav = None
        if twnav_pos >= 0:
            m_nav = re.search(
                r'(onNavigate\s*:\s*function\s*\(\s*(\w+)\s*\)\s*\{)',
                src[twnav_pos:],
            )
            if m_nav:
                rparam = m_nav.group(2)
                ins_pos = twnav_pos + m_nav.end()
                branch = (
                    f'\n          if ({rparam} && {rparam}.view === "inner-guide") {{\n'
                    f'            showView("inner-guide");\n'
                    f'            if (global.TWInnerGuide && global.TWInnerGuide.render) global.TWInnerGuide.render();\n'
                    f'            return;\n'
                    f'          }}'
                )
                src = src[:ins_pos] + branch + src[ins_pos:]
                changed = True
                print(f"OK: js/app.js -> TWNav.init onNavigate({rparam})에 inner-guide 분기 추가")
        if not m_nav:
            # 별도 함수 handleNavigate(route) / handleNavRoute(route) 패턴 탐색
            m_fn = re.search(
                r'(function\s+\w*[Nn]av\w*\s*\(\s*(\w+)\s*\)\s*\{)',
                src,
            )
            if m_fn:
                rparam = m_fn.group(2)
                branch = (
                    f'\n    if ({rparam} && {rparam}.view === "inner-guide") {{\n'
                    f'      showView("inner-guide");\n'
                    f'      if (global.TWInnerGuide && global.TWInnerGuide.render) global.TWInnerGuide.render();\n'
                    f'      return;\n'
                    f'    }}'
                )
                src = src[: m_fn.end()] + branch + src[m_fn.end() :]
                changed = True
                print(f"OK: js/app.js -> {m_fn.group(1)}에 inner-guide 분기 추가")
            else:
                print("WARN: TWNav onNavigate 핸들러를 찾지 못했습니다.")

    # 4) TWInnerGuide의 onNavigate도 TWNav.triggerRouteById 우선 사용하도록 보강
    old_ig_nav = 'else if (link.view === "db") {'
    new_ig_nav = 'else if (link.view === "db" || link.view === "items") {'
    if old_ig_nav in src:
        src = src.replace(old_ig_nav, new_ig_nav, 1)
        changed = True
        print("OK: js/app.js -> 내실 가이드 DB 바로가기(items) 매핑 보강")

    if changed:
        p.write_text(src, encoding="utf-8")

    # 디버그용 핵심 줄 출력
    print("\n--- app.js showView / TWNav.init 확인 ---")
    lines = src.splitlines()
    for i, line in enumerate(lines, 1):
        if any(k in line for k in ("function showView", "TWNav.init", "inner-guide-view-sync", 'view === "inner-guide"')):
            start = max(0, i - 1)
            end = min(len(lines), i + 10)
            for j in range(start, end):
                print(f"  app.js:{j+1}: {lines[j]}")
            print("  ---")


def verify_syntax() -> None:
    node_bin = shutil.which("node")
    if not node_bin:
        return
    for rel in ("js/nav.js", "js/app.js", "js/guide-inner.js", "data/inner-guide.data.js"):
        res = subprocess.run([node_bin, "--check", str(ROOT / rel)], capture_output=True, text=True)
        if res.returncode != 0:
            raise RuntimeError(f"[문법 오류] {rel}:\n{res.stderr}")
    print("OK: Node.js 문법 검증 통과")


if __name__ == "__main__":
    try:
        fix_nav_js()
        fix_quicklinks_data()
        patch_app_js()
        verify_syntax()
        print("\n=== 수정 완료! 브라우저를 새로고침(Cmd+Shift+R)해 확인하세요. ===")
    except Exception as e:
        print(f"ERROR: {e}", file=sys.stderr)
        sys.exit(1)
