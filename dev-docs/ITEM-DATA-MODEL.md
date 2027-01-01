# 아이템 데이터 모델

원본은 data/item-catalog.json이다. facts, icons, recipeUnits를 저장한다. generatedIcons와 generatedIds는 scripts/build_item_catalog.py가 data/item-catalog.data.js에 생성한다. 런타임 카탈로그는 기존 퀘스트·제작·장비·스킬·몬스터 데이터를 결합한다. iconMatch는 exact, shared, fallback이며 iconShape는 이름과 분류에서 계산한다. 거래와 재획득은 true, false, 미입력·null을 구분한다. 범위별 제한은 획득처에 기록한다.

`generatedIntel`에는 저장소 근거, 추가 아이템, 승인·수동 레이어와 외형 건수를 싣는다. 런타임은 기존 카탈로그 관계를 등록한 뒤 개별 아이템 ID에 검수 데이터를 병합한다. 장비 레코드를 일반 재료로 복제하지 않는다. 외형 원본과 썸네일 경로는 기존 cosmetics 데이터에 둔다.
