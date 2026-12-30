/* TalesWeaver DB - Unified 19-Character In-Game Build Specs, Attack Styles & Equipment Filter Rules
 * Single source of truth (window.TWCharRules) shared by state, profile-manager, items-db, calc, and my-build.
 * Build-free ES5 global script compatible with file:// and static hosting.
 */
(function (global) {
  "use strict";

  var STYLE_META = {
    STAB: { id: "STAB", label: "찌르기", shortLabel: "찌르기", hitLabel: "찌르기", armorPrefix: "매서운" },
    HACK: { id: "HACK", label: "베기", shortLabel: "베기", hitLabel: "베기", armorPrefix: "예리한" },
    PHYSICAL_HYBRID: { id: "PHYSICAL_HYBRID", label: "물리 복합", shortLabel: "물복", hitLabel: "물리 복합", armorPrefix: "매서운" },
    MBLADE: { id: "MBLADE", label: "마법 베기", shortLabel: "마검", hitLabel: "마법 베기", armorPrefix: "예리한" },
    MATK: { id: "MATK", label: "마법 공격", shortLabel: "마공", hitLabel: "마법 공격", armorPrefix: "총명한" },
    MR: { id: "MR", label: "마법 방어", shortLabel: "마방", hitLabel: "마법 방어", armorPrefix: "총명한" }
  };

  var CHAR_RULES = {
    "루시안": {
      styles: ["PHYSICAL_HYBRID", "STAB", "HACK"],
      specs: [
        { id: "lucian_hybrid", label: "물리 복합 (장검 · 물복)", shortLabel: "장검·물복", calcType: "PHYSICAL_HYBRID", weapons: ["장검"] , defaultElement: "풍", altElements: [] },
        { id: "lucian_stab", label: "찌르기 (세검 · 찌르기)", shortLabel: "세검·찌르기", calcType: "STAB", weapons: ["세검"] , defaultElement: "풍", altElements: [] },
        { id: "lucian_hack", label: "베기 (평도 · 베기)", shortLabel: "평도·베기", calcType: "HACK", weapons: ["평도"] , defaultElement: "풍", altElements: [] }
      ],
      weaponsByStyle: { PHYSICAL_HYBRID: ["장검"], STAB: ["세검"], HACK: ["평도"] },
      wrists: ["방패", "리스트", "밴드", "암릿"],
      preferredWristsByStyle: { PHYSICAL_HYBRID: ["리스트", "방패", "암릿"], STAB: ["리스트", "방패", "암릿"], HACK: ["리스트", "방패", "암릿"] },
      armors: ["메일", "아머", "슈츠"],
      preferredArmorsByStyle: { PHYSICAL_HYBRID: ["메일", "아머"], STAB: ["메일", "아머"], HACK: ["메일", "아머"] }
    },
    "보리스": {
      styles: ["MBLADE", "PHYSICAL_HYBRID", "HACK"],
      specs: [
        { id: "boris_mblade", label: "마검사 (대검 · 마검)", shortLabel: "마검", calcType: "MBLADE", weapons: ["대검"] , defaultElement: "수", altElements: [] },
        { id: "boris_hybrid", label: "물리 복합 (태도 · 물복)", shortLabel: "태도·물복", calcType: "PHYSICAL_HYBRID", weapons: ["태도"] , defaultElement: "수", altElements: [] },
        { id: "boris_hack", label: "베기 (평도 · 베기)", shortLabel: "평도·베기", calcType: "HACK", weapons: ["평도"] , defaultElement: "수", altElements: [] }
      ],
      weaponsByStyle: { MBLADE: ["대검"], PHYSICAL_HYBRID: ["태도"], HACK: ["평도"] },
      wrists: ["리스트", "암릿", "밴드"],
      preferredWristsByStyle: { MBLADE: ["암릿", "리스트"], PHYSICAL_HYBRID: ["리스트", "암릿"], HACK: ["리스트", "암릿"] },
      armors: ["마법갑옷", "메일", "아머"],
      preferredArmorsByStyle: { MBLADE: ["마법갑옷", "메일"], PHYSICAL_HYBRID: ["마법갑옷", "메일"], HACK: ["메일", "아머"] }
    },
    "막시민": {
      styles: ["MBLADE", "PHYSICAL_HYBRID", "HACK"],
      specs: [
        { id: "maximin_mblade", label: "마검사 (대검 · 마검)", shortLabel: "마검", calcType: "MBLADE", weapons: ["대검"] , defaultElement: "풍", altElements: [] },
        { id: "maximin_hybrid", label: "물리 복합 (태도 · 물복)", shortLabel: "태도·물복", calcType: "PHYSICAL_HYBRID", weapons: ["태도"] , defaultElement: "풍", altElements: [] },
        { id: "maximin_hack", label: "베기 (평도 · 베기)", shortLabel: "평도·베기", calcType: "HACK", weapons: ["평도"] , defaultElement: "풍", altElements: [] }
      ],
      weaponsByStyle: { MBLADE: ["대검"], PHYSICAL_HYBRID: ["태도"], HACK: ["평도"] },
      wrists: ["리스트", "암릿", "밴드"],
      preferredWristsByStyle: { MBLADE: ["암릿", "리스트"], PHYSICAL_HYBRID: ["리스트", "암릿"], HACK: ["리스트", "암릿"] },
      armors: ["마법갑옷", "메일", "아머", "슈츠"],
      preferredArmorsByStyle: { MBLADE: ["마법갑옷", "메일"], PHYSICAL_HYBRID: ["마법갑옷", "메일"], HACK: ["메일", "아머"] }
    },
    "시벨린": {
      styles: ["STAB", "PHYSICAL_HYBRID"],
      specs: [
        { id: "sivelin_spear", label: "창 (찌르기)", shortLabel: "창·찌르기", calcType: "STAB", weapons: ["창"] , defaultElement: "화", altElements: [] },
        { id: "sivelin_stick", label: "봉 (물리 복합)", shortLabel: "봉·물복", calcType: "PHYSICAL_HYBRID", weapons: ["봉"] , defaultElement: "화", altElements: [] }
      ],
      weaponsByStyle: { STAB: ["창"], PHYSICAL_HYBRID: ["봉"] },
      wrists: ["리스트", "암릿", "밴드"],
      preferredWristsByStyle: { STAB: ["리스트", "암릿"], PHYSICAL_HYBRID: ["리스트", "암릿"] },
      armors: ["메일", "아머"],
      preferredArmorsByStyle: { STAB: ["메일", "아머"], PHYSICAL_HYBRID: ["메일", "아머"] }
    },
    "조슈아": {
      styles: ["MATK", "STAB"],
      specs: [
        { id: "joshua_release", label: "방출 (완드 · 마공)", shortLabel: "방출", calcType: "MATK", weapons: ["완드"] , defaultElement: "뇌", altElements: ["흑"] },
        { id: "joshua_enhance", label: "강화 (스몰소드 · 찌르기)", shortLabel: "강화", calcType: "STAB", weapons: ["스몰소드"] , defaultElement: "뇌", altElements: ["흑"] }
      ],
      weaponsByStyle: { MATK: ["완드"], STAB: ["스몰소드"] },
      wrists: ["암릿", "스펠북", "수정구", "리스트", "밴드"],
      preferredWristsByStyle: { MATK: ["암릿", "스펠북", "수정구"], STAB: ["리스트", "암릿"] },
      armors: ["마법갑옷", "로브", "슈츠"],
      preferredArmorsByStyle: { MATK: ["마법갑옷", "로브"], STAB: ["마법갑옷"] }
    },
    "란지에": {
      styles: ["MATK", "STAB"],
      specs: [
        { id: "ranzie_magic", label: "마법총 (마공)", shortLabel: "마총", calcType: "MATK", weapons: ["마법총"], wrists: ["마법탄창", "암릿", "밴드"] , defaultElement: "수", altElements: [] },
        { id: "ranzie_phys", label: "물리총 (찌르기)", shortLabel: "물총", calcType: "STAB", weapons: ["물리총"], wrists: ["물리탄창", "리스트", "밴드"] , defaultElement: "수", altElements: ["화", "무"] }
      ],
      weaponsByStyle: { MATK: ["마법총"], STAB: ["물리총"] },
      wristsByStyle: {
        STAB: ["물리탄창", "리스트", "밴드"],
        MATK: ["마법탄창", "암릿", "밴드"]
      },
      preferredWristsByStyle: {
        STAB: ["물리탄창"],
        MATK: ["마법탄창"]
      },
      armors: ["마법갑옷", "로브", "슈츠"],
      preferredArmorsByStyle: { MATK: ["마법갑옷", "로브"], STAB: ["마법갑옷"] }
    },
    "이자크": {
      styles: ["HACK", "STAB"],
      specs: [
        { id: "isaac_kara", label: "카라 (베기)", shortLabel: "카라", calcType: "HACK", weapons: ["카라"] , defaultElement: "뇌", altElements: ["화"] },
        { id: "isaac_claw", label: "클로 (찌르기)", shortLabel: "클로", calcType: "STAB", weapons: ["클로"] , defaultElement: "뇌", altElements: ["화"] }
      ],
      weaponsByStyle: { HACK: ["카라"], STAB: ["클로"] },
      wrists: ["리스트", "암릿", "밴드"],
      preferredWristsByStyle: { HACK: ["리스트", "암릿"], STAB: ["리스트", "암릿"] },
      armors: ["메일", "아머", "슈츠"],
      preferredArmorsByStyle: { HACK: ["메일", "아머"], STAB: ["메일", "아머"] }
    },
    "밀라": {
      styles: ["HACK", "PHYSICAL_HYBRID"],
      specs: [
        { id: "mila_whip", label: "채찍 (베기)", shortLabel: "채찍", calcType: "HACK", weapons: ["채찍"] , defaultElement: "풍", altElements: [] },
        { id: "mila_flail", label: "플레일 (물리 복합)", shortLabel: "플레일", calcType: "PHYSICAL_HYBRID", weapons: ["플레일"] , defaultElement: "풍", altElements: [] }
      ],
      weaponsByStyle: { HACK: ["채찍"], PHYSICAL_HYBRID: ["플레일"] },
      wrists: ["리스트", "밴드", "암릿"],
      preferredWristsByStyle: { HACK: ["리스트", "암릿"], PHYSICAL_HYBRID: ["리스트", "암릿"] },
      armors: ["아머", "메일", "슈츠"],
      preferredArmorsByStyle: { HACK: ["아머", "메일"], PHYSICAL_HYBRID: ["아머", "메일"] }
    },
    "티치엘": {
      styles: ["MR", "MATK", "PHYSICAL_HYBRID"],
      specs: [
        { id: "tichiel_white", label: "백마법 (로드 · 마방)", shortLabel: "백마법", calcType: "MR", weapons: ["로드"] , defaultElement: "백", altElements: [] },
        { id: "tichiel_black", label: "흑마법 (스태프 · 마공)", shortLabel: "흑마법", calcType: "MATK", weapons: ["스태프"] , defaultElement: "뇌", altElements: ["화", "수"] },
        { id: "tichiel_battle", label: "전투 (메이스 · 물복)", shortLabel: "전투", calcType: "PHYSICAL_HYBRID", weapons: ["메이스"] , defaultElement: "화", altElements: ["무", "백"] }
      ],
      weaponsByStyle: { MR: ["로드"], MATK: ["스태프"], PHYSICAL_HYBRID: ["메이스"] },
      wrists: ["암릿", "수정구", "스펠북", "리스트", "밴드"],
      preferredWristsByStyle: { MR: ["암릿", "수정구", "스펠북"], MATK: ["암릿", "스펠북", "수정구"], PHYSICAL_HYBRID: ["리스트", "암릿"] },
      armors: ["로브", "슈츠", "마법갑옷"],
      preferredArmorsByStyle: { MR: ["로브"], MATK: ["로브"], PHYSICAL_HYBRID: ["로브", "마법갑옷"] }
    },
    "이스핀": {
      styles: ["STAB", "PHYSICAL_HYBRID", "HACK"],
      specs: [
        { id: "ispin_stab", label: "찌르기 (세검 · 찌르기)", shortLabel: "세검·찌르기", calcType: "STAB", weapons: ["세검"] , defaultElement: "화", altElements: [] },
        { id: "ispin_hybrid", label: "물리 복합 (장검 · 물복)", shortLabel: "장검·물복", calcType: "PHYSICAL_HYBRID", weapons: ["장검"] , defaultElement: "화", altElements: [] },
        { id: "ispin_hack", label: "베기 (평도 · 베기)", shortLabel: "평도·베기", calcType: "HACK", weapons: ["평도"] , defaultElement: "화", altElements: [] }
      ],
      weaponsByStyle: { STAB: ["세검"], PHYSICAL_HYBRID: ["장검"], HACK: ["평도"] },
      wrists: ["방패", "리스트", "밴드", "암릿"],
      preferredWristsByStyle: { STAB: ["리스트", "방패", "암릿"], PHYSICAL_HYBRID: ["리스트", "방패", "암릿"], HACK: ["리스트", "방패", "암릿"] },
      armors: ["메일", "아머", "슈츠"],
      preferredArmorsByStyle: { STAB: ["메일", "아머"], PHYSICAL_HYBRID: ["메일", "아머"], HACK: ["메일", "아머"] }
    },
    "나야트레이": {
      styles: ["STAB", "PHYSICAL_HYBRID", "HACK"],
      specs: [
        { id: "naya_dagger", label: "단검 (찌르기)", shortLabel: "단검", calcType: "STAB", weapons: ["단검"] , defaultElement: "화", altElements: ["무"] },
        { id: "naya_knife", label: "단도 (물리 복합)", shortLabel: "단도", calcType: "PHYSICAL_HYBRID", weapons: ["단도"] , defaultElement: "화", altElements: ["무"] },
        { id: "naya_axe", label: "도끼 (베기)", shortLabel: "도끼", calcType: "HACK", weapons: ["도끼"] , defaultElement: "화", altElements: ["무"] }
      ],
      weaponsByStyle: { STAB: ["단검"], PHYSICAL_HYBRID: ["단도"], HACK: ["도끼"] },
      wrists: ["리스트", "암릿", "밴드"],
      preferredWristsByStyle: { STAB: ["리스트", "암릿"], PHYSICAL_HYBRID: ["리스트", "암릿"], HACK: ["리스트", "암릿"] },
      armors: ["아머", "메일", "슈츠"],
      preferredArmorsByStyle: { STAB: ["아머", "메일"], PHYSICAL_HYBRID: ["아머", "메일"], HACK: ["아머", "메일"] }
    },
    "아나이스": {
      styles: ["MATK", "MR"],
      specs: [
        { id: "anais_dest", label: "파괴정령 (파정 · 셉터 · 마공)", shortLabel: "파정", calcType: "MATK", weapons: ["셉터"] , defaultElement: "뇌", altElements: ["화", "수", "풍", "지"] },
        { id: "anais_guard", label: "비호정령 (비호 · 핸드벨 · 마방)", shortLabel: "비호", calcType: "MR", weapons: ["핸드벨"] , defaultElement: "백", altElements: [] },
        { id: "anais_doll", label: "마법인형 (곰 · 셉터 · 마공)", shortLabel: "마법인형(곰)", calcType: "MATK", weapons: ["셉터"] , defaultElement: "흑", altElements: ["백"] }
      ],
      weaponsByStyle: { MATK: ["셉터"], MR: ["핸드벨"] },
      wrists: ["암릿", "수정구", "스펠북", "밴드"],
      preferredWristsByStyle: { MATK: ["암릿", "스펠북", "수정구"], MR: ["암릿", "수정구", "스펠북"] },
      armors: ["로브", "슈츠", "마법갑옷"],
      preferredArmorsByStyle: { MATK: ["로브"], MR: ["로브"] }
    },
    "이솔렛": {
      styles: ["HACK", "MR"],
      specs: [
        { id: "isolet_tiela", label: "티엘라 (물리검 · 베기)", shortLabel: "티엘라", calcType: "HACK", weapons: ["물리검"], wrists: ["물리검(sub)"] , defaultElement: "풍", altElements: [] },
        { id: "isolet_chant", label: "찬트 (마법검 · 마방)", shortLabel: "찬트", calcType: "MR", weapons: ["마법검"], wrists: ["마법검(sub)"] , defaultElement: "백", altElements: ["풍"] }
      ],
      weaponsByStyle: { HACK: ["물리검"], MR: ["마법검"] },
      wristsByStyle: {
        HACK: ["물리검(sub)"],
        MR: ["마법검(sub)"]
      },
      preferredWristsByStyle: {
        HACK: ["물리검(sub)"],
        MR: ["마법검(sub)"]
      },
      armors: ["메일", "아머", "슈츠", "마법갑옷"],
      preferredArmorsByStyle: { HACK: ["메일", "아머"], MR: ["메일"] }
    },
    "클로에": {
      styles: ["MATK"],
      specs: [
        { id: "chloe_elem", label: "속성마법 (스태프 · 마공)", shortLabel: "속성마법", calcType: "MATK", weapons: ["스태프", "로드"] , defaultElement: "화", altElements: ["수", "뇌"] }
      ],
      weaponsByStyle: { MATK: ["스태프", "로드"] },
      wrists: ["암릿", "스펠북", "수정구", "밴드"],
      preferredWristsByStyle: { MATK: ["암릿", "스펠북", "수정구"] },
      armors: ["로브", "마법갑옷"],
      preferredArmorsByStyle: { MATK: ["로브"] }
    },
    "벤야": {
      styles: ["MR", "HACK"],
      specs: [
        { id: "benya_hammer", label: "해머 (마방)", shortLabel: "해머", calcType: "MR", weapons: ["해머"] , defaultElement: "흑", altElements: [] },
        { id: "benya_scythe", label: "사이드 (베기)", shortLabel: "사이드", calcType: "HACK", weapons: ["사이드"] , defaultElement: "흑", altElements: [] }
      ],
      weaponsByStyle: { MR: ["해머"], HACK: ["사이드"] },
      wrists: ["암릿", "수정구", "스펠북", "리스트", "밴드"],
      preferredWristsByStyle: { MR: ["암릿", "수정구", "스펠북"], HACK: ["리스트", "암릿"] },
      armors: ["메일", "로브", "아머", "마법갑옷"],
      preferredArmorsByStyle: { MR: ["메일", "로브"], HACK: ["메일", "아머"] }
    },
    "로아미니": {
      styles: ["MATK"],
      specs: [
        { id: "roamini_curse", label: "주술 (토템 · 마공)", shortLabel: "토템·마공", calcType: "MATK", weapons: ["토템"] , defaultElement: "흑", altElements: [] }
      ],
      weaponsByStyle: { MATK: ["토템"] },
      wrists: ["암릿", "스펠북", "수정구", "밴드"],
      preferredWristsByStyle: { MATK: ["암릿", "스펠북", "수정구"] },
      armors: ["로브", "슈츠", "마법갑옷"],
      preferredArmorsByStyle: { MATK: ["로브"] }
    },
    "녹턴": {
      styles: ["STAB"],
      specs: [
        { id: "nocturne_launcher", label: "핸드런처 (찌르기)", shortLabel: "런처·찌르기", calcType: "STAB", weapons: ["핸드런처"] , defaultElement: "뇌", altElements: [] }
      ],
      weaponsByStyle: { STAB: ["핸드런처"] },
      wrists: ["리스트", "암릿", "밴드"],
      preferredWristsByStyle: { STAB: ["리스트", "암릿"] },
      armors: ["마법갑옷", "메일", "아머", "슈츠"],
      preferredArmorsByStyle: { STAB: ["마법갑옷", "메일"] }
    },
    "리체": {
      styles: ["HACK"],
      specs: [
        { id: "liche_anarose", label: "아나로즈 (아밍소드 · 베기)", shortLabel: "아나로즈", calcType: "HACK", weapons: ["아밍소드"] , defaultElement: "흑", altElements: [] },
        { id: "liche_evil", label: "악의 무구 (아밍소드 · 베기)", shortLabel: "악의무구", calcType: "HACK", weapons: ["아밍소드"] , defaultElement: "흑", altElements: [] }
      ],
      weaponsByStyle: { HACK: ["아밍소드"] },
      wrists: ["펜듈럼", "리스트", "암릿", "밴드"],
      preferredWristsByStyle: { HACK: ["펜듈럼", "리스트"] },
      armors: ["메일", "아머", "슈츠", "로브", "마법갑옷"],
      preferredArmorsByStyle: { HACK: ["메일", "아머"] }
    },
    "예프넨": {
      styles: ["HACK"],
      specs: [
        { id: "yevgnen_sword", label: "소드셰이프 (베기)", shortLabel: "소드셰이프", calcType: "HACK", weapons: ["소드셰이프"] , defaultElement: "수", altElements: [] }
      ],
      weaponsByStyle: { HACK: ["소드셰이프"] },
      wrists: ["리스트", "암릿", "밴드", "수정구"],
      preferredWristsByStyle: { HACK: ["리스트", "암릿"] },
      armors: ["메일", "아머", "슈츠", "마법갑옷"],
      preferredArmorsByStyle: { HACK: ["메일", "아머"] }
    }
  };

  var SPECIFIC_ARTIFACT_SUBTYPES = ["찌르기", "베기", "물리 복합", "마법 베기", "마법공격", "마법방어(신성)"];
  var ARTIFACT_BY_STYLE = {
    STAB: ["찌르기"],
    HACK: ["베기"],
    PHYSICAL_HYBRID: ["물리 복합"],
    MBLADE: ["마법 베기"],
    MATK: ["마법공격"],
    MR: ["마법방어(신성)"]
  };
  var COMMON_SLOTS = ["투구", "머리", "몸", "손", "다리", "효과"];

  function uniqueList(arr) {
    var out = [];
    for (var i = 0; i < arr.length; i++) {
      if (arr[i] && out.indexOf(arr[i]) < 0) out.push(arr[i]);
    }
    return out;
  }

  function getRule(job) {
    return (job && CHAR_RULES[job]) || null;
  }

  function getAllowedStyles(job) {
    var rule = getRule(job);
    if (!rule) return ["STAB", "HACK", "PHYSICAL_HYBRID", "MBLADE", "MATK", "MR"];
    return rule.styles.slice();
  }

  function getDefaultStyle(job) {
    var rule = getRule(job);
    return rule && rule.styles.length ? rule.styles[0] : "STAB";
  }

  function isValidStyle(job, style) {
    if (!style || !STYLE_META[style]) return false;
    var rule = getRule(job);
    if (!rule) return true;
    return rule.styles.indexOf(style) >= 0;
  }

  function resolveStyle(job, style) {
    if (!job || job === "미지정" || !getRule(job)) {
      return (style && STYLE_META[style]) ? style : "STAB";
    }
    return isValidStyle(job, style) ? style : getDefaultStyle(job);
  }

  function getSpecsForJob(job) {
    var rule = getRule(job);
    if (rule && Array.isArray(rule.specs) && rule.specs.length) {
      return rule.specs.slice();
    }
    return Object.keys(STYLE_META).map(function (k) {
      var m = STYLE_META[k];
      return { id: k, label: m.label + " (" + m.id + ")", shortLabel: m.shortLabel, calcType: m.id, weapons: [] };
    });
  }

  function getDefaultSpec(job) {
    var specs = getSpecsForJob(job);
    return specs[0] || { id: "STAB", label: "찌르기", shortLabel: "찌르기", calcType: "STAB", weapons: [] };
  }

  function resolveSpec(job, specId, fallbackCalcType) {
    var specs = getSpecsForJob(job);
    if (specId) {
      for (var i = 0; i < specs.length; i++) {
        if (specs[i].id === specId) return specs[i];
      }
    }
    if (fallbackCalcType) {
      for (var j = 0; j < specs.length; j++) {
        if (specs[j].calcType === fallbackCalcType) return specs[j];
      }
    }
    return specs[0];
  }

  function getDefaultElement(job, specId, fallbackCalcType) {
    if (!job || job === "미지정" || !getRule(job)) return "";
    var sp = resolveSpec(job, specId, fallbackCalcType);
    return (sp && sp.defaultElement) ? sp.defaultElement : "";
  }

  function getAltElements(job, specId, fallbackCalcType) {
    if (!job || job === "미지정" || !getRule(job)) return [];
    var sp = resolveSpec(job, specId, fallbackCalcType);
    return (sp && Array.isArray(sp.altElements)) ? sp.altElements.slice() : [];
  }

  function getSpecShortLabel(job, specId, fallbackCalcType) {
    if (!job || job === "미지정" || !getRule(job)) {
      return getStyleMeta(fallbackCalcType || specId).shortLabel;
    }
    var sp = resolveSpec(job, specId, fallbackCalcType);
    return sp ? sp.shortLabel : getStyleMeta(fallbackCalcType).shortLabel;
  }

  function getSpecLabel(job, specId, fallbackCalcType) {
    if (!job || job === "미지정" || !getRule(job)) {
      return getStyleMeta(fallbackCalcType || specId).label;
    }
    var sp = resolveSpec(job, specId, fallbackCalcType);
    return sp ? sp.label : getStyleMeta(fallbackCalcType).label;
  }

  function getStyleMeta(style) {
    return STYLE_META[style] || STYLE_META.STAB;
  }

  function getHitCalcLabel(style) {
    return getStyleMeta(style).hitLabel;
  }

  function getWeaponsForStyle(job, style) {
    var rule = getRule(job);
    if (!rule) return [];
    var st = resolveStyle(job, style);
    return (rule.weaponsByStyle && rule.weaponsByStyle[st]) ? rule.weaponsByStyle[st].slice() : [];
  }

  function getAllWeapons(job) {
    var rule = getRule(job);
    if (!rule || !rule.weaponsByStyle) return [];
    var all = [];
    Object.keys(rule.weaponsByStyle).forEach(function (k) {
      all = all.concat(rule.weaponsByStyle[k] || []);
    });
    return uniqueList(all);
  }

  function getWristsForStyle(job, style) {
    var rule = getRule(job);
    if (!rule) return [];
    if (rule.wristsByStyle) {
      var st = resolveStyle(job, style);
      return (rule.wristsByStyle[st] || []).slice();
    }
    return (rule.wrists || []).slice();
  }

  function getAllWrists(job) {
    var rule = getRule(job);
    if (!rule) return [];
    if (rule.wristsByStyle) {
      var all = [];
      Object.keys(rule.wristsByStyle).forEach(function (k) {
        all = all.concat(rule.wristsByStyle[k] || []);
      });
      return uniqueList(all);
    }
    return (rule.wrists || []).slice();
  }

  function getArmors(job) {
    var rule = getRule(job);
    return rule && Array.isArray(rule.armors) ? rule.armors.slice() : [];
  }

  var PREFERRED_WRISTS_BY_STYLE = {
    MATK: ["마법탄창", "암릿", "스펠북", "수정구"],
    MR: ["마법검(sub)", "암릿", "수정구", "스펠북"],
    MBLADE: ["암릿", "리스트"],
    STAB: ["물리탄창", "리스트", "방패", "암릿"],
    HACK: ["물리검(sub)", "펜듈럼", "리스트", "방패", "암릿"],
    PHYSICAL_HYBRID: ["리스트", "방패", "암릿"]
  };

  var PREFERRED_ARMORS_BY_STYLE = {
    MATK: ["로브", "마법갑옷"],
    MBLADE: ["마법갑옷", "메일"],
    MR: ["로브", "메일"],
    STAB: ["메일", "아머", "마법갑옷"],
    HACK: ["메일", "아머"],
    PHYSICAL_HYBRID: ["메일", "아머", "마법갑옷"]
  };

  function getPreferredArmorsForStyle(job, style) {
    var rule = getRule(job);
    if (!rule) return [];
    var st = resolveStyle(job, style);
    var allowed = rule.armors || [];
    var prio = (rule.preferredArmorsByStyle && rule.preferredArmorsByStyle[st]) || PREFERRED_ARMORS_BY_STYLE[st] || [];
    var out = [];
    for (var i = 0; i < prio.length; i++) {
      if (allowed.indexOf(prio[i]) >= 0 && out.indexOf(prio[i]) < 0) {
        out.push(prio[i]);
      }
    }
    return out.length > 0 ? out : allowed.slice();
  }

  function getPreferredWristsForStyle(job, style) {
    var rule = getRule(job);
    if (!rule) return [];
    var st = resolveStyle(job, style);
    var allowed = getWristsForStyle(job, st);
    var prio = (rule.preferredWristsByStyle && rule.preferredWristsByStyle[st]) || PREFERRED_WRISTS_BY_STYLE[st] || [];
    var out = [];
    for (var i = 0; i < prio.length; i++) {
      if (allowed.indexOf(prio[i]) >= 0 && out.indexOf(prio[i]) < 0) {
        out.push(prio[i]);
      }
    }
    return out.length > 0 ? out : allowed.slice();
  }

  function getPreferredSubTypes(job, style, slotKey) {
    if (slotKey === "갑옷") return getPreferredArmorsForStyle(job, style);
    if (slotKey === "손목") return getPreferredWristsForStyle(job, style);
    if (slotKey === "무기") return getWeaponsForStyle(job, style);
    return [];
  }

  function isItemPreferredForStyle(item, job, style, slotKey) {
    if (!item) return false;
    var rule = getRule(job);
    if (!rule) return true;
    var st = resolveStyle(job, style);
    var isSub = item.isSubWeapon === true || (item.optionSlot === "손목" && item.slot === "무기");
    var effectiveSlot = slotKey || (isSub ? "손목" : item.slot);
    if (COMMON_SLOTS.indexOf(effectiveSlot) >= 0) return true;
    var subType = String(item.subType || "").trim();
    if (effectiveSlot === "무기") {
      if (isSub) return false;
      var wList = getWeaponsForStyle(job, st);
      return wList.indexOf(subType) >= 0;
    }
    if (effectiveSlot === "갑옷") {
      if (!canEquipItem(item, job, st, { strictStyle: true, targetSlot: "갑옷" })) return false;
      var prefA = getPreferredArmorsForStyle(job, st);
      return prefA.indexOf(subType) >= 0;
    }
    if (effectiveSlot === "손목") {
      if (!canEquipItem(item, job, st, { strictStyle: true, targetSlot: "손목" })) return false;
      var prefW = getPreferredWristsForStyle(job, st);
      return prefW.indexOf(subType) >= 0;
    }
    if (effectiveSlot === "아티팩트") {
      return canEquipItem(item, job, st, { strictStyle: true, targetSlot: "아티팩트" });
    }
    return true;
  }

  function canEquipItem(item, job, style, opts) {
    if (!item) return false;
    var subType = String(item.subType || "").trim();
    var options = opts || {};
    var strictStyle = options.strictStyle !== false;
    var isSub = item.isSubWeapon === true || (item.optionSlot === "손목" && item.slot === "무기");
    var effectiveSlot = options.targetSlot || (isSub ? "손목" : item.slot);

    // Shared artifacts (공통/이벤트/힘/능력) always allowed; generic dummy weapon/armor/wrist ("공용"/"대검/스태프 계열")
    // are only allowed when strictStyle === false so real character filters never leak dummy placeholders.
    if (effectiveSlot === "아티팩트") {
      if (subType === "공통 아티팩트" || subType === "이벤트 지원" || subType === "힘" || subType === "능력" || item.id === "akrad_artifact" || item.id === "ev_stable_akard_defensio") {
        return true;
      }
    } else if (!strictStyle && (subType === "공용" || subType === "대검/스태프 계열" || item.id === "fairy_pita_weapon" || item.id === "fairy_pita_7_60")) {
      return true;
    }

    var rule = getRule(job);
    if (!rule) return true;

    var st = resolveStyle(job, style);

    if (COMMON_SLOTS.indexOf(effectiveSlot) >= 0) return true;

    if (effectiveSlot === "무기") {
      if (isSub) return false;
      var allowedW = strictStyle ? getWeaponsForStyle(job, st) : getAllWeapons(job);
      return allowedW.indexOf(subType) >= 0;
    }

    if (effectiveSlot === "손목") {
      var allowedWr = strictStyle ? getWristsForStyle(job, st) : getAllWrists(job);
      return allowedWr.indexOf(subType) >= 0;
    }

    if (effectiveSlot === "갑옷") {
      if (rule.armors.indexOf(subType) < 0) return false;
      if (strictStyle) {
        var name = String(item.name || "");
        var prefixMatch = name.match(/^(매서운|예리한|총명한)\s+/);
        if (prefixMatch) {
          var expectedPrefix = getStyleMeta(st).armorPrefix;
          if (prefixMatch[1] !== expectedPrefix) return false;
        }
      }
      return true;
    }

    if (effectiveSlot === "아티팩트") {
      if (SPECIFIC_ARTIFACT_SUBTYPES.indexOf(subType) < 0) return true;
      if (strictStyle) {
        var allowedA = ARTIFACT_BY_STYLE[st] || [];
        return allowedA.indexOf(subType) >= 0;
      }
      var unionA = [];
      rule.styles.forEach(function (sKey) {
        unionA = unionA.concat(ARTIFACT_BY_STYLE[sKey] || []);
      });
      return unionA.indexOf(subType) >= 0;
    }

    return true;
  }

  global.TWCharRules = {
    STYLE_META: STYLE_META,
    CHAR_RULES: CHAR_RULES,
    getRule: getRule,
    getAllowedStyles: getAllowedStyles,
    getDefaultStyle: getDefaultStyle,
    isValidStyle: isValidStyle,
    resolveStyle: resolveStyle,
    getSpecsForJob: getSpecsForJob,
    getDefaultSpec: getDefaultSpec,
    resolveSpec: resolveSpec,
    getSpecShortLabel: getSpecShortLabel,
    getSpecLabel: getSpecLabel,
    getDefaultElement: getDefaultElement,
    getAltElements: getAltElements,
    getStyleMeta: getStyleMeta,
    getHitCalcLabel: getHitCalcLabel,
    getWeaponsForStyle: getWeaponsForStyle,
    getAllWeapons: getAllWeapons,
    getWristsForStyle: getWristsForStyle,
    getAllWrists: getAllWrists,
    getArmors: getArmors,
    getPreferredArmorsForStyle: getPreferredArmorsForStyle,
    getPreferredWristsForStyle: getPreferredWristsForStyle,
    getPreferredSubTypes: getPreferredSubTypes,
    isItemPreferredForStyle: isItemPreferredForStyle,
    canEquipItem: canEquipItem
  };
})(window);
