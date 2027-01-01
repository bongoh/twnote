# 아이템 데이터 확인 현황

집계 기준은 현재 Node VM의 런타임 카탈로그다. 전체 항목에는 장비·스킬·몬스터·NPC도 포함된다. 수치는 유일한 카탈로그 항목 또는 개별 관계 건수다.

| 구분 | 건수 |
|---|---:|
| trade 미확인 | 1963 |
| accountStorage 미확인 | 1965 |
| reacquirable 미확인 | 1968 |
| source 미확인 | 1713 |
| price 미확인 | 1947 |
| dropRate 미확인 | 1968 |

trade는 개인 거래, accountStorage는 룬 창고다. source는 획득처가 한 건도 없는 항목, price는 시장 데이터 연결이 없는 항목이다. dropRate는 구조화된 dropRate 필드가 없는 항목으로, 드랍 대상이 아닌 항목도 포함한다. 누락 필드와 명시적 null을 모두 미확인으로 집계했다.

검증 상태는 facts.verification.status에 명시된 값 기준이다. 공식 출처와 확인일이 있어도 해당 필드가 없으면 unverified로 집계한다. official 0, measured 0, community 0, estimated 0, unverified 1968, outdated 0. 이 숫자는 공식 출처가 없다는 뜻이 아니다.

공식 자료는 [2026년 10월 29일 패치](https://tales.nexon.com/News/Update/861), [2026년 11월 26일 패치](https://tales.nexon.com/News/Update/866), [5차 각성 안내](https://tales.nexon.com/News/Notice/131495)를 사용했다. 최신 인게임 툴팁 대조는 필요하다.
