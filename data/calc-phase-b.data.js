// Auto-generated from data/calc-phase-b.json by scripts/sync_data_js.py for file:// fallback
window.TW_FALLBACK_DATA = window.TW_FALLBACK_DATA || {};
window.TW_FALLBACK_DATA.calcPhaseB = {
  "version": "2026.12",
  "onekill": {
    "grounds": [
      {
        "id": "siokahn",
        "name": "시오칸하임 대장간",
        "hp": 24500000,
        "isUndead": false,
        "note": "형제의 대장간 일반 몬스터 기준 (HP 24,500,000 · 에타 Lv.5~80+ · 랜덤 오딘 난입 · 시간당 ~15만 ELSO)"
      },
      {
        "id": "golgoda",
        "name": "골고다 협곡 방어전 · 공허의 영역",
        "hp": 65000000,
        "isUndead": false,
        "note": "엔드 사냥터 잡몹 기준 (직접 HP 수정 가능)"
      },
      {
        "id": "psyche_illusion",
        "name": "사과의 섬 - 허상",
        "hp": 12000000,
        "isUndead": false,
        "note": "뉴비 엘소(ELSO) 파밍 사냥터 (HP는 참고치 · 직접 입력 탭에서 조정 가능)"
      },
      {
        "id": "palsaek_dream",
        "name": "루비코나 - 팔색조의 꿈",
        "hp": 32000000,
        "isUndead": false,
        "note": "방구차 엘소 고속 파밍 사냥터 (풀 레어 30분 ~15만 ELSO)"
      },
      {
        "id": "void_realm_ok",
        "name": "공허의 영역 (주화단)",
        "hp": 75000000,
        "isUndead": false,
        "note": "에타 41+ 주화단 사냥터 (명중 2,500+ 요구)"
      },
      {
        "id": "custom",
        "name": "직접 입력",
        "hp": 24500000,
        "isCustom": true,
        "note": "원하는 몬스터 HP를 직접 입력"
      }
    ],
    "etaDamageTiers": [
      {
        "from": 1,
        "to": 4,
        "startDmg": 3160000,
        "stepDmg": 80000
      },
      {
        "from": 5,
        "to": 20,
        "startDmg": 3500000,
        "stepDmg": 100000
      },
      {
        "from": 21,
        "to": 40,
        "startDmg": 5700000,
        "stepDmg": 200000
      },
      {
        "from": 41,
        "to": 60,
        "startDmg": 10250000,
        "stepDmg": 250000
      },
      {
        "from": 61,
        "to": 80,
        "startDmg": 15800000,
        "stepDmg": 300000
      },
      {
        "from": 81,
        "to": 90,
        "startDmg": 22350000,
        "stepDmg": 350000
      },
      {
        "from": 91,
        "to": 100,
        "startDmg": 26350000,
        "stepDmg": 350000
      }
    ],
    "hitOptions": [
      1,
      2,
      3,
      4,
      5,
      6,
      7,
      8,
      9,
      10
    ],
    "extras": [
      {
        "id": "stone",
        "name": "장비 강화석 부가 옵션",
        "iconKey": "onekill.장비_강화석_부가_옵션",
        "fallbackBadge": "강화",
        "defaultVal": 45,
        "options": [
          0,
          45,
          46,
          47,
          48
        ]
      },
      {
        "id": "fever",
        "name": "피버 추가 대미지 부가 옵션",
        "iconKey": "onekill.피버_추가_대미지_부가_옵션",
        "fallbackBadge": "피버",
        "defaultVal": 0,
        "options": [
          0,
          8,
          9,
          10,
          11,
          12,
          13
        ]
      },
      {
        "id": "undead",
        "name": "언데드 추가 대미지 부가 옵션",
        "iconKey": "onekill.언데드_추가_대미지_부가_옵션",
        "fallbackBadge": "언데",
        "defaultVal": 0,
        "options": [
          0,
          11,
          12,
          13,
          14,
          15
        ],
        "note": "언데드 종족 몬스터에게만 적용됩니다."
      },
      {
        "id": "title",
        "name": "칭호 추가 대미지",
        "iconKey": "onekill.칭호_추가_대미지",
        "fallbackBadge": "칭호",
        "defaultVal": 0,
        "options": [
          0,
          15,
          20
        ]
      },
      {
        "id": "snipe",
        "name": "저격 연마",
        "iconKey": "onekill.저격_연마",
        "fallbackBadge": "저격",
        "defaultVal": 25,
        "optionEntries": [
          {
            "label": "미적용 (0%)",
            "value": 0
          },
          {
            "label": "LV5 - 25%",
            "value": 25
          },
          {
            "label": "LV6 - 28%",
            "value": 28
          },
          {
            "label": "LV7 - 31%",
            "value": 31
          },
          {
            "label": "LV8 - 34%",
            "value": 34
          },
          {
            "label": "LV9 - 37%",
            "value": 37
          },
          {
            "label": "LV10 - 40%",
            "value": 40
          }
        ]
      }
    ]
  },
  "equipment": {
    "haggleDiscountPct": 10,
    "tiers": [
      "아카드",
      "인퍼널",
      "아퀼루스",
      "어비스",
      "이클립스"
    ],
    "parts": [
      "무기",
      "손목",
      "갑옷",
      "투구",
      "머리",
      "몸",
      "손",
      "다리"
    ],
    "isoletParts": [
      "손목"
    ],
    "fixedNpcItems": {
      "가공된 달의 광물(1)": {
        "priceMan": 100000,
        "haggleAllowed": true,
        "note": "NPC 로울라 정가 10억 (호감도 흥정 10% 적용 시 9억 · 데스포이나 훈장 600개/인장 교환 연계)"
      },
      "룬의 원석(20)": {
        "priceMan": 600000,
        "haggleAllowed": true,
        "note": "NPC 로울라 상점/조제 환산 60억 (호감도 흥정 10% 적용 시 54억)"
      }
    },
    "recipes": {
      "무기": [
        {
          "fromName": "아카드 무기",
          "toName": "인퍼널 무기",
          "materials": [
            {
              "name": "아카드 무기",
              "count": 1
            },
            {
              "name": "수르트의 무기 파편",
              "count": 2
            },
            {
              "name": "환상초",
              "count": 10
            }
          ]
        },
        {
          "fromName": "인퍼널 무기",
          "toName": "아퀼루스 무기",
          "materials": [
            {
              "name": "프시키의 파편 - 파괴",
              "count": 4
            },
            {
              "name": "시트린",
              "count": 10
            },
            {
              "name": "태청금액신단",
              "count": 6
            }
          ]
        },
        {
          "fromName": "아퀼루스 무기",
          "toName": "어비스 무기",
          "materials": [
            {
              "name": "고대 기사의 무기 파편",
              "count": 5
            },
            {
              "name": "요새 수호자의 보석 파편",
              "count": 3
            },
            {
              "name": "심연의 핵",
              "count": 1
            },
            {
              "name": "아크론 혈투의 증표(100)",
              "count": 1
            }
          ]
        },
        {
          "fromName": "어비스 무기",
          "toName": "이클립스 무기",
          "materials": [
            {
              "name": "가짜 달여왕 군단의 무기 파편",
              "count": 3
            },
            {
              "name": "달의 약초",
              "count": 100
            },
            {
              "name": "가공된 달의 광물(1)",
              "count": 1
            },
            {
              "name": "룬의 원석(20)",
              "count": 1
            },
            {
              "name": "가짜 달여왕 군단의 인장(6)",
              "count": 1
            }
          ]
        }
      ],
      "손목": [
        {
          "fromName": "엔키라 손목",
          "toName": "인퍼널 손목",
          "materials": [
            {
              "name": "엔키라 손목",
              "count": 1
            },
            {
              "name": "수르트의 방패 파편",
              "count": 2
            },
            {
              "name": "환상초",
              "count": 10
            }
          ]
        },
        {
          "fromName": "인퍼널 손목",
          "toName": "아퀼루스 손목",
          "materials": [
            {
              "name": "프시키의 파편 - 수호",
              "count": 4
            },
            {
              "name": "시트린",
              "count": 10
            },
            {
              "name": "태청금액신단",
              "count": 6
            }
          ]
        },
        {
          "fromName": "아퀼루스 손목",
          "toName": "어비스 손목",
          "materials": [
            {
              "name": "고대 기사의 방패 조각",
              "count": 5
            },
            {
              "name": "요새 문양이 새겨진 금속 파편",
              "count": 3
            },
            {
              "name": "심연의 핵",
              "count": 1
            },
            {
              "name": "아크론 혈투의 증표(50)",
              "count": 1
            }
          ]
        },
        {
          "fromName": "어비스 손목",
          "toName": "이클립스 손목",
          "materials": [
            {
              "name": "가짜 달여왕 군단의 방패 조각",
              "count": 3
            },
            {
              "name": "달의 약초",
              "count": 100
            },
            {
              "name": "가공된 달의 광물(1)",
              "count": 1
            },
            {
              "name": "룬의 원석(20)",
              "count": 1
            },
            {
              "name": "가짜 달여왕 군단의 인장(6)",
              "count": 1
            }
          ]
        }
      ],
      "손목__isolet": [
        {
          "fromName": "아카드 서브검",
          "toName": "인퍼널 서브검",
          "materials": [
            {
              "name": "아카드 서브검",
              "count": 1
            },
            {
              "name": "수르트의 무기 파편",
              "count": 2
            },
            {
              "name": "환상초",
              "count": 10
            }
          ]
        },
        {
          "fromName": "인퍼널 서브검",
          "toName": "아퀼루스 서브검",
          "materials": [
            {
              "name": "프시키의 파편 - 파괴",
              "count": 4
            },
            {
              "name": "시트린",
              "count": 10
            },
            {
              "name": "태청금액신단",
              "count": 6
            }
          ]
        },
        {
          "fromName": "아퀼루스 서브검",
          "toName": "어비스 서브검",
          "materials": [
            {
              "name": "고대 기사의 무기 파편",
              "count": 5
            },
            {
              "name": "요새 수호자의 보석 파편",
              "count": 3
            },
            {
              "name": "심연의 핵",
              "count": 1
            },
            {
              "name": "아크론 혈투의 증표(100)",
              "count": 1
            }
          ]
        },
        {
          "fromName": "어비스 서브검",
          "toName": "이클립스 서브검",
          "materials": [
            {
              "name": "가짜 달여왕 군단의 무기 파편",
              "count": 3
            },
            {
              "name": "달의 약초",
              "count": 100
            },
            {
              "name": "가공된 달의 광물(1)",
              "count": 1
            },
            {
              "name": "룬의 원석(20)",
              "count": 1
            },
            {
              "name": "가짜 달여왕 군단의 인장(6)",
              "count": 1
            }
          ]
        }
      ],
      "갑옷": [
        {
          "fromName": "엔키라 갑옷",
          "toName": "인퍼널 갑옷",
          "materials": [
            {
              "name": "엔키라 갑옷",
              "count": 1
            },
            {
              "name": "수르트의 갑옷 파편",
              "count": 2
            },
            {
              "name": "환상초",
              "count": 10
            }
          ]
        },
        {
          "fromName": "인퍼널 갑옷",
          "toName": "아퀼루스 갑옷",
          "materials": [
            {
              "name": "프시키의 파편 - 수호",
              "count": 4
            },
            {
              "name": "시트린",
              "count": 10
            },
            {
              "name": "태청금액신단",
              "count": 6
            }
          ]
        },
        {
          "fromName": "아퀼루스 갑옷",
          "toName": "어비스 갑옷",
          "materials": [
            {
              "name": "고대 기사의 갑옷 파편",
              "count": 5
            },
            {
              "name": "요새 문양이 새겨진 판금 조각",
              "count": 3
            },
            {
              "name": "심연의 핵",
              "count": 1
            },
            {
              "name": "아크론 혈투의 증표(50)",
              "count": 1
            }
          ]
        },
        {
          "fromName": "어비스 갑옷",
          "toName": "이클립스 갑옷",
          "materials": [
            {
              "name": "가짜 달여왕 군단의 갑옷 파편",
              "count": 3
            },
            {
              "name": "달의 약초",
              "count": 100
            },
            {
              "name": "가공된 달의 광물(1)",
              "count": 1
            },
            {
              "name": "룬의 원석(20)",
              "count": 1
            },
            {
              "name": "가짜 달여왕 군단의 인장(6)",
              "count": 1
            }
          ]
        }
      ],
      "투구": [
        {
          "fromName": "엔키라 투구",
          "toName": "인퍼널 투구",
          "materials": [
            {
              "name": "엔키라 투구",
              "count": 1
            },
            {
              "name": "수르트의 투구 파편",
              "count": 2
            },
            {
              "name": "환상초",
              "count": 10
            }
          ]
        },
        {
          "fromName": "인퍼널 투구",
          "toName": "아퀼루스 투구",
          "materials": [
            {
              "name": "프시키의 파편 - 강화",
              "count": 4
            },
            {
              "name": "시트린",
              "count": 10
            },
            {
              "name": "태청금액신단",
              "count": 6
            }
          ]
        },
        {
          "fromName": "아퀼루스 투구",
          "toName": "어비스 투구",
          "materials": [
            {
              "name": "고대 기사의 투구 파편",
              "count": 5
            },
            {
              "name": "요새 수호자의 보호구 조각",
              "count": 3
            },
            {
              "name": "심연의 핵",
              "count": 1
            },
            {
              "name": "아크론 혈투의 증표(50)",
              "count": 1
            }
          ]
        },
        {
          "fromName": "어비스 투구",
          "toName": "이클립스 투구",
          "materials": [
            {
              "name": "가짜 달여왕 군단의 투구 장식",
              "count": 3
            },
            {
              "name": "달의 약초",
              "count": 100
            },
            {
              "name": "가공된 달의 광물(1)",
              "count": 1
            },
            {
              "name": "룬의 원석(20)",
              "count": 1
            },
            {
              "name": "가짜 달여왕 군단의 인장(6)",
              "count": 1
            }
          ]
        }
      ],
      "머리": [
        {
          "fromName": "엔키라 머리",
          "toName": "인퍼널 머리",
          "materials": [
            {
              "name": "엔키라 머리",
              "count": 1
            },
            {
              "name": "수르트의 펜던트 파편",
              "count": 2
            },
            {
              "name": "환상초",
              "count": 10
            }
          ]
        },
        {
          "fromName": "인퍼널 머리",
          "toName": "아퀼루스 머리",
          "materials": [
            {
              "name": "프시키의 파편 - 강화",
              "count": 4
            },
            {
              "name": "시트린",
              "count": 10
            },
            {
              "name": "태청금액신단",
              "count": 6
            }
          ]
        },
        {
          "fromName": "아퀼루스 머리",
          "toName": "어비스 머리",
          "materials": [
            {
              "name": "고대 기사의 펜던트 파편",
              "count": 5
            },
            {
              "name": "요새 문양이 새겨진 목걸이 조각",
              "count": 3
            },
            {
              "name": "심연의 핵",
              "count": 1
            },
            {
              "name": "아크론 혈투의 증표(50)",
              "count": 1
            }
          ]
        },
        {
          "fromName": "어비스 머리",
          "toName": "이클립스 머리",
          "materials": [
            {
              "name": "가짜 달여왕 군단의 펜던트 파편",
              "count": 3
            },
            {
              "name": "달의 약초",
              "count": 100
            },
            {
              "name": "가공된 달의 광물(1)",
              "count": 1
            },
            {
              "name": "룬의 원석(20)",
              "count": 1
            },
            {
              "name": "가짜 달여왕 군단의 인장(6)",
              "count": 1
            }
          ]
        }
      ],
      "몸": [
        {
          "fromName": "엔키라 몸",
          "toName": "인퍼널 몸",
          "materials": [
            {
              "name": "엔키라 몸",
              "count": 1
            },
            {
              "name": "수르트의 날개 파편",
              "count": 2
            },
            {
              "name": "환상초",
              "count": 10
            }
          ]
        },
        {
          "fromName": "인퍼널 몸",
          "toName": "아퀼루스 몸",
          "materials": [
            {
              "name": "프시키의 파편 - 강화",
              "count": 4
            },
            {
              "name": "시트린",
              "count": 10
            },
            {
              "name": "태청금액신단",
              "count": 6
            }
          ]
        },
        {
          "fromName": "아퀼루스 몸",
          "toName": "어비스 몸",
          "materials": [
            {
              "name": "고대 기사의 휘장 조각",
              "count": 5
            },
            {
              "name": "요새 수호자의 장식 깃털",
              "count": 3
            },
            {
              "name": "심연의 핵",
              "count": 1
            },
            {
              "name": "아크론 혈투의 증표(50)",
              "count": 1
            }
          ]
        },
        {
          "fromName": "어비스 몸",
          "toName": "이클립스 몸",
          "materials": [
            {
              "name": "가짜 달여왕 군단의 휘장 장식",
              "count": 3
            },
            {
              "name": "달의 약초",
              "count": 100
            },
            {
              "name": "가공된 달의 광물(1)",
              "count": 1
            },
            {
              "name": "룬의 원석(20)",
              "count": 1
            },
            {
              "name": "가짜 달여왕 군단의 인장(6)",
              "count": 1
            }
          ]
        }
      ],
      "손": [
        {
          "fromName": "엔키라 손",
          "toName": "인퍼널 손",
          "materials": [
            {
              "name": "엔키라 손",
              "count": 1
            },
            {
              "name": "수르트의 건틀렛 파편",
              "count": 2
            },
            {
              "name": "환상초",
              "count": 10
            }
          ]
        },
        {
          "fromName": "인퍼널 손",
          "toName": "아퀼루스 손",
          "materials": [
            {
              "name": "프시키의 파편 - 강화",
              "count": 4
            },
            {
              "name": "시트린",
              "count": 10
            },
            {
              "name": "태청금액신단",
              "count": 6
            }
          ]
        },
        {
          "fromName": "아퀼루스 손",
          "toName": "어비스 손",
          "materials": [
            {
              "name": "고대 기사의 건틀렛 파편",
              "count": 5
            },
            {
              "name": "요새 문양이 새겨진 가죽 조각",
              "count": 3
            },
            {
              "name": "심연의 핵",
              "count": 1
            },
            {
              "name": "아크론 혈투의 증표(50)",
              "count": 1
            }
          ]
        },
        {
          "fromName": "어비스 손",
          "toName": "이클립스 손",
          "materials": [
            {
              "name": "가짜 달여왕 군단의 건틀렛 파편",
              "count": 3
            },
            {
              "name": "달의 약초",
              "count": 100
            },
            {
              "name": "가공된 달의 광물(1)",
              "count": 1
            },
            {
              "name": "룬의 원석(20)",
              "count": 1
            },
            {
              "name": "가짜 달여왕 군단의 인장(6)",
              "count": 1
            }
          ]
        }
      ],
      "다리": [
        {
          "fromName": "엔키라 다리",
          "toName": "인퍼널 다리",
          "materials": [
            {
              "name": "엔키라 다리",
              "count": 1
            },
            {
              "name": "수르트의 각갑 파편",
              "count": 2
            },
            {
              "name": "환상초",
              "count": 10
            }
          ]
        },
        {
          "fromName": "인퍼널 다리",
          "toName": "아퀼루스 다리",
          "materials": [
            {
              "name": "프시키의 파편 - 강화",
              "count": 4
            },
            {
              "name": "시트린",
              "count": 10
            },
            {
              "name": "태청금액신단",
              "count": 6
            }
          ]
        },
        {
          "fromName": "아퀼루스 다리",
          "toName": "어비스 다리",
          "materials": [
            {
              "name": "고대 기사의 각갑 파편",
              "count": 5
            },
            {
              "name": "요새 수호자의 부츠 조각",
              "count": 3
            },
            {
              "name": "심연의 핵",
              "count": 1
            },
            {
              "name": "아크론 혈투의 증표(50)",
              "count": 1
            }
          ]
        },
        {
          "fromName": "어비스 다리",
          "toName": "이클립스 다리",
          "materials": [
            {
              "name": "가짜 달여왕 군단의 각갑 파편",
              "count": 3
            },
            {
              "name": "달의 약초",
              "count": 100
            },
            {
              "name": "가공된 달의 광물(1)",
              "count": 1
            },
            {
              "name": "룬의 원석(20)",
              "count": 1
            },
            {
              "name": "가짜 달여왕 군단의 인장(6)",
              "count": 1
            }
          ]
        }
      ]
    }
  },
  "encrypt": {
    "maxNeed": 500,
    "discountPct": 20,
    "kinds": {
      "vianu": {
        "id": "vianu",
        "label": "비아누",
        "baseProbPct": 0.07,
        "stepDropPct": 0.005,
        "minProbPct": 0.01,
        "feePresets": [
          {
            "label": "효과",
            "feeMan": 666
          },
          {
            "label": "이클립스",
            "feeMan": 2046
          },
          {
            "label": "세크리드",
            "feeMan": 2946
          }
        ]
      },
      "eta": {
        "id": "eta",
        "label": "에타",
        "fixedProbPct": 1.0,
        "feePresets": [
          {
            "label": "세크리드",
            "feeMan": 29668
          }
        ],
        "defaultScrollMan": 20000,
        "scrollPresets": [
          {
            "label": "NPC 투투 (2억)",
            "scrollMan": 20000
          }
        ],
        "tpPerScroll": 468,
        "tpBundles": [
          {
            "label": "10,000 TP",
            "tp": 10000
          },
          {
            "label": "46,800 TP (100장 주머니)",
            "tp": 46800
          }
        ]
      }
    },
    "defaultScrolls": [
      {
        "enabled": true,
        "value": 12,
        "priceEok": ""
      },
      {
        "enabled": true,
        "value": 14,
        "priceEok": ""
      },
      {
        "enabled": true,
        "value": 15,
        "priceEok": ""
      },
      {
        "enabled": true,
        "value": 16,
        "priceEok": ""
      }
    ]
  }
};
