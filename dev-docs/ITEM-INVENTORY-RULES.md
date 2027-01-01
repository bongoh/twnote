# 보유량과 목표 규칙

각 프로필의 itemPlan.inventory는 bag, storage, locked, favorite, note, expires, updatedAt을 보유한다. history는 최근 100건, goals는 목표, innerGoal은 내실 계산기의 저장된 결과다. 룬 그룹 이름은 itemPlan.group, 그룹 수량은 TWState.itemShared에 저장한다. allocations 요청을 프로필 순서, 남은 수량, 개인 부족량에 따라 배정한다. 미입력과 0은 구분한다. CSV·TSV는 미리보기에서 오류가 없는 경우에만 적용한다.

일괄 등록은 헤더에서 여는 접이식 드로어로 제공한다. 검색 결과가 비면 검색어 초기화, 필터 해제, 일괄 등록을 제공한다. 보유 중 필터는 개인 보유량 또는 현재 룬 그룹 재고가 양수인 항목을 표시하며, 룬 그룹 재고는 개인 수량에 더하지 않는다.
