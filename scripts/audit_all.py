#!/usr/bin/env python3
"""Permanent full-repository integrity & regression audit for TW DB.

Usage:
  python3 scripts/audit_all.py
Exit code 0 iff 0 FAIL items.
"""
import collections
import glob
import json
import os
import re
import subprocess
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
os.chdir(ROOT)

PASSES = []
FAILS = []
INFOS = []


def ok(name, detail=""):
    PASSES.append((name, detail))
    print(f"[PASS] {name}" + (f" — {detail}" if detail else ""))


def fail(name, detail=""):
    FAILS.append((name, detail))
    print(f"[FAIL] {name}" + (f" — {detail}" if detail else ""))


def info(name, detail=""):
    INFOS.append((name, detail))
    print(f"[INFO] {name}" + (f" — {detail}" if detail else ""))


def load_json(path):
    with open(path, encoding="utf-8") as f:
        return json.load(f)


# ---------------------------------------------------------------------------
# 1. data/*.json syntax & *.data.js freshness
# ---------------------------------------------------------------------------
def check_json_and_sync():
    json_files = sorted(glob.glob("data/*.json"))
    bad_json, stale_js = [], []
    for jf in json_files:
        try:
            data = load_json(jf)
        except Exception as e:
            bad_json.append(f"{jf}: {e}")
            continue
        base = os.path.splitext(jf)[0]
        df = base + ".data.js"
        key = os.path.basename(base)
        if key in ("abilities", "options"):
            df = "data/items.data.js"
        if not os.path.isfile(df):
            # Only datasets with generated companions are required here.
            if key in ("abilities", "options", "inner-guide", "monsters", "quests", "items", "guide-data"):
                stale_js.append(f"{df} missing")
            continue
        try:
            text = open(df, encoding="utf-8").read()
            prop = re.sub(r"-([a-z])", lambda m: m.group(1).upper(), key)
            pattern = r"window\.TW_INNER_GUIDE_DATA\s*=\s*" if key == "inner-guide" else r"window\.TW_FALLBACK_DATA\." + re.escape(prop) + r"\s*=\s*"
            match = re.search(pattern, text)
            if not match:
                raise ValueError("assignment missing")
            generated, end = json.JSONDecoder().raw_decode(text[match.end():].lstrip())
            if type(generated) is not type(data) or generated != (dict(data, generatedIcons=generated.get("generatedIcons", {}), generatedIds=generated.get("generatedIds", {})) if key == "item-catalog" else data):
                raise ValueError("content differs")
        except Exception as e:
            stale_js.append(f"{df} ({jf}): {e}")
    if bad_json:
        fail("JSON syntax", "; ".join(bad_json))
    else:
        ok("JSON syntax", f"{len(json_files)} files valid")
    if stale_js:
        fail("data.js sync freshness", "; ".join(stale_js))
    else:
        ok("data.js sync freshness", "all mapped *.data.js content matches JSON")


# ---------------------------------------------------------------------------
# 2. quests.json DAG & Tier ordering
# ---------------------------------------------------------------------------
def check_quests_dag():
    quests = load_json("data/quests.json")
    qmap = {q["id"]: q for q in quests}
    broken = []
    backward = []
    indeg = {q["id"]: 0 for q in quests}
    adj = collections.defaultdict(list)
    for q in quests:
        qid = q["id"]
        tier = q.get("tier", 0)
        for req in q.get("requires", []):
            if req not in qmap:
                broken.append(f"{qid} -> {req}")
            else:
                adj[req].append(qid)
                indeg[qid] += 1
                rt = qmap[req].get("tier", 0)
                if rt >= tier:
                    backward.append(f"{req}(T{rt}) -> {qid}(T{tier})")
    # Kahn's topological sort for cycle detection
    queue = collections.deque([k for k, d in indeg.items() if d == 0])
    visited = 0
    while queue:
        u = queue.popleft()
        visited += 1
        for v in adj[u]:
            indeg[v] -= 1
            if indeg[v] == 0:
                queue.append(v)
    cycles = len(quests) - visited
    if broken or backward or cycles:
        fail(
            "quests.json DAG",
            f"broken={broken}, backward={backward}, unvisited_cycles={cycles}",
        )
    else:
        ok("quests.json DAG", f"{len(quests)} nodes, 0 broken, 0 backward, 0 cycles")


# ---------------------------------------------------------------------------
# 3. 4-file cutline SSOT consistency (advisor-targets.json is SSOT)
# ---------------------------------------------------------------------------
def check_cutline_ssot():
    adv = {t["id"]: t for t in load_json("data/advisor-targets.json")["targets"]}
    gd = load_json("data/guide-data.json")["bosses"]
    quests = {q["id"]: q for q in load_json("data/quests.json")}
    calc_hit = load_json("data/calc-hit.json")
    issues = []

    monsters = load_json("data/monsters.json")["monsters"]
    for monster in monsters:
        mid = monster.get("id", "?")
        cuts = monster.get("cuts") or {}
        for minimum, recommended in (("accMin", "accRec"), ("critMin", "critRec")):
            low, rec = cuts.get(minimum), cuts.get(recommended)
            if low is not None and rec is not None and rec < low:
                issues.append(f"monster:{mid}.{recommended}={rec} < {minimum}={low}")
        qid = monster.get("questId")
        quest = quests.get(qid, {})
        quest_core = ((quest.get("combatSpec") or {}).get("cuts") or {}).get("coreSum")
        monster_core = (monster.get("entryReqs") or {}).get("coreSum")
        if quest_core is not None and monster_core != quest_core:
            issues.append(f"monster:{mid}.coreSum={monster_core} != quest:{qid}.coreSum={quest_core}")
        target = adv.get(monster.get("advisorTargetId"))
        if target:
            for field, source in (("accMin", "acc"), ("critMin", "crit")):
                value = cuts.get(field)
                # Several bosses share an advisor target whose threshold is the maximum.
                if value is not None and value > target[source]:
                    issues.append(f"monster:{mid}.{field}={value} > advisor:{source}={target[source]}")

    # guide-data.json vs advisor-targets.json
    for b in gd:
        tid = b.get("advisorTargetId")
        if not tid:
            continue
        t = adv.get(tid)
        if not t:
            issues.append(f"guide:{b['id']} missing advisorTargetId={tid}")
            continue
        c = b.get("cutline") or {}
        if b.get("minAcc") != t["acc"]:
            issues.append(f"guide:{b['id']}.minAcc={b.get('minAcc')} != adv:{tid}.acc={t['acc']}")
        if b.get("minEta") != t["etaMin"]:
            issues.append(f"guide:{b['id']}.minEta={b.get('minEta')} != adv:{tid}.etaMin={t['etaMin']}")
        if str(t["acc"]) not in str(c.get("acc", "")).replace(",", ""):
            issues.append(f"guide:{b['id']}.cutline.acc={c.get('acc')} missing {t['acc']}")
        if str(t["crit"]) not in str(c.get("crit", "")).replace(",", ""):
            issues.append(f"guide:{b['id']}.cutline.crit={c.get('crit')} missing {t['crit']}")
        if t["etaMin"] > 0 and str(t["etaMin"]) not in str(c.get("etaLv", "")):
            issues.append(f"guide:{b['id']}.cutline.etaLv={c.get('etaLv')} missing {t['etaMin']}")

    # quests.json combatSpec.cuts vs primary advisor target
    quest_primary_target = {
        "mercurial": "mercurial",
        "alecto": "alecto",
        "catacomb": "catacomb_hell",
        "abyss_treasure": "abyss_hell",
        "shinjo_nest": "shinjo_hard",
        "architect_mine": "architect_mine",
        "orly_hell_vestige": "orly_hell",
        "shiokan_odin": "siokahn_odin",
        "eclipse_boss": "eclipse_6",
        "army_training": "army_training",
        "apeteria_normal": "apeteria_normal",
        "apeteria_hard": "apeteria_hard",
        "eclipse_raid": "eclipse_raid",
        "final_battle": "final_battle",
        "emotion_chamber": "emotion_chamber",
    }
    for qid, tid in quest_primary_target.items():
        q = quests.get(qid)
        t = adv.get(tid)
        cuts = (q.get("combatSpec") or {}).get("cuts") or {}
        if cuts.get("acc") != t["acc"]:
            issues.append(f"quest:{qid}.cuts.acc={cuts.get('acc')} != adv:{tid}.acc={t['acc']}")
        if cuts.get("crit") != t["crit"]:
            issues.append(f"quest:{qid}.cuts.crit={cuts.get('crit')} != adv:{tid}.crit={t['crit']}")
        if t["etaMin"] > 0 and cuts.get("etaLv") != t["etaMin"]:
            issues.append(f"quest:{qid}.cuts.etaLv={cuts.get('etaLv')} != adv:{tid}.etaMin={t['etaMin']}")

    # calc-hit.json bossCutlines vs advisor-targets.json
    ch_map = {
        "abyss_shinjo": "abyss_hell",
        "eclipse_6": "eclipse_6",
        "apeteria_normal": "apeteria_normal",
        "apeteria_hard": "apeteria_hard",
        "orly_vestige": "orly_hell",
        "joy_sorrow_normal": "coin_squad",
        "joy_sorrow_hard": "joy_sorrow_hard",
    }
    for bc in calc_hit.get("bossCutlines", []):
        if bc.get("questId") not in quests:
            issues.append(f"calc-hit:{bc['id']} broken questId={bc.get('questId')}")
        tid = ch_map.get(bc["id"])
        if tid and tid in adv:
            t = adv[tid]
            if bc.get("acc") != t["acc"] or bc.get("crit") != t["crit"]:
                issues.append(
                    f"calc-hit:{bc['id']}({bc.get('acc')}/{bc.get('crit')}) != adv:{tid}({t['acc']}/{t['crit']})"
                )

    # calc-damage.json bosses vs advisor-targets.json
    calc_dmg = load_json("data/calc-damage.json")
    for b in calc_dmg.get("bosses", []):
        tid = b.get("advisorTargetId")
        if tid and tid in adv:
            t = adv[tid]
            if b.get("acc") != t["acc"] or b.get("crit") != t["crit"] or b.get("etaMin") != t["etaMin"]:
                issues.append(
                    f"calc-damage:{b['id']}({b.get('acc')}/{b.get('crit')}/eta{b.get('etaMin')}) != adv:{tid}({t['acc']}/{t['crit']}/eta{t['etaMin']})"
                )

    if issues:
        fail("4-file cutline SSOT", "; ".join(issues))
    else:
        ok("4-file cutline SSOT", "advisor-targets, guide-data, quests, calc-hit, calc-damage aligned")


# ---------------------------------------------------------------------------
# 4. guide-data.json links, marketIds, videoIds, local images
# ---------------------------------------------------------------------------
def check_guide_data():
    gd = load_json("data/guide-data.json")["bosses"]
    adv_ids = {t["id"] for t in load_json("data/advisor-targets.json")["targets"]}
    q_ids = {q["id"] for q in load_json("data/quests.json")}
    mk = {it["id"]: it for it in load_json("data/market-data.json")["items"]}
    vid_re = re.compile(r"^[A-Za-z0-9_-]{11}$")
    issues = []
    mk_count = 0
    vid_count = 0
    img_count = 0
    for b in gd:
        bid = b["id"]
        aid = b.get("advisorTargetId")
        if aid and aid not in adv_ids:
            issues.append(f"{bid}: bad advisorTargetId={aid}")
        qid = b.get("questId")
        if qid and qid not in q_ids:
            issues.append(f"{bid}: bad questId={qid}")
        for d in b.get("valuableDrops", []):
            mid = d.get("marketId")
            if mid:
                mk_count += 1
                it = mk.get(mid)
                if not it:
                    issues.append(f"{bid}: missing marketId={mid}")
                else:
                    eok = float(it.get("avgEok", 0) or 0)
                    if eok <= 0:
                        issues.append(f"{bid}: non-positive avgEok for {mid}")
        for v in b.get("videos", []):
            vid_count += 1
            vid = v.get("videoId", "")
            sec = v.get("startSec", -1)
            if not vid_re.match(vid):
                issues.append(f"{bid}: invalid videoId={vid}")
            if not isinstance(sec, int) or sec < 0:
                issues.append(f"{bid}: invalid startSec={sec}")
        for im in b.get("images", []):
            img_count += 1
            src = im.get("src", "")
            if re.match(r"^https?:", src, re.I):
                issues.append(f"{bid}: external image hotlink={src}")
            elif not os.path.isfile(os.path.join("assets/images", src)):
                issues.append(f"{bid}: missing image={src}")
    if issues:
        fail("guide-data links & assets", "; ".join(issues[:12]))
    else:
        ok(
            "guide-data links & assets",
            f"{len(gd)} bosses, {mk_count} market links, {vid_count} videos, {img_count} local imgs",
        )


# ---------------------------------------------------------------------------
# 5. Cross-file JS/JSON reference integrity
# ---------------------------------------------------------------------------
def check_cross_refs():
    boss_ids = {b["id"] for b in load_json("data/guide-data.json")["bosses"]}
    q_ids = {q["id"] for q in load_json("data/quests.json")}
    issues = []

    with open("js/quests-detail.js", encoding="utf-8") as f:
        qd_txt = f.read()
    m = re.search(r"QUEST_TO_BOSS_GUIDE\s*=\s*\{([^}]+)\}", qd_txt)
    if not m:
        issues.append("QUEST_TO_BOSS_GUIDE block not found")
        qd_pairs = []
    else:
        qd_pairs = re.findall(r"(\w+)\s*:\s*\"([^\"]+)\"", m.group(1))
        for qid, bid in qd_pairs:
            if qid not in q_ids:
                issues.append(f"QUEST_TO_BOSS_GUIDE bad questId={qid}")
            if bid not in boss_ids:
                issues.append(f"QUEST_TO_BOSS_GUIDE bad bossId={bid}")

    with open("js/routine-tracker.js", encoding="utf-8") as f:
        rt_txt = f.read()
    rt_bids = re.findall(r"bossGuideId\s*:\s*\"([^\"]+)\"", rt_txt)
    for bid in rt_bids:
        if bid not in boss_ids:
            issues.append(f"routine-tracker bad bossGuideId={bid}")

    eps = load_json("data/quest-episodes.json")
    ep_list = eps if isinstance(eps, list) else eps.get("episodes", [])
    ep_links = 0
    for ep in ep_list:
        lq = ep.get("linkedQuestId")
        if lq:
            ep_links += 1
            if lq not in q_ids:
                issues.append(f"quest-episodes bad linkedQuestId={lq}")

    skills = load_json("data/info-skills.json")
    mastery = load_json("data/info-mastery.json")
    skill_ids = [c.get("charId") for c in skills]
    mast_chars = mastery.get("characters", [])
    mast_ids = [c.get("charId") for c in mast_chars]
    if len(mast_chars) != 19 or set(mast_ids) != set(skill_ids):
        issues.append(f"info-mastery charId mismatch vs info-skills ({len(mast_chars)} vs {len(skill_ids)})")

    if issues:
        fail("Cross-file references", "; ".join(issues))
    else:
        ok(
            "Cross-file references",
            f"QUEST_TO_BOSS_GUIDE={len(qd_pairs)}, bossGuideId={len(rt_bids)}, quest-episodes={ep_links}, info-mastery={len(mast_chars)}",
        )


# ---------------------------------------------------------------------------
# 6. Forbidden / legacy text scan
# ---------------------------------------------------------------------------
def check_forbidden_terms():
    issues = []
    files = sorted(glob.glob("data/*.json") + glob.glob("js/*.js"))
    for fp in files:
        if fp.endswith(".data.js"):
            continue
        with open(fp, encoding="utf-8") as f:
            lines = f.readlines()
        for ln, line in enumerate(lines, 1):
            # 로카로스 (Nexon official spelling is 로카고스; allow JS comment/id guards if any)
            if "로카로스" in line and ".png" not in line:
                issues.append(f"{fp}:{ln} 로카로스 (use 로카고스)")
            # 세크리스 (allow compat normalizer lines in advisor-engine.js & items-db.js)
            if "세크리스" in line:
                if fp in ("js/advisor-engine.js", "js/items-db.js") and (
                    "indexOf" in line or '=== "세크리스"' in line or '"세크리스": "secris"' in line
                ):
                    pass
                else:
                    issues.append(f"{fp}:{ln} 세크리스")
            # Q60A/1560 missing trailing 6
            if re.search(r"Q60A/1560(?!6)", line):
                issues.append(f"{fp}:{ln} Q60A/1560")
            # Multi-Yevgnen recommendation (warnings mentioning 정지/위반/1캐릭 are allowed)
            if re.search(r"예프넨.{0,20}(만렙\s*8개|다캐릭\s*추천|예프넨런\s*추천)", line):
                issues.append(f"{fp}:{ln} multi-Yevgnen recommendation")
            # Exact legacy "lost_island" (allow migration handler in js/state.js)
            if '"lost_island"' in line and fp != "js/state.js":
                issues.append(f"{fp}:{ln} legacy \"lost_island\"")
    if issues:
        fail("Forbidden/legacy terms", "; ".join(issues[:12]))
    else:
        ok("Forbidden/legacy terms", f"scanned {len(files)} files, 0 hits")


# ---------------------------------------------------------------------------
# 7. items.json integrity
# ---------------------------------------------------------------------------
def check_items():
    items = load_json("data/items.json")
    seen = set()
    dups = []
    bad_icons = []
    inv_stats = []
    equal_stat_info = 0
    unverified_info = 0
    for it in items:
        iid = it.get("id")
        if iid in seen:
            dups.append(iid)
        seen.add(iid)
        ic = it.get("icon") or ""
        if ic and not ic.startswith("http"):
            if not os.path.isfile(ic.lstrip("./")) and not os.path.isfile(os.path.join("assets/images", ic.lstrip("./"))):
                bad_icons.append((iid, ic))
        bs = it.get("baseStats") or {}
        ms = it.get("maxStats") or {}
        if bs and ms and bs == ms:
            equal_stat_info += 1
        if it.get("unverifiedMaxStats"):
            unverified_info += 1
        for k, mv in ms.items():
            bv = bs.get(k)
            if isinstance(bv, (int, float)) and isinstance(mv, (int, float)) and mv < bv:
                inv_stats.append((iid, k, bv, mv))
    if dups or bad_icons or inv_stats:
        fail("items.json integrity", f"dups={len(dups)}, bad_icons={len(bad_icons)}, inv_stats={len(inv_stats)}")
    else:
        ok("items.json integrity", f"{len(items)} items, 0 dups, 0 broken icons, 0 max<base")
    info("items.json Rule 2-B", f"{equal_stat_info} [E] items baseStats == maxStats, {unverified_info} items with unverifiedMaxStats")


# ---------------------------------------------------------------------------
# 8. js/*.js node --check
# ---------------------------------------------------------------------------
def check_js_syntax():
    js_files = sorted(f for f in glob.glob("js/*.js") if not f.endswith(".data.js"))
    errors = []
    for path in js_files:
        res = subprocess.run(["node", "--check", path], capture_output=True, text=True)
        if res.returncode:
            errors.append(f"{path}: {res.stderr.strip()[:400]}")
    if errors:
        fail("JS syntax (node --check)", "; ".join(errors))
    else:
        ok("JS syntax (node --check)", f"{len(js_files)} files valid")


# ---------------------------------------------------------------------------
# 9. Runtime guard checks (advisor achievedIds + local-backup hostname guard)
# ---------------------------------------------------------------------------
def check_code_guards():
    issues = []
    with open("js/advisor-engine.js", encoding="utf-8") as f:
        adv_txt = f.read()
    if "achievedIds" not in adv_txt or "doneQuests" not in adv_txt:
        issues.append("advisor-engine.js missing achievedIds merge into doneQuests")

    with open("js/state.js", encoding="utf-8") as f:
        st_txt = f.read()
    if "global.location.hostname" not in st_txt or "127.0.0.1" not in st_txt:
        issues.append("state.js canUseLocalBackupApi missing localhost hostname guard")

    if issues:
        fail("Runtime code guards", "; ".join(issues))
    else:
        ok("Runtime code guards", "advisor achievedIds + static /api/local-backup guard active")


# ---------------------------------------------------------------------------
# 10. field-boss-timer.json HH:MM schedule, questId & 19 birthdays check
# ---------------------------------------------------------------------------
def check_field_boss_timer():
    fbt = load_json("data/field-boss-timer.json")
    q_ids = {q["id"] for q in load_json("data/quests.json")}
    hhmm_re = re.compile(r"^([01]\d|2[0-3]):[0-5]\d$")
    mmdd_re = re.compile(r"^(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$")
    issues = []
    bosses = fbt.get("bosses") or []
    seen = set()
    for b in bosses:
        bid = b.get("id")
        if not bid or bid in seen:
            issues.append(f"dup/missing boss id={bid}")
        seen.add(bid)
        times = b.get("times") or []
        if not times:
            issues.append(f"{bid}: empty times")
        for t in times:
            if not hhmm_re.match(str(t)):
                issues.append(f"{bid}: bad HH:MM={t}")
        qid = b.get("questId") or ""
        if qid and qid not in q_ids:
            issues.append(f"{bid}: bad questId={qid}")
    for ev in fbt.get("hourlyEvents") or []:
        qid = ev.get("questId") or ""
        if qid and qid not in q_ids:
            issues.append(f"hourly:{ev.get('id')}: bad questId={qid}")
    bdays = fbt.get("birthdays") or []
    skill_chars = {c.get("charId"): c.get("charName") for c in load_json("data/info-skills.json")}
    if len(bdays) != 19:
        issues.append(f"birthdays count={len(bdays)} != 19")
    for bd in bdays:
        if not mmdd_re.match(str(bd.get("date") or "")):
            issues.append(f"birthday bad date={bd.get('charName')}:{bd.get('date')}")
        cid = bd.get("charId")
        if skill_chars.get(cid) != bd.get("charName"):
            issues.append(f"birthday charId mismatch={cid}:{bd.get('charName')} (expected name={skill_chars.get(cid)})")
    if issues:
        fail("field-boss-timer.json", "; ".join(issues))
    else:
        ok("field-boss-timer.json", f"{len(bosses)} bosses, {len(bdays)} birthdays, HH:MM, questIds & charIds valid")


# ---------------------------------------------------------------------------
# 11. eta/chars/0.png..18.png existence & MD5 duplicate check
# ---------------------------------------------------------------------------
def check_char_icons():
    import hashlib
    missing = []
    by_hash = collections.defaultdict(list)
    for idx in range(19):
        fp = os.path.join("assets/images/eta/chars", f"{idx}.png")
        if not os.path.isfile(fp):
            missing.append(fp)
            continue
        with open(fp, "rb") as f:
            digest = hashlib.md5(f.read()).hexdigest()
        by_hash[digest].append(f"{idx}.png")
    dups = [files for files in by_hash.values() if len(files) > 1]
    if missing:
        fail("Character portrait icons", f"missing={missing}")
    elif dups:
        info("Character portrait icons", f"duplicate MD5 detected (needs replacement): {dups}")
    else:
        ok("Character portrait icons", "19 unique portraits verified (0 missing, 0 duplicate MD5)")


# ---------------------------------------------------------------------------
# 11. 19-Character x All buildSpec equipment rule regression (Node VM)
# ---------------------------------------------------------------------------
def check_char_equip_rules():
    js_script = r'''
const fs = require("fs");
const vm = require("vm");
const store = {};
const ls = { getItem: k => store[k] || null, setItem: (k, v) => { store[k] = String(v); }, removeItem: k => { delete store[k]; } };
const dummyEl = () => ({ innerHTML: "", textContent: "", value: "", className: "", style: {}, dataset: {}, classList: { add(){}, remove(){}, toggle(){}, contains(){ return false; } }, addEventListener(){}, querySelector(){ return null; }, querySelectorAll(){ return []; }, closest(){ return null; }, setAttribute(){}, getAttribute(){ return null; }, appendChild(){} });
const sandbox = { console, Math, Number, String, Boolean, Array, Object, JSON, Date, RegExp, parseInt, parseFloat, isNaN, isFinite, localStorage: ls, sessionStorage: ls, location: { hostname: "localhost", protocol: "http:", href: "http://localhost:8090/" }, document: { getElementById: () => dummyEl(), querySelector: () => null, querySelectorAll: () => [], createElement: () => dummyEl(), body: dummyEl(), addEventListener(){} }, navigator: { userAgent: "node" }, setTimeout: () => 0, clearTimeout: () => {}, setInterval: () => 0, clearInterval: () => {}, TW_DATA: {} };
sandbox.window = sandbox; sandbox.globalThis = sandbox; vm.createContext(sandbox);
const load = p => vm.runInContext(fs.readFileSync(p, "utf8"), sandbox, { filename: p });
const items = JSON.parse(fs.readFileSync("data/items.json", "utf8"));
const abilities = JSON.parse(fs.readFileSync("data/abilities.json", "utf8"));
const options = JSON.parse(fs.readFileSync("data/options.json", "utf8"));
const dmgData = JSON.parse(fs.readFileSync("data/calc-damage.json", "utf8"));
const hitData = JSON.parse(fs.readFileSync("data/calc-hit.json", "utf8"));
sandbox.TW_FALLBACK_DATA = { items, abilities, options, calcDamage: dmgData, calcHit: hitData };
[
  "js/char-rules.js", "js/state.js", "js/calc-phase-b.js", "js/calc.js", "js/calc-damage.js",
  "js/my-build-engine.js", "js/my-build-recommend.js", "js/my-build-modals.js", "js/my-build.js"
].forEach(load);
sandbox.TWBuild.init({ items, abilities, options, damageData: dmgData, hitData });
sandbox.TWCalc.init({ items, hitData });

const R = sandbox.TWCharRules;
const byId = Object.fromEntries(items.map(it => [it.id, it]));
const errs = [];
const check = (cond, msg) => { if (!cond) errs.push(msg); };

// Explicit mandatory cases
const anaisMrWeapons = items.filter(it => it.slot === "무기" && !it.isSubWeapon && R.canEquipItem(it, "아나이스", "MR", { strictStyle: true, targetSlot: "무기" })).map(it => it.subType);
check(anaisMrWeapons.length > 0 && anaisMrWeapons.every(s => s === "핸드벨"), "아나이스 비호(MR) 무기 오매칭: " + JSON.stringify([...new Set(anaisMrWeapons)]));
const anaisMrArmors = R.getPreferredArmorsForStyle("아나이스", "MR");
check(JSON.stringify(anaisMrArmors) === JSON.stringify(["로브"]), "아나이스 비호(MR) 추천 갑옷: " + JSON.stringify(anaisMrArmors));
const anaisMrWrists = R.getPreferredWristsForStyle("아나이스", "MR");
check(!anaisMrWrists.some(w => ["리스트", "밴드", "방패"].includes(w)), "아나이스 비호(MR) 추천 손목 금지 포함: " + JSON.stringify(anaisMrWrists));
const anaisMrArts = items.filter(it => it.slot === "아티팩트" && R.canEquipItem(it, "아나이스", "MR", { strictStyle: true, targetSlot: "아티팩트" })).map(it => it.subType);
check(!anaisMrArts.some(s => ["마법공격", "물리 복합", "마법 베기", "찌르기", "베기"].includes(s)), "아나이스 비호(MR) 아티팩트 금지 포함: " + JSON.stringify([...new Set(anaisMrArts)]));

const anaisMatkW = items.filter(it => it.slot === "무기" && !it.isSubWeapon && R.canEquipItem(it, "아나이스", "MATK", { strictStyle: true, targetSlot: "무기" })).map(it => it.subType);
check(anaisMatkW.length > 0 && anaisMatkW.every(s => s === "셉터"), "아나이스 마공(MATK) 무기 오매칭: " + JSON.stringify([...new Set(anaisMatkW)]));
check(JSON.stringify(R.getPreferredArmorsForStyle("아나이스", "MATK")) === JSON.stringify(["로브"]), "아나이스 마공 추천 갑옷 != 로브");

const roaW = items.filter(it => it.slot === "무기" && !it.isSubWeapon && R.canEquipItem(it, "로아미니", "MATK", { strictStyle: true, targetSlot: "무기" })).map(it => it.subType);
check(roaW.length > 0 && roaW.every(s => s === "토템"), "로아미니 마공 무기 오매칭: " + JSON.stringify([...new Set(roaW)]));
check(JSON.stringify(R.getPreferredArmorsForStyle("로아미니", "MATK")) === JSON.stringify(["로브"]), "로아미니 추천 갑옷 != 로브");

check(R.getWeaponsForStyle("티치엘", "MR").join() === "로드" && R.getPreferredArmorsForStyle("티치엘", "MR").join() === "로브", "티치엘 백마법(MR) 불일치");
check(R.getWeaponsForStyle("벤야", "MR").join() === "해머" && R.getPreferredArmorsForStyle("벤야", "MR").join() === "메일,로브", "벤야 해머(MR) 불일치");
check(R.getWeaponsForStyle("이솔렛", "MR").join() === "마법검" && R.getWristsForStyle("이솔렛", "MR").join() === "마법검(sub)" && R.getPreferredArmorsForStyle("이솔렛", "MR").join() === "메일", "이솔렛 찬트(MR) 불일치");

// Full 19-char x all buildSpec sweep
const chars = Object.keys(R.CHAR_RULES);
check(chars.length === 19, "CHAR_RULES count != 19: " + chars.length);
let specCount = 0;
for (const job of chars) {
  const specs = R.getSpecsForJob(job);
  for (const sp of specs) {
    specCount++;
    const prof = sandbox.TWState.getActiveProfile();
    sandbox.TWState.updateProfile(prof.id, { job, buildSpec: sp.id, attackStyle: sp.calcType, calcType: sp.calcType });
    const ap = sandbox.TWState.getActiveProfile();
    const activeP = ap.build.presets[String(ap.build.activePreset || 1)];
    if (ap.attackStyle !== sp.calcType || ap.calcType !== sp.calcType || activeP.calcType !== sp.calcType) {
      errs.push(`sync mismatch ${job}/${sp.id}: attackStyle=${ap.attackStyle}, calcType=${ap.calcType}, preset=${activeP.calcType}`);
    }

    // Check TOP 3 recs on 무기/갑옷/손목/아티팩트 (empty slots)
    for (const sk of ["무기", "갑옷", "손목", "아티팩트"]) {
      activeP.slots[sk].itemId = "";
      const recs = sandbox.TWBuild.getRecommendedUpgradesForSlot(activeP, sk);
      for (const rc of recs) {
        if (rc.kind !== "item" || !rc.itemId) continue;
        const it = byId[rc.itemId];
        if (!R.isItemPreferredForStyle(it, job, sp.calcType, sk)) {
          errs.push(`my-build rec mismatch ${job}/${sp.id} [${sk}]: ${it.name} (${it.subType})`);
        }
      }
    }

    // Check support Aquilus set
    sandbox.TWBuild.applySupportAquilusSet();
    const pAfter = sandbox.TWState.getActiveProfile().build.presets[String(ap.build.activePreset || 1)];
    for (const sk of ["무기", "갑옷", "손목", "아티팩트"]) {
      const iid = pAfter.slots[sk].itemId;
      if (!iid) continue;
      const it = byId[iid];
      if (!R.isItemPreferredForStyle(it, job, sp.calcType, sk)) {
        errs.push(`support Aquilus mismatch ${job}/${sp.id} [${sk}]: ${it.name} (${it.subType})`);
      }
    }

    // Check calc.js applySetPreset for all 4 tiers
    for (const pk of ["aquilus", "abyss", "eclipse", "secris"]) {
      sandbox.TWCalc.applySetPreset(pk, true);
      const eq = sandbox.TWState.getActiveProfile().calc.equipped || {};
      for (const sk of ["무기", "갑옷", "손목", "아티팩트"]) {
        const iid = eq[sk];
        if (!iid) continue;
        const it = byId[iid];
        if (it && !R.isItemPreferredForStyle(it, job, sp.calcType, sk)) {
          errs.push(`calc preset(${pk}) mismatch ${job}/${sp.id} [${sk}]: ${it.name} (${it.subType})`);
        }
      }
    }
  }
}

// Wrong-style equipped mismatch detection test (아나이스 비호정령 + 셉터 장착)
const anaisProf = sandbox.TWState.getActiveProfile();
sandbox.TWState.updateProfile(anaisProf.id, { job: "아나이스", buildSpec: "anais_guard", attackStyle: "MR", calcType: "MR" });
const apAnais = sandbox.TWState.getActiveProfile().build.presets[String(sandbox.TWState.getActiveProfile().build.activePreset || 1)];
const scepter = items.find(it => it.subType === "셉터" && it.name.includes("[E] 眞-아퀼루스"));
apAnais.slots["무기"].itemId = scepter.id;
const mm = sandbox.TWBuild.getSlotStyleMismatch("무기", scepter, apAnais);
check(mm.mismatch && mm.isHard, "아나이스 비호(MR)+셉터 불일치 미감지");
const fixRecs = sandbox.TWBuild.getRecommendedUpgradesForSlot(apAnais, "무기").filter(r => r.kind === "item");
check(fixRecs.length > 0 && byId[fixRecs[0].itemId].subType === "핸드벨", "아나이스 비호(MR)+셉터 교정 1순위 != 핸드벨: " + (fixRecs[0] && byId[fixRecs[0].itemId].name));

if (errs.length > 0) {
  console.log("ERRORS:\n" + errs.slice(0, 15).join("\n"));
  process.exit(1);
}
console.log(`OK chars=${chars.length} specs=${specCount}`);
'''
    res = subprocess.run(["node", "-e", js_script], capture_output=True, text=True)
    if res.returncode != 0:
        fail("19-char equip rules", (res.stdout + res.stderr).strip()[:600])
    else:
        ok("19-char equip rules", res.stdout.strip())


def check_doping_modal_counts():
    issues = []
    hit_d = load_json("data/calc-hit.json")
    dex_cnt = len(hit_d.get("dexBuffs") or [])
    if dex_cnt < 15:
        issues.append(f"calc-hit.json dexBuffs={dex_cnt} < 15")

    buff_d = load_json("data/calc-buffs.json")
    exp_cnt = len((buff_d.get("exp") or {}).get("buffs") or [])
    rare_cnt = len((buff_d.get("rare") or {}).get("buffs") or [])
    if exp_cnt < 30:
        issues.append(f"calc-buffs.json exp.buffs={exp_cnt} < 30")
    if rare_cnt < 30:
        issues.append(f"calc-buffs.json rare.buffs={rare_cnt} < 30")

    build_source = "js/my-build-engine.js" if os.path.isfile("js/my-build-engine.js") else "js/my-build.js"
    with open(build_source, encoding="utf-8") as f:
        mb_txt = f.read()
    m = re.search(r"var BATTLE_BUFF_ITEMS\s*=\s*\[(.*?)\];", mb_txt, re.S)
    bb_cnt = len(re.findall(r'id:\s*"bb_', m.group(1))) if m else 0
    if bb_cnt < 10:
        issues.append(f"{build_source} BATTLE_BUFF_ITEMS={bb_cnt} < 10")

    pa_d = load_json("data/calc-phase-a.json")
    notices_joined = " ".join((pa_d.get("inherit") or {}).get("nonInheritableNotices") or [])
    if "改-세크리드" not in notices_joined or "에테리얼 튜브" not in notices_joined:
        issues.append("calc-phase-a.json missing 改-세크리드 / 에테리얼 튜브 nonInheritableNotices")

    if issues:
        fail("Doping modal & inherit notices", "; ".join(issues))
    else:
        ok("Doping modal & inherit notices", f"dexBuffs={dex_cnt}, battleBuffs={bb_cnt}, exp={exp_cnt}, rare={rare_cnt}, notices OK")


def check_monsters_db():
    issues = []
    mdb_path = "data/monsters.json"
    mjs_path = "data/monsters.data.js"
    if not os.path.isfile(mdb_path) or not os.path.isfile(mjs_path):
        fail("monsters.json DB", "Missing monsters.json or monsters.data.js")
        return
    if os.path.getmtime(mjs_path) < os.path.getmtime(mdb_path):
        issues.append("monsters.data.js older than monsters.json")
    mdb = load_json(mdb_path)
    groups = mdb.get("groups") or []
    mons = mdb.get("monsters") or []
    if len(groups) < 13:
        issues.append(f"groups={len(groups)} < 13")
    if len(mons) < 60:
        issues.append(f"monsters={len(mons)} < 60")
    gids = {g.get("id") for g in groups}
    qids = {q.get("id") for q in load_json("data/quests.json")}
    bids = {b.get("id") for b in load_json("data/guide-data.json").get("bosses", [])}
    dids = {b.get("id") for b in load_json("data/calc-damage.json").get("bosses", [])}
    aids = {t.get("id") for t in load_json("data/advisor-targets.json").get("targets", [])}
    hids = {g.get("id") for g in load_json("data/calc-hit.json").get("huntingGrounds", [])}
    oids = {g.get("id") for g in load_json("data/calc-phase-b.json").get("onekill", {}).get("grounds", [])}
    seen = set()
    for m in mons:
        mid = m.get("id")
        if m.get("entityType") not in ("boss", "mob") or m.get("difficulty") not in (None, "일반", "어려움", "지옥", "퀘스트", "필드보스"):
            issues.append(f"{mid} invalid type or difficulty")
        if set(m.get("hazardTags", [])) - {"reflect", "instakill", "puzzle", "prep", "spec_wall"}:
            issues.append(f"{mid} invalid hazard")
        if mid in seen:
            issues.append(f"dup monster id {mid}")
        seen.add(mid)
        if m.get("groupId") not in gids:
            issues.append(f"{mid} bad groupId")
        if m.get("calcDamageBossId") and m["calcDamageBossId"] not in dids:
            issues.append(f"{mid} bad calcDamageBossId")
        if m.get("advisorTargetId") and m["advisorTargetId"] not in aids:
            issues.append(f"{mid} bad advisorTargetId")
        if m.get("onekillGroundId") and m["onekillGroundId"] not in oids:
            issues.append(f"{mid} bad onekillGroundId")
        if m.get("hitGroundId") and m["hitGroundId"] not in hids:
            issues.append(f"{mid} bad hitGroundId")
        if m.get("bossGuideId") and m["bossGuideId"] not in bids:
            issues.append(f"{mid} bad bossGuideId")
        if m.get("questId") and m["questId"] not in qids:
            issues.append(f"{mid} bad questId")
        for rq in (m.get("entryReqs") or {}).get("reqQuests") or []:
            if rq not in qids:
                issues.append(f"{mid} bad reqQuest {rq}")
    with open(mdb_path, encoding="utf-8") as f:
        if "로카로스" in f.read():
            issues.append("로카로스 found in monsters.json")
    if issues:
        fail("monsters.json DB", "; ".join(issues[:12]))
    else:
        ok("monsters.json DB", f"{len(groups)} groups, {len(mons)} monsters, 0 broken refs, 0 로카로스")


def main():
    check_json_and_sync()
    check_quests_dag()
    check_cutline_ssot()
    check_guide_data()
    check_cross_refs()
    check_forbidden_terms()
    check_items()
    check_js_syntax()
    check_code_guards()
    check_field_boss_timer()
    check_char_icons()
    check_char_equip_rules()
    check_doping_modal_counts()
    check_monsters_db()
    print(f"\nSUMMARY: {len(PASSES)} PASS, {len(FAILS)} FAIL, {len(INFOS)} INFO")
    sys.exit(1 if FAILS else 0)


if __name__ == "__main__":
    main()
