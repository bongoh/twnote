# 아이템 자료 수집·검수

공홈 패치노트, 네이버 블로그, 디씨 미니갤, 위키에서 아이템명과 규칙이 함께 보이는 원문을 저장한다. URL 수집에서 403 또는 접근 오류가 발생하면 브라우저에서 본문을 HTML로 저장하거나 텍스트로 복사한다. 아래 명령의 URL은 저장한 글의 원문 주소로 바꾼다. 확인일은 기본값으로 실행 날짜를 사용하며 `--date YYYY-MM-DD`로 지정할 수 있다.

~~~sh
python3 scripts/ingest_item_intel.py --url "$PATCH_URL" --source-type official
python3 scripts/ingest_item_intel.py --file patch.html --source-type official --source-url "$PATCH_URL"
python3 scripts/ingest_item_intel.py --file blog.txt --source-type community --source-url "$BLOG_URL"
python3 scripts/ingest_item_intel.py --file dc.md --source-type community --source-url "$DC_URL"
python3 scripts/apply_item_intel.py --approve-official --approve-consensus
python3 scripts/build_item_catalog.py
python3 scripts/sync_data_js.py
~~~

여러 문서를 한 번에 처리하려면 `--dir research --source-type community`를 사용한다. 파일마다 `문서명.md.source.json`처럼 원래 파일명에 `.source.json`을 붙이고 `{"sourceUrl":"원문 HTTPS URL"}`을 저장한다. 같은 글을 여러 형식으로 저장한 경우 공통 `--source-url`을 쓸 수 있다. JSON 입력은 `{"name":"아이템명","evidence":"복사한 원문"}` 레코드 배열 또는 `items` 배열을 사용한다. 신규 후보의 텍스트는 `아이템: 이름 | 원문` 형식으로 묶을 수 있다.

- `item-research-queue.json`에서 필드별 발췌, 확인일, 검수 상태를 확인한다. 대상이 여러 개거나 표현이 모호하면 한 아이템의 규칙만 담은 원문을 다시 저장한다.
- 공식 승인은 넥슨의 공지·가이드·공식 자료 주소를 확인한다. 커뮤니티 합의는 서로 다른 발행처 두 곳 이상의 같은 필드 값과 충돌 여부를 확인한다. 같은 플랫폼의 모바일 주소나 다른 글을 별도의 독립 발행처로 세지 않는다. 발행처가 다른 재게시물을 검수할 때는 원문 URL로 정리한다.
- `item-manual-overrides.json`의 `approved`는 검수 대기열에서 갱신한다. 별도 수동 검수 기록은 `manual`에 카탈로그 ID를 키로 두고 근거와 함께 저장한다. 빌드는 수동 기록을 마지막에 적용하며 같은 입력에서 같은 JSON과 파일용 폴백을 생성한다.
- 기존 공식 자료에서 확인일을 가져온다. 구조화 DB의 실측 분류는 장비 스탯 및 재료 기록의 근거를 나타낸다. 개별 거래·창고·재획득 속성은 별도 근거가 필요하다.
- 경험치·레어 계산기 원본은 현재 `calc-buffs.json`이다. `info-pages.json`의 외부 효과 행과 보스 준비 목록의 입장 조건을 아이템 레코드에서 제외한다.
- 외형 도감은 `cosmetics.json`과 파일용 폴백을 이용한다. 외형 4,130건을 검색하고 상세와 시뮬레이터로 열 수 있다. 원본 DB의 60개 로컬 이미지 경로에 썸네일을 표시한다.

검수 파이프라인을 테스트하려면 `python3 scripts/verify_item_intel_pipeline.py`를 실행한다. 테스트 표본은 임시 폴더에 생성된다.

## 공식 교차 확인 배치

`data/intel-sources/official_batch_01.md`처럼 `<!-- item-intel:v1 -->` 표식으로 시작하는 마크다운은 검수자가 원문을 확인한 필드 단위 입력이다. 각 행은 아이템명, 원문 HTTPS URL, 확인일, 명시 필드 JSON, 근거 요약, 보류 사유를 기록한다. 이 형식에는 `--source-type official`을 사용한다. 빈 필드는 미확인 상태로 둔다. 거래, 거래소, 창고 속성을 별도로 기록한다.

획득 경로에 따라 속성이 다르면 경로를 이름에 포함한 레코드에 기록한다. 공식 자료의 근거가 부족하거나 테스트 서버에만 확인된 필드는 보류 사유를 기재한다. 보류된 주장은 일괄 승인과 값 충돌 판정에서 제외한다. `reacquirable`은 불리언 또는 `"conditional"`이며 기간·조건은 근거와 경고에 담는다.
