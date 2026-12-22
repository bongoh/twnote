// Auto-generated from data/calc-inner.json by scripts/sync_data_js.py for file:// fallback
window.TW_FALLBACK_DATA = window.TW_FALLBACK_DATA || {};
window.TW_FALLBACK_DATA.calcInner = {
  "version": "2026.12",
  "catalog": [
    {
      "id": "core",
      "name": "테시스 코어 (6부위)",
      "cycle": "일일 / 주간",
      "cycleType": "daily",
      "homework": "어비스 코어 던전(일) + 머큐리얼·어비스·이클립스 코어 마스터(주) → 불필요 코어는 리타 분해",
      "effect": "주스탯 코어 6부위 4진 4강 시 최종 대미지 +5% · 감정 격리실 총합 210+ 조건",
      "questId": "core_master",
      "toggleKey": "core"
    },
    {
      "id": "relic",
      "name": "신조 · 루나 렐릭 (2부위)",
      "cycle": "일일 / 주간",
      "cycleType": "weekly",
      "homework": "디르웬 태양 렐릭 +10 → 산스루 센우크 신조 교환 → 고대 렐릭의 성소 주간 파밍",
      "effect": "DEX / AGI 150~200+ 명중·크리 보정 · 렐릭 부가옵션(공피/피저)",
      "questId": "shinjo_relic",
      "toggleKey": "relic"
    },
    {
      "id": "soul_link",
      "name": "소울 링크 (10종)",
      "cycle": "상시",
      "cycleType": "ongoing",
      "homework": "대표 캐릭터 에타·전투력 연계 + 소울 포인트·힌덴의 가루·빛나는 강화석·코어 가루/결정 수급",
      "effect": "링크 스탯 +50 · 크리 배율 +30% · 최종 대미지 +20% · 코어 전이 100%",
      "infoTab": "soul_link",
      "toggleKey": "soulLink"
    },
    {
      "id": "eta",
      "name": "에타 (Eta Lv.1~100)",
      "cycle": "일일",
      "cycleType": "daily",
      "homework": "클라드 루이노 자동교환 버프 + 기억의 숲 모르페우스 라피스 일퀘(+TP 1,000 의뢰서)",
      "effect": "대미지 캡 316만 → 2,950만 · 2레벨당 각성 뎀 +1% · 스탯/방어 상한 확장",
      "questId": "eta_system",
      "toggleKey": "eta"
    },
    {
      "id": "excavation",
      "name": "발굴지 비석 & 라이도 커프",
      "cycle": "일일 / 주간",
      "cycleType": "daily",
      "homework": "아르카디아 중심부 2시 포탈 미니게임 5 · 포탈 8 · 열쇠 4 · 이공간 (퇴장 전 적중검 조합 필수)",
      "effect": "중앙 비석 주스탯·명중·크리 각 최대 +140 · 적중검 피해저항 +6%",
      "questId": "excavation",
      "toggleKey": "excavation"
    },
    {
      "id": "siena",
      "name": "시에나 증폭 (1→10단계)",
      "cycle": "상시",
      "cycleType": "ongoing",
      "homework": "시에나 기운 부여 후 장비 10부위 증폭 단계 순차 강화",
      "effect": "장비별 별도 곱연산 시에나 대미지% 대폭 증가",
      "toggleKey": "siena"
    },
    {
      "id": "rune",
      "name": "룬 레벨 & 아그네스 웨이브",
      "cycle": "주간",
      "cycleType": "weekly",
      "homework": "네냐플 아그네스 주간 소환 웨이브 (TP 부스팅 권장)",
      "effect": "룬 Lv.40 (루미나의 회랑 입장 필수) · 정의의 심판 / 심연의 룬 패시브",
      "questId": "rune_agnes",
      "toggleKey": "homework"
    },
    {
      "id": "end_homework",
      "name": "카타콤 금관장식 · 감정 격리실 · 크라운",
      "cycle": "주간",
      "cycleType": "weekly",
      "homework": "망각의 카타콤(주 5회→금관장식) · 감정 격리실(주 3회→감정 코어 조각) · 크라운 시즌",
      "effect": "아카드 아티팩트 · 감정의 코어 조각(주 15개) · 크라운 스탯 +20~+60+",
      "questId": "emotion_chamber",
      "toggleKey": "homework"
    }
  ],
  "excavation": {
    "maxStat": 140,
    "dailyColorPieces": 12,
    "tiers": [
      {
        "id": "low",
        "label": "하급 조합 조각 (+1 확정)",
        "avgGain": 1.0,
        "piecesPerTry": 1,
        "colorPiecesPerTry": 2
      },
      {
        "id": "mid",
        "label": "중급 조합 조각 (+1~2, 평균 +1.5)",
        "avgGain": 1.5,
        "piecesPerTry": 1,
        "colorPiecesPerTry": 3
      },
      {
        "id": "high",
        "label": "상급 조합 조각 (+2~4, 평균 +3.0)",
        "avgGain": 3.0,
        "piecesPerTry": 1,
        "colorPiecesPerTry": 5
      }
    ]
  },
  "homework": {
    "catacomb": {
      "defaultTarget": 5,
      "weeksPerCrown": 1.5,
      "weeklyRuns": 5
    },
    "emotion": {
      "weeklyRuns": 3,
      "shardsPerRun": 5,
      "defaultTarget": 60
    },
    "rune": {
      "targetLv": 40,
      "lvPerWeek": 3,
      "lvPerWeekTp": 6
    }
  },
  "defaultPricesMan": {
    "exp_essence": 0,
    "hinden_powder": 0,
    "shiny_stone": 0,
    "soul_point": 0,
    "core_powder": 0,
    "core_crystal": 0,
    "ruina_lapis": 0,
    "ruina_gemma": 0,
    "genero_gemma": 0,
    "aeonis_lapis": 0,
    "withered_flower": 0,
    "architect_ring": 0,
    "elso_per_10k": 0
  }
};
