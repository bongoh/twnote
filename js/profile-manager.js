/* TalesWeaver DB - Character Roster & Quick Spec Profile Manager (Option 2)
 * Build-free plain global script (window.TWProfileManager) compatible with file:// and static hosting.
 */
(function (global) {
  "use strict";

  var CALC_TYPES = [
    { id: "STAB", label: "찌르기 (STAB)" },
    { id: "HACK", label: "베기 (HACK)" },
    { id: "PHYSICAL_HYBRID", label: "물리 복합 (S/H)" },
    { id: "MBLADE", label: "마법 베기 (H/I)" },
    { id: "MATK", label: "마법 공격 (INT)" },
    { id: "MR", label: "마법 방어 (MR)" }
  ];

  var CALC_TYPE_SHORT = {
    STAB: "찌르기",
    HACK: "베기",
    PHYSICAL_HYBRID: "물리복합",
    MBLADE: "마검",
    MATK: "마공",
    MR: "마방"
  };

  function autoSyncElementForSpec(job, specId, calcType) {
    if (!job || job === "미지정" || !global.TWCharRules || !global.TWCharRules.getDefaultElement) return "";
    var defEl = global.TWCharRules.getDefaultElement(job, specId, calcType);
    if (!defEl) return "";
    _state.draft.element = defEl;
    var elSel = $("pmElementSelect");
    if (elSel) elSel.value = defEl;
    return defEl;
  }

  function getSpecListForJob(job) {
    if (job && job !== "미지정" && global.TWCharRules && typeof global.TWCharRules.getSpecsForJob === "function") {
      return global.TWCharRules.getSpecsForJob(job);
    }
    return CALC_TYPES.map(function (c) {
      return { id: c.id, label: c.label, shortLabel: CALC_TYPE_SHORT[c.id] || c.label, calcType: c.id };
    });
  }

  function resolveDraftSpec(job, specId, calcType) {
    var list = getSpecListForJob(job);
    for (var i = 0; i < list.length; i++) {
      if (specId && list[i].id === specId) return list[i];
    }
    for (var j = 0; j < list.length; j++) {
      if (calcType && list[j].calcType === calcType) return list[j];
    }
    return list[0];
  }

  function renderCalcTypeOptions(job, selectedSpecId, fallbackCalcType) {
    var list = getSpecListForJob(job);
    var sp = resolveDraftSpec(job, selectedSpecId, fallbackCalcType);
    var activeId = sp ? sp.id : "";
    return list.map(function (c) {
      return '<option value="' + esc(c.id) + '"' + (activeId === c.id ? " selected" : "") + ">" + esc(c.label) + "</option>";
    }).join("");
  }

  var CUTLINE_PRESETS = [
    { label: "신조", acc: 1350, crit: 2400 },
    { label: "이클", acc: 1650, crit: 3150 },
    { label: "아페", acc: 2150, crit: 4000 },
    { label: "토벌", acc: 2450, crit: 4500 }
  ];

  var _cbs = {
    getQuestsDb: function () { return []; },
    onMutated: function () {},
    onOpenBuild: function () {},
    onToast: function () {},
    downloadJsonFile: null
  };

  var _state = {
    roleFilter: "all",
    editingId: "",       // "" = new character mode, profile.id = edit mode
    draft: null,
    calcTypeManual: false,
    clearIncompatible: true,
    focusQuickSpec: false
  };

  var _bound = false;

  function $(id) {
    return document.getElementById(id);
  }

  function esc(str) {
    if (global.TWGraph && global.TWGraph.escapeHtml) return global.TWGraph.escapeHtml(str);
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function fmtNum(n) {
    var v = Number(n);
    return Number.isFinite(v) ? Math.round(v).toLocaleString("ko-KR") : "0";
  }

  function getRoles() {
    return (global.TWState && global.TWState.TW_PROFILE_ROLES) || [
      { id: "main", label: "본캐" },
      { id: "sub", label: "주력 부캐" },
      { id: "explore", label: "탐험 · 숙제" },
      { id: "burning", label: "버닝 · 육성" }
    ];
  }

  function getGearTiers() {
    return (global.TWState && global.TWState.TW_GEAR_TIERS) || [{ id: "", label: "미지정" }];
  }

  function getElements() {
    return (global.TWState && global.TWState.TW_PROFILE_ELEMENTS) || ["", "화", "수", "풍", "지", "뇌", "백", "흑", "무"];
  }

  function getRoleLabel(roleId) {
    var roles = getRoles();
    for (var i = 0; i < roles.length; i++) {
      if (roles[i].id === roleId) return roles[i].label;
    }
    return "부캐";
  }

  function getGearTierLabel(tierId) {
    if (!tierId) return "";
    var tiers = getGearTiers();
    for (var i = 0; i < tiers.length; i++) {
      if (tiers[i].id === tierId) return tiers[i].label;
    }
    return "";
  }

  function getCalcTypeLabel(calcTypeId, shortMode) {
    if (shortMode) return CALC_TYPE_SHORT[calcTypeId] || "찌르기";
    for (var i = 0; i < CALC_TYPES.length; i++) {
      if (CALC_TYPES[i].id === calcTypeId) return CALC_TYPES[i].label;
    }
    return CALC_TYPES[0].label;
  }

  function getActiveBuildPreset(profile) {
    if (!profile || !profile.build || !profile.build.presets) return null;
    return profile.build.presets[String(profile.build.activePreset || 1)] || null;
  }

  function parseEtaLevel(v, fallback) {
    if (v === "" || v === null || v === undefined) return fallback;
    var n = Number(v);
    return Number.isFinite(n) ? Math.min(100, Math.max(0, Math.round(n))) : fallback;
  }

  function getProfileSpec(profile) {
    if (global.TWRoutine && typeof global.TWRoutine.getActiveSpec === "function") {
      return global.TWRoutine.getActiveSpec(profile);
    }
    var preset = getActiveBuildPreset(profile);
    var level = preset ? (Number(preset.level) || 310) : 310;
    var etaLevel = preset ? parseEtaLevel(preset.etaLevel, 0) : 0;
    var runeLevel = preset ? (Number(preset.runeLevel) || 1) : 1;
    var qs = profile && profile.quickSpec ? profile.quickSpec : null;
    return {
      level: level,
      etaLevel: etaLevel,
      runeLevel: runeLevel,
      acc: qs && qs.useOverride ? (Number(qs.acc) || 0) : 0,
      crit: qs && qs.useOverride ? (Number(qs.crit) || 0) : 0,
      specSource: qs && qs.useOverride ? "빠른 입력" : "내 캐릭터",
      buildAcc: 0,
      buildCrit: 0
    };
  }

  function computeRoutineProgress(profile) {
    var db = _cbs.getQuestsDb ? (_cbs.getQuestsDb() || []) : [];
    var dTotal = 0, dDone = 0, wTotal = 0, wDone = 0;
    for (var i = 0; i < db.length; i++) {
      var q = db[i];
      if (!q) continue;
      if (q.cycleType === "daily") {
        dTotal++;
        if (profile.dailyDoneIds && profile.dailyDoneIds.indexOf(q.id) >= 0) dDone++;
      } else if (q.cycleType === "weekly") {
        wTotal++;
        if (profile.weeklyDoneIds && profile.weeklyDoneIds.indexOf(q.id) >= 0) wDone++;
      }
    }
    var permDone = Array.isArray(profile.completedIds) ? profile.completedIds.length : 0;
    return {
      permDone: permDone,
      dailyDone: dDone,
      dailyTotal: dTotal,
      dailyPct: dTotal > 0 ? Math.round((dDone / dTotal) * 100) : 0,
      weeklyDone: wDone,
      weeklyTotal: wTotal,
      weeklyPct: wTotal > 0 ? Math.round((wDone / wTotal) * 100) : 0
    };
  }

  function getProfileById(id) {
    if (!id || !global.TWState) return null;
    var list = global.TWState.getProfiles();
    for (var i = 0; i < list.length; i++) {
      if (list[i].id === id) return list[i];
    }
    return null;
  }

  function createDraftFromProfile(profile) {
    if (!profile) {
      return {
        name: "",
        job: "미지정",
        role: "sub",
        calcType: "STAB",
        buildSpec: "",
        element: "",
        gearTier: "",
        memo: "",
        level: 310,
        etaLevel: 0,
        runeLevel: 40,
        quickOverride: false,
        quickAcc: 0,
        quickCrit: 0
      };
    }
    var spec = getProfileSpec(profile);
    var qs = profile.quickSpec || {};
    var defCalc = global.TWState && global.TWState.getDefaultCalcTypeForJob
      ? global.TWState.getDefaultCalcTypeForJob(profile.job)
      : "STAB";
    var initSpec = resolveDraftSpec(profile.job || "미지정", profile.buildSpec, profile.attackStyle || profile.calcType || defCalc);
    return {
      name: profile.name || "",
      job: profile.job || "미지정",
      role: profile.role || (profile.id === "main" ? "main" : "sub"),
      calcType: initSpec ? initSpec.calcType : (profile.calcType || defCalc),
      buildSpec: (profile.job && profile.job !== "미지정" && initSpec) ? initSpec.id : "",
      element: profile.element || "",
      gearTier: profile.gearTier || "",
      memo: profile.memo || "",
      level: spec.level,
      etaLevel: spec.etaLevel,
      runeLevel: spec.runeLevel,
      quickOverride: Boolean(qs.useOverride),
      quickAcc: Number(qs.acc) || spec.buildAcc || 0,
      quickCrit: Number(qs.crit) || spec.buildCrit || 0
    };
  }

  function loadEditorFor(profileId) {
    if (!profileId || profileId === "__new__") {
      _state.editingId = "";
      _state.draft = createDraftFromProfile(null);
      _state.calcTypeManual = false;
      _state.clearIncompatible = true;
      return;
    }
    var prof = getProfileById(profileId) || (global.TWState ? global.TWState.getActiveProfile() : null);
    if (!prof) {
      _state.editingId = "";
      _state.draft = createDraftFromProfile(null);
      _state.calcTypeManual = false;
      return;
    }
    _state.editingId = prof.id;
    _state.draft = createDraftFromProfile(prof);
    _state.calcTypeManual = false;
    _state.clearIncompatible = true;
  }

  function renderHeaderSummary() {
    var sumEl = $("profileModalSummary");
    if (!sumEl || !global.TWState) return;
    var profiles = global.TWState.getProfiles();
    var maxLvCount = 0;
    for (var i = 0; i < profiles.length; i++) {
      var preset = getActiveBuildPreset(profiles[i]);
      if (preset && Number(preset.level) >= 310) maxLvCount++;
    }
    sumEl.textContent = "총 " + profiles.length + "캐릭 · 만렙(310) " + maxLvCount + "캐릭";
  }

  function renderRosterCardsHtml() {
    var profiles = global.TWState.getProfiles();
    var active = global.TWState.getActiveProfile();
    var canDelete = profiles.length > 1;
    var filtered = profiles.filter(function (p) {
      if (_state.roleFilter === "all") return true;
      return (p.role || "sub") === _state.roleFilter;
    });

    if (filtered.length === 0) {
      return '<div class="pm-empty">선택한 역할 필터에 해당하는 캐릭터가 없습니다.</div>';
    }

    return filtered.map(function (p) {
      var idxAll = profiles.indexOf(p);
      var isAct = active && p.id === active.id;
      var isEd = _state.editingId && p.id === _state.editingId;
      var role = p.role || (p.id === "main" ? "main" : "sub");
      var spec = getProfileSpec(p);
      var prog = computeRoutineProgress(p);
      var tierLabel = getGearTierLabel(p.gearTier);
      var calcShort = (global.TWCharRules && global.TWCharRules.getSpecShortLabel && p.job && p.job !== "미지정")
        ? global.TWCharRules.getSpecShortLabel(p.job, p.buildSpec, p.attackStyle || p.calcType)
        : getCalcTypeLabel(p.calcType, true);
      var jobText = p.job && p.job !== "미지정" ? (p.job + " · " + calcShort) : ("미지정 · " + calcShort);

      var cls = "pm-card";
      if (isAct) cls += " is-active";
      if (isEd) cls += " is-editing";
      if (p.pinned) cls += " is-pinned";

      return (
        '<div class="' + cls + '" data-pm-card="' + esc(p.id) + '">' +
          '<div class="pm-card-top">' +
            '<div class="pm-card-title-row">' +
              '<button type="button" class="pm-pin-btn' + (p.pinned ? " is-on" : "") + '" data-pm-action="pin" data-id="' + esc(p.id) + '" title="' + (p.pinned ? "상단 고정 해제" : "상단 고정") + '" aria-label="' + (p.pinned ? "상단 고정 해제" : "상단 고정") + '">' + (p.pinned ? "★" : "☆") + "</button>" +
              '<span class="pm-role-badge is-' + esc(role) + '">' + esc(getRoleLabel(role)) + "</span>" +
              '<strong class="pm-card-name">' + esc(p.name) + "</strong>" +
              '<span class="pm-job-meta">' + esc(jobText) + "</span>" +
              (p.element ? '<span class="pm-mini-chip is-el">' + esc(p.element) + "</span>" : "") +
              (tierLabel ? '<span class="pm-mini-chip is-tier">' + esc(tierLabel) + "</span>" : "") +
            "</div>" +
            '<div class="pm-card-badges">' +
              (isAct ? '<span class="version-pill">활성</span>' : "") +
              (isEd ? '<span class="pm-editing-pill">편집중</span>' : "") +
            "</div>" +
          "</div>" +

          '<div class="pm-spec-strip">' +
            "<span>Lv.<b>" + spec.level + "</b></span>" +
            "<span>에타 <b>" + (spec.etaLevel > 0 ? ("Lv." + spec.etaLevel) : "Lv.0 (미개방)") + "</b></span>" +
            "<span>룬 <b>" + spec.runeLevel + "</b></span>" +
            "<span>명중 <b>" + fmtNum(spec.acc) + "</b></span>" +
            "<span>크리 <b>" + fmtNum(spec.crit) + "</b></span>" +
            (spec.specSource === "빠른 입력" ? '<em class="pm-src-tag">빠른입력</em>' : "") +
          "</div>" +

          '<div class="pm-prog-strip">' +
            '<div class="pm-prog-item"><span>일일 ' + prog.dailyDone + "/" + prog.dailyTotal + '</span><div class="pm-prog-track"><div class="pm-prog-fill is-daily" style="width:' + prog.dailyPct + '%"></div></div></div>' +
            '<div class="pm-prog-item"><span>주간 ' + prog.weeklyDone + "/" + prog.weeklyTotal + '</span><div class="pm-prog-track"><div class="pm-prog-fill is-weekly" style="width:' + prog.weeklyPct + '%"></div></div></div>' +
            '<span class="pm-perm-count">1회성 ' + prog.permDone + "</span>" +
          "</div>" +

          (p.memo ? '<div class="pm-memo-line">' + esc(p.memo) + "</div>" : "") +

          '<div class="pm-card-actions">' +
            '<div class="pm-actions-left">' +
              (!isAct
                ? '<button type="button" class="btn btn-sm btn-soft" data-pm-action="switch" data-id="' + esc(p.id) + '">전환</button>'
                : "") +
              '<button type="button" class="btn btn-sm' + (isEd ? " btn-primary" : "") + '" data-pm-action="edit" data-id="' + esc(p.id) + '">수정</button>' +
            "</div>" +
            '<div class="pm-actions-right">' +
              '<button type="button" class="btn btn-sm pm-icon-btn" data-pm-action="move-up" data-id="' + esc(p.id) + '" title="위로 이동"' + (idxAll <= 0 ? " disabled" : "") + ">↑</button>" +
              '<button type="button" class="btn btn-sm pm-icon-btn" data-pm-action="move-down" data-id="' + esc(p.id) + '" title="아래로 이동"' + (idxAll >= profiles.length - 1 ? " disabled" : "") + ">↓</button>" +
              '<button type="button" class="btn btn-sm" data-pm-action="duplicate" data-id="' + esc(p.id) + '" title="세팅 복제">복제</button>' +
              '<button type="button" class="btn btn-sm" data-pm-action="export" data-id="' + esc(p.id) + '" title="개별 캐릭터 JSON 내보내기">JSON</button>' +
              (canDelete
                ? '<button type="button" class="btn btn-sm btn-danger" data-pm-action="delete" data-id="' + esc(p.id) + '">삭제</button>'
                : "") +
            "</div>" +
          "</div>" +
        "</div>"
      );
    }).join("");
  }

  function renderCompatWarnHtml() {
    if (!_state.editingId || !_state.draft) return "";
    var prof = getProfileById(_state.editingId);
    if (!prof) return "";
    var preset = getActiveBuildPreset(prof);
    if (!preset || !global.TWBuild || typeof global.TWBuild.getIncompatibleSlots !== "function") return "";
    var bad = global.TWBuild.getIncompatibleSlots(preset, _state.draft.job);
    if (!bad || bad.length === 0) return "";
    var itemsText = bad.map(function (b) {
      return esc(b.slot + ": " + b.itemName + (b.subType ? " (" + b.subType + ")" : ""));
    }).join(", ");
    return (
      '<div class="pm-compat-warn">' +
        '<div class="pm-compat-title">장착 장비 호환성 주의 (' + bad.length + "개)</div>" +
        '<div class="pm-compat-list">' + itemsText + "</div>" +
        '<label class="pm-compat-check">' +
          '<input type="checkbox" id="pmClearIncompatChk"' + (_state.clearIncompatible ? " checked" : "") + " />" +
          "<span>새 직업과 호환되지 않는 장착 장비 " + bad.length + "개 자동 해제 (어빌·부가옵션 유지)</span>" +
        "</label>" +
      "</div>"
    );
  }

  function renderEditorHtml() {
    var d = _state.draft || createDraftFromProfile(null);
    var isEdit = Boolean(_state.editingId);
    var editingProf = isEdit ? getProfileById(_state.editingId) : null;
    var refSpec = editingProf ? getProfileSpec(editingProf) : { buildAcc: 0, buildCrit: 0 };

    var chars = (global.TWState && global.TWState.TW_CHARACTERS) || ["미지정"];
    var jobOpts = chars.map(function (job) {
      return '<option value="' + esc(job) + '"' + (d.job === job ? " selected" : "") + ">" + esc(job) + "</option>";
    }).join("");

    var roleOpts = getRoles().map(function (r) {
      return '<option value="' + esc(r.id) + '"' + (d.role === r.id ? " selected" : "") + ">" + esc(r.label) + "</option>";
    }).join("");

    var calcOpts = renderCalcTypeOptions(d.job, d.buildSpec, d.calcType);

    var elOpts = getElements().map(function (el) {
      var label = el ? (el + "속성") : "미지정";
      return '<option value="' + esc(el) + '"' + (d.element === el ? " selected" : "") + ">" + esc(label) + "</option>";
    }).join("");

    var tierOpts = getGearTiers().map(function (t) {
      return '<option value="' + esc(t.id) + '"' + (d.gearTier === t.id ? " selected" : "") + ">" + esc(t.label) + "</option>";
    }).join("");

    var cutlineBtns = CUTLINE_PRESETS.map(function (cp) {
      return '<button type="button" class="pm-cut-chip" data-pm-cut-acc="' + cp.acc + '" data-pm-cut-crit="' + cp.crit + '">' + esc(fmtNum(cp.acc) + " / " + fmtNum(cp.crit) + " " + cp.label) + "</button>";
    }).join("");

    var headerTitle = isEdit && editingProf ? ("캐릭터 수정 · " + editingProf.name) : "새 캐릭터 추가";

    return (
      '<div class="pm-editor-head">' +
        '<h4>' + esc(headerTitle) + "</h4>" +
        (isEdit ? '<button type="button" class="btn btn-sm btn-soft" data-pm-action="new-mode">+ 새 캐릭터로</button>' : "") +
      "</div>" +
      '<form class="pm-form" id="pmForm">' +
        '<div class="pm-form-grid pm-grid-2">' +
          '<label class="pm-field"><span>이름</span><input type="text" id="pmNameInput" class="text-input" maxlength="24" required placeholder="예: 본캐, 탐험부캐1" value="' + esc(d.name) + '" /></label>' +
          '<label class="pm-field"><span>직업</span><select id="pmJobSelect" class="select-input">' + jobOpts + "</select></label>" +
        "</div>" +
        '<div class="pm-form-grid pm-grid-2">' +
          '<label class="pm-field"><span>역할 태그</span><select id="pmRoleSelect" class="select-input">' + roleOpts + "</select></label>" +
          '<label class="pm-field"><span>공격 계열</span><select id="pmCalcTypeSelect" class="select-input">' + calcOpts + "</select></label>" +
        "</div>" +
        '<div class="pm-form-grid pm-grid-2">' +
          '<label class="pm-field"><span>주속성</span><select id="pmElementSelect" class="select-input">' + elOpts + "</select></label>" +
          '<label class="pm-field"><span>장비 티어</span><select id="pmGearTierSelect" class="select-input">' + tierOpts + "</select></label>" +
        "</div>" +
        '<label class="pm-field"><span>한 줄 메모</span><input type="text" id="pmMemoInput" class="text-input" maxlength="120" placeholder="예: 아일단, 이클 코어 진행중 · 쩔 가능" value="' + esc(d.memo) + '" /></label>' +

        '<div id="pmCompatWarnSlot">' + renderCompatWarnHtml() + "</div>" +

        '<div class="pm-quick-spec-box">' +
          '<div class="pm-qs-head">' +
            '<strong>빠른 스펙 입력</strong>' +
            '<span>숙제 입장 컷 점등 · 가이드 마일스톤에 즉시 반영됩니다.</span>' +
          "</div>" +
          '<div class="pm-form-grid pm-grid-3">' +
            '<label class="pm-field"><span>레벨</span><input type="number" id="pmLevelInput" class="text-input" min="1" max="310" value="' + esc(String(d.level)) + '" /></label>' +
            '<label class="pm-field"><span>에타 Lv (0=미개방)</span><input type="number" id="pmEtaInput" class="text-input" min="0" max="100" value="' + esc(String(d.etaLevel)) + '" /></label>' +
            '<label class="pm-field"><span>룬 Lv</span><input type="number" id="pmRuneInput" class="text-input" min="1" max="100" value="' + esc(String(d.runeLevel)) + '" /></label>' +
          "</div>" +
          '<label class="pm-override-toggle">' +
            '<input type="checkbox" id="pmQuickOverrideChk"' + (d.quickOverride ? " checked" : "") + " />" +
            "<span>명중 · 크리티컬 빠른 직접 입력 사용</span>" +
            (isEdit ? '<em class="pm-build-ref">장비 계산값: 명중 ' + fmtNum(refSpec.buildAcc) + " · 크리 " + fmtNum(refSpec.buildCrit) + "</em>" : "") +
          "</label>" +
          '<div class="pm-override-fields' + (d.quickOverride ? "" : " is-disabled") + '">' +
            '<div class="pm-form-grid pm-grid-2">' +
              '<label class="pm-field"><span>명중</span><input type="number" id="pmQuickAccInput" class="text-input" min="0" max="9999" value="' + esc(String(d.quickAcc)) + '"' + (d.quickOverride ? "" : " disabled") + " /></label>" +
              '<label class="pm-field"><span>크리티컬</span><input type="number" id="pmQuickCritInput" class="text-input" min="0" max="9999" value="' + esc(String(d.quickCrit)) + '"' + (d.quickOverride ? "" : " disabled") + " /></label>" +
            "</div>" +
            '<div class="pm-cutline-chips">' +
              '<span class="pm-cut-label">컷라인 빠른 입력:</span>' +
              cutlineBtns +
            "</div>" +
          "</div>" +
        "</div>" +

        '<div class="pm-form-footer">' +
          '<button type="button" class="btn btn-sm btn-soft" data-pm-action="open-build">내 캐릭터 장비 세팅 →</button>' +
          '<div class="pm-form-submit-group">' +
            '<button type="button" class="btn btn-sm" data-pm-action="cancel-edit">' + (isEdit ? "닫기" : "취소") + "</button>" +
            '<button type="submit" class="btn btn-sm btn-primary">' + (isEdit ? "저장" : "캐릭터 추가") + "</button>" +
          "</div>" +
        "</div>" +
      "</form>"
    );
  }

  function render() {
    var body = $("profileModalBody");
    if (!body || !global.TWState) return;
    renderHeaderSummary();

    var profiles = global.TWState.getProfiles();
    var showFilters = profiles.length >= 2;
    var filterBarHtml = "";
    if (showFilters) {
      var roleTabs = [{ id: "all", label: "전체" }].concat(getRoles());
      filterBarHtml =
        '<div class="pm-role-filters">' +
          roleTabs.map(function (r) {
            return '<button type="button" class="pm-filter-chip' + (_state.roleFilter === r.id ? " active" : "") + '" data-pm-filter="' + esc(r.id) + '">' + esc(r.label) + "</button>";
          }).join("") +
        "</div>";
    }

    body.innerHTML =
      '<div class="pm-layout">' +
        '<div class="pm-roster-col">' +
          '<div class="pm-roster-toolbar">' +
            filterBarHtml +
            '<div class="pm-toolbar-actions">' +
              '<button type="button" class="btn btn-sm btn-primary" data-pm-action="new-mode">+ 새 캐릭터</button>' +
              '<label class="btn btn-sm pm-import-btn" title="개별 캐릭터 JSON 파일 불러오기">' +
                '캐릭터 불러오기' +
                '<input type="file" id="pmImportInput" accept=".json,application/json" hidden />' +
              "</label>" +
            "</div>" +
          "</div>" +
          '<div class="pm-card-list">' + renderRosterCardsHtml() + "</div>" +
        "</div>" +
        '<div class="pm-editor-col">' + renderEditorHtml() + "</div>" +
      "</div>";

    if (_state.focusQuickSpec) {
      _state.focusQuickSpec = false;
      var targetEl = $("pmQuickOverrideChk") || $("pmLevelInput");
      if (targetEl && typeof targetEl.scrollIntoView === "function") {
        targetEl.scrollIntoView({ behavior: "smooth", block: "center" });
      }
      var accIn = $("pmQuickAccInput");
      if (accIn && !accIn.disabled) accIn.focus();
      else if ($("pmLevelInput")) $("pmLevelInput").focus();
    }
  }

  function syncDraftFromDom() {
    if (!_state.draft) return;
    var nameEl = $("pmNameInput");
    if (nameEl) _state.draft.name = nameEl.value;
    var jobEl = $("pmJobSelect");
    if (jobEl) _state.draft.job = jobEl.value;
    var roleEl = $("pmRoleSelect");
    if (roleEl) _state.draft.role = roleEl.value;
    var ctEl = $("pmCalcTypeSelect");
    if (ctEl) {
      var pickedSp = resolveDraftSpec(_state.draft.job, ctEl.value, ctEl.value);
      _state.draft.buildSpec = (_state.draft.job && _state.draft.job !== "미지정" && pickedSp) ? pickedSp.id : "";
      _state.draft.calcType = pickedSp ? pickedSp.calcType : ctEl.value;
    }
    var elEl = $("pmElementSelect");
    if (elEl) _state.draft.element = elEl.value;
    var tierEl = $("pmGearTierSelect");
    if (tierEl) _state.draft.gearTier = tierEl.value;
    var memoEl = $("pmMemoInput");
    if (memoEl) _state.draft.memo = memoEl.value;
    var lvEl = $("pmLevelInput");
    if (lvEl) _state.draft.level = Math.min(310, Math.max(1, Number(lvEl.value) || 1));
    var etaEl = $("pmEtaInput");
    if (etaEl) _state.draft.etaLevel = parseEtaLevel(etaEl.value, 0);
    var runeEl = $("pmRuneInput");
    if (runeEl) _state.draft.runeLevel = Math.min(100, Math.max(1, Number(runeEl.value) || 1));
    var ovEl = $("pmQuickOverrideChk");
    if (ovEl) _state.draft.quickOverride = Boolean(ovEl.checked);
    var accEl = $("pmQuickAccInput");
    if (accEl) _state.draft.quickAcc = Math.min(9999, Math.max(0, Number(accEl.value) || 0));
    var critEl = $("pmQuickCritInput");
    if (critEl) _state.draft.quickCrit = Math.min(9999, Math.max(0, Number(critEl.value) || 0));
    var compatEl = $("pmClearIncompatChk");
    if (compatEl) _state.clearIncompatible = Boolean(compatEl.checked);
  }

  function handleSaveSubmit() {
    syncDraftFromDom();
    var d = _state.draft;
    var name = (d.name || "").trim();
    if (!name) {
      _cbs.onToast("캐릭터 이름을 입력하세요.", "warn");
      if ($("pmNameInput")) $("pmNameInput").focus();
      return;
    }

    var clearSlots = [];
    if (_state.editingId && _state.clearIncompatible && global.TWBuild && typeof global.TWBuild.getIncompatibleSlots === "function") {
      var prof = getProfileById(_state.editingId);
      var preset = getActiveBuildPreset(prof);
      var bad = global.TWBuild.getIncompatibleSlots(preset, d.job);
      clearSlots = bad.map(function (b) { return b.slot; });
    }

    var payload = {
      name: name,
      job: d.job,
      role: d.role,
      calcType: d.calcType,
      attackStyle: d.job && d.job !== "미지정" ? d.calcType : "",
      buildSpec: d.job && d.job !== "미지정" ? (d.buildSpec || "") : "",
      element: d.element,
      gearTier: d.gearTier,
      memo: d.memo,
      level: d.level,
      etaLevel: d.etaLevel,
      runeLevel: d.runeLevel,
      quickSpec: {
        useOverride: Boolean(d.quickOverride),
        acc: d.quickAcc,
        crit: d.quickCrit
      },
      clearSlots: clearSlots
    };

    if (_state.editingId) {
      global.TWState.updateProfile(_state.editingId, payload);
      var clearNote = clearSlots.length > 0 ? (" (비호환 장비 " + clearSlots.length + "개 해제)") : "";
      _cbs.onToast("캐릭터 정보가 저장되었습니다." + clearNote, "success");
      loadEditorFor(_state.editingId);
    } else {
      var created = global.TWState.addProfile(name, d.job, new Date(), payload);
      _cbs.onToast("새 캐릭터 '" + name + "' 추가 및 전환 완료", "success");
      loadEditorFor(created.id);
    }

    _cbs.onMutated();
    render();
  }

  function bindEvents() {
    if (_bound) return;
    var body = $("profileModalBody");
    if (!body) return;
    _bound = true;

    body.addEventListener("click", function (e) {
      var filterBtn = e.target.closest("[data-pm-filter]");
      if (filterBtn) {
        _state.roleFilter = filterBtn.dataset.pmFilter || "all";
        render();
        return;
      }

      var cutBtn = e.target.closest("[data-pm-cut-acc]");
      if (cutBtn) {
        syncDraftFromDom();
        _state.draft.quickOverride = true;
        _state.draft.quickAcc = Number(cutBtn.dataset.pmCutAcc) || 0;
        _state.draft.quickCrit = Number(cutBtn.dataset.pmCutCrit) || 0;
        render();
        return;
      }

      var actBtn = e.target.closest("[data-pm-action]");
      if (!actBtn) return;
      var action = actBtn.dataset.pmAction;
      var id = actBtn.dataset.id || "";

      if (action === "new-mode") {
        loadEditorFor("__new__");
        render();
        if ($("pmNameInput")) $("pmNameInput").focus();
      } else if (action === "switch") {
        global.TWState.setActiveProfile(id);
        loadEditorFor(id);
        _cbs.onMutated();
        render();
        var swP = getProfileById(id);
        if (swP) _cbs.onToast("캐릭터 전환: " + swP.name, "success");
      } else if (action === "edit") {
        loadEditorFor(id);
        render();
        if ($("pmNameInput")) $("pmNameInput").focus();
      } else if (action === "pin") {
        var pinnedP = global.TWState.togglePinProfile(id);
        if (pinnedP) {
          _cbs.onMutated();
          render();
          _cbs.onToast(pinnedP.name + (pinnedP.pinned ? " 상단 고정" : " 고정 해제"), "info");
        }
      } else if (action === "move-up") {
        if (global.TWState.moveProfile(id, -1)) {
          _cbs.onMutated();
          render();
        }
      } else if (action === "move-down") {
        if (global.TWState.moveProfile(id, 1)) {
          _cbs.onMutated();
          render();
        }
      } else if (action === "duplicate") {
        var dup = global.TWState.duplicateProfile(id);
        if (dup) {
          loadEditorFor(dup.id);
          _cbs.onMutated();
          render();
          _cbs.onToast("'" + dup.name + "' 복제 완료", "success");
        }
      } else if (action === "export") {
        var exported = global.TWState.exportSingleProfile(id);
        var expProf = getProfileById(id);
        if (exported && expProf && typeof _cbs.downloadJsonFile === "function") {
          var safeFile = String(expProf.name || "char").replace(/[\\/:*?"<>|\s]+/g, "_");
          _cbs.downloadJsonFile(exported, "tw_profile_" + safeFile + ".json");
          _cbs.onToast("'" + expProf.name + "' JSON 내보내기 완료", "success");
        }
      } else if (action === "delete") {
        var delProf = getProfileById(id);
        if (!delProf) return;
        if (!global.confirm("'" + delProf.name + "' 캐릭터와 모든 진행도를 삭제할까요?")) return;
        if (global.TWState.deleteProfile(id)) {
          var actAfter = global.TWState.getActiveProfile();
          if (_state.editingId === id) loadEditorFor(actAfter ? actAfter.id : "__new__");
          _cbs.onMutated();
          render();
          _cbs.onToast("캐릭터가 삭제되었습니다.", "warn");
        }
      } else if (action === "open-build") {
        if (_state.editingId) {
          global.TWState.setActiveProfile(_state.editingId);
          _cbs.onMutated();
        }
        close();
        _cbs.onOpenBuild();
      } else if (action === "cancel-edit") {
        close();
      }
    });

    body.addEventListener("change", function (e) {
      var el = e.target;
      if (el.id === "pmImportInput") {
        var file = el.files && el.files[0];
        el.value = "";
        if (!file) return;
        var reader = new FileReader();
        reader.onload = function (ev) {
          try {
            var parsed = JSON.parse(ev.target.result);
            var imported = global.TWState.importSingleProfile(parsed);
            loadEditorFor(imported.id);
            _cbs.onMutated();
            render();
            _cbs.onToast("캐릭터 '" + imported.name + "' 불러오기 완료", "success");
          } catch (err) {
            _cbs.onToast(err && err.message ? err.message : "개별 캐릭터 JSON 불러오기에 실패했습니다.", "warn");
          }
        };
        reader.readAsText(file);
        return;
      }

      if (el.id === "pmJobSelect") {
        syncDraftFromDom();
        var nextJob = _state.draft.job;
        var ctSel = $("pmCalcTypeSelect");
        var defSpec = resolveDraftSpec(nextJob, "", "");
        _state.draft.buildSpec = (nextJob !== "미지정" && defSpec) ? defSpec.id : "";
        _state.draft.calcType = defSpec ? defSpec.calcType : "STAB";
        _state.calcTypeManual = false;
        if (ctSel) {
          ctSel.innerHTML = renderCalcTypeOptions(nextJob, _state.draft.buildSpec, _state.draft.calcType);
          ctSel.value = defSpec ? defSpec.id : _state.draft.calcType;
        }
        var autoEl = autoSyncElementForSpec(nextJob, _state.draft.buildSpec, _state.draft.calcType);
        if (nextJob !== "미지정" && defSpec) {
          _cbs.onToast(nextJob + " 기본 타입(" + defSpec.shortLabel + (autoEl ? " · " + autoEl + "속성" : "") + ")으로 전환", "info");
        }
        var warnSlot = $("pmCompatWarnSlot");
        if (warnSlot) warnSlot.innerHTML = renderCompatWarnHtml();
        return;
      }

      if (el.id === "pmCalcTypeSelect") {
        _state.calcTypeManual = true;
        syncDraftFromDom();
        var nextEl = autoSyncElementForSpec(_state.draft.job, _state.draft.buildSpec, _state.draft.calcType);
        if (nextEl) {
          _cbs.onToast("추천 주속성(" + nextEl + "속성)이 자동 선택되었습니다. (수동 변경 가능)", "info");
        }
        return;
      }

      if (el.id === "pmQuickOverrideChk") {
        syncDraftFromDom();
        var wrap = body.querySelector(".pm-override-fields");
        if (wrap) wrap.classList.toggle("is-disabled", !_state.draft.quickOverride);
        if ($("pmQuickAccInput")) $("pmQuickAccInput").disabled = !_state.draft.quickOverride;
        if ($("pmQuickCritInput")) $("pmQuickCritInput").disabled = !_state.draft.quickOverride;
        return;
      }

      if (el.id === "pmClearIncompatChk") {
        _state.clearIncompatible = Boolean(el.checked);
        return;
      }

      syncDraftFromDom();
    });

    body.addEventListener("input", function (e) {
      if (e.target.id === "pmNameInput" || e.target.id === "pmMemoInput") {
        syncDraftFromDom();
      }
    });

    body.addEventListener("submit", function (e) {
      if (e.target.id !== "pmForm") return;
      e.preventDefault();
      handleSaveSubmit();
    });
  }

  function init(cfg) {
    var c = cfg || {};
    if (typeof c.getQuestsDb === "function") _cbs.getQuestsDb = c.getQuestsDb;
    if (typeof c.onMutated === "function") _cbs.onMutated = c.onMutated;
    if (typeof c.onOpenBuild === "function") _cbs.onOpenBuild = c.onOpenBuild;
    if (typeof c.onToast === "function") _cbs.onToast = c.onToast;
    if (typeof c.downloadJsonFile === "function") _cbs.downloadJsonFile = c.downloadJsonFile;
    bindEvents();
  }

  function open(editProfileId, opts) {
    if (global.TWNav) global.TWNav.closeAll();
    var o = opts && typeof opts === "object" ? opts : {};
    _state.focusQuickSpec = Boolean(o.focusQuickSpec);
    _state.roleFilter = "all";
    var targetId = editProfileId;
    if (!targetId && global.TWState) {
      var active = global.TWState.getActiveProfile();
      targetId = active ? active.id : "__new__";
    }
    loadEditorFor(targetId);
    bindEvents();
    render();
    var modal = $("profileModal");
    if (modal) modal.classList.add("open");
    if (!_state.focusQuickSpec && $("pmNameInput")) {
      $("pmNameInput").focus();
    }
  }

  function close() {
    var modal = $("profileModal");
    if (modal) modal.classList.remove("open");
    _state.focusQuickSpec = false;
  }

  global.TWProfileManager = {
    init: init,
    open: open,
    close: close,
    render: render,
    getRoleLabel: getRoleLabel,
    getGearTierLabel: getGearTierLabel,
    getCalcTypeLabel: getCalcTypeLabel
  };
})(window);
