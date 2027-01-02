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

from item_intel import DATA, FIELDS, checked_date, item_key, official_url, publisher, read_json, source_url, write_json

LIMIT = 8 * 1024 * 1024
SUFFIXES = {".html", ".htm", ".txt", ".md", ".json"}
REVIEWED_MARKER = "<!-- item-intel:v1 -->"
REVIEWED_HEADER = "| 아이템 | 원문 | 확인일 | 필드 | 근거 | 보류 사유 |"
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
ITEM_HEADERS = {"아이템명", "아이템", "품목"}
TABLE_FIELDS = {
    "거래": "거래", "개인거래": "개인 거래", "거래소": "거래소 등록", "거래소등록": "거래소 등록",
    "룬창고": "룬 창고", "룬창고보관": "룬 창고", "개인창고": "개인 창고", "클럽창고": "클럽 창고",
    "NPC판매": "NPC 판매", "상점판매": "상점 판매", "재획득": "재획득", "분해": "분해", "버리기": "버리기",
    "사용레벨": "사용 레벨", "선행조건": "선행 조건", "교환NPC": "교환 NPC",
}
TABLE_VALUES = {"o": "가능", "○": "가능", "x": "불가", "×": "불가"}


class Article(HTMLParser):
    """Keep paragraphs, list items and table rows as separate claim scopes."""
    blocks = {"p", "li", "tr", "br", "h1", "h2", "h3", "h4", "div", "section", "article"}
    stripped = {"script", "style", "nav", "footer", "aside", "template", "noscript"}

    def __init__(self):
        super().__init__()
        self.parts, self.buffer, self.hidden = [], [], []
        self.in_row = False
        self.row_cells = 0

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
            self.row_cells = 0
        elif self.in_row and tag in {"td", "th"}:
            self.buffer.append(" | ")
            self.row_cells += 1
        elif tag in self.blocks:
            self.flush()

    def handle_endtag(self, tag):
        if self.hidden:
            if tag == self.hidden[-1]:
                self.hidden.pop()
            return
        if tag == "tr":
            if self.row_cells:
                self.buffer.append(" |")
            self.in_row = False
        if tag in self.blocks:
            self.flush()
        if tag == "table":
            self.parts.append(None)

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
    for alias, unit in catalog.get("recipeUnits", {}).items():
        if unit["units"] == 1:
            names[item_key(alias)] = names.get(item_key(unit["name"]), ("item:" + item_key(unit["name"]), unit["name"]))
    for layer in ("approved", "manual"):
        for item_id, row in catalog.get("generatedIntel", {}).get(layer, {}).items():
            identity = (item_id, row["name"])
            names.setdefault(item_key(row["name"]), identity)
            for alias in row.get("aliases", []):
                names.setdefault(item_key(alias), identity)
    return names


def reviewed_claims(raw, names):
    for line_number, line in enumerate(raw.splitlines(), 1):
        if not line.startswith("|") or line == REVIEWED_HEADER or re.fullmatch(r"[|:\- ]+", line):
            continue
        columns = [column.strip() for column in line.strip("|").split("|")]
        if len(columns) != 6 or not line.endswith("|"):
            raise ValueError(f"검수표 {line_number}행: 6개 열이 필요합니다.")
        name, reference, day, fields_json, evidence, hold = columns
        url = source_url(reference)
        fields = json.loads(fields_json)
        if (not name or not evidence or not checked_date(day) or not official_url(url)
                or not isinstance(fields, dict) or not fields or fields.keys() - FIELDS):
            raise ValueError(f"검수표 {line_number}행: 아이템, 공식 URL, 확인일, 필드, 근거를 확인하세요.")
        identity = names.get(item_key(name), ("item:" + item_key(name), name))
        for field, value in fields.items():
            claim = {"field": field, "value": value, "evidence": evidence, "sourceType": "official",
                     "sourceUrl": url, "checkedAt": day, "confidence": "high", "reviewStatus": "pending"}
            if hold:
                claim["holdReason"] = hold
            yield identity, claim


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
    item_column = 0
    for line, explicit in records_in:
        if line is None:
            header = None
            continue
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
            columns = [col.strip() for col in sentence.removeprefix("|").removesuffix("|").split("|")]
            labels = [re.sub(r"\s+", "", column) for column in columns]
            item_columns = [index for index, field in enumerate(labels) if field in ITEM_HEADERS]
            table_row = False
            if len(item_columns) == 1 and any(field in TABLE_FIELDS for field in labels):
                header = columns
                item_column = item_columns[0]
                continue
            if all(not column or re.fullmatch(r"[:-]+", column) for column in columns):
                continue
            subject = explicit or (label[1] if label else columns[0] if len(columns) > 1 else None)
            body = label[2] if label else " | ".join(columns[1:]) if len(columns) > 1 and not explicit else sentence
            if header and len(header) == len(columns) and not label and not explicit:
                subject = columns[item_column]
                fields = [TABLE_FIELDS.get(re.sub(r"\s+", "", field)) for field in header]
                cells = [
                    field + (": " if field in {"사용 레벨", "선행 조건", "교환 NPC"} else " ")
                    + TABLE_VALUES.get(cell.lower(), cell)
                    for field, cell in zip(fields, columns) if field and cell not in {"", "-", "–", "—"}
                ]
                body = " | ".join(cells)
                evidence = " | ".join(header) + " / " + sentence
                table_row = True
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
            extracted = claims(body)
            if table_row:
                # A general trade cell gives no independent exchange listing claim.
                market_cells = " | ".join(cell for cell in cells if cell.startswith("거래소 등록 "))
                extracted = [(field, value) for field, value in extracted if field != "market"]
                extracted.extend((field, value) for field, value in claims(market_cells) if field == "market")
            for field, value in extracted:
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
                with path.open("rb") as stream:
                    raw = decode(stream.read(LIMIT + 1))
                url = None if path.suffix.lower() == ".md" and raw.startswith(REVIEWED_MARKER) else source_url(
                    sidecar.get("sourceUrl") or args.source_url)
                jobs.append((raw, path.suffix.lower(), url))
        names = known_names(args.queue)
        queue = read_json(args.queue, {"schemaVersion": 1, "entries": []})
        entries = {(row["itemId"], row["sourceUrl"]): row for row in queue["entries"]}
        count = 0
        for raw, suffix, url in jobs:
            if url is None and args.source_type != "official":
                raise ValueError("공식 검수표에는 --source-type official이 필요합니다.")
            if url is not None and args.source_type == "official" and not official_url(url):
                raise ValueError(f"넥슨 공식 문서 URL이 아닙니다: {url}")
            extracted = (reviewed_claims(raw, names) if url is None else
                         extract(records(raw, suffix), names, url, args.source_type, day))
            for (item_id, name), claim in extracted:
                reference = claim["sourceUrl"]
                row = entries.setdefault((item_id, reference),
                                         {"itemId": item_id, "name": name, "sourceUrl": reference, "claims": []})
                if any(all(old.get(key) == claim.get(key) for key in
                           ("field", "value", "evidence", "sourceType", "holdReason")) for old in row["claims"]):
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
