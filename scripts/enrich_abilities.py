#!/usr/bin/env python3
"""Parse all effect strings in data/abilities.json into structured numeric fields
(parsedBase, parsedAdd) while preserving existing string fields for compatibility."""

import json
import re
from pathlib import Path

ROOT_DIR = Path(__file__).resolve().parent.parent
ABILITIES_PATH = ROOT_DIR / "data" / "abilities.json"

RANGE_RE = re.compile(r"^\s*([0-9]+(?:\.[0-9]+)?)\s*(?:~|\-)\s*([0-9]+(?:\.[0-9]+)?)\s*$")
NUM_RE = re.compile(r"^\s*([0-9]+(?:\.[0-9]+)?)\s*$")

PATTERNS = [
    (re.compile(r"^공격\s*피해량\s*\+\s*([0-9]+(?:\.[0-9]+)?)\s*(?:~([0-9]+(?:\.[0-9]+)?))?\s*%$"), "dmgPct"),
    (re.compile(r"^공격\s*피해량\s*\+\s*([0-9]+(?:\.[0-9]+)?)\s*(?:~([0-9]+(?:\.[0-9]+)?))?\s*$"), "flatDmg"),
    (re.compile(r"^피해\s*저항\s*\+\s*([0-9]+(?:\.[0-9]+)?)\s*%?\s*(?:~([0-9]+(?:\.[0-9]+)?))?\s*%$"), "dmgResPct"),
    (re.compile(r"^물리\s*피해\s*감소\s*[-−]?\s*([0-9]+(?:\.[0-9]+)?)\s*(?:~([0-9]+(?:\.[0-9]+)?))?\s*$"), "physDmgRed"),
    (re.compile(r"^마법\s*피해\s*감소\s*[-−]?\s*([0-9]+(?:\.[0-9]+)?)\s*(?:~([0-9]+(?:\.[0-9]+)?))?\s*$"), "magDmgRed"),
    (re.compile(r"^(?:화염|빙한|전격|대지|바람|신성|암흑)\s*속성\s*\+?\s*([0-9]+(?:\.[0-9]+)?)\s*(?:~([0-9]+(?:\.[0-9]+)?))?\s*$"), "element"),
    (re.compile(r"^찌르기(?:\s*공격력)?\s*\+?\s*([0-9]+(?:\.[0-9]+)?)\s*(?:~([0-9]+(?:\.[0-9]+)?))?\s*$"), "stab"),
    (re.compile(r"^베기(?:\s*공격력)?\s*\+?\s*([0-9]+(?:\.[0-9]+)?)\s*(?:~([0-9]+(?:\.[0-9]+)?))?\s*$"), "hack"),
    (re.compile(r"^마법\s*공격력\s*\+?\s*([0-9]+(?:\.[0-9]+)?)\s*(?:~([0-9]+(?:\.[0-9]+)?))?\s*$"), "matk"),
    (re.compile(r"^마법\s*방어력\s*\+?\s*([0-9]+(?:\.[0-9]+)?)\s*(?:~([0-9]+(?:\.[0-9]+)?))?\s*$"), "mr"),
    (re.compile(r"^물리\s*방어력\s*\+?\s*([0-9]+(?:\.[0-9]+)?)\s*(?:~([0-9]+(?:\.[0-9]+)?))?\s*$"), "def"),
    (re.compile(r"^명중률(?:\s*보정)?\s*\+?\s*([0-9]+(?:\.[0-9]+)?)\s*(?:~([0-9]+(?:\.[0-9]+)?))?\s*$"), "acc"),
    (re.compile(r"^크리티컬\s*\+?\s*([0-9]+(?:\.[0-9]+)?)\s*(?:~([0-9]+(?:\.[0-9]+)?))?\s*$"), "crit"),
    (re.compile(r"^회피율(?:\s*보정)?\s*\+?\s*([0-9]+(?:\.[0-9]+)?)\s*(?:~([0-9]+(?:\.[0-9]+)?))?\s*$"), "eva"),
    (re.compile(r"^최대\s*HP\s*\+?\s*([0-9]+(?:\.[0-9]+)?)\s*(?:~([0-9]+(?:\.[0-9]+)?))?\s*$"), "hp"),
    (re.compile(r"^최대\s*MP\s*\+?\s*([0-9]+(?:\.[0-9]+)?)\s*(?:~([0-9]+(?:\.[0-9]+)?))?\s*$"), "mp"),
    (re.compile(r"^이동속도\s*\+?\s*([0-9]+(?:\.[0-9]+)?)\s*(?:~([0-9]+(?:\.[0-9]+)?))?\s*$"), "speed"),
    (re.compile(r"^HP\s*회복력\s*\+?\s*([0-9]+(?:\.[0-9]+)?)\s*(?:~([0-9]+(?:\.[0-9]+)?))?\s*$"), "hpRegen"),
    (re.compile(r"^MP\s*회복력\s*\+?\s*([0-9]+(?:\.[0-9]+)?)\s*(?:~([0-9]+(?:\.[0-9]+)?))?\s*$"), "mpRegen"),
    (re.compile(r"^SP\s*회복력\s*\+?\s*([0-9]+(?:\.[0-9]+)?)\s*(?:~([0-9]+(?:\.[0-9]+)?))?\s*$"), "spRegen"),
]


def to_num(s: str):
    v = float(s)
    return int(v) if v.is_integer() else v


def parse_effect(raw: str):
    text = str(raw).strip()
    for regex, stat in PATTERNS:
        m = regex.match(text)
        if m:
            lo = to_num(m.group(1))
            hi = to_num(m.group(2)) if m.group(2) is not None else lo
            return {
                "stat": stat,
                "min": lo,
                "max": hi,
                "raw": text,
            }
    return None


def main() -> int:
    abilities = json.loads(ABILITIES_PATH.read_text(encoding="utf-8"))
    unparsed = []
    base_count = 0
    add_count = 0

    for ab in abilities:
        parsed_base = []
        for eff in ab.get("baseEffects") or []:
            p = parse_effect(eff)
            if p is None:
                unparsed.append((ab["id"], "base", eff))
            else:
                parsed_base.append(p)
                base_count += 1
        parsed_add = []
        for eff in ab.get("addEffects") or []:
            p = parse_effect(eff)
            if p is None:
                unparsed.append((ab["id"], "add", eff))
            else:
                parsed_add.append(p)
                add_count += 1
        ab["parsedBase"] = parsed_base
        ab["parsedAdd"] = parsed_add

    if unparsed:
        print(f"ERROR: {len(unparsed)} unparsed effect strings:")
        for row in unparsed:
            print(" ", row)
        return 1

    ABILITIES_PATH.write_text(
        json.dumps(abilities, ensure_ascii=False, indent=2) + "\n",
        encoding="utf-8",
    )
    print(f"OK: Enriched {len(abilities)} abilities (parsedBase={base_count}, parsedAdd={add_count}, unparsed=0)")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
