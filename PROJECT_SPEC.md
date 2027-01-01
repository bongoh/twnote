# 테일즈위버(TalesWeaver) 통합 DB & 퀘스트 관계도 개발 명세서

> **기준 시점:** 2026년 12월 최신 패치 기준  
> **아키텍처:** 서버 없는 정적 웹 (JAMstack — Vanilla HTML/CSS/JS + 정적 JSON + WebP 이미지 + `localStorage`)  
> **실행 환경:** 정적 호스팅(GitHub Pages / Cloudflare Pages / Vercel) 및 로컬 `file://` 직접 실행 100% 호환

---

## 1. 디렉터리 구조

```text
/tw-db
├── PROJECT_SPEC.md             # 본 개발 명세서
├── CALC_FORMULAS.md            # 계산기 공식·상수 마스터 레퍼런스 (패치 수정 위치 맵)
├── .gitignore                  # 원본 HTML/HAR 및 추출 데이터 분리 관리
├── index.html                  # 메인 통합 앱 셸 (상단 4개 모듈 탭 구조)
├── css/
│   └── style.css               # 다크/라이트 테마 디자인 토큰 및 반응형 스타일
├── js/
│   ├── state.js                # localStorage v4 상태 엔진 (부캐 프로필, KST 리셋, 백업/복원)
│   ├── quests-graph.js         # Tier 0~5 캔버스, SVG 베지어 연결선, 역추적 하이라이트
│   ├── quests-detail.js        # 우측 상세 패널, 동선 체크리스트, 보상 장비 연동
│   ├── items-db.js             # [2차] 7개 탭 아이템/어빌/부가옵션 DB, 비교, 상세 모달, [장착] 연동
│   ├── calc.js                 # [3차] 10탭 계산기 허브 + #1 명중·크리티컬 계산기 고도화
│   ├── calc-buff.js            # [3차] #4 경험치 버프 · #5 레어 버프 공용 계산기 엔진
│   ├── calc-phase-a.js         # [3차] #2 상속서 · #3 에타 · #6 무기 강화 대미지 계산기 엔진
│   ├── calc-phase-b.js         # [3차] #7 사냥터 1킬 · #8 장비 재료 · #9 인크립트 DP 최적화 엔진
│   ├── calc-damage.js          # [3차] #10 계수 · 대미지 계산기 (3프리셋 · 보스 관통 · 에타 캡)
│   ├── info-hub.js             # [정보 허브] 스킬 정보(19캐릭) · 주간 시드 한도 · 정보 표 6종
│   ├── sim-hub.js              # [시뮬레이터] 인크립트·강화·코어·렐릭·시에나·에이라·재분배·누적확률 (9종)
│   ├── guide-hub.js            # [4차 가이드] 버닝/노버닝 스펙업 동선 · 보스 공략 요약
│   └── app.js                  # 앱 부팅, 데이터 폴백 로드, 필터/검색/모달 컨트롤러
├── data/
│   ├── quests.json             # [1차] 퀘스트·숙제·선행조건·이동경로 DB (29개 노드)
│   ├── quests.data.js          # [자동 생성] file:// 로컬 실행 폴백 스크립트
│   ├── items.json              # [2차/3차] 정제 장비 DB (39종, 아퀼~세크리스 5셋/코어 완비)
│   ├── abilities.json          # [2차] 핵심 어빌리티 DB (16종)
│   ├── options.json            # [2차] 공식 부가옵션 DB (36종, 이솔렛 서브검 규칙 포함)
│   ├── items.data.js           # [자동 생성] Phase 2 file:// 로컬 실행 폴백 스크립트
│   ├── calc-hit.json           # [3차] 명중·크리티컬 계산기 상수 (사냥터 35종·칭호·버프·보스)
│   ├── calc-hit.data.js        # [자동 생성] Phase 3 file:// 로컬 실행 폴백 스크립트
│   ├── calc-buffs.json         # [3차] 경험치(32종)·레어(34종) 버프 상수 및 상호배타 그룹
│   ├── calc-buffs.data.js      # [자동 생성] Phase 3 file:// 로컬 실행 폴백 스크립트
│   ├── calc-phase-a.json       # [3차] 상속서 · 에타(Lv 1~100) · 무기 강화 대미지(+0~+15) 상수
│   ├── calc-phase-a.data.js    # [자동 생성] Phase 3 file:// 로컬 실행 폴백 스크립트
│   ├── calc-phase-b.json       # [3차] 사냥터 1킬 · 장비 재료(8부위+이솔렛) · 인크립트 최적화 상수
│   ├── calc-phase-b.data.js    # [자동 생성] Phase 3 file:// 로컬 실행 폴백 스크립트
│   ├── calc-damage.json        # [3차] 계수 · 대미지 (19캐릭터 · 패시브 8종 · 시너지 7종 · 보스 7종)
│   └── calc-damage.data.js     # [자동 생성] Phase 3 file:// 로컬 실행 폴백 스크립트
│   ├── info-skills.json        # [정보] 19캐릭터 · 597스킬 계수표
│   ├── info-skills.data.js     # [자동 생성] 정보 허브 file:// 로컬 실행 폴백 스크립트
│   ├── info-pages.json         # [정보] 주간 시드·전투버프·경험치·레어·에타·소울링크·크라운
│   └── info-pages.data.js      # [자동 생성] 정보 허브 file:// 로컬 실행 폴백 스크립트
│   ├── sim-data.json           # [시뮬레이터] 9종 확률·기대값·실측 비교 상수
│   ├── sim-data.data.js        # [자동 생성] 시뮬레이터 file:// 로컬 실행 폴백 스크립트
│   ├── guide-data.json         # [4차 가이드] 버닝/노버닝 스펙업 · 직업 추천 · 룬/펫 · 보스 6종
│   └── guide-data.data.js      # [자동 생성] 가이드 file:// 로컬 실행 폴백 스크립트
├── assets/images/              # 카테고리별 분리 이미지 (WebP 권장)
│   ├── equipment/
│   ├── ability/
│   ├── avatar/
│   ├── ext_weapon/
│   ├── ext_costume/
│   ├── hair/
│   ├── options/
│   └── calc/                   # [로컬 전용 · .gitignore] 계산기 아이콘 추출본 + manifest.js
└── scripts/
    ├── inspect_tw.py           # Zero-dependency HTML/HAR 구조 진단
    ├── extract_tw.py           # Zero-dependency SingleFile HTML/HAR → JSON/CSV/WebP 추출
    ├── extract_calc_icons.py   # 계산기 10종 SingleFile HTML 아이콘 일괄 추출 + manifest.js 생성
    ├── sync_data_js.py         # JSON 무결성·교차참조 검증 및 *.data.js 동기화
    └── build_preview.py        # 단일 HTML 미리보기 번들러
```

---

## 계산기 설정 센터 1차-A

- 내 캐릭터에서 명중·대미지·1킬·경험치·레어 상세를 관리한다. 기존 링크는 해당 모달로 연결하고 계산 엔진 호출은 유지한다.
- 초기 스킬은 계산 유형과 일치하는 첫 스킬을 사용한다. 저장된 다른 유형의 기본값만 교정하고 직접 입력한 스킬 수치는 보존한다.
- 내실 고정 계수는 장비·스탯 계수에 합산한다. 계산기 장비와 어드바이저 도핑은 활성 빌드 프리셋에 저장한다.

## 2. 4개 핵심 모듈 로드맵

1. **[1차 완료] 퀘스트·숙제 선행 관계도 (`quests.json`)**
   - 4축 분류 체계: `category`(`story`/`limit`/`system`/`dungeon`), `priority`(`required`/`recommended`/`optional`), `cycleType`(`once`/`daily`/`weekly`/`ongoing`), `tier`(`0`~`5`).
   - 선행 경로(주황)/후행 해금(초록 점선) 역추적 하이라이트 및 필수 선행 클로저(`필수 선행` 배지).
   - 영구 해금 이력(`achievedIds`)과 일일/주간 숙제 체크(`dailyDoneIds`/`weeklyDoneIds`) 분리로 KST 리셋 후에도 후행 콘텐츠 잠김 방지.
   - 다중 캐릭터(부캐) 프로필 관리 및 `job` 프리셋 예약, 전체 진행도 백업/복원(JSON).
   - 2026.12 최신 패치 반영: 5차 각성 리라 대화 `[7번]` 간편 조합, 아카드 아티팩트/카타콤 금관장식 교환, 루미나의 회랑(2026.07.23), 감정 격리실(2026.11.26).
2. **[2차 완료] 아이템 & 공식 부가옵션 DB (`items.json`, `abilities.json`, `options.json`)**
   - 7개 서브탭(장비·어빌리티·공식 부가옵션·아바타·확장 무기·확장 의상·헤어), 한계작 총합 토글(`maxStats` 절대 상한치 및 `enchantLimit` 추가치 모두 지원), 최대 3개 장비 비교 Dock/모달.
   - 예외 규칙 안내: 이솔렛 서브검은 손목 부위 부가옵션 적용 (`optionSlot: "손목"`).
   - `quests.json`의 `rewardItemIds` ↔ `items.json` `sourceQuestIds` 양방향 모달 교차 연동.
   - 로컬 `inspect_tw.py` / `extract_tw.py`로 추출한 개인 JSON을 UI에서 바로 불러오기 지원 (`DB` 탭).
3. **[3차 완료] 계산기 허브(10탭) — 10종 전체 완료 (`#1~#10`)**
   - 상단 10개 계산기 서브탭 허브(`#calcSubTabs`): **Phase A + B + C 10종 전체 완료** (`#1 명중·크리티컬`, `#2 상속서`, `#3 에타`, `#4 경험치 버프`, `#5 레어 버프`, `#6 무기 강화 대미지`, `#7 사냥터 1킬`, `#8 장비 재료`, `#9 인크립트 최적화`, `#10 계수·대미지`).
   - `#10 계수 · 대미지` (`js/calc-damage.js`, `data/calc-damage.json`):
     - 3개 독립 프리셋(복사 지원), 19캐릭터 스킬 프리셋, 5계열(STAB/HACK/물리복합/MATK/MR) 가중치 계산.
     - 10부위 계수 테이블(장비 DB 연동 · 부위 ON/OFF · 연마/광택 `+10` · 어빌/시에나 입력), 8종 패시브(`damage.*` 아이콘 8종), 7종 파티 시너지, 8대 배율 곱연산, 7종 보스 방어 관통 컷 점검, 에타 레벨별 맥뎀 캡 클램핑.
     - 타 계산기 연동: `#1 명중` 장비/DEX 가져오기, `#6 무기 강화` 추가 대미지 가져오기, `#7 사냥터 1킬` `getEtaMaxDamage()` 공유.
   - `#7 사냥터 1킬 · #8 장비 재료 · #9 인크립트 최적화` (`js/calc-phase-b.js`, `data/calc-phase-b.json`):
     - **사냥터 1킬**: 에타 레벨별 맥뎀 상한 / 직접 대미지 듀얼 모드, `#6 무기 강화 값 불러오기` 연동, `onekill.*` 아이콘 5종 연동, HP 대비 % 바 및 n킬 판정.
     - **장비 재료**: 8부위 + 이솔렛 서브검(`손목__isolet`) 레시피, 동일 재료 단가 실시간 공유 및 브라우저 저장, NPC 고정가 흥정(-10%) 토글, 단계별 비중 바.
     - **인크립트 최적화**: 장비 DB 한계치 연동, 비아누(`0.070% → 0.010%`) / 에타(`고정 1.0%`) + 20% 할인(시드 전용) + 빈 슬롯 토글, 2D DP 혼합 주문서 기대비용 최소화 및 단일 주문서 비교표.
   - `#2 상속서 · #3 에타 · #6 무기 강화 대미지` (`js/calc-phase-a.js`, `data/calc-phase-a.json`):
     - **상속서**: 인크립트 횟수(`0~60`) · 총합 구간별 기본/+1장 산출, 어비스 이상 2배, 이클립스 이상 70% 독립 버림 + `합성 횟수 MAX` 경고 배너, 상속 불가 항목 안내.
     - **에타**: `Lv 1~100` 구간 및 퀵 목표 칩(`21/41/61/81/91/100`), 5종 획득처 일일 수급 토글, 3색 소요일 비중 바 및 7종 누적 재료표(로컬 추출 아이콘 `eta.*` 연동).
     - **무기 강화 대미지**: 장비 DB 무기 불러오기(`한계작/기본` 토글), 6개 무기 계열 계수, `+0~+11` 고정 상수 및 `+12~+15` 공식 5등급 확률 바, 선택 입력 `내 추가 대미지` 등급/위치 판정.
   - `#4 경험치 버프 · #5 레어 버프` (`js/calc-buff.js`, `data/calc-buffs.json`): 공용 버프 엔진 1개로 구현, 곱연산/합연산 분리 계산, 상호배타 그룹 자동 교체, 가변 수치(`투구 부가 경험치`/`시오칸 코어`/`그외 이벤트 버프`) 인라인 편집, 추출 아이콘 41종 풀 적용(+ 미추출 시 자동 배지 폴백).
   - 공식·상수 분리: 모든 수식과 수정 위치 맵을 `CALC_FORMULAS.md`에 기록하고, 패치 민감 상수(사냥터 35종·칭호·DEX/명중 버프·보스 컷라인)를 `data/calc-hit.json` (+ 자동 생성 `calc-hit.data.js`)으로 분리.
   - 2단 Step → Sticky Hero 결과 레이아웃, 직접 입력 / 기본 DEX+버프 계산(상호배타 자동 해제) 듀얼 모드, 10개 장비 슬롯(부위 on/off·어빌/부가/시에나 추가 명중·수동 오버라이드) + 내실 4행(렐릭·칭호·아바타·기타), 사냥터 35종 비교(여유/경계/부족 판정) 및 계산 과정 테이블.
   - 기존 기능 100% 유지: 크리티컬 수식 `(도핑 AGI × 2) + ((장비·내실 크리 + 보정) × 3)`, 장비 DB `[장착]`/`[장착 중]` 토글 연동(이솔렛 서브검 → `손목`), 4티어 5셋/9부위 풀셋 프리셋, 핵심 보스 컷라인 3종 + 커스텀 목표 및 부족량 역산 가이드.
   - 캐릭터 프로필(`profiles[].calc`)별 독립 저장 및 백업/복원 지원.
4. **[4차 완료] 스펙업 가이드 · 보스 공략 · 시뮬레이터 9종 전체 완료 (메뉴 전체 `ready`)**
   - `js/guide-hub.js` (`data/guide-data.json`): 버닝/노버닝(2026.07.23) 동선 체크리스트, 19직업 프로필 자동 연동 추천 배너, 룬·펫 스킬 1~13순위, ELSO 파밍처, 보스 6종(이클립스 6보스~감정 격리실·환희/슬픔) 컷라인 & 공략 요약.
   - `js/sim-hub.js` (`data/sim-data.json`): 인크립트, 장비 강화, 코어 강화, 신조 렐릭, 시에나 기운/증폭, 에이라의 망치(7행 추천 잠금 기준표), 재분배(19캐릭 임계점), 누적 확률(TWDB 비아누 14단계 실측 비교표) 9종 전체 구현.

---

### 도감 · DB 탐색

- 페이지 안에서 장비·외형 DB와 시스템 백과를 전환한다. 분류와 대상 경로는 `js/nav.js`의 도감 · DB 메뉴를 사용한다.
- 장비·외형 DB의 기본 분류는 장비, 어빌리티, 공식 부가옵션, 외형이다. 외형 안에서 아바타, 확장 무기, 확장 의상, 헤어를 선택한다.
- 시스템 백과는 주간 보상·성장, 버프, 스페셜·칭호·펫, 기초·최신 시스템으로 묶는다. 크라운은 상단 도감 · DB 메뉴에서도 바로 연다. 라이브와 캐릭터 분석은 각 상단 메뉴에서 연다.
- 1024px 이하에서는 그룹 선택기에서 현재 분류를 표시한다. 본문은 문서 스크롤을 사용하고 넓은 표는 표 영역 안에서 가로 스크롤한다. 메뉴 전환과 다시 렌더링 시 키보드 포커스를 유지한다.
- 기존 경로 ID, URL 방식, 데이터 로딩 방식, 검색·필터, 장비 3종 비교를 유지한다.

## 3. `file://` 호환 비모듈 스크립트 규칙

브라우저 CORS 정책으로 로컬 `file://` 환경에서는 ES Module(`<script type="module">`)과 `fetch("./data/quests.json")`이 차단됩니다. 이를 해결하기 위해:
- 모든 JS 파일은 전역 네임스페이스(`window.TWState`, `window.TWGraph`, `window.TWDetail`, `window.TWItems`, `window.TWCalc`, `window.TWNav`, `window.TWApp`)를 사용하는 일반 `<script>`로 로드합니다.
- 정적 서버(`http://`/`https://`)에서는 `fetch("./data/quests.json")`을 우선 사용하고, 실패 시 `data/quests.data.js`의 `window.TW_FALLBACK_DATA.quests`로 자동 폴백합니다.

---

## 4. `localStorage` 상태 스키마 (`tw_db_state_v4`)

```json
{
  "schemaVersion": 4,
  "activeProfileId": "main",
  "theme": "dark",
  "profiles": [
    {
      "id": "main",
      "name": "본캐",
      "job": "미지정",
      "completedIds": [],
      "achievedIds": [],
      "dailyDoneIds": [],
      "weeklyDoneIds": [],
      "completedSteps": [],
      "lastDailyKey": "2026-12-21",
      "lastWeeklyKey": "2026-12-21",
      "calc": {
        "activeSubTab": "hit",
        "calcType": "찌르기",
        "useMaxStats": true,
        "includeFullSet": false,
        "dexMode": "direct",
        "dopedDex": 650,
        "dopedAgi": 550,
        "baseDex": 310,
        "hitBuffs": {},
        "bonusAcc": 0,
        "bonusCrit": 0,
        "bonuses": { "excavation": false, "avatarTitle": false, "optionBuff": false },
        "equipped": { "무기": null, "갑옷": null, "손목": null, "투구": null, "머리": null, "몸": null, "손": null, "다리": null, "효과": null, "아티팩트": null },
        "slotEnabled": { "무기": true, "갑옷": true, "손목": true, "투구": true, "머리": true, "몸": true, "손": true, "다리": true, "효과": true, "아티팩트": true },
        "slotExtras": {},
        "accRows": {
          "relic": { "enabled": true, "baseAcc": 17, "abilityAcc": 0 },
          "title": { "enabled": true, "id": "none" },
          "avatar": { "enabled": true, "acc": 15, "crit": 0 },
          "etc": { "acc": 0, "crit": 0 }
        },
        "overrides": {},
        "selectedGroundId": "",
        "selectedBossId": "eclipse_6",
        "customBoss": { "enabled": false, "acc": 2500, "crit": 4600 }
      }
    }
  ]
}
```
- **자동 리셋 기준:** 한국 표준시(`Asia/Seoul`, KST) 매일 `00:00` (`dailyDoneIds` + 일일 동선 스텝 초기화), 매주 월요일 `00:00` (`weeklyDoneIds` + 주간 동선 스텝 초기화). `achievedIds`와 `completedIds`는 절대 초기화하지 않습니다.
- **레거시 마이그레이션:** 기존 v3 키(`tw_quest_graph_completed_v3`, `tw_quest_graph_steps_v3`)가 존재하면 최초 로드 시 자동으로 v4 구조로 변환합니다.

---

## 5. 저작권 및 데이터 분리 운영 원칙

- 로컬 수집 HTML/HAR 파일(`TW/`, `*.har`), 원시 추출 결과(`TW_extracted/`), 추출된 계산기 인게임 아이콘(`assets/images/calc/*`, `.gitkeep` 제외)은 `.gitignore`로 관리하며 개인 로컬 환경에서만 표시합니다.
- 계산기 UI는 `assets/images/calc/manifest.js` (`window.TW_CALC_ICONS`)가 없는 공개 배포 환경에서도 404 오류 없이 내장 파스텔 SVG/텍스트 배지로 자동 폴백됩니다.
- 공개 정적 호스팅(GitHub Pages 등) 배포 시에는 직접 검증·정리한 퀘스트, 가이드, 공식 부가옵션, 계산기 수식, 핵심 종결 장비(피타~세크리스) 데이터를 중심으로 제공합니다.

### 내 캐릭터 목표 HUD
보스전과 사냥터에서 유형 필터와 지역 → 개별 대상 선택창을 제공한다. 개별 몬스터의 공략과 전체 컷 표를 연결하고 입장 조건, 생존·기믹, 능력치 5개를 구분한다. 착용 비교 중에도 변경 후 판정을 표시한다.

- monsters.json의 entryReqs와 cuts를 사용한다. 미등록 코어 요구량이나 HP를 추정하지 않는다.
- 부족량은 현재값에서 최소 컷을 뺀 값이다. 권장 컷이 따로 있으면 쾌적 기준으로 구분한다. 사냥터의 별도 1킬 계산 기준을 바꿔도 선택한 몬스터를 유지한다.

대미지·1킬 계산기도 지역 및 대상 선택을 공유한다. 선택한 대상의 계산 기준이 없으면 미공개 상태를 표시한다.

- 우측 분석의 예상딜, 컷, 레이더는 선택한 몬스터의 계산 기준만 사용한다. 보스 방어 수치가 미공개이면 HUD와 분석 막대에 `기믹/장비 기준`을 표시하고, 컷 영역에 해당 대상의 입장 조건과 생존·기믹을 표시한다.
- 7대 순수 스탯 중 하나라도 310을 넘으면 입력 즉시 경고를 표시하고 입력 및 저장값은 그대로 유지한다.
- HUD 변화량은 TO-BE 착용 비교에 표시한다. 명중 상세 모달의 보스 컷은 `monsters.json`의 등록된 명중·크리 최소값을 사용한다.
- 내 캐릭터의 명중 계산기 동기화는 두 입력 모드의 최종 명중·크리를 일치시킨다. 기본 DEX + 버프 모드는 렐릭, 장비의 DEX·AGI 보정 및 수동 도핑을 반영한다.
- 신규 프리셋은 캐릭터의 첫 스킬로 시작한다. 기존 0번 스킬의 구 기본값을 보정하고 직접 수정한 값은 유지한다. 공격 타입 전환은 7개 순수 스탯이 이전 타입 기본값과 모두 일치할 때 새 기본값을 적용한다.


## 장비 시세와 업그레이드 추천

- `market-data.json`의 장비 완제품 기준가(티어·부위군·등급)와 강화 단가를 추천과 어드바이저가 공유한다. 브라우저 수정값이 공용값보다 우선하며, 공용 기준일이 바뀌면 초기화 버튼을 표시한다. 어드바이저에 직접 입력한 비용은 우선 적용한다.
- 추천은 직업·계열에 맞는 티어 대표를 고르고, 목표 몬스터의 명중·크리 최소 컷 부족량 해소와 지원 장비에서 일반 장비로 전환하는 이점을 평가한다. 계열 교정을 우선하고 즉효·다음 실전 단계·최종 목표 순으로 최대 세 가지를 표시한다. 改-세크리드 추천은 현재 슬롯이 이클립스 이상일 때만 제공한다.
