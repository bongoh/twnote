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
