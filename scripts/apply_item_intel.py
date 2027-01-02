#!/usr/bin/env python3
"""Approve eligible evidence and publish deterministic catalog overrides."""
import argparse
import json
from collections import defaultdict
from pathlib import Path

from item_intel import ANNOTATIONS, DATA, FIELDS, TRADE, checked_date, official_url, publisher, read_json, source_url, write_json


def validate(claim, row):
    field, value = claim["field"], claim["value"]
    if field not in FIELDS or claim["sourceType"] not in {"official", "community"}:
        raise ValueError("지원하지 않는 필드 또는 출처 유형입니다.")
    if field == "reacquirable":
        valid = type(value) is bool or value == "conditional"
    elif field in TRADE | {"timeLimited"}:
        valid = type(value) is bool
    elif field == "minLevel":
        valid = type(value) is int and 0 < value <= 999
    elif field == "disposalHint":
        valid = value in ("KEEP", "DISPOSE")
    else:
        valid = isinstance(value, str) and bool(value.strip()) and len(value) <= 120
    if (not valid or not isinstance(claim["evidence"], str) or not claim["evidence"].strip()
            or not checked_date(claim["checkedAt"]) or not claim.get("confidence")
            or source_url(claim["sourceUrl"]) != row["sourceUrl"]):
        raise ValueError(f"검수 근거가 올바르지 않습니다: {row['itemId']} {field}")
    if claim["sourceType"] == "official" and not official_url(claim["sourceUrl"]):
        raise ValueError(f"공식 문서 URL이 아닙니다: {claim['sourceUrl']}")


def value_key(claim):
    return json.dumps(claim["value"], ensure_ascii=False)


def baseline_fields(catalog):
    fields = defaultdict(dict)
    for row in catalog.get("facts", []):
        fields[row["id"]].update(row.get("trade", {}))
        fields[row["id"]].update({field: row[field] for field in FIELDS - TRADE if row.get(field) is not None})
    for item_id, row in catalog.get("generatedIntel", {}).get("facts", {}).items():
        fields[item_id].update(row.get("trade", {}))
        fields[item_id].update({field: row[field] for field in FIELDS - TRADE if row.get(field) is not None})
    return fields


def approve(queue, allow_official, allow_consensus, baseline):
    groups = defaultdict(lambda: defaultdict(list))
    for row in queue["entries"]:
        for claim in row["claims"]:
            validate(claim, row)
            if claim.get("holdReason"):
                claim["reviewStatus"] = "pending"
                continue
            key = (claim["field"], value_key(claim) if claim["field"] in ANNOTATIONS else "")
            groups[row["itemId"]][key].append((row["name"], claim))

    overrides = {}
    for item_id, fields in groups.items():
        accepted = []
        for (field, _), observations in fields.items():
            claims = [claim for _, claim in observations]
            name = observations[0][0]
            official = [c for c in claims if c["sourceType"] == "official"]
            community = [c for c in claims if c["sourceType"] == "community"]
            official_values = {value_key(c) for c in official}
            community_values = {value_key(c) for c in community}
            official_ok = len(official_values) == 1 and (
                allow_official or any(c["reviewStatus"] == "approved" for c in official)
            )
            stored = baseline.get(item_id, {}).get(field)
            stored_values = {value_key({"value": stored})} if stored is not None else set()
            community_conflict = len(community_values | official_values | stored_values) > 1
            community_ok = bool(community) and not community_conflict and len({
                publisher(c["sourceUrl"]) for c in community
            }) >= 2 and (allow_consensus or any(c["reviewStatus"] == "approved" for c in community))
            for c in official:
                c["reviewStatus"] = "approved" if official_ok else "conflict" if len(official_values) > 1 else "pending"
            for c in community:
                c["reviewStatus"] = "conflict" if community_conflict else "approved" if community_ok else "pending"
            selected = official if official_ok else community if community_ok else []
            if selected:
                accepted.extend(selected)
                entry = overrides.setdefault(item_id, {"name": name})
                value = selected[0]["value"]
                if field in TRADE:
                    entry.setdefault("trade", {})[field] = value
                elif field in ANNOTATIONS:
                    entry.setdefault(ANNOTATIONS[field], []).append(value)
                else:
                    entry[field] = value
                if (field, value) == ("reacquirable", False):
                    entry.setdefault("warnings", []).append("재획득·복구 또는 분해 제한이 기록되어 있습니다. 원문을 확인하세요.")
        if accepted:
            entry = overrides[item_id]
            entry["evidence"] = sorted(accepted, key=lambda c: (c["field"], c["sourceUrl"], c["evidence"]))
            entry["verification"] = {
                "status": "official" if any(c["sourceType"] == "official" for c in accepted) else "community",
                "lastVerifiedAt": max(c["checkedAt"] for c in accepted),
                "sources": [{"url": url} for url in sorted({c["sourceUrl"] for c in accepted})],
            }
    return overrides


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--approve-official", action="store_true")
    parser.add_argument("--approve-consensus", action="store_true")
    parser.add_argument("--queue", type=Path, default=DATA / "item-research-queue.json")
    parser.add_argument("--overrides", type=Path, default=DATA / "item-manual-overrides.json")
    args = parser.parse_args()
    try:
        queue = read_json(args.queue, {"schemaVersion": 1, "entries": []})
        overrides = read_json(args.overrides, {"schemaVersion": 1, "manual": {}})
        catalog = read_json(args.queue.parent / "item-catalog.json", {})
        overrides["approved"] = approve(queue, args.approve_official, args.approve_consensus, baseline_fields(catalog))
        write_json(args.queue, queue)
        write_json(args.overrides, overrides)
        statuses = [c["reviewStatus"] for row in queue["entries"] for c in row["claims"]]
        print(f"승인 아이템 {len(overrides['approved'])}건 · 충돌 주장 {statuses.count('conflict')}건 · 대기 주장 {statuses.count('pending')}건")
    except (OSError, ValueError, KeyError, TypeError) as exc:
        parser.exit(1, f"{exc}\n")


if __name__ == "__main__":
    main()
