#!/usr/bin/env python3
"""Fix maxStats anomalies in data/items.json (idempotent):
1. Cap non-attack utility maxStats on 33 Aquilus weapons to max(base, 80) (was 280).
2. Cap non-attack utility maxStats on fairy_pita_weapon to max(base, 90).
3. Normalize akrad_artifact maxStats to realistic values below Psyche/Eclipse tier.
4. Backfill any missing maxStats keys from baseStats for full parity (15 items).
"""

from __future__ import annotations

import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
ITEMS_PATH = ROOT / "data" / "items.json"

MR_SUBTYPES = {"로드", "마법검", "마법검(sub)", "핸드벨"}
AQUILUS_UTIL_KEYS = {"물리방어", "명중", "회피", "민첩"}
FAIRY_UTIL_KEYS = {"물리방어", "마법방어", "명중", "회피", "민첩"}


def main() -> int:
    items = json.loads(ITEMS_PATH.read_text(encoding="utf-8"))
    aq_fixed = 0
    fairy_fixed = 0
    akrad_fixed = 0
    backfilled_items = 0
    backfilled_keys = 0

    for it in items:
        bs = it.get("baseStats") or {}
        ms = it.setdefault("maxStats", {})

        # 1. Aquilus weapons (33)
        if it.get("slot") == "무기" and it.get("tier") == "아퀼루스":
            is_mr = (it.get("attackType") == "마방") or (it.get("subType") in MR_SUBTYPES)
            keys_to_cap = set(AQUILUS_UTIL_KEYS)
            if not is_mr:
                keys_to_cap.add("마법방어")
            changed = False
            for k in keys_to_cap:
                if k in ms and ms[k] > 80:
                    target = max(int(bs.get(k, 0)), 80)
                    if ms[k] != target:
                        ms[k] = target
                        changed = True
            if changed:
                aq_fixed += 1

        # 2. fairy_pita_weapon
        if it.get("id") == "fairy_pita_weapon":
            changed = False
            for k in FAIRY_UTIL_KEYS:
                if k in ms and ms[k] > 90:
                    target = max(int(bs.get(k, 0)), 90)
                    if ms[k] != target:
                        ms[k] = target
                        changed = True
            if changed:
                fairy_fixed += 1

        # 3. akrad_artifact
        if it.get("id") == "akrad_artifact":
            desired = {
                "찌르기": 60,
                "베기": 60,
                "마법공격": 60,
                "마법방어": 60,
                "물리방어": 44,
                "회피": 44,
                "민첩": 44,
                "명중": 40,
                "크리티컬": 40,
            }
            changed = False
            for k, cap in desired.items():
                target = max(int(bs.get(k, 0)), cap)
                if ms.get(k) != target:
                    ms[k] = target
                    changed = True
            if changed:
                akrad_fixed += 1

        # 4. Backfill any missing maxStats keys from baseStats
        item_bf = False
        for k, bv in bs.items():
            if k not in ms:
                ms[k] = bv
                backfilled_keys += 1
                item_bf = True
        if item_bf:
            backfilled_items += 1

    ITEMS_PATH.write_text(json.dumps(items, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(
        f"OK: aquilus_fixed={aq_fixed}, fairy_fixed={fairy_fixed}, "
        f"akrad_fixed={akrad_fixed}, backfilled_items={backfilled_items} ({backfilled_keys} keys)"
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
