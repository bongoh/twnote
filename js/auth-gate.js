/* TalesWeaver DB - Client Password Gate (Pure JS SHA-256 + Salted Stretching)
 * Zero plaintext password stored in source; compatible with file://, GitHub Pages, and static hosting.
 * For true server-side protection (hiding assets from DevTools), deploy on Cloudflare Pages with SITE_PASSWORD.
 */
(function (global) {
  "use strict";

  var SALT = "d9c2060859f4487dc2e569c6af5080fb";
  var ITERATIONS = 5000;
  var EXPECTED_HASH = "b480bb50c1e54d59b6dc80f9c086e755d246bf8baf0a23b9af533a42fac290bd";

  var SESSION_TOKEN_KEY = "tw_db_auth_token_v1";
  var FAIL_STATE_KEY = "tw_db_auth_fail_v1";
  var MAX_FAILS = 5;
  var COOLDOWN_MS = 10000;

  var _onUnlock = function () {};
  var _unlocked = false;
  var _bound = false;
  var _cooldownTimer = null;

  /* ==========================================================================
   * Pure JS FIPS 180-4 SHA-256 (works on file:// and insecure http:// origins)
   * ========================================================================== */

  var K = [
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
    0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
    0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
    0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
    0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
    0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
    0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2
  ];

  function toUtf8Bytes(str) {
    var s = String(str == null ? "" : str);
    if (typeof global.TextEncoder === "function") {
      return Array.prototype.slice.call(new global.TextEncoder().encode(s));
    }
    var bytes = [];
    for (var i = 0; i < s.length; i++) {
      var c = s.charCodeAt(i);
      if (c < 0x80) {
        bytes.push(c);
      } else if (c < 0x800) {
        bytes.push(0xc0 | (c >> 6), 0x80 | (c & 0x3f));
      } else if (c >= 0xd800 && c <= 0xdbff && i + 1 < s.length) {
        var c2 = s.charCodeAt(++i);
        var cp = 0x10000 + (((c & 0x3ff) << 10) | (c2 & 0x3ff));
        bytes.push(
          0xf0 | (cp >> 18),
          0x80 | ((cp >> 12) & 0x3f),
          0x80 | ((cp >> 6) & 0x3f),
          0x80 | (cp & 0x3f)
        );
      } else {
        bytes.push(0xe0 | (c >> 12), 0x80 | ((c >> 6) & 0x3f), 0x80 | (c & 0x3f));
      }
    }
    return bytes;
  }

  function rotr(x, n) {
    return (x >>> n) | (x << (32 - n));
  }

  function sha256(str) {
    var bytes = toUtf8Bytes(str);
    var bitLen = bytes.length * 8;
    bytes.push(0x80);
    while ((bytes.length % 64) !== 56) bytes.push(0);

    var highBits = Math.floor(bitLen / 0x100000000);
    var lowBits = bitLen >>> 0;
    bytes.push(
      (highBits >>> 24) & 0xff, (highBits >>> 16) & 0xff, (highBits >>> 8) & 0xff, highBits & 0xff,
      (lowBits >>> 24) & 0xff, (lowBits >>> 16) & 0xff, (lowBits >>> 8) & 0xff, lowBits & 0xff
    );

    var h0 = 0x6a09e667, h1 = 0xbb67ae85, h2 = 0x3c6ef372, h3 = 0xa54ff53a;
    var h4 = 0x510e527f, h5 = 0x9b05688c, h6 = 0x1f83d9ab, h7 = 0x5be0cd19;
    var w = new Array(64);

    for (var offset = 0; offset < bytes.length; offset += 64) {
      for (var i = 0; i < 16; i++) {
        var j = offset + i * 4;
        w[i] = ((bytes[j] << 24) | (bytes[j + 1] << 16) | (bytes[j + 2] << 8) | bytes[j + 3]) >>> 0;
      }
      for (i = 16; i < 64; i++) {
        var s0 = (rotr(w[i - 15], 7) ^ rotr(w[i - 15], 18) ^ (w[i - 15] >>> 3)) >>> 0;
        var s1 = (rotr(w[i - 2], 17) ^ rotr(w[i - 2], 19) ^ (w[i - 2] >>> 10)) >>> 0;
        w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
      }

      var a = h0, b = h1, c = h2, d = h3, e = h4, f = h5, g = h6, h = h7;
      for (i = 0; i < 64; i++) {
        var S1 = (rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25)) >>> 0;
        var ch = ((e & f) ^ ((~e) & g)) >>> 0;
        var temp1 = (h + S1 + ch + K[i] + w[i]) >>> 0;
        var S0 = (rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22)) >>> 0;
        var maj = ((a & b) ^ (a & c) ^ (b & c)) >>> 0;
        var temp2 = (S0 + maj) >>> 0;

        h = g; g = f; f = e; e = (d + temp1) >>> 0;
        d = c; c = b; b = a; a = (temp1 + temp2) >>> 0;
      }

      h0 = (h0 + a) >>> 0; h1 = (h1 + b) >>> 0; h2 = (h2 + c) >>> 0; h3 = (h3 + d) >>> 0;
      h4 = (h4 + e) >>> 0; h5 = (h5 + f) >>> 0; h6 = (h6 + g) >>> 0; h7 = (h7 + h) >>> 0;
    }

    var words = [h0, h1, h2, h3, h4, h5, h6, h7];
    var out = "";
    for (var k = 0; k < words.length; k++) {
      out += ("00000000" + words[k].toString(16)).slice(-8);
    }
    return out;
  }

  function deriveHash(input) {
    var h = sha256(SALT + ":" + String(input == null ? "" : input));
    for (var i = 1; i < ITERATIONS; i++) {
      h = sha256(h + ":" + SALT);
    }
    return h;
  }

  function safeEqual(a, b) {
    var s1 = String(a || "");
    var s2 = String(b || "");
    var len = Math.max(s1.length, s2.length);
    var diff = s1.length ^ s2.length;
    for (var i = 0; i < len; i++) {
      diff |= (s1.charCodeAt(i) || 0) ^ (s2.charCodeAt(i) || 0);
    }
    return diff === 0;
  }

  function expectedToken() {
    return sha256(EXPECTED_HASH + "::unlocked::v1");
  }

  function readStorage(storeName, key) {
    try {
      var st = global[storeName];
      return st ? st.getItem(key) : null;
    } catch (_) {
      return null;
    }
  }

  function writeStorage(storeName, key, val) {
    try {
      var st = global[storeName];
      if (!st) return;
      if (val === null) st.removeItem(key);
      else st.setItem(key, val);
    } catch (_) {}
  }

  function hasValidToken() {
    var tok = expectedToken();
    return safeEqual(readStorage("sessionStorage", SESSION_TOKEN_KEY), tok) ||
           safeEqual(readStorage("localStorage", SESSION_TOKEN_KEY), tok);
  }

  function saveToken(remember) {
    var tok = expectedToken();
    writeStorage("sessionStorage", SESSION_TOKEN_KEY, tok);
    if (remember) {
      writeStorage("localStorage", SESSION_TOKEN_KEY, tok);
    } else {
      writeStorage("localStorage", SESSION_TOKEN_KEY, null);
    }
  }

  function clearToken() {
    writeStorage("sessionStorage", SESSION_TOKEN_KEY, null);
    writeStorage("localStorage", SESSION_TOKEN_KEY, null);
  }

  function getFailState() {
    try {
      var raw = readStorage("sessionStorage", FAIL_STATE_KEY);
      if (raw) {
        var parsed = JSON.parse(raw);
        if (parsed && typeof parsed === "object") {
          return { count: Number(parsed.count) || 0, lockedUntil: Number(parsed.lockedUntil) || 0 };
        }
      }
    } catch (_) {}
    return { count: 0, lockedUntil: 0 };
  }

  function saveFailState(count, lockedUntil) {
    writeStorage("sessionStorage", FAIL_STATE_KEY, JSON.stringify({ count: count, lockedUntil: lockedUntil }));
  }

  function clearFailState() {
    writeStorage("sessionStorage", FAIL_STATE_KEY, null);
  }

  function getCooldownRemainingMs() {
    var fs = getFailState();
    var rem = fs.lockedUntil - Date.now();
    return rem > 0 ? rem : 0;
  }

  function setError(msg, isShake) {
    var el = document.getElementById("authErrorMsg");
    var card = document.getElementById("authGateCard");
    if (el) el.textContent = msg || "";
    if (isShake && card && card.classList) {
      card.classList.remove("is-shake");
      void card.offsetWidth;
      card.classList.add("is-shake");
    }
  }

  function setFormDisabled(disabled) {
    var input = document.getElementById("authPasswordInput");
    var btn = document.getElementById("authSubmitBtn");
    if (input) input.disabled = Boolean(disabled);
    if (btn) btn.disabled = Boolean(disabled);
  }

  function stopCooldownTimer() {
    if (_cooldownTimer) {
      try { global.clearInterval(_cooldownTimer); } catch (_) {}
      _cooldownTimer = null;
    }
  }

  function syncCooldownUi() {
    stopCooldownTimer();
    var rem = getCooldownRemainingMs();
    if (rem <= 0) {
      setFormDisabled(false);
      return false;
    }
    setFormDisabled(true);
    var updateMsg = function () {
      var leftMs = getCooldownRemainingMs();
      if (leftMs <= 0) {
        stopCooldownTimer();
        saveFailState(0, 0);
        setFormDisabled(false);
        setError("");
        var input = document.getElementById("authPasswordInput");
        if (input && typeof input.focus === "function") input.focus();
        return;
      }
      var secs = Math.ceil(leftMs / 1000);
      setError("오입력 5회 초과 — " + secs + "초 후 다시 시도해 주세요.");
    };
    updateMsg();
    if (typeof global.setInterval === "function") {
      _cooldownTimer = global.setInterval(updateMsg, 1000);
    }
    return true;
  }

  function showLockedUi() {
    _unlocked = false;
    if (document.body && document.body.classList) {
      document.body.classList.add("is-auth-locked");
    }
    var overlay = document.getElementById("authGateOverlay");
    if (overlay) overlay.removeAttribute("hidden");
    if (!syncCooldownUi()) {
      var input = document.getElementById("authPasswordInput");
      if (input) {
        input.value = "";
        if (typeof input.focus === "function") input.focus();
      }
    }
  }

  function showUnlockedUi() {
    _unlocked = true;
    stopCooldownTimer();
    setError("");
    if (document.body && document.body.classList) {
      document.body.classList.remove("is-auth-locked");
    }
    var overlay = document.getElementById("authGateOverlay");
    if (overlay) overlay.setAttribute("hidden", "");
  }

  function verify(rawInput) {
    var val = String(rawInput == null ? "" : rawInput).trim();
    if (!val) return false;
    return safeEqual(deriveHash(val), EXPECTED_HASH);
  }

  function submit(rawInput, remember) {
    var rem = getCooldownRemainingMs();
    if (rem > 0) {
      syncCooldownUi();
      return { ok: false, reason: "cooldown", remainingMs: rem };
    }
    if (verify(rawInput)) {
      clearFailState();
      saveToken(Boolean(remember));
      showUnlockedUi();
      _onUnlock();
      return { ok: true };
    }
    var fs = getFailState();
    var nextCount = fs.count + 1;
    if (nextCount >= MAX_FAILS) {
      var until = Date.now() + COOLDOWN_MS;
      saveFailState(nextCount, until);
      setError("오입력 5회 초과 — " + Math.ceil(COOLDOWN_MS / 1000) + "초 후 다시 시도해 주세요.", true);
      syncCooldownUi();
      return { ok: false, reason: "cooldown", remainingMs: COOLDOWN_MS, failCount: nextCount };
    }
    saveFailState(nextCount, 0);
    setError("비밀번호가 올바르지 않습니다. (" + nextCount + "/" + MAX_FAILS + ")", true);
    var input = document.getElementById("authPasswordInput");
    if (input) {
      input.value = "";
      if (typeof input.focus === "function") input.focus();
    }
    return { ok: false, reason: "mismatch", failCount: nextCount };
  }

  function lock() {
    clearToken();
    clearFailState();
    setError("");
    showLockedUi();
  }

  function bindForm() {
    if (_bound) return;
    var form = document.getElementById("authGateForm");
    if (!form) return;
    _bound = true;
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var input = document.getElementById("authPasswordInput");
      var remChk = document.getElementById("authRememberChk");
      submit(input ? input.value : "", Boolean(remChk && remChk.checked));
    });
  }

  function mount(options) {
    var opts = options || {};
    if (typeof opts.onUnlock === "function") _onUnlock = opts.onUnlock;
    bindForm();
    if (hasValidToken()) {
      showUnlockedUi();
      _onUnlock();
      return true;
    }
    showLockedUi();
    return false;
  }

  function isUnlocked() {
    return _unlocked;
  }

  global.TWAuthGate = {
    ITERATIONS: ITERATIONS,
    MAX_FAILS: MAX_FAILS,
    COOLDOWN_MS: COOLDOWN_MS,
    sha256: sha256,
    deriveHash: deriveHash,
    verify: verify,
    submit: submit,
    mount: mount,
    lock: lock,
    isUnlocked: isUnlocked
  };
})(window);
