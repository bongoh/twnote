// Auto-generated from data/calc-phase-a.json by scripts/sync_data_js.py for file:// fallback
window.TW_FALLBACK_DATA = window.TW_FALLBACK_DATA || {};
window.TW_FALLBACK_DATA.calcPhaseA = {
  "version": "2026.12",
  "inherit": {
    "maxIncCount": 60,
    "grades": [
      {
        "id": "normal",
        "label": "일반",
        "mult": 1,
        "statRatio": 1,
        "requiresFusionMax": false,
        "badge": "×1"
      },
      {
        "id": "abyss",
        "label": "어비스 이상",
        "mult": 2,
        "statRatio": 1,
        "requiresFusionMax": false,
        "badge": "×2"
      },
      {
        "id": "eclipse",
        "label": "이클립스 이상",
        "mult": 2,
        "statRatio": 0.7,
        "requiresFusionMax": true,
        "badge": "×2 · 70%"
      }
    ],
    "rules": {
      "baseInc1": {
        "maxInc": 1,
        "baseScrolls": 1,
        "rangeMin": 12,
        "rangeMax": 18
      },
      "baseInc2Plus": {
        "startMin": 19,
        "stepPerInc": 6,
        "spanWidth": 5
      }
    },
    "formulaNotes": [
      "[1] 인크립트 횟수 0~1회: 기본 상속서 1장 (분리 기준 스탯 합계 12~18). 총합이 18을 초과하면 +1장 추가되어 2장이 필요하며, 12 미만이어도 1장 미만으로 줄어들지 않습니다.",
      "[2] 인크립트 횟수 2회 이상(n회): 기본 상속서 n장. 기준 스탯 구간은 [19 + (n-2)×6] ~ [24 + (n-2)×6]이며, 총합이 상한(24 + (n-2)×6)을 초과하면 +1장이 추가됩니다.",
      "[3] 상속 대상 등급이 어비스 이상(어비스·이클립스 등)이면 필요 상속서 수량이 기본의 2배(×2)가 됩니다.",
      "[4] 이클립스 이상 장비에 상속할 경우, 각 스탯은 독립적으로 70% 적용 후 소수점 버림(Math.floor(stat × 0.7))되며 대상 장비의 합성 횟수가 MAX여야 합니다."
    ],
    "nonInheritableNotices": [
      "강화 수치(+0~+15) 및 추가 대미지 옵션은 상속되지 않습니다.",
      "어빌리티, 공식 부가옵션, 시에나 인챈트, 외형/염색 정보는 이전되지 않습니다.",
      "추출 대상 장비의 스탯 합계가 0 이하인 경우 상속서를 사용할 수 없습니다.",
      "이클립스 이상 장비로 상속할 때 합성 횟수가 MAX가 아니면 진행할 수 없습니다.",
      "改-세크리드 장비 및 에테리얼 튜브(디펜시오)는 상속할 수 없으며, 전용 업그레이드(갤럭시 스톤·에테르 오브 등)만 가능합니다."
    ]
  },
  "eta": {
    "minLv": 1,
    "maxLv": 100,
    "quickGoals": [
      21,
      41,
      61,
      81,
      91,
      100
    ],
    "materials": [
      {
        "id": "exp_essence",
        "name": "경험의 정수",
        "iconKey": "eta.경험의_정수",
        "fallbackBadge": "정수",
        "timeGated": false,
        "levelNote": "Lv 1~100 전 구간"
      },
      {
        "id": "ruina_lapis",
        "name": "루이나 라피스",
        "iconKey": "eta.루이나_라피스",
        "fallbackBadge": "라피스",
        "timeGated": true,
        "colorKey": "lapis",
        "levelNote": "Lv 5~20 구간"
      },
      {
        "id": "ruina_gemma",
        "name": "루이나 젬마",
        "iconKey": "eta.루이나_젬마",
        "fallbackBadge": "루젬",
        "timeGated": true,
        "colorKey": "gemma",
        "levelNote": "Lv 21~40 구간"
      },
      {
        "id": "genero_gemma",
        "name": "제네로 젬마",
        "iconKey": "eta.제네로_젬마",
        "fallbackBadge": "제젬",
        "timeGated": true,
        "colorKey": "genero",
        "levelNote": "Lv 41~99 구간"
      },
      {
        "id": "aeonis_lapis",
        "name": "에오니스 라피스",
        "iconKey": "eta.에오니스_라피스",
        "fallbackBadge": "에오",
        "timeGated": false,
        "levelNote": "돌파 (20·40·60·80·90)"
      },
      {
        "id": "withered_flower",
        "name": "레이티아의 시든 꽃",
        "iconKey": "eta.레이티아의_시든_꽃",
        "fallbackBadge": "꽃",
        "timeGated": false,
        "levelNote": "Lv 81~99 구간"
      },
      {
        "id": "architect_ring",
        "name": "설계자의 반지",
        "iconKey": "eta.설계자의_반지",
        "fallbackBadge": "반지",
        "timeGated": false,
        "levelNote": "Lv 90→91 돌파"
      }
    ],
    "tiers": [
      {
        "from": 1,
        "to": 4,
        "exp_essence": 100,
        "ruina_lapis": 0,
        "ruina_gemma": 0,
        "genero_gemma": 0,
        "withered_flower": 0
      },
      {
        "from": 5,
        "to": 20,
        "exp_essence": 100,
        "ruina_lapis": 60,
        "ruina_gemma": 0,
        "genero_gemma": 0,
        "withered_flower": 0
      },
      {
        "from": 21,
        "to": 40,
        "exp_essence": 125,
        "ruina_lapis": 0,
        "ruina_gemma": 25,
        "genero_gemma": 0,
        "withered_flower": 0
      },
      {
        "from": 41,
        "to": 60,
        "exp_essence": 175,
        "ruina_lapis": 0,
        "ruina_gemma": 0,
        "genero_gemma": 30,
        "withered_flower": 0
      },
      {
        "from": 61,
        "to": 70,
        "exp_essence": 250,
        "ruina_lapis": 0,
        "ruina_gemma": 0,
        "genero_gemma": 30,
        "withered_flower": 0
      },
      {
        "from": 71,
        "to": 80,
        "exp_essence": 300,
        "ruina_lapis": 0,
        "ruina_gemma": 0,
        "genero_gemma": 30,
        "withered_flower": 0
      },
      {
        "from": 81,
        "to": 99,
        "exp_essence": 500,
        "ruina_lapis": 0,
        "ruina_gemma": 0,
        "genero_gemma": 40,
        "withered_flower": 40
      }
    ],
    "milestones": [
      {
        "lv": 20,
        "aeonis_lapis": 1
      },
      {
        "lv": 40,
        "aeonis_lapis": 3
      },
      {
        "lv": 60,
        "aeonis_lapis": 3
      },
      {
        "lv": 80,
        "aeonis_lapis": 3
      },
      {
        "lv": 90,
        "aeonis_lapis": 5,
        "architect_ring": 1
      }
    ],
    "sources": [
      {
        "id": "will",
        "name": "에타의 의지",
        "desc": "일일 기본 수급 (라피스 10 / 루이나 2 / 제네로 2)",
        "defaultOn": true,
        "daily": {
          "ruina_lapis": 10,
          "ruina_gemma": 2,
          "genero_gemma": 2
        }
      },
      {
        "id": "box",
        "name": "에타의 의지 레벨업 상자",
        "desc": "레벨업 상자 개봉 (라피스 10 / 루이나 2 / 제네로 2)",
        "defaultOn": true,
        "daily": {
          "ruina_lapis": 10,
          "ruina_gemma": 2,
          "genero_gemma": 2
        }
      },
      {
        "id": "golgoda",
        "name": "골고다의 협곡",
        "desc": "골고다 일일 보급 (제네로 2)",
        "defaultOn": false,
        "daily": {
          "ruina_lapis": 0,
          "ruina_gemma": 0,
          "genero_gemma": 2
        }
      },
      {
        "id": "quest",
        "name": "의뢰서",
        "desc": "일일 의뢰서 보상 (라피스 10 / 루이나 2 / 제네로 2)",
        "defaultOn": false,
        "daily": {
          "ruina_lapis": 10,
          "ruina_gemma": 2,
          "genero_gemma": 2
        }
      },
      {
        "id": "questTp",
        "name": "의뢰서 TP 교환",
        "desc": "TP 교환 추가 수급 (라피스 10 / 루이나 2 / 제네로 2)",
        "defaultOn": false,
        "daily": {
          "ruina_lapis": 10,
          "ruina_gemma": 2,
          "genero_gemma": 2
        }
      },
      {
        "id": "emotion_chamber",
        "name": "감정 격리실 교환 (감정의 코어 조각/결정)",
        "desc": "2026.11.26 신규 교환처 (주간 완주 기준 일일 제네로 젬마 +2 환산)",
        "defaultOn": false,
        "daily": {
          "ruina_lapis": 0,
          "ruina_gemma": 0,
          "genero_gemma": 2
        }
      }
    ]
  },
  "weapon": {
    "scaleDivisor": 10,
    "groups": [
      {
        "id": "stab",
        "label": "찌르기",
        "weapons": "세검 · 단검 · 창 · 스몰소드 · 물리총 · 클로 · 핸드런처",
        "stat1Key": "찌르기",
        "stat1Label": "찌르기",
        "weight1": 7.7,
        "stat2Key": "베기",
        "stat2Label": "베기",
        "weight2": 0.7
      },
      {
        "id": "phys_hybrid",
        "label": "물리복합",
        "weapons": "장검 · 태도 · 메이스 · 단도 · 봉 · 플레일",
        "stat1Key": "찌르기",
        "stat1Label": "찌르기",
        "weight1": 4.2,
        "stat2Key": "베기",
        "stat2Label": "베기",
        "weight2": 4.2
      },
      {
        "id": "hack",
        "label": "베기",
        "weapons": "평도 · 도끼 · 채찍 · 카라 · 물리검 · 사이드 · 아밍소드 · 소드셰이프",
        "stat1Key": "베기",
        "stat1Label": "베기",
        "weight1": 7.7,
        "stat2Key": "찌르기",
        "stat2Label": "찌르기",
        "weight2": 0.7
      },
      {
        "id": "matk",
        "label": "마법공격",
        "weapons": "스태프 · 완드 · 마법총 · 셉터 · 토템",
        "stat1Key": "마법공격",
        "stat1Label": "마법공격",
        "weight1": 7.7,
        "stat2Key": "마법방어",
        "stat2Label": "마법방어",
        "weight2": 0.7
      },
      {
        "id": "magic_hack",
        "label": "마법베기",
        "weapons": "대검",
        "stat1Key": "베기",
        "stat1Label": "베기",
        "weight1": 4.2,
        "stat2Key": "마법공격",
        "stat2Label": "마법공격",
        "weight2": 4.2
      },
      {
        "id": "mr",
        "label": "마법방어",
        "weapons": "로드 · 핸드벨 · 마법검 · 해머",
        "stat1Key": "마법방어",
        "stat1Label": "마법방어",
        "weight1": 7.7,
        "stat2Key": "마법공격",
        "stat2Label": "마법공격",
        "weight2": 0.7
      }
    ],
    "fixedLevels": [
      {
        "level": 0,
        "constant": 0
      },
      {
        "level": 1,
        "constant": 20
      },
      {
        "level": 2,
        "constant": 45
      },
      {
        "level": 3,
        "constant": 75
      },
      {
        "level": 4,
        "constant": 110
      },
      {
        "level": 5,
        "constant": 150
      },
      {
        "level": 6,
        "constant": 200
      },
      {
        "level": 7,
        "constant": 260
      },
      {
        "level": 8,
        "constant": 330
      },
      {
        "level": 9,
        "constant": 410
      },
      {
        "level": 10,
        "constant": 500
      },
      {
        "level": 11,
        "constant": 600
      }
    ],
    "gradeMeta": [
      {
        "key": "lowest",
        "label": "최하",
        "prob": 5,
        "colorClass": "is-lowest"
      },
      {
        "key": "low",
        "label": "하",
        "prob": 38,
        "colorClass": "is-low"
      },
      {
        "key": "mid",
        "label": "중",
        "prob": 45,
        "colorClass": "is-mid"
      },
      {
        "key": "high",
        "label": "상",
        "prob": 10,
        "colorClass": "is-high"
      },
      {
        "key": "highest",
        "label": "최상",
        "prob": 2,
        "colorClass": "is-highest"
      }
    ],
    "bandedLevels": {
      "12": {
        "lowest": [
          700,
          769
        ],
        "low": [
          770,
          909
        ],
        "mid": [
          910,
          1189
        ],
        "high": [
          1190,
          1364
        ],
        "highest": [
          1365,
          1400
        ]
      },
      "13": {
        "lowest": [
          1500,
          1579
        ],
        "low": [
          1580,
          1739
        ],
        "mid": [
          1740,
          2059
        ],
        "high": [
          2060,
          2259
        ],
        "highest": [
          2260,
          2300
        ]
      },
      "14": {
        "lowest": [
          2400,
          2489
        ],
        "low": [
          2490,
          2669
        ],
        "mid": [
          2670,
          3029
        ],
        "high": [
          3030,
          3254
        ],
        "highest": [
          3255,
          3300
        ]
      },
      "15": {
        "lowest": [
          3400,
          3499
        ],
        "low": [
          3500,
          3699
        ],
        "mid": [
          3700,
          4099
        ],
        "high": [
          4100,
          4349
        ],
        "highest": [
          4350,
          4400
        ]
      }
    }
  }
};
