// Auto-generated from data/calc-farming.json by scripts/sync_data_js.py for file:// fallback
window.TW_FALLBACK_DATA = window.TW_FALLBACK_DATA || {};
window.TW_FALLBACK_DATA.calcFarming = {
  "version": "2026.12",
  "abandonRoad": {
    "npc": "켈티카 왕성가 NPC 아크레아",
    "gemValues": {
      "low": 50,
      "mid": 500,
      "high": 5000,
      "top": 50000
    },
    "stageNotes": [
      {
        "stage": "4단계 (4밴던)",
        "drops": "하급(50만) ~ 상급(5,000만)",
        "feature": "최상급 미드랍 · 클리어 빠르고 수익 편차 적음",
        "recommend": "안정적 고속 순회 / 중스펙"
      },
      {
        "stage": "5단계 (5밴던)",
        "drops": "하급(50만) ~ 최상급(5억)",
        "feature": "최상급(5억) 드랍으로 평균 순익 우위 · 단기 편차 큼",
        "recommend": "명중 1,050+ & 클리어 타임 유지 시 추천"
      },
      {
        "stage": "회차 손익분기",
        "drops": "3지역(필멸·카디프·오를란느) 각 10회",
        "feature": "회차마다 입장료 상승 · 11회차부터 입장료 급등",
        "recommend": "지역별 주 10회 컷 권장"
      }
    ]
  },
  "elsoCaps": {
    "maxWallet": 10000000,
    "resetNote": "매주 월요일 00:00 초기화 (명의당 1개 룬 계정 · 계정 내 공유)",
    "tiers": [
      {
        "label": "1 ~ 310 레벨",
        "etaMin": -1,
        "cap": 140000
      },
      {
        "label": "310 레벨 / 4차 각성",
        "etaMin": 0,
        "cap": 280000
      },
      {
        "label": "에타 1레벨",
        "etaMin": 1,
        "cap": 420000
      },
      {
        "label": "에타 11레벨",
        "etaMin": 11,
        "cap": 437500
      },
      {
        "label": "에타 21레벨",
        "etaMin": 21,
        "cap": 455000
      },
      {
        "label": "에타 31레벨",
        "etaMin": 31,
        "cap": 472500
      },
      {
        "label": "에타 41레벨 (주화단)",
        "etaMin": 41,
        "cap": 490000
      },
      {
        "label": "에타 51레벨",
        "etaMin": 51,
        "cap": 507500
      },
      {
        "label": "에타 61레벨",
        "etaMin": 61,
        "cap": 525000
      },
      {
        "label": "에타 71레벨+",
        "etaMin": 71,
        "cap": 542500
      }
    ],
    "capBuffs": [
      {
        "id": "elso_plus_200k",
        "label": "[ELSO] 주간 획득 상한 증가 (+200,000)",
        "type": "flat",
        "value": 200000,
        "note": "다이어리/패스 보상 · 사용 시 다다음 주 월 00시까지 2주 적용"
      },
      {
        "id": "tales_pass_elso",
        "label": "테일즈 패스 엘소 효과 (+10% · 레어 +200%)",
        "type": "pct",
        "value": 10,
        "note": "엘소 사냥터 레어·스페셜 드랍률 +200% 동시 적용"
      },
      {
        "id": "vianu_blessing",
        "label": "비아누의 축복 (+20%)",
        "type": "pct",
        "value": 20,
        "note": "최상위 사냥터 주간 상한 +20%"
      }
    ],
    "spots": [
      {
        "name": "사과의 섬 - 프시키의 허상",
        "gearReq": "칼라그 ~ 아퀼루스 (뉴비)",
        "rateText": "일 최대 2시간 · 안정 입문",
        "tip": "뉴비 엘소 자급 및 태청금액신단(투투 교환) 기반"
      },
      {
        "name": "시오칸하임 - 형제의 대장간",
        "gearReq": "어비스 세트 이상 (1~2킬)",
        "rateText": "시간당 약 15만 ELSO",
        "tip": "에타 Lv.5~80+ 사냥과 엘소 파밍 동시 진행"
      },
      {
        "name": "루비코나 - 팔색조의 꿈",
        "gearReq": "어비스 세트 이상 (방구차)",
        "rateText": "풀 레어 30분 약 15만 / 30회 ~18만 (추입 포함 ~41만)",
        "tip": "파괴정령 아나이스 등 이속·장판 방구차 최고 효율"
      }
    ],
    "rareDopingChecklist": [
      {
        "id": "rd_pass",
        "name": "테일즈 패스 엘소 효과 (+200%)",
        "source": "시즌 패스"
      },
      {
        "id": "rd_loto",
        "name": "로토의 문장",
        "source": "엘티보 눈사람 족장"
      },
      {
        "id": "rd_clover",
        "name": "행운의 네잎클로버 상자",
        "source": "엘티보 눈사람 족장"
      },
      {
        "id": "rd_goodjob",
        "name": "참 잘했어요 훈장",
        "source": "도전 과제"
      },
      {
        "id": "rd_explore",
        "name": "탐험 버프 (레어)",
        "source": "Alt+S 소울링크 탐험"
      },
      {
        "id": "rd_club",
        "name": "클럽 버프",
        "source": "액시피터 클럽보스"
      },
      {
        "id": "rd_illumi",
        "name": "일루미네이션 음료",
        "source": "이벤트"
      },
      {
        "id": "rd_title",
        "name": "룬의 아이들 V / 빙고 칭호",
        "source": "만렙 8캐릭 / 거래소 2~3억"
      },
      {
        "id": "rd_helm",
        "name": "투구 부가옵션 (레어 +50%)",
        "source": "거래소 / 부여석"
      },
      {
        "id": "rd_card",
        "name": "몬스터 카드 (+4 레어 / +4 이속)",
        "source": "8스킬 금카드"
      },
      {
        "id": "rd_pet",
        "name": "펫 S 보물찾기 + N-리브리오 자동 줍기",
        "source": "눈사람 족장 / 캐시샵"
      }
    ]
  },
  "coinSquad": {
    "entryCriteria": {
      "etaLv": 41,
      "townStat": 3100,
      "voidAcc": 2500,
      "bossAcc": 2650
    },
    "boxDropRatePct": 10,
    "defaultCoinPriceEok": 50,
    "craftCoinsPerItem": 50,
    "note": "단일/마방/물복·마검 계열 및 마갑·아뮬렛·렐릭·내실 유무에 따라 최소 세팅 예산 편차가 큼"
  }
};
