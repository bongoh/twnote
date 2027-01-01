/* TalesWeaver DB - Floating Local Advisor Chat Drawer v2 (window.TWAdvisorChat)
 * Full Package: Rich Spec Header, Target+Budget Bar, Dynamic Quick Chips, Wide Toggle,
 * Custom Cost Editor, 5-Intent Card Reports, Real Buff Apply & Real P3 Virtual Upgrade.
 * Build-free ES5-friendly global script compatible with file:// and static hosting.
 */
(function (global) {
  "use strict";

  var HISTORY_KEY = "tw_db_advisor_chat_v2";
  var MAX_HISTORY = 20;

  var _bound = false;
  var _open = false;
  var _wide = false;
  var _dock = true;
  var _returnFocus = null;
  var _showCosts = false;
  var _showControls = true;
  var _vvHandler = null;
  var _messages = [];

  function isMobileViewport() {
    try {
      return Boolean(global.innerWidth && global.innerWidth <= 768);
    } catch (_) {
      return false;
    }
  }
  var _callbacks = {
    onPlanSaved: function () {},
    onJumpRoute: function () {},
    onToast: function () {}
  };

  function applyLayout() {
    var dock = _open && _dock && global.innerWidth >= 1024;
    var mobile = _open && isMobileViewport();
    var drawer = $("advisorDrawer");
    if (!drawer) return;
    document.body.classList.toggle("adv-docked", dock);
    document.body.classList.toggle("adv-sheet-lock", mobile);
    document.body.classList.toggle("adv-drawer-open", _open);
    drawer.classList.toggle("is-docked", dock);
    $("advisorBackdrop").classList.toggle("open", mobile);
    $("advisorFabBtn").setAttribute("aria-expanded", String(_open));
    $("advDockBtn").setAttribute("aria-pressed", String(dock));
    $("advWideBtn").hidden = dock;
    drawer.setAttribute("role", mobile ? "dialog" : "complementary");
    if (mobile) drawer.setAttribute("aria-modal", "true");
    else drawer.removeAttribute("aria-modal");
  }

  function syncHudTarget(id) {
    var engine = global.TWAdvisorEngine;
    if (!engine || !engine.getTargetById(id)) return false;
    var plan = getPlanStateSafe();
    if (plan.targetId !== id) {
      plan.targetId = id;
      savePlanStateSafe(plan);
    }
    syncControlsFromState();
    return true;
  }

  function pinHomeTarget(id) {
    var engine = global.TWAdvisorEngine;
    if (!engine || !engine.diagnoseTarget(id)) return false;
    var plan = getPlanStateSafe();
    plan.homeTargetId = id;
    savePlanStateSafe(plan);
    _callbacks.onPlanSaved();
    return true;
  }

  function $(id) { return document.getElementById(id); }

  function esc(str) {
    if (global.TWGraph && global.TWGraph.escapeHtml) return global.TWGraph.escapeHtml(str);
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }

  function fmt(n) {
    return Number(n || 0).toLocaleString("ko-KR");
  }

  function styleLabel(s) {
    if (s === "f2p_min") return "시드 최소";
    if (s === "fast_seed") return "빠른 진입";
    return "가성비";
  }

  function loadHistory() {
    try {
      var raw = global.localStorage && global.localStorage.getItem(HISTORY_KEY);
      if (raw) {
        var parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) _messages = parsed.slice(-MAX_HISTORY);
      }
    } catch (_) {}
  }

  function saveHistory() {
    try {
      if (global.localStorage) {
        global.localStorage.setItem(HISTORY_KEY, JSON.stringify(_messages.slice(-MAX_HISTORY)));
      }
    } catch (_) {}
  }

  function getPlanStateSafe() {
    if (global.TWState && typeof global.TWState.getPlanState === "function") {
      return global.TWState.getPlanState();
    }
    return { targetId: "", budgetEok: 100, burningMode: "burning", spendStyle: "value", customCostsEok: {}, customCuts: {} };
  }

  function savePlanStateSafe(ps) {
    if (global.TWState && typeof global.TWState.savePlanState === "function") {
      global.TWState.savePlanState(ps);
    }
  }

  function parseBudgetEok(text) {
    var m = String(text || "").match(/(\d+(?:\.\d+)?)\s*억/);
    return m ? Number(m[1]) : null;
  }

  function parseBurningMode(text, fallback) {
    var t = String(text || "");
    if (t.indexOf("노버닝") >= 0) return "noburning";
    if (t.indexOf("버닝") >= 0) return "burning";
    return fallback || "burning";
  }

  function parseSpendStyle(text, fallback) {
    var t = String(text || "");
    if (t.indexOf("무자본") >= 0 || t.indexOf("최소") >= 0 || t.indexOf("자급") >= 0) return "f2p_min";
    if (t.indexOf("빠른") >= 0 || t.indexOf("급행") >= 0 || t.indexOf("과금") >= 0) return "fast_seed";
    if (t.indexOf("가성비") >= 0) return "value";
    return fallback || "value";
  }

  function getDynamicChips(snap) {
    var chips = [];
    if (!snap || snap.job === "미지정" || snap.acc < 500) {
      chips.push("무자본 직업 추천", "30분 숙제 루트", "경험의 정수 어디서 캐?");
    } else if (snap.acc < 1650) {
      chips.push("이클6 진입 진단", "내 직업 어빌·부옵 추천", "30분 숙제 루트");
    } else if (snap.acc < 2150) {
      chips.push("오방베스 최소 버프", "내 직업 어빌·부옵 추천", "1시간 숙제 루트");
    } else if (snap.etaLv < 41) {
      chips.push("아어 진입 진단", "주화단 진입 진단", "크라운 5만점 빠른 루트");
    } else {
      chips.push("주화단 진입 진단", "격리실 진입 진단", "크라운 5만점 빠른 루트");
    }
    chips.push("내 세팅 구멍 부위 찾기", "내 다음 던전 플랜 짜줘");
    return chips;
  }

  function renderGaugeRow(label, cur, req, pct, unit) {
    var gap = Math.max(0, req - cur);
    var ok = gap === 0;
    return (
      '<div class="adv-gauge-row">' +
        '<div class="adv-gauge-top">' +
          "<span>" + esc(label) + "</span>" +
          '<strong class="' + (ok ? "is-ok" : "is-gap") + '">' +
            fmt(cur) + " / " + fmt(req) + (unit || "") +
            (ok ? " ✓" : (" (−" + fmt(gap) + ")")) +
          "</strong>" +
        "</div>" +
        '<div class="adv-bar"><div class="adv-bar-fill ' + (ok ? "is-ok" : "") + '" style="width:' + Math.min(100, pct) + '%"></div></div>' +
      "</div>"
    );
  }

  function renderPlanCard(plan, opts) {
    var d = plan.diagnosis;
    var r = d.readiness;
    var phaseNames = { 1: "P1 · 선행/에타", 2: "P2 · 즉시/컷 보완", 3: "P3 · 예산 내 스펙업", 4: "P4 · 장기 파밍" };
    var grouped = { 1: [], 2: [], 3: [], 4: [] };
    (plan.steps || []).forEach(function (st) {
      if (!grouped[st.phase]) grouped[st.phase] = [];
      grouped[st.phase].push(st);
    });

    var phaseHtml = [1, 2, 3, 4].map(function (ph) {
      var list = grouped[ph];
      if (!list || !list.length) return "";
      return (
        '<div class="adv-phase-block">' +
          '<div class="adv-phase-title">' + esc(phaseNames[ph]) + "</div>" +
          list.map(function (st) {
            return (
              '<div class="adv-step-line' + (st.autoDone ? " is-done" : "") + '">' +
                "<span>" + (st.autoDone ? "☑ " : "☐ ") + esc(st.title) + "</span>" +
                (st.linkTarget ? '<button type="button" class="adv-link-btn" data-adv-jump="' + esc(st.linkTarget) + '">이동</button>' : "") +
              "</div>"
            );
          }).join("") +
        "</div>"
      );
    }).join("");

    return (
      '<div class="adv-card">' +
        '<div class="adv-card-head">' +
          "<strong>" + esc(d.name) + " 플랜</strong>" +
          '<span class="adv-pill">' + (opts.burningMode === "burning" ? "버닝" : "노버닝") + " · " + styleLabel(opts.spendStyle) + " · " + fmt(opts.budgetEok) + "억</span>" +
        "</div>" +
        '<div class="adv-gauges">' +
          renderGaugeRow("명중", d.snapshot.acc, d.req.acc, r.accPct) +
          renderGaugeRow("크리", d.snapshot.crit, d.req.crit, r.critPct) +
          (d.req.eta > 0 ? renderGaugeRow("에타", d.snapshot.etaLv, d.req.eta, r.etaPct, "Lv") : "") +
          (d.req.stat > 0 ? renderGaugeRow("마을 스탯", d.snapshot.townStat, d.req.stat, r.statPct) : "") +
        "</div>" +
        (d.seedShareWarn ? '<div class="adv-warn-strip">⚠ 추종하는 환희 · 응시하는 슬픔 · 감정 격리실은 주간 SEED 한도를 공유합니다.</div>' : "") +
        phaseHtml +
      "</div>"
    );
  }

  function renderBuffCard(diag, buffRec) {
    var rowsHtml = "";
    if (!buffRec || (buffRec.needAcc === 0 && buffRec.needCrit === 0)) {
      rowsHtml = '<div class="adv-ok-box">✓ 현재 스펙만으로 명중·크리 컷을 이미 달성했습니다! 추가 도핑이 필요하지 않습니다.</div>';
    } else if (!buffRec.buffs.length) {
      rowsHtml = '<div class="adv-warn-strip">추천 가능한 미적용 버프가 없습니다. 장비 한계작·신조 렐릭·발굴지 내실 보완이 필요합니다.</div>';
    } else {
      rowsHtml =
        '<div class="adv-tbl-scroll"><table class="adv-mini-tbl"><thead><tr><th>추천 버프</th><th>명중</th><th>크리</th><th>비용</th></tr></thead><tbody>' +
        buffRec.buffs.map(function (b) {
          return "<tr><td>" + esc(b.name) + "</td><td>+" + b.acc + "</td><td>+" + b.crit + "</td><td>" + esc(b.cost) + "</td></tr>";
        }).join("") +
        "</tbody><tfoot><tr><td>합계</td><td><b>+" + buffRec.coverAcc + "</b></td><td><b>+" + buffRec.coverCrit + "</b></td><td></td></tr></tfoot></table></div>";
    }

    var verdict = "";
    if (buffRec && (buffRec.needAcc > 0 || buffRec.needCrit > 0)) {
      verdict = buffRec.solvableByBuffsOnly
        ? '<div class="adv-ok-box">✓ 위 ' + buffRec.buffs.length + '종 버프만 켜면 목표 컷에 도달합니다!</div>'
        : '<div class="adv-warn-strip">⚠ 버프 최대 적용 후에도 명중 −' + fmt(buffRec.remainingAcc) + " / 크리 −" + fmt(buffRec.remainingCrit) + " 부족 → <b>신조 렐릭 · 손 부위 한계작</b> 보완 권장</div>";
    }

    var warnings = (buffRec && buffRec.capWarnings) || [];
    var capWarn = warnings.length
      ? '<div class="adv-warn-strip">⚠ 버프 상한 경고: ' + esc(warnings.slice(0, 2).map(function (w) {
        return typeof w === "string" ? w : (w.label + " " + w.raw + "%/" + w.cap + "% (+" + w.over + "%)");
      }).join(" / ")) + "</div>"
      : "";

    return (
      '<div class="adv-card">' +
        '<div class="adv-card-head"><strong>' + esc(diag.name) + ' 최소 버프 시뮬레이션</strong>' +
          '<span class="adv-pill">부족 명중 ' + fmt(diag.gaps.acc) + " · 크리 " + fmt(diag.gaps.crit) + "</span></div>" +
        rowsHtml +
        verdict +
        capWarn +
      "</div>"
    );
  }

  function renderWeakestCard(audit) {
    var scoreCls = audit.healthScore >= 85 ? "is-ok" : (audit.healthScore >= 60 ? "is-mid" : "is-gap");
    var sevLabel = { critical: "긴급", high: "중요", medium: "권장", tip: "팁" };
    var itemsHtml = (audit.issues || []).slice(0, 6).map(function (it) {
      return (
        '<div class="adv-audit-item is-' + esc(it.severity) + '">' +
          '<div class="adv-audit-top">' +
            '<span class="adv-sev-tag is-' + esc(it.severity) + '">' + esc(sevLabel[it.severity] || "점검") + "</span>" +
            '<strong>' + esc(it.title) + "</strong>" +
            (it.route ? '<button type="button" class="adv-link-btn" data-adv-jump="' + esc(it.route) + '">수정</button>' : "") +
          "</div>" +
          '<div class="adv-audit-sub">' + esc(it.detail) + "</div>" +
        "</div>"
      );
    }).join("");

    return (
      '<div class="adv-card">' +
        '<div class="adv-card-head">' +
          "<strong>내 세팅 10부위 · 내실 감사</strong>" +
          '<span class="adv-score-badge ' + scoreCls + '">세팅 점수 ' + audit.healthScore + " / 100</span>" +
        "</div>" +
        '<div class="adv-audit-list">' + itemsHtml + "</div>" +
      "</div>"
    );
  }

  function renderBudgetCard(diag, upgRec) {
    var pctUsed = upgRec.budgetEok > 0 ? Math.min(100, Math.round((upgRec.estimatedSpendEok / upgRec.budgetEok) * 100)) : 0;
    var rows = (upgRec.recommendations || []).map(function (u, i) {
      return (
        '<div class="adv-upg-item">' +
          '<div class="adv-upg-top">' +
            '<span class="adv-rank">' + (i + 1) + "</span>" +
            "<strong>" + esc(u.title) + "</strong>" +
            '<span class="adv-cost-tag">' + (u.costEok > 0 ? (fmt(u.costEok) + "억") : "0원") + "</span>" +
          "</div>" +
          '<div class="adv-upg-sub">' + esc(u.gainText) +
            (u.actionTab ? ' <button type="button" class="adv-link-btn" data-adv-jump="' + esc(u.actionTab) + '">열기</button>' : "") +
          "</div>" +
        "</div>"
      );
    }).join("") || '<div class="adv-audit-sub">현재 예산 내 추가 추천 항목이 없습니다.</div>';

    var overHtml = (upgRec.overBudget && upgRec.overBudget.length)
      ? (
        '<div class="adv-phase-block">' +
          '<div class="adv-phase-title">예산 초과 다음 후보' +
            (upgRec.weeksForNext > 0 ? (" (주 " + upgRec.weeklySeedEok + "억 파밍 기준 약 " + upgRec.weeksForNext + "주)") : "") +
          "</div>" +
          upgRec.overBudget.map(function (o) {
            return '<div class="adv-step-line"><span>• ' + esc(o.title) + '</span><b>' + fmt(o.costEok) + "억</b></div>";
          }).join("") +
        "</div>"
      )
      : "";

    return (
      '<div class="adv-card">' +
        '<div class="adv-card-head">' +
          "<strong>" + esc(diag.name) + " · " + fmt(upgRec.budgetEok) + "억 배분</strong>" +
          '<span class="adv-pill">' + styleLabel(upgRec.spendStyle) + " · 사용 " + fmt(upgRec.estimatedSpendEok) + "억 / 잔액 " + fmt(upgRec.remainingBudgetEok) + "억</span>" +
        "</div>" +
        (upgRec.budgetEok > 0 ? '<div class="adv-bar" style="margin-bottom:8px;"><div class="adv-bar-fill is-ok" style="width:' + pctUsed + '%"></div></div>' : "") +
        '<div class="adv-upg-list">' + rows + "</div>" +
        overHtml +
      "</div>"
    );
  }

  function renderDiagnoseCard(diag) {
    var r = diag.readiness;
    var subHtml = '<div class="adv-phase-block"><div class="adv-phase-title">콘텐츠 입장 판정</div>' +
      (diag.subDiagnoses || []).map(function (sub) {
        var e = sub.entry;
        var label = global.TWRoutine && global.TWRoutine.verificationLabel;
        return '<div class="adv-step-line"><span><b>' + esc(sub.name) + '</b> · ' + esc(e.badge) +
          '</span><span>' + esc(e.reason) +
          (label ? ' · 입장 ' + esc(label(e.verification)) + ' · 전투 ' + esc(label(e.combatVerification)) : '') +
          '</span></div>';
      }).join("") + '</div>';
    var notesHtml = (diag.notes || []).length
      ? '<div class="adv-audit-sub" style="margin-top:6px;">' + esc(diag.notes.join(" · ")) + "</div>"
      : "";

    return (
      '<div class="adv-card">' +
        '<div class="adv-card-head">' +
          "<strong>" + esc(diag.name) + " 진입 진단</strong>" +
          '<span class="adv-score-badge ' + (diag.ready ? "is-ok" : "is-gap") + '">' + (diag.isBundle ? (diag.ready ? "모두 자력 도전 가능" : "개별 판정 확인") : esc(diag.subDiagnoses[0].entry.badge)) + "</span>" +
        "</div>" +
        '<div class="adv-gauges">' +
          renderGaugeRow("명중", diag.snapshot.acc, diag.req.acc, r.accPct) +
          renderGaugeRow("크리", diag.snapshot.crit, diag.req.crit, r.critPct) +
          (diag.req.eta > 0 ? renderGaugeRow("에타", diag.snapshot.etaLv, diag.req.eta, r.etaPct, "Lv") : "") +
          (diag.req.stat > 0 ? renderGaugeRow("마을 스탯", diag.snapshot.townStat, diag.req.stat, r.statPct) : "") +
          (diag.req.coeff > 0 ? renderGaugeRow("관통 계수", diag.snapshot.totalCoeff, diag.req.coeff, r.coeffPct) : "") +
        "</div>" +
        subHtml +
        (diag.seedShareWarn ? '<div class="adv-warn-strip">⚠ 환희 · 슬픔 · 감정 격리실은 주간 SEED 보상 한도를 공유합니다.</div>' : "") +
        notesHtml +
      "</div>"
    );
  }

  function renderAbilityOptionCard(rec) {
    var abilRows = (rec.abilities || []).map(function (a) {
      return '<div class="adv-kv-row"><b>' + esc(a.slot) + "</b><span>" + esc((a.picks || []).join(" · ")) + "</span></div>";
    }).join("");
    var optRows = (rec.options || []).map(function (o) {
      return '<div class="adv-kv-row"><b>' + esc(o.slot) + "</b><span>" + esc(o.detail) + "</span></div>";
    }).join("");
    return (
      '<div class="adv-card">' +
        '<div class="adv-card-head"><strong>어빌리티 · 부가옵션 추천</strong><span class="adv-pill">' + esc(rec.job) + " · " + esc(rec.styleLabel) + "</span></div>" +
        '<div class="adv-phase-block"><div class="adv-phase-title">핵심 어빌리티</div><div class="adv-kv-list">' + abilRows + "</div></div>" +
        '<div class="adv-phase-block"><div class="adv-phase-title">부가옵션 우선순위</div><div class="adv-kv-list">' + optRows + "</div></div>" +
        '<div class="adv-audit-sub">' + esc(rec.moncard) + "</div>" +
        '<div class="adv-msg-actions">' +
          '<button type="button" class="adv-link-btn" data-adv-jump="db-ability">어빌리티 DB</button>' +
          '<button type="button" class="adv-link-btn" data-adv-jump="db-options">부가옵션 DB</button>' +
          '<button type="button" class="adv-link-btn" data-adv-jump="build-loadout">내 장비 세팅</button>' +
        "</div>" +
      "</div>"
    );
  }

  function renderTimeRoutineCard(rec) {
    var blocks = (rec.tiers || []).map(function (t) {
      return (
        '<div class="adv-phase-block">' +
          '<div class="adv-phase-title">' + esc(t.title) + " (" + esc(t.est) + ")</div>" +
          '<div class="adv-audit-sub" style="margin-bottom:4px;">' + esc(t.reward) + "</div>" +
          (t.items.length ? t.items.map(function (it) {
            return '<div class="adv-step-line"><span>· ' + esc(it) + "</span></div>";
          }).join("") : '<div class="adv-step-line">현재 정보로 추천할 수 있는 숙제가 없습니다.</div>') +
          (t.excluded.length ? '<details><summary>추천 제외 사유 ' + t.excluded.length + '건</summary>' +
            t.excluded.map(function (row) {
              return '<div class="adv-step-line"><span>' + esc(row.name) + ' · ' + esc(row.badge) +
                '</span><span>' + esc(row.reason) + '</span></div>';
            }).join("") + '</details>' : "") +
        "</div>"
      );
    }).join("");
    return (
      '<div class="adv-card">' +
        '<div class="adv-card-head"><strong>시간별 추천 숙제 · 파밍 루트</strong><span class="adv-pill">명중 ' + fmt(rec.acc) + " · 에타 " + (rec.etaLv > 0 ? ("Lv." + rec.etaLv) : "Lv.0 (미개방)") + "</span></div>" +
        blocks +
        '<div class="adv-msg-actions">' +
          '<button type="button" class="adv-link-btn" data-adv-jump="home">홈 숙제 체크</button>' +
          '<button type="button" class="adv-link-btn" data-adv-jump="calc-farming">파밍 · ELSO 계산기</button>' +
        "</div>" +
      "</div>"
    );
  }

  function renderCrownCard(rec) {
    var cr = rec.crown || { baseTotal: 0, done: false };
    var rows = (rec.buckets || []).map(function (b) {
      var pct = Math.min(100, Math.round((b.cur / Math.max(1, b.max)) * 100));
      return (
        '<div class="adv-phase-block">' +
          renderGaugeRow(b.label, b.cur, b.max, pct) +
          '<div class="adv-audit-sub">' + esc(b.tip) + "</div>" +
        "</div>"
      );
    }).join("");
    return (
      '<div class="adv-card">' +
        '<div class="adv-card-head"><strong>크라운 5만점 빠른 루트</strong><span class="adv-score-badge ' + (cr.done ? "is-ok" : "is-mid") + '">' + fmt(cr.baseTotal) + " / 50,000</span></div>" +
        rows +
        '<div class="adv-audit-sub">' + esc(rec.extras) + "</div>" +
        '<div class="adv-msg-actions">' +
          '<button type="button" class="adv-link-btn" data-adv-jump="home">홈 크라운 입력</button>' +
          '<button type="button" class="adv-link-btn" data-adv-jump="info-crown">크라운 정보표</button>' +
        "</div>" +
      "</div>"
    );
  }

  function renderGlossaryDropCard(res) {
    var body = (res.matches && res.matches.length)
      ? res.matches.map(function (m) {
          return (
            '<div class="adv-audit-item">' +
              '<div class="adv-audit-top"><span class="adv-sev-tag is-medium">' + esc(m.kind) + "</span><strong>" + esc(m.title) + "</strong></div>" +
              '<div class="adv-audit-sub">' + esc(m.summary) + (m.note ? (" · " + esc(m.note)) : "") + "</div>" +
            "</div>"
          );
        }).join("")
      : '<div class="adv-audit-sub">일치하는 용어·수급처를 찾지 못했습니다. 통합 검색에서 다시 찾아보세요.</div>' +
        '<div class="adv-tag-row">' + (res.popular || []).map(function (p) { return '<span class="adv-mini-tag">' + esc(p) + "</span>"; }).join("") + "</div>";
    return (
      '<div class="adv-card">' +
        '<div class="adv-card-head"><strong>용어 · 수급처 빠른 조회</strong><span class="adv-pill">' + esc(res.query) + "</span></div>" +
        '<div class="adv-audit-list">' + body + "</div>" +
        '<div class="adv-msg-actions">' +
          '<button type="button" class="adv-link-btn" data-adv-jump="global-search">통합 검색 열기</button>' +
          '<button type="button" class="adv-link-btn" data-adv-jump="market-prices">거래 · 시세</button>' +
        "</div>" +
      "</div>"
    );
  }

  function renderJobGuideCard(rec) {
    var blocks = (rec.groups || []).map(function (g) {
      return (
        '<div class="adv-phase-block">' +
          '<div class="adv-phase-title">' + esc(g.role) + "</div>" +
          '<div class="adv-tag-row">' + (g.picks || []).map(function (n) { return '<span class="adv-mini-tag">' + esc(n) + "</span>"; }).join("") + "</div>" +
          '<div class="adv-audit-sub">' + esc(g.tip) + "</div>" +
        "</div>"
      );
    }).join("");
    return (
      '<div class="adv-card">' +
        '<div class="adv-card-head"><strong>캐릭터 · 직업 추천 가이드</strong><span class="adv-pill">19캐릭 기준</span></div>' +
        blocks +
        '<div class="adv-audit-sub">' + esc(rec.note) + "</div>" +
        '<div class="adv-msg-actions">' +
          '<button type="button" class="adv-link-btn" data-adv-jump="info-char-compare">19캐릭 성능 비교</button>' +
          '<button type="button" class="adv-link-btn" data-adv-jump="guide-newbie">0→310 쌩뉴비 가이드</button>' +
          '<button type="button" class="adv-link-btn" data-adv-jump="eta-ranking">에타 인구 통계</button>' +
        "</div>" +
      "</div>"
    );
  }

  function buildReplyForText(text, overrideOpts) {
    var engine = global.TWAdvisorEngine;
    if (!engine) return { html: "어드바이저 엔진이 아직 로드되지 않았습니다.", targetId: null };

    var ps = getPlanStateSafe();
    var ov = overrideOpts || {};
    var intent = ov.intent || engine.classifyIntent(text);
    if (!ov.intent && global.TWItemEncyclopedia && ["plan", "glossary_drop", "weakest", "farming_time", "budget"].indexOf(intent) >= 0) {
      var itemReply = global.TWItemEncyclopedia.advisor(text);
      if (itemReply) return itemReply;
    }
    var budget = ov.budgetEok != null ? Number(ov.budgetEok) : parseBudgetEok(text);
    if (budget === null) budget = Number(ps.budgetEok) || 100;
    var burningMode = ov.burningMode || parseBurningMode(text, ps.burningMode);
    var spendStyle = ov.spendStyle || parseSpendStyle(text, ps.spendStyle);

    if (intent === "crown" && engine.analyzeCrownFastRoute) {
      return { intent: intent, html: renderCrownCard(engine.analyzeCrownFastRoute()), targetId: "" };
    }
    if (intent === "job_guide" && engine.recommendJobs) {
      return { intent: intent, html: renderJobGuideCard(engine.recommendJobs(text)), targetId: "" };
    }
    if (intent === "ability_option" && engine.recommendAbilitiesAndOptions) {
      return { intent: intent, html: renderAbilityOptionCard(engine.recommendAbilitiesAndOptions()), targetId: "" };
    }
    if (intent === "farming_time" && engine.recommendTimeRoutine) {
      return { intent: intent, html: renderTimeRoutineCard(engine.recommendTimeRoutine(text)), targetId: "" };
    }
    if (intent === "glossary_drop" && engine.lookupGlossaryOrDrop) {
      return { intent: intent, html: renderGlossaryDropCard(engine.lookupGlossaryOrDrop(text)), targetId: "" };
    }

    if (intent === "weakest") {
      var audit = engine.diagnoseWeakestSlots();
      var nextD = engine.detectNextTarget();
      return {
        intent: "weakest",
        html: renderWeakestCard(audit),
        targetId: nextD ? nextD.id : (ps.targetId || ""),
        budgetEok: budget,
        burningMode: burningMode,
        spendStyle: spendStyle,
        buffRec: null
      };
    }

    var resolved = ov.targetId ? ov.targetId : engine.resolveTargetFromText(text);
    if (!resolved && ps.targetId && (intent === "buff" || intent === "budget" || intent === "diagnose")) {
      resolved = ps.targetId;
    }

    var diag = resolved ? engine.diagnoseTarget(resolved, { customCuts: ps.customCuts }) : engine.detectNextTarget();
    if (!diag) return { html: "진단할 목표 던전을 찾지 못했습니다.", targetId: null };

    var opts = {
      budgetEok: budget,
      burningMode: burningMode,
      spendStyle: spendStyle,
      customCostsEok: ps.customCostsEok,
      customCuts: ps.customCuts
    };
    var buffRec = engine.recommendBuffsForTarget(diag.id, opts);
    var upgRec = engine.recommendCostEffectiveUpgrades(diag.id, budget, opts);
    var html = "";

    if (intent === "buff") {
      html = renderBuffCard(diag, buffRec);
    } else if (intent === "budget") {
      html = renderBudgetCard(diag, upgRec);
    } else if (intent === "diagnose") {
      html = renderDiagnoseCard(diag);
    } else {
      var plan = engine.buildActionPlan(diag.id, opts);
      html = renderPlanCard(plan, opts);
    }

    return {
      intent: intent,
      html: html,
      targetId: diag.id,
      budgetEok: budget,
      burningMode: burningMode,
      spendStyle: spendStyle,
      buffIds: buffRec ? (buffRec.buffs || []).map(function (b) { return { id: b.id, hitBuffId: b.hitBuffId || "", bonusKey: b.bonusKey || "" }; }) : []
    };
  }

  function renderTargetOptionsHtml(selectedId) {
    var engine = global.TWAdvisorEngine;
    var data = engine ? engine.getData() : { targets: [], bundleAliases: {} };
    var html = '<option value="">자동 (다음 목표 던전)</option>';
    var bundles = data.bundleAliases || {};
    var bKeys = Object.keys(bundles);
    if (bKeys.length) {
      html += '<optgroup label="묶음 파티">';
      bKeys.forEach(function (bk) {
        html += '<option value="' + esc(bk) + '"' + (selectedId === bk ? " selected" : "") + ">" + esc(bundles[bk].name || bk) + "</option>";
      });
      html += "</optgroup>";
    }
    var byTier = {};
    var order = [];
    (data.targets || []).forEach(function (t) {
      var tk = t.tier || "기타";
      if (!byTier[tk]) { byTier[tk] = []; order.push(tk); }
      byTier[tk].push(t);
    });
    order.forEach(function (tk) {
      html += '<optgroup label="' + esc(tk) + '">';
      byTier[tk].forEach(function (t) {
        html += '<option value="' + esc(t.id) + '"' + (selectedId === t.id ? " selected" : "") + ">" + esc(t.name) + " (명 " + fmt(t.acc) + ")</option>";
      });
      html += "</optgroup>";
    });
    if (selectedId && engine && !(data.targets || []).some(function (target) { return target.id === selectedId; }) &&
        bKeys.indexOf(selectedId) < 0) {
      var selected = engine.getTargetById(selectedId);
      if (selected) html += '<option value="' + esc(selected.id) + '" selected>' + esc(selected.name) + "</option>";
    }
    return html;
  }

  function renderCostEditorHtml() {
    var box = $("advCostEditor");
    if (!box) return;
    box.hidden = !_showCosts;
    if (!_showCosts) return;
    var engine = global.TWAdvisorEngine;
    var ps = getPlanStateSafe();
    var defs = (engine && engine.getData().defaultCostsEok) || {};
    var labels = (engine && engine.DEFAULT_COST_LABELS) || {};
    var custom = ps.customCostsEok || {};

    var effCosts = (engine && engine.getEffectiveCostsEok) ? engine.getEffectiveCostsEok(custom) : defs;
    var marketSyncBadge = effCosts && effCosts._marketSynced
      ? '<span class="adv-sync-badge">시세 연동됨</span>'
      : (effCosts && effCosts._hasMarket ? '<span class="adv-sync-badge">시세 기본값</span>' : "");

    var rows = Object.keys(defs).map(function (k) {
      var val = custom[k] != null ? custom[k] : (effCosts[k] != null ? effCosts[k] : defs[k]);
      return (
        '<label class="adv-cost-field"><span>' + esc(labels[k] || k) + '</span>' +
          '<input type="number" min="0" step="5" class="text-input adv-cost-inp" data-adv-cost-key="' + esc(k) + '" value="' + Number(val) + '" /><em>억</em>' +
        "</label>"
      );
    }).join("");

    box.innerHTML =
      '<div class="adv-cost-head"><strong>기준 시세 커스텀 (억 시드)' + marketSyncBadge + '</strong>' +
        '<button type="button" class="btn btn-sm" id="advResetCostsBtn">기본값 복원</button></div>' +
      '<div class="adv-cost-grid">' + rows + "</div>";
  }

  function ensureDom() {
    if ($("advisorFabBtn")) return;

    var fab = document.createElement("button");
    fab.type = "button";
    fab.id = "advisorFabBtn";
    fab.className = "adv-fab-btn";
    fab.setAttribute("aria-label", "로컬 스펙업 어드바이저 열기");
    fab.setAttribute("aria-controls", "advisorDrawer");
    fab.setAttribute("aria-expanded", "false");
    fab.textContent = "어드바이저";
    document.body.appendChild(fab);

    var backdrop = document.createElement("div");
    backdrop.id = "advisorBackdrop";
    backdrop.className = "adv-backdrop";
    backdrop.setAttribute("aria-hidden", "true");
    document.body.appendChild(backdrop);

    var drawer = document.createElement("aside");
    drawer.id = "advisorDrawer";
    drawer.className = "adv-drawer";
    drawer.setAttribute("aria-label", "TW 로컬 스펙업 어드바이저");
    drawer.innerHTML =
      '<div class="adv-sheet-handle" aria-hidden="true"><span></span></div>' +
      '<div class="adv-drawer-head">' +
        '<div class="adv-head-title">' +
          "<strong>TW 로컬 스펙업 어드바이저</strong>" +
          '<div class="adv-drawer-sub" id="advContextBadge">25보스 · 오방베스 · 주화단</div>' +
        "</div>" +
        '<div class="adv-head-actions">' +
          '<button type="button" class="btn btn-sm" id="advToggleCtrlBtn" title="진단 조건 접기/펼치기">조건</button>' +
          '<button type="button" class="btn btn-sm adv-dock-toggle" id="advDockBtn" aria-pressed="false">도킹</button>' +
          '<button type="button" class="btn btn-sm" id="advWideBtn" title="창 넓게 보기">↔</button>' +
          '<button type="button" class="btn btn-sm" id="advCostBtn" title="기준 시세 설정">시세</button>' +
          '<button type="button" class="btn btn-sm" id="advClearBtn" title="대화 초기화">초기화</button>' +
          '<button type="button" class="btn btn-sm" id="advCloseBtn">닫기</button>' +
        "</div>" +
      "</div>" +
      '<div id="advSpecWarn" class="adv-spec-warn" hidden></div>' +
      '<div class="adv-controls-summary" id="advControlsSummary">' +
        '<span class="adv-summary-text" id="advSummaryText">자동 목표 · 100억 · 버닝 · 가성비</span>' +
        '<button type="button" class="adv-summary-toggle" id="advSummaryToggleBtn" aria-expanded="false">조건 변경 ▾</button>' +
      "</div>" +
      '<div class="adv-controls-wrap" id="advControlsWrap">' +
        '<div class="adv-seg-row">' +
          '<div class="adv-seg" role="group" aria-label="버닝 여부">' +
            '<button type="button" class="adv-seg-btn" data-adv-burning="burning">버닝</button>' +
            '<button type="button" class="adv-seg-btn" data-adv-burning="noburning">노버닝</button>' +
          "</div>" +
          '<div class="adv-seg" role="group" aria-label="투자 성향">' +
            '<button type="button" class="adv-seg-btn" data-adv-style="f2p_min">시드 최소</button>' +
            '<button type="button" class="adv-seg-btn" data-adv-style="value">가성비</button>' +
            '<button type="button" class="adv-seg-btn" data-adv-style="fast_seed">빠른 진입</button>' +
          "</div>" +
        "</div>" +
        '<div class="adv-target-row">' +
          '<select id="advTargetSel" class="select-input adv-target-sel" aria-label="목표 던전 선택"></select>' +
          '<div class="adv-budget-box">' +
            '<input type="number" id="advBudgetInp" class="text-input adv-budget-inp" min="0" step="10" value="100" aria-label="예산(억)" />' +
            "<span>억</span>" +
          "</div>" +
          '<button type="button" class="btn btn-sm btn-primary" id="advQuickRunBtn">진단</button>' +
        "</div>" +
        '<div class="adv-budget-presets">' +
          '<span class="adv-preset-lbl">예산 빠른선택</span>' +
          [0, 50, 150, 300, 500].map(function (v) {
            return '<button type="button" class="adv-mini-pill" data-adv-budget="' + v + '">' + v + "억</button>";
          }).join("") +
        "</div>" +
      "</div>" +
      '<div id="advCostEditor" class="adv-cost-editor" hidden></div>' +
      '<div class="adv-chips" id="advChips"></div>' +
      '<div class="adv-messages" id="advMessages"></div>' +
      '<form class="adv-form" id="advForm">' +
        '<input type="text" id="advInput" class="text-input" placeholder="예: 오방베스 최소 버프, 어빌 추천, 30분 숙제, 크라운 5만점..." autocomplete="off" />' +
        '<button type="submit" class="btn btn-sm btn-primary">전송</button>' +
      "</form>";
    document.body.appendChild(drawer);
  }

  function syncControlsFromState() {
    var ps = getPlanStateSafe();
    var engine = global.TWAdvisorEngine;
    var snap = engine && engine.getCharSnapshot ? engine.getCharSnapshot() : null;

    var drawer = $("advisorDrawer");
    var isMobile = isMobileViewport();
    if (drawer) drawer.classList.toggle("is-wide", _wide && !isMobile);
    var ctrlWrap = $("advControlsWrap");
    if (ctrlWrap) {
      ctrlWrap.classList.toggle("is-collapsed", isMobile ? !_showControls : !_showControls);
    }
    var ctrlBtn = $("advToggleCtrlBtn");
    if (ctrlBtn) ctrlBtn.textContent = _showControls ? "조건 ▲" : "조건 ▼";
    var wideBtn = $("advWideBtn");
    if (wideBtn) wideBtn.textContent = _wide ? "축소" : "↔";

    document.querySelectorAll("[data-adv-burning]").forEach(function (b) {
      b.classList.toggle("is-active", b.getAttribute("data-adv-burning") === (ps.burningMode || "burning"));
    });
    document.querySelectorAll("[data-adv-style]").forEach(function (b) {
      b.classList.toggle("is-active", b.getAttribute("data-adv-style") === (ps.spendStyle || "value"));
    });

    var tSel = $("advTargetSel");
    if (tSel) tSel.innerHTML = renderTargetOptionsHtml(ps.targetId || "");
    var bInp = $("advBudgetInp");
    if (bInp && document.activeElement !== bInp) bInp.value = String(ps.budgetEok != null ? ps.budgetEok : 100);

    var summaryTextEl = $("advSummaryText");
    if (summaryTextEl) {
      var targetLabel = "자동 목표";
      if (tSel && tSel.selectedIndex >= 0 && tSel.value) {
        var optTxt = tSel.options[tSel.selectedIndex].text || "";
        targetLabel = optTxt.split(" (")[0] || "목표 던전";
      }
      var burnLbl = (ps.burningMode || "burning") === "burning" ? "버닝" : "노버닝";
      var budVal = ps.budgetEok != null ? ps.budgetEok : 100;
      summaryTextEl.textContent = targetLabel + " · " + fmt(budVal) + "억 · " + burnLbl + " · " + styleLabel(ps.spendStyle);
    }
    var sumToggleBtn = $("advSummaryToggleBtn");
    if (sumToggleBtn) {
      sumToggleBtn.textContent = _showControls ? "조건 접기 ▴" : "조건 변경 ▾";
      sumToggleBtn.setAttribute("aria-expanded", String(Boolean(_showControls)));
    }

    var badge = $("advContextBadge");
    if (badge && snap) {
      var profName = (snap.profile && snap.profile.name) || "본캐";
      badge.textContent =
        profName + " · " + snap.job + "(" + snap.style + ") | " +
        "명중 " + fmt(snap.acc) + " · 크리 " + fmt(snap.crit) + " · 에타 " + (snap.etaLv > 0 ? ("Lv." + snap.etaLv) : "Lv.0 (미개방)") +
        (snap.totalCoeff > 0 ? (" · 계수 " + fmt(snap.totalCoeff)) : "");
    }

    var warnEl = $("advSpecWarn");
    if (warnEl && snap) {
      if (snap.job === "미지정" || snap.equippedCount < 3) {
        warnEl.hidden = false;
        warnEl.innerHTML =
          '<span>⚠ ' + (snap.job === "미지정" ? "직업 미지정" : ("장착 " + snap.equippedCount + "/10부위")) +
          " — 스펙을 채우면 추천 정확도가 크게 올라갑니다.</span>" +
          '<button type="button" class="adv-link-btn" data-adv-jump="build-loadout">내 스펙 입력</button>';
      } else {
        warnEl.hidden = true;
      }
    }

    var chipsEl = $("advChips");
    if (chipsEl) {
      chipsEl.innerHTML = getDynamicChips(snap).map(function (c) {
        return '<button type="button" class="adv-chip" data-adv-chip="' + esc(c) + '">' + esc(c) + "</button>";
      }).join("");
    }

    renderCostEditorHtml();
  }

  function renderMessages() {
    var box = $("advMessages");
    if (!box) return;
    if (!_messages.length) {
      box.innerHTML =
        '<div class="adv-msg is-bot">' +
          "안녕하세요! 위에서 <b>목표 던전 · 예산</b>을 골라 <b>[진단]</b>을 누르거나, <b>오방베스 · 아일 · 아어 · 주화단 · 격리실</b> 약칭으로 질문하시면 내 스펙 기준으로 분석해 드립니다." +
        "</div>";
      return;
    }
    box.innerHTML = _messages.map(function (m, idx) {
      if (m.role === "user") {
        return '<div class="adv-msg is-user">' + esc(m.text) + "</div>";
      }
      var actions = m.targetId
        ? '<div class="adv-msg-actions">' +
            '<button type="button" class="btn btn-sm" data-adv-pin="' + idx + '">홈에 목표 고정</button>' +
            '<button type="button" class="btn btn-sm btn-primary" data-adv-save="' + idx + '">플랜 저장</button>' +
            '<button type="button" class="btn btn-sm" data-adv-apply-buff="' + idx + '">버프 적용</button>' +
            '<button type="button" class="btn btn-sm" data-adv-virtual-p3="' + idx + '">P3 가상장착</button>' +
          "</div>"
        : "";
      return '<div class="adv-msg is-bot">' + m.html + actions + "</div>";
    }).join("");
    box.scrollTop = box.scrollHeight;
  }

  function sendPrompt(text, overrideOpts) {
    var q = String(text || "").trim();
    if (!q) return;
    _messages.push({ role: "user", text: q });
    var reply = buildReplyForText(q, overrideOpts);
    _messages.push({
      role: "bot",
      intent: reply.intent || "plan",
      html: reply.html || esc(reply.text || ""),
      targetId: reply.targetId || "",
      budgetEok: reply.budgetEok,
      burningMode: reply.burningMode,
      spendStyle: reply.spendStyle,
      buffIds: reply.buffIds || []
    });
    if (_messages.length > MAX_HISTORY) _messages = _messages.slice(-MAX_HISTORY);
    saveHistory();
    renderMessages();
  }

  function applyBuffToCalc(msg) {
    var state = global.TWState;
    var build = global.TWBuild;
    var engine = global.TWBuildCtx && global.TWBuildCtx.engine;
    if (!state || !build || !engine) return;
    var b = state.getBuildState();
    var p = b.presets[String(b.activePreset)];
    if (!p) return;
    var buffs = (msg && Array.isArray(msg.buffIds)) ? msg.buffIds : [];
    var doping = engine.ensureDopingObj(p);
    var hitList = engine.getAllHitBuffs();
    var appliedCount = 0;

    buffs.forEach(function (buff) {
      var hitId = buff.hitBuffId || (buff.bonusKey === "excavation" ? "excavation" : "");
      var hitBuff = hitList.find(function (entry) { return entry.id === hitId; });
      if (!hitBuff) return;
      if (hitBuff.group) {
        hitList.forEach(function (entry) {
          if (entry.group === hitBuff.group && entry.id !== hitId) delete doping.hitBuffs[entry.id];
        });
      }
      doping.hitBuffs[hitId] = true;
      if (hitId === "excavation") p.inner.excavation = true;
      if (hitId === "trust") doping.trustVal = 34;
      if (hitBuff.dualBattleId) p.battleBuffs[hitBuff.dualBattleId] = true;
      appliedCount++;
    });

    state.saveBuildState(b);
    build.syncAllCalculatorsSilent();
    _callbacks.onToast(
      appliedCount > 0 ? ("추천 버프 " + appliedCount + "종을 내 캐릭터에 반영했습니다.") : "추가 적용할 버프가 없습니다.",
      "success"
    );
    close();
    _callbacks.onJumpRoute("build-loadout");
    build.openDopingModal("hit");
  }

  function virtualEquipToP3(targetId) {
    var engine = global.TWAdvisorEngine;
    if (!engine || !engine.simulateVirtualUpgradeToP3) return;
    var res = engine.simulateVirtualUpgradeToP3(targetId);
    if (!res || !res.ok) {
      _callbacks.onToast((res && res.reason) || "P3 가상 장착에 실패했습니다.", "warn");
      return;
    }
    var d = res.delta || { acc: 0, crit: 0, coeff: 0 };
    var deltaTxt = "명중 " + (d.acc >= 0 ? "+" : "") + d.acc + " / 크리 " + (d.crit >= 0 ? "+" : "") + d.crit + " / 계수 " + (d.coeff >= 0 ? "+" : "") + d.coeff;
    _callbacks.onToast("P3 가상 적용 완료 (" + res.appliedDesc.join(", ") + " · " + deltaTxt + ")", "success");
    _callbacks.onJumpRoute("build-compare");
  }

  function bindEvents() {
    if (_bound) return;
    _bound = true;

    var fab = $("advisorFabBtn");
    var backdrop = $("advisorBackdrop");
    var drawer = $("advisorDrawer");
    var form = $("advForm");

    if (fab) fab.addEventListener("click", function () { open(); });
    if (backdrop) backdrop.addEventListener("click", function () { close(); });

    if (drawer) {
      drawer.addEventListener("click", function (e) {
        if (e.target.closest("#advCloseBtn")) { close(); return; }
        if (e.target.closest("#advToggleCtrlBtn") || e.target.closest("#advControlsSummary") || e.target.closest("#advSummaryToggleBtn")) {
          _showControls = !_showControls;
          syncControlsFromState();
          return;
        }
        if (e.target.closest("#advDockBtn")) { _dock = !_dock; applyLayout(); return; }
        if (e.target.closest("#advWideBtn")) { _wide = !_wide; syncControlsFromState(); return; }
        if (e.target.closest("#advCostBtn")) { _showCosts = !_showCosts; renderCostEditorHtml(); return; }
        if (e.target.closest("#advClearBtn")) { _messages = []; saveHistory(); renderMessages(); return; }

        if (e.target.closest("#advResetCostsBtn")) {
          var psR = getPlanStateSafe();
          psR.customCostsEok = {};
          savePlanStateSafe(psR);
          renderCostEditorHtml();
          _callbacks.onToast("기준 시세를 기본값으로 복원했습니다.");
          return;
        }

        var jumpBtn = e.target.closest("[data-adv-jump]");
        if (jumpBtn) {
          _callbacks.onJumpRoute(jumpBtn.getAttribute("data-adv-jump"));
          return;
        }

        var burnBtn = e.target.closest("[data-adv-burning]");
        if (burnBtn) {
          var psB = getPlanStateSafe();
          psB.burningMode = burnBtn.getAttribute("data-adv-burning");
          savePlanStateSafe(psB);
          syncControlsFromState();
          _callbacks.onPlanSaved();
          return;
        }

        var styleBtn = e.target.closest("[data-adv-style]");
        if (styleBtn) {
          var psS = getPlanStateSafe();
          psS.spendStyle = styleBtn.getAttribute("data-adv-style");
          savePlanStateSafe(psS);
          syncControlsFromState();
          _callbacks.onPlanSaved();
          return;
        }

        var budBtn = e.target.closest("[data-adv-budget]");
        if (budBtn) {
          var v = Number(budBtn.getAttribute("data-adv-budget")) || 0;
          var psBud = getPlanStateSafe();
          psBud.budgetEok = v;
          savePlanStateSafe(psBud);
          var bi = $("advBudgetInp");
          if (bi) bi.value = String(v);
          syncControlsFromState();
          _callbacks.onPlanSaved();
          return;
        }

        if (e.target.closest("#advQuickRunBtn")) {
          var tSel = $("advTargetSel");
          var bInp = $("advBudgetInp");
          var tid = tSel ? tSel.value : "";
          var bud = bInp ? Math.max(0, Number(bInp.value) || 0) : 100;
          var label = (tSel && tSel.selectedIndex >= 0 && tid) ? tSel.options[tSel.selectedIndex].text.split(" (")[0] : "다음 목표 던전";
          sendPrompt(label + " · 예산 " + bud + "억 플랜 진단", { targetId: tid || null, budgetEok: bud, intent: "plan" });
          if (isMobileViewport()) {
            _showControls = false;
            syncControlsFromState();
          }
          return;
        }

        var chipBtn = e.target.closest("[data-adv-chip]");
        if (chipBtn) {
          sendPrompt(chipBtn.getAttribute("data-adv-chip"));
          return;
        }

        var pinBtn = e.target.closest("[data-adv-pin]");
        if (pinBtn) {
          var message = _messages[Number(pinBtn.getAttribute("data-adv-pin"))];
          if (message && pinHomeTarget(message.targetId)) _callbacks.onToast("홈에 목표를 고정했습니다.", "success");
          return;
        }

        var saveBtn = e.target.closest("[data-adv-save]");
        if (saveBtn) {
          var m = _messages[Number(saveBtn.getAttribute("data-adv-save"))];
          if (m && m.targetId) {
            var ps = getPlanStateSafe();
            ps.targetId = m.targetId;
            if (m.budgetEok != null) ps.budgetEok = m.budgetEok;
            if (m.burningMode) ps.burningMode = m.burningMode;
            if (m.spendStyle) ps.spendStyle = m.spendStyle;
            ps.pinnedAt = new Date().toISOString();
            savePlanStateSafe(ps);
            syncControlsFromState();
            _callbacks.onPlanSaved();
            _callbacks.onToast("마이페이지 스펙업 플랜으로 저장했습니다.", "success");
          }
          return;
        }

        var buffBtn = e.target.closest("[data-adv-apply-buff]");
        if (buffBtn) {
          applyBuffToCalc(_messages[Number(buffBtn.getAttribute("data-adv-apply-buff"))]);
          return;
        }

        var p3Btn = e.target.closest("[data-adv-virtual-p3]");
        if (p3Btn) {
          var m3 = _messages[Number(p3Btn.getAttribute("data-adv-virtual-p3"))];
          if (m3) virtualEquipToP3(m3.targetId || "");
        }
      });

      drawer.addEventListener("change", function (e) {
        if (e.target && e.target.id === "advTargetSel") {
          var ps = getPlanStateSafe();
          ps.targetId = e.target.value;
          savePlanStateSafe(ps);
          syncControlsFromState();
          _callbacks.onPlanSaved();
        } else if (e.target && e.target.id === "advBudgetInp") {
          var ps2 = getPlanStateSafe();
          ps2.budgetEok = Math.max(0, Number(e.target.value) || 0);
          savePlanStateSafe(ps2);
          syncControlsFromState();
          _callbacks.onPlanSaved();
        } else if (e.target && e.target.dataset && e.target.dataset.advCostKey) {
          var ps3 = getPlanStateSafe();
          if (!ps3.customCostsEok) ps3.customCostsEok = {};
          ps3.customCostsEok[e.target.dataset.advCostKey] = Math.max(0, Number(e.target.value) || 0);
          savePlanStateSafe(ps3);
          _callbacks.onPlanSaved();
        }
      });
    }

    if (global.addEventListener) global.addEventListener("resize", function () {
      if (!_open) return;
      applyLayout();
      if (Boolean(_vvHandler) !== Boolean(isMobileViewport() && global.visualViewport)) bindVisualViewport();
    });

    if (form) {
      form.addEventListener("submit", function (e) {
        e.preventDefault();
        var inp = $("advInput");
        if (!inp) return;
        var val = inp.value;
        inp.value = "";
        sendPrompt(val);
      });
    }
  }

  function unbindVisualViewport() {
    var d = $("advisorDrawer");
    if (d && d.style) {
      d.style.height = "";
      d.style.maxHeight = "";
      d.style.bottom = "";
    }
    if (_vvHandler && global.visualViewport && typeof global.visualViewport.removeEventListener === "function") {
      try {
        global.visualViewport.removeEventListener("resize", _vvHandler);
        global.visualViewport.removeEventListener("scroll", _vvHandler);
      } catch (_) {}
    }
    _vvHandler = null;
  }

  function bindVisualViewport() {
    unbindVisualViewport();
    if (!_open || !isMobileViewport() || !global.visualViewport) return;
    if (typeof global.visualViewport.addEventListener !== "function") return;
    _vvHandler = function () {
      if (!_open || !isMobileViewport()) return;
      var d = $("advisorDrawer");
      var vv = global.visualViewport;
      if (!d || !vv || !d.style) return;
      var kbOffset = Math.max(0, Math.round((global.innerHeight || 0) - vv.height - (vv.offsetTop || 0)));
      var sheetH = Math.min(Math.round(vv.height * 0.94), Math.round(vv.height - 8));
      if (sheetH > 180) {
        d.style.height = sheetH + "px";
        d.style.maxHeight = sheetH + "px";
      }
      d.style.bottom = kbOffset + "px";
    };
    try {
      global.visualViewport.addEventListener("resize", _vvHandler);
      global.visualViewport.addEventListener("scroll", _vvHandler);
    } catch (_) {}
  }

  function open() {
    if (_open) return;
    ensureDom();
    bindEvents();
    _returnFocus = document.activeElement;
    if (isMobileViewport()) _showControls = false;
    syncControlsFromState();
    renderMessages();
    _open = true;
    $("advisorDrawer").classList.add("open");
    applyLayout();
    bindVisualViewport();
    var focus = $(isMobileViewport() ? "advCloseBtn" : "advInput");
    if (focus) focus.focus({ preventScroll: true });
  }

  function close() {
    if (!_open) return false;
    var drawer = $("advisorDrawer");
    var shouldRestore = drawer.contains(document.activeElement);
    _open = false;
    drawer.classList.remove("open");
    applyLayout();
    unbindVisualViewport();
    if (shouldRestore && _returnFocus && document.body.contains(_returnFocus)) {
      _returnFocus.focus({ preventScroll: true });
    }
    _returnFocus = null;
    return true;
  }

  function init(cfg) {
    var c = cfg || {};
    if (typeof c.onPlanSaved === "function") _callbacks.onPlanSaved = c.onPlanSaved;
    if (typeof c.onJumpRoute === "function") _callbacks.onJumpRoute = c.onJumpRoute;
    if (typeof c.onToast === "function") _callbacks.onToast = c.onToast;
    loadHistory();
    _showControls = isMobileViewport() ? false : true;
    ensureDom();
    bindEvents();
    syncControlsFromState();
    renderMessages();
  }

  global.TWAdvisorChat = {
    init: init,
    open: open,
    close: close,
    syncHudTarget: syncHudTarget,
    isOpen: function () { return _open; },
    sendPrompt: sendPrompt,
    refresh: syncControlsFromState,
    syncControls: syncControlsFromState
  };
})(window);
