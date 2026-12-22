#!/usr/bin/env python3
"""Self-hosted sync script for TalesWeaver events, updates, cosmetics & avatar sprites.

Designed for Synology NAS Task Scheduler / cron / local server operation.
Downloads all banner images locally into assets/images/events/ so the web app
never hotlinks external CDNs.

Examples:
  python3 scripts/sync_nexon_updates.py --scan-assets --run-sync
  python3 scripts/sync_nexon_updates.py --fetch-nexon --run-sync
  python3 scripts/sync_nexon_updates.py --add-update --kind live --date 2026-12-24 --title "크리스마스 패치" --summary "내용" --run-sync
"""

from __future__ import annotations

import argparse
import json
import re
import subprocess
import sys
import urllib.request
from datetime import datetime, timedelta, timezone
from pathlib import Path

ROOT_DIR = Path(__file__).resolve().parent.parent
DATA_DIR = ROOT_DIR / "data"
IMG_DIR = ROOT_DIR / "assets" / "images"
EVENTS_IMG_DIR = IMG_DIR / "events"
SPRITES_DIR = IMG_DIR / "avatar_sim" / "sprites"

KST = timezone(timedelta(hours=9))
IMG_EXTS = {".png", ".webp", ".jpg", ".jpeg", ".gif"}
HEADERS = {"User-Agent": "Mozilla/5.0 (compatible; tw-db-selfhost-sync/1.0)"}


def now_kst_iso() -> str:
    return datetime.now(KST).strftime("%Y-%m-%dT%H:%M:%S+09:00")


def today_kst_date() -> str:
    return datetime.now(KST).strftime("%Y-%m-%d")


def sanitize_filename(name: str) -> str:
    s = re.sub(r"\s+", "_", (name or "").strip())
    s = re.sub(r'[%#,/\\?:*"<>|]+', "", s)
    return s[:64].strip("._") or "asset"


def load_json(path: Path, default: dict) -> dict:
    if path.exists():
        return json.loads(path.read_text(encoding="utf-8"))
    return default


def save_json(path: Path, obj: dict) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(obj, ensure_ascii=False, indent=2), encoding="utf-8")


def download_image_local(url: str, stem: str) -> str:
    """Download an image URL into assets/images/events/ and return local relative path."""
    if not url or not url.startswith(("http://", "https://")):
        return ""
    EVENTS_IMG_DIR.mkdir(parents=True, exist_ok=True)
    ext_m = re.search(r"\.(jpg|jpeg|png|webp|gif)(?:\?|$)", url, re.I)
    ext = ext_m.group(1).lower() if ext_m else "jpg"
    if ext == "jpeg":
        ext = "jpg"
    fname = f"{sanitize_filename(stem)}.{ext}"
    dest = EVENTS_IMG_DIR / fname
    try:
        req = urllib.request.Request(url, headers=HEADERS)
        with urllib.request.urlopen(req, timeout=15) as resp:
            dest.write_bytes(resp.read())
        return f"events/{fname}"
    except Exception as exc:
        print(f"WARN: Failed to download banner {url}: {exc}", file=sys.stderr)
        return ""


def fetch_nexon_board() -> dict:
    """Fetch latest Event & Update listings from official TalesWeaver news pages."""
    ev_path = DATA_DIR / "events-updates.json"
    data = load_json(
        ev_path,
        {"schemaVersion": 1, "updatedAt": today_kst_date(), "syncStatus": {}, "events": [], "updates": []},
    )
    existing_ev_ids = {e.get("id") for e in data.get("events", [])}
    existing_upd_ids = {u.get("id") for u in data.get("updates", [])}
    added_events = 0
    added_updates = 0

    # Events list
    try:
        req = urllib.request.Request("https://tales.nexon.com/News/Event", headers=HEADERS)
        with urllib.request.urlopen(req, timeout=15) as resp:
            page = resp.read().decode("utf-8", errors="ignore")
        for m in re.finditer(r'href="(/News/Event/(\d+))"[^>]*>(.*?)</a>', page, re.S):
            rel_url, num, body = m.group(1), m.group(2), m.group(3)
            ev_id = f"ev_{num}"
            if ev_id in existing_ev_ids:
                continue
            title_m = re.search(r'<[^>]*class="[^"]*tit[^"]*"[^>]*>(.*?)</', body, re.S)
            title = re.sub(r"<[^>]+>", "", title_m.group(1) if title_m else body).strip()
            title = re.sub(r"\s+", " ", title)[:80]
            if not title:
                continue
            date_m = re.search(r"(\d{4})[.-](\d{2})[.-](\d{2})\s*~\s*(\d{4})[.-](\d{2})[.-](\d{2})", body)
            if date_m:
                start_d = f"{date_m.group(1)}-{date_m.group(2)}-{date_m.group(3)}"
                end_d = f"{date_m.group(4)}-{date_m.group(5)}-{date_m.group(6)}"
            else:
                start_d = today_kst_date()
                end_d = today_kst_date()
            img_m = re.search(r'<img[^>]+src="([^"]+)"', body)
            banner_url = img_m.group(1) if img_m else ""
            if banner_url.startswith("//"):
                banner_url = "https:" + banner_url
            local_banner = download_image_local(banner_url, f"ev_{num}_{title}") if banner_url else ""
            data.setdefault("events", []).append({
                "id": ev_id,
                "title": title,
                "startDate": start_d,
                "endDate": end_d,
                "isLongTerm": False,
                "category": "시즌",
                "colorIndex": (len(data["events"]) % 6) + 1,
                "banner": local_banner,
                "officialUrl": f"https://tales.nexon.com{rel_url}",
                "summary": f"{title} ({start_d} ~ {end_d})",
            })
            existing_ev_ids.add(ev_id)
            added_events += 1
    except Exception as exc:
        print(f"WARN: Event fetch skipped ({exc})", file=sys.stderr)

    # Updates list
    try:
        req = urllib.request.Request("https://tales.nexon.com/News/Update", headers=HEADERS)
        with urllib.request.urlopen(req, timeout=15) as resp:
            page = resp.read().decode("utf-8", errors="ignore")
        for m in re.finditer(r'href="(/News/Update/(\d+))"[^>]*>(.*?)</a>', page, re.S):
            rel_url, num, body = m.group(1), m.group(2), m.group(3)
            upd_id = f"upd_live_{num}"
            if upd_id in existing_upd_ids:
                continue
            title = re.sub(r"<[^>]+>", " ", body)
            title = re.sub(r"\s+", " ", title).strip()[:120]
            if not title:
                continue
            date_m = re.search(r"(\d{4})[.-](\d{2})[.-](\d{2})", body)
            u_date = f"{date_m.group(1)}-{date_m.group(2)}-{date_m.group(3)}" if date_m else today_kst_date()
            data.setdefault("updates", []).insert(0, {
                "id": upd_id,
                "kind": "test" if "테스트" in title else ("ver" if "Ver" in title else "live"),
                "date": u_date,
                "version": "공식 공지",
                "title": title,
                "isNew": True,
                "tags": ["공식 패치"],
                "summary": "공식 홈페이지 업데이트 목록에서 자동 수집된 항목입니다.",
                "highlights": [],
                "officialUrl": f"https://tales.nexon.com{rel_url}",
            })
            existing_upd_ids.add(upd_id)
            added_updates += 1
    except Exception as exc:
        print(f"WARN: Update fetch skipped ({exc})", file=sys.stderr)

    if added_events or added_updates:
        data["updates"].insert(0, {
            "id": f"upd_site_sync_{datetime.now(KST).strftime('%Y%m%d_%H%M')}",
            "kind": "site",
            "date": today_kst_date(),
            "version": "자동 동기화",
            "title": f"정기 동기화 완료 (신규 이벤트 {added_events}건, 업데이트 {added_updates}건)",
            "isNew": True,
            "tags": ["자동 동기화"],
            "summary": "로컬 서버 동기화 스크립트가 신규 공식 공지 및 로컬 배너 이미지를 반영했습니다.",
            "highlights": [],
            "officialUrl": "",
        })

    data["updatedAt"] = today_kst_date()
    data["syncStatus"] = {
        "lastSyncedAt": now_kst_iso(),
        "source": "공식 공지 자동 동기화",
        "totalEvents": len(data.get("events", [])),
        "totalUpdates": len(data.get("updates", [])),
    }
    save_json(ev_path, data)
    return {"addedEvents": added_events, "addedUpdates": added_updates}


def scan_assets() -> dict:
    """Scan local dropped assets for cosmetics DB and avatar simulator sprite sheets."""
    cos_path = DATA_DIR / "cosmetics.json"
    cos = load_json(cos_path, {"schemaVersion": 1, "updatedAt": today_kst_date(), "meta": {}, "avatar": [], "ext_weapon": [], "hair": [], "ext_costume": []})
    cos_added = 0
    for tab_key in ("avatar", "ext_weapon", "ext_costume", "hair"):
        folder = IMG_DIR / tab_key
        if not folder.exists():
            continue
        known = {r.get("icon", "") for r in cos.get(tab_key, [])}
        idx = len(cos.get(tab_key, [])) + 1
        for p in sorted(folder.iterdir()):
            if not p.is_file() or p.suffix.lower() not in IMG_EXTS:
                continue
            rel = f"{tab_key}/{p.name}"
            if rel in known:
                continue
            rec = {
                "id": f"{tab_key[:2]}_local_{idx:04d}",
                "name": p.stem.replace("_", " ").strip(),
                "source": "로컬 추가 리소스",
                "isNew": True,
                "isHidden": False,
                "icon": rel,
            }
            if tab_key == "avatar":
                rec.update({"slot": "투구", "prob": "", "extraSourceCount": 0, "simSlot": "head"})
            elif tab_key == "ext_weapon":
                rec.update({"weaponType": "기타", "characters": [], "simSlot": "weapon_av"})
            elif tab_key == "hair":
                rec.update({"kind": "공용", "characters": ["전체"], "prob": "", "extraSourceCount": 0, "simSlot": "hair"})
            elif tab_key == "ext_costume":
                rec.update({"characters": ["전체"], "simSlot": "costume"})
            cos.setdefault(tab_key, []).append(rec)
            idx += 1
            cos_added += 1
    if cos_added:
        cos["updatedAt"] = today_kst_date()
        save_json(cos_path, cos)

    # Scan sprite sheets: assets/images/avatar_sim/sprites/<charId>/<slot>/<itemId>/<frame>.png
    man_path = DATA_DIR / "avatar-sim-manifest.json"
    man = load_json(man_path, {})
    sprite_added = 0
    if man and SPRITES_DIR.exists():
        custom = man.setdefault("customSprites", {})
        for char_dir in sorted(SPRITES_DIR.iterdir()):
            if not char_dir.is_dir():
                continue
            for slot_dir in sorted(char_dir.iterdir()):
                if not slot_dir.is_dir():
                    continue
                for item_dir in sorted(slot_dir.iterdir()):
                    if not item_dir.is_dir():
                        continue
                    frames = [
                        f"avatar_sim/sprites/{char_dir.name}/{slot_dir.name}/{item_dir.name}/{fp.name}"
                        for fp in sorted(item_dir.iterdir())
                        if fp.is_file() and fp.suffix.lower() in IMG_EXTS
                    ]
                    if not frames:
                        continue
                    key = f"{char_dir.name}/{slot_dir.name}/{item_dir.name}"
                    if key not in custom or custom[key].get("frames") != frames:
                        custom[key] = {"frames": frames, "offsetX": 0, "offsetY": 0, "fps": 8}
                        sprite_added += 1
        if sprite_added:
            man["updatedAt"] = today_kst_date()
            save_json(man_path, man)

    return {"cosmeticsAdded": cos_added, "spritesAdded": sprite_added}


def add_manual_update(args: argparse.Namespace) -> None:
    ev_path = DATA_DIR / "events-updates.json"
    data = load_json(ev_path, {"schemaVersion": 1, "updatedAt": today_kst_date(), "syncStatus": {}, "events": [], "updates": []})
    entry = {
        "id": f"upd_{args.kind}_{datetime.now(KST).strftime('%Y%m%d_%H%M%S')}",
        "kind": args.kind,
        "date": args.date or today_kst_date(),
        "version": args.version or "",
        "title": args.title,
        "isNew": True,
        "tags": [t.strip() for t in (args.tags or "").split(",") if t.strip()],
        "summary": args.summary or "",
        "highlights": [h.strip() for h in (args.highlights or "").split("|") if h.strip()],
        "officialUrl": args.url or "",
    }
    data.setdefault("updates", []).insert(0, entry)
    data["updatedAt"] = today_kst_date()
    data["syncStatus"] = {
        "lastSyncedAt": now_kst_iso(),
        "source": "수동 CLI 등록",
        "totalEvents": len(data.get("events", [])),
        "totalUpdates": len(data.get("updates", [])),
    }
    save_json(ev_path, data)
    print(f"OK: Added update '{entry['title']}'")


def add_manual_event(args: argparse.Namespace) -> None:
    ev_path = DATA_DIR / "events-updates.json"
    data = load_json(ev_path, {"schemaVersion": 1, "updatedAt": today_kst_date(), "syncStatus": {}, "events": [], "updates": []})
    entry = {
        "id": f"ev_manual_{datetime.now(KST).strftime('%Y%m%d_%H%M%S')}",
        "title": args.title,
        "startDate": args.start_date or today_kst_date(),
        "endDate": args.end_date or today_kst_date(),
        "isLongTerm": bool(args.long_term),
        "category": args.category or ("상시" if args.long_term else "시즌"),
        "colorIndex": (len(data.get("events", [])) % 6) + 1,
        "banner": "",
        "officialUrl": args.url or "",
        "summary": args.summary or "",
    }
    data.setdefault("events", []).append(entry)
    data["updatedAt"] = today_kst_date()
    data["syncStatus"] = {
        "lastSyncedAt": now_kst_iso(),
        "source": "수동 CLI 등록",
        "totalEvents": len(data.get("events", [])),
        "totalUpdates": len(data.get("updates", [])),
    }
    save_json(ev_path, data)
    print(f"OK: Added event '{entry['title']}'")


def main() -> int:
    parser = argparse.ArgumentParser(description="Self-hosted sync tool for tw-db")
    parser.add_argument("--fetch-nexon", action="store_true", help="Fetch latest events/updates & download banners locally")
    parser.add_argument("--scan-assets", action="store_true", help="Scan dropped local cosmetic images & avatar sprite frames")
    parser.add_argument("--add-update", action="store_true")
    parser.add_argument("--add-event", action="store_true")
    parser.add_argument("--kind", default="live", choices=["live", "test", "ver", "site"])
    parser.add_argument("--date", default="")
    parser.add_argument("--start-date", default="")
    parser.add_argument("--end-date", default="")
    parser.add_argument("--long-term", action="store_true")
    parser.add_argument("--category", default="")
    parser.add_argument("--version", default="")
    parser.add_argument("--title", default="")
    parser.add_argument("--tags", default="")
    parser.add_argument("--summary", default="")
    parser.add_argument("--highlights", default="")
    parser.add_argument("--url", default="")
    parser.add_argument("--run-sync", action="store_true", help="Run scripts/sync_data_js.py after updates")
    args = parser.parse_args()

    if args.fetch_nexon:
        res = fetch_nexon_board()
        print(f"[fetch-nexon] +{res['addedEvents']} events, +{res['addedUpdates']} updates")

    if args.scan_assets:
        res = scan_assets()
        print(f"[scan-assets] +{res['cosmeticsAdded']} cosmetics, +{res['spritesAdded']} sprite sets")

    if args.add_update:
        if not args.title:
            print("ERROR: --title required for --add-update", file=sys.stderr)
            return 1
        add_manual_update(args)

    if args.add_event:
        if not args.title:
            print("ERROR: --title required for --add-event", file=sys.stderr)
            return 1
        add_manual_event(args)

    if args.run_sync:
        rc = subprocess.call([sys.executable, str(ROOT_DIR / "scripts" / "sync_data_js.py")])
        if rc != 0:
            return rc

    return 0


if __name__ == "__main__":
    raise SystemExit(main())
