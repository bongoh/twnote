/**
 * Cloudflare Pages Server-Side Password Gate Middleware
 *
 * When environment variable `SITE_PASSWORD` is configured in Cloudflare Pages
 * (Settings -> Environment variables), this middleware blocks ALL static assets
 * (HTML, JS, JSON, CSS, images) until the user authenticates via POST /__twdb_auth.
 *
 * When `SITE_PASSWORD` is NOT set, requests pass straight through unchanged.
 * No plaintext password is ever stored in this repository.
 */

const COOKIE_NAME = "twdb_gate";
const AUTH_PATH = "/__twdb_auth";
const COOKIE_MAX_AGE_SEC = 60 * 60 * 24 * 7; // 7 days
const DOMAIN_TAG = "tw-db-cf-gate-v1";

function toHex(buf) {
  return Array.from(new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function safeEqual(a, b) {
  const s1 = String(a || "");
  const s2 = String(b || "");
  const len = Math.max(s1.length, s2.length);
  let diff = s1.length ^ s2.length;
  for (let i = 0; i < len; i++) {
    diff |= (s1.charCodeAt(i) || 0) ^ (s2.charCodeAt(i) || 0);
  }
  return diff === 0;
}

async function signValue(secret, message) {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    enc.encode(String(secret)),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const sig = await crypto.subtle.sign("HMAC", key, enc.encode(String(message)));
  return toHex(sig);
}

function getCookie(request, name) {
  const header = request.headers.get("Cookie") || "";
  const parts = header.split(";");
  for (const part of parts) {
    const idx = part.indexOf("=");
    if (idx === -1) continue;
    const k = part.slice(0, idx).trim();
    if (k === name) return part.slice(idx + 1).trim();
  }
  return "";
}

function renderLoginHtml(errorMsg) {
  const errHtml = errorMsg
    ? `<p class="err">${errorMsg}</p>`
    : `<p class="err"></p>`;
  return `<!DOCTYPE html>
<html lang="ko">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>TW — 입장 인증</title>
  <style>
    * { box-sizing: border-box; }
    body {
      margin: 0; min-height: 100vh; display: flex; align-items: center; justify-content: center;
      padding: 20px; font-family: -apple-system, BlinkMacSystemFont, "Pretendard", sans-serif;
      background: #0f172a; color: #f8fafc;
    }
    .card {
      width: min(380px, 100%); background: #1e293b; border: 1px solid rgba(148,163,184,0.22);
      border-radius: 18px; padding: 28px 24px; box-shadow: 0 24px 60px rgba(0,0,0,0.45);
      text-align: center;
    }
    h1 { margin: 0 0 6px; font-size: 22px; }
    .sub { margin: 0 0 20px; font-size: 13px; color: #94a3b8; }
    input[type="password"] {
      width: 100%; padding: 12px 14px; border-radius: 11px;
      border: 1px solid rgba(148,163,184,0.35); background: #0f172a; color: #f8fafc;
      font-size: 16px; letter-spacing: 0.14em; text-align: center; outline: none;
    }
    input[type="password"]:focus { border-color: #60a5fa; }
    button {
      width: 100%; margin-top: 12px; padding: 12px; border: none; border-radius: 11px;
      background: #3b82f6; color: #fff; font-size: 15px; font-weight: 700; cursor: pointer;
    }
    button:hover { background: #2563eb; }
    .err { min-height: 18px; margin: 10px 0 0; font-size: 12.5px; color: #fca5a5; font-weight: 600; }
  </style>
</head>
<body>
  <form class="card" method="POST" action="${AUTH_PATH}">
    <h1>TW</h1>
    <p class="sub">허가된 사용자만 입장할 수 있습니다.</p>
    <input type="password" name="password" inputmode="numeric" autocomplete="off" placeholder="비밀번호 입력" autofocus required />
    <button type="submit">입장하기</button>
    ${errHtml}
  </form>
</body>
</html>`;
}

export async function onRequest(context) {
  const { request, env, next } = context;
  const sitePassword = env && env.SITE_PASSWORD ? String(env.SITE_PASSWORD).trim() : "";

  // Pass through untouched when SITE_PASSWORD is not configured
  if (!sitePassword) {
    return next();
  }

  const url = new URL(request.url);
  const expectedToken = await signValue(sitePassword, DOMAIN_TAG);

  if (url.pathname === AUTH_PATH && request.method === "POST") {
    let submitted = "";
    try {
      const form = await request.formData();
      submitted = String(form.get("password") || "").trim();
    } catch (_) {
      submitted = "";
    }

    if (submitted && safeEqual(submitted, sitePassword)) {
      return new Response(null, {
        status: 303,
        headers: {
          Location: "/",
          "Set-Cookie": `${COOKIE_NAME}=${expectedToken}; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=${COOKIE_MAX_AGE_SEC}`
        }
      });
    }

    return new Response(renderLoginHtml("비밀번호가 올바르지 않습니다."), {
      status: 401,
      headers: {
        "Content-Type": "text/html; charset=utf-8",
        "Cache-Control": "no-store"
      }
    });
  }

  const cookieVal = getCookie(request, COOKIE_NAME);
  if (cookieVal && safeEqual(cookieVal, expectedToken)) {
    return next();
  }

  return new Response(renderLoginHtml(""), {
    status: 401,
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "no-store"
    }
  });
}
