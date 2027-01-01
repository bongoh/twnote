"use strict";

var assert = require("node:assert/strict");
var fs = require("node:fs");
var path = require("node:path");
var vm = require("node:vm");

function copy(value) { return JSON.parse(JSON.stringify(value)); }

function setup() {
  var storage = {};
  var drawCalls = [];
  var host = { innerHTML: "", querySelector: function () { return null; }, addEventListener: function () {} };
  var win = {
    Date: Date,
    btoa: btoa,
    atob: atob,
    document: {
      body: { classList: { toggle: function () {}, remove: function () {} } },
      addEventListener: function () {},
      querySelectorAll: function () { return []; },
      getElementById: function (id) { return id === "buildWorkspace" ? host : null; },
      createElement: function (name) {
        assert.equal(name, "canvas");
        return { getContext: function () {
          return { fillRect: function () {}, fillText: function (value) { drawCalls.push(value); } };
        } };
      }
    },
    localStorage: {
      getItem: function (key) { return storage[key] || null; },
      setItem: function (key, value) { storage[key] = value; }
    }
  };
  win.window = win;
  vm.createContext(win);
  function load(file) {
    vm.runInContext(fs.readFileSync(path.resolve(__dirname, "..", file), "utf8"), win, { filename: file });
  }
  ["quests", "items", "monsters", "guide-data", "advisor-targets", "calc-hit", "calc-buffs", "calc-damage",
    "calc-phase-a", "calc-phase-b"].forEach(function (name) { load("data/" + name + ".data.js"); });
  ["char-rules", "state", "calc-phase-a", "routine-tracker", "my-build-engine", "my-build-recommend", "my-build-modals",
    "my-build", "build-share", "boss-combat-log"].forEach(function (name) { load("js/" + name + ".js"); });
  var data = win.TW_FALLBACK_DATA;
  win.TWState.load(data.quests);
  win.TWBuild.init({ items: data.items, abilities: data.abilities, options: data.options, questsData: data.quests });
  return { win: win, state: win.TWState, share: win.TWBuildShare, log: win.TWBossCombatLog, host: host, drawCalls: drawCalls };
}

// Re-sign altered JSON to exercise the schema independently of the paste checksum.
function uncheckedCode(payload) {
  var bytes = Buffer.from(JSON.stringify(payload));
  var crc = -1;
  bytes.forEach(function (byte) {
    crc ^= byte;
    for (var i = 0; i < 8; i++) crc = (crc >>> 1) ^ ((crc & 1) ? 0xedb88320 : 0);
  });
  return bytes.toString("base64url") + "." + ((crc ^ -1) >>> 0).toString(36);
}

var a = setup();
var nickname = "별빛별명🙂";
a.state.updateProfile(a.state.getActiveProfile().id, { name: nickname, job: "아나이스", buildSpec: "anais_guard" });
assert.ok(a.win.TWBuild.applySupportAquilusSet().applied > 0);
var profile = a.state.getActiveProfile();
var preset = profile.build.presets["1"];
preset.slots["무기"].enhanceLevel = 13;
preset.slots["무기"].abilities[0] = { id: "test_ability", addIdx: 2, addVal: 7.5 };
preset.slots["손목"].abilities[0] = { id: "ab_심연의_마법_보호(손목)", addIdx: -1, addVal: 0 };
preset.slots["무기"].options[0] = { id: "test_option", val: 8.5 };
preset.slots["무기"].optionId = "test_option";
preset.slots["무기"].optionVal = 8.5;
preset.stats.DEX = 315;
preset.inner.extraAcc = -7;
preset.runeLevel = 55;

var normal = a.share.consultationText(profile, preset, false, "23.5");
var anonymous = a.share.consultationText(profile, preset, true, "23.5");
assert.ok(normal.indexOf("[" + nickname + " · 아나이스") === 0);
assert.ok(anonymous.indexOf("[익명 모험가 · 아나이스") === 0);
assert.ok(anonymous.indexOf(nickname) < 0);
assert.match(anonymous, /레벨 .*에타 .*룬 55/);
assert.match(anonymous, /명중 .*크리 .*총 계수/);
assert.match(anonymous, /목표 던전 .+\n입장 판정 .+\n예산 · 23.5억 시드/);
a.state.CALC_SLOTS.forEach(function (key) { assert.ok(anonymous.indexOf("\n" + key + " · ") >= 0); });
a.share.drawCard(anonymous.split("\n"), true);
assert.ok(a.drawCalls.some(function (line) { return line.indexOf("익명 모험가") >= 0; }));
assert.ok(a.drawCalls.every(function (line) { return line.indexOf(nickname) < 0; }));
console.log("PASS 1 · 상담 텍스트 익명 ON/OFF, 10부위·입장·예산, PNG 텍스트 익명");

var nonAnon = a.share.snapshot(profile, preset, false);
var snapshot = a.share.snapshot(profile, preset, true);
var code = a.share.encode(snapshot);
assert.ok(code.length < 4096);
assert.equal(a.share.decode(a.share.encode(nonAnon)).n, nickname);
assert.deepEqual(copy(a.share.decode(code)), copy(snapshot));
assert.deepEqual(copy(a.share.decode("file:///tw/index.html#share=" + code)), copy(snapshot));
assert.deepEqual(copy(a.share.decode("https://example.test/tw/#share=" + code)), copy(snapshot));
assert.ok(Buffer.from(code.split(".")[0], "base64url").toString("utf8").indexOf(nickname) < 0);
assert.throws(function () { a.share.decode(code.slice(1)); }, /손상/);
assert.throws(function () { a.share.decode((code[0] === "A" ? "B" : "A") + code.slice(1)); }, /손상/);
assert.throws(function () { a.share.decode("A".repeat(8193)); }, /최대 길이/);
assert.throws(function () { a.share.decode(uncheckedCode(Object.assign(copy(snapshot), { v: 2 }))); }, /버전/);
assert.throws(function () { a.share.decode(uncheckedCode(JSON.parse('{"v":1,"__proto__":{"polluted":true}}'))); }, /형식/);
var invalidSlot = copy(snapshot);
invalidSlot.g[0][6][0][0] = "__proto__";
assert.throws(function () { a.share.decode(uncheckedCode(invalidSlot)); }, /형식/);
assert.throws(function () { a.share.decode(uncheckedCode(Object.assign(copy(snapshot), { n: nickname }))); }, /형식/);
assert.equal(({}).polluted, undefined);
console.log("PASS 2 · UTF-8 링크/코드 라운드트립, 손상·변조·최대 길이·스키마 및 버전 거부");

var b = setup();
b.state.updateProfile(b.state.getActiveProfile().id, { job: "티치엘", calcType: "MR" });
var receiver = b.state.getActiveProfile();
var p1 = receiver.build.presets["1"];
p1.stats.DEX = 299;
var base = JSON.stringify(receiver.build);
var untouched = JSON.stringify(p1);
assert.equal(b.share.copyToPreset(snapshot, "1"), false);
assert.equal(b.share.copyToPreset(snapshot, "__proto__"), false);
assert.equal(JSON.stringify(receiver.build), base);
b.state.setBuildViewMode("simple");
assert.match(b.host.innerHTML, /data-mb-share/);
b.win.TWBuild.showSharedComparison(b.share.toPreset(snapshot));
assert.match(b.host.innerHTML, /내 P1과 공유 세팅 비교/);
assert.match(b.host.innerHTML, /가상 P3/);
assert.equal(JSON.stringify(receiver.build), base);
var oldP3 = JSON.stringify(receiver.build.presets["3"]);
assert.equal(b.share.copyToPreset(snapshot, "2"), true);
assert.equal(JSON.stringify(receiver.build.presets["3"]), oldP3);
var newP2 = JSON.stringify(receiver.build.presets["2"]);
assert.equal(b.share.copyToPreset(snapshot, "3"), true);
assert.equal(JSON.stringify(receiver.build.presets["2"]), newP2);
assert.equal(receiver.build.presets["1"], p1);
assert.equal(JSON.stringify(receiver.build.presets["1"]), untouched);
assert.deepEqual(copy(b.share.snapshot({ name: "익명 모험가" }, receiver.build.presets["3"], true)), copy(snapshot));
var persistedBuild = JSON.stringify(receiver.build);
b.state.importBackup(copy(b.state.exportBackup()));
assert.equal(JSON.stringify(b.state.getActiveProfile().build), persistedBuild);
assert.equal(JSON.stringify(b.state.getActiveProfile().build.presets["1"]), untouched);
console.log("PASS 3 · 가상 P3 비교·P2/P3 개별 복사·복원, 타 직업/계열 보존 및 P1 바이트 일치");

var bossId = "apeteria_normal";
var otherBoss = "apeteria_hard";
var spec = a.log.currentSpec();
assert.equal(spec.etaLevel, preset.etaLevel);
assert.ok(spec.acc > 0 && spec.crit > 0 && spec.totalCoeff > 0);
assert.equal(a.log.parseDuration("4:18"), 258);
assert.equal(a.log.parseDuration("258"), 258);
["0", "1:60", "1:2", "-2", "1e2", "86401"].forEach(function (input) {
  assert.equal(a.log.parseDuration(input), null);
});
function save(bossId, date, cleared, seconds, memo) {
  return a.state.saveBossCombatLog({
    bossId: bossId, date: date, cleared: cleared, durationSec: seconds,
    partyType: "solo", specSnapshot: spec, memo: memo || ""
  });
}
function results() { return a.log.rows(a.state.getBossCombatLogs(bossId)); }
assert.equal(results().length, 0);
assert.equal(save(bossId, "2026-02-30", true, 100), null);
assert.equal(save("fake", "2027-01-01", true, 100), null);
var first = save(bossId, "2027-01-01", true, 100, "첫 기록");
assert.equal(results()[0].delta, null);
assert.equal(a.log.deltaLabel(results()[0].delta), "");
save(otherBoss, "2027-01-01", true, 50);
save(bossId, "2027-01-01", false, 95);
var second = save(bossId, "2027-01-02", true, 82, "2차\n성공");
assert.equal(second.memo, "2차 성공");
assert.equal(a.log.deltaLabel(results()[0].delta), "-18초 단축");
assert.equal(results()[1].delta, null);
var third = save(bossId, "2027-01-02", true, 94);
assert.equal(a.log.deltaLabel(results()[0].delta), "+12초 증가");
assert.equal(results()[0].log.id, third.id);
assert.ok(a.state.saveBossCombatLog(Object.assign(copy(third), { cleared: false }), third.id));
assert.equal(results()[0].delta, null);
assert.ok(a.state.deleteBossCombatLog(third.id));
assert.equal(a.state.deleteBossCombatLog(third.id), false);
assert.ok(a.state.getBossCombatLogs().some(function (log) { return log.id === first.id; }));
var list = copy(a.state.getBossCombatLogs());
var backup = copy(a.state.exportBackup());
var mainId = a.state.getActiveProfile().id;
a.state.addProfile("기록 없는 부캐", "루시안");
assert.equal(a.state.getBossCombatLogs().length, 0);
a.state.setActiveProfile(mainId);
assert.deepEqual(copy(a.state.getBossCombatLogs()), list);
var restored = setup();
restored.state.importBackup(backup);
assert.deepEqual(copy(restored.state.getBossCombatLogs()), list);
var legacy = copy(backup);
delete legacy.profiles[0].bossCombatLogs;
legacy.schemaVersion = 3;
restored.state.importBackup(legacy);
assert.equal(restored.state.getBossCombatLogs().length, 0);
assert.match(a.log.guideButtons({ id: "eclipse_rokagos", name: "로카고스" }), /data-combat-boss="eclipse_lokagos"/);
assert.match(a.log.guideButtons({ id: "apeteria_hard", name: "아페테리아 (어려움)" }), /data-combat-boss="apeteria_ex"/);
console.log("PASS 4 · 실제 보스 ID, KST 날짜·소요 시간 검증, 0/1/2건·실패 제외·동일 보스 증감, CRUD 및 프로필별 JSON 복원");
