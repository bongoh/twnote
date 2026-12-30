/* TalesWeaver DB - Anti-DevTools Guard (Option 2: Strong Mode)
 * 1) Blocks right-click context menu and common DevTools / view-source shortcuts.
 * 2) Runs a CSP-safe debugger; timing trap every 500ms (skipped when tab is hidden).
 * 3) Locks and obscures the page with an overlay if DevTools is detected, auto-reattaching
 *    if the overlay node is removed, and restores automatically once DevTools is closed.
 * 4) Auto-bypassed on file://, localhost, 127.0.0.1, ::1 (use ?guard=1 to test locally).
 * Build-free ES5 global script.
 */
(function (global, doc) {
  "use strict";

  var OVERLAY_ID = "dtGuardOverlay";
  var CHECK_INTERVAL_MS = 500;
  var THRESHOLD_MS = 120;
  var UNLOCK_CLEAN_STREAK = 2;

  function shouldActivate() {
    var loc = global.location || {};
    var search = String(loc.search || "");
    var proto = String(loc.protocol || "");
    var host = String(loc.hostname || "").toLowerCase();
    var isLocal = (
      proto === "file:" ||
      host === "localhost" ||
      host === "127.0.0.1" ||
      host === "::1" ||
      host === ""
    );

    if (/[?&]guard=1(&|$)/.test(search)) return true;
    if (/[?&]guard=0(&|$)/.test(search) && isLocal) return false;
    if (isLocal) return false;
    return true;
  }

  var isActive = shouldActivate();
  var isLocked = false;
  var cleanStreak = 0;
  var skipNext = false;
  var timerId = null;

  function getNow() {
    if (global.performance && typeof global.performance.now === "function") {
      return global.performance.now();
    }
    return Date.now();
  }

  function ensureOverlay() {
    if (!doc || !doc.body) return null;
    var ov = doc.getElementById(OVERLAY_ID);
    if (ov) {
      if (ov.parentNode !== doc.body) {
        doc.body.appendChild(ov);
      }
      return ov;
    }

    ov = doc.createElement("div");
    ov.id = OVERLAY_ID;
    ov.className = "dt-guard-overlay";
    ov.setAttribute("role", "alertdialog");
    ov.setAttribute("aria-modal", "true");
    ov.setAttribute("aria-labelledby", "dtGuardTitle");
    ov.innerHTML =
      '<div class="dt-guard-card">' +
        '<div class="dt-guard-icon" aria-hidden="true">' +
          '<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' +
            '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path>' +
            '<line x1="12" y1="8" x2="12" y2="12"></line>' +
            '<line x1="12" y1="16" x2="12.01" y2="16"></line>' +
          "</svg>" +
        "</div>" +
        '<h2 id="dtGuardTitle">접근이 제한되었습니다</h2>' +
        "<p>개발자 도구 사용이 감지되었습니다.<br />개발자 도구를 닫으면 화면이 자동으로 복구됩니다.</p>" +
        '<button type="button" class="btn btn-primary" data-dt-retry="1">다시 확인</button>' +
      "</div>";

    ov.addEventListener("click", function (e) {
      var target = e.target;
      if (target && target.closest && target.closest("[data-dt-retry]")) {
        checkTick();
      }
    });

    doc.body.appendChild(ov);
    return ov;
  }

  function setLocked(nextLocked) {
    isLocked = Boolean(nextLocked);
    var root = doc.documentElement;
    var body = doc.body;
    var ov = isLocked ? ensureOverlay() : doc.getElementById(OVERLAY_ID);

    if (isLocked) {
      if (root && root.classList) root.classList.add("is-devtools-locked");
      if (body && body.classList) body.classList.add("is-devtools-locked");
      if (ov && ov.classList) ov.classList.add("is-open");
    } else {
      if (root && root.classList) root.classList.remove("is-devtools-locked");
      if (body && body.classList) body.classList.remove("is-devtools-locked");
      if (ov && ov.classList) ov.classList.remove("is-open");
    }
  }

  function checkTick() {
    if (!isActive) return;
    if (doc.visibilityState === "hidden") return;
    if (skipNext) {
      skipNext = false;
      return;
    }

    var t0 = getNow();
    debugger; // eslint-disable-line no-debugger
    var dt = getNow() - t0;

    if (dt > THRESHOLD_MS) {
      cleanStreak = 0;
      setLocked(true);
    } else {
      cleanStreak++;
      if (isLocked) {
        if (cleanStreak >= UNLOCK_CLEAN_STREAK) {
          setLocked(false);
        } else {
          // Ensure overlay remains attached if deleted from DOM while locked
          ensureOverlay();
          setLocked(true);
        }
      }
    }
  }

  function handleContextMenu(e) {
    e.preventDefault();
    if (e.stopPropagation) e.stopPropagation();
  }

  function handleKeyDown(e) {
    var code = e.keyCode || 0;
    var k = String(e.key || "").toUpperCase();
    var ctrlOrMeta = Boolean(e.ctrlKey || e.metaKey);

    var isF12 = (k === "F12" || code === 123);
    var isCtrlShiftDev = ctrlOrMeta && Boolean(e.shiftKey) && (k === "I" || k === "J" || k === "C" || k === "K");
    var isMacAltDev = Boolean(e.metaKey && e.altKey) && (k === "I" || k === "J" || k === "C" || k === "K");
    var isSourceOrSave = ctrlOrMeta && !e.shiftKey && !e.altKey && (k === "U" || k === "S");

    if (isF12 || isCtrlShiftDev || isMacAltDev || isSourceOrSave) {
      e.preventDefault();
      if (e.stopPropagation) e.stopPropagation();
    }
  }

  function handleVisibilityChange() {
    if (doc.visibilityState === "visible") {
      skipNext = true;
    }
  }

  if (isActive) {
    doc.addEventListener("contextmenu", handleContextMenu, true);
    doc.addEventListener("keydown", handleKeyDown, true);
    doc.addEventListener("visibilitychange", handleVisibilityChange, false);

    if (typeof global.setInterval === "function") {
      timerId = global.setInterval(checkTick, CHECK_INTERVAL_MS);
    }
  }

  // Read-only diagnostic interface (no disable/bypass exposed)
  global.TWDevtoolsGuard = {
    isActive: isActive,
    isLocked: function () { return isLocked; },
    checkNow: checkTick
  };
})(window, document);
