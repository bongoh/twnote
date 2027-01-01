// TW avatar compositor for the browser: a port of src/avatarlib.py (plan / compose_layers / render) that works on
// the files written by src/tw_webexport.py (+ src/tw_webbundle.py).  No framework; everything is plain functions on a
// shared `TW` object.
//
//   TW.load(baseUrl)                         -> boot.json (or index.json + extras.json + dyes)
//   TW.loadChar(ci)                          -> chars/<ci>.json (cached)
//   TW.prepare(pose)                         -> fetches every animation and texture the pose needs
//   TW.compose(pose, tick)                   -> [{z, pri, ei, img, sx, sy, w, h, x, y, flip, tag, blend}]
//   TW.render(canvas, pose, tick, opts)      -> draws one frame (centered like the desktop app)
//   TW.maxDuration(pose), TW.frameTimes(pose)
//
// pose = {char, motion, dir, hair, dye (0 = none, 1-6), items: [...], hairMode: 'all'|'front'|'back'|'none', hidden: Set,
//         eye (컬러렌즈 style: data ids 2-6, the page shows 1-5; 0 = none), eyeDye / lipDye (index into facedye lens[eye] / lip, -1 = 기본색), lip (bool)}
'use strict';
var __awaiter = (this && this.__awaiter) || function (thisArg, _arguments, P, generator) {
    function adopt(value) { return value instanceof P ? value : new P(function (resolve) { resolve(value); }); }
    return new (P || (P = Promise))(function (resolve, reject) {
        function fulfilled(value) { try { step(generator.next(value)); } catch (e) { reject(e); } }
        function rejected(value) { try { step(generator["throw"](value)); } catch (e) { reject(e); } }
        function step(result) { result.done ? resolve(result.value) : adopt(result.value).then(fulfilled, rejected); }
        step((generator = generator.apply(thisArg, _arguments || [])).next());
    });
};
var __generator = (this && this.__generator) || function (thisArg, body) {
    var _ = { label: 0, sent: function() { if (t[0] & 1) throw t[1]; return t[1]; }, trys: [], ops: [] }, f, y, t, g = Object.create((typeof Iterator === "function" ? Iterator : Object).prototype);
    return g.next = verb(0), g["throw"] = verb(1), g["return"] = verb(2), typeof Symbol === "function" && (g[Symbol.iterator] = function() { return this; }), g;
    function verb(n) { return function (v) { return step([n, v]); }; }
    function step(op) {
        if (f) throw new TypeError("Generator is already executing.");
        while (g && (g = 0, op[0] && (_ = 0)), _) try {
            if (f = 1, y && (t = op[0] & 2 ? y["return"] : op[0] ? y["throw"] || ((t = y["return"]) && t.call(y), 0) : y.next) && !(t = t.call(y, op[1])).done) return t;
            if (y = 0, t) op = [op[0] & 2, t.value];
            switch (op[0]) {
                case 0: case 1: t = op; break;
                case 4: _.label++; return { value: op[1], done: false };
                case 5: _.label++; y = op[1]; op = [0]; continue;
                case 7: op = _.ops.pop(); _.trys.pop(); continue;
                default:
                    if (!(t = _.trys, t = t.length > 0 && t[t.length - 1]) && (op[0] === 6 || op[0] === 2)) { _ = 0; continue; }
                    if (op[0] === 3 && (!t || (op[1] > t[0] && op[1] < t[3]))) { _.label = op[1]; break; }
                    if (op[0] === 6 && _.label < t[1]) { _.label = t[1]; t = op; break; }
                    if (t && _.label < t[2]) { _.label = t[2]; _.ops.push(op); break; }
                    if (t[2]) _.ops.pop();
                    _.trys.pop(); continue;
            }
            op = body.call(thisArg, _);
        } catch (e) { op = [6, e]; y = 0; } finally { f = t = 0; }
        if (op[0] & 5) throw op[1]; return { value: op[0] ? op[1] : void 0, done: true };
    }
};
var __read = (this && this.__read) || function (o, n) {
    var m = typeof Symbol === "function" && o[Symbol.iterator];
    if (!m) return o;
    var i = m.call(o), r, ar = [], e;
    try {
        while ((n === void 0 || n-- > 0) && !(r = i.next()).done) ar.push(r.value);
    }
    catch (error) { e = { error: error }; }
    finally {
        try {
            if (r && !r.done && (m = i["return"])) m.call(i);
        }
        finally { if (e) throw e.error; }
    }
    return ar;
};
var __values = (this && this.__values) || function(o) {
    var s = typeof Symbol === "function" && Symbol.iterator, m = s && o[s], i = 0;
    if (m) return m.call(o);
    if (o && typeof o.length === "number") return {
        next: function () {
            if (o && i >= o.length) o = void 0;
            return { value: o && o[i++], done: !o };
        }
    };
    throw new TypeError(s ? "Object is not iterable." : "Symbol.iterator is not defined.");
};
var __spreadArray = (this && this.__spreadArray) || function (to, from, pack) {
    if (pack || arguments.length === 2) for (var i = 0, l = from.length, ar; i < l; i++) {
        if (ar || !(i in from)) {
            if (!ar) ar = Array.prototype.slice.call(from, 0, i);
            ar[i] = from[i];
        }
    }
    return to.concat(ar || Array.prototype.slice.call(from));
};
var TW = (function () {
    var S = { base: '', ver: 0, verP: null, index: null, extras: null, chars: {}, anims: {}, texs: {}, tm: {}, pending: {}, dye: { styles: {}, tex: [] }, dyeTex: new Set(), cdye: { items: {}, tex: [] },
        tdb: null, tdbSheet: null,
        alt: '', altAnims: new Set(), altTexs: new Set(), altKeys: [], generic: new Set(),
        sign: '', passP: null, passAt: 0, passTimer: 0 }; // sign · passP · passAt · passTimer: 애니메이션 · 아틀라스 파일 출입증 (pass()). alt · altAnims · altTexs · altKeys: 숨긴 아이템 묶음 (mergeBundle)
    var v = function () { return '?v=' + S.ver; }; // data version (version.json): changes on every TW_WebExport run
    // 사이트에서 부르는 캐릭터 이름 (게임 자료 이름 → 사이트 이름). load() 가 index 의 이름을 이것으로 바꾼다
    var CHAR_RENAME = { '아나벨': '아나이스' };
    var charName = function (name) { return CHAR_RENAME[name] || name; };
    var ext = function () { return (S.index && S.index.img_ext) || '.png'; }; // image format of atlases / icon sheets (index.json img_ext)
    // CDN 파일의 브라우저 캐시 세대(cg=): 브라우저가 쓸 수 없는 사본(CORS 머리 없는 캐시)을 들고 있을 때 올린다
    var CG = 'cg=2';
    var bust = function (url) { return url + (url.includes('?') ? '&' : '?') + CG; };
    // 애니메이션 · 아틀라스 파일 출입증 (api/sim-pass.mjs, 없으면 CloudFront 가 403). 같은 주소(/_cdn/avatar-sim/)면 서명 쿠키를 첫 애니메이션 전 · 50분마다 · 파일이 거절될 때 받고,
    // 다른 origin(관리자 페이지)은 쿠키를 못 써 setSign('Policy=..&Signature=..&Key-Pair-Id=..') 로 쿼리에 붙인다
    var PASS_URL = '/api/sim-pass', PASS_EVERY = 50 * 60 * 1000, PASS_RETRY = 60 * 1000;
    var ownData = function (b) { try {
        var u = new URL(b, location.href);
        return u.origin === location.origin && u.pathname.startsWith('/_cdn/');
    }
    catch (e) {
        return false;
    } };
    function pass(force) {
        if (!ownData(S.base))
            return Promise.resolve();
        // a refused file asks again, but not more often than once a minute (a file that does not exist is refused too)
        if (S.passP && !(force && Date.now() - S.passAt > PASS_RETRY))
            return S.passP;
        S.passAt = Date.now();
        S.passP = fetch(PASS_URL, { credentials: 'same-origin', cache: 'no-store' }).then(function (r) { return (r.ok ? r.json() : null); }).catch(function () { return null; });
        if (!S.passTimer)
            S.passTimer = setInterval(function () { S.passAt = 0; S.passP = null; pass(); }, PASS_EVERY);
        return S.passP;
    }
    var setSign = function (q) { S.sign = String(q || '').replace(/^[?&]+/, ''); };
    var signed = function (url) { return (S.sign ? url + (url.includes('?') ? '&' : '?') + S.sign : url); };
    function getJSON(url) {
        return __awaiter(this, void 0, void 0, function () {
            var r, e_1, at;
            return __generator(this, function (_a) {
                switch (_a.label) {
                    case 0:
                        _a.trys.push([0, 2, , 4]);
                        return [4 /*yield*/, fetch(bust(url), { cache: /[?&]v=[1-9]/.test(url) ? 'force-cache' : 'no-cache' })];
                    case 1:
                        r = _a.sent();
                        return [3 /*break*/, 4];
                    case 2:
                        e_1 = _a.sent();
                        return [4 /*yield*/, fetch(bust(url), { cache: 'reload' })];
                    case 3:
                        r = _a.sent();
                        return [3 /*break*/, 4];
                    case 4:
                        if (!(r.status === 403 && ownData(url))) return [3 /*break*/, 7];
                        at = S.passAt;
                        return [4 /*yield*/, pass(true)];
                    case 5:
                        _a.sent();
                        if (!(S.passAt !== at)) return [3 /*break*/, 7];
                        return [4 /*yield*/, fetch(bust(url), { cache: 'reload' })];
                    case 6:
                        r = _a.sent();
                        _a.label = 7;
                    case 7:
                        if (!r.ok)
                            throw new Error(url + ': ' + r.status);
                        return [2 /*return*/, r.json()];
                }
            });
        });
    }
    function once(key, fn) {
        if (!S.pending[key])
            S.pending[key] = fn().finally(function () { delete S.pending[key]; });
        return S.pending[key];
    }
    // start-up: version.json is the one file the browser always asks about; the rest (boot.json = index, extras, dyes,
    // TalesDB icon list and sheet map in one file; chars/<n>.json with its icon map) carries ?v=<version> and comes from
    // the browser cache on a later visit. An export without boot.json (or no version): the separate files, revalidated.
    // setBase() starts version.json, so loadChar() can run alongside load().
    function setBase(base) {
        var b = base.replace(/\/?$/, '/');
        if (b !== S.base || !S.verP) {
            S.base = b;
            S.verP = getJSON(b + 'version.json').then(function (j) { return (S.ver = j.stamp || 0); }).catch(function () { return 0; });
        }
    }
    var ver = function () { return S.verP || Promise.resolve(0); };
    function load(base) {
        return __awaiter(this, void 0, void 0, function () {
            var vv, boot, _a, _b, index, extras, dye, cdye, bdye, fdye, _c, seen, _d, _e, id, p, _f, _g, c, _h, _j, t, _k, _l, t, _m, _o, t;
            var e_2, _p, e_3, _q, e_4, _r, e_5, _s, e_6, _t;
            return __generator(this, function (_u) {
                switch (_u.label) {
                    case 0:
                        setBase(base);
                        return [4 /*yield*/, ver()];
                    case 1:
                        vv = _u.sent();
                        if (!vv) return [3 /*break*/, 3];
                        return [4 /*yield*/, getJSON(S.base + 'boot.json?v=' + vv).catch(function () { return null; })];
                    case 2:
                        _a = _u.sent();
                        return [3 /*break*/, 4];
                    case 3:
                        _a = null;
                        _u.label = 4;
                    case 4:
                        boot = _a;
                        if (!(boot && boot.index && boot.extras)) return [3 /*break*/, 5];
                        _c = [boot.index, boot.extras, boot.hairdye, boot.costumedye, boot.basedye, boot.facedye];
                        return [3 /*break*/, 7];
                    case 5: return [4 /*yield*/, Promise.all([
                            getJSON(S.base + 'index.json'), getJSON(S.base + 'extras.json'),
                            getJSON(S.base + 'hairdye.json').catch(function () { return null; }), getJSON(S.base + 'costumedye.json').catch(function () { return null; }),
                            getJSON(S.base + 'basedye.json').catch(function () { return null; }), getJSON(S.base + 'facedye.json').catch(function () { return null; })
                        ])];
                    case 6:
                        _c = _u.sent();
                        _u.label = 7;
                    case 7:
                        _b = __read.apply(void 0, [_c, 6]), index = _b[0], extras = _b[1], dye = _b[2], cdye = _b[3], bdye = _b[4], fdye = _b[5];
                        if (boot) {
                            S.tdb = boot.tdbicons || null;
                            S.tdbSheet = boot.tdbsheet || null;
                        }
                        // 테일즈DB 그림 한 장에 게임 아이템이 둘 이상 이어지면(이름만 같은 다른 아이템) 번호가 작은 것만 그 그림을 쓰고 나머지는 게임 그림으로 그린다
                        if (S.tdb && S.tdb.icons) {
                            seen = new Set();
                            try {
                                for (_d = __values(Object.keys(S.tdb.icons).sort(function (a, b) { return a - b; })), _e = _d.next(); !_e.done; _e = _d.next()) {
                                    id = _e.value;
                                    p = S.tdb.icons[id];
                                    if (!seen.has(p)) {
                                        seen.add(p);
                                        continue;
                                    }
                                    delete S.tdb.icons[id];
                                    if (S.tdbSheet && S.tdbSheet.d)
                                        delete S.tdbSheet.d[id];
                                }
                            }
                            catch (e_2_1) { e_2 = { error: e_2_1 }; }
                            finally {
                                try {
                                    if (_e && !_e.done && (_p = _d.return)) _p.call(_d);
                                }
                                finally { if (e_2) throw e_2.error; }
                            }
                        }
                        try {
                            // 게임 자료의 '아나벨' 을 사이트 이름 '아나이스' 로 (옛 코디 look.char 는 TW.charName 으로 맞춘다)
                            for (_f = __values(index.chars || []), _g = _f.next(); !_g.done; _g = _f.next()) {
                                c = _g.value;
                                c.name = charName(c.name);
                            }
                        }
                        catch (e_3_1) { e_3 = { error: e_3_1 }; }
                        finally {
                            try {
                                if (_g && !_g.done && (_q = _f.return)) _q.call(_f);
                            }
                            finally { if (e_3) throw e_3.error; }
                        }
                        S.index = index;
                        S.extras = extras;
                        S.generic = new Set(index.generic_anims || []);
                        if (dye) {
                            S.dye = dye;
                            S.dyeTex = new Set(dye.tex);
                        } // no dye data: hair undyed
                        if (cdye) {
                            S.cdye = cdye;
                            try {
                                for (_h = __values(cdye.tex), _j = _h.next(); !_j.done; _j = _h.next()) {
                                    t = _j.value;
                                    S.dyeTex.add(t);
                                }
                            }
                            catch (e_4_1) { e_4 = { error: e_4_1 }; }
                            finally {
                                try {
                                    if (_j && !_j.done && (_r = _h.return)) _r.call(_h);
                                }
                                finally { if (e_4) throw e_4.error; }
                            }
                        } // no costume dye data
                        if (bdye) {
                            S.bdye = bdye;
                            try {
                                for (_k = __values(bdye.tex), _l = _k.next(); !_l.done; _l = _k.next()) {
                                    t = _l.value;
                                    S.dyeTex.add(t);
                                }
                            }
                            catch (e_5_1) { e_5 = { error: e_5_1 }; }
                            finally {
                                try {
                                    if (_l && !_l.done && (_s = _k.return)) _s.call(_k);
                                }
                                finally { if (e_5) throw e_5.error; }
                            }
                        } // no base outfit dye data
                        S.face = fdye || null;
                        if (fdye)
                            try {
                                for (_m = __values(fdye.tex), _o = _m.next(); !_o.done; _o = _m.next()) {
                                    t = _o.value;
                                    S.dyeTex.add(t);
                                }
                            }
                            catch (e_6_1) { e_6 = { error: e_6_1 }; }
                            finally {
                                try {
                                    if (_o && !_o.done && (_t = _m.return)) _t.call(_m);
                                }
                                finally { if (e_6) throw e_6.error; }
                            } // 립 / 컬러렌즈 (no data: not offered)
                        return [2 /*return*/, S.index];
                }
            });
        });
    }
    function loadChar(ci) {
        return __awaiter(this, void 0, void 0, function () {
            var _this = this;
            return __generator(this, function (_a) {
                if (S.chars[ci])
                    return [2 /*return*/, S.chars[ci]];
                return [2 /*return*/, once('char' + ci, function () { return __awaiter(_this, void 0, void 0, function () {
                        var vv, c, map, _a;
                        return __generator(this, function (_b) {
                            switch (_b.label) {
                                case 0: return [4 /*yield*/, ver()];
                                case 1:
                                    vv = _b.sent();
                                    return [4 /*yield*/, getJSON(S.base + 'chars/' + ci + '.json' + (vv ? '?v=' + vv : ''))];
                                case 2:
                                    c = _b.sent();
                                    _a = c.iconMap;
                                    if (_a) return [3 /*break*/, 4];
                                    return [4 /*yield*/, getJSON(S.base + 'icons/' + ci + '/map.json').catch(function () { return null; })];
                                case 3:
                                    _a = (_b.sent());
                                    _b.label = 4;
                                case 4:
                                    map = _a;
                                    c.iconMap = map || { i: {}, h: {}, stamp: 0 };
                                    c.pairItems = c.items.filter(function (it) { return it.pair; });
                                    c.items = c.items.filter(function (it) { return !it.pair; });
                                    indexItems(c);
                                    c.hairById = {};
                                    c.hair.forEach(function (h, i) { h.index = i; c.hairById[h.id] = h; });
                                    S.chars[ci] = c;
                                    return [2 /*return*/, c];
                            }
                        });
                    }); })];
            });
        });
    }
    function loadAnim(id) {
        return __awaiter(this, void 0, void 0, function () {
            var _this = this;
            return __generator(this, function (_a) {
                if (S.anims[id] !== undefined)
                    return [2 /*return*/, S.anims[id]];
                return [2 /*return*/, once('anim' + id, function () { return __awaiter(_this, void 0, void 0, function () {
                        var a, alt, urls, from, urls_1, urls_1_1, u, e_7, e_8_1, tid, tid;
                        var e_8, _a;
                        return __generator(this, function (_b) {
                            switch (_b.label) {
                                case 0: return [4 /*yield*/, ver()];
                                case 1:
                                    _b.sent();
                                    return [4 /*yield*/, pass()];
                                case 2:
                                    _b.sent();
                                    a = null;
                                    alt = S.alt, urls = [signed(S.base + 'anim/' + id + '.json' + v()), alt ? alt + 'anim/' + id + '.json' : null].filter(Boolean);
                                    if (alt && S.altAnims.has(+id))
                                        urls.reverse();
                                    from = '';
                                    _b.label = 3;
                                case 3:
                                    _b.trys.push([3, 10, 11, 12]);
                                    urls_1 = __values(urls), urls_1_1 = urls_1.next();
                                    _b.label = 4;
                                case 4:
                                    if (!!urls_1_1.done) return [3 /*break*/, 9];
                                    u = urls_1_1.value;
                                    _b.label = 5;
                                case 5:
                                    _b.trys.push([5, 7, , 8]);
                                    return [4 /*yield*/, getJSON(u)];
                                case 6:
                                    a = _b.sent();
                                    from = u;
                                    return [3 /*break*/, 9];
                                case 7:
                                    e_7 = _b.sent();
                                    a = null;
                                    return [3 /*break*/, 8];
                                case 8:
                                    urls_1_1 = urls_1.next();
                                    return [3 /*break*/, 4];
                                case 9: return [3 /*break*/, 12];
                                case 10:
                                    e_8_1 = _b.sent();
                                    e_8 = { error: e_8_1 };
                                    return [3 /*break*/, 12];
                                case 11:
                                    try {
                                        if (urls_1_1 && !urls_1_1.done && (_a = urls_1.return)) _a.call(urls_1);
                                    }
                                    finally { if (e_8) throw e_8.error; }
                                    return [7 /*endfinally*/];
                                case 12:
                                    // the texture frames this animation draws (tw_webbundle 't'): with them loadTex needs only the atlas image.
                                    // S.tm[tid] is the very object loadTex hands out as meta.f, so frames another animation brings in later show up
                                    if (a && a.t) {
                                        if (alt && from.startsWith(alt))
                                            for (tid in a.t)
                                                S.altTexs.add(+tid); // its atlases are in the bundle too
                                        for (tid in a.t)
                                            Object.assign(S.tm[tid] || (S.tm[tid] = {}), a.t[tid]);
                                        delete a.t;
                                    }
                                    if (a)
                                        unmirror(a);
                                    S.anims[id] = a;
                                    return [2 /*return*/, a];
                            }
                        });
                    }); })];
            });
        });
    }
    // 어느 방향에서든 기준 방향 그림을 그리는 효과 (4449 삐약삐약 젤리삐: 방향 0). 기준 방향이 2 가 아닌 효과가 다 그런 것은 아니다 (수호 부적).
    // avatarlib.py 에 같은 목록
    var FX_FIXED_DIR = new Set([4449]);
    // 층 키의 앞(0) · 뒤(1)가 실제 그림과 반대인 효과 애니메이션: 바꿔 읽는다 (115652 성스러운 빛). avatarlib.py 에는 없다
    var FX_LAYER_SWAP = new Set([115652]);
    // right-facing directions written as 'M' are the mirror image of the left-facing one (tw_webexport MIRROR_PAIRS):
    // frame keys get the mirror flag flipped and the x offset negated, everything else is the same
    var MIRROR_PAIRS = [['0', '4'], ['14', '6'], ['12', '8']];
    function unmirror(a) {
        var e_9, _a, e_10, _b;
        try {
            for (var _c = __values(Object.values(a.m)), _d = _c.next(); !_d.done; _d = _c.next()) {
                var m = _d.value;
                try {
                    for (var MIRROR_PAIRS_1 = (e_10 = void 0, __values(MIRROR_PAIRS)), MIRROR_PAIRS_1_1 = MIRROR_PAIRS_1.next(); !MIRROR_PAIRS_1_1.done; MIRROR_PAIRS_1_1 = MIRROR_PAIRS_1.next()) {
                        var _e = __read(MIRROR_PAIRS_1_1.value, 2), l = _e[0], r = _e[1];
                        if (m[r] !== 'M')
                            continue;
                        var src = m[l];
                        m[r] = { mt: src.mt, e: src.e.map(function (el) { return el.map(function (k) { return k[0] === 0 ? [0, k[1], k[2], k[3], k[4] ^ 8, -k[5], k[6], k[7]].concat(k.slice(8)) : k; }); }) };
                    }
                }
                catch (e_10_1) { e_10 = { error: e_10_1 }; }
                finally {
                    try {
                        if (MIRROR_PAIRS_1_1 && !MIRROR_PAIRS_1_1.done && (_b = MIRROR_PAIRS_1.return)) _b.call(MIRROR_PAIRS_1);
                    }
                    finally { if (e_10) throw e_10.error; }
                }
            }
        }
        catch (e_9_1) { e_9 = { error: e_9_1 }; }
        finally {
            try {
                if (_d && !_d.done && (_a = _c.return)) _a.call(_c);
            }
            finally { if (e_9) throw e_9.error; }
        }
    }
    function loadImage(url) {
        // 아틀라스는 getImageData 로 다시 읽으므로(염색 · 덧그리기 층) crossOrigin 으로 받는다.
        // 실패하면(CORS 머리 없는 캐시 사본 등) 캐시에 없는 주소로 한 번 더
        var one = function (u) { return new Promise(function (res, rej) { var im = new Image(); im.crossOrigin = 'anonymous'; im.onload = function () { return res(im); }; im.onerror = function () { return rej(new Error(url)); }; im.src = u; }); };
        return one(bust(url)).catch(function () { return (ownData(url) ? pass(true) : Promise.resolve()).then(function () { return one(bust(url) + '&rt=' + Date.now()); }); });
    }
    function loadTex(tid) {
        return __awaiter(this, void 0, void 0, function () {
            var _this = this;
            return __generator(this, function (_a) {
                if (S.texs[tid] !== undefined)
                    return [2 /*return*/, S.texs[tid]];
                return [2 /*return*/, once('tex' + tid, function () { return __awaiter(_this, void 0, void 0, function () {
                        var t, known, bases, bases_1, bases_1_1, _a, base, vv, sg, _b, meta, img, idx, e_11, e_12_1;
                        var e_12, _c;
                        return __generator(this, function (_d) {
                            switch (_d.label) {
                                case 0: return [4 /*yield*/, ver()];
                                case 1:
                                    _d.sent();
                                    return [4 /*yield*/, pass()];
                                case 2:
                                    _d.sent();
                                    t = null;
                                    known = S.tm[tid] && Object.keys(S.tm[tid]).length;
                                    bases = [[S.base, v()], S.alt ? [S.alt, ''] : null].filter(Boolean);
                                    if (S.alt && S.altTexs.has(+tid))
                                        bases.reverse();
                                    _d.label = 3;
                                case 3:
                                    _d.trys.push([3, 10, 11, 12]);
                                    bases_1 = __values(bases), bases_1_1 = bases_1.next();
                                    _d.label = 4;
                                case 4:
                                    if (!!bases_1_1.done) return [3 /*break*/, 9];
                                    _a = __read(bases_1_1.value, 2), base = _a[0], vv = _a[1];
                                    sg = base === S.base ? signed : function (u) { return u; };
                                    _d.label = 5;
                                case 5:
                                    _d.trys.push([5, 7, , 8]);
                                    return [4 /*yield*/, Promise.all([known ? { f: S.tm[tid] } : getJSON(sg(base + 'tex/' + tid + '.json' + vv)), loadImage(sg(base + 'tex/' + tid + ext() + vv)),
                                            S.dyeTex.has(+tid) ? loadImage(sg(base + 'tex/' + tid + '.idx' + ext() + vv)).catch(function () { return null; }) : null])];
                                case 6:
                                    _b = __read.apply(void 0, [_d.sent(), 3]), meta = _b[0], img = _b[1], idx = _b[2];
                                    if (!known)
                                        S.tm[tid] = Object.assign(meta.f, S.tm[tid] || {});
                                    t = { id: +tid, meta: meta, img: img, idx: idx, lum: null, dyed: {} };
                                    return [3 /*break*/, 9];
                                case 7:
                                    e_11 = _d.sent();
                                    t = null;
                                    return [3 /*break*/, 8];
                                case 8:
                                    bases_1_1 = bases_1.next();
                                    return [3 /*break*/, 4];
                                case 9: return [3 /*break*/, 12];
                                case 10:
                                    e_12_1 = _d.sent();
                                    e_12 = { error: e_12_1 };
                                    return [3 /*break*/, 12];
                                case 11:
                                    try {
                                        if (bases_1_1 && !bases_1_1.done && (_c = bases_1.return)) _c.call(bases_1);
                                    }
                                    finally { if (e_12) throw e_12.error; }
                                    return [7 /*endfinally*/];
                                case 12:
                                    S.texs[tid] = t;
                                    return [2 /*return*/, t];
                            }
                        });
                    }); })];
            });
        });
    }
    // 프레임에 색을 곱한 그림 (키 [8], ARGB4444; tw_webexport 'tint'): 프레임 · 색마다 작은 캔버스를 만들어 아틀라스처럼 그린다.
    // 반환 [image, sx, sy, 가짜 텍스처(lumImage 용)]
    function tinted(tex, cur, fr) {
        var tint = cur[8];
        if (tint === undefined)
            return [tex.img, fr[0], fr[1], tex];
        var key = cur[3] + ':' + tint;
        tex.tints = tex.tints || {};
        var t = tex.tints[key];
        if (!t) {
            var cv = document.createElement('canvas');
            cv.width = fr[2];
            cv.height = fr[3];
            var g = cv.getContext('2d');
            g.drawImage(tex.img, fr[0], fr[1], fr[2], fr[3], 0, 0, fr[2], fr[3]);
            g.globalCompositeOperation = 'multiply';
            g.fillStyle = "rgb(".concat(((tint >> 8) & 15) * 17, ",").concat(((tint >> 4) & 15) * 17, ",").concat((tint & 15) * 17, ")");
            g.fillRect(0, 0, fr[2], fr[3]);
            g.globalCompositeOperation = 'destination-in'; // the multiply fill made the frame's box opaque: cut it back
            g.drawImage(tex.img, fr[0], fr[1], fr[2], fr[3], 0, 0, fr[2], fr[3]);
            var a = (tint >> 12) & 15;
            if (a < 15) {
                g.globalAlpha = a / 15;
                g.fillRect(0, 0, fr[2], fr[3]);
            } // still destination-in: scales the opacity
            t = tex.tints[key] = { id: tex.id, img: cv, lum: null };
        }
        return [t.img, 0, 0, t];
    }
    function lumImage(t) {
        if (t.lum)
            return t.lum;
        var cv = document.createElement('canvas');
        cv.width = t.img.width;
        cv.height = t.img.height;
        var g = cv.getContext('2d', { willReadFrequently: true });
        g.drawImage(t.img, 0, 0);
        var d = g.getImageData(0, 0, cv.width, cv.height), p = d.data;
        // 덧그리기 층(lighter)용: 알파는 max(r, g, b), 색은 premultiply 를 푼 값 (투명 캔버스에서 검정은 비치고 빛만 더해진다, avatarlib.draw_layer)
        for (var i = 0; i < p.length; i += 4) {
            var a = p[i + 3] / 255, r = p[i] * a, gg = p[i + 1] * a, b = p[i + 2] * a, m = Math.max(r, gg, b);
            if (m > 0) {
                p[i] = r * 255 / m;
                p[i + 1] = gg * 255 / m;
                p[i + 2] = b * 255 / m;
            }
            p[i + 3] = m;
        }
        g.putImageData(d, 0, 0);
        t.lum = cv;
        return cv;
    }
    // hair dyes (hairdye.json): the game swaps palette entries; tex/<id>.idx.png holds each pixel's palette index as grey,
    // so the dyed atlas is the original with the pixels of the ramp's indices recoloured (computed once per style / dye)
    function dyes(sid) { return S.dye.styles[sid] || []; }
    // 게임은 16비트(RGB565)로 그린다: 텍스처는 원래 RGB565 라 그대로지만, 염색으로 만든 색은 여기서 같은 칸으로
    // 깎아야 게임 화면과 값이 같다 (R·B 5비트, G 6비트, 위 비트를 아래에 채워 다시 8비트로)
    var q565 = function (c) { var r = c[0] >> 3, g = c[1] >> 2, b = c[2] >> 3; return [r << 3 | r >> 2, g << 2 | g >> 4, b << 3 | b >> 2]; };
    // the atlas with the pixels of the given palette indices recoloured (lut[index] = [r, g, b]); cached per key
    function lutImage(t, key, lut) {
        if (t.dyed[key])
            return t.dyed[key];
        if (!t.idx)
            return (t.dyed[key] = t.img);
        lut = lut.map(function (c) { return c && q565(c); });
        var w = t.img.width, h = t.img.height, cv = document.createElement('canvas');
        cv.width = w;
        cv.height = h;
        var g = cv.getContext('2d', { willReadFrequently: true });
        g.drawImage(t.idx, 0, 0);
        var ix = g.getImageData(0, 0, w, h).data;
        g.clearRect(0, 0, w, h);
        g.drawImage(t.img, 0, 0);
        var d = g.getImageData(0, 0, w, h), p = d.data;
        for (var k = 0; k < p.length; k += 4) {
            if (!p[k + 3])
                continue;
            var c = lut[ix[k]];
            if (c) {
                p[k] = c[0];
                p[k + 1] = c[1];
                p[k + 2] = c[2];
            }
        }
        g.putImageData(d, 0, 0);
        return (t.dyed[key] = cv);
    }
    function dyedImage(t, sid, dye) {
        var key = sid + ':' + dye;
        if (t.dyed[key])
            return t.dyed[key];
        var ramp = (dyes(sid)[dye - 1] || [])[2];
        if (!ramp || !Object.keys(ramp).length)
            return (t.dyed[key] = t.img);
        var lut = new Array(256).fill(null);
        for (var i in ramp) {
            var c = parseInt(ramp[i], 16);
            lut[+i] = [c >> 16 & 255, c >> 8 & 255, c & 255];
        }
        return lutImage(t, key, lut);
    }
    // 확장 의상 염색 (costumedye.json / DB 0351): 부위 = 팔레트 번호 묶음 + 기준 명암. 색 = 고른 색 + 기준[i] - 기준[0] (채널마다, avatarlib.costume_dye_palette)
    function costumeDyes(iid) { return (S.cdye.items || {})[iid] || []; }
    function costumeImage(t, iid, colours) {
        var e_13, _a, e_14, _b;
        var parts = costumeDyes(iid), ks = Object.keys(colours || {}).filter(function (k) { return colours[k] && parts[k]; }).sort();
        if (!ks.length)
            return t.img;
        var key = 'c' + iid + ':' + ks.map(function (k) { return k + '=' + colours[k]; }).join(',');
        if (t.dyed[key])
            return t.dyed[key];
        var old = Object.keys(t.dyed).filter(function (k) { return k[0] === 'c'; });
        if (old.length > 24)
            try {
                for (var _c = __values(old.slice(0, 12)), _d = _c.next(); !_d.done; _d = _c.next()) {
                    var k = _d.value;
                    delete t.dyed[k];
                }
            }
            catch (e_13_1) { e_13 = { error: e_13_1 }; }
            finally {
                try {
                    if (_d && !_d.done && (_a = _c.return)) _a.call(_c);
                }
                finally { if (e_13) throw e_13.error; }
            } // 색을 끄는 동안 쌓이는 염색 캐시를 줄인다
        var lut = new Array(256).fill(null);
        var _loop_1 = function (k) {
            var c = parseInt(colours[k].replace('#', ''), 16), cr = c >> 16 & 255, cg = c >> 8 & 255, cb = c & 255, _e = __read(parts[k], 3), idx = _e[1], base = _e[2];
            var b0 = parseInt(base[0] || '000000', 16), cl = function (v) { return v < 0 ? 0 : v > 255 ? 255 : v; }; // the part's first ramp entry = the chosen colour
            idx.forEach(function (pi, i) { var b = parseInt(base[i] || 'ffffff', 16); lut[pi] = [cl(cr + (b >> 16 & 255) - (b0 >> 16 & 255)), cl(cg + (b >> 8 & 255) - (b0 >> 8 & 255)), cl(cb + (b & 255) - (b0 & 255))]; });
        };
        try {
            for (var ks_1 = __values(ks), ks_1_1 = ks_1.next(); !ks_1_1.done; ks_1_1 = ks_1.next()) {
                var k = ks_1_1.value;
                _loop_1(k);
            }
        }
        catch (e_14_1) { e_14 = { error: e_14_1 }; }
        finally {
            try {
                if (ks_1_1 && !ks_1_1.done && (_b = ks_1.return)) _b.call(ks_1);
            }
            finally { if (e_14) throw e_14.error; }
        }
        return lutImage(t, key, lut);
    }
    // 기본 의상 염색 (basedye.json / DB 0186 + 0068): each character's own outfit has up to 6 parts, each with up to 10
    // preset ramps {palette index: rrggbb} - the colours the game offers. choice = {part index: preset index, or 'rrggbb'
    // for a colour picked freely}
    function baseDyes(ci) { return ((S.bdye || {}).chars || {})[ci] || []; }
    // 자유 색 염색의 기준 명암 (DB 0186): basedye.json 부위의 6번째 칸이 없는 데이터용 사본.
    // {캐릭터: {부위 첫 팔레트 번호: '색 색 …'}} (팔레트 번호 순서, tw_webexport 로 만든 값)
    var BASE_RAMP = { "0": { "16": "431b3a 5c3649 7e5160 986b79 b98792 d3a3af edbfc6 ffe3e3 ffffe7", "32": "150021 150021 33163f 492f52 5f4866 756179 8b7a8d a193a0 b7acb4 cdc5c7 e6e2e3", "48": "233854 314c61 456475 5d7d85 7ba39f a1c4b5 c7dfcb e7f3e7", "80": "a63d69 bd4d78 db658c f081a3 ffa1b8 ffbdc8 ffd9dc ffeeed ffffff" }, "1": { "16": "232e42 35434e 47585b 5a6d67 6c8274 7f9881 93ad93 a7c3a5 bbd4b8 d0e5cb e7f2e5 ffffff", "32": "472f27 644f48 826f69 472f27 644f48 826f69 93837e a59793 b7aba8 c9bfbe dad2d1 eae4e4 fbf7f7", "48": "423432 423332 695654 907977 ae9592 ccb1ad dcc8c3 ede0da" }, "2": { "16": "1f022b 33163f 492f52 5f4866 756179 8b7a8d a193a0 b7acb4 cdc5c7", "32": "362924 594d52 807277 a49696 c8bbb5 f4e8d8 a6743f cdae8b f4e8d8", "48": "423432 423332 695654 907977 ae9592 ccb1ad dcc8c3 ede0da fff9f2" }, "3": { "16": "172b0d 2f4521 485f35 617949 7a935d 93ad72 a1b680 afc08f c1cda7 d3dabf e5e7d7 f8f4f0 f8f4f0 f8f4f0 f8f4f0 f8f4f0", "32": "172b0d 314523 4b603a 667a50 809567 9aaf7d b5ca94", "48": "172b0d 2f4521 485f35 617949 7a935d 93ad72 a1b680 afc08f c1cda7 d3dabf e5e7d7 f8f4f0 f8f4f0 f8f4f0 f8f4f0" }, "4": { "16": "78480d 915811 a76e25 be843a d49a4e ebb063 facc75 ffe5af fff4d9", "32": "362924 594d52 807277 a49696 c8bbb5 f4e8d8 a6743f cdae8b f4e8d8", "48": "423432 423332 695654 907977 ae9592 ccb1ad dcc8c3 ede0da fff9f2", "64": "632626 8c4e3b b57651 d9af7f ffebba", "80": "42372d 5b4c3f 755c52 8f7764 a98d77 ccb89f f0e4c7 fff8e8 b57651 ffc29e ffe6d5 6b5c4f 887a6f a6988f c3b7af e1d5cf" }, "5": { "32": "9e80a6 ab8fb5 b9a3c4 cfb6e0 d8cef2 e9deff ffe8ff ffffff ffffff ffffff", "16": "362924 594d52 807277 a49696 c8bbb5 f4e8d8 ded2c8", "48": "423432 423332 695654 907977 ae9592 ccb1ad dcc8c3 ede0da", "64": "594557 755a6c 8c7089 a387a1 bfa3b4 d6bcd0 f0d8ec", "80": "544161 694d75 7d5e8f 917099 b28daa d1abca f0c5e1", "96": "38476b 4a66bd 5280ff 629bd9 a6e6ff e8fcff ffffff" }, "6": { "16": "78480d 915811 a76e25 be843a d49a4e ebb063 facc75 ffe5af fff4d9", "32": "362924 594d52 807277 a49696 c8bbb5 f4e8d8 a6743f cdae8b f4e8d8", "48": "423432 423332 695654 907977 ae9592 ccb1ad dcc8c3 ede0da fff9f2", "64": "632626 8c4e3b b57651 d9af7f ffebba", "80": "42372d 5b4c3f 755c52 8f7764 a98d77 ccb89f f0e4c7 fff8e8 b57651 ffc29e ffe6d5 6b5c4f 887a6f a6988f c3b7af e1d5cf" }, "7": { "16": "43533f 536b53 6b836f 7f9b83 93b393 abcba7 c7e7bb efffe3", "32": "1f1017 2f2b29 3c3e38 4a5147 576455 697b67 7c9279 8faa8c 9dbc9a adcda7 c7e7bb e3f3dd ffffff", "48": "333f2b 43533f 5a6d57 71886f 89a488 a8c5a1 dbfbcf", "64": "333f2b 43533f 5a6d57 71886f 89a488 a8c5a1 bdddb1" }, "8": { "16": "43533f 546550 657861 768b72 879e83 9cb596 b9cda9 d7e6bc f5ffcf", "32": "533733 674943 7b5b53 977b6f af9387 c5a99f dbbfb7 f3d7cf f8e6e0 fdf6f2 fbf7f7", "48": "15210d 3b3f27 615d42 887c5d ae9a78 d4b893 fbd7ae" }, "9": { "16": "8c2952 a63d69 bd4d78 db658c f081a3 ffa1b8 ffacc0 ffb7c9 ffc2d2 ffcedb ffd9e4 ffe4ed ffeff6 fffbff", "32": "362924 594d52 807277 a49696 c8bbb5 f4e8d8 a6743f cdae8b f4e8d8 f081a3 ffa1b8 ffbdc8 ffbdc8 fffbff", "48": "53234a 683851 7d4d59 936361 b38775 d3ac89", "64": "7d4d59 936361 a87869 bd9279 d3ac89 e9c699 ffe1a9 fff0d4 ffffff" }, "10": { "16": "465957 566a62 667b6e 778d7a 879e86 98b092 a8bd9f b8caac c8d7b9 d8e5c6", "32": "8b3334 aa5340 c9734c e99459 f0af6d f7cb82 ffe797 fff7bf", "48": "1f2b17 2f3e29 3f513b 4f644d 5a7159 667e65 728c72 7e997e 89a588 95b292 a0bf9c b0ccac c1d9bc d2e6cc e3f3dd ffffff", "64": "3f231f 533733 674943 7b5b53 977b6f af9387 c3a79f dbbfb7 f3d7cf fff5ed fbf7f7" }, "11": { "32": "644d6a 855580 9e6d96", "16": "6b4a48 78524f 8c5f53 a16d58 b2785b c28767 d6926b dea67e e8b590 ffc099 ffd8b5 fff4eb 5c1e20 6e2e2f 863b37 9e493f c26e65 dc9084 fac6b7 fffcfe ffffff", "48": "9c6e96 aa7ca0 b88aaa c997b7 d8aac4 e7bed2 f2d6e3 fdeef5 ffffff", "64": "443824 645834 4d1a1c 5c1e20 6e2e2f 863b37 9e493f c26e65 dc9084", "80": "9e6494 b076a2 bf87ae cf99bb dbabc5 e6b8cd f1cbde f8dbe8 ffebf3 fff5f9 fffafc ffffff" }, "12": { "16": "78405b a2537a cc6699 de97ab f0c9bd", "32": "362924 594d52 807277 a49696 c8bbb5 f4e8d8", "48": "423432 423332 695654 907977 ae9592 ccb1ad dcc8c3 ede0da", "64": "683b51 894968 aa5780 cc6699 e0759c ff65d1 ffe4db c99e99 c99e99 ffc1ba ffd6d1", "80": "42372d 5b4c3f 755c52 8f7764 a98d77 ccb89f f0e4c7 fff8e8" }, "13": { "16": "646464 72706d 807c77 8e8881 9c948b aaa095 b8ac9f c6b8a9 d4c4b3 e2d0bd f0dcc7 ffe9d1", "32": "6e6e6e 7c7976 8a857f 948b82 a99d91 beb0a1 d4c3b1 e9d6c1 ffe9d1", "112": "646464 777471 8a857f 9e958c b1a69a c4b7a8 d8c7b5 ebd8c3 ffe9d1", "48": "646464 837e79 a2998f c0b3a5 e0cebb ffe9d1", "64": "6e6e6e 7a7673 908983 a69c92 bcafa2 d2c3b1 e8d5c1 ffe9d1", "80": "646464 7d7a76 979088 b1a69a cbbcac e5d2be ffe9d1" }, "14": { "32": "8f8ea2 aaaac0 bebed2 d2d3e4 e0e0ea e8ebf5 f1f6ff f5ffff", "16": "6b776e 7d8781 8f9894 a1a8a7 b3b9ba c5cacd d7dae0 e9ebf3 fcfcff 6b776e 808a84 959d9a aab1b0 bfc4c6 d4d7dc e9ebf3", "48": "62606c 787581 8e8a97 a49fad bab4c3 d0c9d9 e6deef fdf3ff", "64": "51545d 686975 7f7f8d 9695a5 aeaabd c5c0d5 dcd6ed f4ecff", "80": "3e424a 646670 8b8b96 b1b0bc d8d5e2" }, "15": { "16": "351d2d 44303c 54474b 635b5b 756d66 847c74 938b7b 9d9d8c aaaa96", "208": "200030 301438 402448 483850 584860 685c70 706c78 806878 1c0414 1c1424 24203c 39354c 4e4a5c 625e6c 77737c 8c888c", "32": "381c50 502c60 683878 884490 984ca0 a858b0 d078c8 d890d0", "48": "301c30 402838 503448 684450 805458 986460 b88480 382438 483040 603c50 704050 a85c48 c87458 f8b468 f8dc78", "64": "682c28 804038 a85c48 c87458 f08c68 f8b468 f8dc78 f8fcc0", "80": "200030 301438 402448 483850 682c28 804038 a85c48 c87458 f08c68 f8b468 f8dc78" }, "16": { "16": "875852 a66853 ba7b54 ce8e56 e3a259 f0b762 fad27e ffe587 fdf1b9 fcfcec", "32": "0f0d0d 181717 212020 2e2a2a 3d3939 4a4646 6b5f5f 7a7272", "48": "524952 635c63 827d82 a19da1 c1bec1 e0dee0 ffffff", "64": "251b19 342724 423230 54413d 685653 7b6864 641414 8c281c a43824 bc5034 d47454 ba7b54 ce8e56 e1a765 f4c074 ffe587", "96": "344d8a 3c659e 457cb1 579dcb 68bde5 8fe3ff", "112": "261d1d 362c2c 463c3b 564b4a 665b59 766a68 867a77 968986" }, "17": { "16": "101010 161616 222222 2d2d2d 393939 454545 505050 5c5c5c 676767 787878 848787 989898", "32": "1e1e1e 303030 363636 3c3c3c 484848 585858 686868 787878 878787 9b9b9b", "48": "797979 878787 989898 a9a9a9 bababa c8c8c8 d7d7d7 e0e0e0 f0f0f0 ffffff", "64": "242424 383838 404040 505050 686868 919191 aaaaaa f8f4f0", "80": "242424 303030 404040 585858 6e6e6e 7d7d7d 8c8c8c a0a0a0 242424 363636 444444 525252 606060 6e6e6e c4c4c4", "96": "282828 383838 484848 585858 696969 787878 878787 a0a0a0" }, "18": { "176": "7f7f7f 929292 a4a4a4 b8b8b8 c8c8c8 d8d8d8 e8e8e8 f2f2f2 f9f9f9 fafafa 5b5b5b 6c6c6c 858585 9f9f9f", "32": "171717 2b2b2b 3f3f3f 535353 6c6c6c 909090 b4b4b4 cecece f5f5f5 191421 29283a 423d4a 52515a 6b6973", "48": "262626 373737 474747 585858 737373 939393 5c5957 807c7b a39f9e cdcbce f7f7ff 171717 2b2b2b 3f3f3f 535353 6c6c6c", "64": "111111 212121 323232 434343 535353 636363 737373 363636 494949 5c5c5c 757575", "80": "111111 1f1f1f 2d2d2d 3c3c3c 4b4b4b 5a5a5a 686868 767676", "96": "1d1d1d 2a2a2a 373737 4a4a4a 636363 818181 acacac d9d9d9" } };
    function baseRampOf(ci, k) {
        var p = baseDyes(ci)[k];
        if (!p)
            return null;
        if (Array.isArray(p[5]) && p[5].length)
            return p[5]; // basedye.json 의 기준 명암 (DB 0186)
        var r = p[1] && (BASE_RAMP[ci] || {})[p[1][0]];
        return r ? r.split(' ') : null;
    }
    // customRamp (기준 명암이 없는 부위): 프리셋 평균 밝기 비율을 고른 색에 곱해 명암을 만든다.
    // 프리셋 견본 칸(45%, app.js presetSwatch)이 고른 색 그대로
    var luma = function (c) { return 0.299 * (c >> 16 & 255) + 0.587 * (c >> 8 & 255) + 0.114 * (c & 255); };
    // 밝은 쪽 칸은 이 밝기(KNEE)부터 255 에 천천히 다가가게 눌러 둔다 (customRamp)
    var KNEE = 178;
    var softL = function (l) { return (l <= KNEE ? l : KNEE + (255 - KNEE) * (1 - Math.exp(-(l - KNEE) / (255 - KNEE)))); };
    // 그래도 255 를 넘는 채널은 밝기를 지키고 채도를 깎아 흰색 쪽으로 푼다 (그냥 자르면 색이 틀어진다)
    function toneRGB(rgb) {
        var e_15, _a;
        var l = 0.299 * rgb[0] + 0.587 * rgb[1] + 0.114 * rgb[2];
        if (l >= 255)
            return [255, 255, 255];
        var s = 1;
        try {
            for (var rgb_1 = __values(rgb), rgb_1_1 = rgb_1.next(); !rgb_1_1.done; rgb_1_1 = rgb_1.next()) {
                var v_1 = rgb_1_1.value;
                if (v_1 > l)
                    s = Math.min(s, (255 - l) / (v_1 - l));
            }
        }
        catch (e_15_1) { e_15 = { error: e_15_1 }; }
        finally {
            try {
                if (rgb_1_1 && !rgb_1_1.done && (_a = rgb_1.return)) _a.call(rgb_1);
            }
            finally { if (e_15) throw e_15.error; }
        }
        return rgb.map(function (v) { return Math.round(Math.max(0, Math.min(255, l + (v - l) * s))); });
    }
    // 자유 색 염색: 고른 색 + 기준 명암[i] - 기준 명암[0] (채널마다, 0~255), 확장 의상 염색과 같은 덧셈.
    // 고른 색이 부위의 첫 (가장 어두운) 칸이 된다. 기준 명암이 없는 부위만 customRamp
    function partRamp(ci, k, hex) {
        var p = baseDyes(ci)[k], base = baseRampOf(ci, k);
        if (!p)
            return {};
        if (!base)
            return customRamp(p[2], hex);
        var c = parseInt(hex, 16), rgb = [c >> 16 & 255, c >> 8 & 255, c & 255], b0 = parseInt(base[0], 16), ramp = {};
        var cl = function (v) { return (v < 0 ? 0 : v > 255 ? 255 : v); };
        p[1].forEach(function (pi, i) {
            if (base[i] === undefined)
                return;
            var b = parseInt(base[i], 16);
            ramp[pi] = [16, 8, 0].map(function (s, j) { return cl(rgb[j] + (b >> s & 255) - (b0 >> s & 255)).toString(16).padStart(2, '0'); }).join('');
        });
        return ramp;
    }
    function customRamp(presets, hex) {
        var e_16, _a;
        var ks = Object.keys(presets[0] || {}).map(Number).sort(function (a, b) { return a - b; }), c = parseInt(hex, 16), rgb = [c >> 16 & 255, c >> 8 & 255, c & 255];
        var L = function (k) { var v = presets.filter(function (r) { return r && r[k]; }).map(function (r) { return luma(parseInt(r[k], 16)); }); return v.reduce(function (a, b) { return a + b; }, 0) / (v.length || 1); };
        var ref = Math.max(1, L(ks[Math.floor(ks.length * 0.45)])), ramp = {};
        var _loop_2 = function (k) {
            var want = rgb.map(function (v) { return v * L(k) / ref; }), lw = 0.299 * want[0] + 0.587 * want[1] + 0.114 * want[2];
            // 누르는 것은 밝은 쪽 칸에서만: 고른 색이 들어가는 칸(L(k) = ref)은 그 색 그대로여야 한다
            var f = lw > 0 && L(k) > ref ? softL(lw) / lw : 1;
            ramp[k] = toneRGB(want.map(function (v) { return v * f; })).map(function (v) { return v.toString(16).padStart(2, '0'); }).join('');
        };
        try {
            for (var ks_2 = __values(ks), ks_2_1 = ks_2.next(); !ks_2_1.done; ks_2_1 = ks_2.next()) {
                var k = ks_2_1.value;
                _loop_2(k);
            }
        }
        catch (e_16_1) { e_16 = { error: e_16_1 }; }
        finally {
            try {
                if (ks_2_1 && !ks_2_1.done && (_a = ks_2.return)) _a.call(ks_2);
            }
            finally { if (e_16) throw e_16.error; }
        }
        return ramp;
    }
    function baseImage(t, ci, choice) {
        var e_17, _a, e_18, _b;
        var parts = baseDyes(ci), ks = Object.keys(choice || {}).filter(function (k) { return parts[k] && (typeof choice[k] === 'string' || parts[k][2][choice[k]]); }).sort();
        if (!ks.length)
            return t.img;
        var key = 'b' + ci + ':' + ks.map(function (k) { return k + '=' + choice[k]; }).join(',');
        if (t.dyed[key])
            return t.dyed[key];
        var old = Object.keys(t.dyed).filter(function (k) { return k[0] === 'b'; });
        if (old.length > 24)
            try {
                for (var _c = __values(old.slice(0, 12)), _d = _c.next(); !_d.done; _d = _c.next()) {
                    var k = _d.value;
                    delete t.dyed[k];
                }
            }
            catch (e_17_1) { e_17 = { error: e_17_1 }; }
            finally {
                try {
                    if (_d && !_d.done && (_a = _c.return)) _a.call(_c);
                }
                finally { if (e_17) throw e_17.error; }
            } // 색을 끄는 동안 쌓이는 염색 캐시를 줄인다
        var lut = new Array(256).fill(null);
        try {
            for (var ks_3 = __values(ks), ks_3_1 = ks_3.next(); !ks_3_1.done; ks_3_1 = ks_3.next()) {
                var k = ks_3_1.value;
                var ramp = typeof choice[k] === 'string' ? partRamp(ci, +k, choice[k]) : parts[k][2][choice[k]];
                for (var i in ramp) {
                    var c = parseInt(ramp[i], 16);
                    lut[+i] = [c >> 16 & 255, c >> 8 & 255, c & 255];
                }
            }
        }
        catch (e_18_1) { e_18 = { error: e_18_1 }; }
        finally {
            try {
                if (ks_3_1 && !ks_3_1.done && (_b = ks_3.return)) _b.call(ks_3);
            }
            finally { if (e_18) throw e_18.error; }
        }
        return lutImage(t, key, lut);
    }
    // 립 / 컬러렌즈 (facedye.json, the unreleased 꾸미기 - DB 0298 col 10 / 11, colours DB 0233-0237): per character the lip
    // animation and eye styles 1-6 (small sprites on face layers 15 / 14, front facings only); a dye swaps palette entries
    // like a hair dye. faceAnims(ci) = {lip, eyes: {style: anim}}
    function faceAnims(ci) { return ((S.face || {}).chars || {})[ci] || null; }
    function faceDyes(kind, style) { var f = S.face || {}; return (kind === 'lip' ? f.lip : (f.lens || {})[style]) || []; }
    function faceImage(t, kind, style, k) {
        var ramp = k >= 0 ? (faceDyes(kind, style)[k] || [])[2] : null;
        if (!ramp || !Object.keys(ramp).length)
            return t.img;
        var key = 'f' + kind + style + ':' + k;
        if (t.dyed[key])
            return t.dyed[key];
        var lut = new Array(256).fill(null);
        for (var i in ramp) {
            var c = parseInt(ramp[i], 16);
            lut[+i] = [c >> 16 & 255, c >> 8 & 255, c & 255];
        }
        return lutImage(t, key, lut);
    }
    // the face parts a pose wears: [[anim, tag]] - on the character's own body or an outfit that keeps the character (not
    // a transform cloak / painted vehicle row)
    function faceParts(pose) {
        var f = faceAnims(pose.char);
        if (!f)
            return [];
        var out = [];
        if (pose.eye && f.eyes[pose.eye])
            out.push([f.eyes[pose.eye], 'eye']);
        if (pose.lip && f.lip)
            out.push([f.lip, 'lip']);
        return out;
    }
    // ------------------------------------------------------------------ animation sampling
    function motionsOf(a) { return a ? Object.keys(a.m).map(Number) : []; }
    // an effect that hangs on a weapon (only motion 0, its frames on attach points: 108892 / 113556 소드셰이프 광선,
    // 132576 ...): plan() plays it on its own loop in any motion the weapon is held in
    var rideCache = new Map();
    function ridesOnWeapon(a) {
        var e_19, _a, e_20, _b, e_21, _c;
        if (rideCache.has(a))
            return rideCache.get(a);
        var ids = motionsOf(a);
        var fr = 0, att = 0;
        if (ids.length === 1 && ids[0] === 0)
            try {
                for (var _d = __values(Object.values(a.m[0])), _e = _d.next(); !_e.done; _e = _d.next()) {
                    var d = _e.value;
                    if (d !== 'M')
                        try {
                            for (var _f = (e_20 = void 0, __values(d.e)), _g = _f.next(); !_g.done; _g = _f.next()) {
                                var e = _g.value;
                                try {
                                    for (var e_22 = (e_21 = void 0, __values(e)), e_22_1 = e_22.next(); !e_22_1.done; e_22_1 = e_22.next()) {
                                        var k = e_22_1.value;
                                        if (k[0] === 0) {
                                            fr++;
                                            if (k[7])
                                                att++;
                                        }
                                    }
                                }
                                catch (e_21_1) { e_21 = { error: e_21_1 }; }
                                finally {
                                    try {
                                        if (e_22_1 && !e_22_1.done && (_c = e_22.return)) _c.call(e_22);
                                    }
                                    finally { if (e_21) throw e_21.error; }
                                }
                            }
                        }
                        catch (e_20_1) { e_20 = { error: e_20_1 }; }
                        finally {
                            try {
                                if (_g && !_g.done && (_b = _f.return)) _b.call(_f);
                            }
                            finally { if (e_20) throw e_20.error; }
                        }
                }
            }
            catch (e_19_1) { e_19 = { error: e_19_1 }; }
            finally {
                try {
                    if (_e && !_e.done && (_a = _d.return)) _a.call(_d);
                }
                finally { if (e_19) throw e_19.error; }
            }
        var r = fr > 0 && att * 2 >= fr;
        rideCache.set(a, r);
        return r;
    }
    function resolveMotion(a) {
        var e_23, _a;
        var wanted = [];
        for (var _i = 1; _i < arguments.length; _i++) {
            wanted[_i - 1] = arguments[_i];
        }
        var ids = motionsOf(a);
        try {
            for (var wanted_1 = __values(wanted), wanted_1_1 = wanted_1.next(); !wanted_1_1.done; wanted_1_1 = wanted_1.next()) {
                var m = wanted_1_1.value;
                if (m === 'any') {
                    if (ids.length)
                        return ids[0];
                }
                else if (m !== null && m !== undefined && ids.includes(m))
                    return m;
            }
        }
        catch (e_23_1) { e_23 = { error: e_23_1 }; }
        finally {
            try {
                if (wanted_1_1 && !wanted_1_1.done && (_a = wanted_1.return)) _a.call(wanted_1);
            }
            finally { if (e_23) throw e_23.error; }
        }
        return null;
    }
    // an animation whose motions all hold a single direction (effect auras made for direction 2 only) is the same in every
    // facing (avatarlib.AvatarData._dirs)
    function dirData(a, motion, dir) {
        var m = a && a.m[motion];
        if (!m)
            return null;
        if (m[dir])
            return m[dir];
        if (a.anyDir === undefined)
            a.anyDir = Object.values(a.m).every(function (x) { return Object.keys(x).length === 1; });
        return a.anyDir ? Object.values(m)[0] : null;
    }
    function duration(a, motion, dir) { var d = dirData(a, motion, dir); return d ? d.mt : 0; }
    // {element: opacity 0..255} at tick tt (avatarlib.element_alpha): alpha key [9, elem, target, tick, fade ticks, from 0]
    // moves the element's opacity to `target` from `tick` over `fade ticks` (255 or missing: at once); from 0 = fade in
    function elementAlpha(akeys, tt) {
        var e_24, _a;
        var seg = {};
        var at = function (s, t) { return s[3] <= 0 ? s[1] : s[0] + (s[1] - s[0]) * Math.min(1, Math.max(0, t - s[2]) / s[3]); };
        try {
            for (var _b = __values(akeys.slice().sort(function (a, b) { return (a[3] || 0) - (b[3] || 0); })), _c = _b.next(); !_c.done; _c = _b.next()) {
                var k = _c.value;
                var t0 = k[3] || 0;
                if (t0 > tt)
                    break;
                var dur = k[4] === undefined ? 255 : k[4];
                var start = k[5] === 1 ? 0 : (seg[k[1]] ? at(seg[k[1]], t0) : 255);
                seg[k[1]] = [start, k[2], t0, dur >= 255 ? 0 : dur];
            }
        }
        catch (e_24_1) { e_24 = { error: e_24_1 }; }
        finally {
            try {
                if (_c && !_c.done && (_a = _b.return)) _a.call(_b);
            }
            finally { if (e_24) throw e_24.error; }
        }
        var out = {};
        for (var c in seg)
            out[c] = Math.round(at(seg[c], tt));
        return out;
    }
    // [(img, sx, sy, w, h, x, y, flip, layer, ei, blend)] of one animation at motion/dir/tick.
    // parent: {attachName: [x, y, ofsx, ofsy]} (un-mirrored attach points of what was drawn before);
    // attachOut: receives this animation's attach points; loose: draw attach keys at their own offset when no parent.
    // an attached frame turned / scaled about its attach point: the box it ends up in (compose.js draws it with a canvas transform)
    var ROT_SIGN = 1; // avatarlib.ATTACH_ROT_SIGN
    var pv0 = function (attr) { return attr ? attr.p[0] : 0; }, pv1 = function (attr) { return attr ? attr.p[1] : 0; };
    function spinBox(w, h, pv, deg, scx, scy) {
        var e_25, _a, e_26, _b;
        var cx = -pv[0], cy = -pv[1], t = deg * ROT_SIGN * Math.PI / 180, c = Math.cos(t), s = Math.sin(t);
        var xs = [], ys = [];
        try {
            for (var _c = __values([0, w]), _d = _c.next(); !_d.done; _d = _c.next()) {
                var x = _d.value;
                try {
                    for (var _e = (e_26 = void 0, __values([0, h])), _f = _e.next(); !_f.done; _f = _e.next()) {
                        var y = _f.value;
                        var X = (x - cx) * scx, Y = (y - cy) * scy;
                        xs.push(X * c - Y * s);
                        ys.push(X * s + Y * c);
                    }
                }
                catch (e_26_1) { e_26 = { error: e_26_1 }; }
                finally {
                    try {
                        if (_f && !_f.done && (_b = _e.return)) _b.call(_e);
                    }
                    finally { if (e_26) throw e_26.error; }
                }
            }
        }
        catch (e_25_1) { e_25 = { error: e_25_1 }; }
        finally {
            try {
                if (_d && !_d.done && (_a = _c.return)) _a.call(_c);
            }
            finally { if (e_25) throw e_25.error; }
        }
        var minx = Math.floor(Math.min.apply(Math, __spreadArray([], __read(xs), false))), miny = Math.floor(Math.min.apply(Math, __spreadArray([], __read(ys), false)));
        return { minx: minx, miny: miny, w: Math.max(1, Math.ceil(Math.max.apply(Math, __spreadArray([], __read(xs), false))) - minx), h: Math.max(1, Math.ceil(Math.max.apply(Math, __spreadArray([], __read(ys), false))) - miny), cx: cx, cy: cy, scx: scx, scy: scy };
    }
    function animLayers(a, motion, dir, t, parent, attachOut, loose, onClock) {
        var e_27, _a, e_28, _b;
        var d = dirData(a, motion, dir);
        if (!d)
            return [];
        var out = [];
        var layer = 1;
        var blend = {}, akeys = [];
        try {
            for (var _c = __values(d.e), _d = _c.next(); !_d.done; _d = _c.next()) {
                var e = _d.value;
                try {
                    for (var e_29 = (e_28 = void 0, __values(e)), e_29_1 = e_29.next(); !e_29_1.done; e_29_1 = e_29.next()) {
                        var k = e_29_1.value;
                        if (k[0] === 6)
                            layer = k[1];
                        else if (k[0] === 10)
                            blend[k[1]] = k[2];
                        else if (k[0] === 9)
                            akeys.push(k);
                    }
                }
                catch (e_28_1) { e_28 = { error: e_28_1 }; }
                finally {
                    try {
                        if (e_29_1 && !e_29_1.done && (_b = e_29.return)) _b.call(e_29);
                    }
                    finally { if (e_28) throw e_28.error; }
                }
            }
        }
        catch (e_27_1) { e_27 = { error: e_27_1 }; }
        finally {
            try {
                if (_d && !_d.done && (_a = _c.return)) _a.call(_c);
            }
            finally { if (e_27) throw e_27.error; }
        }
        // 보통은 애니메이션마다 제 길이로 되풀이한다. onClock(렌즈 · 립)은 몸의 시계를 따르고 되감지 않아,
        // 제 길이를 넘으면 끝 키(12) 뒤로 감춰진다
        var tt = onClock !== undefined ? onClock : d.mt > 0 ? t % (d.mt + 1) : 0;
        var alpha = elementAlpha(akeys, tt);
        // 부착점은 한 애니메이션 안에서 그 점을 처음 가진 요소의 것 (뒤의 작은 조각이 몸의 점 목록 사본을 갖기도 한다).
        // 다른 애니메이션(아이템)은 덮어쓸 수 있다
        var own = new Set();
        d.e.forEach(function (e, ei) {
            var e_30, _a;
            var cur = null;
            try {
                for (var e_31 = __values(e), e_31_1 = e_31.next(); !e_31_1.done; e_31_1 = e_31.next()) {
                    var k = e_31_1.value;
                    if (k[0] === 0 && k[1] <= tt)
                        cur = k;
                    else if (k[0] === 12 && k[1] <= tt)
                        cur = null; // end key: hidden from this tick on
                }
            }
            catch (e_30_1) { e_30 = { error: e_30_1 }; }
            finally {
                try {
                    if (e_31_1 && !e_31_1.done && (_a = e_31.return)) _a.call(e_31);
                }
                finally { if (e_30) throw e_30.error; }
            }
            if (!cur)
                return;
            var hidden = alpha[ei] === 0; // an effect's origin marker: not drawn, but its attach points count
            var tex = S.texs[cur[2]];
            if (!tex)
                return;
            var fr = tex.meta.f[cur[3]];
            if (!fr)
                return;
            var ux = fr[4], uy = fr[5], ox = cur[5], oy = cur[6];
            var attr = fr[6] || null;
            var rot = null, rotDeg = 0, hungOn = null;
            var _b = __read(tinted(tex, cur, fr), 4), timg = _b[0], tsx = _b[1], tsy = _b[2], ttex = _b[3];
            if (cur[7]) { // attach-point key
                var name = attr ? attr.n : '';
                if (parent && parent[name]) {
                    hungOn = name;
                    var p = parent[name], pv = attr ? attr.p : [0, 0];
                    uy = p[1] + pv[1];
                    ox = p[2];
                    oy = p[3];
                    // 0x40 on an attach-point key: the opposite facing's picture - mirrored about the point it hangs on, so the
                    // pivot comes out on the other side (검은 바람 필드 정면좌: the tail streams the other way, the wrap stays on the neck)
                    ux = cur[4] & 64 ? p[0] - pv[0] - fr[2] : p[0] + pv[0];
                    var ang = p[4] || 0, scx = p[5] || 1, scy = p[6] || 1; // scale 0 = not set (예프넨 잠옷 'Head'), not invisible
                    if (ang || scx !== 1 || scy !== 1) {
                        rot = spinBox(fr[2], fr[3], pv, ang, scx, scy);
                        rotDeg = ang * ROT_SIGN;
                    } // the point's rotation / scale (예프넨 소드셰이프 beam)
                }
                else if (!loose || name.startsWith('Effect'))
                    return; // no such point: not shown; loose (icons) only for parts hanging on the body
            }
            // 점에 걸린 프레임은 그 같은 점을 넘겨주지 않는다 (블랙로즈의 뿔: 앞뒤 두 조각이 모두 'Head' 에 걸리고 제 'Head' 를 갖는다)
            if (attachOut && attr && attr.s)
                for (var n in attr.s) {
                    if (own.has(n) || n === hungOn)
                        continue;
                    own.add(n);
                    var s = attr.s[n];
                    attachOut[n] = [ux + s[0], uy + s[1], ox, oy, s[2] || 0, s[3] || 1, s[4] || 1];
                }
            if (hidden)
                return;
            if (rot) { // drawn with a transform (drawLayers); x / y / w / h = its box
                var flip_1 = (cur[4] & 8) !== 0, bx = ux - pv0(attr) + rot.minx; // ux - pivot = the parent point
                var x_1 = flip_1 ? -(bx + rot.w) + ox : bx + ox;
                out.push({ img: timg, tex: ttex, sx: tsx, sy: tsy, w: rot.w, h: rot.h, x: x_1, y: uy - pv1(attr) + rot.miny + oy, flip: flip_1, layer: layer, ei: ei, blend: blend[ei] || 0, alpha: alpha[ei] !== undefined ? alpha[ei] / 255 : 1,
                    rot: { deg: rotDeg, scx: rot.scx, scy: rot.scy, cx: rot.cx, cy: rot.cy, px: (flip_1 ? -(ux - pv0(attr)) : ux - pv0(attr)) + ox, py: uy - pv1(attr) + oy, fw: fr[2], fh: fr[3] } });
                return;
            }
            // flag 8: mirrored about the anchor (the mirrored directions); flag 0x40: the picture flipped where it stands - a
            // texture without mirrored copies of its frames reuses them this way (이스핀 이클립스 방패 = the 어비스 shield's
            // mirrored frames 5-7; a spinning object's second half). Both: the picture comes out unflipped, placed mirrored.
            // On an attach-point key the picture is mirrored about its point (placed above, where the parent's point is used)
            var about = (cur[4] & 8) !== 0, flip = about !== ((cur[4] & 64) !== 0);
            var x = about ? -(ux + fr[2]) + ox : ux + ox;
            out.push({ img: timg, tex: ttex, sx: tsx, sy: tsy, w: fr[2], h: fr[3], x: x, y: uy + oy, flip: flip, layer: layer, ei: ei, blend: blend[ei] || 0, alpha: alpha[ei] !== undefined ? alpha[ei] / 255 : 1 });
        });
        return out;
    }
    // ------------------------------------------------------------------ plan: what takes part in a pose
    function hairLayersOf(a) {
        var e_32, _a, e_33, _b;
        var keys = new Set();
        for (var m in a.m)
            for (var dv in a.m[m])
                try {
                    for (var _c = (e_32 = void 0, __values(a.m[m][dv].e)), _d = _c.next(); !_d.done; _d = _c.next()) {
                        var e = _d.value;
                        try {
                            for (var e_34 = (e_33 = void 0, __values(e)), e_34_1 = e_34.next(); !e_34_1.done; e_34_1 = e_34.next()) {
                                var k = e_34_1.value;
                                if (k[0] === 6)
                                    keys.add(k[1]);
                            }
                        }
                        catch (e_33_1) { e_33 = { error: e_33_1 }; }
                        finally {
                            try {
                                if (e_34_1 && !e_34_1.done && (_b = e_34.return)) _b.call(e_34);
                            }
                            finally { if (e_33) throw e_33.error; }
                        }
                    }
                }
                catch (e_32_1) { e_32 = { error: e_32_1 }; }
                finally {
                    try {
                        if (_d && !_d.done && (_a = _c.return)) _a.call(_c);
                    }
                    finally { if (e_32) throw e_32.error; }
                }
        var F = S.index.hair_front_layers, B = S.index.hair_back_layers;
        if (keys.size && __spreadArray([], __read(keys), false).every(function (k) { return F.includes(k); }))
            return 'front';
        if (keys.size && __spreadArray([], __read(keys), false).every(function (k) { return B.includes(k); }))
            return 'back';
        return 'mixed';
    }
    // 머리 장식(look.head)을 쓰고 벗을 수 있는 차림인가: 기본 헤어이고, 제 옷 차림이거나 제 모자가 그려진 옷(tr.hat)일 때
    function headLookFits(pose) {
        var X = S.extras, items = (pose.items || []).filter(function (i) { return !(pose.hidden && pose.hidden.has(i)); });
        if (pose.hair !== S.index.chars[pose.char].default_hair || items.some(function (i) { return X.vehicles[i]; }))
            return false;
        var tr = items.map(function (i) { return X.transforms[i]; }).find(Boolean);
        return !tr || !!(tr.look || (tr.costume && tr.hat));
    }
    function plan(pose) {
        var e_35, _a, e_36, _b, e_37, _c, e_38, _d;
        var c = S.chars[pose.char], ix = S.index.chars[pose.char], X = S.extras;
        var items = (pose.items || []).filter(function (i) { return !(pose.hidden && pose.hidden.has(i)); });
        // 쓰기 · 벗기 외형(index chars[].look, avatarlib.py LOOK_TOGGLE): pose.lookOff 면 벗은 몸(look.body)을 쓰고 머리 장식(look.head)을 그리지 않는다.
        // 머리 장식과 옷에 그려진 모자(tr.hat)는 기본 헤어일 때만 (hatOn)
        var lk = ix.look || {}, hatOn = !pose.lookOff && pose.hair === ix.default_hair;
        var body = pose.lookOff && lk.body ? lk.body : ix.body, bm = pose.motion, drawBody = true;
        // DB 0298 col 8 row 12: the body that holds a weapon (벤야 only: 38281 draws the shaft her 사이드 / 해머 skins leave out)
        var wb12 = c.weapon_body && c.weapon_body['12'];
        if (wb12 && wb12 !== 65535 && wb12 !== ix.body && items.some(function (i) { return (c.byId[i] || {}).slot === 'weapon'; }))
            body = wb12;
        var hairRec = pose.hair >= 0 ? c.hairById[pose.hair] : null;
        var drawHair = !!hairRec;
        var rest = items.slice();
        var extra = [];
        // pose.raw (cloak screen): pose.motion is the cloak animation's own motion id, not a character motion to map
        var tf = items.map(function (i) { return [i, X.transforms[i]]; }).find(function (_a) {
            var _b = __read(_a, 2), i = _b[0], tr = _b[1];
            return tr && (pose.raw || tr.motions[pose.motion] !== undefined);
        });
        var veh = items.map(function (i) { return [i, X.vehicles[i]]; }).find(function (_a) {
            var _b = __read(_a, 2), i = _b[0], v = _b[1];
            return v;
        });
        if (tf) {
            var _e = __read(tf, 2), iid_1 = _e[0], tr = _e[1];
            body = tr.anim;
            bm = pose.raw ? pose.motion : tr.motions[pose.motion];
            // an outfit with the hair painted in: a chosen hair style is drawn on the hairless body (DB 0293 alt 0, avatarlib.bald_body)
            // 머리와 함께 외형의 모자가 그려진 옷(tr.hat, 오를란느 제복(이스핀)): 기본 헤어이고 벗지 않았으면 헤어 대신 그 머리 · 모자를 그린다
            if (tr.costume && tr.hair_baked && drawHair && tr.bald && !(tr.hat && hatOn))
                body = tr.bald;
            else if (!tr.costume || (tr.hair_baked && !(tr.deco_hair && pose.decoOff)))
                drawHair = false; // 머리를 그려 넣은 옷도 머리 장식을 끄면 게임 헤어 (tr.deco_hair)
            rest = !tr.costume ? [] : rest.filter(function (i) { return i !== iid_1 && ['head', 'face', 'body', 'back', 'foot', 'weapon', 'sub'].includes((c.byId[i] || {}).slot); });
            if (tr.effect)
                extra.push([tr.effect, [bm], 3, 'transform' + iid_1 + '_fx']); // only in the motions the overlay was made for
            if (tr.under)
                extra.push([tr.under, [bm], 3, 'transform' + iid_1 + '_fx']); // a second overlay; its own layer key puts it behind the back hair
            // 머리 장신구 (확장 의상 컨셉아트, avatar-art tools\sim_build.py DECO_*): pose.decoOff 면 그리지 않는다 (2026-12-18 사용자: "꾸미기 위에 버튼에 머리 장식")
            if (tr.deco && !pose.decoOff)
                extra.push([tr.deco, [bm], 3, 'transform' + iid_1 + '_fx']);
            if (tr.deco_under && !pose.decoOff)
                extra.push([tr.deco_under, [bm], 3, 'transform' + iid_1 + '_fx']);
        }
        else if (veh) {
            var _f = __read(veh, 2), iid_2 = _f[0], v_2 = _f[1];
            var alt = v_2.alt && v_2.alt[pose.char];
            if (alt)
                v_2 = X.vehicles[alt]; // generic old vehicle -> this character's painted row
            var gi = Math.min(S.index.vehicle_group[pose.motion] || 0, v_2.groups.length - 1), g = v_2.groups[gi];
            if (g.vehicle[0] === 65535)
                drawBody = drawHair = false; // painted row: the rider anim already holds the seated character
            else if (g.motion)
                bm = g.motion;
            else if (motionsOf(S.anims[body]).includes(14))
                bm = 14; // no rider motion given: sit (a guess)
            try {
                for (var _g = __values(['rider', 'vehicle', 'effect']), _h = _g.next(); !_h.done; _h = _g.next()) {
                    var key = _h.value;
                    var _j = __read(g[key], 2), a = _j[0], m = _j[1];
                    if (a && a !== 65535)
                        extra.push([a, [m, bm, 0, 'any'], 3, 'vehicle' + iid_2 + '_' + key]);
                }
            }
            catch (e_35_1) { e_35 = { error: e_35_1 }; }
            finally {
                try {
                    if (_h && !_h.done && (_a = _g.return)) _a.call(_g);
                }
                finally { if (e_35) throw e_35.error; }
            }
            rest = rest.filter(function (i) { return i !== iid_2; });
        }
        var out = [[body, drawBody ? [bm] : null, 0, 'body']];
        if (drawHair && pose.hairMode !== 'none') {
            try {
                for (var _k = __values(hairRec.anims), _l = _k.next(); !_l.done; _l = _k.next()) {
                    var a = _l.value;
                    var A = S.anims[a];
                    if (!A)
                        continue;
                    var part = hairLayersOf(A);
                    if (pose.hairMode === 'front' && part === 'back')
                        continue;
                    if (pose.hairMode === 'back' && part === 'front')
                        continue;
                    out.push([a, [bm, 0], 2, 'hair']);
                }
            }
            catch (e_36_1) { e_36 = { error: e_36_1 }; }
            finally {
                try {
                    if (_l && !_l.done && (_b = _k.return)) _b.call(_k);
                }
                finally { if (e_36) throw e_36.error; }
            }
        }
        // the face parts follow the body motion only (no fallback to the idle face in motions they lack)
        if (drawBody && (!tf || tf[1].costume))
            try {
                for (var _m = __values(faceParts(pose)), _o = _m.next(); !_o.done; _o = _m.next()) {
                    var _p = __read(_o.value, 2), a = _p[0], tag = _p[1];
                    out.push([a, [bm], 2, tag]);
                }
            }
            catch (e_37_1) { e_37 = { error: e_37_1 }; }
            finally {
                try {
                    if (_o && !_o.done && (_c = _m.return)) _c.call(_m);
                }
                finally { if (e_37) throw e_37.error; }
            }
        out.push.apply(out, __spreadArray([], __read(extra), false));
        // 머리 장식(이스핀 베레모): 기본 헤어 · 제 옷 차림이고 투구 확장 칸에 보이는 것이 없을 때 (avatarlib.py plan 과 짝)
        if (lk.head && hatOn && drawBody && !veh && (!tf || tf[1].look) && !items.some(function (i) { return (c.byId[i] || {}).slot === 'head'; }))
            try {
                for (var _q = __values(lk.head), _r = _q.next(); !_r.done; _r = _q.next()) {
                    var a = _r.value;
                    out.push([a, [bm, 0], 4, 'head_default']);
                }
            }
            catch (e_38_1) { e_38 = { error: e_38_1 }; }
            finally {
                try {
                    if (_r && !_r.done && (_d = _q.return)) _d.call(_q);
                }
                finally { if (e_38) throw e_38.error; }
            }
        rest.forEach(function (iid, n) {
            var it = c.byId[iid];
            if (!it)
                return;
            if (X.footprints[iid]) {
                out.push([X.footprints[iid], 'foot', 4 + n, 'foot' + iid]);
                return;
            }
            if (it.src === 'transform' || it.src === 'vehicle')
                return; // not active in this motion: draws nothing (avatarlib.plan)
            // 효과 · 펫 아이템은 고정 동작 하나(it.fxm). 공용 몸 덧그림(generic_anims)과 무기는 그 동작이 있을 때만 (기본 동작으로 대신하지 않는다).
            // 무기의 빛(동작 0 뿐)은 'ride': 무기를 든 어느 동작에서든 무기의 Effect 점에 걸려 제 주기로 돈다. pose.weaponFx === false 면 광선(WEAPON_BEAM)만 끈다
            var wpn = it.slot === 'weapon' || it.slot === 'sub';
            it.anims.forEach(function (a, k) { return out.push([a, it.fxm ? [it.fxm[k], 'any'] : (S.generic.has(+a) ? [bm] : wpn ? [bm, 'ride'] : [bm, 0]), 4 + n, 'item' + iid, !!(it.fxh && it.fxh[k]), it.fxd ? it.fxd[k] : null, it.fxl ? it.fxl[k] : null]); });
        });
        // resolve motions now that we know the animations
        return out.map(function (_a) {
            var _b = __read(_a, 7), a = _b[0], want = _b[1], pri = _b[2], tag = _b[3], head = _b[4], fd = _b[5], fl = _b[6];
            var A = S.anims[a];
            var m = null;
            if (want === 'foot')
                m = 'foot';
            else if (want && A && want[1] === 'ride') {
                m = resolveMotion(A, want[0]);
                // pose.weaponFx === false: 예프넨 소드셰이프 광선 (WEAPON_BEAM) only - the other lights always show
                if (m === null && ridesOnWeapon(A) && (pose.weaponFx !== false || !WEAPON_BEAM.has(+a)))
                    m = 0;
            }
            else if (want && A)
                m = resolveMotion.apply(void 0, __spreadArray([A], __read(want), false));
            return { a: a, m: m, pri: pri, tag: tag, head: !!head, fd: fd !== null && fd !== void 0 ? fd : null, fl: fl !== null && fl !== void 0 ? fl : null }; // fd / fl: an effect's own direction / default layer (avatarlib.fx_dir / fx_layer)
        });
    }
    function animIds(pose) {
        var e_39, _a, e_40, _b, e_41, _c, e_42, _d, e_43, _e;
        var c = S.chars[pose.char], ix = S.index.chars[pose.char], X = S.extras, ids = new Set([ix.body]);
        if (c.weapon_body && c.weapon_body['12'] && c.weapon_body['12'] !== 65535)
            ids.add(c.weapon_body['12']); // weapon-holding body (벤야)
        var h = pose.hair >= 0 ? c.hairById[pose.hair] : null;
        if (h)
            h.anims.forEach(function (a) { return ids.add(a); });
        if (ix.look) {
            if (ix.look.body)
                ids.add(ix.look.body);
            try {
                for (var _f = __values(ix.look.head || []), _g = _f.next(); !_g.done; _g = _f.next()) {
                    var a = _g.value;
                    ids.add(a);
                }
            }
            catch (e_39_1) { e_39 = { error: e_39_1 }; }
            finally {
                try {
                    if (_g && !_g.done && (_a = _f.return)) _a.call(_f);
                }
                finally { if (e_39) throw e_39.error; }
            }
        }
        try {
            for (var _h = __values(faceParts(pose)), _j = _h.next(); !_j.done; _j = _h.next()) {
                var _k = __read(_j.value, 1), a = _k[0];
                ids.add(a);
            }
        }
        catch (e_40_1) { e_40 = { error: e_40_1 }; }
        finally {
            try {
                if (_j && !_j.done && (_b = _h.return)) _b.call(_h);
            }
            finally { if (e_40) throw e_40.error; }
        }
        try {
            for (var _l = __values(pose.items || []), _m = _l.next(); !_m.done; _m = _l.next()) {
                var i = _m.value;
                var it = c.byId[i];
                if (it)
                    it.anims.forEach(function (a) { return ids.add(a); });
                var tr = X.transforms[i];
                if (tr) {
                    ids.add(tr.anim);
                    if (tr.bald)
                        ids.add(tr.bald);
                    if (tr.effect)
                        ids.add(tr.effect);
                    if (tr.under)
                        ids.add(tr.under);
                    if (tr.deco)
                        ids.add(tr.deco);
                    if (tr.deco_under)
                        ids.add(tr.deco_under);
                }
                var v_3 = X.vehicles[i];
                if (v_3 && v_3.alt && v_3.alt[pose.char])
                    v_3 = X.vehicles[v_3.alt[pose.char]];
                if (v_3)
                    try {
                        for (var _o = (e_42 = void 0, __values(v_3.groups)), _p = _o.next(); !_p.done; _p = _o.next()) {
                            var g = _p.value;
                            try {
                                for (var _q = (e_43 = void 0, __values(['rider', 'vehicle', 'effect'])), _r = _q.next(); !_r.done; _r = _q.next()) {
                                    var k = _r.value;
                                    if (g[k][0] && g[k][0] !== 65535)
                                        ids.add(g[k][0]);
                                }
                            }
                            catch (e_43_1) { e_43 = { error: e_43_1 }; }
                            finally {
                                try {
                                    if (_r && !_r.done && (_e = _q.return)) _e.call(_q);
                                }
                                finally { if (e_43) throw e_43.error; }
                            }
                        }
                    }
                    catch (e_42_1) { e_42 = { error: e_42_1 }; }
                    finally {
                        try {
                            if (_p && !_p.done && (_d = _o.return)) _d.call(_o);
                        }
                        finally { if (e_42) throw e_42.error; }
                    }
                if (X.footprints[i])
                    ids.add(X.footprints[i]);
            }
        }
        catch (e_41_1) { e_41 = { error: e_41_1 }; }
        finally {
            try {
                if (_m && !_m.done && (_c = _l.return)) _c.call(_l);
            }
            finally { if (e_41) throw e_41.error; }
        }
        return __spreadArray([], __read(ids), false);
    }
    function animBottom(A, motion, dir) {
        var e_44, _a, e_45, _b;
        var d = dirData(A, motion, dir);
        var low = 0;
        if (d)
            try {
                for (var _c = __values(d.e), _d = _c.next(); !_d.done; _d = _c.next()) {
                    var e = _d.value;
                    try {
                        for (var e_46 = (e_45 = void 0, __values(e)), e_46_1 = e_46.next(); !e_46_1.done; e_46_1 = e_46.next()) {
                            var k = e_46_1.value;
                            if (k[0] !== 0)
                                continue;
                            var t = S.texs[k[2]], fr = t && t.meta.f[k[3]];
                            if (fr)
                                low = Math.max(low, fr[5] + k[6] + fr[3]);
                        }
                    }
                    catch (e_45_1) { e_45 = { error: e_45_1 }; }
                    finally {
                        try {
                            if (e_46_1 && !e_46_1.done && (_b = e_46.return)) _b.call(e_46);
                        }
                        finally { if (e_45) throw e_45.error; }
                    }
                }
            }
            catch (e_44_1) { e_44 = { error: e_44_1 }; }
            finally {
                try {
                    if (_d && !_d.done && (_a = _c.return)) _a.call(_c);
                }
                finally { if (e_44) throw e_44.error; }
            }
        return low;
    }
    function texIds(animList) {
        var e_47, _a, e_48, _b, e_49, _c;
        var t = new Set();
        try {
            for (var animList_1 = __values(animList), animList_1_1 = animList_1.next(); !animList_1_1.done; animList_1_1 = animList_1.next()) {
                var a = animList_1_1.value;
                var A = S.anims[a];
                if (!A)
                    continue;
                for (var m in A.m)
                    for (var dv in A.m[m])
                        try {
                            for (var _d = (e_48 = void 0, __values(A.m[m][dv].e)), _e = _d.next(); !_e.done; _e = _d.next()) {
                                var e = _e.value;
                                try {
                                    for (var e_50 = (e_49 = void 0, __values(e)), e_50_1 = e_50.next(); !e_50_1.done; e_50_1 = e_50.next()) {
                                        var k = e_50_1.value;
                                        if (k[0] === 0)
                                            t.add(k[2]);
                                    }
                                }
                                catch (e_49_1) { e_49 = { error: e_49_1 }; }
                                finally {
                                    try {
                                        if (e_50_1 && !e_50_1.done && (_c = e_50.return)) _c.call(e_50);
                                    }
                                    finally { if (e_49) throw e_49.error; }
                                }
                            }
                        }
                        catch (e_48_1) { e_48 = { error: e_48_1 }; }
                        finally {
                            try {
                                if (_e && !_e.done && (_b = _d.return)) _b.call(_d);
                            }
                            finally { if (e_48) throw e_48.error; }
                        }
            }
        }
        catch (e_47_1) { e_47 = { error: e_47_1 }; }
        finally {
            try {
                if (animList_1_1 && !animList_1_1.done && (_a = animList_1.return)) _a.call(animList_1);
            }
            finally { if (e_47) throw e_47.error; }
        }
        return __spreadArray([], __read(t), false);
    }
    function prepare(pose, onProgress) {
        return __awaiter(this, void 0, void 0, function () {
            var ids, tids, n;
            return __generator(this, function (_a) {
                switch (_a.label) {
                    case 0: return [4 /*yield*/, loadChar(pose.char)];
                    case 1:
                        _a.sent();
                        ids = animIds(pose);
                        return [4 /*yield*/, Promise.all(ids.map(loadAnim))];
                    case 2:
                        _a.sent();
                        tids = texIds(ids);
                        n = 0;
                        return [4 /*yield*/, Promise.all(tids.map(function (t) { return loadTex(t).then(function () { n++; if (onProgress)
                                onProgress(n, tids.length); }); }))];
                    case 3:
                        _a.sent();
                        return [2 /*return*/];
                }
            });
        });
    }
    // ------------------------------------------------------------------ compose
    var BODY_Z = 0;
    function z(a) { if (S.index.marker_layers.includes(a))
        return -1000; return S.index.layer_pos[a] || 0; }
    // the layer a direction's layer key sets (the last one, as animLayers reads it); null: the direction has none
    function keyLayer(a, motion, dir) {
        var e_51, _a, e_52, _b;
        var d = dirData(a, motion, dir);
        if (!d)
            return null;
        var l = null;
        try {
            for (var _c = __values(d.e), _d = _c.next(); !_d.done; _d = _c.next()) {
                var e = _d.value;
                try {
                    for (var e_53 = (e_52 = void 0, __values(e)), e_53_1 = e_53.next(); !e_53_1.done; e_53_1 = e_53.next()) {
                        var k = e_53_1.value;
                        if (k[0] === 6)
                            l = k[1];
                    }
                }
                catch (e_52_1) { e_52 = { error: e_52_1 }; }
                finally {
                    try {
                        if (e_53_1 && !e_53_1.done && (_b = e_53.return)) _b.call(e_53);
                    }
                    finally { if (e_52) throw e_52.error; }
                }
            }
        }
        catch (e_51_1) { e_51 = { error: e_51_1 }; }
        finally {
            try {
                if (_d && !_d.done && (_a = _c.return)) _a.call(_c);
            }
            finally { if (e_51) throw e_51.error; }
        }
        return l;
    }
    // 예프넨 소드셰이프 광선 (동작 0 뿐, 층 키 1): 손잡이의 층을 따른다 (앞이면 앞, 돌아서면 뒤)
    var WEAPON_BEAM = new Set([108892, 113556]);
    // 무기의 Effect 점에 걸린 빛(ridesOnWeapon)도 같이: 무기의 층에, 무기 위에 그린다
    var onWeapon = function (a) { return WEAPON_BEAM.has(a) || (!!S.anims[a] && ridesOnWeapon(S.anims[a])); };
    // the layer of each worn weapon / off-hand item's own weapon animation in this motion / facing (the first of its
    // animations with a layer key, beams left out): the WEAPON_BEAM animations are drawn on it
    function weaponLayers(pose, P) {
        var e_54, _a;
        var c = S.chars[pose.char], out = {};
        try {
            for (var P_1 = __values(P), P_1_1 = P_1.next(); !P_1_1.done; P_1_1 = P_1.next()) {
                var p = P_1_1.value;
                if (p.m === null || !String(p.tag).startsWith('item') || out[p.tag] !== undefined || onWeapon(p.a))
                    continue;
                var it = c && c.byId[+p.tag.slice(4)];
                if (!it || (it.slot !== 'weapon' && it.slot !== 'sub'))
                    continue;
                var l = keyLayer(S.anims[p.a], p.m, pose.dir);
                if (l !== null)
                    out[p.tag] = l;
            }
        }
        catch (e_54_1) { e_54 = { error: e_54_1 }; }
        finally {
            try {
                if (P_1_1 && !P_1_1.done && (_a = P_1.return)) _a.call(P_1);
            }
            finally { if (e_54) throw e_54.error; }
        }
        return out;
    }
    // the textures an animation draws (every motion / facing), cached per animation id
    var texSets = {};
    function texSetOf(a) {
        var e_55, _a, e_56, _b, e_57, _c, e_58, _d;
        if (!a || !S.anims[a])
            return new Set();
        if (texSets[a])
            return texSets[a];
        var o = new Set();
        try {
            for (var _e = __values(Object.values(S.anims[a].m)), _f = _e.next(); !_f.done; _f = _e.next()) {
                var m = _f.value;
                try {
                    for (var _g = (e_56 = void 0, __values(Object.values(m))), _h = _g.next(); !_h.done; _h = _g.next()) {
                        var d = _h.value;
                        if (d !== 'M')
                            try {
                                for (var _j = (e_57 = void 0, __values(d.e)), _k = _j.next(); !_k.done; _k = _j.next()) {
                                    var e = _k.value;
                                    try {
                                        for (var e_59 = (e_58 = void 0, __values(e)), e_59_1 = e_59.next(); !e_59_1.done; e_59_1 = e_59.next()) {
                                            var k = e_59_1.value;
                                            if (k[0] === 0)
                                                o.add(k[2]);
                                        }
                                    }
                                    catch (e_58_1) { e_58 = { error: e_58_1 }; }
                                    finally {
                                        try {
                                            if (e_59_1 && !e_59_1.done && (_d = e_59.return)) _d.call(e_59);
                                        }
                                        finally { if (e_58) throw e_58.error; }
                                    }
                                }
                            }
                            catch (e_57_1) { e_57 = { error: e_57_1 }; }
                            finally {
                                try {
                                    if (_k && !_k.done && (_c = _j.return)) _c.call(_j);
                                }
                                finally { if (e_57) throw e_57.error; }
                            }
                    }
                }
                catch (e_56_1) { e_56 = { error: e_56_1 }; }
                finally {
                    try {
                        if (_h && !_h.done && (_b = _g.return)) _b.call(_g);
                    }
                    finally { if (e_56) throw e_56.error; }
                }
            }
        }
        catch (e_55_1) { e_55 = { error: e_55_1 }; }
        finally {
            try {
                if (_f && !_f.done && (_a = _e.return)) _a.call(_e);
            }
            finally { if (e_55) throw e_55.error; }
        }
        return (texSets[a] = o);
    }
    // 의상 몸과 맨몸의 Head 점이 똑같은 프레임의 비율 (그 동작 · 방향, 두 애니메이션의 길이가 같을 때만. 다르면 0). 한 번 세어 둔다
    var headAgree = new Map();
    function headAgreement(costA, baseA, m, dir) {
        var e_60, _a, e_61, _b, e_62, _c;
        var key = "".concat(costA, "|").concat(baseA, "|").concat(m, "|").concat(dir);
        if (headAgree.has(key))
            return headAgree.get(key);
        var dc = dirData(S.anims[costA], m, dir), db = dirData(S.anims[baseA], m, dir);
        var same = 0, n = 0;
        if (dc && db && dc.mt === db.mt) {
            var times = new Set();
            try {
                for (var _d = __values(dc.e), _e = _d.next(); !_e.done; _e = _d.next()) {
                    var e = _e.value;
                    try {
                        for (var e_63 = (e_61 = void 0, __values(e)), e_63_1 = e_63.next(); !e_63_1.done; e_63_1 = e_63.next()) {
                            var k = e_63_1.value;
                            if (k[0] === 0)
                                times.add(k[1]);
                        }
                    }
                    catch (e_61_1) { e_61 = { error: e_61_1 }; }
                    finally {
                        try {
                            if (e_63_1 && !e_63_1.done && (_b = e_63.return)) _b.call(e_63);
                        }
                        finally { if (e_61) throw e_61.error; }
                    }
                }
            }
            catch (e_60_1) { e_60 = { error: e_60_1 }; }
            finally {
                try {
                    if (_e && !_e.done && (_a = _d.return)) _a.call(_d);
                }
                finally { if (e_60) throw e_60.error; }
            }
            try {
                for (var times_1 = __values(times), times_1_1 = times_1.next(); !times_1_1.done; times_1_1 = times_1.next()) {
                    var tt = times_1_1.value;
                    var a = {}, b = {};
                    animLayers(S.anims[costA], m, dir, tt, null, a, true);
                    animLayers(S.anims[baseA], m, dir, tt, null, b, true);
                    if (!a.Head || !b.Head)
                        continue;
                    n++;
                    if (a.Head[0] === b.Head[0] && a.Head[1] === b.Head[1])
                        same++;
                }
            }
            catch (e_62_1) { e_62 = { error: e_62_1 }; }
            finally {
                try {
                    if (times_1_1 && !times_1_1.done && (_c = times_1.return)) _c.call(times_1);
                }
                finally { if (e_62) throw e_62.error; }
            }
        }
        var r = n ? same / n : 0;
        headAgree.set(key, r);
        return r;
    }
    function compose(pose, t) {
        var e_64, _a, e_65, _b, e_66, _c, e_67, _d;
        var _e, _f, _g;
        var P = plan(pose), body = P[0], layers = [], attach = {}, WL = weaponLayers(pose, P);
        // attach points each piece of a worn weapon handed on, per item: a two-handed weapon is two pieces with an Effect2 each
        // (나야트레이 액스, 이솔렛 글라디우스·크리스) and its light (132576 의 반짝임) hangs on every piece, not only the last one
        var pieceAt = {}, pieceLayer = new Map();
        // loose: a costume standing in for the body may be made of attach keys (리체 잠옷) - no parent exists for the body itself
        // 확장 의상 염색: pose.cdye = {part index: 'rrggbb'} of the worn outfit, applied only while that outfit is the body
        var cdi = pose.cdye && Object.keys(pose.cdye).length ? (pose.items || []).find(function (i) { return S.extras.transforms[i] && [S.extras.transforms[i].anim, S.extras.transforms[i].bald].includes(body.a) && costumeDyes(i).length; }) : undefined;
        // on the hairless body the chosen hair style shows instead: the outfit's '머리' part is not dyed
        var cdye = pose.cdye;
        if (cdi !== undefined && body.a !== S.extras.transforms[cdi].anim) {
            cdye = {};
            costumeDyes(cdi).forEach(function (_a, k) {
                var _b = __read(_a, 1), n = _b[0];
                if (pose.cdye[k] && !n.startsWith('머리'))
                    cdye[k] = pose.cdye[k];
            });
        }
        // 기본 의상 염색: pose.bdye = {part index: preset index or 'rrggbb'}, only while the character's own body is drawn (its weapon
        // bodies included), not a costume / transform standing in for it
        // 기본 외형 바꾸기(클로에 연미복, extras look): 팔레트가 기본 몸과 같아 기본 의상 염색이 그대로 든다
        var lookBody = (pose.items || []).some(function (i) { var tr = S.extras.transforms[i]; return tr && tr.look && tr.anim === body.a; });
        var cb = S.chars[pose.char], ownBody = cb && (lookBody || body.a === S.index.chars[pose.char].body || body.a === (S.index.chars[pose.char].look || {}).body || Object.values(cb.weapon_body || {}).includes(body.a));
        var bdye = ownBody && pose.bdye && Object.keys(pose.bdye).length ? pose.bdye : null;
        // 기본 의상의 '머리' 부위 (벤야 머리 염색약 블랙 / 실버 …): 몸에는 머리가 없고 헤어 스타일이 같은 팔레트 번호로 그려진다
        // (머리핀처럼 헤어 그림에 든 다른 부위도). 헤어 염색을 고르지 않았으면 기본 의상 염색 그대로 헤어도 칠한다
        var hairB = bdye;
        // 염색은 텍스처 팔레트를 바꾸므로 같은 텍스처를 그리는 다른 애니메이션(의상 덧그림, 몸 텍스처를 같이 쓰는 겹침)에도 든다
        var dyeTex = cdi !== undefined ? new Set(__spreadArray(__spreadArray([], __read(texSetOf(body.a)), false), __read(texSetOf(S.extras.transforms[cdi].effect)), false)) : bdye ? texSetOf(body.a) : null;
        if (body.m !== null)
            try {
                for (var _h = __values(animLayers(S.anims[body.a], body.m, pose.dir, t, null, attach, true)), _j = _h.next(); !_j.done; _j = _h.next()) {
                    var L = _j.value;
                    if (cdi !== undefined)
                        L.img = costumeImage(L.tex, cdi, cdye);
                    else if (bdye)
                        L.img = baseImage(L.tex, pose.char, bdye);
                    layers.push(Object.assign(L, { z: BODY_Z, pri: 0, tag: 'body' }));
                }
            }
            catch (e_64_1) { e_64 = { error: e_64_1 }; }
            finally {
                try {
                    if (_j && !_j.done && (_a = _h.return)) _a.call(_h);
                }
                finally { if (e_64) throw e_64.error; }
            }
        // 머리 없는 확장 의상: 헤어가 붙는 점(Head · Hair…)이 맨몸 점과 3px 안으로 다르면 맨몸 점을 쓴다.
        // 그 동작 · 방향 프레임의 70% 이상이 맨몸과 점이 같을 때만 (headAgreement), 그 밖에는 의상의 점 그대로
        var baseBody = S.index.chars[pose.char].body;
        if (body.m !== null && !pose.raw && body.a !== baseBody && dirData(S.anims[baseBody], body.m, pose.dir)
            && (pose.items || []).some(function (i) { var tr = S.extras.transforms[i]; return tr && tr.costume && !tr.hair_baked && tr.anim === body.a; })
            && headAgreement(body.a, baseBody, body.m, pose.dir) >= 0.7) {
            var own = {};
            animLayers(S.anims[baseBody], body.m, pose.dir, t, null, own, true);
            for (var n in attach) {
                if (!/^(Head|Hair)/.test(n) || !own[n])
                    continue;
                if (Math.abs(own[n][0] - attach[n][0]) <= 3 && Math.abs(own[n][1] - attach[n][1]) <= 3)
                    attach[n] = own[n];
            }
        }
        // 벤야: 확장 의상(수영복 …)을 입으면 몸이 의상 그림으로 바뀌어, 무기 든 몸(0298 col 8 row 12)에 그려진 사이드 / 해머의
        // 자루가 없어진다. 무기를 들고 있으면 무기 든 몸과 기본 몸이 다른 픽셀(= 자루, shaftLayer)을 의상 몸 바로 위에 얹는다
        var ixc = S.index.chars[pose.char], wb = cb && cb.weapon_body && cb.weapon_body['12'];
        if (body.m !== null && !pose.raw && wb && wb !== 65535 && body.a !== wb && body.a !== ixc.body
            && (pose.items || []).some(function (i) { return !(pose.hidden && pose.hidden.has(i)) && (cb.byId[i] || {}).slot === 'weapon'; })) {
            var sl = shaftLayer(cb, ixc, pose.motion, pose.dir, t);
            if (sl)
                layers.push(Object.assign(sl, { z: BODY_Z, pri: 0.5, tag: 'body' }));
        }
        var _loop_3 = function (p) {
            var e_68, _m, e_69, _o, e_70, _p, e_71, _q;
            if (p.m === null)
                return "continue";
            if (p.m === 'foot') {
                layers.push.apply(layers, __spreadArray([], __read(footprintLayers(p, body.m, pose.dir, t, pose.footStep)), false));
                return "continue";
            }
            // DB 0199 vehicles have no layer keys: 'rider' = the part behind the character, 'vehicle' = the part in front of it
            var zv = p.tag.endsWith('_vehicle') ? 40 : p.tag.endsWith('_rider') ? -40 : null;
            var dye = p.tag === 'hair' && pose.dye > 0 ? pose.dye : 0;
            // kind-0 attached effect (통통 농구공, 열혈 축구공): its bounce lands on the top of the head (avatarlib.fx_on_head)
            var dx = 0, dy = 0;
            if (p.head && attach.Head) {
                dx = attach.Head[0];
                dy = attach.Head[1] - 8 - animBottom(S.anims[p.a], p.m, pose.dir);
            }
            var F = S.index.hair_front_layers, B = S.index.hair_back_layers;
            // 이 방향 프레임이 없는 효과는 기준 방향(p.fd)을 그리고, FX_FIXED_DIR 은 늘 그린다.
            // 같은 아이템의 다른 애니메이션이 이 방향을 가지면(방향별로 나뉜 아이템: 붉은 후광 96584 / 96585) 바꾸지 않는다
            var split = P.some(function (q) { return q !== p && q.tag === p.tag && q.m !== null && q.m !== 'foot' && dirData(S.anims[q.a], q.m, pose.dir); });
            var dv = p.fd !== null && dirData(S.anims[p.a], p.m, p.fd) && (FX_FIXED_DIR.has(p.a) || (!split && !dirData(S.anims[p.a], p.m, pose.dir))) ? p.fd : pose.dir;
            // an effect animation without layer keys: in front / behind by its kind (avatarlib.fx_layer: 하트 뿅뿅 in front)
            var dd = p.fl !== null ? dirData(S.anims[p.a], p.m, dv) : null;
            var fl = dd && !dd.e.some(function (e) { return e.some(function (k) { return k[0] === 6; }); }) ? p.fl : null;
            // a worn weapon / off-hand item (its pieces may have no layer keys: 이자크 카라, 란지에 피스톨 - WL has nothing for them)
            var wit = String(p.tag).startsWith('item') ? S.chars[pose.char].byId[+p.tag.slice(4)] : null;
            var isWpn = !!wit && (wit.slot === 'weapon' || wit.slot === 'sub');
            var lit = isWpn && onWeapon(p.a);
            // 무기에 걸린 빛: 걸린 조각의 층(아래 pieceLayer), 없으면 무기의 층(WL = 첫 조각의 층)
            var wl = fl === null && lit ? WL[p.tag] : undefined;
            // 렌즈·립: 몸 애니메이션의 틱 (몸이 이 동작을 한 바퀴 도는 동안 같은 시각)
            var onClock = void 0;
            if (p.tag === 'eye' || p.tag === 'lip') {
                var bd = body.m !== null && dirData(S.anims[body.a], body.m, pose.dir);
                onClock = bd && bd.mt > 0 ? t % (bd.mt + 1) : 0;
            }
            // a weapon piece: keep its own points; a light on a weapon: once per piece that has the point it hangs on
            var piece = isWpn && !lit ? {} : null;
            // pieces handing the same points at the same place (a one-handed weapon cut into a front and a back half) count once
            var parents = [attach];
            if (lit && pieceAt[p.tag] && pieceAt[p.tag].length > 1) {
                var seen = new Set();
                parents = [];
                var _loop_4 = function (q) {
                    var key = Object.keys(q).filter(function (n) { return n.startsWith('Effect'); }).sort().map(function (n) { return n + ':' + Math.round(q[n][0]) + ',' + Math.round(q[n][1]); }).join(' ');
                    if (!key || seen.has(key))
                        return "continue";
                    seen.add(key);
                    parents.push(q);
                };
                try {
                    for (var _r = (e_68 = void 0, __values(pieceAt[p.tag])), _s = _r.next(); !_s.done; _s = _r.next()) {
                        var q = _s.value;
                        _loop_4(q);
                    }
                }
                catch (e_68_1) { e_68 = { error: e_68_1 }; }
                finally {
                    try {
                        if (_s && !_s.done && (_m = _r.return)) _m.call(_r);
                    }
                    finally { if (e_68) throw e_68.error; }
                }
                if (!parents.length)
                    parents = [attach];
            }
            var drawn = [];
            try {
                for (var parents_1 = (e_69 = void 0, __values(parents)), parents_1_1 = parents_1.next(); !parents_1_1.done; parents_1_1 = parents_1.next()) {
                    var par = parents_1_1.value;
                    var got = animLayers(S.anims[p.a], p.m, dv, t, par, piece || attach, false, onClock);
                    // 층 키 없는 무기 빛: 걸린 조각의 층(pieceLayer), 없으면 무기의 층, 없으면 기본 층. 부모가 하나면 무기의 층 먼저
                    var pl = !lit || fl !== null ? undefined : par !== attach && pieceLayer.has(par) ? pieceLayer.get(par) : wl !== null && wl !== void 0 ? wl : pieceLayer.get(par);
                    if (pl !== undefined)
                        try {
                            for (var got_1 = (e_70 = void 0, __values(got)), got_1_1 = got_1.next(); !got_1_1.done; got_1_1 = got_1.next()) {
                                var L = got_1_1.value;
                                L.layer = pl;
                            }
                        }
                        catch (e_70_1) { e_70 = { error: e_70_1 }; }
                        finally {
                            try {
                                if (got_1_1 && !got_1_1.done && (_p = got_1.return)) _p.call(got_1);
                            }
                            finally { if (e_70) throw e_70.error; }
                        }
                    drawn.push.apply(drawn, __spreadArray([], __read(got), false));
                }
            }
            catch (e_69_1) { e_69 = { error: e_69_1 }; }
            finally {
                try {
                    if (parents_1_1 && !parents_1_1.done && (_o = parents_1.return)) _o.call(parents_1);
                }
                finally { if (e_69) throw e_69.error; }
            }
            if (piece) {
                Object.assign(attach, piece);
                (pieceAt[p.tag] = pieceAt[p.tag] || []).push(piece);
                if (drawn.length) {
                    pieceLayer.set(piece, drawn[drawn.length - 1].layer);
                    pieceLayer.set(attach, drawn[drawn.length - 1].layer);
                }
            }
            try {
                for (var drawn_1 = (e_71 = void 0, __values(drawn)), drawn_1_1 = drawn_1.next(); !drawn_1_1.done; drawn_1_1 = drawn_1.next()) {
                    var L = drawn_1_1.value;
                    if (fl !== null)
                        L.layer = fl;
                    else if (FX_LAYER_SWAP.has(+p.a) && (L.layer === 0 || L.layer === 1))
                        L.layer = 1 - L.layer;
                    if (p.tag === 'hair' && ((pose.hairMode === 'front' && B.includes(L.layer)) || (pose.hairMode === 'back' && F.includes(L.layer))))
                        continue; // a hair animation can hold both pieces
                    if (dye)
                        L.img = dyedImage(L.tex, pose.hair, dye);
                    else if (p.tag === 'hair' && hairB)
                        L.img = baseImage(L.tex, pose.char, hairB);
                    else if (p.tag === 'eye')
                        L.img = faceImage(L.tex, 'lens', pose.eye, (_e = pose.eyeDye) !== null && _e !== void 0 ? _e : -1);
                    else if (p.tag === 'lip')
                        L.img = faceImage(L.tex, 'lip', 0, (_f = pose.lipDye) !== null && _f !== void 0 ? _f : -1);
                    else if (dyeTex && dyeTex.has(L.tex.id))
                        L.img = cdi !== undefined ? costumeImage(L.tex, cdi, cdye) : baseImage(L.tex, pose.char, bdye);
                    L.x += dx;
                    L.y += dy;
                    // the face layers 14 / 15 are the index's marker layers (drawn at the back for any other animation): the eye / lip
                    // sprites sit on them in front of the face, under the front hair (avatarlib.LAYER_POS 14: +4, 15: +3)
                    var fz = p.tag === 'eye' || p.tag === 'lip' ? S.index.layer_pos[L.layer] || 4 : null;
                    layers.push(Object.assign(L, { z: (_g = zv !== null && zv !== void 0 ? zv : fz) !== null && _g !== void 0 ? _g : z(L.layer), pri: lit ? p.pri + (WEAPON_BEAM.has(+p.a) ? -0.1 : 0.1) : p.pri, tag: p.tag })); // 소드셰이프 광선: under the hilt (사람 → 광선 → 무기, as in the game); other lights over the weapon
                }
            }
            catch (e_71_1) { e_71 = { error: e_71_1 }; }
            finally {
                try {
                    if (drawn_1_1 && !drawn_1_1.done && (_q = drawn_1.return)) _q.call(drawn_1);
                }
                finally { if (e_71) throw e_71.error; }
            }
        };
        try {
            for (var _k = __values(P.slice(1)), _l = _k.next(); !_l.done; _l = _k.next()) {
                var p = _l.value;
                _loop_3(p);
            }
        }
        catch (e_65_1) { e_65 = { error: e_65_1 }; }
        finally {
            try {
                if (_l && !_l.done && (_b = _k.return)) _b.call(_k);
            }
            finally { if (e_65) throw e_65.error; }
        }
        var worn = (pose.items || []).filter(function (i) { return !(pose.hidden && pose.hidden.has(i)); }).map(function (i) { return cb && cb.byId[i]; }).filter(Boolean);
        // 기본 동작의 손짓: 몸은 한 장 그림이라 손이 투구 확장 아래에 깔린다. 쉬는 자세(틱 0)와 달라진 몸 픽셀 중 투구 확장에 가려진 것만 그 위에 다시 그린다 (gestureLayer).
        // 뒤로 돈 방향은 빼고, 손이 모자 앞으로 오는 것이 확인된 캐릭터(GESTURE_CHARS)만 (고개를 돌리는 손짓은 얼굴이 얼룩으로 올라온다)
        if (ownBody && !pose.raw && body.m === 0 && !BACK_DIRS.has(pose.dir) && GESTURE_CHARS.has(S.index.chars[pose.char].name)) {
            var headTags_1 = new Set(worn.filter(function (it) { return it.slot === 'head'; }).map(function (it) { return 'item' + it.id; }));
            var heads = layers.filter(function (L) { return headTags_1.has(L.tag); });
            if (heads.length) {
                var g = gestureLayer(body.a, pose.dir, t, heads);
                if (g)
                    layers.push(Object.assign(g, { z: Math.max.apply(Math, __spreadArray([], __read(heads.map(function (L) { return L.z; })), false)), pri: 99, tag: 'body' }));
            }
        }
        // 품이 큰 몸 확장(COVER_BACK)을 입고 뒤로 돌면 무기를 옷 뒤로 보낸다
        var robes = new Set(worn.filter(function (it) { return it.slot === 'body' && COVER_BACK.test(it.name); }).map(function (it) { return 'item' + it.id; }));
        var wItems = worn.filter(function (it) { return it.slot === 'weapon' || it.slot === 'sub'; });
        // 손에 끼는 무기(이자크 카라 · 클로)는 소매 속이라 어느 방향이든 옷 뒤로
        var sleeved = new Set(wItems.filter(function (it) { return SLEEVE_PARTS.test(S.index.part_names[it.part] || ''); }).map(function (it) { return 'item' + it.id; }));
        if (robes.size)
            try {
                for (var layers_1 = __values(layers), layers_1_1 = layers_1.next(); !layers_1_1.done; layers_1_1 = layers_1.next()) {
                    var L = layers_1_1.value;
                    if (sleeved.has(L.tag))
                        L.z = Math.min(L.z, -41);
                }
            }
            catch (e_66_1) { e_66 = { error: e_66_1 }; }
            finally {
                try {
                    if (layers_1_1 && !layers_1_1.done && (_c = layers_1.return)) _c.call(layers_1);
                }
                finally { if (e_66) throw e_66.error; }
            }
        var wTags = new Set(wItems.map(function (it) { return 'item' + it.id; }).filter(function (t) { return !sleeved.has(t); }));
        if (robes.size && wTags.size && BACK_DIRS.has(pose.dir)) {
            try {
                for (var layers_2 = __values(layers), layers_2_1 = layers_2.next(); !layers_2_1.done; layers_2_1 = layers_2.next()) {
                    var L = layers_2_1.value;
                    if (wTags.has(L.tag))
                        L.z = Math.min(L.z, -41);
                }
            }
            catch (e_67_1) { e_67 = { error: e_67_1 }; }
            finally {
                try {
                    if (layers_2_1 && !layers_2_1.done && (_d = layers_2.return)) _d.call(layers_2);
                }
                finally { if (e_67) throw e_67.error; }
            }
        }
        // 앞쪽 방향: 무기 둘레(GRIP_R) 몸 픽셀 중 옷에 가린 것(쥔 손)을 옷 위 · 무기 아래에 다시 그린다 (gripLayer)
        else if (robes.size && wTags.size) {
            var bodyL = layers.filter(function (L) { return L.tag === 'body'; }), robeL = layers.filter(function (L) { return robes.has(L.tag) && L.z > BODY_Z; }), wL = layers.filter(function (L) { return wTags.has(L.tag); });
            if (bodyL.length && robeL.length && wL.length) {
                var rz_1 = Math.max.apply(Math, __spreadArray([], __read(robeL.map(function (L) { return L.z; })), false));
                var g = gripLayer(bodyL, robeL, wL);
                if (g)
                    layers.push(Object.assign(g, { z: rz_1, pri: 98, tag: 'body' }));
                // 몸 뒤 층의 무기는 큰 소매 앞으로 꺼내되, 몸 · 머리에 가린 자리는 그대로 가린다 (outLayer)
                var behind = wL.filter(function (L) { return L.z < rz_1; });
                if (behind.length) {
                    var lo_1 = Math.min.apply(Math, __spreadArray([], __read(behind.map(function (L) { return L.z; })), false));
                    var occ = layers.filter(function (L) { return !robes.has(L.tag) && !wTags.has(L.tag) && L.pri !== 98 && L.z > lo_1 && L.z <= rz_1; });
                    var o = outLayer(behind, occ);
                    if (o)
                        layers.push(Object.assign(o, { z: rz_1, pri: 99, tag: behind[0].tag }));
                }
            }
        }
        layers.sort(function (A, B) { return (A.z - B.z) || (A.pri - B.pri) || (A.ei - B.ei); });
        return layers;
    }
    var GESTURE_CHARS = new Set(['루시안']);
    var BACK_DIRS = new Set([0, 2, 4]); // 뒤좌 · 뒷면 · 뒤우
    var COVER_BACK = /곤룡포/;
    var SLEEVE_PARTS = /^(카라|클로)$/;
    var GRIP_R = 5; // 무기 둘레 몇 픽셀까지를 손으로 보나
    var gripCache = new Map();
    // 무기 픽셀 중 occ(몸 · 머리 ...)에 안 가린 것
    var outCache = new Map();
    function outLayer(wL, occ) {
        var sig = function (l) { return [l.tex && l.tex.id, l.sx, l.sy, l.w, l.h, l.x, l.y, l.flip ? 1 : 0, l.rot ? JSON.stringify(l.rot) : '', l.img && l.img.width, l.blend, l.alpha].join(','); };
        var key = wL.map(sig).join(';') + '|' + occ.map(sig).join(';');
        if (outCache.has(key)) {
            var hit = outCache.get(key);
            return hit && Object.assign({}, hit);
        }
        var b = bounds(wL), w = Math.max(1, b.maxx - b.minx), h = Math.max(1, b.maxy - b.miny);
        var cw = document.createElement('canvas');
        cw.width = w;
        cw.height = h;
        drawLayers(cw.getContext('2d'), wL, -b.minx, -b.miny);
        var co = document.createElement('canvas');
        co.width = w;
        co.height = h;
        drawLayers(co.getContext('2d'), occ.map(function (l) { return Object.assign({}, l, { alpha: 1 }); }), -b.minx, -b.miny);
        var gw = cw.getContext('2d'), dw = gw.getImageData(0, 0, w, h), p = dw.data, q = co.getContext('2d').getImageData(0, 0, w, h).data;
        var n = 0;
        for (var i = 3; i < p.length; i += 4) {
            if (q[i])
                p[i - 3] = p[i - 2] = p[i - 1] = p[i] = 0;
            else if (p[i])
                n++;
        }
        var made = null;
        if (n) {
            gw.putImageData(dw, 0, 0);
            made = { img: cw, sx: 0, sy: 0, w: w, h: h, x: b.minx, y: b.miny, flip: false, layer: 0, ei: -1, blend: 0, alpha: 1 };
        }
        if (outCache.size > 400)
            outCache.clear();
        outCache.set(key, made);
        return made && Object.assign({}, made);
    }
    function gripLayer(bodyL, robeL, wL) {
        var sig = function (l) { return [l.tex && l.tex.id, l.sx, l.sy, l.w, l.h, l.x, l.y, l.flip ? 1 : 0, l.rot ? JSON.stringify(l.rot) : '', l.img && l.img.width].join(','); };
        var key = [bodyL, robeL, wL].map(function (a) { return a.map(sig).join(';'); }).join('|');
        if (gripCache.has(key)) {
            var hit = gripCache.get(key);
            return hit && Object.assign({}, hit);
        }
        var b = bounds(bodyL), w = Math.max(1, b.maxx - b.minx), h = Math.max(1, b.maxy - b.miny);
        var draw = function (L) { var c = document.createElement('canvas'); c.width = w; c.height = h; drawLayers(c.getContext('2d'), L.map(function (l) { return Object.assign({}, l, { alpha: 1 }); }), -b.minx, -b.miny); return c; };
        var cb = draw(bodyL), gb = cb.getContext('2d'), db = gb.getImageData(0, 0, w, h), p = db.data;
        var r = draw(robeL).getContext('2d').getImageData(0, 0, w, h).data, q = draw(wL).getContext('2d').getImageData(0, 0, w, h).data;
        // 무기 픽셀을 GRIP_R 만큼 넓힌 자리 (가로 → 세로 두 번)
        var near = new Uint8Array(w * h), tmp = new Uint8Array(w * h);
        for (var y = 0; y < h; y++)
            for (var x = 0; x < w; x++)
                if (q[(y * w + x) * 4 + 3])
                    for (var k = Math.max(0, x - GRIP_R); k <= Math.min(w - 1, x + GRIP_R); k++)
                        tmp[y * w + k] = 1;
        for (var x = 0; x < w; x++)
            for (var y = 0; y < h; y++)
                if (tmp[y * w + x])
                    for (var k = Math.max(0, y - GRIP_R); k <= Math.min(h - 1, y + GRIP_R); k++)
                        near[k * w + x] = 1;
        var n = 0;
        for (var i = 0, j = 0; j < w * h; i += 4, j++) {
            if (p[i + 3] && r[i + 3] && near[j])
                n++;
            else
                p[i] = p[i + 1] = p[i + 2] = p[i + 3] = 0;
        }
        var made = null;
        if (n) {
            gb.putImageData(db, 0, 0);
            made = { img: cb, sx: 0, sy: 0, w: w, h: h, x: b.minx, y: b.miny, flip: false, layer: 0, ei: -1, blend: 0, alpha: 1 };
        }
        if (gripCache.size > 400)
            gripCache.clear();
        gripCache.set(key, made);
        return made && Object.assign({}, made);
    }
    // 손짓 픽셀: 몸의 지금 그림에서 쉬는 자세와 달라진 곳 ∩ 투구 확장이 덮은 곳. 같은 그림 조합이면 앞서 만든 것을 쓴다
    var gestureCache = new Map();
    function gestureLayer(bodyA, dir, t, heads) {
        var e_72, _a;
        var A = S.anims[bodyA], d = dirData(A, 0, dir);
        if (!d || d.mt <= 0)
            return null;
        // 머리가 같이 움직이는 손짓(막시민 바이올린 ...)은 쉬는 자세를 머리 부착점이 옮겨 간 만큼 옮겨 견준다. 안 그러면 머리 · 얼굴
        // 픽셀이 통째로 '달라진 곳' 이 되어 모자 위에 얼룩으로 올라온다
        var ac = {}, ar = {};
        var cur = animLayers(A, 0, dir, t, {}, ac, true).map(function (l) { return Object.assign(l, { tag: '' }); });
        var rest = animLayers(A, 0, dir, 0, {}, ar, true).map(function (l) { return Object.assign(l, { tag: '' }); });
        if (ac.Head && ar.Head) {
            var mx = ac.Head[0] - ar.Head[0], my = ac.Head[1] - ar.Head[1];
            var mir = d.e.some(function (e) { return e.some(function (k) { return k[0] === 0 && (k[4] & 8); }); }); // 거울 방향: 부착점은 거울 전 좌표
            try {
                for (var rest_1 = __values(rest), rest_1_1 = rest_1.next(); !rest_1_1.done; rest_1_1 = rest_1.next()) {
                    var l = rest_1_1.value;
                    l.x += mir ? -mx : mx;
                    l.y += my;
                }
            }
            catch (e_72_1) { e_72 = { error: e_72_1 }; }
            finally {
                try {
                    if (rest_1_1 && !rest_1_1.done && (_a = rest_1.return)) _a.call(rest_1);
                }
                finally { if (e_72) throw e_72.error; }
            }
        }
        if (!cur.length || !rest.length)
            return null;
        var sig = function (l) { return [l.tex && l.tex.id, l.sx, l.sy, l.w, l.h, l.x, l.y, l.flip ? 1 : 0, l.rot ? JSON.stringify(l.rot) : ''].join(','); };
        var sc = cur.map(sig).join(';'), sr = rest.map(sig).join(';');
        if (sc === sr)
            return null; // 쉬는 자세 그대로
        var key = sc + '|' + sr + '|' + heads.map(sig).join(';');
        if (gestureCache.has(key)) {
            var hit = gestureCache.get(key);
            return hit && Object.assign({}, hit);
        }
        var hs = heads.map(function (l) { return Object.assign({}, l, { tag: '' }); });
        var b = bounds(cur), w = Math.max(1, b.maxx - b.minx), h = Math.max(1, b.maxy - b.miny);
        var draw = function (L) { var c = document.createElement('canvas'); c.width = w; c.height = h; drawLayers(c.getContext('2d'), L, -b.minx, -b.miny); return c; };
        var ca = draw(cur), ga = ca.getContext('2d'), da = ga.getImageData(0, 0, w, h), p = da.data;
        var q = draw(rest).getContext('2d').getImageData(0, 0, w, h).data, m = draw(hs).getContext('2d').getImageData(0, 0, w, h).data;
        var n = 0;
        for (var i = 0; i < p.length; i += 4) {
            var same = Math.max(Math.abs(p[i] - q[i]), Math.abs(p[i + 1] - q[i + 1]), Math.abs(p[i + 2] - q[i + 2]), Math.abs(p[i + 3] - q[i + 3])) <= 8;
            if (same || !p[i + 3] || !m[i + 3])
                p[i] = p[i + 1] = p[i + 2] = p[i + 3] = 0;
            else
                n++;
        }
        var made = null;
        if (n) {
            ga.putImageData(da, 0, 0);
            made = { img: ca, sx: 0, sy: 0, w: w, h: h, x: b.minx, y: b.miny, flip: false, layer: 0, ei: -1, blend: 0, alpha: 1 };
        }
        if (gestureCache.size > 400)
            gestureCache.clear();
        gestureCache.set(key, made);
        return made && Object.assign({}, made);
    }
    // 화면에 내는 아이템 이름: 게임 이름 끝의 ' E' 를 뗀다
    var shownName = function (n) { return String(n || '').replace(/\s+E$/, ''); };
    // c.byId 는 목록(c.items)에 내지 않는 짝 아이템(it.pair: 안경 벗은 확장 의상, c.pairItems)도 찾는다
    function indexItems(c) {
        var e_73, _a;
        c.byId = {};
        c.items.forEach(function (it, i) { it.index = i; it.name = shownName(it.name); c.byId[it.id] = it; });
        try {
            for (var _b = __values(c.pairItems || []), _c = _b.next(); !_c.done; _c = _b.next()) {
                var it = _c.value;
                c.byId[it.id] = it;
            }
        }
        catch (e_73_1) { e_73 = { error: e_73_1 }; }
        finally {
            try {
                if (_c && !_c.done && (_a = _b.return)) _a.call(_b);
            }
            finally { if (e_73) throw e_73.error; }
        }
    }
    // 쓰기 · 벗기 외형을 벗었으면(off) 확장 의상을 그 옷의 벗은 짝(extras transforms[].off, avatarlib.py LOOK_PAIRS)으로 바꾼 아이템 번호들
    var lookItems = function (ids, off) { return off ? ids.map(function (i) { var tr = S.extras.transforms[i]; return tr && tr.off ? tr.off : i; }) : ids; };
    // 발자국 자취: 한 발의 간격은 FOOT_STEP px (pose.footStep 으로 바꾼다) 로 속도 · 그림 폭과 무관하고, 두 발이 반 걸음씩 어긋나 FOOT_STEP / 2 마다 하나씩 찍힌다.
    // 짧은 발자국은 FOOT_FADE_TICKS 동안 남고 마지막 1/3 에서 옅어진다
    // (avatarlib.py WALK_MOTIONS · _footprint_layers 와 짝)
    var FOOT_STEP = 176, FOOT_FADE_TICKS = 40, FOOT_MAX = 40;
    function footprintLayers(p, bodyMotion, dir, t, stepPx) {
        var e_74, _a, e_75, _b;
        var _c;
        var WM = S.index.walk_motions[bodyMotion];
        if (!WM)
            return [];
        var A = S.anims[p.a];
        if (!A)
            return [];
        var ms = motionsOf(A).filter(function (m) { return m === 0 || m === 1; });
        var out = [];
        var _d = __read(S.index.move_dir[dir] || [0, 1], 2), dx = _d[0], dy = _d[1];
        try {
            for (var ms_1 = __values(ms), ms_1_1 = ms_1.next(); !ms_1_1.done; ms_1_1 = ms_1.next()) {
                var m = ms_1_1.value;
                var dur = duration(A, m, 2), step = stepPx > 0 ? stepPx : FOOT_STEP, speed = WM[1], fade = speed * FOOT_FADE_TICKS;
                var phase = (t * speed + (m === 1 ? step / 2 : 0)) % step;
                var n = Math.min(FOOT_MAX, Math.floor((dur > 8 ? dur * speed : fade) / step) + 2);
                for (var k = 0; k < n; k++) {
                    var dist = phase + k * step, age = Math.floor(dist / speed);
                    var frames = void 0, alpha = 1;
                    if (dur > 8) {
                        if (age > dur)
                            continue;
                        frames = animLayers(A, m, 2, age, null, null, true);
                    }
                    else {
                        frames = animLayers(A, m, 2, Math.min(age, dur), null, null, true);
                        alpha = Math.max(0, Math.min(1, 3 * (1 - dist / fade)));
                        if (alpha <= 0.05)
                            continue;
                    }
                    try {
                        for (var frames_1 = (e_75 = void 0, __values(frames)), frames_1_1 = frames_1.next(); !frames_1_1.done; frames_1_1 = frames_1.next()) {
                            var L = frames_1_1.value;
                            out.push(Object.assign(L, { z: -999, pri: p.pri, ei: L.ei * 10 + k, x: Math.round(L.x - dx * dist), y: Math.round(L.y - dy * dist), tag: p.tag, alpha: alpha * ((_c = L.alpha) !== null && _c !== void 0 ? _c : 1) }));
                        }
                    }
                    catch (e_75_1) { e_75 = { error: e_75_1 }; }
                    finally {
                        try {
                            if (frames_1_1 && !frames_1_1.done && (_b = frames_1.return)) _b.call(frames_1);
                        }
                        finally { if (e_75) throw e_75.error; }
                    }
                }
            }
        }
        catch (e_74_1) { e_74 = { error: e_74_1 }; }
        finally {
            try {
                if (ms_1_1 && !ms_1_1.done && (_a = ms_1.return)) _a.call(ms_1);
            }
            finally { if (e_74) throw e_74.error; }
        }
        return out;
    }
    function maxDuration(pose) {
        var e_76, _a;
        var mx = 0;
        try {
            for (var _b = __values(plan(pose)), _c = _b.next(); !_c.done; _c = _b.next()) {
                var p = _c.value;
                if (p.m === null || p.m === 'foot')
                    continue;
                mx = Math.max(mx, duration(S.anims[p.a], p.m, pose.dir));
            }
        }
        catch (e_76_1) { e_76 = { error: e_76_1 }; }
        finally {
            try {
                if (_c && !_c.done && (_a = _b.return)) _a.call(_b);
            }
            finally { if (e_76) throw e_76.error; }
        }
        return mx;
    }
    function frameTimes(pose) {
        var e_77, _a, e_78, _b, e_79, _c;
        var times = new Set([0]);
        try {
            for (var _d = __values(plan(pose)), _e = _d.next(); !_e.done; _e = _d.next()) {
                var p = _e.value;
                if (p.m === null || p.m === 'foot')
                    continue;
                var d = dirData(S.anims[p.a], p.m, pose.dir);
                if (!d)
                    continue;
                try {
                    for (var _f = (e_78 = void 0, __values(d.e)), _g = _f.next(); !_g.done; _g = _f.next()) {
                        var e = _g.value;
                        try {
                            for (var e_80 = (e_79 = void 0, __values(e)), e_80_1 = e_80.next(); !e_80_1.done; e_80_1 = e_80.next()) {
                                var k = e_80_1.value;
                                if (k[0] === 0 || k[0] === 12)
                                    times.add(k[1]);
                            }
                        }
                        catch (e_79_1) { e_79 = { error: e_79_1 }; }
                        finally {
                            try {
                                if (e_80_1 && !e_80_1.done && (_c = e_80.return)) _c.call(e_80);
                            }
                            finally { if (e_79) throw e_79.error; }
                        }
                    }
                }
                catch (e_78_1) { e_78 = { error: e_78_1 }; }
                finally {
                    try {
                        if (_g && !_g.done && (_b = _f.return)) _b.call(_f);
                    }
                    finally { if (e_78) throw e_78.error; }
                }
            }
        }
        catch (e_77_1) { e_77 = { error: e_77_1 }; }
        finally {
            try {
                if (_e && !_e.done && (_a = _d.return)) _a.call(_d);
            }
            finally { if (e_77) throw e_77.error; }
        }
        return __spreadArray([], __read(times), false).sort(function (a, b) { return a - b; });
    }
    function bounds(layers) {
        var L = layers.filter(function (l) { return !l.tag.startsWith('foot'); });
        if (!L.length)
            return null;
        return { minx: Math.min.apply(Math, __spreadArray([], __read(L.map(function (l) { return l.x; })), false)), maxx: Math.max.apply(Math, __spreadArray([], __read(L.map(function (l) { return l.x + l.w; })), false)), miny: Math.min.apply(Math, __spreadArray([], __read(L.map(function (l) { return l.y; })), false)), maxy: Math.max.apply(Math, __spreadArray([], __read(L.map(function (l) { return l.y + l.h; })), false)) };
    }
    // anchor (feet) that centers the tick-0 figure in a w x h box; the same anchor is used for every tick so the
    // animation does not jitter. Only the character itself counts (body / costume, hair, face, a vehicle and its rider):
    // items' effects (sparks scattered over the stage, wings, auras) would pull the figure off the middle
    var CORE_TAG = /^(body|hair|eye|lip|face)|_(rider|vehicle)$/;
    // 상자는 같은 포즈의 모든 방향을 합친 것이라 돌아도 발이 제자리에 있다. prepare() 가 모든 방향의 텍스처를 받아 두므로 잴 수 있다
    var coreBoxes = new Map();
    function coreBox(pose) {
        var e_81, _a;
        var key = JSON.stringify([pose.char, pose.motion, pose.items, pose.hair, pose.hairMode, pose.raw ? 1 : 0]);
        if (coreBoxes.has(key))
            return coreBoxes.get(key);
        var b = null;
        var dirs = (S.index && S.index.dir_order) || [pose.dir];
        try {
            for (var _b = __values(dirs.includes(pose.dir) ? dirs : __spreadArray(__spreadArray([], __read(dirs), false), [pose.dir], false)), _c = _b.next(); !_c.done; _c = _b.next()) {
                var dir = _c.value;
                var all = compose(Object.assign({}, pose, { dir: dir }), 0), core = all.filter(function (l) { return CORE_TAG.test(l.tag); });
                var d = bounds(core.length ? core : all);
                if (!d)
                    continue;
                b = b ? { minx: Math.min(b.minx, d.minx), maxx: Math.max(b.maxx, d.maxx), miny: Math.min(b.miny, d.miny), maxy: Math.max(b.maxy, d.maxy) } : d;
            }
        }
        catch (e_81_1) { e_81 = { error: e_81_1 }; }
        finally {
            try {
                if (_c && !_c.done && (_a = _b.return)) _a.call(_b);
            }
            finally { if (e_81) throw e_81.error; }
        }
        // keep it only once everything the pose draws is loaded (asked before prepare() finished: measure again next time)
        var ids = animIds(pose);
        if (ids.every(function (a) { return S.anims[a]; }) && texIds(ids).every(function (t) { return S.texs[t] !== undefined; })) {
            if (coreBoxes.size > 200)
                coreBoxes.clear();
            coreBoxes.set(key, b);
        }
        return b;
    }
    function centeredAnchor(pose, w, h) {
        var b = coreBox(pose);
        if (!b)
            return [w >> 1, h - 40];
        return [(w >> 1) - ((b.minx + b.maxx) >> 1), (h >> 1) - ((b.miny + b.maxy) >> 1)];
    }
    // 캐릭터 가운데 (anchor 기준, centeredAnchor 와 같은 몸통 상자): 배경(opts.under)을 여기에 맞춘다
    function coreCenter(pose) {
        var b = coreBox(pose);
        return b ? [(b.minx + b.maxx) >> 1, (b.miny + b.maxy) >> 1] : [0, -40];
    }
    function drawLayers(ctx, layers, ax, ay) {
        var e_82, _a;
        try {
            for (var layers_3 = __values(layers), layers_3_1 = layers_3.next(); !layers_3_1.done; layers_3_1 = layers_3.next()) {
                var L = layers_3_1.value;
                ctx.save();
                if (L.alpha !== undefined && L.alpha < 1)
                    ctx.globalAlpha = L.alpha;
                var img = L.img;
                if (L.blend === 1) {
                    ctx.globalCompositeOperation = 'lighter';
                    img = lumImage(L.tex);
                }
                var x = ax + L.x, y = ay + L.y;
                if (L.rot) { // turned / scaled about its attach point, then mirrored like the rest
                    var r = L.rot;
                    ctx.translate(ax + r.px, ay + r.py);
                    if (L.flip)
                        ctx.scale(-1, 1);
                    ctx.rotate(r.deg * Math.PI / 180);
                    ctx.scale(r.scx, r.scy);
                    ctx.drawImage(img, L.sx, L.sy, r.fw, r.fh, -r.cx, -r.cy, r.fw, r.fh);
                }
                else if (L.flip) {
                    ctx.translate(x + L.w, y);
                    ctx.scale(-1, 1);
                    ctx.drawImage(img, L.sx, L.sy, L.w, L.h, 0, 0, L.w, L.h);
                }
                else
                    ctx.drawImage(img, L.sx, L.sy, L.w, L.h, x, y, L.w, L.h);
                ctx.restore();
            }
        }
        catch (e_82_1) { e_82 = { error: e_82_1 }; }
        finally {
            try {
                if (layers_3_1 && !layers_3_1.done && (_a = layers_3.return)) _a.call(layers_3);
            }
            finally { if (e_82) throw e_82.error; }
        }
    }
    // opts: {anchor: [x, y] | null (centered), bg: css colour | null, scale}
    function render(canvas, pose, t, opts) {
        if (opts === void 0) { opts = {}; }
        var ctx = canvas.getContext('2d');
        var sc = opts.scale || 1;
        var w = canvas.width / sc, h = canvas.height / sc;
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        // additive layers (glows, 3D effects) can only add their light exactly onto an opaque picture: paint the stage
        // colour (the canvas's own CSS background) first; off-screen canvases (PNG export) stay transparent
        var bg = opts.bg;
        if (!bg && canvas.isConnected) {
            var c = getComputedStyle(canvas).backgroundColor;
            if (c && !/rgba\(.*,\s*0\)|transparent/.test(c))
                bg = c;
        }
        if (bg) {
            ctx.fillStyle = bg;
            ctx.fillRect(0, 0, canvas.width, canvas.height);
        }
        ctx.imageSmoothingEnabled = false;
        ctx.scale(sc, sc);
        var _a = __read(opts.anchor || centeredAnchor(pose, w, h), 2), ax = _a[0], ay = _a[1];
        // opts.under: 캐릭터 뒤에 까는 배경 그림 (게임 맵을 실제 크기로 잘라낸 것). 캐릭터와 같은 배율로, 한가운데를 coreCenter + opts.underOff 에 둔다.
        // underOff = 배경 가운데에서 본 캐릭터 자리의 반대 (코디 bgAt 을 뒤집은 것)
        var u = opts.under;
        if (u && u.naturalWidth) {
            var _b = __read(coreCenter(pose), 2), cx = _b[0], cy = _b[1], _c = __read(opts.underOff || [0, 0], 2), ox = _c[0], oy = _c[1];
            ctx.drawImage(u, Math.round(ax + cx + ox - u.naturalWidth / 2), Math.round(ay + cy + oy - u.naturalHeight / 2));
        }
        drawLayers(ctx, compose(pose, t), ax, ay);
        return [ax, ay];
    }
    // ------------------------------------------------------------------ icons (sheets written by the exporter)
    // where an item id (kind 'i') or hair id (kind 'h') sits in the character's icon sheets; null if not in the sheets
    function iconSheet(ci, kind, id) {
        var c = S.chars[ci];
        if (!c)
            return null;
        if (kind === 'i' && c.altIcons && c.altIcons[id])
            return c.altIcons[id]; // a private bundle item: its own sheet
        return sheetCell(c.iconMap, String(ci), kind, id);
    }
    // ---- the private bundle of hidden (unreleased) items, tw_websplit.py: the same files as the public data under another
    // base URL, holding only those items (and hidden hair styles). mergeBundle(ci, base) adds the bundle's items of character ci to the loaded
    // character (and the bundle's extras); dropBundle() takes everything of it out again. Returns the ids it added.
    // 짝 아이템(it.pair)은 loadChar 처럼 목록에 내지 않고 c.pairItems · c.byId 에만 둔다 (돌려주는 번호에는 넣는다)
    function mergeBundle(ci, base) {
        return __awaiter(this, void 0, void 0, function () {
            var c, first, _a, b, ext_, cd, tl, hd, gm, _b, _c, it, _d, _e, a, _f, _g, key, k, t, _h, _j, a, k, _k, _l, t, k, _m, _o, t, m, per, cols, size, ids, _p, _q, it, _r, _s, a, k, _t, _u, h, x, _v, _w, a;
            var e_83, _x, e_84, _y, e_85, _z, e_86, _0, e_87, _1, e_88, _2, e_89, _3, e_90, _4, e_91, _5, e_92, _6;
            return __generator(this, function (_7) {
                switch (_7.label) {
                    case 0:
                        base = base.replace(/\/?$/, '/');
                        if (S.alt && S.alt !== base)
                            dropBundle();
                        S.alt = base;
                        return [4 /*yield*/, loadChar(ci)];
                    case 1:
                        c = _7.sent();
                        if (c.altFrom === base)
                            return [2 /*return*/, __spreadArray(__spreadArray([], __read(c.items), false), __read(c.pairItems), false).filter(function (it) { return it.alt; }).map(function (it) { return it.id; })];
                        first = S.altExtras === undefined;
                        return [4 /*yield*/, Promise.all([getJSON(base + 'chars/' + ci + '.json'), first ? getJSON(base + 'extras.json').catch(function () { return null; }) : null,
                                first ? getJSON(base + 'costumedye.json').catch(function () { return null; }) : null,
                                first ? getJSON(base + 'transforms.json').catch(function () { return null; }) : null,
                                first ? getJSON(base + 'hairdye.json').catch(function () { return null; }) : null,
                                first ? getJSON(base + 'icons/g/map.json').catch(function () { return null; }) : null])];
                    case 2:
                        _a = __read.apply(void 0, [_7.sent(), 6]), b = _a[0], ext_ = _a[1], cd = _a[2], tl = _a[3], hd = _a[4], gm = _a[5];
                        if (first) {
                            // 숨긴 아바타의 게임 인벤토리 아이콘 (묶음 icons/g): 테일즈DB 아이콘이 없는 숨긴 아이템에 쓴다 (tdbCell)
                            S.altGame = gm && gm.g ? gm : null;
                            S.altExtras = ext_ || {};
                            // 숨긴 변신 망토: 망토 화면의 목록(transforms.json)에 붙인다 (목록을 아직 안 받았으면 loadTransforms 가 붙인다)
                            S.altTlist = tl && tl.items ? tl : null;
                            try {
                                for (_b = __values((S.altTlist ? S.altTlist.items : [])), _c = _b.next(); !_c.done; _c = _b.next()) {
                                    it = _c.value;
                                    try {
                                        for (_d = (e_84 = void 0, __values(it.anims || [])), _e = _d.next(); !_e.done; _e = _d.next()) {
                                            a = _e.value;
                                            S.altAnims.add(+a);
                                        }
                                    }
                                    catch (e_84_1) { e_84 = { error: e_84_1 }; }
                                    finally {
                                        try {
                                            if (_e && !_e.done && (_y = _d.return)) _y.call(_d);
                                        }
                                        finally { if (e_84) throw e_84.error; }
                                    }
                                }
                            }
                            catch (e_83_1) { e_83 = { error: e_83_1 }; }
                            finally {
                                try {
                                    if (_c && !_c.done && (_x = _b.return)) _x.call(_b);
                                }
                                finally { if (e_83) throw e_83.error; }
                            }
                            mergeAltTransforms();
                            try {
                                for (_f = __values(['transforms', 'footprints']), _g = _f.next(); !_g.done; _g = _f.next()) {
                                    key = _g.value;
                                    for (k in (S.altExtras[key] || {})) {
                                        if (!S.extras[key])
                                            S.extras[key] = {};
                                        if (!(k in S.extras[key])) {
                                            S.extras[key][k] = S.altExtras[key][k];
                                            S.altKeys.push([key, k]);
                                        }
                                        t = S.altExtras[key][k];
                                        try {
                                            for (_h = (e_86 = void 0, __values(typeof t === 'object' ? [t.anim, t.effect, t.bald, t.under, t.deco, t.deco_under].concat(t.alt || []) : [t])), _j = _h.next(); !_j.done; _j = _h.next()) {
                                                a = _j.value;
                                                if (a > 0)
                                                    S.altAnims.add(+a);
                                            }
                                        }
                                        catch (e_86_1) { e_86 = { error: e_86_1 }; }
                                        finally {
                                            try {
                                                if (_j && !_j.done && (_0 = _h.return)) _0.call(_h);
                                            }
                                            finally { if (e_86) throw e_86.error; }
                                        }
                                    }
                                }
                            }
                            catch (e_85_1) { e_85 = { error: e_85_1 }; }
                            finally {
                                try {
                                    if (_g && !_g.done && (_z = _f.return)) _z.call(_f);
                                }
                                finally { if (e_85) throw e_85.error; }
                            }
                            // the hidden 확장 의상's dye parts and the atlases that carry a palette index image
                            for (k in ((cd && cd.items) || {}))
                                if (!(k in S.cdye.items)) {
                                    S.cdye.items[k] = cd.items[k];
                                    S.altKeys.push(['cdye', k]);
                                }
                            try {
                                for (_k = __values((cd && cd.tex) || []), _l = _k.next(); !_l.done; _l = _k.next()) {
                                    t = _l.value;
                                    if (!S.dyeTex.has(t)) {
                                        S.dyeTex.add(t);
                                        S.altKeys.push(['dyeTex', t]);
                                    }
                                }
                            }
                            catch (e_87_1) { e_87 = { error: e_87_1 }; }
                            finally {
                                try {
                                    if (_l && !_l.done && (_1 = _k.return)) _1.call(_k);
                                }
                                finally { if (e_87) throw e_87.error; }
                            }
                            // 숨긴 헤어의 염색과 묶음 아틀라스의 팔레트 번호 그림 (묶음 hairdye.json)
                            for (k in ((hd && hd.styles) || {}))
                                if (!(k in S.dye.styles)) {
                                    S.dye.styles[k] = hd.styles[k];
                                    S.altKeys.push(['hdye', k]);
                                }
                            try {
                                for (_m = __values((hd && hd.tex) || []), _o = _m.next(); !_o.done; _o = _m.next()) {
                                    t = _o.value;
                                    if (!S.dyeTex.has(t)) {
                                        S.dyeTex.add(t);
                                        S.altKeys.push(['dyeTex', t]);
                                    }
                                }
                            }
                            catch (e_88_1) { e_88 = { error: e_88_1 }; }
                            finally {
                                try {
                                    if (_o && !_o.done && (_2 = _m.return)) _2.call(_m);
                                }
                                finally { if (e_88) throw e_88.error; }
                            }
                        }
                        m = b.iconMap || { i: {}, stamp: 0 }, per = S.index.icon.per_sheet, cols = S.index.icon.cols, size = S.index.icon.size;
                        c.altIcons = c.altIcons || {};
                        ids = [];
                        try {
                            for (_p = __values(b.items || []), _q = _p.next(); !_q.done; _q = _p.next()) {
                                it = _q.value;
                                if (c.byId[it.id])
                                    continue;
                                it.alt = true;
                                c.byId[it.id] = it;
                                ids.push(it.id);
                                if (it.pair)
                                    c.pairItems.push(it);
                                else {
                                    it.index = c.items.length;
                                    it.name = shownName(it.name);
                                    c.items.push(it);
                                }
                                try {
                                    for (_r = (e_90 = void 0, __values(it.anims || [])), _s = _r.next(); !_s.done; _s = _r.next()) {
                                        a = _s.value;
                                        S.altAnims.add(+a);
                                    }
                                }
                                catch (e_90_1) { e_90 = { error: e_90_1 }; }
                                finally {
                                    try {
                                        if (_s && !_s.done && (_4 = _r.return)) _4.call(_r);
                                    }
                                    finally { if (e_90) throw e_90.error; }
                                }
                                k = m.i[String(it.id)];
                                if (k !== undefined)
                                    c.altIcons[it.id] = { url: base + 'icons/' + ci + '/i' + Math.floor(k / per) + ext() + '?v=' + (m.stamp || 0), x: (k % per % cols) * size, y: Math.floor(k % per / cols) * size, w: size, h: size };
                            }
                        }
                        catch (e_89_1) { e_89 = { error: e_89_1 }; }
                        finally {
                            try {
                                if (_q && !_q.done && (_3 = _p.return)) _3.call(_p);
                            }
                            finally { if (e_89) throw e_89.error; }
                        }
                        try {
                            // 숨긴 헤어: 헤어 목록 끝에 붙인다 (아이콘은 시트에 없어 브라우저가 그린다)
                            for (_t = __values(b.hair || []), _u = _t.next(); !_u.done; _u = _t.next()) {
                                h = _u.value;
                                if (c.hairById[h.id])
                                    continue;
                                x = Object.assign({}, h, { alt: true, index: c.hair.length });
                                c.hair.push(x);
                                c.hairById[h.id] = x;
                                try {
                                    for (_v = (e_92 = void 0, __values(h.anims || [])), _w = _v.next(); !_w.done; _w = _v.next()) {
                                        a = _w.value;
                                        S.altAnims.add(+a);
                                    }
                                }
                                catch (e_92_1) { e_92 = { error: e_92_1 }; }
                                finally {
                                    try {
                                        if (_w && !_w.done && (_6 = _v.return)) _6.call(_v);
                                    }
                                    finally { if (e_92) throw e_92.error; }
                                }
                            }
                        }
                        catch (e_91_1) { e_91 = { error: e_91_1 }; }
                        finally {
                            try {
                                if (_u && !_u.done && (_5 = _t.return)) _5.call(_t);
                            }
                            finally { if (e_91) throw e_91.error; }
                        }
                        c.altFrom = base;
                        return [2 /*return*/, ids];
                }
            });
        });
    }
    function dropBundle() {
        var e_93, _a, e_94, _b, e_95, _c, e_96, _d;
        var _loop_5 = function (c) {
            if (!c.altFrom)
                return "continue";
            c.items = c.items.filter(function (it) { return !it.alt; });
            c.pairItems = c.pairItems.filter(function (it) { return !it.alt; });
            indexItems(c);
            if (c.hair.some(function (h) { return h.alt; })) {
                c.hair = c.hair.filter(function (h) { return !h.alt; });
                c.hairById = {};
                c.hair.forEach(function (h, i) { h.index = i; c.hairById[h.id] = h; });
            }
            delete c.altIcons;
            delete c.altFrom;
        };
        try {
            for (var _e = __values(Object.values(S.chars)), _f = _e.next(); !_f.done; _f = _e.next()) {
                var c = _f.value;
                _loop_5(c);
            }
        }
        catch (e_93_1) { e_93 = { error: e_93_1 }; }
        finally {
            try {
                if (_f && !_f.done && (_a = _e.return)) _a.call(_e);
            }
            finally { if (e_93) throw e_93.error; }
        }
        try {
            for (var _g = __values(S.altKeys), _h = _g.next(); !_h.done; _h = _g.next()) {
                var _j = __read(_h.value, 2), key = _j[0], k = _j[1];
                if (key === 'cdye')
                    delete S.cdye.items[k];
                else if (key === 'hdye')
                    delete S.dye.styles[k];
                else if (key === 'dyeTex')
                    S.dyeTex.delete(k);
                else if (S.extras && S.extras[key])
                    delete S.extras[key][k];
            }
        }
        catch (e_94_1) { e_94 = { error: e_94_1 }; }
        finally {
            try {
                if (_h && !_h.done && (_b = _g.return)) _b.call(_g);
            }
            finally { if (e_94) throw e_94.error; }
        }
        try {
            for (var _k = __values(S.altAnims), _l = _k.next(); !_l.done; _l = _k.next()) {
                var a = _l.value;
                delete S.anims[a];
                delete S.pending['anim' + a];
            }
        }
        catch (e_95_1) { e_95 = { error: e_95_1 }; }
        finally {
            try {
                if (_l && !_l.done && (_c = _k.return)) _c.call(_k);
            }
            finally { if (e_95) throw e_95.error; }
        }
        try {
            for (var _m = __values(S.altTexs), _o = _m.next(); !_o.done; _o = _m.next()) {
                var t = _o.value;
                delete S.texs[t];
                delete S.pending['tex' + t];
            }
        }
        catch (e_96_1) { e_96 = { error: e_96_1 }; }
        finally {
            try {
                if (_o && !_o.done && (_d = _m.return)) _d.call(_m);
            }
            finally { if (e_96) throw e_96.error; }
        }
        if (S.tlist && S.tlist.items.some(function (it) { return it.alt; })) {
            S.tlist.items = S.tlist.items.filter(function (it) { return !it.alt; });
            S.tlist.byId = {};
            S.tlist.items.forEach(function (it, i) { it.index = i; S.tlist.byId[it.id] = it; });
        }
        S.altKeys = [];
        S.altAnims = new Set();
        S.altTexs = new Set();
        S.alt = '';
        delete S.altExtras;
        delete S.altTlist;
        delete S.altGame;
    }
    // 묶음의 변신 망토를 망토 목록 끝에 붙인다 (아이콘은 묶음의 icons/t 에서)
    function mergeAltTransforms() {
        var e_97, _a;
        var t = S.tlist, a = S.altTlist;
        if (!t || !a)
            return;
        try {
            for (var _b = __values(a.items), _c = _b.next(); !_c.done; _c = _b.next()) {
                var it = _c.value;
                if (t.byId[it.id])
                    continue;
                var x = Object.assign({}, it, { alt: true, slot: 'transform', index: t.items.length, name: shownName(it.name) });
                t.items.push(x);
                t.byId[it.id] = x;
            }
        }
        catch (e_97_1) { e_97 = { error: e_97_1 }; }
        finally {
            try {
                if (_c && !_c.done && (_a = _b.return)) _a.call(_b);
            }
            finally { if (e_97) throw e_97.error; }
        }
    }
    function sheetCell(map, dir, kind, id, base) {
        if (base === void 0) { base = S.base; }
        var m = map && map[kind];
        var index = m ? m[id] : undefined;
        if (index === undefined)
            return null;
        var per = S.index.icon.per_sheet, cols = S.index.icon.cols, cell = kind === 'h' ? S.index.icon.hair : [S.index.icon.size, S.index.icon.size];
        var k = Math.floor(index / per), i = index % per;
        return { url: base + 'icons/' + dir + '/' + kind + k + ext() + '?v=' + (map.stamp || 0), x: (i % cols) * cell[0], y: Math.floor(i / cols) * cell[1], w: cell[0], h: cell[1] };
    }
    // the transform cloak list (one for all characters) and its icon sheets
    function loadTransforms() {
        return __awaiter(this, void 0, void 0, function () {
            var _this = this;
            return __generator(this, function (_a) {
                if (S.tlist)
                    return [2 /*return*/, S.tlist];
                return [2 /*return*/, once('tlist', function () { return __awaiter(_this, void 0, void 0, function () {
                        var _a, t, map;
                        return __generator(this, function (_b) {
                            switch (_b.label) {
                                case 0: return [4 /*yield*/, Promise.all([getJSON(S.base + 'transforms.json' + v()), getJSON(S.base + 'icons/t/map.json' + v()).catch(function () { return null; })])];
                                case 1:
                                    _a = __read.apply(void 0, [_b.sent(), 2]), t = _a[0], map = _a[1];
                                    t.iconMap = map || { i: {}, stamp: 0 };
                                    t.byId = {};
                                    t.items.forEach(function (it, i) { it.index = i; it.slot = 'transform'; it.name = shownName(it.name); t.byId[it.id] = it; });
                                    S.tlist = t;
                                    mergeAltTransforms();
                                    return [2 /*return*/, t];
                            }
                        });
                    }); })];
            });
        });
    }
    function transformIcon(id) {
        var it = S.tlist && S.tlist.byId[id];
        if (it && it.alt && S.altTlist)
            return sheetCell(S.altTlist.iconMap, 't', 'i', id, S.alt);
        return S.tlist ? sheetCell(S.tlist.iconMap, 't', 'i', id) : null;
    }
    // TalesDB's avatar list icon of an item in the shared sheets (icons/d, boot.json tdbsheet); null: not in a sheet
    // or, for a hidden item of the private bundle, its game inventory icon in the bundle's icons/g (same cell layout)
    function tdbCell(id) {
        var m = S.tdbSheet, c = m && m.d && m.d[id];
        if (c)
            return { url: S.base + 'icons/d/d' + c[0] + ext() + '?v=' + (m.stamp || 0), x: (c[1] % m.cols) * m.cell, y: Math.floor(c[1] / m.cols) * m.cell, w: m.cell, h: m.cell };
        var g = S.altGame, e = g && S.alt && g.g[id];
        if (!e)
            return null;
        return { url: S.alt + 'icons/g/g' + e[0] + ext() + '?v=' + (g.stamp || 0), x: (e[1] % g.cols) * g.cell, y: Math.floor(e[1] / g.cols) * g.cell, w: g.cell, h: g.cell };
    }
    // hair icon drawn in the browser (same window as the exporter: head + chest, 60x76)
    function hairIcon(ci_1, sid_1) {
        return __awaiter(this, arguments, void 0, function (ci, sid, dye) {
            var pose, layers, body, top, _a, w, h, cv;
            if (dye === void 0) { dye = 0; }
            return __generator(this, function (_b) {
                switch (_b.label) {
                    case 0:
                        pose = { char: ci, motion: 0, dir: 10, hair: sid, dye: dye, items: [], hairMode: 'all', lookOff: !!(S.index.chars[ci].look || {}).head };
                        return [4 /*yield*/, prepare(pose)];
                    case 1:
                        _b.sent();
                        layers = compose(pose, 0);
                        if (!layers.some(function (l) { return l.tag === 'hair'; }))
                            return [2 /*return*/, null];
                        body = layers.filter(function (l) { return l.tag !== 'hair'; });
                        top = Math.min.apply(Math, __spreadArray([], __read((body.length ? body : layers).map(function (l) { return l.y; })), false)) - 12;
                        _a = __read(S.index.icon.hair, 2), w = _a[0], h = _a[1], cv = document.createElement('canvas');
                        cv.width = w;
                        cv.height = h;
                        drawLayers(cv.getContext('2d'), layers.filter(function (l) { return !(l.y + l.h < top || l.y > top + h); }), w >> 1, -top);
                        return [2 /*return*/, cv];
                }
            });
        });
    }
    function trimCanvas(cv) {
        var g = cv.getContext('2d'), d = g.getImageData(0, 0, cv.width, cv.height).data;
        var x0 = cv.width, y0 = cv.height, x1 = -1, y1 = -1;
        for (var y = 0; y < cv.height; y++)
            for (var x = 0; x < cv.width; x++)
                if (d[(y * cv.width + x) * 4 + 3] > 24) {
                    if (x < x0)
                        x0 = x;
                    if (x > x1)
                        x1 = x;
                    if (y < y0)
                        y0 = y;
                    if (y > y1)
                        y1 = y;
                }
        if (x1 < 0)
            return cv;
        var o = document.createElement('canvas');
        o.width = x1 - x0 + 1;
        o.height = y1 - y0 + 1;
        o.getContext('2d').drawImage(cv, -x0, -y0);
        return o;
    }
    // 벤야: her 사이드 / 해머 skins draw only the blade and the pommel; the shaft is painted into the weapon-holding body
    // (0298 col 8 row 12). For the icons it is the pixels that body has and the base body has not (avatarlib.weapon_shaft)
    // 그림마다 픽셀을 비교하므로, 같은 프레임(두 몸의 조각이 같다)이면 앞서 만든 것을 쓴다 (의상을 입은 화면은 틱마다 부른다)
    var shaftCache = new Map();
    function shaftLayer(c, ix, motion, dir, t) {
        var wb = c.weapon_body && c.weapon_body['12'];
        if (!wb || wb === 65535 || wb === ix.body)
            return null;
        var A = S.anims[wb], B = S.anims[ix.body];
        if (!A || !B || !dirData(A, motion, dir) || !dirData(B, motion, dir))
            return null;
        var la = animLayers(A, motion, dir, t, {}, {}, true).map(function (l) { return Object.assign(l, { tag: '' }); });
        var lb = animLayers(B, motion, dir, t, {}, {}, true).map(function (l) { return Object.assign(l, { tag: '' }); });
        if (!la.length || !lb.length)
            return null;
        var sig = function (l) { return [l.tex && l.tex.id, l.sx, l.sy, l.w, l.h, l.x, l.y, l.flip ? 1 : 0, l.rot ? JSON.stringify(l.rot) : ''].join(','); };
        var key = wb + '|' + la.map(sig).join(';') + '|' + lb.map(sig).join(';');
        if (shaftCache.has(key)) {
            var hit = shaftCache.get(key);
            return hit && Object.assign({}, hit);
        }
        var made = shaftDiff(la, lb);
        if (shaftCache.size > 400)
            shaftCache.clear();
        shaftCache.set(key, made);
        return made && Object.assign({}, made);
    }
    function shaftDiff(la, lb) {
        var b = bounds(la.concat(lb)), w = Math.max(1, b.maxx - b.minx), h = Math.max(1, b.maxy - b.miny);
        var ca = document.createElement('canvas'), cb = document.createElement('canvas');
        ca.width = cb.width = w;
        ca.height = cb.height = h;
        drawLayers(ca.getContext('2d'), la, -b.minx, -b.miny);
        drawLayers(cb.getContext('2d'), lb, -b.minx, -b.miny);
        var ga = ca.getContext('2d'), da = ga.getImageData(0, 0, w, h), p = da.data, q = cb.getContext('2d').getImageData(0, 0, w, h).data;
        var n = 0;
        for (var i = 0; i < p.length; i += 4) {
            var same = Math.max(Math.abs(p[i] - q[i]), Math.abs(p[i + 1] - q[i + 1]), Math.abs(p[i + 2] - q[i + 2]), Math.abs(p[i + 3] - q[i + 3])) <= 8;
            if (same || !p[i + 3])
                p[i] = p[i + 1] = p[i + 2] = p[i + 3] = 0;
            else
                n++;
        }
        if (!n)
            return null;
        ga.putImageData(da, 0, 0);
        return { img: ca, sx: 0, sy: 0, w: w, h: h, x: b.minx, y: b.miny, flip: false, layer: 0, ei: -1, blend: 0, alpha: 1, tag: '' };
    }
    // one-off single-item preview (the item's first frame, like the desktop icon) for anything not in a sheet
    function itemIcon(ci, iid) {
        return __awaiter(this, void 0, void 0, function () {
            var c, it, tc, pose, L, b, cv, ix, wb, shaft, tr, want, _a, _b, a, _c, _d, m, draw, visible, want_1, want_1_1, m0, best, _e, _f, dv, attach, layers, pose, _g, _h, _j, k, a, A, m, dd, ts, t, got, sl, cv, n;
            var e_98, _k, e_99, _l, e_100, _m, e_101, _o, e_102, _p;
            return __generator(this, function (_q) {
                switch (_q.label) {
                    case 0: return [4 /*yield*/, loadChar(ci)];
                    case 1:
                        c = _q.sent();
                        it = c.byId[iid] || (S.tlist && S.tlist.byId[iid]);
                        if (!it)
                            return [2 /*return*/, null];
                        tc = S.extras.transforms[iid];
                        if (!(tc && tc.costume && (!tc.hair_baked || tc.hat) && it.slot === 'costume')) return [3 /*break*/, 3];
                        pose = { char: ci, motion: 0, dir: 10, hair: S.index.chars[ci].default_hair, items: [iid], hairMode: 'all', lookOff: !!tc.hat };
                        return [4 /*yield*/, prepare(pose)];
                    case 2:
                        _q.sent();
                        L = compose(pose, 0);
                        if (L.length) {
                            b = bounds(L.map(function (l) { return Object.assign(l, { tag: '' }); })), cv = document.createElement('canvas');
                            cv.width = Math.max(1, b.maxx - b.minx);
                            cv.height = Math.max(1, b.maxy - b.miny);
                            drawLayers(cv.getContext('2d'), L, -b.minx, -b.miny);
                            return [2 /*return*/, trimCanvas(cv)];
                        }
                        _q.label = 3;
                    case 3: return [4 /*yield*/, Promise.all(it.anims.map(loadAnim))];
                    case 4:
                        _q.sent();
                        return [4 /*yield*/, Promise.all(texIds(it.anims).map(loadTex))];
                    case 5:
                        _q.sent();
                        ix = S.index.chars[ci], wb = it.slot === 'weapon' && c.weapon_body && c.weapon_body['12'];
                        shaft = wb && wb !== 65535 && wb !== ix.body;
                        if (!shaft) return [3 /*break*/, 8];
                        return [4 /*yield*/, Promise.all([wb, ix.body].map(loadAnim))];
                    case 6:
                        _q.sent();
                        return [4 /*yield*/, Promise.all(texIds([wb, ix.body]).map(loadTex))];
                    case 7:
                        _q.sent();
                        _q.label = 8;
                    case 8:
                        tr = S.extras.transforms[iid], want = __spreadArray(__spreadArray([], __read((tr && tr.motions[0] !== undefined ? [tr.motions[0]] : [])), false), [0, 1, 14], false);
                        try {
                            for (_a = __values(it.anims), _b = _a.next(); !_b.done; _b = _a.next()) {
                                a = _b.value;
                                try {
                                    for (_c = (e_99 = void 0, __values(motionsOf(S.anims[a]))), _d = _c.next(); !_d.done; _d = _c.next()) {
                                        m = _d.value;
                                        if (!want.includes(m))
                                            want.push(m);
                                    }
                                }
                                catch (e_99_1) { e_99 = { error: e_99_1 }; }
                                finally {
                                    try {
                                        if (_d && !_d.done && (_l = _c.return)) _l.call(_c);
                                    }
                                    finally { if (e_99) throw e_99.error; }
                                }
                            } // then every motion
                        }
                        catch (e_98_1) { e_98 = { error: e_98_1 }; }
                        finally {
                            try {
                                if (_b && !_b.done && (_k = _a.return)) _k.call(_a);
                            }
                            finally { if (e_98) throw e_98.error; }
                        }
                        draw = function (layers) {
                            var b = bounds(layers.map(function (l) { return Object.assign(l, { tag: '' }); })), cv = document.createElement('canvas');
                            cv.width = Math.max(1, b.maxx - b.minx);
                            cv.height = Math.max(1, b.maxy - b.miny);
                            drawLayers(cv.getContext('2d'), layers, -b.minx, -b.miny);
                            return trimCanvas(cv); // faint wide glow layers must not push the item into a corner
                        };
                        visible = function (cv) { var d = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data; var n = 0; for (var i = 3; i < d.length; i += 4)
                            if (d[i] > 24)
                                n++; return n; };
                        try {
                            for (want_1 = __values(want), want_1_1 = want_1.next(); !want_1_1.done; want_1_1 = want_1.next()) {
                                m0 = want_1_1.value;
                                best = null;
                                try {
                                    for (_e = (e_101 = void 0, __values([10, 2, 12, 8])), _f = _e.next(); !_f.done; _f = _e.next()) {
                                        dv = _f.value;
                                        attach = {};
                                        layers = [], pose = null;
                                        try {
                                            for (_g = (e_102 = void 0, __values(it.anims.entries())), _h = _g.next(); !_h.done; _h = _g.next()) {
                                                _j = __read(_h.value, 2), k = _j[0], a = _j[1];
                                                A = S.anims[a];
                                                if (!A)
                                                    continue;
                                                m = it.fxm ? resolveMotion(A, it.fxm[k], 'any') : resolveMotion.apply(void 0, __spreadArray([A, m0], __read(want), false));
                                                if (m === null)
                                                    continue; // each anim falls back to its own first motion
                                                dd = dirData(A, m, dv), ts = dd ? dd.e.flat().filter(function (k) { return k[0] === 0; }).map(function (k) { return k[1]; }) : [];
                                                t = ts.length ? Math.min.apply(Math, __spreadArray([], __read(ts), false)) : 0;
                                                if (!pose)
                                                    pose = [m, t];
                                                got = animLayers(A, m, dv, t, attach, attach, true);
                                                if (WEAPON_BEAM.has(+a))
                                                    layers.unshift.apply(layers, __spreadArray([], __read(got), false));
                                                else
                                                    layers.push.apply(layers, __spreadArray([], __read(got), false));
                                            }
                                        }
                                        catch (e_102_1) { e_102 = { error: e_102_1 }; }
                                        finally {
                                            try {
                                                if (_h && !_h.done && (_p = _g.return)) _p.call(_g);
                                            }
                                            finally { if (e_102) throw e_102.error; }
                                        }
                                        if (!layers.length)
                                            continue;
                                        if (shaft) {
                                            sl = shaftLayer(c, ix, pose[0], dv, pose[1]);
                                            if (sl)
                                                layers.unshift(sl);
                                        }
                                        cv = draw(layers);
                                        if (it.slot !== 'sub')
                                            return [2 /*return*/, cv];
                                        n = visible(cv);
                                        if (!best || n > best[0])
                                            best = [n, cv];
                                    }
                                }
                                catch (e_101_1) { e_101 = { error: e_101_1 }; }
                                finally {
                                    try {
                                        if (_f && !_f.done && (_o = _e.return)) _o.call(_e);
                                    }
                                    finally { if (e_101) throw e_101.error; }
                                }
                                if (best)
                                    return [2 /*return*/, best[1]];
                            }
                        }
                        catch (e_100_1) { e_100 = { error: e_100_1 }; }
                        finally {
                            try {
                                if (want_1_1 && !want_1_1.done && (_m = want_1.return)) _m.call(want_1);
                            }
                            finally { if (e_100) throw e_100.error; }
                        }
                        return [2 /*return*/, null];
                }
            });
        });
    }
    return { S: S, setBase: setBase, setSign: setSign, pass: pass, bust: bust, getJSON: getJSON, baseDyes: baseDyes, customRamp: customRamp, partRamp: partRamp, q565: q565, load: load, loadChar: loadChar, loadAnim: loadAnim, loadTex: loadTex, mergeBundle: mergeBundle, dropBundle: dropBundle, prepare: prepare, plan: plan, compose: compose, render: render, drawLayers: drawLayers, centeredAnchor: centeredAnchor, coreCenter: coreCenter, bounds: bounds, maxDuration: maxDuration, frameTimes: frameTimes, faceAnims: faceAnims, faceDyes: faceDyes, iconSheet: iconSheet, itemIcon: itemIcon, hairIcon: hairIcon, dyes: dyes, costumeDyes: costumeDyes, loadTransforms: loadTransforms, transformIcon: transformIcon, tdbCell: tdbCell, resolveMotion: resolveMotion, motionsOf: motionsOf, charName: charName, FOOT_STEP: FOOT_STEP, lookItems: lookItems, headLookFits: headLookFits };
})();
if (typeof window !== 'undefined' && typeof TW !== 'undefined')
    window.TW = TW;
