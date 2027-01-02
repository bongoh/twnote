# TW DB 내 캐릭터 목표 HUD

## 장비 시세와 업그레이드 TOP 3

| 구분 | 검증 결과 |
| --- | --- |
| PASS | 이클립스 5셋 5종과 손목·손목 옵션 서브무기 79종 전수 점검. 아퀼루스 탄창 크리티컬은 확인된 기본 상한 52로 채우고 한계작 미확인 표시는 유지 |
| PASS | 아나이스 MR 지원 풀셋 손목·머리·몸·손·다리에서 이클립스 다음 단계 1종, 세크리드 중복 0건, 改-세크리드 0건, 공용 기준가 일치 |
| PASS | 이클립스 손목 한계작 수정 직후 추천 추정가와 어드바이저 비용 갱신, 어드바이저 직접 입력 우선, 공용 기준일 안내 및 초기화, 디스코드 동기화 배지와 시세 이동 |
| PASS | `sync_data_js.py` 참조 오류 0건, 변경 JS 전체 문법 검사, `audit_all.py` 14 PASS · 0 FAIL · 2 INFO, `verify_calc_audit_all.js` 23 PASS |
| MANUAL REQUIRED | 실제 브라우저에서 내 캐릭터 → 시세 이동, 단가 편집 및 재접속 후 수정가 유지 확인 |
| ENVIRONMENT BLOCKED | 정적 저장소에 `package.json`이 없어 pnpm API 계약 검사·통합 검사·빌드 실행 불가 |

- PASS — node --check js/my-build.js 및 git diff --check
- PASS — python3 scripts/audit_all.py 실행 결과 14 PASS, 0 FAIL, 2 INFO
- PASS — Node VM에서 실제 monsters.json의 81개 대상에 대해 일반 및 착용 비교 모드 렌더링 162건 확인. 선택값, 카드 5개, 공략 버튼 유무 확인.
- PASS — 로카고스 MR 기준 총 계수 10,046, 마방 1,447, 명중 1,331, 크리 1,755 입력 시 관통 4,454 부족, 마방 최소 1,700 및 쾌적 1,900, 명중 최소 대비 269 부족, 크리 1,395 부족. HP 60만 및 에타 Lv.1 조건 확인.
- MANUAL REQUIRED — 로그인 후 데스크톱과 모바일에서 목표 전환, 별도 1킬 기준 변경, 공략과 전체 컷 표 열기, 선행 퀘스트 이동 확인. 로컬 브라우저에서는 로그인 화면까지만 확인.
- ENVIRONMENT BLOCKED — package.json이 없는 정적 프로젝트로 pnpm run verify:api-contract, pnpm run verify:all, pnpm run build 실행 불가.

## 지역 및 개별 몬스터 선택기

| 구분 | 검증 결과 |
| --- | --- |
| PASS | 13개 그룹, 83개 대상, 보스 68개, 사냥 몹 15개, 뉴비벽 30개. 37개 명중 사냥터 참조 연결 |
| PASS | 로카고스와 라이코스 선택값 및 개별 기믹. 마방 1,447은 253 부족, 1,750은 최소 통과, 1,950은 여유 |
| PASS | 시오칸하임 대장간과 오딘 간 자동 전환. 보스 추가피해 3% 적용 프리셋의 명중·크리·보스딜·사냥딜 계산기 대조 |
| PASS | 타이탄 반사 경고 및 미공개 컷, 루미나의 회랑 룬 40 조건 |
| PASS | 전체 표에서 타이탄·아일 검색 후 대상 및 그룹 갱신, 모달 닫힘. 계산기에서 대상 변경 후 대미지·1킬 탭 전환 |
| PASS | 데이터 동기화, 전체 JS 문법 검사, 저장소 검사 14 PASS · 0 FAIL · 2 INFO |
| MANUAL REQUIRED | 로그인 후 실제 브라우저에서 데스크톱·모바일 드롭다운과 공략 이동 확인 |

재현 명령은 `python3 scripts/sync_data_js.py`, `node scripts/verify_calc_audit_all.js`, `python3 scripts/audit_all.py`이다. 요청에 나온 이름의 계산기 검사 파일이 기존 저장소에 없어 해당 경로에 Node VM 회귀 검사를 추가했다.

## P1 대상 분석 및 순수 스탯 경고

| 구분 | 검증 결과 |
| --- | --- |
| PASS | `node --check js/my-build.js` |
| PASS | `node scripts/verify_calc_audit_all.js` 기존 검증 및 ④·⑤ 통과 |
| PASS | ④ 오딘에서 로카고스로 전환 후 우측 패널의 오딘 문자열 0건. 등록 데이터와 로카고스 계산 기준을 제거한 테스트 설정을 모두 검증. 실제 미공개 보스 타이탄에서도 이전 대상, 게이지, 레이더가 표시되지 않음. |
| PASS | ⑤ DEX 311 입력 즉시 경고 표시. 상태 재로드 후 311 유지 및 310 입력 즉시 경고 해제. |
| MANUAL REQUIRED | 실제 브라우저에서 전환 및 입력 표시 확인 |


## 2027-01-01 브라우저 UI 수정

| 구분 | 검증 결과 |
| --- | --- |
| PASS | Chrome 로컬 컴포넌트 테스트(1600×713, 500×613)에서 효율 신호등, STEP, 내실 비교표와 하단 스크롤 확인. 홈·빌더·계산기 스크롤도 확인. |
| PASS | DEX 311 입력 중과 입력 확정 직후 경고가 화면에 들어오고, 310에서 사라짐. AGI 311에서도 동일한 경고 확인. |
| PASS | 명중 상세 모달 본문을 스크롤해도 닫기 버튼이 같은 위치에서 작동함. 시에나 필드의 2열 전체 폭과 HUD 세 카드의 부족 배지 및 최소 기준 형식 확인. |
| PASS | 계산기 렐릭 성소 라벨 6개, 생성 데이터 동기화, 변경 JS 문법 검사, 계산기 회귀 전체 통과. `python3 scripts/audit_all.py` 결과 14 PASS, 0 FAIL, 2 INFO. |
| MANUAL REQUIRED | 로그인 후 배포 페이지에서 전체 탐색 동선 확인. |

## 2027-01-01 감사 및 ES5 회귀

- PASS: `python3 scripts/audit_all.py` — 14 PASS, 0 FAIL, 2 INFO; JavaScript 42개 개별 검사 및 장비 규칙 19개 캐릭터 확인.
- PASS: `node scripts/verify_calc_audit_all.js` — 모든 검사 통과.
- PASS: 변경 JavaScript 문법 검사 및 `tw-compose.js` ES5 문법 검사.
- MANUAL REQUIRED: 브라우저에서 아바타 합성 및 빌드 화면 확인. ES5 문법 변환은 Promise, Set, fetch 등 런타임 API의 폴리필을 제공하지 않음.
- ENVIRONMENT BLOCKED: package.json이 없어 pnpm 계약 검증, 전체 검증 및 빌드를 실행할 수 없음.

### 명중 컷 및 도핑 수치 동기화
- PASS: `python3 scripts/sync_data_js.py`; `python3 scripts/audit_all.py` (14 PASS, 0 FAIL, 2 INFO); `node scripts/verify_calc_audit_all.js` (전원 PASS); `node --check` 변경 JS.
- MANUAL REQUIRED: 브라우저에서 도핑 선택 및 계산 결과 확인.
- ENVIRONMENT BLOCKED: 이 작업 공간에 package.json이 없어 pnpm verify/build 명령을 실행할 수 없음.

### HUD 명중 컷 및 계산기 모드 동기화

| 구분 | 검증 결과 |
| --- | --- |
| PASS | TO-BE 변경 중 HUD 변화량이 표시되고 확정 후 사라짐. 명중 상세 표에서 오딘 1,700 / 3,300 확인. 보스의 미등록 개별 컷은 대시로 표시. |
| PASS | 계산기 #1의 사냥터 프리셋 41종 표시. 렐릭, 발굴지 및 활성 버프가 있는 프리셋에서 직접 입력과 기본 DEX + 버프 모드의 최종 명중·크리가 HUD와 일치. |
| PASS | 신규 및 구 프리셋의 첫 스킬 동기화와 수동 스킬 값 유지. MATK → MR에서 7개 순수 스탯이 기존 기본값과 모두 일치하면 MR 310 / INT 200을 적용하고 수동 입력값은 유지. |
| PASS | 개별 `node --check` 13개 통과. `python3 scripts/audit_all.py` 14 PASS, 0 FAIL, 2 INFO. `node scripts/verify_calc_audit_all.js` 9개 검사 묶음 통과. |
| MANUAL REQUIRED | 로그인 후 실제 브라우저에서 HUD 변화량, 명중 상세 표, 계산기 입력 모드 전환 표시 확인. |
| ENVIRONMENT BLOCKED | `package.json` 부재로 `pnpm run verify:api-contract`, `pnpm run verify:all`, `pnpm run build` 실행 불가. |

## 도감 · DB 메뉴 및 스크롤

| 구분 | 검증 결과 |
| --- | --- |
| PASS | 로컬 Chrome 컴포넌트 검증을 320·390·768·1024·1025·1366px에서 실행했다. 메가 메뉴와 모바일 전체 메뉴에서 크라운 진입, 현재 그룹과 항목 표시, Enter 전환 후 포커스 유지, 1024px 이하 그룹 선택기를 확인했다. |
| PASS | 기존 도감 경로, 라이브 및 캐릭터 분석 메뉴, 페이지 내 전환 후 기존 분류 복귀, 검색·필터 및 3종 비교 모달을 확인했다. 전체 도감 경로에서 문서 가로 넘침과 중첩 세로 스크롤이 없고, 좁은 화면의 장비 표에서 표 내부 가로 스크롤이 동작했다. |
| PASS | 변경 JS 3개 문법 검사, `git diff --check`, HTML 로컬 리소스 75개 경로 확인, `python3 scripts/audit_all.py` 14 PASS · 0 FAIL · 2 INFO, `node scripts/verify_calc_audit_all.js` 전체 통과. |
| MANUAL REQUIRED | 로그인 후 배포 페이지에서 전체 탐색 흐름 확인. |
| ENVIRONMENT BLOCKED | `package.json`이 없어 pnpm 검증 및 빌드를 실행할 수 없다. 기존 `scripts/build_preview.py`도 `index.html`에서 쿼리 문자열 없는 `quests.data.js` 태그를 찾다가 중단된다. |

## 내 빌드 0단계 파일 분리

| 구분 | 검증 결과 |
| --- | --- |
| PASS | `window.TWBuild` 공개 키 62개 일치. ES5 구문 트리에서 공유 컨텍스트 참조를 원래 식별자로 환원하여 기존 정의 199개가 동일함을 확인했다. |
| PASS | 아나이스 MR 지원 아퀼 9부위 장착 결과의 계수 9856.1, 명중 1063, 크리 1687, 보스 스킬 피해 194043, 사냥 스킬 피해 3048443이 정확히 일치했다. 손목·몸 추천 전체, 어빌·장비·부옵 상위 3건, 메인 및 모달 HTML도 일치했다. |
| PASS | 4개 빌드 JS의 `node --check` 및 ES5 파싱 통과. `python3 scripts/audit_all.py` 14 PASS · 0 FAIL · 2 INFO, `node scripts/verify_calc_audit_all.js` 9개 검사 묶음 통과. |
| PASS | 로컬 Chrome의 `file://` 및 정적 HTTP 테스트 페이지에서 index의 스크립트 로드 순서, 모달 CSS 로드, HUD, 도핑·분해·스펙 모달 열기와 닫기를 확인했다. |
| MANUAL REQUIRED | GitHub Pages 배포 페이지에서 로그인 후 전체 빌드 탐색 흐름 확인. |
| ENVIRONMENT BLOCKED | 패키지 매니페스트 부재로 `pnpm run verify:api-contract`, `pnpm run verify:all`, `pnpm run build` 실행 불가. |

## 계산기 설정 센터 1차-A

| 상태 | 검증 결과 |
|---|---|
| PASS | 아나이스 MR 기본 스킬과 기존 프리셋 교정, 사용자 입력 보존, 내실 계수 500의 HUD·#10 정수 단위 일치 |
| PASS | 버프 상한 ID 비교와 피해 완화 하락 경고, 이자벨 고정 스탯 +120 중첩, 장비 객체·10슬롯·초기화 동기화 |
| PASS | 어드바이저 경고 문자열, 추천 수치 및 적용 후 프리셋·계산기 저장, 파일 내장 데이터와 HTTPS JSON 로딩 |
| PASS | 독립 플래너 7탭, 이전 링크 5개의 내 캐릭터 모달 전환, 명중·크리·대미지·1킬 엔진 수치 대조 |
| PASS | 생성 데이터 동기화, 변경 JS 문법 검사, 저장소 감사 14 PASS · 0 FAIL · 2 INFO, 계산기 회귀 17 PASS |
| MANUAL REQUIRED | 로그인 후 실제 브라우저에서 내 캐릭터 모달 진입 및 어드바이저 적용 동선 확인 |

### 2027-01-01 My Build modal partial update
- PASS: node syntax checks for changed JavaScript; calculation audit includes modal rendering, inner coefficient and custom HP checks.

### 내 캐릭터 세트 대보기와 슬롯 검색 선택

| 상태 | 검증 결과 |
|---|---|
| PASS | 아나이스 MR의 이클립스 8부위 주스탯 한계작, 핸드벨·로브 적용과 AS-IS 장비 보존. 5셋 노작과 어빌·부옵 초기화도 검증 |
| PASS | AS-IS·TO-BE 드로어의 검색·그룹·등급·효과 부분 갱신, 장착·수치 수정·해제, ESC 후 드로어 유지와 전체 목록 셀렉트 |
| PASS | 수정 JS 3개 구문 검사, 저장소 감사 14 PASS · 0 FAIL · 2 INFO, 계산기 회귀 20 PASS |
| MANUAL REQUIRED | 실제 브라우저의 한글 IME·포커스와 모바일 라이트·다크 바텀시트. 브라우저 자동화에서 로컬 파일 URL 접근 제한 |

## 아이템 통합 DB

- PASS · 검색·관계·입력·목표 재료·백업 검증. 퀘스트 완료 후 융합된 기운 잔여 요구량 재계산 및 제작 계산기 구매비 검증.
- PASS · 로컬 HTTP 브라우저에서 검색, 상세, 보유량 저장, 목표 및 퀘스트·제작 연결 확인. 아이템 상세 320~1920px 확인.
- PASS · 기존 저장소 감사 14 PASS · 0 FAIL · 2 INFO, 계산기 회귀 23 PASS, 변경 JS 문법 검사와 diff 검사.
- MANUAL REQUIRED · 배포 로그인 이후 동선과 브라우저 파일 직접 실행.
- REPORT REVIEW · 적용한 데이터 범위와 후속 항목은 [아이템 백과사전 QA](ITEM-ENCYCLOPEDIA-QA.md)를 참고한다.
- ENVIRONMENT BLOCKED · 정적 프로젝트라 pnpm 계약 검사·통합 검사·빌드 스크립트 미정의.

### 아이템 백과사전 후속

- PASS · 공식 NPC·드랍 참조, 내실 계산 결과 저장과 에타 중복 제거, 룬 그룹별 배분, 일괄 입력 검증 및 기존 저장소 감사 14 PASS · 0 FAIL · 2 INFO, 계산기 회귀 23 PASS.
- PASS · 로컬 HTTP에서 말콤 교환 정보, CSV 미리보기·적용, 재고 한도 배분, 내실 계획 저장·새로고침 및 목표 표 320·390·768·1440px 확인.
- MANUAL REQUIRED · 배포 로그인 후 전체 동선, 브라우저 파일 실행, 최신 게임 내 거래·귀속 대조. [상세 QA](ITEM-ENCYCLOPEDIA-QA.md)

### 아이템 통합 연결 전수 감사

- PASS · 원문 검색 54/54 제작 재료, 32/32 퀘스트 준비물, 92/92 어빌리티, 503/503 스킬명, 85/85 몬스터. 실제 스킬 ID 597개와 필수 검색어 15개 확인.
- PASS · 신규 검증 5종, 카탈로그 반복 생성, 기존 감사 14 PASS · 0 FAIL, 계산기 회귀, 변경 JS 문법 및 diff 검사.
- MANUAL REQUIRED · 배포 로그인 후 새 아이콘과 이동 동선, 최신 인게임 정보 대조. [아이템 백과사전 QA](ITEM-ENCYCLOPEDIA-QA.md)

### 아이템 아이콘 보강
- PASS · 아이콘 자동 매핑 및 카탈로그 생성 2회 해시 일치. 14종 SVG 폴백, 목록·상세·검색·아이템 연결 표시, 관련 검색 및 보유·플래너·어드바이저 검사.
- PASS · 저장소 감사 14 PASS · 0 FAIL · 2 INFO, 계산기 회귀 23 PASS, 변경 JS 문법 및 diff 확인.
- MANUAL REQUIRED · 이번 변경의 7개 해상도·다크모드·키보드·어드바이저 가림 및 CASE 8 브라우저 동선 확인.
- ENVIRONMENT BLOCKED · 브라우저 파일 URL 접근 정책에 따라 실제 file 실행은 수동 확인이 필요하다. 기존 구조는 item-catalog.json 하나에 아이템·NPC·획득처를 포함한다.

### 데이터 집계 및 문서 정리

- PASS · 기존 data.js 기반 Node VM 초기화와 미확인 단가 사례 확인. 런타임 카탈로그 1968개.
- REPORT REVIEW · 미확인 처리 전수 실행 및 fetch 실패 시뮬레이션은 추가 검증 필요. 상세는 ITEM-ENCYCLOPEDIA-QA.md.
- ENVIRONMENT BLOCKED · 브라우저 file URL 접근 제한.

### 2027-01-01 콘텐츠 입장·숙제 신뢰성

- PASS — `node scripts/verify_p0_reliability.js` 6건. 아나이스 재현 24건은 자력 0, 파티 0, 선행 확인 필요 23, 공식 조건 미달 1, 데이터 부족 0. 감정 격리실 3/3 양방향 반영, 크라운 30,000점 복원, KST 자동 리셋, 에타 41 추천 제외, 카타콤 선행 교정.
- PASS — 변경 JavaScript 구문, `sync_data_js.py`, `audit_all.py` 14 PASS·0 FAIL·2 INFO, `verify_calc_audit_all.js`, 기존 `verify_item_*.js`, `git diff --check`.
- MANUAL REQUIRED — 실제 브라우저 화면 검증. [콘텐츠 신뢰성 QA](CONTENT-RELIABILITY-QA.md)

### Phase 2 개인 목표·버닝 만료·어드바이저 도킹

- PASS · `verify_phase2_nav_burning.js` 3건, `verify_p0_reliability.js` 6건, `verify_calc_audit_all.js` 23건. Phase 1 공통 입장 5단계와 TWState 숙제·수익 경로를 유지했다.
- PASS · 변경 JS 구문, `sync_data_js.py`, `audit_all.py` 14 PASS·0 FAIL·2 INFO, `git diff --check`.
- MANUAL REQUIRED · 실제 브라우저 레이아웃·모바일 ESC 및 스크롤·직접 파일 실행. [상세 QA](PHASE2-NAV-BURNING-QA.md)

### Phase 3A 다캐릭터 통합 관리

- PASS · `verify_phase3a_multichar.js` 3건. 4캐릭터 집계, KST 주간 초기화, 그룹 중복 제거, ELSO 기록, 부캐 홈·수익 동기화와 미완료 필터를 확인했다.
- PASS · 변경 JS 구문, `sync_data_js.py`, `audit_all.py` 14 PASS·0 FAIL·2 INFO, 계산기 23건, Phase 1 6건, Phase 2 3건, 아이템 백과사전·룬 창고 배분 검증 5종, `git diff --check`.
- MANUAL REQUIRED · 브라우저 레이아웃·메뉴 이동·직접 파일 실행. [상세 QA](PHASE3A-MULTICHAR-QA.md)

### Phase 3B 내 캐릭터 보기 모드 (구현 완료)

- PASS · `verify_phase3b_build_modes.js` 5건. 간편 화면 6요소, 보기 전환 무손실, 목표 변경과 어드바이저 동기화, 장비 교체 시 어빌·부옵 유지, 백업 호환, 간편 보정과 전문가 TO-BE 연결을 확인했다.
- PASS · 변경 JS 구문, `sync_data_js.py`, `audit_all.py` 14 PASS·0 FAIL·2 INFO, 계산기 감사, Phase 1 6건, Phase 2 3건, Phase 3A 3건, `git diff --check`.
- MANUAL REQUIRED · 실제 브라우저에서 직접 파일 실행과 데스크톱·모바일 배치 확인.
- ENVIRONMENT BLOCKED · `package.json`이 없는 정적 프로젝트여서 pnpm의 `verify:api-contract`, `verify:all`, `build` 스크립트를 실행할 수 없다. [상세 QA](PHASE3B-BUILD-MODES-QA.md)

### Phase 4 세팅 공유 · 보스 실전 전투 기록

| 상태 | 실행 및 결과 |
| --- | --- |
| PASS | 변경 JS 8개 `node --check`, `python3 scripts/sync_data_js.py`, `python3 scripts/audit_all.py` 14 PASS · 0 FAIL · 2 INFO, `git diff --check`. |
| PASS | `verify_p0_reliability.js` 6건. 공통 입장 5단계, TWState 숙제·수익과 KST 일·주 자동 리셋. |
| PASS | `verify_phase2_nav_burning.js` 3건. 홈 내비·버닝 만료·도킹·HUD 대상 동기화. |
| PASS | `verify_phase3a_multichar.js` 3건. 다캐릭터 집계·계정 제한·홈/수익 동기화. |
| PASS | `verify_phase3b_build_modes.js` 5건. 간편·전문가 모드, 데이터 보존, 정적 백업 복원. |
| PASS | `verify_phase4_share_log.js` 4건. 익명 공유, 손상·변조·길이·스키마 가드, P1 바이트 일치, 보스 기록 경계·CRUD·복원. |
| PASS | `verify_calc_audit_all.js` 23건, 기존 `verify_item_*.js` 5종. 계산·도감·재고·검색·장비 추천 및 구매 계획. |
| PASS | Chrome `file://` 390px 테스트 페이지. 실제 공유·가이드·빌드 모듈로 폴백 복사, 라이트/다크 PNG 생성, P2·가상 P3, 해시 새 로드, 양쪽 보스 기록 연결 확인. |
| MANUAL REQUIRED | 배포 URL과 전체 앱 로그인 이후 실제 저장 대화상자까지 확인하는 테스트는 남아 있다. |
| ENVIRONMENT BLOCKED | 정적 저장소에 pnpm 매니페스트가 없어 `verify:api-contract`, `verify:all`, `build` 실행 시 `ERR_PNPM_NO_IMPORTER_MANIFEST_FOUND`. |

[Phase 4 상세 QA](PHASE4-SHARE-LOG-QA.md)

### 창고·백과사전 상세 및 아이콘 개선

- PASS · 파일 및 HTTP 독립 Chrome 화면에서 카탈로그 분리, 9개 필터, 검색 결과 0건 동기화, 3×3 명시 상태, 일괄 등록 미리보기·중복 보류와 적용 확인.
- PASS · 카탈로그 생성 2회 및 데이터 동기화, 로컬 아이콘 1,215→1,235건, 통합 검색 5개 분류 100%, 보유·룬 배분·목표·어드바이저, Phase 1~4와 계산기 회귀, 저장소 감사 14 PASS·0 FAIL·2 INFO.
- MANUAL REQUIRED · 로그인 후 실제 페이지 전체 동선. [아이템 백과사전 QA](ITEM-ENCYCLOPEDIA-QA.md)

### 아이템 근거 검수와 외형 도감

- PASS · 실전 783→862건, 장비 501건, 비아이템 1,185건, 외형 별도 4,130건. 공식 26·실측 576·커뮤니티 0·미확인 260. 거래·창고·처분 중 확인 속성 보유 5→110건, 재획득 0→0건.
- PASS · `verify_item_intel_pipeline.py`, 정적 카탈로그 2회 SHA-256 일치, 폴백 동기화, JS 45개 문법, 카탈로그 검증, 아이템 5종 회귀와 통합 검색 5개 분류 100%.
- PASS · `audit_all.py` 14 PASS·0 FAIL·2 INFO, 계산기 23건, Phase 1~4 총 21건, `git diff --check`.
- PASS · 로컬 Chrome `file://`·HTTP 독립 화면에서 외형 검색·페이지 이동·로컬 썸네일·기존 상세와 착용 콜백 검증.
- MANUAL REQUIRED · 배포 URL 로그인 후 전체 시뮬레이터 렌더링.
- ENVIRONMENT BLOCKED · pnpm 명령은 매니페스트 없음으로 실행 불가. [실행 가이드](ITEM-DATA-PIPELINE.md) · [상세 QA](ITEM-ENCYCLOPEDIA-QA.md)

### 공식 아이템 검수 배치 01

- PASS · 요청에 열거된 68종 중 67종에 공식 근거 반영. 추가 공식 행 36종과 지급 경로별 변형 8종을 포함해 111개 ID 승인. 동일 배치 재수집·재승인 시 대기열과 오버라이드 해시가 일치했다. [검수 배치](../data/intel-sources/official_batch_01.md)
- PASS · 실전 카탈로그 862→922, 공식 26→129, 개인 거래 110→209, 거래소 105→154, 룬 창고 3→97, 클럽 창고 0→2, 버리기 0→2, 재획득 0→1, 기록된 경고 108→114. 속성 건수는 확인된 허용과 제한을 합산한다.
- REPORT REVIEW · 루미나의 회랑 초대장은 원문에 기재된 초대장 목록과 달라 보류했다. 신조의 렐릭에 태양의 렐릭 거래·창고 규정을 적용하는 주장과 테스트 서버의 융합된 수호자의 영혼석 속성도 보류했다. 총 9개 주장 보류, 값 충돌 0개다. 신조의 렐릭 재획득 조건은 2021년 임시점검 전 분해에 대한 1회 구제 조치다. [v9.19 패치](https://tales.nexon.com/News/Update/849) · [태양의 렐릭](https://tales.nexon.com/News/Event/633) · [재지급 공지](https://tales.nexon.com/News/Notice/134955) · [테스트 서버 공지](https://tales.nexon.com/News/Notice/149086)
- ENVIRONMENT BLOCKED · 로컬 `--url`은 Notice/150634·150521·150436·135011과 Update/800·839·849·861·866 모두 DNS 이름 확인 오류로 종료됐다. 공식 웹 본문으로 별도 확인했으며 v9.04는 페이지 매개변수가 있는 원문을 사용했다. [v9.04 패치](https://tales.nexon.com/News/Update/800?pageSize=20)
- PASS · 카탈로그 빌드 2회 JSON·JS SHA-256 일치, 데이터 폴백 동기화, 카탈로그·근거 파이프라인 검증, 아이템 검증 5종, 통합 검색 5분류 100%, 계산기 23건, Phase 1~4 총 21건, 감사 14 PASS·0 FAIL·2 INFO, 변경 JS 문법과 `git diff --check`.
- MANUAL REQUIRED · 로그인 이후 브라우저 전체 동선. ENVIRONMENT BLOCKED · pnpm의 세 명령은 정적 저장소의 패키지 매니페스트 부재로 실행되지 않았다.

### 아이템 판정 및 공식 근거 Batch 02

- PASS · 실전 카탈로그 922→988, 공식 분류 129→187, 승인 ID 111→172. 개인 거래 209→235, 거래소 154→154, 룬 창고 97→123. 기존 ID와 확인 속성 및 Batch 01 근거 유지.
- PASS · 잉여 판매·룬 창고 이관·자체 소모, 퀘스트 완료 연동, 상자 행동 4종, 보스 공략과 시세 연결, 툴팁 실측·오버라이드 JSON·백업. Chrome `file://` 및 HTTP 독립 화면에서 확인.
- PASS · 생성 2회 SHA-256 일치와 데이터 동기화. 아이템 회귀 5종, 통합 검색 5분류 100%, 계산기 23건, Phase 1~4 총 21건, 감사 14 PASS·0 FAIL·2 INFO, JS 구문과 diff 검사.
- REPORT REVIEW · 퀘스트 소지품으로 확인되지 않은 실패한 레몬잼 제거제와 4색 봉인석은 검수표에 기록했다.
- MANUAL REQUIRED · 배포 로그인 이후 백과사전↔시세 전체 동선. ENVIRONMENT BLOCKED · pnpm 매니페스트 부재. [Batch 02 QA](ITEM-BATCH-02-QA.md)

## 홈·헤더 리디자인

| 상태 | 결과 |
| --- | --- |
| PASS | 로컬 Chrome 1440px·768px·390px × 라이트/다크 × `file://`/HTTP 12개 조합. 가로 넘침 0건, SVG 폴백, 메뉴·홈 CTA·검색 및 숙제·수익·크라운·버닝·목표 재료 연동 확인. |
| PASS | Phase 1~4 21건, 아이템 검증 5종, 계산기 23건, 전체 감사 14 PASS·0 FAIL·2 INFO. 데이터 동기화 후 생성 데이터 차이 0건, 변경 JS와 diff 검사 통과. |
| MANUAL REQUIRED | GitHub Pages 및 Cloudflare Pages 실제 배포 주소 확인. |
| ENVIRONMENT BLOCKED | 패키지 매니페스트 부재로 pnpm API 계약·전체 검증·빌드 실행 불가. |

[상세 검증과 일러스트 목록](HOME-THEME-REFINE-QA.md)
