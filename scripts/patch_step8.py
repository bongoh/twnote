#!/usr/bin/env python3
"""Step 8: Wire js/asset-config.js, Canvas CORS, KR/EN copyright footer, conditional privacy modal, and .gitignore + verify."""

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

    # 1) Load js/asset-config.js at the very top of script block
    if "./js/asset-config.js" not in src:
        src = replace_exact(
            src,
            '  <script src="./data/quests.data.js"></script>',
            '  <script src="./js/asset-config.js"></script>\n  <script src="./data/quests.data.js"></script>',
            "index.assetConfigScript",
        )

    # 2) Add semantic footer before mobile bottom nav
    if 'id="appFooter"' not in src:
        src = replace_exact(
            src,
            '  <!-- Mobile Fixed Bottom Navigation (5 Tabs) -->',
            '  <!-- Unofficial Fan Tool Copyright & Legal Footer -->\n'
            '  <footer class="app-footer" id="appFooter" aria-label="저작권 및 안내"></footer>\n\n'
            '  <!-- Mobile Fixed Bottom Navigation (5 Tabs) -->',
            "index.appFooter",
        )

    # 3) Add conditional Data & Privacy Notice Modal before Toast Notifications
    if 'id="privacyNoticeModal"' not in src:
        modal_html = (
            '  <!-- Data & Privacy Notice Modal -->\n'
            '  <div class="modal-backdrop" id="privacyNoticeModal" role="dialog" aria-modal="true" aria-labelledby="privacyNoticeTitle">\n'
            '    <div class="modal-dialog modal-md">\n'
            '      <div class="modal-header">\n'
            '        <h3 id="privacyNoticeTitle">데이터 및 개인정보 안내</h3>\n'
            '        <button type="button" class="btn btn-sm" id="closePrivacyNoticeBtn" aria-label="안내 모달 닫기">닫기</button>\n'
            '      </div>\n'
            '      <div class="modal-body" id="privacyNoticeBody"></div>\n'
            '    </div>\n'
            '  </div>\n\n'
            '  <!-- Toast Notifications -->'
        )
        src = replace_exact(src, '  <!-- Toast Notifications -->', modal_html, "index.privacyModal")

    p.write_text(src, encoding="utf-8")
    print("OK: index.html patched")


def patch_sim_avatar_js() -> None:
    p = ROOT / "js" / "sim-avatar.js"
    src = p.read_text(encoding="utf-8")
    if "TWAsset.resolveImageUrl" in src:
        print("OK: js/sim-avatar.js already wired to TWAsset")
        return

    src = replace_exact(
        src,
        '''  function safeImgSrc(rel) {
    if (!rel || typeof rel !== "string") return "";
    if (rel.indexOf("data:image/") === 0) return rel;
    var t = rel.trim().replace(/^\\/+/, "");
    if (!t || t.indexOf("..") >= 0 || /^https?:/i.test(t) || /^javascript:/i.test(t)) return "";
    return "./assets/images/" + t.split("/").map(encodeURIComponent).join("/");
  }''',
        '''  function safeImgSrc(rel) {
    if (!rel || typeof rel !== "string") return "";
    if (rel.indexOf("data:image/") === 0) return rel;
    if (global.TWAsset && typeof global.TWAsset.resolveImageUrl === "function") {
      return global.TWAsset.resolveImageUrl(rel);
    }
    var t = rel.trim().replace(/^\\/+/, "");
    if (!t || t.indexOf("..") >= 0 || /^https?:/i.test(t) || /^javascript:/i.test(t)) return "";
    return "./assets/images/" + t.split("/").map(encodeURIComponent).join("/");
  }''',
        "sim.safeImgSrc",
    )

    src = replace_exact(
        src,
        '''    img.onerror = function () { img._error = true; };
    img.src = src;''',
        '''    img.onerror = function () { img._error = true; };
    if (global.TWAsset && global.TWAsset.needsCors && global.TWAsset.needsCors(src)) {
      img.crossOrigin = "anonymous";
    }
    img.src = src;''',
        "sim.getCachedImage.cors",
    )

    src = replace_exact(
        src,
        '''      img.onerror = function () { resolve(null); };
      img.src = src;''',
        '''      img.onerror = function () { resolve(null); };
      if (global.TWAsset && global.TWAsset.needsCors && global.TWAsset.needsCors(src)) {
        img.crossOrigin = "anonymous";
      }
      img.src = src;''',
        "sim.loadImageAsync.cors",
    )

    p.write_text(src, encoding="utf-8")
    print("OK: js/sim-avatar.js wired to TWAsset + Canvas CORS")


def patch_other_image_loaders() -> None:
    # 1) js/items-db.js
    p_items = ROOT / "js" / "items-db.js"
    s_items = p_items.read_text(encoding="utf-8")
    if "TWAsset.resolveImageUrl" not in s_items:
        s_items = replace_exact(
            s_items,
            '''  function safeIconPath(icon) {
    if (!icon || typeof icon !== "string") return "";
    var trimmed = icon.trim().replace(/^\\/+/, "");
    if (trimmed.indexOf("..") >= 0 || /^https?:/i.test(trimmed) || /^javascript:/i.test(trimmed)) return "";
    return "./assets/images/" + trimmed.split("/").map(encodeURIComponent).join("/");
  }''',
            '''  function safeIconPath(icon) {
    if (!icon || typeof icon !== "string") return "";
    if (global.TWAsset && typeof global.TWAsset.resolveImageUrl === "function") {
      return global.TWAsset.resolveImageUrl(icon);
    }
    var trimmed = icon.trim().replace(/^\\/+/, "");
    if (trimmed.indexOf("..") >= 0 || /^https?:/i.test(trimmed) || /^javascript:/i.test(trimmed)) return "";
    return "./assets/images/" + trimmed.split("/").map(encodeURIComponent).join("/");
  }''',
            "itemsdb.safeIconPath",
        )
        p_items.write_text(s_items, encoding="utf-8")
        print("OK: js/items-db.js wired to TWAsset")

    # 2) js/my-build.js
    p_build = ROOT / "js" / "my-build.js"
    s_build = p_build.read_text(encoding="utf-8")
    if "TWAsset.resolveImageUrl" not in s_build:
        s_build = replace_exact(
            s_build,
            '''  function safeAssetSrc(icon) {
    if (!icon || typeof icon !== "string") return "";
    var trimmed = icon.trim().replace(/^\\/+/, "");
    if (!trimmed || trimmed.indexOf("..") >= 0 || /^https?:/i.test(trimmed) || /^javascript:/i.test(trimmed)) return "";
    return "./assets/images/" + encodeRelPath(trimmed);
  }''',
            '''  function safeAssetSrc(icon) {
    if (!icon || typeof icon !== "string") return "";
    if (global.TWAsset && typeof global.TWAsset.resolveImageUrl === "function") {
      return global.TWAsset.resolveImageUrl(icon);
    }
    var trimmed = icon.trim().replace(/^\\/+/, "");
    if (!trimmed || trimmed.indexOf("..") >= 0 || /^https?:/i.test(trimmed) || /^javascript:/i.test(trimmed)) return "";
    return "./assets/images/" + encodeRelPath(trimmed);
  }''',
            "mybuild.safeAssetSrc",
        )
        p_build.write_text(s_build, encoding="utf-8")
        print("OK: js/my-build.js wired to TWAsset")

    # 3) js/calc.js
    p_calc = ROOT / "js" / "calc.js"
    s_calc = p_calc.read_text(encoding="utf-8")
    if "TWAsset.resolveImageUrl" not in s_calc:
        s_calc = replace_exact(
            s_calc,
            'return "./assets/images/" + encodeRelPath(trimmed);',
            'return (global.TWAsset && global.TWAsset.resolveImageUrl) ? global.TWAsset.resolveImageUrl(trimmed) : ("./assets/images/" + encodeRelPath(trimmed));',
            "calc.assetResolve_x2",
            count=2,
        )
        p_calc.write_text(s_calc, encoding="utf-8")
        print("OK: js/calc.js wired to TWAsset")


def patch_app_js() -> None:
    p = ROOT / "js" / "app.js"
    src = p.read_text(encoding="utf-8")
    if "renderLegalFooter" in src:
        print("OK: js/app.js already has footer & privacy modal")
        return

    footer_helpers = '''  function openPrivacyModal() {
    var modal = $("privacyNoticeModal");
    var body = $("privacyNoticeBody");
    if (!modal || !body) return;
    body.innerHTML = (global.TWAsset && global.TWAsset.renderPrivacyModalBodyHtml)
      ? global.TWAsset.renderPrivacyModalBodyHtml()
      : "<p>본 사이트는 로컬 저장소(localStorage)만 사용합니다.</p>";
    modal.classList.add("open");
  }

  function closePrivacyModal() {
    var modal = $("privacyNoticeModal");
    if (!modal || !modal.classList.contains("open")) return false;
    modal.classList.remove("open");
    return true;
  }

  function renderLegalFooter() {
    var footer = $("appFooter");
    if (!footer || !global.TWAsset || !global.TWAsset.renderFooterHtml) return;
    footer.innerHTML = global.TWAsset.renderFooterHtml();
  }

'''
    src = replace_exact(src, "  function closeProfileModal() {", footer_helpers + "  function closeProfileModal() {", "app.footerHelpers")

    # Bind modal & footer events inside bindEvents()
    src = replace_exact(
        src,
        '''    $("closeProfileModalBtn").addEventListener("click", closeProfileModal);''',
        '''    $("closeProfileModalBtn").addEventListener("click", closeProfileModal);
    if ($("appFooter")) {
      $("appFooter").addEventListener("click", function (e) {
        if (e.target.closest("#openPrivacyNoticeBtn")) openPrivacyModal();
      });
    }
    if ($("closePrivacyNoticeBtn")) {
      $("closePrivacyNoticeBtn").addEventListener("click", closePrivacyModal);
    }
    if ($("privacyNoticeModal")) {
      $("privacyNoticeModal").addEventListener("click", function (e) {
        if (e.target === $("privacyNoticeModal")) closePrivacyModal();
      });
    }''',
        "app.bindPrivacyModal",
    )

    # Close privacy modal on Escape
    src = replace_exact(
        src,
        '''      } else if (e.key === "Escape") {
        if (global.TWGlobalSearch && global.TWGlobalSearch.isOpen()) {''',
        '''      } else if (e.key === "Escape") {
        if (closePrivacyModal()) {
          return;
        } else if (global.TWGlobalSearch && global.TWGlobalSearch.isOpen()) {''',
        "app.escapePrivacyModal",
    )

    # Render footer during init()
    src = replace_exact(
        src,
        '''    bindEvents();
    renderAll();''',
        '''    renderLegalFooter();
    bindEvents();
    renderAll();''',
        "app.init.renderFooter",
    )

    p.write_text(src, encoding="utf-8")
    print("OK: js/app.js patched with footer & conditional privacy modal")


def patch_style_css() -> None:
    p = ROOT / "css" / "style.css"
    src = p.read_text(encoding="utf-8")
    marker = "/* === Step 8: Legal Footer & Conditional Privacy Modal === */"
    if marker in src:
        print("OK: css/style.css already has Step 8 styles")
        return

    css_add = f"""

{marker}
.app-footer {{
  margin-top: 24px;
  padding: 18px 20px 26px;
  border-top: 1px solid var(--border, #e2e8f0);
  background: var(--surface, transparent);
  color: var(--muted, #64748b);
  text-align: center;
  font-size: 12px;
  line-height: 1.6;
}}
.app-footer-inner {{
  max-width: 1100px;
  margin: 0 auto;
}}
.app-footer p {{ margin: 0 0 4px; }}
.app-footer-en {{ font-size: 11.2px; opacity: 0.82; }}
.app-footer-links {{ margin-top: 8px !important; }}
.app-footer-link {{
  color: var(--primary, #2563eb);
  text-decoration: none;
  font-weight: 600;
}}
.app-footer-link:hover {{ text-decoration: underline; }}
.privacy-meta-bar {{
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
  margin-bottom: 12px;
}}
.privacy-block {{
  padding: 10px 12px;
  border-radius: 10px;
  border: 1px solid var(--border, #e2e8f0);
  background: var(--soft, rgba(148, 163, 184, 0.08));
  margin-bottom: 10px;
  font-size: 12.8px;
  line-height: 1.65;
}}
.privacy-block h4 {{
  margin: 0 0 5px;
  font-size: 13.4px;
}}
.privacy-block p {{ margin: 0; }}
.privacy-block.is-deploy {{
  border-color: rgba(56, 189, 248, 0.45);
}}
@media (max-width: 768px) {{
  .app-footer {{ padding-bottom: 84px; }}
}}
"""
    p.write_text(src + css_add, encoding="utf-8")
    print("OK: css/style.css appended Step 8 styles")


def patch_gitignore() -> None:
    p = ROOT / ".gitignore"
    marker = "# === Cloudflare R2 Offload Candidates (Step 8) ==="
    existing = p.read_text(encoding="utf-8") if p.exists() else ""
    if marker in existing:
        print("OK: .gitignore already has R2 offload block")
        return
    block = (
        ("\n" if existing and not existing.endswith("\n") else "") +
        f"\n{marker}\n"
        "# rclone sync로 R2 버킷에 업로드하고 js/asset-config.js의 R2_BASE + r2Enabled를 켠 뒤,\n"
        "# Git 저장소 용량을 줄이려면 아래 줄의 '#'을 제거하세요.\n"
        "# assets/images/avatar/\n"
        "# assets/images/ext_weapon/\n"
        "# assets/images/ext_costume/\n"
        "# assets/images/hair/\n"
        "# assets/images/avatar_sim/\n"
    )
    p.write_text(existing + block, encoding="utf-8")
    print("OK: .gitignore updated with R2 offload guide block")


def run_node_verifications() -> None:
    node_bin = shutil.which("node")
    if not node_bin:
        return
    verify_js = r'''
const fs = require("fs");
const vm = require("vm");
const path = require("path");

const root = process.argv[1];
const sandbox = {
  console, Math, Number, String, Boolean, Array, Object, Set, Map, Date, JSON, RegExp, Error, encodeURIComponent,
  location: { protocol: "file:", hostname: "", origin: "null" }
};
sandbox.window = sandbox;
sandbox.global = sandbox;

vm.runInNewContext(fs.readFileSync(path.join(root, "js/asset-config.js"), "utf8"), sandbox, { filename: "js/asset-config.js" });

const A = sandbox.TWAsset;
const r2Sample = "https://pub-demo123.r2.dev/images/";

// D1: Local file:// always resolves locally even if r2Base is passed
const d1Url = A.resolveImageUrl("avatar/루시안_모자.png", { r2Base: r2Sample });
const d1 = { url: d1Url, needsCors: A.needsCors(d1Url), ok: d1Url.startsWith("./assets/images/avatar/") && A.needsCors(d1Url) === false };

// D2: Remote https:// resolves R2_PREFIXES to R2 + needsCors=true, non-R2 prefix stays local
const d2Avatar = A.resolveImageUrl("avatar/test.webp", { forceRemote: true, r2Base: r2Sample });
const d2Equip = A.resolveImageUrl("equipment/아퀼루스_대거.png", { forceRemote: true, r2Base: r2Sample });
const d2 = {
  avatarUrl: d2Avatar,
  avatarCors: A.needsCors(d2Avatar),
  equipUrl: d2Equip,
  equipCors: A.needsCors(d2Equip),
  ok: d2Avatar === "https://pub-demo123.r2.dev/images/avatar/test.webp" && A.needsCors(d2Avatar) === true &&
      d2Equip.startsWith("./assets/images/equipment/") && A.needsCors(d2Equip) === false
};

// D3: Conditional privacy modal transitions (no false disclosure)
const htmlLocal = A.renderPrivacyModalBodyHtml({ pagesEnabled: false, r2Enabled: false, accessEnabled: false });
const htmlPagesR2 = A.renderPrivacyModalBodyHtml({ pagesEnabled: true, r2Enabled: true, accessEnabled: false });
const htmlAll = A.renderPrivacyModalBodyHtml({ pagesEnabled: true, r2Enabled: true, accessEnabled: true });
const d3 = {
  localNoCloudflare: !htmlLocal.includes("Cloudflare Pages") && !htmlLocal.includes("Cloudflare Access"),
  pagesR2ShowsR2Only: htmlPagesR2.includes("Cloudflare Pages 및 R2") && !htmlPagesR2.includes("Cloudflare Access"),
  allShowsBoth: htmlAll.includes("Cloudflare Pages 및 R2") && htmlAll.includes("Cloudflare Access"),
  footerHasKrEn: A.renderFooterHtml().includes("넥슨코리아") && A.renderFooterHtml().includes("NEXON Korea")
};
d3.ok = d3.localNoCloudflare && d3.pagesR2ShowsR2Only && d3.allShowsBoth && d3.footerHasKrEn;

// D4: Verify CORS & TWAsset wiring across JS files
const simSrc = fs.readFileSync(path.join(root, "js/sim-avatar.js"), "utf8");
const itemsSrc = fs.readFileSync(path.join(root, "js/items-db.js"), "utf8");
const buildSrc = fs.readFileSync(path.join(root, "js/my-build.js"), "utf8");
const calcSrc = fs.readFileSync(path.join(root, "js/calc.js"), "utf8");
const d4 = {
  simCors: simSrc.includes('img.crossOrigin = "anonymous"') && simSrc.includes("TWAsset.resolveImageUrl"),
  itemsWired: itemsSrc.includes("TWAsset.resolveImageUrl"),
  buildWired: buildSrc.includes("TWAsset.resolveImageUrl"),
  calcWired: calcSrc.includes("TWAsset.resolveImageUrl")
};
d4.ok = d4.simCors && d4.itemsWired && d4.buildWired && d4.calcWired;

console.log(JSON.stringify({ D1_localResolution: d1, D2_remoteR2AndCors: d2, D3_conditionalPrivacy: d3, D4_jsWiring: d4 }, null, 2));
'''
    res = subprocess.run([node_bin, "-e", verify_js, str(ROOT)], capture_output=True, text=True)
    if res.returncode != 0:
        print("VERIFY ERROR:", res.stderr, file=sys.stderr)
        sys.exit(1)
    print("\n=== Step 8 자동 검증 결과 (D1~D4) ===")
    print(res.stdout.strip())


def main() -> int:
    try:
        patch_index_html()
        patch_sim_avatar_js()
        patch_other_image_loaders()
        patch_app_js()
        patch_style_css()
        patch_gitignore()
        run_node_verifications()
    except Exception as exc:
        print(f"ERROR: {exc}", file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main())