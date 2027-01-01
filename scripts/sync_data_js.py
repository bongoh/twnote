#!/usr/bin/env python3
"""Validate Phase 1 & Phase 2 JSON datasets and regenerate file:// fallback JS files."""

import json
import sys
from pathlib import Path

ROOT_DIR = Path(__file__).resolve().parent.parent
DATA_DIR = ROOT_DIR / "data"


def load_json_array(path: Path) -> list:
    if not path.exists():
        raise FileNotFoundError(f"Missing {path}")
    data = json.loads(path.read_text(encoding="utf-8"))
    if not isinstance(data, list):
        raise ValueError(f"{path.name} must be a JSON array")
    return data


def load_json_object(path: Path) -> dict:
    if not path.exists():
        raise FileNotFoundError(f"Missing {path}")
    data = json.loads(path.read_text(encoding="utf-8"))
    if not isinstance(data, dict):
        raise ValueError(f"{path.name} must be a JSON object")
    return data


def check_unique_ids(records: list, label: str) -> set:
    ids = set()
    dups = []
    for rec in records:
        rid = rec.get("id")
        if not rid:
            raise ValueError(f"{label} record missing 'id': {rec}")
        if rid in ids:
            dups.append(rid)
        ids.add(rid)
    if dups:
        raise ValueError(f"Duplicate IDs in {label}: {dups}")
    return ids


def main() -> int:
    try:
        quests = load_json_array(DATA_DIR / "quests.json")
        quest_ids = check_unique_ids(quests, "quests.json")

        broken_reqs = [
            (q["id"], r)
            for q in quests
            for r in (q.get("requires") or [])
            if r not in quest_ids
        ]
        if broken_reqs:
            raise ValueError(f"Broken quest requires: {broken_reqs}")

        items = load_json_array(DATA_DIR / "items.json")
        item_ids = check_unique_ids(items, "items.json")
        abilities = load_json_array(DATA_DIR / "abilities.json")
        check_unique_ids(abilities, "abilities.json")
        options = load_json_array(DATA_DIR / "options.json")
        check_unique_ids(options, "options.json")

        # Cross-reference checks: quests.rewardItemIds -> items.id, items.sourceQuestIds -> quests.id
        missing_rewards = [
            (q["id"], rid)
            for q in quests
            for rid in (q.get("rewardItemIds") or [])
            if rid not in item_ids
        ]
        if missing_rewards:
            raise ValueError(f"Quests reference missing items: {missing_rewards}")

        missing_sources = [
            (it["id"], qid)
            for it in items
            for qid in (it.get("sourceQuestIds") or [])
            if qid not in quest_ids
        ]
        if missing_sources:
            raise ValueError(f"Items reference missing quests: {missing_sources}")

        # Validate calc-hit.json
        calc_hit = load_json_object(DATA_DIR / "calc-hit.json")
        for list_key in ("titles", "dexBuffs", "huntingGrounds", "bossCutlines"):
            arr = calc_hit.get(list_key)
            if not isinstance(arr, list):
                raise ValueError(f"calc-hit.json '{list_key}' must be an array")
            check_unique_ids(arr, f"calc-hit.json.{list_key}")

        for hg in calc_hit["huntingGrounds"]:
            min_acc = hg.get("minAcc")
            max_acc = hg.get("maxAcc")
            if not isinstance(min_acc, (int, float)) or not isinstance(max_acc, (int, float)):
                raise ValueError(f"Invalid minAcc/maxAcc in huntingGround '{hg.get('id')}'")
            if min_acc > max_acc:
                raise ValueError(f"minAcc > maxAcc in huntingGround '{hg.get('id')}': {min_acc} > {max_acc}")
            qid = hg.get("questId")
            if qid and qid not in quest_ids:
                raise ValueError(f"huntingGround '{hg.get('id')}' references missing quest '{qid}'")

        for bc in calc_hit["bossCutlines"]:
            qid = bc.get("questId")
            if qid and qid not in quest_ids:
                raise ValueError(f"bossCutline '{bc.get('id')}' references missing quest '{qid}'")

        # Validate calc-buffs.json
        calc_buffs = load_json_object(DATA_DIR / "calc-buffs.json")
        valid_sections = {"mult", "offline_tick", "online_only"}
        valid_kinds = {"mult", "add"}
        for mode_key in ("exp", "rare"):
            mode_obj = calc_buffs.get(mode_key)
            if not isinstance(mode_obj, dict):
                raise ValueError(f"calc-buffs.json '{mode_key}' must be an object")
            buff_list = mode_obj.get("buffs")
            if not isinstance(buff_list, list):
                raise ValueError(f"calc-buffs.json.{mode_key}.buffs must be an array")
            check_unique_ids(buff_list, f"calc-buffs.json.{mode_key}.buffs")
            for b in buff_list:
                if b.get("section") not in valid_sections:
                    raise ValueError(f"Invalid section '{b.get('section')}' in {mode_key}.{b.get('id')}")
                if b.get("kind") not in valid_kinds:
                    raise ValueError(f"Invalid kind '{b.get('kind')}' in {mode_key}.{b.get('id')}")
                if not isinstance(b.get("rate"), (int, float)):
                    raise ValueError(f"Invalid rate '{b.get('rate')}' in {mode_key}.{b.get('id')}")
        exp_presets = calc_buffs["exp"].get("basePresets")
        if not isinstance(exp_presets, list):
            raise ValueError("calc-buffs.json.exp.basePresets must be an array")
        check_unique_ids(exp_presets, "calc-buffs.json.exp.basePresets")

        # Validate calc-phase-a.json
        calc_phase_a = load_json_object(DATA_DIR / "calc-phase-a.json")
        # inherit
        inh = calc_phase_a.get("inherit")
        if not isinstance(inh, dict):
            raise ValueError("calc-phase-a.json 'inherit' must be an object")
        check_unique_ids(inh.get("grades", []), "calc-phase-a.json.inherit.grades")
        # eta
        eta = calc_phase_a.get("eta")
        if not isinstance(eta, dict):
            raise ValueError("calc-phase-a.json 'eta' must be an object")
        check_unique_ids(eta.get("materials", []), "calc-phase-a.json.eta.materials")
        check_unique_ids(eta.get("sources", []), "calc-phase-a.json.eta.sources")
        covered = set()
        for tier in eta.get("tiers", []):
            t_from, t_to = tier.get("from"), tier.get("to")
            if not isinstance(t_from, int) or not isinstance(t_to, int) or t_from > t_to:
                raise ValueError(f"Invalid eta tier range: {tier}")
            for lv in range(t_from, t_to + 1):
                if lv in covered:
                    raise ValueError(f"Overlapping eta tier at Lv {lv}")
                covered.add(lv)
        expected_lvs = set(range(eta.get("minLv", 1), eta.get("maxLv", 100)))
        if covered != expected_lvs:
            missing = sorted(expected_lvs - covered)
            extra = sorted(covered - expected_lvs)
            raise ValueError(f"Eta tiers must cover Lv 1..99 contiguously (missing={missing}, extra={extra})")
        # weapon
        wpn = calc_phase_a.get("weapon")
        if not isinstance(wpn, dict):
            raise ValueError("calc-phase-a.json 'weapon' must be an object")
        check_unique_ids(wpn.get("groups", []), "calc-phase-a.json.weapon.groups")
        grade_meta = wpn.get("gradeMeta", [])
        if sum(g.get("prob", 0) for g in grade_meta) != 100:
            raise ValueError("calc-phase-a.json weapon.gradeMeta probs must sum to 100")
        grade_keys = [g["key"] for g in grade_meta]
        banded = wpn.get("bandedLevels", {})
        for lv_str in ("12", "13", "14", "15"):
            lv_map = banded.get(lv_str)
            if not isinstance(lv_map, dict):
                raise ValueError(f"weapon.bandedLevels missing level {lv_str}")
            for gk in grade_keys:
                rng = lv_map.get(gk)
                if not (isinstance(rng, list) and len(rng) == 2 and all(isinstance(x, (int, float)) for x in rng) and rng[0] <= rng[1]):
                    raise ValueError(f"Invalid range for weapon.bandedLevels[{lv_str}][{gk}]: {rng}")

        # Validate calc-phase-b.json
        calc_phase_b = load_json_object(DATA_DIR / "calc-phase-b.json")
        # onekill
        ok = calc_phase_b.get("onekill")
        if not isinstance(ok, dict):
            raise ValueError("calc-phase-b.json 'onekill' must be an object")
        check_unique_ids(ok.get("grounds", []), "calc-phase-b.json.onekill.grounds")
        check_unique_ids(ok.get("extras", []), "calc-phase-b.json.onekill.extras")
        ok_covered = set()
        for tier in ok.get("etaDamageTiers", []):
            t_from, t_to = tier.get("from"), tier.get("to")
            if not isinstance(t_from, int) or not isinstance(t_to, int) or t_from > t_to:
                raise ValueError(f"Invalid onekill etaDamageTier: {tier}")
            for lv in range(t_from, t_to + 1):
                if lv in ok_covered:
                    raise ValueError(f"Overlapping onekill etaDamageTier at Lv {lv}")
                ok_covered.add(lv)
        if ok_covered != set(range(1, 101)):
            raise ValueError("onekill.etaDamageTiers must cover Lv 1..100 contiguously")
        # equipment
        eq = calc_phase_b.get("equipment")
        if not isinstance(eq, dict):
            raise ValueError("calc-phase-b.json 'equipment' must be an object")
        if len(eq.get("tiers", [])) != 5:
            raise ValueError("calc-phase-b.json equipment.tiers must have length 5")
        eq_parts = eq.get("parts", [])
        if len(eq_parts) != 8:
            raise ValueError("calc-phase-b.json equipment.parts must have length 8")
        eq_recipes = eq.get("recipes", {})
        for rk in list(eq_parts) + ["손목__isolet"]:
            steps = eq_recipes.get(rk)
            if not (isinstance(steps, list) and len(steps) == 4):
                raise ValueError(f"equipment.recipes['{rk}'] must have 4 upgrade steps")
            for st in steps:
                mats = st.get("materials", [])
                if not mats:
                    raise ValueError(f"Empty materials in equipment.recipes['{rk}']: {st}")
                for mat in mats:
                    if not mat.get("name") or not isinstance(mat.get("count"), int) or mat["count"] <= 0:
                        raise ValueError(f"Invalid material in equipment.recipes['{rk}']: {mat}")
        # encrypt
        enc = calc_phase_b.get("encrypt")
        if not isinstance(enc, dict):
            raise ValueError("calc-phase-b.json 'encrypt' must be an object")
        vianu = enc.get("kinds", {}).get("vianu", {})
        eta_enc = enc.get("kinds", {}).get("eta", {})
        if not (isinstance(vianu.get("baseProbPct"), (int, float)) and vianu["baseProbPct"] > 0 and isinstance(vianu.get("minProbPct"), (int, float)) and vianu["minProbPct"] > 0):
            raise ValueError("encrypt.kinds.vianu requires positive baseProbPct and minProbPct")
        if not (isinstance(eta_enc.get("fixedProbPct"), (int, float)) and eta_enc["fixedProbPct"] > 0):
            raise ValueError("encrypt.kinds.eta requires positive fixedProbPct")

        # Validate calc-damage.json
        calc_damage = load_json_object(DATA_DIR / "calc-damage.json")
        if len(calc_damage.get("calcTypes", [])) != 6:
            raise ValueError("calc-damage.json calcTypes must have length 6")
        if len(calc_damage.get("slots", [])) != 10:
            raise ValueError("calc-damage.json slots must have length 10")
        dmg_chars = calc_damage.get("characters", [])
        if len(dmg_chars) < 19:
            raise ValueError("calc-damage.json characters must have at least 19 entries")
        check_unique_ids(dmg_chars, "calc-damage.json.characters")
        dmg_passives = calc_damage.get("passives", [])
        if len(dmg_passives) != 8:
            raise ValueError("calc-damage.json passives must have length 8")
        check_unique_ids(dmg_passives, "calc-damage.json.passives")
        dmg_party = calc_damage.get("partySynergies", [])
        if len(dmg_party) != 7:
            raise ValueError("calc-damage.json partySynergies must have length 7")
        check_unique_ids(dmg_party, "calc-damage.json.partySynergies")
        dmg_bosses = calc_damage.get("bosses", [])
        if len(dmg_bosses) < 7:
            raise ValueError("calc-damage.json bosses must have at least 7 entries")
        check_unique_ids(dmg_bosses, "calc-damage.json.bosses")
        for boss in dmg_bosses:
            if boss.get("defCoeff", -1) < 0 or boss.get("pierceCut", -1) < boss.get("defCoeff", 0):
                raise ValueError(f"Invalid boss defCoeff/pierceCut in {boss}")

        # Validate info-skills.json
        info_skills = load_json_array(DATA_DIR / "info-skills.json")
        # Validate info-mastery.json (19 chars)
        info_mastery = load_json_object(DATA_DIR / "info-mastery.json")
        if not isinstance(info_mastery.get("characters"), list) or len(info_mastery["characters"]) != 19:
            raise ValueError("info-mastery.json must contain exactly 19 characters")
        if len(info_skills) < 1:
            raise ValueError("info-skills.json must contain at least 1 character")
        seen_chars = set()
        for ch in info_skills:
            cid = ch.get("charId")
            cname = ch.get("charName")
            if not cid or not cname or not isinstance(ch.get("skills"), list):
                raise ValueError(f"Invalid info-skills.json character entry: {cid}")
            if cid in seen_chars:
                raise ValueError(f"Duplicate charId in info-skills.json: {cid}")
            seen_chars.add(cid)

        # Validate info-pages.json
        info_pages = load_json_object(DATA_DIR / "info-pages.json")
        req_info_keys = (
            "weekly_seed_limit",
            "battle_buff_limit",
            "exp_buff",
            "rare_buff",
            "eta_info",
            "soul_link",
            "crown",
        )
        for rk in req_info_keys:
            if rk not in info_pages or not isinstance(info_pages[rk], dict):
                raise ValueError(f"info-pages.json missing required page object: '{rk}'")

        # Validate sim-data.json
        sim_data = load_json_object(DATA_DIR / "sim-data.json")
        for sk in ("encrypt", "enhance", "core", "relic", "sienaAura", "sienaAmp", "eiraHammer", "restat", "cumulativeRates"):
            if sk not in sim_data or not isinstance(sim_data[sk], dict):
                raise ValueError(f"sim-data.json missing required section: '{sk}'")

        # Validate guide-data.json + questId cross-references
        guide_data = load_json_object(DATA_DIR / "guide-data.json")
        if "specup" not in guide_data or "bosses" not in guide_data:
            raise ValueError("guide-data.json requires 'specup' and 'bosses'")
        for rname in ("burning", "noburning"):
            for step in guide_data["specup"].get("routes", {}).get(rname, []):
                qid = step.get("questId")
                if qid and qid not in quest_ids:
                    raise ValueError(f"guide-data.json specup.{rname}.{step.get('id')} references missing quest '{qid}'")
        for boss in guide_data.get("bosses", []):
            qid = boss.get("questId")
            if qid and qid not in quest_ids:
                raise ValueError(f"guide-data.json boss '{boss.get('id')}' references missing quest '{qid}'")

        # Validate calc-inner.json + questId cross-references
        calc_inner = load_json_object(DATA_DIR / "calc-inner.json")
        inner_catalog = calc_inner.get("catalog")
        if not isinstance(inner_catalog, list) or len(inner_catalog) == 0:
            raise ValueError("calc-inner.json 'catalog' must be a non-empty array")
        check_unique_ids(inner_catalog, "calc-inner.json.catalog")
        for cat in inner_catalog:
            qid = cat.get("questId")
            if qid and qid not in quest_ids:
                raise ValueError(f"calc-inner.json catalog '{cat.get('id')}' references missing quest '{qid}'")

        # Helper for strict self-hosted asset path guard (zero external CDN URLs)
        import re as _re
        def assert_local_asset(val: str, ctx: str) -> None:
            if not val:
                return
            s = str(val).strip()
            if s.lower().startswith(("http://", "https://", "javascript:", "//")) or ".." in s:
                raise ValueError(f"Disallowed non-local asset path in {ctx}: {s}")

        def assert_iso_date(val: str, ctx: str) -> None:
            if not _re.match(r"^\d{4}-\d{2}-\d{2}$", str(val or "")):
                raise ValueError(f"Invalid ISO date in {ctx}: {val}")

        # Validate cosmetics.json
        cosmetics = load_json_object(DATA_DIR / "cosmetics.json")
        for tab_key in ("avatar", "ext_weapon", "hair", "ext_costume"):
            arr = cosmetics.get(tab_key)
            if not isinstance(arr, list):
                raise ValueError(f"cosmetics.json '{tab_key}' must be an array")
            if arr:
                check_unique_ids(arr, f"cosmetics.json.{tab_key}")
            for rec in arr:
                assert_local_asset(rec.get("icon", ""), f"cosmetics.{tab_key}.{rec.get('id')}.icon")

        # Validate events-updates.json
        events_updates = load_json_object(DATA_DIR / "events-updates.json")
        ev_list = events_updates.get("events")
        upd_list = events_updates.get("updates")
        if not isinstance(ev_list, list) or not isinstance(upd_list, list):
            raise ValueError("events-updates.json requires 'events' and 'updates' arrays")
        if ev_list:
            check_unique_ids(ev_list, "events-updates.json.events")
        if upd_list:
            check_unique_ids(upd_list, "events-updates.json.updates")
        for ev in ev_list:
            assert_iso_date(ev.get("startDate", ""), f"events.{ev.get('id')}.startDate")
            assert_iso_date(ev.get("endDate", ""), f"events.{ev.get('id')}.endDate")
            assert_local_asset(ev.get("banner", ""), f"events.{ev.get('id')}.banner")
        for upd in upd_list:
            assert_iso_date(upd.get("date", ""), f"updates.{upd.get('id')}.date")

        # Validate avatar-sim-manifest.json
        avatar_sim_manifest = load_json_object(DATA_DIR / "avatar-sim-manifest.json")
        for sec in ("characters", "slots", "motions"):
            arr = avatar_sim_manifest.get(sec)
            if not isinstance(arr, list) or not arr:
                raise ValueError(f"avatar-sim-manifest.json '{sec}' must be a non-empty array")
        check_unique_ids(avatar_sim_manifest["characters"], "avatar-sim-manifest.characters")
        for ch in avatar_sim_manifest["characters"]:
            assert_local_asset(ch.get("portrait", ""), f"avatarSim.{ch.get('id')}.portrait")
            assert_local_asset(ch.get("baseSprite", ""), f"avatarSim.{ch.get('id')}.baseSprite")
        slot_keys = [s.get("key") for s in avatar_sim_manifest["slots"]]
        if len(slot_keys) != len(set(slot_keys)):
            raise ValueError("Duplicate slot keys in avatar-sim-manifest.slots")
        for sl in avatar_sim_manifest["slots"]:
            assert_local_asset(sl.get("icon", ""), f"avatarSim.slot.{sl.get('key')}.icon")
        motion_keys = [m.get("key") for m in avatar_sim_manifest["motions"]]
        if len(motion_keys) != len(set(motion_keys)):
            raise ValueError("Duplicate motion keys in avatar-sim-manifest.motions")

        # Validate moncard-guide.json + strict local image existence check
        moncard_guide = load_json_object(DATA_DIR / "moncard-guide.json")
        check_unique_ids(moncard_guide.get("elements") or [], "moncard-guide.elements")
        check_unique_ids(moncard_guide.get("stages") or [], "moncard-guide.stages")
        all_mc_steps = []
        all_mc_recipes = []
        for st in moncard_guide.get("stages") or []:
            for sp in st.get("steps") or []:
                all_mc_steps.append(sp)
                for im in sp.get("images") or []:
                    src = im.get("src", "")
                    assert_local_asset(src, f"moncard.{sp.get('id')}.image")
                    if src and not (ROOT_DIR / "assets" / "images" / src).exists():
                        raise ValueError(f"Missing moncard image file: assets/images/{src}")
                for rec in sp.get("recipes") or []:
                    all_mc_recipes.append(rec)
            for pf in st.get("proofGallery") or []:
                src = pf.get("src", "")
                assert_local_asset(src, f"moncard.{st.get('id')}.proof")
                if src and not (ROOT_DIR / "assets" / "images" / src).exists():
                    raise ValueError(f"Missing moncard proof file: assets/images/{src}")
        check_unique_ids(all_mc_steps, "moncard-guide.steps")
        check_unique_ids(all_mc_recipes, "moncard-guide.recipes")
        # Validate 19-character guides, buildModes, skillCatalog cross-references
        mc_el_ids = {e["id"] for e in (moncard_guide.get("elements") or [])}
        mc_skills = moncard_guide.get("skillCatalog") or []
        mc_skill_ids = check_unique_ids(mc_skills, "moncard-guide.skillCatalog")
        mc_modes = moncard_guide.get("buildModes") or []
        mc_mode_ids = check_unique_ids(mc_modes, "moncard-guide.buildModes")
        for bm in mc_modes:
            for sk in (bm.get("jellySkills") or []) + (bm.get("lumSkills") or []):
                if not str(sk).startswith("$") and sk not in mc_skill_ids:
                    raise ValueError(f"moncard buildMode '{bm['id']}' references unknown skill '{sk}'")
        mc_chars = moncard_guide.get("characterGuides") or []
        if len(mc_chars) != 19:
            raise ValueError(f"moncard-guide.characterGuides must have 19 chars, got {len(mc_chars)}")
        mc_jobs = [c.get("job") for c in mc_chars]
        if len(mc_jobs) != len(set(mc_jobs)):
            raise ValueError("Duplicate job names in moncard-guide.characterGuides")
        for cg in mc_chars:
            if cg.get("recommendedElement") not in mc_el_ids:
                raise ValueError(f"moncard char '{cg.get('job')}' bad recommendedElement: {cg.get('recommendedElement')}")
            for ae in cg.get("altElements") or []:
                if ae not in mc_el_ids:
                    raise ValueError(f"moncard char '{cg.get('job')}' bad altElement: {ae}")
            if cg.get("recommendedMode") not in mc_mode_ids:
                raise ValueError(f"moncard char '{cg.get('job')}' bad recommendedMode: {cg.get('recommendedMode')}")
            bs = cg.get("bossSwap") or {}
            for s_ref in (bs.get("jelly1"), bs.get("lum4"), cg.get("supportLum4")):
                if s_ref not in mc_skill_ids:
                    raise ValueError(f"moncard char '{cg.get('job')}' references unknown skill '{s_ref}'")

        # Validate guide-data.json (fastRoute, 18+ bosses, eclipseCraft + local WebP existence)
        guide_data = load_json_object(DATA_DIR / "guide-data.json")
        for req_key in ("specup", "fastRoute", "bosses", "eclipseCraft"):
            if req_key not in guide_data:
                raise ValueError(f"guide-data.json missing '{req_key}'")
        if not isinstance(guide_data["bosses"], list) or len(guide_data["bosses"]) < 18:
            raise ValueError(f"guide-data.json 'bosses' must have >=18 items, got {len(guide_data.get('bosses') or [])}")
        check_unique_ids(guide_data["bosses"], "guide-data.json.bosses")

        def verify_guide_images(img_list, ctx: str) -> None:
            for im in (img_list or []):
                src = im.get("src", "")
                assert_local_asset(src, ctx)
                if not (src.startswith("guides/") or src.startswith("newbie/")) or not src.endswith(".webp"):
                    raise ValueError(f"Guide image must be local guides/*.webp or newbie/*.webp in {ctx}: {src}")
                if not (ROOT_DIR / "assets" / "images" / src).exists():
                    raise ValueError(f"Missing guide image file: assets/images/{src} ({ctx})")

        fr = guide_data["fastRoute"]
        check_unique_ids(fr.get("milestones") or [], "guide-data.fastRoute.milestones")
        verify_guide_images((fr.get("acc2150Checklist") or {}).get("images"), "guide-data.fastRoute.acc2150Checklist")
        verify_guide_images((fr.get("eclipseIntroPrep") or {}).get("images"), "guide-data.fastRoute.eclipseIntroPrep")
        verify_guide_images((fr.get("luminaPriority") or {}).get("images"), "guide-data.fastRoute.luminaPriority")
        verify_guide_images((fr.get("dailyEtaLoop") or {}).get("images"), "guide-data.fastRoute.dailyEtaLoop")

        for gb in guide_data["bosses"]:
            qid = gb.get("questId")
            if qid and qid not in quest_ids:
                raise ValueError(f"guide-data boss '{gb.get('id')}' references missing quest '{qid}'")
            verify_guide_images(gb.get("images"), f"guide-data.bosses.{gb.get('id')}")

        ec = guide_data["eclipseCraft"]
        verify_guide_images(ec.get("images"), "guide-data.eclipseCraft")
        verify_guide_images((ec.get("gatheringBrewingFull") or {}).get("images"), "guide-data.eclipseCraft.gatheringBrewingFull")
        verify_guide_images((ec.get("aquilusPitaGuide") or {}).get("images"), "guide-data.eclipseCraft.aquilusPitaGuide")

        # Validate newbie-guide.json
        newbie_guide = load_json_object(DATA_DIR / "newbie-guide.json")
        nb_chars = newbie_guide.get("charLevelingTable") or []
        if len(nb_chars) != 19:
            raise ValueError(f"newbie-guide.json charLevelingTable must have 19 chars, got {len(nb_chars)}")
        if len({c.get("job") for c in nb_chars}) != 19:
            raise ValueError("Duplicate jobs in newbie-guide.json charLevelingTable")
        check_unique_ids(newbie_guide.get("levelingSteps") or [], "newbie-guide.levelingSteps")
        check_unique_ids(newbie_guide.get("maxLevelSteps") or [], "newbie-guide.maxLevelSteps")
        check_unique_ids(newbie_guide.get("refinementChecklist") or [], "newbie-guide.refinementChecklist")
        check_unique_ids(newbie_guide.get("moneyMakers") or [], "newbie-guide.moneyMakers")
        for st in (newbie_guide.get("levelingSteps") or []):
            verify_guide_images(st.get("images"), f"newbie.leveling.{st.get('id')}")
        for st in (newbie_guide.get("maxLevelSteps") or []):
            verify_guide_images(st.get("images"), f"newbie.maxLevel.{st.get('id')}")
        for mm in (newbie_guide.get("moneyMakers") or []):
            verify_guide_images(mm.get("images"), f"newbie.money.{mm.get('id')}")

        # Validate market-data.json
        market_data = load_json_object(DATA_DIR / "market-data.json")
        mk_items = market_data.get("items") or []
        mk_item_ids = check_unique_ids(mk_items, "market-data.json.items")
        mk_recipes = market_data.get("craftRecipes") or []
        if not isinstance(mk_recipes, list) or len(mk_recipes) == 0:
            raise ValueError("market-data.json craftRecipes must be a non-empty array")
        check_unique_ids(mk_recipes, "market-data.json.craftRecipes")
        for rcp in mk_recipes:
            for mat in (rcp.get("materials") or []):
                if mat.get("itemId") not in mk_item_ids:
                    raise ValueError(f"Recipe '{rcp.get('id')}' references missing market item '{mat.get('itemId')}'")

        # Validate glossary-drops.json
        glossary_drops = load_json_object(DATA_DIR / "glossary-drops.json")
        gl_list = glossary_drops.get("glossary") or []
        dr_list = glossary_drops.get("dropSources") or []
        check_unique_ids(gl_list, "glossary-drops.json.glossary")
        check_unique_ids(dr_list, "glossary-drops.json.dropSources")

        # Validate eta-hub.json
        eta_hub = load_json_object(DATA_DIR / "eta-hub.json")
        eta_chars = eta_hub.get("characters") or []
        if len(eta_chars) != 19:
            raise ValueError(f"eta-hub.json characters must have length 19 (got {len(eta_chars)})")
        eta_servers = eta_hub.get("servers") or []
        eta_dates = eta_hub.get("dates") or []
        if not eta_servers or not eta_dates:
            raise ValueError("eta-hub.json requires non-empty servers and dates")
        for req_key in ("population", "movements", "breakthroughs", "rankings", "totals", "lapisDaily"):
            if not isinstance(eta_hub.get(req_key), dict):
                raise ValueError(f"eta-hub.json missing dict key '{req_key}'")
        for ch in eta_chars:
            ic = ch.get("icon") or ""
            if ic and not (ROOT_DIR / "assets" / "images" / ic).exists():
                raise ValueError(f"eta-hub.json character icon missing: assets/images/{ic}")

        # Validate calc-farming.json
        calc_farming = load_json_object(DATA_DIR / "calc-farming.json")
        for fk in ("abandonRoad", "elsoCaps", "coinSquad"):
            if fk not in calc_farming:
                raise ValueError(f"calc-farming.json missing '{fk}'")

        # Validate advisor-targets.json
        advisor_targets = load_json_object(DATA_DIR / "advisor-targets.json")
        adv_list = advisor_targets.get("targets") or []
        if len(adv_list) < 20:
            raise ValueError(f"advisor-targets.json targets must have >=20 bosses, got {len(adv_list)}")
        check_unique_ids(adv_list, "advisor-targets.json.targets")

        # Validate quest-episodes.json (Option 1)
        quest_episodes = load_json_object(DATA_DIR / "quest-episodes.json")
        ep_groups = quest_episodes.get("groups") or []
        ep_entries = quest_episodes.get("entries") or []
        ep_group_ids = check_unique_ids(ep_groups, "quest-episodes.json.groups")
        check_unique_ids(ep_entries, "quest-episodes.json.entries")
        for ep in ep_entries:
            if ep.get("group") not in ep_group_ids:
                raise ValueError(f"quest-episodes.json entry '{ep.get('id')}' has unknown group '{ep.get('group')}'")
            lq = ep.get("linkedQuestId") or ""
            if lq and lq not in quest_ids:
                raise ValueError(f"quest-episodes.json entry '{ep.get('id')}' references missing quest '{lq}'")

        # Validate char-compare.json (19-character comparison)
        char_compare = load_json_object(DATA_DIR / "char-compare.json")
        cc_chars = char_compare.get("characters") or []
        if len(cc_chars) != 19:
            raise ValueError(f"char-compare.json must have 19 characters, got {len(cc_chars)}")
        skill_char_ids = {s.get("charId") for s in info_skills}
        for cc in cc_chars:
            ic = cc.get("icon") or ""
            if not (ROOT_DIR / "assets" / "images" / ic).exists():
                raise ValueError(f"char-compare.json missing icon: assets/images/{ic}")
            if cc.get("skillCharId") not in skill_char_ids:
                raise ValueError(f"char-compare.json unknown skillCharId: {cc.get('skillCharId')}")
            for ax in ("farm", "boss", "synergy", "budget", "ease"):
                v = (cc.get("scores") or {}).get(ax)
                if not isinstance(v, int) or v < 1 or v > 5:
                    raise ValueError(f"char-compare.json invalid score {cc.get('name')}.{ax}={v}")

        # Validate field-boss-timer.json
        field_boss_timer = load_json_object(DATA_DIR / "field-boss-timer.json")
        fbt_bosses = field_boss_timer.get("bosses") or []
        if not isinstance(fbt_bosses, list) or len(fbt_bosses) == 0:
            raise ValueError("field-boss-timer.json 'bosses' must be a non-empty array")
        check_unique_ids(fbt_bosses, "field-boss-timer.json.bosses")
        hhmm_re = _re.compile(r"^([01]\d|2[0-3]):[0-5]\d$")
        for fb in fbt_bosses:
            times = fb.get("times") or []
            if not times or not all(hhmm_re.match(str(t)) for t in times):
                raise ValueError(f"Invalid times in field-boss-timer.json boss '{fb.get('id')}': {times}")
            fq = fb.get("questId") or ""
            if fq and fq not in quest_ids:
                raise ValueError(f"field-boss-timer.json boss '{fb.get('id')}' references missing quest '{fq}'")
        fbt_bdays = field_boss_timer.get("birthdays") or []
        if len(fbt_bdays) != 19:
            raise ValueError(f"field-boss-timer.json must have 19 birthdays, got {len(fbt_bdays)}")
        mmdd_re = _re.compile(r"^(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$")
        for bd in fbt_bdays:
            if not mmdd_re.match(str(bd.get("date") or "")):
                raise ValueError(f"Invalid birthday date for {bd.get('charName')}: {bd.get('date')}")

        # Validate monsters.json
        monsters_db = load_json_object(DATA_DIR / "monsters.json")
        mon_groups = monsters_db.get("groups") or []
        mon_list = monsters_db.get("monsters") or []
        if not isinstance(mon_groups, list) or len(mon_groups) < 13:
            raise ValueError(f"monsters.json must have >=13 groups, got {len(mon_groups)}")
        if not isinstance(mon_list, list) or len(mon_list) < 60:
            raise ValueError(f"monsters.json must have >=60 monsters, got {len(mon_list)}")
        mon_group_ids = check_unique_ids(mon_groups, "monsters.json.groups")
        check_unique_ids(mon_list, "monsters.json.monsters")
        guide_boss_ids = {b["id"] for b in guide_data["bosses"]}
        dmg_boss_ids = {b["id"] for b in dmg_bosses}
        adv_target_ids = {t["id"] for t in advisor_targets["targets"]}
        hit_ground_ids = {g["id"] for g in calc_hit["huntingGrounds"]}
        ok_ground_ids = {g["id"] for g in ok["grounds"]}
        for m in mon_list:
            mid = m["id"]
            if m.get("groupId") not in mon_group_ids:
                raise ValueError(f"monsters.json '{mid}' has invalid groupId '{m.get('groupId')}'")
            if m.get("entityType") not in ("boss", "mob"):
                raise ValueError(f"monsters.json '{mid}' has invalid entityType '{m.get('entityType')}'")
            if m.get("calcDamageBossId") and m["calcDamageBossId"] not in dmg_boss_ids:
                raise ValueError(f"monsters.json '{mid}' references missing calcDamageBossId '{m['calcDamageBossId']}'")
            if m.get("advisorTargetId") and m["advisorTargetId"] not in adv_target_ids:
                raise ValueError(f"monsters.json '{mid}' references missing advisorTargetId '{m['advisorTargetId']}'")
            if m.get("onekillGroundId") and m["onekillGroundId"] not in ok_ground_ids:
                raise ValueError(f"monsters.json '{mid}' references missing onekillGroundId '{m['onekillGroundId']}'")
            if m.get("hitGroundId") and m["hitGroundId"] not in hit_ground_ids:
                raise ValueError(f"monsters.json '{mid}' references missing hitGroundId '{m['hitGroundId']}'")
            if m.get("bossGuideId") and m["bossGuideId"] not in guide_boss_ids:
                raise ValueError(f"monsters.json '{mid}' references missing bossGuideId '{m['bossGuideId']}'")
            if m.get("questId") and m["questId"] not in quest_ids:
                raise ValueError(f"monsters.json '{mid}' references missing questId '{m['questId']}'")
            for rq in (m.get("entryReqs") or {}).get("reqQuests") or []:
                if rq not in quest_ids:
                    raise ValueError(f"monsters.json '{mid}' references missing reqQuest '{rq}'")

    except Exception as exc:
        print(f"ERROR: {exc}", file=sys.stderr)
        return 1

    inner_guide = load_json_object(DATA_DIR / "inner-guide.json")
    (DATA_DIR / "inner-guide.data.js").write_text(
        "window.TW_INNER_GUIDE_DATA = " + json.dumps(inner_guide, ensure_ascii=False, indent=2) + ";\n",
        encoding="utf-8",
    )

    # Write quests.data.js
    quests_js = (
        "// Auto-generated from data/quests.json by scripts/sync_data_js.py for file:// fallback\n"
        "window.TW_FALLBACK_DATA = window.TW_FALLBACK_DATA || {};\n"
        f"window.TW_FALLBACK_DATA.quests = {json.dumps(quests, ensure_ascii=False, indent=2)};\n"
    )
    (DATA_DIR / "quests.data.js").write_text(quests_js, encoding="utf-8")

    # Write items.data.js
    items_js = (
        "// Auto-generated from data/{items,abilities,options}.json by scripts/sync_data_js.py for file:// fallback\n"
        "window.TW_FALLBACK_DATA = window.TW_FALLBACK_DATA || {};\n"
        f"window.TW_FALLBACK_DATA.items = {json.dumps(items, ensure_ascii=False, indent=2)};\n"
        f"window.TW_FALLBACK_DATA.abilities = {json.dumps(abilities, ensure_ascii=False, indent=2)};\n"
        f"window.TW_FALLBACK_DATA.options = {json.dumps(options, ensure_ascii=False, indent=2)};\n"
    )
    (DATA_DIR / "items.data.js").write_text(items_js, encoding="utf-8")

    # Write calc-hit.data.js
    calc_hit_js = (
        "// Auto-generated from data/calc-hit.json by scripts/sync_data_js.py for file:// fallback\n"
        "window.TW_FALLBACK_DATA = window.TW_FALLBACK_DATA || {};\n"
        f"window.TW_FALLBACK_DATA.calcHit = {json.dumps(calc_hit, ensure_ascii=False, indent=2)};\n"
    )
    (DATA_DIR / "calc-hit.data.js").write_text(calc_hit_js, encoding="utf-8")

    # Write calc-buffs.data.js
    calc_buffs_js = (
        "// Auto-generated from data/calc-buffs.json by scripts/sync_data_js.py for file:// fallback\n"
        "window.TW_FALLBACK_DATA = window.TW_FALLBACK_DATA || {};\n"
        f"window.TW_FALLBACK_DATA.calcBuffs = {json.dumps(calc_buffs, ensure_ascii=False, indent=2)};\n"
    )
    (DATA_DIR / "calc-buffs.data.js").write_text(calc_buffs_js, encoding="utf-8")

    # Write calc-phase-a.data.js
    calc_phase_a_js = (
        "// Auto-generated from data/calc-phase-a.json by scripts/sync_data_js.py for file:// fallback\n"
        "window.TW_FALLBACK_DATA = window.TW_FALLBACK_DATA || {};\n"
        f"window.TW_FALLBACK_DATA.calcPhaseA = {json.dumps(calc_phase_a, ensure_ascii=False, indent=2)};\n"
    )
    (DATA_DIR / "calc-phase-a.data.js").write_text(calc_phase_a_js, encoding="utf-8")

    # Write calc-phase-b.data.js
    calc_phase_b_js = (
        "// Auto-generated from data/calc-phase-b.json by scripts/sync_data_js.py for file:// fallback\n"
        "window.TW_FALLBACK_DATA = window.TW_FALLBACK_DATA || {};\n"
        f"window.TW_FALLBACK_DATA.calcPhaseB = {json.dumps(calc_phase_b, ensure_ascii=False, indent=2)};\n"
    )
    (DATA_DIR / "calc-phase-b.data.js").write_text(calc_phase_b_js, encoding="utf-8")

    # Write calc-damage.data.js
    calc_damage_js = (
        "// Auto-generated from data/calc-damage.json by scripts/sync_data_js.py for file:// fallback\n"
        "window.TW_FALLBACK_DATA = window.TW_FALLBACK_DATA || {};\n"
        f"window.TW_FALLBACK_DATA.calcDamage = {json.dumps(calc_damage, ensure_ascii=False, indent=2)};\n"
    )
    (DATA_DIR / "calc-damage.data.js").write_text(calc_damage_js, encoding="utf-8")

    # Write compact info-skills.data.js & info-pages.data.js for fast file:// loading
    info_skills_js = (
        "// Auto-generated from data/info-skills.json by scripts/sync_data_js.py for file:// fallback\n"
        "window.TW_FALLBACK_DATA = window.TW_FALLBACK_DATA || {};\n"
        f"window.TW_FALLBACK_DATA.infoSkills = {json.dumps(info_skills, ensure_ascii=False, separators=(',', ':'))};\n"
    )
    (DATA_DIR / "info-skills.data.js").write_text(info_skills_js, encoding="utf-8")

    info_mastery_js = (
        "// Auto-generated from data/info-mastery.json by scripts/sync_data_js.py for file:// fallback\n"
        "window.TW_FALLBACK_DATA = window.TW_FALLBACK_DATA || {};\n"
        f"window.TW_FALLBACK_DATA.infoMastery = {json.dumps(info_mastery, ensure_ascii=False, separators=(',', ':'))};\n"
    )
    (DATA_DIR / "info-mastery.data.js").write_text(info_mastery_js, encoding="utf-8")

    info_pages_js = (
        "// Auto-generated from data/info-pages.json by scripts/sync_data_js.py for file:// fallback\n"
        "window.TW_FALLBACK_DATA = window.TW_FALLBACK_DATA || {};\n"
        f"window.TW_FALLBACK_DATA.infoPages = {json.dumps(info_pages, ensure_ascii=False, separators=(',', ':'))};\n"
    )
    (DATA_DIR / "info-pages.data.js").write_text(info_pages_js, encoding="utf-8")

    sim_data_js = (
        "// Auto-generated from data/sim-data.json by scripts/sync_data_js.py for file:// fallback\n"
        "window.TW_FALLBACK_DATA = window.TW_FALLBACK_DATA || {};\n"
        f"window.TW_FALLBACK_DATA.simData = {json.dumps(sim_data, ensure_ascii=False, separators=(',', ':'))};\n"
    )
    (DATA_DIR / "sim-data.data.js").write_text(sim_data_js, encoding="utf-8")

    guide_data_js = (
        "// Auto-generated from data/guide-data.json by scripts/sync_data_js.py for file:// fallback\n"
        "window.TW_FALLBACK_DATA = window.TW_FALLBACK_DATA || {};\n"
        f"window.TW_FALLBACK_DATA.guideData = {json.dumps(guide_data, ensure_ascii=False, separators=(',', ':'))};\n"
    )
    (DATA_DIR / "guide-data.data.js").write_text(guide_data_js, encoding="utf-8")

    newbie_guide_js = (
        "// Auto-generated from data/newbie-guide.json by scripts/sync_data_js.py for file:// fallback\n"
        "window.TW_FALLBACK_DATA = window.TW_FALLBACK_DATA || {};\n"
        f"window.TW_FALLBACK_DATA.newbieGuide = {json.dumps(newbie_guide, ensure_ascii=False, separators=(',', ':'))};\n"
    )
    (DATA_DIR / "newbie-guide.data.js").write_text(newbie_guide_js, encoding="utf-8")

    calc_inner_js = (
        "// Auto-generated from data/calc-inner.json by scripts/sync_data_js.py for file:// fallback\n"
        "window.TW_FALLBACK_DATA = window.TW_FALLBACK_DATA || {};\n"
        f"window.TW_FALLBACK_DATA.calcInner = {json.dumps(calc_inner, ensure_ascii=False, indent=2)};\n"
    )
    (DATA_DIR / "calc-inner.data.js").write_text(calc_inner_js, encoding="utf-8")

    cosmetics_js = (
        "// Auto-generated from data/cosmetics.json by scripts/sync_data_js.py for file:// fallback\n"
        "window.TW_FALLBACK_DATA = window.TW_FALLBACK_DATA || {};\n"
        f"window.TW_FALLBACK_DATA.cosmetics = {json.dumps(cosmetics, ensure_ascii=False, separators=(',', ':'))};\n"
    )
    (DATA_DIR / "cosmetics.data.js").write_text(cosmetics_js, encoding="utf-8")

    events_updates_js = (
        "// Auto-generated from data/events-updates.json by scripts/sync_data_js.py for file:// fallback\n"
        "window.TW_FALLBACK_DATA = window.TW_FALLBACK_DATA || {};\n"
        f"window.TW_FALLBACK_DATA.eventsUpdates = {json.dumps(events_updates, ensure_ascii=False, separators=(',', ':'))};\n"
    )
    (DATA_DIR / "events-updates.data.js").write_text(events_updates_js, encoding="utf-8")

    avatar_sim_js = (
        "// Auto-generated from data/avatar-sim-manifest.json by scripts/sync_data_js.py for file:// fallback\n"
        "window.TW_FALLBACK_DATA = window.TW_FALLBACK_DATA || {};\n"
        f"window.TW_FALLBACK_DATA.avatarSimManifest = {json.dumps(avatar_sim_manifest, ensure_ascii=False, separators=(',', ':'))};\n"
    )
    (DATA_DIR / "avatar-sim-manifest.data.js").write_text(avatar_sim_js, encoding="utf-8")

    moncard_js = (
        "// Auto-generated from data/moncard-guide.json by scripts/sync_data_js.py for file:// fallback\n"
        "window.TW_FALLBACK_DATA = window.TW_FALLBACK_DATA || {};\n"
        f"window.TW_FALLBACK_DATA.moncardGuide = {json.dumps(moncard_guide, ensure_ascii=False, separators=(',', ':'))};\n"
    )
    (DATA_DIR / "moncard-guide.data.js").write_text(moncard_js, encoding="utf-8")

    market_js = (
        "// Auto-generated from data/market-data.json by scripts/sync_data_js.py for file:// fallback\n"
        "window.TW_FALLBACK_DATA = window.TW_FALLBACK_DATA || {};\n"
        f"window.TW_FALLBACK_DATA.marketData = {json.dumps(market_data, ensure_ascii=False, separators=(',', ':'))};\n"
    )
    (DATA_DIR / "market-data.data.js").write_text(market_js, encoding="utf-8")

    glossary_js = (
        "// Auto-generated from data/glossary-drops.json by scripts/sync_data_js.py for file:// fallback\n"
        "window.TW_FALLBACK_DATA = window.TW_FALLBACK_DATA || {};\n"
        f"window.TW_FALLBACK_DATA.glossaryDrops = {json.dumps(glossary_drops, ensure_ascii=False, separators=(',', ':'))};\n"
    )
    (DATA_DIR / "glossary-drops.data.js").write_text(glossary_js, encoding="utf-8")

    eta_hub_js = (
        "// Auto-generated from data/eta-hub.json by scripts/sync_data_js.py for file:// fallback\n"
        "window.TW_FALLBACK_DATA = window.TW_FALLBACK_DATA || {};\n"
        f"window.TW_FALLBACK_DATA.etaHub = {json.dumps(eta_hub, ensure_ascii=False, separators=(',', ':'))};\n"
    )
    (DATA_DIR / "eta-hub.data.js").write_text(eta_hub_js, encoding="utf-8")

    calc_farming_js = (
        "// Auto-generated from data/calc-farming.json by scripts/sync_data_js.py for file:// fallback\n"
        "window.TW_FALLBACK_DATA = window.TW_FALLBACK_DATA || {};\n"
        f"window.TW_FALLBACK_DATA.calcFarming = {json.dumps(calc_farming, ensure_ascii=False, indent=2)};\n"
    )
    (DATA_DIR / "calc-farming.data.js").write_text(calc_farming_js, encoding="utf-8")

    advisor_targets_js = (
        "// Auto-generated from data/advisor-targets.json by scripts/sync_data_js.py for file:// fallback\n"
        "window.TW_FALLBACK_DATA = window.TW_FALLBACK_DATA || {};\n"
        f"window.TW_FALLBACK_DATA.advisorTargets = {json.dumps(advisor_targets, ensure_ascii=False, indent=2)};\n"
    )
    (DATA_DIR / "advisor-targets.data.js").write_text(advisor_targets_js, encoding="utf-8")

    quest_episodes_js = (
        "// Auto-generated from data/quest-episodes.json by scripts/sync_data_js.py for file:// fallback\n"
        "window.TW_FALLBACK_DATA = window.TW_FALLBACK_DATA || {};\n"
        f"window.TW_FALLBACK_DATA.questEpisodes = {json.dumps(quest_episodes, ensure_ascii=False, indent=2)};\n"
    )
    (DATA_DIR / "quest-episodes.data.js").write_text(quest_episodes_js, encoding="utf-8")

    char_compare_js = (
        "// Auto-generated from data/char-compare.json by scripts/sync_data_js.py for file:// fallback\n"
        "window.TW_FALLBACK_DATA = window.TW_FALLBACK_DATA || {};\n"
        f"window.TW_FALLBACK_DATA.charCompare = {json.dumps(char_compare, ensure_ascii=False, indent=2)};\n"
    )
    (DATA_DIR / "char-compare.data.js").write_text(char_compare_js, encoding="utf-8")

    field_boss_timer_js = (
        "// Auto-generated from data/field-boss-timer.json by scripts/sync_data_js.py for file:// fallback\n"
        "window.TW_FALLBACK_DATA = window.TW_FALLBACK_DATA || {};\n"
        f"window.TW_FALLBACK_DATA.fieldBossTimer = {json.dumps(field_boss_timer, ensure_ascii=False, indent=2)};\n"
    )
    (DATA_DIR / "field-boss-timer.data.js").write_text(field_boss_timer_js, encoding="utf-8")

    from build_item_catalog import build as build_item_catalog
    build_item_catalog()

    monsters_js = (
        "// Auto-generated from data/monsters.json by scripts/sync_data_js.py for file:// fallback\n"
        "window.TW_FALLBACK_DATA = window.TW_FALLBACK_DATA || {};\n"
        f"window.TW_FALLBACK_DATA.monsters = {json.dumps(monsters_db, ensure_ascii=False, separators=(',', ':'))};\n"
    )
    (DATA_DIR / "monsters.data.js").write_text(monsters_js, encoding="utf-8")

    print(
        f"OK: {len(quests)} quests (0 broken requires), "
        f"{len(items)} items, {len(abilities)} abilities, {len(options)} options, "
        f"{len(calc_hit['huntingGrounds'])} hunting grounds, {len(calc_hit['dexBuffs'])} dex buffs, "
        f"{len(calc_hit['titles'])} titles, {len(calc_hit['bossCutlines'])} boss cutlines, "
        f"{len(calc_buffs['exp']['buffs'])} exp buffs, {len(calc_buffs['rare']['buffs'])} rare buffs, "
        f"calc-phase-a ({len(inh['grades'])} inherit grades, {len(eta['materials'])} eta mats, {len(wpn['groups'])} weapon groups), "
        f"calc-phase-b ({len(ok['grounds'])} onekill grounds, {len(eq_recipes)} eq recipes, {len(enc['defaultScrolls'])} encrypt scrolls), "
        f"calc-damage ({len(dmg_chars)} chars, {len(dmg_passives)} passives, {len(dmg_bosses)} bosses), "
        f"calc-inner ({len(inner_catalog)} categories), "
        f"info ({len(info_skills)} chars, {len(info_pages)} pages), "
        f"cosmetics (av={len(cosmetics['avatar'])}, ew={len(cosmetics['ext_weapon'])}, hr={len(cosmetics['hair'])}), "
        f"events-updates ({len(ev_list)} events, {len(upd_list)} updates), "
        f"avatar-sim ({len(avatar_sim_manifest['characters'])} chars, {len(avatar_sim_manifest['slots'])} slots), "
        f"moncard ({len(moncard_guide['stages'])} stages, {len(all_mc_recipes)} recipes), "
        f"sim (9 tabs), guide ({len(guide_data['bosses'])} bosses), "
        f"newbie ({len(nb_chars)} chars, {len(newbie_guide['levelingSteps'])} lv, {len(newbie_guide['maxLevelSteps'])} max), "
        f"market ({len(mk_items)} items, {len(mk_recipes)} recipes), "
        f"glossary ({len(gl_list)} terms, {len(dr_list)} drops), "
        f"eta-hub ({len(eta_chars)} chars, {len(eta_dates)} dates), "
        f"field-boss-timer ({len(fbt_bosses)} bosses, {len(fbt_bdays)} birthdays), "
        f"monsters ({len(mon_groups)} groups, {len(mon_list)} monsters), "
        f"0 broken cross-references -> all *.data.js updated"
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
