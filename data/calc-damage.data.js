// Auto-generated from data/calc-damage.json by scripts/sync_data_js.py for file:// fallback
window.TW_FALLBACK_DATA = window.TW_FALLBACK_DATA || {};
window.TW_FALLBACK_DATA.calcDamage = {
  "version": "2026.12",
  "formula": {
    "polishBonusFlat": 10,
    "elementBase": 80,
    "elementScale": 0.005,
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
      "equipW1": 7.7,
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
          "skillPct": 560,
          "critPct": 250,
          "hits": 10
        },
        {
          "name": "분신난격",
          "skillPct": 490,
          "critPct": 250,
          "hits": 12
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
          "name": "실프 윈드",
          "skillPct": 520,
          "critPct": 250,
          "hits": 10
        },
        {
          "name": "윈드밀",
          "skillPct": 580,
          "critPct": 250,
          "hits": 8
        }
      ]
    },
    {
      "id": "boris",
      "name": "보리스",
      "defaultType": "HACK",
      "traitBuffName": "빙결 강화",
      "traitAtkPct": 10,
      "skills": [
        {
          "name": "잔영참",
          "skillPct": 540,
          "critPct": 250,
          "hits": 10
        },
        {
          "name": "프로즌 브레이크",
          "skillPct": 600,
          "critPct": 250,
          "hits": 8
        }
      ]
    },
    {
      "id": "maximin",
      "name": "막시민",
      "defaultType": "HACK",
      "traitBuffName": "풍아",
      "traitAtkPct": 10,
      "skills": [
        {
          "name": "연",
          "skillPct": 520,
          "critPct": 250,
          "hits": 10
        },
        {
          "name": "폭",
          "skillPct": 590,
          "critPct": 250,
          "hits": 9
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
          "name": "투룡",
          "skillPct": 560,
          "critPct": 250,
          "hits": 10
        },
        {
          "name": "홍룡등천",
          "skillPct": 610,
          "critPct": 250,
          "hits": 8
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
          "skillPct": 540,
          "critPct": 250,
          "hits": 10
        },
        {
          "name": "버티컬 인피니티",
          "skillPct": 580,
          "critPct": 250,
          "hits": 9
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
          "name": "아이스 피어스",
          "skillPct": 530,
          "critPct": 250,
          "hits": 10
        },
        {
          "name": "멀티 샷",
          "skillPct": 570,
          "critPct": 250,
          "hits": 9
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
          "name": "난타",
          "skillPct": 550,
          "critPct": 250,
          "hits": 10
        },
        {
          "name": "데스 블로우",
          "skillPct": 620,
          "critPct": 250,
          "hits": 8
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
          "name": "카드 스프레이",
          "skillPct": 510,
          "critPct": 250,
          "hits": 11
        },
        {
          "name": "크레이지 댄싱",
          "skillPct": 560,
          "critPct": 250,
          "hits": 9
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
          "name": "메가 블레이즈",
          "skillPct": 540,
          "critPct": 250,
          "hits": 10
        },
        {
          "name": "홀리 볼트",
          "skillPct": 580,
          "critPct": 250,
          "hits": 9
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
          "name": "카운터 스피어",
          "skillPct": 550,
          "critPct": 250,
          "hits": 10
        },
        {
          "name": "더블 크로스",
          "skillPct": 590,
          "critPct": 250,
          "hits": 9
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
          "name": "미카엘라",
          "skillPct": 560,
          "critPct": 250,
          "hits": 10
        },
        {
          "name": "체이싱",
          "skillPct": 590,
          "critPct": 250,
          "hits": 9
        }
      ]
    },
    {
      "id": "isolet",
      "name": "이솔렛",
      "defaultType": "PHYSICAL_HYBRID",
      "traitBuffName": "전용 버프",
      "traitAtkPct": 10,
      "skills": [
        {
          "name": "트윈 서클",
          "skillPct": 540,
          "critPct": 250,
          "hits": 10
        },
        {
          "name": "글로리아",
          "skillPct": 580,
          "critPct": 250,
          "hits": 9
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
          "name": "메가 블레이즈",
          "skillPct": 550,
          "critPct": 250,
          "hits": 10
        },
        {
          "name": "엘소드",
          "skillPct": 600,
          "critPct": 250,
          "hits": 9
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
          "name": "길로틴",
          "skillPct": 570,
          "critPct": 250,
          "hits": 9
        },
        {
          "name": "샤프 헬파이어",
          "skillPct": 540,
          "critPct": 250,
          "hits": 10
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
          "name": "포이즌 노바",
          "skillPct": 530,
          "critPct": 250,
          "hits": 10
        },
        {
          "name": "커스 오브 데스",
          "skillPct": 580,
          "critPct": 250,
          "hits": 9
        }
      ]
    },
    {
      "id": "nocturne",
      "name": "녹턴",
      "defaultType": "MATK",
      "traitBuffName": "전용 버프",
      "traitAtkPct": 10,
      "skills": [
        {
          "name": "펄스 건",
          "skillPct": 540,
          "critPct": 250,
          "hits": 10
        },
        {
          "name": "오비탈 빔",
          "skillPct": 600,
          "critPct": 250,
          "hits": 8
        }
      ]
    },
    {
      "id": "liche",
      "name": "리체",
      "defaultType": "STAB",
      "traitBuffName": "전용 버프",
      "traitAtkPct": 10,
      "skills": [
        {
          "name": "아나테마",
          "skillPct": 550,
          "critPct": 250,
          "hits": 10
        },
        {
          "name": "피날레",
          "skillPct": 610,
          "critPct": 250,
          "hits": 8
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
          "name": "나이트 폴",
          "skillPct": 560,
          "critPct": 250,
          "hits": 10
        },
        {
          "name": "이클립스 슬래시",
          "skillPct": 620,
          "critPct": 250,
          "hits": 8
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
      "name": "저격 연마",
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
      "targetField": "finalPct",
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
      "id": "eclipse_6",
      "name": "이클립스 6보스",
      "defCoeff": 11500,
      "pierceCut": 14500,
      "dmgRedPct": 20
    },
    {
      "id": "siokahn_odin",
      "name": "시오칸하임 오딘",
      "defCoeff": 12500,
      "pierceCut": 15500,
      "dmgRedPct": 25
    },
    {
      "id": "apeteria_normal",
      "name": "아페테리아 (일반)",
      "defCoeff": 15500,
      "pierceCut": 19000,
      "dmgRedPct": 35
    },
    {
      "id": "eclipse_raid",
      "name": "이클립스 토벌전",
      "defCoeff": 17000,
      "pierceCut": 21000,
      "dmgRedPct": 40
    },
    {
      "id": "apeteria_hard",
      "name": "아페테리아 (어려움)",
      "defCoeff": 18500,
      "pierceCut": 23000,
      "dmgRedPct": 45
    },
    {
      "id": "joy_normal",
      "name": "추종하는 환희 (일반)",
      "defCoeff": 21000,
      "pierceCut": 26000,
      "dmgRedPct": 50
    },
    {
      "id": "joy_hard",
      "name": "추종하는 환희 (어려움)",
      "defCoeff": 24500,
      "pierceCut": 30000,
      "dmgRedPct": 55
    }
  ]
};
