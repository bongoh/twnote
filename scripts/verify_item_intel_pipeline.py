#!/usr/bin/env python3
"""Run fixture research through the CLI and inspect the actual runtime catalog."""
import hashlib
import json
import os
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / "data"


def run(script, *args, expected=0):
    result = subprocess.run([sys.executable, str(ROOT / "scripts" / script), *map(str, args)],
                            cwd=ROOT, env={**os.environ, "PYTHONDONTWRITEBYTECODE": "1"}, capture_output=True, text=True)
    assert result.returncode == expected, result.stdout + result.stderr
    return result.stdout + result.stderr


def read(path):
    return json.loads(path.read_text(encoding="utf-8"))


def hashes(folder):
    return [hashlib.sha256((folder / name).read_bytes()).hexdigest()
            for name in ("item-catalog.json", "item-catalog.data.js")]


with tempfile.TemporaryDirectory(prefix="tw-item-intel-") as temp:
    tmp = Path(temp)
    for file in ("item-catalog.json", "items.json", "abilities.json"):
        shutil.copyfile(DATA / file, tmp / file)
    queue, overrides = tmp / "queue.json", tmp / "overrides.json"
    overrides.write_text(json.dumps({"manual": {"item:검수표본신규품": {"name": "검수 표본 신규품",
                                                                    "trade": {"clubStorage": True}}}}), encoding="utf-8")
    fixture_dir = tmp / "notes"
    fixture_dir.mkdir()
    patch = tmp / "patch.html"
    patch.write_text("""
      <nav>아이템: 무관 자료 | 거래 가능</nav>
      <table><tr><th>분류</th><th>아이템 명</th><th>거래</th><th>거래소</th><th>룬창고</th><th>재획득</th><th>사용 레벨</th><th>교환 NPC</th></tr>
      <tr><td>교환</td><td>검수 표본 신규품</td><td>X</td><td>X</td><td>-</td><td>불가</td><td>Lv.310</td><td>네냐플 표본 NPC</td></tr>
      <tr><td></td><td>별도거래 표본</td><td>O</td><td>-</td><td>×</td><td>-</td><td>-</td><td>-</td></tr></table>
      <ul><li>융합된 기운은 개인 거래 가능 | 룬 창고 보관 불가</li></ul>
      <p>융합된 기운과 수호자의 영혼석은 거래 불가.</p>
      <p>아이템: 부정 표본 | 거래 가능하지 않음</p>
      <p>아이템: 분리 표본 | 개인   거래 가능</p>
      <p>아이템: 보관 표본 | 개인 창고 보관 가능; 클럽 창고 불가; 버리기 불가; 기간제; 선행 조건: 모의 퀘스트</p>
    """, encoding="utf-8")
    patch_url = "https://tales.nexon.com/News/Update/999999"
    base = ["--queue", queue, "--date", "2026-12-30"]
    run("ingest_item_intel.py", *base, "--file", patch, "--source-type", "official", "--source-url", patch_url)
    pending = queue.read_bytes()
    run("ingest_item_intel.py", *base, "--file", patch, "--source-type", "official",
        "--source-url", patch_url + "?utm_medium=fixture")
    assert queue.read_bytes() == pending
    run("ingest_item_intel.py", *base, "--file", patch, "--source-type", "official",
        "--source-url", "https://tales.nexon.com/Community/Free/999999", expected=1)
    reviewed = tmp / "reviewed.md"
    reviewed.write_text(f"""<!-- item-intel:v1 -->
| 아이템 | 원문 | 확인일 | 필드 | 근거 | 보류 사유 |
| --- | --- | --- | --- | --- | --- |
| 검수 조건 표본 | {patch_url} | 2026-12-30 | {{"reacquirable":"conditional","clubStorage":false,"discard":false,"alias":"조건 별칭"}} | 조건 검수표 | |
| 검수 조건 표본 | {patch_url} | 2026-12-30 | {{"warning":"분실 시 원문에 명시된 조건을 확인하세요."}} | 복구 절차 | |
| 검수 조건 표본 | {patch_url} | 2026-12-30 | {{"reacquirable":false}} | 테스트 서버 관측 | 정식 서버 대조 필요 |
""", encoding="utf-8")
    run("ingest_item_intel.py", *base, "--file", reviewed, "--source-type", "official")
    reviewed_once = queue.read_bytes()
    run("ingest_item_intel.py", *base, "--file", reviewed, "--source-type", "official")
    assert queue.read_bytes() == reviewed_once
    same_claim = "아이템: 검수 커뮤니티품 | NPC 판매 가능; 분해 가능; 상점행"
    blog = fixture_dir / "blog.txt"
    blog.write_text(same_claim, encoding="utf-8")
    apply = ["--queue", queue, "--overrides", overrides]
    blog_url = "https://blog.naver.com/fixture/999999"
    run("ingest_item_intel.py", *base, "--file", blog, "--source-type", "community", "--source-url", blog_url)
    run("ingest_item_intel.py", *base, "--file", blog, "--source-type", "community",
        "--source-url", "https://m.blog.naver.com/fixture/11111")
    run("apply_item_intel.py", *apply, "--approve-official", "--approve-consensus")
    published = read(overrides)["approved"]
    assert "item:검수커뮤니티품" not in published
    assert "item:무관자료" not in published and "item:부정표본" not in published
    assert published["item:분리표본"]["trade"] == {"playerTrade": True}
    assert published["item:별도거래표본"]["trade"] == {"playerTrade": True, "accountStorage": False}
    assert "npcLocation" not in published["item:별도거래표본"]
    conditional = published["item:검수조건표본"]
    assert conditional["reacquirable"] == "conditional" and conditional["warnings"]
    assert conditional["trade"] == {"clubStorage": False, "discard": False}
    held = [c for row in read(queue)["entries"] for c in row["claims"] if c.get("holdReason")]
    assert len(held) == 1 and held[0]["reviewStatus"] == "pending"
    assert published["item:보관표본"]["trade"] == {"clubStorage": False, "discard": False, "personalStorage": True}
    fact = published["item:검수표본신규품"]
    assert fact["verification"]["status"] == "official"
    assert fact["trade"] == {"market": False, "playerTrade": False}
    assert fact["reacquirable"] is False and fact["warnings"] and fact["minLevel"] == 310
    assert fact["npcLocation"] == "네냐플 표본 NPC"
    assert all(c["sourceUrl"] == patch_url and c["evidence"] and c["confidence"] for c in fact["evidence"])
    print("PASS 공식 HTML·표·목록, 부정 문맥, 출처·근거 및 중복 제거, 단독 발행처 처분 보류")

    dc = tmp / "dc.txt"
    dc.write_text(same_claim.replace("상점행", "폐기 가능"), encoding="utf-8")
    run("ingest_item_intel.py", *base, "--file", dc, "--source-type", "community",
        "--source-url", "https://gall.dcinside.com/mini/board/view/?id=fixture&no=10")
    run("apply_item_intel.py", *apply, "--approve-consensus")
    fact = read(overrides)["approved"]["item:검수커뮤니티품"]
    assert fact["verification"]["status"] == "community"
    assert fact["trade"] == {"dismantle": True, "npcSell": True} and fact["disposalHint"] == "DISPOSE"
    print("PASS 블로그·디씨 독립 발행처 합의 및 공식 승인 유지")

    blog.unlink()
    conflict = fixture_dir / "conflict.json"
    conflict.write_text(json.dumps([{"name": "검수 커뮤니티품", "evidence": "NPC 판매 불가; 분해 불가; 절대 보관"}], ensure_ascii=False), encoding="utf-8")
    conflict.with_name("conflict.json.source.json").write_text(json.dumps({"sourceUrl": "https://namu.wiki/w/fixture"}), encoding="utf-8")
    run("ingest_item_intel.py", *base, "--dir", fixture_dir, "--source-type", "community")
    run("apply_item_intel.py", *apply, "--approve-consensus")
    assert "item:검수커뮤니티품" not in read(overrides)["approved"]
    assert {c["reviewStatus"] for row in read(queue)["entries"] if row["itemId"] == "item:검수커뮤니티품"
            for c in row["claims"]} == {"conflict"}
    print("PASS 디렉터리·JSON 수집, 충돌 격리, 기존 합의 철회")

    run("build_item_catalog.py", "--output-dir", tmp, "--overrides", overrides)
    first = hashes(tmp)
    run("build_item_catalog.py", "--output-dir", tmp, "--overrides", overrides)
    assert hashes(tmp) == first
    subprocess.run(["node", "-e", r"""
      const assert = require('node:assert/strict');
      const { win, catalog, data, planner, state } = require('./scripts/item-test-fixture');
      const source = require(process.argv[1]);
      catalog.init({ ...data, itemCatalog: source }, data.quests);
      const entry = catalog.find('검수 표본 신규품');
      assert.equal(entry.facts.trade.clubStorage, true);
      assert.equal(entry.facts.trade.market, false);
      assert.equal(catalog.find('검수 커뮤니티품'), undefined);
      assert.equal(catalog.find('조건 별칭'), catalog.find('검수 조건 표본'));
      assert.equal(catalog.search('조건 별칭')[0].entry.facts.reacquirable, 'conditional');
      assert.equal(win.TWItemDetail.verification(entry), 'official');
      const gear = catalog.search('').find(({entry:e}) => e.original?.data.isEvent).entry;
      assert.equal(gear.facts.trade.market, false);
      assert.equal(gear.facts.timeLimited, true);
      const measured = catalog.find('상속서');
      assert.equal(win.TWItemDetail.verification(measured), 'measured');
      assert.equal(measured.facts.trade.playerTrade, undefined);
      assert(win.TWItemInventory.matches(entry, ['verified'], {}));
      assert(win.TWItemInventory.matches(measured, ['verified'], {}));
      assert.equal(catalog.cosmeticTotal(), 4130);
    """, str(tmp / "item-catalog.json")], cwd=ROOT, check=True)
    print("PASS 두 번 빌드 SHA-256 일치, JSON 런타임 수동 병합, 검증 칩·미확인 속성·외형 분리")
