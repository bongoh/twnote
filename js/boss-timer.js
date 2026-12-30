/* TalesWeaver DB - Real-time Field Boss Timer & 19-Character Birthday Calendar
 * Pure ES5 IIFE (window.TWBossTimer), file:// compatible, zero external image hotlinks.
 */
(function (global) {
  "use strict";

  var STORAGE_KEY = "tw_db_boss_timer_v1";
  var KST_OFFSET_MS = 9 * 3600 * 1000;
  var LEAD_OPTIONS = [1, 5, 10];
  var DEFAULT_SETTINGS = {
    leadMinutes: 5,
    pushEnabled: false,
    soundEnabled: true,
    ttsEnabled: false,
    volume: 0.7,
    enabledBosses: {
      golon: true,
      golmodap: true,
      akan: true,
      sperchend: true,
      origin_of_ruin: true
    },
    bdaySort: "upcoming"
  };

  var _data = null;
  var _settings = cloneDefaults();
  var _firedKeys = {};
  var _tickerId = null;
  var _audioCtx = null;
  var _onJumpToQuest = function () {};
  var _onToast = function () {};
  var _onRefresh = function () {};

  function cloneDefaults() {
    var eb = {};
    var k;
    for (k in DEFAULT_SETTINGS.enabledBosses) {
      if (Object.prototype.hasOwnProperty.call(DEFAULT_SETTINGS.enabledBosses, k)) {
        eb[k] = DEFAULT_SETTINGS.enabledBosses[k];
      }
    }
    return {
      leadMinutes: DEFAULT_SETTINGS.leadMinutes,
      pushEnabled: DEFAULT_SETTINGS.pushEnabled,
      soundEnabled: DEFAULT_SETTINGS.soundEnabled,
      ttsEnabled: DEFAULT_SETTINGS.ttsEnabled,
      volume: DEFAULT_SETTINGS.volume,
      enabledBosses: eb,
      bdaySort: DEFAULT_SETTINGS.bdaySort
    };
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

  function pad2(n) {
    var v = Math.floor(Math.abs(Number(n) || 0));
    return v < 10 ? "0" + v : String(v);
  }

  function formatCountdown(totalSec) {
    var sec = Math.max(0, Math.floor(Number(totalSec) || 0));
    var h = Math.floor(sec / 3600);
    var m = Math.floor((sec % 3600) / 60);
    var s = sec % 60;
    return pad2(h) + ":" + pad2(m) + ":" + pad2(s);
  }

  function formatShortRemaining(totalSec) {
    var sec = Math.max(0, Math.floor(Number(totalSec) || 0));
    if (sec < 60) return sec + "초 후";
    var h = Math.floor(sec / 3600);
    var m = Math.floor((sec % 3600) / 60);
    if (h > 0) return h + "시간 " + m + "분 후";
    return m + "분 후";
  }

  function getData(dataOverride) {
    if (dataOverride && typeof dataOverride === "object") return dataOverride;
    if (_data && typeof _data === "object") return _data;
    var fb = global.TW_FALLBACK_DATA && global.TW_FALLBACK_DATA.fieldBossTimer;
    return (fb && typeof fb === "object")
      ? fb
      : { bosses: [], hourlyEvents: [], birthdays: [], birthdayMeta: {}, inGameNotice: "" };
  }

  function loadSettings() {
    var base = cloneDefaults();
    try {
      var raw = global.localStorage && global.localStorage.getItem(STORAGE_KEY);
      if (!raw) return base;
      var parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== "object") return base;
      if (LEAD_OPTIONS.indexOf(Number(parsed.leadMinutes)) >= 0) {
        base.leadMinutes = Number(parsed.leadMinutes);
      }
      base.pushEnabled = Boolean(parsed.pushEnabled);
      if (typeof parsed.soundEnabled === "boolean") base.soundEnabled = parsed.soundEnabled;
      base.ttsEnabled = Boolean(parsed.ttsEnabled);
      var vol = Number(parsed.volume);
      if (Number.isFinite(vol) && vol >= 0 && vol <= 1) base.volume = vol;
      if (parsed.enabledBosses && typeof parsed.enabledBosses === "object") {
        Object.keys(parsed.enabledBosses).forEach(function (bid) {
          base.enabledBosses[bid] = Boolean(parsed.enabledBosses[bid]);
        });
      }
      if (parsed.bdaySort === "calendar" || parsed.bdaySort === "upcoming") {
        base.bdaySort = parsed.bdaySort;
      }
    } catch (_) {}
    return base;
  }

  function saveSettings() {
    try {
      if (global.localStorage) {
        global.localStorage.setItem(STORAGE_KEY, JSON.stringify(_settings));
      }
    } catch (_) {}
  }

  function getKstParts(nowDate) {
    var baseMs = (nowDate instanceof Date && !isNaN(nowDate.getTime()))
      ? nowDate.getTime()
      : Date.now();
    var kst = new Date(baseMs + KST_OFFSET_MS);
    var year = kst.getUTCFullYear();
    var month = kst.getUTCMonth() + 1;
    var day = kst.getUTCDate();
    var hour = kst.getUTCHours();
    var minute = kst.getUTCMinutes();
    var second = kst.getUTCSeconds();
    var dowNames = ["일", "월", "화", "수", "목", "금", "토"];
    return {
      year: year,
      month: month,
      day: day,
      hour: hour,
      minute: minute,
      second: second,
      nowSec: hour * 3600 + minute * 60 + second,
      dateKey: year + "-" + pad2(month) + "-" + pad2(day),
      dateText: year + "." + pad2(month) + "." + pad2(day) + " (" + dowNames[kst.getUTCDay()] + ")",
      clockText: pad2(hour) + ":" + pad2(minute) + ":" + pad2(second)
    };
  }

  function addDaysDateKey(year, month, day, offsetDays) {
    var d = new Date(Date.UTC(year, month - 1, day + offsetDays));
    return d.getUTCFullYear() + "-" + pad2(d.getUTCMonth() + 1) + "-" + pad2(d.getUTCDate());
  }

  function parseTimeToSec(hhmm) {
    var m = String(hhmm || "").match(/^([01]\d|2[0-3]):([0-5]\d)$/);
    if (!m) return -1;
    return Number(m[1]) * 3600 + Number(m[2]) * 60;
  }

  function computeSchedule(nowDate, dataOverride) {
    var d = getData(dataOverride);
    var kst = getKstParts(nowDate);
    var tomorrowKey = addDaysDateKey(kst.year, kst.month, kst.day, 1);

    var bossEntries = (d.bosses || []).map(function (b) {
      var times = Array.isArray(b.times) ? b.times.slice().sort() : [];
      var chosenTime = "";
      var remainingSec = 86400;
      var isTomorrow = false;
      for (var i = 0; i < times.length; i++) {
        var tSec = parseTimeToSec(times[i]);
        if (tSec < 0) continue;
        if (tSec > kst.nowSec) {
          chosenTime = times[i];
          remainingSec = tSec - kst.nowSec;
          isTomorrow = false;
          break;
        }
      }
      if (!chosenTime && times.length > 0) {
        var firstSec = parseTimeToSec(times[0]);
        if (firstSec >= 0) {
          chosenTime = times[0];
          remainingSec = (86400 - kst.nowSec) + firstSec;
          isTomorrow = true;
        }
      }
      return {
        id: b.id,
        name: b.name,
        location: b.location,
        times: times,
        dropNoteUrl: b.dropNoteUrl || "",
        questId: b.questId || "",
        tip: b.tip || "",
        nextTime: chosenTime,
        nextDateKey: isTomorrow ? tomorrowKey : kst.dateKey,
        isTomorrow: isTomorrow,
        remainingSec: remainingSec,
        countdownText: formatCountdown(remainingSec),
        shortRemaining: formatShortRemaining(remainingSec)
      };
    });

    bossEntries.sort(function (a, b) {
      if (a.remainingSec !== b.remainingSec) return a.remainingSec - b.remainingSec;
      return String(a.id).localeCompare(String(b.id));
    });

    var nextHour = (kst.hour + 1) % 24;
    var nextHourRemainingSec = (3600 - (kst.minute * 60 + kst.second));
    if (nextHourRemainingSec <= 0) nextHourRemainingSec = 3600;
    var isNextEven = (nextHour % 2) === 0;
    var nextPrava = {
      name: isNextEven ? "프라바 방어전" : "프라바 필드보스",
      parity: isNextEven ? "even" : "odd",
      time: pad2(nextHour) + ":00",
      remainingSec: nextHourRemainingSec,
      countdownText: formatCountdown(nextHourRemainingSec),
      shortRemaining: formatShortRemaining(nextHourRemainingSec)
    };

    return {
      kst: kst,
      bosses: bossEntries,
      nextBoss: bossEntries.length > 0 ? bossEntries[0] : null,
      nextPrava: nextPrava,
      hourlyEvents: d.hourlyEvents || [],
      inGameNotice: d.inGameNotice || ""
    };
  }

  function computeBirthdays(nowDate, dataOverride) {
    var d = getData(dataOverride);
    var kst = getKstParts(nowDate);
    var todayUtc = Date.UTC(kst.year, kst.month - 1, kst.day);

    var list = (d.birthdays || []).map(function (b) {
      var m = Number(b.month);
      var day = Number(b.day);
      var targetUtc = Date.UTC(kst.year, m - 1, day);
      if (targetUtc < todayUtc) {
        targetUtc = Date.UTC(kst.year + 1, m - 1, day);
      }
      var dDay = Math.round((targetUtc - todayUtc) / 86400000);
      return {
        charId: b.charId || "",
        charName: b.charName || "",
        date: b.date || (pad2(m) + "-" + pad2(day)),
        month: m,
        day: day,
        dDay: dDay,
        isToday: dDay === 0,
        isThisMonth: m === kst.month,
        dDayLabel: dDay === 0 ? "D-Day" : ("D-" + dDay)
      };
    });

    var byMonth = list.slice().sort(function (a, b) {
      if (a.month !== b.month) return a.month - b.month;
      return a.day - b.day;
    });

    var upcoming = list.slice().sort(function (a, b) {
      if (a.dDay !== b.dDay) return a.dDay - b.dDay;
      if (a.month !== b.month) return a.month - b.month;
      return a.day - b.day;
    });

    return {
      kst: kst,
      todayBirthdays: upcoming.filter(function (x) { return x.isToday; }),
      nextBirthday: upcoming.length > 0 ? upcoming[0] : null,
      upcoming: upcoming,
      byMonth: byMonth,
      meta: d.birthdayMeta || {}
    };
  }

  function isBossEnabled(bossId) {
    if (!Object.prototype.hasOwnProperty.call(_settings.enabledBosses, bossId)) return true;
    return Boolean(_settings.enabledBosses[bossId]);
  }

  function playChime(volume) {
    try {
      var Ctx = global.AudioContext || global.webkitAudioContext;
      if (!Ctx) return false;
      if (!_audioCtx) _audioCtx = new Ctx();
      if (_audioCtx.state === "suspended" && typeof _audioCtx.resume === "function") {
        _audioCtx.resume();
      }
      var vol = Math.max(0.01, Math.min(1, Number(volume != null ? volume : _settings.volume) || 0.7)) * 0.25;
      var now = _audioCtx.currentTime;
      var notes = [659.25, 880.0];
      notes.forEach(function (freq, idx) {
        var osc = _audioCtx.createOscillator();
        var gain = _audioCtx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(freq, now + idx * 0.16);
        gain.gain.setValueAtTime(0.0001, now + idx * 0.16);
        gain.gain.exponentialRampToValueAtTime(vol, now + idx * 0.16 + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.16 + 0.38);
        osc.connect(gain);
        gain.connect(_audioCtx.destination);
        osc.start(now + idx * 0.16);
        osc.stop(now + idx * 0.16 + 0.42);
      });
      return true;
    } catch (_) {
      return false;
    }
  }

  function speakKorean(text, volume) {
    try {
      if (!global.speechSynthesis || typeof global.SpeechSynthesisUtterance !== "function") return false;
      global.speechSynthesis.cancel();
      var ut = new global.SpeechSynthesisUtterance(text);
      ut.lang = "ko-KR";
      ut.rate = 1.02;
      ut.volume = Math.max(0, Math.min(1, Number(volume != null ? volume : _settings.volume) || 0.7));
      global.speechSynthesis.speak(ut);
      return true;
    } catch (_) {
      return false;
    }
  }

  function getPushPermission() {
    try {
      if (typeof global.Notification === "undefined") return "unsupported";
      return global.Notification.permission || "default";
    } catch (_) {
      return "unsupported";
    }
  }

  function sendPushNotification(title, body) {
    try {
      if (getPushPermission() !== "granted") return false;
      new global.Notification(title, { body: body });
      return true;
    } catch (_) {
      return false;
    }
  }

  function requestPushPermission() {
    var perm = getPushPermission();
    if (perm === "unsupported") {
      _onToast("이 브라우저는 알림 API를 지원하지 않습니다. (file:// 환경에서는 제한될 수 있음)", "warn");
      return;
    }
    if (perm === "granted") {
      _settings.pushEnabled = !_settings.pushEnabled;
      saveSettings();
      _onToast(_settings.pushEnabled ? "브라우저 푸시 알림을 켰습니다." : "브라우저 푸시 알림을 껐습니다.");
      _onRefresh();
      return;
    }
    if (perm === "denied") {
      _onToast("브라우저 설정에서 알림 권한이 차단되어 있습니다.", "warn");
      return;
    }
    try {
      var p = global.Notification.requestPermission();
      if (p && typeof p.then === "function") {
        p.then(function (res) {
          _settings.pushEnabled = (res === "granted");
          saveSettings();
          _onToast(res === "granted" ? "브라우저 푸시 알림이 활성화되었습니다." : "알림 권한이 허용되지 않았습니다.", res === "granted" ? "success" : "warn");
          _onRefresh();
        });
      }
    } catch (_) {
      _onToast("알림 권한 요청에 실패했습니다.", "warn");
    }
  }

  function fireBossAlert(boss, leadMin) {
    var msg = leadMin + "분 뒤(" + boss.nextTime + ") " + boss.location + " " + boss.name + "이(가) 출현합니다.";
    if (_settings.soundEnabled) playChime(_settings.volume);
    if (_settings.ttsEnabled) speakKorean("잠시 후 " + leadMin + "분 뒤, " + boss.location + " " + boss.name + "이 출현합니다.", _settings.volume);
    if (_settings.pushEnabled) sendPushNotification("필드보스 알림 · " + boss.name, msg);
    _onToast("⏰ " + msg, "success");
  }

  function checkAndTriggerAlerts(sched) {
    var leadMin = Number(_settings.leadMinutes) || 5;
    var leadSec = leadMin * 60;
    for (var i = 0; i < sched.bosses.length; i++) {
      var b = sched.bosses[i];
      if (!isBossEnabled(b.id)) continue;
      if (b.remainingSec > 0 && b.remainingSec <= leadSec && b.remainingSec >= leadSec - 3) {
        var key = b.nextDateKey + "|" + b.id + "|" + b.nextTime + "|" + leadMin;
        if (!_firedKeys[key]) {
          _firedKeys[key] = true;
          fireBossAlert(b, leadMin);
        }
      }
    }
  }

  function tick() {
    var sched = computeSchedule(new Date());
    checkAndTriggerAlerts(sched);

    var doc = global.document;
    if (!doc || typeof doc.getElementById !== "function") return;

    var clockEl = doc.getElementById("bossTimerLiveClock");
    if (clockEl) clockEl.textContent = sched.kst.clockText;
    var dateEl = doc.getElementById("bossTimerLiveDate");
    if (dateEl) dateEl.textContent = sched.kst.dateText;

    if (sched.nextBoss) {
      var nextNameEl = doc.getElementById("bossTimerNextName");
      var nextTimeEl = doc.getElementById("bossTimerNextTime");
      var nextCdEl = doc.getElementById("bossTimerNextCountdown");
      if (nextNameEl) nextNameEl.textContent = sched.nextBoss.name;
      if (nextTimeEl) nextTimeEl.textContent = (sched.nextBoss.isTomorrow ? "내일 " : "오늘 ") + sched.nextBoss.nextTime;
      if (nextCdEl) nextCdEl.textContent = sched.nextBoss.countdownText;

      var homeText = doc.getElementById("homeBossBannerText");
      if (homeText) {
        homeText.textContent = "⏰ 다음 필드보스: " + sched.nextBoss.name + " " + sched.nextBoss.nextTime + " (" + sched.nextBoss.shortRemaining + ")";
      }
    }

    var pravaEl = doc.getElementById("bossTimerPravaCountdown");
    if (pravaEl) pravaEl.textContent = sched.nextPrava.name + " " + sched.nextPrava.time + " (" + sched.nextPrava.countdownText + ")";

    if (typeof doc.querySelectorAll === "function") {
      var nodes = doc.querySelectorAll("[data-bt-countdown]");
      for (var i = 0; i < nodes.length; i++) {
        var bid = nodes[i].getAttribute("data-bt-countdown");
        for (var j = 0; j < sched.bosses.length; j++) {
          if (sched.bosses[j].id === bid) {
            nodes[i].textContent = sched.bosses[j].countdownText;
            break;
          }
        }
      }
    }
  }

  function startTicker() {
    if (_tickerId || typeof global.setInterval !== "function") return;
    _tickerId = global.setInterval(tick, 1000);
  }

  function getActiveJobName() {
    var prof = (global.TWState && typeof global.TWState.getActiveProfile === "function")
      ? global.TWState.getActiveProfile()
      : null;
    return (prof && prof.job && prof.job !== "미지정") ? prof.job : "";
  }

  function renderHomeMiniBannerHtml(nowDate) {
    var sched = computeSchedule(nowDate);
    if (!sched.nextBoss) return "";
    var nb = sched.nextBoss;
    return (
      '<button type="button" class="home-boss-banner" id="homeBossTimerBanner" data-home-route="info-boss-timer" aria-label="필드보스 알리미 열기">' +
        '<span class="home-boss-banner-dot" aria-hidden="true"></span>' +
        '<span class="home-boss-banner-text" id="homeBossBannerText">⏰ 다음 필드보스: ' + esc(nb.name) + " " + esc(nb.nextTime) + " (" + esc(nb.shortRemaining) + ")</span>" +
        '<span class="home-boss-banner-loc">' + esc(nb.location) + "</span>" +
        '<span class="home-boss-banner-go">알림 설정 →</span>' +
      "</button>"
    );
  }

  function renderBirthdaySectionHtml(nowDate) {
    var bday = computeBirthdays(nowDate);
    var activeJob = getActiveJobName();
    var list = _settings.bdaySort === "calendar" ? bday.byMonth : bday.upcoming;
    var todayBanner = bday.todayBirthdays.length
      ? '<div class="bt-bday-today-banner">🎂 <strong>오늘 생일:</strong> ' + bday.todayBirthdays.map(function (x) { return esc(x.charName); }).join(", ") + " — 변신 망토 &amp; 머리 부가옵션 생일 버프 적용 중!</div>"
      : (bday.nextBirthday
          ? '<div class="bt-bday-next-bar">다음 생일: <strong>' + esc(bday.nextBirthday.charName) + "</strong> (" + bday.nextBirthday.month + "월 " + bday.nextBirthday.day + "일 · <b>" + esc(bday.nextBirthday.dDayLabel) + "</b>)</div>"
          : "");

    var cards = list.map(function (b) {
      var isMy = activeJob && activeJob === b.charName;
      var cls = "bt-bday-card" + (b.isToday ? " is-today" : (b.isThisMonth ? " is-month" : "")) + (isMy ? " is-my-char" : "");
      return (
        '<article class="' + cls + '">' +
          '<div class="bt-bday-card-top">' +
            '<strong class="bt-bday-name">' + esc(b.charName) + (isMy ? ' <em class="bt-my-badge">내 캐릭</em>' : "") + "</strong>" +
            '<span class="bt-bday-dday' + (b.isToday ? " is-today" : (b.dDay <= 14 ? " is-soon" : "")) + '">' + esc(b.dDayLabel) + "</span>" +
          "</div>" +
          '<div class="bt-bday-date">' + b.month + "월 " + b.day + "일" + (b.isThisMonth ? ' <span class="bt-month-tag">이번 달</span>' : "") + "</div>" +
        "</article>"
      );
    }).join("");

    return (
      '<section class="bt-bday-section" aria-label="19캐릭터 생일 캘린더">' +
        '<div class="bt-section-head">' +
          '<div>' +
            "<h3>19캐릭터 생일 캘린더 (룬의 아이들)</h3>" +
            '<p class="muted-note">공식 기준 생일 및 머리 부가옵션 생일 버프 연동</p>' +
          "</div>" +
          '<div class="view-mode-toggle" role="group" aria-label="생일 정렬">' +
            '<button type="button" class="view-mode-btn' + (_settings.bdaySort === "upcoming" ? " is-active" : "") + '" data-bt-action="bday-sort" data-sort="upcoming">다가오는 순</button>' +
            '<button type="button" class="view-mode-btn' + (_settings.bdaySort === "calendar" ? " is-active" : "") + '" data-bt-action="bday-sort" data-sort="calendar">월별 순</button>' +
          "</div>" +
        "</div>" +
        todayBanner +
        '<div class="bt-bday-notes">' +
          (bday.meta.headOptionNote ? '<div class="bt-note-line">💡 ' + esc(bday.meta.headOptionNote) + "</div>" : "") +
          (bday.meta.cakeOptionNote ? '<div class="bt-note-line">🍰 ' + esc(bday.meta.cakeOptionNote) + "</div>" : "") +
          (bday.meta.eventNote ? '<div class="bt-note-line">🎁 ' + esc(bday.meta.eventNote) + "</div>" : "") +
        "</div>" +
        '<div class="bt-bday-grid">' + cards + "</div>" +
      "</section>"
    );
  }

  function renderView(ws, tabMeta) {
    if (!ws) return;
    startTicker();
    var sched = computeSchedule(new Date());
    var nb = sched.nextBoss;
    var perm = getPushPermission();
    var pushLabel = perm === "granted"
      ? (_settings.pushEnabled ? "푸시 알림 ON" : "푸시 알림 OFF")
      : (perm === "denied" ? "푸시 차단됨" : (perm === "unsupported" ? "푸시 미지원" : "푸시 권한 요청"));

    var leadBtns = LEAD_OPTIONS.map(function (min) {
      return '<button type="button" class="chip' + (_settings.leadMinutes === min ? " active" : "") + '" data-bt-action="set-lead" data-min="' + min + '">' + min + "분 전</button>";
    }).join("");

    var heroHtml = nb
      ? (
        '<section class="bt-hero-card" aria-label="다음 필드보스 하이라이트">' +
          '<div class="bt-hero-main">' +
            '<div class="bt-clock-row">' +
              '<span class="bt-clock-pill">KST <b id="bossTimerLiveClock">' + esc(sched.kst.clockText) + "</b></span>" +
              '<span class="bt-date-text" id="bossTimerLiveDate">' + esc(sched.kst.dateText) + "</span>" +
            "</div>" +
            '<div class="bt-next-meta">' +
              '<span class="bt-eyebrow">가장 가까운 다음 필드보스</span>' +
              '<div class="bt-next-title-row">' +
                '<strong id="bossTimerNextName">' + esc(nb.name) + "</strong>" +
                '<span class="bt-loc-badge">' + esc(nb.location) + "</span>" +
                '<span class="bt-time-badge" id="bossTimerNextTime">' + (nb.isTomorrow ? "내일 " : "오늘 ") + esc(nb.nextTime) + "</span>" +
              "</div>" +
              (nb.tip ? '<p class="bt-next-tip">' + esc(nb.tip) + "</p>" : "") +
            "</div>" +
          "</div>" +
          '<div class="bt-hero-side">' +
            '<div class="bt-next-countdown" id="bossTimerNextCountdown">' + esc(nb.countdownText) + "</div>" +
            '<div class="bt-hero-actions">' +
              (nb.dropNoteUrl ? '<a class="btn btn-sm" href="' + esc(nb.dropNoteUrl) + '" target="_blank" rel="noopener noreferrer">드랍 개발자노트 ↗</a>' : "") +
              (nb.questId ? '<button type="button" class="btn btn-sm btn-primary" data-bt-action="jump-quest" data-quest-id="' + esc(nb.questId) + '">퀘스트 관계도 보기</button>' : "") +
            "</div>" +
          "</div>" +
        "</section>"
      )
      : "";

    var alertBarHtml =
      '<section class="bt-alert-bar" aria-label="알림 설정">' +
        '<div class="bt-alert-group">' +
          '<span class="bt-alert-label">사전 알림</span>' +
          '<div class="bt-lead-chips">' + leadBtns + "</div>" +
        "</div>" +
        '<div class="bt-alert-group bt-alert-toggles">' +
          '<button type="button" class="toggle-pill' + (_settings.pushEnabled && perm === "granted" ? " active" : "") + '" data-bt-action="req-push">' + esc(pushLabel) + "</button>" +
          '<button type="button" class="toggle-pill' + (_settings.soundEnabled ? " active" : "") + '" data-bt-action="toggle-sound">차임벨 ' + (_settings.soundEnabled ? "ON" : "OFF") + "</button>" +
          '<button type="button" class="toggle-pill' + (_settings.ttsEnabled ? " active" : "") + '" data-bt-action="toggle-tts">음성 안내 ' + (_settings.ttsEnabled ? "ON" : "OFF") + "</button>" +
        "</div>" +
        '<div class="bt-alert-group bt-vol-group">' +
          '<label class="bt-alert-label" for="btVolumeSlider">볼륨 <b id="btVolVal">' + Math.round(_settings.volume * 100) + '%</b></label>' +
          '<input type="range" id="btVolumeSlider" class="bt-vol-slider" min="0" max="100" step="5" value="' + Math.round(_settings.volume * 100) + '" aria-label="알림 볼륨" />' +
          '<button type="button" class="btn btn-sm btn-soft" data-bt-action="test-sound">소리 테스트</button>' +
        "</div>" +
      "</section>";

    var bossCardsHtml = sched.bosses.map(function (b) {
      var on = isBossEnabled(b.id);
      var isNext = nb && nb.id === b.id;
      var chips = b.times.map(function (t) {
        return '<span class="bt-time-chip' + (t === b.nextTime ? " is-next" : "") + '">' + esc(t) + "</span>";
      }).join("");
      return (
        '<article class="bt-boss-card' + (isNext ? " is-highlight" : "") + (on ? "" : " is-muted") + '">' +
          '<div class="bt-boss-card-head">' +
            '<div>' +
              '<div class="bt-boss-name-row"><strong>' + esc(b.name) + '</strong><span class="bt-loc-badge">' + esc(b.location) + "</span></div>" +
              '<div class="bt-boss-next-line">다음 출현: <b>' + (b.isTomorrow ? "내일 " : "오늘 ") + esc(b.nextTime) + '</b> · <span class="bt-cd" data-bt-countdown="' + esc(b.id) + '">' + esc(b.countdownText) + "</span></div>" +
            "</div>" +
            '<button type="button" class="toggle-pill bt-boss-toggle' + (on ? " active" : "") + '" data-bt-action="toggle-boss" data-boss-id="' + esc(b.id) + '" aria-pressed="' + String(on) + '">' + (on ? "알림 ON" : "OFF") + "</button>" +
          "</div>" +
          '<div class="bt-time-chips">' + chips + "</div>" +
          (b.tip ? '<p class="bt-boss-tip">' + esc(b.tip) + "</p>" : "") +
          '<div class="bt-boss-foot">' +
            (b.dropNoteUrl ? '<a class="link-btn" href="' + esc(b.dropNoteUrl) + '" target="_blank" rel="noopener noreferrer">개발자노트 드랍 ↗</a>' : "<span></span>") +
            (b.questId ? '<button type="button" class="btn btn-sm btn-soft" data-bt-action="jump-quest" data-quest-id="' + esc(b.questId) + '">퀘스트 연동</button>' : "") +
          "</div>" +
        "</article>"
      );
    }).join("");

    var pravaRows = (sched.hourlyEvents || []).map(function (ev) {
      return (
        '<div class="bt-prava-row">' +
          '<span class="bt-prava-badge is-' + esc(ev.parity || "even") + '">' + (ev.parity === "even" ? "짝수시" : "홀수시") + "</span>" +
          '<strong>' + esc(ev.name) + "</strong>" +
          '<span class="bt-prava-sched">' + esc(ev.scheduleLabel) + "</span>" +
          (ev.questId ? '<button type="button" class="btn btn-sm" data-bt-action="jump-quest" data-quest-id="' + esc(ev.questId) + '">선행 보기</button>' : "") +
        "</div>"
      );
    }).join("");

    ws.innerHTML =
      '<div class="info-shell bt-shell">' +
        '<section class="calc-top-bar">' +
          '<div class="calc-top-row">' +
            '<div class="calc-top-title">' +
              '<span class="calc-eyebrow">' + esc((tabMeta && tabMeta.desc) || "한국 시간(KST) 기준 실시간 필드보스 타이머") + "</span>" +
              "<h2>" + esc((tabMeta && tabMeta.title) || "실시간 필드보스 알리미 · 생일 캘린더") + "</h2>" +
            "</div>" +
          "</div>" +
        "</section>" +
        heroHtml +
        alertBarHtml +
        '<section class="bt-boss-grid" aria-label="필드보스 5종 타이머">' + bossCardsHtml + "</section>" +
        '<section class="bt-prava-card" aria-label="프라바 전초기지 정시 안내">' +
          '<div class="bt-section-head">' +
            '<div><h3>프라바 전초기지 정시 콘텐츠 (알림 없음)</h3><p class="muted-note">매시간 정각 자동 진행</p></div>' +
            '<span class="bt-prava-next" id="bossTimerPravaCountdown">' + esc(sched.nextPrava.name + " " + sched.nextPrava.time + " (" + sched.nextPrava.countdownText + ")") + "</span>" +
          "</div>" +
          '<div class="bt-prava-list">' + pravaRows + "</div>" +
          (sched.inGameNotice ? '<div class="bt-ingame-notice">ℹ️ ' + esc(sched.inGameNotice) + "</div>" : "") +
        "</section>" +
        renderBirthdaySectionHtml(new Date()) +
      "</div>";
  }

  function handleClick(e) {
    var btn = e.target && typeof e.target.closest === "function" ? e.target.closest("[data-bt-action]") : null;
    if (!btn) return false;
    var act = btn.getAttribute("data-bt-action");
    if (act === "set-lead") {
      var min = Number(btn.getAttribute("data-min"));
      if (LEAD_OPTIONS.indexOf(min) >= 0) {
        _settings.leadMinutes = min;
        saveSettings();
        _onRefresh();
      }
      return true;
    }
    if (act === "req-push") {
      requestPushPermission();
      return true;
    }
    if (act === "toggle-sound") {
      _settings.soundEnabled = !_settings.soundEnabled;
      saveSettings();
      _onRefresh();
      return true;
    }
    if (act === "toggle-tts") {
      _settings.ttsEnabled = !_settings.ttsEnabled;
      saveSettings();
      _onRefresh();
      return true;
    }
    if (act === "test-sound") {
      var played = playChime(_settings.volume);
      if (_settings.ttsEnabled) {
        speakKorean("필드보스 알림 테스트입니다. 잠시 후 아칸이 출현합니다.", _settings.volume);
      }
      _onToast(played ? "알림 테스트 소리를 재생했습니다." : "이 브라우저에서 오디오 재생이 지원되지 않습니다.", played ? "success" : "warn");
      return true;
    }
    if (act === "toggle-boss") {
      var bid = btn.getAttribute("data-boss-id");
      if (bid) {
        _settings.enabledBosses[bid] = !isBossEnabled(bid);
        saveSettings();
        _onRefresh();
      }
      return true;
    }
    if (act === "bday-sort") {
      var s = btn.getAttribute("data-sort");
      if (s === "upcoming" || s === "calendar") {
        _settings.bdaySort = s;
        saveSettings();
        _onRefresh();
      }
      return true;
    }
    if (act === "jump-quest") {
      var qid = btn.getAttribute("data-quest-id");
      if (qid) _onJumpToQuest(qid);
      return true;
    }
    return false;
  }

  function handleInput(e) {
    if (!e.target || e.target.id !== "btVolumeSlider") return false;
    var pct = Math.max(0, Math.min(100, Number(e.target.value) || 0));
    _settings.volume = pct / 100;
    saveSettings();
    var lbl = global.document && global.document.getElementById("btVolVal");
    if (lbl) lbl.textContent = Math.round(pct) + "%";
    return true;
  }

  function handleChange(e) {
    if (!e.target || e.target.id !== "btVolumeSlider") return false;
    var pct = Math.max(0, Math.min(100, Number(e.target.value) || 0));
    _settings.volume = pct / 100;
    saveSettings();
    return true;
  }

  function init(config) {
    var cfg = config || {};
    _data = cfg.data && typeof cfg.data === "object" ? cfg.data : null;
    if (typeof cfg.onJumpToQuest === "function") _onJumpToQuest = cfg.onJumpToQuest;
    if (typeof cfg.onToast === "function") _onToast = cfg.onToast;
    if (typeof cfg.onRefresh === "function") _onRefresh = cfg.onRefresh;
    _settings = loadSettings();
    startTicker();
  }

  global.TWBossTimer = {
    init: init,
    renderView: renderView,
    renderHomeMiniBannerHtml: renderHomeMiniBannerHtml,
    handleClick: handleClick,
    handleInput: handleInput,
    handleChange: handleChange,
    getKstParts: getKstParts,
    computeSchedule: computeSchedule,
    computeBirthdays: computeBirthdays,
    playChime: playChime,
    formatCountdown: formatCountdown,
    startTicker: startTicker
  };
})(window);
