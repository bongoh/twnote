/* TalesWeaver DB - My Build modal and limit panel renderers. */
(function (global) {
  "use strict";

  var ctx = global.TWBuildCtx;
  var engine = ctx.engine;

  function renderDopingIcon(opts) {
    var o = opts || {};
    var tone = o.tone || "hit";
    var badge = o.badge || "•";
    var src = "";
    if (o.iconPath) {
      src = ctx.view.safeAssetSrc(o.iconPath);
    }
    if (!src && o.iconKey && global.TW_CALC_ICONS && typeof global.TW_CALC_ICONS === "object" && global.TW_CALC_ICONS[o.iconKey]) {
      src = ctx.view.safeAssetSrc(global.TW_CALC_ICONS[o.iconKey]);
    }
    if (!src) {
      return '<span class="mb-doping-icon is-fb is-' + engine.esc(tone) + '" aria-hidden="true"><span class="mb-doping-icon-fb">' + engine.esc(badge) + "</span></span>";
    }
    return (
      '<span class="mb-doping-icon has-img is-' + engine.esc(tone) + '" aria-hidden="true">' +
        '<img src="' + engine.esc(src) + '" alt="" class="mb-doping-icon-img" loading="lazy" decoding="async" />' +
        '<span class="mb-doping-icon-fb">' + engine.esc(badge) + "</span>" +
      "</span>"
    );
  }

  function renderLimitBanner(ev) {
    var warnings = ev.buffLimits.warnings;
    if (!warnings || warnings.length === 0) {
      return '<div class="mb-limit-banner is-ok"><strong>전투 버프 한도 정상</strong><span>공격 피해량(290%) · 계열(73%) · 최종뎀(45%) · 피해 저항(62%) · 능감(60%) 모두 한도 내입니다.</span></div>';
    }
    var listText = warnings.map(function (w) {
      return w.label + " " + w.raw + "%/" + w.cap + "% (+" + w.over + "% 낭비)";
    }).join(" · ");
    return (
      '<div class="mb-limit-banner is-over">' +
        '<strong>⚠ 전투 버프 한도 초과 (' + warnings.length + "건)</strong>" +
        "<span>" + engine.esc(listText) + " — 실제 대미지 계산에는 상한치만 반영됩니다.</span>" +
      "</div>"
    );
  }

  function renderLimitMonitor(ev) {
    var bl = ev.buffLimits;
    return (
      '<div class="mb-limit-grid">' +
        bl.all.map(function (item) {
          var pct = item.cap > 0 ? Math.min(100, Math.round((item.raw / item.cap) * 100)) : 0;
          return (
            '<div class="mb-limit-item' + (item.isOver ? " is-over" : "") + '">' +
              '<div class="mb-limit-top">' +
                "<span>" + engine.esc(item.label) + "</span>" +
                "<strong>" + item.raw + "% / " + item.cap + "%" + (item.isOver ? " (+" + item.over + "%)" : "") + "</strong>" +
              "</div>" +
              '<div class="mb-limit-bar"><div class="mb-limit-fill' + (item.isOver ? " is-over" : "") + '" style="width:' + pct + '%"></div></div>' +
            "</div>"
          );
        }).join("") +
      "</div>"
    );
  }

  function renderHitDopingCard(bf, p, doping, hb) {
    var on = bf.id === "excavation" ? Boolean((p.inner && p.inner.excavation) || hb.excavation) : Boolean(hb[bf.id]);
    var valTxt = bf.kind === "mult" ? ("×" + bf.mult + " 절삭")
      : (bf.id === "trust" ? ("올스탯 +" + doping.trustVal)
        : (bf.kind === "allStatFlat" ? ("올스탯 +" + bf.value)
          : (bf.kind === "critFlat" ? ("크리티컬 +" + bf.value)
            : (bf.kind === "dexPct" ? ("DEX +" + bf.value + "%")
              : (bf.kind === "agiFlat" ? ("AGI +" + bf.value)
                : (bf.kind === "hitFlat" ? ("명중 +" + bf.value + (bf.finalCrit ? (" · 크리 +" + bf.finalCrit) : ""))
                  : ("DEX +" + bf.value)))))));
    var exclTag = bf.group ? '<span class="mb-doping-excl">택1: ' + engine.esc(bf.group === "insight" ? "통찰/민첩" : (bf.group === "isabelStat" ? "이자벨 스탯" : (bf.group === "isabelCrit" ? "이자벨 크리" : bf.group))) + "</span>" : "";
    var dualTag = bf.dualBattleId ? '<span class="mb-doping-dual">겸용</span>' : "";
    var trustInp = (bf.id === "trust")
      ? '<input type="number" min="6" max="34" class="mb-trust-inp" data-mb-doping-trust="1" value="' + engine.esc(doping.trustVal) + '" aria-label="改-신뢰의 물약 수치" />'
      : "";
    var iconHtml = renderDopingIcon({
      iconPath: bf.iconPath || "",
      iconKey: bf.iconKey || ("buff." + bf.id),
      badge: bf.badge || String(bf.name || "?").slice(0, 1),
      tone: bf.kind === "mult" ? "mult" : "hit"
    });
    return (
      '<div class="mb-doping-card' + (on ? " is-active" : "") + '">' +
        '<label class="mb-doping-chk">' +
          '<input type="checkbox" data-mb-doping-hit="' + engine.esc(bf.id) + '" data-doping-group="' + engine.esc(bf.group || "") + '"' + (on ? " checked" : "") + " />" +
          iconHtml +
          '<span class="mb-doping-meta"><strong>' + engine.esc(bf.name) + "</strong><small>" + engine.esc(valTxt) + "</small>" +
            ((exclTag || dualTag) ? ('<span class="mb-doping-badges">' + exclTag + dualTag + "</span>") : "") +
          "</span>" +
        "</label>" +
        trustInp +
      "</div>"
    );
  }

  function renderHitDopingGridHtml(p) {
    var doping = engine.ensureDopingObj(p);
    var hb = doping.hitBuffs || {};
    var hitList = engine.getAllHitBuffs();
    var consumables = hitList.filter(function (bf) { return bf.category !== "permanent"; });
    var permanents = hitList.filter(function (bf) { return bf.category === "permanent"; });
    var cntOn = function (arr) {
      return arr.filter(function (bf) {
        return bf.id === "excavation" ? Boolean((p.inner && p.inner.excavation) || hb.excavation) : Boolean(hb[bf.id]);
      }).length;
    };
    return (
      '<div class="mb-doping-subgrp">' +
        '<div class="mb-doping-subhead"><strong>소비 도핑 아이템</strong><span class="mb-pill is-cur">' + cntOn(consumables) + "/" + consumables.length + "</span></div>" +
        '<div class="mb-doping-grid">' + consumables.map(function (bf) { return renderHitDopingCard(bf, p, doping, hb); }).join("") + "</div>" +
      "</div>" +
      '<div class="mb-doping-subgrp">' +
        '<div class="mb-doping-subhead"><strong>상시 버프 · 내실 보정</strong><span class="mb-pill is-cur">' + cntOn(permanents) + "/" + permanents.length + "</span></div>" +
        '<div class="mb-doping-grid">' + permanents.map(function (bf) { return renderHitDopingCard(bf, p, doping, hb); }).join("") + "</div>" +
      "</div>"
    );
  }

  function renderBattleDopingBucketsHtml(p, ev, includeMonitor) {
    var bb = p.battleBuffs || {};
    var renderBucket = function (title, bucketFilter, capVal, curRaw) {
      var list = engine.BATTLE_BUFF_ITEMS.filter(bucketFilter);
      var over = curRaw > capVal;
      var activeInBucket = list.filter(function (it) { return Boolean(bb[it.id]); }).length;
      return (
        '<div class="mb-doping-group-sec">' +
          '<div class="mb-doping-grp-head"><strong>' + engine.esc(title) + ' <small class="meta-hint">(' + activeInBucket + "/" + list.length + ')</small></strong><span class="mb-pill ' + (over ? "is-warn" : "is-cur") + '">' + curRaw + "% / " + capVal + "%" + (over ? " 한도 초과" : "") + "</span></div>" +
          '<div class="mb-doping-grid">' +
            list.map(function (it) {
              var on = Boolean(bb[it.id]);
              var iconHtml = renderDopingIcon({ iconPath: it.iconPath || "", badge: String(it.label || "?").slice(0, 1), tone: "battle" });
              var dualTag = it.dualHitId ? '<span class="mb-doping-badges"><span class="mb-doping-dual">겸용</span></span>' : "";
              return (
                '<label class="mb-doping-card' + (on ? " is-active" : "") + '">' +
                  '<input type="checkbox" data-mb-bb="' + engine.esc(it.id) + '"' + (on ? " checked" : "") + " />" +
                  iconHtml +
                  '<span class="mb-doping-meta"><strong>' + engine.esc(it.label) + "</strong><small>공격피해 +" + it.pct + "%</small>" + dualTag + "</span>" +
                "</label>"
              );
            }).join("") +
          "</div>" +
        "</div>"
      );
    };
    return (
      renderBucket("이자벨 계열 (상한 50%)", function (x) { return x.bucket === "isabel"; }, engine.BUFF_CAPS.isabel, ev.buffLimits.isabel.raw) +
      renderBucket("일반 도핑 계열 (상한 30%)", function (x) { return x.bucket === "normal"; }, engine.BUFF_CAPS.normal, ev.buffLimits.normal.raw) +
      renderBucket("기본 발동(80%) · 특수(65%)", function (x) { return x.bucket === "base" || x.bucket === "special"; }, 65, ev.buffLimits.special.raw) +
      (includeMonitor ? renderLimitMonitor(ev) : "")
    );
  }

  function renderDopingModal(p, ev) {
    if (!ctx.ui.dopingModal.open) return "";
    var tab = ctx.ui.dopingModal.tab || "hit";
    var doping = engine.ensureDopingObj(p);
    var ut = ev.utility || {};
    var ab = ev.activeBoss;
    var isHunt = engine.isHuntingMode(p);
    var actDmgObj = engine.getActiveDamageObj(ev, p);
    var cut = engine.resolveBossCutline(ab, ev.cutlineChecks, ev.totals.acc, ev.totals.crit);
    var gUse = isHunt ? (engine.resolveHuntingGround(p.groundId) || (engine.getHitData().huntingGrounds || [])[0] || null) : null;
    var targetLabel = isHunt ? (gUse ? gUse.name : "사냥터") : (ab ? ab.name : "보스");
    var accReq = isHunt ? (gUse ? (Number(gUse.maxAcc) || 0) : 0) : (cut ? cut.accCut : 0);
    var critReq = isHunt ? 0 : (cut ? cut.critCut : 0);
    var curDmg = actDmgObj.totalSkillDmg;
    var baseDmg = ctx.ui.dopingModal.baseDmg || 0;
    var useRawDelta = baseDmg > 0 && curDmg === baseDmg && ctx.ui.dopingModal.baseRawDmg > 0 && actDmgObj.rawTotalSkillDmg !== ctx.ui.dopingModal.baseRawDmg;
    var dDmgPct = useRawDelta
      ? (((actDmgObj.rawTotalSkillDmg - ctx.ui.dopingModal.baseRawDmg) / ctx.ui.dopingModal.baseRawDmg) * 100)
      : (baseDmg > 0 ? (((curDmg - baseDmg) / baseDmg) * 100) : 0);
    var okNow = ev.onekill && ev.onekill.active;

    var tabContent = "";
    if (tab === "hit") {
      tabContent = renderHitDopingGridHtml(p);
    } else if (tab === "battle") {
      tabContent = renderBattleDopingBucketsHtml(p, ev, true);
    } else {
      var bd = engine.getBuffData();
      var gLabels = bd.excludeGroupLabels || {};
      var renderERList = function (modeKey, title, list, checkedMap, customMap) {
        var activeInEr = list.filter(function (bf) { return Boolean(checkedMap[bf.id]); }).length;
        var autoLine = modeKey === "exp"
          ? ("내 장비 자동 연동: 부가옵션 경험치 +" + engine.fmtNum(ut.equipExpPct) + "%")
          : ("내 장비·펫 자동 연동: 부가옵션 레어 +" + engine.fmtNum(ut.equipRarePct) + "% · 펫 보물찾기 +" + engine.fmtNum(ut.petRarePct) + "%");
        return (
          '<div class="mb-doping-group-sec">' +
            '<div class="mb-doping-grp-head"><strong>' + engine.esc(title) + ' <small class="meta-hint">(' + activeInEr + "/" + list.length + ')</small></strong><span class="mb-pill is-ok">' + engine.esc(autoLine) + "</span></div>" +
            '<div class="mb-doping-grid">' +
              list.map(function (bf) {
                var on = Boolean(checkedMap[bf.id]);
                var rate = (bf.editable && customMap[bf.id] !== undefined) ? Number(customMap[bf.id]) : Number(bf.rate);
                var lbl = bf.kind === "mult" ? ("×" + rate) : ("+" + rate + "%");
                var exTxt = bf.excludeGroup ? ('<span class="mb-doping-excl">' + engine.esc(gLabels[bf.excludeGroup] || ("택1: " + bf.excludeGroup)) + "</span>") : "";
                var iconHtml = renderDopingIcon({
                  iconKey: bf.iconKey || "",
                  badge: bf.fallbackBadge || (bf.kind === "mult" ? "×" : "+"),
                  tone: bf.kind === "mult" ? "mult" : "er"
                });
                return (
                  '<label class="mb-doping-card is-er-card' + (on ? " is-active" : "") + '">' +
                    '<input type="checkbox" data-mb-er-mode="' + modeKey + '" data-mb-er-id="' + engine.esc(bf.id) + '" data-mb-er-group="' + engine.esc(bf.excludeGroup || "") + '"' + (on ? " checked" : "") + " />" +
                    iconHtml +
                    '<span class="mb-doping-meta"><strong>' + engine.esc(bf.name) + "</strong><small>" + engine.esc(lbl) + "</small>" + (exTxt ? ('<span class="mb-doping-badges">' + exTxt + "</span>") : "") + "</span>" +
                  "</label>"
                );
              }).join("") +
            "</div>" +
          "</div>"
        );
      };
      tabContent =
        renderERList("exp", "경험치 버프 (배타 그룹 자동 교체)", (bd.exp && bd.exp.buffs) || [], doping.expChecked, doping.expCustom) +
        renderERList("rare", "레어 버프 (배타 그룹 자동 교체)", (bd.rare && bd.rare.buffs) || [], doping.rareChecked, doping.rareCustom);
    }

    var hitTotal = ut.hitBuffTotal || engine.getAllHitBuffs().length;
    var bbTotal = ut.bbTotal || engine.BATTLE_BUFF_ITEMS.length;
    var erTotal = (ut.expTotal || 0) + (ut.rareTotal || 0);

    return (
      '<div class="mb-modal-backdrop open" data-mb-modal-close="doping">' +
        '<div class="mb-modal-dialog mb-doping-modal" role="dialog" aria-modal="true" aria-label="통합 도핑 선택">' +
          '<div class="mb-modal-head">' +
            '<h3>통합 도핑 선택 <span class="mb-pill is-cur">' + ut.activeDopingCount + "개 활성</span></h3>" +
            '<button type="button" class="btn btn-sm" data-mb-action="close-doping" aria-label="닫기">닫기 ✕</button>' +
          "</div>" +
          '<div class="mb-doping-livebar">' +
            '<span class="mb-doping-target-pill">' + engine.esc(targetLabel) + "</span>" +
            '<span>명중 <b>' + engine.fmtNum(ev.totals.acc) + "</b>" + (accReq > 0 ? ("/" + engine.fmtNum(accReq)) : "") + "</span>" +
            '<span>크리 <b>' + engine.fmtNum(ev.totals.crit) + "</b>" + (critReq > 0 ? ("/" + engine.fmtNum(critReq)) : "") + "</span>" +
            '<span>Δ딜 <b class="' + (dDmgPct >= 0 ? "is-pos" : "is-neg") + '">' + engine.fmtSigned(dDmgPct, "%") + (useRawDelta ? " (캡전)" : "") + "</b></span>" +
            (isHunt && okNow ? ('<span>1킬 <b>' + (okNow.isOneKill ? "가능 ✓" : (okNow.kills + "킬")) + "</b></span>") : "") +
            '<span>공피 <b>' + ev.buffLimits.atkGroup.raw.toFixed(0) + "%/" + engine.BUFF_CAPS.atkGroup + "%</b></span>" +
            '<span>경험치 <b>×' + ut.expTotalMult.toFixed(2) + "</b></span>" +
            '<span>레어 <b>+' + engine.fmtNum(ut.rareAddPct) + "%</b></span>" +
          "</div>" +
          '<div class="mb-doping-presets">' +
            '<button type="button" class="btn btn-sm" data-mb-doping-preset="none">노도핑</button>' +
            '<button type="button" class="btn btn-sm" data-mb-doping-preset="basic">기본 도핑</button>' +
            '<button type="button" class="btn btn-sm btn-soft" data-mb-doping-preset="boss_full">보스 풀도핑</button>' +
            '<button type="button" class="btn btn-sm btn-primary" data-mb-doping-preset="auto_min">목표 컷 최소 도핑 자동</button>' +
          "</div>" +
          '<div class="mb-modal-tabs">' +
            '<button type="button" class="mb-modal-tab' + (tab === "hit" ? " is-active" : "") + '" data-mb-doping-tab="hit">명중 · 크리 · 스탯 (' + ut.hitBuffCount + "/" + hitTotal + ")</button>" +
            '<button type="button" class="mb-modal-tab' + (tab === "battle" ? " is-active" : "") + '" data-mb-doping-tab="battle">전투 · 딜 · 생존 (' + ut.bbCount + "/" + bbTotal + ")</button>" +
            '<button type="button" class="mb-modal-tab' + (tab === "exp_rare" ? " is-active" : "") + '" data-mb-doping-tab="exp_rare">경험치 · 레어 (' + (ut.expCount + ut.rareCount) + "/" + erTotal + ")</button>" +
          "</div>" +
          '<div class="mb-modal-body">' + tabContent + "</div>" +
        "</div>" +
      "</div>"
    );
  }

  function renderMatrixTableHtml(p, ev) {
    var mDb = engine.getMonstersData();
    var grpMap = {};
    (mDb.groups || []).forEach(function (g) { grpMap[g.id] = g; });
    var mf = ctx.ui.matrixFilter || { q: "", kind: "all", groupId: "all", status: "all" };
    var qNorm = String(mf.q || "").trim().toLowerCase();
    var rows = (mDb.monsters || []).filter(function (m) {
      var grp = grpMap[m.groupId] || {};
      if (mf.kind && mf.kind !== "all") {
        if (mf.kind === "boss" && m.entityType !== "boss") return false;
        if (mf.kind === "mob" && m.entityType !== "mob") return false;
        if (mf.kind === "field" && grp.kind !== "field") return false;
      }
      if (mf.groupId && mf.groupId !== "all" && m.groupId !== mf.groupId) return false;
      if (qNorm) {
        var hay = [m.name, grp.name || "", m.difficulty || "", m.gimmickOneLiner || ""].concat(m.aliases || []).join(" ").toLowerCase();
        if (hay.indexOf(qNorm) < 0) return false;
      }
      if (mf.status && mf.status !== "all") {
        var ckF = engine.evaluateMonsterChecks(ev, p, m);
        if (ckF.overall !== mf.status) return false;
      }
      return true;
    });
    if (!rows.length) {
      return '<div class="mb-empty-note">조건에 맞는 보스/몬스터가 없습니다. 검색어나 필터를 초기화해 보세요.</div>';
    }
    var selMon = engine.resolveSelectedMonster(p);
    var trs = rows.map(function (m) {
      var grp = grpMap[m.groupId] || {};
      var ck = engine.evaluateMonsterChecks(ev, p, m);
      var isSel = selMon && selMon.id === m.id;
      var cuts = m.cuts || {};
      var pTxt = cuts.effCut != null ? engine.fmtNum(cuts.effCut) : "—";
      var aTxt = cuts.accMin != null ? engine.fmtNum(cuts.accMin) : "—";
      var cTxt = cuts.critMin != null ? engine.fmtNum(cuts.critMin) : "—";
      var stTxt = ck.primaryStat.min != null ? engine.fmtNum(ck.primaryStat.min) : "—";
      var ovTxt = ck.overall === "green" ? "여유" : (ck.overall === "yellow" ? "최소" : (ck.overall === "red" ? "미달" : "기믹"));
      var hzMini = (m.hazardTags || []).indexOf("reflect") >= 0 ? ' <span class="mb-hazard-pill is-reflect">반사</span>' : "";
      return (
        "<tr" + (isSel ? ' class="is-selected-row"' : "") + ">" +
          '<td><strong>' + engine.esc(m.name) + "</strong>" + hzMini + '<div class="mb-matrix-sub">' + engine.esc(grp.name || "") + " · " + (m.entityType === "mob" ? "사냥터" : "보스") + (m.difficulty ? (" · " + engine.esc(m.difficulty)) : "") + "</div></td>" +
          '<td class="num">' + pTxt + "</td>" +
          '<td class="num">' + aTxt + "</td>" +
          '<td class="num">' + cTxt + "</td>" +
          '<td class="num">' + stTxt + "</td>" +
          '<td class="num">' + ctx.view.tierToPillHtml({ tier: ck.overall }, ovTxt) + "</td>" +
          '<td class="num"><button type="button" class="btn btn-sm ' + (isSel ? "btn-primary" : "btn-soft") + '" data-mb-action="select-matrix-monster" data-monster-id="' + engine.esc(m.id) + '">' + (isSel ? "선택됨" : "대상으로 선택") + "</button></td>" +
        "</tr>"
      );
    }).join("");
    return (
      '<div class="mb-matrix-count">총 <b>' + rows.length + "</b>종 표시</div>" +
      '<div class="mb-table-wrap"><table class="mb-bd-table mb-matrix-table"><thead><tr><th>보스 · 몬스터</th><th class="num">관통</th><th class="num">명중</th><th class="num">크리</th><th class="num">주스탯</th><th class="num">판정</th><th class="num">적용</th></tr></thead><tbody>' + trs + "</tbody></table></div>"
    );
  }

  function customHpResult(hp, damage) {
    hp = Math.max(1, Number(hp) || 1);
    return damage >= hp ? "1킬 가능 ✓" : (damage > 0 ? Math.ceil(hp / damage) : "∞") + "킬 (-" + Math.round(Math.max(0, (hp - damage) / hp * 100)) + "%)";
  }

  function renderGroundHitTable(ev, query, status) {
    var rows = (engine.getHitData().huntingGrounds || []).filter(function (g) {
      var pass = ev.totals.acc >= (Number(g.maxAcc) || 0);
      return String(g.name || "").toLowerCase().indexOf(String(query || "").toLowerCase()) >= 0 && (status === "pass" ? pass : (status === "short" ? !pass : true));
    }).map(function (g) {
      var gap = ev.totals.acc - (Number(g.maxAcc) || 0);
      return "<tr><td>" + engine.esc(g.name) + '</td><td class="num">' + engine.fmtNum(g.maxAcc) + '</td><td class="num">' + (gap >= 0 ? "통과 ✓" : "부족 " + engine.fmtNum(gap)) + "</td></tr>";
    }).join("");
    return '<div class="mb-table-wrap"><table class="mb-bd-table"><thead><tr><th>사냥터</th><th>요구 명중</th><th>판정</th></tr></thead><tbody>' + rows + "</tbody></table></div>";
  }

  function renderBreakdownModal(p, ev) {
    if (!ctx.ui.breakdownModal.open) return "";
    var tab = ctx.ui.breakdownModal.tab || "hit";
    var body = "";
    if (tab === "hit") {
      var dRows = (ev.dexTrace || []).map(function (r) { return "<tr><td>" + engine.esc(r[0]) + '</td><td class="num"><strong>' + engine.fmtNum(r[1]) + "</strong></td></tr>"; }).join("");
      var aRows = (ev.agiTrace || []).map(function (r) { return "<tr><td>" + engine.esc(r[0]) + '</td><td class="num"><strong>' + engine.fmtNum(r[1]) + "</strong></td></tr>"; }).join("");
      var cutBosses = engine.getMonstersData().monsters.filter(function (monster) {
        var cuts = monster.cuts || {};
        return monster.entityType === "boss" && (cuts.accMin != null || cuts.critMin != null);
      });
      function cutCell(value, min) {
        if (min == null) return '<td class="num">—</td>';
        var gap = value - min;
        return '<td class="num ' + (gap >= 0 ? "is-pos" : "is-neg") + '">' +
          engine.fmtNum(min) + " (" + (gap >= 0 ? "✓" : engine.fmtSigned(gap)) + ")</td>";
      }
      var bCutRows = cutBosses.map(function (boss) {
        return "<tr><td>" + engine.esc(boss.name) + "</td>" +
          cutCell(ev.totals.acc, boss.cuts.accMin) + cutCell(ev.totals.crit, boss.cuts.critMin) + "</tr>";
      }).join("");
      body =
        '<div class="mb-bd-grid2">' +
          '<div class="mb-bd-box"><h4>DEX 단계별 절삭 계산</h4><table class="mb-bd-table"><tbody>' + dRows + "</tbody></table></div>" +
          '<div class="mb-bd-box"><h4>AGI 단계별 절삭 계산</h4><table class="mb-bd-table"><tbody>' + aRows + "</tbody></table></div>" +
        "</div>" +
        '<div class="mb-bd-box"><h4>최종 명중 · 크리 분해</h4><table class="mb-bd-table"><tbody>' +
          '<tr><td>장비 · 어빌 · 부옵 · 펫 명중</td><td class="num">' + engine.fmtNum(ev.totals.equipTotalAcc) + "</td></tr>" +
          '<tr><td>내실 명중 (렐릭 · 칭호 · 아바타 · 발굴지)</td><td class="num">' + engine.fmtNum(ev.totals.innerAcc) + "</td></tr>" +
          '<tr><td>고정 명중 도핑 (이자벨 · 룬 · 수동)</td><td class="num">' + engine.fmtNum((ev.totals.dpHitFlat || 0) + (Number(p.statBuffs.accFlat) || 0)) + "</td></tr>" +
          '<tr><td><strong>최종 명중 (실효 DEX 포함)</strong></td><td class="num"><strong>' + engine.fmtNum(ev.totals.acc) + "</strong></td></tr>" +
          '<tr><td><strong>최종 크리티컬 (AGI×2 + 장비·내실×3 + 고정)</strong></td><td class="num"><strong>' + engine.fmtNum(ev.totals.crit) + "</strong></td></tr>" +
        "</tbody></table></div>" +
        '<div class="mb-bd-box"><h4>전체 보스 명중 · 크리 통과 표 (' + cutBosses.length + '종)</h4><div class="mb-table-wrap"><table class="mb-bd-table"><thead><tr><th>보스</th><th class="num">요구 명중</th><th class="num">요구 크리</th></tr></thead><tbody>' + bCutRows + "</tbody></table></div></div>" +
        '<div class="mb-bd-box"><h4>사냥터 명중 통과 표 (' + (engine.getHitData().huntingGrounds || []).length + '종)</h4><input id="mbGroundHitSearch" type="search" placeholder="사냥터 검색" aria-label="사냥터 검색" /><div class="mb-ground-filters"><button type="button" data-mb-ground-filter="all">전체</button><button type="button" data-mb-ground-filter="pass">통과</button><button type="button" data-mb-ground-filter="short">부족</button></div><div id="mbGroundHitTable">' + renderGroundHitTable(ev, "", "all") + "</div></div>";
    } else if (tab === "damage") {
      var okRowsHtml = ((ev.onekill && ev.onekill.rows) || []).map(function (r) {
        return "<tr><td>" + engine.esc(r.name) + '</td><td class="num">' + engine.fmtNum(r.hp) + '</td><td class="num">' + engine.fmtNum(r.dmg) + '</td><td class="num ' + (r.isOneKill ? "is-pos" : "is-neg") + '"><strong>' + (r.isOneKill ? "1킬 가능 ✓" : (r.kills + "킬 (-" + Math.round(r.shortPct) + "%)")) + "</strong></td></tr>";
      }).join("");
      var multiplierRows = [["공피", ev.mults.atkPct], ["계열", ev.mults.seriesPct], ["추피", ev.mults.addPct], ["시에나", ev.mults.sienaPct], ["크리배율", ev.mults.totalCritPct], ["최종뎀", ev.mults.finalPct], ["받피증", ev.mults.takenPct], ["능감", ev.mults.statRedPct]].map(function (entry) { return '<span>' + entry[0] + ' <strong>' + engine.fmtNum(entry[1]) + '%</strong></span>'; }).join("");
      var equipRows = engine.SLOTS.map(function (slot) { var x = ev.slotBreakdown[slot] || {}; return '<tr><td>' + engine.esc(slot) + '</td><td>' + engine.fmtNum(x.enabled ? x.effP : 0) + '</td><td>' + engine.fmtNum(x.enabled ? x.effS : 0) + '</td><td>' + engine.fmtNum(x.enabled ? x.coeff : 0) + '</td></tr>'; }).join("");
      var huntDmg = (ev.huntDamage || ev.damage).totalSkillDmg || 0;
      body =
        '<div class="mb-bd-box"><h4>8대 배율 요약</h4><div class="mb-mult-summary">' + multiplierRows + '</div></div><div class="mb-bd-box"><h4>10부위 장비 계수 요약</h4><div class="mb-table-wrap"><table class="mb-bd-table"><thead><tr><th>부위</th><th>주합</th><th>부합</th><th>부위 계수</th></tr></thead><tbody>' + equipRows + '<tr><th>총합</th><td>' + engine.fmtNum(ev.totals.equipP) + '</td><td>' + engine.fmtNum(ev.totals.equipS) + '</td><td>' + engine.fmtNum(ev.totals.equipCoeff) + '</td></tr></tbody></table></div></div>' +
        '<div class="mb-bd-box"><h4>계수 · 대미지 · 에타 캡 분해 (' + engine.esc(ev.activeBoss.name) + ')</h4><table class="mb-bd-table"><tbody>' +
          '<tr><td>장비 계수 (10부위)</td><td class="num">' + engine.fmtNum(ev.totals.equipCoeff) + "</td></tr>" +
          '<tr><td>캐릭터 스탯 계수</td><td class="num">' + engine.fmtNum(ev.totals.statCoeff) + "</td></tr>" +
          '<tr><td><strong>총 합산 계수 / 유효 계수</strong></td><td class="num"><strong>' + engine.fmtNum(ev.totals.totalCoeff) + " / " + engine.fmtNum(ev.damage.netCoeff) + "</strong></td></tr>" +
          '<tr><td>배율 (공피 / 계열 / 최종뎀 / 시에나)</td><td class="num">+' + ev.mults.atkPct.toFixed(1) + "% / +" + ev.mults.seriesPct.toFixed(1) + "% / +" + ev.mults.finalPct.toFixed(1) + "% / +" + ev.mults.sienaPct.toFixed(1) + "%</td></tr>" +
          '<tr><td>원시 1타 크리 / 에타 캡 적용 1타</td><td class="num">' + engine.fmtNum(ev.damage.rawCritHit) + " / " + engine.fmtNum(ev.damage.cappedHit) + (ev.damage.isCapped ? " (캡)" : "") + "</td></tr>" +
          '<tr><td>무기 추가 대미지 / 후행 추가피해</td><td class="num">+' + engine.fmtNum(ev.damage.weaponPart) + " / +" + ev.mults.addPct.toFixed(1) + "%</td></tr>" +
          '<tr><td><strong>1스킬 총 예상딜 (' + ev.damage.hits + '타)</strong></td><td class="num"><strong>' + engine.fmtNum(ev.damage.totalSkillDmg) + "</strong></td></tr>" +
        "</tbody></table></div>" +
        '<div class="mb-bd-box"><h4>6대 버프 상한 모니터</h4>' + renderLimitMonitor(ev) + "</div>" +
        '<div class="mb-bd-box"><h4>전 사냥터 1킬 판정 표</h4><div class="mb-table-wrap"><table class="mb-bd-table"><thead><tr><th>사냥터</th><th class="num">몬스터 HP</th><th class="num">내 1스킬 딜</th><th class="num">판정</th></tr></thead><tbody>' + okRowsHtml + '</tbody></table></div><div class="mb-custom-hp"><label for="mbCustomOnekillHp">커스텀 목표 HP</label><input id="mbCustomOnekillHp" type="text" inputmode="numeric" value="24,500,000" data-damage="' + engine.esc(huntDmg) + '" /><strong id="mbCustomOnekillResult">' + customHpResult(24500000, huntDmg) + '</strong></div></div>';
    } else {
      var mDbM = engine.getMonstersData();
      var mf = ctx.ui.matrixFilter || { q: "", kind: "all", groupId: "all", status: "all" };
      var mGrpOpts = '<option value="all">전체 지역/던전</option>' + (mDbM.groups || []).slice().sort(function (a, b) { return (a.order || 0) - (b.order || 0); }).map(function (g) {
        return '<option value="' + engine.esc(g.id) + '"' + (mf.groupId === g.id ? " selected" : "") + ">" + engine.esc(g.name) + "</option>";
      }).join("");
      var kindBtns = [["all", "전체"], ["boss", "보스"], ["mob", "사냥터"], ["field", "필드보스"]].map(function (kp) {
        return '<button type="button" class="mb-target-chip' + (mf.kind === kp[0] ? " is-active" : "") + '" data-mb-action="set-matrix-kind" data-matrix-kind="' + kp[0] + '">' + kp[1] + "</button>";
      }).join("");
      body =
        '<div class="mb-bd-box">' +
          '<div class="mb-matrix-toolbar">' +
            '<input id="mbMatrixSearchInput" type="search" class="text-input mb-matrix-search" value="' + engine.esc(mf.q || "") + '" placeholder="보스·몬스터·별칭 검색 (예: 타이탄, 아일, 신어, 로카고스)" aria-label="전체 보스·몬스터 검색" />' +
            '<div class="mb-target-chips">' + kindBtns + "</div>" +
            '<select id="mbMatrixGroupSel" class="mb-select is-sm" aria-label="지역/던전 필터">' + mGrpOpts + "</select>" +
            '<select id="mbMatrixStatusSel" class="mb-select is-sm" aria-label="판정 상태 필터">' +
              '<option value="all"' + (mf.status === "all" ? " selected" : "") + ">전체 판정</option>" +
              '<option value="green"' + (mf.status === "green" ? " selected" : "") + ">여유</option>" +
              '<option value="yellow"' + (mf.status === "yellow" ? " selected" : "") + ">최소</option>" +
              '<option value="red"' + (mf.status === "red" ? " selected" : "") + ">미달</option>" +
              '<option value="neutral"' + (mf.status === "neutral" ? " selected" : "") + ">기믹 기준</option>" +
            "</select>" +
          "</div>" +
          '<div id="mbMatrixTableWrap">' + renderMatrixTableHtml(p, ev) + "</div>" +
        "</div>";
    }

    return (
      '<div class="mb-modal-backdrop open" data-mb-modal-close="breakdown">' +
        '<div class="mb-modal-dialog mb-breakdown-modal" role="dialog" aria-modal="true" aria-label="상세 공식 분해 및 전체 비교">' +
          '<div class="mb-modal-head">' +
            '<h3>상세 공식 분해 · 전 던전 컷 표</h3>' +
            '<button type="button" class="btn btn-sm" data-mb-action="close-breakdown" aria-label="닫기">닫기 ✕</button>' +
          "</div>" +
          '<div class="mb-modal-tabs">' +
            '<button type="button" class="mb-modal-tab' + (tab === "hit" ? " is-active" : "") + '" data-mb-bd-tab="hit">명중 · 크리 분해</button>' +
            '<button type="button" class="mb-modal-tab' + (tab === "damage" ? " is-active" : "") + '" data-mb-bd-tab="damage">계수 · 딜 · 1킬 분해</button>' +
            '<button type="button" class="mb-modal-tab' + (tab === "matrix" ? " is-active" : "") + '" data-mb-bd-tab="matrix">전 던전 컷 표</button>' +
          "</div>" +
          '<div class="mb-modal-body">' + body + "</div>" +
        "</div>" +
      "</div>"
    );
  }

  function renderSpecModalHudInner(ev, p) {
    var atkWarn = ev.buffLimits.warnings.length > 0;
    var actD = engine.getActiveDamageObj(ev, p);
    return (
      '<span>총 계수 <b>' + engine.fmtNum(ev.totals.totalCoeff) + "</b></span>" +
      '<span>주스탯(' + engine.esc(ev.typeCfg.primaryKey) + ') <b>' + engine.fmtNum(ev.totals.equipP) + "</b></span>" +
      '<span>명중 <b>' + engine.fmtNum(ev.totals.acc) + "</b></span>" +
      '<span>크리 <b>' + engine.fmtNum(ev.totals.crit) + "</b></span>" +
      '<span>예상딜 <b>' + engine.esc(ctx.view.fmtCompactDmg(actD.totalSkillDmg)) + "</b></span>" +
      '<span>공피 <b class="' + (atkWarn ? "is-neg" : "") + '">' + ev.buffLimits.atkGroup.raw.toFixed(0) + "%/" + engine.BUFF_CAPS.atkGroup + "%</b></span>"
    );
  }

  function renderSpecDiagTableHtml(p, ev) {
    var diagInfo = engine.buildSpecDiagMetrics(p, ev);
    return (
      (diagInfo.accDiff !== 0 ? '<div class="mb-spec-diag-action"><button type="button" class="btn btn-sm btn-soft" data-mb-action="apply-acc-diff" data-diff="' + diagInfo.accDiff + '">명중 오차(' + engine.fmtSigned(diagInfo.accDiff) + ') 기타 명중에 반영</button></div>' : "") +
      '<div class="mb-table-wrap"><table class="mb-table mb-diag-table"><thead><tr><th>항목</th><th>인게임 장착값</th><th>툴 합계</th><th>오차 (인게임-툴)</th><th>부위별 세부 합산 내역</th></tr></thead><tbody>' +
        diagInfo.metrics.map(function (dm) {
          var diff = dm.ingame > 0 ? (dm.ingame - dm.tool) : null;
          var diffTxt = diff === null ? '<span class="meta-hint">미입력</span>' : (diff === 0 ? '<span class="mb-pill is-ok">일치 (0)</span>' : '<strong class="' + (diff > 0 ? "is-pos" : "is-neg") + '">' + engine.fmtSigned(diff) + "</strong>");
          return "<tr><td><strong>" + dm.label + "</strong></td><td>" + (dm.ingame > 0 ? engine.fmtNum(dm.ingame) : "-") + "</td><td>" + engine.fmtNum(dm.tool) + "</td><td>" + diffTxt + '</td><td class="mb-diag-bd">' + engine.esc(dm.breakdown || "-") + "</td></tr>";
        }).join("") +
      "</tbody></table></div>"
    );
  }

  function renderSpecModal(p, ev) {
    if (!ctx.ui.specModal.open) return "";
    var tab = ctx.ui.specModal.tab || "pet_inner";
    var d = engine.getDmgData();
    var hd = engine.getHitData();
    var titles = Array.isArray(hd.titles) ? hd.titles : [];
    var passivesMeta = Array.isArray(d.passives) ? d.passives : [];
    var partyMeta = Array.isArray(d.partySynergies) ? d.partySynergies : [];
    var ut = ev.utility || { activeDopingCount: 0 };
    var ig = p.ingameCheck || { open: false, mr: 0, def: 0, acc: 0, eva: 0 };

    var bodyHtml = "";
    if (tab === "pet_inner") {
      var petPresetBtns = engine.PET_PRESETS.map(function (pp) {
        var act = (p.pet.presetId || "custom") === pp.id;
        return '<button type="button" class="btn btn-sm ' + (act ? "btn-primary" : "") + '" data-mb-action="apply-pet-preset" data-pet-preset="' + engine.esc(pp.id) + '">' + engine.esc(pp.label) + "</button>";
      }).join("");
      var petSkillsHtml = engine.PET_SKILLS.map(function (ps) {
        var on = Boolean(p.pet.skills && p.pet.skills[ps.key]);
        return (
          '<label class="mb-chip-toggle' + (on ? " active" : "") + '">' +
            '<input type="checkbox" data-mb-pet-skill="' + ps.key + '"' + (on ? " checked" : "") + " />" +
            "<strong>" + engine.esc(ps.label) + "</strong><span>" + engine.esc(ps.note) + "</span>" +
          "</label>"
        );
      }).join("");
      var titleOpts = titles.map(function (t) {
        return '<option value="' + engine.esc(t.id) + '"' + (t.id === p.inner.titleId ? " selected" : "") + ">" + engine.esc(t.name) + " (명중+" + (t.acc || 0) + "/크리+" + (t.crit || 0) + ")</option>";
      }).join("");
      bodyHtml =
        '<div class="mb-spec-sec">' +
          '<div class="mb-spec-sec-head"><strong>펫 프리셋 · 스킬 (8종) · 스탯</strong></div>' +
          '<div class="mb-pet-presets">' + petPresetBtns + "</div>" +
          '<div class="mb-spec-grid-4 mb-spec-chips">' + petSkillsHtml + "</div>" +
          '<div class="mb-spec-grid-5 mb-spec-inputs">' +
            '<label><span>펫 주스탯</span><input type="number" data-mb-pet="primaryStat" value="' + engine.esc(p.pet.primaryStat) + '" /></label>' +
            '<label><span>펫 명중</span><input type="number" data-mb-pet="acc" value="' + engine.esc(p.pet.acc) + '" /></label>' +
            '<label><span>펫 크리</span><input type="number" data-mb-pet="crit" value="' + engine.esc(p.pet.crit) + '" /></label>' +
            '<label><span>펫 피해량%</span><input type="number" step="0.5" data-mb-pet="dmgPct" value="' + engine.esc(p.pet.dmgPct) + '" /></label>' +
            '<label><span>펫 HP</span><input type="number" data-mb-pet="hp" value="' + engine.esc(p.pet.hp) + '" /></label>' +
          "</div>" +
        "</div>" +
        '<div class="mb-spec-sec">' +
          '<div class="mb-spec-sec-head"><strong>영구 내실 (렐릭 · 칭호 · 아바타 · 코어 · 발굴지)</strong></div>' +
          '<div class="mb-spec-grid-4 mb-spec-inputs">' +
            '<label><span>렐릭 명중</span><input type="number" data-mb-inner="relicAcc" value="' + engine.esc(p.inner.relicAcc) + '" /></label>' +
            '<label><span>렐릭 어빌 명중</span><input type="number" data-mb-inner="relicAbilAcc" value="' + engine.esc(p.inner.relicAbilAcc) + '" /></label>' +
            '<label><span>렐릭 DEX/AGI</span><input type="number" data-mb-inner="relicStat" value="' + engine.esc(p.inner.relicStat) + '" /></label>' +
            '<label><span>신조의 성물 DEX/AGI</span><input type="number" data-mb-inner="shinjoStat" value="' + engine.esc(p.inner.shinjoStat || 0) + '" /></label>' +
            '<label><span>크라운 DEX/AGI</span><input type="number" data-mb-inner="crownStat" value="' + engine.esc(p.inner.crownStat || 0) + '" /></label>' +
            '<label><span>내실 고정 계수(코어·렐릭·커프)</span><input type="number" min="0" step="10" data-mb-inner="innerCoeff" value="' + engine.esc(p.inner.innerCoeff || 0) + '" /></label>' +
            '<label><span>코어 합</span><input type="number" min="0" data-mb-inner="coreSum" value="' + engine.esc(p.inner.coreSum || 0) + '" /></label>' +
            '<label><span>코어 최종뎀%</span><input type="number" step="0.5" data-mb-inner="coreFinalPct" value="' + engine.esc(p.inner.coreFinalPct) + '" /></label>' +
            '<label><span>아바타 명중</span><input type="number" data-mb-inner="avatarAcc" value="' + engine.esc(p.inner.avatarAcc) + '" /></label>' +
            '<label><span>아바타 크리</span><input type="number" data-mb-inner="avatarCrit" value="' + engine.esc(p.inner.avatarCrit) + '" /></label>' +
            '<label><span>기타 명중</span><input type="number" data-mb-inner="extraAcc" value="' + engine.esc(p.inner.extraAcc) + '" /></label>' +
            '<label><span>기타 크리</span><input type="number" data-mb-inner="extraCrit" value="' + engine.esc(p.inner.extraCrit) + '" /></label>' +
            '<label class="is-span2"><span>칭호</span><select class="mb-select" data-mb-inner="titleId">' + titleOpts + "</select></label>" +
            '<label class="mb-chip-toggle is-span2' + (p.inner.excavation ? " active" : "") + '"><input type="checkbox" data-mb-inner-bool="excavation"' + (p.inner.excavation ? " checked" : "") + " /><strong>발굴지 비석(+140)</strong><span>명중·크리 각 +140</span></label>" +
          "</div>" +
        "</div>" +
        '<div class="mb-spec-sec">' +
          '<div class="mb-spec-sec-head"><strong>수동 보정 입력</strong><span class="meta-hint">도핑 모달 외 추가 보정치</span></div>' +
          '<div class="mb-spec-grid-4 mb-spec-inputs">' +
            '<label><span>DEX 버프%</span><input type="number" step="0.5" data-mb-sb="dexPct" value="' + engine.esc(p.statBuffs.dexPct) + '" /></label>' +
            '<label><span>DEX 고정</span><input type="number" data-mb-sb="dexFlat" value="' + engine.esc(p.statBuffs.dexFlat) + '" /></label>' +
            '<label><span>AGI 버프%</span><input type="number" step="0.5" data-mb-sb="agiPct" value="' + engine.esc(p.statBuffs.agiPct) + '" /></label>' +
            '<label><span>AGI 고정</span><input type="number" data-mb-sb="agiFlat" value="' + engine.esc(p.statBuffs.agiFlat) + '" /></label>' +
            '<label><span>주스탯 도핑</span><input type="number" data-mb-sb="primaryFlat" value="' + engine.esc(p.statBuffs.primaryFlat) + '" /></label>' +
            '<label><span>부스탯 도핑</span><input type="number" data-mb-sb="secondaryFlat" value="' + engine.esc(p.statBuffs.secondaryFlat) + '" /></label>' +
            '<label><span>추가 명중</span><input type="number" data-mb-sb="accFlat" value="' + engine.esc(p.statBuffs.accFlat) + '" /></label>' +
            '<label><span>추가 크리</span><input type="number" data-mb-sb="critFlat" value="' + engine.esc(p.statBuffs.critFlat) + '" /></label>' +
          "</div>" +
        "</div>";
    } else if (tab === "passive_cap") {
      var passivesHtml = passivesMeta.map(function (pm) {
        if (pm.kind === "toggle") {
          var on = Boolean(p.passives && p.passives[pm.id]);
          return (
            '<label class="mb-chip-toggle' + (on ? " active" : "") + '">' +
              '<input type="checkbox" data-mb-passive="' + engine.esc(pm.id) + '"' + (on ? " checked" : "") + " />" +
              "<strong>" + engine.esc(pm.name) + "</strong>" +
            "</label>"
          );
        }
        var maxLv = Number(pm.maxLv) || (Array.isArray(pm.values) ? pm.values.length - 1 : 10);
        var curLv = Number(p.passives && p.passives[pm.id]) || 0;
        return (
          '<label class="mb-inline-field"><span>' + engine.esc(pm.name) + '</span><input type="number" min="0" max="' + maxLv + '" data-mb-passive-num="' + engine.esc(pm.id) + '" value="' + curLv + '" /></label>'
        );
      }).join("");
      var partyHtml = partyMeta.map(function (sy) {
        var on = Boolean(p.party && p.party[sy.id]);
        return (
          '<label class="mb-chip-toggle' + (on ? " active" : "") + '">' +
            '<input type="checkbox" data-mb-party="' + engine.esc(sy.id) + '"' + (on ? " checked" : "") + " />" +
            "<strong>" + engine.esc(sy.name) + "</strong>" +
          "</label>"
        );
      }).join("");
      bodyHtml =
        '<div class="mb-spec-sec">' +
          '<div class="mb-spec-sec-head">' +
            '<strong>패시브 · 연마 · 룬 &amp; 파티 시너지</strong>' +
            '<button type="button" class="btn btn-sm btn-primary" data-mb-action="switch-spec-to-doping">도핑 선택 모달 열기 (' + ut.activeDopingCount + "개 활성) ↗</button>" +
          "</div>" +
          '<div class="mb-spec-grid-2">' +
            '<div class="mb-spec-subbox"><div class="mb-side-label">패시브 · 연마 · 룬</div><div class="mb-chip-wrap">' + passivesHtml + "</div></div>" +
            '<div class="mb-spec-subbox"><div class="mb-side-label">파티 시너지</div><div class="mb-chip-wrap">' + partyHtml + "</div></div>" +
          "</div>" +
        "</div>" +
        '<div class="mb-spec-sec">' +
          '<div class="mb-spec-sec-head"><strong>추가 배율% 직접 입력</strong></div>' +
          '<div class="mb-spec-grid-4 mb-spec-inputs">' +
            '<label><span>추가 공격피해%</span><input type="number" step="0.5" data-mb-extra="atk" value="' + engine.esc(p.extra.atk) + '" /></label>' +
            '<label><span>추가 계열%</span><input type="number" step="0.5" data-mb-extra="series" value="' + engine.esc(p.extra.series) + '" /></label>' +
            '<label><span>추가 추가뎀%</span><input type="number" step="0.5" data-mb-extra="add" value="' + engine.esc(p.extra.add) + '" /></label>' +
            '<label><span>추가 시에나%</span><input type="number" step="0.5" data-mb-extra="siena" value="' + engine.esc(p.extra.siena) + '" /></label>' +
            '<label><span>추가 크리티컬%</span><input type="number" step="0.5" data-mb-extra="crit" value="' + engine.esc(p.extra.crit) + '" /></label>' +
            '<label><span>추가 최종뎀%</span><input type="number" step="0.5" data-mb-extra="final" value="' + engine.esc(p.extra.final) + '" /></label>' +
            '<label><span>추가 받피증%</span><input type="number" step="0.5" data-mb-extra="taken" value="' + engine.esc(p.extra.taken) + '" /></label>' +
            '<label><span>추가 능감%(≤60)</span><input type="number" step="0.5" data-mb-extra="statRed" value="' + engine.esc(p.extra.statRed) + '" /></label>' +
          "</div>" +
        "</div>" +
        '<div class="mb-spec-sec">' +
          '<div class="mb-spec-sec-head"><strong>6대 버프 상한 모니터</strong></div>' +
          '<div id="mbSpecLimitMonitor">' + renderLimitMonitor(ev) + "</div>" +
        "</div>";
    } else {
      bodyHtml =
        '<div class="mb-spec-sec">' +
          '<div class="mb-spec-sec-head"><strong>인게임 장착 능력치 1:1 오차 진단</strong><span class="meta-hint">캐릭터 정보창(장착 능력치) 4개 숫자를 넣으면 부위별 합산 오차를 즉시 대조합니다.</span></div>' +
          '<div class="mb-spec-grid-4 mb-spec-inputs">' +
            '<label><span>인게임 마방(장착)</span><input type="number" min="0" data-mb-diag="mr" value="' + engine.esc(ig.mr || 0) + '" placeholder="예: 1568" /></label>' +
            '<label><span>인게임 물방(장착)</span><input type="number" min="0" data-mb-diag="def" value="' + engine.esc(ig.def || 0) + '" placeholder="예: 701" /></label>' +
            '<label><span>인게임 명중 보정</span><input type="number" min="0" data-mb-diag="acc" value="' + engine.esc(ig.acc || 0) + '" placeholder="예: 634" /></label>' +
            '<label><span>인게임 회피 보정</span><input type="number" min="0" data-mb-diag="eva" value="' + engine.esc(ig.eva || 0) + '" placeholder="예: 563" /></label>' +
          "</div>" +
          '<div id="mbSpecDiagTable">' + renderSpecDiagTableHtml(p, ev) + "</div>" +
        "</div>";
    }

    return (
      '<div class="mb-modal-backdrop open mb-spec-modal-backdrop" data-mb-modal-close="spec">' +
        '<div class="mb-modal-dialog mb-spec-modal" id="mbSpecModal" role="dialog" aria-modal="true" aria-label="내실 · 패시브 · 오차 진단">' +
          '<div class="mb-modal-head">' +
            '<h3>내실 · 패시브 · 오차 진단</h3>' +
            '<button type="button" class="btn btn-sm" data-mb-action="close-spec-modal" aria-label="닫기">닫기 ✕</button>' +
          "</div>" +
          '<div class="mb-doping-livebar mb-spec-modal-hud" id="mbSpecModalHud">' + renderSpecModalHudInner(ev, p) + "</div>" +
          '<div class="mb-modal-tabs">' +
            '<button type="button" class="mb-modal-tab' + (tab === "pet_inner" ? " is-active" : "") + '" data-mb-spec-tab="pet_inner">펫 · 영구 내실</button>' +
            '<button type="button" class="mb-modal-tab' + (tab === "passive_cap" ? " is-active" : "") + '" data-mb-spec-tab="passive_cap">패시브 · 시너지 · 6대 한도</button>' +
            '<button type="button" class="mb-modal-tab' + (tab === "diff_diag" ? " is-active" : "") + '" data-mb-spec-tab="diff_diag">인게임 능력치 오차 진단</button>' +
          "</div>" +
          '<div class="mb-modal-body" id="mbSpecModalBody">' + bodyHtml + "</div>" +
        "</div>" +
      "</div>"
    );
  }

  var OPTION_EFFECTS = {
    "명중": ["acc"],
    "크리": ["crit", "critDmgPct"],
    "딜·추피": ["critDmgPct", "finalPct", "bossAddPct", "addPct", "dmgPct", "defIgnPct", "atkSpeedPct"],
    "생존·피저": ["dmgResPct", "statusResPct", "def", "mr", "hp", "eva"],
    "스탯": ["allStats", "primaryStat", "stab", "hack", "matk", "mr", "def", "agi", "element", "speed"],
    "경치·레어": ["expPct", "rarePct"]
  };

  function renderChips(attr, label, choices, selected) {
    return '<div class="mb-picker-chips" role="group" aria-label="' + engine.esc(label) + '">' +
      choices.map(function (choice) {
        var value = typeof choice === "string" ? choice : choice[0];
        var text = typeof choice === "string" ? choice : choice[1];
        return '<button type="button" class="btn btn-sm" ' + attr + '="' + engine.esc(value) +
          '" aria-pressed="' + String(value === selected) + '">' + engine.esc(text) + "</button>";
      }).join("") + "</div>";
  }

  function renderPickerDialog(id, kind, title, body) {
    return '<div class="mb-picker-backdrop" data-mb-modal-close="' + kind + '">' +
      '<div class="mb-picker-dialog" id="' + id + '" role="dialog" aria-modal="true" aria-labelledby="' + id + 'Title">' +
        '<div class="mb-modal-head"><h3 id="' + id + 'Title">' + engine.esc(title) + '</h3>' +
          '<button type="button" class="btn btn-sm" data-mb-modal-close="' + kind + '">닫기 ✕</button></div>' +
        '<div class="mb-picker-body">' + body + '</div>' +
      '</div></div>';
  }

  function renderPresetTryOnModal(p) {
    var picker = ctx.ui.presetTryOnModal;
    if (!picker.open) return "";
    return renderPickerDialog("mbPresetTryOnModal", "preset-tryon", "세트 일괄 대보기",
      '<p class="meta-hint">' + engine.esc(p.character) + " · " + engine.esc(p.calcType) + "</p>" +
      renderChips("data-mb-pt-tier", "티어", ["어비스", "이클립스", "세크리드"], picker.tier) +
      renderChips("data-mb-pt-scope", "범위", [["five", "5셋 (투구·머리·몸·손·다리)"], ["full", "8부위 풀셋 (무기·갑옷·손목 포함)"]], picker.includeCore ? "full" : "five") +
      renderChips("data-mb-pt-ench", "작 기준", [["none", "노작 (순정)"], ["primary_max", "주스탯 한계작"], ["full_max", "풀 한계작"]], picker.enchantMode) +
      '<label class="mb-picker-keep"><input type="checkbox" data-mb-pt-keep' + (picker.keepExt ? " checked" : "") + '> 현재 어빌·부옵 유지</label>' +
      '<button type="button" class="btn btn-primary" data-mb-action="apply-preset-tryon">TO-BE에 일괄 대보기</button>');
  }

  function getExtPickerChoices(drawerEditPreset) {
    var picker = ctx.ui.extPickerModal;
    var query = picker.q.trim().toLowerCase();
    if (picker.kind === "ability") {
      var slot = drawerEditPreset.slots[picker.slot];
      var other = slot && slot.abilities && slot.abilities[picker.index === 0 ? 1 : 0];
      return ctx.abilities.filter(function (ab) {
        return engine.isAbilityAllowedForSlot(ab, picker.slot) && (!other || ab.id !== other.id) &&
          (picker.group === "전체" || ab.group === picker.group) &&
          (ab.name + " " + ab.group).toLowerCase().indexOf(query) >= 0;
      });
    }
    var stats = OPTION_EFFECTS[picker.effect];
    return engine.getOptionsForSlot(picker.slot).filter(function (op) {
      return (picker.grade === "전체" || op.grade === picker.grade) &&
        (op.text + " " + op.grade).toLowerCase().indexOf(query) >= 0 &&
        (!stats || engine.parseOptionMeta(op).stats.some(function (stat) { return stats.indexOf(stat) >= 0; }));
    });
  }

  function renderExtPickerList(drawerEditPreset) {
    var isAbility = ctx.ui.extPickerModal.kind === "ability";
    var choices = getExtPickerChoices(drawerEditPreset);
    if (!choices.length) return '<p class="muted-note">조건에 맞는 항목이 없습니다.</p>';
    return choices.map(function (entry) {
      return '<button type="button" class="mb-picker-result" data-mb-action="pick-ext-item" data-picker-id="' +
        engine.esc(entry.id) + '"><strong>' + engine.esc(isAbility ? entry.name : entry.text) + '</strong><span>' +
        engine.esc(isAbility ? entry.group : entry.grade) + "</span></button>";
    }).join("");
  }

  function renderExtPickerModal(p, drawerEditPreset) {
    var picker = ctx.ui.extPickerModal;
    if (!picker.open) return "";
    var label = picker.kind === "ability" ? "어빌리티" : "부가옵션";
    var filters = picker.kind === "ability"
      ? renderChips("data-mb-ext-group", "그룹", engine.getAbilityGroups(), picker.group)
      : renderChips("data-mb-ext-grade", "등급", ["전체", "Special", "Rare", "Valuable", "Normal"], picker.grade) +
        renderChips("data-mb-ext-effect", "효과", ["전체"].concat(Object.keys(OPTION_EFFECTS)), picker.effect);
    return renderPickerDialog("mbExtPickerModal", "ext-picker", picker.slot + " · " + label + " " + (picker.index + 1) + " 선택",
      '<input type="search" class="mb-select" id="mbExtPickerSearch" aria-label="' + engine.esc(label) + ' 검색" placeholder="' +
        engine.esc(label) + ' 검색" value="' + engine.esc(picker.q) + '">' +
      filters + '<div id="mbExtPickerList" class="mb-picker-list">' + renderExtPickerList(drawerEditPreset || p) + "</div>");
  }

  function renderExtPickerControl(kind, slot, index, name, emptyLabel, valueHtml) {
    var attrs = ' data-picker-kind="' + engine.esc(kind) + '" data-slot="' + engine.esc(slot) + '" data-idx="' + engine.esc(index) + '"';
    return '<span class="mb-ext-name">' + engine.esc(name || emptyLabel) + '</span>' + (valueHtml || "") +
      '<button type="button" class="btn btn-sm" data-mb-action="open-ext-picker"' + attrs + '>' + (name ? "변경" : "선택") + '</button>' +
      (name ? '<button type="button" class="btn btn-sm" data-mb-action="clear-slot-ext"' + attrs +
        ' aria-label="' + engine.esc(emptyLabel.replace(" 없음", " 해제")) + '">×</button>' : "");
  }

  ctx.modals = {
    renderPresetTryOnModal: renderPresetTryOnModal,
    renderExtPickerModal: renderExtPickerModal,
    renderExtPickerList: renderExtPickerList,
    getExtPickerChoices: getExtPickerChoices,
    renderExtPickerControl: renderExtPickerControl,
    renderLimitBanner: renderLimitBanner,
    renderLimitMonitor: renderLimitMonitor,
    renderDopingModal: renderDopingModal,
    renderMatrixTableHtml: renderMatrixTableHtml,
    renderGroundHitTable: renderGroundHitTable,
    customHpResult: customHpResult,
    renderBreakdownModal: renderBreakdownModal,
    renderSpecModalHudInner: renderSpecModalHudInner,
    renderSpecDiagTableHtml: renderSpecDiagTableHtml,
    renderSpecModal: renderSpecModal
  };
})(window);
