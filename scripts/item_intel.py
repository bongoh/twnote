"""Shared evidence and storage rules for the item research pipeline."""
import json
import os
import re
import tempfile
import unicodedata
from datetime import date
from pathlib import Path
from urllib.parse import parse_qsl, unquote, urlencode, urlsplit, urlunsplit

DATA = Path(__file__).resolve().parents[1] / "data"
OFFICIAL_HOSTS = {"tales.nexon.com", "static.tales.nexon.com"}
TRADE = {"playerTrade", "market", "accountStorage", "personalStorage", "clubStorage",
         "npcSell", "dismantle", "discard"}
FIELDS = TRADE | {"reacquirable", "timeLimited", "minLevel", "prereq", "npcLocation", "disposalHint"}
ANNOTATIONS = {"alias": "aliases", "warning": "warnings"}
FIELDS |= set(ANNOTATIONS)


def item_key(name):
    return re.sub(r"\s+", "", unicodedata.normalize("NFKC", name).lower())


def source_url(value):
    try:
        parts = urlsplit(value)
        if (parts.scheme != "https" or not parts.hostname or parts.username or parts.password
                or parts.port not in (None, 443) or not re.fullmatch(r"[a-z0-9.-]+", parts.hostname)
                or re.search(r'[\s<>"\\]', value)):
            raise ValueError
        query = urlencode(sorted((k, v) for k, v in parse_qsl(parts.query, keep_blank_values=True)
                                 if not k.lower().startswith("utm_") and k.lower() not in {"fbclid", "gclid"}))
        return urlunsplit(("https", parts.hostname, parts.path.rstrip("/") or "/", query, ""))
    except (TypeError, ValueError):
        raise ValueError("원문 URL은 유효한 HTTPS 주소여야 합니다.") from None


def official_url(value):
    try:
        parts = urlsplit(source_url(value))
    except ValueError:
        return False
    path = unquote(parts.path)
    if any(part in {".", ".."} for part in path.split("/")) or "\\" in path:
        return False
    if parts.hostname == "static.tales.nexon.com":
        return parts.path != "/"
    return parts.hostname in OFFICIAL_HOSTS and re.match(
        r"^/(?:news|gameinfo|guide|event)(?:/|$)", parts.path, re.I
    ) is not None


def publisher(url):
    host = urlsplit(url).hostname
    labels = host.split(".")
    return ".".join(labels[-3:] if ".".join(labels[-2:]) in {"co.kr", "or.kr", "co.uk", "com.au", "co.jp"} else labels[-2:])


def checked_date(value):
    return date.fromisoformat(value).isoformat() if re.fullmatch(r"\d{4}-\d{2}-\d{2}", value) else None


def read_json(path, default):
    return json.loads(path.read_text(encoding="utf-8")) if path.exists() else default


def write_json(path, value):
    output = json.dumps(value, ensure_ascii=False, indent=2, sort_keys=True) + "\n"
    if path.exists() and path.read_text(encoding="utf-8") == output:
        return
    with tempfile.NamedTemporaryFile(mode="w", encoding="utf-8", dir=path.parent, delete=False) as staged:
        staged.write(output)
    os.chmod(staged.name, 0o644)
    os.replace(staged.name, path)
