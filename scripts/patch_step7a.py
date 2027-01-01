#!/usr/bin/env python3
"""Step 7-A: Upgrade avatar-sim-manifest.json (v2), sim-avatar.js (Webdoala RGB/Mask/S-N/IME), index.html, style.css + verify."""

import json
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


def patch_manifest_json() -> None:
    p = ROOT / "data" / "avatar-sim-manifest.json"
    d = json.loads(p.read_text(encoding="utf-8"))

    d["schemaVersion"] = 2
    d["assetBaseUrl"] = "./assets/images/"
    d["updatedAt"] = "2026-12-24"

    # Direction-aware Z-Order (N = back view puts cape/wing in front of character)
    d["layerZOrderByDir"] = {
        "S": {
            "back": 10, "foot": 30, "body": 40, "costume": 45,
            "hair": 55, "head": 60, "hair_acc": 70,
            "weapon_eq": 78, "weapon_av": 80, "sub": 85
        },
        "N": {
            "weapon_eq": 12, "weapon_av": 15, "sub": 18,
            "foot": 30, "costume": 45, "hair": 55, "head": 60, "hair_acc": 70,
            "body": 82, "back": 90
        }
    }

    # Fix 19-character weaponTypes & add Phase-B ready costumes[] schema
    weapon_fixes = {
        "루시안": ["세검", "장검", "평도"],
        "보리스": ["대검", "태도", "평도"],
        "막시민": ["대검", "태도", "평도"],
        "시벨린": ["창", "봉"],
        "조슈아": ["스몰소드", "완드"],
        "란지에": ["물리총", "마법총"],
        "이자크": ["클로", "카라"],
        "밀라": ["채찍", "플레일"],
        "티치엘": ["스태프", "로드", "메이스"],
        "이스핀": ["세검", "장검", "평도"],
        "나야트레이": ["단검", "단도", "도끼"],
        "아나이스": ["셉터", "토템", "핸드벨"],
        "클로에": ["스태프", "로드"],
        "벤야": ["사이드", "해머"],
        "이솔렛": ["물리검", "마법검"],
        "로아미니": ["셉터", "핸드벨"],
        "녹턴": ["핸드런처"],
        "리체": ["아밍소드"],
        "예프넨": ["소드셰이프"],
    }

    for ch in d.get("characters") or []:
        cname = ch.get("name", "")
        if cname in weapon_fixes:
            ch["weaponTypes"] = weapon_fixes[cname]
        base_sp = ch.get("baseSprite") or ""
        ch["costumes"] = [
            {
                "id": "default",
                "name": "기본 의상",
                "capabilities": {
                    "directions": ["S", "N"],
                    "motions": ["0"]
                },
                "sprites": {
                    "0": {
                        "frameCount": 1,
                        "fps": 1,
                        "dirs": {
                            "S": {"base": base_sp, "mask": ""},
                            "N": {"base": base_sp, "mask": ""}
                        }
                    }
                }
            }
        ]

    # Expand dyePalette with official presetGroup tags (Probability/Game/7-1~7-9 inspired categories)
    preset_group_map = {
        "white": "기본", "ivory": "네냐플 교복", "silver": "제복", "charcoal": "제복", "black": "기본",
        "crimson": "한복", "cherry": "뷰티샵 헤어", "rose": "뷰티샵 헤어", "coral": "수영복", "apricot": "파자마",
        "amber": "한복", "lemon": "파자마", "mint": "수영복", "emerald": "한복", "olive": "제복",
        "sky": "수영복", "cobalt": "네냐플 교복", "navy": "네냐플 교복", "lavender": "뷰티샵 헤어",
        "violet": "뷰티샵 헤어", "wine": "한복", "mocha": "뷰티샵 헤어", "camel": "네냐플 교복", "teal": "수영복"
    }
    palette = d.get("dyePalette") or []
    existing_ids = set()
    for sw in palette:
        sid = sw.get("id", "")
        existing_ids.add(sid)
        sw["presetGroup"] = preset_group_map.get(sid, "기본")

    extra_swatches = [
        {"id": "hair_ash", "name": "애쉬 브라운", "hex": "#8D7F77", "group": "브라운", "presetGroup": "뷰티샵 헤어"},
        {"id": "hair_blond", "name": "허니 블론드", "hex": "#E7C97B", "group": "옐로", "presetGroup": "뷰티샵 헤어"},
        {"id": "hanbok_jade", "name": "비취 옥색", "hex": "#6DB8A6", "group": "그린", "presetGroup": "한복"},
        {"id": "uniform_burgundy", "name": "교복 버건디", "hex": "#7D2437", "group": "레드", "presetGroup": "네냐플 교복"},
        {"id": "pajama_pastel", "name": "파스텔 소다", "hex": "#A9D6F5", "group": "블루", "presetGroup": "파자마"},
    ]
    for ex in extra_swatches:
        if ex["id"] not in existing_ids:
            palette.append(ex)
    d["dyePalette"] = palette

    p.write_text(json.dumps(d, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"OK: data/avatar-sim-manifest.json upgraded to schema v2 ({len(d['characters'])} chars, {len(palette)} dyes)")


def patch_index_html() -> None:
    p = ROOT / "index.html"
    src = p.read_text(encoding="utf-8")
    if "./js/dye-engine.js" in src:
        print("OK: index.html already loads js/dye-engine.js")
        return
    src = replace_exact(
        src,
        '  <script src="./js/sim-avatar.js"></script>',
        '  <script src="./js/dye-engine.js"></script>\n  <script src="./js/sim-avatar.js"></script>',
        "index.dyeEngineScript",
    )
    p.write_text(src, encoding="utf-8")
    print("OK: index.html patched")


def patch_sim_avatar_js() -> None:
    p = ROOT / "js" / "sim-avatar.js"
    src = p.read_text(encoding="utf-8")
    if "setDirection" in src and "TWDyeEngine" in src:
        print("OK: js/sim-avatar.js already upgraded for Step 7-A")
        return

    # 1) Add direction, costumeId, dyePresetGroup, local Base/Mask test state
    src = replace_exact(
        src,
        '''    stageMode: "board", // "board" | "canvas"
    showIconsOnCanvas: false,
    customBoardPhoto: "",
    charId: "0_Lucian",''',
        '''    stageMode: "board", // "board" | "canvas"
    showIconsOnCanvas: false,
    customBoardPhoto: "",
    charId: "0_Lucian",
    costumeId: "default",
    direction: "S", // "S" (정면) | "N" (후면), extensible to 8-dir in Step 7-B
    dyePresetGroup: "전체",
    localTestBase: "",
    localTestMask: "",''',
        "sim.stateFields",
    )

    # 2) Direction-aware getDefaultSlotZ + setDirection + costume capabilities helper
    src = replace_exact(
        src,
        '''  function getDefaultSlotZ(slotKey) {
    var sm = getSlotMeta(slotKey);
    return sm && Number.isFinite(Number(sm.zIndex)) ? Number(sm.zIndex) : 50;
  }''',
        '''  function getActiveCostume(ch) {
    var c = ch || getCharMeta(_state.charId);
    var list = (c && Array.isArray(c.costumes) && c.costumes.length) ? c.costumes : null;
    if (!list) {
      return {
        id: "default",
        name: "기본 의상",
        capabilities: { directions: ["S", "N"], motions: ["0"] },
        sprites: {}
      };
    }
    return list.find(function (x) { return x.id === _state.costumeId; }) || list[0];
  }

  function getSupportedDirections() {
    var cost = getActiveCostume();
    var dirs = cost && cost.capabilities && Array.isArray(cost.capabilities.directions)
      ? cost.capabilities.directions
      : ["S", "N"];
    return dirs.length ? dirs : ["S", "N"];
  }

  function getDefaultSlotZ(slotKey, dirOverride) {
    var man = getManifest();
    var dir = dirOverride || _state.direction || "S";
    if (man.layerZOrderByDir && man.layerZOrderByDir[dir] && Number.isFinite(Number(man.layerZOrderByDir[dir][slotKey]))) {
      return Number(man.layerZOrderByDir[dir][slotKey]);
    }
    var sm = getSlotMeta(slotKey);
    return sm && Number.isFinite(Number(sm.zIndex)) ? Number(sm.zIndex) : 50;
  }

  function setDirection(dir) {
    var allowed = getSupportedDirections();
    var next = allowed.indexOf(dir) >= 0 ? dir : "S";
    if (_state.direction === next) return next;
    var prevDir = _state.direction;
    _state.direction = next;
    // Update slots whose zIndex still equals previous direction's default so Z-order flips automatically
    Object.keys(_state.transforms).forEach(function (sk) {
      var cur = _state.transforms[sk];
      if (cur && Number(cur.zIndex) === getDefaultSlotZ(sk, prevDir)) {
        cur.zIndex = getDefaultSlotZ(sk, next);
      }
    });
    return next;
  }''',
        "sim.directionAndZOrder",
    )

    # 3) Save/load/export/import direction & costumeId (v1 backward compatible)
    src = replace_exact(
        src,
        '''      charId: _state.charId,
      stageMode: _state.stageMode,
      equipped: JSON.parse(JSON.stringify(_state.equipped)),''',
        '''      charId: _state.charId,
      costumeId: _state.costumeId,
      direction: _state.direction,
      stageMode: _state.stageMode,
      equipped: JSON.parse(JSON.stringify(_state.equipped)),''',
        "sim.saveOutfit.dir",
    )

    src = replace_exact(
        src,
        '''    _state.charId = found.charId || "0_Lucian";
    _state.equipped = JSON.parse(JSON.stringify(found.equipped || {}));''',
        '''    _state.charId = found.charId || "0_Lucian";
    _state.costumeId = found.costumeId || "default";
    _state.direction = found.direction || "S";
    _state.equipped = JSON.parse(JSON.stringify(found.equipped || {}));''',
        "sim.loadOutfit.dir",
    )

    src = replace_exact(
        src,
        '''      charId: _state.charId,
      stageMode: _state.stageMode,
      equipped: _state.equipped,''',
        '''      charId: _state.charId,
      costumeId: _state.costumeId,
      direction: _state.direction,
      stageMode: _state.stageMode,
      equipped: _state.equipped,''',
        "sim.exportCode.dir",
    )

    src = replace_exact(
        src,
        '''    _state.charId = parsed.charId || "0_Lucian";
    _state.equipped = parsed.equipped && typeof parsed.equipped === "object" ? parsed.equipped : {};''',
        '''    _state.charId = parsed.charId || "0_Lucian";
    _state.costumeId = parsed.costumeId || "default";
    _state.direction = parsed.direction || "S";
    _state.equipped = parsed.equipped && typeof parsed.equipped === "object" ? parsed.equipped : {};''',
        "sim.importCode.dir",
    )

    # 4) Back-facing mannequin visual cue + TWDyeEngine masked rendering in drawFrame
    src = replace_exact(
        src,
        '''    ctx.fillStyle = "#2C3545";
    ctx.beginPath(); ctx.arc(245, 192, 3.5, 0, Math.PI * 2); ctx.arc(271, 192, 3.5, 0, Math.PI * 2); ctx.fill();''',
        '''    if (_state.direction === "N") {
      ctx.fillStyle = hair;
      ctx.beginPath(); ctx.ellipse(258, 188, 38, 42, 0, 0, Math.PI * 2); ctx.fill();
    } else {
      ctx.fillStyle = "#2C3545";
      ctx.beginPath(); ctx.arc(245, 192, 3.5, 0, Math.PI * 2); ctx.arc(271, 192, 3.5, 0, Math.PI * 2); ctx.fill();
    }''',
        "sim.drawMannequin.dir",
    )

    src = replace_exact(
        src,
        '''    ctx.fillText(charName + " (기본 마네킹)", 258, 512);''',
        '''    ctx.fillText(charName + " (" + (_state.direction === "N" ? "후면" : "정면") + " 마네킹)", 258, 512);''',
        "sim.drawMannequin.label",
    )

    src = replace_exact(
        src,
        '''    // Character base sprite or stylized mannequin
    var baseImg = ch && ch.baseSprite ? getCachedImage(safeImgSrc(ch.baseSprite)) : null;
    if (baseImg && baseImg._loaded && !baseImg._error) {
      var ratio = Math.min((w * 0.85) / baseImg.naturalWidth, (h * 0.82) / baseImg.naturalHeight);
      var bw = baseImg.naturalWidth * ratio;
      var bh = baseImg.naturalHeight * ratio;
      drawTintedImage(ctx, baseImg, (w - bw) / 2, h * 0.80 - bh, bw, bh, _state.dyes["옷"] || "");
    } else {
      drawMannequin(ctx, ch ? ch.name : "캐릭터");
    }''',
        '''    // Character base sprite (supports local Base/Mask test + Step 7-B multi-frame sheet hook + TWDyeEngine)
    var activeCost = getActiveCostume(ch);
    var spMotion = activeCost && activeCost.sprites ? (activeCost.sprites[_state.motion] || activeCost.sprites["0"]) : null;
    var dirSpec = spMotion && spMotion.dirs ? (spMotion.dirs[_state.direction] || spMotion.dirs.S) : null;
    var basePath = _state.localTestBase || (dirSpec && dirSpec.base) || (ch && ch.baseSprite) || "";
    var maskPath = _state.localTestMask || (dirSpec && dirSpec.mask) || "";
    var baseImg = basePath ? getCachedImage(safeImgSrc(basePath)) : null;
    var maskImg = maskPath ? getCachedImage(safeImgSrc(maskPath)) : null;

    if (baseImg && baseImg._loaded && !baseImg._error) {
      var frameCount = Math.max(1, Number(spMotion && spMotion.frameCount) || 1);
      var fpsBase = Math.max(1, Number(spMotion && spMotion.fps) || 8);
      var frameIdx = frameCount > 1 ? (Math.floor(elapsed * fpsBase) % frameCount) : 0;
      var fw = Math.max(1, Math.floor(baseImg.naturalWidth / frameCount));
      var fh = Math.max(1, baseImg.naturalHeight);
      var ratio = Math.min((w * 0.85) / fw, (h * 0.82) / fh);
      var bw = fw * ratio;
      var bh = fh * ratio;
      var renderedBase = (frameCount === 1 && global.TWDyeEngine && typeof global.TWDyeEngine.renderMaskedSprite === "function")
        ? global.TWDyeEngine.renderMaskedSprite(baseImg, maskImg, _state.dyes, { fallbackChannel: "옷" })
        : baseImg;
      if (frameCount > 1) {
        ctx.drawImage(renderedBase, frameIdx * fw, 0, fw, fh, (w - bw) / 2, h * 0.80 - bh, bw, bh);
      } else {
        ctx.drawImage(renderedBase, (w - bw) / 2, h * 0.80 - bh, bw, bh);
      }
    } else {
      drawMannequin(ctx, ch ? ch.name : "캐릭터");
    }''',
        "sim.drawFrame.maskedDye",
    )

    # 5) exportBoardPng includes HEX + (R,G,B) on dye strip
    src = replace_exact(
        src,
        '''      summary.activeDyes.forEach(function (d, i) {
        var dx = 92 + i * 200;
        ctx.fillStyle = d.hex || "rgba(148,163,184,0.2)";
        ctx.beginPath(); ctx.roundRect(dx, 578, 22, 22, 5); ctx.fill();
        ctx.fillStyle = "#E2E8F0";
        ctx.font = "13px sans-serif";
        ctx.fillText(d.channel + " " + (d.hex || "기본"), dx + 30, 594);
      });''',
        '''      summary.activeDyes.forEach(function (d, i) {
        var dx = 86 + i * 214;
        ctx.fillStyle = d.hex || "rgba(148,163,184,0.2)";
        ctx.beginPath(); ctx.roundRect(dx, 576, 20, 20, 5); ctx.fill();
        ctx.fillStyle = "#E2E8F0";
        ctx.font = "11.5px sans-serif";
        var rgbObj = hexToRgb(d.hex);
        var txt = rgbObj
          ? (d.channel + " " + d.hex + " (" + rgbObj.r + "," + rgbObj.g + "," + rgbObj.b + ")")
          : (d.channel + " 기본");
        ctx.fillText(txt, dx + 26, 591);
      });''',
        "sim.exportBoardPng.rgb",
    )

    # 6) Canvas stage: Direction (S/N) toggle + Local Base/Mask dye test buttons
    src = replace_exact(
        src,
        '''      '<div class="av-canvas-banner">' +
        '<label class="av-icon-toggle"><input type="checkbox" id="avShowIconsToggle"' + (_state.showIconsOnCanvas ? " checked" : "") + ' /> <span>아이콘 레이어 표시</span></label>' +''',
        '''      '<div class="av-canvas-banner">' +
        '<div class="av-dir-group" role="group" aria-label="캐릭터 방향">' +
          getSupportedDirections().map(function (dirKey) {
            var dLbl = dirKey === "S" ? "정면(S)" : (dirKey === "N" ? "후면(N)" : dirKey);
            return '<button type="button" class="btn btn-sm' + (_state.direction === dirKey ? " btn-primary" : "") + '" data-av-action="set-dir" data-dir="' + esc(dirKey) + '">' + esc(dLbl) + "</button>";
          }).join("") +
        "</div>" +
        '<label class="av-icon-toggle"><input type="checkbox" id="avShowIconsToggle"' + (_state.showIconsOnCanvas ? " checked" : "") + ' /> <span>아이콘 표시</span></label>' +
        '<label class="btn btn-sm btn-soft" for="avTestBaseInput" style="cursor:pointer;" title="마스크 염색 테스트용 베이스 PNG">+ Base PNG</label><input type="file" id="avTestBaseInput" accept="image/*" class="visually-hidden" />' +
        '<label class="btn btn-sm btn-soft" for="avTestMaskInput" style="cursor:pointer;" title="4채널 RGB 마스크 PNG (R:옷/G:벨트/B:바지/C:헤어)">+ Mask PNG</label><input type="file" id="avTestMaskInput" accept="image/*" class="visually-hidden" />' +
        ((_state.localTestBase || _state.localTestMask) ? '<button type="button" class="btn btn-sm" data-av-action="clear-local-mask">테스트 초기화</button>' : "") +''',
        "sim.renderCanvasStage.dirAndMask",
    )

    # 7) Upgrade Dye Panel (RGB sliders, HEX input, presetGroup filter, tone-on-tone/complementary, RGB recipe copy)
    src = replace_exact(
        src,
        '''    var paletteHtml = (man.dyePalette || []).map(function (sw) {
      var isOn = _state.dyes[_state.activeDyeChannel] === sw.hex.toUpperCase();
      return '<button type="button" class="av-pal-sw' + (isOn ? " is-active" : "") + '" data-av-action="apply-dye" data-hex="' + esc(sw.hex) + '" title="' + esc(sw.name + " " + sw.hex) + '" style="background:' + esc(sw.hex) + ';"></button>';
    }).join("");''',
        '''    var allPal = man.dyePalette || [];
    var presetGroups = ["전체"];
    allPal.forEach(function (sw) {
      var pg = sw.presetGroup || "기본";
      if (presetGroups.indexOf(pg) < 0) presetGroups.push(pg);
    });
    var filteredPal = allPal.filter(function (sw) {
      return _state.dyePresetGroup === "전체" || (sw.presetGroup || "기본") === _state.dyePresetGroup;
    });
    var presetGroupChips = presetGroups.map(function (pg) {
      return '<button type="button" class="av-dye-grp-chip' + (_state.dyePresetGroup === pg ? " is-active" : "") + '" data-av-action="set-dye-group" data-group="' + esc(pg) + '">' + esc(pg) + "</button>";
    }).join("");
    var paletteHtml = filteredPal.map(function (sw) {
      var isOn = _state.dyes[_state.activeDyeChannel] === sw.hex.toUpperCase();
      return '<button type="button" class="av-pal-sw' + (isOn ? " is-active" : "") + '" data-av-action="apply-dye" data-hex="' + esc(sw.hex) + '" title="' + esc(sw.name + " " + sw.hex + (sw.presetGroup ? " [" + sw.presetGroup + "]" : "")) + '" style="background:' + esc(sw.hex) + ';"></button>';
    }).join("");

    var curChHex = _state.dyes[_state.activeDyeChannel] || "#5D87C9";
    var curRgb = hexToRgb(curChHex) || { r: 93, g: 135, b: 201 };
    var compHex = global.TWDyeEngine ? global.TWDyeEngine.getComplementaryHex(curChHex) : "#C99F5D";
    var toneHexes = global.TWDyeEngine ? global.TWDyeEngine.getToneOnToneHexes(curChHex) : [];
    var rgbSlidersHtml =
      '<div class="av-rgb-editor">' +
        '<div class="av-rgb-top">' +
          '<input type="color" id="avDyeColorPicker" value="' + esc(curChHex) + '" aria-label="채널 색상 선택" />' +
          '<input type="text" id="avDyeHexInput" class="text-input av-hex-input" value="' + esc(curChHex) + '" maxlength="7" aria-label="HEX 직접 입력" />' +
          '<span class="av-harmony-row">' +
            '<small>톤온톤</small>' +
            toneHexes.map(function (hx) { return '<button type="button" class="av-pal-sw is-mini" data-av-action="apply-dye" data-hex="' + esc(hx) + '" title="톤온톤 ' + esc(hx) + '" style="background:' + esc(hx) + ';"></button>'; }).join("") +
            '<small>보색</small>' +
            '<button type="button" class="av-pal-sw is-mini" data-av-action="apply-dye" data-hex="' + esc(compHex) + '" title="보색 ' + esc(compHex) + '" style="background:' + esc(compHex) + ';"></button>' +
          "</span>" +
        "</div>" +
        '<div class="av-rgb-sliders">' +
          '<label>R <input type="range" min="0" max="255" value="' + curRgb.r + '" data-av-rgb="r" /> <em id="avRgbValR">' + curRgb.r + "</em></label>" +
          '<label>G <input type="range" min="0" max="255" value="' + curRgb.g + '" data-av-rgb="g" /> <em id="avRgbValG">' + curRgb.g + "</em></label>" +
          '<label>B <input type="range" min="0" max="255" value="' + curRgb.b + '" data-av-rgb="b" /> <em id="avRgbValB">' + curRgb.b + "</em></label>" +
        "</div>" +
      "</div>";''',
        "sim.renderHtml.dyeUpgrades",
    )

    src = replace_exact(
        src,
        '''                '<button type="button" class="btn btn-sm' + (_state.showColorFinder ? " btn-primary" : "") + '" data-av-action="toggle-finder">색상 찾기</button>' +
                '<button type="button" class="btn btn-sm" data-av-action="clear-all-dyes">전부 지우기</button>' +
              "</div>" +
            "</div>" +
            '<div class="av-dye-channels">' + channelBtns + "</div>" +
            '<div class="av-palette-grid">' + paletteHtml + "</div>" +''',
        '''                '<button type="button" class="btn btn-sm" data-av-action="copy-rgb-recipe">RGB 레시피 복사</button>' +
                '<button type="button" class="btn btn-sm' + (_state.showColorFinder ? " btn-primary" : "") + '" data-av-action="toggle-finder">색상 찾기</button>' +
                '<button type="button" class="btn btn-sm" data-av-action="clear-all-dyes">전부 지우기</button>' +
              "</div>" +
            "</div>" +
            '<div class="av-dye-channels">' + channelBtns + "</div>" +
            rgbSlidersHtml +
            '<div class="av-dye-grp-bar">' + presetGroupChips + "</div>" +
            '<div class="av-palette-grid">' + paletteHtml + "</div>" +''',
        "sim.renderHtml.dyePanelInject",
    )

    # 8) Partial update helper for #avPartSearch (Korean IME fix!)
    src = replace_exact(
        src,
        '''  function renderOutfitsPanel() {''',
        '''  function buildPartsHtmlOnly() {
    if (_state.showMyOutfits) return renderOutfitsPanel();
    var parts = getPartsForSlot(_state.activeSlot, _state.charId);
    var equippedCur = _state.equipped[_state.activeSlot];
    if (parts.length === 0) {
      return '<div class="items-empty">이 부위에 표시할 로컬 리소스가 없습니다.<br><small>위 <strong>로컬 스프라이트 업로드</strong> 버튼으로 투명 PNG/WebP를 직접 올려 착용해보세요.</small></div>';
    }
    return '<div class="av-part-grid">' + parts.map(function (it) {
      var isEq = equippedCur && equippedCur.id === it.id;
      var isOwned = _state.ownedIds.indexOf(it.id) >= 0;
      var pSrc = safeImgSrc(it.icon);
      var isSp = isWearableSprite(_state.activeSlot, it);
      return (
        '<div class="av-part-card' + (isEq ? " is-active" : "") + '" data-av-action="equip-part" data-id="' + esc(it.id) + '">' +
          '<button type="button" class="av-own-btn' + (isOwned ? " is-owned" : "") + '" data-av-action="toggle-own" data-id="' + esc(it.id) + '" title="보유 체크">✔</button>' +
          '<div class="av-part-img">' +
            (pSrc ? '<img src="' + esc(pSrc) + '" alt="' + esc(it.name) + '" loading="lazy" />' : '<span class="slot-emblem">◇</span>') +
            (isSp ? '<span class="av-sprite-tag">SP</span>' : (it.isNew ? '<span class="upd-new-badge cos-card-new">NEW</span>' : "")) +
          "</div>" +
          '<div class="av-part-name">' + esc(it.name) + "</div>" +
        "</div>"
      );
    }).join("") + "</div>";
  }

  function updatePartsListOnly() {
    if (typeof document === "undefined") return false;
    var scrollEl = document.querySelector(".av-parts-scroll");
    if (!scrollEl) return false;
    scrollEl.innerHTML = buildPartsHtmlOnly();
    return true;
  }

  function renderOutfitsPanel() {''',
        "sim.updatePartsListOnly",
    )

    # 9) Click handlers for set-dir, set-dye-group, copy-rgb-recipe, clear-local-mask
    src = replace_exact(
        src,
        '''    if (act === "set-stage-mode") { setStageMode(btn.dataset.mode); }''',
        '''    if (act === "set-stage-mode") { setStageMode(btn.dataset.mode); }
    else if (act === "set-dir") { setDirection(btn.dataset.dir); }
    else if (act === "set-dye-group") { _state.dyePresetGroup = btn.dataset.group || "전체"; }
    else if (act === "clear-local-mask") { _state.localTestBase = ""; _state.localTestMask = ""; _onToast("로컬 Base/Mask 테스트를 초기화했습니다."); }
    else if (act === "copy-rgb-recipe") {
      var chMeta = getCharMeta(_state.charId);
      var recipe = global.TWDyeEngine ? global.TWDyeEngine.formatInGameRecipeText(_state.dyes, chMeta && chMeta.name) : JSON.stringify(_state.dyes);
      if (global.navigator && global.navigator.clipboard && global.navigator.clipboard.writeText) {
        global.navigator.clipboard.writeText(recipe).then(function () { _onToast("RGB 염색 레시피를 복사했습니다.", "success"); }).catch(function () { if (global.prompt) global.prompt("염색 레시피:", recipe); });
      } else if (global.prompt) {
        global.prompt("염색 레시피:", recipe);
      }
      return true;
    }''',
        "sim.handleClick.newActions",
    )

    # 10) Input handlers: Korean IME partial update + RGB sliders + HEX input
    src = replace_exact(
        src,
        '''  function handleInput(e, rerender) {
    if (e.target.id === "avPartSearch") {
      var p = e.target.selectionStart;
      _state.search = e.target.value;
      rerender();
      var el = document.getElementById("avPartSearch");
      if (el) { el.focus(); try { el.setSelectionRange(p, p); } catch (_) {} }
      return true;
    }''',
        '''  function handleInput(e, rerender) {
    if (e.target.id === "avPartSearch") {
      _state.search = e.target.value;
      if (!updatePartsListOnly()) rerender();
      return true;
    }
    if (e.target.id === "avDyeColorPicker") {
      setDye(_state.activeDyeChannel, e.target.value);
      rerender();
      return true;
    }
    if (e.target.id === "avDyeHexInput") {
      if (hexToRgb(e.target.value)) {
        setDye(_state.activeDyeChannel, e.target.value);
        if (_state.stageMode === "canvas") drawFrame(performance.now ? performance.now() : Date.now());
      }
      return true;
    }
    if (e.target.dataset && e.target.dataset.avRgb) {
      var comp = e.target.dataset.avRgb;
      var curHex = _state.dyes[_state.activeDyeChannel] || "#5D87C9";
      var rgb = hexToRgb(curHex) || { r: 93, g: 135, b: 201 };
      rgb[comp] = Math.max(0, Math.min(255, Math.round(Number(e.target.value) || 0)));
      var nextHex = global.TWDyeEngine ? global.TWDyeEngine.rgbToHex(rgb.r, rgb.g, rgb.b) : curHex;
      setDye(_state.activeDyeChannel, nextHex);
      var lblEl = document.getElementById("avRgbVal" + comp.toUpperCase());
      if (lblEl) lblEl.textContent = String(rgb[comp]);
      var hxEl = document.getElementById("avDyeHexInput");
      if (hxEl) hxEl.value = nextHex;
      var cpEl = document.getElementById("avDyeColorPicker");
      if (cpEl) cpEl.value = nextHex;
      if (_state.stageMode === "canvas") drawFrame(performance.now ? performance.now() : Date.now());
      return true;
    }''',
        "sim.handleInput.imeAndRgb",
    )

    # 11) Change handlers: Local Base/Mask PNG upload
    src = replace_exact(
        src,
        '''    if (e.target.id === "avShowIconsToggle") { _state.showIconsOnCanvas = Boolean(e.target.checked); rerender(); return true; }''',
        '''    if (e.target.id === "avShowIconsToggle") { _state.showIconsOnCanvas = Boolean(e.target.checked); rerender(); return true; }
    if (e.target.id === "avTestBaseInput" || e.target.id === "avTestMaskInput") {
      var tf = e.target.files && e.target.files[0];
      var isMask = e.target.id === "avTestMaskInput";
      e.target.value = "";
      if (!tf) return true;
      var tr = new FileReader();
      tr.onload = function (ev) {
        if (isMask) _state.localTestMask = ev.target.result;
        else _state.localTestBase = ev.target.result;
        _state.stageMode = "canvas";
        if (global.TWDyeEngine) global.TWDyeEngine.clearCache();
        _onToast((isMask ? "4채널 Mask PNG" : "Base PNG") + " 로드 완료 — 염색 슬라이더로 즉시 테스트하세요!", "success");
        rerender();
      };
      tr.readAsDataURL(tf);
      return true;
    }''',
        "sim.handleChange.localMask",
    )

    # 12) Export setDirection & getSupportedDirections on TWAvatarSim
    src = replace_exact(
        src,
        '''    setStageMode: setStageMode,''',
        '''    setStageMode: setStageMode,
    setDirection: setDirection,
    getSupportedDirections: getSupportedDirections,''',
        "sim.exports.dir",
    )

    p.write_text(src, encoding="utf-8")
    print("OK: js/sim-avatar.js upgraded for Step 7-A")


def patch_style_css() -> None:
    p = ROOT / "css" / "style.css"
    src = p.read_text(encoding="utf-8")
    marker = "/* === Step 7-A: Webdoala Dye Engine & Direction Controls === */"
    if marker in src:
        print("OK: css/style.css already has Step 7-A styles")
        return
    css_add = f"""

{marker}
.av-dir-group {{
  display: inline-flex;
  gap: 4px;
}}
.av-rgb-editor {{
  margin: 8px 0;
  padding: 9px 11px;
  border-radius: 9px;
  border: 1px solid var(--border, #cbd5e1);
  background: var(--soft, rgba(148, 163, 184, 0.08));
}}
.av-rgb-top {{
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
  margin-bottom: 7px;
}}
.av-hex-input {{
  width: 88px;
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 12px;
  text-transform: uppercase;
}}
.av-harmony-row {{
  display: inline-flex;
  align-items: center;
  gap: 5px;
  font-size: 11px;
  color: var(--muted, #64748b);
}}
.av-pal-sw.is-mini {{
  width: 18px;
  height: 18px;
  border-radius: 5px;
}}
.av-rgb-sliders {{
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 8px;
}}
.av-rgb-sliders label {{
  display: flex;
  align-items: center;
  gap: 5px;
  font-size: 11.5px;
  font-weight: 700;
}}
.av-rgb-sliders input[type="range"] {{ flex: 1; min-width: 0; }}
.av-rgb-sliders em {{ font-style: normal; width: 26px; text-align: right; font-size: 11px; color: var(--muted, #64748b); }}
.av-dye-grp-bar {{
  display: flex;
  gap: 5px;
  flex-wrap: wrap;
  margin-bottom: 7px;
}}
.av-dye-grp-chip {{
  font-size: 11px;
  font-weight: 600;
  padding: 3px 8px;
  border-radius: 999px;
  border: 1px solid var(--border, #cbd5e1);
  background: transparent;
  color: var(--muted, #64748b);
  cursor: pointer;
}}
.av-dye-grp-chip.is-active {{
  background: var(--primary, #2563eb);
  color: #fff;
  border-color: var(--primary, #2563eb);
}}
@media (max-width: 768px) {{
  .av-rgb-sliders {{ grid-template-columns: 1fr; }}
}}
"""
    p.write_text(src + css_add, encoding="utf-8")
    print("OK: css/style.css appended Step 7-A styles")


def run_node_verifications() -> None:
    node_bin = shutil.which("node")
    if not node_bin:
        return
    verify_js = r'''
const fs = require("fs");
const vm = require("vm");
const path = require("path");

const root = process.argv[1];
const store = {};
const sandbox = {
  console, Math, Number, String, Boolean, Array, Object, Set, Map, Date, JSON, Intl, RegExp, Error, parseInt, parseFloat, isNaN, isFinite,
  localStorage: {
    getItem: (k) => (k in store ? store[k] : null),
    setItem: (k, v) => { store[k] = String(v); },
    removeItem: (k) => { delete store[k]; }
  },
  document: { getElementById: () => null, querySelector: () => null }
};
sandbox.window = sandbox;
sandbox.global = sandbox;

for (const rel of [
  "data/avatar-sim-manifest.data.js",
  "data/cosmetics.data.js",
  "js/dye-engine.js",
  "js/sim-avatar.js"
]) {
  vm.runInNewContext(fs.readFileSync(path.join(root, rel), "utf8"), sandbox, { filename: rel });
}

const DE = sandbox.TWDyeEngine;
const AV = sandbox.TWAvatarSim;
const man = sandbox.TW_FALLBACK_DATA.avatarSimManifest;
AV.init({ manifest: man, cosmetics: sandbox.TW_FALLBACK_DATA.cosmetics });

// C1: 4-channel mask pixel classification + RGB/HEX + harmony + recipe
const c1 = {
  red: DE.classifyMaskPixel(255, 0, 0, 255),
  green: DE.classifyMaskPixel(0, 255, 0, 255),
  blue: DE.classifyMaskPixel(0, 0, 255, 255),
  cyan: DE.classifyMaskPixel(0, 255, 255, 255),
  skinUnmasked: DE.classifyMaskPixel(0, 0, 0, 255),
  comp: DE.getComplementaryHex("#FF0000"),
  tonesCount: DE.getToneOnToneHexes("#5D87C9").length,
  recipeHasRgb: DE.formatInGameRecipeText({ "옷": "#FF0000" }, "루시안").includes("R:255, G:0, B:0")
};
c1.ok = c1.red === "옷" && c1.green === "벨트·구두" && c1.blue === "바지" && c1.cyan === "헤어" && c1.skinUnmasked === null && c1.comp === "#00FFFF" && c1.tonesCount === 4 && c1.recipeHasRgb;

// C2: Manifest v2 weaponTypes corrections
const findChar = (nm) => man.characters.find((c) => c.name === nm);
const c2 = {
  schemaVersion: man.schemaVersion,
  lucian: findChar("루시안").weaponTypes,
  isaac: findChar("이자크").weaponTypes,
  roamini: findChar("로아미니").weaponTypes,
  anais: findChar("아나이스").weaponTypes
};
c2.ok = c2.schemaVersion === 2 && c2.lucian.join(",") === "세검,장검,평도" && c2.isaac.join(",") === "클로,카라" && c2.roamini.join(",") === "셉터,핸드벨" && c2.anais.includes("토템");

// C3: Direction S -> N Z-Order flip (back layer moves from 10 to 90)
AV.setDirection("S");
const zS = AV.getDefaultSlotZ("back");
AV.setDirection("N");
const zN = AV.getDefaultSlotZ("back");
const c3 = { backZ_S: zS, backZ_N: zN, ok: zS === 10 && zN === 90 };

// C4: Legacy v1 outfit import compatibility (uses offsets, no direction)
AV.importOutfitCode(JSON.stringify({
  type: "tw-db-outfit",
  version: 1,
  charId: "1_Boris",
  equipped: {},
  offsets: { head: { x: 12, y: -8, scale: 1.2 } },
  dyes: { "옷": "#1E2128" }
}));
const stAfter = AV.getState();
const tHead = AV.getLayerTransform("head");
const c4 = {
  charId: stAfter.charId,
  directionDefault: stAfter.direction,
  headTransform: { x: tHead.x, y: tHead.y, scale: tHead.scale },
  ok: stAfter.charId === "1_Boris" && stAfter.direction === "S" && tHead.x === 12 && tHead.y === -8
};

console.log(JSON.stringify({ C1_dyeEngine: c1, C2_manifestV2: c2, C3_dirZOrder: c3, C4_v1Compat: c4 }, null, 2));
'''
    res = subprocess.run([node_bin, "-e", verify_js, str(ROOT)], capture_output=True, text=True)
    if res.returncode != 0:
        print("VERIFY ERROR:", res.stderr, file=sys.stderr)
        sys.exit(1)
    print("\n=== Step 7-A 자동 검증 결과 (C1~C4) ===")
    print(res.stdout.strip())


def main() -> int:
    try:
        patch_manifest_json()
        patch_index_html()
        patch_sim_avatar_js()
        patch_style_css()
        sync_res = subprocess.run([sys.executable, str(ROOT / "scripts" / "sync_data_js.py")], capture_output=True, text=True)
        if sync_res.returncode != 0:
            print("SYNC ERROR:", sync_res.stderr, file=sys.stderr)
            return 1
        print(sync_res.stdout.strip())
        run_node_verifications()
    except Exception as exc:
        print(f"ERROR: {exc}", file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main())