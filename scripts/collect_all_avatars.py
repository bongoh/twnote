#!/usr/bin/env python3
"""
테일즈위버 로컬 서버용 아바타 시뮬레이터 수집기 (v2 - 65535 이상 ID 누락 수정 + CloudFront 403/429 방어)
"""

import argparse
import concurrent.futures
import http.cookiejar
import json
import sys
import threading
import time
import urllib.error
import urllib.request
from pathlib import Path

BASE = "https://talesdb.xyz"
CDN = f"{BASE}/_cdn/avatar-sim"
HEADERS = {
    "User-Agent": (
        "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) "
        "AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36"
    ),
    "Referer": f"{BASE}/simulator/avatar/",
    "Origin": BASE,
}


def detect_root() -> Path:
    for c in (
        Path.cwd(),
        Path(__file__).resolve().parent,
        Path(__file__).resolve().parent.parent,
        Path.home() / "Downloads" / "tw-db",
    ):
        if (c / "index.html").exists() and (c / "js" / "app.js").exists():
            return c
    return Path.home() / "Downloads" / "tw-db"


def fmt_eta(seconds: float) -> str:
    if seconds <= 0 or seconds > 86400 * 7:
        return "--:--"
    s = int(seconds)
    h, rem = divmod(s, 3600)
    m, sec = divmod(rem, 60)
    return f"{h:d}:{m:02d}:{sec:02d}" if h else f"{m:02d}:{sec:02d}"


def valid_anim(val) -> bool:
    return isinstance(val, int) and val > 0 and val != 65535


def add_anim(val, out: set) -> None:
    if valid_anim(val):
        out.add(val)


class SimDownloader:
    def __init__(self, out_dir: Path, delay: float = 0.08):
        self.out_dir = out_dir
        self.delay = delay
        self.cj = http.cookiejar.CookieJar()
        self._local = threading.local()
        self._pass_lock = threading.Lock()
        self._miss_lock = threading.Lock()
        self.last_pass_at = 0.0
        self.missing_cache_path = out_dir / ".missing_cache.json"
        self.missing_set = set()
        self._load_missing_cache()

    def _load_missing_cache(self) -> None:
        if self.missing_cache_path.exists():
            try:
                arr = json.loads(self.missing_cache_path.read_text(encoding="utf-8"))
                if isinstance(arr, list):
                    self.missing_set = set(arr)
            except Exception:
                pass

    def save_missing_cache(self) -> None:
        try:
            self.missing_cache_path.write_text(
                json.dumps(sorted(self.missing_set), ensure_ascii=False),
                encoding="utf-8",
            )
        except Exception:
            pass

    def _opener(self, reset: bool = False):
        if reset or not hasattr(self._local, "opener"):
            self._local.opener = urllib.request.build_opener(
                urllib.request.HTTPCookieProcessor(self.cj)
            )
        return self._local.opener

    def refresh_pass(self, force: bool = False) -> bool:
        now = time.time()
        if force and (now - self.last_pass_at) < 90:
            return False
        if not force and (now - self.last_pass_at) < 2400:
            return False
        with self._pass_lock:
            now = time.time()
            if force and (now - self.last_pass_at) < 90:
                return False
            if not force and (now - self.last_pass_at) < 2400:
                return False
            req = urllib.request.Request(f"{BASE}/api/sim-pass", headers=HEADERS)
            with self._opener(reset=True).open(req, timeout=20) as r:
                data = json.loads(r.read().decode("utf-8"))
            if not data.get("ok"):
                raise RuntimeError(f"sim-pass rejected: {data}")
            self.last_pass_at = time.time()
            return True

    def fetch_bytes(self, url: str, retries: int = 4) -> bytes:
        self.refresh_pass(force=False)
        last_err = None
        for attempt in range(retries):
            try:
                req = urllib.request.Request(url, headers=HEADERS)
                with self._opener().open(req, timeout=20) as r:
                    return r.read()
            except urllib.error.HTTPError as e:
                last_err = e
                if e.code == 404:
                    raise
                if e.code in (401, 403):
                    if attempt == 0 and self.refresh_pass(force=True):
                        time.sleep(0.5)
                        continue
                    raise
                if e.code == 429:
                    retry_after = e.headers.get("Retry-After") if e.headers else None
                    wait_s = float(retry_after) if (retry_after and retry_after.isdigit()) else min(30.0, (2 ** attempt) * 3.0)
                    time.sleep(wait_s)
                else:
                    time.sleep(min(10.0, (2 ** attempt) * 0.8))
            except (urllib.error.URLError, TimeoutError, OSError) as e:
                last_err = e
                self._opener(reset=True)
                time.sleep(min(10.0, (2 ** attempt) * 1.0))
        raise RuntimeError(f"Failed after {retries} retries: {url} ({last_err})")

    def download_if_missing(self, rel_path: str, url: str, force: bool = False) -> str:
        dest = self.out_dir / rel_path
        if not force and dest.exists() and dest.stat().st_size > 0:
            return "skip"
        if not force and rel_path in self.missing_set:
            return "miss_cached"
        dest.parent.mkdir(parents=True, exist_ok=True)
        tmp = dest.with_suffix(dest.suffix + f".{threading.get_ident()}.part")
        try:
            raw = self.fetch_bytes(url)
            tmp.write_bytes(raw)
            tmp.replace(dest)
        except urllib.error.HTTPError as he:
            if tmp.exists():
                try:
                    tmp.unlink()
                except OSError:
                    pass
            if he.code in (403, 404):
                with self._miss_lock:
                    self.missing_set.add(rel_path)
            raise
        except Exception:
            if tmp.exists():
                try:
                    tmp.unlink()
                except OSError:
                    pass
            raise
        if self.delay > 0:
            time.sleep(self.delay)
        return "ok"


def collect_exact_char_anims(ch_meta: dict, c_data: dict, boot: dict, essential_only: bool, weapon_sample: int, hair_sample: int, out: set) -> None:
    ci = int(ch_meta["idx"])
    extras = boot.get("extras") or {}
    transforms = extras.get("transforms") or {}
    vehicles = extras.get("vehicles") or {}
    footprints = extras.get("footprints") or {}

    add_anim(ch_meta.get("body"), out)
    lk = ch_meta.get("look") or {}
    if isinstance(lk, dict):
        add_anim(lk.get("body"), out)
        for a in (lk.get("head") or []):
            add_anim(a, out)
    for wb in (c_data.get("weapon_body") or {}).values():
        add_anim(wb, out)

    face_c = ((boot.get("facedye") or {}).get("chars") or {}).get(str(ci))
    if isinstance(face_c, dict):
        add_anim(face_c.get("lip"), out)
        for a in (face_c.get("eyes") or {}).values():
            add_anim(a, out)

    def_hair = ch_meta.get("default_hair")
    hairs = c_data.get("hair") or []
    picked_hairs = []
    if essential_only:
        for h in hairs:
            if h.get("id") == def_hair:
                picked_hairs.append(h)
        for h in hairs:
            if h.get("id") != def_hair and len(picked_hairs) < (1 + hair_sample):
                picked_hairs.append(h)
    else:
        picked_hairs = hairs
    for h in picked_hairs:
        for a in (h.get("anims") or []):
            add_anim(a, out)

    items = c_data.get("items") or []
    if essential_only:
        picked_items = []
        per_slot_cap = {"weapon": weapon_sample, "sub": 4, "head": 4, "face": 3, "body": 4, "back": 4, "costume": 4}
        slot_counts = {}
        for it in items:
            if it.get("pair"):
                continue
            sl = it.get("slot") or ""
            cap = per_slot_cap.get(sl, 0)
            if cap > 0 and slot_counts.get(sl, 0) < cap:
                picked_items.append(it)
                slot_counts[sl] = slot_counts.get(sl, 0) + 1
    else:
        picked_items = items

    for it in picked_items:
        iid = str(it.get("id"))
        for a in (it.get("anims") or []):
            add_anim(a, out)
        tr = transforms.get(iid)
        if isinstance(tr, dict):
            for k in ("anim", "bald", "effect", "under", "deco", "deco_under"):
                add_anim(tr.get(k), out)
        vh = vehicles.get(iid)
        if isinstance(vh, dict):
            alt = (vh.get("alt") or {}).get(str(ci))
            if alt and str(alt) in vehicles:
                vh = vehicles[str(alt)]
            for g in (vh.get("groups") or []):
                for k in ("rider", "vehicle", "effect"):
                    arr = g.get(k)
                    if isinstance(arr, list) and arr:
                        add_anim(arr[0], out)
        add_anim(footprints.get(iid), out)


def collect_icon_sheet_tasks(ci: int, c_data: dict, idx: dict, img_ext: str, tasks: list) -> None:
    icon_map = c_data.get("iconMap")
    if not isinstance(icon_map, dict):
        return
    per_sheet = int((idx.get("icon") or {}).get("per_sheet") or 256)
    istamp = int(icon_map.get("stamp") or 0)
    for kind, keys in (("i", ("i", "items")), ("h", ("h", "hair"))):
        arr = None
        for k in keys:
            if k in icon_map and icon_map[k]:
                arr = icon_map[k]
                break
        if not arr:
            continue
        vals = arr.values() if isinstance(arr, dict) else arr
        max_k = -1
        for v in vals:
            if isinstance(v, int) and v > max_k:
                max_k = v
            elif isinstance(v, (list, tuple)) and len(v) > 0 and isinstance(v[0], int) and v[0] > max_k:
                max_k = v[0]
        if max_k >= 0:
            for sidx in range((max_k // per_sheet) + 1):
                irel = f"icons/{ci}/{kind}{sidx}{img_ext}"
                tasks.append((irel, f"{CDN}/{irel}?v={istamp}"))


def run_batch(dl: SimDownloader, tasks: list, label: str, workers: int) -> dict:
    stats = {"ok": 0, "skip": 0, "miss": 0, "net_err": 0}
    total = len(tasks)
    if total == 0:
        print(f"[{label}] 대상 0건")
        return stats

    pending_est = sum(1 for rel, _ in tasks if not (dl.out_dir / rel).exists() and rel not in dl.missing_set)
    print(f"\n[{label}] 전체 {total:,}건 | 이미 보유: {total - pending_est:,}건 | 신규 대상: {pending_est:,}건 (workers={workers}, delay={dl.delay}s)")
    if pending_est == 0:
        stats["skip"] = total
        return stats

    t0 = time.time()

    def work(item):
        rel, url = item
        try:
            st = dl.download_if_missing(rel, url)
            return ("miss" if st == "miss_cached" else st), rel, ""
        except urllib.error.HTTPError as e:
            if e.code in (403, 404):
                return "miss", rel, f"HTTP {e.code}"
            return "net_err", rel, f"HTTP {e.code}"
        except Exception as e:
            return "net_err", rel, str(e)

    done = 0
    warn_shown = 0
    with concurrent.futures.ThreadPoolExecutor(max_workers=workers) as ex:
        for st, rel, msg in ex.map(work, tasks):
            stats[st] += 1
            done += 1
            if st == "net_err" and warn_shown < 10:
                warn_shown += 1
                print(f"  [WARN] {rel}: {msg}")
            if done % 200 == 0 or done == total:
                elapsed = max(0.01, time.time() - t0)
                attempted = stats["ok"] + stats["miss"] + stats["net_err"]
                rem = max(0, pending_est - attempted)
                speed = attempted / elapsed if attempted > 0 else 0.0
                print(
                    f"  [{label}] {done:,}/{total:,} ({done / total * 100:5.1f}%) | "
                    f"신규={stats['ok']:,} skip={stats['skip']:,} 미존재(403/404)={stats['miss']:,} err={stats['net_err']:,} | "
                    f"{speed:.1f}/s | ETA {fmt_eta(rem / speed if speed > 0 else 0)}"
                )
    dl.save_missing_cache()
    return stats


def main() -> int:
    parser = argparse.ArgumentParser(description="로컬 서버용 테일즈위버 아바타 에셋 수집기 v2 (65535+ ID 지원)")
    parser.add_argument("--out", default="", help="저장 폴더 (기본: <tw-db>/tmp_avatar_dump)")
    parser.add_argument("--chars", default="all", help="캐릭터 idx 콤마 구분 또는 'all'")
    parser.add_argument("--essential", action="store_true", help="19캐릭터 바디+기본/인기헤어+얼굴+대표무기만 초고속 우선 수집")
    parser.add_argument("--weapon-sample", type=int, default=12, help="--essential 시 캐릭터당 무기 수집 수 (기본: 12)")
    parser.add_argument("--hair-sample", type=int, default=8, help="--essential 시 캐릭터당 추가 헤어 수집 수 (기본: 8)")
    parser.add_argument("--workers", type=int, default=3, help="동시 스레드 수 (429 방지 기본: 3)")
    parser.add_argument("--delay", type=float, default=0.12, help="요청 간 대기 초 (429 방지 기본: 0.12)")
    parser.add_argument("--clear-miss-cache", action="store_true", help="미존재(403/404) 캐시 초기화 후 재시도")
    args = parser.parse_args()

    root = detect_root()
    out_dir = Path(args.out) if args.out else (root / "tmp_avatar_dump")
    out_dir.mkdir(parents=True, exist_ok=True)
    if args.clear_miss_cache and (out_dir / ".missing_cache.json").exists():
        (out_dir / ".missing_cache.json").unlink()

    print(f"프로젝트 경로: {root}")
    print(f"저장 경로    : {out_dir}")
    print(f"모드         : {'필수 우선 (--essential)' if args.essential else '전체 (--all)'}")

    dl = SimDownloader(out_dir, delay=args.delay)
    dl.refresh_pass(force=True)

    ver_raw = dl.fetch_bytes(f"{CDN}/version.json?cg=2")
    (out_dir / "version.json").write_bytes(ver_raw)
    stamp = int(json.loads(ver_raw.decode("utf-8")).get("stamp", 0))
    dl.download_if_missing("boot.json", f"{CDN}/boot.json?v={stamp}&cg=2")
    boot = json.loads((out_dir / "boot.json").read_text(encoding="utf-8"))

    idx = boot.get("index") or {}
    img_ext = idx.get("img_ext") or ".webp"
    chars_meta = idx.get("chars") or []

    if args.chars.strip().lower() == "all":
        target_chars = chars_meta
    else:
        wanted = {int(x.strip()) for x in args.chars.split(",") if x.strip().isdigit()}
        target_chars = [c for c in chars_meta if c.get("idx") in wanted]

    anim_ids = set()
    icon_tasks = []

    for ch in target_chars:
        ci = int(ch["idx"])
        rel = f"chars/{ci}.json"
        dl.download_if_missing(rel, f"{CDN}/{rel}?v={stamp}&cg=2")
        c_data = json.loads((out_dir / rel).read_text(encoding="utf-8"))
        collect_exact_char_anims(ch, c_data, boot, args.essential, args.weapon_sample, args.hair_sample, anim_ids)
        collect_icon_sheet_tasks(ci, c_data, idx, img_ext, icon_tasks)

    anim_tasks = [(f"anim/{aid}.json", f"{CDN}/anim/{aid}.json?v={stamp}&cg=2") for aid in sorted(anim_ids)]
    anim_stats = run_batch(dl, anim_tasks, "1/4 anim JSON", args.workers)

    dye_tex_all = set()
    for dk in ("hairdye", "costumedye", "basedye", "facedye"):
        for t in (boot.get(dk) or {}).get("tex") or []:
            if isinstance(t, int) and t > 0:
                dye_tex_all.add(t)

    tex_ids = set()
    for aid in sorted(anim_ids):
        ap = out_dir / "anim" / f"{aid}.json"
        if not ap.exists():
            continue
        try:
            aj = json.loads(ap.read_text(encoding="utf-8"))
            for tk in (aj.get("t") or {}).keys():
                if str(tk).isdigit():
                    tex_ids.add(int(tk))
        except Exception:
            pass

    needed_idx_ids = sorted(tex_ids & dye_tex_all)
    tex_tasks = [(f"tex/{tid}{img_ext}", f"{CDN}/tex/{tid}{img_ext}?v={stamp}&cg=2") for tid in sorted(tex_ids)]
    idx_tasks = [(f"tex/{tid}.idx{img_ext}", f"{CDN}/tex/{tid}.idx{img_ext}?v={stamp}&cg=2") for tid in needed_idx_ids]

    tex_stats = run_batch(dl, tex_tasks, "2/4 tex WebP", args.workers)
    idx_stats = run_batch(dl, idx_tasks, "3/4 tex.idx 염색맵", args.workers)
    icon_stats = run_batch(dl, sorted(set(icon_tasks)), "4/4 icons 시트", args.workers)

    print(
        f"\nDONE | anim 신규={anim_stats['ok']:,}, tex 신규={tex_stats['ok']:,}, "
        f"idx 신규={idx_stats['ok']:,}, icons 신규={icon_stats['ok']:,}"
    )
    return 0


if __name__ == "__main__":
    try:
        raise SystemExit(main())
    except KeyboardInterrupt:
        print("\n⏸️ 중단됨 (지금까지 받은 파일은 저장됨, 재실행 시 이어받기)")
        raise SystemExit(130)
