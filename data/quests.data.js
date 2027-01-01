// Auto-generated from data/quests.json by scripts/sync_data_js.py for file:// fallback
window.TW_FALLBACK_DATA = window.TW_FALLBACK_DATA || {};
window.TW_FALLBACK_DATA.quests = [
  {
    "id": "jellyppi_guide",
    "tier": 0,
    "category": "limit",
    "priority": "required",
    "cycleType": "once",
    "cycleLabel": "1회성 (육성)",
    "minLevel": 1,
    "name": "젤리삐 가이드 (1·2차 각성 연계 · Lv.310 육성)",
    "npc": "젤리삐 가이드 UI (화면 우측 상단)",
    "requires": [],
    "requiredItems": [],
    "rewardItemIds": [],
    "guideUrl": "",
    "patchNote": "최신 기준: 젤리삐 가이드로 Lv.310과 1·2차 각성까지 빠르게 달성합니다. 1차 극한은 가이드 자동 완료가 아니라 [외전 5] 유토피아 클리어로 해금됩니다.",
    "conditions": [
      "신규/복귀 캐릭터 생성 직후 시작",
      "1차 극한은 [외전 5] 유토피아 클리어 필요"
    ],
    "tips": [
      "예프넨 Lv.285 다캐릭 생성(예프넨런)은 운영정책 위반(정지 사유)이므로 반드시 1캐릭만 생성하세요.",
      "2차 각성 메르제베드는 낮 시간(현실 홀수시 45분 ~ 다음 홀수시 5분)에만 등장합니다.",
      "1차 극한 후 Special 극한 스킬은 반드시 '신속의 미학'과 '약점 간파' 2개만 선택하세요(오선택 시 초기화 3,100원).",
      "봉인된 궁전(지옥) 5판은 3인 이상 파티 필수, '특별한 긴급 치료제' 20개 지참 및 보스 상자 클릭(6.47억 경치)!"
    ],
    "reward": "Lv.310 달성 · 지원 장비 · 황금 경단 3개 · 1·2차 각성 연계",
    "route": [
      {
        "step": 1,
        "warp": "초반 튜토리얼",
        "location": "초반 육성 구간",
        "npc": "젤리삐 가이드",
        "action": "가이드 퀘스트 수락 및 기본 소모품·이동 지원 아이템 수령",
        "items": []
      },
      {
        "step": 2,
        "subQuest": "1차 각성 (복귀/미적용 참고)",
        "warp": "Lv.200 미션 / 이셀다",
        "location": "나르비크 · 네냐플",
        "npc": "이셀다",
        "action": "가이드 미적용/복귀 캐릭터는 Lv.200 미션 또는 이셀다 5,000 NP로 1차 각성 진행",
        "items": [
          "5,000 NP (이셀다 선택 시)"
        ]
      },
      {
        "step": 3,
        "subQuest": "2차 각성 (복귀/미적용 참고)",
        "warp": "산스루 산",
        "location": "파시아드르 신전 (왼쪽 문)",
        "npc": "4 NPC · 메르제베드",
        "action": "산스루 산-파시아드르 신전 왼쪽 문 4 NPC(모리아네스 · 시간의 사원 방문 · 현자의 돌 5) + 현실 홀수시 45분 ~ 다음 홀수시 5분 낮 시간 메르제베드 완료",
        "items": [
          "현자의 돌×5"
        ]
      },
      {
        "step": 4,
        "warp": "육성 완료",
        "location": "Lv.285~310",
        "npc": "젤리삐 가이드",
        "action": "Lv.285 지원 무기/방어구 1회 선택 후 Lv.310 달성 및 황금 경단 3개 수령 (1차 극한은 [외전 5]로 이동)",
        "items": [],
        "checkpoint": "Lv.310 · 주요 Tier 1 숙제 해금"
      }
    ],
    "startLocation": "최초 시작 마을 · 육성 사냥터 (Lv.1~310)",
    "startWarp": "화면 우측 상단 젤리삐 가이드 아이콘",
    "orderSummary": [
      "가이드 수락·지원템 수령",
      "1차 각성(Lv.200/이셀다)",
      "2차 각성(파시아드르 신전)",
      "Lv.310·황금 경단 3개"
    ],
    "images": [
      {
        "src": "newbie/nb1_77.webp",
        "caption": "산스루 산 파시아드르 신전 진입 (2차 각성)"
      },
      {
        "src": "newbie/nb1_79.webp",
        "caption": "왼쪽 문 4 NPC 순차 퀘스트 진행"
      },
      {
        "src": "newbie/nb2_10.webp",
        "caption": "Lv.285 젤리삐 무기/방어구 계열 1회 선택 주의"
      },
      {
        "src": "newbie/nb2_12.webp",
        "caption": "1차 극한 '신속의 미학' + '약점 간파' 필수"
      }
    ],
    "source": {
      "label": "쌩뉴비 0→310 육성 공략 (매직위버)",
      "url": ""
    },
    "combatSpec": {
      "hasCombat": true,
      "difficulty": "low",
      "partyMode": "solo",
      "warning": "Lv.285 젤리삐 무기/방어구 계열은 1회 선택이므로 반드시 주력 계열을 확인하세요.",
      "minGear": "젤리삐 가이드 기본 지원 장비",
      "cuts": {},
      "doping": [],
      "bypassTip": ""
    }
  },
  {
    "id": "ep3_ch1_artifact",
    "tier": 0,
    "category": "story",
    "priority": "required",
    "cycleType": "once",
    "cycleLabel": "1회성 (필수)",
    "minLevel": 190,
    "name": "에피소드 3 챕터 1 & 캐릭터 전용 아티팩트",
    "npc": "네냐플 학원 (데리케 · 이셀다)",
    "requires": [],
    "requiredItems": [],
    "rewardItemIds": [],
    "guideUrl": "",
    "patchNote": "EP3 Ch.2 진입 및 에타 개방 시 필수인 손목 확장 '캐릭터 전용 아티팩트'를 확보하는 선행 챕터입니다.",
    "conditions": [
      "Lv.190+ 권장",
      "에타 개방 시 캐릭터 전용 아티팩트 인벤토리 소지 필수"
    ],
    "tips": [
      "아티팩트 슬롯을 미리 열어두면 이후 프시키/아크론/이클립스 아티팩트 장착이 매끄럽습니다."
    ],
    "reward": "네냐플 입성 · 캐릭터 전용 아티팩트 · EP3 Ch.2 진입 자격",
    "route": [
      {
        "step": 1,
        "subQuest": "[EP3 Ch.1] 프롤로그",
        "warp": "원격 수락",
        "location": "네냐플 학원",
        "npc": "데리케",
        "action": "에피소드 3 챕터 1 수락 및 네냐플 입성 이벤트 진행",
        "items": []
      },
      {
        "step": 2,
        "warp": "스토리 진행",
        "location": "네냐플 · 오를란느",
        "npc": "각 NPC",
        "action": "프롤로그 및 기본 손목 확장 · 캐릭터 전용 아티팩트 획득",
        "items": [],
        "checkpoint": "전용 아티팩트 획득 · EP3 Ch.2 해금"
      }
    ],
    "startLocation": "네냐플 학원 → 오를란느 입성",
    "startWarp": "원격 퀘스트 / 네냐플 워프",
    "orderSummary": [
      "EP3 Ch.1 수락",
      "네냐플 입성",
      "전용 아티팩트 수령",
      "EP3 Ch.2 해금"
    ],
    "images": [],
    "combatSpec": {
      "hasCombat": false,
      "difficulty": "none",
      "partyMode": "solo",
      "warning": "",
      "minGear": "",
      "cuts": {},
      "doping": [],
      "bypassTip": ""
    }
  },
  {
    "id": "ep3_ch7",
    "tier": 0,
    "category": "story",
    "priority": "recommended",
    "cycleType": "once",
    "cycleLabel": "1회성",
    "minLevel": 200,
    "name": "에피소드 3 챕터 7 (Resonance)",
    "npc": "에밀 뮈에 · 줄리앙 · 세사 · 마샤",
    "requires": [],
    "requiredItems": [
      {
        "name": "만병통치약",
        "qty": 3
      },
      {
        "name": "수선 도구",
        "qty": 3
      },
      {
        "name": "체리 컵케익·녹차 무스·레인보우 마카롱 (켈티카 상점)",
        "qty": "각 1"
      }
    ],
    "rewardItemIds": [],
    "guideUrl": "https://blog.naver.com/little_wish/221344575832",
    "patchNote": "2026.11.05 패치로 카타콤 입장 퀘스트의 선행 조건에서 제외되었습니다.",
    "conditions": [],
    "tips": [
      "[빈틈없는 준비] 줄리앙(체리 컵케익/녹차 무스/레인보우 마카롱) · 세사(만병통치약 3) · 마샤(수선 도구 3) 구매",
      "불길한 마법진 / 꿈틀거리는 씨앗 1~3: 몬스터가 완전히 생성되기 전에 너무 빨리 잡으면 재도전해야 합니다.",
      "[영매와 열쇠] 좌측 포탈 순서: 잿빛 초상화 → 꽃병 → 책과 잉크병 → 보석함 → 소녀 → 기억 저장 장치 R(우)·기억 결정 R(좌)·연구 기록 A(6시)"
    ],
    "reward": "에피소드 3 챕터 7 진행 완료",
    "route": [
      {
        "step": 1,
        "warp": "원격 퀘스트",
        "location": "에피소드 3 챕터 7 시작",
        "npc": "원격 퀘스트 창",
        "action": "[Episode III. Chapter 7: Resonance] 수락",
        "items": []
      },
      {
        "step": 2,
        "warp": "퀘스트 자동이동",
        "location": "카타콤 황무지",
        "npc": "봉인 지점",
        "action": "카타콤 황무지의 봉인 조사 및 이벤트 진행",
        "items": []
      },
      {
        "step": 3,
        "warp": "마을 이동",
        "location": "켈티카 상점가",
        "npc": "줄리앙 / 세사 / 마샤",
        "action": "'빈틈없는 준비': 체리 컵케익·녹차 무스·레인보우 마카롱, 만병통치약 3, 수선 도구 3 구매",
        "items": [
          "만병통치약 3",
          "수선 도구 3"
        ],
        "tip": "상점 NPC와 퀘스트 대화가 겹치면 우클릭/Shift 대화로 진행하세요."
      },
      {
        "step": 4,
        "warp": "카타콤 황무지",
        "location": "제단 · 마법진 구역",
        "npc": "조사 오브젝트",
        "action": "모래 더미·제단·돌무더기·갈라진 틈새 조사 후 마법진/씨앗 파괴 및 몬스터 처치",
        "items": [],
        "tip": "몬스터가 완전히 생성(젠)되기 전에 즉사시키면 카운트가 누락될 수 있으니 1~2초 기다린 후 처치하세요."
      },
      {
        "step": 5,
        "subQuest": "[EP3 Ch.7] 영매와 열쇠",
        "warp": "좌측 포탈",
        "location": "비밀의 방 (좌측 포탈)",
        "npc": "초상화~소녀 오브젝트",
        "action": "좌측 포탈 순서: 잿빛 초상화 → 꽃병 → 책과 잉크병 → 보석함 → 소녀 → 기억 저장 장치 R(우)·기억 결정 R(좌)·연구 기록 A(6시) 조사",
        "items": [],
        "tip": "순서대로 조사해야 다음 단계로 진행됩니다."
      },
      {
        "step": 6,
        "warp": "네냐플 → 달의 섬",
        "location": "네냐플 → 달의 섬 → 이공간",
        "npc": "-",
        "action": "달의 섬 이동 및 이공간 괴물 처치 후 챕터 클리어",
        "items": [],
        "checkpoint": "에피소드 3 챕터 7 완료"
      }
    ],
    "startLocation": "카타콤 황무지 → 켈티카 상점가 → 달의 섬 · 이공간",
    "startWarp": "원격 퀘스트 / Shift+M → 켈티카 광장",
    "orderSummary": [
      "EP3 Ch.7 수락",
      "카타콤 황무지 조사",
      "빈틈없는 준비 구매",
      "영매와 열쇠(좌측 포탈)",
      "달의 섬·이공간 클리어"
    ],
    "images": [],
    "guideLabel": "에피소드 3 챕터 7 공략 (네이버 블로그)",
    "source": {
      "label": "EP3 Ch.7 공략 (네이버 블로그)",
      "url": "https://blog.naver.com/little_wish/221344575832"
    },
    "combatSpec": {
      "hasCombat": true,
      "difficulty": "low",
      "partyMode": "solo",
      "warning": "불길한 마법진/씨앗 1~3은 몬스터 완전 생성 전 처치 시 재도전해야 합니다.",
      "minGear": "Lv.200+ 기본 장비",
      "cuts": {},
      "doping": [],
      "bypassTip": ""
    }
  },
  {
    "id": "derinsehir_entry",
    "tier": 0,
    "category": "story",
    "priority": "optional",
    "cycleType": "once",
    "cycleLabel": "1회성 (스킵 가능)",
    "minLevel": 205,
    "name": "[데린세히르] 산스루리아의 위기 ([외전 1] · 스킵 가능)",
    "npc": "아슈르 (산스루)",
    "requires": [],
    "requiredItems": [],
    "rewardItemIds": [],
    "guideUrl": "",
    "patchNote": "",
    "conditions": [
      "Lv.205+ 원격 수락",
      "0→310 고속 육성 시 스킵 가능"
    ],
    "tips": [
      "0→310 고속 육성에서는 스킵 기능을 사용해도 상위 콘텐츠 진입에 지장이 없습니다.",
      "보스 카르데쉬(5층) 및 구 외전 1 스토리 감상 목적일 때만 진행하면 됩니다."
    ],
    "reward": "데린세히르 1~5층 (보스 카르데쉬) 해금",
    "route": [
      {
        "step": 1,
        "subQuest": "[데린세히르] 산스루리아의 위기",
        "warp": "원격 수락 → 산스루",
        "location": "산스루",
        "npc": "아슈르",
        "action": "원격 '[데린세히르] 산스루리아의 위기' 수락 후 산스루 NPC 아슈르와 대화 진행",
        "items": []
      },
      {
        "step": 2,
        "warp": "던전 해금",
        "location": "데린세히르 1~5층",
        "npc": "카르데쉬",
        "action": "데린세히르 1~5층(보스 카르데쉬) 입장 권한 해금 완료",
        "items": [],
        "checkpoint": "데린세히르 1~5층 해금"
      }
    ],
    "startLocation": "산스루",
    "startWarp": "원격 수락 → 산스루",
    "orderSummary": [
      "원격 산스루리아의 위기 수락",
      "산스루 아슈르 진행",
      "데린세히르 1~5층 해금"
    ],
    "images": [],
    "source": {
      "label": "넥슨 공식 주요 던전 진입 퀘스트 (Guide10)",
      "url": "https://static.tales.nexon.com/GameGuide/Index?tp=web"
    },
    "combatSpec": {
      "hasCombat": true,
      "difficulty": "low",
      "partyMode": "solo",
      "warning": "",
      "minGear": "Lv.205+ 기본 장비",
      "cuts": {},
      "doping": [],
      "bypassTip": "고속 육성 시 스킵 가능"
    }
  },
  {
    "id": "relic_dirwen",
    "tier": 0,
    "category": "system",
    "priority": "recommended",
    "cycleType": "ongoing",
    "cycleLabel": "일일/상시 내실",
    "minLevel": 200,
    "name": "디르웬 렐릭 성장 퀘스트",
    "npc": "디르웬 (네냐플 마법학원 워프 근처)",
    "requires": [],
    "requiredItems": [
      {
        "name": "응축된 생체 에너지 (일일 '렐릭의 성장' 획득)",
        "qty": 4
      }
    ],
    "rewardItemIds": [],
    "guideUrl": "",
    "patchNote": "2026.12 기준: 복잡했던 과거 렐릭 강화가 개편되어 전용 강화 UI에서 직관적으로 진행할 수 있습니다.",
    "conditions": [
      "기본 렐릭 브슬/펜던트 풀강화"
    ],
    "tips": [
      "네냐플 디르웬 [일일] 렐릭의 성장: 아카드라트 림보 100마리 처치 → 응축된 생체 에너지로 태양 펜던트/브레이슬릿 풀강!",
      "디르웬 렐릭 수령은 Lv.200에 가능하지만, 일일 퀘스트(림보 100마리)는 '[아카드라트] 누스카의 전언(Lv.285+)' 완료가 선행됩니다.",
      "태양 2종 강화 완료 후 산스루 NPC 센우크에게 '신조의 렐릭'을 지급받아 고대 렐릭의 성소에서 성장하세요."
    ],
    "reward": "신조의 렐릭 업그레이드 선행 조건",
    "route": [
      {
        "step": 1,
        "warp": "Shift+M → 네냐플 (마법학원 워프 근처)",
        "location": "네냐플 마법학원 워프 앞",
        "npc": "디르웬",
        "action": "디르웬과 첫 대화 후 '태양의 펜던트' + '태양의 브레이슬릿' 기본 렐릭 수령",
        "items": []
      },
      {
        "step": 2,
        "warp": "일일 퀘스트",
        "location": "네냐플 마법학원 워프 앞",
        "npc": "디르웬",
        "action": "일일 '렐릭의 성장' 수행으로 '응축된 생체 에너지' 4개 획득",
        "items": [
          "응축된 생체 에너지 4"
        ],
        "tip": "림보 100마리 사냥을 하려면 먼저 '[아카드라트] 누스카의 전언(acadrat_limbo_entry)'을 완료해 아카드라트: 림보 입장을 여세요."
      },
      {
        "step": 3,
        "warp": "인벤토리 / 렐릭 강화 UI",
        "location": "전용 렐릭 강화 창",
        "npc": "디르웬",
        "action": "응축된 생체 에너지 더블클릭 및 개편된 강화 UI로 태양 렐릭 +10 풀강화 완료 후 산스루 센우크 연계",
        "items": [
          "응축된 생체 에너지 4"
        ],
        "tip": "시뮬레이터 → '신조 렐릭' 탭에서 후속 신조/루나 강화 기대 비용을 미리 확인하세요."
      }
    ],
    "startLocation": "네냐플 마법학원 워프 앞 → 렐릭 강화 UI",
    "startWarp": "Shift+M → 네냐플 (마법학원 워프 근처)",
    "orderSummary": [
      "네냐플 디르웬 대화",
      "태양 펜던트·브슬 수령",
      "응축된 생체 에너지 4개 획득",
      "기본 렐릭 +10 풀강화"
    ],
    "images": [
      {
        "src": "newbie/nb3_41.webp",
        "caption": "네냐플 디르웬 태양 렐릭 일일 성장"
      }
    ],
    "source": {
      "label": "만렙 내실·렐릭 가이드 (매직위버)",
      "url": ""
    },
    "combatSpec": {
      "hasCombat": true,
      "difficulty": "low",
      "partyMode": "solo",
      "warning": "태양 렐릭 +10 풀강 완료 시 신조의 렐릭으로 진화할 수 있습니다.",
      "minGear": "Lv.200+ 기본 장비",
      "cuts": {},
      "doping": [],
      "bypassTip": ""
    }
  },
  {
    "id": "gaiden_2",
    "tier": 0,
    "category": "story",
    "priority": "recommended",
    "cycleType": "once",
    "cycleLabel": "1회성 (해금)",
    "minLevel": 245,
    "name": "[외전 2] 시오칸하임 진입 퀘스트",
    "npc": "랑켄 (나르비크 [여관] 바닷속으로) · 지나파",
    "requires": [],
    "requiredItems": [],
    "rewardItemIds": [],
    "guideUrl": "https://m.cafe.daum.net/MagicWeaver/Q60A/15606",
    "patchNote": "시오칸하임 형제의 대장간 · 보스 토벌전 · 오딘 전면전 진입을 위한 필수 선행 외전입니다.",
    "conditions": [
      "Lv.245+ 원격 '[외전 2] 랑켄의 긴급 호출' 수락"
    ],
    "tips": [
      "에타 진입 전에 미리 깨두면 에타 Lv.1 달성 직후 시오칸하임 대장간으로 바로 합류할 수 있습니다."
    ],
    "reward": "시오칸하임 전 구역 · 지나파 전초기지 · 오딘 전면전 해금",
    "route": [
      {
        "step": 1,
        "subQuest": "[외전 2] 랑켄의 긴급 호출",
        "warp": "원격 → 나르비크",
        "location": "나르비크 [여관] 바닷속으로",
        "npc": "랑켄",
        "action": "원격 '[외전 2] 랑켄의 긴급 호출' 수락 → 나르비크 '[여관] 바닷속으로' 이동 후 랑켄과 진행",
        "items": []
      },
      {
        "step": 2,
        "warp": "폴른스타(1) → 시오칸 입구",
        "location": "폴른스타 섬(1) · 시오칸하임 입구",
        "npc": "지나파 · 아이스 골렘",
        "action": "폴른스타(1) 지나파 대화 후 아이스 골렘 처치 및 시오칸하임 내부 조사",
        "items": []
      },
      {
        "step": 3,
        "warp": "이벤트",
        "location": "시오칸하임",
        "npc": "오딘",
        "action": "오딘 이벤트 완료 후 지나파 전초기지 해금",
        "items": [],
        "checkpoint": "시오칸하임 전초기지 · 오딘 토벌 해금"
      }
    ],
    "startLocation": "나르비크 [여관] 바닷속으로",
    "startWarp": "원격 → 나르비크 [여관] 바닷속으로",
    "orderSummary": [
      "폴른스타(1) 지나파",
      "아이스 골렘 처치",
      "오딘 이벤트",
      "지나파 전초기지 해금"
    ],
    "images": [],
    "guideLabel": "시오칸하임 진입 · 오딘 공략 (매직위버)",
    "source": {
      "label": "시오칸하임 진입 · 오딘 공략 (매직위버)",
      "url": "https://m.cafe.daum.net/MagicWeaver/Q60A/15606"
    },
    "combatSpec": {
      "hasCombat": true,
      "difficulty": "low",
      "partyMode": "solo",
      "warning": "",
      "minGear": "Lv.220+ 기본 장비",
      "cuts": {},
      "doping": [],
      "bypassTip": ""
    }
  },
  {
    "id": "gaiden_3",
    "tier": 0,
    "category": "story",
    "priority": "required",
    "cycleType": "once",
    "cycleLabel": "1회성 (필수)",
    "minLevel": 260,
    "name": "[외전 3] 정령의 신전 진입 (오를리 · 정령사의 마을)",
    "npc": "데리케 레오멘티스 (네냐플)",
    "requires": [],
    "requiredItems": [],
    "rewardItemIds": [],
    "guideUrl": "",
    "patchNote": "3차 각성(파트리스 · 7신전) 진행을 위해 반드시 거쳐야 하는 진입 외전입니다.",
    "conditions": [
      "Lv.260+ 원격 '[외전 3] 특별 시험 예고' 수락",
      "정령의 신전 던전 입장 제한 Lv.265+"
    ],
    "tips": [
      "젤리삐 가이드로 3차 각성 구간에 도달하면 바로 정령사의 마을 워프가 열립니다."
    ],
    "reward": "정령사의 마을 · 7신전(정령의 신전) 입장 해금",
    "route": [
      {
        "step": 1,
        "subQuest": "[외전 3] 특별 시험 예고",
        "warp": "원격 수락 → 네냐플",
        "location": "네냐플",
        "npc": "데리케 레오멘티스",
        "action": "원격 '[외전 3] 특별 시험 예고' 수락 → 네냐플 데리케 레오멘티스와 대화해 진행 시작",
        "items": []
      },
      {
        "step": 2,
        "warp": "스토리 진행",
        "location": "정령사의 마을",
        "npc": "파트리스 · 릴리로즈",
        "action": "정령사의 마을 입성 및 7신전(불·물·바람·땅·전격·빛·어둠) 입장 권한 해금 (신전 입장 Lv.265+)",
        "items": [],
        "checkpoint": "3차 각성 선행 완료"
      }
    ],
    "startLocation": "네냐플",
    "startWarp": "원격 → 네냐플",
    "orderSummary": [
      "[외전 3] 원격 수락",
      "오를리 이벤트",
      "정령사의 마을 입성",
      "7신전 입장 해금"
    ],
    "images": [],
    "combatSpec": {
      "hasCombat": true,
      "difficulty": "low",
      "partyMode": "solo",
      "warning": "",
      "minGear": "Lv.250+ 기본 장비",
      "cuts": {},
      "doping": [],
      "bypassTip": ""
    }
  },
  {
    "id": "gaiden_4",
    "tier": 0,
    "category": "story",
    "priority": "required",
    "cycleType": "once",
    "cycleLabel": "1회성 (필수)",
    "minLevel": 280,
    "name": "[외전 4] 필멸의 땅 (Lv.280+ 원격 · 아르카디아)",
    "npc": "아르카디아 · 카디프 플리마켓 아멜리에",
    "requires": [],
    "requiredItems": [],
    "rewardItemIds": [],
    "guideUrl": "",
    "patchNote": "2차 극한(아크론 요새)과 발굴지(메멘토모리) 진입의 핵심 선행 외전입니다.",
    "conditions": [
      "Lv.280+ 달성 (원격 수락 가능)"
    ],
    "tips": [
      "필멸의 땅 진행 시 새끼 호랑이를 클릭하고 End 키를 누르면 편하게 따라갑니다.",
      "과거 / 현재 / 미래 거울을 순차 클리어한 뒤 반드시 아르카디아 중심부 포탈을 저장하세요! (분실 시 카디프 플리마켓 아멜리에 → 황금모래 유적지)"
    ],
    "reward": "아르카디아 · 봉인된 궁전 · 시험의 탑 · 이공간 해금",
    "route": [
      {
        "step": 1,
        "warp": "원격 수락",
        "location": "필멸의 땅",
        "npc": "-",
        "action": "Lv.280+ 달성 후 [외전 4] 필멸의 땅 수락",
        "items": []
      },
      {
        "step": 2,
        "warp": "호위(End키)",
        "location": "필멸의 땅",
        "npc": "새끼 호랑이",
        "action": "새끼 호랑이 클릭 후 End 키로 따라가며 이벤트 진행",
        "items": []
      },
      {
        "step": 3,
        "warp": "거울 3연속",
        "location": "과거 · 현재 · 미래",
        "npc": "-",
        "action": "과거 / 현재 / 미래 거울 순차 클리어",
        "items": []
      },
      {
        "step": 4,
        "warp": "포탈 저장",
        "location": "아르카디아 중심부",
        "npc": "-",
        "action": "아르카디아 중심부 포탈 저장 (봉인된 궁전·시험의 탑·이공간 해금)",
        "items": [],
        "checkpoint": "2차 극한 & 발굴지 진입 선행 완료"
      }
    ],
    "startLocation": "필멸의 땅 → 아르카디아 중심부",
    "startWarp": "Lv.280+ 원격 퀘스트 → [외전 4] 필멸의 땅",
    "orderSummary": [
      "Lv.280+ 원격 수락",
      "새끼 호랑이(End키)",
      "과거·현재·미래 거울",
      "아르카디아 포탈 저장"
    ],
    "images": [
      {
        "src": "newbie/nb3_06.webp",
        "caption": "필멸의 땅 원격 퀘스트 수락"
      }
    ],
    "source": {
      "label": "필멸의 땅·아르카디아 공략 (매직위버)",
      "url": ""
    },
    "combatSpec": {
      "hasCombat": true,
      "difficulty": "low",
      "partyMode": "solo",
      "warning": "클리어 후 아르카디아 중심부 포탈을 꼭 저장하세요.",
      "minGear": "Lv.280+ 지원 장비",
      "cuts": {},
      "doping": [],
      "bypassTip": "포탈 분실 시 카디프 플리마켓 아멜리에 → 황금모래 유적지 경유"
    }
  },
  {
    "id": "gaiden_5",
    "tier": 0,
    "category": "limit",
    "priority": "required",
    "cycleType": "once",
    "cycleLabel": "1회성 (1차 극한)",
    "minLevel": 285,
    "name": "[외전 5] 유토피아 · 1차 극한 (Lv.285+)",
    "npc": "랑켄 (나르비크 여관) · 방랑상인 뭉뭉 · 모니카 · 누스카",
    "requires": [],
    "requiredItems": [],
    "rewardItemIds": [],
    "guideUrl": "",
    "patchNote": "1차 극한 스킬 해금의 실제 선행 외전입니다. Special 극한 스킬은 반드시 '신속의 미학' + '약점 간파' 2종만 선택하세요.",
    "conditions": [
      "Lv.285+ 달성",
      "1차 극한 스킬 오선택 시 초기화 비용 3,100원 발생"
    ],
    "tips": [
      "젤라라 나무: 1번 '나무 상부(10~20%)' 선택 반복으로 75% 이상 달성 시 획득.",
      "티르칼라그 중심부: 경비 캐논 에너지원·캐논 각 8개 → 수정탑 파괴(아군 멈추면 주변 잡몹 정리).",
      "네르갈: '불타버려라!'(전방 화염) · '모두 짓눌러주지!'(폭발+스턴) 구역 필수 회피!"
    ],
    "reward": "1차 극한 해금 · 티르칼라그 · 림보(아카드라트) · 30,000 엘소",
    "route": [
      {
        "step": 1,
        "subQuest": "[외전 5] 랑켄의 편지",
        "warp": "나르비크 여관",
        "location": "나르비크 여관",
        "npc": "랑켄",
        "action": "Lv.285+ 달성 후 '[외전 5] 랑켄의 편지' 수락 및 여관 방문",
        "items": []
      },
      {
        "step": 2,
        "warp": "마을 순회",
        "location": "켈티카 왕궁 → 노래하는 숲 → 네냐플 → 오를리 → 엘티보 → 혹한의 땅 2",
        "npc": "각 NPC",
        "action": "각 마을 사건 조사 및 단서 수집 (켈티카 왕립 마법원 · 바람의 숲 · 젤리삐 숲 경유)",
        "items": []
      },
      {
        "step": 3,
        "subQuest": "젤라라 나무 채집",
        "warp": "상부 선택",
        "location": "티르칼라그 외곽",
        "npc": "젤라라 나무",
        "action": "1번 '나무 상부(10~20%)' 선택을 반복해 75% 이상 달성 시 획득",
        "items": []
      },
      {
        "step": 4,
        "subQuest": "티르칼라그 중심부",
        "warp": "캐논 · 수정탑",
        "location": "티르칼라그 SOLO 퀘스트존",
        "npc": "경비 캐논 / 수정탑",
        "action": "정화의 물약을 퀵슬롯에 등록하고 경비 캐논 에너지원·캐논 각 8개 수집 → 수정탑 파괴",
        "items": [
          "정화의 물약"
        ]
      },
      {
        "step": 5,
        "subQuest": "보스 네르갈",
        "warp": "패턴 회피",
        "location": "티르칼라그 정상",
        "npc": "네르갈",
        "action": "네르갈 처치 ('불타버려라!' 전방 화염 · '모두 짓눌러주지!' 폭발+스턴 구역 필수 회피)",
        "items": []
      },
      {
        "step": 6,
        "subQuest": "1차 극한 완료",
        "warp": "오를리 · 라르사",
        "location": "오를리 · 라르사",
        "npc": "-",
        "action": "최종 보고 후 Special 극한 스킬 '신속의 미학' + '약점 간파' 2개 선택",
        "items": [],
        "checkpoint": "1차 극한 · 티르칼라그 · 림보(아카드라트) 해금"
      }
    ],
    "startLocation": "나르비크 여관 → 켈티카 왕궁 → 네냐플 → 오를리·라르사 → 티르칼라그",
    "startWarp": "원격 두루마리 '[외전 5] 랑켄의 편지' / Shift+M → 나르비크 여관",
    "orderSummary": [
      "랑켄의 편지 수락",
      "마을 단서 수집",
      "젤라라 나무(상부 75%)",
      "캐논 8개→수정탑→네르갈",
      "극한(신속·약점) 선택"
    ],
    "images": [
      {
        "src": "newbie/nb1_36.webp",
        "caption": "티르칼라그 진입 및 에너지원 위치"
      },
      {
        "src": "newbie/nb1_37.webp",
        "caption": "경비 캐논 에너지원·캐논 처치"
      },
      {
        "src": "newbie/nb1_39.webp",
        "caption": "아군 이슈타르와 수정탑 파괴"
      },
      {
        "src": "newbie/nb1_40.webp",
        "caption": "네르갈 주요 패턴 회피"
      }
    ],
    "source": {
      "label": "티르칼라그·외전5 진입 공략 (매직위버)",
      "url": ""
    },
    "combatSpec": {
      "hasCombat": true,
      "difficulty": "mid",
      "partyMode": "solo",
      "warning": "네르갈 '불타버려라!'(화염) / '모두 짓눌러주지!'(폭발+스턴) 패턴 회피 필수.",
      "minGear": "Lv.285 젤리삐 지원 장비 + 기본 물약",
      "cuts": {},
      "doping": [
        "정화의 물약(퀵슬롯)"
      ],
      "bypassTip": ""
    }
  },
  {
    "id": "praba_entry",
    "tier": 0,
    "category": "story",
    "priority": "required",
    "cycleType": "once",
    "cycleLabel": "1회성 (필수)",
    "minLevel": 290,
    "name": "[프라바 전초기지] 진입 퀘스트 (Lv.290 원격)",
    "npc": "볼테르 · 지나파 군단 장군 · 혜루인 (프라바 전초기지)",
    "requires": [],
    "requiredItems": [],
    "rewardItemIds": [],
    "guideUrl": "",
    "patchNote": "4차 각성(혜루인)과 힘의 근원 · 1인 프라바 방어전 일일 숙제의 필수 선행 퀘스트입니다.",
    "conditions": [
      "Lv.290+ 달성 (원격 수락 가능)"
    ],
    "tips": [
      "진입 완료 즉시 힘의 근원(일일)과 4차 각성을 병행 진행하세요."
    ],
    "reward": "프라바 전초기지 · 1인 프라바 방어전 · 4차 각성 선행 해금",
    "route": [
      {
        "step": 1,
        "subQuest": "[프라바] 볼테르의 요청",
        "warp": "원격 수락 → 자동이동",
        "location": "프라바 전초기지",
        "npc": "볼테르",
        "action": "원격 '[프라바] 볼테르의 요청' 수락 → 자동이동으로 완료",
        "items": []
      },
      {
        "step": 2,
        "subQuest": "[프라바] 자격 시험",
        "warp": "결투장 전투",
        "location": "프라바 결투장",
        "npc": "지나파 군단 장군",
        "action": "NPC 지나파 군단 장군에게 수락 → 결투장 보스 '불의 거인' 처치",
        "items": []
      },
      {
        "step": 3,
        "subQuest": "[프라바] 프라바 전초기지로",
        "warp": "작전지휘소 포탈",
        "location": "작전지휘소",
        "npc": "혜루인",
        "action": "작전지휘소 포탈 진입 → NPC 혜루인 대화 완료",
        "items": [],
        "checkpoint": "4차 각성 & 프라바 일퀘 해금"
      }
    ],
    "startLocation": "프라바 전초기지",
    "startWarp": "Lv.290 원격 퀘스트 → [프라바 전초기지]",
    "orderSummary": [
      "Lv.290 원격 수락",
      "프라바 전초기지 이동",
      "입장 이벤트 완료",
      "4차 각성·일퀘 해금"
    ],
    "images": [],
    "combatSpec": {
      "hasCombat": true,
      "difficulty": "low",
      "partyMode": "solo",
      "warning": "",
      "minGear": "Lv.285+ 지원 장비",
      "cuts": {},
      "doping": [],
      "bypassTip": ""
    }
  },
  {
    "id": "orly_normal",
    "tier": 0,
    "category": "story",
    "priority": "required",
    "cycleType": "once",
    "cycleLabel": "1회성 (해금)",
    "minLevel": 190,
    "name": "오를리 방어전 (일반) · 시간의 사원 해금",
    "npc": "시간의 사원 포탈 (정령의 숲 1)",
    "requires": [],
    "requiredItems": [],
    "rewardItemIds": [],
    "guideUrl": "",
    "patchNote": "최신 패치 기준: 과거 길었던 산스루리아·시간의 사원 선행 퀘스트가 대폭 간소화되어 Lv.190+ 이후 Ctrl+T로 시간의 사원 이동 후 일반 1회만 클리어하면 오방헬(지옥) 입장이 해금됩니다.",
    "conditions": [
      "Lv.190+ (지옥 진입은 Lv.310+)",
      "오를리 방어전 (일반) 1회 클리어 필수"
    ],
    "tips": [
      "과거 구버전 선행(산스루리아 진입: 엘티보 노아툰/미레일르 → 칸타파르스 코렐·도덱 → 시간의 사원 안타키아)은 최신 패치에서 대폭 완화되어 일반 1회 클리어만 챙기면 됩니다.",
      "일반 난이도는 부캐도 솔플로 몇 분 만에 클리어 가능하므로, 오방헬 파티에 합류하기 전에 반드시 먼저 1회 깨두세요."
    ],
    "reward": "오를리 방어전 (지옥 · 오방헬) 입장 해금",
    "route": [
      {
        "step": 1,
        "warp": "Ctrl+T",
        "location": "칸타파르스 → 정령의 숲(1) → 시간의 사원",
        "npc": "-",
        "action": "Ctrl+T 콘텐츠 가이드 → 산스루리아 - 오를리 방어전 던전 입구 이동",
        "items": []
      },
      {
        "step": 2,
        "warp": "내부 포탈",
        "location": "시간의 사원",
        "npc": "시간의 사원 포탈",
        "action": "내부 포탈 클릭 → '오를리 방어전으로 이동할래' 선택",
        "items": []
      },
      {
        "step": 3,
        "warp": "입장",
        "location": "오를리 방어전 (일반)",
        "npc": "-",
        "action": "오를리 방어전 (일반) 난이도 입장 후 솔플로 1회 클리어 (난이도 매우 낮음)",
        "items": []
      },
      {
        "step": 4,
        "warp": "해금 완료",
        "location": "시간의 사원",
        "npc": "-",
        "action": "클리어 완료 시 오를리 방어전 (지옥 · 오방헬) 입장 자격 해금",
        "items": []
      }
    ],
    "startLocation": "칸타파르스 → 정령의 숲(1) → 시간의 사원",
    "startWarp": "Ctrl+T 콘텐츠 가이드 → 산스루리아 - 오를리 방어전 던전 입구",
    "orderSummary": [
      "Ctrl+T → 시간의 사원 이동",
      "내부 포탈 → 오를리 방어전 선택",
      "일반 난이도 솔플 1회 클리어",
      "오방헬(지옥) 입장 해금 완료"
    ],
    "images": [
      {
        "src": "guides/g1_10.webp",
        "caption": "시간의 사원 포탈 → 오를리 방어전 진입"
      },
      {
        "src": "guides/g1_11.webp",
        "caption": "중앙 결계 방어 구역 확인"
      }
    ],
    "source": {
      "label": "오방헬·베스티지 진입 가이드 (매직위버)",
      "url": ""
    },
    "combatSpec": {
      "hasCombat": true,
      "difficulty": "low",
      "partyMode": "solo",
      "warning": "오방헬(지옥) 파티 참여 전 일반 난이도 1회 솔플 클리어 필수 (베스티지는 이 퀘스트 없이 입장 가능).",
      "minGear": "Lv.190+ 아무 장비 (솔플 가능)",
      "cuts": {},
      "doping": [],
      "bypassTip": ""
    }
  },
  {
    "id": "extreme_2",
    "tier": 1,
    "category": "limit",
    "priority": "required",
    "cycleType": "once",
    "cycleLabel": "1회성 (2차 극한)",
    "minLevel": 300,
    "name": "2차 극한 ([아크론 요새] 랑켄의 편지)",
    "npc": "랑켄 (나르비크 여관) · 보스 아칸 (아크론 요새 수호자의 방)",
    "requires": [
      "gaiden_4",
      "gaiden_5"
    ],
    "requiredItems": [],
    "rewardItemIds": [],
    "guideUrl": "",
    "patchNote": "필멸의 땅([외전 4])과 1차 극한([외전 5]) 완료 후 진행하는 2차 극한 및 [아크론 요새] 지하 던전 해금 퀘스트입니다.",
    "conditions": [
      "Lv.300+ · [외전 4] 필멸의 땅 완료",
      "[외전 5] 1차 극한 완료",
      "강화 장치 개발 비용 1억 시드"
    ],
    "tips": [
      "아칸 솔로 처치가 어렵다면 수호자의 방 좌하단 빨간 문으로 전투를 스킵할 수 있습니다.",
      "마지막 '[아크론 요새] 지하 던전 진입'까지 마쳐야 어비스 보스·심연의 보물창고 입장이 열립니다."
    ],
    "reward": "2차 극한 해금 · 아크론 요새 지하 던전(어비스) 입장 권한",
    "route": [
      {
        "step": 1,
        "subQuest": "[아크론 요새] 랑켄의 편지",
        "warp": "원격 수락 → 아르카디아 포탈",
        "location": "아크론 요새",
        "npc": "랑켄",
        "action": "원격 수락 → 아르카디아 포탈 → 아크론 요새 조사자료 5개 · 초록 구역 석판 4개 클릭",
        "items": [
          "조사자료×5",
          "석판×4"
        ]
      },
      {
        "step": 2,
        "subQuest": "[아크론 요새] 몬스터 조사",
        "warp": "아크론 요새 필드",
        "location": "아크론 요새",
        "npc": "-",
        "action": "아크론 요새 몬스터 1마리 처치 (강하므로 1마리씩 유인)",
        "items": []
      },
      {
        "step": 3,
        "subQuest": "[아크론 요새] 지하 던전 조사",
        "warp": "앞 포탈",
        "location": "어비스 심층 I 1층",
        "npc": "-",
        "action": "앞 포탈로 어비스 심층 I 1층 입장 후 좌하단 나가기",
        "items": []
      },
      {
        "step": 4,
        "subQuest": "[아크론 요새] 보스와의 조우",
        "warp": "SOLO 퀘스트존",
        "location": "아크론 요새 수호자의 방",
        "npc": "아칸",
        "action": "SOLO 퀘스트존 진입 → 좌하단 퀘스트 스킵 클릭 가능 (또는 아칸 보스 타임 1타)",
        "items": []
      },
      {
        "step": 5,
        "subQuest": "[아크론 요새] 랑켄에게 보고",
        "warp": "보고 완료 (1억 시드)",
        "location": "나르비크 여관 / 아크론 요새",
        "npc": "랑켄",
        "action": "랑켄에게 보고 완료 (1억 시드 소모 주의) · 후속 '[아크론 요새] 지하 던전 진입'까지 마치면 어비스 해금",
        "items": [
          "1억 시드"
        ],
        "checkpoint": "2차 극한 완료"
      }
    ],
    "startLocation": "필멸의 땅 → 나르비크 여관 → 아르카디아 → 아크론 요새 · 어비스 던전",
    "startWarp": "원격 '[아크론 요새] 랑켄의 편지' / Shift+M → 나르비크 여관 · 아르카디아",
    "orderSummary": [
      "랑켄의 편지 수락",
      "조사5·석판4·심층I 1층",
      "강화 장치(1억 시드)",
      "아칸(또는 빨간문 스킵)",
      "지하 던전 진입 완료"
    ],
    "images": [
      {
        "src": "newbie/nb3_03.webp",
        "caption": "2026.10.29 투투 황금 경단 엘소 구매"
      }
    ],
    "source": {
      "label": "2차 극한·필멸의 땅 공략 (매직위버)",
      "url": ""
    },
    "combatSpec": {
      "hasCombat": true,
      "difficulty": "wall",
      "partyMode": "solo_or_skip",
      "warning": "아칸은 Lv.300~310 초입에서 강한 편입니다. 좌하단 빨간 문 스킵 기능을 적극 활용하세요.",
      "minGear": "아퀼루스/인퍼널급 지원 장비",
      "cuts": {},
      "doping": [
        "1억 시드(강화 장치)"
      ],
      "bypassTip": "솔로 어려울 시 수호자의 방 좌하단 빨간 문으로 전투 스킵 가능"
    }
  },
  {
    "id": "acadrat_limbo_entry",
    "tier": 1,
    "category": "story",
    "priority": "required",
    "cycleType": "once",
    "cycleLabel": "1회성 필수",
    "minLevel": 285,
    "name": "[아카드라트] 누스카의 전언 (아카드라트 · 림보 입장)",
    "npc": "누스카 · 눈을 뜬 아니타 (라르사)",
    "requires": [
      "gaiden_5"
    ],
    "requiredItems": [],
    "rewardItemIds": [],
    "guideUrl": "",
    "patchNote": "",
    "conditions": [
      "[외전 5] 1차 극한 완료 후 원격 '누스카의 전언' 별도 완료 필수"
    ],
    "tips": [
      "1차 극한만 완료해서는 아카드라트: 림보에 입장할 수 없으며, 원격 '누스카의 전언' 완료 후 라르사 '눈을 뜬 아니타'를 통해 입장합니다.",
      "Lv.285~310 만렙 사냥 및 디르웬 [일일] 렐릭의 성장(림보 100마리) 필수 선행입니다."
    ],
    "reward": "아카드라트 · 림보 입장 해금 (만렙 사냥 · 디르웬 렐릭 일퀘)",
    "route": [
      {
        "step": 1,
        "subQuest": "[아카드라트] 누스카의 전언",
        "warp": "원격 수락 → 라르사",
        "location": "라르사",
        "npc": "누스카",
        "action": "[외전 5] 1차 극한 완료 후 원격 '[아카드라트] 누스카의 전언' 수락 → 라르사 이동",
        "items": []
      },
      {
        "step": 2,
        "warp": "NPC 대화",
        "location": "라르사",
        "npc": "눈을 뜬 아니타",
        "action": "라르사 '눈을 뜬 아니타' 대화 완료 후 아카드라트 · 림보 입장 권한 해금",
        "items": [],
        "checkpoint": "아카드라트 · 림보 입장 해금"
      }
    ],
    "startLocation": "라르사",
    "startWarp": "원격 수락 → 라르사",
    "orderSummary": [
      "[외전 5] 완료 후 원격 수락",
      "라르사 누스카·아니타 대화",
      "아카드라트·림보 입장 해금"
    ],
    "images": [],
    "source": {
      "label": "넥슨 공식 주요 던전 진입 퀘스트 (Guide10)",
      "url": "https://static.tales.nexon.com/GameGuide/Index?tp=web"
    },
    "combatSpec": {
      "hasCombat": false,
      "difficulty": "none",
      "partyMode": "solo",
      "warning": "",
      "minGear": "",
      "cuts": {},
      "doping": [],
      "bypassTip": ""
    }
  },
  {
    "id": "awakening_3",
    "tier": 1,
    "category": "limit",
    "priority": "required",
    "cycleType": "once",
    "cycleLabel": "1회성 (3차 각성)",
    "minLevel": 260,
    "name": "3차 각성 (파트리스 · 7신전)",
    "npc": "파트리스 (정령사들의 마을)",
    "requires": [
      "gaiden_3"
    ],
    "requiredItems": [
      {
        "name": "황금 경단 (가이드 3 + 구매 4)",
        "qty": 7
      }
    ],
    "rewardItemIds": [],
    "guideUrl": "",
    "patchNote": "가이드 보상 황금 경단 3개를 포함해 총 7개를 준비하고, 파트리스(5속성)·릴리로즈(빛/어둠) 수락 후 7신전 결정을 조합해 완료합니다.",
    "conditions": [
      "[외전 3] 정령의 신전 진입 완료",
      "황금 경단 7개 (가이드 3 + 구매/투투 4)",
      "7신전 결정 각 3 · 정령의 눈물 1 · 마법사의 돌 1"
    ],
    "tips": [
      "3차 각성 가이드 미션 보상으로 황금 경단 3개를 지급하므로 4개만 추가 구매하면 약 3,000만 시드 절약!",
      "7신전(불·물·바람·땅·전격·빛·어둠) 결정 3 + 정령의 눈물 1 + 황금 경단 1 + 마법사의 돌 1을 노임에서 조합."
    ],
    "reward": "4차 각성 선행 조건 및 한계 돌파",
    "route": [
      {
        "step": 1,
        "warp": "경단 · 재료 준비",
        "location": "젤리삐 가이드 · 거래소/투투",
        "npc": "투투",
        "action": "황금 경단 7개(젤리삐 가이드 보상 3 + 거래소/룬의 정원 투투 엘소 4) + 정령의 눈물 7 · 마법사의 돌 7 준비",
        "items": [
          "황금 경단×7",
          "정령의 눈물×7",
          "마법사의 돌×7"
        ]
      },
      {
        "step": 2,
        "subQuest": "[3차 각성] 자연과 맞서다",
        "warp": "정령사들의 마을 → 5신전 → 룬의 정원",
        "location": "불·물·바람·땅·전격 5신전 · 룬의 정원",
        "npc": "파트리스 · [땅의 정령] 노임",
        "action": "정령사들의 마을 파트리스 수락 → 불/물/바람/땅/전격 5신전(일반) 보스 처치(각 결정 3개) → 룬의 정원 '[땅의 정령] 노임'에서 '정령의 눈물 1 + 황금경단 1 + 결정 3 + 마법사의 돌 1' 5회 조합·완료",
        "items": [
          "5신전 결정×3씩"
        ]
      },
      {
        "step": 3,
        "subQuest": "[3차 각성] 빛과 어둠",
        "warp": "정령사들의 마을 → 2신전 → 룬의 정원",
        "location": "빛·어둠 2신전 · 룬의 정원",
        "npc": "릴리로즈 · [땅의 정령] 노임",
        "action": "릴리로즈 수락 → 빛/어둠 2신전(일반) 보스 처치 후 노임에서 동일 레시피로 2회 조합·완료",
        "items": [
          "빛·어둠 결정×3씩"
        ]
      },
      {
        "step": 4,
        "subQuest": "[3차 각성] 정령의 가르침 → 하나로 모이는 힘",
        "warp": "보고 완료",
        "location": "정령사들의 마을",
        "npc": "파트리스",
        "action": "파트리스 최종 완료 (3차 각성 대미지·HP 한계 상승)",
        "items": [],
        "checkpoint": "3차 각성 완료"
      }
    ],
    "startLocation": "정령사들의 마을",
    "startWarp": "Shift+M → 정령사들의 마을",
    "orderSummary": [
      "황금 경단 7개(3+4)",
      "파트리스·릴리로즈 수락",
      "7신전 결정 노임 조합",
      "3차 각성 완료"
    ],
    "images": [
      {
        "src": "newbie/nb3_01.webp",
        "caption": "정령사들의 마을 파트리스 3차 각성"
      },
      {
        "src": "newbie/nb3_03.webp",
        "caption": "투투 황금 경단 엘소 구매 안내"
      }
    ],
    "source": {
      "label": "3차 각성 공략 (매직위버)",
      "url": ""
    },
    "combatSpec": {
      "hasCombat": true,
      "difficulty": "low",
      "partyMode": "solo",
      "warning": "3차 각성 가이드 미션이 경단 3개를 지급하므로 4개만 추가 구매하면 약 3,000만 시드를 아낄 수 있습니다.",
      "minGear": "Lv.260+ 기본 지원 장비",
      "cuts": {},
      "doping": [],
      "bypassTip": "황금 경단 4개는 거래소 또는 투투(엘소) 구매 가능"
    }
  },
  {
    "id": "ep3_ch2",
    "tier": 1,
    "category": "story",
    "priority": "required",
    "cycleType": "once",
    "cycleLabel": "1회성 (필수)",
    "minLevel": 200,
    "name": "에피소드 3 챕터 2 (Methuselah · 달의 섬 & 새벽 탑)",
    "npc": "티볼트 · 데리케 · 데스포이나 · 로울라 · 제로",
    "requires": [
      "ep3_ch1_artifact"
    ],
    "requiredItems": [
      {
        "name": "베지픽시의 이파리",
        "qty": 10
      },
      {
        "name": "고대 골렘의 심장",
        "qty": 5
      },
      {
        "name": "딸기 주스 (로울라 호감도)",
        "qty": 10000
      },
      {
        "name": "로울라의 만능 드라이버",
        "qty": 1
      }
    ],
    "rewardItemIds": [],
    "guideUrl": "https://m.blog.naver.com/PostView.naver?blogId=little_wish&logNo=221024439142",
    "patchNote": "2026.12 기준: 5차 각성('조심스러운 허락') 및 새벽 탑 진입의 핵심 선행 챕터입니다.",
    "conditions": [
      "Lv.200 이상 / 원격 퀘스트 수락",
      "'조심스러운 허락' 완료 + 아티팩트 소지 시 5차 각성(에타의 의지) 연계",
      "새벽 탑만 갈 경우 '오래된 기억을 찾아' 퀘스트 포기 후 진입 가능"
    ],
    "tips": [
      "로울라 호감도 10,000을 올리기 위한 '딸기 주스 10,000개'를 미리 준비해 가면 동선 낭비가 없습니다.",
      "상점 겸 진행 NPC(알콘·헥토르·아르파 등)는 일반 클릭이 아니라 우클릭 또는 Shift+클릭으로 대화하세요.",
      "5차 각성이 목적이라면 '조심스러운 허락' 완료 후 아티팩트를 소지한 상태로 기억의 숲에 진입하면 됩니다."
    ],
    "reward": "새벽 탑 진입 해금, 5차 각성 선행 완료, [챕터] 성장의 증거 II",
    "route": [
      {
        "step": 1,
        "warp": "원격 퀘스트",
        "location": "네냐플 교실 → 네냐플 학원",
        "npc": "티볼트 → 포리 해터 → 데리케 → 이셀다 → 교실 → 데리케",
        "action": "허락되지 않은 귀환 ~ 과제 지옥(1~3) ~ 데리케의 부름",
        "items": []
      },
      {
        "step": 2,
        "warp": "Shift+M → 칸타파르스",
        "location": "칸타파르스 → 마음의 숲(이벤트맵)",
        "npc": "단센 → 오벨리스크",
        "action": "오래된 비석·생기 없는 꽃·오래된 인형 조사 후 오벨리스크 보고",
        "items": []
      },
      {
        "step": 3,
        "warp": "이벤트 이동",
        "location": "달의 섬 마을 → 공회당 → 섭정의 집 앞",
        "npc": "이오와 알콘 → 헥토르 → 아르파 → 제로 → 데스포이나",
        "action": "마을 주민 탐문 (상점 NPC는 우클릭/Shift 대화)",
        "items": [],
        "tip": "상점 UI가 먼저 열리면 NPC 위에서 Shift+클릭 또는 우클릭 대화를 사용하세요."
      },
      {
        "step": 4,
        "warp": "달의 섬 → 옛 기억의 숲",
        "location": "모르페우스 → 옛 기억의 숲 → 로울라",
        "npc": "모르페우스 / 로울라",
        "action": "베지픽시·고대 골렘 사냥(1마리씩) + 로울라 호감도 10,000 후 드라이버 구매",
        "items": [
          "베지픽시 이파리 10",
          "고대 골렘 심장 5",
          "딸기 주스 10,000",
          "로울라의 만능 드라이버 1"
        ],
        "tip": "로울라 호감도는 딸기 주스를 대량 준비해 한 번에 올리는 것이 빠릅니다."
      },
      {
        "step": 5,
        "warp": "달의 섬 마을",
        "location": "묘지 → 제로 → 타고 남은 장서관 → 집",
        "npc": "제로",
        "action": "묘지 결계 추적 장치 설치 → 장서관 조사 → 시계 태엽 사용 → 집 휴식",
        "items": []
      },
      {
        "step": 6,
        "warp": "달의 섬 마을",
        "location": "데스포이나 → 묘지 마음의 숲 입구",
        "npc": "데스포이나",
        "action": "★'조심스러운 허락' 완료(5차 각성 선행) → 데스포이나 3분 호위 후 기억의 동굴 앞 이동",
        "items": [
          "아티팩트 소지(5차 각성 연계 시)"
        ],
        "tip": "새벽 탑만 열 경우 '오래된 기억을 찾아'를 포기해도 입장이 가능하지만, 5차 각성을 위해 꼭 완료하세요.",
        "subQuest": "[EP3 Ch.2] 조심스러운 허락",
        "checkpoint": "에타 개방 선행 충족"
      },
      {
        "step": 7,
        "warp": "마음의 숲",
        "location": "기억의 동굴 → 마음의 숲 → 기억의 전당",
        "npc": "기억의 알 → 엔디미온 → 섭정왕",
        "action": "Lv.220 안테모에사 처치 → 섭정왕 주사위 게임 5회 진행",
        "items": []
      },
      {
        "step": 8,
        "warp": "엔디미온 1인 진입",
        "location": "새벽 탑 (1층~최상층)",
        "npc": "보스 5종",
        "action": "사피로스 → 2층 냉기 회피 → 오팔리온 → 옵시아노스 → 디아만티 → 므두셀라 처치",
        "items": []
      },
      {
        "step": 9,
        "warp": "귀환 이동",
        "location": "달의 섬 공회당 → 섭정의 집 → 네냐플 교실",
        "npc": "데스포이나 → 스카이볼라 → 에밀 뮈에",
        "action": "최종 보고 후 챕터 클리어",
        "items": []
      }
    ],
    "startLocation": "네냐플 교실 → 칸타파르스 → 달의 섬 공회당 → 새벽 탑",
    "startWarp": "원격 퀘스트(Lv.200+) / Shift+M → 네냐플·달의 섬",
    "orderSummary": [
      "네냐플 원격 시작",
      "칸타파르스 조사",
      "달의 섬 주민 탐문",
      "로울라 드라이버 구매",
      "조심스러운 허락 완료",
      "새벽 탑 5보스 처치"
    ],
    "images": [],
    "guideLabel": "에피소드 3 챕터 2 상세 공략 (네이버 블로그)",
    "source": {
      "label": "EP3 Ch.2 진입 공략 (네이버 블로그)",
      "url": "https://m.blog.naver.com/PostView.naver?blogId=little_wish&logNo=221024439142"
    },
    "combatSpec": {
      "hasCombat": true,
      "difficulty": "low",
      "partyMode": "solo",
      "warning": "상점 겸 진행 NPC(알콘·헥토르·아르파 등)는 우클릭/Shift+클릭으로 대화하세요. 로울라 호감도용 딸기 주스 10,000개를 미리 준비하면 빠릅니다.",
      "minGear": "Lv.200+ 기본 장비",
      "cuts": {},
      "doping": [
        "딸기 주스 10,000개"
      ],
      "bypassTip": ""
    }
  },
  {
    "id": "ep4_ch1",
    "tier": 1,
    "category": "story",
    "priority": "required",
    "cycleType": "once",
    "cycleLabel": "1회성 (필수)",
    "minLevel": 300,
    "name": "에피소드 4 챕터 1 (사과의 섬 · Apple Island)",
    "npc": "제사장 · 이오 · 샤흐메 · 유페르 · 니시나",
    "requires": [
      "jellyppi_guide"
    ],
    "requiredItems": [
      {
        "name": "아메딘의 활시위",
        "qty": 6
      },
      {
        "name": "곰발바닥",
        "qty": 3
      }
    ],
    "rewardItemIds": [],
    "guideUrl": "https://blog.naver.com/little_wish/221588888303",
    "patchNote": "2026.12 기준: 머큐리얼·이터널 케이브·프시키의 허상 등 사과의 섬 콘텐츠 전체 관문입니다.",
    "conditions": [
      "Lv.300 이상 필수 챕터",
      "사과의 섬 모든 일일/주간 던전 진입 전제 조건"
    ],
    "tips": [
      "[거대한 비명] 약초 정확 수량(오차 금지): 바위솔 3 · 동굴이끼 1 · 마법초 2 · 환영초 4 · 황금 토끼풀 1 → 마법 솥단지 드래그 → 특제 상처약을 블랙 드래곤에 사용",
      "[침묵은 금] 4퀴즈 정답: ① 데리케 별칭 → '포도원지기' ② 검은 고양이 → '고양이 X' ③ 네냐플 강의 시간표 수 → '3개' ④ 레몬파이 빌라 → '도토리 빌라'",
      "카디프·사과의 섬 전이는 이클립스/어비스 구간 필수 관문입니다.",
      "[외전 4] 필멸의 땅은 강제 선행은 아니나, 아크론/발굴지 연계를 위해 병행 진행을 권장합니다."
    ],
    "reward": "머큐리얼 케이브, 루미너스, 이터널 케이브, 프시키의 허상 해금",
    "route": [
      {
        "step": 1,
        "warp": "원격 퀘스트",
        "location": "Episode IV Chapter 1: Apple Island",
        "npc": "원격 퀘스트 창",
        "action": "Lv.300+ 상태에서 사과의 섬 챕터 수락 및 초반 이벤트 확인",
        "items": []
      },
      {
        "step": 2,
        "warp": "퀘스트 자동이동",
        "location": "항해자의 자취 → 만년설의 산장",
        "npc": "산장 사냥꾼 · 탐험가",
        "action": "사냥꾼과 설원 진행 및 재료 납품 완료",
        "items": [
          "아메딘의 활시위 6",
          "곰발바닥 3"
        ],
        "tip": "캐릭터에 따라 와일드 베리·도기호기 비늘 등 소량 잡템이 추가될 수 있습니다."
      },
      {
        "step": 3,
        "warp": "퀘스트 이동",
        "location": "노래하는 종달새 / 선물 상자 맵",
        "npc": "이오 · 샤흐메 · 유페르 · 니시나",
        "action": "등장 몬스터 범위기 소멸 후 NPC들과 가위바위보 모두 승리",
        "items": [],
        "tip": "NPC별 패 패턴이 고정되어 있어 한 번 확인하면 바로 이길 수 있습니다."
      },
      {
        "step": 4,
        "warp": "이벤트 구역",
        "location": "초록색 표시 지점",
        "npc": "바닥 지정 기믹",
        "action": "인벤토리의 '맑은 성수' → '순결한 뼛가루'를 순서대로 초록 지점에 더블클릭 살포",
        "items": [
          "맑은 성수",
          "순결한 뼛가루"
        ],
        "tip": "벤야·아나이스·이자크·리체·루시안은 판정이 좁으므로 정중앙을 정확히 클릭하세요."
      },
      {
        "step": 5,
        "subQuest": "[EP4 Ch.1] 거대한 비명",
        "warp": "마법 솥단지",
        "location": "사과의 섬 · 약초 구역",
        "npc": "마법 솥단지 / 블랙 드래곤",
        "action": "정확 수량(오차 금지): 바위솔 3 · 동굴이끼 1 · 마법초 2 · 환영초 4 · 황금 토끼풀 1을 마법 솥단지에 드래그 → 특제 상처약을 블랙 드래곤에 사용",
        "items": [
          "바위솔×3",
          "동굴이끼×1",
          "마법초×2",
          "환영초×4",
          "황금 토끼풀×1"
        ]
      },
      {
        "step": 6,
        "subQuest": "[EP4 Ch.1] 침묵은 금",
        "warp": "4퀴즈",
        "location": "사과의 섬",
        "npc": "-",
        "action": "4퀴즈 정답: ① 데리케 별칭 → '포도원지기' ② 검은 고양이 → '고양이 X' ③ 네냐플 강의 시간표 수 → '3개' ④ 레몬파이 빌라 → '도토리 빌라'",
        "items": []
      },
      {
        "step": 7,
        "warp": "완료",
        "location": "사과의 섬",
        "npc": "-",
        "action": "마법시약(B→C, C→A) 기믹 및 위태로운 걸음, NPC 우클릭 대화 완료",
        "items": [],
        "checkpoint": "사과의 섬 · 머큐리얼 케이브 해금"
      }
    ],
    "startLocation": "항해자의 자취 → 만년설의 산장 → 사과의 섬",
    "startWarp": "원격 퀘스트(Lv.300+) / Shift+M → 켈티카·사과의 섬",
    "orderSummary": [
      "EP4 Ch.1 수락",
      "설원·가위바위보",
      "성수→뼛가루 살포",
      "거대한 비명(약초 솥단지)",
      "침묵은 금(4퀴즈)"
    ],
    "images": [],
    "guideLabel": "에피소드 4 챕터 1 사과의 섬 진입 공략 (네이버 블로그)",
    "source": {
      "label": "EP4 Ch.1 사과의 섬 진입 공략 (네이버 블로그)",
      "url": "https://blog.naver.com/little_wish/221588888303"
    },
    "combatSpec": {
      "hasCombat": true,
      "difficulty": "low",
      "partyMode": "solo",
      "warning": "[거대한 비명] 약초 수량(바위솔3·동굴이끼1·마법초2·환영초4·황금토끼풀1)은 오차 없이 넣어야 합니다.",
      "minGear": "Lv.300 지원 장비",
      "cuts": {},
      "doping": [],
      "bypassTip": ""
    }
  },
  {
    "id": "gaiden_6",
    "tier": 1,
    "category": "story",
    "priority": "recommended",
    "cycleType": "once",
    "cycleLabel": "1회성",
    "minLevel": 290,
    "name": "[외전 6] Part.1 카나크의 의뢰",
    "npc": "카나크 (클라드 마을) · 제리 (팔색조 언덕)",
    "requires": [
      "jellyppi_guide"
    ],
    "requiredItems": [],
    "rewardItemIds": [],
    "guideUrl": "",
    "patchNote": "2026.12 기준: 난이도가 낮고 약 30분 만에 완료되어 루비코나·알렉토가 즉시 해금됩니다.",
    "conditions": [
      "난이도 쉬움, 약 30분 소요"
    ],
    "tips": [
      "퀘스트 목록(U) 외전 탭에서 자동 이동을 따라 진행하면 막히는 구간이 거의 없습니다.",
      "Part.1 직후 Part.2('[외전 6] 오랜 친구의 유품')까지 이어두면 감정 격리실·환희 선행까지 한 번에 끝납니다."
    ],
    "reward": "루비코나 '분노의 알렉토' 입장 해금",
    "route": [
      {
        "step": 1,
        "warp": "원격 두루마리 / Shift+M → 클라드 마을",
        "location": "클라드 마을",
        "npc": "카나크",
        "action": "'[외전 6] 카나크의 의뢰' 수락 및 초기 이벤트 진행",
        "items": []
      },
      {
        "step": 2,
        "warp": "퀘스트 자동이동",
        "location": "휴양 도시 루비코나",
        "npc": "카나크 · 루비코나 주민",
        "action": "스토리 조사 및 이벤트 전투 순차 진행 (약 30분)",
        "items": []
      },
      {
        "step": 3,
        "warp": "퀘스트 자동이동",
        "location": "팔색조 언덕",
        "npc": "카나크",
        "action": "Part.1 마지막 이벤트 완료",
        "items": []
      },
      {
        "step": 4,
        "warp": "Ctrl+T → 팔색조 언덕",
        "location": "루비코나 → 팔색조 언덕",
        "npc": "제리 · 번뜩이는 분노 포탈",
        "action": "'분노의 알렉토' 입장 해금 및 교환 NPC 제리 위치 확인",
        "items": []
      }
    ],
    "startLocation": "클라드 마을 → 휴양 도시 루비코나 → 팔색조 언덕",
    "startWarp": "원격 두루마리 '[외전 6] 카나크의 의뢰' / Shift+M → 클라드 마을",
    "orderSummary": [
      "클라드 카나크 의뢰 수락",
      "루비코나 스토리 조사",
      "팔색조 언덕 이벤트 완료",
      "Ctrl+T 분노의 알렉토 해금"
    ],
    "images": [],
    "combatSpec": {
      "hasCombat": true,
      "difficulty": "low",
      "partyMode": "solo",
      "warning": "",
      "minGear": "Lv.290+ 지원 장비",
      "cuts": {},
      "doping": [],
      "bypassTip": ""
    }
  },
  {
    "id": "excavation_entry",
    "tier": 1,
    "category": "story",
    "priority": "recommended",
    "cycleType": "once",
    "cycleLabel": "1회성 (해금)",
    "minLevel": 310,
    "name": "[메멘토모리] 메이리오나의 호출 & 옛 시험의 탑",
    "npc": "메이리오나 멜카르트 (아르카디아 중심부)",
    "requires": [
      "gaiden_4"
    ],
    "requiredItems": [],
    "rewardItemIds": [],
    "guideUrl": "",
    "patchNote": "발굴지 일일/주간 숙제 진입과 '라이도 심볼릭 커프' 수령을 위한 선행 퀘스트입니다.",
    "conditions": [
      "Lv.310+ · [외전 4] 필멸의 땅 완료"
    ],
    "tips": [],
    "reward": "라이도 심볼릭 커프 수령 · 발굴지 일일/주간 해금",
    "route": [
      {
        "step": 1,
        "subQuest": "[메멘토모리] 메이리오나의 호출",
        "warp": "원격 수락 → 아르카디아 중심부",
        "location": "아르카디아 중심부",
        "npc": "메이리오나 멜카르트",
        "action": "아르카디아 중심부 메이리오나 멜카르트에게 '라이도 심볼릭 커프' 수령·착용",
        "items": [
          "라이도 심볼릭 커프"
        ]
      },
      {
        "step": 2,
        "subQuest": "[메멘토모리] 시뮬레이션 #1 옛 시험의 탑",
        "warp": "옛 시험의 탑 25층",
        "location": "옛 시험의 탑",
        "npc": "-",
        "action": "옛 시험의 탑 25층 돌파 → 발굴지 입장 해금",
        "items": [],
        "checkpoint": "발굴지 해금"
      }
    ],
    "startLocation": "아르카디아 → 옛 시험의 탑 → 발굴지",
    "startWarp": "원격 퀘스트 → [메멘토모리] 메이리오나의 호출",
    "orderSummary": [
      "원격 호출 수락",
      "라이도 커프 수령",
      "옛 시험의 탑 클리어",
      "발굴지 해금"
    ],
    "images": [],
    "source": {
      "label": "발굴지·라이도 심볼릭 커프 공략 (매직위버)",
      "url": ""
    },
    "combatSpec": {
      "hasCombat": true,
      "difficulty": "mid",
      "partyMode": "solo",
      "warning": "",
      "minGear": "Lv.310 지원 장비 이상",
      "cuts": {},
      "doping": [],
      "bypassTip": ""
    }
  },
  {
    "id": "shinjo_nest",
    "tier": 1,
    "category": "dungeon",
    "priority": "recommended",
    "cycleType": "weekly",
    "cycleLabel": "주 7회",
    "minLevel": 310,
    "name": "[신조전설] 신조의 둥지 (주 7회) & 신조의 성물",
    "npc": "정령의 숲(2) 지하동굴 입구",
    "requires": [
      "jellyppi_guide"
    ],
    "requiredItems": [],
    "rewardItemIds": [],
    "guideUrl": "",
    "patchNote": "4차 각성 핵심 파밍처(주 7회 약 2.52억 + 신조의 기운)이며, 신조의 렐릭 선행인 신조의 성물도 여기서 해금합니다.",
    "conditions": [
      "Lv.310+ · 어려움 기준 명중 1,300~1,350 / 크리 2,400+"
    ],
    "tips": [
      "어려움 난이도(신어)는 주 7회 파티 또는 솔플로 신조의 기운과 시드를 수급합니다."
    ],
    "reward": "주 7회 · 약 2.52억 시드 + 신조의 기운 + 신조의 성물 해금",
    "route": [
      {
        "step": 1,
        "subQuest": "[신조전설] 신조 전설",
        "warp": "원격 수락",
        "location": "산스루 / 정령의 숲(2)",
        "npc": "-",
        "action": "원격 '[신조전설] 신조 전설' → '[신조전설] 신조의 둥지' 순차 수락",
        "items": []
      },
      {
        "step": 2,
        "warp": "지하동굴",
        "location": "정령의 숲(2) 지하동굴",
        "npc": "-",
        "action": "지하동굴 입장 및 신조의 성물 해금",
        "items": [],
        "checkpoint": "신조의 성물 · 렐릭 선행 충족"
      },
      {
        "step": 3,
        "warp": "주 7회",
        "location": "신조의 둥지 (어려움)",
        "npc": "-",
        "action": "주 7회 보스 처치로 신조의 기운 및 시드 수령",
        "items": []
      }
    ],
    "startLocation": "산스루 → 정령의 숲(2) → 지하동굴",
    "startWarp": "원격 [신조전설] 신조 전설 → 신조의 둥지",
    "orderSummary": [
      "[신조전설] 원격 수락",
      "정령의 숲(2) 지하동굴",
      "신조의 성물 해금",
      "둥지 어려움 주 7회"
    ],
    "images": [],
    "source": {
      "label": "신조의 둥지·성물 가이드 (매직위버)",
      "url": ""
    },
    "combatSpec": {
      "hasCombat": true,
      "difficulty": "mid",
      "partyMode": "party_recommended",
      "warning": "어려움 기준 명중 1,300~1,350 / 크리 2,400 이상을 맞추면 쾌적합니다.",
      "minGear": "아퀼루스/어비스급",
      "cuts": {
        "acc": 1300,
        "crit": 2400
      },
      "doping": [
        "명중 도핑"
      ],
      "bypassTip": "스펙 부족 시 일반 난이도 또는 파티 합류"
    }
  },
  {
    "id": "rune_agnes",
    "tier": 1,
    "category": "dungeon",
    "priority": "required",
    "cycleType": "weekly",
    "cycleLabel": "주간 숙제",
    "minLevel": 310,
    "name": "아그네스 웨이브(룬 40) & 테시스 코어",
    "npc": "아그네스 (네냐플 광장) · 리타 (코어 분해)",
    "requires": [
      "jellyppi_guide"
    ],
    "requiredItems": [],
    "rewardItemIds": [],
    "guideUrl": "",
    "patchNote": "2026.12 기준: 룬 Lv.40은 루미나의 회랑(2026.07) 입장 필수 조건이므로 주간 웨이브를 최우선으로 챙기세요.",
    "conditions": [
      "주간 웨이브로 룬 40레벨 달성 (루미나의 회랑 필수 조건)",
      "Alt+C 테시스 코어 강화"
    ],
    "tips": [
      "소환 웨이브는 TP 활용 효율이 매우 좋으니 매주 빠짐없이 클리어해 룬 Lv.40을 먼저 찍으세요.",
      "남는 코어 상자는 리타에게 분해해 주스탯 코어 6부위 강화 재료로 전환합니다."
    ],
    "reward": "룬 Lv.40 달성 & 어비스/이클립스 코어 재료",
    "route": [
      {
        "step": 1,
        "warp": "Shift+M → 네냐플",
        "location": "네냐플 광장",
        "npc": "아그네스",
        "action": "NPC 아그네스에게 주간 소환 웨이브 및 코어 던전 퀘스트 확인",
        "items": []
      },
      {
        "step": 2,
        "warp": "던전 입장",
        "location": "소환 웨이브",
        "npc": "아그네스",
        "action": "주간 소환 웨이브 클리어 (TP 사용 권장, 룬 Lv.40 목표)",
        "items": [
          "TP"
        ],
        "tip": "루미나의 회랑 입장 전까지 최우선으로 레벨을 올리세요."
      },
      {
        "step": 3,
        "warp": "던전 입장",
        "location": "테시스 코어 던전",
        "npc": "아그네스",
        "action": "매일 어비스 코어 던전 입장 및 코어 상자 파밍",
        "items": []
      },
      {
        "step": 4,
        "warp": "Alt+C",
        "location": "테시스 코어 창",
        "npc": "-",
        "action": "획득한 코어로 주스탯 부위 강화 진행",
        "items": []
      }
    ],
    "startLocation": "네냐플 광장 → 소환 웨이브 · 테시스 코어 던전",
    "startWarp": "Shift+M → 네냐플 광장",
    "orderSummary": [
      "네냐플 아그네스 확인",
      "주간 소환 웨이브(룬 Lv.40)",
      "일일 어비스 코어 던전",
      "Alt+C 주스탯 코어 강화"
    ],
    "images": [
      {
        "src": "newbie/nb3_10.webp",
        "caption": "아그네스 웨이브 (주간 7회 · 보스 웨이브 1)"
      },
      {
        "src": "newbie/nb3_11.webp",
        "caption": "룬 스킬북 최신 우선순위 배분"
      }
    ],
    "source": {
      "label": "아그네스 웨이브·룬 Lv.40 가이드 (매직위버)",
      "url": ""
    },
    "combatSpec": {
      "hasCombat": true,
      "difficulty": "mid",
      "partyMode": "solo",
      "warning": "룬 Lv.40 달성은 루미나의 회랑 진입 선행 조건입니다.",
      "minGear": "Lv.310 지원 장비 이상",
      "cuts": {},
      "doping": [],
      "bypassTip": ""
    }
  },
  {
    "id": "thesys_core_unlock",
    "tier": 1,
    "category": "system",
    "priority": "required",
    "cycleType": "once",
    "cycleLabel": "1회성 필수",
    "minLevel": 300,
    "name": "테시스 코어 개방 (이공간 오케스트라)",
    "npc": "아그네스 (네냐플 광장)",
    "requires": [
      "gaiden_4"
    ],
    "requiredItems": [],
    "rewardItemIds": [],
    "guideUrl": "",
    "patchNote": "",
    "conditions": [
      "Lv.300+",
      "[외전 4] 필멸의 땅 완료 (아르카디아/이공간 연계)"
    ],
    "tips": [
      "이공간 오케스트라 진입 후 좌하단 나가기로 바로 나와도 개방이 완료됩니다.",
      "개방 완료 후 Alt+C 테시스 코어 창을 열람해 주스탯 코어 장착·강화를 준비하세요."
    ],
    "reward": "Alt+C 테시스 코어 시스템 개방",
    "route": [
      {
        "step": 1,
        "subQuest": "테시스 코어 개방",
        "warp": "Shift+M → 네냐플",
        "location": "네냐플 광장",
        "npc": "아그네스",
        "action": "네냐플 광장 NPC 아그네스와 대화해 테시스 코어 개방 퀘스트 수락",
        "items": []
      },
      {
        "step": 2,
        "warp": "이공간 오케스트라",
        "location": "이공간 오케스트라",
        "npc": "아그네스",
        "action": "이공간 오케스트라 진입(좌하단 나가기 가능) → Alt+C 테시스 코어 열람 완료",
        "items": [],
        "checkpoint": "Alt+C 테시스 코어 해금"
      }
    ],
    "startLocation": "네냐플 광장",
    "startWarp": "Shift+M → 네냐플",
    "orderSummary": [
      "네냐플 아그네스 대화",
      "이공간 오케스트라 진입",
      "Alt+C 테시스 코어 해금"
    ],
    "images": [],
    "source": {
      "label": "테시스 코어 개방 가이드 (ProjectEli · 매직위버)",
      "url": ""
    },
    "combatSpec": {
      "hasCombat": false,
      "difficulty": "none",
      "partyMode": "solo",
      "warning": "",
      "minGear": "",
      "cuts": {},
      "doping": [],
      "bypassTip": "좌하단 나가기로 즉시 완료 가능"
    }
  },
  {
    "id": "praba_daily",
    "tier": 1,
    "category": "dungeon",
    "priority": "recommended",
    "cycleType": "daily",
    "cycleLabel": "일일 숙제",
    "minLevel": 290,
    "name": "힘의 근원 & 1인 프라바 방어전",
    "npc": "혜루인 · 지나파 군단 장군 · 지나파 군단 전투병",
    "requires": [
      "praba_entry"
    ],
    "requiredItems": [],
    "rewardItemIds": [],
    "guideUrl": "",
    "patchNote": "2026.12 기준: 백사자 훈장으로 '환상초'를 안정적으로 수급할 수 있는 가성비 루틴입니다.",
    "conditions": [
      "백사자 훈장 → 지나파 군단 전투병에게 '환상초' 교환 (칼라그→인퍼널 재료)"
    ],
    "tips": [
      "1인 프라바 방어전은 일일 7회 몰아서도 가능하므로 주간 단위로 시간을 맞춰 정리해도 됩니다.",
      "획득한 백사자 훈장은 지나파 군단 전투병에게 '환상초'로 교환해 장비 진화 비용을 절약하세요."
    ],
    "reward": "백사자 훈장(환상초), 4차 각성 재료, 보급형 연마류",
    "route": [
      {
        "step": 1,
        "warp": "Shift+M → 프라바 전초기지",
        "location": "프라바 전초기지",
        "npc": "혜루인",
        "action": "NPC 혜루인에게 '힘의 근원'(일 1회) 퀘스트 수락 및 완료",
        "items": []
      },
      {
        "step": 2,
        "warp": "프라바 전초기지",
        "location": "프라바 전초기지",
        "npc": "지나파 군단 장군",
        "action": "'1인 프라바 방어전'(주 7회) 입장 및 방어 미션 클리어",
        "items": []
      },
      {
        "step": 3,
        "warp": "전초기지 상점",
        "location": "프라바 전초기지",
        "npc": "지나파 군단 전투병",
        "action": "모은 백사자 훈장으로 '환상초' 및 보급형 연마류 교환",
        "items": [
          "백사자 훈장"
        ]
      },
      {
        "step": 4,
        "warp": "계산기 연동",
        "location": "장비 재료 준비",
        "npc": "-",
        "action": "필요한 환상초 수량은 계산기 → '장비 재료' 탭에서 확인",
        "items": []
      }
    ],
    "startLocation": "프라바 전초기지",
    "startWarp": "Shift+M → 프라바 전초기지",
    "orderSummary": [
      "혜루인 '힘의 근원'(일 1회)",
      "지나파 장군 '1인 방어전'(주 7회)",
      "전투병 백사자 훈장→환상초 교환"
    ],
    "images": [],
    "combatSpec": {
      "hasCombat": true,
      "difficulty": "low",
      "partyMode": "solo",
      "warning": "",
      "minGear": "Lv.290+ 지원 장비",
      "cuts": {},
      "doping": [],
      "bypassTip": ""
    }
  },
  {
    "id": "ability_enhance",
    "tier": 1,
    "category": "system",
    "priority": "required",
    "cycleType": "once",
    "cycleLabel": "1회성 필수",
    "minLevel": 290,
    "name": "[안내] 능력 강화 & 에베스의 훈련 (DEX·AGI)",
    "npc": "에베스 (산스루 퀘스트샵 실러캔스)",
    "requires": [
      "praba_entry",
      "gaiden_3"
    ],
    "requiredItems": [],
    "rewardItemIds": [],
    "guideUrl": "",
    "patchNote": "",
    "conditions": [
      "Lv.290+ 원격 수락",
      "[외전 3] 정령의 신전 · [프라바 전초기지] 진입 완료"
    ],
    "tips": [
      "프라바 전초기지 3시 몬스터는 피격 대미지가 매우 강하므로 반드시 1마리씩 유인해서 처치하세요.",
      "초반에는 주스탯/DEX에 투자하다가 팔색조 언덕 진입 시 DEX·AGI 최대 강화로 전환하세요 (에베스에서 변경 가능)."
    ],
    "reward": "스킬창(K) Special '능력강화' (DEX·AGI·주스탯) 해금",
    "route": [
      {
        "step": 1,
        "subQuest": "[안내] 능력 강화",
        "warp": "원격 수락 → 자동이동",
        "location": "산스루 (퀘스트샵 실러캔스)",
        "npc": "에베스",
        "action": "원격 '[안내] 능력 강화' 퀘스트 수락 → 자동이동으로 산스루 에베스 대화 완료",
        "items": []
      },
      {
        "step": 2,
        "subQuest": "[안내] 에베스의 훈련",
        "warp": "정령의 신전 · 프라바 3시",
        "location": "불의 신전(지옥) · 프라바 전초기지 3시",
        "npc": "에베스",
        "action": "정령의 신전 불의 신전(지옥) 100마리 + 프라바 전초기지 3시 몬스터 10마리 처치(아프므로 1마리씩 처치) → 에베스 완료",
        "items": []
      },
      {
        "step": 3,
        "warp": "스킬창 K → Special",
        "location": "능력강화 UI",
        "npc": "에베스",
        "action": "스킬창 K → Special '능력강화'에서 주스탯/DEX 투자 → 팔색조 언덕 진입 시 DEX·AGI 최대 강화 (에베스에서 변경 가능)",
        "items": [],
        "checkpoint": "Special 능력강화 해금"
      }
    ],
    "startLocation": "산스루 (퀘스트샵 실러캔스)",
    "startWarp": "원격 수락 → 자동이동",
    "orderSummary": [
      "원격 [안내] 능력 강화 → 에베스",
      "불의 신전(지옥) 100 + 프라바 3시 10",
      "K → Special 능력강화(DEX·AGI)"
    ],
    "images": [],
    "source": {
      "label": "V1k5 0→310 고속 육성 가이드 (매직위버)",
      "url": ""
    },
    "combatSpec": {
      "hasCombat": true,
      "difficulty": "mid",
      "partyMode": "solo",
      "warning": "프라바 전초기지 3시 몬스터는 피격이 매우 아프므로 반드시 1마리씩 유인해 처치하세요.",
      "minGear": "Lv.285 젤리삐 지원/아퀼루스급",
      "cuts": {},
      "doping": [
        "회복 포션·긴급 치료제"
      ],
      "bypassTip": "1마리씩 끊어 잡으면 지원 장비로도 안전하게 클리어 가능"
    }
  },
  {
    "id": "catacomb_entry",
    "tier": 0,
    "category": "dungeon",
    "priority": "recommended",
    "cycleType": "once",
    "cycleLabel": "1회성",
    "minLevel": 310,
    "name": "망각의 카타콤 입장 퀘스트",
    "requires": [],
    "requiredItems": [],
    "rewardItemIds": [],
    "guideUrl": "https://tales.nexon.com/News/Update/862",
    "conditions": [
      "Lv.310 이상"
    ],
    "reward": "망각의 카타콤 입장",
    "verification": {
      "entry": "official",
      "sourceUrl": "https://tales.nexon.com/News/Update/862"
    }
  },
  {
    "id": "catacomb",
    "tier": 1,
    "category": "dungeon",
    "priority": "recommended",
    "cycleType": "weekly",
    "cycleLabel": "주간 숙제",
    "minLevel": 310,
    "name": "망각의 카타콤 (2026.10 금관장식 교환 추가)",
    "npc": "망각의 카타콤 입구 포탈 · 훈장 상점 (켈티카 광장)",
    "requires": [
      "catacomb_entry"
    ],
    "requiredItems": [],
    "rewardItemIds": [],
    "guideUrl": "",
    "patchNote": "2026.11.05 패치: 입장 퀘스트 수락 레벨이 310으로 변경되고 선행 퀘스트 조건이 제거되었습니다. 금관장식 교환은 2026.10.29 추가되었습니다.",
    "conditions": [
      "Lv.310부터 수락 가능한 망각의 카타콤 입장 퀘스트 완료",
      "[2026.10.29 패치] 카타콤 훈장으로 아카드 아티팩트 재료 '금관장식' 교환 가능"
    ],
    "tips": [
      "맹독의 주시자 전투에서는 바닥 독장판이 중첩되므로 계속 이동하며 딜링하세요.",
      "아카드 아티팩트를 아직 맞추지 않았다면 매주 훈장으로 '금관장식'을 우선 교환하는 것이 가성비 최고입니다."
    ],
    "reward": "주간 5천만 시드, 연마류, 금관장식 교환 훈장",
    "route": [
      {
        "step": 1,
        "warp": "Shift+M → 켈티카 광장",
        "location": "망각의 카타콤 입구",
        "npc": "망각의 카타콤 입구 포탈",
        "action": "입장 퀘스트 완료 후 망각의 카타콤 입장 (주 5회)",
        "items": []
      },
      {
        "step": 2,
        "warp": "내부 전투",
        "location": "1구역 · 문",
        "npc": "맹독의 주시자",
        "action": "독장판을 회피하며 맹독의 주시자 처치 및 카타콤 문 파괴",
        "items": [
          "만능약"
        ],
        "tip": "독 중첩이 쌓이면 지속 피해가 크니 바닥을 보고 이동하세요."
      },
      {
        "step": 3,
        "warp": "내부 전투",
        "location": "심부 보스 구역",
        "npc": "석상 · 헤카테 · 모로스",
        "action": "석상 기믹 처리 후 헤카테 → 모로스 순차 처치",
        "items": []
      },
      {
        "step": 4,
        "warp": "보상 교환",
        "location": "켈티카 광장",
        "npc": "카타콤 훈장 상점",
        "action": "주간 시드·연마류 수령 및 훈장으로 '금관장식' 교환 (2026.10 패치)",
        "items": []
      }
    ],
    "startLocation": "켈티카 광장 → 망각의 카타콤",
    "startWarp": "Shift+M → 켈티카 광장",
    "orderSummary": [
      "Lv.310 · 카타콤 입장 퀘스트 완료 확인",
      "켈티카 광장 카타콤 입장(주5)",
      "맹독의 주시자·헤카테·모로스",
      "훈장으로 금관장식 교환"
    ],
    "images": [],
    "combatSpec": {
      "hasCombat": true,
      "difficulty": "mid",
      "partyMode": "solo",
      "warning": "계승자의 토템(MR+200)을 켜고 독 장판(이속 저하)을 회피하세요.",
      "minGear": "Lv.300+ 기본 장비",
      "cuts": {
        "acc": 1050,
        "crit": 1800
      },
      "doping": [
        "계승자의 토템"
      ],
      "bypassTip": ""
    },
    "verification": {
      "entry": "official",
      "combat": "community",
      "sourceUrl": "https://tales.nexon.com/News/Update/862"
    }
  },
  {
    "id": "abandon_road",
    "tier": 1,
    "category": "dungeon",
    "priority": "recommended",
    "cycleType": "weekly",
    "cycleLabel": "마을별 주 10회",
    "minLevel": 310,
    "name": "어밴던로드 (4단계 해금 · 마정석 파밍)",
    "npc": "아크레아 (켈티카 왕성가)",
    "requires": [
      "jellyppi_guide"
    ],
    "requiredItems": [],
    "rewardItemIds": [],
    "guideUrl": "",
    "patchNote": "3지역×10회(총 30회) 주간 파밍으로 마정석 → 금화(50만/개)를 수급합니다. 11회 이상은 효율이 급감하므로 비추천합니다.",
    "conditions": [
      "Lv.310+ · 켈티카 왕성가 NPC 아크레아 4단계 해금"
    ],
    "tips": [
      "5단계 명중 1,050 / 6단계 명중 1,600~1,650+입니다.",
      "필멸의 땅 · 카디프 · 오를란느 3지역 각 10회(총 30회) 컷을 지키세요 (11회차+ 입장료 급등 주의).",
      "난이도 상승 보스 탐색 시 '하이퍼 비전'을 활용하면 진행이 빠릅니다."
    ],
    "reward": "마을별 주 10회 (총 30회) · 마정석 → 금화(50만/개)",
    "route": [
      {
        "step": 1,
        "subQuest": "[어밴던로드] 켈티카 왕성가로",
        "warp": "원격 / Alt+V → 켈티카 왕성가",
        "location": "켈티카 왕성가",
        "npc": "아크레아",
        "action": "원격/Alt+V '[어밴던로드] 켈티카 왕성가로' 완료 후 NPC 아크레아에게 진행",
        "items": []
      },
      {
        "step": 2,
        "warp": "주 10회×3",
        "location": "필멸의 땅 · 카디프 · 오를란느",
        "npc": "지역 보스",
        "action": "필멸의 땅 · 카디프 · 오를란느 3지역 난이도 4단계 상승 (보스 처치, '하이퍼 비전' 활용 팁 · 지역별 주 10회 권장)",
        "items": []
      }
    ],
    "startLocation": "켈티카 왕성가 → 어밴던로드 (3지역)",
    "startWarp": "켈티카 왕성가 NPC 아크레아",
    "orderSummary": [
      "켈티카 왕성가 아크레아",
      "4단계 해금",
      "3지역×10회 마정석",
      "금화(50만/개) 교환"
    ],
    "images": [],
    "source": {
      "label": "어밴던로드 마정석 파밍 가이드 (매직위버)",
      "url": ""
    },
    "combatSpec": {
      "hasCombat": true,
      "difficulty": "mid",
      "partyMode": "solo",
      "warning": "5단계 명중 1,050, 6단계는 명중 1,600~1,650을 요구합니다.",
      "minGear": "아퀼루스급 (6단계는 이클립스급 권장)",
      "cuts": {
        "acc": 1050
      },
      "doping": [],
      "bypassTip": "6단계는 명중 1,600~1,650 부족 시 4~5단계만 진행"
    }
  },
  {
    "id": "crown_weekly",
    "tier": 1,
    "category": "system",
    "priority": "recommended",
    "cycleType": "weekly",
    "cycleLabel": "주간 5만점",
    "minLevel": 310,
    "name": "크라운 주간 5만점 (내실 마감)",
    "npc": "크라운 UI (Alt+W)",
    "requires": [
      "jellyppi_guide"
    ],
    "requiredItems": [],
    "rewardItemIds": [],
    "guideUrl": "",
    "patchNote": "매주 콘텐츠 3만 / 아이템 1만 / 경험치 1만 총 5만점을 채우는 내실 숙제입니다. 아페 어려움(+3,500) · 최후의 결전(+4,000)은 별도 한도로 추가 획득 가능합니다.",
    "conditions": [
      "Lv.310+ · 일요일 23:31~23:59 집계 시간 점수 미누적 주의"
    ],
    "tips": [
      "일요일 밤 23:31~23:59 집계 시간에는 크라운 점수가 누적되지 않으므로 반드시 23:30 전에 마감하세요!"
    ],
    "reward": "주간 명성 5만점 (콘텐츠 3만 / 아이템 1만 / 경험치 1만) + 별도 한도",
    "route": [
      {
        "step": 1,
        "warp": "Alt+W",
        "location": "크라운 UI",
        "npc": "-",
        "action": "주간 명성 목표 확인: 콘텐츠 3만 · 아이템 1만 · 경험치 1만",
        "items": []
      },
      {
        "step": 2,
        "warp": "주간 마감",
        "location": "각 콘텐츠",
        "npc": "-",
        "action": "일요일 23:30 이전까지 5만점 달성 (아페 어려움 +3,500 · 최후의 결전 +4,000 별도)",
        "items": [],
        "checkpoint": "주간 크라운 보상 확보"
      }
    ],
    "startLocation": "크라운 메뉴 (Alt+W)",
    "startWarp": "단축키 Alt+W",
    "orderSummary": [
      "Alt+W 목표 확인",
      "콘텐츠3만·아이템1만·경험치1만",
      "일요일 23:30 전 마감"
    ],
    "images": [],
    "source": {
      "label": "크라운 주간 명성 가이드 (테일즈DB)",
      "url": ""
    },
    "combatSpec": {
      "hasCombat": false,
      "difficulty": "none",
      "partyMode": "solo",
      "warning": "일요일 23:31~23:59 집계 시간에는 점수가 누적되지 않습니다.",
      "minGear": "",
      "cuts": {},
      "doping": [],
      "bypassTip": ""
    }
  },
  {
    "id": "awakening_4",
    "tier": 2,
    "category": "limit",
    "priority": "required",
    "cycleType": "once",
    "cycleLabel": "1회성 (4차 각성)",
    "minLevel": 290,
    "name": "4차 각성 (혜루인)",
    "npc": "혜루인 (프라바 전초기지)",
    "requires": [
      "awakening_3",
      "praba_entry"
    ],
    "requiredItems": [
      {
        "name": "융합된 기운",
        "qty": 1
      },
      {
        "name": "변질된 겨울의 핵",
        "qty": 3
      },
      {
        "name": "차가운 열기의 돌",
        "qty": 5
      }
    ],
    "rewardItemIds": [],
    "guideUrl": "",
    "patchNote": "2026.12 기준: 3차 각성·2차 극한 완료 후 핵심 재료 3종 납품으로 깔끔하게 완료됩니다.",
    "conditions": [
      "융합된 기운 1 / 변질된 겨울의 핵 3 / 차가운 열기의 돌 5"
    ],
    "tips": [
      "Lv.310 가이드 미션 4차 각성 상자에서 '차가운 열기의 돌 2개 + 변질된 겨울의 핵 1개'를 기본 지원합니다!",
      "나머지 재료(융합된 기운 1 · 겨울의 핵 2 · 열기의 돌 3)만 프라바/머루보스/카타콤 지옥·거래소로 충당하세요.",
      "2차 극한(아크론 요새)은 필수 선행은 아니나 5차 각성을 위해 병행 진행을 권장합니다."
    ],
    "reward": "대미지 한계치·체력 상승 & 5차 각성 선행 조건",
    "route": [
      {
        "step": 1,
        "warp": "선행 확인",
        "location": "캐릭터 상태 창",
        "npc": "-",
        "action": "3차 각성 및 2차 극한 완료 여부 확인",
        "items": []
      },
      {
        "step": 2,
        "warp": "거래소 / 파밍",
        "location": "아이템 거래소 · 프라바",
        "npc": "-",
        "action": "융합된 기운 1, 변질된 겨울의 핵 3, 차가운 열기의 돌 5 확보",
        "items": [
          "융합된 기운 1",
          "변질된 겨울의 핵 3",
          "차가운 열기의 돌 5"
        ],
        "tip": "5차 각성용 융합된 기운 3개까지 미리 시세를 비교해 두면 좋습니다."
      },
      {
        "step": 3,
        "warp": "Shift+M → 프라바 전초기지",
        "location": "프라바 전초기지",
        "npc": "혜루인",
        "action": "NPC 혜루인에게 4차 각성 퀘스트 수락 (산스루 신전 연계 포함 시 지시 이동)",
        "items": []
      },
      {
        "step": 4,
        "warp": "재료 납품",
        "location": "프라바 전초기지",
        "npc": "혜루인",
        "action": "재료 납품 후 4차 각성 완료 및 5차 각성 진입 자격 확보",
        "items": []
      }
    ],
    "startLocation": "프라바 전초기지",
    "startWarp": "Shift+M → 프라바 전초기지",
    "orderSummary": [
      "3차 각성·2차 극한 확인",
      "핵심 재료 3종 준비",
      "프라바 혜루인 수락",
      "재료 납품·4차 각성 완료"
    ],
    "images": [
      {
        "src": "newbie/nb3_23.webp",
        "caption": "프라바 전초기지 헤루인 4차 각성"
      },
      {
        "src": "newbie/nb3_24.webp",
        "caption": "310 가이드 4차 각성 재료 상자"
      }
    ],
    "source": {
      "label": "4차 각성 공략 (매직위버)",
      "url": ""
    },
    "combatSpec": {
      "hasCombat": true,
      "difficulty": "mid",
      "partyMode": "solo",
      "warning": "",
      "minGear": "Lv.290+ 지원 장비 · 3차 각성 완료",
      "cuts": {},
      "doping": [],
      "bypassTip": ""
    }
  },
  {
    "id": "abyss_treasure",
    "tier": 2,
    "category": "dungeon",
    "priority": "recommended",
    "cycleType": "daily",
    "cycleLabel": "일일 숙제",
    "minLevel": 310,
    "name": "어비스 보스 & 심연의 보물창고",
    "npc": "리라 (아르카디아) · 어비스 입구 (아크론 요새)",
    "requires": [
      "extreme_2"
    ],
    "requiredItems": [],
    "rewardItemIds": [
      "abyss_helm",
      "abyss_wing"
    ],
    "guideUrl": "",
    "patchNote": "2026.12 기준: 어비스 심층Ⅰ~Ⅲ(그룹 한도 7억 3,500만)과 보물창고는 초반 안정적 시드 수입원입니다.",
    "conditions": [
      "심연의 보물창고(일 2,000~2,500만 시드)",
      "어비스 어려움 6인 팀플(주 21회, 2사도 딜 반사 주의)",
      "2차 극한 '[아크론 요새] 지하 던전 진입' 완료 필수"
    ],
    "tips": [
      "어비스 어려움 2사도 구간은 딜 반사 패턴이 있으므로 이펙트 확인 시 공격을 멈추세요.",
      "심층Ⅰ~Ⅲ 코어 마스터까지 묶어서 돌면 주간 시드·코어 재료를 동시에 채울 수 있습니다."
    ],
    "reward": "시드, 엘소, 어비스 파밍 재료",
    "route": [
      {
        "step": 1,
        "warp": "Shift+M → 아르카디아",
        "location": "아르카디아 리라",
        "npc": "리라",
        "action": "매일 '심연의 보물창고' 솔로 입장 (일 2,000~2,500만 시드)",
        "items": []
      },
      {
        "step": 2,
        "warp": "팀 게시판(T)",
        "location": "아크론 요새",
        "npc": "어비스 입구",
        "action": "어비스 어려움 6인 파티 매칭 (주 21회)",
        "items": []
      },
      {
        "step": 3,
        "warp": "보스전 주의",
        "location": "어비스 심층Ⅰ~Ⅲ",
        "npc": "보스 / 2사도",
        "action": "2사도 딜 반사 패턴 확인 후 안전하게 처치",
        "items": [
          "만능약",
          "물약"
        ],
        "tip": "반사 타이밍에 범위기를 계속 쓰면 즉사할 수 있으니 즉시 중단하세요."
      },
      {
        "step": 4,
        "warp": "정산",
        "location": "주간 시드·재료",
        "npc": "-",
        "action": "획득한 심연의 핵·어비스 재료로 장비 진화 및 코어 강화",
        "items": []
      }
    ],
    "startLocation": "아르카디아 (보물창고) · 아크론 요새 (어비스 심층Ⅰ~Ⅲ)",
    "startWarp": "Shift+M → 아르카디아 / 팀 게시판(T) → 어비스",
    "orderSummary": [
      "아르카디아 리라 보물창고(일1)",
      "팀 게시판(T) 어비스 6인(주21)",
      "2사도 딜 반사 주의·클리어",
      "어비스 재료·코어 정산"
    ],
    "images": [],
    "combatSpec": {
      "hasCombat": true,
      "difficulty": "mid",
      "partyMode": "party_recommended",
      "warning": "심층(지옥) 명중 1,350~1,400+를 확보하면 안정적입니다.",
      "minGear": "아퀼루스~어비스급",
      "cuts": {
        "acc": 1350,
        "crit": 2400
      },
      "doping": [],
      "bypassTip": ""
    }
  },
  {
    "id": "excavation",
    "tier": 2,
    "category": "dungeon",
    "priority": "recommended",
    "cycleType": "daily",
    "cycleLabel": "일일/주간 숙제",
    "minLevel": 310,
    "name": "발굴지 일일/주간 퀘스트 (커프 0~140)",
    "npc": "발굴지 중앙 비석 (아르카디아 중심부 2시 포탈)",
    "requires": [
      "excavation_entry"
    ],
    "requiredItems": [],
    "rewardItemIds": [],
    "guideUrl": "",
    "patchNote": "2026.12 기준: 발굴지 비석 버프(주스탯·명중·크리 +140)는 상위 보스 명중 컷 달성의 핵심입니다.",
    "conditions": [
      "중앙 비석 주스탯+명중+크리 140 강화",
      "광물은 퇴장 시 소멸하므로 내부에서 적중검 조합 필수"
    ],
    "tips": [
      "발굴지 광물은 밖으로 나가면 자동 소멸합니다! 반드시 퇴장하기 전에 발굴지 내부에서 적중검 조합을 마친 뒤 나오세요.",
      "명중 계산기(#1)의 '발굴지 비석' 체크로 버프 적용 후 명중·크리를 바로 확인할 수 있습니다.",
      "[2026.10.29 패치] 발굴지 손목 확장 어빌리티 조합 비용이 시드에서 귀속 재화 ELSO로 전환되었습니다."
    ],
    "reward": "커프(Cuff) 강화 재료 & 피해저항 +6% 적중검",
    "route": [
      {
        "step": 1,
        "warp": "Shift+M → 아르카디아",
        "location": "아르카디아 중심부 2시 포탈",
        "npc": "발굴지 입구",
        "action": "발굴지 입장 및 일일·주간 퀘스트 확인",
        "items": []
      },
      {
        "step": 2,
        "warp": "내부 이동",
        "location": "발굴지 중앙 비석",
        "npc": "중앙 비석",
        "action": "주스탯·명중·크리 +140 강화 버프 상태 점검",
        "items": []
      },
      {
        "step": 3,
        "warp": "내부 순회",
        "location": "미니게임 · 포탈 · 이공간",
        "npc": "기믹 오브젝트",
        "action": "미니게임 5 + 포탈 8 + 열쇠 4 + 이공간 순차 클리어",
        "items": []
      },
      {
        "step": 4,
        "warp": "퇴장 전 조합",
        "location": "발굴지 내부",
        "npc": "조합 창",
        "action": "수집한 광물로 적중검·커프 재료 즉시 조합 후 퇴장",
        "items": [
          "발굴지 광물"
        ],
        "tip": "광물은 퇴장 시 즉시 소멸하므로 나가기 전 인벤을 꼭 확인하세요!"
      }
    ],
    "startLocation": "아르카디아 중심부 2시 포탈 → 발굴지 내부",
    "startWarp": "Shift+M → 아르카디아 중심부 (2시 포탈)",
    "orderSummary": [
      "아르카디아 2시 포탈 입장",
      "중앙 비석(+140) 버프 확인",
      "미니게임5·포탈8·열쇠4·이공간",
      "퇴장 전 내부에서 적중검 조합"
    ],
    "images": [
      {
        "src": "newbie/nb3_83.webp",
        "caption": "발굴지 주간 7회 입장"
      },
      {
        "src": "newbie/nb3_84.webp",
        "caption": "라이도 심볼릭 커프 주스탯·명중·크리 140"
      },
      {
        "src": "newbie/nb3_85.webp",
        "caption": "신광물의 적중검 & 중딜 감소 3% 영롱한 보석"
      }
    ],
    "source": {
      "label": "발굴지·라이도 심볼릭 커프 공략 (매직위버)",
      "url": ""
    },
    "combatSpec": {
      "hasCombat": true,
      "difficulty": "mid",
      "partyMode": "solo",
      "warning": "",
      "minGear": "Lv.310 아퀼루스급 · 라이도 심볼릭 커프 장착",
      "cuts": {},
      "doping": [],
      "bypassTip": ""
    }
  },
  {
    "id": "lost_island_p1",
    "tier": 2,
    "category": "story",
    "priority": "required",
    "cycleType": "once",
    "cycleLabel": "1회성 (필수)",
    "minLevel": 310,
    "name": "[상실의 섬 Part.1] 적진으로! (선봉대장 로카고스 · 상실의 조각)",
    "npc": "데스포이나 · 헥토르 (달의 섬 · 네냐플 · 기억의 숲)",
    "requires": [
      "ep3_ch2"
    ],
    "requiredItems": [],
    "rewardItemIds": [],
    "guideUrl": "",
    "patchNote": "기존 EP3 Ch.2 중복 단계(로울라·제로)를 분리한 Part.1입니다. 선봉대장 로카고스 처치 후 '상실의 조각'을 얻으면 에타 개방과 오방헬 직행이 가능해집니다.",
    "conditions": [
      "Lv.310+ · EP3 Ch.2 완료",
      "네냐플 상점 겸 NPC는 우클릭으로 대화"
    ],
    "tips": [
      "네냐플의 여러 NPC(지스킬·에포닌·쟝 뷔앙·노엘라 등)는 일반 클릭이 아니라 우클릭으로 대화해야 인식됩니다."
    ],
    "reward": "상실의 조각 1개 (에타 개방 재료) · Part.2 진입 자격",
    "route": [
      {
        "step": 1,
        "subQuest": "[상실의 섬] 네냐플 회동",
        "warp": "달의 섬 공화국",
        "location": "달의 섬 공화국",
        "npc": "데스포이나 · 이솔렛",
        "action": "'[상실의 섬] 네냐플 회동' 수락 후 데스포이나·이솔렛 조우",
        "items": []
      },
      {
        "step": 2,
        "warp": "우클릭 대화",
        "location": "네냐플",
        "npc": "지스킬 · 에포닌 · 쟝 뷔앙 · 노엘라 · 에밀 · 데리케",
        "action": "네냐플 각 NPC 우클릭 대화 진행",
        "items": []
      },
      {
        "step": 3,
        "warp": "SOLO 전투존",
        "location": "달의 섬 · 기억의 숲",
        "npc": "-",
        "action": "SOLO 전투존 돌파 및 기억의 숲 전초기지 진입",
        "items": []
      },
      {
        "step": 4,
        "subQuest": "[상실의 섬] 적진으로!",
        "warp": "보스전",
        "location": "기억의 숲 → 상실의 숲",
        "npc": "선봉대장 로카고스",
        "action": "보스 '선봉대장 로카고스' 처치 후 '상실의 조각' 획득",
        "items": [],
        "checkpoint": "상실의 조각 획득 · 에타 개방 & 오방헬 직행 가능"
      }
    ],
    "startLocation": "달의 섬 공화국 → 네냐플 → 기억의 숲",
    "startWarp": "원격 수락 → [상실의 섬] 네냐플 회동",
    "orderSummary": [
      "네냐플 회동 수락",
      "네냐플 NPC 우클릭 대화",
      "SOLO 전투존 돌파",
      "선봉대장 로카고스 처치",
      "상실의 조각 획득"
    ],
    "images": [],
    "source": {
      "label": "상실의 섬·에타 개방 가이드 (매직위버)",
      "url": ""
    },
    "combatSpec": {
      "hasCombat": true,
      "difficulty": "mid",
      "partyMode": "solo",
      "warning": "SOLO 전투존은 기본 버프와 물약을 챙기면 무난하게 돌파할 수 있습니다.",
      "minGear": "아퀼루스/어비스급 + 기본 도핑",
      "cuts": {},
      "doping": [
        "기본 버프·물약"
      ],
      "bypassTip": ""
    }
  },
  {
    "id": "mercurial",
    "tier": 2,
    "category": "dungeon",
    "priority": "recommended",
    "cycleType": "daily",
    "cycleLabel": "일일 숙제",
    "minLevel": 300,
    "name": "머큐리얼 케이브 · 이터널 케이브 · 프시키의 허상",
    "npc": "제사장 (사과의 섬)",
    "requires": [
      "ep4_ch1"
    ],
    "requiredItems": [],
    "rewardItemIds": [
      "psyche_defensio"
    ],
    "guideUrl": "",
    "patchNote": "2026.12 기준: 머큐리얼 코어 마스터는 주간 시드 한도(그룹 6억)와 비스무트(시트린)의 핵심 수급처입니다.",
    "conditions": [
      "에피소드 4 챕터 1(사과의 섬) 완료 필수",
      "머큐리얼 보스+루미너스(주 5.35억 시드, 시트린용 비스무트 훈장)",
      "이터널 케이브(프시키 파편), 허상(일 2시간 뉴비 엘소 파밍)"
    ],
    "tips": [
      "머큐리얼 코어 마스터 5종은 주간 한도 6억이 적용되므로 주간 시드 한도 탭에서 효율을 체크하세요.",
      "초반 엘소(ELSO)가 부족하다면 프시키의 허상 일일 2시간 사냥을 꾸준히 돌리는 것이 가장 안정적입니다."
    ],
    "reward": "시드, 시트린, 프시키의 파편, 엘소(ELSO)",
    "route": [
      {
        "step": 1,
        "warp": "Ctrl+T",
        "location": "사과의 섬",
        "npc": "제사장",
        "action": "사과의 섬 이동 및 일일/주간 입장 횟수 확인",
        "items": []
      },
      {
        "step": 2,
        "warp": "던전 입장",
        "location": "머큐리얼 케이브",
        "npc": "보스 5종 + 루미너스",
        "action": "머큐리얼 보스 5종(샐리온·샐레아나·실라이론·실반·루미너스) 클리어",
        "items": []
      },
      {
        "step": 3,
        "warp": "던전 입장",
        "location": "이터널 케이브",
        "npc": "던전 내부",
        "action": "프시키의 파편(파괴·강화·수호) 및 아티팩트 재료 수급",
        "items": []
      },
      {
        "step": 4,
        "warp": "던전 입장",
        "location": "프시키의 허상",
        "npc": "사냥터",
        "action": "일일 최대 2시간 ELSO 파밍 (경험치/레어 버프 선택 적용)",
        "items": []
      }
    ],
    "startLocation": "사과의 섬 → 머큐리얼·이터널 케이브·프시키의 허상",
    "startWarp": "Ctrl+T → 사과의 섬 (EP4 Ch.1 선행)",
    "orderSummary": [
      "Ctrl+T 사과의 섬 제사장",
      "머큐리얼 5보스+루미너스",
      "이터널 케이브(파편)",
      "프시키의 허상(일 2h ELSO)"
    ],
    "images": [],
    "combatSpec": {
      "hasCombat": true,
      "difficulty": "mid",
      "partyMode": "party_recommended",
      "warning": "",
      "minGear": "아퀼루스급 이상",
      "cuts": {
        "acc": 1000,
        "crit": 1800
      },
      "doping": [],
      "bypassTip": ""
    }
  },
  {
    "id": "alecto",
    "tier": 2,
    "category": "dungeon",
    "priority": "recommended",
    "cycleType": "daily",
    "cycleLabel": "일일 숙제",
    "minLevel": 310,
    "name": "분노의 알렉토 (페어리 피타 파밍)",
    "npc": "제리 · 번뜩이는 분노 포탈 (루비코나 팔색조 언덕)",
    "requires": [
      "gaiden_6"
    ],
    "requiredItems": [],
    "rewardItemIds": [
      "fairy_pita_weapon"
    ],
    "guideUrl": "https://cafe.daum.net/MagicWeaver/V1k5/1106",
    "patchNote": "2026.12 기준: 뉴비·복귀 유저가 페어리 피타 무기와 +12 주문서를 확보하는 가성비 일일 보스입니다.",
    "conditions": [
      "에베스 능력강화 DEX+AGI 변경 권장"
    ],
    "tips": [
      "진입 전 에베스 능력강화를 DEX+AGI로 바꿔두면 명중·크리 컷을 훨씬 쉽게 넘깁니다.",
      "보상 교환은 팔색조 언덕의 NPC 제리에게 '하모닉 틴트'로 진행하세요."
    ],
    "reward": "하모닉 틴트(피타 무기 강화), 1회용 +12 인챈트 주문서",
    "route": [
      {
        "step": 1,
        "warp": "사전 점검",
        "location": "에베스 능력강화",
        "npc": "-",
        "action": "명중·크리 안정화를 위해 DEX+AGI 옵션으로 변경 권장",
        "items": []
      },
      {
        "step": 2,
        "warp": "Ctrl+T",
        "location": "루비코나 → 팔색조 언덕",
        "npc": "번뜩이는 분노",
        "action": "'번뜩이는 분노' 포탈 입장 후 미니게임/잡몹 5회 클리어",
        "items": []
      },
      {
        "step": 3,
        "warp": "보스전",
        "location": "알렉토 방",
        "npc": "분노의 알렉토",
        "action": "보스 패턴 회피 후 처치",
        "items": [
          "기본 전투 도핑"
        ]
      },
      {
        "step": 4,
        "warp": "보상 교환",
        "location": "팔색조 언덕",
        "npc": "제리",
        "action": "하모닉 틴트(피타 무기 강화) 및 1회용 +12 주문서 교환",
        "items": []
      }
    ],
    "startLocation": "루비코나 팔색조 언덕",
    "startWarp": "Ctrl+T → 팔색조 언덕 (외전 6 Part.1 선행)",
    "orderSummary": [
      "에베스 DEX+AGI 변경",
      "번뜩이는 분노 5회 클리어",
      "보스 분노의 알렉토 처치",
      "제리에게 틴트·+12 주문서 교환"
    ],
    "images": [],
    "guideLabel": "부가 옵션 및 무기 세팅 참고 (매직위버)",
    "source": {
      "label": "분노의 알렉토 공략 (매직위버)",
      "url": "https://cafe.daum.net/MagicWeaver/V1k5/1106"
    },
    "combatSpec": {
      "hasCombat": true,
      "difficulty": "mid",
      "partyMode": "party_recommended",
      "warning": "",
      "minGear": "아퀼루스급 이상",
      "cuts": {
        "acc": 1000,
        "crit": 1800
      },
      "doping": [],
      "bypassTip": ""
    }
  },
  {
    "id": "ep3_ch3",
    "tier": 2,
    "category": "story",
    "priority": "optional",
    "cycleType": "once",
    "cycleLabel": "1회성 (선택)",
    "minLevel": 200,
    "name": "에피소드 3 챕터 3 (주홍색 단서)",
    "npc": "데리케 레오멘티스 · 티볼트 · 노엘라 · 카렌 · 유페미아",
    "requires": [
      "ep3_ch2"
    ],
    "requiredItems": [
      {
        "name": "카니발 꽃잎",
        "qty": 10
      },
      {
        "name": "덩굴줄기",
        "qty": 10
      },
      {
        "name": "뱀 비늘조각",
        "qty": 10
      },
      {
        "name": "스태미너 포션(소)",
        "qty": 10
      }
    ],
    "rewardItemIds": [],
    "guideUrl": "https://m.blog.naver.com/PostView.naver?blogId=little_wish&logNo=221025451438",
    "patchNote": "2026.12 기준: 선택 챕터이나 스토리 완료 시 성장의 증거 III와 동아리 연계를 제공합니다.",
    "conditions": [
      "Lv.200 이상 / 에피소드 3 챕터 2 연계 스토리",
      "동아리 퀘스트 구간은 캐릭터별로 재료와 동선이 다름"
    ],
    "tips": [
      "감자 빌라 방탈출 퍼즐(시계·서랍 수식)은 메모장/계산기를 옆에 켜두고 진행하면 빠릅니다.",
      "이끼 빌라 거울은 하이드 포션 사용 상태로 진입해야 하며, 결계 파괴 시 Tab 키로 타깃을 잡으면 편합니다."
    ],
    "reward": "스토리 진행 및 [챕터] 성장의 증거 III 획득",
    "route": [
      {
        "step": 1,
        "warp": "원격 퀘스트",
        "location": "네냐플 → 노래하는 숲 → 포도원",
        "npc": "데리케 레오멘티스",
        "action": "노래하는 숲 몬스터 3종에 퇴치제 각 5회 사용 후 포도원 입장",
        "items": []
      },
      {
        "step": 2,
        "warp": "네냐플 학원",
        "location": "동아리방 → 캐릭터별 지역 → 교실 → 포도원",
        "npc": "티볼트 / 동아리 NPC",
        "action": "캐릭터별 동아리 퀘스트 진행 후 교실·포도원 복귀",
        "items": [
          "캐릭터별 동아리 재료"
        ],
        "tip": "캐릭터 그룹별 동아리 재료: ① 막시민·이스핀(갈색 날개 10 / 파노자레2) ② 루시안·티치엘·클로에(금빛 꼬리털 5·회색 깃털 10 / 파노자레1·2 + 백랍 키트 1 / 켈티카 잡화점) ③ 나야·이자크(마른 장작 5 / 파노자레1 + 정령초 10 / 파노자레2) ④ 보리스·아나이스(딸기/키위 주스·우유·코코아 중 1 / 캐모마일 카페 유페미아) ⑤ 조슈아·란지에·벤야(딸기 주스 약 10,000 / 켈티카 무기상 벨르마흐 호감도) ⑥ 시벨린·밀라·이솔렛(와일드 베리 10·와일드 허브 10 / 파노자레1)"
      },
      {
        "step": 3,
        "warp": "네냐플 북쪽 기숙사",
        "location": "토끼집 빌라 → 켈티카 서민가 → 감자·이끼 빌라",
        "npc": "닭 / 노엘라",
        "action": "켈티카 서민가 닭 클릭(황금색 달걀 3개) → 기숙사 3곳 순회 조사",
        "items": [
          "황금색 달걀 3개"
        ]
      },
      {
        "step": 4,
        "warp": "감자 빌라 내부",
        "location": "거실 · 9시/1시/2시/4시 방",
        "npc": "방탈출 퍼즐",
        "action": "책장 암호 → 시계 초침 퍼즐 → 서랍 수식 암호 → 바닥 목탄 4회 → 거울 닦기 → 오뚜기 선택",
        "items": [
          "계산기/메모 권장"
        ],
        "tip": "수식 암호가 헷갈리면 서랍 메모를 그대로 대입해 계산하세요."
      },
      {
        "step": 5,
        "warp": "마법의 늪(2) → 마법의 숲",
        "location": "마법의 늪(2) → 마법의 숲 → 도토리 빌라 → 광장",
        "npc": "카렌 → 메르텐 → 골드만",
        "action": "포션 재료 파밍 후 항아리 투입 → 광장 3인 탐문(골드만은 Shift/우클릭)",
        "items": [
          "카니발 꽃잎 10",
          "덩굴줄기 10",
          "뱀 비늘조각 10",
          "스태미너 포션(소) 10"
        ]
      },
      {
        "step": 6,
        "warp": "켈티카 서민가",
        "location": "캐모마일 카페 → 이끼 빌라 → 네냐플 광장",
        "npc": "유페미아",
        "action": "파이 굽기(1등급 파이 2개) → 이끼 빌라 → 하이드 포션 사용 후 거울 진입",
        "items": [],
        "tip": "하이드 포션이 풀리기 전에 거울을 클릭해야 비밀 아지트로 이동됩니다."
      },
      {
        "step": 7,
        "warp": "이끼 빌라 거울",
        "location": "비밀 아지트",
        "npc": "변이된 괴생명체",
        "action": "옛 기억 3회 확인 + 필수 몹 처치 → 결계 파괴(Tab) → 괴생명체 처치",
        "items": []
      },
      {
        "step": 8,
        "warp": "네냐플 학원",
        "location": "네냐플 → 이끼 빌라 → 데리케 → 도토리 빌라",
        "npc": "데리케 레오멘티스",
        "action": "최종 보고 후 챕터 클리어",
        "items": []
      }
    ],
    "startLocation": "네냐플 → 노래하는 숲 → 포도원 → 켈티카 서민가 → 감자·이끼 빌라",
    "startWarp": "원격 퀘스트(Lv.200+) / Shift+M → 네냐플",
    "orderSummary": [
      "노래하는 숲 퇴치제",
      "동아리·기숙사 순회",
      "감자 빌라 방탈출 퍼즐",
      "늪/숲 재료·파이 굽기",
      "이끼 빌라 거울·보스 처치"
    ],
    "images": [],
    "guideLabel": "에피소드 3 챕터 3 상세 공략 (네이버 블로그)",
    "source": {
      "label": "EP3 Ch.3 주홍색 단서 공략 (네이버 블로그)",
      "url": "https://m.blog.naver.com/PostView.naver?blogId=little_wish&logNo=221025451438"
    },
    "combatSpec": {
      "hasCombat": true,
      "difficulty": "low",
      "partyMode": "solo",
      "warning": "이끼 빌라 거울은 하이드 포션 사용 상태로 진입하고, 결계 파괴 시 Tab 키로 타깃을 잡으세요.",
      "minGear": "Lv.200+ 기본 장비",
      "cuts": {},
      "doping": [
        "하이드 포션"
      ],
      "bypassTip": ""
    }
  },
  {
    "id": "awakening_5",
    "tier": 3,
    "category": "limit",
    "priority": "required",
    "cycleType": "once",
    "cycleLabel": "1회성 (5차 각성)",
    "minLevel": 310,
    "name": "5차 각성 (2026.09 리라 대화 조합 개편)",
    "npc": "리라 (아크론 요새 앞)",
    "requires": [
      "awakening_4",
      "extreme_2"
    ],
    "requiredItems": [
      {
        "name": "신비한 색의 아크론 염료",
        "qty": 5
      },
      {
        "name": "아크론 수호자의 비약",
        "qty": 10
      },
      {
        "name": "진귀한 향의 아크론 향유",
        "qty": 5
      },
      {
        "name": "수호자의 영혼석",
        "qty": 3
      },
      {
        "name": "융합된 기운",
        "qty": 3
      },
      {
        "name": "위대한 수호자의 증표 (심층 I~VI 각 3 조합)",
        "qty": 1
      }
    ],
    "rewardItemIds": [],
    "guideUrl": "https://m.blog.naver.com/PostView.naver?blogId=little_wish&logNo=221024439142",
    "patchNote": "2026.09 개편: 아티팩트/상실의 조각/에타 개방과 분리된 순수 3연퀘(리라 [7번] 간편 조합)입니다.",
    "conditions": [
      "4차 각성 완료",
      "2차 극한([아크론 요새] 랑켄의 편지) 완료"
    ],
    "tips": [
      "3번 퀘스트에서는 수동 조합 실패 걱정을 하지 말고 NPC 리라 대화 [7. 융합된 수호자의 영혼석 조합]을 꼭 이용하세요."
    ],
    "reward": "5차 각성 완료 · 에타의 의지 개방 선행 충족",
    "route": [
      {
        "step": 1,
        "subQuest": "아크론 요새의 비밀",
        "warp": "아크론 요새 앞",
        "location": "아크론 요새 앞",
        "npc": "리라",
        "action": "1번 퀘스트: 염료 5 / 비약 10 / 향유 5 납품",
        "items": [
          "아크론 염료×5",
          "수호자의 비약×10",
          "아크론 향유×5"
        ]
      },
      {
        "step": 2,
        "subQuest": "수호자의 증표",
        "warp": "심층 1~3층 어비스(지옥)",
        "location": "어비스 심층 1~3층",
        "npc": "-",
        "action": "2번 퀘스트: 수호자의 증표 각 3개씩 획득 후 조합",
        "items": [
          "위대한 수호자의 증표×1"
        ]
      },
      {
        "step": 3,
        "subQuest": "수호자의 의식",
        "warp": "리라 [7번] 간편 조합",
        "location": "아크론 요새 앞",
        "npc": "리라",
        "action": "3번 퀘스트: NPC 리라 대화 [7. 융합된 수호자의 영혼석 조합]으로 3개 제작 후 5차 각성 완료",
        "items": [
          "수호자의 영혼석×3",
          "융합된 기운×3"
        ],
        "checkpoint": "5차 각성 완료 · 에타 개방 조건 충족"
      }
    ],
    "startLocation": "아크론 요새 앞 → 어비스 심층(지옥) → 기억의 숲 전초기지",
    "startWarp": "Shift+M → 아크론 요새 · 기억의 숲 전초기지",
    "orderSummary": [
      "1번 아크론 요새의 비밀",
      "2번 수호자의 증표",
      "3번 수호자의 의식(리라 7번)",
      "5차 각성 완료"
    ],
    "images": [],
    "guideLabel": "선행 에피소드 3 챕터 2 공략 보기",
    "source": {
      "label": "5차 각성 개편 공략 (네이버 블로그)",
      "url": "https://m.blog.naver.com/PostView.naver?blogId=little_wish&logNo=221024439142"
    },
    "combatSpec": {
      "hasCombat": true,
      "difficulty": "high",
      "partyMode": "solo",
      "warning": "어비스 심층(지옥) 증표 파밍 시 명중 1,350~1,400+를 확보하세요.",
      "minGear": "어비스~이클립스 초입 장비",
      "cuts": {
        "acc": 1350
      },
      "doping": [
        "명중 도핑"
      ],
      "bypassTip": "염료/비약/향유 등 재료는 거래소 구매 가능"
    }
  },
  {
    "id": "core_master",
    "tier": 3,
    "category": "system",
    "priority": "recommended",
    "cycleType": "ongoing",
    "cycleLabel": "주간/상시 내실",
    "minLevel": 310,
    "name": "어비스·머큐리얼 코어 마스터",
    "npc": "아그네스 (네냐플) · 리타 (분해) · Alt+C 코어 창",
    "requires": [
      "thesys_core_unlock",
      "rune_agnes",
      "abyss_treasure",
      "mercurial"
    ],
    "requiredItems": [],
    "rewardItemIds": [],
    "guideUrl": "",
    "patchNote": "2026.12 기준: 주스탯 코어 6부위 마스터 시 최종 대미지 +5% 및 감정 격리실 코어 총합 210+ 조건의 기반입니다.",
    "conditions": [
      "주스탯 코어 6부위 4진화 4강화 달성 (엘소 강화 추천)"
    ],
    "tips": [
      "시드 대비 엘소 강화 효율이 높으므로 시뮬레이터 → '코어 강화' 탭에서 기대 비용을 비교한 뒤 투자하세요.",
      "감정 격리실(2026.11) 입장 조건에 '테시스 코어 능력치 총합 210+'이 포함되어 있습니다."
    ],
    "reward": "최종 대미지 5% 증가 & 이클립스·감정 격리실 코어 조건 기반",
    "route": [
      {
        "step": 1,
        "warp": "파밍 루틴",
        "location": "아그네스 · 어비스 · 머큐리얼",
        "npc": "-",
        "action": "주간 코어 마스터 및 코어 던전에서 코어 상자 수급",
        "items": []
      },
      {
        "step": 2,
        "warp": "분해",
        "location": "NPC 리타",
        "npc": "리타",
        "action": "불필요한 부위 코어 상자 분해로 강화 재료 전환",
        "items": []
      },
      {
        "step": 3,
        "warp": "Alt+C",
        "location": "테시스 코어 창",
        "npc": "-",
        "action": "주스탯 코어 6부위 4진화 4강화 진행 (엘소 강화 권장)",
        "items": [
          "엘소 / 시드"
        ],
        "tip": "시뮬레이터 → 코어 강화에서 머큐리얼/어비스 vs 이클립스/루비코나 비용을 비교하세요."
      },
      {
        "step": 4,
        "warp": "능력치 확인",
        "location": "Alt+C 마스터 탭",
        "npc": "-",
        "action": "최종 대미지 +5% 및 코어 능력치 총합(210+ 목표) 확인",
        "items": []
      }
    ],
    "startLocation": "네냐플 광장 · Alt+C 테시스 코어 창",
    "startWarp": "Shift+M → 네냐플 / 단축키 Alt+C",
    "orderSummary": [
      "아그네스·어비스·머큐리얼 코어 수급",
      "NPC 리타 불필요 코어 분해",
      "Alt+C 주스탯 6부위 4진화 4강",
      "최종뎀+5%·총합 210+ 확인"
    ],
    "images": [
      {
        "src": "guides/g1_47.webp",
        "caption": "아크론 요새 워프 → 코어 마스터 던전 진입"
      },
      {
        "src": "guides/g1_48.webp",
        "caption": "코어 마스터 층 선택 (각 층 7회씩)"
      },
      {
        "src": "guides/g1_49.webp",
        "caption": "제2사도 반사 경고 메시지 — 즉시 딜 중지"
      },
      {
        "src": "guides/g1_50.webp",
        "caption": "반사 중에는 다른 보스 1:1 단일 스킬로 처리"
      }
    ],
    "source": {
      "label": "코어 마스터 실전 공략 (매직위버)",
      "url": ""
    },
    "combatSpec": {
      "hasCombat": true,
      "difficulty": "high",
      "partyMode": "party_recommended",
      "warning": "코어 마스터 3종(머큐6·어비스7·이클8) 합산 주 최대 21억 시드 수급처입니다.",
      "minGear": "어비스~이클립스 장비",
      "cuts": {
        "acc": 1450
      },
      "doping": [],
      "bypassTip": ""
    }
  },
  {
    "id": "shinjo_relic",
    "tier": 3,
    "category": "system",
    "priority": "recommended",
    "cycleType": "ongoing",
    "cycleLabel": "상시 내실",
    "minLevel": 310,
    "name": "신조의 렐릭 & 고대 렐릭의 성소",
    "npc": "센우크 (산스루) · 디르웬 (네냐플 선행)",
    "requires": [
      "relic_dirwen",
      "shinjo_nest"
    ],
    "requiredItems": [
      {
        "name": "조제 라이센스",
        "qty": "Lv.6"
      },
      {
        "name": "응축된 신조의 가루",
        "qty": "필요량"
      },
      {
        "name": "달의 파편",
        "qty": "필요량"
      }
    ],
    "rewardItemIds": [],
    "guideUrl": "",
    "patchNote": "2026.12 기준: 신규 렐릭 강화 UI 개편으로 업그레이드·강화 절차가 대폭 단순화되었습니다.",
    "conditions": [
      "기본 렐릭 풀강화 완료 후 방문",
      "신조의 렐릭 DEX/AGI 150~200 목표"
    ],
    "tips": [
      "신조의 렐릭 명중·크리 보정(DEX/AGI 150~200)을 맞추면 이클립스~아페테리아 명중 컷이 매우 편해집니다.",
      "시뮬레이터 → '신조 렐릭' 탭에서 신조 0~10 · 루나 1~10 기대 비용을 미리 점검하세요.",
      "★ 치명 주의: 루나리아 진화 전 어빌리티·부가옵션은 계승되지 않습니다! 반드시 진화 계획 확정 후 작업하세요."
    ],
    "reward": "상위 보스 진입용 핵심 내실 스탯 확보",
    "route": [
      {
        "step": 1,
        "warp": "사전 확인",
        "location": "인벤 / 렐릭 창",
        "npc": "디르웬",
        "action": "기본 렐릭(브슬·펜던트) 풀강화 완료 상태 확인",
        "items": [
          "풀강화 기본 렐릭"
        ]
      },
      {
        "step": 2,
        "warp": "Shift+M → 산스루",
        "location": "산스루",
        "npc": "센우크",
        "action": "NPC 센우크 방문하여 신조의 렐릭 업그레이드 진행",
        "items": []
      },
      {
        "step": 3,
        "warp": "신규 렐릭 UI",
        "location": "전용 강화 창",
        "npc": "-",
        "action": "시드/엘소 효율에 맞춰 강화 진행 (DEX/AGI 150~200 목표)",
        "items": [
          "달의 파편",
          "시드/엘소"
        ]
      },
      {
        "step": 4,
        "warp": "주간 파밍",
        "location": "고대 렐릭의 성소",
        "npc": "-",
        "action": "성소 주간 파밍 및 차감권 활용해 단계 지속 성장",
        "items": []
      }
    ],
    "startLocation": "산스루 → 고대 렐릭의 성소",
    "startWarp": "Shift+M → 산스루 (디르웬 기본 렐릭 +10 풀강 선행)",
    "orderSummary": [
      "기본 태양 렐릭 +10 풀강 확인",
      "산스루 센우크 신조 교환",
      "신규 렐릭 UI 강화(DEX/AGI)",
      "고대 렐릭의 성소 주간 파밍"
    ],
    "images": [
      {
        "src": "newbie/nb3_44.webp",
        "caption": "산스루 센우크 신조의 렐릭 & 고대 성소"
      }
    ],
    "source": {
      "label": "신조의 렐릭·고대 성소 가이드 (매직위버)",
      "url": ""
    },
    "combatSpec": {
      "hasCombat": true,
      "difficulty": "high",
      "partyMode": "party_recommended",
      "warning": "신조 렐릭 수령·초반 강화는 이클립스 전후 시작 가능, 단 고대 렐릭의 성소 고단·루나리아(11~20단) 본격 파밍은 최소 아페테리아 일반 클리어급. 루나리아 진화 전 어빌/부옵 미계승 치명 주의!",
      "minGear": "1~10단(신조): 이클립스급 / 11~20단(루나리아): 최소 아페테리아 일반 클리어급",
      "cuts": {
        "acc": 1700
      },
      "doping": [
        "명중/크리 도핑"
      ],
      "bypassTip": "11~20단 루나리아는 고단 명중 2,400~2,500+ 요구"
    }
  },
  {
    "id": "eta_unlock",
    "tier": 4,
    "category": "limit",
    "priority": "required",
    "cycleType": "once",
    "cycleLabel": "1회성 (에타 개방)",
    "minLevel": 310,
    "name": "에타의 의지 개방 (미약한 빛 → 정체불명 → 에타의 의지)",
    "npc": "모르페우스 (기억의 숲 전초기지) · 엔디미온 (기억의 전당)",
    "requires": [
      "awakening_5",
      "lost_island_p1"
    ],
    "requiredItems": [
      {
        "name": "캐릭터 전용 아티팩트",
        "qty": "소지 필수"
      },
      {
        "name": "상실의 조각",
        "qty": 1
      }
    ],
    "rewardItemIds": [],
    "guideUrl": "",
    "patchNote": "5차 각성 + 2차 극한 + EP3 Ch.2 '조심스러운 허락' + 전용 아티팩트 + 상실의 조각 5종 조건을 모두 만족한 뒤 인벤토리에서 '상실의 조각'을 더블클릭해 시작합니다.",
    "conditions": [
      "① Lv.310 · 5차 각성 완료",
      "② 2차 극한 완료",
      "③ EP3 Ch.2 '조심스러운 허락' 완료",
      "④ 캐릭터 전용 아티팩트 인벤토리/착용 소지 (창고 보관 주의)",
      "⑤ 상실의 조각 1개 인벤토리 소지"
    ],
    "tips": [
      "개방 3연퀘(미약한 빛 → 정체불명 → 에타의 의지) 자체는 전투 없는 대화 퀘스트이며, 전투 벽은 직전 선행인 '[상실의 섬 Part.1] 적진으로!(선봉대장 로카고스)'입니다.",
      "4차 각성 때 상실의 조각을 미리 받아둔 뒤 더블클릭이 안 되면 기억의 전당 엔디미온에게 Lv.310 신규 퀘스트 유무를 직접 확인하고, 전용 아티팩트가 창고에 보관되어 있지 않은지 점검하세요.",
      "에타 Lv.1 개방 즉시 주간 ELSO 한도가 28만 → 42만으로 상승하며 오방헬 직행·시오칸하임·루미나의 회랑·목요일 청소 등이 열립니다."
    ],
    "reward": "에타 Lv.1 개방 (Alt+E) · 주간 ELSO 한도 28만 → 42만 상승",
    "route": [
      {
        "step": 1,
        "warp": "선행 확인",
        "location": "캐릭터 · 인벤토리",
        "npc": "-",
        "action": "선행 5종(Lv.310·5차 각성·2차 극한·EP3 Ch.2 조심스러운 허락·상실의 조각) 및 캐릭터 전용 아티팩트 인벤토리/착용 소지 확인",
        "items": [
          "캐릭터 전용 아티팩트",
          "상실의 조각×1"
        ]
      },
      {
        "step": 2,
        "subQuest": "미약한 빛",
        "warp": "더블클릭 → 자동이동",
        "location": "기억의 숲 전초기지",
        "npc": "모르페우스",
        "action": "인벤토리에서 '상실의 조각' 더블클릭 → 퀘스트 자동이동으로 기억의 숲 전초기지 NPC 모르페우스에게 완료",
        "items": [
          "상실의 조각×1"
        ]
      },
      {
        "step": 3,
        "subQuest": "정체불명",
        "warp": "자동이동",
        "location": "기억의 전당",
        "npc": "엔디미온",
        "action": "자동이동으로 기억의 전당 방문 → NPC 엔디미온에게 완료",
        "items": []
      },
      {
        "step": 4,
        "subQuest": "에타의 의지",
        "warp": "NPC 완료 · Alt+E",
        "location": "기억의 전당",
        "npc": "엔디미온",
        "action": "NPC 엔디미온에게 최종 완료 → 별도 정수 소모 없이 에타 Lv.1 활성화 (Alt+E 확인, 이후 루이노 TP 상점 정수 자동교환 활성화)",
        "items": [],
        "checkpoint": "에타 Lv.1 즉시 활성화"
      }
    ],
    "startLocation": "인벤토리(상실의 조각) → 기억의 전당",
    "startWarp": "인벤토리에서 '상실의 조각' 더블클릭",
    "orderSummary": [
      "5종 선행·전용 아티팩트 소지",
      "상실의 조각 더블클릭 → 모르페우스",
      "기억의 전당 엔디미온(정체불명)",
      "엔디미온(에타의 의지) → Lv.1 개방"
    ],
    "images": [],
    "minEtaLv": 0,
    "source": {
      "label": "에타 개방·미약한 빛 가이드 (매직위버)",
      "url": ""
    },
    "combatSpec": {
      "hasCombat": false,
      "difficulty": "none",
      "partyMode": "solo",
      "warning": "전용 아티팩트와 상실의 조각을 인벤토리에 소지한 상태여야 정상 진행됩니다.",
      "minGear": "",
      "cuts": {
        "etaLv": 0
      },
      "doping": [],
      "bypassTip": ""
    }
  },
  {
    "id": "lost_island_p2",
    "tier": 4,
    "category": "story",
    "priority": "required",
    "cycleType": "once",
    "cycleLabel": "1회성 (이클 해금)",
    "minLevel": 310,
    "name": "[상실의 섬 Part.2] 가짜 피넛 교수 (이클립스 해금)",
    "npc": "헥토르 · 피넛 (기억의 숲 → 상실의 섬)",
    "requires": [
      "lost_island_p1"
    ],
    "requiredItems": [],
    "rewardItemIds": [],
    "guideUrl": "",
    "patchNote": "보스 '가짜 피넛 교수'를 처치하면 이클립스 6보스 · 보급품 탈환 · 별동대 · 군대 훈련소 · 아페테리아 입장이 해금됩니다.",
    "conditions": [
      "[상실의 섬 Part.1] 선봉대장 로카고스 처치 완료",
      "갓 5각 스펙에서는 피넛이 매우 단단하므로 장비/버프 점검 필수"
    ],
    "tips": [
      "오방헬·베스티지는 이 퀘스트 없이도 에타 Lv.1 개방 + 오방 일반(오방헬만)으로 바로 입장할 수 있습니다!"
    ],
    "reward": "이클립스 6보스 · 보급품 · 별동대 · 군대 훈련소 · 아페테리아 해금",
    "route": [
      {
        "step": 1,
        "warp": "진입",
        "location": "상실의 섬",
        "npc": "헥토르",
        "action": "Part.1 완료 후 상실의 섬 후속 이벤트 진행",
        "items": []
      },
      {
        "step": 2,
        "subQuest": "[상실의 섬] 가짜 피넛 교수",
        "warp": "보스전",
        "location": "상실의 섬",
        "npc": "가짜 피넛 교수",
        "action": "보스 '피넛' 처치 후 헥토르 보고",
        "items": [],
        "checkpoint": "이클립스 6보스 · 보급품 · 별동대 · 훈련소 · 아페테리아 해금"
      }
    ],
    "startLocation": "기억의 숲 전초기지 → 상실의 섬",
    "startWarp": "상실의 섬 진입 포탈",
    "orderSummary": [
      "상실의 섬 후속 진입",
      "보스 가짜 피넛 교수 처치",
      "이클립스·훈련소·아페 해금"
    ],
    "images": [],
    "source": {
      "label": "상실의 섬 Part.2 가짜 피넛 교수 공략 (매직위버)",
      "url": ""
    },
    "combatSpec": {
      "hasCombat": true,
      "difficulty": "wall",
      "partyMode": "solo",
      "warning": "갓 5각 직후 가장 많이 막히는 스펙 벽 구간입니다! 명중/버프 도핑 후 도전하고, 먼저 오방헬 직행으로 스펙을 올리는 것도 좋은 선택입니다.",
      "minGear": "아퀼루스 풀작~이클립스 초입 + 기본 어빌/버프",
      "cuts": {},
      "doping": [
        "명중·공격 도핑",
        "생존 물약"
      ],
      "bypassTip": "오방헬은 피넛 없이 eta_unlock + orly_normal만으로 선행 입장 가능"
    }
  },
  {
    "id": "architect_mine",
    "tier": 4,
    "category": "dungeon",
    "priority": "recommended",
    "cycleType": "daily",
    "cycleLabel": "명의당 1일 1회",
    "minLevel": 310,
    "name": "설계자의 채굴장 (커프 141~200)",
    "npc": "설계자의 채굴장 입구",
    "requires": [
      "excavation",
      "gaiden_6"
    ],
    "requiredItems": [],
    "rewardItemIds": [],
    "guideUrl": "",
    "patchNote": "발굴지 라이도 심볼릭 커프 상한 140 달성 후 상한을 160 → 200까지 확장하는 일일 던전입니다.",
    "conditions": [
      "라이도 심볼릭 커프 140 달성",
      "명중 2,150~2,200+"
    ],
    "tips": [],
    "reward": "명의당 1일 1회 · 커프 강화 재료 (상한 141~200)",
    "route": [
      {
        "step": 1,
        "warp": "Ctrl+T",
        "location": "설계자의 채굴장",
        "npc": "-",
        "action": "커프 140 달성 확인 후 명의당 1일 1회 입장",
        "items": []
      },
      {
        "step": 2,
        "warp": "클리어",
        "location": "설계자의 채굴장",
        "npc": "-",
        "action": "몬스터·보스 처치 후 커프 141~200 강화 재료 획득",
        "items": []
      }
    ],
    "startLocation": "설계자의 채굴장",
    "startWarp": "Ctrl+T 콘텐츠 가이드 → 설계자의 채굴장",
    "orderSummary": [
      "커프 140 달성 확인",
      "Ctrl+T 채굴장 입장",
      "1일 1회 클리어",
      "커프 160→200 확장"
    ],
    "images": [],
    "source": {
      "label": "설계자의 채굴장 공략 (매직위버)",
      "url": ""
    },
    "combatSpec": {
      "hasCombat": true,
      "difficulty": "high",
      "partyMode": "solo",
      "warning": "요구 명중 2,150~2,200으로 아페테리아 일반과 비슷한 컷입니다.",
      "minGear": "이클립스급+",
      "cuts": {
        "acc": 2150,
        "crit": 4000,
        "etaLv": 10
      },
      "doping": [
        "명중 도핑"
      ],
      "bypassTip": ""
    }
  },
  {
    "id": "gaiden_6_p2",
    "tier": 4,
    "category": "story",
    "priority": "recommended",
    "cycleType": "once",
    "cycleLabel": "1회성 (엔딩 해금)",
    "minLevel": 310,
    "name": "[외전 6] Part.2 (오랜 친구의 유품)",
    "npc": "카나크 · 루비코나 조사단 (외전 6 Part.2)",
    "requires": [
      "gaiden_6"
    ],
    "requiredItems": [],
    "rewardItemIds": [],
    "guideUrl": "",
    "patchNote": "2026.11.26 패치: '[외전 6] 오랜 친구의 유품' 완료 시 감정 격리실·환희의 레이티아·설계자가 해금됩니다.",
    "conditions": [
      "외전 6 Part.2 스토리 전체 클리어",
      "'[외전 6] 오랜 친구의 유품' 완료 시 2026.11 신규 콘텐츠 해금"
    ],
    "tips": [
      "루비코나 신규 필드(혼란한 대지·색을 잃은 땅·공허의 영역) 몬스터는 일반 필드보다 단단하므로 기본 도핑 후 진행하세요.",
      "클리어 후 뒤틀린 마을 '일루전 그레이브' 포탈이 열리며 감정 격리실(주 3회)에 접근할 수 있습니다."
    ],
    "reward": "환희의 레이티아, 설계자, 감정 격리실 진입 해금",
    "route": [
      {
        "step": 1,
        "warp": "퀘스트 창(U)",
        "location": "루비코나 외전 6",
        "npc": "카나크",
        "action": "Part.1 완료 후 루비코나 Part.2 연계 퀘스트 수락",
        "items": []
      },
      {
        "step": 2,
        "warp": "퀘스트 자동이동",
        "location": "혼란한 대지 · 색을 잃은 땅 · 공허의 영역",
        "npc": "루비코나 조사단 · 심부 몬스터",
        "action": "루비코나 심부 지역 조사 및 이벤트 전투 돌파",
        "items": [
          "기본 전투 도핑"
        ]
      },
      {
        "step": 3,
        "warp": "퀘스트 자동이동",
        "location": "루비코나 → 뒤틀린 마을",
        "npc": "카나크 ('오랜 친구의 유품')",
        "action": "'[외전 6] 오랜 친구의 유품' 최종 스토리 클리어",
        "items": []
      },
      {
        "step": 4,
        "warp": "맵 확인",
        "location": "일루전 그레이브",
        "npc": "일루전 그레이브 포탈",
        "action": "환희의 레이티아·설계자·감정 격리실 진입 해금 확인",
        "items": []
      }
    ],
    "startLocation": "루비코나 → 혼란한 대지 → 색을 잃은 땅 → 공허의 영역 → 일루전 그레이브",
    "startWarp": "퀘스트 창(U) 외전 탭 / Shift+M → 루비코나",
    "orderSummary": [
      "Part.1 후 Part.2 수락",
      "혼란·색·공허 3지역 돌파",
      "'오랜 친구의 유품' 완료",
      "일루전 그레이브 포탈 해금"
    ],
    "images": [],
    "combatSpec": {
      "hasCombat": true,
      "difficulty": "mid",
      "partyMode": "solo",
      "warning": "루비코나 주화단 및 감정 격리실 진입 선행 퀘스트입니다.",
      "minGear": "이클립스급 권장",
      "cuts": {},
      "doping": [],
      "bypassTip": ""
    }
  },
  {
    "id": "eta_system",
    "tier": 5,
    "category": "dungeon",
    "priority": "required",
    "cycleType": "daily",
    "cycleLabel": "일일 숙제",
    "minLevel": 310,
    "name": "에타(Eta) 시스템 & 라피스 일퀘",
    "npc": "모르페우스 (기억의 숲 전초기지) · 루이노 (클라드 플리마켓)",
    "requires": [
      "eta_unlock"
    ],
    "requiredItems": [
      {
        "name": "경험의 정수 자동 교환 버프 상자 (루이노 TP 구매)",
        "qty": "필수"
      },
      {
        "name": "TP (라피스 의뢰서 추가 시)",
        "qty": 1000
      }
    ],
    "rewardItemIds": [],
    "guideUrl": "",
    "patchNote": "2026.12 기준: 에타 1~100 레벨에 따라 최대 대미지 캡(316만~2,950만)이 단계적으로 확장됩니다.",
    "conditions": [
      "경험치 100억당 경험의 정수 1개",
      "매일 라피스 일퀘 (+TP 1,000 의뢰서 추가 가능)",
      "2026.05.21 v9.16: 모르페우스 '[에타의 의지] 루이나 및 제네로(반복)' 에타 Lv.1+ 수락 가능"
    ],
    "tips": [
      "사냥 전 반드시 클라드 플리마켓 루이노에게 '경험의 정수 자동 교환 버프 상자'를 구매·활성화하세요.",
      "계산기 → '에타' 탭에서 목표 레벨까지 예상 소요일과 필요 재료를 바로 계산할 수 있습니다.",
      "[2026.05 개편] 에타 레벨 구간 달성 시 지급되는 '에타의 의지' 레벨업 보상 상자를 빠짐없이 수령하세요.",
      "[2026.05.21 v9.16] 모르페우스 '[에타의 의지] 루이나 및 제네로(반복)' 퀘스트는 에타 Lv.1 이상부터 바로 수락 가능합니다."
    ],
    "reward": "에타 2레벨당 각성 뎀 1% + 스탯/방어력 상한 증가",
    "route": [
      {
        "step": 1,
        "warp": "Shift+M → 클라드 플리마켓",
        "location": "클라드 플리마켓",
        "npc": "루이노",
        "action": "TP로 '경험의 정수 자동 교환 버프 상자' 구매 후 활성화",
        "items": [
          "TP"
        ],
        "tip": "자동 교환 버프 없이 사냥하면 경험치가 정수로 쌓이지 않아 큰 손실입니다."
      },
      {
        "step": 2,
        "warp": "Shift+M → 기억의 숲",
        "location": "기억의 숲 전초기지",
        "npc": "모르페우스",
        "action": "에타(Eta) 시스템 개방 및 현재 구간 필요 재료 확인",
        "items": []
      },
      {
        "step": 3,
        "warp": "일일 수행",
        "location": "기억의 숲 전초기지",
        "npc": "모르페우스",
        "action": "매일 모르페우스 '[에타의 의지] 루이나 및 제네로(반복)' 일일 퀘스트 클리어 (v9.16 기준 에타 Lv.1+ 수락 가능, +TP 1,000 의뢰서 추가 가능)",
        "items": []
      },
      {
        "step": 4,
        "warp": "에타 사냥",
        "location": "상위 사냥터 (대장간 등)",
        "npc": "-",
        "action": "경험치 버프 풀도핑(경험의 군고구마 등)으로 경험의 정수 수급",
        "items": [
          "경험치 풀도핑"
        ]
      }
    ],
    "startLocation": "클라드 플리마켓 → 기억의 숲 전초기지 → 상위 사냥터",
    "startWarp": "Shift+M → 클라드 플리마켓 · 기억의 숲 전초기지",
    "orderSummary": [
      "플리마켓 루이노 자동교환 버프",
      "기억의 숲 모르페우스 에타 개방",
      "매일 라피스 일일 퀘스트",
      "상위 사냥터 경험의 정수 파밍"
    ],
    "images": [],
    "minEtaLv": 1,
    "combatSpec": {
      "hasCombat": true,
      "difficulty": "mid",
      "partyMode": "solo",
      "warning": "",
      "minGear": "에타 Lv.1+ · 아퀼루스~이클립스급",
      "cuts": {
        "etaLv": 1
      },
      "doping": [],
      "bypassTip": ""
    }
  },
  {
    "id": "orly_hell_vestige",
    "tier": 5,
    "category": "dungeon",
    "priority": "required",
    "cycleType": "weekly",
    "cycleLabel": "주간 7회 숙제",
    "minLevel": 310,
    "name": "오방헬 · 베스티지 (오를리 지옥 + 리모나드)",
    "npc": "팀 게시판(T) · 시간의 사원 → 리모나드 거울",
    "requires": [
      "orly_normal",
      "eta_unlock"
    ],
    "requiredItems": [],
    "rewardItemIds": [],
    "guideUrl": "",
    "patchNote": "2026.12 기준: 대부분의 파티가 오를리 방어전(지옥) 직후 리모나드 베스티지까지 '오방베스' 묶음으로 연속 진행합니다.",
    "conditions": [
      "오방헬: 오를리 방어전(일반) 1회 클리어 + 에타 Lv.1+ · 명중 2,150 / 크리 4,000 (피넛 미클리어 입장 가능)",
      "베스티지: 오를리 방어전(일반) 선행 불필요 · 리모나드 거울 입장 · 명중 1,800~1,850+로 오방헬보다 먼저 단독 진입 가능"
    ],
    "tips": [
      "★ 피넛(Part.2) 처치 없이 에타 Lv.1 + 오방 일반 1회만으로 오방헬 직행이 가능합니다!",
      "★ 베스티지는 오를리 방어전(일반) 선행이 필요 없으며, 리모나드 거울에서 명중 1,800~1,850+로 단독 먼저 진입할 수 있습니다.",
      "오방헬 소환 버튼에 마우스를 올리고 왼쪽 화살표(←) 방향키를 꾹 누르면 고속 입력됩니다."
    ],
    "reward": "주 7회 · 경험의 정수 7개 + 2.1억 시드 + 잔류사념(정수 2:1) · 별사탕",
    "route": [
      {
        "step": 1,
        "warp": "팀 게시판(T)",
        "location": "오방헬 / 오방베스 파티",
        "npc": "팀 게시판(T)",
        "action": "'오방헬' 또는 '오방베스' 파티 합류 (명중 2,150 / 크리 4,000 확인)",
        "items": []
      },
      {
        "step": 2,
        "warp": "오방헬 진입",
        "location": "오를리 방어전 (지옥)",
        "npc": "시간의 사원 포탈",
        "action": "중앙 결계 방어 및 파티원 따라 잡몹·보스 처치 (소환 버튼은 '←' 꾹)",
        "items": []
      },
      {
        "step": 3,
        "warp": "거울 클릭",
        "location": "리모나드 거울 → 베스티지",
        "npc": "리모나드 거울",
        "action": "오방헬 종료 후 파티장 거울 클릭으로 베스티지 연속 진입",
        "items": []
      },
      {
        "step": 4,
        "warp": "7시 대기→11시",
        "location": "베스티지",
        "npc": "성난 빅테디",
        "action": "입장 즉시 7시 구석 2분 대기 (잡몹 무시) → 2분 뒤 11시 성난 빅테디 처치 및 보상 수령",
        "items": []
      }
    ],
    "startLocation": "시간의 사원 (오를리 방어전 지옥) → 리모나드 거울 (베스티지)",
    "startWarp": "팀 게시판(T) → '오방헬' 또는 '오방베스' 파티 합류",
    "orderSummary": [
      "오방 일반 클리어·명중 2,150 확인",
      "팀 게시판 '오방베스' 파티 합류",
      "오방헬 중앙 결계 방어·보스 처치",
      "베스티지 7시 2분 대기→11시 빅테디"
    ],
    "images": [
      {
        "src": "guides/g1_09.webp",
        "caption": "팀 게시판 오방헬/오방베스 파티 검색"
      },
      {
        "src": "guides/g1_12.webp",
        "caption": "오방헬 중앙 잡몹·보스 처리"
      },
      {
        "src": "guides/g1_14.webp",
        "caption": "파티장 거울 클릭으로 베스티지 진입"
      },
      {
        "src": "guides/g1_15.webp",
        "caption": "베스티지 7시 구석 2분 대기 → 11시 성난 빅테디"
      }
    ],
    "source": {
      "label": "오방헬베스·훈련소·아페일반 공략 (매직위버)",
      "url": ""
    },
    "minEtaLv": 1,
    "combatSpec": {
      "hasCombat": true,
      "difficulty": "high",
      "partyMode": "party_recommended",
      "warning": "베스티지는 오를리 방어전(일반) 선행 불필요 · 리모나드 거울 입장 · 명중 1,800~1,850+로 오방헬(2,150+)보다 먼저 단독 진입 가능! 피넛 처치 없이도 에타 Lv.1만으로 진입됩니다.",
      "minGear": "베스티지: 명중 1,800~1,850+ / 오방헬: 명중 2,150 / 크리 4,000",
      "cuts": {
        "acc": 2150,
        "crit": 4000,
        "etaLv": 5
      },
      "doping": [
        "통찰의 비약(대)",
        "신조의 둥지 버프"
      ],
      "bypassTip": "스펙 부족 시 팀 게시판 '오방헬/오방베스' 파티 합류"
    }
  },
  {
    "id": "lumina_corridor",
    "tier": 5,
    "category": "dungeon",
    "priority": "recommended",
    "cycleType": "weekly",
    "cycleLabel": "주간 숙제",
    "minLevel": 310,
    "name": "루미나의 회랑 (2026.07 신규)",
    "npc": "루미나의 회랑 UI (화면 우측 하단)",
    "requires": [
      "eta_unlock",
      "rune_agnes"
    ],
    "requiredItems": [],
    "rewardItemIds": [],
    "guideUrl": "https://tales.nexon.com/News/Update/849",
    "patchNote": "2026.07.23 업데이트: 총 12개 미션(전투+비전투) 구성, 비전투 미션 지옥 난이도 선공략이 고득점 핵심입니다.",
    "conditions": [
      "Lv.310+, 5차 각성, 2차 극한, 에타 Lv.1+, 룬 Lv.40+",
      "명의당 1개 룬 계정만 등록 가능 (변경 불가)"
    ],
    "tips": [
      "명의당 1개 룬 계정만 등록되며 변경 불가이므로 가장 스펙이 높은 본계정 룬으로 신중히 등록하세요!",
      "스펙이 다소 부족해도 [속성 장판 생존]·[속성 타일 건너기]·[이스케이프 룸] 같은 비전투 맵은 '지옥' 난이도로 고점수를 노릴 수 있습니다.",
      "회랑의 인장은 루미나의 회랑 상점에서 신조 강화권·신 이클립스 코어·에타 인크립트 등 핵심 내실 재료로 우선 교환하세요."
    ],
    "reward": "회랑의 인장 및 상위 성장 보상",
    "route": [
      {
        "step": 1,
        "warp": "입장 조건 점검",
        "location": "캐릭터 / 룬 창",
        "npc": "-",
        "action": "Lv.310·5차 각성·2차 극한·에타 Lv.1+·룬 Lv.40+ 충족 확인",
        "items": []
      },
      {
        "step": 2,
        "warp": "콘텐츠 UI",
        "location": "루미나의 회랑",
        "npc": "-",
        "action": "참여할 룬 계정 등록 (명의당 1개, 등록 후 변경 불가 주의!)",
        "items": [],
        "tip": "부계정에 실수로 등록하지 않도록 계정명을 꼭 두 번 확인하세요."
      },
      {
        "step": 3,
        "warp": "미션 선택",
        "location": "비전투 미션 우선",
        "npc": "-",
        "action": "속성 장판·타일 건너기·이스케이프 룸 '지옥' 난이도 클리어로 점수 확보",
        "items": [
          "이동속도 세팅"
        ]
      },
      {
        "step": 4,
        "warp": "보상 수령",
        "location": "주간 보상 구간",
        "npc": "-",
        "action": "본인 스펙에 맞는 목표 점수(2,000 / 3,800 / 7,250점) 달성 후 회랑의 인장 수령",
        "items": []
      }
    ],
    "startLocation": "화면 우측 하단 '루미나의 회랑' 전용 입장 UI",
    "startWarp": "화면 우측 하단 '루미나의 회랑' 버튼",
    "orderSummary": [
      "Lv.310·5각·2극·에타1·룬40 확인",
      "본계정 룬 1개 등록(변경 불가)",
      "비전투 미션 '지옥' 우선 클리어",
      "목표 점수 달성·회랑의 인장 수령"
    ],
    "images": [
      {
        "src": "guides/g2_41.webp",
        "caption": "화면 우측 하단 루미나의 회랑 아이콘"
      },
      {
        "src": "guides/g2_42.webp",
        "caption": "루미나의 회랑 룬 계정 등록 화면"
      },
      {
        "src": "guides/g2_43.webp",
        "caption": "일반 1~10단계 클리어 보상 포인트"
      },
      {
        "src": "guides/g2_44.webp",
        "caption": "이클립스 코어 상자 최우선 교환"
      }
    ],
    "guideLabel": "2026.07.23 루미나의 회랑 패치 안내",
    "source": {
      "label": "루미나의 회랑 공식 안내 · 실전 공략",
      "url": "https://tales.nexon.com/News/Update/849"
    },
    "minEtaLv": 1,
    "combatSpec": {
      "hasCombat": true,
      "difficulty": "high",
      "partyMode": "solo",
      "warning": "에타 개방과 룬 Lv.40 달성이 필요합니다.",
      "minGear": "에타 Lv.1+ · 룬 Lv.40",
      "cuts": {
        "etaLv": 1
      },
      "doping": [],
      "bypassTip": ""
    }
  },
  {
    "id": "thursday_clean",
    "tier": 5,
    "category": "dungeon",
    "priority": "recommended",
    "cycleType": "weekly",
    "cycleLabel": "주 1회",
    "minLevel": 310,
    "name": "목요일에는 청소 (경험의 정수)",
    "npc": "다프니",
    "requires": [
      "eta_unlock"
    ],
    "requiredItems": [],
    "rewardItemIds": [],
    "guideUrl": "",
    "patchNote": "주 1회 경험의 정수를 쉽게 챙기는 에타 초반 핵심 주간 콘텐츠입니다.",
    "conditions": [
      "Lv.310+ · 에타 Lv.1+"
    ],
    "tips": [
      "★ 클리어 후 반드시 NPC 다프니에게 '보상 수령'을 직접 클릭해야 경험의 정수를 받습니다! (자동 지급 X)"
    ],
    "reward": "주 1회 · 경험의 정수 보상",
    "route": [
      {
        "step": 1,
        "warp": "Ctrl+T",
        "location": "목요일에는 청소",
        "npc": "다프니",
        "action": "NPC 다프니에게 주간 퀘스트 수락 및 입장",
        "items": []
      },
      {
        "step": 2,
        "warp": "클리어",
        "location": "청소 던전",
        "npc": "-",
        "action": "던전 클리어 진행",
        "items": []
      },
      {
        "step": 3,
        "warp": "보상 수령 필수",
        "location": "다프니 앞",
        "npc": "다프니",
        "action": "클리어 후 NPC 다프니에게 '보상 수령' 직접 클릭 필수!",
        "items": [],
        "checkpoint": "경험의 정수 수령 완료"
      }
    ],
    "startLocation": "기억의 숲 · 이벤트 던전",
    "startWarp": "Ctrl+T 콘텐츠 가이드 → 목요일에는 청소",
    "orderSummary": [
      "다프니 수락",
      "청소 던전 클리어",
      "다프니 '보상 수령' 클릭"
    ],
    "images": [],
    "minEtaLv": 1,
    "source": {
      "label": "에타 초반 주간 숙제 가이드 (매직위버)",
      "url": ""
    },
    "combatSpec": {
      "hasCombat": true,
      "difficulty": "mid",
      "partyMode": "solo",
      "warning": "클리어 후 NPC 다프니에게 '보상 수령'을 직접 클릭하지 않으면 보상이 들어오지 않습니다!",
      "minGear": "에타 Lv.1+ · 기본 장비",
      "cuts": {
        "etaLv": 1
      },
      "doping": [],
      "bypassTip": ""
    }
  },
  {
    "id": "abyss_deep",
    "tier": 5,
    "category": "dungeon",
    "priority": "recommended",
    "cycleType": "ongoing",
    "cycleLabel": "에타 초반 사냥",
    "minLevel": 310,
    "name": "어비스 심층 VI (에타 Lv.1~5 사냥)",
    "npc": "우즈 (룬의 정원 · 100층 돌파권)",
    "requires": [
      "eta_unlock"
    ],
    "requiredItems": [],
    "rewardItemIds": [],
    "guideUrl": "",
    "patchNote": "에타 Lv.1~5 구간을 가장 편하게 올리는 1~100층 자동 소환 사냥터입니다. 룬의 정원 NPC 우즈가 100층 돌파권을 판매합니다.",
    "conditions": [
      "Lv.310+ · 에타 Lv.1+"
    ],
    "tips": [
      "100층 등반 시간이 아깝다면 룬의 정원 NPC 우즈에게서 '100층 돌파권'을 구매하세요."
    ],
    "reward": "에타 Lv.1~5 고속 경험치 · 어비스 재료",
    "route": [
      {
        "step": 1,
        "warp": "룬의 정원 (선택)",
        "location": "룬의 정원",
        "npc": "우즈",
        "action": "필요 시 NPC 우즈에게 '100층 돌파권' 구매",
        "items": []
      },
      {
        "step": 2,
        "warp": "심층 VI",
        "location": "어비스 심층 VI (1~100층)",
        "npc": "-",
        "action": "1~100층 자동 소환 사냥으로 에타 Lv.1~5 육성",
        "items": []
      }
    ],
    "startLocation": "아크론 요새 → 어비스 심층 VI",
    "startWarp": "Ctrl+T / 아크론 요새 지하 던전",
    "orderSummary": [
      "(선택) 우즈 돌파권",
      "심층 VI 진입",
      "자동 소환 사냥",
      "에타 Lv.5 달성"
    ],
    "images": [],
    "minEtaLv": 1,
    "source": {
      "label": "에타 Lv.1~5 사냥 가이드 (매직위버)",
      "url": ""
    },
    "combatSpec": {
      "hasCombat": true,
      "difficulty": "mid",
      "partyMode": "solo",
      "warning": "",
      "minGear": "에타 Lv.1+ · 어비스~이클립스급",
      "cuts": {
        "etaLv": 1
      },
      "doping": [],
      "bypassTip": "룬의 정원 우즈에서 100층 돌파권 구매 가능"
    }
  },
  {
    "id": "shiokan_odin",
    "tier": 5,
    "category": "dungeon",
    "priority": "recommended",
    "cycleType": "weekly",
    "cycleLabel": "주간 숙제",
    "minLevel": 310,
    "name": "시오칸하임 형제의 대장간 · 보스 · 오딘 토벌전",
    "npc": "지나파 (시오칸하임 · 오딘 토벌전)",
    "requires": [
      "gaiden_2",
      "eta_unlock"
    ],
    "requiredItems": [],
    "rewardItemIds": [],
    "guideUrl": "https://m.cafe.daum.net/MagicWeaver/Q60A/15606",
    "patchNote": "대장간(에타 Lv.1+~80+) · 보스 토벌전 · 오딘 토벌전(에타 Lv.10+)으로 구분해 진행합니다.",
    "conditions": [
      "[외전 2] 시오칸하임 진입 완료",
      "대장간: 에타 Lv.1+ / 오딘 토벌전: 에타 Lv.10+ · 명중 1,650~1,680+"
    ],
    "tips": [
      "계산기 → '사냥터 1킬' 탭에서 시오칸하임 대장간 1킬/2킬 여부를 미리 계산해 무기 추뎀 목표를 세우세요.",
      "사냥 중 랜덤으로 등장하는 오딘을 꼭 처치해야 경험치·보상 효율이 극대화됩니다."
    ],
    "reward": "에타 고레벨 육성, 시간당 15만 엘소, 경험의 정수(주 7회)",
    "route": [
      {
        "step": 1,
        "warp": "사전 세팅",
        "location": "사냥터 1킬 계산기",
        "npc": "-",
        "action": "경험치 풀도핑·긴급 치료제 준비 및 대장간 1킬/2킬 스펙 점검",
        "items": [
          "경험치 풀도핑",
          "긴급 치료제"
        ]
      },
      {
        "step": 2,
        "warp": "Shift+M → 시오칸하임",
        "location": "형제의 대장간",
        "npc": "-",
        "action": "범위기 중심 루트로 고속 사냥 진행 (에타 Lv.5~80+)",
        "items": []
      },
      {
        "step": 3,
        "warp": "사냥 중 이벤트",
        "location": "형제의 대장간",
        "npc": "랜덤 오딘",
        "action": "랜덤 스폰되는 오딘 즉시 처치로 추가 보상 획득",
        "items": []
      },
      {
        "step": 4,
        "warp": "Ctrl+T / 지나파",
        "location": "오딘 토벌전",
        "npc": "지나파",
        "action": "에타 Lv.10+ 달성 후 주 7회 오딘 토벌전 클리어(경험의 정수 수급)",
        "items": []
      }
    ],
    "startLocation": "시오칸하임 형제의 대장간 · 오딘 토벌전",
    "startWarp": "Shift+M → 시오칸하임 / Ctrl+T → 오딘 토벌전",
    "orderSummary": [
      "사냥터 1킬 계산기 스펙 점검",
      "형제의 대장간 에타 고속 사냥",
      "사냥 중 랜덤 오딘 즉시 처치",
      "Ctrl+T 지나파 오딘 토벌(주7)"
    ],
    "images": [
      {
        "src": "guides/g1_44.webp",
        "caption": "오딘 전면전 주 7회 (경험의 정수 1개)"
      },
      {
        "src": "guides/g1_45.webp",
        "caption": "앞쪽 고서 클릭 → 전투 시작"
      },
      {
        "src": "guides/g1_46.webp",
        "caption": "빨간 원 낙뢰 패턴 회피"
      }
    ],
    "guideLabel": "형제의 대장간 원킬 조건 가이드 (매직위버)",
    "source": {
      "label": "시오칸하임 오딘 전면전 공략 (매직위버)",
      "url": "https://m.cafe.daum.net/MagicWeaver/Q60A/15606"
    },
    "minEtaLv": 1,
    "combatSpec": {
      "hasCombat": true,
      "difficulty": "high",
      "partyMode": "party_recommended",
      "warning": "중간보스·오딘은 명중 1,650~1,680+ 권장. 대장간은 에타 1+~80+ 대표 레벨업 사냥터입니다.",
      "minGear": "이클립스급",
      "cuts": {
        "acc": 1700,
        "crit": 3300,
        "etaLv": 10
      },
      "doping": [
        "명중 도핑"
      ],
      "bypassTip": ""
    }
  },
  {
    "id": "eclipse_boss",
    "tier": 5,
    "category": "dungeon",
    "priority": "required",
    "cycleType": "daily",
    "cycleLabel": "일일 숙제",
    "minLevel": 310,
    "name": "이클립스 6보스 · 보급품 탈환 · 별동대 토벌",
    "npc": "달여왕의 군대 장교 · 데스포이나 (기억의 숲 전초기지)",
    "requires": [
      "lost_island_p2",
      "eta_unlock"
    ],
    "requiredItems": [],
    "rewardItemIds": [
      "eclipse_wing",
      "eclipse_wrist"
    ],
    "guideUrl": "",
    "patchNote": "2026.12 기준: 주간 시드 한도 이클립스 그룹(53억 2,500만)의 핵심 수입원이자 상위 장비 관문입니다.",
    "conditions": [
      "[상실의 섬 Part.2] 가짜 피넛 교수 처치 완료",
      "에타 Lv.1+ · 명중 1,650 / 크리 3,150+ · 체력 60만+"
    ],
    "tips": [
      "보급품 탈환 암호 순서는 '하얀 → 파란 → 노란'입니다.",
      "별동대 토벌은 스킬이 아닌 '평타' 기믹 구간이 있으니 빠르게 평타로 처리하세요.",
      "보급품 탈환 명중 2,100~2,150 · 별동대 잡몹 1,550 / 보스 1,700."
    ],
    "reward": "매일 2억+ 시드, 경험의 정수, 이클립스 코어·장비 재료",
    "route": [
      {
        "step": 1,
        "warp": "사전 점검",
        "location": "명중·크리 계산기",
        "npc": "-",
        "action": "명중 1,650 / 크리 3,150 / 체력 60만+ 및 전투 도핑 준비",
        "items": [
          "전투/명중/크리 도핑"
        ]
      },
      {
        "step": 2,
        "warp": "Shift+M → 기억의 숲",
        "location": "기억의 숲 전초기지",
        "npc": "달여왕의 군대 장교 / 데스포이나",
        "action": "일일·주간 이클립스 콘텐츠 퀘스트 수락",
        "items": []
      },
      {
        "step": 3,
        "warp": "Ctrl+T",
        "location": "이클립스 6보스",
        "npc": "로카고스~티로로스",
        "action": "로카고스·에토스·체리아·마티아·라이코스·티로로스 6보스 순차 토벌",
        "items": []
      },
      {
        "step": 4,
        "warp": "연계 던전",
        "location": "보급품 탈환 / 별동대 토벌",
        "npc": "기믹 오브젝트",
        "action": "보급품 탈환(암호: 하얀→파란→노란) & 별동대 토벌(평타 기믹) 완료",
        "items": [],
        "tip": "암호 순서를 메모해 두면 실수 없이 단번에 통과합니다."
      }
    ],
    "startLocation": "기억의 숲 전초기지 → 이클립스 6보스 · 보급품 탈환 · 별동대 토벌",
    "startWarp": "Shift+M → 기억의 숲 전초기지 / Ctrl+T → 이클립스 보스전",
    "orderSummary": [
      "명중1650·크리3150·체력60만 점검",
      "기억의 숲 전초기지 퀘스트 수락",
      "Ctrl+T 이클립스 6보스 토벌",
      "보급품(하얀→파란→노란)·별동대(평타)"
    ],
    "images": [
      {
        "src": "guides/g2_05.webp",
        "caption": "Ctrl + T → 이클립스 보스전 이동"
      },
      {
        "src": "guides/g2_29.webp",
        "caption": "기억의 숲 전초기지 NPC → 빼앗긴 보급품 탈환"
      },
      {
        "src": "guides/g2_30.webp",
        "caption": "경보 장치 위치 표시 확인"
      },
      {
        "src": "guides/g1_19.webp",
        "caption": "별동대 주 7회 · 회당 4,000만 시드 보상"
      }
    ],
    "source": {
      "label": "이클립스 6보스·보급품·별동대 공략 (매직위버)",
      "url": ""
    },
    "minEtaLv": 1,
    "combatSpec": {
      "hasCombat": true,
      "difficulty": "high",
      "partyMode": "solo",
      "warning": "코어 마스터·신조 렐릭은 강제 입장 선행이 아닌 스펙 권장 내실입니다. 체력 60만+와 장비 주스탯 1,500~1,700+를 먼저 챙기세요.",
      "minGear": "장비 주스탯 1,500~1,700+ · 코어 마스터/신조 렐릭 병행 권장",
      "cuts": {
        "acc": 1650,
        "crit": 3150,
        "hp": 600000,
        "equipPrimary": "1,500~1,700+",
        "etaLv": 1
      },
      "doping": [
        "통찰의 비약(대)",
        "기본 도핑"
      ],
      "bypassTip": ""
    }
  },
  {
    "id": "army_training",
    "tier": 5,
    "category": "dungeon",
    "priority": "recommended",
    "cycleType": "weekly",
    "cycleLabel": "주간 7회 숙제",
    "minLevel": 310,
    "name": "달의 여왕 군대 훈련소 (5구역)",
    "npc": "팀 게시판(T) · 훈련소 각 구역 NPC",
    "requires": [
      "lost_island_p2",
      "eta_unlock"
    ],
    "requiredItems": [],
    "rewardItemIds": [],
    "guideUrl": "",
    "patchNote": "2026.12 기준: 에타 경험치와 경험의 정수·주간 시드를 동시에 수급하는 핵심 주 7회 콘텐츠입니다.",
    "conditions": [
      "Lv.310+ · 에타 진입 (권장 에타 Lv.10+)",
      "명중 1,700~1,750+"
    ],
    "tips": [
      "9시→12시→3시 결계→6시 장교→중앙 헥토르 순서로 진행하면 동선이 가장 빠릅니다.",
      "중앙 헥토르 구간은 피해가 크므로 피해 감소 세팅이나 생존기를 챙기세요."
    ],
    "reward": "주 7회 · 회당 경험의 정수 2개 + 50억 경험치 + 3,000만 시드 (주 2.1억)",
    "route": [
      {
        "step": 1,
        "warp": "Ctrl+T / 팀 게시판(T)",
        "location": "달의 여왕 군대 훈련소",
        "npc": "-",
        "action": "Ctrl+T 또는 팀 게시판(T)으로 군대 훈련소 입장 (명중 1,700+ 권장)",
        "items": []
      },
      {
        "step": 2,
        "warp": "9시 · 12시",
        "location": "군대 훈련소 외곽",
        "npc": "구역 NPC",
        "action": "9시·12시 구역 NPC 클릭 후 몬스터 소환 및 처치",
        "items": []
      },
      {
        "step": 3,
        "warp": "3시 · 6시",
        "location": "군대 훈련소 외곽",
        "npc": "결계 / 군대 장교",
        "action": "3시 결계 파괴 및 6시 군대 장교 처치",
        "items": []
      },
      {
        "step": 4,
        "warp": "중앙 보스",
        "location": "군대 훈련소 중앙",
        "npc": "헥토르",
        "action": "중앙 헥토르 처치 (피해 감소 세팅 권장) 및 보상 수령",
        "items": []
      }
    ],
    "startLocation": "달의 여왕 군대 훈련소 (5구역)",
    "startWarp": "Ctrl+T 콘텐츠 가이드 또는 팀 게시판(T) → 군대 훈련소",
    "orderSummary": [
      "에타 진입·명중 1,700+ 확인",
      "9시·12시 구역 NPC 소환 처치",
      "3시 결계 · 6시 장교 처치",
      "중앙 헥토르 처치 · 정수2+3천만"
    ],
    "images": [
      {
        "src": "guides/g1_38.webp",
        "caption": "군대 훈련소 주 7회 보상 안내"
      },
      {
        "src": "guides/g1_39.webp",
        "caption": "훈련소 내부 5개 구역 배치도"
      },
      {
        "src": "guides/g1_42.webp",
        "caption": "3시 결계 / 6시 군대 장교 처치"
      },
      {
        "src": "guides/g1_43.webp",
        "caption": "중앙 헥토르 처치 (피해 감소 권장)"
      }
    ],
    "source": {
      "label": "오방헬베스·훈련소·아페일반 공략 (매직위버)",
      "url": ""
    },
    "minEtaLv": 10,
    "combatSpec": {
      "hasCombat": true,
      "difficulty": "high",
      "partyMode": "party_recommended",
      "warning": "중앙 헥토르는 피해가 크므로 피해 감소 세팅과 생존기를 챙기세요.",
      "minGear": "에타 Lv.10+ · 이클립스급",
      "cuts": {
        "acc": 1700,
        "crit": 3200,
        "etaLv": 10
      },
      "doping": [
        "피해 감소 세팅"
      ],
      "bypassTip": ""
    }
  },
  {
    "id": "apeteria_normal",
    "tier": 5,
    "category": "dungeon",
    "priority": "required",
    "cycleType": "weekly",
    "cycleLabel": "주간/상위 숙제",
    "minLevel": 310,
    "name": "아페테리아 (일반)",
    "npc": "헥토르 (기억의 숲 전초기지) · 팀 게시판(T) 8인",
    "requires": [
      "lost_island_p2",
      "eta_unlock"
    ],
    "requiredItems": [
      {
        "name": "고급 방어구 연마",
        "qty": 5
      },
      {
        "name": "고급 체력 연마",
        "qty": 10
      }
    ],
    "rewardItemIds": [
      "secris_helm",
      "secris_weapon"
    ],
    "guideUrl": "",
    "patchNote": "2026.12 기준: 세크리드 장비 파밍으로 진입하는 핵심 주간 8인 레이드입니다.",
    "conditions": [
      "에타 Lv.5+",
      "고급 방어구 연마 5장 / 고급 체력 연마 10장",
      "명중 2150 / 크리 4000+"
    ],
    "tips": [
      "아페테리아는 패턴 피해가 매우 크므로 '맞고 버틴다'보다 모션을 보고 무조건 회피하는 플레이가 핵심입니다.",
      "일반과 어려움의 주간 시드 보상은 중복되지 않으니 어려움 스펙 달성 후에는 어려움으로 전환하세요."
    ],
    "reward": "최상위 엔드 파밍 & 세크리드 단계 진입",
    "route": [
      {
        "step": 1,
        "warp": "사전 점검",
        "location": "명중·대미지 계산기",
        "npc": "-",
        "action": "에타 Lv.5+ · 방어구 연마 5 / 체력 연마 10 · 명중 2,150 / 크리 4,000+ 확인",
        "items": [
          "명중/크리 풀도핑"
        ]
      },
      {
        "step": 2,
        "warp": "팀 게시판(T)",
        "location": "아페테리아 입구",
        "npc": "헥토르 · 아페테리아 입구",
        "action": "8인 팀 매칭 및 파티 시너지(능감 최대 60%) 조합 확인",
        "items": []
      },
      {
        "step": 3,
        "warp": "보스전",
        "location": "아페테리아 (일반)",
        "npc": "셀리니아코스 → 고이티아 → 키시니크",
        "action": "보스 모션 확인 후 광역 패턴 회피하며 3보스 순차 공략",
        "items": [],
        "tip": "키시니크 패턴은 즉사급 피해가 많으니 생존기 쿨을 아껴두세요."
      },
      {
        "step": 4,
        "warp": "보상 수령",
        "location": "아페테리아 정산",
        "npc": "-",
        "action": "세크리드 단계 진화 재료 및 주간 시드 수령",
        "items": []
      }
    ],
    "startLocation": "기억의 숲 전초기지(헥토르) → 아페테리아",
    "startWarp": "Shift+M → 기억의 숲 전초기지(헥토르) / 팀 게시판(T)",
    "orderSummary": [
      "에타5·방연마5·체연마10·명중2150",
      "기억의 숲 헥토르 / 팀 게시판 8인",
      "셀리니아코스→고이티아→키시니크",
      "세크리드 재료·주간 시드 수령"
    ],
    "images": [
      {
        "src": "guides/g1_31.webp",
        "caption": "아페테리아 일반 주 7회 (회당 1억 500만 시드)"
      },
      {
        "src": "guides/g1_32.webp",
        "caption": "팀 게시판 파티 진입 (명중 2,150 기준)"
      },
      {
        "src": "guides/g1_33.webp",
        "caption": "초반 잡몹 무시하고 결계만 직진 공격"
      },
      {
        "src": "guides/g1_34.webp",
        "caption": "셀리니아코스 HP 30% 이하 광폭화 주의"
      }
    ],
    "source": {
      "label": "아페테리아 일반 실전 공략 (매직위버)",
      "url": ""
    },
    "minEtaLv": 5,
    "combatSpec": {
      "hasCombat": true,
      "difficulty": "high",
      "partyMode": "party_required",
      "warning": "이클립스 6보스 미클리어여도 에타 Lv.5+면 입장 가능합니다. 패턴은 '맞고 버티기'가 아니라 모션 회피가 핵심입니다.",
      "minGear": "고급 방어구 연마 5장 / 고급 체력 연마 10장 · 이클립스급+",
      "cuts": {
        "acc": 2150,
        "crit": 4000,
        "etaLv": 5
      },
      "doping": [
        "명중·크리 풀도핑"
      ],
      "bypassTip": "일반과 어려움의 주간 시드 보상은 중복되지 않습니다."
    }
  },
  {
    "id": "apeteria_hard",
    "tier": 6,
    "category": "dungeon",
    "priority": "recommended",
    "cycleType": "weekly",
    "cycleLabel": "주간 최상위",
    "minLevel": 310,
    "name": "아페테리아 (어려움)",
    "npc": "헥토르 (기억의 숲 전초기지) · 팀 게시판(T)",
    "requires": [
      "apeteria_normal"
    ],
    "requiredItems": [],
    "rewardItemIds": [],
    "guideUrl": "",
    "patchNote": "세크리드 최상위 파밍 레이드입니다. 일반과 주간 시드 보상은 중복되지 않으며, 크라운 별도 한도 +3,500을 제공합니다.",
    "conditions": [
      "아페테리아 (일반) 클리어 권장 · 에타 Lv.10+",
      "명중 2,400~2,450 / 크리 4,300+"
    ],
    "tips": [
      "일반과 어려움 시드 보상은 중복 불가하므로 어려움 스펙 달성 후 전환하세요.",
      "크라운 주간 별도 한도 +3,500을 추가로 챙길 수 있습니다."
    ],
    "reward": "세크리드 최상위 재료 · 크라운 별도 한도 +3,500",
    "route": [
      {
        "step": 1,
        "warp": "사전 점검",
        "location": "명중·대미지 계산기",
        "npc": "-",
        "action": "명중 2,400~2,450 / 크리 4,300+ 및 풀도핑 확인",
        "items": []
      },
      {
        "step": 2,
        "warp": "팀 게시판(T)",
        "location": "아페테리아 (어려움)",
        "npc": "셀리니아코스~키시니크",
        "action": "8인 파티 패턴 회피 공략 및 주간 보상·크라운(+3,500) 수령",
        "items": []
      }
    ],
    "startLocation": "기억의 숲 전초기지 → 아페테리아 (어려움)",
    "startWarp": "팀 게시판(T) → 아페테리아 (어려움)",
    "orderSummary": [
      "명중 2,400~2,450 확인",
      "팀 게시판 8인 파티",
      "3보스 공략·크라운 +3,500"
    ],
    "images": [],
    "minEtaLv": 10,
    "source": {
      "label": "아페테리아 어려움 공략 (매직위버)",
      "url": ""
    },
    "combatSpec": {
      "hasCombat": true,
      "difficulty": "end",
      "partyMode": "party_required",
      "warning": "일반과 시드 보상 중복 불가. 즉사급 패턴이 많으므로 생존기 관리 필수.",
      "minGear": "세크리드 진입 세팅 · 이클립스 풀연마",
      "cuts": {
        "acc": 2400,
        "crit": 4300,
        "etaLv": 21
      },
      "doping": [
        "명중·크리 풀도핑"
      ],
      "bypassTip": ""
    }
  },
  {
    "id": "eclipse_raid",
    "tier": 6,
    "category": "dungeon",
    "priority": "recommended",
    "cycleType": "weekly",
    "cycleLabel": "주간 레이드",
    "minLevel": 310,
    "name": "이클립스 토벌전",
    "npc": "이클립스 토벌전 입구",
    "requires": [
      "lost_island_p2",
      "eta_unlock"
    ],
    "requiredItems": [],
    "rewardItemIds": [],
    "guideUrl": "",
    "patchNote": "아페테리아 어려움 동급의 최상위 이클립스 주간 레이드입니다.",
    "conditions": [
      "[상실의 섬 Part.2] 완료 · 에타 Lv.10+",
      "명중 2,300~2,350 / 크리 4,300+ (아페테리아 어려움 동급)"
    ],
    "tips": [],
    "reward": "주간 이클립스 토벌 보상 · 상위 재료",
    "route": [
      {
        "step": 1,
        "warp": "Ctrl+T",
        "location": "이클립스 토벌전",
        "npc": "-",
        "action": "명중 2,300~2,350 / 크리 4,300+ 풀도핑 확인 후 입장",
        "items": []
      },
      {
        "step": 2,
        "warp": "토벌전",
        "location": "이클립스 토벌전",
        "npc": "-",
        "action": "토벌전 클리어 및 주간 보상 수령",
        "items": []
      }
    ],
    "startLocation": "이클립스 토벌전",
    "startWarp": "Ctrl+T 콘텐츠 가이드 → 이클립스 토벌전",
    "orderSummary": [
      "에타 10+·명중 2,300~2,350 확인",
      "Ctrl+T 토벌전 입장",
      "토벌 클리어·보상 수령"
    ],
    "images": [],
    "minEtaLv": 10,
    "source": {
      "label": "이클립스 토벌전 공략 (매직위버)",
      "url": ""
    },
    "combatSpec": {
      "hasCombat": true,
      "difficulty": "end",
      "partyMode": "party_recommended",
      "warning": "아페테리아 어려움 동급 요구치입니다.",
      "minGear": "이클립스 고강화~세크리드 초입",
      "cuts": {
        "acc": 2300,
        "crit": 4300,
        "etaLv": 21
      },
      "doping": [
        "풀도핑"
      ],
      "bypassTip": ""
    }
  },
  {
    "id": "final_battle",
    "tier": 6,
    "category": "dungeon",
    "priority": "optional",
    "cycleType": "weekly",
    "cycleLabel": "주간 엔드",
    "minLevel": 310,
    "name": "최후의 결전 & 상위 코어 마스터",
    "npc": "이클립스 · 아페테리아 코어 마스터",
    "requires": [
      "core_master",
      "eclipse_boss"
    ],
    "requiredItems": [],
    "rewardItemIds": [],
    "guideUrl": "",
    "patchNote": "이클립스 코어 300(최후의 결전, 크라운 별도 +4,000) / 480(아페 코어 마스터) 목표의 주간 엔드 도전 콘텐츠입니다.",
    "conditions": [
      "코어 합 300+ (최후의 결전) / 480+ (아페 코어 마스터)",
      "명중 2,450~2,500+"
    ],
    "tips": [],
    "reward": "주간 엔드 보상 · 크라운 별도 한도 +4,000",
    "route": [
      {
        "step": 1,
        "warp": "스펙 확인",
        "location": "코어 마스터",
        "npc": "-",
        "action": "이클립스 코어 300+ / 480+ 및 명중 2,450~2,500+ 확인",
        "items": []
      },
      {
        "step": 2,
        "warp": "주간 도전",
        "location": "최후의 결전",
        "npc": "-",
        "action": "클리어 및 크라운 별도 한도(+4,000) 수령",
        "items": []
      }
    ],
    "startLocation": "최후의 결전 · 아페테리아 코어 마스터",
    "startWarp": "Ctrl+T 콘텐츠 가이드 → 최후의 결전",
    "orderSummary": [
      "코어 300(480) 확인",
      "명중 2,450~2,500+ 세팅",
      "최후의 결전 클리어"
    ],
    "images": [],
    "minEtaLv": 10,
    "source": {
      "label": "최후의 결전·코어 마스터 가이드 (매직위버)",
      "url": ""
    },
    "combatSpec": {
      "hasCombat": true,
      "difficulty": "end",
      "partyMode": "party_required",
      "warning": "최상위 엔드 도전 콘텐츠입니다.",
      "minGear": "세크리드급 · 코어 300~480",
      "cuts": {
        "acc": 2450,
        "crit": 4500,
        "etaLv": 30,
        "coreSum": 300
      },
      "doping": [
        "풀도핑"
      ],
      "bypassTip": ""
    }
  },
  {
    "id": "rubicona_end",
    "tier": 6,
    "category": "dungeon",
    "priority": "recommended",
    "cycleType": "weekly",
    "cycleLabel": "주간 엔드",
    "minLevel": 310,
    "name": "루비코나 주화단 (추종하는 환희 · 응시하는 슬픔 · 공허의 영역)",
    "npc": "루비코나 지역 보스 · 포탈",
    "requires": [
      "gaiden_6_p2",
      "eta_unlock"
    ],
    "requiredItems": [],
    "rewardItemIds": [],
    "guideUrl": "",
    "patchNote": "감정 격리실과 주간 SEED 한도(28억)를 공유합니다. 골고다 협곡 · 색을 잃은 땅 연계 파밍 구간을 함께 확인하세요.",
    "conditions": [
      "에타 Lv.41+ · [외전 6] Part.2 완료",
      "공허의 영역 명중 2,500+ / 환희·슬픔 일반 2,650 / 어려움 2,950 / 크리 4,300~4,600+"
    ],
    "tips": [
      "감정 격리실과 루비코나 주간 SEED 한도(28억)를 공유하므로 주간 배분을 확인하세요.",
      "골고다 협곡 방어전(명중 2,400~2,450) · 색을 잃은 땅(명중 컷 없음)과 연계해 파밍하세요."
    ],
    "reward": "루비코나 주간 시드 (한도 28억 공유) · 최상위 주화단 보상",
    "route": [
      {
        "step": 1,
        "warp": "연계 사냥터",
        "location": "골고다 협곡 · 색을 잃은 땅",
        "npc": "-",
        "action": "명중 2,400~2,450 구간 연계 파밍 점검",
        "items": []
      },
      {
        "step": 2,
        "warp": "주화단 진입",
        "location": "공허의 영역 · 환희/슬픔 (일반/어려움)",
        "npc": "-",
        "action": "공허(2,500+) → 환희·슬픔 일반(2,650/4,300) → 어려움(2,950/4,600) 주간 공략",
        "items": []
      }
    ],
    "startLocation": "루비코나 (환희 · 슬픔 · 공허의 영역)",
    "startWarp": "Ctrl+T 콘텐츠 가이드 → 루비코나",
    "orderSummary": [
      "외전6 P2·에타41+ 확인",
      "골고다·색잃은땅 연계",
      "공허 2,500+ 진입",
      "환희·슬픔 일반/어려움"
    ],
    "images": [],
    "minEtaLv": 41,
    "source": {
      "label": "루비코나 주화단 · 환희/슬픔 가이드 (매직위버)",
      "url": ""
    },
    "combatSpec": {
      "hasCombat": true,
      "difficulty": "end",
      "partyMode": "party_recommended",
      "warning": "감정 격리실과 주간 SEED 한도(28억)를 공유합니다!",
      "minGear": "세크리드급 · 에타 Lv.41+ · 마을 스탯 3,100+",
      "cuts": {
        "acc": 2650,
        "crit": 4300,
        "etaLv": 41
      },
      "doping": [
        "명중·크리 풀도핑"
      ],
      "bypassTip": "어려움은 명중 2,950 / 크리 4,600 요구"
    }
  },
  {
    "id": "emotion_chamber",
    "tier": 6,
    "category": "dungeon",
    "priority": "optional",
    "cycleType": "weekly",
    "cycleLabel": "주간 엔드 (1인)",
    "minLevel": 310,
    "name": "감정 격리실 (2026.11 신규 최상위 1인 보스)",
    "npc": "일루전 그레이브 포탈 (루비코나 뒤틀린 마을)",
    "requires": [
      "gaiden_6_p2"
    ],
    "requiredItems": [],
    "rewardItemIds": [],
    "guideUrl": "https://tales.nexon.com/News/Update/866",
    "patchNote": "2026.11.26 신규 출시: 5개 격리실(20분 제한) 주 3회 완주, 월요일 00:00 초기화됩니다.",
    "conditions": [
      "Lv.310+, '[외전 6] 오랜 친구의 유품' 완료",
      "에타 Lv.65 이상, 테시스 코어 능력치 총합 210 이상",
      "단일 3900+(마방 4310+) 또는 복합 6080+"
    ],
    "tips": [
      "각 격리실의 감정 디버프 스택이 임계치에 닿기 전 정화 구역으로 이동해 폭발 피해를 방지하세요.",
      "후반 격리실로 갈수록 방어 관통·최종 대미지 패시브(회랑/정의의 심판) 비중이 커집니다.",
      "획득한 '감정의 코어 조각'은 루비코나 교환처에서 세크리드 진화·에테리얼 튜브·에타 성장 재료로 교환할 수 있습니다.",
      "감정 격리실은 '추종하는 환희' 및 '응시하는 슬픔'과 주간 SEED 획득 한도를 공유하므로 주간 스케줄을 함께 관리하세요."
    ],
    "reward": "감정의 코어 조각 (격리실별 1개 획득)",
    "route": [
      {
        "step": 1,
        "warp": "입장 조건 점검",
        "location": "스펙 점검",
        "npc": "-",
        "action": "외전 6 오랜 친구의 유품 · 에타 Lv.65+ · 코어 총합 210+ · 스탯 컷 확인",
        "items": [
          "최상위 전투 도핑"
        ]
      },
      {
        "step": 2,
        "warp": "루비코나 이동",
        "location": "뒤틀린 마을 '일루전 그레이브'",
        "npc": "감정 격리실 포탈",
        "action": "감정 격리실 1인 입장 (총 20분 제한)",
        "items": []
      },
      {
        "step": 3,
        "warp": "순차 공략",
        "location": "5개 격리실",
        "npc": "공포 → 놀라움 → 혐오 → 기대 → 신뢰",
        "action": "감정 디버프 스택을 정화하며 5개 격리실 순차 클리어",
        "items": [],
        "tip": "스택 폭발 직전에는 딜을 멈추고 정화 구역을 먼저 밟으세요."
      },
      {
        "step": 4,
        "warp": "보상 수령",
        "location": "주 3회 완주 (월 0시 초기화)",
        "npc": "-",
        "action": "격리실별 '감정의 코어 조각' 1개씩 수령",
        "items": []
      }
    ],
    "startLocation": "루비코나 뒤틀린 마을 '일루전 그레이브' → 5개 감정 격리실",
    "startWarp": "Shift+M → 루비코나 → 뒤틀린 마을 '일루전 그레이브' 포탈",
    "orderSummary": [
      "외전6 유품·에타65·코어210 확인",
      "일루전 그레이브 1인 입장(20분)",
      "1.공포→2.놀라움→3.혐오→4.기대→5.신뢰",
      "주 3회 완주·감정의 코어 조각"
    ],
    "images": [],
    "guideLabel": "2026.11.26 감정 격리실 패치 안내",
    "source": {
      "label": "감정 격리실 공식 업데이트 노트 (넥슨)",
      "url": "https://tales.nexon.com/News/Update/866"
    },
    "minEtaLv": 65,
    "combatSpec": {
      "hasCombat": true,
      "difficulty": "end",
      "partyMode": "solo",
      "warning": "1인 전용 최상위 보스(클팟·쩔 불가)이며 루비코나 주간 SEED 한도(28억)를 공유합니다.",
      "minGear": "改-세크리드 종결급 · 에타 Lv.65+ · 코어 210+",
      "cuts": {
        "acc": 2950,
        "crit": 4800,
        "etaLv": 65,
        "coreSum": 210
      },
      "doping": [
        "최상위 풀도핑"
      ],
      "bypassTip": ""
    },
    "verification": {
      "entry": "official",
      "combat": "community",
      "sourceUrl": "https://tales.nexon.com/News/Update/866"
    }
  }
];
