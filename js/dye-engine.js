/* TalesWeaver DB - Step 7-A: 4-Channel Mask Real-Time RGB Dye Engine
 * Luminance-preserving pixel-level recoloring with LRU cache (60 entries).
 * Build-free ES5 global script (window.TWDyeEngine) compatible with file:// and static hosting.
 */
(function (global) {
  "use strict";

  var MAX_CACHE = 60;
  var _cache = {};
  var _cacheOrder = [];

  function clampByte(n) {
    var v = Math.round(Number(n) || 0);
    return v < 0 ? 0 : (v > 255 ? 255 : v);
  }

  function hexToRgb(hex) {
    var m = String(hex || "").trim().match(/^#?([0-9a-f]{6})$/i);
    if (!m) return null;
    var n = parseInt(m[1], 16);
    return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
  }

  function rgbToHex(r, g, b) {
    function to2(v) {
      var s = clampByte(v).toString(16).toUpperCase();
      return s.length === 1 ? "0" + s : s;
    }
    return "#" + to2(r) + to2(g) + to2(b);
  }

  function rgbToHsl(r, g, b) {
    var rn = clampByte(r) / 255;
    var gn = clampByte(g) / 255;
    var bn = clampByte(b) / 255;
    var max = Math.max(rn, gn, bn);
    var min = Math.min(rn, gn, bn);
    var h = 0, s = 0, l = (max + min) / 2;
    if (max !== min) {
      var d = max - min;
      s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
      if (max === rn) h = (gn - bn) / d + (gn < bn ? 6 : 0);
      else if (max === gn) h = (bn - rn) / d + 2;
      else h = (rn - gn) / d + 4;
      h /= 6;
    }
    return { h: h * 360, s: s, l: l };
  }

  function hslToRgb(h, s, l) {
    var hn = (((Number(h) || 0) % 360) + 360) % 360 / 360;
    var sn = Math.max(0, Math.min(1, Number(s) || 0));
    var ln = Math.max(0, Math.min(1, Number(l) || 0));
    if (sn === 0) {
      var gray = Math.round(ln * 255);
      return { r: gray, g: gray, b: gray };
    }
    function hue2rgb(p, q, t) {
      if (t < 0) t += 1;
      if (t > 1) t -= 1;
      if (t < 1 / 6) return p + (q - p) * 6 * t;
      if (t < 1 / 2) return q;
      if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
      return p;
    }
    var q = ln < 0.5 ? ln * (1 + sn) : ln + sn - ln * sn;
    var p = 2 * ln - q;
    return {
      r: Math.round(hue2rgb(p, q, hn + 1 / 3) * 255),
      g: Math.round(hue2rgb(p, q, hn) * 255),
      b: Math.round(hue2rgb(p, q, hn - 1 / 3) * 255)
    };
  }

  function getComplementaryHex(hex) {
    var rgb = hexToRgb(hex);
    if (!rgb) return "#38BDF8";
    var hsl = rgbToHsl(rgb.r, rgb.g, rgb.b);
    var comp = hslToRgb(hsl.h + 180, hsl.s, hsl.l);
    return rgbToHex(comp.r, comp.g, comp.b);
  }

  function getToneOnToneHexes(hex) {
    var rgb = hexToRgb(hex);
    if (!rgb) return [];
    var hsl = rgbToHsl(rgb.r, rgb.g, rgb.b);
    var deltas = [-0.22, -0.10, 0.12, 0.24];
    var out = [];
    for (var i = 0; i < deltas.length; i++) {
      var nl = Math.max(0.08, Math.min(0.94, hsl.l + deltas[i]));
      var c = hslToRgb(hsl.h, Math.max(0.08, hsl.s * (deltas[i] > 0 ? 0.92 : 1.05)), nl);
      var hx = rgbToHex(c.r, c.g, c.b);
      if (out.indexOf(hx) < 0) out.push(hx);
    }
    return out;
  }

  function formatInGameRecipeText(dyes, charName) {
    var d = dyes && typeof dyes === "object" ? dyes : {};
    var channels = ["옷", "벨트·구두", "바지", "헤어"];
    var lines = ["[테일즈위버 염색 레시피" + (charName ? " · " + charName : "") + "]"];
    var hasAny = false;
    channels.forEach(function (ch) {
      var hx = d[ch];
      var rgb = hexToRgb(hx);
      if (rgb) {
        hasAny = true;
        lines.push("- " + ch + ": " + hx.toUpperCase() + " (R:" + rgb.r + ", G:" + rgb.g + ", B:" + rgb.b + ")");
      } else {
        lines.push("- " + ch + ": 기본색");
      }
    });
    if (!hasAny) lines.push("(적용된 염색 없음)");
    return lines.join("\n");
  }

  /**
   * Classify a 4-channel mask pixel into dye channel name or null (preserve skin/outline).
   * Red -> "옷", Green -> "벨트·구두", Blue -> "바지", Cyan/Yellow -> "헤어"
   */
  function classifyMaskPixel(r, g, b, a) {
    if (a < 128) return null;
    if (r >= 150 && g <= 105 && b <= 105) return "옷";
    if (g >= 150 && r <= 105 && b <= 105) return "벨트·구두";
    if (b >= 150 && r <= 105 && g <= 105) return "바지";
    if ((g >= 150 && b >= 150 && r <= 105) || (r >= 150 && g >= 150 && b <= 105)) return "헤어";
    return null;
  }

  function blendChannelWithLuminance(targetComp, lum) {
    // Hard-light / overlay luminance transfer keeps shadows dark and highlights bright
    if (lum <= 0.5) {
      return clampByte(targetComp * (lum * 2));
    }
    var t = (lum - 0.5) * 2;
    return clampByte(targetComp + (255 - targetComp) * t);
  }

  function getCache(key) {
    if (!_cache[key]) return null;
    var idx = _cacheOrder.indexOf(key);
    if (idx >= 0) {
      _cacheOrder.splice(idx, 1);
      _cacheOrder.push(key);
    }
    return _cache[key];
  }

  function setCache(key, canvas) {
    if (_cache[key]) {
      getCache(key);
      _cache[key] = canvas;
      return;
    }
    _cache[key] = canvas;
    _cacheOrder.push(key);
    while (_cacheOrder.length > MAX_CACHE) {
      var oldest = _cacheOrder.shift();
      delete _cache[oldest];
    }
  }

  function clearCache() {
    _cache = {};
    _cacheOrder = [];
  }

  function buildDyeSig(channelHexMap) {
    var map = channelHexMap && typeof channelHexMap === "object" ? channelHexMap : {};
    var keys = Object.keys(map).sort();
    return keys.map(function (k) { return k + ":" + String(map[k] || "").toUpperCase(); }).join("|");
  }

  /**
   * Render a recolored offscreen canvas for baseImg using optional 4-channel maskImg.
   * Falls back cleanly if maskImg is absent or if CORS blocks getImageData.
   */
  function renderMaskedSprite(baseImg, maskImg, channelHexMap, opts) {
    if (!baseImg || typeof document === "undefined") return baseImg;
    var options = opts || {};
    var dyes = channelHexMap && typeof channelHexMap === "object" ? channelHexMap : {};
    var dyeRgbMap = {};
    var activeChannels = 0;
    Object.keys(dyes).forEach(function (ch) {
      var rgb = hexToRgb(dyes[ch]);
      if (rgb) {
        dyeRgbMap[ch] = rgb;
        activeChannels++;
      }
    });
    if (activeChannels === 0) return baseImg;

    var w = Math.max(1, Math.round(options.width || baseImg.naturalWidth || baseImg.width || 1));
    var h = Math.max(1, Math.round(options.height || baseImg.naturalHeight || baseImg.height || 1));
    var hasMask = Boolean(maskImg && (maskImg._loaded || maskImg.complete) && !maskImg._error && (maskImg.naturalWidth || maskImg.width) > 0);
    var cacheKey = [
      options.cacheId || baseImg.src || "base",
      hasMask ? (maskImg.src || "mask") : "nomask",
      w + "x" + h,
      buildDyeSig(dyes)
    ].join("#");

    var cached = getCache(cacheKey);
    if (cached) return cached;

    var outCanvas = document.createElement("canvas");
    outCanvas.width = w;
    outCanvas.height = h;
    var octx = outCanvas.getContext("2d");
    octx.clearRect(0, 0, w, h);
    octx.drawImage(baseImg, 0, 0, w, h);

    if (hasMask) {
      try {
        var maskCanvas = document.createElement("canvas");
        maskCanvas.width = w;
        maskCanvas.height = h;
        var mctx = maskCanvas.getContext("2d");
        mctx.clearRect(0, 0, w, h);
        mctx.drawImage(maskImg, 0, 0, w, h);

        var baseImgData = octx.getImageData(0, 0, w, h);
        var maskImgData = mctx.getImageData(0, 0, w, h);
        var bd = baseImgData.data;
        var md = maskImgData.data;

        for (var i = 0; i < bd.length; i += 4) {
          if (bd[i + 3] === 0) continue;
          var chName = classifyMaskPixel(md[i], md[i + 1], md[i + 2], md[i + 3]);
          if (!chName || !dyeRgbMap[chName]) continue;
          var lum = (0.299 * bd[i] + 0.587 * bd[i + 1] + 0.114 * bd[i + 2]) / 255;
          var tgt = dyeRgbMap[chName];
          bd[i] = blendChannelWithLuminance(tgt.r, lum);
          bd[i + 1] = blendChannelWithLuminance(tgt.g, lum);
          bd[i + 2] = blendChannelWithLuminance(tgt.b, lum);
        }
        octx.putImageData(baseImgData, 0, 0);
        setCache(cacheKey, outCanvas);
        return outCanvas;
      } catch (_) {
        // Fallback below if canvas tainted by CORS
      }
    }

    // Fallback (no mask): soft tint with primary channel color
    var fallbackChannel = options.fallbackChannel || "옷";
    var fallbackHex = dyes[fallbackChannel] || dyes[Object.keys(dyeRgbMap)[0]];
    if (fallbackHex) {
      octx.globalCompositeOperation = "source-atop";
      octx.fillStyle = fallbackHex;
      octx.globalAlpha = Number.isFinite(options.fallbackAlpha) ? options.fallbackAlpha : 0.42;
      octx.fillRect(0, 0, w, h);
      octx.globalAlpha = 1;
      octx.globalCompositeOperation = "source-over";
    }
    setCache(cacheKey, outCanvas);
    return outCanvas;
  }

  global.TWDyeEngine = {
    MAX_CACHE: MAX_CACHE,
    hexToRgb: hexToRgb,
    rgbToHex: rgbToHex,
    getComplementaryHex: getComplementaryHex,
    getToneOnToneHexes: getToneOnToneHexes,
    formatInGameRecipeText: formatInGameRecipeText,
    classifyMaskPixel: classifyMaskPixel,
    renderMaskedSprite: renderMaskedSprite,
    clearCache: clearCache,
    getCacheSize: function () { return _cacheOrder.length; }
  };
})(window);