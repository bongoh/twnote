/* TalesWeaver DB - Step 8: Asset Path Resolver (Local <-> Cloudflare R2), CORS Helper & Legal Notice
 * Build-free ES5 global script (window.TWAsset) compatible with file:// and static hosting.
 */
(function (global) {
  "use strict";

  // 추후 Cloudflare Pages / Access / R2 배포 시 아래 값만 실제 환경에 맞게 변경하세요.
  var SITE_META = {
    siteNameKo: "테일즈위버 분석 툴",
    siteNameEn: "TalesWeaver Analysis Tool",
    contactEmail: "", // 예: "admin@example.com" (비워두면 메일 링크 자동 숨김)
    effectiveDate: "2026-12"
  };

  // 예: "https://pub-xxxxxxxxxxxxxxxx.r2.dev/images/" (비워두면 항상 로컬 경로 사용)
  var R2_BASE = "";

  // R2 버킷으로 분리할 대용량 이미지 하위 폴더 목록
  var R2_PREFIXES = ["avatar/", "ext_weapon/", "ext_costume/", "hair/", "avatar_sim/"];

  // 실제 배포 구성 플래그 (활성화된 항목만 '데이터 및 개인정보 안내' 모달에 표시)
  var deployFlags = {
    pagesEnabled: false,
    accessEnabled: false,
    r2Enabled: false
  };

  function esc(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function isLocalEnv() {
    try {
      var loc = global.location;
      if (!loc) return true;
      if (loc.protocol === "file:") return true;
      var host = String(loc.hostname || "").toLowerCase();
      return !host || host === "localhost" || host === "127.0.0.1" || host === "0.0.0.0" || host === "::1";
    } catch (_) {
      return true;
    }
  }

  function encodeRelPath(rel) {
    return String(rel || "").split("/").map(encodeURIComponent).join("/");
  }

  function getConfiguredR2Base(overrideBase) {
    var raw = typeof overrideBase === "string" && overrideBase.trim() ? overrideBase.trim() : R2_BASE;
    if (!raw) {
      var man = global.TW_FALLBACK_DATA && global.TW_FALLBACK_DATA.avatarSimManifest;
      if (man && typeof man.assetBaseUrl === "string" && /^https?:\/\//i.test(man.assetBaseUrl.trim())) {
        raw = man.assetBaseUrl.trim();
      }
    }
    if (!raw || !/^https?:\/\//i.test(raw)) return "";
    return raw.replace(/\/+$/, "") + "/";
  }

  function matchesR2Prefix(relPath) {
    for (var i = 0; i < R2_PREFIXES.length; i++) {
      if (relPath.indexOf(R2_PREFIXES[i]) === 0) return true;
    }
    return false;
  }

  function resolveImageUrl(relPath, opts) {
    if (!relPath || typeof relPath !== "string") return "";
    if (relPath.indexOf("data:image/") === 0) return relPath;

    var trimmed = relPath.trim().replace(/^\/+/, "");
    if (!trimmed || trimmed.indexOf("..") >= 0 || /^https?:/i.test(trimmed) || /^javascript:/i.test(trimmed)) {
      return "";
    }

    var options = opts || {};
    var encoded = encodeRelPath(trimmed);
    var local = options.forceRemote === true ? false : isLocalEnv();
    var r2Base = getConfiguredR2Base(options.r2Base);
    var useR2 = !local && Boolean(r2Base) && (deployFlags.r2Enabled || options.forceR2 === true || Boolean(options.r2Base)) && matchesR2Prefix(trimmed);

    if (useR2) {
      return r2Base + encoded;
    }
    return "./assets/images/" + encoded;
  }

  function needsCors(url) {
    if (!url || typeof url !== "string") return false;
    if (url.indexOf("data:") === 0 || url.indexOf("blob:") === 0) return false;
    if (!/^https?:\/\//i.test(url)) return false;
    try {
      var loc = global.location;
      if (!loc || loc.protocol === "file:") return true;
      var m = url.match(/^(https?:\/\/[^\/]+)/i);
      if (!m) return false;
      return m[1].toLowerCase() !== String(loc.origin || "").toLowerCase();
    } catch (_) {
      return true;
    }
  }

  function getSiteMeta() {
    return {
      siteNameKo: SITE_META.siteNameKo,
      siteNameEn: SITE_META.siteNameEn,
      contactEmail: SITE_META.contactEmail,
      effectiveDate: SITE_META.effectiveDate,
      r2Base: R2_BASE,
      deployFlags: Object.assign({}, deployFlags)
    };
  }

  function renderFooterHtml() {
    var emailLink = SITE_META.contactEmail
      ? (' · <a class="app-footer-link" href="mailto:' + esc(SITE_META.contactEmail) + '">문의 / 삭제 요청</a>')
      : "";
    return (
      '<div class="app-footer-inner">' +
        '<p>© 2026 ' + esc(SITE_META.siteNameKo) + " · 넥슨코리아와 무관한 비공식 팬 툴입니다. 게임 이미지·데이터의 저작권은 넥슨코리아에 있으며, 요청 시 즉시 삭제합니다.</p>" +
        '<p class="app-footer-en">© 2026 ' + esc(SITE_META.siteNameEn) + " · An unofficial fan tool, not affiliated with NEXON Korea. Game images belong to NEXON Korea and are removed on request.</p>" +
        '<p class="app-footer-links">' +
          '<button type="button" class="link-btn" id="openPrivacyNoticeBtn">데이터 및 개인정보 안내</button>' +
          emailLink +
        "</p>" +
      "</div>"
    );
  }

  function renderPrivacyModalBodyHtml(flagsOverride) {
    var flags = flagsOverride && typeof flagsOverride === "object" ? flagsOverride : deployFlags;
    var hasHosting = Boolean(flags.pagesEnabled || flags.r2Enabled);
    var hasAccess = Boolean(flags.accessEnabled);
    var modeBadge = hasHosting
      ? (hasAccess ? "비공개 웹 배포 · Cloudflare Pages + Access" : "정적 웹 배포 · Cloudflare Pages")
      : "로컬 전용 모드 (서버 전송 없음)";

    var blocks = [];
    blocks.push(
      '<div class="privacy-block">' +
        "<h4>1. 개인정보 미수집 및 저장 구조</h4>" +
        "<p>본 사이트는 회원가입, 자유게시판, 댓글, 광고 추적 쿠키 기능이 없으며 이름·전화번호 등 개인 식별 정보를 별도 데이터베이스 서버에 저장하지 않습니다.</p>" +
      "</div>"
    );
    blocks.push(
      '<div class="privacy-block">' +
        "<h4>2. 브라우저 로컬 저장소 (<code>localStorage</code>)</h4>" +
        "<p>캐릭터 프로필, 퀘스트 완료 이력, 장비·계산기 세팅, 코디 프리셋, 스펙업 플랜은 이용자 기기의 브라우저 내부에만 저장됩니다. 브라우저 사이트 데이터를 삭제하면 초기화되며, 상단의 <strong>백업 · 리셋</strong> 메뉴에서 JSON 파일로 직접 백업하거나 복원할 수 있습니다.</p>" +
      "</div>"
    );

    if (hasHosting) {
      var svcName = flags.r2Enabled ? "Cloudflare Pages 및 R2" : "Cloudflare Pages";
      blocks.push(
        '<div class="privacy-block is-deploy">' +
          "<h4>3. 정적 호스팅 · 이미지 전송 및 국외 경유 안내</h4>" +
          "<p>정적 웹페이지와 이미지 리소스 전송을 위해 <strong>Cloudflare, Inc.(" + esc(svcName) + ", 미국 등 글로벌 엣지 서버)</strong>를 이용합니다. 웹 접속 과정에서 발생하는 기본 네트워크 요청 정보(접속 IP 등)의 처리는 해당 호스팅 사업자의 정책을 따릅니다.</p>" +
        "</div>"
      );
    }

    if (hasAccess) {
      blocks.push(
        '<div class="privacy-block is-deploy">' +
          "<h4>" + (hasHosting ? "4" : "3") + ". 접근 제어 인증 (Cloudflare Access)</h4>" +
          "<p>허가된 사용자(개인/길드원)의 접근 확인을 위해 <strong>Cloudflare Access</strong> 일회용 이메일 인증(OTP)을 사용합니다. 인증용 이메일 주소와 세션 쿠키는 접근 통제 목적에 한해 Cloudflare를 통해 처리되며, 사이트 운영자가 별도 마케팅 용도로 활용하지 않습니다.</p>" +
        "</div>"
      );
    }

    var nextNum = 3 + (hasHosting ? 1 : 0) + (hasAccess ? 1 : 0);
    var contactLine = SITE_META.contactEmail
      ? ('문의 및 권리자 삭제 요청: <a href="mailto:' + esc(SITE_META.contactEmail) + '">' + esc(SITE_META.contactEmail) + "</a>")
      : "권리자 삭제 요청 및 데이터 오류 제보 시 즉시 확인 후 조치합니다.";
    blocks.push(
      '<div class="privacy-block">' +
        "<h4>" + nextNum + ". 저작권 고지 및 문의</h4>" +
        "<p>게임 내 이미지 및 명칭의 저작권은 넥슨코리아(NEXON Korea)에 있습니다. " + contactLine + "</p>" +
      "</div>"
    );

    return (
      '<div class="privacy-meta-bar"><span class="version-pill">' + esc(modeBadge) + '</span><span class="muted-note">기준일: ' + esc(SITE_META.effectiveDate) + "</span></div>" +
      blocks.join("")
    );
  }

  global.TWAsset = {
    SITE_META: SITE_META,
    R2_BASE: R2_BASE,
    R2_PREFIXES: R2_PREFIXES,
    deployFlags: deployFlags,
    isLocalEnv: isLocalEnv,
    resolveImageUrl: resolveImageUrl,
    needsCors: needsCors,
    getSiteMeta: getSiteMeta,
    renderFooterHtml: renderFooterHtml,
    renderPrivacyModalBodyHtml: renderPrivacyModalBodyHtml
  };
})(window);