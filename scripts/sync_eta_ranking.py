#!/usr/bin/env python3
"""Collect, diff, and rebuild TalesWeaver Eta ranking snapshots (Python 3 stdlib only).

Usage examples:
  python3 scripts/sync_eta_ranking.py --self-test
  python3 scripts/sync_eta_ranking.py --fetch-nexon --run-sync
  python3 scripts/sync_eta_ranking.py --import-csv rows.csv --server 하이아칸 --date 2026-12-22 --run-sync
  python3 scripts/sync_eta_ranking.py --import-html page.html --server 하이아칸 --date 2026-12-22 --run-sync
  python3 scripts/sync_eta_ranking.py --recompute --run-sync
"""

from __future__ import annotations

import argparse
import csv
import html
import json
import re
import subprocess
import sys
import time
import urllib.parse
import urllib.request
from datetime import datetime, timedelta, timezone
from pathlib import Path

ROOT_DIR = Path(__file__).resolve().parent.parent
DATA_DIR = ROOT_DIR / "data"
HUB_PATH = DATA_DIR / "eta-hub.json"
ETA_DIR = DATA_DIR / "eta"
SNAP_DIR = ETA_DIR / "snapshots"
INDEX_PATH = ETA_DIR / "index.json"

KST = timezone(timedelta(hours=9))
SERVERS = ("하이아칸", "네냐플")
SERVER_CODES = {"하이아칸": "7", "네냐플": "16"}
HEADERS = {
    "User-Agent": "Mozilla/5.0 (compatible; tw-eta-sync/1.0)",
    "Accept-Language": "ko-KR,ko;q=0.9",
}
RANKING_URL = "https://tales.nexon.com/Community/Ranking/EtaRank"

CHAR_NAMES = {
    0: "루시안", 1: "보리스", 2: "막시민", 3: "시벨린", 4: "조슈아",
    5: "란지에", 6: "이자크", 7: "밀라", 8: "티치엘", 9: "이스핀",
    10: "나야트레이", 11: "아나이스", 12: "클로에", 13: "벤야", 14: "이솔렛",
    15: "로아미니", 16: "녹턴", 17: "리체", 18: "예프넨",
}
NAME_TO_CODE = {v: k for k, v in CHAR_NAMES.items()}

LEVEL_BANDS = [
    (0, 1, 20),
    (1, 21, 40),
    (2, 41, 60),
    (3, 61, 80),
    (4, 81, 90),
    (5, 91, 100),
]

# Official per-level essence cost verified from data/info-pages.json (total 1->100 = 23,000)
def essence_for_step(lv: int) -> int:
    if lv < 1 or lv >= 100:
        return 0
    if lv <= 20:
        return 100
    if lv <= 40:
        return 125
    if lv <= 60:
        return 175
    if lv <= 70:
        return 250
    if lv <= 80:
        return 300
    return 500


CUM_ESSENCE: list[int] = [0, 0]
for _lv in range(1, 100):
    CUM_ESSENCE.append(CUM_ESSENCE[_lv] + essence_for_step(_lv))


def cum_essence(level: int) -> int:
    lv = max(1, min(100, int(level)))
    return CUM_ESSENCE[lv]


def compute_gained_essence(prev_lv: int, prev_ess: int, curr_lv: int, curr_ess: int) -> int:
    return (cum_essence(curr_lv) + int(curr_ess)) - (cum_essence(prev_lv) + int(prev_ess))


# Exact breakthrough milestones: (targetLv, lapis, architect_ring)
MILESTONES = [
    (21, 1, 0),
    (41, 3, 0),
    (61, 3, 0),
    (81, 3, 0),
    (91, 5, 1),
]


def detect_breakthroughs(prev_lv: int, curr_lv: int) -> tuple[list[int], int, int]:
    crossed: list[int] = []
    lapis = 0
    ring = 0
    for target, lap, rg in MILESTONES:
        if prev_lv < target <= curr_lv:
            crossed.append(target)
            lapis += lap
            ring += rg
    return crossed, lapis, ring


def level_to_band(lv: int) -> int:
    for bid, lo, hi in LEVEL_BANDS:
        if lo <= lv <= hi:
            return bid
    return 5 if lv > 100 else 0


def parse_char_code(val: str | int) -> int:
    if isinstance(val, int) and 0 <= val <= 18:
        return val
    s = str(val).strip()
    if s.isdigit():
        c = int(s)
        if 0 <= c <= 18:
            return c
    if s in NAME_TO_CODE:
        return NAME_TO_CODE[s]
    for name, code in NAME_TO_CODE.items():
        if name in s:
            return code
    return 0


def now_kst_str() -> str:
    return datetime.now(KST).strftime("%Y-%m-%d %H:%M")


def today_kst_date() -> str:
    return datetime.now(KST).strftime("%Y-%m-%d")


def compute_population(rows: list[list]) -> dict:
    by_char = {str(c): 0 for c in range(19)}
    by_char_band = {str(c): [0, 0, 0, 0, 0, 0] for c in range(19)}
    for row in rows:
        code = int(row[2])
        lv = int(row[3])
        key = str(code)
        if key not in by_char:
            continue
        by_char[key] += 1
        by_char_band[key][level_to_band(lv)] += 1
    return {
        "total": len(rows),
        "byChar": by_char,
        "byCharBand": by_char_band,
        "bandEstimated": False,
    }


def compute_day_diff(
    prev_rows: list[list],
    curr_rows: list[list],
    curr_date: str,
    prev_date: str,
    server: str,
) -> dict:
    """Compute rankings with deltas, movements (entered/left/renamed), breakthroughs, and population.
    Row format: [rank, id, code, level, essence]
    """
    prev_map = {str(r[1]): r for r in prev_rows}
    curr_map = {str(r[1]): r for r in curr_rows}

    ranking_out = []
    breakthroughs = []
    total_lapis = 0
    total_ring = 0

    for row in curr_rows:
        rank, uid, code, lv, ess = int(row[0]), str(row[1]), int(row[2]), int(row[3]), int(row[4])
        p = prev_map.get(uid)
        if p is not None:
            p_rank, _, _, p_lv, p_ess = int(p[0]), str(p[1]), int(p[2]), int(p[3]), int(p[4])
            rank_delta = p_rank - rank
            lv_delta = lv - p_lv
            ess_delta = ess - p_ess
            gain = compute_gained_essence(p_lv, p_ess, lv, ess)
            crossed, lap, rg = detect_breakthroughs(p_lv, lv)
            if crossed:
                breakthroughs.append({
                    "id": uid,
                    "code": code,
                    "levels": crossed,
                    "lapis": lap,
                    "ring": rg,
                    "date": curr_date,
                    "server": server,
                })
                total_lapis += lap
                total_ring += rg
        else:
            rank_delta = 0
            lv_delta = 0
            ess_delta = 0
            gain = 0

        ranking_out.append({
            "rank": rank,
            "id": uid,
            "code": code,
            "level": lv,
            "essence": ess,
            "rankDelta": rank_delta,
            "levelDelta": lv_delta,
            "essenceDelta": ess_delta,
            "gain": gain,
        })

    # Raw entered / left
    entered_raw = [r for uid, r in curr_map.items() if uid not in prev_map]
    left_raw = [r for uid, r in prev_map.items() if uid not in curr_map]

    # Heuristic 1:1 rename matching (same char code, 0 <= lv_diff <= 5, 0 <= gain <= 2000)
    candidates = []
    for li, lr in enumerate(left_raw):
        for ei, er in enumerate(entered_raw):
            if int(lr[2]) != int(er[2]):
                continue
            lv_diff = int(er[3]) - int(lr[3])
            if lv_diff < 0 or lv_diff > 5:
                continue
            g = compute_gained_essence(int(lr[3]), int(lr[4]), int(er[3]), int(er[4]))
            if 0 <= g <= 2000:
                candidates.append((lv_diff * 500 + g, li, ei))
    candidates.sort(key=lambda x: x[0])

    used_left: set[int] = set()
    used_entered: set[int] = set()
    renamed = []
    for _, li, ei in candidates:
        if li in used_left or ei in used_entered:
            continue
        used_left.add(li)
        used_entered.add(ei)
        lr = left_raw[li]
        er = entered_raw[ei]
        renamed.append({
            "oldId": str(lr[1]),
            "newId": str(er[1]),
            "code": int(er[2]),
            "level": int(er[3]),
            "essence": int(er[4]),
        })

    entered = [
        {"id": str(r[1]), "code": int(r[2]), "level": int(r[3]), "essence": int(r[4])}
        for ei, r in enumerate(entered_raw) if ei not in used_entered
    ]
    left = [
        {"id": str(r[1]), "code": int(r[2]), "level": int(r[3]), "essence": int(r[4])}
        for li, r in enumerate(left_raw) if li not in used_left
    ]

    entered.sort(key=lambda x: (-x["level"], -x["essence"]))
    left.sort(key=lambda x: (-x["level"], -x["essence"]))
    breakthroughs.sort(key=lambda x: (x["code"], -max(x["levels"]), x["id"]))

    return {
        "rankings": ranking_out,
        "population": compute_population(curr_rows),
        "movements": {
            "prevDate": prev_date,
            "renamed": renamed,
            "entered": entered,
            "left": left,
        },
        "breakthroughs": breakthroughs,
        "lapisDaily": {"lapis": total_lapis, "ring": total_ring},
    }


def _clean_text(raw: str) -> str:
    txt = re.sub(r"<[^>]+>", " ", raw or "")
    txt = html.unescape(txt)
    return re.sub(r"\s+", " ", txt).strip()


def _parse_int(raw: str) -> int:
    m = re.search(r"\d[\d,]*", str(raw or ""))
    return int(m.group(0).replace(",", "")) if m else 0


def parse_ranking_html(page_html: str) -> list[list]:
    """Parse ranking table rows from a Nexon Eta ranking HTML page or saved TalesDB HTML."""
    rows: list[list] = []
    seen_ids: set[str] = set()

    # Format 1: TalesDB saved snapshot rows (data-eta-user & data-eta-code)
    for m in re.finditer(
        r'<tr[^>]*data-eta-user=["\']?([^"\'\s>]+)["\']?[^>]*data-eta-code=["\']?(\d+)["\']?[^>]*>(.*?)</tr>',
        page_html,
        re.S | re.I,
    ):
        uid = html.unescape(m.group(1)).strip()
        code = int(m.group(2))
        body = m.group(3)
        tds = re.findall(r"<td[^>]*>(.*?)</td>", body, re.S | re.I)
        if len(tds) < 5 or uid in seen_ids:
            continue
        rank = _parse_int(_clean_text(tds[0]))
        lv = _parse_int(_clean_text(tds[3]))
        ess = _parse_int(_clean_text(tds[4]))
        if rank > 0 and lv > 0 and uid:
            rows.append([rank, uid, code, lv, ess])
            seen_ids.add(uid)
    if rows:
        rows.sort(key=lambda r: r[0])
        return rows

    # Format 2: Nexon official ranking table rows
    for tr_m in re.finditer(r"<tr[^>]*>(.*?)</tr>", page_html, re.S | re.I):
        tr = tr_m.group(1)
        if "<th" in tr.lower():
            continue
        tds = re.findall(r"<td[^>]*>(.*?)</td>", tr, re.S | re.I)
        if len(tds) < 4:
            continue
        rank = _parse_int(_clean_text(tds[0]))
        if rank <= 0:
            continue
        joined = [_clean_text(c) for c in tds]
        alt_m = re.search(r'(?:alt|title)=["\']([^"\']+)["\']', tds[1], re.I)
        candidate = html.unescape(alt_m.group(1)) if alt_m else ""
        cname = next((name for name in NAME_TO_CODE if joined[1].startswith(name)), None)
        if cname is None:
            cname = next((name for name in NAME_TO_CODE if name in candidate), None)
        if cname is None:
            continue
        char_code = NAME_TO_CODE[cname]
        uid = joined[1][len(cname):].strip() if joined[1].startswith(cname) else joined[1]
        if not uid or uid in seen_ids:
            continue
        lv = _parse_int(joined[-2])
        ess = _parse_int(joined[-1])
        if 1 <= lv <= 100:
            rows.append([rank, uid, char_code, lv, ess])
            seen_ids.add(uid)

    rows.sort(key=lambda r: r[0])
    return rows


def parse_ranking_csv(csv_path: Path) -> list[list]:
    """Parse CSV snapshot with columns (rank,id,char,level,essence) or (id,char,level,essence)."""
    text = csv_path.read_text(encoding="utf-8-sig")
    reader = csv.reader(line for line in text.splitlines() if line.strip())
    rows_raw = list(reader)
    if not rows_raw:
        return []
    header = [c.strip().lower() for c in rows_raw[0]]
    start_idx = 1 if any(k in "".join(header) for k in ("rank", "순위", "id", "아이디", "level", "레벨")) else 0
    out: list[list] = []
    auto_rank = 1
    for cols in rows_raw[start_idx:]:
        cols = [c.strip() for c in cols]
        if len(cols) >= 5 and _parse_int(cols[0]) > 0:
            rank = _parse_int(cols[0])
            uid = cols[1]
            code = parse_char_code(cols[2])
            lv = _parse_int(cols[3])
            ess = _parse_int(cols[4])
        elif len(cols) >= 4:
            rank = auto_rank
            uid = cols[0]
            code = parse_char_code(cols[1])
            lv = _parse_int(cols[2])
            ess = _parse_int(cols[3])
        else:
            continue
        if uid and 1 <= lv <= 100:
            out.append([rank, uid, code, lv, ess])
            auto_rank += 1
    out.sort(key=lambda r: r[0])
    return out


def save_snapshot(server: str, date_str: str, rows: list[list]) -> Path:
    SNAP_DIR.mkdir(parents=True, exist_ok=True)
    path = SNAP_DIR / f"{server}_{date_str}.json"
    path.write_text(json.dumps(rows, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    return path


def fetch_nexon_server(server: str, max_pages: int = 400, delay_sec: float = 0.25) -> list[list]:
    """Fetch all available ranking pages for a single server from tales.nexon.com."""
    server_code = SERVER_CODES[server]
    all_rows: list[list] = []
    seen_ids: set[str] = set()

    for page in range(1, max_pages + 1):
        params = urllib.parse.urlencode({"sc": server_code, "pagesize": 50, "page": page})
        url = f"{RANKING_URL}?{params}"
        req = urllib.request.Request(url, headers=HEADERS)
        try:
            with urllib.request.urlopen(req, timeout=20) as resp:
                body = resp.read().decode("utf-8", errors="ignore")
        except Exception as exc:
            print(f"WARN: [{server}] page {page} fetch failed ({exc})", file=sys.stderr)
            break

        parsed = parse_ranking_html(body)
        if not parsed:
            if page == 1:
                print(f"WARN: [{server}] page 1 parsed 0 rows from {url}", file=sys.stderr)
            break

        new_count = 0
        for r in parsed:
            if r[1] not in seen_ids:
                all_rows.append(r)
                seen_ids.add(r[1])
                new_count += 1
        if new_count == 0:
            break
        if delay_sec > 0:
            time.sleep(delay_sec)

    all_rows.sort(key=lambda r: r[0])
    return all_rows


def fetch_nexon_server_playwright(server: str, max_pages: int = 400) -> list[list]:
    """Fetch ranking pages in a browser after allowing the initial challenge to run."""
    from playwright.sync_api import sync_playwright

    rows: list[list] = []
    seen: set[str] = set()
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(headless=True)
        try:
            page = browser.new_page(locale="ko-KR", user_agent=HEADERS["User-Agent"])
            page.goto(RANKING_URL, wait_until="domcontentloaded", timeout=60000)
            page.wait_for_timeout(5000)
            for number in range(1, max_pages + 1):
                params = urllib.parse.urlencode({"sc": SERVER_CODES[server], "pagesize": 50, "page": number})
                page.goto(f"{RANKING_URL}?{params}", wait_until="domcontentloaded", timeout=60000)
                page.wait_for_timeout(1500)
                parsed = parse_ranking_html(page.content())
                fresh = [row for row in parsed if row[1] not in seen]
                if not fresh:
                    break
                rows.extend(fresh)
                seen.update(row[1] for row in fresh)
        finally:
            browser.close()
    return sorted(rows, key=lambda row: row[0])


def load_hub_template() -> dict:
    if HUB_PATH.exists():
        return json.loads(HUB_PATH.read_text(encoding="utf-8"))
    raise FileNotFoundError(f"Missing seed file {HUB_PATH}; run scripts/generate_eta_seed.py first.")


def recompute_hub(source_tag: str | None = None, top_n: int = 500) -> bool:
    """Rebuild data/eta-hub.json from snapshots in data/eta/snapshots/.
    If no snapshot files exist, preserves the existing seed data untouched.
    """
    if not SNAP_DIR.exists():
        print("INFO: No snapshot directory yet; keeping existing seed data/eta-hub.json.")
        return False

    by_server_dates: dict[str, dict[str, Path]] = {s: {} for s in SERVERS}
    for p in sorted(SNAP_DIR.glob("*.json")):
        m = re.match(r"^(하이아칸|네냐플)_(\d{4}-\d{2}-\d{2})\.json$", p.name)
        if not m:
            continue
        by_server_dates[m.group(1)][m.group(2)] = p

    all_dates = sorted({d for dm in by_server_dates.values() for d in dm})
    if not all_dates:
        print("INFO: No snapshot files found; keeping existing seed data/eta-hub.json.")
        return False

    hub = load_hub_template()
    hub["schemaVersion"] = 1
    if source_tag:
        hub["source"] = source_tag
    hub["updatedAt"] = now_kst_str()
    hub["latestDate"] = all_dates[-1]
    hub["dates"] = all_dates
    hub["totals"] = {s: {} for s in SERVERS}
    hub["rankings"] = {s: {} for s in SERVERS}
    hub["population"] = {s: {} for s in SERVERS}
    hub["movements"] = {s: {} for s in SERVERS}
    hub["breakthroughs"] = {s: {} for s in SERVERS}
    hub["lapisDaily"] = {s: {} for s in SERVERS}

    # Limit stored rankings without limiting the rows used for aggregates.
    full_rank_dates = set(all_dates[-2:])

    for server in SERVERS:
        s_dates = sorted(by_server_dates[server])
        prev_rows: list[list] = []
        prev_date = ""
        for d in s_dates:
            rows = json.loads(by_server_dates[server][d].read_text(encoding="utf-8"))
            hub["totals"][server][d] = len(rows)
            if prev_rows:
                diff = compute_day_diff(prev_rows, rows, d, prev_date, server)
                if d in full_rank_dates:
                    hub["rankings"][server][d] = diff["rankings"][:top_n] if top_n else diff["rankings"]
                hub["population"][server][d] = diff["population"]
                hub["movements"][server][d] = diff["movements"]
                hub["breakthroughs"][server][d] = diff["breakthroughs"]
                hub["lapisDaily"][server][d] = diff["lapisDaily"]
            else:
                if d in full_rank_dates:
                    hub["rankings"][server][d] = [
                        {
                            "rank": int(r[0]), "id": str(r[1]), "code": int(r[2]),
                            "level": int(r[3]), "essence": int(r[4]),
                            "rankDelta": 0, "levelDelta": 0, "essenceDelta": 0, "gain": 0,
                        }
                        for r in rows
                    ][:top_n or None]
                hub["population"][server][d] = compute_population(rows)
                hub["lapisDaily"][server][d] = {"lapis": 0, "ring": 0}
            prev_rows = rows
            prev_date = d

    HUB_PATH.write_text(json.dumps(hub, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    ETA_DIR.mkdir(parents=True, exist_ok=True)
    INDEX_PATH.write_text(
        json.dumps(
            {
                "updatedAt": hub["updatedAt"],
                "latestDate": hub["latestDate"],
                "dates": all_dates,
                "counts": {s: hub["totals"][s] for s in SERVERS},
            },
            ensure_ascii=False,
            indent=2,
        ) + "\n",
        encoding="utf-8",
    )
    print(f"OK: Rebuilt {HUB_PATH} from {len(all_dates)} snapshot dates ({all_dates[0]} ~ {all_dates[-1]}).")
    return True


def run_self_test() -> int:
    fixture = "".join(f"<tr><td>{rank}</td><td>루시안 {uid}</td><td>{lv}</td><td>{ess:,}</td></tr>" for rank, uid, lv, ess in [(1, "9범", 99, 1234), (2, "스팟츠mk2", 88, 567), (3, "아린0", 77, 890)])
    assert parse_ranking_html(fixture) == [[1, "9범", 0, 99, 1234], [2, "스팟츠mk2", 0, 88, 567], [3, "아린0", 0, 77, 890]]
    # 1. Exact cumulative essence check (1 -> 100 == 23,000)
    assert cum_essence(1) == 0
    assert cum_essence(21) == 2000, f"got {cum_essence(21)}"
    assert cum_essence(41) == 4500, f"got {cum_essence(41)}"
    assert cum_essence(61) == 8000, f"got {cum_essence(61)}"
    assert cum_essence(71) == 10500, f"got {cum_essence(71)}"
    assert cum_essence(81) == 13500, f"got {cum_essence(81)}"
    assert cum_essence(100) == 23000, f"got {cum_essence(100)}"

    # 2. Gained essence across breakthrough
    assert compute_gained_essence(20, 50, 21, 30) == 80
    assert compute_gained_essence(90, 100, 91, 20) == 420

    # 3. Breakthrough detection
    assert detect_breakthroughs(20, 21) == ([21], 1, 0)
    assert detect_breakthroughs(40, 41) == ([41], 3, 0)
    assert detect_breakthroughs(90, 91) == ([91], 5, 1)
    assert detect_breakthroughs(20, 41) == ([21, 41], 4, 0)
    assert detect_breakthroughs(15, 20) == ([], 0, 0)

    # 4. Day diff (deltas, rename, entered, left, breakthroughs, population)
    prev = [
        [1, "유저A", 18, 90, 100],
        [2, "유저B", 1, 20, 50],
        [3, "옛닉네임", 14, 40, 700],
        [4, "이탈자", 16, 11, 12],
    ]
    curr = [
        [1, "유저A", 18, 91, 50],   # broke 91 -> 5 lapis, 1 ring, gain = 500-100+50 = 450
        [2, "유저B", 1, 21, 30],    # broke 21 -> 1 lapis, gain = 100-50+30 = 80
        [3, "새닉네임", 14, 40, 765],  # rename match with 옛닉네임 (gain 65)
        [4, "신규유저", 11, 1, 225],   # entered
    ]
    diff = compute_day_diff(prev, curr, "2026-12-22", "2026-12-21", "하이아칸")
    assert diff["lapisDaily"] == {"lapis": 6, "ring": 1}, diff["lapisDaily"]
    assert len(diff["breakthroughs"]) == 2
    assert diff["rankings"][0]["gain"] == 450
    assert diff["rankings"][1]["gain"] == 80
    assert len(diff["movements"]["renamed"]) == 1
    assert diff["movements"]["renamed"][0]["oldId"] == "옛닉네임"
    assert diff["movements"]["renamed"][0]["newId"] == "새닉네임"
    assert [x["id"] for x in diff["movements"]["entered"]] == ["신규유저"]
    assert [x["id"] for x in diff["movements"]["left"]] == ["이탈자"]
    assert diff["population"]["total"] == 4
    assert diff["population"]["byChar"]["18"] == 1
    assert diff["population"]["byCharBand"]["18"][5] == 1  # Lv 91 -> band 5 (91-100)
    assert diff["population"]["byCharBand"]["1"][1] == 1   # Lv 21 -> band 1 (21-40)
    assert diff["population"]["byCharBand"]["11"][0] == 1  # Lv 1  -> band 0 (1-20)

    print("OK: ALL sync_eta_ranking.py self-tests passed.")
    return 0


def main() -> int:
    parser = argparse.ArgumentParser(description="TalesWeaver Eta ranking collector & diff builder")
    parser.add_argument("--fetch-nexon", action="store_true", help="Fetch live rankings from tales.nexon.com")
    parser.add_argument("--use-playwright", action="store_true", help="Fetch with Playwright (also the default for --fetch-nexon)")
    parser.add_argument("--top-n", type=int, default=500, help="Maximum stored rankings per date; 0 means all")
    parser.add_argument("--import-csv", type=Path, help="Import ranking snapshot from CSV file")
    parser.add_argument("--import-html", type=Path, help="Import ranking snapshot from HTML file")
    parser.add_argument("--server", choices=SERVERS, default="하이아칸")
    parser.add_argument("--date", default=today_kst_date(), help="Snapshot date YYYY-MM-DD")
    parser.add_argument("--max-pages", type=int, default=400)
    parser.add_argument("--recompute", action="store_true", help="Rebuild data/eta-hub.json from saved snapshots")
    parser.add_argument("--run-sync", action="store_true", help="Run scripts/sync_data_js.py after updating")
    parser.add_argument("--self-test", action="store_true", help="Run unit self-tests")
    args = parser.parse_args()
    if args.top_n < 0:
        parser.error("--top-n must be non-negative")

    if args.self_test:
        return run_self_test()

    changed = False
    source_tag: str | None = None

    if args.import_csv:
        rows = parse_ranking_csv(args.import_csv)
        if not rows:
            print(f"ERROR: Parsed 0 rows from CSV {args.import_csv}", file=sys.stderr)
            return 1
        out = save_snapshot(args.server, args.date, rows)
        print(f"OK: Imported {len(rows)} rows -> {out}")
        changed = True
        source_tag = "snapshot"

    if args.import_html:
        raw = args.import_html.read_text(encoding="utf-8", errors="ignore")
        rows = parse_ranking_html(raw)
        if not rows:
            print(f"ERROR: Parsed 0 rows from HTML {args.import_html}", file=sys.stderr)
            return 1
        out = save_snapshot(args.server, args.date, rows)
        print(f"OK: Imported {len(rows)} rows -> {out}")
        changed = True
        source_tag = "snapshot"

    if args.fetch_nexon or args.use_playwright:
        fetched_any = False
        for server in SERVERS:
            try:
                rows = fetch_nexon_server_playwright(server, max_pages=args.max_pages)
            except Exception as exc:
                print(f"WARN: [{server}] Playwright failed ({exc}); trying urllib.", file=sys.stderr)
                rows = []
            if not rows:
                print(f"WARN: [{server}] Playwright returned 0 rows; trying urllib.", file=sys.stderr)
                rows = fetch_nexon_server(server, max_pages=args.max_pages)
            if rows:
                out = save_snapshot(server, args.date, rows)
                print(f"OK: Fetched [{server}] {len(rows)} rows -> {out}")
                fetched_any = True
            else:
                print(f"WARN: [{server}] returned 0 rows; existing data preserved.")
        if fetched_any:
            changed = True
            source_tag = "nexon_live"
        else:
            print("WARN: Nexon live fetch yielded no rows. Existing data/eta-hub.json left untouched.")

    if changed or args.recompute:
        recompute_hub(source_tag=source_tag, top_n=args.top_n)

    if args.run_sync and (changed or args.recompute):
        res = subprocess.run([sys.executable, str(ROOT_DIR / "scripts" / "sync_data_js.py")])
        if res.returncode != 0:
            return res.returncode

    return 0


if __name__ == "__main__":
    raise SystemExit(main())
