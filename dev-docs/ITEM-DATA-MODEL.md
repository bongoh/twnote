# 아이템 데이터 모델

원본은 data/item-catalog.json이다. facts, icons, recipeUnits를 저장한다. generatedIcons와 generatedIds는 scripts/build_item_catalog.py가 data/item-catalog.data.js에 생성한다. 런타임 카탈로그는 기존 퀘스트·제작·장비·스킬·몬스터 데이터를 결합한다. iconMatch는 exact, shared, fallback이며 iconShape는 이름과 분류에서 계산한다. 거래와 재획득은 true, false, 미입력·null을 구분한다. 검수 레이어의 재획득은 `"conditional"`도 지원한다. 적용 범위는 획득처에, 예외 조건은 근거와 경고에 기록한다.

`generatedIntel`에는 저장소 근거, 추가 아이템, 승인·수동 레이어와 외형 건수를 싣는다. 런타임은 기존 카탈로그 관계를 등록한 뒤 개별 아이템 ID에 검수 데이터를 병합한다. 장비 레코드를 일반 재료로 복제하지 않는다. 외형 원본과 썸네일 경로는 기존 cosmetics 데이터에 둔다.

수동 레이어의 `questLinks`는 퀘스트 ID와 준비 수량을 보완한다. 수량을 모르면 `null`을 사용한다. 기존 `requiredItems`의 동일 ID 관계가 우선한다. `boxAction`과 `boxTiming`은 아이템별 사용 권장 정보를 제공한다. 보스 공략의 `valuableDrops`는 공략 행동과 시장 레코드를 상호 참조한다. 거래 가능 여부는 카탈로그의 거래 필드 또는 사용자 툴팁 실측에서 확인한다.
