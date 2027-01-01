#!/usr/bin/env python3
"""Extract item claims into a local, reviewable evidence queue."""
import argparse
import json
import re
import unicodedata
from datetime import date
from html.parser import HTMLParser
from pathlib import Path
from urllib.error import URLError
from urllib.parse import urlsplit
from urllib.request import HTTPRedirectHandler, Request, build_opener

from item_intel import DATA, checked_date, item_key, official_url, publisher, read_json, source_url, write_json

LIMIT = 8 * 1024 * 1024
SUFFIXES = {".html", ".htm", ".txt", ".md", ".json"}
RULES = {
    "playerTrade": (r"개인\s*거래\s*(?:가능|허용)|(?<![가-힣])거래\s*가능|(?<![가-힣])교가", r"개인\s*거래\s*불가|거래\s*(?:불가|[X×])|(?<![가-힣])교불"),
    "market": (r"거래소\s*(?:등록\s*)?가능|(?<![가-힣])거래\s*가능|(?<![가-힣])교가", r"거래소\s*(?:등록\s*)?(?:불가|[X×])|거래\s*(?:불가|[X×])|(?<![가-힣])교불"),
    "accountStorage": (r"룬\s*창(?:고)?\s*(?:보관\s*)?가능|계정\s*공유", r"(?<![가-힣])캐귀|룬\s*창(?:고)?\s*(?:보관\s*)?(?:불가|[X×])"),
    "personalStorage": (r"개인\s*창고\s*(?:보관\s*)?가능", r"개인\s*창고\s*(?:보관\s*)?(?:불가|[X×])"),
    "clubStorage": (r"클럽\s*창고\s*(?:보관\s*)?가능", r"클럽\s*창고\s*(?:보관\s*)?(?:불가|[X×])"),
    "npcSell": (r"(?:상점|NPC)\s*판매\s*(?:가능|허용)", r"(?:상점|NPC)\s*판매\s*(?:불가|[X×])"),
    "dismantle": (r"분해\s*가능", r"분해\s*(?:불가|금지|[X×])"),
    "discard": (r"버리기\s*가능", r"버리기\s*(?:불가|금지|[X×])"),
    "reacquirable": (r"재획득\s*가능", r"(?:재획득|복구)\s*불가|분해\s*금지"),
    "timeLimited": (r"기간제|만료", r"무기한|영구\s*사용"),
}
AMBIGUOUS = re.compile(r"여부|아닌|아니[다에]|못\s*함|가능하지|불가능하지|예정|추정|소문|조건부|\?|한정\s*거래|이전에는")
LABEL = re.compile(r"^(?:아이템명|아이템|품목)\s*[:：]\s*(.+?)\s*(?:[|｜:：]|\s[-–—]\s)(.+)$")
PARTICLES = r"(?:은|는|이|가|을|를|도|만|의|에(?:서)?|으로|로)(?![가-힣])"


class Article(HTMLParser):
    """Keep paragraphs, list items and table rows as separate claim scopes."""
    blocks = {"p", "li", "tr", "br", "h1", "h2", "h3", "h4", "div", "section", "article"}
    stripped = {"script", "style", "nav", "footer", "aside", "template", "noscript"}

    def __init__(self):
        super().__init__()
        self.parts, self.buffer, self.hidden = [], [], []
        self.in_row = False

    def flush(self):
        if not self.in_row:
            text = " ".join("".join(self.buffer).split())
            if text:
                self.parts.append(text)
            self.buffer.clear()

    def handle_starttag(self, tag, attrs):
        if tag in self.stripped:
            self.hidden.append(tag)
        if self.hidden:
            return
        if tag == "tr":
            self.flush()
            self.in_row = True
        elif self.in_row and tag in {"td", "th"}:
            if self.buffer:
                self.buffer.append(" | ")
        elif tag in self.blocks:
            self.flush()

    def handle_endtag(self, tag):
        if self.hidden:
            if tag == self.hidden[-1]:
                self.hidden.pop()
            return
        if tag == "tr":
            self.in_row = False
        if tag in self.blocks:
            self.flush()

    def handle_data(self, data):
        if not self.hidden:
            self.buffer.append(data)


def records(raw, suffix):
    if suffix in {".html", ".htm"}:
        parser = Article()
        parser.feed(raw)
        parser.close()
        parser.flush()
        return [(part, None) for part in parser.parts]
    if suffix == ".json":
        doc = json.loads(raw)
        rows = doc if isinstance(doc, list) else doc.get("items", [doc]) if isinstance(doc, dict) else None
        if not isinstance(rows, list):
            raise ValueError("JSON은 항목 배열 또는 items 배열을 가진 객체여야 합니다.")
        return [(row.get("text") or row.get("evidence") or "", row.get("name") or row.get("itemName"))
                for row in rows if isinstance(row, dict)]
    return [(line.strip().lstrip("-*# "), None) for line in raw.splitlines()]


class SamePublisherRedirect(HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        before, after = source_url(req.full_url), source_url(newurl)
        if publisher(before) != publisher(after) or (official_url(before) and not official_url(after)):
            raise URLError("다른 발행처로 이동했습니다. 원문 주소를 사용하세요.")
        return super().redirect_request(req, fp, code, msg, headers, after)


def fetch(url):
    opener = build_opener(SamePublisherRedirect())
    with opener.open(Request(url, headers={"User-Agent": "Mozilla/5.0 ItemIntel/1.0"}), timeout=15) as response:
        suffix = Path(urlsplit(response.url).path).suffix.lower()
        if suffix not in SUFFIXES:
            suffix = {"application/json": ".json", "text/plain": ".txt"}.get(response.headers.get_content_type(), ".html")
        return decode(response.read(LIMIT + 1), response.headers.get_content_charset()), suffix, source_url(response.url)


def decode(raw, charset=None):
    if len(raw) > LIMIT:
        raise ValueError("파일당 8 MiB 한도를 초과했습니다.")
    for encoding in dict.fromkeys(filter(None, [charset, "utf-8-sig", "cp949"])):
        try:
            return raw.decode(encoding)
        except (LookupError, UnicodeDecodeError):
            pass
    raise ValueError("파일 인코딩을 읽을 수 없습니다. UTF-8로 저장하세요.")


def known_names(path):
    catalog = read_json(path.parent / "item-catalog.json", {})
    names = {}
    for item_id, name in catalog.get("generatedIntel", {}).get("names", {}).items():
        names[item_key(name)] = (item_id, name)
    for row in catalog.get("generatedIntel", {}).get("items", []) + catalog.get("facts", []):
        names[item_key(row["name"])] = (row["id"], row["name"])
    for row in read_json(path.parent / "items.json", []):
        names[item_key(row["name"])] = ("gear:" + row["id"], row["name"])
    for row in read_json(path.parent / "abilities.json", []):
        names[item_key(row["name"])] = ("ability:" + row["id"], row["name"])
    return names


def claims(text):
    for field, (yes, no) in RULES.items():
        context = text
        if field == "market":
            market_terms = re.findall(r"거래소\s*(?:등록\s*)?(?:가능|불가|[X×])", text, re.I)
            context = " | ".join(market_terms) if market_terms else re.sub(r"개인\s*거래\s*(?:가능|허용|불가|[X×])", "", text, flags=re.I)
        # Match full terms and exclude ordinary negation immediately after a claim.
        for value, pattern in ((False, no), (True, yes)):
            if re.search(r"(?:%s)(?![가-힣]|\s*(?:하지|하지는|하진|하지도|아님|없음|없다))" % pattern, context, re.I):
                yield field, value
    for field, pattern in (
        ("minLevel", r"(?:사용\s*레벨|착용\s*레벨|요구\s*레벨)\s*[:：]?\s*(?:Lv\.?\s*)?(\d{1,3})(?!\d)"),
        ("prereq", r"선행\s*조건\s*[:：]\s*([^|;]{1,120})"),
        ("npcLocation", r"교환\s*NPC(?:\s*및\s*위치)?\s*[:：]\s*([^|;]{1,120})"),
    ):
        match = re.search(pattern, text, re.I)
        if match:
            value = int(match[1]) if field == "minLevel" else match[1].strip(" .")
            if value:
                yield field, value
    if re.search(r"절대\s*보관|필수\s*재료", text):
        yield "disposalHint", "KEEP"
    if re.search(r"상점행|버려도\s*(?:됨|된다|좋음)|폐기\s*(?:가능|권장)", text):
        yield "disposalHint", "DISPOSE"


def extract(records_in, names, url, kind, day):
    pattern = re.compile(r"(?<![\w])(?:%s)(?=$|[^\w]|%s)" % (
        "|".join(r"\s*".join(map(re.escape, key)) for key in sorted(names, key=lambda key: (-len(key), key))),
        PARTICLES
    ), re.I) if names else None
    header = None
    table_fields = {"거래", "개인 거래", "거래소 등록", "룬 창고", "개인 창고", "클럽 창고",
                    "NPC 판매", "상점 판매", "재획득", "분해", "버리기", "사용 레벨", "선행 조건", "교환 NPC"}
    boolean_headers = table_fields - {"사용 레벨", "선행 조건", "교환 NPC"}
    for line, explicit in records_in:
        if not isinstance(line, str) or not isinstance(explicit, (str, type(None))):
            continue
        evidence_line = " ".join(line.split())
        if "|" in evidence_line:
            segments = [evidence_line]
        else:
            segments = re.split(r"(?<=[.!?])\s+", evidence_line, flags=re.ASCII)
        for sentence in segments:
            # Keep the label and claim together for tables, notes and named JSON records.
            if not sentence or len(sentence) > 500 or AMBIGUOUS.search(sentence):
                continue
            label = LABEL.match(sentence)
            columns = [col.strip() for col in sentence.strip("| ").split("|")]
            if len(columns) > 1 and columns[0] in {"아이템명", "아이템", "품목"}:
                header = columns
                continue
            if all(re.fullmatch(r"[:-]+", column) for column in columns):
                continue
            subject = explicit or (label[1] if label else columns[0] if len(columns) > 1 else None)
            body = label[2] if label else " | ".join(columns[1:]) if len(columns) > 1 and not explicit else sentence
            if header and len(header) == len(columns) and not label and not explicit:
                body = " | ".join(field + (" " if field in boolean_headers else ": ") + cell
                                  if field in table_fields else cell
                                  for field, cell in zip(header[1:], columns[1:]))
                evidence = " | ".join(header) + " / " + sentence
            else:
                evidence = sentence
                if len(columns) == 1:
                    header = None
            # Normalize only for matching. Preserve the submitted excerpt verbatim.
            mentions = {names[item_key(match[0])] for match in pattern.finditer(unicodedata.normalize("NFKC", sentence))} if pattern else set()
            if subject and not explicit and not label and not header and item_key(subject) not in names and mentions:
                subject = None
            if subject:
                subject = subject.strip(" `*")
                if not re.fullmatch(r"[\w가-힣\s\[\]()+·,.'♡♣★%~-]{2,80}", subject) or not re.search(r"[가-힣A-Za-z]", subject):
                    continue
                identity = names.get(item_key(subject), ("item:" + item_key(subject), subject))
                if any(other[0] != identity[0] for other in mentions):
                    continue
            elif len(mentions) == 1:
                identity = next(iter(mentions))
                # Require the known item as grammatical subject, not as an incidental mention.
                prefix = re.escape(identity[1]).replace(r"\ ", r"\s*")
                anchor = re.match(r'^\s*["\'「]?%s["\'」]?(?:%s)?(?:\s+|\s*[:：])' % (prefix, PARTICLES),
                                  unicodedata.normalize("NFKC", sentence), re.I)
                if not anchor:
                    continue
                body = sentence[anchor.end():]
            else:
                continue
            for field, value in claims(body):
                claim = {"field": field, "value": value, "evidence": evidence, "sourceType": kind,
                         "sourceUrl": url, "checkedAt": day, "confidence": "high" if subject else "medium",
                         "reviewStatus": "pending"}
                if field == "reacquirable" and value is False:
                    claim["warnings"] = ["재획득·복구 또는 분해 제한이 기록되어 있습니다. 원문을 확인하세요."]
                yield identity, claim


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    inputs = parser.add_mutually_exclusive_group(required=True)
    inputs.add_argument("--url")
    inputs.add_argument("--file", type=Path)
    inputs.add_argument("--dir", type=Path)
    parser.add_argument("--source-type", choices=["official", "community"], required=True)
    parser.add_argument("--source-url")
    parser.add_argument("--date", default=date.today().isoformat())
    parser.add_argument("--queue", type=Path, default=DATA / "item-research-queue.json")
    args = parser.parse_args()
    try:
        day = checked_date(args.date)
        if not day:
            raise ValueError("날짜는 YYYY-MM-DD 형식이어야 합니다.")
        jobs = []
        if args.url:
            url = source_url(args.url)
            if args.source_url and source_url(args.source_url) != url:
                raise ValueError("--url 수집은 실제 응답 URL을 출처로 기록합니다.")
            jobs.append(fetch(url))
        else:
            if args.dir and not args.dir.is_dir():
                raise ValueError("입력 폴더를 찾을 수 없습니다.")
            paths = [args.file] if args.file else sorted(
                p for p in args.dir.rglob("*") if p.is_file() and p.suffix.lower() in SUFFIXES and not p.name.endswith(".source.json")
            )
            for path in paths:
                if path.suffix.lower() not in SUFFIXES:
                    raise ValueError(f"지원하지 않는 파일 형식: {path}")
                sidecar = read_json(path.with_name(path.name + ".source.json"), {})
                # A batch URL explicitly represents several files from one article.
                url = source_url(sidecar.get("sourceUrl") or args.source_url)
                with path.open("rb") as stream:
                    jobs.append((decode(stream.read(LIMIT + 1)), path.suffix.lower(), url))
        names = known_names(args.queue)
        queue = read_json(args.queue, {"schemaVersion": 1, "entries": []})
        entries = {(row["itemId"], row["sourceUrl"]): row for row in queue["entries"]}
        count = 0
        for raw, suffix, url in jobs:
            if args.source_type == "official" and not official_url(url):
                raise ValueError(f"넥슨 공식 문서 URL이 아닙니다: {url}")
            for (item_id, name), claim in extract(records(raw, suffix), names, url, args.source_type, day):
                row = entries.setdefault((item_id, url), {"itemId": item_id, "name": name, "sourceUrl": url, "claims": []})
                if any(all(old[k] == claim[k] for k in ("field", "value", "evidence", "sourceType")) for old in row["claims"]):
                    continue
                row["claims"].append(claim)
                count += 1
        queue["entries"] = [entries[key] for key in sorted(entries)]
        write_json(args.queue, queue)
        print(f"새 검토 주장 {count}건 · 대기열 출처 행 {len(entries)}건")
    except (URLError, TimeoutError) as exc:
        parser.exit(1, f"수집 실패 ({exc}). 브라우저에서 원문을 HTML/텍스트로 저장한 뒤 --file 및 --source-url로 실행하세요.\n")
    except (OSError, ValueError, TypeError) as exc:
        parser.exit(1, f"{exc}\n")


if __name__ == "__main__":
    main()
