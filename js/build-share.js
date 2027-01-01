/* Phase 4: Static build sharing, preview, and Canvas export. */
(function (global) {
  "use strict";

  var MAX_CODE = 8192;
  var MAX_STAT = 1000000000;
  var ANONYMOUS = "익명 모험가";
  var TYPES = { STAB: "찌르기", HACK: "베기", PHYSICAL_HYBRID: "물리 복합", MBLADE: "마검", MATK: "마공", MR: "마방" };
  var SLOT_NUMBERS = ["baseP", "enchP", "baseS", "enchS", "baseAcc", "baseCrit", "baseDef", "baseMr", "baseEva", "sienaPct"];
  var INNER_NUMBERS = ["relicAcc", "relicAbilAcc", "relicStat", "shinjoStat", "crownStat", "avatarAcc", "avatarCrit",
    "innerCoeff", "coreSum", "coreFinalPct", "extraAcc", "extraCrit"];
  var dialog;

  function engine() { return global.TWBuildCtx.engine; }
  function esc(value) { return engine().esc(value); }
  function invalid() { throw new Error("공유 코드가 손상되었거나 올바른 세팅 형식이 아닙니다."); }
  function range(value, min, max) { return typeof value === "number" && isFinite(value) && value >= min && value <= max; }
  function stat(value) { return range(value, 0, MAX_STAT); }
  function tuple(value, length) { return Array.isArray(value) && value.length === length; }
  function id(value) {
    return typeof value === "string" && /^[a-zA-Z0-9가-힣_.:()-]{0,80}$/.test(value) &&
      ["__proto__", "prototype", "constructor", "toString", "valueOf", "hasOwnProperty"].indexOf(value) < 0;
  }

  function validate(s) {
    var state = global.TWState;
    if (s && typeof s.v === "number" && s.v !== 1) throw new Error("지원하지 않는 세팅 공유 버전입니다.");
    if (!s || s.v !== 1 || Object.keys(s).sort().join(",") !== "a,c,d,g,i,l,n,s,t,v,w" ||
        typeof s.a !== "boolean" || typeof s.n !== "string" || !s.n.trim() || s.n.length > 24 || /[\u0000-\u001f\u007f]/.test(s.n) ||
        (s.a && s.n !== ANONYMOUS) || s.c === "미지정" || state.TW_CHARACTERS.indexOf(s.c) < 0 ||
        typeof s.t !== "string" || !Object.prototype.hasOwnProperty.call(TYPES, s.t) ||
        !tuple(s.l, 3) || !range(s.l[0], 1, 310) || !range(s.l[1], 0, 100) || !range(s.l[2], 1, 100) ||
        !tuple(s.s, state.TW_BUILD_STATS.length) || !s.s.every(stat) ||
        !id(s.d) || (s.d && !engine().getMonsterById(s.d)) ||
        !tuple(s.w, 2) || !s.w.every(stat) ||
        !tuple(s.i, 3) || !id(s.i[0]) || typeof s.i[1] !== "boolean" ||
        !tuple(s.i[2], INNER_NUMBERS.length) || !s.i[2].every(function (value, i) { return i >= 10 ? range(value, -MAX_STAT, MAX_STAT) : stat(value); }) ||
        !tuple(s.g, state.CALC_SLOTS.length) || !s.g.every(function (slot) {
          return tuple(slot, 8) && id(slot[0]) && range(slot[1], 0, 15) &&
            state.TW_ENCHANT_MODES.indexOf(slot[2]) >= 0 && typeof slot[3] === "boolean" && typeof slot[4] === "boolean" &&
            tuple(slot[5], SLOT_NUMBERS.length) && slot[5].every(stat) &&
            tuple(slot[6], 2) && slot[6].every(function (ab) {
              return tuple(ab, 3) && id(ab[0]) && range(ab[1], -1, 20) && stat(ab[2]);
            }) &&
            tuple(slot[7], 3) && slot[7].every(function (opt) { return tuple(opt, 2) && id(opt[0]) && stat(opt[1]); });
        })) invalid();
    if (global.TWCharRules && global.TWCharRules.resolveStyle(s.c, s.t) !== s.t) invalid();
    return s;
  }

  function values(record, keys) {
    return keys.map(function (key) { return record[key]; });
  }

  function assign(record, keys, entries) {
    keys.forEach(function (key, i) { record[key] = entries[i]; });
  }

  function snapshot(profile, preset, anonymous) {
    var state = global.TWState;
    var target = engine().resolveSelectedMonster(preset);
    var nickname = String(profile.name || "캐릭터").replace(/[\u0000-\u001f\u007f]/g, " ").trim().slice(0, 24);
    return {
      v: 1,
      a: Boolean(anonymous),
      n: anonymous ? ANONYMOUS : nickname || "캐릭터",
      c: preset.character,
      t: preset.calcType,
      l: [preset.level, preset.etaLevel, preset.runeLevel],
      s: values(preset.stats, state.TW_BUILD_STATS),
      g: state.CALC_SLOTS.map(function (key) {
        var slot = preset.slots[key];
        return [slot.itemId, slot.enhanceLevel, slot.enchantMode, slot.enabled, slot.polished, values(slot, SLOT_NUMBERS),
          slot.abilities.map(function (ab) { return [ab.id, ab.addIdx, ab.addVal]; }),
          slot.options.map(function (opt) { return [opt.id, opt.val]; })];
      }),
      i: [preset.inner.titleId, preset.inner.excavation, values(preset.inner, INNER_NUMBERS)],
      w: [preset.weaponAdd, preset.element],
      d: target ? target.id : ""
    };
  }

  function toPreset(s) {
    validate(s);
    var state = global.TWState;
    var preset = state.createDefaultBuildPreset("참고 · " + s.n, s.c, s.t);
    assign(preset, ["level", "etaLevel", "runeLevel"], s.l);
    assign(preset, ["weaponAdd", "element"], s.w);
    assign(preset.stats, state.TW_BUILD_STATS, s.s);
    assign(preset.inner, ["titleId", "excavation"], s.i);
    assign(preset.inner, INNER_NUMBERS, s.i[2]);
    state.CALC_SLOTS.forEach(function (key, i) {
      var slot = preset.slots[key];
      var gear = s.g[i];
      assign(slot, ["itemId", "enhanceLevel", "enchantMode", "enabled", "polished"], gear);
      assign(slot, SLOT_NUMBERS, gear[5]);
      slot.abilities = gear[6].map(function (ab) { return { id: ab[0], addIdx: ab[1], addVal: ab[2] }; });
      slot.options = gear[7].map(function (opt) { return { id: opt[0], val: opt[1] }; });
      slot.optionId = slot.options[0].id;
      slot.optionVal = slot.options[0].val;
    });
    var target = engine().getMonsterById(s.d);
    if (target) {
      preset.targetMonsterId = target.id;
      preset.hudMode = target.entityType === "mob" ? "hunting" : "boss";
      preset.bossId = target.calcDamageBossId || preset.bossId;
      preset.groundId = target.hitGroundId || "";
      preset.onekillGroundId = target.onekillGroundId || preset.onekillGroundId;
    }
    return preset;
  }

  // CRC-32 detects paste errors. Anyone can create or edit a share code.
  function checksum(bytes) {
    var crc = -1;
    for (var i = 0; i < bytes.length; i++) {
      crc ^= bytes.charCodeAt(i);
      for (var j = 0; j < 8; j++) crc = (crc >>> 1) ^ ((crc & 1) ? 0xedb88320 : 0);
    }
    return ((crc ^ -1) >>> 0).toString(36);
  }

  function base64url(bytes) {
    return global.btoa(bytes).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  }

  function encode(s) {
    validate(s);
    var bytes = encodeURIComponent(JSON.stringify(s)).replace(/%([0-9A-F]{2})/g, function (_, hex) {
      return String.fromCharCode(parseInt(hex, 16));
    });
    var code = base64url(bytes) + "." + checksum(bytes);
    if (code.length > MAX_CODE) throw new Error("세팅이 공유 코드 최대 길이를 초과했습니다.");
    return code;
  }

  function decode(input) {
    if (typeof input !== "string" || input.length > MAX_CODE + 2048) invalid();
    var code = input.trim().replace(/^(?:#share=|(?:https?:\/\/|file:\/\/)[^#]*#share=)/i, "");
    if (code.length > MAX_CODE) throw new Error("공유 코드 최대 길이를 초과했습니다.");
    var parts = /^([A-Za-z0-9_-]+)\.([0-9a-z]{1,7})$/.exec(code);
    if (!parts || parts[1].length % 4 === 1) invalid();
    var parsed;
    try {
      var bytes = global.atob(parts[1].replace(/-/g, "+").replace(/_/g, "/"));
      if (base64url(bytes) !== parts[1] || checksum(bytes) !== parts[2]) invalid();
      var escaped = bytes.replace(/[\s\S]/g, function (char) { return "%" + ("0" + char.charCodeAt(0).toString(16)).slice(-2); });
      parsed = JSON.parse(decodeURIComponent(escaped));
    } catch (_) { invalid(); }
    return validate(parsed);
  }

  function copyToPreset(s, key) {
    if (key !== "2" && key !== "3") return false;
    return global.TWState.saveReferencePreset(key, toPreset(s));
  }

  function summary(s, preset, budget) {
    var calc = engine();
    var evaluated = calc.evaluateBuild(calc.clone(preset));
    var target = calc.resolveSelectedMonster(preset);
    var entry = calc.evaluateMonsterChecks(evaluated, preset, target).entry.eligibility;
    var lines = [
      "[" + s.n + " · " + s.c + " " + TYPES[s.t] + " 스펙 상담]",
      "레벨 " + s.l[0] + " · 에타 " + s.l[1] + " · 룬 " + s.l[2],
      "명중 " + calc.fmtNum(evaluated.totals.acc) + " · 크리 " + calc.fmtNum(evaluated.totals.crit) + " · 총 계수 " + calc.fmtNum(evaluated.totals.totalCoeff),
      "목표 던전 · " + (target ? target.name : "미지정"),
      "입장 판정 · " + entry.badge
    ];
    if (budget !== "" && budget != null && range(Number(budget), 0, 1000000)) lines.push("예산 · " + Number(budget) + "억 시드");
    lines.push("현재 장비");
    return lines.concat(global.TWState.CALC_SLOTS.map(function (key, i) {
      var slot = s.g[i];
      var item = calc.getItemById(slot[0]);
      return key + " · " + (!slot[4] ? "비활성" : (!slot[0] ? "미장착" :
        (item ? item.name : slot[0]) + (slot[1] ? " +" + slot[1] + "강" : "")));
    }));
  }

  function consultationText(profile, preset, anonymous, budget) {
    return summary(snapshot(profile, preset, anonymous), preset, budget).join("\n");
  }

  function drawCard(lines, dark) {
    var canvas = global.document.createElement("canvas");
    canvas.width = 1000;
    canvas.height = 155 + lines.length * 39;
    var ctx = canvas.getContext("2d");
    ctx.fillStyle = dark ? "#111827" : "#e9f0f8";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = dark ? "#1e293b" : "#ffffff";
    ctx.fillRect(25, 25, 950, canvas.height - 50);
    ctx.fillStyle = dark ? "#a9d2ff" : "#145da0";
    ctx.fillRect(25, 25, 950, 8);
    ctx.font = "bold 22px sans-serif";
    ctx.fillText("TALESWEAVER · 세팅 요약", 60, 85);
    lines.forEach(function (line, index) {
      ctx.fillStyle = dark ? "#f1f5f9" : "#172439";
      ctx.font = index === 0 ? "bold 32px sans-serif" : "24px sans-serif";
      ctx.fillText(line, 60, 136 + index * 39, 880);
    });
    return canvas;
  }

  function downloadPng(s, preset, budget, dark) {
    var card = drawCard(summary(s, preset, budget), dark);
    var link = global.document.createElement("a");
    link.download = "tw-build-card.png";
    link.href = card.toDataURL("image/png");
    global.document.body.appendChild(link);
    link.click();
    global.document.body.removeChild(link);
  }

  function copyText(value, field, report) {
    function fallback() {
      field.focus();
      field.select();
      var copied = false;
      try { copied = global.document.execCommand("copy"); } catch (_) {}
      report(copied ? "복사했습니다." : "선택된 텍스트를 직접 복사해 주세요.");
    }
    try {
      if (global.navigator.clipboard && global.navigator.clipboard.writeText) {
        global.navigator.clipboard.writeText(value).then(function () { report("복사했습니다."); }, fallback);
      } else fallback();
    } catch (_) { fallback(); }
  }

  function open(importInput) {
    if (dialog && dialog.open) dialog.close();
    var d = global.document.createElement("dialog");
    dialog = d;
    var profile = global.TWState.getActiveProfile();
    var preset = engine().clone(profile.build.presets[String(profile.build.activePreset)]);
    d.className = "tw-phase4-dialog";
    d.setAttribute("aria-labelledby", "tw-share-title");
    d.innerHTML = '<div class="tw-phase4-heading"><h2 id="tw-share-title">세팅 공유 · 불러오기</h2>' +
      '<button type="button" class="btn btn-sm" data-share-action="close">닫기</button></div>' +
      '<div class="tw-phase4-fields"><label><input type="checkbox" name="anonymous"> 캐릭터명 익명 처리</label>' +
      '<label>예산 (억 시드, 선택)<input type="number" name="budget" min="0" max="1000000" step="any"></label>' +
      '<label>PNG 테마<select name="theme"><option value="dark">다크</option><option value="light">라이트</option></select></label></div>' +
      '<div class="tw-phase4-actions"><button type="button" class="btn" data-share-action="text">상담 텍스트 복사</button>' +
      '<button type="button" class="btn" data-share-action="png">PNG 저장</button>' +
      '<button type="button" class="btn" data-share-action="link">공유 링크 복사</button>' +
      '<button type="button" class="btn" data-share-action="code">공유 코드 복사</button></div>' +
      '<textarea name="output" aria-label="공유 결과" rows="4" readonly hidden></textarea>' +
      '<label>공유 코드 또는 링크<textarea name="import" rows="2" maxlength="10240" spellcheck="false"></textarea></label>' +
      '<button type="button" class="btn btn-primary" data-share-action="preview">불러오기 미리보기</button>' +
      '<p role="status" data-share-status></p><div data-share-preview></div>';
    var query = function (selector) { return d.querySelector(selector); };
    var status = query("[data-share-status]");
    var output = query('[name="output"]');
    var input = query('[name="import"]');
    var preview = query("[data-share-preview]");
    var imported = null;
    query('[name="theme"]').value = global.TWState.getTheme();

    function showPreview() {
      imported = null;
      preview.innerHTML = "";
      imported = decode(input.value);
      var lines = summary(imported, toPreset(imported), "");
      preview.innerHTML = '<section class="tw-phase4-card"><h3>' + esc(lines[0]) + '</h3>' +
        '<p class="tw-phase4-summary">' + esc(lines.slice(1).join("\n")) + '</p>' +
        '<p>공유 스냅샷 기준의 재계산입니다. 입장 판정에는 내 선행 퀘스트 진행도가 반영됩니다.</p>' +
        '<div class="tw-phase4-actions"><button type="button" class="btn btn-primary" data-share-action="compare">내 세팅과 비교</button>' +
        '<label>저장 위치<select name="destination"><option value="">선택</option><option value="2">P2</option><option value="3">P3</option></select></label>' +
        '<button type="button" class="btn" data-share-action="save">참고 세팅으로 P2/P3에 복사</button></div></section>';
      status.textContent = "";
    }
    function report(message) { status.textContent = message; }

    d.addEventListener("input", function (event) {
      if (event.target === input) {
        imported = null;
        preview.innerHTML = "";
      } else if (event.target.name === "anonymous" || event.target.name === "budget") {
        output.value = "";
        output.hidden = true;
        report("");
      }
    });
    d.addEventListener("click", function (event) {
      var button = event.target.closest("[data-share-action]");
      if (!button) return;
      var action = button.getAttribute("data-share-action");
      try {
        if (global.TWState.getActiveProfile() !== profile && action !== "close") {
          report("캐릭터가 바뀌었습니다. 공유 창을 다시 열어 주세요.");
          return;
        }
        if (action === "close") d.close();
        else if (action === "preview") showPreview();
        else if (action === "compare" && imported) {
          d.close();
          if (global.TWApp) global.TWApp.switchTab("build");
          global.TWBuild.showSharedComparison(toPreset(imported));
        } else if (action === "save" && imported) {
          if (copyToPreset(imported, query('[name="destination"]').value)) {
            global.TWBuild.render();
            report("선택한 프리셋에 참고 세팅을 저장했습니다.");
          } else report("저장할 P2 또는 P3를 선택해 주세요.");
        } else if (["text", "png", "link", "code"].indexOf(action) >= 0) {
          var s = snapshot(profile, preset, query('[name="anonymous"]').checked);
          var budget = query('[name="budget"]').value;
          if (action === "png") {
            downloadPng(s, preset, budget, query('[name="theme"]').value === "dark");
            report("PNG 저장을 시작했습니다.");
          } else {
            var value = action === "text" ? summary(s, preset, budget).join("\n") : encode(s);
            if (action === "link") value = global.location.href.split("#")[0] + "#share=" + value;
            output.value = value;
            output.hidden = false;
            copyText(value, output, report);
          }
        }
      } catch (error) { report(error instanceof Error ? error.message : "공유 작업을 완료할 수 없습니다."); }
    });
    d.addEventListener("close", function () {
      if (d.parentNode) d.parentNode.removeChild(d);
      if (dialog === d) dialog = null;
    });
    global.document.body.appendChild(d);
    d.showModal();
    if (importInput) {
      try {
        if (importInput.length > MAX_CODE + 7) invalid();
        input.value = importInput;
        showPreview();
      } catch (error) { report(error.message); }
    }
  }

  function init() {
    function readHash() {
      var hash = global.location.hash;
      if (hash.indexOf("#share=") === 0) open(hash);
    }
    global.addEventListener("hashchange", readHash);
    readHash();
  }

  global.TWBuildShare = {
    init: init, open: open, snapshot: snapshot, encode: encode, decode: decode, toPreset: toPreset,
    consultationText: consultationText, drawCard: drawCard, copyToPreset: copyToPreset
  };
})(window);
