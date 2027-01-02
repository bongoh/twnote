# 홈·헤더 리디자인 QA

Chrome 검증은 저장소의 정적 페이지를 임시 사본으로 실행했다. 사본에만 테스트 비밀번호를 설정했고 실제 로그인 폼을 통과했다.

| 상태 | 확인 항목 | 결과 |
| --- | --- | --- |
| PASS | Chrome 반응형 | 1440px·768px·390px × 라이트/다크 × `file://`/HTTP 12개 조합. 가로 넘침 0건, 헤더 58px, 768px 이하 햄버거, 주요 소식 4/2/1열. |
| PASS | 파노라마와 퀵 카드 | 로컬 WebP 4장 로드 및 화면 캡처 확인. 배경 픽셀의 최악 조건을 적용한 대비 하한은 타이틀 12.10:1, 퀵 카드 부제 9.15:1. 브라우저에서 hero.webp 요청을 차단했을 때 로컬 구름·별빛 SVG가 표시됐다. |
| PASS | 홈과 헤더 동작 | 30분/1시간/전체, 홈 검색 포커스와 입력 이관, `/`·`Ctrl+K`, 검색 ESC 후 포커스 복귀, 내 캐릭터·백과사전, 모바일 메뉴, 계산기 드롭다운과 하위 경로, 백업 메뉴, 주간 체크리스트, 수익, 크라운, 필드보스, 버닝 D-day와 목표 재료 확인. |
| PASS | 기능 및 데이터 기준선 | 변경 전 DOM ID와 홈 이벤트 속성 전수 유지 확인. Phase 1~4 21건과 아이템 검증 스크립트 5종 통과. 통합 검색 5분류 전수, 실전 아이템 988종·공식 승인 ID 172개 기준 데이터, 잉여 3갈래와 툴팁 실측·백업 복원을 확인했다. [Batch 02 QA](ITEM-BATCH-02-QA.md) |
| PASS | 정적 검증 | 변경 JS `node --check`, `sync_data_js.py`, `audit_all.py` 14 PASS·0 FAIL·2 INFO, 계산기 23 PASS, 카탈로그·근거 파이프라인, `git diff --check`. 생성 데이터 차이 0건. |
| MANUAL REQUIRED | 배포 환경 | GitHub Pages와 Cloudflare Pages 공개 주소에서 실제 배포 후 확인이 필요하다. |
| ENVIRONMENT BLOCKED | 패키지 명령 | 패키지 매니페스트가 없어 pnpm 계약 검사·전체 검사·빌드를 실행할 수 없다. |

## 홈 일러스트

내장 ImageGen으로 생성한 결과를 [로컬 배너 디렉터리](../assets/images/banners/)에 WebP로 저장했다. 생성 프롬프트는 아래와 같다.

- `hero.webp` — Wide panorama for a Korean fantasy RPG fan utility landing page. Original watercolor storybook landscape: bright cerulean sky, billowing ivory clouds with tiny glittering stars, distant blue-roofed fantasy academy towers on the outer left and right, soft green hills and distant cherry trees. Leave a serene soft pale-blue open sky across the central half for a website title; each lateral edge has beautiful illustrated details. Sunny airy atmosphere, fine watercolor paper grain, sophisticated vintage fantasy book cover, cinematic horizontal composition. Full-bleed artwork, no frame, no text, no existing game assets, no characters, no logos.
- `quick-1.webp` — Wide horizontal storybook watercolor illustration for a fantasy item encyclopedia card. On the right half a large leather-bound illustrated catalog with brass clasp, tiny sapphire potion bottles and amber crystals, elegant painterly warm amber light, wooded library in deep indigo shadow in left half reserved for website text. Horizontal 2:1 composition, no text, no letters, no logos, no borders.
- `quick-2.webp` — Wide horizontal storybook watercolor illustration for a fantasy character planner card. On the right half original magical knight's ivory coat and gilded violet accessories on a tailor's mannequin, fantastical dressing room with tall arched window, palest lilac and blue moonlight, quiet darker left side reserved for website text. Horizontal 2:1 composition, no lettering, no brand, no borders, no existing game characters.
- `quick-3.webp` — Wide horizontal storybook watercolor illustration for a fantasy RPG calculator card. On the right half a luminous blue gold astrolabe and floating crystal, on a midnight indigo fantasy observatory desk, delicate gold geometry, plum-blue shadows and subtle warm accents, dark quiet left half for website text. Horizontal 2:1 composition, no writing, no frame, no logos.
