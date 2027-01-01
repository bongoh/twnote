#!/usr/bin/env python3
"""Resume-capable multi-threaded avatar-sim asset downloader (preserves original manifest)."""
import argparse
import concurrent.futures
import http.cookiejar
import json
import threading
import time
import urllib.error
import urllib.request
from pathlib import Path

BASE = "https://talesdb.xyz"
CDN = f"{BASE}/_cdn/avatar-sim"
HEADERS = {
    "User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
    "Referer": f"{BASE}/simulator/avatar/",
    "Origin": BASE,
}


class SimDownloader:
    def __init__(self, out_dir: Path, delay: float = 0.05):
        self.out_dir = out_dir
        self.delay = delay
        self.cj = http.cookiejar.CookieJar()
        self._local = threading.local()
        self._pass_lock = threading.Lock()
        self.last_pass_at = 0.0

    def _opener(self, reset: bool = False):
        if reset or not hasattr(self._local, "opener"):
            self._local.opener = urllib.request.build_opener(urllib.request.HTTPCookieProcessor(self.cj))
        return self._local.opener

    def refresh_pass(self, force: bool = False) -> None:
        now = time.time()
        if not force and (now - self.last_pass_at) < 2400:
            return
        with self._pass_lock:
            now = time.time()
            if not force and (now - self.last_pass_at) < 2400:
                return
            req = urllib.request.Request(f"{BASE}/api/sim-pass", headers=HEADERS)
            with self._opener(reset=force).open(req, timeout=20) as r:
                data = json.loads(r.read().decode("utf-8"))
            if not data.get("ok"):
                raise RuntimeError(f"sim-pass rejected: {data}")
            self.last_pass_at = time.time()

    def fetch_bytes(self, url: str, retries: int = 6) -> bytes:
        self.refresh_pass(force=False)
        last_err = None
        for attempt in range(retries):
            try:
                req = urllib.request.Request(url, headers=HEADERS)
                with self._opener().open(req, timeout=18) as r:
                    return r.read()
            except urllib.error.HTTPError as e:
                last_err = e
                if e.code in (401, 403):
                    self.refresh_pass(force=True)
                elif e.code == 404:
                    raise
                time.sleep(min(8.0, (2 ** attempt) * 0.5))
            except (urllib.error.URLError, TimeoutError, OSError) as e:
                last_err = e
                self._opener(reset=True)
                if attempt >= 2:
                    self.refresh_pass(force=True)
                time.sleep(min(10.0, (2 ** attempt) * 0.8))
        raise RuntimeError(f"Failed after {retries} retries: {url} ({last_err})")

    def download_if_missing(self, rel_path: str, url: str) -> str:
        dest = self.out_dir / rel_path
        if dest.exists() and dest.stat().st_size > 0:
            return "skip"
        dest.parent.mkdir(parents=True, exist_ok=True)
        tmp = dest.with_suffix(dest.suffix + f".{threading.get_ident()}.part")
        raw = self.fetch_bytes(url)
        tmp.write_bytes(raw)
        tmp.replace(dest)
        if self.delay > 0:
            time.sleep(self.delay)
        return "ok"


def collect_anim_ids(obj, out: set) -> None:
    if isinstance(obj, dict):
        for k, v in obj.items():
            if k in ("anims", "anim", "body"):
                if isinstance(v, int) and v > 0:
                    out.add(v)
                elif isinstance(v, list):
                    for x in v:
                        if isinstance(x, int) and x > 0:
                            out.add(x)
            collect_anim_ids(v, out)
    elif isinstance(obj, list):
        for x in obj:
            collect_anim_ids(x, out)


def run_batch(dl: SimDownloader, tasks: list, label: str, workers: int) -> dict:
    stats = {"ok": 0, "skip": 0, "err404": 0, "net_err": 0}
    total = len(tasks)
    if total == 0:
        return stats
    print(f"[{label}] 총 {total:,}건 시작 (workers={workers})")

    def work(item):
        rel, url = item
        try:
            return dl.download_if_missing(rel, url), rel, ""
        except urllib.error.HTTPError as e:
            return ("err404" if e.code == 404 else "net_err"), rel, f"HTTP {e.code}"
        except Exception as e:
            return "net_err", rel, str(e)

    done = 0
    with concurrent.futures.ThreadPoolExecutor(max_workers=workers) as ex:
        for st, rel, msg in ex.map(work, tasks):
            stats[st] += 1
            done += 1
            if st == "net_err" and stats["net_err"] <= 10:
                print(f"  [WARN {rel}] {msg}")
            if done % 400 == 0 or done == total:
                print(f"  [{label}] {done:,}/{total:,} (ok={stats['ok']}, skip={stats['skip']}, 404={stats['err404']}, err={stats['net_err']})")
    return stats


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--out", default="tmp_avatar_dump")
    parser.add_argument("--chars", default="11", help="Comma-separated indices or 'all'")
    parser.add_argument("--workers", type=int, default=4)
    parser.add_argument("--delay", type=float, default=0.05)
    args = parser.parse_args()

    out_dir = Path(args.out)
    out_dir.mkdir(parents=True, exist_ok=True)
    dl = SimDownloader(out_dir, delay=args.delay)
    dl.refresh_pass(force=True)

    ver = json.loads(dl.fetch_bytes(f"{CDN}/version.json?cg=2").decode("utf-8"))
    stamp = int(ver.get("stamp", 0))
    boot_path = out_dir / "boot.json"
    if not boot_path.exists():
        boot_path.write_bytes(dl.fetch_bytes(f"{CDN}/boot.json?v={stamp}&cg=2"))
    boot = json.loads(boot_path.read_text(encoding="utf-8"))

    idx = boot.get("index") or {}
    img_ext = idx.get("img_ext") or ".webp"
    chars_meta = idx.get("chars") or []

    if args.chars.strip().lower() == "all":
        target_chars = chars_meta
    else:
        wanted = {int(x.strip()) for x in args.chars.split(",") if x.strip().isdigit()}
        target_chars = [c for c in chars_meta if c.get("idx") in wanted]

    anim_ids = set(x for x in (idx.get("generic_anims") or []) if isinstance(x, int) and x > 0)
    char_entries = []
    icon_tasks = []

    for ch in target_chars:
        ci = int(ch["idx"])
        rel = f"chars/{ci}.json"
        dl.download_if_missing(rel, f"{CDN}/{rel}?v={stamp}&cg=2")
        c_data = json.loads((out_dir / rel).read_text(encoding="utf-8"))
        if isinstance(ch.get("body"), int) and ch["body"] > 0:
            anim_ids.add(ch["body"])
        collect_anim_ids(c_data, anim_ids)
        char_entries.append({
            "idx": ci,
            "name": ch.get("name", ""),
            "body": ch.get("body"),
            "defaultHair": ch.get("default_hair"),
            "itemsCount": len(c_data.get("items") or []),
            "hairCount": len(c_data.get("hair") or []),
        })
        # 캐릭터별 아이콘 시트 수집
        icon_map = c_data.get("iconMap") or {}
        per_sheet = int((idx.get("icon") or {}).get("per_sheet") or 256)
        istamp = int(icon_map.get("stamp") or 0)
        for kind, key in (("i", "i"), ("h", "h")):
            arr = icon_map.get(key)
            if isinstance(arr, (list, dict)) and len(arr) > 0:
                max_k = max((int(v) for v in (arr.values() if isinstance(arr, dict) else arr) if isinstance(v, int)), default=-1)
                n_sheets = (max_k // per_sheet) + 1 if max_k >= 0 else 0
                for sidx in range(n_sheets):
                    irel = f"icons/{ci}/{kind}{sidx}{img_ext}"
                    icon_tasks.append((irel, f"{CDN}/{irel}?v={istamp}"))

    # 1) anim/*.json 다운로드
    anim_tasks = [(f"anim/{aid}.json", f"{CDN}/anim/{aid}.json?v={stamp}&cg=2") for aid in sorted(anim_ids)]
    anim_stats = run_batch(dl, anim_tasks, "anim", args.workers)

    # 2) anim/*.json 안의 't' 키에서 모든 tex ID 수집 + boot.json 염색용 dye_tex 분리
    dye_tex_ids = set()
    for dk in ("hairdye", "costumedye", "basedye", "facedye"):
        for t in (boot.get(dk) or {}).get("tex") or []:
            if isinstance(t, int) and t > 0:
                dye_tex_ids.add(t)

    all_tex_ids = set(dye_tex_ids)
    for aid in sorted(anim_ids):
        ap = out_dir / "anim" / f"{aid}.json"
        if not ap.exists():
            continue
        try:
            aj = json.loads(ap.read_text(encoding="utf-8"))
            t_dict = aj.get("t")
            if isinstance(t_dict, dict):
                for tk in t_dict.keys():
                    if str(tk).isdigit():
                        all_tex_ids.add(int(tk))
        except Exception:
            pass

    # 3) tex/*.webp + (염색 대상만) tex/*.idx.webp 다운로드
    tex_tasks = [(f"tex/{tid}{img_ext}", f"{CDN}/tex/{tid}{img_ext}?v={stamp}&cg=2") for tid in sorted(all_tex_ids)]
    idx_tasks = [(f"tex/{tid}.idx{img_ext}", f"{CDN}/tex/{tid}.idx{img_ext}?v={stamp}&cg=2") for tid in sorted(dye_tex_ids)]

    tex_stats = run_batch(dl, tex_tasks, "tex", args.workers)
    idx_stats = run_batch(dl, idx_tasks, "tex.idx", args.workers)
    icon_stats = run_batch(dl, sorted(set(icon_tasks)), "icons", args.workers)

    summary = {
        "stamp": stamp,
        "imgExt": img_ext,
        "characters": char_entries,
        "counts": {
            "anims": len(anim_ids),
            "textures": len(all_tex_ids),
            "dyeTextures": len(dye_tex_ids),
            "animStats": anim_stats,
            "texStats": tex_stats,
            "idxStats": idx_stats,
            "iconStats": icon_stats,
        },
    }
    (out_dir / "dump_summary.json").write_text(json.dumps(summary, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print("\nDONE:", json.dumps(summary["counts"], ensure_ascii=False))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
