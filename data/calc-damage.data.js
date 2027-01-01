// Auto-generated from data/calc-damage.json by scripts/sync_data_js.py for file:// fallback
window.TW_FALLBACK_DATA = window.TW_FALLBACK_DATA || {};
window.TW_FALLBACK_DATA.calcDamage = {
  "version": "2026.12",
  "formula": {
    "polishBonusFlat": 10,
    "elementBase": 80,
    "elementScale": 0.00625,
    "elementMaxDiff": 80,
    "comboBonusPct": 15,
    "maxEnemyStatRedPct": 60,
    "baseSeriesPct": 25
  },
  "calcTypes": [
    {
      "id": "STAB",
      "label": "찌르기",
      "primaryKey": "찌르기",
      "secondaryKey": "베기",
      "equipW1": 7.7,
      "equipW2": 0.7,
      "stat1Label": "STAB",
      "stat2Label": "HACK",
      "statW1": 2.1,
      "statW2": 0.5
    },
    {
      "id": "HACK",
      "label": "베기",
      "primaryKey": "베기",
      "secondaryKey": "찌르기",
      "equipW1": 7.7,
      "equipW2": 0.7,
      "stat1Label": "HACK",
      "stat2Label": "STAB",
      "statW1": 2.1,
      "statW2": 0.5
    },
    {
      "id": "PHYSICAL_HYBRID",
      "label": "물리 복합",
      "primaryKey": "찌르기",
      "secondaryKey": "베기",
      "equipW1": 4.2,
      "equipW2": 4.2,
      "stat1Label": "STAB",
      "stat2Label": "HACK",
      "statW1": 1.4,
      "statW2": 1.4
    },
    {
      "id": "MBLADE",
      "label": "마법 베기",
      "primaryKey": "베기",
      "secondaryKey": "마법공격",
      "equipW1": 4.2,
      "equipW2": 4.2,
      "stat1Label": "HACK",
      "stat2Label": "INT",
      "statW1": 1.4,
      "statW2": 1.4
    },
    {
      "id": "MATK",
      "label": "마법 공격",
      "primaryKey": "마법공격",
      "secondaryKey": "마법방어",
      "equipW1": 7.7,
      "equipW2": 0.7,
      "stat1Label": "INT",
      "stat2Label": "MR",
      "statW1": 2.1,
      "statW2": 0.5
    },
    {
      "id": "MR",
      "label": "마법 방어",
      "primaryKey": "마법방어",
      "secondaryKey": "마법공격",
      "equipW1": 6.2,
      "equipW2": 0.7,
      "stat1Label": "MR",
      "stat2Label": "INT",
      "statW1": 2.1,
      "statW2": 0.5
    }
  ],
  "slots": [
    {
      "key": "무기",
      "label": "무기",
      "polishLabel": "연마"
    },
    {
      "key": "갑옷",
      "label": "갑옷",
      "polishLabel": "연마"
    },
    {
      "key": "손목",
      "label": "손목",
      "polishLabel": "광택"
    },
    {
      "key": "투구",
      "label": "투구",
      "polishLabel": "광택"
    },
    {
      "key": "머리",
      "label": "머리",
      "polishLabel": "광택"
    },
    {
      "key": "몸",
      "label": "몸",
      "polishLabel": "광택"
    },
    {
      "key": "손",
      "label": "손",
      "polishLabel": "광택"
    },
    {
      "key": "다리",
      "label": "다리",
      "polishLabel": "광택"
    },
    {
      "key": "효과",
      "label": "효과",
      "polishLabel": "광택"
    },
    {
      "key": "아티팩트",
      "label": "아티팩트",
      "polishLabel": "광택"
    }
  ],
  "characters": [
    {
      "id": "nayatrei",
      "name": "나야트레이",
      "defaultType": "STAB",
      "traitBuffName": "섬",
      "traitAtkPct": 10,
      "skills": [
        {
          "name": "백스탭",
          "calcType": "STAB",
          "role": "단일",
          "skillPct": 560,
          "critPct": 250,
          "hits": 10,
          "midDelay": 1.0
        },
        {
          "name": "광묘",
          "calcType": "STAB",
          "role": "단일",
          "skillPct": 550,
          "critPct": 260,
          "hits": 10,
          "midDelay": 1.0
        },
        {
          "name": "분신난격",
          "calcType": "STAB",
          "role": "범위",
          "skillPct": 635,
          "critPct": 280,
          "hits": 4,
          "midDelay": 0.8
        },
        {
          "name": "심",
          "calcType": "PHYSICAL_HYBRID",
          "role": "단일",
          "skillPct": 510,
          "critPct": 280,
          "hits": 10,
          "midDelay": 1.0
        },
        {
          "name": "수리검 던지기",
          "calcType": "PHYSICAL_HYBRID",
          "role": "범위",
          "skillPct": 590,
          "critPct": 280,
          "hits": 4,
          "midDelay": 0.8
        },
        {
          "name": "연",
          "calcType": "HACK",
          "role": "단일",
          "skillPct": 632,
          "critPct": 230,
          "hits": 11,
          "midDelay": 1.4
        },
        {
          "name": "화간접무",
          "calcType": "HACK",
          "role": "범위",
          "skillPct": 635,
          "critPct": 280,
          "hits": 4,
          "midDelay": 0.8
        }
      ]
    },
    {
      "id": "lucian",
      "name": "루시안",
      "defaultType": "PHYSICAL_HYBRID",
      "traitBuffName": "소울 스틸",
      "traitAtkPct": 10,
      "skills": [
        {
          "name": "원무",
          "calcType": "PHYSICAL_HYBRID",
          "role": "단일",
          "skillPct": 540,
          "critPct": 300,
          "hits": 11,
          "midDelay": 1.4
        },
        {
          "name": "원무 (연격)",
          "calcType": "PHYSICAL_HYBRID",
          "role": "단일",
          "skillPct": 515,
          "critPct": 300,
          "hits": 12,
          "midDelay": 1.6
        },
        {
          "name": "실프 커터",
          "calcType": "PHYSICAL_HYBRID",
          "role": "범위",
          "skillPct": 466,
          "critPct": 320,
          "hits": 5,
          "midDelay": 1.2
        },
        {
          "name": "소용돌이",
          "calcType": "STAB",
          "role": "단일",
          "skillPct": 504,
          "critPct": 300,
          "hits": 11,
          "midDelay": 1.4
        },
        {
          "name": "초승달 베기",
          "calcType": "STAB",
          "role": "범위",
          "skillPct": 505,
          "critPct": 330,
          "hits": 4,
          "midDelay": 0.8
        },
        {
          "name": "연",
          "calcType": "HACK",
          "role": "단일",
          "skillPct": 504,
          "critPct": 300,
          "hits": 11,
          "midDelay": 1.4
        },
        {
          "name": "비연파",
          "calcType": "HACK",
          "role": "범위",
          "skillPct": 584,
          "critPct": 293,
          "hits": 5,
          "midDelay": 1.2
        }
      ]
    },
    {
      "id": "boris",
      "name": "보리스",
      "defaultType": "MBLADE",
      "traitBuffName": "빙결 강화",
      "traitAtkPct": 10,
      "skills": [
        {
          "name": "빙격참",
          "calcType": "MBLADE",
          "role": "단일",
          "skillPct": 545,
          "critPct": 270,
          "hits": 11,
          "midDelay": 1.4
        },
        {
          "name": "빙격참 (연격)",
          "calcType": "MBLADE",
          "role": "단일",
          "skillPct": 520,
          "critPct": 270,
          "hits": 12,
          "midDelay": 1.6
        },
        {
          "name": "프로즌 브레이크",
          "calcType": "MBLADE",
          "role": "범위",
          "skillPct": 483,
          "critPct": 325,
          "hits": 5,
          "midDelay": 1.2
        },
        {
          "name": "잔영참",
          "calcType": "PHYSICAL_HYBRID",
          "role": "단일",
          "skillPct": 545,
          "critPct": 270,
          "hits": 11,
          "midDelay": 1.4
        },
        {
          "name": "스매쉬 크러셔",
          "calcType": "PHYSICAL_HYBRID",
          "role": "범위",
          "skillPct": 505,
          "critPct": 293,
          "hits": 5,
          "midDelay": 1.2
        },
        {
          "name": "연",
          "calcType": "HACK",
          "role": "단일",
          "skillPct": 550,
          "critPct": 250,
          "hits": 11,
          "midDelay": 1.4
        },
        {
          "name": "크래시 봄",
          "calcType": "HACK",
          "role": "범위",
          "skillPct": 595,
          "critPct": 275,
          "hits": 5,
          "midDelay": 1.2
        }
      ]
    },
    {
      "id": "maximin",
      "name": "막시민",
      "defaultType": "MBLADE",
      "traitBuffName": "풍아",
      "traitAtkPct": 10,
      "skills": [
        {
          "name": "풍아도",
          "calcType": "MBLADE",
          "role": "단일",
          "skillPct": 540,
          "critPct": 275,
          "hits": 11,
          "midDelay": 1.4
        },
        {
          "name": "오화월광참",
          "calcType": "MBLADE",
          "role": "단일",
          "skillPct": 462,
          "critPct": 310,
          "hits": 10,
          "midDelay": 1.0
        },
        {
          "name": "미스트랄 블레이드",
          "calcType": "MBLADE",
          "role": "범위",
          "skillPct": 585,
          "critPct": 278,
          "hits": 6,
          "midDelay": 1.2,
          "isCooldown": true,
          "cooldownSec": 5
        },
        {
          "name": "실피드 랜스",
          "calcType": "MBLADE",
          "role": "범위",
          "skillPct": 605,
          "critPct": 300,
          "hits": 4,
          "midDelay": 0.8
        },
        {
          "name": "폭풍의 눈",
          "calcType": "PHYSICAL_HYBRID",
          "role": "단일",
          "skillPct": 535,
          "critPct": 270,
          "hits": 10,
          "midDelay": 1.0
        },
        {
          "name": "폭",
          "calcType": "PHYSICAL_HYBRID",
          "role": "범위",
          "skillPct": 479,
          "critPct": 320,
          "hits": 4,
          "midDelay": 0.8
        },
        {
          "name": "연",
          "calcType": "HACK",
          "role": "단일",
          "skillPct": 555,
          "critPct": 250,
          "hits": 11,
          "midDelay": 1.4
        },
        {
          "name": "롤 하쉬",
          "calcType": "HACK",
          "role": "범위",
          "skillPct": 474,
          "critPct": 310,
          "hits": 4,
          "midDelay": 0.8
        }
      ]
    },
    {
      "id": "sivelin",
      "name": "시벨린",
      "defaultType": "STAB",
      "traitBuffName": "버서크",
      "traitAtkPct": 10,
      "skills": [
        {
          "name": "연",
          "calcType": "STAB",
          "role": "단일",
          "skillPct": 527,
          "critPct": 250,
          "hits": 11,
          "midDelay": 1.4
        },
        {
          "name": "연 (연격)",
          "calcType": "STAB",
          "role": "단일",
          "skillPct": 505,
          "critPct": 250,
          "hits": 12,
          "midDelay": 1.6
        },
        {
          "name": "투룡",
          "calcType": "STAB",
          "role": "범위",
          "skillPct": 532,
          "critPct": 285,
          "hits": 4,
          "midDelay": 0.8
        },
        {
          "name": "비연",
          "calcType": "PHYSICAL_HYBRID",
          "role": "단일",
          "skillPct": 465,
          "critPct": 290,
          "hits": 10,
          "midDelay": 1.0
        },
        {
          "name": "홍룡등천",
          "calcType": "PHYSICAL_HYBRID",
          "role": "범위",
          "skillPct": 469,
          "critPct": 310,
          "hits": 5,
          "midDelay": 1.2
        },
        {
          "name": "폭격",
          "calcType": "PHYSICAL_HYBRID",
          "role": "범위",
          "skillPct": 469,
          "critPct": 330,
          "hits": 4,
          "midDelay": 0.8
        }
      ]
    },
    {
      "id": "joshua",
      "name": "조슈아",
      "defaultType": "MATK",
      "traitBuffName": "전용 버프",
      "traitAtkPct": 10,
      "skills": [
        {
          "name": "고스트 버스트",
          "calcType": "MATK",
          "role": "단일",
          "skillPct": 449,
          "critPct": 260,
          "hits": 10,
          "midDelay": 1.0
        },
        {
          "name": "섀도우 비전",
          "calcType": "MATK",
          "role": "단일",
          "skillPct": 483,
          "critPct": 240,
          "hits": 10,
          "midDelay": 1.0
        },
        {
          "name": "소울 그랩",
          "calcType": "MATK",
          "role": "범위",
          "skillPct": 467,
          "critPct": 320,
          "hits": 4,
          "midDelay": 0.8
        },
        {
          "name": "스타카르트",
          "calcType": "STAB",
          "role": "단일",
          "skillPct": 482,
          "critPct": 240,
          "hits": 10,
          "midDelay": 1.0
        },
        {
          "name": "소울 슬레이어",
          "calcType": "STAB",
          "role": "범위",
          "skillPct": 543,
          "critPct": 300,
          "hits": 5,
          "midDelay": 1.2
        },
        {
          "name": "버티컬 인피니티",
          "calcType": "STAB",
          "role": "범위",
          "skillPct": 561,
          "critPct": 270,
          "hits": 4,
          "midDelay": 0.8
        }
      ]
    },
    {
      "id": "ranzie",
      "name": "란지에",
      "defaultType": "MATK",
      "traitBuffName": "전용 버프",
      "traitAtkPct": 10,
      "skills": [
        {
          "name": "아이스 피어스 샷",
          "calcType": "MATK",
          "role": "단일",
          "skillPct": 581,
          "critPct": 230,
          "hits": 10,
          "midDelay": 1.0
        },
        {
          "name": "미스티 샷",
          "calcType": "MATK",
          "role": "범위",
          "skillPct": 595,
          "critPct": 230,
          "hits": 4,
          "midDelay": 0.8
        },
        {
          "name": "크레이지 샷",
          "calcType": "STAB",
          "role": "단일",
          "skillPct": 589,
          "critPct": 230,
          "hits": 11,
          "midDelay": 1.4
        },
        {
          "name": "크레이지 샷 (연격)",
          "calcType": "STAB",
          "role": "단일",
          "skillPct": 565,
          "critPct": 230,
          "hits": 12,
          "midDelay": 1.6
        },
        {
          "name": "멀티 샷",
          "calcType": "STAB",
          "role": "범위",
          "skillPct": 610,
          "critPct": 250,
          "hits": 4,
          "midDelay": 0.8
        }
      ]
    },
    {
      "id": "isac",
      "name": "이자크",
      "defaultType": "HACK",
      "traitBuffName": "전용 버프",
      "traitAtkPct": 10,
      "skills": [
        {
          "name": "크리스 크로스",
          "calcType": "HACK",
          "role": "단일",
          "skillPct": 625,
          "critPct": 270,
          "hits": 11,
          "midDelay": 1.4
        },
        {
          "name": "크리스 크로스 (연격)",
          "calcType": "HACK",
          "role": "단일",
          "skillPct": 590,
          "critPct": 270,
          "hits": 12,
          "midDelay": 1.6
        },
        {
          "name": "데스트루도",
          "calcType": "HACK",
          "role": "범위",
          "skillPct": 652,
          "critPct": 270,
          "hits": 5,
          "midDelay": 1.2
        },
        {
          "name": "에너지 필드",
          "calcType": "HACK",
          "role": "범위",
          "skillPct": 643,
          "critPct": 300,
          "hits": 4,
          "midDelay": 0.8
        },
        {
          "name": "슬램 뱅",
          "calcType": "STAB",
          "role": "단일",
          "skillPct": 625,
          "critPct": 270,
          "hits": 11,
          "midDelay": 1.4
        },
        {
          "name": "블래스팅 블로",
          "calcType": "STAB",
          "role": "범위",
          "skillPct": 643,
          "critPct": 270,
          "hits": 5,
          "midDelay": 1.2
        }
      ]
    },
    {
      "id": "mila",
      "name": "밀라",
      "defaultType": "HACK",
      "traitBuffName": "전용 버프",
      "traitAtkPct": 10,
      "skills": [
        {
          "name": "댄싱 바이퍼",
          "calcType": "HACK",
          "role": "단일",
          "skillPct": 488,
          "critPct": 260,
          "hits": 10,
          "midDelay": 1.0
        },
        {
          "name": "크레이지 댄싱 바이퍼",
          "calcType": "HACK",
          "role": "범위",
          "skillPct": 502,
          "critPct": 270,
          "hits": 6,
          "midDelay": 1.2
        },
        {
          "name": "바이트 바이퍼",
          "calcType": "PHYSICAL_HYBRID",
          "role": "단일",
          "skillPct": 495,
          "critPct": 275,
          "hits": 10,
          "midDelay": 1.0
        },
        {
          "name": "매드 바이트 바이퍼",
          "calcType": "PHYSICAL_HYBRID",
          "role": "범위",
          "skillPct": 492,
          "critPct": 270,
          "hits": 6,
          "midDelay": 1.2
        }
      ]
    },
    {
      "id": "tichiel",
      "name": "티치엘",
      "defaultType": "MR",
      "traitBuffName": "전용 버프",
      "traitAtkPct": 10,
      "skills": [
        {
          "name": "홀리볼트",
          "calcType": "MR",
          "role": "단일",
          "skillPct": 508,
          "critPct": 250,
          "hits": 10,
          "midDelay": 1.0
        },
        {
          "name": "선 라이즈",
          "calcType": "MR",
          "role": "범위",
          "skillPct": 637,
          "critPct": 250,
          "hits": 5,
          "midDelay": 1.2
        },
        {
          "name": "파이어 애로우",
          "calcType": "MATK",
          "role": "단일",
          "skillPct": 500,
          "critPct": 240,
          "hits": 10,
          "midDelay": 1.0
        },
        {
          "name": "파이어 볼",
          "calcType": "MATK",
          "role": "범위",
          "skillPct": 671,
          "critPct": 250,
          "hits": 4,
          "midDelay": 0.8
        },
        {
          "name": "콜드 스냅",
          "calcType": "MATK",
          "role": "범위",
          "skillPct": 615,
          "critPct": 250,
          "hits": 4,
          "midDelay": 1.0
        },
        {
          "name": "난타",
          "calcType": "PHYSICAL_HYBRID",
          "role": "단일",
          "skillPct": 740,
          "critPct": 210,
          "hits": 11,
          "midDelay": 1.4
        },
        {
          "name": "난타 (연격)",
          "calcType": "PHYSICAL_HYBRID",
          "role": "단일",
          "skillPct": 700,
          "critPct": 210,
          "hits": 12,
          "midDelay": 1.6
        },
        {
          "name": "블레이드 월",
          "calcType": "PHYSICAL_HYBRID",
          "role": "범위",
          "skillPct": 873,
          "critPct": 250,
          "hits": 4,
          "midDelay": 0.8
        }
      ]
    },
    {
      "id": "ispin",
      "name": "이스핀",
      "defaultType": "STAB",
      "traitBuffName": "전용 버프",
      "traitAtkPct": 10,
      "skills": [
        {
          "name": "질풍사",
          "calcType": "STAB",
          "role": "단일",
          "skillPct": 465,
          "critPct": 280,
          "hits": 10,
          "midDelay": 1.0
        },
        {
          "name": "카운터 스피어",
          "calcType": "STAB",
          "role": "범위",
          "skillPct": 527,
          "critPct": 280,
          "hits": 5,
          "midDelay": 1.2
        },
        {
          "name": "그랜드 크로스",
          "calcType": "PHYSICAL_HYBRID",
          "role": "단일",
          "skillPct": 465,
          "critPct": 300,
          "hits": 10,
          "midDelay": 1.0
        },
        {
          "name": "크로스 브랜딩",
          "calcType": "PHYSICAL_HYBRID",
          "role": "범위",
          "skillPct": 500,
          "critPct": 280,
          "hits": 4,
          "midDelay": 0.8
        },
        {
          "name": "연",
          "calcType": "HACK",
          "role": "단일",
          "skillPct": 550,
          "critPct": 250,
          "hits": 11,
          "midDelay": 1.4
        },
        {
          "name": "산화무",
          "calcType": "HACK",
          "role": "범위",
          "skillPct": 518,
          "critPct": 280,
          "hits": 4,
          "midDelay": 0.8
        }
      ]
    },
    {
      "id": "anais",
      "name": "아나이스",
      "defaultType": "MATK",
      "traitBuffName": "전용 버프",
      "traitAtkPct": 10,
      "skills": [
        {
          "name": "크리스탈 스플린터",
          "calcType": "MATK",
          "role": "단일",
          "skillPct": 530,
          "critPct": 240,
          "hits": 10,
          "midDelay": 1.0
        },
        {
          "name": "체인 라이트닝",
          "calcType": "MATK",
          "role": "단일",
          "skillPct": 450,
          "critPct": 280,
          "hits": 10,
          "midDelay": 1.0
        },
        {
          "name": "화이어 블래스트",
          "calcType": "MATK",
          "role": "범위",
          "skillPct": 350,
          "critPct": 400,
          "hits": 4,
          "midDelay": 0.8
        },
        {
          "name": "디토네이트",
          "calcType": "MATK",
          "role": "범위",
          "skillPct": 407,
          "critPct": 330,
          "hits": 4,
          "midDelay": 0.8
        },
        {
          "name": "데스 모먼트",
          "calcType": "MATK",
          "role": "단일",
          "skillPct": 650,
          "critPct": 350,
          "hits": 11,
          "midDelay": 1.0,
          "isCooldown": true,
          "cooldownSec": 12
        },
        {
          "name": "저지먼트 스핀",
          "calcType": "MATK",
          "role": "범위",
          "skillPct": 618,
          "critPct": 280,
          "hits": 5,
          "midDelay": 0.8
        },
        {
          "name": "디소넌스",
          "calcType": "MR",
          "role": "단일",
          "skillPct": 460,
          "critPct": 250,
          "hits": 11,
          "midDelay": 1.4
        },
        {
          "name": "카코포니",
          "calcType": "MR",
          "role": "범위",
          "skillPct": 446,
          "critPct": 278,
          "hits": 5,
          "midDelay": 1.2
        }
      ]
    },
    {
      "id": "isolet",
      "name": "이솔렛",
      "defaultType": "HACK",
      "traitBuffName": "전용 버프",
      "traitAtkPct": 10,
      "skills": [
        {
          "name": "연",
          "calcType": "HACK",
          "role": "단일",
          "skillPct": 561,
          "critPct": 250,
          "hits": 11,
          "midDelay": 1.4
        },
        {
          "name": "윈드커터",
          "calcType": "HACK",
          "role": "단일",
          "skillPct": 511,
          "critPct": 270,
          "hits": 10,
          "midDelay": 1.0
        },
        {
          "name": "스톰 블레이드",
          "calcType": "HACK",
          "role": "단일",
          "skillPct": 400,
          "critPct": 370,
          "hits": 14,
          "midDelay": 1.1,
          "isCooldown": true,
          "cooldownSec": 10
        },
        {
          "name": "원형베기",
          "calcType": "HACK",
          "role": "범위",
          "skillPct": 644,
          "critPct": 230,
          "hits": 4,
          "midDelay": 0.8
        },
        {
          "name": "윈드 스피어",
          "calcType": "HACK",
          "role": "범위",
          "skillPct": 445,
          "critPct": 330,
          "hits": 4,
          "midDelay": 0.8
        },
        {
          "name": "글로리아",
          "calcType": "MR",
          "role": "단일",
          "skillPct": 466,
          "critPct": 280,
          "hits": 10,
          "midDelay": 1.0
        },
        {
          "name": "선버스트",
          "calcType": "MR",
          "role": "범위",
          "skillPct": 490,
          "critPct": 260,
          "hits": 4,
          "midDelay": 0.8
        },
        {
          "name": "홀리 라이트",
          "calcType": "MR",
          "role": "범위",
          "skillPct": 490,
          "critPct": 260,
          "hits": 4,
          "midDelay": 0.8
        },
        {
          "name": "디바인 피어스",
          "calcType": "MR",
          "role": "범위",
          "skillPct": 430,
          "critPct": 295,
          "hits": 4,
          "midDelay": 0.8
        }
      ]
    },
    {
      "id": "chloe",
      "name": "클로에",
      "defaultType": "MATK",
      "traitBuffName": "전용 버프",
      "traitAtkPct": 10,
      "skills": [
        {
          "name": "파이어 애로우",
          "calcType": "MATK",
          "role": "단일",
          "skillPct": 415,
          "critPct": 270,
          "hits": 10,
          "midDelay": 1.0
        },
        {
          "name": "아이스 미사일",
          "calcType": "MATK",
          "role": "단일",
          "skillPct": 415,
          "critPct": 270,
          "hits": 10,
          "midDelay": 1.0
        },
        {
          "name": "레이디얼 썬더",
          "calcType": "MATK",
          "role": "범위",
          "skillPct": 468,
          "critPct": 300,
          "hits": 4,
          "midDelay": 0.8
        },
        {
          "name": "메가 블레이즈",
          "calcType": "MATK",
          "role": "범위",
          "skillPct": 543,
          "critPct": 250,
          "hits": 4,
          "midDelay": 0.8
        },
        {
          "name": "스노우 플레이크",
          "calcType": "MATK",
          "role": "범위",
          "skillPct": 543,
          "critPct": 250,
          "hits": 4,
          "midDelay": 0.8
        },
        {
          "name": "메테오 스트라이크",
          "calcType": "MATK",
          "role": "범위",
          "skillPct": 1200,
          "critPct": 200,
          "hits": 6,
          "midDelay": 0.8,
          "isCooldown": true,
          "cooldownSec": 15
        }
      ]
    },
    {
      "id": "benya",
      "name": "벤야",
      "defaultType": "MR",
      "traitBuffName": "전용 버프",
      "traitAtkPct": 10,
      "skills": [
        {
          "name": "미티어 소울",
          "calcType": "MR",
          "role": "단일",
          "skillPct": 579,
          "critPct": 230,
          "hits": 10,
          "midDelay": 1.0
        },
        {
          "name": "스페이스 커팅",
          "calcType": "MR",
          "role": "범위",
          "skillPct": 645,
          "critPct": 230,
          "hits": 4,
          "midDelay": 0.8
        },
        {
          "name": "어스퀘이크",
          "calcType": "MR",
          "role": "범위",
          "skillPct": 624,
          "critPct": 250,
          "hits": 5,
          "midDelay": 1.0
        },
        {
          "name": "폴 해머",
          "calcType": "MR",
          "role": "범위",
          "skillPct": 686,
          "critPct": 250,
          "hits": 4,
          "midDelay": 1.2,
          "isCooldown": true,
          "cooldownSec": 5
        },
        {
          "name": "샤프 헬 파이어",
          "calcType": "HACK",
          "role": "단일",
          "skillPct": 513,
          "critPct": 230,
          "hits": 10,
          "midDelay": 1.0
        },
        {
          "name": "길로틴",
          "calcType": "HACK",
          "role": "범위",
          "skillPct": 541,
          "critPct": 250,
          "hits": 4,
          "midDelay": 0.8
        },
        {
          "name": "소울 스크림",
          "calcType": "HACK",
          "role": "범위",
          "skillPct": 541,
          "critPct": 250,
          "hits": 4,
          "midDelay": 0.8
        }
      ]
    },
    {
      "id": "roamini",
      "name": "로아미니",
      "defaultType": "MATK",
      "traitBuffName": "전용 버프",
      "traitAtkPct": 10,
      "skills": [
        {
          "name": "커스 버스트",
          "calcType": "MATK",
          "role": "단일",
          "skillPct": 457,
          "critPct": 260,
          "hits": 10,
          "midDelay": 1.0
        },
        {
          "name": "원한",
          "calcType": "MATK",
          "role": "단일",
          "skillPct": 435,
          "critPct": 260,
          "hits": 10,
          "midDelay": 1.0
        },
        {
          "name": "커스 익스플로젼",
          "calcType": "MATK",
          "role": "범위",
          "skillPct": 569,
          "critPct": 235,
          "hits": 4,
          "midDelay": 0.8
        },
        {
          "name": "커스 스피어",
          "calcType": "MATK",
          "role": "범위",
          "skillPct": 569,
          "critPct": 235,
          "hits": 4,
          "midDelay": 0.8
        },
        {
          "name": "맹독",
          "calcType": "MATK",
          "role": "범위",
          "skillPct": 569,
          "critPct": 235,
          "hits": 4,
          "midDelay": 0.8
        }
      ]
    },
    {
      "id": "nocturne",
      "name": "녹턴",
      "defaultType": "STAB",
      "traitBuffName": "전용 버프",
      "traitAtkPct": 10,
      "skills": [
        {
          "name": "버스터 런처",
          "calcType": "STAB",
          "role": "단일",
          "skillPct": 396,
          "critPct": 320,
          "hits": 10,
          "midDelay": 1.0
        },
        {
          "name": "플레임 런처",
          "calcType": "STAB",
          "role": "단일",
          "skillPct": 340,
          "critPct": 350,
          "hits": 10,
          "midDelay": 1.0
        },
        {
          "name": "라이트닝 빅뱅",
          "calcType": "STAB",
          "role": "범위",
          "skillPct": 500,
          "critPct": 300,
          "hits": 4,
          "midDelay": 0.8
        },
        {
          "name": "퀀텀 뉴클리어",
          "calcType": "STAB",
          "role": "범위",
          "skillPct": 450,
          "critPct": 350,
          "hits": 8,
          "midDelay": 1.0,
          "isCooldown": true,
          "cooldownSec": 12
        },
        {
          "name": "클러스터 로켓",
          "calcType": "STAB",
          "role": "범위",
          "skillPct": 400,
          "critPct": 370,
          "hits": 6,
          "midDelay": 1.0,
          "isCooldown": true,
          "cooldownSec": 6
        }
      ]
    },
    {
      "id": "liche",
      "name": "리체",
      "defaultType": "HACK",
      "traitBuffName": "전용 버프",
      "traitAtkPct": 10,
      "skills": [
        {
          "name": "알레그로",
          "calcType": "HACK",
          "role": "단일",
          "skillPct": 525,
          "critPct": 250,
          "hits": 10,
          "midDelay": 1.0
        },
        {
          "name": "알레그레토 (연격)",
          "calcType": "HACK",
          "role": "단일",
          "skillPct": 525,
          "critPct": 250,
          "hits": 12,
          "midDelay": 1.6
        },
        {
          "name": "알레그로 디 몰토",
          "calcType": "HACK",
          "role": "단일",
          "skillPct": 524,
          "critPct": 230,
          "hits": 12,
          "midDelay": 1.4
        },
        {
          "name": "몰리네토 포텐테",
          "calcType": "HACK",
          "role": "범위",
          "skillPct": 664,
          "critPct": 250,
          "hits": 4,
          "midDelay": 0.8
        },
        {
          "name": "몰리네토",
          "calcType": "HACK",
          "role": "범위",
          "skillPct": 523,
          "critPct": 250,
          "hits": 4,
          "midDelay": 0.8
        },
        {
          "name": "압살",
          "calcType": "HACK",
          "role": "범위",
          "skillPct": 533,
          "critPct": 250,
          "hits": 5,
          "midDelay": 0.8
        },
        {
          "name": "폭기",
          "calcType": "HACK",
          "role": "범위",
          "skillPct": 760,
          "critPct": 250,
          "hits": 4,
          "midDelay": 0.8,
          "isCooldown": true,
          "cooldownSec": 10
        }
      ]
    },
    {
      "id": "yepnen",
      "name": "예프넨",
      "defaultType": "HACK",
      "traitBuffName": "전용 버프",
      "traitAtkPct": 10,
      "skills": [
        {
          "name": "연 ∙ 파이크",
          "calcType": "HACK",
          "role": "단일",
          "skillPct": 435,
          "critPct": 360,
          "hits": 10,
          "midDelay": 1.5
        },
        {
          "name": "연 ∙ 액스",
          "calcType": "HACK",
          "role": "단일",
          "skillPct": 445,
          "critPct": 300,
          "hits": 13,
          "midDelay": 1.8
        },
        {
          "name": "연",
          "calcType": "HACK",
          "role": "단일",
          "skillPct": 381,
          "critPct": 300,
          "hits": 11,
          "midDelay": 1.4
        },
        {
          "name": "슬레이 ∙ 파이크",
          "calcType": "HACK",
          "role": "단일",
          "skillPct": 850,
          "critPct": 300,
          "hits": 10,
          "midDelay": 1.5,
          "isCooldown": true,
          "cooldownSec": 8
        },
        {
          "name": "폭 ∙ 액스",
          "calcType": "HACK",
          "role": "범위",
          "skillPct": 518,
          "critPct": 300,
          "hits": 6,
          "midDelay": 1.5
        },
        {
          "name": "폭",
          "calcType": "HACK",
          "role": "범위",
          "skillPct": 454,
          "critPct": 300,
          "hits": 5,
          "midDelay": 1.2
        },
        {
          "name": "크래시",
          "calcType": "HACK",
          "role": "범위",
          "skillPct": 675,
          "critPct": 300,
          "hits": 6,
          "midDelay": 1.2,
          "isCooldown": true,
          "cooldownSec": 6
        },
        {
          "name": "크래시 ∙ 파이크",
          "calcType": "HACK",
          "role": "범위",
          "skillPct": 620,
          "critPct": 350,
          "hits": 4,
          "midDelay": 1.0,
          "isCooldown": true,
          "cooldownSec": 5
        }
      ]
    }
  ],
  "passives": [
    {
      "id": "weakPoint",
      "name": "약점 간파",
      "kind": "toggle",
      "iconKey": "damage.약점_간파",
      "fallbackBadge": "약점",
      "effect": {
        "critPct": 15
      }
    },
    {
      "id": "fever",
      "name": "피버",
      "kind": "toggle",
      "iconKey": "damage.피버",
      "fallbackBadge": "피버",
      "effect": {
        "atkPct": 10
      }
    },
    {
      "id": "clubFinal",
      "name": "클럽 공격력 증가",
      "kind": "toggle",
      "iconKey": "damage.클럽_공격력_증가",
      "fallbackBadge": "클럽",
      "effect": {
        "finalPct": 5
      }
    },
    {
      "id": "traitBuff",
      "name": "캐릭터 고유 버프 (섬 등)",
      "kind": "toggle",
      "iconKey": "damage.섬",
      "fallbackBadge": "고유",
      "effect": {
        "atkPct": 10
      }
    },
    {
      "id": "sniper",
      "name": "저격 연마 (Lv 1~5 기본 / Lv 6~10 연마 강화)",
      "kind": "select",
      "iconKey": "damage.저격_연마",
      "fallbackBadge": "저격",
      "targetField": "addPct",
      "values": [
        0,
        5,
        10,
        15,
        20,
        25,
        28,
        31,
        34,
        37,
        40
      ]
    },
    {
      "id": "deepRune",
      "name": "심화 룬",
      "kind": "select",
      "iconKey": "damage.심화_룬",
      "fallbackBadge": "심화",
      "targetField": "atkPct",
      "values": [
        0,
        3,
        6,
        9
      ]
    },
    {
      "id": "judgement",
      "name": "정의의 심판",
      "kind": "select",
      "iconKey": "damage.정의의_심판",
      "fallbackBadge": "심판",
      "targetField": "critPct",
      "maxLv": 40,
      "stepPct": 0.75
    },
    {
      "id": "corridorFinal",
      "name": "회랑 - 최종 대미지",
      "kind": "select",
      "iconKey": "damage.회랑_최종_대미지",
      "fallbackBadge": "회랑",
      "targetField": "finalPct",
      "values": [
        0,
        1,
        2,
        3,
        4,
        5
      ]
    }
  ],
  "partySynergies": [
    {
      "id": "thunder",
      "name": "벼락치기",
      "atkPct": 20,
      "takenPct": 0,
      "statRedPct": 0
    },
    {
      "id": "aria",
      "name": "아리아",
      "atkPct": 0,
      "takenPct": 20,
      "statRedPct": 0
    },
    {
      "id": "hardWeapon",
      "name": "하드 웨폰",
      "atkPct": 20,
      "takenPct": 0,
      "statRedPct": 0
    },
    {
      "id": "uprising",
      "name": "업라이징",
      "atkPct": 18,
      "takenPct": 10,
      "statRedPct": 0
    },
    {
      "id": "sunburst",
      "name": "선버스트",
      "atkPct": 2,
      "takenPct": 0,
      "statRedPct": 20
    },
    {
      "id": "songOfLight",
      "name": "빛의 노래",
      "atkPct": 10,
      "takenPct": 0,
      "statRedPct": 0
    },
    {
      "id": "poisonNova",
      "name": "포이즌 노바",
      "atkPct": 20,
      "takenPct": 20,
      "statRedPct": 25
    }
  ],
  "bosses": [
    {
      "id": "mercurial",
      "name": "머큐리얼 · 루미너스",
      "group": "T1 · 입문 보스 (에타 미개방)",
      "tier": "T1",
      "advisorTargetId": "mercurial",
      "acc": 1000,
      "crit": 1800,
      "etaMin": 0,
      "defCoeff": 6500,
      "pierceCut": 8000,
      "dmgRedPct": 10
    },
    {
      "id": "alecto",
      "name": "분노의 알렉토",
      "group": "T1 · 입문 보스 (에타 미개방)",
      "tier": "T1",
      "advisorTargetId": "alecto",
      "acc": 1000,
      "crit": 1800,
      "etaMin": 0,
      "defCoeff": 6500,
      "pierceCut": 8000,
      "dmgRedPct": 10
    },
    {
      "id": "catacomb_hell",
      "name": "망각의 카타콤 (지옥)",
      "group": "T1 · 입문 보스 (에타 미개방)",
      "tier": "T1",
      "advisorTargetId": "catacomb_hell",
      "acc": 1050,
      "crit": 1800,
      "etaMin": 0,
      "defCoeff": 7000,
      "pierceCut": 8500,
      "dmgRedPct": 10
    },
    {
      "id": "abyss_normal",
      "name": "어비스 (일반)",
      "group": "T1 · 입문 보스 (에타 미개방)",
      "tier": "T1",
      "advisorTargetId": "abyss_normal",
      "acc": 1100,
      "crit": 2000,
      "etaMin": 0,
      "defCoeff": 7500,
      "pierceCut": 9000,
      "dmgRedPct": 12
    },
    {
      "id": "shinjo_normal",
      "name": "신조의 둥지 (일반)",
      "group": "T2 · 어비스 · 신조 (4각~5각 준비)",
      "tier": "T2",
      "advisorTargetId": "shinjo_normal",
      "acc": 1200,
      "crit": 2200,
      "etaMin": 0,
      "defCoeff": 8000,
      "pierceCut": 9800,
      "dmgRedPct": 14
    },
    {
      "id": "abyss_hard",
      "name": "어비스 (어려움)",
      "group": "T2 · 어비스 · 신조 (4각~5각 준비)",
      "tier": "T2",
      "advisorTargetId": "abyss_hard",
      "acc": 1250,
      "crit": 2200,
      "etaMin": 0,
      "defCoeff": 8500,
      "pierceCut": 10200,
      "dmgRedPct": 15
    },
    {
      "id": "abyss_hell",
      "name": "어비스 (지옥)",
      "group": "T2 · 어비스 · 신조 (4각~5각 준비)",
      "tier": "T2",
      "advisorTargetId": "abyss_hell",
      "acc": 1350,
      "crit": 2400,
      "etaMin": 0,
      "defCoeff": 9000,
      "pierceCut": 11000,
      "dmgRedPct": 16
    },
    {
      "id": "shinjo_hard",
      "name": "신조의 둥지 (어려움)",
      "group": "T2 · 어비스 · 신조 (4각~5각 준비)",
      "tier": "T2",
      "advisorTargetId": "shinjo_hard",
      "acc": 1300,
      "crit": 2400,
      "etaMin": 0,
      "defCoeff": 9000,
      "pierceCut": 11000,
      "dmgRedPct": 16
    },
    {
      "id": "eclipse_6",
      "name": "이클립스 6보스",
      "group": "T3 · 이클립스 · 시오칸 · 오방베스",
      "tier": "T3",
      "advisorTargetId": "eclipse_6",
      "acc": 1650,
      "crit": 3150,
      "etaMin": 1,
      "defCoeff": 11500,
      "pierceCut": 14500,
      "dmgRedPct": 20,
      "benchmark": true
    },
    {
      "id": "eclipse_supply",
      "name": "빼앗긴 보급품 탈환",
      "group": "T3 · 이클립스 · 시오칸 · 오방베스",
      "tier": "T3",
      "advisorTargetId": "eclipse_supply",
      "acc": 2100,
      "crit": 3150,
      "etaMin": 1,
      "defCoeff": 11500,
      "pierceCut": 14500,
      "dmgRedPct": 20
    },
    {
      "id": "eclipse_commando",
      "name": "별동대 토벌",
      "group": "T3 · 이클립스 · 시오칸 · 오방베스",
      "tier": "T3",
      "advisorTargetId": "eclipse_commando",
      "acc": 1700,
      "crit": 3200,
      "etaMin": 1,
      "defCoeff": 11500,
      "pierceCut": 14500,
      "dmgRedPct": 20
    },
    {
      "id": "siokahn_boss",
      "name": "시오칸하임 보스",
      "group": "T3 · 이클립스 · 시오칸 · 오방베스",
      "tier": "T3",
      "advisorTargetId": "siokahn_boss",
      "acc": 1680,
      "crit": 3200,
      "etaMin": 5,
      "defCoeff": 12000,
      "pierceCut": 15000,
      "dmgRedPct": 22
    },
    {
      "id": "army_training",
      "name": "달의 여왕 군대 훈련소",
      "group": "T3 · 이클립스 · 시오칸 · 오방베스",
      "tier": "T3",
      "advisorTargetId": "army_training",
      "acc": 1700,
      "crit": 3200,
      "etaMin": 10,
      "defCoeff": 12000,
      "pierceCut": 15000,
      "dmgRedPct": 22
    },
    {
      "id": "siokahn_odin",
      "name": "시오칸하임 오딘",
      "group": "T3 · 이클립스 · 시오칸 · 오방베스",
      "tier": "T3",
      "advisorTargetId": "siokahn_odin",
      "acc": 1700,
      "crit": 3300,
      "etaMin": 10,
      "defCoeff": 12500,
      "pierceCut": 15500,
      "dmgRedPct": 25,
      "benchmark": true
    },
    {
      "id": "vestige",
      "name": "베스티지 (성난 빅테디)",
      "group": "T3 · 이클립스 · 시오칸 · 오방베스",
      "tier": "T3",
      "advisorTargetId": "vestige",
      "acc": 1800,
      "crit": 3500,
      "etaMin": 5,
      "defCoeff": 13200,
      "pierceCut": 16500,
      "dmgRedPct": 28
    },
    {
      "id": "orly_hell",
      "name": "오를리 방어전 (지옥)",
      "group": "T3 · 이클립스 · 시오칸 · 오방베스",
      "tier": "T3",
      "advisorTargetId": "orly_hell",
      "acc": 2150,
      "crit": 4000,
      "etaMin": 5,
      "defCoeff": 14500,
      "pierceCut": 18000,
      "dmgRedPct": 32
    },
    {
      "id": "apeteria_normal",
      "name": "아페테리아 (일반)",
      "group": "T4 · 아페테리아 · 토벌전",
      "tier": "T4",
      "advisorTargetId": "apeteria_normal",
      "acc": 2150,
      "crit": 4000,
      "etaMin": 5,
      "defCoeff": 15500,
      "pierceCut": 19000,
      "dmgRedPct": 35,
      "benchmark": true
    },
    {
      "id": "architect_mine",
      "name": "설계자의 채굴장",
      "group": "T4 · 아페테리아 · 토벌전",
      "tier": "T4",
      "advisorTargetId": "architect_mine",
      "acc": 2150,
      "crit": 4000,
      "etaMin": 10,
      "defCoeff": 15500,
      "pierceCut": 19000,
      "dmgRedPct": 35
    },
    {
      "id": "eclipse_raid",
      "name": "이클립스 토벌전",
      "group": "T4 · 아페테리아 · 토벌전",
      "tier": "T4",
      "advisorTargetId": "eclipse_raid",
      "acc": 2300,
      "crit": 4300,
      "etaMin": 21,
      "defCoeff": 17000,
      "pierceCut": 21000,
      "dmgRedPct": 40,
      "benchmark": true
    },
    {
      "id": "apeteria_hard",
      "name": "아페테리아 (어려움)",
      "group": "T4 · 아페테리아 · 토벌전",
      "tier": "T4",
      "advisorTargetId": "apeteria_hard",
      "acc": 2400,
      "crit": 4300,
      "etaMin": 21,
      "defCoeff": 18500,
      "pierceCut": 23000,
      "dmgRedPct": 45,
      "benchmark": true
    },
    {
      "id": "final_battle",
      "name": "최후의 결전",
      "group": "T5 · 루비코나 엔드 · 감정 격리실",
      "tier": "T5",
      "advisorTargetId": "final_battle",
      "acc": 2450,
      "crit": 4500,
      "etaMin": 30,
      "defCoeff": 19500,
      "pierceCut": 24000,
      "dmgRedPct": 48
    },
    {
      "id": "void_realm",
      "name": "공허의 영역",
      "group": "T5 · 루비코나 엔드 · 감정 격리실",
      "tier": "T5",
      "advisorTargetId": "void_realm",
      "acc": 2500,
      "crit": 4300,
      "etaMin": 41,
      "defCoeff": 19500,
      "pierceCut": 24000,
      "dmgRedPct": 48
    },
    {
      "id": "joy_normal",
      "name": "추종하는 환희 (일반)",
      "group": "T5 · 루비코나 엔드 · 감정 격리실",
      "tier": "T5",
      "advisorTargetId": "coin_squad",
      "acc": 2650,
      "crit": 4300,
      "etaMin": 41,
      "defCoeff": 21000,
      "pierceCut": 26000,
      "dmgRedPct": 50,
      "benchmark": true
    },
    {
      "id": "joy_hard",
      "name": "추종하는 환희 (어려움)",
      "group": "T5 · 루비코나 엔드 · 감정 격리실",
      "tier": "T5",
      "advisorTargetId": "joy_sorrow_hard",
      "acc": 2950,
      "crit": 4600,
      "etaMin": 50,
      "defCoeff": 24500,
      "pierceCut": 30000,
      "dmgRedPct": 55,
      "benchmark": true
    },
    {
      "id": "emotion_chamber",
      "name": "감정 격리실 (2026.11 최상위 1인)",
      "group": "T5 · 루비코나 엔드 · 감정 격리실",
      "tier": "T5",
      "advisorTargetId": "emotion_chamber",
      "acc": 2950,
      "crit": 4800,
      "etaMin": 65,
      "defCoeff": 24500,
      "pierceCut": 30000,
      "dmgRedPct": 55
    }
  ]
};
